/* Digital → Computer design: rtl-stepper — a short register-transfer program run clock by clock.
 * During each cycle the sources' values travel to the D inputs of the destinations (the next-value
 * boxes); at the rising edge every enabled register takes its new value at the same instant. A timing
 * diagram records the clock, the control signals (load enables, conditions) and the register contents.
 * Uses EL.rtlKit, EL.blocksKit. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const X = EL.rtlKit;
  const u8 = X.u8;

  /* A statement: {cond, dst, src: [regs it reads], f(r) → value, op: text}. A cycle: {stmts, k: {K1: 0|1}}. */
  const T = (dst, src, op, f, cond) => ({ dst, src, op, f, cond });
  const PROGRAMS = [
    {
      id: 'cond', title: 'Conditional transfer K₁: R2 ← R1', regs: ['R1', 'R2'], init: { R1: 10, R2: 0 }, conds: ['K1'],
      note: 'R1 adds 3 on every edge. R2 copies R1 only at the edges where the control signal $K_1$ is 1 — and it gets the value R1 had **before** that edge.',
      cycles: [0, 1, 0, 1, 1].map((k) => ({ k: { K1: k }, stmts: [T('R1', ['R1'], 'R1 + 3', (r) => r.R1 + 3), T('R2', ['R1'], 'R1', (r) => r.R1, 'K1')] })),
    },
    {
      id: 'swap1', title: 'Swap two registers in one clock', regs: ['R1', 'R2'], init: { R1: 25, R2: 90 }, conds: [],
      note: 'R1 ← R2, R2 ← R1 in the same cycle. Both flip-flop banks sample their inputs at the same edge, before either has changed, so the values cross over cleanly. It needs two separate paths (R1 → R2 and R2 → R1) — a single bus could not do it.',
      cycles: [0, 1].map(() => ({ k: {}, stmts: [T('R1', ['R2'], 'R2', (r) => r.R2), T('R2', ['R1'], 'R1', (r) => r.R1)] })),
    },
    {
      id: 'swapbus', title: 'Swap over one bus: three clocks and a temporary', regs: ['R1', 'R2', 'T'], init: { R1: 25, R2: 90, T: 0 }, conds: [],
      note: 'With one shared bus only one value can move per clock. Swapping R1 and R2 then takes three transfers and a third register T to park one value.',
      cycles: [
        { k: {}, stmts: [T('T', ['R1'], 'R1', (r) => r.R1)] },
        { k: {}, stmts: [T('R1', ['R2'], 'R2', (r) => r.R2)] },
        { k: {}, stmts: [T('R2', ['T'], 'T', (r) => r.T)] },
      ],
    },
    {
      id: 'rotate', title: 'Rotate three registers in one clock', regs: ['R1', 'R2', 'R3'], init: { R1: 11, R2: 22, R3: 33 }, conds: [],
      note: 'R1 ← R2, R2 ← R3, R3 ← R1: three simultaneous transfers. After three edges every value is back where it started.',
      cycles: [0, 1, 2].map(() => ({ k: {}, stmts: [T('R1', ['R2'], 'R2', (r) => r.R2), T('R2', ['R3'], 'R3', (r) => r.R3), T('R3', ['R1'], 'R1', (r) => r.R1)] })),
    },
    {
      id: 'single', title: 'Microoperations on a single register', regs: ['R1'], init: { R1: 37 }, conds: [],
      note: 'Clear, increment, decrement, shift and complement: each changes one register using nothing but its own value. A counter, a shift register and an inverter bank built into one register.',
      cycles: [
        { k: {}, stmts: [T('R1', [], '0', () => 0)] },
        { k: {}, stmts: [T('R1', ['R1'], 'R1 + 1', (r) => r.R1 + 1)] },
        { k: {}, stmts: [T('R1', ['R1'], 'R1 + 1', (r) => r.R1 + 1)] },
        { k: {}, stmts: [T('R1', ['R1'], 'sl R1', (r) => r.R1 << 1)] },
        { k: {}, stmts: [T('R1', ['R1'], 'sl R1', (r) => r.R1 << 1)] },
        { k: {}, stmts: [T('R1', ['R1'], 'R1 − 1', (r) => r.R1 - 1)] },
        { k: {}, stmts: [T('R1', ['R1'], 'sr R1', (r) => r.R1 >> 1)] },
        { k: {}, stmts: [T('R1', ['R1'], '¬R1', (r) => ~r.R1)] },
      ],
    },
    {
      id: 'logic', title: 'Logic microoperations: set, toggle and clear bits', regs: ['R1', 'R2', 'R3'], init: { R1: 106, R2: 15, R3: 192 }, conds: [], bin: true,
      note: 'R2 = 0000 1111 and R3 = 1100 0000 are masks. OR with a mask sets the masked bits, XOR toggles them, AND with the complement of a mask clears them. The other bits pass through unchanged.',
      cycles: [
        { k: {}, stmts: [T('R1', ['R1', 'R2'], 'R1 ∨ R2', (r) => r.R1 | r.R2)] },
        { k: {}, stmts: [T('R1', ['R1', 'R3'], 'R1 ⊕ R3', (r) => r.R1 ^ r.R3)] },
        { k: {}, stmts: [T('R1', ['R1', 'R2'], 'R1 ∧ ¬R2', (r) => r.R1 & ~r.R2)] },
      ],
    },
  ];
  const byId = (id) => PROGRAMS.find((p) => p.id === id) || PROGRAMS[0];
  /** The statements of a cycle that are carried out (condition true). */
  const active = (cyc) => cyc.stmts.filter((s) => !s.cond || cyc.k[s.cond]);
  const lineText = (cyc) => cyc.stmts.map((s) => (s.cond ? s.cond.replace(/(\d)/, '₁') + ': ' : '') + s.dst + ' ← ' + s.op).join(', ');

  EL.sim('rtl-stepper', {
    title: 'A register-transfer program, clock by clock',
    kind: 'animation',
    category: 'digital',
    subcategory: 'computer',
    description: 'Step through short register-transfer programs — a conditional transfer, a swap in one clock, a swap over one bus, single-register microoperations, bit masks — and watch the control signals and the registers in a timing diagram.',
    howto:
      '* The listing has one line per clock cycle. The highlighted line is the cycle in progress: its values are traveling to the **D inputs** (the boxes above the registers) and are taken at the **rising edge** that ends the cycle.\n' +
      '* Statements separated by commas happen at the **same** edge. A statement with a condition, such as $K_1$: …, happens only if the condition is 1 in that cycle.\n' +
      '* The timing diagram shows the clock, the condition, the load enable **LD** of every register and the register contents. Registers change only at rising edges.\n' +
      '* Use ▶ to run, the step button to move on a little, **Clock ↑** to jump to the next edge.',
    defaults: { program: 'cond' },
    create(root, params, ctx) {
      let P = byId(params.program);
      let regs, hist, cyc, phase, lastEdgeT;
      const say = K.narrator(ctx);
      const RATE = 0.55; // cycles per second at 1×

      function reset() {
        regs = Object.assign({}, P.init);
        hist = [Object.assign({}, regs)];
        cyc = 0;
        phase = EL.settings.get('motion') === 'reduced' ? 0.75 : 0;
        lastEdgeT = -9;
      }
      reset();
      const done = () => cyc >= P.cycles.length;
      function edge() {
        if (done()) return;
        const C = P.cycles[cyc];
        const nv = {};
        active(C).forEach((s) => (nv[s.dst] = u8(s.f(regs))));
        Object.assign(regs, nv);
        hist.push(Object.assign({}, regs));
        cyc++;
        phase = 0;
        lastEdgeT = 0;
        ctx.emit(api.state());
      }
      function signals(k) {
        const C = P.cycles[k];
        const out = {};
        if (!C) return out;
        P.conds.forEach((n) => (out[n] = C.k[n] ? 1 : 0));
        const act = active(C);
        P.regs.forEach((r) => (out[ldName(r)] = act.some((s) => s.dst === r) ? 1 : 0));
        return out;
      }
      /** Load-enable name of a register: LD1 for R1, LDT for the temporary T. */
      function ldName(r) {
        return 'LD' + (r === 'T' ? 'T' : r.slice(1));
      }

      /* ---------------- layout */
      function geo(W) {
        const nar = W < 700;
        const G = { nar };
        const n = P.cycles.length;
        G.lineH = nar ? 20 : 22;
        G.listW = nar ? W - 16 : Math.min(380, W * 0.4);
        G.listX = 8;
        G.listY = 30;
        G.listH = 24 + n * G.lineH;
        G.dpX = nar ? 8 : G.listX + G.listW + 24;
        G.dpW = nar ? W - 16 - 20 : W - G.dpX - 8 - 24;
        G.dpY = nar ? G.listY + G.listH + 26 : 30;
        G.dH = nar ? 40 : 44; // next-value box
        G.regH = nar ? 46 : 52;
        G.arcRoom = nar ? 50 : 60;
        G.regY = G.dpY + G.arcRoom + G.dH + 22;
        const dpBottom = G.regY + G.regH + 14;
        G.tY = Math.max(nar ? dpBottom + 18 : Math.max(G.listY + G.listH, dpBottom) + 22, 0);
        const rows = 1 + P.conds.length + P.regs.length * 2;
        G.tRowH = nar ? 22 : 24;
        G.tH = rows * G.tRowH;
        G.H = G.tY + G.tH + 30;
        const nr = P.regs.length;
        const gap = nar ? 14 : 30;
        G.regW = Math.min(nar ? 104 : 140, (G.dpW - (nr - 1) * gap) / nr);
        const used = nr * G.regW + (nr - 1) * gap;
        G.regX = P.regs.map((_, i) => G.dpX + (G.dpW - used) / 2 + i * (G.regW + gap));
        return G;
      }
      const c = K.canvas(ctx, root, (w) => geo(w).H);
      const g = c.g;

      function draw() {
        const t = ctx.theme();
        const G = geo(c.W);
        c.clear();
        const C = P.cycles[cyc];
        const act = C ? active(C) : [];
        const sig = signals(cyc);
        const fmt = (v) => (P.bin ? X.bin8(v) : String(v));

        // ---------- listing
        K.panel(g, G.listX, G.listY - 22, G.listW, G.listH + 12, { r: 8, fill: K.rgba(t.panel, 0.7) });
        D.label(g, 'Program (one line per clock cycle)', G.listX + 10, G.listY - 8, { size: G.nar ? 11 : 11.5, bold: true, color: t.muted });
        P.cycles.forEach((cy, k) => {
          const y = G.listY + 14 + k * G.lineH;
          const cur = k === cyc, past = k < cyc;
          if (cur) {
            g.save();
            D.roundRect(g, G.listX + 4, y - G.lineH / 2 + 1, G.listW - 8, G.lineH - 2, 5);
            g.fillStyle = K.rgba(t.accent, t.dark ? 0.24 : 0.12);
            g.fill();
            g.restore();
          }
          const col = cur ? t.ink : past ? t.muted : t.ink;
          D.label(g, String(k + 1), G.listX + 18, y, { align: 'right', size: 11, mono: true, color: t.muted });
          const txt = lineText(cy);
          const kv = P.conds.length ? P.conds.map((n) => n.replace(/(\d)/, '₁') + '=' + (cy.k[n] ? 1 : 0)).join(' ') : '';
          const room = G.listW - 40 - (kv ? 52 : 0);
          const fs = X.fitSize(g, txt, room, G.nar ? 12 : 13, { mono: true, bold: cur });
          D.label(g, txt, G.listX + 28, y, { size: fs, mono: true, bold: cur, color: col });
          if (kv) D.label(g, kv, G.listX + G.listW - 10, y, { align: 'right', size: 11, mono: true, bold: cy.k.K1 === 1, color: cy.k.K1 ? t.accent : t.muted });
        });
        if (done()) D.label(g, 'end of program — press ↺ to restart', G.listX + 28, G.listY + 14 + P.cycles.length * G.lineH, { size: 11, color: t.good, bold: true });

        // ---------- datapath: next-value boxes, arcs, registers
        const colX = (r) => G.regX[P.regs.indexOf(r)];
        const dY = G.regY - 22 - G.dH;
        const travel = X.ease((phase - 0.08) / 0.5);
        P.regs.forEach((r, i) => {
          const x = G.regX[i];
          const st = act.find((s) => s.dst === r);
          const ld = st ? 1 : 0;
          // next-value box (D inputs)
          K.panel(g, x + 6, dY, G.regW - 12, G.dH, { r: 6, fill: st ? K.rgba(t.accent, t.dark ? 0.14 : 0.07) : t.bg, stroke: st ? t.accent : t.line, lw: st ? 1.6 : 1, dash: st ? null : [4, 3] });
          D.label(g, 'D inputs', x + G.regW - 8, dY - 8, { align: 'right', size: 9.5, color: t.muted });
          if (st && C) {
            const v = u8(st.f(regs));
            const arrived = travel >= 1 || !st.src.length;
            D.label(g, st.op, x + G.regW / 2, dY + G.dH * 0.32, { align: 'center', size: X.fitSize(g, st.op, G.regW - 18, G.nar ? 11 : 12, { mono: true }), mono: true, color: t.muted });
            D.label(g, arrived ? '= ' + fmt(v) : '…', x + G.regW / 2, dY + G.dH * 0.72, { align: 'center', size: X.fitSize(g, '= ' + fmt(v), G.regW - 18, G.nar ? 13 : 14.5, { mono: true, bold: true }), bold: true, mono: true, color: t.accent });
          } else D.label(g, 'hold', x + G.regW / 2, dY + G.dH / 2, { align: 'center', size: 11.5, color: t.muted });
          // D box → register
          X.arrow(g, [[x + G.regW / 2, dY + G.dH], [x + G.regW / 2, G.regY - 1]], { col: st ? t.accent : K.rgba(t.muted, 0.6), w: st ? 2.4 : 1.4, head: 7 });
          D.label(g, ldName(r) + ' = ' + ld, x + G.regW / 2 + 6, (dY + G.dH + G.regY) / 2, { size: 10.5, bold: !!ld, mono: true, color: ld ? t.accent : t.muted });
          const fl = lastEdgeT >= 0 && lastEdgeT < 0.9 && cyc > 0 && active(P.cycles[cyc - 1]).some((s) => s.dst === r) ? 1 - lastEdgeT / 0.9 : 0;
          X.reg(g, x, G.regY, G.regW, G.regH, { name: r, nameSide: 'inside', val: regs[r], flash: fl, size: G.nar ? 15 : 18, binSize: G.nar ? 9.5 : 11 });
          // clock triangle
          g.save();
          g.strokeStyle = t.muted;
          g.lineWidth = 1.3;
          g.beginPath();
          g.moveTo(x, G.regY + G.regH - 14);
          g.lineTo(x + 7, G.regY + G.regH - 8);
          g.lineTo(x, G.regY + G.regH - 2);
          g.stroke();
          g.restore();
        });
        // arcs from sources to destinations (drawn above the next-value boxes)
        let arcN = 0;
        act.forEach((s) => {
          s.src.forEach((src, j) => {
            const dxp = colX(s.dst) + G.regW * (s.src.length > 1 ? (j ? 0.62 : 0.3) : 0.3);
            const top = dY - 14 - (G.arcRoom - 22) * (0.45 + 0.55 * ((arcN++ % 3) / 2));
            // from the source register's right side, up beside the boxes, over, and down into the D box
            const sxr = colX(src) + G.regW + (j ? 10 : 4);
            const pts = [[sxr - (j ? 6 : 0) - 4, G.regY + (j ? 30 : 12)], [sxr + 4, G.regY + (j ? 30 : 12)], [sxr + 4, top], [dxp, top], [dxp, dY]];
            X.arrow(g, pts, { col: K.rgba(t.digital, 0.85), w: 2, head: 7 });
            if (travel > 0 && travel < 1) {
              const L = D.pathLength(pts);
              const p = D.pointAt(pts, L * travel);
              X.token(g, p[0], p[1], fmt(regs[src]), t.digital, { size: G.nar ? 9.5 : 10.5 });
            }
          });
        });

        // ---------- clock lamp
        const fl = lastEdgeT >= 0 && lastEdgeT < 0.5 ? 1 - lastEdgeT / 0.5 : 0;
        const lampX = G.nar ? c.W - 54 : c.W - 74, lampY = G.nar ? G.listY - 8 : 14;
        D.label(g, 'CLK', lampX, lampY, { size: 11, bold: true, color: fl ? t.accent : t.muted });
        g.save();
        g.beginPath();
        g.arc(lampX + 36, lampY, 6, 0, Math.PI * 2);
        g.fillStyle = fl ? K.rgba(t.accent, 0.4 + 0.6 * fl) : t.panel;
        g.fill();
        g.strokeStyle = fl ? t.accent : t.line;
        g.stroke();
        g.restore();
        D.label(g, 'cycle ' + Math.min(cyc + 1, P.cycles.length) + ' / ' + P.cycles.length, lampX - 12, lampY, { align: 'right', size: 11, bold: true, color: t.muted });

        // ---------- timing diagram
        const n = P.cycles.length;
        const lw = G.nar ? 46 : 60;
        const tx0 = 8 + lw, tw = c.W - 16 - lw;
        const sw = tw / (n + 0.6);
        const rows = [];
        rows.push({ name: 'CLK', kind: 'clk' });
        P.conds.forEach((nm) => rows.push({ name: nm.replace(/(\d)/, '₁'), kind: 'bit', v: (k) => (P.cycles[k] ? (P.cycles[k].k[nm] ? 1 : 0) : 0) }));
        P.regs.forEach((r) => rows.push({ name: ldName(r).replace(/(\d)$/, (d) => X.sub(d)), kind: 'bit', v: (k) => (P.cycles[k] ? (active(P.cycles[k]).some((s) => s.dst === r) ? 1 : 0) : 0), col: t.accent }));
        P.regs.forEach((r) => rows.push({ name: r, kind: 'bus', v: (k) => (hist[k] ? hist[k][r] : null) }));
        const now = cyc + Math.min(phase, 0.999);
        K.panel(g, 4, G.tY - 8, c.W - 8, G.tH + 30, { r: 8, fill: K.rgba(t.panel, 0.55) });
        rows.forEach((row, ri) => {
          const yc = G.tY + ri * G.tRowH + G.tRowH / 2;
          const hi = yc - G.tRowH * 0.3, lo = yc + G.tRowH * 0.3;
          D.label(g, row.name, 12, yc, { size: G.nar ? 10.5 : 11.5, bold: true, mono: true, color: row.col || t.ink });
          g.save();
          g.beginPath();
          g.rect(tx0, G.tY - 6, Math.max(0, Math.min(tw, now * sw)), G.tH + 8);
          g.clip();
          if (row.kind === 'clk') {
            g.strokeStyle = t.muted;
            g.lineWidth = 1.8;
            g.beginPath();
            g.moveTo(tx0, lo);
            for (let k = 0; k <= n; k++) {
              const xe = tx0 + k * sw;
              if (k > 0) {
                g.lineTo(xe, lo);
                g.lineTo(xe, hi);
                g.lineTo(xe + sw * 0.3, hi);
                g.lineTo(xe + sw * 0.3, lo);
              }
            }
            g.lineTo(tx0 + (n + 0.6) * sw, lo);
            g.stroke();
          } else if (row.kind === 'bit') {
            g.fillStyle = K.rgba(row.col || t.trace2, t.dark ? 0.16 : 0.1);
            for (let k = 0; k < n; k++) if (row.v(k)) g.fillRect(tx0 + (k === 0 ? 0 : k * sw + 4), hi, sw, lo - hi);
            g.strokeStyle = row.col || t.trace2;
            g.lineWidth = 2;
            g.beginPath();
            for (let k = 0; k <= n; k++) {
              // control signals change just after an edge
              const v = k < n ? row.v(k) : 0;
              const xa = tx0 + (k === 0 ? 0 : k * sw + 4), xb = tx0 + (k + 1) * sw + 4;
              const y = v ? hi : lo;
              if (k === 0) g.moveTo(xa, y);
              else g.lineTo(xa, y);
              g.lineTo(Math.min(xb, tx0 + (n + 0.6) * sw), y);
            }
            g.stroke();
          } else {
            for (let k = 0; k <= n; k++) {
              const v = row.v(k);
              if (v == null) continue;
              const xa = tx0 + (k === 0 ? 0 : k * sw + 3), xb = Math.min(tx0 + (k + 1) * sw + 3, tx0 + (n + 0.6) * sw);
              const changed = k === 0 || hist[k - 1][row.name] !== v;
              g.strokeStyle = t.digital;
              g.lineWidth = 1.5;
              g.beginPath();
              g.moveTo(xa + (changed && k ? 3 : 0), hi);
              g.lineTo(xb, hi);
              g.moveTo(xa + (changed && k ? 3 : 0), lo);
              g.lineTo(xb, lo);
              if (changed && k) {
                g.moveTo(xa, yc);
                g.lineTo(xa + 3, hi);
                g.moveTo(xa, yc);
                g.lineTo(xa + 3, lo);
              }
              g.stroke();
              if (changed) D.label(g, P.bin ? X.hex(v) + 'h' : String(v), xa + 6, yc, { size: G.nar ? 9.5 : 10.5, mono: true, bold: true, color: t.digital });
            }
          }
          g.restore();
        });
        // edge lines and numbers
        for (let k = 1; k <= n; k++) {
          const xe = tx0 + k * sw;
          g.save();
          g.strokeStyle = t.grid;
          g.setLineDash([3, 4]);
          g.beginPath();
          g.moveTo(xe + 0.5, G.tY - 4);
          g.lineTo(xe + 0.5, G.tY + G.tH);
          g.stroke();
          g.restore();
          D.label(g, String(k), xe, G.tY + G.tH + 10, { align: 'center', size: 9.5, color: t.muted });
        }
        D.label(g, 'rising edges', tx0 + tw, G.tY + G.tH + 22, { align: 'right', size: 9.5, color: t.muted });
        // cursor
        const xc = tx0 + Math.min(now, n + 0.55) * sw;
        X.wire(g, [[xc, G.tY - 6], [xc, G.tY + G.tH]], { col: t.accent, w: 1.6, dash: [4, 3] });

        upd();
        // ---------- narration
        let md;
        if (done()) md = P.note + ' The program has ended.';
        else {
          const off = C.stmts.filter((s) => s.cond && !C.k[s.cond]);
          md = '**Cycle ' + (cyc + 1) + ':** ' + (act.length ? act.map((s) => '`' + s.dst + ' ← ' + s.op + '`').join(' and ') + ' at the next edge' : 'no transfer') + (off.length ? ' — `' + off.map((s) => s.dst + ' ← ' + s.op).join(', ') + '` is skipped because $K_1 = 0$' : '') + '. ' + P.note;
        }
        say(md);
      }

      const loop = ctx.loop((dt) => {
        if (lastEdgeT >= 0) lastEdgeT += dt;
        if (!done()) {
          phase += dt * RATE;
          if (phase >= 1) edge();
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { reset(); ctx.emit(api.state()); }, stepDt: 0.25 / RATE });

      const progSel = ctx.select({ label: 'Program', options: PROGRAMS.map((p) => [p.id, p.title]), value: P.id, onChange: (v) => setProgram(v) });
      ctx.button('Clock ↑', () => { edge(); loop.redraw(); }, 'primary');
      const roC = ctx.readout('Cycle');
      const roS = ctx.readout('Control signals');
      const upd = () => {
        roC.set(done() ? 'done' : String(cyc + 1));
        const s = signals(cyc);
        roS.set(Object.keys(s).length ? Object.keys(s).map((k) => k + '=' + s[k]).join(' ') : '—');
      };
      function setProgram(id) {
        P = byId(id);
        progSel.input.value = P.id;
        reset();
        loop.redraw();
        ctx.emit(api.state());
      }
      const api = {
        state() {
          return Object.assign({ program: P.id, cycle: cyc, cycles: P.cycles.length, done: done(), regs: Object.assign({}, regs), signals: signals(cyc) }, regs);
        },
        set(p) {
          if (p.program && p.program !== P.id) setProgram(p.program);
          if (p.reset) reset();
          if (p.edges) for (let i = 0; i < Number(p.edges); i++) edge();
          if (p.run) while (!done()) edge();
          loop.redraw();
          ctx.emit(api.state());
        },
        destroy() {},
      };
      return api;
    },
  });
})();
