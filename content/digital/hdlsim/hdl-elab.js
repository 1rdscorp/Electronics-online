/* EL.hdl.elaborate — turns design units in the common intermediate form (from hdl-verilog.js or
 * hdl-vhdl.js) into a flat simulation model for EL.hdl.simulate: signals, and processes compiled to
 * a small bytecode whose expressions are closures built by this interpreter (no eval).
 *
 *   EL.hdl.elaborate(units, lang, {top}) → {ok, model, errors:[HdlError], warnings:[...]}
 *   EL.hdl.build(files, lang, opts)       → parse + elaborate: files = [{name:'design', text}, {name:'tb', text}]
 *
 * Typing follows each language: Verilog sizes expressions from their context (IEEE 1364 rules,
 * up to 32 bits) and never complains about widths; VHDL checks types and widths strictly
 * (std_logic_vector, unsigned and signed are different types and need conversions).
 */
(function () {
  'use strict';
  const EL = (typeof window !== 'undefined' ? window : globalThis).EL;
  const H = EL.hdl;
  const { HdlError, V } = H;
  const MASK = V.MASK;
  const u32 = (x) => x >>> 0;

  /* ================================================================ types */
  const T = {
    logic: { k: 'bits', w: 1, bit: true, vk: 'logic', left: 0, right: 0 },
    bitT: { k: 'bits', w: 1, bit: true, vk: 'bit', left: 0, right: 0 },
    int: { k: 'int', lo: -2147483648, hi: 2147483647 },
    bool: { k: 'bool' },
    time: { k: 'time' },
    str: { k: 'str' },
  };
  const vec = (vk, left, right, asc) => {
    const w = Math.abs(left - right) + 1;
    return { k: 'bits', w, vk, signed: vk === 'sgn', left, right, asc: !!asc };
  };
  const vlog = (w, signed, left, right) => ({ k: 'bits', w, vk: 'v', signed: !!signed, left: left == null ? w - 1 : left, right: right == null ? 0 : right, asc: left != null && left < right });
  /** Text of a type for messages. */
  function tname(t) {
    if (!t) return '?';
    switch (t.k) {
      case 'int': return t.lo === 0 && t.hi === 2147483647 ? 'natural' : t.lo === -2147483648 ? 'integer' : 'integer range ' + t.lo + ' to ' + t.hi;
      case 'bool': return 'boolean';
      case 'time': return 'time';
      case 'str': return 'string';
      case 'enum': return t.raw || t.name;
      default: break;
    }
    if (t.vk === 'logic') return 'std_logic';
    if (t.vk === 'bit') return 'bit';
    const r = '(' + t.left + (t.asc ? ' to ' : ' downto ') + t.right + ')';
    if (t.vk === 'slv') return 'std_logic_vector' + r;
    if (t.vk === 'uns') return 'unsigned' + r;
    if (t.vk === 'sgn') return 'signed' + r;
    if (t.vk === 'bitv') return 'bit_vector' + r;
    return t.w + '-bit vector';
  }
  H.tname = tname;
  const vkWord = { slv: 'std_logic_vector', uns: 'unsigned', sgn: 'signed', logic: 'std_logic', bit: 'bit', bitv: 'bit_vector' };

  /** Bit offset (from the LSB of the value) of index i in a vector type, or −1 if out of range. */
  function offsetOf(t, i) {
    const lo = Math.min(t.left, t.right), hi = Math.max(t.left, t.right);
    if (!(i >= lo && i <= hi)) return -1;
    return t.left >= t.right ? i - t.right : t.right - i;
  }

  /* ================================================================ helpers on values */
  const bit0 = (v) => ((v.b & 1) ? ((v.a & 1) ? 'x' : 'z') : (v.a & 1) ? '1' : '0');
  /** Verilog truthiness: 1 (true), 0 (false) or −1 (unknown). */
  function truth(v) {
    if (typeof v === 'number') return v ? 1 : 0;
    if (v.a & ~v.b) return 1;
    if (v.b) return -1;
    return 0;
  }
  const ONE = { a: 1, b: 0, u: 0 }, ZERO = { a: 0, b: 0, u: 0 }, X1 = { a: 1, b: 1, u: 0 };
  const tri = (r) => (r === 1 ? ONE : r === 0 ? ZERO : X1);
  function shiftPlanes(v, n, W, left) {
    if (n >= W) return { a: 0, b: 0, u: 0 };
    const m = MASK(W);
    if (left) return { a: u32(u32((v.a * 2 ** n) % 4294967296) & m), b: u32(u32((v.b * 2 ** n) % 4294967296) & m), u: u32(u32((v.u * 2 ** n) % 4294967296) & m) };
    return { a: Math.floor(v.a / 2 ** n), b: Math.floor(v.b / 2 ** n), u: Math.floor(v.u / 2 ** n) };
  }
  const fixMask = (v, W) => {
    const m = MASK(W);
    return { a: u32(v.a & m), b: u32(v.b & m), u: u32(v.u & m) };
  };
  function sar(v, n, W) {
    // arithmetic shift right: copy the sign bit (planes)
    const top = W - 1;
    if (n >= W) n = W;
    const r = shiftPlanes(v, Math.min(n, 32), W, false);
    const ext = u32(MASK(W) & ~MASK(Math.max(0, W - n)));
    const sa = (v.a >>> top) & 1, sb = (v.b >>> top) & 1, su = (v.u >>> top) & 1;
    return { a: u32(r.a | (sa ? ext : 0)), b: u32(r.b | (sb ? ext : 0)), u: u32(r.u | (su ? ext : 0)) };
  }
  function rot(v, n, W, left) {
    n = ((n % W) + W) % W;
    if (!n) return v;
    const l = shiftPlanes(v, left ? n : W - n, W, true);
    const r = shiftPlanes(v, left ? W - n : n, W, false);
    return fixMask({ a: l.a | r.a, b: l.b | r.b, u: l.u | r.u }, W);
  }
  function mulW(x, y, W) {
    return u32(Math.imul(x, y) & MASK(W));
  }

  /* ================================================================ elaboration */
  function elaborate(units, lang, opts = {}) {
    const errors = [];
    const warnings = [];
    const isV = lang === 'verilog';
    const key = (s) => (isV ? s : String(s).toLowerCase());
    const unitMap = new Map();
    units.forEach((u) => {
      const k = key(u.name);
      if (unitMap.has(k)) errors.push(new HdlError((isV ? 'Module' : 'Entity') + ' `' + (u.raw || u.name) + '` is defined twice (once in each tab?).', u.ln, u.col, u.file));
      unitMap.set(k, u);
    });
    if (!units.length) return { ok: false, errors: [new HdlError('There is no ' + (isV ? 'module' : 'entity') + ' to simulate. Write one in the Design tab and a testbench in the Testbench tab.')], warnings };
    // top: a unit that nobody instantiates (prefer one without ports, then the last)
    const used = new Set();
    units.forEach((u) => (u.archs && u.archs.length ? u.archs : [u]).forEach((a) => a.items.forEach((it) => it.k === 'inst' && used.add(key(it.unit)))));
    let roots = units.filter((u) => !used.has(key(u.name)));
    if (opts.top && unitMap.has(key(opts.top))) roots = [unitMap.get(key(opts.top))];
    if (!roots.length) return { ok: false, errors: [new HdlError('Every ' + (isV ? 'module' : 'entity') + ' is instantiated by another: there is no top level (' + (isV ? 'a module' : 'an entity') + ' instantiating itself?).')], warnings };
    const noPorts = roots.filter((u) => !u.ports.length);
    const top = (noPorts.length ? noPorts : roots)[(noPorts.length ? noPorts : roots).length - 1];
    if (top.archs && top.archs.length > 1) warnings.push({ msg: 'Entity `' + (top.raw || top.name) + '` has ' + top.archs.length + ' architectures (' + top.archs.map((a) => a.raw || a.name).join(', ') + '): the last one, `' + (top.archs[top.archs.length - 1].raw || top.arch) + '`, is simulated.', ln: top.ln, file: top.file });
    if (!noPorts.length) warnings.push({ msg: 'There is no testbench (a ' + (isV ? 'module' : 'entity') + ' without ports): simulating `' + (top.raw || top.name) + '` on its own, with its inputs unconnected.', ln: top.ln, file: top.file });

    const R = { now: 0, deltaId: 1 };
    const sigs = [];
    const procs = [];
    const inits = [];
    const groups = [];
    const parts = []; // every compiled target part, to fix driver indices at the end
    let pid = 0;

    /* ------------------------------------------------------------ signals */
    function mkSig(name, type, sc, kind, node) {
      const s = {
        id: sigs.length,
        name: sc.prefix + (node && node.raw ? node.raw : name),
        local: node && node.raw ? node.raw : name,
        key: sc.prefix.toLowerCase() + key(name),
        scope: sc.path,
        type,
        width: type.k === 'bits' ? type.w : 0,
        isNum: type.k !== 'bits',
        kind, // 'wire' | 'reg' | 'integer' | 'logic' | 'signal' | 'port' | 'var' | 'hidden'
        lang,
        a: 0, b: 0, u: 0,
        w: [],
        drv: null,
        drvKeys: new Map(),
        writers: 0,
        ht: kind === 'var' || kind === 'hidden' ? null : [],
        ha: [], hb: [], hu: [],
        ev: 0,
        la: 0, lb: 0, lu: 0,
        ln: node ? node.ln : 0,
        file: node ? node.file : '',
      };
      // initial value
      if (type.k === 'bits') {
        const v = isV ? V.x(type.w) : V.u(type.w);
        s.a = v.a; s.b = v.b; s.u = v.u;
      } else if (type.k === 'int') s.a = type.lo;
      else s.a = 0;
      s.la = s.a; s.lb = s.b; s.lu = s.u;
      sigs.push(s);
      return s;
    }
    const valueOf = (s) => (s.isNum ? s.a : { a: s.a, b: s.b, u: s.u });

    /* ------------------------------------------------------------ scopes */
    function newScope(unit, path, prefix, parent) {
      return { unit, path, prefix, names: new Map(), parent: parent || null, ts: unit.ts || { unit: 1000, prec: 1 }, uses: unit.uses || {} };
    }
    function lookup(sc, name) {
      const k = key(name);
      for (let s = sc; s; s = s.parent) if (s.names.has(k)) return s.names.get(k);
      return null;
    }
    function declare(sc, name, entry, node) {
      const k = key(name);
      if (sc.names.has(k)) throw new HdlError('`' + (node && node.raw ? node.raw : name) + '` is declared twice.', node && node.ln, node && node.col, node && node.file);
      sc.names.set(k, entry);
    }
    const E = (msg, n) => new HdlError(msg, n && n.ln, n && n.col, n && n.file);
    // A declaration that fails leaves its name unknown. An error about that name having no declaration
    // ("`x` is not declared", "needs a signal") is a consequence of the error already reported at the
    // declaration, so it is marked and left out of the list shown.
    function declFailed(sc, name) {
      if (name) (sc.failed || (sc.failed = new Set())).add(key(name));
    }
    function notDeclared(msg, n, name, sc) {
      const e = E(msg, n);
      const k = name ? key(name) : '';
      for (let s = sc; k && s; s = s.parent) if (s.failed && s.failed.has(k)) e.cascade = true;
      return e;
    }

    /* ============================================================ constant evaluation */
    function constInt(n, sc, what) {
      const c = isV ? wa(n, { sc, reads: null }) : vx(n, { sc, reads: null }, null);
      if (!c.cst) throw E((what || 'This value') + ' must be a constant (a number, parameter or generic).', n);
      const v = isV ? c.build(c.w, c.s)() : c.f();
      if (typeof v === 'number') return v;
      const nv = V.num(v, isV ? c.w : c.t.w, isV ? c.s : !!c.t.signed);
      if (nv == null) throw E((what || 'This value') + ' has unknown (x) bits.', n);
      return nv;
    }

    /* ============================================================ VHDL types */
    function vtype(tn, sc) {
      // tn: {k:'tname', name, range, lo, hi}
      const nm = tn.name;
      const rng = () => {
        if (!tn.range) throw E('`' + (tn.raw || nm) + '` needs a range, like ' + (tn.raw || nm) + '(3 downto 0).', tn);
        const l = constInt(tn.range.l, sc, 'A vector bound'), r = constInt(tn.range.r, sc, 'A vector bound');
        const asc = tn.range.dir === 'to';
        if (asc ? l > r : l < r) throw E('This range is empty: write ' + (asc ? r + ' to ' + l : l + ' downto ' + r) + '?', tn.range.l);
        if (Math.abs(l - r) + 1 > 32) throw E('Vectors wider than 32 bits are not supported in this simulator.', tn);
        return [l, r, asc];
      };
      // every entity needs its own library and use lines: they apply to the entity (and its architectures) that follows
      const need1164 = () => {
        if (sc.uses.std_logic_1164) return;
        const e = E('`' + nm + '` is defined in ieee.std_logic_1164: write `library ieee;` and `use ieee.std_logic_1164.all;` above this entity (each entity needs its own).', tn);
        // one missing library clause is one mistake, however many declarations of the entity need it:
        // the list shown keeps the first of these per design unit
        e.once = 'std_logic_1164 ' + (sc.unit.raw || sc.unit.name);
        throw e;
      };
      switch (nm) {
        case 'std_logic': case 'std_ulogic':
          need1164();
          if (tn.range) throw E('std_logic is a single bit; for a bus use std_logic_vector' + '(…).', tn);
          return T.logic;
        case 'bit': return T.bitT;
        case 'std_logic_vector': case 'std_ulogic_vector': { need1164(); const [l, r, a] = rng(); return vec('slv', l, r, a); }
        case 'bit_vector': { const [l, r, a] = rng(); return vec('bitv', l, r, a); }
        case 'unsigned': case 'signed': {
          if (!sc.uses.numeric_std && !sc.uses.numeric_bit) throw E('`' + nm + '` is defined in ieee.numeric_std: add `use ieee.numeric_std.all;` at the top.', tn);
          const [l, r, a] = rng();
          return vec(nm === 'unsigned' ? 'uns' : 'sgn', l, r, a);
        }
        case 'integer': case 'natural': case 'positive': {
          let lo = nm === 'integer' ? -2147483648 : nm === 'natural' ? 0 : 1, hi = 2147483647;
          if (tn.lo) { lo = constInt(tn.lo, sc, 'An integer range'); hi = constInt(tn.hi, sc, 'An integer range'); }
          if (lo > hi) throw E('This integer range is empty.', tn);
          return { k: 'int', lo, hi };
        }
        case 'boolean': return T.bool;
        case 'time': return T.time;
        case 'string': throw E('Signals and variables of type string are not supported in this simulator.', tn);
        case 'real': throw E('The type real is not supported in this simulator: use integers.', tn);
        case 'character': throw E('The type character is not supported in this simulator.', tn);
        default: {
          const e = lookup(sc, nm);
          if (e && e.kind === 'type') {
            if (tn.range && e.t.k !== 'bits') throw E('`' + (tn.raw || nm) + '` cannot take a range.', tn);
            if (e.t.k === 'int' && tn.lo) return { k: 'int', lo: constInt(tn.lo, sc), hi: constInt(tn.hi, sc) };
            return e.t;
          }
          throw notDeclared('Unknown type `' + (tn.raw || nm) + '`. ' + (/vector|logic/.test(nm) ? 'Did you add `use ieee.std_logic_1164.all;`?' : 'Declare it with type … is (…); first.'), tn, nm, sc);
        }
      }
    }
    function vlogType(d, sc) {
      // d: {net, type:{range, signed, integer}}
      if (d.type.integer) return Object.assign(vlog(32, true), { isInt: true });
      if (!d.type.range) return vlog(1, d.type.signed);
      const l = constInt(d.type.range.l, sc, 'A vector bound'), r = constInt(d.type.range.r, sc, 'A vector bound');
      const w = Math.abs(l - r) + 1;
      if (w > 32) throw E('Vectors wider than 32 bits are not supported in this simulator.', d.type.range);
      return vlog(w, d.type.signed, l, r);
    }

    /* ============================================================ VHDL expressions */
    // cx: {sc, reads:Set|null, proc}
    const read = (cx, s) => { if (cx.reads) cx.reads.add(s); };
    function sigReader(s) {
      return s.isNum ? () => s.a : () => ({ a: s.a, b: s.b, u: s.u });
    }
    function isBits(t) { return t && t.k === 'bits'; }
    const WEAK = 'The weak values \'L\', \'H\', \'W\' and the don\'t-care \'-\' are not supported in this simulator: it works with \'0\', \'1\', \'X\', \'Z\' and \'U\'.';
    function strBits(s, n) {
      if (!/^[01XZUHLW\-]*$/i.test(s)) throw E('"' + s + '" is not a bit string (only 0, 1, X, Z and U are allowed). To join text and a value with &, convert the value: "count = " & to_string(count).', n);
      if (/[HLW\-]/i.test(s)) throw E(WEAK, n);
      if (s.length > 32) throw E('Bit strings longer than 32 bits are not supported in this simulator.', n);
      if (!s.length) throw E('An empty string cannot be a vector.', n);
      return V.fromBits(s);
    }
    function coerceLit(c, exp, n) {
      // retype a literal (string, char, aggregate) to the expected type
      if (!c.lit || !exp) return c;
      if (c.lit === 'str' && isBits(exp) && !exp.bit) {
        const v = strBits(c.s, n);
        const t = Object.assign({}, exp, { w: c.s.length, left: exp.asc ? 0 : c.s.length - 1, right: exp.asc ? c.s.length - 1 : 0 });
        if (c.s.length === exp.w) { t.left = exp.left; t.right = exp.right; }
        return { t, f: () => v, cst: true };
      }
      return c;
    }
    function vx(n, cx, exp) {
      const sc = cx.sc;
      switch (n.k) {
        case 'int': return { t: T.int, f: () => n.v, cst: true, lit: 'int' };
        case 'real': throw E('Real numbers like ' + n.v + ' are not supported in this simulator (except in times like 2.5 ns).', n);
        case 'time': return { t: T.time, f: () => n.ps, cst: true };
        case 'chr': {
          if (!/^[01XZUHLW\-]$/.test(n.c)) throw E('\'' + n.c + '\' is not a std_logic value: use \'0\', \'1\', \'X\', \'Z\' or \'U\'.', n);
          if (/[HLW\-]/.test(n.c)) throw E(WEAK, n);
          if (exp && isBits(exp) && !exp.bit) throw E('\'' + n.c + '\' is a single bit, but `' + tname(exp) + '` needs ' + exp.w + ' bits: write "' + n.c.repeat(exp.w) + '" or (others => \'' + n.c + '\').', n);
          const v = V.fromBits(n.c);
          return { t: exp && exp.vk === 'bit' ? T.bitT : T.logic, f: () => v, cst: true, lit: 'chr' };
        }
        case 'str': {
          if ((exp && isBits(exp) && !exp.bit) || (n.bits && !(exp && exp.k === 'str'))) {
            const v = strBits(n.s, n);
            const w = n.s.length;
            const vk = exp && isBits(exp) && !exp.bit ? exp.vk : 'slv';
            const t = exp && isBits(exp) && exp.w === w ? Object.assign({}, exp) : vec(vk, w - 1, 0);
            return { t, f: () => v, cst: true, lit: 'str', s: n.s };
          }
          return { t: T.str, f: () => n.s, cst: true, lit: 'str', s: n.s };
        }
        case 'id': {
          if (n.name === 'now') return { t: T.time, f: () => R.now };
          if (n.name === 'true' || n.name === 'false') {
            if (!lookup(sc, n.name)) { const v = n.name === 'true'; return { t: T.bool, f: () => v, cst: true }; }
          }
          if (['note', 'warning', 'error', 'failure'].includes(n.name) && !lookup(sc, n.name)) {
            const v = n.name;
            return { t: { k: 'sev' }, f: () => v, cst: true };
          }
          const e = lookup(sc, n.name);
          if (!e) {
            if (['rising_edge', 'falling_edge', 'to_unsigned', 'to_integer', 'to_signed'].includes(n.name)) throw E('`' + (n.raw || n.name) + '` needs its arguments in parentheses.', n);
            throw notDeclared('`' + (n.raw || n.name) + '` is not declared.' + hintDecl(n.name, sc), n, n.name, sc);
          }
          if (e.kind === 'sig') { read(cx, e.sig); return { t: e.sig.type, f: sigReader(e.sig), sig: e.sig }; }
          if (e.kind === 'const') { const v = e.v; return { t: e.t, f: () => v, cst: true }; }
          if (e.kind === 'enumlit') { const v = e.v; return { t: e.t, f: () => v, cst: true }; }
          if (e.kind === 'type') throw E('`' + (n.raw || n.name) + '` is a type, not a value.', n);
          throw E('`' + (n.raw || n.name) + '` cannot be used as a value here.', n);
        }
        case 'call': return vcall(n, cx, exp);
        case 'slice': {
          const b = vx(n.base, cx, null);
          if (!isBits(b.t) || b.t.bit) throw E('Only vectors can be sliced.', n);
          const l = constInt(n.l, sc, 'A slice bound'), r = constInt(n.r, sc, 'A slice bound');
          const asc = n.dir === 'to';
          if (asc !== !!b.t.asc) throw E('The slice direction (' + n.dir + ') must match the declaration of the vector (' + (b.t.asc ? 'to' : 'downto') + ').', n);
          const ol = offsetOf(b.t, l), or = offsetOf(b.t, r);
          if (ol < 0 || or < 0) throw E('Slice (' + l + ' ' + n.dir + ' ' + r + ') is outside the range of ' + tname(b.t) + '.', n);
          const lo = Math.min(ol, or), w = Math.abs(ol - or) + 1;
          const t = vec(b.t.vk, l, r, asc);
          const fb = b.f;
          const m = MASK(w);
          return { t, f: () => { const v = fb(); const d = 2 ** lo; return { a: u32(Math.floor(v.a / d) & m), b: u32(Math.floor(v.b / d) & m), u: u32(Math.floor(v.u / d) & m) }; }, cst: b.cst };
        }
        case 'attr': return vattr(n, cx, exp);
        case 'qual': {
          // type'(value): the value is read as that type (it must already be of it, or be a literal)
          const nm = n.tn.name;
          const vk = { std_logic_vector: 'slv', std_ulogic_vector: 'slv', unsigned: 'uns', signed: 'sgn', bit_vector: 'bitv' }[nm];
          if (vk && !lookup(sc, nm)) {
            if (vk === 'uns' || vk === 'sgn') needUse(sc, n, nm);
            if (n.ex.k === 'agg') throw E('The size of this aggregate is not known: write the bits out, like ' + nm + '\'("0000").', n.ex);
            const c = coerceLit(vx(n.ex, cx, null), { k: 'bits', vk, w: 0 }, n.ex);
            if (!isBits(c.t) || c.t.bit) throw E(nm + '\'(…) needs a vector value such as "0101"; this is ' + tname(c.t) + '.', n.ex);
            if (c.t.vk !== vk && !c.lit) throw E('The value in ' + nm + '\'(…) is ' + vkWord[c.t.vk] + ', not ' + nm + '. A qualified expression does not convert: use ' + nm + '(…) without the quote mark.', n.ex);
            return { t: Object.assign({}, c.t, { vk, signed: vk === 'sgn' }), f: c.f, cst: c.cst };
          }
          const qt = vtype({ k: 'tname', name: nm, raw: n.tn.raw, range: null, lo: null, hi: null, ln: n.tn.ln, col: n.tn.col, file: n.tn.file }, sc);
          const c = vassignable(qt, coerceLit(vx(n.ex, cx, qt), qt, n.ex), n.ex, 'the type `' + (n.tn.raw || nm) + '`');
          return { t: qt, f: c.f, cst: c.cst };
        }
        case 'agg': return vagg(n, cx, exp);
        case 'un': return vun(n, cx, exp);
        case 'bin': return vbin(n, cx, exp);
        default: throw E('This kind of expression is not supported here.', n);
      }
    }
    function hintDecl(name, sc) {
      // a near miss (case or underscore difference) helps beginners
      let best = null;
      for (let s = sc; s; s = s.parent) s.names.forEach((e, k) => { if (!best && k.replace(/_/g, '') === name.replace(/_/g, '')) best = k; });
      return best ? ' Did you mean `' + best + '`?' : '';
    }
    function needUse(sc, n, fn) {
      if (!sc.uses.numeric_std && !sc.uses.numeric_bit) throw E('`' + fn + '` is in ieee.numeric_std: add `use ieee.numeric_std.all;` at the top.', n);
    }
    function asBits(c, n, what) {
      if (!isBits(c.t)) throw E((what || 'This operand') + ' must be a std_logic or vector value, but it is ' + tname(c.t) + '.', n);
      return c;
    }
    function vcall(n, cx, exp) {
      const sc = cx.sc;
      const fname = n.fn.k === 'id' ? n.fn.name : null;
      const ent = fname ? lookup(sc, fname) : null;
      // indexing a vector (or a call on an expression)
      if (!fname || (ent && ent.kind !== 'type')) {
        const b = vx(n.fn, cx, null);
        if (!isBits(b.t) || b.t.bit) throw E('`' + (n.fn.raw || n.fn.name || 'this') + '` is not a vector, so it cannot be indexed.', n);
        if (n.args.length !== 1 || n.args[0].k === 'named' || n.args[0].k === 'others') throw E('Index one element: v(3).', n);
        const ic = vx(n.args[0], cx, T.int);
        if (ic.t.k !== 'int') throw E('An index must be an integer; convert with to_integer(…).', n.args[0]);
        const t = b.t.vk === 'bitv' ? T.bitT : T.logic;
        const fb = b.f;
        if (ic.cst) {
          const i = ic.f();
          const off = offsetOf(b.t, i);
          if (off < 0) throw E('Index ' + i + ' is outside the range of ' + tname(b.t) + '.', n.args[0]);
          return { t, f: () => { const v = fb(); return { a: Math.floor(v.a / 2 ** off) & 1, b: Math.floor(v.b / 2 ** off) & 1, u: Math.floor(v.u / 2 ** off) & 1 }; }, cst: b.cst };
        }
        const fi = ic.f, bt = b.t;
        return {
          t,
          f: () => {
            const i = fi();
            const off = offsetOf(bt, i);
            if (off < 0) throw new HdlError('Index ' + i + ' is out of range ' + tname(bt) + ' at t = ' + H.fmtTime(R.now) + '.', n.ln, n.col, n.file);
            const v = fb();
            return { a: Math.floor(v.a / 2 ** off) & 1, b: Math.floor(v.b / 2 ** off) & 1, u: Math.floor(v.u / 2 ** off) & 1 };
          },
        };
      }
      const args = n.args.map((a) => (a.k === 'named' ? a.ex : a));
      const argc = (k, e) => vx(args[k], cx, e);
      const want = (cnt) => { if (args.length !== cnt) throw E('`' + fname + '` takes ' + cnt + ' argument' + (cnt > 1 ? 's' : '') + '.', n); };
      if (ent && ent.kind === 'type') {
        // conversion to a user type name is not supported; integer subtypes act like integer
        if (ent.t.k === 'int') { want(1); const c = argc(0, T.int); return { t: ent.t, f: c.f, cst: c.cst }; }
        throw E('Type conversion to `' + fname + '` is not supported.', n);
      }
      switch (fname) {
        case 'rising_edge': case 'falling_edge': {
          want(1);
          const e = args[0].k === 'id' ? lookup(sc, args[0].name) : null;
          if (!e || e.kind !== 'sig') throw notDeclared('`' + fname + '` needs a signal, like ' + fname + '(clk).', args[0], !e && args[0].k === 'id' ? args[0].name : '', sc);
          const s = e.sig;
          if (!isBits(s.type) || !s.type.bit) throw E('`' + fname + '` needs a single-bit (std_logic) signal.', args[0]);
          read(cx, s);
          const rise = fname === 'rising_edge';
          return {
            t: T.bool,
            f: () => {
              if (s.ev !== R.deltaId) return false;
              const now = (s.b & 1) ? -1 : (s.a & 1);
              const was = (s.lb & 1) ? -1 : (s.la & 1);
              return rise ? now === 1 && was === 0 : now === 0 && was === 1;
            },
          };
        }
        case 'to_unsigned': case 'to_signed': {
          needUse(sc, n, fname);
          want(2);
          const c = argc(0, T.int);
          if (c.t.k !== 'int') throw E('The first argument of ' + fname + ' must be an integer' + (isBits(c.t) ? ' (it is already a vector: use ' + (fname === 'to_unsigned' ? 'unsigned' : 'signed') + '(…) to convert a std_logic_vector)' : '') + '.', args[0]);
          const w = constInt(args[1], sc, 'The width of ' + fname);
          if (w < 1 || w > 32) throw E('Widths from 1 to 32 bits are supported.', args[1]);
          const f = c.f;
          if (fname === 'to_unsigned') {
            return {
              t: vec('uns', w - 1, 0), cst: c.cst,
              f: () => { const v = f(); if (v < 0) throw new HdlError('to_unsigned needs a number that is 0 or more, but got ' + v + ' at t = ' + H.fmtTime(R.now) + '. Use to_signed for negative numbers.', n.ln, n.col, n.file); return V.n(v, w); },
            };
          }
          return { t: vec('sgn', w - 1, 0), f: () => V.n(f(), w), cst: c.cst };
        }
        case 'to_integer': case 'conv_integer': {
          if (fname === 'to_integer') needUse(sc, n, fname);
          want(1);
          const c = argc(0, null);
          if (!isBits(c.t)) throw E('to_integer needs an unsigned or signed value.', args[0]);
          if (c.t.vk === 'slv' && fname === 'to_integer') throw E('to_integer needs an unsigned or signed value: write to_integer(unsigned(x)) for a std_logic_vector.', args[0]);
          const w = c.t.w, sg = c.t.vk === 'sgn', f = c.f;
          return { t: T.int, f: () => { const v = f(); const r = V.num(v, w, sg); return r == null ? 0 : r; }, cst: c.cst };
        }
        case 'unsigned': case 'signed': case 'std_logic_vector': case 'std_ulogic_vector': {
          if (fname !== 'std_logic_vector' && fname !== 'std_ulogic_vector') needUse(sc, n, fname);
          want(1);
          const vk = fname === 'unsigned' ? 'uns' : fname === 'signed' ? 'sgn' : 'slv';
          const c = coerceLit(argc(0, null), { k: 'bits', vk, w: 0 }, args[0]);
          if (!isBits(c.t) || c.t.bit) {
            if (c.t.k === 'int') throw E('To turn an integer into a vector use to_' + (vk === 'sgn' ? 'signed' : 'unsigned') + '(value, width).', args[0]);
            throw E(fname + '(…) converts a vector; this is ' + tname(c.t) + '.', args[0]);
          }
          return { t: Object.assign({}, c.t, { vk, signed: vk === 'sgn' }), f: c.f, cst: c.cst };
        }
        case 'resize': {
          needUse(sc, n, fname);
          want(2);
          const c = argc(0, null);
          if (!isBits(c.t) || (c.t.vk !== 'uns' && c.t.vk !== 'sgn')) throw E('resize needs an unsigned or signed value.', args[0]);
          const w = constInt(args[1], sc, 'The width of resize');
          if (w < 1 || w > 32) throw E('Widths from 1 to 32 bits are supported.', args[1]);
          const from = c.t.w, sg = c.t.vk === 'sgn', f = c.f;
          if (sg && w < from) {
            // numeric_std: a signed value that is made narrower keeps its sign bit and its low w − 1 bits
            const lowM = MASK(w - 1), top = 2 ** (w - 1), sb = from - 1;
            const cut = (x) => u32(x & lowM) + ((x >>> sb) & 1) * top;
            return { t: vec(c.t.vk, w - 1, 0), f: () => { const v = f(); return { a: cut(v.a), b: cut(v.b), u: cut(v.u) }; }, cst: c.cst };
          }
          return { t: vec(c.t.vk, w - 1, 0), f: () => V.resize(f(), from, w, sg), cst: c.cst };
        }
        case 'shift_left': case 'shift_right': case 'rotate_left': case 'rotate_right': {
          needUse(sc, n, fname);
          want(2);
          const c = argc(0, null);
          if (!isBits(c.t) || (c.t.vk !== 'uns' && c.t.vk !== 'sgn')) throw E(fname + ' needs an unsigned or signed value.', args[0]);
          const k = argc(1, T.int);
          if (k.t.k !== 'int') throw E('The shift amount must be an integer.', args[1]);
          const W = c.t.w, f = c.f, fk = k.f, sg = c.t.vk === 'sgn';
          let g;
          const cnt = () => { const k = fk(); if (k < 0) throw new HdlError('The count of ' + fname + ' must be 0 or more, but it is ' + k + ' at t = ' + H.fmtTime(R.now) + '.', n.ln, n.col, n.file); return k; };
          if (fname === 'shift_left') g = () => fixMask(shiftPlanes(f(), cnt(), W, true), W);
          else if (fname === 'shift_right') g = () => (sg ? sar(f(), cnt(), W) : shiftPlanes(f(), cnt(), W, false));
          else g = () => rot(f(), cnt(), W, fname === 'rotate_left');
          return { t: c.t, f: g, cst: c.cst && k.cst };
        }
        case 'to_string': case 'to_hstring': {
          want(1);
          const c = argc(0, null);
          const f = c.f, t = c.t;
          if (fname === 'to_hstring') {
            if (!isBits(t)) throw E('to_hstring needs a vector.', args[0]);
            // as in the IEEE packages: padded on the left to whole hex digits (signed: with its sign bit; a leading Z
            // with Z); a digit with any unknown bit prints X, four Z bits print Z
            const w = t.w, sgn = t.vk === 'sgn';
            return {
              t: T.str,
              f: () => {
                let bs = V.bin(f(), w, 'vhdl');
                const pad = sgn || bs[0] === 'Z' ? bs[0] : '0';
                bs = pad.repeat((4 - (w % 4)) % 4) + bs;
                let out = '';
                for (let k = 0; k < bs.length; k += 4) { const d = bs.slice(k, k + 4); out += /^[01]+$/.test(d) ? parseInt(d, 2).toString(16).toUpperCase() : d === 'ZZZZ' ? 'Z' : 'X'; }
                return out;
              },
            };
          }
          return { t: T.str, f: () => H.fmtVal(t, f(), 'bin', 'vhdl') };
        }
        case 'now': return { t: T.time, f: () => R.now };
        default:
          if (['write', 'writeline', 'uniform', 'std_match', 'to_stdlogicvector', 'to_bitvector'].includes(fname)) throw E('`' + fname + '` is not supported in this simulator.', n);
          throw notDeclared('`' + (n.fn.raw || fname) + '` is not declared (no signal, vector or supported function has this name).' + hintDecl(fname, sc), n, fname, sc);
      }
    }
    function vattr(n, cx, exp) {
      const sc = cx.sc;
      const at = n.attr;
      if (at === 'succ' || at === 'pred') {
        const tnm = n.base.k === 'id' ? n.base.name : null;
        const e = tnm ? lookup(sc, tnm) : null;
        if (!n.arg || !e || e.kind !== 'type' || (e.t.k !== 'enum' && e.t.k !== 'int')) throw E('\'' + at + ' is supported as type\'' + at + '(x) on enumeration and integer types.', n);
        const c = vx(n.arg, cx, e.t), f = c.f, et = e.t, d = at === 'succ' ? 1 : -1;
        const lo = et.k === 'enum' ? 0 : et.lo, hi = et.k === 'enum' ? et.lits.length - 1 : et.hi;
        return { t: et, f: () => { const v = f() + d; if (v < lo || v > hi) throw new HdlError('\'' + at + ' went past the end of ' + tname(et) + ' at t = ' + H.fmtTime(R.now) + '.', n.ln, n.col, n.file); return v; } };
      }
      if (at === 'image' || at === 'pos' || at === 'val') {
        // T'image(x)
        const tnm = n.base.k === 'id' ? n.base.name : null;
        if (!n.arg) throw E('\'' + at + ' needs an argument: integer\'image(x).', n);
        const c = vx(n.arg, cx, null);
        const f = c.f, t = c.t;
        if (at === 'image') return { t: T.str, f: () => (t.k === 'bits' && t.bit ? '\'' + H.fmtVal(t, f(), 'bin', 'vhdl') + '\'' : t.k === 'time' ? H.fmtTime(f()) : t.k === 'enum' ? H.fmtVal(t, f(), 'bin', 'vhdl').toLowerCase() : H.fmtVal(t, f(), 'bin', 'vhdl')) };
        const e = tnm ? lookup(sc, tnm) : null;
        if (!e || e.kind !== 'type' || e.t.k !== 'enum') throw E('\'' + at + ' is supported on enumeration types only.', n);
        if (at === 'pos') return { t: T.int, f };
        const et = e.t;
        return { t: et, f: () => { const v = f(); if (!(v >= 0 && v < et.lits.length)) throw new HdlError('\'val(' + v + ') is outside ' + et.raw + '.', n.ln, n.col, n.file); return v; } };
      }
      // attributes of a signal or a type
      let base = null;
      if (n.base.k === 'id') {
        const e = lookup(sc, n.base.name);
        if (!e) throw notDeclared('`' + (n.base.raw || n.base.name) + '` is not declared.', n.base, n.base.name, sc);
        base = e;
      } else throw E('Attributes are supported on names only.', n);
      const t = base.kind === 'sig' ? base.sig.type : base.t;
      switch (at) {
        case 'event': case 'last_value': {
          if (base.kind !== 'sig' || base.sig.kind === 'var') throw E('\'' + at + ' needs a signal.', n);
          const s = base.sig;
          read(cx, s);
          if (at === 'event') return { t: T.bool, f: () => s.ev === R.deltaId };
          return { t: s.type, f: s.isNum ? () => s.la : () => ({ a: s.la, b: s.lb, u: s.lu }) };
        }
        case 'length': case 'high': case 'low': case 'left': case 'right': {
          let v;
          if (t.k === 'bits') v = at === 'length' ? t.w : at === 'high' ? Math.max(t.left, t.right) : at === 'low' ? Math.min(t.left, t.right) : at === 'left' ? t.left : t.right;
          else if (t.k === 'int') v = at === 'high' || at === 'right' ? t.hi : at === 'low' || at === 'left' ? t.lo : t.hi - t.lo + 1;
          else if (t.k === 'enum') {
            if (at === 'length') throw E('\'length is not defined for an enumeration.', n);
            v = at === 'high' || at === 'right' ? t.lits.length - 1 : 0;
            return { t, f: () => v, cst: true };
          } else throw E('\'' + at + ' is not defined for ' + tname(t) + '.', n);
          return { t: T.int, f: () => v, cst: true };
        }
        case 'range': case 'reverse_range': throw E('\'' + at + ' can only be used as the range of a for loop.', n);
        default: throw E('The attribute \'' + at + ' is not supported in this simulator.', n);
      }
    }
    function vagg(n, cx, exp) {
      if (!exp || !isBits(exp) || exp.bit) {
        if (n.items.length && n.items.every((it) => it.k !== 'others' && it.k !== 'named')) throw E('A list in parentheses (a, b) is only supported as a vector value.', n);
        throw E('The size of (others => …) is not known here. Use it in an assignment to a vector, or write the bits out ("0000").', n);
      }
      const w = exp.w, t = Object.assign({}, exp);
      const pos = n.items.filter((it) => it.k !== 'others' && it.k !== 'named');
      const named = n.items.filter((it) => it.k === 'named');
      const others = n.items.find((it) => it.k === 'others');
      const bitT = exp.vk === 'bitv' ? T.bitT : T.logic;
      const elems = new Array(w).fill(null); // by offset
      const elemC = (e) => {
        const c = vx(e, cx, bitT);
        if (!isBits(c.t) || !c.t.bit) throw E('Each element of the aggregate must be a single bit, like \'0\'.', e);
        return c;
      };
      if (pos.length) {
        if (pos.length > w) throw E('Too many elements (' + pos.length + ') for ' + tname(exp) + '.', n);
        pos.forEach((e, k) => { elems[w - 1 - k] = elemC(e); });
      }
      named.forEach((it) => {
        const c = elemC(it.ex);
        const put = (i) => {
          const off = offsetOf(exp, i);
          if (off < 0) throw E('Index ' + i + ' is outside ' + tname(exp) + '.', it);
          if (elems[off]) throw E('Index ' + i + ' is given a value twice in this aggregate.', it);
          elems[off] = c;
        };
        if (it.range) {
          // (7 downto 4 => '1', others => '0')
          const l = constInt(it.range.l, cx.sc, 'An aggregate index'), r = constInt(it.range.r, cx.sc, 'An aggregate index');
          for (let i = Math.min(l, r); i <= Math.max(l, r) && i - Math.min(l, r) < 64; i++) if (it.range.dir === 'to' ? l <= r : l >= r) put(i);
        } else put(constInt(it.name, cx.sc, 'An aggregate index'));
      });
      const oc = others ? elemC(others.ex) : null;
      if (!oc && elems.some((x) => !x)) throw E('This aggregate does not give every bit a value: add others => \'0\'.', n);
      const fs = elems.map((c) => (c || oc).f);
      const cst = elems.every((c) => (c || oc).cst);
      const f = () => {
        let a = 0, b = 0, u = 0;
        for (let k = 0; k < w; k++) {
          const v = fs[k]();
          const p = 2 ** k;
          a += (v.a & 1) * p; b += (v.b & 1) * p; u += (v.u & 1) * p;
        }
        return { a, b, u };
      };
      if (cst) { const v = f(); return { t, f: () => v, cst: true }; }
      return { t, f };
    }
    function vun(n, cx, exp) {
      if (n.op === 'not') {
        const c = vx(n.a, cx, exp);
        if (c.t.k === 'bool') { const f = c.f; return { t: T.bool, f: () => !f(), cst: c.cst }; }
        // not "0101" with no type from the context: a std_logic_vector literal
        const cc = c.lit === 'str' && !isBits(c.t) && !(exp && isBits(exp)) && /^[01XZUHLW\-]+$/i.test(c.s) ? coerceLit(c, vec('slv', c.s.length - 1, 0), n.a) : coerceLit(c, exp, n.a);
        asBits(cc, n.a, 'The operand of not');
        const f = cc.f, w = cc.t.w;
        return { t: cc.t, f: () => V.not(f(), w), cst: cc.cst };
      }
      if (n.op === '-' || n.op === '+' || n.op === 'abs') {
        const c = vx(n.a, cx, exp);
        const f = c.f;
        if (c.t.k === 'int' || c.t.k === 'time') {
          const g = n.op === '-' ? () => -f() : n.op === 'abs' ? () => Math.abs(f()) : f;
          return { t: c.t, f: g, cst: c.cst, lit: c.lit };
        }
        if (isBits(c.t) && c.t.vk === 'sgn') {
          const w = c.t.w;
          const g = n.op === '+' ? f : (n.op === '-' ? () => { const v = f(); return v.b ? V.x(w) : V.n(-v.a, w); } : () => { const v = f(); if (v.b) return V.x(w); const s = V.num(v, w, true); return V.n(Math.abs(s), w); });
          return { t: c.t, f: g, cst: c.cst };
        }
        throw E('Unary ' + n.op + ' needs an integer or a signed value; ' + tname(c.t) + ' has none.', n);
      }
      if (n.op[0] === 'r') {
        // VHDL-2008 reduction: and v
        const c = asBits(vx(n.a, cx, null), n.a);
        const op = n.op.slice(1), f = c.f, w = c.t.w;
        return { t: T.logic, f: () => reduce(op, f(), w), cst: c.cst };
      }
      throw E('Unsupported operator ' + n.op + '.', n);
    }
    function reduce(op, v, w) {
      const m = MASK(w);
      let r;
      if (op === 'and' || op === 'nand' || op === '&' || op === '~&') r = u32(v.a & ~v.b & m) === m ? 1 : ((~v.a & ~v.b & m) ? 0 : -1);
      else if (op === 'or' || op === 'nor' || op === '|' || op === '~|') r = (v.a & ~v.b & m) ? 1 : (v.b & m) ? -1 : 0;
      else {
        if (v.b & m) r = -1;
        else { let x = v.a & m, p = 0; while (x) { p ^= x & 1; x >>>= 1; } r = p; }
      }
      if (op === 'nand' || op === 'nor' || op === 'xnor' || op[0] === '~') r = r < 0 ? r : 1 - r;
      if (r < 0 && (v.u & m)) return { a: 1, b: 1, u: 1 }; // VHDL: an unknown result is 'U' when a 'U' took part
      return tri(r);
    }
    function sameWidth(a, b, op, n) {
      if (a.t.w !== b.t.w) throw E('The two sides of `' + op + '` have different widths (' + a.t.w + ' and ' + b.t.w + ' bits). VHDL needs them equal.', n);
    }
    function vbin(n, cx, exp) {
      const op = n.op;
      // compile both sides; string/aggregate literals take the type of the other side
      let a = vx(n.a, cx, ['and', 'or', 'nand', 'nor', 'xor', 'xnor'].includes(op) ? exp : null);
      // (in a concatenation each side has its own size, so the left side says nothing about the right)
      let b = vx(n.b, cx, op === '&' ? null : isBits(a.t) && !a.lit ? a.t : (['and', 'or', 'nand', 'nor', 'xor', 'xnor'].includes(op) ? exp : null));
      if (a.lit === 'str' && isBits(b.t) && !b.lit) a = coerceLit(a, b.t, n.a);
      if (b.lit === 'str' && isBits(a.t)) b = coerceLit(b, a.t, n.b);
      if (n.b.k === 'agg' || n.a.k === 'agg') { /* handled by exp */ }
      const fa = a.f, fb = b.f;
      const cst = a.cst && b.cst;
      const ta = a.t, tb = b.t;
      const both = (k) => ta.k === k && tb.k === k;
      switch (op) {
        case 'and': case 'or': case 'nand': case 'nor': case 'xor': case 'xnor': {
          if (both('bool')) {
            const g = { and: (x, y) => x && y, or: (x, y) => x || y, nand: (x, y) => !(x && y), nor: (x, y) => !(x || y), xor: (x, y) => x !== y, xnor: (x, y) => x === y }[op];
            return { t: T.bool, f: () => g(!!fa(), !!fb()), cst };
          }
          if (isBits(ta) && isBits(tb)) {
            if (!!ta.bit !== !!tb.bit) throw E('`' + op + '` mixes a single bit and a vector; VHDL needs both the same.', n);
            sameWidth(a, b, op, n);
            if (!ta.bit && !tb.bit && ta.vk !== tb.vk && !a.lit && !b.lit) throw E('`' + op + '` mixes ' + vkWord[ta.vk] + ' and ' + vkWord[tb.vk] + '; convert one side first.', n);
            const w = ta.w;
            const base = op === 'and' || op === 'nand' ? V.and : op === 'or' || op === 'nor' ? V.or : V.xor;
            const inv = op === 'nand' || op === 'nor' || op === 'xnor';
            return { t: ta.vk === 'slv' || ta.bit ? ta : (a.lit ? tb : ta), f: inv ? () => V.not(base(fa(), fb(), w), w) : () => base(fa(), fb(), w), cst };
          }
          if ((ta.k === 'bool' && isBits(tb)) || (isBits(ta) && tb.k === 'bool')) throw E('`' + op + '` mixes a boolean and a std_logic value. Compare the std_logic first: (s = \'1\').', n);
          throw E('`' + op + '` is not defined for ' + tname(ta) + ' and ' + tname(tb) + '.', n);
        }
        case '=': case '/=': case '<': case '<=': case '>': case '>=': {
          const cmp = vcompare(a, b, op, n);
          return { t: T.bool, f: cmp, cst };
        }
        case '+': case '-': case '*': case '/': case 'mod': case 'rem': case '**':
          return varith(a, b, op, n, cst);
        case '&': {
          // string concatenation (report messages) or vector concatenation
          const litBits = (c, node) => coerceLit(c, vec('slv', c.s.length - 1, 0), node);
          if (a.lit === 'str' && !isBits(ta) && (isBits(tb) || (b.lit === 'str' && isBits(exp)))) return vbin(Object.assign({}, n, { a: { k: 'str', s: a.s, bits: true, ln: n.a.ln, col: n.a.col, file: n.a.file } }), cx, exp);
          if (b.lit === 'str' && !isBits(tb) && isBits(ta)) return vbin(Object.assign({}, n, { b: { k: 'str', s: b.s, bits: true, ln: n.b.ln, col: n.b.col, file: n.b.file } }), cx, exp);
          void litBits;
          if (ta.k === 'str' || tb.k === 'str') {
            const sa = ta.k === 'str' ? fa : null, sb = tb.k === 'str' ? fb : null;
            if (!sa || !sb) {
              const other = sa ? tb : ta;
              throw E('`&` joins two strings here, but one side is ' + tname(other) + ': convert it with ' + (other.k === 'int' ? 'integer\'image(x)' : 'to_string(x)') + '.', n);
            }
            // two literals joined ("1000" & "0") still count as one literal, so a vector next to them can take them as bits
            if (a.lit === 'str' && b.lit === 'str' && a.s != null && b.s != null) return { t: T.str, f: () => a.s + b.s, cst: true, lit: 'str', s: a.s + b.s };
            return { t: T.str, f: () => String(sa()) + String(sb()), cst };
          }
          if (!isBits(ta) || !isBits(tb)) throw E('`&` concatenates bits and vectors, not ' + tname(isBits(ta) ? tb : ta) + '.', n);
          const w = ta.w + tb.w;
          if (w > 32) throw E('Vectors wider than 32 bits are not supported in this simulator.', n);
          let vk = exp && isBits(exp) && !exp.bit ? exp.vk : (!ta.bit ? ta.vk : !tb.bit ? tb.vk : 'slv');
          if (vk === 'logic' || vk === 'bit') vk = 'slv';
          const wb = tb.w, sh = 2 ** wb;
          return { t: vec(vk, w - 1, 0), f: () => { const x = fa(), y = fb(); return { a: x.a * sh + y.a, b: x.b * sh + y.b, u: x.u * sh + y.u }; }, cst };
        }
        case 'sll': case 'srl': case 'sla': case 'sra': case 'rol': case 'ror': {
          if (!isBits(ta) || ta.bit) throw E('`' + op + '` shifts a vector.', n);
          if (tb.k !== 'int') throw E('The shift amount must be an integer.', n.b);
          const W = ta.w;
          if ((op === 'sla' || op === 'sra') && ta.vk === 'slv') throw E('`' + op + '` is not defined for std_logic_vector: use sll or srl, or convert to signed(…) for an arithmetic shift.', n);
          const shl = (v, k) => fixMask(shiftPlanes(v, k, W, true), W);
          const shr = (v, k) => shiftPlanes(v, k, W, false);
          // arithmetic shifts: signed copies its sign bit (sra); unsigned shifts in zeros; bit_vector repeats its end bit
          const ar = ta.vk === 'sgn' || ta.vk === 'bitv' ? (v, k) => sar(v, k, W) : shr;
          const al = ta.vk === 'bitv' ? (v, k) => { const r = shl(v, k); const fill = MASK(Math.min(k, W)); return { a: u32(r.a | ((v.a & 1) ? fill : 0)), b: r.b, u: r.u }; } : shl;
          const pair = { sll: [shl, shr], srl: [shr, shl], sla: [al, ar], sra: [ar, al], rol: [(v, k) => rot(v, k, W, true), (v, k) => rot(v, k, W, false)], ror: [(v, k) => rot(v, k, W, false), (v, k) => rot(v, k, W, true)] }[op];
          // a negative count shifts the other way
          return { t: ta, f: () => { const k = fb(); return k < 0 ? pair[1](fa(), -k) : pair[0](fa(), k); }, cst };
        }
        default: throw E('The operator `' + op + '` is not supported here.', n);
      }
    }
    function numericKind(t, uses) {
      if (t.k === 'int') return 'int';
      if (t.k === 'time') return 'time';
      if (isBits(t)) {
        if (t.vk === 'uns') return 'uns';
        if (t.vk === 'sgn') return 'sgn';
        if (t.vk === 'slv' && uses && uses.std_logic_unsigned) return 'uns';
      }
      return null;
    }
    function vcompare(a, b, op, n) {
      const ta = a.t, tb = b.t, fa = a.f, fb = b.f;
      const pick = { '=': (x) => x === 0, '/=': (x) => x !== 0, '<': (x) => x < 0, '<=': (x) => x <= 0, '>': (x) => x > 0, '>=': (x) => x >= 0 }[op];
      const eqOnly = op === '=' || op === '/=';
      if ((ta.k === 'int' && tb.k === 'int') || (ta.k === 'time' && tb.k === 'time')) return () => { const x = fa(), y = fb(); return pick(x < y ? -1 : x > y ? 1 : 0); };
      if (ta.k === 'bool' && tb.k === 'bool') {
        if (!eqOnly) throw E('Booleans can only be compared with = and /=.', n);
        return () => pick(!!fa() === !!fb() ? 0 : 1);
      }
      if (ta.k === 'enum' && tb.k === 'enum') {
        if (ta !== tb) throw E('These are values of two different types (' + tname(ta) + ' and ' + tname(tb) + ').', n);
        return () => { const x = fa(), y = fb(); return pick(x < y ? -1 : x > y ? 1 : 0); };
      }
      const ka = numericKind(ta, curCx), kb = numericKind(tb, curCx);
      // numeric_std comparisons: unsigned/signed with each other's kind or with integers
      if ((ka === 'uns' || ka === 'sgn' || kb === 'uns' || kb === 'sgn') && isBits(ta) !== isBits(tb) ? true : (ka === 'uns' || ka === 'sgn') && (kb === 'uns' || kb === 'sgn')) {
        if (ta.k !== 'int' && tb.k !== 'int' && !(ka && kb)) throw E('Cannot compare ' + tname(ta) + ' with ' + tname(tb) + '.', n);
        if ((ta.k === 'int' && !(kb === 'uns' || kb === 'sgn')) || (tb.k === 'int' && !(ka === 'uns' || ka === 'sgn'))) {
          throw E('Cannot compare ' + tname(ta) + ' with ' + tname(tb) + ': use unsigned(…) or to_integer(…).', n);
        }
        const sa = ka === 'sgn', sb = kb === 'sgn';
        const wa = ta.w, wb = tb.w;
        return () => {
          const x = fa(), y = fb();
          const nx = typeof x === 'number' ? x : V.num(x, wa, sa);
          const ny = typeof y === 'number' ? y : V.num(y, wb, sb);
          if (nx == null || ny == null) return op === '/='; // metavalue: numeric_std returns false ("/=" returns true)
          return pick(nx < ny ? -1 : nx > ny ? 1 : 0);
        };
      }
      if (isBits(ta) && isBits(tb)) {
        if (!!ta.bit !== !!tb.bit) throw E('Cannot compare a single bit with a vector (' + tname(ta) + ' and ' + tname(tb) + ').', n);
        if (!ta.bit && ta.vk !== tb.vk && !a.lit && !b.lit) throw E('Cannot compare ' + vkWord[ta.vk] + ' with ' + vkWord[tb.vk] + ' directly: convert one side.', n);
        if (eqOnly) {
          if (ta.w !== tb.w) return () => pick(1); // different lengths are never equal
          return () => { const x = fa(), y = fb(); return pick(x.a === y.a && x.b === y.b && x.u === y.u ? 0 : 1); };
        }
        // std_logic(_vector) ordering is VHDL's predefined one: element by element from the left, by the
        // position of each value in the type (U < X < 0 < 1 < Z); a shorter vector that matches so far is less
        const wa = ta.w, wb = tb.w;
        const rank = (v, i) => { const a1 = Math.floor(v.a / 2 ** i) & 1, b1 = Math.floor(v.b / 2 ** i) & 1; return !b1 ? 2 + a1 : !a1 ? 4 : (Math.floor(v.u / 2 ** i) & 1) ? 0 : 1; };
        return () => {
          const x = fa(), y = fb();
          for (let k = 0; k < Math.min(wa, wb); k++) {
            const rx = rank(x, wa - 1 - k), ry = rank(y, wb - 1 - k);
            if (rx !== ry) return pick(rx < ry ? -1 : 1);
          }
          return pick(wa < wb ? -1 : wa > wb ? 1 : 0);
        };
      }
      if (isBits(ta) && tb.k === 'int' || isBits(tb) && ta.k === 'int') {
        const v = isBits(ta) ? ta : tb;
        throw E('Cannot compare ' + tname(v) + ' with an integer' + (v.bit ? ': compare with \'0\' or \'1\'' : v.vk === 'slv' ? ': convert with unsigned(…), or compare with a bit string like "0101"' : '') + '.', n);
      }
      if ((isBits(ta) && ta.bit && b.lit === 'str') || (isBits(tb) && tb.bit && a.lit === 'str')) throw E('std_logic is a single bit: compare it with \'1\' in single quotes, not with a string in double quotes.', n);
      throw E('Cannot compare ' + tname(ta) + ' with ' + tname(tb) + '.', n);
    }
    let curCx = null; // the ieee packages in use where the current code is compiled
    function varith(a, b, op, n, cst) {
      const ta = a.t, tb = b.t, fa = a.f, fb = b.f;
      const ka = numericKind(ta, curCx), kb = numericKind(tb, curCx);
      if (ka === 'int' && kb === 'int') {
        const g = {
          '+': (x, y) => x + y, '-': (x, y) => x - y, '*': (x, y) => x * y, '**': (x, y) => x ** y,
          '/': (x, y) => { if (y === 0) throw new HdlError('Division by zero at t = ' + H.fmtTime(R.now) + '.', n.ln, n.col, n.file); return Math.trunc(x / y); },
          mod: (x, y) => { if (y === 0) throw new HdlError('mod by zero.', n.ln, n.col, n.file); const r = x % y; return r && (r < 0) !== (y < 0) ? r + y : r; },
          rem: (x, y) => { if (y === 0) throw new HdlError('rem by zero.', n.ln, n.col, n.file); return x % y; },
        }[op];
        return { t: T.int, f: () => { const r = g(fa(), fb()); if (r > 2147483647 || r < -2147483648) throw new HdlError('Integer overflow (' + r + ') at t = ' + H.fmtTime(R.now) + '.', n.ln, n.col, n.file); return r; }, cst, lit: a.lit && b.lit ? 'int' : undefined };
      }
      if (ka === 'time' || kb === 'time') {
        if (ka === 'time' && kb === 'time') {
          if (op === '+') return { t: T.time, f: () => fa() + fb(), cst };
          if (op === '-') return { t: T.time, f: () => fa() - fb(), cst };
          if (op === '/') return { t: T.int, f: () => Math.trunc(fa() / fb()), cst };
        }
        if (ka === 'time' && kb === 'int' && (op === '*' || op === '/')) return { t: T.time, f: op === '*' ? () => fa() * fb() : () => Math.round(fa() / fb()), cst };
        if (ka === 'int' && kb === 'time' && op === '*') return { t: T.time, f: () => fa() * fb(), cst };
        throw E('`' + op + '` is not defined for ' + tname(ta) + ' and ' + tname(tb) + '.', n);
      }
      const vecK = (k) => k === 'uns' || k === 'sgn';
      if (vecK(ka) || vecK(kb)) {
        if (op === '**') throw E('`**` is only supported on integers.', n);
        if (vecK(ka) && vecK(kb) && ka !== kb) throw E('`' + op + '` mixes unsigned and signed; convert one side.', n);
        if ((vecK(ka) && !kb) || (vecK(kb) && !ka)) {
          const o = vecK(ka) ? tb : ta;
          throw E('`' + op + '` is not defined between ' + tname(vecK(ka) ? ta : tb) + ' and ' + tname(o) + (o.vk === 'slv' ? ': convert the std_logic_vector with unsigned(…)' : o.bit ? '' : '') + '.', n);
        }
        const sg = ka === 'sgn' || kb === 'sgn';
        const vt = vecK(ka) ? ta : tb;
        let W;
        if (vecK(ka) && vecK(kb)) W = op === '*' ? ta.w + tb.w : (op === '/' || op === 'mod' || op === 'rem') ? (op === '/' ? ta.w : tb.w) : Math.max(ta.w, tb.w);
        else W = op === '*' ? 2 * vt.w : vt.w;
        if (W > 32) throw E('The result of `' + op + '` would be ' + W + ' bits wide; this simulator supports up to 32.', n);
        const wa = isBits(ta) ? ta.w : 0, wb = isBits(tb) ? tb.w : 0;
        const toN = (x, w, isInt) => (isInt ? x : V.num(x, w, sg));
        const ia = ta.k === 'int', ib = tb.k === 'int';
        const g = {
          '+': (x, y) => x + y, '-': (x, y) => x - y, '*': (x, y) => x * y,
          '/': (x, y) => (y === 0 ? null : Math.trunc(x / y)),
          mod: (x, y) => (y === 0 ? null : ((x % y) + y) % y),
          rem: (x, y) => (y === 0 ? null : x % y),
        }[op];
        const t = vec(vt.vk, W - 1, 0);
        return {
          t,
          f: () => {
            let x = toN(fa(), wa, ia), y = toN(fb(), wb, ib);
            // vector / integer where the integer needs more bits than the vector: numeric_std returns 0
            if (ib && op === '/' && y != null && (sg ? (y >= 2 ** (W - 1) || y < -(2 ** (W - 1))) : y >= 2 ** W)) return V.n(0, W);
            if (x == null || y == null) return V.x(W);
            if (op === '*' && (ia || ib)) {
              // numeric_std converts the integer to the width of the vector first
              if (ia) x = V.num(V.n(x, wb), wb, sg); else y = V.num(V.n(y, wa), wa, sg);
            }
            const r = g(x, y);
            if (r == null) return V.x(W);
            if (sg && (ia || ib) && op !== '+' && op !== '-' && op !== '*') {
              // signed / mod rem with an integer that needs more bits than the vector: numeric_std works at the
              // larger size, then keeps the sign bit and the low W − 1 bits
              const lowM = 2 ** (W - 1);
              return { a: (((r % lowM) + lowM) % lowM) + (r < 0 ? lowM : 0), b: 0, u: 0 };
            }
            if (op === '*') {
              // exact low bits of the product
              const big = BigInt(Math.trunc(x)) * BigInt(Math.trunc(y));
              return { a: Number(BigInt.asUintN(W, big)), b: 0, u: 0 };
            }
            return V.n(r, W);
          },
          cst,
        };
      }
      if (isBits(ta) || isBits(tb)) {
        const v = isBits(ta) ? ta : tb;
        throw E('`' + op + '` is not defined for ' + tname(v) + (v.vk === 'slv' ? ': do arithmetic on unsigned or signed (ieee.numeric_std), e.g. std_logic_vector(unsigned(a) + 1)' : v.bit ? ': std_logic is not a number' : '') + '.', n);
      }
      throw E('`' + op + '` is not defined for ' + tname(ta) + ' and ' + tname(tb) + '.', n);
    }
    /** VHDL condition → () => boolean */
    function vcond(n, cx) {
      const c = vx(n, cx, T.bool);
      if (c.t.k === 'bool') { const f = c.f; return () => !!f(); }
      if (isBits(c.t) && c.t.bit) {
        const f = c.f;
        return () => { const v = f(); return !(v.b & 1) && !!(v.a & 1); };
      }
      throw E('This condition is ' + tname(c.t) + ', not a boolean. Compare it, for example ' + (isBits(c.t) ? 'x = "0000"' : 'x = 0') + '.', n);
    }
    /** VHDL: check that value c fits target type tt; returns a compatible compiled value. */
    function vassignable(tt, c, n, what) {
      const vt = c.t;
      if (tt.k === 'bits') {
        if (!isBits(vt)) {
          if (vt.k === 'int') throw E('Cannot assign an integer to ' + what + ' (' + tname(tt) + ')' + (tt.bit ? ': use \'0\' or \'1\'.' : tt.vk === 'uns' || tt.vk === 'sgn' ? ': use to_' + (tt.vk === 'uns' ? 'unsigned' : 'signed') + '(value, ' + tt.w + ').' : ': use std_logic_vector(to_unsigned(value, ' + tt.w + ')).'), n);
          if (vt.k === 'bool') throw E('Cannot assign a boolean to ' + what + ' (' + tname(tt) + '). Use if … then … else, or \'1\' / \'0\'.', n);
          throw E('Cannot assign ' + tname(vt) + ' to ' + what + ' (' + tname(tt) + ').', n);
        }
        if (!!tt.bit !== !!vt.bit) throw E(tt.bit ? 'Cannot assign a ' + vt.w + '-bit vector to the single bit ' + what + ' (std_logic). Pick one bit, like x(0).' : 'Cannot assign a single bit to ' + what + ' (' + tname(tt) + '): write (others => \'1\') or a bit string.', n);
        if (tt.w !== vt.w) throw E('Width mismatch: ' + what + ' is ' + tt.w + ' bit' + (tt.w > 1 ? 's' : '') + ' (' + tname(tt) + ') but the value is ' + vt.w + ' bits.' + (vt.w === tt.w + 1 ? ' (A carry bit too many?)' : ''), n);
        if (!tt.bit && tt.vk !== vt.vk && !c.lit) {
          const conv = tt.vk === 'slv' ? 'std_logic_vector(…)' : tt.vk === 'uns' ? 'unsigned(…)' : tt.vk === 'sgn' ? 'signed(…)' : vkWord[tt.vk] + '(…)';
          throw E('Type mismatch: ' + what + ' is ' + vkWord[tt.vk] + ' but the value is ' + vkWord[vt.vk] + '. Convert it with ' + conv + '.', n);
        }
        return c;
      }
      if (tt.k === 'int') {
        if (vt.k !== 'int') throw E('Cannot assign ' + tname(vt) + ' to the integer ' + what + (isBits(vt) && !vt.bit ? ': use to_integer(…)' : '') + '.', n);
        const f = c.f, lo = tt.lo, hi = tt.hi;
        return { t: tt, f: () => { const v = f(); if (v < lo || v > hi) throw new HdlError('Value ' + v + ' is out of the range ' + lo + ' to ' + hi + ' of ' + what + ' at t = ' + H.fmtTime(R.now) + '.', n.ln, n.col, n.file); return v; }, cst: c.cst };
      }
      if (tt.k === 'enum') {
        if (vt !== tt) throw E('Cannot assign ' + tname(vt) + ' to ' + what + ' (' + tname(tt) + ').', n);
        return c;
      }
      if (tt.k !== vt.k) throw E('Cannot assign ' + tname(vt) + ' to ' + what + ' (' + tname(tt) + ').', n);
      return c;
    }

    /* ============================================================ Verilog expressions */
    // analysis → {w, s, cst, build(W, S) → () => value}
    function wa(n, cx) {
      const sc = cx.sc;
      switch (n.k) {
        case 'num': {
          const w = n.w || 32, s = !!n.signed;
          const v = { a: n.a, b: n.b, u: 0 };
          return { w, s, cst: true, unsized: !n.w, build: (W, S) => { const r = V.resize(v, w, W, S && s); return () => r; } };
        }
        case 'real': throw E('Real numbers like ' + n.v + ' are only allowed as delays (#2.5).', n);
        case 'str': {
          if (n.s.length > 4) throw E('Strings are only supported in $display and $write.', n);
          let a = 0;
          for (const ch of n.s) a = a * 256 + (ch.charCodeAt(0) & 255);
          const w = Math.max(8, 8 * n.s.length);
          return { w, s: false, cst: true, build: (W) => { const r = V.resize({ a, b: 0, u: 0 }, w, W, false); return () => r; } };
        }
        case 'id': {
          const e = lookup(sc, n.name);
          if (!e) throw notDeclared('`' + n.name + '` is not declared.' + hintDecl(n.name, sc), n, n.name, sc);
          if (e.kind === 'sig') {
            const s = e.sig;
            read(cx, s);
            const w = s.width, sg = !!s.type.signed;
            return { w, s: sg, sig: s, build: (W, S) => (W === w ? () => ({ a: s.a, b: s.b, u: s.u }) : () => V.resize({ a: s.a, b: s.b, u: s.u }, w, W, S && sg)) };
          }
          if (e.kind === 'const') {
            const v = e.v, w = e.w, sg = e.s;
            return { w, s: sg, cst: true, build: (W, S) => { const r = V.resize(v, w, W, S && sg); return () => r; } };
          }
          throw E('`' + n.name + '` cannot be used as a value.', n);
        }
        case 'idx': {
          const b = wa(n.base, cx);
          const i = wa(n.i, cx);
          const fb = b.build(b.w, b.s), fi = i.build(i.w, i.s);
          const bt = b.sig ? b.sig.type : vlog(b.w, false);
          const iw = i.w;
          return {
            w: 1, s: false, cst: b.cst && i.cst,
            build: (W) => () => {
              const iv = fi();
              if (iv.b) return W === 1 ? X1 : V.resize(X1, 1, W, false);
              const idx = V.num(iv, iw, i.s);
              const off = offsetOf(bt, idx);
              if (off < 0) return V.resize(X1, 1, W, false);
              const v = fb();
              const d = 2 ** off;
              return { a: Math.floor(v.a / d) & 1, b: Math.floor(v.b / d) & 1, u: 0 };
            },
          };
        }
        case 'slice': {
          const b = wa(n.base, cx);
          if (!b.sig && !b.cst) throw E('Part-selects are supported on signal names.', n);
          const bt = b.sig ? b.sig.type : vlog(b.w, false);
          const l = constInt(n.l, sc, 'A part-select bound'), r = constInt(n.r, sc, 'A part-select bound');
          if ((bt.left >= bt.right) !== (l >= r) && l !== r) throw E('This part-select [' + l + ':' + r + '] runs the other way from the declaration [' + bt.left + ':' + bt.right + '].', n);
          const ol = offsetOf(bt, l), or = offsetOf(bt, r);
          if (ol < 0 || or < 0) throw E('Part-select [' + l + ':' + r + '] is outside the range [' + bt.left + ':' + bt.right + '].', n);
          const lo = Math.min(ol, or), w = Math.abs(l - r) + 1;
          const fb = b.build(b.w, b.s), m = MASK(w), d = 2 ** lo;
          return { w, s: false, cst: b.cst, build: (W) => () => { const v = fb(); return { a: (Math.floor(v.a / d) & m) >>> 0, b: (Math.floor(v.b / d) & m) >>> 0, u: 0 }; } };
        }
        case 'islice': {
          const b = wa(n.base, cx);
          const bt = b.sig ? b.sig.type : vlog(b.w, false);
          const w = constInt(n.wd, sc, 'The width of an indexed part-select');
          const at = wa(n.at, cx);
          const fb = b.build(b.w, b.s), fat = at.build(at.w, at.s), m = MASK(w), up = n.up, aw = at.w;
          return {
            w, s: false,
            build: () => () => {
              const av = fat();
              if (av.b) return V.x(w);
              const base = V.num(av, aw, false);
              const lsbIdx = up ? base : base - w + 1;
              const o1 = offsetOf(bt, lsbIdx), o2 = offsetOf(bt, lsbIdx + w - 1);
              const v = fb();
              if (o1 < 0 || o2 < 0) {
                // partly (or wholly) outside the vector: the bits outside read as x
                let ra = 0, rb = 0;
                for (let k = 0; k < w; k++) {
                  const o = offsetOf(bt, bt.left >= bt.right ? lsbIdx + k : lsbIdx + w - 1 - k);
                  const p2 = 2 ** k;
                  if (o < 0) { ra += p2; rb += p2; } else { ra += (Math.floor(v.a / 2 ** o) & 1) * p2; rb += (Math.floor(v.b / 2 ** o) & 1) * p2; }
                }
                return { a: ra, b: rb, u: 0 };
              }
              const d = 2 ** Math.min(o1, o2);
              return { a: (Math.floor(v.a / d) & m) >>> 0, b: (Math.floor(v.b / d) & m) >>> 0, u: 0 };
            },
          };
        }
        case 'un': {
          const op = n.op;
          const a = wa(n.a, cx);
          if (op === '+' || op === '-' || op === '~') {
            return {
              w: a.w, s: a.s, cst: a.cst,
              build: (W, S) => {
                const f = a.build(W, S);
                if (op === '+') return f;
                if (op === '~') return () => V.not(f(), W);
                return () => { const v = f(); return v.b ? V.x(W) : V.n(-v.a, W); };
              },
            };
          }
          if (op === '!') {
            const f = a.build(a.w, a.s);
            return { w: 1, s: false, cst: a.cst, build: (W) => () => V.resize(tri(((r) => (r < 0 ? -1 : 1 - r))(truth(f()))), 1, W, false) };
          }
          // reductions
          const f = a.build(a.w, a.s), aw = a.w;
          return { w: 1, s: false, cst: a.cst, build: (W) => () => V.resize(reduce(op, f(), aw), 1, W, false) };
        }
        case 'bin': return wbin(n, cx);
        case 'tern': {
          const c = wa(n.c, cx), a = wa(n.a, cx), b = wa(n.b, cx);
          const fc = c.build(c.w, c.s);
          const w = Math.max(a.w, b.w), s = a.s && b.s;
          return {
            w, s, cst: c.cst && a.cst && b.cst,
            build: (W, S) => {
              const fa = a.build(W, S), fb = b.build(W, S);
              return () => {
                const r = truth(fc());
                if (r === 1) return fa();
                if (r === 0) return fb();
                const x = fa(), y = fb();
                const same = ~(x.a ^ y.a) & ~x.b & ~y.b & MASK(W);
                const bad = u32(MASK(W) & ~same);
                return { a: u32((x.a & same) | bad), b: bad, u: 0 };
              };
            },
          };
        }
        case 'cat': {
          const ps = n.parts.map((p) => {
            const a = wa(p, cx);
            if (a.unsized) throw E('Unsized numbers like ' + (p.text || '1') + ' cannot be concatenated: give them a size, like 1\'b1.', p);
            return a;
          });
          const w = ps.reduce((x, p) => x + p.w, 0);
          if (w > 32) throw E('This concatenation is ' + w + ' bits wide; this simulator supports up to 32.', n);
          const fs = ps.map((p) => p.build(p.w, p.s));
          const ws = ps.map((p) => p.w);
          return {
            w, s: false, cst: ps.every((p) => p.cst),
            build: (W) => () => {
              let a = 0, b = 0;
              for (let k = 0; k < fs.length; k++) { const v = fs[k](); const m = 2 ** ws[k]; a = a * m + v.a; b = b * m + v.b; }
              return { a, b, u: 0 };
            },
          };
        }
        case 'rep': {
          const cnt = constInt(n.n, sc, 'A replication count');
          if (cnt < 1) throw E('A replication count must be at least 1.', n);
          const inner = wa({ k: 'cat', parts: n.parts, ln: n.ln, col: n.col, file: n.file }, cx);
          const w = inner.w * cnt;
          if (w > 32) throw E('This replication is ' + w + ' bits wide; this simulator supports up to 32.', n);
          const f = inner.build(inner.w, false), iw = inner.w;
          return { w, s: false, cst: inner.cst, build: () => () => { const v = f(); let a = 0, b = 0; const m = 2 ** iw; for (let k = 0; k < cnt; k++) { a = a * m + v.a; b = b * m + v.b; } return { a, b, u: 0 }; } };
        }
        case 'sysf': return wsysf(n, cx);
        default: throw E('This kind of expression is not supported here.', n);
      }
    }
    function wsysf(n, cx) {
      const sc = cx.sc;
      const nm = n.name;
      switch (nm) {
        case '$time': case '$stime': case '$realtime': {
          const unit = sc.ts.unit;
          return { w: 32, s: false, build: (W) => () => V.n(Math.round(R.now / unit), W) };
        }
        case '$random': {
          if (n.args.length > 1) throw E('$random takes at most one argument: a seed variable.', n);
          if (!n.args.length) return { w: 32, s: true, build: (W) => () => V.resize({ a: H.verilogRandom(R.vseed) >>> 0, b: 0, u: 0 }, 32, W, true) };
          // $random(seed): reads the seed variable and writes the next seed back into it at once
          const an = n.args[0];
          const e = an.k === 'id' ? lookup(sc, an.name) : null;
          if (!e || e.kind !== 'sig' || (e.net !== 'reg' && e.net !== 'integer')) throw E('The seed of $random must be a reg or integer variable, e.g. integer seed = 1; … $random(seed).', an);
          const sg = e.sig, sw = sg.width;
          sg.writers++;
          return {
            w: 32, s: true,
            build: (W) => () => {
              const S = { v: sg.b ? 0 : sg.a | 0 };
              const r = H.verilogRandom(S);
              H._write(sg, -1, MASK(sw), u32(S.v) & MASK(sw), 0, 0);
              return V.resize({ a: r >>> 0, b: 0, u: 0 }, 32, W, true);
            },
          };
        }
        case '$urandom': return { w: 32, s: false, build: (W) => () => V.n(R.rand(), W) };
        case '$urandom_range': {
          if (n.args.length < 1 || n.args.length > 2) throw E('$urandom_range(max) or $urandom_range(max, min).', n);
          const hi = wa(n.args[0], cx), lo = n.args[1] ? wa(n.args[1], cx) : null;
          const fh = hi.build(hi.w, false), fl = lo ? lo.build(lo.w, false) : () => ZERO;
          return { w: 32, s: false, build: (W) => () => { let a = fh().a, b = fl().a; if (a < b) [a, b] = [b, a]; return V.n(b + (R.rand() % (a - b + 1)), W); } };
        }
        case '$signed': case '$unsigned': {
          if (n.args.length !== 1) throw E(nm + ' takes one argument.', n);
          const a = wa(n.args[0], cx);
          const sg = nm === '$signed';
          return { w: a.w, s: sg, cst: a.cst, build: (W, S) => { const f = a.build(a.w, a.s), aw = a.w; return () => V.resize(f(), aw, W, S && sg); } };
        }
        case '$bits': {
          if (n.args.length !== 1 || !n.args[0]) throw E('$bits takes one argument: a signal or an expression.', n);
          const bw = wa(n.args[0], { sc, reads: null }).w;
          return { w: 32, s: false, cst: true, build: (W) => () => V.n(bw, W) };
        }
        case '$clog2': {
          const v = constInt(n.args[0], sc, 'The argument of $clog2');
          let r = 0;
          while (2 ** r < v) r++;
          return { w: 32, s: true, cst: true, build: (W) => () => V.n(r, W) };
        }
        default:
          throw E('The system function ' + nm + ' is not supported in this simulator.', n);
      }
    }
    function wbin(n, cx) {
      const op = n.op;
      const a = wa(n.a, cx), b = wa(n.b, cx);
      const cst = a.cst && b.cst;
      if (['+', '-', '*', '/', '%', '&', '|', '^', '~^'].includes(op)) {
        const w = Math.max(a.w, b.w), s = a.s && b.s;
        return {
          w, s, cst,
          build: (W, S) => {
            const fa = a.build(W, S), fb = b.build(W, S);
            const m = MASK(W);
            switch (op) {
              case '&': return () => V.and(fa(), fb(), W);
              case '|': return () => V.or(fa(), fb(), W);
              case '^': return () => V.xor(fa(), fb(), W);
              case '~^': return () => V.not(V.xor(fa(), fb(), W), W);
              case '+': return () => { const x = fa(), y = fb(); return x.b || y.b ? V.x(W) : { a: u32(u32((x.a + y.a) % 4294967296) & m), b: 0, u: 0 }; };
              case '-': return () => { const x = fa(), y = fb(); return x.b || y.b ? V.x(W) : { a: u32(u32((x.a - y.a + 4294967296) % 4294967296) & m), b: 0, u: 0 }; };
              case '*': return () => { const x = fa(), y = fb(); return x.b || y.b ? V.x(W) : { a: mulW(x.a, y.a, W), b: 0, u: 0 }; };
              default: return () => {
                const x = fa(), y = fb();
                if (x.b || y.b) return V.x(W);
                const nx = V.num(x, W, S), ny = V.num(y, W, S);
                if (ny === 0) return V.x(W);
                const r = op === '/' ? Math.trunc(nx / ny) : nx % ny;
                return V.n(r, W);
              };
            }
          },
        };
      }
      if (['==', '!=', '===', '!==', '<', '<=', '>', '>='].includes(op)) {
        const W2 = Math.max(a.w, b.w), S2 = a.s && b.s;
        const fa = a.build(W2, S2), fb = b.build(W2, S2);
        let g;
        if (op === '===' || op === '!==') g = () => { const x = fa(), y = fb(); const eq = x.a === y.a && x.b === y.b; return (op === '===') === eq ? 1 : 0; };
        else if (op === '==' || op === '!=') g = () => {
          const x = fa(), y = fb();
          const known = ~x.b & ~y.b;
          if ((x.a ^ y.a) & known & MASK(W2)) return op === '==' ? 0 : 1;
          if ((x.b | y.b) & MASK(W2)) return -1;
          return op === '==' ? 1 : 0;
        };
        else g = () => {
          const x = fa(), y = fb();
          if (x.b || y.b) return -1;
          const nx = V.num(x, W2, S2), ny = V.num(y, W2, S2);
          const c = nx < ny ? -1 : nx > ny ? 1 : 0;
          return (op === '<' ? c < 0 : op === '<=' ? c <= 0 : op === '>' ? c > 0 : c >= 0) ? 1 : 0;
        };
        return { w: 1, s: false, cst, build: (W) => () => V.resize(tri(g()), 1, W, false) };
      }
      if (op === '&&' || op === '||') {
        const fa = a.build(a.w, a.s), fb = b.build(b.w, b.s);
        const g = op === '&&'
          ? () => { const x = truth(fa()), y = truth(fb()); return x === 0 || y === 0 ? 0 : x === 1 && y === 1 ? 1 : -1; }
          : () => { const x = truth(fa()), y = truth(fb()); return x === 1 || y === 1 ? 1 : x === 0 && y === 0 ? 0 : -1; };
        return { w: 1, s: false, cst, build: (W) => () => V.resize(tri(g()), 1, W, false) };
      }
      if (['<<', '>>', '<<<', '>>>'].includes(op)) {
        const fb = b.build(b.w, false), bw = b.w;
        return {
          w: a.w, s: a.s, cst,
          build: (W, S) => {
            const fa = a.build(W, S);
            return () => {
              const k = fb();
              if (k.b) return V.x(W);
              const nk = V.num(k, bw, false);
              const v = fa();
              if (op === '<<' || op === '<<<') return fixMask(shiftPlanes(v, nk, W, true), W);
              if (op === '>>>' && S) return sar(v, nk, W);
              return shiftPlanes(v, nk, W, false);
            };
          },
        };
      }
      if (op === '**') {
        return {
          w: a.w, s: a.s, cst,
          build: (W, S) => {
            const fa = a.build(W, S), fb = b.build(b.w, b.s), bw = b.w, bs = b.s;
            return () => {
              const x = fa(), y = fb();
              if (x.b || y.b) return V.x(W);
              const base = V.num(x, W, S), e = V.num(y, bw, bs);
              if (e < 0) {
                // a negative power: 0 gives x, 1 gives 1, -1 gives ±1, anything else rounds to 0
                if (base === 0) return V.x(W);
                if (base === 1) return V.n(1, W);
                if (base === -1) return V.n(e % 2 ? -1 : 1, W);
                return V.n(0, W);
              }
              // square and multiply, keeping W bits (the full power can be astronomically large)
              let r = 1n, sq = BigInt.asUintN(W, BigInt(base));
              for (let k = e; k > 0; k = Math.floor(k / 2)) {
                if (k % 2) r = BigInt.asUintN(W, r * sq);
                sq = BigInt.asUintN(W, sq * sq);
              }
              return { a: Number(r), b: 0, u: 0 };
            };
          },
        };
      }
      throw E('The operator ' + op + ' is not supported.', n);
    }
    /** Verilog: compile to a closure at a context width. */
    function wexpr(n, cx, ctxW) {
      const a = wa(n, cx);
      const W = Math.max(a.w, ctxW || 0);
      if (W > 32) throw E('This expression is ' + W + ' bits wide; this simulator supports up to 32.', n);
      return { f: a.build(W, a.s), w: W, s: a.s, cst: a.cst };
    }
    function wcond(n, cx) {
      const a = wa(n, cx);
      const f = a.build(a.w, a.s);
      return () => truth(f()) === 1;
    }

    /* ============================================================ common: targets */
    /** Compile an assignment target → {w, t (type), parts:[{sig, w, at, off | idx}]} */
    function target(n, cx, mode, item) {
      const sc = cx.sc;
      const what = (s) => '`' + s.local + '`';
      const check = (e, node) => {
        const s = e.sig;
        const net = e.net || s.kind;
        if (isV) {
          if (e.port === 'input') throw E(what(s) + ' is an input port, so it cannot be assigned inside the module.', node);
          if ((mode === 'blk' || mode === 'nba') && net === 'wire') throw E(what(s) + ' is a wire. Signals assigned inside always or initial blocks must be declared as reg (or integer).', node);
          if (mode === 'cont' && (net === 'reg' || net === 'integer')) throw E(what(s) + ' is a reg. A reg is driven from an always block; declare it as a wire to drive it with assign.', node);
        } else {
          if (e.port === 'in') throw E(what(s) + ' is an input port, so it cannot be assigned inside the design.', node);
          if (mode === 'var' && s.kind !== 'var') throw E(what(s) + ' is a signal: assign it with <=, not :=.', node);
          if (mode === 'sig' && s.kind === 'var') throw E(what(s) + ' is a variable: assign it with :=, not <=.', node);
          if (s.kind === 'hidden') throw E(what(s) + ' is a loop variable and cannot be assigned.', node);
        }
      };
      const entryOf = (idn) => {
        const e = lookup(sc, idn.name);
        if (!e) throw notDeclared('`' + (idn.raw || idn.name) + '` is not declared.' + hintDecl(idn.name, sc), idn, idn.name, sc);
        if (e.kind === 'const') throw E('`' + (idn.raw || idn.name) + '` is a constant' + (isV ? ' (parameter)' : '') + ' and cannot be assigned.', idn);
        if (e.kind !== 'sig') throw E('`' + (idn.raw || idn.name) + '` cannot be assigned.', idn);
        check(e, idn);
        return e.sig;
      };
      const mk = (s, w, off, idx) => {
        const p = { sig: s, w, at: 0, off: off == null ? 0 : off, idx: idx || null, key: item.key, mode };
        parts.push(p);
        s.writers++;
        return p;
      };
      if (n.k === 'id') {
        const s = entryOf(n);
        return { w: s.width, t: s.type, parts: [mk(s, s.width, 0)] };
      }
      if (n.k === 'cat' && isV) {
        const subs = n.parts.map((p) => target(p, cx, mode, item));
        let at = 0;
        for (let k = subs.length - 1; k >= 0; k--) { subs[k].parts.forEach((p) => { p.at += at; }); at += subs[k].w; }
        return { w: at, t: vlog(at, false), parts: subs.flatMap((s) => s.parts) };
      }
      const isIdx = n.k === 'idx' || (n.k === 'call' && !isV);
      if (isIdx || n.k === 'slice' || n.k === 'islice') {
        const baseN = n.k === 'call' ? n.fn : n.base;
        if (baseN.k !== 'id') throw E('Assign to a signal, one bit of it, or a slice.', n);
        const s = entryOf(baseN);
        if (s.isNum || (!isV && s.type.bit)) throw E('`' + s.local + '` is not a vector, so it has no bits to select.', n);
        const t = s.type;
        if (n.k === 'slice') {
          const l = constInt(n.l, sc, 'A slice bound'), r = constInt(n.r, sc, 'A slice bound');
          const ol = offsetOf(t, l), or = offsetOf(t, r);
          if (ol < 0 || or < 0) throw E('Slice ' + l + (isV ? ':' : ' ' + n.dir + ' ') + r + ' is outside the range of `' + s.local + '`.', n);
          const w = Math.abs(ol - or) + 1;
          return { w, t: isV ? vlog(w, false) : vec(t.vk, l, r, n.dir === 'to'), parts: [mk(s, w, Math.min(ol, or))] };
        }
        if (n.k === 'islice') {
          const w = constInt(n.wd, sc, 'The width of an indexed part-select');
          const at = wa(n.at, cx), fat = at.build(at.w, false), aw = at.w, up = n.up;
          const idx = () => { const v = fat(); if (v.b) return -1; const base = V.num(v, aw, false); const lsb = up ? base : base - w + 1; const o1 = offsetOf(t, lsb), o2 = offsetOf(t, lsb + w - 1); return o1 < 0 || o2 < 0 ? -1 : Math.min(o1, o2); };
          return { w, t: vlog(w, false), parts: [mk(s, w, null, idx)] };
        }
        // one bit
        const iN = n.k === 'call' ? n.args[0] : n.i;
        if (n.k === 'call' && (n.args.length !== 1 || n.args[0].k === 'named' || n.args[0].k === 'range' || n.args[0].k === 'others')) throw E('Assign one element: v(3) <= …', n);
        const bt = !isV && t.vk === 'bitv' ? T.bitT : !isV ? T.logic : vlog(1, false);
        if (isV) {
          const ia = wa(iN, cx);
          if (ia.cst) {
            const i = V.num(ia.build(ia.w, ia.s)(), ia.w, ia.s);
            const off = offsetOf(t, i);
            if (off < 0) throw E('Bit ' + i + ' is outside the range [' + t.left + ':' + t.right + '] of `' + s.local + '`.', n);
            return { w: 1, t: bt, parts: [mk(s, 1, off)] };
          }
          const fi = ia.build(ia.w, ia.s), iw = ia.w, is = ia.s;
          return { w: 1, t: bt, parts: [mk(s, 1, null, () => { const v = fi(); if (v.b) return -1; return offsetOf(t, V.num(v, iw, is)); })] };
        }
        const ic = vx(iN, cx, T.int);
        if (ic.t.k !== 'int') throw E('An index must be an integer; convert with to_integer(…).', iN);
        if (ic.cst) {
          const i = ic.f();
          const off = offsetOf(t, i);
          if (off < 0) throw E('Index ' + i + ' is outside the range of ' + tname(t) + '.', n);
          return { w: 1, t: bt, parts: [mk(s, 1, off)] };
        }
        const fi = ic.f;
        return { w: 1, t: bt, parts: [mk(s, 1, null, () => { const i = fi(); const off = offsetOf(t, i); if (off < 0) throw new HdlError('Index ' + i + ' is out of range ' + tname(t) + ' at t = ' + H.fmtTime(R.now) + '.', n.ln, n.col, n.file); return off; })] };
      }
      throw E('This cannot be assigned to: assign to a signal, one bit of it, or a slice.', n);
    }

    /* ============================================================ statements */
    function emit(cx, ins) { cx.code.push(ins); return cx.code.length - 1; }
    function sigsOf(set) { return Array.from(set || []).filter((s) => s.kind !== 'var' && s.kind !== 'hidden'); }

    function delayPs(n, cx) {
      // Verilog delay in the module's time unit → ps
      const unit = cx.sc.ts.unit, prec = cx.sc.ts.prec;
      const q = (x) => Math.round((x * unit) / prec) * prec;
      if (n.k === 'real') { const v = q(n.v); return () => v; }
      const a = wa(n, cx);
      const f = a.build(a.w, a.s), w = a.w, s = a.s;
      if (a.cst) {
        const v = V.num(f(), w, s);
        if (v == null) throw E('A delay cannot be x or z.', n);
        if (v < 0) throw E('A delay cannot be negative.', n);
        const ps = q(v);
        return () => ps;
      }
      return () => { const v = V.num(f(), w, s); if (v == null) throw new HdlError('A delay is x or z at t = ' + H.fmtTime(R.now) + '.', n.ln, n.col, n.file); return q(v); };
    }
    function vtimeExpr(n, cx) {
      const c = vx(n, cx, T.time);
      if (c.t.k !== 'time') throw E('A time is needed here, like 10 ns' + (c.t.k === 'int' ? ' (a bare number has no unit)' : '') + '.', n);
      return c.f;
    }
    function sevOf(n, cx, dflt) {
      if (!n) return () => dflt;
      if (n.k === 'id' && ['note', 'warning', 'error', 'failure'].includes(n.name)) { const v = n.name; return () => v; }
      throw E('Severity must be note, warning, error or failure.', n);
    }

    function stmts(list, cx) { list.forEach((s) => stmt(s, cx)); }
    function stmt(s, cx) {
      const ln = s.ln, file = s.file;
      try {
        stmtInner(s, cx, ln, file);
      } catch (e) {
        if (e instanceof HdlError) { if (!e.ln) { e.ln = ln; e.file = file; } errors.push(e); if (errors.length > 12) throw e; }
        else throw e;
      }
    }
    function stmtInner(s, cx, ln, file) {
      const sc = cx.sc;
      switch (s.k) {
        case 'null': return;
        case 'block': stmts(s.body, cx); return;
        case 'asg': {
          const tg = target(s.tgt, cx, s.mode, cx.item);
          const ins = { op: 'asg', mode: s.mode, tgt: tg, ln, file };
          if (isV) {
            const c = wexpr(s.ex, cx, tg.w);
            ins.ex = c.f;
            if (s.delay) ins.delay = delayPs(s.delay, cx);
          } else if (s.mode === 'var') {
            const c = vassignable(tg.t, coerceLit(vx(s.ex, cx, tg.t), tg.t, s.ex), s.ex, '`' + tg.parts[0].sig.local + '`');
            ins.ex = c.f;
          } else {
            ins.inertial = !s.transport;
            ins.wave = s.wave.map((el) => {
              const c = vassignable(tg.t, coerceLit(vx(el.ex, cx, tg.t), tg.t, el.ex), el.ex, '`' + tg.parts[0].sig.local + '`');
              return { ex: c.f, delay: el.delay ? vtimeExpr(el.delay, cx) : null };
            });
            if (s.wave.length > 1 && s.wave.some((el, k) => k > 0 && !el.delay)) throw E('Every value after the first in a waveform needs `after`: s <= \'1\', \'0\' after 10 ns;', s);
          }
          emit(cx, ins);
          return;
        }
        case 'if': {
          const c = isV ? wcond(s.cond, cx) : vcond(s.cond, cx);
          const jf = emit(cx, { op: 'jf', c, to: -1, ln, file });
          stmts(s.then, cx);
          if (s.else && s.else.length) {
            const jmp = emit(cx, { op: 'jmp', to: -1, ln, file });
            cx.code[jf].to = cx.code.length;
            stmts(s.else, cx);
            cx.code[jmp].to = cx.code.length;
          } else cx.code[jf].to = cx.code.length;
          return;
        }
        case 'case': return caseStmt(s, cx, ln, file);
        case 'for': {
          // Verilog for (init; cond; step)
          stmt(s.init, cx);
          const top = cx.code.length;
          const jf = emit(cx, { op: 'jf', c: wcond(s.cond, cx), to: -1, ln, file });
          const loop = { label: null, brk: [jf], cont: [] };
          cx.loops.push(loop);
          stmts(s.body, cx);
          cx.loops.pop();
          const contAt = cx.code.length;
          stmt(s.step, cx);
          emit(cx, { op: 'jmp', to: top, ln, file });
          loop.cont.forEach((k) => { cx.code[k].to = contAt; });
          loop.brk.forEach((k) => { cx.code[k].to = cx.code.length; });
          return;
        }
        case 'vfor': {
          // VHDL for i in a to b loop
          let lo, hi, asc;
          if (s.range.attr) {
            const an = s.range.attr;
            const e = an.base.k === 'id' ? lookup(sc, an.base.name) : null;
            const t = e ? (e.kind === 'sig' ? e.sig.type : e.t) : null;
            if (!t || t.k !== 'bits' || t.bit) throw E('\'' + an.attr + ' needs a vector.', an);
            const rev = an.attr === 'reverse_range';
            lo = rev ? t.right : t.left; hi = rev ? t.left : t.right;
            asc = rev ? !t.asc : t.asc;
            if (t.left === t.right) asc = true;
          } else {
            lo = s.range.l; hi = s.range.r; asc = s.range.dir === 'to';
          }
          const fl = typeof lo === 'number' ? () => lo : intExpr(lo, cx);
          const fh = typeof hi === 'number' ? () => hi : intExpr(hi, cx);
          const inner = newScope(sc.unit, sc.path, sc.prefix, sc);
          inner.top = sc.top;
          const iv = mkSig(s.v, T.int, inner, 'hidden', { raw: s.vraw, ln, file });
          const endv = mkSig('$end', T.int, inner, 'hidden', null);
          inner.names.set(key(s.v), { kind: 'loopvar', sig: iv });
          // the loop variable reads like a constant: make it visible as a signal entry
          inner.names.set(key(s.v), { kind: 'sig', sig: iv });
          iv.dir = 'loop';
          emit(cx, { op: 'call', fn: () => { iv.a = fl(); endv.a = fh(); }, ln, file });
          const top = cx.code.length;
          const jf = emit(cx, { op: 'jf', c: asc ? () => iv.a <= endv.a : () => iv.a >= endv.a, to: -1, ln, file });
          const loop = { label: s.label, brk: [jf], cont: [] };
          cx.loops.push(loop);
          const save = cx.sc;
          cx.sc = inner;
          stmts(s.body, cx);
          cx.sc = save;
          cx.loops.pop();
          const contAt = cx.code.length;
          emit(cx, { op: 'call', fn: asc ? () => { iv.a++; } : () => { iv.a--; }, ln, file });
          emit(cx, { op: 'jmp', to: top, ln, file });
          loop.cont.forEach((k) => { cx.code[k].to = contAt; });
          loop.brk.forEach((k) => { cx.code[k].to = cx.code.length; });
          return;
        }
        case 'while': case 'loop': case 'forever': {
          const top = cx.code.length;
          const loop = { label: s.label || null, brk: [], cont: [] };
          if (s.k === 'while') loop.brk.push(emit(cx, { op: 'jf', c: isV ? wcond(s.cond, cx) : vcond(s.cond, cx), to: -1, ln, file }));
          cx.loops.push(loop);
          const w0 = cx.waits;
          stmts(s.body, cx);
          cx.loops.pop();
          if (s.k !== 'while' && cx.waits === w0 && !loop.brk.length) throw E((s.k === 'forever' ? 'This forever loop' : 'This loop') + ' never waits, so it would run forever at the same instant. Add a delay (' + (isV ? '#5' : 'wait for 5 ns') + ') or an exit.', s);
          emit(cx, { op: 'jmp', to: top, ln, file });
          loop.cont.forEach((k) => { cx.code[k].to = top; });
          loop.brk.forEach((k) => { cx.code[k].to = cx.code.length; });
          return;
        }
        case 'repeat': {
          const c = wexpr(s.count, cx, 32);
          const cnt = mkSig('$rep', vlog(32, false), sc, 'hidden', null);
          const f = c.f, cw = c.w, cs = c.s;
          emit(cx, { op: 'call', fn: () => { const v = f(); const n = V.num(v, cw, cs); cnt.a = n == null || n < 0 ? 0 : n; }, ln, file });
          const top = cx.code.length;
          const jf = emit(cx, { op: 'jf', c: () => { if (cnt.a > 0) { cnt.a--; return true; } return false; }, to: -1, ln, file });
          const loop = { label: null, brk: [jf], cont: [] };
          cx.loops.push(loop);
          stmts(s.body, cx);
          cx.loops.pop();
          emit(cx, { op: 'jmp', to: top, ln, file });
          loop.brk.forEach((k) => { cx.code[k].to = cx.code.length; });
          return;
        }
        case 'exit': case 'next': {
          if (!cx.loops.length) throw E('`' + s.k + '` must be inside a loop.', s);
          let loop = cx.loops[cx.loops.length - 1];
          if (s.label) {
            loop = cx.loops.slice().reverse().find((l) => l.label === s.label);
            if (!loop) throw E('There is no enclosing loop called `' + s.label + '`.', s);
          }
          const k = s.cond ? emit(cx, { op: 'jt', c: vcond(s.cond, cx), to: -1, ln, file }) : emit(cx, { op: 'jmp', to: -1, ln, file });
          (s.k === 'exit' ? loop.brk : loop.cont).push(k);
          return;
        }
        case 'delay': {
          cx.waits++;
          emit(cx, { op: 'wait', w: 'time', ex: delayPs(s.d, cx), ln, file });
          stmts(s.body, cx);
          return;
        }
        case 'at': {
          cx.waits++;
          const ins = { op: 'wait', w: 'event', items: [], ln, file };
          emit(cx, ins);
          if (s.items === 'all') {
            const saved = cx.reads;
            cx.reads = new Set();
            stmts(s.body, cx);
            const rs = sigsOf(cx.reads);
            saved && rs.forEach((x) => saved.add(x));
            cx.reads = saved;
            ins.items = rs.map((sg) => ({ edge: 'any', ex: () => ({ a: sg.a, b: sg.b, u: sg.u }), sigs: [sg] }));
            return;
          }
          ins.items = s.items.map((it) => {
            const r0 = new Set();
            const c = wa(it.ex, { sc, reads: r0 });
            const f = c.build(c.w, c.s);
            const ss = sigsOf(r0);
            if (!ss.length) throw E('This event control does not depend on any signal, so it would never fire.', it.ex);
            return { edge: it.edge, ex: f, sigs: ss };
          });
          stmts(s.body, cx);
          return;
        }
        case 'waitlevel': {
          cx.waits++;
          const r0 = new Set();
          const c = wcond(s.cond, { sc, reads: r0 });
          emit(cx, { op: 'wait', w: 'level', c, sigs: sigsOf(r0), ln, file });
          stmts(s.body, cx);
          return;
        }
        case 'wait': {
          // VHDL wait [on …] [until …] [for …]
          cx.waits++;
          if (cx.hasSens) throw E('A process with a sensitivity list cannot contain wait statements. Remove the list (and wait inside) or remove the waits.', s);
          const onSigs = (s.on || []).map((e) => {
            const en = e.k === 'id' ? lookup(sc, e.name) : null;
            if (!en || en.kind !== 'sig') throw notDeclared('wait on needs signal names.', e, !en && e.k === 'id' ? e.name : '', sc);
            return en.sig;
          });
          if (s.until) {
            const r0 = new Set();
            const c = vcond(s.until, { sc, reads: r0 });
            const ss = onSigs.length ? onSigs : sigsOf(r0);
            emit(cx, { op: 'wait', w: 'until', c, sigs: ss, timeout: s.time ? vtimeExpr(s.time, cx) : null, ln, file });
            return;
          }
          if (onSigs.length) {
            if (s.time) emit(cx, { op: 'wait', w: 'until', c: () => true, sigs: onSigs, timeout: vtimeExpr(s.time, cx), ln, file });
            else emit(cx, { op: 'wait', w: 'event', items: onSigs.map((sg) => ({ edge: 'any', ex: sigReader(sg), sigs: [sg] })), ln, file });
            return;
          }
          if (s.time) { emit(cx, { op: 'wait', w: 'time', ex: vtimeExpr(s.time, cx), ln, file }); return; }
          emit(cx, { op: 'wait', w: 'forever', ln, file });
          return;
        }
        case 'sys': return sysTask(s, cx, ln, file);
        case 'vassert': {
          const c = wcond(s.cond, cx);
          const jt = emit(cx, { op: 'jt', c, to: -1, ln, file });
          if (s.else) stmts(s.else, cx);
          else emit(cx, { op: 'call', fn: () => R.print('Assertion failed at line ' + ln + '.', 'error', ln, file), ln, file });
          cx.code[jt].to = cx.code.length;
          return;
        }
        case 'report': case 'assert': {
          let msg = null;
          if (s.msg) {
            const m = vx(s.msg, cx, T.str);
            if (m.t.k !== 'str') throw E('The report message must be a string' + (m.t.k === 'int' ? ': use integer\'image(x)' : isBits(m.t) ? ': use to_string(x)' : '') + '.', s.msg);
            msg = m.f;
          }
          const sev = sevOf(s.sev, cx, s.k === 'assert' ? 'error' : 'note');
          const out = () => {
            const sv = sev();
            const text = msg ? String(msg()) : 'Assertion violation.';
            R.print(text, sv, ln, file);
            if (sv === 'failure') R.finish('failure');
          };
          if (s.k === 'report') { emit(cx, { op: 'call', fn: out, ln, file }); return; }
          const c = vcond(s.cond, cx);
          const jt = emit(cx, { op: 'jt', c, to: -1, ln, file });
          emit(cx, { op: 'call', fn: out, ln, file });
          cx.code[jt].to = cx.code.length;
          return;
        }
        case 'finish': emit(cx, { op: 'call', fn: () => R.finish('finish'), ln, file }); return;
        default: throw E('This statement is not supported here.', s);
      }
    }
    function intExpr(n, cx) {
      const c = vx(n, cx, T.int);
      if (c.t.k !== 'int') throw E('A loop bound must be an integer.', n);
      return c.f;
    }
    function caseStmt(s, cx, ln, file) {
      const sc = cx.sc;
      let sel, arms = [], dflt = -1;
      const armIns = { op: 'case', sel: null, arms: [], dflt: -1, ln, file };
      if (isV) {
        const sa = wa(s.sel, cx);
        const cas = s.arms.map((a) => (a.choices === 'default' ? 'default' : a.choices.map((c) => wa(c, cx))));
        let W = sa.w;
        cas.forEach((cs) => cs !== 'default' && cs.forEach((c) => { W = Math.max(W, c.w); }));
        const S = sa.s && cas.every((cs) => cs === 'default' || cs.every((c) => c.s));
        sel = sa.build(W, S);
        const kind = s.kind;
        const m = MASK(W);
        cas.forEach((cs, k) => {
          if (cs === 'default') return;
          const fs = cs.map((c) => c.build(W, S));
          const match = (v) => fs.some((fc) => {
            const c = fc();
            if (kind === 'case') return v.a === c.a && v.b === c.b;
            const dc = kind === 'casez' ? ((c.b & ~c.a) | (v.b & ~v.a)) : (c.b | v.b);
            const care = m & ~dc;
            return ((v.a ^ c.a) & care) === 0 && ((v.b ^ c.b) & care) === 0;
          });
          armIns.arms.push({ m: match, k });
        });
        if (cas.filter((c) => c === 'default').length > 1) throw E('A case statement can only have one default.', s);
        armIns.dfltArm = cas.indexOf('default');
      } else {
        const sc0 = vx(s.sel, cx, null);
        const st = sc0.t;
        sel = sc0.f;
        if (st.k === 'str') throw E('A case selector must be a signal, variable or expression with a known type.', s.sel);
        let hasOthers = false;
        const seen = [];
        s.arms.forEach((a, k) => {
          const tests = [];
          a.choices.forEach((ch) => {
            if (ch.k === 'others') {
              if (k !== s.arms.length - 1) throw E('`when others` must be the last branch.', ch);
              hasOthers = true;
              armIns.dfltArm = k;
              return;
            }
            if (ch.k === 'range') {
              if (st.k !== 'int') throw E('Ranges in case choices are only allowed for integers.', ch);
              let l = constInt(ch.l, sc, 'A case choice'), r = constInt(ch.r, sc, 'A case choice');
              if (ch.dir === 'downto') [l, r] = [r, l];
              tests.push((v) => v >= l && v <= r);
              for (let i = l; i <= r && seen.length < 5000; i++) seen.push(String(i));
              return;
            }
            const c = coerceLit(vx(ch, cx, st), st, ch);
            if (!c.cst) throw E('A case choice must be a constant.', ch);
            const cv = vassignable(st, c, ch, 'the case selector').f();
            if (isBits(st)) {
              tests.push((v) => v.a === cv.a && v.b === cv.b && v.u === cv.u);
              seen.push(cv.a + ':' + cv.b);
            } else {
              tests.push((v) => v === cv);
              seen.push(String(cv));
            }
          });
          if (tests.length) armIns.arms.push({ m: (v) => tests.some((f) => f(v)), k });
        });
        const dup = seen.find((x, i) => seen.indexOf(x) !== i);
        if (dup != null) throw E('A value appears in two branches of this case statement.', s);
        if (!hasOthers) {
          if (isBits(st)) throw E('This case statement needs a `when others =>` branch: a ' + tname(st) + ' can also hold values like "X" and "U", and VHDL requires every value to be covered.', s);
          if (st.k === 'enum' && new Set(seen).size < st.lits.length) {
            const miss = st.names.filter((nm, i) => !seen.includes(String(i)));
            throw E('This case statement does not cover ' + miss.join(', ') + '. Add them, or `when others =>`.', s);
          }
          if (st.k === 'int' && new Set(seen).size < st.hi - st.lo + 1) throw E('This case statement does not cover every value of ' + tname(st) + ': add `when others =>`.', s);
        }
      }
      armIns.sel = sel;
      emit(cx, armIns);
      const ends = [];
      s.arms.forEach((a, k) => {
        const at = cx.code.length;
        armIns.arms.forEach((x) => { if (x.k === k) x.to = at; });
        if (armIns.dfltArm === k) armIns.dflt = at;
        stmts(a.body, cx);
        ends.push(emit(cx, { op: 'jmp', to: -1, ln, file }));
      });
      const end = cx.code.length;
      ends.forEach((k) => { cx.code[k].to = end; });
      if (armIns.dflt < 0) armIns.dflt = end;
      armIns.arms = armIns.arms.filter((x) => x.to != null);
      void arms; void dflt;
    }

    /* ---------------------------------------------- $display and friends */
    /** Verilog %h / %o digits: x or z when a whole digit is unknown, X or Z when only part of it is. */
    function vRadix(v, w, bits) {
      let out = '';
      for (let lo = 0; lo < w; lo += bits) {
        const n = Math.min(bits, w - lo), m = (2 ** n - 1) * 2 ** lo;
        const pick = (x) => Math.floor(x / 2 ** lo) % 2 ** n;
        const ub = pick(v.b), ua = pick(v.a), all = 2 ** n - 1;
        let ch;
        if (!ub) ch = pick(v.a).toString(16);
        else if (ub === all) ch = ua === all ? 'x' : ua === 0 ? 'z' : 'X';
        else ch = (ua & ub) === ub ? 'X' : (ua & ub) === 0 ? 'Z' : 'X';
        void m;
        out = ch + out;
      }
      return out;
    }
    function fmtArgs(s, cx) {
      // returns () => string
      const args = s.args;
      if (!args.length) return () => '';
      const parts = [];
      let i = 0;
      const argFn = (n) => {
        if (!n) return { lit: ' ', blank: true }; // an empty argument ($display(a, , b)) prints one space
        if (n.k === 'str') return { lit: n.s };
        const a = wa(n, cx);
        const f = a.build(a.w, a.s);
        return { f, w: a.w, s: a.s, isTime: n.k === 'sysf' && /time$/.test(n.name) };
      };
      const list = args.map(argFn);
      while (i < list.length) {
        const a = list[i];
        if (a.lit != null && !a.blank) {
          // a format string consumes the following arguments
          const fmt = a.lit;
          const specs = [];
          const re = /%(-?)(\d*)([bBoOdDhHxXtTsScCmMlL%])/g;
          const odd = (fmt.replace(/%%/g, '').match(/%-?\d*(?:\.\d+)?[a-zA-Z]/g) || []).map((x) => /[a-zA-Z]$/.exec(x)).find((x) => !'bBoOdDhHxXtTsScCmMlL'.includes(x[0]));
          if (odd) throw E('The format code %' + odd[0] + ' in "' + fmt + '" is not supported in this simulator. Use %b, %o, %d, %h, %c, %s, %t or %m.', s);
          let m, last = 0;
          const pieces = [];
          while ((m = re.exec(fmt))) {
            pieces.push({ text: fmt.slice(last, m.index) });
            const sp = m[3].toLowerCase();
            if (sp === '%') pieces.push({ text: '%' });
            else if (sp === 'm') pieces.push({ text: cx.sc.path ? (cx.sc.top + '.' + cx.sc.path) : cx.sc.top });
            else if (sp === 'l') pieces.push({ text: cx.sc.unit.name });
            else {
              const arg = list[++i];
              if (!arg) throw E('The format "' + fmt + '" has more % codes than arguments.', s);
              pieces.push({ spec: sp, zero: m[2] === '0', zpad: m[2].length > 1 && m[2][0] === '0', left: m[1] === '-', width: m[2] ? Number(m[2]) : null, arg });
              specs.push(sp);
            }
            last = re.lastIndex;
          }
          pieces.push({ text: fmt.slice(last) });
          parts.push(pieces);
          i++;
          continue;
        }
        parts.push([{ spec: 'd', width: null, arg: a, plain: true }]);
        i++;
      }
      const fmtOne = (p) => {
        if (p.text != null) return p.text;
        const a = p.arg;
        if (a.lit != null) return p.width != null && p.width > 0 ? (p.left ? a.lit.padEnd(p.width, ' ') : a.lit.padStart(p.width, ' ')) : a.lit;
        const v = a.f();
        let out;
        switch (p.spec) {
          case 'b': out = V.bin(v, a.w, 'verilog'); break;
          case 'o': out = vRadix(v, a.w, 3); break;
          case 'h': case 'x': out = vRadix(v, a.w, 4); break;
        }
        // %0b, %0o, %0h drop the leading zeros
        if (p.zero && (p.spec === 'b' || p.spec === 'o' || p.spec === 'h' || p.spec === 'x')) out = out.replace(/^0+(?=.)/, '');
        switch (p.spec) {
          case 'b': case 'o': case 'h': case 'x': break;
          case 'c': out = String.fromCharCode(v.a & 255); break;
          case 's': {
            let t = '';
            for (let k = Math.ceil(a.w / 8) - 1; k >= 0; k--) { const ch = Math.floor(v.a / 2 ** (8 * k)) & 255; if (ch) t += String.fromCharCode(ch); }
            out = t;
            break;
          }
          case 't': out = v.b ? 'x' : String(V.num(v, a.w, false)); break;
          default: {
            // all bits x → x, all z → z, some x → X, some z (and no x) → Z
            if (v.b) out = (v.b === MASK(a.w) && v.a === MASK(a.w)) ? 'x' : (v.b === MASK(a.w) && !v.a) ? 'z' : (v.a & v.b) ? 'X' : 'Z';
            else out = String(V.num(v, a.w, a.s));
            if (p.width == null && !a.isTime) {
              // the column is as wide as the largest value of this size (plus a sign for signed values)
              const digits = a.s && a.w > 1 ? String(2 ** (a.w - 1)).length + 1 : String(2 ** a.w - 1).length;
              if (!p.zero) out = out.padStart(digits, ' ');
            }
          }
        }
        if (p.width != null && p.width > 0) out = p.left ? out.padEnd(p.width, ' ') : out.padStart(p.width, p.zpad && p.spec !== 's' && p.spec !== 'c' ? '0' : ' ');
        return out;
      };
      const out = () => parts.map((pc) => pc.map(fmtOne).join('')).join('');
      const watched = list.filter((a) => a.f && !a.isTime);
      out.key = () => watched.map((a) => { const v = a.f(); return v.a + ',' + v.b + ',' + v.u; }).join('|');
      return out;
    }
    function sysTask(s, cx, ln, file) {
      const nm = s.name;
      switch (nm) {
        case '$display': case '$write': case '$strobe': case '$info': case '$warning': case '$error': {
          const f = fmtArgs(s, cx);
          const sev = nm === '$error' ? 'error' : nm === '$warning' ? 'warning' : 'info';
          if (nm === '$strobe') emit(cx, { op: 'call', fn: () => R.strobes.push(() => R.print(f(), 'info', ln, file)), ln, file });
          else if (nm === '$write') emit(cx, { op: 'call', fn: () => R.write(f(), ln, file), ln, file });
          else emit(cx, { op: 'call', fn: () => R.print(f(), sev, ln, file), ln, file });
          return;
        }
        case '$fatal': {
          const f = s.args.length > 1 ? fmtArgs({ args: s.args.slice(1), ln: s.ln }, cx) : () => 'Fatal error.';
          emit(cx, { op: 'call', fn: () => { R.print(f(), 'failure', ln, file); R.finish('failure'); }, ln, file });
          return;
        }
        case '$monitor': {
          const f = fmtArgs(s, cx);
          emit(cx, { op: 'call', fn: () => { R.monitor = { fn: f, last: undefined, ln, file }; }, ln, file });
          return;
        }
        case '$monitoroff': emit(cx, { op: 'call', fn: () => { R.monitor = null; }, ln, file }); return;
        case '$finish': case '$stop':
          emit(cx, { op: 'call', fn: () => R.finish(nm === '$stop' ? 'stop' : 'finish'), ln, file });
          return;
        case '$dumpfile': case '$dumpvars': case '$dumpon': case '$dumpoff': case '$dumpall': case '$timeformat': case '$printtimescale':
          return; // waveforms are always recorded here
        case '$random': case '$urandom': return;
        default:
          throw E('The system task ' + nm + ' is not supported in this simulator.', s);
      }
    }

    /* ============================================================ processes */
    function newProc(name, sc, item) {
      const p = { id: pid++, name, scope: sc.path, code: [], pc: 0, epoch: 0, waiting: false, done: false, items: null, cond: null, wkind: null, line: item.ln, file: item.file, key: 'p' + pid };
      return p;
    }
    function procName(item, sc, what) {
      const where = sc.path ? ' in ' + sc.path : '';
      return (item.label ? what + ' ' + item.label : what + ' at line ' + item.ln) + where;
    }
    function compileProc(item, sc) {
      const kind = item.kind;
      const p = newProc(procName(item, sc, isV ? (kind === 'initial' ? 'the initial block' : 'the always block') : 'the process'), sc, item);
      const cx = { sc, code: p.code, reads: new Set(), loops: [], waits: 0, item: p, hasSens: false };
      curCx = sc.uses;
      const ln = item.ln, file = item.file;
      // VHDL process variables and constants
      if (item.decls && item.decls.length) {
        const psc = newScope(sc.unit, sc.path, sc.prefix, sc);
        psc.top = sc.top;
        declsInto(item.decls, psc, true);
        cx.sc = psc;
      }
      if (isV) {
        if (kind === 'initial') { stmts(item.body, cx); emit(cx, { op: 'halt', ln, file }); }
        else if (kind === 'comb') {
          stmts(item.body, cx);
          const rs = sigsOf(cx.reads);
          emit(cx, { op: 'wait', w: 'event', items: rs.map((sg) => ({ edge: 'any', ex: sigReader(sg), sigs: [sg] })), ln, file });
          emit(cx, { op: 'jmp', to: 0, ln, file });
        } else {
          stmts(item.body, cx);
          if (!cx.waits) throw E('This always block has no delay (#) or event control (@), so it would loop forever at time 0. Write always @(posedge clk) or always @(*).', item);
          emit(cx, { op: 'jmp', to: 0, ln, file });
        }
      } else if (kind === 'process' && Array.isArray(item.sens)) {
        cx.hasSens = true;
        const ss = item.sens.map((e) => {
          const en = e.k === 'id' ? lookup(sc, e.name) : null;
          if (!en || en.kind !== 'sig') throw notDeclared('A sensitivity list holds signal names only.', e, !en && e.k === 'id' ? e.name : '', sc);
          return en.sig;
        });
        stmts(item.body, cx);
        emit(cx, { op: 'wait', w: 'event', items: ss.map((sg) => ({ edge: 'any', ex: sigReader(sg), sigs: [sg] })), ln, file });
        emit(cx, { op: 'jmp', to: 0, ln, file });
        p.sens = ss;
      } else if (item.sens === 'all') {
        cx.hasSens = true;
        stmts(item.body, cx);
        const rs = sigsOf(cx.reads);
        if (!rs.length) emit(cx, { op: 'halt', ln, file });
        else {
          emit(cx, { op: 'wait', w: 'event', items: rs.map((sg) => ({ edge: 'any', ex: sigReader(sg), sigs: [sg] })), ln, file });
          emit(cx, { op: 'jmp', to: 0, ln, file });
        }
        if (kind === 'cproc') p.name = procName(item, sc, 'the concurrent statement');
      } else {
        stmts(item.body, cx);
        if (!cx.waits) throw E('This process has no sensitivity list and no wait statement, so it would loop forever at time 0. Add a sensitivity list — process (clk) — or a wait.', item);
        emit(cx, { op: 'jmp', to: 0, ln, file });
      }
      procs.push(p);
      return p;
    }
    function compileAssign(item, sc) {
      // Verilog continuous assignment (also gates and port connections)
      const p = newProc(item.name || procName(item, sc, 'the assign'), sc, item);
      const cx = { sc, code: p.code, reads: new Set(), loops: [], waits: 0, item: p };
      const tg = target(item.tgt, cx, 'cont', p);
      const c = item.exC ? item.exC(cx, tg.w) : wexpr(item.ex, cx, tg.w);
      const ins = { op: 'asg', mode: 'cont', tgt: tg, ex: c.f, ln: item.ln, file: item.file };
      if (item.delay) ins.delay = delayPs(item.delay, cx);
      p.code.push(ins);
      const rs = sigsOf(cx.reads);
      if (!rs.length) p.code.push({ op: 'halt', ln: item.ln });
      else {
        p.code.push({ op: 'wait', w: 'event', items: rs.map((sg) => ({ edge: 'any', ex: sigReader(sg), sigs: [sg] })), ln: item.ln });
        p.code.push({ op: 'jmp', to: 0 });
      }
      procs.push(p);
      return p;
    }

    /* ============================================================ declarations */
    function declsInto(decls, sc, inProcess) {
      decls.forEach((d) => {
        try {
          switch (d.k) {
            case 'enum': {
              const t = { k: 'enum', name: d.name, raw: d.raw, lits: d.lits, names: d.raws };
              declare(sc, d.name, { kind: 'type', t }, d);
              d.lits.forEach((l, i) => declare(sc, l, { kind: 'enumlit', t, v: i }, d));
              return;
            }
            case 'subtype': declare(sc, d.name, { kind: 'type', t: vtype(d.type, sc) }, d); return;
            case 'component': sc.components = sc.components || new Set(); sc.components.add(d.name); return;
            case 'const': {
              const t = vtype(d.type, sc);
              const c = vassignable(t, coerceLit(vx(d.init, { sc, reads: null }, t), t, d.init), d.init, 'constant `' + (d.raw || d.name) + '`');
              if (!c.cst) throw E('A constant needs a constant value.', d.init);
              declare(sc, d.name, { kind: 'const', t, v: c.f() }, d);
              return;
            }
            case 'sig': case 'var': {
              const t = isV ? vlogType(d, sc) : vtype(d.type, sc);
              const s = mkSig(d.name, t, sc, isV ? d.net : d.k === 'var' ? 'var' : 'signal', d);
              if (!isV && d.k === 'var') s.kind = 'var';
              declare(sc, d.name, { kind: 'sig', sig: s, net: isV ? d.net : s.kind }, d);
              if (d.init) {
                if (isV) {
                  const c = wexpr(d.init, { sc, reads: null }, s.width);
                  if (!c.cst) throw E('An initial value must be a constant.', d.init);
                  const v = V.resize(c.f(), c.w, s.width, false);
                  inits.push({ sig: s, v });
                } else {
                  const c = vassignable(t, coerceLit(vx(d.init, { sc, reads: null }, t), t, d.init), d.init, '`' + (d.raw || d.name) + '`');
                  if (!c.cst) throw E('An initial value must be a constant.', d.init);
                  const v = c.f();
                  if (s.isNum) s.a = v; else { s.a = v.a; s.b = v.b; s.u = v.u; }
                }
              }
              if (sc.entries && !inProcess) sc.entries.push({ name: s.local, sig: s, kind: s.kind });
              return;
            }
            default: throw E('This declaration is not supported here.', d);
          }
        } catch (e) {
          if (e instanceof HdlError) { errors.push(e); declFailed(sc, d.name); } else throw e;
        }
      });
    }

    /* ============================================================ instances */
    let depth = 0;
    function elabUnit(unit, path, overrides, bindings, topName, instNode) {
      if (++depth > 16) throw E('Instances are nested too deeply (does ' + (isV ? 'a module' : 'an entity') + ' instantiate itself?).', unit);
      const prefix = path ? path + '.' : '';
      const sc = newScope(unit, path, prefix, null);
      sc.top = topName;
      sc.entries = [];
      const group = { path, label: path || (unit.raw || unit.name), unit: unit.raw || unit.name, entries: sc.entries, depth: path ? path.split('.').length : 0 };
      groups.push(group);
      curCx = sc.uses;
      // parameters / generics
      unit.params.forEach((pd) => {
        try {
          const ov = overrides.get(key(pd.name));
          if (pd.local && ov) throw E('`' + pd.name + '` is a localparam and cannot be overridden.', ov.node);
          if (isV) {
            const src = ov ? ov.c : wa(pd.def, { sc, reads: null });
            if (!src.cst) throw E('A parameter value must be a constant.', ov ? ov.node : pd.def);
            let w = src.w, s = src.s;
            if (pd.range) {
              const l = constInt(pd.range.l, sc), r = constInt(pd.range.r, sc);
              w = Math.abs(l - r) + 1; s = !!pd.signed;
            } else if (src.unsized || src.w === 32) { w = 32; s = src.s; }
            const v = V.resize(src.build(src.w, src.s)(), src.w, w, s);
            declare(sc, pd.name, { kind: 'const', v, w, s }, pd);
          } else {
            const t = vtype(pd.type, sc);
            let v;
            if (ov) v = ov.v(t);
            else if (pd.def) {
              const c = vassignable(t, coerceLit(vx(pd.def, { sc, reads: null }, t), t, pd.def), pd.def, 'generic `' + (pd.raw || pd.name) + '`');
              v = c.f();
            } else throw E('Generic `' + (pd.raw || pd.name) + '` has no default value, so the instance must set it in a generic map.', pd);
            declare(sc, pd.name, { kind: 'const', t, v }, pd);
          }
        } catch (e) {
          if (e instanceof HdlError) { errors.push(e); declFailed(sc, pd.name); } else throw e;
        }
      });
      if (overrides.size) overrides.forEach((ov, k) => { if (!unit.params.some((p) => key(p.name) === k)) errors.push(E('`' + (unit.raw || unit.name) + '` has no ' + (isV ? 'parameter' : 'generic') + ' called `' + ov.name + '`.', ov.node)); });
      // ports
      unit.ports.forEach((pd) => {
        try {
          const t = isV ? vlogType(pd, sc) : vtype(pd.type, sc);
          const b = bindings.get(key(pd.name));
          let s;
          if (b && b.alias) {
            s = b.alias;
            if (s.width !== (t.k === 'bits' ? t.w : 0) || s.isNum !== (t.k !== 'bits')) throw E('Port `' + pd.name + '` is ' + (t.k === 'bits' ? t.w + ' bits' : tname(t)) + ' but is connected to ' + (s.isNum ? tname(s.type) : s.width + ' bits') + '.', b.node || pd);
          } else {
            s = mkSig(pd.name, t, sc, isV ? (pd.net || 'wire') : 'signal', pd);
            if (!b || b.open) {
              // unconnected: VHDL inputs take their default value, Verilog inputs float (z)
              if (pd.dir === 'in' || pd.dir === 'input') {
                if (!isV && pd.init) {
                  const c = vassignable(t, coerceLit(vx(pd.init, { sc, reads: null }, t), t, pd.init), pd.init, 'port `' + pd.name + '`');
                  const v = c.f();
                  if (s.isNum) s.a = v; else { s.a = v.a; s.b = v.b; s.u = v.u; }
                } else if (!isV && path) errors.push(E('Input port `' + (pd.raw || pd.name) + '` of `' + (unit.raw || unit.name) + '` is not connected (and has no default value). Add it to the port map, like ' + (pd.raw || pd.name) + ' => ' + (pd.raw || pd.name) + '.', b && b.node ? b.node : instNode || pd));
                else if (isV) {
                  const v = V.z(s.width); s.a = v.a; s.b = v.b; s.u = 0; s.floating = true;
                  if (path) warnings.push({ msg: 'Input port `' + pd.name + '` of ' + path + ' is not connected, so it floats (z).', ln: (instNode || pd).ln, file: (instNode || pd).file });
                }
              }
            }
          }
          // VHDL out / buffer / inout ports: the default value is the starting value of the port's driver,
          // so with a single driver it is also the starting value of the connected signal
          if (!isV && pd.init && pd.dir !== 'in' && (!s.drv || s.drv.length <= 1)) {
            const c = vassignable(t, coerceLit(vx(pd.init, { sc, reads: null }, t), t, pd.init), pd.init, 'port `' + pd.name + '`');
            const v = c.f();
            if (s.isNum) s.a = v; else { s.a = v.a; s.b = v.b; s.u = v.u; }
          }
          if (isV && pd.init) {
            const c = wexpr(pd.init, { sc, reads: null }, s.width);
            inits.push({ sig: s, v: V.resize(c.f(), c.w, s.width, false) });
          }
          s.portOf = s.portOf || [];
          s.portOf.push(path);
          declare(sc, pd.name, { kind: 'sig', sig: s, port: pd.dir, net: isV ? (pd.net || 'wire') : 'signal' }, pd);
          sc.entries.push({ name: pd.raw || pd.name, sig: s, kind: 'port', dir: pd.dir === 'input' ? 'in' : pd.dir === 'output' ? 'out' : pd.dir });
          if (b && b.after) b.after(s);
        } catch (e) {
          if (e instanceof HdlError) { errors.push(e); declFailed(sc, pd.name); } else throw e;
        }
      });
      // declarations
      declsInto(unit.decls, sc, false);
      // check: a Verilog port of direction input must not be declared reg
      // items
      unit.items.forEach((it) => {
        try {
          if (it.k === 'proc') compileProc(it, sc);
          else if (it.k === 'assign') compileAssign(it, sc);
          else if (it.k === 'gate') compileGate(it, sc);
          else if (it.k === 'inst') elabInst(it, sc, topName);
        } catch (e) {
          if (e instanceof HdlError) errors.push(e); else throw e;
        }
      });
      depth--;
      return sc;
    }
    function compileGate(it, sc) {
      const g = it.gate;
      const ex = (() => {
        const ins = it.ins;
        const opOf = { and: '&', nand: '&', or: '|', nor: '|', xor: '^', xnor: '^', not: null, buf: null }[g];
        let e = ins[0];
        if (opOf) for (let k = 1; k < ins.length; k++) e = { k: 'bin', op: opOf, a: e, b: ins[k], ln: it.ln, col: it.col, file: it.file };
        if (g === 'nand' || g === 'nor' || g === 'xnor' || g === 'not') e = { k: 'un', op: '~', a: e, ln: it.ln, col: it.col, file: it.file };
        return e;
      })();
      compileAssign({ tgt: it.out, ex, ln: it.ln, col: it.col, file: it.file, name: (it.label ? 'gate ' + it.label : 'the ' + g + ' gate at line ' + it.ln) + (sc.path ? ' in ' + sc.path : '') }, sc);
    }
    function elabInst(it, sc, topName) {
      let child = unitMap.get(key(it.unit));
      if (!child) {
        throw E('There is no ' + (isV ? 'module' : 'entity') + ' called `' + it.unit + '`.' + (units.length ? ' Known: ' + units.map((u) => u.raw || u.name).join(', ') + '.' : ''), it);
      }
      if (!isV && child.archs && child.archs.length > 1) {
        // entity work.x(name) picks one architecture; without a name the last one written is used
        const names = child.archs.map((a) => a.raw || a.name);
        if (it.arch) {
          const a = child.archs.find((x) => x.name === it.arch);
          if (!a) throw E('Entity `' + (child.raw || child.name) + '` has no architecture called `' + it.arch + '` (it has ' + names.map((x) => '`' + x + '`').join(', ') + ').', it);
          if (a.name !== child.arch) child = Object.assign({}, child, { decls: a.decls, items: a.items, arch: a.name });
        } else if (!child.archNoted) {
          child.archNoted = true;
          warnings.push({ msg: 'Entity `' + (child.raw || child.name) + '` has ' + names.length + ' architectures (' + names.join(', ') + '): instances that do not name one use the last, `' + names[names.length - 1] + '`. Pick another with entity work.' + (child.raw || child.name) + '(' + names[0] + ').', ln: it.ln, file: it.file });
        }
      } else if (!isV && it.arch && child.arch && it.arch !== child.arch) throw E('Entity `' + (child.raw || child.name) + '` has no architecture called `' + it.arch + '` (it has `' + child.arch + '`).', it);
      if (!isV && !it.arch && it.compDecl === false) { /* entity instantiation */ }
      const path = (sc.path ? sc.path + '.' : '') + (it.label || 'u');
      // parameter overrides, evaluated in the parent scope
      const overrides = new Map();
      it.params.forEach((pa, k) => {
        const pd = pa.name ? child.params.find((p) => key(p.name) === key(pa.name)) : child.params.filter((p) => !p.local)[k];
        if (!pd) throw E((pa.name ? '`' + (child.raw || child.name) + '` has no ' + (isV ? 'parameter' : 'generic') + ' called `' + pa.name + '`.' : 'Too many parameter values for `' + child.name + '`.'), pa.ex || it);
        if (isV) {
          const c = wa(pa.ex, { sc, reads: null });
          if (!c.cst) throw E('A parameter value must be a constant.', pa.ex);
          overrides.set(key(pd.name), { c, node: pa.ex || it, name: pa.name || pd.name });
        } else {
          overrides.set(key(pd.name), {
            node: pa.ex || it, name: pa.name || pd.name,
            v: (t) => {
              const c = vassignable(t, coerceLit(vx(pa.ex, { sc, reads: null }, t), t, pa.ex), pa.ex, 'generic `' + pd.name + '`');
              if (!c.cst) throw E('A generic value must be a constant.', pa.ex);
              return c.f();
            },
          });
        }
      });
      // port connections
      const bindings = new Map();
      const named = it.conns.some((c) => c.name);
      if (named && it.conns.some((c) => !c.name && c.ex)) throw E('Do not mix named (.a(x)) and positional connections in one instance.', it);
      if (!named && it.conns.filter((c) => c.ex || c.name === null).length > child.ports.length) throw E('`' + (child.raw || child.name) + '` has ' + child.ports.length + ' ports, but ' + it.conns.length + ' connections are given.', it);
      it.conns.forEach((c, k) => {
        const pd = c.name ? child.ports.find((p) => key(p.name) === key(c.name)) : child.ports[k];
        if (!pd) throw E('`' + (child.raw || child.name) + '` has no port called `' + c.name + '`.' + (child.ports.length ? ' Its ports are: ' + child.ports.map((p) => p.raw || p.name).join(', ') + '.' : ''), c.ex || c);
        if (bindings.has(key(pd.name))) throw E('Port `' + pd.name + '` is connected twice.', c.ex || c);
        if (!c.ex) { bindings.set(key(pd.name), { open: true, node: c }); return; }
        const dir = pd.dir === 'input' ? 'in' : pd.dir === 'output' ? 'out' : pd.dir;
        // a plain signal of the same width and kind: the port and the signal become one signal
        const en = c.ex.k === 'id' ? lookup(sc, c.ex.name) : null;
        if (en && en.kind === 'sig' && en.sig.kind !== 'var') {
          const s = en.sig;
          const pt = isV ? null : (() => { try { return vtype(pd.type, scopeForChildTypes(child, overrides, sc)); } catch (e) { return null; } })();
          if (isV) {
            if (dir === 'out' && (en.net === 'reg' || en.net === 'integer')) throw E('Output port `' + pd.name + '` is connected to `' + s.local + '`, which is a reg. Signals driven by an instance must be wires.', c.ex);
            bindings.set(key(pd.name), { alias: null, node: c.ex, deferAlias: s });
          } else {
            if (pt && !compatPort(pt, s.type)) throw E('Port `' + (pd.raw || pd.name) + '` is ' + tname(pt) + ' but `' + s.local + '` is ' + tname(s.type) + '. In a port map both must have the same type and width.', c.ex);
            if (dir === 'out' && en.port === 'in') throw E('Output port `' + pd.name + '` is connected to `' + s.local + '`, an input of the enclosing entity.', c.ex);
            bindings.set(key(pd.name), { alias: s, node: c.ex });
          }
          return;
        }
        // an expression: a separate port signal and a connecting process
        if (dir === 'inout') throw E('An inout port must be connected to a plain signal.', c.ex);
        bindings.set(key(pd.name), { node: c.ex, expr: c.ex, dir, sc });
      });
      // Verilog: aliases are only made when the widths agree (else an implicit assignment resizes)
      bindings.forEach((b, k) => {
        if (!b.deferAlias) return;
        const pd = child.ports.find((p) => key(p.name) === k);
        const s = b.deferAlias;
        let w;
        try { w = vlogType(pd, scopeForChildTypes(child, overrides, sc)).w; } catch (e) { w = s.width; }
        if (w === s.width) { b.alias = s; return; }
        warnings.push({ msg: 'Port `' + pd.name + '` of ' + it.label + ' is ' + w + ' bits but `' + s.local + '` is ' + s.width + ' bits: the value is ' + (w < s.width ? 'extended' : 'truncated') + '.', ln: b.node.ln, file: b.node.file });
        b.expr = b.node;
        b.dir = pd.dir === 'output' ? 'out' : 'in';
        b.sc = sc;
      });
      // connecting processes for expression connections, created once the child port signal exists
      bindings.forEach((b, k) => {
        if (!b.expr) return;
        const pd = child.ports.find((p) => key(p.name) === k);
        b.after = (portSig) => {
          if (b.dir === 'out') {
            // parent target <= port signal
            if (isV) compileAssign({ tgt: b.expr, exC: (cx) => { cx.reads.add(portSig); return { f: () => V.resize({ a: portSig.a, b: portSig.b, u: portSig.u }, portSig.width, Math.max(portSig.width, b.tw || 0), false), w: portSig.width }; }, ln: b.node.ln, col: b.node.col, file: b.node.file, name: 'the connection of ' + path + '.' + pd.name }, b.sc);
            else portProcVhdl(b.sc, b.expr, null, portSig, b.node, path + '.' + pd.name);
          } else {
            // port signal <= parent expression
            if (isV) {
              const pscope = { unit: child, path, prefix: path + '.', names: new Map([[key(pd.name), { kind: 'sig', sig: portSig }]]), parent: null, ts: b.sc.ts, uses: {} };
              const ex = b.expr;
              compileAssign({ tgt: { k: 'id', name: pd.name, ln: b.node.ln, col: b.node.col, file: b.node.file }, exC: (cx, w) => wexpr(ex, Object.assign({}, cx, { sc: b.sc }), w), ln: b.node.ln, col: b.node.col, file: b.node.file, name: 'the connection of ' + path + '.' + pd.name }, pscope);
            } else portProcVhdl(b.sc, null, b.expr, portSig, b.node, path + '.' + pd.name);
          }
        };
      });
      elabUnit(child, path, overrides, bindings, topName, it);
    }
    function scopeForChildTypes(child, overrides, parentSc) {
      // a scope with the child's generics/parameters, to size its port types before it is elaborated
      const sc = newScope(child, '', '', null);
      child.params.forEach((pd) => {
        try {
          const ov = overrides.get(key(pd.name));
          if (isV) {
            const src = ov ? ov.c : wa(pd.def, { sc, reads: null });
            sc.names.set(key(pd.name), { kind: 'const', v: src.build(src.w, src.s)(), w: src.w, s: src.s });
          } else {
            const t = vtype(pd.type, sc);
            sc.names.set(key(pd.name), { kind: 'const', t, v: ov ? ov.v(t) : vx(pd.def, { sc, reads: null }, t).f() });
          }
        } catch (e) { /* reported later */ }
      });
      void parentSc;
      return sc;
    }
    function compatPort(pt, st) {
      if (pt.k !== st.k) return false;
      if (pt.k === 'bits') return pt.w === st.w && (pt.vk === st.vk || (pt.bit && st.bit));
      if (pt.k === 'enum') return pt === st;
      return true;
    }
    function portProcVhdl(sc, tgtExpr, srcExpr, portSig, node, name) {
      const p = newProc(name ? 'the connection of ' + name : 'a port connection', sc, node);
      const cx = { sc, code: p.code, reads: new Set(), loops: [], waits: 0, item: p };
      curCx = sc.uses;
      if (tgtExpr) {
        // output: parent target <= port signal
        const tg = target(tgtExpr, cx, 'sig', p);
        const c = vassignable(tg.t, { t: portSig.type, f: sigReader(portSig) }, node, 'the connected signal');
        p.code.push({ op: 'asg', mode: 'sig', tgt: tg, wave: [{ ex: c.f, delay: null }], inertial: true, ln: node.ln, file: node.file });
        p.code.push({ op: 'wait', w: 'event', items: [{ edge: 'any', ex: sigReader(portSig), sigs: [portSig] }] });
        p.code.push({ op: 'jmp', to: 0 });
      } else {
        // input: port signal <= parent expression
        const c = vassignable(portSig.type, coerceLit(vx(srcExpr, cx, portSig.type), portSig.type, srcExpr), srcExpr, 'port `' + portSig.local + '`');
        const part = { sig: portSig, w: portSig.width, at: 0, off: 0, idx: null, key: p.key, mode: 'sig' };
        parts.push(part);
        p.code.push({ op: 'asg', mode: 'sig', tgt: { w: portSig.width, t: portSig.type, parts: [part] }, wave: [{ ex: c.f, delay: null }], inertial: true, ln: node.ln, file: node.file });
        const rs = sigsOf(cx.reads);
        if (!rs.length) p.code.push({ op: 'halt' });
        else {
          p.code.push({ op: 'wait', w: 'event', items: rs.map((sg) => ({ edge: 'any', ex: sigReader(sg), sigs: [sg] })) });
          p.code.push({ op: 'jmp', to: 0 });
        }
      }
      procs.push(p);
    }

    /* ============================================================ run elaboration */
    let topScope = null;
    try {
      topScope = elabUnit(top, '', new Map(), new Map(), top.raw || top.name);
    } catch (e) {
      if (e instanceof HdlError) { if (!errors.includes(e)) errors.push(e); } else throw e;
    }
    if (errors.length) return { ok: false, errors: dedupe(errors), warnings };

    // drivers: signals written by more than one process (VHDL signals, Verilog nets) are resolved
    const drvMap = new Map();
    parts.forEach((p) => {
      if (p.mode !== 'sig' && p.mode !== 'cont') return;
      let m = drvMap.get(p.sig);
      if (!m) drvMap.set(p.sig, (m = new Map()));
      if (!m.has(p.key)) m.set(p.key, m.size);
    });
    drvMap.forEach((m, s) => {
      if (m.size < 2) return;
      if (s.isNum) {
        const ws = procs.filter((p) => m.has(p.key)).map((p) => p.name);
        errors.push(new HdlError('Signal `' + s.local + '` (' + tname(s.type) + ') is assigned by more than one process (' + ws.join(' and ') + '). Only std_logic types can have several drivers.', s.ln, 0, s.file));
        return;
      }
      // which bits each process drives: a process that assigns v(0) only does not drive the rest of v
      const full = MASK(s.width);
      const masks = new Array(m.size).fill(0);
      parts.forEach((p) => {
        if (p.sig !== s || (p.mode !== 'sig' && p.mode !== 'cont')) return;
        const k = m.get(p.key);
        masks[k] = p.idx ? full : u32(masks[k] | (MASK(p.w) * 2 ** p.off));
      });
      let overlap = false;
      masks.reduce((seen, x) => { if (seen & x) overlap = true; return seen | x; }, 0);
      const ws = procs.filter((p) => m.has(p.key)).map((p) => p.name);
      if (!isV && overlap && (s.type.vk === 'bit' || s.type.vk === 'bitv')) {
        errors.push(new HdlError('Signal `' + s.local + '` (' + tname(s.type) + ') is assigned by more than one process (' + ws.join(' and ') + '). Only std_logic types can have several drivers.', s.ln, 0, s.file));
        return;
      }
      if (isV) s.drv = Array.from({ length: m.size }, () => V.z(s.width));
      else {
        // VHDL: a driver starts at the signal's initial value on the bits it drives and stays out of the others (Z yields)
        const init = { a: s.a, b: s.b, u: s.u };
        const only = (msk) => ({ a: u32(init.a & msk), b: u32((init.b & msk) | (full & ~msk)), u: u32(init.u & msk) });
        s.drv = masks.map(only);
        const none = u32(full & ~masks.reduce((x, y) => x | y, 0));
        if (none) s.drv.push(only(none)); // bits that nothing drives keep their initial value
      }
      if (overlap) warnings.push({ msg: '`' + s.name + '` has ' + m.size.toLocaleString('en-US') + ' drivers (' + (ws.length > 6 ? ws.slice(0, 5).concat('and ' + (ws.length - 5).toLocaleString('en-US') + ' more') : ws).join('; ') + '). Their values are resolved: a conflict between 0 and 1 shows as X.', ln: s.ln, file: s.file });
    });
    parts.forEach((p) => {
      const m = drvMap.get(p.sig);
      p.drv = (p.mode === 'sig' || p.mode === 'cont') && m && m.size > 1 ? m.get(p.key) : -1;
    });
    // Verilog nets that nothing drives float at z
    if (isV) sigs.forEach((s) => {
      if (s.kind === 'wire' && !s.writers && !s.floating && !drvMap.has(s)) {
        const z = V.z(s.width);
        s.a = z.a; s.b = z.b; s.u = 0;
        if (!(s.portOf && s.portOf.length > 1) && !inits.some((i) => i.sig === s)) s.undriven = true;
      }
    });
    if (errors.length) return { ok: false, errors: dedupe(errors), warnings };
    sigs.forEach((s) => { s.la = s.a; s.lb = s.b; s.lu = s.u; s.radix = H.defaultRadix(s); });

    // names for lookups (full path, case-insensitive for VHDL)
    const byName = new Map();
    groups.forEach((g) => g.entries.forEach((e) => {
      const full = (g.path ? g.path + '.' : '') + e.name;
      e.full = full;
      byName.set(isV ? full : full.toLowerCase(), e.sig);
    }));
    const model = { lang, top: top.raw || top.name, sigs, procs, R, inits, groups, byName, warnings, ts: top.ts || null };
    return { ok: true, model, errors: [], warnings };
  }
  function dedupe(list) {
    const seen = new Set();
    // consequences of a failed declaration go, unless nothing else would be left to show
    if (list.some((e) => !e.cascade)) list = list.filter((e) => !e.cascade);
    return list.filter((e) => {
      const k = e.file + ':' + e.ln + ':' + e.message; // one line of the list per message and source line
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }).sort((a, b) => (a.file === b.file ? a.ln - b.ln || a.col - b.col : a.file === 'design' ? -1 : 1)).filter((e) => {
      if (!e.once) return true;
      const k = 'once:' + e.file + ':' + e.once;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  /* ================================================================ parse + elaborate + run */
  /**
   * files: [{name:'design'|'tb', text}], lang: 'vhdl'|'verilog'.
   * Returns {ok, model, errors, warnings, units}.
   */
  H.build = function (files, lang, opts = {}) {
    const errors = [];
    const units = [];
    let ts = null;
    files.forEach((f) => {
      if (!f.text || !f.text.trim()) return;
      try {
        if (lang === 'verilog') {
          const r = H.verilog.parse(f.text, f.name, { timescale: ts });
          ts = r.timescale;
          units.push(...r.units);
        } else units.push(...H.vhdl.parse(f.text, f.name).units);
      } catch (e) {
        if (e instanceof HdlError) errors.push(e);
        else if (H.tooDeep(e)) errors.push(new HdlError(H.TOO_DEEP, 0, 0, f.name));
        else { if (typeof console !== 'undefined') console.error(e); errors.push(new HdlError('Internal parser error: ' + e.message, 0, 0, f.name)); }
      }
    });
    if (errors.length) return { ok: false, errors, warnings: [], units };
    let r;
    try {
      r = elaborate(units, lang, opts);
    } catch (e) {
      if (e instanceof HdlError) return { ok: false, errors: [e], warnings: [], units };
      if (H.tooDeep(e)) return { ok: false, errors: [new HdlError(H.TOO_DEEP)], warnings: [], units };
      if (typeof console !== 'undefined') console.error(e);
      return { ok: false, errors: [new HdlError('Internal elaboration error: ' + e.message)], warnings: [], units };
    }
    r.units = units;
    return r;
  };
  /** Build and simulate. opts.limit in ps. Returns build result plus {run}. */
  H.run = function (files, lang, opts = {}) {
    const b = H.build(files, lang, opts);
    if (!b.ok) return b;
    b.run = H.simulate(b.model, { limit: opts.limit, trace: opts.trace });
    return b;
  };
  H.elaborate = elaborate;
  H.types = T;
})();
