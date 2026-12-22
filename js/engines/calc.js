/* Electronics Online — calculator keystrokes for the site's own engineering calculator
 * (content/extra/sim-eng-calculator.js).
 *
 * A question, practice generator or lesson block gives its calculation as text (q.calc), and this
 * engine shows how to key it, what the calculator's screen shows, and checks that the calculation
 * gives the question's answer (the smoke test runs EL.calc.verify on every question).
 * Values go in with their metric prefix: 4.7e3 is keyed 4.7 SHIFT k, 100e-9 is 100 SHIFT n. Powers
 * of ten that are not a prefix use the EXP key.
 *
 *   '12/4.7e3'                        one calculation
 *   ['2.2e3+4.7e3', '12/Ans']         steps; Ans is the result of the step before
 *   { steps: [...], angle: 'rad' }    options shared by every step
 * A step may be an object:
 *   { expr, label, angle: 'deg'|'rad', store: 'A', eng: true|false, unit: 'Ω', round: 'up'|'down'|'nearest' }
 *       the question's unit ("= 2.553 mA") belongs to the last calculated step; a middle step may give its own unit.
 *       store: keyed SHIFT STO and a letter key (A to F). eng: false leaves the reading with its unit out.
 *       round: for whole-number answers (bits needed, filter order); shows "round up → 4", Ans keeps the unrounded value.
 *   { eqn: [[a1,b1,c1],[a2,b2,c2]], find: 'y', label }     simultaneous equations: simul( ) from Menu ▸ Functions
 *   { poly: [a,b,c], root: 2, label }                       quadratic, quad( ) (or cubic( ): four coefficients)
 *   { base: 'hex', value: '3F', to: 'bin', label }          number bases: 0x… and 0B… entry, HEX and BIN under the result
 *       (base: 'oct' to decimal is keyed as each digit times its power of 8)
 *   { hex: '7A3+1C9', label }                                hex numbers added or subtracted; the answer is read in HEX
 *   { run: 'sd(9.8, 10.1, 10.3)', label, unit, under: true }  anything the calculator itself accepts, written as it appears in
 *       its entry line (10k∥15k, 4.7k→A, divider(12, 10k, 4.7k), tau(r, c) = r × c). The calculator's own engine works it out,
 *       so variables, programs and Ans carry on from step to step. under: also show the small line under the result.
 *   { keys: '[SHIFT][STO] [A] [=] {Menu}', shows: '4.7 k', label, note }
 *       keys written out: [KEY] is a key ([SHIFT][π] = SHIFT then π), {text} something to press on the
 *       screen or in the Menu, anything else is typed digits. shows is what the screen then shows.
 *
 * Expression syntax: numbers (4.7e3, 100e-9), + - * / ^ ( ), pi, e, i (keyed j), Ans, the variables A–F X Y M,
 * and sqrt cbrt root(n,x) ln log exp (e^x) pow10 (10^x) sin cos tan asin acos atan inv (x⁻¹) sq cube
 * fact, par(a,b,…) (parallel parts, keyed with ∥), polar(r,θ) (r∠θ), abs(z) and arg(z).
 * EL.calc.expr`${V}/${R}` builds calculation text from numbers; EL.calc.n(x) formats one number.
 *
 * Keys are written with the label printed on the calculator: a SHIFT function is SHIFT followed by
 * the copper legend above its key (SHIFT k is the 4 key), so the learner finds it on the keypad.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  const { h, esc } = U;
  const C = (EL.calc = {});

  C.MODEL = { id: 'ec', name: 'Engineering calculator' };
  EL.icons.calc = '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 5.5h8v4H8z"/><path d="M8.5 13.5h.01M12 13.5h.01M15.5 13.5h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01"/>';
  /* ------------------------------------------------------------ numbers for keying */
  /** One number as calculation text: plain when short, else mantissa e exponent (a multiple of 3). */
  C.n = function (x, sig = 6) {
    if (typeof x !== 'number' || !isFinite(x)) return String(x);
    if (x < 0) return '(-' + C.n(-x, sig) + ')';
    if (x === 0) return '0';
    // whole numbers stay plain, except round thousands (4700 -> 4.7e3, 100000 -> 100e3), keyed as a prefix would be
    if (Number.isInteger(x) && x < 1e6 && (x < 1000 || x % 100 !== 0)) return String(x);
    if (x >= 0.1 && x < 1e6 && !(Number.isInteger(x) && x >= 1000)) return String(Number(x.toPrecision(sig)));
    let e = Math.floor(Math.floor(Math.log10(x)) / 3) * 3;
    let m = Number((x / Math.pow(10, e)).toPrecision(sig));
    if (m >= 1000) { m = Number((m / 1000).toPrecision(sig)); e += 3; }
    if (m < 1) { m = Number((m * 1000).toPrecision(sig)); e -= 3; }
    return m + 'e' + e;
  };
  /** Tagged template: EL.calc.expr`${V}/${R}` -> '12/4700' (numbers through EL.calc.n). */
  C.expr = function (strings, ...vals) {
    let s = '';
    strings.forEach((part, k) => {
      s += part;
      if (k < vals.length) {
        const v = vals[k];
        // ${x}e-6: an exponent follows, so the number itself stays plain (1100e-6, not 1.1e3e-6)
        if (typeof v === 'number' && /^e[+-]?\d/i.test(strings[k + 1] || '')) s += v < 0 ? '(-' + Math.abs(v) + ')' : String(Number(v.toPrecision(10)));
        else s += typeof v === 'number' ? C.n(v) : String(v);
      }
    });
    return s;
  };

  /* ------------------------------------------------------------------- parser */
  const FN = {
    sqrt: 1, cbrt: 1, root: 2, ln: 1, log: 1, exp: 1, pow10: 1, sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1,
    inv: 1, sq: 1, cube: 1, fact: 1, par: -1, polar: 2, abs: 1, arg: 1,
  };
  const VARS = ['A', 'B', 'C', 'D', 'E', 'F', 'X', 'Y', 'M', 'Ans'];
  function perr(msg) { const e = new Error('calc: ' + msg); e.calc = true; return e; }

  C.parse = function (src) {
    const s = String(src).replace(/×/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/π/g, 'pi');
    let i = 0;
    const ws = () => { while (i < s.length && /\s/.test(s[i])) i++; };
    function primary() {
      ws();
      const c = s[i];
      if (c === '(') {
        i++;
        const a = add();
        ws();
        if (s[i] !== ')') throw perr('missing ) in "' + src + '"');
        i++;
        // (150-70)i: the bracket times i, keyed without × as on the calculators
        if (s[i] === 'i' && !/[A-Za-z0-9_]/.test(s[i + 1] || '')) { i++; return { t: 'bin', op: '*', a, b: { t: 'const', n: 'i' }, implicit: true }; }
        return a;
      }
      const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
      if (m) {
        i += m[0].length;
        const lit = { t: 'num', v: Number(m[0]), s: m[0] };
        // 4i: a number times i, keyed without × as on the calculators
        if (s[i] === 'i' && !/[A-Za-z0-9_]/.test(s[i + 1] || '')) { i++; return { t: 'bin', op: '*', a: lit, b: { t: 'const', n: 'i' }, implicit: true }; }
        return lit;
      }
      const w = /^[A-Za-z_][A-Za-z_0-9]*/.exec(s.slice(i));
      if (w) {
        i += w[0].length;
        const id = w[0];
        ws();
        if (s[i] === '(' && FN[id]) {
          i++;
          const args = [];
          ws();
          if (s[i] !== ')') {
            for (;;) {
              args.push(add());
              ws();
              if (s[i] === ',') { i++; continue; }
              break;
            }
          }
          if (s[i] !== ')') throw perr('missing ) after ' + id + ' in "' + src + '"');
          i++;
          if (FN[id] > 0 && args.length !== FN[id]) throw perr(id + ' takes ' + FN[id] + ' value(s)');
          if (FN[id] < 0 && args.length < 2) throw perr(id + ' needs at least two values');
          return { t: 'fn', f: id, args };
        }
        if (id === 'pi' || id === 'e' || id === 'i') return { t: 'const', n: id };
        if (VARS.includes(id)) return { t: 'var', n: id };
        throw perr('unknown name "' + id + '" in "' + src + '"');
      }
      throw perr('unexpected ' + (c ? '"' + c + '"' : 'end') + ' in "' + src + '"');
    }
    function power() {
      const b = primary();
      ws();
      if (s[i] === '^') { i++; return { t: 'bin', op: '^', a: b, b: unary() }; }
      return b;
    }
    function unary() {
      ws();
      if (s[i] === '-') { i++; return { t: 'neg', a: unary() }; }
      if (s[i] === '+') { i++; return unary(); }
      return power();
    }
    function mul() {
      let a = unary();
      for (;;) {
        ws();
        const c = s[i];
        if (c === '*' || c === '/') { i++; a = { t: 'bin', op: c, a, b: unary() }; } else return a;
      }
    }
    function add() {
      let a = mul();
      for (;;) {
        ws();
        const c = s[i];
        if (c === '+' || c === '-') { i++; a = { t: 'bin', op: c, a, b: mul() }; } else return a;
      }
    }
    const ast = add();
    ws();
    if (i < s.length) throw perr('unexpected "' + s[i] + '" in "' + src + '"');
    return norm(ast);
  };
  /** x^2 -> x² key, x^3 -> x³, x^-1 -> x⁻¹. */
  function norm(n) {
    if (!n || typeof n !== 'object') return n;
    if (n.t === 'bin') {
      const a = norm(n.a), b = norm(n.b);
      if (n.op === '^') {
        if (b.t === 'num' && b.v === 2) return { t: 'fn', f: 'sq', args: [a] };
        if (b.t === 'num' && b.v === 3) return { t: 'fn', f: 'cube', args: [a] };
        if (b.t === 'neg' && b.a.t === 'num' && b.a.v === 1) return { t: 'fn', f: 'inv', args: [a] };
      }
      return { t: 'bin', op: n.op, a, b, implicit: n.implicit };
    }
    if (n.t === 'neg') return { t: 'neg', a: norm(n.a) };
    if (n.t === 'fn') return { t: 'fn', f: n.f, args: n.args.map(norm) };
    return n;
  }
  function has(n, test) {
    if (!n || typeof n !== 'object') return false;
    if (test(n)) return true;
    return (n.a && has(n.a, test)) || (n.b && has(n.b, test)) || (n.args || []).some((x) => has(x, test));
  }

  /* --------------------------------------------------------------- arithmetic */
  const cx = (re, im = 0) => ({ re, im });
  const isReal = (z) => Math.abs(z.im) <= 1e-12 * Math.max(1, Math.abs(z.re));
  function real(z, what) {
    if (!isReal(z)) throw perr((what || 'this function') + ' needs a real number');
    return z.re;
  }
  const cadd = (a, b) => cx(a.re + b.re, a.im + b.im);
  const csub = (a, b) => cx(a.re - b.re, a.im - b.im);
  const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  function cdiv(a, b) {
    const d = b.re * b.re + b.im * b.im;
    if (d === 0) throw perr('division by zero');
    return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
  }
  function cpow(a, b) {
    if (isReal(a) && isReal(b)) {
      const x = a.re, y = b.re;
      if (x < 0 && !Number.isInteger(y)) {
        const inv = 1 / y;
        if (Number.isInteger(Math.round(inv)) && Math.abs(inv - Math.round(inv)) < 1e-9 && Math.round(inv) % 2) return cx(-Math.pow(-x, y));
        throw perr('power of a negative number');
      }
      return cx(Math.pow(x, y));
    }
    if (isReal(b) && Number.isInteger(b.re) && Math.abs(b.re) <= 64) {
      let r = cx(1);
      for (let k = 0; k < Math.abs(b.re); k++) r = cmul(r, a);
      return b.re < 0 ? cdiv(cx(1), r) : r;
    }
    throw perr('complex powers are not supported');
  }
  const toRad = (x, ang) => (ang === 'rad' ? x : (x * Math.PI) / 180);
  const fromRad = (x, ang) => (ang === 'rad' ? x : (x * 180) / Math.PI);
  function fact(n) {
    if (!Number.isInteger(n) || n < 0 || n > 69) throw perr('x! needs a whole number from 0 to 69');
    let r = 1;
    for (let k = 2; k <= n; k++) r *= k;
    return r;
  }

  /** Value of a parsed calculation: {re, im}. env: {angle, Ans, vars}. */
  C.evaluate = function (n, env = {}) {
    const ang = env.angle || 'deg';
    const ev = (x) => C.evaluate(x, env);
    switch (n.t) {
      case 'num': return cx(n.v);
      case 'const': return n.n === 'pi' ? cx(Math.PI) : n.n === 'e' ? cx(Math.E) : cx(0, 1);
      case 'var': {
        const v = n.n === 'Ans' ? env.Ans : (env.vars || {})[n.n];
        if (v == null) throw perr(n.n + ' has no value yet');
        return typeof v === 'number' ? cx(v) : v;
      }
      case 'neg': { const a = ev(n.a); return cx(-a.re, -a.im); }
      case 'bin': {
        const a = ev(n.a), b = ev(n.b);
        if (n.op === '+') return cadd(a, b);
        if (n.op === '-') return csub(a, b);
        if (n.op === '*') return cmul(a, b);
        if (n.op === '/') return cdiv(a, b);
        return cpow(a, b);
      }
      case 'fn': {
        const A = n.args.map(ev);
        const r = (k = 0) => real(A[k], n.f);
        switch (n.f) {
          case 'sqrt': { const x = r(); if (x < 0) throw perr('√ of a negative number'); return cx(Math.sqrt(x)); }
          case 'cbrt': return cx(Math.cbrt(r()));
          case 'root': { const k = r(0), x = r(1); return cpow(cx(x), cx(1 / k)); }
          case 'ln': { const x = r(); if (x <= 0) throw perr('ln of zero or a negative number'); return cx(Math.log(x)); }
          case 'log': { const x = r(); if (x <= 0) throw perr('log of zero or a negative number'); return cx(Math.log10(x)); }
          case 'exp': return cx(Math.exp(r()));
          case 'pow10': return cx(Math.pow(10, r()));
          case 'sin': return cx(Math.sin(toRad(r(), ang)));
          case 'cos': return cx(Math.cos(toRad(r(), ang)));
          case 'tan': return cx(Math.tan(toRad(r(), ang)));
          case 'asin': return cx(fromRad(Math.asin(r()), ang));
          case 'acos': return cx(fromRad(Math.acos(r()), ang));
          case 'atan': return cx(fromRad(Math.atan(r()), ang));
          case 'inv': return cdiv(cx(1), A[0]);
          case 'sq': return cmul(A[0], A[0]);
          case 'cube': return cmul(cmul(A[0], A[0]), A[0]);
          case 'fact': return cx(fact(r()));
          case 'par': return cdiv(cx(1), A.reduce((s, z) => cadd(s, cdiv(cx(1), z)), cx(0)));
          case 'polar': { const m = r(0), t = toRad(r(1), ang); return cx(m * Math.cos(t), m * Math.sin(t)); }
          case 'abs': return cx(Math.hypot(A[0].re, A[0].im));
          case 'arg': return cx(fromRad(Math.atan2(A[0].im, A[0].re), ang));
        }
      }
    }
    throw perr('cannot evaluate');
  };

  /* --------------------------------------------------------------- the display */
  /** {m, e}: a value as mantissa and exponent, plain (e = null: no exponent) or in engineering form (how = 'eng'). */
  C.digits = function (v, how = 'norm') {
    if (!isFinite(v)) return { m: 'Too large', e: null, err: true };
    if (v === 0) return { m: '0', e: how === 'eng' ? 0 : null };
    const a = Math.abs(v);
    const strip = (x) => {
      let s = String(Number(x.toPrecision(10)));
      if (/e/.test(s)) s = Number(x).toFixed(9).replace(/0+$/, '').replace(/\.$/, '');
      return s;
    };
    if (how === 'eng') {
      let e = Math.floor(Math.floor(Math.log10(a)) / 3) * 3;
      let m = Number((v / Math.pow(10, e)).toPrecision(10));
      if (Math.abs(m) >= 1000) { e += 3; m = Number((m / 1000).toPrecision(10)); }
      return { m: strip(m), e };
    }
    if (a >= 1e10 || a < 1e-2) {
      let e = Math.floor(Math.log10(a));
      let m = Number((v / Math.pow(10, e)).toPrecision(10));
      if (Math.abs(m) >= 10) { e += 1; m = Number((m / 10).toPrecision(10)); }
      return { m: strip(m), e };
    }
    // a plain decimal: ten digits in all, counting the integer part (0.040909091, 1591.549431)
    const intLen = Math.max(1, String(Math.floor(a)).length);
    const s = Math.abs(Number(v.toFixed(Math.max(0, 10 - intLen)))).toFixed(Math.max(0, 10 - intLen)).replace(/\.?0+$/, '');
    return { m: (v < 0 ? '-' : '') + (s || '0'), e: null };
  };
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const sup = (s) => String(s).replace(/[-0-9]/g, (c) => SUP[c]);
  const minus = (s) => String(s).replace(/-/g, '−');
  /** Units that take SI prefixes (V, mA, kΩ…): only these get an ENG step and a prefixed reading (not %, dB, °, bits). */
  function prefixable(unit) {
    if (!unit) return false;
    const sc = U.unitScale(unit);
    return /^(A|V|Ω|ohm|ohms|W|Wh|VA|var|F|H|Hz|s|J|C|S|T|Wb|m|g|bps|lm)$/.test(sc ? sc.base : String(unit).trim());
  }
  /* The screen texts come from the calculator's own number formatting, so they match it digit for digit. */
  const zc = (z) => ({ r: z.re, i: z.im });
  const SCREEN = (ang) => ({ fmt: 'si', digits: 9, polar: false, angle: ang || 'deg' });
  function lcdNum(v) {
    return EL.engcalc ? EL.engcalc.fmtReal(v, SCREEN()) : minus(String(Number(Number(v).toPrecision(9))));
  }
  function lcdValue(z, ang) {
    return EL.engcalc ? EL.engcalc.format(zc(z), SCREEN(ang)) : lcdNum(z.re);
  }
  /** The small line under the result: the other way of writing a complex value, HEX and BIN, or a solver's roots. */
  function lcdBelow(z, ang, roots) {
    return EL.engcalc ? EL.engcalc.below(zc(z), SCREEN(ang), roots ? roots.map((r) => [r[0], zc(r[1])]) : null) : '';
  }

  /* ------------------------------------------------------------------ keys */
  /* How tightly each kind of expression holds together on the calculator, loosest first. ∥ and ∠ sit
   * between × ÷ and the unary minus; a function closes with its own bracket, so it counts as one item. */
  const P = { add: 1, mul: 2, par: 2.6, polar: 2.8, neg: 3, pow: 4, post: 5, atom: 6 };
  function prec(n) {
    if (n.t === 'neg') return P.neg;
    if (n.t === 'bin') return n.op === '^' ? P.pow : n.op === '*' || n.op === '/' ? P.mul : P.add;
    if (n.t === 'fn') {
      if (n.f === 'par') return P.par;
      if (n.f === 'polar') return P.polar;
      if (n.f === 'root') return P.pow;
      if (n.f === 'sq' || n.f === 'cube' || n.f === 'inv' || n.f === 'fact') return P.post;
    }
    return P.atom;
  }
  const TRIG = { sin: 'sin', cos: 'cos', tan: 'tan', asin: 'sin⁻¹', acos: 'cos⁻¹', atan: 'tan⁻¹' };
  /* the prefix printed above each digit key */
  const SIKEY = { 3: 'k', 6: 'M', 9: 'G', 12: 'T', '-3': 'm', '-6': 'µ', '-9': 'n', '-12': 'p', '-15': 'f' };
  const varKey = (name) => (/^[A-F]$/.test(name) ? { k: name, ty: name } : name === 'X' ? { k: 'x', ty: 'x' } : name === 'Y' ? { k: 'y', ty: 'y', sh: 'SHIFT' } : { num: name, ty: name });

  /** Keys for an expression: [{k, sh, ty, num, chip}] (ty: what appears in the entry line). */
  C.keys = function (ast) {
    const out = [];
    const K = (k, ty, sh) => out.push({ k, ty: ty == null ? k : ty, sh: sh || null });
    const NUM = (s) => out.push({ num: s, ty: s });
    const wrap = (n) => { K('('); emit(n); K(')'); };
    const operand = (n, min) => (prec(n) < min ? wrap(n) : emit(n));
    const call = (key, ty, sh, a) => { K(key, ty, sh); emit(a); K(')'); };
    function literal(s) {
      const m = /^(\d*\.?\d*)(?:e([+-]?\d+))?$/i.exec(s);
      let mant = m ? m[1] : s;
      if (mant[0] === '.') mant = '0' + mant;
      if (/\.$/.test(mant)) mant = mant.slice(0, -1);
      NUM(mant);
      if (!m || m[2] == null) return;
      const e = Number(m[2]);
      if (e === 0) return;
      if (SIKEY[e]) return K(SIKEY[e], SIKEY[e], 'SHIFT'); // 4.7 SHIFT k
      K('EXP', 'E');
      if (e < 0) K('−');
      NUM(String(Math.abs(e)));
    }
    function emit(n) {
      switch (n.t) {
        case 'num': return literal(n.s);
        case 'const':
          if (n.n === 'pi') return K('π');
          if (n.n === 'e') return K('e', 'e', 'SHIFT');
          return K('j');
        case 'var': return n.n === 'Ans' ? K('Ans') : out.push(varKey(n.n));
        case 'neg':
          K('−');
          if (n.a.t === 'bin' && (n.a.op === '+' || n.a.op === '-')) return wrap(n.a);
          return operand(n.a, n.a.t === 'bin' && (n.a.op === '*' || n.a.op === '/') ? P.mul : P.neg); // −(a×b) = (−a)×b
        case 'bin': {
          if (n.op === '^') {
            operand(n.a, P.post);
            K('xʸ', '^');
            return prec(n.b) >= P.neg ? emit(n.b) : wrap(n.b);
          }
          const sym = { '+': '+', '-': '−', '*': '×', '/': '÷' }[n.op];
          if (n.op === '+' || n.op === '-') {
            emit(n.a);
            K(sym);
            return n.b.t === 'neg' ? wrap(n.b) : operand(n.b, n.op === '-' ? P.add + 0.5 : P.add);
          }
          operand(n.a, P.mul);
          if (n.op === '*' && n.b.t === 'const' && n.b.n === 'i' && prec(n.a) >= P.post) return K('j'); // 4j, no × needed
          K(sym);
          return operand(n.b, n.op === '/' ? P.mul + 0.25 : P.mul);
        }
        case 'fn': return fn(n);
      }
      throw perr('cannot key this');
    }
    function fn(n) {
      const a = n.args[0];
      switch (n.f) {
        case 'sq': operand(a, P.post); return K('x²', '²');
        case 'cube': operand(a, P.post); return K('x³', '³', 'SHIFT');
        case 'inv': operand(a, P.post); return K('x⁻¹', '⁻¹');
        case 'fact': operand(a, P.post); return K('n!', '!', 'SHIFT');
        case 'par': return n.args.forEach((x, k) => { if (k) K('∥'); operand(x, P.polar); });
        case 'polar': operand(a, P.neg); K('∠', '∠', 'SHIFT'); return operand(n.args[1], P.neg);
        case 'sqrt': return call('√', '√(', null, a);
        case 'cbrt': return call('∛', 'cbrt(', 'SHIFT', a);
        case 'root': // the nth root is the power 1/n
          operand(n.args[1], P.post);
          K('xʸ', '^'); K('('); NUM('1'); K('÷');
          operand(a, P.mul + 0.25);
          return K(')');
        case 'exp': return call('eˣ', 'e^(', 'SHIFT', a);
        case 'pow10': return call('10ˣ', '10^(', 'SHIFT', a);
        case 'ln': case 'log': return call(n.f, n.f + '(', null, a);
        case 'sin': case 'cos': case 'tan': case 'asin': case 'acos': case 'atan':
          return call(TRIG[n.f], n.f + '(', n.f[0] === 'a' ? 'SHIFT' : null, a);
        case 'abs': return call('|x|', 'abs(', null, a);
        case 'arg': return call('arg', 'arg(', 'SHIFT', a);
      }
      throw perr('cannot key ' + n.f);
    }
    emit(ast);
    return out;
  };
  /** Written-out keys: '[SHIFT][π] 3 [=] {Complex}' -> tokens. */
  C.parseKeys = function (str, silent) {
    const out = [];
    const re = /\[([^\]]+)\]|\{([^}]+)\}|(\S+)/g;
    let m, sh = null;
    while ((m = re.exec(String(str || '')))) {
      if (m[1] != null) {
        const k = m[1];
        if (k === 'SHIFT' || k === 'ALPHA') { sh = k; continue; }
        out.push({ k, ty: '', sh });
        sh = null;
      } else if (m[2] != null) out.push({ chip: m[2], ty: '' });
      else out.push({ num: m[3], ty: silent ? '' : m[3] });
    }
    if (sh) out.push({ k: sh, ty: '', solo: true });
    return out;
  };

  /* -------------------------------------------------------------------- plans */
  const BASES = { bin: 2, dec: 10, hex: 16 };
  function normSpec(spec) {
    if (spec == null) return null;
    if (typeof spec === 'string') return { steps: [{ expr: spec }] };
    if (Array.isArray(spec)) return { steps: spec.map((s) => (typeof s === 'string' ? { expr: s } : s)) };
    if (spec.steps) return Object.assign({}, spec, { steps: spec.steps.map((s) => (typeof s === 'string' ? { expr: s } : s)) });
    return { steps: [spec] };
  }
  function solveLinear(rows) {
    const n = rows.length;
    const A = rows.map((r) => r.map(Number));
    if (A.some((r) => r.length !== n + 1 || r.some((x) => !isFinite(x)))) throw perr('eqn rows need ' + (n + 1) + ' numbers each');
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      if (Math.abs(A[p][c]) < 1e-14) throw perr('these equations have no single solution');
      [A[c], A[p]] = [A[p], A[c]];
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = A[r][c] / A[c][c];
        for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k];
      }
    }
    return A.map((r, k) => r[n] / r[k]);
  }
  function solvePoly(co) {
    const [a, b, c, d] = co.map(Number);
    if (co.length === 3) {
      const D = b * b - 4 * a * c;
      if (D >= 0) return [cx((-b + Math.sqrt(D)) / (2 * a)), cx((-b - Math.sqrt(D)) / (2 * a))];
      return [cx(-b / (2 * a), Math.sqrt(-D) / (2 * a)), cx(-b / (2 * a), -Math.sqrt(-D) / (2 * a))];
    }
    if (co.length === 4) {
      // real roots by Newton from the cubic's critical points; enough for teaching examples
      const f = (x) => ((a * x + b) * x + c) * x + d, df = (x) => (3 * a * x + 2 * b) * x + c;
      let x = 0;
      for (const s of [0, 1, -1, 10, -10]) {
        x = s;
        for (let k = 0; k < 200; k++) { const g = df(x); if (!g) break; x -= f(x) / g; }
        if (Math.abs(f(x)) < 1e-9) break;
      }
      const B = b + a * x, Cc = c + B * x; // deflate to a x² + B x + Cc
      return [cx(x)].concat(solvePoly([a, B, Cc]));
    }
    throw perr('poly needs 3 or 4 coefficients');
  }
  /** Keys for one plain number (a coefficient): −, digits and a prefix or EXP. */
  function numKeys(v) {
    const out = v < 0 ? [{ k: '−', ty: '−' }] : [];
    const a = Math.abs(v);
    return out.concat(C.keys(C.parse(Number.isInteger(a) && a < 1e10 ? String(a) : C.n(a, 10))));
  }
  const typedOf = (keys) => keys.map((t) => t.ty || '').join('');
  /* `run` steps: the entry line read back as keys. A function with a key of its own shows that key; the
   * rest come from the Menu (Functions or Programs); a name with no key is typed. */
  const RUNFN = { sin: ['sin'], cos: ['cos'], tan: ['tan'], asin: ['sin⁻¹', 'SHIFT'], acos: ['cos⁻¹', 'SHIFT'], atan: ['tan⁻¹', 'SHIFT'], ln: ['ln'], log: ['log'], abs: ['|x|'], arg: ['arg', 'SHIFT'], mod: ['mod', 'SHIFT'], db: ['dB'], undb: ['undB', 'SHIFT'], cbrt: ['∛', 'SHIFT'], sqrt: ['√'] };
  const RUNSYM = { '+': ['+'], '−': ['−'], '-': ['−'], '×': ['×'], '*': ['×'], '÷': ['÷'], '/': ['÷'], '(': ['('], ')': [')'], ',': [','], '^': ['xʸ', '', '^'], '²': ['x²'], '³': ['x³', 'SHIFT'], '!': ['n!', 'SHIFT'], '%': ['%'], '∥': ['∥'], '∠': ['∠', 'SHIFT'], '→': ['STO', 'SHIFT'], 'π': ['π'] };
  const RUNTY = { '*': '×', '/': '÷', '-': '−' };
  function runKeys(src, programs) {
    const out = [], s = String(src);
    const K = (k, ty, sh) => out.push({ k, ty, sh: sh || null });
    const N = (t) => out.push({ num: t, ty: t });
    let i = 0, m;
    while (i < s.length) {
      const rest = s.slice(i);
      if (/^\s/.test(rest)) { i++; continue; }
      if ((m = /^0x([0-9A-Fa-f]+)/.exec(rest))) { N('0'); K('x', 'x'); digitKeys(m[1], out); i += m[0].length; continue; }
      if ((m = /^0B([01]+)/.exec(rest))) { N('0'); K('B', 'B'); N(m[1]); i += m[0].length; continue; }
      if ((m = /^(\d+\.?\d*|\.\d+)(?:E([+−-]?)(\d+))?([fpnuµmkMGT](?=j(?![A-Za-z0-9_])|(?![A-Za-z0-9_])))?/.exec(rest))) {
        N(m[1]);
        if (m[3]) { K('EXP', 'E'); if (m[2] === '−' || m[2] === '-') K('−', '−'); N(m[3]); }
        if (m[4]) { const pf = m[4] === 'u' ? 'µ' : m[4]; K(pf, pf, 'SHIFT'); }
        i += m[0].length;
        continue;
      }
      if (rest.slice(0, 2) === '⁻¹') { K('x⁻¹', '⁻¹'); i += 2; continue; }
      if (rest.slice(0, 2) === '√(') { K('√', '√('); i += 2; continue; }
      if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) {
        const id = m[0];
        i += id.length;
        if (s[i] === '(') {
          i++;
          if (RUNFN[id]) K(RUNFN[id][0], (id === 'sqrt' ? '√' : id) + '(', RUNFN[id][1]);
          else out.push({ chip: 'Menu ▸ ' + (programs.indexOf(id) >= 0 ? 'Programs' : 'Functions') + ' ▸ ' + id + '(', ty: id + '(' });
        } else if (id === 'Ans') K('Ans', 'Ans');
        else if (id === 'pi') K('π', 'π');
        else if (id === 'e') K('e', 'e', 'SHIFT');
        else if (id === 'j' || id === 'x' || /^[A-F]$/.test(id)) K(id, id);
        else if (id === 'y') K('y', 'y', 'SHIFT');
        else N(id);
        continue;
      }
      const ch = s[i];
      if (RUNSYM[ch]) { K(RUNSYM[ch][0], RUNSYM[ch][2] || RUNTY[ch] || ch, RUNSYM[ch][1]); i++; continue; }
      if (ch === '=') { N('='); i++; continue; }
      throw perr('cannot key "' + ch + '" in "' + src + '"');
    }
    return out;
  }
  /** Keys for the digits of a number in any base: runs of 0–9 are typed, A to F are the letter keys. */
  function digitKeys(raw, k) {
    let run = null;
    raw.split('').forEach((ch) => {
      if (/[a-f]/i.test(ch)) { k.push({ k: ch.toUpperCase(), ty: ch.toUpperCase() }); run = null; }
      else if (run) run.num = run.ty += ch;
      else k.push((run = { num: ch, ty: ch }));
    });
  }
  const group4 = (s) => s.replace(/\B(?=(.{4})+$)/g, ' ');

  /**
   * Work out a calculation: the steps with their keys, what the screen shows, and the values.
   * opts: {unit} — a unit lets the plan add the reading with its prefix ("= 2.553 mA").
   */
  C.plan = function (spec, opts = {}) {
    const S = normSpec(spec);
    if (!S || !S.steps.length) throw perr('no calculation');
    const env = { angle: S.angle || 'deg', Ans: null, vars: {} };
    const plan = { steps: [], angle: null, value: null };
    // the question's unit belongs to the last calculated step; a step may give its own `unit`
    let lastExpr = -1;
    S.steps.forEach((st, i) => { if (!st.keys && !st.eqn && !st.poly && !st.base && !st.hex) lastExpr = i; });
    let machine = null; // the calculator's own engine, for `run` steps
    const programs = [];
    S.steps.forEach((st, si) => {
      if (st.base === 'oct') {
        // the calculator has no octal entry: an octal number is each digit times its power of 8
        const d = String(st.value).replace(/[\s_]/g, '');
        if (!/^[0-7]+$/.test(d)) throw perr('"' + st.value + '" is not an oct number');
        if ((st.to || 'dec') !== 'dec') throw perr('octal numbers convert to decimal only');
        const terms = d.split('').map((c, k) => { const pw = d.length - 1 - k; return pw === 0 ? c : pw === 1 ? c + '*8' : c + '*8^' + pw; });
        st = { expr: terms.join('+'), label: st.label || 'Each octal digit times its power of 8', eng: false };
        if (si > lastExpr) lastExpr = si;
      }
      const step = { label: st.label || '', note: st.note || null, keys: [], lcd: null };
      const angle = st.angle || S.angle || 'deg';
      env.angle = angle;
      if (st.keys) {
        if (typeof st.keys !== 'string') throw perr('written-out keys are one string for the engineering calculator: keys: \'[SHIFT][STO] [A] [=]\'');
        step.keys = C.parseKeys(st.keys);
        step.lcd = st.shows != null ? [].concat(st.shows) : null;
        step.below = st.below || '';
        step.manual = true;
      } else if (st.eqn) {
        const sol = solveLinear(st.eqn);
        if (sol.length > 4) throw perr('simul( ) solves up to 4 unknowns');
        const names = ['x', 'y', 'z', 't'].slice(0, sol.length);
        const find = Math.max(0, names.indexOf(st.find || 'x'));
        step.values = sol;
        step.value = cx(sol[find]);
        step.special = 'eqn';
        const k = [{ chip: 'Menu ▸ Functions ▸ simul(', ty: 'simul(' }];
        st.eqn.forEach((row, r) => row.forEach((v, c) => { if (r || c) k.push({ k: ',', ty: ',' }); k.push(...numKeys(Number(v))); }));
        k.push({ k: ')', ty: ')' }, { k: '=', ty: '' });
        step.keys = k;
        step.lcd = [lcdNum(sol[0])];
        step.below = lcdBelow(cx(sol[0]), angle, sol.map((v, i) => [names[i], cx(v)]));
        if (find > 0) step.read = names[find] + ' = ' + lcdNum(sol[find]);
        env.vars.X = sol[0];
        env.vars.Y = sol[1];
        step.ans = cx(sol[0]); // Ans holds the first root; the others are in y, z, t
      } else if (st.poly) {
        const roots = solvePoly(st.poly);
        const pick = Math.max(0, (st.root || 1) - 1);
        step.values = roots;
        step.value = roots[pick];
        step.special = 'poly';
        const k = [{ chip: 'Menu ▸ Functions ▸ ' + (st.poly.length === 3 ? 'quad(' : 'cubic('), ty: st.poly.length === 3 ? 'quad(' : 'cubic(' }];
        st.poly.forEach((v, c) => { if (c) k.push({ k: ',', ty: ',' }); k.push(...numKeys(Number(v))); });
        k.push({ k: ')', ty: ')' }, { k: '=', ty: '' });
        step.keys = k;
        step.lcd = [lcdValue(roots[0], angle)];
        step.below = lcdBelow(roots[0], angle, roots.map((z, i) => ['x' + (i + 1), z]));
        if (pick > 0) step.read = 'x' + (pick + 1) + ' = ' + lcdValue(roots[pick], angle);
        step.ans = roots[0];
      } else if (st.base) {
        const from = BASES[st.base], tob = st.to || 'dec', to = BASES[tob];
        if (!from || !to) throw perr('base must be bin, dec or hex');
        const raw = String(st.value).replace(/[\s_]/g, '');
        const v = parseInt(raw, from);
        if (!isFinite(v) || v.toString(from).toLowerCase() !== raw.replace(/^0+(?=.)/, '').toLowerCase()) throw perr('"' + st.value + '" is not a ' + st.base + ' number');
        if (v < 0 || v > 0xffffffff) throw perr('number bases on the calculator run from 0 to FFFFFFFF hex');
        const outStr = v.toString(to).toUpperCase();
        step.value = cx(v);
        step.text = outStr;
        step.texts = [outStr];
        step.nums = [v].concat(/^\d+$/.test(outStr) ? [Number(outStr)] : []); // digits read as a decimal number count too (BCD read in HEX)
        step.special = 'base';
        const k = st.base === 'hex' ? [{ num: '0', ty: '0' }, { k: 'x', ty: 'x' }] : st.base === 'bin' ? [{ num: '0', ty: '0' }, { k: 'B', ty: 'B' }] : [];
        digitKeys(raw, k);
        k.push({ k: '=', ty: '' });
        step.keys = k;
        step.lcd = [lcdNum(v)];
        step.below = lcdBelow(cx(v), angle);
        step.read = tob === 'dec' ? (lcdNum(v) === String(v) ? '' : 'decimal: ' + U.group(String(v))) : tob.toUpperCase() + ' ' + (tob === 'bin' ? group4(outStr) : outStr);
      } else if (st.run) {
        if (!EL.engcalc) throw perr('the calculator is not loaded');
        if (!machine) {
          machine = EL.engcalc.createEngine();
          (EL.engcalc.examples || []).forEach((pr) => { try { machine.define(pr); programs.push(pr.name); } catch (e) { /* skip */ } });
        }
        machine.env.angle = angle;
        if (env.Ans != null) machine.env.ans = typeof env.Ans === 'number' ? { r: env.Ans, i: 0 } : zc(env.Ans);
        const src = String(st.run);
        let r;
        try { r = machine.run(src); } catch (e) { throw perr('"' + src + '": ' + e.message); }
        if (r.kind === 'def') { // a program typed into the entry line
          programs.push(r.name);
          step.keys = [{ num: src, ty: src }, { k: '=', ty: '' }];
          step.lcd = ['Saved ' + r.name + '(' + r.params.join(', ') + ')'];
          step.manual = true;
        } else {
          const z = cx(r.value.r, r.value.i);
          step.value = z;
          step.keys = runKeys(src, programs).concat([{ k: '=', ty: '' }]);
          if (/\b(a?sin|a?cos|a?tan|arg|polar|atan2)\(|∠/.test(src) || !isReal(z)) plan.angle = angle;
          const unit = st.unit !== undefined ? st.unit : si === lastExpr ? opts.unit : null;
          step.unit = unit;
          step.final = si === lastExpr;
          step.vs = 1;
          step.noRead = st.eng === false;
          if (isReal(z)) {
            const v = z.re;
            step.lcd = [lcdNum(v)];
            step.wantRead = st.eng !== false && prefixable(unit) && isFinite(v) && v !== 0 && (st.eng === true || Math.abs(v) < 1 || Math.abs(v) >= 1000);
          } else step.lcd = [lcdValue(z, angle)];
          if (r.roots || !isReal(z) || st.under) step.below = lcdBelow(z, angle, r.roots ? r.roots.map((x) => [x[0], cx(x[1].r, x[1].i)]) : null);
        }
      } else if (st.hex) {
        const parts = String(st.hex).replace(/\s/g, '').replace(/−/g, '-').split(/([+-])/);
        const k = [];
        let v = 0;
        parts.forEach((part, i) => {
          if (i % 2) { k.push(part === '+' ? { k: '+', ty: '+' } : { k: '−', ty: '−' }); return; }
          if (!/^[0-9a-f]+$/i.test(part)) throw perr('"' + st.hex + '" is not hex numbers joined by + or −');
          const n = parseInt(part, 16);
          v = i === 0 ? n : parts[i - 1] === '+' ? v + n : v - n;
          k.push({ num: '0', ty: '0' }, { k: 'x', ty: 'x' });
          digitKeys(part, k);
        });
        if (v < 0 || v > 0xffffffff) throw perr('number bases on the calculator run from 0 to FFFFFFFF hex');
        const outStr = v.toString(16).toUpperCase();
        step.value = cx(v);
        step.text = outStr;
        step.texts = [outStr];
        step.nums = [v];
        step.special = 'base';
        k.push({ k: '=', ty: '' });
        step.keys = k;
        step.lcd = [lcdNum(v)];
        step.below = lcdBelow(cx(v), angle);
        step.read = 'HEX ' + outStr;
      } else {
        // an expression
        const keyAst = C.parse(String(st.expr));
        let ast = keyAst, pick = null;
        if (ast.t === 'fn' && (ast.f === 'abs' || ast.f === 'arg')) { pick = ast.f; ast = ast.args[0]; }
        if (has(keyAst, (x) => x.t === 'fn' && (TRIG[x.f] || x.f === 'polar' || x.f === 'arg'))) plan.angle = angle;
        const z = C.evaluate(ast, env);
        const shown = pick === 'abs' ? cx(Math.hypot(z.re, z.im)) : pick === 'arg' ? cx(fromRad(Math.atan2(z.im, z.re), angle)) : z;
        step.ast = keyAst;
        step.value = shown;
        step.complex = z;
        step.pick = pick;
        if (!isReal(shown)) plan.angle = angle; // the polar form under the result uses the angle unit
        // unit of this step, and the factor that turns its value into base units (a calc may give mA for an mA answer)
        const unit = st.unit !== undefined ? st.unit : si === lastExpr ? opts.unit : null;
        let vs = 1;
        const usc = unit && isReal(z) ? U.unitScale(unit) : null;
        if (usc) {
          if (st.unit !== undefined || (opts.answer == null && opts.block)) vs = usc.scale; // 'kΩ' on a step or lesson box: the value is in kΩ
          else if (opts.answer != null) {
            const a = Number(opts.answer);
            if (U.numEqual(z.re, a, 0.02) && !U.numEqual(z.re, a * usc.scale, 0.02)) vs = usc.scale;
          }
        }
        step.unit = unit;
        step.final = si === lastExpr;
        step.vs = vs;
        step.noRead = st.eng === false;
        if (st.round && isReal(shown)) {
          const raw = shown.re, tiny = 1e-9 * Math.max(1, Math.abs(raw));
          const r = st.round === 'up' ? Math.ceil(raw - tiny) : st.round === 'down' ? Math.floor(raw + tiny) : Math.round(raw);
          step.raw = shown;
          step.value = cx(r);
          step.rounded = { how: st.round, v: r };
        }
        const keys = C.keys(keyAst);
        if (st.store) {
          if (!/^[A-FXYM]$/.test(st.store)) throw perr('store in A–F, X, Y or M');
          keys.push({ k: 'STO', ty: '→', sh: 'SHIFT' }, Object.assign({ store: true }, varKey(st.store)));
        }
        keys.push({ k: '=', ty: '' });
        step.keys = keys;
        if (isReal(shown)) {
          const v = shown.re;
          step.lcd = [lcdNum(v)];
          // the result already carries its prefix; say it with the unit when that helps the learner read it
          step.wantRead = st.eng !== false && !st.round && prefixable(unit) && isFinite(v) && v !== 0 && (st.eng === true || (vs === 1 && (Math.abs(v) < 1 || Math.abs(v) >= 1000)));
        } else {
          step.lcd = [lcdValue(shown, angle)];
          step.below = lcdBelow(shown, angle);
        }
        if (st.store) { const sv = step.raw || step.value; env.vars[st.store] = isReal(sv) ? sv.re : sv; }
      }
      // Right after a result the − key carries on from it (Ans−…). A step that starts with a negative number clears first.
      if (!step.manual && step.keys.length && step.keys[0].k === '−' && !step.keys[0].sh) step.keys.unshift({ k: 'AC', ty: '', note: 'Clear first: right after a result, − would carry on from Ans' });
      step.typed = typedOf(step.keys);
      // the calculator keeps the unrounded result in Ans
      const av = step.ans || step.raw || step.value;
      if (av) env.Ans = isReal(av) ? av.re : av;
      if (step.value) { plan.value = step.value; plan.nums = step.nums || null; }
      if (step.text != null) { plan.text = step.text; plan.texts = step.texts || [step.text]; }
      plan.steps.push(step);
    });
    return plan;
  };
  /* ------------------------------------------------------------- verification */
  /** '' when q.calc gives q.answer, else what is wrong (used by the smoke test). */
  C.verify = function (q) {
    if (!q || q.calc == null) return '';
    let plan;
    try { plan = C.plan(q.calc, { unit: q.unit }); } catch (e) { return e.message; }
    if (q.type === 'text') {
      if (plan.text == null) return '';
      const nrm = (s) => String(s).replace(/[\s,_]/g, '').replace(/^(0x|0b|0o)/i, '').replace(/^0+(?=.)/, '').toLowerCase();
      return [].concat(q.answer).some((a) => plan.texts.some((t) => nrm(a) === nrm(t))) ? '' : 'calc gives ' + plan.text + ', answer is ' + [].concat(q.answer)[0];
    }
    if (q.type !== 'numeric') return '';
    const z = plan.value;
    if (!z) return '';
    const ans = Number(q.answer);
    const tol = Math.max(q.tolerance == null ? 0.02 : q.tolerance, 1e-9);
    const scale = U.unitScale(q.unit);
    const cands = [z.re].concat(plan.nums || []);
    if (!isReal(z)) cands.push(z.im, Math.hypot(z.re, z.im), (Math.atan2(z.im, z.re) * 180) / Math.PI, Math.atan2(z.im, z.re));
    const ok = cands.some((c) => U.numEqual(c, ans, tol) || (scale && U.numEqual(c, ans * scale.scale, tol)));
    return ok ? '' : 'calc gives ' + U.sig(z.re, 6) + (isReal(z) ? '' : (z.im < 0 ? ' − ' : ' + ') + U.sig(Math.abs(z.im), 6) + 'i') + ', answer is ' + ans + (q.unit ? ' ' + q.unit : '');
  };

  /* ------------------------------------------------------------------- render */
  const LONG = { SHIFT: 1, STO: 1, EXP: 1, ENG: 1, '←ENG': 1, DEL: 1 };
  function keycap(t) {
    if (t.chip != null) return '<span class="kc-chip">' + EL.inline(String(t.chip)) + '</span>';
    if (t.num != null) return '<span class="kc kc-num">' + esc(minus(t.num)) + '</span>';
    const k = String(t.k);
    let html = '';
    if (t.sh) html += '<span class="kc kc-' + t.sh.toLowerCase() + '">' + t.sh + '</span>';
    const cls = t.k === 'SHIFT' || t.k === 'ALPHA' ? 'kc kc-' + t.k.toLowerCase() : 'kc' + (t.sh ? ' kc-on-' + t.sh.toLowerCase() : '') + (LONG[k] ? ' kc-word' : '') + (t.exit ? ' kc-exit' : '');
    html += '<span class="' + cls + '"' + (t.note ? ' title="' + esc(t.note) + '"' : '') + '>' + esc(k) + '</span>';
    return html;
  }
  C.keycap = (label, sh) => keycap({ k: label, sh });
  /** Inline keys in markdown: [[key:SHIFT]] or [[keys:SHIFT sin⁻¹ 0.5 =]]. */
  C.inlineKeys = function (src, single) {
    const raw = String(src).trim();
    if (single) return '<span class="kc-row">' + keycap({ k: raw }) + '</span>';
    const toks = [];
    let sh = null;
    raw.split(/\s+/).forEach((w) => {
      if (w === 'SHIFT' || w === 'ALPHA') { if (sh) toks.push({ k: sh }); sh = w; return; }
      if (/^[\d.]+$/.test(w) && w !== '.') toks.push({ num: w });
      else toks.push({ k: w, sh });
      sh = null;
    });
    if (sh) toks.push({ k: sh });
    return '<span class="kc-row">' + toks.map(keycap).join('') + '</span>';
  };

  function keyRow(tokens) {
    const row = h('div.calc-keys');
    tokens.forEach((t, i) => {
      const s = h('span.kc-wrap', { html: keycap(t) });
      s.dataset.i = i;
      row.appendChild(s);
    });
    return row;
  }
  const SUPBACK = { '⁻': '−', '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  /** Display text as HTML: $…$ is a formula (fractions, π forms); exponents become <sup>. */
  function lcdHTML(text) {
    const s = String(text);
    if (s[0] === '$' && s[s.length - 1] === '$') return EL.fx(s.slice(1, -1));
    return esc(s).replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => '<sup>' + m.replace(/./g, (c) => SUPBACK[c]) + '</sup>');
  }
  function lcdSpan(text, cls) {
    return h('span.calc-lcd' + (cls || ''), { html: lcdHTML(text) });
  }
  /** Reading of a value with its unit: 2.553191489×10⁻³ with unit mA -> "2.553 mA". */
  function reading(v, unit) {
    if (!prefixable(unit)) return '';
    const sc = U.unitScale(unit), base = sc ? sc.base : unit;
    const r = U.fmt(v, base, { notation: 'engineering', digits: 4 });
    if (!/\de[-+]?\d/.test(r)) return r;
    // smaller than femto or far beyond tera: no prefix fits, so a power of ten (1.602 × 10⁻¹⁹ J, not 1.602e-19 J)
    const e = Math.floor(Math.log10(Math.abs(v)));
    return minus(U.sig(v / Math.pow(10, e), 4)) + ' × 10' + U.sup(e) + ' ' + base;
  }
  /** A plain number the US way: every digit of a whole number, else `digits` significant ones; commas from five digits. */
  function plainNum(v) {
    const a = Math.abs(v);
    if (!isFinite(v) || a >= 1e15 || (a < 1e-6 && v !== 0)) return '';
    const s = Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(Math.min(9, Math.max(4, String(Math.floor(a)).length + 2)))));
    return /e/.test(s) ? '' : minus(U.group(s));
  }
  /**
   * The calculator writes every result with a prefix: 62,464 bits is 62.464 k on its screen and a gain of 0.025 is 25 m.
   * That suits a quantity (62.464 kΩ) but not a count or a plain number, so those are read out in full next to the
   * screen text: "= 62,464 bits", "= 0.025". '' when the screen already shows the plain number or the value is a quantity.
   */
  function plainReading(step, opts) {
    if (!step.lcd || !/[a-zA-Zµ×]/.test(String(step.lcd[0]))) return ''; // 20, 4.6875: already plain
    const v = step.value.re, unit = step.unit ? String(step.unit).trim() : '';
    if (unit) {
      if (prefixable(unit) || U.unitScale(unit)) return '';
    } else if (!step.final || (!Number.isInteger(v) && opts.answer == null)) return '';
    // a question's last step: only when it is the answer itself
    if (step.final && opts.answer != null && isFinite(Number(opts.answer)) && !U.numEqual(v, Number(opts.answer), 0.02)) return '';
    const n = plainNum(v);
    return n ? n + (!unit ? '' : unit === '°' ? unit : ' ' + unit) : '';
  }
  function stepHTML(step, opts) {
    const li = h('li.calc-step');
    if (step.label) li.appendChild(h('div.calc-label', { html: EL.inline(step.label) }));
    li.appendChild(keyRow(step.keys || []));
    const out = h('div.calc-out');
    if (step.lcd) {
      step.lcd.forEach((l) => out.appendChild(lcdSpan(l)));
      if (step.below) out.appendChild(h('span.calc-then', h('span.muted.small', 'under it'), lcdSpan(step.below, '.calc-under')));
      if (step.rounded) {
        const how = step.rounded.how === 'up' ? 'round up' : step.rounded.how === 'down' ? 'round down' : 'round';
        out.appendChild(h('span.calc-read', { html: esc(how) + ' → <b>' + esc(minus(U.group(String(step.rounded.v)))) + '</b>' }));
      } else if (step.read) out.appendChild(h('span.calc-read', 'read ' + step.read));
      else if (!step.noRead && step.value && isReal(step.value) && !step.manual && !step.special) {
        const r = step.unit ? reading(step.value.re * (step.vs || 1), step.unit) : '';
        if (r) { if (step.wantRead || opts.showReading) out.appendChild(h('span.calc-read', '= ' + r)); }
        else { const p = plainReading(step, opts); if (p) out.appendChild(h('span.calc-read', '= ' + p)); }
      }
    }
    if (out.childNodes.length) li.appendChild(out);
    if (step.note) li.appendChild(h('p.calc-note', { html: EL.inline(typeof step.note === 'string' ? step.note : '') }));
    return li;
  }
  function setupHTML(plan) {
    if (!plan.angle) return null;
    const rad = plan.angle === 'rad';
    return h('div.calc-setup', h('div.calc-setup-row',
      h('span.calc-setup-label', { html: 'Angles in ' + (rad ? 'radians' : 'degrees') + ': the first button on the screen reads ' + keycap({ chip: rad ? 'RAD' : 'DEG' }) + '. Press it to change.' })));
  }

  /** The small screen above the steps, which the Play button animates. */
  function screen() {
    return h('div.calc-screen', { 'aria-hidden': 'true' }, h('div.cs-ind'), h('div.cs-in'), h('div.cs-out'));
  }
  const indicators = (plan) => (plan.angle === 'rad' ? 'RAD' : 'DEG') + '  SI';
  function showFinal(scr, plan) {
    const last = plan.steps[plan.steps.length - 1];
    scr.querySelector('.cs-ind').textContent = indicators(plan);
    scr.querySelector('.cs-in').textContent = last.typed || '';
    scr.querySelector('.cs-out').innerHTML = lcdHTML(last.lcd ? last.lcd[0] : '');
  }
  function play(col, scr, plan) {
    if (col._timer) clearTimeout(col._timer);
    const speed = Number(EL.settings.get('animSpeed')) || 1;
    const dt = 520 / speed;
    const stepEls = Array.from(col.querySelectorAll('.calc-step'));
    const seq = [];
    plan.steps.forEach((st, si) => (st.keys || []).forEach((t, ki) => seq.push({ si, ki, t })));
    const inEl = scr.querySelector('.cs-in'), outEl = scr.querySelector('.cs-out');
    let typed = '', k = 0;
    inEl.textContent = '';
    outEl.textContent = '';
    const tick = () => {
      col.querySelectorAll('.kc-wrap.on').forEach((e) => e.classList.remove('on'));
      if (k >= seq.length) { col._timer = null; showFinal(scr, plan); return; }
      const { si, ki, t } = seq[k++];
      const row = stepEls[si] && stepEls[si].querySelector('.calc-keys');
      const kEl = row && row.querySelector('.kc-wrap[data-i="' + ki + '"]');
      if (kEl) kEl.classList.add('on');
      const step = plan.steps[si];
      if (t.k === '=' && ki === step.keys.length - 1) {
        outEl.innerHTML = lcdHTML(step.lcd ? step.lcd[0] : '');
        typed = '';
      } else if (t.ty) {
        if (!typed) outEl.textContent = '';
        typed += t.ty;
        inEl.textContent = typed;
      }
      col._timer = setTimeout(tick, t.k === '=' ? dt * 2.2 : dt);
    };
    tick();
  }

  /** Does this lesson call for a calculator? True when it shows keys or asks for a calculated answer. */
  C.needed = function (lesson) {
    if (!lesson) return false;
    const asks = (q) => !!q && (q.calc != null || q.type === 'numeric');
    return (lesson.blocks || []).some((b) => b.type === 'keys' || (b.type === 'check' && asks(b.question))) || (lesson.quiz || []).some(asks);
  };

  /** Whether questions show calculator keys ('off' turns them off; older saved values count as on). */
  C.enabled = () => EL.settings.get('calculator') !== 'off';

  /**
   * The keys box. opts: {unit, title, caption, block (a lesson block: shown even when keys are off)}.
   */
  C.box = function (spec, opts = {}) {
    const box = h('div.calc-box' + (opts.block ? '.calc-block' : ''));
    let plan;
    try {
      plan = C.plan(spec, opts);
    } catch (e) {
      box.appendChild(h('p.calc-note.calc-warn', 'Calculator keys unavailable: ' + e.message));
      return box;
    }
    const head = h('div.calc-head', h('span.calc-title', { html: EL.icon('calc') + '<span>' + EL.inline(opts.title || 'On the calculator') + '</span>' }));
    if (EL.engcalc && EL.engcalc.open) {
      // the same calculation, typed into the real calculator for the learner to run and change
      const first = plan.steps.find((s) => !s.manual && s.typed);
      head.appendChild(EL.ui.button('Open the calculator', () => EL.engcalc.open(first ? { expr: first.typed } : {}), 'small ghost', 'calc'));
    }
    box.appendChild(head);
    if (opts.caption) box.appendChild(h('div.calc-caption.prose', { html: EL.md(opts.caption) }));
    const col = h('section.calc-col');
    const scr = screen();
    col.appendChild(scr);
    const setup = setupHTML(plan);
    if (setup) col.appendChild(setup);
    const ol = h('ol.calc-steps' + (plan.steps.length > 1 ? '.many' : ''));
    plan.steps.forEach((st) => ol.appendChild(stepHTML(st, opts)));
    col.appendChild(ol);
    col.appendChild(h('div.calc-play', EL.ui.button('Play the keys', () => play(col, scr, plan), 'small ghost', 'play')));
    showFinal(scr, plan);
    box.appendChild(col);
    return box;
  };
  /** Calculation text for a template exercise: its answer expression with the drawn numbers put in. */
  C.fromTemplate = function (expr, vars, derived, shownText) {
    // a derived value the question shows (its {W} placeholder is in the text) is typed as the number shown;
    // one it does not show is worked out from its formula
    const shown = {};
    String(shownText || '').replace(/\{([A-Za-z_]\w*)(?:\|[^}]*)?\}/g, (m, k) => { shown[k] = 1; return m; });
    const sub = (src, depth) => String(src).replace(/[A-Za-z_][A-Za-z_0-9]*/g, (id) => {
      const has = vars && Object.prototype.hasOwnProperty.call(vars, id);
      if (has && !(derived && derived[id])) return C.n(Number(vars[id]));
      if (has && shown[id] && isFinite(Number(vars[id]))) return C.n(Number(Number(vars[id]).toPrecision(4)));
      if (derived && derived[id] && depth < 6) return '(' + sub(derived[id], depth + 1) + ')';
      return id;
    });
    const s = sub(expr, 0);
    try { C.parse(s); return s; } catch (e) { return undefined; }
  };
})();
