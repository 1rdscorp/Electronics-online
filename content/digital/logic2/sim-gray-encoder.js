/* Sim: gray-encoder (animation) — two 4-bit rotary encoder discs turning together, one coded in
 * plain binary and one in Gray code, read by a slightly misaligned row of sensors.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const L2 = EL.logic2Kit;

  const NB = 4;
  const NS = 1 << NB;
  // offsets of the four sensors (bit 0 … bit 3) in units of the misalignment setting
  const SKEW = [0.5, -0.22, 0.3, -0.5];

  EL.sim('gray-encoder', {
    title: 'Rotary encoder: binary versus Gray code',
    kind: 'animation',
    category: 'digital',
    subcategory: 'numbers',
    description: 'Two position discs turn together under a slightly crooked row of light sensors. The binary disc briefly reads wild values at boundaries where several bits change; the Gray-code disc is never more than one step out.',
    howto:
      '* Each disc has four tracks: the **innermost** is the most significant bit, the **outermost** the least significant. A colored segment reads as 1.\n' +
      '* The four sensors sit at the top. Real sensors are never perfectly in line — use **Sensor misalignment** to skew them (the value is a percentage of one sector).\n' +
      '* Watch the reading graph: the binary reading jumps to wrong values (red dots) whenever several bits change at once, e.g. 7 → 8 (0111 → 1000). The Gray reading only ever shows the old or the new position.\n' +
      '* Drag a disc to turn it by hand, or use the buttons to park it just before a difficult boundary and sweep slowly.',
    defaults: { mis: 0.25, speed: 1.1 },
    create(root, params, ctx) {
      let theta = 5.2; // disc position in sectors
      let mis = Math.max(0, Math.min(0.45, params.mis == null ? 0.25 : Number(params.mis)));
      let speed = params.speed || 1.1; // sectors per second
      let slow = false;
      let drag = null;
      let clock = 0;
      const hist = [];
      let binErrors = 0;
      let grayErrors = 0;
      let lastGlitch = null;
      let wasBad = false;
      const say = K.narrator(ctx);

      const narrow = (w) => w < 560;
      const geo = (W) => {
        const nar = narrow(W);
        const cw = W / 2;
        const R = nar ? Math.max(52, Math.min(cw * 0.36, 84)) : Math.min(118, cw * 0.3);
        return { nar, cw, R };
      };
      const heightFor = (w) => {
        const { R, nar } = geo(w);
        return 30 + 2 * R + 34 + (nar ? 84 : 70) + 150;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      const read = (code) => {
        // what each sensor sees: bit k comes from the sector under sensor k
        let v = 0;
        for (let k = 0; k < NB; k++) {
          const u = theta + SKEW[k] * mis;
          const sec = ((Math.floor(u) % NS) + NS) % NS;
          const word = code === 'gray' ? L2.gray(sec) : sec;
          v |= ((word >> k) & 1) << k;
        }
        return v;
      };
      const pos = () => ((Math.floor(theta) % NS) + NS) % NS;
      // the boundary nearest the head: between sector edge()[0] and sector edge()[1]
      const edge = () => {
        const b = ((Math.round(theta) % NS) + NS) % NS;
        return [(b + NS - 1) % NS, b];
      };
      const near = (v, p) => v === p || v === (p + 1) % NS || v === (p + NS - 1) % NS;

      function drawDisc(cx, cy, R, code, label, colour) {
        const t = ctx.theme();
        const step = (2 * Math.PI) / NS;
        const ang = (u) => -Math.PI / 2 - (u - theta) * step;
        const r0 = R * 0.3;
        const rw = (R - r0) / NB;
        // body
        g.save();
        g.beginPath();
        g.arc(cx, cy, R + 3, 0, Math.PI * 2);
        g.fillStyle = t.panel;
        g.fill();
        g.strokeStyle = t.line;
        g.lineWidth = 1.5;
        g.stroke();
        for (let i = 0; i < NS; i++) {
          const word = code === 'gray' ? L2.gray(i) : i;
          for (let j = 0; j < NB; j++) {
            const bit = (word >> (NB - 1 - j)) & 1; // ring 0 (inner) = MSB
            if (!bit) continue;
            const ra = r0 + j * rw;
            g.beginPath();
            g.arc(cx, cy, ra + rw - 0.6, ang(i), ang(i + 1), true);
            g.arc(cx, cy, ra + 0.6, ang(i + 1), ang(i), false);
            g.closePath();
            g.fillStyle = colour;
            g.globalAlpha = t.dark ? 0.85 : 0.8;
            g.fill();
            g.globalAlpha = 1;
          }
        }
        // sector boundaries (thin)
        g.strokeStyle = L2.rgba(t.ink, 0.18);
        g.lineWidth = 1;
        g.beginPath();
        for (let i = 0; i < NS; i++) {
          const a = ang(i);
          g.moveTo(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a));
          g.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a));
        }
        for (let j = 0; j <= NB; j++) {
          g.moveTo(cx + r0 + j * rw, cy);
          g.arc(cx, cy, r0 + j * rw, 0, Math.PI * 2);
        }
        g.stroke();
        // hub
        g.beginPath();
        g.arc(cx, cy, r0 * 0.55, 0, Math.PI * 2);
        g.fillStyle = t.metal;
        g.fill();
        g.restore();
        // position numbers around the rim
        const fs = R < 70 ? 9 : 10.5;
        for (let i = 0; i < NS; i++) {
          const a = ang(i + 0.5);
          const rr = R + (R < 70 ? 10 : 13);
          D.label(g, String(i), cx + rr * Math.cos(a), cy + rr * Math.sin(a), { align: 'center', size: fs, color: t.muted, mono: true });
        }
        // read head with skewed sensors
        g.save();
        g.strokeStyle = L2.rgba(t.ink, 0.35);
        g.lineWidth = 1;
        g.setLineDash([3, 3]);
        g.beginPath();
        g.moveTo(cx, cy - r0 + 2);
        g.lineTo(cx, cy - R - 6);
        g.stroke();
        g.restore();
        const reading = read(code);
        for (let k = 0; k < NB; k++) {
          const j = NB - 1 - k;
          const rr = r0 + (j + 0.5) * rw;
          const a = -Math.PI / 2 - SKEW[k] * mis * step;
          const x = cx + rr * Math.cos(a);
          const y = cy + rr * Math.sin(a);
          const on = (reading >> k) & 1;
          g.save();
          if (on) {
            g.shadowColor = t.glow;
            g.shadowBlur = 10;
          }
          g.beginPath();
          g.arc(x, y, Math.max(3.2, rw * 0.26), 0, Math.PI * 2);
          g.fillStyle = on ? t.glow : t.simBg;
          g.fill();
          g.shadowBlur = 0;
          g.strokeStyle = t.ink;
          g.lineWidth = 1.4;
          g.stroke();
          g.restore();
        }
        D.label(g, label, cx, cy - R - (R < 70 ? 26 : 30), { align: 'center', size: R < 70 ? 12 : 13.5, bold: true, color: t.ink });
        return reading;
      }

      function drawReading(cx, y, code, reading, R, nar) {
        const t = ctx.theme();
        const p = pos();
        const dec = code === 'gray' ? L2.grayToBin(reading) : reading;
        const ok = near(dec, p);
        const s = nar ? 17 : 20;
        const bits = L2.bits(reading, NB);
        const col = ok ? t.ink : t.bad;
        if (nar) {
          L2.bitRow(g, cx, y, bits, { size: s, align: 'center', color: (k, b) => (b ? (ok ? t.high : t.bad) : t.muted) });
          const txt = code === 'gray' ? '→ binary ' + L2.bits(dec, NB) + ' = ' + dec : '= ' + dec;
          D.label(g, txt, cx, y + 24, { align: 'center', size: 12, bold: true, mono: true, color: col });
          if (!ok) D.label(g, 'WRONG', cx, y + 42, { align: 'center', size: 11.5, bold: true, color: t.bad });
        } else {
          const bw = L2.bitRowWidth(bits, { size: s });
          const txt = code === 'gray' ? '→ ' + L2.bits(dec, NB) + ' = ' + dec : '= ' + dec;
          g.save();
          g.font = '600 13px ' + t.mono;
          const tw = g.measureText(txt).width;
          g.restore();
          const x0 = cx - (bw + 10 + tw) / 2;
          L2.bitRow(g, x0, y, bits, { size: s, color: (k, b) => (b ? (ok ? t.high : t.bad) : t.muted) });
          D.label(g, txt, x0 + bw + 10, y, { size: 13, bold: true, mono: true, color: col });
          D.label(g, ok ? (dec === p ? 'correct' : 'one step out (boundary)') : 'WRONG — far from ' + p, cx, y + 26, { align: 'center', size: 11.5, bold: !ok, color: ok ? t.muted : t.bad });
        }
        return { dec, ok };
      }

      function drawHistory(r) {
        const t = ctx.theme();
        K.panel(g, r.x, r.y, r.w, r.h, { r: 8, fill: L2.rgba(t.panel, t.dark ? 0.55 : 0.6) });
        const lw = 34;
        const two = r.w < 430;
        const px = r.x + lw, pw = r.w - lw - 10, py = r.y + (two ? 36 : 22), ph = r.h - (two ? 46 : 34);
        const span = 8;
        const t1 = clock, t0 = clock - span;
        const X = (tt) => px + ((tt - t0) / span) * pw;
        const Y = (v) => py + ph - (v / (NS - 1)) * ph;
        g.save();
        g.strokeStyle = t.grid;
        g.lineWidth = 1;
        g.beginPath();
        [0, 4, 8, 12, 15].forEach((v) => {
          g.moveTo(px, Math.round(Y(v)) + 0.5);
          g.lineTo(px + pw, Math.round(Y(v)) + 0.5);
        });
        g.stroke();
        g.restore();
        [0, 8, 15].forEach((v) => D.label(g, String(v), px - 6, Y(v), { align: 'right', size: 10, mono: true, color: t.muted }));
        D.label(g, 'Decoded position over the last 8 s', r.x + 10, r.y + 11, { size: 11, bold: true, color: t.muted });
        const legend = [['binary disc', t.digital], ['Gray disc', t.field]];
        let lx = r.x + r.w - 10;
        const ly = r.y + (two ? 26 : 11);
        legend.reverse().forEach(([txt, col]) => {
          g.save();
          g.font = '11px ' + t.font;
          const w = g.measureText(txt).width;
          g.restore();
          D.label(g, txt, lx, ly, { align: 'right', size: 11, color: col, bold: true });
          lx -= w + 22;
          D.wire(g, [[lx + 4, ly], [lx + 16, ly]], { color: col, width: 2.5 });
          lx -= 6;
        });
        const pts = hist.filter((h) => h.t >= t0 - 0.1);
        if (pts.length < 2) return;
        g.save();
        g.beginPath();
        g.rect(px, py - 4, pw, ph + 8);
        g.clip();
        const trace = (key, col, wdt, dy) => {
          g.strokeStyle = col;
          g.lineWidth = wdt;
          g.lineJoin = 'round';
          g.beginPath();
          pts.forEach((h, i) => {
            const x = X(h.t), y = Y(h[key]) + dy;
            if (!i) g.moveTo(x, y);
            else {
              g.lineTo(x, Y(pts[i - 1][key]) + dy);
              g.lineTo(x, y);
            }
          });
          g.stroke();
        };
        trace('g', t.field, 3, 1.5);
        trace('b', t.digital, 1.8, -1.5);
        g.fillStyle = t.bad;
        pts.forEach((h) => {
          if (!h.bok) {
            g.beginPath();
            g.arc(X(h.t), Y(h.b), 3, 0, Math.PI * 2);
            g.fill();
          }
        });
        g.restore();
      }

      const loop = ctx.loop((dt) => {
        if (!drag) theta += dt * (slow ? 0.22 : speed);
        theta = ((theta % NS) + NS) % NS;
        clock += dt;
        const t = ctx.theme();
        c.clear();
        const W = c.W;
        const { nar, cw, R } = geo(W);
        const cy = 30 + R + (nar ? 6 : 10);
        const bin = drawDisc(cw / 2, cy, R, 'binary', 'Binary disc', t.digital);
        const gry = drawDisc(cw + cw / 2, cy, R, 'gray', 'Gray-code disc', t.field);
        const ry = cy + R + (nar ? 30 : 34);
        const rb = drawReading(cw / 2, ry, 'binary', bin, R, nar);
        const rg = drawReading(cw + cw / 2, ry, 'gray', gry, R, nar);
        // divider
        g.save();
        g.strokeStyle = t.line;
        g.beginPath();
        g.moveTo(Math.round(cw) + 0.5, 14);
        g.lineTo(Math.round(cw) + 0.5, ry + 30);
        g.stroke();
        g.restore();
        if (dt > 0 || !hist.length) {
          hist.push({ t: clock, b: rb.dec, g: rg.dec, bok: rb.ok });
          while (hist.length && hist[0].t < clock - 9) hist.shift();
        }
        if (!rb.ok && !wasBad) {
          binErrors++;
          lastGlitch = { read: bin, at: edge() };
        }
        if (!rg.ok) grayErrors++;
        wasBad = !rb.ok;
        drawHistory({ x: 8, y: c.H - 146, w: W - 16, h: 140 });
        // narration
        const p = pos();
        let md;
        if (!rb.ok) {
          const e = edge(); // a misread just after a boundary still belongs to that boundary
          md = '**Binary misread!** The head is at the boundary between positions ' + e[0] + ' and ' + e[1] + '. Several binary bits change here, and the crooked sensors do not switch together, so for a moment the binary disc reads `' + L2.bits(bin, NB) + '` = **' + rb.dec + '**. The Gray disc reads ' + rg.dec + ' — at worst one step out.';
        } else if (lastGlitch) {
          md = 'So far the binary disc produced **' + binErrors + '** false reading' + (binErrors === 1 ? '' : 's') + ' (the last one: `' + L2.bits(lastGlitch.read, NB) + '` at the boundary ' + lastGlitch.at[0] + ' → ' + lastGlitch.at[1] + '). The Gray disc: **none** — between two neighboring Gray codes only one bit changes, so a late or early sensor can only report the old or the new position.';
        } else if (mis < 0.02) {
          md = 'With perfectly aligned sensors every bit switches at exactly the same angle and both discs read correctly. Real sensors and discs are never that precise — increase **Sensor misalignment**.';
        } else {
          md = 'Both discs are turning. Binary changes **' + L2.popcount(p ^ ((p + 1) % NS)) + '** bit' + (L2.popcount(p ^ ((p + 1) % NS)) === 1 ? '' : 's') + ' at the next boundary (' + p + ' → ' + ((p + 1) % NS) + '); Gray code always changes exactly **one**. Watch the boundaries 7 → 8 and 15 → 0, where all four binary bits flip.';
        }
        say(md);
        roPos.set(String(p));
        roBin.set(L2.bits(bin, NB) + ' → ' + rb.dec);
        roGray.set(L2.bits(gry, NB) + ' → ' + rg.dec);
        roErr.set(binErrors + ' / ' + grayErrors);
        ctx.emit(api.state());
      });

      /* ---------- controls */
      const roPos = ctx.readout('True position');
      const roBin = ctx.readout('Binary reading', { color: 'var(--digital)' });
      const roGray = ctx.readout('Gray reading', { color: 'var(--c-field)' });
      const roErr = ctx.readout('False readings (bin / Gray)', { color: 'var(--bad)' });
      ctx.playbar(loop, {
        reset: () => {
          theta = 5.2;
          clock = 0;
          hist.length = 0;
          binErrors = grayErrors = 0;
          lastGlitch = null;
        },
      });
      const misSl = ctx.slider({ label: 'Sensor misalignment', min: 0, max: 40, step: 1, value: Math.round(mis * 100), fmt: (v) => v + ' %', onInput: (v) => { mis = v / 100; loop.redraw(); } });
      const slowTg = ctx.toggle({ label: 'Slow sweep', value: slow, onChange: (v) => { slow = v; } });
      const park = (th) => {
        theta = th;
        slow = true;
        slowTg.input.checked = true;
        if (!loop.running && EL.settings.get('motion') !== 'reduced') loop.play();
        loop.redraw();
      };
      ctx.button('Park before 7 → 8', () => park(7.62));
      ctx.button('Park before 15 → 0', () => park(15.62));
      ctx.button('Park before 2 → 3', () => park(2.62));

      // drag to turn
      const discAt = (p) => {
        const { cw, R, nar } = geo(c.W);
        const cy = 30 + R + (nar ? 6 : 10);
        for (const cx of [cw / 2, cw + cw / 2]) if (Math.hypot(p.x - cx, p.y - cy) < R + 16) return { cx, cy };
        return null;
      };
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const d = discAt(p);
        if (!d) return;
        drag = { cx: d.cx, cy: d.cy, a: Math.atan2(p.y - d.cy, p.x - d.cx), th: theta };
        c.cv.setPointerCapture && c.cv.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      c.cv.addEventListener('pointermove', (e) => {
        const p = c.pos(e);
        c.cv.style.cursor = drag ? 'grabbing' : discAt(p) ? 'grab' : '';
        if (!drag) return;
        const a = Math.atan2(p.y - drag.cy, p.x - drag.cx);
        let da = a - drag.a;
        if (da > Math.PI) da -= 2 * Math.PI;
        if (da < -Math.PI) da += 2 * Math.PI;
        drag.a = a;
        theta += (da / ((2 * Math.PI) / NS));
        if (!loop.running) loop.redraw();
      });
      const end = () => (drag = null);
      c.cv.addEventListener('pointerup', end);
      c.cv.addEventListener('pointercancel', end);
      c.cv.style.touchAction = 'none';

      const api = {
        state: () => {
          const b = read('binary');
          const gr = read('gray');
          return { theta, pos: pos(), mis, binRead: b, grayRead: gr, grayDecoded: L2.grayToBin(gr), binOk: near(b, pos()), grayOk: near(L2.grayToBin(gr), pos()), binErrors, grayErrors };
        },
        set: (p) => {
          if (p.mis != null) {
            mis = Math.max(0, Math.min(0.45, Number(p.mis)));
            misSl.set(Math.round(mis * 100));
          }
          if (p.theta != null) theta = Number(p.theta);
          if (p.slow != null) {
            slow = !!p.slow;
            slowTg.input.checked = slow;
          }
          loop.redraw();
        },
        destroy: () => {},
      };
      return api;
    },
  });
})();
