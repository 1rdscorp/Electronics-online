/* Transistor amplifiers — sim: small-signal-inside (animation)
 * Graphical analysis of a common-emitter stage on its collector characteristic curves:
 * the base current wiggles around I_BQ, the operating point slides along the AC load line,
 * the collector current follows (time running to the left) and the collector–emitter voltage
 * swings the opposite way (time running downward). Clipping appears at saturation and cutoff.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A = EL.ampKit;
  const AK = EL.acKit;

  EL.sim('small-signal-inside', {
    title: 'A small signal on the collector curves',
    kind: 'animation',
    category: 'analog',
    subcategory: 'amplifiers',
    description: 'The input wiggles the base current, the operating point slides up and down the AC load line on the transistor’s collector curves, and the collector voltage swings the opposite way — larger, and clipped if the Q-point is off-center.',
    howto:
      '* The input panel shows the base current $i_B = I_{BQ} + i_b$: a small sine around the DC value set by the bias.\n' +
      '* Each value of $i_B$ picks one collector curve. Where that curve crosses the **AC load line** is the operating point at that instant.\n' +
      '* Follow the projections: to the left, the collector current $i_C$ (time runs to the left); below, the collector–emitter voltage $v_{CE}$ (time runs downward). When $i_C$ rises, $v_{CE}$ falls: the output is **inverted**.\n' +
      '* Move the **Q-point** toward saturation (high $I_{BQ}$) or cutoff (low $I_{BQ}$) and raise the input: the side that is closer clips first.\n' +
      '* A load $R_L$ makes the AC load line steeper ($r_c = R_C \\parallel R_L$), so the same current swing gives less voltage swing.',
    defaults: { IBQ: 30e-6, ibp: 12e-6, RL: 0 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w >= 680 ? A.clamp(w * 0.56, 420, 530) : 650) });
      const g = c.g;
      const VCC = 12, RC = 2000, BETA = 100, VA = 200;
      const RLS = [0, 6000, 2000];
      let IBQ = Number(params.IBQ) || 30e-6;
      let ibp = params.ibp == null ? 12e-6 : Number(params.ibp);
      let RL = Number(params.RL) || 0;
      let showDC = true;
      let ph = 0;
      let tab = null;
      let Q = null;
      let lastNote = '';

      const icurve = (v, ib) => (ib <= 0 ? 0 : BETA * ib * (1 - Math.exp(-Math.max(0, v) / 0.15)) * (1 + v / VA));
      const rc = () => (RL > 0 ? A.par(RC, RL) : RC);

      function build() {
        const r = rc();
        // DC Q-point: curve meets the DC load line I_C = (VCC − V)/RC
        const VCEQ = A.bisect((v) => icurve(v, IBQ) - (VCC - v) / RC, 0, VCC, 1e-9);
        const ICQ = icurve(VCEQ, IBQ);
        const vOff = VCEQ + ICQ * r; // AC load line meets the V axis (cutoff)
        const iSat = ICQ + VCEQ / r; // AC load line meets the I axis
        Q = { VCEQ, ICQ, vOff, iSat, r };
        tab = [];
        const N = 240;
        for (let k = 0; k <= N; k++) {
          const p = (k / N) * Math.PI * 2;
          const ib = IBQ + ibp * Math.sin(p);
          let v, i;
          if (ib <= 0) { v = vOff; i = 0; }
          else {
            v = A.bisect((x) => icurve(x, ib) - (ICQ - (x - VCEQ) / r), 0, vOff, 1e-9);
            i = icurve(v, ib);
          }
          tab.push({ ib, v, i });
        }
        const vs = tab.map((t) => t.v), is = tab.map((t) => t.i);
        Q.vMin = Math.min(...vs); Q.vMax = Math.max(...vs);
        Q.iMin = Math.min(...is); Q.iMax = Math.max(...is);
        const sat = Q.vMin < 0.35;
        const cut = tab.some((t) => t.ib <= 0);
        Q.clip = sat && cut ? 'both' : sat ? 'saturation' : cut ? 'cutoff' : 'none';
        Q.mpp = 2 * Math.min(VCEQ, ICQ * r);
        ctx.emit(state());
      }
      const at = (p) => {
        const N = tab.length - 1;
        const f = ((((p / (Math.PI * 2)) % 1) + 1) % 1) * N;
        const i = Math.floor(f);
        const a = tab[i], b = tab[Math.min(N, i + 1)];
        const t = f - i;
        return { ib: a.ib + (b.ib - a.ib) * t, v: a.v + (b.v - a.v) * t, i: a.i + (b.i - a.i) * t };
      };
      function state() {
        return {
          IBQ, ibp, RL, RC, VCC, ICQ: Q.ICQ, VCEQ: Q.VCEQ, rc: Q.r,
          icpp: Q.iMax - Q.iMin, vcepp: Q.vMax - Q.vMin,
          Ai: ibp > 0 ? (Q.iMax - Q.iMin) / (2 * ibp) : 0, mpp: Q.mpp, clip: Q.clip,
        };
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H = c.H;
        if (W >= 680) {
          const leftW = A.clamp(W * 0.15, 90, 150);
          const rightW = A.clamp(W * 0.25, 190, 270);
          const P = { x: leftW + 58, y: 30, w: 0, h: H * 0.6 - 30 };
          P.w = W - rightW - 34 - P.x;
          const V = { x: P.x, y: P.y + P.h + 40, w: P.w, h: H - (P.y + P.h + 40) - 8 };
          return { wide: true, P, V, I: { x: 10, y: P.y, w: leftW, h: P.h }, In: { x: W - rightW - 8, y: P.y + 4, w: rightW, h: Math.min(150, P.h * 0.62) }, Txt: { x: W - rightW - 8, y: P.y + Math.min(150, P.h * 0.62) + 34, w: rightW } };
        }
        const In = { x: 8, y: 8, w: W - 16, h: 92 };
        const P = { x: 52, y: In.y + In.h + 34, w: W - 52 - 14, h: H * 0.42 };
        const V = { x: P.x, y: P.y + P.h + 40, w: P.w, h: H - (P.y + P.h + 40) - 8 };
        return { wide: false, P, V, I: null, In, Txt: null };
      }

      function panelBox(r, title, T) {
        AK.panel(g, r.x, r.y, r.w, r.h, { r: 8 });
        if (title) D.label(g, title, r.x + 8, r.y + 12, { size: 10.5, bold: true, color: T.muted });
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        const P = L.P;
        const vMaxAx = 14, iMaxAx = 7e-3;
        const map = D.axes(g, P, { x: [0, vMaxAx], y: [0, iMaxAx], ticksX: 7, ticksY: 7, fmtY: (v) => EL.util.sig(v * 1e3, 2), fmtX: (v) => EL.util.sig(v, 2) });
        D.label(g, 'I_C (mA)', P.x - 46, P.y - 14, { size: 11, color: T.muted });
        D.label(g, 'V_{CE} (V)', P.x + P.w, P.y + P.h + 27, { size: 11, color: T.muted, align: 'right' });
        const X = map.X, Y = map.Y;
        const cur = at(ph);
        g.save();
        g.beginPath();
        g.rect(P.x, P.y - 4, P.w + 2, P.h + 4);
        g.clip();
        // family of collector curves
        for (let k = 1; k <= 6; k++) {
          const ib = k * 10e-6;
          const pts = [];
          for (let s = 0; s <= 80; s++) { const v = (s / 80) * vMaxAx; pts.push([X(v), Y(icurve(v, ib))]); }
          A.poly(g, pts, A.alpha(T.muted, 0.75), 1.3);
        }
        // instantaneous curve
        if (cur.ib > 0) {
          const pts = [];
          for (let s = 0; s <= 80; s++) { const v = (s / 80) * vMaxAx; pts.push([X(v), Y(icurve(v, cur.ib))]); }
          A.poly(g, pts, T.analog, 2.4);
        }
        // load lines
        if (showDC) {
          AK.dashed(g, X(0), Y(VCC / RC), X(VCC), Y(0), T.muted, [6, 4], 1.6);
        }
        A.poly(g, [[X(0), Y(Q.iSat)], [X(Q.vOff), Y(0)]], T.accent, 2);
        // swept segment
        A.poly(g, [[X(Q.vMin), Y(Q.iMax)], [X(Q.vMax), Y(Q.iMin)]], A.alpha(T.accent, 0.55), 7);
        g.restore();
        // load-line labels (with no load the two lines coincide: one label)
        const same = Math.abs(Q.r - RC) < 1;
        let dcBox = null;
        if (showDC && !same) {
          const lx = VCC * 0.78, dx = X(lx) + 6, dy = Y((VCC - lx) / RC) - 2;
          dcBox = { x: dx - 2, y: dy - 9, w: 76, h: 18 };
          D.label(g, 'DC load line', dx, dy, { size: 10.5, color: T.muted, bg: A.alpha(T.simBg, 0.85), pad: 2 });
        }
        // curve labels (skip one that would sit under the DC label)
        for (let k = 1; k <= 6; k++) {
          const yl = Y(icurve(vMaxAx, k * 10e-6)) - 7;
          const box = { x: P.x + P.w - 40, y: yl - 8, w: 40, h: 16 };
          const hit = dcBox && box.x < dcBox.x + dcBox.w && dcBox.x < box.x + box.w && box.y < dcBox.y + dcBox.h && dcBox.y < box.y + box.h;
          if (yl > P.y + 2 && !hit) D.label(g, k * 10 + ' µA', P.x + P.w - 3, yl, { align: 'right', size: 9.5, color: T.muted, mono: true, bg: A.alpha(T.simBg, 0.8), pad: 1 });
        }
        // label anchor: a point on the AC line that is inside the plot
        const iTop = Math.min(Q.iSat * 0.88, iMaxAx * 0.86);
        const ax = Math.max(0.3, Q.VCEQ - (iTop - Q.ICQ) * Q.r);
        D.label(g, same && showDC ? 'AC load line (= DC, no load)' : 'AC load line', X(ax) + 8, Y(Q.ICQ - (ax - Q.VCEQ) / Q.r) - 12, { size: 10.5, bold: true, color: T.accent, bg: A.alpha(T.simBg, 0.85), pad: 2 });
        // Q-point and moving point
        D.dot(g, X(Q.VCEQ), Y(Q.ICQ), 6, T.warn);
        D.label(g, 'Q', X(Q.VCEQ) + 9, Y(Q.ICQ) - 10, { size: 12, bold: true, color: T.warn });
        const clipNow = cur.ib <= 0 || cur.v < 0.35;
        const opCol = clipNow ? T.bad : T.analog;
        const ox = X(cur.v), oy = Y(cur.i);
        g.save();
        g.shadowColor = opCol;
        g.shadowBlur = 12;
        D.dot(g, ox, oy, 6.5, opCol);
        g.restore();
        D.dot(g, ox, oy, 2.5, T.simBg);

        // ---- output v_CE(t): time runs downward from the axis
        const V = L.V;
        panelBox(V, '', T);
        const spanP = Math.PI * 4; // two cycles shown
        AK.dashed(g, X(Q.VCEQ), V.y + 4, X(Q.VCEQ), V.y + V.h - 4, A.alpha(T.warn, 0.7), [4, 4], 1.2);
        const pv = [];
        for (let s = 0; s <= 160; s++) {
          const f = s / 160;
          const o = at(ph - f * spanP);
          pv.push([X(o.v), V.y + 6 + f * (V.h - 12)]);
        }
        A.poly(g, pv, T.analog, 2.4);
        D.label(g, 'output v_{CE}', V.x + 8, V.y + 13, { size: 10.5, bold: true, color: T.analog, bg: A.alpha(T.panel, 0.8), pad: 2 });
        D.label(g, 'time ↓', V.x + V.w - 8, V.y + V.h - 11, { size: 10, color: T.muted, align: 'right' });
        AK.dashed(g, ox, oy, ox, V.y + 6, A.alpha(T.analog, 0.6), [3, 3], 1.2);
        // swing bracket
        if (Q.vMax - Q.vMin > 0.05) {
          const by = V.y + V.h - 22;
          AK.dim(g, X(Q.vMin), by, X(Q.vMax), by, T.ink, 6);
          D.label(g, 'Δv_{CE} = ' + EL.util.sig(Q.vMax - Q.vMin, 3) + ' V pp', (X(Q.vMin) + X(Q.vMax)) / 2, by - 11, { align: 'center', size: 10.5, mono: true, bg: A.alpha(T.panel, 0.85), pad: 2 });
        }

        // ---- collector current i_C(t): time runs leftwards (wide only)
        if (L.I) {
          const I = L.I;
          panelBox(I, '', T);
          AK.dashed(g, I.x + 4, Y(Q.ICQ), I.x + I.w - 4, Y(Q.ICQ), A.alpha(T.warn, 0.7), [4, 4], 1.2);
          const pi = [];
          for (let s = 0; s <= 120; s++) {
            const f = s / 120;
            const o = at(ph - f * spanP);
            pi.push([I.x + I.w - 6 - f * (I.w - 12), Y(o.i)]);
          }
          A.poly(g, pi, T.accent, 2.4);
          D.label(g, 'i_{C}', I.x + 7, I.y + 13, { size: 11, bold: true, color: T.accent });
          D.label(g, '← time', I.x + I.w - 7, I.y + 13, { size: 10, color: T.muted, align: 'right' });
          AK.dashed(g, ox, oy, I.x + I.w - 6, oy, A.alpha(T.accent, 0.6), [3, 3], 1.2);
        } else {
          // narrow: bracket of the current swing on the I axis
          g.save();
          g.strokeStyle = T.accent;
          g.lineWidth = 5;
          g.globalAlpha = 0.7;
          g.beginPath();
          g.moveTo(P.x + 3, Y(Q.iMin));
          g.lineTo(P.x + 3, Y(Q.iMax));
          g.stroke();
          g.restore();
          AK.dashed(g, ox, oy, P.x, oy, A.alpha(T.accent, 0.6), [3, 3], 1.2);
        }

        // ---- input panel: base current
        const In = L.In;
        panelBox(In, 'INPUT  i_{B} = I_{BQ} + i_{b}', T);
        const ir = { x: In.x + 44, y: In.y + 24, w: In.w - 54, h: In.h - 32 };
        const ibMax = 70e-6;
        const iy = (ib) => ir.y + ir.h - (Math.max(0, ib) / ibMax) * ir.h;
        g.save();
        g.strokeStyle = A.alpha(T.muted, 0.35);
        g.lineWidth = 1;
        for (let k = 0; k <= 6; k += 2) {
          g.beginPath();
          g.moveTo(ir.x, iy(k * 10e-6));
          g.lineTo(ir.x + ir.w, iy(k * 10e-6));
          g.stroke();
          D.label(g, k * 10 + ' µA', ir.x - 5, iy(k * 10e-6), { size: 9.5, align: 'right', color: T.muted, mono: true });
        }
        g.restore();
        AK.dashed(g, ir.x, iy(IBQ), ir.x + ir.w, iy(IBQ), A.alpha(T.warn, 0.8), [4, 4], 1.2);
        const pb = [];
        for (let s = 0; s <= 120; s++) {
          const f = s / 120;
          const o = at(ph - (1 - f) * spanP);
          pb.push([ir.x + f * ir.w, iy(o.ib)]);
        }
        A.poly(g, pb, T.good, 2.2);
        D.dot(g, ir.x + ir.w, iy(cur.ib), 5, T.good);
        D.label(g, 'time →', ir.x + ir.w, ir.y + ir.h + 1, { size: 9.5, align: 'right', color: T.muted });

        // ---- summary text (wide)
        if (L.Txt) {
          const t = L.Txt;
          const lines = [
            ['Q-point', EL.util.sig(Q.VCEQ, 3) + ' V, ' + EL.util.sig(Q.ICQ * 1e3, 3) + ' mA', T.warn],
            ['r_{c} = R_{C} ∥ R_{L}', EL.util.ohm(Q.r), T.accent],
            ['Δi_{B}', EL.util.sig(2 * ibp * 1e6, 3) + ' µA pp', T.good],
            ['Δi_{C}', EL.util.sig((Q.iMax - Q.iMin) * 1e3, 3) + ' mA pp', T.accent],
            ['Δv_{CE}', EL.util.sig(Q.vMax - Q.vMin, 3) + ' V pp', T.analog],
            ['max. swing', EL.util.sig(Q.mpp, 3) + ' V pp', T.ink],
          ];
          lines.forEach(([a, b, col], k) => {
            D.label(g, a, t.x + 4, t.y + k * 21, { size: 11.5, color: col, bold: true });
            D.label(g, b, t.x + t.w - 4, t.y + k * 21, { size: 11.5, color: T.ink, mono: true, align: 'right' });
          });
          if (Q.clip !== 'none') D.label(g, 'CLIPPING: ' + Q.clip, t.x + 4, t.y + lines.length * 21 + 6, { size: 11.5, bold: true, color: T.bad });
        }
        narrate();
      }

      function narrate() {
        let note;
        if (Q.clip === 'saturation') note = '**Clipping at saturation.** On the input’s positive peaks the operating point runs up the AC load line into the steep part of the curves near $V_{CE} \\approx 0$: the transistor is saturated, $i_C$ cannot rise any further and the **bottom of $v_{CE}$ is flattened**. Lower the Q-point (less $I_{BQ}$) or the input.';
        else if (Q.clip === 'cutoff') note = '**Clipping at cutoff.** On the negative peaks the base current reaches zero, the transistor switches off and $v_{CE}$ jumps to the end of the AC load line — the **top of $v_{CE}$ is flattened**. Raise the Q-point or reduce the input.';
        else if (Q.clip === 'both') note = '**Overdriven:** the swing hits both saturation and cutoff, so $v_{CE}$ is flattened at the top and at the bottom. Reduce the input.';
        else if (ibp === 0) note = '**No signal.** The transistor rests at its Q-point: $I_C$ and $V_{CE}$ are steady DC values. Raise the input swing and watch the operating point move along the AC load line.';
        else note = 'A swing of ±' + EL.util.sig(ibp * 1e6, 2) + ' µA in the base current moves the operating point along the AC load line, so $i_C$ swings about ±' + EL.util.sig((Q.iMax - Q.iMin) * 500, 2) + ' mA (β times larger) and $v_{CE}$ swings about ±' + EL.util.sig((Q.vMax - Q.vMin) / 2, 2) + ' V — **opposite** to the current: when $i_C$ rises, more voltage is dropped across $r_c$ and $v_{CE}$ falls.';
        if (note !== lastNote) { lastNote = note; ctx.note(note); }
      }

      const roQ = ctx.readout('Q-point', { color: 'var(--c-warn)' });
      const roI = ctx.readout('$\\Delta i_C$ (pp)', { color: 'var(--c-accent)' });
      const roV = ctx.readout('$\\Delta v_{CE}$ (pp)', { color: 'var(--c-analog)' });
      const roA = ctx.readout('Current gain $\\Delta i_C/\\Delta i_B$');
      const loop = ctx.loop((dt) => {
        ph += dt * Math.PI * 2 * 0.3;
        draw();
        roQ.set(EL.util.sig(Q.VCEQ, 3) + ' V · ' + EL.util.sig(Q.ICQ * 1e3, 3) + ' mA');
        roI.set(EL.util.sig((Q.iMax - Q.iMin) * 1e3, 3) + ' mA');
        roV.set(EL.util.sig(Q.vMax - Q.vMin, 3) + ' V');
        roA.set(ibp > 0 ? EL.util.sig((Q.iMax - Q.iMin) / (2 * ibp), 3) : '—');
      });
      ctx.playbar(loop, { reset: () => { ph = 0; } });
      const sQ = ctx.slider({ label: 'Q-point: base bias $I_{BQ}$', min: 5, max: 55, step: 1, value: Math.round(IBQ * 1e6), fmt: (v) => v + ' µA', onInput: (v) => { IBQ = v * 1e-6; build(); loop.redraw(); } });
      const sI = ctx.slider({ label: 'Input swing $i_b$ (peak)', min: 0, max: 40, step: 1, value: Math.round(ibp * 1e6), fmt: (v) => '±' + v + ' µA', onInput: (v) => { ibp = v * 1e-6; build(); loop.redraw(); } });
      const selL = ctx.select({ label: 'Load $R_L$ (with $R_C$ = 2 kΩ)', options: RLS.map((v) => [v, v ? EL.util.ohm(v) : 'none']), value: RL, onChange: (v) => { RL = Number(v); build(); loop.redraw(); } });
      ctx.toggle({ label: 'DC load line', value: showDC, onChange: (x) => { showDC = x; loop.redraw(); } });
      build();
      return {
        state,
        set(p) {
          if (p.IBQ != null) { IBQ = Number(p.IBQ); sQ.set(Math.round(IBQ * 1e6)); }
          if (p.ibp != null) { ibp = Number(p.ibp); sI.set(Math.round(ibp * 1e6)); }
          if (p.RL != null) { RL = Number(p.RL); selL.input.value = String(RL); }
          build();
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
