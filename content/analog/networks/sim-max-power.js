/* Network analysis — sim: max-power-transfer (interactive)
 * A Thevenin source drives a load. Sweep the load resistance and watch the load power peak when
 * R_L = R_TH, while the efficiency keeps climbing. Both resistors glow with the heat they dissipate.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const U = EL.util;
  const K = EL.netKit;

  EL.sim('max-power-transfer', {
    title: 'Maximum power transfer',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'dc-circuits',
    description: 'Drive a load from a Thevenin source and sweep its resistance: the load power peaks when $R_L$ equals $R_{TH}$, but only half of the power then reaches the load.',
    howto:
      '* Drag **$R_L$** and watch the operating point move along the power curve. The peak is always at $R_L = R_{TH}$.\n' +
      '* The glow around each resistor shows how much power it turns into heat. At the peak, $R_{TH}$ and $R_L$ glow equally: the efficiency is 50 %.\n' +
      '* The dashed curve is the efficiency $\\eta = R_L/(R_L + R_{TH})$. It keeps rising as $R_L$ grows, even though the load power falls.',
    defaults: { VTH: 10, RTH: 1000, RL: 470 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 600 ? 520 : Math.round(Math.min(420, Math.max(360, w * 0.48)))) });
      const g = c.g;
      let VTH = Number(params.VTH) || 10;
      let RTH = Number(params.RTH) || 1000;
      let RL = Number(params.RL) || 470;
      let ph = 0;

      const calc = (rl) => {
        const I = VTH / (RTH + rl);
        return { I, VL: I * rl, PL: I * I * rl, Pint: I * I * RTH, eff: rl / (rl + RTH) };
      };
      const Pmax = () => (VTH * VTH) / (4 * RTH);
      function state() {
        const r = calc(RL);
        return { VTH, RTH, RL, IL: r.I, VL: r.VL, PL: r.PL, Pint: r.Pint, Pmax: Pmax(), eff: r.eff, matched: Math.abs(RL - RTH) / RTH < 0.03 };
      }

      const slV = ctx.slider({ label: '$V_{TH}$', min: 1, max: 24, step: 0.5, value: VTH, unit: 'V', onInput: (v) => { VTH = v; update(); } });
      // A lesson may ask for a source resistance that is not a standard value (3.2 kΩ from a worked
      // example): it joins both lists, so the source can be shown and the load can match it exactly.
      const withValue = (vals, v) => (v >= vals[0] && v <= vals[vals.length - 1] && vals.indexOf(v) < 0 ? vals.concat([v]).sort((a, b) => a - b) : vals);
      const slRth = K.listSlider(ctx, { label: '$R_{TH}$', values: withValue(K.eValues(10, 10000), RTH), value: RTH, onInput: (v) => { RTH = v; update(); } });
      RTH = slRth.snap(RTH);
      const slRL = K.listSlider(ctx, { label: '$R_L$', values: withValue(K.eValues(1, 1000000, 'E24'), RTH), value: RL, onInput: (v) => { RL = v; update(); } });
      RL = slRL.snap(RL);
      /** Efficiency as text: whole per cent in the middle, finer near 0 % and 100 % so it never rounds to them. */
      const pct = (e) => {
        const p = e * 100;
        return (p < 1 || p > 99 ? Math.min(p, 99.99).toFixed(2) : p < 10 || p > 90 ? p.toFixed(1) : String(Math.round(p))) + ' %';
      };
      ctx.button('Match the load', () => { RL = slRL.setValue(RTH); update(); }, 'small ghost');
      const roP = ctx.readout('$P_L$');
      const roE = ctx.readout('Efficiency');
      const roM = ctx.readout('$P_{max}$');

      function update() {
        const s = state();
        roP.set(U.fmt(s.PL, 'W'));
        roE.set(pct(s.eff));
        roM.set(U.fmt(s.Pmax, 'W'));
        let md;
        if (s.matched) md = '**Matched:** $R_L = R_{TH}$. The load gets the most power it can, $V_{TH}^2/4R_{TH}$ = ' + U.fmt(s.Pmax, 'W') + ' — and exactly the same amount is wasted inside the source.';
        else if (RL < RTH) md = '$R_L$ is **smaller** than $R_{TH}$: plenty of current, but most of the voltage — and most of the power — is lost inside the source. Efficiency ' + pct(s.eff) + '.';
        else md = '$R_L$ is **larger** than $R_{TH}$: the load takes most of the voltage and the efficiency is high (' + pct(s.eff) + '), but the current is small, so the load power is below the maximum.';
        ctx.note(md);
        ctx.emit(s);
        if (!loop.running) loop.redraw();
      }

      /** Heat glow. f = power / P_max, the same scale for both resistors (R_TH can reach 4 × P_max). */
      function glow(x, y, f, T) {
        if (f < 0.01) return;
        const r = 18 + 22 * Math.sqrt(Math.min(f, 4));
        const gr = g.createRadialGradient(x, y, 4, x, y, r);
        gr.addColorStop(0, K.alpha(T.analog, 0.55 * Math.min(1, f + 0.15)));
        gr.addColorStop(1, K.alpha(T.analog, 0));
        g.save();
        g.fillStyle = gr;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }

      function drawCircuit(r, T, fs) {
        const s = state();
        const x0 = r.x + 52;
        const xA = r.x + r.w * 0.62;
        const xL = r.x + r.w - 46;
        const yT = r.y + 54;
        const yB = r.y + r.h - 46;
        const ym = (yT + yB) / 2;
        const pm = Pmax();
        // source box
        g.save();
        D.roundRect(g, r.x + 12, r.y + 20, xA - r.x - 12, r.h - 40, 10);
        g.strokeStyle = T.muted;
        g.setLineDash([6, 4]);
        g.lineWidth = 1.2;
        g.stroke();
        g.restore();
        D.label(g, 'source (Thevenin)', r.x + 20, r.y + r.h - 30, { size: fs - 1.5, color: T.muted });
        const loopPts = [[x0, yB], [x0, yT], [xL, yT], [xL, yB], [x0, yB]];
        D.wire(g, loopPts);
        D.flow(g, loopPts, ph * K.speedFor(s.IL) / 60, { spacing: 24, r: 3.2 });
        K.knock(g, x0, ym, 40, 26, T);
        D.battery(g, x0, ym - 8, x0, ym + 8, { volts: VTH, i: -s.IL });
        D.label(g, 'V_{TH}', x0 + 22, ym - 9, { size: fs, bold: true });
        D.label(g, K.eng(VTH, 'V'), x0 + 22, ym + 9, { size: fs - 1, mono: true, color: T.muted });
        K.knock(g, (x0 + xA) / 2, yT, 58, 22, T);
        glow((x0 + xA) / 2, yT, s.Pint / pm, T);
        D.resistor(g, (x0 + xA) / 2 - 27, yT, (x0 + xA) / 2 + 27, yT, { len: 50, ohms: RTH, v: s.IL * RTH, i: s.IL });
        D.label(g, 'R_{TH} ' + K.ohm(RTH), (x0 + xA) / 2, yT - 22, { align: 'center', size: fs, bold: true });
        K.tag(g, K.eng(s.Pint, 'W') + ' heat', (x0 + xA) / 2, yT + 24, { align: 'center', size: fs - 1, mono: true, color: T.analog }, T);
        K.knock(g, xL, ym, 22, 58, T);
        glow(xL, ym, s.PL / pm, T);
        D.resistor(g, xL, ym - 27, xL, ym + 27, { len: 50, ohms: RL, v: s.VL, i: s.IL });
        D.label(g, 'R_L', xL + 13, ym - 9, { size: fs, bold: true });
        D.label(g, K.ohm(RL), xL + 13, ym + 9, { size: fs - 1, mono: true, color: T.muted });
        K.tag(g, K.eng(s.PL, 'W'), xL - 14, ym - 9, { align: 'right', size: fs - 0.5, mono: true, bold: true, color: T.analog }, T);
        K.tag(g, K.eng(s.VL, 'V'), xL - 14, ym + 9, { align: 'right', size: fs - 1, mono: true, color: T.field }, T);
        D.dot(g, xA, yT, 4.5, T.metal);
        D.dot(g, xA, yB, 4.5, T.metal);
        D.label(g, 'I = ' + K.eng(s.IL, 'A'), (xA + xL) / 2, yT - 16, { align: 'center', size: fs - 0.5, mono: true, bold: true, color: T.analog });
      }

      function drawPlot(r, T, fs) {
        K.panel(g, r, T, { fill: K.alpha(T.panel, 0.5) });
        // two decades either side of R_TH, stretched when the load is further out so the point stays on the curve
        const lo = Math.log10(Math.min(RTH / 50, RL));
        const hi = Math.log10(Math.max(RTH * 50, RL));
        const pr = { x: r.x + 46, y: r.y + 30, w: r.w - 92, h: r.h - 76 };
        const pm = Pmax();
        const X = (R) => pr.x + ((Math.log10(R) - lo) / (hi - lo)) * pr.w;
        const Y = (P) => pr.y + pr.h - (P / (pm * 1.15)) * pr.h;
        const Ye = (e) => pr.y + pr.h - e * pr.h;
        // grid at decades
        g.save();
        g.strokeStyle = T.grid;
        g.lineWidth = 1;
        for (let d = Math.ceil(lo); d <= Math.floor(hi); d++) {
          for (const m of [1, 2, 5]) {
            const v = m * Math.pow(10, d);
            if (Math.log10(v) < lo || Math.log10(v) > hi) continue;
            g.beginPath();
            g.moveTo(Math.round(X(v)) + 0.5, pr.y);
            g.lineTo(Math.round(X(v)) + 0.5, pr.y + pr.h);
            g.stroke();
          }
        }
        for (let j = 0; j <= 4; j++) {
          const y = Math.round(pr.y + (j * pr.h) / 4) + 0.5;
          g.beginPath();
          g.moveTo(pr.x, y);
          g.lineTo(pr.x + pr.w, y);
          g.stroke();
        }
        g.strokeStyle = T.muted;
        g.lineWidth = 1.5;
        g.strokeRect(pr.x, pr.y, pr.w, pr.h);
        g.restore();
        for (let d = Math.ceil(lo); d <= Math.floor(hi); d++) {
          const v = Math.pow(10, d);
          D.label(g, K.ohm(v), X(v), pr.y + pr.h + 12, { align: 'center', size: 10.5, mono: true, color: T.muted });
        }
        D.label(g, 'R_L (log scale)', pr.x + pr.w, pr.y + pr.h + 28, { align: 'right', size: 11.5, color: T.muted });
        D.label(g, 'P_L', pr.x - 6, pr.y - 12, { align: 'center', size: 12, bold: true, color: T.analog });
        D.label(g, K.short(pm, 'W'), pr.x - 5, Y(pm), { align: 'right', size: 10.5, mono: true, color: T.analog });
        D.label(g, '0', pr.x - 5, pr.y + pr.h, { align: 'right', size: 10.5, mono: true, color: T.muted });
        D.label(g, 'η', pr.x + pr.w + 5, pr.y - 15, { size: 12.5, bold: true, color: T.accent });
        ['0', '50 %', '100 %'].forEach((t, i) => D.label(g, t, pr.x + pr.w + 5, Ye(i / 2), { size: 10.5, mono: true, color: T.accent }));
        // R_L = R_TH marker
        g.save();
        g.strokeStyle = T.muted;
        g.setLineDash([4, 4]);
        g.beginPath();
        g.moveTo(X(RTH), pr.y);
        g.lineTo(X(RTH), pr.y + pr.h);
        g.stroke();
        g.restore();
        K.tag(g, 'R_L = R_{TH}', X(RTH), pr.y + pr.h - 12, { align: 'center', size: 11, bold: true, color: T.muted }, T);
        // curves
        const P = [];
        const E = [];
        for (let i = 0; i <= 160; i++) {
          const R = Math.pow(10, lo + ((hi - lo) * i) / 160);
          const s = calc(R);
          P.push([X(R), Y(s.PL)]);
          E.push([X(R), Ye(s.eff)]);
        }
        D.wire(g, E, { color: T.accent, width: 2, dash: [6, 4] });
        D.wire(g, P, { color: T.analog, width: 2.6 });
        // operating point
        const s = calc(RL);
        const xr = K.clamp(X(RL), pr.x, pr.x + pr.w);
        g.save();
        g.strokeStyle = T.ink;
        g.lineWidth = 1;
        g.setLineDash([2, 3]);
        g.beginPath();
        g.moveTo(xr, pr.y + pr.h);
        g.lineTo(xr, Math.min(Y(s.PL), Ye(s.eff)));
        g.stroke();
        g.restore();
        D.dot(g, xr, Y(s.PL), 6, T.analog);
        D.dot(g, xr, Ye(s.eff), 5, T.accent);
        const right = xr > pr.x + pr.w * 0.62;
        K.tag(g, K.eng(s.PL, 'W'), xr + (right ? -10 : 10), Y(s.PL) - 12, { align: right ? 'right' : 'left', size: fs - 1, mono: true, bold: true, color: T.analog }, T);
      }

      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        c.clear();
        const W = c.W;
        const H = c.H;
        if (W >= 600) {
          const cw = Math.round(W * 0.42);
          drawCircuit({ x: 4, y: 6, w: cw - 8, h: H - 12 }, T, 12.5);
          drawPlot({ x: cw, y: 8, w: W - cw - 8, h: H - 16 }, T, 12.5);
        } else {
          drawCircuit({ x: 4, y: 4, w: W - 8, h: 220 }, T, 12);
          drawPlot({ x: 6, y: 232, w: W - 12, h: H - 240 }, T, 12);
        }
        ph += dt * 60;
      });
      ctx.playbar(loop, { reset: () => { ph = 0; } });
      update();

      return {
        state,
        set(p) {
          if (p.VTH != null) { VTH = K.clamp(Number(p.VTH), 1, 24); slV.set(VTH); }
          if (p.RTH != null) RTH = slRth.setValue(p.RTH);
          if (p.RL != null) RL = slRL.setValue(p.RL);
          update();
        },
        destroy() {},
      };
    },
  });
})();
