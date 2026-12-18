/* Sims for "Sensors for motion, distance and the environment": ultrasonic ranging, capacitive touch and a
 * MEMS accelerometer from the inside (content/analog/signals). */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.signalsKit;
  const SK = EL.semiKit;
  const TAU = Math.PI * 2;
  const r4 = (v) => (v == null || !isFinite(v) ? null : Number(v.toPrecision(4)));

  /* ======================================================================== ultrasonic ranger */
  EL.sim('ultrasonic-ranger', {
    title: 'Ultrasonic ranging: time of flight and the speed of sound',
    kind: 'bench',
    category: 'analog',
    subcategory: 'conversion',
    description: 'An ultrasonic module sends a short 40 kHz burst, waits for the echo from a wall and times the round trip. Move the wall, change the air temperature and see why a ranger that assumes 343 m/s reads wrong on a cold day.',
    howto:
      '* Press **Ping**: the transmitter sends eight cycles at 40 kHz; the echo pin goes high until the reflection comes back. The sound is slowed down 100 times so you can follow it.\n' +
      '* The microcontroller turns the echo time into distance: $d = c\\,t/2$ — half, because the sound goes there **and back**.\n' +
      '* Drag the **wall** (or use the slider) and read the echo time on the timing diagram.\n' +
      '* Change the **air temperature**: the speed of sound is about $c \\approx 331.3 + 0.606\\,T$ m/s ($T$ in °C). A program that always uses 343 m/s reads long in cold air and short in hot air. Tick **correct for temperature** to use a measured temperature instead.',
    defaults: { d: 1, T: 20, compensate: false, auto: false },
    create(root, params, ctx) {
      const U = EL.util;
      const c = ctx.canvas({ height: (w) => (w >= 760 ? 420 : 470) });
      const g = c.g;
      const SLOW = 100, CASS = 343, DMAX = 4;
      let d = U.clamp(Number(params.d) || 1, 0.05, DMAX);
      let Tc = U.clamp(params.T == null ? 20 : Number(params.T), -20, 40);
      let comp = !!params.compensate;
      let auto = !!params.auto;
      let tp = null; // real time since the last ping (s), null when idle
      let pings = 0, lastEcho = null, geoNow = null, drag = false, idle = 0;

      function calc() {
        const cs = K.soundSpeed(Tc);
        const t = (2 * d) / cs;
        const cA = comp ? cs : CASS;
        const dm = (cA * t) / 2;
        return { c: cs, t, cA, dm, err: dm - d };
      }
      let m = calc();
      const api = {
        state: () => ({
          d, T: Tc, c: r4(m.c), t: r4(m.t), tUs: r4(m.t * 1e6), cAssumed: r4(m.cA), dMeasured: r4(m.dm), err: r4(m.err), errPct: r4((100 * m.err) / d),
          compensate: comp, auto, pings, lastEcho: lastEcho == null ? null : r4(lastEcho),
        }),
        set(p) {
          if (p.d != null) { d = U.clamp(Number(p.d), 0.05, DMAX); slD.set(d); }
          if (p.T != null) { Tc = U.clamp(Number(p.T), -20, 40); slT.set(Tc); }
          if (p.compensate != null) { comp = !!p.compensate; tgC.input.checked = comp; }
          if (p.auto != null) { auto = !!p.auto; tgA.input.checked = auto; }
          changed();
          if (p.ping) ping();
        },
        destroy() {},
      };
      function changed() {
        m = calc();
        ctx.emit(api.state());
        loop.redraw();
      }
      function ping() {
        tp = 0;
        loop.play && loop.play();
      }

      function geo(W, H) {
        const sceneH = W >= 760 ? 220 : 230;
        const bw = W >= 760 ? 190 : 0;
        return { scene: { x: 10, y: 10, w: W - 20 - bw, h: sceneH }, side: bw ? { x: W - bw - 6, y: 10, w: bw - 4, h: H - 20 } : null, timing: { x: 96, y: sceneH + 34, w: W - 96 - 16 - bw, h: H - sceneH - 34 - 30 } };
      }
      const wallX = (r) => r.x + 104 + (d / DMAX) * (r.w - 104 - 40);

      function drawScene(T, r) {
        K.panel(g, r.x, r.y, r.w, r.h, {});
        const my = r.y + r.h / 2 - 6;
        // module: a small board with two round transducers
        const mx = r.x + 16;
        g.save();
        D.roundRect(g, mx, my - 56, 40, 112, 5);
        g.fillStyle = T.dark ? '#1e4e8c' : '#2a62b0';
        g.fill();
        g.restore();
        [[-28, 'T'], [28, 'R']].forEach(([dy, l]) => {
          g.save();
          g.fillStyle = T.metal;
          g.strokeStyle = T.line;
          g.lineWidth = 1.5;
          g.beginPath();
          g.arc(mx + 40, my + dy, 22, -Math.PI / 2, Math.PI / 2);
          g.fill();
          g.stroke();
          g.restore();
          D.label(g, l, mx + 20, my + dy, { align: 'center', size: 12, bold: true, color: '#ffffff' });
        });
        D.label(g, 'transmitter', mx + 66, my - 46, { size: 10, color: T.muted });
        D.label(g, 'receiver', mx + 66, my + 48, { size: 10, color: T.muted });
        // wall
        const wx = wallX(r);
        g.save();
        g.fillStyle = K.alpha(T.muted, T.dark ? 0.35 : 0.25);
        g.fillRect(wx, r.y + 18, 16, r.h - 52);
        g.strokeStyle = T.ink;
        g.lineWidth = 2;
        g.strokeRect(wx, r.y + 18, 16, r.h - 52);
        g.strokeStyle = K.alpha(T.ink, 0.4);
        g.lineWidth = 1;
        g.beginPath();
        for (let y = r.y + 24; y < r.y + r.h - 34; y += 10) { g.moveTo(wx + 2, y + 6); g.lineTo(wx + 14, y); }
        g.stroke();
        g.restore();
        D.label(g, 'wall (drag)', wx + 8, r.y + 10, { align: 'center', size: 10.5, bold: true, color: T.muted });
        // distance dimension
        const x0 = mx + 62, yd = r.y + r.h - 18;
        D.arrow(g, x0, yd, wx, yd, { color: T.ink, width: 1.3, head: 6 });
        D.arrow(g, wx, yd, x0, yd, { color: T.ink, width: 1.3, head: 6 });
        D.label(g, 'd = ' + K.eng(d, 'm'), (x0 + wx) / 2, yd - 9, { align: 'center', size: 11, bold: true, color: T.ink, bg: K.alpha(T.panel, 0.9), pad: 2 });
        // thermometer
        D.label(g, 'air ' + Tc + ' °C', r.x + r.w - 10, r.y + 12, { align: 'right', size: 11.5, bold: true, color: Tc < 10 ? T.accent : Tc > 28 ? T.bad : T.ink });
        D.label(g, 'c = ' + m.c.toFixed(1) + ' m/s', r.x + r.w - 10, r.y + 28, { align: 'right', size: 10.5, mono: true, color: T.muted });
        // the burst traveling out and back (sound slowed down)
        if (tp != null) {
          const px = (wx - x0) / d; // pixels per meter along the path
          const dist = m.c * tp; // meters traveled
          const burstLen = (8 / 40000) * m.c * px * 6; // drawn longer than true scale so it is visible
          const col = T.accent;
          if (dist <= d) {
            const x = x0 + dist * px;
            for (let k = 0; k < 4; k++) {
              const xx = x - k * Math.max(5, burstLen / 4);
              if (xx < x0) break;
              g.save();
              g.strokeStyle = K.alpha(col, 0.9 - k * 0.18);
              g.lineWidth = 2;
              g.beginPath();
              g.arc(xx - 30, my - 28, 30, -0.5, 0.5);
              g.stroke();
              g.restore();
            }
          } else if (dist <= 2 * d) {
            const x = wx - (dist - d) * px;
            for (let k = 0; k < 4; k++) {
              const xx = x + k * Math.max(5, burstLen / 4);
              if (xx > wx) break;
              g.save();
              g.strokeStyle = K.alpha(T.analog, (0.9 - k * 0.18) * Math.max(0.35, 1 - (dist - d) / (2 * d)));
              g.lineWidth = 2;
              g.beginPath();
              g.arc(xx + 30, my + 28, 30, Math.PI - 0.5, Math.PI + 0.5);
              g.stroke();
              g.restore();
            }
          }
          D.label(g, 'sound slowed down 100×', r.x + r.w - 10, r.y + r.h - 12, { align: 'right', size: 10, color: T.muted });
        }
      }

      function drawTiming(T, r) {
        const tMax = Math.max(0.006, niceT(1.15 * m.t + 0.0006));
        const X = (t) => r.x + (t / tMax) * r.w;
        const rows = [['trigger', T.ink], ['40 kHz burst', T.accent], ['echo pin', T.analog]];
        const rh = r.h / 3;
        const tB = 0.0002; // the burst starts after the 10 µs trigger plus some set-up time (drawn schematic)
        const now = tp == null ? null : tp;
        rows.forEach(([lab, col], k) => {
          const y0 = r.y + k * rh + rh * 0.78, y1 = r.y + k * rh + rh * 0.25;
          D.label(g, lab, r.x - 8, (y0 + y1) / 2, { align: 'right', size: 10.5, bold: true, color: col });
          g.save();
          g.strokeStyle = K.alpha(T.line, 0.8);
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(r.x, y0); g.lineTo(r.x + r.w, y0);
          g.stroke();
          g.strokeStyle = col;
          g.lineWidth = 2;
          g.beginPath();
          if (k === 0) {
            const w = Math.max(3, X(0.00001) - r.x);
            g.moveTo(r.x, y0); g.lineTo(r.x + 2, y0); g.lineTo(r.x + 2, y1); g.lineTo(r.x + 2 + w, y1); g.lineTo(r.x + 2 + w, y0); g.lineTo(r.x + r.w, y0);
          } else if (k === 1) {
            g.moveTo(r.x, (y0 + y1) / 2);
            const xs = X(tB), xe = X(tB + 0.0002);
            g.lineTo(xs, (y0 + y1) / 2);
            for (let i = 1; i < 32; i++) g.lineTo(xs + ((xe - xs) * i) / 32, (y0 + y1) / 2 + (i % 2 ? -1 : 1) * (y0 - y1) * 0.45);
            g.lineTo(xe, (y0 + y1) / 2);
            g.lineTo(r.x + r.w, (y0 + y1) / 2);
            // the faint echo burst arriving
            const xr = X(tB + m.t), xre = X(tB + m.t + 0.0002);
            g.moveTo(xr, (y0 + y1) / 2);
            for (let i = 1; i < 32; i++) g.lineTo(xr + ((xre - xr) * i) / 32, (y0 + y1) / 2 + (i % 2 ? -1 : 1) * (y0 - y1) * 0.18);
            g.lineTo(xre, (y0 + y1) / 2);
          } else {
            const xs = X(tB + 0.0002), xe = X(tB + 0.0002 + m.t);
            g.moveTo(r.x, y0); g.lineTo(xs, y0); g.lineTo(xs, y1); g.lineTo(xe, y1); g.lineTo(xe, y0); g.lineTo(r.x + r.w, y0);
          }
          g.stroke();
          g.restore();
        });
        // the echo width
        const ye = r.y + 2 * rh + rh * 0.25 - 10;
        const xs = X(tB + 0.0002), xe = X(tB + 0.0002 + m.t);
        D.label(g, 'echo time t = 2d/c = ' + K.eng(m.t, 's'), Math.max(xs + 4, Math.min((xs + xe) / 2, r.x + r.w - 110)), ye, { align: 'center', size: 11, bold: true, color: T.analog, bg: K.alpha(T.simBg, 0.85), pad: 2 });
        // time axis
        const yA = r.y + r.h + 4;
        const n = [4, 5, 6, 3].find((k) => [1, 2, 2.5, 5].includes(Number(((tMax / k) / Math.pow(10, Math.floor(Math.log10(tMax / k) + 1e-9))).toPrecision(4)))) || 4;
        for (let i = 0; i <= n; i++) {
          const t = (tMax * i) / n;
          D.label(g, i === 0 ? '0' : K.eng(t, 's'), X(t), yA + 8, { align: i === n ? 'right' : 'center', size: 10, mono: true, color: T.muted });
        }
        if (now != null && now <= tMax) {
          const x = X(now);
          K.dashed(g, x, r.y, x, r.y + r.h, K.alpha(T.ink, 0.6), [3, 3], 1.2);
        }
      }
      function niceT(t) {
        const e = Math.floor(Math.log10(t));
        for (const mm of [1, 1.5, 2, 3, 4, 5, 6, 8, 10]) { const v = mm * Math.pow(10, e); if (v >= t) return v; }
        return 10 * Math.pow(10, e);
      }

      function drawSide(T, r) {
        K.panel(g, r.x, r.y, r.w, r.h, { title: 'Microcontroller' });
        const rows = [
          ['echo time', K.eng(m.t, 's'), T.analog],
          ['speed it uses', m.cA.toFixed(1) + ' m/s', comp ? T.good : T.ink],
          ['distance = c·t/2', K.eng(m.dm, 'm'), T.accent],
          ['true distance', K.eng(d, 'm'), T.ink],
          ['error', (m.err >= 0 ? '+' : '−') + K.eng(Math.abs(m.err), 'm') + ' (' + ((100 * m.err) / d >= 0 ? '+' : '−') + Math.abs((100 * m.err) / d).toFixed(1) + ' %)', Math.abs(m.err / d) > 0.01 ? T.bad : T.good],
        ];
        const bh = Math.min(46, (r.h - 34) / rows.length - 6);
        rows.forEach(([t, v, col], k) => K.valueBox(g, r.x + 8, r.y + 26 + k * (bh + 6), r.w - 16, bh, t, v, col, T));
      }

      const roT = ctx.readout('Echo time', { color: 'var(--c-analog)' });
      const roC = ctx.readout('Speed of sound');
      const roM = ctx.readout('Measured distance', { color: 'var(--c-accent)' });
      const roE = ctx.readout('Error');
      let noteKey = '';
      function narrate() {
        const e = (100 * m.err) / d;
        const key = comp ? 'comp' : Math.abs(e) < 0.6 ? 'ok' : e > 0 ? 'long' : 'short';
        if (key === noteKey) return;
        noteKey = key;
        const md = {
          comp: '**Corrected for temperature.** The program now uses $c = 331.3 + 0.606\\,T$ from a temperature sensor, so the reading matches the true distance. (Humidity matters too, but much less: about 0.1–0.6 % between dry and humid air.)',
          ok: '**At about 20 °C the assumed 343 m/s is right**, so the reading is accurate. Change the temperature to see the error appear.',
          long: '**Cold air: sound is slower than the 343 m/s the program assumes**, so the echo takes longer and the reading comes out too long. At −20 °C the error is about 7.5 %.',
          short: '**Hot air: sound is faster than assumed**, so the echo comes back sooner and the reading is too short.',
        }[key];
        ctx.note(md);
      }

      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        const Gm = geo(c.W, c.H);
        geoNow = Gm;
        const st = Math.min(dt || 0, 0.1);
        if (tp != null) {
          tp += st / SLOW;
          if (tp >= m.t + 0.0012) {
            pings++;
            lastEcho = m.t;
            tp = null;
            idle = 0;
            ctx.emit(api.state());
          }
        } else if (auto) {
          idle += st;
          if (idle > 0.6) ping();
        }
        c.clear();
        drawScene(T, Gm.scene);
        drawTiming(T, Gm.timing);
        if (Gm.side) drawSide(T, Gm.side);
        roT.set(K.eng(m.t, 's'));
        roC.set(m.c.toFixed(1) + ' m/s');
        roM.set(K.eng(m.dm, 'm'));
        roE.set(((100 * m.err) / d >= 0 ? '+' : '−') + Math.abs((100 * m.err) / d).toFixed(1) + ' %');
        narrate();
      });
      function pick(p) {
        const r = geoNow.scene;
        d = U.clamp(((p.x - 8 - r.x - 104) / (r.w - 144)) * DMAX, 0.05, DMAX);
        d = Math.round(d * 100) / 100;
        slD.set(d);
        changed();
      }
      c.cv.addEventListener('pointerdown', (e) => {
        if (!geoNow) return;
        const p = c.pos(e), r = geoNow.scene;
        const wx = wallX(r);
        if (p.x < wx - 24 || p.x > wx + 40 || p.y < r.y || p.y > r.y + r.h) return;
        drag = true;
        c.cv.setPointerCapture && c.cv.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      c.cv.addEventListener('pointermove', (e) => {
        const p = c.pos(e);
        if (drag) return pick(p);
        const r = geoNow && geoNow.scene;
        c.cv.style.cursor = r && Math.abs(p.x - wallX(r) - 8) < 30 && p.y > r.y && p.y < r.y + r.h ? 'ew-resize' : '';
      });
      const end = () => { drag = false; };
      c.cv.addEventListener('pointerup', end);
      c.cv.addEventListener('pointercancel', end);

      ctx.button('Ping', () => ping(), 'small primary');
      const tgA = ctx.toggle({ label: 'Repeat', value: auto, onChange: (v) => { auto = v; idle = 1; changed(); } });
      const slD = ctx.slider({ label: 'Distance to the wall', min: 0.05, max: DMAX, step: 0.01, value: d, fmt: (v) => K.eng(v, 'm'), onInput: (v) => { d = v; changed(); } });
      const slT = ctx.slider({ label: 'Air temperature', min: -20, max: 40, step: 1, value: Tc, fmt: (v) => v + ' °C', onInput: (v) => { Tc = v; changed(); } });
      const tgC = ctx.toggle({ label: 'Correct for temperature', value: comp, onChange: (v) => { comp = v; changed(); } });
      changed();
      return api;
    },
  });

  /* ======================================================================== capacitive touch */
  const RS = [1e6, 2.2e6, 4.7e6, 10e6];
  EL.sim('capacitive-touch', {
    title: 'Capacitive touch: timing an RC charge',
    kind: 'animation',
    category: 'analog',
    subcategory: 'conversion',
    description: 'A copper pad under a plastic cover forms a small capacitor. A microcontroller charges it through a large resistor and counts how long the pin takes to reach its logic threshold. A finger near the pad adds capacitance, so the count goes up: that is a touch.',
    howto:
      '* The pin first pulls the pad to 0 V, then lets it charge through $R$. It counts clock ticks until the voltage crosses the input threshold (about half the supply).\n' +
      '* The pad’s own capacitance to the ground plane is about 10 pF. Your finger is a conductor connected (loosely) to ground, so it adds a few picofarads more as it comes close.\n' +
      '* Time to threshold: $t = RC\\,\\ln\\!\\left(\\dfrac{V_{DD}}{V_{DD} - V_{th}}\\right) \\approx 0.69\\,RC$ for a threshold at half the supply.\n' +
      '* Move the **finger** and change $R$: a larger $R$ stretches the times so the counts change by more, at the cost of a slower, more noise-prone reading. The program calls it a touch when the count rises 30 % above the baseline, which is taken with the finger 20 mm away (there it still adds about 0.8 pF to the pad’s 10 pF, so the baseline is a little longer than $0.69 \\times R \\times 10\\,\\text{pF}$).',
    defaults: { dist: 10, R: 1e6 },
    create(root, params, ctx) {
      const U = EL.util;
      const c = ctx.canvas({ height: (w) => (w >= 760 ? 400 : 640) });
      const g = c.g;
      const VDD = 3.3, CPAD = 10e-12, FCLK = 16e6, VTH = 0.5;
      let dist = U.clamp(params.dist == null ? 10 : Number(params.dist), 0, 20);
      let R = RS.includes(Number(params.R)) ? Number(params.R) : 1e6;
      let tA = 0;
      const Cf = () => 12e-12 / (1 + dist / 1.5);
      const tTo = (C) => R * C * Math.log(1 / (1 - VTH));
      function calc() {
        const C = CPAD + Cf();
        const t = tTo(C), tb = tTo(CPAD + 12e-12 / (1 + 20 / 1.5));
        return { C, t, tb, n: Math.round(t * FCLK), nb: Math.round(tb * FCLK), touched: t > 1.3 * tb };
      }
      let m = calc();
      const api = {
        state: () => ({ dist, R, Cpad: CPAD, Cfinger: r4(Cf()), C: r4(m.C), t: r4(m.t), tBase: r4(m.tb), counts: m.n, countsBase: m.nb, touched: m.touched, Vth: VTH * VDD, Vdd: VDD }),
        set(p) {
          if (p.dist != null) { dist = U.clamp(Number(p.dist), 0, 20); slF.set(dist); }
          if (p.R != null && RS.includes(Number(p.R))) { R = Number(p.R); segR.set(String(R)); }
          changed();
        },
        destroy() {},
      };
      function changed() {
        m = calc();
        ctx.emit(api.state());
        loop.redraw();
      }

      function geo(W, H) {
        if (W >= 760) {
          const lw = Math.min(300, W * 0.32);
          return { pad: { x: 10, y: 10, w: lw, h: H - 20 }, circ: { x: lw + 20, y: 10, w: Math.min(300, W * 0.3), h: H - 20 }, plot: { x: lw + 20 + Math.min(300, W * 0.3) + 56, y: 34, w: W - (lw + 20 + Math.min(300, W * 0.3) + 56) - 16, h: H - 34 - 50 } };
        }
        const hw = (W - 30) / 2;
        return { pad: { x: 10, y: 10, w: hw, h: 300 }, circ: { x: 20 + hw, y: 10, w: hw, h: 300 }, plot: { x: 56, y: 344, w: W - 56 - 16, h: H - 344 - 46 } };
      }

      function drawPad(T, r) {
        K.panel(g, r.x, r.y, r.w, r.h, { title: 'Pad, cover and finger' });
        const cx = r.x + r.w / 2;
        const pcbY = r.y + r.h - 70, coverY = pcbY - 26;
        // PCB with ground plane and the pad
        g.save();
        g.fillStyle = T.dark ? '#24603a' : '#3c8a54';
        g.fillRect(r.x + 14, pcbY, r.w - 28, 22);
        g.fillStyle = T.copper;
        g.fillRect(cx - 40, pcbY - 4, 80, 5);
        g.fillRect(r.x + 14, pcbY - 4, 34, 5);
        g.fillRect(r.x + r.w - 48, pcbY - 4, 34, 5);
        g.fillStyle = K.alpha(T.accent, T.dark ? 0.2 : 0.14);
        g.fillRect(r.x + 14, coverY, r.w - 28, 18);
        g.strokeStyle = T.line;
        g.strokeRect(r.x + 14, coverY, r.w - 28, 18);
        g.restore();
        D.label(g, 'plastic cover', r.x + 20, coverY + 9, { size: 10, color: T.muted });
        D.label(g, 'pad', cx, pcbY + 12, { align: 'center', size: 10, bold: true, color: '#ffffff' });
        D.label(g, 'ground', r.x + 31, pcbY + 12, { align: 'center', size: 9, color: '#ffffff' });
        // field lines: pad to ground, and pad to finger
        g.save();
        g.strokeStyle = K.alpha(T.field, 0.7);
        g.lineWidth = 1.2;
        for (const sgn of [-1, 1]) {
          for (let k = 0; k < 2; k++) {
            g.beginPath();
            const xa = cx + sgn * (30 - k * 10), xb = sgn < 0 ? r.x + 30 + k * 8 : r.x + r.w - 30 - k * 8;
            g.moveTo(xa, pcbY - 4);
            g.quadraticCurveTo((xa + xb) / 2, pcbY - 30 - k * 14, xb, pcbY - 4);
            g.stroke();
          }
        }
        g.restore();
        // finger
        const pxmm = Math.min(5, (coverY - r.y - 90) / 20);
        const fy = coverY - 2 - dist * pxmm;
        g.save();
        g.fillStyle = T.dark ? '#c99a7c' : '#e8bfa0';
        g.strokeStyle = T.dark ? '#e7c3a8' : '#a57250';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(cx - 26, r.y + 26);
        g.lineTo(cx - 26, fy - 22);
        g.quadraticCurveTo(cx - 26, fy, cx, fy);
        g.quadraticCurveTo(cx + 26, fy, cx + 26, fy - 22);
        g.lineTo(cx + 26, r.y + 26);
        g.fill();
        g.stroke();
        g.restore();
        const nl = Math.round(1 + 5 * (Cf() / 12e-12));
        g.save();
        g.strokeStyle = K.alpha(T.accent, 0.85);
        g.lineWidth = 1.4;
        for (let k = 0; k < nl; k++) {
          const x = cx - 22 + (k + 0.5) * (44 / nl);
          g.beginPath();
          g.moveTo(x, pcbY - 4);
          g.lineTo(x, fy);
          g.stroke();
        }
        g.restore();
        D.label(g, dist === 0 ? 'touching the cover' : 'finger ' + dist + ' mm above', cx + 34, fy - 14, { size: 10.5, bold: true, color: T.ink, bg: K.alpha(T.panel, 0.9), pad: 2 });
        D.label(g, 'C_{finger} ≈ ' + K.eng(Cf(), 'F'), cx + 34, fy + 4, { size: 10.5, color: T.accent, bg: K.alpha(T.panel, 0.9), pad: 2 });
        D.label(g, 'C_{pad} ≈ 10 pF to ground', cx, pcbY + 40, { align: 'center', size: 10.5, color: T.field });
      }

      function vNow(C, t) { return VDD * (1 - Math.exp(-t / (R * C))); }
      function drawCircuit(T, r, ph) {
        K.panel(g, r.x, r.y, r.w, r.h, { title: 'The circuit' });
        const s = Math.min(1, r.w / 290);
        const P = (x, y) => [r.x + x * s, r.y + y];
        const [bx] = P(40, 0), yT = r.y + 60, yB = r.y + 230;
        const [nx] = P(150, 0), [cfx] = P(214, 0), [mx] = P(264, 0);
        const C = m.C;
        const tc = ph * m.t * 2.2; // where we are in the charge (s)
        const charging = ph < 0.92;
        const vc = charging ? vNow(C, tc) : 0;
        const i = charging ? (VDD - vc) / R : 0;
        D.wire(g, [[bx, yT + 40], [bx, yT], [P(70, 0)[0], yT]]);
        D.resistor(g, P(70, 0)[0], yT, P(130, 0)[0], yT, { ohms: R, v: i * R, i, label: 'R ' + K.eng(R, 'Ω') });
        D.wire(g, [[P(130, 0)[0], yT], [mx, yT]]);
        D.dot(g, nx, yT, 3.2);
        D.dot(g, cfx, yT, 3.2);
        D.wire(g, [[nx, yT], [nx, yT + 60]]);
        D.capacitor(g, nx, yT + 60, nx, yT + 100, { value: CPAD, v: vc, i: (i * CPAD) / C });
        D.label(g, 'C_{pad}', nx - 20, yT + 80, { align: 'right', size: 11, bold: true, color: T.field });
        D.wire(g, [[nx, yT + 100], [nx, yB]]);
        D.wire(g, [[cfx, yT], [cfx, yT + 60]]);
        D.capacitor(g, cfx, yT + 60, cfx, yT + 100, { value: Cf(), v: vc, i: (i * Cf()) / C, color: T.accent });
        D.label(g, 'C_{finger}', cfx + 18, yT + 80, { size: 11, bold: true, color: T.accent });
        D.wire(g, [[cfx, yT + 100], [cfx, yB]]);
        D.wire(g, [[bx, yB - 40], [bx, yB], [cfx, yB]]);
        D.battery(g, bx, yT + 40, bx, yB - 40, { v: VDD, i: -i, label: '3.3 V' });
        D.ground(g, nx, yB + 8);
        // the MCU pin
        D.meterPin(g, mx, yT, { i: 0, v: vc });
        g.save();
        D.roundRect(g, mx, yT - 26, Math.max(30, r.x + r.w - 10 - mx), 52, 6);
        g.fillStyle = K.alpha(T.panel, 0.95);
        g.fill();
        g.strokeStyle = T.line;
        g.stroke();
        g.restore();
        D.label(g, 'MCU', mx + 8, yT - 12, { size: 10.5, bold: true, color: T.ink });
        D.label(g, 'pin', mx + 8, yT + 10, { size: 10, color: T.muted });
        D.label(g, 'V_{pad} = ' + vc.toFixed(2) + ' V', nx + 8, yT - 14, { size: 11, bold: true, mono: true, color: vc >= VTH * VDD ? T.good : T.trace2 });
        D.label(g, charging ? (vc >= VTH * VDD ? 'above threshold' : 'charging…') : 'pin pulls the pad to 0 V', r.x + 10, yB + 30, { size: 10.5, color: T.muted });
      }

      function drawPlot(T, r, ph) {
        const tMax = 2.2 * tTo(CPAD + 12e-12);
        const ax = D.axes(g, r, { x: [0, tMax * 1e6], y: [0, VDD], ticksX: 5, ticksY: 6, fmtX: (v) => U.sig(v, 3), fmtY: (v) => v.toFixed(2), xLabel: 'time after release (µs)', yLabel: 'pad voltage (V)' });
        const curve = (C, col, w, dash) => {
          const pts = [];
          for (let k = 0; k <= 160; k++) { const t = (tMax * k) / 160; pts.push([t * 1e6, vNow(C, t)]); }
          D.plot(g, ax, pts, { color: col, width: w, dash });
        };
        const yth = ax.Y(VTH * VDD);
        K.dashed(g, r.x, yth, r.x + r.w, yth, K.alpha(T.bad, 0.8), [6, 4], 1.4);
        D.label(g, 'logic threshold ' + (VTH * VDD).toFixed(2) + ' V', r.x + r.w - 4, yth - 10, { align: 'right', size: 10.5, color: T.bad, bg: K.alpha(T.simBg, 0.85), pad: 2 });
        curve(CPAD + 12e-12 / (1 + 20 / 1.5), K.alpha(T.muted, 0.9), 1.8, [5, 4]);
        curve(m.C, T.accent, 2.6);
        const xb = ax.X(m.tb * 1e6), xt = ax.X(m.t * 1e6);
        K.dashed(g, xb, yth, xb, r.y + r.h, K.alpha(T.muted, 0.8), [3, 3], 1.2);
        K.dashed(g, xt, yth, xt, r.y + r.h, K.alpha(T.accent, 0.8), [3, 3], 1.2);
        D.dot(g, xt, yth, 4.5, T.accent);
        D.label(g, 'finger away: ' + K.eng(m.tb, 's') + ' = ' + m.nb + ' counts', r.x + 8, r.y + 12, { size: 10.5, color: T.muted, bg: K.alpha(T.simBg, 0.85), pad: 2 });
        D.label(g, 'now: ' + K.eng(m.t, 's') + ' = ' + m.n + ' counts', r.x + 8, r.y + 30, { size: 10.5, bold: true, color: T.accent, bg: K.alpha(T.simBg, 0.85), pad: 2 });
        D.label(g, m.touched ? 'TOUCH' : 'no touch', r.x + r.w - 8, r.y + r.h - 20, { align: 'right', size: 14, bold: true, color: m.touched ? T.good : T.muted, bg: K.alpha(T.simBg, 0.85), pad: 3 });
        if (ph < 0.92) {
          const t = ph * m.t * 2.2;
          if (t <= tMax) D.dot(g, ax.X(t * 1e6), ax.Y(vNow(m.C, t)), 5, T.ink);
        }
      }

      const roC = ctx.readout('Total capacitance');
      const roT = ctx.readout('Time to threshold', { color: 'var(--c-accent)' });
      const roN = ctx.readout('Count at 16 MHz');
      const roS = ctx.readout('Result');
      let noteKey = '';
      function narrate() {
        const key = (m.touched ? 't' + Math.round(Cf() * 1e13) + '|' + Math.round((100 * (m.t - m.tb)) / m.tb) : dist < 8 ? 'near' : 'far') + '|' + R;
        if (key === noteKey) return;
        noteKey = key;
        let md = m.touched ? '**Touch detected.** The finger has added ' + K.eng(Cf(), 'F') + ' to the pad’s 10 pF, so the charge takes ' + Math.round((100 * (m.t - m.tb)) / m.tb) + ' % longer than the baseline.' : dist < 8 ? '**Close, but not over the line.** The finger adds a little capacitance and the count creeps up; the program waits for a 30 % rise so that noise and drift do not trigger it. A thicker cover means a smaller change.' : '**No finger nearby.** The count is the baseline the program remembers (and slowly re-learns, to follow temperature and humidity).';
        if (R >= 4.7e6) md += ' With a large $R$ the counts are bigger and the reading finer, but a high-resistance node picks up more noise.';
        ctx.note(md);
      }

      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        const Gm = geo(c.W, c.H);
        tA += Math.min(dt || 0, 0.1);
        const ph = (tA % 2.4) / 2.4; // one measurement every 2.4 s on screen
        c.clear();
        drawPad(T, Gm.pad);
        drawCircuit(T, Gm.circ, ph);
        drawPlot(T, Gm.plot, ph);
        roC.set(K.eng(m.C, 'F'));
        roT.set(K.eng(m.t, 's'));
        roN.set(m.n + ' (baseline ' + m.nb + ')');
        roS.set(m.touched ? 'touch' : 'no touch');
        narrate();
      });
      ctx.playbar(loop, { reset: () => { tA = 0; } });
      const slF = ctx.slider({ label: 'Finger above the cover', min: 0, max: 20, step: 0.5, value: dist, fmt: (v) => (v === 0 ? 'touching' : v + ' mm'), onInput: (v) => { dist = v; changed(); } });
      const segR = ctx.segmented({ label: 'Charging resistor $R$', options: RS.map((v) => [String(v), K.eng(v, 'Ω')]), value: String(R), onChange: (v) => { R = Number(v); changed(); } });
      changed();
      return api;
    },
  });

  /* ======================================================================== MEMS accelerometer */
  // One sensing axis: proof mass 0.4 µg on springs of 0.4 N/m (about 10 nm per g, resonance 5 kHz);
  // differential comb capacitors, 100 fF each at rest with a 1.3 µm gap.
  const MEMS = { m: 4e-10, k: 0.4, gap: 1.3e-6, C0: 100e-15, sens: 0.33, mid: 1.65, lsb: 16384 };
  EL.sim('mems-accelerometer', {
    title: 'Inside a MEMS accelerometer: a proof mass between capacitor plates',
    kind: 'animation',
    category: 'analog',
    subcategory: 'conversion',
    description: 'A tiny silicon mass hangs on springs between fixed comb fingers. Tilt the chip or accelerate it and the mass lags behind by a few nanometers, unbalancing two capacitors. Watch the output and work out the tilt angle from gravity.',
    howto:
      '* Gravity pulls on the **proof mass** like an acceleration of 1 g. Along the sensing axis the chip feels $a_x = g\\sin\\theta$ when tilted by $\\theta$; flat, it reads zero.\n' +
      '* The mass lags behind the frame by $x = ma/k$ — about 10 nm per g here — closing one gap and opening the other. The two capacitances change by about a femtofarad, which the on-chip electronics turn into a voltage or a number.\n' +
      '* Add a **push** (a car braking, a phone being shaken) along the axis and watch it add to the gravity reading: an accelerometer cannot tell tilt from acceleration on its own.\n' +
      '* With a second axis ($a_z = g\\cos\\theta$) the tilt comes out at any angle as $\\theta = \\text{atan2}(a_x, a_z)$. Movement in the drawing is exaggerated enormously.',
    defaults: { tilt: 20, accel: 0, vib: false },
    create(root, params, ctx) {
      const U = EL.util;
      const c = ctx.canvas({ height: (w) => (w >= 760 ? 400 : 620) });
      const g = c.g;
      let tilt = U.clamp(params.tilt == null ? 20 : Number(params.tilt), -90, 90);
      let accel = U.clamp(Number(params.accel) || 0, -2, 2);
      let vib = !!params.vib;
      let tA = 0;
      const hist = [];
      function calc(extra) {
        const th = (tilt * Math.PI) / 180;
        const ax = Math.sin(th) + accel + (extra || 0);
        const az = Math.cos(th);
        const x = -(MEMS.m * ax * 9.81) / MEMS.k; // the mass lags: it moves against the specific force
        const C1 = (MEMS.C0 * MEMS.gap) / (MEMS.gap + x), C2 = (MEMS.C0 * MEMS.gap) / (MEMS.gap - x);
        const Vout = MEMS.mid + MEMS.sens * ax;
        const counts = Math.round(U.clamp(ax, -2, 2 - 1 / MEMS.lsb) * MEMS.lsb);
        const tiltX = (Math.asin(U.clamp(ax, -1, 1)) * 180) / Math.PI;
        const tilt2 = (Math.atan2(ax, az) * 180) / Math.PI;
        return { ax, az, x, C1, C2, dC: C1 - C2, Vout, counts, tiltX, tilt2 };
      }
      let m = calc(0);
      const api = {
        state: () => {
          const s = calc(0);
          return { tilt, accel, vib, a: r4(s.ax), ax: r4(s.ax), az: r4(s.az), x: r4(s.x), C1: r4(s.C1), C2: r4(s.C2), dC: r4(s.dC), Vout: r4(s.Vout), counts: s.counts, tiltCalc: r4(s.tilt2), tiltFromX: r4(s.tiltX) };
        },
        set(p) {
          if (p.tilt != null) { tilt = U.clamp(Number(p.tilt), -90, 90); slT.set(tilt); }
          if (p.accel != null) { accel = U.clamp(Number(p.accel), -2, 2); slA.set(accel); }
          if (p.vib != null) { vib = !!p.vib; tgV.input.checked = vib; }
          changed();
        },
        destroy() {},
      };
      function changed() {
        m = calc(0);
        ctx.emit(api.state());
        loop.redraw();
      }

      function geo(W, H) {
        if (W >= 760) {
          const lw = Math.min(250, W * 0.27);
          const mw = Math.min(380, W * 0.4);
          return { chip: { x: 10, y: 10, w: lw, h: H - 20 }, mems: { x: lw + 20, y: 10, w: mw, h: H - 20 }, out: { x: lw + mw + 30, y: 10, w: W - lw - mw - 40, h: H - 20 } };
        }
        const hw = (W - 30) / 2;
        return { chip: { x: 10, y: 10, w: hw, h: 290 }, mems: { x: 20 + hw, y: 10, w: hw, h: 290 }, out: { x: 10, y: 310, w: W - 20, h: H - 320 } };
      }

      function drawChip(T, r, aNow) {
        K.panel(g, r.x, r.y, r.w, r.h, { title: 'The chip, tilted' });
        const cx = r.x + r.w / 2, cy = r.y + r.h * 0.42;
        const th = (tilt * Math.PI) / 180;
        g.save();
        g.translate(cx, cy);
        g.rotate(-th);
        // a small board with the chip on it
        g.fillStyle = T.dark ? '#24603a' : '#3c8a54';
        g.fillRect(-70, -8, 140, 16);
        g.fillStyle = T.dark ? '#2b2f36' : '#30343b';
        g.fillRect(-20, -22, 40, 14);
        g.restore();
        // sensing axis (along the board) and z axis
        const ux = Math.cos(-th), uy = Math.sin(-th);
        D.arrow(g, cx, cy, cx + ux * 70, cy + uy * 70, { color: T.accent, width: 2, head: 8 });
        D.label(g, 'x', cx + ux * 82, cy + uy * 82, { align: 'center', size: 12, bold: true, color: T.accent });
        D.arrow(g, cx, cy, cx + uy * 46, cy - ux * 46, { color: T.muted, width: 1.6, head: 7 });
        D.label(g, 'z', cx + uy * 56, cy - ux * 56, { align: 'center', size: 12, bold: true, color: T.muted });
        // gravity and its component along x
        const gx0 = cx, gy0 = cy + 6;
        D.arrow(g, gx0, gy0, gx0, gy0 + 64, { color: T.bad, width: 2.4, head: 9 });
        D.label(g, 'g', gx0 + 10, gy0 + 58, { size: 12, bold: true, color: T.bad });
        D.label(g, 'tilt θ = ' + tilt + '°', r.x + 10, r.y + r.h - 54, { size: 11.5, bold: true, color: T.ink });
        D.label(g, 'a_x = sin θ' + (accel ? ' + push' : '') + ' = ' + aNow.toFixed(3) + ' g', r.x + 10, r.y + r.h - 36, { size: 11, mono: true, color: T.accent });
        D.label(g, 'a_z = cos θ = ' + Math.cos(th).toFixed(3) + ' g', r.x + 10, r.y + r.h - 18, { size: 11, mono: true, color: T.muted });
      }

      function drawMems(T, r, s0) {
        K.panel(g, r.x, r.y, r.w, r.h, { title: 'Inside: the proof mass and comb fingers' });
        const cx = r.x + r.w / 2, cy = r.y + r.h / 2 + 4;
        const xs = U.clamp((s0.x / 1e-8) * 9, -24, 24); // 10 nm drawn as 9 px: exaggerated about a million times
        const mw = Math.min(r.w * 0.5, 170), mh = 110;
        // anchors and springs (left and right)
        const spring = (x0, x1, y) => {
          g.save();
          g.strokeStyle = T.muted;
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(x0, y);
          const n = 8;
          for (let k = 1; k < n; k++) g.lineTo(x0 + ((x1 - x0) * k) / n, y + (k % 2 ? -7 : 7));
          g.lineTo(x1, y);
          g.stroke();
          g.restore();
        };
        const aL = r.x + 16, aR = r.x + r.w - 16;
        g.save();
        g.fillStyle = K.alpha(T.muted, 0.5);
        g.fillRect(aL, cy - 30, 12, 60);
        g.fillRect(aR - 12, cy - 30, 12, 60);
        g.restore();
        spring(aL + 12, cx - mw / 2 + xs, cy);
        spring(cx + mw / 2 + xs, aR - 12, cy);
        // proof mass with fingers up and down
        const mx0 = cx - mw / 2 + xs;
        g.save();
        g.fillStyle = K.alpha(T.silicon || T.metal, 0.9);
        g.strokeStyle = T.ink;
        g.lineWidth = 1.5;
        g.fillRect(mx0, cy - 20, mw, 40);
        g.strokeRect(mx0, cy - 20, mw, 40);
        const nF = 4, pitch = mw / nF;
        for (let k = 0; k < nF; k++) {
          const fx = mx0 + pitch * (k + 0.5) - 4;
          g.fillRect(fx, cy - 20 - mh / 2 + 10, 8, mh / 2 - 10);
          g.strokeRect(fx, cy - 20 - mh / 2 + 10, 8, mh / 2 - 10);
          g.fillRect(fx, cy + 20, 8, mh / 2 - 10);
          g.strokeRect(fx, cy + 20, 8, mh / 2 - 10);
        }
        g.restore();
        D.label(g, 'proof mass', mx0 + mw / 2, cy, { align: 'center', size: 11, bold: true, color: T.ink });
        // fixed fingers: left set (C1) and right set (C2) of each moving finger
        const fixedCol1 = T.accent, fixedCol2 = T.analog;
        for (let k = 0; k < nF; k++) {
          const fx = cx - mw / 2 + pitch * (k + 0.5); // rest position of the moving finger
          for (const side of [-1, 1]) {
            const col = side < 0 ? fixedCol1 : fixedCol2;
            const x = fx + side * 14 - 3;
            g.save();
            g.fillStyle = K.alpha(col, 0.75);
            g.fillRect(x, cy - 20 - mh / 2 + 4, 6, mh / 2 - 10);
            g.fillRect(x, cy + 26, 6, mh / 2 - 10);
            g.restore();
          }
        }
        // fixed electrode rails
        g.save();
        g.fillStyle = K.alpha(fixedCol1, 0.5);
        g.fillRect(cx - mw / 2 - 10, cy - 20 - mh / 2 - 4, mw + 20, 8);
        g.fillStyle = K.alpha(fixedCol2, 0.5);
        g.fillRect(cx - mw / 2 - 10, cy + 20 + mh / 2 - 14, mw + 20, 8);
        g.restore();
        D.label(g, 'C_1 = ' + (s0.C1 * 1e15).toFixed(2) + ' fF', cx, cy - 20 - mh / 2 - 16, { align: 'center', size: 11, bold: true, color: fixedCol1 });
        D.label(g, 'C_2 = ' + (s0.C2 * 1e15).toFixed(2) + ' fF', cx, cy + 20 + mh / 2 + 6, { align: 'center', size: 11, bold: true, color: fixedCol2 });
        D.label(g, 'mass moves ' + (s0.x >= 0 ? '+' : '−') + K.eng(Math.abs(s0.x), 'm'), r.x + 10, r.y + r.h - 28, { size: 11, mono: true, bold: true, color: T.ink });
        D.label(g, 'drawn about a million times larger', r.x + 10, r.y + r.h - 12, { size: 10, color: T.muted });
        // the sensing direction
        D.arrow(g, r.x + r.w - 70, r.y + 34, r.x + r.w - 24, r.y + 34, { color: T.accent, width: 1.8, head: 7 });
        D.label(g, 'x', r.x + r.w - 16, r.y + 34, { size: 11, bold: true, color: T.accent });
      }

      function drawOut(T, r, s0) {
        K.panel(g, r.x, r.y, r.w, r.h, { title: 'Output' });
        const bw = (r.w - 24) / 2, bh = 42;
        K.valueBox(g, r.x + 8, r.y + 26, bw, bh, 'analog: 1.65 V + 0.33 V/g', s0.Vout.toFixed(3) + ' V', T.analog, T);
        K.valueBox(g, r.x + 16 + bw, r.y + 26, bw, bh, 'digital: 16,384 per g', String(s0.counts), T.accent, T);
        K.valueBox(g, r.x + 8, r.y + 76, bw, bh, 'tilt from x only: asin', isFinite(s0.tiltX) ? s0.tiltX.toFixed(1) + '°' : '—', T.ink, T);
        K.valueBox(g, r.x + 16 + bw, r.y + 76, bw, bh, 'tilt from x and z: atan2', s0.tilt2.toFixed(1) + '°', T.good, T);
        // strip chart of a_x
        const pr = { x: r.x + 44, y: r.y + 150, w: r.w - 56, h: r.h - 150 - 30 };
        const ax = D.axes(g, pr, { x: [0, 1], y: [-2, 2], ticksX: 4, ticksY: 4, tickLabels: false, crossY: 0 });
        for (let j = 0; j <= 4; j++) D.label(g, String(-2 + j), pr.x - 6, pr.y + pr.h - (j * pr.h) / 4, { align: 'right', size: 10, mono: true, color: T.muted });
        D.label(g, 'a_x (g), last few seconds', pr.x, pr.y - 10, { size: 10.5, color: T.muted });
        if (hist.length > 1) D.plot(g, ax, hist.map((v, i) => [i / (HN - 1), U.clamp(v, -2, 2)]), { color: T.accent, width: 2 });
      }
      const HN = 180;

      const roA = ctx.readout('$a_x$', { color: 'var(--c-accent)' });
      const roX = ctx.readout('Mass movement');
      const roC = ctx.readout('$C_1 - C_2$');
      const roV = ctx.readout('Analog output', { color: 'var(--c-analog)' });
      const roT = ctx.readout('Tilt (atan2)', { color: 'var(--c-good)' });
      let noteKey = null; // not '': the plain-tilt state has an empty key and must still be narrated
      function narrate() {
        const key = (vib ? 'v' : '') + (accel !== 0 ? 'a' : '') + (Math.abs(tilt) > 60 ? 'steep' : '');
        if (key === noteKey) return;
        noteKey = key;
        let md = '**Tilt sensing with gravity.** The reading along x is $\\sin\\theta$ in g, so $\\theta = \\arcsin(a_x)$. Near ±90° the sine flattens and a small error in $a_x$ gives a big error in angle — combine two axes with atan2 to fix that.';
        if (/steep/.test(key)) md = '**Steep tilt.** $\\sin\\theta$ changes slowly near ±90°, so the x axis alone is a poor tilt sensor here; the z axis changes fast instead. atan2 of the two stays accurate at any angle.';
        if (/a/.test(key)) md += ' The **push** adds straight onto the gravity reading: the sensor cannot tell a tilted chip from an accelerating one. Phones and drones add a gyroscope to sort out which is which.';
        if (/v/.test(key)) md += ' **Vibration** shows as a fast wobble on top; averaging (a low-pass filter) removes it when only the tilt is wanted.';
        ctx.note(md);
      }

      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        const Gm = geo(c.W, c.H);
        const st = Math.min(dt || 0, 0.1);
        tA += st;
        const extra = vib ? 0.35 * Math.sin(TAU * 3.1 * tA) + 0.12 * Math.sin(TAU * 7.3 * tA) : 0;
        const s0 = calc(extra);
        if (st > 0 || hist.length === 0) {
          hist.push(s0.ax);
          while (hist.length > HN) hist.shift();
        }
        c.clear();
        drawChip(T, Gm.chip, s0.ax);
        drawMems(T, Gm.mems, s0);
        drawOut(T, Gm.out, s0);
        roA.set(s0.ax.toFixed(3) + ' g');
        roX.set((s0.x >= 0 ? '+' : '−') + K.eng(Math.abs(s0.x), 'm'));
        roC.set(((s0.dC >= 0 ? '+' : '−') + (Math.abs(s0.dC) * 1e15).toFixed(3)) + ' fF');
        roV.set(s0.Vout.toFixed(3) + ' V');
        roT.set(s0.tilt2.toFixed(1) + '°');
        narrate();
      });
      ctx.playbar(loop, { reset: () => { tA = 0; hist.length = 0; } });
      const slT = ctx.slider({ label: 'Tilt θ', min: -90, max: 90, step: 1, value: tilt, fmt: (v) => v + '°', onInput: (v) => { tilt = v; changed(); } });
      const slA = ctx.slider({ label: 'Push along x', min: -2, max: 2, step: 0.05, value: accel, fmt: (v) => (v > 0 ? '+' : '') + v.toFixed(2) + ' g', onInput: (v) => { accel = v; changed(); } });
      const tgV = ctx.toggle({ label: 'Vibration', value: vib, onChange: (v) => { vib = v; changed(); } });
      changed();
      return api;
    },
  });
})();
