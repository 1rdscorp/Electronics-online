/* Power, protection and motors — motor-drive sims:
 *   h-bridge       four switches with body diodes around a DC motor: click switches or pick forward,
 *                  reverse, brake or coast; shoot-through and dead time; current and speed charts
 *   stepper-motor  a two-phase permanent-magnet stepper (teaching model, 90° full step) driven in wave,
 *                  full, half or microstep mode; the coil table and a 200-step real-motor counter
 *   pwm-motor      a DC motor speed-controlled by a PWM low-side MOSFET with a freewheel diode: duty,
 *                  frequency and load set the current ripple, average voltage and speed
 */
(function () {
  'use strict';
  const D = EL.draw;
  const U = EL.util;
  const K = EL.powerKit;
  const SK = EL.semiKit;
  const TAU = Math.PI * 2;
  const jn = (v) => K.junction(v, 1e-9, 0.045, 1.1);
  const toRpm = (w) => (w * 60) / TAU;

  /* ================================================================== H-bridge */
  const HB = { VS: 12, RON: 0.05, GOFF: 1e-6, L: 2e-3, R: 1, KM: 0.02, J: 1.2e-4, B: 6.7e-6 };
  const PRESETS = {
    forward: [1, 0, 0, 1], reverse: [0, 1, 1, 0], brakeLow: [0, 1, 0, 1], brakeHigh: [1, 0, 1, 0], coast: [0, 0, 0, 0],
  };
  const PRESET_NAMES = { forward: 'Forward', reverse: 'Reverse', brakeLow: 'Brake (low side)', brakeHigh: 'Brake (high side)', coast: 'Coast (all off)' };

  EL.sim('h-bridge', {
    title: 'H-bridge motor driver',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'magnetism',
    description: 'Four switches (MOSFETs with their body diodes) let one supply drive a DC motor either way, brake it or let it coast. Click the switches or use the buttons; watch the current paths, the motor current and speed. Close both switches in one leg and you short the supply: shoot-through. Dead time between turning one switch off and the other on prevents it.',
    howto:
      '* Press **Forward**: Q1 and Q4 conduct and current flows left to right through the motor. **Reverse** uses Q3 and Q2.\n' +
      '* While the motor runs, press **Coast**: all switches open, the current dies through the body diodes (back into the supply) and the motor freewheels to a slow stop. **Brake** shorts the motor through two switches: its back EMF drives a large current that stops it quickly.\n' +
      '* Reverse at full speed (**plugging**): supply and back EMF add, and the current spikes to about twice the stall current.\n' +
      '* Click Q1 and then Q2 so that both are closed: **shoot-through**. Then switch **dead time** off and change direction: the switches turning off are slow, the ones turning on are fast, and the leg shorts for a moment. (Switching times are stretched for display: real ones last tens to hundreds of nanoseconds.)',
    defaults: { preset: 'coast', dead: true },
    create(root, params, ctx) {
      const TOFF = 0.35, GAP = 0.15;
      let act = [0, 0, 0, 0];
      let offT = [0, 0, 0, 0], onT = [-1, -1, -1, -1];
      let dead = params.dead == null ? true : !!params.dead;
      let im = 0, w = 0, ang = 0, phase = 0, tNow = 0;
      let op = null, peakI = 0, peakShoot = 0;
      const hist = [];
      const c = ctx.canvas({ height: (wd) => (wd >= 700 ? 400 : 760) });
      const g = c.g;
      const api = { state: () => state(), set: (p) => set(p), destroy() {} };
      const gOf = (k) => (act[k] ? 1 / HB.RON : HB.GOFF);

      function legV(gHi, gLo, iOut) {
        return K.solve((v) => gLo * v + jn(v - HB.VS) + iOut - gHi * (HB.VS - v) - jn(-v), -4, HB.VS + 4, 44);
      }
      function nodes(i) {
        const vA = legV(gOf(0), gOf(1), i), vB = legV(gOf(2), gOf(3), -i);
        return { vA, vB };
      }
      function solveOp() {
        const { vA, vB } = nodes(im);
        const q = [gOf(0) * (HB.VS - vA), gOf(1) * vA, gOf(2) * (HB.VS - vB), gOf(3) * vB];
        const dd = [jn(vA - HB.VS), jn(-vA), jn(vB - HB.VS), jn(-vB)];
        op = { vA, vB, q, dd, isup: q[0] + q[2] - dd[0] - dd[2] };
      }
      function step(h) {
        const E = HB.KM * w;
        const i0 = im;
        // implicit (backward-Euler) motor current: the bridge voltage falls as the current rises
        const fn = (i) => (HB.L * (i - i0)) / h - (nodes(i).vA - nodes(i).vB) + HB.R * i + E;
        im = K.solve(fn, -400, 400, 40);
        w += (h / HB.J) * (HB.KM * im - HB.B * w);
      }
      function mode() {
        const [a, b, cc, d] = act;
        if ((a && b) || (cc && d)) return 'shoot';
        const key = Object.keys(PRESETS).find((k) => PRESETS[k].every((x, j) => x === act[j]));
        return key || 'partial';
      }
      function state() {
        solveOp();
        const md = mode();
        return {
          q1: !!act[0], q2: !!act[1], q3: !!act[2], q4: !!act[3], mode: md, shoot: md === 'shoot', dead,
          I: im, rpm: toRpm(w), Vm: op.vA - op.vB, Isupply: op.isup, peakI, Ishoot: md === 'shoot' ? Math.max(Math.min(op.q[0], op.q[1]), Math.min(op.q[2], op.q[3])) : 0,
        };
      }
      function setPreset(name) {
        const tgt = PRESETS[name];
        if (!loop.running) {
          act = tgt.slice();
          offT = [0, 0, 0, 0];
          onT = [-1, -1, -1, -1];
        } else {
          let wait = 0;
          for (let k = 0; k < 4; k++) if (act[k] && !tgt[k]) { offT[k] = TOFF; wait = TOFF; }
          for (let k = 0; k < 4; k++) {
            if (!act[k] && tgt[k]) onT[k] = dead && wait > 0 ? wait + GAP : 0.001;
            if (!tgt[k]) onT[k] = -1;
          }
        }
        peakI = 0;
        ctx.emit(state());
        loop.redraw();
      }
      function toggleSw(k) {
        act[k] = act[k] ? 0 : 1;
        offT[k] = 0;
        onT[k] = -1;
        ctx.emit(state());
        loop.redraw();
      }
      function set(p) {
        if (!p) return;
        if (p.dead != null) { dead = !!p.dead; tgD.input.checked = dead; }
        if (p.preset && PRESETS[p.preset]) setPreset(p.preset);
        ['q1', 'q2', 'q3', 'q4'].forEach((key, k) => { if (p[key] != null) act[k] = p[key] ? 1 : 0; });
        if (p.settle) {
          // run the motor for a while (to its steady state) without animating
          for (let n = 0; n < 6000; n++) step(2.5e-4);
        }
        ctx.emit(state());
        loop.redraw();
      }
      const gP = ctx.group('Drive');
      Object.keys(PRESETS).forEach((k) => ctx.button(PRESET_NAMES[k], () => setPreset(k), 'small', null, gP));
      const tgD = ctx.toggle({ label: 'Dead time', group: gP, value: dead, onChange: (v) => { dead = v; ctx.emit(state()); } });
      const roM = ctx.readout('Mode');
      const roV = ctx.readout('Motor voltage');
      const roI = ctx.readout('Motor current', { color: 'var(--c-trace1)' });
      const roS = ctx.readout('Speed', { color: 'var(--c-trace2)' });

      let hits = [];
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const h = hits.find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
        if (h) toggleSw(h.k);
      });
      c.cv.addEventListener('pointermove', (e) => {
        const p = c.pos(e);
        c.cv.style.cursor = hits.some((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) ? 'pointer' : '';
      });

      function layout(W, H) {
        if (W >= 700) {
          const a = Math.min(470, W * 0.52);
          return { circ: { x: 4, y: 6, w: a, h: H - 12 }, ch: { x: a + 10, y: 6, w: W - a - 16, h: H - 12 } };
        }
        return { circ: { x: 4, y: 6, w: W - 8, h: 400 }, ch: { x: 6, y: 414, w: W - 12, h: H - 420 } };
      }

      function drawCircuit(T, r) {
        K.panel(g, r, T, 'Bridge (click a switch to open or close it)');
        const md = mode();
        const xS = r.x + 34, xL = r.x + r.w * 0.34, xR = r.x + r.w * 0.76;
        const yT = r.y + 50, yB = r.y + r.h - 34, yM = (yT + yB) / 2;
        const { vA, vB, q, dd } = op;
        const shootL = act[0] && act[1], shootR = act[2] && act[3];
        // supply and rails
        D.wire(g, [[xS, yT], [xR + 34, yT]], { v: HB.VS });
        D.wire(g, [[xS, yT], [xS, yM - 22]], { v: HB.VS });
        D.battery(g, xS, yM - 22, xS, yM + 22, { v: HB.VS, i: -op.isup });
        D.label(g, '12 V', xS + 18, yM, { size: 12, bold: true, color: T.ink });
        D.wire(g, [[xS, yM + 22], [xS, yB], [xR + 34, yB]], { v: 0 });
        D.ground(g, xS, yB + 12);
        D.wire(g, [[xS, yB], [xS, yB + 4]], { v: 0 });
        hits = [];
        const sw = (k, x, yTop, yBot, vTop, vBot, dx) => {
          const on = !!act[k];
          const turning = offT[k] > 0;
          const col = (k < 2 ? shootL : shootR) ? T.bad : on ? (turning ? T.warn : T.good) : undefined;
          D.wire(g, [[x, yTop], [x, yTop + 12]], { v: vTop });
          D.switch(g, x, yTop + 12, x, yBot - 12, { closed: on, len: 38, color: col, v: vTop - vBot, i: q[k] });
          D.wire(g, [[x, yBot - 12], [x, yBot]], { v: vBot });
          // body diode beside it, anode at the lower node
          const xd = x + dx;
          D.wire(g, [[x, yTop + 6], [xd, yTop + 6]], { v: vTop });
          D.wire(g, [[x, yBot - 6], [xd, yBot - 6]], { v: vBot });
          D.diode(g, xd, yBot - 6, xd, yTop + 6, { len: 22, on: dd[k] > 0.05, onColor: T.warn, v: vBot - vTop, i: dd[k] });
          const name = 'Q' + (k + 1);
          const lx = x - Math.sign(dx) * 14;
          D.label(g, name, lx, (yTop + yBot) / 2 - 8, { align: dx > 0 ? 'right' : 'left', size: 13, bold: true, color: T.ink });
          D.label(g, turning ? 'turning off' : on ? 'ON' : 'off', lx, (yTop + yBot) / 2 + 9, { align: dx > 0 ? 'right' : 'left', size: 10.5, bold: true, color: on ? (turning ? T.warn : T.good) : T.muted });
          hits.push({ k, x: x - 22, y: yTop + 8, w: 44, h: yBot - yTop - 16 });
        };
        sw(0, xL, yT, yM, HB.VS, vA, -28);
        sw(1, xL, yM, yB, vA, 0, -28);
        sw(2, xR, yT, yM, HB.VS, vB, 28);
        sw(3, xR, yM, yB, vB, 0, 28);
        D.dot(g, xL, yM, 3.5, T.wire);
        D.dot(g, xR, yM, 3.5, T.wire);
        D.label(g, 'A', xL + 8, yM - 12, { size: 11, bold: true, color: T.muted });
        D.label(g, 'B', xR - 8, yM - 12, { align: 'right', size: 11, bold: true, color: T.muted });
        K.motor(g, xL, yM, xR, yM, T, { r: 22, angle: ang, v: vA - vB, i: im, v1: vA, v2: vB, glow: Math.abs(im) > 0.3 ? SK.rgba(T.analog, 0.6) : null });
        // current dots along each branch that carries current
        const fl = (pts, i) => {
          if (Math.abs(i) < 0.05) return;
          D.flow(g, pts, phase * (20 + Math.min(60, Math.abs(i) * 4)), { dir: Math.sign(i), spacing: 22, color: Math.abs(i) > 40 ? T.bad : undefined });
        };
        fl([[xL, yT], [xL, yM]], q[0]);
        fl([[xL, yM], [xL, yB]], q[1]);
        fl([[xR, yT], [xR, yM]], q[2]);
        fl([[xR, yM], [xR, yB]], q[3]);
        fl([[xL - 28, yM - 6], [xL - 28, yT + 6]], dd[0]);
        fl([[xL - 28, yB - 6], [xL - 28, yM + 6]], dd[1]);
        fl([[xR + 28, yM - 6], [xR + 28, yT + 6]], dd[2]);
        fl([[xR + 28, yB - 6], [xR + 28, yM + 6]], dd[3]);
        fl([[xL, yM], [xR, yM]], im);
        if (md === 'shoot') {
          const ish = Math.max(Math.min(q[0], q[1]), Math.min(q[2], q[3]));
          D.label(g, 'SHOOT-THROUGH: ' + ish.toFixed(0) + ' A straight across the supply', r.x + r.w / 2, r.y + 30, { align: 'center', size: 12, bold: true, color: T.bad, bg: SK.rgba(T.bad, 0.15) });
        } else {
          const txt = md === 'partial' ? 'one side only: no complete path through the motor' : PRESET_NAMES[md];
          D.label(g, txt, r.x + r.w / 2, r.y + 30, { align: 'center', size: 12, bold: true, color: T.accent });
        }
      }

      function drawCharts(T, r) {
        K.panel(g, r, T, 'Motor current and speed (last 4 s)');
        const span = 4;
        const t0 = tNow - span;
        const hh = (r.h - 84) / 2;
        const p1 = { x: r.x + 50, y: r.y + 38, w: r.w - 64, h: hh };
        const p2 = { x: r.x + 50, y: r.y + 38 + hh + 22, w: r.w - 64, h: hh };
        const iMax = Math.max(15, Math.ceil(hist.reduce((m, h) => Math.max(m, Math.abs(h[1])), 0) / 10) * 10);
        const m1 = D.axes(g, p1, { x: [t0, tNow], y: [-iMax, iMax], ticksX: 4, ticksY: 2, fmtX: () => '', fmtY: (v) => v.toFixed(0), crossX: t0 });
        const m2 = D.axes(g, p2, { x: [t0, tNow], y: [-6000, 6000], ticksX: 4, ticksY: 2, fmtX: (t) => (t - tNow).toFixed(0) + ' s', fmtY: (v) => (v === 0 ? '0' : (v / 1000).toFixed(0) + 'k'), crossX: t0 });
        const pts1 = hist.filter((h) => h[0] >= t0).map((h) => [h[0], h[1]]);
        const pts2 = hist.filter((h) => h[0] >= t0).map((h) => [h[0], h[2]]);
        if (pts1.length > 1) D.plot(g, m1, pts1, { color: T.trace1, width: 2 });
        if (pts2.length > 1) D.plot(g, m2, pts2, { color: T.trace2, width: 2 });
        D.label(g, 'current (A)', p1.x + 6, p1.y + 8, { size: 11, bold: true, color: T.trace1, bg: SK.rgba(T.panel, 0.85) });
        D.label(g, 'speed (rpm)', p2.x + 6, p2.y + 8, { size: 11, bold: true, color: T.trace2, bg: SK.rgba(T.panel, 0.85) });
        D.label(g, 'stall current ' + (HB.VS / HB.R).toFixed(0) + ' A', p1.x + p1.w - 4, m1.Y(HB.VS / HB.R) - 8, { align: 'right', size: 10, color: T.muted });
        K.line(g, [[p1.x, m1.Y(HB.VS / HB.R)], [p1.x + p1.w, m1.Y(HB.VS / HB.R)]], T.muted, 1, [3, 4]);
        D.label(g, 'largest since the last button: ' + peakI.toFixed(1) + ' A', p1.x + p1.w - 4, p1.y + p1.h - 8, { align: 'right', size: 10.5, mono: true, color: T.muted, bg: SK.rgba(T.panel, 0.85) });
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          // switch transitions (stretched for display)
          for (let k = 0; k < 4; k++) {
            if (offT[k] > 0) { offT[k] -= dt; if (offT[k] <= 0) { offT[k] = 0; act[k] = 0; } }
            if (onT[k] > 0) { onT[k] -= dt; if (onT[k] <= 0) { onT[k] = -1; act[k] = 1; } }
          }
          const n = Math.max(1, Math.round(dt / 2.5e-4));
          for (let s = 0; s < n; s++) step(dt / n);
          tNow += dt;
          phase += dt;
          ang += (w * dt) / 30;
          peakI = Math.max(peakI, Math.abs(im));
          hist.push([tNow, im, toRpm(w)]);
          while (hist.length && hist[0][0] < tNow - 4.2) hist.shift();
          if (Math.floor(tNow * 5) !== Math.floor((tNow - dt) * 5)) ctx.emit(state());
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { im = 0; w = 0; act = [0, 0, 0, 0]; offT = [0, 0, 0, 0]; onT = [-1, -1, -1, -1]; hist.length = 0; peakI = 0; } });

      function draw() {
        const T = ctx.theme();
        c.clear();
        solveOp();
        const L = layout(c.W, c.H);
        drawCircuit(T, L.circ);
        drawCharts(T, L.ch);
        const md = mode();
        roM.set(md === 'shoot' ? 'shoot-through!' : md === 'partial' ? 'one side only' : PRESET_NAMES[md]);
        roV.set(K.fmtV(op.vA - op.vB));
        roI.set(im.toFixed(2) + ' A');
        roS.set(toRpm(w).toFixed(0) + ' rpm');
        ctx.note(md === 'shoot' ? '**Both switches in one leg are closed**: the supply is shorted through them. A real bridge would blow its fuse or destroy the MOSFETs in microseconds. Driver ICs prevent this by never turning on both switches of a leg and by inserting **dead time**.' :
          md === 'coast' && Math.abs(im) > 0.05 ? 'Coasting: the switches are open, so the motor’s inductance drives its current through two **body diodes** back into the supply until it dies away.' :
            md.startsWith('brake') && Math.abs(w) > 20 ? 'Braking: the motor is short-circuited through two switches. Its back EMF drives a current that makes a torque against the rotation, so it stops quickly.' : '');
      }
      ctx.onSettings(() => loop.redraw());
      act = PRESETS[params.preset] ? PRESETS[params.preset].slice() : [0, 0, 0, 0];
      ctx.emit(state());
      return api;
    },
  });

  /* ================================================================== stepper motor */
  const SEQ = {
    wave: { name: 'Wave drive', step: 90, cur: (k) => { const s = [[1, 0], [0, 1], [-1, 0], [0, -1]][((k % 4) + 4) % 4]; return { A: s[0], B: s[1] }; }, n: 4, real: 1.8 },
    full: { name: 'Full step', step: 90, cur: (k) => { const s = [[1, 1], [-1, 1], [-1, -1], [1, -1]][((k % 4) + 4) % 4]; return { A: s[0], B: s[1] }; }, n: 4, real: 1.8 },
    half: { name: 'Half step', step: 45, cur: (k) => { const s = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]][((k % 8) + 8) % 8]; return { A: s[0], B: s[1] }; }, n: 8, real: 0.9 },
    micro: { name: 'Microstep (8×)', step: 11.25, cur: (k) => { const a = Math.PI / 2 - (k * Math.PI) / 16; return { A: Math.sin(a), B: Math.cos(a) }; }, n: 32, real: 1.8 / 8 },
  };
  // The field points from the phase currents: B along +x, A along +y; a positive step turns it clockwise.
  // (Wave drive starts with A only, so its field points up.)

  EL.sim('stepper-motor', {
    title: 'Stepper motor: wave, full, half and microstepping',
    kind: 'animation',
    category: 'analog',
    subcategory: 'magnetism',
    description: 'A two-phase permanent-magnet stepper motor drawn as a simple teaching model: two coil phases (A and B) on four stator poles and a two-pole magnet rotor, so a full step is 90°. Each step pattern of coil currents turns the stator field, and the rotor follows it. Compare wave drive, full step, half step and microstepping, and see what the same steps would do on a real 1.8° motor.',
    howto:
      '* Press **Step** to advance one step, or switch on **Run**. The table shows which way current flows in each phase for each step; the colored pole faces show the magnetic poles it makes.\n' +
      '* **Wave drive** energizes one phase at a time; **full step** energizes both, so the rotor sits between poles with about 1.4 times the torque.\n' +
      '* **Half step** alternates one and two phases: twice as many steps per turn. **Microstepping** shares the current between the phases as sine and cosine, so the field turns in small, smooth increments.\n' +
      '* Watch the rotor overshoot and ring after each step at low speed; raise the step rate and the motion becomes smoother.\n' +
      '* Reverse the **direction**: the sequence simply runs backward.',
    defaults: { mode: 'full', dir: 1, rate: 2, run: true },
    create(root, params, ctx) {
      let mode = SEQ[params.mode] ? params.mode : 'full';
      let dir = Number(params.dir) === -1 ? -1 : 1;
      let rate = U.clamp(Number(params.rate || 2), 0.5, 12);
      let run = params.run == null ? true : !!params.run;
      let k = 0, steps = 0, acc = 0;
      let th = Math.PI / 4, om = 0; // rotor angle (rad, math sense) and speed
      const c = ctx.canvas({ height: (w) => (w >= 700 ? 400 : 760) });
      const g = c.g;
      const api = { state: () => state(), set: (p) => set(p), destroy() {} };
      const cur = () => SEQ[mode].cur(k);
      const fieldAng = () => { const q = cur(); return Math.atan2(q.A, q.B); };
      function state() {
        const q = cur();
        const deg = ((th * 180) / Math.PI);
        return {
          mode, dir, rate, run, steps, index: k, angle: deg, field: (fieldAng() * 180) / Math.PI, IA: q.A, IB: q.B, torque: Math.hypot(q.A, q.B),
          stepAngle: SEQ[mode].step, stepsPerRev: 360 / SEQ[mode].step, realStepAngle: SEQ[mode].real, realStepsPerRev: Math.round(360 / SEQ[mode].real), realAngle: steps * SEQ[mode].real,
        };
      }
      function doStep(n = 1) {
        k += dir * n;
        steps += dir * n;
        if (!loop.running) {
          // no animation running: put the rotor where the field is
          th = unwrapTo(fieldAng());
          om = 0;
        }
        ctx.emit(state());
        loop.redraw();
      }
      // pick the field angle nearest the rotor's current (unwrapped) angle
      function unwrapTo(a) {
        let x = a;
        while (x - th > Math.PI) x -= TAU;
        while (x - th < -Math.PI) x += TAU;
        return x;
      }
      const gM = ctx.group('Drive');
      const segM = ctx.segmented({ label: 'Mode', group: gM, value: mode, options: Object.keys(SEQ).map((x) => [x, SEQ[x].name]), onChange: (v) => { setMode(v); } });
      const segD = ctx.segmented({ label: 'Direction', group: gM, value: dir, options: [[1, 'Clockwise'], [-1, 'Counterclockwise']], onChange: (v) => { dir = Number(v); ctx.emit(state()); } });
      const gR = ctx.group('Stepping');
      ctx.button('Step', () => doStep(1), 'small', 'step', gR);
      const tgR = ctx.toggle({ label: 'Run', group: gR, value: run, onChange: (v) => { run = v; ctx.emit(state()); } });
      const slR = ctx.slider({ label: 'Step rate', group: gR, min: 0.5, max: 12, step: 0.5, value: rate, fmt: (v) => v.toFixed(1) + ' steps/s', onInput: (v) => { rate = v; ctx.emit(state()); } });
      ctx.button('Zero count', () => { steps = 0; ctx.emit(state()); loop.redraw(); }, 'small', 'reset', gR);
      const roS = ctx.readout('Steps');
      const roA = ctx.readout('Step angle (this model)');
      const roR = ctx.readout('On a 200-step motor');
      function setMode(v) {
        // keep the field where it is as nearly as possible
        const a = fieldAng();
        mode = v;
        const n = SEQ[mode].n;
        let best = 0, bd = 9;
        for (let j = 0; j < n; j++) {
          const q = SEQ[mode].cur(j);
          const d = Math.abs(Math.atan2(Math.sin(Math.atan2(q.A, q.B) - a), Math.cos(Math.atan2(q.A, q.B) - a)));
          if (d < bd) { bd = d; best = j; }
        }
        k = best;
        steps = 0;
        if (!loop.running) th = unwrapTo(fieldAng());
        ctx.emit(state());
        loop.redraw();
      }
      function set(p) {
        if (!p) return;
        if (p.mode && SEQ[p.mode]) { segM.set(p.mode); setMode(p.mode); }
        if (p.dir != null) { dir = Number(p.dir) === -1 ? -1 : 1; segD.set(dir); }
        if (p.rate != null) { rate = U.clamp(Number(p.rate), 0.5, 12); slR.set(rate); }
        if (p.run != null) { run = !!p.run; tgR.input.checked = run; }
        if (p.step) doStep(Number(p.step) || 1);
        if (p.zero) steps = 0;
        ctx.emit(state());
        loop.redraw();
      }

      function layout(W, H) {
        if (W >= 700) {
          const a = Math.min(400, W * 0.46);
          return { mot: { x: 6, y: 6, w: a, h: H - 12 }, tab: { x: a + 12, y: 6, w: W - a - 18, h: H - 12 } };
        }
        return { mot: { x: 6, y: 6, w: W - 12, h: 380 }, tab: { x: 6, y: 394, w: W - 12, h: H - 400 } };
      }

      function drawMotor(T, r) {
        K.panel(g, r, T, 'Teaching model: 4 stator poles, 2-pole magnet rotor');
        const cx = r.x + r.w / 2, cy = r.y + 26 + (r.h - 26) / 2;
        const R = Math.min(r.w, r.h - 40) * 0.42;
        const q = cur();
        // stator ring
        g.save();
        g.strokeStyle = T.metal;
        g.lineWidth = R * 0.14;
        g.beginPath();
        g.arc(cx, cy, R * 0.93, 0, TAU);
        g.stroke();
        g.restore();
        const NCOL = '#dc2626', SCOL = '#2563eb';
        // poles: A at top (+y) and bottom, B at right (+x) and left. Positive current makes the face the field points to an S.
        const poles = [[Math.PI / 2, 'A', q.A], [-Math.PI / 2, 'A', -q.A], [0, 'B', q.B], [Math.PI, 'B', -q.B]];
        poles.forEach(([a, name, s]) => {
          g.save();
          g.translate(cx, cy);
          g.rotate(-a);
          // pole body
          g.fillStyle = T.metal;
          g.fillRect(R * 0.5, -R * 0.15, R * 0.4, R * 0.3);
          // coil
          g.fillStyle = SK.rgba(T.copper, Math.abs(s) > 0.02 ? 0.95 : 0.45);
          g.fillRect(R * 0.6, -R * 0.21, R * 0.2, R * 0.42);
          // face
          const face = Math.abs(s) < 0.02 ? T.muted : s > 0 ? SCOL : NCOL;
          g.globalAlpha = 0.25 + 0.75 * Math.min(1, Math.abs(s));
          g.fillStyle = face;
          g.fillRect(R * 0.47, -R * 0.17, R * 0.07, R * 0.34);
          g.restore();
          const lx = cx + Math.cos(a) * R * 1.12, ly = cy - Math.sin(a) * R * 1.12;
          D.label(g, (s > 0.02 ? 'S' : s < -0.02 ? 'N' : '') , cx + Math.cos(a) * R * 0.4, cy - Math.sin(a) * R * 0.4, { align: 'center', size: 11, bold: true, color: Math.abs(s) < 0.02 ? T.muted : s > 0 ? SCOL : NCOL });
          D.label(g, name, lx, ly, { align: 'center', size: 12, bold: true, color: T.ink });
        });
        // rotor (magnet): N half red, S half blue, pointing along th
        const rr = R * 0.33;
        g.save();
        g.translate(cx, cy);
        g.rotate(-th);
        g.fillStyle = NCOL;
        g.beginPath();
        g.arc(0, 0, rr, -Math.PI / 2, Math.PI / 2);
        g.closePath();
        g.fill();
        g.fillStyle = SCOL;
        g.beginPath();
        g.arc(0, 0, rr, Math.PI / 2, Math.PI * 1.5);
        g.closePath();
        g.fill();
        g.fillStyle = '#fff';
        g.font = '700 ' + Math.round(rr * 0.45) + 'px ' + T.font;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('N', rr * 0.5, 0);
        g.fillText('S', -rr * 0.5, 0);
        g.restore();
        // field direction (dashed) and rotor arrow
        const fa = fieldAng();
        const mag = Math.hypot(q.A, q.B);
        D.arrow(g, cx, cy, cx + Math.cos(fa) * R * 0.46 * Math.max(0.5, mag / 1.41), cy - Math.sin(fa) * R * 0.46 * Math.max(0.5, mag / 1.41), { color: T.accent, width: 2, head: 9, dash: [4, 3] });
        D.label(g, 'dashed arrow: stator field', r.x + 10, r.y + r.h - 12, { size: 10.5, color: T.accent });
      }

      function drawTable(T, r) {
        const S = SEQ[mode];
        K.panel(g, r, T, S.name + ': coil currents, step by step');
        const n = mode === 'micro' ? 16 : S.n;
        const j = ((k % S.n) + S.n) % S.n;
        if (mode !== 'micro') {
          const x0 = r.x + 70, cw = Math.min(54, (r.w - 90) / n), y0 = r.y + 44;
          for (let s = 0; s < n; s++) {
            const q = S.cur(s);
            const x = x0 + s * cw;
            if (s === j) {
              g.save();
              D.roundRect(g, x + 2, y0 - 14, cw - 4, 92, 6);
              g.fillStyle = SK.rgba(T.accent, T.dark ? 0.22 : 0.14);
              g.fill();
              g.restore();
            }
            D.label(g, String(s + 1), x + cw / 2, y0, { align: 'center', size: 11, bold: true, color: T.muted });
            [['A', q.A, 30], ['B', q.B, 62]].forEach(([nm, v, dy]) => {
              const txt = v > 0.02 ? '+' : v < -0.02 ? '−' : '0';
              D.label(g, txt, x + cw / 2, y0 + dy, { align: 'center', size: 16, bold: true, color: v > 0.02 ? T.pos : v < -0.02 ? T.neg : T.muted });
            });
          }
          D.label(g, 'step', r.x + 14, y0, { size: 11, bold: true, color: T.muted });
          D.label(g, 'phase A', r.x + 14, y0 + 30, { size: 11, bold: true, color: T.ink });
          D.label(g, 'phase B', r.x + 14, y0 + 62, { size: 11, bold: true, color: T.ink });
        } else {
          const pr = { x: r.x + 50, y: r.y + 40, w: r.w - 64, h: 100 };
          const m = D.axes(g, pr, { x: [0, 32], y: [-1.1, 1.1], ticksX: 4, ticksY: 2, fmtX: (v) => v.toFixed(0), fmtY: (v) => (v > 0.5 ? '+' : v < -0.5 ? '−' : '0'), xLabel: 'microstep' });
          const pa = [], pb = [];
          for (let s = 0; s <= 32; s++) {
            const q = S.cur(s);
            pa.push([s, q.A], [s + 1, q.A]);
            pb.push([s, q.B], [s + 1, q.B]);
          }
          D.plot(g, m, pa, { color: T.trace1, width: 2 });
          D.plot(g, m, pb, { color: T.trace2, width: 2 });
          K.line(g, [[m.X(j + 0.5), pr.y], [m.X(j + 0.5), pr.y + pr.h]], T.accent, 1.4, [3, 3]);
          D.label(g, 'I_{A} (sine)', pr.x + 6, pr.y + 8, { size: 11, bold: true, color: T.trace1, bg: SK.rgba(T.panel, 0.85) });
          D.label(g, 'I_{B} (cosine)', pr.x + 90, pr.y + 8, { size: 11, bold: true, color: T.trace2, bg: SK.rgba(T.panel, 0.85) });
        }
        // facts
        const st = state();
        const yF = r.y + (mode === 'micro' ? 182 : 160);
        const lines = [
          ['Step angle here', st.stepAngle + '°  (' + st.stepsPerRev + ' steps per turn)'],
          ['Relative holding torque', (st.torque).toFixed(2) + (mode === 'half' ? ' (alternates 1.00 and 1.41)' : '')],
          ['Same steps on a 1.8° motor', st.realStepAngle + '° each, ' + st.realStepsPerRev + ' per turn'],
          ['Turned so far there', (st.realAngle).toFixed(st.realStepAngle < 1 ? 2 : 1) + '°'],
        ];
        lines.forEach(([a, b], i) => {
          D.label(g, a, r.x + 14, yF + i * 24, { size: 11.5, color: T.muted });
          K.fit(g, b, r.x + Math.min(210, r.w * 0.45), yF + i * 24, r.w - Math.min(210, r.w * 0.45) - 12, { size: 11.5, bold: true, mono: true, color: T.ink }, T);
        });
        D.label(g, 'A real 1.8° motor has 50 rotor teeth and toothed poles: same idea, finer steps.', r.x + 14, r.y + r.h - 14, { size: 10.5, color: T.muted });
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          if (run) {
            acc += dt * rate;
            while (acc >= 1) { acc -= 1; k += dir; steps += dir; ctx.emit(state()); }
          }
          // rotor dynamics: torque toward the field, with damping (sub-stepped)
          const q = cur();
          const mag = Math.hypot(q.A, q.B);
          const fa = fieldAng();
          const n = Math.max(1, Math.round(dt / 0.002));
          const h = dt / n;
          for (let s = 0; s < n; s++) {
            const acc2 = -900 * mag * Math.sin(th - fa) - 14 * om;
            om += acc2 * h;
            th += om * h;
          }
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { steps = 0; } });

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout(c.W, c.H);
        drawMotor(T, L.mot);
        drawTable(T, L.tab);
        const st = state();
        roS.set(String(st.steps));
        roA.set(st.stepAngle + '°');
        roR.set((st.realAngle).toFixed(st.realStepAngle < 1 ? 2 : 1) + '°');
      }
      ctx.onSettings(() => loop.redraw());
      th = fieldAng();
      ctx.emit(state());
      return api;
    },
  });

  /* ================================================================== PWM motor speed control */
  const PM = { VS: 12, R: 2, RDS: 0.05, L: 2e-3, KM: 0.02, B: 3.4e-6, VF: 0.7, VAV: 60 };
  const PFREQ = [100, 1000, 20000];

  /** Periodic steady state of the motor current for back EMF E. Returns samples over one period. */
  function pwmPeriod(Dc, f, E, diode, N = 240) {
    const T = 1 / f, ton = Dc * T;
    const Ron = PM.R + PM.RDS;
    const tauOn = PM.L / Ron, tauOff = PM.L / PM.R;
    const run = (i0, rec) => {
      const out = rec ? [] : null;
      let i = i0;
      let iEnd = 0, iMax = 0, iMin = Infinity, sumI = 0, sumV = 0;
      for (let n = 0; n < N; n++) {
        const t = ((n + 0.5) / N) * T;
        const h = T / N;
        let vD, kind;
        if (t < ton) {
          const inf = (PM.VS - E) / Ron;
          i = inf + (i - inf) * Math.exp(-h / tauOn);
          if (i < 0) i = 0;
          vD = i * PM.RDS;
          kind = 'on';
        } else if (i > 1e-6) {
          const vclamp = diode ? -PM.VF : PM.VS - PM.VAV; // motor terminal voltage while the current falls
          const inf = (vclamp - E) / PM.R;
          i = inf + (i - inf) * Math.exp(-h / tauOff);
          if (i <= 1e-6) { i = 0; vD = PM.VS - E; kind = 'idle'; }
          else { vD = diode ? PM.VS + PM.VF : PM.VAV; kind = diode ? 'free' : 'aval'; }
        } else {
          i = 0;
          vD = PM.VS - E;
          kind = 'idle';
        }
        iMax = Math.max(iMax, i);
        iMin = Math.min(iMin, i);
        sumI += i;
        sumV += PM.VS - vD;
        if (rec) out.push({ t, i, vD, kind });
      }
      iEnd = i;
      return { iEnd, iMax, iMin, Iavg: sumI / N, Vavg: sumV / N, out };
    };
    let i0 = Math.max(0, (Dc * PM.VS - E) / PM.R);
    for (let it = 0; it < 400; it++) {
      const r = run(i0, false);
      if (Math.abs(r.iEnd - i0) < 1e-7) { i0 = r.iEnd; break; }
      i0 = r.iEnd;
    }
    return run(i0, true);
  }
  function pwmSolve(Dc, f, load, diode) {
    const fw = (w) => PM.KM * pwmPeriod(Dc, f, PM.KM * w, diode, 120).Iavg - load - PM.B * w;
    let w = 0;
    if (fw(0) > 0) {
      let lo = 0, hi = PM.VS / PM.KM;
      for (let k = 0; k < 36; k++) {
        const m = 0.5 * (lo + hi);
        if (fw(m) > 0) lo = m;
        else hi = m;
      }
      w = 0.5 * (lo + hi);
    }
    const p = pwmPeriod(Dc, f, PM.KM * w, diode, 240);
    const cont = p.out.every((s) => s.i > 1e-6);
    const Eav = p.out.filter((s) => s.kind === 'aval').reduce((a, s) => a + s.vD * s.i, 0) / p.out.length; // avalanche power
    return { w, rpm: toRpm(w), E: PM.KM * w, p, cont, Pav: Eav, stalled: w < 1 };
  }

  EL.sim('pwm-motor', {
    title: 'PWM speed control of a DC motor',
    kind: 'bench',
    category: 'analog',
    subcategory: 'magnetism',
    description: 'A 12 V DC motor switched by a low-side MOSFET at a chosen PWM duty cycle and frequency, with a freewheel diode across the motor. The motor’s inductance smooths the current, so the motor responds to the average voltage, D × 12 V; its speed settles where the back EMF and the load torque balance. The PWM cycle is shown slowed down.',
    howto:
      '* Change the **duty cycle**: the average motor voltage is close to $D \\times 12$ V and the speed follows it.\n' +
      '* Watch one PWM cycle (slowed down): while the MOSFET is on, current flows from the supply through the motor; while it is off, the motor’s inductance keeps the current flowing around through the **freewheel diode**.\n' +
      '* Try the **frequency**: at 100 Hz the current rises and falls a lot in each cycle (and can stop altogether: discontinuous conduction); at 20 kHz it is almost steady and above the range of hearing.\n' +
      '* Add **load** torque: the motor slows and takes more current. Remove the **freewheel diode** and see what happens to the MOSFET at every turn-off.',
    defaults: { D: 0.5, f: 20000, load: 0.02, diode: true },
    create(root, params, ctx) {
      let Dc = U.clamp(Number(params.D == null ? 0.5 : params.D), 0, 1);
      let f = PFREQ.includes(Number(params.f)) ? Number(params.f) : 20000;
      let load = U.clamp(Number(params.load == null ? 0.02 : params.load), 0, 0.06);
      let diode = params.diode == null ? true : !!params.diode;
      let S = null, u = 0, ang = 0, phase = 0;
      const c = ctx.canvas({ height: (w) => (w >= 700 ? 420 : 820) });
      const g = c.g;
      const api = { state: () => state(), set: (p) => set(p), destroy() {} };
      function compute() {
        S = pwmSolve(Dc, f, load, diode);
        ctx.emit(state());
      }
      function state() {
        const p = S.p;
        return {
          D: Dc, f, Vs: PM.VS, load, diode, Vavg: p.Vavg, Iavg: p.Iavg, Imax: p.iMax, Imin: p.iMin, ripple: p.iMax - p.iMin, rpm: S.rpm, Eb: S.E,
          cont: S.cont, Vpeak: Math.max(...p.out.map((s) => s.vD)), Pav: S.Pav, stalled: S.stalled, Vnominal: Dc * PM.VS,
        };
      }
      const gP = ctx.group('PWM');
      const slD = ctx.slider({ label: 'Duty cycle $D$', group: gP, min: 0, max: 1, step: 0.05, value: Dc, fmt: (v) => (v * 100).toFixed(0) + ' %', onInput: (v) => { Dc = v; compute(); loop.redraw(); } });
      const segF = ctx.segmented({ label: 'Frequency', group: gP, value: f, options: [[100, '100 Hz'], [1000, '1 kHz'], [20000, '20 kHz']], onChange: (v) => { f = Number(v); compute(); loop.redraw(); } });
      const gL = ctx.group('Motor');
      const slL = ctx.slider({ label: 'Load torque', group: gL, min: 0, max: 0.06, step: 0.005, value: load, fmt: (v) => (v * 1000).toFixed(0) + ' mN·m', onInput: (v) => { load = v; compute(); loop.redraw(); } });
      const tgD = ctx.toggle({ label: 'Freewheel diode', group: gL, value: diode, onChange: (v) => { diode = v; compute(); loop.redraw(); } });
      const roV = ctx.readout('Average motor voltage');
      const roI = ctx.readout('Average current', { color: 'var(--c-trace2)' });
      const roR = ctx.readout('Ripple (peak to peak)');
      const roS = ctx.readout('Speed', { color: 'var(--c-accent)' });
      function set(p) {
        if (!p) return;
        if (p.D != null) { Dc = U.clamp(Number(p.D), 0, 1); slD.set(Dc); }
        if (p.f != null && PFREQ.includes(Number(p.f))) { f = Number(p.f); segF.set(f); }
        if (p.load != null) { load = U.clamp(Number(p.load), 0, 0.06); slL.set(load); }
        if (p.diode != null) { diode = !!p.diode; tgD.input.checked = diode; }
        compute();
        loop.redraw();
      }
      function at() {
        const out = S.p.out;
        return out[Math.min(out.length - 1, Math.floor(u * out.length))];
      }

      function layout(W, H) {
        if (W >= 700) {
          const a = Math.min(400, W * 0.44);
          return { circ: { x: 4, y: 6, w: a, h: H - 12 }, sc: { x: a + 10, y: 6, w: W - a - 16, h: 270 }, info: { x: a + 10, y: 284, w: W - a - 16, h: H - 290 } };
        }
        return { circ: { x: 4, y: 6, w: W - 8, h: 380 }, sc: { x: 6, y: 394, w: W - 12, h: 270 }, info: { x: 6, y: 672, w: W - 12, h: H - 678 } };
      }

      function drawCircuit(T, r, s) {
        K.panel(g, r, T, 'Circuit (one PWM cycle, slowed down)');
        const xB = r.x + 32, xM = r.x + r.w * 0.55, xP = Math.min(r.x + r.w - 40, xM + 90);
        const yT = r.y + 44, yB = r.y + r.h - 30;
        const yM1 = yT + 34, yM2 = yM1 + 96, yD = yM2 + 24, yQ = yD + 32;
        const on = s.kind === 'on';
        const iSw = on || s.kind === 'aval' ? s.i : 0;
        const iD = s.kind === 'free' ? s.i : 0;
        D.wire(g, [[xB, yT], [xM, yT]], { v: PM.VS });
        D.wire(g, [[xB, yT], [xB, (yT + yB) / 2 - 22]], { v: PM.VS });
        D.battery(g, xB, (yT + yB) / 2 - 22, xB, (yT + yB) / 2 + 22, { v: PM.VS, i: -iSw });
        D.label(g, '12 V', xB + 18, (yT + yB) / 2, { size: 12, bold: true, color: T.ink });
        D.wire(g, [[xB, (yT + yB) / 2 + 22], [xB, yB], [xM, yB]], { v: 0 });
        D.ground(g, xB, yB + 12);
        D.wire(g, [[xB, yB], [xB, yB + 4]], { v: 0 });
        D.wire(g, [[xM, yT], [xM, yM1]], { v: PM.VS });
        K.motor(g, xM, yM1, xM, yM2, T, { r: 24, angle: ang, v: PM.VS - s.vD, i: s.i, v1: PM.VS, v2: s.vD, glow: s.i > 0.2 ? SK.rgba(T.analog, 0.5) : null });
        D.label(g, 'motor', xM - 30, (yM1 + yM2) / 2 - 8, { align: 'right', size: 11.5, bold: true, color: T.ink });
        D.label(g, '2 Ω, 2 mH', xM - 30, (yM1 + yM2) / 2 + 8, { align: 'right', size: 10.5, mono: true, color: T.muted });
        D.wire(g, [[xM, yM2], [xM, yD]], { v: s.vD, color: s.vD > 30 ? T.bad : undefined });
        const pins = K.nmos(g, xM - 11, yQ, T, { on, s: 22, id: iSw, vd: s.vD, vs: 0 });
        D.wire(g, [[pins.s[0], pins.s[1]], [xM, yB]], { v: 0 });
        // PWM source box
        const gx = pins.g[0] - 50, gy = pins.g[1];
        g.save();
        D.roundRect(g, gx - 34, gy - 16, 56, 32, 6);
        g.fillStyle = T.panel;
        g.fill();
        g.strokeStyle = T.line;
        g.stroke();
        g.restore();
        const dw = 36 * Dc;
        K.line(g, [[gx - 26, gy + 8], [gx - 26, gy - 8], [gx - 26 + dw, gy - 8], [gx - 26 + dw, gy + 8], [gx + 10, gy + 8]], on ? T.good : T.muted, 1.8);
        K.line(g, [[gx + 22, gy], [pins.g[0], pins.g[1]]], on ? T.good : T.muted, 2);
        D.label(g, 'PWM ' + (Dc * 100).toFixed(0) + ' %', gx - 6, gy + 28, { align: 'center', size: 10.5, bold: true, color: T.muted });
        if (diode) {
          D.wire(g, [[xM, yD], [xP, yD]], { v: s.vD });
          D.wire(g, [[xM, yT], [xP, yT]], { v: PM.VS });
          D.dot(g, xM, yT, 3.5, T.wire);
          D.dot(g, xM, yD, 3.5, T.wire);
          D.diode(g, xP, yD, xP, yT, { len: 30, on: iD > 0.01, onColor: T.warn, v: s.vD - PM.VS, i: iD });
          D.label(g, 'freewheel', xP - 12, (yT + yD) / 2 - 8, { align: 'right', size: 10.5, bold: true, color: T.ink });
          D.label(g, 'diode', xP - 12, (yT + yD) / 2 + 7, { align: 'right', size: 10.5, bold: true, color: T.ink });
        }
        if (s.i > 0.02) {
          if (on || s.kind === 'aval') D.flow(g, [[xB, yT], [xM, yT], [xM, yB], [xB, yB], [xB, yT]], phase * 40, { spacing: 24, color: s.kind === 'aval' ? T.bad : undefined });
          else D.flow(g, [[xM, yT], [xM, yD], [xP, yD], [xP, yT], [xM, yT]], phase * 40, { spacing: 24, color: T.warn });
        }
        if (s.kind === 'aval') D.label(g, 'avalanche: ' + K.fmtV(s.vD), xM + 16, yD - 10, { size: 11, bold: true, color: T.bad, bg: SK.rgba(T.bad, 0.14) });
      }

      function drawScope(T, r) {
        K.panel(g, r, T, 'Two PWM periods: gate, motor voltage and current');
        const p = S.p.out;
        const Tp = 1 / f;
        const hh = (r.h - 92) / 3;
        const rows = [0, 1, 2].map((k) => ({ x: r.x + 52, y: r.y + 32 + k * (hh + 14), w: r.w - 66, h: hh }));
        const vTop = Math.max(14, Math.ceil(Math.max(...p.map((s) => PM.VS - s.vD).map(Math.abs)) / 6) * 6);
        const iTop = Math.max(0.5, Math.ceil(S.p.iMax * 1.2 * 2) / 2);
        const unit = Tp >= 1e-3 ? 'ms' : 'µs', sc = Tp >= 1e-3 ? 1e3 : 1e6;
        const m0 = D.axes(g, rows[0], { x: [0, 2 * Tp], y: [0, 1], ticksX: 4, ticksY: 1, fmtX: () => '', fmtY: (v) => (v ? 'on' : 'off'), crossX: 0 });
        const m1 = D.axes(g, rows[1], { x: [0, 2 * Tp], y: [diode ? -2 : -vTop, vTop], ticksX: 4, ticksY: 2, fmtX: () => '', fmtY: (v) => v.toFixed(0), crossX: 0 });
        const m2 = D.axes(g, rows[2], { x: [0, 2 * Tp], y: [0, iTop], ticksX: 4, ticksY: 2, fmtX: (t) => U.sig(t * sc, 3), fmtY: (v) => U.sig(v, 2), crossX: 0, xLabel: 'time (' + unit + ')' });
        const pg = [], pv = [], pi = [];
        for (let rep = 0; rep < 2; rep++) {
          p.forEach((s) => {
            const t = s.t + rep * Tp;
            pg.push([t, s.kind === 'on' ? 1 : 0]);
            pv.push([t, Math.max(-vTop, PM.VS - s.vD)]);
            pi.push([t, s.i]);
          });
        }
        D.plot(g, m0, pg, { color: T.trace3, width: 2 });
        D.plot(g, m1, pv, { color: T.trace1, width: 2 });
        D.plot(g, m2, pi, { color: T.trace2, width: 2.2 });
        K.line(g, [[rows[1].x, m1.Y(S.p.Vavg)], [rows[1].x + rows[1].w, m1.Y(S.p.Vavg)]], T.trace1, 1.2, [4, 4]);
        K.line(g, [[rows[2].x, m2.Y(S.p.Iavg)], [rows[2].x + rows[2].w, m2.Y(S.p.Iavg)]], T.trace2, 1.2, [4, 4]);
        D.label(g, 'gate', rows[0].x + 6, rows[0].y + 6, { size: 10.5, bold: true, color: T.trace3, bg: SK.rgba(T.panel, 0.85) });
        D.label(g, 'motor V (dashed: average)', rows[1].x + 6, rows[1].y + 6, { size: 10.5, bold: true, color: T.trace1, bg: SK.rgba(T.panel, 0.85) });
        D.label(g, 'motor current (A)', rows[2].x + 6, rows[2].y + 6, { size: 10.5, bold: true, color: T.trace2, bg: SK.rgba(T.panel, 0.85) });
        const tc = u * Tp + Tp;
        K.line(g, [[m0.X(tc), rows[0].y], [m0.X(tc), rows[2].y + rows[2].h]], T.accent, 1.2, [3, 3]);
      }

      function drawInfo(T, r) {
        K.panel(g, r, T, 'Speed');
        const st = state();
        // tachometer
        const cx = r.x + 74, cy = r.y + r.h / 2 + 18, R = Math.min(58, r.h / 2 - 8);
        g.save();
        g.strokeStyle = T.line;
        g.lineWidth = 8;
        g.beginPath();
        g.arc(cx, cy, R, Math.PI * 0.8, Math.PI * 2.2);
        g.stroke();
        g.strokeStyle = T.accent;
        g.beginPath();
        g.arc(cx, cy, R, Math.PI * 0.8, Math.PI * 0.8 + Math.PI * 1.4 * Math.min(1, st.rpm / 6000));
        g.stroke();
        g.restore();
        D.label(g, st.rpm.toFixed(0), cx, cy - 4, { align: 'center', size: 18, bold: true, mono: true, color: T.ink });
        D.label(g, 'rpm', cx, cy + 16, { align: 'center', size: 11, color: T.muted });
        const x = r.x + 160;
        const lines = [
          ['Average voltage', st.Vavg.toFixed(2) + ' V   (D × 12 V = ' + st.Vnominal.toFixed(2) + ' V)'],
          ['Back EMF', st.Eb.toFixed(2) + ' V'],
          ['Current', (st.cont ? 'continuous' : 'discontinuous (stops each cycle)')],
          [diode ? 'MOSFET peak voltage' : 'MOSFET avalanche power', diode ? K.fmtV(st.Vpeak) : st.Pav.toFixed(2) + ' W  (peaks at ' + K.fmtV(st.Vpeak) + ')'],
        ];
        lines.forEach(([a, b], i) => {
          D.label(g, a, x, r.y + 40 + i * 24, { size: 11.5, color: T.muted });
          K.fit(g, b, x + 150, r.y + 40 + i * 24, r.x + r.w - x - 160, { size: 11.5, bold: true, mono: true, color: !diode && i === 3 ? T.bad : T.ink }, T);
        });
        if (st.stalled) D.label(g, 'stalled: not enough torque for this load', x, r.y + r.h - 14, { size: 11.5, bold: true, color: T.bad });
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          u = (u + dt / 2.5) % 1;
          phase += dt;
          ang += (S.w * dt) / 40;
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { u = 0; } });

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout(c.W, c.H);
        drawCircuit(T, L.circ, at());
        drawScope(T, L.sc);
        drawInfo(T, L.info);
        const st = state();
        roV.set(st.Vavg.toFixed(2) + ' V');
        roI.set(st.Iavg.toFixed(2) + ' A');
        roR.set(st.ripple.toFixed(2) + ' A');
        roS.set(st.rpm.toFixed(0) + ' rpm');
        ctx.note(!diode ? '**No freewheel diode**: at every turn-off the motor’s inductance drives the drain up until the MOSFET breaks down (about ' + PM.VAV + ' V). The MOSFET absorbs that energy thousands of times a second, and the radiated spikes upset nearby circuits.' : '');
      }
      ctx.onSettings(() => loop.redraw());
      compute();
      return api;
    },
  });
})();
