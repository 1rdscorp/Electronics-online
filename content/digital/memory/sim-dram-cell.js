/* Sim: dram-cell-inside (animation, lab bench) — the one-transistor, one-capacitor DRAM cell.
 * Left: one cell at transistor level with two "charge gauges" whose widths are proportional to the
 * cell capacitance C_s and the bit-line capacitance C_BL. A read shares the cell's charge with the
 * bit line (a tiny ΔV), the sense amplifier decides and drives the bit line to a full level, and the
 * still-open transistor restores the cell. Right: a row of eight cells written with a word; their
 * charge leaks away over milliseconds. Refresh reads and restores the row every interval — if a cell
 * has already fallen below the sensing threshold, refresh writes back a 0 and the error is permanent.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const M = EL.memKit;

  const VDD = 1.2;
  const VOFF = 0.015; // sense-amplifier offset: |ΔV| must exceed this to be read reliably
  const TAU = [430, 300, 520, 240, 380, 640, 270, 350]; // leakage time constants of the 8 cells (ms)
  const PATTERN = [1, 0, 1, 1, 0, 1, 0, 1]; // B5h, cell 0 = MSB
  const MS_PER_S = 60; // simulated milliseconds per second of animation at 1×
  const ZR = { pre: 0.5, wl: 0.5, sense: 1.6, wlOff: 2.8, pre2: 3.1, end: 3.6 };
  const INTERVALS = [16, 32, 64, 128, 256, 512];

  EL.sim('dram-cell-inside', {
    title: 'Inside a DRAM cell: charge sharing, leakage and refresh',
    kind: 'animation',
    category: 'digital',
    subcategory: 'memory',
    description: 'A one-transistor, one-capacitor cell: read it by sharing its tiny charge with a big bit line, watch the sense amplifier restore it, then let a whole row of cells leak — with refresh on, and with refresh off until the bits turn into errors.',
    howto:
      '* **Read selected cell** plays one read in slow motion (the real thing takes tens of nanoseconds): the bit line is precharged to $V_{DD}/2$, the word line opens the transistor, the cell and the bit line share their charge, the **sense amplifier** amplifies the small difference ΔV, and the cell is **restored** through the open transistor.\n' +
      '* The two gauges have widths proportional to $C_s$ and $C_{BL}$: charge = area. Change the sliders and compare ΔV with $\\Delta V = (V_{cell} - V_{DD}/2)\\,\\dfrac{C_s}{C_s + C_{BL}}$.\n' +
      '* On the right, a row of eight cells holds the word 1011 0101. Their charge leaks away (each cell at its own rate). The dashed **threshold** is the lowest voltage that still reads as 1.\n' +
      '* With **refresh** on, the whole row is read and restored every interval. Turn it off, or make the interval too long, and watch the weak cells drop below the threshold: errors. **Write the word again** starts over. Click a cell to select it for the slow-motion read.',
    defaults: { Cs: 30, Cbl: 270, refreshOn: true, interval: 64, selected: 0 },
    create(root, params, ctx) {
      let Cs = Number(params.Cs) || 30;
      let Cbl = Number(params.Cbl) || 270;
      let refreshOn = params.refreshOn !== false;
      let interval = INTERVALS.includes(Number(params.interval)) ? Number(params.interval) : 64;
      let sel = Math.max(0, Math.min(7, Number(params.selected) || 0));
      let pattern = PATTERN.slice();
      let V = pattern.map((b) => (b ? VDD : 0));
      let tms = 0; // ms since the last write
      let sinceRefresh = 0;
      let refreshes = 0;
      let refreshMarks = [];
      let hist = [];
      let firstErrorT = null;
      let firstErrorCell = null;
      let maxErrors = 0;
      let zoom = null; // slow-motion read: {t, vc0, vsh, d, cell}
      let zv = { bl: VDD / 2, cell: V[sel], wl: 0, sa: 0 };
      let lastRead = null; // {cell, dV, value, vc0}
      let flowPh = 0;
      let hits = [];
      const say = K.narrator(ctx);

      const ratio = () => Cs / (Cs + Cbl);
      const vth = () => VDD / 2 + VOFF / ratio();
      const reads = (v) => (v > vth() ? 1 : 0);
      const errors = () => V.reduce((a, v, i) => a + (reads(v) !== pattern[i] ? 1 : 0), 0);
      const retention = (i) => (pattern[i] && vth() < VDD ? TAU[i] * Math.log(VDD / vth()) : Infinity);
      const weakest = () => {
        let best = null;
        for (let i = 0; i < 8; i++) if (pattern[i] && (best == null || TAU[i] < TAU[best])) best = i;
        return best;
      };
      const dVof = (vc) => (vc - VDD / 2) * ratio();
      // with a very small C_s on a very large C_BL even a full cell gives less than the amplifier's offset
      const tooWeak = () => vth() >= VDD;
      const vthShown = () => Math.min(vth(), VDD); // never draw the threshold line outside the panels

      function write() {
        V = pattern.map((b) => (b ? VDD : 0));
        tms = 0;
        sinceRefresh = 0;
        refreshMarks = [];
        hist = [[0, V.slice()]];
        firstErrorT = null;
        firstErrorCell = null;
        maxErrors = 0;
        zoom = null;
        zv = { bl: VDD / 2, cell: V[sel], wl: 0, sa: 0 };
      }
      function refreshRow() {
        V = V.map((v) => (reads(v) ? VDD : 0));
        refreshes++;
        refreshMarks.push(tms);
        if (refreshMarks.length > 80) refreshMarks.shift();
      }
      function checkErrors() {
        const e = errors();
        if (e > 0 && firstErrorT == null) {
          firstErrorT = tms;
          for (let i = 0; i < 8; i++) if (reads(V[i]) !== pattern[i]) { firstErrorCell = i; break; }
        }
        maxErrors = Math.max(maxErrors, e);
      }
      // advance the millisecond clock (leakage and refresh)
      function advanceMs(ms) {
        let left = ms;
        while (left > 1e-9) {
          let step = Math.min(left, 0.5);
          if (refreshOn) step = Math.min(step, interval - sinceRefresh);
          step = Math.max(step, 1e-6);
          V = V.map((v, i) => v * Math.exp(-step / TAU[i]));
          tms += step;
          sinceRefresh += step;
          left -= step;
          if (!refreshOn) sinceRefresh = Math.min(sinceRefresh, interval);
          let refreshed = false;
          if (refreshOn && sinceRefresh >= interval - 1e-9) {
            checkErrors(); // a cell that has already fallen below the threshold is an error before the refresh writes it back
            hist.push([tms, V.slice()]);
            refreshRow();
            sinceRefresh = 0;
            refreshed = true;
          }
          checkErrors();
          const last = hist[hist.length - 1];
          if (!last || tms - last[0] >= 2 || refreshed) {
            hist.push([tms, V.slice()]);
            if (hist.length > 3000) hist.splice(0, hist.length - 3000);
          }
        }
      }

      /* ---------------------------------------------------------------- slow-motion read */
      function startRead() {
        const vc0 = V[sel];
        const dv = dVof(vc0);
        zoom = { t: 0, vc0, vsh: VDD / 2 + dv, dv, d: dv > VOFF ? 1 : 0, cell: sel };
        zv = { bl: VDD / 2, cell: vc0, wl: 0, sa: 0 };
        if (!loop.running) {
          if (EL.settings.get('motion') === 'reduced') {
            finishRead();
            loop.redraw();
          } else loop.play();
        }
      }
      function stepRead(dt) {
        const z = zoom;
        z.t += dt;
        const tt = z.t;
        const ex = (tau) => 1 - Math.exp(-dt / tau);
        zv.wl = tt >= ZR.wl && tt < ZR.wlOff ? Math.min(1, zv.wl + dt / 0.1) : Math.max(0, zv.wl - dt / 0.1);
        if (tt < ZR.wl) {
          zv.bl = VDD / 2;
        } else if (tt < ZR.sense) {
          // charge sharing: both move toward the shared voltage; the cell moves much further
          zv.bl += (z.vsh - zv.bl) * ex(0.18);
          zv.cell += (z.vsh - zv.cell) * ex(0.18);
        } else if (tt < ZR.wlOff) {
          zv.sa = 1;
          zv.bl += ((z.d ? VDD : 0) - zv.bl) * ex(0.12);
          zv.cell += (zv.bl - zv.cell) * ex(0.16);
        } else if (tt < ZR.pre2) {
          zv.sa = 1;
        } else {
          zv.sa = 0;
          zv.bl += (VDD / 2 - zv.bl) * ex(0.1);
        }
        if (tt >= ZR.end) finishRead();
      }
      function finishRead() {
        const z = zoom;
        if (!z) return;
        V[z.cell] = z.d ? VDD : 0;
        lastRead = { cell: z.cell, dV: z.dv, value: z.d, vc0: z.vc0 };
        zv = { bl: VDD / 2, cell: V[z.cell], wl: 0, sa: 0 };
        zoom = null;
        checkErrors();
        ctx.emit(state());
      }

      /* ---------------------------------------------------------------- layout */
      const wideFor = (W) => W >= 760;
      const ZW = 380, ZH = 350;
      const heightFor = (W) => {
        if (wideFor(W)) return Math.max(430, Math.round(ZH * Math.min(1.3, (W * 0.46) / ZW)) + 12);
        return Math.round(ZH * Math.min(1.2, (W - 8) / ZW)) + 330;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      function draw() {
        const t = ctx.theme();
        c.clear();
        hits = [];
        const W = c.W, H = c.H;
        const wide = wideFor(W);
        const zr = wide ? { x: 0, y: 0, w: W * 0.46, h: H } : { x: 0, y: 0, w: W, h: H - 330 };
        drawZoom(zr);
        const rr = wide ? { x: W * 0.46 + 8, y: 8, w: W * 0.54 - 14, h: 150 } : { x: 6, y: H - 326, w: W - 12, h: 128 };
        drawRow(rr);
        const pr = wide ? { x: rr.x, y: rr.y + rr.h + 10, w: rr.w, h: H - rr.h - 30 } : { x: 6, y: H - 190, w: W - 12, h: 184 };
        drawPlot(pr);
      }

      function drawZoom(r) {
        const t = ctx.theme();
        const F = K.fit(r.w, r.h, ZW, ZH, { max: 1.3, top: r.y + 4 });
        const s = F.s;
        const P = (x, y) => [r.x + F.X(x), F.Y(y)];
        const fs = (v) => Math.max(9.5, v * Math.min(1.1, s));
        const lw = (v) => v * Math.min(1.15, Math.max(0.8, s));
        const vc = (v) => M.vcol(v, VDD);
        const cellV = zoom ? zv.cell : V[sel];
        const blV = zoom ? zv.bl : VDD / 2;
        const wl = zoom ? zv.wl : 0;
        const pre = !zoom || zoom.t < ZR.wl || zoom.t >= ZR.pre2;
        const xBL = 74, yWL = 76, yAcc = 140, xN = 196, yCb = 232, yGnd = 250, ySA = 300;
        D.label(g, 'cell ' + sel + ' (stores ' + pattern[sel] + ')', r.x + F.X(12), F.Y(12), { size: fs(11.5), bold: true, color: t.muted });
        // precharge rail and equalizer transistor
        D.wire(g, [P(40, 24), P(116, 24)], { color: t.accent, width: lw(2), v: VDD / 2 });
        D.label(g, 'V_{DD}/2', r.x + F.X(122), F.Y(24), { size: fs(10.5), bold: true, color: t.accent });
        const eq = M.mos(g, { x: r.x + F.X(xBL), y: F.Y(46), orient: 'v', len: 44 * s, type: 'n', on: pre ? 1 : 0, gateSide: 'left', lead: 8, name: 'EQ', nameSide: 1, size: fs(10) });
        void eq;
        // bit line
        D.wire(g, [P(xBL, 68), P(xBL, ySA)], { color: vc(blV), width: lw(3.4) });
        D.label(g, 'BL', r.x + F.X(xBL - 8), F.Y(112), { align: 'right', size: fs(12.5), bold: true, color: t.digital });
        D.label(g, blV.toFixed(3) + ' V', r.x + F.X(xBL - 8), F.Y(128), { align: 'right', size: fs(10), mono: true, color: t.muted });
        // word line
        g.save();
        if (wl > 0.5) {
          g.shadowColor = t.high;
          g.shadowBlur = 10;
        }
        D.wire(g, [P(40, yWL), P(248, yWL)], { color: M.mix(t.low, t.high, wl), width: lw(3) });
        g.restore();
        D.label(g, 'WL', r.x + F.X(36), F.Y(yWL), { align: 'right', size: fs(12), bold: true, color: wl > 0.5 ? t.high : t.ink });
        // access transistor
        const a = M.mos(g, { x: r.x + F.X(136), y: F.Y(yAcc), orient: 'h', len: 64 * s, type: 'n', on: wl, gateSide: 'top', lead: (yAcc - yWL) * s - 15, name: 'access', nameSide: 1, size: fs(10) });
        D.dot(g, a.gate[0], a.gate[1], 3.2, M.mix(t.low, t.high, wl));
        D.wire(g, [P(xBL, yAcc), a.a], { color: vc(blV), width: lw(2.6) });
        D.dot(g, r.x + F.X(xBL), F.Y(yAcc), 3.4, vc(blV));
        D.wire(g, [a.b, P(xN, yAcc), P(xN, 180)], { color: vc(cellV), width: lw(2.6) });
        // storage capacitor to the plate
        D.capacitor(g, r.x + F.X(xN), F.Y(180), r.x + F.X(xN), F.Y(yCb), { plate: 13 * Math.min(1.1, s), gap: 8 * s, charge: cellV / VDD, v: cellV });
        D.wire(g, [P(xN, yCb), P(xN, yGnd)], { width: lw(2.2) });
        D.ground(g, r.x + F.X(xN), F.Y(yGnd + 8));
        D.label(g, 'C_{s}', r.x + F.X(xN + 20), F.Y(196), { size: fs(12.5), bold: true });
        D.label(g, Cs + ' fF', r.x + F.X(xN + 20), F.Y(212), { size: fs(10), mono: true, color: t.muted });
        D.label(g, cellV.toFixed(3) + ' V', r.x + F.X(xN + 8), F.Y(yAcc - 12), { size: fs(10), mono: true, bold: true, color: cellV > VDD / 2 ? t.high : t.muted });
        // bit-line capacitance
        D.wire(g, [P(xBL, 214), P(34, 214), P(34, 226)], { width: lw(1.8), dash: [4, 3] });
        D.capacitor(g, r.x + F.X(34), F.Y(226), r.x + F.X(34), F.Y(262), { plate: 10 * Math.min(1.1, s), gap: 7 * s, v: blV });
        D.ground(g, r.x + F.X(34), F.Y(270));
        D.label(g, 'C_{BL}', r.x + F.X(48), F.Y(240), { size: fs(11.5), bold: true });
        D.label(g, Cbl + ' fF', r.x + F.X(12), F.Y(202), { size: fs(10), mono: true, color: t.muted }); // above the dashed lead, clear of the bit line
        // flow during charge sharing / restore
        if (zoom && zv.wl > 0.5) {
          const diff = zv.cell - zv.bl;
          if (Math.abs(diff) > 0.01) {
            const path = [P(xN, 176), P(xN, yAcc), P(xBL, yAcc)];
            g.save();
            g.globalAlpha = Math.min(1, 0.3 + Math.abs(diff) * 2);
            D.flow(g, diff > 0 ? path : path.slice().reverse(), flowPh, { spacing: 14, r: 2.8 });
            g.restore();
          }
        }
        // sense amplifier with a reference at VDD/2
        const sa = zoom ? zv.sa : 0;
        g.save();
        D.roundRect(g, r.x + F.X(48), F.Y(ySA), 150 * s, 30 * s, 7 * s);
        g.fillStyle = sa ? K.rgba(t.glow, 0.35) : t.panel;
        g.fill();
        g.strokeStyle = sa ? t.accent : t.ink;
        g.lineWidth = 1.6;
        g.stroke();
        g.restore();
        D.wire(g, [P(168, 284), P(168, ySA)], { color: t.accent, width: lw(1.8), v: VDD / 2 });
        D.label(g, 'ref V_{DD}/2', r.x + F.X(172), F.Y(280), { size: fs(9.5), color: t.accent });
        const saTxt = sa ? 'sense amp → ' + (zoom ? zoom.d : '') : 'sense amp';
        D.label(g, saTxt, r.x + F.X(123), F.Y(ySA + 15), { align: 'center', size: fs(11), bold: true, color: sa ? t.accent : t.muted });
        // charge gauges: widths ∝ capacitance
        const gx = 262, gy0 = 128, gy1 = 300, gw = 104;
        const wC = Math.max(10, gw * ratio()), wB = gw - wC + 6;
        const gauge = (x, w, v, label, col) => {
          const X1 = r.x + F.X(x), Y0 = F.Y(gy0), Y1 = F.Y(gy1);
          const ww = w * s;
          K.panel(g, X1, Y0, ww, Y1 - Y0, { r: 3, fill: K.rgba(t.panel, 0.8), stroke: t.line });
          const hh = (Y1 - Y0) * Math.max(0, Math.min(1, v / VDD));
          g.save();
          g.fillStyle = K.rgba(col, t.dark ? 0.55 : 0.45);
          g.fillRect(X1 + 1, Y1 - hh, ww - 2, hh);
          g.restore();
          D.label(g, label, X1 + ww / 2, F.Y(gy1 + 13), { align: 'center', size: fs(10), bold: true, color: t.muted });
        };
        gauge(gx, wC, cellV, 'cell', t.high);
        gauge(gx + wC + 8, wB, blV, 'bit line', t.digital);
        const yHalf = F.Y(gy1 - (gy1 - gy0) * 0.5);
        g.save();
        g.strokeStyle = t.muted;
        g.setLineDash([3, 3]);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(r.x + F.X(gx - 4), yHalf);
        g.lineTo(r.x + F.X(gx + gw + 18), yHalf);
        g.stroke();
        g.restore();
        D.label(g, 'charge = area', r.x + F.X(gx + (gw + 14) / 2), F.Y(gy0 - 12), { align: 'center', size: fs(10), bold: true, color: t.muted });
        // ΔV tag during sharing
        if (zoom && zoom.t >= ZR.wl) {
          const dvmV = Math.round(zoom.dv * 1000);
          K.tag(g, 'ΔV = ' + (dvmV > 0 ? '+' : '') + dvmV + ' mV', r.x + F.X(270), F.Y(52), Math.abs(zoom.dv) > VOFF ? t.good : t.bad, { size: fs(11) });
        } else if (lastRead) {
          const dvmV = Math.round(lastRead.dV * 1000);
          D.label(g, 'last read: ΔV = ' + (dvmV > 0 ? '+' : '') + dvmV + ' mV → ' + lastRead.value, r.x + F.X(244), F.Y(52), { size: fs(10), bold: true, color: t.muted });
        }
      }

      function drawRow(r) {
        const t = ctx.theme();
        K.panel(g, r.x, r.y, r.w, r.h, { r: 8, fill: K.rgba(t.panel, t.dark ? 0.55 : 0.6) });
        D.label(g, 'one row (word line) — written ' + pattern.join('').replace(/(\d{4})(\d{4})/, '$1 $2'), r.x + 10, r.y + 13, { size: 10.5, bold: true, color: t.muted });
        const n = 8;
        const LW = 52; // room for the row labels on the left
        const cw = Math.min(44, (r.w - LW - 10) / n);
        const x0 = r.x + LW + (r.w - LW - 10 - cw * n) / 2;
        const top = r.y + 44, bot = r.y + r.h - 26;
        const Yv = (v) => bot - (v / VDD) * (bot - top);
        for (let i = 0; i < n; i++) {
          const x = x0 + i * cw + 6;
          const w = cw - 12;
          const v = V[i];
          const rd = reads(v);
          const bad = rd !== pattern[i];
          D.label(g, String(pattern[i]), x + w / 2, top - 14, { align: 'center', size: 11, bold: true, mono: true, color: t.ink });
          K.panel(g, x, top, w, bot - top, { r: 3, fill: t.panel, stroke: i === sel ? t.accent : bad ? t.bad : t.line, lw: i === sel ? 2 : 1 });
          g.save();
          g.fillStyle = K.rgba(bad ? t.bad : t.high, t.dark ? 0.55 : 0.45);
          g.fillRect(x + 1, Yv(v), w - 2, bot - Yv(v));
          g.restore();
          D.label(g, (bad ? '✗ ' : '') + rd, x + w / 2, bot + 11, { align: 'center', size: 10.5, bold: true, mono: true, color: bad ? t.bad : t.good });
          hits.push({ x: x - 4, y: top - 22, w: w + 8, h: bot - top + 40, cell: i });
        }
        // threshold and VDD/2 lines
        g.save();
        g.lineWidth = 1.3;
        g.setLineDash([5, 3]);
        g.strokeStyle = t.warn;
        g.beginPath();
        g.moveTo(x0, Yv(vthShown()));
        g.lineTo(x0 + cw * n, Yv(vthShown()));
        g.stroke();
        g.restore();
        D.label(g, tooWeak() ? 'no 1' : 'reads 1', x0 - 4, Yv(vthShown()) + (tooWeak() ? 8 : 0), { align: 'right', size: 9.5, bold: true, color: t.warn });
        D.label(g, 'written', x0 - 4, top - 14, { align: 'right', size: 9.5, color: t.muted });
        D.label(g, 'reads', x0 - 4, bot + 11, { align: 'right', size: 9.5, color: t.muted });
      }

      function drawPlot(r) {
        const t = ctx.theme();
        K.panel(g, r.x, r.y, r.w, r.h, { r: 8, fill: K.rgba(t.panel, t.dark ? 0.55 : 0.6) });
        const span = 520;
        const t1 = Math.max(span, tms), t0 = t1 - span;
        const x0 = r.x + 40, x1 = r.x + r.w - 10;
        const y0 = r.y + 26, y1 = r.y + r.h - 22;
        const X = (tt) => x0 + ((tt - t0) / span) * (x1 - x0);
        const Y = (v) => y1 - (v / VDD) * (y1 - y0);
        D.label(g, refreshOn ? 'cell voltages — refresh every ' + interval + ' ms' : 'cell voltages — refresh OFF', r.x + 10, r.y + 12, { size: 10.5, bold: true, color: refreshOn ? t.muted : t.bad });
        // grid + axes
        g.save();
        g.strokeStyle = t.grid;
        g.lineWidth = 1;
        g.beginPath();
        for (let k = Math.ceil(t0 / 100) * 100; k <= t1; k += 100) {
          g.moveTo(Math.round(X(k)) + 0.5, y0);
          g.lineTo(Math.round(X(k)) + 0.5, y1);
        }
        g.stroke();
        g.restore();
        for (let k = Math.ceil(t0 / 100) * 100; k <= t1; k += 100) if (X(k) < x1 - 26) D.label(g, String(k), X(k), y1 + 10, { align: 'center', size: 9.5, mono: true, color: t.muted });
        D.label(g, 't (ms)', x1, y1 + 10, { align: 'right', size: 9.5, color: t.muted });
        [[VDD, VDD.toFixed(1) + ' V'], [VDD / 2, '0.6 V'], [0, '0']].forEach(([v, l]) => D.label(g, l, x0 - 4, Y(v), { align: 'right', size: 9.5, mono: true, color: t.muted }));
        // threshold
        g.save();
        g.strokeStyle = t.warn;
        g.lineWidth = 1.3;
        g.setLineDash([5, 3]);
        g.beginPath();
        g.moveTo(x0, Y(vthShown()));
        g.lineTo(x1, Y(vthShown()));
        g.stroke();
        g.strokeStyle = t.muted;
        g.setLineDash([2, 3]);
        g.beginPath();
        g.moveTo(x0, Y(VDD / 2));
        g.lineTo(x1, Y(VDD / 2));
        g.stroke();
        g.restore();
        D.label(g, tooWeak() ? 'threshold above V_{DD}: no 1 can be read' : 'threshold ' + vth().toFixed(2) + ' V', x1 - 4, Y(vthShown()) - 9, { align: 'right', size: 9.5, bold: true, color: t.warn, bg: K.rgba(t.simBg, 0.8) });
        // refresh marks
        refreshMarks.forEach((m) => {
          if (m < t0) return;
          g.strokeStyle = K.rgba(t.accent, 0.6);
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(X(m), y0 - 6);
          g.lineTo(X(m), y0);
          g.stroke();
        });
        // traces
        g.save();
        g.beginPath();
        g.rect(x0, y0 - 2, x1 - x0, y1 - y0 + 4);
        g.clip();
        const wk = weakest();
        for (let i = 0; i < 8; i++) {
          if (!pattern[i]) continue;
          g.strokeStyle = i === sel ? t.accent : i === wk ? K.rgba(t.bad, 0.85) : K.rgba(t.digital, 0.55);
          g.lineWidth = i === sel ? 2.2 : 1.4;
          g.beginPath();
          let started = false;
          hist.forEach(([tt, vs]) => {
            if (tt < t0 - 4) return;
            if (!started) {
              g.moveTo(X(tt), Y(vs[i]));
              started = true;
            } else g.lineTo(X(tt), Y(vs[i]));
          });
          g.stroke();
        }
        g.restore();
        if (firstErrorT != null) D.label(g, 'first error at ' + Math.round(firstErrorT) + ' ms (cell ' + firstErrorCell + ')', x0 + 6, y1 - 10, { size: 10, bold: true, color: t.bad, bg: K.rgba(t.simBg, 0.85) });
      }

      /* ---------------------------------------------------------------- narration */
      function narrate() {
        if (zoom) {
          const tt = zoom.t;
          const mv = Math.round(zoom.dv * 1000);
          if (tt < ZR.wl) return say('**Precharge:** the bit line is held at $V_{DD}/2$ = 0.6 V. The cell holds ' + zoom.vc0.toFixed(2) + ' V.');
          if (tt < ZR.sense) return say('**Charge sharing:** the word line opens the transistor. The cell and the bit line become one node and share their charge. The bit line is ' + Math.round(Cbl / Cs) + ' times bigger, so it moves by only ΔV = ' + (mv > 0 ? '+' : '') + mv + ' mV, while the cell loses almost all its charge — the read is **destructive**.');
          if (tt < ZR.wlOff) return say('**Sense and restore:** the sense amplifier compares the bit line with the $V_{DD}/2$ reference' + (Math.abs(zoom.dv) <= VOFF ? ' — but |ΔV| is below its ' + Math.round(VOFF * 1000) + ' mV offset, so it reads **0**' : ' and reads **' + zoom.d + '**') + '. It drives the bit line to a full level, and the open transistor recharges the cell: the value is written back.');
          return say('**Word line down, precharge:** the cell keeps the restored value; the bit line returns to $V_{DD}/2$ for the next access.');
        }
        const e = errors();
        if (tooWeak()) return say('**The signal is too small to read.** With $C_s$ = ' + Cs + ' fF on a bit line of ' + Cbl + ' fF even a full cell moves the bit line by only ' + (dVof(VDD) * 1000).toFixed(1) + ' mV, less than the ' + Math.round(VOFF * 1000) + ' mV the sense amplifier needs — every stored 1 reads as 0, however often it is refreshed. Make $C_s$ larger or $C_{BL}$ smaller, then press *Write the word again*.');
        if (!refreshOn && e === 0) return say('Refresh is **off**. Every cell that stores 1 is leaking toward 0 V; when it falls below the threshold (' + vth().toFixed(2) + ' V) it will read as 0.');
        if (e > 0) return say('**' + e + (e === 1 ? ' cell reads' : ' cells read') + ' wrong.** ' + (refreshOn ? 'The refresh interval (' + interval + ' ms) is longer than the retention time of the weakest cells, so by the time refresh reads them they have already fallen below the threshold — and refresh then writes back a 0. ' : 'Without refresh the stored 1s have leaked away. ') + 'Press *Write the word again* to start over.');
        return say('Refresh on: every ' + interval + ' ms the row is read and every cell is restored to a full level before it can leak below the threshold. The weakest cell would last about ' + Math.round(retention(weakest())) + ' ms without refresh.');
      }

      /* ---------------------------------------------------------------- controls */
      const roT = ctx.readout('Time since write');
      const roE = ctx.readout('Errors', { color: 'var(--bad)' });
      const roR = ctx.readout('Refreshes');
      const roD = ctx.readout('ΔV if read now', { color: 'var(--good)' });
      const loop = ctx.loop((dt) => {
        flowPh += dt * 40;
        if (zoom) stepRead(dt);
        else advanceMs(dt * MS_PER_S);
        draw();
        narrate();
        const st = state();
        roT.set(Math.round(st.t) + ' ms');
        roE.set(st.errors + ' of 8');
        roR.set(String(st.refreshes));
        roD.set((st.dVnow > 0 ? '+' : '') + Math.round(st.dVnow) + ' mV');
        ctx.emit(st);
      });
      ctx.playbar(loop, { reset: () => { write(); refreshes = 0; } });
      const gR = ctx.group('Refresh');
      const tgR = ctx.toggle({ label: 'Refresh on', value: refreshOn, group: gR, onChange: (v) => { refreshOn = v; sinceRefresh = 0; loop.redraw(); } });
      const segI = ctx.segmented({ label: 'Interval (ms)', options: INTERVALS.map((v) => [v, String(v)]), value: interval, group: gR, onChange: (v) => { interval = Number(v); sinceRefresh = 0; loop.redraw(); } });
      const gC = ctx.group('Capacitances');
      const slC = ctx.slider({ label: '$C_s$ (cell)', min: 10, max: 60, step: 1, value: Cs, unit: '', fmt: (v) => v + ' fF', group: gC, onInput: (v) => { Cs = v; loop.redraw(); } });
      const slB = ctx.slider({ label: '$C_{BL}$ (bit line)', min: 60, max: 600, step: 10, value: Cbl, fmt: (v) => v + ' fF', group: gC, onInput: (v) => { Cbl = v; loop.redraw(); } });
      const gA = ctx.group('Actions');
      ctx.button('Read selected cell', () => startRead(), 'small', null, gA);
      ctx.button('Write the word again', () => { write(); loop.redraw(); ctx.emit(state()); }, 'small', null, gA);
      ctx.button('Skip 100 ms', () => { if (!zoom) advanceMs(100); loop.redraw(); ctx.emit(state()); }, 'small', null, gA);
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hh = EL.logic2Kit.hit(hits, p);
        if (hh && hh.cell != null && !zoom) {
          sel = hh.cell;
          zv = { bl: VDD / 2, cell: V[sel], wl: 0, sa: 0 };
          loop.redraw();
          ctx.emit(state());
        }
      });
      EL.logic2Kit.hover(c, () => hits);
      ctx.onSettings(() => loop.redraw());

      function state() {
        const wk = weakest();
        return {
          t: tms, charge: V[sel] / VDD, V: V[sel], Vs: V.slice(), selected: sel, stored: pattern[sel],
          refreshOn, interval, refreshes, errors: errors(), maxErrors, firstErrorT, firstErrorCell,
          Cs, Cbl, ratio: ratio(), Vth: vth(), dVnow: dVof(V[sel]) * 1000,
          dV: lastRead ? lastRead.dV * 1000 : null, lastReadValue: lastRead ? lastRead.value : null, lastReadCell: lastRead ? lastRead.cell : null,
          reading: !!zoom, phase: zoom ? (zoom.t < ZR.wl ? 'precharge' : zoom.t < ZR.sense ? 'share' : zoom.t < ZR.wlOff ? 'restore' : 'precharge') : 'idle',
          weakest: wk, retention: retention(wk), retentionSel: retention(sel),
          readWord: V.map(reads).join(''), written: pattern.join(''),
        };
      }
      write();
      return {
        state,
        set(p) {
          if (p.Cs != null) {
            Cs = p.Cs;
            slC.set(Cs);
          }
          if (p.Cbl != null) {
            Cbl = p.Cbl;
            slB.set(Cbl);
          }
          if (p.interval != null && INTERVALS.includes(Number(p.interval))) {
            interval = Number(p.interval);
            segI.set(interval);
            sinceRefresh = 0;
          }
          if (p.refreshOn != null) {
            refreshOn = !!p.refreshOn;
            tgR.input.checked = refreshOn;
            sinceRefresh = 0;
          }
          if (p.selected != null) {
            sel = Math.max(0, Math.min(7, p.selected | 0));
            zv = { bl: VDD / 2, cell: V[sel], wl: 0, sa: 0 };
          }
          if (p.write) write();
          if (p.advance) {
            if (zoom) finishRead();
            advanceMs(p.advance);
          }
          if (p.read) {
            startRead();
            if (p.instant) finishRead();
          }
          loop.redraw();
          ctx.emit(state());
        },
        destroy() {},
      };
    },
  });
})();
