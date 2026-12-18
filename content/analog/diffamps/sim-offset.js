/* Non-ideal op-amps — sim: offset-error-explorer (interactive)
 * An amplifier with its signal input grounded. The real op-amp is drawn as an ideal one plus three
 * small DC error sources: the input offset voltage and the two input bias currents. A bar chart
 * shows how much output error each one causes, the bias-compensation resistor, offset nulling
 * and drift with temperature.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.diffKit;

  EL.sim('offset-error-explorer', {
    title: 'Where the output offset comes from',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'An op-amp amplifier with its input grounded should give 0 V out. See how the input offset voltage and the input bias currents each add an error, what a bias-compensation resistor and offset nulling do, and how the error drifts with temperature.',
    howto:
      '* With the input grounded, every millivolt at the output is **error**. Three sources cause it: $V_{os}$, and the bias currents $I_{B+}$ and $I_{B-}$ flowing into the inputs.\n' +
      '* $V_{os}$ is multiplied by the **noise gain** $G_n = 1 + R_f/R_i$. $I_{B-}$ flows through $R_f$ and adds $I_{B-}R_f$.\n' +
      '* Switch on the **compensation resistor** $R_{comp} = R_i \\parallel R_f$: the two bias-current errors cancel, leaving only the offset current $I_{OS}$.\n' +
      '* **Null** the offset at 25 °C, then change the temperature: drift brings the error back.',
    defaults: { model: 'gp', Rf: 100000, Ri: 1000, comp: false, nul: false, temp: 25 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w >= 720 ? K.clamp(w * 0.42, 330, 400) : 300 + K.clamp(w * 0.86, 290, 320)) });
      const g = c.g;
      const RFS = K.eseries(1000, 1e6, 'E12');
      const RIS = K.eseries(100, 100000, 'E12');
      let model = K.OPAMPS[params.model] ? params.model : 'gp';
      let Rf = RFS[K.nearestIndex(RFS, Number(params.Rf) || 100000)];
      let Ri = RIS[K.nearestIndex(RIS, Number(params.Ri) || 1000)];
      let comp = !!params.comp;
      let nul = !!params.nul;
      let temp = Number(params.temp);
      if (!isFinite(temp)) temp = 25;
      let res = null;
      let lastNote = '';

      const m = () => K.OPAMPS[model];
      /** Op-amp DC parameters at temperature t (°C). */
      function dcAt(t) {
        const op = m();
        const k = op.ibDoubles ? Math.pow(2, (t - 25) / 10) : 1 - 0.004 * (t - 25);
        const IB = op.IB * k, Ios = op.Ios * k;
        return { Vos: op.Vos + op.drift * (t - 25), IBp: IB + Ios / 2, IBm: IB - Ios / 2, IB, Ios };
      }
      function errors(t) {
        const p = dcAt(t);
        const Gn = 1 + Rf / Ri;
        const Rc = comp ? (Ri * Rf) / (Ri + Rf) : 0;
        const eVos = p.Vos * Gn;
        const eIBm = p.IBm * Rf;
        const eIBp = -p.IBp * Rc * Gn;
        return { p, Gn, Rc, eVos, eIBm, eIBp, total: eVos + eIBm + eIBp };
      }
      function compute() {
        const e = errors(temp);
        const trim = nul ? -errors(25).total : 0;
        res = Object.assign(e, { trim, out: e.total + trim });
        ctx.emit(state());
      }
      function state() {
        return {
          model, Rf, Ri, comp, nul, temp, Gn: res.Gn, Rcomp: res.Rc, Vos: res.p.Vos, IB: res.p.IB, Ios: res.p.Ios, IBp: res.p.IBp, IBm: res.p.IBm,
          eVos: res.eVos, eIBm: res.eIBm, eIBp: res.eIBp, trim: res.trim, Vout: res.out, inputRef: res.out / res.Gn,
        };
      }

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 720) {
          const sw = Math.round(W * 0.52);
          return { sch: { x: 6, y: 6, w: sw - 8, h: H - 12 }, bar: { x: sw + 4, y: 6, w: W - sw - 10, h: H - 12 } };
        }
        const sh = 294;
        return { sch: { x: 4, y: 4, w: W - 8, h: sh - 6 }, bar: { x: 4, y: sh + 2, w: W - 8, h: H - sh - 6 } };
      }

      function drawSchematic(T, s) {
        K.panel(g, s.x, s.y, s.w, s.h, { title: 'INPUT GROUNDED — IDEALLY 0 V OUT' });
        const u = K.clamp(s.w / 480, 0.72, 1);
        const ow = Math.round(76 * u), oh = Math.round(70 * u);
        const ox = s.x + s.w * 0.47, oy = s.y + s.h * 0.46;
        const pins = D.opamp(g, ox, oy, { w: ow, h: oh, supplies: false });
        const yM = pins.inM[1], yP = pins.inP[1];
        const xB = ox - 88 * u;
        const xN = xB - 12;
        const xPc = xB - 36 * u;
        const xRi = xB - 82 * u;
        const yTop = s.y + 40;
        const yG = s.y + s.h - 26;
        const xOut = pins.out[0] + 22;
        const boxB = oy + oh / 2 + 34;
        // dashed "real op-amp" outline: an ideal op-amp plus three error sources
        g.save();
        g.strokeStyle = K.alpha(T.warn, 0.85);
        g.setLineDash([5, 4]);
        g.lineWidth = 1.4;
        D.roundRect(g, xB, oy - oh / 2 - 26, ox + ow + 10 - xB, boxB - (oy - oh / 2 - 26), 10);
        g.stroke();
        g.restore();
        K.tag(g, 'real op-amp', xB + 6, boxB - 10, { size: 10, color: T.warn });
        // multimeter values: the + lead sits at −I_B+ R_comp, the op-amp's inputs Vos higher (plus the null
        // trim, an offset of trim / G_n), and the − node follows the + input
        const P0 = -res.p.IBp * res.Rc, Vose = res.p.Vos + res.trim / res.Gn, VN = P0 + Vose, VO = res.out;
        // − input lead with I_B− flowing in
        D.wire(g, [[xN, yM], pins.inM], { v: VN });
        const xa1 = ox - 24 * u;
        D.arrow(g, xa1, yM - 24, xa1, yM - 4, { color: T.accent, width: 2, head: 7 });
        K.tag(g, 'I_{B−}', xa1 - 5, yM - 19, { align: 'right', size: 10.5, bold: true, color: T.accent });
        // + input lead: V_os in series, I_B+ flowing in
        const xc = xB + 30 * u;
        D.wire(g, [[xPc, yP], [xc - 9, yP]], { v: P0 });
        // + plate toward the op-amp: its + input sits V_os above the lead
        D.battery(g, xc - 9, yP, xc + 9, yP, { flip: true, v: -Vose, i: res.p.IBp });
        D.wire(g, [[xc + 9, yP], pins.inP], { v: VN });
        K.tag(g, 'V_{os}', xc, yP + 21, { align: 'center', size: 10.5, bold: true, color: T.analog });
        const xa2 = ox - 20 * u;
        D.arrow(g, xa2, yP + 26, xa2, yP + 5, { color: T.accent, width: 2, head: 7 });
        K.tag(g, 'I_{B+}', xa2 + 5, yP + 22, { size: 10.5, bold: true, color: T.accent });
        // − node: R_i to ground (the grounded signal input) and R_f to the output
        D.dot(g, xN, yM, 3.2);
        D.wire(g, [[xN, yM], [xRi, yM]], { v: VN });
        D.resistor(g, xRi, yM, xRi, yG, { len: Math.min(36, (yG - yM) * 0.36), ohms: Ri, v: VN, i: VN / Ri });
        D.ground(g, xRi, yG + 8);
        K.tag(g, 'R_i ' + K.ohm(Ri), xRi - 11, (yM + yG) / 2 + 4, { align: 'right', size: 10.5, bold: true });
        D.wire(g, [[xN, yM], [xN, yTop], [xN + 18, yTop]], { v: VN });
        D.resistor(g, xN + 18, yTop, xOut - 18, yTop, { len: 48, ohms: Rf, v: VN - VO, i: (VN - VO) / Rf });
        D.wire(g, [[xOut - 18, yTop], [xOut, yTop], [xOut, pins.out[1]]], { v: VO });
        K.tag(g, 'R_f ' + K.ohm(Rf), (xN + xOut) / 2, yTop - 15, { align: 'center', size: 10.5, bold: true });
        D.wire(g, [pins.out, [xOut, pins.out[1]]], { v: VO });
        D.dot(g, xOut, pins.out[1], 3.2);
        // op-amp leads, for the multimeter: the bias currents flow into the inputs, the output feeds R_f
        D.meterPin(g, pins.inM[0], pins.inM[1], { i: -res.p.IBm });
        D.meterPin(g, pins.inP[0], pins.inP[1], { i: -res.p.IBp });
        D.meterPin(g, pins.out[0], pins.out[1], { i: (VO - VN) / Rf });
        // + lead: compensation resistor, or a plain wire, to ground
        if (comp) {
          D.resistor(g, xPc, yP, xPc, yG, { len: Math.min(30, (yG - boxB) * 0.7), color: T.good, ohms: res.Rc, v: P0, i: -res.p.IBp });
          K.tag(g, 'R_{comp} ' + K.ohm(res.Rc), xPc + 10, (boxB + yG) / 2 + 2, { size: 10.5, bold: true, color: T.good });
        } else D.wire(g, [[xPc, yP], [xPc, yG]], { v: 0 });
        D.ground(g, xPc, yG + 8);
        // output meter
        const mw = 108, mh = 34;
        const wide = s.w - (xOut - s.x) > mw + 30;
        const mx = wide ? xOut + 18 : s.x + s.w - mw - 8;
        const my = wide ? pins.out[1] + 22 : boxB + 8;
        D.wire(g, [[xOut, pins.out[1]], [mx + mw / 2, pins.out[1]], [mx + mw / 2, my]], { v: VO });
        const v = res.out;
        const txt = Math.abs(v) < 1 ? (v < 0 ? '−' : '') + (Math.abs(v) * 1000).toFixed(Math.abs(v) < 0.01 ? 3 : 2) + ' mV' : (v < 0 ? '−' : '') + Math.abs(v).toFixed(3) + ' V';
        D.lcd(g, mx, my, mw, mh, txt, { size: 15 });
        K.tag(g, 'V_{out}', mx + mw / 2, my + mh + 12, { align: 'center', size: 10.5, bold: true });
      }

      function drawBars(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'OUTPUT ERROR, PIECE BY PIECE' });
        const rows = [
          ['V_{os} × G_n', res.eVos, T.analog, K.fmt(res.p.Vos, 'V') + ' × ' + K.sig(res.Gn, 4)],
          ['I_{B−} × R_f', res.eIBm, T.accent, K.fmt(res.p.IBm, 'A') + ' × ' + K.ohm(Rf)],
        ];
        if (comp) rows.push(['−I_{B+} R_{comp} G_n', res.eIBp, T.good, K.fmt(res.p.IBp, 'A') + ' × ' + K.ohm(res.Rc) + ' × ' + K.sig(res.Gn, 4)]);
        if (nul) rows.push(['null trim', res.trim, T.muted, 'set at 25 °C']);
        rows.push(['total', res.out, T.ink, '']);
        const vmax = Math.max(1e-6, ...rows.map((r) => Math.abs(r[1])));
        const scale = K.niceCeil(vmax);
        const x0 = b.x + 14, w = b.w - 28;
        const xm = x0 + w / 2;
        const top = b.y + 34, rowH = Math.min(52, (b.h - 60) / rows.length);
        g.save();
        g.strokeStyle = T.line;
        g.beginPath();
        g.moveTo(xm + 0.5, top - 6);
        g.lineTo(xm + 0.5, top + rows.length * rowH - 8);
        g.stroke();
        g.restore();
        const vf = (v) => (Math.abs(v) < 1e-9 ? '0' : (v > 0 ? '+' : '−') + K.fmt(Math.abs(v), 'V'));
        rows.forEach(([name, v, col, detail], k) => {
          const y = top + k * rowH;
          const bw = (Math.abs(v) / scale) * (w / 2);
          g.save();
          g.fillStyle = K.alpha(col, name === 'total' ? 0.95 : 0.8);
          D.roundRect(g, v >= 0 ? xm : xm - bw, y + 14, Math.max(2, bw), 12, 3);
          g.fill();
          g.restore();
          D.label(g, name, x0, y + 5, { size: 11.5, bold: true, color: name === 'total' ? T.ink : col });
          D.label(g, vf(v), x0 + w, y + 5, { size: 11, mono: true, bold: true, align: 'right', color: T.ink });
          if (detail && w > 260 && rowH >= 46) D.label(g, detail, x0 + w, y + 36, { size: 9.5, mono: true, align: 'right', color: T.muted });
        });
        D.label(g, '±' + K.fmt(scale, 'V') + ' full scale', xm, b.y + b.h - 12, { align: 'center', size: 10, color: T.muted });
      }

      function narrate() {
        const op = m();
        let note;
        if (nul && Math.abs(temp - 25) < 0.5) note = '**Nulled.** At 25 °C the trimmer cancels the whole output error, so the meter reads zero. Now change the temperature: $V_{os}$ drifts by about ' + K.fmt(op.drift, 'V') + '/°C' + (op.ibDoubles ? ' and the JFET bias current doubles every 10 °C' : '') + ', and the error returns.';
        else if (nul) note = '**Drift.** The null was set at 25 °C. At ' + temp + ' °C the offset has drifted by ' + K.fmt(op.drift * (temp - 25), 'V') + ', multiplied by $G_n$ = ' + K.sig(res.Gn, 4) + '. Only a better op-amp (lower drift) or a chopper/auto-zero type fixes this.';
        else if (comp) note = '**Compensated.** $R_{comp} = R_i \\parallel R_f$ makes the two inputs see the same resistance, so the two bias-current errors cancel. What remains is set by the **offset current** $I_{OS}$: about $I_{OS}R_f$.';
        else if (Math.abs(res.eIBm) > Math.abs(res.eVos)) note = '**Bias current dominates.** ' + K.fmt(res.p.IBm, 'A') + ' through ' + K.ohm(Rf) + ' gives more error than the offset voltage. Large feedback resistors make bias-current errors grow — try the compensation resistor, smaller resistors, or a JFET-input op-amp.';
        else note = '**Offset voltage dominates.** $V_{os}$ = ' + K.fmt(res.p.Vos, 'V') + ' looks tiny, but it is amplified by the noise gain $1 + R_f/R_i$ = ' + K.sig(res.Gn, 4) + '. High gain means large output offset.';
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }
      }

      const roG = ctx.readout('Noise gain $G_n = 1 + R_f/R_i$');
      const roO = ctx.readout('Output error $V_{out}$', { color: 'var(--c-accent)' });
      const roI = ctx.readout('Referred to the input');
      const loop = ctx.loop(() => {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        drawSchematic(T, L.sch);
        drawBars(T, L.bar);
        roG.set(K.sig(res.Gn, 4));
        roO.set(Math.abs(res.out) < 1e-9 ? '0 V' : K.fmt(res.out, 'V'));
        roI.set(Math.abs(res.out) < 1e-9 ? '0 V' : K.fmt(res.out / res.Gn, 'V'));
        narrate();
      }, { autoplay: false });

      const upd = () => { compute(); loop.redraw(); };
      const selM = ctx.select({ label: 'Op-amp type', options: K.OPAMP_LIST.map((k) => [k, K.OPAMPS[k].short + ' · ' + K.fmt(K.OPAMPS[k].Vos, 'V') + ' · ' + K.fmt(K.OPAMPS[k].IB, 'A')]), value: model, onChange: (v) => { model = v; upd(); } });
      const sRf = ctx.slider({ label: 'Feedback resistor $R_f$', min: 0, max: RFS.length - 1, step: 1, value: RFS.indexOf(Rf), fmt: (i) => K.ohm(RFS[i]), onInput: (i) => { Rf = RFS[i]; upd(); } });
      const sRi = ctx.slider({ label: 'Input resistor $R_i$', min: 0, max: RIS.length - 1, step: 1, value: RIS.indexOf(Ri), fmt: (i) => K.ohm(RIS[i]), onInput: (i) => { Ri = RIS[i]; upd(); } });
      const tgC = ctx.toggle({ label: 'Compensation resistor $R_{comp} = R_i \\parallel R_f$', value: comp, onChange: (v) => { comp = !!v; upd(); } });
      const tgN = ctx.toggle({ label: 'Null the output at 25 °C', value: nul, onChange: (v) => { nul = !!v; upd(); } });
      const sT = ctx.slider({ label: 'Temperature', min: 0, max: 85, step: 5, value: temp, fmt: (v) => v + ' °C', onInput: (v) => { temp = v; upd(); } });

      compute();
      return {
        state,
        set(p) {
          if (p.model && K.OPAMPS[p.model]) { model = p.model; selM.input.value = model; }
          if (p.Rf != null) { Rf = RFS[K.nearestIndex(RFS, Number(p.Rf))]; sRf.set(RFS.indexOf(Rf)); }
          if (p.Ri != null) { Ri = RIS[K.nearestIndex(RIS, Number(p.Ri))]; sRi.set(RIS.indexOf(Ri)); }
          if (p.comp != null) { comp = !!p.comp; tgC.input.checked = comp; }
          if (p.nul != null) { nul = !!p.nul; tgN.input.checked = nul; }
          if (p.temp != null) { temp = K.clamp(Math.round(Number(p.temp) / 5) * 5, 0, 85); sT.set(temp); }
          upd();
        },
        destroy() {},
      };
    },
  });
})();
