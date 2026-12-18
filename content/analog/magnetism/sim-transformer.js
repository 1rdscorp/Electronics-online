/* Magnetism & Electromagnetism — transformer-inside (bench for the transformer-lab).
 * An AC source drives the primary of a laminated-core transformer; the secondary feeds a load.
 * Ideal model: V2 = V1·Ns/Np, I1 = I2·Ns/Np. Real model: the usual equivalent circuit with winding
 * resistance, leakage reactance, magnetizing inductance and a core-loss resistance, solved with phasors.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.magKit;
  const C = K.C;
  const TAU = Math.PI * 2;
  const CORE_A = 5e-4; // m² core cross-section: 0.9 T peak with 120 V, 60 Hz on 1000 turns
  const B_SAT = 1.5; // T

  function niceCeil(x) {
    if (!(x > 0) || !isFinite(x)) return 1;
    const e = Math.floor(Math.log10(x));
    for (const m of [1, 2, 5, 10]) {
      const v = Number((m * Math.pow(10, e)).toPrecision(3));
      if (v >= x * 0.9999) return v;
    }
    return 10 * Math.pow(10, e);
  }

  /** Solve the transformer. Returns rms magnitudes (and phases) for the meters. */
  function solve(V1, f, Np, Ns, RL, real) {
    const a = Np / Ns;
    const open = !(RL > 0) || !isFinite(RL);
    const Bpk = (V1 * Math.SQRT2) / (TAU * f * Np * CORE_A);
    if (!real) {
      const V2 = V1 / a;
      const I2 = open ? 0 : V2 / RL;
      const I1 = I2 / a;
      return { a, V1, I1, V2, I2, ph1: 0, ph2: 0, Pin: V1 * I1, Pout: V2 * I2, Pcu: 0, Pcore: 0, Zin: open ? Infinity : a * a * RL, Bpk, Imag: 0 };
    }
    const w = TAU * f;
    const R1 = 4e-6 * Np * Np;
    const R2 = 4e-6 * Ns * Ns;
    const X1 = w * 1e-9 * Np * Np;
    const X2 = w * 1e-9 * Ns * Ns;
    const sat = 1 + Math.pow(Bpk / 1.6, 10); // the core runs out of permeability above about 1.6 T
    const Xm = (w * (Np * Np)) / 60000 / sat; // magnetizing inductance Np²/60000 H: about 19 mA at 120 V, 60 Hz, 1000 turns
    const Rc = 30000 * Math.pow(Np / 1000, 2);
    const Zm = C.par(C.of(Rc, 0), C.of(0, Xm));
    const Z1 = C.of(R1, X1);
    const Vs = C.of(V1, 0);
    let Zin;
    let Z2r = null;
    if (open) Zin = C.add(Z1, Zm);
    else {
      Z2r = C.scale(C.of(R2 + RL, X2), a * a);
      Zin = C.add(Z1, C.par(Zm, Z2r));
    }
    const I1 = C.div(Vs, Zin);
    const E1 = C.sub(Vs, C.mul(I1, Z1));
    let I2 = C.of(0, 0);
    let V2 = C.scale(E1, 1 / a);
    if (!open) {
      const I2r = C.div(E1, Z2r);
      I2 = C.scale(I2r, a);
      V2 = C.scale(I2, RL);
    }
    const Pin = C.mul(Vs, C.of(I1.re, -I1.im)).re;
    const Pout = open ? 0 : C.abs(I2) * C.abs(I2) * RL;
    const Pcu = C.abs(I1) * C.abs(I1) * R1 + C.abs(I2) * C.abs(I2) * R2;
    const Pcore = (C.abs(E1) * C.abs(E1)) / Rc;
    const Imag = C.abs(C.div(E1, Zm));
    return {
      a, V1, I1: C.abs(I1), V2: C.abs(V2), I2: C.abs(I2), ph1: C.arg(I1), ph2: C.arg(V2), phI2: C.arg(I2),
      Pin, Pout, Pcu, Pcore, Zin: C.abs(Zin), Bpk, Imag,
    };
  }

  EL.sim('transformer-inside', {
    title: 'Inside a transformer',
    kind: 'bench',
    category: 'analog',
    subcategory: 'ac-circuits',
    description: 'Two windings on one laminated iron core. Choose the turns, the supply and the load; read the voltages, currents and powers on both sides, and compare an ideal transformer with a real one that has losses.',
    howto:
      '* The changing current in the **primary** sets up an alternating flux in the core (violet). The same flux passes through the **secondary**, so every turn of both windings has the same voltage induced in it.\n' +
      '* So $V_s/V_p = N_s/N_p$. Change $N_s$ and watch V2; add a load and watch **both** currents.\n' +
      '* **Ideal** ignores all losses: power in = power out. **Real** adds winding resistance, core losses and the magnetizing current.\n' +
      '* Too few primary turns for the supply and the core **saturates** — see the flux-density readout.',
    defaults: { V: 120, f: 60, Np: 1000, Ns: 100, RL: 10, model: 'ideal' },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 700 ? Math.round(((w - 8) / 560) * 352 + 250) : Math.round(K.clamp(w * 0.36, 390, 470))) });
      const g = c.g;
      const NPS = [250, 500, 1000, 2000];
      const NSS = [10, 25, 50, 100, 200, 500, 1000, 2000, 4000];
      const RLS = [['open', 'open circuit'], [1000, '1 kΩ'], [100, '100 Ω'], [47, '47 Ω'], [10, '10 Ω'], [8, '8 Ω (loudspeaker)'], [1, '1 Ω']];
      let V1 = Number(params.V);
      let f = Number(params.f);
      let Np = Number(params.Np);
      let Ns = Number(params.Ns);
      let RL = params.RL === 'open' ? Infinity : Number(params.RL);
      let real = params.model === 'real';
      let ph = 0;
      let flowPh = 0;
      let res = solve(V1, f, Np, Ns, RL, real);
      let lastNote = '';

      function layout() {
        const W = c.W;
        const H = c.H;
        if (W >= 700) {
          const pw = W * 0.6;
          const s = Math.min((pw - 12) / 560, (H - 12) / 352);
          return { wide: true, s, ox: 6 + (pw - 12 - 560 * s) / 2, oy: 6 + (H - 12 - 352 * s) / 2, scope: { x: pw + 6, y: 26, w: W - pw - 12, h: H - 60 } };
        }
        const s = (W - 8) / 560;
        const fh = 352 * s + 8;
        return { wide: false, s, ox: 4, oy: 4, scope: { x: 6, y: fh + 22, w: W - 12, h: H - fh - 54 } };
      }

      function draw(dt) {
        const T = ctx.theme();
        res = solve(V1, f, Np, Ns, RL, real);
        const Lo = layout();
        const s = Lo.s;
        const X = (x) => Lo.ox + x * s;
        const Y = (y) => Lo.oy + y * s;
        const P = (x, y) => [X(x), Y(y)];
        const fs = (n) => Math.max(10, Math.min(n * s * 1.05, n * 1.1));
        c.clear();
        ph += (dt || 0) * TAU * 0.4;
        const open = !isFinite(RL);

        // ---- core (laminated): outer x 200..360, y 40..260, window x 240..320, y 80..220
        const ironCol = T.dark ? '#6f7786' : '#9aa1ad';
        g.save();
        g.fillStyle = ironCol;
        g.beginPath();
        g.rect(X(200), Y(40), 160 * s, 220 * s);
        g.rect(X(240), Y(80), 80 * s, 140 * s);
        g.fill('evenodd');
        // lamination seams
        g.strokeStyle = K.alpha(T.dark ? '#000000' : '#ffffff', 0.22);
        g.lineWidth = 1;
        for (let k = 1; k < 10; k++) {
          const y = 40 + k * 4;
          g.beginPath();
          g.moveTo(X(200), Y(y));
          g.lineTo(X(360), Y(y));
          g.stroke();
          g.beginPath();
          g.moveTo(X(200), Y(260 - k * 4));
          g.lineTo(X(360), Y(260 - k * 4));
          g.stroke();
        }
        g.strokeStyle = K.alpha(T.ink, 0.45);
        g.beginPath();
        g.rect(X(200), Y(40), 160 * s, 220 * s);
        g.rect(X(240), Y(80), 80 * s, 140 * s);
        g.stroke();
        g.restore();
        D.label(g, 'laminated iron core', X(280), Y(271), { align: 'center', size: fs(10.5), color: T.muted });

        // ---- flux in the core (alternating)
        const fk = Math.min(1, res.Bpk / B_SAT);
        const fl = -Math.cos(ph); // flux lags the applied voltage by 90°
        const fpath = [P(220, 150), P(220, 60), P(340, 60), P(340, 240), P(220, 240), P(220, 150)];
        g.save();
        g.strokeStyle = K.alpha(T.field, 0.25 + 0.65 * fk * Math.abs(fl));
        g.lineWidth = 2;
        g.setLineDash([7, 5]);
        g.lineDashOffset = 0;
        g.beginPath();
        fpath.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.stroke();
        g.restore();
        if (Math.abs(fl) > 0.15) {
          const fc = K.alpha(T.field, 0.4 + 0.6 * fk * Math.abs(fl));
          const dir = fl > 0 ? 1 : -1;
          [[P(250, 60), P(310, 60)], [P(340, 120), P(340, 180)], [P(310, 240), P(250, 240)]].forEach((seg) => K.arrowAlong(g, dir > 0 ? seg : [seg[1], seg[0]], 0.5, fc, 9));
        }
        K.tag(g, 'Φ', X(280), Y(60), { align: 'center', size: fs(12), bold: true, color: T.field });

        // ---- windings
        const turnsDrawn = (n) => Math.round(K.clamp(3 + 2.2 * Math.log2(n / 10), 3, 18));
        const winding = (x0, x1, n, y0, y1) => {
          const m = turnsDrawn(n);
          const dy = (y1 - y0) / m;
          g.save();
          g.lineCap = 'round';
          for (let k = 0; k < m; k++) {
            const y = y0 + (k + 0.5) * dy;
            g.strokeStyle = K.mix(T.copper, '#000000', 0.25);
            g.lineWidth = Math.max(2.2, Math.min(4.5, dy * s * 0.55));
            g.beginPath();
            g.moveTo(X(x0), Y(y - dy * 0.3));
            g.lineTo(X(x1), Y(y + dy * 0.3));
            g.stroke();
            g.strokeStyle = T.copper;
            g.lineWidth = Math.max(1.4, Math.min(3.2, dy * s * 0.38));
            g.stroke();
          }
          g.restore();
        };
        winding(192, 248, Np, 92, 208);
        winding(312, 368, Ns, 92, 208);

        // ---- primary circuit
        const lampless = { spacing: 18, r: 2.6 };
        D.wire(g, [P(194, 96), P(130, 96)]);
        D.wire(g, [P(90, 96), P(50, 96), P(50, 124)]);
        D.wire(g, [P(50, 176), P(50, 204), P(194, 204)]);
        // rms values for the multimeter, from the solved transformer (the windings are drawn here, so the
        // two sides are separate circuits: each part carries its own values)
        D.acSource(g, X(50), Y(124), X(50), Y(176), { r: Math.max(11, 17 * s), vac: V1, iac: res.I1 });
        D.wire(g, [P(160, 96), P(160, 132)]);
        D.wire(g, [P(160, 168), P(160, 204)]);
        D.dot(g, X(160), Y(96), 3, T.wire);
        D.dot(g, X(160), Y(204), 3, T.wire);
        const mr = Math.max(10, 14 * s);
        D.meterSymbol(g, X(110), Y(96), 'A', { r: mr, iac: res.I1 });
        D.meterSymbol(g, X(160), Y(150), 'V', { r: mr, vac: V1, iac: 0 });
        D.label(g, 'A1', X(110), Y(96) - mr - 9, { align: 'center', size: fs(11), bold: true, color: T.ink });
        // beside the meter if there is room before the winding, otherwise above it on the left of the wire
        if (X(192) - (X(160) + mr + 4) >= 20) D.label(g, 'V1', X(160) + mr + 4, Y(150), { size: fs(11), bold: true, color: T.ink });
        else D.label(g, 'V1', X(160) - 5, Y(150) - mr - 7, { align: 'right', size: fs(11), bold: true, color: T.ink });
        D.label(g, V1 + ' V', X(50) + Math.max(11, 17 * s) + 5, Y(142), { size: fs(11.5), bold: true, color: T.ink });
        D.label(g, f + ' Hz', X(50) + Math.max(11, 17 * s) + 5, Y(160), { size: fs(10.5), color: T.muted });
        // ---- secondary circuit
        D.wire(g, [P(366, 96), P(435, 96)]);
        D.wire(g, [P(475, 96), P(520, 96), P(520, 118)]);
        D.wire(g, [P(520, 182), P(520, 204), P(366, 204)]);
        D.wire(g, [P(400, 96), P(400, 132)]);
        D.wire(g, [P(400, 168), P(400, 204)]);
        D.dot(g, X(400), Y(96), 3, T.wire);
        D.dot(g, X(400), Y(204), 3, T.wire);
        D.meterSymbol(g, X(455), Y(96), 'A', { r: mr, iac: res.I2 });
        D.meterSymbol(g, X(400), Y(150), 'V', { r: mr, vac: res.V2, iac: 0 });
        D.label(g, 'A2', X(455), Y(96) - mr - 9, { align: 'center', size: fs(11), bold: true, color: T.ink });
        D.label(g, 'V2', X(400) + mr + 4, Y(150), { size: fs(11), bold: true, color: T.ink });
        if (open) {
          D.dot(g, X(520), Y(118), 3.5, T.wire);
          D.dot(g, X(520), Y(182), 3.5, T.wire);
          D.label(g, 'open', X(520), Y(150), { align: 'center', size: fs(10.5), color: T.muted });
        } else {
          D.resistor(g, X(520), Y(118), X(520), Y(182), { len: 44 * s, ohms: RL, vac: res.V2, iac: res.I2 });
          const lab = RL === 8 ? '8 Ω' : ctx.fmt(RL, 'Ω');
          D.label(g, lab, X(520) - 10 * s - 6, Y(150), { align: 'right', size: fs(11.5), bold: true, color: T.ink });
          D.label(g, 'load', X(520) - 10 * s - 6, Y(166), { align: 'right', size: fs(10), color: T.muted });
        }
        // currents moving with the instantaneous value
        const i1n = res.I1 > 0 ? Math.sin(ph + (res.ph1 || 0)) : 0;
        const i2n = res.I2 > 0 ? Math.sin(ph + (res.phI2 || res.ph2 || 0)) : 0;
        flowPh += (dt || 0) * 70;
        if (res.I1 > 1e-4 && Math.abs(i1n) > 0.12) {
          const d = i1n > 0 ? 1 : -1;
          D.flow(g, [P(50, 124), P(50, 96), P(194, 96)], flowPh, Object.assign({ dir: d }, lampless));
          D.flow(g, [P(194, 204), P(50, 204), P(50, 176)], flowPh, Object.assign({ dir: d }, lampless));
        }
        if (res.I2 > 1e-4 && Math.abs(i2n) > 0.12) {
          const d = i2n > 0 ? 1 : -1;
          D.flow(g, [P(366, 96), P(520, 96), P(520, 118)], flowPh, Object.assign({ dir: d }, lampless));
          D.flow(g, [P(520, 182), P(520, 204), P(366, 204)], flowPh, Object.assign({ dir: d }, lampless));
        }
        // winding labels and the ratio
        D.label(g, (Lo.wide ? 'primary ' : '') + 'N_p = ' + Np, X(206), Y(290), { align: 'center', size: fs(11.5), bold: true, color: T.ink });
        D.label(g, (Lo.wide ? 'secondary ' : '') + 'N_s = ' + Ns, X(360), Y(290), { align: 'center', size: fs(11.5), bold: true, color: T.ink });
        const rTxt = Np >= Ns ? EL.util.sig(Np / Ns, 3) + ' : 1 step-down' : '1 : ' + EL.util.sig(Ns / Np, 3) + ' step-up';
        D.label(g, rTxt, X(280), Y(22), { align: 'center', size: fs(11.5), bold: true, color: T.ink });
        if (res.Bpk > B_SAT) K.tag(g, 'core saturating: B = ' + EL.util.sig(res.Bpk, 2) + ' T', X(280), Y(150), { align: 'center', size: fs(10.5), bold: true, color: T.bad });

        // ---- meters row
        const mw = 124;
        const gap = (560 - 4 * mw) / 3;
        const meters = [
          [Lo.wide ? 'V1 (primary)' : 'V1', ctx.fmt(res.V1, 'V')],
          [Lo.wide ? 'A1 (primary)' : 'A1', ctx.fmt(res.I1, 'A')],
          [Lo.wide ? 'V2 (secondary)' : 'V2', ctx.fmt(res.V2, 'V')],
          [Lo.wide ? 'A2 (secondary)' : 'A2', ctx.fmt(res.I2, 'A')],
        ];
        meters.forEach(([cap, txt], k) => K.dmm(g, X(k * (mw + gap)), Y(304), mw * s, 46 * s, cap, txt, { capSize: fs(9.5) }));

        drawScope(T, Lo.scope);
        roR.set(Np >= Ns ? EL.util.sig(Np / Ns, 3) + ' : 1' : '1 : ' + EL.util.sig(Ns / Np, 3));
        roPi.set(ctx.fmt(res.Pin, 'W'));
        roPo.set(ctx.fmt(res.Pout, 'W'));
        roE.set(res.Pin > 1e-9 && !open ? EL.util.sig((100 * res.Pout) / res.Pin, 3) + ' %' : '—');
        roZ.set(isFinite(res.Zin) ? ctx.fmt(res.Zin, 'Ω') : 'open (∞)');
        roB.set(EL.util.sig(res.Bpk, 3) + ' T');
        narrate();
      }

      function drawScope(T, r) {
        const w = TAU * f;
        const span = 2 / f;
        const p1 = res.V1 * Math.SQRT2;
        const p2 = res.V2 * Math.SQRT2;
        const pi = res.I1 * Math.SQRT2;
        const d1 = niceCeil(p1 / 1.5);
        const d2 = niceCeil(Math.max(p2, 1e-6) / 1.5);
        const di = niceCeil(Math.max(pi, 1e-9) / 1.2);
        const t0 = 0;
        const ph2 = res.ph2 || 0;
        const phi = res.ph1 || 0;
        D.label(g, 'OSCILLOSCOPE', r.x + 2, r.y - 12, { size: 11, bold: true, color: T.muted });
        const traces = [
          { fn: (t) => p1 * Math.sin(w * t), vPerDiv: d1, offsetDiv: 2.5, color: T.trace1 },
          { fn: (t) => p2 * Math.sin(w * t + ph2), vPerDiv: d2, offsetDiv: -2.5, color: T.trace2 },
        ];
        const nar = r.w < 460;
        const legend = [[(nar ? 'v1 ' : 'v1 (top) ') + ctx.fmt(d1, 'V') + '/div', T.trace1], [(nar ? 'v2 ' : 'v2 (bottom) ') + ctx.fmt(d2, 'V') + '/div', T.trace2]];
        if (pi > 1e-7) {
          traces.push({ fn: (t) => pi * Math.sin(w * t + phi), vPerDiv: di, color: T.trace3, width: 1.6 });
          legend.push([(nar ? 'i1 ' : 'i1 (middle) ') + ctx.fmt(di, 'A') + '/div', T.trace3]);
        }
        g.save();
        D.roundRect(g, r.x, r.y + r.h + 4, r.w, 22, 6);
        g.fillStyle = T.scopeBg;
        g.fill();
        g.restore();
        let lx = r.x + 8;
        const ly = r.y + r.h + 15;
        const lsz = nar ? 10 : 11;
        legend.forEach(([txt, col]) => {
          lx += D.label(g, txt, lx, ly, { size: lsz, mono: true, bold: true, color: col }) + (nar ? 10 : 14);
        });
        const cur = ((ph % (2 * TAU)) / (2 * TAU)) * span;
        D.scope(g, r, { divX: 8, divY: 8, tSpan: span, t0, traces, cursorT: cur, footer: ctx.fmt(span / 8, 's') + '/div' });
      }

      function narrate() {
        const open = !isFinite(RL);
        let n;
        if (res.Bpk > B_SAT) n = '**Too few primary turns for this supply.** The flux density would need to reach ' + EL.util.sig(res.Bpk, 2) + ' T, but iron saturates at about 1.5 T. ' + (real ? 'The core’s permeability collapses and the primary draws a magnetizing current of ' + ctx.fmt(res.Imag, 'A') + ', far more than a core with enough turns would need — a transformer run like this overheats or blows its fuse.' : 'A real core would saturate and draw a huge current; switch to **Real** to see it.');
        else if (open && !real) n = '**No load:** the secondary has its voltage (' + ctx.fmt(res.V2, 'V') + ' = ' + V1 + ' V × ' + Ns + '/' + Np + ') but no current flows, so an ideal transformer draws **no** primary current at all.';
        else if (open) n = '**No load, real transformer:** a small **magnetizing current** (' + ctx.fmt(res.I1, 'A') + ') still flows to set up the flux, and the core losses (' + ctx.fmt(res.Pcore, 'W') + ') are supplied even when nothing is connected.';
        else if (!real) n = '**Ideal transformer.** V2 = V1 × Ns/Np = ' + ctx.fmt(res.V2, 'V') + '. The load draws ' + ctx.fmt(res.I2, 'A') + ', so the primary must supply ' + ctx.fmt(res.I1, 'A') + ' — the currents go the **opposite** way to the voltages, and power in = power out = ' + ctx.fmt(res.Pout, 'W') + '. The source sees the ' + ctx.fmt(RL, 'Ω') + ' load as ' + ctx.fmt(res.Zin, 'Ω') + ' (×' + EL.util.sig(res.a * res.a, 3) + ').';
        else if (res.V2 < (0.9 * V1 * Ns) / Np) n = '**Overloaded.** This load is far too heavy for these windings: V2 has fallen to ' + ctx.fmt(res.V2, 'V') + ' (ideal ' + ctx.fmt((V1 * Ns) / Np, 'V') + '), and ' + ctx.fmt(res.Pcu, 'W') + ' heats the copper for ' + ctx.fmt(res.Pout, 'W') + ' delivered — efficiency ' + EL.util.sig((100 * res.Pout) / Math.max(1e-12, res.Pin), 3) + ' %. A real transformer run like this burns out or blows its fuse. Choose a larger load resistance.';
        else n = '**Real transformer.** Power in ' + ctx.fmt(res.Pin, 'W') + ', power out ' + ctx.fmt(res.Pout, 'W') + ': copper losses ' + ctx.fmt(res.Pcu, 'W') + ' heat the windings and core losses ' + ctx.fmt(res.Pcore, 'W') + ' heat the iron. Efficiency ' + EL.util.sig((100 * res.Pout) / Math.max(1e-12, res.Pin), 3) + ' %. ' + (ctx.fmt(res.V2, 'V') === ctx.fmt((V1 * Ns) / Np, 'V') ? 'V2 is only just below the ideal ' + ctx.fmt((V1 * Ns) / Np, 'V') + ': this light load drops very little voltage in the windings.' : 'V2 is ' + ctx.fmt(res.V2, 'V') + ', a little below the ideal ' + ctx.fmt((V1 * Ns) / Np, 'V') + ', because some voltage is dropped in the windings.');
        if (n !== lastNote) {
          lastNote = n;
          ctx.note(n);
        }
      }

      const loop = ctx.loop((dt) => {
        draw(dt);
        ctx.emit(state());
      });
      ctx.playbar(loop, { reset: () => (ph = 0) });
      const selV = ctx.select({ label: 'Supply', options: [[12, '12 V'], [24, '24 V'], [120, '120 V'], [240, '240 V']], value: V1, onChange: (v) => { V1 = Number(v); loop.redraw(); } });
      const segF = ctx.segmented({ label: 'Frequency', options: [[50, '50 Hz'], [60, '60 Hz']], value: f, onChange: (v) => { f = Number(v); loop.redraw(); } });
      const segNp = ctx.segmented({ label: 'Primary turns Np', options: NPS.map((n) => [n, String(n)]), value: Np, onChange: (v) => { Np = Number(v); loop.redraw(); } });
      const selNs = ctx.select({ label: 'Secondary turns Ns', options: NSS.map((n) => [n, String(n)]), value: Ns, onChange: (v) => { Ns = Number(v); loop.redraw(); } });
      const selL = ctx.select({ label: 'Load', options: RLS, value: isFinite(RL) ? RL : 'open', onChange: (v) => { RL = v === 'open' ? Infinity : Number(v); loop.redraw(); } });
      const segM = ctx.segmented({ label: 'Model', options: [['ideal', 'Ideal'], ['real', 'Real (with losses)']], value: real ? 'real' : 'ideal', onChange: (v) => { real = v === 'real'; loop.redraw(); } });
      const roR = ctx.readout('Turns ratio Np : Ns');
      const roPi = ctx.readout('Power in', { color: 'var(--c-trace1)' });
      const roPo = ctx.readout('Power out', { color: 'var(--c-trace2)' });
      const roE = ctx.readout('Efficiency', { color: 'var(--c-good)' });
      const roZ = ctx.readout('Load seen by the source');
      const roB = ctx.readout('Core flux density', { color: 'var(--c-field)' });

      function state() {
        const r = res;
        return {
          V: V1, f, Np, Ns, RL: isFinite(RL) ? RL : 'open', model: real ? 'real' : 'ideal', ratio: Np / Ns,
          V1: r.V1, I1: r.I1, V2: r.V2, I2: r.I2, Pin: r.Pin, Pout: r.Pout, eff: r.Pin > 1e-9 && isFinite(RL) ? (100 * r.Pout) / r.Pin : null,
          Pcu: r.Pcu, Pcore: r.Pcore, Zin: isFinite(r.Zin) ? r.Zin : null, Bpk: r.Bpk, saturated: r.Bpk > B_SAT,
        };
      }
      return {
        state,
        set(p) {
          if (p.V != null) { V1 = Number(p.V); selV.input.value = String(V1); }
          if (p.f != null) { f = Number(p.f); segF.set(f); }
          if (p.Np != null) { Np = Number(p.Np); segNp.set(Np); }
          if (p.Ns != null) { Ns = Number(p.Ns); selNs.input.value = String(Ns); }
          if (p.RL != null) { RL = p.RL === 'open' ? Infinity : Number(p.RL); selL.input.value = isFinite(RL) ? String(RL) : 'open'; }
          if (p.model) { real = p.model === 'real'; segM.set(real ? 'real' : 'ideal'); }
          loop.redraw();
        },
      };
    },
  });
})();
