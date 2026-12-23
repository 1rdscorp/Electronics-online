/* Digital → state minimization, asynchronous circuits and multilevel synthesis (Stage 4).
 * Shared helpers for the sims, lessons, labs and exercises in this folder (namespace EL.optKit).
 *   - panel styles for the HTML cards beside the canvases
 *   - finite-state machines: example tables, the partitioning method, the implication chart,
 *     merging equivalent states, random reducible machines for practice problems
 *   - state assignment: next-state equations and logic cost for any choice of codes
 *   - the asynchronous "quiz buzzer" used to show races (excitation tables for two assignments)
 *   - gate netlists: fan-in limits, cost metrics (gates, literals, gate inputs, levels, delay),
 *     automatic layout, and an SVG renderer for lesson figures
 *   - SVG state diagrams for lesson figures (O.fsmSvg, older) and the lesson-figure builders O.fig
 * Pure functions (no DOM) wherever possible, so they can be checked outside the browser.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const O = (EL.optKit = EL.optKit || {});

  /* ================================================================ style */
  const CSS = `
.op-row{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:flex-start}
.op-cv{flex:1 1 380px;min-width:0}
.op-side{flex:1 1 250px;max-width:380px;min-width:0;display:flex;flex-direction:column;gap:10px;font-size:.9rem}
.op-card{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.op-card h4{margin:0 0 6px;font:600 .78rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.op-eq{font-size:1rem;line-height:1.65;overflow-x:auto}
.op-eq .fx{white-space:nowrap}
.op-small{font-size:.82rem;color:var(--muted);margin:4px 0 0}
.op-tab{border-collapse:collapse;width:100%;font:500 .86rem var(--font-body)}
.op-tab th{font:600 .74rem var(--font-body);color:var(--muted);text-align:center;padding:3px 4px;border-bottom:1px solid var(--line)}
.op-tab th:first-child,.op-tab td:first-child{text-align:left}
.op-tab td{text-align:center;padding:3px 4px;font-family:var(--font-mono);color:var(--ink-2)}
.op-tab tr.on td{background:var(--cat-soft);color:var(--ink);font-weight:700}
.op-tab td.best{color:var(--good);font-weight:700}
.op-tab.op-tab-c{font-size:.8rem}
.op-tab.op-tab-c th{font-size:.68rem;padding:3px 2px}
.op-tab.op-tab-c td{padding:3px 2px}
.op-codes{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px}
.op-codes label{display:flex;align-items:center;gap:6px;font:600 .85rem var(--font-body);color:var(--ink)}
.op-codes select{font:500 .9rem var(--font-mono);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;min-height:34px;padding:0 4px}
.op-codes select.dup{border-color:var(--bad);color:var(--bad)}
.op-msg{font-weight:600;font-size:.88rem;padding:6px 10px;border-radius:8px;border:1px solid var(--line)}
.op-msg.ok{color:var(--good);border-color:var(--good)}
.op-msg.no{color:var(--bad);border-color:var(--bad)}
.op-btns{display:flex;flex-wrap:wrap;gap:6px}
`;
  O.css = function () {
    if (EL.dlogic && EL.dlogic.css) EL.dlogic.css();
    if (typeof document === 'undefined' || document.getElementById('op-style')) return;
    const s = document.createElement('style');
    s.id = 'op-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  };

  /* ================================================================ colors */
  /** Distinct block colors (theme-aware) for partitions and implication classes. */
  O.blockColors = (t) =>
    t.dark
      ? [t.accent, '#f59e0b', '#34d399', '#f472b6', '#a78bfa', '#22d3ee', '#a3e635', '#fb7185']
      : [t.accent, '#b45309', '#047857', '#be185d', '#6d28d9', '#0e7490', '#4d7c0f', '#b91c1c'];
  O.rgba = (c, a) => (EL.blocksKit ? EL.blocksKit.rgba(c, a) : c);

  /* ================================================================ finite-state machines */
  /**
   * A machine: { id, name, states:['A',...], cols:['0','1'] (input values), next:{A:['B','C']},
   *   out:{A:'0'} (Moore) or out:{A:['0','1']} (Mealy, one output per input column), moore,
   *   pos:{A:[x,y]} (0..1 layout for diagrams), meaning:{A:'...'} }
   */
  O.MACHINES = {
    m7: {
      id: 'm7',
      name: 'Machine M (7 states)',
      moore: true,
      states: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
      cols: ['0', '1'],
      next: { A: ['D', 'F'], B: ['E', 'F'], C: ['B', 'D'], D: ['A', 'C'], E: ['G', 'A'], F: ['B', 'A'], G: ['E', 'A'] },
      out: { A: '0', B: '1', C: '0', D: '0', E: '1', F: '0', G: '1' },
      pos: { A: [0.3, 0.1], F: [0.72, 0.1], B: [0.95, 0.55], C: [0.56, 0.93], D: [0.06, 0.6], G: [0.36, 0.55], E: [0.68, 0.55] },
      hints: { 'E>A': { side: -1 } },
      minPos: { A: [0.2, 0.15], E: [0.8, 0.15], B: [0.8, 0.85], C: [0.2, 0.85] },
      minHints: {},
    },
    pairs: {
      id: 'pairs',
      name: 'Equal-pair detector (7 states)',
      moore: true,
      states: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
      cols: ['0', '1'],
      next: { A: ['B', 'C'], B: ['D', 'E'], C: ['F', 'G'], D: ['D', 'E'], E: ['F', 'G'], F: ['D', 'E'], G: ['F', 'G'] },
      out: { A: '0', B: '0', C: '0', D: '1', E: '0', F: '0', G: '1' },
      meaning: { A: 'start', B: 'saw 0', C: 'saw 1', D: 'saw 00', E: 'saw 01', F: 'saw 10', G: 'saw 11' },
      pos: { A: [0.02, 0.5], B: [0.24, 0.16], C: [0.24, 0.84], D: [0.5, 0.5], E: [0.72, 0.06], G: [0.97, 0.5], F: [0.72, 0.94] },
      hints: { 'C>G': { bend: -0.06 }, 'B>E': { bend: -0.12 }, 'C>F': { bend: 0.12 } },
      minPos: { A: [0.04, 0.5], B: [0.36, 0.12], C: [0.36, 0.88], D: [0.92, 0.12], G: [0.92, 0.88] },
      minHints: { 'D>C': { bend: 0.14 }, 'G>B': { bend: 0.14 } },
    },
    mealy: {
      id: 'mealy',
      name: 'Mealy equal-pair detector (5 states)',
      moore: false,
      states: ['A', 'B', 'C', 'D', 'E'],
      cols: ['0', '1'],
      next: { A: ['B', 'C'], B: ['D', 'C'], C: ['B', 'E'], D: ['D', 'C'], E: ['B', 'E'] },
      out: { A: ['0', '0'], B: ['1', '0'], C: ['0', '1'], D: ['1', '0'], E: ['0', '1'] },
      meaning: { A: 'start', B: 'last input 0', C: 'last input 1', D: 'last two inputs 00', E: 'last two inputs 11' },
      pos: { A: [0.05, 0.5], B: [0.42, 0.14], C: [0.42, 0.86], D: [0.92, 0.14], E: [0.92, 0.86] },
      hints: { 'D>C': { bend: -0.16 }, 'E>B': { bend: 0.16 } },
      minPos: { A: [0.08, 0.5], B: [0.62, 0.12], C: [0.62, 0.88] },
    },
  };

  const outKey = (M, s) => (Array.isArray(M.out[s]) ? M.out[s].join(',') : String(M.out[s]));
  O.outKey = outKey;
  O.outText = (M, s) => (Array.isArray(M.out[s]) ? M.out[s].join(' ') : String(M.out[s]));

  /**
   * The partitioning method. Returns a list of steps:
   *   [{ blocks:[[states]], ids:[block ids], sig:{s:[block index of each successor]} (signatures
   *      under THIS partition, used to form the next one), split:[{from, into:[[...],[...]]}] }]
   * steps[0] = P1 (one block), steps[1] = P2 (by output), …, last = a repeat of the one before.
   * Block ids stay with the part of a block that keeps its first state, so colors stay stable.
   */
  O.partition = function (M) {
    const S = M.states;
    const steps = [{ blocks: [S.slice()], ids: [0], split: [] }];
    // P2: group by output
    const keys = [];
    const p2 = [];
    S.forEach((s) => {
      const k = outKey(M, s);
      let i = keys.indexOf(k);
      if (i < 0) {
        keys.push(k);
        p2.push([]);
        i = keys.length - 1;
      }
      p2[i].push(s);
    });
    steps.push({ blocks: p2, ids: p2.map((_, i) => i), split: p2.length > 1 ? [{ from: S.slice(), into: p2.map((b) => b.slice()), why: 'output' }] : [] });
    let nextId = p2.length;
    for (let guard = 0; guard < 30; guard++) {
      const cur = steps[steps.length - 1];
      const idx = {};
      cur.blocks.forEach((b, i) => b.forEach((s) => (idx[s] = i)));
      const sig = {};
      S.forEach((s) => (sig[s] = M.next[s].map((n) => idx[n])));
      cur.sig = sig;
      const nb = [];
      const nid = [];
      const split = [];
      cur.blocks.forEach((b, bi) => {
        const gk = [];
        const groups = [];
        b.forEach((s) => {
          const k = sig[s].join(',');
          let i = gk.indexOf(k);
          if (i < 0) {
            gk.push(k);
            groups.push([]);
            i = gk.length - 1;
          }
          groups[i].push(s);
        });
        groups.forEach((g, gi) => {
          nb.push(g);
          nid.push(gi === 0 ? cur.ids[bi] : nextId++);
        });
        if (groups.length > 1) split.push({ from: b.slice(), into: groups.map((g) => g.slice()), why: 'successors' });
      });
      steps.push({ blocks: nb, ids: nid, split });
      if (!split.length) break;
    }
    return steps;
  };

  /** Text of a partition: (AD)(CF)(B). */
  O.partText = (blocks) => blocks.map((b) => '(' + b.join('') + ')').join('');

  const pairKey = (a, b) => (a < b ? a + b : b + a);
  O.pairKey = pairKey;

  /**
   * The implication chart. Returns
   *  { pairs:[['B','A'],...] (row state, column state), cell:{key:{out (true if outputs differ),
   *    implied:[keys], direct (no conditions)}}, passes:[[keys crossed in pass k]] (pass 0 = outputs),
   *    crossed:Set (all), equivalent:[keys], classes:[[states]] }
   * Each pass uses the crosses of the previous passes only, so the result is the same whatever
   * order the cells are visited in.
   */
  O.implication = function (M) {
    const S = M.states;
    const pairs = [];
    const cell = {};
    for (let i = 1; i < S.length; i++) {
      for (let j = 0; j < i; j++) {
        const a = S[i];
        const b = S[j];
        const k = pairKey(a, b);
        pairs.push([a, b]);
        const out = outKey(M, a) !== outKey(M, b);
        const implied = [];
        if (!out) {
          M.cols.forEach((_, c) => {
            const x = M.next[a][c];
            const y = M.next[b][c];
            if (x === y) return;
            const kk = pairKey(x, y);
            if (kk === k || implied.includes(kk)) return;
            implied.push(kk);
          });
        }
        cell[k] = { a, b, out, implied, direct: !out && implied.length === 0 };
      }
    }
    const crossed = new Set();
    const passes = [];
    const p0 = pairs.map(([a, b]) => pairKey(a, b)).filter((k) => cell[k].out);
    p0.forEach((k) => crossed.add(k));
    passes.push(p0);
    for (let guard = 0; guard < 40; guard++) {
      const now = pairs.map(([a, b]) => pairKey(a, b)).filter((k) => !crossed.has(k) && cell[k].implied.some((q) => crossed.has(q)));
      if (!now.length) break;
      now.forEach((k) => crossed.add(k));
      passes.push(now);
    }
    const equivalent = pairs.map(([a, b]) => pairKey(a, b)).filter((k) => !crossed.has(k));
    // classes (equivalence is transitive, so connected groups are cliques)
    const parent = {};
    S.forEach((s) => (parent[s] = s));
    const find = (s) => (parent[s] === s ? s : (parent[s] = find(parent[s])));
    equivalent.forEach((k) => {
      const a = find(k[0]);
      const b = find(k[1]);
      if (a !== b) parent[b < a ? a : b] = b < a ? b : a;
    });
    const groups = {};
    S.forEach((s) => (groups[find(s)] = (groups[find(s)] || []).concat(s)));
    const classes = S.filter((s) => find(s) === s).map((r) => groups[r]);
    return { pairs, cell, passes, crossed, equivalent, classes };
  };

  /** Merge equivalent states: each block is named after its first state. */
  O.merge = function (M, blocks) {
    const rep = {};
    blocks.forEach((b) => b.forEach((s) => (rep[s] = b[0])));
    const states = blocks.map((b) => b[0]);
    const next = {};
    const out = {};
    const pos = {};
    states.forEach((s) => {
      next[s] = M.next[s].map((n) => rep[n]);
      out[s] = M.out[s];
      if (M.pos) pos[s] = M.pos[s];
    });
    return { id: M.id + '-min', name: 'Minimized ' + M.name, moore: M.moore, states, cols: M.cols.slice(), next, out, pos, rep, blocks };
  };

  /** Markdown state table (for practice problems and lesson tables). */
  O.tableMd = function (M, o = {}) {
    const inName = o.input || 'w';
    let s = '| Present state | ' + M.cols.map((c) => 'Next, $' + inName + ' = ' + c + '$').join(' | ') + ' | ' + (M.moore ? 'Output $z$' : M.cols.map((c) => '$z$, $' + inName + ' = ' + c + '$').join(' | ')) + ' |\n';
    s += '|' + Array(1 + M.cols.length + (M.moore ? 1 : M.cols.length)).fill('---').join('|') + '|\n';
    M.states.forEach((q) => {
      s += '| ' + q + ' | ' + M.next[q].join(' | ') + ' | ' + (M.moore ? M.out[q] : M.out[q].join(' | ')) + ' |\n';
    });
    return s;
  };

  /**
   * A random Moore machine with one input that can be reduced: a minimal machine of m states is
   * built first, then some states are duplicated and some transitions redirected to the copies.
   * Returns { M (shuffled names A, B, …), minimal: m, blocks }.
   */
  O.randomReducible = function (rng, o = {}) {
    const n = o.n || rng.int(5, 7);
    for (let attempt = 0; attempt < 400; attempt++) {
      const m = o.m || rng.int(Math.max(2, n - 3), n - 1);
      // minimal core: states 0..m-1
      const nx = [];
      const out = [];
      for (let i = 0; i < m; i++) {
        nx.push([rng.int(0, m - 1), rng.int(0, m - 1)]);
        out.push(rng.int(0, 1));
      }
      if (out.every((v) => v === out[0])) continue;
      const core = { states: [], cols: ['0', '1'], next: {}, out: {}, moore: true };
      for (let i = 0; i < m; i++) {
        core.states.push('q' + i);
        core.next['q' + i] = nx[i].map((k) => 'q' + k);
        core.out['q' + i] = String(out[i]);
      }
      if (!reachableAll(core, 'q0')) continue;
      const cst = O.partition(core);
      if (cst[cst.length - 1].blocks.length !== m) continue; // core must be minimal
      // duplicate states until there are n
      const M = JSON.parse(JSON.stringify(core));
      const origin = {};
      M.states.forEach((s) => (origin[s] = s));
      let k = m;
      let tries = 0;
      while (M.states.length < n && tries++ < 50) {
        const src = M.states[rng.int(0, M.states.length - 1)];
        const copy = 'q' + k++;
        M.states.push(copy);
        M.next[copy] = M.next[src].slice();
        M.out[copy] = M.out[src];
        origin[copy] = origin[src];
        // redirect one incoming transition of src (from a state other than the copy) to the copy
        const inc = [];
        M.states.forEach((s) => M.next[s].forEach((t, c) => t === src && s !== copy && inc.push([s, c])));
        if (inc.length < 2) {
          M.states.pop();
          delete M.next[copy];
          k--;
          continue;
        }
        const [s, c] = inc[rng.int(0, inc.length - 1)];
        M.next[s][c] = copy;
      }
      if (M.states.length !== n || !reachableAll(M, 'q0')) continue;
      // shuffle names: q0 stays first (A)
      const rest = rng.shuffle(M.states.slice(1));
      const order = ['q0'].concat(rest);
      const name = {};
      order.forEach((q, i) => (name[q] = 'ABCDEFGH'[i]));
      const R = { states: order.map((q) => name[q]), cols: ['0', '1'], next: {}, out: {}, moore: true };
      order.forEach((q) => {
        R.next[name[q]] = M.next[q].map((t) => name[t]);
        R.out[name[q]] = M.out[q];
      });
      // the rows must not be all different only by name: require at least one equivalent pair
      // whose rows differ (so the problem is not solved by spotting identical rows) when possible
      const steps = O.partition(R);
      const blocks = steps[steps.length - 1].blocks;
      if (blocks.length !== m) continue;
      return { M: R, minimal: m, blocks, steps };
    }
    return null;
  };
  function reachableAll(M, s0) {
    const seen = new Set([s0]);
    const st = [s0];
    while (st.length) {
      const s = st.pop();
      M.next[s].forEach((n) => {
        if (!seen.has(n)) {
          seen.add(n);
          st.push(n);
        }
      });
    }
    return seen.size === M.states.length;
  }
  O.reachableAll = reachableAll;

  /* ================================================================ state assignment */
  /**
   * The machine used for state assignment: the minimized equal-pair detector.
   * z = 1 when the last two inputs were equal.
   */
  O.ASSIGN = {
    states: ['A', 'B', 'C', 'D', 'E'],
    next: { A: ['B', 'C'], B: ['D', 'C'], C: ['B', 'E'], D: ['D', 'C'], E: ['B', 'E'] },
    out: { A: 0, B: 0, C: 0, D: 1, E: 1 },
    meaning: { A: 'start', B: 'last input 0', C: 'last input 1', D: 'two 0s in a row', E: 'two 1s in a row' },
    pos: { A: [0.08, 0.5], B: [0.42, 0.16], C: [0.42, 0.84], D: [0.88, 0.16], E: [0.88, 0.84] },
  };
  O.ENCODINGS = {
    binary: { A: 0, B: 1, C: 2, D: 3, E: 4 },
    gray: { A: 0, B: 1, C: 3, D: 2, E: 6 },
  };

  /**
   * Next-state and output logic for a 3-bit code assignment (code: state → 0..7).
   * Uses EL.dlogic.minimize (4 variables y2 y1 y0 w), with unused codes as don't-cares.
   * Returns { eqs:[{name, res, nv, names}], ff, ands, ors, gates, literals, levels, maxIn, valid }.
   */
  O.assignCost = function (code, MA) {
    const DL = EL.dlogic;
    MA = MA || O.ASSIGN;
    const st = MA.states;
    const codes = st.map((s) => code[s]);
    if (new Set(codes).size !== codes.length || codes.some((c) => c == null || c < 0 || c > 7)) return { valid: false };
    const at = {};
    st.forEach((s) => (at[code[s]] = s));
    const eqs = [];
    const yn = ['y_{2}', 'y_{1}', 'y_{0}', 'w'];
    for (let bit = 2; bit >= 0; bit--) {
      const ones = [];
      const dcs = [];
      for (let y = 0; y < 8; y++) {
        for (let w = 0; w < 2; w++) {
          const m = (y << 1) | w;
          const s = at[y];
          if (!s) {
            dcs.push(m);
            continue;
          }
          if ((code[MA.next[s][w]] >> bit) & 1) ones.push(m);
        }
      }
      eqs.push({ name: 'Y_{' + bit + '}', res: DL.minimize(4, ones, dcs), nv: 4, names: yn });
    }
    const zo = [];
    const zd = [];
    for (let y = 0; y < 8; y++) {
      const s = at[y];
      if (!s) zd.push(y);
      else if (MA.out[s]) zo.push(y);
    }
    eqs.push({ name: 'z', res: DL.minimize(3, zo, zd), nv: 3, names: yn.slice(0, 3) });
    return O.eqCost(eqs, 3);
  };

  /** One-hot equations (by inspection; the codes that are not one-hot never occur). */
  O.oneHot = function (MA) {
    MA = MA || O.ASSIGN;
    const st = MA.states;
    const eqs = [];
    st.forEach((s) => {
      const terms = [];
      st.forEach((p) => MA.next[p].forEach((n, w) => n === s && terms.push({ y: p, w })));
      // y_p w + y_p w' → y_p
      const merged = [];
      terms.forEach((tm) => {
        const both = terms.filter((u) => u.y === tm.y);
        if (both.length === 2) {
          if (!merged.some((u) => u.y === tm.y)) merged.push({ y: tm.y, w: null });
        } else merged.push(tm);
      });
      eqs.push({ name: 'Y_{' + s + '}', terms: merged.map((tm) => ({ lits: ['y_{' + s2(tm.y) + '}'].concat(tm.w == null ? [] : [tm.w ? 'w' : '\\overline{w}']) })) });
    });
    const zt = st.filter((s) => MA.out[s]).map((s) => ({ lits: ['y_{' + s2(s) + '}'] }));
    eqs.push({ name: 'z', terms: zt });
    function s2(s) {
      return s;
    }
    return O.termsCost(eqs, st.length);
  };

  /** Cost of minimized equations (results of DL.minimize). */
  O.eqCost = function (eqs, ff) {
    const DL = EL.dlogic;
    const list = eqs.map((e) => {
      const terms = e.res.constant === 0 || !e.res.terms.length ? [] : e.res.terms.map((p) => ({ lits: termLits(p, e.nv, e.names), key: p.v + ':' + p.m + ':' + e.nv }));
      const constant = e.res.constant === 1 ? 1 : !terms.length ? 0 : null;
      return { name: e.name, terms, constant, tex: e.res.constant === 1 ? '1' : !terms.length ? '0' : DL.exprTex(e.res, e.nv, 'sop', e.names) };
    });
    return finishCost(list, ff);
  };
  function termLits(p, nv, names) {
    const out = [];
    for (let i = 0; i < nv; i++) {
      const bit = 1 << (nv - 1 - i);
      if (p.m & bit) continue;
      out.push(p.v & bit ? names[i] : '\\overline{' + names[i] + '}');
    }
    return out;
  }
  /** Cost of equations given as product-term lists [{name, terms:[{lits:[tex…]}]}]. */
  O.termsCost = function (eqs, ff) {
    const list = eqs.map((e) => ({
      name: e.name,
      terms: e.terms.map((tm) => ({ lits: tm.lits, key: tm.lits.slice().sort().join('·') })),
      constant: e.terms.length ? null : 0,
      tex: e.terms.length ? e.terms.map((tm) => tm.lits.join('')).join(' + ') : '0',
    }));
    return finishCost(list, ff);
  };
  function finishCost(list, ff) {
    const ands = new Set();
    let ors = 0;
    let literals = 0;
    let levels = 0;
    let maxIn = 0;
    list.forEach((e) => {
      const vars = new Set();
      e.terms.forEach((tm) => {
        literals += tm.lits.length;
        if (tm.lits.length >= 2) ands.add(tm.key);
        tm.lits.forEach((l) => vars.add(l.replace(/\\overline\{(.*)\}/, '$1')));
      });
      if (e.terms.length >= 2) ors++;
      const lv = e.terms.length >= 2 ? (e.terms.some((tm) => tm.lits.length >= 2) ? 2 : 1) : e.terms.length === 1 && e.terms[0].lits.length >= 2 ? 1 : 0;
      levels = Math.max(levels, lv);
      maxIn = Math.max(maxIn, vars.size);
      e.vars = vars.size;
    });
    return { valid: true, eqs: list, ff, ands: ands.size, ors, gates: ands.size + ors, literals, levels, maxIn };
  }

  /** Search every assignment of distinct 3-bit codes; returns the cheapest (literals, then gates). */
  O.bestAssignment = function (MA) {
    MA = MA || O.ASSIGN;
    const st = MA.states;
    let best = null;
    let count = 0;
    const code = {};
    const used = new Set();
    (function rec(k) {
      if (k === st.length) {
        count++;
        const c = O.assignCost(code, MA);
        if (!best || c.literals < best.cost.literals || (c.literals === best.cost.literals && c.gates < best.cost.gates)) best = { code: Object.assign({}, code), cost: c };
        return;
      }
      for (let v = 0; v < 8; v++) {
        if (used.has(v)) continue;
        used.add(v);
        code[st[k]] = v;
        rec(k + 1);
        used.delete(v);
      }
    })(0);
    best.count = count;
    return best;
  };

  /* ================================================================ asynchronous buzzer */
  /**
   * Quiz buzzer: two push buttons a, b. Whoever presses first lights a lamp (A or B);
   * the lamp stays until both buttons are released (state R = rest).
   * Two state assignments (y1 y2): 'good' A = 01, B = 10 (race-free) and 'bad' A = 11, B = 10
   * (pressing a from rest needs both variables to change: a critical race).
   * Y(y1, y2, a, b) are the minimized next-state equations; the sim evaluates them directly.
   */
  O.BUZZER = {
    good: {
      code: { R: 0, A: 1, B: 2 }, // y1y2 as a 2-bit number (y1 is the MSB)
      Y: (y1, y2, a, b) => [((!y2 && b) || (y1 && a)) ? 1 : 0, ((!y1 && a) || (y2 && b)) ? 1 : 0],
      tex: ['Y_{1} = \\overline{y_{2}}\\,b + y_{1}\\,a', 'Y_{2} = \\overline{y_{1}}\\,a + y_{2}\\,b'],
      lamps: (y1, y2) => ({ za: !y1 && y2 ? 1 : 0, zb: y1 && !y2 ? 1 : 0 }),
      lampTex: ['z_{a} = y_{2}', 'z_{b} = y_{1}'],
    },
    bad: {
      code: { R: 0, A: 3, B: 2 },
      Y: (y1, y2, a, b) => [a || b ? 1 : 0, ((!y1 && a) || (y2 && a) || (y2 && b)) ? 1 : 0],
      tex: ['Y_{1} = a + b', 'Y_{2} = \\overline{y_{1}}\\,a + y_{2}\\,a + y_{2}\\,b'],
      lamps: (y1, y2) => ({ za: y1 && y2 ? 1 : 0, zb: y1 && !y2 ? 1 : 0 }),
      lampTex: ['z_{a} = y_{1}y_{2}', 'z_{b} = y_{1}\\overline{y_{2}}'],
    },
    /** The flow table: next state for each state and input ab (null = cannot happen). */
    flow: {
      R: { '00': 'R', '01': 'B', 11: null, 10: 'A' },
      A: { '00': 'R', '01': 'A', 11: 'A', 10: 'A' },
      B: { '00': 'R', '01': 'B', 11: 'B', 10: 'B' },
    },
  };
  /** Name of the state for a code under an assignment (or the code itself for a spare code). */
  O.buzzerName = function (which, y1, y2) {
    const c = O.BUZZER[which].code;
    const v = y1 * 2 + y2;
    const n = Object.keys(c).find((k) => c[k] === v);
    return n || String(y1) + String(y2);
  };

  /**
   * Event-driven model of the buzzer: each state variable follows its excitation Y after its
   * own feedback delay (inertial: a pending change is canceled if Y returns first).
   * run(which, d1, d2, from {y1,y2,a,b}, newInputs {a,b}) → {final:{y1,y2}, path:[[t,y1,y2]], race}
   */
  O.buzzerRun = function (which, d1, d2, from, inp) {
    const B = O.BUZZER[which];
    let y = [from.y1, from.y2];
    const a = inp.a;
    const b = inp.b;
    const d = [d1, d2];
    const pend = [null, null];
    let t = 0;
    const path = [[0, y[0], y[1]]];
    let race = false;
    for (let guard = 0; guard < 50; guard++) {
      const Y = B.Y(y[0], y[1], a, b);
      if (Y[0] !== y[0] && Y[1] !== y[1]) race = true;
      for (let i = 0; i < 2; i++) {
        if (Y[i] !== y[i]) {
          if (!pend[i]) pend[i] = { at: t + d[i], v: Y[i] };
        } else pend[i] = null;
      }
      if (!pend[0] && !pend[1]) break;
      const tn = Math.min(pend[0] ? pend[0].at : Infinity, pend[1] ? pend[1].at : Infinity);
      t = tn;
      for (let i = 0; i < 2; i++) {
        if (pend[i] && Math.abs(pend[i].at - tn) < 1e-9) {
          y[i] = pend[i].v;
          pend[i] = null;
        }
      }
      path.push([t, y[0], y[1]]);
    }
    return { final: { y1: y[0], y2: y[1] }, path, race, t };
  };

  /* ================================================================ gate netlists */
  /**
   * A netlist: { out:'G3', gates:{ G1:{type:'AND', ins:['A','~B']}, … } }.
   * Inputs are plain names; '~A' is the complement of input A (both polarities are assumed
   * to be available, as in most cost comparisons). Gate types: AND OR NAND NOR NOT XOR XNOR.
   */
  const isGateRef = (net, x) => Object.prototype.hasOwnProperty.call(net.gates, x);
  O.isGate = isGateRef;

  O.gateFn = function (type, ins) {
    const n1 = ins.filter(Boolean).length;
    switch (type) {
      case 'AND': return n1 === ins.length ? 1 : 0;
      case 'NAND': return n1 === ins.length ? 0 : 1;
      case 'OR': return n1 ? 1 : 0;
      case 'NOR': return n1 ? 0 : 1;
      case 'NOT': return ins[0] ? 0 : 1;
      case 'BUF': return ins[0] ? 1 : 0;
      case 'XOR': return n1 % 2;
      case 'XNOR': return 1 - (n1 % 2);
      default: return 0;
    }
  };
  /** Evaluate a netlist for an input assignment {A:1, …}. */
  O.evalNet = function (net, v) {
    const memo = {};
    const val = (x) => {
      if (x[0] === '~') return v[x.slice(1)] ? 0 : 1;
      if (!isGateRef(net, x)) return v[x] ? 1 : 0;
      if (memo[x] != null) return memo[x];
      const G = net.gates[x];
      return (memo[x] = O.gateFn(G.type, G.ins.map(val)));
    };
    return val(net.out);
  };
  /** Primary input names used by a netlist (sorted). */
  O.netInputs = function (net) {
    const s = new Set();
    Object.values(net.gates).forEach((G) => G.ins.forEach((x) => !isGateRef(net, x) && s.add(x.replace('~', ''))));
    return Array.from(s).sort();
  };

  /**
   * Apply a fan-in limit k: every gate with more than k inputs becomes a tree of k-input gates
   * (balanced, or a chain when o.chain). An inverting gate keeps its inversion at the root only.
   */
  O.limitFanIn = function (net, k, o = {}) {
    if (!k || k < 2) return net;
    const gates = {};
    let n = 0;
    const fresh = (base) => {
      let id;
      do id = base + '.' + ++n;
      while (net.gates[id] || gates[id]);
      return id;
    };
    Object.keys(net.gates).forEach((id) => {
      const G = net.gates[id];
      const ins = G.ins.slice();
      if (ins.length <= k || G.type === 'NOT' || G.type === 'BUF') {
        gates[id] = { type: G.type, ins, tag: G.tag };
        return;
      }
      const base = G.type === 'NAND' ? 'AND' : G.type === 'NOR' ? 'OR' : G.type === 'XNOR' ? 'XOR' : G.type;
      let layer = ins;
      if (o.chain) {
        let acc = null;
        let i = 0;
        while (i < layer.length) {
          const take = acc ? layer.slice(i, i + k - 1) : layer.slice(i, i + k);
          i += take.length;
          const last = i >= layer.length;
          const gid = last ? id : fresh(id);
          gates[gid] = { type: last ? G.type : base, ins: (acc ? [acc] : []).concat(take), tag: G.tag };
          acc = gid;
        }
        return;
      }
      while (layer.length > k) {
        const next = [];
        // group into chunks of k (the last chunk may be smaller); a single leftover passes through
        for (let i = 0; i < layer.length; i += k) {
          const chunk = layer.slice(i, i + k);
          if (chunk.length === 1) next.push(chunk[0]);
          else {
            const gid = fresh(id);
            gates[gid] = { type: base, ins: chunk, tag: G.tag };
            next.push(gid);
          }
        }
        layer = next;
      }
      gates[id] = { type: G.type, ins: layer, tag: G.tag };
    });
    return { out: net.out, gates };
  };

  /** Delay of one gate in ns (simple model: wider gates are slower). */
  O.gateDelay = (type, n) => (type === 'NOT' ? 0.5 : type === 'XOR' || type === 'XNOR' ? 1.6 : 0.4 + 0.3 * n);

  /** Cost and speed metrics of a netlist. */
  O.netMetrics = function (net) {
    const ids = Object.keys(net.gates);
    let literals = 0;
    let pins = 0;
    let maxFan = 0;
    const counts = {};
    ids.forEach((id) => {
      const G = net.gates[id];
      pins += G.ins.length;
      maxFan = Math.max(maxFan, G.ins.length);
      G.ins.forEach((x) => !isGateRef(net, x) && literals++);
      counts[G.type] = (counts[G.type] || 0) + 1;
    });
    const lv = {};
    const dl = {};
    const level = (x) => {
      if (!isGateRef(net, x)) return 0;
      if (lv[x] != null) return lv[x];
      return (lv[x] = 1 + Math.max(...net.gates[x].ins.map(level)));
    };
    const delay = (x) => {
      if (!isGateRef(net, x)) return 0;
      if (dl[x] != null) return dl[x];
      const G = net.gates[x];
      return (dl[x] = O.gateDelay(G.type, G.ins.length) + Math.max(...G.ins.map(delay)));
    };
    return { gates: ids.length, literals, inputs: pins, maxFanIn: maxFan, levels: level(net.out), delay: Math.round(delay(net.out) * 100) / 100, counts };
  };

  /**
   * Layout of a netlist for drawing: gates in columns by level (output on the right), primary
   * inputs as labeled stubs at the gate pins. Returns
   *  { W, H, gates:[{id,type,x,y,w,h,n,ins:[[x,y]],out:[x,y],level}], wires:[{from,to,pin,pts}],
   *    stubs:[{x,y,label,neg,gate,pin}], out:[x,y] }
   */
  O.layoutNet = function (net, o = {}) {
    const colW = o.colW || 118;
    const stubW = o.stubW || 44;
    const gw = o.gateW || 46;
    const pinGap = o.pinGap || 14;
    const vGap = o.vGap || 16;
    const ids = Object.keys(net.gates);
    const lv = {};
    const level = (x) => {
      if (!isGateRef(net, x)) return 0;
      if (lv[x] != null) return lv[x];
      return (lv[x] = 1 + Math.max(...net.gates[x].ins.map(level)));
    };
    ids.forEach(level);
    const L = level(net.out);
    // gates that are not on a path to the output are ignored
    const used = new Set();
    (function mark(x) {
      if (!isGateRef(net, x) || used.has(x)) return;
      used.add(x);
      net.gates[x].ins.forEach(mark);
    })(net.out);
    const gh = (id) => {
      const n = net.gates[id].ins.length;
      return Math.max(30, n * pinGap + 8);
    };
    // y placement: post-order DFS from the output; gates whose inputs are all primary take the
    // next free slot, others sit at the mean of their gate inputs (then pushed apart per column)
    const y = {};
    let cursor = 0;
    const visit = (x) => {
      if (!isGateRef(net, x) || y[x] != null) return;
      const G = net.gates[x];
      G.ins.forEach(visit);
      const kids = G.ins.filter((c) => isGateRef(net, c));
      const h = gh(x);
      if (!kids.length) {
        y[x] = cursor + h / 2;
        cursor += h + vGap;
      } else {
        y[x] = kids.reduce((s, c) => s + y[c], 0) / kids.length;
        cursor = Math.max(cursor, y[x] + h / 2 + vGap);
      }
    };
    visit(net.out);
    // resolve overlaps inside each column (keep order by y)
    for (let l = 1; l <= L; l++) {
      const col = ids.filter((id) => used.has(id) && lv[id] === l).sort((a, b) => y[a] - y[b]);
      for (let i = 1; i < col.length; i++) {
        const prev = col[i - 1];
        const need = y[prev] + gh(prev) / 2 + vGap + gh(col[i]) / 2;
        if (y[col[i]] < need) y[col[i]] = need;
      }
    }
    let top = Infinity;
    let bot = -Infinity;
    ids.forEach((id) => {
      if (!used.has(id)) return;
      top = Math.min(top, y[id] - gh(id) / 2);
      bot = Math.max(bot, y[id] + gh(id) / 2);
    });
    const pad = o.pad == null ? 12 : o.pad;
    const gates = [];
    const pos = {};
    ids.forEach((id) => {
      if (!used.has(id)) return;
      const G = net.gates[id];
      const h = gh(id);
      const x = stubW + 10 + (lv[id] - 1) * colW;
      const yy = y[id] - top + pad;
      const n = G.ins.length;
      const P = EL.blocksKit ? EL.blocksKit.pins(G.type, x, yy - h / 2, gw, h, n) : pinsFallback(G.type, x, yy - h / 2, gw, h, n);
      const rec = { id, type: G.type, x, y: yy - h / 2, w: gw, h, n, ins: P.ins, out: P.out, level: lv[id], tag: G.tag };
      gates.push(rec);
      pos[id] = rec;
    });
    // wires between gates: orthogonal with a vertical run in the channel before the target
    const wires = [];
    const stubs = [];
    const chan = {};
    gates.forEach((rec) => {
      const ins = net.gates[rec.id].ins;
      // draw the input variables on the top pins and the wires from other gates below them, so
      // that no wire runs through a variable's label (or its bar); the wires turn down to their
      // pin left of the labels
      const slots = ins.map((x, i) => i).sort((a, b) => (isGateRef(net, ins[a]) ? 1 : 0) - (isGateRef(net, ins[b]) ? 1 : 0) || a - b);
      const hasStubs = ins.some((x) => !isGateRef(net, x));
      let nw = 0;
      ins.forEach((x, pin) => {
        const [px, py] = rec.ins[slots.indexOf(pin)];
        if (isGateRef(net, x)) {
          const src = pos[x];
          const key = rec.level;
          chan[key] = (chan[key] || 0) + 1;
          const k = chan[key];
          const xm = hasStubs ? rec.x - stubW - 6 - nw++ * 6 : rec.x - 12 - ((k - 1) % 4) * 7;
          const from = src.out;
          const pts = Math.abs(from[1] - py) < 0.5 ? [from, [px, py]] : [from, [Math.max(from[0] + 6, xm), from[1]], [Math.max(from[0] + 6, xm), py], [px, py]];
          wires.push({ from: x, to: rec.id, pin, pts });
        } else {
          const neg = x[0] === '~';
          stubs.push({ x: rec.x - stubW + 8, y: py, x2: px, label: neg ? x.slice(1) : x, neg, gate: rec.id, pin });
        }
      });
    });
    const outRec = pos[net.out];
    const W = stubW + 10 + (L - 1) * colW + gw + 46;
    const H = bot - top + 2 * pad;
    return { W, H, gates, wires, stubs, out: outRec.out, L };
  };
  function pinsFallback(type, x, y, w, h, n) {
    const ins = [];
    for (let i = 0; i < n; i++) ins.push([x, n === 1 ? y + h / 2 : y + (h * (i + 1)) / (n + 1)]);
    return { ins, out: [x + w, y + h / 2] };
  }

  /** SVG drawing of a netlist (theme-aware, for lesson figures). o: {label, outName, highlight:{gateId:true}} */
  O.netSvg = function (net, o = {}) {
    const S = EL.logic2Kit.svg;
    const Lo = O.layoutNet(net, o);
    const ox = 6;
    const oy = o.gateLabels ? 18 : 6; // room for the gate tags above the top gates
    const W = Math.ceil(Lo.W + ox * 2);
    const H = Math.ceil(Lo.H + oy + 6);
    let s = S.open(W, H, o.label || 'Logic circuit');
    const X = (x) => Math.round((x + ox) * 10) / 10;
    const Y = (y) => Math.round((y + oy) * 10) / 10;
    Lo.wires.forEach((w) => (s += S.poly(w.pts.map(([x, y]) => [X(x), Y(y)]), { color: 'var(--c-ink)', width: 1.5 })));
    Lo.stubs.forEach((st) => {
      s += S.line(X(st.x + 12), Y(st.y), X(st.x2), Y(st.y), { width: 1.5 });
      const lab = st.label.replace(/^([A-Za-z])(\d)$/, '$1<tspan dy="3" style="font-size:9px">$2</tspan>');
      s += st.neg ? S.textBar(X(st.x + 8), Y(st.y) + 4, lab.replace(/<[^>]+>/g, ''), { anchor: 'end', size: 12, weight: 700 }) : S.text(X(st.x + 8), Y(st.y) + 4, lab, { anchor: 'end', size: 12, weight: 700 });
    });
    Lo.gates.forEach((G) => {
      const hl = o.highlight && o.highlight[G.id];
      const t = G.type.toLowerCase();
      const gg = S.gate(t === 'buf' ? 'buf' : t, X(G.x), Y(G.y + G.h / 2), G.w - (/^(nand|nor|xnor|not)$/.test(t) ? 9 : 0), G.h, { n: G.n, color: hl ? 'var(--c-accent)' : 'var(--c-ink)' });
      s += gg.svg;
      if (o.gateLabels && G.tag) s += S.text(X(G.x + G.w * 0.4), Y(G.y) - 4, G.tag, { anchor: 'middle', size: 10.5, weight: 700, color: 'var(--c-muted)' });
    });
    const [qx, qy] = Lo.out;
    s += S.line(X(qx), Y(qy), X(qx + 22), Y(qy), { width: 1.5 });
    s += S.text(X(qx + 26), Y(qy) + 4, o.outName || 'F', { size: 12.5, weight: 700 });
    return s + S.close();
  };

  /** Truth tables of two netlists agree? (for self-checks) */
  O.sameFunction = function (a, b) {
    const names = Array.from(new Set(O.netInputs(a).concat(O.netInputs(b))));
    for (let m = 0; m < 1 << names.length; m++) {
      const v = {};
      names.forEach((n, i) => (v[n] = (m >> i) & 1));
      if (O.evalNet(a, v) !== O.evalNet(b, v)) return false;
    }
    return true;
  };

  /* ================================================================ SVG state diagrams */
  /**
   * fsm: { states:{A:{x,y,label,sub,fill,color,initial,double}}, edges:[{from,to,label,bend,loop,color,dash}] }
   * Returns an SVG string (theme-aware colors). Coordinates in px.
   */
  O.fsmSvg = function (W, H, fsm, o = {}) {
    const S = EL.logic2Kit.svg;
    const r = o.r || 20;
    let s = S.open(W, H, o.label || 'State diagram');
    const pts = fsm.states;
    const arrowHead = (x, y, ang, col) => {
      const hd = 8;
      const p1 = [x - hd * Math.cos(ang - 0.42), y - hd * Math.sin(ang - 0.42)];
      const p2 = [x - hd * Math.cos(ang + 0.42), y - hd * Math.sin(ang + 0.42)];
      return '<polygon points="' + [x, y].join(',') + ' ' + p1.map(fx).join(',') + ' ' + p2.map(fx).join(',') + '" style="fill:' + col + '"/>';
    };
    const fx = (v) => Math.round(v * 10) / 10;
    const labelAt = (x, y, txt, col) => {
      const w = String(txt).length * 7 + 6;
      return '<rect x="' + fx(x - w / 2) + '" y="' + fx(y - 8) + '" width="' + w + '" height="15" rx="4" style="fill:var(--c-bg);stroke:none"/>' + S.text(fx(x), fx(y + 4), txt, { anchor: 'middle', size: 11, mono: true, weight: 600, color: col || 'var(--c-ink)' });
    };
    (fsm.edges || []).forEach((e) => {
      const a = pts[e.from];
      const b = pts[e.to];
      const col = e.color || 'var(--c-muted)';
      const st = 'fill:none;stroke:' + col + ';stroke-width:1.6' + (e.dash ? ';stroke-dasharray:' + e.dash : '');
      if (e.from === e.to) {
        const ang = e.loop == null ? -Math.PI / 2 : e.loop;
        const s0 = ang - 0.42;
        const s1 = ang + 0.42;
        const p0 = [a.x + Math.cos(s0) * r, a.y + Math.sin(s0) * r];
        const p3 = [a.x + Math.cos(s1) * r, a.y + Math.sin(s1) * r];
        const k = r * 2.7;
        const c1 = [a.x + Math.cos(ang - 0.62) * k, a.y + Math.sin(ang - 0.62) * k];
        const c2 = [a.x + Math.cos(ang + 0.62) * k, a.y + Math.sin(ang + 0.62) * k];
        s += '<path d="M' + p0.map(fx).join(',') + ' C' + c1.map(fx).join(',') + ' ' + c2.map(fx).join(',') + ' ' + p3.map(fx).join(',') + '" style="' + st + '"/>';
        s += arrowHead(p3[0], p3[1], Math.atan2(p3[1] - c2[1], p3[0] - c2[0]), col);
        const apex = (2 * r * Math.cos(0.42) + 6 * k * Math.cos(0.62)) / 8 + 9;
        if (e.label != null) s += labelAt(a.x + Math.cos(ang) * apex, a.y + Math.sin(ang) * apex, e.label, e.labelColor);
        return;
      }
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const Ln = Math.hypot(dx, dy) || 1;
      const nx = -dy / Ln;
      const ny = dx / Ln;
      const bend = e.bend || 0;
      const cx = (a.x + b.x) / 2 + nx * bend * Ln;
      const cy = (a.y + b.y) / 2 + ny * bend * Ln;
      const aa = Math.atan2(cy - a.y, cx - a.x);
      const ab = Math.atan2(cy - b.y, cx - b.x);
      const p0 = [a.x + Math.cos(aa) * r, a.y + Math.sin(aa) * r];
      const p2 = [b.x + Math.cos(ab) * r, b.y + Math.sin(ab) * r];
      const dir = Math.atan2(p2[1] - cy, p2[0] - cx);
      const end = [p2[0] - Math.cos(dir) * 6, p2[1] - Math.sin(dir) * 6];
      s += bend ? '<path d="M' + p0.map(fx).join(',') + ' Q' + fx(cx) + ',' + fx(cy) + ' ' + end.map(fx).join(',') + '" style="' + st + '"/>' : '<path d="M' + p0.map(fx).join(',') + ' L' + end.map(fx).join(',') + '" style="' + st + '"/>';
      s += arrowHead(p2[0], p2[1], dir, col);
      if (e.label != null) {
        const mx = 0.25 * p0[0] + 0.5 * cx + 0.25 * p2[0];
        const my = 0.25 * p0[1] + 0.5 * cy + 0.25 * p2[1];
        const side = bend ? Math.sign(bend) : e.side || 1;
        const off = e.off || 11;
        s += labelAt(mx + nx * off * side, my + ny * off * side, e.label, e.labelColor);
      }
    });
    Object.keys(pts).forEach((k) => {
      const p = pts[k];
      const col = p.color || 'var(--c-ink)';
      s += S.circle(fx(p.x), fx(p.y), r, { fill: p.fill || 'var(--c-panel)', color: col, width: 1.8 });
      if (p.double) s += S.circle(fx(p.x), fx(p.y), r - 4, { fill: 'none', color: col, width: 1.4 });
      if (p.initial) {
        const ang = p.initial === true ? Math.PI : p.initial;
        const x1 = p.x + Math.cos(ang) * (r + 18);
        const y1 = p.y + Math.sin(ang) * (r + 18);
        const x2 = p.x + Math.cos(ang) * (r + 1);
        const y2 = p.y + Math.sin(ang) * (r + 1);
        s += S.line(fx(x1), fx(y1), fx(x2 - Math.cos(ang) * -5), fx(y2 - Math.sin(ang) * -5), { color: col, width: 1.6 });
        s += arrowHead(x2, y2, ang + Math.PI, col);
      }
      const lab = p.label != null ? p.label : k;
      s += S.text(fx(p.x), fx(p.y + (p.sub != null ? 0 : 4.5)), lab, { anchor: 'middle', size: 13, weight: 700, color: col });
      if (p.sub != null) s += S.text(fx(p.x), fx(p.y + 12), p.sub, { anchor: 'middle', size: 9.5, mono: true, color: 'var(--c-muted)' });
    });
    return s + S.close();
  };
})();

/* ================================================================ lesson figures (O.fig)
 * Builders for the lesson figures of this folder. They sit on EL.dlogic.svg (content/digital/logic/common.js) and
 * EL.logic2Kit.fig (content/digital/logic2/kit.js), so gates, expressions and maps look like those of the logic
 * lessons. Colors are CSS variables only. Everything returns an SVG fragment (place it with F.at) unless it says
 * "whole <svg>".
 *   F.S (= EL.dlogic.svg), F.L (= EL.logic2Kit.fig), F.C (color names), F.at, F.halo, F.panels (titled panels side by side),
 *   F.fsm / F.machine (state diagrams), F.net (gate circuit from a netlist), F.grid (flow and excitation tables),
 *   F.trace (a logic waveform from timed changes), F.timing (a stack of labeled traces)
 */
(function () {
  'use strict';
  const EL = window.EL;
  const O = EL.optKit;
  const G = EL.dlogic.svg;
  const L = EL.logic2Kit.fig;
  const C = L.C;
  const F = (O.fig = {});
  const r1 = (v) => Math.round(v * 10) / 10;
  F.S = G;
  F.L = L;
  F.C = C;
  /** Background of a figure card: text that sits on a line gets a halo of this color. */
  F.BG = 'var(--c-sim-bg)';
  /** A text color with a halo in the background color (pass it as the `color` of S.text, not of S.fx). */
  F.halo = (col, w) => (col || C.ink) + ';paint-order:stroke;stroke:' + F.BG + ';stroke-width:' + (w || 4) + 'px;stroke-linejoin:round';
  /** A fragment moved to (x, y). */
  F.at = (x, y, inner) => '<g transform="translate(' + r1(x) + ',' + r1(y) + ')">' + inner + '</g>';

  /**
   * Titled panels side by side, as a whole <svg>. list: [{title, color (of the title), svg (fragment drawn from 0,0), w, h}].
   * o: {gap (30), pad (6), valign: 'top' | 'middle' (default), arrows: [text between panel i and i + 1, or null],
   *     stack (true: the panels one under the other, for svgNarrow)}
   */
  F.panels = function (list, label, o = {}) {
    const gap = o.gap == null ? 30 : o.gap;
    const pad = o.pad == null ? 6 : o.pad;
    const th = 30;
    const hMax = Math.max(...list.map((p) => p.h));
    if (o.stack) {
      // phone layout: the panels one under the other
      const Ws = Math.max(...list.map((p) => p.w)) + 2 * pad;
      let ys = 0;
      let body = '';
      list.forEach((p) => {
        if (p.title) body += L.title(Ws / 2, ys + 17, p.title, { color: p.color || C.ink });
        body += F.at((Ws - p.w) / 2, ys + th, p.svg);
        ys += th + p.h + 10;
      });
      return G.open(Math.ceil(Ws), Math.ceil(ys), label) + body + G.close();
    }
    const W = list.reduce((a, p) => a + p.w, 0) + gap * (list.length - 1) + 2 * pad;
    const H = th + hMax + pad;
    let s = G.open(Math.ceil(W), Math.ceil(H), label);
    let x = pad;
    list.forEach((p, i) => {
      if (p.title) s += L.title(x + p.w / 2, 17, p.title, { color: p.color || C.ink });
      s += F.at(x, th + (o.valign === 'top' ? 0 : (hMax - p.h) / 2), p.svg);
      x += p.w;
      const ar = o.arrows && o.arrows[i];
      if (ar && i < list.length - 1) {
        const ym = th + hMax / 2 + (o.arrowDy || 0);
        s += G.arrow(x + 5, ym, x + gap - 5, ym, { color: C.acc, width: 2.2 });
        [].concat(ar).forEach((t, k) => (s += G.text(x + gap / 2, ym + (k ? 20 : -10), t, { size: 12.5, weight: 700, anchor: 'middle', color: C.acc })));
      }
      x += gap;
    });
    return s + G.close();
  };

  /* ---------------------------------------------------------------- state diagrams */
  /**
   * State diagram. fsm: {states: {id: {x, y, label, sub (small text under the name), double (output 1), initial (angle of the
   *   start arrow, radians), tint (color)}}, edges: [{from, to, label, bend, loop (angle of a self-loop), side, off, color, width,
   *   dash, labelColor}]}. o: {r (26)}
   */
  F.fsm = function (fsm, o = {}) {
    const r = o.r || 26;
    const pts = fsm.states;
    let s = '';
    (fsm.edges || []).forEach((e) => {
      const a = pts[e.from];
      const b = pts[e.to];
      const col = e.color || C.wire;
      const st = { color: col, width: e.width || 1.8, dash: e.dash };
      const lab = (x, y) => (e.label == null ? '' : G.text(x, y + 4.6, e.label, { size: 13, weight: 700, mono: true, anchor: 'middle', color: F.halo(e.labelColor || e.color || C.ink), raw: true }));
      if (e.from === e.to) {
        const ang = e.loop == null ? -Math.PI / 2 : e.loop;
        const p0 = [a.x + Math.cos(ang - 0.44) * r, a.y + Math.sin(ang - 0.44) * r];
        const p3 = [a.x + Math.cos(ang + 0.44) * (r + 5), a.y + Math.sin(ang + 0.44) * (r + 5)];
        const k = r * 2.5;
        const c1 = [a.x + Math.cos(ang - 0.62) * k, a.y + Math.sin(ang - 0.62) * k];
        const c2 = [a.x + Math.cos(ang + 0.62) * k, a.y + Math.sin(ang + 0.62) * k];
        s += G.path('M' + p0.map(r1).join(',') + ' C' + c1.map(r1).join(',') + ' ' + c2.map(r1).join(',') + ' ' + p3.map(r1).join(','), st);
        const tip = [a.x + Math.cos(ang + 0.44) * r, a.y + Math.sin(ang + 0.44) * r];
        s += G.head(tip[0], tip[1], Math.atan2(tip[1] - c2[1], tip[0] - c2[0]), { color: col, head: 9 });
        const apex = (2 * r * Math.cos(0.44) + 6 * k * Math.cos(0.62)) / 8 + 11;
        s += lab(a.x + Math.cos(ang) * apex, a.y + Math.sin(ang) * apex);
        return;
      }
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const Ln = Math.hypot(dx, dy) || 1;
      const nx = -dy / Ln;
      const ny = dx / Ln;
      const bend = e.bend || 0;
      const cx = (a.x + b.x) / 2 + nx * bend * Ln;
      const cy = (a.y + b.y) / 2 + ny * bend * Ln;
      const aa = Math.atan2(cy - a.y, cx - a.x);
      const ab = Math.atan2(cy - b.y, cx - b.x);
      const p0 = [a.x + Math.cos(aa) * r, a.y + Math.sin(aa) * r];
      const p2 = [b.x + Math.cos(ab) * r, b.y + Math.sin(ab) * r];
      const dir = Math.atan2(p2[1] - cy, p2[0] - cx);
      const end = [p2[0] - Math.cos(dir) * 6, p2[1] - Math.sin(dir) * 6];
      s += G.path('M' + p0.map(r1).join(',') + (bend ? ' Q' + r1(cx) + ',' + r1(cy) + ' ' : ' L') + end.map(r1).join(','), st);
      s += G.head(p2[0], p2[1], dir, { color: col, head: 9 });
      const t = e.t == null ? 0.5 : e.t;
      const mx = (1 - t) * (1 - t) * p0[0] + 2 * t * (1 - t) * cx + t * t * p2[0];
      const my = (1 - t) * (1 - t) * p0[1] + 2 * t * (1 - t) * cy + t * t * p2[1];
      const side = e.side || (bend ? Math.sign(bend) : 1);
      const off = e.off == null ? 12 : e.off;
      s += lab(mx + nx * off * side, my + ny * off * side);
    });
    Object.keys(pts).forEach((k) => {
      const p = pts[k];
      const col = p.color || C.ink;
      s += G.circle(r1(p.x), r1(p.y), r, { fill: C.panel, color: col, width: 2, dash: p.dash });
      if (p.tint) s += '<circle cx="' + r1(p.x) + '" cy="' + r1(p.y) + '" r="' + r + '" style="fill:' + p.tint + ';fill-opacity:.2;stroke:' + p.tint + ';stroke-width:2.2"/>';
      if (p.double) s += G.circle(r1(p.x), r1(p.y), r - 4.5, { fill: 'none', color: p.tint || col, width: 1.5 });
      if (p.initial != null) {
        const ang = p.initial === true ? Math.PI : p.initial;
        s += G.arrow(p.x + Math.cos(ang) * (r + 24), p.y + Math.sin(ang) * (r + 24), p.x + Math.cos(ang) * (r + 2), p.y + Math.sin(ang) * (r + 2), { color: C.ink, width: 1.8 });
      }
      const lab = p.label != null ? p.label : k;
      if (lab !== '') s += G.text(p.x, p.y + (p.sub != null ? -1.5 : 5.4), lab, { anchor: 'middle', size: p.size || 15, weight: 700, color: col });
      if (p.sub != null) s += G.text(p.x, p.y + 13.5, p.sub, { anchor: 'middle', size: 11.5, mono: true, color: p.subColor || C.muted, raw: true });
    });
    return s;
  };

  /**
   * State diagram of a one-input Moore machine of O.MACHINES (or a merged one) in a W × H box.
   * o: {pos, hints, mx, my (left and top margins), mxR, myB (right and bottom margins, if different), r, names: {state: label}, subs: {state: text}, loops: {state: angle}, tint: {state: color}, initial (angle)}
   */
  F.machine = function (M, W, H, o = {}) {
    const pos = o.pos || M.pos;
    const hints = o.hints || M.hints || {};
    const mx = o.mx == null ? 40 : o.mx;
    const my = o.my == null ? 36 : o.my;
    const mxR = o.mxR == null ? mx : o.mxR;
    const myB = o.myB == null ? my : o.myB;
    const states = {};
    M.states.forEach((q) => {
      const [px, py] = pos[q];
      states[q] = { x: mx + px * (W - mx - mxR), y: my + py * (H - my - myB), label: (o.names && o.names[q]) || q, sub: o.subs ? o.subs[q] : undefined, double: String(M.out[q]) === '1', initial: q === M.states[0] ? (o.initial == null ? Math.PI : o.initial) : undefined, tint: o.tint && o.tint[q] };
    });
    const edges = [];
    const seen = {};
    M.states.forEach((a) =>
      M.next[a].forEach((b, w) => {
        const k = a + '>' + b;
        if (seen[k]) {
          seen[k].label += ',' + w;
          return;
        }
        const e = { from: a, to: b, label: String(w) };
        seen[k] = e;
        edges.push(e);
      })
    );
    edges.forEach((e) => {
      if (e.from === e.to) {
        const A = states[e.from];
        e.loop = o.loops && o.loops[e.from] != null ? o.loops[e.from] : Math.atan2(A.y - H / 2, A.x - W / 2);
        return;
      }
      if (seen[e.to + '>' + e.from]) e.bend = 0.14;
      const hh = hints[e.from + '>' + e.to];
      if (hh) Object.assign(e, hh);
    });
    return F.fsm({ states, edges }, { r: o.r });
  };

  /* ---------------------------------------------------------------- gate circuits */
  const isGate = (net, x) => Object.prototype.hasOwnProperty.call(net.gates, x);
  /**
   * Gate circuit from a netlist {out, gates: {id: {type, ins: [...], tag, col, y}}} (see "gate netlists" above), drawn with
   * the gate symbols of EL.dlogic.svg. Inputs are written in S.fx syntax ('A', '~A', 'y_A'); the pins keep the order of `ins`.
   * A gate may fix its column (col, 1 = first) or its center height (y, px).
   * o: {colW (92), gh (40: height of a 2-input gate), vGap (16), size (15: label size), lead (20), outName ('F'; '' = none),
   *     outLead (26), hi: {gateId: color} (outline), wire: {gateId: color} (the wires leaving that gate),
   *     inColor: {label: color}, tags (show gate tags at the outputs), long (false: never lead an input in from the left edge)}
   * Returns {svg, W, H, gates: {id: {x, y, w, h, top, bot, ins, out, level, type}}, out: [x, y] (end of the output lead),
   *     lits: [[x, y]…] (pins fed by input variables), inner: [[x, y]…] (pins fed by gates)}.
   */
  F.net = function (net, o = {}) {
    const colW = o.colW || 92;
    const gh = o.gh || 40;
    const vGap = o.vGap == null ? 16 : o.vGap;
    const size = o.size || 15;
    const lead = o.lead == null ? 20 : o.lead;
    const ids = Object.keys(net.gates);
    const lv = {};
    const level = (x) => {
      if (!isGate(net, x)) return 0;
      if (lv[x] != null) return lv[x];
      const g = net.gates[x];
      return (lv[x] = g.col || 1 + Math.max(...g.ins.map(level)));
    };
    const used = new Set();
    (function mark(x) {
      if (!isGate(net, x) || used.has(x)) return;
      used.add(x);
      net.gates[x].ins.forEach(mark);
    })(net.out);
    const list = ids.filter((id) => used.has(id));
    list.forEach(level);
    const hOf = (id) => {
      const g = net.gates[id];
      const n = g.ins.length;
      if (/^(NOT|BUF)$/.test(g.type)) return gh * 0.7;
      return n <= 2 ? gh : n === 3 ? gh * 1.3 : gh * 0.4 * n;
    };
    const pinOff = (id, i) => {
      const n = net.gates[id].ins.length;
      const h = hOf(id);
      const step = n === 2 ? h * 0.5 : n === 3 ? h * 0.3 : h * 0.24;
      return n === 1 ? 0 : (i - (n - 1) / 2) * step;
    };
    // heights: leaves take the next free slot; a gate fed by one gate lines up with it (a straight wire); others sit between their gate inputs
    const y = {};
    let cursor = 0;
    const visit = (x) => {
      if (!isGate(net, x) || y[x] != null) return;
      const g = net.gates[x];
      g.ins.forEach(visit);
      const kids = g.ins.filter((c) => isGate(net, c));
      const h = hOf(x);
      if (g.y != null) y[x] = g.y;
      else if (!kids.length) {
        y[x] = cursor + h / 2;
        cursor += h + vGap;
      } else if (kids.length === 1) y[x] = y[kids[0]] - pinOff(x, g.ins.indexOf(kids[0]));
      else y[x] = kids.reduce((a, c) => a + y[c], 0) / kids.length;
      cursor = Math.max(cursor, y[x] + h / 2 + vGap);
    };
    visit(net.out);
    const Lmax = Math.max(...list.map((id) => lv[id]));
    for (let l = 1; l <= Lmax; l++) {
      const col = list.filter((id) => lv[id] === l).sort((a, b) => y[a] - y[b]);
      for (let i = 1; i < col.length; i++) {
        const need = y[col[i - 1]] + hOf(col[i - 1]) / 2 + vGap + hOf(col[i]) / 2;
        if (y[col[i]] < need && net.gates[col[i]].y == null) y[col[i]] = need;
      }
    }
    const top = Math.min(...list.map((id) => y[id] - hOf(id) / 2));
    const bot = Math.max(...list.map((id) => y[id] + hOf(id) / 2));
    const pad = o.pad == null ? 12 : o.pad;
    // left margin: the widest label of the first column
    let labW = 0;
    list.forEach((id) => net.gates[id].ins.forEach((x) => !isGate(net, x) && (labW = Math.max(labW, G.fxW(x, size)))));
    const x0 = (o.left == null ? labW + 8 : o.left) + lead;
    const gates = {};
    list.forEach((id) => {
      const g = net.gates[id];
      const gg = G.gate(g.type.toLowerCase(), x0 + (lv[id] - 1) * colW, y[id] - top + pad, { h: hOf(id), n: g.ins.length, color: (o.hi && o.hi[id]) || C.ink });
      gates[id] = { svg: gg.svg, x: gg.x, y: gg.y, w: gg.out[0] - gg.x, h: hOf(id), top: gg.top, bot: gg.bot, ins: gg.ins, out: gg.out, level: lv[id], type: g.type, tag: g.tag };
    });
    let wires = '';
    let labels = '';
    let dots = '';
    const lits = [];
    const inner = [];
    const turn = {}; // source id → x of the first bend of each of its wires
    const chan = {}; // level → number of bends already placed in the channel before that column
    list.forEach((id) => {
      const g = net.gates[id];
      const me = gates[id];
      // wires from other gates: nested bends, so that they do not cross
      const jog = [];
      g.ins.forEach((x, i) => {
        if (!isGate(net, x)) return;
        const src = gates[x];
        const pin = me.ins[i];
        inner.push(pin);
        (turn[x] = turn[x] || []);
        if (Math.abs(src.out[1] - pin[1]) < 0.6) {
          wires += G.wire([src.out, pin], { color: o.wire && o.wire[x] });
          turn[x].push(Infinity);
        } else jog.push({ x, src, pin, down: src.out[1] < pin[1] });
      });
      const base = me.x - 14 - 9 * (chan[me.level] || 0);
      const dn = jog.filter((j) => j.down).sort((a, b) => a.src.out[1] - b.src.out[1]);
      const up = jog.filter((j) => !j.down).sort((a, b) => b.src.out[1] - a.src.out[1]);
      [dn, up].forEach((grp) => grp.forEach((j, k) => {
        const xm = Math.max(j.src.out[0] + 8, base - 9 * k);
        wires += G.wire([j.src.out, [xm, j.src.out[1]], [xm, j.pin[1]], j.pin], { color: o.wire && o.wire[j.x] });
        turn[j.x].push(xm);
      }));
      chan[me.level] = (chan[me.level] || 0) + Math.max(dn.length, up.length);
      // input variables
      g.ins.forEach((x, i) => {
        if (isGate(net, x)) return;
        const pin = me.ins[i];
        lits.push(pin);
        const col = (o.inColor && o.inColor[x]) || C.ink;
        let xs = me.x - (me.level > 1 ? o.stub || 16 : lead);
        if (me.level > 1 && o.long !== false) {
          const blocked = list.some((q) => gates[q].level < me.level && pin[1] > gates[q].top - 7 && pin[1] < gates[q].bot + 7);
          if (!blocked) xs = x0 - lead;
        }
        wires += G.wire([[xs, pin[1]], pin], { color: o.inColor && o.inColor[x] });
        labels += G.fx(xs - 6, pin[1] + size * 0.33, x, { size, anchor: 'end', color: col });
      });
    });
    Object.keys(turn).forEach((x) => {
      if (turn[x].length < 2) return;
      const xm = Math.min(...turn[x]);
      if (isFinite(xm)) dots += G.dot(xm, gates[x].out[1], { color: (o.wire && o.wire[x]) || C.wire });
    });
    let s = wires;
    list.forEach((id) => (s += gates[id].svg));
    s += dots + labels;
    const og = gates[net.out];
    const outLead = o.outLead == null ? 26 : o.outLead;
    const outName = o.outName == null ? 'F' : o.outName;
    const out = [og.out[0] + outLead, og.out[1]];
    s += G.wire([og.out, out], { color: o.wire && o.wire[net.out] });
    if (outName) s += G.fx(out[0] + 6, out[1] + size * 0.33, outName, { size });
    if (o.tags) list.forEach((id) => {
      const q = gates[id];
      if (q.tag && id !== net.out) s += G.fx(q.out[0] + 4, q.out[1] - 8, q.tag, { size, color: (o.wire && o.wire[id]) || C.acc });
    });
    return { svg: s, W: Math.ceil(out[0] + (outName ? 8 + G.fxW(outName, size) : 2)), H: Math.ceil(bot - top + 2 * pad), gates, out, lits, inner, x0 };
  };

  /* ---------------------------------------------------------------- tables and waveforms */
  /**
   * A table of entries for flow and excitation tables. (x, y) = top-left corner of the whole table (headers included).
   * o: {cols: [label…], rows: [{name, cells: [text | {t, stable, color, muted}]}], head (text over the column labels), rowHead,
   *     cw (76), ch (54), rw (width of the row names, 64), mono (true: entries in the mono font)}
   * A stable entry gets a circle. Returns {svg, cx(c), cy(r), W, H, cw, ch, R (radius of the circles)}.
   */
  F.grid = function (x, y, o) {
    const cw = o.cw || 76;
    const ch = o.ch || 54;
    const rw = o.rw == null ? 64 : o.rw;
    const hh = o.head ? 46 : 26;
    const R = o.R || 16;
    const x0 = x + rw;
    const y0 = y + hh;
    const nc = o.cols.length;
    const nr = o.rows.length;
    let s = '';
    if (o.head) s += G.text(x0 + (nc * cw) / 2, y + 14, o.head, { size: 13, weight: 700, anchor: 'middle' });
    if (o.rowHead) s += G.text(x0 - 10, y0 - 8, o.rowHead, { size: 13, weight: 700, anchor: 'end' });
    o.cols.forEach((c, i) => (s += G.text(x0 + i * cw + cw / 2, y0 - 8, c, { size: 13, mono: true, weight: 600, anchor: 'middle', color: C.muted, raw: true })));
    s += G.rect(x0, y0, nc * cw, nr * ch, { rx: 0, fill: 'none', color: C.ink, width: 1.5 });
    for (let i = 1; i < nc; i++) s += G.line(x0 + i * cw, y0, x0 + i * cw, y0 + nr * ch, { color: C.line, width: 1.2 });
    for (let j = 1; j < nr; j++) s += G.line(x0, y0 + j * ch, x0 + nc * cw, y0 + j * ch, { color: C.line, width: 1.2 });
    const cx = (c) => x0 + c * cw + cw / 2;
    const cy = (r) => y0 + r * ch + ch / 2;
    o.rows.forEach((row, j) => {
      s += G.text(x0 - 10, cy(j) + 5, row.name, { size: 14, weight: 700, anchor: 'end', color: row.color || C.ink });
      row.cells.forEach((c, i) => {
        const k = typeof c === 'object' ? c : { t: c };
        if (k.stable) s += G.circle(cx(i), cy(j), R, { fill: 'none', color: k.color || C.ink, width: 1.8 });
        s += G.text(cx(i), cy(j) + 5, k.t, { size: 14, weight: k.stable ? 700 : 600, mono: o.mono !== false, anchor: 'middle', color: k.color || (k.muted ? C.muted : C.ink), raw: true });
      });
    });
    return { svg: s, cx, cy, W: rw + nc * cw, H: hh + nr * ch, cw, ch, R, x0, y0 };
  };

  /**
   * A logic waveform from timed changes. X(t) maps time to x; init = level at t0; ch = [[t, level]…]; y0 / y1 = y of 0 and of 1.
   * o: {color, width}
   */
  F.trace = function (X, t0, t1, init, ch, y0, y1, o = {}) {
    let v = init ? 1 : 0;
    let d = 'M' + r1(X(t0)) + ',' + r1(v ? y1 : y0);
    ch.forEach(([t, nv]) => {
      if ((nv ? 1 : 0) === v) return;
      v = nv ? 1 : 0;
      d += ' H' + r1(X(t)) + ' V' + r1(v ? y1 : y0);
    });
    return G.path(d + ' H' + r1(X(t1)), { color: o.color || C.dig, width: o.width || 2.2 });
  };
  /**
   * A stack of labeled traces. o: {x, y (top-left of the first trace), w, t0, t1, rowH (40), amp (20), lab (width kept for the names, 60),
   *   rows: [{name (S.fx syntax), init, ch, color}]}
   * Returns {svg, X(t), y0(i), y1(i) (levels of row i), H}.
   */
  F.timing = function (o) {
    const rowH = o.rowH || 40;
    const amp = o.amp || 20;
    const lab = o.lab == null ? 60 : o.lab;
    const xa = o.x + lab;
    const X = (t) => xa + ((t - o.t0) / (o.t1 - o.t0)) * (o.w - lab);
    const y0 = (i) => o.y + i * rowH + amp + 6;
    const y1 = (i) => y0(i) - amp;
    let s = '';
    o.rows.forEach((row, i) => {
      s += G.line(xa, y0(i), o.x + o.w, y0(i), { color: C.grid, width: 1 });
      s += G.fx(xa - 10, y0(i) - amp / 2 + 5, row.name, { size: 15, anchor: 'end', color: row.nameColor || C.ink });
      s += F.trace(X, o.t0, o.t1, row.init, row.ch, y0(i), y1(i), { color: row.color });
    });
    return { svg: s, X, y0, y1, H: o.rows.length * rowH + 8 };
  };
})();

/* ================================================================ factoring presets */
(function () {
  'use strict';
  const O = window.EL.optKit;
  const and = (...ins) => ({ type: 'AND', ins });
  const or = (...ins) => ({ type: 'OR', ins });
  /**
   * Preset functions for the factoring explorer and the lesson figures. Each has several forms
   * (netlists) of the same function; tex = the expression of each form.
   */
  O.FACTOR_PRESETS = {
    shared: {
      name: 'Common factors',
      tex: 'F = ACE + ADE + BCE + BDE',
      vars: ['A', 'B', 'C', 'D', 'E'],
      forms: [
        { id: 'flat', name: 'Flat SOP', tex: 'F = A\\,C\\,E + A\\,D\\,E + B\\,C\\,E + B\\,D\\,E', net: { out: 'G5', gates: { G1: and('A', 'C', 'E'), G2: and('A', 'D', 'E'), G3: and('B', 'C', 'E'), G4: and('B', 'D', 'E'), G5: or('G1', 'G2', 'G3', 'G4') } } },
        { id: 'factored', name: 'Factored', tex: 'F = (A + B)(C + D)\\,E', net: { out: 'G3', gates: { G1: or('A', 'B'), G2: or('C', 'D'), G3: and('G1', 'G2', 'E') } } },
      ],
    },
    mux: {
      name: 'Decomposition',
      tex: 'F = ABD + CD + \\overline{A}\\,\\overline{C}E + \\overline{B}\\,\\overline{C}E',
      vars: ['A', 'B', 'C', 'D', 'E'],
      forms: [
        { id: 'flat', name: 'Flat SOP', tex: 'F = A\\,B\\,D + C\\,D + \\overline{A}\\,\\overline{C}\\,E + \\overline{B}\\,\\overline{C}\\,E', net: { out: 'G5', gates: { G1: and('A', 'B', 'D'), G2: and('C', 'D'), G3: and('~A', '~C', 'E'), G4: and('~B', '~C', 'E'), G5: or('G1', 'G2', 'G3', 'G4') } } },
        { id: 'factored', name: 'Factored', tex: 'F = (A\\,B + C)\\,D + (\\overline{A} + \\overline{B})\\,\\overline{C}\\,E', net: { out: 'G6', gates: { G1: and('A', 'B'), G2: or('G1', 'C'), G3: and('G2', 'D'), G4: or('~A', '~B'), G5: and('G4', '~C', 'E'), G6: or('G3', 'G5') } } },
        { id: 'decomposed', name: 'Decomposed', tex: 'g = A\\,B + C \\qquad F = g\\,D + \\overline{g}\\,E', net: { out: 'G6', gates: { G1: and('A', 'B'), G2: Object.assign(or('G1', 'C'), { tag: 'g' }), G3: { type: 'NOT', ins: ['G2'] }, G4: and('G2', 'D'), G5: and('G3', 'E'), G6: or('G4', 'G5') } } },
      ],
    },
    parity: {
      name: '4-bit parity',
      tex: 'P = A \\oplus B \\oplus C \\oplus D',
      vars: ['A', 'B', 'C', 'D'],
      forms: [
        {
          id: 'flat',
          name: 'Flat SOP',
          tex: 'P = \\Sigma m(1, 2, 4, 7, 8, 11, 13, 14)',
          net: (function () {
            const gates = {};
            const odd = [1, 2, 4, 7, 8, 11, 13, 14];
            odd.forEach((m, i) => (gates['G' + (i + 1)] = and(...['A', 'B', 'C', 'D'].map((v, k) => ((m >> (3 - k)) & 1 ? v : '~' + v)))));
            gates.G9 = or(...odd.map((_, i) => 'G' + (i + 1)));
            return { out: 'G9', gates };
          })(),
        },
        { id: 'tree', name: 'XOR tree', tex: 'P = (A \\oplus B) \\oplus (C \\oplus D)', net: { out: 'G3', gates: { G1: { type: 'XOR', ins: ['A', 'B'] }, G2: { type: 'XOR', ins: ['C', 'D'] }, G3: { type: 'XOR', ins: ['G1', 'G2'] } } } },
      ],
    },
    wide: {
      name: 'Wide AND (8 inputs)',
      outName: 'Y',
      tex: 'Y = A\\,B\\,C\\,D\\,E\\,F\\,G\\,H',
      vars: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
      forms: [
        { id: 'tree', name: 'Balanced tree', tex: 'Y = A\\,B\\,C\\,D\\,E\\,F\\,G\\,H', net: { out: 'G1', gates: { G1: and('A', 'B', 'C', 'D', 'E', 'F', 'G', 'H') } } },
        { id: 'chain', name: 'Chain', chain: true, tex: 'Y = (\\cdots((A\\,B)\\,C)\\cdots)\\,H', net: { out: 'G1', gates: { G1: and('A', 'B', 'C', 'D', 'E', 'F', 'G', 'H') } } },
      ],
    },
  };
})();
