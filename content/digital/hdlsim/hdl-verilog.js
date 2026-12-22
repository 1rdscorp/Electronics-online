/* EL.hdl.verilog — lexer and recursive-descent parser for the Verilog teaching subset.
 * Produces design units in the common intermediate form that hdl-elab.js elaborates
 * (the VHDL parser produces the same form). Never evaluates learner text as JavaScript.
 *
 * Unit: {k:'unit', lang:'verilog', name, params, ports, decls, items, ts:{unit, prec}, ln, col, file}
 */
(function () {
  'use strict';
  const EL = (typeof window !== 'undefined' ? window : globalThis).EL;
  const H = EL.hdl;
  const { HdlError } = H;

  /* ================================================================ token stream (shared with VHDL) */
  class TokenStream {
    constructor(toks, lang) {
      this.t = toks;
      this.i = 0;
      this.lang = lang;
    }
    peek(k = 0) { return this.t[Math.min(this.i + k, this.t.length - 1)]; }
    next() { return this.t[Math.min(this.i++, this.t.length - 1)]; }
    is(v, k = 0) { const t = this.peek(k); return t.k !== 'str' && t.k !== 'num' && t.v === v; }
    isKw(v, k = 0) { const t = this.peek(k); return t.k === 'kw' && t.v === v; }
    accept(v) { if (this.is(v)) { this.i++; return true; } return false; }
    show(t) {
      if (t.k === 'eof') return 'the end of the file';
      return '`' + (t.raw || t.v) + '`';
    }
    fail(msg, t) {
      t = t || this.peek();
      return new HdlError(msg, t.ln, t.col, t.file);
    }
    expect(v, hint) {
      const t = this.peek();
      if (this.is(v)) { this.i++; return t; }
      let msg = 'Expected `' + v + '` but found ' + this.show(t) + '.';
      if (v === ';') {
        const prev = this.t[this.i - 1];
        if (prev && prev.ln < t.ln) {
          const e = new HdlError('Missing `;` at the end of this line.', prev.ln, prev.col + String(prev.raw || prev.v).length, prev.file);
          return (() => { throw e; })();
        }
      }
      if (hint) msg += ' ' + hint;
      throw this.fail(msg, t);
    }
    ident(what) {
      const t = this.peek();
      if (t.k === 'id') { this.i++; return t; }
      if (t.k === 'kw') throw this.fail('`' + (t.raw || t.v) + '` is a reserved word and cannot be used as ' + (what || 'a name') + '.', t);
      throw this.fail('Expected ' + (what || 'a name') + ' but found ' + this.show(t) + '.', t);
    }
  }
  H.TokenStream = TokenStream;

  /* ================================================================ lexer */
  const KW = new Set(('module endmodule input output inout wire reg integer parameter localparam assign always initial ' +
    'begin end if else case casez casex endcase default for while repeat forever posedge negedge or wait ' +
    'and nand nor xor xnor not buf signed unsigned logic always_ff always_comb always_latch ' +
    'generate endgenerate genvar function endfunction task endtask defparam specify endspecify primitive endprimitive ' +
    'real realtime time event fork join disable tri supply0 supply1 wand wor assert automatic').split(' '));
  const OPS = ['<<<', '>>>', '===', '!==', '==', '!=', '<=', '>=', '&&', '||', '<<', '>>', '~&', '~|', '~^', '^~', '**', '+:', '-:', '++', '--', '+=', '-=',
    '+', '-', '*', '/', '%', '&', '|', '^', '~', '!', '<', '>', '=', '?', ':', ';', ',', '.', '(', ')', '[', ']', '{', '}', '#', '@'];

  function lex(src, file) {
    const toks = [];
    let i = 0, ln = 1, lineStart = 0;
    const n = src.length;
    const tok = (k, v, start, raw, extra) => {
      const t = { k, v, ln, col: start - lineStart + 1, file, raw };
      if (extra) Object.assign(t, extra);
      toks.push(t);
      return t;
    };
    const err = (msg, at) => new HdlError(msg, ln, (at == null ? i : at) - lineStart + 1, file);
    while (i < n) {
      const c = src[i];
      if (c === '\n') { ln++; i++; lineStart = i; continue; }
      if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || H.isOddSpace(c)) { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') {
        const s0 = i, l0 = ln, c0 = i - lineStart + 1;
        i += 2;
        while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') { ln++; lineStart = i + 1; } i++; }
        if (i >= n) throw new HdlError('This /* comment is never closed with */.', l0, c0, file);
        i += 2;
        void s0;
        continue;
      }
      const start = i;
      if (c === '`') {
        let j = i + 1;
        while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++;
        const name = src.slice(i + 1, j);
        let e = j;
        while (e < n && src[e] !== '\n') e++;
        const rest = src.slice(j, e).replace(/\/\/.*$/, '').trim();
        tok('dir', name, start, '`' + name, { arg: rest });
        i = e;
        continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        let j = i + 1;
        while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++;
        const w = src.slice(i, j);
        tok(KW.has(w) ? 'kw' : 'id', w, start, w);
        i = j;
        continue;
      }
      if (c === '\\') {
        let j = i + 1;
        while (j < n && !/\s/.test(src[j])) j++;
        tok('id', src.slice(i + 1, j), start, src.slice(i, j));
        i = j;
        continue;
      }
      if (c === '$') {
        let j = i + 1;
        while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++;
        if (j === i + 1) throw err('A `$` must be followed by the name of a system task, like $display.');
        tok('sys', src.slice(i, j), start, src.slice(i, j));
        i = j;
        continue;
      }
      if (c === '"') {
        let j = i + 1, s = '';
        while (j < n && src[j] !== '"') {
          if (src[j] === '\n') throw err('This string is not closed with `"` before the end of the line.', start);
          if (src[j] === '\\' && j + 1 < n) {
            const e = src[j + 1];
            s += e === 'n' ? '\n' : e === 't' ? '\t' : e === '\\' ? '\\' : e === '"' ? '"' : e === '%' ? '%' : e;
            j += 2;
            continue;
          }
          s += src[j++];
        }
        if (j >= n) throw err('This string is not closed with `"`.', start);
        tok('str', s, start, src.slice(i, j + 1));
        i = j + 1;
        continue;
      }
      // numbers: 12, 4'b1010, 'hFF, 8 'd 5, 2.5, 1_000
      if (/[0-9]/.test(c) || (c === "'" && /[sSbBoOdDhH]/.test(src[i + 1] || ''))) {
        let j = i, size = null;
        if (/[0-9]/.test(c)) {
          while (j < n && /[0-9_]/.test(src[j])) j++;
          // real number?
          if (src[j] === '.' && /[0-9]/.test(src[j + 1] || '')) {
            j++;
            while (j < n && /[0-9_]/.test(src[j])) j++;
            if (/[eE]/.test(src[j] || '') && /[-+0-9]/.test(src[j + 1] || '')) { j += 2; while (j < n && /[0-9]/.test(src[j])) j++; }
            tok('num', Number(src.slice(i, j).replace(/_/g, '')), start, src.slice(i, j), { real: true });
            i = j;
            continue;
          }
          let k = j;
          while (k < n && (src[k] === ' ' || src[k] === '\t')) k++;
          if (src[k] === "'" && /[sSbBoOdDhH]/.test(src[k + 1] || '')) {
            size = Number(src.slice(i, j).replace(/_/g, ''));
            j = k;
          } else {
            tok('num', src.slice(i, j).replace(/_/g, ''), start, src.slice(i, j), { base: 10, unsized: true });
            i = j;
            continue;
          }
        }
        // j at the quote
        j++;
        let signed = false;
        if (/[sS]/.test(src[j])) { signed = true; j++; }
        const b = src[j].toLowerCase();
        const base = b === 'b' ? 2 : b === 'o' ? 8 : b === 'd' ? 10 : 16;
        j++;
        while (j < n && (src[j] === ' ' || src[j] === '\t')) j++;
        const d0 = j;
        while (j < n && /[0-9a-fA-FxXzZ?_]/.test(src[j])) j++;
        const digits = src.slice(d0, j).replace(/_/g, '');
        if (!digits) throw err('This number has a base (\'' + b + ') but no digits after it.', start);
        tok('num', digits, start, src.slice(start, j), { base, size, signed, unsized: size == null });
        i = j;
        continue;
      }
      let op = null;
      for (const o of OPS) if (src.startsWith(o, i)) { op = o; break; }
      if (!op) throw err(H.badChar(c));
      tok('op', op, start, op);
      i += op.length;
    }
    toks.push({ k: 'eof', v: '', ln, col: i - lineStart + 1, file });
    return toks;
  }

  /** Number token → IR literal {k:'num', w (null = unsized), signed, a, b} (planes like hdl-core). */
  function numLit(t) {
    const pos = { ln: t.ln, col: t.col, file: t.file };
    if (t.real) return Object.assign({ k: 'real', v: t.v }, pos);
    const digits = String(t.v);
    const base = t.base;
    let w = t.size;
    if (w != null && (w < 1 || w > 32)) throw new HdlError((w < 1 ? 'A number must be at least 1 bit wide.' : 'Numbers wider than 32 bits are not supported in this simulator.'), t.ln, t.col, t.file);
    let a = 0, b = 0;
    if (base === 10) {
      if (/[xz?]/i.test(digits)) {
        if (digits.length !== 1) throw new HdlError('A decimal number can only be a single x or z digit.', t.ln, t.col, t.file);
        const ww = w || 32, m = H.V.MASK(ww);
        if (/x/i.test(digits)) { a = m; b = m; } else { a = 0; b = m; }
      } else {
        if (!/^[0-9]+$/.test(digits)) throw new HdlError('`' + t.raw + '` is not a valid decimal number.', t.ln, t.col, t.file);
        const v = Number(digits);
        if (v > 0xffffffff) throw new HdlError('Numbers above 4294967295 (32 bits) are not supported in this simulator.', t.ln, t.col, t.file);
        a = v;
      }
    } else {
      const per = base === 2 ? 1 : base === 8 ? 3 : 4;
      let bits = 0;
      const planesA = [], planesB = [];
      for (const ch of digits.toLowerCase()) {
        let da = 0, db = 0;
        if (ch === 'x') { da = (1 << per) - 1; db = da; }
        else if (ch === 'z' || ch === '?') { db = (1 << per) - 1; }
        else {
          da = parseInt(ch, 16);
          if (!(da < base)) throw new HdlError('`' + ch + '` is not a valid digit in base ' + base + ' in `' + t.raw + '`.', t.ln, t.col, t.file);
        }
        planesA.push(da); planesB.push(db);
        bits += per;
      }
      // build from the least significant digit, keeping 32 bits
      let sh = 0;
      for (let k = planesA.length - 1; k >= 0; k--) {
        if (sh < 32) {
          a += (planesA[k] * 2 ** sh) % 4294967296;
          b += (planesB[k] * 2 ** sh) % 4294967296;
        }
        sh += per;
      }
      a = a % 4294967296; b = b % 4294967296;
      // a leading x or z digit extends to the full size
      const lead = digits[0].toLowerCase();
      const ww = w || Math.max(32, 0);
      if ((lead === 'x' || lead === 'z' || lead === '?') && ww > bits) {
        const ext = (H.V.MASK(ww) - H.V.MASK(Math.min(bits, 32))) >>> 0;
        b = (b + ext) >>> 0;
        if (lead === 'x') a = (a + ext) >>> 0;
      }
      if (w != null && bits > w) {
        // digits beyond the size are dropped (Verilog truncates from the left)
        const m = H.V.MASK(w);
        a = (a & m) >>> 0; b = (b & m) >>> 0;
      }
    }
    const ww = w || 32;
    const m = H.V.MASK(ww);
    return Object.assign({ k: 'num', w: w || null, signed: t.unsized && base === 10 ? true : !!t.signed, a: (a & m) >>> 0, b: (b & m) >>> 0, text: t.raw }, pos);
  }

  /* ================================================================ parser */
  const UNSUPPORTED = {
    generate: '`generate` blocks are not supported in this simulator. Write each instance or statement out.',
    genvar: '`genvar` (generate loops) is not supported in this simulator.',
    function: 'Functions are not supported in this simulator. Write the expression inline.',
    task: 'Tasks are not supported in this simulator. Write the statements inline in the initial block.',
    defparam: '`defparam` is not supported: override parameters with #(.NAME(value)) on the instance.',
    specify: '`specify` blocks are not supported in this simulator.',
    primitive: 'User-defined primitives are not supported in this simulator.',
    real: 'The `real` type is not supported in this simulator: use integers.',
    realtime: '`realtime` variables are not supported in this simulator.',
    time: '`time` variables are not supported in this simulator: use an integer.',
    event: 'Named events are not supported in this simulator.',
    fork: '`fork … join` is not supported in this simulator: use separate initial blocks.',
    disable: '`disable` is not supported in this simulator.',
    always_latch: '`always_latch` is not supported in this simulator.',
    automatic: '`automatic` is not supported in this simulator.',
    wand: '`wand` nets are not supported in this simulator.',
    wor: '`wor` nets are not supported in this simulator.',
  };

  function parse(src, file, opts = {}) {
    const S = new TokenStream(lex(src, file), 'verilog');
    const units = [];
    let ts = opts.timescale || { unit: 1000, prec: 1 };
    const pos = (t) => ({ ln: t.ln, col: t.col, file: t.file });

    function unsupported(t) {
      if (t && UNSUPPORTED[t.v]) throw S.fail(UNSUPPORTED[t.v], t);
    }
    function timeUnit(txt, t) {
      const m = /^\s*(1|10|100)\s*(s|ms|us|ns|ps|fs)\s*$/.exec(txt);
      if (!m) throw S.fail('A time unit in `timescale must be 1, 10 or 100 followed by s, ms, us, ns, ps or fs.', t);
      const scale = { s: 1e12, ms: 1e9, us: 1e6, ns: 1e3, ps: 1, fs: 1e-3 }[m[2]];
      return Number(m[1]) * scale;
    }
    function directive(t) {
      const name = t.v;
      if (name === 'timescale') {
        const parts = t.arg.split('/');
        if (parts.length !== 2) throw S.fail('Write `timescale as unit/precision, for example `timescale 1ns/1ps.', t);
        const unit = timeUnit(parts[0], t), prec = timeUnit(parts[1], t);
        if (prec > unit) throw S.fail('The precision of `timescale cannot be coarser than its unit.', t);
        if (prec < 1) throw S.fail('Time precisions finer than 1 ps are not supported in this simulator.', t);
        ts = { unit, prec };
        return;
      }
      if (name === 'default_nettype' || name === 'resetall' || name === 'celldefine' || name === 'endcelldefine') return;
      throw S.fail('The compiler directive `' + name + ' is not supported in this simulator (only `timescale).', t);
    }

    /* ---------------------------------------------------------- expressions */
    const BIN = [
      ['||'], ['&&'], ['|'], ['^', '~^', '^~'], ['&'], ['==', '!=', '===', '!=='], ['<', '<=', '>', '>='],
      ['<<', '>>', '<<<', '>>>'], ['+', '-'], ['*', '/', '%'], ['**'],
    ];
    function expr() {
      const c = binary(0);
      if (S.is('?')) {
        const t = S.next();
        const a = expr();
        S.expect(':', 'A conditional expression needs both parts: cond ? a : b.');
        const b = expr();
        return Object.assign({ k: 'tern', c, a, b }, pos(t));
      }
      return c;
    }
    function binary(level) {
      if (level >= BIN.length) return unary();
      let left = binary(level + 1);
      for (;;) {
        const t = S.peek();
        if (t.k === 'op' && BIN[level].includes(t.v)) {
          S.next();
          const right = level === BIN.length - 1 ? binary(level) : binary(level + 1);
          left = Object.assign({ k: 'bin', op: t.v === '^~' ? '~^' : t.v, a: left, b: right }, pos(t));
          if (level === BIN.length - 1) return left;
        } else return left;
      }
    }
    function unary() {
      const t = S.peek();
      if (t.k === 'op' && ['+', '-', '!', '~', '&', '|', '^', '~&', '~|', '~^', '^~'].includes(t.v)) {
        S.next();
        const a = unary();
        return Object.assign({ k: 'un', op: t.v === '^~' ? '~^' : t.v, a }, pos(t));
      }
      return postfix(primary());
    }
    function postfix(e) {
      while (S.is('[')) {
        const t = S.next();
        const i1 = expr();
        if (S.accept(':')) {
          const i2 = expr();
          S.expect(']');
          e = Object.assign({ k: 'slice', base: e, l: i1, r: i2 }, pos(t));
        } else if (S.is('+:') || S.is('-:')) {
          const op = S.next().v;
          const wd = expr();
          S.expect(']');
          e = Object.assign({ k: 'islice', base: e, at: i1, wd, up: op === '+:' }, pos(t));
        } else {
          S.expect(']', 'A bit select is written a[3]; a part select a[7:4].');
          e = Object.assign({ k: 'idx', base: e, i: i1 }, pos(t));
        }
      }
      return e;
    }
    function primary() {
      const t = S.peek();
      if (t.k === 'num') { S.next(); return numLit(t); }
      if (t.k === 'str') { S.next(); return Object.assign({ k: 'str', s: t.v }, pos(t)); }
      if (t.k === 'id') {
        S.next();
        if (S.is('(')) throw S.fail('`' + t.v + '(…)` looks like a function call. Functions are not supported in this simulator.', t);
        return Object.assign({ k: 'id', name: t.v }, pos(t));
      }
      if (t.k === 'sys') {
        S.next();
        const args = [];
        if (S.accept('(')) {
          if (!S.is(')')) {
            do { args.push(S.is(',') ? null : expr()); } while (S.accept(','));
          }
          S.expect(')');
        }
        return Object.assign({ k: 'sysf', name: t.v, args }, pos(t));
      }
      if (S.is('(')) {
        S.next();
        const e = expr();
        S.expect(')', 'Parentheses must be balanced: every ( needs its ).');
        return e;
      }
      if (S.is('{')) {
        S.next();
        const first = expr();
        if (S.is('{')) {
          // replication {n{a, b}}
          S.next();
          const parts = [expr()];
          while (S.accept(',')) parts.push(expr());
          S.expect('}');
          S.expect('}');
          return Object.assign({ k: 'rep', n: first, parts }, pos(t));
        }
        const parts = [first];
        while (S.accept(',')) parts.push(expr());
        S.expect('}', 'A concatenation is written {a, b, c}.');
        return Object.assign({ k: 'cat', parts }, pos(t));
      }
      if (t.k === 'kw') {
        unsupported(t);
        throw S.fail('`' + t.v + '` cannot be used inside an expression.', t);
      }
      throw S.fail('Expected a value or a signal name but found ' + S.show(t) + '.', t);
    }

    /* ---------------------------------------------------------- statements */
    function delayValue() {
      // after '#': number, identifier or (expr)
      const t = S.peek();
      if (t.k === 'num') { S.next(); return numLit(t); }
      if (t.k === 'id') { S.next(); return Object.assign({ k: 'id', name: t.v }, pos(t)); }
      if (S.is('(')) { S.next(); const e = expr(); S.expect(')'); return e; }
      throw S.fail('Expected a delay after `#`, like #10 or #(PERIOD/2).', t);
    }
    function eventControl() {
      // after '@'
      const t = S.peek();
      if (S.accept('*')) return 'all';
      if (t.k === 'id') { S.next(); return [{ edge: 'any', ex: Object.assign({ k: 'id', name: t.v }, pos(t)) }]; }
      S.expect('(', 'An event control is written @(posedge clk) or @(a or b) or @(*).');
      if (S.is('*')) { S.next(); S.expect(')'); return 'all'; }
      const items = [];
      do {
        let edge = 'any';
        if (S.isKw('posedge')) { S.next(); edge = 'pos'; }
        else if (S.isKw('negedge')) { S.next(); edge = 'neg'; }
        items.push({ edge, ex: expr() });
      } while (S.accept(',') || (S.isKw('or') && S.next()));
      S.expect(')', 'Separate the events with `or` or a comma.');
      return items;
    }
    function lvalue() {
      const t = S.peek();
      if (S.is('{')) {
        S.next();
        const parts = [lvalue()];
        while (S.accept(',')) parts.push(lvalue());
        S.expect('}');
        return Object.assign({ k: 'cat', parts }, pos(t));
      }
      const id = S.ident('the name of a signal to assign');
      return postfix(Object.assign({ k: 'id', name: id.v }, pos(id)));
    }
    function stmtOrNull() {
      if (S.accept(';')) return [];
      return [stmt()];
    }
    function stmtList(s) { return s.k === 'block' && !s.label ? s.body : [s]; }
    function stmt() {
      const t = S.peek();
      const P = pos(t);
      if (t.k === 'kw') {
        switch (t.v) {
          case 'begin': {
            S.next();
            let label = null;
            if (S.accept(':')) label = S.ident('a block name').v;
            const body = [];
            while (!S.isKw('end')) {
              if (S.peek().k === 'eof') throw S.fail('This `begin` has no matching `end`.', t);
              if (S.isKw('reg') || S.isKw('integer')) throw S.fail('Declare signals at the top of the module, not inside begin … end.', S.peek());
              body.push(stmt());
            }
            S.next();
            if (S.accept(':')) S.ident('a block name');
            return Object.assign({ k: 'block', body, label }, P);
          }
          case 'if': {
            S.next();
            S.expect('(', 'Write the condition in parentheses: if (a == 1).');
            const cond = expr();
            if (S.is('=')) throw S.fail('A single `=` assigns. To compare inside a condition, write `==`.', S.peek());
            S.expect(')');
            const then = stmtOrNull();
            let els = null;
            if (S.isKw('else')) { S.next(); els = stmtOrNull(); }
            return Object.assign({ k: 'if', cond, then: flat(then), else: els ? flat(els) : null }, P);
          }
          case 'case': case 'casez': case 'casex': {
            S.next();
            S.expect('(');
            const sel = expr();
            S.expect(')');
            const arms = [];
            while (!S.isKw('endcase')) {
              const at = S.peek();
              if (at.k === 'eof') throw S.fail('This `' + t.v + '` has no matching `endcase`.', t);
              if (S.isKw('default')) {
                S.next();
                S.accept(':');
                arms.push({ choices: 'default', body: flat(stmtOrNull()), ln: at.ln });
                continue;
              }
              const choices = [expr()];
              while (S.accept(',')) choices.push(expr());
              S.expect(':', 'Each case item is written value: statement; and the case closes with `endcase`.');
              arms.push({ choices, body: flat(stmtOrNull()), ln: at.ln });
            }
            S.next();
            return Object.assign({ k: 'case', kind: t.v, sel, arms }, P);
          }
          case 'for': {
            S.next();
            S.expect('(');
            const init = simpleAssign();
            S.expect(';', 'A for loop is written for (i = 0; i < 8; i = i + 1).');
            const cond = expr();
            S.expect(';', 'A for loop is written for (i = 0; i < 8; i = i + 1).');
            const step = simpleAssign();
            S.expect(')');
            const body = flat(stmtOrNull());
            return Object.assign({ k: 'for', init, cond, step, body }, P);
          }
          case 'while': {
            S.next();
            S.expect('(');
            const cond = expr();
            S.expect(')');
            return Object.assign({ k: 'while', cond, body: flat(stmtOrNull()) }, P);
          }
          case 'repeat': {
            S.next();
            S.expect('(');
            const count = expr();
            S.expect(')');
            return Object.assign({ k: 'repeat', count, body: flat(stmtOrNull()) }, P);
          }
          case 'forever': {
            S.next();
            return Object.assign({ k: 'forever', body: flat(stmtOrNull()) }, P);
          }
          case 'wait': {
            S.next();
            S.expect('(', 'Write wait (condition);');
            const cond = expr();
            S.expect(')');
            return Object.assign({ k: 'waitlevel', cond, body: flat(stmtOrNull()) }, P);
          }
          case 'assert': {
            S.next();
            S.expect('(');
            const cond = expr();
            S.expect(')');
            let els = null;
            if (S.isKw('else')) { S.next(); els = flat(stmtOrNull()); }
            else S.expect(';');
            return Object.assign({ k: 'vassert', cond, else: els }, P);
          }
          default:
            unsupported(t);
            if (t.v === 'assign') throw S.fail('`assign` belongs outside always and initial blocks. Inside them, write the assignment without `assign`.', t);
            if (t.v === 'end' || t.v === 'endmodule' || t.v === 'endcase') throw S.fail('Unexpected `' + t.v + '`: a statement is missing, or there is one `end` too many.', t);
            if (t.v === 'else') throw S.fail('This `else` has no `if`. Check for a `;` between the if statement and else, or for a missing begin … end.', t);
            throw S.fail('Expected a statement but found `' + t.v + '`.', t);
        }
      }
      if (S.is('#')) {
        S.next();
        const d = delayValue();
        return Object.assign({ k: 'delay', d, body: flat(stmtOrNull()) }, P);
      }
      if (S.is('@')) {
        S.next();
        const items = eventControl();
        return Object.assign({ k: 'at', items, body: flat(stmtOrNull()) }, P);
      }
      if (t.k === 'sys') {
        S.next();
        const args = [];
        if (S.accept('(')) {
          if (!S.is(')')) {
            do { args.push(S.is(',') || S.is(')') ? null : expr()); } while (S.accept(','));
          }
          S.expect(')');
        }
        S.expect(';');
        return Object.assign({ k: 'sys', name: t.v, args }, P);
      }
      if (S.is(';')) { S.next(); return Object.assign({ k: 'null' }, P); }
      if (t.k === 'id' && S.is('(', 1)) throw S.fail('`' + t.v + '(…);` looks like a task call. Tasks are not supported in this simulator.', t);
      // assignment
      const s = assignStmt();
      S.expect(';');
      return s;
    }
    function flat(list) {
      const out = [];
      list.forEach((s) => (s.k === 'block' && !s.label ? out.push(...s.body) : out.push(s)));
      return out;
    }
    function simpleAssign() {
      const t = S.peek();
      const tgt = lvalue();
      if (S.is('++') || S.is('--')) {
        const op = S.next().v;
        const one = { k: 'num', w: null, signed: true, a: 1, b: 0, ln: t.ln, col: t.col, file: t.file };
        return Object.assign({ k: 'asg', mode: 'blk', tgt, ex: { k: 'bin', op: op[0], a: tgt, b: one, ln: t.ln, col: t.col, file: t.file } }, pos(t));
      }
      if (S.is('+=') || S.is('-=')) {
        const op = S.next().v;
        const e = expr();
        return Object.assign({ k: 'asg', mode: 'blk', tgt, ex: { k: 'bin', op: op[0], a: tgt, b: e, ln: t.ln, col: t.col, file: t.file } }, pos(t));
      }
      S.expect('=', 'Use = for the assignments of a for loop.');
      return Object.assign({ k: 'asg', mode: 'blk', tgt, ex: expr() }, pos(t));
    }
    function assignStmt() {
      const t = S.peek();
      if (t.k !== 'id' && !S.is('{')) throw S.fail('Expected a statement but found ' + S.show(t) + '.', t);
      const tgt = lvalue();
      if (S.is('++') || S.is('--') || S.is('+=') || S.is('-=')) {
        S.i -= 0;
        // re-parse as simple assignment from the same target
        const op = S.next().v;
        const rhs = op.length === 2 && op[1] === '=' ? expr() : { k: 'num', w: null, signed: true, a: 1, b: 0, ln: t.ln, col: t.col, file: t.file };
        return Object.assign({ k: 'asg', mode: 'blk', tgt, ex: { k: 'bin', op: op[0], a: tgt, b: rhs, ln: t.ln, col: t.col, file: t.file } }, pos(t));
      }
      let mode;
      if (S.accept('=')) mode = 'blk';
      else if (S.accept('<=')) mode = 'nba';
      else {
        const n = S.peek();
        if (n.v === ':' && n.k === 'op' && S.is('=', 1)) throw S.fail('Verilog assigns with = or <=, not := (that is VHDL).', n);
        throw S.fail('Expected `=` or `<=` after the name of the signal to assign, but found ' + S.show(n) + '.', n);
      }
      let delay = null;
      if (S.is('#')) { S.next(); delay = delayValue(); }
      if (S.is('@')) throw S.fail('Intra-assignment event controls (a = @(…) b) are not supported in this simulator.', S.peek());
      const ex = expr();
      if (delay && mode === 'blk') throw S.fail('A delay inside a blocking assignment (a = #5 b) is not supported here: write #5 a = b; or use <=.', t);
      return Object.assign({ k: 'asg', mode, tgt, ex, delay }, pos(t));
    }

    /* ---------------------------------------------------------- declarations */
    function range() {
      // [msb:lsb] or null
      if (!S.is('[')) return null;
      const t = S.next();
      const l = expr();
      S.expect(':', 'A range is written [7:0].');
      const r = expr();
      S.expect(']');
      return Object.assign({ l, r }, pos(t));
    }
    function netKind() {
      if (S.isKw('wire') || S.isKw('reg') || S.isKw('logic') || S.isKw('integer') || S.isKw('tri')) {
        const v = S.next().v;
        return v === 'tri' ? 'wire' : v;
      }
      if (S.isKw('supply0') || S.isKw('supply1')) throw S.fail('supply0 / supply1 nets are not supported in this simulator: use 1\'b0 or 1\'b1.', S.peek());
      unsupported(S.peek());
      return null;
    }
    function memCheck() {
      if (S.is('[')) throw S.fail('Arrays and memories (reg [7:0] mem [0:15]) are not supported in this simulator.', S.peek());
    }
    function declList(kind, rng, signed, into, startTok, dir, ansi) {
      do {
        const id = S.ident('a signal name');
        memCheck();
        let init = null;
        if (S.accept('=')) init = expr();
        into.push(Object.assign({ name: id.v, net: kind, type: { range: rng, signed: signed || kind === 'integer', integer: kind === 'integer' }, init, dir }, pos(id)));
        if (ansi) {
          // in an ANSI port list a comma may be followed by the next port with its own direction
          if (S.is(',') && S.peek(1).k === 'kw') return;
        }
      } while (S.accept(','));
      void startTok;
    }

    function moduleDecl(mt) {
      const name = S.ident('a module name');
      const u = Object.assign({ k: 'unit', lang: 'verilog', name: name.v, params: [], ports: [], decls: [], items: [], ts: Object.assign({}, ts) }, pos(name));
      // parameter port list #( parameter N = 4, ... )
      if (S.is('#')) {
        S.next();
        S.expect('(');
        if (!S.is(')')) {
          do {
            if (S.isKw('parameter') || S.isKw('localparam')) S.next();
            if (S.isKw('integer')) S.next();
            const signed = S.isKw('signed') ? (S.next(), true) : false;
            const rng = range();
            const id = S.ident('a parameter name');
            S.expect('=', 'A parameter needs a default value: parameter N = 4.');
            u.params.push(Object.assign({ name: id.v, def: expr(), range: rng, signed, local: false }, pos(id)));
          } while (S.accept(','));
        }
        S.expect(')');
      }
      const nonAnsi = [];
      if (S.accept('(')) {
        if (!S.is(')')) {
          if (S.peek().k === 'id') {
            // non-ANSI: (a, b, y) — directions come later in the body
            do { const id = S.ident('a port name'); nonAnsi.push(id); } while (S.accept(','));
          } else {
            let dir = null, kind = 'wire', rng = null, signed = false;
            do {
              if (S.isKw('input') || S.isKw('output') || S.isKw('inout')) {
                dir = S.next().v;
                kind = netKind() || 'wire';
                signed = S.isKw('signed') ? (S.next(), true) : false;
                rng = range();
              } else if (!dir) throw S.fail('Each port needs a direction: input, output or inout.', S.peek());
              else if (S.isKw('wire') || S.isKw('reg')) throw S.fail('A port starts with its direction: input ' + S.peek().v + ' name. (Only a bare name, like `, b`, repeats the direction of the port before it.)', S.peek());
              const list = [];
              const id = S.ident('a port name');
              memCheck();
              let init = null;
              if (S.accept('=')) init = expr();
              list.push(Object.assign({ name: id.v, net: kind, type: { range: rng, signed: signed || kind === 'integer', integer: kind === 'integer' }, init, dir }, pos(id)));
              list.forEach((p) => u.ports.push(p));
            } while (S.accept(','));
          }
        }
        S.expect(')', 'Close the port list with `)`.');
      }
      S.expect(';', 'A module header ends with `;` after the port list.');
      // body
      while (!S.isKw('endmodule')) {
        const t = S.peek();
        if (t.k === 'eof') throw S.fail('Module `' + u.name + '` has no `endmodule`.', mt);
        if (t.k === 'dir') { S.next(); directive(t); continue; }
        moduleItem(u, nonAnsi);
      }
      S.next();
      // non-ANSI ports must all have been declared
      nonAnsi.forEach((id) => {
        if (!u.ports.some((p) => p.name === id.v)) throw new HdlError('Port `' + id.v + '` is listed in the header but never declared as input or output.', id.ln, id.col, id.file);
      });
      // order non-ANSI ports as in the header
      if (nonAnsi.length) u.ports.sort((a, b) => nonAnsi.findIndex((x) => x.v === a.name) - nonAnsi.findIndex((x) => x.v === b.name));
      return u;
    }

    function moduleItem(u, nonAnsi) {
      const t = S.peek();
      const P = pos(t);
      if (t.k === 'kw') {
        switch (t.v) {
          case 'input': case 'output': case 'inout': {
            S.next();
            if (!nonAnsi.length) throw S.fail('Port `' + t.v + '` declarations in the body need the port names listed in the module header. Easier: declare the ports in the header, ANSI style.', t);
            const kind = netKind() || 'wire';
            const signed = S.isKw('signed') ? (S.next(), true) : false;
            const rng = range();
            const list = [];
            declList(kind, rng, signed, list, t, t.v);
            list.forEach((p) => {
              if (!nonAnsi.some((x) => x.v === p.name)) throw new HdlError('`' + p.name + '` is not in the port list of the module header.', p.ln, p.col, p.file);
              const old = u.ports.find((q) => q.name === p.name);
              if (old) Object.assign(old, p);
              else u.ports.push(p);
            });
            S.expect(';');
            return;
          }
          case 'wire': case 'reg': case 'logic': case 'integer': case 'tri': {
            S.next();
            const kind = t.v === 'tri' ? 'wire' : t.v;
            const signed = S.isKw('signed') ? (S.next(), true) : false;
            const rng = kind === 'integer' ? null : range();
            // wire #3 y = a;  is a continuous assignment with a delay
            let netDelay = null;
            if (S.is('#')) {
              if (kind !== 'wire') throw S.fail('Only a wire can have a delay in its declaration (wire #3 y = a;).', S.peek());
              S.next();
              netDelay = delayValue();
            }
            const list = [];
            declList(kind, rng, signed, list, t);
            S.expect(';');
            if (netDelay && list.some((d) => !d.init)) throw S.fail('A delay on a wire declaration needs a value: wire #3 y = a;  (or declare the wire, then write assign #3 y = a;).', t);
            list.forEach((d) => {
              // a non-ANSI port declared again as reg/wire: merge its kind
              const port = u.ports.find((p) => p.name === d.name);
              if (port && nonAnsi.length) {
                port.net = d.net;
                if (d.type.range) port.type = d.type;
                return;
              }
              if (d.init && kind === 'wire') {
                u.decls.push(Object.assign({}, d, { k: 'sig', init: null }));
                u.items.push(Object.assign({ k: 'assign', tgt: { k: 'id', name: d.name, ln: d.ln, col: d.col, file: d.file }, ex: d.init, delay: netDelay }, pos(d)));
              } else u.decls.push(Object.assign({ k: 'sig' }, d));
            });
            return;
          }
          case 'parameter': case 'localparam': {
            S.next();
            if (S.isKw('integer')) S.next();
            const signed = S.isKw('signed') ? (S.next(), true) : false;
            const rng = range();
            do {
              const id = S.ident('a parameter name');
              S.expect('=', 'A parameter needs a value: parameter N = 4;');
              u.params.push(Object.assign({ name: id.v, def: expr(), range: rng, signed, local: t.v === 'localparam' }, pos(id)));
            } while (S.accept(','));
            S.expect(';');
            return;
          }
          case 'assign': {
            S.next();
            let delay = null;
            if (S.is('#')) { S.next(); delay = delayValue(); }
            do {
              const at = S.peek();
              const tgt = lvalue();
              if (S.is('<=')) throw S.fail('A continuous assignment uses `=`: assign y = a & b;', S.peek());
              S.expect('=', 'A continuous assignment is written assign y = a & b;');
              u.items.push(Object.assign({ k: 'assign', tgt, ex: expr(), delay }, pos(at)));
            } while (S.accept(','));
            S.expect(';');
            return;
          }
          case 'always': case 'always_ff': case 'always_comb': {
            S.next();
            if (S.is('(')) throw S.fail('An event list starts with `@`: always @(posedge clk) or always @(*).', S.peek());
            const body = stmt();
            u.items.push(Object.assign({ k: 'proc', kind: t.v === 'always_comb' ? 'comb' : 'always', body: [body] }, P));
            return;
          }
          case 'initial': {
            S.next();
            const body = stmt();
            u.items.push(Object.assign({ k: 'proc', kind: 'initial', body: [body] }, P));
            return;
          }
          case 'and': case 'or': case 'nand': case 'nor': case 'xor': case 'xnor': case 'not': case 'buf': {
            S.next();
            if (S.is('#')) throw S.fail('Gate delays (and #2 g1 …) are not supported in this simulator.', S.peek());
            do {
              let label = null;
              if (S.peek().k === 'id') label = S.next().v;
              S.expect('(', 'A gate is written ' + t.v + ' g1 (y, a, b);');
              const args = [expr()];
              while (S.accept(',')) args.push(expr());
              S.expect(')');
              if (args.length < 2) throw S.fail('A `' + t.v + '` gate needs an output and at least one input.', t);
              if ((t.v === 'not' || t.v === 'buf') && args.length !== 2) throw S.fail('A `' + t.v + '` gate has one output and one input.', t);
              if (t.v !== 'not' && t.v !== 'buf' && args.length < 3) throw S.fail('A `' + t.v + '` gate needs at least two inputs.', t);
              u.items.push(Object.assign({ k: 'gate', gate: t.v, label, out: args[0], ins: args.slice(1) }, P));
            } while (S.accept(','));
            S.expect(';');
            return;
          }
          case 'endmodule': return;
          case 'module': throw S.fail('Module `' + u.name + '` is missing its `endmodule` before the next module starts.', t);
          default:
            unsupported(t);
            if (t.v === 'end') throw S.fail('This `end` has no `begin`. A block with more than one statement needs begin … end: always @(posedge clk) begin … end', t);
            throw S.fail('`' + t.v + '` cannot start an item inside a module.', t);
        }
      }
      if (t.k === 'id') {
        // module instantiation: name [#(...)] label (conns) ;
        S.next();
        const inst = Object.assign({ k: 'inst', unit: t.v, params: [], conns: [], label: null }, P);
        if (S.is('#')) {
          S.next();
          S.expect('(');
          if (!S.is(')')) {
            do {
              if (S.accept('.')) {
                const pn = S.ident('a parameter name');
                S.expect('(');
                inst.params.push({ name: pn.v, ex: expr(), ln: pn.ln, col: pn.col, file: pn.file });
                S.expect(')');
              } else inst.params.push({ name: null, ex: expr() });
            } while (S.accept(','));
          }
          S.expect(')');
        }
        if (S.is('=') || S.is('<=')) throw S.fail('An assignment outside a process needs `assign`: assign ' + t.v + ' = …;  (or put it inside an always or initial block).', t);
        const lab = S.peek();
        if (lab.k !== 'id') throw S.fail('Expected an instance name after `' + t.v + '`, for example ' + t.v + ' uut (…);', lab);
        inst.label = S.next().v;
        S.expect('(', 'Connect the ports in parentheses: ' + t.v + ' ' + inst.label + ' (.a(a), .y(y));');
        if (!S.is(')')) {
          do {
            if (S.accept('.')) {
              if (S.is('*')) throw S.fail('`.*` (connect every port to the signal of the same name) is not supported in this simulator: connect each port, like .clk(clk).', S.peek());
              const pn = S.ident('a port name');
              if (S.accept('(')) {
                const ex = S.is(')') ? null : expr();
                S.expect(')');
                inst.conns.push({ name: pn.v, ex, ln: pn.ln, col: pn.col, file: pn.file });
              } else inst.conns.push({ name: pn.v, ex: { k: 'id', name: pn.v, ln: pn.ln, col: pn.col, file: pn.file }, ln: pn.ln, col: pn.col, file: pn.file });
            } else if (S.is(',') || S.is(')')) inst.conns.push({ name: null, ex: null });
            else {
              const at = S.peek();
              inst.conns.push({ name: null, ex: expr(), ln: at.ln, col: at.col, file: at.file });
            }
          } while (S.accept(','));
        }
        S.expect(')');
        if (S.is(',')) throw S.fail('Several instances in one statement are not supported here: write one instance per statement.', S.peek());
        S.expect(';');
        u.items.push(inst);
        return;
      }
      if (t.k === 'sys') throw S.fail('System tasks like ' + t.v + ' must be inside an initial or always block.', t);
      if (t.k === 'dir') { S.next(); directive(t); return; }
      if (S.is(';')) throw S.fail('This `;` is not needed: there is no `;` after `end`, `endcase` or `endmodule`.', t);
      throw S.fail('Expected a declaration, assign, always, initial or an instance, but found ' + S.show(t) + '.', t);
    }

    while (S.peek().k !== 'eof') {
      const t = S.peek();
      if (t.k === 'dir') { S.next(); directive(t); continue; }
      if (S.isKw('module')) { S.next(); units.push(moduleDecl(t)); continue; }
      if (t.k === 'id' && /^(library|use|entity|architecture)$/i.test(t.v)) throw S.fail('This looks like VHDL. Switch the language to VHDL, or write Verilog here.', t);
      if (t.k === 'kw') unsupported(t);
      throw S.fail('Expected `module` but found ' + S.show(t) + '. Everything in a Verilog file lives inside module … endmodule.', t);
    }
    return { units, timescale: ts };
  }

  H.verilog = { lex, parse, numLit };
})();
