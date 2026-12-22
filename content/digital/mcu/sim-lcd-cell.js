/* Sim: lcd-cell (animation) — cross-section of a twisted-nematic (TN) liquid-crystal cell between
 * crossed polarizers, lit from behind.
 * With no voltage the rod-like molecules lie flat, anchored by the alignment layers, and twist through
 * 90° from the rear glass to the front glass; the light's polarization follows the twist and passes the
 * front polarizer: the segment is clear. Above a threshold voltage the molecules tilt to stand along the
 * field, the twist no longer guides the light, and the crossed front polarizer blocks it: the segment
 * goes dark. The drive must be AC (no average DC across the cell): segment and backplane get square
 * waves, in phase for "off", in antiphase for "on".
 * Model: transmission T(V) = 1/(1 + exp((V − 2.2)/0.25)) with V the rms voltage; the drawn molecules
 * tilt by up to 80° in the middle of the layer; the response is slowed (τ ≈ 0.3 s) so it can be seen.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;

  const V50 = 2.2, VW = 0.25, VTH = 1.5;
  const Tof = (v) => 1 / (1 + Math.exp((v - V50) / VW));

  EL.sim('lcd-cell', {
    title: 'Inside an LCD segment',
    kind: 'animation',
    category: 'digital',
    subcategory: 'combinational',
    description:
      'A cross-section of a twisted-nematic liquid-crystal cell between crossed polarizers. With no voltage the twisted molecules turn the light so it passes; with an AC voltage they stand up and the segment goes dark.',
    howto:
      '* Light comes from the **backlight** at the bottom and goes up to the viewer. Only one direction of polarization gets through the rear polarizer (↔); the front polarizer is crossed: it passes only light polarized at right angles to that (⊙, in and out of the page).\n' +
      '* **Segment on** drives the segment electrode in antiphase with the backplane, so the cell sees an AC voltage. Raise the **drive voltage** past about 1.5 V rms and watch the molecules stand up and the light get blocked.\n' +
      '* Switch the drive to **DC** to see why LCDs are never driven that way: ions drift to the electrodes and the cell slowly degrades.\n' +
      '* The molecules are drawn slowed down: a real cell takes a few tens of milliseconds to switch.',
    defaults: { on: false, volts: 5, drive: 'ac' },
    create(root, params, ctx) {
      let on = !!params.on;
      let amp = Math.max(0, Math.min(5, Number(params.volts == null ? 5 : params.volts)));
      let drive = params.drive === 'dc' ? 'dc' : 'ac';
      let vEff = on ? amp : 0; // the molecules' (slow) response
      let dcTime = 0; // seconds of DC stress
      let tt = 0;
      const say = K.narrator(ctx);
      const vTarget = () => (on ? amp : 0);

      /* ---------------------------------------------------------------- canvas, loop, controls */
      const heightFor = () => 430;
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      const loop = ctx.loop(frame);
      ctx.playbar(loop, { reset: () => ((dcTime = 0), (vEff = vTarget())), stepDt: 1 / 15 });
      const onTg = ctx.toggle({ label: 'Segment on', value: on, onChange: (v) => ((on = v), changed()) });
      const vSl = ctx.slider({ label: 'Drive voltage (rms)', min: 0, max: 5, step: 0.05, value: amp, unit: 'V', fmt: (v) => v.toFixed(2) + ' V', onInput: (v) => ((amp = v), changed()) });
      const drSeg = ctx.segmented({ label: 'Drive', options: [['ac', 'AC (correct)'], ['dc', 'DC (harmful)']], value: drive, onChange: (v) => ((drive = v), changed()) });
      const roV = ctx.readout('Voltage across the cell');
      const roT = ctx.readout('Light through');
      const roDC = ctx.readout('DC component');
      function changed() {
        K.kick(loop);
        loop.redraw();
        emit();
      }

      function frame(dt) {
        if (dt > 0) {
          tt += dt;
          const tau = vTarget() > vEff ? 0.25 : 0.45;
          vEff += (vTarget() - vEff) * (1 - Math.exp(-dt / tau));
          if (drive === 'dc' && on && amp > 0.05) dcTime += dt;
        }
        draw();
      }

      /* ---------------------------------------------------------------- drawing */
      function draw() {
        const t = ctx.theme();
        c.clear();
        const W = c.W;
        const cw = Math.min(W * 0.52, 430);
        drawCell(t, 12, 8, cw, 410);
        const rx = 12 + cw + 26, rw = W - 12 - rx;
        drawCurve(t, rx, 8, rw, 150);
        drawDrive(t, rx, 186, rw, 150);
        drawView(t, rx, 352, rw, 66);
        const T = Tof(vEff);
        roV.set(on ? amp.toFixed(2) + ' V rms' : '0 V');
        roT.set(Math.round(T * 100) + ' %');
        roDC.set(drive === 'dc' && on ? amp.toFixed(2) + ' V' : '0 V');
        let s;
        if (drive === 'dc' && on && amp > 0.05) s = '**DC across the cell.** The molecules respond to it just as to AC, but the steady field drags the liquid’s stray ions to the electrodes and drives slow chemical reactions — the segment fades, sticks or leaves a ghost image. Real drivers keep the average voltage below a few tens of millivolts.';
        else if (T > 0.9) s = (on ? 'Only ' + amp.toFixed(2) + ' V rms — below the threshold of about ' + VTH + ' V. ' : 'No voltage. ') + 'The molecules lie flat and twist through 90°; the light’s polarization follows the twist and passes the crossed front polarizer. The segment looks **clear** (the same as the background).';
        else if (T > 0.1) s = 'Part way: the molecules in the middle of the layer have tilted, so the twist only partly turns the light. About ' + Math.round(T * 100) + ' % gets through — a gray segment.';
        else s = 'The molecules **stand up** along the field. The light keeps its original polarization, the front polarizer is crossed to it, and the light is **blocked**: the segment looks dark against the clear background.';
        say(s);
      }

      function drawCell(t, x0, y0, w, h) {
        const T = Tof(vEff);
        const tiltMax = (80 * Math.PI) / 180 * Math.max(0, Math.min(1, (vEff - VTH * 0.85) / 1.6));
        K.panel(g, x0, y0, w, h, { r: 10, fill: K.rgba(t.panel, 0.5), stroke: t.line });
        const lx = x0 + 96, rx = x0 + w - 14; // the layer stack spans lx..rx; labels on the left
        const L = (y, txt, col) => D.label(g, txt, x0 + 10, y, { size: 10, color: col || t.muted });
        // geometry, top to bottom
        const yEye = y0 + 18, yFP = y0 + 42, yGT = y0 + 54, yITOt = y0 + 78, yLCt = y0 + 86, yLCb = y0 + 266, yITOb = y0 + 272, yGB = y0 + 276, yRP = y0 + 312, yBL = y0 + 330;
        // backlight
        g.save();
        const gr = g.createLinearGradient(0, yBL, 0, yBL + 26);
        gr.addColorStop(0, K.rgba(t.glow, 0.85));
        gr.addColorStop(1, K.rgba(t.glow, 0.25));
        g.fillStyle = gr;
        g.fillRect(lx, yBL, rx - lx, 24);
        g.restore();
        L(yBL + 12, 'backlight');
        // polarizers
        const polariser = (y, axis) => {
          g.save();
          g.fillStyle = K.rgba(t.ink, t.dark ? 0.2 : 0.12);
          g.fillRect(lx, y - 6, rx - lx, 12);
          g.strokeStyle = K.rgba(t.ink, 0.5);
          g.fillStyle = K.rgba(t.ink, 0.5);
          g.lineWidth = 1;
          for (let x = lx + 8; x < rx - 4; x += 14) {
            if (axis === 'x') {
              g.beginPath();
              g.moveTo(x - 4, y);
              g.lineTo(x + 4, y);
              g.stroke();
            } else {
              g.beginPath();
              g.arc(x, y, 1.6, 0, Math.PI * 2);
              g.fill();
            }
          }
          g.restore();
        };
        polariser(yRP, 'x');
        L(yRP, 'polarizer ↔');
        polariser(yFP, 'y');
        L(yFP, 'polarizer ⊙');
        // glass and electrodes
        const glass = (ya, yb) => {
          g.save();
          g.fillStyle = K.rgba(t.electron, t.dark ? 0.12 : 0.08);
          g.fillRect(lx, ya, rx - lx, yb - ya);
          g.restore();
        };
        glass(yGT, yITOt);
        glass(yGB, yGB + 22);
        L(yGT + 10, 'glass');
        L(yGB + 16, 'glass');
        const field = on && amp > 0.05;
        g.save();
        g.fillStyle = field ? t.analog : t.metal;
        g.fillRect(lx + 20, yITOt - 1, rx - lx - 40, 3);
        g.fillRect(lx + 20, yITOb - 1, rx - lx - 40, 3);
        g.restore();
        L(yITOt + 3, 'electrode (BP)');
        L(yITOb - 3, 'electrode (SEG)');
        L((yLCt + yLCb) / 2, 'liquid crystal');
        L((yLCt + yLCb) / 2 + 14, '(TN, ~5 µm)');
        // field lines (polarity alternates with AC)
        if (field) {
          const pol = drive === 'dc' ? 1 : Math.sin(tt * Math.PI * 2 * 1.2) >= 0 ? 1 : -1;
          g.save();
          g.strokeStyle = K.rgba(t.analog, 0.22);
          g.setLineDash([3, 5]);
          for (let x = lx + 30; x < rx - 24; x += 34) {
            g.beginPath();
            g.moveTo(x, yLCt);
            g.lineTo(x, yLCb);
            g.stroke();
          }
          g.restore();
          D.label(g, pol > 0 ? '+' : '−', rx - 10, yITOt - 7, { align: 'center', size: 12, bold: true, color: t.analog });
          D.label(g, pol > 0 ? '−' : '+', rx - 10, yITOb + 9, { align: 'center', size: 12, bold: true, color: t.analog });
        }
        // the molecules: rows from bottom (z = 0, along x) to top (z = 1, along y)
        const rows = 7, cols = Math.max(5, Math.floor((rx - lx - 30) / 36));
        for (let i = 0; i < rows; i++) {
          const z = (i + 0.5) / rows;
          const phi = (Math.PI / 2) * z;
          const theta = tiltMax * Math.sin(Math.PI * z);
          const dx = Math.cos(theta) * Math.cos(phi), dy = Math.cos(theta) * Math.sin(phi), dz = Math.sin(theta);
          const sx = dx + 0.45 * dy, sy = -dz - 0.3 * dy;
          const len = 13;
          const yy = yLCb - z * (yLCb - yLCt);
          for (let j = 0; j < cols; j++) {
            const xx = lx + 22 + (j + 0.5) * ((rx - lx - 34) / cols);
            g.save();
            g.strokeStyle = K.rgba(t.field, 0.85);
            g.lineCap = 'round';
            g.lineWidth = 5.5;
            g.beginPath();
            g.moveTo(xx - sx * len, yy - sy * len);
            g.lineTo(xx + sx * len, yy + sy * len);
            g.stroke();
            g.restore();
          }
        }
        // ions under DC
        if (drive === 'dc' && on && amp > 0.05) {
          const k = Math.min(1, dcTime / 6);
          g.save();
          for (let j = 0; j < 10; j++) {
            const xx = lx + 28 + j * ((rx - lx - 56) / 9);
            const yp = yLCt + 10 + (1 - k) * ((j * 37) % 120);
            const yn = yLCb - 10 - (1 - k) * ((j * 53) % 120);
            D.label(g, '+', xx, yn, { align: 'center', size: 11, bold: true, color: t.bad });
            D.label(g, '−', xx + 8, yp, { align: 'center', size: 11, bold: true, color: t.electron });
          }
          g.restore();
          D.label(g, 'ions drifting to the electrodes', (lx + rx) / 2, yLCt + 8 + (yLCb - yLCt) / 2, { align: 'center', size: 10.5, bold: true, color: t.bad, bg: K.rgba(t.simBg, 0.85), pad: 3 });
        }
        // light rays with polarization marks
        const g90 = (2 / Math.PI) * Math.asin(Math.sqrt(T)); // fraction of the full 90° turn the light makes
        const rays = [lx + (rx - lx) * 0.3, lx + (rx - lx) * 0.72];
        const yTopRay = yEye + 6;
        const arrowPol = (x, y, psi, alpha) => {
          // E-field direction in the plane of the layers, drawn in the same oblique view as the molecules
          const ex = Math.cos(psi) + 0.45 * Math.sin(psi), ey = -0.3 * Math.sin(psi);
          const n = Math.hypot(ex, ey) || 1;
          const l = 10 * Math.max(0.35, n);
          const ux = (ex / n) * l, uy = (ey / n) * l;
          D.arrow(g, x - ux, y - uy, x + ux, y + uy, { color: K.rgba(t.warn, alpha), width: 2, head: 5, both: true });
        };
        rays.forEach((x) => {
          // segments of the ray: backlight → rear pol (full, unpolarized), → front pol (half), → eye (half × T)
          const seg = (ya, yb, a) => {
            g.save();
            g.strokeStyle = K.rgba(t.warn, a);
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(x, ya);
            g.lineTo(x, yb);
            g.stroke();
            g.restore();
          };
          seg(yBL, yRP + 6, 0.9);
          seg(yRP - 6, yFP + 6, 0.55);
          if (T > 0.02) seg(yFP - 6, yTopRay, 0.55 * T);
          // moving photons
          const ph = (tt * 60) % 40;
          for (let y = yBL - ph; y > yTopRay; y -= 40) {
            let a = 0.9;
            if (y < yRP) a = 0.6;
            if (y < yFP) a = 0.6 * T;
            if (a < 0.03) continue;
            g.save();
            g.fillStyle = K.rgba(t.warn, a);
            g.beginPath();
            g.arc(x, y, 3.2, 0, Math.PI * 2);
            g.fill();
            g.restore();
          }
          // polarization marks
          D.label(g, '✳', x + 18, yBL - 8, { align: 'center', size: 11, color: K.rgba(t.warn, 0.9) });
          arrowPol(x + 18, yGB + 11, 0, 0.9);
          for (let i = 1; i <= 3; i++) {
            const z = i / 4;
            arrowPol(x + 18, yLCb - z * (yLCb - yLCt), (Math.PI / 2) * g90 * z, 0.9);
          }
          arrowPol(x + 18, yGT + 10, (Math.PI / 2) * g90, 0.9);
          if (T > 0.05) arrowPol(x + 18, yEye + 6, Math.PI / 2, Math.max(0.15, T));
        });
        D.label(g, 'viewer', lx + (rx - lx) / 2, yEye, { align: 'center', size: 11, bold: true, color: t.ink });
        D.label(g, T > 0.5 ? 'light passes' : T > 0.1 ? 'partly blocked' : 'light blocked', rx - 4, yEye, { align: 'right', size: 11, bold: true, color: T > 0.5 ? t.good : T > 0.1 ? t.warn : t.bad });
        L(yEye, '');
      }

      function drawCurve(t, x0, y0, w, h) {
        const px0 = x0 + 34, px1 = x0 + w - 8, py0 = y0 + 18, py1 = y0 + h - 22;
        const X = (v) => px0 + (v / 5) * (px1 - px0), Y = (T) => py1 - T * (py1 - py0);
        D.label(g, 'Light through vs rms voltage (V)', x0, y0 + 4, { size: 11, bold: true, color: t.muted });
        g.save();
        g.strokeStyle = t.grid;
        g.strokeRect(px0 + 0.5, py0 + 0.5, px1 - px0, py1 - py0);
        g.strokeStyle = t.accent;
        g.lineWidth = 2;
        g.beginPath();
        for (let i = 0; i <= 100; i++) {
          const v = (i / 100) * 5;
          i ? g.lineTo(X(v), Y(Tof(v))) : g.moveTo(X(v), Y(Tof(v)));
        }
        g.stroke();
        g.strokeStyle = K.rgba(t.ink, 0.35);
        g.setLineDash([3, 3]);
        g.beginPath();
        g.moveTo(X(VTH), py0);
        g.lineTo(X(VTH), py1);
        g.stroke();
        g.restore();
        D.label(g, 'threshold ≈ ' + VTH + ' V', X(VTH) - 5, py1 - 10, { align: 'right', size: 9.5, color: t.muted });
        for (let v = 0; v <= 5; v++) D.label(g, String(v), X(v), py1 + 9, { align: 'center', size: 9.5, mono: true, color: t.muted });
        D.label(g, '100 %', px0 - 4, py0, { align: 'right', size: 9, mono: true, color: t.muted });
        D.label(g, '0', px0 - 4, py1, { align: 'right', size: 9, mono: true, color: t.muted });
        g.save();
        g.fillStyle = t.analog;
        g.beginPath();
        g.arc(X(Math.min(5, vEff)), Y(Tof(vEff)), 5, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }

      function drawDrive(t, x0, y0, w, h) {
        const px0 = x0 + 44, px1 = x0 + w - 6;
        D.label(g, drive === 'ac' ? (w < 340 ? 'Square-wave drive (real: ~30–100 Hz)' : 'Drive: square waves (here 1.2 Hz, really ~30–100 Hz)') : 'Drive: DC — never do this', x0, y0 + 4, { size: 11, bold: true, color: drive === 'ac' ? t.muted : t.bad });
        const rows = [['BP', 'bp'], ['SEG', 'seg'], ['SEG−BP', 'diff']];
        const rh = 38;
        const per = 1 / 1.2;
        const span = 2.5 * per;
        const X = (s) => px0 + (s / span) * (px1 - px0);
        rows.forEach(([nm, key], i) => {
          const top = y0 + 20 + i * (rh + 6), bot = top + rh;
          const mid = (top + bot) / 2;
          D.label(g, nm, x0, mid, { size: 10.5, bold: true, mono: true, color: key === 'diff' ? t.analog : t.ink });
          const val = (s) => {
            const sq = drive === 'dc' ? 0 : Math.floor((s + tt) / (per / 2)) % 2;
            const bp = sq;
            const seg = on ? 1 - sq : sq;
            if (drive === 'dc') return key === 'bp' ? 0 : key === 'seg' ? (on ? 1 : 0) : on ? 1 : 0;
            return key === 'bp' ? bp : key === 'seg' ? seg : seg - bp;
          };
          const Yv = (v) => (key === 'diff' ? mid - v * (rh / 2 - 3) : bot - 3 - v * (rh - 6));
          g.save();
          if (key === 'diff') {
            g.strokeStyle = t.grid;
            g.beginPath();
            g.moveTo(px0, mid);
            g.lineTo(px1, mid);
            g.stroke();
          }
          g.strokeStyle = key === 'diff' ? t.analog : t.accent;
          g.lineWidth = 2;
          g.beginPath();
          let prev = null;
          for (let k = 0; k <= 300; k++) {
            const s = (k / 300) * span;
            const v = val(s);
            const yy = Yv(v);
            if (prev === null) g.moveTo(X(s), yy);
            else if (v !== prev) g.lineTo(X(s), Yv(prev));
            g.lineTo(X(s), yy);
            prev = v;
          }
          g.stroke();
          g.restore();
        });
        D.label(g, on ? (drive === 'ac' ? 'SEG = inverse of BP → ±' + amp.toFixed(1) + ' V across the cell, average 0' : 'steady ' + amp.toFixed(1) + ' V across the cell') : 'SEG = BP → 0 V across the cell', px0, y0 + 20 + 3 * (rh + 6) + 2, { size: 10.5, color: drive === 'dc' && on ? t.bad : t.muted });
      }

      function drawView(t, x0, y0, w, h) {
        const T = Tof(vEff);
        D.label(g, 'What the viewer sees', x0, y0 + 4, { size: 11, bold: true, color: t.muted });
        const bx = x0, by = y0 + 14, bw = Math.min(w, 260), bh = h - 16;
        g.save();
        g.fillStyle = t.dark ? '#c9cfbf' : '#cfd5c4';
        D.roundRect(g, bx, by, bw, bh, 6);
        g.fill();
        // a horizontal segment shape
        const sx = bx + bw * 0.2, sw = bw * 0.6, sy = by + bh / 2, sh = Math.min(18, bh * 0.45);
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + sh / 2, sy - sh / 2);
        g.lineTo(sx + sw - sh / 2, sy - sh / 2);
        g.lineTo(sx + sw, sy);
        g.lineTo(sx + sw - sh / 2, sy + sh / 2);
        g.lineTo(sx + sh / 2, sy + sh / 2);
        g.closePath();
        const dark = 1 - T;
        g.fillStyle = 'rgba(20,24,18,' + (0.04 + 0.9 * dark).toFixed(3) + ')';
        g.fill();
        g.restore();
        if (bw + 10 < w) D.label(g, T > 0.85 ? 'segment invisible' : T < 0.15 ? 'segment dark' : 'segment gray', bx + bw + 10, by + bh / 2, { size: 10.5, color: t.muted });
      }

      /* ---------------------------------------------------------------- state */
      function state() {
        const T = Tof(vEff);
        return {
          on, volts: amp, drive, vrms: on ? amp : 0, vEff, transmission: T, dark: T < 0.1, clear: T > 0.9,
          dc: drive === 'dc' && on ? amp : 0, dcTime,
        };
      }
      const emit = () => ctx.emit(state());
      emit();

      return {
        state,
        set(p) {
          if (!p) return;
          if (p.on != null) {
            on = !!p.on;
            onTg.input.checked = on;
          }
          if (p.volts != null) {
            amp = Math.max(0, Math.min(5, Number(p.volts)));
            vSl.set(amp);
          }
          if (p.drive === 'ac' || p.drive === 'dc') {
            drive = p.drive;
            drSeg.set(drive);
          }
          if (p.settle) vEff = vTarget();
          changed();
        },
        destroy() {},
      };
    },
  });
})();
