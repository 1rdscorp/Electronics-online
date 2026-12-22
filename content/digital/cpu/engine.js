/* EL.cpu — the EO-8 teaching processor: instruction set, two-pass assembler, disassembler and a
 * cycle-accurate multi-cycle machine model. No UI here: the cpu-sim tool, the lesson sims, labs and
 * practice generators all use this file.
 *
 * EO-8 in one paragraph: 8-bit data, 8-bit addresses, one 256-byte memory for program and data
 * (von Neumann). Four general registers R0–R3, PC, IR, MDR (holds the operand byte), SP (stack
 * pointer, starts at F0 and grows down), flags N Z C V and an interrupt-enable flag IE. Instructions
 * are one byte (opcode) or two (opcode + operand byte). Memory-mapped I/O: F0 = switches (read),
 * F1 = LEDs, F2 = two-digit display. FF holds the interrupt vector.
 *
 * Opcode byte (an expanding opcode: the shorter the prefix, the more bits are left for registers):
 *   1ooo ddss   register ALU   MOV ADD ADC SUB CMP AND OR XOR   Rd, Rs           1 byte
 *   011o oodd   immediate ALU  LD  ADD ADC SUB CMP AND OR XOR   Rd, #n           2 bytes
 *   010u uudd   one register   INC DEC NOT SHL SHR ASR ROL ROR  Rd               1 byte
 *   0011 ssaa   ST Rs, [Ra]    register-indirect store                           1 byte
 *   0010 ddaa   LD Rd, [Ra]    register-indirect load                            1 byte
 *   0001 00dd   LD Rd, a       direct      0001 01ss  ST Rs, a                   2 bytes
 *   0001 10ss   PUSH Rs                    0001 11dd  POP Rd                     1 byte
 *   0000 1ffc   Bcc r          relative branch on flag ff (Z C N V), c = 1: if clear   2 bytes
 *   0000 0xxx   HLT NOP RET RETI EI DI JMP a CALL a
 */
(function () {
  'use strict';
  const EL = window.EL;
  const C = (EL.cpu = {});

  C.NAME = 'EO-8';
  C.SP0 = 0xf0;
  C.IO = { SW: 0xf0, LEDS: 0xf1, DISP: 0xf2 };
  C.VECTOR = 0xff;
  C.SYMBOLS = { SW: 0xf0, LEDS: 0xf1, DISP: 0xf2, VEC: 0xff };
  const ALU = ['MOV', 'ADD', 'ADC', 'SUB', 'CMP', 'AND', 'OR', 'XOR'];
  const UNARY = ['INC', 'DEC', 'NOT', 'SHL', 'SHR', 'ASR', 'ROL', 'ROR'];
  const BR = ['BEQ', 'BNE', 'BCS', 'BCC', 'BMI', 'BPL', 'BVS', 'BVC'];
  const CTRL = ['HLT', 'NOP', 'RET', 'RETI', 'EI', 'DI', 'JMP', 'CALL'];
  const ONE = ['LD', 'ST', 'PUSH', 'POP'];
  const ALIAS = { BZ: 'BEQ', BNZ: 'BNE', BLO: 'BCS', BHS: 'BCC' };
  const FLAGNAME = ['Z', 'C', 'N', 'V'];
  C.ALU_OPS = ALU;
  C.UNARY_OPS = UNARY;
  C.BRANCHES = BR;
  C.MNEMONICS = Array.from(new Set(['LD', 'ST', 'MOV', 'PUSH', 'POP'].concat(ALU, UNARY, BR, CTRL))).sort();
  const hex2 = (v) => ((v & 0xff) | 0x100).toString(16).slice(1).toUpperCase();
  C.hex2 = hex2;
  const bin8 = (v) => ((v & 0xff) | 0x100).toString(2).slice(1);
  C.bin8 = bin8;
  const RN = (r) => 'R' + r;

  /* =================================================================== decoding */
  /**
   * Decode an opcode byte (and the operand byte, if given) into fields.
   * Returns {op, kind, mn, size, d, s, a, alu, un, flag, ifClear, text(operand)}.
   */
  C.decode = function (op, operand) {
    op &= 0xff;
    const x = (op >> 2) & 3, y = op & 3;
    let o;
    if (op & 0x80) o = { kind: 'alu_reg', alu: (op >> 4) & 7, d: x, s: y, size: 1 };
    else if ((op & 0xe0) === 0x60) o = { kind: 'alu_imm', alu: (op >> 2) & 7, d: y, size: 2 };
    else if ((op & 0xe0) === 0x40) o = { kind: 'unary', un: (op >> 2) & 7, d: y, size: 1 };
    else if ((op & 0xf0) === 0x30) o = { kind: 'st_ind', s: x, a: y, size: 1 };
    else if ((op & 0xf0) === 0x20) o = { kind: 'ld_ind', d: x, a: y, size: 1 };
    else if ((op & 0xf0) === 0x10) {
      const k = (op >> 2) & 3;
      o = [{ kind: 'ld_dir', d: y, size: 2 }, { kind: 'st_dir', s: y, size: 2 }, { kind: 'push', s: y, size: 1 }, { kind: 'pop', d: y, size: 1 }][k];
    } else if (op & 0x08) o = { kind: 'branch', flag: (op >> 1) & 3, ifClear: op & 1, size: 2 };
    else o = { kind: ['hlt', 'nop', 'ret', 'reti', 'ei', 'di', 'jmp', 'call'][op], size: op >= 6 ? 2 : 1 };
    o.op = op;
    o.mn = mnemonicOf(o);
    o.operand = operand == null ? null : operand & 0xff;
    return o;
  };
  function mnemonicOf(o) {
    switch (o.kind) {
      case 'alu_reg': return ALU[o.alu];
      case 'alu_imm': return o.alu === 0 ? 'LD' : ALU[o.alu];
      case 'unary': return UNARY[o.un];
      case 'st_ind': case 'st_dir': return 'ST';
      case 'ld_ind': case 'ld_dir': return 'LD';
      case 'push': return 'PUSH';
      case 'pop': return 'POP';
      case 'branch': return BR[o.flag * 2 + o.ifClear];
      default: return o.kind.toUpperCase();
    }
  }
  /** Operand text of a decoded instruction at address addr (branch targets are shown as addresses). */
  C.operandText = function (o, addr) {
    const n = o.operand == null ? '??' : hex2(o.operand);
    switch (o.kind) {
      case 'alu_reg': return RN(o.d) + ', ' + RN(o.s);
      case 'alu_imm': return RN(o.d) + ', #' + (o.operand == null ? '??' : '0x' + n);
      case 'unary': case 'pop': return RN(o.d);
      case 'push': return RN(o.s);
      case 'st_ind': return RN(o.s) + ', [' + RN(o.a) + ']';
      case 'ld_ind': return RN(o.d) + ', [' + RN(o.a) + ']';
      case 'ld_dir': return RN(o.d) + ', 0x' + n;
      case 'st_dir': return RN(o.s) + ', 0x' + n;
      case 'jmp': case 'call': return '0x' + n;
      case 'branch': return o.operand == null ? '??' : '0x' + hex2((addr + 2 + o.operand) & 0xff);
      default: return '';
    }
  };
  /** Disassemble one instruction at addr of mem (array of bytes). Returns {addr, size, bytes, mn, ops, text}. */
  C.disasm = function (mem, addr) {
    addr &= 0xff;
    const o = C.decode(mem[addr], mem[(addr + 1) & 0xff]);
    const ops = C.operandText(o, addr);
    const bytes = o.size === 2 ? [mem[addr], mem[(addr + 1) & 0xff]] : [mem[addr]];
    return { addr, size: o.size, bytes, mn: o.mn, ops, text: o.mn + (ops ? ' ' + ops : ''), d: o };
  };
  /** Linear disassembly of a memory range (from, to inclusive). */
  C.disasmRange = function (mem, from, to) {
    const out = [];
    let a = from;
    while (a <= to && a < 256) {
      const d = C.disasm(mem, a);
      out.push(d);
      a += d.size;
    }
    return out;
  };

  /* =================================================================== the ISA table (for docs, lessons, practice) */
  /** Number of clock cycles of an instruction (branches: taken / not taken). */
  C.cycles = function (o) {
    switch (o.kind) {
      case 'hlt': case 'nop': return 2;
      case 'push': case 'call': case 'reti': return 4;
      case 'branch': return { taken: 3, notTaken: 2 };
      default: return 3;
    }
  };
  /** One row per instruction form: {form, encoding, bytes, cycles, rtl, flags, group, mode}. */
  C.TABLE = [
    { group: 'Data transfer', form: 'LD Rd, #n', enc: '011 000 dd · n', bytes: 2, cycles: 3, mode: 'immediate', rtl: 'Rd ← n', flags: '—' },
    { group: 'Data transfer', form: 'LD Rd, a', enc: '0001 00 dd · a', bytes: 2, cycles: 3, mode: 'direct', rtl: 'Rd ← M[a]', flags: '—' },
    { group: 'Data transfer', form: 'LD Rd, [Ra]', enc: '0010 dd aa', bytes: 1, cycles: 3, mode: 'register-indirect', rtl: 'Rd ← M[Ra]', flags: '—' },
    { group: 'Data transfer', form: 'ST Rs, a', enc: '0001 01 ss · a', bytes: 2, cycles: 3, mode: 'direct', rtl: 'M[a] ← Rs', flags: '—' },
    { group: 'Data transfer', form: 'ST Rs, [Ra]', enc: '0011 ss aa', bytes: 1, cycles: 3, mode: 'register-indirect', rtl: 'M[Ra] ← Rs', flags: '—' },
    { group: 'Data transfer', form: 'MOV Rd, Rs', enc: '1000 dd ss', bytes: 1, cycles: 3, mode: 'register', rtl: 'Rd ← Rs', flags: '—' },
    { group: 'Data transfer', form: 'PUSH Rs', enc: '0001 10 ss', bytes: 1, cycles: 4, mode: 'register (stack)', rtl: 'SP ← SP − 1; M[SP] ← Rs', flags: '—' },
    { group: 'Data transfer', form: 'POP Rd', enc: '0001 11 dd', bytes: 1, cycles: 3, mode: 'register (stack)', rtl: 'Rd ← M[SP], SP ← SP + 1', flags: '—' },
    { group: 'Arithmetic and logic', form: 'op Rd, Rs', enc: '1 ooo dd ss', bytes: 1, cycles: 3, mode: 'register', rtl: 'Rd ← Rd op Rs', flags: 'see ops' },
    { group: 'Arithmetic and logic', form: 'op Rd, #n', enc: '011 ooo dd · n', bytes: 2, cycles: 3, mode: 'immediate', rtl: 'Rd ← Rd op n', flags: 'see ops' },
    { group: 'Arithmetic and logic', form: 'unary Rd', enc: '010 uuu dd', bytes: 1, cycles: 3, mode: 'register', rtl: 'Rd ← f(Rd)', flags: 'see ops' },
    { group: 'Program control', form: 'JMP a', enc: '0000 0110 · a', bytes: 2, cycles: 3, mode: 'direct', rtl: 'PC ← a', flags: '—' },
    { group: 'Program control', form: 'Bcc label', enc: '0000 1ffc · r', bytes: 2, cycles: '3 / 2', mode: 'relative', rtl: 'if cc: PC ← PC + r', flags: '—' },
    { group: 'Program control', form: 'CALL a', enc: '0000 0111 · a', bytes: 2, cycles: 4, mode: 'direct', rtl: 'SP ← SP − 1; M[SP] ← PC, PC ← a', flags: '—' },
    { group: 'Program control', form: 'RET', enc: '0000 0010', bytes: 1, cycles: 3, mode: 'implied', rtl: 'PC ← M[SP], SP ← SP + 1', flags: '—' },
    { group: 'Program control', form: 'RETI', enc: '0000 0011', bytes: 1, cycles: 4, mode: 'implied', rtl: 'F ← M[SP], SP ← SP + 1; PC ← M[SP], SP ← SP + 1', flags: 'restored' },
    { group: 'Program control', form: 'EI / DI', enc: '0000 0100 / 0101', bytes: 1, cycles: 3, mode: 'implied', rtl: 'IE ← 1 / IE ← 0', flags: '—' },
    { group: 'Program control', form: 'NOP', enc: '0000 0001', bytes: 1, cycles: 2, mode: 'implied', rtl: '(nothing)', flags: '—' },
    { group: 'Program control', form: 'HLT', enc: '0000 0000', bytes: 1, cycles: 2, mode: 'implied', rtl: 'stop', flags: '—' },
  ];
  /** Flag behavior of the ALU operations (C = borrow after SUB/CMP). */
  C.FLAGS_TABLE = [
    ['ADD, ADC', 'N Z C V', 'C = carry out of bit 7; V = signed overflow'],
    ['SUB, CMP', 'N Z C V', 'C = borrow (1 when Rd < operand, unsigned); V = signed overflow'],
    ['AND, OR, XOR, NOT', 'N Z', 'C and V cleared'],
    ['INC, DEC', 'N Z V', 'C unchanged'],
    ['SHL, SHR, ASR, ROL, ROR', 'N Z C', 'C = the bit shifted out; V cleared'],
    ['MOV, LD, ST, PUSH, POP', '—', 'data transfers never change the flags'],
  ];

  /* =================================================================== ALU */
  /**
   * The ALU. fn: 'PASS' (B), 'ADD', 'ADC', 'SUB', 'CMP', 'AND', 'OR', 'XOR', 'INC', 'DEC', 'NOT',
   * 'SHL', 'SHR', 'ASR', 'ROL', 'ROR'. Returns {r, N, Z, C, V, upd: which flags change}.
   */
  C.alu = function (fn, a, b, cin) {
    a &= 0xff;
    b &= 0xff;
    let r = 0, Cf = null, V = null;
    switch (fn) {
      case 'PASS': case 'MOV': case 'LD': return { r: b, upd: '' };
      case 'ADDR': r = (a + b) & 0xff; return { r, upd: '' };
      case 'ADD': case 'ADC': {
        const t = a + b + (fn === 'ADC' ? cin & 1 : 0);
        r = t & 0xff;
        Cf = t > 0xff ? 1 : 0;
        V = (a ^ r) & (b ^ r) & 0x80 ? 1 : 0;
        break;
      }
      case 'SUB': case 'CMP':
        r = (a - b) & 0xff;
        Cf = a < b ? 1 : 0;
        V = (a ^ b) & (a ^ r) & 0x80 ? 1 : 0;
        break;
      case 'AND': r = a & b; Cf = 0; V = 0; break;
      case 'OR': r = a | b; Cf = 0; V = 0; break;
      case 'XOR': r = a ^ b; Cf = 0; V = 0; break;
      case 'NOT': r = ~a & 0xff; Cf = 0; V = 0; break;
      case 'INC': r = (a + 1) & 0xff; V = a === 0x7f ? 1 : 0; break;
      case 'DEC': r = (a - 1) & 0xff; V = a === 0x80 ? 1 : 0; break;
      case 'SHL': Cf = a >> 7; r = (a << 1) & 0xff; V = 0; break;
      case 'SHR': Cf = a & 1; r = a >> 1; V = 0; break;
      case 'ASR': Cf = a & 1; r = (a >> 1) | (a & 0x80); V = 0; break;
      case 'ROL': Cf = a >> 7; r = ((a << 1) | (a >> 7)) & 0xff; V = 0; break;
      case 'ROR': Cf = a & 1; r = (a >> 1) | ((a & 1) << 7); V = 0; break;
      default: return { r: b, upd: '' };
    }
    const out = { r, N: r >> 7, Z: r === 0 ? 1 : 0, upd: 'NZ' };
    if (Cf != null) { out.C = Cf; out.upd += 'C'; }
    if (V != null) { out.V = V; out.upd += 'V'; }
    return out;
  };
  const SYM = { ADD: '+', ADC: '+', SUB: '−', CMP: '−', AND: '∧', OR: '∨', XOR: '⊕' };
  C.ALU_SYMBOL = SYM;

  /* =================================================================== assembler */
  const REG = /^R([0-3])$/i;
  const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
  /** Parse a number literal: 12, -3, 0x1F, $1F, 1Fh, %1010, 0b1010, 'A'. Returns null if not a number. */
  function parseLit(t) {
    let m;
    if ((m = /^0x([0-9a-f]+)$/i.exec(t)) || (m = /^\$([0-9a-f]+)$/i.exec(t)) || (m = /^([0-9][0-9a-f]*)h$/i.exec(t))) return parseInt(m[1], 16);
    if ((m = /^%([01]+)$/.exec(t)) || (m = /^0b([01]+)$/i.exec(t))) return parseInt(m[1], 2);
    if (/^[0-9]+$/.test(t)) return parseInt(t, 10);
    if ((m = /^'(.)'$/.exec(t))) return m[1].charCodeAt(0);
    return null;
  }
  C.parseNumber = parseLit;

  /** Evaluate a simple expression: terms joined by + and −. symbols(name) → value | undefined. */
  function evalExpr(src, symbols) {
    const s = String(src).trim();
    if (!s) return { err: 'a value is missing' };
    // split into signed terms at + and − (a quoted character such as '+' or ' ' stays whole)
    const parts = [];
    const bad = { err: '“' + s + '” is not a value I understand' };
    let cur = '', sign = 1, q = false, signed = false;
    for (const ch of s) {
      if (q) {
        cur += ch;
        if (ch === "'" && cur.trim().length >= 3) q = false;
      } else if (ch === "'") {
        q = true;
        cur += ch;
      } else if (ch === '+' || ch === '-') {
        if (cur.trim()) {
          parts.push({ sign, p: cur.trim() });
          cur = '';
        } else if (parts.length || signed) return bad; // two signs in a row
        sign = ch === '-' ? -1 : 1;
        signed = true;
      } else cur += ch;
    }
    if (!cur.trim()) return bad;
    parts.push({ sign, p: cur.trim() });
    let v = 0;
    const unknown = [];
    for (const { sign: sg, p } of parts) {
      let n = parseLit(p);
      if (n == null) {
        if (/\s/.test(p) && !/^'/.test(p)) return { err: '“' + p + '” is not one value (is a comma or a + missing?)' };
        if (!NAME.test(p)) return { err: '“' + p + '” is not a number or a label name' };
        if (REG.test(p)) return { err: 'a register (' + p.toUpperCase() + ') cannot be used inside a value' };
        n = symbols(p);
        if (n == null) {
          unknown.push(p);
          continue;
        }
      }
      v += sg * n;
    }
    if (unknown.length) return { unknown };
    return { v };
  }

  /** Split operand text at top-level commas (brackets and quotes respected). */
  function splitOps(s) {
    const out = [];
    let cur = '', depth = 0, q = null;
    for (const ch of s) {
      if (q) {
        cur += ch;
        if (ch === q) q = null;
        continue;
      }
      if (ch === "'" || ch === '"') q = ch;
      if (ch === '[') depth++;
      if (ch === ']') depth--;
      if (ch === ',' && depth === 0) {
        out.push(cur.trim());
        cur = '';
      } else cur += ch;
    }
    if (cur.trim() || out.length) out.push(cur.trim());
    return out;
  }
  /** Remove a ; comment (not inside quotes). */
  function stripComment(line) {
    let q = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) {
        if (ch === q) q = null;
      } else if (ch === "'" || ch === '"') q = ch;
      else if (ch === ';') return line.slice(0, i);
    }
    return line;
  }
  /** Classify one operand: {t: 'reg'|'imm'|'ind'|'val'|'bad', r, expr, err}. */
  function classify(op) {
    const s = op.trim();
    if (!s) return { t: 'bad', err: 'an operand is empty (two commas in a row?)' };
    let m;
    if ((m = REG.exec(s))) return { t: 'reg', r: +m[1] };
    if (/^R[0-9]+$/i.test(s)) return { t: 'bad', err: 'EO-8 has four registers, R0 to R3 — there is no ' + s.toUpperCase() };
    if (/^(SP|PC|IR|MDR)$/i.test(s)) return { t: 'bad', err: s.toUpperCase() + ' is not a general register: only R0–R3 can be operands (use PUSH/POP for the stack, JMP to change the PC)' };
    if (s[0] === '#') return { t: 'imm', expr: s.slice(1) };
    if (s[0] === '[' || s[0] === '(') {
      const close = s[0] === '[' ? ']' : ')';
      if (s[s.length - 1] !== close) return { t: 'bad', err: 'missing “' + close + '” in ' + s };
      const inner = s.slice(1, -1).trim();
      if ((m = REG.exec(inner))) return { t: 'ind', r: +m[1] };
      if (/^R[0-3]\s*[+-]/i.test(inner) || /[+-]\s*R[0-3]$/i.test(inner)) return { t: 'bad', err: 'EO-8 has no indexed mode: [' + inner + '] is not allowed. Add the offset to the register first (ADD Ra, #n), then use [Ra]' };
      return { t: 'bad', err: 'brackets hold a register, as in [R1]. For a fixed address (direct mode) write the address without brackets: ' + inner };
    }
    return { t: 'val', expr: s };
  }

  /** Expected operand shapes per mnemonic, for messages. */
  const USAGE = {
    LD: 'LD Rd, #value · LD Rd, address · LD Rd, [Ra]',
    ST: 'ST Rs, address · ST Rs, [Ra]',
    MOV: 'MOV Rd, Rs (or MOV Rd, #value)',
    PUSH: 'PUSH Rs', POP: 'POP Rd', JMP: 'JMP label', CALL: 'CALL label',
  };
  ALU.forEach((m) => { if (!USAGE[m]) USAGE[m] = m + ' Rd, Rs · ' + m + ' Rd, #value'; });
  UNARY.forEach((m) => (USAGE[m] = m + ' Rd'));
  BR.forEach((m) => (USAGE[m] = m + ' label'));
  ['HLT', 'NOP', 'RET', 'RETI', 'EI', 'DI'].forEach((m) => (USAGE[m] = m + ' (no operands)'));

  /** Help for instructions other processors have. */
  const HINT = {
    BRA: 'use JMP label', JZ: 'use BEQ label', JNZ: 'use BNE label', JE: 'use BEQ label', JNE: 'use BNE label', JC: 'use BCS label', JNC: 'use BCC label',
    LDI: 'write LD Rd, #value', MVI: 'write LD Rd, #value', LDA: 'write LD Rd, address', STA: 'write ST Rs, address', OUT: 'I/O is memory-mapped: ST R0, LEDS (or DISP)',
    IN: 'I/O is memory-mapped: LD R0, SW', MUL: 'multiply with a loop of additions or shifts', DIV: 'divide with a loop of subtractions', NEG: 'use NOT Rd, then INC Rd',
    CLR: 'use LD Rd, #0', SBC: 'only ADC has a carry-in form; subtract with SUB', JSR: 'use CALL label', RTS: 'use RET', HALT: 'use HLT', CALLR: 'use CALL label',
    LSL: 'use SHL', LSR: 'use SHR', SUBI: 'use SUB Rd, #value', ADDI: 'use ADD Rd, #value', CPI: 'use CMP Rd, #value', CP: 'use CMP',
  };
  /** Edit distance (for "did you mean" suggestions). */
  function dist(a, b) {
    const d = [];
    for (let i = 0; i <= a.length; i++) d[i] = [i];
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function closest(w, list, max) {
    let best = null, bd = max + 1;
    list.forEach((x) => {
      if (Math.abs(x.length - w.length) > max) return; // cannot be that close
      const k = dist(w, x);
      if (k < bd) {
        bd = k;
        best = x;
      }
    });
    return best;
  }

  /**
   * Work out an instruction's size and an encoder from its mnemonic and operands (pass 1).
   * Returns {size, enc(val, addr) → {bytes} | {err}} or {err}.
   */
  function shape(mn, ops) {
    const cls = ops.map(classify);
    const bad = cls.find((c) => c.t === 'bad');
    if (bad) return { err: bad.err };
    const n = ops.length;
    const want = (k) => (n !== k ? { err: mn + ' takes ' + (k === 0 ? 'no operands' : k === 1 ? 'one operand' : 'two operands') + ': ' + USAGE[mn] } : null);
    const reg = (c) => c.t === 'reg';
    const byteOf = (val, expr, what) => {
      const r = val(expr);
      if (r.err) return r;
      if (r.v < -128 || r.v > 255) return { err: (what || 'the value') + ' ' + r.v + ' does not fit in a byte (0 to 255, or −128 to 127)' };
      return { v: r.v & 0xff };
    };
    const one = (code) => ({ size: 1, enc: () => ({ bytes: [code] }) });
    const two = (code, expr, what) => ({ size: 2, enc: (val) => {
      const b = byteOf(val, expr, what);
      return b.err ? b : { bytes: [code, b.v] };
    } });
    const r0 = cls[0], r1 = cls[1];
    if (['HLT', 'NOP', 'RET', 'RETI', 'EI', 'DI'].includes(mn)) return want(0) || one(CTRL.indexOf(mn));
    if (mn === 'JMP' || mn === 'CALL') {
      if (want(1)) return want(1);
      if (r0.t === 'reg' || r0.t === 'ind') return { err: mn + ' needs an address or label (EO-8 cannot jump to a register): ' + USAGE[mn] };
      if (r0.t === 'imm') return { err: 'write the target without “#”: ' + mn + ' ' + r0.expr.trim() };
      return two(mn === 'JMP' ? 6 : 7, r0.expr, 'the address');
    }
    if (BR.includes(mn)) {
      if (want(1)) return want(1);
      if (r0.t !== 'val') return { err: mn + ' needs a label or address: ' + USAGE[mn] };
      const code = 8 + BR.indexOf(mn);
      return { size: 2, enc: (val, addr) => {
        const r = val(r0.expr);
        if (r.err) return r;
        if (r.v < 0 || r.v > 255) return { err: 'the branch target ' + r.v + ' is not an address (0–255)' };
        return { bytes: [code, (r.v - ((addr + 2) & 0xff)) & 0xff] };
      } };
    }
    if (UNARY.includes(mn)) {
      if (want(1)) return want(1);
      if (!reg(r0)) return { err: mn + ' works on a register: ' + USAGE[mn] };
      return one(0x40 | (UNARY.indexOf(mn) << 2) | r0.r);
    }
    if (mn === 'PUSH' || mn === 'POP') {
      if (want(1)) return want(1);
      if (!reg(r0)) return { err: mn + ' needs a register R0–R3: ' + USAGE[mn] };
      return one((mn === 'PUSH' ? 0x18 : 0x1c) | r0.r);
    }
    if (mn === 'LD' || mn === 'ST') {
      if (want(2)) return want(2);
      if (!reg(r0)) return { err: 'the first operand of ' + mn + ' is a register R0–R3: ' + USAGE[mn] };
      if (mn === 'LD') {
        if (r1.t === 'imm') return two(0x60 | r0.r, r1.expr);
        if (r1.t === 'val') return two(0x10 | r0.r, r1.expr, 'the address');
        if (r1.t === 'ind') return one(0x20 | (r0.r << 2) | r1.r);
        return { err: 'to copy a register use MOV: MOV ' + RN(r0.r) + ', ' + RN(r1.r) };
      }
      if (r1.t === 'val') return two(0x14 | r0.r, r1.expr, 'the address');
      if (r1.t === 'ind') return one(0x30 | (r0.r << 2) | r1.r);
      if (r1.t === 'imm') return { err: 'ST writes to memory: the second operand is an address or [Ra], not #' + r1.expr.trim() };
      return { err: 'to copy a register use MOV: MOV ' + RN(r1.r) + ', ' + RN(r0.r) };
    }
    if (ALU.includes(mn)) {
      if (want(2)) return want(2);
      if (!reg(r0)) return { err: 'the first operand of ' + mn + ' is a register R0–R3: ' + USAGE[mn] };
      const k = ALU.indexOf(mn);
      if (reg(r1)) return one(0x80 | (k << 4) | (r0.r << 2) | r1.r);
      if (r1.t === 'imm') return two(0x60 | (k << 2) | r0.r, r1.expr);
      if (mn === 'MOV') return { err: 'MOV copies a register or a #value; to read memory use LD: LD ' + RN(r0.r) + ', ' + (r1.expr || '[R' + r1.r + ']') };
      return { err: 'EO-8 is a load/store machine: ' + mn + ' takes a register or a #value, not memory. Load the value into a register first with LD.' };
    }
    return { err: 'unknown instruction “' + mn + '”' };
  }

  /**
   * Assemble source text. Returns {ok, errors: [{line, msg}], bytes (Array 256), used (Array 256 of line|0),
   *   listing: [{line, addr, bytes, src, label}], symbols: {name: value}, lineAddr: {line: addr},
   *   addrLine: {addr: line}, start, size}
   */
  C.assemble = function (src) {
    const lines = String(src == null ? '' : src).replace(/\r/g, '').replace(/\t/g, '    ').split('\n');
    const errors = [];
    const err = (line, msg) => errors.push({ line, msg });
    const syms = Object.create(null);
    const symLine = Object.create(null);
    const equs = [];
    Object.keys(C.SYMBOLS).forEach((k) => (syms[k.toUpperCase()] = C.SYMBOLS[k]));
    const items = [];
    let pc = 0;
    // ---------------- pass 1: sizes and label addresses
    lines.forEach((raw, i) => {
      const ln = i + 1;
      let s = stripComment(raw).trim();
      const it = { line: ln, src: raw, addr: null, size: 0, label: null };
      items.push(it);
      let m;
      while ((m = /^([A-Za-z_][A-Za-z0-9_]*)\s*:/.exec(s))) {
        const name = m[1];
        const key = name.toUpperCase();
        if (REG.test(name) || C.MNEMONICS.includes(key) || ALIAS[key] || /^(SP|PC|IR|MDR)$/.test(key)) err(ln, '“' + name + '” cannot be a label: it is a register or instruction name');
        else if (key in syms) err(ln, 'the label “' + name + '” is already defined' + (symLine[key] ? ' on line ' + symLine[key] : ' (it is a built-in name)'));
        else {
          syms[key] = pc;
          symLine[key] = ln;
        }
        it.label = name;
        s = s.slice(m[0].length).trim();
      }
      if (!s) {
        if (it.label) it.addr = pc;
        return;
      }
      // NAME = value  /  NAME .equ value
      if ((m = /^([A-Za-z_][A-Za-z0-9_]*)\s*(=|\.equ\b)\s*(.+)$/i.exec(s))) s = '.equ ' + m[1] + ', ' + m[3];
      const sp = s.search(/\s/);
      const word = sp < 0 ? s : s.slice(0, sp);
      const rest = sp < 0 ? '' : s.slice(sp + 1).trim();
      const W = word.toUpperCase();
      if (W[0] === '.') {
        it.dir = W;
        if (W === '.ORG') {
          const r = evalExpr(rest, (n) => syms[n.toUpperCase()]);
          if (r.err) err(ln, '.org: ' + r.err);
          else if (r.unknown) err(ln, '.org needs a value known at this point; “' + r.unknown[0] + '” is not defined yet');
          else if (r.v < 0 || r.v > 255) err(ln, '.org address ' + r.v + ' is outside the memory (0–255)');
          else {
            pc = r.v;
            if (it.label) syms[it.label.toUpperCase()] = pc;
          }
          it.addr = pc;
          return;
        }
        if (W === '.EQU') {
          const p = splitOps(rest);
          let name = p[0], val = p[1];
          if (p.length === 1 && /\s/.test(p[0])) {
            const q = p[0].split(/\s+/);
            name = q[0];
            val = q.slice(1).join(' ');
          }
          if (!name || !NAME.test(name) || val == null || val === '') {
            err(ln, '.equ needs a name and a value: .equ COUNT, 5');
            return;
          }
          const key = name.toUpperCase();
          if (REG.test(name) || C.MNEMONICS.includes(key)) err(ln, '“' + name + '” cannot be a name: it is a register or instruction');
          else if (key in syms) err(ln, '“' + name + '” is already defined' + (symLine[key] ? ' on line ' + symLine[key] : ' (built-in)'));
          else {
            const r = evalExpr(val, (n) => syms[n.toUpperCase()]);
            if (r.err) err(ln, '.equ: ' + r.err);
            else if (r.unknown) equs.push({ key, val, ln });
            else syms[key] = r.v;
            symLine[key] = ln;
          }
          return;
        }
        if (W === '.BYTE' || W === '.DB') {
          const vals = splitOps(rest);
          if (!rest) {
            err(ln, '.byte needs at least one value: .byte 12, 0x1F');
            return;
          }
          it.addr = pc;
          it.data = [];
          vals.forEach((v) => {
            const q = /^"(.*)"$/.exec(v);
            if (q) for (const ch of q[1]) it.data.push({ lit: ch.charCodeAt(0) & 0xff });
            else it.data.push({ expr: v });
          });
          it.size = it.data.length;
          pc += it.size;
          return;
        }
        if (W === '.FILL' || W === '.SPACE') {
          const p = splitOps(rest);
          const r = evalExpr(p[0] || '', (n) => syms[n.toUpperCase()]);
          if (r.err || r.unknown || r.v < 0 || r.v > 256) {
            err(ln, W.toLowerCase() + ' needs a count known here (0–256): .fill 8, 0');
            return;
          }
          it.addr = pc;
          it.data = [];
          for (let k = 0; k < r.v; k++) it.data.push({ expr: p[1] || '0' });
          it.size = r.v;
          pc += r.v;
          return;
        }
        err(ln, 'unknown directive “' + word + '” (EO-8 knows .org, .byte, .equ and .fill)');
        return;
      }
      const mn = ALIAS[W] || W;
      it.mn = mn;
      const ops = rest ? splitOps(rest) : [];
      const sh = shape(mn, ops);
      if (sh.err) {
        if (!C.MNEMONICS.includes(mn)) {
          if (HINT[W]) err(ln, 'EO-8 has no “' + word + '”: ' + HINT[W]);
          else {
            const near = closest(W, C.MNEMONICS, 1);
            err(ln, 'unknown instruction “' + word + '”' + (near ? ' — did you mean ' + near + '?' : ''));
          }
        } else err(ln, sh.err);
        it.addr = pc;
        return;
      }
      it.addr = pc;
      it.size = sh.size;
      it.enc = sh.enc;
      pc += sh.size;
    });
    // late .equ values (forward references)
    for (let pass = 0; pass < 4 && equs.length; pass++) {
      for (let k = equs.length - 1; k >= 0; k--) {
        const e = equs[k];
        const r = evalExpr(e.val, (n) => syms[n.toUpperCase()]);
        if (r.v != null) {
          syms[e.key] = r.v;
          equs.splice(k, 1);
        }
      }
    }
    equs.forEach((e) => err(e.ln, '.equ ' + e.key + ': unknown name in “' + e.val + '”'));
    // ---------------- pass 2: encode
    const bytes = new Array(256).fill(0);
    const used = new Array(256).fill(0);
    let labels = null, hints = 0;
    const val = (expr) => {
      const r = evalExpr(expr, (n) => syms[n.toUpperCase()]);
      if (r.err) return r;
      if (r.unknown) {
        const u = r.unknown[0];
        // "did you mean": only for the first few errors, so a huge pasted text cannot stall the page
        if (!labels) labels = Object.keys(syms).filter((k) => symLine[k] || k in C.SYMBOLS);
        const near = u.length <= 40 && hints++ < 40 ? closest(u.toUpperCase(), labels, u.length > 3 ? 2 : 1) : null;
        return { err: 'unknown label or name “' + u + '”' + (near ? ' — did you mean ' + (near in C.SYMBOLS ? near : near.toLowerCase()) + '?' : '') };
      }
      return r;
    };
    const listing = [];
    const lineAddr = {}, addrLine = {};
    items.forEach((it) => {
      const row = { line: it.line, addr: it.addr, bytes: [], src: it.src, label: it.label };
      listing.push(row);
      if (!it.size) return;
      let out = [];
      if (it.enc) {
        const r = it.enc(val, it.addr);
        if (r.err) {
          err(it.line, r.err);
          return;
        }
        out = r.bytes;
      } else if (it.data) {
        for (const d of it.data) {
          if (d.lit != null) {
            out.push(d.lit);
            continue;
          }
          const r = val(d.expr);
          if (r.err) {
            err(it.line, r.err);
            return;
          }
          if (r.v < -128 || r.v > 255) {
            err(it.line, 'the value ' + r.v + ' does not fit in a byte (0 to 255, or −128 to 127)');
            return;
          }
          out.push(r.v & 0xff);
        }
      }
      for (let k = 0; k < out.length; k++) {
        const a = it.addr + k;
        if (a > 255) {
          err(it.line, 'the program runs past the end of memory (address FF)');
          break;
        }
        if (used[a]) {
          err(it.line, 'this overwrites address ' + hex2(a) + ', already used by line ' + used[a]);
          break;
        }
        used[a] = it.line;
        bytes[a] = out[k];
        row.bytes.push(out[k]);
      }
      if (it.enc) {
        lineAddr[it.line] = it.addr;
        addrLine[it.addr] = it.line;
      }
    });
    errors.sort((a, b) => a.line - b.line);
    // keep only the first error per line
    const seen = new Set();
    const errs = errors.filter((e) => (seen.has(e.line) ? false : seen.add(e.line)));
    let size = 0;
    used.forEach((u) => u && size++);
    const symbols = {};
    Object.keys(syms).forEach((k) => {
      if (!(k in C.SYMBOLS)) symbols[k.toLowerCase()] = syms[k];
    });
    return { ok: !errs.length, errors: errs, bytes, used, listing, symbols, lineAddr, addrLine, size };
  };

  /* =================================================================== the machine */
  /**
   * A cycle-accurate EO-8. m.peek() describes the micro-step of the coming clock cycle (computed from
   * the present register values, like the combinational logic during the cycle); m.clock() performs
   * it (the clock edge: every destination loads at once). Micro-step object:
   *   {phase, label, rtl, sig: [control signals], wires: {id: value}, upd: {...}, read, write, done, ins}
   */
  C.machine = function () {
    const m = {
      mem: new Array(256).fill(0),
      R: [0, 0, 0, 0],
      PC: 0, IR: 0, MDR: 0, SP: C.SP0,
      F: { N: 0, Z: 0, C: 0, V: 0 },
      IE: 0,
      halted: false,
      irq: false,
      cycles: 0, instructions: 0,
      seq: null, si: 0, ins: null, insAddr: 0,
      last: null,
      lastRead: null, lastWrite: null,
      sw: 0,
    };
    const flagByte = () => (m.IE << 4) | (m.F.N << 3) | (m.F.Z << 2) | (m.F.C << 1) | m.F.V;
    m.flagByte = flagByte;
    const rd = (a) => (a === C.IO.SW ? m.sw : m.mem[a & 0xff]);
    m.read = rd;

    /** Load a program image (256 bytes) and reset. */
    m.load = function (bytes) {
      for (let a = 0; a < 256; a++) m.mem[a] = (bytes && bytes[a]) & 0xff;
      m.mem[C.IO.SW] = m.sw;
      m.reset();
    };
    m.reset = function () {
      m.R = [0, 0, 0, 0];
      m.PC = 0;
      m.IR = 0;
      m.MDR = 0;
      m.SP = C.SP0;
      m.F = { N: 0, Z: 0, C: 0, V: 0 };
      m.IE = 0;
      m.halted = false;
      m.irq = false;
      m.cycles = 0;
      m.instructions = 0;
      m.seq = null;
      m.si = 0;
      m.ins = null;
      m.insAddr = 0;
      m.last = null;
      m.lastRead = null;
      m.lastWrite = null;
      m.mem[C.IO.LEDS] = 0;
      m.mem[C.IO.DISP] = 0;
    };
    m.setSwitches = function (v) {
      m.sw = v & 0xff;
      m.mem[C.IO.SW] = m.sw;
    };
    m.requestIRQ = function () {
      m.irq = true;
    };
    /** True between instructions (the next cycle is a fetch or an interrupt entry). */
    m.atBoundary = () => !m.seq;

    /* ------------------------------------------------------------- micro-steps */
    const step = (o) => Object.assign({ sig: [], wires: {}, upd: {}, read: null, write: null, done: false }, o);
    function fetch() {
      const v = rd(m.PC);
      return step({
        phase: 'fetch', label: 'Fetch', rtl: 'IR ← M[PC], PC ← PC + 1',
        vals: 'IR ← M[' + hex2(m.PC) + '] = ' + hex2(v) + ', PC ← ' + hex2(m.PC + 1),
        sig: ['AddrSel = PC', 'MemRead', 'IR.load', 'PC.inc'],
        wires: { pc_amux: m.PC, addr: m.PC, dout: v, dout_ir: v, pc_inc: (m.PC + 1) & 0xff, pcmux: (m.PC + 1) & 0xff },
        upd: { IR: v, PC: (m.PC + 1) & 0xff }, read: m.PC,
      });
    }
    function decode(o) {
      const base = { phase: 'decode', label: 'Decode', wires: { ir_cu: m.IR } };
      if (o.kind === 'hlt') return step(Object.assign(base, { rtl: 'decode HLT: stop the clock', vals: 'HLT: the processor halts', sig: ['Halt'], upd: { halt: true }, done: true }));
      if (o.kind === 'branch') {
        const f = m.F[FLAGNAME[o.flag]];
        const taken = o.ifClear ? !f : !!f;
        const v = rd(m.PC);
        const cond = FLAGNAME[o.flag] + ' = ' + (o.ifClear ? 0 : 1);
        return step(Object.assign(base, {
          rtl: 'decode ' + o.mn + ' (' + cond + '?); MDR ← M[PC], PC ← PC + 1',
          vals: FLAGNAME[o.flag] + ' is ' + f + ': branch ' + (taken ? 'taken' : 'not taken') + '. MDR ← M[' + hex2(m.PC) + '] = ' + hex2(v) + ', PC ← ' + hex2(m.PC + 1),
          sig: ['AddrSel = PC', 'MemRead', 'MDR.load', 'PC.inc', 'test ' + FLAGNAME[o.flag]],
          wires: { ir_cu: m.IR, fl_cu: flagByte(), pc_amux: m.PC, addr: m.PC, dout: v, dout_mdr: v, pc_inc: (m.PC + 1) & 0xff, pcmux: (m.PC + 1) & 0xff },
          upd: { MDR: v, PC: (m.PC + 1) & 0xff }, read: m.PC, done: !taken, taken,
        }));
      }
      if (o.size === 2) {
        const v = rd(m.PC);
        return step(Object.assign(base, {
          rtl: 'decode ' + o.mn + '; MDR ← M[PC], PC ← PC + 1',
          vals: o.mn + ' has an operand byte: MDR ← M[' + hex2(m.PC) + '] = ' + hex2(v) + ', PC ← ' + hex2(m.PC + 1),
          sig: ['AddrSel = PC', 'MemRead', 'MDR.load', 'PC.inc'],
          wires: { ir_cu: m.IR, pc_amux: m.PC, addr: m.PC, dout: v, dout_mdr: v, pc_inc: (m.PC + 1) & 0xff, pcmux: (m.PC + 1) & 0xff },
          upd: { MDR: v, PC: (m.PC + 1) & 0xff }, read: m.PC,
        }));
      }
      return step(Object.assign(base, {
        rtl: 'decode ' + o.mn + (o.kind === 'nop' ? ': nothing to do' : ''),
        vals: 'The control unit decodes ' + hex2(m.IR) + ' = ' + o.mn + ' ' + C.operandText(o, m.insAddr) + ' (one byte: no operand to fetch)',
        sig: [], done: o.kind === 'nop',
      }));
    }
    function aluStep(o) {
      const isImm = o.kind === 'alu_imm';
      const fn = o.kind === 'unary' ? UNARY[o.un] : ALU[o.alu];
      const d = o.d;
      const a = m.R[d];
      const b = o.kind === 'unary' ? 0 : isImm ? m.MDR : m.R[o.s];
      const res = C.alu(fn === 'MOV' ? 'PASS' : fn, a, b, m.F.C);
      const src = isImm ? 'MDR' : o.kind === 'unary' ? '' : RN(o.s);
      const rd_ = RN(d);
      let rtl;
      if (fn === 'MOV') rtl = rd_ + ' ← ' + src;
      else if (o.kind === 'unary') rtl = rd_ + ' ← ' + { INC: rd_ + ' + 1', DEC: rd_ + ' − 1', NOT: 'NOT ' + rd_, SHL: 'shl ' + rd_, SHR: 'shr ' + rd_, ASR: 'asr ' + rd_, ROL: 'rol ' + rd_, ROR: 'ror ' + rd_ }[fn];
      else if (fn === 'CMP') rtl = rd_ + ' − ' + src + ' (flags only)';
      else rtl = rd_ + ' ← ' + rd_ + ' ' + SYM[fn] + ' ' + src + (fn === 'ADC' ? ' + C' : '');
      if (res.upd) rtl += '; update ' + res.upd;
      const write = fn !== 'CMP';
      const sig = [];
      const wires = { ir_cu: m.IR };
      if (fn !== 'MOV') {
        sig.push('RegA = ' + rd_, 'ALU-A = A');
        wires.ra = a;
        wires.ra_alua = a;
        wires.alua = a;
      }
      if (o.kind !== 'unary') {
        if (isImm) {
          sig.push('ALU-B = MDR');
          wires.mdr_alub = b;
        } else {
          sig.push('RegB = ' + RN(o.s), 'ALU-B = B');
          wires.rb = b;
          wires.rb_alub = b;
        }
        wires.alub = b;
      }
      sig.push('ALU = ' + (fn === 'MOV' ? 'PASS B' : fn));
      wires.alu_out = res.r;
      if (write) {
        sig.push('RegWrite ' + rd_, 'RegSrc = ALU');
        wires.alu_rw = res.r;
        wires.rw = res.r;
      }
      if (res.upd) {
        sig.push('Flags.load');
        wires.alu_fl = res.r;
      }
      const upd = {};
      if (write) upd.R = [d, res.r];
      if (res.upd) {
        upd.F = {};
        res.upd.split('').forEach((k) => (upd.F[k] = res[k]));
      }
      const fl = res.upd ? res.upd.split('').map((k) => k + '=' + res[k]).join(' ') : '';
      let vals;
      if (fn === 'MOV') vals = rd_ + ' ← ' + hex2(b);
      else if (o.kind === 'unary') vals = rd_ + ' ← ' + fn + '(' + hex2(a) + ') = ' + hex2(res.r);
      else vals = (write ? rd_ + ' ← ' : '') + hex2(a) + ' ' + SYM[fn] + ' ' + hex2(b) + (fn === 'ADC' ? ' + ' + m.F.C : '') + ' = ' + hex2(res.r) + (write ? '' : ' (result not kept)');
      if (fl) vals += ';  ' + fl;
      return step({ phase: 'execute', label: 'Execute', rtl, vals, sig, wires, upd, done: true });
    }
    function memStep(o) {
      if (o.kind === 'ld_dir' || o.kind === 'ld_ind') {
        const ind = o.kind === 'ld_ind';
        const a = ind ? m.R[o.a] : m.MDR;
        const v = rd(a);
        const src = ind ? RN(o.a) : 'MDR';
        const w = { ir_cu: m.IR, addr: a, dout: v, dout_rw: v, rw: v };
        if (ind) {
          w.rb = a;
          w.rb_amux = a;
        } else w.mdr_amux = a;
        return step({
          phase: 'memory', label: 'Memory', rtl: RN(o.d) + ' ← M[' + src + ']',
          vals: RN(o.d) + ' ← M[' + hex2(a) + '] = ' + hex2(v) + (a === C.IO.SW ? ' (the switches)' : ''),
          sig: (ind ? ['RegB = ' + RN(o.a), 'AddrSel = B'] : ['AddrSel = MDR']).concat(['MemRead', 'RegWrite ' + RN(o.d), 'RegSrc = Mem']),
          wires: w, upd: { R: [o.d, v] }, read: a, done: true,
        });
      }
      // stores
      const ind = o.kind === 'st_ind';
      const a = ind ? m.R[o.a] : m.MDR;
      const v = m.R[o.s];
      const w = { ir_cu: m.IR, addr: a, ra: v, ra_wd: v, din: v };
      if (ind) {
        w.rb = a;
        w.rb_amux = a;
      } else w.mdr_amux = a;
      return step({
        phase: 'memory', label: 'Memory', rtl: 'M[' + (ind ? RN(o.a) : 'MDR') + '] ← ' + RN(o.s),
        vals: 'M[' + hex2(a) + '] ← ' + hex2(v) + (a === C.IO.LEDS ? ' (the LEDs)' : a === C.IO.DISP ? ' (the display)' : a === C.IO.SW ? ' (the switch port ignores writes)' : ''),
        sig: ['RegA = ' + RN(o.s)].concat(ind ? ['RegB = ' + RN(o.a), 'AddrSel = B'] : ['AddrSel = MDR'], ['DataSel = A', 'MemWrite']),
        wires: w, upd: { mem: [a, v] }, write: a, done: true,
      });
    }
    function spDec(phase, label, done) {
      return step({
        phase, label, rtl: 'SP ← SP − 1', vals: 'SP ← ' + hex2(m.SP) + ' − 1 = ' + hex2(m.SP - 1),
        sig: ['SP.dec'], wires: { ir_cu: m.IR, sp_dec: (m.SP - 1) & 0xff }, upd: { SP: (m.SP - 1) & 0xff }, done: !!done,
      });
    }
    function exec(o) {
      switch (o.kind) {
        case 'alu_reg': case 'alu_imm': case 'unary': return [() => aluStep(o)];
        case 'ld_dir': case 'ld_ind': case 'st_dir': case 'st_ind': return [() => memStep(o)];
        case 'push': return [
          () => spDec('execute', 'Execute'),
          () => {
            const v = m.R[o.s];
            return step({
              phase: 'memory', label: 'Memory', rtl: 'M[SP] ← ' + RN(o.s), vals: 'M[' + hex2(m.SP) + '] ← ' + hex2(v),
              sig: ['RegA = ' + RN(o.s), 'AddrSel = SP', 'DataSel = A', 'MemWrite'],
              wires: { ir_cu: m.IR, sp_amux: m.SP, addr: m.SP, ra: v, ra_wd: v, din: v }, upd: { mem: [m.SP, v] }, write: m.SP, done: true,
            });
          },
        ];
        case 'pop': return [() => {
          const v = rd(m.SP);
          return step({
            phase: 'memory', label: 'Memory', rtl: RN(o.d) + ' ← M[SP], SP ← SP + 1', vals: RN(o.d) + ' ← M[' + hex2(m.SP) + '] = ' + hex2(v) + ', SP ← ' + hex2(m.SP + 1),
            sig: ['AddrSel = SP', 'MemRead', 'RegWrite ' + RN(o.d), 'RegSrc = Mem', 'SP.inc'],
            wires: { ir_cu: m.IR, sp_amux: m.SP, addr: m.SP, dout: v, dout_rw: v, rw: v, sp_inc: (m.SP + 1) & 0xff },
            upd: { R: [o.d, v], SP: (m.SP + 1) & 0xff }, read: m.SP, done: true,
          });
        }];
        case 'jmp': return [() => step({
          phase: 'execute', label: 'Execute', rtl: 'PC ← MDR', vals: 'PC ← ' + hex2(m.MDR),
          sig: ['ALU-B = MDR', 'ALU = PASS B', 'PCSel = ALU', 'PC.load'],
          wires: { ir_cu: m.IR, mdr_alub: m.MDR, alub: m.MDR, alu_out: m.MDR, alu_pc: m.MDR, pcmux: m.MDR }, upd: { PC: m.MDR }, done: true,
        })];
        case 'branch': return [() => {
          const t = (m.PC + m.MDR) & 0xff;
          const off = m.MDR > 127 ? m.MDR - 256 : m.MDR;
          return step({
            phase: 'execute', label: 'Execute', rtl: 'PC ← PC + MDR', vals: 'PC ← ' + hex2(m.PC) + ' + ' + hex2(m.MDR) + ' (' + (off >= 0 ? '+' : '−') + Math.abs(off) + ') = ' + hex2(t),
            sig: ['ALU-A = PC', 'ALU-B = MDR', 'ALU = ADD (no flags)', 'PCSel = ALU', 'PC.load'],
            wires: { ir_cu: m.IR, pc_alua: m.PC, alua: m.PC, mdr_alub: m.MDR, alub: m.MDR, alu_out: t, alu_pc: t, pcmux: t }, upd: { PC: t }, done: true,
          });
        }];
        case 'call': return [
          () => spDec('execute', 'Execute'),
          () => step({
            phase: 'memory', label: 'Memory', rtl: 'M[SP] ← PC, PC ← MDR', vals: 'M[' + hex2(m.SP) + '] ← ' + hex2(m.PC) + ' (return address), PC ← ' + hex2(m.MDR),
            sig: ['AddrSel = SP', 'DataSel = PC', 'MemWrite', 'ALU-B = MDR', 'ALU = PASS B', 'PCSel = ALU', 'PC.load'],
            wires: { ir_cu: m.IR, sp_amux: m.SP, addr: m.SP, pc_wd: m.PC, din: m.PC, mdr_alub: m.MDR, alub: m.MDR, alu_out: m.MDR, alu_pc: m.MDR, pcmux: m.MDR },
            upd: { mem: [m.SP, m.PC], PC: m.MDR }, write: m.SP, done: true,
          }),
        ];
        case 'ret': return [() => {
          const v = rd(m.SP);
          return step({
            phase: 'memory', label: 'Memory', rtl: 'PC ← M[SP], SP ← SP + 1', vals: 'PC ← M[' + hex2(m.SP) + '] = ' + hex2(v) + ', SP ← ' + hex2(m.SP + 1),
            sig: ['AddrSel = SP', 'MemRead', 'PCSel = Mem', 'PC.load', 'SP.inc'],
            wires: { ir_cu: m.IR, sp_amux: m.SP, addr: m.SP, dout: v, dout_pc: v, pcmux: v, sp_inc: (m.SP + 1) & 0xff },
            upd: { PC: v, SP: (m.SP + 1) & 0xff }, read: m.SP, done: true,
          });
        }];
        case 'reti': return [
          () => {
            const v = rd(m.SP);
            return step({
              phase: 'memory', label: 'Memory', rtl: 'F ← M[SP], SP ← SP + 1', vals: 'flags and IE ← M[' + hex2(m.SP) + '] = ' + hex2(v) + ', SP ← ' + hex2(m.SP + 1),
              sig: ['AddrSel = SP', 'MemRead', 'Flags.load (Mem)', 'SP.inc'],
              wires: { ir_cu: m.IR, sp_amux: m.SP, addr: m.SP, dout: v, dout_fl: v, sp_inc: (m.SP + 1) & 0xff },
              upd: { FB: v, SP: (m.SP + 1) & 0xff }, read: m.SP,
            });
          },
          () => {
            const v = rd(m.SP);
            return step({
              phase: 'memory', label: 'Memory', rtl: 'PC ← M[SP], SP ← SP + 1', vals: 'PC ← M[' + hex2(m.SP) + '] = ' + hex2(v) + ', SP ← ' + hex2(m.SP + 1),
              sig: ['AddrSel = SP', 'MemRead', 'PCSel = Mem', 'PC.load', 'SP.inc'],
              wires: { ir_cu: m.IR, sp_amux: m.SP, addr: m.SP, dout: v, dout_pc: v, pcmux: v, sp_inc: (m.SP + 1) & 0xff },
              upd: { PC: v, SP: (m.SP + 1) & 0xff }, read: m.SP, done: true,
            });
          },
        ];
        case 'ei': case 'di': return [() => step({
          phase: 'execute', label: 'Execute', rtl: 'IE ← ' + (o.kind === 'ei' ? 1 : 0), vals: 'interrupts ' + (o.kind === 'ei' ? 'enabled' : 'disabled'),
          sig: [o.kind === 'ei' ? 'IE.set' : 'IE.clear'], wires: { ir_cu: m.IR }, upd: { IE: o.kind === 'ei' ? 1 : 0 }, done: true,
        })];
        default: return [];
      }
    }
    const INT = [
      () => step({ phase: 'interrupt', label: 'Interrupt 1/4', rtl: 'SP ← SP − 1 (interrupt accepted)', vals: 'IRQ accepted. SP ← ' + hex2(m.SP - 1),
        sig: ['IRQ.ack', 'SP.dec'], wires: { sp_dec: (m.SP - 1) & 0xff }, upd: { SP: (m.SP - 1) & 0xff, ack: true, unhalt: true } }),
      () => step({ phase: 'interrupt', label: 'Interrupt 2/4', rtl: 'M[SP] ← PC, SP ← SP − 1', vals: 'M[' + hex2(m.SP) + '] ← ' + hex2(m.PC) + ' (return address), SP ← ' + hex2(m.SP - 1),
        sig: ['AddrSel = SP', 'DataSel = PC', 'MemWrite', 'SP.dec'], wires: { sp_amux: m.SP, addr: m.SP, pc_wd: m.PC, din: m.PC, sp_dec: (m.SP - 1) & 0xff },
        upd: { mem: [m.SP, m.PC], SP: (m.SP - 1) & 0xff }, write: m.SP }),
      () => step({ phase: 'interrupt', label: 'Interrupt 3/4', rtl: 'M[SP] ← F, IE ← 0', vals: 'M[' + hex2(m.SP) + '] ← flags ' + hex2(flagByte()) + ', IE ← 0',
        sig: ['AddrSel = SP', 'DataSel = F', 'MemWrite', 'IE.clear'], wires: { sp_amux: m.SP, addr: m.SP, fl_wd: flagByte(), din: flagByte() },
        upd: { mem: [m.SP, flagByte()], IE: 0 }, write: m.SP }),
      () => {
        const v = rd(C.VECTOR);
        return step({ phase: 'interrupt', label: 'Interrupt 4/4', rtl: 'PC ← M[FF]', vals: 'PC ← M[FF] = ' + hex2(v) + ' (the handler)',
          sig: ['AddrSel = FF', 'MemRead', 'PCSel = Mem', 'PC.load'], wires: { vec_amux: 0xff, addr: 0xff, dout: v, dout_pc: v, pcmux: v },
          upd: { PC: v }, read: 0xff, done: true, interrupt: true });
      },
    ];

    /** The micro-step of the coming clock cycle (no side effects), or null when halted. */
    m.peek = function () {
      if (!m.seq) {
        if (m.irq && m.IE) return INT[0]();
        if (m.halted) return null;
        return fetch();
      }
      return m.seq[m.si]();
    };
    function apply(st) {
      const u = st.upd;
      m.lastRead = st.read;
      m.lastWrite = st.write;
      if (u.mem) {
        const [a, v] = u.mem;
        if (a !== C.IO.SW) m.mem[a] = v & 0xff;
      }
      if (u.R) m.R[u.R[0]] = u.R[1] & 0xff;
      if (u.F) Object.assign(m.F, u.F);
      if (u.FB != null) {
        m.F = { N: (u.FB >> 3) & 1, Z: (u.FB >> 2) & 1, C: (u.FB >> 1) & 1, V: u.FB & 1 };
        m.IE = (u.FB >> 4) & 1;
      }
      if (u.IR != null) m.IR = u.IR;
      if (u.MDR != null) m.MDR = u.MDR;
      if (u.PC != null) m.PC = u.PC & 0xff;
      if (u.SP != null) m.SP = u.SP & 0xff;
      if (u.IE != null) m.IE = u.IE;
      if (u.ack) m.irq = false;
      if (u.unhalt) m.halted = false;
      if (u.halt) m.halted = true;
    }
    /** One clock cycle. Returns the micro-step performed (null when halted). */
    m.clock = function () {
      const st = m.peek();
      if (!st) return null;
      const interrupting = !m.seq && st.phase === 'interrupt';
      const fetching = !m.seq && st.phase === 'fetch';
      if (fetching) m.insAddr = m.PC;
      apply(st);
      m.cycles++;
      st.cycle = m.cycles;
      m.last = st;
      if (fetching) {
        m.ins = C.decode(m.IR);
        const o = m.ins;
        const rest = exec(o);
        const dec = () => {
          const d = decode(o);
          return d;
        };
        m.seq = [dec].concat(rest);
        m.si = 0;
        st.ins = o;
      } else if (interrupting) {
        m.ins = { kind: 'interrupt', mn: 'interrupt', size: 0 };
        m.seq = INT;
        m.si = 1;
      } else {
        // a branch that is not taken ends after decode
        if (st.done) {
          if (m.ins && m.ins.kind !== 'interrupt') m.instructions++;
          m.seq = null;
          m.si = 0;
        } else m.si++;
      }
      return st;
    };
    /** Clock until the current instruction (or interrupt entry) is complete. Returns the number of cycles. */
    m.step = function (limit) {
      let n = 0;
      const max = limit || 16;
      do {
        if (!m.clock()) break;
        n++;
      } while (m.seq && n < max);
      return n;
    };
    /** Phase name of the coming cycle: fetch, decode, execute, memory, interrupt or halted. */
    m.phase = function () {
      const p = m.peek();
      return p ? p.phase : 'halted';
    };
    m.cpi = () => (m.instructions ? m.cycles / m.instructions : 0);
    return m;
  };

  /** Run a program (source or assembled result) to HLT; returns the machine (for checks and tests). */
  C.run = function (prog, o = {}) {
    const a = typeof prog === 'string' ? C.assemble(prog) : prog;
    const m = C.machine();
    if (o.switches != null) m.setSwitches(o.switches);
    m.load(a.bytes);
    const max = o.maxCycles || 20000;
    while (!m.halted && m.cycles < max) {
      if (o.irqAt && o.irqAt.includes(m.cycles)) m.requestIRQ();
      m.clock();
    }
    m.asm = a;
    return m;
  };
})();
