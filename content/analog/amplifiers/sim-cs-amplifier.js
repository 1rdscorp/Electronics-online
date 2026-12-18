/* Transistor amplifiers — sim: cs-amplifier (interactive)
 * A common-source stage drawn the graphical way: the input v_gs swings the gate voltage along the
 * transfer curve I_D(V_GS); the drain current swing is read off the curve, and the drain resistor
 * turns it into an (inverted) output voltage. The slope of the curve at the Q-point is g_m.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A = EL.ampKit;
  const AK = EL.acKit;
  const S = EL.semiKit;

  const VDD = 15;
  const DEV = {
    jfet: { name: 'n-channel JFET', IDSS: 0.01, Voff: -4, k: 0.01 / 16, Vt: -4, xr: [-5, 1], q: [-3.5, -0.5], q0: -2, gateMax: 0.5 },
    emos: { name: 'n-channel E-MOSFET', k: 0.0005, Vt: 2, xr: [0, 7], q: [2.4, 5.5], q0: 4, gateMax: Infinity },
  };
  const IMAX = 0.012;

  EL.sim('cs-amplifier', {
    title: 'Common-source FET amplifier',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'amplifiers',
    description: 'A JFET or enhancement MOSFET common-source stage analyzed on its transfer curve: the gate swing moves the operating point along $I_D(V_{GS})$, the slope $g_m$ sets the gain $-g_m R_D$, and the square law and the ohmic region distort and clip the output.',
    howto:
      '* The gate is biased by $V_{GG}$ through $R_G$. No gate current flows, so $V_{GS} = V_{GG}$ — that is the Q-point on the transfer curve.\n' +
      '* The input $v_{gs}$ (drawn under the graph, time running down) swings $V_{GS}$; read the drain current $i_d$ off the curve (drawn on the right, time running across).\n' +
      '* The dashed tangent at Q has slope $g_m$. For small inputs the gain is $A_v = -g_m R_D$.\n' +
      '* Large inputs show the **square law**: the current rises more on the positive half than it falls on the negative half. Push further to reach **cutoff** ($V_{GS}$ below the threshold) or the **ohmic region** (drain voltage too low).\n' +
      '* For the JFET, keep $V_{GS}$ negative — above about +0.5 V the gate–channel diode conducts.',
    defaults: { device: 'jfet', VGSQ: -2, vgs: 0.3, RD: 2200 },
    create(root, params, ctx) {
      const RDS = [1000, 1500, 2200, 3300, 4700];
      let device = params.device === 'emos' ? 'emos' : 'jfet';
      let d = DEV[device];
      let VGSQ = params.VGSQ != null ? Number(params.VGSQ) : d.q0;
      let vgs = params.vgs != null ? Number(params.vgs) : 0.3;
      let RD = Number(params.RD) || 2200;
      let res = null;
      let ph = 0;
      let lastNote = '';

      const wide = (w) => w >= 760;
      const c = ctx.canvas({ height: (w) => (wide(w) ? A.clamp(w * 0.36, 440, 480) : 752) });
      const g = c.g;

      /** Drain current for a gate voltage, including the ohmic region set by R_D and V_DD. */
      function idOf(vg) {
        const vov = vg - d.Vt;
        if (vov <= 0) return 0;
        const isat = d.k * vov * vov;
        if (VDD - isat * RD >= vov) return isat;
        const f = (v) => d.k * (2 * vov * v - v * v) - (VDD - v) / RD;
        const v = A.bisect(f, 0, vov, 1e-7, 80);
        return (VDD - v) / RD;
      }
      function clampQ(v) {
        return A.clamp(Math.round(v * 10) / 10, d.q[0], d.q[1]);
      }

      function compute() {
        const N = 160;
        const wave = [];
        let cut = false, ohm = false, gate = false;
        for (let i = 0; i < N; i++) {
          const th = (i / N) * Math.PI * 2;
          const vg = VGSQ + vgs * Math.sin(th);
          if (vg > 0 && device === 'jfet') gate = true;
          const ve = Math.min(vg, d.gateMax);
          const id = idOf(ve);
          const vds = VDD - id * RD;
          if (ve <= d.Vt) cut = true;
          if (ve > d.Vt && vds < ve - d.Vt - 1e-6) ohm = true;
          wave.push({ th, vg, ve, id, vds });
        }
        const IDQ = idOf(VGSQ);
        const VDSQ = VDD - IDQ * RD;
        const h = 1e-4;
        const gm = (idOf(VGSQ + h) - idOf(VGSQ - h)) / (2 * h);
        const vMax = Math.max(...wave.map((w) => w.vds)), vMin = Math.min(...wave.map((w) => w.vds));
        const up = vMax - VDSQ, dn = VDSQ - vMin;
        res = {
          wave, IDQ, VDSQ, gm, gmIdeal: 2 * d.k * (VGSQ - d.Vt),
          gainTheory: gm * RD, voutPP: vMax - vMin, vinPP: 2 * vgs,
          gain: vgs > 1e-9 ? (vMax - vMin) / (2 * vgs) : gm * RD,
          asym: up + dn > 1e-9 ? Math.abs(dn - up) / (up + dn) : 0,
          clip: cut && ohm ? 'both' : cut ? 'cutoff' : ohm ? 'ohmic' : 'none',
          gate,
          qOhmic: VDSQ < VGSQ - d.Vt,
        };
        ctx.emit(state());
      }
      function state() {
        return {
          device, VGSQ, vgs, RD, VDD, k: d.k, Vt: d.Vt, IDSS: d.IDSS || null, VGSoff: d.Voff || null,
          IDQ: res.IDQ, VDSQ: res.VDSQ, gm: res.gm, gainTheory: res.gainTheory, gain: res.gain,
          vinPP: res.vinPP, voutPP: res.voutPP, asym: res.asym, clip: res.clip, clipping: res.clip !== 'none', gateWarn: res.gate,
        };
      }
      function at(th, key) {
        const N = res.wave.length;
        const f = ((((th / (Math.PI * 2)) % 1) + 1) % 1) * N;
        const i = Math.floor(f);
        const a = res.wave[i % N][key], b = res.wave[(i + 1) % N][key];
        return a + (b - a) * (f - i);
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H = c.H;
        if (wide(W)) {
          const lw = Math.round(W * 0.55);
          const L = { x: 6, y: 6, w: lw - 6, h: H - 12 };
          const R = { x: lw + 8, y: 6, w: W - lw - 14, h: H - 12 };
          const idw = Math.max(120, L.w * 0.27);
          const P = { x: L.x + 52, y: L.y + 46, w: L.w - 52 - idw - 22, h: (L.h - 46) * 0.56 };
          const Vp = { x: P.x, y: P.y + P.h + 34, w: P.w, h: L.y + L.h - (P.y + P.h + 34) - 8 };
          const Ip = { x: P.x + P.w + 14, y: P.y, w: idw, h: P.h };
          const sch = { x: R.x, y: R.y, w: R.w, h: Math.round(R.h * 0.5) };
          const sc = { x: R.x, y: sch.y + sch.h + 8, w: R.w, h: R.h - sch.h - 8 };
          return { L, P, Vp, Ip, sch, sc, wide: true };
        }
        const L = { x: 4, y: 4, w: W - 8, h: 380 };
        const idw = Math.max(92, L.w * 0.27);
        const P = { x: L.x + 46, y: L.y + 44, w: L.w - 46 - idw - 16, h: 212 };
        const Vp = { x: P.x, y: P.y + P.h + 32, w: P.w, h: L.y + L.h - (P.y + P.h + 32) - 8 };
        const Ip = { x: P.x + P.w + 10, y: P.y, w: idw, h: P.h };
        const sch = { x: 4, y: L.y + L.h + 6, w: W - 8, h: 190 };
        const sc = { x: 4, y: sch.y + sch.h + 6, w: W - 8, h: c.H - (sch.y + sch.h + 6) - 4 };
        return { L, P, Vp, Ip, sch, sc, wide: false };
      }

      function sub(T, r, title) {
        g.save();
        D.roundRect(g, r.x, r.y, r.w, r.h, 7);
        g.fillStyle = A.alpha(T.panel, T.dark ? 0.6 : 0.85);
        g.fill();
        g.strokeStyle = T.line;
        g.lineWidth = 1;
        g.stroke();
        g.restore();
        if (title) D.label(g, title, r.x + 7, r.y + 12, { size: 10.5, bold: true, color: T.muted });
      }

      /* ------------------------------------------------------- transfer curve */
      function drawTransfer(T, L) {
        AK.panel(g, L.L.x, L.L.y, L.L.w, L.L.h, { title: 'TRANSFER CURVE · ' + d.name.toUpperCase() });
        const P = L.P;
        const xr = d.xr;
        const map = D.axes(g, P, { x: xr, y: [0, IMAX], ticksX: xr[1] - xr[0], ticksY: 6, fmtY: (v) => EL.util.sig(v * 1e3, 2), fmtX: (v) => EL.util.sig(v, 2) });
        const X = map.X, Y = map.Y;
        D.label(g, 'I_D (mA)', P.x - 40, P.y - 15, { size: 11, color: T.muted });
        D.label(g, 'V_{GS} (V)', P.x + P.w, P.y + P.h + 25, { size: 11, color: T.muted, align: 'right' });
        g.save();
        g.beginPath();
        g.rect(P.x, P.y - 2, P.w + 2, P.h + 2);
        g.clip();
        // JFET: forbidden region where the gate diode conducts
        if (device === 'jfet') {
          g.fillStyle = A.alpha(T.bad, T.dark ? 0.14 : 0.08);
          g.fillRect(X(0), P.y, X(xr[1]) - X(0), P.h);
        }
        // square-law curve (saturation) and the curve the stage actually follows
        const sq = [], st = [];
        for (let s = 0; s <= 160; s++) {
          const v = xr[0] + (s / 160) * (xr[1] - xr[0]);
          const vov = Math.max(0, v - d.Vt);
          sq.push([X(v), Y(d.k * vov * vov)]);
          st.push([X(v), Y(idOf(Math.min(v, d.gateMax)))]);
        }
        A.poly(g, sq, A.alpha(T.muted, 0.8), 1.6, [5, 4]);
        A.poly(g, st, T.analog, 2.6);
        // tangent at Q
        const span = (xr[1] - xr[0]) * 0.22;
        A.poly(g, [[X(VGSQ - span), Y(res.IDQ - res.gm * span)], [X(VGSQ + span), Y(res.IDQ + res.gm * span)]], T.accent, 1.8, [6, 4]);
        // swept part of the curve
        const vLo = Math.min(VGSQ - vgs, d.gateMax), vHi = Math.min(VGSQ + vgs, d.gateMax);
        const sw = [];
        for (let s = 0; s <= 40; s++) { const v = vLo + (s / 40) * (vHi - vLo); sw.push([X(v), Y(idOf(v))]); }
        A.poly(g, sw, A.alpha(T.analog, 0.4), 8);
        g.restore();
        // markers on the axes
        if (device === 'jfet') {
          D.label(g, 'gate conducts', X(xr[1]), P.y - 9, { size: 9.5, color: T.bad, align: 'right' });
          D.dot(g, X(0), Y(d.IDSS), 3.5, T.muted);
          D.label(g, 'I_{DSS}', X(0) - 6, Y(d.IDSS) - 9, { size: 10, align: 'right', color: T.muted, bg: A.alpha(T.simBg, 0.8), pad: 1 });
          D.label(g, 'V_{GS(off)}', X(d.Voff) + 3, P.y + P.h - 10, { size: 10, color: T.muted, bg: A.alpha(T.simBg, 0.8), pad: 1 });
        } else {
          D.label(g, 'V_{T}', X(d.Vt) + 3, P.y + P.h - 10, { size: 10, color: T.muted, bg: A.alpha(T.simBg, 0.8), pad: 1 });
        }
        if (Math.abs(res.gm * RD) > 0) {
          const lx = VGSQ + span * 0.75;
          D.label(g, 'slope g_m', X(lx) + 6, Y(res.IDQ + res.gm * span * 0.75) + 10, { size: 10, bold: true, color: T.accent, bg: A.alpha(T.simBg, 0.8), pad: 1 });
        }
        D.dot(g, X(VGSQ), Y(res.IDQ), 5.5, T.warn);
        D.label(g, 'Q', X(VGSQ) - 9, Y(res.IDQ) - 10, { size: 12, bold: true, color: T.warn, align: 'right' });
        const vNow = Math.min(at(ph, 'vg'), d.gateMax), iNow = at(ph, 'id');
        const clipNow = vNow <= d.Vt || VDD - iNow * RD < vNow - d.Vt;
        const col = clipNow ? T.bad : T.analog;
        g.save();
        g.shadowColor = col;
        g.shadowBlur = 10;
        D.dot(g, X(vNow), Y(iNow), 6, col);
        g.restore();
        D.dot(g, X(vNow), Y(iNow), 2.4, T.simBg);
        AK.dashed(g, X(vNow), Y(iNow), X(vNow), L.Vp.y, A.alpha(T.analog, 0.55), [3, 3], 1.1);
        AK.dashed(g, X(vNow), Y(iNow), L.Ip.x, Y(iNow), A.alpha(T.accent, 0.55), [3, 3], 1.1);

        // input v_gs(t): time runs downward
        const V = L.Vp;
        sub(T, V, '');
        AK.dashed(g, X(VGSQ), V.y + 3, X(VGSQ), V.y + V.h - 3, A.alpha(T.warn, 0.7), [4, 4], 1.1);
        const pv = [];
        for (let s = 0; s <= 120; s++) {
          const f = s / 120;
          pv.push([X(VGSQ + vgs * Math.sin(ph - f * Math.PI * 4)), V.y + 5 + f * (V.h - 10)]);
        }
        g.save();
        g.beginPath();
        g.rect(P.x, V.y, P.w, V.h);
        g.clip();
        A.poly(g, pv, T.analog, 2.2);
        g.restore();
        D.label(g, 'input v_{gs}', V.x + 7, V.y + 12, { size: 10.5, bold: true, color: T.analog, bg: A.alpha(T.panel, 0.85), pad: 1 });
        D.label(g, 'time ↓', V.x + V.w - 7, V.y + V.h - 10, { size: 9.5, color: T.muted, align: 'right' });

        // drain current i_d(t): time runs to the right
        const I = L.Ip;
        sub(T, I, '');
        AK.dashed(g, I.x + 3, Y(res.IDQ), I.x + I.w - 3, Y(res.IDQ), A.alpha(T.warn, 0.7), [4, 4], 1.1);
        const pi = [];
        for (let s = 0; s <= 100; s++) {
          const f = s / 100;
          pi.push([I.x + 5 + f * (I.w - 10), Y(at(ph - (1 - f) * Math.PI * 4, 'id'))]);
        }
        A.poly(g, pi, T.accent, 2.2);
        D.label(g, 'i_{D}', I.x + 7, I.y + 12, { size: 11, bold: true, color: T.accent });
        D.label(g, 'time →', I.x + I.w - 7, I.y + 12, { size: 9.5, color: T.muted, align: 'right' });
        const imax = Math.max(...res.wave.map((w) => w.id)), imin = Math.min(...res.wave.map((w) => w.id));
        D.label(g, 'Δi_{D} = ' + EL.util.sig((imax - imin) * 1e3, 3) + ' mA pp', I.x + I.w / 2, I.y + I.h + 14, { size: 10, align: 'center', mono: true, color: T.ink });
      }

      /* ------------------------------------------------------------ schematic */
      function drawSchematic(T, s) {
        AK.panel(g, s.x, s.y, s.w, s.h, { title: 'CIRCUIT' });
        const cx = s.x + s.w / 2;
        const yR = s.y + 34, yG = s.y + s.h - 16;
        const fy = yR + (yG - yR) * 0.47; // a little above the middle, so R_G and V_GG both fit below the gate
        const fx = Math.min(cx + 10, s.x + s.w - 120);
        const pins = A.fet(g, fx, fy, 15, T, { type: device });
        const xd = pins.d[0];
        const yDn = pins.d[1] - 8;
        const xgN = pins.g[0] - 44;
        const xGen = Math.max(s.x + 30, xgN - 120);
        const xOut = Math.min(s.x + s.w - 24, xd + 96);
        // multimeter: DC at the Q-point plus the rms of the signal (the FET is painted by the amp kit, which the meter cannot see; R_G has no
        // value here, so its current is not given)
        const acD = A.dcac(res.wave, (w) => w.vds).ac, acI = A.dcac(res.wave, (w) => w.id).ac;
        const acG = A.dcac(res.wave, (w) => w.vg).ac;
        // rail and ground
        D.wire(g, [[xd - 20, yR], [xd, yR]], { v: VDD, vac: 0 });
        // the multimeter cannot see A.fet or the +V_DD terminal: the DC current out of each lead (no gate current)
        D.meterPin(g, xd - 20, yR, { i: res.IDQ });
        D.meterPin(g, pins.d[0], pins.d[1], { i: -res.IDQ });
        D.meterPin(g, pins.s[0], pins.s[1], { i: res.IDQ });
        D.meterPin(g, pins.g[0], pins.g[1], { i: 0 });
        D.label(g, '+' + VDD + ' V', xd - 24, yR - 6, { size: 11, bold: true, color: T.pos, align: 'right' });
        D.wire(g, [[xGen, yG], [xd, yG]]);
        D.ground(g, xd, yG + 8);
        // drain resistor and output
        D.resistor(g, xd, yR, xd, yDn, { len: Math.min(30, (yDn - yR) * 0.7), ohms: RD, v: res.IDQ * RD, i: res.IDQ, vac: acI * RD, iac: acI });
        S.sideLabel(g, xd - 4, (yR + yDn) / 2 + 4, 'R_D', EL.util.ohm(RD), -1, T);
        D.wire(g, [[xd, yDn], [xd, pins.d[1]]], { v: res.VDSQ, vac: acD });
        D.dot(g, xd, yDn, 3);
        const c2 = (xd + xOut) / 2 + 10;
        D.wire(g, [[xd, yDn], [c2 - 3, yDn]], { v: res.VDSQ, vac: acD });
        D.capacitor(g, c2 - 3, yDn, c2 + 3, yDn, { gap: 6, plate: 10, v: res.VDSQ, vac: 0, i: 0, iac: 0 });
        D.wire(g, [[c2 + 3, yDn], [xOut, yDn]], { v: 0, vac: acD });
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = T.wire;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(xOut, yDn, 4, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
        D.label(g, 'v_{out}', xOut, yDn + 16, { size: 11, bold: true, align: 'center', color: T.ink });
        // source to ground
        D.wire(g, [[xd, pins.s[1]], [xd, yG]]);
        D.dot(g, xd, yG, 3);
        // gate: generator, C1, R_G and V_GG
        const yg = pins.g[1];
        D.wire(g, [[xgN, yg], [pins.g[0], yg]], { v: VGSQ, vac: acG });
        D.dot(g, xgN, yg, 3);
        const c1 = (xGen + xgN) / 2;
        D.wire(g, [[xGen, yg], [c1 - 3, yg]], { v: 0, vac: acG });
        D.capacitor(g, c1 - 3, yg, c1 + 3, yg, { gap: 6, plate: 10, v: -VGSQ, vac: 0 });
        D.wire(g, [[c1 + 3, yg], [xgN, yg]], { v: VGSQ, vac: acG });
        D.label(g, 'C_1', c1, yg - 21, { size: 10.5, bold: true, align: 'center' });
        const gy = (yg + yG) / 2;
        D.wire(g, [[xGen, yg], [xGen, gy - 12]]);
        D.wire(g, [[xGen, gy + 12], [xGen, yG]]);
        A.gen(g, xGen, gy, 12, T);
        D.label(g, 'v_{gs}', xGen - 17, gy, { size: 11, bold: true, align: 'right' });
        // R_G in the upper half of the gate branch, the bias battery V_GG in the lower half; labels to the left, clear of both
        const yb = yg + (yG - yg) * 0.48;
        const lx = xgN - (D.realParts(g) ? 28 : 22);
        D.resistor(g, xgN, yg, xgN, yb, { len: Math.min(24, (yb - yg) * 0.75), v: 0, vac: acG });
        D.label(g, 'R_G', lx + 8, (yg + yb) / 2, { size: 10.5, bold: true, align: 'right' });
        D.battery(g, xgN, yb, xgN, yG - 4, { flip: VGSQ < 0, volts: Math.abs(VGSQ), i: 0 });
        D.wire(g, [[xgN, yG - 4], [xgN, yG]]);
        D.dot(g, xgN, yG, 3);
        const ym = (yb + yG - 4) / 2;
        D.label(g, 'V_{GG}', lx, ym - 7, { size: 10.5, bold: true, align: 'right', color: T.warn });
        D.label(g, (VGSQ < 0 ? '−' : '') + Math.abs(VGSQ).toFixed(1) + ' V', lx, ym + 7, { size: 10, mono: true, align: 'right', color: T.warn });
        // drain current flow
        if (res.IDQ > 1e-6) D.flow(g, [[xd, yR], [xd, pins.d[1]]], ph * (3 + res.IDQ * 2500), { spacing: 20, r: 2.8 });
      }

      /* ------------------------------------------------------------ scope */
      function drawScope(T, b) {
        AK.panel(g, b.x, b.y, b.w, b.h, { title: 'OSCILLOSCOPE · AC coupled', fill: T.dark ? '#141b2b' : '#dfe3ea' });
        const r = { x: b.x + 10, y: b.y + 24, w: b.w - 20, h: b.h - 24 - 30 };
        const v1 = A.niceCeil(Math.max(vgs, 1e-3) / 3.2);
        const vo = Math.max(...res.wave.map((w) => Math.abs(w.vds - res.VDSQ)), 1e-3);
        const v2 = A.niceCeil(vo / 3.2);
        D.scope(g, r, {
          divX: 10, divY: 8, tSpan: 2, t0: 0,
          traces: [
            { fn: (t) => at(t * Math.PI * 2, 'vg') - VGSQ, color: T.trace1, vPerDiv: v1, label: 'CH1 v_{gs}' },
            { fn: (t) => at(t * Math.PI * 2, 'vds') - res.VDSQ, color: T.trace2, vPerDiv: v2, label: 'CH2 v_{out}' },
          ],
        });
        if (res.clip !== 'none') {
          const txt = res.clip === 'cutoff' ? 'CLIPPING · cutoff' : res.clip === 'ohmic' ? 'CLIPPING · ohmic region' : 'CLIPPING · both';
          D.label(g, txt, r.x + r.w / 2, r.y + r.h - 12, { align: 'center', size: 10.5, mono: true, bold: true, color: T.bad, bg: 'rgba(0,0,0,0.55)', pad: 3 });
        }
        const yb = r.y + r.h + 14;
        const bg = T.dark ? T.scopeBg : A.alpha(T.scopeBg, 0.92);
        const w1 = D.label(g, 'CH1 ' + ctx.fmt(v1, 'V') + '/div', r.x, yb, { size: 10.5, mono: true, bold: true, color: T.trace1, bg, pad: 3 });
        D.label(g, 'CH2 ' + ctx.fmt(v2, 'V') + '/div', r.x + w1 + 14, yb, { size: 10.5, mono: true, bold: true, color: T.trace2, bg, pad: 3 });
      }

      /* ------------------------------------------------------------ narration */
      function narrate() {
        let note;
        const gT = EL.util.sig(res.gainTheory, 3);
        if (res.gate) note = '**Gate forward-biased.** On the positive peaks $V_{GS}$ goes above 0 V and the JFET’s gate–channel junction starts to conduct: the input impedance collapses and the curve stops at about +0.5 V. Bias more negatively or reduce the input.';
        else if (res.qOhmic) note = '**Q-point in the ohmic region.** $I_D R_D$ is so large that the drain voltage has fallen below $V_{GS} - V_{T}$; the FET behaves like a resistor and the gain collapses. Use a smaller $R_D$ or a lower bias.';
        else if (res.clip === 'both') note = '**Clipping at both ends.** The input is too large for this stage: on the negative peaks the channel closes ($i_D = 0$, the **top** of $v_{out}$ sticks at $V_{DD}$), and on the positive peaks the drain falls into the ohmic region (the **bottom** flattens). Reduce $v_{gs}$.';
        else if (res.clip === 'cutoff') note = '**Clipping at cutoff.** On the negative input peaks $V_{GS}$ drops below ' + (device === 'jfet' ? '$V_{GS(off)}$' : 'the threshold $V_T$') + ': the channel closes, $i_D = 0$ and the output sticks at $V_{DD}$ — the **top** of $v_{out}$ is flat.';
        else if (res.clip === 'ohmic') note = '**Clipping in the ohmic region.** On the positive peaks the drain falls below $V_{GS} - V_T$; the current can no longer rise as the square law says, so the **bottom** of $v_{out}$ flattens.';
        else if (res.asym > 0.08) note = '**Square-law distortion.** The curve gets steeper as $V_{GS}$ rises, so the positive half of $v_{gs}$ produces a bigger current change than the negative half (asymmetry ' + Math.round(res.asym * 100) + ' %). Keep $v_{gs}$ small compared with $V_{GS} - V_T$ for a clean output.';
        else note = '**Small-signal operation.** The swing stays on a nearly straight piece of the curve, so $i_d = g_m v_{gs}$ with $g_m$ = ' + ctx.fmt(res.gm, 'S') + ', and $v_{out} = -g_m R_D\\, v_{gs}$: gain ≈ ' + gT + ', inverted. Raising the bias increases $g_m$ (and the gain).';
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }
      }

      /* ------------------------------------------------------------ loop */
      const roI = ctx.readout('$I_{DQ}$');
      const roV = ctx.readout('$V_{DSQ}$');
      const roG = ctx.readout('$g_m$ at Q', { color: 'var(--c-accent)' });
      const roA = ctx.readout('Gain $|v_{out}/v_{gs}|$');
      const roT = ctx.readout('$g_m R_D$');
      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        if (dt > 0) ph += dt * Math.PI * 2 * 0.35;
        c.clear();
        const L = layout();
        drawTransfer(T, L);
        drawSchematic(T, L.sch);
        drawScope(T, L.sc);
        roI.set(ctx.fmt(res.IDQ, 'A'));
        roV.set(res.VDSQ.toFixed(2) + ' V');
        roG.set(ctx.fmt(res.gm, 'S'));
        roA.set(EL.util.sig(res.gain, 3) + (res.clip !== 'none' ? ' (clipped)' : ''));
        roT.set(EL.util.sig(res.gainTheory, 3));
        narrate();
      });
      ctx.playbar(loop, { reset: () => { ph = 0; } });

      /* ------------------------------------------------------------ controls */
      const fmtQ = (v) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + ' V';
      const segD = ctx.segmented({ label: 'Device', options: [['jfet', 'JFET'], ['emos', 'E-MOSFET']], value: device, onChange: (v) => { setDevice(v); compute(); loop.redraw(); } });
      const sQ = ctx.slider({ label: 'Gate bias $V_{GSQ}$', min: d.q[0], max: d.q[1], step: 0.1, value: VGSQ, fmt: fmtQ, onInput: (v) => { VGSQ = clampQ(v); compute(); loop.redraw(); } });
      const sA = ctx.slider({ label: 'Input $v_{gs}$ (peak)', min: 0, max: 1.5, step: 0.05, value: vgs, fmt: (v) => ctx.fmt(v, 'V'), onInput: (v) => { vgs = v; compute(); loop.redraw(); } });
      const selRD = ctx.select({ label: 'Drain resistor $R_D$', options: RDS.map((v) => [v, EL.util.ohm(v)]), value: RD, onChange: (v) => { RD = Number(v); compute(); loop.redraw(); } });

      function setDevice(v) {
        if (v === device) return;
        device = v === 'emos' ? 'emos' : 'jfet';
        d = DEV[device];
        VGSQ = d.q0;
        sQ.input.min = d.q[0];
        sQ.input.max = d.q[1];
        sQ.set(VGSQ);
      }
      VGSQ = clampQ(VGSQ);
      sQ.set(VGSQ);
      compute();
      return {
        state,
        set(p) {
          if (p.device) { setDevice(p.device); segD.set(device); }
          if (p.VGSQ != null) { VGSQ = clampQ(Number(p.VGSQ)); sQ.set(VGSQ); }
          if (p.vgs != null) { vgs = A.clamp(Number(p.vgs), 0, 1.5); sA.set(vgs); }
          if (p.RD != null) { RD = RDS[A.nearestIndex(RDS, Number(p.RD))]; selRD.input.value = String(RD); }
          compute();
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
