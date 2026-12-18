/* Conductors, sources and meters — interactive: switch-explorer
 * Poles and throws made visible: SPST, SPDT, DPST and DPDT switches, momentary push-buttons
 * (normally open and normally closed), two-way "stair" lighting and a DPDT motor-reversing circuit.
 * Click a switch on the drawing (or use the buttons) and see which lamps light and where current flows.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;

  const MODES = {
    spst: { name: 'SPST', title: 'SPST: single-pole, single-throw', poles: 1, throws: 1, terms: 2, action: 'maintained (stays where you put it)',
      note: 'The simplest switch: one moving contact (the **pole**) that either touches one fixed contact (the **throw**) or does not. ON or OFF — a light switch or a power switch.' },
    spdt: { name: 'SPDT', title: 'SPDT: single-pole, double-throw', poles: 1, throws: 2, terms: 3, action: 'maintained',
      note: 'One pole, two throws: the common terminal **C** is always connected to either **A** or **B**. It *changes over* one circuit between two others — here lamp 1 or lamp 2, never both.' },
    dpst: { name: 'DPST', title: 'DPST: double-pole, single-throw', poles: 2, throws: 1, terms: 4, action: 'maintained',
      note: 'Two separate contacts moved together (the dashed line is the mechanical link). Here it breaks **both** wires to the load at once, as the power switch of line-powered equipment does, so nothing downstream stays connected to the supply.' },
    dpdt: { name: 'DPDT', title: 'DPDT: double-pole, double-throw', poles: 2, throws: 2, terms: 6, action: 'maintained',
      note: 'Two SPDT switches in one body, operated together. Each pole changes over its own circuit: position A lights lamps L1 and L3, position B lamps L2 and L4. Six terminals.' },
    push: { name: 'Push-buttons', title: 'Momentary push-buttons: NO and NC', poles: 1, throws: 1, terms: 2, action: 'momentary (springs back when released)',
      note: 'A **normally open** (NO) button closes only while you press it; a **normally closed** (NC) button opens only while you press it. Press and hold a button on the drawing (or use the buttons below).' },
    stairs: { name: 'Two-way lighting', title: 'Two-way switching: one lamp, two SPDT switches', poles: 1, throws: 2, terms: 3, action: 'maintained',
      note: 'The classic stair-light circuit: two SPDT switches joined by two *strapper* wires. Flipping **either** switch changes the lamp. The lamp is on when both switches point the same way — an XNOR function.' },
    reverse: { name: 'Motor reversing', title: 'DPDT cross-wired to reverse a DC motor', poles: 2, throws: 2, terms: 6, action: 'maintained',
      note: 'The throws are cross-connected, so the DPDT swaps which motor terminal gets + and which gets −. Reversing the current through a permanent-magnet DC motor reverses its direction.' },
  };

  EL.sim('switch-explorer', {
    title: 'Switch explorer: poles and throws',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'basics',
    description: 'Flip SPST, SPDT, DPST and DPDT switches, press NO and NC push-buttons, wire two-way stair lighting and reverse a motor — and see which lamps light and where the current goes.',
    howto:
      '* Choose a **circuit**. Click a switch on the drawing to flip it, or use the buttons under the stage.\n' +
      '* **Poles** = how many separate circuits the switch controls (moving contacts). **Throws** = how many positions each pole can connect to.\n' +
      '* Push-buttons are momentary: press and hold them.\n' +
      '* The moving marks show the current path in every closed loop.',
    defaults: { mode: 'spdt' },
    create(root, params, ctx) {
      const K = EL.b2Kit;
      const c = ctx.canvas({ height: (w) => (w < 620 ? Math.round((Math.min(w, 430) * 440) / 340) : Math.min(440, Math.round((w * 380) / 760))) });
      const g = c.g;
      let mode = MODES[params.mode] ? params.mode : 'spdt';
      let s1 = 0;
      let s2 = 0;
      let pb1 = false;
      let pb2 = false;
      let phase = 0;
      let hits = [];
      let fit = null;
      let res = { lamps: [], paths: [], motor: 0 };

      /* ------------------------------------------------------------ drawing helpers */
      function term(x, y) {
        const T = ctx.theme();
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = T.wire;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x, y, 3.6, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
      }
      function lever(x1, y1, x2, y2) {
        const T = ctx.theme();
        g.save();
        g.strokeStyle = T.ink;
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.stroke();
        g.restore();
      }
      function link(x1, y1, x2, y2) {
        const T = ctx.theme();
        g.save();
        g.strokeStyle = T.muted;
        g.lineWidth = 1.6;
        g.setLineDash([5, 4]);
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.stroke();
        g.restore();
      }
      /* For the multimeter: the switches are drawn by hand, so the wires carry their potentials above the
       * battery's − terminal (VB on the + side; 0 V on a lamp's far side; none on a wire left floating).
       * Each lamp gives its voltage, current and resistance (a 9 V, 150 mA lamp), each contact is recorded
       * as a switch with its current (so it reads 0 Ω closed and open-circuit when open), and the battery
       * gives the total. */
      const VB = 9;
      const RLAMP = 60;
      const IL = VB / RLAMP;
      const IM = 0.3; // the motor's running current
      const W = (pts, v) => D.wire(g, pts, { v });
      const contact = (x1, y1, x2, y2, closed, i) => D.meterPart(g, 'switch', x1, y1, x2, y2, { closed: !!closed, i: closed ? i || 0 : 0 });
      function lamp(x, y, on, label, v) {
        const T = ctx.theme();
        D.lamp(g, x, y, 13, on ? 1 : 0, { v, i: on ? IL : 0, ohms: RLAMP });
        if (label) D.label(g, label, x, y - 24, { align: 'center', size: 11, bold: true, color: on ? T.ink : T.muted });
      }
      /** Horizontal lamp inline between x1 and x2 at row y. On: its left end is at VB, else at 0 V. */
      function lampRow(x1, x2, y, xl, on, label) {
        W([[x1, y], [xl - 13, y]], on ? VB : 0);
        W([[xl + 13, y], [x2, y]], 0);
        lamp(xl, y, on, label, on ? VB : 0);
      }
      /** I: the current the battery delivers. */
      function battery(x, yTop, yBot, I) {
        const T = ctx.theme();
        const m = (yTop + yBot) / 2;
        W([[x, yTop], [x, m - 14]], VB);
        W([[x, m + 14], [x, yBot]], 0);
        D.battery(g, x, m - 14, x, m + 14, { cells: 2, volts: VB, i: -I });
        D.label(g, '9 V', x - 14, m - 26, { align: 'right', size: 11.5, bold: true, color: T.muted });
        return { top: m - 14, bot: m + 14 };
      }
      /** SPDT: common at (cx,cy), throws at (cx + dir·L, cy ∓ d). pos 0 → A (upper), 1 → B (lower).
       * i: the current flowing from the common out through the closed throw (negative: into the common). */
      function spdt(cx, cy, dir, pos, L, d, names, i) {
        const T = ctx.theme();
        const A = [cx + dir * L, cy - d];
        const B = [cx + dir * L, cy + d];
        contact(cx, cy, A[0], A[1], !pos, i);
        contact(cx, cy, B[0], B[1], !!pos, i);
        const tip = pos ? [B[0] - dir * 4, B[1] - 2] : [A[0] - dir * 4, A[1] + 2];
        lever(cx, cy, tip[0], tip[1]);
        term(cx, cy);
        term(A[0], A[1]);
        term(B[0], B[1]);
        if (names !== false) {
          const nm = names || ['C', 'A', 'B'];
          D.label(g, nm[0], cx - dir * 4, cy - 13, { align: 'center', size: 10.5, bold: true, color: T.muted });
          D.label(g, nm[1], A[0] + dir * 9, A[1] - 9, { align: 'center', size: 10.5, bold: true, color: pos ? T.muted : T.accent });
          D.label(g, nm[2], B[0] + dir * 9, B[1] + 10, { align: 'center', size: 10.5, bold: true, color: pos ? T.accent : T.muted });
        }
        return { C: [cx, cy], A, B, mid: [(cx + tip[0]) / 2, (cy + tip[1]) / 2] };
      }
      /** SPST blade between x1 and x2 at row y. i: the current from x1 to x2 when it is closed. */
      function spst(x1, x2, y, closed, i) {
        contact(x1, y, x2, y, closed, i);
        const tip = closed ? [x2 - 3, y] : [x2 - 4, y - 18];
        lever(x1, y, tip[0], tip[1]);
        term(x1, y);
        term(x2, y);
        return { mid: [(x1 + tip[0]) / 2, (y + tip[1]) / 2] };
      }
      /** Push-button between x1 and x2 at row y. nc: normally closed. i: the current from x1 to x2 when closed. */
      function pushButton(x1, x2, y, nc, pressed, i) {
        const T = ctx.theme();
        term(x1, y);
        term(x2, y);
        const closed = nc ? !pressed : pressed;
        contact(x1, y, x2, y, closed, i);
        const by = nc ? (pressed ? y + 12 : y + 4) : pressed ? y - 4 : y - 12;
        g.save();
        g.strokeStyle = T.ink;
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x1 - 2, by);
        g.lineTo(x2 + 2, by);
        g.stroke();
        // plunger
        const px = (x1 + x2) / 2;
        const top = by - (nc ? 30 : 22) - (pressed ? 0 : 0);
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(px, by);
        g.lineTo(px, top);
        g.moveTo(px - 9, top);
        g.lineTo(px + 9, top);
        g.stroke();
        g.restore();
        if (pressed) D.arrow(g, px + 18, top - 12, px + 18, top + 4, { color: T.accent, width: 2, head: 7 });
        return { closed, box: [x1 - 8, top - 16, x2 - x1 + 16, by - top + 30] };
      }
      function motor(x, y, dir) {
        const T = ctx.theme();
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = T.wire;
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(x, y, 19, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
        D.label(g, 'M', x, y + 1, { align: 'center', bold: true, size: 15 });
        if (dir) {
          const a = ((dir * phase) / 22) % (Math.PI * 2);
          g.save();
          g.strokeStyle = T.accent;
          g.lineWidth = 2.4;
          g.beginPath();
          g.arc(x, y, 27, a, a + 1.6);
          g.stroke();
          const e = dir > 0 ? a + 1.6 : a;
          const tx = x + Math.cos(e) * 27;
          const ty = y + Math.sin(e) * 27;
          const tang = e + (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
          D.arrow(g, tx - Math.cos(tang) * 6, ty - Math.sin(tang) * 6, tx + Math.cos(tang) * 3, ty + Math.sin(tang) * 3, { color: T.accent, width: 2.4, head: 8 });
          g.restore();
          K.tag(g, dir > 0 ? 'clockwise' : 'counterclockwise', x + 38, y, { size: 10.5, bold: true, color: T.accent });
        } else K.tag(g, 'stopped', x + 38, y, { size: 10.5, color: T.muted });
      }
      /** A horizontal wire that hops over the vertical wires at xs. v: its potential, for the multimeter. */
      function hopWire(x1, x2, y, xs, v) {
        const T = ctx.theme();
        D.meterWire(g, [[x1, y], [x2, y]], { v });
        const lo = Math.min(x1, x2);
        const hi = Math.max(x1, x2);
        const cross = xs.filter((x) => x > lo + 6 && x < hi - 6).sort((a, b) => a - b);
        let x = lo;
        g.save();
        g.strokeStyle = T.wire;
        g.lineWidth = 2.5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x, y);
        cross.forEach((cx) => {
          g.lineTo(cx - 6, y);
          g.arc(cx, y, 6, Math.PI, 0, false);
        });
        g.lineTo(hi, y);
        g.stroke();
        g.restore();
      }
      const hit = (x, y, w, h, fn) => hits.push({ x, y, w, h, fn });

      /* ------------------------------------------------------------ circuits */
      function drawSPST(b) {
        const xB = b.x + 34, yT = b.y + b.h * 0.2, yBot = b.y + b.h * 0.88;
        const x1 = b.x + b.w * 0.32, x2 = x1 + 52;
        const xL = b.x + b.w * 0.66, xR = b.x + b.w - 28;
        const bt = battery(xB, yT, yBot, s1 ? IL : 0);
        W([[xB, yT], [x1, yT]], VB);
        const sw = spst(x1, x2, yT, s1 === 1, IL);
        lampRow(x2, xR, yT, xL, s1 === 1, 'lamp');
        W([[xR, yT], [xR, yBot], [xB, yBot]], 0);
        D.label(g, 'S1', (x1 + x2) / 2, yT + 18, { align: 'center', size: 11, bold: true });
        hit(x1 - 10, yT - 34, x2 - x1 + 20, 56, () => (s1 = 1 - s1));
        return { lamps: [s1 === 1], names: ['the lamp'], paths: s1 ? [[[xB, bt.top], [xB, yT], [xR, yT], [xR, yBot], [xB, yBot], [xB, bt.bot]]] : [], motor: 0, focus: sw.mid };
      }

      function drawSPDT(b) {
        const xB = b.x + 34, xS = b.x + b.w * 0.3, L = 52, d = 26;
        const yC = b.y + b.h * 0.3, yBot = b.y + b.h * 0.88;
        const xL = b.x + b.w * 0.68, xR = b.x + b.w - 28;
        const bt = battery(xB, yC, yBot, IL);
        W([[xB, yC], [xS, yC]], VB);
        const sw = spdt(xS, yC, 1, s1, L, d, null, IL);
        lampRow(sw.A[0], xR, sw.A[1], xL, s1 === 0, 'lamp 1');
        lampRow(sw.B[0], xR, sw.B[1], xL, s1 === 1, 'lamp 2');
        W([[xR, sw.A[1]], [xR, yBot], [xB, yBot]], 0);
        D.dot(g, xR, sw.B[1], 3.4);
        D.label(g, 'S1', xS + L / 2, yC + d + 26, { align: 'center', size: 11, bold: true });
        hit(xS - 10, yC - d - 20, L + 26, 2 * d + 40, () => (s1 = 1 - s1));
        const row = s1 ? sw.B : sw.A;
        return { lamps: [s1 === 0, s1 === 1], paths: [[[xB, bt.top], [xB, yC], [xS, yC], row, [xR, row[1]], [xR, yBot], [xB, yBot], [xB, bt.bot]]], motor: 0 };
      }

      function drawDPST(b) {
        const xB = b.x + 34, yT = b.y + b.h * 0.2, yBot = b.y + b.h * 0.88;
        const x1 = b.x + b.w * 0.34, x2 = x1 + 52;
        const xR = b.x + b.w - 44;
        const bt = battery(xB, yT, yBot, s1 ? IL : 0);
        W([[xB, yT], [x1, yT]], VB);
        W([[xB, yBot], [x1, yBot]], 0);
        const a = spst(x1, x2, yT, s1 === 1, IL);
        const c2 = spst(x1, x2, yBot, s1 === 1, -IL); // the return current flows back toward the battery
        link(a.mid[0], a.mid[1], c2.mid[0], c2.mid[1]);
        const yM = (yT + yBot) / 2;
        // switched off, the load is cut from both supply wires: it floats
        W([[x2, yT], [xR, yT], [xR, yM - 13]], s1 === 1 ? VB : undefined);
        W([[xR, yM + 13], [xR, yBot], [x2, yBot]], s1 === 1 ? 0 : undefined);
        lamp(xR, yM, s1 === 1, '', s1 === 1 ? VB : 0);
        const T = ctx.theme();
        D.label(g, 'load', xR + 20, yM, { size: 11, bold: true, color: T.muted });
        D.label(g, 'pole 1', x2 + 8, yT + 14, { size: 10.5, color: T.muted });
        D.label(g, 'pole 2', x2 + 8, yBot - 14, { size: 10.5, color: T.muted });
        hit(x1 - 10, yT - 34, x2 - x1 + 20, yBot - yT + 60, () => (s1 = 1 - s1));
        return { lamps: [s1 === 1], names: ['the load'], paths: s1 ? [[[xB, bt.top], [xB, yT], [xR, yT], [xR, yBot], [xB, yBot], [xB, bt.bot]]] : [], motor: 0 };
      }

      function drawDPDT(b) {
        const xB = b.x + 34, xS = b.x + b.w * 0.32, L = 50, d = 20;
        const y1 = b.y + b.h * 0.24, y2 = b.y + b.h * 0.62, yBot = b.y + b.h * 0.92;
        const xL = b.x + b.w * 0.7, xR = b.x + b.w - 26;
        const xBus = xS - 26;
        const bt = battery(xB, y1, yBot, 2 * IL);
        W([[xB, y1], [xS, y1]], VB);
        W([[xBus, y1], [xBus, y2], [xS, y2]], VB);
        D.dot(g, xBus, y1, 3.4);
        const p1 = spdt(xS, y1, 1, s1, L, d, ['C1', 'A1', 'B1'], IL);
        const p2 = spdt(xS, y2, 1, s1, L, d, ['C2', 'A2', 'B2'], IL);
        link(p1.mid[0], p1.mid[1], p2.mid[0], p2.mid[1]);
        lampRow(p1.A[0], xR, p1.A[1], xL, s1 === 0, '');
        lampRow(p1.B[0], xR, p1.B[1], xL, s1 === 1, '');
        lampRow(p2.A[0], xR, p2.A[1], xL, s1 === 0, '');
        lampRow(p2.B[0], xR, p2.B[1], xL, s1 === 1, '');
        const T = ctx.theme();
        [[p1.A, '1'], [p1.B, '2'], [p2.A, '3'], [p2.B, '4']].forEach(([p, n]) => K.tag(g, 'L' + n, xL + 16, p[1] - 13, { size: 10.5, bold: true, color: T.muted }));
        W([[xR, p1.A[1]], [xR, yBot], [xB, yBot]], 0);
        [p1.B[1], p2.A[1]].forEach((y) => D.dot(g, xR, y, 3.4));
        D.dot(g, xR, p2.B[1], 3.4);
        hit(xS - 10, y1 - d - 20, L + 26, y2 - y1 + 2 * d + 40, () => (s1 = 1 - s1));
        const r1 = s1 ? p1.B : p1.A;
        const r2 = s1 ? p2.B : p2.A;
        return {
          lamps: [s1 === 0, s1 === 1, s1 === 0, s1 === 1],
          names: ['L1', 'L2', 'L3', 'L4'],
          paths: [
            [[xB, bt.top], [xB, y1], [xS, y1], r1, [xR, r1[1]], [xR, yBot], [xB, yBot], [xB, bt.bot]],
            [[xBus, y1], [xBus, y2], [xS, y2], r2, [xR, r2[1]], [xR, yBot - 1]],
          ],
          motor: 0,
        };
      }

      function drawPush(b) {
        const xB = b.x + 34, y1 = b.y + b.h * 0.3, y2 = b.y + b.h * 0.68, yBot = b.y + b.h * 0.9;
        const x1 = b.x + b.w * 0.3, x2 = x1 + 46;
        const xL = b.x + b.w * 0.68, xR = b.x + b.w - 28;
        const xBus = x1 - 30;
        const bt = battery(xB, y1, yBot, ((pb1 ? 1 : 0) + (pb2 ? 0 : 1)) * IL);
        W([[xB, y1], [x1, y1]], VB);
        W([[xBus, y1], [xBus, y2], [x1, y2]], VB);
        D.dot(g, xBus, y1, 3.4);
        const a = pushButton(x1, x2, y1, false, pb1, IL);
        const n = pushButton(x1, x2, y2, true, pb2, IL);
        lampRow(x2, xR, y1, xL, a.closed, 'lamp 1');
        lampRow(x2, xR, y2, xL, n.closed, 'lamp 2');
        W([[xR, y1], [xR, yBot], [xB, yBot]], 0);
        D.dot(g, xR, y2, 3.4);
        const T = ctx.theme();
        D.label(g, 'PB1 · NO', (x1 + x2) / 2, y1 + 20, { align: 'center', size: 10.5, bold: true, color: T.muted });
        D.label(g, 'PB2 · NC', (x1 + x2) / 2, y2 + 26, { align: 'center', size: 10.5, bold: true, color: T.muted });
        hits.push({ x: a.box[0], y: a.box[1], w: a.box[2], h: a.box[3], press: 1 });
        hits.push({ x: n.box[0], y: n.box[1], w: n.box[2], h: n.box[3], press: 2 });
        const paths = [];
        if (a.closed) paths.push([[xB, bt.top], [xB, y1], [xR, y1], [xR, yBot], [xB, yBot], [xB, bt.bot]]);
        else if (n.closed) paths.push([[xB, bt.top], [xB, y1], [xBus, y1]], [[xR, y2], [xR, yBot], [xB, yBot], [xB, bt.bot]]);
        if (n.closed) paths.push([[xBus, y1], [xBus, y2], [xR, y2], [xR, yBot - 1]]);
        return { lamps: [a.closed, n.closed], paths, motor: 0 };
      }

      function drawStairs(b) {
        const xB = b.x + 30, yC = b.y + b.h * 0.3, yBot = b.y + b.h * 0.88, L = 46, d = 24;
        const xS1 = b.x + b.w * 0.2, xS2 = b.x + b.w * 0.66;
        const xL = b.x + b.w - 52, xR = b.x + b.w - 24;
        const on = s1 === s2;
        const bt = battery(xB, yC, yBot, on ? IL : 0);
        W([[xB, yC], [xS1, yC]], VB);
        // the current leaves S1's common and enters S2's
        const a = spdt(xS1, yC, 1, s1, L, d, ['', 'A', 'B'], on ? IL : 0);
        const bb = spdt(xS2, yC, -1, s2, L, d, ['', 'A', 'B'], on ? -IL : 0);
        // a strapper is at VB when S1 feeds it, at the lamp's potential when only S2 takes it, else floating
        const strap = (k) => (s1 === k ? VB : s2 === k ? (on ? VB : 0) : undefined);
        W([a.A, bb.A], strap(0));
        W([a.B, bb.B], strap(1));
        const T = ctx.theme();
        D.label(g, 'strappers', (a.A[0] + bb.A[0]) / 2, yC, { align: 'center', size: 10.5, color: T.muted });
        W([[xS2, yC], [xL - 13, yC]], on ? VB : 0);
        W([[xL + 13, yC], [xR, yC], [xR, yBot], [xB, yBot]], 0);
        lamp(xL, yC, on, 'lamp', on ? VB : 0);
        D.label(g, 'S1 (downstairs)', xS1 + L / 2, yC + d + 26, { align: 'center', size: 10.5, bold: true });
        D.label(g, 'S2 (upstairs)', xS2 - L / 2, yC + d + 26, { align: 'center', size: 10.5, bold: true });
        hit(xS1 - 10, yC - d - 20, L + 26, 2 * d + 40, () => (s1 = 1 - s1));
        hit(xS2 - L - 16, yC - d - 20, L + 26, 2 * d + 40, () => (s2 = 1 - s2));
        const r1 = s1 ? a.B : a.A;
        const r2 = s2 ? bb.B : bb.A;
        return { lamps: [on], names: ['the lamp'], paths: on ? [[[xB, bt.top], [xB, yC], [xS1, yC], r1, r2, [xS2, yC], [xR, yC], [xR, yBot], [xB, yBot], [xB, bt.bot]]] : [], motor: 0 };
      }

      function drawReverse(b) {
        const T = ctx.theme();
        const xM = b.x + 40;
        const xC = b.x + b.w * 0.36;
        const L = 48, d = 18;
        const xT = xC + L;
        const xP = xT + Math.max(36, b.w * 0.12);
        const xN = xP + Math.max(36, b.w * 0.12);
        const y1 = b.y + b.h * 0.2, y2 = b.y + b.h * 0.6, yBat = b.y + b.h * 0.84;
        // motor between the two commons
        const yMm = (y1 + y2) / 2;
        // position A puts the + bus on C1 and the − bus on C2; position B the other way round
        W([[xC, y1], [xM, y1], [xM, yMm - 19]], s1 ? 0 : VB);
        W([[xC, y2], [xM, y2], [xM, yMm + 19]], s1 ? VB : 0);
        // position A: the current comes in at A1, through the motor from C1 to C2 and out at A2; position B the other way
        const p1 = spdt(xC, y1, 1, s1, L, d, ['C1', 'A1', 'B1'], s1 ? IM : -IM);
        const p2 = spdt(xC, y2, 1, s1, L, d, ['C2', 'A2', 'B2'], s1 ? -IM : IM);
        // the motor is painted by hand: tell the multimeter what its two leads carry
        D.meterPin(g, xM, yMm - 19, { i: s1 ? IM : -IM });
        D.meterPin(g, xM, yMm + 19, { i: s1 ? -IM : IM });
        link(p1.mid[0], p1.mid[1], p2.mid[0], p2.mid[1]);
        // + bus joins A1 and B2; − bus joins B1 and A2
        W([[p1.A[0], p1.A[1]], [xP, p1.A[1]], [xP, p2.B[1]], [p2.B[0], p2.B[1]]], VB);
        hopWire(p1.B[0], xN, p1.B[1], [xP], 0);
        hopWire(p2.A[0], xN, p2.A[1], [xP], 0);
        W([[xN, p1.B[1]], [xN, yBat]], 0);
        W([[xP, p2.B[1]], [xP, yBat], [(xP + xN) / 2 - 14, yBat]], VB);
        W([[(xP + xN) / 2 + 14, yBat], [xN, yBat]], 0);
        D.battery(g, (xP + xN) / 2 - 14, yBat, (xP + xN) / 2 + 14, yBat, { cells: 2, volts: VB, i: -IM });
        D.label(g, '+ bus', xP - 6, (y1 + y2) / 2, { align: 'right', size: 10.5, color: T.pos, bold: true });
        D.label(g, '− bus', xN + 6, (y1 + y2) / 2, { size: 10.5, color: T.neg, bold: true });
        D.label(g, '9 V', (xP + xN) / 2, yBat + 24, { align: 'center', size: 11, bold: true, color: T.muted });
        D.dot(g, xN, p2.A[1], 3.4);
        const dir = s1 ? -1 : 1;
        motor(xM, yMm, dir);
        hit(xC - 10, y1 - d - 20, L + 26, y2 - y1 + 2 * d + 40, () => (s1 = 1 - s1));
        const bm = (xP + xN) / 2;
        // two pieces, to and from the motor, so the markers do not run across its symbol
        const paths = s1 === 0
          ? [[[bm - 14, yBat], [xP, yBat], [xP, p1.A[1]], p1.A, [xC, y1], [xM, y1], [xM, yMm - 19]], [[xM, yMm + 19], [xM, y2], [xC, y2], p2.A, [xN, p2.A[1]], [xN, yBat], [bm + 14, yBat]]]
          : [[[bm - 14, yBat], [xP, yBat], [xP, p2.B[1]], p2.B, [xC, y2], [xM, y2], [xM, yMm + 19]], [[xM, yMm - 19], [xM, y1], [xC, y1], p1.B, [xN, p1.B[1]], [xN, yBat], [bm + 14, yBat]]];
        return { lamps: [], paths, motor: dir };
      }

      const DRAW = { spst: drawSPST, spdt: drawSPDT, dpst: drawDPST, dpdt: drawDPDT, push: drawPush, stairs: drawStairs, reverse: drawReverse };

      /* ------------------------------------------------------------ frame */
      function layout() {
        if (c.W >= 620) return { VW: 760, VH: 380, head: { x: 10, y: 8, w: 740, h: 46 }, box: { x: 30, y: 64, w: 700, h: 300 } };
        return { VW: 340, VH: 440, head: { x: 4, y: 6, w: 332, h: 62 }, box: { x: 8, y: 80, w: 324, h: 350 } };
      }
      function frame(dt) {
        const T = ctx.theme();
        phase += dt * 60;
        const L = layout();
        fit = K.fit(c, L.VW, L.VH);
        c.clear();
        g.save();
        g.translate(fit.ox, fit.oy);
        g.scale(fit.s, fit.s);
        const M = MODES[mode];
        K.panel(g, L.head.x, L.head.y, L.head.w, L.head.h, '');
        D.label(g, M.title, L.head.x + 12, L.head.y + 16, { size: 13, bold: true });
        const info = 'poles: ' + M.poles + '   throws: ' + M.throws + '   terminals: ' + M.terms + (mode === 'stairs' ? ' each' : '');
        D.label(g, info, L.head.x + 12, L.head.y + 34, { size: 11.5, color: T.muted, mono: true });
        if (L.VW < 500) D.label(g, M.action, L.head.x + 12, L.head.y + 51, { size: 11, color: T.muted });
        else D.label(g, M.action, L.head.x + L.head.w - 12, L.head.y + 34, { size: 11, color: T.muted, align: 'right' });
        hits = [];
        res = DRAW[mode](L.box);
        res.paths.forEach((p) => D.flow(g, p, phase, { spacing: 24 }));
        const hint = mode === 'push' ? 'press and hold a button' : 'click the switch to flip it';
        D.label(g, hint, L.box.x + L.box.w / 2, L.box.y + L.box.h - 2, { align: 'center', size: 11, color: T.muted });
        g.restore();
        // name the lamps as the drawing does (lamp 1 and lamp 2, L1 to L4, the lamp, the load)
        const lit = res.lamps.map((x, i) => (x ? (res.names && res.names[i]) || 'lamp ' + (i + 1) : null)).filter(Boolean);
        roL.set(res.lamps.length ? (lit.length ? lit.join(', ') : 'none') : '—');
        roP.set(mode === 'reverse' ? (s1 ? 'B: motor counterclockwise' : 'A: motor clockwise') : positionText());
        ctx.emit(state());
      }
      function positionText() {
        if (mode === 'spst' || mode === 'dpst') return s1 ? 'closed (ON)' : 'open (OFF)';
        if (mode === 'push') return (pb1 ? 'PB1 pressed' : 'PB1 released') + ', ' + (pb2 ? 'PB2 pressed' : 'PB2 released');
        if (mode === 'stairs') return 'S1 ' + (s1 ? 'B' : 'A') + ', S2 ' + (s2 ? 'B' : 'A');
        return s1 ? 'B' : 'A';
      }

      const loop = ctx.loop((dt) => frame(dt));
      ctx.playbar(loop, { reset: () => { s1 = 0; s2 = 0; pb1 = false; pb2 = false; } });

      /* ------------------------------------------------------------ input */
      function hitAt(e) {
        if (!fit) return null;
        const p = fit.toV(c.pos(e));
        return hits.find((h) => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) || null;
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const h = hitAt(e);
        if (!h) return;
        e.preventDefault();
        if (h.press === 1) pb1 = true;
        else if (h.press === 2) pb2 = true;
        else if (h.fn) h.fn();
        try { c.cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        loop.redraw();
        narrate();
      });
      const release = () => {
        if (pb1 || pb2) {
          pb1 = false;
          pb2 = false;
          loop.redraw();
          narrate();
        }
      };
      c.cv.addEventListener('pointerup', release);
      c.cv.addEventListener('pointercancel', release);
      c.cv.addEventListener('pointermove', (e) => (c.cv.style.cursor = hitAt(e) ? 'pointer' : 'default'));

      const selM = ctx.select({ label: 'Circuit', options: Object.keys(MODES).map((k) => [k, MODES[k].name]), value: mode, onChange: (v) => setMode(v) });
      const bFlip = ctx.button('Flip switch', () => { s1 = 1 - s1; loop.redraw(); narrate(); }, 'small');
      const bFlip2 = ctx.button('Flip S2', () => { s2 = 1 - s2; loop.redraw(); narrate(); }, 'small');
      function holdButton(label, which) {
        const b = ctx.button(label, () => {}, 'small');
        const on = (v) => {
          if (which === 1) pb1 = v;
          else pb2 = v;
          loop.redraw();
          narrate();
        };
        b.addEventListener('pointerdown', () => on(true));
        ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => on(false)));
        b.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); on(true); } });
        b.addEventListener('keyup', () => on(false));
        return b;
      }
      const bP1 = holdButton('Hold PB1 (NO)', 1);
      const bP2 = holdButton('Hold PB2 (NC)', 2);
      const roP = ctx.readout('Position');
      const roL = ctx.readout('Lamps lit');

      function syncControls() {
        bFlip.style.display = mode === 'push' ? 'none' : '';
        bFlip.querySelector('span').textContent = mode === 'stairs' ? 'Flip S1' : 'Flip switch';
        bFlip2.style.display = mode === 'stairs' ? '' : 'none';
        bP1.style.display = mode === 'push' ? '' : 'none';
        bP2.style.display = mode === 'push' ? '' : 'none';
      }
      function setMode(v) {
        mode = MODES[v] ? v : 'spdt';
        selM.input.value = mode;
        s1 = 0;
        s2 = 0;
        pb1 = false;
        pb2 = false;
        syncControls();
        loop.redraw();
        narrate();
      }
      let lastNote = '';
      function narrate() {
        const M = MODES[mode];
        let md = M.note;
        if (mode === 'stairs') md += ' Right now: S1 at **' + (s1 ? 'B' : 'A') + '**, S2 at **' + (s2 ? 'B' : 'A') + '**, so the lamp is **' + (s1 === s2 ? 'on' : 'off') + '**.';
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }
      syncControls();
      narrate();

      function state() {
        return { mode, s1, s2, pb1, pb2, lamps: (res.lamps || []).slice(), lit: (res.lamps || []).filter(Boolean).length, motor: res.motor || 0 };
      }
      return {
        state,
        set(p) {
          if (p.mode) setMode(p.mode);
          if (p.s1 != null) s1 = p.s1 ? 1 : 0;
          if (p.s2 != null) s2 = p.s2 ? 1 : 0;
          if (p.pb1 != null) pb1 = !!p.pb1;
          if (p.pb2 != null) pb2 = !!p.pb2;
          loop.redraw();
          narrate();
        },
        destroy() {},
      };
    },
  });
})();
