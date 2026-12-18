/* More semiconductor devices — JFET:
 *   jfet-inside   n-channel JFET cross-section: depletion regions squeezing the channel, pinch-off,
 *                 cutoff; drain curves and transfer curve alongside; optional self-bias with RS.
 */
EL.sim('jfet-inside', {
  title: 'Inside an n-channel JFET',
  kind: 'animation',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'Make the gate more negative and the depletion regions of the reverse-biased gate junctions squeeze the channel; raise the drain voltage and the channel pinches off at the drain end. Drain curves and the square-law transfer curve are drawn alongside, and a self-bias mode finds the Q-point graphically.',
  howto:
    '* The **channel** is a bar of n-type silicon from source to drain. The **gate** is two p-type regions on either side, so gate and channel form PN junctions that are always kept **reverse-biased** (gate negative). Almost no gate current flows.\n' +
    '* Make $V_{GS}$ more negative: the depletion regions (no free carriers) grow into the channel and leave a narrower path, so less current flows. At $V_{GS(off)}$ they meet and the channel is cut off.\n' +
    '* Raise $V_{DS}$ with $V_{GS}$ fixed. The channel is more reverse-biased near the drain, so it narrows there. At $V_{DS} = V_{GS} - V_{GS(off)}$ it **pinches off** and $I_D$ stops rising: the constant-current region. (The model is the ideal square law, so the curves are flat there; a real JFET’s current still creeps up a few percent as $V_{DS}$ rises.)\n' +
    '* Choose **Self-bias**: the gate is grounded and a source resistor $R_S$ makes $V_{GS} = -I_D R_S$. The straight bias line on the transfer curve crosses the curve at the Q-point.',
  defaults: { VGS: -1, VDS: 8, part: 'typ', mode: 'manual', RS: 470 },
  create(root, params, ctx) {
    const SK = EL.semiKit;
    const D = EL.draw;
    const U = EL.util;
    const c = ctx.canvas({ height: (w) => (w >= 720 ? 470 : Math.max(780, Math.min(900, w * 2.05))) });
    const g = c.g;
    const PARTS = {
      low: { IDSS: 0.004, VGSoff: -2, name: 'I_DSS 4 mA, V_GS(off) −2 V' },
      typ: { IDSS: 0.01, VGSoff: -4, name: 'I_DSS 10 mA, V_GS(off) −4 V' },
      high: { IDSS: 0.016, VGSoff: -6, name: 'I_DSS 16 mA, V_GS(off) −6 V' },
    };
    const RSS = [100, 150, 220, 330, 470, 680, 1000, 1500, 2200];
    const nearestIdx = (arr, v) => arr.reduce((b, x, i) => (Math.abs(Math.log(x / v)) < Math.abs(Math.log(arr[b] / v)) ? i : b), 0);
    let part = PARTS[params.part] ? params.part : 'typ';
    let VGS = params.VGS == null ? -1 : params.VGS;
    let VDS = params.VDS == null ? 8 : params.VDS;
    let mode = params.mode === 'self' ? 'self' : 'manual';
    let RS = RSS[nearestIdx(RSS, params.RS || 470)];
    // ideal square-law device: flat curves beyond pinch-off, so the readings agree with the lesson's formula
    // (a real JFET's current creeps up a few percent with V_DS: channel-length modulation)
    const lam = 0;
    const P = () => PARTS[part];

    function idOf(vgs, vds) {
      const { IDSS, VGSoff } = P();
      const VP = -VGSoff;
      const ov = vgs + VP; // VGS − VGS(off)
      if (ov <= 0 || vds <= 0) return 0;
      if (vds < ov) return (IDSS / (VP * VP)) * (2 * ov * vds - vds * vds) * (1 + lam * vds);
      return IDSS * (ov / VP) * (ov / VP) * (1 + lam * vds);
    }
    function selfBias() {
      const { VGSoff } = P();
      let lo = VGSoff, hi = 0;
      for (let k = 0; k < 60; k++) {
        const mid = (lo + hi) / 2;
        if (mid + idOf(mid, VDS) * RS > 0) hi = mid;
        else lo = mid;
      }
      return (lo + hi) / 2;
    }
    let ID = 0;
    function region() {
      const { VGSoff } = P();
      if (VGS <= VGSoff + 1e-6) return 'cutoff';
      return VDS < VGS - VGSoff ? 'ohmic' : 'saturation';
    }
    function update() {
      if (mode === 'self') VGS = selfBias();
      ID = idOf(VGS, VDS);
      ctx.emit(state());
    }
    const state = () => {
      const { IDSS, VGSoff } = P();
      return { VGS, VDS, ID, region: region(), IDSS, VGSoff, VP: -VGSoff, mode, RS, part, VDSsat: Math.max(0, VGS - VGSoff) };
    };

    // --------------------------------------------------------------- geometry
    const UG0 = 0.24, UG1 = 0.76;
    const CH0 = 0.17, CH1 = 0.83; // n-channel between these v values
    const A = (CH1 - CH0) / 2; // half-height of the channel
    function geo(W, H) {
      if (W >= 720) {
        const dw = W * 0.55;
        const ph = (H - 52 - 40 - 46) / 2;
        return {
          wide: true,
          die: { x: 52, y: 130, w: dw - 104, h: H - 130 - 70 },
          p1: { x: dw + 58, y: 44, w: W - dw - 58 - 16, h: ph },
          p2: { x: dw + 58, y: 44 + ph + 76, w: W - dw - 58 - 16, h: ph - 30 },
        };
      }
      const dh = 322;
      const rest = H - dh - 50;
      const ph = (rest - 120) / 2;
      return {
        wide: false,
        die: { x: 40, y: 112, w: W - 80, h: dh - 112 - 34 },
        p1: { x: 52, y: dh + 34, w: W - 52 - 16, h: ph + 10 },
        p2: { x: 52, y: dh + 34 + ph + 10 + 84, w: W - 52 - 16, h: ph - 10 },
      };
    }
    /** Channel openness 0..1 at channel potential v (square-law consistent). */
    function openAt(v) {
      const VP = -P().VGSoff;
      return SK.clamp(1 - (v - VGS) / VP, 0, 1);
    }
    /** Potential along the gated part for fraction s (0 at the source end, 1 at the drain end). */
    function vAt(s) {
      const VP = -P().VGSoff;
      const a = VP + VGS;
      if (a <= 0) return 0;
      const ve = Math.min(VDS, a);
      const F = a * ve - (ve * ve) / 2;
      return a - Math.sqrt(Math.max(0, a * a - 2 * s * F));
    }
    /** Half-opening of the channel (fraction of A) at die coordinate u. */
    function openU(u) {
      if (u < UG0 || u > UG1) return 1;
      const s = (u - UG0) / (UG1 - UG0);
      const h = openAt(vAt(s));
      return 0.92 * h; // a thin built-in depletion layer always exists
    }

    // -------------------------------------------------------------- carriers
    let els = [];
    const acc = {};
    let tAll = 0;
    const bgE = [];
    for (let k = 0; k < 70; k++) bgE.push([Math.random(), Math.random(), Math.random() * 6.28]);
    const bgH = [];
    for (let k = 0; k < 24; k++) bgH.push([Math.random(), Math.random(), Math.random() * 6.28, k % 2]);
    function step(dt) {
      if (!dt) return;
      tAll += dt;
      const { IDSS } = P();
      const rate = ID < 1e-6 ? 0 : 3 + 22 * Math.sqrt(ID / IDSS);
      const n = SK.events(acc, 'src', rate, dt);
      for (let k = 0; k < n && els.length < 60; k++) els.push({ u: SK.rand(0.0, 0.06), f: SK.rand(-0.85, 0.85) });
      const base = 0.06 + 0.12 * Math.min(1, ID / IDSS);
      for (let i = els.length - 1; i >= 0; i--) {
        const e = els[i];
        const o = openU(e.u);
        e.u += (base / Math.max(0.12, o)) * dt * (0.8 + 0.4 * Math.random());
        if (e.u > 1.02 || (ID < 1e-6 && e.u > UG0 - 0.04)) els.splice(i, 1);
      }
    }

    // ----------------------------------------------------------------- drawing
    function drawDie(T, G) {
      const { die } = G;
      const X = (u) => die.x + u * die.w;
      const Y = (v) => die.y + v * die.h;
      const reg = region();
      // n channel and p+ gates
      SK.block(g, X(0), Y(CH0), die.w, Y(CH1) - Y(CH0), T.ntype, T);
      const pp = SK.mix(T.ptype, T.hole, T.dark ? 0.25 : 0.18);
      SK.block(g, X(UG0), Y(0), X(UG1) - X(UG0), Y(CH0) - Y(0), pp, T);
      SK.block(g, X(UG0), Y(CH1), X(UG1) - X(UG0), Y(1) - Y(CH1), pp, T);
      // depletion regions (top and bottom), drawn as the part of the channel that is not open
      const N = 60;
      const top = [], bot = [];
      for (let k = 0; k <= N; k++) {
        const u = UG0 + (k / N) * (UG1 - UG0);
        const o = openU(u);
        top.push([X(u), Y(0.5 - A * o)]);
        bot.push([X(u), Y(0.5 + A * o)]);
      }
      const depFill = SK.rgba(T.simBg, T.dark ? 0.62 : 0.7);
      g.save();
      g.fillStyle = depFill;
      g.beginPath();
      g.moveTo(X(UG0), Y(CH0));
      top.forEach((p) => g.lineTo(p[0], p[1]));
      g.lineTo(X(UG1), Y(CH0));
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(X(UG0), Y(CH1));
      bot.forEach((p) => g.lineTo(p[0], p[1]));
      g.lineTo(X(UG1), Y(CH1));
      g.closePath();
      g.fill();
      g.strokeStyle = T.field;
      g.setLineDash([4, 3]);
      g.lineWidth = 1.3;
      g.beginPath();
      top.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.moveTo(bot[0][0], bot[0][1]);
      bot.forEach((p, k) => k && g.lineTo(p[0], p[1]));
      g.stroke();
      g.restore();
      // fixed donor ions in the depleted part of the channel
      const cols = 11;
      for (let i = 0; i < cols; i++) {
        const u = UG0 + ((i + 0.5) / cols) * (UG1 - UG0);
        const o = openU(u);
        const depth = A * (1 - o); // depleted thickness from each edge (v units)
        const nrow = Math.floor((depth * die.h) / 13);
        for (let j = 0; j < nrow; j++) {
          const dv = ((j + 0.5) / nrow) * depth;
          SK.ion(g, X(u), Y(CH0 + dv), 7, 1, T, { alpha: 0.85 });
          SK.ion(g, X(u), Y(CH1 - dv), 7, 1, T, { alpha: 0.85 });
        }
      }
      // background electrons in the open n material, holes in the p+ gates
      const jig = (p, a) => Math.sin(tAll * 2 + p) * a;
      bgE.forEach(([a, b, p]) => {
        const u = a;
        const o = openU(u);
        const v = 0.5 + (b - 0.5) * 2 * A * o * 0.9;
        if (o < 0.05) return;
        SK.electron(g, X(u) + jig(p, 1.5), Y(v) + jig(p * 1.4, 1.5), 3, T, { alpha: 0.42 });
      });
      bgH.forEach(([a, b, p, side]) => {
        const u = UG0 + 0.03 + a * (UG1 - UG0 - 0.06);
        const v = side ? CH1 + 0.03 + b * (1 - CH1 - 0.06) : 0.03 + b * (CH0 - 0.06);
        SK.hole(g, X(u) + jig(p, 1.2), Y(v) + jig(p * 1.3, 1.2), 3.2, T, { alpha: 0.6 });
      });
      // conduction electrons
      els.forEach((e) => {
        const o = openU(e.u);
        const v = 0.5 + e.f * A * o * 0.85;
        SK.electron(g, X(e.u), Y(v), 4.2, T, { glow: 8 });
      });
      // outline, labels
      g.save();
      g.strokeStyle = SK.mix(T.silicon, T.ink, 0.35);
      g.lineWidth = 1.2;
      g.strokeRect(X(0) + 0.5, Y(CH0) + 0.5, die.w - 1, Y(CH1) - Y(CH0) - 1);
      g.restore();
      SK.tag(g, 'p⁺ gate', X((UG0 + UG1) / 2), Y(CH0 / 2), T, { align: 'center', size: 10.5, bold: true, color: T.hole });
      SK.tag(g, 'p⁺ gate', X((UG0 + UG1) / 2), Y((1 + CH1) / 2), T, { align: 'center', size: 10.5, bold: true, color: T.hole });
      SK.tag(g, 'n channel', X(0.12), Y(0.5), T, { align: 'center', size: 10.5, bold: true, color: T.electron });
      if (reg === 'saturation') {
        const xp = X(UG1) - 4;
        SK.tag(g, 'pinch-off', xp, Y(0.5) - 2, T, { align: 'right', size: 10.5, bold: true, color: T.bad });
      } else if (reg === 'cutoff') SK.tag(g, 'channel closed', X(0.5), Y(0.5), T, { align: 'center', size: 11, bold: true, color: T.bad });
      // contacts and leads
      const pad = 12;
      SK.metal(g, X(0) - pad, Y(CH0) + 6, pad, Y(CH1) - Y(CH0) - 12, T, '');
      SK.metal(g, X(1), Y(CH0) + 6, pad, Y(CH1) - Y(CH0) - 12, T, '');
      const gw = (X(UG1) - X(UG0)) * 0.36;
      SK.metal(g, X(0.5) - gw / 2, Y(0) - 9, gw, 9, T, 'G');
      SK.metal(g, X(0.5) - gw / 2, Y(1), gw, 9, T, 'G');
      const xs = X(0) - pad / 2, xd = X(1) + pad / 2;
      const yLead = die.y - 44;
      // source lead to ground, drain lead to +V_DS, gate lead to V_GS
      D.wire(g, [[xs, Y(CH0) + 6], [xs, yLead]]);
      D.wire(g, [[xd, Y(CH0) + 6], [xd, yLead]]);
      D.wire(g, [[X(0.5), Y(0) - 9], [X(0.5), yLead]]);
      D.wire(g, [[X(0.5), Y(1) + 9], [X(0.5), Y(1) + 18]]);
      D.label(g, 'tied to top gate', X(0.5), Y(1) + 28, { align: 'center', size: 9.5, color: T.muted });
      D.label(g, 'S', xs, yLead - 12, { align: 'center', size: 12, bold: true, color: T.ink });
      const xg = xs - Math.min(30, xs - 14);
      D.wire(g, [[xs, yLead], [xg, yLead], [xg, yLead + 12]]);
      D.ground(g, xg, yLead + 12);
      SK.tag(g, 'D', xd, yLead - 12, T, { align: 'center', size: 12, bold: true });
      SK.tag(g, 'V_{DS} = ' + VDS.toFixed(1) + ' V', xd - 12, yLead + 14, T, { align: 'right', size: 11, mono: true, bold: true });
      SK.tag(g, 'G   V_{GS} = ' + (VGS <= -0.005 ? '−' : '') + Math.abs(VGS).toFixed(2) + ' V', X(0.5), yLead - 12, T, { align: 'center', size: 11.5, mono: true, bold: true, color: T.hole });
      if (mode === 'self') SK.tag(g, G.wide ? 'self-bias (gate at 0 V, source at +I_D R_S): V_{GS} = −I_D R_S' : 'self-bias: V_{GS} = −I_D R_S', X(0.5), yLead - 32, T, { align: 'center', size: 10.5, color: T.muted });
      // current along leads
      if (ID > 1e-6) {
        D.flow(g, [[xd, yLead], [xd, Y(CH0) + 6]], phD, { spacing: 18, r: 3 });
        D.flow(g, [[xs, Y(CH0) + 6], [xs, yLead]], phD, { spacing: 18, r: 3 });
      }
      SK.tag(g, 'I_G ≈ 0', X(0.5) + 8, yLead + 14, T, { size: 10.5, color: T.muted });
    }
    let phD = 0;

    function drawDrain(T, r) {
      const { IDSS, VGSoff } = P();
      const VP = -VGSoff;
      const ys = SK.niceScale(IDSS * 1.15, 4);
      const map = D.axes(g, r, { x: [0, 15], y: [0, ys.top], ticksX: 3, ticksY: ys.n, fmtX: (v) => U.sig(v, 3), fmtY: (v) => U.sig(v * 1000, 3) });
      D.label(g, 'Drain characteristics', r.x - 40, r.y - 28, { size: 12, bold: true, color: T.ink });
      D.label(g, 'I_D (mA)', r.x - 40, r.y - 11, { size: 11, color: T.muted });
      D.label(g, 'V_{DS} (V)', r.x + r.w, r.y + r.h + 26, { size: 11, color: T.muted, align: 'right' });
      g.save();
      g.beginPath();
      g.rect(r.x, r.y - 2, r.w, r.h + 2);
      g.clip();
      // pinch-off locus
      const loc = [];
      for (let k = 0; k <= 40; k++) {
        const v = (k / 40) * VP;
        loc.push([v, IDSS * (v / VP) * (v / VP) * (1 + lam * v)]);
      }
      D.plot(g, map, loc, { color: T.bad, width: 1.4, dash: [5, 4] });
      const xs = [];
      for (let k = 0; k <= 90; k++) xs.push((k / 90) * 15);
      const stepV = VP / 4;
      for (let k = 0; k < 4; k++) {
        const vg = -k * stepV;
        D.plot(g, map, xs.map((v) => [v, idOf(vg, v)]), { color: T.muted, width: 1.1 });
        D.label(g, (k ? '−' : '') + U.sig(k * stepV, 2) + ' V', r.x + r.w - 2, map.Y(idOf(vg, 15)) - 7, { size: 9.5, color: T.muted, align: 'right', mono: true });
      }
      if (region() !== 'cutoff') D.plot(g, map, xs.map((v) => [v, idOf(VGS, v)]), { color: T.accent, width: 2.3 });
      g.restore();
      D.label(g, 'labels: V_{GS}   dashed: pinch-off', r.x + r.w, r.y - 11, { size: 9.5, color: T.muted, align: 'right' });
      const ox = map.X(Math.min(15, VDS)), oy = map.Y(ID);
      D.dot(g, ox, oy, 6.5, T.warn);
      D.dot(g, ox, oy, 2.6, T.simBg);
    }

    function drawTransfer(T, r) {
      const { IDSS, VGSoff } = P();
      const VP = -VGSoff;
      const ys = SK.niceScale(IDSS * 1.15, 4);
      const xl = -6;
      const map = D.axes(g, r, { x: [xl, 0], y: [0, ys.top], ticksX: 3, ticksY: ys.n, fmtX: (v) => U.sig(v, 2).replace('-', '−'), fmtY: (v) => U.sig(v * 1000, 3) });
      D.label(g, 'Transfer characteristic', r.x - 40, r.y - 28, { size: 12, bold: true, color: T.ink });
      D.label(g, 'I_D (mA)', r.x - 40, r.y - 11, { size: 11, color: T.muted });
      D.label(g, 'V_{GS} (V)', r.x, r.y + r.h + 26, { size: 11, color: T.muted });
      g.save();
      g.beginPath();
      g.rect(r.x, r.y - 2, r.w, r.h + 2);
      g.clip();
      const pts = [];
      for (let k = 0; k <= 60; k++) {
        const v = VGSoff + (k / 60) * VP;
        pts.push([v, IDSS * Math.pow(1 - v / VGSoff, 2)]);
      }
      D.plot(g, map, pts, { color: T.accent, width: 2.4 });
      if (mode === 'self') {
        // bias line I_D = −V_GS / R_S
        const v1 = Math.max(xl, -ys.top * RS);
        D.plot(g, map, [[0, 0], [v1, -v1 / RS]], { color: T.analog, width: 2 });
      }
      g.restore();
      D.dot(g, map.X(VGSoff), map.Y(0), 4, T.bad);
      SK.tag(g, 'V_{GS(off)}', map.X(VGSoff), map.Y(0) - 14, T, { align: 'center', size: 10, bold: true, color: T.bad });
      D.dot(g, map.X(0), map.Y(IDSS), 4, T.accent);
      SK.tag(g, 'I_{DSS}', map.X(0) - 8, map.Y(IDSS) - 2, T, { align: 'right', size: 10, bold: true, color: T.accent });
      if (mode === 'self') SK.tag(g, 'bias line, slope −1/R_S', map.X(Math.max(xl * 0.85, -ys.top * RS * 0.85)), map.Y(Math.min(ys.top * 0.85, 0.85 * -xl / RS)) - 14, T, { size: 10, color: T.analog, align: 'center' });
      if (region() !== 'cutoff') {
        const sat = region() === 'saturation';
        const ox = map.X(VGS), oy = map.Y(ID);
        g.save();
        g.fillStyle = sat ? T.warn : T.simBg;
        g.strokeStyle = T.warn;
        g.lineWidth = 2.2;
        g.beginPath();
        g.arc(ox, oy, 6.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
        const lft = ox > r.x + r.w * 0.55;
        SK.tag(g, sat ? 'Q' : 'ohmic (below curve)', ox + (lft ? -9 : 9), oy + 13, T, { size: 10.5, bold: true, color: T.warn, align: lft ? 'right' : 'left' });
      }
    }

    let noteKey = '';
    function narrate() {
      const reg = region();
      const key = reg + mode;
      if (key === noteKey) return;
      noteKey = key;
      const { VGSoff } = P();
      let md;
      if (reg === 'cutoff') md = '**Cutoff.** $V_{GS}$ has reached $V_{GS(off)}$ = −' + Math.abs(VGSoff) + ' V: the two depletion regions meet across the whole channel, there are no free electrons left in the path, and $I_D$ = 0.';
      else if (reg === 'ohmic') md = '**Ohmic region.** $V_{DS}$ is below the pinch-off value $V_{GS} - V_{GS(off)}$ = ' + (VGS - VGSoff).toFixed(2) + ' V. The channel is open all the way, a little narrower at the drain end, and behaves like a resistor whose value the gate voltage sets.';
      else md = '**Constant-current region.** The channel has **pinched off** at the drain end (where the gate–channel junction has the most reverse bias). Raising $V_{DS}$ further only widens the pinched zone, so $I_D$ stays at about $I_{DSS}(1 - V_{GS}/V_{GS(off)})^2$.' + (mode === 'self' ? ' In self-bias the gate sits at 0 V and the source rises to $I_D R_S$, so $V_{GS} = -I_D R_S$: the Q-point is where the bias line crosses the transfer curve.' : '');
      ctx.note(md);
    }

    const roG = ctx.readout('$V_{GS}$', { color: 'var(--c-hole)' });
    const roD = ctx.readout('$I_D$', { color: 'var(--c-electron)' });
    const roR = ctx.readout('Region');
    const roP = ctx.readout('Pinch-off at $V_{DS}$');
    const loop = ctx.loop((dt) => {
      const T = ctx.theme();
      const G = geo(c.W, c.H);
      step(dt);
      phD += (ID < 1e-6 ? 0 : 14 + 22 * Math.log10(1 + ID / 1e-4)) * dt;
      c.clear();
      drawDie(T, G);
      drawDrain(T, G.p1);
      drawTransfer(T, G.p2);
      roG.set(VGS.toFixed(2).replace('-', '−') + ' V');
      roD.set((ID * 1000).toFixed(2) + ' mA');
      const reg = region();
      roR.set(reg === 'saturation' ? 'Constant current' : reg[0].toUpperCase() + reg.slice(1));
      roP.set(reg === 'cutoff' ? '—' : (VGS - P().VGSoff).toFixed(2) + ' V');
      narrate();
    });
    ctx.playbar(loop, { reset: () => { els = []; } });
    const segM = ctx.segmented({ label: 'Gate drive', options: [['manual', 'Set $V_{GS}$'], ['self', 'Self-bias $R_S$']], value: mode, onChange: (v) => { mode = v; if (mode === 'manual') slG.set(VGS); showCtl(); update(); loop.redraw(); } });
    const slG = ctx.slider({ label: 'Gate–source voltage $V_{GS}$', min: -6.5, max: 0, step: 0.05, value: VGS, fmt: (v) => v.toFixed(2).replace('-', '−') + ' V', onInput: (v) => { VGS = v; update(); loop.redraw(); } });
    const slS = ctx.slider({ label: 'Source resistor $R_S$', min: 0, max: RSS.length - 1, step: 1, value: RSS.indexOf(RS), fmt: (i) => U.ohm(RSS[Math.round(i)]), onInput: (i) => { RS = RSS[Math.round(i)]; update(); loop.redraw(); } });
    const slD = ctx.slider({ label: 'Drain–source voltage $V_{DS}$', min: 0, max: 15, step: 0.1, value: VDS, fmt: (v) => v.toFixed(1) + ' V', onInput: (v) => { VDS = v; update(); loop.redraw(); } });
    const selP = ctx.select({ label: 'JFET', options: Object.keys(PARTS).map((k) => [k, PARTS[k].name.replace('I_DSS', 'IDSS').replace('V_GS(off)', 'VGS(off)')]), value: part, onChange: (v) => { part = v; update(); loop.redraw(); } });
    function showCtl() {
      slG.style.display = mode === 'manual' ? '' : 'none';
      slS.style.display = mode === 'self' ? '' : 'none';
    }
    showCtl();
    update();
    return {
      state,
      set(p) {
        if (p.part && PARTS[p.part]) { part = p.part; selP.input.value = part; }
        if (p.mode) { mode = p.mode === 'self' ? 'self' : 'manual'; segM.set(mode); showCtl(); }
        if (p.VGS != null) { VGS = U.clamp(Number(p.VGS), -6.5, 0); slG.set(VGS); }
        if (p.RS != null) { RS = RSS[nearestIdx(RSS, Number(p.RS))]; slS.set(RSS.indexOf(RS)); }
        if (p.VDS != null) { VDS = U.clamp(Number(p.VDS), 0, 15); slD.set(VDS); }
        update();
        loop.redraw();
      },
    };
  },
});
