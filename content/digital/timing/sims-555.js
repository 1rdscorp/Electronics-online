/* The 555 timer
 *   timer555-inside  (animation) inside the chip: divider, two comparators, flip-flop, discharge transistor and
 *                    output stage, wired as an astable or a monostable, with V_C, trigger and output on a scope
 *   timer555-bench   (bench) an astable on the bench: R_A, R_B, C, the diode across R_B, supply, CONTROL voltage
 *                    and NE555 or TLC555; frequency, period, t_H, t_L and duty cycle
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.timingKit;

  const VLED = 2.0; // red LED forward voltage
  const VOL = 0.1; // output low level
  /** Supply current of the chip itself (output unloaded), A. */
  const iq = (vcc, cmos) => (cmos ? 0.0001 + 0.00002 * vcc : 0.0007 + 0.0006 * vcc);
  /** Output high level. */
  const voh = (vcc, cmos) => (cmos ? vcc - 0.2 : Math.max(0, vcc - 1.7));

  /* ---------------------------------------------------------------- painted parts (inside the chip) */
  /** Horizontal painted line from xa to xb at y, hopping over the vertical lines at x = hops. */
  function hopH(g, y, xa, xb, hops, col, w) {
    if (xa > xb) { const s = xa; xa = xb; xb = s; }
    const r = 4.5;
    const xs = (hops || []).filter((x) => x > xa + r && x < xb - r).sort((a, b) => a - b);
    g.save();
    g.strokeStyle = col;
    g.lineWidth = w || 1.6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(xa, y);
    xs.forEach((x) => {
      g.lineTo(x - r, y);
      g.arc(x, y, r, Math.PI, 2 * Math.PI, false);
    });
    g.lineTo(xb, y);
    g.stroke();
    g.restore();
  }
  /** Vertical painted line, hopping (sideways) over horizontal lines at y = hops. */
  function hopV(g, x, ya, yb, hops, col, w) {
    if (ya > yb) { const s = ya; ya = yb; yb = s; }
    const r = 4.5;
    const ys = (hops || []).filter((y) => y > ya + r && y < yb - r).sort((a, b) => a - b);
    g.save();
    g.strokeStyle = col;
    g.lineWidth = w || 1.6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, ya);
    ys.forEach((y) => {
      g.lineTo(x, y - r);
      g.arc(x, y, r, -Math.PI / 2, Math.PI / 2, false);
    });
    g.lineTo(x, yb);
    g.stroke();
    g.restore();
  }
  /** Painted ground symbol with its stem starting at (x, y). */
  function pgnd(g, x, y, col) {
    K.line(g, [[x, y], [x, y + 6]], col, 1.6);
    K.line(g, [[x - 7, y + 6], [x + 7, y + 6]], col, 1.6);
    K.line(g, [[x - 4.5, y + 9.5], [x + 4.5, y + 9.5]], col, 1.6);
    K.line(g, [[x - 2, y + 13], [x + 2, y + 13]], col, 1.6);
  }
  /** Painted NPN with its base on the right; returns {c, e, b}. on: conducting (glow). */
  function npnR(g, bx, by, col, on, T) {
    if (on) {
      g.save();
      g.fillStyle = K.alpha(T.warn, T.dark ? 0.28 : 0.2);
      g.beginPath();
      g.arc(bx - 6, by, 20, 0, 2 * Math.PI);
      g.fill();
      g.restore();
    }
    K.line(g, [[bx, by - 13], [bx, by + 13]], col, 3);
    K.line(g, [[bx, by], [bx + 22, by]], col, 1.6);
    K.line(g, [[bx, by - 7], [bx - 14, by - 18]], col, 1.6);
    K.line(g, [[bx, by + 7], [bx - 14, by + 18]], col, 1.6);
    // emitter arrow (pointing out of the transistor)
    const ex = bx - 14, ey = by + 18;
    const a = Math.atan2(11, -14);
    g.save();
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(ex, ey);
    g.lineTo(ex - 8 * Math.cos(a - 0.45), ey - 8 * Math.sin(a - 0.45));
    g.lineTo(ex - 8 * Math.cos(a + 0.45), ey - 8 * Math.sin(a + 0.45));
    g.closePath();
    g.fill();
    g.restore();
    return { c: [bx - 14, by - 18], e: [ex, ey], b: [bx + 22, by] };
  }

  /* ---------------------------------------------------------------- the 555 drawn as a block on the bench */
  /** A DIP-style block with named pins. pins: {name: [x, y, side, num]}; returns nothing (painted). */
  function chipBlock(g, x, y, w, h, title, sub, pins, T) {
    g.save();
    D.roundRect(g, x, y, w, h, 6);
    g.fillStyle = K.alpha(T.panel, 0.96);
    g.fill();
    g.strokeStyle = T.ink;
    g.lineWidth = 2;
    g.stroke();
    g.restore();
    D.label(g, title, x + w / 2, y + h * 0.37, { align: 'center', size: 19, bold: true, color: T.ink });
    if (sub) D.label(g, sub, x + w / 2, y + h * 0.63, { align: 'center', size: 10, color: T.muted });
    Object.keys(pins).forEach((nm) => {
      const [px, py, side, num] = pins[nm];
      const o = { size: 9.5, bold: true, color: T.muted };
      const txt = side === 'l' || side === 't' || side === 'b' ? num + ' ' + nm : nm + ' ' + num;
      if (side === 'l') D.label(g, txt, px + 5, py, Object.assign(o, { align: 'left' }));
      else if (side === 'r') D.label(g, txt, px - 5, py, Object.assign(o, { align: 'right' }));
      else if (side === 't') D.label(g, txt, px, py + 11, Object.assign(o, { align: 'center' }));
      else D.label(g, txt, px, py - 11, Object.assign(o, { align: 'center' }));
    });
  }

  /* ======================================================================= timer555-inside */
  EL.sim('timer555-inside', {
    title: 'Inside the 555 timer',
    kind: 'animation',
    category: 'digital',
    subcategory: 'sequential',
    description: 'Watch the parts inside a 555 work together: the capacitor voltage climbs between one third and two thirds of the supply, the two comparators fire in turn, the flip-flop remembers which way C is heading and the discharge transistor empties it. Astable and monostable, with a scope.',
    howto:
      '* **Astable:** $R_A$ and $R_B$ charge C until the **threshold comparator** sees $V_C > \\frac{2}{3}V_{CC}$ and resets the flip-flop; the **discharge transistor** then empties C through $R_B$ until the **trigger comparator** sees $V_C < \\frac{1}{3}V_{CC}$ and sets it again.\n' +
      '* **Monostable:** press **Trigger** (or leave auto-trigger on). The trigger pulse sets the flip-flop; C charges through R for $1.1RC$, then the threshold comparator ends the pulse. Press Trigger again during the pulse: nothing happens.\n' +
      '* **RESET held low** overrides everything: output low, discharge transistor on.\n' +
      '* Wires inside the chip are colored by logic level. The animation runs at one fifth of real time; Restart switches the power off and on again, so you can see the longer first cycle.',
    defaults: { mode: 'astable', vcc: 9, auto: true },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w >= 760 ? 492 : Math.round(480 * Math.min(1, (w - 8) / 520) + 400)) });
      const g = c.g;
      const RA = 10e3, RB = 47e3, CT = 10e-6, RM = 47e3, RT = 10e3, RR = 10e3, RL = 680, RDIS = 20;
      const RATE = 0.2; // simulated seconds per real second
      const SPAN = 2.4; // seconds across the scope
      const TRIGW = 0.03; // trigger pulse width
      const AUTO_P = 1.2; // auto-trigger interval
      let mode = params.mode === 'mono' ? 'mono' : 'astable';
      let vcc = [5, 9, 15].includes(Number(params.vcc)) ? Number(params.vcc) : 9;
      let auto = params.auto !== false;
      let resetHeld = false;
      let t, vc, q, trigUntil, nextAuto, pulses, lastRise, lastWidth, lastHigh, lastLow, lastFall, cycles;
      let H = K.history(SPAN);
      const say = K.narrator(ctx);

      function powerOn() {
        t = 0; vc = 0; q = false; trigUntil = -1; nextAuto = 0.25; pulses = 0; cycles = 0;
        lastRise = null; lastFall = null; lastWidth = NaN; lastHigh = NaN; lastLow = NaN;
        H = K.history(SPAN);
        H.push([0, 0, VOL, mode === 'mono' ? vcc : 0]);
      }
      const VOH = () => voh(vcc, false);
      const trigLow = () => mode === 'mono' && t < trigUntil;
      function vtrig() {
        return mode === 'astable' ? vc : trigLow() ? 0 : vcc;
      }
      function step(h) {
        if (mode === 'mono' && auto && t >= nextAuto) {
          trigUntil = t + TRIGW;
          nextAuto = t + AUTO_P;
        }
        const vth = (2 * vcc) / 3, vtl = vcc / 3;
        const Rc = vc >= vth - 1e-9;
        const Sc = vtrig() <= vtl + 1e-9;
        const was = q;
        if (resetHeld) q = false;
        else if (Sc) q = true;
        else if (Rc) q = false;
        if (q && !was) {
          if (lastFall != null) lastLow = t - lastFall;
          lastRise = t;
        }
        if (!q && was) {
          if (lastRise != null) {
            lastWidth = t - lastRise;
            lastHigh = lastWidth;
          }
          lastFall = t;
          if (mode === 'mono') pulses++;
          else cycles++;
        }
        if (mode === 'astable') vc = q ? vcc + (vc - vcc) * Math.exp(-h / ((RA + RB) * CT)) : vc * Math.exp(-h / (RB * CT));
        else vc = q ? vcc + (vc - vcc) * Math.exp(-h / (RM * CT)) : vc * Math.exp(-h / (RDIS * CT));
        t += h;
        H.push([t, vc, q ? VOH() : VOL, vtrig()]);
      }
      // Time until the capacitor reaches the threshold it is heading for (Infinity if it is not heading for one).
      function toCross() {
        if (resetHeld) return [Infinity, 0];
        const vth = (2 * vcc) / 3, vtl = vcc / 3;
        if (q) {
          const tau = (mode === 'astable' ? RA + RB : RM) * CT;
          return vc < vth ? [tau * Math.log((vcc - vc) / (vcc - vth)), vth] : [Infinity, 0];
        }
        if (mode === 'astable' && vc > vtl) return [RB * CT * Math.log(vc / vtl), vtl];
        return [Infinity, 0];
      }
      function advance(dtSim) {
        let left = dtSim;
        while (left > 1e-9) {
          // steps end exactly on a threshold crossing, so the measured times equal the formulas
          const hMax = Math.min(0.002, left);
          const [tc, target] = toCross();
          const hit = tc > 1e-12 && tc <= hMax;
          const h = hit ? tc : hMax;
          const q0 = q;
          step(h);
          if (hit && q === q0) vc = target;
          left -= h;
        }
      }
      function prerun() {
        powerOn();
        advance(mode === 'astable' ? 1.75 : 1.0);
      }

      /* ---------- electrical values for the meter */
      function elec() {
        const vo = q ? VOH() : VOL;
        const iOut = q ? Math.max(0, (vo - VLED) / RL) : 0;
        const vAn = iOut > 0 ? VLED : vo;
        let v7, iA, iB, iC, i7;
        if (mode === 'astable') {
          if (q) {
            iA = (vcc - vc) / (RA + RB);
            iB = iA;
            v7 = vc + iB * RB;
            i7 = 0;
          } else {
            v7 = 0;
            iA = vcc / RA;
            iB = (0 - vc) / RB;
            i7 = iA - iB;
          }
          iC = iB;
        } else {
          v7 = vc;
          iA = (vcc - vc) / RM;
          iC = q ? iA : -vc / RDIS;
          i7 = q ? 0 : iA - iC;
          iB = 0;
        }
        const iT = trigLow() ? vcc / RT : 0;
        const iRs = resetHeld ? vcc / RR : 0;
        const Iq = iq(vcc, false);
        return { vo, iOut, vAn, v7, iA, iB, iC, i7, iT, iRs, Iq, total: iA + Iq + iOut + iT + iRs };
      }

      /* ---------- layout */
      function layout() {
        const W = c.W, Hh = c.H;
        if (W >= 760) {
          const sw = Math.round(W * 0.57);
          return {
            sch: { x: 4, y: 4, w: sw - 8, h: Hh - 8 },
            scope: { x: sw + 4, y: 8, w: W - sw - 10, h: Math.round((Hh - 16) * 0.62) },
            stat: { x: sw + 4, y: 8 + Math.round((Hh - 16) * 0.62) + 8, w: W - sw - 10, h: Hh - 24 - Math.round((Hh - 16) * 0.62) },
          };
        }
        const sh = Math.round(480 * Math.min(1, (W - 8) / 520));
        return {
          sch: { x: 4, y: 4, w: W - 8, h: sh },
          scope: { x: 6, y: sh + 10, w: W - 12, h: 230 },
          stat: { x: 6, y: sh + 248, w: W - 12, h: Hh - sh - 254 },
        };
      }

      /* ---------- the schematic (design box 500 × 480) */
      function drawSchematic(T, b) {
        const s = Math.min(b.w / 520, b.h / 480, 1.25);
        g.save();
        g.translate(b.x + (b.w - 520 * s) / 2, b.y + (b.h - 480 * s) / 2);
        g.scale(s, s);
        const e = elec();
        const X0 = 150, Y0 = 86;
        const P = (x, y) => [X0 + x, Y0 + y];
        const wc = T.wire;
        const ink = T.ink;
        const vth = (2 * vcc) / 3, vtl = vcc / 3;
        const Rc = vc > vth;
        const Sc = vtrig() < vtl;
        // chip body
        g.save();
        D.roundRect(g, X0, Y0, 270, 360, 10);
        g.fillStyle = K.alpha(T.panel, 0.94);
        g.fill();
        g.strokeStyle = ink;
        g.lineWidth = 2.4;
        g.stroke();
        g.restore();
        D.label(g, '555', X0 + 236, Y0 + 336, { align: 'center', size: 22, bold: true, color: K.alpha(T.ink, 0.55) });
        // divider
        const xd = X0 + 40;
        K.line(g, [P(40, 0), P(40, 30)], T.analog, 1.8);
        K.zig(g, xd, Y0 + 30, xd, Y0 + 146, T.analog, 34);
        K.zig(g, xd, Y0 + 146, xd, Y0 + 234, T.analog, 34);
        K.zig(g, xd, Y0 + 234, xd, Y0 + 322, T.analog, 34);
        pgnd(g, xd, Y0 + 322, ink);
        ['5 kΩ', '5 kΩ', '5 kΩ'].forEach((tx, k) => D.label(g, tx, xd + 9, Y0 + [88, 190, 278][k], { size: 9.5, color: T.muted }));
        D.dot(g, xd, Y0 + 146, 2.6, T.analog);
        D.dot(g, xd, Y0 + 234, 2.6, T.analog);
        // comparators
        const c1 = K.comp(g, X0 + 76, Y0 + 110, 50, 50);
        const c2 = K.comp(g, X0 + 76, Y0 + 220, 50, 50);
        D.label(g, 'threshold', X0 + 101, Y0 + 103, { align: 'center', size: 9.5, bold: true, color: T.muted });
        D.label(g, 'trigger', X0 + 101, Y0 + 213, { align: 'center', size: 9.5, bold: true, color: T.muted });
        // THRES (pin 6) → comparator 1 +, hopping over the divider
        hopH(g, Y0 + 124, X0, c1.p[0], [xd], T.trace2, 1.8);
        K.line(g, [[xd, Y0 + 146], c1.m], T.analog, 1.6);
        K.tag(g, '⅔V_{CC}', X0 + 58, Y0 + 155, { size: 9, align: 'center', color: T.analog });
        // CONT (pin 5) to the ⅔ node
        K.line(g, [P(0, 170), P(33, 170), P(33, 146), P(40, 146)], T.analog, 1.6);
        // ⅓ node → comparator 2 +; TRIG (pin 2) → comparator 2 −
        K.line(g, [[xd, Y0 + 234], c2.p], T.analog, 1.6);
        K.tag(g, '⅓V_{CC}', X0 + 58, Y0 + 243, { size: 9, align: 'center', color: T.analog });
        hopH(g, Y0 + 256, X0, c2.m[0], [xd], mode === 'mono' ? T.trace3 : T.trace2, 1.8);
        // comparator outputs → flip-flop
        K.line(g, [c1.out, P(156, 135)], K.lvl(Rc ? 1 : 0), 2.2);
        K.line(g, [c2.out, P(156, 245)], K.lvl(Sc ? 1 : 0), 2.2);
        K.tag(g, 'R = ' + (Rc ? 1 : 0), X0 + 141, Y0 + 126, { size: 9.5, bold: true, align: 'center', color: Rc ? T.high : T.muted });
        K.tag(g, 'S = ' + (Sc ? 1 : 0), X0 + 141, Y0 + 236, { size: 9.5, bold: true, align: 'center', color: Sc ? T.high : T.muted });
        // flip-flop
        const qb = q ? 0 : 1;
        g.save();
        D.roundRect(g, X0 + 156, Y0 + 112, 60, 168, 6);
        g.fillStyle = K.alpha(T.digital, T.dark ? 0.16 : 0.1);
        g.fill();
        g.strokeStyle = T.digital;
        g.lineWidth = 1.8;
        g.stroke();
        g.restore();
        D.label(g, 'R', X0 + 162, Y0 + 135, { size: 11, bold: true, color: ink });
        D.label(g, 'S', X0 + 162, Y0 + 245, { size: 11, bold: true, color: ink });
        K.lbl(g, '~Q', X0 + 210, Y0 + 200, { size: 11, bold: true, color: ink, align: 'right' });
        D.label(g, 'SR', X0 + 186, Y0 + 166, { align: 'center', size: 10.5, bold: true, color: T.digital });
        D.label(g, 'flip-flop', X0 + 186, Y0 + 179, { align: 'center', size: 9.5, bold: true, color: T.digital });
        D.label(g, 'reset', X0 + 186, Y0 + 124, { align: 'center', size: 8.5, color: T.muted });
        // RESET (pin 4) → flip-flop
        K.line(g, [P(186, 0), P(186, 112)], K.lvl(resetHeld ? 0 : 1), 1.8);
        // Q̅ → output stage and discharge transistor
        const qc = K.lvl(qb);
        K.line(g, [P(216, 200), P(234, 200)], qc, 2.2);
        K.line(g, [P(226, 200), P(226, 40)], qc, 2.2);
        hopH(g, Y0 + 40, X0 + 134, X0 + 226, [X0 + 186], qc, 2.2);
        D.dot(g, X0 + 226, Y0 + 200, 2.8, qc);
        // discharge transistor
        const tr = npnR(g, X0 + 112, Y0 + 40, ink, qb === 1, T);
        hopH(g, Y0 + 22, X0, tr.c[0], [xd], T.trace4, 1.8);
        K.line(g, [tr.e, [tr.e[0], Y0 + 66]], ink, 1.6);
        pgnd(g, tr.e[0], Y0 + 66, ink);
        D.label(g, 'discharge', X0 + 122, Y0 + 66, { size: 9.5, bold: true, color: qb ? T.warn : T.muted });
        D.label(g, qb ? 'ON' : 'off', X0 + 122, Y0 + 79, { size: 9.5, bold: true, color: qb ? T.warn : T.muted });
        // output stage (inverter)
        g.save();
        g.beginPath();
        g.moveTo(X0 + 234, Y0 + 189);
        g.lineTo(X0 + 252, Y0 + 200);
        g.lineTo(X0 + 234, Y0 + 211);
        g.closePath();
        g.fillStyle = T.panel;
        g.fill();
        g.strokeStyle = ink;
        g.lineWidth = 1.8;
        g.stroke();
        g.beginPath();
        g.arc(X0 + 256, Y0 + 200, 4, 0, 2 * Math.PI);
        g.stroke();
        g.restore();
        K.line(g, [P(260, 200), P(270, 200)], K.lvl(q ? 1 : 0), 2.2);
        D.label(g, 'output', X0 + 243, Y0 + 178, { align: 'center', size: 9.5, bold: true, color: T.muted });
        // GND pin stub
        K.line(g, [P(130, 344), P(130, 360)], ink, 1.6);
        // pin names inside the chip
        const pn = (txt, x, y, al) => D.label(g, txt, X0 + x, Y0 + y, { size: 9, bold: true, color: T.muted, align: al || 'left' });
        pn('7 DIS', 3, 13);
        pn('6 THR', 3, 115);
        pn('5 CV', 3, 179);
        pn('2 TRIG', 3, 247);
        pn('8 V_{CC}', 46, 9);
        pn('4 RST', 192, 9);
        pn('3 OUT', 267, 189, 'right');
        pn('1 GND', 138, 352);

        /* ----- external circuit (drawn with the kit, so the multimeter can read it) */
        const rail = 22;
        const xs = 16; // supply
        const pin = { 7: P(0, 22), 6: P(0, 124), 5: P(0, 170), 2: P(0, 256), 8: P(40, 0), 4: P(186, 0), 3: P(270, 200), 1: P(130, 360) };
        const xr = 100;
        const vo = e.vo;
        // rail and supply
        D.wire(g, [[xs, rail], [pin[4][0], rail]], { color: wc, v: vcc });
        D.wire(g, [[xs, rail], [xs, 150]], { color: wc, v: vcc });
        D.battery(g, xs, 150, xs, 192, { volts: vcc, i: -e.total });
        D.wire(g, [[xs, 192], [xs, 204]], { color: wc, v: 0 });
        D.ground(g, xs, 212);
        D.label(g, vcc + ' V', xs + (D.realParts(g) ? 24 : 13), 184, { size: 11, bold: true, color: T.pos }); // clear of the battery picture
        // pin 8
        D.wire(g, [[pin[8][0], rail], pin[8]], { color: wc, v: vcc });
        D.dot(g, pin[8][0], rail, 3);
        // pin 4: pull-up and reset button
        const y4 = 62;
        D.resistor(g, pin[4][0], rail, pin[4][0], y4, { len: 26, ohms: RR, v: e.iRs * RR, i: e.iRs, color: T.analog });
        D.wire(g, [[pin[4][0], y4], pin[4]], { color: wc, v: resetHeld ? 0 : vcc });
        D.switch(g, pin[4][0], y4, pin[4][0] + 56, y4, { closed: resetHeld, len: 34, v: resetHeld ? 0 : vcc, i: e.iRs, toggle: () => tRes.flip() });
        D.wire(g, [[pin[4][0] + 56, y4], [pin[4][0] + 56, y4 + 2]], { color: wc, v: 0 });
        D.ground(g, pin[4][0] + 56, y4 + 10);
        D.dot(g, pin[4][0], y4, 3);
        D.label(g, '10 kΩ', pin[4][0] - 8, 42, { align: 'right', size: 10, color: T.muted });
        D.label(g, 'RESET', pin[4][0] + 28, y4 - 15, { align: 'center', size: 10, bold: true, color: resetHeld ? T.bad : T.muted });
        // timing network
        if (mode === 'astable') {
          D.resistor(g, xr, rail, xr, pin[7][1], { len: 40, ohms: RA, v: vcc - e.v7, i: e.iA, color: T.analog });
          D.resistor(g, xr, pin[7][1], xr, pin[6][1], { len: 40, ohms: RB, v: e.v7 - vc, i: e.iB, color: T.analog });
          D.wire(g, [[xr, pin[7][1]], pin[7]], { color: wc, v: e.v7 });
          D.wire(g, [[xr, pin[6][1]], pin[6]], { color: wc, v: vc });
          D.wire(g, [[xr, pin[6][1]], [xr, pin[2][1]], pin[2]], { color: wc, v: vc });
          D.capacitor(g, xr, pin[2][1], xr, 404, { gap: 8, plate: 13, v: vc, i: e.iC, charge: K.clamp(vc / vcc, 0, 1), color: T.good });
          D.ground(g, xr, 412);
          [rail, pin[7][1], pin[6][1], pin[2][1]].forEach((y) => D.dot(g, xr, y, 3));
          D.label(g, 'R_A', xr + 13, 58, { size: 11.5, bold: true, color: T.analog });
          D.label(g, '10 kΩ', xr + 13, 72, { size: 10, color: T.muted });
          D.label(g, 'R_B', xr + 13, 152, { size: 11.5, bold: true, color: T.analog });
          D.label(g, '47 kΩ', xr + 13, 166, { size: 10, color: T.muted });
          D.label(g, 'C', xr + 19, 366, { size: 11.5, bold: true, color: T.good });
          D.label(g, '10 µF', xr + 19, 380, { size: 10, color: T.muted });
          D.label(g, 'V_C = ' + K.num(vc, 3) + ' V', xr - 19, 386, { align: 'right', size: 10.5, bold: true, mono: true, color: K.pen(T.trace2) });
          if (!q) D.flow(g, [[xr, pin[6][1] - 2], [xr, pin[7][1]], pin[7]], tau * 30, { spacing: 16, r: 2.4, kind: 'conventional', color: K.alpha(T.warn, 0.85) });
          else D.flow(g, [[xr, rail], [xr, pin[6][1]]], tau * 30, { spacing: 16, r: 2.4, kind: 'conventional', color: K.alpha(T.analog, 0.8) });
        } else {
          const yC = pin[6][1];
          D.resistor(g, xr, rail, xr, pin[7][1], { len: 40, ohms: RM, v: vcc - vc, i: e.iA, color: T.analog });
          D.wire(g, [[xr, pin[7][1]], pin[7]], { color: wc, v: vc });
          D.wire(g, [[xr, pin[7][1]], [xr, yC], pin[6]], { color: wc, v: vc });
          D.capacitor(g, xr, yC, xr, 270, { gap: 8, plate: 13, v: vc, i: e.iC, charge: K.clamp(vc / vcc, 0, 1), color: T.good });
          D.ground(g, xr, 278);
          [rail, pin[7][1], yC].forEach((y) => D.dot(g, xr, y, 3));
          D.label(g, 'R', xr + 13, 58, { size: 11.5, bold: true, color: T.analog });
          D.label(g, '47 kΩ', xr + 13, 72, { size: 10, color: T.muted });
          D.label(g, 'C', xr - 19, 232, { align: 'right', size: 11.5, bold: true, color: T.good });
          D.label(g, '10 µF', xr - 19, 246, { align: 'right', size: 10, color: T.muted });
          D.label(g, 'V_C', xr - 19, 262, { align: 'right', size: 10.5, bold: true, mono: true, color: K.pen(T.trace2) });
          D.label(g, K.num(vc, 3) + ' V', xr - 19, 276, { align: 'right', size: 10.5, bold: true, mono: true, color: K.pen(T.trace2) });
          // trigger: pull-up and push-button
          const xt = 50;
          const vt = vtrig();
          D.resistor(g, xt, rail, xt, 140, { len: 40, ohms: RT, v: vcc - vt, i: e.iT, color: T.analog });
          D.wire(g, [[xt, 140], [xt, pin[2][1]], pin[2]], { color: wc, v: vt });
          D.switch(g, xt, pin[2][1], xt, 396, { closed: trigLow(), len: 34, v: vt, i: e.iT, toggle: () => fire() });   // a push: it springs back
          D.ground(g, xt, 404);
          D.dot(g, xt, rail, 3);
          D.dot(g, xt, pin[2][1], 3);
          D.label(g, '10 kΩ', xt + 12, 81, { size: 10, color: T.muted });
          D.label(g, 'TRIGGER', xt - 10, 370, { align: 'right', size: 10, bold: true, color: trigLow() ? K.pen(T.trace3) : T.muted });
          if (q) D.flow(g, [[xr, rail], [xr, yC]], tau * 30, { spacing: 16, r: 2.4, kind: 'conventional', color: K.alpha(T.analog, 0.8) });
        }
        // pin 5 bypass capacitor
        const x5 = 124;
        D.wire(g, [pin[5], [x5, pin[5][1]]], { color: wc, v: (2 * vcc) / 3 });
        D.capacitor(g, x5, pin[5][1], x5, pin[5][1] + 38, { gap: 6, plate: 10, v: (2 * vcc) / 3, i: 0, color: T.good });
        D.ground(g, x5, pin[5][1] + 46);
        D.label(g, '10 nF', x5, pin[5][1] + 70, { align: 'center', size: 9.5, color: T.muted });
        // pin 1
        D.wire(g, [pin[1], [pin[1][0], pin[1][1] + 8]], { color: wc, v: 0 });
        D.ground(g, pin[1][0], pin[1][1] + 16);
        // output: resistor and LED
        const xo = 466;
        D.wire(g, [pin[3], [xo, pin[3][1]]], { color: wc, v: vo });
        D.resistor(g, xo, pin[3][1], xo, 350, { len: 36, ohms: RL, v: vo - e.vAn, i: e.iOut, color: T.analog });
        D.diode(g, xo, 350, xo, 402, { led: true, on: e.iOut > 0, v: e.vAn, i: e.iOut, len: 28 });
        D.ground(g, xo, 410);
        D.label(g, '680 Ω', xo + 13, 318, { size: 10, color: T.muted });
        if (e.iOut > 0) D.led(g, xo + 20, 376, 5, true, T.bad);
        D.label(g, q ? 'HIGH' : 'LOW', xo + 8, pin[3][1] - 26, { align: 'center', size: 10.5, bold: true, mono: true, color: q ? T.high : T.muted });
        D.label(g, K.num(vo, 3) + ' V', xo + 8, pin[3][1] - 12, { align: 'center', size: 10.5, bold: true, mono: true, color: q ? T.high : T.muted });
        // the chip's leads, for the multimeter
        D.meterPin(g, pin[8][0], pin[8][1], { i: -(e.Iq + e.iOut), v: vcc });
        D.meterPin(g, pin[4][0], pin[4][1], { i: 0 });
        D.meterPin(g, pin[7][0], pin[7][1], { i: -e.i7 });
        D.meterPin(g, pin[6][0], pin[6][1], { i: 0 });
        D.meterPin(g, pin[5][0], pin[5][1], { i: 0 });
        D.meterPin(g, pin[2][0], pin[2][1], { i: 0 });
        D.meterPin(g, pin[3][0], pin[3][1], { i: e.iOut });
        D.meterPin(g, pin[1][0], pin[1][1], { i: e.Iq + e.i7 });
        g.restore();
      }

      /* ---------- scope */
      function drawScope(T, r) {
        const t0 = Math.max(0, t - SPAN);
        const divH = r.h / 8;
        const bands = mode === 'astable'
          ? { vc: [-0.3, vcc / 3.8], out: [-3.8, vcc / 3.0] }
          : { vc: [0.9, vcc / 2.9], tr: [-1.5, vcc / 1.6], out: [-3.8, vcc / 1.6] };
        const pts = (k) => H.pts.filter((p) => p[0] >= t0 - 0.01).map((p) => [p[0], p[k]]);
        const traces = [
          { points: pts(1), color: T.trace2, vPerDiv: bands.vc[1], offsetDiv: bands.vc[0] },
          { points: pts(2), color: T.trace1, vPerDiv: bands.out[1], offsetDiv: bands.out[0] },
        ];
        if (bands.tr) traces.push({ points: pts(3), color: T.trace3, vPerDiv: bands.tr[1], offsetDiv: bands.tr[0] });
        D.scope(g, r, { divX: 10, divY: 8, tSpan: SPAN, t0, traces });
        const Y = (band, v) => r.y + r.h / 2 - (band[0] + v / band[1]) * divH;
        [[(2 * vcc) / 3, '⅔V_{CC}'], [vcc / 3, '⅓V_{CC}']].forEach(([v, l]) => {
          K.dashed(g, r.x, Y(bands.vc, v), r.x + r.w, Y(bands.vc, v), K.alpha(T.warn, 0.9), [6, 4], 1.2);
          D.label(g, l + ' = ' + K.num(v, 3) + ' V', r.x + r.w - 6, Y(bands.vc, v) - 8, { align: 'right', size: 9.5, bold: true, color: T.warn, bg: K.alpha(T.scopeBg, 0.75), pad: 2 });
        });
        const tl = (txt, band, col) => D.label(g, txt, r.x + 6, Y(band, 0) - 9, { size: 10, bold: true, color: col, bg: K.alpha(T.scopeBg, 0.75), pad: 2 });
        tl('V_C', bands.vc, T.trace2);
        tl('OUT (pin 3)', bands.out, T.trace1);
        if (bands.tr) tl('TRIG (pin 2)', bands.tr, T.trace3);
        D.label(g, K.num(SPAN / 10, 2) + ' s/div · shown at ⅕ speed', r.x + r.w - 6, r.y + 11, { align: 'right', size: 9.5, mono: true, color: T.scopeText, bg: K.alpha(T.scopeBg, 0.8), pad: 2 });
      }

      /* ---------- status table */
      function drawStatus(T, r) {
        if (r.h < 60) return;
        K.panel(g, r.x, r.y, r.w, r.h, { r: 8 });
        const vth = (2 * vcc) / 3, vtl = vcc / 3;
        const Rc = vc > vth, Sc = vtrig() < vtl;
        const rows = [
          ['Threshold comparator', 'V_C > ⅔V_{CC} ?', Rc ? 'yes → R = 1' : 'no → R = 0', Rc],
          ['Trigger comparator', (mode === 'astable' ? 'V_C' : 'TRIG') + ' < ⅓V_{CC} ?', Sc ? 'yes → S = 1' : 'no → S = 0', Sc],
          ['Flip-flop', resetHeld ? 'forced reset' : 'remembers', q ? 'set (Q̅ = 0)' : 'reset (Q̅ = 1)', q],
          ['Discharge transistor', 'driven by Q̅', q ? 'off' : 'ON: pin 7 to 0 V', !q],
          ['Output (pin 3)', 'inverts Q̅', q ? 'HIGH' : 'LOW', q],
        ];
        const rh = Math.min(24, (r.h - 10) / rows.length);
        const narrow = r.w < 380;
        rows.forEach((row, i) => {
          const y = r.y + 6 + rh * (i + 0.5);
          D.label(g, row[0], r.x + 10, y, { size: 10.5, bold: true, color: T.ink });
          if (!narrow) D.label(g, row[1], r.x + r.w * 0.47, y, { size: 10, color: T.muted });
          D.label(g, row[2], r.x + r.w - 10, y, { align: 'right', size: 10.5, bold: true, mono: true, color: row[3] ? T.high : T.muted });
        });
      }

      function narrate() {
        const vth = (2 * vcc) / 3;
        let s;
        if (resetHeld) s = '**RESET (pin 4) is held low.** It overrides both comparators: the flip-flop stays reset, the output is low and the discharge transistor holds pin 7 at 0 V. Release it and the timer carries on.';
        else if (mode === 'astable') {
          if (q && cycles === 0) s = '**Switch-on.** C starts empty, below ⅓$V_{CC}$, so the trigger comparator sets the flip-flop at once. The first high time is longer than the rest because C has to charge all the way from 0 V instead of from ⅓$V_{CC}$.';
          else if (q) s = '**Output high, discharge transistor off.** C charges through $R_A + R_B$ toward $V_{CC}$. When $V_C$ passes ⅔$V_{CC}$ = ' + K.num(vth, 3) + ' V the threshold comparator resets the flip-flop. $t_H = 0.693(R_A + R_B)C$ ≈ 0.395 s.';
          else s = '**Output low, discharge transistor on.** Pin 7 is pulled to ground, so C discharges through $R_B$ alone (and $R_A$ just passes current from $V_{CC}$ into pin 7). At ⅓$V_{CC}$ the trigger comparator sets the flip-flop again. $t_L = 0.693R_BC$ ≈ 0.326 s.';
        } else if (q && trigLow()) s = '**Triggered.** The trigger pulse has taken pin 2 below ⅓$V_{CC}$: the flip-flop is set, the output goes high and the discharge transistor lets go of C.';
        else if (q) s = '**Timing.** C charges through R; the pulse ends when $V_C$ reaches ⅔$V_{CC}$, after $t = RC\\ln 3 \\approx 1.1RC$ = 0.52 s. A trigger now changes nothing: the flip-flop is already set (the 555 is not retriggerable).';
        else s = '**Waiting.** The flip-flop is reset, so the discharge transistor holds C at 0 V and the output is low. A trigger pulse that takes pin 2 below ⅓$V_{CC}$ starts a timing cycle.' + (pulses ? ' Last pulse: ' + K.num(lastWidth, 3) + ' s.' : '');
        say(s);
      }

      let tau = 0;
      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        drawSchematic(T, L.sch);
        drawScope(T, L.scope);
        drawStatus(T, L.stat);
        narrate();
        roOut.set(q ? 'HIGH' : 'LOW');
        roVc.set(K.num(vc, 3) + ' V');
        if (mode === 'astable') {
          roT.label('Measured $t_H$ / $t_L$');
          roT.set(isFinite(lastHigh) && isFinite(lastLow) ? K.num(lastHigh, 3) + ' s / ' + K.num(lastLow, 3) + ' s' : '—');
          roF.label('Formula $f$');
          roF.set(K.fhz(1 / (K.LN2 * (RA + 2 * RB) * CT)));
        } else {
          roT.label('Last pulse width');
          roT.set(isFinite(lastWidth) ? K.num(lastWidth, 3) + ' s' : '—');
          roF.label('Formula $1.1RC$');
          roF.set(K.num(K.mono555(RM, CT), 3) + ' s');
        }
      }
      let emitKey = '';
      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          advance(Math.min(0.1, dt) * RATE);
          tau += dt;
          const k = (q ? 1 : 0) + ':' + pulses + ':' + cycles;
          if (k !== emitKey) {
            emitKey = k;
            ctx.emit(state());
          }
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { powerOn(); ctx.emit(state()); } });
      const segM = ctx.segmented({ label: 'Circuit', options: [['astable', 'Astable'], ['mono', 'Monostable']], value: mode, onChange: (v) => { mode = v; prerun(); sync(); changed(); } });
      const segV = ctx.segmented({ label: '$V_{CC}$', options: [[5, '5 V'], [9, '9 V'], [15, '15 V']], value: vcc, onChange: (v) => { vcc = Number(v); prerun(); changed(); } });
      const bTrig = ctx.button('Trigger', () => { fire(); });
      const tAuto = ctx.toggle({ label: 'Auto-trigger', value: auto, onChange: (v) => { auto = v; if (auto) nextAuto = t + 0.2; changed(); } });
      const tRes = ctx.toggle({ label: 'Hold RESET low', value: resetHeld, onChange: (v) => { resetHeld = v; changed(); } });
      const roOut = ctx.readout('Output', { color: 'var(--c-high)' });
      const roVc = ctx.readout('$V_C$', { color: 'var(--c-trace2)' });
      const roT = ctx.readout('Measured');
      const roF = ctx.readout('Formula');
      function fire() {
        if (mode !== 'mono') return;
        trigUntil = t + TRIGW;
        if (!loop.running) loop.play();
        changed();
      }
      function sync() {
        bTrig.style.display = mode === 'mono' ? '' : 'none';
        tAuto.style.display = mode === 'mono' ? '' : 'none';
      }
      function changed() {
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        return {
          mode, vcc, reset: resetHeld, auto, out: q ? 1 : 0, vc, vth: (2 * vcc) / 3, vtl: vcc / 3, discharge: !q,
          tH: K.LN2 * (RA + RB) * CT, tL: K.LN2 * RB * CT, f: 1 / (K.LN2 * (RA + 2 * RB) * CT), tw: K.mono555(RM, CT),
          pulses, cycles, lastWidth, lastHigh, lastLow, t,
        };
      }
      prerun();
      sync();
      ctx.emit(state());
      return {
        state,
        set(p) {
          let re = false;
          if (p.mode && p.mode !== mode) { mode = p.mode === 'mono' ? 'mono' : 'astable'; segM.set(mode); re = true; }
          if (p.vcc != null && Number(p.vcc) !== vcc) { vcc = Number(p.vcc); segV.set(vcc); re = true; }
          if (p.auto != null) { auto = !!p.auto; tAuto.input.checked = auto; }
          if (p.reset != null) { resetHeld = !!p.reset; tRes.input.checked = resetHeld; }
          if (re) prerun();
          sync();
          if (p.trigger) fire();
          changed();
        },
        destroy() {},
      };
    },
  });

  /* ======================================================================= timer555-bench */
  EL.sim('timer555-bench', {
    title: '555 astable on the bench',
    kind: 'bench',
    category: 'digital',
    subcategory: 'sequential',
    description: 'Build a 555 astable: choose the two timing resistors and the capacitor, add a diode to break the 50 % barrier, change the supply and drive the CONTROL pin. A scope shows the capacitor and the output; a counter measures the frequency, period and duty cycle.',
    howto:
      '* Pick $R_A$, $R_B$ and C from standard values. The capacitor swings between ⅓ and ⅔ of the supply; $t_H = 0.693(R_A + R_B)C$, $t_L = 0.693R_BC$.\n' +
      '* The duty cycle is always above 50 % because C charges through both resistors but discharges through $R_B$ only. Switch on the **diode across $R_B$** to charge through $R_A$ alone: then $R_A < R_B$ gives less than 50 %.\n' +
      '* Change $V_{CC}$: the thresholds move with the supply, so the frequency hardly changes — until the diode’s 0.65 V drop starts to matter.\n' +
      '* **Drive CONTROL (pin 5)** with your own voltage: the thresholds become $V_{CV}$ and $V_{CV}/2$, so the frequency and the high time change — the 555 becomes a voltage-controlled oscillator.\n' +
      '* The readouts are what a frequency counter would measure on pin 3, including the chip’s small switching delays. The LED and the meter values move in slow motion when the frequency is high.',
    defaults: { RA: 4700, RB: 10000, C: 10e-9, diode: false, vcc: 9, cvOn: false, cv: 5, chip: 'ne555' },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w >= 740 ? 390 : Math.round(352 * Math.min(1.2, (w - 8) / 360)) + 260) });
      const g = c.g;
      const RS = K.eseries(1000, 1e6, 'E12');
      const CS = K.eseries(1e-9, 100e-6, 'E6');
      const RLo = 1000;
      const VD = 0.65;
      let RA = Number(params.RA) || 4700;
      let RB = Number(params.RB) || 10000;
      let C = Number(params.C) || 10e-9;
      let diode = !!params.diode;
      let vcc = K.clamp(Number(params.vcc) || 9, 3, 15);
      let cvOn = !!params.cvOn;
      let cv = Number(params.cv) || 5;
      let chip = params.chip === 'tlc555' ? 'tlc555' : 'ne555';
      let res = null;
      let tau = 0;
      const say = K.narrator(ctx);
      const cmos = () => chip === 'tlc555';

      function calc() {
        const cvv = cvOn ? K.clamp(cv, 0.5, vcc - 0.1) : null;
        const td = cmos() ? 0.05e-6 : 0.1e-6;
        const a = K.astable({ RA, RB, C, vcc, cv: cvv, diode, vd: VD, td });
        const ideal = K.astableIdeal(RA, RB, C, diode);
        res = Object.assign(a, { ideal, cvv });
      }
      /** Output and capacitor voltage at time tt (s) into the steady cycle, starting at a rising edge. */
      function wave(tt) {
        const r = res;
        if (!r.ok) return [voh(vcc, cmos()), Math.min(r.top, vcc)];
        const ph = ((tt % r.T) + r.T) % r.T;
        if (ph < r.tH) return [voh(vcc, cmos()), r.top - (r.top - r.vLo) * Math.exp(-ph / (r.Rch * C))];
        return [VOL, r.vUp * Math.exp(-(ph - r.tH) / (RB * C))];
      }

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 740) {
          const lw = Math.round(K.clamp(W * 0.45, 340, 470));
          return { sch: { x: 4, y: 4, w: lw - 8, h: H - 8 }, scope: { x: lw + 4, y: 8, w: W - lw - 10, h: H - 76 }, lcd: { x: lw + 4, y: H - 62, w: W - lw - 10, h: 54 } };
        }
        const sh = Math.round(352 * Math.min(1.2, (W - 8) / 360));
        return { sch: { x: 4, y: 4, w: W - 8, h: sh }, scope: { x: 6, y: sh + 8, w: W - 12, h: 196 }, lcd: { x: 6, y: sh + 210, w: W - 12, h: 46 } };
      }

      function drawCircuit(T, b, now) {
        const s = Math.min(b.w / 360, b.h / 352, 1.3);
        g.save();
        g.translate(b.x + (b.w - 360 * s) / 2, b.y + (b.h - 352 * s) / 2);
        g.scale(s, s);
        const wc = T.wire;
        const [vo, vc] = now;
        const high = vo > 1;
        // electrical values at this instant
        let v7, iA, iB, iD = 0, i7;
        if (high) {
          if (diode) {
            iA = Math.max(0, (vcc - VD - vc) / RA);
            v7 = vc + VD;
            iB = VD / RB; // R_B carries a little of the charging current, in parallel with the diode
            iD = iA - iB;
            if (iD < 0) { iD = 0; iA = (vcc - vc) / (RA + RB); iB = iA; v7 = vc + iA * RB; }
          } else {
            iA = (vcc - vc) / (RA + RB);
            iB = iA;
            v7 = vc + iA * RB;
          }
          i7 = 0;
        } else {
          v7 = 0;
          iA = vcc / RA;
          iB = -vc / RB;
          i7 = iA - iB;
        }
        const iC = iB + iD;
        const iOut = high ? Math.max(0, (vo - VLED) / RLo) : 0;
        const vAn = iOut > 0 ? VLED : vo;
        const Iq = iq(vcc, cmos());
        const v5 = res.cvv != null ? res.cvv : (2 * vcc) / 3;
        const i5 = res.cvv != null ? (v5 - (2 * vcc) / 3) / (10000 / 3) : 0; // into the internal divider: seen from pin 5 it is ⅔ V_CC behind 5 kΩ ‖ 10 kΩ = 3.33 kΩ
        const total = iA + Iq + iOut;
        const rail = 24, xs = 24, xr = 110;
        const pin = { 8: [184, 112], 4: [240, 112], 7: [160, 140], 6: [160, 204], 2: [160, 250], 3: [262, 204], 1: [190, 292], 5: [240, 292] };
        // supply and rail
        D.wire(g, [[xs, rail], [pin[4][0], rail]], { color: wc, v: vcc });
        D.wire(g, [[xs, rail], [xs, 150]], { color: wc, v: vcc });
        D.battery(g, xs, 150, xs, 192, { volts: vcc, i: -total });
        D.wire(g, [[xs, 192], [xs, 200]], { color: wc, v: 0 });
        D.ground(g, xs, 208);
        D.label(g, K.num(vcc, 3) + ' V', xs + (D.realParts(g) ? 25 : 14), 184, { size: 11, bold: true, color: T.pos }); // clear of the battery picture
        D.wire(g, [[pin[8][0], rail], pin[8]], { color: wc, v: vcc });
        D.wire(g, [[pin[4][0], rail], pin[4]], { color: wc, v: vcc });
        D.dot(g, pin[8][0], rail, 3);
        // timing network
        D.resistor(g, xr, rail, xr, pin[7][1], { len: 40, ohms: RA, v: vcc - v7, i: iA, color: T.analog });
        D.wire(g, [[xr, pin[7][1]], pin[7]], { color: wc, v: v7 });
        D.resistor(g, xr, pin[7][1], xr, pin[6][1], { len: 34, ohms: RB, v: v7 - vc, i: iB, color: T.analog });
        D.wire(g, [[xr, pin[6][1]], pin[6]], { color: wc, v: vc });
        D.wire(g, [[xr, pin[6][1]], [xr, pin[2][1]], pin[2]], { color: wc, v: vc });
        D.capacitor(g, xr, pin[2][1], xr, 312, { gap: 8, plate: 13, v: vc, i: iC, charge: K.clamp(vc / vcc, 0, 1), color: T.good });
        D.ground(g, xr, 320);
        [rail, pin[7][1], pin[6][1], pin[2][1]].forEach((y) => D.dot(g, xr, y, 3));
        if (diode) {
          const xd = 138;
          D.diode(g, xd, pin[7][1], xd, pin[6][1], { len: 24, on: iD > 0, v: v7 - vc, i: iD });
          D.dot(g, xd, pin[7][1], 3);
          D.dot(g, xd, pin[6][1], 3);
        }
        D.label(g, 'R_A', xr - 15, 76, { align: 'right', size: 11.5, bold: true, color: T.analog });
        D.label(g, K.eng(RA, 'Ω'), xr - 15, 90, { align: 'right', size: 10, color: T.muted });
        D.label(g, 'R_B', xr - 15, 166, { align: 'right', size: 11.5, bold: true, color: T.analog });
        D.label(g, K.eng(RB, 'Ω'), xr - 15, 180, { align: 'right', size: 10, color: T.muted });
        D.label(g, 'C', xr - 19, 274, { align: 'right', size: 11.5, bold: true, color: T.good });
        D.label(g, K.eng(C, 'F'), xr - 19, 288, { align: 'right', size: 10, color: T.muted });
        // pin 5: bypass capacitor or a control voltage
        if (res.cvv != null) {
          D.wire(g, [pin[5], [pin[5][0], 300]], { color: wc, v: v5 });
          D.battery(g, pin[5][0], 300, pin[5][0], 334, { volts: v5, i: -i5 });
          D.wire(g, [[pin[5][0], 334], [pin[5][0], 338]], { color: wc, v: 0 });
          D.ground(g, pin[5][0], 346);
          D.label(g, 'V_{CV} ' + K.num(v5, 3) + ' V', pin[5][0] + 14, 318, { size: 10.5, bold: true, color: T.pos });
        } else {
          D.capacitor(g, pin[5][0], pin[5][1], pin[5][0], 334, { gap: 6, plate: 10, v: v5, i: 0, color: T.good });
          D.ground(g, pin[5][0], 342);
          D.label(g, '10 nF', pin[5][0] + 14, 316, { size: 10, color: T.muted });
        }
        // pin 1
        D.wire(g, [pin[1], [pin[1][0], 306]], { color: wc, v: 0 });
        D.ground(g, pin[1][0], 314);
        // output with LED
        const xo = 306;
        D.wire(g, [pin[3], [xo, pin[3][1]]], { color: wc, v: vo });
        D.resistor(g, xo, pin[3][1], xo, 262, { len: 32, ohms: RLo, v: vo - vAn, i: iOut, color: T.analog });
        D.diode(g, xo, 262, xo, 314, { led: true, on: iOut > 0, v: vAn, i: iOut, len: 26 });
        D.ground(g, xo, 322);
        D.dot(g, xo, pin[3][1], 3);
        if (iOut > 0) D.led(g, xo + 18, 288, 5, true, T.bad);
        D.label(g, '1 kΩ', xo + 13, 233, { size: 10, color: T.muted });
        D.label(g, 'to scope', xo + 4, pin[3][1] - 12, { align: 'center', size: 9.5, color: T.muted });
        // the chip
        chipBlock(g, 160, 112, 102, 180, '555', cmos() ? 'TLC555 (CMOS)' : 'NE555', {
          DIS: [160, 140, 'l', 7], THR: [160, 204, 'l', 6], TRIG: [160, 250, 'l', 2], OUT: [262, 204, 'r', 3],
          'V_{CC}': [184, 112, 't', 8], RST: [240, 112, 't', 4], GND: [190, 292, 'b', 1], CV: [240, 292, 'b', 5],
        }, T);
        D.meterPin(g, pin[8][0], pin[8][1], { i: -(Iq + iOut), v: vcc });
        D.meterPin(g, pin[4][0], pin[4][1], { i: 0 });
        D.meterPin(g, pin[7][0], pin[7][1], { i: -i7 });
        D.meterPin(g, pin[6][0], pin[6][1], { i: 0 });
        D.meterPin(g, pin[2][0], pin[2][1], { i: 0 });
        D.meterPin(g, pin[5][0], pin[5][1], { i: -i5 });
        D.meterPin(g, pin[3][0], pin[3][1], { i: iOut });
        D.meterPin(g, pin[1][0], pin[1][1], { i: Iq + i7 + i5 });
        g.restore();
      }

      function drawScope(T, r) {
        const R = res;
        const span = R.ok ? K.timeDiv(2.2 * R.T, 10) * 10 : 1e-3;
        const opts = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];
        const vpd = opts.find((v) => v >= Math.max(vcc / 3.6, voh(vcc, cmos()) / 2.8)) || 5;
        const offC = -0.2, offO = -3.1;
        const traces = [
          { fn: (tt) => wave(tt)[1], color: T.trace2, vPerDiv: vpd, offsetDiv: offC, res: 1 },
          { fn: (tt) => wave(tt)[0], color: T.trace1, vPerDiv: vpd, offsetDiv: offO, res: 1 },
        ];
        D.scope(g, r, { divX: 10, divY: 8, tSpan: span, traces });
        const divH = r.h / 8;
        const Y = (off, v) => r.y + r.h / 2 - (off + v / vpd) * divH;
        if (R.ok) {
          [[R.vUp, 'upper'], [R.vLo, 'lower']].forEach(([v, l], i) => {
            K.dashed(g, r.x, Y(offC, v), r.x + r.w, Y(offC, v), K.alpha(T.warn, 0.9), [6, 4], 1.2);
            D.label(g, l + ' threshold ' + K.num(v, 3) + ' V', r.x + r.w - 6, Y(offC, v) + (i ? 9 : -9), { align: 'right', size: 9.5, bold: true, color: T.warn, bg: K.alpha(T.scopeBg, 0.75), pad: 2 });
          });
          // t_H and t_L brackets under the output trace
          const X = (tt) => r.x + (tt / span) * r.w;
          const yb = Y(offO, 0) + 13;
          const br = (a, bq, txt) => {
            if (X(bq) - X(a) < 18) return;
            K.line(g, [[X(a), yb - 4], [X(a), yb + 4]], T.scopeText, 1.2);
            K.line(g, [[X(bq), yb - 4], [X(bq), yb + 4]], T.scopeText, 1.2);
            K.line(g, [[X(a), yb], [X(bq), yb]], T.scopeText, 1.2);
            if (X(bq) - X(a) > 34) D.label(g, txt, (X(a) + X(bq)) / 2, yb, { align: 'center', size: 9.5, bold: true, color: T.scopeText, bg: T.scopeBg, pad: 2 });
          };
          br(0, R.tH, 't_H');
          br(R.tH, R.T, 't_L');
        }
        D.label(g, 'V_C', r.x + 6, Y(offC, 0) - 9, { size: 10, bold: true, color: T.trace2, bg: K.alpha(T.scopeBg, 0.75), pad: 2 });
        D.label(g, 'OUT', r.x + 6, Y(offO, 0) - 9, { size: 10, bold: true, color: T.trace1, bg: K.alpha(T.scopeBg, 0.75), pad: 2 });
        D.label(g, vpd + ' V/div   ' + K.eng(span / 10, 's') + '/div', r.x + r.w - 6, r.y + 11, { align: 'right', size: 9.5, mono: true, color: T.scopeText, bg: K.alpha(T.scopeBg, 0.8), pad: 2 });
      }

      function drawCounter(T, r) {
        const R = res;
        const w3 = r.w / 3;
        D.lcd(g, r.x, r.y, w3 - 4, r.h, R.ok ? K.fhz(R.f) : 'no osc.', { caption: 'f' });
        D.lcd(g, r.x + w3, r.y, w3 - 4, r.h, R.ok ? K.fs(R.T) : '—', { caption: 'T' });
        D.lcd(g, r.x + 2 * w3, r.y, w3 - 4, r.h, R.ok ? K.num(R.duty * 100, 3) + ' %' : '—', { caption: 'duty' });
      }

      function narrate() {
        const R = res;
        const bits = [];
        if (!R.ok) bits.push('**No oscillation:** C can only charge to ' + K.num(R.top, 3) + ' V, which never reaches the upper threshold of ' + K.num(R.vUp, 3) + ' V, so the output stays high. Lower the control voltage' + (diode ? ' or raise the supply.' : '.'));
        else {
          bits.push('$t_H$ = ' + K.fs(R.tH) + ', $t_L$ = ' + K.fs(R.tL) + ': duty cycle ' + K.num(R.duty * 100, 3) + ' %.');
          const dev = R.f / R.ideal.f - 1;
          if (res.cvv == null && Math.abs(dev) > 0.03) {
            if (diode && R.tH > R.ideal.tH * 1.05) bits.push('The 0.693 formula says ' + K.fhz(R.ideal.f) + '; the measured frequency is lower because the diode’s 0.65 V drop slows the charging, an effect that grows as $V_{CC}$ falls.');
            else bits.push('The 0.693 formula says ' + K.fhz(R.ideal.f) + '; at this speed the chip’s own switching delays (about ' + (cmos() ? '0.05' : '0.1') + ' µs per edge) add to every half-cycle.');
          } else if (res.cvv != null) bits.push('With ' + K.num(res.cvv, 3) + ' V on CONTROL the thresholds are ' + K.num(R.vUp, 3) + ' V and ' + K.num(R.vLo, 3) + ' V. Only $t_H$ changes ($t_L$ is always $R_BC\\ln 2$), so this is pulse-width and frequency modulation at once.');
          else if (diode) bits.push('With the diode, C charges through $R_A$ only: $t_H ≈ 0.693R_AC$ and the duty cycle can go below 50 %.');
          else bits.push('Without the diode the duty cycle is always above 50 %: C charges through $R_A + R_B$ but discharges through $R_B$ alone.');
        }
        if (chip === 'ne555' && vcc < 4.5) bits.push('⚠ The NE555 is only specified from 4.5 V: below that, use a CMOS 555 such as the TLC555.');
        if (R.ok && Math.min(R.tH, R.tL) < 1e-6) bits.push('⚠ Half-cycles under 1 µs are pushing the 555 to its limit.');
        if (R.ok && RA < 1000) bits.push('⚠ Keep $R_A$ ≥ 1 kΩ so the discharge transistor is not overloaded.');
        say(bits.join(' '));
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        let ph = 0.25;
        if (res.ok) {
          const realF = res.f <= 4 ? res.f : 0.5; // slow motion above 4 Hz
          ph = ((tau * realF) % 1) * res.T;
        }
        const now = wave(ph);
        drawCircuit(T, L.sch, now);
        drawScope(T, L.scope);
        drawCounter(T, L.lcd);
        if (res.ok && res.f > 4) {
          const s = Math.min(L.sch.w / 360, L.sch.h / 352, 1.3);
          K.tag(g, 'LED and meter in slow motion', L.sch.x + 6 * s, L.sch.y + L.sch.h - 10, { size: 9.5, color: T.muted });
        }
        narrate();
        roF.set(res.ok ? K.fhz(res.f) : '—');
        roTH.set(res.ok ? K.fs(res.tH) : '—');
        roTL.set(res.ok ? K.fs(res.tL) : '—');
        roD.set(res.ok ? K.num(res.duty * 100, 3) + ' %' : '—');
        roI.set(K.fhz(res.ideal.f));
        roQ.set(K.eng(iq(vcc, cmos()), 'A'));
      }
      const loop = ctx.loop((dt) => {
        if (dt > 0) tau += dt;
        draw();
      });
      const sRA = ctx.slider({ label: '$R_A$', min: 0, max: RS.length - 1, step: 1, value: K.nearestIndex(RS, RA), fmt: (k) => K.eng(RS[k], 'Ω'), onInput: (k) => { RA = RS[k]; changed(); } });
      const sRB = ctx.slider({ label: '$R_B$', min: 0, max: RS.length - 1, step: 1, value: K.nearestIndex(RS, RB), fmt: (k) => K.eng(RS[k], 'Ω'), onInput: (k) => { RB = RS[k]; changed(); } });
      const sC = ctx.slider({ label: 'C', min: 0, max: CS.length - 1, step: 1, value: K.nearestIndex(CS, C), fmt: (k) => K.eng(CS[k], 'F'), onInput: (k) => { C = CS[k]; changed(); } });
      const tD = ctx.toggle({ label: 'Diode across $R_B$', value: diode, onChange: (v) => { diode = v; changed(); } });
      const sV = ctx.slider({ label: '$V_{CC}$', min: 3, max: 15, step: 0.5, value: vcc, fmt: (v) => K.num(v, 3) + ' V', onInput: (v) => { vcc = v; syncCv(); changed(); } });
      const tCV = ctx.toggle({ label: 'Drive CONTROL (pin 5)', value: cvOn, onChange: (v) => { cvOn = v; syncCv(); changed(); } });
      const sCV = ctx.slider({ label: '$V_{CV}$', min: 1, max: 14.5, step: 0.1, value: cv, fmt: (v) => K.num(v, 3) + ' V', onInput: (v) => { cv = v; changed(); } });
      const segChip = ctx.segmented({ label: 'Chip', options: [['ne555', 'NE555 (bipolar)'], ['tlc555', 'TLC555 (CMOS)']], value: chip, onChange: (v) => { chip = v; changed(); } });
      const roF = ctx.readout('Frequency', { color: 'var(--c-accent)' });
      const roTH = ctx.readout('$t_H$');
      const roTL = ctx.readout('$t_L$');
      const roD = ctx.readout('Duty cycle');
      const roI = ctx.readout('0.693 formula $f$');
      const roQ = ctx.readout('Chip supply current');
      function syncCv() {
        sCV.style.display = cvOn ? '' : 'none';
        if (cv > vcc - 0.1) { cv = Math.round((vcc - 0.1) * 10) / 10; sCV.set(cv); }
      }
      function changed() {
        calc();
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        const R = res;
        return {
          RA, RB, C, diode, vcc, cvOn, cv: R.cvv != null ? R.cvv : (2 * vcc) / 3, chip, oscillating: R.ok,
          f: R.ok ? R.f : 0, T: R.ok ? R.T : NaN, tH: R.ok ? R.tH : NaN, tL: R.tL, duty: R.ok ? R.duty * 100 : NaN,
          fIdeal: R.ideal.f, dutyIdeal: R.ideal.duty * 100, vUp: R.vUp, vLo: R.vLo, voh: voh(vcc, cmos()), supplyCurrent: iq(vcc, cmos()),
        };
      }
      calc();
      syncCv();
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.RA != null) { RA = RS[K.nearestIndex(RS, Number(p.RA))]; sRA.set(K.nearestIndex(RS, RA)); }
          if (p.RB != null) { RB = RS[K.nearestIndex(RS, Number(p.RB))]; sRB.set(K.nearestIndex(RS, RB)); }
          if (p.C != null) { C = CS[K.nearestIndex(CS, Number(p.C))]; sC.set(K.nearestIndex(CS, C)); }
          if (p.diode != null) { diode = !!p.diode; tD.input.checked = diode; }
          if (p.vcc != null) { vcc = K.clamp(Number(p.vcc), 3, 15); sV.set(vcc); }
          if (p.cvOn != null) { cvOn = !!p.cvOn; tCV.input.checked = cvOn; }
          if (p.cv != null) { cv = Number(p.cv); sCV.set(cv); }
          if (p.chip) { chip = p.chip === 'tlc555' ? 'tlc555' : 'ne555'; segChip.set(chip); }
          syncCv();
          changed();
        },
        destroy() {},
      };
    },
  });
})();
