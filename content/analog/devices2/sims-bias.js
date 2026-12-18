/* More semiconductor devices — transistor biasing sims:
 *   load-line          collector curves, DC load line and Q-point for base bias and voltage-divider bias
 *   transistor-switch  bench: a BJT switching an LED or relay from a logic input (R_B choice, saturation, flyback)
 */

/* ======================================================================
 * load-line
 * ==================================================================== */
EL.sim('load-line', {
  title: 'DC load line and Q-point',
  kind: 'interactive',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'Collector characteristic curves with the DC load line set by $V_{CC}$ and $R_C$ (plus $R_E$). Change the bias resistors or the transistor’s β and watch the Q-point slide along the load line — a lot with base bias, hardly at all with voltage-divider bias.',
  howto:
    '* The gray curves are the transistor’s collector characteristics, one for each base current. The straight **load line** joins $I_{C(sat)} = V_{CC}/(R_C + R_E)$ on the current axis to $V_{CE(off)} = V_{CC}$ on the voltage axis: every possible combination of $I_C$ and $V_{CE}$ for this collector circuit lies on it.\n' +
    '* The **Q-point** (orange) is where the load line crosses the curve for the actual base current. Choose its position with the bias resistors.\n' +
    '* Change **β**. The shaded strip shows where the Q-point would be for any transistor from β/2 to 2β — the spread you must expect between parts of the same type. Compare **Base bias** with **Voltage-divider bias**.\n' +
    '* The schematic shows the DC voltages you would measure from each terminal to ground.',
  defaults: { mode: 'base', VCC: 12, beta: 150, RC: 3300, RB: 1000000, R1: 47000, R2: 10000, RE: 1000, spread: true },
  create(root, params, ctx) {
    const SK = EL.semiKit;
    const D = EL.draw;
    const U = EL.util;
    const c = ctx.canvas({ height: (w) => (w >= 720 ? 430 : Math.max(620, Math.min(760, w * 1.7))) });
    const g = c.g;
    let mode = params.mode === 'divider' ? 'divider' : 'base';
    let VCC = params.VCC || 12;
    let beta = params.beta || 150;
    let RC = params.RC || 3300;
    let RB = params.RB || 1000000;
    let R1 = params.R1 || 47000;
    let R2 = params.R2 || 10000;
    let RE = params.RE || 1000;
    let spread = params.spread !== false;
    const VBE = 0.7;
    const VK = 0.1; // knee of the curves

    function bias() {
      if (mode === 'base') return { VTH: VCC, RTH: RB, RE: 0 };
      return { VTH: (VCC * R2) / (R1 + R2), RTH: (R1 * R2) / (R1 + R2), RE };
    }
    /** Operating point for current gain b. */
    function qpoint(b) {
      const B = bias();
      const re = B.RE;
      if (B.VTH <= VBE) {
        return { IB: 0, IC: 0, IE: 0, VCE: VCC, VE: 0, VB: B.VTH, VC: VCC, region: 'cutoff' };
      }
      const at = (v) => {
        const f = 1 - Math.exp(-v / VK);
        const IB = (B.VTH - VBE) / (B.RTH + (1 + b * f) * re);
        const IC = b * f * IB;
        return { IB, IC, IE: IB + IC };
      };
      let lo = 0, hi = VCC;
      for (let k = 0; k < 60; k++) {
        const v = (lo + hi) / 2;
        const s = at(v);
        if (VCC - s.IC * RC - s.IE * re - v > 0) lo = v;
        else hi = v;
      }
      const VCE = (lo + hi) / 2;
      const s = at(VCE);
      const VE = s.IE * re;
      return { IB: s.IB, IC: s.IC, IE: s.IE, VCE, VE, VB: VE + VBE, VC: VCE + VE, region: VCE < 0.3 ? 'saturation' : 'active' };
    }
    let q, qlo, qhi;
    const ICsat = () => VCC / (RC + (mode === 'divider' ? RE : 0));
    function update() {
      q = qpoint(beta);
      qlo = qpoint(beta / 2);
      qhi = qpoint(beta * 2);
      ctx.emit(state());
    }
    const state = () => ({
      mode, VCC, beta, RC, RB, R1, R2, RE, IB: q.IB, IC: q.IC, VCE: q.VCE, VB: q.VB, VE: q.VE, VC: q.VC,
      ICsat: ICsat(), VCEoff: VCC, region: q.region, ICmin: qlo.IC, ICmax: qhi.IC, VCEmin: qhi.VCE, VCEmax: qlo.VCE,
    });

    // ----------------------------------------------------------- schematic
    function nodeTag(T, x, y, name, v, align) {
      SK.tag(g, name + ' = ' + v.toFixed(2) + ' V', x, y, T, { size: 11, mono: true, bold: true, color: T.accent, align: align || 'left' });
    }
    function drawSchematic(T, r) {
      const yT = r.y + 26;
      const yB = r.y + r.h - 16;
      const tx = r.x + r.w * 0.6;
      const ty = r.y + r.h * 0.56;
      const s = 19;
      D.label(g, mode === 'base' ? 'Base bias' : 'Voltage-divider bias', r.x + 4, r.y + 2, { size: 12.5, bold: true, color: T.ink });
      // supply rail
      const xl = r.x + r.w * 0.2;
      // node voltages to ground for the multimeter (the transistor is painted by the semi kit, which the meter cannot see)
      D.wire(g, [[xl, yT], [tx + s * 0.42, yT]], { v: VCC });
      D.label(g, '+V_{CC} = ' + VCC.toFixed(1) + ' V', tx + s * 0.42 + 8, yT, { size: 11.5, bold: true, color: T.pos });
      const pins = SK.npnSymbol(g, tx, ty, s, T);
      // the multimeter cannot see SK.npnSymbol or the +V_CC terminal: give the current out of each lead
      D.meterPin(g, pins.c[0], pins.c[1], { i: -q.IC });
      D.meterPin(g, pins.b[0], pins.b[1], { i: -q.IB });
      D.meterPin(g, pins.e[0], pins.e[1], { i: q.IE });
      D.meterPin(g, tx + s * 0.42, yT, { i: q.IC + (mode === 'base' ? q.IB : (VCC - q.VB) / R1) });
      // collector resistor
      const rc0 = yT, rc1 = pins.c[1] - 22;
      D.resistor(g, pins.c[0], rc0, pins.c[0], rc1, { len: Math.min(44, rc1 - rc0 - 4), ohms: RC, v: q.IC * RC, i: q.IC });
      D.wire(g, [[pins.c[0], rc1], [pins.c[0], pins.c[1]]], { v: q.VC });
      SK.sideLabel(g, pins.c[0] + 4, (rc0 + rc1) / 2, 'R_C', U.ohm(RC), 1, T);
      D.dot(g, pins.c[0], rc1 + 8, 3.2);
      // emitter
      if (mode === 'divider') {
        const re0 = pins.e[1] + 6, re1 = yB - 6;
        D.wire(g, [[pins.e[0], pins.e[1]], [pins.e[0], re0]], { v: q.VE });
        D.resistor(g, pins.e[0], re0, pins.e[0], re1, { len: Math.min(40, re1 - re0 - 4), ohms: RE, v: q.IE * RE, i: q.IE });
        D.wire(g, [[pins.e[0], re1], [pins.e[0], yB]]);
        SK.sideLabel(g, pins.e[0] + 4, (re0 + re1) / 2, 'R_E', U.ohm(RE), 1, T);
      } else D.wire(g, [[pins.e[0], pins.e[1]], [pins.e[0], yB]]);
      // ground rail: it runs left to the divider's R2; in base bias nothing is out there, so keep it short
      const xg0 = mode === 'divider' ? xl : pins.e[0] - 44;
      D.wire(g, [[xg0, yB], [pins.e[0], yB]]);
      D.ground(g, (xg0 + pins.e[0]) / 2, yB + 10);
      // base network
      const bx = xl;
      if (mode === 'base') {
        const rb0 = yT, rb1 = ty - 8;
        D.resistor(g, bx, rb0, bx, rb1, { len: Math.min(46, rb1 - rb0 - 4), ohms: RB, v: q.IB * RB, i: q.IB });
        SK.sideLabel(g, bx - 4, (rb0 + rb1) / 2, 'R_B', U.ohm(RB), -1, T);
        D.wire(g, [[bx, rb1], [bx, ty], [pins.b[0], ty]], { v: q.VB });
        D.wire(g, [[bx, yB], [bx, yB]]);
      } else {
        const r10 = yT, r11 = ty - 10;
        D.resistor(g, bx, r10, bx, r11, { len: Math.min(42, r11 - r10 - 4), ohms: R1, v: VCC - q.VB, i: (VCC - q.VB) / R1 });
        SK.sideLabel(g, bx - 4, (r10 + r11) / 2, 'R_1', U.ohm(R1), -1, T);
        D.wire(g, [[bx, r11], [bx, ty], [pins.b[0], ty]], { v: q.VB });
        const r20 = ty + 10, r21 = yB - 6;
        D.wire(g, [[bx, ty], [bx, r20]], { v: q.VB });
        D.resistor(g, bx, r20, bx, r21, { len: Math.min(42, r21 - r20 - 4), ohms: R2, v: q.VB, i: q.VB / R2 });
        D.wire(g, [[bx, r21], [bx, yB]]);
        SK.sideLabel(g, bx - 4, (r20 + r21) / 2, 'R_2', U.ohm(R2), -1, T);
        D.dot(g, bx, ty, 3.2);
      }
      // currents
      if (q.IC > 1e-7) D.flow(g, [[pins.c[0], yT], [pins.c[0], pins.c[1]]], ph.c, { spacing: 20, r: 3 });
      if (q.IE > 1e-7) D.flow(g, [[pins.e[0], pins.e[1]], [pins.e[0], yB]], ph.c, { spacing: 20, r: 3 });
      if (q.IB > 1e-8) D.flow(g, [[bx, ty], [pins.b[0], ty]], ph.b, { spacing: 20, r: 3 });
      // node voltages (what a voltmeter to ground would read)
      const tagX = pins.c[0] + 10;
      nodeTag(T, tagX, rc1 + 8, 'V_C', q.VC);
      nodeTag(T, (bx + pins.b[0]) / 2 - 22, ty - 16, 'V_B', q.VB, 'center');
      nodeTag(T, tagX, mode === 'divider' ? pins.e[1] + 2 : pins.e[1] + 8, 'V_E', q.VE);
    }
    const ph = { b: 0, c: 0 };

    // ----------------------------------------------------------------- graph
    function drawGraph(T, r) {
      const icS = ICsat();
      const xs = SK.niceScale(VCC, 4);
      const ys = SK.niceScale(icS * 1.18, 4);
      const map = D.axes(g, r, { x: [0, xs.top], y: [0, ys.top], ticksX: xs.n, ticksY: ys.n, fmtX: (v) => U.sig(v, 3), fmtY: (v) => U.sig(v * 1000, 3) });
      D.label(g, 'Collector curves and DC load line', r.x - 40, r.y - 30, { size: 12, bold: true, color: T.ink });
      D.label(g, 'I_C (mA)', r.x - 40, r.y - 12, { size: 11, color: T.muted });
      D.label(g, 'V_{CE} (V)', r.x + r.w, r.y + r.h + 27, { size: 11, color: T.muted, align: 'right' });
      g.save();
      g.beginPath();
      g.rect(r.x, r.y - 2, r.w, r.h + 2);
      g.clip();
      // saturation strip
      g.fillStyle = SK.rgba(T.bad, 0.08);
      g.fillRect(map.X(0), r.y, map.X(0.3) - map.X(0), r.h);
      const curve = (ib, col, w) => {
        const pts = [];
        for (let k = 0; k <= 90; k++) {
          const v = (k / 90) * xs.top;
          pts.push([v, beta * ib * (1 - Math.exp(-v / VK))]);
        }
        D.plot(g, map, pts, { color: col, width: w });
      };
      // family of curves
      const ibStep = SK.niceScale(ys.top / beta, 6).step;
      for (let k = 1; k <= 8; k++) {
        const ib = ibStep * k;
        if (ib * beta > ys.top * 0.97) break;
        curve(ib, T.muted, 1.1);
        // skip a gray label that the highlighted I_B curve would cover
        if (!(q.IB > 0 && Math.abs(map.Y(ib * beta) - map.Y(q.IB * beta)) < 16)) {
          D.label(g, U.sig(ib * 1e6, 3) + ' µA', r.x + r.w - 3, map.Y(ib * beta) - 7, { size: 9.5, color: T.muted, align: 'right', mono: true });
        }
      }
      if (q.IB > 0) {
        curve(q.IB, T.accent, 2.2);
        if (q.IB * beta < ys.top * 0.97) D.label(g, U.sig(q.IB * 1e6, 3) + ' µA', r.x + r.w - 3, map.Y(q.IB * beta) - 7, { size: 9.5, color: T.accent, align: 'right', mono: true });
      }
      // β-spread strip along the load line
      if (spread) {
        g.save();
        g.strokeStyle = SK.rgba(T.warn, 0.35);
        g.lineWidth = 12;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(map.X(qlo.VCE), map.Y(qlo.IC));
        g.lineTo(map.X(qhi.VCE), map.Y(qhi.IC));
        g.stroke();
        g.restore();
        [qlo, qhi].forEach((p) => {
          g.save();
          g.strokeStyle = T.warn;
          g.lineWidth = 1.8;
          g.fillStyle = T.simBg;
          g.beginPath();
          g.arc(map.X(p.VCE), map.Y(p.IC), 4.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        });
      }
      // load line
      D.plot(g, map, [[0, icS], [VCC, 0]], { color: T.analog, width: 2.6 });
      g.restore();
      D.dot(g, map.X(0), map.Y(icS), 4.5, T.analog);
      D.dot(g, map.X(VCC), map.Y(0), 4.5, T.analog);
      SK.tag(g, 'I_{C(sat)} = ' + U.sig(icS * 1000, 3) + ' mA', map.X(0) + 8, map.Y(icS) - 11, T, { size: 10.5, bold: true, color: T.analog });
      SK.tag(g, 'V_{CE(off)} = ' + U.sig(VCC, 3) + ' V', Math.min(map.X(VCC), r.x + r.w - 4), map.Y(0) - 14, T, { size: 10.5, bold: true, color: T.analog, align: 'right' });
      if (spread) {
        // below the low end of the strip, or above it when that end is down by the V_CE(off) label
        const lx = map.X(qlo.VCE), ly = map.Y(qlo.IC);
        const low = map.Y(0) - ly < 40;
        SK.tag(g, 'β/2 … 2β', Math.min(lx + (low ? 10 : 8), r.x + r.w - 62), ly + (low ? -14 : 12), T, { size: 10, color: T.warn });
      }
      const ox = map.X(q.VCE), oy = map.Y(q.IC);
      D.dot(g, ox, oy, 7, T.warn);
      D.dot(g, ox, oy, 2.8, T.simBg);
      SK.tag(g, 'Q', ox + 9, oy - 11, T, { size: 12, bold: true, color: T.warn });
      SK.tag(g, 'saturation', map.X(0.3) + 3, r.y + r.h * 0.6, T, { size: 10, color: T.bad });
    }

    function layout(W, H) {
      if (W >= 720) return { sch: { x: 8, y: 8, w: W * 0.36, h: H - 16 }, graph: { x: W * 0.36 + 70, y: 50, w: W * 0.64 - 70 - 18, h: H - 50 - 44 } };
      const sh = Math.min(300, H * 0.44);
      return { sch: { x: 6, y: 6, w: W - 12, h: sh }, graph: { x: 50, y: sh + 56, w: W - 50 - 16, h: H - sh - 56 - 40 } };
    }

    let noteKey = '';
    function narrate() {
      const dI = qhi.IC - qlo.IC;
      const big = dI > 0.5 * ICsat();
      const key = mode + q.region + big;
      if (key === noteKey) return;
      noteKey = key;
      let md;
      if (q.region === 'cutoff') md = '**Cutoff.** The base voltage is below about 0.7 V, so no base current flows and the Q-point sits at the bottom end of the load line: $I_C = 0$, $V_{CE} = V_{CC}$.';
      else if (q.region === 'saturation') md = '**Saturated.** The bias asks for more collector current than the collector circuit can pass, so the Q-point is jammed against the top end of the load line ($V_{CE}$ below about 0.2 V). Fine for a switch, useless for an amplifier: there is no room for the signal to swing.';
      else if (mode === 'base') md = '**Base bias.** $I_B = (V_{CC} - 0.7)/R_B$ is fixed, so $I_C = \\beta I_B$ depends directly on β. The shaded strip shows the Q-point for β/2 … 2β: ' + (big ? 'it covers **most of the load line** — a different transistor of the same type could end up saturated or nearly cut off.' : 'still a wide range.') + ' This is why base bias is not used for amplifiers.';
      else md = '**Voltage-divider bias.** The divider fixes the base voltage, $R_E$ then fixes the emitter current: $I_E \\approx (V_B - 0.7)/R_E$, almost independent of β. The strip for β/2 … 2β is **short** — the Q-point barely moves. That stability is why this is the standard bias circuit.';
      ctx.note(md);
    }

    const roB = ctx.readout('$I_B$', { color: 'var(--c-hole)' });
    const roC = ctx.readout('$I_C$', { color: 'var(--c-electron)' });
    const roV = ctx.readout('$V_{CE}$');
    const roR = ctx.readout('Region');
    const roS = ctx.readout('$I_C$ for β/2 … 2β', { color: 'var(--c-warn)' });
    const loop = ctx.loop((dt) => {
      const T = ctx.theme();
      const sp = (I) => (I < 1e-8 ? 0 : 12 + 24 * Math.log10(1 + I / 1e-6));
      ph.b += sp(q.IB) * dt;
      ph.c += sp(q.IC) * dt;
      c.clear();
      const L = layout(c.W, c.H);
      drawSchematic(T, L.sch);
      drawGraph(T, L.graph);
      roB.set((q.IB * 1e6).toFixed(1) + ' µA');
      roC.set((q.IC * 1e3).toFixed(2) + ' mA');
      roV.set(q.VCE.toFixed(2) + ' V');
      roR.set(q.region[0].toUpperCase() + q.region.slice(1));
      roS.set((qlo.IC * 1e3).toFixed(2) + ' … ' + (qhi.IC * 1e3).toFixed(2) + ' mA');
      narrate();
    });
    ctx.playbar(loop);
    const redo = () => { update(); showCtl(); loop.redraw(); };
    const segM = ctx.segmented({ label: 'Bias circuit', options: [['base', 'Base bias'], ['divider', 'Voltage divider']], value: mode, onChange: (v) => { mode = v; redo(); } });
    const slB = ctx.slider({ label: 'Current gain β', min: 50, max: 400, step: 5, value: beta, fmt: (v) => String(Math.round(v)), onInput: (v) => { beta = v; redo(); } });
    const slV = ctx.slider({ label: 'Supply $V_{CC}$', min: 6, max: 20, step: 0.5, value: VCC, fmt: (v) => v.toFixed(1) + ' V', onInput: (v) => { VCC = v; redo(); } });
    const opt = (arr) => arr.map((v) => [v, U.ohm(v)]);
    const selRC = ctx.select({ label: '$R_C$', options: opt([1000, 1500, 2200, 3300, 4700]), value: RC, onChange: (v) => { RC = Number(v); redo(); } });
    const selRB = ctx.select({ label: '$R_B$', options: opt([220000, 330000, 470000, 680000, 820000, 1000000, 1500000, 2200000]), value: RB, onChange: (v) => { RB = Number(v); redo(); } });
    const selR1 = ctx.select({ label: '$R_1$', options: opt([22000, 33000, 47000, 68000, 100000]), value: R1, onChange: (v) => { R1 = Number(v); redo(); } });
    const selR2 = ctx.select({ label: '$R_2$', options: opt([4700, 6800, 10000, 15000, 22000]), value: R2, onChange: (v) => { R2 = Number(v); redo(); } });
    const selRE = ctx.select({ label: '$R_E$', options: opt([470, 680, 1000, 1500, 2200]), value: RE, onChange: (v) => { RE = Number(v); redo(); } });
    const tgS = ctx.toggle({ label: 'Show β spread', value: spread, onChange: (v) => { spread = v; redo(); } });
    function showCtl() {
      selRB.style.display = mode === 'base' ? '' : 'none';
      [selR1, selR2, selRE].forEach((el) => (el.style.display = mode === 'divider' ? '' : 'none'));
    }
    update();
    showCtl();
    return {
      state,
      set(p) {
        if (p.mode) { mode = p.mode === 'divider' ? 'divider' : 'base'; segM.set(mode); }
        if (p.beta != null) { beta = U.clamp(Number(p.beta), 50, 400); slB.set(beta); }
        if (p.VCC != null) { VCC = U.clamp(Number(p.VCC), 6, 20); slV.set(VCC); }
        const setSel = (el, v) => { el.input.value = String(v); };
        if (p.RC != null) { RC = Number(p.RC); setSel(selRC, RC); }
        if (p.RB != null) { RB = Number(p.RB); setSel(selRB, RB); }
        if (p.R1 != null) { R1 = Number(p.R1); setSel(selR1, R1); }
        if (p.R2 != null) { R2 = Number(p.R2); setSel(selR2, R2); }
        if (p.RE != null) { RE = Number(p.RE); setSel(selRE, RE); }
        if (p.spread != null) { spread = !!p.spread; tgS.input.checked = spread; }
        redo();
      },
    };
  },
});

/* ======================================================================
 * transistor-switch
 * ==================================================================== */
EL.sim('transistor-switch', {
  title: 'Transistor switch bench',
  kind: 'bench',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'A logic output drives an NPN transistor through $R_B$ to switch an LED or a 12 V relay. Measure $I_B$, $I_C$ and $V_{CE}$, find the base resistor that saturates the transistor, and see why a relay needs a flyback diode.',
  howto:
    '* Set the input **HIGH**. Base current $I_B = (V_{in} - V_{BE})/R_B$ flows and the transistor turns on.\n' +
    '* For a good switch the transistor must be **saturated**: $V_{CE}$ only about 0.1–0.2 V, so almost all of the 12 V is across the load. That needs $I_B \\ge I_{C(sat)}/\\beta$ — and in practice 2 to 10 times more (**overdrive**), because β varies.\n' +
    '* Make $R_B$ too large: the base current is too small, the transistor stays in the **active** region, $V_{CE}$ is several volts, the load is starved and the transistor heats up ($P = V_{CE} I_C$).\n' +
    '* Choose the **relay** load and switch it off with the flyback diode removed: the coil’s stored energy produces a huge voltage spike across the transistor. Put the diode back and the spike is clamped to about $V_{CC}$ + 0.7 V.',
  defaults: { input: 'low', logic: 5, RB: 10000, beta: 150, load: 'led', flyback: true },
  create(root, params, ctx) {
    const K = EL.dev2Kit;
    const SK = EL.semiKit;
    const D = EL.draw;
    const U = EL.util;
    const c = ctx.canvas({ height: (w) => (w >= 720 ? 440 : Math.max(620, Math.min(740, w * 1.62))) });
    const g = c.g;
    const RBS = [220, 470, 1000, 2200, 3300, 4700, 6800, 10000, 15000, 22000, 33000, 47000, 68000, 100000, 220000];
    const nearestIdx = (arr, v) => arr.reduce((b, x, i) => (Math.abs(Math.log(x / v)) < Math.abs(Math.log(arr[b] / v)) ? i : b), 0);
    let input = ['low', 'high', 'pulse'].includes(params.input) ? params.input : 'low';
    let logic = params.logic === 3.3 ? 3.3 : 5;
    let RB = RBS[nearestIdx(RBS, params.RB || 10000)];
    let beta = params.beta || 150;
    let load = params.load === 'relay' ? 'relay' : 'led';
    let flyback = params.flyback !== false;
    const VCC = 12;
    const RCLED = 470;
    const RCOIL = 240;
    const LCOIL = 0.2;
    const rCol = 2.5; // collector bulk resistance (gives a realistic VCE(sat))
    const led = K.ledModel(K.LEDS.red);
    const vLed = (i) => (i <= 0 ? 0 : led.n * SK.VT * Math.log(i / led.Is + 1) + i * led.rB);
    const vLoad = (i) => (load === 'led' ? i * RCLED + vLed(i) : i * RCOIL);

    function solve(vin) {
      const P = { Is: 1e-14, n: 1, betaF: beta, betaR: 2, VA: 1e9 };
      const icFor = (vbe) => {
        // collector loop: VCC = vLoad(IC) + IC·rCol + VCE'
        let lo = 0, hi = VCC;
        for (let k = 0; k < 50; k++) {
          const mid = (lo + hi) / 2;
          const ic = Math.max(0, SK.npn(P, vbe, mid).IC);
          if (VCC - vLoad(ic) - ic * rCol - mid > 0) lo = mid;
          else hi = mid;
        }
        const vce = (lo + hi) / 2;
        const r = SK.npn(P, vbe, vce);
        return { vce, IC: Math.max(0, r.IC), IB: Math.max(0, r.IB) };
      };
      if (vin < 0.3) return { VBE: vin, VCE: VCC, IC: 0, IB: 0 };
      let lo = 0, hi = Math.min(vin, 1);
      let s;
      for (let k = 0; k < 46; k++) {
        const mid = (lo + hi) / 2;
        s = icFor(mid);
        if (vin - s.IB * RB - mid > 0) lo = mid;
        else hi = mid;
      }
      const vbe = (lo + hi) / 2;
      s = icFor(vbe);
      return { VBE: vbe, VCE: s.vce + s.IC * rCol, IC: s.IC, IB: s.IB };
    }
    // ideal saturation current for this load
    const icSat = () => {
      let lo = 0, hi = VCC / (load === 'led' ? RCLED : RCOIL);
      for (let k = 0; k < 50; k++) {
        const mid = (lo + hi) / 2;
        if (VCC - 0.1 - vLoad(mid) > 0) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    };

    let tNow = 0;
    let level = input === 'high' ? 1 : 0;
    let op = solve(level ? logic : 0);
    let relayOn = false;
    let spike = { t: -10, v: 0 };
    const hist = [];
    function region() {
      if (op.IB < 1e-6) return 'cutoff';
      if (op.VCE > 0.4) return 'active';
      const k = (beta * op.IB) / Math.max(op.IC, 1e-9);
      return k >= 2 ? 'hard' : 'soft';
    }
    const state = () => {
      const k = op.IC > 1e-6 ? (beta * op.IB) / op.IC : 0;
      return {
        input, logic, Vin: level ? logic : 0, RB, beta, load, flyback,
        IB: op.IB, IC: op.IC, VCE: op.VCE, VBE: op.VBE, overdrive: k, forcedBeta: op.IB > 1e-9 ? op.IC / op.IB : 0,
        region: region(), ICsat: icSat(), PD: op.VCE * op.IC, relayOn, spike: spike.v,
      };
    };
    function recompute(prevLevel) {
      const wasIC = op.IC;
      op = solve(level ? logic : 0);
      if (load === 'relay') {
        if (op.IC > 0.7 * (VCC / RCOIL)) relayOn = true;
        else if (op.IC < 0.15 * (VCC / RCOIL)) relayOn = false;
        // switching off an inductive load: the coil current has nowhere to go
        if (prevLevel === 1 && level === 0 && wasIC > 0.005) spike = { t: tNow, v: flyback ? VCC + 0.7 : 180 };
      } else relayOn = false;
      ctx.emit(state());
    }
    const vceAt = (t) => {
      // collector voltage including the turn-off transient (drawn widened so it is visible)
      if (load === 'relay' && t - spike.t >= 0 && t - spike.t < 0.12) {
        const k = (t - spike.t) / 0.12;
        return flyback ? VCC + 0.7 - (0.7 * k) : VCC + (spike.v - VCC) * Math.exp(-k * 6); // the spike dies away to V_CC, not to 0
      }
      return null;
    };

    // ------------------------------------------------------------- drawing
    const ph = { b: 0, c: 0 };
    function drawCircuit(T, r) {
      const yT = r.y + 24;
      const yB = r.y + r.h - (r.w >= 560 ? 14 : 26);
      const tx = r.x + r.w * 0.62;
      const ty = yT + (yB - yT) * 0.68;
      const s = 20;
      const pins = SK.npnSymbol(g, tx, ty, s, T);
      // logic source
      const gx = r.x + 8, gw = Math.min(70, r.w * 0.18), gh = 46;
      const gy = ty - gh / 2;
      g.save();
      D.roundRect(g, gx, gy, gw, gh, 7);
      g.fillStyle = T.panel;
      g.fill();
      g.strokeStyle = level ? T.high : T.line;
      g.lineWidth = 1.6;
      g.stroke();
      g.restore();
      D.label(g, 'LOGIC', gx + gw / 2, gy + 11, { align: 'center', size: 9.5, bold: true, color: T.muted });
      D.label(g, level ? 'HIGH ' + logic + ' V' : 'LOW 0 V', gx + gw / 2, gy + 30, { align: 'center', size: 11, bold: true, mono: true, color: level ? T.high : T.muted });
      // R_B and base meter
      const xo = gx + gw;
      const rb0 = xo + 12, rb1 = rb0 + Math.max(44, (pins.b[0] - rb0) * 0.42);
      // node voltages to ground for the multimeter (the transistor and the mA meters are drawn by the kit)
      D.wire(g, [[xo, ty], [rb0, ty]], { v: level ? logic : 0 });
      D.resistor(g, rb0, ty, rb1, ty, { len: Math.min(42, rb1 - rb0 - 4), ohms: RB, v: op.IB * RB, i: op.IB });
      D.label(g, 'R_B ' + U.ohm(RB), (rb0 + rb1) / 2, ty - 20, { align: 'center', size: 11.5, bold: true, color: T.ink });
      const am = (rb1 + pins.b[0]) / 2;
      D.wire(g, [[rb1, ty], [am - 13, ty]], { v: op.VBE });
      SK.meter(g, am, ty, 'mA', T, 13);
      D.label(g, 'I_B', am, ty + 24, { align: 'center', size: 11, bold: true, color: T.hole });
      D.wire(g, [[am + 13, ty], [pins.b[0], ty]], { v: op.VBE });
      // supply rail and ground
      const cx = pins.c[0];
      D.wire(g, [[r.x + r.w * 0.36, yT], [cx + 40, yT]], { v: VCC });
      D.label(g, '+12 V', r.x + r.w * 0.36 - 6, yT, { align: 'right', size: 11.5, bold: true, color: T.pos });
      D.wire(g, [[pins.e[0], pins.e[1]], [pins.e[0], yB]]);
      D.wire(g, [[gx + gw / 2, gy + gh], [gx + gw / 2, yB], [pins.e[0] + 40, yB]]);
      D.ground(g, pins.e[0] + 22, yB + 10);
      // collector meter just above the collector
      const cm = pins.c[1] - 18;
      D.wire(g, [[cx, cm + 13], [cx, pins.c[1]]], { v: op.VCE });
      SK.meter(g, cx, cm, 'mA', T, 13);
      D.label(g, 'I_C', cx - 18, cm, { align: 'right', size: 11, bold: true, color: T.electron });
      const lTop = yT, lBot = cm - 13;
      if (load === 'led') {
        const r0 = lTop + 4, r1 = lTop + (lBot - lTop) * 0.45;
        D.resistor(g, cx, r0, cx, r1, { len: Math.min(40, r1 - r0 - 4), ohms: RCLED, v: op.IC * RCLED, i: op.IC });
        SK.sideLabel(g, cx - 4, (r0 + r1) / 2, 'R_C', '470 Ω', -1, T);
        const d0 = r1 + 6, d1 = lBot - 4;
        D.wire(g, [[cx, r1], [cx, d0]], { v: VCC - op.IC * RCLED });
        const br = SK.clamp(op.IC / 0.02, 0, 1);
        if (br > 0.03) {
          g.save();
          const gr = g.createRadialGradient(cx, (d0 + d1) / 2, 2, cx, (d0 + d1) / 2, 34);
          gr.addColorStop(0, K.waveColor(650, 0.75 * br));
          gr.addColorStop(1, K.waveColor(650, 0));
          g.fillStyle = gr;
          g.beginPath();
          g.arc(cx, (d0 + d1) / 2, 34, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
        D.diode(g, cx, d0, cx, d1, { led: true, len: 24, on: br > 0.03, onColor: K.waveColor(650, 0.4 + 0.6 * br), v: vLed(op.IC), i: op.IC });
        D.wire(g, [[cx, d1], [cx, lBot]], { v: op.VCE });
        SK.sideLabel(g, cx - 6, (d0 + d1) / 2, 'LED', 'red', -1, T);
      } else {
        // relay coil with optional flyback diode, contacts drawn beside it
        const c0 = lTop + 10, c1 = lBot - 10;
        // steady values (a meter cannot follow the short turn-off spike)
        D.wire(g, [[cx, lTop], [cx, c0]], { v: VCC });
        const clen = Math.min(84, c1 - c0 - 8);
        D.inductor(g, cx, c0, cx, c1, { len: clen, turns: Math.max(4, Math.round(clen / 14)), core: true, ohms: RCOIL, v: op.IC * RCOIL, i: op.IC });
        D.wire(g, [[cx, c1], [cx, lBot]], { v: op.VCE });
        // the coil and its diode share both end nodes: tell the meter what enters from the rail and leaves to the collector
        D.meterPin(g, cx, lTop, { i: op.IC });
        D.meterPin(g, cx, lBot, { i: -op.IC });
        SK.sideLabel(g, cx + 34, (c0 + c1) / 2 - 4, 'coil', '240 Ω', 1, T);
        if (flyback) {
          const dx = cx - 36;
          D.wire(g, [[cx, c0 - 4], [dx, c0 - 4]]);
          D.wire(g, [[cx, c1 + 4], [dx, c1 + 4]]);
          const conducting = vceAt(tNow) != null;
          D.diode(g, dx, c1 + 4, dx, c0 - 4, { len: 22, on: conducting, onColor: T.good, color: conducting ? T.good : T.wire, v: op.VCE - VCC, i: 0 });
          D.dot(g, cx, c0 - 4, 3);
          D.dot(g, cx, c1 + 4, 3);
          D.label(g, 'D', dx - 16, (c0 + c1) / 2, { align: 'right', size: 11, bold: true, color: T.ink });
        }
        // contacts
        const kx = cx + 70, ky = (c0 + c1) / 2 + 22;
        if (kx + 30 < r.x + r.w) {
          // the relay's own contacts: a separate, unpowered pair of terminals
          D.wire(g, [[kx - 7, ky], [kx, ky]]);
          D.wire(g, [[kx + 30, ky], [kx + 37, ky]]);
          D.switch(g, kx, ky, kx + 30, ky, { closed: relayOn, len: 28, i: 0 });
          D.label(g, relayOn ? 'contacts closed' : 'contacts open', kx + 15, ky + 16, { align: 'center', size: 10, color: relayOn ? T.good : T.muted });
          g.save();
          g.strokeStyle = T.muted;
          g.setLineDash([3, 3]);
          g.beginPath();
          g.moveTo(cx + 12, ky - 6);
          g.lineTo(kx + 12, ky - 6);
          g.stroke();
          g.restore();
        }
      }
      // voltmeter across C–E
      const vx = cx + 44;
      const vy = (pins.c[1] + pins.e[1]) / 2;
      D.dot(g, cx, pins.c[1] - 2, 3);
      D.wire(g, [[cx, pins.c[1] - 2], [vx, pins.c[1] - 2], [vx, vy - 14]], { width: 1.8, v: op.VCE });
      // its dot meets the end of the ground rail a few pixels short of the wire's end: say it is 0 V
      D.wire(g, [[vx, vy + 14], [vx, yB]], { width: 1.8, v: 0 });
      D.dot(g, vx, yB, 3);
      SK.meter(g, vx, vy, 'V', T);
      D.label(g, 'V_{CE}', vx + 18, vy, { size: 11, bold: true, color: T.accent });
      // currents
      if (op.IB > 1e-6) D.flow(g, [[xo, ty], [pins.b[0], ty]], ph.b, { spacing: 22, r: 3 });
      if (op.IC > 1e-5) {
        D.flow(g, [[cx, yT], [cx, pins.c[1]]], ph.c, { spacing: 22, r: 3 });
        D.flow(g, [[pins.e[0], pins.e[1]], [pins.e[0], yB]], ph.c, { spacing: 22, r: 3 });
      }
      return { yT, yB };
    }

    function drawPanel(T, r, wide) {
      const fmtI = (i) => (i < 1e-3 ? (i * 1e6).toFixed(0) + ' µA' : (i * 1e3).toFixed(i < 0.01 ? 2 : 1) + ' mA');
      const items = [
        ['BASE  I_B', fmtI(op.IB), T.hole],
        ['COLLECTOR  I_C', fmtI(op.IC), T.electron],
        ['V_{CE}', op.VCE.toFixed(op.VCE < 1 ? 3 : 2) + ' V', T.accent],
      ];
      const gap = 6;
      if (wide) {
        const h = 50;
        items.forEach((it, k) => K.meterBox(g, r.x, r.y + k * (h + gap), r.w, h, it[0], it[1], it[2], T));
        return r.y + 3 * (h + gap);
      }
      const w = (r.w - 2 * gap) / 3;
      items.forEach((it, k) => K.meterBox(g, r.x + k * (w + gap), r.y, w, 50, it[0], it[1], it[2], T));
      return r.y + 56;
    }

    function drawStatus(T, x, y, w) {
      const reg = region();
      const k = op.IC > 1e-6 ? (beta * op.IB) / op.IC : 0;
      const txt = { cutoff: 'OFF — cutoff', active: 'ACTIVE — not saturated', soft: 'SATURATED (only just)', hard: 'HARD SATURATION' }[reg];
      const col = { cutoff: T.muted, active: T.bad, soft: T.warn, hard: T.good }[reg];
      g.save();
      D.roundRect(g, x, y, w, 22, 11);
      g.fillStyle = SK.rgba(col, T.dark ? 0.2 : 0.12);
      g.fill();
      g.strokeStyle = col;
      g.lineWidth = 1.3;
      g.stroke();
      g.restore();
      K.fitLabel(g, txt, x + w / 2, y + 11.5, w - 10, { align: 'center', size: 11, bold: true, color: col }, T);
      const lines = [
        'I_{C(sat)} ≈ ' + (icSat() * 1000).toFixed(1) + ' mA',
        'β·I_B / I_C = ' + (reg === 'cutoff' ? '—' : U.sig(k, 3) + '×'),
        'P_D = ' + (op.VCE * op.IC * 1000).toFixed(op.VCE * op.IC < 0.01 ? 2 : 0) + ' mW',
      ];
      lines.forEach((l, i) => D.label(g, l, x + 2, y + 38 + i * 17, { size: 11, mono: true, color: i === 2 && op.VCE * op.IC > 0.1 ? T.bad : T.muted }));
      if (op.IB > 0.01) D.label(g, 'I_B too high for a logic pin!', x + 2, y + 38 + 3 * 17, { size: 11, bold: true, color: T.bad });
      return y + 38 + 3 * 17;
    }

    function drawScope(T, r) {
      const span = 4;
      const vmax = load === 'relay' && !flyback ? 40 : 20; // 12 V sits clear of the channel label
      const data1 = hist.map((h) => [h.t, h.vin]);
      const data2 = hist.map((h) => [h.t, h.vce]);
      K.strip(g, r, [
        { data: data1, color: T.trace1, label: 'V_{IN}  (0–8 V)', max: 8 },
        { data: data2, color: T.trace2, label: 'V_{CE}  (0–' + vmax + ' V)', max: vmax },
      ], tNow, span, T, { footer: '0.4 s/div' });
      if (load === 'relay' && tNow - spike.t < span && spike.v > 30) {
        const x = r.x + r.w - ((tNow - spike.t) / span) * r.w;
        SK.tag(g, 'spike ≈ ' + spike.v + ' V!', Math.max(r.x + 60, Math.min(x + 6, r.x + r.w - 80)), r.y + r.h * 0.62, T, { size: 10.5, bold: true, color: T.bad, bg: SK.rgba(T.scopeBg, 0.85) });
      }
    }

    function layout(W, H) {
      if (W >= 720) {
        const cw = W * 0.6;
        return { wide: true, circ: { x: 4, y: 4, w: cw - 8, h: H - 10 }, panel: { x: cw + 8, y: 10, w: W - cw - 18 }, scope: { x: cw + 8, y: H - 150, w: W - cw - 18, h: 142 } };
      }
      const ch = Math.min(330, H * 0.5);
      return { wide: false, circ: { x: 2, y: 2, w: W - 4, h: ch }, panel: { x: 6, y: ch + 6, w: W - 12 }, scope: { x: 6, y: H - 124, w: W - 12, h: 116 } };
    }

    let noteKey = '';
    function narrate() {
      const reg = region();
      const key = reg + load + flyback + (tNow - spike.t < 1.5 ? 'sp' : '');
      if (key === noteKey) return;
      noteKey = key;
      let md;
      if (load === 'relay' && tNow - spike.t < 1.5 && spike.t > 0)
        md = flyback
          ? '**Switched off safely.** The coil’s current cannot stop instantly; it now circulates through the flyback diode for a millisecond or so while the field collapses. The collector only rises to about $V_{CC}$ + 0.7 V.'
          : '**Inductive kick!** With no diode, the coil’s current is forced to stop almost instantly, and $v = L\\,di/dt$ drives the collector to well over a hundred volts — far above the transistor’s $V_{CEO}$ rating. Repeated spikes like this destroy transistors. Always fit the flyback diode.';
      else if (reg === 'cutoff') md = '**Off.** With the input LOW there is no base current, so the transistor is cut off: $I_C \\approx 0$ and the whole 12 V appears across it ($V_{CE} \\approx V_{CC}$). The load is off.';
      else if (reg === 'active') md = '**Not saturated.** $\\beta I_B$ is smaller than the current the load could draw, so the transistor limits the current itself. $V_{CE}$ is several volts: the load gets less than full voltage and the transistor wastes $P = V_{CE} I_C$ as heat. Use a **smaller** $R_B$.';
      else if (reg === 'soft') md = '**Only just saturated.** $V_{CE}$ is low, but $\\beta I_B$ is barely more than $I_C$. A transistor with lower β (or a cold day) would drop out of saturation. Aim for an overdrive of 2–10×: reduce $R_B$.';
      else md = '**Hard saturation.** The base gets several times more current than $I_C/\\beta$ requires, so $V_{CE}$ is only about 0.1 V whatever the exact β. Nearly all of the supply is across the load and the transistor dissipates very little — a good switch.';
      ctx.note(md);
    }

    const roB = ctx.readout('$I_B$', { color: 'var(--c-hole)' });
    const roC = ctx.readout('$I_C$', { color: 'var(--c-electron)' });
    const roV = ctx.readout('$V_{CE}$');
    const roK = ctx.readout('Overdrive $\\beta I_B/I_C$', { color: 'var(--c-accent)' });
    const loop = ctx.loop((dt) => {
      const T = ctx.theme();
      tNow += dt;
      if (input === 'pulse') {
        const nl = Math.floor(tNow / 1) % 2 === 0 ? 1 : 0;
        if (nl !== level) {
          const pl = level;
          level = nl;
          recompute(pl);
        }
      }
      if (dt > 0) {
        const v = vceAt(tNow);
        hist.push({ t: tNow, vin: level ? logic : 0, vce: v != null ? v : op.VCE });
        while (hist.length && tNow - hist[0].t > 4.2) hist.shift();
      }
      const sp = (I) => (I < 1e-7 ? 0 : 12 + 22 * Math.log10(1 + I / 1e-5));
      ph.b += sp(op.IB) * dt;
      ph.c += sp(op.IC) * dt;
      c.clear();
      const L = layout(c.W, c.H);
      drawCircuit(T, L.circ);
      const py = drawPanel(T, L.panel, L.wide);
      if (L.wide) drawStatus(T, L.panel.x, py + 4, L.panel.w);
      else drawStatus(T, L.panel.x, py + 4, Math.min(260, L.panel.w));
      drawScope(T, L.scope);
      const k = op.IC > 1e-6 ? (beta * op.IB) / op.IC : 0;
      roB.set(op.IB < 1e-3 ? (op.IB * 1e6).toFixed(0) + ' µA' : (op.IB * 1e3).toFixed(2) + ' mA');
      roC.set((op.IC * 1e3).toFixed(1) + ' mA');
      roV.set(op.VCE.toFixed(op.VCE < 1 ? 3 : 2) + ' V');
      roK.set(region() === 'cutoff' ? '—' : U.sig(k, 3) + '×');
      narrate();
    });
    ctx.playbar(loop);
    const setInput = (v) => {
      input = v;
      const pl = level;
      level = v === 'high' ? 1 : v === 'low' ? 0 : level;
      recompute(pl);
      loop.redraw();
    };
    const segI = ctx.segmented({ label: 'Logic input', options: [['low', 'LOW'], ['high', 'HIGH'], ['pulse', 'Pulse']], value: input, onChange: setInput });
    const segL = ctx.segmented({ label: 'Logic level', options: [[5, '5 V'], [3.3, '3.3 V']], value: logic, onChange: (v) => { logic = Number(v); recompute(level); loop.redraw(); } });
    const slR = ctx.slider({ label: 'Base resistor $R_B$', min: 0, max: RBS.length - 1, step: 1, value: RBS.indexOf(RB), fmt: (i) => U.ohm(RBS[Math.round(i)]), onInput: (i) => { RB = RBS[Math.round(i)]; recompute(level); loop.redraw(); } });
    const slB = ctx.slider({ label: 'This transistor’s β', min: 50, max: 300, step: 5, value: beta, fmt: (v) => String(Math.round(v)), onInput: (v) => { beta = v; recompute(level); loop.redraw(); } });
    const segLd = ctx.segmented({ label: 'Load', options: [['led', 'LED + 470 Ω'], ['relay', '12 V relay']], value: load, onChange: (v) => { load = v; recompute(level); loop.redraw(); } });
    const tgF = ctx.toggle({ label: 'Flyback diode (relay)', value: flyback, onChange: (v) => { flyback = v; recompute(level); loop.redraw(); } });
    recompute(level);
    return {
      state,
      set(p) {
        if (p.logic != null) { logic = Number(p.logic) === 3.3 ? 3.3 : 5; segL.set(logic); }
        if (p.RB != null) { RB = RBS[nearestIdx(RBS, Number(p.RB))]; slR.set(RBS.indexOf(RB)); }
        if (p.beta != null) { beta = U.clamp(Number(p.beta), 50, 300); slB.set(beta); }
        if (p.load) { load = p.load === 'relay' ? 'relay' : 'led'; segLd.set(load); }
        if (p.flyback != null) { flyback = !!p.flyback; tgF.input.checked = flyback; }
        if (p.input) { segI.set(p.input); setInput(p.input); }
        else { recompute(level); loop.redraw(); }
      },
    };
  },
});
