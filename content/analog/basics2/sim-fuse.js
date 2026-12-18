/* Conductors, sources and meters — animation: fuse-blow
 * A 12 V circuit protected by a glass cartridge fuse. Current heats the fuse element (I²R);
 * when it reaches its melting point the element parts and the circuit opens. Compare a
 * fast-acting fuse with a time-delay (slow-blow) one on a lamp, a motor with a starting surge,
 * an overload and a short circuit, and watch what happens to thin wiring when the fuse is too big.
 *
 * Thermal model (one time constant per part, heat as a fraction of the melting point):
 *   fuse:  dh/dt = ((I / Imin)² − h) / τf,  Imin = 1.45 × rating, τf = 0.5 s (fast) or 8 s (time-delay)
 *   wire:  dw/dt = ((I / 3 A)² − w) / 20 s, insulation fails at w = 2.5
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;

  const VS = 12;
  const RATINGS = [1, 2, 3.15, 5, 10];
  const TAU = { fast: 0.5, slow: 8 };
  const IMIN = 1.45; // minimum melting current as a multiple of the rating
  const IW = 3; // wiring rated 3 A
  const TAUW = 20;
  const WLIM = 2.5;
  const LOADS = {
    lamp: { name: '12 V, 18 W lamp', short: 'lamp', I: () => 1.5 },
    motor: { name: 'DC motor (starting surge)', short: 'motor', I: (t) => 1.5 + 7.5 * Math.exp(-t / 0.15) },
    overload: { name: 'Overload: 60 W heater', short: 'heater', I: () => 5 },
    short: { name: 'Short circuit', short: 'short', I: () => 30 },
  };

  EL.sim('fuse-blow', {
    title: 'Inside a fuse: fast-acting or time-delay?',
    kind: 'animation',
    category: 'analog',
    subcategory: 'basics',
    description: 'Current heats a fuse element until it melts and opens the circuit. Compare fast-acting and slow-blow fuses on a lamp, a motor’s starting surge, an overload and a short circuit — and see why the fuse must suit the wire.',
    howto:
      '* Pick a **fuse type**, a **rating** and a **load**; the switch closes and the whole run plays in about six seconds — slowed down when the fuse blows in milliseconds, speeded up when things take minutes (the badge on the graph shows the time scale).\n' +
      '* The close-up shows the element: it glows as it heats, and parts when it reaches its melting point. The graph tracks the element heat (as a percentage of melting) and the wire heat (as a percentage of the insulation limit).\n' +
      '* Try the **motor**: its starting current is six times its running current for a fraction of a second. Which fuse type survives the start?\n' +
      '* Try a **10 A** fuse on the **overload**: 5 A never blows it, and the 3 A wiring cooks instead. On the **short circuit** a 10 A fast fuse still clears in time, but a 10 A time-delay fuse lets the wiring reach its limit first.\n' +
      '* After a fuse blows, read the voltmeter across it: the full 12 V appears across an open fuse.\n' +
      '* Press **Meter** and put the two probes on the ends of the fuse. On ohms a good fuse reads a tiny fraction of an ohm and a blown one reads open circuit; on volts a good one drops only millivolts.',
    defaults: { fuse: 'fast', rating: 2, load: 'motor' },
    create(root, params, ctx) {
      const K = EL.b2Kit;
      const c = ctx.canvas({ height: (w) => (w < 620 ? Math.round((Math.min(w, 430) * 770) / 340) : Math.min(520, Math.round((w * 440) / 860))) });
      const g = c.g;
      let fuse = params.fuse === 'slow' ? 'slow' : 'fast';
      let rating = RATINGS.indexOf(Number(params.rating)) >= 0 ? Number(params.rating) : 2;
      let load = LOADS[params.load] ? params.load : 'motor';

      /* ------------------------------------------------------------ physics */
      let run = null; // precomputed run
      let simT = 0;
      let wallAfter = 0; // wall time since the fuse blew (for the melting animation)
      let phase = 0;
      let smoke = [];
      let soot = 0;
      let lastNote = '';

      /** Round a time window up to 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6 or 8 × a power of ten. */
      function niceUp(x) {
        const e = Math.floor(Math.log10(x));
        for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) {
          const v = Number((m * Math.pow(10, e)).toPrecision(3));
          if (v >= x * 0.9999) return v;
        }
        return Math.pow(10, e + 1);
      }
      /** Integrate the heat equations up to tEnd; record a point every `every` seconds when given. */
      function integrate(tEnd, every) {
        const tf = TAU[fuse];
        const Im = IMIN * rating;
        const Ifn = LOADS[load].I;
        let t = 0;
        let h = 0;
        let w = 0;
        let tMelt = null;
        let tSmoke = null;
        const pts = every ? [[0, Ifn(0), 0, 0]] : null;
        let nextRec = every || 0;
        while (t < tEnd) {
          let dt = t < 0.05 ? 2e-5 : t < 2 ? 4e-4 : t < 20 ? 0.004 : 0.02;
          if (every) dt = Math.min(dt, every / 2);
          const I = tMelt == null ? Ifn(t + dt / 2) : 0;
          const hs = Math.pow(I / Im, 2);
          h = hs + (h - hs) * Math.exp(-dt / tf);
          const ws = Math.pow(I / IW, 2);
          w = ws + (w - ws) * Math.exp(-dt / TAUW);
          t += dt;
          if (tMelt == null && h >= 1) {
            tMelt = t;
            h = 1;
            if (pts) pts.push([t, I, 1, w]);
          }
          if (tSmoke == null && w >= WLIM) tSmoke = t;
          if (pts && t >= nextRec) {
            pts.push([t, tMelt != null ? 0 : I, Math.min(h, 1.2), w]);
            nextRec += every;
          }
          if (!pts && tMelt != null) break;
        }
        return { pts, tMelt, tSmoke };
      }
      function precompute() {
        const first = integrate(150, 0);
        let window;
        if (first.tMelt != null) window = first.tMelt * 1.3;
        else if (first.tSmoke != null) window = first.tSmoke * 1.3;
        else window = load === 'motor' ? 3 : 5 * TAU[fuse];
        window = niceUp(window);
        const r = integrate(window * 1.0001, window / 900);
        const Ipk = Math.max.apply(null, r.pts.map((p) => p[1]));
        // a violent melt (arc, blackened glass): a short circuit, or a surge of six times the rating or more
        return { pts: r.pts, tMelt: r.tMelt, tSmoke: r.tSmoke, window, rate: window / 6, Ipk, violent: load === 'short' || Ipk >= 6 * rating };
      }

      function sample(t) {
        const P = run.pts;
        if (t <= 0) return P[0];
        let lo = 0;
        let hi = P.length - 1;
        if (t >= P[hi][0]) return P[hi];
        while (hi - lo > 1) {
          const m = (lo + hi) >> 1;
          if (P[m][0] <= t) lo = m;
          else hi = m;
        }
        const a = P[lo];
        const b = P[hi];
        const f = (t - a[0]) / Math.max(1e-12, b[0] - a[0]);
        return [t, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f];
      }

      function now() {
        const s = sample(simT);
        const blown = run.tMelt != null && simT >= run.tMelt;
        const I = blown ? 0 : s[1];
        return { I, h: blown ? 1 : s[2], w: s[3], blown, smoking: run.tSmoke != null && simT >= run.tSmoke };
      }

      function restart() {
        run = precompute();
        simT = 0;
        wallAfter = 0;
        smoke = [];
        soot = 0;
        lastNote = '';
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        if (c.W >= 620) {
          return { VW: 860, VH: 440, cir: { x: 8, y: 8, w: 322, h: 424 }, cu: { x: 340, y: 8, w: 512, h: 214 }, gr: { x: 340, y: 230, w: 512, h: 202 } };
        }
        return { VW: 340, VH: 770, cir: { x: 4, y: 6, w: 332, h: 300 }, cu: { x: 4, y: 314, w: 332, h: 196 }, gr: { x: 4, y: 518, w: 332, h: 246 } };
      }

      /* ------------------------------------------------------------ drawing */
      /** pv: the potentials of its two leads, for the multimeter. The fuse is painted here by hand, so it is
       * recorded for the meter as a very small resistance (0.06 Ω ÷ its rating in amperes), or as an open
       * circuit once it has blown: the two tests the lesson teaches (volts across it, ohms through it) work. */
      function fuseSymbol(T, x1, x2, y, m, pv) {
        const len = x2 - x1;
        const bx = x1 + len * 0.18;
        const bw = len * 0.64;
        D.wire(g, [[x1, y], [bx, y]], { v: pv[0] });
        D.wire(g, [[bx + bw, y], [x2, y]], { v: pv[1] });
        D.meterPart(g, 'resistor', bx, y, bx + bw, y, { label: 'R_{fuse}', ohms: m.blown ? Infinity : 0.03 * (2 / rating), v: pv[0] - pv[1], i: m.I });
        g.save();
        D.roundRect(g, bx, y - 8, bw, 16, 3);
        g.fillStyle = T.simBg;
        g.fill();
        g.strokeStyle = T.wire;
        g.lineWidth = 2;
        g.stroke();
        g.strokeStyle = K.heatColor(m.h, T.wire);
        g.lineWidth = 2.5;
        g.beginPath();
        if (m.blown) {
          g.moveTo(bx, y);
          g.lineTo(bx + bw * 0.38, y);
          g.moveTo(bx + bw * 0.62, y);
          g.lineTo(bx + bw, y);
        } else {
          g.moveTo(bx, y);
          g.lineTo(bx + bw, y);
        }
        g.stroke();
        g.restore();
      }

      /** vL: the voltage across the load, for the multimeter. */
      function drawLoad(T, x, yT, yB, m, vL) {
        const cy = (yT + yB) / 2;
        const on = m.I > 0.05;
        if (load === 'lamp') {
          D.wire(g, [[x, yT], [x, cy - 18]], { v: vL });
          D.wire(g, [[x, cy + 18], [x, yB]], { v: 0 });
          D.lamp(g, x, cy, 18, on ? Math.min(1, m.I / 1.5) : 0, { v: vL, i: m.I });
        } else if (load === 'motor') {
          D.wire(g, [[x, yT], [x, cy - 20]], { v: vL });
          D.wire(g, [[x, cy + 20], [x, yB]], { v: 0 });
          // the motor is painted by hand: tell the multimeter what its two leads carry
          D.meterPin(g, x, cy - 20, { i: -m.I });
          D.meterPin(g, x, cy + 20, { i: m.I });
          g.save();
          g.fillStyle = T.simBg;
          g.strokeStyle = T.wire;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(x, cy, 20, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
          D.label(g, 'M', x, cy + 1, { align: 'center', bold: true, size: 15 });
          if (on) {
            const a = (phase / 25) % (Math.PI * 2);
            g.save();
            g.strokeStyle = T.accent;
            g.lineWidth = 2;
            g.beginPath();
            g.arc(x, cy, 27, a, a + 1.3);
            g.stroke();
            g.restore();
          }
        } else if (load === 'overload') {
          // a 60 W heater on 12 V (2.4 Ω), drawing its 5 A from what is left after the fuse's drop
          D.resistor(g, x, yT, x, yB, { len: 70, glow: on ? 'rgba(255,120,40,0.8)' : null, color: on ? K.mix(T.wire, '#ff6a1a', 0.6) : T.wire, ohms: m.I > 0.01 ? vL / m.I : (VS * VS) / 60, v: vL, i: m.I });
        } else {
          D.wire(g, [[x, yT], [x, yB]], { width: 4.5, color: T.wire, v: 0 });
          g.save();
          g.strokeStyle = T.bad;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x - 10, cy - 14);
          g.lineTo(x + 8, cy - 4);
          g.lineTo(x - 8, cy + 4);
          g.lineTo(x + 10, cy + 14);
          g.stroke();
          g.restore();
        }
        return cy;
      }

      function drawCircuit(T, b, m) {
        K.panel(g, b.x, b.y, b.w, b.h, 'CIRCUIT');
        const narrow = b.h < 320;
        const xL = b.x + 46;
        const xR = b.x + b.w - (narrow ? 70 : 66);
        const yT = b.y + (narrow ? 92 : 128);
        const yB = b.y + b.h - (narrow ? 44 : 70);
        const midY = (yT + yB) / 2;
        const xS1 = xL + 34;
        const xS2 = xS1 + 40;
        const xF1 = xS2 + 16;
        const xF2 = Math.min(xR - 26, xF1 + (narrow ? 110 : 120));
        const wcol = K.mix(T.wire, '#ff5a1a', Math.min(1, Math.max(0, (m.w - 1) / (WLIM - 1))) * 0.85);
        // voltage across the fuse (the voltmeter's reading); for the multimeter, the potentials above the
        // battery's − terminal: the supply side of the fuse, and the load side. A short circuit pulls the
        // battery's terminal voltage down to the fuse's drop until the fuse blows.
        const vf = m.blown ? VS : m.I * 0.03 * (2 / rating);
        const vTop = load === 'short' && !m.blown ? vf : VS;
        const vLoad = vTop - vf;
        // wiring
        D.wire(g, [[xL, midY - 16], [xL, yT], [xS1, yT]], { color: wcol, v: vTop });
        D.wire(g, [[xS2, yT], [xF1, yT]], { color: wcol, v: vTop });
        D.wire(g, [[xF2, yT], [xR, yT]], { color: wcol, v: vLoad });
        D.wire(g, [[xR, yB], [xL, yB], [xL, midY + 16]], { color: wcol, v: 0 });
        D.battery(g, xL, midY - 16, xL, midY + 16, { cells: 2, volts: VS, v: vTop, i: -m.I });
        D.label(g, '12 V', xL - 14, midY - 34, { align: 'right', bold: true, size: 12.5 });
        D.switch(g, xS1, yT, xS2, yT, { closed: true, len: 40, i: m.I });
        D.label(g, 'S', (xS1 + xS2) / 2, yT + 18, { align: 'center', size: 11.5, color: T.muted, bold: true });
        fuseSymbol(T, xF1, xF2, yT, m, [vTop, vLoad]);
        D.label(g, 'F · ' + U2(rating) + ' A ' + (fuse === 'fast' ? 'fast' : 'time-delay'), (xF1 + xF2) / 2, yT + 22, { align: 'center', size: 11.5, bold: true, color: T.ink });
        drawLoad(T, xR, yT, yB, m, vLoad);
        const ld = LOADS[load];
        D.label(g, ld.short, xR, yB + 16, { align: 'center', size: 11.5, color: T.muted, bold: true });
        D.label(g, 'wiring rated 3 A', (xL + xR) / 2, yB + 16, { align: 'center', size: 11, color: m.smoking ? T.bad : T.muted, bold: m.smoking });
        // voltmeter across the fuse
        const vmx = (xF1 + xF2) / 2;
        const vmy = yT - (narrow ? 48 : 56);
        g.save();
        g.strokeStyle = T.accent;
        g.lineWidth = 1.4;
        g.setLineDash([4, 3]);
        g.beginPath();
        g.moveTo(xF1 + 3, yT - 2);
        g.lineTo(vmx - 14, vmy + 8);
        g.moveTo(xF2 - 3, yT - 2);
        g.lineTo(vmx + 14, vmy + 8);
        g.stroke();
        g.restore();
        D.dot(g, xF1 + 3, yT, 3, T.accent);
        D.dot(g, xF2 - 3, yT, 3, T.accent);
        D.meterSymbol(g, vmx, vmy, 'V', { r: 14, v: vf, i: 0 });
        K.tag(g, vf >= 1 ? vf.toFixed(1) + ' V' : (vf * 1000).toFixed(0) + ' mV', vmx + 20, vmy, { mono: true, bold: true, color: m.blown ? T.bad : T.ink });
        // current flow
        if (m.I > 0.01) {
          const loop = [[xL, midY - 16], [xL, yT], [xR, yT], [xR, yB], [xL, yB], [xL, midY + 16]];
          D.flow(g, loop, phase, { spacing: 24 });
        }
        // amps tag
        K.tag(g, 'I = ' + fmtA(m.I), xL + 12, b.y + 34, { mono: true, bold: true, size: 12.5 });
        // smoke from overheated wiring
        smoke.forEach((p) => {
          g.save();
          g.fillStyle = K.alpha(T.muted, 0.35 * (1 - p.age / p.life));
          g.beginPath();
          g.arc(p.x, p.y, p.r * (1 + p.age), 0, Math.PI * 2);
          g.fill();
          g.restore();
        });
        return { xL, xR, yT, yB };
      }

      function drawCloseUp(T, b, m) {
        K.panel(g, b.x, b.y, b.w, b.h, 'CLOSE-UP: ' + U2(rating) + ' A ' + (fuse === 'fast' ? 'FAST-ACTING' : 'TIME-DELAY') + ' FUSE');
        const pad = 22;
        const tx = b.x + pad + 26;
        const tw = b.w - 2 * pad - 52;
        const ty = b.y + 52;
        const th = Math.min(74, b.h * 0.36);
        const cy = ty + th / 2;
        // glass tube
        g.save();
        D.roundRect(g, tx, ty, tw, th, th / 2.4);
        g.fillStyle = K.alpha(T.dark ? '#bcd6ee' : '#a9c4dc', T.dark ? 0.1 : 0.18);
        g.fill();
        if (soot > 0) {
          const gr = g.createRadialGradient(tx + tw / 2, cy, 4, tx + tw / 2, cy, tw * 0.32);
          gr.addColorStop(0, 'rgba(40,36,34,' + 0.75 * soot + ')');
          gr.addColorStop(1, 'rgba(40,36,34,0)');
          g.fillStyle = gr;
          g.fill();
        }
        g.strokeStyle = K.alpha(T.ink, 0.45);
        g.lineWidth = 1.5;
        g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.55)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(tx + th * 0.5, ty + 7);
        g.lineTo(tx + tw - th * 0.5, ty + 7);
        g.stroke();
        g.restore();
        // end caps
        const capW = 30;
        [tx - 8, tx + tw - capW + 8].forEach((x) => {
          g.save();
          const gr = g.createLinearGradient(0, ty - 4, 0, ty + th + 4);
          gr.addColorStop(0, '#e3e6ea');
          gr.addColorStop(0.5, '#a9afb8');
          gr.addColorStop(1, '#d1d5db');
          D.roundRect(g, x, ty - 4, capW, th + 8, 5);
          g.fillStyle = gr;
          g.fill();
          g.strokeStyle = '#7d848e';
          g.lineWidth = 1;
          g.stroke();
          g.restore();
        });
        // element
        const ex1 = tx + capW - 6;
        const ex2 = tx + tw - capW + 6;
        const col = K.heatColor(m.h, T.dark ? '#b9c0c9' : '#7f8892');
        const glow = m.h > 0.5 && !m.blown;
        const melt = m.blown ? Math.min(1, wallAfter / 0.5) : 0;
        const gap = m.blown ? 6 + 26 * melt : 0;
        const mid = (ex1 + ex2) / 2;
        g.save();
        if (glow) {
          g.shadowColor = col;
          g.shadowBlur = 10 + 16 * (m.h - 0.5);
        }
        g.strokeStyle = m.blown ? K.heatColor(Math.max(0, 0.9 - wallAfter * 0.6), T.dark ? '#b9c0c9' : '#7f8892') : col;
        g.lineCap = 'round';
        if (fuse === 'fast') {
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(ex1, cy);
          g.lineTo(mid - gap / 2, cy);
          g.moveTo(mid + gap / 2, cy);
          g.lineTo(ex2, cy);
          g.stroke();
        } else {
          // a thicker wire with a spring-wound section and a solder bead that soaks up heat
          g.lineWidth = 3.4;
          g.beginPath();
          const coilA = ex1 + (mid - ex1) * 0.15;
          const coilB = mid - 18;
          g.moveTo(ex1, cy);
          g.lineTo(coilA, cy);
          const turns = 7;
          for (let k = 0; k <= turns * 12; k++) {
            const f = k / (turns * 12);
            g.lineTo(coilA + (coilB - coilA) * f, cy + Math.sin(f * turns * Math.PI * 2) * 9);
          }
          g.lineTo(mid - gap / 2, cy);
          g.moveTo(mid + gap / 2, cy);
          g.lineTo(ex2, cy);
          g.stroke();
          g.restore();
          g.save();
          if (!m.blown || melt < 1) {
            g.fillStyle = m.blown ? K.alpha(col, 1 - melt) : K.mix('#c9cbd0', col, Math.min(1, m.h * 1.1));
            g.beginPath();
            g.ellipse(mid + (m.blown ? 14 : 0), cy, 11 * (1 - 0.5 * melt), 8 * (1 - 0.5 * melt), 0, 0, Math.PI * 2);
            g.fill();
          }
        }
        g.restore();
        // molten droplets at the gap
        if (m.blown) {
          g.save();
          g.fillStyle = K.heatColor(Math.max(0, 0.95 - wallAfter * 0.5));
          [[-gap / 2, 0, 3.4], [gap / 2, 0, 3.4], [-gap / 2 + 5, 7 * melt, 2], [gap / 2 - 6, 9 * melt, 2.2]].forEach(([dx, dy, r]) => {
            g.beginPath();
            g.arc(mid + dx, cy + dy, r, 0, Math.PI * 2);
            g.fill();
          });
          g.restore();
          if (run.violent && wallAfter < 0.45 && EL.acKit && EL.acKit.spark) EL.acKit.spark(g, mid - gap / 2, cy, mid + gap / 2, cy, 1 - wallAfter / 0.45);
        }
        // markings
        D.label(g, U2(rating) + 'A 250V', tx + capW + 10, ty + th + 16, { size: 11, mono: true, color: T.muted });
        const typeTxt = fuse === 'fast' ? 'F = fast-acting' : b.w < 400 ? 'T = time-lag' : 'T = time-lag (slow-blow)';
        D.label(g, typeTxt, tx + tw - capW - 6, ty + th + 16, { size: 11, color: T.muted, align: 'right' });
        // heat bar
        const by = ty + th + 44;
        K.bar(g, tx, by, tw, 10, m.h, { color: m.blown ? T.bad : K.heatColor(Math.min(0.85, Math.max(0.45, m.h))), mark: 1, label: 'Element heat (melts at 100 %)', value: Math.round(m.h * 100) + ' %' });
        if (m.blown) {
          const msg = run.violent ? (b.w < 400 ? 'Blown: violent melt, glass blackened' : 'Blown: violent melt, glass blackened (a heavy overcurrent)') : b.w < 400 ? 'Blown: element parted cleanly' : 'Blown: element parted cleanly (a modest overload)';
          K.tag(g, msg, b.x + b.w / 2, ty - 14, { align: 'center', bold: true, color: T.bad, size: 11.5 });
        }
      }

      function drawGraph(T, b, m) {
        K.panel(g, b.x, b.y, b.w, b.h, 'HEAT AND CURRENT');
        const r = { x: b.x + 46, y: b.y + 34, w: b.w - 46 - 46, h: b.h - 34 - 44 };
        const win = run.window;
        const Imax = [1, 2, 2.5, 5, 10, 20, 25, 50].find((v) => v >= run.Ipk * 1.08) || 50;
        const map = D.axes(g, r, {
          x: [0, win], y: [0, 125], ticksX: b.w < 420 ? 3 : 5, ticksY: 5,
          fmtX: (v) => ctx.fmt(v, 's'), fmtY: (v) => Math.round(v) + '%',
        });
        // right axis for current
        for (let j = 0; j <= 5; j++) {
          const v = (Imax * j) / 5;
          D.label(g, U2(v) + (j === 5 ? ' A' : ''), r.x + r.w + 6, r.y + r.h - (j * r.h) / 5, { size: 10.5, color: T.muted, mono: true });
        }
        // 100 % line
        g.save();
        g.strokeStyle = T.bad;
        g.setLineDash([5, 4]);
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(r.x, map.Y(100));
        g.lineTo(r.x + r.w, map.Y(100));
        g.stroke();
        g.restore();
        K.tag(g, 'melts / insulation fails', r.x + r.w - 4, map.Y(100) - 9, { size: 10, color: T.bad, align: 'right' });
        const P = run.pts.filter((p) => p[0] <= simT);
        if (simT > 0) P.push(sample(simT));
        const blownAt = run.tMelt;
        const Ipts = P.map((p) => [p[0], ((blownAt != null && p[0] > blownAt ? 0 : p[1]) / Imax) * 125]);
        D.plot(g, map, Ipts, { color: T.trace2, width: 1.6, dash: [5, 3] });
        D.plot(g, map, P.map((p) => [p[0], Math.min(125, (p[3] / WLIM) * 100)]), { color: T.trace3, width: 2 });
        D.plot(g, map, P.map((p) => [p[0], Math.min(125, p[2] * 100)]), { color: T.trace1, width: 2.4 });
        // legend
        const ly = b.y + b.h - 13;
        const items = [['fuse heat', T.trace1], ['wire heat', T.trace3], ['current (A)', T.trace2]];
        let lx = r.x;
        items.forEach(([t, col]) => {
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 2.4;
          g.beginPath();
          g.moveTo(lx, ly);
          g.lineTo(lx + 16, ly);
          g.stroke();
          g.restore();
          lx += 20 + D.label(g, t, lx + 20, ly, { size: 11, color: T.muted }) + 14;
        });
        // time-scale badge: one second on screen shows this much of the run
        const scale = run.rate * EL.settings.get('animSpeed');
        const sm = (scale < 0.95 ? 'slow-mo' : scale > 1.05 ? 'time-lapse' : 'real time') + ': 1 s = ' + ctx.fmt(scale, 's');
        K.tag(g, sm, b.x + b.w - 10, b.y + 13, { align: 'right', size: 10.5, color: T.muted, mono: true });
      }

      const U2 = (v) => EL.util.sig(v, 3);
      const fmtA = (I) => (I <= 0 ? '0 A' : ctx.fmt(I, 'A'));

      function narrate(m) {
        let md;
        const fuseWord = fuse === 'fast' ? 'fast-acting' : 'time-delay';
        if (m.blown) {
          md = 'The ' + U2(rating) + ' A ' + fuseWord + ' fuse **blew after ' + ctx.fmt(run.tMelt, 's') + '**. The circuit is open: the current is zero and the voltmeter across the fuse now reads the **full 12 V** — the quick live test for an open fuse.';
          if (run.tSmoke != null && run.tSmoke < run.tMelt) md += ' But the wiring reached its insulation limit first (at ' + ctx.fmt(run.tSmoke, 's') + '): this fuse is **too big for the wire** it is supposed to protect.';
          else if (LOADS[load].I(10) > rating && (load === 'lamp' || load === 'motor')) md += ' Nothing was wrong with the load: the fuse is rated **below the normal running current**, so it was bound to blow.';
          else if (load === 'motor') md += ' Nothing was wrong with the motor: the fuse was **too fast for its starting surge**. A time-delay fuse of the same rating would ride through it.';
          else if (rating > IW * 1.1) md += ' The wiring stayed safe this time, because a fault this heavy blows any fuse quickly. But a ' + U2(rating) + ' A fuse is still **too big for 3 A wiring**: try it on the overload.';
          else md += ' The wiring stayed safe: the fuse did its job.';
        } else if (m.smoking) {
          md = '**The wiring insulation is smoking**, yet the ' + U2(rating) + ' A fuse is still intact. A fuse protects only if its rating is at or below what the **wire** can carry; a 3 A wire needs a fuse of about 3 A or less.';
        } else if (simT >= run.window * 0.999) {
          const hPct = Math.round(m.h * 100);
          md = 'Steady state: ' + fmtA(m.I) + ' holds the element at about ' + hPct + ' % of its melting point, so the fuse will carry this current indefinitely.';
          if (load === 'motor') md += ' The ' + fuseWord + ' fuse rode through the starting surge.';
        } else {
          md = 'Switch closed: ' + fmtA(m.I) + ' flows. Every bit of it passes through the thin fuse element, whose $I^2R$ heating raises its temperature.';
          if (load === 'motor') md += ' A motor draws several times its running current while it spins up.';
        }
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      function frame(dt) {
        const T = ctx.theme();
        if (dt > 0) {
          const before = now();
          simT = Math.min(run.window, simT + dt * run.rate);
          const m0 = now();
          if (m0.blown) {
            if (!before.blown) wallAfter = 0;
            wallAfter += dt;
            if (run.violent) soot = Math.min(1, soot + dt * 3);
          }
          phase += dt * (m0.I > 0.01 ? 40 + 22 * Math.log2(1 + m0.I) : 0);
          if (m0.smoking && smoke.length < 40 && Math.random() < dt * 12) {
            const L = currentLayout;
            smoke.push({ x: L.cir.x + 60 + Math.random() * (L.cir.w - 120), y: L.cir.y + L.cir.h - (L.VW < 500 ? 46 : 72), vx: (Math.random() - 0.5) * 10, vy: -18 - Math.random() * 16, r: 3 + Math.random() * 3, age: 0, life: 1.6 + Math.random() });
          }
          smoke.forEach((p) => {
            p.age += dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          });
          smoke = smoke.filter((p) => p.age < p.life);
        } else if (now().blown) {
          wallAfter = Math.max(wallAfter, 1);
          if (run.violent) soot = 1;
        }
        const m = now();
        currentLayout = layout();
        const L = currentLayout;
        const f = K.fit(c, L.VW, L.VH);
        c.clear();
        g.save();
        g.translate(f.ox, f.oy);
        g.scale(f.s, f.s);
        drawCircuit(T, L.cir, m);
        drawCloseUp(T, L.cu, m);
        drawGraph(T, L.gr, m);
        g.restore();
        roI.set(fmtA(m.I));
        roH.set(Math.round(m.h * 100) + ' %');
        roW.set(Math.round((m.w / WLIM) * 100) + ' %');
        roT.set(ctx.fmt(simT, 's'));
        roS.set(m.blown ? 'blown (open)' : m.smoking ? 'intact — wiring smoking!' : 'intact');
        roS.style.setProperty('--ro', m.blown ? 'var(--c-bad)' : m.smoking ? 'var(--c-warn)' : 'var(--c-good)');
        narrate(m);
        ctx.emit(state());
      }
      let currentLayout = layout();

      /* ------------------------------------------------------------ controls */
      const loop = ctx.loop((dt) => frame(dt));
      ctx.playbar(loop, { reset: () => restart() });
      const segF = ctx.segmented({
        label: 'Fuse type',
        options: [['fast', 'Fast-acting (F)'], ['slow', 'Time-delay (T)']],
        value: fuse,
        onChange: (v) => { fuse = v; changed(); },
      });
      const selR = ctx.select({ label: 'Rating', options: RATINGS.map((r) => [String(r), r + ' A']), value: String(rating), onChange: (v) => { rating = Number(v); changed(); } });
      const selL = ctx.select({ label: 'Load', options: Object.keys(LOADS).map((k) => [k, LOADS[k].name]), value: load, onChange: (v) => { load = v; changed(); } });
      ctx.button('Replace fuse and switch on', () => changed(), 'small', 'reset');
      const roI = ctx.readout('Current');
      const roH = ctx.readout('Fuse heat', { color: 'var(--c-trace1)' });
      const roW = ctx.readout('Wiring heat', { color: 'var(--c-trace3)' });
      const roT = ctx.readout('Time since switch-on');
      const roS = ctx.readout('Fuse');
      function changed() {
        restart();
        if (EL.settings.get('motion') !== 'reduced') loop.play();
        loop.redraw();
      }
      ctx.onSettings(() => { lastNote = ''; });
      restart();

      function state() {
        const m = now();
        return {
          fuse, rating, load, I: m.I, heat: m.h, wireHeat: m.w / WLIM, blown: m.blown, smoking: m.smoking,
          tBlow: run.tMelt, t: simT, Vfuse: m.blown ? VS : m.I * 0.03 * (2 / rating), finished: simT >= run.window * 0.999,
        };
      }
      return {
        state,
        set(p) {
          if (p.fuse) { fuse = p.fuse === 'slow' ? 'slow' : 'fast'; segF.set(fuse); }
          if (p.rating != null) { rating = Number(p.rating); selR.input.value = String(rating); }
          if (p.load && LOADS[p.load]) { load = p.load; selL.input.value = load; }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
