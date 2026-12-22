/* Electronics Online — core namespace, utilities, storage and content registry.
 * Every other script attaches to window.EL. Content files only need the
 * registration functions at the bottom of this file (EL.lesson, EL.lab, ...).
 */
(function () {
  'use strict';
  const EL = (window.EL = window.EL || {});
  EL.version = '1.0.0';

  /* ------------------------------------------------------------------ utils */
  const U = (EL.util = {});

  U.esc = (s) =>
    String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  /** h('div.card#id', {attrs}, children...) — tiny DOM builder. */
  U.h = function (sel, attrs, ...kids) {
    const m = String(sel).match(/^([a-z0-9-]+)?((?:[.#][\w-]+)*)$/i) || [];
    const node = document.createElement(m[1] || 'div');
    (m[2] || '').replace(/([.#])([\w-]+)/g, (_, t, v) => {
      if (t === '.') node.classList.add(v);
      else node.id = v;
    });
    if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) {
      kids.unshift(attrs);
      attrs = null;
    }
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'html') node.innerHTML = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'class') node.className += (node.className ? ' ' : '') + v;
        else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
        else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else if (k === 'dataset') Object.assign(node.dataset, v);
        else node.setAttribute(k, v === true ? '' : v);
      }
    }
    const add = (k) => {
      if (k == null || k === false) return;
      if (Array.isArray(k)) return k.forEach(add);
      node.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
    };
    kids.forEach(add);
    return node;
  };

  U.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.uid = (p = 'id') => p + '-' + Math.random().toString(36).slice(2, 9);
  U.debounce = (fn, ms = 150) => {
    let t;
    return (...a) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...a), ms);
    };
  };
  U.slug = (s) =>
    String(s)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
  U.shuffle = (arr, rng) => {
    const a = arr.slice();
    const r = rng ? () => rng.next() : Math.random;
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  U.today = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  U.fmtTime = (sec) => {
    sec = Math.max(0, Math.round(sec));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m + ':' + String(s).padStart(2, '0');
  };

  /** Seeded random generator: rng.next() in [0,1), int(a,b), pick(arr), range(a,b,step). */
  U.rng = function (seed) {
    let s = (seed == null ? Math.floor(Math.random() * 2 ** 31) : seed) >>> 0 || 1;
    const next = () => {
      // mulberry32
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const api = {
      seed: s,
      next,
      int: (a, b) => a + Math.floor(next() * (b - a + 1)),
      pick: (arr) => arr[Math.floor(next() * arr.length)],
      bool: (p = 0.5) => next() < p,
      range: (a, b, step = 1) => a + step * Math.floor(next() * (Math.floor((b - a) / step) + 1)),
      shuffle: (arr) => U.shuffle(arr, api),
      /** A standard E-series resistor value in [min,max] ohms. */
      resistor: (min = 100, max = 100000, series = 'E12') => {
        const base = U.E[series] || U.E.E12;
        const opts = [];
        for (let dec = 1; dec <= 1e7; dec *= 10) base.forEach((b) => {
          const v = Math.round(b * dec * 100) / 100;
          if (v >= min && v <= max) opts.push(v);
        });
        return opts[Math.floor(next() * opts.length)];
      },
    };
    return api;
  };
  U.E = {
    E6: [1.0, 1.5, 2.2, 3.3, 4.7, 6.8],
    E12: [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2],
    E24: [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1],
  };

  /* -------------------------------------------- engineering number handling */
  const PREFIX = [
    [1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''],
    [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p'], [1e-15, 'f'],
  ];
  const PREFIX_VAL = { T: 1e12, G: 1e9, M: 1e6, k: 1e3, K: 1e3, '': 1, m: 1e-3, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, n: 1e-9, p: 1e-12, f: 1e-15 };

  /** Round to n significant figures and strip trailing zeros. */
  U.sig = (v, n = 3) => {
    if (!isFinite(v)) return String(v);
    if (v === 0) return '0';
    const r = Number(v.toPrecision(n));
    return String(r);
  };

  /* Counted things and everyday units never take an SI prefix: 8000 rpm, 600 At, 2000 At/m (not 8 krpm, 600 mAt). */
  const NO_PREFIX = /^(rpm|rev|cycles?|turns?|At|τ|h|min|days?|years?|poles?|bits?|bytes?|LSB|mils?|rad|steps?|levels?|counts?|pulses?|samples?|states?|gates?|words?|ft|in|lb|mi)(\/.+)?$/;

  /** A value as mantissa × 10ⁿ with a true minus sign: 1.6e-19 -> "1.6 × 10⁻¹⁹" (no power when n is 0). */
  const pow10 = (v, digits) => {
    const [m, e] = v.toExponential(digits - 1).split('e').map(Number);
    return (e === 0 ? String(m) : m + ' × 10' + U.sup(e)).replace(/-/g, '−');
  };

  /**
   * Format a value with an SI prefix: U.fmt(0.0047,'F') -> "4.7 mF".
   * Respects the "notation" setting unless opts.notation is given.
   */
  U.fmt = (v, unit = '', opts = {}) => {
    const digits = opts.digits || 3;
    const notation = opts.notation || (EL.settings && EL.settings.get('notation')) || 'engineering';
    if (v == null || Number.isNaN(v)) return '—';
    if (!isFinite(v)) return (v > 0 ? '∞' : '−∞') + (unit ? ' ' + unit : '');
    const sp = unit ? ' ' : '';
    if (v === 0) return '0' + sp + unit;
    const a = Math.abs(v);
    if (notation === 'scientific') return pow10(v, digits) + sp + unit;
    if (notation === 'plain' || !unit) {
      if (notation === 'plain' || (a >= 1e-3 && a < 1e6)) {
        const s = U.sig(v, digits);
        return (/e/.test(s) ? pow10(v, digits) : s.replace(/-/g, '−')) + sp + unit;
      }
    }
    // squared or cubed units (m², cm³), units that already carry a prefix (mA, kΩ, ms/kΩ, V/µs) and units that
    // never take one (%, ppm, dB, °, °C) get no SI prefix; kΩ/V and kV/s still work
    if (/[²³]|\^/.test(unit) || /^(%|‰|ppm|dB\w*|°\w*)$/.test(unit) || NO_PREFIX.test(unit) || unit.split('/').some((part) => U.unitScale(part))) {
      if (a >= 1e-3 && a < 1e6) return U.group(U.sig(v, digits)).replace(/-/g, '−') + sp + unit;
      const e = Math.floor(Math.log10(a));
      return (U.sig(v / 10 ** e, digits) + ' × 10' + U.sup(e)).replace(/-/g, '−') + sp + unit;
    }
    // seconds take ms, µs, ns, ps but never ks, Ms or Gs: 86,400 s, 6.3 × 10⁹ s
    if (unit === 's' && a >= 0.9995) {
      const r = Number(U.sig(v, digits));
      if (Math.abs(r) < 1e6) return U.group(String(r)).replace(/-/g, '−') + sp + unit;
      const e = Math.floor(Math.log10(Math.abs(r)));
      return (U.sig(r / 10 ** e, digits) + ' × 10' + U.sup(e)).replace(/-/g, '−') + sp + unit;
    }
    // beyond tera or below femto no prefix fits: a power of ten (3 × 10¹⁵ Hz, 1.6 × 10⁻¹⁹ J)
    if (a >= 0.9995e15) return pow10(v, digits) + sp + unit;
    for (const [f, p] of PREFIX) {
      if (a >= f * 0.9995) return U.sig(v / f, digits).replace(/-/g, '−') + sp + p + unit;
    }
    return pow10(v, digits) + sp + unit;
  };

  /** Superscript an exponent: 9 -> "⁹", -12 -> "⁻¹²". */
  const SUP_CHARS = { '-': '⁻', '−': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  U.sup = (n) => String(n).replace(/[-−0-9]/g, (c) => SUP_CHARS[c]);

  /** Group the digits of a plain number string in threes with commas: "86400" -> "86,400" (4-digit numbers stay whole). */
  U.group = (s) => String(s).replace(/^([-+−]?)(\d{5,})/, (m, sign, d) => sign + d.replace(/\B(?=(\d{3})+(?!\d))/g, ','));

  /** Shorthand for resistor values: 4700 -> "4.7 kΩ". */
  U.ohm = (v) => U.fmt(v, 'Ω', { notation: 'engineering' });

  /**
   * If a unit carries an SI prefix ("mA", "kΩ", "µF", "ms"), return {scale, base}; otherwise null.
   * U.unitScale('mA') -> {scale: 0.001, base: 'A'}
   */
  const BASE_UNITS = /^(A|V|Ω|ohm|ohms|W|Wh|VA|var|F|H|Hz|s|J|C|S|m|g|T|Wb|bps|B|b|lm|cd)$/;
  U.unitScale = (unit) => {
    const u = String(unit || '').trim();
    if (u.length < 2) return null;
    const p = u[0];
    if (!(p in PREFIX_VAL) || p === '' || !BASE_UNITS.test(u.slice(1))) return null;
    return { scale: PREFIX_VAL[p], base: u.slice(1) };
  };

  const SUPER = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };
  const RADIX = { x: [16, /^[0-9a-f]+$/i], b: [2, /^[01]+$/], o: [8, /^[0-7]+$/] };
  /** "0x1F" -> "31", "0b1010_0101" -> "165", "0o17" -> "15", "1_000" and "1 000" -> "1000"; anything after the number is kept. */
  function radixToDecimal(s) {
    s = String(s == null ? '' : s).trim();
    const m = s.match(/^([-+−]?)0([xXbBoO])([0-9a-fA-F]+(?:_[0-9a-fA-F]+)*)(?![\w.])(.*)$/);
    if (m) {
      const [base, ok] = RADIX[m[2].toLowerCase()];
      const digits = m[3].replace(/_/g, '');
      if (ok.test(digits)) return (m[1] === '-' || m[1] === '−' ? '-' : '') + parseInt(digits, base) + m[4];
    }
    // 1_000_000 and 86 400 (space or thin space before each group of three digits) group digits
    s = s.replace(/(\d)_(?=\d)/g, '$1').replace(/(\d)[ \u2009\u202f](?=\d{3}(?:[ \u2009\u202f]\d{3})*(?!\d))/g, '$1');
    // so do commas, the US way: 13,320 and 1,000,000.5 (groups of exactly three digits after a leading 1–999).
    // Any other comma between digits is a decimal comma: 1,5 and 0,470 and 12,5 mA
    s = s.replace(/^([-+−]?)([1-9]\d{0,2}(?:,\d{3})+)(?![\d,])/, (m, sign, n) => sign + n.replace(/,/g, ''));
    return s.replace(/^([-+−]?\d+),(\d+)(?![\d,.])/, '$1.$2');
  }
  /* What may follow the number in a typed answer: a unit, alone or combined ("V/µs", "A·h", "amp-hours"), spelled
     out ("12 volts", "45 degrees") or with a qualifier ("5 Vrms", "12 V dc"). Lower case; Ω is ω, µ is u. */
  const UNIT_SYM = 'v|a|ω|r|w|f|h|hz|s|j|c|t|wb|n|m|g|k|va|var|wh|ah|ev|b|bps|bd|at|lm|lx|cd|l|ε|sps|sa|' +
    'ohms?|volts?|amps?|amperes?|watts?|farads?|henrys?|henries|hertz|siemens|mhos?|joules?|coulombs?|teslas?|webers?|' +
    'newtons?|meters?|metres?|grams?|kelvins?|secs?|seconds?|bits?|bytes?|baud|strain|electronvolts?';
  const UNIT_PLAIN = 'vars|cm|dm|mins?|minutes?|hrs?|hours?|days?|years?|°[cfk]?|degs?|deg[cfk]|degrees?|celsius|centigrade|fahrenheit|' +
    '%|‰|percent|pct|ppm|db[a-z]{0,3}|decibels?|rads?|radians?|rpm|rps|cps|revs?|revolutions?|turns?|poles?|cycles?|lsbs?|counts?|' +
    'steps?|levels?|pulses?|samples?|states?|gates?|words?|lines?|ft|feet|foot|in|inch|inches|lbs?|mi|mils?|gal|gallons?|psi|bar|τ|tau|' +
    'time|constants?|electron|octaves?|decades?|div|divisions?|sq|square|cubic|rms|peak|pk|pp|p|dc|ac|avg|average|per|x|×|times|1';
  const unitToken = (prefix) => new RegExp('^(?:' + prefix + '(?:[vaw](?:rms|pp|pk|peak|p|dc|ac|avg)|' + UNIT_SYM + ')|' + UNIT_PLAIN + ')(?:\\^?-?\\d)?$');
  const UNIT_BARE = unitToken('');
  const UNIT_ANY = unitToken('[tgmkuµnpf]?');
  const unitCanon = (x) => String(x).toLowerCase().replace(/[μµ]/g, 'u').replace(/ohms?/g, 'ω').replace(/strain/g, 'ε').replace(/[⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (e) => e.replace(/./g, (c) => SUPER[c])).replace(/[\s·⋅*^]/g, '');
  /** Is `tail` a unit: the question's own unit `u`, or units this parser knows? Its first unit carries no prefix. */
  function isUnitTail(tail, u) {
    if (u && unitCanon(tail) === unitCanon(u)) return true;
    const parts = tail.toLowerCase().replace(/μ/g, 'µ').split(/[\s/·⋅*-]+/).filter(Boolean);
    return parts.length > 0 && parts.every((t, i) => (i ? UNIT_ANY : UNIT_BARE).test(t));
  }
  const PREFIX_WORD = { tera: 'T', giga: 'G', mega: 'M', meg: 'M', kilo: 'k', kil: 'k', milli: 'm', micro: 'µ', nano: 'n', pico: 'p', femto: 'f' };

  /**
   * Parse what a learner types: "4.7k", "4k7", "2.5 mA", "3e-3", "13,320", "1,5", "−2", "0x1F", "0b1010_0101", "0o17".
   * Returns a Number or NaN. A unit may follow the number ("4.7 kΩ", "12 volts", "5 Vrms"; after a plain count also
   * a word, "3 flip-flops"); anything else after it ("4.7 kΩzz") makes it NaN.
   */
  U.parseNum = (str, unit = '') => {
    if (typeof str === 'number') return str;
    str = radixToDecimal(str);
    // Answers asked for in a prefixed unit (mA, kΩ…): a bare number is taken in that unit;
    // anything with its own prefix or unit ("18.5m", "0.0185 A", "18500 µA") is converted.
    const us = U.unitScale(unit);
    if (us) {
      const t = String(str || '').trim().replace(/\s+/g, ' ');
      const m0 = t.match(/^[-+−]?(?:\d+[.,]?\d*|[.,]\d+)(?:e[-+]?\d+)?\s*(.*)$/i);
      const rest0 = m0 ? m0[1].trim() : '';
      if (!rest0 || rest0 === unit || rest0.toLowerCase() === String(unit).toLowerCase()) return U.parseNum(t.slice(0, t.length - rest0.length).trim(), '');
      const base = U.parseNum(t, us.base);
      return isFinite(base) ? base / us.scale : NaN;
    }
    let s = String(str || '').trim().replace(/−/g, '-').replace(/\s+/g, ' ');
    if (!s) return NaN;
    // superscript exponents: "10⁻⁹" → "10^-9", "2³" → "2^3"
    s = s.replace(/[⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (e) => '^' + e.replace(/./g, (c) => SUPER[c]));
    // a leading power such as "2^-23", "10^6" or "10^-3 s": evaluate it, keep any unit after it
    const pw = s.match(/^([-+]?\d+(?:\.\d+)?)\s*\^\s*\(?([-+]?\d+)\)?(.*)$/);
    if (pw) s = String(Math.pow(parseFloat(pw[1]), parseInt(pw[2], 10))) + pw[3];
    if (/^[-+]?\d+,\d+$/.test(s)) s = s.replace(',', '.');
    // the letter-for-point shorthand printed on parts: 4k7 = 4.7 k, 4R7 = 4.7, 2M2 = 2.2 M, 4n7 = 4.7 n
    const u = String(unit || '').trim();
    const rkm = s.match(/^([-+]?\d+)([RkKMGmuµμnp])(\d+)\s*([a-zΩω]*)$/i);
    if (rkm && /^[RkKMGmuµμnp]$/.test(rkm[2])) {
      const mult = rkm[2] === 'R' ? 1 : PREFIX_VAL[rkm[2] === 'K' ? 'k' : rkm[2]];
      if (mult) return !rkm[4] || isUnitTail(rkm[4], u) ? parseFloat(rkm[1] + '.' + rkm[3]) * mult : NaN;
    }
    s = s.replace(/\s*[×·]\s*10\s*\^?\s*/g, 'e').replace(/\s*[x*]\s*10\s*\^\s*/gi, 'e');
    const m = s.match(/^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)\s*(.*)$/i);
    if (!m) return NaN;
    const num = parseFloat(m[1]);
    // closing punctuation and brackets say nothing: "5 V.", "5 (V)"
    let rest = m[2].replace(/[()[\]]/g, ' ').replace(/[.,;:!?]+$/, '').trim();
    if (!rest) return num;
    if (rest === u) return num;
    if (u && rest.toLowerCase() === u.toLowerCase() && rest.length > 1) return num;
    // a prefix spelled out: "4.7 kilohms", "10 microfarads", "2 megohms"
    const typed = rest;
    rest = rest.replace(/^(tera|giga|mega|meg(?=ohm)|kil(?=ohm)|kilo|milli|micro|nano|pico|femto)[\s-]?(?=[a-zΩω])/i, (w, word) => PREFIX_WORD[word.toLowerCase()]);
    const p = rest[0];
    const after = rest.slice(1).trim();
    // "m" alone when the unit itself is "m" (meters) is not a prefix
    const prefixed = p in PREFIX_VAL && !(u === p && after === '');
    // a prefix standing alone: "4.7k", "4.7 k Ω"
    const alone = after === '' || /^\s/.test(rest.slice(1));
    if (prefixed && alone && (!after || isUnitTail(after, u))) return num * PREFIX_VAL[p];
    if (isUnitTail(rest, u)) return num;
    if (prefixed && !alone && isUnitTail(after, u)) return num * PREFIX_VAL[p];
    // after a plain number or count, words name what was counted: "3 flip-flops", "8 pins"
    if (!u && /^\s/.test(s.slice(m[1].length)) && /^[a-z][a-z'’ -]*$/i.test(typed) && typed.replace(/[^a-z]/gi, '').length >= 3) return num;
    return NaN;
  };

  /** Compare a learner's numeric answer with the expected value. */
  U.numEqual = (given, expected, tolerance = 0.02) => {
    if (!isFinite(given)) return false;
    if (expected === 0) return Math.abs(given) <= (tolerance < 1 ? 1e-9 + tolerance * 0.01 : tolerance);
    return Math.abs(given - expected) <= Math.abs(expected) * tolerance + 1e-12;
  };

  /* ---------------------------------------------- safe expression evaluator */
  /**
   * U.evalExpr("V/R*1000", {V:5,R:1000}) -> 5. Supports + - * / ^ ( ),
   * unary minus, constants pi and e, functions sqrt abs sin cos tan asin acos
   * atan log (base 10) ln exp round floor ceil min max pow. No eval() is used.
   */
  U.evalExpr = function (expr, vars = {}) {
    const src = String(expr);
    let i = 0;
    const peek = () => src[i];
    const skip = () => {
      while (i < src.length && /\s/.test(src[i])) i++;
    };
    const FN = {
      sqrt: Math.sqrt, abs: Math.abs, sin: Math.sin, cos: Math.cos, tan: Math.tan,
      asin: Math.asin, acos: Math.acos, atan: Math.atan, log: Math.log10, log10: Math.log10,
      ln: Math.log, exp: Math.exp, round: Math.round, floor: Math.floor, ceil: Math.ceil,
      min: Math.min, max: Math.max, pow: Math.pow, deg: (r) => (r * 180) / Math.PI, rad: (d) => (d * Math.PI) / 180,
    };
    const CONST = { pi: Math.PI, PI: Math.PI, e: Math.E };
    function primary() {
      skip();
      const c = peek();
      if (c === '(') {
        i++;
        const v = expr0();
        skip();
        if (peek() !== ')') throw new Error('Missing )');
        i++;
        return v;
      }
      if (c === '-') { i++; return -power(); }
      if (c === '+') { i++; return power(); }
      const num = src.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i);
      if (num) { i += num[0].length; return parseFloat(num[0]); }
      const id = src.slice(i).match(/^[A-Za-z_][\w]*/);
      if (id) {
        i += id[0].length;
        const name = id[0];
        skip();
        if (peek() === '(' && FN[name]) {
          i++;
          const args = [];
          skip();
          if (peek() !== ')') {
            do { args.push(expr0()); skip(); } while (peek() === ',' && ++i);
          }
          if (peek() !== ')') throw new Error('Missing ) after ' + name);
          i++;
          return FN[name](...args);
        }
        if (name in vars) return Number(vars[name]);
        if (name in CONST) return CONST[name];
        throw new Error('Unknown name: ' + name);
      }
      throw new Error('Unexpected "' + (c || 'end') + '"');
    }
    function power() {
      const b = primary();
      skip();
      if (peek() === '^') { i++; return Math.pow(b, unary()); }
      return b;
    }
    function unary() {
      skip();
      if (peek() === '-') { i++; return -unary(); }
      return power();
    }
    function term() {
      let v = unary();
      for (;;) {
        skip();
        const c = peek();
        if (c === '*') { i++; v *= unary(); } else if (c === '/') { i++; v /= unary(); } else return v;
      }
    }
    function expr0() {
      let v = term();
      for (;;) {
        skip();
        const c = peek();
        if (c === '+') { i++; v += term(); } else if (c === '-') { i++; v -= term(); } else return v;
      }
    }
    const v = expr0();
    skip();
    if (i < src.length) throw new Error('Unexpected "' + src[i] + '"');
    return v;
  };

  /** Replace {name} or {name|fmt:unit} placeholders in a template string. */
  U.fill = (tpl, vars) =>
    String(tpl).replace(/\{([A-Za-z_]\w*)(?:\|([^}]*))?\}/g, (m, k, f) => {
      if (!(k in vars)) return m;
      const v = vars[k];
      if (f == null) return typeof v === 'number' ? U.sig(v, 4) : v;
      if (f.startsWith('fmt')) return U.fmt(v, f.split(':')[1] || '');
      if (f.startsWith('sig')) return U.sig(v, Number(f.split(':')[1] || 3));
      return v;
    });

  /* ---------------------------------------------------------------- storage */
  const mem = {};
  EL.store = {
    get(key, fallback) {
      try {
        const raw = window.localStorage.getItem('el.' + key);
        if (raw == null) return key in mem ? mem[key] : fallback;
        return JSON.parse(raw);
      } catch (e) {
        return key in mem ? mem[key] : fallback;
      }
    },
    set(key, val) {
      mem[key] = val;
      try {
        window.localStorage.setItem('el.' + key, JSON.stringify(val));
      } catch (e) {
        /* storage may be unavailable (private mode, sandbox) — keep in memory */
      }
    },
    remove(key) {
      delete mem[key];
      try { window.localStorage.removeItem('el.' + key); } catch (e) { /* ignore */ }
    },
  };

  /* --------------------------------------------------------------- events */
  const listeners = {};
  EL.on = (ev, fn) => {
    (listeners[ev] = listeners[ev] || []).push(fn);
    return () => EL.off(ev, fn);
  };
  EL.off = (ev, fn) => {
    listeners[ev] = (listeners[ev] || []).filter((f) => f !== fn);
  };
  EL.emit = (ev, data) => (listeners[ev] || []).slice().forEach((f) => {
    try { f(data); } catch (e) { console.error(e); }
  });

  /* ------------------------------------------------------ extension points
   * Optional modules add to shared pages without editing them:
   *   EL.ext.add('home', (view) => view.appendChild(...));
   * Hooks run in the order added; a failing hook is logged and skipped.
   * Names in use: 'home' (view), 'progress' (view), 'prefs' (form),
   * 'testResult' (box, {test, score, total, pct, pass, time}),
   * 'menu' (items: [[route, label, icon], ...], mutate in place),
   * 'drawerLinks' (footer, close), 'progressExport' / 'progressImport'
   * (backup object), 'progressReset' (). */
  const hooks = {};
  EL.ext = {
    add(name, fn) {
      (hooks[name] = hooks[name] || []).push(fn);
      return () => { hooks[name] = (hooks[name] || []).filter((f) => f !== fn); };
    },
    run(name, ...args) {
      (hooks[name] || []).slice().forEach((f) => {
        try { f(...args); } catch (e) { console.error('EL.ext ' + name + ':', e); }
      });
    },
    has: (name) => !!(hooks[name] && hooks[name].length),
  };

  /* ------------------------------------------------------- content registry */
  const R = (EL.registry = {
    categories: [],       // [{id,title,...,subcategories:[...]}]
    subcategories: {},    // id -> subcategory
    lessons: {},          // id -> lesson
    labs: {},
    tests: {},
    exercises: {},
    sims: {},
    glossary: {},         // lowercase term -> {term, def, see}
    books: {},
    warnings: [],
  });

  function warn(msg) {
    R.warnings.push(msg);
    console.warn('[content] ' + msg);
  }
  EL.warn = warn;

  /** Mark where a definition came from (built-in file vs Studio/custom). */
  let currentSource = 'built-in';
  EL._setSource = (s) => (currentSource = s);

  EL.books = function (defs) {
    for (const id in defs) R.books[id] = Object.assign({ id }, defs[id]);
  };

  /**
   * Define or extend the curriculum tree.
   * EL.curriculum({ categories:[{ id, title, blurb, color, subcategories:[{ id, title, blurb, topics:[{id,title,stage}] }] }] })
   */
  EL.curriculum = function (def) {
    (def.categories || []).forEach((c) => {
      let cat = R.categories.find((x) => x.id === c.id);
      if (!cat) {
        cat = Object.assign({ subcategories: [] }, c, { subcategories: [] });
        R.categories.push(cat);
      } else Object.assign(cat, c, { subcategories: cat.subcategories });
      (c.subcategories || []).forEach((s) => EL.subcategory(cat.id, s));
    });
  };

  EL.subcategory = function (catId, s) {
    const cat = R.categories.find((x) => x.id === catId);
    if (!cat) return warn('Unknown category "' + catId + '" for subcategory ' + s.id);
    let sub = R.subcategories[s.id];
    if (!sub) {
      sub = Object.assign({ topics: [] }, s, { category: catId, topics: [] });
      R.subcategories[s.id] = sub;
      cat.subcategories.push(sub);
    } else Object.assign(sub, s, { topics: sub.topics, category: catId });
    (s.topics || []).forEach((t) => {
      if (!sub.topics.find((x) => x.id === t.id)) sub.topics.push(Object.assign({ stage: 1 }, t));
    });
    return sub;
  };

  function ensureTopic(sub, item) {
    if (!sub) return;
    if (!sub.topics.find((t) => t.id === item.id)) sub.topics.push({ id: item.id, title: item.title, stage: item.stage || 1, order: item.order });
  }

  EL.lesson = function (def) {
    if (!def || !def.id) return warn('Lesson without id');
    if (R.lessons[def.id] && currentSource === 'built-in') warn('Duplicate lesson id ' + def.id);
    const sub = R.subcategories[def.subcategory];
    if (!sub) warn('Lesson ' + def.id + ' refers to unknown subcategory ' + def.subcategory);
    def = Object.assign({ blocks: [], quiz: [], objectives: [], level: 'beginner', minutes: 15 }, def);
    def.category = def.category || (sub && sub.category);
    def.source = def.source || currentSource;
    R.lessons[def.id] = def;
    ensureTopic(sub, def);
    return def;
  };

  EL.lab = function (def) {
    if (!def || !def.id) return warn('Lab without id');
    if (R.labs[def.id] && currentSource === 'built-in') warn('Duplicate lab id ' + def.id);
    def = Object.assign({ steps: [], objectives: [], equipment: [] }, def);
    const sub = R.subcategories[def.subcategory];
    def.category = def.category || (sub && sub.category);
    def.source = def.source || currentSource;
    R.labs[def.id] = def;
    return def;
  };

  EL.test = function (def) {
    if (!def || !def.id) return warn('Test without id');
    if (R.tests[def.id] && currentSource === 'built-in') warn('Duplicate test id ' + def.id);
    def.source = def.source || currentSource;
    R.tests[def.id] = Object.assign({ count: 15, minutes: 20, pass: 70 }, def);
    return R.tests[def.id];
  };

  EL.exercise = function (def) {
    if (!def || !def.id) return warn('Exercise without id');
    if (R.exercises[def.id] && currentSource === 'built-in') warn('Duplicate exercise id ' + def.id);
    const sub = R.subcategories[def.subcategory];
    def.category = def.category || (sub && sub.category);
    def.source = def.source || currentSource;
    R.exercises[def.id] = Object.assign({ difficulty: 1 }, def);
    return R.exercises[def.id];
  };

  /** Register a simulation / animation / interactive widget. */
  EL.sim = function (id, def) {
    if (R.sims[id]) warn('Duplicate sim id ' + id);
    R.sims[id] = Object.assign({ id, kind: 'animation' }, def);
    return R.sims[id];
  };

  EL.glossary = function (list) {
    (list || []).forEach((g) => {
      if (!g || !g.term) return;
      const old = R.glossary[g.term.toLowerCase()];
      if (old && !old.alias && currentSource === 'built-in' && old.def !== g.def) warn('Glossary term "' + g.term + '" is defined twice; the later definition wins');
      R.glossary[g.term.toLowerCase()] = Object.assign({}, g, { source: currentSource });
      (g.aliases || []).forEach((a) => {
        const k = a.toLowerCase();
        const cur = R.glossary[k];
        if (cur && !cur.alias) return; // a term defined under this exact name wins over an alternative name
        if (cur && cur.term !== g.term && currentSource === 'built-in') warn('Glossary alternative name "' + a + '" is used by both "' + cur.term + '" and "' + g.term + '"; the later one wins');
        R.glossary[k] = Object.assign({ alias: true }, g);
      });
    });
  };

  /* -------------------------------------------------------- query helpers */
  EL.q = {
    lessonsIn(subId) {
      const sub = R.subcategories[subId];
      if (!sub) return [];
      const ls = Object.values(R.lessons).filter((l) => l.subcategory === subId);
      const order = sub.topics.map((t) => t.id);
      return ls.sort((a, b) => {
        const ia = order.indexOf(a.id), ib = order.indexOf(b.id);
        return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || (a.order || 0) - (b.order || 0);
      });
    },
    /** Topics of a subcategory with their lesson (if written) — includes planned ones. */
    topicsIn(subId) {
      const sub = R.subcategories[subId];
      if (!sub) return [];
      return sub.topics
        .slice()
        .sort((a, b) => (a.order != null && b.order != null ? a.order - b.order : 0))
        .map((t) => ({ topic: t, lesson: R.lessons[t.id] || null }));
    },
    lessonsInCategory(catId) {
      const cat = R.categories.find((c) => c.id === catId);
      if (!cat) return [];
      return cat.subcategories.flatMap((s) => EL.q.lessonsIn(s.id));
    },
    allLessonsOrdered() {
      return R.categories.flatMap((c) => EL.q.lessonsInCategory(c.id));
    },
    labsIn(subId) {
      return Object.values(R.labs).filter((l) => l.subcategory === subId);
    },
    exercisesIn(subId) {
      return Object.values(R.exercises).filter((e) => e.subcategory === subId);
    },
    simsIn(subId) {
      return Object.values(R.sims).filter((s) => s.subcategory === subId);
    },
    category(id) {
      return R.categories.find((c) => c.id === id);
    },
    neighbours(lessonId) {
      const all = EL.q.allLessonsOrdered();
      const i = all.findIndex((l) => l.id === lessonId);
      return { prev: all[i - 1] || null, next: all[i + 1] || null };
    },
  };
})();
