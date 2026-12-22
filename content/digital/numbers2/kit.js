/* Digital → binary multiplication and division, error-correcting codes, the Quine–McCluskey method.
 * Shared helpers for the sims, exercises and labs of this folder (namespace EL.num2Kit).
 * The algorithm part has no DOM, so it also runs in node (tests in the writer's scratch folder).
 *
 *   N.bits(v, n)                 n-bit two's complement / unsigned pattern of v as a string ('0101')
 *   N.sval(u, n), N.uval(v, n)   pattern ↔ value
 *   N.booth(M, Q, n)             radix-2 Booth multiplication, every register value per cycle
 *   N.divide(X, D, n, mode)      restoring ('restoring') or non-restoring ('nonrestoring') division
 *   N.divRange(n)                divisor range the division stepper allows
 *   N.cells(g, x, y, bits, o)    a register drawn as a row of bit cells on a canvas
 *   N.ham74 / N.hamDecode         Hamming (7,4) code, with SEC-DED overall parity
 *   N.crc(msgBits, genBits)      CRC by modulo-2 long division, with the LFSR register per clock
 *   N.qm(nv, ones, dcs)          the Quine–McCluskey method: columns, prime implicants, chart, reduction, Petrick
 *   N.fig                        helpers for the lesson figures of this folder (inline SVG on EL.dlogic.svg):
 *                                note, title, word, band, tick, cross, chart (prime-implicant chart)
 *   N.css()                      style sheet for the HTML panels beside the canvases
 */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const EL = (root.EL = root.EL || {});
  const N = (EL.num2Kit = EL.num2Kit || {});

  /* ------------------------------------------------------------ numbers */
  const mod = (v, m) => ((v % m) + m) % m;
  N.uval = (v, n) => mod(v, 2 ** n);
  N.sval = (u, n) => {
    u = mod(u, 2 ** n);
    return u >= 2 ** (n - 1) ? u - 2 ** n : u;
  };
  N.bits = (v, n) => N.uval(v, n).toString(2).padStart(n, '0');
  N.nib = (s) => String(s).replace(/\B(?=(\d{4})+(?!\d))/g, ' ');
  N.minus = (v) => (v < 0 ? '−' + -v : String(v));
  N.popcount = (x) => {
    let c = 0;
    for (x = Math.abs(x); x; x = Math.floor(x / 2)) c += x % 2;
    return c;
  };
  N.hex = (v, digits) => N.uval(v, 4 * digits).toString(16).toUpperCase().padStart(digits, '0');

  /* ------------------------------------------------------------ Booth's algorithm (radix 2) */
  /**
   * Multiply two n-bit two's complement numbers M (multiplicand) and Q (multiplier).
   * Registers: A (n bits), Q (n bits), Q₋₁ (1 bit), M (n bits), count.
   * Returns { n, M, Q, init: {A, Q, q1, count}, cycles: [{ k, pair, op: 'add'|'sub'|'none',
   *   before: {A, Q, q1}, afterOp: {A, Q, q1}, after: {A, Q, q1, count} }], product, ok }
   * Register values are unsigned patterns (0 … 2ⁿ − 1). A stays n bits, so M must not be −2ⁿ⁻¹
   * (−M would not fit); N.boothRange(n) gives the allowed range.
   */
  N.boothRange = (n) => [-(2 ** (n - 1) - 1), 2 ** (n - 1) - 1];
  N.booth = function (M, Q, n) {
    const W = 2 ** n;
    let A = 0;
    let q = N.uval(Q, n);
    let q1 = 0;
    const m = N.uval(M, n);
    const cycles = [];
    const init = { A, Q: q, q1, count: n };
    for (let k = 1; k <= n; k++) {
      const before = { A, Q: q, q1 };
      const q0 = q & 1;
      const pair = String(q0) + String(q1);
      let op = 'none';
      if (pair === '10') {
        A = mod(A - m, W);
        op = 'sub';
      } else if (pair === '01') {
        A = mod(A + m, W);
        op = 'add';
      }
      const afterOp = { A, Q: q, q1 };
      // arithmetic shift right of A:Q:Q₋₁ — the sign bit of A is copied
      const sign = A >= W / 2 ? 1 : 0;
      q1 = q & 1;
      q = (q >> 1) | ((A & 1) << (n - 1));
      A = (A >> 1) | (sign << (n - 1));
      cycles.push({ k, pair, op, before, afterOp, after: { A, Q: q, q1, count: n - k } });
    }
    const prodU = A * W + q;
    const product = N.sval(prodU, 2 * n);
    return { n, M, Q, m, init, cycles, product, productBits: N.bits(prodU, 2 * n), ok: product === M * Q };
  };
  /** The multiplier recoded as Booth digits (+1, −1, 0), least significant first. */
  N.boothDigits = (Q, n) => {
    const q = N.uval(Q, n);
    const out = [];
    let prev = 0;
    for (let i = 0; i < n; i++) {
      const b = (q >> i) & 1;
      out.push(prev - b);
      prev = b;
    }
    return out;
  };

  /* ------------------------------------------------------------ division */
  /**
   * Unsigned n-bit division X / D (D > 0) with registers A (n + 1 bits, signed), Q (n bits), M = D.
   * mode 'restoring': shift A:Q left; A ← A − M; if A < 0 then q₀ = 0 and A ← A + M (restore) else q₀ = 1.
   * mode 'nonrestoring': if A ≥ 0 shift and A ← A − M, else shift and A ← A + M; q₀ = (A ≥ 0);
   *   after n cycles, if A < 0 then A ← A + M (remainder correction).
   * Returns { mode, n, X, D, cycles: [{k, shifted:{A,Q}, op, afterOp:{A}, neg, q0, restored, after:{A,Q}}],
   *   correction, quotient, remainder, adds, subs, ok }.  A values are signed numbers.
   */
  N.divide = function (X, D, n, mode) {
    const nonres = mode === 'nonrestoring';
    let A = 0;
    let Q = N.uval(X, n);
    const M = D;
    const cycles = [];
    let adds = 0;
    let subs = 0;
    for (let k = 1; k <= n; k++) {
      const wasNeg = A < 0;
      // shift A:Q left by one: the MSB of Q moves into A
      const msb = (Q >> (n - 1)) & 1;
      A = A * 2 + msb;
      Q = (Q << 1) & (2 ** n - 1);
      const shifted = { A, Q };
      let op;
      if (nonres && wasNeg) {
        A += M;
        op = 'add';
        adds++;
      } else {
        A -= M;
        op = 'sub';
        subs++;
      }
      const afterOp = { A };
      const neg = A < 0;
      let restored = false;
      if (neg) {
        if (!nonres) {
          A += M;
          restored = true;
          adds++;
        }
      } else Q |= 1;
      cycles.push({ k, shifted, op, afterOp, neg, q0: neg ? 0 : 1, restored, after: { A, Q } });
    }
    let correction = null;
    if (nonres && A < 0) {
      correction = { before: A, after: A + M };
      A += M;
      adds++;
    }
    const quotient = Q;
    const remainder = A;
    return {
      mode: nonres ? 'nonrestoring' : 'restoring', n, X, D, cycles, correction, quotient, remainder, adds, subs,
      ok: quotient === Math.floor(X / D) && remainder === X % D,
    };
  };

  /** Divisor range the steppers allow: D ≤ 2ⁿ⁻¹ keeps every value of the (n + 1)-bit A register in range
   * (in non-restoring division a negative A is doubled before M is added back). */
  N.divRange = (n) => [1, 2 ** (n - 1)];

  /* ------------------------------------------------------------ canvas helpers (browser only) */
  /**
   * Draw a register as a row of bit cells. bits: string, MSB first.
   * o: {cw, ch, color, colors: [per cell], hi: [cell indices], stroke, slide (−1 contents moving right,
   *     +1 moving left), f (animation 0 … 1), dim: [cell indices]}
   */
  N.cells = function (g, x, y, bits, o = {}) {
    const D = EL.draw;
    const K = EL.blocksKit;
    const t = EL.theme();
    const cw = o.cw || 36;
    const ch = o.ch || 34;
    const n = bits.length;
    K.panel(g, x - 4, y - 4, n * cw + 8, ch + 8, { r: 8, fill: K.rgba(t.panel, 0.9), stroke: o.stroke || t.ink, lw: o.stroke ? 2.4 : 1.4 });
    g.save();
    g.beginPath();
    g.rect(x - 2, y - 2, n * cw + 4, ch + 4);
    g.clip();
    const f = o.f == null ? 1 : o.f;
    const off = o.slide ? o.slide * cw * (1 - f) : 0;
    for (let i = 0; i < n; i++) {
      const v = bits[i] === '1';
      const cx = x + i * cw + off;
      const hi = o.hi && o.hi.includes(i);
      const dim = o.dim && o.dim.includes(i);
      const col = (o.colors && o.colors[i]) || o.color || t.digital;
      D.roundRect(g, cx + 2, y + 1, cw - 4, ch - 2, 5);
      g.fillStyle = hi ? K.rgba(t.accent, t.dark ? 0.35 : 0.2) : v && !dim ? K.rgba(col, t.dark ? 0.28 : 0.15) : t.bg;
      g.fill();
      g.strokeStyle = hi ? t.accent : v && !dim ? col : t.line;
      g.lineWidth = hi ? 2.4 : 1.2;
      g.stroke();
      D.label(g, bits[i], cx + cw / 2, y + ch / 2 + 0.5, { align: 'center', size: Math.min(16, cw * 0.48), bold: true, mono: true, color: dim ? t.muted : v ? col : t.muted });
    }
    g.restore();
  };

  /* ------------------------------------------------------------ Hamming (7,4) and SEC-DED */
  /** Positions 1 … 7: p1 p2 d3 p4 d5 d6 d7. Data bits d = [d3, d5, d6, d7] (the data word written left to right). */
  N.HAM_DATA_POS = [3, 5, 6, 7];
  N.HAM_PARITY_POS = [1, 2, 4];
  N.hamCovers = (check, pos) => (pos & check) !== 0;
  /** Encode 4 data bits (array or string '1011') → { word: [index 0 unused, 1..7], p0 (overall parity) }. */
  N.ham74 = function (data) {
    const d = (typeof data === 'string' ? data.replace(/\s/g, '').split('') : data).map(Number);
    const w = [0, 0, 0, 0, 0, 0, 0, 0];
    N.HAM_DATA_POS.forEach((p, i) => (w[p] = d[i] & 1));
    N.HAM_PARITY_POS.forEach((c) => {
      let x = 0;
      for (let p = 3; p <= 7; p++) if (N.hamCovers(c, p) && !N.HAM_PARITY_POS.includes(p)) x ^= w[p];
      w[c] = x;
    });
    let p0 = 0;
    for (let p = 1; p <= 7; p++) p0 ^= w[p];
    return { word: w, p0, text: w.slice(1).join('') };
  };
  /**
   * Decode a received word r[1..7] (and r0, the overall parity bit, when secded).
   * Returns { checks: {1: c1, 2: c2, 4: c4}, syndrome, overall, verdict, position, corrected[1..7], data }.
   * verdict: 'ok' | 'single' (corrected at position) | 'p0' (only the overall parity bit was hit)
   *          | 'double' (detected, not correctable; secded only).
   */
  N.hamDecode = function (r, secded, r0) {
    const checks = {};
    let syn = 0;
    [1, 2, 4].forEach((c) => {
      let x = 0;
      for (let p = 1; p <= 7; p++) if (N.hamCovers(c, p)) x ^= r[p] & 1;
      checks[c] = x;
      if (x) syn += c;
    });
    let overall = null;
    if (secded) {
      overall = (r0 || 0) & 1;
      for (let p = 1; p <= 7; p++) overall ^= r[p] & 1;
    }
    let verdict;
    let position = 0;
    if (!secded) {
      verdict = syn ? 'single' : 'ok';
      position = syn;
    } else if (!syn && !overall) verdict = 'ok';
    else if (syn && overall) {
      verdict = 'single';
      position = syn;
    } else if (!syn && overall) verdict = 'p0';
    else verdict = 'double';
    const corrected = r.slice();
    if (verdict === 'single' && position) corrected[position] ^= 1;
    const data = N.HAM_DATA_POS.map((p) => corrected[p]).join('');
    return { checks, syndrome: syn, overall, verdict, position, corrected, data };
  };
  /** Number of positions where two equal-length bit strings differ. */
  N.hamming = (a, b) => {
    a = String(a).replace(/\s/g, '');
    b = String(b).replace(/\s/g, '');
    let d = 0;
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) d++;
    return d;
  };

  /* ------------------------------------------------------------ CRC */
  /**
   * CRC of a message by modulo-2 long division. msg, gen: bit strings ('1101', '1011'; gen starts with 1).
   * opts.append (default true): append r zeros (sender); false: divide the bits as given (receiver check).
   * Returns { r, dividend, rows: [{at, gen, after (whole word after the XOR)}], remainder, codeword,
   *   regs: [register (r-bit string) after each clock j = 1 … len], feedback: [bit leaving the MSB at each clock] }.
   */
  N.crc = function (msg, gen, opts = {}) {
    msg = String(msg).replace(/\s/g, '');
    gen = String(gen).replace(/\s/g, '');
    const r = gen.length - 1;
    const append = opts.append !== false;
    const dividend = msg + (append ? '0'.repeat(r) : '');
    const cur = dividend.split('').map(Number);
    const g = gen.split('').map(Number);
    const rows = [];
    for (let i = 0; i + r < cur.length; i++) {
      if (cur[i] === 1) {
        for (let j = 0; j <= r; j++) cur[i + j] ^= g[j];
        rows.push({ at: i, after: cur.join('') });
      }
    }
    const remainder = cur.slice(cur.length - r).join('');
    // the LFSR: one input bit per clock; the bit leaving the top stage feeds back into the taps
    const regs = [];
    const feedback = [];
    let R = new Array(r).fill(0); // R[0] = top stage (x^(r−1)), R[r−1] = bottom stage (x^0)
    for (let j = 0; j < dividend.length; j++) {
      const fb = R[0];
      const inBit = Number(dividend[j]);
      const next = new Array(r);
      for (let s = 0; s < r; s++) {
        const from = s < r - 1 ? R[s + 1] : inBit;
        const tap = g[s + 1]; // coefficient of x^(r−1−s)
        next[s] = from ^ (tap & fb);
      }
      R = next;
      feedback.push(fb);
      regs.push(R.join(''));
    }
    return { r, msg, gen, dividend, rows, remainder, codeword: append ? msg + remainder : dividend, regs, feedback };
  };
  N.CRC_GENS = [
    { id: '1011', name: 'CRC-3: x³ + x + 1', tex: 'x^{3} + x + 1' },
    { id: '10011', name: 'CRC-4: x⁴ + x + 1', tex: 'x^{4} + x + 1' },
    { id: '11001', name: 'x⁴ + x³ + 1', tex: 'x^{4} + x^{3} + 1' },
    { id: '100101', name: 'CRC-5: x⁵ + x² + 1', tex: 'x^{5} + x^{2} + 1' },
  ];
  /** Remainder of a bit string divided by a generator, modulo 2: the last r = generator length − 1 bits. */
  N.mod2rem = (bits, gen) => {
    const a = String(bits).split('').map(Number);
    const g = String(gen).split('').map(Number);
    for (let i = 0; i + g.length <= a.length; i++) if (a[i]) g.forEach((b, k) => (a[i + k] ^= b));
    return a.slice(a.length - (g.length - 1)).join('');
  };
  /** Polynomial text of a generator bit string: '1011' → 'x³ + x + 1'. */
  N.polyText = (gen) => {
    const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
    const r = gen.length - 1;
    const parts = [];
    gen.split('').forEach((b, i) => {
      if (b !== '1') return;
      const e = r - i;
      parts.push(e === 0 ? '1' : e === 1 ? 'x' : 'x' + String(e).split('').map((d) => SUP[d]).join(''));
    });
    return parts.join(' + ');
  };

  /* ------------------------------------------------------------ Quine–McCluskey */
  const pop = (x) => {
    let c = 0;
    for (; x; x &= x - 1) c++;
    return c;
  };
  /** Cube text: value v, dash mask m, nv variables → '1-0-'. */
  N.cubeText = (v, m, nv) => {
    let s = '';
    for (let i = nv - 1; i >= 0; i--) s += (m >> i) & 1 ? '−' : (v >> i) & 1 ? '1' : '0';
    return s;
  };
  N.VARS = ['A', 'B', 'C', 'D', 'E', 'F'];
  /** Product term in plain text with primes (A’ for Ā) or as a formula. */
  N.termText = (v, m, nv, tex) => {
    const lits = [];
    for (let i = 0; i < nv; i++) {
      const bit = 1 << (nv - 1 - i);
      if (m & bit) continue;
      const one = !!(v & bit);
      lits.push(tex ? (one ? '{' + N.VARS[i] + '}' : '\\overline{' + N.VARS[i] + '}') : N.VARS[i] + (one ? '' : '’'));
    }
    if (!lits.length) return '1';
    if (!tex) return lits.join('');
    return lits.map((l, i) => (i && l[0] === '\\' && lits[i - 1][0] === '\\' ? '\\,' : '') + l).join('');
  };
  const covers = (v, m, x) => (x & ~m) === (v & ~m);
  N.covers = covers;

  /**
   * The full Quine–McCluskey procedure.
   * Returns {
   *   nv, ones, dcs,
   *   columns: [ { size: 2^k, groups: [ { ones: count, items: [ {v, m, mins, used, prime, label} ] } ] } ],
   *   primes: [ {v, m, mins, label, lits, cover (required minterms), dcOnly} ],
   *   chart: { rows: [prime indices], cols: [minterms] },
   *   log: [ {kind: 'essential'|'rowdom'|'coldom'|'petrick'|'cyclic', …, text} ],
   *   essential: [prime indices], chosen: [prime indices], cyclic, petrick: {sums, products, best, tooBig, proved} | null,
   *   terms: [prime], cost: {terms, literals}, constant: 0 | 1 | null,
   *   exact: false only when a very large cyclic chart hit the search limit (the cover is then not proved minimal)
   * }
   */
  N.qm = function (nv, ones, dcs = []) {
    ones = Array.from(new Set(ones.map(Number))).filter((x) => x >= 0 && x < 2 ** nv).sort((a, b) => a - b);
    dcs = Array.from(new Set(dcs.map(Number))).filter((x) => x >= 0 && x < 2 ** nv && !ones.includes(x)).sort((a, b) => a - b);
    const res = { nv, ones, dcs, columns: [], primes: [], log: [], essential: [], chosen: [], cyclic: false, petrick: null, terms: [], cost: { terms: 0, literals: 0 }, constant: null, exact: true };
    if (!ones.length) {
      res.constant = 0;
      return res;
    }
    // column 1: every minterm and don't-care, grouped by its number of 1s
    let cur = ones.concat(dcs).sort((a, b) => a - b).map((x) => ({ v: x, m: 0, mins: [x], used: false }));
    let size = 1;
    while (cur.length) {
      const groups = [];
      cur.forEach((it) => {
        const k = pop(it.v & ~it.m);
        let g = groups.find((q) => q.ones === k);
        if (!g) groups.push((g = { ones: k, items: [] }));
        g.items.push(it);
      });
      groups.sort((a, b) => a.ones - b.ones);
      groups.forEach((g) => g.items.sort((a, b) => a.mins[0] - b.mins[0] || a.v - b.v));
      const col = { size, groups };
      res.columns.push(col);
      // combine neighbors: items in groups with k and k + 1 ones, the same dashes, one bit apart
      const next = [];
      const seen = new Map();
      for (let gi = 0; gi + 1 < groups.length; gi++) {
        const g1 = groups[gi];
        const g2 = groups[gi + 1];
        if (g2.ones !== g1.ones + 1) continue;
        g1.items.forEach((a) =>
          g2.items.forEach((b) => {
            if (a.m !== b.m) return;
            const d = (a.v ^ b.v) & ~a.m;
            if (!d || d & (d - 1)) return;
            a.used = b.used = true;
            const m = a.m | d;
            const v = a.v & ~m;
            const key = v + ':' + m;
            if (seen.has(key)) {
              seen.get(key).pairs.push([a, b]);
              return;
            }
            const it = { v, m, mins: Array.from(new Set(a.mins.concat(b.mins))).sort((x, y) => x - y), used: false, pairs: [[a, b]] };
            seen.set(key, it);
            next.push(it);
          }),
        );
      }
      groups.forEach((g) => g.items.forEach((it) => (it.prime = !it.used)));
      cur = next;
      size *= 2;
    }
    // prime implicants, labeled a, b, c … in the order they were found (biggest cubes last)
    const primes = [];
    res.columns.forEach((col) => col.groups.forEach((g) => g.items.forEach((it) => it.prime && primes.push(it))));
    // label the biggest groups first: they are listed first in the chart
    primes.sort((a, b) => pop(b.m) - pop(a.m) || a.mins[0] - b.mins[0] || a.v - b.v);
    const LET = 'abcdefghijklmnopqrstuvwxyz';
    primes.forEach((p, i) => {
      p.label = i < 26 ? LET[i] : 'p' + (i + 1);
      p.lits = nv - pop(p.m);
      p.cover = ones.filter((x) => covers(p.v, p.m, x));
      p.dcOnly = !p.cover.length;
    });
    res.primes = primes;
    if (ones.length + dcs.length === 2 ** nv) {
      res.constant = 1;
      const t = primes[0];
      res.terms = [t];
      res.chosen = [0];
      res.essential = [0];
      res.cost = { terms: 1, literals: 0 };
      return res;
    }
    // the prime-implicant chart
    let rows = primes.map((p, i) => i).filter((i) => !primes[i].dcOnly);
    let cols = ones.slice();
    res.chart = { rows: rows.slice(), cols: cols.slice() };
    const rowCols = (i) => primes[i].cover.filter((x) => cols.includes(x));
    const colRows = (x) => rows.filter((i) => primes[i].cover.includes(x));
    const chosen = [];
    const take = (i) => {
      chosen.push(i);
      const cov = primes[i].cover;
      cols = cols.filter((x) => !cov.includes(x));
      rows = rows.filter((j) => j !== i);
    };
    let pass = 0;
    for (let guard = 0; guard < 200 && cols.length; guard++) {
      let changed = false;
      // essential (and, after reductions, secondary essential) prime implicants
      const ess = [];
      cols.forEach((x) => {
        const r = colRows(x);
        if (r.length === 1 && !ess.some((e) => e.i === r[0])) ess.push({ i: r[0], x });
      });
      if (ess.length) {
        ess.forEach((e) => {
          if (!rows.includes(e.i)) return;
          const covered = rowCols(e.i);
          res.log.push({ kind: 'essential', pass, prime: e.i, minterm: e.x, covered, text: (pass ? 'Now ' : '') + 'm' + e.x + ' is covered only by ' + primes[e.i].label + ', so ' + primes[e.i].label + ' is ' + (pass ? 'essential in the reduced chart' : 'essential') + '. It covers ' + covered.map((x) => 'm' + x).join(', ') + '.' });
          if (!pass) res.essential.push(e.i);
          take(e.i);
        });
        changed = true;
      }
      // rows that now cover nothing
      const empty = rows.filter((i) => !rowCols(i).length);
      if (empty.length && cols.length) {
        empty.forEach((i) => res.log.push({ kind: 'empty', prime: i, text: primes[i].label + ' covers nothing that is still needed: its row is crossed out.' }));
        rows = rows.filter((i) => !empty.includes(i));
        changed = true;
      }
      if (!cols.length) break;
      if (changed) {
        pass++;
        continue;
      }
      // row dominance: drop a row whose minterms are all covered by another row that costs no more
      for (const i of rows.slice()) {
        const ci = rowCols(i);
        const j = rows.find((j) => j !== i && rows.includes(i) && primes[j].lits <= primes[i].lits && ci.every((x) => rowCols(j).includes(x)) && (rowCols(j).length > ci.length || primes[j].lits < primes[i].lits || j < i));
        if (j != null) {
          res.log.push({ kind: 'rowdom', prime: i, by: j, text: 'Row ' + primes[i].label + ' (' + ci.map((x) => 'm' + x).join(', ') + ') is dominated by row ' + primes[j].label + ', which covers ' + (rowCols(j).length > ci.length ? 'these and more' : 'the same minterms') + ' with ' + (primes[j].lits < primes[i].lits ? 'fewer' : 'no more') + ' literals: ' + primes[i].label + ' is removed.' });
          rows = rows.filter((k) => k !== i);
          changed = true;
        }
      }
      if (changed) {
        // look for (secondary) essential prime implicants again before removing columns
        pass++;
        continue;
      }
      // column dominance: drop a column whose rows include all the rows of another column
      for (const x of cols.slice()) {
        const rx = colRows(x);
        const y = cols.find((y) => y !== x && cols.includes(x) && colRows(y).every((i) => rx.includes(i)) && (rx.length > colRows(y).length || y < x));
        if (y != null) {
          res.log.push({ kind: 'coldom', minterm: x, by: y, text: 'Column m' + x + ' dominates column m' + y + ': every prime implicant that covers m' + y + ' also covers m' + x + ', so m' + x + ' will be covered anyway. Column m' + x + ' is removed.' });
          cols = cols.filter((z) => z !== x);
          changed = true;
        }
      }
      if (!changed) break;
      pass++;
    }
    if (cols.length) {
      // a cyclic chart: Petrick's method
      res.cyclic = true;
      res.cyclicChart = { rows: rows.slice(), cols: cols.slice() };
      const sums = cols.map((x) => colRows(x));
      const costOf = (p) => [p.length, p.reduce((a, i) => a + primes[i].lits, 0)];
      const better = (a, b) => !b || a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
      // Multiply out with absorption; products are sets of row indices (as sorted arrays). The expression
      // is only worth showing while it is small: past PROD_MAX products the search below takes over.
      const PROD_MAX = 300;
      let prods = [[]];
      let tooBig = false;
      for (const s of sums) {
        if (prods.length * s.length > 6000) {
          tooBig = true;
          break;
        }
        const nextP = [];
        prods.forEach((p) =>
          s.forEach((i) => {
            const q = p.includes(i) ? p : p.concat([i]).sort((a, b) => a - b);
            nextP.push(q);
          }),
        );
        // absorption: drop any product that contains another
        nextP.sort((a, b) => a.length - b.length);
        const keep = [];
        const keys = new Set();
        nextP.forEach((p) => {
          const k = p.join(',');
          if (keys.has(k)) return;
          if (keep.some((q) => q.length < p.length && q.every((i) => p.includes(i)))) return;
          keys.add(k);
          keep.push(p);
        });
        prods = keep;
        if (prods.length > PROD_MAX) {
          tooBig = true;
          break;
        }
      }
      let best = null;
      let proved = true;
      if (!tooBig) {
        prods.forEach((p) => {
          const c = costOf(p);
          if (better(c, best && best.cost)) best = { p, cost: c };
        });
      } else {
        // Too many products to multiply out: a branch-and-bound search over the same chart. It starts from
        // a greedy cover, always branches on the minterm with the fewest rows left, and prunes with a lower
        // bound (minterms that share no row need one row each). A step limit keeps a huge chart from
        // freezing the page; if it is reached, the best cover found so far is used and flagged (res.exact).
        const R = rows.slice();
        const C = cols.slice();
        const lit = R.map((i) => primes[i].lits);
        const minLit = Math.min.apply(null, lit);
        const colIdx = new Map(C.map((x, k) => [x, k]));
        const rowCov = R.map((i) => primes[i].cover.filter((x) => colIdx.has(x)).map((x) => colIdx.get(x)));
        const colRow = C.map((x, k) => R.map((i, ri) => ri).filter((ri) => rowCov[ri].includes(k)));
        // greedy start: the row that covers most of what is left (fewest literals on a tie)
        (function greedy() {
          const unc = new Set(C.map((x, k) => k));
          const pick = [];
          while (unc.size) {
            let bi = -1;
            let bn = 0;
            rowCov.forEach((cv, ri) => {
              const nC = cv.filter((k) => unc.has(k)).length;
              if (nC > bn || (nC === bn && nC && lit[ri] < lit[bi])) {
                bn = nC;
                bi = ri;
              }
            });
            pick.push(bi);
            rowCov[bi].forEach((k) => unc.delete(k));
          }
          best = { p: pick.map((ri) => R[ri]).sort((a, b) => a - b), cost: [pick.length, pick.reduce((a, ri) => a + lit[ri], 0)] };
        })();
        let nodes = 0;
        const NODE_MAX = 60000;
        const covered = new Int16Array(C.length); // how many chosen rows cover each column
        const banned = new Uint8Array(R.length);
        const pick = [];
        let nT = 0;
        let nL = 0;
        const lowerBound = () => {
          // greedy set of uncovered columns that share no usable row: each needs a row of its own
          const hit = new Uint8Array(C.length);
          let lb = 0;
          for (let k = 0; k < C.length; k++) {
            if (covered[k] || hit[k]) continue;
            lb++;
            colRow[k].forEach((ri) => !banned[ri] && rowCov[ri].forEach((k2) => (hit[k2] = 1)));
          }
          return lb;
        };
        (function rec() {
          if (++nodes > NODE_MAX) {
            proved = false;
            return;
          }
          // the uncovered column with the fewest usable rows
          let bk = -1;
          let bo = null;
          for (let k = 0; k < C.length; k++) {
            if (covered[k]) continue;
            const o = colRow[k].filter((ri) => !banned[ri]);
            if (!bo || o.length < bo.length) {
              bo = o;
              bk = k;
              if (o.length <= 1) break;
            }
          }
          if (bk < 0) {
            if (better([nT, nL], best.cost)) best = { p: pick.map((ri) => R[ri]).sort((a, b) => a - b), cost: [nT, nL] };
            return;
          }
          if (!bo.length) return;
          const lb = lowerBound();
          if (!better([nT + lb, nL + lb * minLit], best.cost)) return;
          const gain = (ri) => rowCov[ri].reduce((a, k) => a + (covered[k] ? 0 : 1), 0);
          bo.sort((x, y) => gain(y) - gain(x) || lit[x] - lit[y] || x - y);
          const mine = [];
          for (const ri of bo) {
            pick.push(ri);
            nT++;
            nL += lit[ri];
            rowCov[ri].forEach((k) => covered[k]++);
            rec();
            rowCov[ri].forEach((k) => covered[k]--);
            nL -= lit[ri];
            nT--;
            pick.pop();
            // every cover that uses this row has now been tried: leave it out of the other branches
            banned[ri] = 1;
            mine.push(ri);
            if (!proved) break;
          }
          mine.forEach((ri) => (banned[ri] = 0));
        })();
      }
      res.exact = proved;
      res.petrick = { sums, products: tooBig ? null : prods, best: best.p, tooBig, proved };
      const names = (p) => p.map((i) => primes[i].label).join('');
      const sumText = (s) => '(' + s.map((i) => primes[i].label).join(' + ') + ')';
      let text;
      if (tooBig) {
        text = 'The remaining chart is cyclic (' + rows.length + ' rows, ' + cols.length + ' columns) and too large to multiply out here. A branch-and-bound search over the same chart picks ' + best.p.map((i) => primes[i].label).join(', ') + '.' +
          (proved ? '' : ' The search was stopped at its step limit, so this cover is a good one but is not proved to be the smallest.');
      } else {
        const shown = prods.length <= 12 ? ' = ' + prods.map(names).join(' + ') + '.' : ', which multiplies out (with X + XY = X) to ' + prods.length + ' products.';
        text = 'The remaining chart is cyclic. Petrick’s method: P = ' + (sums.length <= 14 ? sums.map(sumText).join('') : sums.slice(0, 6).map(sumText).join('') + ' … (one sum for each of the ' + sums.length + ' columns)') + shown + ' The cheapest product is ' + names(best.p) + '.';
      }
      res.log.push({ kind: 'petrick', text });
      best.p.forEach((i) => take(i));
    }
    res.chosen = chosen;
    res.terms = chosen.map((i) => primes[i]).sort((a, b) => a.lits - b.lits || a.v - b.v);
    res.cost = { terms: res.terms.length, literals: res.terms.reduce((a, p) => a + p.lits, 0) };
    return res;
  };
  /** Minimal SOP text of a qm() result: "B’D + AC". */
  N.sopText = (res, tex) => {
    if (res.constant === 0) return '0';
    if (res.constant === 1) return '1';
    return res.terms.map((p) => N.termText(p.v, p.m, res.nv, tex)).join(' + ');
  };

  /** Product term as an EL.dlogic.svg.fx expression: '~B~D' draws B and D with overbars. */
  N.termFx = (v, m, nv) => {
    let s = '';
    for (let i = 0; i < nv; i++) {
      const bit = 1 << (nv - 1 - i);
      if (m & bit) continue;
      s += (v & bit ? '' : '~') + N.VARS[i];
    }
    return s || '1';
  };

  /* ------------------------------------------------------------ lesson figures (inline SVG)
   * N.fig: what the figures of this folder share, on top of EL.dlogic.svg (content/digital/logic/common.js,
   * which loads before this folder), so that they have the look of the other number-system and logic lessons.
   * Colors are CSS variables only. The figures themselves are built at the top of each lesson file. */
  const F = (N.fig = {});
  const DS = () => EL.dlogic.svg;
  F.ACC = 'var(--c-accent)';
  F.ANA = 'var(--c-analog)';
  F.DIG = 'var(--c-digital)';
  F.GOOD = 'var(--c-good)';
  F.BAD = 'var(--c-bad)';
  F.MUTED = 'var(--c-muted)';
  F.INK = 'var(--c-ink)';
  F.LINE = 'var(--c-line)';
  F.WIRE = 'var(--c-wire)';
  const r1 = (v) => Math.round(v * 10) / 10;
  /** Secondary text (12.5 px, muted) and a panel title (13.5 px, bold). o: as for EL.dlogic.svg.text. */
  F.note = (x, y, t, o = {}) => DS().text(x, y, t, Object.assign({ size: 12.5, color: F.MUTED }, o));
  F.title = (x, y, t, o = {}) => DS().text(x, y, t, Object.assign({ size: 13.5, weight: 700 }, o));
  /**
   * A string set one character per slot of fixed width, so that digits line up in columns whatever the font.
   * o: {pitch (10), size (15), weight (600), anchor: 'start' | 'middle' | 'end', ink, color(i, ch),
   *     minus: true to set '−' as a character (a sign) instead of drawing it as the dash of a merged term}
   * Returns {svg, x0, x1, cx(i)}.
   */
  F.word = function (x, y, str, o = {}) {
    const pitch = o.pitch || 10;
    const chars = String(str).split('');
    const w = chars.length * pitch;
    const x0 = o.anchor === 'middle' ? x - w / 2 : o.anchor === 'end' ? x - w : x;
    let s = '';
    chars.forEach((ch, i) => {
      if (ch === ' ') return;
      if (ch === '−' && !o.minus) {
        // the dash of a merged term, drawn as a line so that it has the same length in every font
        const yy = y - (o.size || 15) * 0.34;
        s += DS().line(x0 + i * pitch + pitch * 0.2, yy, x0 + (i + 1) * pitch - pitch * 0.2, yy, { color: (o.color && o.color(i, ch)) || o.ink || F.INK, width: o.dashWidth || 1.8, cap: 'butt' });
        return;
      }
      s += DS().text(x0 + i * pitch + pitch / 2, y, ch, { size: o.size || 15, weight: o.weight || 600, mono: true, anchor: 'middle', raw: true, color: (o.color && o.color(i, ch)) || o.ink || F.INK });
    });
    return { svg: s, x0, x1: x0 + w, cx: (i) => x0 + i * pitch + pitch / 2 };
  };
  /** A tinted band behind something that is being pointed out. o: {opacity (0.13), rx (5)} */
  F.band = (x, y, w, h, color, o = {}) =>
    '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="' + (o.rx == null ? 5 : o.rx) + '" style="fill:' + (color || F.ACC) + ';fill-opacity:' + (o.opacity || 0.13) + ';stroke:none"/>';
  /** Check mark and cross drawn as lines (the same in every font), centered on (x, y). o: {color, r (half size, 5), width} */
  F.tick = (x, y, o = {}) => {
    const r = o.r || 5;
    return DS().path('M' + r1(x - r) + ',' + r1(y) + ' L' + r1(x - r * 0.3) + ',' + r1(y + r * 0.75) + ' L' + r1(x + r) + ',' + r1(y - r * 0.85), { color: o.color || F.GOOD, width: o.width || 2.2 });
  };
  F.cross = (x, y, o = {}) => {
    const r = o.r || 5;
    return DS().path('M' + r1(x - r) + ',' + r1(y - r) + ' L' + r1(x + r) + ',' + r1(y + r) + ' M' + r1(x + r) + ',' + r1(y - r) + ' L' + r1(x - r) + ',' + r1(y + r), { color: o.color || F.BAD, width: o.width || 2.2 });
  };
  /**
   * A prime-implicant chart drawn at (x, y): one row per prime implicant, one column per minterm.
   * o: {cols: [minterm…], rows: [{label, expr (S.fx syntax), marks: [minterm…], state: 'take' | 'out' | undefined}],
   *     circle: [[row index, minterm]…] (the × that stands alone in its column),
   *     foot: {label, cells: [{text, color}…]} (a line under the chart, one entry per column),
   *     cw (38), rh (32), labelW (118), title}
   * A 'take' row is tinted and drawn in the accent color; an 'out' row is muted and struck through.
   * Returns {svg, w, h, x0 (left of the grid), colX(j) (center of column j), rowY(i) (center of row i)}.
   */
  F.chart = function (x, y, o) {
    const S = DS();
    const cw = o.cw || 38;
    const rh = o.rh || 32;
    const lw = o.labelW == null ? 118 : o.labelW;
    const top = (o.title ? 26 : 0) + 26;
    const gx = x + lw;
    const gy = y + top;
    const nc = o.cols.length;
    const nr = o.rows.length;
    const colX = (j) => gx + j * cw + cw / 2;
    const rowY = (i) => gy + i * rh + rh / 2;
    let s = '';
    if (o.title) s += F.title(x, y + 15, o.title);
    o.rows.forEach((r, i) => {
      if (r.state === 'take') s += F.band(x, gy + i * rh + 2, lw + nc * cw, rh - 4, F.ACC);
    });
    o.cols.forEach((c, j) => {
      s += S.text(colX(j), gy - 8, String(c), { size: 13.5, weight: 700, mono: true, anchor: 'middle', raw: true });
    });
    for (let i = 0; i <= nr; i++) s += S.line(gx, gy + i * rh, gx + nc * cw, gy + i * rh, { color: F.LINE, width: i === 0 || i === nr ? 1.6 : 1.1, cap: 'butt' });
    for (let j = 0; j <= nc; j++) s += S.line(gx + j * cw, gy, gx + j * cw, gy + nr * rh, { color: F.LINE, width: j === 0 || j === nc ? 1.6 : 1.1, cap: 'butt' });
    o.rows.forEach((r, i) => {
      const col = r.state === 'take' ? F.ACC : r.state === 'out' ? F.MUTED : F.INK;
      const yy = rowY(i);
      s += S.text(x + 10, yy + 5, r.label, { size: 14.5, weight: 700, color: col, raw: true });
      if (r.expr) s += S.fx(x + 32, yy + 5, r.expr, { size: 15, color: col });
      r.marks.forEach((m) => {
        const j = o.cols.indexOf(m);
        if (j < 0) return;
        const lone = (o.circle || []).some((c) => c[0] === i && c[1] === m);
        s += F.cross(colX(j), yy, { color: lone ? F.ACC : col, r: 4.5, width: lone ? 2.4 : 2 });
        if (lone) s += '<circle cx="' + r1(colX(j)) + '" cy="' + r1(yy) + '" r="11" style="fill:none;stroke:' + F.ACC + ';stroke-width:2"/>';
      });
      if (r.state === 'out') s += S.line(x + 6, yy, gx + nc * cw - 4, yy, { color: F.MUTED, width: 1.6 });
    });
    let h = top + nr * rh;
    if (o.foot) {
      const fy = gy + nr * rh + 22;
      s += F.note(gx - 10, fy, o.foot.label, { anchor: 'end' });
      o.foot.cells.forEach((c, j) => {
        if (c && c.text) s += S.text(colX(j), fy, c.text, { size: 13.5, weight: 700, anchor: 'middle', color: c.color || F.ACC, raw: true });
      });
      h += 30;
    }
    return { svg: s, w: lw + nc * cw, h, x0: gx, y0: gy, colX, rowY, cw, rh };
  };

  /* ------------------------------------------------------------ style (browser only) */
  const CSS = `
.n2-wrap{display:flex;flex-direction:column;gap:10px}
.n2-row{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:flex-start}
.n2-cv{flex:1 1 520px;min-width:0}
.n2-cv canvas{display:block;width:100%;border-radius:8px}
.n2-side{flex:1 1 260px;max-width:420px;min-width:0;display:flex;flex-direction:column;gap:10px;font-size:.9rem}
.n2-card{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.n2-card h4{margin:0 0 6px;font:600 .78rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.n2-scroll{overflow-x:auto}
.n2-tall{max-height:330px;overflow-y:auto}
.n2-tall thead th{position:sticky;top:0;background:var(--bg)}
.n2-log{border-collapse:collapse;font:500 .84rem var(--font-mono);width:100%}
.n2-log th{font:600 .74rem var(--font-body);color:var(--muted);padding:3px 6px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}
.n2-log td{padding:2px 6px;color:var(--ink-2);white-space:nowrap}
.n2-log td.op{font-family:var(--font-body)}
.n2-log tr.cur td{background:var(--cat-soft);color:var(--ink);font-weight:700}
.n2-log tr.sep td{border-top:1px solid var(--line)}
.n2-log .neg{color:var(--bad)}
.n2-log .pos{color:var(--good)}
.n2-inputs{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.n2-field{display:flex;flex-direction:column;gap:3px;font-size:.8rem;font-weight:600;color:var(--ink-2)}
.n2-field input{font:500 15px var(--font-mono);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:9px;min-height:38px;padding:0 10px;min-width:0}
.n2-field input:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.n2-field input.bad{border-color:var(--bad)}
.n2-msg{min-height:1.2em;font-size:.82rem;color:var(--bad);margin:0}
.n2-stage{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:.82rem}
.n2-stage .st{padding:3px 9px;border-radius:999px;border:1px solid var(--line);background:var(--panel);color:var(--muted)}
.n2-stage .st.done{color:var(--ink-2)}
.n2-stage .st.now{border-color:var(--accent);color:var(--accent);font-weight:700}
.n2-cols{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start}
.n2-col{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:8px 10px;min-width:0}
.n2-col h4{margin:0 0 4px;font:600 .76rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.n2-col.new{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 22%,transparent)}
.n2-qm{border-collapse:collapse;font:500 .86rem var(--font-mono)}
.n2-qm td{padding:1px 6px;white-space:nowrap;color:var(--ink-2)}
.n2-qm tr.g td{border-top:1px solid var(--line)}
.n2-qm tr.g:first-child td{border-top:0}
.n2-qm td.mins{color:var(--muted);font-size:.8rem}
.n2-qm td.tick{color:var(--good);font-weight:700;font-family:var(--font-body)}
.n2-qm td.pi{color:var(--accent);font-weight:700;font-family:var(--font-body)}
.n2-qm td.dc{color:var(--muted);font-style:italic}
.n2-qm td.k{color:var(--muted);font:600 .72rem var(--font-body)}
.n2-chart{border-collapse:collapse;font:500 .84rem var(--font-mono)}
.n2-chart th,.n2-chart td{border:1px solid var(--line);padding:2px 6px;text-align:center;min-width:26px}
.n2-chart th{font-weight:600;color:var(--muted);background:var(--panel)}
.n2-chart td.lab{text-align:left;white-space:nowrap;color:var(--ink)}
.n2-chart td.x{color:var(--ink);font-weight:700}
.n2-chart td.only{background:var(--warn-soft,rgba(220,150,0,.18));color:var(--warn)}
.n2-chart tr.ess td.lab{color:var(--warn);font-weight:700}
.n2-chart tr.pick td.lab{color:var(--good);font-weight:700}
.n2-chart tr.gone td,.n2-chart td.gone,.n2-chart th.gone{opacity:.35;text-decoration:line-through}
.n2-chart td.cov{background:var(--good-soft)}
.n2-steps{margin:0;padding-left:20px;font-size:.88rem;display:flex;flex-direction:column;gap:4px}
.n2-steps li.now{font-weight:700}
.n2-result{font-size:1.1rem;line-height:1.6;overflow-x:auto}
.n2-result .lbl{font:600 .78rem var(--font-body);color:var(--muted);margin-right:8px;text-transform:uppercase;letter-spacing:.04em}
.n2-tag{display:inline-block;font:700 .74rem var(--font-body);padding:2px 8px;border-radius:999px;border:1px solid var(--line);background:var(--panel)}
.n2-tag.good{color:var(--good);border-color:var(--good)}
.n2-tag.bad{color:var(--bad);border-color:var(--bad)}
.n2-tag.warn{color:var(--warn);border-color:var(--warn)}
`;
  /** Keep the highlighted row of a scrolling log in view. */
  N.scrollCur = function (box) {
    const tr = box.querySelector('tr.cur');
    if (!tr) return;
    // position of the row inside the scrolling box (offsetTop of a row is relative to its table)
    const r = tr.getBoundingClientRect();
    const top = r.top - box.getBoundingClientRect().top + box.scrollTop;
    const thead = box.querySelector('thead');
    const head = thead ? thead.offsetHeight : 0;
    if (top + r.height > box.scrollTop + box.clientHeight) box.scrollTop = top + r.height - box.clientHeight + 12;
    else if (top - head < box.scrollTop) box.scrollTop = Math.max(0, top - head - 4);
  };
  N.css = function () {
    if (typeof document === 'undefined') return;
    if (EL.arithKit && EL.arithKit.css) EL.arithKit.css();
    if (document.getElementById('n2-style')) return;
    const s = document.createElement('style');
    s.id = 'n2-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  };
})();
