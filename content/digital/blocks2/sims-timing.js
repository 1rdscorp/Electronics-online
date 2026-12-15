/* Digital → Sequential logic: the register-to-register timing budget, and metastability. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const R = EL.regKit;
  const r2 = (v) => Math.round(v * 100) / 100;
  const ns = (v) => (Math.abs(v) < 0.005 ? '0' : EL.util.sig(r2(v), 3).replace('-', '−')) + ' ns';
  // the same with picosecond steps, for the Δ slider of the metastability sim
  const ns3 = (v) => (Math.abs(v) < 0.0005 ? '0' : String(Math.round(v * 1000) / 1000).replace('-', '−')) + ' ns';

  /* =====================================================================
   * timing-budget — FF1 → logic → FF2 with clock skew (lab bench)
   * ===================================================================== */
  EL.sim('timing-budget', {
    title: 'The timing budget of a register-to-register path',
    kind: 'bench',
    category: 'digital',
    subcategory: 'sequential',
    description: 'A launching flip-flop, a cloud of logic and a capturing flip-flop. Adjust clock-to-Q delay, the fastest and slowest logic delays, setup and hold times, clock skew and the clock period, and watch the setup slack and hold slack on a live timing diagram.',
    howto:
      '* The **slow front** (longest logic path) must reach FF₂ at least $t_{su}$ before the *next* capturing edge: that is the **setup check**. What is left over is the setup slack.\n' +
      '* The **fast front** (shortest path) must not reach FF₂ before $t_h$ after the *same* edge has been captured: that is the **hold check**. It does not depend on the clock period. (The bench uses one $t_{cq}$ for both checks; a data sheet gives a maximum for the setup check and a minimum for the hold check.)\n' +
      '* **Skew** delays the clock at FF₂. It gives the slow path more time but makes the hold check harder.\n' +
      '* Red bands are violations. Readouts give both slacks, the minimum period and $f_{max}$.',
    defaults: { T: 10, tcq: 1, tlmax: 6, tlmin: 2, tsu: 1, th: 0.5, skew: 0 },
    create(root, params, ctx) {
      const P = Object.assign({ T: 10, tcq: 1, tlmax: 6, tlmin: 2, tsu: 1, th: 0.5, skew: 0 }, params);
      let phase = (P.T + P.skew) + 0.2; // animation time in ns (first frame: just after the capturing edge)
      const say = K.narrator(ctx);
      function calc() {
        const T = P.T, A = P.tcq + P.tlmax, Amin = P.tcq + P.tlmin;
        const setupSlack = r2(T + P.skew - A - P.tsu);
        const holdSlack = r2(Amin - P.th - P.skew);
        const Tmin = r2(A + P.tsu - P.skew);
        return { setupSlack, holdSlack, Tmin, fmax: Tmin > 0 ? 1e9 / Tmin : Infinity, f: 1e9 / T, setupOK: setupSlack >= -1e-9, holdOK: holdSlack >= -1e-9, arrMax: A, arrMin: Amin };
      }
      const narrow = (w) => w < 640;
      const heightFor = (w) => (narrow(w) ? 520 : 470);
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      const loop = ctx.loop((dt) => {
        const span = sweepEnd();
        phase += dt * span / 3.2;
        if (phase > span) phase = Math.min(-1, P.skew - 0.6);
        draw();
      });
      const sweepEnd = () => Math.max(P.T + Math.max(0, P.skew), P.tcq + P.tlmax) + 1.5;

      function draw() {
        const t = ctx.theme();
        c.clear();
        const k = calc();
        const nar = narrow(c.W);
        /* ---------- schematic ---------- */
        const sH = nar ? 190 : 170;
        const W = c.W;
        const ffW = nar ? 54 : 80, ffH = nar ? 70 : 78;
        const f1x = nar ? 16 : 40, ffy = 30;
        const f2x = W - ffW - (nar ? 16 : 40);
        const cloudX0 = f1x + ffW + (nar ? 12 : 40), cloudX1 = f2x - (nar ? 12 : 40);
        const yD = ffy + ffH * 0.3;
        // where are the fronts? (time measured from the launch edge at FF1)
        const tt = phase;
        const front = (tl) => {
          if (tt < 0) return null;
          if (tt < P.tcq) return { x: f1x + ffW * 0.5 + (ffW * 0.5) * (tt / P.tcq), y: yD, where: 'ff1' };
          if (tt < P.tcq + tl) {
            const f = (tt - P.tcq) / Math.max(1e-6, tl);
            return { x: f1x + ffW + (f2x - f1x - ffW) * f, y: yD, where: 'cloud' };
          }
          return { x: f2x - 2, y: yD, where: 'arrived' };
        };
        // wires
        K.wire(g, [[f1x + ffW, yD], [cloudX0, yD]], 1, { width: 2.4, color: t.digital });
        K.wire(g, [[cloudX1, yD], [f2x, yD]], 1, { width: 2.4, color: t.digital });
        // logic cloud
        g.save();
        const cy = yD, cw = cloudX1 - cloudX0, chh = nar ? 66 : 62;
        g.beginPath();
        g.ellipse(cloudX0 + cw / 2, cy, cw / 2, chh / 2, 0, 0, Math.PI * 2);
        g.fillStyle = K.rgba(t.digital, t.dark ? 0.12 : 0.07);
        g.fill();
        g.setLineDash([6, 4]);
        g.strokeStyle = t.digital;
        g.lineWidth = 1.5;
        g.stroke();
        g.restore();
        D.label(g, nar ? 'logic' : 'combinational logic', cloudX0 + cw / 2, cy - (nar ? 14 : 17), { align: 'center', size: nar ? 11 : 12, bold: true, color: t.digital });
        if (nar) {
          D.label(g, 'shortest ' + ns(P.tlmin), cloudX0 + cw / 2, cy + 6, { align: 'center', size: 10, color: t.muted });
          D.label(g, 'longest ' + ns(P.tlmax), cloudX0 + cw / 2, cy + 19, { align: 'center', size: 10, color: t.muted });
        } else D.label(g, 'shortest ' + ns(P.tlmin) + ' · longest ' + ns(P.tlmax), cloudX0 + cw / 2, cy + 17, { align: 'center', size: 10.5, color: t.muted });
        // flip-flops
        const capT = P.T + P.skew;
        const flash2 = tt >= capT && tt < capT + 0.9 ? 1 - (tt - capT) / 0.9 : 0;
        const flash1 = tt >= 0 && tt < 0.9 ? 1 - tt / 0.9 : 0;
        R.ffBox(g, f1x, ffy, ffW, ffH, { name: 'FF₁ (launch)', flash: flash1, small: nar });
        R.ffBox(g, f2x, ffy, ffW, ffH, { name: 'FF₂ (capture)', flash: flash2, small: nar });
        if (flash2 > 0) K.tag(g, k.setupOK ? 'captured ✓' : 'setup violated!', f2x + ffW / 2, ffy + ffH + 14, k.setupOK ? t.good : t.bad, { align: 'center', size: 10.5 });
        const holdEnd = P.skew + P.th;
        if (!k.holdOK && tt >= k.arrMin && tt < holdEnd + 0.9) K.tag(g, 'hold violated!', f2x + ffW / 2, ffy + ffH + 14, t.bad, { align: 'center', size: 10.5 });
        // fronts
        const fs = front(P.tlmin), fl = front(P.tlmax);
        const tagX = (x) => Math.max(cloudX0 + 14, Math.min(cloudX1 - 14, x)); // keeps the two tags clear of the flip-flop names
        if (fl) {
          R.token(g, fl.x, fl.y - 1, 1, 8, { glow: 14 });
          if (fl.where === 'cloud' && !nar) D.label(g, 'slow', tagX(fl.x), fl.y + 42, { align: 'center', size: 10, bold: true, color: t.warn });
        }
        if (fs && (!fl || Math.abs(fs.x - fl.x) > 4)) {
          g.save();
          g.globalAlpha = 0.85;
          R.token(g, fs.x, fs.y - 1, 1, 6, { glow: 8 });
          g.restore();
          if (fs.where === 'cloud' && !nar) D.label(g, 'fast', tagX(fs.x), fs.y - 42, { align: 'center', size: 10, bold: true, color: t.accent });
        }
        // clock tree
        const yClk = ffy + ffH + (nar ? 50 : 44);
        const c1x = f1x - 10, c2x = f2x - 10;
        const srcX = nar ? 8 : 18;
        D.label(g, 'CLK', srcX, yClk - 12, { size: 11, bold: true, color: t.muted });
        const clkPinY = ffy + ffH * 0.78;
        K.wire(g, [[srcX, yClk], [c1x, yClk], [c1x, clkPinY], [f1x, clkPinY]], null, { color: t.muted, width: 2 });
        const bx = (cloudX0 + cloudX1) / 2;
        K.wire(g, [[c1x, yClk], [bx - 16, yClk]], null, { color: t.muted, width: 2 });
        K.wire(g, [[bx + 18, yClk], [c2x, yClk], [c2x, clkPinY], [f2x, clkPinY]], null, { color: t.muted, width: 2 });
        D.dot(g, c1x, yClk, 3.5, t.muted);
        K.gate(g, 'BUF', bx - 16, yClk - 11, 34, 22, { active: Math.abs(P.skew) > 0.005 });
        const skTxt = Math.abs(P.skew) < 0.005 ? 'no skew: both flip-flops see the same edge' : P.skew > 0 ? 'clock reaches FF₂ ' + ns(P.skew) + ' later (skew)' : 'clock reaches FF₂ ' + ns(-P.skew) + ' earlier (skew)';
        D.label(g, skTxt, bx, yClk + 22, { align: 'center', size: 10.5, bold: true, color: Math.abs(P.skew) > 0.005 ? t.warn : t.muted });

        /* ---------- timing diagram ---------- */
        const top = sH + 14;
        const rect = { x: 6, y: top, w: c.W - 12, h: c.H - top - 6 };
        K.panel(g, rect.x, rect.y, rect.w, rect.h, { r: 8, fill: K.rgba(t.panel, t.dark ? 0.55 : 0.6) });
        const lw = nar ? 54 : 70;
        const x0 = rect.x + lw, x1 = rect.x + rect.w - 10;
        const t0 = Math.min(-1, P.skew - 0.6), t1 = sweepEnd();
        const X = (v) => x0 + ((v - t0) / (t1 - t0)) * (x1 - x0);
        const rows = ['CLK at FF₁', 'Q of FF₁', 'D of FF₂', 'CLK at FF₂'];
        const rowsShort = ['CLK₁', 'Q₁', 'D₂', 'CLK₂'];
        const annH = 66; // room for the time axis and the brackets below the rows
        const rh = (rect.h - annH - 8) / rows.length;
        const rowsBottom = rect.y + 8 + rows.length * rh;
        const rowTop = (r) => rect.y + 8 + r * rh;
        const hi = (r) => rowTop(r) + rh * 0.22, lo = (r) => rowTop(r) + rh * 0.78;
        rows.forEach((nm, r) => D.label(g, nar ? rowsShort[r] : nm, rect.x + 8, rowTop(r) + rh / 2, { size: 11, bold: true, color: r === 2 ? t.ink : t.muted }));
        // ns grid
        g.save();
        g.beginPath();
        g.rect(x0, rect.y, x1 - x0, rect.h);
        g.clip();
        g.strokeStyle = t.grid;
        g.lineWidth = 1;
        g.beginPath();
        const step = t1 - t0 > 24 ? 5 : t1 - t0 > 12 ? 2 : 1;
        for (let v = Math.ceil(t0 / step) * step; v <= t1; v += step) {
          g.moveTo(Math.round(X(v)) + 0.5, rect.y + 4);
          g.lineTo(Math.round(X(v)) + 0.5, rowsBottom);
        }
        g.stroke();
        // windows on the D row: hold window after the first FF2 edge, setup window before the second
        const setupBad = !k.setupOK, holdBad = !k.holdOK;
        const band = (a, b, col) => {
          g.fillStyle = col;
          g.fillRect(X(a), rowTop(2) + 2, X(b) - X(a), rh - 4);
        };
        band(P.skew, P.skew + P.th, holdBad ? K.rgba(t.bad, 0.32) : K.rgba(t.warn, 0.2));
        band(capT - P.tsu, capT, setupBad ? K.rgba(t.bad, 0.32) : K.rgba(t.warn, 0.2));
        // clock rows
        const clockRow = (r, off) => {
          g.strokeStyle = t.muted;
          g.lineWidth = 2;
          g.beginPath();
          const e0 = Math.floor((t0 - off) / P.T) - 1, e1 = Math.ceil((t1 - off) / P.T) + 1;
          g.moveTo(X(off + e0 * P.T), lo(r));
          for (let e = e0; e <= e1; e++) {
            const te = off + e * P.T;
            g.lineTo(X(te), lo(r));
            g.lineTo(X(te), hi(r));
            g.lineTo(X(te + P.T / 2), hi(r));
            g.lineTo(X(te + P.T / 2), lo(r));
          }
          g.stroke();
          // rising-edge markers
          for (let e = 0; e <= 2; e++) {
            const xe = X(off + e * P.T);
            g.fillStyle = t.ink;
            g.beginPath();
            g.moveTo(xe, hi(r) + 1);
            g.lineTo(xe - 4.5, hi(r) + 9);
            g.lineTo(xe + 4.5, hi(r) + 9);
            g.closePath();
            g.fill();
          }
        };
        clockRow(0, 0);
        clockRow(3, P.skew);
        // bus rows: Q1 (clean change at tcq, then again at T + tcq), D2 (uncertain between arrMin and arrMax)
        const busSeg = (r, a, b, txt, col, open) => {
          const xa = X(a), xb = X(b), mid = (hi(r) + lo(r)) / 2, ch = 4;
          g.strokeStyle = col;
          g.lineWidth = 1.8;
          g.beginPath();
          g.moveTo(xa, mid);
          g.lineTo(xa + ch, hi(r));
          g.lineTo(xb - (open ? 0 : ch), hi(r));
          if (!open) g.lineTo(xb, mid);
          g.moveTo(xa, mid);
          g.lineTo(xa + ch, lo(r));
          g.lineTo(xb - (open ? 0 : ch), lo(r));
          if (!open) g.lineTo(xb, mid);
          g.stroke();
          const va = Math.max(xa, x0), vb = Math.min(xb, x1);
          if (txt && vb - va > 40) D.label(g, txt, (va + vb) / 2, mid + 0.5, { align: 'center', size: 10.5, bold: true, color: col });
        };
        const hatch = (r, a, b) => {
          if (b <= a) return;
          const xa = X(a), xb = X(b);
          g.save();
          g.beginPath();
          g.rect(xa, hi(r), xb - xa, lo(r) - hi(r));
          g.clip();
          g.strokeStyle = K.rgba(t.warn, 0.9);
          g.lineWidth = 1.2;
          g.beginPath();
          for (let x = xa - 40; x < xb + 40; x += 7) {
            g.moveTo(x, lo(r));
            g.lineTo(x + 14, hi(r));
          }
          g.stroke();
          g.restore();
          g.strokeStyle = t.warn;
          g.strokeRect(xa, hi(r), xb - xa, lo(r) - hi(r));
        };
        busSeg(1, t0 - 1, P.tcq, 'old', t.muted);
        busSeg(1, P.tcq, P.T + P.tcq, 'new', t.digital);
        busSeg(1, P.T + P.tcq, t1 + 1, 'next', t.muted, true);
        busSeg(2, t0 - 1, k.arrMin, 'old', t.muted);
        hatch(2, k.arrMin, k.arrMax);
        busSeg(2, k.arrMax, P.T + k.arrMin, 'new', t.digital);
        hatch(2, P.T + k.arrMin, P.T + k.arrMax);
        busSeg(2, P.T + k.arrMax, t1 + 1, '', t.muted, true);
        // sweep cursor
        if (phase >= t0) {
          g.strokeStyle = t.accent;
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(X(phase), rect.y + 4);
          g.lineTo(X(phase), rowsBottom);
          g.stroke();
        }
        g.restore();
        // axis labels
        for (let v = Math.ceil(t0 / step) * step; v <= t1; v += step) {
          if (X(v) < x0 + 6 || X(v) > x1 - 22) continue;
          D.label(g, String(v), X(v), rowsBottom + 7, { align: 'center', size: 9.5, mono: true, color: t.muted });
        }
        D.label(g, 'ns', x1 - 2, rowsBottom + 7, { align: 'right', size: 9.5, color: t.muted });
        // brackets
        const yb1 = rowsBottom + 34, yb2 = yb1 + 14;
        R.bracket(g, X(0), X(P.tcq), yb1, nar ? '' : 't_{cq}', { color: t.muted, size: 10 });
        R.bracket(g, X(P.tcq), X(k.arrMax), yb1, 't_{logic,max}', { color: t.digital, size: 10 });
        R.bracket(g, X(capT - P.tsu), X(capT), hi(2) - 6, 't_{su}', { color: t.warn, size: 10 });
        if (P.th > 0.05) R.bracket(g, X(P.skew), X(P.skew + P.th), hi(2) - 6, nar ? '' : 't_{h}', { color: t.warn, size: 10 });
        if (Math.abs(k.setupSlack) > 0.02) R.bracket(g, X(k.arrMax), X(capT - P.tsu), yb2, 'setup slack ' + ns(k.setupSlack), { color: k.setupOK ? t.good : t.bad, size: 10, above: false });
        else D.label(g, 'setup slack 0', X(k.arrMax), yb2 + 9, { align: 'center', size: 10, bold: true, color: t.warn });
        // hold bracket drawn on the D row (it sits near the start of the cycle)
        const yh = lo(2) + 7;
        if (Math.abs(k.holdSlack) > 0.02) R.bracket(g, X(P.skew + P.th), X(k.arrMin), yh, 'hold slack ' + ns(k.holdSlack), { color: k.holdOK ? t.good : t.bad, size: 10, above: false, bg: true });

        /* ---------- readouts + narration ---------- */
        ro1.set(ns(k.setupSlack) + (k.setupOK ? '' : ' ✗'));
        ro2.set(ns(k.holdSlack) + (k.holdOK ? '' : ' ✗'));
        ro1.style.setProperty('--ro', k.setupOK ? 'var(--good)' : 'var(--bad)');
        ro2.style.setProperty('--ro', k.holdOK ? 'var(--good)' : 'var(--bad)');
        ro3.set(k.Tmin > 0 ? ns(k.Tmin) + ' → ' + EL.util.fmt(k.fmax, 'Hz', { digits: 3 }) : 'no setup limit');
        ro4.set(EL.util.fmt(k.f, 'Hz', { digits: 3 }));
        let md;
        if (!k.holdOK) md = '**Hold violation:** the fastest path delivers new data ' + ns(k.arrMin) + ' after the launching edge, but FF₂ still needs its old input until ' + ns(P.skew + P.th) + ' (skew + hold time). The new data overwrites the value being captured. Slowing the clock does **not** help — the hold check does not contain $T$. Add delay to the short path or reduce the skew.';
        else if (!k.setupOK) md = '**Setup violation:** the slowest path needs ' + ns(k.arrMax + P.tsu) + ' (clock-to-Q + logic + setup) but the capturing edge ' + (capT > 0 ? 'comes after only ' + ns(capT) : 'is not even later than the launching edge (period + skew = ' + ns(capT) + ')') + '. Lengthen the period to at least ' + ns(k.Tmin) + ', shorten the logic, or pipeline it.';
        else if (k.setupSlack < 0.3) md = 'Just in time: the setup slack is only ' + ns(k.setupSlack) + '. This clock period is (almost) the minimum, $T_{min} = t_{cq} + t_{logic,max} + t_{su} - t_{skew}$ = ' + ns(k.Tmin) + '.';
        else md = 'Both checks pass. The slow front reaches FF₂ with ' + ns(k.setupSlack) + ' to spare before the setup deadline, and the fast front arrives ' + ns(k.holdSlack) + ' after the hold window has closed.';
        say(md);
        ctx.emit(state());
      }

      function state() {
        const k = calc();
        return Object.assign({}, P, k, { fmaxMHz: isFinite(k.fmax) ? r2(k.fmax / 1e6) : Infinity, fMHz: r2(1000 / P.T) });
      }
      const ro1 = ctx.readout('Setup slack', { color: 'var(--good)' });
      const ro2 = ctx.readout('Hold slack', { color: 'var(--good)' });
      const ro3 = ctx.readout('$T_{min}$ → $f_{max}$');
      const ro4 = ctx.readout('Clock frequency');
      ctx.playbar(loop, { reset: () => (phase = -1) });
      const sl = {};
      const mk = (key, label, min, max, step) => {
        sl[key] = ctx.slider({
          label, min, max, step, value: P[key], fmt: (v) => ns(v),
          onInput: (v) => {
            P[key] = v;
            if (key === 'tlmin' && P.tlmin > P.tlmax) { P.tlmax = P.tlmin; sl.tlmax.set(P.tlmax); }
            if (key === 'tlmax' && P.tlmax < P.tlmin) { P.tlmin = P.tlmax; sl.tlmin.set(P.tlmin); }
            loop.redraw();
          },
        });
      };
      mk('T', 'Clock period $T$', 2, 20, 0.1);
      mk('tcq', 'Clock-to-Q $t_{cq}$', 0.1, 3, 0.1);
      mk('tlmax', 'Longest logic path $t_{logic,max}$', 0, 15, 0.1);
      mk('tlmin', 'Shortest logic path $t_{logic,min}$', 0, 15, 0.1);
      mk('tsu', 'Setup time $t_{su}$', 0.1, 3, 0.1);
      mk('th', 'Hold time $t_h$', 0, 3, 0.1);
      mk('skew', 'Clock skew $t_{skew}$', -3, 6, 0.1);
      const pre = ctx.select({
        label: 'Try',
        options: [['', 'Presets…'], ['ok', 'A comfortable path'], ['fast', 'Clock too fast (setup fails)'], ['skew', 'Late clock at FF₂ (hold fails)'], ['shift', 'Shift register: no logic at all']],
        value: '',
        onChange: (v) => {
          const sets = {
            ok: { T: 10, tcq: 1, tlmax: 6, tlmin: 2, tsu: 1, th: 0.5, skew: 0 },
            fast: { T: 7, tcq: 1, tlmax: 6, tlmin: 2, tsu: 1, th: 0.5, skew: 0 },
            skew: { T: 10, tcq: 1, tlmax: 6, tlmin: 2, tsu: 1, th: 0.5, skew: 3 },
            shift: { T: 5, tcq: 0.6, tlmax: 0, tlmin: 0, tsu: 0.4, th: 0.3, skew: 0.5 },
          };
          if (sets[v]) apply(sets[v]);
          pre.input.value = '';
        },
      });
      function apply(p) {
        Object.keys(p).forEach((key) => {
          if (P[key] == null || p[key] == null || isNaN(Number(p[key]))) return;
          P[key] = Number(p[key]);
          if (sl[key]) sl[key].set(P[key]);
        });
        if (P.tlmin > P.tlmax) {
          // keep "shortest ≤ longest", as the sliders do: the value that was not set follows the one that was
          if (p.tlmin != null && p.tlmax == null) P.tlmax = P.tlmin;
          else P.tlmin = P.tlmax;
          sl.tlmax.set(P.tlmax);
          sl.tlmin.set(P.tlmin);
        }
        loop.redraw();
      }
      return { state, set: (p) => apply(p) };
    },
  });

  /* =====================================================================
   * metastability — sampling a changing input, and the two-flip-flop synchronizer
   * ===================================================================== */
  EL.sim('metastability', {
    title: 'Metastability and the synchronizer',
    kind: 'animation',
    category: 'digital',
    subcategory: 'sequential',
    description: 'Let a data input change closer and closer to the clock edge and watch the flip-flop output hang at an undefined level before it falls to 0 or 1. Then add a second flip-flop and see the failure rate collapse.',
    howto:
      '* **One flip-flop:** set when D rises relative to the clock edge; letting go of the slider takes one sample. Outside the setup/hold window Q switches cleanly after $t_{cq}$. Inside it, Q starts near the halfway point and needs extra time to “fall off the hill” — the closer to the balance point, the longer.\n' +
      '* *Sample* repeatedly (or *Auto*) to build up a persistence display of many runs, with a little jitter, as an oscilloscope would.\n' +
      '* **Synchronizer:** an asynchronous input feeds two flip-flops in series. The traces are slowed down and the metastable time is exaggerated so that you can see events; the bar chart uses realistic numbers to compute the mean time between failures.',
    defaults: { view: 'one' },
    create(root, params, ctx) {
      let view = params.view === 'sync' ? 'sync' : 'one';
      // ---- one-flip-flop model (ns) ----
      const TSU = 0.35, THO = 0.15, D0 = -0.1, HW = 0.25, TAU = 0.4, TCQ = 0.6;
      let delta = -0.15;
      let traces = []; // {pts:[[t,v]], born, final, tr}
      let cur = null; // the trace being drawn
      let autoS = false, autoAcc = 0;
      // ---- synchronizer (realistic numbers for MTBF) ----
      let fclk = 100e6, fdata = 1e6, tau = 0.25e-9, tw = 0.1e-9, tlog = 7e-9;
      const TSUs = 0.5e-9, TCQs = 0.5e-9;
      // ---- synchronizer animation (in clock periods, exaggerated) ----
      let st = null;
      const say = K.narrator(ctx);

      /* ---------- one flip-flop ---------- */
      function makeTrace(d) {
        // u: position inside the window, −1 … +1 around the balance point D0 (the window is ±HW around it)
        const inWin = d > -TSU && d < THO;
        const pts = [];
        let final, tr = 0, v0 = 0;
        if (!inWin) {
          final = d <= -TSU ? 1 : 0;
          for (let tt = 0; tt <= 5; tt += 0.02) {
            const s = 1 / (1 + Math.exp(-(tt - TCQ) / 0.06));
            pts.push([tt, final * s]);
          }
        } else {
          const u = (D0 - d) / HW;
          v0 = 0.5 * Math.sign(u) * Math.pow(Math.abs(u), 3) + (Math.random() - 0.5) * 0.003;
          if (Math.abs(v0) < 1e-5) v0 = v0 < 0 ? -1e-5 : 1e-5;
          final = v0 > 0 ? 1 : 0;
          const ts = TCQ * 0.8;
          tr = Math.max(0, TAU * Math.log(0.5 / Math.abs(v0)));
          for (let tt = 0; tt <= 5; tt += 0.02) {
            let v;
            if (tt < ts) {
              const s = 1 / (1 + Math.exp(-(tt - TCQ * 0.45) / 0.05));
              v = (0.5 + v0) * s;
            } else v = 0.5 + v0 * Math.exp((tt - ts) / TAU);
            pts.push([tt, Math.max(0, Math.min(1, v))]);
          }
        }
        return { pts, final, tr, d, inWin, born: performance.now() };
      }
      function sample(jitter) {
        const d = delta + (jitter ? (Math.random() - 0.5) * 0.06 : 0);
        cur = makeTrace(d);
        cur.prog = EL.settings.get('motion') === 'reduced' ? 5 : 0;
        traces.push(cur);
        if (traces.length > 40) traces.shift();
        if (EL.settings.get('motion') === 'reduced') loop.redraw();
        else if (!loop.running) loop.play();
      }

      /* ---------- synchronizer simulation ---------- */
      function resetSync() {
        st = { t: 0, din: 0, nextChange: 1.3 + Math.random() * 1.5, edges: 0, inWin: 0, fail1: 0, fail2: 0, ev: [], hist: { din: K.hist(0), q1: K.hist(0), q2: K.hist(0) }, q1: 0, q2: 0, metaUntil: -1, metaFinal: 0 };
      }
      resetSync();
      const WIN = 0.15, TAUV = 0.2, DEAD1 = 0.55; // exaggerated: window (periods), τ (periods), part of the period the logic after a single FF needs
      function syncStep(target) {
        const S = st;
        for (let guard = 0; guard < 400; guard++) {
          const nextEdge = Math.floor(S.t) + 1;
          const tn = Math.min(nextEdge, S.nextChange, S.metaUntil > S.t ? S.metaUntil : Infinity);
          if (tn > target) break;
          S.t = tn;
          if (tn === S.metaUntil) {
            S.q1 = S.metaFinal;
            K.push(S.hist.q1, S.t, S.q1, 60);
            S.metaUntil = -1;
            continue;
          }
          if (tn === S.nextChange) {
            S.din ^= 1;
            K.push(S.hist.din, S.t, S.din, 60);
            S.nextChange = S.t + 0.4 + Math.random() * 2;
            continue;
          }
          // clock edge: FF2 samples FF1, FF1 samples din
          S.edges++;
          const q1Meta = S.metaUntil > S.t;
          if (q1Meta) {
            // FF1 still undecided at the next edge: FF2 samples a bad level (the 2-flip-flop synchronizer fails)
            S.fail2++;
            S.ev.push({ t: S.t, kind: 'fail2' });
            S.q1 = S.metaFinal;
            K.push(S.hist.q1, S.t, S.q1, 60);
            S.metaUntil = -1;
          }
          S.q2 = S.q1;
          K.push(S.hist.q2, S.t + 0.12, S.q2, 60);
          // did din change inside the window around this edge?
          const lastCh = K.lastChange(S.hist.din);
          const close = Math.abs(S.t - lastCh) < WIN || Math.abs(S.nextChange - S.t) < WIN;
          if (close) {
            S.inWin++;
            const tr = -TAUV * Math.log(Math.max(1e-6, Math.random())) * 0.9 + 0.05;
            S.metaUntil = S.t + 0.12 + tr;
            S.metaFinal = Math.random() < 0.5 ? 0 : 1;
            // Q1 hangs near ½ V_DD from t + t_cq until metaUntil (drawn as an overlay; the history keeps the old level)
            const f1 = tr + 0.12 > 1 - DEAD1;
            if (f1) S.fail1++;
            S.ev.push({ t: S.t, kind: f1 ? 'fail1' : 'meta', until: S.metaUntil });
          } else {
            S.q1 = S.din;
            K.push(S.hist.q1, S.t + 0.12, S.q1, 60);
          }
          if (S.ev.length > 60) S.ev.shift();
        }
        S.t = target;
      }
      function mtbf(stages) {
        const T = 1 / fclk;
        const tr = stages === 1 ? T - tlog - TSUs : (stages - 1) * (T - TSUs - TCQs);
        if (tr <= 0) return 0;
        return Math.exp(tr / tau) / (tw * fclk * fdata);
      }

      /* ---------- canvas ---------- */
      const narrow = (w) => w < 700;
      const heightFor = (w) => (view === 'one' ? (narrow(w) ? 610 : 360) : narrow(w) ? 640 : 440);
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      const loop = ctx.loop((dt) => {
        if (view === 'one') {
          if (cur && cur.prog < 5) cur.prog = Math.min(5, cur.prog + dt * 3.2);
          if (autoS) {
            autoAcc += dt;
            if (autoAcc > 0.55) {
              autoAcc = 0;
              sample(true);
            }
          }
        } else syncStep(st.t + dt * 2);
        draw();
      });

      function draw() {
        const t = ctx.theme();
        c.clear();
        if (view === 'one') drawOne(t);
        else drawSync(t);
      }

      function panel(x, y, w, h, title) {
        const t = ctx.theme();
        K.panel(g, x, y, w, h, { r: 8, fill: K.rgba(t.panel, t.dark ? 0.55 : 0.6) });
        if (title) D.label(g, title, x + 10, y + 13, { size: 11.5, bold: true, color: t.muted });
      }

      function drawOne(t) {
        const nar = narrow(c.W);
        const W = c.W;
        let pA, pB, pC;
        if (nar) {
          pA = { x: 6, y: 4, w: W - 12, h: 170 };
          pB = { x: 6, y: 182, w: W - 12, h: 250 };
          pC = { x: 6, y: 440, w: W - 12, h: c.H - 446 };
        } else {
          pA = { x: 6, y: 4, w: W * 0.3 - 8, h: c.H - 8 };
          pB = { x: W * 0.3 + 2, y: 4, w: W * 0.46 - 8, h: c.H - 8 };
          pC = { x: W * 0.76 + 2, y: 4, w: W * 0.24 - 8, h: c.H - 8 };
        }
        const last = traces[traces.length - 1] || null;
        /* panel A: D and CLK around the edge */
        panel(pA.x, pA.y, pA.w, pA.h, 'D rises Δ before/after the clock edge');
        {
          const x0 = pA.x + 34, x1 = pA.x + pA.w - 12;
          const T0 = -1.3, T1 = 1.3;
          const X = (v) => x0 + ((v - T0) / (T1 - T0)) * (x1 - x0);
          const rowH = Math.min(50, pA.h * 0.2);
          const yC = pA.y + pA.h * 0.34, yD = pA.y + pA.h * 0.6;
          const inWin = delta > -TSU && delta < THO;
          g.fillStyle = inWin ? K.rgba(t.bad, 0.22) : K.rgba(t.warn, 0.16);
          g.fillRect(X(-TSU), yC - rowH / 2, X(THO) - X(-TSU), yD + rowH / 2 - (yC - rowH / 2));
          D.label(g, 'setup | hold', (X(-TSU) + X(THO)) / 2, yC - rowH / 2 - 8, { align: 'center', size: 10, bold: true, color: inWin ? t.bad : t.warn });
          // clock
          g.strokeStyle = t.muted;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(X(T0), yC + rowH * 0.35);
          g.lineTo(X(0), yC + rowH * 0.35);
          g.lineTo(X(0), yC - rowH * 0.35);
          g.lineTo(X(T1), yC - rowH * 0.35);
          g.stroke();
          D.label(g, 'CLK', pA.x + 8, yC, { size: 11, bold: true, color: t.muted });
          // data
          g.strokeStyle = t.digital;
          g.beginPath();
          g.moveTo(X(T0), yD + rowH * 0.35);
          g.lineTo(X(delta), yD + rowH * 0.35);
          g.lineTo(X(delta), yD - rowH * 0.35);
          g.lineTo(X(T1), yD - rowH * 0.35);
          g.stroke();
          D.label(g, 'D', pA.x + 8, yD, { size: 11, bold: true, color: t.digital });
          R.bracket(g, X(delta), X(0), yD + rowH / 2 + 8, 'Δ = ' + ns3(delta), { color: t.ink, size: 10, above: false });
          if (Math.abs(X(delta) - X(0)) < 2) D.label(g, 'Δ = 0', X(0), yD + rowH / 2 + 17, { align: 'center', size: 10, bold: true, color: t.ink });
          D.label(g, '−1 ns', X(-1), pA.y + pA.h - 12, { align: 'center', size: 9.5, color: t.muted });
          D.label(g, 'edge', X(0), pA.y + pA.h - 12, { align: 'center', size: 9.5, color: t.muted });
          D.label(g, '+1 ns', X(1), pA.y + pA.h - 12, { align: 'center', size: 9.5, color: t.muted });
        }
        /* panel B: Q after the edge, persistence */
        panel(pB.x, pB.y, pB.w, pB.h, 'Q after the clock edge (many runs)');
        let ballV = last ? last.pts[0][1] : 0;
        {
          const x0 = pB.x + 44, x1 = pB.x + pB.w - 12, y0 = pB.y + 30, y1 = pB.y + pB.h - 28;
          const X = (v) => x0 + (v / 5) * (x1 - x0), Y = (v) => y1 - v * (y1 - y0);
          g.strokeStyle = t.grid;
          g.lineWidth = 1;
          g.beginPath();
          for (let v = 0; v <= 5; v++) {
            g.moveTo(X(v), y0);
            g.lineTo(X(v), y1);
          }
          g.stroke();
          g.save();
          g.setLineDash([5, 4]);
          g.strokeStyle = t.warn;
          g.beginPath();
          g.moveTo(x0, Y(0.5));
          g.lineTo(x1, Y(0.5));
          g.stroke();
          g.strokeStyle = t.muted;
          g.beginPath();
          g.moveTo(X(TCQ), y0);
          g.lineTo(X(TCQ), y1);
          g.stroke();
          g.restore();
          D.label(g, 'V_{DD}', x0 - 6, Y(1), { align: 'right', size: 10, color: t.muted });
          D.label(g, '½', x0 - 6, Y(0.5), { align: 'right', size: 10, color: t.warn });
          D.label(g, '0', x0 - 6, Y(0), { align: 'right', size: 10, color: t.muted });
          D.label(g, 't_{cq}', X(TCQ) + 4, y0 + 8, { size: 10, color: t.muted });
          for (let v = 1; v <= 5; v++) D.label(g, v + ' ns', X(v), y1 + 12, { align: 'center', size: 9.5, color: t.muted });
          const now = performance.now();
          traces.forEach((tr) => {
            const isCur = tr === cur;
            const upto = isCur ? cur.prog : 5;
            const age = (now - tr.born) / 1000;
            const alpha = isCur ? 1 : Math.max(0.14, 0.55 - age * 0.02);
            g.save();
            g.globalAlpha = alpha;
            g.strokeStyle = tr.inWin ? (tr.final ? t.good : t.analog) : t.digital;
            g.lineWidth = isCur ? 2.4 : 1.3;
            g.beginPath();
            let first = true;
            for (const [tt, v] of tr.pts) {
              if (tt > upto) break;
              if (first) { g.moveTo(X(tt), Y(v)); first = false; } else g.lineTo(X(tt), Y(v));
              if (isCur) ballV = v;
            }
            g.stroke();
            g.restore();
          });
          if (!traces.length) D.label(g, 'press Sample', (x0 + x1) / 2, Y(0.5) - 14, { align: 'center', size: 12, color: t.muted });
        }
        /* panel C: the ball on the hill */
        panel(pC.x, pC.y, pC.w, pC.h, nar ? 'A ball on a hill: the latch’s two stable states' : 'Analogy: a ball on a hill');
        {
          const x0 = pC.x + 16, x1 = pC.x + pC.w - 16;
          const base = pC.y + pC.h * (nar ? 0.78 : 0.62), amp = Math.min(70, pC.h * 0.32);
          const hill = (u) => base - amp * (0.5 - 0.5 * Math.cos(2 * Math.PI * u)); // valleys at u = 0 and 1
          g.strokeStyle = t.ink;
          g.lineWidth = 2;
          g.beginPath();
          for (let u = -0.08; u <= 1.08; u += 0.01) {
            const xx = x0 + u * (x1 - x0);
            if (u === -0.08) g.moveTo(xx, hill(u));
            else g.lineTo(xx, hill(u));
          }
          g.stroke();
          const u = Math.max(0, Math.min(1, ballV));
          const bx = x0 + u * (x1 - x0), by = hill(u) - 10;
          g.save();
          g.fillStyle = t.accent;
          g.shadowColor = t.accent;
          g.shadowBlur = 10;
          g.beginPath();
          g.arc(bx, by, 9, 0, Math.PI * 2);
          g.fill();
          g.restore();
          D.label(g, '0', x0 + 4, base + 14, { align: 'center', size: 12, bold: true, color: t.muted });
          D.label(g, '1', x1 - 4, base + 14, { align: 'center', size: 12, bold: true, color: t.muted });
          D.label(g, 'metastable', (x0 + x1) / 2, base - amp - 14, { align: 'center', size: 10.5, bold: true, color: t.warn });
          if (!nar) {
            const tx = pC.x + 10;
            ['A sample right at the balance', 'point leaves the ball on the', 'top; noise decides which way', 'it rolls, and when.'].forEach((ln, i) => D.label(g, ln, tx, pC.y + pC.h - 70 + i * 15, { size: 10.5, color: t.muted }));
          }
        }
        // readouts + narration
        const inWin = delta > -TSU && delta < THO;
        ro1.set(ns3(delta));
        ro2.set(inWin ? 'inside' : 'outside');
        ro3.set(last ? (last.inWin ? ns(TCQ + last.tr) + ' (normal ' + ns(TCQ) + ')' : ns(TCQ)) : '—');
        let md;
        if (!inWin) md = delta <= -TSU ? 'D changed **before** the setup window: the flip-flop captures the new value (1) cleanly, ' + ns(TCQ) + ' after the edge. Move Δ towards 0 to approach the window.' : 'D changed **after** the hold window: the flip-flop still captures the old value (0) cleanly. The new value will be taken at the next edge.';
        else md = 'Δ is **inside the setup/hold window**. The latch inside the flip-flop starts close to its balance point (here at Δ = ' + ns(D0) + ') and needs extra time to resolve: the closer you get, the longer Q hangs near ½ $V_{DD}$. Which way it falls (green = 1, orange = 0) and when are unpredictable — that is **metastability**.';
        say(md);
        ctx.emit(state());
      }

      function drawSync(t) {
        const nar = narrow(c.W);
        const W = c.W;
        const S = st;
        // schematic strip
        const sy = 8, sh = 86;
        const boxW = nar ? 56 : 70, boxH = 56;
        const xIn = nar ? 10 : 24;
        const xF1 = nar ? 92 : 170, xF2 = nar ? 182 : 320, xL = nar ? 270 : 470;
        const yD = sy + 14 + boxH * 0.3;
        const q1meta = S.metaUntil > S.t;
        K.wire(g, [[xIn, yD], [xF1, yD]], S.din, { width: 2.4 });
        D.label(g, nar ? 'async in' : 'asynchronous input', xIn, yD - 12, { size: 10.5, bold: true, color: t.analog });
        R.ffBox(g, xF1, sy + 14, boxW, boxH, { name: 'FF₁', bit: S.q1, meta: q1meta ? 1 : 0, small: true });
        K.wire(g, [[xF1 + boxW, yD], [xF2, yD]], q1meta ? null : S.q1, { width: 2.4, color: q1meta ? t.warn : null });
        R.ffBox(g, xF2, sy + 14, boxW, boxH, { name: 'FF₂', bit: S.q2, small: true });
        K.wire(g, [[xF2 + boxW, yD], [xL, yD]], S.q2, { width: 2.4 });
        const lw = nar ? Math.max(60, W - xL - 8) : 150;
        K.panel(g, xL, sy + 14, lw, boxH, { r: 8, fill: K.rgba(t.good, t.dark ? 0.12 : 0.07), stroke: t.good });
        D.label(g, nar ? 'logic' : 'synchronous logic', xL + lw / 2, sy + 14 + boxH / 2, { align: 'center', size: 11, bold: true, color: t.good });
        const yC = sy + 14 + boxH * 0.78;
        K.wire(g, [[xIn, sy + sh], [xF2 - 14, sy + sh]], null, { color: t.muted, width: 1.8 });
        K.wire(g, [[xF1 - 14, sy + sh], [xF1 - 14, yC], [xF1, yC]], null, { color: t.muted, width: 1.8 });
        K.wire(g, [[xF2 - 14, sy + sh], [xF2 - 14, yC], [xF2, yC]], null, { color: t.muted, width: 1.8 });
        D.dot(g, xF1 - 14, sy + sh, 3, t.muted);
        D.label(g, 'CLK', xIn, sy + sh - 9, { size: 10.5, bold: true, color: t.muted });
        // traces
        const tr = { x: 6, y: sy + sh + 14, w: nar ? W - 12 : W * 0.58 - 10, h: nar ? 190 : c.H - (sy + sh + 14) - 84 };
        const span = nar ? 9 : 14;
        const t1 = S.t + 0.3, t0 = t1 - span;
        const clkH = K.hist(0);
        for (let e = Math.floor(t0) - 1; e <= Math.ceil(t1); e++) {
          K.push(clkH, e, 1);
          K.push(clkH, e + 0.5, 0);
        }
        const rows = [
          { name: 'CLK', H: clkH, color: t.muted },
          { name: 'IN', H: S.hist.din, color: t.analog },
          { name: 'Q₁', H: S.hist.q1, color: t.digital },
          { name: 'Q₂', H: S.hist.q2, color: t.good },
        ];
        const map = K.wave(g, tr, rows, { t0, t1, now: S.t, grid: 1, labelW: 36 });
        // metastable stretches on Q1: cover the drawn level and draw Q1 hanging near the middle
        g.save();
        g.beginPath();
        g.rect(map.x0, tr.y, map.w, tr.h);
        g.clip();
        const rq = tr.y + map.rowH * 2, rq2 = tr.y + map.rowH * 3;
        const top = rq + map.rowH * 0.24, bot = rq + map.rowH * 0.76, mid = (top + bot) / 2;
        S.ev.forEach((e) => {
          if (e.kind === 'fail2') {
            const xx = map.X(e.t), yy = rq2 + map.rowH / 2;
            if (e.t < t0 || e.t > t1) return;
            g.strokeStyle = t.bad;
            g.lineWidth = 2.5;
            g.beginPath();
            g.moveTo(xx - 6, yy - 6);
            g.lineTo(xx + 6, yy + 6);
            g.moveTo(xx + 6, yy - 6);
            g.lineTo(xx - 6, yy + 6);
            g.stroke();
            return;
          }
          const a = e.t + 0.12, b = Math.min(e.until, e.t + 1, S.t);
          if (b <= a || b < t0 || a > t1) return;
          const xa = map.X(a), xb = map.X(b);
          g.fillStyle = t.simBg;
          g.fillRect(xa + 1, rq + 2, xb - xa - 1, map.rowH - 4);
          g.fillStyle = K.rgba(t.panel, t.dark ? 0.55 : 0.6);
          g.fillRect(xa + 1, rq + 2, xb - xa - 1, map.rowH - 4);
          g.fillStyle = K.rgba(e.kind === 'fail1' ? t.bad : t.warn, 0.22);
          g.fillRect(xa, top, xb - xa, bot - top);
          const vOld = K.at(S.hist.q1, a - 1e-6) ? top : bot;
          g.strokeStyle = t.warn;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(xa, vOld);
          g.lineTo(xa, mid);
          for (let x = xa; x <= xb; x += 2) g.lineTo(x, mid + Math.sin((x - xa) * 0.35) * 2);
          if (b < S.t && b >= e.until - 1e-6) g.lineTo(xb, K.at(S.hist.q1, b + 1e-6) ? top : bot);
          g.stroke();
          if (e.kind === 'fail1') {
            const xd = map.X(e.t + 1 - DEAD1);
            if (xd <= xb) {
              g.strokeStyle = t.bad;
              g.lineWidth = 2.5;
              g.beginPath();
              g.moveTo(xd - 6, top - 3);
              g.lineTo(xd + 6, top + 9);
              g.moveTo(xd + 6, top - 3);
              g.lineTo(xd - 6, top + 9);
              g.stroke();
            }
          }
        });
        g.restore();
        // counters
        const lines = [
          ['clock edges', S.edges, t.muted],
          ['input changed inside FF₁’s setup/hold window', S.inWin, t.warn],
          [nar ? '1-FF failures (Q₁ undecided when used)' : 'one flip-flop: Q₁ still undecided when the logic uses it', S.fail1, t.bad],
          [nar ? '2-FF failures (Q₁ undecided at next edge)' : 'two flip-flops: Q₁ still undecided at the next edge', S.fail2, t.bad],
        ];
        const cy0 = tr.y + tr.h + 14;
        lines.forEach(([l, v, col], i) => {
          D.label(g, String(v), tr.x + 34, cy0 + i * 17, { size: 11.5, bold: true, mono: true, align: 'right', color: col });
          D.label(g, l, tr.x + 42, cy0 + i * 17, { size: 10.5, bold: i > 1, color: i > 1 ? col : t.muted });
        });
        // MTBF bars
        const mb = nar ? { x: 6, y: cy0 + 4 * 17 + 4, w: W - 12, h: c.H - (cy0 + 4 * 17 + 4) - 6 } : { x: W * 0.58, y: sy + sh + 14, w: W * 0.42 - 6, h: c.H - sy - sh - 20 };
        panel(mb.x, mb.y, mb.w, mb.h, 'Mean time between failures (real numbers)');
        const lx0 = mb.x + 50, lx1 = mb.x + mb.w - 14;
        const LMIN = -3, LMAX = 30;
        const LX = (lg) => lx0 + ((Math.max(LMIN, Math.min(LMAX, lg)) - LMIN) / (LMAX - LMIN)) * (lx1 - lx0);
        const refs = [[0, '1 s'], [Math.log10(86400), '1 day'], [Math.log10(3.156e7), '1 year'], [Math.log10(4.35e17), 'age of the universe']];
        const bh = 26, gap = 12, by0 = mb.y + 34;
        const yAx = by0 + 3 * (bh + gap) - gap + 6;
        refs.forEach(([lg, lab], i) => {
          const xx = LX(lg);
          g.save();
          g.setLineDash([3, 3]);
          g.strokeStyle = t.muted;
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(xx, by0 - 6);
          g.lineTo(xx, yAx + (i % 2) * 13 + 2);
          g.stroke();
          g.restore();
          D.label(g, lab, xx, yAx + 9 + (i % 2) * 13, { align: 'center', size: 9.5, color: t.muted });
        });
        [1, 2, 3].forEach((n, i) => {
          const m = mtbf(n);
          const lg = m > 0 ? Math.log10(m) : LMIN;
          const yy = by0 + i * (bh + gap);
          g.fillStyle = n === 1 ? t.bad : n === 2 ? t.good : t.accent;
          g.globalAlpha = 0.85;
          g.fillRect(lx0, yy, Math.max(2, LX(lg) - lx0), bh);
          g.globalAlpha = 1;
          D.label(g, n + ' FF', mb.x + 10, yy + bh / 2, { size: 11, bold: true, color: t.ink });
          const txt = m > 0 ? R.human(m) : 'fails every cycle';
          const inside = LX(lg) - lx0 > 130;
          D.label(g, txt + (lg > LMAX ? ' →' : ''), inside ? LX(lg) - 6 : LX(lg) + 6, yy + bh / 2, { size: 11, bold: true, align: inside ? 'right' : 'left', color: inside ? (t.dark ? '#0b1220' : '#ffffff') : t.ink });
        });
        const fy = yAx + 46;
        if (fy < mb.y + mb.h - 30) {
          D.label(g, 'MTBF = e^(t_{r}/τ) ÷ (T_{w} · f_{clk} · f_{data})', mb.x + 10, fy, { size: 11, color: t.ink });
          D.label(g, 't_{r} = time left for resolving; each extra flip-flop adds ≈ one period', mb.x + 10, fy + 18, { size: 10, color: t.muted });
        }

        ro1.set(EL.util.fmt(fclk, 'Hz', { digits: 3 }));
        ro2.set(mtbf(1) > 0 ? R.human(mtbf(1)) : 'fails every cycle');
        ro3.set(R.human(mtbf(2)));
        say('An asynchronous input changes whenever it likes, so now and then it changes inside FF₁’s setup/hold window and FF₁ goes **metastable** (orange). Logic that uses Q₁ in the same cycle sometimes sees an undecided value (red ✕ on Q₁). A second flip-flop gives Q₁ almost a **whole extra clock period** to settle, and because the chance of still being undecided falls *exponentially* with that time, the MTBF jumps from ' + (mtbf(1) > 0 ? R.human(mtbf(1)) : 'zero') + ' to ' + R.human(mtbf(2)) + '. The price: the signal arrives one clock later. (In the traces the metastable time is hugely exaggerated so that you can see it.)');
        ctx.emit(state());
      }


      function state() {
        const last = traces[traces.length - 1];
        return {
          view, delta, inWindow: delta > -TSU && delta < THO, resolveTime: last ? r2(TCQ + last.tr) : null,
          fclk, fdata, tau, mtbf1: mtbf(1), mtbf2: mtbf(2), mtbf3: mtbf(3), ratio: mtbf(2) / Math.max(1e-30, mtbf(1)),
        };
      }

      /* ---------- controls ---------- */
      const ro1 = ctx.readout('Δ');
      const ro2 = ctx.readout('Setup/hold window', { color: 'var(--good)' });
      const ro3 = ctx.readout('Clock-to-Q this run');
      ctx.playbar(loop, { reset: () => { traces = []; cur = null; resetSync(); } });
      const segV = ctx.segmented({
        label: 'View',
        options: [['one', 'One flip-flop'], ['sync', 'Two-flip-flop synchronizer']],
        value: view,
        onChange: (v) => { view = v; sync(); c.fit(); loop.redraw(); if (v === 'sync' && !loop.running && EL.settings.get('motion') !== 'reduced') loop.play(); },
      });
      const gOne = ctx.group('Data timing');
      const slD = EL.ui.slider({ label: 'Δ (D change − clock edge)', min: -1.2, max: 1.2, step: 0.005, value: delta, fmt: (v) => ns3(v), onInput: (v) => { delta = v; loop.redraw(); } });
      gOne.appendChild(slD);
      // releasing the slider takes one sample, so that the traces and the clock-to-Q readout belong to the Δ shown
      slD.input.addEventListener('change', () => sample(false));
      K.button(gOne, 'Sample', () => sample(false));
      const autoT = K.toggle(gOne, { label: 'Auto-sample with jitter', value: autoS, onChange: (v) => { autoS = v; if (v) loop.play(); } });
      K.button(gOne, 'Clear traces', () => { traces = []; cur = null; loop.redraw(); });
      const gSync = ctx.group('Synchronizer numbers');
      const slF = EL.ui.select({
        label: 'Clock frequency $f_{clk}$',
        options: [['50', '50 MHz'], ['100', '100 MHz'], ['200', '200 MHz'], ['300', '300 MHz'], ['400', '400 MHz']],
        value: '100',
        onChange: (v) => { fclk = Number(v) * 1e6; loop.redraw(); },
      });
      const slFd = EL.ui.select({
        label: 'Input changes per second $f_{data}$',
        options: [['10000', '10 kHz'], ['100000', '100 kHz'], ['1000000', '1 MHz'], ['10000000', '10 MHz']],
        value: '1000000',
        onChange: (v) => { fdata = Number(v); loop.redraw(); },
      });
      const slTau = EL.ui.slider({ label: 'Resolution time constant τ', min: 0.05, max: 0.5, step: 0.01, value: tau * 1e9, fmt: (v) => EL.util.sig(v * 1000, 3) + ' ps', onInput: (v) => { tau = v * 1e-9; loop.redraw(); } });
      [slF, slFd, slTau].forEach((el) => gSync.appendChild(el));
      function sync() {
        K.show(gOne, view === 'one');
        K.show(gSync, view === 'sync');
        ro1.querySelector('span').textContent = view === 'one' ? 'Δ' : 'Clock';
        ro2.querySelector('span').textContent = view === 'one' ? 'Setup/hold window' : 'MTBF, 1 flip-flop';
        ro3.querySelector('span').textContent = view === 'one' ? 'Clock-to-Q this run' : 'MTBF, 2 flip-flops';
      }
      sync();
      void slD; void autoT;
      // a first trace so that the first frame shows something
      cur = makeTrace(delta);
      cur.prog = 5;
      traces.push(cur);
      return {
        state,
        set(p) {
          if ((p.view === 'one' || p.view === 'sync') && p.view !== view) { view = p.view; segV.set(view); sync(); c.fit(); }
          if (p.delta != null) { delta = p.delta; slD.set(delta); }
          if (p.fclk) { fclk = p.fclk; slF.input.value = String(Math.round(fclk / 1e6)); }
          if (p.fdata) { fdata = p.fdata; slFd.input.value = String(Math.round(fdata)); }
          if (p.tau) { tau = p.tau; slTau.set(tau * 1e9); }
          if (p.sample) sample(false);
          loop.redraw();
        },
      };
    },
  });
})();
