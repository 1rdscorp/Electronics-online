/* Sim: tristate-bus-fight (interactive) — two tri-state CMOS outputs share one bus line.
 * Each driver is drawn as what it is inside: control logic and a PMOS/NMOS output pair. Enabled, it
 * drives its data onto the bus; disabled, both transistors are off (high impedance, Z). Enable both
 * with different data and the PMOS of one fights the NMOS of the other: a large current flows straight
 * from V_DD to ground and the bus sits at an undefined level. With neither enabled the bus floats
 * unless a pull-up or a bus-hold circuit keeps it at a level. The strip at the bottom shows a handover
 * from A to B: if B is enabled before A has let go, the two overlap.
 * Model: 74HC-class outputs at 5 V as on-resistances (PMOS 45 Ω, NMOS 35 Ω, typical); illustrative
 * switching times t_en = 12 ns, t_dis = 18 ns; bus hold as a 20 kΩ resistor to the last level.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const F = EL.famKit;

  const VDD = 5, RP = 45, RN = 35, RPU = 10000, RK = 20000, VIH = 3.5, VIL = 1.5;
  const TEN = 12e-9, TDIS = 18e-9, IMAX = 25e-3;
  const HOLDS = ['none', 'pullup', 'keeper'];

  /** Bus node by superposition of conductances. Returns the voltage (NaN if floating) and currents. */
  function solve(da, ea, db, eb, hold, lastLevel) {
    const r = { da, ea, db, eb, hold };
    r.pA = ea && da === 1;
    r.nA = ea && da === 0;
    r.pB = eb && db === 1;
    r.nB = eb && db === 0;
    const src = [];
    if (r.pA) src.push([1 / RP, VDD]);
    if (r.nA) src.push([1 / RN, 0]);
    if (r.pB) src.push([1 / RP, VDD]);
    if (r.nB) src.push([1 / RN, 0]);
    if (hold === 'pullup') src.push([1 / RPU, VDD]);
    if (hold === 'keeper') src.push([1 / RK, lastLevel ? VDD : 0]);
    const G = src.reduce((a, s) => a + s[0], 0);
    r.V = G > 0 ? src.reduce((a, s) => a + s[0] * s[1], 0) / G : NaN;
    const V = r.V;
    const ok = isFinite(V);
    r.IpA = r.pA ? (VDD - V) / RP : 0;
    r.InA = r.nA ? V / RN : 0;
    r.IpB = r.pB ? (VDD - V) / RP : 0;
    r.InB = r.nB ? V / RN : 0;
    r.Ipu = hold === 'pullup' && ok ? (VDD - V) / RPU : 0;
    r.Ik = hold === 'keeper' && ok ? ((lastLevel ? VDD : 0) - V) / RK : 0;
    r.Icc = r.IpA + r.IpB + r.Ipu + (hold === 'keeper' && lastLevel ? r.Ik : 0);
    r.level = !ok ? 'Z' : V >= VIH ? '1' : V <= VIL ? '0' : 'X';
    r.fight = ea && eb && da !== db;
    r.Ishort = r.fight ? Math.max(r.IpA + r.IpB, 0) : 0;
    r.P = r.fight ? r.Ishort * VDD : 0;
    r.drivers = (ea ? 1 : 0) + (eb ? 1 : 0);
    return r;
  }

  EL.sim('tristate-bus-fight', {
    title: 'Tri-state bus: sharing and contention',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'logic-families',
    description: 'Two tri-state outputs on one bus line, drawn with the transistors inside. Enable one to drive the bus, none to let it float, or both with different data to see bus contention — and how a handover can overlap.',
    howto:
      '* Click **D** or **EN** on either driver (or use the switches) to set its data and its output enable.\n' +
      '* **One** driver enabled: it owns the bus. **None** enabled: both outputs are Z and the bus floats — add a pull-up or bus-hold to keep it at a defined level.\n' +
      '* **Both** enabled with different data: the PMOS of one and the NMOS of the other form a path from $V_{DD}$ to ground. Watch the current and the bus level.\n' +
      '* The strip at the bottom is a **handover** from A to B: A is disabled at 0 ns and B enabled after the dead time you set. Outputs take $t_{dis}$ to let go but only $t_{en}$ to start driving, so too little dead time makes them overlap.\n' +
      '* Resistances and times are typical, illustrative values for 74HC-class parts at 5 V.',
    defaults: { da: 1, ea: true, db: 0, eb: false, hold: 'none', dead: 0 },
    create(root, params, ctx) {
      let da = Number(params.da) ? 1 : 0, db = Number(params.db) ? 1 : 0;
      let ea = params.ea !== false && params.ea !== 0, eb = !!params.eb;
      let hold = HOLDS.includes(params.hold) ? params.hold : 'none';
      let dead = Math.max(-20, Math.min(40, Number(params.dead) || 0)) * 1e-9;
      let lastLevel = 1;
      let res;
      let hits = [];
      const ph = { a: 0, b: 0 };
      const c = ctx.canvas({ height: (w) => (w >= 700 ? Math.max(430, Math.min(560, w * 0.46)) : Math.round(w * 1.35)) });
      const g = c.g;

      function compute() {
        res = solve(da, ea, db, eb, hold, lastLevel);
        // bus hold remembers the last level the drivers set
        const drv = solve(da, ea, db, eb, 'none', lastLevel);
        if (drv.level === '1') lastLevel = 1;
        else if (drv.level === '0') lastLevel = 0;
        if (drv.level === '1' || drv.level === '0') res = solve(da, ea, db, eb, hold, lastLevel);
        // handover A → B
        const tB = dead + TEN; // B starts driving
        res.overlap = Math.max(0, TDIS - tB);
        res.gap = Math.max(0, tB - TDIS);
      }

      function state() {
        const r = res;
        const q = (v, d = 4) => (isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : null);
        return {
          da, ea, db, eb, hold, dead: q(dead * 1e9, 2),
          Vbus: q(r.V, 3), level: r.level, contention: r.fight, Ishort: q(r.Ishort * 1e3, 2), P: q(r.P * 1e3, 1),
          overMax: r.Ishort > IMAX, overlap: q(r.overlap * 1e9, 2), gap: q(r.gap * 1e9, 2),
        };
      }
      const api = {
        state,
        set(p) {
          if (p.da != null) da = Number(p.da) ? 1 : 0;
          if (p.db != null) db = Number(p.db) ? 1 : 0;
          if (p.ea != null) ea = !!p.ea;
          if (p.eb != null) eb = !!p.eb;
          if (p.hold != null && HOLDS.includes(p.hold)) hold = p.hold;
          if (p.dead != null) dead = Math.max(-20, Math.min(40, Number(p.dead))) * 1e-9;
          sync();
        },
        destroy() {},
      };

      /* ------------------------------------------------------------------ drawing */
      function draw(dt) {
        const T = ctx.theme();
        c.clear();
        const W = c.W, H = c.H;
        const wide = W >= 700;
        hits = [];
        const stripH = Math.min(170, H * 0.32);
        if (wide) {
          const sw = W * 0.68;
          schematic(T, 0, 0, sw, H - stripH - 6, dt);
          info(T, sw + 4, 8, W - sw - 12, H - stripH - 20);
        } else {
          schematic(T, 0, 0, W, H * 0.45, dt);
          info(T, 8, H * 0.45 + 2, W - 16, H - stripH - H * 0.45 - 12);
        }
        strip(T, 8, H - stripH - 4, W - 16, stripH);
      }

      function schematic(T, x0, y0, w, h, dt) {
        const r = res;
        const k = Math.min(w / 640, h / 330);
        const ox = x0 + (w - 640 * k) / 2, oy = y0 + (h - 330 * k) / 2;
        const P = (x, y) => [ox + x * k, oy + y * k];
        const fs = Math.max(10, Math.min(12.5, 11 * k + 1.5));
        const s = Math.max(13, 18 * k);
        const ok = isFinite(r.V);
        const busCol = !ok ? T.muted : r.level === '1' ? T.high : r.level === '0' ? T.low : T.bad;
        const busTxt = busCol === T.low ? T.muted : busCol; // the pale LOW wire color is too faint for text
        const yV = P(0, 34)[1], yG = P(0, 306)[1], yBus = P(0, 170)[1];
        // rails
        D.wire(g, [P(40, 34), P(600, 34)], { v: VDD });
        D.meterPin(g, P(40, 34)[0], yV, { i: r.Icc });
        D.label(g, '+5 V', P(40, 34)[0] - 6, yV, { size: fs, bold: true, align: 'right', color: T.pos });
        D.wire(g, [P(150, 306), P(490, 306)], { v: 0 });
        D.ground(g, P(320, 306)[0], yG + 8);
        // the two drivers
        const drv = (side) => {
          const A = side === 'A';
          const xm = P(A ? 230 : 410, 0)[0];
          const xc = A ? xm - s * 0.45 : xm + s * 0.45; // transistor center so that the leads land on xm
          const p = F.nmos(g, xc, P(0, 100)[1], s, T, { p: true, flip: !A, glow: (A ? r.pA : r.pB) ? 0.85 : 0 });
          const n2 = F.nmos(g, xc, P(0, 240)[1], s, T, { flip: !A, glow: (A ? r.nA : r.nB) ? 0.85 : 0 });
          const Ip = A ? r.IpA : r.IpB, In = A ? r.InA : r.InB;
          D.wire(g, [[p.d[0], yV], p.d], { v: VDD });
          D.dot(g, p.d[0], yV, 3);
          D.wire(g, [p.s, [xm, yBus], n2.d], ok ? { v: r.V, color: busCol } : { color: busCol });
          D.wire(g, [n2.s, [xm, yG]], { v: 0 });
          D.dot(g, xm, yG, 3);
          D.meterPin(g, p.d[0], p.d[1], { i: -Ip });
          D.meterPin(g, p.s[0], p.s[1], { i: Ip });
          D.meterPin(g, n2.d[0], n2.d[1], { i: -In });
          D.meterPin(g, n2.s[0], n2.s[1], { i: In });
          // control logic: PMOS gate = NOT(EN·D), NMOS gate = EN·NOT D
          const en = A ? ea : eb, dd = A ? da : db;
          const vgp = en && dd ? 0 : VDD, vgn = en && !dd ? VDD : 0;
          const bx = P(A ? 70 : 490, 0)[0], bw = 80 * k, by = P(0, 120)[1], bh = 100 * k;
          const bL = A ? bx : bx; // box left edge
          F.panel(g, bL, by, bw, bh, T, {});
          D.label(g, 'control', bL + bw / 2, by + bh / 2 - 6, { size: fs - 1.5, align: 'center', color: T.muted });
          D.label(g, 'logic', bL + bw / 2, by + bh / 2 + 8, { size: fs - 1.5, align: 'center', color: T.muted });
          const gx = A ? bL + bw : bL; // gate-drive side of the box
          const gpy = p.g[1], gny = n2.g[1];
          D.wire(g, [[gx, by + bh * 0.2], [gx + (A ? 12 : -12) * k, by + bh * 0.2], [gx + (A ? 12 : -12) * k, gpy], p.g], { v: vgp, color: vgp ? T.high : T.low });
          D.wire(g, [[gx, by + bh * 0.8], [gx + (A ? 12 : -12) * k, by + bh * 0.8], [gx + (A ? 12 : -12) * k, gny], n2.g], { v: vgn, color: vgn ? T.high : T.low });
          D.meterPin(g, gx, by + bh * 0.2, { i: 0 });
          D.meterPin(g, gx, by + bh * 0.8, { i: 0 });
          D.meterPin(g, p.g[0], p.g[1], { i: 0 });
          D.meterPin(g, n2.g[0], n2.g[1], { i: 0 });
          // inputs D and EN on the outer side
          const ix = A ? bL : bL + bw, dir = A ? -1 : 1;
          [['D', dd, by + bh * 0.3], ['EN', en ? 1 : 0, by + bh * 0.7]].forEach(([nm, val, yy]) => {
            const tx = ix + dir * 26 * k;
            D.wire(g, [[tx, yy], [ix, yy]], { v: val ? VDD : 0, color: val ? T.high : T.low });
            D.meterPin(g, ix, yy, { i: 0 });
            g.save();
            g.strokeStyle = val ? T.high : T.low;
            g.lineWidth = 2;
            g.beginPath();
            g.arc(tx, yy, 8, 0, Math.PI * 2);
            g.fillStyle = T.simBg; // opaque first, so the wire end does not show through the digit
            g.fill();
            if (val) {
              g.fillStyle = F.alpha(T.high, 0.25);
              g.fill();
            }
            g.stroke();
            g.restore();
            D.label(g, String(val), tx, yy, { size: fs - 1, bold: true, mono: true, align: 'center' });
            D.label(g, nm + '_' + side, tx + dir * 14, yy, { size: fs - 1, bold: true, align: A ? 'right' : 'left' });
            hits.push({ x: tx, y: yy, r: 14, side, what: nm });
          });
          // output state tag
          const st = !en ? 'Z (off)' : dd ? 'drives 1' : 'drives 0';
          D.label(g, 'Driver ' + side + ': ' + st, bL + bw / 2, P(0, 64)[1], { size: fs, bold: true, align: 'center', color: en ? T.ink : T.muted });
          D.label(g, 'P', p.s[0] + (A ? 8 : -8), P(0, 100)[1], { size: fs - 1.5, color: T.muted, align: A ? 'left' : 'right' });
          D.label(g, 'N', n2.s[0] + (A ? 8 : -8), P(0, 240)[1], { size: fs - 1.5, color: T.muted, align: A ? 'left' : 'right' });
          return { xm, p, n2, Ip, In };
        };
        const a = drv('A'), b = drv('B');
        // the bus between the drivers
        D.wire(g, [[a.xm, yBus], [b.xm, yBus]], ok ? { v: r.V, color: busCol } : { color: busCol });
        D.dot(g, a.xm, yBus, 3);
        D.dot(g, b.xm, yBus, 3);
        const xR = P(320, 0)[0];
        D.dot(g, xR, yBus, 3);
        // receiver below the bus
        const ry = P(0, 222)[1];
        D.wire(g, [[xR, yBus], [xR, ry]], ok ? { v: r.V, color: busCol } : { color: busCol });
        D.meterPin(g, xR, ry, { i: 0 });
        const rw = 34 * k + 10;
        g.save();
        g.fillStyle = T.panel;
        g.strokeStyle = T.ink;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(xR - rw / 2, ry);
        g.lineTo(xR + rw / 2, ry);
        g.lineTo(xR, ry + rw * 0.8);
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();
        D.label(g, 'receiver', xR, ry + rw * 0.8 + 12, { size: fs - 1.5, align: 'center', color: T.muted });
        D.label(g, 'reads ' + r.level, xR, ry + rw * 0.8 + 12 + fs + 2, { size: fs, align: 'center', bold: true, color: busTxt });
        // pull-up or bus hold above the bus
        if (hold === 'pullup') {
          D.resistor(g, xR, yV, xR, yBus, { len: 52 * k + 8, ohms: RPU, v: VDD - r.V, i: r.Ipu });
          D.dot(g, xR, yV, 3);
          D.label(g, '10 kΩ pull-up', xR + 14, P(0, 96)[1], { size: fs - 1, color: T.muted });
        } else if (hold === 'keeper') {
          const hy = P(0, 70)[1], hw = 70 * k;
          D.wire(g, [[xR, hy], [xR, hy + 8 * k]], { v: lastLevel ? VDD : 0 });
          D.resistor(g, xR, hy + 8 * k, xR, yBus, { len: 44 * k + 8, ohms: RK, v: (lastLevel ? VDD : 0) - r.V, i: r.Ik });
          D.meterPin(g, xR, hy, { i: r.Ik });
          F.panel(g, xR - hw / 2, hy - 26 * k, hw, 26 * k, T, {});
          D.label(g, 'bus hold: ' + lastLevel, xR, hy - 13 * k, { size: fs - 1.5, align: 'center', bold: true });
        }
        D.label(g, ok ? 'bus ' + F.v(r.V) : 'bus floating', (a.xm + xR) / 2 + 6, yBus - 12, { size: fs, mono: true, bold: true, align: 'center', color: busTxt, bg: F.alpha(T.simBg, 0.85), pad: 2 });
        // moving charges in the conducting transistors
        const spd = (I) => (I > 2e-5 ? Math.max(6, Math.min(110, 26 * Math.sqrt(I / 1e-3))) * k : 0);
        ph.a += dt * spd(Math.max(r.IpA, r.InA, r.IpB, r.InB));
        const fl = (pts, col) => D.flow(g, pts, ph.a, { spacing: 15 * k + 4, r: 2.6, color: col });
        if (r.fight) {
          const top = r.pA ? a : b, bot = r.pA ? b : a;
          fl([[top.xm, yV], top.p.d, top.p.s, [top.xm, yBus], [bot.xm, yBus], bot.n2.d, bot.n2.s, [bot.xm, yG]], T.bad);
          D.label(g, F.eng(r.Ishort, 'A') + '!', (xR + b.xm) / 2, yBus + 18, { size: fs + 0.5, bold: true, align: 'center', color: T.bad, bg: F.alpha(T.simBg, 0.85), pad: 3 });
        }
      }

      function info(T, x, y, w, h) {
        const r = res;
        F.panel(g, x, y, w, h, T, { title: 'BUS' });
        let yy = y + 36;
        const fs = 12, lh = 19;
        const big = r.level === 'Z' ? 'Z — floating' : r.level === 'X' ? 'X — undefined' : 'logic ' + r.level;
        const col = r.level === '1' ? T.high : r.level === '0' ? T.muted : r.level === 'X' ? T.bad : T.warn;
        D.label(g, big, x + 12, yy, { size: 16, bold: true, color: col });
        yy += lh + 6;
        const kv = (k2, v, c2) => {
          D.label(g, k2, x + 12, yy, { size: fs - 1, color: T.muted });
          D.label(g, v, x + w - 12, yy, { size: fs - 0.5, mono: true, bold: true, align: 'right', color: c2 || T.ink });
          yy += lh;
        };
        kv('enabled drivers', String(r.drivers));
        kv('bus voltage', isFinite(r.V) ? F.v(r.V) : '—');
        kv('current V_{DD} → ground', r.fight ? F.eng(r.Ishort, 'A') : '—', r.fight ? T.bad : T.ink);
        kv('power in the outputs', r.fight ? F.eng(r.P, 'W') : '—', r.fight ? T.bad : T.ink);
        kv('output limit (abs. max)', '±25 mA');
        yy += 6;
        let msg;
        if (r.fight) msg = ['Bus contention: both outputs', 'drive, with different data.', 'Never enable two at once.'];
        else if (ea && eb) msg = ['Both enabled, same data: no', 'fight now — but any data', 'change makes one.'];
        else if (r.drivers === 0 && hold === 'none') msg = ['Floating: noise and leakage', 'decide what the receiver', 'reads. Add a pull-up or hold.'];
        else if (r.drivers === 0) msg = [hold === 'pullup' ? 'Pull-up holds the idle bus' : 'Bus hold keeps the last', hold === 'pullup' ? 'HIGH while nobody drives.' : 'level while nobody drives.', ''];
        else msg = ['One driver owns the bus;', 'the other is high-impedance', 'and simply listens.'];
        msg.forEach((m) => {
          if (m && yy < y + h - 6) D.label(g, m, x + 12, yy, { size: fs - 1, color: r.fight ? T.bad : T.ink });
          yy += lh - 3;
        });
      }

      /** Handover A → B: enables, who drives, overlap or gap. */
      function strip(T, x, y, w, h) {
        const r = res;
        F.panel(g, x, y, w, h, T, { title: 'HANDOVER A → B' });
        // the times go beside the (raw) panel title so that their subscripts are drawn as subscripts
        g.save();
        g.font = 'bold 10.5px ' + T.font;
        const titleW = g.measureText('HANDOVER A → B').width;
        g.restore();
        D.label(g, '(t_{en} = 12 ns, t_{dis} = 18 ns)', x + 10 + titleW + 8, y + 13, { size: 10.5, color: T.muted });
        const lx = x + 110, rx = x + w - 16;
        const t0 = -20e-9, t1 = 80e-9;
        const X = (t) => lx + ((t - t0) / (t1 - t0)) * (rx - lx);
        const rows = ['EN_A', 'EN_B', 'A drives', 'B drives'];
        const rh = (h - 44) / rows.length;
        const top = y + 26;
        const tB = dead + TEN;
        const seg = (row, t1a, t2a, col, label) => {
          const yy = top + row * rh;
          g.save();
          g.fillStyle = F.alpha(col, 0.35);
          g.strokeStyle = col;
          g.lineWidth = 1.5;
          const xa = X(Math.max(t0, t1a)), xb = X(Math.min(t1, t2a));
          if (xb > xa) {
            g.fillRect(xa, yy + 4, xb - xa, rh - 8);
            g.strokeRect(xa, yy + 4, xb - xa, rh - 8);
          }
          g.restore();
          if (label && xb - xa > 40) D.label(g, label, (xa + xb) / 2, yy + rh / 2, { size: 10, align: 'center', color: T.ink });
        };
        const wave = (row, tr, rise) => {
          const yy = top + row * rh, yH = yy + 5, yL = yy + rh - 5;
          g.save();
          g.strokeStyle = T.ink;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(X(t0), rise ? yL : yH);
          g.lineTo(X(tr), rise ? yL : yH);
          g.lineTo(X(tr), rise ? yH : yL);
          g.lineTo(X(t1), rise ? yH : yL);
          g.stroke();
          g.restore();
        };
        rows.forEach((nm, i) => D.label(g, nm, x + 12, top + i * rh + rh / 2, { size: 11, bold: true, color: T.muted }));
        wave(0, 0, false);
        wave(1, dead, true);
        seg(2, t0, TDIS, T.accent, 'A');
        seg(3, tB, t1, T.analog, 'B');
        // overlap or gap
        if (r.overlap > 0) {
          g.save();
          g.fillStyle = F.alpha(T.bad, 0.25);
          g.fillRect(X(tB), top + 2 * rh, X(TDIS) - X(tB), 2 * rh);
          g.restore();
        }
        // time axis
        g.save();
        g.strokeStyle = T.line;
        g.lineWidth = 1;
        for (let t = -20e-9; t <= 80e-9 + 1e-12; t += 10e-9) {
          g.beginPath();
          g.moveTo(X(t), top);
          g.lineTo(X(t), top + 4 * rh);
          g.stroke();
          D.label(g, Math.round(t * 1e9) + '', X(t), top + 4 * rh + 9, { size: 9.5, mono: true, align: 'center', color: T.muted });
        }
        g.restore();
        D.label(g, 'time (ns)', x + 12, top + 4 * rh + 9, { size: 9.5, color: T.muted });
        const msg = r.overlap > 0
          ? 'Overlap: both drive for ' + F.eng(r.overlap, 's') + (da !== db ? ' — a contention pulse' : ' (same data: harmless only by luck)')
          : r.gap > 0 ? 'Gap: nobody drives for ' + F.eng(r.gap, 's') + ' — the bus floats briefly' : 'B starts exactly as A lets go';
        D.label(g, msg, rx, y + 12, { size: 11, bold: true, align: 'right', color: r.overlap > 0 && da !== db ? T.bad : r.overlap > 0 ? T.warn : T.ink });
      }

      function narrate() {
        const r = res;
        let t;
        if (r.fight) t = '**Bus contention.** Driver ' + (r.pA ? 'A' : 'B') + '’s PMOS pulls the bus up while driver ' + (r.pA ? 'B' : 'A') + '’s NMOS pulls it down, so about **' + F.eng(r.Ishort, 'A') + '** flows straight from +5 V to ground and the bus sits at ' + F.v(r.V) + ' — between $V_{IL}$ and $V_{IH}$, so the receiver may read either value. That is far beyond the ±25 mA an output is rated for: the chips heat, the supply dips and the outputs may be damaged.';
        else if (ea && eb) t = 'Both outputs are enabled but agree, so no current flows between them — yet. The first time the data differ they will fight: only one output on a bus may be enabled at a time.';
        else if (r.drivers === 1) t = 'Driver ' + (ea ? 'A' : 'B') + ' is enabled and drives the bus to ' + (ea ? da : db) + '. The other output is in its high-impedance state: both its transistors are off, so it neither sources nor sinks current and does not disturb the bus.';
        else if (hold === 'none') t = 'Neither output is enabled, so both transistors of each are off: the bus is **floating**. Its voltage drifts with leakage and coupled noise, and a CMOS input sitting between the thresholds can draw extra supply current. Real buses add a pull-up or bus-hold cells.';
        else if (hold === 'pullup') t = 'Nobody drives, and the 10 kΩ pull-up holds the idle bus HIGH at ' + F.v(r.V) + '. When a driver pulls LOW it must also sink the pull-up current (here only 0.5 mA).';
        else t = 'Nobody drives, and the bus-hold circuit weakly keeps the last level (' + lastLevel + '). It is easily overridden by a real driver.';
        ctx.note(t);
      }

      const roB = ctx.readout('Bus');
      const roI = ctx.readout('Contention current', { color: 'var(--c-bad)' });
      const loop = ctx.loop((dt) => draw(dt || 0));
      const gA = ctx.group('Driver A');
      const tDA = ctx.toggle({ label: 'Data $D_A$ = 1', value: !!da, group: gA, onChange: (v) => { da = v ? 1 : 0; sync(); } });
      const tEA = ctx.toggle({ label: 'Enable $EN_A$', value: ea, group: gA, onChange: (v) => { ea = v; sync(); } });
      const gB = ctx.group('Driver B');
      const tDB = ctx.toggle({ label: 'Data $D_B$ = 1', value: !!db, group: gB, onChange: (v) => { db = v ? 1 : 0; sync(); } });
      const tEB = ctx.toggle({ label: 'Enable $EN_B$', value: eb, group: gB, onChange: (v) => { eb = v; sync(); } });
      const gC = ctx.group('Bus');
      const segH = ctx.segmented({ label: 'When nobody drives', options: [['none', 'nothing'], ['pullup', '10 kΩ pull-up'], ['keeper', 'bus hold']], value: hold, group: gC, onChange: (v) => { hold = v; sync(); } });
      const slD = ctx.slider({ label: 'Handover dead time', min: -20, max: 40, step: 1, value: Math.round(dead * 1e9), group: gC, fmt: (v) => v + ' ns', onInput: (v) => { dead = v * 1e-9; sync(); } });
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hh = hits.find((q) => Math.hypot(q.x - p.x, q.y - p.y) <= q.r);
        if (!hh) return;
        if (hh.side === 'A') {
          if (hh.what === 'D') da = 1 - da;
          else ea = !ea;
        } else if (hh.what === 'D') db = 1 - db;
        else eb = !eb;
        sync();
      });
      c.cv.addEventListener('pointermove', (e) => {
        const p = c.pos(e);
        c.cv.style.cursor = hits.some((q) => Math.hypot(q.x - p.x, q.y - p.y) <= q.r) ? 'pointer' : '';
      });
      ctx.onSettings(() => loop.redraw());

      function sync() {
        compute();
        tDA.input.checked = !!da;
        tEA.input.checked = ea;
        tDB.input.checked = !!db;
        tEB.input.checked = eb;
        segH.set(hold);
        slD.set(Math.round(dead * 1e9));
        roB.set(res.level === 'Z' ? 'floating (Z)' : res.level === 'X' ? 'undefined (' + F.v(res.V) + ')' : res.level + ' (' + F.v(res.V) + ')');
        roI.set(res.fight ? F.eng(res.Ishort, 'A') : '0');
        narrate();
        loop.redraw();
        ctx.emit(state());
      }
      sync();
      return api;
    },
  });
})();
