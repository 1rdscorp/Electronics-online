/* Data conversion — sim: strain-bridge (lab bench)
 * Strain gauges on a bending beam, wired as a quarter, half or full Wheatstone bridge, followed by an
 * instrumentation amplifier. Shows how tiny the bridge output is, how adding active gauges multiplies it,
 * and how gauges in adjacent arms cancel a temperature change.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.convKit;
  const R0 = 350, TCR = 1e-5; // gauge resistance; apparent ΔR/R per °C (gauge not matched to the beam)
  const CONF = {
    quarter: { name: 'Quarter', k: 0.25, act: [0, 1, 0, 0] },
    half: { name: 'Half', k: 0.5, act: [-1, 1, 0, 0] },
    full: { name: 'Full', k: 1, act: [-1, 1, 1, -1] },
  };

  EL.sim('strain-bridge', {
    title: 'Strain gauge bridge and instrumentation amplifier',
    kind: 'bench',
    category: 'analog',
    subcategory: 'conversion',
    description: 'Bend a beam fitted with strain gauges and read the bridge. Compare quarter, half and full bridges, add an instrumentation amplifier, and warm the gauges up to see which bridge ignores temperature.',
    howto:
      '* Move **strain** to bend the beam: positive stretches the top surface (tension, orange gauges) and squeezes the bottom (compression, cyan gauges).\n' +
      '* Each gauge changes by $\\Delta R = GF \\cdot \\varepsilon \\cdot R$ — a fraction of an ohm. The bridge turns that into millivolts; the **in-amp** gain makes it readable.\n' +
      '* Switch **quarter / half / full** and watch the output double each time. Raise **temperature change**: the quarter bridge reads false strain; the half and full bridges cancel it.',
    defaults: { config: 'quarter', strain: 500, gf: 2, vex: 5, gain: 100, dT: 0 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 560 ? 720 : w < 760 ? 700 : 430) });
      const g = c.g;
      let config = CONF[params.config] ? params.config : 'quarter';
      let strain = K.clamp(Number(params.strain) || 0, -2000, 2000);
      let gf = K.clamp(Number(params.gf) || 2, 1.8, 2.2);
      let vex = Number(params.vex) === 10 ? 10 : 5;
      let gain = [1, 10, 100, 1000].includes(Number(params.gain)) ? Number(params.gain) : 100;
      let dT = K.clamp(Number(params.dT) || 0, 0, 40);
      let lastNote = '';

      const x = () => gf * strain * 1e-6; // ΔR/R from strain
      /** Arm resistances R1 (top-left), R2 (bottom-left), R3 (top-right), R4 (bottom-right). */
      function arms(st) {
        const xx = gf * (st == null ? strain : st) * 1e-6;
        return CONF[config].act.map((a) => R0 * (1 + a * xx + (a ? TCR * dT : 0)));
      }
      function bridge(st) {
        const [r1, r2, r3, r4] = arms(st);
        const va = (vex * r2) / (r1 + r2), vb = (vex * r4) / (r3 + r4);
        return { va, vb, v: va - vb };
      }
      const vout = () => K.clamp(gain * bridge().v, -12, 12);
      const indicated = () => bridge().v / (vex * gf * CONF[config].k) * 1e6;

      /* ------------------------------------------------------------ the beam */
      function drawBeam(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'THE BEAM' });
        const wx = b.x + 24, y0 = b.y + b.h / 2 + 4;
        const L = b.w - 90, th = 16;
        const defl = (-strain / 2000) * Math.min(26, b.h * 0.2); // positive strain: free end bends down
        // wall
        g.save();
        g.fillStyle = K.alpha(T.muted, 0.25);
        g.fillRect(wx - 14, b.y + 30, 14, b.h - 44);
        g.strokeStyle = T.muted;
        g.lineWidth = 1;
        for (let yy = b.y + 34; yy < b.y + b.h - 14; yy += 10) {
          g.beginPath();
          g.moveTo(wx - 14, yy + 8);
          g.lineTo(wx, yy);
          g.stroke();
        }
        g.restore();
        const yc = (u) => y0 - defl * u * u; // center line, u = 0…1 along the beam
        const ang = (u) => Math.atan2(-defl * 2 * u, L);
        g.save();
        g.fillStyle = K.alpha(T.ink, T.dark ? 0.18 : 0.1);
        g.strokeStyle = T.ink;
        g.lineWidth = 1.6;
        g.beginPath();
        for (let i = 0; i <= 30; i++) {
          const u = i / 30;
          g.lineTo(wx + u * L, yc(u) - th / 2);
        }
        for (let i = 30; i >= 0; i--) {
          const u = i / 30;
          g.lineTo(wx + u * L, yc(u) + th / 2);
        }
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();
        // gauges near the root
        const act = CONF[config].act;
        const top = [], bot = [];
        act.forEach((a, i) => {
          if (a > 0) top.push(i);
          if (a < 0) bot.push(i);
        });
        const gauge = (u, side, i) => {
          const gx = wx + u * L, gy = yc(u) + side * (th / 2 + 3);
          const col = side < 0 ? T.warn : T.trace2;
          g.save();
          g.translate(gx, gy);
          g.rotate(ang(u));
          g.fillStyle = K.alpha(col, 0.35);
          g.strokeStyle = col;
          g.lineWidth = 1.4;
          g.fillRect(-14, -3, 28, 6);
          g.strokeRect(-14, -3, 28, 6);
          g.restore();
          D.label(g, 'R' + (i + 1), gx, gy + side * 12, { align: 'center', size: 10.5, bold: true, color: col });
        };
        top.forEach((i, j) => gauge(0.16 + j * 0.2, -1, i));
        bot.forEach((i, j) => gauge(0.16 + j * 0.2, 1, i));
        // load
        const ex = wx + L, ey = yc(1);
        if (Math.abs(strain) > 1) {
          const dir = strain > 0 ? 1 : -1;
          const len = 14 + (Math.abs(strain) / 2000) * 22;
          const ys = ey - dir * (th / 2 + 4 + len), ye = ey - dir * (th / 2 + 4);
          D.arrow(g, ex - 6, ys, ex - 6, ye, { color: T.bad, width: 2.5 });
          D.label(g, 'F', ex + 6, (ys + ye) / 2, { size: 12, bold: true, color: T.bad });
        }
        const tx = b.x + b.w - 8;
        if (top.length) D.label(g, 'top: tension', tx, b.y + 14, { align: 'right', size: 10.5, color: T.warn });
        if (bot.length) D.label(g, 'bottom: compression', tx, b.y + b.h - 12, { align: 'right', size: 10.5, color: T.trace2 });
      }

      /* ------------------------------------------------------------ bridge + amplifier */
      function drawBridge(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: CONF[config].name.toUpperCase() + ' BRIDGE + IN-AMP' });
        const small = b.w < 420;
        const s = Math.min(small ? 74 : 100, b.h / 2 - 46);
        const xe = b.x + 26;
        const cx = xe + (small ? 44 : 56) + s, cy = b.y + b.h / 2 + 10;
        const top = [cx, cy - s], bot = [cx, cy + s], A = [cx - s, cy], B = [cx + s, cy];
        const rs = arms();
        const act = CONF[config].act;
        const pairs = [[top, A], [A, bot], [top, B], [B, bot]];
        // for the multimeter: the top of the bridge is at V_ex, the bottom at 0 V; each arm from its first end
        const br0 = bridge();
        const drop = [vex - br0.va, br0.va, vex - br0.vb, br0.vb];
        let r1Tag = null;
        pairs.forEach(([p, q], i) => {
          const a = act[i];
          const col = a > 0 ? T.warn : a < 0 ? T.trace2 : T.wire;
          D.resistor(g, p[0], p[1], q[0], q[1], { len: s * 0.62, color: col, ohms: rs[i], v: drop[i], i: drop[i] / rs[i] });
          const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
          const ox = mx < cx ? -1 : 1, oy = my < cy ? -1 : 1;
          const lx = mx + ox * (small ? 14 : 20), ly = my + oy * 12;
          D.label(g, 'R' + (i + 1), lx, ly - 7, { align: ox < 0 ? 'right' : 'left', size: 11, bold: true, color: col });
          const val = a ? rs[i].toFixed(2) + ' Ω' : '350 Ω';
          // R1's value lies where the wire from A to the in-amp passes: it is drawn after that wire, on a plate
          if (i === 0) r1Tag = () => K.tag(g, val, lx, ly + 7, { align: 'right', size: 10, mono: true, color: T.muted });
          else D.label(g, val, lx, ly + 7, { align: ox < 0 ? 'right' : 'left', size: 10, mono: true, color: T.muted });
        });
        // excitation
        const ye = cy - s - 16;
        D.wire(g, [top, [cx, ye], [xe, ye], [xe, cy - 22]], { v: vex });
        // the source's first end (the lower one) is on the grounded bottom of the bridge, so v = 0 − V_ex; the
        // current it delivers into the top of the bridge flows through it from its first end to its second
        const iex = vex / (rs[0] + rs[1]) + vex / (rs[2] + rs[3]);
        // + plate at the top: the bridge's top is +V_ex above the grounded bottom
        D.battery(g, xe, cy + 22, xe, cy - 22, { flip: true, volts: vex, v: -vex, i: iex });
        D.label(g, K.v(vex, 0), xe + 8, cy - 34, { size: 11, bold: true, mono: true, color: T.pos });
        D.wire(g, [[xe, cy + 22], [xe, cy + s + 16], [cx, cy + s + 16], bot], { v: 0 });
        D.dot(g, cx, cy + s + 16, 3.2);
        D.wire(g, [[cx, cy + s + 16], [cx, cy + s + 26]], {});
        D.ground(g, cx, cy + s + 34);
        [top, bot, A, B].forEach((p) => D.dot(g, p[0], p[1], 3.4));
        D.label(g, 'A', A[0] - 8, A[1] + 12, { align: 'right', size: 11, bold: true, color: T.pos });
        D.label(g, 'B', B[0] + 8, B[1] + 12, { size: 11, bold: true, color: T.neg });
        const br = bridge();
        // in-amp: − input level with B, + input fed from A over the top (hopping the excitation wire)
        const ax = B[0] + (small ? 30 : 42), aw = small ? 52 : 64, ah = small ? 52 : 60;
        const ay = cy - ah / 4;
        const p = D.opamp(g, ax, ay, { w: aw, h: ah, supplies: false, flip: true });
        D.label(g, 'G', ax + aw * 0.42, ay, { align: 'center', size: 11, bold: true, color: T.muted });
        const yA = ye - 16;
        D.wire(g, [A, [A[0], ye + 6]], { color: T.pos, v: br.va });
        g.save();
        g.strokeStyle = T.pos;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(A[0], ye, 6, Math.PI / 2, -Math.PI / 2, false);
        g.stroke();
        g.restore();
        D.wire(g, [[A[0], ye - 6], [A[0], yA], [ax - 14, yA], [ax - 14, p.inP[1]], p.inP], { color: T.pos, v: br.va });
        D.wire(g, [B, p.inM], { color: T.neg, v: br.vb });
        if (r1Tag) r1Tag();
        K.tag(g, (br.v * 1000).toFixed(3).replace('-', '−') + ' mV', cx, cy, { align: 'center', size: 11, bold: true, mono: true, color: T.accent });
        D.label(g, 'V_{AB}', cx, cy - 16, { align: 'center', size: 10, color: T.muted });
        D.label(g, 'G = ' + gain, ax + aw / 2, ay + ah / 2 + 12, { align: 'center', size: 11, mono: true, bold: true, color: T.ink });
        const lx = Math.min(b.x + b.w - 104, p.out[0] + 12), lw = b.x + b.w - 10 - lx;
        D.wire(g, [p.out, [p.out[0] + 6, p.out[1]], [p.out[0] + 6, ay + ah / 2 + 40], [lx + lw / 2, ay + ah / 2 + 40], [lx + lw / 2, ay + ah / 2 + 52]], { color: T.analog, v: vout() });
        const sat = Math.abs(gain * br.v) > 12;
        D.lcd(g, lx, ay + ah / 2 + 52, lw, 32, sat ? 'OVER' : vout().toFixed(3).replace('-', '−'), { caption: 'V', size: 14 });
      }

      /* ------------------------------------------------------------ output vs strain */
      function drawPlot(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'BRIDGE OUTPUT (mV) vs STRAIN (µε)' });
        const r = { x: b.x + 46, y: b.y + 30, w: b.w - 60, h: b.h - 58 };
        const vmax = vex * gf * 2000e-6 * 1.08 * 1000;
        const ax = D.axes(g, r, { x: [-2000, 2000], y: [-vmax, vmax], ticksX: 4, ticksY: 4, tickLabels: false });
        [-2000, -1000, 0, 1000, 2000].forEach((v) => D.label(g, String(v).replace('-', '−'), ax.X(v), r.y + r.h + 11, { align: 'center', size: 10, mono: true, color: T.muted }));
        [-vmax, 0, vmax].forEach((v) => D.label(g, K.num(v, 2), r.x - 5, ax.Y(v), { align: 'right', size: 10, mono: true, color: T.muted }));
        const save = config;
        Object.keys(CONF).forEach((k) => {
          config = k;
          const pts = [];
          for (let i = 0; i <= 40; i++) {
            const st = -2000 + i * 100;
            pts.push([st, bridge(st).v * 1000]);
          }
          const on = k === save;
          D.plot(g, ax, pts, { color: on ? T.accent : K.alpha(T.muted, 0.6), width: on ? 2.6 : 1.3 });
          if (!on || true) D.label(g, CONF[k].name, ax.X(2000) - 4, ax.Y(pts[40][1]) + (k === 'full' ? 10 : -10), { align: 'right', size: 10, color: on ? T.accent : T.muted });
        });
        config = save;
        const yv = bridge().v * 1000;
        g.save();
        g.fillStyle = T.analog;
        g.beginPath();
        g.arc(ax.X(strain), ax.Y(yv), 5, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const lw = Math.min(560, W * 0.55);
          const bh = Math.round((H - 16) * 0.42);
          return { bridge: { x: 4, y: 4, w: lw, h: H - 8 }, beam: { x: lw + 12, y: 4, w: W - lw - 16, h: bh }, plot: { x: lw + 12, y: bh + 12, w: W - lw - 16, h: H - bh - 16 } };
        }
        const bh = 150, gh = 320;
        return { beam: { x: 4, y: 4, w: W - 8, h: bh }, bridge: { x: 4, y: bh + 12, w: W - 8, h: gh }, plot: { x: 4, y: bh + gh + 20, w: W - 8, h: H - bh - gh - 24 } };
      }

      function narrate() {
        const br = bridge();
        const dR = R0 * x();
        let s = 'Strain ' + String(Math.round(strain)).replace('-', '−') + ' µε changes each active gauge by ' + (dR >= 0 ? '+' : '−') + Math.abs(dR).toFixed(3) + ' Ω out of 350 Ω. ';
        s += 'The ' + CONF[config].name.toLowerCase() + ' bridge gives about $V_{ex} \\cdot GF \\cdot \\varepsilon' + (config === 'quarter' ? ' / 4' : config === 'half' ? ' / 2' : '') + '$ = **' + (br.v * 1000).toFixed(3).replace('-', '−') + ' mV**';
        s += Math.abs(gain * br.v) > 12 ? ', but ×' + gain + ' would need more than the 12 V the amplifier can give: it **saturates**.' : ', and the in-amp (×' + gain + ') turns it into ' + (gain * br.v).toFixed(3).replace('-', '−') + ' V.';
        if (dT > 0) s += config === 'quarter' ? ' The ' + dT + ' °C warm-up changes the gauge too, and the bridge cannot tell that from strain: it reads **' + Math.round(indicated() - strain) + ' µε of false strain**.' : ' The ' + dT + ' °C warm-up changes gauges in **adjacent arms** equally, so their effects cancel.';
        if (s !== lastNote) {
          lastNote = s;
          ctx.note(s);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const Lo = layout();
        drawBeam(T, Lo.beam);
        drawBridge(T, Lo.bridge);
        drawPlot(T, Lo.plot);
        const br = bridge();
        roR.set((R0 * x() >= 0 ? '+' : '−') + Math.abs(R0 * x()).toFixed(3) + ' Ω');
        roB.set((br.v * 1000).toFixed(3).replace('-', '−') + ' mV');
        roO.set(Math.abs(gain * br.v) > 12 ? 'saturated' : vout().toFixed(3).replace('-', '−') + ' V');
        roI.set(Math.round(indicated()) + ' µε');
        narrate();
      }

      const loop = ctx.loop(() => draw(), { autoplay: false });
      const segC = ctx.segmented({ label: 'Bridge', options: Object.keys(CONF).map((k) => [k, CONF[k].name]), value: config, onChange: (v) => { config = v; changed(); } });
      const sS = ctx.slider({ label: 'Strain $\\varepsilon$', min: -2000, max: 2000, step: 10, value: strain, fmt: (v) => String(Math.round(v)).replace('-', '−') + ' µε', onInput: (v) => { strain = v; changed(); } });
      const gB = ctx.group('Bridge and amplifier');
      const segV = ctx.segmented({ group: gB, label: 'Excitation', options: [[5, '5 V'], [10, '10 V']], value: vex, onChange: (v) => { vex = Number(v); changed(); } });
      const selG = ctx.select({ group: gB, label: 'In-amp gain', options: [[1, '1'], [10, '10'], [100, '100'], [1000, '1000']], value: gain, onChange: (v) => { gain = Number(v); changed(); } });
      const sG = ctx.slider({ group: gB, label: 'Gauge factor', min: 1.8, max: 2.2, step: 0.01, value: gf, fmt: (v) => v.toFixed(2), onInput: (v) => { gf = v; changed(); } });
      const sT = ctx.slider({ group: gB, label: 'Temperature change', min: 0, max: 40, step: 1, value: dT, fmt: (v) => '+' + Math.round(v) + ' °C', onInput: (v) => { dT = v; changed(); } });
      const roR = ctx.readout('$\\Delta R$ per gauge');
      const roB = ctx.readout('Bridge output', { color: 'var(--c-accent)' });
      const roO = ctx.readout('Amplifier output', { color: 'var(--c-analog)' });
      const roI = ctx.readout('Indicated strain');

      function changed() {
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        const br = bridge();
        return {
          config, strain, gf, vex, gain, dT, R: R0, dR: R0 * x(), arms: arms(), va: br.va, vb: br.vb,
          vbridge: br.v, vbridgeMv: br.v * 1000, vout: gain * br.v, saturated: Math.abs(gain * br.v) > 12,
          indicated: indicated(), error: indicated() - strain,
        };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.config != null && CONF[p.config]) { config = p.config; segC.set(config); }
          if (p.strain != null) { strain = K.clamp(Number(p.strain), -2000, 2000); sS.set(strain); }
          if (p.gf != null) { gf = K.clamp(Number(p.gf), 1.8, 2.2); sG.set(gf); }
          if (p.vex != null) { vex = Number(p.vex) === 10 ? 10 : 5; segV.set(vex); }
          if (p.gain != null && [1, 10, 100, 1000].includes(Number(p.gain))) { gain = Number(p.gain); selG.input.value = String(gain); }
          if (p.dT != null) { dT = K.clamp(Number(p.dT), 0, 40); sT.set(dT); }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
