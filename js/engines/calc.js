/* Electronics Online — calculator keystrokes for the Casio fx-115MS and fx-991EX.
 *
 * A question, practice generator or lesson block gives its calculation as text (q.calc), and this
 * engine shows how to key it on both calculators, what the display shows, and checks that the
 * calculation gives the question's answer (the smoke test runs EL.calc.verify on every question).
 *
 *   '12/4.7e3'                        one calculation
 *   ['2.2e3+4.7e3', '12/Ans']         steps; Ans is the result of the step before
 *   { steps: [...], angle: 'rad' }    options shared by every step
 * A step may be an object:
 *   { expr, label, angle: 'deg'|'rad', show: 'polar'|'rect', store: 'A', eng: true|false, unit: 'Ω', round: 'up'|'down'|'nearest' }
 *       the question's unit (ENG step, "= 2.553 mA") belongs to the last calculated step; a middle step may give its own unit.
 *       round: for whole-number answers (bits needed, filter order); shows "round up → 4", Ans keeps the unrounded value.
 *   { eqn: [[a1,b1,c1],[a2,b2,c2]], find: 'y', label }     simultaneous equations (EQN mode)
 *   { poly: [a,b,c], label }                                quadratic (or cubic: four coefficients)
 *   { base: 'hex', value: '3F', to: 'bin', label }          number bases (BASE / Base-N mode)
 *   { keys: { ms: '[MODE] 2', ex: '[MENU] {Complex}' }, shows: { ms, ex }, label, note: { ms, ex } }
 *       keys written out: [KEY] is a key ([SHIFT][π] = SHIFT then π), {Menu item} a menu choice,
 *       anything else is typed digits. shows is what the display then shows.
 *
 * Expression syntax: numbers (4.7e3, 100e-9), + - * / ^ ( ), pi, e, i, Ans, the variables A–F X Y M,
 * and sqrt cbrt root(n,x) ln log exp (e^x) pow10 (10^x) sin cos tan asin acos atan inv (x⁻¹) sq cube
 * fact, par(a,b,…) (parallel resistors keyed with x⁻¹), polar(r,θ) (r∠θ), and at the top of a step
 * only, abs(z) and arg(z) of a complex number (read with ▶r∠θ).
 * EL.calc.expr`${V}/${R}` builds calculation text from numbers; EL.calc.n(x) formats one number.
 *
 * Keys are written with the label printed on the calculator: a SHIFT function is SHIFT followed by
 * the label printed above its key (SHIFT π), so the learner finds it on their own keyboard.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  const { h, esc } = U;
  const C = (EL.calc = {});

  C.MODELS = {
    ms: { id: 'ms', name: 'fx-115MS', blurb: 'two-line display' },
    ex: { id: 'ex', name: 'fx-991EX', blurb: 'natural textbook display' },
  };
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
    if (d === 0) throw perr('division by zero (Math ERROR)');
    return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
  }
  function cpow(a, b) {
    if (isReal(a) && isReal(b)) {
      const x = a.re, y = b.re;
      if (x < 0 && !Number.isInteger(y)) {
        const inv = 1 / y;
        if (Number.isInteger(Math.round(inv)) && Math.abs(inv - Math.round(inv)) < 1e-9 && Math.round(inv) % 2) return cx(-Math.pow(-x, y));
        throw perr('power of a negative number (Math ERROR)');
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
          case 'sqrt': { const x = r(); if (x < 0) throw perr('√ of a negative number (Math ERROR)'); return cx(Math.sqrt(x)); }
          case 'cbrt': return cx(Math.cbrt(r()));
          case 'root': { const k = r(0), x = r(1); return cpow(cx(x), cx(1 / k)); }
          case 'ln': { const x = r(); if (x <= 0) throw perr('ln of zero or a negative number (Math ERROR)'); return cx(Math.log(x)); }
          case 'log': { const x = r(); if (x <= 0) throw perr('log of zero or a negative number (Math ERROR)'); return cx(Math.log10(x)); }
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

  /* ---- exact values, to tell when the fx-991EX shows a fraction or a π form instead of a decimal */
  const babs = (x) => (x < 0n ? -x : x);
  function gcd(a, b) { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a || 1n; }
  function rat(num, den, deg = 0) {
    if (den === 0n) return null;
    if (den < 0n) { num = -num; den = -den; }
    const g = gcd(num, den);
    return { num: num / g, den: den / g, deg: num === 0n ? 0 : deg };
  }
  function ratLit(str) {
    const m = /^(\d*)\.?(\d*)(?:e([+-]?\d+))?$/i.exec(str);
    if (!m) return null;
    const digits = (m[1] || '') + (m[2] || '');
    let e = Number(m[3] || 0) - (m[2] || '').length;
    if (Math.abs(e) > 40) return null;
    let num = BigInt(digits || '0'), den = 1n;
    if (e >= 0) num *= 10n ** BigInt(e); else den = 10n ** BigInt(-e);
    return rat(num, den);
  }
  function exact(n, env) {
    switch (n.t) {
      case 'num': return ratLit(n.s);
      case 'const': return n.n === 'pi' ? { num: 1n, den: 1n, deg: 1 } : null;
      case 'var': return n.n === 'Ans' && env.exactAns ? env.exactAns : null;
      case 'neg': { const a = exact(n.a, env); return a && rat(-a.num, a.den, a.deg); }
      case 'bin': {
        const a = exact(n.a, env);
        if (!a) return null;
        if (n.op === '^') {
          if (n.b.t !== 'num' || !Number.isInteger(n.b.v) || n.b.v > 12) return null;
          return powRat(a, n.b.v);
        }
        const b = exact(n.b, env);
        if (!b) return null;
        if (n.op === '*') return rat(a.num * b.num, a.den * b.den, a.deg + b.deg);
        if (n.op === '/') return b.num === 0n ? null : rat(a.num * b.den, a.den * b.num, a.deg - b.deg);
        if (a.num !== 0n && b.num !== 0n && a.deg !== b.deg) return null;
        const deg = a.num !== 0n ? a.deg : b.deg;
        const sgn = n.op === '+' ? 1n : -1n;
        return rat(a.num * b.den + sgn * b.num * a.den, a.den * b.den, deg);
      }
      case 'fn': {
        if (n.f === 'sq' || n.f === 'cube' || n.f === 'inv') {
          const a = exact(n.args[0], env);
          if (!a) return null;
          return n.f === 'inv' ? (a.num === 0n ? null : rat(a.den, a.num, -a.deg)) : powRat(a, n.f === 'sq' ? 2 : 3);
        }
        if (n.f === 'par') {
          let s = { num: 0n, den: 1n, deg: 0 };
          for (const x of n.args) {
            const a = exact(x, env);
            if (!a || a.num === 0n || a.deg) return null;
            s = rat(s.num * a.num + a.den * s.den, s.den * a.num);
          }
          return s.num === 0n ? null : rat(s.den, s.num);
        }
        return null;
      }
    }
    return null;
  }
  function powRat(a, k) {
    if (k === 0) return { num: 1n, den: 1n, deg: 0 };
    const p = BigInt(Math.abs(k));
    return k > 0 ? rat(a.num ** p, a.den ** p, a.deg * k) : a.num === 0n ? null : rat(a.den ** p, a.num ** p, -a.deg * Math.abs(k));
  }
  const ndig = (x) => babs(x).toString().length;
  /** How the fx-991EX (MathI/MathO) shows an exact value: 'int', 'frac', 'pi' or null (a decimal). */
  function exForm(q) {
    if (!q) return null;
    if (q.deg === 0 && q.den === 1n) return ndig(q.num) <= 10 ? 'int' : null;
    if (q.deg === 0) return ndig(q.num) + ndig(q.den) <= 10 ? 'frac' : null;
    if (q.deg === 1) return ndig(q.num) + ndig(q.den) <= 9 ? 'pi' : null;
    return null;
  }

  /* --------------------------------------------------------------- the display */
  /** {m, e}: the value as the display shows it in Norm 1 (e = null: no exponent) or in ENG. */
  C.digits = function (v, how = 'norm') {
    if (!isFinite(v)) return { m: 'Math ERROR', e: null, err: true };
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
  /** Display text of a real value on one model. */
  function lcdNum(v, model, how) {
    const d = C.digits(v, how);
    if (d.err) return d.m;
    if (model === 'ms') {
      let m = d.m;
      if (!/\./.test(m)) m += '.';
      if (d.e == null) return minus(m);
      const e = (d.e < 0 ? '-' : '') + String(Math.abs(d.e)).padStart(2, '0');
      return minus(m) + sup(e);
    }
    return minus(d.m) + (d.e == null ? '' : '×10' + sup(d.e));
  }
  function lcdComplex(z, model, form, ang) {
    const deg = ang === 'rad' ? '' : '°';
    if (form === 'polar') {
      const r = Math.hypot(z.re, z.im), t = fromRad(Math.atan2(z.im, z.re), ang);
      return model === 'ms' ? [lcdNum(r, 'ms'), lcdNum(t, 'ms')] : [lcdNum(r, 'ex') + '∠' + lcdNum(t, 'ex') + (ang === 'rad' ? '' : '')];
    }
    if (model === 'ms') return [lcdNum(z.re, 'ms'), lcdNum(z.im, 'ms').replace(/\.$/, '') + 'i'];
    const noRe = Math.abs(z.re) < 1e-15 && Math.abs(z.im) >= 1e-15;
    const im = Math.abs(z.im) < 1e-15 ? '' : (z.im < 0 ? '−' : noRe ? '' : '+') + lcdNum(Math.abs(z.im), 'ex') + 'i';
    return [(noRe ? '' : lcdNum(z.re, 'ex')) + im];
  }

  /* ------------------------------------------------------------------ keys */
  const P = { add: 1, mul: 2, polar: 2.5, pre: 3, neg: 3, pow: 4, post: 5, atom: 6 };
  const PREFIX = { sqrt: 1, cbrt: 1, root: 1, ln: 1, log: 1, exp: 1, pow10: 1, sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1, abs: 1, arg: 1 };
  function prec(n) {
    if (n.t === 'num' || n.t === 'const' || n.t === 'var') return P.atom;
    if (n.t === 'neg') return P.neg;
    if (n.t === 'bin') return n.op === '^' ? P.pow : n.op === '*' || n.op === '/' ? P.mul : P.add;
    if (n.t === 'fn') {
      if (n.f === 'polar') return P.polar;
      if (PREFIX[n.f]) return P.pre;
      return P.post; // sq cube inv fact par
    }
    return P.atom;
  }
  const TRIG = { sin: 'sin', cos: 'cos', tan: 'tan', asin: 'sin⁻¹', acos: 'cos⁻¹', atan: 'tan⁻¹' };

  /** Keys for an expression on one model: [{k, sh, ty, num, chip, exit}] (ty: what appears on the input line). */
  C.keys = function (ast, model) {
    const out = [];
    const ms = model === 'ms';
    const K = (k, ty, sh) => out.push({ k, ty: ty == null ? k : ty, sh: sh || null });
    const NUM = (s) => out.push({ num: s, ty: s });
    const EXIT = (ty) => out.push({ k: '▶', ty: ty == null ? ')' : ty, exit: true });
    const wrap = (n) => { K('('); emit(n); K(')'); };
    const msArg = (n) => (n.t === 'num' || n.t === 'const' || n.t === 'var' ? emit(n) : wrap(n));
    function literal(s) {
      const m = /^(\d*\.?\d*)(?:e([+-]?\d+))?$/i.exec(s);
      let mant = m ? m[1] : s;
      if (mant[0] === '.') mant = '0' + mant;
      if (/\.$/.test(mant)) mant = mant.slice(0, -1);
      NUM(mant);
      if (m && m[2] != null) {
        const e = Number(m[2]);
        K(ms ? 'EXP' : '×10ˣ', ms ? 'ᴇ' : '×10^');
        if (e < 0) K('(−)', '−');
        NUM(String(Math.abs(e)));
      }
    }
    function operand(n, min) { if (prec(n) < min) wrap(n); else emit(n); }
    // x², x³, x⁻¹, x! and powers after a ×10ˣ number: brackets on the fx-991EX, so the key takes the whole number
    const sci = (n) => n.t === 'num' && /e/i.test(n.s);
    function post(n) { if (!ms && sci(n)) wrap(n); else operand(n, P.post); }
    function emit(n) {
      switch (n.t) {
        case 'num': return literal(n.s);
        case 'const':
          if (n.n === 'pi') return K('π', 'π', 'SHIFT');
          if (n.n === 'e') return K('e', 'e', 'ALPHA');
          return K('i', 'i');
        case 'var': return n.n === 'Ans' ? K('Ans') : K(n.n, n.n, 'ALPHA');
        case 'neg':
          K('(−)', '−');
          if (n.a.t === 'bin' && (n.a.op === '+' || n.a.op === '-')) return wrap(n.a);
          return operand(n.a, n.a.t === 'bin' && (n.a.op === '*' || n.a.op === '/') ? P.mul : P.neg); // −(a×b) = (−a)×b
        case 'bin': {
          if (n.op === '^') {
            post(n.a);
            if (ms) { K('^'); return msArg(n.b); }
            K('x■', '^(');
            emit(n.b);
            return EXIT();
          }
          const sym = { '+': '+', '-': '−', '*': '×', '/': '÷' }[n.op];
          if (n.op === '+' || n.op === '-') {
            emit(n.a);
            K(sym);
            return operand(n.b, n.op === '-' ? P.add + 0.5 : P.add);
          }
          operand(n.a, P.mul);
          if (n.op === '*' && n.b.t === 'const' && n.b.n === 'i' && prec(n.a) >= P.post) return K('i'); // 4 i, no × needed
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
        case 'sq': post(a); return K('x²', '²');
        case 'cube': post(a); return ms ? K('x³', '³') : K('x³', '³', 'SHIFT');
        case 'inv': post(a); return K('x⁻¹', '⁻¹');
        case 'fact': post(a); return K('x!', '!', 'SHIFT');
        case 'par':
          K('(');
          n.args.forEach((x, k) => {
            if (k) K('+');
            post(x);
            K('x⁻¹', '⁻¹');
          });
          K(')');
          return K('x⁻¹', '⁻¹');
        case 'polar':
          operand(a, P.mul + 0.25);
          K('∠', '∠', 'SHIFT');
          return ms ? msArg(n.args[1]) : operand(n.args[1], P.atom);
        case 'sqrt':
          if (ms) { K('√'); return msArg(a); }
          K('√■', '√(');
          emit(a);
          return EXIT();
        case 'cbrt':
          if (ms) { K('∛', '³√', 'SHIFT'); return msArg(a); }
          K('∛■', '³√(', 'SHIFT');
          emit(a);
          return EXIT();
        case 'root':
          if (ms) { operand(a, P.atom); K('ˣ√', 'ˣ√', 'SHIFT'); return msArg(n.args[1]); }
          K('ˣ√■', 'root(', 'SHIFT');
          emit(a);
          EXIT(',');
          emit(n.args[1]);
          return EXIT();
        case 'exp':
          if (ms) { K('eˣ', 'e^', 'SHIFT'); return msArg(a); }
          K('e■', 'e^(', 'SHIFT');
          emit(a);
          return EXIT();
        case 'pow10':
          if (ms) { K('10ˣ', '10^', 'SHIFT'); return msArg(a); }
          K('10■', '10^(', 'SHIFT');
          emit(a);
          return EXIT();
        case 'ln': case 'log':
          if (ms) { K(n.f); return msArg(a); }
          K(n.f, n.f + '(');
          emit(a);
          return K(')');
        case 'sin': case 'cos': case 'tan': case 'asin': case 'acos': case 'atan': {
          const lab = TRIG[n.f], sh = n.f[0] === 'a' ? 'SHIFT' : null;
          if (ms) { K(lab, lab, sh); return msArg(a); }
          K(lab, lab + '(', sh);
          emit(a);
          return K(')');
        }
        case 'abs': case 'arg':
          throw perr(n.f + '() may only stand alone in a step: write abs(z) or arg(z) as the whole expression');
      }
      throw perr('cannot key ' + n.f);
    }
    emit(ast);
    while (out.length && out[out.length - 1].exit) out.pop(); // nothing follows: = finishes the template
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

  /* ------------------------------------------------------- natural display (fx-991EX) */
  function tex(n) {
    const t = (x, min) => (prec(x) < min || (min === P.post && x.t === 'num' && /e/i.test(x.s)) ? '(' + tex(x) + ')' : tex(x));
    switch (n.t) {
      case 'num': {
        const m = /^(\d*\.?\d*)(?:e([+-]?\d+))?$/i.exec(n.s);
        let mant = m[1][0] === '.' ? '0' + m[1] : m[1];
        if (/\.$/.test(mant)) mant = mant.slice(0, -1);
        return m[2] != null ? mant + ' \\times 10^{' + Number(m[2]) + '}' : mant;
      }
      case 'const': return n.n === 'pi' ? '\\pi' : n.n === 'e' ? '\\text{e}' : '\\text{i}';
      case 'var': return n.n === 'Ans' ? '\\text{Ans}' : n.n;
      case 'neg': return '-' + (n.a.t === 'bin' && (n.a.op === '+' || n.a.op === '-') ? '(' + tex(n.a) + ')' : t(n.a, n.a.t === 'bin' && (n.a.op === '*' || n.a.op === '/') ? P.mul : P.neg));
      case 'bin':
        if (n.op === '^') return t(n.a, P.post) + '^{' + tex(n.b) + '}';
        if (n.op === '+' || n.op === '-') return tex(n.a) + (n.op === '+' ? ' + ' : ' - ') + t(n.b, n.op === '-' ? P.add + 0.5 : P.add);
        if (n.op === '*' && n.b.t === 'const' && n.b.n === 'i' && prec(n.a) >= P.post) return t(n.a, P.mul) + '\\text{i}';
        return t(n.a, P.mul) + (n.op === '*' ? ' \\times ' : ' ÷ ') + t(n.b, n.op === '/' ? P.mul + 0.25 : P.mul);
      case 'fn': {
        const a = n.args[0];
        switch (n.f) {
          case 'sq': return t(a, P.post) + '^{2}';
          case 'cube': return t(a, P.post) + '^{3}';
          case 'inv': return t(a, P.post) + '^{-1}';
          case 'fact': return t(a, P.post) + '!';
          case 'par': return '(' + n.args.map((x) => t(x, P.post) + '^{-1}').join(' + ') + ')^{-1}';
          case 'polar': return t(a, P.mul + 0.25) + '\\angle ' + t(n.args[1], P.atom);
          case 'sqrt': return '\\sqrt{' + tex(a) + '}';
          case 'cbrt': return '∛{' + tex(a) + '}';
          case 'root': return '{}^{' + tex(a) + '}\\sqrt{' + tex(n.args[1]) + '}';
          case 'exp': return '\\text{e}^{' + tex(a) + '}';
          case 'pow10': return '10^{' + tex(a) + '}';
          case 'ln': return '\\ln(' + tex(a) + ')';
          case 'log': return '\\log(' + tex(a) + ')';
          case 'sin': case 'cos': case 'tan': return '\\' + n.f + '(' + tex(a) + ')';
          case 'asin': case 'acos': case 'atan': return '\\' + n.f.slice(1) + '^{-1}(' + tex(a) + ')';
          case 'abs': return '\\text{Abs}(' + tex(a) + ')';
          case 'arg': return '\\text{arg}(' + tex(a) + ')';
        }
      }
    }
    return '';
  }

  /* -------------------------------------------------------------------- plans */
  const MODE = {
    cmplx: { ms: '[MODE] 2', msName: 'CMPLX', ex: '[MENU] {Complex}', exName: 'Complex' },
    eqn: { ms: '[MODE] [MODE] [MODE] 1', msName: 'EQN', ex: '[MENU] {Equation/Func}', exName: 'Equation/Func' },
    base: { ms: '[MODE] [MODE] 3', msName: 'BASE', ex: '[MENU] {Base-N}', exName: 'Base-N' },
  };
  const ANGLE = {
    deg: { ms: '[MODE] {press until Deg Rad Gra shows} 1', ex: '[SHIFT][SETUP] {Angle Unit} {Degree}', ind: 'D' },
    rad: { ms: '[MODE] {press until Deg Rad Gra shows} 2', ex: '[SHIFT][SETUP] {Angle Unit} {Radian}', ind: 'R' },
  };
  const BASES = { bin: 2, oct: 8, dec: 10, hex: 16 };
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
  const numKeys = (v, ms) => {
    const out = [];
    const s = Number.isInteger(v) && Math.abs(v) < 1e10 ? String(Math.abs(v)) : C.n(Math.abs(v), 10);
    if (v < 0) out.push({ k: '(−)', ty: '−' });
    const m = /^(\d*\.?\d*)(?:e([+-]?\d+))?$/i.exec(s);
    out.push({ num: m[1], ty: m[1] });
    if (m[2] != null) {
      out.push({ k: ms ? 'EXP' : '×10ˣ', ty: '' });
      if (Number(m[2]) < 0) out.push({ k: '(−)', ty: '−' });
      out.push({ num: String(Math.abs(Number(m[2]))), ty: '' });
    }
    return out;
  };
  const HEXKEY = { a: 'A', b: 'B', c: 'C', d: 'D', e: 'E', f: 'F' };

  /**
   * Work out a calculation: setup keys, steps with keys for each model, and the values.
   * opts: {unit} — a unit lets the plan add an ENG step that reads the value with a prefix.
   */
  C.plan = function (spec, opts = {}) {
    const S = normSpec(spec);
    if (!S || !S.steps.length) throw perr('no calculation');
    const env = { angle: S.angle || 'deg', Ans: null, exactAns: null, vars: {} };
    const plan = { steps: [], modes: {}, angle: null, value: null };
    // the question's unit belongs to the last calculated step; a step may give its own `unit`
    let lastExpr = -1;
    S.steps.forEach((st, i) => { if (!st.keys && !st.eqn && !st.poly && !st.base) lastExpr = i; });
    let special = null, prevManual = false; // EQN or BASE mode left on by the step before
    S.steps.forEach((st, si) => {
      const step = { label: st.label || '', note: st.note || null, ms: {}, ex: {} };
      const angle = st.angle || S.angle || 'deg';
      env.angle = angle;
      if (st.keys) {
        step.ms.keys = C.parseKeys(st.keys.ms || '');
        step.ex.keys = C.parseKeys(st.keys.ex || '');
        const sh = st.shows || {};
        step.ms.lcd = sh.ms != null ? [].concat(sh.ms) : null;
        step.ex.lcd = sh.ex != null ? [].concat(sh.ex) : null;
        step.manual = true;
      } else if (st.eqn) {
        plan.modes.eqn = true;
        const sol = solveLinear(st.eqn);
        const names = ['x', 'y', 'z', 't'].slice(0, sol.length);
        const find = names.indexOf(st.find || 'x');
        step.values = sol;
        step.value = cx(sol[find < 0 ? 0 : find]);
        step.special = 'eqn';
        ['ms', 'ex'].forEach((md) => {
          const ms = md === 'ms';
          if (!ms && sol.length > 4) throw perr('the fx-991EX solves up to 4 unknowns');
          if (ms && sol.length > 3) throw perr('the fx-115MS solves up to 3 unknowns');
          const k = ms ? C.parseKeys(MODE.eqn.ms + ' {Unknowns?} ' + sol.length, true) : C.parseKeys(MODE.eqn.ex + ' {Simul Equation} {' + sol.length + ' unknowns}', true);
          st.eqn.forEach((row) => row.forEach((v) => { k.push(...numKeys(Number(v), ms)); k.push({ k: '=', ty: '' }); }));
          if (!ms) k.push({ k: '=', ty: '', note: 'solve' });
          step[md].keys = k;
          step[md].readout = sol.map((v, i) => ({ name: names[i] + '=', text: lcdNum(v, md), down: i > 0 }));
        });
      } else if (st.poly) {
        plan.modes.eqn = true;
        const roots = solvePoly(st.poly);
        step.values = roots;
        step.value = roots[Math.max(0, (st.root || 1) - 1)];
        step.special = 'poly';
        ['ms', 'ex'].forEach((md) => {
          const ms = md === 'ms';
          const deg = st.poly.length - 1;
          const k = ms ? C.parseKeys(MODE.eqn.ms + ' [▶] {Degree?} ' + deg, true) : C.parseKeys(MODE.eqn.ex + ' {Polynomial} {' + (deg === 2 ? 'ax²+bx+c' : 'ax³+bx²+cx+d') + '}', true);
          st.poly.forEach((v) => { k.push(...numKeys(Number(v), ms)); k.push({ k: '=', ty: '' }); });
          if (!ms) k.push({ k: '=', ty: '', note: 'solve' });
          step[md].keys = k;
          step[md].readout = roots.map((z, i) => ({
            name: 'x' + (i + 1) + '=',
            text: isReal(z) ? lcdNum(z.re, md) : ms ? lcdNum(z.re, 'ms') : lcdComplex(z, 'ex', 'rect')[0],
            im: ms && !isReal(z) ? lcdNum(z.im, 'ms') + 'i' : null,
            down: i > 0,
          }));
        });
      } else if (st.base) {
        plan.modes.base = true;
        const from = BASES[st.base], to = BASES[st.to || 'dec'];
        if (!from || !to) throw perr('base must be bin, oct, dec or hex');
        const raw = String(st.value).replace(/[\s_]/g, '');
        const v = parseInt(raw, from);
        if (!isFinite(v) || v.toString(from).toLowerCase() !== raw.replace(/^0+(?=.)/, '').toLowerCase()) throw perr('"' + st.value + '" is not a ' + st.base + ' number');
        // Words: 10 binary digits on the fx-115MS (−512 to 511), 32 bits on the fx-991EX. A pattern with the top
        // bit set is a negative number in two's complement, and a negative number shows as its pattern.
        const WORD = { ms: { bin: 1024, oct: Math.pow(2, 30), hex: Math.pow(2, 32) }, ex: { bin: Math.pow(2, 32), oct: Math.pow(2, 32), hex: Math.pow(2, 32) } };
        const POS = { ms: { bin: 511, oct: 0x1fffffff, hex: 0x7fffffff, dec: 2147483647 }, ex: { bin: 2147483647, oct: 2147483647, hex: 2147483647, dec: 2147483647 } };
        const LOW = { ms: { bin: -512, oct: -0x20000000, hex: -0x80000000, dec: -2147483648 }, ex: { bin: -2147483648, oct: -2147483648, hex: -2147483648, dec: -2147483648 } };
        const tob = st.to || 'dec';
        const signed = (md) => (v >= 0 && st.base !== 'dec' && v > POS[md][st.base] && v < WORD[md][st.base] ? v - WORD[md][st.base] : v);
        const fits = (md) => {
          const sv = signed(md);
          if (st.base !== 'dec' ? v >= WORD[md][st.base] : sv > POS[md].dec || sv < LOW[md].dec) return false;
          return sv <= POS[md][tob] && sv >= LOW[md][tob];
        };
        const outOf = (md) => { const sv = signed(md); return (sv < 0 && to !== 10 ? (sv + WORD[md][tob]).toString(to) : sv.toString(to)).toUpperCase(); };
        const ok = { ms: fits('ms'), ex: fits('ex') };
        const outStr = outOf(ok.ex || !ok.ms ? 'ex' : 'ms');
        step.value = cx(signed(ok.ex || !ok.ms ? 'ex' : 'ms'));
        step.text = outStr;
        step.texts = ['ms', 'ex'].filter((md) => ok[md]).map(outOf);
        // the digits shown, read as a decimal number (BCD read in HEX), and each model's value count as results too
        step.nums = ['ms', 'ex'].filter((md) => ok[md]).map(signed).concat(step.texts.filter((t) => /^\d+$/.test(t)).map(Number));
        step.special = 'base';
        ['ms', 'ex'].forEach((md) => {
          const ms = md === 'ms';
          // the mode itself is set once, in the setup lines above the steps
          const k = C.parseKeys('[' + st.base.toUpperCase() + ']', true);
          if (v < 0) k.push(...C.parseKeys(ms ? '[LOGIC] {Neg}' : '[OPTN] {Neg}', true));
          raw.replace(/^-/, '').split('').forEach((ch) => {
            if (HEXKEY[ch.toLowerCase()]) k.push({ k: HEXKEY[ch.toLowerCase()], ty: ch.toUpperCase(), hex: true });
            else if (k.length && k[k.length - 1].num != null) k[k.length - 1].num += ch;
            else k.push({ num: ch, ty: ch });
          });
          k.push({ k: '=', ty: '' });
          k.push({ k: tob.toUpperCase(), ty: '' });
          step[md].keys = k;
          step[md].lcd = [outOf(md).replace(/^-/, '−')];
          if (!ok[md]) {
            step[md].warn = ms && (tob === 'bin' || st.base === 'bin')
              ? 'Too big for binary on the fx-115MS: it shows 10 binary digits (−512 to 511). Convert in two parts, or use HEX: each hex digit is four bits.'
              : 'Outside this calculator’s number range.';
            step[md].lcd = ['Math ERROR'];
          }
        });
      } else {
        // an expression
        let src = String(st.expr);
        let ast = C.parse(src);
        // after EQN / BASE the calculator must go back to normal calculations, and Ans does not hold the roots
        const leave = special && !prevManual;
        if (special === 'eqn' && has(ast, (x) => x.t === 'var' && x.n === 'Ans'))
          throw perr('Ans does not hold an equation root on the calculators: type the root (or the rounded value) in the next step');
        if (special) plan.modes.left = special;
        let show = st.show || null, pick = null;
        if (ast.t === 'fn' && (ast.f === 'abs' || ast.f === 'arg')) { pick = ast.f; show = 'polar'; ast = ast.args[0]; }
        const complex = has(ast, (x) => (x.t === 'const' && x.n === 'i') || (x.t === 'fn' && x.f === 'polar'));
        if (complex || show) plan.modes.cmplx = true;
        if (has(ast, (x) => x.t === 'fn' && (TRIG[x.f] || x.f === 'polar')) || pick === 'arg' || show === 'polar') plan.angle = angle;
        const z = C.evaluate(ast, env);
        step.ast = ast;
        step.value = pick === 'abs' ? cx(Math.hypot(z.re, z.im)) : pick === 'arg' ? cx(fromRad(Math.atan2(z.im, z.re), angle)) : z;
        step.complex = z;
        step.show = show;
        step.pick = pick;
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
        step.vs = vs;
        step.noRead = st.eng === false;
        if (st.round && isReal(z)) {
          const raw = z.re, tiny = 1e-9 * Math.max(1, Math.abs(raw));
          const r = st.round === 'up' ? Math.ceil(raw - tiny) : st.round === 'down' ? Math.floor(raw + tiny) : Math.round(raw);
          step.raw = step.value;
          step.value = cx(r);
          step.rounded = { how: st.round, v: r };
        }
        const ex = exact(ast, env);
        ['ms', 'ex'].forEach((md) => {
          const keys = C.keys(ast, md);
          if (leave) keys.unshift(...C.parseKeys(md === 'ms' ? '[MODE] 1' : '[MENU] {Calculate}', true));
          if (show === 'polar') {
            if (md === 'ms') keys.push({ k: '▶r∠θ', ty: '', sh: 'SHIFT' });
            else keys.push({ k: 'OPTN', ty: '' }, { chip: '▶r∠θ', ty: '' });
          } else if (show === 'rect' && complex) {
            if (md === 'ms') keys.push({ k: '▶a+bi', ty: '', sh: 'SHIFT' });
            else keys.push({ k: 'OPTN', ty: '' }, { chip: '▶a+bi', ty: '' });
          }
          keys.push({ k: '=', ty: '' });
          step[md].keys = keys;
          step[md].typed = keys.map((t) => t.ty || '').join('');
          if (plan.modes.cmplx && (complex || show)) {
            step[md].lcd = lcdComplex(z, md, show === 'polar' ? 'polar' : 'rect', angle);
            if (md === 'ms') step[md].reim = true;
          } else {
            const v = z.re;
            const form = md === 'ex' ? exForm(ex) : null;
            if (form === 'frac') step[md].lcd = ['$' + (ex.num < 0n ? '-' : '') + '\\frac{' + babs(ex.num) + '}{' + ex.den + '}$'];
            else if (form === 'pi') {
              const nn = babs(ex.num), sgn = ex.num < 0n ? '-' : '', top = (nn === 1n ? '' : String(nn)) + '\\pi';
              step[md].lcd = ['$' + sgn + (ex.den === 1n ? top : '\\frac{' + top + '}{' + ex.den + '}') + '$'];
            } else step[md].lcd = [lcdNum(v, md)];
            if (form === 'frac' || form === 'pi') step[md].sd = lcdNum(v, md);
            else if (md === 'ex' && has(ast, (x) => x.t === 'fn' && (x.f === 'sqrt' || x.f === 'cbrt' || x.f === 'root'))) step[md].sdMaybe = true;
            const wantEng = (st.eng === true && C.digits(v, 'eng').e !== C.digits(v).e) || (st.eng !== false && !st.round && prefixable(unit) && vs === 1 && isFinite(v) && v !== 0 && (Math.abs(v) < 1 || Math.abs(v) >= 1000) && C.digits(v, 'eng').e !== C.digits(v).e);
            if (wantEng) step[md].eng = lcdNum(v, md, 'eng');
          }
          if (md === 'ex') step.tex = tex(ast);
        });
        env.exactAns = exForm(ex) ? ex : null; // a decimal on the display is a decimal in Ans
      }
      if (st.store) {
        if (!/^[A-FXYM]$/.test(st.store)) throw perr('store in A–F, X, Y or M');
        ['ms', 'ex'].forEach((md) => step[md].keys && step[md].keys.push({ k: 'STO', ty: '', sh: 'SHIFT' }, { k: st.store, ty: '', store: true }));
        const sv = step.raw || step.value;
        if (sv) env.vars[st.store] = isReal(sv) ? sv.re : sv;
      }
      // the calculator keeps the unrounded result in Ans
      const av = step.raw || step.value;
      if (av) env.Ans = isReal(av) ? av.re : av;
      if (step.value) { plan.value = step.value; plan.nums = step.nums || null; }
      if (step.text != null) { plan.text = step.text; plan.texts = step.texts || [step.text]; }
      if (st.eqn || st.poly) special = 'eqn';
      else if (st.base) special = 'base';
      else if (!st.keys) special = null;
      prevManual = !!st.keys;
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
  const LONG = { SHIFT: 1, ALPHA: 1, MODE: 1, MENU: 1, OPTN: 1, CALC: 1, SOLVE: 1, SETUP: 1, RESET: 1 };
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
  function lcdSpan(text, model) {
    return h('span.calc-lcd.calc-lcd-' + model, { html: lcdHTML(text) });
  }
  /** Reading of a value with its unit: 2.553191489×10⁻³ with unit mA -> "2.553 mA". */
  function reading(v, unit) {
    if (!prefixable(unit)) return '';
    const sc = U.unitScale(unit);
    return U.fmt(v, sc ? sc.base : unit, { notation: 'engineering', digits: 4 });
  }
  function stepHTML(step, md, opts) {
    const S = step[md];
    const li = h('li.calc-step');
    if (step.label) li.appendChild(h('div.calc-label', { html: EL.inline(step.label) }));
    const note = step.note && (typeof step.note === 'string' ? step.note : step.note[md]);
    li.appendChild(keyRow(S.keys || []));
    const out = h('div.calc-out');
    if (S.readout) {
      S.readout.forEach((r, i) => {
        if (r.down) out.appendChild(h('span.calc-then', { html: keycap({ k: '▼' }) }));
        out.appendChild(lcdSpan(r.name + ' ' + r.text, md));
        if (r.im) {
          out.appendChild(h('span.calc-then', { html: keycap({ k: 'Re⇔Im', sh: 'SHIFT' }) }));
          out.appendChild(lcdSpan(r.name + ' ' + r.im, md));
        }
      });
    } else if (S.lcd) {
      if (md === 'ms' && S.reim && S.lcd.length > 1) {
        out.appendChild(lcdSpan(S.lcd[0], md));
        out.appendChild(h('span.calc-then', { html: keycap({ k: 'Re⇔Im', sh: 'SHIFT' }) }));
        out.appendChild(lcdSpan(S.lcd[1], md));
        out.appendChild(h('span.calc-then.muted.small', step.show === 'polar' ? '(first r, then the angle θ)' : '(first the real part, then the imaginary part)'));
      } else S.lcd.forEach((l) => out.appendChild(lcdSpan(l, md)));
      if (S.sd) { out.appendChild(h('span.calc-then', { html: keycap({ k: 'S⇔D' }) })); out.appendChild(lcdSpan(S.sd, md)); }
      if (S.eng) { out.appendChild(h('span.calc-then', { html: keycap({ k: 'ENG' }) })); out.appendChild(lcdSpan(S.eng, md)); }
      if (step.rounded) {
        const how = step.rounded.how === 'up' ? 'round up' : step.rounded.how === 'down' ? 'round down' : 'round';
        out.appendChild(h('span.calc-read', { html: esc(how) + ' → <b>' + esc(String(step.rounded.v)) + '</b>' }));
      } else if (step.unit && !step.noRead && step.value && isReal(step.value) && !step.manual && step.special !== 'base') {
        const r = reading(step.value.re * (step.vs || 1), step.unit);
        if (r && (S.eng || S.sd || opts.showReading)) out.appendChild(h('span.calc-read', '= ' + r));
      }
    }
    if (out.childNodes.length) li.appendChild(out);
    if (S.sdMaybe) li.appendChild(h('p.calc-note', { html: 'If the answer shows a √, press ' + keycap({ k: 'S⇔D' }) + ' for the decimal.' }));
    if (S.warn) li.appendChild(h('p.calc-note.calc-warn', S.warn));
    if (note) li.appendChild(h('p.calc-note', { html: EL.inline(note) }));
    return li;
  }
  function setupHTML(plan, md) {
    const lines = [];
    const M = plan.modes;
    const name = md === 'ms' ? 'msName' : 'exName';
    if (M.cmplx) lines.push(['Mode: ' + MODE.cmplx[name], MODE.cmplx[md]]);
    if (M.base) lines.push(['Mode: ' + MODE.base[name], MODE.base[md]]);
    if (plan.angle) lines.push([(plan.angle === 'rad' ? 'Radians' : 'Degrees') + ' (' + ANGLE[plan.angle].ind + ' at the top of the display)', ANGLE[plan.angle][md]]);
    if (!lines.length) return null;
    const box = h('div.calc-setup');
    lines.forEach(([label, keys]) => box.appendChild(h('div.calc-setup-row', h('span.calc-setup-label', label + ':'), keyRow(C.parseKeys(keys)))));
    if (M.cmplx || M.base) box.appendChild(h('p.calc-note', { html: 'Afterwards ' + (md === 'ms' ? keycap({ k: 'MODE' }) + ' 1 (COMP)' : keycap({ k: 'MENU' }) + ' ' + keycap({ chip: 'Calculate' })) + ' takes you back to normal calculations.' }));
    return box;
  }

  /** The screen above each column, which the Play button animates. */
  function screen(md) {
    const el = h('div.calc-screen.calc-screen-' + md, { 'aria-hidden': 'true' },
      h('div.cs-ind'), h('div.cs-in'), h('div.cs-out'));
    return el;
  }
  function showFinal(scr, plan, md) {
    const last = plan.steps[plan.steps.length - 1];
    const S = last[md];
    scr.querySelector('.cs-ind').textContent = indicators(plan, md);
    const inEl = scr.querySelector('.cs-in'), outEl = scr.querySelector('.cs-out');
    if (md === 'ex' && last.tex) inEl.innerHTML = EL.fx(last.tex);
    else inEl.textContent = S.typed || '';
    const v = S.readout ? S.readout[0].name + ' ' + S.readout[0].text : S.lcd ? S.lcd[0] : '';
    outEl.innerHTML = lcdHTML(v);
  }
  function indicators(plan, md) {
    const a = [];
    if (plan.modes.cmplx) a.push(md === 'ms' ? 'CMPLX' : 'ℂ');
    const last = plan.steps[plan.steps.length - 1];
    const ended = last && !last.special && !last.manual && plan.modes.left; // back in normal calculations
    if (plan.modes.eqn && !ended) a.push(md === 'ms' ? 'EQN' : '');
    if (plan.modes.base && !ended) a.push(md === 'ms' ? 'BASE' : '');
    a.push(plan.angle === 'rad' ? 'R' : 'D');
    if (md === 'ex') a.push('Math');
    return a.filter(Boolean).join('  ');
  }
  function play(col, scr, plan, md) {
    if (col._timer) clearTimeout(col._timer);
    const speed = Number(EL.settings.get('animSpeed')) || 1;
    const dt = 520 / speed;
    const keysEls = Array.from(col.querySelectorAll('.calc-step'));
    const seq = [];
    plan.steps.forEach((st, si) => (st[md].keys || []).forEach((t, ki) => seq.push({ si, ki, t })));
    const inEl = scr.querySelector('.cs-in'), outEl = scr.querySelector('.cs-out');
    let typed = '', k = 0;
    inEl.textContent = '';
    outEl.textContent = md === 'ms' ? '0.' : '0';
    const tick = () => {
      col.querySelectorAll('.kc-wrap.on').forEach((e) => e.classList.remove('on'));
      if (k >= seq.length) { col._timer = null; showFinal(scr, plan, md); return; }
      const { si, ki, t } = seq[k++];
      const wrapEl = keysEls[si] && keysEls[si].querySelectorAll('.calc-keys')[0];
      const kEl = wrapEl && wrapEl.querySelector('.kc-wrap[data-i="' + ki + '"]');
      if (kEl) kEl.classList.add('on');
      const step = plan.steps[si];
      if (t.k === '=' && !step.manual && !step.special) {
        if (md === 'ex' && step.tex) inEl.innerHTML = EL.fx(step.tex);
        outEl.innerHTML = lcdHTML(step[md].lcd ? step[md].lcd[0] : '');
        typed = '';
      } else if (t.k === '=' && step.special && ki === step[md].keys.length - 1) {
        const r = step[md].readout ? step[md].readout[0] : null;
        outEl.innerHTML = lcdHTML(r ? r.name + ' ' + r.text : step[md].lcd ? step[md].lcd[0] : '');
      } else if (t.ty) {
        if (!typed) outEl.textContent = '';
        typed += t.ty;
        inEl.textContent = typed;
      }
      col._timer = setTimeout(tick, t.k === '=' ? dt * 2.2 : dt);
    };
    tick();
  }

  /** Which calculator(s) the learner wants: 'both' | 'ms' | 'ex' | 'off'. */
  C.choice = () => EL.settings.get('calculator') || 'both';
  C.enabled = () => C.choice() !== 'off';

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
    const head = h('div.calc-head', h('span.calc-title', { html: EL.icon('calc') + '<span>' + EL.inline(opts.title || 'On your calculator') + '</span>' }));
    const seg = EL.ui.segmented({
      label: '',
      options: [['ms', 'fx-115MS'], ['ex', 'fx-991EX'], ['both', 'Both']],
      value: C.choice() === 'off' ? 'both' : C.choice(),
      onChange: (v) => EL.settings.set('calculator', v),
    });
    seg.classList.add('calc-seg');
    head.appendChild(seg);
    box.appendChild(head);
    if (opts.caption) box.appendChild(h('div.calc-caption.prose', { html: EL.md(opts.caption) }));
    const cols = h('div.calc-cols');
    ['ms', 'ex'].forEach((md) => {
      const col = h('section.calc-col', { 'data-model': md });
      const M = C.MODELS[md];
      col.appendChild(h('h5.calc-name', h('b', M.name), h('span.muted', ' ' + M.blurb)));
      const scr = screen(md);
      col.appendChild(scr);
      const setup = setupHTML(plan, md);
      if (setup) col.appendChild(setup);
      const ol = h('ol.calc-steps' + (plan.steps.length > 1 ? '.many' : ''));
      plan.steps.forEach((st) => ol.appendChild(stepHTML(st, md, opts)));
      col.appendChild(ol);
      const pb = EL.ui.button('Play the keys', () => play(col, scr, plan, md), 'small ghost', 'play');
      col.appendChild(h('div.calc-play', pb));
      showFinal(scr, plan, md);
      cols.appendChild(col);
    });
    box.appendChild(cols);
    box._sync = () => {
      const c = C.choice() === 'off' ? 'both' : C.choice();
      box.dataset.show = c;
      seg.set(c);
    };
    box._sync();
    return box;
  };

  EL.on('settings', () => document.querySelectorAll('.calc-box').forEach((b) => b._sync && b._sync()));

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
