/* Conductors, sources and meters — interactive: meter-loading
 * A voltmeter is a resistor too. Connect a meter across the lower resistor of a divider: its
 * resistance R_M goes in parallel with R2, the divider output sags and the meter reads low.
 * Compare an ideal meter, two analog meters (1 kΩ/V and 20 kΩ/V, R_M = sensitivity × range)
 * and a 10 MΩ DMM.
 *
 * Model: V_true = V_S·R2/(R1 + R2); R_p = R2 ∥ R_M; V_read = V_S·R_p/(R1 + R_p).
 *        Error = (V_read − V_true)/V_true = −R_TH/(R_TH + R_M), with R_TH = R1 ∥ R2.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const U = EL.util;

  const METERS = {
    ideal: { name: 'Ideal voltmeter (∞ Ω)', short: 'ideal' },
    a1k: { name: 'Analog, 1 kΩ/V', short: 'analog 1 kΩ/V', sens: 1000 },
    a20k: { name: 'Analog, 20 kΩ/V', short: 'analog 20 kΩ/V', sens: 20000 },
    dmm: { name: 'DMM, 10 MΩ', short: 'DMM', R: 10e6 },
  };
  const RANGES = [2.5, 10, 50, 250];
  const RVALS = [1e3, 2.2e3, 4.7e3, 10e3, 22e3, 47e3, 100e3, 220e3, 470e3, 1e6, 2.2e6, 4.7e6, 10e6];
  const VSRC = [1.5, 5, 9, 12, 24, 48];

  EL.sim('meter-loading', {
    title: 'Meter loading: a voltmeter is a resistor too',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'dc-circuits',
    description: 'Measure the output of a voltage divider with an ideal meter, two analog meters and a DMM. The meter resistance in parallel with R2 pulls the voltage down; see the error and when it matters.',
    howto:
      '* Choose a **meter**. An analog meter’s resistance is its **ohms-per-volt** rating times the **range** in use; a DMM is about 10 MΩ on every range.\n' +
      '* The dashed resistor inside the meter is $R_M$. It sits in parallel with $R_2$, so the divider output falls while the meter is connected.\n' +
      '* Compare **true** (no meter) and **reads**. Try high-value resistors (100 kΩ and up) and then low ones (10 kΩ and below).\n' +
      '* On an analog meter, a **higher range** means a higher $R_M$ and less loading, but the pointer moves less, so it is harder to read.',
    defaults: { Vs: 12, R1: 100e3, R2: 100e3, meter: 'a20k', range: 10, connected: true },
    create(root, params, ctx) {
      const K = EL.b2Kit;
      const c = ctx.canvas({ height: (w) => (w < 620 ? Math.round((Math.min(w, 430) * 760) / 340) : Math.min(500, Math.round((w * 430) / 860))) });
      const g = c.g;
      let Vs = Number(params.Vs) || 12;
      let R1 = RVALS[K.nearest(RVALS, Number(params.R1) || 100e3)];
      let R2 = RVALS[K.nearest(RVALS, Number(params.R2) || 100e3)];
      let meter = METERS[params.meter] ? params.meter : 'a20k';
      let range = RANGES.includes(Number(params.range)) ? Number(params.range) : 10;
      let connected = params.connected !== false;
      let phase = 0;
      let lastNote = '';
      let shown = 0; // analog pointer position (eases toward the reading)

      function Rm() {
        const mt = METERS[meter];
        if (mt.sens) return mt.sens * range;
        if (mt.R) return mt.R;
        return Infinity;
      }
      function calc() {
        const RM = Rm();
        const Vtrue = (Vs * R2) / (R1 + R2);
        const Rp = connected ? K.par(R2, RM) : R2;
        const Vout = (Vs * Rp) / (R1 + Rp);
        const Vread = connected ? Vout : 0;
        const Rth = K.par(R1, R2);
        const err = connected ? (Vout - Vtrue) / Vtrue : 0;
        const analog = !!METERS[meter].sens;
        return {
          RM, Vtrue, Rp, Vout, Vread, Rth, err, analog,
          I1: Vs / (R1 + Rp), I2: Vout / R2, IM: connected && isFinite(RM) ? Vout / RM : 0,
          frac: analog ? Vread / range : 0, over: analog && connected && Vread > range * 1.001,
          ratio: RM / Rth,
        };
      }

      function layout() {
        if (c.W >= 620) return { VW: 860, VH: 430, circ: { x: 6, y: 6, w: 452, h: 418 }, side: { x: 468, y: 6, w: 386, h: 418 } };
        return { VW: 340, VH: 760, circ: { x: 4, y: 6, w: 332, h: 360 }, side: { x: 4, y: 374, w: 332, h: 380 } };
      }

      /* ------------------------------------------------------------ circuit */
      function drawCircuit(T, b, m) {
        const narrow = b.w < 400;
        K.panel(g, b.x, b.y, b.w, b.h, 'VOLTAGE DIVIDER');
        const xs = b.x + (narrow ? 40 : 60);
        const xd = b.x + (narrow ? 140 : 200);
        const xm = b.x + b.w - (narrow ? 60 : 100);
        const yT = b.y + 52;
        const yB = b.y + b.h - (narrow ? 44 : 58);
        const yMid = (yT + yB) / 2;
        // source
        D.wire(g, [[xs, yT], [xd, yT]]);
        D.wire(g, [[xs, yB], [xd, yB]]);
        D.battery(g, xs, yT, xs, yB, { cells: 2, volts: Vs, i: -m.I1 });
        K.tag(g, 'V_{S} = ' + U.fmt(Vs, 'V'), xs + 16, yMid + 34, { size: 12, bold: true });
        // divider
        D.resistor(g, xd, yT, xd, yMid, { len: 56, label: 'R_{1}', value: U.fmt(R1, 'Ω'), ohms: R1, v: Vs - m.Vout, i: m.I1 });
        D.resistor(g, xd, yMid, xd, yB, { len: 56, label: 'R_{2}', value: U.fmt(R2, 'Ω'), ohms: R2, v: m.Vout, i: m.I2 });
        // meter box
        // on phones the box sits a little left of the meter branch, so R_M's value fits inside it
        const mw = narrow ? 106 : 124;
        const mx = narrow ? xm - 62 : xm - mw / 2;
        const mt = METERS[meter];
        const yM1 = yMid + 4;
        const yM2 = yB - 6;
        if (connected) {
          D.wire(g, [[xd, yMid], [xm, yMid], [xm, yM1 + 20]]);
          D.wire(g, [[xm, yM2 - 6], [xm, yB], [xd, yB]]);
        } else {
          D.wire(g, [[xd, yMid], [xd + 26, yMid]]);
          D.wire(g, [[xm, yM1 + 20], [xm, yMid + 10]]);
          D.wire(g, [[xm, yM2 - 6], [xm, yB], [xd, yB]]);
          K.tag(g, 'probe lifted', xm, yMid - 4, { align: 'center', size: 11, color: T.muted });
        }
        g.save();
        D.roundRect(g, mx, yM1, mw, yM2 - yM1, 10);
        g.fillStyle = K.alpha(meter === 'dmm' ? '#f1b51c' : meter === 'ideal' ? T.analog : '#3a4049', T.dark ? 0.2 : 0.12);
        g.fill();
        g.strokeStyle = T.muted;
        g.lineWidth = 1.5;
        g.stroke();
        g.restore();
        D.label(g, meter === 'ideal' ? 'ideal' : meter === 'dmm' ? 'DMM' : 'analog', mx + 7, yM1 + 12, { size: 10.5, bold: true, color: T.muted });
        void mt;
        const rTop = yM1 + 22;
        const rBot = yM2 - 8;
        if (isFinite(m.RM)) {
          D.wire(g, [[xm, yM1 + 20], [xm, rTop]]);
          D.resistor(g, xm, rTop, xm, rBot, { len: Math.min(56, rBot - rTop - 10), color: K.alpha(T.trace2, 0.95), label: 'R_{M}', value: U.fmt(m.RM, 'Ω'), labelSide: 1, labelColor: T.trace2, ohms: m.RM, v: connected ? m.Vout : 0, i: m.IM });
        } else {
          D.wire(g, [[xm, yM1 + 20], [xm, rTop + 10]]);
          D.wire(g, [[xm, rBot - 10], [xm, rBot]]);
          K.tag(g, 'no current', xm, (rTop + rBot) / 2, { align: 'center', size: 11, color: T.muted });
        }
        D.dot(g, xd, yMid, 4);
        D.dot(g, xd, yB, 4);
        K.tag(g, 'V_{out}', xd + 10, yMid - 14, { size: 12, bold: true, color: T.analog });
        // currents (conventional, from + round to −)
        // the same marker speed everywhere; a branch with less current gets fewer markers
        const gap = (I) => Math.min(400, 22 / Math.max(0.055, I / (m.I1 || 1)));
        if (m.I1 > 0) D.flow(g, [[xs, yT], [xd, yT], [xd, yMid]], phase, { spacing: 22 });
        if (m.I2 > 0) D.flow(g, [[xd, yMid], [xd, yB], [xs, yB]], phase, { spacing: gap(m.I2) });
        if (m.IM > 0 && m.IM / m.I1 > 0.004) D.flow(g, [[xd, yMid], [xm, yMid], [xm, yB], [xd, yB]], phase, { spacing: gap(m.IM) });
        // current labels
        K.tag(g, 'I_{M} = ' + U.fmt(m.IM, 'A'), xm, yB + 16, { align: 'center', size: 11, mono: true, color: T.trace2 });
      }

      /* ------------------------------------------------------------ meter and comparison */
      function drawSide(T, b, m) {
        const narrow = b.w < 360;
        K.panel(g, b.x, b.y, b.w, b.h, 'WHAT THE METER SHOWS');
        const fw = Math.min(b.w - 40, 250);
        const fx = b.x + (b.w - fw) / 2;
        const fy = b.y + 28;
        const fh = 150;
        if (m.analog) {
          const target = connected ? m.frac : 0;
          shown += (target - shown) * 0.25;
          if (Math.abs(target - shown) < 1e-4) shown = target;
          K.meterFace(g, fx, fy, fw, fh, { frac: shown, fs: range, legend: 'DC V', sens: U.fmt(METERS[meter].sens, 'Ω/V'), title: range + ' V range' });
          if (m.over) K.tag(g, 'OVER RANGE', fx + fw / 2, fy + fh - 22, { align: 'center', size: 12, bold: true, color: T.bad });
        } else if (meter === 'dmm') {
          K.dmm(g, { x: fx + fw * 0.12, y: fy, w: fw * 0.76, h: fh + 10 }, { text: connected ? K.meterText(m.Vread, 'V').replace(/ .*$/, '') : '0.000', unit: connected ? K.meterText(m.Vread, 'V').replace(/^\S+ /, '') : 'V', mode: 'V⎓', note: 'AUTO', jacks: false });
        } else {
          D.lcd(g, fx + 20, fy + 50, fw - 40, 46, connected ? K.meterText(m.Vread, 'V') : '0.000 V', { size: 24 });
          D.label(g, 'a perfect meter draws no current', fx + fw / 2, fy + 118, { align: 'center', size: 11, color: T.muted });
        }
        // comparison
        let y = fy + fh + 30;
        const bx = b.x + 18;
        const bw = b.w - 36;
        const vmax = Math.max(m.Vtrue, m.Vread) * 1.15;
        K.bar(g, bx, y + 8, bw, 10, m.Vtrue / vmax, { color: T.muted, label: 'True value (no meter)', value: K.meterText(m.Vtrue, 'V') });
        K.bar(g, bx, y + 44, bw, 10, connected ? m.Vread / vmax : 0, { color: T.analog, label: m.over ? 'Across the meter (pointer off the scale)' : 'Meter reads', value: connected ? K.meterText(m.Vread, 'V') : '—', mark: m.Vtrue / vmax, markColor: T.ink });
        y += 76;
        const ep = m.err * 100;
        const bad = Math.abs(ep) >= 5;
        const errTxt = connected ? (Math.abs(ep) < 0.005 ? '0 %' : (ep < 0 ? '−' : '+') + U.sig(Math.abs(ep), 3) + ' %') : '—';
        D.label(g, 'Loading error', bx, y + 6, { size: 12.5, bold: true, color: T.ink });
        D.label(g, errTxt, bx + bw, y + 6, { size: 15, bold: true, mono: true, align: 'right', color: !connected ? T.muted : bad ? T.bad : Math.abs(ep) >= 1 ? T.warn : T.good });
        y += 28;
        const row = (l, v) => {
          D.label(g, l, bx, y, { size: 11.5, color: T.muted });
          D.label(g, v, bx + bw, y, { size: 11.5, mono: true, color: T.ink, align: 'right' });
          y += 19;
        };
        row(narrow ? 'Meter resistance R_{M}' : 'Meter resistance R_{M}', isFinite(m.RM) ? U.fmt(m.RM, 'Ω') : '∞');
        row(narrow ? 'Source resistance R_{TH}' : 'Divider seen from the meter, R_{TH} = R_{1} ∥ R_{2}', U.fmt(m.Rth, 'Ω'));
        row('R_{M} / R_{TH}', isFinite(m.ratio) ? U.sig(m.ratio, 3) + ' ×' : '∞');
      }

      function narrate(m) {
        let md;
        const ep = m.err * 100;
        if (!connected) md = 'Probe lifted: the divider is undisturbed and its output is the true ' + U.fmt(m.Vtrue, 'V') + '. Connect the meter and watch what happens to $V_{out}$.';
        else if (meter === 'ideal') md = 'An **ideal** voltmeter has infinite resistance, draws no current and reads the true ' + U.fmt(m.Vtrue, 'V') + '. Real meters only approach this.';
        else if (m.over) md = '**Over range:** the pointer is against the stop. Switch to a higher range — which also raises $R_M$ and reduces the loading.';
        else if (Math.abs(ep) >= 5) md = '**Heavy loading.** $R_M$ (' + U.fmt(m.RM, 'Ω') + ') is only ' + U.sig(m.ratio, 2) + '× the divider\u2019s own resistance $R_{TH}$ (' + U.fmt(m.Rth, 'Ω') + '), so the meter drags the voltage down by ' + U.sig(Math.abs(ep), 2) + ' %. ' + (meter === 'a1k' ? 'Try a higher range, a 20 kΩ/V meter or a DMM.' : meter === 'a20k' ? 'Try a higher range or a DMM.' : 'Even a DMM struggles in megohm circuits.');
        else if (Math.abs(ep) >= 1) md = 'Some loading: the reading is ' + U.sig(Math.abs(ep), 2) + ' % low because $R_M$ is only ' + U.sig(m.ratio, 2) + '× $R_{TH}$. Rule of thumb: $R_M$ at least **10×** gives under 10 % error, **100×** gives about 1 %.';
        else md = 'Negligible loading: $R_M$ is ' + (m.ratio > 1000 ? 'over 1000' : U.sig(m.ratio, 2)) + '× the circuit resistance, so the meter takes only a tiny share of the current and reads within ' + (Math.abs(ep) < 0.1 ? '0.1' : U.sig(Math.abs(ep), 2)) + ' %.';
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      function frame(dt) {
        const T = ctx.theme();
        const L = layout();
        const m = calc();
        if (dt > 0) phase += dt * 40;
        else if (!loop.running) shown = connected && m.analog ? m.frac : 0;
        const f = K.fit(c, L.VW, L.VH);
        c.clear();
        g.save();
        g.translate(f.ox, f.oy);
        g.scale(f.s, f.s);
        drawCircuit(T, L.circ, m);
        drawSide(T, L.side, m);
        g.restore();
        roT.set(K.meterText(m.Vtrue, 'V'));
        roR.set(!connected ? '—' : m.over ? 'over range (above ' + U.fmt(range, 'V') + ')' : K.meterText(m.Vread, 'V'));
        roE.set(connected ? (m.err * 100).toFixed(2).replace('-', '−') + ' %' : '—');
        roM.set(isFinite(m.RM) ? U.fmt(m.RM, 'Ω') : '∞');
        narrate(m);
        ctx.emit(state());
      }

      let loop = null;
      loop = ctx.loop((dt) => frame(dt));
      const selV = ctx.select({ label: 'Supply $V_S$', options: VSRC.map((v) => [String(v), U.fmt(v, 'V')]), value: String(Vs), onChange: (v) => { Vs = Number(v); loop.redraw(); } });
      const selR1 = ctx.select({ label: '$R_1$', options: RVALS.map((v) => [String(v), U.fmt(v, 'Ω')]), value: String(R1), onChange: (v) => { R1 = Number(v); loop.redraw(); } });
      const selR2 = ctx.select({ label: '$R_2$', options: RVALS.map((v) => [String(v), U.fmt(v, 'Ω')]), value: String(R2), onChange: (v) => { R2 = Number(v); loop.redraw(); } });
      const selM = ctx.select({ label: 'Meter', options: Object.keys(METERS).map((k) => [k, METERS[k].name]), value: meter, onChange: (v) => { meter = v; syncRange(); loop.redraw(); } });
      const selRg = ctx.select({ label: 'Range', options: RANGES.map((v) => [String(v), U.fmt(v, 'V')]), value: String(range), onChange: (v) => { range = Number(v); loop.redraw(); } });
      const tgC = ctx.toggle({ label: 'Meter connected', value: connected, onChange: (v) => { connected = v; loop.redraw(); } });
      const roT = ctx.readout('True voltage');
      const roR = ctx.readout('Meter reads', { color: 'var(--c-analog)' });
      const roE = ctx.readout('Error');
      const roM = ctx.readout('Meter resistance', { color: 'var(--c-trace2)' });
      function syncRange() {
        selRg.style.display = METERS[meter].sens ? '' : 'none';
      }
      syncRange();
      ctx.onSettings(() => { lastNote = ''; });

      function state() {
        const m = calc();
        return {
          Vs, R1, R2, meter, range: METERS[meter].sens ? range : null, Rm: isFinite(m.RM) ? m.RM : null, Vtrue: m.Vtrue, Vread: m.Vread,
          Vout: m.Vout, err: m.err, errPct: m.err * 100, connected, Imeter: m.IM, Rth: m.Rth, over: m.over, frac: m.frac,
        };
      }
      return {
        state,
        set(p) {
          if (p.Vs != null) { Vs = Number(p.Vs); if (![...selV.input.options].some((o) => Number(o.value) === Vs)) { const o = document.createElement('option'); o.value = String(Vs); o.textContent = U.fmt(Vs, 'V'); selV.input.appendChild(o); } selV.input.value = String(Vs); }
          if (p.R1 != null) { R1 = RVALS[K.nearest(RVALS, Number(p.R1))]; selR1.input.value = String(R1); }
          if (p.R2 != null) { R2 = RVALS[K.nearest(RVALS, Number(p.R2))]; selR2.input.value = String(R2); }
          if (p.meter && METERS[p.meter]) { meter = p.meter; selM.input.value = meter; syncRange(); }
          if (p.range != null && RANGES.includes(Number(p.range))) { range = Number(p.range); selRg.input.value = String(range); }
          if (p.connected != null) { connected = !!p.connected; tgC.input.checked = connected; }
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
