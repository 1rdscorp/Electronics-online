/* Digital → fast arithmetic, fixed point and floating point.
 * Shared helpers for the sims, exercises and labs of this folder (namespace EL.arithKit).
 *
 *   A.css()                 style sheet for the HTML panels beside the canvases
 *   A.unitNet()             a unit-delay gate simulator: every gate output at time t+1 is its function of
 *                           the inputs at time t. Run it from the settled state of the old inputs with the
 *                           new inputs applied at t = 0 and it returns the whole trace (glitches included).
 *   A.adders.ripple(n) / A.adders.cla(n, mode)   gate-level nets of the adders used in the lesson
 *   A.arrayMultiplier(n)    gate-level net of an n × n array multiplier (AND gates + rows of full adders)
 *   A.FMT, A.decode, A.encode, A.exact …   IEEE 754 half / single helpers (round to nearest, ties to even)
 *   A.fixed(...)            fixed-point quantization (round or truncate, wrap or saturate)
 *   A.bitRow(...)           draw a row of bit cells with weights (clickable), A.hitBit(...)
 *   A.fig                   helpers for the lesson figures (inline SVG), built on EL.dlogic.svg
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A = (EL.arithKit = {});

  /* ------------------------------------------------------------ style */
  const CSS = `
.ak-wrap{display:flex;flex-direction:column;gap:8px}
.ak-row{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:flex-start}
.ak-cv{flex:1 1 470px;min-width:0;position:relative}
.ak-row>.ak-card{flex:1 1 250px;min-width:0}
.ak-row.ak-wide-cards>.ak-card{flex-basis:300px}
.ak-cv canvas{display:block;width:100%;border-radius:8px}
.ak-cv canvas:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.ak-side{flex:1 1 240px;max-width:380px;min-width:0;font-size:.9rem;display:flex;flex-direction:column;gap:10px}
.ak-card{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.ak-card h4{margin:0 0 6px;font:600 .78rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.ak-eq{display:flex;flex-wrap:wrap;align-items:center;gap:4px 4px;margin:4px 0;padding:4px 6px;border-radius:8px;line-height:1.6}
.ak-eq.sel{background:var(--cat-soft)}
.ak-eq .lhs{border:1px solid var(--line);background:var(--panel);border-radius:7px;padding:1px 8px;min-height:30px;cursor:pointer;font:inherit;color:var(--ink);display:inline-flex;align-items:center;gap:6px}
.ak-eq .lhs[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 30%,transparent)}
.ak-eq .lhs b{font-family:var(--font-mono)}
.ak-eq .op{color:var(--muted)}
.ak-eq .tm{padding:0 5px;border-radius:6px;border:1px solid transparent}
.ak-eq .tm.on{background:var(--good-soft);border-color:var(--good)}
.ak-eq .tm.why{outline:2px solid var(--accent);outline-offset:1px}
.ak-kv{display:grid;grid-template-columns:fit-content(46%) minmax(0,1fr);gap:3px 12px;font-size:.88rem;align-items:baseline}
.ak-kv span{color:var(--muted)}
.ak-kv b{font-family:var(--font-mono);font-weight:600;overflow-wrap:anywhere}
.ak-small{font-size:.82rem;color:var(--muted);margin:0}
.ak-log{border-collapse:collapse;font:500 .84rem var(--font-mono);width:100%}
.ak-log th{font:600 .76rem var(--font-body);color:var(--muted);padding:3px 6px;border-bottom:1px solid var(--line);text-align:left}
.ak-log td{padding:2px 6px;color:var(--ink-2);white-space:nowrap}
.ak-log tr.cur td{background:var(--cat-soft);color:var(--ink);font-weight:700}
.ak-scroll{overflow-x:auto}
@media (max-width:520px){.ak-log{font-size:.74rem}.ak-log td,.ak-log th{padding:2px 3px}.ak-log .ak-wide{display:none}}
.ak-pills{display:flex;flex-wrap:wrap;gap:6px}
.ak-pills button{font:500 .8rem var(--font-body);border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:999px;padding:4px 10px;min-height:32px;cursor:pointer}
.ak-pills button:hover{border-color:var(--accent)}
.ak-tag{display:inline-block;font:700 .74rem var(--font-body);padding:2px 8px;border-radius:999px;border:1px solid var(--line);background:var(--panel)}
.ak-tag.good{color:var(--good);border-color:var(--good)}
.ak-tag.warn{color:var(--warn);border-color:var(--warn)}
.ak-tag.bad{color:var(--bad);border-color:var(--bad)}
.ak-tag.acc{color:var(--accent);border-color:var(--accent)}
`;
  A.css = function () {
    if (EL.dlogic && EL.dlogic.css) EL.dlogic.css();
    if (document.getElementById('ak-style')) return;
    const s = document.createElement('style');
    s.id = 'ak-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  };

  /* ------------------------------------------------------------ small helpers */
  const SUBS = '₀₁₂₃₄₅₆₇₈₉';
  A.sub = (n) => String(n).split('').map((d) => SUBS[d] || d).join('');
  const SUPS = { '-': '⁻', '−': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  A.sup = (n) => String(n).split('').map((d) => SUPS[d] || d).join('');
  A.minus = (s) => String(s).replace(/-/g, '−');
  A.bin = (n, w) => {
    let s = '';
    for (let i = w - 1; i >= 0; i--) s += Math.floor(n / 2 ** i) % 2;
    return s;
  };
  /** Binary string with a space every 4 bits from the right. */
  A.nib = (s) => String(s).replace(/\B(?=(\d{4})+(?!\d))/g, ' ');
  A.hex = (u, bits) => (u >>> 0).toString(16).toUpperCase().padStart(Math.ceil(bits / 4), '0');
  /** Accepted spellings of a bit string answer: plain, nibble-spaced, 0b prefix. */
  A.bitAnswers = (s) => {
    const set = new Set([s, A.nib(s), '0b' + s, s + '₂']);
    return Array.from(set);
  };
  /** Accepted spellings of a hex answer. */
  A.hexAnswers = (h) => {
    const H = h.toUpperCase();
    const sp = H.replace(/\B(?=([0-9A-F]{4})+(?![0-9A-F]))/g, ' ');
    return Array.from(new Set([H, '0x' + H, H + 'h', sp, '0x' + sp, H.toLowerCase(), '0x' + H.toLowerCase(), H + '₁₆']));
  };
  /** A number with up to `d` significant digits, minus signs as −, no trailing zeros. */
  A.num = (v, d = 6) => {
    if (!isFinite(v)) return Number.isNaN(v) ? 'NaN' : v > 0 ? '+∞' : '−∞';
    if (v === 0) return Object.is(v, -0) ? '−0' : '0';
    const a = Math.abs(v);
    if (a >= 1e-4 && a < 1e7) return A.minus(String(Number(v.toPrecision(d))));
    const e = Math.floor(Math.log10(a));
    let m = Number((v / 10 ** e).toPrecision(d));
    let ee = e;
    if (Math.abs(m) >= 10) { m /= 10; ee++; }
    return A.minus(String(m)) + ' × 10' + A.sup(ee);
  };

  /* ===================================================================== unit-delay gate simulator */
  /**
   * const N = A.unitNet();
   *   N.input(name)                 declare an input
   *   N.and(out, [ins]) / N.or / N.xor / N.gate(out, [ins], fn, kind)
   *   N.out(name)                   mark a signal as an output (for the settle time)
   *   const R = N.run(oldInputs, newInputs)   // objects name → 0/1 (missing = 0)
   *     R.at(name, t), R.T (settle time of the outputs), R.Tall (last change of any signal),
   *     R.last(name) (time of the last change of a signal, 0 if none), R.changes(name)
   * Every gate has a delay of exactly one unit (one gate delay τ).
   */
  A.unitNet = function () {
    const N = { names: [], idx: {}, gates: [], inputs: [], outputs: [] };
    N.sig = (name) => {
      if (!(name in N.idx)) {
        N.idx[name] = N.names.length;
        N.names.push(name);
      }
      return N.idx[name];
    };
    N.input = (name) => {
      const i = N.sig(name);
      if (!N.inputs.includes(i)) N.inputs.push(i);
      return i;
    };
    N.out = (name) => N.outputs.push(N.sig(name));
    N.tag = '';
    N.gate = (out, ins, fn, kind) => N.gates.push({ out: N.sig(out), ins: ins.map(N.sig), fn, kind: kind || 'gate', name: out, unit: N.tag });
    /** Names of the gate outputs that belong to a unit (set N.tag before creating them). */
    N.unit = (tag) => N.gates.filter((G) => G.unit === tag).map((G) => G.name);
    N.and = (out, ins) => N.gate(out, ins, (v) => (v.every((x) => x) ? 1 : 0), 'AND');
    N.or = (out, ins) => N.gate(out, ins, (v) => (v.some((x) => x) ? 1 : 0), 'OR');
    N.xor = (out, ins) => N.gate(out, ins, (v) => v.reduce((a, b) => a ^ b, 0), 'XOR');
    /** Sum-of-products as two gate levels: AND per product (single literals pass straight), then OR. */
    N.sop = (out, terms, prefix) => {
      const lits = terms.map((t, k) => {
        if (t.length === 1) return t[0];
        const nm = (prefix || out) + '·' + k;
        N.and(nm, t);
        return nm;
      });
      if (lits.length === 1) N.gate(out, lits, (v) => v[0], 'BUF');
      else N.or(out, lits);
    };
    function step(prev, inputsVec) {
      const next = prev.slice();
      N.gates.forEach((G) => {
        next[G.out] = G.fn(G.ins.map((i) => prev[i]));
      });
      N.inputs.forEach((i) => (next[i] = inputsVec[i]));
      return next;
    }
    function vec(obj) {
      const v = new Array(N.names.length).fill(0);
      N.inputs.forEach((i) => (v[i] = obj && obj[N.names[i]] ? 1 : 0));
      return v;
    }
    /** Settled values for a set of inputs. */
    N.settle = (inObj) => {
      const iv = vec(inObj);
      let s = iv.slice();
      for (let k = 0; k < 400; k++) {
        const n2 = step(s, iv);
        if (n2.every((x, i) => x === s[i])) return n2;
        s = n2;
      }
      return s;
    };
    /** Longest path (in gate delays) from the inputs (except the constants listed) to any output. */
    N.critical = (constants = ['c0', 'zero']) => {
      // constant propagation first: an AND with a constant-0 input never changes, and so on
      const k = new Array(N.names.length).fill(null);
      N.inputs.forEach((i) => constants.includes(N.names[i]) && (k[i] = 0));
      for (let pass = 0; pass < 400; pass++) {
        let ch = false;
        N.gates.forEach((G) => {
          if (k[G.out] != null) return;
          const v = G.ins.map((i) => k[i]);
          let c = null;
          if (G.kind === 'AND' && v.includes(0)) c = 0;
          else if (G.kind === 'OR' && v.includes(1)) c = 1;
          else if (v.every((x) => x != null)) c = G.fn(v);
          if (c != null) {
            k[G.out] = c;
            ch = true;
          }
        });
        if (!ch) break;
      }
      const arr = new Array(N.names.length).fill(-Infinity);
      N.inputs.forEach((i) => (arr[i] = k[i] != null ? -Infinity : 0));
      for (let pass = 0; pass < 400; pass++) {
        let ch = false;
        N.gates.forEach((G) => {
          if (k[G.out] != null) return;
          const v = 1 + Math.max(...G.ins.map((i) => arr[i]));
          if (v > arr[G.out]) {
            arr[G.out] = v;
            ch = true;
          }
        });
        if (!ch) break;
      }
      return N.outputs.reduce((m, i) => Math.max(m, arr[i]), 0);
    };
    N.run = (oldIn, newIn, maxT = 200) => {
      const s0 = N.settle(oldIn);
      const iv = vec(newIn);
      const trace = [];
      let s = s0.slice();
      N.inputs.forEach((i) => (s[i] = iv[i]));
      trace.push(s);
      for (let t = 1; t <= maxT; t++) {
        const n2 = step(s, iv);
        if (n2.every((x, i) => x === s[i])) break;
        trace.push(n2);
        s = n2;
      }
      const lastOf = new Array(N.names.length).fill(0);
      for (let t = 1; t < trace.length; t++) {
        for (let i = 0; i < N.names.length; i++) if (trace[t][i] !== trace[t - 1][i]) lastOf[i] = t;
      }
      const R = {
        trace,
        before: s0,
        Tall: trace.length - 1,
        T: N.outputs.reduce((m, i) => Math.max(m, lastOf[i]), 0),
        idx: N.idx,
        at(name, t) {
          const i = N.idx[name];
          if (i == null) return 0;
          if (t < 0) return s0[i];
          const k = Math.min(trace.length - 1, Math.floor(t));
          return trace[k][i];
        },
        last: (name) => (N.idx[name] == null ? 0 : lastOf[N.idx[name]]),
        /** 0..1 while the signal is about to change during (k, k+1], else −1. */
        busy(name, t) {
          const i = N.idx[name];
          if (i == null || t < 0) return -1;
          const k = Math.floor(t);
          if (k + 1 >= trace.length) return -1;
          return trace[k + 1][i] !== trace[k][i] ? t - k : -1;
        },
        changes(name) {
          const i = N.idx[name];
          const out = [];
          for (let t = 1; t < trace.length; t++) if (trace[t][i] !== trace[t - 1][i]) out.push(t);
          return out;
        },
      };
      return R;
    };
    return N;
  };

  /* ------------------------------------------------------------ adder nets */
  A.adders = {};
  /** n-bit ripple-carry adder: g = ab, p = a⊕b, c(i+1) = g + p·c (AND then OR), s = p ⊕ c. */
  A.adders.ripple = function (n) {
    const N = A.unitNet();
    N.input('c0');
    for (let i = 0; i < n; i++) {
      N.input('a' + i);
      N.input('b' + i);
    }
    for (let i = 0; i < n; i++) {
      N.tag = 'fa' + i;
      N.and('g' + i, ['a' + i, 'b' + i]);
      N.xor('p' + i, ['a' + i, 'b' + i]);
      N.and('t' + i, ['p' + i, 'c' + i]);
      N.or('c' + (i + 1), ['g' + i, 't' + i]);
      N.xor('s' + i, ['p' + i, 'c' + i]);
      N.out('s' + i);
    }
    N.out('c' + n);
    N.n = n;
    return N;
  };

  /** Products for the carry out of bit (base+k) of a group, from carry-in `cin`. */
  function groupTerms(base, k, cin) {
    const terms = [];
    for (let t = k; t >= 0; t--) {
      const tm = [];
      for (let u = k; u > t; u--) tm.push('p' + (base + u));
      tm.push('g' + (base + t));
      terms.push(tm);
    }
    const last = [];
    for (let u = k; u >= 0; u--) last.push('p' + (base + u));
    last.push(cin);
    terms.push(last);
    return terms;
  }
  A.groupTerms = groupTerms;

  /**
   * n-bit carry-lookahead adder from 4-bit lookahead groups.
   *   mode 'block': each group computes its own carries and its carry-out from its carry-in; the
   *                 carry ripples from group to group (2 gate delays per group).
   *   mode 'tree' : each group produces a group generate G and propagate P; a second-level lookahead
   *                 unit computes every group carry-in at once.
   */
  /** Lookahead products: carry out of child k from carry-in cin, children given by their G and P names. */
  function laTerms(Gs, Ps, k, cin) {
    const terms = [];
    for (let t = k; t >= 0; t--) {
      const tm = [];
      for (let u = k; u > t; u--) tm.push(Ps[u]);
      tm.push(Gs[t]);
      terms.push(tm);
    }
    if (cin) {
      const last = [];
      for (let u = k; u >= 0; u--) last.push(Ps[u]);
      last.push(cin);
      terms.push(last);
    }
    return terms;
  }
  A.adders.cla = function (n, mode) {
    const N = A.unitNet();
    N.input('c0');
    for (let i = 0; i < n; i++) {
      N.input('a' + i);
      N.input('b' + i);
    }
    for (let i = 0; i < n; i++) {
      N.tag = 'bit' + i;
      N.and('g' + i, ['a' + i, 'b' + i]);
      N.xor('p' + i, ['a' + i, 'b' + i]);
    }
    const nG = Math.ceil(n / 4);
    const tree = mode === 'tree' && nG > 1;
    if (!tree) {
      for (let j = 0; j < nG; j++) {
        const base = 4 * j;
        N.tag = 'grp' + j;
        for (let k = 0; k <= 3; k++) N.sop('c' + (base + k + 1), groupTerms(base, k, 'c' + base), 'L1.' + j + '.' + k);
      }
    } else {
      // build the lookahead tree bottom-up: nodes of 4 children; leaves are the bits
      let level = [];
      for (let i = 0; i < n; i++) level.push({ G: 'g' + i, P: 'p' + i, lo: i, kids: null });
      let L = 0;
      const levels = [level];
      while (level.length > 4) {
        L++;
        const up = [];
        for (let j = 0; j < level.length; j += 4) {
          const kids = level.slice(j, j + 4);
          const nm = 'L' + L + '.' + j / 4;
          N.tag = L === 1 ? 'grp' + j / 4 : 'lvl' + L + '.' + j / 4;
          const node = { G: 'G' + nm, P: 'P' + nm, lo: kids[0].lo, kids, level: L };
          N.sop(node.G, laTerms(kids.map((x) => x.G), kids.map((x) => x.P), kids.length - 1, null), 'GG' + nm);
          N.and(node.P, kids.map((x) => x.P));
          up.push(node);
        }
        level = up;
        levels.push(level);
      }
      const root = { kids: level, lo: 0, level: L + 1 };
      N.levels = L + 1;
      // top-down: carry into every child of a node from the node's carry-in
      const down = (node, cin, isRoot) => {
        const kids = node.kids;
        const Gs = kids.map((x) => x.G), Ps = kids.map((x) => x.P);
        const last = isRoot ? kids.length - 1 : kids.length - 2; // the root also makes the carry-out
        N.tag = isRoot ? 'root' : node.level === 1 ? 'grp' + node.lo / 4 : 'lvl' + node.level + '.' + node.lo;
        for (let k = 0; k <= last; k++) {
          const target = k + 1 < kids.length ? 'c' + kids[k + 1].lo : 'c' + n;
          N.sop(target, laTerms(Gs, Ps, k, cin), 'LA' + (node.level || 0) + '.' + node.lo + '.' + k);
        }
        kids.forEach((kid, k) => {
          if (kid.kids) down(kid, 'c' + kid.lo, false);
        });
      };
      down(root, 'c0', true);
    }
    for (let i = 0; i < n; i++) {
      N.tag = 'bit' + i;
      N.xor('s' + i, ['p' + i, 'c' + i]);
      N.out('s' + i);
    }
    N.tag = '';
    N.out('c' + n);
    N.n = n;
    N.mode = tree ? 'tree' : 'block';
    if (!N.levels) N.levels = 1;
    return N;
  };
  /** Input object for A + B (n bits). */
  A.addIn = (a, b, n, c0 = 0) => {
    const o = { c0 };
    for (let i = 0; i < n; i++) {
      o['a' + i] = Math.floor(a / 2 ** i) % 2;
      o['b' + i] = Math.floor(b / 2 ** i) % 2;
    }
    return o;
  };
  /** Read the sum bits (and carry-out) of an adder run at time t. */
  A.sumAt = (R, n, t) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += R.at('s' + i, t) * 2 ** i;
    return s + R.at('c' + n, t) * 2 ** n;
  };

  /* ------------------------------------------------------------ array multiplier net */
  /**
   * n × n array multiplier. pp_i_j = a_i·b_j. Row j (1 … n−1) is an n-bit ripple-carry adder of full
   * adders at weights j … j+n−1: x = the previous row's output at that weight, y = pp_(k−j)_j, cin from the
   * cell on the right. Full adders are gate-level (g, p, AND-OR carry, XOR sum).
   * Product bits: p0 = pp_0_0; p_j = sum of the rightmost cell of row j; the last row gives the rest.
   */
  A.arrayMultiplier = function (n) {
    const N = A.unitNet();
    N.input('zero');
    for (let i = 0; i < n; i++) {
      N.input('a' + i);
      N.input('b' + i);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) N.and('pp' + i + '_' + j, ['a' + i, 'b' + j]);
    // prev[k] = signal name entering the next row at weight k
    let prev = {};
    for (let k = 0; k < n; k++) prev[k] = 'pp' + k + '_0';
    prev[n] = 'zero';
    const cells = [];
    const outs = { 0: 'pp0_0' };
    for (let j = 1; j < n; j++) {
      const next = {};
      let cin = 'zero';
      for (let k = j; k < j + n; k++) {
        const id = 'f' + j + '_' + k;
        const x = prev[k] || 'zero', y = 'pp' + (k - j) + '_' + j;
        N.and(id + 'g', [x, y]);
        N.xor(id + 'p', [x, y]);
        N.and(id + 't', [id + 'p', cin]);
        N.or(id + 'c', [id + 'g', id + 't']);
        N.xor(id + 's', [id + 'p', cin]);
        cells.push({ j, k, id, x, y, cin });
        next[k] = id + 's';
        cin = id + 'c';
      }
      next[j + n] = cin;
      outs[j] = next[j];
      prev = next;
    }
    for (let k = n; k < 2 * n; k++) outs[k] = prev[k];
    for (let k = 0; k < 2 * n; k++) N.out(outs[k]);
    N.cells = cells;
    N.outs = outs;
    N.n = n;
    return N;
  };
  A.mulIn = (a, b, n) => {
    const o = { zero: 0 };
    for (let i = 0; i < n; i++) {
      o['a' + i] = (a >> i) & 1;
      o['b' + i] = (b >> i) & 1;
    }
    return o;
  };
  A.productAt = (N, R, t) => {
    let p = 0;
    for (let k = 0; k < 2 * N.n; k++) p += R.at(N.outs[k], t) * 2 ** k;
    return p;
  };

  /* ------------------------------------------------------------ delay formulas used in the lesson */
  A.delay = {
    // worst case of the nets above with no carry-in (verified by simulation and static timing)
    ripple: (n) => 2 * n,
    block: (n) => (n <= 4 ? 4 : n / 2 + 2),
    tree: (n) => ({ 4: 4, 8: 7, 16: 8, 32: 11, 64: 12 })[n],
    array: (n) => 6 * n - 7,
  };

  /* ===================================================================== IEEE 754 */
  A.FMT = {
    half: { id: 'half', name: 'half precision (binary16)', bits: 16, eb: 5, fb: 10, bias: 15 },
    single: { id: 'single', name: 'single precision (binary32)', bits: 32, eb: 8, fb: 23, bias: 127 },
  };
  const P2 = (k) => Math.pow(2, k);
  /** Decode a bit pattern (unsigned integer) of format F. */
  A.decode = function (u, F) {
    u = F.bits === 32 ? u >>> 0 : u & 0xffff;
    const s = Math.floor(u / P2(F.bits - 1)) % 2;
    const E = Math.floor(u / P2(F.fb)) % P2(F.eb);
    const f = u % P2(F.fb);
    const Emax = P2(F.eb) - 1;
    const r = { u, s, E, f, F };
    if (E === Emax) {
      r.kind = f === 0 ? 'inf' : 'nan';
      r.value = f === 0 ? (s ? -Infinity : Infinity) : NaN;
      return r;
    }
    if (E === 0) {
      r.kind = f === 0 ? 'zero' : 'subnormal';
      r.e = 1 - F.bias;
      r.sig = f;
      r.hidden = 0;
    } else {
      r.kind = 'normal';
      r.e = E - F.bias;
      r.sig = f + P2(F.fb);
      r.hidden = 1;
    }
    r.exp2 = r.e - F.fb;
    r.value = (s ? -1 : 1) * r.sig * P2(r.exp2);
    if (r.kind === 'zero') r.value = s ? -0 : 0;
    return r;
  };
  const roundEven = (x) => {
    const fl = Math.floor(x);
    const d = x - fl;
    if (d > 0.5) return fl + 1;
    if (d < 0.5) return fl;
    return fl % 2 === 0 ? fl : fl + 1;
  };
  /** Encode a JavaScript number into format F, rounding to nearest (ties to even). Returns the pattern. */
  A.encode = function (x, F) {
    const Emax = P2(F.eb) - 1;
    const signMul = P2(F.bits - 1);
    if (Number.isNaN(x)) return Emax * P2(F.fb) + P2(F.fb - 1); // quiet NaN
    const s = x < 0 || Object.is(x, -0) ? 1 : 0;
    const a = Math.abs(x);
    const pack = (E, f) => s * signMul + E * P2(F.fb) + f;
    if (a === Infinity) return pack(Emax, 0);
    if (a === 0) return pack(0, 0);
    let e = Math.floor(Math.log2(a));
    while (P2(e) > a) e--;
    while (P2(e + 1) <= a) e++;
    const emin = 1 - F.bias;
    if (e < emin) e = emin;
    let r = roundEven(a / P2(e - F.fb));
    if (r >= P2(F.fb + 1)) {
      r /= 2;
      e++;
    }
    if (e > F.bias) return pack(Emax, 0);
    if (r < P2(F.fb)) return pack(0, r);
    return pack(e + F.bias, r - P2(F.fb));
  };
  /** Nearest value of format F to x (as a JS number). */
  A.round = (x, F) => A.decode(A.encode(x, F), F).value;
  /** Next pattern toward +∞ / −∞ (finite steps; NaN stays). */
  A.nextUp = function (u, F) {
    const d = A.decode(u, F);
    if (d.kind === 'nan' || (d.kind === 'inf' && !d.s)) return u;
    if (d.kind === 'zero') return 1; // smallest positive subnormal
    return d.s ? u - 1 : u + 1; // (−smallest subnormal − 1 = −0, which is right)
  };
  A.nextDown = function (u, F) {
    const d = A.decode(u, F);
    if (d.kind === 'nan' || (d.kind === 'inf' && d.s)) return u;
    const signMul = P2(F.bits - 1);
    if (d.kind === 'zero') return signMul + 1; // −smallest subnormal
    return d.s ? u + 1 : u - 1;
  };
  /** Spacing from |x| to the next float of larger magnitude (the ULP of x), for finite x. */
  A.ulp = function (u, F) {
    const d = A.decode(u, F);
    if (d.kind === 'inf' || d.kind === 'nan') return NaN;
    return P2(d.exp2);
  };
  /** Pattern of special values. */
  A.special = function (name, F) {
    const Emax = P2(F.eb) - 1;
    const sm = P2(F.bits - 1);
    switch (name) {
      case '+0': return 0;
      case '-0': return sm;
      case 'one': return F.bias * P2(F.fb);
      case 'minsub': return 1;
      case 'maxsub': return P2(F.fb) - 1;
      case 'minnorm': return P2(F.fb);
      case 'max': return (Emax - 1) * P2(F.fb) + P2(F.fb) - 1;
      case '+inf': return Emax * P2(F.fb);
      case '-inf': return sm + Emax * P2(F.fb);
      case 'nan': return Emax * P2(F.fb) + P2(F.fb - 1);
      default: return 0;
    }
  };

  /**
   * Exact decimal expansion of sig × 2^exp2 (sig a non-negative integer).
   * Returns {int, frac, digits (significant digits string), exp10 (power of ten of the first digit)}.
   */
  A.exact = function (sig, exp2) {
    if (sig === 0) return { int: '0', frac: '', digits: '0', exp10: 0, str: '0' };
    let int, frac;
    if (exp2 >= 0) {
      int = (BigInt(sig) << BigInt(exp2)).toString();
      frac = '';
    } else {
      const k = -exp2;
      const num = BigInt(sig) * 5n ** BigInt(k);
      const s = num.toString().padStart(k + 1, '0');
      int = s.slice(0, s.length - k);
      frac = s.slice(s.length - k).replace(/0+$/, '');
    }
    const all = (int === '0' ? '' : int) + frac;
    const lead = all.match(/^0*/)[0].length;
    const digits = all.slice(lead).replace(/0+$/, '') || '0';
    const exp10 = int !== '0' ? int.length - 1 : -(lead + 1);
    return { int, frac, digits, exp10, str: int + (frac ? '.' + frac : '') };
  };
  /** Exact decimal of a decoded value, shortened to `max` significant digits with an ellipsis. */
  A.exactText = function (d, max = 40) {
    if (d.kind === 'nan') return 'NaN';
    if (d.kind === 'inf') return d.s ? '−∞' : '+∞';
    if (d.kind === 'zero') return d.s ? '−0' : '0';
    const X = A.exact(d.sig, d.exp2);
    const sign = d.s ? '−' : '';
    const nd = X.digits.length;
    if (X.exp10 >= -6 && X.exp10 < 21) {
      let s = X.str;
      // shorten long fractions
      const firstSig = X.exp10 >= 0 ? 0 : -X.exp10 - 1; // zeros after the point before the first digit
      const keep = X.exp10 >= 0 ? max - X.int.length : firstSig + max;
      if (X.frac.length > Math.max(0, keep)) s = X.int + '.' + X.frac.slice(0, Math.max(1, keep)) + '…';
      return sign + s;
    }
    let m = X.digits.slice(0, max);
    m = m[0] + (m.length > 1 ? '.' + m.slice(1) : '') + (nd > max ? '…' : '');
    return sign + m + ' × 10' + A.sup(X.exp10);
  };
  /** Number of significant digits of the exact value. */
  A.exactDigits = (d) => (d.kind === 'normal' || d.kind === 'subnormal' ? A.exact(d.sig, d.exp2).digits.length : 0);
  /** Shortest decimal that rounds back to the same pattern (for display). */
  A.shortest = function (d) {
    if (d.kind === 'nan') return 'NaN';
    if (d.kind === 'inf') return d.s ? '−∞' : '+∞';
    if (d.kind === 'zero') return d.s ? '−0' : '0';
    for (let p = 1; p <= 17; p++) {
      const v = Number(d.value.toPrecision(p));
      if (A.encode(v, d.F) === d.u) return A.num(v, p);
    }
    return A.num(d.value, 17);
  };
  /** Parse a typed decimal: accepts inf, −inf, nan, −0, 1e-5, 1.5 × 10^-3, US digit groups (16,777,216); a lone comma that is not a digit group (0,5) is read as a decimal point. */
  A.parseDec = function (str) {
    let s = String(str || '').trim().toLowerCase().replace(/−/g, '-').replace(/\s+/g, '');
    if (!s) return null;
    if (/^[+]?(inf|infinity|∞|\+∞)$/.test(s)) return Infinity;
    if (/^-(inf|infinity|∞)$/.test(s)) return -Infinity;
    if (/^[+-]?nan$/.test(s)) return NaN;
    if (/^[-+]?[1-9]\d{0,2}(,\d{3})+(\.\d*)?(e[-+]?\d+)?$/.test(s)) s = s.replace(/,/g, '');
    else if (/^[-+]?\d+,\d+$/.test(s)) s = s.replace(',', '.');
    s = s.replace(/[×x*]10\^?/, 'e');
    if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/.test(s)) return null;
    return parseFloat(s);
  };

  /* ===================================================================== fixed point */
  /**
   * Quantize x into Qm.n (m integer bits — including the sign bit when signed — and n fraction bits).
   * round: 'nearest' (add half an LSB, then drop bits: ties go up) | 'trunc' (drop bits: toward −∞)
   * ovf:   'wrap' (keep the low bits, like plain binary arithmetic) | 'sat' (clamp to the nearest end)
   */
  A.fixed = function (x, m, n, signed, round = 'nearest', ovf = 'wrap') {
    const w = m + n;
    const scale = P2(n);
    const cmin = signed ? -P2(w - 1) : 0;
    const cmax = signed ? P2(w - 1) - 1 : P2(w) - 1;
    const raw = x * scale;
    let q = round === 'trunc' ? Math.floor(raw) : Math.floor(raw + 0.5);
    let overflow = false, saturated = false;
    if (q > cmax || q < cmin) {
      overflow = true;
      if (ovf === 'sat') {
        q = q > cmax ? cmax : cmin;
        saturated = true;
      } else {
        const M = P2(w);
        q = ((q % M) + M) % M;
        if (signed && q > cmax) q -= M;
      }
    }
    const u = ((q % P2(w)) + P2(w)) % P2(w);
    const value = q / scale;
    return { q, u, value, error: value - x, overflow, saturated, min: cmin / scale, max: cmax / scale, res: 1 / scale, w, cmin, cmax };
  };
  /** Value of a w-bit pattern u read as Qm.n. */
  A.fixedValue = (u, m, n, signed) => {
    const w = m + n;
    let q = u;
    if (signed && u >= P2(w - 1)) q = u - P2(w);
    return q / P2(n);
  };

  /* ===================================================================== drawing helpers */
  /**
   * Row of bit cells. bits: array MSB first of {v, color, dim, hi, label, top (weight text)}.
   * o: {x, y, cw, ch, gap (extra space every `group` cells), group, point (index after which a binary point is drawn)}
   * Returns cell rectangles [{x, y, w, h}] (MSB first).
   */
  A.bitRow = function (g, bits, o) {
    const t = EL.theme();
    const rects = [];
    let x = o.x;
    bits.forEach((b, k) => {
      if (k > 0 && o.group && k % o.group === 0) x += o.gap || 0;
      const w = o.cw, h = o.ch;
      const col = b.color || t.digital;
      g.save();
      if (b.dim) g.globalAlpha = 0.5;
      D.roundRect(g, x + 1.5, o.y, w - 3, h, Math.min(7, w * 0.22));
      g.fillStyle = b.v ? EL.blocksKit.rgba(col, t.dark ? 0.3 : 0.17) : t.bg;
      g.fill();
      g.strokeStyle = b.hi ? t.accent : b.v ? col : t.line;
      g.lineWidth = b.hi ? 2.4 : 1.4;
      g.stroke();
      g.restore();
      D.label(g, b.v == null ? '·' : String(b.v), x + w / 2, o.y + h / 2 + 0.5, {
        align: 'center', size: Math.max(10, Math.min(17, w * 0.5, h * 0.5)), bold: true, mono: true, color: b.v ? col : t.muted,
      });
      if (b.top) D.label(g, b.top, x + w / 2, o.y - (o.topGap || 9), { align: 'center', size: o.topSize || 10, color: b.topColor || t.muted, mono: true });
      if (b.label) D.label(g, b.label, x + w / 2, o.y + h + (o.botGap || 10), { align: 'center', size: o.botSize || 10, color: b.labelColor || t.muted, bold: true });
      rects.push({ x, y: o.y, w, h });
      if (o.point != null && k === o.point) {
        D.dot(g, x + w + (o.pointGap || 0) / 2 + (o.pointGap ? 0 : 0), o.y + h - 2, 3.4, t.accent);
        x += o.pointGap || 0;
      }
      x += w;
    });
    return rects;
  };
  /** Index of the rectangle containing p (with a little slack), or −1. */
  A.hit = (rects, p, slack = 3) => rects.findIndex((r) => p.x >= r.x - slack && p.x <= r.x + r.w + slack && p.y >= r.y - slack && p.y <= r.y + r.h + slack);

  /** Canvas inside `parent` whose height follows a function of its drawing width. */
  A.canvas = function (ctx, parent, heightFor) {
    return ctx.canvas({ parent, height: (w) => heightFor(Math.max(200, w || 600)) });
  };

  /** Small status pill on a canvas. */
  A.pill = function (g, text, x, y, color, o = {}) {
    return EL.blocksKit.tag(g, text, x, y, color, o);
  };

  /* ===================================================================== lesson figures (inline SVG)
   * A.fig: what the figures of the two lessons share, on top of EL.dlogic.svg (content/digital/logic/common.js),
   * so that gates, bit cells and labels look like those of the logic lessons. Colors are CSS variables only.
   *   F.COL                      colors by meaning (carry, generate, propagate, sign / exponent / fraction field)
   *   F.title / F.note           panel title, secondary text
   *   F.gate(type, x, y, dir)    a gate symbol pointing right, left, down or up
   *   F.block(x, y, w, h, lines) a named block of a block diagram
   *   F.mux(x, y, w, h, dir)     multiplexer (trapezoid) whose output side is the short one
   *   F.cell(x, y, w, h, text)   one cell with text (subscripts allowed)
 *   F.rich(x, y, text)         a line of text with subscripts and exponents; F.pow(x, y, base, exp)
   *   F.plot(o)                  axes of a plot; returns the coordinate functions
   *   F.numline(o)               a number line with ticks; returns its coordinate function
   *   F.hopV(x, y1, y2, yc)      a vertical wire that hops over a horizontal one at yc */
  const S = EL.dlogic.svg;
  const F = (A.fig = {});
  F.S = S;
  F.COL = {
    carry: 'var(--c-warn)', gen: 'var(--c-good)', prop: 'var(--c-accent)', dig: 'var(--c-digital)',
    sign: 'var(--c-bad)', exp: 'var(--c-warn)', frac: 'var(--c-digital)', muted: 'var(--c-muted)', ink: 'var(--c-ink)',
  };
  const r1 = (v) => Math.round(v * 10) / 10;
  F.title = (x, y, t, o = {}) => S.text(x, y, t, Object.assign({ size: 14, weight: 700 }, o));
  F.note = (x, y, t, o = {}) => S.text(x, y, t, Object.assign({ size: 12.5, weight: 500, color: S.MUTED }, o));

  /**
   * A gate symbol of EL.dlogic.svg turned to point right ('r'), down ('d'), left ('l') or up ('u').
   * (x, y) is the middle of the input side. o as for S.gate. Returns {svg, ins (sorted top to bottom, or left to
   * right), out, len (from the input side to the output)}.
   */
  F.gate = function (type, x, y, dir, o = {}) {
    const G = S.gate(type, x, y, o);
    const rot = { r: 0, d: 90, l: 180, u: -90 }[dir || 'r'];
    const tr = (p) => (rot === 0 ? p : rot === 90 ? [x - (p[1] - y), y + (p[0] - x)] : rot === 180 ? [2 * x - p[0], 2 * y - p[1]] : [x + (p[1] - y), y - (p[0] - x)]);
    const ins = G.ins.map(tr).sort((a, b) => (rot === 0 || rot === 180 ? a[1] - b[1] : a[0] - b[0]));
    return { svg: rot ? '<g transform="rotate(' + rot + ' ' + r1(x) + ' ' + r1(y) + ')">' + G.svg + '</g>' : G.svg, ins, out: tr(G.out), len: G.out[0] - x };
  };

  /**
   * One line of text with subscripts and exponents: "_x" or "_{xx}" lowers, "^x" or "^{xx}" raises
   * (1.01_2 × 2^{−3}). o as for S.text.
   */
  F.rich = function (x, y, t, o = {}) {
    const size = o.size || 13;
    const str = String(t);
    const re = /([_^])\{([^}]*)\}|([_^])([A-Za-z0-9])/g;
    let body = '', last = 0, m;
    while ((m = re.exec(str))) {
      const d = r1(size * ((m[1] || m[3]) === '_' ? 0.24 : -0.36));
      body += S.esc(str.slice(last, m.index)) + '<tspan dy="' + d + '" style="font-size:' + r1(size * 0.8) + 'px">' + S.esc(m[2] != null ? m[2] : m[4]) + '</tspan><tspan dy="' + -d + '">&#8203;</tspan>';
      last = m.index + m[0].length;
    }
    body += S.esc(str.slice(last));
    return '<text x="' + r1(x) + '" y="' + r1(y) + '"' + (o.anchor && o.anchor !== 'start' ? ' text-anchor="' + o.anchor + '"' : '') +
      ' style="font:' + (o.weight || 600) + ' ' + size + 'px ' + (o.mono ? 'var(--font-mono)' : 'var(--font-body)') + ';fill:' + (o.color || S.INK) + '">' + body + '</text>';
  };
  /** base with a raised exponent: F.pow(x, y, '2', '−3', {after: ' = 0.125'}). o as for S.text. */
  F.pow = (x, y, base, exp, o = {}) => F.rich(x, y, base + '^{' + exp + '}' + (o.after || ''), o);

  /** A block of a block diagram: outline in o.color, the lines of text centered. o: {color, size, weight, tcolor, sub (size of the lines after the first), fill} */
  F.block = function (x, y, w, h, lines, o = {}) {
    const L = [].concat(lines);
    const size = o.size || 13.5;
    const sub = o.sub || 12;
    const lh = size + 5;
    let s = S.rect(x, y, w, h, { color: o.color || F.COL.dig, width: o.width || 2, fill: o.fill, rx: 7 });
    const y0 = y + h / 2 - ((L.length - 1) * lh) / 2 + size * 0.35;
    L.forEach((t, i) => {
      s += S.text(x + w / 2, y0 + i * lh, t, { size: i ? sub : size, weight: i ? 500 : 700, anchor: 'middle', color: i ? o.scolor || S.MUTED : o.tcolor || o.color || F.COL.dig });
    });
    return s;
  };

  /**
   * Multiplexer: a trapezoid whose long side takes the data inputs and whose short side is the output.
   * dir: 'd' (inputs on top, (x, y) = top-left corner of the long side) or 'l' (inputs on the right, (x, y) = top of the
   * short left side's bounding box). w, h: bounding box. Returns the outline only.
   */
  F.mux = function (x, y, w, h, dir, o = {}) {
    const k = o.slant == null ? 12 : o.slant;
    const d = dir === 'l'
      ? 'M' + r1(x + w) + ',' + r1(y) + ' V' + r1(y + h) + ' L' + r1(x) + ',' + r1(y + h - k) + ' V' + r1(y + k) + ' Z'
      : 'M' + r1(x) + ',' + r1(y) + ' H' + r1(x + w) + ' L' + r1(x + w - k) + ',' + r1(y + h) + ' H' + r1(x + k) + ' Z';
    return S.path(d, { fill: S.PANEL, color: o.color || S.INK, width: 2 });
  };

  /** One cell with centered text (S.text syntax, so a_3b_0 gets subscripts). o: {fill, stroke, color, size, weight, mono, dash, fillOpacity} */
  F.cell = function (x, y, w, h, t, o = {}) {
    const size = o.size || 13;
    return S.rect(x, y, w, h, { fill: o.fill || S.PANEL, color: o.stroke || 'var(--c-line)', width: o.sw || 1.4, rx: 5, dash: o.dash, fillOpacity: o.fillOpacity }) +
      (t === '' || t == null ? '' : S.text(x + w / 2, y + h / 2 + size * 0.36, t, { size, weight: o.weight || 600, anchor: 'middle', color: o.color, mono: o.mono, raw: o.raw }));
  };

  /** A vertical wire from y1 down to y2 that hops over a horizontal wire at yc (a half circle to the right). */
  F.hopV = function (x, y1, y2, yc, o = {}) {
    const r = 5;
    return S.path('M' + r1(x) + ',' + r1(y1) + ' V' + r1(yc - r) + ' A' + r + ',' + r + ' 0 0 1 ' + r1(x) + ',' + r1(yc + r) + ' V' + r1(y2), { color: o.color || S.WIRE, width: o.width || 2 });
  };

  /**
   * Axes of a plot. o: {x, y, w, h (the plot area), xmin, xmax, ymin, ymax, xticks, yticks ([v] or [[v, 'label']]),
   *   xlabel, ylabel, grid (true), zeroX / zeroY (draw the axis through 0 instead of at the edge)}
   * Returns {svg, X(v), Y(v), line(points, {color, width, dash}), dot(vx, vy, {color, r, open})}.
   */
  F.plot = function (o) {
    const X = (v) => o.x + ((v - o.xmin) / (o.xmax - o.xmin)) * o.w;
    const Y = (v) => o.y + o.h - ((v - o.ymin) / (o.ymax - o.ymin)) * o.h;
    const tk = (t) => (Array.isArray(t) ? t : [t, A.minus(String(t))]);
    let s = '';
    const ax = o.zeroY ? Y(0) : o.y + o.h; // height of the x axis
    const ay = o.zeroX ? X(0) : o.x; // x of the y axis
    (o.xticks || []).map(tk).forEach(([v, lab]) => {
      if (o.grid !== false && Math.abs(X(v) - ay) > 0.5) s += S.line(X(v), o.y, X(v), o.y + o.h, { color: 'var(--c-grid)', width: 1 });
      s += S.line(X(v), ax, X(v), ax + 5, { color: S.MUTED, width: 1.4 });
      s += S.text(X(v), o.y + o.h + 19, lab, { size: 12.5, weight: 600, anchor: 'middle', color: S.MUTED, raw: true });
    });
    (o.yticks || []).map(tk).forEach(([v, lab]) => {
      if (o.grid !== false && Math.abs(Y(v) - ax) > 0.5) s += S.line(o.x, Y(v), o.x + o.w, Y(v), { color: 'var(--c-grid)', width: 1 });
      s += S.line(ay - 5, Y(v), ay, Y(v), { color: S.MUTED, width: 1.4 });
      s += S.text(o.x - 9, Y(v) + 4.4, lab, { size: 12.5, weight: 600, anchor: 'end', color: S.MUTED, raw: true });
    });
    s += S.line(o.x, ax, o.x + o.w, ax, { color: S.INK, width: 1.6 }) + S.line(ay, o.y, ay, o.y + o.h, { color: S.INK, width: 1.6 });
    if (o.xlabel) s += S.text(o.x + o.w / 2, o.y + o.h + 40, o.xlabel, { size: 13, weight: 600, anchor: 'middle' });
    if (o.ylabel) s += '<g transform="rotate(-90 ' + r1(o.x - (o.ylabelDx || 44)) + ' ' + r1(o.y + o.h / 2) + ')">' + S.text(o.x - (o.ylabelDx || 44), o.y + o.h / 2 + 4, o.ylabel, { size: 13, weight: 600, anchor: 'middle' }) + '</g>';
    const line = (pts, st = {}) => S.path('M' + pts.map((p) => r1(X(p[0])) + ',' + r1(Y(p[1]))).join(' L'), { color: st.color || F.COL.dig, width: st.width || 2.4, dash: st.dash });
    const dot = (vx, vy, st = {}) => S.circle(X(vx), Y(vy), st.r || 4, { fill: st.open ? 'var(--c-bg)' : st.color || F.COL.dig, color: st.color || F.COL.dig, width: 2 });
    return { svg: s, X, Y, line, dot };
  };

  /**
   * A number line from v0 (at x0) to v1 (at x1) at height y.
   * o: {x0, x1, y, v0, v1, ticks: [{v, label, len (7), color, size, weight, width, dy (label offset)}], arrows (heads at both ends),
   *     ext (how far the line runs past v0 and v1, 0), color}
   * Returns {svg, X(v)}.
   */
  F.numline = function (o) {
    const X = (v) => o.x0 + ((v - o.v0) / (o.v1 - o.v0)) * (o.x1 - o.x0);
    const ext = o.ext || 0;
    let s = o.arrows
      ? S.arrow(o.x0 - ext, o.y, o.x1 + ext, o.y, { both: true, color: o.color || S.INK, width: 1.8 })
      : S.line(o.x0 - ext, o.y, o.x1 + ext, o.y, { color: o.color || S.INK, width: 1.8 });
    (o.ticks || []).forEach((t) => {
      const len = t.len == null ? 7 : t.len;
      s += S.line(X(t.v), o.y - len, X(t.v), o.y + len, { color: t.color || S.INK, width: t.width || 1.6, cap: 'butt' });
      if (t.label != null) s += S.text(X(t.v), o.y + len + (t.dy == null ? 16 : t.dy), t.label, { size: t.size || 12.5, weight: t.weight || 600, anchor: 'middle', mono: !!t.mono, color: t.lcolor || t.color || S.INK, raw: true });
    });
    return { svg: s, X };
  };
})();
