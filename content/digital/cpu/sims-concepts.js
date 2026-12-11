/* Concept sims for the computer lessons (EL.cpu machine underneath):
 *   instruction-cycle  animation: a stored program running one clock cycle at a time
 *   cpi-timing         single-cycle vs multi-cycle control on the same program
 *   addressing-modes   how each addressing mode finds its operand (effective address)
 *   stack-call         CALL, RET, PUSH and POP on the stack, nested subroutines
 * All drawing is done in design coordinates (a wide and a narrow layout) scaled to the canvas.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const C = EL.cpu;
  const hex2 = C.hex2;

  /* ------------------------------------------------------------- shared helpers */
  const reduced = () => EL.settings.get('motion') === 'reduced';
  const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

  /** Scale a design of size dw × dh into the canvas box; returns {s, ox, oy}. */
  function enter(g, box, dw, dh, max) {
    const s = Math.min(box.W / dw, box.H / dh, max || 1.25);
    const ox = (box.W - dw * s) / 2;
    const oy = Math.max(0, (box.H - dh * s) / 2);
    g.save();
    g.translate(ox, oy);
    g.scale(s, s);
    return { s, ox, oy };
  }

  /** A register box: name at the top left, value large in the middle, pending value on the right. */
  function regBox(g, t, x, y, w, h, name, val, o = {}) {
    const A = t.digital;
    const stroke = o.load ? t.warn : o.on ? A : K.rgba(t.ink, 0.55);
    K.panel(g, x, y, w, h, { r: 6, fill: o.load ? K.rgba(t.warn, t.dark ? 0.16 : 0.1) : t.panel, stroke, lw: o.load || o.on ? 2 : 1.2 });
    D.label(g, name, x + 6, y + 10, { size: 9.5, bold: true, color: t.muted });
    D.label(g, val, x + (o.pend != null ? w * 0.36 : w / 2), y + h / 2 + 5, { align: 'center', size: o.big || 16, bold: true, mono: true, color: t.ink });
    if (o.pend != null) D.label(g, '← ' + o.pend, x + w - 6, y + h / 2 + 5, { align: 'right', size: 11, bold: true, mono: true, color: t.warn });
    if (o.badge) {
      const bw = 22;
      K.panel(g, x + w - bw - 4, y + 3, bw, 13, { r: 6, fill: o.badgeOn ? A : t.panel, stroke: o.badgeOn ? A : t.line });
      D.label(g, o.badge, x + w - bw / 2 - 4, y + 9.5, { align: 'center', size: 8.5, bold: true, mono: true, color: o.badgeOn ? '#fff' : t.muted });
    }
  }

  /** Point at distance fraction f along a polyline. */
  function along(pts, f) {
    const L = D.pathLength(pts);
    return D.pointAt(pts, Math.max(0, Math.min(1, f)) * L);
  }
  function poly(g, pts, col, lw, dash) {
    D.wire(g, pts, { color: col, width: lw || 2, dash });
  }
  /** A small value tag (packet) centred at p. */
  function packet(g, t, p, text, col) {
    g.save();
    g.font = '700 10.5px ' + t.mono;
    const w = g.measureText(text).width + 10;
    D.roundRect(g, p[0] - w / 2, p[1] - 8, w, 16, 8);
    g.fillStyle = t.dark ? t.simBg || t.panel : '#fff';
    g.fill();
    g.strokeStyle = col;
    g.lineWidth = 1.6;
    g.stroke();
    g.restore();
    D.label(g, text, p[0], p[1] + 0.5, { align: 'center', size: 10.5, bold: true, mono: true, color: col });
  }
  function arrowHead(g, pts, col) {
    const n = pts.length;
    const a = pts[n - 2], b = pts[n - 1];
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    g.save();
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(b[0], b[1]);
    g.lineTo(b[0] - 8 * Math.cos(ang - 0.45), b[1] - 8 * Math.sin(ang - 0.45));
    g.lineTo(b[0] - 8 * Math.cos(ang + 0.45), b[1] - 8 * Math.sin(ang + 0.45));
    g.closePath();
    g.fill();
    g.restore();
  }
  /** Read the register named in a control signal such as 'RegA = R1'. */
  const sigReg = (p, name) => {
    const s = p.sig.find((q) => q.indexOf(name + ' = R') === 0);
    return s ? s.slice(name.length + 3) : null;
  };

  /* ===================================================== instruction-cycle */
  const CYCLE_PROGRAMS = {
    'load-add-store': {
      label: 'Load, add, store',
      source: [
        '        LD   R0, x      ; R0 ← M[x]',
        '        ADD  R0, #3     ; R0 ← R0 + 3',
        '        ST   R0, y      ; M[y] ← R0',
        '        HLT',
        'x:      .byte 4',
        'y:      .byte 0',
      ].join('\n'),
    },
    countdown: {
      label: 'Count down (a loop)',
      source: [
        '        LD   R0, #2     ; R0 ← 2',
        'loop:   DEC  R0         ; R0 ← R0 − 1',
        '        BNE  loop       ; back while R0 ≠ 0',
        '        HLT',
      ].join('\n'),
    },
    registers: {
      label: 'Two registers',
      source: [
        '        LD   R0, #5     ; R0 ← 5',
        '        LD   R1, #7     ; R1 ← 7',
        '        ADD  R0, R1     ; R0 ← R0 + R1',
        '        ST   R0, z      ; M[z] ← R0',
        '        HLT',
        'z:      .byte 0',
      ].join('\n'),
    },
  };
  const CYCLE_T = 1.7; // seconds per clock cycle at 1×
  const PHASE_TEXT = {
    fetch: 'the address in the PC goes out on the address bus; the byte stored there comes back on the data bus into the instruction register, and the PC moves on by one.',
    decode: 'the control unit looks at the opcode in IR and works out which steps this instruction needs.',
    execute: 'the ALU does the work and the result is written into its register (or into the PC for a jump).',
    memory: 'the operand address goes to memory and a data byte is read from it or written to it.',
  };

  EL.sim('instruction-cycle', {
    title: 'The instruction cycle: fetch, decode, execute',
    kind: 'animation',
    category: 'digital',
    subcategory: 'computer',
    description: 'A stored program running one clock cycle at a time. Watch the program counter send an address to memory, the instruction travel into the instruction register, the control unit decode it and the ALU execute it, with the register transfer of every cycle.',
    howto:
      '* **Play** runs the program slowly; **Step** finishes the current clock cycle at once.\n' +
      '* Blue tags are values on their way along a bus. A register that will load at the clock edge shows its new value in amber.\n' +
      '* The ring in the control unit shows the phase: **fetch**, **decode**, then **execute** (which may include a memory access).\n' +
      '* Memory holds instructions *and* data: the third column tells you what each byte means.',
    defaults: { program: 'load-add-store' },
    create(root, params, ctx) {
      let progId = CYCLE_PROGRAMS[params.program] ? params.program : 'load-add-store';
      let asm, info, m, pend, moves, tt;
      const say = K.narrator(ctx);

      function load() {
        asm = C.assemble(CYCLE_PROGRAMS[progId].source);
        m = C.machine();
        m.load(asm.bytes);
        // what each byte means: an instruction, its operand, or a data byte
        info = [];
        asm.listing.forEach((ln) => {
          if (ln.addr == null || !ln.bytes || !ln.bytes.length) return;
          const code = ln.src.replace(/;.*$/, '').trim();
          const isData = /\.byte|\.db/i.test(code);
          const label = ln.label || (code.match(/^([A-Za-z_]\w*):/) || [])[1];
          ln.bytes.forEach((b, i) => {
            info[ln.addr + i] = isData ? { kind: 'data', text: (label ? label + ': ' : '') + 'data' } : i === 0 ? { kind: 'op', text: code.replace(/^[A-Za-z_]\w*:\s*/, '').replace(/\s+/g, ' ') } : { kind: 'arg', text: '  operand' };
          });
        });
        tt = 0;
        prepare();
      }
      function prepare() {
        pend = m.peek();
        moves = pend ? movesFor(pend) : [];
      }
      function movesFor(p) {
        const w = p.wires, mv = [];
        const RA = sigReg(p, 'RegA'), RB = sigReg(p, 'RegB');
        const dst = p.upd.R ? 'R' + p.upd.R[0] : null;
        if (p.read != null || p.write != null) {
          const row = p.read != null ? p.read : p.write;
          const asrc = w.pc_amux != null ? 'PC' : w.mdr_amux != null ? 'MDR' : w.rb_amux != null ? RB : 'PC';
          mv.push({ kind: 'addr', from: asrc, row, val: row, t0: 0, t1: 0.42 });
          if (p.read != null) {
            const to = w.dout_ir != null ? 'IR' : w.dout_mdr != null ? 'MDR' : w.dout_rw != null ? dst : 'PC';
            mv.push({ kind: 'rd', row, to, val: w.dout, t0: 0.42, t1: 0.86 });
          } else mv.push({ kind: 'wr', from: RA || 'R0', row, val: p.upd.mem[1], t0: 0.2, t1: 0.86 });
        }
        if (w.alu_out != null) {
          if (w.ra_alua != null) mv.push({ kind: 'aluIn', from: RA, port: 'a', val: w.alua, t0: 0, t1: 0.42 });
          if (w.pc_alua != null) mv.push({ kind: 'aluIn', from: 'PC', port: 'a', val: w.alua, t0: 0, t1: 0.42 });
          if (w.rb_alub != null) mv.push({ kind: 'aluIn', from: RB, port: 'b', val: w.alub, t0: 0, t1: 0.42 });
          if (w.mdr_alub != null) mv.push({ kind: 'aluIn', from: 'MDR', port: 'b', val: w.alub, t0: 0, t1: 0.42 });
          const to = w.alu_rw != null ? dst : w.alu_pc != null ? 'PC' : null;
          if (to) mv.push({ kind: 'aluOut', to, val: w.alu_out, t0: 0.45, t1: 0.86 });
        }
        if (p.phase === 'decode') mv.push({ kind: 'cu', val: w.ir_cu, t0: 0, t1: 0.4 });
        return mv;
      }
      load();

      /* ------------------------------------------------------------ layout */
      const REGS = ['PC', 'IR', 'MDR', 'R0', 'R1'];
      const WIDE = {
        DW: 720, DH: 326, nar: false,
        cu: [10, 8, 166, 310], ring: [92, 92, 56],
        reg: { x: 316, w: 108, y0: 8, h: 46, gap: 8 },
        alu: { x0: 204, x1: 278, y0: 116, y1: 210 },
        laneA: 288, laneB: 296, laneO: 305, loopX: 190, loopY: 312,
        barA: 444, barD: 462,
        mem: { x0: 486, x1: 712, y0: 26, rowH: 29.2 },
      };
      const NARROW = {
        DW: 360, DH: 640, nar: true,
        cu: [8, 8, 344, 116], ring: [62, 66, 40],
        reg: { x: 140, w: 100, y0: 136, h: 44, gap: 8 },
        alu: { x0: 34, x1: 102, y0: 206, y1: 300 },
        laneA: 112, laneB: 120, laneO: 129, loopX: 20, loopY: 404,
        barA: 296, barD: 318,
        mem: { x0: 8, x1: 262, y0: 424, rowH: 21.4 },
      };
      const heightFor = (w) => (w < 600 ? Math.round((Math.min(w, 450) / NARROW.DW) * NARROW.DH) : Math.round((Math.min(w, WIDE.DW * 1.25) / WIDE.DW) * WIDE.DH));
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      const regY = (L, k) => L.reg.y0 + REGS.indexOf(k) * (L.reg.h + L.reg.gap);
      const regCy = (L, k) => regY(L, k) + L.reg.h / 2;
      const rowCy = (L, a) => L.mem.y0 + (a + 0.5) * L.mem.rowH;
      const memEdge = (L) => (L.nar ? L.mem.x1 : L.mem.x0);
      const regRight = (L) => L.reg.x + L.reg.w;
      const portY = (L, port) => (port === 'a' ? L.alu.y0 + 22 : port === 'b' ? L.alu.y1 - 22 : (L.alu.y0 + L.alu.y1) / 2);

      function route(L, mv) {
        const R = regRight(L);
        if (mv.kind === 'addr') {
          const y = regCy(L, mv.from) - 6;
          return [[R, y], [L.barA, y], [L.barA, rowCy(L, mv.row) - 4], [memEdge(L), rowCy(L, mv.row) - 4]];
        }
        if (mv.kind === 'rd') {
          const y = regCy(L, mv.to) + 6;
          return [[memEdge(L), rowCy(L, mv.row) + 4], [L.barD, rowCy(L, mv.row) + 4], [L.barD, y], [R, y]];
        }
        if (mv.kind === 'wr') {
          const y = regCy(L, mv.from) + 6;
          return [[R, y], [L.barD, y], [L.barD, rowCy(L, mv.row) + 4], [memEdge(L), rowCy(L, mv.row) + 4]];
        }
        if (mv.kind === 'aluIn') {
          const lane = mv.port === 'a' ? L.laneA : L.laneB;
          const y = regCy(L, mv.from) + (mv.port === 'a' ? -5 : 5);
          return [[L.reg.x, y], [lane, y], [lane, portY(L, mv.port)], [L.alu.x1, portY(L, mv.port)]];
        }
        if (mv.kind === 'aluOut') {
          const oy = portY(L, 'o');
          const y = regCy(L, mv.to);
          return [[L.alu.x0, oy], [L.loopX, oy], [L.loopX, L.loopY], [L.laneO, L.loopY], [L.laneO, y], [L.reg.x, y]];
        }
        if (mv.kind === 'cu') {
          const y = regCy(L, 'IR');
          if (L.nar) return [[L.reg.x + L.reg.w / 2, regY(L, 'IR')], [L.reg.x + L.reg.w / 2, regY(L, 'PC') - 4], [L.reg.x + L.reg.w / 2, L.cu[1] + L.cu[3]]];
          return [[L.reg.x, y], [L.laneA - 2, y], [L.laneA - 2, L.cu[1] + 30], [L.cu[0] + L.cu[2], L.cu[1] + 30]];
        }
        return null;
      }

      function draw() {
        const t = ctx.theme();
        const A = t.digital;
        c.clear();
        const L = c.W < 600 ? NARROW : WIDE;
        enter(g, c, L.DW, L.DH);
        const f = tt; // progress through the current cycle, 0 … 1
        const phase = pend ? pend.phase : 'halted';
        const loads = pend && f > 0.86 ? pend.upd : {};
        const usesALU = pend && pend.wires.alu_out != null;

        // --- buses (idle) and labels
        const idle = K.rgba(t.ink, t.dark ? 0.25 : 0.2);
        const top = L.nar ? L.reg.y0 - 4 : L.mem.y0 - 6;
        const bot = L.mem.y0 + 10 * L.mem.rowH;
        poly(g, [[L.barA, top], [L.barA, bot]], idle, 5);
        poly(g, [[L.barD, top], [L.barD, bot]], idle, 5);
        g.save();
        g.translate(L.barA - 9, L.nar ? top + 54 : top + 44);
        g.rotate(-Math.PI / 2);
        D.label(g, 'address bus', 0, 0, { align: 'center', size: 9, bold: true, color: t.muted });
        g.restore();
        g.save();
        g.translate(L.barD + 10, L.nar ? top + 54 : top + 44);
        g.rotate(-Math.PI / 2);
        D.label(g, 'data bus', 0, 0, { align: 'center', size: 9, bold: true, color: t.muted });
        g.restore();

        // --- memory
        D.label(g, 'Memory: instructions and data', L.mem.x0 + (L.nar ? 0 : 2), L.mem.y0 - 12, { size: 10.5, bold: true, color: t.muted });
        for (let a = 0; a < 10; a++) {
          const y = L.mem.y0 + a * L.mem.rowH;
          const isRd = pend && pend.read === a && f > 0.3;
          const isWr = pend && pend.write === a && f > 0.5;
          const isPC = m.PC === a;
          const v = isWr && f > 0.86 ? pend.upd.mem[1] : m.mem[a];
          K.panel(g, L.mem.x0, y + 1, L.mem.x1 - L.mem.x0, L.mem.rowH - 2, {
            r: 4,
            fill: isWr ? K.rgba(t.warn, 0.18) : isRd ? K.rgba(A, 0.16) : t.panel,
            stroke: isWr ? t.warn : isRd ? A : isPC ? K.rgba(A, 0.6) : t.line,
            lw: isRd || isWr ? 1.8 : 1,
          });
          const cy = y + L.mem.rowH / 2;
          const inf = info[a];
          D.label(g, hex2(a), L.mem.x0 + 6, cy, { size: 10, bold: true, mono: true, color: t.muted });
          D.label(g, hex2(v), L.mem.x0 + 34, cy, { size: 12, bold: true, mono: true, color: isWr ? t.warn : t.ink });
          if (inf) D.label(g, inf.text, L.mem.x0 + 64, cy, { size: 10.5, mono: inf.kind === 'op', bold: inf.kind === 'op', color: inf.kind === 'op' ? t.ink : t.muted });
          if (isPC && !m.halted) D.label(g, 'PC', L.mem.x1 - 6, cy, { align: 'right', size: 9, bold: true, color: A });
        }

        // --- control unit with the cycle ring
        const cu = L.cu;
        K.panel(g, cu[0], cu[1], cu[2], cu[3], { r: 8, fill: t.panel, stroke: K.rgba(t.warn, 0.9), lw: 1.6 });
        D.label(g, 'Control unit', cu[0] + 8, cu[1] + 12, { size: 10.5, bold: true, color: t.warn });
        const [rx, ry, rr] = L.ring;
        const segs = [['fetch', 'Fetch', -Math.PI / 2], ['decode', 'Decode', Math.PI / 6], ['execute', 'Execute', (5 * Math.PI) / 6]];
        const curSeg = phase === 'memory' ? 'execute' : phase;
        segs.forEach(([k, lab, a0]) => {
          const on = k === curSeg;
          g.save();
          g.beginPath();
          g.arc(rx, ry + 6, rr, a0 + 0.08, a0 + (2 * Math.PI) / 3 - 0.08);
          g.strokeStyle = on ? t.warn : K.rgba(t.ink, 0.22);
          g.lineWidth = on ? 9 : 7;
          g.lineCap = 'round';
          g.stroke();
          g.restore();
          const am = a0 + Math.PI / 3;
          D.label(g, lab, rx + Math.cos(am) * (rr * 0.6), ry + 6 + Math.sin(am) * (rr * 0.6), { align: 'center', size: L.nar ? 9 : 10, bold: true, color: on ? t.warn : t.muted });
        });
        if (pend) {
          const seg = segs.find((s) => s[0] === curSeg);
          const a = seg[2] + 0.08 + ease(f) * ((2 * Math.PI) / 3 - 0.16);
          D.dot(g, rx + Math.cos(a) * rr, ry + 6 + Math.sin(a) * rr, 5.5, t.ink);
        }
        const ins = m.ins && !m.atBoundary() && info[m.insAddr] ? info[m.insAddr].text : null;
        const tx = L.nar ? 124 : cu[0] + 10, ty = L.nar ? cu[1] + 34 : ry + rr + 34;
        D.label(g, phase === 'halted' ? 'halted' : phase === 'fetch' ? 'next: fetch' : 'IR holds ' + hex2(m.IR), tx, ty, { size: 10.5, bold: true, color: t.muted });
        if (ins && phase !== 'fetch') D.label(g, ins, tx, ty + 18, { size: 12, bold: true, mono: true, color: t.ink });
        if (pend) D.label(g, 'cycle ' + (m.atBoundary() ? 1 : m.si + 2) + ' of this instruction', tx, ty + 36, { size: 10, color: t.muted });
        // flags
        const fx = L.nar ? 124 : cu[0] + 10, fy = L.nar ? cu[1] + cu[3] - 16 : cu[1] + cu[3] - 22;
        const fUpd = pend && pend.upd.F && f > 0.86 ? pend.upd.F : null;
        ['Z', 'N'].forEach((k, i) => {
          const val = fUpd && fUpd[k] != null ? fUpd[k] : m.F[k];
          const x = fx + i * 50;
          K.panel(g, x, fy - 9, 42, 18, { r: 9, fill: val ? K.rgba(A, 0.18) : t.panel, stroke: fUpd ? t.warn : t.line });
          D.label(g, k + ' = ' + val, x + 21, fy + 0.5, { align: 'center', size: 10, bold: true, mono: true, color: fUpd ? t.warn : t.ink });
        });
        if (!L.nar) D.label(g, 'flags', fx, fy - 20, { size: 9, bold: true, color: t.muted });

        // --- ALU (pointing left: inputs on the right, result out of the left tip)
        const al = L.alu;
        const aluOn = usesALU && f > 0.3;
        const pts = [[al.x1, al.y0], [al.x1, al.y1], [al.x0, al.y1 - 26], [al.x0, al.y0 + 26]];
        g.save();
        g.beginPath();
        pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.closePath();
        g.fillStyle = aluOn ? K.rgba(A, t.dark ? 0.2 : 0.1) : t.panel;
        g.fill();
        g.strokeStyle = aluOn ? A : K.rgba(t.ink, 0.6);
        g.lineWidth = aluOn ? 2 : 1.3;
        g.stroke();
        g.restore();
        const fn = pend && pend.sig.find((q) => q.indexOf('ALU = ') === 0);
        D.label(g, 'ALU', (al.x0 + al.x1) / 2 + 4, (al.y0 + al.y1) / 2 - (fn ? 7 : 0), { align: 'center', size: 12, bold: true, color: t.ink });
        if (fn) D.label(g, fn.slice(6).replace(' (no flags)', '').replace('PASS B', 'pass'), (al.x0 + al.x1) / 2 + 4, (al.y0 + al.y1) / 2 + 9, { align: 'center', size: 9.5, bold: true, mono: true, color: A });

        // --- registers
        REGS.forEach((k) => {
          const y = regY(L, k);
          const val = k === 'PC' ? m.PC : k === 'IR' ? m.IR : k === 'MDR' ? m.MDR : m.R[+k[1]];
          let pv = null;
          if (k === 'PC' && loads.PC != null) pv = loads.PC;
          if (k === 'IR' && loads.IR != null) pv = loads.IR;
          if (k === 'MDR' && loads.MDR != null) pv = loads.MDR;
          if (k[0] === 'R' && loads.R && 'R' + loads.R[0] === k) pv = loads.R[1];
          const on = moves.some((mv) => mv.from === k || mv.to === k) && f > 0;
          regBox(g, t, L.reg.x, y, L.reg.w, L.reg.h, k, hex2(val), {
            pend: pv != null ? hex2(pv) : null,
            load: pv != null,
            on,
            badge: k === 'PC' ? '+1' : null,
            badgeOn: k === 'PC' && pend && pend.wires.pc_inc != null,
          });
        });

        // --- active paths and packets
        moves.forEach((mv) => {
          const r = route(L, mv);
          if (!r) return;
          const col = mv.kind === 'cu' ? t.warn : mv.kind === 'wr' ? t.warn : A;
          const vis = f >= mv.t0;
          if (!vis) {
            poly(g, r, K.rgba(col, 0.25), 1.6, [3, 3]);
            return;
          }
          poly(g, r, col, 2.2, mv.kind === 'cu' ? [5, 3] : null);
          arrowHead(g, r, col);
          const q = (f - mv.t0) / (mv.t1 - mv.t0);
          if (mv.kind !== 'cu' && q >= 0 && q <= 1.02) packet(g, t, along(r, ease(q)), hex2(mv.val), col);
        });
        g.restore();
      }

      /* ------------------------------------------------------------ narration + state */
      function narrate() {
        if (!pend) {
          say('**HLT** stopped the clock after **' + m.cycles + '** cycles and **' + m.instructions + '** instructions. Press restart to run the program again, or pick another one.');
          return;
        }
        const ph = pend.phase;
        const head = { fetch: 'Fetch', decode: 'Decode', execute: 'Execute', memory: 'Memory access', interrupt: 'Interrupt' }[ph];
        let txt = '**Cycle ' + (m.cycles + 1) + ' · ' + head + '**: ' + (PHASE_TEXT[ph] || '');
        if (ph === 'decode' && pend.wires.dout_mdr != null) txt += ' This instruction is two bytes long, so its second byte is read into MDR in the same cycle.';
        if (ph === 'decode' && pend.done && /B(EQ|NE|CS|CC|MI|PL|VS|VC)/.test(pend.rtl)) txt += ' The condition is false, so the branch ends here.';
        txt += '\n\n`' + pend.rtl + '`  —  ' + pend.vals;
        say(txt);
      }
      function emit() {
        ctx.emit({
          program: progId,
          phase: pend ? pend.phase : 'halted',
          rtl: pend ? pend.rtl : '',
          pc: m.PC, ir: m.IR, mdr: m.MDR,
          regs: { R0: m.R[0], R1: m.R[1] },
          cycles: m.cycles, instructions: m.instructions,
          halted: !pend,
          mem: m.mem.slice(0, 16),
        });
      }
      function edge() {
        if (!pend) return;
        m.clock();
        tt = 0;
        prepare();
        narrate();
        emit();
      }

      const loop = ctx.loop((dt) => {
        if (dt > 5) {
          // "Step": finish the current cycle at once
          edge();
        } else if (pend && dt > 0) {
          tt += dt / CYCLE_T;
          if (tt >= 1) edge();
        } else if (!pend && loop.running) loop.pause();
        draw();
        updReadouts();
      });
      ctx.playbar(loop, {
        stepDt: 10,
        reset: () => {
          load();
          narrate();
          emit();
        },
      });
      const selProg = ctx.select({
        label: 'Program',
        options: Object.keys(CYCLE_PROGRAMS).map((k) => [k, CYCLE_PROGRAMS[k].label]),
        value: progId,
        onChange: (v) => {
          progId = v;
          load();
          narrate();
          emit();
          loop.redraw();
        },
      });
      const roCyc = ctx.readout('Cycles');
      const roIns = ctx.readout('Instructions');
      const roCpi = ctx.readout('CPI');
      function updReadouts() {
        roCyc.set(String(m.cycles));
        roIns.set(String(m.instructions));
        roCpi.set(m.instructions ? (m.cycles / m.instructions).toFixed(2) : '—');
      }
      narrate();
      emit();
      ctx.onSettings && ctx.onSettings(() => loop.redraw());

      return {
        state() {
          return {
            program: progId, phase: pend ? pend.phase : 'halted', rtl: pend ? pend.rtl : '',
            pc: m.PC, ir: m.IR, mdr: m.MDR, regs: { R0: m.R[0], R1: m.R[1] },
            cycles: m.cycles, instructions: m.instructions, halted: !pend,
          };
        },
        set(p) {
          if (p.program && CYCLE_PROGRAMS[p.program]) {
            progId = p.program;
            selProg.input.value = progId;
            load();
          }
          if (p.reset) load();
          const n = p.step === true ? 1 : +p.step || 0;
          for (let k = 0; k < n && pend; k++) {
            m.clock();
            tt = 0;
            prepare();
          }
          narrate();
          emit();
          loop.redraw();
        },
      };
    },
  });

  /* ============================================================ cpi-timing */
  /** Representative encodings of every EO-8 instruction form (for the single-cycle clock). */
  const FORMS = [
    [0x91, 0, 'ADD R0, R1'], [0x64, 3, 'ADD R0, #n'], [0x44, 0, 'INC R0'], [0x20, 0, 'LD R0, [R0]'], [0x30, 0, 'ST R0, [R0]'],
    [0x10, 0x80, 'LD R0, a'], [0x14, 0x80, 'ST R0, a'], [0x18, 0, 'PUSH R0'], [0x1c, 0, 'POP R0'], [0x08, 4, 'BEQ (taken)'],
    [0x09, 4, 'BNE (not taken)'], [0x06, 0x40, 'JMP a'], [0x07, 0x40, 'CALL a'], [0x02, 0, 'RET'], [0x03, 0, 'RETI'],
    [0x00, 0, 'HLT'], [0x01, 0, 'NOP'], [0x04, 0, 'EI'],
  ];
  /** Kind of work in one micro-step: m = memory access, a = ALU, d = decode / small register update. */
  const stepKind = (p) => (p.read != null || p.write != null ? 'm' : p.wires.alu_out != null ? 'a' : 'd');
  let FORM_STEPS = null;
  function formSteps() {
    if (FORM_STEPS) return FORM_STEPS;
    FORM_STEPS = FORMS.map(([op, arg, name]) => {
      const m = C.machine();
      const b = new Array(256).fill(0);
      b[0] = op;
      b[1] = arg;
      m.load(b);
      m.F.Z = 1;
      m.SP = 0xe0;
      const ks = [];
      do {
        const p = m.peek();
        if (!p) break;
        ks.push(stepKind(p));
        m.clock();
      } while (m.seq);
      return { name, ks };
    });
    return FORM_STEPS;
  }
  /** Run a program and list its executed instructions with their micro-step kinds. */
  function traceProgram(src) {
    const a = C.assemble(src);
    const m = C.machine();
    m.load(a.bytes);
    const out = [];
    let cur = null;
    while (!m.halted && m.cycles < 4000) {
      const p = m.peek();
      if (!p) break;
      if (m.atBoundary()) {
        cur = { addr: m.PC, mn: C.disasm(m.mem, m.PC).mn, ks: [] };
        out.push(cur);
      }
      cur.ks.push(stepKind(p));
      m.clock();
    }
    return out;
  }
  const TIMING_PROGRAMS = ['add', 'sum-array', 'multiply', 'shift-multiply', 'fibonacci', 'subroutine'];

  EL.sim('cpi-timing', {
    title: 'Single-cycle or multi-cycle? Clock period, CPI and run time',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'computer',
    description: 'Run the same EO-8 program on two control styles. A single-cycle design does a whole instruction in one long clock period; the multi-cycle design splits it into short steps and spends 2–4 clock cycles per instruction. Compare clock period, CPI and execution time $T = N \cdot CPI \cdot t_{clk}$.',
    howto:
      '* Pick a **program** and set how long a memory access, an ALU operation and a decode step take.\n' +
      '* The two timelines show the first instructions. Coloured parts are useful work, hatched parts are time the clock period forces the processor to wait.\n' +
      '* The single-cycle clock must fit the **slowest instruction of the whole instruction set**; the multi-cycle clock only has to fit the **slowest single step**.\n' +
      '* The table under the timelines applies $T = N \\cdot CPI \\cdot t_{clk}$ to the whole program.',
    defaults: { program: 'sum-array', tMem: 10, tAlu: 6, tDec: 3 },
    create(root, params, ctx) {
      let prog = TIMING_PROGRAMS.includes(params.program) ? params.program : 'sum-array';
      let tMem = +params.tMem || 10, tAlu = +params.tAlu || 6, tDec = +params.tDec || 3;
      let trace = traceProgram(C.example(prog).source);
      const say = K.narrator(ctx);
      const delay = (k) => (k === 'm' ? tMem : k === 'a' ? tAlu : tDec);

      function calc() {
        const forms = formSteps().map((f) => ({ name: f.name, t: f.ks.reduce((s, k) => s + delay(k), 0) }));
        const slow = forms.reduce((a, b) => (b.t > a.t ? b : a));
        const tSingle = slow.t;
        const tMulti = Math.max(tMem, tAlu, tDec);
        const N = trace.length;
        const cycles = trace.reduce((s, i) => s + i.ks.length, 0);
        const cpi = cycles / N;
        const timeSingle = N * tSingle;
        const timeMulti = cycles * tMulti;
        const busy = trace.reduce((s, i) => s + i.ks.reduce((q, k) => q + delay(k), 0), 0);
        return { tSingle, slow: slow.name, tMulti, slowStep: tMulti === tMem ? 'memory access' : tMulti === tAlu ? 'ALU step' : 'decode step', N, cycles, cpi, timeSingle, timeMulti, speedup: timeSingle / timeMulti, busy };
      }

      const WIDE = { DW: 720, DH: 316, nar: false, x0: 104, x1: 708, show: 7 };
      const NARROW = { DW: 360, DH: 330, nar: true, x0: 10, x1: 350, show: 4 };
      const heightFor = (w) => (w < 600 ? Math.round((Math.min(w, 450) / NARROW.DW) * NARROW.DH) : Math.round((Math.min(w, WIDE.DW * 1.2) / WIDE.DW) * WIDE.DH));
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      function hatch(x, y, w, h, col) {
        if (w <= 0.5) return;
        g.save();
        g.beginPath();
        g.rect(x, y, w, h);
        g.clip();
        g.fillStyle = K.rgba(col, 0.08);
        g.fillRect(x, y, w, h);
        g.strokeStyle = K.rgba(col, 0.45);
        g.lineWidth = 1;
        for (let k = -h; k < w; k += 6) {
          g.beginPath();
          g.moveTo(x + k, y + h);
          g.lineTo(x + k + h, y);
          g.stroke();
        }
        g.restore();
      }
      const fmtNs = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(1)) + ' ns';

      function draw() {
        const t = ctx.theme();
        const r = calc();
        c.clear();
        const L = c.W < 600 ? NARROW : WIDE;
        enter(g, c, L.DW, L.DH);
        const col = { m: t.digital, a: t.good, d: t.muted };
        const ins = trace.slice(0, L.show);
        const spanS = ins.length * r.tSingle;
        const spanM = ins.reduce((s, i) => s + i.ks.length, 0) * r.tMulti;
        const span = Math.max(spanS, spanM);
        const X = (tm) => L.x0 + (tm / span) * (L.x1 - L.x0);
        const rows = L.nar ? [['Single-cycle', 26, 'S'], ['Multi-cycle', 104, 'M']] : [['Single-cycle', 30, 'S'], ['Multi-cycle', 100, 'M']];
        const bh = L.nar ? 34 : 40;
        D.label(g, 'First ' + ins.length + ' instructions of “' + C.example(prog).title + '”', L.nar ? L.x0 : 10, 10, { size: 10.5, bold: true, color: t.muted });
        rows.forEach(([name, y, kind]) => {
          if (L.nar) D.label(g, name + (kind === 'S' ? ' · t_{clk} = ' + fmtNs(r.tSingle) : ' · t_{clk} = ' + fmtNs(r.tMulti)), L.x0, y + 2, { size: 10.5, bold: true, color: t.ink });
          else {
            D.label(g, name, 10, y + bh / 2 + 6, { size: 11, bold: true, color: t.ink });
            D.label(g, 't_{clk} = ' + fmtNs(kind === 'S' ? r.tSingle : r.tMulti), 10, y + bh / 2 + 22, { size: 10, mono: true, color: t.muted });
          }
          const yb = L.nar ? y + 12 : y + 10;
          let tm = 0;
          ins.forEach((i) => {
            if (kind === 'S') {
              const x = X(tm), w = X(tm + r.tSingle) - x;
              let u = tm;
              i.ks.forEach((k) => {
                const x1 = X(u), x2 = X(u + delay(k));
                g.fillStyle = K.rgba(col[k], t.dark ? 0.55 : 0.4);
                g.fillRect(x1, yb, x2 - x1, bh);
                u += delay(k);
              });
              hatch(X(u), yb, X(tm + r.tSingle) - X(u), bh, t.bad);
              g.strokeStyle = t.ink;
              g.lineWidth = 1.4;
              g.strokeRect(x, yb, w, bh);
              if (w > 34) D.label(g, i.mn, x + w / 2, yb + bh / 2, { align: 'center', size: L.nar ? 9.5 : 10.5, bold: true, mono: true, color: t.ink });
              tm += r.tSingle;
            } else {
              const x0 = X(tm);
              i.ks.forEach((k) => {
                const x1 = X(tm), x2 = X(tm + delay(k)), x3 = X(tm + r.tMulti);
                g.fillStyle = K.rgba(col[k], t.dark ? 0.55 : 0.4);
                g.fillRect(x1, yb, x2 - x1, bh);
                hatch(x2, yb, x3 - x2, bh, t.bad);
                g.strokeStyle = K.rgba(t.ink, 0.45);
                g.lineWidth = 1;
                g.strokeRect(x1, yb, x3 - x1, bh);
                tm += r.tMulti;
              });
              const w = X(tm) - x0;
              g.strokeStyle = t.ink;
              g.lineWidth = 1.4;
              g.strokeRect(x0, yb, w, bh);
              if (w > 34) D.label(g, i.mn, x0 + w / 2, L.nar ? yb + bh / 2 : yb - 7, { align: 'center', size: L.nar ? 9.5 : 10, bold: true, mono: true, color: t.ink });
            }
          });
          // clock edges
          const per = kind === 'S' ? r.tSingle : r.tMulti;
          for (let e = 0; e <= (kind === 'S' ? spanS : spanM) + 1e-9; e += per) {
            const x = X(e);
            poly(g, [[x, yb + bh], [x, yb + bh + 6]], t.ink, 1.2);
          }
        });
        // time axis
        const ya = L.nar ? 170 : 170;
        poly(g, [[L.x0, ya], [L.x1, ya]], t.muted, 1);
        const stepT = span > 400 ? 100 : span > 200 ? 50 : span > 80 ? 20 : 10;
        for (let tm = 0; tm <= span + 1e-9; tm += stepT) {
          const x = X(tm);
          poly(g, [[x, ya], [x, ya + 4]], t.muted, 1);
          if (x < L.x1 - 20 || tm === 0) D.label(g, String(tm), x, ya + 12, { align: 'center', size: 9, mono: true, color: t.muted });
        }
        D.label(g, 'ns', L.x1, ya + 12, { align: 'right', size: 9, bold: true, color: t.muted });
        // legend
        let ly = 196;
        let lx = L.x0;
        [['m', 'memory access'], ['a', 'ALU'], ['d', 'decode / register']].forEach(([k, lab]) => {
          g.fillStyle = K.rgba(col[k], t.dark ? 0.55 : 0.4);
          g.fillRect(lx, ly - 6, 14, 12);
          lx += 18 + D.label(g, lab, lx + 18, ly, { size: 9.5, color: t.muted }) + 14;
        });
        if (L.nar) {
          ly += 18;
          lx = L.x0;
        }
        hatch(lx, ly - 6, 14, 12, t.bad);
        D.label(g, 'waiting for the clock', lx + 18, ly, { size: 9.5, color: t.muted });

        // whole-program table
        const ty = L.nar ? 238 : 226;
        const cols = L.nar ? [10, 130, 248] : [10, 210, 470];
        const hdr = [(L.nar ? 'Program' : 'Whole program') + ' (N = ' + r.N + ')', 'Single-cycle', 'Multi-cycle'];
        hdr.forEach((h, k) => D.label(g, h, cols[k], ty, { size: 10.5, bold: true, color: k ? t.ink : t.muted }));
        const lines = [
          ['clock period t_{clk}', fmtNs(r.tSingle), fmtNs(r.tMulti)],
          ['set by', r.slow, r.slowStep],
          ['clock cycles', String(r.N), String(r.cycles)],
          ['CPI', '1', r.cpi.toFixed(2)],
          ['T = N·CPI·t_{clk}', fmtNs(r.timeSingle), fmtNs(r.timeMulti)],
        ];
        lines.forEach((ln, j) => {
          const y = ty + 18 + j * (L.nar ? 15 : 16);
          ln.forEach((v, k) => D.label(g, v, cols[k], y, { size: L.nar ? 9.5 : 10.5, mono: k > 0, bold: j === 4, color: k === 0 ? t.muted : t.ink }));
        });
        g.restore();
        return r;
      }

      function emitAll(r) {
        const faster = r.timeMulti < r.timeSingle ? 'multi-cycle' : r.timeMulti > r.timeSingle ? 'single-cycle' : 'neither';
        say(
          'The single-cycle clock has to fit the slowest instruction of the whole set (**' + r.slow + '**, ' + fmtNs(r.tSingle) + '), so every instruction takes that long. ' +
          'The multi-cycle clock only fits the slowest step (' + r.slowStep + ', ' + fmtNs(r.tMulti) + '), and this program needs **' + r.cpi.toFixed(2) + '** of them per instruction. ' +
          (faster === 'neither' ? 'Both take the same time here.' : 'Here the **' + faster + '** design is faster by a factor of **' + (faster === 'multi-cycle' ? r.speedup : 1 / r.speedup).toFixed(2) + '**.')
        );
        roS.set(fmtNs(r.timeSingle));
        roM.set(fmtNs(r.timeMulti));
        roX.set(r.speedup.toFixed(2) + '×');
        ctx.emit(stateOf(r));
      }
      function stateOf(r) {
        return {
          program: prog, tMem, tAlu, tDec,
          n: r.N, cycles: r.cycles, cpi: +r.cpi.toFixed(4),
          tSingle: r.tSingle, tMulti: r.tMulti, slowest: r.slow,
          timeSingle: r.timeSingle, timeMulti: r.timeMulti, speedup: +r.speedup.toFixed(4),
        };
      }
      const loop = ctx.loop(() => draw(), { autoplay: false });
      const redraw = () => {
        const r = draw();
        emitAll(r);
      };
      const selP = ctx.select({
        label: 'Program',
        options: TIMING_PROGRAMS.map((k) => [k, C.example(k).title]),
        value: prog,
        onChange: (v) => {
          prog = v;
          trace = traceProgram(C.example(prog).source);
          redraw();
        },
      });
      const slM = ctx.slider({ label: 'Memory access', min: 2, max: 20, step: 1, value: tMem, fmt: (v) => v + ' ns', onInput: (v) => { tMem = v; redraw(); } });
      const slA = ctx.slider({ label: 'ALU step', min: 2, max: 20, step: 1, value: tAlu, fmt: (v) => v + ' ns', onInput: (v) => { tAlu = v; redraw(); } });
      const slD = ctx.slider({ label: 'Decode step', min: 1, max: 10, step: 1, value: tDec, fmt: (v) => v + ' ns', onInput: (v) => { tDec = v; redraw(); } });
      const roS = ctx.readout('Single-cycle time');
      const roM = ctx.readout('Multi-cycle time');
      const roX = ctx.readout('Speed-up of multi-cycle');
      void loop;
      setTimeout(redraw, 0);
      ctx.onSettings && ctx.onSettings(() => draw());
      c.onResize(() => draw());

      return {
        state: () => stateOf(calc()),
        set(p) {
          if (p.program && TIMING_PROGRAMS.includes(p.program)) {
            prog = p.program;
            selP.input.value = prog;
            trace = traceProgram(C.example(prog).source);
          }
          if (p.tMem != null) { tMem = Math.max(2, Math.min(20, +p.tMem)); slM.set(tMem); }
          if (p.tAlu != null) { tAlu = Math.max(2, Math.min(20, +p.tAlu)); slA.set(tAlu); }
          if (p.tDec != null) { tDec = Math.max(1, Math.min(10, +p.tDec)); slD.set(tDec); }
          redraw();
        },
      };
    },
  });

  /* ======================================================= addressing-modes */
  const MODES = {
    immediate: { label: 'Immediate', acc: 0, eo8: 'EO-8: LD R1, #n', use: 'a constant written into the program' },
    register: { label: 'Register', acc: 0, eo8: 'EO-8: MOV R1, R2', use: 'a value already held in the processor' },
    direct: { label: 'Direct (absolute)', acc: 1, eo8: 'EO-8: LD R1, a', use: 'a variable at a fixed address' },
    indirect: { label: 'Indirect', acc: 2, eo8: 'Not in EO-8, which needs two instructions: LD R2, a then LD R1, [R2]', use: 'a pointer that is itself kept in memory' },
    regind: { label: 'Register indirect', acc: 1, eo8: 'EO-8: LD R1, [R2]', use: 'a pointer held in a register' },
    autoinc: { label: 'Autoincrement', acc: 1, eo8: 'Not in EO-8, which needs two instructions: LD R1, [R2] then INC R2', use: 'walking through an array one element at a time' },
    indexed: { label: 'Indexed', acc: 1, eo8: 'Not in EO-8, which needs three instructions: MOV R3, R2, then ADD R3, #A, then LD R1, [R3]', use: 'element i of an array that starts at address A' },
    relative: { label: 'PC-relative', acc: 1, eo8: 'EO-8: branches (BNE label) use it for the target', use: 'targets near the instruction, code that works wherever it is loaded' },
  };
  const memAt = (a) => (a === 0 ? 0x5c : a === 1 ? null : ((a * 29 + 7) & (a < 64 ? 0x3f : 0xff)));
  /** Effective address and operand for one mode. */
  function effective(mode, A, R2) {
    const PC = 0x02;
    const m = (a) => (a === 1 ? A : memAt(a & 0xff));
    const r = { mode, A, R2, pc: PC, ea: null, ptr: null, operand: 0, r2After: R2, lines: [] };
    const h = hex2;
    switch (mode) {
      case 'immediate':
        r.operand = A;
        r.lines = ['operand = A (part of the instruction)', '        = ' + h(A)];
        r.inInstr = true;
        break;
      case 'register':
        r.operand = R2;
        r.lines = ['operand = R2', '        = ' + h(R2), 'no memory access'];
        break;
      case 'direct':
        r.ea = A;
        r.lines = ['EA = A = ' + h(A)];
        break;
      case 'indirect':
        r.ptr = A;
        r.ea = m(A);
        r.lines = ['EA = M[A] = M[' + h(A) + '] = ' + h(r.ea)];
        break;
      case 'regind':
        r.ea = R2;
        r.lines = ['EA = R2 = ' + h(R2)];
        break;
      case 'autoinc':
        r.ea = R2;
        r.r2After = (R2 + 1) & 0xff;
        r.lines = ['EA = R2 = ' + h(R2)];
        break;
      case 'indexed':
        r.ea = (A + R2) & 0xff;
        r.lines = ['EA = A + R2 = ' + h(A) + ' + ' + h(R2) + ' = ' + h(r.ea)];
        break;
      case 'relative':
        r.ea = (PC + A) & 0xff;
        r.lines = ['EA = PC + A = ' + h(PC) + ' + ' + h(A) + ' = ' + h(r.ea)];
        break;
    }
    if (r.ea != null) {
      r.operand = m(r.ea);
      r.lines.push('operand = M[EA] = M[' + h(r.ea) + '] = ' + h(r.operand));
    }
    if (mode === 'autoinc') r.lines.push('then R2 ← R2 + 1 = ' + h(r.r2After));
    r.accesses = MODES[mode].acc;
    r.outside = r.ea != null && r.ea > 0x3f;
    return r;
  }

  EL.sim('addressing-modes', {
    title: 'Addressing modes: where is the operand?',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'computer',
    description: 'One instruction, LD R1 with an address field A, read in eight different addressing modes. See how each mode turns A and the registers into an effective address, which memory cells it reads, and how many memory accesses it costs.',
    howto:
      '* Pick a **mode**, then change the address field **A** and the register **R2**.\n' +
      '* The box on the left shows the effective-address calculation; the memory map marks the cells it touches: **EA** (the operand) and, for indirect mode, the **pointer**.\n' +
      '* The instruction itself sits at addresses 00–01, so after the fetch the PC holds 02.\n' +
      '* The note tells you what the mode is good for and how EO-8 does the same job.',
    defaults: { mode: 'direct', a: 0x1c, r2: 0x08 },
    create(root, params, ctx) {
      let mode = MODES[params.mode] ? params.mode : 'direct';
      let A = Math.max(0, Math.min(63, params.a != null ? +params.a : 0x1c));
      let R2 = Math.max(0, Math.min(63, params.r2 != null ? +params.r2 : 0x08));
      const say = K.narrator(ctx);
      const WIDE = { DW: 720, DH: 330, nar: false, grid: { x: 372, y: 24, cw: 42.5, ch: 36.5 } };
      const NARROW = { DW: 360, DH: 600, nar: true, grid: { x: 12, y: 272, cw: 42, ch: 40 } };
      const heightFor = (w) => (w < 600 ? Math.round((Math.min(w, 450) / NARROW.DW) * NARROW.DH) : Math.round((Math.min(w, WIDE.DW * 1.2) / WIDE.DW) * WIDE.DH));
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      function draw() {
        const t = ctx.theme();
        const AC = t.digital;
        const r = effective(mode, A, R2);
        c.clear();
        const L = c.W < 600 ? NARROW : WIDE;
        enter(g, c, L.DW, L.DH);
        // instruction word
        const ix = L.nar ? 12 : 10, iy = L.nar ? 8 : 10, iw = L.nar ? 336 : 340;
        D.label(g, 'Instruction at 00–01', ix, iy + 6, { size: 10, bold: true, color: t.muted });
        const fields = [['opcode', 'LD'], ['mode', MODES[mode].label.replace(' (absolute)', '')], ['reg', 'R1'], ['A', hex2(A)]];
        const fw = [0.18, 0.46, 0.14, 0.22];
        let fx = ix;
        fields.forEach(([k, v], i) => {
          const w = iw * fw[i];
          const on = k === 'A' && mode !== 'register' && mode !== 'regind' && mode !== 'autoinc';
          K.panel(g, fx, iy + 16, w - 2, 40, { r: 5, fill: on ? K.rgba(AC, 0.14) : t.panel, stroke: on ? AC : K.rgba(t.ink, 0.5), lw: on ? 1.8 : 1.2 });
          D.label(g, k, fx + 5, iy + 25, { size: 8.5, bold: true, color: t.muted });
          D.label(g, v, fx + w / 2 - 1, iy + 42, { align: 'center', size: k === 'mode' ? 10.5 : 12.5, bold: true, mono: k !== 'mode', color: t.ink });
          fx += w;
        });
        // registers
        const ry = L.nar ? 76 : 84;
        const regs = [['PC', hex2(r.pc), false], ['R2', hex2(R2) + (r.r2After !== R2 ? ' → ' + hex2(r.r2After) : ''), mode === 'register' || mode === 'regind' || mode === 'autoinc' || mode === 'indexed'], ['R1 ← operand', hex2(r.operand), true]];
        const rw = L.nar ? [80, 112, 136] : [80, 118, 136];
        let rx = ix;
        regs.forEach(([k, v, on], i) => {
          const isPC = k === 'PC' && mode === 'relative';
          const hot = on || isPC;
          K.panel(g, rx, ry, rw[i] - 6, 40, { r: 5, fill: i === 2 ? K.rgba(t.good, 0.14) : hot ? K.rgba(AC, 0.12) : t.panel, stroke: i === 2 ? t.good : hot ? AC : K.rgba(t.ink, 0.5), lw: hot || i === 2 ? 1.8 : 1.2 });
          D.label(g, k, rx + 5, ry + 9, { size: 8.5, bold: true, color: t.muted });
          D.label(g, v, rx + (rw[i] - 6) / 2, ry + 26, { align: 'center', size: 12.5, bold: true, mono: true, color: t.ink });
          rx += rw[i];
        });
        // effective-address calculation
        const ey = L.nar ? 128 : 140, eh = L.nar ? 112 : 128;
        K.panel(g, ix, ey, iw, eh, { r: 8, fill: t.panel, stroke: K.rgba(t.warn, 0.8), lw: 1.4 });
        D.label(g, 'Effective address', ix + 8, ey + 12, { size: 10, bold: true, color: t.warn });
        r.lines.forEach((ln, k) => D.label(g, ln, ix + 10, ey + 34 + k * 19, { size: L.nar ? 10.5 : 11.5, bold: k === r.lines.length - 1 || k === 0, mono: true, color: t.ink }));
        const accTxt = 'memory accesses after the fetch: ' + r.accesses;
        D.label(g, accTxt, ix + 10, ey + eh - 12, { size: 9.5, bold: true, color: t.muted });
        if (r.outside) D.label(g, 'EA is outside the 64 bytes shown', ix + iw - 8, ey + 12, { align: 'right', size: 9, bold: true, color: t.bad });

        // memory grid 00–3F
        const G = L.grid;
        D.label(g, 'Memory 00–3F', G.x, G.y - 12, { size: 10, bold: true, color: t.muted });
        const cellXY = (a) => [G.x + (a % 8) * G.cw, G.y + Math.floor(a / 8) * G.ch];
        for (let a = 0; a < 64; a++) {
          const [x, y] = cellXY(a);
          const isEA = r.ea === a, isPtr = r.ptr === a, isIns = a < 2, isImm = r.inInstr && a === 1;
          const v = a === 1 ? A : memAt(a);
          K.panel(g, x + 1, y + 1, G.cw - 2, G.ch - 2, {
            r: 4,
            fill: isEA || isImm ? K.rgba(AC, 0.2) : isPtr ? K.rgba(t.warn, 0.2) : isIns ? K.rgba(t.ink, 0.07) : t.panel,
            stroke: isEA || isImm ? AC : isPtr ? t.warn : t.line,
            lw: isEA || isPtr || isImm ? 2 : 1,
          });
          D.label(g, hex2(a), x + 4, y + 8, { size: 7.5, mono: true, color: t.muted });
          D.label(g, hex2(v), x + G.cw / 2, y + G.ch / 2 + 4, { align: 'center', size: 11.5, bold: true, mono: true, color: isEA || isImm ? AC : isPtr ? t.warn : t.ink });
          if (isEA || isImm) D.label(g, isImm ? 'operand' : 'EA', x + G.cw - 3, y + 8, { align: 'right', size: 7.5, bold: true, color: AC });
          if (isPtr) D.label(g, 'ptr', x + G.cw - 3, y + 8, { align: 'right', size: 7.5, bold: true, color: t.warn });
          if (a === 2) D.label(g, 'PC', x + G.cw - 3, y + 8, { align: 'right', size: 7.5, bold: true, color: t.muted });
        }
        // pointer arrow (indirect)
        if (r.ptr != null && r.ea != null && r.ea < 64 && r.ptr !== r.ea) {
          const [x1, y1] = cellXY(r.ptr), [x2, y2] = cellXY(r.ea);
          let p1 = [x1 + G.cw / 2, y1 + G.ch / 2], p2 = [x2 + G.cw / 2, y2 + G.ch / 2];
          const mx = (p1[0] + p2[0]) / 2 + (p2[1] - p1[1]) * 0.25, my = (p1[1] + p2[1]) / 2 - (p2[0] - p1[0]) * 0.25;
          const toward = (p, d) => {
            const L_ = Math.hypot(mx - p[0], my - p[1]) || 1;
            return [p[0] + ((mx - p[0]) / L_) * d, p[1] + ((my - p[1]) / L_) * d];
          };
          p1 = toward(p1, 15);
          p2 = toward(p2, 13);
          g.save();
          g.strokeStyle = t.warn;
          g.lineWidth = 2;
          g.setLineDash([5, 3]);
          g.beginPath();
          g.moveTo(p1[0], p1[1]);
          g.quadraticCurveTo(mx, my, p2[0], p2[1]);
          g.stroke();
          g.restore();
          const ang = Math.atan2(p2[1] - my, p2[0] - mx);
          const tip = p2;
          arrowHead(g, [[mx, my], tip], t.warn);
        }
        g.restore();
        return r;
      }
      function update() {
        const r = draw();
        const md = MODES[mode];
        say('**' + md.label + '**: good for ' + md.use + '. The operand is **' + hex2(r.operand) + '**' + (r.ea != null ? ', found at EA = ' + hex2(r.ea) : '') + '; ' + (r.accesses ? r.accesses + ' memory access' + (r.accesses > 1 ? 'es' : '') : 'no memory access') + ' after the fetch. ' + md.eo8 + '.');
        roEA.set(r.ea != null ? hex2(r.ea) : '—');
        roOp.set(hex2(r.operand));
        roAcc.set(String(r.accesses));
        ctx.emit(stateOf(r));
      }
      const stateOf = (r) => ({ mode, a: A, r2: R2, ea: r.ea, operand: r.operand, accesses: r.accesses, r2After: r.r2After, pointer: r.ptr });
      const selM = ctx.select({ label: 'Mode', options: Object.keys(MODES).map((k) => [k, MODES[k].label]), value: mode, onChange: (v) => { mode = v; update(); } });
      const slA = ctx.slider({ label: 'Address field A', min: 0, max: 63, step: 1, value: A, fmt: (v) => hex2(v) + ' (' + v + ')', onInput: (v) => { A = v; update(); } });
      const slR = ctx.slider({ label: 'Register R2', min: 0, max: 63, step: 1, value: R2, fmt: (v) => hex2(v) + ' (' + v + ')', onInput: (v) => { R2 = v; update(); } });
      const roEA = ctx.readout('Effective address');
      const roOp = ctx.readout('Operand');
      const roAcc = ctx.readout('Memory accesses');
      c.onResize(() => draw());
      ctx.onSettings && ctx.onSettings(() => draw());
      setTimeout(update, 0);
      return {
        state: () => stateOf(effective(mode, A, R2)),
        set(p) {
          if (p.mode && MODES[p.mode]) { mode = p.mode; selM.input.value = mode; }
          if (p.a != null) { A = Math.max(0, Math.min(63, +p.a | 0)); slA.set(A); }
          if (p.r2 != null) { R2 = Math.max(0, Math.min(63, +p.r2 | 0)); slR.set(R2); }
          update();
        },
      };
    },
  });

  /* ============================================================ stack-call */
  const STACK_PROGRAMS = {
    nested: {
      label: 'Nested calls',
      source: [
        'main:   LD   R0, #3     ; argument',
        '        LD   R1, #9     ; R1 must survive',
        '        CALL quad       ; R0 ← 4 × R0',
        '        ST   R0, DISP   ; show the result',
        '        HLT',
        'quad:   CALL double     ; R0 ← 2 × R0',
        '        CALL double     ; and again',
        '        RET',
        'double: PUSH R1         ; save R1',
        '        MOV  R1, R0',
        '        ADD  R0, R1     ; R0 ← R0 + R0',
        '        POP  R1         ; restore R1',
        '        RET',
      ].join('\n'),
    },
    recursion: {
      label: 'Recursion',
      source: [
        'main:   LD   R0, #3     ; depth',
        '        CALL down',
        '        HLT',
        'down:   ST   R0, LEDS   ; show the level',
        '        DEC  R0',
        '        BEQ  base       ; deepest level?',
        '        CALL down       ; call itself',
        'base:   RET',
      ].join('\n'),
    },
  };
  const STEP_T = 1.5; // seconds per instruction at 1×

  EL.sim('stack-call', {
    title: 'Subroutines and the stack',
    kind: 'animation',
    category: 'digital',
    subcategory: 'computer',
    description: 'CALL saves the return address on the stack and jumps; RET takes it back. Watch the stack pointer move as subroutines call other subroutines (and themselves), and how PUSH and POP keep a register safe.',
    howto:
      '* **Play** runs one instruction every second or so; **Step** finishes the current instruction at once.\n' +
      '* The stack is ordinary memory just below address F0. **SP** points at the item pushed last; a push first decrements SP, a pop increments it afterwards.\n' +
      '* Each stack cell says what it holds: a return address (and where it returns to) or a saved register. Cells below SP are free: their old values are still there but no longer count.\n' +
      '* The curved arrow beside the listing shows where CALL and RET send the program.',
    defaults: { program: 'nested' },
    create(root, params, ctx) {
      let progId = STACK_PROGRAMS[params.program] ? params.program : 'nested';
      let asm, m, lines, notes, tt, act, routines;
      const say = K.narrator(ctx);

      function load() {
        asm = C.assemble(STACK_PROGRAMS[progId].source);
        m = C.machine();
        m.load(asm.bytes);
        lines = asm.listing.filter((ln) => ln.addr != null && ln.bytes && ln.bytes.length).map((ln) => {
          const code = ln.src.replace(/;.*$/, '').trim();
          const lab = (code.match(/^([A-Za-z_]\w*):/) || [])[1] || '';
          return { addr: ln.addr, size: ln.bytes.length, label: lab, text: code.replace(/^[A-Za-z_]\w*:\s*/, '').replace(/\s+/g, ' ') };
        });
        routines = lines.filter((l) => l.label && l.label !== 'base').map((l) => [l.addr, l.label]);
        notes = {};
        tt = 0;
        prepare();
      }
      const routineOf = (a) => {
        let r = '';
        routines.forEach(([ad, name]) => {
          if (a >= ad) r = name;
        });
        return r;
      };
      const lineAt = (a) => lines.find((l) => l.addr === a);
      /** What the next instruction does to the stack. */
      function prepare() {
        if (m.halted) {
          act = null;
          return;
        }
        const ln = lineAt(m.PC);
        const o = C.decode(m.mem[m.PC], m.mem[(m.PC + 1) & 0xff]);
        const a = { kind: 'other', text: ln ? ln.text : C.disasm(m.mem, m.PC).text, addr: m.PC };
        if (o.kind === 'call') Object.assign(a, { kind: 'call', slot: (m.SP - 1) & 0xff, val: (m.PC + 2) & 0xff, target: o.operand });
        else if (o.kind === 'ret') Object.assign(a, { kind: 'ret', slot: m.SP, val: m.mem[m.SP], target: m.mem[m.SP] });
        else if (o.kind === 'push') Object.assign(a, { kind: 'push', slot: (m.SP - 1) & 0xff, val: m.R[o.s], reg: 'R' + o.s });
        else if (o.kind === 'pop') Object.assign(a, { kind: 'pop', slot: m.SP, val: m.mem[m.SP], reg: 'R' + o.d });
        act = a;
      }
      function exec() {
        if (!act) return;
        const a = act;
        if (a.kind === 'call') notes[a.slot] = 'return → ' + hex2(a.val) + ' (in ' + routineOf(a.addr) + ')';
        if (a.kind === 'push') notes[a.slot] = 'saved ' + a.reg;
        m.step();
        tt = 0;
        prepare();
        narrate(a);
        emit();
      }
      load();

      const WIDE = { DW: 720, DH: 330, nar: false, lst: { x: 10, y: 26, w: 318, rowH: 20 }, regs: { x: 352, y: 26, w: 106, h: 44, gap: 8 }, stk: { x: 498, y: 26, w: 218, rowH: 40 } };
      const NARROW = { DW: 360, DH: 640, nar: true, lst: { x: 8, y: 22, w: 344, rowH: 18 }, regs: { x: 8, y: 280, w: 82, h: 42, gap: 6 }, stk: { x: 60, y: 356, w: 292, rowH: 38 } };
      const heightFor = (w) => (w < 600 ? Math.round((Math.min(w, 450) / NARROW.DW) * NARROW.DH) : Math.round((Math.min(w, WIDE.DW * 1.2) / WIDE.DW) * WIDE.DH));
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      const SLOTS = [0xf0, 0xef, 0xee, 0xed, 0xec, 0xeb, 0xea];
      const REGN = ['PC', 'SP', 'R0', 'R1'];

      function regRect(L, k) {
        const i = REGN.indexOf(k), R = L.regs;
        return L.nar ? [R.x + i * (R.w + R.gap), R.y, R.w, R.h] : [R.x, R.y + i * (R.h + R.gap), R.w, R.h];
      }
      const slotRect = (L, a) => {
        const i = SLOTS.indexOf(a);
        return [L.stk.x, L.stk.y + i * L.stk.rowH, L.stk.w, L.stk.rowH - 4];
      };
      const rowY = (L, a) => {
        const i = lines.findIndex((l) => l.addr === a);
        return L.lst.y + (i + 0.5) * L.lst.rowH;
      };

      function draw() {
        const t = ctx.theme();
        const AC = t.digital;
        c.clear();
        const L = c.W < 600 ? NARROW : WIDE;
        enter(g, c, L.DW, L.DH);
        const f = tt;
        // listing
        const ls = L.lst;
        D.label(g, 'Program', ls.x, ls.y - 12, { size: 10.5, bold: true, color: t.muted });
        lines.forEach((ln, i) => {
          const y = ls.y + i * ls.rowH;
          const cur = !m.halted && ln.addr === m.PC;
          if (cur) K.panel(g, ls.x + 22, y + 1, ls.w - 22, ls.rowH - 2, { r: 4, fill: K.rgba(AC, 0.16), stroke: AC, lw: 1.4 });
          const cy = y + ls.rowH / 2;
          D.label(g, hex2(ln.addr), ls.x + 28, cy, { size: 9.5, mono: true, color: t.muted });
          if (ln.label) D.label(g, ln.label + ':', ls.x + 54, cy, { size: 10.5, bold: true, mono: true, color: t.warn });
          D.label(g, ln.text, ls.x + (L.nar ? 118 : 120), cy, { size: L.nar ? 10.5 : 11, bold: cur, mono: true, color: t.ink });
        });
        // jump arrow for CALL / RET
        if (act && (act.kind === 'call' || act.kind === 'ret') && f > 0.35) {
          const y1 = rowY(L, act.addr), y2 = rowY(L, act.target);
          const x = ls.x + 20, bx = ls.x + 4;
          g.save();
          g.strokeStyle = act.kind === 'call' ? AC : t.good;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x, y1);
          g.bezierCurveTo(bx - 6, y1, bx - 6, y2, x - 2, y2);
          g.stroke();
          g.restore();
          arrowHead(g, [[bx, y2], [x + 1, y2]], act.kind === 'call' ? AC : t.good);
        }
        // registers
        const pendSP = act && f > 0.6 ? (act.kind === 'call' || act.kind === 'push' ? act.slot : act.kind === 'ret' || act.kind === 'pop' ? (m.SP + 1) & 0xff : null) : null;
        REGN.forEach((k) => {
          const [x, y, w, h] = regRect(L, k);
          const v = k === 'PC' ? m.PC : k === 'SP' ? m.SP : m.R[+k[1]];
          let pv = null;
          if (k === 'SP' && pendSP != null) pv = pendSP;
          if (k === 'PC' && act && (act.kind === 'call' || act.kind === 'ret') && f > 0.6) pv = act.target;
          if (act && act.kind === 'pop' && act.reg === k && f > 0.6) pv = act.val;
          const on = act && ((k === 'PC' && (act.kind === 'call' || act.kind === 'ret')) || k === 'SP' && act.kind !== 'other' || act.reg === k);
          regBox(g, t, x, y, w, h, k, hex2(v), { pend: pv != null ? hex2(pv) : null, load: pv != null, on: !!on, big: L.nar ? 13 : 15 });
        });
        // stack
        const sk = L.stk;
        D.label(g, 'Stack (memory below F0)', sk.x, sk.y - 12, { size: 10.5, bold: true, color: t.muted });
        SLOTS.forEach((a) => {
          const [x, y, w, h] = slotRect(L, a);
          const used = a !== 0xf0 && a >= m.SP;
          const isNew = act && act.slot === a && (act.kind === 'call' || act.kind === 'push') && f > 0.6;
          const isPop = act && act.slot === a && (act.kind === 'ret' || act.kind === 'pop') && f > 0.3;
          const v = isNew ? act.val : m.mem[a];
          K.panel(g, x, y, w, h, {
            r: 5,
            fill: a === 0xf0 ? K.rgba(t.ink, 0.06) : isNew ? K.rgba(t.warn, 0.2) : isPop ? K.rgba(t.good, 0.18) : used ? t.panel : K.rgba(t.panel, 0.4),
            stroke: isNew ? t.warn : isPop ? t.good : used ? K.rgba(t.ink, 0.55) : t.line,
            lw: isNew || isPop ? 1.8 : 1,
            dash: !used && a !== 0xf0 && !isNew ? [3, 3] : null,
          });
          const cy = y + h / 2;
          D.label(g, hex2(a), x + 6, cy, { size: 9.5, bold: true, mono: true, color: t.muted });
          if (a === 0xf0) {
            D.label(g, 'I/O (switches): the stack starts below', x + 30, cy, { size: 9.5, color: t.muted });
            return;
          }
          D.label(g, hex2(v), x + 36, cy, { size: 12.5, bold: true, mono: true, color: used || isNew ? t.ink : K.rgba(t.ink, 0.35) });
          const note = isNew ? (act.kind === 'call' ? 'return → ' + hex2(act.val) + ' (in ' + routineOf(act.addr) + ')' : 'saved ' + act.reg) : used ? notes[a] || '' : 'free';
          D.label(g, note, x + 64, cy, { size: L.nar ? 10 : 10, bold: used || isNew, color: used || isNew ? t.ink : t.muted });
        });
        // SP pointer
        {
          const target = pendSP != null ? pendSP : m.SP;
          const [x, y, , h] = slotRect(L, SLOTS.includes(target) ? target : 0xf0);
          const py = y + h / 2;
          D.label(g, 'SP', x - 30, py, { size: 10.5, bold: true, color: pendSP != null ? t.warn : AC });
          D.arrow(g, x - 14, py, x - 2, py, { color: pendSP != null ? t.warn : AC, width: 2, head: 7 });
        }
        // packet
        if (act && act.kind !== 'other' && f > 0.05 && f < 0.95) {
          const [sx, sy, sw, sh] = slotRect(L, act.slot);
          const slotP = [sx, sy + sh / 2];
          const src = act.kind === 'call' || act.kind === 'ret' ? 'PC' : act.reg;
          const [rx, ry, rw, rh] = regRect(L, src);
          const regP = L.nar ? [rx + rw / 2, ry + rh] : [rx + rw, ry + rh / 2];
          const path = act.kind === 'call' || act.kind === 'push' ? [regP, slotP] : [slotP, regP];
          const col = act.kind === 'call' || act.kind === 'push' ? t.warn : t.good;
          poly(g, path, K.rgba(col, 0.5), 1.6, [4, 3]);
          packet(g, t, along(path, ease((f - 0.05) / 0.9)), hex2(act.val), col);
        }
        g.restore();
      }

      function narrate(done) {
        const a = act;
        let txt = '';
        if (done) {
          const d = done;
          if (d.kind === 'call') txt = '**' + d.text + '** pushed the return address **' + hex2(d.val) + '** (the instruction after the CALL) and jumped: SP ← SP − 1 = ' + hex2(d.slot) + ', M[SP] ← ' + hex2(d.val) + ', PC ← ' + hex2(d.target) + '. ';
          else if (d.kind === 'ret') txt = '**RET** popped **' + hex2(d.val) + '** into the PC: PC ← M[SP], SP ← SP + 1. The program carries on right after the CALL that got it here. ';
          else if (d.kind === 'push') txt = '**' + d.text + '** saved ' + d.reg + ' = ' + hex2(d.val) + ' on the stack (SP ← SP − 1, M[SP] ← ' + d.reg + '). ';
          else if (d.kind === 'pop') txt = '**' + d.text + '** restored ' + d.reg + ' = ' + hex2(d.val) + ' (' + d.reg + ' ← M[SP], SP ← SP + 1). ';
          else txt = '**' + d.text + '** ran without touching the stack. ';
        }
        const depth = (C.SP0 - m.SP) & 0xff;
        if (!a) txt += 'HLT: done. The stack is ' + (depth ? 'holding ' + depth + ' item' + (depth > 1 ? 's' : '') : 'empty again (SP = F0)') + '.';
        else txt += 'Next: `' + a.text + '`. Stack depth ' + depth + '.';
        say(txt);
      }
      function emit() {
        ctx.emit(stateNow());
      }
      function stateNow() {
        const depth = (C.SP0 - m.SP) & 0xff;
        const stack = [];
        for (let a = m.SP; a < C.SP0; a++) stack.push(m.mem[a]);
        return { program: progId, pc: m.PC, sp: m.SP, regs: { R0: m.R[0], R1: m.R[1] }, depth, stack, instructions: m.instructions, halted: m.halted, next: act ? act.kind : 'halted', display: m.mem[C.IO.DISP], leds: m.mem[C.IO.LEDS] };
      }

      const loop = ctx.loop((dt) => {
        if (dt > 5) exec();
        else if (act && dt > 0) {
          tt += dt / STEP_T;
          if (tt >= 1) exec();
        } else if (!act && loop.running) loop.pause();
        draw();
      });
      ctx.playbar(loop, {
        stepDt: 10,
        reset: () => {
          load();
          narrate(null);
          emit();
        },
      });
      const selP = ctx.select({
        label: 'Program',
        options: Object.keys(STACK_PROGRAMS).map((k) => [k, STACK_PROGRAMS[k].label]),
        value: progId,
        onChange: (v) => {
          progId = v;
          load();
          narrate(null);
          emit();
          loop.redraw();
        },
      });
      narrate(null);
      emit();
      ctx.onSettings && ctx.onSettings(() => loop.redraw());
      return {
        state: stateNow,
        set(p) {
          if (p.program && STACK_PROGRAMS[p.program]) {
            progId = p.program;
            selP.input.value = progId;
            load();
          }
          if (p.reset) load();
          const n = p.step === true ? 1 : +p.step || 0;
          for (let k = 0; k < n && act; k++) exec();
          if (!n) narrate(null);
          emit();
          loop.redraw();
        },
      };
    },
  });
})();
