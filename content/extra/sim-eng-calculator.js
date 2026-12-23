/* Extra Materials — tool: the engineering calculator.
 *
 * A programmable calculator for electronics work. Values go in the way they are written on a part:
 * a number, then SHIFT and the digit key that carries the metric prefix (7 T, 8 G, 9 M, 4 k, 5 m, 6 µ,
 * 1 n, 2 p, 3 f), or the prefix letter typed straight after the number (4.7k, 100n, 2.2u, 4k7).
 * The keyboard's Shift key is the same SHIFT: tap it by itself, then press the digit. Held down with
 * another key it stays an ordinary Shift, so * ( ) % ^ and capital letters still type as usual.
 * Results read with a prefix too (SI), or in engineering, scientific or plain notation.
 *
 * On screen there is only the calculator: number pad with prefixes, trig, logs and powers, complex
 * numbers (j, ∠, rectangular or polar results), the parallel operator ∥ and decibels. Two small
 * buttons on its case switch between light and dark (light to start with, whatever the site theme)
 * and open the Menu panel: history tape, variables, constants, the function list, programs and help.
 * Programs are named formulas of one or more steps that become new functions, e.g.
 * divider(vin, r1, r2). if( ), sigma( ), integ( ), deriv( ) and solve( ) cover decisions, sums and
 * calculus; E-series values and number bases are functions too.
 *
 * The file has three parts: the engine (tokens → tree → value, no eval and no DOM), the number
 * formatter, and the interface. Settings, variables, programs and history are kept in this browser
 * (EL.store 'engCalc'). Styles: css/extra.css (.egc-…). The engine also loads in node
 * (module.exports) and the tool mounts without the site (window.EngCalc.mount(element)).
 */
(function () {
  'use strict';
  const EL = typeof window !== 'undefined' && window.EL ? window.EL : null;
  let count = 0;

  /* =====================================================================================
   * 1. Engine
   * ===================================================================================== */
  const PEXP = { f: -15, p: -12, n: -9, u: -6, 'µ': -6, 'μ': -6, m: -3, k: 3, K: 3, M: 6, G: 9, T: 12 };
  const SI = { '-15': 'f', '-12': 'p', '-9': 'n', '-6': 'µ', '-3': 'm', 0: '', 3: 'k', 6: 'M', 9: 'G', 12: 'T' };
  const RESERVED = { pi: 1, e: 1, j: 1, Ans: 1, ans: 1 };
  const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;

  class CalcError extends Error {}
  const fail = (msg) => { throw new CalcError(msg); };

  /* ---------- complex numbers: every value is {r, i} ---------- */
  const C = (r, i) => ({ r: r, i: i || 0 });
  // a sum that cancels to within rounding noise of its terms is 0: 0.1 + 0.2 − 0.3 gives 0, not 5.5e-17
  const sumPart = (x, y) => { const s = x + y; return Math.abs(s) < 1e-15 * Math.max(Math.abs(x), Math.abs(y)) ? 0 : s; };
  const cadd = (a, b) => C(sumPart(a.r, b.r), sumPart(a.i, b.i));
  const csub = (a, b) => C(sumPart(a.r, -b.r), sumPart(a.i, -b.i));
  const cmul = (a, b) => (a.i === 0 && b.i === 0 ? C(a.r * b.r) : C(a.r * b.r - a.i * b.i, a.r * b.i + a.i * b.r));
  const cabs = (z) => (z.i === 0 ? Math.abs(z.r) : Math.hypot(z.r, z.i));
  const carg = (z) => Math.atan2(z.i, z.r);
  const isZero = (z) => z.r === 0 && z.i === 0;
  function cdiv(a, b) {
    if (isZero(b)) fail('Division by zero');
    if (b.i === 0) return C(a.r / b.r, a.i / b.r);
    const d = b.r * b.r + b.i * b.i;
    if (isFinite(d) && d > 1e-290) return C((a.r * b.r + a.i * b.i) / d, (a.i * b.r - a.r * b.i) / d);
    // |b|² is out of range: scale by the larger part of b instead (Smith's method)
    if (Math.abs(b.r) >= Math.abs(b.i)) { const t = b.i / b.r, s = b.r + b.i * t; return C((a.r + a.i * t) / s, (a.i - a.r * t) / s); }
    const t = b.r / b.i, s = b.r * t + b.i;
    return C((a.r * t + a.i) / s, (a.i * t - a.r) / s);
  }
  // sin(30°) is 0.5, not 0.49999999999999994: a result within rounding of a short decimal is that decimal. Others keep every digit.
  const snap = (v) => { const r = Number(v.toPrecision(15)); return Number(r.toPrecision(12)) === r ? r : v; };
  /** [sin, cos] of a real angle in radians. Next to a multiple of π/2 the rounding of the angle itself is all that is left: that is 0. */
  function sinCosRad(x) {
    const s = Math.sin(x), c = Math.cos(x), noise = Math.min(9e-16 * Math.abs(x), 1e-6); // sin(1Mπ) is 0; an angle of 1E25 has no 0 to find
    return [Math.abs(s) <= noise ? 0 : s, Math.abs(c) <= noise ? 0 : c];
  }
  /** [sin, cos] of a real angle in the unit in use. Degrees are brought into one turn first, which is exact, so sin(180) and
   * cos(90) are 0 and sin(3600030) is sin(30). */
  function sinCos(x, env) {
    if (env.angle !== 'deg') return sinCosRad(x);
    const d = x % 360;
    if (d % 90 === 0) { const q = (((d / 90) % 4) + 4) % 4; return [[0, 1, 0, -1][q], [1, 0, -1, 0][q]]; }
    return sinCosRad((d * Math.PI) / 180);
  }
  const cexp = (z) => { if (z.i === 0) return C(Math.exp(z.r)); const sc = sinCosRad(z.i), m = Math.exp(z.r); return C(m * snap(sc[1]), m * snap(sc[0])); };
  function cln(z) {
    if (isZero(z)) fail('The log of 0 is undefined');
    return z.i === 0 && z.r > 0 ? C(Math.log(z.r)) : C(Math.log(cabs(z)), carg(z));
  }
  function csqrt(z) {
    if (z.i === 0) return z.r >= 0 ? C(Math.sqrt(z.r)) : C(0, Math.sqrt(-z.r));
    const m = cabs(z);
    return C(Math.sqrt((m + z.r) / 2), (z.i < 0 ? -1 : 1) * Math.sqrt((m - z.r) / 2));
  }
  function cpow(a, b) {
    if (b.i === 0) {
      if (a.i === 0 && (a.r >= 0 || Number.isInteger(b.r))) {
        if (a.r === 0 && b.r < 0) fail('Division by zero');
        return C(Math.pow(a.r, b.r));
      }
      if (Number.isInteger(b.r) && Math.abs(b.r) <= 64) { // exact repeated multiplication for small whole powers
        let out = C(1), base = a, n = Math.abs(b.r);
        while (n) { if (n & 1) out = cmul(out, base); base = cmul(base, base); n >>= 1; }
        return b.r < 0 ? cdiv(C(1), out) : out;
      }
    }
    if (isZero(a)) { if (b.r > 0) return C(0); fail('0 to this power is undefined'); }
    return cexp(cmul(b, cln(a)));
  }
  function par(list) { // parallel combination: 1 / (1/a + 1/b + …); a short circuit wins
    let sum = C(0);
    for (let k = 0; k < list.length; k++) { if (isZero(list[k])) return C(0); sum = cadd(sum, cdiv(C(1), list[k])); }
    return cdiv(C(1), sum);
  }

  /* ---------- helpers for the function table ---------- */
  const R = (z, name) => { // a real argument, or an error naming the function
    if (z.i !== 0 && Math.abs(z.i) > 1e-12 * Math.abs(z.r)) fail(name + ' needs a real number');
    return z.r;
  };
  const INT = (x, name) => { if (!Number.isInteger(x)) fail(name + ' needs whole numbers'); return x; };
  const U32 = (z, name) => {
    const x = R(z, name);
    if (!Number.isInteger(x) || x < 0 || x > 0xffffffff) fail(name + ' needs whole numbers from 0 to 4294967295');
    return x;
  };
  const toRad = (x, env) => (env.angle === 'deg' ? (x * Math.PI) / 180 : x);
  const fromRad = (x, env) => (env.angle === 'deg' ? (x * 180) / Math.PI : x);
  const polar = (mag, ang, env) => { const sc = sinCos(ang, env); return C(mag * snap(sc[1]), mag * snap(sc[0])); };

  const LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function gamma(x) { // Lanczos approximation
    if (x > 172) return Infinity;
    if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x));
    x -= 1;
    let a = LG[0];
    const t = x + 7.5;
    for (let k = 1; k < 9; k++) a += LG[k] / (x + k);
    return Math.sqrt(2 * Math.PI) * Math.pow(t, x + 0.5) * Math.exp(-t) * a;
  }
  function factorial(x) {
    if (Number.isInteger(x)) {
      if (x < 0) fail('Factorial needs 0 or a positive number');
      if (x > 170) return Infinity;
      let p = 1;
      for (let k = 2; k <= x; k++) p *= k;
      return p;
    }
    return gamma(x + 1);
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; }
  function choose(n, r, ordered) {
    INT(n, 'nCr'); INT(r, 'nCr');
    if (n < 0 || r < 0 || r > n) fail('Needs 0 ≤ r ≤ n');
    let p = 1;
    if (ordered) { for (let k = 0; k < r; k++) p *= n - k; return p; }
    r = Math.min(r, n - r);
    for (let k = 1; k <= r; k++) p = (p * (n - r + k)) / k;
    return Math.round(p);
  }

  /* Preferred values. E6 to E24 are the historical lists; E48 and E96 follow the formula. */
  const ESER = {
    e6: [1, 1.5, 2.2, 3.3, 4.7, 6.8],
    e12: [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2],
    e24: [1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1],
    e48: Array.from({ length: 48 }, (_, k) => Math.round(100 * Math.pow(10, k / 48)) / 100),
    e96: Array.from({ length: 96 }, (_, k) => Math.round(100 * Math.pow(10, k / 96)) / 100),
  };
  function nearestE(x, name) {
    if (!(x > 0) || !isFinite(x)) fail(name + ' needs a positive value');
    let dec = Math.floor(Math.log10(x));
    let norm = x / Math.pow(10, dec);
    if (norm >= 10) { norm /= 10; dec++; }
    if (norm < 1) { norm *= 10; dec--; }
    let best = 10, err = Math.abs(10 - norm);
    ESER[name].forEach((v) => { const d = Math.abs(v - norm); if (d < err - 1e-12) { best = v; err = d; } });
    return Number(best + 'e' + dec);
  }

  /* ---------- built-in functions: FN[name] = {n: argument count or [min, max], f(args, env)} ---------- */
  const FN = Object.create(null);
  const def = (names, n, f) => names.split(' ').forEach((nm) => { FN[nm] = { n: n, f: f }; });
  const reals = (name, n, f) => def(name, n, (a) => C(f.apply(null, a.map((z) => R(z, name)))));
  const MANY = [1, Infinity];

  // a complex angle follows the angle unit too: both of its parts are in degrees when DEG is on
  def('sin', 1, (a, env) => { const z = a[0]; if (z.i === 0) return C(snap(sinCos(z.r, env)[0])); const sc = sinCos(z.r, env), y = toRad(z.i, env); return C(sc[0] * Math.cosh(y), sc[1] * Math.sinh(y)); });
  def('cos', 1, (a, env) => { const z = a[0]; if (z.i === 0) return C(snap(sinCos(z.r, env)[1])); const sc = sinCos(z.r, env), y = toRad(z.i, env); return C(sc[1] * Math.cosh(y), -sc[0] * Math.sinh(y)); });
  def('tan', 1, (a, env) => {
    const z = a[0];
    if (z.i !== 0) return cdiv(FN.sin.f(a, env), FN.cos.f(a, env));
    const sc = sinCos(z.r, env);
    if (sc[1] === 0) fail('tan is undefined at this angle');
    return C(snap(sc[0] / sc[1]));
  });
  const arc = (name, f) => def(name, 1, (a, env) => {
    const x = R(a[0], name);
    if (x < -1 || x > 1) fail(name + ' needs a value from −1 to 1');
    return C(snap(fromRad(f(x), env)));
  });
  arc('asin', Math.asin);
  arc('acos', Math.acos);
  def('atan', 1, (a, env) => C(snap(fromRad(Math.atan(R(a[0], 'atan')), env))));
  def('atan2', 2, (a, env) => C(snap(fromRad(Math.atan2(R(a[0], 'atan2'), R(a[1], 'atan2')), env))));
  ['sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh', 'floor', 'ceil', 'trunc', 'sign', 'cbrt'].forEach((nm) => reals(nm, 1, Math[nm]));
  reals('deg', 1, (x) => (x * 180) / Math.PI);
  reals('rad', 1, (x) => (x * Math.PI) / 180);

  def('exp', 1, (a) => cexp(a[0]));
  def('ln', 1, (a) => cln(a[0]));
  const log10 = (z) => (z.i === 0 && z.r > 0 ? C(Math.log10(z.r)) : cdiv(cln(z), C(Math.LN10)));
  def('log', [1, 2], (a) => (a.length === 2 ? cdiv(cln(a[0]), cln(a[1])) : log10(a[0])));
  def('log10', 1, (a) => log10(a[0]));
  def('log2', 1, (a) => (a[0].i === 0 && a[0].r > 0 ? C(Math.log2(a[0].r)) : cdiv(cln(a[0]), C(Math.LN2))));
  def('sqrt', 1, (a) => csqrt(a[0]));
  def('root', 2, (a) => {
    const x = R(a[0], 'root'), n = R(a[1], 'root');
    if (n === 0) fail('root needs a degree other than 0');
    if (x < 0 && Number.isInteger(n) && n % 2 !== 0) return C(-Math.pow(-x, 1 / n));
    return cpow(C(x), C(1 / n));
  });
  def('abs', 1, (a) => C(cabs(a[0])));
  def('arg', 1, (a, env) => C(snap(fromRad(carg(a[0]), env))));
  def('conj', 1, (a) => C(a[0].r, -a[0].i));
  def('re', 1, (a) => C(a[0].r));
  def('im', 1, (a) => C(a[0].i));
  def('polar', 2, (a, env) => polar(R(a[0], 'polar'), R(a[1], 'polar'), env));

  def('round', [1, 2], (a) => {
    const x = R(a[0], 'round'), d = a.length > 1 ? INT(R(a[1], 'round'), 'round') : 0;
    if (!isFinite(x) || x === 0) return C(x);
    // on the decimal digits of the number, so that round(1.005, 2) is 1.01; a half goes away from zero: round(−2.5) is −3
    const s = Math.abs(x).toExponential().split('e');
    const whole = Math.round(Number(s[0] + 'e' + (Number(s[1]) + d)));
    if (!isFinite(whole)) return C(x); // more places than the number has
    if (whole === 0) return C(0);
    const t = whole.toExponential().split('e');
    return C((x < 0 ? -1 : 1) * Number(t[0] + 'e' + (Number(t[1]) - d)));
  });
  def('min', MANY, (a) => C(Math.min.apply(null, a.map((z) => R(z, 'min')))));
  def('max', MANY, (a) => C(Math.max.apply(null, a.map((z) => R(z, 'max')))));
  def('sum', MANY, (a) => a.reduce(cadd, C(0)));
  def('avg mean', MANY, (a) => cdiv(a.reduce(cadd, C(0)), C(a.length)));
  def('rms', MANY, (a) => C(Math.sqrt(a.reduce((s, z) => s + Math.pow(R(z, 'rms'), 2), 0) / a.length)));
  def('hypot', MANY, (a) => C(Math.hypot.apply(null, a.map((z) => R(z, 'hypot')))));
  reals('mod', 2, (x, y) => { if (y === 0) fail('Division by zero'); return x - y * Math.floor(x / y); });
  reals('gcd', 2, (x, y) => gcd(INT(x, 'gcd'), INT(y, 'gcd')));
  reals('lcm', 2, (x, y) => { INT(x, 'lcm'); INT(y, 'lcm'); return x === 0 || y === 0 ? 0 : Math.abs(x * y) / gcd(x, y); });
  reals('fact', 1, factorial);
  reals('gamma', 1, gamma);
  reals('nCr', 2, (n, r) => choose(n, r, false));
  reals('nPr', 2, (n, r) => choose(n, r, true));
  def('rand', 0, () => C(Math.random()));

  def('par', MANY, (a) => par(a));
  def('db', 1, (a) => { const m = cabs(a[0]); if (m === 0) fail('The log of 0 is undefined'); return C(20 * Math.log10(m)); });
  reals('dbp', 1, (x) => { if (x <= 0) fail('dbp needs a positive ratio'); return 10 * Math.log10(x); });
  reals('undb', 1, (x) => Math.pow(10, x / 20));
  reals('undbp', 1, (x) => Math.pow(10, x / 10));
  reals('dbm', 1, (x) => { if (x <= 0) fail('dbm needs a positive power'); return 10 * Math.log10(x / 1e-3); });
  reals('undbm', 1, (x) => 1e-3 * Math.pow(10, x / 10));
  Object.keys(ESER).forEach((nm) => reals(nm, 1, (x) => nearestE(x, nm)));

  def('and', [2, Infinity], (a) => C(a.map((z) => U32(z, 'and')).reduce((p, q) => (p & q) >>> 0)));
  def('or', [2, Infinity], (a) => C(a.map((z) => U32(z, 'or')).reduce((p, q) => (p | q) >>> 0)));
  def('xor', [2, Infinity], (a) => C(a.map((z) => U32(z, 'xor')).reduce((p, q) => (p ^ q) >>> 0)));
  def('not', 1, (a) => C(~U32(a[0], 'not') >>> 0));
  const shiftBy = (z, name) => { const n = R(z, name); if (!Number.isInteger(n) || n < 0 || n > 31) fail(name + ' shifts by 0 to 31 places'); return n; };
  def('shl', 2, (a) => C((U32(a[0], 'shl') << shiftBy(a[1], 'shl')) >>> 0));
  def('shr', 2, (a) => C(U32(a[0], 'shr') >>> shiftBy(a[1], 'shr')));

  /* Statistics: sample and population standard deviation, and the least-squares line through (x, y) pairs. */
  const spread = (name, a, sample) => {
    const v = a.map((z) => R(z, name));
    if (v.length < (sample ? 2 : 1)) fail(name + ' needs at least ' + (sample ? 'two values' : 'one value'));
    const m = v.reduce((p, q) => p + q, 0) / v.length;
    return Math.sqrt(v.reduce((p, q) => p + (q - m) * (q - m), 0) / (v.length - (sample ? 1 : 0)));
  };
  def('sd', MANY, (a) => C(spread('sd', a, true)));
  def('psd', MANY, (a) => C(spread('psd', a, false)));
  const line = (name, a) => {
    if (a.length < 4 || a.length % 2) fail(name + ' takes pairs: ' + name + '(x1, y1, x2, y2, …)');
    const v = a.map((z) => R(z, name)), n = v.length / 2;
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let k = 0; k < n; k++) { const x = v[2 * k], y = v[2 * k + 1]; sx += x; sy += y; sxx += x * x; sxy += x * y; }
    const d = n * sxx - sx * sx;
    if (d === 0) fail(name + ' needs at least two different x values');
    const m = (n * sxy - sx * sy) / d;
    return { m: m, b: sumPart(sy, -m * sx) / n };
  };
  def('slope', [4, Infinity], (a) => C(line('slope', a).m));
  def('icept', [4, Infinity], (a) => C(line('icept', a).b));

  /* Equation solvers. Each returns its first root, stores every root in a variable (x, y, z, t or
   * x1, x2, x3) and lists them on the line under the result. */
  const keep = (env, cx, roots) => {
    roots.forEach((r) => { if (!isFinite(r[1].r) || !isFinite(r[1].i)) fail('The coefficients are too far apart to solve'); });
    roots.forEach((r) => { if (cx.locals) cx.locals[r[0]] = r[1]; else env.vars[r[0]] = r[1]; });
    cx.st.roots = roots;
    return roots[0][1];
  };
  def('simul', MANY, (a, env, cx) => { // simul(a1, b1, c1, a2, b2, c2): a1·x + b1·y = c1 and a2·x + b2·y = c2
    const n = a.length === 6 ? 2 : a.length === 12 ? 3 : a.length === 20 ? 4 : fail('simul takes 6 values for 2 unknowns, 12 for 3 or 20 for 4, row by row');
    const m = [];
    for (let r = 0; r < n; r++) m.push(a.slice(r * (n + 1), (r + 1) * (n + 1)));
    // size[r][k]: how large the terms were that made up m[r][k]. A pivot far smaller than that is what rounding left of a 0:
    // two equations that say the same thing, even when their coefficients are in kilohms or millisiemens.
    const size = m.map((row) => row.map(cabs));
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (cabs(m[r][c]) > cabs(m[p][c])) p = r;
      if (cabs(m[p][c]) < 1e-300 || cabs(m[p][c]) <= 1e-12 * size[p][c]) fail('These equations have no single solution');
      const t = m[c]; m[c] = m[p]; m[p] = t;
      const ts = size[c]; size[c] = size[p]; size[p] = ts;
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = cdiv(m[r][c], m[c][c]), fa = cabs(f);
        for (let k = c; k <= n; k++) { m[r][k] = csub(m[r][k], cmul(f, m[c][k])); size[r][k] += fa * size[c][k]; }
      }
    }
    return keep(env, cx, ['x', 'y', 'z', 't'].slice(0, n).map((nm, k) => [nm, cdiv(m[k][n], m[k][k])]));
  });
  const quadRoots = (a, b, c) => { // [(−b + √D) ÷ 2a, (−b − √D) ÷ 2a]
    if (isZero(a)) fail('The first coefficient cannot be 0');
    const d = csqrt(csub(cmul(b, b), cmul(C(4), cmul(a, c))));
    // Of −b + √D and −b − √D, one adds two like terms and the other subtracts them. The one that adds keeps all its digits
    // (q); the other root then comes from x1·x2 = c ÷ a, so a small root beside a large one is not lost: quad(1, −1G, 1).
    const same = b.r * d.r + b.i * d.i >= 0;
    const q = cmul(C(-0.5), same ? cadd(b, d) : csub(b, d));
    if (isZero(q)) return [C(0), C(0)];
    const big = cdiv(q, a), small = cdiv(c, q);
    return same ? [small, big] : [big, small];
  };
  def('quad', 3, (a, env, cx) => keep(env, cx, quadRoots(a[0], a[1], a[2]).map((z, k) => ['x' + (k + 1), z]))); // a·x² + b·x + c = 0
  def('cubic', 4, (z, env, cx) => { // a·x³ + b·x² + c·x + d = 0, real coefficients: one real root by Newton's method, then the quadratic that is left
    const a = R(z[0], 'cubic'), b = R(z[1], 'cubic'), c = R(z[2], 'cubic'), d = R(z[3], 'cubic');
    if (a === 0) fail('The first coefficient cannot be 0');
    const name = (roots) => keep(env, cx, roots.map((r, k) => ['x' + (k + 1), r]));
    // Repeated roots have exact formulas. Searched for, they would come out slightly apart: (x − 1)³ as 0.999995 and 1.0000025 ± j0.000004.
    const d0 = b * b - 3 * a * c, d1 = 2 * b * b * b - 9 * a * b * c + 27 * a * a * d;
    const small = (v, parts) => Math.abs(v) <= 1e-13 * parts.reduce((p, q) => p + Math.abs(q), 0);
    if (small(d0, [b * b, 3 * a * c]) && small(d1, [2 * b * b * b, 9 * a * b * c, 27 * a * a * d])) { const t = C(-b / (3 * a)); return name([t, t, t]); }
    if (small(4 * d0 * d0 * d0 - d1 * d1, [4 * d0 * d0 * d0, d1 * d1])) {
      const two = C((9 * a * d - b * c) / (2 * d0));
      return name([C((4 * a * b * c - 9 * a * a * d - b * b * b) / (a * d0)), two, two]);
    }
    const f = (x) => ((a * x + b) * x + c) * x + d, df = (x) => (3 * a * x + 2 * b) * x + c;
    const size = (x) => Math.abs(a * x * x * x) + Math.abs(b * x * x) + Math.abs(c * x) + Math.abs(d);
    const found = (x) => isFinite(x) && Math.abs(f(x)) <= 1e-12 * size(x);
    let x = 0, ok = false;
    for (const s0 of [0, 1, -1, 10, -10, 100, -100]) {
      x = s0;
      for (let k = 0; k < 200; k++) { const g = df(x); if (!g || !isFinite(g)) break; x -= f(x) / g; }
      if ((ok = found(x))) break;
    }
    if (!ok) { // a cubic changes sign between −B and +B, where B is larger than any root: halve that range
      const bound = 1 + Math.max(Math.abs(b / a), Math.abs(c / a), Math.abs(d / a));
      let lo = -bound, hi = bound, flo = f(lo);
      if (!isFinite(bound) || !isFinite(flo) || !isFinite(f(hi))) fail('The coefficients are too far apart to solve');
      for (let k = 0; k < 2200 && lo < hi; k++) {
        const mid = lo + (hi - lo) / 2, fm = f(mid);
        if (mid === lo || mid === hi) break;
        if (fm === 0) { lo = hi = mid; break; }
        if ((fm < 0) === (flo < 0)) { lo = mid; flo = fm; } else hi = mid;
      }
      x = Math.abs(f(lo)) <= Math.abs(f(hi)) ? lo : hi;
    }
    const B = b + a * x;
    return name([C(x)].concat(quadRoots(C(a), C(B), C(c + B * x))));
  });

  /* Physical constants (CODATA 2018 exact or recommended values). Vt is kT/q at 300 K. */
  const CONSTS = [
    ['c0', 299792458, 'm/s', 'Speed of light in a vacuum'],
    ['qe', 1.602176634e-19, 'C', 'Charge of one electron'],
    ['kB', 1.380649e-23, 'J/K', 'Boltzmann constant'],
    ['Vt', (1.380649e-23 * 300) / 1.602176634e-19, 'V', 'Thermal voltage kT/q at 300 K'],
    ['eps0', 8.8541878128e-12, 'F/m', 'Permittivity of free space'],
    ['mu0', 1.25663706212e-6, 'H/m', 'Permeability of free space'],
    ['Z0', 376.730313668, 'Ω', 'Impedance of free space'],
    ['hP', 6.62607015e-34, 'J·s', 'Planck constant'],
    ['NA', 6.02214076e23, '1/mol', 'Avogadro constant'],
    ['g0', 9.80665, 'm/s²', 'Standard gravity'],
  ];
  const CONST = Object.create(null);
  CONSTS.forEach((c) => { CONST[c[0]] = c[1]; });

  /* ---------- tokens ---------- */
  const OP2 = { '**': '^', '==': '==', '!=': '!=', '<=': '<=', '>=': '>=', '||': '∥', '⁻¹': 'inv', '->': 'sto', '−>': 'sto' };
  const OP1 = {
    '+': '+', '-': '-', '−': '-', '*': '*', '×': '*', '·': '*', '⋅': '*', '/': '/', '÷': '/', '^': '^', '(': '(', ')': ')', ',': ',',
    '!': '!', '%': '%', '=': '=', '<': '<', '>': '>', '≤': '<=', '≥': '>=', '≠': '!=', '∥': '∥', '∠': '∠', '@': '∠', '√': '√', '²': 'sq', '³': 'cu', '→': 'sto', '°': 'deg',
  };
  const SUPDIG = { '⁻': '-', '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };
  /* Whatever the screen shows can be entered again, typed or pasted: 2.55319149 m (a space before the prefix), 1k − j1.59154943k
   * (j in front), 15.1515152×10⁻⁶ (a raised power) and 1.87963549k ∠ −57.8581°. known(name): is this a name in use? */
  function tokenize(src, known) {
    const out = [];
    const inUse = known || (() => false);
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (ch === ' ' || ch === '\t' || ch === '\u00a0') { i++; continue; }
      const rest = src.slice(i);
      let m;
      if ((m = /^0[xX]([0-9a-fA-F]+)(?![\w.])/.exec(rest))) { out.push({ k: 'num', v: C(parseInt(m[1], 16)) }); i += m[0].length; continue; }
      if ((m = /^0[bB]([01]+)(?![\w.])/.exec(rest))) { out.push({ k: 'num', v: C(parseInt(m[1], 2)) }); i += m[0].length; continue; }
      // 4k7, 2R2, 1n5: the prefix letter stands in for the decimal point
      if ((m = /^(\d+)([RkKMGmunpµμ])(\d+)(?![\wµμ.])/.exec(rest))) {
        out.push({ k: 'num', v: C(Number(m[1] + '.' + m[3] + 'e' + (m[2] === 'R' ? 0 : PEXP[m[2]]))) });
        i += m[0].length;
        continue;
      }
      if ((m = /^(?:\d+\.?\d*|\.\d+)/.exec(rest))) {
        let len = m[0].length, exp = 0;
        const em = /^[eE]([+\-−]?\d+)/.exec(rest.slice(len));
        if (em) { exp = parseInt(em[1].replace('−', '-'), 10); len += em[0].length; }
        const pc = rest[len], nx = rest[len + 1] || '';
        const thenJ = nx === 'j' && !/[\wµμ.]/.test(rest[len + 2] || ''); // 2.2kj: a prefix, then the imaginary unit
        let pre = '';
        if (pc !== undefined && PEXP[pc] !== undefined && (thenJ || !/[\wµμ.]/.test(nx))) { exp += PEXP[pc]; len++; pre = pc; }
        out.push({ k: 'num', v: C(Number(m[0] + 'e' + exp)), pre: pre, digits: m[0], exp: exp });
        i += len;
        continue;
      }
      // a prefix letter standing by itself after a number and a space, as results are shown: 4.7 k. Settled at the end.
      const spaced = i > 0 && /\s/.test(src[i - 1]) && out.length && out[out.length - 1].k === 'num' && out[out.length - 1].pre === '' && PEXP[ch] !== undefined && !/[\wµμ.(]/.test(src[i + 1] || '');
      if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) {
        // j2.2k is j × 2.2k, the way a result is written, unless j2 is a name already in use
        if (m[0][0] === 'j' && /^j\d/.test(m[0]) && !inUse(m[0])) { out.push({ k: 'id', v: 'j' }); i++; continue; }
        out.push(spaced ? { k: 'id', v: m[0], maybe: true } : { k: 'id', v: m[0] });
        i += m[0].length;
        continue;
      }
      if (spaced) { out.push({ k: 'id', v: ch, maybe: true }); i++; continue; } // µ
      if (ch === 'π') { out.push({ k: 'id', v: 'pi' }); i++; continue; }
      if ((m = /^⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/.exec(rest))) { // 10⁻⁶: a raised number, as results are shown
        // ², ³ and ⁻¹ one after the other are what the keys x², x³ and x⁻¹ write, and each acts on the value so far: 3²² is 81.
        // After ×10 the same marks are the power of ten of a result: 6.02×10²³, 4.7×10⁻¹².
        const n1 = out[out.length - 1], n2 = out[out.length - 2];
        const sci = m[0].length > 1 && n1 && n1.k === 'num' && n1.digits === '10' && n1.exp === 0 && n1.pre === '' && n2 && n2.k === 'op' && n2.v === '*';
        if (sci || !/^(?:²|³|⁻¹)+$/.test(m[0])) {
          out.push({ k: 'op', v: 'sup', n: Number(m[0].replace(/./g, (c) => SUPDIG[c])) });
          i += m[0].length;
          continue;
        }
        m[0].replace(/²|³|⁻¹/g, (c) => { out.push({ k: 'op', v: c === '²' ? 'sq' : c === '³' ? 'cu' : 'inv' }); return c; });
        i += m[0].length;
        continue;
      }
      const two = rest.slice(0, 2);
      if (OP2[two]) { out.push({ k: 'op', v: OP2[two] }); i += 2; continue; }
      if (OP1[ch]) { out.push({ k: 'op', v: OP1[ch] }); i++; continue; }
      fail('Cannot read “' + ch + '”');
    }
    for (let q = out.length - 1; q > 0; q--) { // 4.7 k: a prefix, unless k is a name (a variable, or used as one elsewhere in the entry)
      const t = out[q];
      if (!t.maybe) continue;
      if (inUse(t.v) || out.some((o) => o !== t && o.k === 'id' && o.v === t.v && !o.maybe)) continue;
      const n = out[q - 1];
      out.splice(q - 1, 2, { k: 'num', v: C(Number(n.digits + 'e' + (n.exp + PEXP[t.v]))), pre: t.v });
    }
    return out;
  }

  /* ---------- parser: tokens → tree. Lowest to highest:
   *   → (store), comparison, + −, × ÷, implied × (2π, 3(4+5): tighter than ÷, so 1/2π is 1/(2π)), ∥, ∠,
   *   unary −, ^ (right to left), postfix ! % ² ³ ⁻¹ ---------- */
  const CMP = { '<': 1, '>': 1, '<=': 1, '>=': 1, '==': 1, '!=': 1 };
  const SHOW = { sq: '²', cu: '³', inv: '⁻¹', '*': '×', '/': '÷', '-': '−', sto: '→', sup: 'raised number', deg: '°' };
  function parse(toks, isFunc) {
    let p = 0;
    const isOp = (v) => p < toks.length && toks[p].k === 'op' && toks[p].v === v;
    const eat = (v) => (isOp(v) ? (p++, true) : false);
    const close = () => { if (p < toks.length && !eat(')')) fail('Expected )'); }; // a missing ) at the very end is forgiven
    const num = (v) => ({ t: 'num', v: C(v) });

    function statement() {
      if (toks.length > 2 && toks[0].k === 'id' && toks[0].v === 'j' && toks[1].k === 'num' && toks[2].k === 'op' && toks[2].v === '=') fail('j and a number is j times that number, so it cannot be a name. Pick another name');
      if (toks.length > 1 && toks[0].k === 'id' && toks[1].k === 'op' && toks[1].v === '=') {
        p = 2;
        return { t: 'assign', n: toks[0].v, x: expr() };
      }
      const x = expr();
      if (eat('sto')) { // 4.7k → A stores the value, the same as A = 4.7k
        if (p >= toks.length || toks[p].k !== 'id') fail('After → comes the name to store in');
        return { t: 'assign', n: toks[p++].v, x: x };
      }
      return x;
    }
    function expr() {
      let l = additive();
      while (p < toks.length && toks[p].k === 'op' && CMP[toks[p].v]) l = { t: 'bin', op: toks[p++].v, l: l, r: additive() };
      return l;
    }
    function additive() {
      let l = term();
      while (isOp('+') || isOp('-')) l = { t: 'bin', op: toks[p++].v, l: l, r: term() };
      return l;
    }
    function term() {
      let l = implied();
      while (isOp('*') || isOp('/')) l = { t: 'bin', op: toks[p++].v, l: l, r: implied() };
      return l;
    }
    function implied() {
      let l = parallel();
      while (p < toks.length && (toks[p].k === 'id' || isOp('(') || isOp('√'))) l = { t: 'bin', op: '*', l: l, r: parallel() };
      return l;
    }
    function parallel() {
      let l = angle();
      while (eat('∥')) l = { t: 'bin', op: '∥', l: l, r: angle() };
      return l;
    }
    function angle() {
      const l = unary();
      return eat('∠') ? { t: 'bin', op: '∠', l: l, r: unary() } : l;
    }
    function unary() {
      if (eat('-')) return { t: 'neg', x: unary() };
      if (eat('+')) return unary();
      return power();
    }
    function power() {
      const b = postfix();
      return eat('^') ? { t: 'bin', op: '^', l: b, r: unary() } : b;
    }
    function postfix() {
      let x = primary();
      for (;;) {
        if (eat('!')) x = { t: 'call', n: 'fact', a: [x] };
        else if (eat('%')) x = { t: 'pct', x: x };
        else if (eat('sq')) x = { t: 'bin', op: '^', l: x, r: num(2) };
        else if (eat('cu')) x = { t: 'bin', op: '^', l: x, r: num(3) };
        else if (eat('inv')) x = { t: 'bin', op: '^', l: x, r: num(-1) };
        else if (isOp('sup')) x = { t: 'bin', op: '^', l: x, r: num(toks[p++].n) };
        else if (eat('deg')) x = { t: 'degrees', x: x }; // 30°: degrees, whatever the angle unit in use
        else if (p < toks.length && toks[p].k === 'id' && toks[p].v === 'rad' && !(p + 1 < toks.length && toks[p + 1].k === 'op' && toks[p + 1].v === '(')) { p++; x = { t: 'radians', x: x }; } // 1.0098 rad
        else return x;
      }
    }
    function primary() {
      if (p >= toks.length) fail('Something is missing at the end');
      const t = toks[p];
      if (t.k === 'num') {
        p++;
        // 2.2kj is one quantity, so that 1k ∥ 2.2kj and 10 ÷ 4j mean what they say
        if (p < toks.length && toks[p].k === 'id' && toks[p].v === 'j') { p++; return { t: 'bin', op: '*', l: { t: 'num', v: t.v, pre: t.pre }, r: { t: 'var', n: 'j' } }; }
        return { t: 'num', v: t.v, pre: t.pre };
      }
      if (t.k === 'id') {
        p++;
        // j2.2k, as results are written, is one quantity too
        if (t.v === 'j' && p < toks.length && toks[p].k === 'num') { const n = toks[p++]; return { t: 'bin', op: '*', l: { t: 'var', n: 'j' }, r: { t: 'num', v: n.v, pre: n.pre } }; }
        if (isOp('(') && isFunc(t.v)) {
          p++;
          const a = [];
          if (!isOp(')') && p < toks.length) do a.push(expr()); while (eat(','));
          close();
          return { t: 'call', n: t.v, a: a };
        }
        if (isOp('(')) { // name(1, 2) with a name that is no function: say so, rather than “Expected )” at the comma
          let depth = 0;
          for (let q = p; q < toks.length; q++) {
            if (toks[q].k !== 'op') continue;
            if (toks[q].v === '(') depth++;
            else if (toks[q].v === ')') { if (--depth === 0) break; }
            else if (toks[q].v === ',' && depth === 1) fail('Unknown function: ' + t.v);
          }
        }
        return { t: 'var', n: t.v };
      }
      if (eat('(')) { const x = expr(); close(); return x; }
      if (eat('√')) { // √(…) is the root of what is inside its parentheses, so √(4)! is 2!; √2 without them takes the next value
        if (eat('(')) { const x = expr(); close(); return { t: 'call', n: 'sqrt', a: [x] }; }
        return { t: 'call', n: 'sqrt', a: [power()] };
      }
      fail('Unexpected ' + (SHOW[t.v] || t.v));
    }

    const tree = statement();
    if (p < toks.length) fail('Unexpected ' + (toks[p].k === 'num' ? 'number' : SHOW[toks[p].v] || toks[p].v));
    return tree;
  }
  /** Source text → list of statement trees. Steps are separated by new lines or ;  and # starts a comment. */
  function compile(src, isFunc, known) {
    const out = [], stored = Object.create(null); // names an earlier step stored are names in use for the steps after it
    const inUse = (n) => n in stored || (!!known && known(n));
    String(src).split(/[;\n]/).forEach((line) => {
      const t = line.replace(/#.*$/, '').trim();
      if (!t) return;
      const tree = parse(tokenize(t, inUse), isFunc);
      if (tree.t === 'assign') stored[tree.n] = true;
      out.push(tree);
    });
    return out;
  }

  /* ---------- one calculator's memory and evaluator ---------- */
  function createEngine() {
    const env = { vars: Object.create(null), progs: Object.create(null), ans: null, angle: 'deg', ver: 0 };
    let pending = null; // the name of a program being defined, so that it may call itself
    const LAZY = Object.create(null); // forms that choose which arguments to evaluate
    const isFunc = (n) => n in FN || n in LAZY || n in env.progs || n === pending;
    let inputs = null; // the inputs of the program being read: names in use
    const known = (n) => n in env.vars || isFunc(n) || (!!inputs && inputs.indexOf(n) >= 0);
    const readProgram = (pr) => { inputs = pr.params; try { return compile(pr.body || '', isFunc, known); } finally { inputs = null; } };
    const sig = (pr) => pr.name + '(' + pr.params.join(', ') + ')';
    const near = (x, y) => x === y || Math.abs(x - y) <= 1e-12 * Math.max(Math.abs(x), Math.abs(y));

    function lookup(name, cx) {
      if (cx.locals && name in cx.locals) return cx.locals[name];
      if (name === 'pi') return C(Math.PI);
      if (name === 'e') return C(Math.E);
      if (name === 'j') return C(0, 1);
      if (name === 'Ans' || name === 'ans') return env.ans || fail('There is no previous answer yet');
      if (name in env.vars) return env.vars[name];
      if (name in CONST) return C(CONST[name]);
      if (isFunc(name)) fail(name + ' is a function: write ' + name + '( )');
      fail('Unknown name: ' + name);
    }
    // Besides the budget of steps, = watches the clock (every 65,536 steps), so that a slow machine stops in time too
    const late = (cx) => !!cx.st.until && Date.now() > cx.st.until;
    function ev(n, cx) {
      if (++cx.st.ops > cx.st.max || ((cx.st.ops & 0xFFFF) === 0 && late(cx))) fail('This is taking too long. Stopped.');
      switch (n.t) {
        case 'num': return n.v;
        case 'var': return lookup(n.n, cx);
        case 'neg': { const v = ev(n.x, cx); return C(-v.r, -v.i); }
        case 'pct': { const v = ev(n.x, cx); return C(v.r / 100, v.i / 100); }
        case 'degrees': { const v = ev(n.x, cx), k = env.angle === 'deg' ? 1 : Math.PI / 180; return C(v.r * k, v.i * k); }
        case 'radians': { const v = ev(n.x, cx), k = env.angle === 'deg' ? 180 / Math.PI : 1; return C(v.r * k, v.i * k); }
        case 'assign': {
          if (RESERVED[n.n]) fail(n.n + ' is built in and cannot be changed');
          if (isFunc(n.n)) fail(n.n + ' is a function name. Pick another name');
          const v = ev(n.x, cx);
          if (cx.locals) cx.locals[n.n] = v;
          else env.vars[n.n] = v;
          return v;
        }
        case 'bin': { // a long chain (1+2+3+…, a∥b∥c∥…) leans to the left: walk down it in a loop, so its length is not a depth
          const chain = [];
          let node = n;
          while (node.t === 'bin') { chain.push(node); node = node.l; }
          let a = ev(node, cx);
          for (let k = chain.length - 1; k >= 0; k--) {
            if (++cx.st.ops > cx.st.max || ((cx.st.ops & 0xFFFF) === 0 && late(cx))) fail('This is taking too long. Stopped.');
            a = binary(chain[k], a, cx);
          }
          return a;
        }
        case 'call': {
          if (LAZY[n.n]) return LAZY[n.n](n.a, cx);
          const args = n.a.map((a) => ev(a, cx));
          const f = FN[n.n];
          if (f) {
            const lo = Array.isArray(f.n) ? f.n[0] : f.n, hi = Array.isArray(f.n) ? f.n[1] : f.n;
            if (args.length < lo || args.length > hi) fail(n.n + '( ) takes ' + (lo === hi ? lo : hi === Infinity ? lo + ' or more' : lo + ' or ' + hi) + (lo === 1 && hi === 1 ? ' value' : ' values'));
            return f.f(args, env, cx);
          }
          return callProgram(env.progs[n.n], args, cx);
        }
      }
      return fail('Cannot calculate this');
    }
    /** One operator: a is the value on its left, already worked out. */
    function binary(n, a, cx) {
      if ((n.op === '+' || n.op === '-') && n.r.t === 'pct') { // 200 + 10% is 220
        const pc = ev(n.r.x, cx), d = cmul(a, C(pc.r / 100, pc.i / 100));
        return n.op === '+' ? cadd(a, d) : csub(a, d);
      }
      const b = ev(n.r, cx);
      switch (n.op) {
        case '+': return cadd(a, b);
        case '-': return csub(a, b);
        case '*': return cmul(a, b);
        case '/': return cdiv(a, b);
        case '^': return cpow(a, b);
        case '∥': return par([a, b]);
        case '∠': return polar(R(a, 'A magnitude'), R(b, 'An angle'), env);
        case '==': return C(near(a.r, b.r) && near(a.i, b.i) ? 1 : 0);
        case '!=': return C(near(a.r, b.r) && near(a.i, b.i) ? 0 : 1);
        default: {
          const x = R(a, 'A comparison'), y = R(b, 'A comparison');
          return C((n.op === '<' ? x < y : n.op === '>' ? x > y : n.op === '<=' ? x <= y : x >= y) ? 1 : 0);
        }
      }
    }
    function callProgram(pr, args, cx) {
      if (!pr) fail('Unknown function');
      if (args.length !== pr.params.length) fail(pr.name + ' needs ' + pr.params.length + (pr.params.length === 1 ? ' value: ' : ' values: ') + sig(pr));
      if (cx.depth >= 200) fail('Programs are nested too deeply');
      if (pr._ver !== env.ver) { pr._ast = readProgram(pr); pr._ver = env.ver; }
      const locals = Object.create(null);
      pr.params.forEach((q, k) => { locals[q] = args[k]; });
      const inner = { st: cx.st, depth: cx.depth + 1, locals: locals };
      let v;
      pr._ast.forEach((s) => { v = ev(s, inner); });
      return v;
    }

    /* forms: if, sigma, prod, integ, deriv, solve */
    const child = (cx) => ({ st: cx.st, depth: cx.depth, locals: Object.create(cx.locals || null) });
    const need = (a, n, usage) => { if (a.length !== n) fail('Write it as ' + usage); };
    const varName = (node, usage, expr) => {
      if (!node || node.t !== 'var' || RESERVED[node.n]) fail('Write it as ' + usage);
      // sigma(1÷(2k+1), k, 0, 4): the k in 2k is the prefix kilo, so the sum would quietly be of 1÷2001
      if (PEXP[node.n] !== undefined && expr && node.seen !== expr) {
        node.seen = expr; // looked at once, not again for every term of a series inside a series
        const todo = [expr];
        while (todo.length) {
          const x = todo.pop();
          if (!x) continue;
          if (x.t === 'num' && x.pre === node.n) fail('A number followed by ' + node.n + ' is read with the prefix ' + node.n + '. Write × between them, or use another name such as x');
          if (x.l) todo.push(x.l, x.r);
          if (x.x) todo.push(x.x);
          if (x.a) x.a.forEach((y) => todo.push(y));
        }
      }
      return node.n;
    };
    const realFn = (a, cx, usage) => { // expr and its variable → a plain function of one real number
      const name = varName(a[1], usage, a[0]), c = child(cx);
      return (x) => { c.locals[name] = C(x); return R(ev(a[0], c), usage.split('(')[0]); };
    };
    LAZY.if = (a, cx) => {
      need(a, 3, 'if(test, then, else)');
      const t = ev(a[0], cx);
      return ev(isZero(t) ? a[2] : a[1], cx);
    };
    const series = (usage, start, step) => (a, cx) => {
      need(a, 4, usage);
      const name = varName(a[1], usage, a[0]), c = child(cx);
      const lo = INT(R(ev(a[2], cx), usage), 'The range'), hi = INT(R(ev(a[3], cx), usage), 'The range');
      if (hi - lo > 1e6) fail('That is more than a million terms');
      let acc = C(start);
      for (let k = lo; k <= hi; k++) { c.locals[name] = C(k); acc = step(acc, ev(a[0], c)); }
      return acc;
    };
    LAZY.sigma = series('sigma(expr, x, from, to)', 0, cadd);
    LAZY.prod = series('prod(expr, x, from, to)', 1, cmul);
    LAZY.integ = (a, cx) => { // adaptive Simpson on 16 panels
      const usage = 'integ(expr, x, from, to)';
      need(a, 4, usage);
      const f = realFn(a, cx, usage), lo = R(ev(a[2], cx), 'integ'), hi = R(ev(a[3], cx), 'integ');
      if (lo === hi) return C(0);
      const simpson = (x0, x2, f0, f1, f2) => ((x2 - x0) / 6) * (f0 + 4 * f1 + f2);
      const refine = (x0, x2, f0, f1, f2, whole, tol, depth) => {
        const x1 = (x0 + x2) / 2, fa = f((x0 + x1) / 2), fb = f((x1 + x2) / 2);
        const left = simpson(x0, x1, f0, fa, f1), right = simpson(x1, x2, f1, fb, f2), d = left + right - whole;
        if (depth <= 0 || Math.abs(d) <= 15 * tol) return left + right + d / 15;
        return refine(x0, x1, f0, fa, f1, left, tol / 2, depth - 1) + refine(x1, x2, f1, fb, f2, right, tol / 2, depth - 1);
      };
      const N = 16, w = (hi - lo) / N, pts = [];
      for (let k = 0; k <= 2 * N; k++) pts.push(f(lo + (k * w) / 2));
      let rough = 0;
      for (let k = 0; k < N; k++) rough += Math.abs(simpson(0, w, pts[2 * k], pts[2 * k + 1], pts[2 * k + 2]));
      const tol = Math.max(rough, 1e-300) * 1e-11;
      let total = 0;
      for (let k = 0; k < N; k++) {
        const x0 = lo + k * w, f0 = pts[2 * k], f1 = pts[2 * k + 1], f2 = pts[2 * k + 2];
        total += refine(x0, x0 + w, f0, f1, f2, simpson(x0, x0 + w, f0, f1, f2), tol, 12);
      }
      return C(total);
    };
    LAZY.deriv = (a, cx) => { // five-point central difference
      const usage = 'deriv(expr, x, at)';
      need(a, 3, usage);
      const f = realFn(a, cx, usage), x = R(ev(a[2], cx), 'deriv');
      const h = x !== 0 ? Math.abs(x) * 1e-3 : 1e-3;
      return C((8 * (f(x + h) - f(x - h)) - (f(x + 2 * h) - f(x - 2 * h))) / (12 * h));
    };
    LAZY.solve = (a, cx) => { // secant method: the x near the guess where expr is 0
      const usage = 'solve(expr, x, guess)';
      need(a, 3, usage);
      const f = realFn(a, cx, usage);
      let x0 = R(ev(a[2], cx), 'solve'), x1 = x0 !== 0 ? x0 * 1.001 : 1e-3;
      const scale = Math.max(Math.abs(x0), Math.abs(x1));
      let f0 = f(x0), f1 = f(x1);
      if (f0 === 0) return C(x0);
      for (let k = 0; k < 200; k++) {
        if (f1 === 0) return C(x1);
        if (f1 === f0) break;
        const x2 = x1 - (f1 * (x1 - x0)) / (f1 - f0);
        if (!isFinite(x2)) break;
        // closing in on a root at 0 leaves only rounding noise such as −2.4e-14: that is 0
        if (Math.abs(x2) <= 1e-12 * scale) { let z; try { z = f(0); } catch (e) { z = NaN; } if (z === 0) return C(0); }
        if (Math.abs(x2 - x1) <= 1e-13 * Math.max(Math.abs(x2), Math.abs(x1))) return C(x2);
        x0 = x1; f0 = f1; x1 = x2; f1 = f(x1);
      }
      return fail('No solution found near that guess');
    };

    /** Check a program {name, params, body, desc} and, unless dry, save it. Throws CalcError. */
    function define(pr, dry) {
      const name = String(pr.name || '').trim();
      if (!IDENT.test(name)) fail('A name starts with a letter and uses only letters, digits and _');
      if (RESERVED[name] || name in FN || name in LAZY || name in CONST) fail(name + ' is built in. Pick another name');
      if (name in env.vars) fail(name + ' is already a variable. Pick another name');
      const params = (pr.params || []).map((q) => String(q).trim());
      params.forEach((q, k) => {
        if (!IDENT.test(q)) fail('Inputs are names such as vin or r1, separated by commas');
        if (RESERVED[q]) fail(q + ' is built in and cannot be an input');
        if (params.indexOf(q) !== k) fail('Input ' + q + ' is listed twice');
      });
      pending = name;
      let ast;
      try { ast = readProgram({ params: params, body: pr.body }); } finally { pending = null; }
      if (!ast.length) fail('Add at least one step');
      if (dry) return;
      env.progs[name] = { name: name, params: params, body: String(pr.body), desc: String(pr.desc || '') };
      env.ver++;
    }
    function remove(name) { if (name in env.progs) { delete env.progs[name]; env.ver++; } }

    /** Evaluate one entry. dry: change nothing (live preview). → {kind:'value', value} | {kind:'def', name, params} */
    function run(src, opts) {
      const dry = !!(opts && opts.dry);
      src = String(src).trim();
      const d = /^([A-Za-z_]\w*)\s*\(([^()]*)\)\s*=(?!=)\s*([\s\S]+)$/.exec(src);
      if (d && /^\s*([A-Za-z_]\w*(\s*,\s*[A-Za-z_]\w*)*)?\s*$/.test(d[2])) { // f(x) = x² + 1 saves a program
        const params = d[2].split(',').map((s) => s.trim()).filter(Boolean);
        define({ name: d[1], params: params, body: d[3], desc: (env.progs[d[1]] || {}).desc }, dry);
        return { kind: 'def', name: d[1], params: params };
      }
      // the live preview gets a small budget so that typing never stalls; = may take about a second
      const cx = { st: { ops: 0, max: dry ? 4e5 : 2e7, until: dry ? 0 : Date.now() + 800 }, depth: 0, locals: dry ? Object.create(null) : null };
      let v;
      try {
        const steps = compile(src, isFunc, known);
        if (!steps.length) fail('Nothing to calculate');
        steps.forEach((s) => { v = ev(s, cx); });
      } catch (err) {
        if (err instanceof RangeError) fail('This is nested too deeply');
        throw err;
      }
      if (isNaN(v.r) || isNaN(v.i)) fail('The result is undefined');
      if (!isFinite(v.r) || !isFinite(v.i)) fail('Too large: the calculator stops at about 1.8×10³⁰⁸');
      if (!dry) env.ans = v;
      return { kind: 'value', value: v, roots: cx.st.roots || null };
    }
    return { env: env, run: run, define: define, remove: remove, isFunc: isFunc, sig: sig };
  }

  /* =====================================================================================
   * 2. Number formatting
   * ===================================================================================== */
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const sup = (n) => String(n).split('').map((c) => SUP[c]).join('');
  const minus = (s) => s.replace('-', '−');
  const sciParts = (x, digits) => { const s = x.toExponential(digits - 1).split('e'); return { m: Number(s[0]), e: Number(s[1]) }; };
  const sci = (x, digits) => { const s = sciParts(x, digits); return minus(String(s.m)) + (s.e === 0 ? '' : '×10' + sup(s.e)); };
  /** One real number as text. o: {fmt: 'si' | 'eng' | 'sci' | 'norm', digits, shift (ENG steps), tight (no space before the prefix)} */
  function fmtReal(x, o) {
    if (x === 0) return '0';
    if (!isFinite(x)) return x > 0 ? '∞' : '−∞';
    const a = Math.abs(x);
    if (o.fmt === 'sci') return sci(x, o.digits);
    if (o.fmt === 'norm') {
      if (a < 1e-6 || a >= 1e15) return sci(x, o.digits);
      return minus(String(Number(x.toPrecision(Math.min(15, Math.max(o.digits, Math.floor(Math.log10(a)) + 1))))));
    }
    const s = sciParts(x, o.digits);
    const e3 = Math.floor(s.e / 3) * 3 - 3 * (o.shift || 0);
    const mant = minus(String(Number(s.m + 'e' + (s.e - e3))));
    if (o.fmt === 'si' && SI[e3] !== undefined) return mant + (SI[e3] ? (o.tight ? '' : ' ') + SI[e3] : '');
    return e3 === 0 ? mant : mant + '×10' + sup(e3);
  }
  /** Drop a part that is only rounding noise next to the other one. */
  function tidy(z) {
    const a = Math.abs(z.r), b = Math.abs(z.i);
    if (b <= 1e-12 * a) return C(z.r);
    if (a <= 1e-12 * b) return C(0, z.i);
    return z;
  }
  /** A value as text. o adds {polar, angle: 'deg' | 'rad'} for complex results. */
  function format(z, o) {
    z = tidy(z);
    if (z.i === 0) return fmtReal(z.r, o);
    const t = { fmt: o.fmt, digits: o.digits, tight: true };
    if (o.polar) {
      const ang = o.angle === 'deg' ? (carg(z) * 180) / Math.PI : carg(z);
      return fmtReal(cabs(z), t) + ' ∠ ' + fmtReal(ang, { fmt: 'norm', digits: Math.min(o.digits, 6) }) + (o.angle === 'deg' ? '°' : ' rad');
    }
    const im = 'j' + fmtReal(Math.abs(z.i), t);
    if (z.r === 0) return (z.i < 0 ? '−' : '') + im;
    return fmtReal(z.r, t) + (z.i < 0 ? ' − ' : ' + ') + im;
  }
  /** A value as text the entry line can read back. */
  function toEntry(z) {
    z = tidy(z);
    const n = (x) => String(Number(x.toPrecision(12))).replace('e+', 'e');
    if (z.i === 0) return n(z.r);
    return '(' + (z.r !== 0 ? n(z.r) + (z.i < 0 ? '-' : '+') : z.i < 0 ? '-' : '') + n(Math.abs(z.i)) + 'j)';
  }
  const group4 = (s) => s.replace(/\B(?=(.{4})+$)/g, ' ');
  /** HEX and BIN for whole numbers, '' otherwise. */
  function bases(z) {
    z = tidy(z);
    if (z.i !== 0 || !Number.isInteger(z.r) || Math.abs(z.r) > 0xffffffff) return '';
    const a = Math.abs(z.r), sgn = z.r < 0 ? '−' : '';
    return 'HEX ' + sgn + a.toString(16).toUpperCase() + '   BIN ' + sgn + group4(a.toString(2));
  }
  /** The small line under a result: the roots of a solver, or the other way of writing the value, then HEX and BIN. */
  function below(z, o, roots) {
    if (roots && roots.length) return roots.map((r) => r[0] + ' = ' + format(r[1], { fmt: o.fmt, digits: o.digits, polar: o.polar, angle: o.angle })).join('   ');
    const parts = [], t = tidy(z);
    if (t.i !== 0) parts.push(format(z, Object.assign({}, o, { polar: !o.polar })));
    else if (isFinite(t.r) && t.r !== 0) {
      const other = fmtReal(t.r, { fmt: o.fmt === 'norm' ? 'si' : 'norm', digits: o.digits });
      if (other !== fmtReal(t.r, o)) parts.push(other);
    }
    const b = bases(z);
    if (b) parts.push(b);
    return parts.join('   ·   ');
  }

  const api = { createEngine: createEngine, format: format, fmtReal: fmtReal, toEntry: toEntry, bases: bases, below: below, tokenize: tokenize, CalcError: CalcError };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  /* =====================================================================================
   * 3. Interface
   * ===================================================================================== */
  const STORE = 'engCalc';
  const store = {
    get() {
      try {
        if (EL && EL.store) return EL.store.get(STORE, null);
        const raw = window.localStorage.getItem('engcalc');
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    },
    set(v) {
      try {
        if (EL && EL.store) EL.store.set(STORE, v);
        else window.localStorage.setItem('engcalc', JSON.stringify(v));
      } catch (e) { /* storage may be unavailable: the calculator still works for this visit */ }
    },
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Keys: l label, ins text to enter, act action; s, sins, sact the same after SHIFT; say the spoken name. */
  const PFX = (digit, letter, name) => ({ l: digit, ins: digit, s: letter, sins: letter, cls: 'num', sSay: name + ' prefix' });
  const PAD = [
    { l: 'SHIFT', act: 'shift', cls: 'shift', say: 'Shift' }, { l: '(', ins: '(' }, { l: ')', ins: ')' },
    { l: 'DEL', act: 'back', cls: 'util', say: 'Delete the last entry' }, { l: 'AC', act: 'clear', cls: 'util', say: 'Clear' },
    PFX('7', 'T', 'tera'), PFX('8', 'G', 'giga'), PFX('9', 'M', 'mega'), { l: '÷', ins: '÷', cls: 'op', say: 'Divide' },
    { l: '√', ins: '√(', s: 'x²', sins: '²', say: 'Square root', sSay: 'Squared' },
    PFX('4', 'k', 'kilo'), PFX('5', 'm', 'milli'), PFX('6', 'µ', 'micro'), { l: '×', ins: '×', cls: 'op', say: 'Multiply' },
    { l: '%', ins: '%', s: 'x⁻¹', sins: '⁻¹', say: 'Percent', sSay: 'Reciprocal' },
    PFX('1', 'n', 'nano'), PFX('2', 'p', 'pico'), PFX('3', 'f', 'femto'), { l: '−', ins: '−', cls: 'op', say: 'Subtract' },
    { l: 'Ans', ins: 'Ans', s: '±', sact: 'negate', say: 'Last answer', sSay: 'Change sign' },
    { l: '0', ins: '0', s: 'ENG', sact: 'eng', cls: 'num', sSay: 'Next smaller prefix' },
    { l: '.', ins: '.', s: '←ENG', sact: 'engback', cls: 'num', say: 'Decimal point', sSay: 'Next larger prefix' },
    { l: 'EXP', ins: 'E', s: 'π', sins: 'π', say: 'Times ten to the power', sSay: 'Pi' },
    { l: '+', ins: '+', cls: 'op', say: 'Add' }, { l: '=', act: 'enter', cls: 'eq', say: 'Equals' },
  ];
  const FNK = [
    { l: 'sin', ins: 'sin(', s: 'sin⁻¹', sins: 'asin(', sSay: 'Inverse sine' }, { l: 'cos', ins: 'cos(', s: 'cos⁻¹', sins: 'acos(', sSay: 'Inverse cosine' },
    { l: 'tan', ins: 'tan(', s: 'tan⁻¹', sins: 'atan(', sSay: 'Inverse tangent' },
    { l: 'ln', ins: 'ln(', s: 'eˣ', sins: 'e^(', say: 'Natural log', sSay: 'e to the power' }, { l: 'log', ins: 'log(', s: '10ˣ', sins: '10^(', say: 'Log base ten', sSay: 'Ten to the power' },
    { l: 'x²', ins: '²', s: 'x³', sins: '³', say: 'Squared', sSay: 'Cubed' }, { l: 'xʸ', ins: '^', s: '∛', sins: 'cbrt(', say: 'To the power', sSay: 'Cube root' },
    { l: 'x⁻¹', ins: '⁻¹', s: 'n!', sins: '!', say: 'Reciprocal', sSay: 'Factorial' }, { l: '|x|', ins: 'abs(', s: 'mod', sins: 'mod(', say: 'Absolute value or magnitude', sSay: 'Remainder' },
    { l: 'π', ins: 'π', s: 'e', sins: 'e', say: 'Pi', sSay: 'Euler’s number' },
    { l: 'j', ins: 'j', s: '∠', sins: '∠', say: 'Imaginary unit j', sSay: 'Angle, for polar entry' }, { l: '∥', ins: '∥', s: 'arg', sins: 'arg(', say: 'In parallel with', sSay: 'Angle of a complex number' },
    { l: 'dB', ins: 'db(', s: 'undB', sins: 'undb(', say: 'Voltage ratio to decibels', sSay: 'Decibels to voltage ratio' },
    { l: 'x', ins: 'x', s: 'y', sins: 'y', say: 'Variable x', sSay: 'Variable y' }, { l: ',', ins: ',', s: 'STO', sins: '→', say: 'Comma', sSay: 'Store in a variable' },
  ];
  /* Letters: six ready-made variable names, and the hex digits (0x2F). */
  const HEXK = ['A', 'B', 'C', 'D', 'E', 'F'].map((c) => ({ l: c, ins: c, say: 'Letter ' + c + ': a variable, or a hex digit' }));
  const TABS = [['history', 'History'], ['vars', 'Variables'], ['consts', 'Constants'], ['funcs', 'Functions'], ['progs', 'Programs'], ['help', 'Help']];
  const FORMATS = [['si', 'SI', 'results with a prefix, 4.7 k'], ['eng', 'ENG', 'engineering notation, 4.7×10³'], ['sci', 'SCI', 'scientific notation'], ['norm', 'NORM', 'plain numbers']];
  const DIGITS = [4, 6, 9, 12];

  /* [text to enter, how it is written, what it does]. A function that has no key gets a line of its own, because the
   * calculator-key boxes send the learner to it by name: Menu ▸ Functions ▸ or( */
  const REF = [
    ['Electronics', [
      ['par(', 'par(a, b, …)', 'Parallel combination. Also a ∥ b'],
      ['db(', 'db(ratio)', 'Voltage or current ratio in dB: 20·log'],
      ['dbp(', 'dbp(ratio)', 'Power ratio in dB: 10·log'],
      ['undb(', 'undb(dB)', 'dB back to a voltage ratio'],
      ['undbp(', 'undbp(dB)', 'dB back to a power ratio'],
      ['dbm(', 'dbm(watts)', 'Power in dBm'],
      ['undbm(', 'undbm(dBm)', 'dBm back to watts'],
      ['e12(', 'e12(x)', 'Nearest standard value in the E12 series'],
      ['e24(', 'e24(x)', 'Nearest E24 value. Also e6, e48, e96'],
    ]],
    ['Trigonometry (DEG or RAD)', [
      ['sin(', 'sin(x)  cos(x)  tan(x)', 'Sine, cosine, tangent'],
      ['asin(', 'asin(x)  acos(x)  atan(x)', 'Inverse functions: the angle'],
      ['atan2(', 'atan2(y, x)', 'Angle of the point (x, y), all four quadrants'],
      ['sinh(', 'sinh(x)', 'Hyperbolic sine'],
      ['cosh(', 'cosh(x)', 'Hyperbolic cosine'],
      ['tanh(', 'tanh(x)', 'Hyperbolic tangent'],
      ['deg(', 'deg(x)', 'Radians to degrees'],
      ['rad(', 'rad(x)', 'Degrees to radians'],
    ]],
    ['Powers and logs', [
      ['sqrt(', 'sqrt(x)  cbrt(x)', 'Square root (also √), cube root'],
      ['root(', 'root(x, n)', 'nth root'],
      ['exp(', 'exp(x)', 'e to the power x'],
      ['ln(', 'ln(x)  log(x)', 'Natural and base 10 logs'],
      ['log2(', 'log2(x)', 'Base 2 log'],
      ['log(', 'log(x, base)', 'Log to any base'],
    ]],
    ['Complex numbers', [
      ['polar(', 'polar(mag, angle)', 'Polar entry. Also mag ∠ angle'],
      ['abs(', 'abs(z)  arg(z)', 'Magnitude and angle'],
      ['re(', 're(z)', 'Real part'],
      ['im(', 'im(z)', 'Imaginary part'],
      ['conj(', 'conj(z)', 'Complex conjugate'],
    ]],
    ['Numbers', [
      ['round(', 'round(x, places)', 'Round. Also floor, ceil, trunc, sign'],
      ['min(', 'min(a, b, …)', 'Smallest'],
      ['max(', 'max(a, b, …)', 'Largest'],
      ['sum(', 'sum(a, b, …)', 'Total'],
      ['avg(', 'avg(a, b, …)', 'Average (mean)'],
      ['rms(', 'rms(a, b, …)', 'Root mean square'],
      ['hypot(', 'hypot(a, b)', '√(a² + b²)'],
      ['mod(', 'mod(a, b)', 'Remainder'],
      ['gcd(', 'gcd(a, b)', 'Greatest common divisor'],
      ['lcm(', 'lcm(a, b)', 'Least common multiple'],
      ['fact(', 'fact(n)', 'Factorial (also n!)'],
      ['nCr(', 'nCr(n, r)', 'Combinations'],
      ['nPr(', 'nPr(n, r)', 'Permutations'],
      ['rand(', 'rand()', 'A random number from 0 to 1'],
    ]],
    ['Bits and bases', [
      ['0x', '0x1F   0b1010', 'Enter hex or binary. Whole results also show HEX and BIN'],
      ['and(', 'and(a, b)', 'Bitwise AND of whole numbers'],
      ['or(', 'or(a, b)', 'Bitwise OR'],
      ['xor(', 'xor(a, b)', 'Bitwise exclusive OR'],
      ['not(', 'not(a)', 'Invert all 32 bits'],
      ['shl(', 'shl(a, n)', 'Shift left n places'],
      ['shr(', 'shr(a, n)', 'Shift right n places'],
    ]],
    ['Equations and statistics', [
      ['simul(', 'simul(a1, b1, c1, a2, b2, c2)', 'Two equations a·x + b·y = c, row by row. 12 values for three unknowns, 20 for four. Roots go to x, y, z, t'],
      ['quad(', 'quad(a, b, c)', 'Roots of a·x² + b·x + c = 0, stored in x1 and x2'],
      ['cubic(', 'cubic(a, b, c, d)', 'Roots of a·x³ + b·x² + c·x + d = 0, stored in x1, x2 and x3'],
      ['solve(', 'solve(expr, x, guess)', 'The x near the guess where expr is 0'],
      ['sd(', 'sd(a, b, …)', 'Standard deviation of a sample'],
      ['psd(', 'psd(a, b, …)', 'Standard deviation of a whole population'],
      ['slope(', 'slope(x1, y1, x2, y2, …)', 'Slope of the best straight line through the points'],
      ['icept(', 'icept(x1, y1, x2, y2, …)', 'Where that line crosses x = 0'],
    ]],
    ['Programming and calculus', [
      ['if(', 'if(test, then, else)', 'Choose a value. Tests: <  >  <=  >=  ==  !='],
      ['sigma(', 'sigma(expr, x, from, to)', 'Sum of expr for x = from … to, in whole steps'],
      ['prod(', 'prod(expr, x, from, to)', 'Product of expr for x = from … to'],
      ['integ(', 'integ(expr, x, from, to)', 'Definite integral'],
      ['deriv(', 'deriv(expr, x, at)', 'Slope of expr at a point'],
    ]],
  ];

  const EXAMPLES = [
    { name: 'divider', params: ['vin', 'r1', 'r2'], desc: 'Voltage divider output, across r2', body: 'vin × r2 ÷ (r1 + r2)' },
    { name: 'xc', params: ['f', 'c'], desc: 'Capacitive reactance in ohms', body: '1 ÷ (2π × f × c)' },
    { name: 'xl', params: ['f', 'l'], desc: 'Inductive reactance in ohms', body: '2π × f × l' },
    { name: 'fres', params: ['l', 'c'], desc: 'LC resonant frequency in hertz', body: '1 ÷ (2π × √(l × c))' },
    { name: 'fcut', params: ['r', 'c'], desc: 'RC filter cutoff frequency in hertz', body: '1 ÷ (2π × r × c)' },
    { name: 'ledr', params: ['vs', 'vf', 'i'], desc: 'LED series resistor, as the nearest E12 value', body: '# voltage left for the resistor\nvr = vs − vf\n# Ohm’s law, then the nearest standard value\ne12(vr ÷ i)' },
    { name: 't555', params: ['ra', 'rb', 'c'], desc: '555 astable frequency in hertz', body: '1.44 ÷ ((ra + 2 × rb) × c)' },
    { name: 'zrc', params: ['f', 'r', 'c'], desc: 'Series RC impedance (complex)', body: 'w = 2π × f\nr + 1 ÷ (j × w × c)' },
  ];

  const HELP =
    '<h4>Prefixes</h4><p>Enter the number, press <b>SHIFT</b>, then the digit key under the prefix you want: <b>7</b> T, <b>8</b> G, <b>9</b> M, <b>4</b> k, <b>5</b> m, <b>6</b> µ, <b>1</b> n, <b>2</b> p, <b>3</b> f. ' +
    'The keyboard works the same way: type the number, tap the <b>Shift</b> key by itself (SHIFT lights up on the screen), then press the digit. Tap Shift again to cancel. Holding Shift with another key is still ordinary typing, so <code>*</code> and <code>(</code> work as usual. ' +
    'You can also type the letter right after the number: <code>4.7k</code>, <code>100n</code>, <code>2.2u</code>, <code>1M</code>. <code>4k7</code> and <code>2R2</code> work too.</p>' +
    '<p><b>SHIFT 0</b> (ENG) and <b>SHIFT .</b> (←ENG) move a result to the next prefix down or up. The screen button <b>SI</b> changes how results are written.</p>' +
    '<h4>Carrying on</h4><p><code>Ans</code> is the last result. Start with an operator to continue from it. Right after a result that includes −, so press <b>AC</b> first when a new entry begins with a negative number. <code>r1 = 4.7k</code> stores a value; use <code>r1</code> afterward. On the keys, <b>SHIFT STO</b> does the same after a value: <code>4.7k→A</code>. The letter keys A to F are six ready-made names (and the hex digits: <code>0x2F</code>). ↑ and ↓ bring back earlier entries.</p>' +
    '<h4>Written the way you say it</h4><p><code>2π</code> and <code>3(4+5)</code> multiply without a × sign, and that is done before ÷: <code>1÷2π</code> is 1/(2π). <code>200 + 10%</code> is 220. A missing <code>)</code> at the end is filled in.</p>' +
    '<h4>Parallel and complex</h4><p><code>10k ∥ 15k</code> (keyboard: <code>||</code>) or <code>par(10k, 15k, 22k)</code>. Complex values use <code>j</code>, before or after the number: <code>3+4j</code>, <code>3+j4</code>, or polar <code>10∠30</code> (keyboard: <code>@</code>). <b>RECT</b> / <b>POLAR</b> on the screen sets how they are shown.</p>' +
    '<h4>Programs</h4><p>A program is a formula with a name. Type <code>tau(r, c) = r × c</code> in the entry line, or use the Programs tab for several steps. Then <code>tau(10k, 100n)</code> works like any function.</p>' +
    '<h4>Keys and buttons</h4><p>Enter is =, Esc clears. Click a result to copy it. The two small buttons above the screen switch between light and dark and open or close this panel.</p>';

  const svg = (d) => '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const ICON = {
    moon: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    list: svg('<path d="M4 6h16M4 12h16M4 18h16"/>'),
  };

  function mount(root, params) {
    params = params || {};
    const id = 'egc' + ++count + '-';
    const eng = createEngine();
    const env = eng.env;
    const saved = store.get() || {};
    const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const st = {
      theme: saved.theme === 'dark' ? 'dark' : 'light', // light unless the visitor chose dark
      panel: false,       // the Menu panel starts closed on every visit: only the calculator shows
      fmt: FORMATS.some((f) => f[0] === saved.fmt) ? saved.fmt : 'si',
      digits: DIGITS.indexOf(saved.digits) >= 0 ? saved.digits : 9,
      polar: !!saved.polar,
      tab: TABS.some((t) => t[0] === saved.tab) ? saved.tab : 'history',
      hist: Array.isArray(saved.hist) ? saved.hist.filter((h) => h && typeof h.e === 'string') : [],
      kb: false,          // phone keyboard allowed in the entry line
      shift: false,
      engShift: 0,        // ENG / ←ENG steps applied to the result on screen
      last: null,         // {expr, value} of the result on screen
      view: { kind: 'idle' },
      fresh: false,       // nothing typed since the last =
      histPos: -1,
      edit: null,         // program being edited
      msg: null,          // {text, bad} under the program form
    };
    env.angle = saved.angle === 'rad' ? 'rad' : 'deg';
    const num = (x) => (typeof x === 'number' && isFinite(x) ? x : 0);
    const unpack = (v) => (Array.isArray(v) ? C(num(v[0]), num(v[1])) : null);
    Object.keys(saved.vars || {}).forEach((k) => { const v = unpack(saved.vars[k]); if (v && IDENT.test(k)) env.vars[k] = v; });
    (Array.isArray(saved.progs) ? saved.progs : EXAMPLES).forEach((pr) => { try { eng.define(pr); } catch (e) { /* skip a program that no longer checks out */ } });
    env.ans = unpack(saved.ans);
    if (env.ans && st.hist.length && st.hist[st.hist.length - 1].v) st.last = { expr: st.hist[st.hist.length - 1].e, value: env.ans };

    function save() {
      const vars = {};
      Object.keys(env.vars).forEach((k) => { vars[k] = [env.vars[k].r, env.vars[k].i]; });
      store.set({
        theme: st.theme, angle: env.angle, fmt: st.fmt, digits: st.digits, polar: st.polar, tab: st.tab,
        hist: st.hist.slice(-60), vars: vars, ans: env.ans ? [env.ans.r, env.ans.i] : null,
        progs: Object.keys(env.progs).map((k) => { const pr = env.progs[k]; return { name: pr.name, params: pr.params, body: pr.body, desc: pr.desc }; }),
      });
    }

    /* ---------- structure ---------- */
    const keyHtml = (k, where, n) =>
      `<button type="button" class="egc-key${k.cls ? ' ' + k.cls : ''}" data-k="${where}${n}"${k.s ? ' data-s' : ''} aria-label="${esc(k.say || k.l)}${k.s ? ', shift: ' + esc(k.sSay || k.s) : ''}">` +
      (k.s ? `<span class="egc-k2" aria-hidden="true">${esc(k.s)}</span>` : '') + `<span class="egc-k1" aria-hidden="true">${esc(k.l)}</span></button>`;
    const host = document.createElement('div');
    host.className = 'egc-host';
    host.innerHTML =
      '<div class="egc">' +
      '<div class="egc-body">' +
      '<div class="egc-unit">' +
      '<div class="egc-top"><button type="button" class="egc-mini" data-do="theme"></button>' +
      `<button type="button" class="egc-mini" data-do="panel" aria-expanded="false" aria-controls="${id}side" title="History, variables, constants, functions, programs and help">${ICON.list}<span>Menu</span></button></div>` +
      '<div class="egc-screen">' +
      '<div class="egc-flags">' +
      '<button type="button" class="egc-flag" data-flag="angle"></button>' +
      '<button type="button" class="egc-flag" data-flag="fmt"></button>' +
      '<button type="button" class="egc-flag" data-flag="digits"></button>' +
      '<button type="button" class="egc-flag" data-flag="polar"></button>' +
      (coarse ? '<button type="button" class="egc-flag" data-flag="kb"></button>' : '') +
      '<span class="egc-flag egc-shiftflag" aria-hidden="true">SHIFT</span></div>' +
      '<div class="egc-prev"></div>' +
      `<input class="egc-in" id="${id}in" type="text" inputmode="none" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Calculation" placeholder="Type or press the keys">` +
      '<button type="button" class="egc-res" title="Copy the result"></button>' +
      '<div class="egc-alt"></div></div>' +
      '<div class="egc-keys egc-hex" role="group" aria-label="Letters A to F: variables and hex digits">' + HEXK.map((k, n) => keyHtml(k, 'h', n)).join('') + '</div>' +
      '<div class="egc-keys egc-fn" role="group" aria-label="Function keys">' + FNK.map((k, n) => keyHtml(k, 'f', n)).join('') + '</div>' +
      '<div class="egc-keys egc-pad" role="group" aria-label="Number keys">' + PAD.map((k, n) => keyHtml(k, 'p', n)).join('') + '</div>' +
      '<p class="egc-tip"></p></div>' +
      `<div class="egc-side" id="${id}side" hidden>` +
      '<div class="egc-tabs" role="tablist" aria-label="Calculator panels">' + TABS.map((t) => `<button type="button" class="egc-tab" role="tab" data-tab="${t[0]}">${t[1]}</button>`).join('') +
      '<button type="button" class="egc-x egc-close" data-do="panel" aria-label="Close the panel" title="Close">×</button></div>' +
      '<div class="egc-pane" role="tabpanel" tabindex="0"></div></div>' +
      '</div><p class="egc-vh" aria-live="polite"></p></div>';
    root.appendChild(host);
    const box = host.firstChild;
    const $ = (sel) => host.querySelector(sel);
    const input = $('.egc-in'), res = $('.egc-res'), alt = $('.egc-alt'), prev = $('.egc-prev'), pane = $('.egc-pane'), tip = $('.egc-tip'), live = $('.egc-vh');
    const TIP = 'Number, then SHIFT and a digit key for its prefix: 4.7 SHIFT 4 is 4.7k. On a keyboard, tap Shift and then the digit, or type the letter: 4.7k.';
    let tipTimer = 0;
    function say(text) { // a short note in place of the tip line
      tip.textContent = text;
      tip.classList.add('note');
      clearTimeout(tipTimer);
      tipTimer = setTimeout(() => { tip.textContent = TIP; tip.classList.remove('note'); }, 4200);
    }
    const fo = (extra) => Object.assign({ fmt: st.fmt, digits: st.digits, polar: st.polar, angle: env.angle }, extra);
    const show = (z) => format(z, fo());

    /* ---------- painting ---------- */
    function paintChrome() {
      const dark = st.theme === 'dark';
      box.dataset.theme = st.theme;
      box.classList.toggle('shift', st.shift);
      box.classList.toggle('open', st.panel);
      $('.egc-side').hidden = !st.panel;
      const tb = $('[data-do="theme"]'), pb = $('.egc-top [data-do="panel"]');
      tb.innerHTML = dark ? ICON.sun : ICON.moon;
      tb.title = dark ? 'Light colors' : 'Dark colors';
      tb.setAttribute('aria-label', dark ? 'Switch to light colors' : 'Switch to dark colors');
      pb.setAttribute('aria-expanded', String(st.panel));
      const f = FORMATS.find((x) => x[0] === st.fmt) || FORMATS[0];
      const flag = (name, text, title) => { const b = $('[data-flag="' + name + '"]'); if (b) { b.textContent = text; b.title = title; b.setAttribute('aria-label', title); } };
      flag('angle', env.angle === 'deg' ? 'DEG' : 'RAD', 'Angles in ' + (env.angle === 'deg' ? 'degrees' : 'radians') + '. Press to change');
      flag('fmt', f[1], 'Number format: ' + f[2] + '. Press to change');
      flag('digits', st.digits + ' DIG', 'Up to ' + st.digits + ' significant digits. Press to change');
      flag('polar', st.polar ? 'POLAR' : 'RECT', 'Complex results in ' + (st.polar ? 'polar' : 'rectangular') + ' form. Press to change');
      flag('kb', st.kb ? 'KBD ON' : 'KBD OFF', 'Phone keyboard for the entry line: ' + (st.kb ? 'on' : 'off'));
      input.setAttribute('inputmode', st.kb ? 'text' : 'none');
      host.querySelectorAll('.egc-tab').forEach((b) => { const on = b.dataset.tab === st.tab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    }
    const altText = (z, roots) => below(z, fo({ shift: st.engShift }), roots);
    function paintScreen() {
      const v = st.view;
      res.className = 'egc-res';
      let text = '', sub = '';
      if (v.kind === 'final' && st.last) { text = format(st.last.value, fo({ shift: st.engShift })); sub = altText(st.last.value, st.last.roots); }
      else if (v.kind === 'saved') { text = v.text; res.classList.add('note'); }
      else if (v.kind === 'error') { text = v.msg; res.classList.add('err'); }
      else if (v.kind === 'preview') {
        res.classList.add('dim');
        if (v.r.kind === 'value') { text = show(v.r.value); sub = altText(v.r.value, v.r.roots); }
        else { text = 'Enter saves ' + v.r.name + '(' + v.r.params.join(', ') + ')'; res.classList.add('note'); }
      }
      res.textContent = text;
      alt.textContent = sub;
      alt.title = sub;
      fitResult();
      const typing = input.value.trim() !== '';
      prev.textContent = !st.last ? '' : typing ? 'Ans = ' + show(st.last.value) : st.last.expr + ' =';
      res.disabled = !(v.kind === 'final' || (v.kind === 'preview' && v.r.kind === 'value'));
    }
    /** Long results and messages are made smaller to stay on one line, so the screen never changes height. */
    function fitResult() {
      [[res, 10], [alt, 8.5]].forEach(([el, least]) => {
        el.style.fontSize = '';
        const room = el.clientWidth;
        if (!room || el.scrollWidth <= room) return;
        const size = parseFloat(window.getComputedStyle(el).fontSize) || 16;
        el.style.fontSize = Math.max(least, Math.floor(((size * room) / el.scrollWidth) * 0.98 * 10) / 10) + 'px';
      });
    }
    function preview() {
      const src = input.value.trim();
      if (!src) st.view = st.last ? { kind: 'final' } : { kind: 'idle' };
      else {
        try { st.view = { kind: 'preview', r: eng.run(src, { dry: true }) }; }
        catch (e) { st.view = { kind: 'idle' }; }
      }
      paintScreen();
    }

    /* ---------- panels ---------- */
    const empty = (text) => `<p class="egc-empty">${text}</p>`;
    function paneHistory() {
      if (!st.hist.length) return empty('Your calculations appear here. Press an entry to bring it back, or its result to use the value.');
      return '<ul class="egc-list">' + st.hist.map((h, n) => {
        const out = h.v ? esc(show(unpack(h.v))) : 'saved';
        return `<li class="egc-pair"><button type="button" class="egc-row egc-m" data-load="${n}" title="Bring this entry back">${esc(h.e)}</button>` +
          (h.v ? `<button type="button" class="egc-row egc-m egc-val" data-use="${n}" title="Use this value">= ${out}</button>` : `<span class="egc-row egc-m egc-val">${out}</span>`) + '</li>';
      }).reverse().join('') + '</ul><div class="egc-foot"><button type="button" class="egc-btn" data-do="clear-hist">Clear history</button></div>';
    }
    function paneVars() {
      const names = Object.keys(env.vars).sort();
      const head = '<p class="egc-note">Type <code>r1 = 4.7k</code> and press Enter to store a value. <code>Ans</code> is always the last result.</p>';
      if (!names.length) return head + empty('No variables yet.');
      return head + '<ul class="egc-list">' + names.map((k) =>
        `<li class="egc-pair"><button type="button" class="egc-row" data-ins="${esc(k)}" title="Enter ${esc(k)}"><b class="egc-m">${esc(k)}</b><span class="egc-m egc-val">${esc(show(env.vars[k]))}</span></button>` +
        `<button type="button" class="egc-x" data-del-var="${esc(k)}" aria-label="Delete ${esc(k)}">×</button></li>`).join('') +
        '</ul><div class="egc-foot"><button type="button" class="egc-btn" data-do="clear-vars">Delete all</button></div>';
    }
    function paneConsts() {
      const row = (ins, sym, val, what) => `<li><button type="button" class="egc-row" data-ins="${ins}"><b class="egc-m">${sym}</b><span class="egc-m egc-val">${val}</span><span class="egc-sub">${what}</span></button></li>`;
      return '<ul class="egc-list">' + row('π', 'π', '3.14159265', 'Pi. Also typed as pi') + row('e', 'e', '2.71828183', 'Base of natural logs') + row('j', 'j', '√−1', 'Imaginary unit') +
        CONSTS.map((c) => row(c[0], c[0], esc(fmtReal(c[1], { fmt: 'sci', digits: 9 })) + ' ' + c[2], c[3])).join('') + '</ul>';
    }
    function paneFuncs() {
      return REF.map((g) => `<h4>${g[0]}</h4><ul class="egc-list">` + g[1].map((f) =>
        `<li><button type="button" class="egc-row" data-ins="${esc(f[0])}"><b class="egc-m">${esc(f[1])}</b><span class="egc-sub">${esc(f[2])}</span></button></li>`).join('') + '</ul>').join('');
    }
    function paneProgs() {
      const msg = st.msg ? `<p class="egc-msg${st.msg.bad ? ' bad' : ''}" role="status">${esc(st.msg.text)}</p>` : '';
      if (st.edit) {
        const ed = st.edit;
        return `<form class="egc-form" novalidate><h4>${ed.orig ? 'Edit ' + esc(ed.orig) : 'New program'}</h4>` +
          `<label for="${id}pn">Name</label><input id="${id}pn" name="name" class="egc-m" value="${esc(ed.name)}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="divider">` +
          `<label for="${id}pp">Inputs, separated by commas</label><input id="${id}pp" name="params" class="egc-m" value="${esc(ed.params)}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="vin, r1, r2">` +
          `<label for="${id}pd">What it works out (optional)</label><input id="${id}pd" name="desc" value="${esc(ed.desc)}" autocomplete="off" placeholder="Voltage divider output">` +
          `<label for="${id}pb">Steps, one per line. The last line is the answer</label><textarea id="${id}pb" name="body" class="egc-m" rows="6" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="vin × r2 ÷ (r1 + r2)">${esc(ed.body)}</textarea>` +
          '<p class="egc-note">A step can store a value for later steps: <code>vr = vs − vf</code>. Lines starting with <code>#</code> are notes.</p>' + msg +
          '<div class="egc-foot"><button type="submit" class="egc-btn pri">Save program</button><button type="button" class="egc-btn" data-do="cancel-edit">Cancel</button>' +
          (ed.orig ? '<button type="button" class="egc-btn danger" data-do="del-prog">Delete</button>' : '') + '</div></form>';
      }
      const names = Object.keys(env.progs).sort();
      return '<p class="egc-note">Programs are your own functions. Press one to use it, then fill in the values: <code>divider(12, 10k, 4.7k)</code>.</p>' + msg +
        (names.length ? '<ul class="egc-list">' + names.map((k) => {
          const pr = env.progs[k];
          return `<li class="egc-pair"><button type="button" class="egc-row" data-ins="${esc(k)}("><b class="egc-m">${esc(eng.sig(pr))}</b><span class="egc-sub">${esc(pr.desc || pr.body.split('\n').filter((s) => s.trim() && s.trim()[0] !== '#').pop() || '')}</span></button>` +
            `<button type="button" class="egc-btn" data-edit="${esc(k)}" aria-label="Edit ${esc(k)}">Edit</button></li>`;
        }).join('') + '</ul>' : empty('No programs yet.')) +
        '<div class="egc-foot"><button type="button" class="egc-btn pri" data-do="new-prog">New program</button><button type="button" class="egc-btn" data-do="examples">Restore examples</button></div>';
    }
    const PANES = { history: paneHistory, vars: paneVars, consts: paneConsts, funcs: paneFuncs, progs: paneProgs, help: () => '<div class="egc-help">' + HELP + '</div>' };
    function paintPane() {
      pane.innerHTML = PANES[st.tab]();
      pane.setAttribute('aria-label', (TABS.find((t) => t[0] === st.tab) || TABS[0])[1]);
    }
    function paintAll() { paintChrome(); paintScreen(); paintPane(); }

    /* ---------- entry line ---------- */
    const pretty = (s) => s.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−').replace(/@/g, '∠').replace(/\|\|/g, '∥').replace(/−>/g, '→');
    const STARTERS = /^(?:[+×÷^∥%!²³∠→]|⁻¹)$/;
    function setInput(text, caret) {
      input.value = text;
      const at = caret == null ? text.length : caret;
      try { input.setSelectionRange(at, at); } catch (e) { /* not focusable yet */ }
      st.fresh = false;
      st.histPos = -1;
      preview();
    }
    /* A key or a Menu line adds its text at the caret. Where the line could not be read back as it was meant, the × is put in:
     * 2 then e is 2×e (2e−3 would read as 0.002), 4.7k then A is 4.7k×A (kA is no name), 2 then 10ˣ is 2×10^( (not 210^(). */
    function joined(text, before, key) {
      if (key && key.l === 'EXP') return text;
      if (/(^|[^\w.])0[xX][0-9A-Fa-f]*$/.test(before) && /^[A-F]$/.test(text)) return text; // a hex digit
      if (text === '10^(') return /[\w.)π²³!%¹]$/.test(before) ? '×' + text : text;
      if ((text === 'e' || text === 'E') && /[0-9.]$/.test(before)) return '×' + text;
      if (!/^[A-Za-z]/.test(text) || !/[A-Za-zµμ]$/.test(before)) return text;
      if (text === 'j' && /[0-9.][fpnuµμmkKMGT]$/.test(before)) return text; // 1.6kj: a prefix, then the imaginary unit
      return '×' + text; // a letter after a letter would run into one unknown name: A then B is A×B, 4.7k then A is 4.7k×A, j then x is j×x
    }
    function insert(text, key) {
      let v = input.value, a = input.selectionStart == null ? v.length : input.selectionStart, b = input.selectionEnd == null ? v.length : input.selectionEnd;
      if (v === '' && env.ans && (STARTERS.test(text) || (text === '−' && st.fresh))) { v = 'Ans'; a = b = 3; }
      text = joined(text, v.slice(0, a), key);
      setInput(v.slice(0, a) + text + v.slice(b), a + text.length);
    }
    function backspace() {
      const v = input.value, a = input.selectionStart == null ? v.length : input.selectionStart, b = input.selectionEnd == null ? v.length : input.selectionEnd;
      if (a !== b) return setInput(v.slice(0, a) + v.slice(b), a);
      if (!a) return undefined;
      const chunk = /(?:[A-Za-z_][A-Za-z0-9_]*\(|Ans|⁻¹|√\()$/.exec(v.slice(0, a)); // a whole function name goes at once
      const n = chunk ? chunk[0].length : 1;
      return setInput(v.slice(0, a - n) + v.slice(a), a - n);
    }
    function clearAll() {
      if (input.value === '' && st.view.kind !== 'error') { st.last = null; st.engShift = 0; }
      input.value = '';
      st.fresh = false; // after AC a − starts a negative number; it no longer carries on from Ans
      st.histPos = -1;
      preview();
    }
    function negate() {
      const v = input.value.trim();
      if (!v) return setInput('−'); // an empty line: the start of a negative number (the − key right after a result gives Ans−)
      return setInput(/^−\(.*\)$/.test(v) ? v.slice(2, -1) : '−(' + v + ')');
    }
    function enter() {
      const src = input.value.trim();
      if (!src) return;
      let r;
      try { r = eng.run(src); }
      catch (e) {
        if (!(e instanceof CalcError) && window.console) console.error(e);
        st.view = { kind: 'error', msg: e instanceof CalcError ? e.message : 'Cannot calculate this' };
        live.textContent = st.view.msg;
        return paintScreen();
      }
      if (st.hist.length && st.hist[st.hist.length - 1].e === src) st.hist.pop();
      if (r.kind === 'def') {
        st.hist.push({ e: src });
        st.view = { kind: 'saved', text: 'Saved ' + r.name + '(' + r.params.join(', ') + ')' };
        live.textContent = st.view.text;
      } else {
        st.hist.push({ e: src, v: [r.value.r, r.value.i] });
        st.last = { expr: src, value: r.value, roots: r.roots };
        st.engShift = 0;
        st.view = { kind: 'final' };
        live.textContent = src + ' equals ' + show(r.value);
      }
      input.value = '';
      st.fresh = true;
      st.histPos = -1;
      save();
      paintScreen();
      paintPane();
    }
    function engStep(dir) {
      if (!st.last || st.view.kind !== 'final') return say('ENG moves a result to the next prefix. Work something out first.');
      const t = tidy(st.last.value);
      if (t.i !== 0 || t.r === 0 || !isFinite(t.r)) return undefined;
      if (st.fmt !== 'si' && st.fmt !== 'eng') { st.fmt = 'si'; st.engShift = 0; }
      else st.engShift = Math.max(-2, Math.min(2, st.engShift + dir));
      save();
      paintChrome();
      return paintScreen();
    }
    function recall(dir) { // ↑ ↓ through earlier entries
      if (!st.hist.length) return;
      const n = st.hist.length;
      if (st.histPos < 0 && dir > 0) return;
      const pos = st.histPos < 0 ? n - 1 : st.histPos + dir;
      if (pos < 0) return;
      if (pos >= n) { setInput(''); return; }
      setInput(st.hist[pos].e);
      st.histPos = pos;
    }

    /* ---------- keys ---------- */
    function press(k) {
      const shifted = st.shift && (k.sins != null || k.sact);
      const text = shifted ? k.sins : k.ins, act = shifted ? k.sact : k.act;
      if (act === 'shift') { st.shift = !st.shift; return paintChrome(); }
      if (st.shift) { st.shift = false; paintChrome(); }
      if (shifted && PEXP[text] !== undefined && k.cls === 'num') { // a prefix belongs right after a number
        const at = input.selectionStart == null ? input.value.length : input.selectionStart;
        if (!/[0-9.]/.test(input.value[at - 1] || '')) return say('Enter the number first, then SHIFT and the prefix: 4.7 SHIFT 4 for 4.7k.');
      }
      if (act === 'enter') return enter();
      if (act === 'back') return backspace();
      if (act === 'clear') return clearAll();
      if (act === 'negate') return negate();
      if (act === 'eng') return engStep(1);
      if (act === 'engback') return engStep(-1);
      if (text != null) return insert(text, k);
      return undefined;
    }
    let before = ''; // the entry line as it was before the latest typed change
    const keyOf = (el) => { const b = el.closest('.egc-key'); if (!b) return null; const c = b.dataset.k; return (c[0] === 'f' ? FNK : c[0] === 'h' ? HEXK : PAD)[Number(c.slice(1))]; };
    const focusEntry = () => { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } };

    box.addEventListener('mousedown', (e) => { if (e.target.closest('.egc-key, .egc-flag, [data-ins], [data-use], [data-load]')) e.preventDefault(); }); // keep the caret in the entry line
    box.addEventListener('click', (e) => {
      const t = e.target;
      const k = keyOf(t);
      if (k) { press(k); if (!coarse || st.kb) focusEntry(); return; }
      const b = t.closest('button');
      if (!b) return;
      if (b.dataset.flag) {
        const f = b.dataset.flag;
        if (f === 'angle') env.angle = env.angle === 'deg' ? 'rad' : 'deg';
        else if (f === 'fmt') { st.fmt = FORMATS[(FORMATS.findIndex((x) => x[0] === st.fmt) + 1) % FORMATS.length][0]; st.engShift = 0; }
        else if (f === 'digits') st.digits = DIGITS[(DIGITS.indexOf(st.digits) + 1) % DIGITS.length];
        else if (f === 'polar') st.polar = !st.polar;
        else if (f === 'kb') { st.kb = !st.kb; paintChrome(); if (st.kb) focusEntry(); else input.blur(); return undefined; }
        save();
        paintChrome();
        preview();
        return paintPane();
      }
      if (b === res) {
        const z = st.view.kind === 'final' ? st.last.value : st.view.r.value;
        const text = format(z, fo({ shift: st.view.kind === 'final' ? st.engShift : 0 }));
        if (EL && EL.ui && EL.ui.copy) EL.ui.copy(text);
        else if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => say('Copied ' + text), () => say('Copy failed'));
        return undefined;
      }
      if (b.dataset.tab) { st.tab = b.dataset.tab; st.msg = null; save(); paintChrome(); return paintPane(); }
      if (b.dataset.ins != null) { insert(b.dataset.ins); return focusEntry(); }
      if (b.dataset.load != null) { setInput(st.hist[Number(b.dataset.load)].e); return focusEntry(); }
      if (b.dataset.use != null) { insert(toEntry(unpack(st.hist[Number(b.dataset.use)].v))); return focusEntry(); }
      if (b.dataset.delVar != null) { delete env.vars[b.dataset.delVar]; save(); preview(); return paintPane(); }
      if (b.dataset.edit != null) {
        const pr = env.progs[b.dataset.edit];
        st.edit = { orig: pr.name, name: pr.name, params: pr.params.join(', '), desc: pr.desc, body: pr.body };
        st.msg = null;
        return paintPane();
      }
      const todo = b.dataset.do;
      if (todo === 'theme') { st.theme = st.theme === 'dark' ? 'light' : 'dark'; save(); return paintChrome(); }
      if (todo === 'panel') {
        st.panel = !st.panel;
        paintChrome();
        if (st.panel) paintPane();
        else $('.egc-top [data-do="panel"]').focus();
        return undefined;
      }
      if (todo === 'clear-hist') { st.hist = []; save(); return paintPane(); }
      if (todo === 'clear-vars') { Object.keys(env.vars).forEach((k) => delete env.vars[k]); save(); preview(); return paintPane(); }
      if (todo === 'new-prog') { st.edit = { orig: null, name: '', params: '', desc: '', body: '' }; st.msg = null; paintPane(); const f = pane.querySelector('input'); if (f) f.focus(); return undefined; }
      if (todo === 'cancel-edit') { st.edit = null; st.msg = null; return paintPane(); }
      if (todo === 'del-prog') { eng.remove(st.edit.orig); st.msg = { text: 'Deleted ' + st.edit.orig + '.' }; st.edit = null; save(); preview(); return paintPane(); }
      if (todo === 'examples') {
        let n = 0;
        EXAMPLES.forEach((pr) => { try { eng.define(pr); n++; } catch (err) { /* the name is in use as a variable */ } });
        st.msg = { text: 'Restored ' + n + ' example programs.' };
        save();
        preview();
        return paintPane();
      }
      return undefined;
    });
    pane.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target, ed = st.edit;
      if (!ed) return;
      Object.assign(ed, { name: f.elements.name.value.trim(), params: f.elements.params.value, desc: f.elements.desc.value.trim(), body: f.elements.body.value });
      const params = ed.params.split(',').map((s) => s.trim()).filter(Boolean);
      try {
        if (ed.name !== ed.orig && ed.name in env.progs) fail('There is already a program called ' + ed.name);
        eng.define({ name: ed.name, params: params, body: ed.body, desc: ed.desc });
        if (ed.orig && ed.orig !== ed.name) eng.remove(ed.orig);
      } catch (err) {
        if (!(err instanceof CalcError) && window.console) console.error(err);
        st.msg = { text: err instanceof CalcError ? err.message : 'This program could not be saved', bad: true };
        return paintPane();
      }
      st.msg = { text: 'Saved. Use it as ' + ed.name + '(' + params.join(', ') + ').' };
      st.edit = null;
      save();
      preview();
      paintPane();
    });
    $('.egc-tabs').addEventListener('keydown', (e) => { // arrow keys move between tabs
      const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      const n = TABS.findIndex((t) => t[0] === st.tab);
      st.tab = TABS[(n + dir + TABS.length) % TABS.length][0];
      st.msg = null;
      save();
      paintChrome();
      paintPane();
      $('.egc-tab[aria-selected="true"]').focus();
    });
    /* The keyboard's Shift key, tapped by itself, is the calculator's SHIFT: the next key gives what is
     * printed above it (4 → k, 0 → ENG). Held down with another key it is ordinary typing. */
    const BY_CHAR = {};
    PAD.concat(FNK).forEach((k) => { if (k.ins && k.ins.length === 1 && (k.sins != null || k.sact) && !BY_CHAR[k.ins]) BY_CHAR[k.ins] = k; });
    let shiftAlone = false;
    box.addEventListener('mousedown', () => { shiftAlone = false; }); // Shift-click is not a tap
    input.addEventListener('blur', () => { shiftAlone = false; });
    input.addEventListener('keyup', (e) => {
      if (e.key !== 'Shift' || !shiftAlone) return;
      shiftAlone = false;
      st.shift = !st.shift;
      paintChrome();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Shift') { if (!e.repeat) shiftAlone = true; return; }
      shiftAlone = false;
      if (st.shift && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const code = e.code || ''; // number-pad keys count as digits whatever Num Lock says
        const k = BY_CHAR[/^Numpad\d$/.test(code) ? code.slice(6) : code === 'NumpadDecimal' ? '.' : e.key];
        if (k) { e.preventDefault(); press(k); before = input.value; return; }
        st.shift = false; // any other key lets SHIFT go, as on the keypad
        paintChrome();
      }
      if (e.key === 'Enter') { e.preventDefault(); enter(); }
      else if (e.key === 'Escape') { if (input.value !== '' || st.view.kind === 'error') { e.preventDefault(); e.stopPropagation(); clearAll(); } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); recall(-1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); recall(1); }
    });
    input.addEventListener('input', () => {
      const at = input.selectionStart == null ? input.value.length : input.selectionStart;
      let v = pretty(input.value), caret = pretty(input.value.slice(0, at)).length;
      if (before === '' && env.ans && (STARTERS.test(v) || (v === '−' && st.fresh))) { v = 'Ans' + v; caret = v.length; }
      setInput(v, caret);
      before = input.value;
    });
    const sync = () => { before = input.value; };
    box.addEventListener('click', sync);
    input.addEventListener('keyup', sync);

    // refit the result when the calculator's width changes (window resized, phone turned, Menu opened)
    const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(() => fitResult()) : null;
    if (watch) watch.observe($('.egc-screen'));
    tip.textContent = TIP;
    if (params.expr) input.value = pretty(String(params.expr));
    paintAll();
    preview();
    sync();

    const plain = (z) => { const t = tidy(z); return t.i === 0 ? t.r : { re: t.r, im: t.i }; };
    return {
      state: () => ({
        theme: st.theme, panel: st.panel, angle: env.angle, format: st.fmt, expression: input.value,
        value: st.last ? plain(st.last.value) : null, text: st.last ? show(st.last.value) : '',
        programs: Object.keys(env.progs).sort(), variables: Object.keys(env.vars).sort(),
      }),
      set(patch) {
        if (!patch) return;
        if (patch.theme === 'light' || patch.theme === 'dark') st.theme = patch.theme;
        if (patch.panel != null) st.panel = !!patch.panel;
        if (patch.tab && PANES[patch.tab]) st.tab = patch.tab;
        if (patch.angle === 'deg' || patch.angle === 'rad') env.angle = patch.angle;
        if (FORMATS.some((f) => f[0] === patch.format)) st.fmt = patch.format;
        if (patch.expression != null) setInput(pretty(String(patch.expression)));
        paintAll();
        if (patch.enter) enter();
        sync();
      },
      destroy() { clearTimeout(tipTimer); if (watch) watch.disconnect(); host.remove(); },
    };
  }

  /* The calculator in a small window that floats over the page: EngCalc.open({expr}). There is one
   * window; opening it again brings it back, with a new entry line when expr is given. It stays open
   * from page to page until it is closed, and can be dragged by its bar. */
  let floater = null;
  function open(opts) {
    opts = opts || {};
    if (floater && floater.el.isConnected) {
      if (opts.expr != null) floater.calc.set({ expression: opts.expr });
      return floater.calc;
    }
    const el = document.createElement('div');
    el.className = 'egc-float';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Engineering calculator');
    el.innerHTML = '<div class="egc-float-bar"><span>Calculator</span><button type="button" class="egc-float-x" aria-label="Close the calculator" title="Close">×</button></div><div class="egc-float-body"></div>';
    document.body.appendChild(el);
    const calc = mount(el.querySelector('.egc-float-body'), { expr: opts.expr });
    const bar = el.querySelector('.egc-float-bar');
    let grab = null;
    bar.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      const r = el.getBoundingClientRect();
      grab = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener('pointermove', (e) => {
      if (!grab) return;
      const w = el.offsetWidth, hgt = el.offsetHeight;
      el.style.left = Math.max(0, Math.min(window.innerWidth - w, e.clientX - grab.dx)) + 'px';
      el.style.top = Math.max(0, Math.min(window.innerHeight - Math.min(hgt, 60), e.clientY - grab.dy)) + 'px';
      el.style.right = el.style.bottom = 'auto';
    });
    const drop = () => { grab = null; };
    bar.addEventListener('pointerup', drop);
    bar.addEventListener('pointercancel', drop);
    // The window widens to the right when the Menu opens. Once it has been moved it is held by its left
    // edge, so pull it back in if the wider window would run off the screen.
    const keepIn = () => {
      if (!el.style.left) return;
      const l = parseFloat(el.style.left) || 0, nl = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, l));
      if (nl !== l) el.style.left = nl + 'px';
    };
    const sized = typeof ResizeObserver === 'function' ? new ResizeObserver(keepIn) : null;
    if (sized) sized.observe(el);
    window.addEventListener('resize', keepIn);
    el.querySelector('.egc-float-x').addEventListener('click', () => {
      if (sized) sized.disconnect();
      window.removeEventListener('resize', keepIn);
      calc.destroy();
      el.remove();
      floater = null;
    });
    floater = { el: el, calc: calc };
    return calc;
  }

  window.EngCalc = Object.assign({ mount: mount, open: open, examples: EXAMPLES }, api);
  if (!EL || !EL.sim) return;
  EL.engcalc = window.EngCalc;

  EL.sim('eng-calculator', {
    title: 'Engineering calculator',
    kind: 'tool',
    category: 'calculator',
    subcategory: 'reference-tools',
    description: 'A programmable calculator for electronics. Enter values with their prefix (4.7 SHIFT k) and read results with one. Menu on the calculator opens history, variables, constants, functions, programs and help.',
    defaults: {},
    create(root, params) {
      return mount(root, params);
    },
  });
})();
