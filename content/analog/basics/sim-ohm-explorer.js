/* Electricity Fundamentals — interactive V–I graph for Ohm’s law. */
EL.sim('ohm-explorer', {
  title: 'Ohm’s law explorer: the V–I graph',
  kind: 'interactive',
  category: 'analog',
  subcategory: 'basics',
  description: 'Drag the operating point along the straight line of a resistor, tilt the line to change R, and compare two resistors — the slope of each line is 1/R.',
  howto:
    '**Drag the dot** left and right to change the voltage — it can only move along the line, because for a resistor $I = V/R$. ' +
    '**Drag anywhere else** on the graph to tilt the line: a steeper line means *more* current for the same voltage, i.e. a *smaller* resistance. ' +
    'Switch on **Compare** to add a second resistor, and try the **Open** and **Short** faults.',
  defaults: { V: 6, R: 1000, R2: 2200, compare: false, Imax: 15 },
  create(root, params, ctx) {
    const K = EL.basicsKit;
    const D = EL.draw;
    const c = ctx.canvas({ aspect: 16 / 10, minHeight: 340, maxHeight: 470 });
    const g = c.g;
    const VMAX = 12;
    const RVALS = [];
    [100, 1000].forEach((dec) => EL.util.E.E12.forEach((b) => RVALS.push(Math.round(b * dec))));
    RVALS.push(10000);
    const RV = RVALS.filter((r) => r >= 220 && r <= 10000);
    let V = Math.max(0, Math.min(VMAX, Number(params.V) || 6));
    let RA = nearestR(Number(params.R) || 1000);
    let RB = nearestR(Number(params.R2) || 2200);
    let compare = !!params.compare;
    let Imax = Number(params.Imax) === 60 ? 0.06 : 0.015;
    let fault = 'none';
    let drag = null;
    let plot = null;
    let phase = 0;

    function nearestR(r) {
      let best = RV[0];
      RV.forEach((x) => { if (Math.abs(Math.log(x / r)) < Math.abs(Math.log(best / r))) best = x; });
      return best;
    }
    function IA() {
      if (fault === 'open') return 0;
      if (fault === 'short') return Infinity;
      return V / RA;
    }

    function layout() {
      const W = c.W, H = c.H;
      const side = W >= 640;
      const px = 58, py = 34;
      const pw = (side ? W * 0.64 : W) - px - 22;
      const ph = H - py - 52;
      return { side, x: px, y: py, w: pw, h: ph, sx: side ? W * 0.64 + 6 : 0 };
    }

    function draw(dt) {
      const T = ctx.theme();
      const W = c.W, H = c.H;
      c.clear();
      const Lr = layout();
      const fmtI = (v) => EL.util.sig(v * 1000, 3);
      const map = D.axes(g, Lr, { x: [0, VMAX], y: [0, Imax], ticksX: 6, ticksY: Imax > 0.02 ? 6 : 5, fmtY: fmtI, xLabel: 'voltage V (volts)', yLabel: 'current I (mA)' });
      plot = { Lr, map };
      const top = Lr.y, right = Lr.x + Lr.w;
      const lineEnd = (R) => {
        // end point of I = V/R inside the plot box
        const vEnd = Math.min(VMAX, Imax * R);
        return [vEnd, vEnd / R];
      };
      g.save();
      g.beginPath();
      g.rect(Lr.x - 2, Lr.y - 2, Lr.w + 4, Lr.h + 4);
      g.clip();
      // resistor B
      if (compare && fault === 'none') {
        const [ve, ie] = lineEnd(RB);
        D.plot(g, map, [[0, 0], [ve, ie]], { color: T.accent, width: 2.5 });
      }
      // resistor A (or fault)
      let slope = null;
      if (fault === 'open') {
        D.plot(g, map, [[0, 0], [VMAX, 0]], { color: T.bad, width: 4 });
      } else if (fault === 'short') {
        D.plot(g, map, [[0, 0], [0, Imax]], { color: T.bad, width: 4 });
      } else {
        const [ve, ie] = lineEnd(RA);
        D.plot(g, map, [[0, 0], [ve, ie]], { color: T.analog, width: 3 });
        // slope triangle
        const v1 = Math.min(VMAX * 0.25, (Imax * RA) * 0.25);
        const dv = Math.max(0.5, Math.round(Math.min(VMAX, Imax * RA) * 0.35 * 2) / 2);
        const p1 = [map.X(v1), map.Y(v1 / RA)], p2 = [map.X(v1 + dv), map.Y(v1 / RA)], p3 = [map.X(v1 + dv), map.Y((v1 + dv) / RA)];
        g.strokeStyle = K.rgba(T.analog, 0.8);
        g.lineWidth = 1.5;
        g.setLineDash([4, 3]);
        g.beginPath();
        g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]);
        g.stroke();
        g.setLineDash([]);
        slope = { p1, p2, p3, dv };
      }
      // operating points
      const I = IA();
      if (compare && fault === 'none') point(T, map, V, V / RB, T.accent, false);
      if (fault === 'short') {
        const x = map.X(0);
        D.arrow(g, x + 18, top + 60, x + 18, top + 8, { color: T.bad, width: 3, head: 11 });
      } else point(T, map, V, I, fault === 'open' ? T.bad : T.analog, true);
      // slope-triangle labels last, on a backing, so no line or dashed guide runs through the figures
      if (slope) {
        const { p1, p2, p3, dv } = slope;
        const bg = K.rgba(T.simBg, 0.85);
        D.label(g, 'ΔV = ' + EL.util.sig(dv, 3) + ' V', (p1[0] + p2[0]) / 2, p2[1] + 12, { align: 'center', size: 11, mono: true, color: T.analog, bg });
        D.label(g, 'ΔI = ' + EL.util.sig((dv / RA) * 1000, 3) + ' mA', p2[0] + 6, (p2[1] + p3[1]) / 2, { size: 11, mono: true, color: T.analog, bg });
      }
      g.restore();

      // labels on the lines (outside clip so they never get cut)
      if (fault === 'none') {
        lineLabel(T, map, RA, T.analog, 'R_1');
        if (compare) lineLabel(T, map, RB, T.accent, 'R_2');
      } else if (fault === 'open') {
        D.label(g, 'open: R = ∞, I = 0 at every voltage', Lr.x + Lr.w - 4, map.Y(0) - 12, { align: 'right', size: 12, bold: true, color: T.bad, bg: K.rgba(T.simBg, 0.85) });
      } else {
        D.label(g, 'short: R ≈ 0 → I huge, off the scale', map.X(0) + 34, top + 22, { size: 12, bold: true, color: T.bad, bg: K.rgba(T.simBg, 0.85) });
      }
      // off-scale warning: an arrow where the point left the graph, the words beside it and always inside the plot
      if (fault === 'none' && I > Imax) {
        const xv = map.X(V);
        const txt = ctx.fmt(I, 'A') + ' is off this scale';
        const w = txt.length * 6.8 + 8;
        const room = xv + 12 + w <= right;
        let ty = top + 36;
        if (!room) {
          // no room beside the arrow: sit against the right edge, low enough for the line to have passed to the left
          const vLeft = ((right - 16 - w - Lr.x) / Lr.w) * VMAX;
          ty = Math.max(ty, map.Y(Math.min(Imax, vLeft / RA)) + 12);
        }
        D.arrow(g, xv, top + 26, xv, top + 4, { color: T.warn, width: 2.5, head: 9 });
        D.label(g, txt, room ? xv + 12 : right - 6, ty, { align: room ? 'left' : 'right', size: 11.5, bold: true, color: T.warn, bg: K.rgba(T.simBg, 0.9) });
      }

      if (Lr.side) sidePanel(T, Lr, dt);
    }

    function point(T, map, v, i, col, main) {
      const x = map.X(v), y = map.Y(Math.min(i, Imax * 1.02));
      if (i > Imax) return;
      g.save();
      g.strokeStyle = K.rgba(col, 0.6);
      g.lineWidth = 1.2;
      g.setLineDash([3, 4]);
      g.beginPath();
      g.moveTo(x, y); g.lineTo(x, map.Y(0));
      g.moveTo(x, y); g.lineTo(map.X(0), y);
      g.stroke();
      g.setLineDash([]);
      if (main) {
        g.fillStyle = K.rgba(col, drag === 'point' ? 0.35 : 0.2);
        g.beginPath();
        g.arc(x, y, 15, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = col;
      g.strokeStyle = ctx.theme().simBg;
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(x, y, main ? 8 : 6, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();
      const T2 = ctx.theme();
      D.label(g, EL.util.sig(i * 1000, 3) + ' mA', map.X(0) + 5, y - 9, { size: 11, bold: true, mono: true, color: col, bg: K.rgba(T2.simBg, 0.85) });
      if (main) D.label(g, EL.util.sig(v, 3) + ' V', x, map.Y(0) - 10, { align: 'center', size: 11, bold: true, mono: true, color: col, bg: K.rgba(T2.simBg, 0.85) });
    }

    function lineLabel(T, map, R, col, name) {
      const vEnd = Math.min(VMAX, Imax * R);
      const x = map.X(vEnd), y = map.Y(vEnd / R);
      const txt = name + ' = ' + K.ohm(R);
      const atTop = vEnd < VMAX;
      D.label(g, txt, atTop ? x - 4 : x - 4, atTop ? y + 14 : y - 14, { align: 'right', size: 12.5, bold: true, color: col, bg: K.rgba(T.simBg, 0.85) });
    }

    function sidePanel(T, Lr, dt) {
      const W = c.W, H = c.H;
      const x0 = Lr.sx + 8, x1 = W - 16;
      const w = x1 - x0;
      // circuit
      const cy0 = 46, cy1 = Math.min(H * 0.52, 200);
      const bx = x0 + 18, rx = x1 - 30;
      D.label(g, 'The circuit', x0, 20, { size: 12.5, bold: true, color: T.ink });
      const path = [[bx, (cy0 + cy1) / 2 - 14], [bx, cy0], [rx, cy0], [rx, cy1], [bx, cy1], [bx, (cy0 + cy1) / 2 + 14]];
      D.wire(g, [[bx, (cy0 + cy1) / 2 - 14], [bx, cy0], [(bx + rx) / 2 - 15, cy0]]);
      D.wire(g, [[(bx + rx) / 2 + 15, cy0], [rx, cy0], [rx, (cy0 + cy1) / 2 - 30]]);
      D.wire(g, [[rx, (cy0 + cy1) / 2 + 30], [rx, cy1], [bx, cy1], [bx, (cy0 + cy1) / 2 + 14]]);
      // the loop current (Infinity when shorted: then the meter is given none)
      const Il = IA(), Ik = isFinite(Il) ? Il : undefined;
      D.battery(g, bx, (cy0 + cy1) / 2 - 14, bx, (cy0 + cy1) / 2 + 14, { volts: V, i: Ik === undefined ? undefined : -Ik });
      D.meterSymbol(g, (bx + rx) / 2, cy0, 'A', { r: 14, i: Ik });
      const ym = (cy0 + cy1) / 2;
      if (fault === 'open') {
        D.wire(g, [[rx, ym - 30], [rx, ym - 8]]);
        D.wire(g, [[rx, ym + 8], [rx, ym + 30]]);
      } else if (fault === 'short') {
        D.resistor(g, rx, ym - 30, rx, ym + 30, { len: 44, ohms: 0, v: 0, i: 0 });
        D.wire(g, [[rx, ym - 30], [rx - 22, ym - 30], [rx - 22, ym + 30], [rx, ym + 30]], { color: T.bad, width: 3 });
      } else D.resistor(g, rx, ym - 30, rx, ym + 30, { len: 44, color: T.analog, ohms: RA, v: V, i: Il });
      D.label(g, ctx.fmt(V, 'V'), bx + 24, ym, { size: 11.5, bold: true, mono: true });
      D.label(g, fault === 'open' ? 'open' : fault === 'short' ? 'shorted' : K.ohm(RA), rx - 30, ym, { align: 'right', size: 11.5, bold: true, mono: true, color: fault === 'none' ? T.analog : T.bad });
      const I = IA();
      if (I > 0) {
        phase += (dt || 0) * (isFinite(I) ? 120 * (I / (I + 0.004)) : 200);
        D.flow(g, path, phase, { spacing: 18, r: 3 });
      }
      // equation card
      let y = cy1 + 34;
      const lines = [];
      if (fault === 'none') {
        lines.push(['I = V / R', T.muted, false]);
        lines.push([EL.util.sig(V, 3) + ' V ÷ ' + K.ohm(RA), T.ink, true]);
        lines.push(['= ' + ctx.fmt(I, 'A'), T.analog, true]);
        lines.push(['slope = 1/R = ' + EL.util.sig(1000 / RA, 3) + ' mA/V', T.muted, true]);
        if (compare) lines.push(['R₂: I = ' + ctx.fmt(V / RB, 'A'), T.accent, true]);
      } else if (fault === 'open') {
        lines.push(['Open: R = ∞', T.bad, false]);
        lines.push(['I = V / ∞ = 0', T.ink, true]);
        lines.push(['full V across the gap', T.muted, false]);
      } else {
        lines.push(['Short: R ≈ 0', T.bad, false]);
        lines.push(['I = V / 0 → huge', T.ink, true]);
        lines.push(['a fuse should blow', T.muted, false]);
      }
      lines.forEach(([t, col, mono]) => {
        if (y > H - 10) return;
        D.label(g, t, x0, y, { size: w < 200 ? 11.5 : 13, mono, bold: col !== T.muted, color: col });
        y += 22;
      });
    }

    /* ---------------- narration and readouts ---------------- */
    const roV = ctx.readout('Voltage V');
    const roI = ctx.readout('Current I', { big: true, color: 'var(--c-analog)' });
    const roR = ctx.readout('Resistance R');
    const roS = ctx.readout('Slope ΔI/ΔV');
    const roB = ctx.readout('Current through R₂', { color: 'var(--c-accent)' });
    function update() {
      const I = IA();
      roV.set(ctx.fmt(V, 'V'));
      roI.set(fault === 'short' ? 'very large' : ctx.fmt(I, 'A'));
      roR.set(fault === 'open' ? '∞ (open)' : fault === 'short' ? '≈ 0 (short)' : K.ohm(RA));
      roS.set(fault === 'none' ? EL.util.sig(1000 / RA, 3) + ' mA/V' : fault === 'open' ? '0' : '∞');
      roB.style.display = compare && fault === 'none' ? '' : 'none';
      roB.set(ctx.fmt(V / RB, 'A'));
      rbSlider.style.display = compare ? '' : 'none';
      let md;
      if (fault === 'open') {
        md = '**Open circuit.** A break in the path has infinite resistance, so $I = V/\\infty = 0$ at every voltage — the “line” lies flat along the V axis. All of the supply voltage appears across the break.';
      } else if (fault === 'short') {
        md = '**Short circuit.** A path of almost zero resistance means $I = V/R$ becomes enormous — the line stands vertical on the current axis. Only the wiring and the source limit the current, which is why circuits need fuses.';
      } else {
        md = '**' + ctx.fmt(V, 'V') + '** across **' + K.ohm(RA) + '**: $I = V/R$ = **' + ctx.fmt(V / RA, 'A') + '**. Every point on the line obeys the same rule, so doubling V doubles I. ' +
          'The slope of the line is $\\Delta I/\\Delta V = 1/R$ = ' + EL.util.sig(1000 / RA, 3) + ' mA per volt.';
        if (compare) {
          md += RA === RB ? ' Both resistors are equal, so the lines coincide.' : ' At the same voltage the **smaller** resistance carries more current — its line is **steeper** (' + (RA < RB ? '$R_1$' : '$R_2$') + ' here). $R_2$ = ' + K.ohm(RB) + ' carries **' + ctx.fmt(V / RB, 'A') + '**.';
        }
        if (V / RA > Imax) md += ' The point for $R_1$ is above the top of this graph: switch **Current scale** to 0–60 mA to bring it back into view.';
        else if (compare && V / RB > Imax) md += ' The point for $R_2$ is above the top of this graph: switch **Current scale** to 0–60 mA to see it.';
      }
      ctx.note(md);
      ctx.emit({ V, R: RA, I: V / RA, R2: RB, fault });
    }

    /* ---------------- input ---------------- */
    function pointerToVI(p) {
      const { Lr } = plot;
      const v = ((p.x - Lr.x) / Lr.w) * VMAX;
      const i = ((Lr.y + Lr.h - p.y) / Lr.h) * Imax;
      return [v, i];
    }
    c.cv.addEventListener('pointerdown', (e) => {
      if (!plot) return;
      const p = c.pos(e);
      const { Lr, map } = plot;
      if (p.x < Lr.x - 20 || p.x > Lr.x + Lr.w + 20 || p.y < Lr.y - 20 || p.y > Lr.y + Lr.h + 20) return;
      const I = IA();
      const px = map.X(V), py = map.Y(Math.min(isFinite(I) ? I : Imax, Imax));
      drag = Math.hypot(p.x - px, p.y - py) < 24 || fault !== 'none' ? 'point' : 'line';
      c.cv.setPointerCapture && c.cv.setPointerCapture(e.pointerId);
      move(p);
      e.preventDefault();
    });
    function move(p) {
      const [v, i] = pointerToVI(p);
      if (drag === 'point') {
        V = Math.max(0, Math.min(VMAX, Math.round(v * 10) / 10));
        vSlider.set(V);
      } else if (drag === 'line' && v > 0.2 && i > 0) {
        RA = nearestR(v / i);
        raSlider.set(RV.indexOf(RA));
      }
      update();
      loop.redraw();
    }
    c.cv.addEventListener('pointermove', (e) => {
      const p = c.pos(e);
      if (drag) return move(p);
      if (!plot) return;
      const { map } = plot;
      const I = IA();
      const near = Math.hypot(p.x - map.X(V), p.y - map.Y(Math.min(isFinite(I) ? I : Imax, Imax))) < 24;
      c.cv.style.cursor = near ? 'grab' : 'crosshair';
    });
    const end = () => { drag = null; loop.redraw(); };
    c.cv.addEventListener('pointerup', end);
    c.cv.addEventListener('pointercancel', end);

    const vSlider = ctx.slider({ label: 'Voltage V', min: 0, max: VMAX, step: 0.1, value: V, unit: 'V', onInput: (v) => { V = v; update(); loop.redraw(); } });
    const raSlider = ctx.slider({ label: 'Resistance R₁', min: 0, max: RV.length - 1, step: 1, value: RV.indexOf(RA), fmt: (k) => K.ohm(RV[k]), onInput: (k) => { RA = RV[k]; update(); loop.redraw(); } });
    const rbSlider = ctx.slider({ label: 'Resistance R₂', min: 0, max: RV.length - 1, step: 1, value: RV.indexOf(RB), fmt: (k) => K.ohm(RV[k]), onInput: (k) => { RB = RV[k]; update(); loop.redraw(); } });
    const cmpTg = ctx.toggle({ label: 'Compare a second resistor', value: compare, onChange: (v) => { compare = v; update(); loop.redraw(); } });
    ctx.segmented({ label: 'Fault', options: [['none', 'Normal'], ['open', 'Open'], ['short', 'Short']], value: fault, onChange: (v) => { fault = v; update(); loop.redraw(); } });
    ctx.segmented({ label: 'Current scale', options: [['15', '0–15 mA'], ['60', '0–60 mA']], value: Imax > 0.02 ? '60' : '15', onChange: (v) => { Imax = Number(v) / 1000; update(); loop.redraw(); } });

    const loop = ctx.loop((dt) => draw(dt));
    ctx.onSettings(() => loop.redraw());
    update();

    return {
      state: () => ({ V, R: RA, I: IA(), R2: RB, compare, fault }),
      set: (p) => {
        if (p.V != null) { V = Math.max(0, Math.min(VMAX, Number(p.V))); vSlider.set(V); }
        if (p.R != null) { RA = nearestR(Number(p.R)); raSlider.set(RV.indexOf(RA)); }
        if (p.R2 != null) { RB = nearestR(Number(p.R2)); rbSlider.set(RV.indexOf(RB)); }
        if (p.compare != null) { compare = !!p.compare; cmpTg.input.checked = compare; }
        update();
        loop.redraw();
      },
    };
  },
});
