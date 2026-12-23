/* Digital → Computer design — shared helpers (EL.rtlKit).
 *
 * Models (no drawing):
 *   X.FN, X.alu(fn, a, b)        the 8-bit ALU of this course: an adder with B-input logic plus a logic
 *                                unit, selected by a 4-bit function code (our own encoding, see FN below)
 *   X.SH, X.shift1(b, sh)        the one-place shifter that sits in front of the ALU's B input
 *   X.barrel(x, amt, mode)       a 3-stage barrel shifter, stage by stage (for drawing)
 *   X.CW, X.cwEncode/Decode/Bits/RTL/Exec   the 16-bit control word of our datapath
 *   X.sq                         the integer-square-root processor: datapath, ASM charts, hardwired
 *                                equations and two microprogram formats
 * Canvas helpers: X.reg, X.mux, X.aluShape, X.tri, X.token, X.wire, X.arrow, X.slash, X.cwStrip
 * Lesson figures (inline SVG): X.fig, built on EL.regKit.fig (and so on EL.blocksFigs and EL.dlogic.svg)
 * Uses EL.draw, EL.blocksKit and EL.regKit read-only.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const X = (EL.rtlKit = {});
  const TH = () => EL.theme();

  /* ================================================================ numbers */
  const SUBS = '₀₁₂₃₄₅₆₇₈₉';
  X.sub = (n) => String(n).split('').map((d) => SUBS[d] || d).join('');
  X.u8 = (n) => ((n % 256) + 256) % 256;
  X.s8 = (n) => (n & 128 ? (n & 255) - 256 : n & 255);
  X.bin = (n, w = 8) => (n >>> 0).toString(2).padStart(w, '0').slice(-w);
  /** 8-bit binary in two nibbles: '0010 1101'. */
  X.bin8 = (n) => X.bin(n, 8).replace(/(.{4})(.{4})/, '$1 $2');
  X.hex = (n, w = 2) => (n >>> 0).toString(16).toUpperCase().padStart(w, '0');
  X.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  X.ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  /** Binary text with X for unknown bits (xm = mask of unknown bits) and Z when the whole value floats. */
  X.bits = (v, xm, w = 8, z) => {
    let s = '';
    for (let i = w - 1; i >= 0; i--) s += z ? 'Z' : (xm >> i) & 1 ? 'X' : String((v >> i) & 1);
    return w === 8 ? s.slice(0, 4) + ' ' + s.slice(4) : s;
  };
  /** Accepted spellings of a bit string (plain, nibbles, spaces). */
  X.bitAnswers = (s) => {
    s = String(s);
    const out = new Set([s, s.split('').join(' ')]);
    if (s.length > 4) out.add(s.replace(/(.{4})(?=.)/g, '$1 '));
    return Array.from(out);
  };

  /* ================================================================ ALU */
  /**
   * Our 4-bit function select FN = f3 f2 f1 f0.
   *   f3 = 0: arithmetic. The adder computes F = A + Y + Cin where the B-input logic makes
   *           Y_i = (B_i · E) ⊕ I with E = f2 (pass B), I = f1 (invert) and Cin = f0.
   *   f3 = 1: logic unit, f2 f1 f0 choose one of eight bitwise results.
   */
  X.FN = [
    { code: 0, mn: 'A', rtl: 'A', tex: 'A', E: 0, I: 0, C: 0, use: 'A', desc: 'transfer A' },
    { code: 1, mn: 'A+1', rtl: 'A + 1', tex: 'A + 1', E: 0, I: 0, C: 1, use: 'A', desc: 'increment A' },
    { code: 2, mn: 'A−1', rtl: 'A − 1', tex: 'A - 1', E: 0, I: 1, C: 0, use: 'A', desc: 'decrement A (adds 1111 1111)' },
    { code: 3, mn: 'A, C=1', rtl: 'A', tex: 'A', E: 0, I: 1, C: 1, use: 'A', desc: 'transfer A (A + 1111 1111 + 1, carry out 1)' },
    { code: 4, mn: 'A+B', rtl: 'A + B', tex: 'A + B', E: 1, I: 0, C: 0, use: 'AB', desc: 'add' },
    { code: 5, mn: 'A+B+1', rtl: 'A + B + 1', tex: 'A + B + 1', E: 1, I: 0, C: 1, use: 'AB', desc: 'add plus one' },
    { code: 6, mn: 'A−B−1', rtl: 'A + B̄', tex: 'A + \\overline{B}', E: 1, I: 1, C: 0, use: 'AB', desc: 'A plus the 1s complement of B (= A − B − 1)' },
    { code: 7, mn: 'A−B', rtl: 'A − B', tex: 'A - B', E: 1, I: 1, C: 1, use: 'AB', desc: 'subtract: A + B̄ + 1' },
    { code: 8, mn: 'B', rtl: 'B', tex: 'B', L: 'B', use: 'B', desc: 'transfer B' },
    { code: 9, mn: 'AND', rtl: 'A ∧ B', tex: 'A \\wedge B', L: 'AND', use: 'AB', desc: 'bitwise AND' },
    { code: 10, mn: 'OR', rtl: 'A ∨ B', tex: 'A \\vee B', L: 'OR', use: 'AB', desc: 'bitwise OR' },
    { code: 11, mn: 'XOR', rtl: 'A ⊕ B', tex: 'A \\oplus B', L: 'XOR', use: 'AB', desc: 'bitwise exclusive OR' },
    { code: 12, mn: 'NOT A', rtl: 'Ā', tex: '\\overline{A}', L: 'NOTA', use: 'A', desc: '1s complement of A' },
    { code: 13, mn: 'NOT B', rtl: 'B̄', tex: '\\overline{B}', L: 'NOTB', use: 'B', desc: '1s complement of B' },
    { code: 14, mn: 'A AND B̄', rtl: 'A ∧ B̄', tex: 'A \\wedge \\overline{B}', L: 'BIC', use: 'AB', desc: 'clear the bits of A that are 1 in B' },
    { code: 15, mn: '0', rtl: '0', tex: '0', L: 'ZERO', use: '', desc: 'clear: all zeros' },
  ];
  X.FN.forEach((o) => (o.group = o.code < 8 ? 'arith' : 'logic'));
  X.fnBits = (fn) => X.bin(fn, 4);

  /** One ALU operation. Returns the result, the internal signals and the flags Z N C V. */
  X.alu = function (fn, a, b) {
    const op = X.FN[fn & 15];
    a &= 255;
    b &= 255;
    let f = 0, y = 0, cin = 0, c = 0, v = 0, carries = null;
    if (op.group === 'arith') {
      y = ((op.E ? b : 0) ^ (op.I ? 255 : 0)) & 255;
      cin = op.C;
      let cc = cin;
      carries = [cc];
      for (let i = 0; i < 8; i++) {
        const ai = (a >> i) & 1, yi = (y >> i) & 1;
        f |= (ai ^ yi ^ cc) << i;
        cc = (ai & yi) | (cc & (ai ^ yi));
        carries.push(cc);
      }
      c = carries[8];
      v = carries[8] ^ carries[7];
    } else {
      const L = {
        B: b, AND: a & b, OR: a | b, XOR: a ^ b, NOTA: ~a & 255, NOTB: ~b & 255, BIC: a & ~b & 255, ZERO: 0,
      };
      f = L[op.L];
    }
    return { fn: fn & 15, op, a, b, y, cin, f, z: f === 0 ? 1 : 0, n: (f >> 7) & 1, c, v, carries, group: op.group };
  };
  /** Flags as a 4-character string Z N C V. */
  X.flagStr = (r) => '' + r.z + r.n + r.c + r.v;
  /** The ALU expression with operand names put in: X.fnText(7, 'R1', 'R2') → 'R1 − R2'. */
  X.fnText = function (fn, A, B) {
    const op = X.FN[fn & 15];
    const bar = (s) => (/^[A-Z]$/.test(s) ? s + '\u0304' : /^\w+$/.test(s) ? '¬' + s : '¬(' + s + ')');
    switch (op.code) {
      case 0: case 3: return A;
      case 1: return A + ' + 1';
      case 2: return A + ' − 1';
      case 4: return A + ' + ' + B;
      case 5: return A + ' + ' + B + ' + 1';
      case 6: return A + ' + ' + bar(B);
      case 7: return A + ' − ' + B;
      case 8: return B;
      case 9: return A + ' ∧ ' + B;
      case 10: return A + ' ∨ ' + B;
      case 11: return A + ' ⊕ ' + B;
      case 12: return bar(A);
      case 13: return bar(B);
      case 14: return A + ' ∧ ' + bar(B);
      default: return '0';
    }
  };

  /* ================================================================ shifters */
  /** The one-place shifter in front of the ALU's B input. */
  X.SH = [
    { code: 0, mn: '—', rtl: '', desc: 'no shift' },
    { code: 1, mn: 'sl', rtl: 'sl', desc: 'shift left: 0 enters bit 0, × 2' },
    { code: 2, mn: 'sr', rtl: 'sr', desc: 'logical shift right: 0 enters bit 7' },
    { code: 3, mn: 'asr', rtl: 'asr', desc: 'arithmetic shift right: bit 7 is copied, ÷ 2 rounding down' },
  ];
  X.shift1 = (b, sh) => {
    b &= 255;
    if (sh === 1) return (b << 1) & 255;
    if (sh === 2) return b >> 1;
    if (sh === 3) return (b >> 1) | (b & 128);
    return b;
  };

  /** Barrel-shifter modes. */
  X.BMODES = [
    { id: 'lsl', name: 'logical left', short: 'LSL', left: true },
    { id: 'lsr', name: 'logical right', short: 'LSR', left: false },
    { id: 'asr', name: 'arithmetic right', short: 'ASR', left: false },
    { id: 'rol', name: 'rotate left', short: 'ROL', left: true },
    { id: 'ror', name: 'rotate right', short: 'ROR', left: false },
  ];
  /** Where output bit i of a stage that shifts by d takes its value from: index j, or 'fill' with a value. */
  X.barrelSrc = function (i, d, mode, input) {
    const left = mode === 'lsl' || mode === 'rol';
    let j = left ? i - d : i + d;
    if (j >= 0 && j <= 7) return { j, v: (input >> j) & 1 };
    if (mode === 'rol' || mode === 'ror') {
      j = (j + 8) % 8;
      return { j, v: (input >> j) & 1, wrap: true };
    }
    if (mode === 'asr') return { fill: true, v: (input >> 7) & 1, sign: true };
    return { fill: true, v: 0 };
  };
  /** Stage by stage: stages[0] = input, stages[k + 1] = after the stage that shifts by 2^k (if its select bit is 1). */
  X.barrel = function (x, amt, mode) {
    const stages = [x & 255];
    let cur = x & 255;
    for (let k = 0; k < 3; k++) {
      const on = (amt >> k) & 1;
      let nx = 0;
      for (let i = 0; i < 8; i++) {
        const v = on ? X.barrelSrc(i, 1 << k, mode, cur).v : (cur >> i) & 1;
        nx |= v << i;
      }
      cur = nx;
      stages.push(cur);
    }
    return { stages, out: cur };
  };
  /** Reference result (for checking): shift x by n places in one go. */
  X.shiftRef = function (x, n, mode) {
    x &= 255;
    if (mode === 'lsl') return (x << n) & 255;
    if (mode === 'lsr') return x >> n;
    if (mode === 'asr') return X.u8(X.s8(x) >> n);
    if (mode === 'rol') return ((x << n) | (x >> (8 - n))) & 255;
    return ((x >> n) | (x << (8 - n))) & 255;
  };

  /* ================================================================ datapath control word */
  /** Fields of our 16-bit control word, most significant first. */
  X.CW = [
    { key: 'sa', name: 'SA', bits: 2, desc: 'read port A address (register on bus A)' },
    { key: 'sb', name: 'SB', bits: 2, desc: 'read port B address' },
    { key: 'bk', name: 'BK', bits: 1, desc: 'B operand: 0 = register, 1 = constant K' },
    { key: 'sh', name: 'SH', bits: 2, desc: 'shifter on B: 00 none, 01 sl, 10 sr, 11 asr' },
    { key: 'fn', name: 'FN', bits: 4, desc: 'ALU function select' },
    { key: 'mr', name: 'MR', bits: 1, desc: 'write-back source: 0 = ALU result F, 1 = memory data' },
    { key: 'mw', name: 'MW', bits: 1, desc: 'memory write: M[A] ← B operand' },
    { key: 'dst', name: 'DST', bits: 2, desc: 'write port address (destination register)' },
    { key: 'we', name: 'WE', bits: 1, desc: 'register write enable' },
  ];
  X.cwZero = () => ({ sa: 0, sb: 0, bk: 0, sh: 0, fn: 0, mr: 0, mw: 0, dst: 0, we: 0, k: 0 });
  X.cwEncode = function (f) {
    let n = 0;
    X.CW.forEach((fd) => (n = n * (1 << fd.bits) + ((f[fd.key] || 0) & ((1 << fd.bits) - 1))));
    return n;
  };
  X.cwDecode = function (n) {
    const f = {};
    for (let i = X.CW.length - 1; i >= 0; i--) {
      const fd = X.CW[i];
      f[fd.key] = n & ((1 << fd.bits) - 1);
      n = Math.floor(n / (1 << fd.bits));
    }
    f.k = 0;
    return f;
  };
  /** Control-word bits grouped by field: '01 10 0 01 0100 0 0 11 1'. */
  X.cwBits = (f) => X.CW.map((fd) => X.bin(f[fd.key] || 0, fd.bits)).join(' ');
  /** Operand texts for the current word. */
  X.cwOperands = function (f) {
    const A = 'R' + f.sa;
    const Braw = f.bk ? String(f.k) : 'R' + f.sb;
    const B = f.sh ? X.SH[f.sh].rtl + ' ' + Braw : Braw;
    return { A, Braw, B };
  };
  /** RTL of a control word, e.g. 'R3 ← R1 + sl R2'. */
  X.cwRTL = function (f) {
    const o = X.cwOperands(f);
    const parts = [];
    if (f.we) parts.push('R' + f.dst + ' ← ' + (f.mr ? 'M[' + o.A + ']' : X.fnText(f.fn, o.A, o.B)));
    if (f.mw) parts.push('M[' + o.A + '] ← ' + o.Braw);
    return parts.length ? parts.join(', ') : '(nothing is stored)';
  };
  /**
   * Execute one clock of the datapath. st = {regs: [4], mem: [16]}. Returns the signals of the cycle
   * and the new state (st itself is not changed).
   */
  X.cwExec = function (st, f) {
    const a = st.regs[f.sa] & 255;
    const bReg = st.regs[f.sb] & 255;
    const bm = f.bk ? f.k & 255 : bReg;
    const bs = X.shift1(bm, f.sh);
    const alu = X.alu(f.fn, a, bs);
    const addr = a & 15;
    const mOut = st.mem[addr] & 255;
    const wb = f.mr ? mOut : alu.f;
    const regs = st.regs.slice();
    const mem = st.mem.slice();
    if (f.we) regs[f.dst] = wb;
    if (f.mw) mem[addr] = bm;
    return { a, bReg, bm, bs, alu, addr, mOut, wb, regs, mem };
  };

  /* ================================================================ square-root processor */
  /**
   * isqrt(N) by subtracting odd numbers: 1 + 3 + 5 + … + (2k − 1) = k².
   *   INIT: N ← Nin, D ← 1, R ← 0          STEP: N ← N − D, D ← D + 2, R ← R + 1
   * status GE = (N ≥ D) = carry out of N + D̄ + 1;  control input Start; output Ready.
   * Four-state Moore chart (codes = microprogram addresses): WAIT 00, INIT 01, TEST 10, STEP 11.
   * Two-state chart with conditional outputs: WAIT 0, LOOP 1.
   */
  const SQ = (X.sq = {});
  SQ.names4 = ['WAIT', 'INIT', 'TEST', 'STEP'];
  SQ.names2 = ['WAIT', 'LOOP'];
  SQ.isqrt = (n) => Math.floor(Math.sqrt(n + 1e-9));
  SQ.ge = (r) => (r.N >= r.D ? 1 : 0);
  SQ.ctrl4 = (s, start, ge) => ({ READY: s === 0 ? 1 : 0, INIT: s === 1 ? 1 : 0, STEP: s === 3 ? 1 : 0 });
  SQ.next4 = (s, start, ge) => (s === 0 ? (start ? 1 : 0) : s === 1 ? 2 : s === 2 ? (ge ? 3 : 0) : 2);
  SQ.ctrl2 = (s, start, ge) => ({ READY: s === 0 ? 1 : 0, INIT: s === 0 && start ? 1 : 0, STEP: s === 1 && ge ? 1 : 0 });
  SQ.next2 = (s, start, ge) => (s === 0 ? (start ? 1 : 0) : ge ? 1 : 0);
  /** Register transfers at a clock edge. */
  SQ.edge = (r, c, nin) => {
    if (c.INIT) return { N: nin & 255, D: 1, R: 0 };
    if (c.STEP) return { N: (r.N - r.D) & 255, D: (r.D + 2) & 255, R: (r.R + 1) & 255 };
    return { N: r.N, D: r.D, R: r.R };
  };
  /** Hardwired four-state controller (binary codes Q1 Q0): next-state and output equations. */
  SQ.hw = (s, start, ge) => {
    const q1 = (s >> 1) & 1, q0 = s & 1;
    const d1 = q0 | (q1 & ge);
    const t1 = (1 - q1) & start, t2 = q1 & ge;
    const d0 = (1 - q0) & (t1 | t2);
    return { q1, q0, d1, d0, t1, t2, next: (d1 << 1) | d0, READY: (1 - q1) & (1 - q0), INIT: (1 - q1) & q0, STEP: q1 & q0 };
  };
  /**
   * Microprogram formats.
   *   two-address: READY INIT STEP | COND(2) | A1(2) | A0(2); next = cond ? A1 : A0
   *       COND 00 = 0 (always A0), 01 = Start, 10 = GE, 11 = 1 (always A1)
   *   increment-or-branch: READY INIT STEP | COND(2) | ADDR(2); next = cond ? ADDR : CAR + 1
   *       COND 00 = never, 01 = not Start, 10 = not GE, 11 = always
   */
  SQ.formats = {
    two: {
      id: 'two', name: 'two-address', width: 9,
      fields: [['READY', 1], ['INIT', 1], ['STEP', 1], ['COND', 2], ['A1', 2], ['A0', 2]],
      conds: ['0', 'Start', 'GE', '1'],
      words: [
        { READY: 1, INIT: 0, STEP: 0, COND: 1, A1: 1, A0: 0 },
        { READY: 0, INIT: 1, STEP: 0, COND: 0, A1: 0, A0: 2 },
        { READY: 0, INIT: 0, STEP: 0, COND: 2, A1: 3, A0: 0 },
        { READY: 0, INIT: 0, STEP: 1, COND: 0, A1: 0, A0: 2 },
      ],
    },
    inc: {
      id: 'inc', name: 'increment-or-branch', width: 7,
      fields: [['READY', 1], ['INIT', 1], ['STEP', 1], ['COND', 2], ['ADDR', 2]],
      conds: ['never', 'not Start', 'not GE', 'always'],
      words: [
        { READY: 1, INIT: 0, STEP: 0, COND: 1, ADDR: 0 },
        { READY: 0, INIT: 1, STEP: 0, COND: 0, ADDR: 0 },
        { READY: 0, INIT: 0, STEP: 0, COND: 2, ADDR: 0 },
        { READY: 0, INIT: 0, STEP: 1, COND: 3, ADDR: 2 },
      ],
    },
  };
  SQ.wordBits = (fmt, w) => fmt.fields.map(([k, n]) => X.bin(w[k], n)).join(' ');
  /** Sequencer: condition value, branch taken, next address. */
  SQ.seq = (fmt, car, start, ge) => {
    const w = fmt.words[car];
    let cv, next;
    if (fmt.id === 'two') {
      cv = [0, start, ge, 1][w.COND];
      next = cv ? w.A1 : w.A0;
    } else {
      cv = [0, 1 - start, 1 - ge, 1][w.COND];
      next = cv ? w.ADDR : (car + 1) & 3;
    }
    return { w, cv, next, READY: w.READY, INIT: w.INIT, STEP: w.STEP };
  };
  /** Run a whole computation; returns {R, cycles} counted from the edge that samples Start = 1 to Ready. */
  SQ.run = (nin, variant) => {
    let s = 0, r = { N: 0, D: 0, R: 0 }, cycles = 0, start = 1;
    for (let k = 0; k < 2000; k++) {
      const ge = SQ.ge(r);
      const c = variant === 2 ? SQ.ctrl2(s, start, ge) : SQ.ctrl4(s, start, ge);
      const ns = variant === 2 ? SQ.next2(s, start, ge) : SQ.next4(s, start, ge);
      r = SQ.edge(r, c, nin);
      cycles++;
      s = ns;
      start = 0;
      if (s === 0) return { R: r.R, N: r.N, D: r.D, cycles };
    }
    return null;
  };

  /* ================================================================ canvas drawing */
  /**
   * Register box. o: {name, val, xm (unknown bits), z (floats), w (bits, default 8), flash (0..1),
   * active, col (frame color), nameSide 'top' | 'left' | 'inside', dec (show decimal, default true),
   * bin (show binary, default true), size (value font size), signed}
   */
  X.reg = function (g, x, y, w, h, o = {}) {
    const t = TH();
    const fl = o.flash > 0 ? o.flash : 0;
    const col = o.col || (o.active || fl > 0 ? t.accent : t.ink);
    g.save();
    if (fl > 0) {
      g.shadowColor = t.accent;
      g.shadowBlur = 16 * fl;
    }
    K.panel(g, x, y, w, h, {
      r: 6,
      fill: fl > 0 ? K.rgba(t.accent, (t.dark ? 0.12 : 0.06) + 0.22 * fl) : o.active ? K.rgba(t.accent, t.dark ? 0.14 : 0.07) : t.panel,
      stroke: col,
      lw: o.active || fl > 0 ? 2.2 : 1.6,
    });
    g.restore();
    const nb = o.w || 8;
    const unk = o.z || (o.xm && o.xm !== 0);
    const showDec = o.dec !== false, showBin = o.bin !== false;
    const nameIn = o.nameSide === 'inside';
    if (o.name) {
      if (o.nameSide === 'left') D.label(g, o.name, x - 6, y + h / 2, { align: 'right', size: o.nameSize || 13, bold: true, color: o.nameCol || t.ink });
      else if (nameIn) D.label(g, o.name, x + 6, y + (showBin && h >= 34 ? h * 0.36 : h / 2), { size: o.nameSize || 12, bold: true, color: o.nameCol || t.muted });
      else D.label(g, o.name, x + w / 2, y - 9, { align: 'center', size: o.nameSize || 12.5, bold: true, color: o.nameCol || t.ink });
    }
    if (o.val == null && !unk) return;
    const vs = o.size || Math.min(18, h * 0.42);
    const cx = nameIn ? x + w / 2 + 10 : x + w / 2;
    const dec = unk ? '?' : String(o.signed ? X.s8(o.val) : o.val);
    if (showBin && h >= 34) {
      if (showDec) D.label(g, dec, cx, y + h * 0.36, { align: 'center', size: vs, bold: true, mono: true, color: unk ? t.bad : o.valCol || t.ink });
      D.label(g, X.bits(o.val || 0, o.xm || 0, nb, o.z), x + w / 2, y + h * (showDec ? 0.74 : 0.5), { align: 'center', size: o.binSize || Math.min(11, w / 7.4), mono: true, color: unk ? t.bad : t.muted });
    } else {
      D.label(g, showDec ? dec : X.bits(o.val || 0, o.xm || 0, nb, o.z), cx, y + h / 2 + 0.5, { align: 'center', size: vs, bold: true, mono: true, color: unk ? t.bad : o.valCol || t.ink });
    }
  };

  /**
   * Multiplexer drawn as a trapezoid. dir: 'down' (inputs on the wide top edge, output at the bottom),
   * 'up', 'right' (inputs on the wide left edge), 'left'. o: {n inputs, sel (index lit), label, col,
   * active (draw the path from the chosen input to the output), inLabels: [..]}
   * Returns {ins: [[x, y]...], out: [x, y], side: [x, y] (select input)}.
   */
  X.mux = function (g, x, y, w, h, o = {}) {
    const t = TH();
    const n = o.n || 2;
    const dir = o.dir || 'down';
    const k = o.slope == null ? 0.22 : o.slope;
    let poly, ins = [], out, side;
    if (dir === 'down' || dir === 'up') {
      const d = w * k;
      const wideY = dir === 'down' ? y : y + h, narY = dir === 'down' ? y + h : y;
      poly = [[x, wideY], [x + w, wideY], [x + w - d, narY], [x + d, narY]];
      for (let i = 0; i < n; i++) ins.push([x + (w * (i + 0.5)) / n, wideY]);
      out = [x + w / 2, narY];
      side = [x + w - d / 2, y + h / 2];
    } else {
      const d = h * k;
      const wideX = dir === 'right' ? x : x + w, narX = dir === 'right' ? x + w : x;
      poly = [[wideX, y], [narX, y + d], [narX, y + h - d], [wideX, y + h]];
      for (let i = 0; i < n; i++) ins.push([wideX, y + (h * (i + 0.5)) / n]);
      out = [narX, y + h / 2];
      side = [x + w / 2, y + h - d / 2];
    }
    g.save();
    g.beginPath();
    poly.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fillStyle = o.fill || t.panel;
    g.fill();
    g.strokeStyle = o.col || t.ink;
    g.lineWidth = 1.6;
    g.stroke();
    if (o.sel != null && o.sel >= 0 && o.sel < n && o.active !== false) {
      g.strokeStyle = o.pathCol || t.accent;
      g.lineWidth = 2.4;
      g.beginPath();
      const p = ins[o.sel];
      const inset = dir === 'down' ? [p[0], p[1] + 3] : dir === 'up' ? [p[0], p[1] - 3] : dir === 'right' ? [p[0] + 3, p[1]] : [p[0] - 3, p[1]];
      const o2 = dir === 'down' ? [out[0], out[1] - 3] : dir === 'up' ? [out[0], out[1] + 3] : dir === 'right' ? [out[0] - 3, out[1]] : [out[0] + 3, out[1]];
      g.moveTo(inset[0], inset[1]);
      g.lineTo(o2[0], o2[1]);
      g.stroke();
    }
    g.restore();
    if (o.inLabels) {
      o.inLabels.forEach((s, i) => {
        if (s == null || s === '') return;
        const p = ins[i];
        const lit = o.sel === i;
        const fs = o.inSize || 10;
        if (dir === 'down') D.label(g, s, p[0], p[1] + fs * 0.9, { align: 'center', size: fs, bold: lit, color: lit ? t.accent : t.muted });
        else if (dir === 'up') D.label(g, s, p[0], p[1] - fs * 0.9, { align: 'center', size: fs, bold: lit, color: lit ? t.accent : t.muted });
        else if (dir === 'right') D.label(g, s, p[0] + 3, p[1], { size: fs, bold: lit, color: lit ? t.accent : t.muted });
        else D.label(g, s, p[0] - 3, p[1], { align: 'right', size: fs, bold: lit, color: lit ? t.accent : t.muted });
      });
    }
    if (o.label) {
      const c = [(poly[0][0] + poly[2][0]) / 2, (poly[0][1] + poly[2][1]) / 2];
      const ls = o.labelSize || 11;
      if (o.sel != null) {
        // a patch in the body color, so the selected path does not strike through the name
        const tw = o.label.length * ls * 0.68 + 6;
        g.save();
        g.fillStyle = o.fill || t.panel;
        g.fillRect(c[0] - tw / 2, c[1] + (o.labelDy || 0) - ls * 0.62, tw, ls * 1.24);
        g.restore();
      }
      D.label(g, o.label, c[0], c[1] + (o.labelDy || 0), { align: 'center', size: ls, bold: true, color: o.labelCol || t.ink });
    }
    return { ins, out, side, poly };
  };

  /**
   * ALU symbol (V-shaped notch on the input side), drawn pointing down: inputs A (left) and B (right)
   * on top, output at the bottom. Returns {a, b, out, left, right}.
   */
  X.aluShape = function (g, x, y, w, h, o = {}) {
    const t = TH();
    const d = w * 0.2;
    const n = w * 0.12;
    const pts = [[x, y], [x + w / 2 - n, y], [x + w / 2, y + h * 0.28], [x + w / 2 + n, y], [x + w, y], [x + w - d, y + h], [x + d, y + h]];
    g.save();
    if (o.glow) {
      g.shadowColor = t.accent;
      g.shadowBlur = 12 * o.glow;
    }
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fillStyle = o.fill || t.panel;
    g.fill();
    g.strokeStyle = o.col || t.ink;
    g.lineWidth = o.lw || 1.8;
    g.stroke();
    g.restore();
    if (o.label) D.label(g, o.label, x + w / 2, y + h * 0.64, { align: 'center', size: o.size || 13, bold: true, color: o.labelCol || t.ink });
    return { a: [x + (w / 2 - n) / 2, y], b: [x + w - (w / 2 - n) / 2, y], out: [x + w / 2, y + h], left: [x + d / 2, y + h / 2], right: [x + w - d / 2, y + h / 2] };
  };

  /** Tri-state buffer: triangle pointing dir ('up' | 'down' | 'right' | 'left') with its tip at (x, y). Returns {in, en}. */
  X.tri = function (g, x, y, s, dir, o = {}) {
    const t = TH();
    const on = !!o.on;
    const col = o.col || (on ? t.accent : t.muted);
    const L = s, W2 = s * 0.62;
    const ang = { up: -Math.PI / 2, down: Math.PI / 2, right: 0, left: Math.PI }[dir || 'up'];
    const ux = Math.cos(ang), uy = Math.sin(ang), px = -uy, py = ux;
    const base = [x - ux * L, y - uy * L];
    g.save();
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(base[0] + px * W2, base[1] + py * W2);
    g.lineTo(base[0] - px * W2, base[1] - py * W2);
    g.closePath();
    g.fillStyle = on ? K.rgba(col, t.dark ? 0.3 : 0.16) : t.panel;
    g.fill();
    g.strokeStyle = col;
    g.lineWidth = on ? 2.2 : 1.5;
    g.stroke();
    g.restore();
    const en = [base[0] + ux * L * 0.5 + px * W2 * 0.5, base[1] + uy * L * 0.5 + py * W2 * 0.5];
    return { in: base, en, mid: [base[0] + ux * L * 0.45, base[1] + uy * L * 0.45] };
  };

  /** A value traveling on a wire: rounded tag with glow. */
  X.token = function (g, x, y, text, col, o = {}) {
    const t = TH();
    const size = o.size || 11.5;
    g.save();
    g.font = '700 ' + size + 'px ' + t.mono;
    const w = g.measureText(text).width + 10;
    const h = size + 8;
    g.shadowColor = col;
    g.shadowBlur = o.glow == null ? 10 : o.glow;
    D.roundRect(g, x - w / 2, y - h / 2, w, h, h / 2);
    g.fillStyle = t.simBg;
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = col;
    g.lineWidth = 1.8;
    g.stroke();
    g.restore();
    D.label(g, text, x, y + 0.5, { align: 'center', size, bold: true, mono: true, color: col });
    return w;
  };

  /** Wire (polyline) with optional arrowhead at the end. o: {col, w, dash, arrow, alpha} */
  X.wire = function (g, pts, o = {}) {
    const t = TH();
    if (!pts || pts.length < 2) return;
    const col = o.col || t.wire;
    g.save();
    if (o.alpha != null) g.globalAlpha = o.alpha;
    if (o.glow) {
      g.shadowColor = col;
      g.shadowBlur = o.glow;
    }
    let q = pts;
    if (o.arrow) {
      const n = pts.length;
      const a = Math.atan2(pts[n - 1][1] - pts[n - 2][1], pts[n - 1][0] - pts[n - 2][0]);
      const hl = o.head || 8;
      q = pts.slice(0, n - 1).concat([[pts[n - 1][0] - Math.cos(a) * hl * 0.8, pts[n - 1][1] - Math.sin(a) * hl * 0.8]]);
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(pts[n - 1][0], pts[n - 1][1]);
      g.lineTo(pts[n - 1][0] - hl * Math.cos(a - 0.45), pts[n - 1][1] - hl * Math.sin(a - 0.45));
      g.lineTo(pts[n - 1][0] - hl * Math.cos(a + 0.45), pts[n - 1][1] - hl * Math.sin(a + 0.45));
      g.closePath();
      g.fill();
    }
    g.strokeStyle = col;
    g.lineWidth = o.w || 2;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (o.dash) g.setLineDash(o.dash);
    g.beginPath();
    q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
    g.restore();
  };
  X.arrow = (g, pts, o = {}) => X.wire(g, pts, Object.assign({ arrow: true }, o));

  /** Bus-width mark: a short slash across a wire at (x, y) with the width written beside it. */
  X.slash = function (g, x, y, n, o = {}) {
    const t = TH();
    const vert = o.vert !== false;
    g.save();
    g.strokeStyle = o.col || t.muted;
    g.lineWidth = 1.4;
    g.beginPath();
    if (vert) {
      g.moveTo(x - 5, y + 4);
      g.lineTo(x + 5, y - 4);
    } else {
      g.moveTo(x - 4, y + 5);
      g.lineTo(x + 4, y - 5);
    }
    g.stroke();
    g.restore();
    if (n != null) {
      if (vert) D.label(g, String(n), x + 7, y + 1, { size: o.size || 9.5, color: o.col || t.muted });
      else D.label(g, String(n), x + 1, y - 10, { align: 'center', size: o.size || 9.5, color: o.col || t.muted });
    }
  };

  /** A small signal lamp + name: name = value, value lit when 1. */
  X.sig = function (g, x, y, name, v, o = {}) {
    const t = TH();
    const col = v ? o.col || t.high : t.muted;
    g.save();
    g.beginPath();
    g.arc(x, y, o.r || 5, 0, Math.PI * 2);
    g.fillStyle = v ? col : t.panel;
    g.fill();
    g.strokeStyle = v ? col : t.line;
    g.lineWidth = 1.4;
    g.stroke();
    g.restore();
    return D.label(g, name + (o.noVal ? '' : ' = ' + (v == null ? '–' : v)), x + (o.r || 5) + 5, y + 0.5, { size: o.size || 11.5, bold: !!v, mono: !!o.mono, color: v ? o.textCol || t.ink : t.muted });
  };

  /**
   * Control word drawn as bit cells grouped by field, names above. fields: [[name, bits, value, lit]].
   * Returns the total width.
   */
  X.cwStrip = function (g, x, y, fields, o = {}) {
    const t = TH();
    const cw = o.cell || 15, ch = o.h || 20, gap = o.gap || 6;
    let cx = x;
    fields.forEach(([name, n, v, lit]) => {
      const w = n * cw;
      K.panel(g, cx, y, w, ch, { r: 4, fill: lit ? K.rgba(t.accent, t.dark ? 0.2 : 0.1) : t.bg, stroke: lit ? t.accent : t.line, lw: lit ? 1.6 : 1 });
      const b = X.bin(v, n);
      for (let i = 0; i < n; i++) {
        D.label(g, b[i], cx + cw * (i + 0.5), y + ch / 2 + 0.5, { align: 'center', size: o.size || 12, bold: true, mono: true, color: b[i] === '1' ? t.high : t.muted });
        if (i) {
          g.save();
          g.strokeStyle = t.line;
          g.lineWidth = 0.8;
          g.beginPath();
          g.moveTo(cx + cw * i + 0.5, y + 4);
          g.lineTo(cx + cw * i + 0.5, y + ch - 4);
          g.stroke();
          g.restore();
        }
      }
      D.label(g, name, cx + w / 2, y - 8, { align: 'center', size: o.nameSize || 10, bold: true, color: lit ? t.accent : t.muted });
      cx += w + gap;
    });
    return cx - gap - x;
  };
  X.cwStripWidth = (fields, o = {}) => fields.reduce((s, f) => s + f[1] * (o.cell || 15), 0) + (fields.length - 1) * (o.gap || 6);

  /** Fit text: shrink the font until the text is at most maxW wide. Returns the size. */
  X.fitSize = function (g, text, maxW, size, o = {}) {
    const t = TH();
    let s = size;
    for (; s > (o.min || 8); s -= 0.5) {
      g.font = (o.bold ? '600 ' : '') + s + 'px ' + (o.mono ? t.mono : t.font);
      if (g.measureText(text).width <= maxW) break;
    }
    return s;
  };

  /* ================================================================ lesson figures (X.fig)
   * X.fig: every builder of EL.regKit.fig (and so of EL.blocksFigs and EL.dlogic.svg: text, signal names, gates,
   * bit cells, blocks with pins, flip-flops, multiplexers, timing diagrams, state circles) plus what the three
   * lessons of this folder share, so that their figures look like those of the register and counter lessons.
   *   FG.wire / FG.arrow (a wire through points, with an arrow head), FG.hop (a wire that hops over another),
   *   FG.reg (register box with name and contents), FG.muxV (multiplexer with its inputs on top or below),
   *   FG.alu (the ALU shape), FG.tri (tri-state buffer), FG.ctl (name of a signal), FG.timing (timing diagram with
   *   upright row names), FG.word (a control
   *   word or microinstruction as bit cells grouped by field), FG.asmState, FG.asmDecision, FG.asmCond (ASM chart).
   * Colors by meaning: data in the wire color, control signals in the accent color, status signals in orange.
   * Colors are CSS variables only: the figures follow the light, dark and sepia themes. */
  const BF = EL.regKit.fig;
  const S = BF.S;
  const C = BF.C;
  const FG = (X.fig = Object.assign({}, BF));
  const r1 = (v) => Math.round(v * 10) / 10;

  /** A wire through the points pts. o: {color, width, dash, opacity, arrow (head at the last point), head (8)} */
  FG.wire = (pts, o = {}) => {
    const col = o.color || C.wire;
    const st = { color: col, width: o.width || 2, dash: o.dash, opacity: o.opacity };
    if (!o.arrow) return S.wire(pts, st);
    const n = pts.length;
    const a = Math.atan2(pts[n - 1][1] - pts[n - 2][1], pts[n - 1][0] - pts[n - 2][0]);
    const hd = o.head || 8;
    const end = [pts[n - 1][0] - Math.cos(a) * hd * 0.7, pts[n - 1][1] - Math.sin(a) * hd * 0.7];
    return S.wire(pts.slice(0, n - 1).concat([end]), st) + S.head(pts[n - 1][0], pts[n - 1][1], a, { color: col, head: hd });
  };
  FG.arrow = (pts, o = {}) => FG.wire(pts, Object.assign({ arrow: true }, o));
  /** A horizontal wire from (x1, y) to (x2, y) that hops over a vertical wire at xc. o: {color, width, arrow} */
  FG.hop = (x1, x2, y, xc, o = {}) => {
    const col = o.color || C.wire;
    const d = x2 > x1 ? 1 : -1;
    const hd = o.head || 8;
    const xe = o.arrow ? x2 - d * hd * 0.7 : x2;
    let s = S.path('M' + r1(x1) + ',' + r1(y) + ' H' + r1(xc - d * 6) + ' A6,6 0 0 ' + (d > 0 ? 1 : 0) + ' ' + r1(xc + d * 6) + ',' + r1(y) + ' H' + r1(xe), { color: col, width: o.width || 2 });
    if (o.arrow) s += S.head(x2, y, d > 0 ? 0 : Math.PI, { color: col, head: hd });
    return s;
  };

  /**
   * A register: a box with its name and, optionally, its contents. (x, y) = top-left corner.
   * o: {val (contents, monospace, under the name), valColor, sub (muted text under the name), color (outline), tint
   *     (soft fill), size (name, 14), clk (clock triangle on the bottom edge at this fraction of the width; true = 0.22),
   *     pins: [{at (fraction of the width along the bottom edge), n (name inside, above the edge), color}]}
   * Returns {svg, l, r, t, b (middles of the sides), clk: [x, y] (tip of the triangle on the bottom edge), bot(f)}.
   */
  FG.reg = (x, y, w, h, name, o = {}) => {
    const col = o.color || C.ink;
    let s = BF.box(x, y, w, h, { rx: 5, color: col, width: o.width });
    if (o.tint) s += BF.area(x + 1, y + 1, w - 2, h - 2, o.tint, o.tintOpacity || 0.12, 4);
    const two = o.val != null || o.sub;
    const ns = o.size || 14;
    const cy = y + h / 2 + (o.dy || 0);
    if (name) s += S.text(x + w / 2, cy + (two ? -3 : ns * 0.36), name, { size: ns, weight: 700, anchor: 'middle', color: o.nameColor || col });
    if (o.val != null) s += S.text(x + w / 2, cy + 14, String(o.val), { size: o.valSize || 13.5, weight: 700, mono: true, anchor: 'middle', color: o.valColor || C.acc, raw: true });
    else if (o.sub) s += S.text(x + w / 2, cy + 14, o.sub, { size: 12, weight: 600, anchor: 'middle', color: o.subColor || C.muted });
    const fx = o.clk === true ? 0.22 : o.clk;
    if (o.clk) s += S.path('M' + r1(x + w * fx - 7) + ',' + r1(y + h) + ' l7,-10 l7,10', { color: col, width: 1.7 });
    (o.pins || []).forEach((p) => (s += S.text(x + w * p.at, y + h - 6, p.n, { size: 12, weight: 700, anchor: 'middle', color: p.color || C.muted })));
    return { svg: s, x, y, w, h, l: [x, y + h / 2], r: [x + w, y + h / 2], t: [x + w / 2, y], b: [x + w / 2, y + h], clk: [x + w * (fx || 0.22), y + h], bot: (f) => [r1(x + w * f), y + h], top: (f) => [r1(x + w * f), y] };
  };

  /**
   * A multiplexer drawn across a vertical data flow: its n inputs on the wide top edge and the output at the bottom
   * (o.up: inputs on the wide bottom edge, output on top). (x, y) = top-left corner of the bounding box.
   * o: {n (2), labels (inside, at the inputs; false = none), title (inside, beside the labels), color, sel (index of
   *     the chosen input: its path through the symbol is drawn in o.selColor or the accent color)}
   * Returns {svg, ins: [[x, y]…], out, left, right (middles of the slanted sides, for the select input)}.
   */
  FG.muxV = (x, y, w, h, o = {}) => {
    const n = o.n || 2;
    const d = Math.min(w * 0.16, h * 0.7);
    const yw = o.up ? y + h : y;
    const yn = o.up ? y : y + h;
    const col = o.color || C.ink;
    let s = '<polygon points="' + [[x, yw], [x + w, yw], [x + w - d, yn], [x + d, yn]].map((p) => r1(p[0]) + ',' + r1(p[1])).join(' ') + '" style="fill:' + C.panel + ';stroke:' + col + ';stroke-width:2.2;stroke-linejoin:round"/>';
    const ins = [];
    for (let i = 0; i < n; i++) ins.push([r1(x + d * 0.6 + ((w - d * 1.2) * (i + 0.5)) / n), yw]);
    const out = [x + w / 2, yn];
    if (o.sel != null) s += S.line(ins[o.sel][0], yw + (o.up ? -2 : 2), out[0], yn + (o.up ? 2 : -2), { color: o.selColor || C.acc, width: 2.6 });
    if (o.labels !== false) {
      ins.forEach((p, i) => {
        const t = o.labels ? o.labels[i] : String(i);
        if (t == null || t === '') return;
        const lit = o.sel === i;
        s += S.text(p[0] + (o.sel != null ? (i < n / 2 ? -9 : 9) : 0), o.up ? yw - 6 : yw + 14, t, { size: 12, weight: lit ? 700 : 600, anchor: 'middle', color: lit ? o.selColor || C.acc : C.muted, raw: true });
      });
    }
    if (o.title) s += S.text(x + w / 2, o.up ? y + 15 : y + h - 6, o.title, { size: 12.5, weight: 700, anchor: 'middle', color: col });
    return { svg: s, ins, out, left: [r1(x + d / 2), y + h / 2], right: [r1(x + w - d / 2), y + h / 2], x, y, w, h };
  };

  /**
   * The ALU shape (a trapezoid with a notch between its two inputs), data flowing down. (x, y) = top-left corner.
   * o: {label ('ALU'), size, color, tint}. Returns {svg, a, b (the two inputs on top), out, left, right}.
   */
  FG.alu = (x, y, w, h, o = {}) => {
    const d = w * 0.18;
    const n = w * 0.1;
    const col = o.color || C.ink;
    const pts = [[x, y], [x + w / 2 - n, y], [x + w / 2, y + h * 0.3], [x + w / 2 + n, y], [x + w, y], [x + w - d, y + h], [x + d, y + h]];
    let s = '<polygon points="' + pts.map((p) => r1(p[0]) + ',' + r1(p[1])).join(' ') + '" style="fill:' + C.panel + ';stroke:' + col + ';stroke-width:2.2;stroke-linejoin:round"/>';
    if (o.tint) s += '<polygon points="' + pts.map((p) => r1(p[0]) + ',' + r1(p[1])).join(' ') + '" style="fill:' + o.tint + ';fill-opacity:0.12"/>';
    if (o.label !== false) s += S.text(x + w / 2, y + h * 0.72, o.label || 'ALU', { size: o.size || 14.5, weight: 700, anchor: 'middle', color: o.labelColor || col });
    return { svg: s, a: [r1(x + (w / 2 - n) / 2), y], b: [r1(x + w - (w / 2 - n) / 2), y], out: [x + w / 2, y + h], left: [r1(x + d / 2), y + h / 2], right: [r1(x + w - d / 2), y + h / 2] };
  };

  /**
   * A tri-state buffer: a triangle with its tip at (x, y), pointing dir ('down', 'up', 'right', 'left').
   * o: {s (length, 20), color, on (true: soft fill of the color; false: dashed outline, the driver is off)}
   * Returns {svg, base: [x, y] (middle of the input side), en: [x, y] (on the slanted side, for the enable)}.
   */
  FG.tri = (x, y, dir, o = {}) => {
    const sz = o.s || 20;
    const ang = { up: -Math.PI / 2, down: Math.PI / 2, right: 0, left: Math.PI }[dir || 'down'];
    const ux = Math.cos(ang), uy = Math.sin(ang), px = -uy, py = ux;
    const W2 = sz * 0.6;
    const base = [r1(x - ux * sz), r1(y - uy * sz)];
    const p1 = [r1(base[0] + px * W2), r1(base[1] + py * W2)], p2 = [r1(base[0] - px * W2), r1(base[1] - py * W2)];
    const col = o.color || C.ink;
    const svg = '<polygon points="' + r1(x) + ',' + r1(y) + ' ' + p1.join(',') + ' ' + p2.join(',') + '" style="fill:' + (o.on ? col : C.panel) + ';fill-opacity:' + (o.on ? 0.18 : 1) + ';stroke:' + col + ';stroke-width:2;stroke-linejoin:round' + (o.on === false ? ';stroke-dasharray:4 3' : '') + '"/>';
    return { svg, base, en: [r1(base[0] + ux * sz * 0.5 - px * W2 * 0.5), r1(base[1] + uy * sz * 0.5 - py * W2 * 0.5)], en2: [r1(base[0] + ux * sz * 0.5 + px * W2 * 0.5), r1(base[1] + uy * sz * 0.5 + py * W2 * 0.5)] };
  };

  /**
   * The name of a signal. Single letters with subscripts (S_1S_0, K_1, Q_i, c_{i+1}) are set like the formulas of the
   * text; words and register names (LD, CLK, OE_2, FN, R1, N) upright and bold. o: {anchor, size (14), color (accent: a control signal)}
   */
  FG.ctl = (x, y, name, o = {}) => {
    const size = o.size || 14;
    const col = o.color || C.acc;
    if (/_/.test(name) && /^([A-Za-z](_(\{[^}]*\}|\w))?)+$/.test(name) && !/[A-Za-z]{2}/.test(name.replace(/_(\{[^}]*\}|\w)/g, '_'))) return S.fx(x, y, name, { size: size + 1, anchor: o.anchor, color: col });
    return S.text(x, y, name, { size: size - 0.5, weight: 700, anchor: o.anchor, color: col });
  };
  /**
   * F.timing with upright row names: a row may give `label` (S.text syntax: R1, bus, LD_0) in place of `name`
   * (which is set like a formula). Everything else as F.timing.
   */
  FG.timing = (x, y, rows, o = {}) => {
    const t = BF.timing(x, y, rows.map((r) => (r.label ? Object.assign({}, r, { name: '' }) : r)), o);
    rows.forEach((r, i) => {
      if (r.label) t.svg += FG.ctl(x - 12, t.mid(i) + 4.8, r.label, { size: o.nameSize || 14, anchor: 'end', color: r.nameColor || (r.bus ? C.ink : r.color || C.dig) });
    });
    return t;
  };

  /**
   * A control word (or a microinstruction) as bit cells grouped by field. (x, y) = top-left corner of the cells.
   * fields: [{name (above), bits ('0111'), color (tint of the field), sub (text below), subColor}]
   * o: {w (cell width, 22), h (28), gap (between fields, 8), size (15), nameSize (12.5), subSize (12)}
   * Returns {svg, f: [{x0, x1, mid}…] (one per field), x0, x1, y, h}.
   */
  FG.word = (x, y, fields, o = {}) => {
    const cw = o.w || 22;
    const h = o.h || 28;
    const gap = o.gap == null ? 8 : o.gap;
    let xx = x;
    let s = '';
    const f = [];
    fields.forEach((fd) => {
      const bits = String(fd.bits).split('');
      s += BF.cells(xx, y, bits, { w: cw, h, size: o.size || 15, tint: fd.color ? () => fd.color : undefined, color: fd.color ? undefined : (i, v) => (v === '1' ? C.ink : C.muted) }).svg;
      const mid = xx + (bits.length * cw) / 2;
      if (fd.name) s += FG.ctl(mid, y - 9, fd.name, { size: o.nameSize || 13, anchor: 'middle', color: fd.color || C.muted });
      if (fd.sub) s += S.text(mid, y + h + 16, fd.sub, { size: o.subSize || 12, weight: 600, anchor: 'middle', color: fd.subColor || fd.color || C.muted });
      f.push({ x0: xx, x1: xx + bits.length * cw, mid });
      xx += bits.length * cw + gap;
    });
    return { svg: s, f, x0: x, x1: xx - gap, y, h };
  };

  /* ---- ASM chart boxes (cx = center line of the chart) */
  /**
   * State box with its top edge at `top`: the name is written above its left corner and the state code above its
   * right corner; lines: the register transfers or outputs inside. o: {code, mono (lines in monospace), color, tint}
   */
  FG.asmState = (cx, top, w, h, name, lines, o = {}) => {
    const x = cx - w / 2;
    const col = o.color || C.ink;
    let s = BF.box(x, top, w, h, { rx: 2, color: col });
    if (o.tint) s += BF.area(x + 1, top + 1, w - 2, h - 2, o.tint, 0.12, 1);
    s += S.text(x, top - 7, name, { size: 13.5, weight: 700, color: o.nameColor || C.acc });
    if (o.code != null) s += S.text(x + w, top - 7, o.code, { size: 12.5, weight: 600, mono: true, anchor: 'end', color: C.muted, raw: true });
    (lines || []).forEach((l, i, all) => (s += S.text(cx, top + h / 2 + 4.6 + (i - (all.length - 1) / 2) * 17, l, { size: 12.5, weight: 600, mono: !!o.mono, anchor: 'middle', raw: true })));
    return { svg: s, top: [cx, top], bot: [cx, top + h], l: [x, top + h / 2], r: [x + w, top + h / 2] };
  };
  /** Decision box (a diamond) centered on (cx, cy). */
  FG.asmDecision = (cx, cy, w, h, cond, o = {}) => {
    const col = o.color || C.ink;
    const s = '<polygon points="' + [[cx, cy - h / 2], [cx + w / 2, cy], [cx, cy + h / 2], [cx - w / 2, cy]].map((p) => r1(p[0]) + ',' + r1(p[1])).join(' ') + '" style="fill:' + C.panel + ';stroke:' + col + ';stroke-width:2;stroke-linejoin:round"/>' +
      S.text(cx, cy + 4.6, cond, { size: 13, weight: 700, anchor: 'middle', color: o.textColor || C.ana, raw: true });
    return { svg: s, top: [cx, cy - h / 2], bot: [cx, cy + h / 2], l: [cx - w / 2, cy], r: [cx + w / 2, cy] };
  };
  /** Conditional output box (rounded ends) centered on (cx, cy). o: {mono, color} */
  FG.asmCond = (cx, cy, w, h, lines, o = {}) => {
    let s = BF.box(cx - w / 2, cy - h / 2, w, h, { rx: h / 2, color: o.color || C.ink });
    (lines || []).forEach((l, i, all) => (s += S.text(cx, cy + 4.6 + (i - (all.length - 1) / 2) * 17, l, { size: 12.5, weight: 600, mono: !!o.mono, anchor: 'middle', raw: true })));
    return { svg: s, top: [cx, cy - h / 2], bot: [cx, cy + h / 2] };
  };
})();
