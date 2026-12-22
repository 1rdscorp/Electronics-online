/* EL.hdl.vhdl — lexer and recursive-descent parser for the VHDL teaching subset.
 * Produces design units in the common intermediate form (see hdl-verilog.js and hdl-elab.js).
 * VHDL is case-insensitive: token values (v) are lower case, raw keeps the learner's spelling.
 * Concurrent assignments (simple, when … else, with … select) and concurrent asserts are lowered
 * here into processes with sensitivity 'all', so the elaborator only sees processes and instances.
 */
(function () {
  'use strict';
  const EL = (typeof window !== 'undefined' ? window : globalThis).EL;
  const H = EL.hdl;
  const { HdlError, TokenStream } = H;

  const KW = new Set(('abs access after alias all and architecture array assert attribute begin block body buffer bus case ' +
    'component configuration constant disconnect downto else elsif end entity exit file for function generate generic group ' +
    'guarded if impure in inertial inout is label library linkage literal loop map mod nand new next nor not null of on open ' +
    'or others out package port postponed procedure process pure range record register reject rem report return rol ror select ' +
    'severity signal shared sla sll sra srl subtype then to transport type unaffected units until use variable wait when while ' +
    'with xnor xor').split(' '));
  const OPS = ['**', '=>', ':=', '/=', '<=', '>=', '<>', '??', '+', '-', '*', '/', '&', '(', ')', ',', ';', ':', '<', '>', '=', '|', '.', "'", '[', ']'];
  const TIME_UNITS = { fs: 0.001, ps: 1, ns: 1000, us: 1e6, ms: 1e9, sec: 1e12, min: 6e13, hr: 3.6e15 };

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
      if (c === '-' && src[i + 1] === '-') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') {
        const l0 = ln, c0 = i - lineStart + 1;
        i += 2;
        while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') { ln++; lineStart = i + 1; } i++; }
        if (i >= n) throw new HdlError('This /* comment is never closed with */.', l0, c0, file);
        i += 2;
        continue;
      }
      const start = i;
      // bit-string literal: x"A5", b"0101", o"17", 8x"0F"
      const bs = /^([0-9]*)([bBoOxX])"([0-9a-fA-FxXzZuU_\-]*)"/.exec(src.slice(i, i + 80));
      if (bs && (bs[1] === '' || /[0-9]/.test(c))) {
        tok('bits', bs[3].replace(/_/g, ''), start, bs[0], { base: bs[2].toLowerCase(), size: bs[1] ? Number(bs[1]) : null });
        i += bs[0].length;
        continue;
      }
      if (/[A-Za-z]/.test(c)) {
        let j = i + 1;
        while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++;
        const w = src.slice(i, j);
        const lw = w.toLowerCase();
        tok(KW.has(lw) ? 'kw' : 'id', lw, start, w);
        i = j;
        continue;
      }
      if (/[0-9]/.test(c)) {
        let j = i;
        while (j < n && /[0-9_]/.test(src[j])) j++;
        if (src[j] === '#') {
          // based literal 16#FF#
          const base = Number(src.slice(i, j).replace(/_/g, ''));
          let k = j + 1;
          while (k < n && /[0-9a-fA-F_]/.test(src[k])) k++;
          if (src[k] !== '#' || !(base >= 2 && base <= 16)) throw err('A based number is written like 16#FF#.', start);
          const v = parseInt(src.slice(j + 1, k).replace(/_/g, ''), base);
          tok('num', v, start, src.slice(i, k + 1), { int: true });
          i = k + 1;
          continue;
        }
        let real = false;
        if (src[j] === '.' && /[0-9]/.test(src[j + 1] || '')) {
          real = true;
          j++;
          while (j < n && /[0-9_]/.test(src[j])) j++;
        }
        if (/[eE]/.test(src[j] || '') && /[-+0-9]/.test(src[j + 1] || '')) {
          j += 2;
          while (j < n && /[0-9]/.test(src[j])) j++;
        }
        const text = src.slice(i, j).replace(/_/g, '');
        tok('num', Number(text), start, src.slice(i, j), { int: !real, real });
        i = j;
        continue;
      }
      if (c === '"') {
        let j = i + 1, s = '';
        for (;;) {
          if (j >= n || src[j] === '\n') throw err('This string is not closed with `"` before the end of the line.', start);
          if (src[j] === '"') {
            if (src[j + 1] === '"') { s += '"'; j += 2; continue; }
            break;
          }
          s += src[j++];
        }
        tok('str', s, start, src.slice(i, j + 1));
        i = j + 1;
        continue;
      }
      if (c === "'") {
        const prev = toks[toks.length - 1];
        const attrTick = prev && (prev.k === 'id' || (prev.k === 'op' && prev.v === ')') || (prev.k === 'kw' && prev.v === 'all'));
        if (!attrTick && src[i + 2] === "'") {
          tok('chr', src[i + 1].toUpperCase(), start, src.slice(i, i + 3));
          i += 3;
          continue;
        }
        if (!attrTick) throw err('A character literal is one character in single quotes, like \'1\'.');
      }
      let op = null;
      for (const o of OPS) if (src.startsWith(o, i)) { op = o; break; }
      if (!op) throw err(c === '!' ? 'VHDL uses `not` (and /= for "not equal"), not `!`.' : c === '#' ? 'VHDL writes delays with `after` and `wait for`, not `#`.' : c === '{' || c === '}' ? 'Braces { } are Verilog: VHDL concatenates with `&`.' : c === '_' ? 'A VHDL name starts with a letter, not with `_`.' : H.badChar(c));
      tok('op', op, start, op);
      i += op.length;
    }
    toks.push({ k: 'eof', v: '', ln, col: i - lineStart + 1, file });
    return toks;
  }

  const UNSUPPORTED = {
    generate: '`generate` is not supported in this simulator. Write each instance or statement out.',
    function: 'Functions are not supported in this simulator. Write the expression inline.',
    procedure: 'Procedures are not supported in this simulator. Write the statements inline in the process.',
    package: 'User packages are not supported in this simulator: put constants and types in the architecture.',
    block: '`block` statements are not supported in this simulator.',
    configuration: 'Configurations are not supported in this simulator.',
    file: 'Files are not supported in this simulator: use report to print messages.',
    access: 'Access types are not supported in this simulator.',
    record: 'Record types are not supported in this simulator.',
    alias: 'Aliases are not supported in this simulator.',
    attribute: 'User-defined attributes are not supported in this simulator.',
    shared: 'Shared variables are not supported in this simulator.',
    postponed: '`postponed` processes are not supported in this simulator.',
    guarded: 'Guarded signals are not supported in this simulator.',
    units: 'User-defined physical types are not supported in this simulator.',
    return: '`return` only belongs in functions, which are not supported in this simulator.',
  };

  function parse(src, file) {
    const S = new TokenStream(lex(src, file), 'vhdl');
    const pos = (t) => ({ ln: t.ln, col: t.col, file: t.file });
    const entities = new Map();
    const archs = [];
    let uses = {};
    const libs = new Set(['work', 'std']);

    function unsupported(t) {
      if (t && t.k === 'kw' && UNSUPPORTED[t.v]) throw S.fail(UNSUPPORTED[t.v], t);
    }
    function semi(after) {
      if (S.is(';')) { S.next(); return; }
      const t = S.peek();
      const prev = S.t[S.i - 1];
      if (prev && prev.ln < t.ln) throw new HdlError('Missing `;` at the end of this line' + (after ? ' (after ' + after + ')' : '') + '.', prev.ln, prev.col + String(prev.raw || prev.v).length, prev.file);
      throw S.fail('Expected `;` but found ' + S.show(t) + '.', t);
    }
    function endName(kind) {
      // end [kind] [name] ;
      if (kind && S.isKw(kind)) S.next();
      if (S.peek().k === 'id') S.next();
      semi('end');
    }
    function kwExpect(v, hint) {
      if (S.isKw(v)) return S.next();
      throw S.fail('Expected `' + v + '` but found ' + S.show(S.peek()) + '.' + (hint ? ' ' + hint : ''), S.peek());
    }

    /* ---------------------------------------------------------- names and types */
    function selectedName() {
      const parts = [];
      const t = S.peek();
      parts.push(S.ident('a name').v);
      while (S.is('.')) {
        S.next();
        if (S.isKw('all')) { S.next(); parts.push('all'); break; }
        parts.push(S.ident('a name').v);
      }
      return { parts, t };
    }
    function subtypeInd() {
      const t = S.peek();
      if (t.k !== 'id') {
        unsupported(t);
        if (t.v === 'array') throw S.fail('Array types (memories) are not supported in this simulator.', t);
        throw S.fail('Expected a type such as std_logic or unsigned(3 downto 0) but found ' + S.show(t) + '.', t);
      }
      S.next();
      let name = t.v;
      if (S.is('.')) {
        // ieee.numeric_std.unsigned style
        while (S.accept('.')) name = S.ident('a type name').v;
      }
      const ty = Object.assign({ k: 'tname', name, raw: t.raw, range: null, lo: null, hi: null }, pos(t));
      if (S.is('(')) {
        S.next();
        const l = expr();
        let dir;
        if (S.isKw('downto')) dir = 'downto';
        else if (S.isKw('to')) dir = 'to';
        else throw S.fail('A vector range is written (7 downto 0) or (0 to 7).', S.peek());
        S.next();
        const r = expr();
        S.expect(')');
        ty.range = { l, r, dir };
      } else if (S.isKw('range')) {
        S.next();
        const lo = expr();
        let dir = 'to';
        if (S.isKw('downto')) { S.next(); dir = 'downto'; } else kwExpect('to', 'An integer range is written range 0 to 9.');
        const hi = expr();
        if (dir === 'downto') { ty.lo = hi; ty.hi = lo; } else { ty.lo = lo; ty.hi = hi; }
      }
      return ty;
    }
    function idList() {
      const ids = [S.ident('a name')];
      while (S.accept(',')) ids.push(S.ident('a name'));
      return ids;
    }
    function interfaceList(isPort) {
      // ( a, b : in std_logic := '0'; ... )
      const list = [];
      S.expect('(');
      do {
        if (S.is(')')) break;
        if (S.isKw('signal') || S.isKw('constant')) S.next();
        const ids = idList();
        S.expect(':', isPort ? 'A port is written name : in std_logic' : 'A generic is written NAME : integer := 4');
        let dir = 'in';
        if (isPort) {
          const mt = S.peek();
          if (mt.k === 'kw' && ['in', 'out', 'inout', 'buffer'].includes(mt.v)) { S.next(); dir = mt.v === 'buffer' ? 'out' : mt.v; }
          else if (mt.k === 'kw' && mt.v === 'linkage') throw S.fail('`linkage` ports are not supported.', mt);
        }
        const type = subtypeInd();
        let init = null;
        if (S.accept(':=')) init = expr();
        ids.forEach((id) => list.push(Object.assign({ name: id.v, raw: id.raw, dir, type, init }, pos(id))));
        if (S.is(';') && S.is(')', 1)) throw S.fail('Remove the `;` after the last ' + (isPort ? 'port' : 'generic') + ': a `;` separates two ' + (isPort ? 'ports' : 'generics') + ', and the list closes with `);`.', S.peek());
      } while (S.accept(';'));
      S.expect(')', isPort ? 'Separate ports with `;` and close the list with `);`. The last port has no `;`.' : 'Close the generic list with `);`.');
      semi();
      return list;
    }

    /* ---------------------------------------------------------- expressions */
    const LOGIC = ['and', 'or', 'nand', 'nor', 'xor', 'xnor'];
    const REL = ['=', '/=', '<', '<=', '>', '>='];
    const SHIFT = ['sll', 'srl', 'sla', 'sra', 'rol', 'ror'];
    function isOp(list) {
      const t = S.peek();
      return (t.k === 'op' || t.k === 'kw') && list.includes(t.v);
    }
    function expr() {
      let left = relation();
      if (isOp(LOGIC)) {
        const first = S.peek().v;
        let count = 0;
        while (isOp(LOGIC)) {
          const t = S.next();
          if (count++ && (t.v !== first || t.v === 'nand' || t.v === 'nor')) {
            throw S.fail('VHDL does not let you mix `' + first + '` and `' + t.v + '` without parentheses: write (a ' + first + ' b) ' + t.v + ' c.', t);
          }
          const right = relation();
          left = Object.assign({ k: 'bin', op: t.v, a: left, b: right }, pos(t));
        }
      }
      return left;
    }
    function relation() {
      const left = shiftExpr();
      if (isOp(REL)) {
        const t = S.next();
        const right = shiftExpr();
        return Object.assign({ k: 'bin', op: t.v, a: left, b: right }, pos(t));
      }
      if (S.is('==') || (S.is('=') && S.is('=', 1))) throw S.fail('VHDL tests equality with a single `=`.', S.peek());
      return left;
    }
    function shiftExpr() {
      const left = simpleExpr();
      if (isOp(SHIFT)) {
        const t = S.next();
        const right = simpleExpr();
        return Object.assign({ k: 'bin', op: t.v, a: left, b: right }, pos(t));
      }
      return left;
    }
    function simpleExpr() {
      let left;
      if (S.is('+') || S.is('-')) {
        const t = S.next();
        left = Object.assign({ k: 'un', op: t.v, a: term() }, pos(t));
      } else left = term();
      while (S.is('+') || S.is('-') || S.is('&')) {
        const t = S.next();
        left = Object.assign({ k: 'bin', op: t.v, a: left, b: term() }, pos(t));
      }
      return left;
    }
    function term() {
      let left = factor();
      while (S.is('*') || S.is('/') || S.isKw('mod') || S.isKw('rem')) {
        const t = S.next();
        left = Object.assign({ k: 'bin', op: t.v, a: left, b: factor() }, pos(t));
      }
      return left;
    }
    function factor() {
      const t = S.peek();
      if (S.isKw('not')) { S.next(); return Object.assign({ k: 'un', op: 'not', a: primary() }, pos(t)); }
      if (S.isKw('abs')) { S.next(); return Object.assign({ k: 'un', op: 'abs', a: primary() }, pos(t)); }
      if (isOp(['and', 'or', 'xor', 'nand', 'nor', 'xnor']) ) {
        S.next();
        return Object.assign({ k: 'un', op: 'r' + t.v, a: primary() }, pos(t));
      }
      const p = primary();
      if (S.is('**')) {
        const o = S.next();
        return Object.assign({ k: 'bin', op: '**', a: p, b: primary() }, pos(o));
      }
      return p;
    }
    function assocList() {
      // after '(' : items until ')'; each item: [name =>] expr | expr to/downto expr | others => expr | open
      const items = [];
      do {
        const t = S.peek();
        if (S.isKw('others')) {
          S.next();
          S.expect('=>', 'Write (others => \'0\').');
          items.push(Object.assign({ k: 'others', ex: expr() }, pos(t)));
          continue;
        }
        if (S.isKw('open')) { S.next(); items.push(Object.assign({ k: 'open' }, pos(t))); continue; }
        const e = expr();
        if (S.isKw('downto') || S.isKw('to')) {
          const dir = S.next().v;
          const r = expr();
          if (S.is('=>') || S.is('|')) {
            // aggregate choice with a range: (7 downto 4 => '1', others => '0')
            const chs = [{ range: { l: e, r, dir } }];
            while (S.accept('|')) { const c2 = expr(); if (S.isKw('downto') || S.isKw('to')) { const d2 = S.next().v; chs.push({ range: { l: c2, r: expr(), dir: d2 } }); } else chs.push({ name: c2 }); }
            S.expect('=>', 'An aggregate choice is written (7 downto 4 => \'1\', others => \'0\').');
            const ex = expr();
            chs.forEach((c) => items.push(Object.assign({ k: 'named', name: c.name || null, range: c.range || null, ex }, pos(t))));
            continue;
          }
          items.push(Object.assign({ k: 'range', l: e, r, dir }, pos(t)));
          continue;
        }
        if (S.is('|')) {
          // several choices for one value: (0 | 7 => '1', others => '0')
          const chs = [{ name: e }];
          while (S.accept('|')) { const c2 = expr(); if (S.isKw('downto') || S.isKw('to')) { const d2 = S.next().v; chs.push({ range: { l: c2, r: expr(), dir: d2 } }); } else chs.push({ name: c2 }); }
          S.expect('=>', 'An aggregate choice is written (0 | 7 => \'1\', others => \'0\').');
          const ex = expr();
          chs.forEach((c) => items.push(Object.assign({ k: 'named', name: c.name || null, range: c.range || null, ex }, pos(t))));
          continue;
        }
        if (S.accept('=>')) {
          if (S.isKw('open')) { S.next(); items.push(Object.assign({ k: 'named', name: e, ex: null }, pos(t))); continue; }
          items.push(Object.assign({ k: 'named', name: e, ex: expr() }, pos(t)));
          continue;
        }
        items.push(e);
      } while (S.accept(','));
      S.expect(')', 'Parentheses must be balanced: every ( needs its ).');
      return items;
    }
    function primary() {
      const t = S.peek();
      const P = pos(t);
      if (t.k === 'num') {
        S.next();
        const u = S.peek();
        if (u.k === 'id' && TIME_UNITS[u.v] != null) {
          S.next();
          const ps = t.v * TIME_UNITS[u.v];
          if (ps < 1 && ps > 0) throw S.fail('Times shorter than 1 ps are not supported in this simulator.', u);
          return Object.assign({ k: 'time', ps: Math.round(ps) }, P);
        }
        if (t.real) return Object.assign({ k: 'real', v: t.v }, P);
        return Object.assign({ k: 'int', v: t.v }, P);
      }
      if (t.k === 'chr') { S.next(); return Object.assign({ k: 'chr', c: t.v }, P); }
      if (t.k === 'str') { S.next(); return Object.assign({ k: 'str', s: t.v }, P); }
      if (t.k === 'bits') {
        S.next();
        let bits = '';
        const per = t.base === 'b' ? 1 : t.base === 'o' ? 3 : 4;
        for (const ch of t.v) {
          const lc = ch.toLowerCase();
          if (/[xzu\-]/.test(lc)) bits += lc.toUpperCase().repeat(per);
          else {
            const d = parseInt(lc, 16);
            if (!(d < 2 ** per)) throw S.fail('`' + ch + '` is not a valid digit in ' + t.raw + '.', t);
            bits += d.toString(2).padStart(per, '0');
          }
        }
        if (t.size != null) {
          if (t.size < bits.length) bits = bits.slice(bits.length - t.size);
          else bits = bits.padStart(t.size, '0');
        }
        return Object.assign({ k: 'str', s: bits, bits: true }, P);
      }
      if (S.is('(')) {
        S.next();
        const items = assocList();
        if (items.length === 1 && items[0].k !== 'others' && items[0].k !== 'named' && items[0].k !== 'range') return items[0];
        return Object.assign({ k: 'agg', items }, P);
      }
      if (t.k === 'id') {
        S.next();
        let e = Object.assign({ k: 'id', name: t.v, raw: t.raw }, P);
        for (;;) {
          if (S.is('(')) {
            const pt = S.next();
            const items = assocList();
            if (items.length === 1 && items[0].k === 'range') e = Object.assign({ k: 'slice', base: e, l: items[0].l, r: items[0].r, dir: items[0].dir }, pos(pt));
            else e = Object.assign({ k: 'call', fn: e, args: items }, pos(pt));
            continue;
          }
          if (S.is("'")) {
            const at = S.next();
            const an = S.peek();
            if (an.k !== 'id' && !(an.k === 'kw' && an.v === 'range')) {
              if (S.is('(')) {
                // qualified expression: unsigned'("0101"), std_logic_vector'(x"F0"), integer'(5)
                if (e.k !== 'id') throw S.fail('A qualified expression is written type\'(value), like unsigned\'("0101").', an);
                S.next();
                const items = assocList();
                const ex = items.length === 1 && items[0].k !== 'others' && items[0].k !== 'named' && items[0].k !== 'range' ? items[0] : Object.assign({ k: 'agg', items }, pos(an));
                e = Object.assign({ k: 'qual', tn: e, ex }, pos(at));
                continue;
              }
              throw S.fail('Expected an attribute name after `\'` (like clk\'event).', an);
            }
            S.next();
            let arg = null;
            if (S.is('(') && ['image', 'pos', 'val', 'value', 'succ', 'pred'].includes(an.v)) {
              S.next();
              arg = expr();
              S.expect(')');
            }
            e = Object.assign({ k: 'attr', base: e, attr: an.v, arg }, pos(at));
            continue;
          }
          if (S.is('.')) {
            // selected name: std.env.finish, work.x — keep the last part
            S.next();
            const nx = S.peek();
            if (nx.k !== 'id' && !(nx.k === 'kw' && nx.v === 'all')) throw S.fail('Expected a name after `.`.', nx);
            S.next();
            e = Object.assign({ k: 'id', name: nx.v, raw: nx.raw, prefix: e.name }, pos(nx));
            continue;
          }
          if (S.is('[')) throw S.fail('VHDL indexes with parentheses, not square brackets: ' + (e.raw || e.name || 'a') + '(0), ' + (e.raw || e.name || 'a') + '(7 downto 4).', S.peek());
          break;
        }
        return e;
      }
      if (t.k === 'kw') {
        unsupported(t);
        if (t.v === 'others') throw S.fail('`others` belongs in an aggregate: (others => \'0\').', t);
        throw S.fail('`' + (t.raw || t.v) + '` cannot be used inside an expression here.', t);
      }
      if (t.k === 'op' && (t.v === '[' || t.v === ']')) throw S.fail('VHDL indexes with parentheses, not square brackets: a(3), a(7 downto 4).', t);
      if (t.k === 'op' && t.v === '=') throw S.fail('VHDL compares with a single `=` (and /= for "not equal"), not `==`.', t);
      throw S.fail('Expected a value or a name but found ' + S.show(t) + '.', t);
    }

    /* ---------------------------------------------------------- sequential statements */
    function waveform() {
      const els = [];
      do {
        const t = S.peek();
        const ex = expr();
        let delay = null;
        if (S.isKw('after')) { S.next(); delay = expr(); }
        els.push({ ex, delay, ln: t.ln, col: t.col, file: t.file });
      } while (S.accept(','));
      return els;
    }
    function target() {
      const t = S.peek();
      if (t.k !== 'id') {
        if (S.is('(')) throw S.fail('Aggregate targets ((a, b) <= …) are not supported in this simulator.', t);
        throw S.fail('Expected a statement but found ' + S.show(t) + '.', t);
      }
      S.next();
      let e = Object.assign({ k: 'id', name: t.v, raw: t.raw }, pos(t));
      if (S.is('(')) {
        const pt = S.next();
        const items = assocList();
        if (items.length !== 1) throw S.fail('A target can be a signal, one element a(3) or a slice a(7 downto 4).', pt);
        if (items[0].k === 'range') e = Object.assign({ k: 'slice', base: e, l: items[0].l, r: items[0].r, dir: items[0].dir }, pos(pt));
        else e = Object.assign({ k: 'call', fn: e, args: items }, pos(pt));
      }
      return e;
    }
    function choices() {
      const list = [];
      do {
        const t = S.peek();
        if (S.isKw('others')) { S.next(); list.push(Object.assign({ k: 'others' }, pos(t))); continue; }
        const e = expr();
        if (S.isKw('to') || S.isKw('downto')) {
          const dir = S.next().v;
          const r = expr();
          list.push(Object.assign({ k: 'range', l: e, r, dir }, pos(t)));
        } else list.push(e);
      } while (S.accept('|'));
      return list;
    }
    function seqList(stops) {
      const out = [];
      for (;;) {
        const t = S.peek();
        if (t.k === 'eof') throw S.fail('The file ended inside a statement list: an `end` is missing.', t);
        if (t.k === 'kw' && stops.includes(t.v)) return out;
        out.push(seqStmt());
      }
    }
    function seqStmt() {
      const t = S.peek();
      const P = pos(t);
      // optional label for loops: lbl : for ...
      let label = null;
      if (t.k === 'id' && S.is(':', 1) && !S.is('=', 2)) {
        const nt = S.peek(2);
        if (nt.k === 'kw' && ['for', 'while', 'loop'].includes(nt.v)) { label = t.v; S.next(); S.next(); }
      }
      const k = S.peek();
      if (k.k === 'kw') {
        switch (k.v) {
          case 'if': {
            S.next();
            const cond = expr();
            kwExpect('then', 'An if statement is written if condition then … end if;');
            const then = seqList(['elsif', 'else', 'end']);
            const node = Object.assign({ k: 'if', cond, then, else: null }, P);
            let cur = node;
            while (S.isKw('elsif')) {
              const et = S.next();
              const c2 = expr();
              kwExpect('then');
              const body = seqList(['elsif', 'else', 'end']);
              const nx = Object.assign({ k: 'if', cond: c2, then: body, else: null }, pos(et));
              cur.else = [nx];
              cur = nx;
            }
            if (S.isKw('else')) {
              S.next();
              if (S.isKw('if')) throw S.fail('VHDL writes `elsif`, not `else if`.', S.peek());
              cur.else = seqList(['end']);
            }
            kwExpect('end');
            kwExpect('if', 'Close the if statement with `end if;`.');
            semi();
            return node;
          }
          case 'case': {
            S.next();
            const sel = expr();
            kwExpect('is', 'A case statement is written case sel is when … end case;');
            const arms = [];
            while (S.isKw('when')) {
              const wt = S.next();
              const ch = choices();
              S.expect('=>', 'Each branch is written when value => statements');
              const body = seqList(['when', 'end']);
              arms.push({ choices: ch, body, ln: wt.ln });
            }
            if (!arms.length) throw S.fail('A case statement needs at least one `when` branch.', S.peek());
            kwExpect('end');
            kwExpect('case', 'Close the case statement with `end case;`.');
            semi();
            return Object.assign({ k: 'case', kind: 'vhdl', sel, arms }, P);
          }
          case 'for': {
            S.next();
            const v = S.ident('a loop variable');
            kwExpect('in', 'A for loop is written for i in 0 to 7 loop');
            const t1 = S.peek();
            const e1 = expr();
            let range;
            if (S.isKw('to') || S.isKw('downto')) {
              const dir = S.next().v;
              range = { l: e1, r: expr(), dir };
            } else if (e1.k === 'attr' && (e1.attr === 'range' || e1.attr === 'reverse_range')) range = { attr: e1 };
            else throw S.fail('Expected a range like 0 to 7 or 7 downto 0, or v\'range.', t1);
            kwExpect('loop');
            const body = seqList(['end']);
            kwExpect('end');
            kwExpect('loop', 'Close the loop with `end loop;`.');
            if (S.peek().k === 'id') S.next();
            semi();
            return Object.assign({ k: 'vfor', v: v.v, vraw: v.raw, range, body, label }, P);
          }
          case 'while': {
            S.next();
            const cond = expr();
            kwExpect('loop');
            const body = seqList(['end']);
            kwExpect('end'); kwExpect('loop');
            if (S.peek().k === 'id') S.next();
            semi();
            return Object.assign({ k: 'while', cond, body, label }, P);
          }
          case 'loop': {
            S.next();
            const body = seqList(['end']);
            kwExpect('end'); kwExpect('loop');
            if (S.peek().k === 'id') S.next();
            semi();
            return Object.assign({ k: 'loop', body, label }, P);
          }
          case 'exit': case 'next': {
            S.next();
            let lab = null, cond = null;
            if (S.peek().k === 'id') lab = S.next().v;
            if (S.isKw('when')) { S.next(); cond = expr(); }
            semi();
            return Object.assign({ k: k.v, label: lab, cond }, P);
          }
          case 'wait': {
            S.next();
            const node = Object.assign({ k: 'wait', on: null, until: null, time: null }, P);
            if (S.isKw('on')) {
              S.next();
              node.on = [expr()];
              while (S.accept(',')) node.on.push(expr());
            }
            if (S.isKw('until')) { S.next(); node.until = expr(); }
            if (S.isKw('for')) { S.next(); node.time = expr(); }
            semi('wait');
            return node;
          }
          case 'report': {
            S.next();
            const msg = expr();
            let sev = null;
            if (S.isKw('severity')) { S.next(); sev = expr(); }
            semi();
            return Object.assign({ k: 'report', msg, sev }, P);
          }
          case 'assert': {
            S.next();
            const cond = expr();
            let msg = null, sev = null;
            if (S.isKw('report')) { S.next(); msg = expr(); }
            if (S.isKw('severity')) { S.next(); sev = expr(); }
            semi();
            return Object.assign({ k: 'assert', cond, msg, sev }, P);
          }
          case 'null': S.next(); semi(); return Object.assign({ k: 'null' }, P);
          case 'end': throw S.fail('Unexpected `end` here: check that every if, case, loop and process is closed with its own end.', k);
          case 'elsif': case 'else': throw S.fail('This `' + k.v + '` has no matching `if`.', k);
          case 'when': throw S.fail('`when` here belongs to a case statement.', k);
          case 'variable': throw S.fail('Variables are declared between `process` and `begin`, not among the statements.', k);
          case 'signal': throw S.fail('Signals are declared in the architecture, before its `begin`.', k);
          default:
            unsupported(k);
            throw S.fail('Expected a statement but found `' + (k.raw || k.v) + '`.', k);
        }
      }
      // finish / stop / std.env.finish
      if (k.k === 'id' && (k.v === 'finish' || k.v === 'stop' || (k.v === 'std' && S.is('.', 1)))) {
        const save = S.i;
        const nm = selectedName();
        const last = nm.parts[nm.parts.length - 1];
        if (last === 'finish' || last === 'stop') {
          if (S.is('(')) { S.next(); if (!S.is(')')) expr(); S.expect(')'); }
          semi();
          return Object.assign({ k: 'finish' }, P);
        }
        S.i = save;
      }
      if (k.k === 'id' && ['write', 'writeline', 'read', 'readline', 'deallocate'].includes(k.v) && S.is('(', 1)) {
        throw S.fail('textio (' + k.v + ') is not supported in this simulator: use report "text";', k);
      }
      if (k.k === 'id' && k.v === 'uniform' && S.is('(', 1)) throw S.fail('ieee.math_real (uniform) is not supported in this simulator: make pseudo-random numbers with an LFSR.', k);
      // assignment
      const tgt = target();
      if (S.is('<=')) {
        S.next();
        let transport = false;
        if (S.isKw('transport')) { S.next(); transport = true; }
        else if (S.isKw('inertial')) S.next();
        else if (S.isKw('reject')) throw S.fail('`reject` is not supported in this simulator.', S.peek());
        const wave = waveform();
        if (S.isKw('when')) throw S.fail('Conditional assignments (… when … else …) inside a process need VHDL-2008, which this simulator does not support here: use an if statement.', S.peek());
        semi('the assignment');
        return Object.assign({ k: 'asg', mode: 'sig', tgt, wave, transport }, P);
      }
      if (S.is(':=')) {
        S.next();
        const ex = expr();
        semi('the assignment');
        return Object.assign({ k: 'asg', mode: 'var', tgt, ex }, P);
      }
      if (S.is('=')) throw S.fail('Assign a signal with `<=` and a variable with `:=`. A single `=` only compares.', S.peek());
      if (S.is(';') && tgt.k === 'call') throw S.fail('`' + (tgt.fn.raw || tgt.fn.name) + '(…)` looks like a procedure call. Procedures are not supported in this simulator.', t);
      throw S.fail('Expected `<=` or `:=` after `' + (t.raw || t.v) + '` but found ' + S.show(S.peek()) + '.', S.peek());
    }

    /* ---------------------------------------------------------- declarations */
    function declaration(into, ctx) {
      const t = S.peek();
      if (S.isKw('signal')) {
        if (ctx === 'process') throw S.fail('Signals cannot be declared inside a process: declare them in the architecture (or use a variable).', t);
        S.next();
        const ids = idList();
        S.expect(':', 'A signal is declared name : type;');
        const type = subtypeInd();
        let init = null;
        if (S.accept(':=')) init = expr();
        else if (S.is('<=')) throw S.fail('An initial value is given with `:=` in a declaration.', S.peek());
        semi('the signal declaration');
        ids.forEach((id) => into.push(Object.assign({ k: 'sig', name: id.v, raw: id.raw, type, init }, pos(id))));
        return true;
      }
      if (S.isKw('variable')) {
        if (ctx !== 'process') throw S.fail('Variables belong inside a process (between `process` and `begin`). In the architecture, declare a signal.', t);
        S.next();
        const ids = idList();
        S.expect(':', 'A variable is declared name : type;');
        const type = subtypeInd();
        let init = null;
        if (S.accept(':=')) init = expr();
        semi('the variable declaration');
        ids.forEach((id) => into.push(Object.assign({ k: 'var', name: id.v, raw: id.raw, type, init }, pos(id))));
        return true;
      }
      if (S.isKw('constant')) {
        S.next();
        const ids = idList();
        S.expect(':', 'A constant is declared NAME : type := value;');
        const type = subtypeInd();
        if (!S.accept(':=')) throw S.fail('A constant needs a value: constant N : integer := 4;', S.peek());
        const init = expr();
        semi('the constant declaration');
        ids.forEach((id) => into.push(Object.assign({ k: 'const', name: id.v, raw: id.raw, type, init }, pos(id))));
        return true;
      }
      if (S.isKw('type')) {
        S.next();
        const id = S.ident('a type name');
        kwExpect('is');
        if (S.is('(')) {
          S.next();
          const lits = [];
          do {
            const lt = S.peek();
            if (lt.k === 'chr') throw S.fail('Character literals in enumeration types are not supported in this simulator.', lt);
            lits.push(S.ident('a state name'));
          } while (S.accept(','));
          S.expect(')');
          semi('the type declaration');
          into.push(Object.assign({ k: 'enum', name: id.v, raw: id.raw, lits: lits.map((x) => x.v), raws: lits.map((x) => x.raw) }, pos(id)));
          return true;
        }
        if (S.isKw('range')) {
          S.next();
          const lo = expr();
          kwExpect('to');
          const hi = expr();
          semi();
          into.push(Object.assign({ k: 'subtype', name: id.v, type: { k: 'tname', name: 'integer', lo, hi, range: null, ln: id.ln, col: id.col, file: id.file } }, pos(id)));
          return true;
        }
        if (S.isKw('array')) throw S.fail('Array types (memories, register files) are not supported in this simulator.', S.peek());
        unsupported(S.peek());
        throw S.fail('Only enumeration types like type state_t is (IDLE, RUN); are supported here.', S.peek());
      }
      if (S.isKw('subtype')) {
        S.next();
        const id = S.ident('a subtype name');
        kwExpect('is');
        const type = subtypeInd();
        semi();
        into.push(Object.assign({ k: 'subtype', name: id.v, type }, pos(id)));
        return true;
      }
      if (S.isKw('component')) {
        if (ctx === 'process') throw S.fail('Components are declared in the architecture.', t);
        S.next();
        const id = S.ident('a component name');
        S.accept('is') || (S.isKw('is') && S.next());
        if (S.isKw('generic')) { S.next(); interfaceList(false); }
        if (S.isKw('port')) { S.next(); interfaceList(true); }
        kwExpect('end');
        kwExpect('component', 'Close it with `end component;`.');
        if (S.peek().k === 'id') S.next();
        semi();
        into.push(Object.assign({ k: 'component', name: id.v }, pos(id)));
        return true;
      }
      if (t.k === 'kw' && UNSUPPORTED[t.v]) unsupported(t);
      if (t.k === 'kw' && (t.v === 'impure' || t.v === 'pure')) throw S.fail(UNSUPPORTED.function, t);
      return false;
    }

    /* ---------------------------------------------------------- concurrent statements */
    function mapList() {
      // generic map ( … ) / port map ( … )
      S.expect('(');
      const items = assocList();
      return items.map((it) => {
        if (it.k === 'named') {
          if (!it.name || it.name.k !== 'id') throw new HdlError('Port map formals must be plain names (a => x).', it.ln, it.col, it.file);
          return { name: it.name.name, ex: it.ex, ln: it.ln, col: it.col, file: it.file };
        }
        if (it.k === 'open') return { name: null, ex: null };
        if (it.k === 'others' || it.k === 'range') throw new HdlError('Expected a port association like a => x.', it.ln, it.col, it.file);
        return { name: null, ex: it, ln: it.ln, col: it.col, file: it.file };
      });
    }
    function instance(label, lt, P) {
      // after label : ; at 'entity' or a component name
      let unit, arch = null;
      if (S.isKw('entity')) {
        S.next();
        const nm = selectedName();
        if (nm.parts.length > 1 && nm.parts[0] !== 'work') throw S.fail('Only entities in library work can be instantiated here.', nm.t);
        unit = nm.parts[nm.parts.length - 1];
        if (S.is('(')) { S.next(); arch = S.ident('an architecture name').v; S.expect(')'); }
      } else {
        if (S.isKw('component')) S.next();
        unit = S.ident('a component name').v;
      }
      const inst = Object.assign({ k: 'inst', unit, arch, label, params: [], conns: [] }, P);
      if (S.isKw('generic')) { S.next(); kwExpect('map'); inst.params = mapList(); }
      if (S.isKw('port')) { S.next(); kwExpect('map', 'Connect the ports with port map (a => x, …);'); inst.conns = mapList(); }
      semi('the instance');
      void lt;
      return inst;
    }
    function condWaveforms(tgt, P, label) {
      // after '<=' in a concurrent statement: wave [when cond else wave ...]
      let transport = false;
      if (S.isKw('transport')) { S.next(); transport = true; } else if (S.isKw('inertial')) S.next();
      const first = waveform();
      if (!S.isKw('when')) {
        semi('the assignment');
        return Object.assign({ k: 'proc', kind: 'cproc', sens: 'all', label, decls: [], body: [Object.assign({ k: 'asg', mode: 'sig', tgt, wave: first, transport }, P)] }, P);
      }
      // y <= a when c1 else b when c2 else c;
      const arms = [{ wave: first }];
      while (S.isKw('when')) {
        S.next();
        arms[arms.length - 1].cond = expr();
        if (S.isKw('else')) {
          S.next();
          arms.push({ wave: waveform() });
        } else break;
      }
      semi('the assignment');
      let body = null;
      for (let k = arms.length - 1; k >= 0; k--) {
        const a = arms[k];
        const asg = Object.assign({ k: 'asg', mode: 'sig', tgt, wave: a.wave, transport }, P);
        if (!a.cond) body = [asg];
        else body = [Object.assign({ k: 'if', cond: a.cond, then: [asg], else: body }, P)];
      }
      return Object.assign({ k: 'proc', kind: 'cproc', sens: 'all', label, decls: [], body }, P);
    }
    function concurrent(u) {
      const t = S.peek();
      const P = pos(t);
      let label = null;
      if (t.k === 'id' && S.is(':', 1)) { label = t.v; S.next(); S.next(); }
      const k = S.peek();
      if (S.isKw('process') || (S.isKw('postponed'))) {
        unsupported(k);
        S.next();
        let sens = null;
        if (S.is('(')) {
          S.next();
          if (S.isKw('all')) { S.next(); sens = 'all'; }
          else { sens = [expr()]; while (S.accept(',')) sens.push(expr()); }
          S.expect(')');
        }
        if (S.isKw('is')) S.next();
        const decls = [];
        while (!S.isKw('begin')) {
          if (S.peek().k === 'eof') throw S.fail('A process needs `begin` before its statements.', k);
          if (!declaration(decls, 'process')) throw S.fail('Expected a variable declaration or `begin` but found ' + S.show(S.peek()) + '.', S.peek());
        }
        S.next();
        const body = seqList(['end']);
        kwExpect('end');
        kwExpect('process', 'Close the process with `end process;`.');
        if (S.peek().k === 'id') S.next();
        semi();
        u.items.push(Object.assign({ k: 'proc', kind: 'process', sens, label, decls, body }, P));
        return;
      }
      if (S.isKw('entity') || S.isKw('component') || (k.k === 'id' && label && (S.isKw('port', 1) || S.isKw('generic', 1) || S.is(';', 1)))) {
        if (!label) throw S.fail('An instance needs a label: u1 : entity work.name port map (…);', k);
        u.items.push(instance(label, t, P));
        return;
      }
      if (S.isKw('with')) {
        S.next();
        const sel = expr();
        kwExpect('select', 'A selected assignment is written with sel select y <= a when "00", b when others;');
        const tgt = target();
        S.expect('<=');
        const arms = [];
        do {
          const at = S.peek();
          const wave = waveform();
          kwExpect('when', 'Each choice is written value when choice');
          const ch = choices();
          arms.push({ choices: ch, body: [Object.assign({ k: 'asg', mode: 'sig', tgt, wave }, pos(at))], ln: at.ln });
        } while (S.accept(','));
        semi('the selected assignment');
        u.items.push(Object.assign({ k: 'proc', kind: 'cproc', sens: 'all', label, decls: [], body: [Object.assign({ k: 'case', kind: 'vhdl', sel, arms }, P)] }, P));
        return;
      }
      if (S.isKw('assert')) {
        S.next();
        const cond = expr();
        let msg = null, sev = null;
        if (S.isKw('report')) { S.next(); msg = expr(); }
        if (S.isKw('severity')) { S.next(); sev = expr(); }
        semi();
        u.items.push(Object.assign({ k: 'proc', kind: 'cproc', sens: 'all', label, decls: [], body: [Object.assign({ k: 'assert', cond, msg, sev }, P)] }, P));
        return;
      }
      if (k.k === 'kw') {
        unsupported(k);
        if (k.v === 'for' || k.v === 'if') {
          // for … generate / if … generate
          for (let j = 1; j < 40; j++) {
            const x = S.peek(j);
            if (x.k === 'eof' || x.v === ';' || x.v === 'loop' || x.v === 'then') break;
            if (x.k === 'kw' && x.v === 'generate') throw S.fail(UNSUPPORTED.generate, k);
          }
        }
        if (k.v === 'if' || k.v === 'case' || k.v === 'for' || k.v === 'wait' || k.v === 'while') throw S.fail('`' + k.v + '` statements belong inside a process.', k);
        if (k.v === 'signal' || k.v === 'constant' || k.v === 'type') throw S.fail('Declarations go before the `begin` of the architecture.', k);
        if (k.v === 'variable') throw S.fail('Variables belong inside a process.', k);
        throw S.fail('Expected a process, an assignment or an instance but found `' + (k.raw || k.v) + '`.', k);
      }
      const tgt = target();
      if (S.is(':=')) throw S.fail('Outside a process, assign signals with `<=`. Variables (:=) only exist inside processes.', S.peek());
      S.expect('<=', 'A concurrent assignment is written y <= a and b;');
      u.items.push(condWaveforms(tgt, P, label));
    }

    /* ---------------------------------------------------------- design units */
    while (S.peek().k !== 'eof') {
      const t = S.peek();
      if (S.isKw('library')) {
        S.next();
        idList().forEach((id) => libs.add(id.v));
        semi();
        continue;
      }
      if (S.isKw('use')) {
        S.next();
        do {
          const nm = selectedName();
          const p = nm.parts;
          if (!libs.has(p[0])) throw S.fail('Library `' + p[0] + '` is not declared: add `library ' + p[0] + ';` first.', nm.t);
          const pkg = p[1];
          if (p[0] === 'ieee') {
            if (!['std_logic_1164', 'numeric_std', 'std_logic_unsigned', 'std_logic_arith', 'numeric_bit', 'math_real'].includes(pkg)) throw S.fail('Package ieee.' + pkg + ' is not supported in this simulator.', nm.t);
            if (pkg === 'std_logic_arith') throw S.fail('ieee.std_logic_arith is not supported here: use ieee.numeric_std.', nm.t);
            if (pkg === 'math_real') throw S.fail('ieee.math_real is not supported in this simulator: make pseudo-random numbers with an LFSR.', nm.t);
            uses[pkg] = true;
          } else if (p[0] === 'std') {
            if (pkg === 'textio') throw S.fail('std.textio is not supported in this simulator: use report "text"; to print.', nm.t);
            uses['std.' + pkg] = true;
          } else if (p[0] === 'work') throw S.fail('User packages in library work are not supported in this simulator.', nm.t);
        } while (S.accept(','));
        semi();
        continue;
      }
      if (S.isKw('entity')) {
        S.next();
        const id = S.ident('an entity name');
        kwExpect('is', 'An entity is written entity name is … end entity;');
        const u = Object.assign({ k: 'unit', lang: 'vhdl', name: id.v, raw: id.raw, params: [], ports: [], decls: [], items: [], uses: Object.assign({}, uses), arch: null }, pos(id));
        if (S.isKw('generic')) {
          S.next();
          u.params = interfaceList(false).map((g) => Object.assign({ def: g.init }, g));
        }
        if (S.isKw('port')) {
          S.next();
          u.ports = interfaceList(true);
        }
        if (S.isKw('begin')) throw S.fail('Entity statements are not supported in this simulator.', S.peek());
        kwExpect('end', 'An entity holds only generic and port lists; close it with `end entity;`.');
        endName('entity');
        if (entities.has(id.v)) throw new HdlError('Entity `' + id.raw + '` is declared twice.', id.ln, id.col, id.file);
        entities.set(id.v, u);
        uses = {};
        continue;
      }
      if (S.isKw('architecture')) {
        S.next();
        const id = S.ident('an architecture name');
        kwExpect('of', 'An architecture is written architecture rtl of name is');
        const en = S.ident('an entity name');
        kwExpect('is');
        const a = Object.assign({ entity: en, name: id.v, raw: id.raw, decls: [], items: [], uses: Object.assign({}, uses) }, pos(id));
        while (!S.isKw('begin')) {
          if (S.peek().k === 'eof') throw S.fail('The architecture needs `begin` before its statements.', id);
          if (!declaration(a.decls, 'arch')) {
            const pt = S.peek();
            if (pt.k === 'id' && (S.is('<=', 1) || S.is(':', 1))) throw S.fail('Statements go after the `begin` of the architecture.', pt);
            throw S.fail('Expected a declaration (signal, constant, type, component) or `begin` but found ' + S.show(pt) + '.', pt);
          }
        }
        S.next();
        const holder = { items: a.items };
        while (!S.isKw('end')) {
          if (S.peek().k === 'eof') throw S.fail('The architecture `' + id.raw + '` has no `end`.', id);
          concurrent(holder);
        }
        S.next();
        if (S.isKw('architecture')) S.next();
        if (S.peek().k === 'id') S.next();
        semi();
        archs.push(a);
        uses = {};
        continue;
      }
      if (t.k === 'kw') {
        unsupported(t);
        if (t.v === 'process' || t.v === 'signal' || t.v === 'begin') throw S.fail('`' + t.v + '` belongs inside an architecture.', t);
        if (t.v === 'end') throw S.fail('Unexpected `end`: there may be one `end` too many.', t);
      }
      if (t.k === 'id' && (t.v === 'module' || t.v === 'endmodule')) throw S.fail('This looks like Verilog. Switch the language to Verilog, or write VHDL here.', t);
      throw S.fail('Expected library, use, entity or architecture but found ' + S.show(t) + '.', t);
    }
    // join architectures to their entities: every architecture is kept (an instance can name one, as in
    // entity work.x(rtl)); the last one written is the default, as in VHDL
    archs.forEach((a) => {
      const e = entities.get(a.entity.v);
      if (!e) throw new HdlError('Architecture `' + a.raw + '` is of entity `' + a.entity.raw + '`, which is not declared in this file.', a.entity.ln, a.entity.col, a.entity.file);
      e.archs = e.archs || [];
      if (e.archs.some((x) => x.name === a.name)) throw new HdlError('Entity `' + e.raw + '` already has an architecture called `' + a.raw + '`. Give each architecture of one entity its own name.', a.ln, a.col, a.file);
      e.archs.push({ name: a.name, raw: a.raw, decls: a.decls, items: a.items, ln: a.ln, file: a.file });
      e.decls = a.decls;
      e.items = a.items;
      e.arch = a.name;
      Object.assign(e.uses, a.uses);
    });
    const units = Array.from(entities.values());
    units.forEach((u) => {
      if (!u.arch) throw new HdlError('Entity `' + u.raw + '` has no architecture.', u.ln, u.col, u.file);
    });
    return { units };
  }

  H.vhdl = { lex, parse, TIME_UNITS };
})();
