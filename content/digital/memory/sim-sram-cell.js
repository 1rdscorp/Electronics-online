/* Sim: sram-cell-inside (animation) — the six-transistor SRAM cell at transistor level, with its two
 * bit lines, the precharge transistors, the write drivers and the sense amplifier. Node voltages come
 * from a small conductance model (each transistor is a voltage-controlled conductance), integrated in
 * time, so the read signal on the bit lines grows slowly, the stored 0 node bumps up a little during a
 * read, and a write flips the cell only because the access transistor beats the weak pull-up PMOS.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const M = EL.memKit;

  const VDD = 1.0;
  const VT = 0.3;
  // relative strengths: pull-down > access > pull-up (cell ratio and pull-up ratio)
  const KN = 1.2, KA = 0.42, KP = 0.16;
  const C_NODE = 0.05, C_BL = 3.0; // the bit line is long: much larger capacitance than a cell node
  const G_PRE = 15, G_DRV = 10, G_SA = 6; // precharge is strong: the bit lines are back at V_DD before a cycle ends
  const on = (x) => Math.max(0, Math.min(1, (x - VT) / (VDD - VT)));
  const SEQ = {
    read: { end: 4.4, ev: [[0.5, { pre: 0 }], [1.0, { wl: 1 }], [2.2, { sae: 1 }], [3.0, { wl: 0 }], [3.4, { sae: 0, pre: 1 }]] },
    write: { end: 4.0, ev: [[0.5, { pre: 0, we: 1 }], [1.0, { wl: 1 }], [2.6, { wl: 0 }], [2.9, { we: 0, pre: 1 }]] },
  };
  const STEPS = {
    read: ['Hold', 'Precharge off', 'Word line up: bit lines split', 'Sense amplifier fires', 'Word line down', 'Precharge again'],
    write: ['Hold', 'Write drivers on', 'Word line up: the cell flips', 'Word line down', 'Drivers off, precharge'],
  };

  EL.sim('sram-cell-inside', {
    title: 'Inside a six-transistor SRAM cell',
    kind: 'animation',
    category: 'digital',
    subcategory: 'memory',
    description: 'Two cross-coupled CMOS inverters and two access transistors, at transistor level. Watch a read — precharge, word line, a small split between the bit lines, the sense amplifier firing — and a write, where the drivers overpower the cell and flip it.',
    howto:
      '* The cell is a **latch**: inverter P1/N1 makes $Q$, inverter P2/N2 makes $\\overline{Q}$, and each drives the other’s input. The **access transistors** A1 and A2 connect the nodes to the bit lines BL and $\\overline{BL}$ only while the **word line** WL is high.\n' +
      '* Press **Read**: the bit lines are precharged to $V_{DD}$, WL rises, the side that stores 0 slowly pulls its bit line down, and the **sense amplifier** fires once the difference is about 0.1 V.\n' +
      '* Press **Write 0** or **Write 1**: the write drivers force the bit lines, WL rises, and the access transistor drags the stored 1 node below the inverter’s switching point — the feedback does the rest.\n' +
      '* Turn on **Step by step** to stop after each step (then press **Next step**). The traces below show WL, both bit lines, both cell nodes and the sense-amplifier enable on a nanosecond scale.\n' +
      '* Colors: wires and nodes are colored by their voltage, from low to high; a conducting transistor has a bright solid channel; moving dots show current.',
    defaults: { stored: 1, auto: true },
    create(root, params, ctx) {
      let Q = params.stored === 0 ? 0 : VDD;
      let Qb = VDD - Q;
      let BL = VDD, BLb = VDD;
      let wl = 0, wlT = 0, pre = 1, we = 0, sae = 0, data = 0;
      let saOut = null; // decision of the sense amp
      let op = null; // {kind, t, next (event index), d}
      let hist = [];
      let lastRead = null;
      let reads = 0, writes = 0, flips = 0;
      let maxDV = 0, dvAtSense = null, minNode = null;
      let auto = params.auto !== false;
      let autoIdx = 0, autoWait = 0.6;
      let stepMode = false, held = false;
      let flowPh = 0;
      let iA1 = 0, iA2 = 0;
      const say = K.narrator(ctx);
      const stored = () => (Q > Qb ? 1 : 0);

      /* ---------------------------------------------------------------- physics */
      function sim(dt) {
        const n = Math.max(1, Math.ceil(dt / 0.002));
        const h = dt / n;
        for (let i = 0; i < n; i++) {
          wl += (wlT - wl) * Math.min(1, h / 0.12);
          const gA = KA * wl;
          const gP1 = KP * on(VDD - Qb), gN1 = KN * on(Qb);
          const gP2 = KP * on(VDD - Q), gN2 = KN * on(Q);
          iA1 = gA * (BL - Q);
          iA2 = gA * (BLb - Qb);
          const dQ = (gP1 * (VDD - Q) - gN1 * Q + iA1) / C_NODE;
          const dQb = (gP2 * (VDD - Qb) - gN2 * Qb + iA2) / C_NODE;
          let dBL = -iA1, dBLb = -iA2;
          if (pre) {
            dBL += G_PRE * (VDD - BL);
            dBLb += G_PRE * (VDD - BLb);
          }
          if (we) {
            const tBL = data ? VDD : 0;
            dBL += G_DRV * (tBL - BL);
            dBLb += G_DRV * (VDD - tBL - BLb);
          }
          if (sae && saOut != null) {
            dBL += G_SA * ((saOut ? VDD : 0) - BL);
            dBLb += G_SA * ((saOut ? 0 : VDD) - BLb);
          }
          Q = Math.max(0, Math.min(VDD, Q + dQ * h));
          Qb = Math.max(0, Math.min(VDD, Qb + dQb * h));
          BL = Math.max(0, Math.min(VDD, BL + (dBL / C_BL) * h));
          BLb = Math.max(0, Math.min(VDD, BLb + (dBLb / C_BL) * h));
        }
      }
      function apply(e) {
        if (e.pre != null) pre = e.pre;
        if (e.we != null) we = e.we;
        if (e.wl != null) wlT = e.wl;
        if (e.sae != null) {
          if (e.sae && !sae) {
            saOut = BL > BLb ? 1 : 0;
            dvAtSense = Math.abs(BL - BLb);
          }
          sae = e.sae;
        }
      }

      function start(kind, d) {
        if (op) finishOp();
        op = { kind, t: 0, next: 0, d: d ? 1 : 0, startStored: stored() };
        data = op.d;
        hist = [];
        maxDV = 0;
        dvAtSense = null;
        minNode = null;
        saOut = null;
        held = false;
        record();
        if (!loop.running) {
          if (EL.settings.get('motion') === 'reduced' && !stepMode) {
            finishOp();
            loop.redraw();
          } else loop.play();
        }
      }
      function finishOp() {
        if (!op) return;
        // run the rest of the sequence at once
        const seq = SEQ[op.kind];
        while (op && op.t < seq.end) runTo(Math.min(seq.end + 0.001, op.t + 0.05), true);
      }
      function record() {
        if (!op) return;
        hist.push([op.t, wl, pre, BL, BLb, Q, Qb, sae, we]);
      }
      // advance the running operation to time tEnd (ns); stops at event boundaries in step mode
      function runTo(tEnd, force) {
        const seq = SEQ[op.kind];
        while (op && op.t < tEnd) {
          const nextEv = op.next < seq.ev.length ? seq.ev[op.next][0] : seq.end;
          const tStop = Math.min(tEnd, nextEv);
          const dt = Math.max(0, tStop - op.t);
          // sub-sample for the trace
          const nS = Math.max(1, Math.ceil(dt / 0.01));
          for (let i = 0; i < nS; i++) {
            sim(dt / nS);
            op.t += dt / nS;
            if (op.kind === 'read' && wl > 0.5 && !sae) maxDV = Math.max(maxDV, Math.abs(BL - BLb));
            if (op.kind === 'read' && wl > 0.2) minNode = Math.max(minNode || 0, Math.min(Q, Qb));
            record();
          }
          if (op.t >= nextEv - 1e-9) {
            if (op.next < seq.ev.length) {
              apply(seq.ev[op.next][1]);
              op.next++;
              if (stepMode && !force) {
                held = true;
                return;
              }
            } else {
              endOp();
              return;
            }
          }
        }
      }
      function endOp() {
        if (op.kind === 'read') {
          lastRead = saOut;
          reads++;
        } else {
          writes++;
          if (stored() !== op.startStored) flips++;
        }
        op.done = true;
        lastOp = op;
        op = null;
        held = false;
        ctx.emit(state());
      }
      let lastOp = null;
      const NS_PER_S = 1.1; // simulated nanoseconds per second of animation at 1×

      /* ---------------------------------------------------------------- layout */
      const GEO = {
        wide: { DW: 700, xBL: 112, xA1: 178, xQ: 262, xQb: 438, xA2: 522, xBLb: 588, drvL: 56, drvR: 644 },
        narrow: { DW: 470, xBL: 52, xA1: 104, xQ: 170, xQb: 300, xA2: 366, xBLb: 418, drvL: 22, drvR: 448 },
      };
      const DH = 470;
      const WAVE_H = 212;
      const geoFor = (W) => (W < 600 ? GEO.narrow : GEO.wide);
      const heightFor = (W) => {
        const G = geoFor(W);
        const s = Math.min(1.15, (W - 8) / G.DW);
        return Math.round(DH * s) + WAVE_H + 10;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      function draw() {
        const t = ctx.theme();
        c.clear();
        const W = c.W;
        const G = geoFor(W);
        const narrow = G === GEO.narrow;
        const F = K.fit(W, c.H - WAVE_H - 10, G.DW, DH, { max: 1.15, top: 0 });
        const s = F.s;
        const P = (x, y) => [F.X(x), F.Y(y)];
        const fs = (v) => Math.max(9.5, v * Math.min(1.1, s));
        const lw = (v) => v * Math.min(1.15, Math.max(0.8, s));
        const vc = (v) => M.vcol(v, VDD);
        const yV = 168, yG = 352, yNode = 260, yWL = 122, yTop = 46, yBot = 410;
        const { xBL, xBLb, xQ, xQb, xA1, xA2 } = G;
        const yQtap = yNode - 9, yQbtap = yNode + 9;

        /* rails */
        D.wire(g, [P(xQ - 30, yV), P(xQb + 30, yV)], { color: t.pos, width: lw(3) });
        D.label(g, 'V_{DD}', F.X(xQ - 36), F.Y(yV), { align: 'right', size: fs(12), bold: true, color: t.pos });
        D.wire(g, [P(xQ - 30, yG), P(xQb + 30, yG)], { color: t.wire, width: lw(3) });
        D.ground(g, F.X((xQ + xQb) / 2), F.Y(yG + 8));

        /* bit lines (colored by voltage) */
        D.wire(g, [P(xBL, yTop + 26), P(xBL, yBot)], { color: vc(BL), width: lw(3.4) });
        D.wire(g, [P(xBLb, yTop + 26), P(xBLb, yBot)], { color: vc(BLb), width: lw(3.4) });
        K.lbl(g, 'BL', F.X(xBL) - 8, F.Y(300), { align: 'right', size: fs(12.5), bold: true, color: t.digital });
        K.lbl(g, '~BL', F.X(xBLb) + 8, F.Y(300), { align: 'left', size: fs(12.5), bold: true, color: t.warn });
        D.label(g, BL.toFixed(2) + ' V', F.X(xBL) - 8, F.Y(317), { align: 'right', size: fs(10.5), mono: true, color: t.muted });
        D.label(g, BLb.toFixed(2) + ' V', F.X(xBLb) + 8, F.Y(317), { align: 'left', size: fs(10.5), mono: true, color: t.muted });

        /* precharge PMOS at the top of each bit line */
        D.wire(g, [P(xBL - 18, yTop - 26), P(xBLb + 18, yTop - 26)], { color: t.pos, width: lw(2.2) });
        D.label(g, 'V_{DD}', F.X(xBL - 22), F.Y(yTop - 26), { align: 'right', size: fs(10.5), bold: true, color: t.pos });
        const pa = M.mos(g, { x: F.X(xBL), y: F.Y(yTop), orient: 'v', len: 52 * s, type: 'p', on: pre, gateSide: 'right', lead: 8 });
        const pb = M.mos(g, { x: F.X(xBLb), y: F.Y(yTop), orient: 'v', len: 52 * s, type: 'p', on: pre, gateSide: 'left', lead: 8 });
        const preCol = pre ? t.low : t.high; // PRE̅ is active low
        D.wire(g, [pa.gate, pb.gate], { color: preCol, width: lw(1.8) });
        K.lbl(g, '~PRE = ' + (pre ? 0 : 1), F.X((xBL + xBLb) / 2), F.Y(yTop - 9), { align: 'center', size: fs(10.5), bold: true, color: pre ? t.accent : t.muted });

        /* word line */
        const wlCol = M.mix(t.low, t.high, wl);
        g.save();
        if (wl > 0.5) {
          g.shadowColor = t.high;
          g.shadowBlur = 10;
        }
        D.wire(g, [P(xBL - 30, yWL), P(xBLb + 30, yWL)], { color: wlCol, width: lw(3) });
        g.restore();
        D.label(g, 'WL', F.X(xBL - 34), F.Y(yWL), { align: 'right', size: fs(12.5), bold: true, color: wl > 0.5 ? t.high : t.ink });

        /* the two inverters */
        const nmosLen = yG - yNode - 6;
        const pmosLen = yNode - 6 - yV;
        const p1 = M.mos(g, { x: F.X(xQ), y: F.Y((yV + yNode - 6) / 2), orient: 'v', len: pmosLen * s, type: 'p', on: on(VDD - Qb), gateSide: 'right', lead: 7 * s, name: 'P1', size: fs(11) });
        const n1 = M.mos(g, { x: F.X(xQ), y: F.Y((yNode + 6 + yG) / 2), orient: 'v', len: nmosLen * s, type: 'n', on: on(Qb), gateSide: 'right', lead: 16 * s, name: 'N1', size: fs(11) });
        const p2 = M.mos(g, { x: F.X(xQb), y: F.Y((yV + yNode - 6) / 2), orient: 'v', len: pmosLen * s, type: 'p', on: on(VDD - Q), gateSide: 'left', lead: 7 * s, name: 'P2', size: fs(11) });
        const n2 = M.mos(g, { x: F.X(xQb), y: F.Y((yNode + 6 + yG) / 2), orient: 'v', len: nmosLen * s, type: 'n', on: on(Q), gateSide: 'left', lead: 16 * s, name: 'N2', size: fs(11) });
        // output nodes
        D.wire(g, [p1.b, n1.a], { color: vc(Q), width: lw(3.4) });
        D.wire(g, [p2.b, n2.a], { color: vc(Qb), width: lw(3.4) });
        // gate ties (canvas px)
        const gLx = Math.max(p1.gate[0], n1.gate[0]) + 2, gRx = Math.min(p2.gate[0], n2.gate[0]) - 2;
        D.wire(g, [p1.gate, [gLx, p1.gate[1]], [gLx, n1.gate[1]], n1.gate], { color: vc(Qb), width: lw(2.2) });
        D.wire(g, [p2.gate, [gRx, p2.gate[1]], [gRx, n2.gate[1]], n2.gate], { color: vc(Q), width: lw(2.2) });
        // cross-coupling: Q → gates of inverter 2, Q̄ → gates of inverter 1
        D.wire(g, [P(xQ, yQtap), [gRx, F.Y(yQtap)]], { color: vc(Q), width: lw(2.2) });
        D.dot(g, gRx, F.Y(yQtap), 3.4 * Math.min(1, s), vc(Q));
        D.dot(g, F.X(xQ), F.Y(yQtap), 3.4 * Math.min(1, s), vc(Q));
        D.wire(g, [P(xQb, yQbtap), [gLx, F.Y(yQbtap)]], { color: vc(Qb), width: lw(2.2) });
        D.dot(g, gLx, F.Y(yQbtap), 3.4 * Math.min(1, s), vc(Qb));
        D.dot(g, F.X(xQb), F.Y(yQbtap), 3.4 * Math.min(1, s), vc(Qb));
        // rails to the transistors
        D.wire(g, [P(xQ, yV), p1.a], { color: t.pos, width: lw(2.2) });
        D.wire(g, [P(xQb, yV), p2.a], { color: t.pos, width: lw(2.2) });
        D.wire(g, [n1.b, P(xQ, yG)], { color: t.wire, width: lw(2.2) });
        D.wire(g, [n2.b, P(xQb, yG)], { color: t.wire, width: lw(2.2) });

        /* access transistors */
        const aLen = (xQ - 12 - xBL) * 0.62;
        const aLead = (yNode - yWL) * s - 15;
        const a1 = M.mos(g, { x: F.X(xA1), y: F.Y(yNode), orient: 'h', len: aLen * s, type: 'n', on: wl, gateSide: 'top', lead: aLead, name: 'A1', nameSide: 1, size: fs(11) });
        const a2 = M.mos(g, { x: F.X(xA2), y: F.Y(yNode), orient: 'h', len: aLen * s, type: 'n', on: wl, gateSide: 'top', lead: aLead, name: 'A2', nameSide: 1, size: fs(11) });
        D.dot(g, a1.gate[0], a1.gate[1], 3.4 * Math.min(1, s), wlCol);
        D.dot(g, a2.gate[0], a2.gate[1], 3.4 * Math.min(1, s), wlCol);
        D.wire(g, [P(xBL, yNode), a1.a], { color: vc(BL), width: lw(2.6) });
        D.wire(g, [a1.b, P(xQ, yNode)], { color: vc(Q), width: lw(2.6) });
        D.wire(g, [P(xQb, yNode), a2.a], { color: vc(Qb), width: lw(2.6) });
        D.wire(g, [a2.b, P(xBLb, yNode)], { color: vc(BLb), width: lw(2.6) });
        D.dot(g, F.X(xBL), F.Y(yNode), 3.6 * Math.min(1, s), vc(BL));
        D.dot(g, F.X(xBLb), F.Y(yNode), 3.6 * Math.min(1, s), vc(BLb));
        D.dot(g, F.X(xQ), F.Y(yNode), 3.6 * Math.min(1, s), vc(Q));
        D.dot(g, F.X(xQb), F.Y(yNode), 3.6 * Math.min(1, s), vc(Qb));

        /* currents through the access transistors */
        const flowPath = (iA, side) => {
          if (Math.abs(iA) < 0.004) return;
          const xB = side ? xBLb : xBL, xN = side ? xQb : xQ;
          const vNode = side ? Qb : Q;
          let pts;
          // into the cell node: toward ground through the NMOS if the node is low; out of it into the bit line otherwise
          if (iA > 0) pts = vNode < VDD / 2 ? [P(xB, yNode), P(xN, yNode), P(xN, yG)] : [P(xB, yNode), P(xN, yNode)];
          else pts = [P(xN, yNode), P(xB, yNode)];
          g.save();
          g.globalAlpha = Math.min(1, 0.35 + Math.abs(iA) * 3);
          D.flow(g, pts, flowPh, { spacing: 15, r: 2.8 * Math.min(1, s) + 0.4 });
          g.restore();
        };
        flowPath(iA1, 0);
        flowPath(iA2, 1);

        /* node labels and voltages */
        const nodeLbl = (x, name, v, right) => {
          const xx = F.X(x) + (right ? 8 : -8);
          K.lbl(g, name, xx, F.Y(yNode - 15), { align: right ? 'left' : 'right', size: fs(13), bold: true, color: t.ink });
          D.label(g, v.toFixed(2) + ' V', xx, F.Y(yNode - 31), { align: right ? 'left' : 'right', size: fs(10.5), mono: true, bold: true, color: v > VDD / 2 ? t.high : t.muted });
        };
        nodeLbl(xQ, 'Q', Q, false);
        nodeLbl(xQb, '~Q', Qb, true);
        // stored bit tag above the cell
        K.tag(g, 'cell stores ' + stored(), F.X((xQ + xQb) / 2), F.Y(yV - 22), stored() ? t.high : t.muted, { align: 'center', size: fs(11) });

        /* write drivers (tri-state buffers into the bit lines) */
        const yDrv = 372;
        const dCol = (v) => (we ? K.lc(v) : K.rgba(t.muted, 0.7));
        M.tristate(g, F.X(G.drvL), F.Y(yDrv), 16 * Math.min(1.1, s), we, 'right');
        M.tristate(g, F.X(G.drvR), F.Y(yDrv), 16 * Math.min(1.1, s), we, 'left');
        D.wire(g, [P(G.drvL + 9, yDrv), P(xBL, yDrv)], { color: dCol(data), width: lw(2) });
        D.wire(g, [P(G.drvR - 9, yDrv), P(xBLb, yDrv)], { color: dCol(1 - data), width: lw(2) });
        D.dot(g, F.X(xBL), F.Y(yDrv), 3 * Math.min(1, s), vc(BL));
        D.dot(g, F.X(xBLb), F.Y(yDrv), 3 * Math.min(1, s), vc(BLb));
        K.lbl(g, 'D', F.X(G.drvL), F.Y(yDrv + 20), { align: 'center', size: fs(11), bold: true, color: we ? t.ink : t.muted });
        K.lbl(g, '~D', F.X(G.drvR), F.Y(yDrv + 20), { align: 'center', size: fs(11), bold: true, color: we ? t.ink : t.muted });
        if (!narrow) D.label(g, 'write drivers', F.X(xBL - 8), F.Y(yDrv - 20), { align: 'right', size: fs(10), color: we ? t.accent : t.muted, bold: !!we });

        /* sense amplifier */
        const saX0 = (xQ + xQb) / 2 - 70, saX1 = (xQ + xQb) / 2 + 70;
        const saY = yBot + 6;
        D.wire(g, [P(xBL, yBot), P(xBL, saY + 14), P(saX0, saY + 14)], { color: vc(BL), width: lw(2.2) });
        D.wire(g, [P(xBLb, yBot), P(xBLb, saY + 14), P(saX1, saY + 14)], { color: vc(BLb), width: lw(2.2) });
        g.save();
        D.roundRect(g, F.X(saX0), F.Y(saY), (saX1 - saX0) * s, 28 * s, 7 * s);
        g.fillStyle = sae ? K.rgba(t.glow, 0.35) : t.panel;
        g.fill();
        g.strokeStyle = sae ? t.accent : t.ink;
        g.lineWidth = 1.6;
        g.stroke();
        g.restore();
        D.label(g, sae ? 'sense amp: ' + (saOut ? '1' : '0') : 'sense amp (off)', F.X((saX0 + saX1) / 2), F.Y(saY + 14), { align: 'center', size: fs(11), bold: true, color: sae ? t.accent : t.muted });
        const dv = Math.abs(BL - BLb);
        if (op && op.kind === 'read' && wl > 0.3 && !sae) D.label(g, 'ΔV = ' + Math.round(dv * 1000) + ' mV', F.X((saX0 + saX1) / 2), F.Y(saY - 12), { align: 'center', size: fs(11), bold: true, mono: true, color: t.warn });

        drawWaves({ x: 6, y: c.H - WAVE_H - 4, w: W - 12, h: WAVE_H });
      }

      function drawWaves(r) {
        const t = ctx.theme();
        K.panel(g, r.x, r.y, r.w, r.h, { r: 8, fill: K.rgba(t.panel, t.dark ? 0.55 : 0.6) });
        const lw = 52;
        const x0 = r.x + lw, x1 = r.x + r.w - 10;
        const o = op || lastOp;
        const kind = o ? o.kind : 'read';
        const T1 = SEQ[kind].end;
        const X = (tt) => x0 + (tt / T1) * (x1 - x0);
        const rows = [
          { name: 'WL', keys: [[1, t.high]] },
          { name: 'BL', keys: [[3, t.digital], [4, t.warn]], legend: true },
          { name: 'Q', keys: [[5, t.digital], [6, t.warn]], legend: true },
          { name: kind === 'read' ? 'SAE' : 'WE', keys: [[kind === 'read' ? 7 : 8, t.accent]] },
        ];
        const head = 16;
        const wts = [0.7, 1.5, 1.2, 0.6];
        const wsum = wts.reduce((a, b) => a + b, 0);
        const unit = (r.h - head - 16) / wsum;
        const rowTop = (k) => r.y + head + wts.slice(0, k).reduce((a, b) => a + b, 0) * unit;
        D.label(g, o ? (kind === 'read' ? 'read cycle' : 'write ' + o.d + ' cycle') + ' — time in ns' : 'press Read or Write', r.x + 8, r.y + 10, { size: 10.5, bold: true, color: t.muted });
        // grid
        g.save();
        g.strokeStyle = t.grid;
        g.lineWidth = 1;
        g.beginPath();
        for (let k = 0; k <= Math.floor(T1); k++) {
          g.moveTo(Math.round(X(k)) + 0.5, r.y + head);
          g.lineTo(Math.round(X(k)) + 0.5, r.y + r.h - 16);
        }
        g.stroke();
        g.restore();
        for (let k = 0; k <= Math.floor(T1); k++) D.label(g, String(k), X(k), r.y + r.h - 8, { align: 'center', size: 9.5, mono: true, color: t.muted });
        rows.forEach((row, k) => {
          const top = rowTop(k) + 4, bot = rowTop(k + 1) - 4;
          const Y = (v) => bot - (v / VDD) * (bot - top);
          if (row.name === 'BL') {
            K.lbl(g, 'BL', r.x + 8, top + 6, { size: 10.5, bold: true, mono: true, color: t.digital });
            K.lbl(g, '~BL', r.x + 8, bot - 6, { size: 10.5, bold: true, mono: true, color: t.warn });
          } else if (row.name === 'Q') {
            K.lbl(g, 'Q', r.x + 8, top + 6, { size: 10.5, bold: true, mono: true, color: t.digital });
            K.lbl(g, '~Q', r.x + 8, bot - 6, { size: 10.5, bold: true, mono: true, color: t.warn });
          } else K.lbl(g, row.name, r.x + 8, (top + bot) / 2, { size: 10.5, bold: true, mono: true, color: row.keys[0][1] });
          g.strokeStyle = K.rgba(t.line, 0.6);
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(x0, bot + 3.5);
          g.lineTo(x1, bot + 3.5);
          g.stroke();
          row.keys.forEach(([idx, col]) => {
            if (!hist.length) return;
            g.save();
            g.strokeStyle = col;
            g.lineWidth = 2;
            g.lineJoin = 'round';
            g.beginPath();
            hist.forEach((hp, i) => {
              const xx = X(hp[0]);
              const yy = Y(+hp[idx] * (idx >= 7 || idx === 2 ? VDD : 1));
              if (i) g.lineTo(xx, yy);
              else g.moveTo(xx, yy);
            });
            g.stroke();
            g.restore();
          });
        });
        if (op) {
          g.strokeStyle = t.accent;
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(X(op.t), r.y + head);
          g.lineTo(X(op.t), r.y + r.h - 16);
          g.stroke();
        }
        if (o && o.kind === 'read' && dvAtSense != null) {
          const ev = SEQ.read.ev[2][0];
          D.label(g, 'sensed at ΔV ≈ ' + Math.round(dvAtSense * 1000) + ' mV', X(ev) + 6, rowTop(1) + 14, { size: 10, bold: true, color: t.warn, bg: K.rgba(t.simBg, 0.85) });
        }
      }

      /* ---------------------------------------------------------------- narration */
      function stepIndex() {
        const o = op;
        if (!o) return -1;
        return o.next; // number of events already applied
      }
      function narrate() {
        const o = op || null;
        if (!o) {
          const sb = stored();
          if (lastOp && lastOp.kind === 'read') return say('Read finished: the sense amplifier reported **' + lastRead + '**, and the cell still stores ' + sb + ' — reading an SRAM cell does not destroy its value. The two inverters keep holding it for as long as power is applied.');
          if (lastOp && lastOp.kind === 'write') return say('Write finished: the cell now stores **' + sb + '** ($Q$ = ' + Q.toFixed(2) + ' V, $\\overline{Q}$ = ' + Qb.toFixed(2) + ' V). With the word line low the cell is isolated again and the feedback loop holds the new value.');
          return say('**Hold:** the word line is low, so A1 and A2 are off and the cross-coupled inverters keep each other in place: $Q$ = ' + Q.toFixed(1) + ' V, $\\overline{Q}$ = ' + Qb.toFixed(1) + ' V. The bit lines are precharged to $V_{DD}$.');
        }
        const k = stepIndex();
        const d = o.d;
        const sb = o.startStored;
        const lowSide = sb ? '$\\overline{BL}$' : 'BL';
        if (o.kind === 'read') {
          const txt = [
            '**Read, step 1 — precharged:** both bit lines sit at $V_{DD}$. They are long wires shared by every cell in the column, so they have a large capacitance.',
            '**Step 2 — precharge off:** the PMOS precharge transistors turn off. The bit lines now float at $V_{DD}$, holding their charge.',
            '**Step 3 — word line up:** A1 and A2 turn on. On the side that stores 0, current flows from ' + lowSide + ' through the access transistor and the NMOS to ground, so ' + lowSide + ' falls — slowly, because the cell’s transistors are tiny and the bit line is big. The 0 node bumps up a little (read disturb) but stays below the switching point because the pull-down NMOS is stronger than the access transistor.',
            '**Step 4 — sense:** after a split of only about ' + Math.round((dvAtSense || maxDV) * 1000) + ' mV the **sense amplifier** fires. It is a latch that amplifies the small difference to full logic levels: the output is **' + saOut + '**.',
            '**Step 5 — word line down:** the cell is disconnected again with its value intact.',
            '**Step 6 — precharge:** both bit lines are pulled back to $V_{DD}$, ready for the next access.',
          ];
          return say(txt[Math.min(k, txt.length - 1)]);
        }
        const flip = sb !== d;
        const txt = [
          '**Write ' + d + ', step 1:** the cell stores ' + sb + '; the bit lines are precharged.',
          '**Step 2 — drivers on:** $\\overline{WE}$ enables the write drivers, which force BL = ' + d + ' and $\\overline{BL}$ = ' + (1 - d) + '. They are large transistors, far stronger than anything in the cell.',
          flip
            ? '**Step 3 — word line up:** the bit line at 0 pulls the node that stores 1 down through its access transistor. The small pull-up PMOS fights back but loses (the access NMOS is stronger), so the node drops below the switching point of the other inverter, which flips — and the feedback completes the job.'
            : '**Step 3 — word line up:** the bit lines agree with what the cell already holds, so nothing flips.',
          '**Step 4 — word line down:** the cell is isolated and holds the new value on its own.',
          '**Step 5:** drivers off, bit lines precharged again.',
        ];
        return say(txt[Math.min(k, txt.length - 1)]);
      }

      /* ---------------------------------------------------------------- loop and controls */
      const roS = ctx.readout('Stored bit');
      const roV = ctx.readout('$Q$ / $\\overline{Q}$');
      const roD = ctx.readout('Bit-line split ΔV', { color: 'var(--warn)' });
      const roO = ctx.readout('Sense amp output', { color: 'var(--good)' });
      const loop = ctx.loop((dt) => {
        flowPh += dt * 40;
        if (op && !held) runTo(op.t + dt * NS_PER_S);
        else if (!op && auto) {
          autoWait -= dt;
          if (autoWait <= 0) {
            const seq = ['read', 'write', 'read', 'write'];
            const kind = seq[autoIdx % 4];
            const d = kind === 'write' ? 1 - stored() : 0;
            autoIdx++;
            autoWait = 1.1;
            start(kind, d);
          }
        }
        if (!op) sim(dt * NS_PER_S); // idle: the cell just holds (and settles), also between the steps of the auto demo
        draw();
        narrate();
        const st = state();
        roS.set(String(st.stored));
        roV.set(st.Q.toFixed(2) + ' V / ' + st.Qb.toFixed(2) + ' V');
        roD.set(Math.round(st.dV * 1000) + ' mV');
        roO.set(st.saOut == null ? '—' : String(st.saOut));
        nextBtn.disabled = !held;
        if (op) ctx.emit(st);
      });
      ctx.playbar(loop, { reset: () => { op = null; lastOp = null; hist = []; held = false; } });
      const gO = ctx.group('Operation');
      ctx.button('Read', () => { stopAuto(); start('read', 0); }, 'small', null, gO);
      ctx.button('Write 0', () => { stopAuto(); start('write', 0); }, 'small', null, gO);
      ctx.button('Write 1', () => { stopAuto(); start('write', 1); }, 'small', null, gO);
      const gS = ctx.group('Stepping');
      const tgStep = ctx.toggle({ label: 'Step by step', value: stepMode, group: gS, onChange: (v) => { stepMode = v; if (!v && held) held = false; if (v) stopAuto(); } });
      const nextBtn = ctx.button('Next step ▸', () => { if (held) { held = false; if (!loop.running) loop.play(); } }, 'small', null, gS);
      nextBtn.disabled = true;
      const tgAuto = ctx.toggle({ label: 'Auto demo', value: auto, group: gS, onChange: (v) => { auto = v; autoWait = 0.4; if (v && !loop.running) loop.play(); } });
      function stopAuto() {
        auto = false;
        tgAuto.input.checked = false;
      }
      ctx.onSettings(() => loop.redraw());

      function state() {
        return {
          stored: stored(), Q: +Q.toFixed(3), Qb: +Qb.toFixed(3), BL: +BL.toFixed(3), BLb: +BLb.toFixed(3), WL: +wl.toFixed(2),
          precharge: !!pre, writeEnable: !!we, senseEnable: !!sae, saOut, lastRead,
          dV: Math.abs(BL - BLb), dVsense: dvAtSense, maxNodeBump: minNode,
          operation: op ? op.kind : 'idle', step: op ? op.next : null, stepName: op ? STEPS[op.kind][Math.min(op.next, STEPS[op.kind].length - 1)] : 'Hold',
          t: op ? +op.t.toFixed(3) : null, held, reads, writes, flips, auto, stepMode,
        };
      }
      return {
        state,
        set(p) {
          if (p.auto != null) {
            auto = !!p.auto;
            tgAuto.input.checked = auto;
          }
          if (p.stepMode != null) {
            stepMode = !!p.stepMode;
            tgStep.input.checked = stepMode;
          }
          if (p.stored != null && !op) {
            Q = p.stored ? VDD : 0;
            Qb = VDD - Q;
          }
          if (p.op === 'read') start('read', 0);
          else if (p.op === 'write0') start('write', 0);
          else if (p.op === 'write1') start('write', 1);
          if (p.finish) finishOp();
          if (p.next && held) held = false;
          loop.redraw();
          ctx.emit(state());
        },
        destroy() {},
      };
    },
  });
})();
