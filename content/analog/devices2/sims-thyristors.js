/* More semiconductor devices — thyristors:
 *   scr-latch      DC latching circuit: gate pulse turns the SCR on, it stays on while I_A ≥ I_H;
 *                  PNPN layers and the two-transistor model show why (regeneration, slowed down).
 *   phase-control  AC phase control with a triac (or SCR): firing angle, load waveform, lamp power,
 *                  optional RC + diac "dimmer knob" trigger.
 */
(function () {
  const SK = EL.semiKit;
  const K = EL.dev2Kit;
  const D = EL.draw;
  const U = EL.util;
  const TAU = Math.PI * 2;

  /** Small BJT symbol: base on the left (or right when mirror), collector/emitter leads up and down.
   *  NPN: collector up, emitter down (arrow out). PNP: emitter up (arrow in), collector down. */
  function bjt(g, x, y, s, T, o = {}) {
    const col = o.color || T.wire;
    const m = o.mirror ? -1 : 1;
    const bx = x - m * s * 0.32;
    const cx = x + m * s * 0.42;
    g.save();
    g.strokeStyle = col;
    g.fillStyle = T.simBg;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, s, 0, TAU);
    g.fill();
    g.stroke();
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x - m * (s + 10), y);
    g.lineTo(bx, y);
    g.moveTo(bx, y - s * 0.22);
    g.lineTo(cx, y - s * 0.62);
    g.lineTo(cx, y - s - 10);
    g.moveTo(bx, y + s * 0.22);
    g.lineTo(cx, y + s * 0.62);
    g.lineTo(cx, y + s + 10);
    g.stroke();
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(bx, y - s * 0.5);
    g.lineTo(bx, y + s * 0.5);
    g.stroke();
    g.restore();
    if (o.pnp) {
      // emitter on top, arrow pointing in toward the base
      const p0 = [cx - (cx - bx) * 0.2, y - s * 0.62 + s * 0.4 * 0.2];
      const p1 = [bx + (cx - bx) * 0.3, y - s * 0.22 - s * 0.4 * 0.3];
      D.arrow(g, p0[0], p0[1], p1[0], p1[1], { color: col, width: 2.4, head: 8 });
      return { b: [x - m * (s + 10), y], e: [cx, y - s - 10], c: [cx, y + s + 10] };
    }
    const a0 = [bx + (cx - bx) * 0.2, y + s * 0.22 + s * 0.4 * 0.2];
    const a1 = [bx + (cx - bx) * 0.8, y + s * 0.22 + s * 0.4 * 0.8];
    D.arrow(g, a0[0], a0[1], a1[0], a1[1], { color: col, width: 2.4, head: 8 });
    return { b: [x - m * (s + 10), y], c: [cx, y - s - 10], e: [cx, y + s + 10] };
  }

  /** Vertical push-button between (x,y1) and (x,y2). */
  function pushButton(g, x, y1, y2, pressed, T, col) {
    const c = col || T.wire;
    const dx = pressed ? 0 : -11;
    g.save();
    g.strokeStyle = c;
    g.fillStyle = T.simBg;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(x + dx, y1 + 2);
    g.lineTo(x + dx, y2 - 2);
    g.moveTo(x + dx, (y1 + y2) / 2);
    g.lineTo(x + dx - 12, (y1 + y2) / 2);
    g.moveTo(x + dx - 12, (y1 + y2) / 2 - 6);
    g.lineTo(x + dx - 12, (y1 + y2) / 2 + 6);
    g.stroke();
    [y1, y2].forEach((yy) => {
      g.beginPath();
      g.arc(x, yy, 3.2, 0, TAU);
      g.fill();
      g.stroke();
    });
    g.restore();
  }

  function badge(g, x, y, w, txt, col, T) {
    g.save();
    D.roundRect(g, x, y, w, 24, 12);
    g.fillStyle = SK.rgba(col, T.dark ? 0.2 : 0.12);
    g.fill();
    g.strokeStyle = col;
    g.lineWidth = 1.4;
    g.stroke();
    g.restore();
    K.fitLabel(g, txt, x + w / 2, y + 12.5, w - 12, { align: 'center', size: 11.5, bold: true, color: col }, T);
  }

  const fmtI = (i) => (i <= 0 ? '0 mA' : i < 1e-3 ? (i * 1e6).toFixed(0) + ' µA' : (i * 1e3).toFixed(i < 0.01 ? 2 : 1) + ' mA');

  /* ================================================================== SCR latch */
  EL.sim('scr-latch', {
    title: 'SCR latching circuit',
    kind: 'bench',
    category: 'analog',
    subcategory: 'semiconductors',
    description: 'A DC circuit with a lamp, an SCR, a trigger push-button on the gate and a normally-closed reset switch in the anode circuit. A short gate pulse turns the SCR on and it stays on by itself; only cutting the anode current below the holding current turns it off. The PNPN layers and the two-transistor model show the regeneration that does it.',
    howto:
      '* Press **Trigger**: a short gate current flows, the SCR switches on and the lamp lights. Release the button (it is a pulse) and the lamp **stays on**: the SCR has **latched**.\n' +
      '* The gate cannot switch it off again. Press **Reset**: the normally-closed switch opens for a moment, the anode current stops, and the SCR is off until the next trigger.\n' +
      '* Lower the supply $V_{AA}$ slowly while the SCR is on. When the anode current falls below the **holding current** $I_H$ (6 mA here) it turns off by itself.\n' +
      '* Pick a high load resistance: the anode current may never reach the **latching current** $I_L$ (10 mA), so the SCR conducts only while you hold the trigger.\n' +
      '* The middle panel is the classic two-transistor model, slowed right down: gate current turns on Q2, Q2 turns on Q1, Q1 feeds Q2 — a loop that keeps itself going.',
    defaults: { VAA: 12, RL: 220 },
    create(root, params, ctx) {
      const RLS = [100, 150, 220, 330, 470, 680, 1000, 1500, 2200, 3300, 4700];
      const nearestIdx = (arr, v) => arr.reduce((b, x, i) => (Math.abs(Math.log(x / v)) < Math.abs(Math.log(arr[b] / v)) ? i : b), 0);
      let VAA = params.VAA == null ? 12 : U.clamp(Number(params.VAA), 0, 24);
      let RL = RLS[nearestIdx(RLS, params.RL || 220)];
      const RG = 4700, VGT = 0.7, IGT = 0.0005, IH = 0.006, IL = 0.01, VT0 = 0.8, RON = 2;
      let anodeClosed = true, resetLeft = 0, pulseLeft = 0, hold = false;
      let latched = false, tTrig = -10, tOff = -10;
      let op = { IG: 0, IA: 0, VAK: VAA, state: 'off' };
      let tNow = 0;
      const hist = [];
      const c = ctx.canvas({ height: (w) => (w >= 720 ? 450 : Math.max(840, Math.min(960, w * 2.25))) });
      const g = c.g;

      function update() {
        anodeClosed = resetLeft <= 0;
        const gateOn = (hold || pulseLeft > 0) && VAA > VGT;
        const IG = gateOn ? (VAA - VGT) / RG : 0;
        const triggered = IG >= IGT;
        const IAon = anodeClosed && VAA > VT0 ? (VAA - VT0) / (RL + RON) : 0;
        const was = latched;
        if (!anodeClosed) latched = false;
        if (latched && IAon < IH) latched = false;
        if (triggered && IAon >= IL) latched = true;
        if (latched && !was) tTrig = tNow;
        if (!latched && was) tOff = tNow;
        const conducting = latched || (triggered && IAon > 0);
        const IA = conducting ? IAon : 0;
        const VAK = !anodeClosed ? 0 : conducting ? VT0 + IA * RON : VAA;
        // iShut: what an ammeter across the open reset switch reads (the SCR conducts only while its gate is driven)
        const iShut = !anodeClosed && triggered && VAA > VT0 ? (VAA - VT0) / (RL + RON) : 0;
        op = { IG, IA, VAK, state: latched ? 'latched' : conducting ? 'gated' : 'off', gateOn, iShut };
        ctx.emit(state());
      }
      const state = () => ({
        VAA, RL, RG, anode: anodeClosed, gate: !!op.gateOn, hold, IG: op.IG, IA: op.IA, VAK: op.VAK,
        latched, state: op.state, IH, IL, IGT, lampW: op.IA * op.IA * RL,
      });

      function layout(W, H) {
        if (W >= 720) {
          const cw = W * 0.42, mw = W * 0.3;
          return {
            wide: true,
            circ: { x: 6, y: 8, w: cw - 12, h: H - 16 },
            model: { x: cw + 4, y: 8, w: mw - 8, h: H - 16 },
            panel: { x: cw + mw + 8, y: 12, w: W - cw - mw - 18 },
            scope: { x: cw + mw + 8, y: H - 148, w: W - cw - mw - 18, h: 138 },
          };
        }
        return {
          wide: false,
          circ: { x: 4, y: 6, w: W - 8, h: 300 },
          model: { x: 4, y: 312, w: W - 8, h: 270 },
          panel: { x: 8, y: 592, w: W - 16 },
          scope: { x: 8, y: H - 134, w: W - 16, h: 126 },
        };
      }

      const ph = { a: 0, g: 0 };
      function drawCircuit(T, r) {
        const yT = r.y + 52, yB = r.y + r.h - 34;
        const xT = SK.supplyBox(g, r.x + 4, yT, yB, 84, T, 'SUPPLY', VAA.toFixed(1) + ' V');
        const xL = r.x + r.w - (r.w > 420 ? 46 : 72);
        const xTap = xT + 22;
        const xS2 = xTap + 34;
        // top rail with the reset switch (normally closed)
        // potentials above the supply's − terminal; the lamp side of the reset switch sits at V_AK + I_A·R_L
        const vLamp = op.VAK + op.IA * RL;
        D.wire(g, [[xT, yT], [xS2, yT]], { v: VAA });
        D.switch(g, xS2, yT, xS2 + 44, yT, { closed: anodeClosed, len: 40, v: VAA - vLamp, i: op.IA, iClosed: anodeClosed ? undefined : op.iShut, toggle: () => { resetLeft = 0.5; update(); loop.redraw(); } });   // a push, as the Reset button
        D.label(g, 'RESET (N.C.)', xS2 + 22, yT - 24, { align: 'center', size: 10, bold: true, color: anodeClosed ? T.muted : T.bad });
        const yLamp = yT + 48;
        D.wire(g, [[xS2 + 44, yT], [xL, yT], [xL, yLamp - 15]], { v: vLamp });
        const P = op.IA * op.IA * RL;
        const bright = U.clamp(Math.pow(P / 0.6, 0.6), 0, 1);
        D.lamp(g, xL, yLamp, 15, bright, { ohms: RL, v: op.IA * RL, i: op.IA });
        D.label(g, 'Lamp', xL + 20, yLamp - 8, { size: 10.5, bold: true, color: T.ink });
        D.label(g, U.ohm(RL), xL + 20, yLamp + 8, { size: 10.5, mono: true, color: T.muted });
        const ya = yLamp + 52, yk = ya + 60;
        D.wire(g, [[xL, yLamp + 15], [xL, ya]], { v: op.VAK });
        const on = op.IA > 0;
        const gp = K.scrSymbol(g, xL, ya, yk, T, { on, onColor: T.good, v: op.VAK, i: op.IA });
        D.label(g, 'A', xL + 9, ya + 2, { size: 11, bold: true, color: T.muted });
        D.label(g, 'K', xL + 9, yk - 2, { size: 11, bold: true, color: T.muted });
        SK.tag(g, 'V_{AK} = ' + op.VAK.toFixed(2) + ' V', xL - 8, (ya + yk) / 2 - 22, T, { align: 'right', size: 10.5, mono: true, bold: true, color: T.accent });
        D.wire(g, [[xL, yk], [xL, yB], [xT, yB]], { v: 0 });
        // gate circuit: tap → trigger button → R_G → gate
        const pressed = !!op.gateOn;
        const yP1 = yT + 26, yP2 = yP1 + 36;
        D.wire(g, [[xTap, yT], [xTap, yP1]], { v: VAA });
        D.dot(g, xTap, yT, 3.5, T.wire);
        pushButton(g, xTap, yP1, yP2, pressed, T);
        D.label(g, 'TRIGGER', xTap + 10, yP1 - 4, { size: 10, bold: true, color: pressed ? T.warn : T.muted });
        D.label(g, '(N.O.)', xTap + 10, yP1 + 9, { size: 9.5, color: T.muted });
        // while gate current flows the button side is at V_AA and the gate at V_GT; released, both float
        D.wire(g, [[xTap, yP2], [xTap, gp[1]], [xTap + 8, gp[1]]], pressed ? { v: VAA } : {});
        D.resistor(g, xTap + 8, gp[1], gp[0], gp[1], { len: 46, ohms: RG, v: op.IG * RG, i: op.IG });
        D.label(g, 'R_G 4.7 kΩ', (xTap + 8 + gp[0]) / 2, gp[1] + 18, { align: 'center', size: 10, color: T.muted });
        D.label(g, 'G', gp[0] + 2, gp[1] - 11, { size: 11, bold: true, color: T.muted });
        // currents
        if (op.IA > 0) {
          const path = [[xT, yT], [xL, yT], [xL, yB], [xT, yB]];
          D.flow(g, path, ph.a, { spacing: 24, r: 3.2 });
        }
        if (op.IG > 0) D.flow(g, [[xTap, yT], [xTap, gp[1]], [gp[0], gp[1]]], ph.g, { spacing: 16, r: 2.6, color: T.warn });
        return { xL, ya, yk };
      }

      function drawModel(T, r, wide) {
        D.label(g, 'Inside: PNPN layers = two transistors', r.x + r.w / 2, r.y + 10, { align: 'center', size: 11.5, bold: true, color: T.ink });
        // --- layer stack
        const sw = Math.min(64, r.w * 0.2);
        const sx = r.x + (wide ? 34 : 46);
        const sy = r.y + 44, sh = r.h - 110;
        const lh = sh / 4;
        const lay = [['P', T.ptype], ['N', T.ntype], ['P', T.ptype], ['N', T.ntype]];
        lay.forEach(([t, col], i) => {
          SK.block(g, sx, sy + i * lh, sw, lh, col, T);
          D.label(g, t, sx + sw / 2, sy + i * lh + lh / 2, { align: 'center', size: 13, bold: true, color: t === 'P' ? T.hole : T.electron });
        });
        g.save();
        g.strokeStyle = SK.mix(T.silicon, T.ink, 0.35);
        g.lineWidth = 1.2;
        g.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);
        g.restore();
        D.wire(g, [[sx + sw / 2, sy - 14], [sx + sw / 2, sy]]);
        D.label(g, 'A', sx + sw / 2 + 8, sy - 12, { size: 11, bold: true, color: T.muted });
        D.wire(g, [[sx + sw / 2, sy + sh], [sx + sw / 2, sy + sh + 14]]);
        D.label(g, 'K', sx + sw / 2 + 8, sy + sh + 12, { size: 11, bold: true, color: T.muted });
        D.wire(g, [[sx + sw, sy + 2.5 * lh], [sx + sw + 14, sy + 2.5 * lh]]);
        D.label(g, 'G', sx + sw + 18, sy + 2.5 * lh, { size: 11, bold: true, color: T.muted });
        // brackets: Q1 = top three layers, Q2 = bottom three
        const br = (x, y0, y1, label, ly, col) => {
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x + 6, y0 + 2); g.lineTo(x, y0 + 2); g.lineTo(x, y1 - 2); g.lineTo(x + 6, y1 - 2);
          g.stroke();
          g.restore();
          D.label(g, label, x - 4, ly, { align: 'right', size: 10, bold: true, color: T.dark ? col : SK.mix(col, '#000000', 0.4) });
        };
        br(sx - 8, sy, sy + 3 * lh, 'Q1', sy + 0.5 * lh, T.trace1);
        br(sx - 20, sy + lh, sy + 4 * lh, 'Q2', sy + 3.5 * lh, T.trace2);
        // --- two-transistor model
        const mx0 = sx + sw + 40, mw = r.x + r.w - mx0 - 8;
        const s = Math.min(19, mw * 0.12);
        const q1 = [mx0 + mw * 0.3, sy + sh * 0.28];
        const q2 = [mx0 + mw * 0.62, sy + sh * 0.72];
        const dtT = tNow - tTrig;
        const stage = latched ? (dtT < 0.45 ? 0 : dtT < 0.9 ? 1 : dtT < 1.35 ? 2 : 3) : op.gateOn && op.IA > 0 ? 0 : -1;
        const hot = (k) => (latched && stage >= k) || (!latched && op.IA > 0 && k === 0);
        const c1 = hot(2) ? T.trace1 : T.wire;
        const c2 = hot(1) ? T.trace2 : T.wire;
        const P1 = bjt(g, q1[0], q1[1], s, T, { pnp: true, mirror: true, color: c1 });
        const P2 = bjt(g, q2[0], q2[1], s, T, { color: c2 });
        // the scope yellow and cyan are too pale for text on a light page: darken the labels there
        D.label(g, 'Q1 (PNP)', q1[0] - s - 6, q1[1] - s - 2, { align: 'right', size: 10, bold: true, color: T.dark ? T.trace1 : SK.mix(T.trace1, '#000000', 0.4) });
        D.label(g, 'Q2 (NPN)', q2[0] + s + 6, q2[1] + s + 2, { size: 10, bold: true, color: T.dark ? T.trace2 : SK.mix(T.trace2, '#000000', 0.4) });
        const yA = sy - 14, yK = sy + sh + 14;
        // anode to Q1 emitter, Q2 emitter to cathode
        D.wire(g, [[P1.e[0], yA], [P1.e[0], P1.e[1]]], { color: c1 });
        D.label(g, 'A', P1.e[0] + 8, yA + 2, { size: 11, bold: true, color: T.muted });
        D.wire(g, [[P2.e[0], P2.e[1]], [P2.e[0], yK]], { color: c2 });
        D.label(g, 'K', P2.e[0] + 8, yK - 2, { size: 11, bold: true, color: T.muted });
        // cross-coupling: Q1 collector → Q2 base; Q2 collector → Q1 base
        const pathC1 = [[P1.c[0], P1.c[1]], [P1.c[0], P2.b[1]], [P2.b[0], P2.b[1]]];
        const pathC2 = [[P1.b[0], P1.b[1]], [P2.c[0], P1.b[1]], [P2.c[0], P2.c[1]]];
        D.wire(g, pathC1, { color: hot(2) ? T.trace1 : T.wire });
        D.wire(g, pathC2, { color: hot(1) ? T.trace2 : T.wire });
        D.dot(g, P1.c[0], P2.b[1], 3.5, T.wire);
        // gate into Q2 base
        const gx = Math.max(mx0 - 6, P1.c[0] - 34);
        D.wire(g, [[gx, P2.b[1]], [P1.c[0], P2.b[1]]], { color: hot(0) ? T.warn : T.wire });
        D.label(g, 'G', gx - 4, P2.b[1], { align: 'right', size: 11, bold: true, color: T.muted });
        if (op.IG > 0) D.flow(g, [[gx, P2.b[1]], [P1.c[0], P2.b[1]], [P2.b[0], P2.b[1]]], ph.g, { spacing: 14, r: 2.6, color: T.warn });
        if (op.IA > 0) {
          if (hot(2) || !latched) {
            D.flow(g, [[P1.e[0], yA], [P1.e[0], P1.e[1]]], ph.a, { spacing: 18, r: 2.8 });
            D.flow(g, pathC1, ph.a, { spacing: 18, r: 2.8, color: T.trace1 });
          }
          if (hot(1)) D.flow(g, pathC2, ph.a, { spacing: 18, r: 2.8, color: T.trace2 });
          D.flow(g, [[P2.e[0], P2.e[1]], [P2.e[0], yK]], ph.a, { spacing: 18, r: 2.8 });
        }
        // caption
        const steps = [
          '1. Gate current flows into the base of Q2.',
          '2. Q2 conducts and pulls current out of the base of Q1.',
          '3. Q1 conducts; its collector current feeds the base of Q2.',
          '4. Each keeps the other on: latched, gate no longer needed.',
        ];
        let cap;
        if (op.state === 'latched') cap = steps[stage];
        else if (op.state === 'gated') cap = op.IA < IL ? 'Gate current only: I_A < I_L, the loop cannot keep itself going.' : steps[0];
        else if (tNow - tOff < 2.5 && tOff > 0) cap = 'Loop broken: anode current fell below I_H, both transistors off.';
        else cap = 'Off: both transistors cut off, no current.';
        const capY = r.y + r.h - 36;
        g.save();
        D.roundRect(g, r.x + 4, capY - 14, r.w - 8, 40, 8);
        g.fillStyle = SK.rgba(T.panel, 0.9);
        g.fill();
        g.restore();
        K.fitLabel(g, cap, r.x + r.w / 2, capY, r.w - 20, { align: 'center', size: 11, bold: true, color: op.IA > 0 ? T.ink : T.muted }, T);
        D.label(g, latched && stage < 3 ? '(slowed down: really about a microsecond)' : 'two-transistor model', r.x + r.w / 2, capY + 16, { align: 'center', size: 9.5, color: T.muted });
      }

      function drawPanel(T, r, wide) {
        const items = [
          ['ANODE  I_A', fmtI(op.IA), T.electron],
          ['V_{AK}', op.VAK.toFixed(2) + ' V', T.accent],
          ['GATE  I_G', fmtI(op.IG), T.warn],
        ];
        const gap = 6;
        let y;
        if (wide) {
          items.forEach((it, k) => K.meterBox(g, r.x, r.y + k * 56, r.w, 50, it[0], it[1], it[2], T));
          y = r.y + 3 * 56;
        } else {
          const w = (r.w - 2 * gap) / 3;
          items.forEach((it, k) => K.meterBox(g, r.x + k * (w + gap), r.y, w, 50, it[0], it[1], it[2], T));
          y = r.y + 58;
        }
        const txt = { off: 'OFF — forward blocking', gated: 'ON only while gate current flows', latched: 'LATCHED ON' }[op.state];
        const col = { off: T.muted, gated: T.warn, latched: T.good }[op.state];
        badge(g, r.x, y, r.w, txt, col, T);
        if (r.w >= 272) D.label(g, 'I_H = 6 mA  ·  I_L = 10 mA  ·  I_{GT} = 0.5 mA', r.x + 2, y + 40, { size: 10.5, mono: true, color: T.muted });
        else {
          // narrow panel (1024 px pages): two lines instead of running off the edge
          D.label(g, 'I_H = 6 mA  ·  I_L = 10 mA', r.x + 2, y + 40, { size: 10.5, mono: true, color: T.muted });
          D.label(g, 'I_{GT} = 0.5 mA', r.x + 2, y + 55, { size: 10.5, mono: true, color: T.muted });
        }
      }

      function drawScope(T, r) {
        const span = 6;
        const imax = Math.max(0.02, SK.niceScale(((VAA - VT0) / (RL + RON)) * 1.1, 2).top);
        K.strip(g, r, [
          { data: hist.map((h) => [h.t, h.ig]), color: T.trace3, label: 'I_G (0–4 mA)', max: 0.004 },
          { data: hist.map((h) => [h.t, h.ia]), color: T.trace1, label: 'I_A (0–' + U.sig(imax * 1000, 3) + ' mA)', max: imax },
        ], tNow, span, T, { footer: '0.6 s/div' });
      }

      let noteKey = '';
      function narrate() {
        const key = op.state + (anodeClosed ? '' : 'open') + (op.state === 'off' && tOff > 0 && tNow - tOff < 3 ? 'drop' : '') + (op.IA > 0 ? fmtI(op.IA) : '');
        if (key === noteKey) return;
        noteKey = key;
        let md;
        if (!anodeClosed) md = '**Reset pressed.** The anode circuit is open, so the anode current is zero — below the holding current — and the SCR turns off. Closing the switch again does **not** turn it back on: it needs a new gate pulse.';
        else if (op.state === 'latched') md = '**Latched.** The anode current (' + fmtI(op.IA) + ') is above the holding current, so the SCR keeps itself on with **no gate current at all**. The gate has lost control: only reducing $I_A$ below $I_H$ will turn it off.';
        else if (op.state === 'gated') md = '**Conducting, but not latched.** The load only lets ' + fmtI(op.IA) + ' flow, less than the latching current $I_L$ = 10 mA, so the internal loop gain is too low to hold itself on. Let go of the trigger and it turns off.';
        else if (key.endsWith('drop')) md = '**Turned off.** The anode current dropped below the holding current, the regenerative loop collapsed, and the SCR is back to blocking. The full supply voltage now appears across it.';
        else md = '**Off (forward blocking).** The anode is positive but no gate current has flowed, so the middle junction blocks and almost the whole supply appears across the SCR: $V_{AK} \\approx V_{AA}$. Press **Trigger**.';
        ctx.note(md);
      }

      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        if (dt) {
          tNow += dt;
          if (pulseLeft > 0) pulseLeft -= dt;
          if (resetLeft > 0) resetLeft -= dt;
          update();
          const last = hist[hist.length - 1];
          if (!last || tNow - last.t > 0.03) hist.push({ t: tNow, ig: op.IG, ia: op.IA });
          while (hist.length && tNow - hist[0].t > 7) hist.shift();
          ph.a += (op.IA > 0 ? 20 + 300 * op.IA : 0) * dt;
          ph.g += (op.IG > 0 ? 26 : 0) * dt;
        }
        const L = layout(c.W, c.H);
        c.clear();
        drawCircuit(T, L.circ);
        drawModel(T, L.model, L.wide);
        drawPanel(T, L.panel, L.wide);
        drawScope(T, L.scope);
        narrate();
      });
      ctx.playbar(loop, { reset: () => { hist.length = 0; latched = false; pulseLeft = 0; resetLeft = 0; tOff = -10; update(); } });
      ctx.button('Trigger (gate pulse)', () => { pulseLeft = 0.35; update(); loop.redraw(); }, 'small');
      ctx.button('Reset (open anode)', () => { resetLeft = 0.5; update(); loop.redraw(); }, 'small');
      const tgH = ctx.toggle({ label: 'Hold trigger down', value: false, onChange: (v) => { hold = v; update(); loop.redraw(); } });
      const slV = ctx.slider({ label: 'Supply $V_{AA}$', min: 0, max: 24, step: 0.1, value: VAA, fmt: (v) => v.toFixed(1) + ' V', onInput: (v) => { VAA = v; update(); loop.redraw(); } });
      const slR = ctx.slider({ label: 'Lamp resistance $R_L$', min: 0, max: RLS.length - 1, step: 1, value: RLS.indexOf(RL), fmt: (i) => U.ohm(RLS[Math.round(i)]), onInput: (i) => { RL = RLS[Math.round(i)]; update(); loop.redraw(); } });
      update();
      return {
        state,
        set(p) {
          if (p.VAA != null) { VAA = U.clamp(Number(p.VAA), 0, 24); slV.set(VAA); }
          if (p.RL != null) { RL = RLS[nearestIdx(RLS, Number(p.RL))]; slR.set(RLS.indexOf(RL)); }
          if (p.hold != null) { hold = !!p.hold; tgH.input.checked = hold; }
          if (p.pulse || p.gate) pulseLeft = 0.35;
          if (p.reset || p.anode === false) resetLeft = 0.5;
          update();
          loop.redraw();
        },
      };
    },
  });

  /* ================================================================ phase control */
  EL.sim('phase-control', {
    title: 'AC phase control (lamp dimmer)',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'semiconductors',
    description: 'A triac (or an SCR) switches a line-voltage lamp on part-way through every half-cycle. Move the firing angle and watch the load waveform, the RMS voltage and the lamp power change; switch to the RC + diac trigger to see how a real dimmer knob sets the angle.',
    howto:
      '* The thyristor blocks at the start of each half-cycle. At the **firing angle** α a gate pulse turns it on and it conducts until the current falls to zero at the end of the half-cycle (natural commutation).\n' +
      '* **Triac**: both half-cycles are switched (full-wave control). **SCR**: only the positive half-cycles; the negative ones are blocked.\n' +
      '* Choose **Dimmer knob**: the pot and capacitor delay the capacitor voltage behind the line voltage; the diac fires the triac when that voltage reaches its breakover voltage (about 32 V). More resistance → more delay → later firing → dimmer lamp. The orange $V_C$ curve is the simple model used here: the capacitor voltage as it would be if the thyristor never fired. In a real dimmer the capacitor is partly discharged at each firing, so the knob behaves a little differently on the way up and on the way down.\n' +
      '* The lower graph is load power against firing angle. Notice the S-shape: the first and last 30° change very little.\n' +
      '* ⚠ This is a simulation. Real dimmers run at **line voltage**, which can kill: do not build or open one unless you are qualified.',
    defaults: { mains: '120', device: 'triac', mode: 'angle', alpha: 90, Rpot: 100000 },
    create(root, params, ctx) {
      // the timing capacitor is chosen for the line voltage, as in real dimmers, so the knob covers a similar range on both
      const MAINS = { 230: { V: 230, f: 50, name: '230 V 50 Hz', C: 100e-9 }, 120: { V: 120, f: 60, name: '120 V 60 Hz', C: 47e-9 } };
      const PLAMP = 100; // lamp rating in W at its rated line voltage (treated as a fixed resistance)
      const R1 = 3300, VBO = 32;
      let mains = MAINS[params.mains] ? String(params.mains) : '120';
      let device = params.device === 'scr' ? 'scr' : 'triac';
      let mode = params.mode === 'diac' ? 'diac' : 'angle';
      let alphaSet = params.alpha == null ? 90 : U.clamp(Number(params.alpha), 0, 180);
      let Rpot = params.Rpot == null ? 100000 : U.clamp(Number(params.Rpot), 0, 470000);
      let tNow = 0, ph = 0;
      const c = ctx.canvas({ height: (w) => (w >= 720 ? 430 : Math.max(760, Math.min(860, w * 2.0))) });
      const g = c.g;

      const M = () => MAINS[mains];
      const R = () => (M().V * M().V) / PLAMP;
      function diacInfo() {
        const w = TAU * M().f;
        const Rt = R1 + Rpot;
        const x = w * Rt * M().C;
        const Vm = M().V * Math.SQRT2;
        const VCm = Vm / Math.sqrt(1 + x * x);
        const lag = Math.atan(x);
        const fires = VCm > VBO;
        const a = fires ? lag + Math.asin(VBO / VCm) : Math.PI;
        return { VCm, lag, fires, alpha: Math.min(Math.PI, a) * (180 / Math.PI) };
      }
      const alpha = () => (mode === 'diac' ? diacInfo().alpha : alphaSet);
      const frac = (aDeg) => {
        const a = (aDeg * Math.PI) / 180;
        return U.clamp(1 - a / Math.PI + Math.sin(2 * a) / (2 * Math.PI), 0, 1);
      };
      function calc() {
        const a = alpha();
        const Vrms = M().V, Vm = Vrms * Math.SQRT2;
        const f = frac(a) * (device === 'scr' ? 0.5 : 1);
        const VloadRms = Vrms * Math.sqrt(f);
        const Pfull = (Vrms * Vrms) / R();
        const P = (VloadRms * VloadRms) / R();
        const ar = (a * Math.PI) / 180;
        const Vavg = device === 'scr' ? (Vm / TAU) * (1 + Math.cos(ar)) : 0;
        return { alpha: a, conduction: 180 - a, Vrms, Vm, VloadRms, P, Pfull, Pfrac: P / Pfull, Vavg, R: R(), f: M().f };
      }
      let op = calc();
      function update() {
        op = calc();
        ctx.emit(state());
      }
      const state = () => Object.assign({ mains, device, mode, Rpot, fires: mode === 'diac' ? diacInfo().fires : alphaSet < 180, VCm: mode === 'diac' ? diacInfo().VCm : null }, op);

      function layout(W, H) {
        if (W >= 720) {
          const cw = W * 0.38;
          return { wide: true, circ: { x: 6, y: 8, w: cw - 10, h: H - 16 }, wave: { x: cw + 52, y: 40, w: W - cw - 72, h: (H - 40) * 0.56 - 30 }, pow: { x: cw + 52, y: 40 + (H - 40) * 0.56 + 26, w: W - cw - 72, h: (H - 40) * 0.44 - 60 } };
        }
        return { wide: false, circ: { x: 4, y: 6, w: W - 8, h: 290 }, wave: { x: 48, y: 334, w: W - 64, h: 210 }, pow: { x: 48, y: 606, w: W - 64, h: H - 606 - 46 } };
      }

      /** Conducting at line phase θ (radians, 0..2π)? */
      function conducting(theta) {
        const a = (alpha() * Math.PI) / 180;
        if (a >= Math.PI - 1e-6) return false;
        const t = ((theta % TAU) + TAU) % TAU;
        if (t >= a && t < Math.PI) return true;
        return device === 'triac' && t >= Math.PI + a && t < TAU;
      }

      function drawCircuit(T, r, theta) {
        const yT = r.y + 48, yB = r.y + r.h - 30;
        const xS = r.x + 34;
        const xR = r.x + r.w - 44;
        const xLamp = r.x + r.w * 0.42;
        const my = (yT + yB) / 2;
        // meter values (rms): the load gets V_avg as DC (SCR only) plus an AC part; the thyristor has the
        // rest of the line wave across it (at each instant one of the two has the whole line voltage)
        const Vdc = device === 'scr' ? op.Vavg : 0;
        const VLac = Math.sqrt(Math.max(0, op.VloadRms * op.VloadRms - Vdc * Vdc));
        const VTac = Math.sqrt(Math.max(0, op.Vrms * op.Vrms - op.VloadRms * op.VloadRms - Vdc * Vdc));
        const Idc = Vdc / op.R, Iac = VLac / op.R;
        // 0 V is the line return (the bottom wire)
        D.acSource(g, xS, yT, xS, yB, { r: 20, v: 0, vac: op.Vrms, i: -Idc, iac: Iac });
        D.label(g, M().name, xS - 4, yT - 26, { size: 10.5, bold: true, color: T.bad });
        D.label(g, 'AC LINE', xS - 4, yT - 12, { size: 9.5, bold: true, color: T.muted });
        const lampOn = conducting(theta);
        D.wire(g, [[xS, yT], [xLamp - 18, yT]], { v: 0, vac: op.Vrms });
        D.lamp(g, xLamp, yT, 18, Math.pow(op.Pfrac, 0.7), { ohms: op.R, v: Vdc, vac: VLac, i: Idc, iac: Iac });
        D.label(g, PLAMP + ' W lamp', xLamp, yT - 30, { align: 'center', size: 10.5, bold: true, color: T.ink });
        D.label(g, U.ohm(R()), xLamp, yT + 30, { align: 'center', size: 10, mono: true, color: T.muted });
        D.wire(g, [[xLamp + 18, yT], [xR, yT], [xR, my - 34]], { v: -Vdc, vac: VTac });
        let gp;
        const on = lampOn;
        if (device === 'triac') {
          gp = K.triacSymbol(g, xR, my - 34, my + 34, T, { on, onColor: T.good });
          D.label(g, 'MT2', xR + 14, my - 30, { size: 9.5, bold: true, color: T.muted });
          D.label(g, 'MT1', xR + 14, my + 30, { size: 9.5, bold: true, color: T.muted });
        } else {
          gp = K.scrSymbol(g, xR, my - 34, my + 34, T, { on, onColor: T.good, v: -Vdc, vac: VTac, i: Idc, iac: Iac });
          D.label(g, 'A', xR + 10, my - 30, { size: 10, bold: true, color: T.muted });
          D.label(g, 'K', xR + 10, my + 30, { size: 10, bold: true, color: T.muted });
        }
        D.wire(g, [[xR, my + 34], [xR, yB], [xS, yB]], { v: 0, vac: 0 });
        // trigger
        if (mode === 'diac') {
          // the RC network as the sim models it: driven by the line, V_C lags it; the capacitor also
          // holds the DC level of the thyristor's anode (an SCR's average), so the resistor has no DC
          const di = diacInfo();
          const C = M().C;
          const xRC = TAU * M().f * (R1 + Rpot) * C;
          const VCac = di.VCm / Math.SQRT2;
          const xN = r.x + r.w * 0.52;
          const yC = my + 22;
          D.dot(g, xR, yT, 3.5, T.wire);
          D.wire(g, [[xR, yT], [xR, yT + 4]]);
          D.wire(g, [[xN, yT + 18], [xN, yT + 24]]);
          D.wire(g, [[xR, yT + 18], [xN, yT + 18]]);
          D.dot(g, xR, yT + 18, 3.5, T.wire);
          D.resistor(g, xN, yT + 24, xN, yC - 8, { len: 40, ohms: R1 + Rpot, v: 0, i: 0, vac: VCac * xRC, iac: VCac * TAU * M().f * C });
          D.label(g, 'R1 + pot', xN - 20, (yT + 24 + yC) / 2 - 8, { align: 'right', size: 10, color: T.muted });
          D.label(g, U.ohm(R1 + Rpot), xN - 20, (yT + 24 + yC) / 2 + 7, { align: 'right', size: 10, mono: true, color: T.ink });
          // pot wiper arrow
          D.arrow(g, xN - 16, (yT + 24 + yC) / 2 + 14, xN + 14, (yT + 24 + yC) / 2 - 14, { color: T.accent, width: 1.8, head: 7 });
          D.wire(g, [[xN, yC - 8], [xN, yC]], { v: -Vdc, vac: VCac });
          D.dot(g, xN, yC, 3.5, T.wire);
          D.capacitor(g, xN, yC, xN, yB, { len: 16, v: -Vdc, vac: VCac, i: 0, iac: VCac * TAU * M().f * C });
          D.label(g, 'C ' + Math.round(C * 1e9) + ' nF', xN - 18, (yC + yB) / 2 - 4, { align: 'right', size: 10, color: T.muted });
          D.dot(g, xN, yB, 3.5, T.wire);
          // diac from node to gate, horizontal
          const xd0 = xN + 8, xd1 = gp[0] - 8;
          D.wire(g, [[xN, yC], [xd0, yC]], { v: -Vdc, vac: VCac });
          g.save();
          g.translate((xd0 + xd1) / 2, yC);
          g.rotate(-Math.PI / 2);
          K.triacSymbol(g, 0, -(xd1 - xd0) / 2, (xd1 - xd0) / 2, T, { diac: true, on });
          g.restore();
          D.wire(g, [[xd1, yC], [gp[0], yC], [gp[0], gp[1]]]);
          D.label(g, 'diac', (xd0 + xd1) / 2, yC + 26, { align: 'center', size: 10, bold: true, color: T.muted });
        } else {
          const bw = Math.min(118, r.w * 0.36), bh = 40;
          const bx = gp[0] - 14 - bw, by = gp[1] - bh / 2 + 10;
          g.save();
          D.roundRect(g, bx, by, bw, bh, 8);
          g.fillStyle = T.panel;
          g.fill();
          g.strokeStyle = T.warn;
          g.lineWidth = 1.5;
          g.stroke();
          g.restore();
          D.label(g, 'Trigger circuit', bx + bw / 2, by + 13, { align: 'center', size: 10, bold: true, color: T.warn });
          D.label(g, 'fires at α = ' + Math.round(alpha()) + '°', bx + bw / 2, by + 29, { align: 'center', size: 10.5, mono: true, color: T.ink });
          D.wire(g, [[bx + bw, gp[1]], [gp[0], gp[1]]]);
          D.wire(g, [[bx + bw / 2, by + bh], [bx + bw / 2, yB]]);
          D.dot(g, bx + bw / 2, yB, 3.5, T.wire);
          D.label(g, 'zero-cross sync', bx + bw / 2 + 4, by + bh + 14, { size: 9.5, color: T.muted });
        }
        // current flow while conducting
        if (lampOn) {
          const pos = Math.sin(theta) >= 0;
          const path = [[xS, yT], [xR, yT], [xR, yB], [xS, yB]];
          D.flow(g, path, ph, { spacing: 24, r: 3.2, dir: pos ? 1 : -1 });
        }
        // readout under the circuit
        const pct = Math.round(op.Pfrac * 100);
        if (mode === 'diac') SK.tag(g, 'P = ' + op.P.toFixed(0) + ' W  (' + pct + '%)', xS + 16, yB - 18, T, { size: 11.5, mono: true, bold: true, color: T.accent });
        else SK.tag(g, 'P = ' + op.P.toFixed(0) + ' W  (' + pct + '%)', xLamp, yB - 22, T, { align: 'center', size: 11.5, mono: true, bold: true, color: T.accent });
      }

      function drawWave(T, r, theta) {
        const Vm = op.Vm;
        const top = SK.niceScale(Vm * 1.1, 2).top;
        const map = D.axes(g, r, { x: [0, 720], y: [-top, top], ticksX: 4, ticksY: 4, fmtX: (v) => v.toFixed(0) + '°', fmtY: (v) => U.sig(v, 3).replace('-', '−') });
        D.label(g, 'Line and load voltage over two cycles', r.x - 40, r.y - 26, { size: 12, bold: true, color: T.ink });
        D.label(g, 'V', r.x - 40, r.y - 10, { size: 11, color: T.muted });
        const N = 360;
        const pts = [], load = [], vc = [];
        const di = mode === 'diac' ? diacInfo() : null;
        for (let k = 0; k <= N; k++) {
          const deg = (k / N) * 720;
          const th = (deg * Math.PI) / 180;
          const v = Vm * Math.sin(th);
          pts.push([deg, v]);
          load.push([deg, conducting(th) ? v : 0]);
          if (di) vc.push([deg, di.VCm * Math.sin(th - di.lag)]);
        }
        g.save();
        g.beginPath();
        g.rect(r.x, r.y, r.w, r.h);
        g.clip();
        // shaded load area
        g.fillStyle = SK.rgba(T.good, T.dark ? 0.3 : 0.22);
        g.beginPath();
        g.moveTo(map.X(0), map.Y(0));
        load.forEach(([x, y]) => g.lineTo(map.X(x), map.Y(y)));
        g.lineTo(map.X(720), map.Y(0));
        g.closePath();
        g.fill();
        D.plot(g, map, pts, { color: T.muted, width: 1.4, dash: [5, 4] });
        if (di) {
          D.plot(g, map, vc, { color: T.trace3, width: 1.6 });
          [VBO, -VBO].forEach((v) => D.plot(g, map, [[0, v], [720, v]], { color: T.trace3, width: 1, dash: [2, 4] }));
        }
        // firing instants (gate pulses)
        const a = alpha();
        if (a < 180) {
          const fires = device === 'triac' ? [a, a + 180, a + 360, a + 540] : [a, a + 360];
          fires.forEach((d) => D.plot(g, map, [[d, -top], [d, top]], { color: T.warn, width: 1.3, dash: [3, 3] }));
        }
        // the load voltage: zero until the firing instant, then it follows the line
        D.plot(g, map, load, { color: T.good, width: 2.4 });
        g.restore();
        // cursor
        const deg = ((theta * 180) / Math.PI) % 720;
        g.save();
        g.strokeStyle = SK.rgba(T.accent, 0.7);
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(map.X(deg) + 0.5, r.y);
        g.lineTo(map.X(deg) + 0.5, r.y + r.h);
        g.stroke();
        g.restore();
        // legend
        const lg = [['line', T.muted], ['load', T.good], ['gate pulse', T.warn]];
        if (di) lg.push(['capacitor V_C', T.trace3]);
        let lx = r.x + r.w;
        lg.slice().reverse().forEach(([t, col]) => {
          const w = SK.textW(g, t, 10, T) + 22;
          lx -= w;
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 2.4;
          g.beginPath();
          g.moveTo(lx, r.y - 10);
          g.lineTo(lx + 12, r.y - 10);
          g.stroke();
          g.restore();
          D.label(g, t, lx + 16, r.y - 10, { size: 10, color: T.muted });
        });
        if (di) {
          SK.tag(g, 'diac V_{BO} ±' + VBO + ' V', r.x + 4, map.Y(VBO) - 10, T, { size: 9.5, color: T.trace3 });
          if (!di.fires) SK.tag(g, 'V_C never reaches ' + VBO + ' V: ' + (device === 'scr' ? 'SCR' : 'triac') + ' never fires', r.x + r.w / 2, r.y + 18, T, { align: 'center', size: 11, bold: true, color: T.bad });
        }
      }

      function drawPower(T, r) {
        const Pf = op.Pfull;
        const top = SK.niceScale(Pf * 1.05, 4);
        const map = D.axes(g, r, { x: [0, 180], y: [0, top.top], ticksX: 6, ticksY: top.n, fmtX: (v) => v.toFixed(0) + '°', fmtY: (v) => U.sig(v, 3) });
        D.label(g, 'Lamp power vs firing angle α', r.x - 40, r.y - 26, { size: 12, bold: true, color: T.ink });
        D.label(g, 'P (W)', r.x - 40, r.y - 10, { size: 11, color: T.muted });
        D.label(g, 'α', r.x + r.w, r.y + r.h + 26, { size: 11, color: T.muted, align: 'right' });
        const pts = (dev) => {
          const out = [];
          for (let k = 0; k <= 90; k++) {
            const a = k * 2;
            out.push([a, Pf * frac(a) * (dev === 'scr' ? 0.5 : 1)]);
          }
          return out;
        };
        const other = device === 'triac' ? 'scr' : 'triac';
        D.plot(g, map, pts(other), { color: T.muted, width: 1.3, dash: [5, 4] });
        D.plot(g, map, pts(device), { color: T.accent, width: 2.4 });
        const otherY = Pf * frac(40) * (other === 'scr' ? 0.5 : 1);
        D.label(g, other === 'scr' ? 'SCR' : 'triac', map.X(40), map.Y(otherY) + (other === 'scr' ? 11 : -10), { size: 9.5, color: T.muted });
        const ox = map.X(op.alpha), oy = map.Y(op.P);
        D.dot(g, ox, oy, 6.5, T.warn);
        D.dot(g, ox, oy, 2.6, T.simBg);
        SK.tag(g, Math.round(op.alpha) + '°, ' + op.P.toFixed(0) + ' W', ox + (op.alpha > 110 ? -10 : 10), oy - 14, T, { size: 10.5, mono: true, bold: true, color: T.warn, align: op.alpha > 110 ? 'right' : 'left' });
      }

      let noteKey = '';
      function narrate() {
        const a = alpha();
        const band = a >= 179.5 ? 'off' : a < 20 ? 'full' : a > 150 ? 'dim' : 'mid';
        const key = band + device + mode;
        if (key === noteKey) return;
        noteKey = key;
        let md;
        if (band === 'off') md = mode === 'diac' ? '**Lamp off.** With this much resistance the capacitor voltage never reaches the diac\'s breakover voltage, so the ' + (device === 'scr' ? 'SCR' : 'triac') + ' is never triggered.' : '**Lamp off.** A firing angle of 180° means the pulse arrives just as the half-cycle ends: nothing is passed.';
        else if (band === 'full') md = '**Nearly full power.** Firing early in each half-cycle passes almost the whole sine wave. The thyristor turns off by itself at every zero crossing, when its current falls below the holding current (**natural commutation**), and must be re-triggered each half-cycle.';
        else if (band === 'dim') md = '**Very dim.** Only a thin sliver at the end of each half-cycle reaches the lamp. The sudden switch-on part-way through the cycle is what makes dimmers buzz and radiate interference; real dimmers add an LC filter.';
        else md = device === 'triac' ? '**Full-wave phase control.** The triac blocks until the gate pulse at α, then conducts to the end of the half-cycle — in both directions. The lamp sees the shaded part of the wave; its power is the RMS of that, not the average.' : '**Half-wave control with an SCR.** The SCR can only conduct when its anode is positive, so the negative half-cycles are lost and the maximum power is half of full. The load also gets a DC component (the average voltage).';
        if (mode === 'diac' && band !== 'off') md += ' The pot and capacitor make $V_C$ lag the line voltage; the diac snaps on when $V_C$ reaches about ±' + VBO + ' V and dumps a pulse into the gate.';
        ctx.note(md);
      }

      const roA = ctx.readout('Firing angle α', { color: 'var(--c-warn)' });
      const roC = ctx.readout('Conduction angle');
      const roV = ctx.readout('Load V (RMS)', { color: 'var(--c-good)' });
      const roP = ctx.readout('Lamp power');
      const roAvg = ctx.readout('Load V (average)');
      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        tNow += dt || 0;
        const theta = (tNow * Math.PI * 0.9) % (4 * Math.PI); // slowed: about 2.2 s per line cycle
        if (dt && conducting(theta)) ph += 50 * dt;
        const L = layout(c.W, c.H);
        c.clear();
        drawCircuit(T, L.circ, theta);
        drawWave(T, L.wave, theta);
        drawPower(T, L.pow);
        roA.set(op.alpha >= 179.5 ? 'never fires' : op.alpha.toFixed(0) + '°');
        roC.set(op.conduction.toFixed(0) + '°');
        roV.set(op.VloadRms.toFixed(0) + ' V');
        roP.set(op.P.toFixed(0) + ' W (' + (op.Pfrac * 100).toFixed(0) + '%)');
        roAvg.set(device === 'scr' ? op.Vavg.toFixed(0) + ' V' : '0 V (symmetric)');
        narrate();
      });
      ctx.playbar(loop, { reset: () => { tNow = 0; } });
      const selM = ctx.select({ label: 'AC line', options: [['120', '120 V, 60 Hz'], ['230', '230 V, 50 Hz']], value: mains, onChange: (v) => { mains = v; update(); loop.redraw(); } });
      const segD = ctx.segmented({ label: 'Device', options: [['triac', 'Triac'], ['scr', 'SCR']], value: device, onChange: (v) => { device = v; update(); loop.redraw(); } });
      const segT = ctx.segmented({ label: 'Trigger', options: [['angle', 'Set angle'], ['diac', 'Dimmer knob (RC + diac)']], value: mode, onChange: (v) => { mode = v; showCtl(); update(); loop.redraw(); } });
      const slA = ctx.slider({ label: 'Firing angle α', min: 0, max: 180, step: 1, value: alphaSet, fmt: (v) => v.toFixed(0) + '°', onInput: (v) => { alphaSet = v; update(); loop.redraw(); } });
      const slR = ctx.slider({ label: 'Dimmer pot', min: 0, max: 470, step: 5, value: Rpot / 1000, fmt: (v) => v.toFixed(0) + ' kΩ', onInput: (v) => { Rpot = v * 1000; update(); loop.redraw(); } });
      function showCtl() {
        slA.style.display = mode === 'angle' ? '' : 'none';
        slR.style.display = mode === 'diac' ? '' : 'none';
      }
      showCtl();
      update();
      return {
        state,
        set(p) {
          if (p.mains && MAINS[p.mains]) { mains = String(p.mains); selM.input.value = mains; }
          if (p.device) { device = p.device === 'scr' ? 'scr' : 'triac'; segD.set(device); }
          if (p.mode) { mode = p.mode === 'diac' ? 'diac' : 'angle'; segT.set(mode); showCtl(); }
          if (p.alpha != null) { alphaSet = U.clamp(Number(p.alpha), 0, 180); slA.set(alphaSet); }
          if (p.Rpot != null) { Rpot = U.clamp(Number(p.Rpot), 0, 470000); slR.set(Rpot / 1000); }
          update();
          loop.redraw();
        },
      };
    },
  });
})();
