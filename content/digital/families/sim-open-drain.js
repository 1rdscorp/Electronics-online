/* Sim: open-drain-bus (interactive) — three open-collector / open-drain outputs share one line with a
 * pull-up resistor, a bus capacitance and N receiving inputs.
 * The learner switches the drivers (wired-AND), picks R_P from the E12 series and watches the
 * worst-case LOW level (one driver sinking everything), the HIGH level (all leakage and input currents
 * through R_P) and the rise time 2.2·R_P·C, against the pull-up window R_min … R_max.
 * Model: an ON output is its worst-case datasheet point as a resistance, R_on = V_OL,max / I_OL,max
 * (so V_OL reaches V_OL,max exactly at the rated current); OFF outputs leak I_OH; TTL inputs source
 * I_IL when LOW and draw I_IH when HIGH; CMOS inputs leak 1 µA. The HIGH level must keep 0.4 V of noise
 * margin above the receivers' V_IH.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const F = EL.famKit;

  const TECH = {
    ttl: { id: 'ttl', name: 'TTL: 74LS01 outputs, 74LS inputs', drv: '74LS01', rcv: '74LS', VDD: 5, VOL: 0.5, IOL: 8e-3, ILK: 100e-6, IIL: 0.4e-3, IIH: 20e-6, VIH: 2.0, VIL: 0.8 },
    cmos: { id: 'cmos', name: 'CMOS: 74HC03 outputs, 74HC inputs', drv: '74HC03', rcv: '74HC', VDD: 5, VOL: 0.33, IOL: 4e-3, ILK: 5e-6, IIL: 1e-6, IIH: 1e-6, VIH: 3.5, VIL: 1.5 },
  };
  const MARGIN = 0.4;
  const NDRV = 3;
  const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
  const RVALS = [];
  for (let dec = 100; dec <= 10000; dec *= 10) E12.forEach((m) => RVALS.push(Math.round(m * dec)));
  RVALS.push(100000);
  const nearestIdx = (R) => {
    let best = 0;
    RVALS.forEach((v, i) => {
      if (Math.abs(Math.log(v / R)) < Math.abs(Math.log(RVALS[best] / R))) best = i;
    });
    return best;
  };
  const TRS = [0.3e-6, 1e-6, 3e-6];

  /** DC and timing analysis of the line. on: array of booleans (driver transistor conducting). */
  function analyse(tech, R, n, C, trMax, on) {
    const t = TECH[tech];
    const Ron = t.VOL / t.IOL;
    const m = on.filter(Boolean).length;
    const offCount = NDRV - m;
    // worst-case LOW: one driver alone sinks the pull-up current and the inputs' I_IL
    const vLow = (k) => ((Ron / k) * (t.VDD / R + n * t.IIL)) / (1 + Ron / (k * R));
    const VOLw = vLow(1);
    const Isink = (t.VDD - VOLw) / R + n * t.IIL;
    // HIGH: every output off, leakage and input currents through R_P
    const VOH = Math.max(0, t.VDD - R * (NDRV * t.ILK + n * t.IIH));
    const Vbus = m > 0 ? vLow(m) : VOH;
    const IR = (t.VDD - Vbus) / R;
    // a pull-up too large to hold the line HIGH passes only V_DD / R: the off outputs and the inputs then share that current
    const Ihigh = NDRV * t.ILK + n * t.IIH;
    const share = m === 0 && t.VDD - R * Ihigh < 0 ? IR / Ihigh : 1;
    const Rmin = t.IOL > n * t.IIL ? (t.VDD - t.VOL) / (t.IOL - n * t.IIL) : Infinity;
    const RmaxDC = (t.VDD - (t.VIH + MARGIN)) / (NDRV * t.ILK + n * t.IIH);
    const RmaxRise = trMax / (2.2 * C);
    const Rmax = Math.min(RmaxDC, RmaxRise);
    const tr = 2.2 * R * C;
    const okLow = Isink <= t.IOL * (1 + 1e-9);
    const okHigh = VOH >= t.VIH + MARGIN - 1e-9;
    const okRise = tr <= trMax * (1 + 1e-9);
    return {
      t, R, n, C, trMax, on, m, Ron, VOLw, Isink, VOH, Vbus, IR, Rmin, RmaxDC, RmaxRise, Rmax, tr,
      okLow, okHigh, okRise, ok: okLow && okHigh && okRise, line: m > 0 ? 0 : 1,
      // per-driver currents in the present state
      // (an off output leaks I_OH only while the line is HIGH; with the line LOW it has almost no voltage)
      Id: on.map((x) => (x ? Vbus / Ron : m > 0 ? 0 : t.ILK * share)),
      Iload: m > 0 ? n * t.IIL : -n * t.IIH * share,
    };
  }

  EL.sim('open-drain-bus', {
    title: 'Open-drain bus and pull-up resistor',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'logic-families',
    description: 'Three open-collector or open-drain outputs share one line with a pull-up resistor. Switch them to see the wired-AND, then size the pull-up: too small and one output cannot pull the line LOW, too large and the HIGH level sags and the rising edge crawls.',
    howto:
      '* Click a transistor (or use the switches) to turn that output **on**: it pulls the line LOW. The line is HIGH only when **every** output is off — a wired-AND of the outputs.\n' +
      '* Pick the pull-up $R_P$ from the E12 series. The bar on the right shows the allowed window: $R_{min}$ from the LOW-state current, $R_{max}$ from the HIGH level and from the rise time.\n' +
      '* **LOW:** in the worst case a single output sinks the whole pull-up current plus every input’s $I_{IL}$; it must stay within $I_{OL}$.\n' +
      '* **HIGH:** the leakage of the off outputs and the inputs’ $I_{IH}$ all flow through $R_P$; the line must stay 0.4 V above $V_{IH}$.\n' +
      '* **Rise time:** only $R_P$ charges the bus capacitance, so $t_r \\approx 2.2\\,R_P C$ (10 % to 90 %). Falling edges are fast because the transistor discharges the line.',
    defaults: { tech: 'ttl', R: 2200, n: 4, C: 100, trMax: 1, d1: false, d2: false, d3: false },
    create(root, params, ctx) {
      let tech = TECH[params.tech] ? params.tech : 'ttl';
      let rIdx = nearestIdx(Number(params.R) || 2200);
      let n = Math.max(1, Math.min(20, Math.round(Number(params.n) || 4)));
      let C = Math.max(10, Math.min(500, Number(params.C) || 100)) * 1e-12;
      let trMax = TRS.reduce((b, v) => (Math.abs(v - (Number(params.trMax) || 1) * 1e-6) < Math.abs(b - (Number(params.trMax) || 1) * 1e-6) ? v : b), 1e-6);
      let on = [!!params.d1, !!params.d2, !!params.d3];
      let res = analyse(tech, RVALS[rIdx], n, C, trMax, on);
      let hits = [];
      const ph = [0, 0, 0, 0, 0];
      const c = ctx.canvas({ height: (w) => (w >= 700 ? Math.max(380, Math.min(480, w * 0.42)) : Math.round(w * 1.3)) });
      const g = c.g;

      function state() {
        const r = res;
        const q = (v, d = 4) => (isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : v);
        return {
          tech, R: r.R, n, C: q(C * 1e12, 1), trMax: q(trMax * 1e6, 2),
          d1: on[0], d2: on[1], d3: on[2], on: r.m, line: r.line,
          Vbus: q(r.Vbus, 3), VOL: q(r.VOLw, 3), Isink: q(r.Isink * 1e3, 3), VOH: q(r.VOH, 3), tr: q(r.tr * 1e6, 4),
          Rmin: q(r.Rmin, 1), RmaxDC: q(r.RmaxDC, 1), RmaxRise: q(r.RmaxRise, 1), Rmax: q(r.Rmax, 1),
          okLow: r.okLow, okHigh: r.okHigh, okRise: r.okRise, ok: r.ok,
        };
      }
      const api = {
        state,
        set(p) {
          if (p.tech != null && TECH[p.tech]) tech = p.tech;
          if (p.R != null) rIdx = nearestIdx(Number(p.R));
          if (p.n != null) n = Math.max(1, Math.min(20, Math.round(Number(p.n))));
          if (p.C != null) C = Math.max(10, Math.min(500, Number(p.C))) * 1e-12;
          if (p.trMax != null) trMax = TRS.reduce((b, v) => (Math.abs(v - Number(p.trMax) * 1e-6) < Math.abs(b - Number(p.trMax) * 1e-6) ? v : b), 1e-6);
          ['d1', 'd2', 'd3'].forEach((k, i) => {
            if (p[k] != null) on[i] = !!p[k];
          });
          sync();
        },
        destroy() {},
      };

      /* ------------------------------------------------------------------ drawing */
      function draw(dt) {
        const T = ctx.theme();
        c.clear();
        const W = c.W, H = c.H;
        const wide = W >= 700;
        hits = [];
        if (wide) {
          const sw = W * 0.56;
          schematic(T, 0, 0, sw, H, dt);
          const rx = sw + 6, rw = W - sw - 14;
          scope(T, rx, 8, rw, H * 0.5 - 12);
          windowBar(T, rx, H * 0.5 + 2, rw, H * 0.5 - 10);
        } else {
          const h1 = H * 0.5;
          schematic(T, 0, 0, W, h1, dt);
          scope(T, 8, h1 + 4, W - 16, H * 0.25 - 8);
          windowBar(T, 8, h1 + H * 0.25, W - 16, H * 0.25 - 8);
        }
      }

      function schematic(T, x0, y0, w, h, dt) {
        const r = res, t = r.t;
        const k = Math.min(w / 560, h / 420);
        const ox = x0 + (w - 560 * k) / 2, oy = y0 + (h - 420 * k) / 2;
        const P = (x, y) => [ox + x * k, oy + y * k];
        const fs = Math.max(10, Math.min(12.5, 11 * k + 1.5));
        const s = Math.max(14, 19 * k);
        const lvl = (v) => (v >= t.VIH ? T.high : v <= t.VIL ? T.low : T.warn);
        const busCol = lvl(r.Vbus);
        // phases for the moving charges
        const spd = (I) => (I > 2e-5 ? Math.max(6, Math.min(90, 30 * Math.sqrt(I / 1e-3))) * k : 0);
        ph[0] += dt * spd(r.IR);
        ph[1] += dt * spd(Math.abs(r.Iload));
        // rails
        const vL = P(40, 40), vR = P(150, 40);
        D.wire(g, [vL, vR], { v: t.VDD });
        D.label(g, '+' + t.VDD + ' V', vL[0] - 6, vL[1], { size: fs, bold: true, align: 'right', color: T.pos });
        D.dot(g, vL[0], vL[1], 3);
        // pull-up
        const xr = P(90, 0)[0];
        const yBus = P(0, 170)[1];
        D.resistor(g, xr, vL[1], xr, yBus, { len: 56 * k + 8, ohms: r.R, v: t.VDD - r.Vbus, i: r.IR });
        D.meterPin(g, xr, vL[1], { i: r.IR });
        D.label(g, 'R_P', xr + 14, P(0, 96)[1], { size: fs + 1, bold: true });
        D.label(g, F.eng(r.R, 'Ω'), xr + 14, P(0, 96)[1] + fs + 3, { size: fs, mono: true, color: T.accent, bold: true });
        // the bus
        const xEnd = P(478, 0)[0];
        D.wire(g, [[xr, yBus], [xEnd, yBus]], { v: r.Vbus, color: busCol });
        D.dot(g, xr, yBus, 3);
        D.label(g, 'line ' + F.v(r.Vbus), P(118, 0)[0], yBus - 13, { size: fs, mono: true, bold: true, color: busCol === T.low ? T.muted : busCol }); // the pale LOW wire color is too faint for text
        // drivers
        const yG = P(0, 360)[1];
        const xs = [P(180, 0)[0], P(270, 0)[0], P(360, 0)[0]];
        D.wire(g, [[xs[0] - s * 0.45, yG], P(470, 360)], { v: 0 });
        D.ground(g, P(470, 360)[0], yG + 8);
        xs.forEach((xd, i) => {
          const cy = P(0, 262)[1];
          const xc = xd - s * 0.45; // so that the drain/source leads land on xd
          const m = F.nmos(g, xc, cy, s, T, { glow: on[i] ? 0.85 : 0 });
          D.wire(g, [[m.d[0], yBus], m.d], { v: r.Vbus, color: busCol });
          D.dot(g, m.d[0], yBus, 3);
          D.wire(g, [m.s, [m.s[0], yG]], { v: 0 });
          D.dot(g, m.s[0], yG, 3);
          D.meterPin(g, m.d[0], m.d[1], { i: -r.Id[i] });
          D.meterPin(g, m.s[0], m.s[1], { i: r.Id[i] });
          // gate drive: a terminal at the logic level that turns the transistor on
          const gt = [m.g[0] - 16 * k, m.g[1]];
          D.wire(g, [gt, m.g], { v: on[i] ? t.VDD : 0, color: on[i] ? T.high : T.low });
          D.meterPin(g, m.g[0], m.g[1], { i: 0 });
          g.save();
          g.fillStyle = T.simBg;
          g.strokeStyle = on[i] ? T.high : T.low;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(gt[0], gt[1], 4, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
          D.label(g, 'U' + (i + 1), xd + 6, cy - s - 4, { size: fs, bold: true });
          D.label(g, on[i] ? 'on' : 'off', xd + 6, cy + s * 0.25, { size: fs - 1, bold: true, color: on[i] ? T.good : T.muted });
          D.label(g, 'Y' + (i + 1) + ' = ' + (on[i] ? 0 : 1), xd - 6, cy + s + 22, { size: fs - 0.5, mono: true, bold: true, align: 'right', color: on[i] ? T.ink : T.high });
          hits.push({ x: xc, y: cy, r: Math.max(20, s * 1.2), i });
          if (on[i] && r.Id[i] > 2e-5) {
            ph[2 + i] += dt * spd(r.Id[i]);
            D.flow(g, [[m.d[0], yBus], m.d, [m.d[0], cy - s * 0.52], [m.d[0], cy + s * 0.52], m.s, [m.s[0], yG]], ph[2 + i], { spacing: 16 * k + 4, r: 2.4 });
          }
        });
        // pull-up current flow along the line to the conducting drivers
        if (r.m > 0 && r.IR > 2e-5) {
          const last = xs[on.lastIndexOf(true)];
          D.flow(g, [[xr, vL[1]], [xr, yBus], [last, yBus]], ph[0], { spacing: 16 * k + 4, r: 2.4 });
        }
        // bus capacitance
        const xC = P(430, 0)[0];
        D.capacitor(g, xC, yBus, xC, yG, { len: 26 * k + 6, v: r.Vbus, i: 0 });
        D.dot(g, xC, yBus, 3);
        D.dot(g, xC, yG, 3);
        D.label(g, 'C_{bus}', xC + 20, P(0, 250)[1], { size: fs, bold: true });
        D.label(g, F.eng(C, 'F'), xC + 20, P(0, 250)[1] + fs + 3, { size: fs - 0.5, mono: true, color: T.accent });
        // receivers
        const bx = P(478, 0)[0], bw = 76 * k, bh = 54 * k + 8;
        D.meterPin(g, bx, yBus, { i: r.Iload });
        F.panel(g, bx, yBus - bh / 2, bw, bh, T, {});
        D.label(g, n + ' ×', bx + bw / 2, yBus - bh * 0.17, { size: fs + 1, bold: true, align: 'center' });
        D.label(g, t.rcv + ' in', bx + bw / 2, yBus + bh * 0.22, { size: fs - 1.5, align: 'center', color: T.muted });
        if (r.m > 0 && t.IIL > 1e-5) D.flow(g, [[bx, yBus], [xs[on.lastIndexOf(true)], yBus]], ph[1], { spacing: 22 * k + 4, r: 2, color: T.analog });
        // wired-AND summary
        const weak = !r.m && r.VOH < t.VIH; // logic says 1, but this pull-up cannot bring the line up to a valid HIGH
        D.label(g, 'line = Y1 · Y2 · Y3 = ' + r.line + (weak ? ' (not reached)' : ''), P(40, 402)[0], P(0, 402)[1], { size: fs + 0.5, mono: true, bold: true, color: r.line && !weak ? T.high : T.ink });
        D.label(g, t.drv + ' open-' + (tech === 'ttl' ? 'collector' : 'drain') + ' outputs', P(470, 402)[0] + 60 * k, P(0, 402)[1], { size: fs - 1.5, color: T.muted, align: 'right' });
      }

      /** The rising edge after the last output lets go, then the falling edge when one turns on. */
      function scope(T, x, y, w, h) {
        const r = res, t = r.t;
        F.panel(g, x, y, w, h, T, { title: 'LINE VOLTAGE: RELEASE, THEN PULL LOW' });
        const px = x + 40, py = y + 24, pw = w - 52, ph2 = h - 46;
        const span = Math.max(4 * trMax, 3 * r.tr);
        const tFall = span * 0.72;
        const tau = r.R * C, tauF = (r.Ron * r.R / (r.Ron + r.R)) * C;
        const v = (tt) => (tt < 0 ? r.VOLw : tt < tFall ? r.VOH - (r.VOH - r.VOLw) * Math.exp(-tt / tau) : (() => {
          const v0 = r.VOH - (r.VOH - r.VOLw) * Math.exp(-tFall / tau);
          return r.VOLw + (v0 - r.VOLw) * Math.exp(-(tt - tFall) / tauF);
        })());
        const t0 = -span * 0.08;
        const X = (tt) => px + ((tt - t0) / (span - t0)) * pw;
        const Y = (vv) => py + ph2 - (vv / 5.5) * ph2;
        g.save();
        g.fillStyle = T.scopeBg;
        g.fillRect(px, py, pw, ph2);
        g.strokeStyle = T.scopeGrid;
        g.lineWidth = 1;
        for (let vv = 0; vv <= 5; vv++) {
          g.beginPath();
          g.moveTo(px, Y(vv));
          g.lineTo(px + pw, Y(vv));
          g.stroke();
        }
        g.restore();
        for (let vv = 0; vv <= 5; vv += 1) D.label(g, vv + ' V', px - 5, Y(vv), { size: 9.5, mono: true, color: T.muted, align: 'right' });
        // thresholds
        const th = (vv, lab, col) => {
          g.save();
          g.strokeStyle = col;
          g.setLineDash([5, 4]);
          g.lineWidth = 1.2;
          g.beginPath();
          g.moveTo(px, Y(vv));
          g.lineTo(px + pw, Y(vv));
          g.stroke();
          g.restore();
          D.label(g, lab, px + pw - 4, Y(vv) - 8, { size: 10, align: 'right', color: col, bg: F.alpha(T.scopeBg, 0.8), pad: 1 });
        };
        th(t.VIH, 'V_{IH} ' + t.VIH.toFixed(1) + ' V', T.trace2 || T.accent);
        th(t.VIL, 'V_{IL} ' + t.VIL.toFixed(1) + ' V', T.trace3 || T.muted);
        // trace
        g.save();
        g.strokeStyle = T.trace1 || T.accent;
        g.lineWidth = 2.2;
        g.beginPath();
        for (let i = 0; i <= 300; i++) {
          const tt = t0 + ((span - t0) * i) / 300;
          const xx = X(tt), yy = Y(v(tt));
          i ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
        }
        g.stroke();
        // 10 % and 90 % points of the rise
        const v10 = r.VOLw + 0.1 * (r.VOH - r.VOLw), v90 = r.VOLw + 0.9 * (r.VOH - r.VOLw);
        const t10 = tau * Math.log(10 / 9), t90 = tau * Math.log(10);
        if (t90 < tFall) {
          g.fillStyle = T.scopeText;
          [[t10, v10], [t90, v90]].forEach(([tt, vv]) => {
            g.beginPath();
            g.arc(X(tt), Y(vv), 3, 0, Math.PI * 2);
            g.fill();
          });
          const ya = Y(r.VOLw) - 10;
          D.arrow(g, X(t10), ya, X(t90), ya, { color: r.okRise ? T.good : T.bad, width: 1.6, head: 5, both: true });
          D.label(g, 't_r = ' + F.eng(r.tr, 's'), X(t90) + 6, ya, { size: 10.5, bold: true, color: r.okRise ? T.good : T.bad, bg: F.alpha(T.scopeBg, 0.85), pad: 2 });
        }
        // allowed rise time marker
        g.strokeStyle = F.alpha(T.scopeText, 0.6);
        g.setLineDash([2, 3]);
        g.beginPath();
        g.moveTo(X(trMax), py);
        g.lineTo(X(trMax), py + ph2);
        g.stroke();
        g.restore();
        D.label(g, 'allowed ' + F.eng(trMax, 's'), X(trMax) + 4, py + 10, { size: 10, color: T.scopeText });
        D.label(g, '0', X(0), py + ph2 + 10, { size: 9.5, mono: true, align: 'center', color: T.muted });
        D.label(g, F.eng(span, 's'), px + pw, py + ph2 + 10, { size: 9.5, mono: true, align: 'right', color: T.muted });
      }

      /** Log axis from 100 Ω to 100 kΩ with the allowed pull-up window. */
      function windowBar(T, x, y, w, h) {
        const r = res, t = r.t;
        F.panel(g, x, y, w, h, T, { title: 'PULL-UP WINDOW' });
        const fs = 11;
        const ax0 = x + 22, ax1 = x + w - 22, ay = y + 62;
        const lo = Math.log10(100), hi = Math.log10(100000);
        const X = (R) => ax0 + ((Math.log10(Math.max(100, Math.min(100000, R))) - lo) / (hi - lo)) * (ax1 - ax0);
        g.save();
        g.fillStyle = F.alpha(T.bad, 0.18);
        g.fillRect(ax0, ay - 10, ax1 - ax0, 20);
        const okL = X(r.Rmin), okR = X(r.Rmax);
        if (okR > okL) {
          g.fillStyle = F.alpha(T.good, 0.45);
          g.fillRect(okL, ay - 10, okR - okL, 20);
        }
        g.strokeStyle = T.muted;
        g.lineWidth = 1;
        [100, 1000, 10000, 100000].forEach((R) => {
          g.beginPath();
          g.moveTo(X(R), ay + 10);
          g.lineTo(X(R), ay + 15);
          g.stroke();
        });
        g.restore();
        ['100 Ω', '1 kΩ', '10 kΩ', '100 kΩ'].forEach((l, i) => D.label(g, l, X(100 * 10 ** i), ay + 24, { size: 9.5, mono: true, align: i === 0 ? 'left' : i === 3 ? 'right' : 'center', color: T.muted }));
        const mark = (R, lab, col, up) => {
          if (!isFinite(R)) return;
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(X(R), ay - 13);
          g.lineTo(X(R), ay + 13);
          g.stroke();
          g.restore();
          D.label(g, lab, X(R), up ? ay - 21 : ay + 38, { size: 10, align: 'center', color: col, bold: true });
        };
        mark(r.Rmin, 'R_{min} ' + F.eng(r.Rmin, 'Ω'), T.ink, true);
        mark(r.Rmax, 'R_{max} ' + F.eng(r.Rmax, 'Ω'), T.ink, false);
        // the chosen resistor
        const xr = X(r.R);
        g.save();
        g.fillStyle = r.ok ? T.good : T.bad;
        g.strokeStyle = T.ink;
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(xr, ay + 3);
        g.lineTo(xr - 7, ay - 9);
        g.lineTo(xr + 7, ay - 9);
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();
        // the three checks
        let yy = ay + 58;
        const lh = fs + 6;
        const chk = (ok, txt, val) => {
          D.label(g, ok ? '✓' : '✗', x + 14, yy, { size: fs + 1, bold: true, color: ok ? T.good : T.bad });
          D.label(g, txt, x + 30, yy, { size: fs });
          D.label(g, val, x + w - 12, yy, { size: fs, mono: true, align: 'right', bold: true, color: ok ? T.ink : T.bad });
          yy += lh;
        };
        if (yy + 3 * lh < y + h + 4) {
          chk(r.okLow, 'one output sinks ≤ ' + F.eng(t.IOL, 'A'), F.eng(r.Isink, 'A') + ', V_{OL} ' + F.v(r.VOLw));
          chk(r.okHigh, 'HIGH ≥ V_{IH} + 0.4 V = ' + F.v(t.VIH + MARGIN, 1), F.v(r.VOH));
          chk(r.okRise, 'rise time ≤ ' + F.eng(trMax, 's'), F.eng(r.tr, 's'));
        }
        D.label(g, 'R_{max}: HIGH level ' + F.eng(r.RmaxDC, 'Ω') + ', rise time ' + F.eng(r.RmaxRise, 'Ω'), x + 12, y + 30, { size: 10, color: T.muted });
      }

      function narrate() {
        const r = res, t = r.t;
        const who = r.m === 1 ? 'One output is on' : r.m + ' outputs are on';
        let s;
        if (r.m === 0) {
          s = r.VOH >= t.VIH
            ? 'Every output is off, so nothing pulls the line down: $R_P$ holds it HIGH at **' + F.v(r.VOH) + '** (the off outputs leak ' + F.eng(NDRV * t.ILK, 'A') + ' and the inputs draw ' + F.eng(n * t.IIH, 'A') + ' through it).'
            : 'Every output is off, but $R_P$ cannot hold the line HIGH: the off outputs leak ' + F.eng(NDRV * t.ILK, 'A') + ' and the inputs draw ' + F.eng(n * t.IIH, 'A') + ', and that current through ' + F.eng(r.R, 'Ω') + ' would drop **' + F.v(r.R * (NDRV * t.ILK + n * t.IIH), 1) + '** — too much to leave the ' + F.v(t.VIH, 1) + ' the inputs need for a HIGH ($V_{IH}$).';
        } else if (r.Vbus <= t.VIL) {
          s = who + ' and the line is LOW at **' + F.v(r.Vbus) + '**. Any single output can pull the line LOW — the line is the AND of the outputs: **wired-AND**.';
        } else {
          s = who + ', but the line only comes down to **' + F.v(r.Vbus) + '** — above the inputs’ $V_{IL}$ of ' + F.v(t.VIL, 1) + ', so it is not a valid LOW.';
        }
        if (!isFinite(r.Rmin)) s += ' **No pull-up value works here:** the ' + n + ' inputs alone push ' + F.eng(n * t.IIL, 'A') + ' into a lone output, all of its ' + F.eng(t.IOL, 'A') + ' rating. Use fewer inputs on the line.';
        else if (!r.okLow) s += ' **$R_P$ is too small:** a lone output would have to sink ' + F.eng(r.Isink, 'A') + ', more than its ' + F.eng(t.IOL, 'A') + ' rating, so $V_{OL}$ is no longer guaranteed.';
        else if (!r.okHigh) s += ' **$R_P$ is too large for the HIGH level:** the leakage and input currents drop too much voltage across it.';
        else if (!r.okRise) s += ' **$R_P$ is too large for the speed:** charging ' + F.eng(C, 'F') + ' through it takes ' + F.eng(r.tr, 's') + ', longer than the ' + F.eng(trMax, 's') + ' allowed.';
        else s += ' This pull-up is inside the window ' + F.eng(r.Rmin, 'Ω') + ' … ' + F.eng(r.Rmax, 'Ω') + '.';
        ctx.note(s);
      }

      const roL = ctx.readout('Worst-case $V_{OL}$');
      const roH = ctx.readout('$V_{OH}$');
      const roT = ctx.readout('Rise time');
      const loop = ctx.loop((dt) => draw(dt || 0));
      const g1 = ctx.group('Line');
      const segT = ctx.segmented({ label: 'Logic family', options: [['ttl', 'TTL (74LS01)'], ['cmos', 'CMOS (74HC03)']], value: tech, group: g1, onChange: (v) => { tech = v; sync(); } });
      const slR = ctx.slider({ label: 'Pull-up $R_P$ (E12)', min: 0, max: RVALS.length - 1, step: 1, value: rIdx, group: g1, fmt: (i) => F.eng(RVALS[i], 'Ω'), onInput: (i) => { rIdx = i; sync(); } });
      const slN = ctx.slider({ label: 'Receiving inputs N', min: 1, max: 20, step: 1, value: n, group: g1, fmt: (v) => String(v), onInput: (v) => { n = v; sync(); } });
      const slC = ctx.slider({ label: 'Bus capacitance', min: 10, max: 500, step: 10, value: Math.round(C * 1e12), group: g1, fmt: (v) => v + ' pF', onInput: (v) => { C = v * 1e-12; sync(); } });
      const segR = ctx.segmented({ label: 'Allowed rise time', options: [['0', '0.3 µs'], ['1', '1 µs'], ['2', '3 µs']], value: String(TRS.indexOf(trMax)), group: g1, onChange: (v) => { trMax = TRS[Number(v)]; sync(); } });
      const g2 = ctx.group('Outputs (on = pulls LOW)');
      const tgs = [0, 1, 2].map((i) => ctx.toggle({ label: 'U' + (i + 1) + ' on', value: on[i], group: g2, onChange: (v) => { on[i] = v; sync(); } }));
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hh = hits.find((q) => Math.hypot(q.x - p.x, q.y - p.y) <= q.r);
        if (!hh) return;
        on[hh.i] = !on[hh.i];
        sync();
      });
      c.cv.addEventListener('pointermove', (e) => {
        const p = c.pos(e);
        c.cv.style.cursor = hits.some((q) => Math.hypot(q.x - p.x, q.y - p.y) <= q.r) ? 'pointer' : '';
      });
      ctx.onSettings(() => loop.redraw());

      function sync() {
        res = analyse(tech, RVALS[rIdx], n, C, trMax, on);
        segT.set(tech);
        slR.set(rIdx);
        slN.set(n);
        slC.set(Math.round(C * 1e12));
        segR.set(String(TRS.indexOf(trMax)));
        tgs.forEach((tg, i) => (tg.input.checked = on[i]));
        roL.set(F.v(res.VOLw) + ' at ' + F.eng(res.Isink, 'A'));
        roH.set(F.v(res.VOH));
        roT.set(F.eng(res.tr, 's'));
        narrate();
        loop.redraw();
        ctx.emit(state());
      }
      sync();
      return api;
    },
  });
})();
