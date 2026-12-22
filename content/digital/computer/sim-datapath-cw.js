/* Digital → Computer design: datapath-control-word — program the course's 8-bit datapath one control
 * word at a time. Register file (4 × 8, two read ports, one write port), constant input K, one-place
 * shifter, ALU, 16-byte memory and write-back multiplexer. Every field of the 16-bit control word can be
 * set with the controls or by clicking its bits; Clock ↑ performs the transfer. Challenges are checked
 * by replaying the learner's words on random register and memory contents.
 * Uses EL.rtlKit, EL.blocksKit. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const X = EL.rtlKit;

  const DW = 520, DH = 376; // design box of the datapath drawing
  const MEM0 = [3, 141, 59, 26, 53, 37, 97, 120, 0, 255, 64, 8, 15, 200, 42, 99];
  const REGS0 = [12, 45, 30, 7];
  const u8 = X.u8;

  /* Challenges: keep = registers that must end unchanged; memory must end unchanged unless mem is set. */
  const CH = [
    { id: 'free', name: 'Free play' },
    { id: 'add', name: 'R2 ← R0 + R1', best: 1, keep: [0, 1, 3], init: [25, 17, 0, 99], goal: (a, b) => b.regs[2] === u8(a.regs[0] + a.regs[1]) },
    { id: 'triple', name: 'R1 ← 3 × R1', best: 1, keep: [0, 2, 3], init: [5, 21, 8, 60], goal: (a, b) => b.regs[1] === u8(3 * a.regs[1]), hint: 'Two copies of R1 can reach the ALU at once, one of them through the shifter.' },
    { id: 'sum2', name: 'R3 ← R1 + 2 × R2', best: 1, keep: [0, 1, 2], init: [12, 45, 30, 7], goal: (a, b) => b.regs[3] === u8(a.regs[1] + 2 * a.regs[2]), hint: 'The shifter sits on the B side of the ALU.' },
    { id: 'neg', name: 'R2 ← −R2', best: 1, keep: [0, 1, 3], init: [9, 77, 20, 3], goal: (a, b) => b.regs[2] === u8(-a.regs[2]), hint: 'Two clocks are easy (complement, then add 1). For one clock: what is R2 − 2 × R2?' },
    { id: 'swap', name: 'Swap R1 and R2', best: 3, keep: [0, 3], init: [11, 25, 90, 4], goal: (a, b) => b.regs[1] === a.regs[2] && b.regs[2] === a.regs[1], note: 'R0, R3 and the memory must keep their values.', hint: 'Without a spare register, XOR (or add and subtract) three times.' },
    { id: 'load', name: 'R0 ← M[5] + 10', best: 3, keep: [1, 2, 3], init: [0, 14, 3, 200], goal: (a, b) => b.regs[0] === u8(a.mem[5] + 10), note: 'R1 to R3 must keep their values.', hint: 'The memory address comes from bus A, so 5 must first be in a register.' },
    { id: 'store', name: 'M[R3] ← R1 + R2', best: 2, keep: [1, 2, 3], mem: true, init: [0, 30, 12, 9], goal: (a, b) => b.mem[a.regs[3] & 15] === u8(a.regs[1] + a.regs[2]) && b.mem.every((v, i) => i === (a.regs[3] & 15) || v === a.mem[i]), note: 'Address = low 4 bits of R3. R0 may change; R1 to R3 must not.', hint: 'Memory data comes from the B operand, not from the ALU.' },
  ];
  const chById = (id) => CH.find((c) => c.id === id) || CH[0];
  // function names for the select box (plain words read better than ⊕ ∧ ∨ in a native menu)
  const WORDS = ['A', 'A + 1', 'A − 1', 'A (carry out 1)', 'A + B', 'A + B + 1', 'A + not B  (A − B − 1)', 'A − B', 'B', 'A AND B', 'A OR B', 'A XOR B', 'NOT A', 'NOT B', 'A AND NOT B', '0'];

  EL.sim('datapath-control-word', {
    title: 'Program a datapath with control words',
    kind: 'bench',
    category: 'digital',
    subcategory: 'computer',
    description: 'An 8-bit datapath: a register file with two read ports and one write port, a constant input, a shifter, an ALU, a small memory and a write-back multiplexer. Set the 16-bit control word field by field, clock it, and solve the challenges in as few clocks as you can.',
    howto:
      '* The control word, from the left: **SA**, **SB** (registers on buses A and B), **BK** (B operand: register or constant K), **SH** (shift B: 00 none, 01 left, 10 right, 11 arithmetic right), **FN** (ALU function), **MR** (write back the ALU result F or memory data), **MW** (memory write), **DST** (destination register) and **WE** (register write enable).\n' +
      '* Set fields with the controls, or click single bits of the word on the right. The lit wires show which paths the word uses; the values on them are what the combinational logic produces *before* the clock edge.\n' +
      '* **Clock ↑** performs the register transfer and logs it; **Undo** takes the last clock back.\n' +
      '* The memory address is the low 4 bits of bus A. Data written to memory is the B operand after the K multiplexer, before the shifter.\n' +
      '* Pick a **challenge**: your words are replayed on random register and memory contents, so the answer must work for any values, not just the ones on screen.',
    defaults: { challenge: 'free' },
    create(root, params, ctx) {
      let f = { sa: 1, sb: 2, bk: 0, sh: 1, fn: 4, mr: 0, mw: 0, dst: 3, we: 1, k: 10 };
      let ch = chById(params.challenge);
      let start = { regs: REGS0.slice(), mem: MEM0.slice() };
      let regs = start.regs.slice(), mem = start.mem.slice();
      let prog = [], hist = [], log = [], nLog = 0;
      let status = null; // {ok, clocks, msg}
      let solvedIn = null;
      let anim = null; // {t, path, val, dst, cell}
      let flash = { reg: -1, cell: -1, t: 0 };
      let bitRects = [];
      const say = K.narrator(ctx);
      const reduced = () => EL.settings.get('motion') === 'reduced';

      function geo(W) {
        const nar = W < 820;
        const G = { nar };
        if (nar) {
          G.dg = { x: 2, y: 4, w: W - 4 };
          G.dg.h = G.dg.w * (DH / DW);
          G.pn = { x: 8, y: G.dg.y + G.dg.h + 16, w: W - 16 };
        } else {
          const dw = Math.min(W * 0.56, 640);
          G.dg = { x: 4, y: 6, w: dw, h: dw * (DH / DW) };
          G.pn = { x: dw + 26, y: 12, w: W - dw - 34 };
        }
        G.cell = Math.min(16, Math.floor((G.pn.w - 8 * 5) / 17));
        G.gap = G.cell >= 14 ? 6 : 4;
        G.rowH = nar ? 19 : 20;
        G.pnH = 34 + 36 + 40 + 34 + (ch.id === 'free' ? 0 : 84) + 26 + G.rowH * 6 + 6;
        G.H = nar ? G.pn.y + G.pnH : Math.max(G.dg.y + G.dg.h + 8, G.pn.y + G.pnH);
        return G;
      }
      const c = K.canvas(ctx, root, (w) => geo(w).H);
      const g = c.g;

      /* ---------------- what the current word uses */
      function uses() {
        const op = X.FN[f.fn];
        const alu = f.we && !f.mr;
        const memRd = f.we && f.mr;
        const memWr = !!f.mw;
        const useA = (alu && op.use.indexOf('A') >= 0) || memRd || memWr;
        const useBop = (alu && op.use.indexOf('B') >= 0) || memWr;
        const useShift = alu && op.use.indexOf('B') >= 0;
        return { alu, memRd, memWr, useA, useBop, useBreg: useBop && !f.bk, useK: useBop && !!f.bk, useShift, addr: memRd || memWr };
      }

      /* ---------------- challenge check: replay the program on the real start and on random starts */
      function runProg(st, p) {
        let s = { regs: st.regs.slice(), mem: st.mem.slice() };
        p.forEach((w) => {
          const r = X.cwExec(s, w);
          s = { regs: r.regs, mem: r.mem };
        });
        return s;
      }
      function rnd() {
        return Math.floor(Math.random() * 256);
      }
      function check() {
        if (ch.id === 'free') return (status = null);
        if (!prog.length) return (status = { ok: false, clocks: 0, msg: 'Set a control word and press Clock ↑.' });
        const starts = [start];
        for (let i = 0; i < 12; i++) starts.push({ regs: [rnd(), rnd(), rnd(), rnd()], mem: Array.from({ length: 16 }, rnd) });
        let why = '';
        const ok = starts.every((s0, i) => {
          const s1 = runProg(s0, prog);
          if (!ch.goal(s0, s1)) return (why = i ? 'works for these values but not for others' : 'not reached yet'), false;
          const bad = ch.keep.find((r) => s1.regs[r] !== s0.regs[r]);
          if (bad != null) return (why = 'R' + bad + ' was changed'), false;
          if (!ch.mem && s1.mem.some((v, j) => v !== s0.mem[j])) return (why = 'the memory was changed'), false;
          return true;
        });
        if (ok && (solvedIn == null || prog.length < solvedIn)) solvedIn = prog.length;
        status = { ok, clocks: prog.length, msg: why };
        return status;
      }

      /* ---------------- drawing */
      function draw(dt) {
        const t = ctx.theme();
        const G = geo(c.W);
        c.clear();
        if (anim) {
          anim.t += dt / 0.75;
          if (anim.t >= 1) {
            flash = { reg: anim.dst, cell: anim.cell, t: 1 };
            anim = null;
          }
        } else if (flash.t > 0) flash.t = Math.max(0, flash.t - dt / 0.6);
        if (!anim && flash.t <= 0) loop.pause();

        const r = X.cwExec({ regs, mem }, f);
        const u = uses();
        const op = X.FN[f.fn];
        const Fz = K.fit(G.dg.w, G.dg.h, DW, DH);
        const P = (x, y) => [G.dg.x + Fz.X(x), G.dg.y + Fz.Y(y)];
        const s = Fz.s;
        const fs = (v) => v * Math.max(G.nar ? 0.92 : 0.86, Math.min(1.12, s));
        const live = t.accent, dim = K.rgba(t.muted, 0.5);
        const ctl = (txt, x, y, on, align) => D.label(g, txt, ...P(x, y), { align: align || 'right', size: fs(10.5), bold: true, mono: true, color: on ? t.digital : t.muted });
        const wire = (pts, on, o = {}) => X.wire(g, pts.map((q) => P(q[0], q[1])), { col: on ? o.col || live : dim, w: on ? 2.6 : 1.4, arrow: o.arrow, head: 7 });
        const tok = (x, y, v, on) => X.token(g, ...P(x, y), String(v), on ? t.digital : t.muted, { size: fs(10.5), glow: on ? 6 : 0 });

        // ---------- wires (drawn first)
        const busA = [[238, 98], [238, 238], [268, 238], [268, 248]];
        wire(busA, u.useA);
        wire([[402, 98], [402, 152]], u.useBreg);
        wire([[444, 144], [444, 152]], u.useK);
        wire([[423, 172], [423, 198]], u.useShift);
        wire([[423, 222], [423, 238], [392, 238], [392, 248]], u.useShift);
        // memory address (from bus A) and data in (B operand), with a hop where data-in crosses bus A
        wire([[238, 216], [126, 216]], u.addr, { arrow: true });
        wire([[423, 186], [244, 186]], u.memWr);
        wire([[232, 186], [126, 186]], u.memWr, { arrow: true });
        {
          const pc = P(238, 186);
          g.save();
          g.strokeStyle = u.memWr ? live : dim;
          g.lineWidth = u.memWr ? 2.6 : 1.4;
          g.beginPath();
          g.arc(pc[0], pc[1], 6 * s, Math.PI, 0);
          g.stroke();
          g.restore();
        }
        if (u.memWr) X.wire(g, [P(423, 172), P(423, 186)], { col: live, w: 2.6 });
        wire([[64, 280], [64, 316], [282, 316], [282, 328]], u.memRd);
        wire([[330, 300], [330, 328]], u.alu);
        wire([[410, 274], [440, 274]], u.alu, { arrow: true });
        const loopPts = [[306, 348], [306, 364], [510, 364], [510, 60], [488, 60]];
        wire(loopPts, !!f.we, { arrow: true });
        // dots at taps
        const dot = (x, y, on) => {
          const p = P(x, y);
          g.save();
          g.fillStyle = on ? live : dim;
          g.beginPath();
          g.arc(p[0], p[1], 3.2 * Math.max(0.8, s), 0, Math.PI * 2);
          g.fill();
          g.restore();
        };
        dot(238, 216, u.addr);
        dot(423, 186, u.memWr);

        // ---------- register file
        {
          const p = P(150, 22);
          K.panel(g, p[0], p[1], 338 * s, 76 * s, { r: 8, fill: K.rgba(t.panel, 0.6), stroke: t.line, lw: 1.2 });
          D.label(g, 'register file', ...P(150, 11), { size: fs(10.5), bold: true, color: t.muted });
          for (let i = 0; i < 4; i++) {
            const q = P(160 + 82 * i, 40);
            const isA = u.useA && f.sa === i, isB = u.useBreg && f.sb === i;
            const fl = flash.reg === i ? flash.t : 0;
            X.reg(g, q[0], q[1], 74 * s, 46 * s, { name: 'R' + i, val: regs[i], active: isA || isB, flash: fl, size: fs(15), binSize: fs(9.5), nameSize: fs(11) });
            // read-port lines
            if (isA) X.wire(g, [P(197 + 82 * i, 86), P(238, 98)], { col: live, w: 2.2 });
            if (isB) X.wire(g, [P(197 + 82 * i, 86), P(402, 98)], { col: live, w: 2.2 });
            if (f.we && f.dst === i) {
              g.save();
              g.strokeStyle = t.digital;
              g.lineWidth = 1.6;
              g.setLineDash([4, 3]);
              D.roundRect(g, q[0] - 3.5 * s, q[1] - 3.5 * s, 81 * s, 53 * s, 8 * s);
              g.stroke();
              g.restore();
            }
          }
          ctl('SA ' + X.bin(f.sa, 2), 232, 108, u.useA);
          ctl('SB ' + X.bin(f.sb, 2), 396, 107, u.useBreg);
          ctl('WE ' + f.we + '  DST ' + X.bin(f.dst, 2), 510, 11, !!f.we);
        }
        // ---------- K, B multiplexer, shifter
        {
          const kp = P(424, 126);
          K.panel(g, kp[0], kp[1], 40 * s, 18 * s, { r: 5, fill: t.panel, stroke: u.useK ? live : t.ink, lw: u.useK ? 2 : 1.3 });
          D.label(g, 'K ' + f.k, ...P(444, 135.5), { align: 'center', size: fs(10), bold: true, mono: true, color: u.useK ? t.accent : t.ink });
          const mp = P(381, 152);
          X.mux(g, mp[0], mp[1], 84 * s, 20 * s, { n: 2, dir: 'down', sel: f.bk, active: u.useBop, inLabels: ['0', '1'], inSize: fs(8.5), slope: 0.18 });
          ctl('BK ' + f.bk, 377, 163, u.useBop);
          const sp = P(386, 198);
          K.panel(g, sp[0], sp[1], 74 * s, 24 * s, { r: 5, fill: u.useShift && f.sh ? K.rgba(t.accent, t.dark ? 0.14 : 0.07) : t.panel, stroke: u.useShift ? live : t.ink, lw: u.useShift ? 2 : 1.3 });
          D.label(g, f.sh ? 'shift ' + X.SH[f.sh].mn : 'no shift', ...P(423, 210.5), { align: 'center', size: fs(10.5), bold: true, color: t.ink });
          ctl('SH ' + X.bin(f.sh, 2), 380, 210, u.useShift);
          if (u.useShift) D.label(g, String(r.bs), ...P(466, 230), { size: fs(10), bold: true, mono: true, color: t.digital });
        }
        // ---------- ALU and flags
        {
          const ap = P(230, 248);
          X.aluShape(g, ap[0], ap[1], 200 * s, 52 * s, { label: 'ALU', size: fs(12), col: u.alu ? live : t.ink, lw: u.alu ? 2.2 : 1.6 });
          D.label(g, op.rtl + (f.fn === 3 ? ' (C=1)' : ''), ...P(330, 292), { align: 'center', size: fs(9.5), bold: true, mono: true, color: u.alu ? t.accent : t.muted });
          ctl('FN ' + X.fnBits(f.fn), 236, 268, u.alu);
          const fp = P(440, 258);
          K.panel(g, fp[0], fp[1], 62 * s, 34 * s, { r: 6, fill: t.panel, stroke: u.alu ? t.ink : t.line, lw: 1.3 });
          ['Z', 'N', 'C', 'V'].forEach((nm, i) => {
            const v = r.alu[nm.toLowerCase()];
            D.label(g, nm, ...P(450 + 14 * i, 267), { align: 'center', size: fs(9), bold: true, color: t.muted });
            D.label(g, String(v), ...P(450 + 14 * i, 282), { align: 'center', size: fs(11), bold: true, mono: true, color: v ? t.high : t.muted });
          });
          D.label(g, 'flags', ...P(471, 302), { align: 'center', size: fs(9), color: t.muted });
        }
        // ---------- memory
        {
          const mp = P(4, 136);
          K.panel(g, mp[0], mp[1], 120 * s, 144 * s, { r: 8, fill: K.rgba(t.panel, 0.6), stroke: u.addr ? live : t.line, lw: u.addr ? 1.8 : 1.2 });
          D.label(g, 'memory', ...P(12, 148), { size: fs(10.5), bold: true, color: t.ink });
          ctl('MW ' + f.mw, 118, 148, !!f.mw);
          for (let cc = 0; cc < 4; cc++) D.label(g, String(cc), ...P(34 + cc * 24, 161), { align: 'center', size: fs(8.5), color: t.muted });
          for (let rr = 0; rr < 4; rr++) {
            D.label(g, String(rr * 4), ...P(14, 179 + rr * 25), { align: 'center', size: fs(8.5), color: t.muted });
            for (let cc = 0; cc < 4; cc++) {
              const ad = rr * 4 + cc;
              const q = P(23 + cc * 24, 168 + rr * 25);
              const on = u.addr && r.addr === ad;
              const fl = flash.cell === ad ? flash.t : 0;
              K.panel(g, q[0], q[1], 22 * s, 22 * s, { r: 4, fill: fl > 0 ? K.rgba(t.accent, 0.15 + 0.3 * fl) : on ? K.rgba(t.accent, t.dark ? 0.2 : 0.1) : t.bg, stroke: on || fl > 0 ? t.accent : t.line, lw: on ? 1.8 : 1 });
              D.label(g, String(mem[ad]), q[0] + 11 * s, q[1] + 11.5 * s, { align: 'center', size: Math.min(fs(9.5), 22 * s / 1.9), bold: on, mono: true, color: on ? t.accent : t.ink });
            }
          }
        }
        // ---------- write-back multiplexer
        {
          const wp = P(258, 328);
          X.mux(g, wp[0], wp[1], 96 * s, 20 * s, { n: 2, dir: 'down', sel: f.mr ? 0 : 1, active: !!f.we, inLabels: ['1', '0'], inSize: fs(8.5), slope: 0.18 });
          ctl('MR ' + f.mr, 254, 339, !!f.we);
          D.label(g, 'write data', ...P(500, 356), { align: 'right', size: fs(9.5), color: f.we ? t.accent : t.muted });
        }
        // ---------- values on the wires
        tok(238, 150, r.a, u.useA);
        tok(402, 134, r.bReg, u.useBreg);
        if (u.addr) tok(180, 216, r.addr, true);
        if (u.memWr) tok(330, 186, r.bm, true);
        if (u.memRd) tok(176, 316, r.mOut, true);
        if (u.alu) tok(330, 314, r.alu.f, true);
        D.label(g, 'A', ...P(244, 126), { size: fs(10), bold: true, color: t.muted });
        D.label(g, 'B', ...P(408, 112), { size: fs(10), bold: true, color: t.muted });
        // moving value after a clock
        if (anim) {
          const e = X.ease(anim.t);
          const pts = anim.path.map((q) => P(q[0], q[1]));
          const L = D.pathLength(pts);
          const pp = D.pointAt(pts, e * L);
          X.token(g, pp[0], pp[1], String(anim.val), t.accent, { size: fs(11), glow: 12 });
          if (anim.mpath) {
            const mp = anim.mpath.map((q) => P(q[0], q[1]));
            const q2 = D.pointAt(mp, e * D.pathLength(mp));
            X.token(g, q2[0], q2[1], String(anim.mval), t.accent, { size: fs(11), glow: 12 });
          }
        }

        drawPanel(G, r, u);
        narrate(r, u);
      }

      function drawPanel(G, r, u) {
        const t = ctx.theme();
        const pn = G.pn;
        let y = pn.y;
        const word = X.cwEncode(f);
        D.label(g, 'Control word', pn.x, y + 8, { size: 13, bold: true, color: t.ink });
        D.label(g, X.hex(word, 4) + 'h' + (f.bk ? '  + K' : ''), pn.x + pn.w, y + 8, { align: 'right', size: 12, mono: true, color: t.muted });
        y += 40;
        // field strip with clickable bits
        const used = { sa: u.useA, sb: u.useBreg, bk: u.useBop, sh: u.useShift, fn: u.alu, mr: !!f.we, mw: !!f.mw, dst: !!f.we, we: !!f.we };
        const fields = X.CW.map((fd) => [fd.name, fd.bits, f[fd.key], used[fd.key]]);
        X.cwStrip(g, pn.x, y, fields, { cell: G.cell, gap: G.gap, h: 22, size: 12, nameSize: 10 });
        bitRects = [];
        let cx = pn.x;
        X.CW.forEach((fd) => {
          for (let i = 0; i < fd.bits; i++) bitRects.push({ key: fd.key, bit: fd.bits - 1 - i, x: cx + i * G.cell, y, w: G.cell, h: 22 });
          cx += fd.bits * G.cell + G.gap;
        });
        y += 36 + 14;
        X.cwStrip(g, pn.x, y, [['K (constant)', 8, f.k, u.useK]], { cell: G.cell, h: 22, size: 12, nameSize: 10 });
        for (let i = 0; i < 8; i++) bitRects.push({ key: 'k', bit: 7 - i, x: pn.x + i * G.cell, y, w: G.cell, h: 22 });
        D.label(g, '= ' + f.k, pn.x + 8 * G.cell + 10, y + 11.5, { size: 12, mono: true, color: u.useK ? t.accent : t.muted });
        y += 40;
        const rtl = X.cwRTL(f);
        const rs = X.fitSize(g, rtl, pn.w, 16, { mono: true, bold: true });
        D.label(g, rtl, pn.x, y + 6, { size: rs, bold: true, mono: true, color: f.we || f.mw ? t.accent : t.muted });
        y += 34;
        // challenge box
        if (ch.id !== 'free') {
          const st = status || check();
          const ok = st && st.ok;
          K.panel(g, pn.x - 2, y - 6, pn.w + 4, 74, { r: 8, fill: ok ? K.rgba(t.good, t.dark ? 0.16 : 0.08) : K.rgba(t.panel, 0.7), stroke: ok ? t.good : t.line, lw: ok ? 1.8 : 1 });
          const goal = 'Challenge: ' + ch.name;
          D.label(g, goal, pn.x + 6, y + 8, { size: X.fitSize(g, goal, pn.w - 12, 13, { bold: true }), bold: true, color: t.ink });
          const note = ch.note || 'The other registers and the memory must keep their values.';
          D.label(g, note, pn.x + 6, y + 26, { size: X.fitSize(g, note, pn.w - 12, 11), color: t.muted });
          let msg;
          if (!st || !st.clocks) msg = 'Not started: set a word, then Clock ↑.';
          else if (ok) msg = '✓ Solved in ' + st.clocks + (st.clocks === 1 ? ' clock' : ' clocks') + (st.clocks > ch.best ? ' (it can be done in ' + ch.best + ')' : st.clocks === ch.best ? ' (the fewest possible)' : '') + '.';
          else msg = 'After ' + st.clocks + (st.clocks === 1 ? ' clock' : ' clocks') + ': ' + st.msg + '.';
          D.label(g, msg, pn.x + 6, y + 46, { size: X.fitSize(g, msg, pn.w - 12, 12, { bold: true }), bold: true, color: ok ? t.good : st && st.clocks ? t.warn : t.muted });
          if (solvedIn != null && !ok) {
            const m2 = 'Solved earlier in ' + solvedIn + '; press Reset to try again.';
            D.label(g, m2, pn.x + 6, y + 62, { size: X.fitSize(g, m2, pn.w - 12, 10.5), color: t.muted });
          }
          y += 84;
        }
        // trace
        D.label(g, 'Clocked so far' + (nLog ? ' (' + nLog + ')' : ''), pn.x, y + 6, { size: 12, bold: true, color: t.ink });
        y += 18;
        const cw = [24, 50, 0, G.nar ? 104 : 120];
        cw[2] = pn.w - cw[0] - cw[1] - cw[3];
        const xs = [pn.x, pn.x + cw[0], pn.x + cw[0] + cw[1], pn.x + cw[0] + cw[1] + cw[2]];
        const rows = log.slice(-5);
        K.panel(g, pn.x - 4, y - 2, pn.w + 8, G.rowH * (rows.length + 1) + 4, { r: 7, fill: K.rgba(t.panel, t.dark ? 0.6 : 0.7) });
        ['#', 'word', 'register transfer', 'result'].forEach((h, i) => D.label(g, h, xs[i] + 4, y + G.rowH / 2, { size: 10.5, bold: true, color: t.muted }));
        rows.forEach((e, k) => {
          const yy = y + G.rowH * (k + 1) + G.rowH / 2;
          const last = k === rows.length - 1;
          D.label(g, String(e.n), xs[0] + 4, yy, { size: 11, mono: true, color: t.muted });
          D.label(g, e.hex, xs[1] + 4, yy, { size: 11, mono: true, color: t.ink });
          D.label(g, e.rtl, xs[2] + 4, yy, { size: X.fitSize(g, e.rtl, cw[2] - 8, 11, { mono: true }), mono: true, bold: last, color: last ? t.accent : t.ink });
          D.label(g, e.res, xs[3] + 4, yy, { size: X.fitSize(g, e.res, cw[3] - 6, 11, { mono: true }), mono: true, color: t.ink });
        });
        if (!rows.length) D.label(g, 'nothing yet', xs[2] + 4, y + G.rowH * 1.5, { size: 11, color: t.muted });
      }

      function narrate(r, u) {
        const op = X.FN[f.fn];
        const reg = (i) => 'R' + i + ' (' + regs[i] + ')';
        let md = '';
        if (u.alu) {
          if (op.use.indexOf('A') >= 0) md += '**SA = ' + X.bin(f.sa, 2) + '** puts ' + reg(f.sa) + ' on bus A. ';
          if (op.use.indexOf('B') >= 0) {
            md += f.bk ? '**BK = 1** takes the constant K = ' + f.k + ' as the B operand' : '**SB = ' + X.bin(f.sb, 2) + '** puts ' + reg(f.sb) + ' on bus B';
            md += f.sh ? ' and **SH = ' + X.bin(f.sh, 2) + '** shifts it (' + X.SH[f.sh].desc + ') to ' + r.bs + '. ' : '. ';
          }
          md += '**FN = ' + X.fnBits(f.fn) + '**: $F = ' + op.tex + '$ = **' + r.alu.f + '**, flags Z' + r.alu.z + ' N' + r.alu.n + ' C' + r.alu.c + ' V' + r.alu.v + '. ';
          md += '**MR = 0** routes F to the write port, and with **WE = 1, DST = ' + X.bin(f.dst, 2) + '** the clock edge loads R' + f.dst + ' ← ' + r.alu.f + '. ';
        } else if (u.memRd) {
          md += 'Bus A carries ' + reg(f.sa) + ', so the address is ' + r.addr + ' (its low 4 bits). **MR = 1** routes the memory data M[' + r.addr + '] = ' + r.mOut + ' to the write port; at the clock edge R' + f.dst + ' ← ' + r.mOut + '. ';
        } else if (!f.we) md += '**WE = 0**: no register is loaded at the clock edge' + (f.mw ? '' : ', so this word does nothing (a no-operation)') + '. ';
        if (f.mw) md += '**MW = 1**: M[' + r.addr + '] ← ' + r.bm + ' (the B operand' + (f.bk ? ', here the constant K' : ' from ' + reg(f.sb)) + ') at the clock edge. ';
        say(md);
      }

      const loop = ctx.loop((dt) => draw(dt || 0), { autoplay: false });

      /* ---------------- actions */
      function clockOnce(animate) {
        const before = { regs: regs.slice(), mem: mem.slice() };
        const w = Object.assign({}, f);
        const r = X.cwExec(before, w);
        hist.push({ regs: before.regs, mem: before.mem, prog: prog.length, log: log.length, n: nLog });
        if (hist.length > 60) hist.shift();
        regs = r.regs;
        mem = r.mem;
        prog.push(w);
        nLog++;
        const res = [];
        if (w.we) res.push('R' + w.dst + '=' + r.wb);
        if (w.mw) res.push('M[' + r.addr + ']=' + r.bm);
        log.push({ n: nLog, hex: X.hex(X.cwEncode(w), 4), rtl: X.cwRTL(w), res: res.join(', ') || '—' });
        if (log.length > 40) log.shift();
        check();
        if (animate && !reduced() && (w.we || w.mw)) {
          anim = { t: 0, path: [[306, 348], [306, 364], [510, 364], [510, 60], [488, 60], [234 + 82 * w.dst, 60]], val: r.wb, dst: w.we ? w.dst : -1, cell: w.mw ? r.addr : -1 };
          if (!w.we) anim.path = null;
          if (w.mw) {
            anim.mpath = [[423, 186], [126, 186], [34 + (r.addr % 4) * 24, 186]];
            anim.mval = r.bm;
          }
          if (!anim.path) {
            anim.path = anim.mpath;
            anim.val = anim.mval;
            anim.mpath = null;
          }
          loop.play();
        } else {
          flash = { reg: w.we ? w.dst : -1, cell: w.mw ? r.addr : -1, t: 1 };
          loop.play();
        }
      }
      function undo() {
        const h = hist.pop();
        if (!h) return;
        regs = h.regs;
        mem = h.mem;
        prog.length = h.prog;
        log.length = Math.min(log.length, h.log);
        nLog = h.n;
        anim = null;
        check();
        changed();
      }
      function resetAll(newStart) {
        if (newStart) start = newStart;
        regs = start.regs.slice();
        mem = start.mem.slice();
        prog = [];
        hist = [];
        log = [];
        nLog = 0;
        anim = null;
        flash = { reg: -1, cell: -1, t: 0 };
        solvedIn = null;
        status = null;
        check();
      }
      function setChallenge(id) {
        ch = chById(id);
        resetAll({ regs: (ch.init || REGS0).slice(), mem: MEM0.slice() });
        selCh.input.value = ch.id;
        c.fit();
      }

      /* ---------------- controls */
      const regOpts = [0, 1, 2, 3].map((i) => [i, 'R' + i]);
      const gSrc = ctx.group('Operands');
      const segSA = ctx.segmented({ label: 'SA (bus A)', options: regOpts, value: f.sa, group: gSrc, onChange: (v) => edit({ sa: Number(v) }) });
      const segSB = ctx.segmented({ label: 'SB (bus B)', options: regOpts, value: f.sb, group: gSrc, onChange: (v) => edit({ sb: Number(v) }) });
      const segBK = ctx.segmented({ label: 'BK (B operand)', options: [[0, 'bus B'], [1, 'K']], value: f.bk, group: gSrc, onChange: (v) => edit({ bk: Number(v) }) });
      const slK = ctx.slider({ label: 'Constant K', min: 0, max: 255, step: 1, value: f.k, group: gSrc, fmt: (v) => v + ' = ' + X.bin8(v), onInput: (v) => edit({ k: v }) });
      slK.style.flexBasis = slK.style.minWidth = '15.5rem'; // room for the label beside "255 = 1111 1111" on one line
      const gFu = ctx.group('Function unit');
      const segSH = ctx.segmented({ label: 'SH (shift B)', options: [[0, 'none'], [1, 'sl'], [2, 'sr'], [3, 'asr']], value: f.sh, group: gFu, onChange: (v) => edit({ sh: Number(v) }) });
      const selFN = ctx.select({ label: 'FN (ALU function)', options: X.FN.map((o) => [o.code, X.fnBits(o.code) + '   F = ' + WORDS[o.code]]), value: f.fn, group: gFu, onChange: (v) => edit({ fn: Number(v) }) });
      const gWb = ctx.group('Write back');
      const segMR = ctx.segmented({ label: 'MR (write data)', options: [[0, 'ALU F'], [1, 'memory']], value: f.mr, group: gWb, onChange: (v) => edit({ mr: Number(v) }) });
      const segDST = ctx.segmented({ label: 'DST', options: regOpts, value: f.dst, group: gWb, onChange: (v) => edit({ dst: Number(v) }) });
      const tgWE = ctx.toggle({ label: 'WE (load register)', value: !!f.we, group: gWb, onChange: (v) => edit({ we: v ? 1 : 0 }) });
      const tgMW = ctx.toggle({ label: 'MW (write memory)', value: !!f.mw, group: gWb, onChange: (v) => edit({ mw: v ? 1 : 0 }) });
      const gRun = ctx.group('Run');
      ctx.button('Clock ↑', () => { clockOnce(true); changed(); }, 'primary', null, gRun);
      ctx.button('Undo', () => undo(), '', null, gRun);
      ctx.button('Reset', () => { resetAll(); changed(); }, '', null, gRun);
      ctx.button('Random values', () => { resetAll({ regs: [0, 1, 2, 3].map(rnd), mem: Array.from({ length: 16 }, rnd) }); changed(); }, '', null, gRun);
      const gCh = ctx.group('Challenge');
      const selCh = ctx.select({ label: 'Goal', options: CH.map((o) => [o.id, o.name + (o.best ? '  (' + o.best + (o.best === 1 ? ' clock)' : ' clocks)') : '')]), value: ch.id, group: gCh, onChange: (v) => { setChallenge(v); changed(); } });
      ctx.button('Hint', () => {
        EL.ui.toast(ch.hint || 'Pick a challenge first.', 'info', 7000);
      }, '', null, gCh);
      const roW = ctx.readout('Control word');

      function sync() {
        segSA.set(f.sa);
        segSB.set(f.sb);
        segBK.set(f.bk);
        slK.set(f.k);
        segSH.set(f.sh);
        selFN.input.value = String(f.fn);
        segMR.set(f.mr);
        segDST.set(f.dst);
        tgWE.input.checked = !!f.we;
        tgMW.input.checked = !!f.mw;
      }
      function edit(p) {
        Object.assign(f, p);
        changed();
      }
      function changed() {
        roW.set(X.cwBits(f) + (f.bk ? '  K=' + f.k : ''));
        loop.redraw();
        ctx.emit(api.state());
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hit = bitRects.find((q) => p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h);
        if (!hit) return;
        f[hit.key] ^= 1 << hit.bit;
        sync();
        changed();
      });

      function parseWord(w) {
        if (typeof w === 'number') return X.cwDecode(w & 0xffff);
        const s = String(w).replace(/[\s_]/g, '');
        if (/^[01]{16}$/.test(s)) return X.cwDecode(parseInt(s, 2));
        return null;
      }
      function applyFields(p) {
        X.CW.forEach((fd) => {
          if (p[fd.key] != null) f[fd.key] = Number(p[fd.key]) & ((1 << fd.bits) - 1);
        });
        if (p.k != null) f.k = u8(Number(p.k));
      }

      const api = {
        state() {
          const r = X.cwExec({ regs, mem }, f);
          const st = ch.id === 'free' ? null : status || check();
          return {
            sa: f.sa, sb: f.sb, bk: f.bk, sh: f.sh, fn: f.fn, mr: f.mr, mw: f.mw, dst: f.dst, we: f.we, k: f.k,
            word: X.cwEncode(f), hex: X.hex(X.cwEncode(f), 4), bits: X.cwBits(f).replace(/ /g, ''), rtl: X.cwRTL(f),
            R0: regs[0], R1: regs[1], R2: regs[2], R3: regs[3], regs: regs.slice(), mem: mem.slice(),
            busA: r.a, busB: r.bReg, bOperand: r.bm, shifted: r.bs, f: r.alu.f, z: r.alu.z, n: r.alu.n, c: r.alu.c, v: r.alu.v,
            flags: X.flagStr(r.alu), addr: r.addr, memOut: r.mOut, writeData: r.wb,
            clocks: prog.length, challenge: ch.id, solved: !!(st && st.ok), solvedIn: solvedIn == null ? 0 : solvedIn, best: ch.best || 0,
            last: log.length ? log[log.length - 1].rtl : '',
          };
        },
        set(p) {
          p = p || {};
          if (p.challenge != null) setChallenge(String(p.challenge));
          if (p.reset) resetAll();
          if (p.regs || p.mem || p.R0 != null || p.R1 != null || p.R2 != null || p.R3 != null) {
            const nr = (p.regs || regs).map(u8);
            [0, 1, 2, 3].forEach((i) => p['R' + i] != null && (nr[i] = u8(Number(p['R' + i]))));
            const nm = p.mem ? Array.from({ length: 16 }, (_, i) => u8(p.mem[i] || 0)) : mem.slice();
            resetAll({ regs: nr, mem: nm });
          }
          if (p.word != null) {
            const d = parseWord(p.word);
            if (d) applyFields(Object.assign(d, { k: p.k != null ? p.k : f.k }));
          }
          applyFields(p);
          sync();
          if (p.program) p.program.forEach((w) => {
            const d = typeof w === 'object' ? Object.assign({}, X.cwZero(), w) : Object.assign(parseWord(w) || X.cwZero(), { k: f.k });
            applyFields(d);
            clockOnce(false);
          });
          for (let i = 0; i < (Number(p.clock) || 0); i++) clockOnce(false);
          if (p.undo) undo();
          sync();
          changed();
        },
        destroy() {},
      };
      check();
      changed();
      return api;
    },
  });
})();
