/* Network analysis — sim: wheatstone-bridge (bench)
 * A Wheatstone bridge on the bench: two ratio arms, an unknown resistor, a four-decade resistance box
 * and a centre-zero galvanometer (or a millivoltmeter) across the middle. Balance the bridge to measure
 * an unknown, or switch to a strain-gauge or thermistor bridge and watch the small output voltage.
 * Bridge labelling: R1 top-left, Rx bottom-left (node A), R2 top-right, R3 bottom-right (node B).
 * Balance: Rx / R1 = R3 / R2, so Rx = (R1/R2)·R3.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const U = EL.util;
  const K = EL.netKit;

  const R2FIX = 1000; // the ratio arms: R2 fixed, R1 = ratio × R2
  const RATIOS = [0.01, 0.1, 1, 10, 100];
  const UNKNOWNS = { A: 1008.3, B: 4693, C: 22150, D: 82.47 };
  const RG = 100; // galvanometer coil resistance
  const IFS = 50e-6; // galvanometer full scale, each side of zero
  const GAUGE = { R0: 350, GF: 2.0 };
  const NTC = { R25: 10000, beta: 3950 };

  const ratioLabel = (m) => '×' + (m < 1 ? String(m) : String(m));
  const group = (s) => s.replace(/^(\d+)(\d{3})(?=(\.|$))/, '$1 $2');
  /** Exact-looking value of ratio × R3, with as many decimals as the ratio needs. */
  function exactOhm(v, ratio) {
    const dec = Math.max(0, Math.round(-Math.log10(ratio)));
    const s = v.toFixed(dec);
    return group(s) + ' Ω';
  }
  function thermR(Tc) {
    return NTC.R25 * Math.exp(NTC.beta * (1 / (Tc + 273.15) - 1 / 298.15));
  }

  EL.sim('wheatstone-bridge', {
    title: 'Wheatstone bridge bench',
    kind: 'bench',
    category: 'analog',
    subcategory: 'dc-circuits',
    description: 'Balance a Wheatstone bridge with a decade box and a centre-zero galvanometer to measure an unknown resistor, then use the bridge with a strain gauge or a thermistor.',
    howto:
      '* **Unknown R:** pick an unknown and a ratio $R_1/R_2$, then turn the four decades of $R_3$ until the galvanometer needle sits on zero. Then $R_x = (R_1/R_2) \\times R_3$.\n' +
      '* Needle to the **right** means $V_A > V_B$: $R_3$ is too small. Needle to the **left**: $R_3$ is too large. Work from the ×1000 decade down.\n' +
      '* Keep the **shunt** on while you are far from balance so the needle does not slam against the stop; switch it off for the last, fine digits.\n' +
      '* Choose the ratio that uses all four decades: the more digits $R_3$ has, the more precise the result.\n' +
      '* **Strain gauge / Thermistor:** the sensor is $R_x$ and the other three arms are fixed. A millivoltmeter across A–B shows the small output voltage; the plot shows how it follows strain or temperature.',
    defaults: { mode: 'unknown', unknown: 'A', ratio: 1, R3: 500, Vs: 5, detector: 'G', shunt: true, strain: 0, T: 25 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 720 ? 720 : Math.round(Math.min(490, Math.max(430, w * 0.42)))) });
      const g = c.g;
      let mode = ['unknown', 'strain', 'thermistor'].includes(params.mode) ? params.mode : 'unknown';
      let unknown = String(params.unknown || 'A');
      let ratio = RATIOS.includes(Number(params.ratio)) ? Number(params.ratio) : 1;
      let R3 = K.clamp(Math.round(Number(params.R3) || 500), 0, 9999);
      let Vs = K.clamp(Number(params.Vs) || 5, 0.5, 12);
      let detector = params.detector === 'mV' ? 'mV' : 'G';
      let shunt = params.shunt !== false && params.shunt !== 'false';
      let strain = K.clamp(Number(params.strain) || 0, -1000, 1000);
      let Tc = K.clamp(params.T != null ? Number(params.T) : 25, 0, 80);
      let mystery = 0;
      let theta = 0; // needle position (fraction of full scale)
      let omega = 0;
      const ph = [0, 0, 0, 0, 0, 0];

      function newMystery() {
        const rng = U.rng((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
        const e = Math.pow(10, rng.range(Math.log10(20), Math.log10(800000)));
        const p = Math.pow(10, Math.floor(Math.log10(e)) - 3);
        mystery = Math.round(e / p) * p;
      }
      newMystery();

      /* ------------------------------------------------------------ physics */
      function arms() {
        if (mode === 'strain') {
          const R = GAUGE.R0;
          return { R1: R, R2: R, R3: R, Rx: R * (1 + GAUGE.GF * strain * 1e-6) };
        }
        if (mode === 'thermistor') {
          const R = NTC.R25;
          return { R1: R, R2: R, R3: R, Rx: thermR(Tc) };
        }
        const Rx = unknown === 'M' ? mystery : UNKNOWNS[unknown] || UNKNOWNS.A;
        return { R1: ratio * R2FIX, R2: R2FIX, R3: Math.max(R3, 0), Rx };
      }
      function solve(a) {
        a = a || arms();
        const VA0 = (Vs * a.Rx) / (a.R1 + a.Rx);
        const VB0 = a.R3 + a.R2 > 0 ? (Vs * a.R3) / (a.R2 + a.R3) : 0;
        const Vth = VA0 - VB0;
        const RA = K.par(a.R1, a.Rx);
        const RB = K.par(a.R2, a.R3);
        const Rth = RA + RB;
        let Rdet = Infinity;
        let share = 1;
        if (detector === 'G') {
          Rdet = shunt ? RG / 10 : RG; // a shunt of R_G/9 passes 9/10 of the current around the coil
          share = shunt ? 0.1 : 1;
        }
        const Idet = Rdet === Infinity ? 0 : Vth / (Rth + Rdet);
        const VA = VA0 - Idet * RA;
        const VB = VB0 + Idet * RB;
        const IR1 = (Vs - VA) / a.R1;
        const IRx = VA / a.Rx;
        const IR2 = (Vs - VB) / a.R2;
        const IR3 = a.R3 > 0 ? VB / a.R3 : IR2 + Idet;
        const P = [IR1 * IR1 * a.R1, IRx * IRx * a.Rx, IR2 * IR2 * a.R2, a.R3 > 0 ? IR3 * IR3 * a.R3 : 0];
        return { a, VA0, VB0, Vth, Rth, Rdet, Idet, Imeter: Idet * share, VA, VB, IR1, IRx, IR2, IR3, Itot: IR1 + IR2, P, Pmax: Math.max(...P) };
      }
      function deflection(s) {
        return detector === 'G' ? s.Imeter / IFS : 0;
      }
      function state() {
        const s = solve();
        const a = s.a;
        const est = ratio * R3;
        const balanced = mode === 'unknown' && Math.abs(est - a.Rx) <= 0.5 * ratio + 1e-9;
        const defl = deflection(s);
        return {
          mode, unknown, ratio, R1: a.R1, R2: a.R2, R3: a.R3, Rx: a.Rx, RxEst: mode === 'unknown' ? est : a.R3 * (a.R1 / a.R2),
          Vs, VA: s.VA, VB: s.VB, Vout: s.Vth, Vth: s.Vth, Rth: s.Rth, IG: s.Idet, Imeter: s.Imeter, defl,
          pegged: Math.abs(defl) > 1.15, balanced, detector, shunt, strain, Rgauge: mode === 'strain' ? a.Rx : null,
          T: Tc, Rtherm: mode === 'thermistor' ? a.Rx : null, Pmax: s.Pmax, hot: s.Pmax > 0.25,
          Vlin: mode === 'strain' ? (Vs * GAUGE.GF * strain * 1e-6) / 4 : null,
        };
      }

      /* ------------------------------------------------------------ controls */
      const segMode = ctx.segmented({
        label: 'Bridge', value: mode,
        options: [['unknown', 'Unknown R'], ['strain', 'Strain gauge'], ['thermistor', 'Thermistor']],
        onChange: (v) => setMode(v),
      });
      const selU = ctx.select({
        label: 'Unknown', value: unknown,
        options: [['A', 'Unknown A'], ['B', 'Unknown B'], ['C', 'Unknown C'], ['D', 'Unknown D'], ['M', 'Mystery']],
        onChange: (v) => { unknown = v; update(); },
      });
      const btnNew = ctx.button('New mystery', () => { newMystery(); unknown = 'M'; selU.input.value = 'M'; update(); }, 'small ghost', 'shuffle');
      const selR = ctx.select({
        label: 'Ratio $R_1/R_2$', value: String(ratio),
        options: RATIOS.map((m) => [String(m), ratioLabel(m) + '  (' + K.ohm(m * R2FIX).replace(' ', ' ') + ' : 1 kΩ)']),
        onChange: (v) => { ratio = Number(v); update(); },
      });
      const decs = [1000, 100, 10, 1].map((m) => ctx.slider({
        label: '$R_3$ ×' + m + ' Ω', min: 0, max: 9, step: 1, value: Math.floor(R3 / m) % 10,
        fmt: (d) => String(Math.round(d)),
        onInput: () => { R3 = decs.reduce((acc, sl, i) => acc + Number(sl.input.value) * [1000, 100, 10, 1][i], 0); update(); },
      }));
      const slV = ctx.slider({ label: 'Supply $V_S$', min: 0.5, max: 12, step: 0.5, value: Vs, unit: 'V', onInput: (v) => { Vs = v; update(); } });
      const segDet = ctx.segmented({
        label: 'Detector', value: detector,
        options: [['G', 'Galvanometer'], ['mV', 'Millivoltmeter']],
        onChange: (v) => { detector = v; update(); },
      });
      const tgShunt = ctx.toggle({ label: 'Galvanometer shunt (×10)', value: shunt, onChange: (v) => { shunt = v; update(); } });
      const slS = ctx.slider({ label: 'Strain ε', min: -1000, max: 1000, step: 10, value: strain, fmt: (v) => Math.round(v) + ' µε', onInput: (v) => { strain = v; update(); } });
      const slT = ctx.slider({ label: 'Temperature', min: 0, max: 80, step: 1, value: Tc, fmt: (v) => Math.round(v) + ' °C', onInput: (v) => { Tc = v; update(); } });
      const roA = ctx.readout('$V_A$');
      const roB = ctx.readout('$V_B$');
      const roO = ctx.readout('$V_A - V_B$');
      const roG = ctx.readout('Detector');

      function setDecades() {
        [1000, 100, 10, 1].forEach((m, i) => decs[i].set(Math.floor(R3 / m) % 10));
      }
      function setMode(v) {
        if (v === mode) return;
        mode = v;
        detector = mode === 'unknown' ? 'G' : 'mV';
        segDet.set(detector);
        update();
      }
      function show(el, on) {
        el.style.display = on ? '' : 'none';
      }

      function fmtV(v) {
        const a = Math.abs(v);
        const sign = v < 0 ? '−' : '+';
        if (a < 1) return sign + (a * 1000).toFixed(a < 0.1 ? 3 : 2) + ' mV';
        return sign + a.toFixed(3) + ' V';
      }

      function update() {
        const uk = mode === 'unknown';
        show(selU, uk);
        show(btnNew, uk && unknown === 'M');
        show(selR, uk);
        decs.forEach((d) => show(d, uk));
        show(tgShunt, detector === 'G');
        show(slS, mode === 'strain');
        show(slT, mode === 'thermistor');
        const s = state();
        const sol = solve();
        roA.set(K.eng(s.VA, 'V', 4));
        roB.set(K.eng(s.VB, 'V', 4));
        roO.set(fmtV(s.VA - s.VB));
        roG.set(detector === 'G' ? K.eng(s.IG, 'A') + (s.pegged ? ' (off scale)' : '') : fmtV(s.Vout));
        let md;
        // V_out in the sensor notes is the open-circuit output; a galvanometer across A–B loads the bridge
        const loaded = detector === 'G' && Math.abs(s.Vout) > 1e-9 ? ' That is the **open-circuit** output: the galvanometer’s low resistance loads the bridge, so with it connected only ' + fmtV(s.VA - s.VB) + ' is left across A–B. Switch to the **millivoltmeter** to read $V_{out}$ itself.' : '';
        if (s.hot) md = '⚠ **Too much power:** one arm is dissipating ' + U.fmt(s.Pmax, 'W') + '. A small resistor (or a sensor) would heat up and change its value — turn $V_S$ down. Low-value unknowns need a low supply.';
        else if (uk && s.pegged) md = '⚠ **Needle against the stop.** The bridge is far from balance' + (shunt ? '' : ' — switch the **shunt** on while you search') + '. Needle to the ' + (s.defl > 0 ? 'right: $R_3$ is too small.' : 'left: $R_3$ is too large.');
        else if (uk && s.balanced && detector === 'G' && !shunt) md = '✓ **Balanced** on the sensitive range: no current through the galvanometer, so $V_A = V_B$. $R_x = (R_1/R_2) \\times R_3$ = ' + ratioLabel(ratio).slice(1) + ' × ' + R3 + ' Ω = **' + exactOhm(s.RxEst, ratio) + '**.';
        else if (uk && s.balanced) md = '✓ **Balanced:** $V_A = V_B$ and no current flows A–B. $R_x = (R_1/R_2) \\times R_3$ = **' + exactOhm(s.RxEst, ratio) + '**.' + (detector === 'G' && shunt ? ' Switch the shunt off to confirm on the sensitive range.' : '');
        else if (uk && R3 * ratio > 0 && (ratio * 9999 < s.Rx * 0.98 || ratio * 1000 > s.Rx * 1.02)) md = 'Not balanced. With ratio ' + ratioLabel(ratio) + ', $R_3$ would need ' + (ratio * 9999 < s.Rx ? 'more than 9999 Ω — choose a larger ratio.' : 'fewer than four digits — a smaller ratio gives a more precise reading.');
        else if (uk) md = 'Not balanced: ' + (s.Vout > 0 ? '$V_A > V_B$, so $R_3$ is too small (needle right).' : '$V_A < V_B$, so $R_3$ is too large (needle left).');
        else if (mode === 'strain') md = 'Quarter bridge: one 350 Ω gauge (gauge factor 2.0) and three fixed 350 Ω arms. At ' + Math.round(strain) + ' µε the gauge is ' + U.fmt(s.Rgauge, 'Ω', { digits: 6 }) + ' and $V_{out}$ = ' + fmtV(s.Vout) + ' — close to $V_S \\cdot GF \\cdot \\varepsilon / 4$ = ' + fmtV(s.Vlin) + '.' + loaded;
        else md = 'NTC thermistor (10 kΩ at 25 °C) against three 10 kΩ arms. At ' + Math.round(Tc) + ' °C it is ' + U.fmt(s.Rtherm, 'Ω', { digits: 4 }) + ', so $V_{out}$ = ' + fmtV(s.Vout) + '. The bridge is balanced only at 25 °C, and the output is not a straight line.' + loaded;
        ctx.note(md);
        if (!loop.running) {
          theta = K.clamp(deflection(sol), -1.15, 1.15);
          omega = 0;
        }
        ctx.emit(s);
        if (!loop.running) loop.redraw();
      }

      /* ------------------------------------------------------------ drawing */
      function sensorMark(g, x1, y1, x2, y2, T) {
        // a slanted stroke across the resistor with a short foot, as in a sensor symbol
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const ang = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 4;
        const L = 24;
        const ax = mx - Math.cos(ang) * L;
        const ay = my - Math.sin(ang) * L;
        const bx = mx + Math.cos(ang) * L;
        const by = my + Math.sin(ang) * L;
        D.wire(g, [[ax - 8, ay], [ax, ay], [bx, by]], { color: T.warn, width: 1.6 });
      }

      function drawCircuit(r, T, fs) {
        const s = solve();
        const a = s.a;
        const uk = mode === 'unknown';
        const xs = r.x + 30;
        const yt = r.y + 34;
        const yb = r.y + r.h - 40;
        const ym = (yt + yb) / 2;
        const hh = (yb - yt) / 2;
        const xc = r.x + (122 + r.w - 84) / 2;
        const hw = Math.max(70, Math.min(hh * 1.05, 2 * (xc - r.x - 122), 2 * (r.x + r.w - 84 - xc), xc - xs - 70, 175));
        const xl = xc - hw;
        const xr = xc + hw;
        // wires: battery loop and bridge
        D.wire(g, [[xc, yt], [xc, yt - 14], [xs, yt - 14], [xs, yb + 14], [xc, yb + 14], [xc, yb]]);
        D.wire(g, [[xc, yt], [xl, ym], [xc, yb], [xr, ym], [xc, yt]]);
        D.wire(g, [[xl, ym], [xr, ym]]);
        // flows
        const segs = [
          [[[xc, yb], [xc, yb + 14], [xs, yb + 14], [xs, yt - 14], [xc, yt - 14], [xc, yt]], s.Itot],
          [[[xc, yt], [xl, ym]], s.IR1],
          [[[xl, ym], [xc, yb]], s.IRx],
          [[[xc, yt], [xr, ym]], s.IR2],
          [[[xr, ym], [xc, yb]], s.IR3],
          [[[xl, ym], [xr, ym]], Math.abs(s.Idet) > 2e-7 ? s.Idet : 0],
        ];
        segs.forEach(([p, I], i) => {
          if (Math.abs(I) > 1e-9) D.flow(g, p, ph[i], { spacing: 22, r: 3, dir: Math.sign(I) });
        });
        // battery
        K.knock(g, xs, ym, 40, 30, T);
        D.battery(g, xs, ym - 8, xs, ym + 8, { volts: Vs, i: -s.Itot });
        D.label(g, 'V_S', xs + 20, ym - 9, { size: fs, bold: true });
        D.label(g, K.short(Vs, 'V'), xs + 20, ym + 9, { size: fs - 1, mono: true, color: T.muted });
        // arms
        const arm = (x1, y1, x2, y2, name, val, side, o) => {
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          const L = Math.hypot(x2 - x1, y2 - y1);
          const len = Math.min(54, L * 0.55);
          const ux = (x2 - x1) / L;
          const uy = (y2 - y1) / L;
          K.knock(g, mx, my, 20, 20, T);
          D.resistor(g, mx - (ux * len) / 2, my - (uy * len) / 2, mx + (ux * len) / 2, my + (uy * len) / 2, Object.assign({ len, color: o && o.color, glow: o && o.glow }, o && o.el));
          if (o && o.sensor) sensorMark(g, mx - (ux * len) / 2, my - (uy * len) / 2, mx + (ux * len) / 2, my + (uy * len) / 2, T);
          const al = side < 0 ? 'right' : 'left';
          const lx = mx + side * (16 + Math.abs(uy) * 6);
          const ly = my + (my < ym ? -8 : 8);
          D.label(g, name, lx, ly - 9, { align: al, size: fs, bold: true, color: (o && o.nameColor) || T.ink });
          D.label(g, val, lx, ly + 8, { align: al, size: fs - 1.5, mono: true, color: (o && o.valColor) || T.muted });
        };
        const hotArm = (i) => (s.P[i] > 0.25 ? K.alpha(T.bad, 0.9) : null);
        // values for the multimeter, each arm from its first end to its second (top to A, A to bottom, …);
        // the unknown gets no resistance, so that the ohms range does not give the answer away
        arm(xc, yt, xl, ym, 'R_1', uk ? K.ohm(a.R1) : K.ohm(a.R1), -1, { glow: hotArm(0), el: { ohms: a.R1, v: Vs - s.VA, i: s.IR1 } });
        let rxName = 'R_x';
        let rxVal = uk ? (unknown === 'M' ? 'mystery' : 'unknown ' + unknown) : '';
        if (mode === 'strain') { rxName = 'gauge'; rxVal = U.fmt(a.Rx, 'Ω', { digits: 6 }); }
        if (mode === 'thermistor') { rxName = 'NTC'; rxVal = U.fmt(a.Rx, 'Ω', { digits: 4 }); }
        arm(xl, ym, xc, yb, rxName, rxVal, -1, { sensor: !uk, color: uk ? T.warn : null, nameColor: uk ? T.warn : T.ink, glow: hotArm(1), el: { ohms: uk ? undefined : a.Rx, v: s.VA, i: s.IRx } });
        arm(xc, yt, xr, ym, 'R_2', K.ohm(a.R2), 1, { glow: hotArm(2), el: { ohms: a.R2, v: Vs - s.VB, i: s.IR2 } });
        arm(xr, ym, xc, yb, 'R_3', uk ? R3 + ' Ω' : K.ohm(a.R3), 1, { color: uk ? T.accent : null, nameColor: uk ? T.accent : T.ink, glow: hotArm(3), el: { ohms: a.R3, v: s.VB, i: s.IR3 } });
        // detector in the middle
        K.knock(g, xc, ym, 36, 36, T);
        // the detector, from A (left) to B: V_A − V_B and the current through it
        D.meterSymbol(g, xc, ym, detector === 'G' ? 'G' : 'mV', { r: 16, color: detector === 'G' ? T.accent : T.digital, v: s.VA - s.VB, i: s.Idet });
        // nodes
        [[xc, yt], [xc, yb], [xl, ym], [xr, ym]].forEach(([x, y]) => D.dot(g, x, y, 4.2, T.metal));
        D.label(g, 'A', xl - 7, ym - 17, { align: 'center', size: fs + 0.5, bold: true, color: T.field });
        D.label(g, 'B', xr + 7, ym - 17, { align: 'center', size: fs + 0.5, bold: true, color: T.field });
        // detector current tag
        if (detector === 'G') {
          const I = s.Idet;
          const txt = 'I_G = ' + (Math.abs(I) < 5e-9 ? '0' : K.eng(Math.abs(I), 'A'));
          K.tag(g, txt, xc, ym + 30, { align: 'center', size: fs - 1, mono: true, bold: true, color: T.analog }, T);
          if (Math.abs(I) >= 5e-9) D.arrow(g, xc - (I > 0 ? 14 : -14), ym + 46, xc + (I > 0 ? 14 : -14), ym + 46, { color: T.analog, width: 2, head: 6 });
        } else {
          K.tag(g, 'I = 0', xc, ym + 30, { align: 'center', size: fs - 1.5, mono: true, color: T.muted }, T);
        }
      }

      function drawMeter(r, T, fs, s) {
        K.panel(g, r, T, { fill: K.alpha(T.panel, 0.5) });
        if (detector === 'mV') {
          D.label(g, 'Millivoltmeter across A–B', r.x + 12, r.y + 16, { size: fs - 0.5, bold: true });
          const w = Math.min(260, r.w - 40);
          const h = Math.min(92, r.h - 60);
          K.dmm(g, r.x + (r.w - w) / 2, r.y + 34 + (r.h - 44 - h) / 2, w, h, fmtV(s.Vout).replace('+', ' '), { caption: 'V_out  (ideal meter, no current)'.replace('_', ' '), size: Math.min(24, h * 0.34) });
          return;
        }
        D.label(g, 'Galvanometer', r.x + 12, r.y + 16, { size: fs - 0.5, bold: true });
        D.label(g, 'R_G = 100 Ω', r.x + r.w - 12, r.y + 16, { align: 'right', size: fs - 2, color: T.muted });
        const cx = r.x + r.w / 2;
        const R = Math.max(40, Math.min(r.w * 0.4, r.h - 62));
        const cy = r.y + 34 + R;
        const span = (50 * Math.PI) / 180;
        const ang = (f) => -Math.PI / 2 + f * span;
        // scale arc
        g.save();
        g.strokeStyle = T.ink;
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(cx, cy, R, ang(-1), ang(1));
        g.stroke();
        // green zero band
        g.strokeStyle = K.alpha(T.good, 0.55);
        g.lineWidth = 6;
        g.beginPath();
        g.arc(cx, cy, R - 4, ang(-0.03), ang(0.03));
        g.stroke();
        g.restore();
        for (let k = -10; k <= 10; k++) {
          const f = k / 10;
          const big = k % 5 === 0;
          const a1 = ang(f);
          const l = big ? 12 : 6;
          D.wire(g, [[cx + Math.cos(a1) * R, cy + Math.sin(a1) * R], [cx + Math.cos(a1) * (R - l), cy + Math.sin(a1) * (R - l)]], { color: T.ink, width: big ? 1.8 : 1 });
          if (big) {
            const val = Math.round(f * 50);
            D.label(g, String(val).replace('-', '−'), cx + Math.cos(a1) * (R + 13), cy + Math.sin(a1) * (R + 11), { align: 'center', size: fs - 2, mono: true, color: T.muted });
          }
        }
        D.label(g, shunt ? 'µA × 10 (shunt in)' : 'µA', r.x + 12, r.y + r.h - 14, { size: fs - 1.5, bold: shunt, color: shunt ? T.warn : T.muted });
        // needle
        const th = K.clamp(theta, -1.15, 1.15);
        const pegged = Math.abs(s.defl) > 1.15;
        const an = ang(th);
        D.wire(g, [[cx, cy], [cx + Math.cos(an) * (R - 6), cy + Math.sin(an) * (R - 6)]], { color: pegged ? T.bad : T.analog, width: 2.4 });
        g.save();
        g.fillStyle = T.metal;
        g.beginPath();
        g.arc(cx, cy, 6, 0, Math.PI * 2);
        g.fill();
        g.restore();
        // reading
        const txt = pegged ? 'off scale!' : 'I = ' + (Math.abs(s.IG) < 5e-9 ? '0' : K.eng(s.IG, 'A'));
        D.label(g, txt, cx, cy + 16, { align: 'center', size: fs - 1, mono: true, bold: true, color: pegged ? T.bad : T.ink });
      }

      function drawDecade(r, T, fs, s) {
        K.panel(g, r, T, { fill: K.alpha(T.panel, 0.5) });
        D.label(g, 'Decade box R_3', r.x + 12, r.y + 16, { size: fs - 0.5, bold: true, color: T.accent });
        D.label(g, 'ratio R_1/R_2 = ' + ratioLabel(ratio), r.x + r.w - 12, r.y + 16, { align: 'right', size: fs - 1, bold: true });
        const n = 4;
        const cw = (r.w - 24) / n;
        const kr = Math.max(13, Math.min(22, cw / 2 - 12, (r.h - 110) / 2));
        const ky = r.y + 46 + kr;
        [1000, 100, 10, 1].forEach((m, i) => {
          const d = Math.floor(R3 / m) % 10;
          const kx = r.x + 12 + cw * (i + 0.5);
          D.label(g, '×' + m, kx, r.y + 34, { align: 'center', size: fs - 2, mono: true, color: T.muted });
          // knob
          g.save();
          g.fillStyle = T.dark ? '#2a3140' : '#3a4152';
          g.strokeStyle = T.line;
          g.lineWidth = 1;
          g.beginPath();
          g.arc(kx, ky, kr, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
          const a = (-135 + d * 30) * (Math.PI / 180) - Math.PI / 2;
          D.wire(g, [[kx, ky], [kx + Math.cos(a) * (kr - 3), ky + Math.sin(a) * (kr - 3)]], { color: '#f2f4f8', width: 2.4 });
          // digit window
          const wy = ky + kr + 6;
          g.save();
          D.roundRect(g, kx - 11, wy, 22, 20, 4);
          g.fillStyle = T.simBg;
          g.fill();
          g.strokeStyle = T.accent;
          g.stroke();
          g.restore();
          D.label(g, String(d), kx, wy + 10.5, { align: 'center', size: fs + 1, mono: true, bold: true, color: T.accent });
        });
        const y1 = ky + kr + 44;
        D.label(g, 'R_3 = ' + group(String(R3)) + ' Ω', r.x + 12, y1, { size: fs, mono: true, bold: true });
        D.label(g, '(R_1/R_2)·R_3 = ' + exactOhm(ratio * R3, ratio), r.x + 12, y1 + 20, { size: fs - 0.5, mono: true });
        const ok = s.balanced;
        const near = !ok && Math.abs(s.defl) < 0.02;
        D.label(g, ok ? '✓ balanced' : near ? 'close — check without the shunt' : 'not balanced', r.x + r.w - 12, y1 + 20, { align: 'right', size: fs - 0.5, bold: true, color: ok ? T.good : near ? T.warn : T.muted });
        if (y1 + 52 < r.y + r.h) D.label(g, 'needle right → R_3 too small · needle left → R_3 too large', r.x + 12, r.y + r.h - 16, { size: fs - 2, color: T.muted });
      }

      function drawPlot(r, T, fs, s) {
        K.panel(g, r, T, { fill: K.alpha(T.panel, 0.5) });
        const strainMode = mode === 'strain';
        const xmin = strainMode ? -1000 : 0;
        const xmax = strainMode ? 1000 : 80;
        const f = (x) => {
          const Rx = strainMode ? GAUGE.R0 * (1 + GAUGE.GF * x * 1e-6) : thermR(x);
          const R = strainMode ? GAUGE.R0 : NTC.R25;
          return Vs * (Rx / (R + Rx) - 0.5);
        };
        const scale = strainMode ? 1000 : 1; // mV for strain, V for thermistor
        let ymax = 0;
        for (let i = 0; i <= 40; i++) ymax = Math.max(ymax, Math.abs(f(xmin + ((xmax - xmin) * i) / 40)) * scale);
        const nice = [0.5, 1, 2, 2.5, 3, 4, 5, 6, 8, 10];
        const p10 = Math.pow(10, Math.floor(Math.log10(Math.max(ymax, 1e-6))));
        const top = nice.find((n) => n * p10 >= ymax * 1.05) * p10 || ymax;
        const pr = { x: r.x + 52, y: r.y + 30, w: r.w - 70, h: r.h - 70 };
        const X = (x) => pr.x + ((x - xmin) / (xmax - xmin)) * pr.w;
        const Y = (v) => pr.y + pr.h / 2 - ((v * scale) / top) * (pr.h / 2);
        g.save();
        g.strokeStyle = T.grid;
        g.lineWidth = 1;
        for (let j = 0; j <= 4; j++) {
          const y = Math.round(pr.y + (j * pr.h) / 4) + 0.5;
          g.beginPath();
          g.moveTo(pr.x, y);
          g.lineTo(pr.x + pr.w, y);
          g.stroke();
          D.label(g, String(Number((top * (1 - j / 2)).toPrecision(3))).replace('-', '−'), pr.x - 5, y, { align: 'right', size: fs - 2.5, mono: true, color: T.muted });
        }
        for (let j = 0; j <= 4; j++) {
          const x = Math.round(pr.x + (j * pr.w) / 4) + 0.5;
          g.beginPath();
          g.moveTo(x, pr.y);
          g.lineTo(x, pr.y + pr.h);
          g.stroke();
          const xv = xmin + ((xmax - xmin) * j) / 4;
          D.label(g, String(Math.round(xv)).replace('-', '−'), x, pr.y + pr.h + 11, { align: 'center', size: fs - 2.5, mono: true, color: T.muted });
        }
        g.strokeStyle = T.muted;
        g.lineWidth = 1.4;
        g.strokeRect(pr.x, pr.y, pr.w, pr.h);
        g.restore();
        D.label(g, 'V_{out} (' + (strainMode ? 'mV' : 'V') + ')', r.x + 12, r.y + 16, { size: fs - 0.5, bold: true, color: T.analog });
        D.label(g, strainMode ? 'strain (µε)' : 'temperature (°C)', pr.x + pr.w, pr.y + pr.h + 27, { align: 'right', size: fs - 2, color: T.muted });
        if (strainMode) {
          D.wire(g, [[X(xmin), Y((Vs * GAUGE.GF * xmin * 1e-6) / 4)], [X(xmax), Y((Vs * GAUGE.GF * xmax * 1e-6) / 4)]], { color: T.accent, width: 1.6, dash: [6, 4] });
          D.label(g, '- - V_S·GF·ε/4', r.x + r.w - 12, r.y + 16, { align: 'right', size: fs - 2, color: T.accent });
        } else {
          D.label(g, 'balanced at 25 °C', r.x + r.w - 12, r.y + 16, { align: 'right', size: fs - 2, color: T.muted });
        }
        const pts = [];
        for (let i = 0; i <= 120; i++) {
          const x = xmin + ((xmax - xmin) * i) / 120;
          pts.push([X(x), Y(f(x))]);
        }
        D.wire(g, pts, { color: T.analog, width: 2.4 });
        if (strainMode) D.wire(g, [[X(xmin), Y((Vs * GAUGE.GF * xmin * 1e-6) / 4)], [X(xmax), Y((Vs * GAUGE.GF * xmax * 1e-6) / 4)]], { color: T.accent, width: 1.6, dash: [6, 6] });
        const xo = strainMode ? strain : Tc;
        D.dot(g, X(xo), Y(s.Vout), 6, T.analog);
        const right = X(xo) > pr.x + pr.w * 0.6;
        const above = s.Vout * (strainMode ? 1 : 1) <= 0;
        K.tag(g, fmtV(s.Vout), X(xo) + (right ? -10 : 10), Y(s.Vout) + (above ? -14 : 14), { align: right ? 'right' : 'left', size: fs - 1.5, mono: true, bold: true, color: T.analog }, T);
      }

      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        const s = state();
        // needle: damped second-order motion towards the deflection
        const target = K.clamp(s.defl, -1.18, 1.18);
        const w0 = 2 * Math.PI * 1.4;
        const steps = Math.max(1, Math.ceil(dt / 0.004));
        const h = Math.min(dt, 0.1) / steps;
        for (let k = 0; k < steps; k++) {
          omega += (w0 * w0 * (target - theta) - 2 * 0.45 * w0 * omega) * h;
          theta += omega * h;
        }
        if (theta > 1.15) { theta = 1.15; omega = Math.min(0, omega); }
        if (theta < -1.15) { theta = -1.15; omega = Math.max(0, omega); }
        const sol = solve();
        [sol.Itot, sol.IR1, sol.IRx, sol.IR2, sol.IR3, sol.Idet].forEach((I, i) => (ph[i] += dt * K.speedFor(I)));
        c.clear();
        const W = c.W;
        const H = c.H;
        const panel = mode === 'unknown' ? drawDecade : drawPlot;
        if (W >= 720) {
          const cw = Math.round(W * 0.5);
          drawCircuit({ x: 4, y: 6, w: cw - 8, h: H - 12 }, T, 12.5);
          const mh = Math.round(H * 0.46);
          drawMeter({ x: cw, y: 8, w: W - cw - 8, h: mh - 6 }, T, 12.5, s);
          panel({ x: cw, y: mh + 8, w: W - cw - 8, h: H - mh - 16 }, T, 12.5, s);
        } else {
          drawCircuit({ x: 2, y: 4, w: W - 4, h: 320 }, T, 12);
          drawMeter({ x: 6, y: 330, w: W - 12, h: 176 }, T, 12, s);
          panel({ x: 6, y: 514, w: W - 12, h: H - 520 }, T, 12, s);
        }
      });
      ctx.playbar(loop, { reset: () => { theta = 0; omega = 0; } });
      update();

      return {
        state,
        set(p) {
          if (p.mode != null && p.mode !== mode) { mode = p.mode; segMode.set(mode); detector = mode === 'unknown' ? 'G' : 'mV'; segDet.set(detector); }
          if (p.unknown != null) { unknown = String(p.unknown); selU.input.value = unknown; }
          if (p.seed != null) {
            const rng = U.rng(Number(p.seed) >>> 0);
            const e = Math.pow(10, rng.range(Math.log10(20), Math.log10(800000)));
            const q = Math.pow(10, Math.floor(Math.log10(e)) - 3);
            mystery = Math.round(e / q) * q;
          }
          if (p.ratio != null && RATIOS.includes(Number(p.ratio))) { ratio = Number(p.ratio); selR.input.value = String(ratio); }
          if (p.R3 != null) { R3 = K.clamp(Math.round(Number(p.R3)), 0, 9999); setDecades(); }
          if (p.Vs != null) { Vs = K.clamp(Number(p.Vs), 0.5, 12); slV.set(Vs); }
          if (p.detector != null) { detector = p.detector === 'mV' ? 'mV' : 'G'; segDet.set(detector); }
          if (p.shunt != null) { shunt = !!p.shunt; tgShunt.input.checked = shunt; }
          if (p.strain != null) { strain = K.clamp(Number(p.strain), -1000, 1000); slS.set(strain); }
          if (p.T != null) { Tc = K.clamp(Number(p.T), 0, 80); slT.set(Tc); }
          update();
        },
        destroy() {},
      };
    },
  });
})();
