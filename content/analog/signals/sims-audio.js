/* Sims for "Audio electronics": inside a moving-coil loudspeaker, and a two-way crossover network
 * (content/analog/signals). */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.signalsKit;
  const SK = EL.semiKit;
  const Z = EL.ac2Kit;
  const TAU = Math.PI * 2;

  /** Everyday comparison for a sound level in dB SPL. */
  function loudness(db) {
    if (db < 25) return 'barely audible';
    if (db < 40) return 'a quiet room';
    if (db < 55) return 'a quiet conversation';
    if (db < 70) return 'normal conversation';
    if (db < 85) return 'loud music, a busy street';
    if (db < 100) return 'very loud: limit the time';
    if (db < 115) return 'risk of hearing damage within minutes';
    return 'painfully loud';
  }

  /* ======================================================================== inside a loudspeaker */
  // A small 8 Ω full-range driver: voice coil 6.4 Ω + 0.17 mH, Bl 7 T·m, moving mass 15 g, resonance 50 Hz,
  // total Q 0.7, sensitivity 88 dB SPL for 2.83 V (1 W into 8 Ω) at 1 m.
  const SPK = { Re: 6.4, Le: 0.17e-3, Bl: 7, m: 0.015, fs: 50, Q: 0.7, sens: 88 };
  function speaker(V, f) {
    const w = TAU * f, w0 = TAU * SPK.fs;
    const Ze = Math.hypot(SPK.Re, w * SPK.Le);
    const I = V / Ze;
    const F = SPK.Bl * I;
    const k = SPK.m * w0 * w0, Rm = (w0 * SPK.m) / SPK.Q;
    const xRms = F / Math.hypot(k - SPK.m * w * w, w * Rm);
    const x = f / SPK.fs;
    const hp = (x * x) / Math.hypot(1 - x * x, x / SPK.Q);
    const lvl = (v) => SPK.sens + 20 * Math.log10(Math.max(v, 1e-9) / 2.83);
    const resp = 20 * Math.log10(hp) + 20 * Math.log10(SPK.Re / Ze);
    return { I, F, xPeak: xRms * Math.SQRT2, P: (V * V) / 8, SPL1m: V > 0 ? lvl(V) + resp : -Infinity, resp, lambda: 343 / f };
  }

  EL.sim('loudspeaker-inside', {
    title: 'Inside a loudspeaker: current, force, cone and sound',
    kind: 'animation',
    category: 'analog',
    subcategory: 'amplifiers',
    description: 'Follow the signal through a moving-coil loudspeaker: the amplifier’s voltage drives a current through the voice coil, the magnet turns it into a force, the cone moves and pushes pressure waves into the air. Change the level, the frequency and how far away you listen.',
    howto:
      '* The **voice coil** sits in the narrow gap of a permanent magnet. Current through it gives a force $F = B\\ell I$ that pushes the coil and the cone out and pulls them back in as the current alternates (dots and crosses show the current direction).\n' +
      '* The cone squeezes the air into **compressions** (dark bands) and **rarefactions** (light bands) that travel outward at about 343 m/s. The animation is slowed down enormously, and the cone movement is exaggerated.\n' +
      '* Raise the **frequency**: the wavelength shrinks from meters to centimeters, and the cone has to move far less for the same loudness. Low notes need large cone travel.\n' +
      '* Move the **listener**: every doubling of distance takes 6 dB off the sound level (the inverse-square law, outdoors, away from walls).\n' +
      '* Driver: 8 Ω nominal, sensitivity 88 dB SPL for 1 W at 1 m, resonance 50 Hz. The model treats the coil as its resistance and inductance only; a real driver’s impedance also rises to a peak at the resonance.',
    defaults: { V: 2.83, f: 200, d: 2 },
    create(root, params, ctx) {
      const U = EL.util;
      const c = ctx.canvas({ height: (w) => (w >= 760 ? 450 : 470) });
      const g = c.g;
      const DS = [0.5, 1, 2, 4, 8, 16];
      let V = U.clamp(params.V == null ? 2.83 : Number(params.V), 0, 10);
      let f = U.clamp(Number(params.f) || 200, 20, 20000);
      let d = DS.includes(Number(params.d)) ? Number(params.d) : 2;
      let sp = speaker(V, f);
      let ph = 0;
      const SPLd = () => sp.SPL1m - 20 * Math.log10(d);
      const r4 = (v) => (isFinite(v) ? Number(v.toPrecision(4)) : null);
      const api = {
        state: () => ({ V, f, d, P: r4(sp.P), I: r4(sp.I), F: r4(sp.F), xPeak: r4(sp.xPeak), SPL1m: r4(sp.SPL1m), SPLd: r4(SPLd()), lambda: r4(sp.lambda), resp: r4(sp.resp), sens: SPK.sens }),
        set(p) {
          if (p.V != null) { V = U.clamp(Number(p.V), 0, 10); slV.set(V); }
          if (p.f != null) { f = U.clamp(Number(p.f), 20, 20000); slF.set(K.logPos(f, 20, 20000, 300)); }
          if (p.d != null && DS.includes(Number(p.d))) { d = Number(p.d); segD.set(String(d)); }
          changed();
        },
        destroy() {},
      };
      function changed() {
        sp = speaker(V, f);
        ctx.emit(api.state());
        loop.redraw();
      }
      // visual frequency (Hz on screen) and on-screen wavelength, both following log f
      const lf = () => Math.log10(f / 20) / 3;
      const fVis = () => 0.5 + 1.6 * lf();
      const lamVis = () => 150 - 118 * lf();

      function drawSpeaker(T, ox, cy, s, disp, iSign, iMag) {
        const P = (x, y) => [ox + x * s, cy + y * s];
        const steel = T.metal;
        g.save();
        g.lineJoin = 'round';
        // back plate and center pole
        const rect = (x, y, w, h, fill, stroke) => {
          const [a, b] = P(x, y);
          g.fillStyle = fill;
          g.fillRect(a, b, w * s, h * s);
          if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.strokeRect(a, b, w * s, h * s); }
        };
        rect(0, -64, 16, 128, steel, T.line);
        rect(16, -12, 74, 24, steel, T.line);
        // magnet ring (shown cut in half: above and below the pole)
        const mag = K.alpha(T.bad, T.dark ? 0.55 : 0.4);
        rect(16, -64, 34, 40, mag, T.line);
        rect(16, 24, 34, 40, mag, T.line);
        // top plates
        rect(50, -64, 18, 46, steel, T.line);
        rect(50, 18, 18, 46, steel, T.line);
        g.restore();
        for (const yy of [-44, 44]) {
          D.label(g, 'S', P(24, 0)[0], P(0, yy)[1], { align: 'center', size: 10.5, bold: true, color: T.ink });
          D.label(g, 'N', P(42, 0)[0], P(0, yy)[1], { align: 'center', size: 10.5, bold: true, color: T.ink });
        }
        // field across the gap
        for (const sgn of [-1, 1]) {
          for (let k = 0; k < 2; k++) {
            const x = P(54 + k * 9, 0)[0];
            const y0 = P(0, sgn * 18)[1], y1 = P(0, sgn * 12)[1];
            D.arrow(g, x, y0, x, y1, { color: T.field, width: 1.3, head: 4 });
          }
        }
        // voice coil former and coil, moving with the cone
        const dx = disp;
        g.save();
        g.strokeStyle = T.copper;
        g.lineWidth = 2;
        g.beginPath();
        const [fx0, fy0] = P(56, -15), [fx1] = P(108, 0);
        g.moveTo(fx0 + dx, fy0); g.lineTo(fx1 + dx, fy0);
        const [, fy1] = P(0, 15);
        g.moveTo(fx0 + dx, fy1); g.lineTo(fx1 + dx, fy1);
        g.stroke();
        g.restore();
        for (let k = 0; k < 3; k++) {
          for (const sgn of [-1, 1]) {
            const [x, y] = P(56 + k * 5.5, sgn * 15);
            g.save();
            g.fillStyle = T.simBg;
            g.strokeStyle = T.copper;
            g.lineWidth = 1.5;
            g.beginPath();
            g.arc(x + dx, y, 2.6 * Math.max(1, s), 0, TAU);
            g.fill();
            g.stroke();
            // dot (out of the page) or cross (into the page): opposite on the two sides of the ring
            const out = (iSign > 0) === (sgn < 0);
            if (iMag > 0.02) {
              if (out) D.dot(g, x + dx, y, 1, T.copper);
              else {
                g.beginPath();
                g.moveTo(x + dx - 1.5, y - 1.5); g.lineTo(x + dx + 1.5, y + 1.5);
                g.moveTo(x + dx + 1.5, y - 1.5); g.lineTo(x + dx - 1.5, y + 1.5);
                g.stroke();
              }
            }
            g.restore();
          }
        }
        // cone, dust cap, surround and basket
        const [ax0, ayT] = P(108, -16), [, ayB] = P(0, 16);
        const [rx, ryT] = P(206, -112), [, ryB] = P(0, 112);
        const [bx, byT] = P(214, -120), [, byB] = P(0, 120);
        g.save();
        g.strokeStyle = K.alpha(T.muted, 0.8);
        g.lineWidth = 1.4;
        g.setLineDash([4, 3]);
        g.beginPath();
        g.moveTo(P(68, -64)[0], P(0, -64)[1]); g.lineTo(bx, byT);
        g.moveTo(P(68, 64)[0], P(0, 64)[1]); g.lineTo(bx, byB);
        g.stroke();
        g.setLineDash([]);
        // spider (suspension near the coil)
        g.strokeStyle = T.muted;
        g.lineWidth = 1.4;
        g.beginPath();
        for (const sgn of [-1, 1]) {
          const y0 = P(0, sgn * 16)[1], y1 = P(0, sgn * 50)[1];
          for (let k = 0; k <= 6; k++) {
            const yy = y0 + ((y1 - y0) * k) / 6;
            const xx = P(88, 0)[0] + dx * (1 - k / 6) + (k % 2 ? 3 : -3) * s;
            k ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
          }
        }
        g.stroke();
        // cone
        g.fillStyle = K.alpha(T.ink, T.dark ? 0.14 : 0.08);
        g.strokeStyle = T.ink;
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(ax0 + dx, ayT);
        g.lineTo(rx + dx * 0.9, ryT);
        g.lineTo(rx + dx * 0.9, ryB);
        g.lineTo(ax0 + dx, ayB);
        g.closePath();
        g.fill();
        g.beginPath();
        g.moveTo(ax0 + dx, ayT); g.lineTo(rx + dx * 0.9, ryT);
        g.moveTo(ax0 + dx, ayB); g.lineTo(rx + dx * 0.9, ryB);
        g.stroke();
        // dust cap
        g.lineWidth = 2;
        g.beginPath();
        g.arc(ax0 + dx + 4 * s, cy, 16 * s, -Math.PI / 2, Math.PI / 2);
        g.stroke();
        // surround (flexible roll at the rim)
        g.strokeStyle = T.muted;
        g.lineWidth = 2.4;
        for (const sgn of [-1, 1]) {
          g.beginPath();
          const yA = sgn < 0 ? ryT : ryB, yB = sgn < 0 ? byT : byB;
          g.moveTo(rx + dx * 0.9, yA);
          g.quadraticCurveTo(rx + dx * 0.5 + 10 * s, (yA + yB) / 2 + sgn * 2, bx, yB);
          g.stroke();
        }
        g.restore();
        // force arrow on the coil
        if (iMag > 0.02) {
          const L = 14 + 26 * iMag;
          const y = cy;
          const x0 = P(100, 0)[0] + dx;
          D.arrow(g, x0, y, x0 + iSign * L, y, { color: T.accent, width: 2.8, head: 8 });
          D.label(g, 'F', x0 + iSign * L + iSign * 8, y - 12, { align: 'center', size: 12, bold: true, color: T.accent, bg: K.alpha(T.simBg, 0.8), pad: 1 });
        }
        // labels
        const lab = (t, x, y, al) => D.label(g, t, P(x, 0)[0], P(0, y)[1], { align: al || 'center', size: 10.5, color: T.muted, bg: K.alpha(T.simBg, 0.8), pad: 2 });
        lab('magnet', 33, 80);
        lab('voice coil', 66, -82);
        lab('cone', 166, -40);
        lab('surround', 196, -132, 'center');
        lab('spider', 92, 64);
      }

      function drawAir(T, x0, x1, yT, yB, t) {
        const lam = lamVis();
        const amp = isFinite(sp.SPL1m) && V > 0 ? 1 : 0;
        const k = TAU / lam, w = TAU * fVis();
        g.save();
        for (let x = x0; x < x1; x += 3) {
          const fall = Math.max(0.25, 1 - (x - x0) / (x1 - x0) * 0.75);
          const p = Math.sin(w * t - k * (x - x0)) * amp * fall;
          g.fillStyle = p > 0 ? K.alpha(T.accent, 0.42 * p) : K.alpha(T.simBg, 0);
          g.fillRect(x, yT, 3.2, yB - yT);
        }
        g.restore();
        // air molecules that jiggle in place
        const rows = 6;
        for (let r = 0; r < rows; r++) {
          const y = yT + ((r + 0.5) * (yB - yT)) / rows;
          for (let x = x0 + 8 + (r % 2) * 9; x < x1; x += 18) {
            const fall = Math.max(0.25, 1 - (x - x0) / (x1 - x0) * 0.75);
            const xi = -Math.cos(w * t - k * (x - x0)) * 3.5 * amp * fall;
            D.dot(g, x + xi, y, 1.8, K.alpha(T.muted, 0.75));
          }
        }
        // legend and a wavelength scale bar
        const ya = yB + 32;
        if (amp) {
          D.arrow(g, x0 + 6, ya, x0 + 6 + lam, ya, { color: T.ink, width: 1.3, head: 6 });
          D.arrow(g, x0 + 6 + lam, ya, x0 + 6, ya, { color: T.ink, width: 1.3, head: 6 });
          D.label(g, 'λ = ' + K.eng(sp.lambda, 'm'), x0 + 12 + lam, ya, { size: 10.5, bold: true, color: T.ink });
        }
        g.save();
        g.fillStyle = K.alpha(T.accent, 0.42);
        g.fillRect(x0 + 6, yB + 8, 12, 12);
        g.strokeStyle = T.line;
        g.strokeRect(x0 + 6, yB + 8, 12, 12);
        g.strokeRect(x0 + 98, yB + 8, 12, 12);
        g.restore();
        D.label(g, 'compression', x0 + 22, yB + 14, { size: 10, color: T.muted });
        D.label(g, 'rarefaction', x0 + 114, yB + 14, { size: 10, color: T.muted });
      }

      function drawListener(T, x, y, yTop) {
        g.save();
        g.strokeStyle = T.ink;
        g.fillStyle = K.alpha(T.panel, 0.95);
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x, y, 14, 0, TAU);
        g.fill();
        g.stroke();
        g.beginPath();
        g.arc(x - 12, y + 1, 4.5, Math.PI * 0.5, Math.PI * 1.5);
        g.stroke();
        g.beginPath();
        g.moveTo(x - 12, y + 16); g.lineTo(x - 18, y + 46); g.lineTo(x + 18, y + 46); g.lineTo(x + 12, y + 16);
        g.stroke();
        g.restore();
        const db = SPLd();
        const txt = isFinite(db) ? Math.round(db) + ' dB SPL' : '—';
        D.label(g, txt, x, yTop + 12, { align: 'center', size: 14, bold: true, mono: true, color: T.accent, bg: K.alpha(T.simBg, 0.9), pad: 3 });
        D.label(g, 'at ' + d + ' m', x, yTop + 30, { align: 'center', size: 10.5, color: T.muted, bg: K.alpha(T.simBg, 0.9), pad: 2 });
      }

      function drawResponse(T, r) {
        const ax = K.logAxes(g, r, { fmin: 20, fmax: 20000, y: [60, 110], ticksY: 5, fmtY: (v) => String(v), yLabel: 'SPL at 1 m (dB) for this voltage', xLabel: 'frequency (Hz)' });
        if (!(V > 0)) {
          D.label(g, 'no signal', r.x + r.w / 2, r.y + r.h / 2, { align: 'center', size: 12, bold: true, color: T.muted });
          return;
        }
        g.save();
        g.beginPath();
        g.rect(r.x, r.y, r.w, r.h);
        g.clip();
        g.strokeStyle = T.analog;
        g.lineWidth = 2.4;
        g.beginPath();
        for (let k = 0; k <= 200; k++) {
          const ff = 20 * Math.pow(1000, k / 200);
          const s = speaker(V, ff);
          const yy = ax.Y(s.SPL1m);
          k ? g.lineTo(ax.X(ff), yy) : g.moveTo(ax.X(ff), yy);
        }
        g.stroke();
        g.restore();
        const yy = ax.Y(U.clamp(sp.SPL1m, 60, 110));
        K.dashed(g, ax.X(f), r.y, ax.X(f), r.y + r.h, K.alpha(T.accent, 0.6), [3, 4], 1.2);
        D.dot(g, ax.X(f), yy, 5, T.accent);
        D.label(g, 'resonance', ax.X(SPK.fs), r.y + r.h - 10, { align: 'center', size: 10, color: T.muted, bg: K.alpha(T.simBg, 0.8), pad: 2 });
      }

      const roP = ctx.readout('Power (into 8 Ω)');
      const roI = ctx.readout('Coil current');
      const roF = ctx.readout('Force on the coil', { color: 'var(--c-accent)' });
      const roX = ctx.readout('Cone travel (peak)');
      const ro1 = ctx.readout('SPL at 1 m', { color: 'var(--c-analog)' });
      let noteKey = '';
      function narrate() {
        const db = SPLd();
        const key = (V > 0 ? '' : 'off') + (sp.xPeak > 4e-3 ? 'limit' : f < 80 ? 'bass' : f > 5000 ? 'treble' : 'mid') + '|' + (isFinite(db) ? Math.round(db) : 'none');
        if (key === noteKey) return;
        noteKey = key;
        let md;
        if (!(V > 0)) md = '**No signal, no sound.** Raise the amplifier voltage.';
        else if (sp.xPeak > 4e-3) md = '**The cone is near the end of its travel.** At low frequencies the cone must move a long way to push enough air; a small driver like this one runs out of travel (a few millimeters) and distorts. This is why subwoofers have big cones.';
        else if (f < 80) md = '**Below and around resonance.** The cone moves a long way but the small cone cannot shift much air at long wavelengths, so the output falls by 12 dB per octave below the 50 Hz resonance.';
        else if (f > 5000) md = '**Treble.** The cone barely moves; the wavelength is only a few centimeters. The voice coil’s inductance starts to cut the current, and a real cone also beams its sound forward: that is why speakers hand the treble to a small **tweeter**.';
        else md = '**The midrange: the driver’s flat region.** Here the output depends only on the power: $\\text{SPL} = 88\\,\\text{dB} + 10\\log_{10}(P/1\\,\\text{W})$ at 1 m.';
        md += ' At the listener: **' + (isFinite(db) ? Math.round(db) : '—') + ' dB SPL**, ' + loudness(db) + '.';
        ctx.note(md);
      }

      function geo(W, H) {
        const top = 290;
        const s = Math.min(1, (W * 0.36) / 230, 0.98);
        const bh = H - top - 8;
        const pw = Math.round(W * 0.56);
        return { s, top, spkX: 14, cy: 140, airX0: 14 + 214 * s, airX1: W - 12, resp: { x: 46, y: top + 22, w: pw - 46 - 10, h: bh - 22 - 32 }, boxes: { x: pw + 10, y: top + 6, w: W - pw - 20, h: bh - 6 } };
      }

      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        const Gm = geo(c.W, c.H);
        const step = Math.min(dt || 0, 0.1);
        ph += step;
        c.clear();
        const phase = TAU * fVis() * ph;
        const iNow = Math.sin(phase);
        const amp = V > 0 ? Math.min(16, 16 * Math.pow(sp.xPeak / 5e-3, 0.35)) : 0;
        // the cone moves out when the force pushes out (force follows current; cone follows force above resonance with a lag ignored here)
        const disp = amp * Math.sin(phase);
        const yT = 18, yB = 262;
        drawAir(T, Gm.airX0 + 4, Gm.airX1, yT + 30, yB - 30, ph);
        drawSpeaker(T, Gm.spkX, Gm.cy, Gm.s, disp, iNow >= 0 ? 1 : -1, V > 0 ? Math.abs(iNow) * Math.min(1, sp.I / 0.8 + 0.25) : 0);
        // listener
        const lx = Gm.airX0 + 76 + (Math.log2(d / 0.5) / 5) * (Gm.airX1 - Gm.airX0 - 116);
        drawListener(T, lx, Gm.cy + 30, yT - 8);
        D.label(g, 'slowed down; movement exaggerated', Gm.airX1, yB - 16, { align: 'right', size: 10, color: T.muted });
        // amplifier leads
        // bottom panels
        drawResponse(T, Gm.resp);
        const b = Gm.boxes;
        const bw = (b.w - 8) / 2, bh = (b.h - 8) / 2 > 52 ? 46 : (b.h - 8) / 2;
        const vals = [
          ['Current I = V/|Z|', K.eng(sp.I, 'A') + ' rms', T.analog],
          ['Force F = Bℓ·I', K.eng(sp.F, 'N') + ' rms', T.accent],
          ['Cone travel', '±' + K.eng(sp.xPeak, 'm'), T.ink],
          ['Wavelength λ = c/f', K.eng(sp.lambda, 'm'), T.muted],
        ];
        vals.forEach(([t, v, col], k) => K.valueBox(g, b.x + (k % 2) * (bw + 8), b.y + Math.floor(k / 2) * (bh + 10) + 14, bw, bh, t, v, col, T));
        D.label(g, 'From signal to sound', b.x, b.y + 4, { size: 11.5, bold: true, color: T.muted });
        roP.set(K.eng(sp.P, 'W'));
        roI.set(K.eng(sp.I, 'A') + ' rms');
        roF.set(K.eng(sp.F, 'N') + ' rms');
        roX.set('±' + K.eng(sp.xPeak, 'm'));
        ro1.set(isFinite(sp.SPL1m) ? sp.SPL1m.toFixed(1) + ' dB' : '—');
        narrate();
      });
      ctx.playbar(loop, { reset: () => { ph = 0; } });
      const slV = ctx.slider({ label: 'Amplifier output (rms)', min: 0, max: 10, step: 0.01, value: V, fmt: (v) => v.toFixed(2) + ' V (' + K.eng((v * v) / 8, 'W') + ')', onInput: (v) => { V = v; changed(); } });
      const slF = ctx.slider({ label: 'Frequency', min: 0, max: 300, step: 1, value: K.logPos(f, 20, 20000, 300), fmt: (p) => K.eng(K.logVal(p, 20, 20000, 300), 'Hz'), onInput: (p) => { f = K.logVal(p, 20, 20000, 300); changed(); } });
      const segD = ctx.segmented({ label: 'Listener distance', options: DS.map((v) => [String(v), v + ' m']), value: String(d), onChange: (v) => { d = Number(v); changed(); } });
      changed();
      return api;
    },
  });

  /* ======================================================================== two-way crossover */
  EL.sim('speaker-crossover', {
    title: 'Two-way crossover: woofer, tweeter and the sum',
    kind: 'bench',
    category: 'analog',
    subcategory: 'amplifiers',
    description: 'A passive crossover sends the bass through an inductor to the woofer and the treble through a capacitor to the tweeter. Set the crossover frequency, compare first- and second-order networks, and see how the two outputs add up, including what happens when the tweeter is wired the other way around.',
    howto:
      '* The **inductor** passes low frequencies and blocks high ones; the **capacitor** does the opposite. Each speaker is treated as a plain 8 Ω resistor.\n' +
      '* **First order**: one part per speaker, $L = R/(2\\pi f_c)$ and $C = 1/(2\\pi f_c R)$; each output falls at 6 dB per octave and the two add up to a flat response.\n' +
      '* **Second order** (Butterworth): a second part across each speaker, $L = \\sqrt2\\,R/(2\\pi f_c)$ and $C = 1/(\\sqrt2 \\cdot 2\\pi f_c R)$; 12 dB per octave, so each driver is better protected, but the two outputs are 180° apart at $f_c$: wired the same way they cancel, so the tweeter is usually wired **inverted**.\n' +
      '* Move the **test frequency** to read each speaker’s level and power; the dashed curve is the sum, assuming both drivers are equally sensitive and the same distance away. The amplifier gives 2.83 V rms (1 W into 8 Ω).',
    defaults: { order: 1, fc: 2500, f: 1000, invert: true },
    create(root, params, ctx) {
      const U = EL.util;
      const c = ctx.canvas({ height: (w) => (w >= 760 ? 430 : 680) });
      const g = c.g;
      const R = 8, VS = 2.83;
      let order = Number(params.order) === 2 ? 2 : 1;
      let fc = U.clamp(Number(params.fc) || 2500, 500, 5000);
      let f = U.clamp(Number(params.f) || 1000, 20, 20000);
      let invert = params.invert !== false;
      let res = null;

      function parts() {
        const w0 = TAU * fc;
        if (order === 1) return { L1: R / w0, C1: 1 / (w0 * R), L2: null, C2: null };
        return { L1: (Math.SQRT2 * R) / w0, C1: 1 / (Math.SQRT2 * w0 * R), L2: (Math.SQRT2 * R) / w0, C2: 1 / (Math.SQRT2 * w0 * R) };
      }
      /** Complex voltages across woofer and tweeter for 1 V in, at frequency ff. */
      function solve(ff) {
        const p = parts();
        const w = TAU * ff;
        const ZR = Z.cx(R, 0);
        const zL1 = Z.cx(0, w * p.L1), zC1 = Z.cx(0, -1 / (w * p.C1));
        const zWload = p.C2 ? Z.par(ZR, Z.cx(0, -1 / (w * p.C2))) : ZR;
        const zTload = p.L2 ? Z.par(ZR, Z.cx(0, w * p.L2)) : ZR;
        const Hw = Z.div(zWload, Z.add(zL1, zWload));
        const Ht = Z.div(zTload, Z.add(zC1, zTload));
        const Htt = order === 2 && invert ? Z.scale(Ht, -1) : Ht;
        const Iw = Z.div(Z.cx(1, 0), Z.add(zL1, zWload));
        const It = Z.div(Z.cx(1, 0), Z.add(zC1, zTload));
        return { Hw, Ht: Htt, Iw, It, sum: Z.add(Hw, Htt) };
      }
      const db = (z) => Math.max(-99, 20 * Math.log10(Math.max(1e-9, Z.abs(z))));
      function compute() {
        const s = solve(f);
        const p = parts();
        const vw = Z.abs(s.Hw) * VS, vt = Z.abs(s.Ht) * VS;
        res = { p, s, vw, vt, iw: vw / R, it: vt / R, Pw: (vw * vw) / R, Pt: (vt * vt) / R, IwTot: Z.abs(s.Iw) * VS, ItTot: Z.abs(s.It) * VS, Iamp: Z.abs(Z.add(s.Iw, s.It)) * VS };
        ctx.emit(api.state());
      }
      const r4 = (v) => (v == null ? null : Number(v.toPrecision(4)));
      const api = {
        state: () => ({
          order, fc, f, invert, L1: r4(res.p.L1), C1: r4(res.p.C1), L2: r4(res.p.L2), C2: r4(res.p.C2),
          wDb: r4(db(res.s.Hw)), tDb: r4(db(res.s.Ht)), sumDb: r4(db(res.s.sum)), Pw: r4(res.Pw), Pt: r4(res.Pt),
        }),
        set(p) {
          if (p.order != null) { order = Number(p.order) === 2 ? 2 : 1; segO.set(String(order)); }
          if (p.fc != null) { fc = U.clamp(Number(p.fc), 500, 5000); slC.set(K.logPos(fc, 500, 5000, 200)); }
          if (p.f != null) { f = U.clamp(Number(p.f), 20, 20000); slF.set(K.logPos(f, 20, 20000, 300)); }
          if (p.invert != null) { invert = !!p.invert; tgI.input.checked = invert; }
          showCtl();
          compute();
          loop.redraw();
        },
        destroy() {},
      };

      function geo(W, H) {
        if (W >= 760) {
          const sw = Math.min(380, W * 0.42);
          return { sch: { x: 8, y: 8, w: sw, h: H - 16 }, plot: { x: sw + 64, y: 30, w: W - sw - 64 - 18, h: H - 30 - 46 } };
        }
        return { sch: { x: 8, y: 8, w: W - 16, h: 350 }, plot: { x: 56, y: 390, w: W - 56 - 18, h: H - 390 - 46 } };
      }

      function speakerSym(T, x, yA, yB, yLab, o) {
        // magnet box on the line, cone to the right; leads enter top and bottom
        const cy = (yA + yB) / 2;
        D.wire(g, [[x, yA], [x, cy - 13]]);
        D.wire(g, [[x, cy + 13], [x, yB]]);
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = T.ink;
        g.lineWidth = 2;
        g.fillRect(x - 6, cy - 13, 12, 26);
        g.strokeRect(x - 6, cy - 13, 12, 26);
        g.beginPath();
        g.moveTo(x + 6, cy - 13); g.lineTo(x + 24, cy - 26); g.lineTo(x + 24, cy + 26); g.lineTo(x + 6, cy + 13);
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();
        // sound waves sized by the level
        const lvl = U.clamp((o.db + 30) / 30, 0, 1);
        for (let k = 0; k < 3; k++) {
          if (lvl < (k + 0.5) / 3.2) break;
          g.save();
          g.strokeStyle = K.alpha(o.color, 0.85);
          g.lineWidth = 1.8;
          g.beginPath();
          g.arc(x + 22, cy, 12 + k * 7, -0.6, 0.6);
          g.stroke();
          g.restore();
        }
        D.meterPart(g, 'resistor', x, yA, x, yB, { ohms: R, vac: o.v, iac: o.i, label: o.name });
        D.label(g, o.name + ', 8 Ω', x, yLab, { align: 'center', size: 11.5, bold: true, color: o.color });
        D.label(g, K.eng(o.P, 'W'), x, yLab + 15, { align: 'center', size: 10.5, mono: true, color: T.ink });
      }

      function drawSchematic(T, b) {
        const s = Math.min(b.w / 420, b.h / 330, 1.2);
        const ox = b.x + Math.max(0, (b.w - 420 * s) / 2);
        const P = (x, y) => [ox + x * s, b.y + y * s];
        const p = res.p;
        const yTop = P(0, 30)[1], yBot = P(0, 282)[1], yN = P(0, 128)[1];
        const [ax] = P(46, 0), ayA = P(0, 150)[1], ayB = P(0, 214)[1];
        const [tx] = P(150, 0), [tsx] = P(222, 0), [wx] = P(290, 0), [wsx] = P(368, 0);
        const ysA = P(0, 156)[1], ysB = P(0, 252)[1], yLab = P(0, 282)[1] + 15;
        const yS1 = P(0, 50)[1], yS2 = P(0, 108)[1];
        const yP1 = P(0, 160)[1], yP2 = P(0, 250)[1];
        // amplifier
        D.acSource(g, ax, ayA, ax, ayB, { vac: VS, iac: -res.Iamp });
        D.label(g, 'amp', ax + 22, (ayA + ayB) / 2 - 8, { size: 11, bold: true, color: T.ink });
        D.label(g, '2.83 V', ax + 22, (ayA + ayB) / 2 + 8, { size: 10.5, mono: true, color: T.muted });
        D.wire(g, [[ax, ayA], [ax, yTop], [wx, yTop]]);
        D.wire(g, [[ax, ayB], [ax, yBot], [order === 2 ? wsx : wx, yBot]]);
        D.dot(g, tx, yTop, 3.2);
        D.dot(g, tx, yBot, 3.2);
        // tweeter branch: C1 in series, L2 across the tweeter
        D.wire(g, [[tx, yTop], [tx, yS1]]);
        D.capacitor(g, tx, yS1, tx, yS2, { value: p.C1, vac: res.ItTot / (TAU * f * p.C1), iac: res.ItTot });
        D.label(g, 'C_1 ' + K.eng(p.C1, 'F'), tx - 22, (yS1 + yS2) / 2, { align: 'right', size: 11.5, bold: true, color: T.accent });
        D.wire(g, [[tx, yS2], [tx, ysA]]);
        speakerSym(T, tx, ysA, ysB, yLab, { name: 'tweeter', color: T.accent, v: res.vt, i: res.it, P: res.Pt, db: db(res.s.Ht) });
        D.wire(g, [[tx, ysB], [tx, yBot]]);
        if (order === 2) {
          D.dot(g, tx, yN, 3.2);
          D.wire(g, [[tx, yN], [tsx, yN], [tsx, yP1]]);
          D.inductor(g, tsx, yP1, tsx, yP2, { vac: res.vt, iac: res.vt / (TAU * f * p.L2) });
          D.wire(g, [[tsx, yP2], [tsx, yBot]]);
          D.dot(g, tsx, yBot, 3.2);
          D.label(g, 'L_2 ' + K.eng(p.L2, 'H'), tsx, yN - 11, { align: 'center', size: 11, bold: true, color: T.accent, bg: K.alpha(T.simBg, 0.85), pad: 2 });
        }
        // woofer branch: L1 in series, C2 across the woofer
        D.wire(g, [[wx, yTop], [wx, yS1]]);
        D.inductor(g, wx, yS1, wx, yS2, { vac: res.IwTot * TAU * f * p.L1, iac: res.IwTot });
        D.label(g, 'L_1 ' + K.eng(p.L1, 'H'), wx - 20, (yS1 + yS2) / 2, { align: 'right', size: 11.5, bold: true, color: T.analog });
        D.wire(g, [[wx, yS2], [wx, ysA]]);
        speakerSym(T, wx, ysA, ysB, yLab, { name: 'woofer', color: T.analog, v: res.vw, i: res.iw, P: res.Pw, db: db(res.s.Hw) });
        D.wire(g, [[wx, ysB], [wx, yBot]]);
        if (order === 2) {
          D.dot(g, wx, yN, 3.2);
          D.wire(g, [[wx, yN], [wsx, yN], [wsx, yP1 + 20 * s]]);
          D.capacitor(g, wsx, yP1 + 20 * s, wsx, yP2 - 20 * s, { value: p.C2, vac: res.vw, iac: res.vw * TAU * f * p.C2 });
          D.wire(g, [[wsx, yP2 - 20 * s], [wsx, yBot]]);
          D.dot(g, wx, yBot, 3.2);
          D.label(g, 'C_2', wsx + 20, (yP1 + yP2) / 2 - 8, { size: 11, bold: true, color: T.analog });
          D.label(g, K.eng(p.C2, 'F'), wsx + 20, (yP1 + yP2) / 2 + 8, { size: 10.5, color: T.analog });
        }
        if (order === 2 && invert) D.label(g, 'wired + to −', tx, yLab + 30, { align: 'center', size: 10.5, bold: true, color: T.accent });
      }

      function drawPlot(T, r) {
        const ax = K.logAxes(g, r, { fmin: 20, fmax: 20000, y: [-36, 6], ticksY: 7, fmtY: (v) => (v > 0 ? '+' : '') + v, yLabel: 'level at each speaker (dB re 2.83 V)', xLabel: 'frequency (Hz)' });
        const curve = (fn, col, wdt, dash) => {
          g.save();
          g.beginPath();
          g.rect(r.x, r.y, r.w, r.h);
          g.clip();
          g.strokeStyle = col;
          g.lineWidth = wdt;
          if (dash) g.setLineDash(dash);
          g.beginPath();
          for (let k = 0; k <= 240; k++) {
            const ff = 20 * Math.pow(1000, k / 240);
            const y = ax.Y(U.clamp(fn(solve(ff)), -40, 10));
            k ? g.lineTo(ax.X(ff), y) : g.moveTo(ax.X(ff), y);
          }
          g.stroke();
          g.restore();
        };
        K.dashed(g, ax.X(fc), r.y, ax.X(fc), r.y + r.h, K.alpha(T.muted, 0.7), [4, 4], 1.2);
        D.label(g, 'f_c ' + K.eng(fc, 'Hz'), ax.X(fc) + 5, r.y + r.h - 10, { size: 10.5, bold: true, color: T.muted, bg: K.alpha(T.simBg, 0.85), pad: 2 });
        K.dashed(g, r.x, ax.Y(-3), r.x + r.w, ax.Y(-3), K.alpha(T.muted, 0.45), [2, 4], 1);
        D.label(g, '−3 dB', r.x + 4, ax.Y(-3) + 9, { size: 9.5, color: T.muted });
        curve((s) => db(s.Hw), T.analog, 2.6);
        curve((s) => db(s.Ht), T.accent, 2.6);
        curve((s) => db(s.sum), T.ink, 2, [6, 4]);
        const xf = ax.X(f);
        g.save();
        g.strokeStyle = T.ink;
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(xf, r.y); g.lineTo(xf, r.y + r.h);
        g.stroke();
        g.restore();
        const sNow = res.s;
        [[db(sNow.Hw), T.analog], [db(sNow.Ht), T.accent], [db(sNow.sum), T.ink]].forEach(([v, col]) => { if (v > -40) D.dot(g, xf, ax.Y(U.clamp(v, -40, 10)), 4.5, col); });
        // legend
        const lx = r.x + 8, ly = r.y + 12;
        [['woofer', T.analog, null], ['tweeter', T.accent, null], ['sum (both speakers)', T.ink, [6, 4]]].forEach(([t, col, dash], k) => {
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 2.4;
          if (dash) g.setLineDash(dash);
          g.beginPath();
          g.moveTo(lx, ly + k * 16); g.lineTo(lx + 20, ly + k * 16);
          g.stroke();
          g.restore();
          D.label(g, t, lx + 26, ly + k * 16, { size: 10.5, color: T.ink, bg: K.alpha(T.simBg, 0.8), pad: 2 });
        });
      }

      const roL = ctx.readout('Woofer inductor $L_1$', { color: 'var(--c-analog)' });
      const roC = ctx.readout('Tweeter capacitor $C_1$', { color: 'var(--c-accent)' });
      const roW = ctx.readout('Woofer at test f', { color: 'var(--c-analog)' });
      const roT = ctx.readout('Tweeter at test f', { color: 'var(--c-accent)' });
      const roS = ctx.readout('Sum at test f');
      let noteKey = '';
      function narrate() {
        const key = order + (order === 2 ? (invert ? 'i' : 'n') : '') + (Math.abs(Math.log10(f / fc)) < 0.05 ? 'fc' : '');
        if (key === noteKey) return;
        noteKey = key;
        let md;
        if (order === 1) md = '**First order: 6 dB per octave.** The two outputs are 90° apart and add up to a perfectly flat sum — but the tweeter still gets a fair share of the bass an octave or two below $f_c$, which can overheat a small tweeter at high power.';
        else if (invert) md = '**Second order, tweeter inverted.** Each output now falls at 12 dB per octave. The two are 180° apart at $f_c$, so flipping the tweeter’s wires brings them back into step; the sum is flat to within 3 dB, with a small bump at $f_c$.';
        else md = '**Second order, tweeter wired normally: a hole in the response.** At $f_c$ the woofer and tweeter signals are exactly 180° apart, so they cancel and the sum shows a deep notch. Turn on *tweeter wired inverted* to fix it.';
        if (/fc/.test(key)) md += ' At $f_c$ each speaker gets half the power (−3 dB).';
        ctx.note(md);
      }
      const loop = ctx.loop(() => {
        const T = ctx.theme();
        const Gm = geo(c.W, c.H);
        c.clear();
        drawSchematic(T, Gm.sch);
        drawPlot(T, Gm.plot);
        roL.set(K.eng(res.p.L1, 'H'));
        roC.set(K.eng(res.p.C1, 'F'));
        roW.set(db(res.s.Hw).toFixed(1) + ' dB, ' + K.eng(res.Pw, 'W'));
        roT.set(db(res.s.Ht).toFixed(1) + ' dB, ' + K.eng(res.Pt, 'W'));
        roS.set(db(res.s.sum) < -60 ? 'below −60 dB' : db(res.s.sum).toFixed(1) + ' dB');
        narrate();
      }, { autoplay: false });
      const segO = ctx.segmented({ label: 'Order', options: [['1', 'First (6 dB/oct)'], ['2', 'Second (12 dB/oct)']], value: String(order), onChange: (v) => { order = Number(v); showCtl(); compute(); loop.redraw(); } });
      const slC = ctx.slider({ label: 'Crossover frequency $f_c$', min: 0, max: 200, step: 1, value: K.logPos(fc, 500, 5000, 200), fmt: (p) => K.eng(p === K.logPos(fc, 500, 5000, 200) ? fc : K.logVal(p, 500, 5000, 200), 'Hz'), onInput: (p) => { fc = K.logVal(p, 500, 5000, 200); compute(); loop.redraw(); } });
      const slF = ctx.slider({ label: 'Test frequency', min: 0, max: 300, step: 1, value: K.logPos(f, 20, 20000, 300), fmt: (p) => K.eng(K.logVal(p, 20, 20000, 300), 'Hz'), onInput: (p) => { f = K.logVal(p, 20, 20000, 300); compute(); loop.redraw(); } });
      const tgI = ctx.toggle({ label: 'Tweeter wired inverted', value: invert, onChange: (v) => { invert = v; compute(); loop.redraw(); } });
      function showCtl() { tgI.style.display = order === 2 ? '' : 'none'; }
      showCtl();
      compute();
      return api;
    },
  });
})();
