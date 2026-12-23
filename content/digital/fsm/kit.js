/* Digital → Finite state machines — shared helpers (EL.fsmKit).
 *
 * Uses EL.draw, EL.blocksKit (K) and EL.dlogic (DL) read-only.
 *   F.machine(def)        a state machine as a table: m.step(s, i) → {n, o}; Moore or Mealy
 *   F.detector(p, kind)   overlapping sequence detector for the bit pattern p (Moore or Mealy)
 *   F.presets             machines used by several sims and lessons (edge detector, spike detector, crosswalk)
 *   F.run(m, ins, s0)     trace a machine through a list of input values
 *   F.edges(m)            transitions merged per (from, to) with their labels ('0,1', '1/0', 'B̄' …)
 *   F.synth(m, o)         codes → flip-flop input and output functions, minimized (D, JK or T)
 *   F.edgeGeom / F.edgeAt geometry of EL.draw.transition (for tokens moving along an arrow)
 *   F.diagram(g, m, L, o) a state diagram on a canvas (EL.draw.state / EL.draw.transition)
 *   F.svg                 SVG helpers (older set, used by this folder's sims and by other folders): state diagrams, ASM boxes, K-maps, gates
 *   F.fig                 builders of the lesson figures (second part of this file)
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const DL = EL.dlogic;
  const F = (EL.fsmKit = {});
  const TH = () => EL.theme();

  const SUBS = '₀₁₂₃₄₅₆₇₈₉';
  F.sub = (n) => String(n).split('').map((d) => SUBS[d] || d).join('');
  F.bin = (n, w) => (w ? (n >>> 0).toString(2).padStart(w, '0').slice(-w) : '');
  F.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  F.ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  F.log2c = (n) => (n <= 1 ? 1 : Math.ceil(Math.log2(n)));
  F.gray = (n) => n ^ (n >> 1);

  /** Accepted spellings of a bit string: plain, spaces or commas between bits, groups of four or two. */
  F.bitAnswers = function (s) {
    s = String(s);
    const out = new Set([s, s.split('').join(' ')]);
    if (s.length > 4) {
      out.add(s.replace(/(.{4})(?=.)/g, '$1 '));
      const r = s.length % 4;
      if (r) out.add((s.slice(0, r) + ' ' + s.slice(r).replace(/(.{4})(?=.)/g, '$1 ')).trim());
    }
    if (s.length > 2) out.add(s.replace(/(.{2})(?=.)/g, '$1 '));
    if (s.length > 1) {
      out.add(s.split('').join(','));
      out.add(s.split('').join(', '));
    }
    return Array.from(out);
  };

  /* Small style sheet for HTML controls and worksheets in this folder's sims. */
  const CSS = `
.fsm-typed{display:flex;flex-direction:column;gap:3px;font-size:.8rem;font-weight:600;color:var(--ink-2)}
.fsm-typed input{font:500 15px var(--font-mono);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:9px;min-height:38px;padding:0 8px;width:180px}
.fsm-typed input.bad{border-color:var(--bad)}
.fsm-ws{padding:10px 12px 4px;font-size:.92rem}
.fsm-ws h4{margin:4px 0 6px;font:600 .82rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.fsm-ws p{margin:6px 0}
.fsm-tabs{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 8px}
.fsm-tabs button{border:1px solid var(--line);background:var(--bg);color:var(--ink-2);font:600 .8rem var(--font-body);padding:6px 10px;border-radius:8px;cursor:pointer;min-height:34px}
.fsm-tabs button[aria-pressed=true]{background:var(--cat-soft);border-color:var(--accent);color:var(--ink)}
.fsm-tt{border-collapse:collapse;font:500 .88rem var(--font-mono);margin:4px 0 8px}
.fsm-tt th{font:600 .78rem var(--font-body);color:var(--muted);padding:3px 8px;border-bottom:1px solid var(--line);text-align:center;white-space:nowrap}
.fsm-tt td{text-align:center;padding:2px 8px;color:var(--ink-2);white-space:nowrap}
.fsm-tt td.sep,.fsm-tt th.sep{border-left:1px solid var(--line)}
.fsm-tt tr.on td{background:var(--cat-soft);color:var(--ink);font-weight:700}
.fsm-tt td.dc{color:var(--muted)}
.fsm-scroll{overflow-x:auto;max-width:100%}
.fsm-maps{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:flex-start}
.fsm-maps svg{max-width:100%;height:auto}
.fsm-eq{font-size:1.05rem;line-height:1.7;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:0 18px}
.fsm-eq .fx{white-space:nowrap}
.fsm-cost{font-size:.85rem;color:var(--ink-2)}
.fsm-ok{color:var(--good);font-weight:700}
.fsm-bad{color:var(--bad);font-weight:700}
`;
  F.css = function () {
    if (document.getElementById('fsm-style')) return;
    const st = document.createElement('style');
    st.id = 'fsm-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  };

  /* ================================================================== machines */
  /**
   * def: { id, title, kind: 'moore'|'mealy', inputs: ['x'], outputs: ['z'],
   *        states: [{ name, desc, out: [bits] (Moore) }],
   *        next(s, i) → state index,  out(s, i) → [bits] (Mealy; Moore uses states[s].out),
   *        labels: { 'a>b': 'text' } optional transition labels for multi-input machines }
   * Input value i packs the inputs MSB first (inputs[0] is the MSB).
   */
  F.machine = function (def) {
    const m = Object.assign({}, def);
    m.inputs = def.inputs || ['x'];
    m.outputs = def.outputs || ['z'];
    m.nIn = m.inputs.length;
    m.N = 1 << m.nIn;
    m.S = def.states.length;
    m.nff = F.log2c(m.S);
    m.T = def.states.map((st, s) => {
      const row = [];
      for (let i = 0; i < m.N; i++) {
        const n = def.next(s, i);
        const o = m.kind === 'moore' ? (st.out || m.outputs.map(() => 0)) : def.out(s, i);
        row.push({ n, o: o.slice() });
      }
      return row;
    });
    m.step = (s, i) => m.T[s][i];
    m.name = (s) => (s == null || s < 0 ? '–' : m.states[s].name);
    m.inStr = (i) => F.bin(i, m.nIn);
    m.outStr = (o) => o.join('');
    return m;
  };

  /** Longest suffix of str (at most max characters) that is also a prefix of p. */
  function overlap(str, p, max) {
    for (let L = Math.min(max, str.length); L > 0; L--) if (str.endsWith(p.slice(0, L))) return L;
    return 0;
  }

  /**
   * Overlapping sequence detector for the bit string p.
   * Moore: states S0…Sn (Sk = "the last k bits match the first k bits of p"), z = 1 in Sn.
   * Mealy: states S0…S(n−1); z = 1 on the transition that completes p.
   */
  F.detector = function (p, kind) {
    p = String(p);
    const n = p.length;
    const S = kind === 'moore' ? n + 1 : n;
    const states = [];
    for (let k = 0; k < S; k++) {
      const seen = k === 0 ? 'nothing useful' : '“' + p.slice(0, k) + '”';
      states.push({ name: 'S' + k, desc: k === n ? 'found ' + p : 'seen ' + seen, short: k ? p.slice(0, k) : '–', out: kind === 'moore' ? [k === n ? 1 : 0] : undefined });
    }
    return F.machine({
      id: 'det-' + p + '-' + kind,
      title: (kind === 'moore' ? 'Moore' : 'Mealy') + ' detector for ' + p,
      kind,
      pattern: p,
      inputs: ['x'],
      outputs: ['z'],
      states,
      next(s, i) {
        const seen = (s === n ? p : p.slice(0, s)) + String(i);
        return overlap(seen, p, kind === 'moore' ? n : n - 1);
      },
      out(s, i) {
        return [(p.slice(0, s) + String(i)) === p ? 1 : 0];
      },
    });
  };

  /** Trace: [{s, i, n, o}] — o is the output during the cycle (Mealy: with input i; Moore: of state s). */
  F.run = function (m, ins, s0 = 0) {
    let s = s0;
    return ins.map((i) => {
      const st = m.step(s, i);
      const r = { s, i, n: st.n, o: st.o };
      s = st.n;
      return r;
    });
  };

  /** Transitions merged per (from, to). Label: Moore '0,1' / Mealy '0/1, 1/0' (or def.labels). */
  F.edges = function (m) {
    const map = new Map();
    for (let s = 0; s < m.S; s++) {
      for (let i = 0; i < m.N; i++) {
        const st = m.step(s, i);
        const key = s + '>' + st.n;
        if (!map.has(key)) map.set(key, { from: s, to: st.n, key, ins: [], outs: [] });
        const e = map.get(key);
        e.ins.push(i);
        e.outs.push(st.o);
      }
    }
    const list = Array.from(map.values());
    list.forEach((e) => {
      if (m.labels && m.labels[e.key] != null) e.label = m.labels[e.key];
      else if (m.kind === 'moore') e.label = e.ins.length === m.N ? (m.nIn === 1 ? '0,1' : '–') : e.ins.map(m.inStr).join(',');
      else e.label = e.ins.map((i, k) => m.inStr(i) + '/' + m.outStr(e.outs[k])).join(', ');
    });
    return list;
  };

  /* ------------------------------------------------------------------ presets */
  F.presets = {};
  /** Rising-edge detector: one output pulse per 0 → 1 change of x (a button press counted once). */
  F.presets.edgeMoore = () =>
    F.machine({
      id: 'edge-moore', title: 'Rising-edge detector (Moore)', kind: 'moore', inputs: ['x'], outputs: ['z'],
      states: [
        { name: 'Low', desc: 'x has been 0', out: [0] },
        { name: 'Rise', desc: 'x has just become 1', out: [1] },
        { name: 'High', desc: 'x has been 1 for a while', out: [0] },
      ],
      next: (s, i) => (i ? (s === 0 ? 1 : 2) : 0),
    });
  F.presets.edgeMealy = () =>
    F.machine({
      id: 'edge-mealy', title: 'Rising-edge detector (Mealy)', kind: 'mealy', inputs: ['x'], outputs: ['z'],
      states: [
        { name: 'Low', desc: 'x was 0 at the last edge' },
        { name: 'High', desc: 'x was 1 at the last edge' },
      ],
      next: (s, i) => (i ? 1 : 0),
      out: (s, i) => [s === 0 && i === 1 ? 1 : 0],
    });
  /** Crosswalk signal: B = button request, T = walk timer finished. Outputs: car Green, Yellow, Red; Walk. */
  F.presets.crossing = () =>
    F.machine({
      id: 'crossing', title: 'Crosswalk signal', kind: 'moore', inputs: ['B', 'T'], outputs: ['G', 'Y', 'R', 'W'],
      states: [
        { name: 'Go', desc: 'cars green, waiting for the button', out: [1, 0, 0, 0] },
        { name: 'Slow', desc: 'cars yellow for one clock period', out: [0, 1, 0, 0] },
        { name: 'Walk', desc: 'cars red, WALK signal on until the timer ends', out: [0, 0, 1, 1] },
        { name: 'Clear', desc: 'cars red, WALK off: the crosswalk clears', out: [0, 0, 1, 0] },
      ],
      next(s, i) {
        const B = (i >> 1) & 1, T = i & 1;
        if (s === 0) return B ? 1 : 0;
        if (s === 1) return 2;
        if (s === 2) return T ? 3 : 2;
        return 0;
      },
      labels: { '0>0': 'B̄', '0>1': 'B', '1>2': '–', '2>2': 'T̄', '2>3': 'T', '3>0': '–' },
    });

  /* ================================================================== synthesis */
  const SEQ_GRAY = [0, 1, 3, 2, 6, 7, 5, 4];
  /** Codes for an assignment: 'binary' | 'gray' (or an explicit array). */
  F.codes = function (m, assign) {
    if (Array.isArray(assign)) return assign.slice();
    if (assign === 'gray') return SEQ_GRAY.slice(0, m.S);
    return Array.from({ length: m.S }, (_, k) => k);
  };
  /** Excitation of one flip-flop for the change q → qn. Returns {D}, {J, K} or {T} with 'X' for don't-care. */
  F.excite = function (type, q, qn) {
    if (type === 'JK') return q ? { J: 'X', K: qn ? 0 : 1 } : { J: qn ? 1 : 0, K: 'X' };
    if (type === 'T') return { T: q ^ qn };
    return { D: qn };
  };

  /**
   * Derive the logic of machine m for the given state codes and flip-flop type.
   * Returns { nff, nIn, codes, ff, vars (tex names MSB first), qNames, rows, funcs, cost }.
   * funcs: [{ id, tex, kind: 'next'|'out', ff, pin, nv, names, values (1/0/'X' per minterm), ones, dcs, res, expr }]
   */
  F.synth = function (m, o = {}) {
    const codes = o.codes || F.codes(m, o.assign);
    const ff = o.ff || 'D';
    const nff = Math.max(F.log2c(m.S), ...codes.map((c) => F.log2c(c + 1)));
    const nIn = m.nIn;
    const qNames = Array.from({ length: nff }, (_, k) => 'Q_' + (nff - 1 - k)); // MSB first
    const inNames = m.inputs.slice();
    const vars = qNames.concat(inNames);
    const rows = [];
    for (let s = 0; s < m.S; s++) for (let i = 0; i < m.N; i++) {
      const st = m.step(s, i);
      rows.push({ s, i, code: codes[s], n: st.n, ncode: codes[st.n], o: st.o });
    }
    const funcs = [];
    const pins = ff === 'JK' ? ['J', 'K'] : [ff];
    for (let b = nff - 1; b >= 0; b--) {
      pins.forEach((pin) => {
        const nv = nff + nIn;
        const values = new Array(1 << nv).fill('X');
        rows.forEach((r) => {
          const q = (r.code >> b) & 1, qn = (r.ncode >> b) & 1;
          values[(r.code << nIn) | r.i] = F.excite(ff, q, qn)[pin];
        });
        funcs.push(mk('next', pin + b, pin + '_' + b, nv, vars, values, { ff: b, pin }));
      });
    }
    m.outputs.forEach((name, k) => {
      const moore = m.kind === 'moore';
      const nv = moore ? nff : nff + nIn;
      const values = new Array(1 << nv).fill('X');
      rows.forEach((r) => {
        values[moore ? r.code : (r.code << nIn) | r.i] = r.o[k];
      });
      funcs.push(mk('out', name, name, nv, moore ? qNames : vars, values, { out: k }));
    });
    function mk(kind, id, tex, nv, names, values, extra) {
      const ones = [], dcs = [];
      values.forEach((v, x) => (v === 'X' ? dcs.push(x) : v ? ones.push(x) : 0));
      const res = DL.minimize(nv, ones, dcs);
      const expr = res.constant === 1 ? '1' : DL.exprTex(res, nv, 'sop', names.map((nm) => nm));
      const terms = res.constant === 1 ? [] : res.terms;
      const lits = res.constant != null ? 0 : terms.reduce((a, p) => a + p.lits, 0);
      return Object.assign({ kind, id, tex, nv, names, values, ones, dcs, res, expr, terms, lits }, extra);
    }
    // cost: literals, AND gates (terms with ≥ 2 literals), OR gates (functions with ≥ 2 terms)
    const cost = { literals: 0, and: 0, or: 0 };
    funcs.forEach((f) => {
      cost.literals += f.lits;
      if (f.res.constant == null) {
        cost.and += f.terms.filter((p) => p.lits >= 2).length;
        if (f.terms.length >= 2) cost.or++;
      }
    });
    cost.gates = cost.and + cost.or;
    return { m, nff, nIn, codes, ff, vars, qNames, inNames, rows, funcs, cost };
  };
  /** A synthesized function as SVG rich text ('~Q_1x + Q_0'), for figure titles. */
  F.richExpr = function (f) {
    if (f.res.constant === 1) return '1';
    if (f.res.constant === 0 || !f.terms.length) return '0';
    return f.terms.map((p) => {
      let t = '';
      for (let i = 0; i < f.nv; i++) {
        const bit = 1 << (f.nv - 1 - i);
        if (p.m & bit) continue;
        t += (p.v & bit ? '' : '~') + f.names[i];
      }
      return t || '1';
    }).join(' + ');
  };
  /** Value of a synthesized function for minterm x. */
  F.evalFunc = (f, x) => (f.res.constant === 1 ? 1 : f.res.constant === 0 ? 0 : f.terms.some((p) => DL.covers(p, x)) ? 1 : 0);
  /** Next code from the synthesized equations, for flip-flops holding `code` and input i. */
  F.nextCode = function (sy, code, i) {
    let n = 0;
    for (let b = 0; b < sy.nff; b++) {
      const q = (code >> b) & 1;
      const x = (code << sy.nIn) | i;
      const get = (pin) => F.evalFunc(sy.funcs.find((f) => f.kind === 'next' && f.ff === b && f.pin === pin), x);
      let qn;
      if (sy.ff === 'JK') {
        const J = get('J'), Kk = get('K');
        qn = J && Kk ? 1 - q : J ? 1 : Kk ? 0 : q;
      } else if (sy.ff === 'T') qn = q ^ get('T');
      else qn = get('D');
      n |= qn << b;
    }
    return n;
  };
  /** Check the equations against the state table: returns the number of (state, input) rows that disagree. */
  F.verify = function (sy) {
    let bad = 0;
    sy.rows.forEach((r) => {
      if (F.nextCode(sy, r.code, r.i) !== r.ncode) bad++;
      sy.funcs.filter((f) => f.kind === 'out').forEach((f) => {
        const x = sy.m.kind === 'moore' ? r.code : (r.code << sy.nIn) | r.i;
        if (F.evalFunc(f, x) !== r.o[f.out]) bad++;
      });
    });
    return bad;
  };
  /** Plain-text version of a tex expression (Q_1\overline{x} → Q1·x̄ style): Q1 x'. */
  F.plain = (tex) => String(tex).replace(/\\,/g, '').replace(/\\overline\{([^}]*)\}/g, "$1'").replace(/[{}_]/g, '');

  /* ================================================================== geometry */
  /** The geometry EL.draw.transition uses, so a token can travel along the drawn arrow. */
  F.edgeGeom = function (a, b, o = {}) {
    const size = o.size || 12;
    if (a === b || (a.x === b.x && a.y === b.y)) {
      const ang = o.loop == null ? -Math.PI / 2 : o.loop;
      const s0 = ang - 0.42, s1 = ang + 0.42;
      const p0 = [a.x + Math.cos(s0) * a.r, a.y + Math.sin(s0) * a.r];
      const p3 = [a.x + Math.cos(s1) * a.r, a.y + Math.sin(s1) * a.r];
      const k = a.r * 2.7;
      const c1 = [a.x + Math.cos(ang - 0.62) * k, a.y + Math.sin(ang - 0.62) * k];
      const c2 = [a.x + Math.cos(ang + 0.62) * k, a.y + Math.sin(ang + 0.62) * k];
      const apex = (2 * a.r * Math.cos(0.42) + 6 * k * Math.cos(0.62)) / 8;
      const far = apex + size * 0.75 + 2;
      const dir = Math.atan2(p3[1] - c2[1], p3[0] - c2[0]);
      return { type: 'loop', p0, c1, c2, p3, tip: p3, dir, lx: a.x + Math.cos(ang) * far, ly: a.y + Math.sin(ang) * far };
    }
    const dx = b.x - a.x, dy = b.y - a.y;
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    const bend = o.bend || 0;
    const c = [(a.x + b.x) / 2 + nx * bend * L, (a.y + b.y) / 2 + ny * bend * L];
    const aa = Math.atan2(c[1] - a.y, c[0] - a.x), ab = Math.atan2(c[1] - b.y, c[0] - b.x);
    const p0 = [a.x + Math.cos(aa) * a.r, a.y + Math.sin(aa) * a.r];
    const p2 = [b.x + Math.cos(ab) * b.r, b.y + Math.sin(ab) * b.r];
    const dir = Math.atan2(p2[1] - c[1], p2[0] - c[0]);
    const end = [p2[0] - Math.cos(dir) * 9 * 0.8, p2[1] - Math.sin(dir) * 9 * 0.8];
    const mx = 0.25 * p0[0] + 0.5 * c[0] + 0.25 * p2[0], my = 0.25 * p0[1] + 0.5 * c[1] + 0.25 * p2[1];
    const side = bend ? Math.sign(bend) : o.labelSide || 1;
    const off = size * 0.9 + 4;
    return { type: bend ? 'quad' : 'line', p0, c, p2, end, tip: p2, dir, lx: mx + nx * off * side, ly: my + ny * off * side };
  };
  /** Point at fraction t (0..1) along an edge geometry. */
  F.edgeAt = function (G, t) {
    const u = 1 - t;
    if (G.type === 'loop') {
      const f = (k) => u * u * u * G.p0[k] + 3 * u * u * t * G.c1[k] + 3 * u * t * t * G.c2[k] + t * t * t * G.p3[k];
      return [f(0), f(1)];
    }
    if (G.type === 'quad') {
      const f = (k) => u * u * G.p0[k] + 2 * u * t * G.c[k] + t * t * G.p2[k];
      return [f(0), f(1)];
    }
    return [G.p0[0] + (G.p2[0] - G.p0[0]) * t, G.p0[1] + (G.p2[1] - G.p0[1]) * t];
  };

  /**
   * Automatic layout for a detector-like machine: states in a row, forward edges straight
   * (curved up when a back edge runs beside them), back edges curved below, self-loops above.
   * Returns {pos: [[x, y]] in 0..1 units of the box, edges: {key: {bend, loop}}}.
   */
  F.rowLayout = function (m) {
    const pos = [];
    for (let s = 0; s < m.S; s++) pos.push([(s + 0.5) / m.S, 0.42]);
    const edges = {};
    F.edges(m).forEach((e) => {
      const d = e.to - e.from;
      if (d === 0) edges[e.key] = { loop: -Math.PI / 2 };
      else if (d === 1) edges[e.key] = { bend: m.T[e.to].some((r) => r.n === e.from) ? -0.22 : 0, labelSide: -1 };
      else if (d > 1) edges[e.key] = { bend: -0.3 };
      else edges[e.key] = { bend: -(0.24 + 0.09 * (-d - 1)) };
    });
    return { pos, edges };
  };

  /**
   * State diagram on a canvas. L: {pos: [[x, y]] (screen px), r, edges: {key: {bend, loop, labelSide}}, size}
   * o: {active (state), pending: {from, to} (dashed: the transition the next-state logic now selects),
   *     taken: {from, to, t (0..1 token progress)}, outSub (Moore output text), dimOthers, initial}
   * Returns {bubbles, labels}.
   */
  F.diagram = function (g, m, L, o = {}) {
    const t = TH();
    const r = L.r || 24;
    const size = L.size || 12;
    const bubbles = L.pos.map(([x, y]) => ({ x, y, r }));
    const list = F.edges(m);
    const geoms = {};
    list.forEach((e) => {
      const eo = (L.edges && L.edges[e.key]) || {};
      const a = bubbles[e.from], b = bubbles[e.to];
      const isPend = o.pending && o.pending.from === e.from && o.pending.to === e.to;
      const isTaken = o.taken && o.taken.from === e.from && o.taken.to === e.to && o.taken.t < 1;
      const opt = { bend: eo.bend, loop: eo.loop, labelSide: eo.labelSide, size, label: e.label };
      if (isTaken) Object.assign(opt, { active: true });
      else if (isPend) Object.assign(opt, { color: t.warn, dash: [6, 4], width: 2.6, labelColor: t.warn });
      else if (o.dimEdges) opt.dim = true;
      D.transition(g, a, b, opt);
      geoms[e.key] = F.edgeGeom(a, b, opt);
    });
    bubbles.forEach((b, s) => {
      const st = m.states[s];
      const sub = m.kind === 'moore' && o.showOut !== false ? (o.outSub ? o.outSub(s) : m.outputs.map((n, k) => n + '=' + st.out[k]).join(' ')) : null;
      D.state(g, b.x, b.y, {
        r, label: st.name, sub, active: o.active === s,
        initial: s === (o.initial || 0) ? (L.initial == null ? true : L.initial) : undefined,
        dim: o.dimOthers && o.active !== s, size: L.stateSize,
      });
    });
    if (o.taken && o.taken.t >= 0 && o.taken.t < 1) {
      const G = geoms[o.taken.from + '>' + o.taken.to];
      if (G) {
        const p = F.edgeAt(G, F.ease(o.taken.t));
        g.save();
        g.shadowColor = t.glow;
        g.shadowBlur = 14;
        g.fillStyle = t.glow;
        g.beginPath();
        g.arc(p[0], p[1], 7, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    }
    return { bubbles, geoms };
  };

  /** Push a value into a history only if it changed (K.push does the bookkeeping). */
  F.hist = (v0) => K.hist(v0);
  F.push = (H, t, v, keep = 120) => K.push(H, t, v, keep);

  /* ================================================================== SVG */
  const SV = (F.svg = {});
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  /** Text with _x / _{xx} subscripts and ~X or ~{XY} overbars ('~Q_1' → Q̄₁, '~{Eq}'). */
  SV.rich = function (s) {
    let out = '';
    String(s).replace(/~\{([^}]*)\}|~([A-Za-z])|_\{([^}]*)\}|_(.)|([^_~]+|[_~])/g, (mm, barg, bar, sb, sc, plain) => {
      if (barg != null || bar) out += '<tspan style="text-decoration:overline">' + esc(barg != null ? barg : bar) + '</tspan>';
      else if (sb != null || sc != null) out += '<tspan dy="0.3em" style="font-size:72%">' + esc(sb != null ? sb : sc) + '</tspan><tspan dy="-0.3em">​</tspan>';
      else out += esc(plain);
    });
    return out;
  };
  SV.open = (W, H, label) => '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc(label) + '">';
  /** SVG text. o: {anchor, size, w (weight), mono, col, raw (no _ / ~ parsing: state_idle stays as typed),
   *  pre (keep runs of spaces, for code)}. Mono text never shows ligatures (css/main.css). */
  SV.text = (x, y, s, o = {}) =>
    '<text x="' + x + '" y="' + y + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') +
    ' style="font:' + (o.w || 600) + ' ' + (o.size || 12) + 'px ' + (o.mono ? 'var(--font-mono)' : 'var(--font-body)') + (o.pre ? ';white-space:pre' : '') + ';fill:' + (o.col || 'var(--c-ink)') + '">' + (o.raw ? esc(s) : SV.rich(s)) + '</text>';
  SV.line = (pts, o = {}) =>
    '<polyline points="' + pts.map((p) => p[0] + ',' + p[1]).join(' ') + '" style="fill:none;stroke:' + (o.col || 'var(--c-ink)') +
    ';stroke-width:' + (o.w || 1.8) + ';stroke-linejoin:round' + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>';
  SV.rect = (x, y, w, h, o = {}) =>
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (o.r == null ? 6 : o.r) + '" style="fill:' + (o.fill || 'var(--c-panel)') +
    ';stroke:' + (o.col || 'var(--c-ink)') + ';stroke-width:' + (o.w || 1.8) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>';
  SV.dot = (x, y, o = {}) => '<circle cx="' + x + '" cy="' + y + '" r="' + (o.r || 3.2) + '" style="fill:' + (o.col || 'var(--c-ink)') + '"/>';
  SV.head = (x, y, dir, o = {}) => {
    const hl = o.head || 8;
    const p1 = [x - hl * Math.cos(dir - 0.42), y - hl * Math.sin(dir - 0.42)], p2 = [x - hl * Math.cos(dir + 0.42), y - hl * Math.sin(dir + 0.42)];
    return '<polygon points="' + x + ',' + y + ' ' + p1.join(',') + ' ' + p2.join(',') + '" style="fill:' + (o.col || 'var(--c-ink)') + '"/>';
  };
  /** Polyline ending in an arrowhead. */
  SV.arrow = (pts, o = {}) => {
    const n = pts.length;
    const dir = Math.atan2(pts[n - 1][1] - pts[n - 2][1], pts[n - 1][0] - pts[n - 2][0]);
    const hl = o.head || 8;
    const end = [pts[n - 1][0] - Math.cos(dir) * hl * 0.7, pts[n - 1][1] - Math.sin(dir) * hl * 0.7];
    return SV.line(pts.slice(0, n - 1).concat([end]), o) + SV.head(pts[n - 1][0], pts[n - 1][1], dir, o);
  };

  /**
   * State diagram. spec: {W, H, label, r, size, states: [{x, y, label, sub, initial (true | angle), double, col}],
   *   edges: [{a, b, label, bend, loop, labelSide, col, dash}]}
   */
  SV.diagram = function (spec, inner) {
    const r0 = spec.r || 26;
    const size = spec.size || 12;
    let s = inner ? '' : SV.open(spec.W, spec.H, spec.label || 'State diagram');
    const B = spec.states.map((st) => ({ x: st.x, y: st.y, r: st.r || r0 }));
    (spec.edges || []).forEach((e) => {
      const a = B[e.a], b = B[e.b];
      const G = F.edgeGeom(a, b, { bend: e.bend, loop: e.loop, labelSide: e.labelSide, size });
      const col = e.col || 'var(--c-muted)';
      const st = ' style="fill:none;stroke:' + col + ';stroke-width:' + (e.w || 1.8) + (e.dash ? ';stroke-dasharray:' + e.dash : '') + '"';
      if (G.type === 'loop') s += '<path d="M' + G.p0.map(f1) + ' C' + G.c1.map(f1) + ' ' + G.c2.map(f1) + ' ' + G.p3.map(f1) + '"' + st + '/>';
      else if (G.type === 'quad') s += '<path d="M' + G.p0.map(f1) + ' Q' + G.c.map(f1) + ' ' + G.end.map(f1) + '"' + st + '/>';
      else s += '<path d="M' + G.p0.map(f1) + ' L' + G.end.map(f1) + '"' + st + '/>';
      s += SV.head(f1(G.tip[0]), f1(G.tip[1]), G.dir, { col, head: 9 });
      if (e.label != null && e.label !== '') {
        const lx = e.lx != null ? e.lx : G.lx, ly = e.ly != null ? e.ly : G.ly;
        const w = String(e.label).replace(/[~_{}]/g, '').length * size * 0.62 + 6;
        s += '<rect x="' + f1(lx - w / 2) + '" y="' + f1(ly - size * 0.72) + '" width="' + f1(w) + '" height="' + f1(size * 1.4) + '" rx="3" style="fill:var(--c-sim-bg)"/>';
        s += SV.text(f1(lx), f1(ly + size * 0.36), e.label, { anchor: 'middle', size, mono: true, col: e.labelCol || 'var(--c-ink)', w: 600 });
      }
    });
    spec.states.forEach((st, k) => {
      const b = B[k];
      const col = st.col || 'var(--c-ink)';
      s += '<circle cx="' + b.x + '" cy="' + b.y + '" r="' + b.r + '" style="fill:' + (st.fill || 'var(--c-panel)') + ';stroke:' + col + ';stroke-width:' + (st.bold ? 2.8 : 2) + '"/>';
      if (st.double) s += '<circle cx="' + b.x + '" cy="' + b.y + '" r="' + (b.r - 5) + '" style="fill:none;stroke:' + col + ';stroke-width:1.6"/>';
      if (st.initial != null && st.initial !== false) {
        const a = st.initial === true ? Math.PI : st.initial;
        const L = Math.max(18, b.r * 0.9);
        s += SV.arrow([[f1(b.x + Math.cos(a) * (b.r + L)), f1(b.y + Math.sin(a) * (b.r + L))], [f1(b.x + Math.cos(a) * (b.r + 1)), f1(b.y + Math.sin(a) * (b.r + 1))]], { col, w: 2 });
      }
      const fs = st.size || Math.max(11, Math.min(15, b.r * 0.52));
      if (st.label != null) s += SV.text(b.x, f1(st.sub != null ? b.y - fs * 0.1 : b.y + fs * 0.36), st.label, { anchor: 'middle', size: fs, w: 700, col });
      if (st.sub != null) s += SV.text(b.x, f1(b.y + fs * 1.05), st.sub, { anchor: 'middle', size: fs * 0.8, mono: true, w: 500, col: 'var(--c-muted)' });
    });
    return inner ? s : s + '</svg>';
  };
  const f1 = (v) => Math.round(v * 10) / 10;
  F.f1 = f1;

  /* ---------------------------------------------------------- ASM chart boxes */
  /** State box centered at (cx, top). name outside top-left, optional code top-right. Returns {svg, top, bot, l, r, cx}. */
  SV.asmState = function (cx, top, w, h, name, lines, o = {}) {
    const x = cx - w / 2;
    let s = SV.rect(x, top, w, h, { r: 2, fill: o.fill || 'var(--c-panel)', col: o.col || 'var(--c-ink)', w: o.bold ? 2.6 : 1.8 });
    s += SV.text(x - 2, top - 6, name, { size: 12, w: 700, col: o.nameCol || 'var(--c-digital)' });
    if (o.code) s += SV.text(x + w + 2, top - 6, o.code, { anchor: 'end', size: 11, mono: true, w: 500, col: 'var(--c-muted)' });
    (lines || []).forEach((ln, k) => {
      s += SV.text(cx, f1(top + h / 2 + 4.5 + (k - (lines.length - 1) / 2) * 15), ln, { anchor: 'middle', size: 12.5, w: 600, mono: !!o.mono });
    });
    return { svg: s, top, bot: top + h, l: x, r: x + w, cx };
  };
  /** Decision diamond centered at (cx, cy). Returns exits {top, bot, l, r}. */
  SV.asmDecision = function (cx, cy, w, h, cond, o = {}) {
    let s = '<polygon points="' + cx + ',' + (cy - h / 2) + ' ' + (cx + w / 2) + ',' + cy + ' ' + cx + ',' + (cy + h / 2) + ' ' + (cx - w / 2) + ',' + cy + '" style="fill:' + (o.fill || 'var(--c-panel)') + ';stroke:' + (o.col || 'var(--c-ink)') + ';stroke-width:' + (o.bold ? 2.6 : 1.8) + '"/>';
    s += SV.text(cx, cy + 4.5, cond, { anchor: 'middle', size: 12.5, w: 700, mono: true });
    return { svg: s, top: [cx, cy - h / 2], bot: [cx, cy + h / 2], l: [cx - w / 2, cy], r: [cx + w / 2, cy] };
  };
  /** Conditional output box (rounded ends) centered at (cx, cy). */
  SV.asmCond = function (cx, cy, w, h, lines, o = {}) {
    let s = SV.rect(cx - w / 2, cy - h / 2, w, h, { r: h / 2, fill: o.fill || 'var(--c-panel)', col: o.col || 'var(--c-ink)', w: o.bold ? 2.6 : 1.8 });
    (lines || []).forEach((ln, k) => {
      s += SV.text(cx, f1(cy + 4.5 + (k - (lines.length - 1) / 2) * 15), ln, { anchor: 'middle', size: 12.5, w: 600, mono: !!o.mono });
    });
    return { svg: s, top: [cx, cy - h / 2], bot: [cx, cy + h / 2], l: [cx - w / 2, cy], r: [cx + w / 2, cy] };
  };

  /* ---------------------------------------------------------- gates and flip-flops */
  /** Gate pointing right in the box (x, y, w, h): AND, OR, NAND, NOR, XOR, NOT. Returns {svg, ins, out}. */
  SV.gate = (type, x, y, w, h, o = {}) => EL.regKit.svg.gate(type, x, y, w, h, o);
  /** D / JK / T flip-flop box. pins: ['D'] or ['J', 'K'] or ['T']. Returns {svg, ins: [[x, y]], clk, q, qn}. */
  SV.ff = function (x, y, w, h, pins, o = {}) {
    let s = SV.rect(x, y, w, h, { r: 5 });
    const ins = pins.map((p, k) => {
      const yy = f1(y + (h * (k + 1)) / (pins.length + 2));
      s += SV.text(x + 6, yy + 4, p, { size: 11.5, w: 700 });
      return [x, yy];
    });
    const yc = f1(y + h - h / (pins.length + 2) * 0.9);
    s += SV.line([[x, yc - 6], [x + 8, yc], [x, yc + 6]], { w: 1.5 });
    s += SV.text(x + w - 5, f1(y + h * 0.3 + 4), 'Q', { anchor: 'end', size: 11.5, w: 700 });
    if (o.name) s += SV.text(x + w / 2, y - 6, o.name, { anchor: 'middle', size: 11.5, w: 700, col: 'var(--c-muted)' });
    return { svg: s, ins, clk: [x, yc], q: [x + w, f1(y + h * 0.3)] };
  };

  /* ---------------------------------------------------------- timing diagram */
  /**
   * Timing diagram. spec: {W, x0, P (px per clock period), t1 (periods shown), top, rowH, label,
   *   edges: [k...] (dashed lines at rising edges, in periods), size,
   *   rows: [{name, kind: 'clk' | 'bit' | 'bus', ch: [[t, v], ...] (value v from time t on), col, fmt}] }
   * Returns an SVG string; the height is top + rows × rowH + 8.
   */
  SV.timing = function (spec) {
    const P = spec.P, x0 = spec.x0, t1 = spec.t1, rowH = spec.rowH || 36, top = spec.top || 14;
    const size = spec.size || 12;
    const H = top + spec.rows.length * rowH + 8;
    const X = (t) => f1(x0 + t * P);
    let s = SV.open(spec.W, H, spec.label || 'Timing diagram');
    (spec.edges || []).forEach((k) => {
      s += SV.line([[X(k), top - 4], [X(k), H - 6]], { col: 'var(--c-line)', w: 1.2, dash: '4 4' });
    });
    (spec.shade || []).forEach(([a, b, col]) => {
      s += '<rect x="' + X(a) + '" y="' + (top - 4) + '" width="' + f1((b - a) * P) + '" height="' + (H - top - 2) + '" style="fill:' + col + ';opacity:.13"/>';
    });
    spec.rows.forEach((row, r) => {
      const yc = top + r * rowH + rowH / 2;
      const hi = yc - rowH * 0.28, lo = yc + rowH * 0.28;
      const col = row.col || 'var(--c-ink)';
      s += SV.text(8, f1(yc + size * 0.36), row.name, { size, w: 700, col: row.nameCol || 'var(--c-ink)' });
      let ch = row.ch;
      if (row.kind === 'clk') {
        ch = [[0, 0]];
        for (let k = 1; k <= Math.ceil(t1); k++) ch.push([k, 1], [k + 0.5, 0]);
        ch = ch.filter(([t]) => t <= t1);
      }
      if (row.kind === 'bus') {
        for (let i = 0; i < ch.length; i++) {
          const a = ch[i][0], b = i + 1 < ch.length ? ch[i + 1][0] : t1;
          const xa = X(a), xb = X(b), sl = Math.min(4, (xb - xa) / 3);
          const first = i === 0 && a <= 0, last = b >= t1;
          const pts = [];
          pts.push([first ? xa : xa + sl, hi], [last ? xb : xb - sl, hi]);
          if (!last) pts.push([xb, yc]);
          pts.push([last ? xb : xb - sl, lo], [first ? xa : xa + sl, lo]);
          if (!first) pts.push([xa, yc]);
          s += '<polygon points="' + pts.map((p) => p.join(',')).join(' ') + '" style="fill:' + (row.fill ? row.fill(ch[i][1]) : 'none') + ';stroke:' + col + ';stroke-width:1.6;stroke-linejoin:round"/>';
          const txt = row.fmt ? row.fmt(ch[i][1]) : String(ch[i][1]);
          if (txt !== '') s += SV.text(f1((xa + xb) / 2), f1(yc + size * 0.34), txt, { anchor: 'middle', size: size - 1, mono: true, w: 600, col });
        }
      } else {
        const pts = [];
        ch.forEach(([t, v], i) => {
          const y = v ? hi : lo;
          if (i === 0) pts.push([X(Math.max(0, t)), y]);
          else pts.push([X(t), pts[pts.length - 1][1]], [X(t), y]);
        });
        pts.push([X(t1), pts[pts.length - 1][1]]);
        s += SV.line(pts, { col, w: 2 });
      }
    });
    (spec.marks || []).forEach((mk) => {
      s += SV.text(X(mk.t), mk.y, mk.text, { anchor: 'middle', size: mk.size || 10.5, w: 600, col: mk.col || 'var(--c-muted)' });
    });
    return s + '</svg>';
  };

  /* ---------------------------------------------------------- Karnaugh map */
  /**
   * K-map with named axes (2–4 variables; names MSB first) and loops that may wrap around.
   * values: array (index = minterm) of 1, 0, 'X'. groups: DL.minimize terms (with .v, .m).
   * Returns an SVG string. o: {title, colors}
   */
  SV.kmap = function (nv, names, values, groups, o = {}) {
    const G = [0, 1, 3, 2];
    const rowsV = nv === 2 ? 1 : nv === 3 ? 1 : 2;
    const colsV = nv - rowsV;
    const R = 1 << rowsV, C = 1 << colsV;
    const cs = 36;
    const x0 = 64, y0 = o.title ? 60 : 44;
    const W = x0 + C * cs + 16, H = y0 + R * cs + 12;
    const rowName = names.slice(0, rowsV).map((n) => n.replace(/_\{?(\w+)\}?/, '_$1')).join('');
    const colName = names.slice(rowsV).map((n) => n.replace(/_\{?(\w+)\}?/, '_$1')).join('');
    const rc = (r) => F.bin(rowsV === 1 ? r : G[r], rowsV);
    const cc = (c) => F.bin(colsV === 1 ? c : G[c], colsV);
    const mt = (r, c) => ((rowsV === 1 ? r : G[r]) << colsV) | (colsV === 1 ? c : G[c]);
    let s = SV.open(W, H, o.label || 'Karnaugh map');
    if (o.title) s += SV.text(x0 + (C * cs) / 2, 18, o.title, { anchor: 'middle', size: 13.5, w: 700, col: 'var(--c-digital)' });
    s += SV.line([[x0 - 44, y0 - 34], [x0, y0]], { col: 'var(--c-muted)', w: 1 });
    s += SV.text(x0 - 4, y0 - 24, colName, { anchor: 'end', size: 11.5, w: 700 });
    s += SV.text(x0 - 30, y0 - 2, rowName, { anchor: 'middle', size: 11.5, w: 700 });
    for (let c = 0; c < C; c++) s += SV.text(x0 + c * cs + cs / 2, y0 - 7, cc(c), { anchor: 'middle', size: 11.5, mono: true, w: 500, col: 'var(--c-muted)' });
    for (let r = 0; r < R; r++) {
      s += SV.text(x0 - 8, y0 + r * cs + cs / 2 + 4, rc(r), { anchor: 'end', size: 11.5, mono: true, w: 500, col: 'var(--c-muted)' });
      for (let c = 0; c < C; c++) {
        const m = mt(r, c);
        const v = values[m];
        const txt = v === 'X' ? 'X' : String(v);
        s += '<rect x="' + (x0 + c * cs) + '" y="' + (y0 + r * cs) + '" width="' + cs + '" height="' + cs + '" style="fill:' + (v === 1 ? 'var(--digital-soft, rgba(80,120,255,.14))' : 'transparent') + ';stroke:var(--c-line);stroke-width:1.2"/>';
        s += SV.text(x0 + c * cs + 3, y0 + r * cs + 10, String(m), { size: 8, w: 500, col: 'var(--c-muted)' });
        s += SV.text(x0 + c * cs + cs / 2, y0 + r * cs + cs / 2 + 5.5, txt, { anchor: 'middle', size: 15, mono: true, w: 700, col: v === 1 ? 'var(--c-digital)' : 'var(--c-muted)' });
      }
    }
    s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + C * cs + '" height="' + R * cs + '" style="fill:none;stroke:var(--c-ink);stroke-opacity:.6;stroke-width:1.4"/>';
    // loops
    const cols = o.colors || ['var(--c-accent)', 'var(--c-good)', 'var(--c-warn)', 'var(--c-analog)', 'var(--c-field)', 'var(--c-bad)'];
    s += '<defs><clipPath id="kmclip' + (SV._id = (SV._id || 0) + 1) + '"><rect x="' + (x0 - 1) + '" y="' + (y0 - 1) + '" width="' + (C * cs + 2) + '" height="' + (R * cs + 2) + '"/></clipPath></defs><g clip-path="url(#kmclip' + SV._id + ')">';
    (groups || []).forEach((p, k) => {
      const inRow = (r) => { for (let c = 0; c < C; c++) if (DL.covers(p, mt(r, c))) return true; return false; };
      const inCol = (c) => { for (let r = 0; r < R; r++) if (DL.covers(p, mt(r, c))) return true; return false; };
      const runs = (n, f) => {
        const on = Array.from({ length: n }, (_, i) => f(i));
        if (on.every(Boolean)) return [[0, n - 1]];
        const out = [];
        for (let i = 0; i < n; i++) if (on[i] && !on[(i - 1 + n) % n]) {
          let j = i;
          while (on[(j + 1) % n] && (j + 1) % n !== i) j++;
          out.push([i, j % n]);
        }
        return out;
      };
      const ins = 3 + (k % 3) * 3;
      const col = cols[k % cols.length];
      runs(R, inRow).forEach(([ra, rb]) => runs(C, inCol).forEach(([ca, cb]) => {
        const pieces = [];
        const rr = rb >= ra ? [[ra, rb, 0, 0]] : [[ra, R - 1, 0, 1], [0, rb, 1, 0]];
        const ccs = cb >= ca ? [[ca, cb, 0, 0]] : [[ca, C - 1, 0, 1], [0, cb, 1, 0]];
        rr.forEach(([a, b, openT, openB]) => ccs.forEach(([c1, c2, openL, openR]) => pieces.push([a, b, c1, c2, openT, openB, openL, openR])));
        pieces.forEach(([a, b, c1, c2, oT, oB, oL, oR]) => {
          const xA = x0 + c1 * cs + ins - (oL ? 20 : 0), xB = x0 + (c2 + 1) * cs - ins + (oR ? 20 : 0);
          const yA = y0 + a * cs + ins - (oT ? 20 : 0), yB = y0 + (b + 1) * cs - ins + (oB ? 20 : 0);
          s += '<rect x="' + xA + '" y="' + yA + '" width="' + (xB - xA) + '" height="' + (yB - yA) + '" rx="10" style="fill:none;stroke:' + col + ';stroke-width:2.4"/>';
        });
      }));
    });
    s += '</g>';
    return s + '</svg>';
  };
})();

/* ================================================================ lesson figures (F.fig)
 * Builders for the lesson figures of this folder. They sit on EL.dlogic.svg (content/digital/logic/common.js),
 * EL.blocksFigs (content/digital/blocks/figs.js) and EL.optKit.fig (content/digital/optimise/kit.js), so gates,
 * flip-flops, expressions, maps and timing diagrams look like those of the lessons before this one. Colors are CSS
 * variables only. Everything returns an SVG fragment (place it with X.at) unless it says "whole <svg>".
 * (F.svg above is the older helper set; the simulations of this folder and other folders still use it, so it stays.)
 *   X.G (= EL.dlogic.svg), X.B (= EL.blocksFigs), X.C (color names), X.fig (a whole <svg>), X.at, X.panels,
 *   X.sig (a signal name or a small expression), X.note, X.title, X.callout,
 *   X.diagram (state diagram), X.edgesOf (the arrows of a kit machine, labels from the model), X.crossingRing,
 *   X.asm (ASM chart boxes and flow lines), X.bitsEv / X.wave (waveforms of a kit machine for an input sequence),
 *   X.timing (timing diagram with numbered clock edges), X.kmap (Karnaugh map of a synthesized function),
 *   X.table (a small grid of text)
 */
(function () {
  'use strict';
  const EL = window.EL;
  const F = EL.fsmKit;
  const G = EL.dlogic.svg;
  const B = EL.blocksFigs;
  const O = EL.optKit.fig;
  const DL = EL.dlogic;
  const C = B.C;
  const X = (F.fig = {});
  const r1 = (v) => Math.round(v * 10) / 10;
  X.G = G;
  X.B = B;
  X.C = C;
  /** Background of a figure card: text that sits on a line gets a halo of this color. */
  X.BG = 'var(--c-sim-bg)';
  X.halo = (col, w) => (col || C.ink) + ';paint-order:stroke;stroke:' + X.BG + ';stroke-width:' + (w || 4) + 'px;stroke-linejoin:round';
  /** A whole figure: <svg> with a viewBox, its natural width, role="img" and the aria-label. */
  X.fig = (W, H, label, body) => G.open(Math.ceil(W), Math.ceil(H), label) + body + G.close();
  /** A fragment moved to (x, y). */
  X.at = O.at;
  /** Titled panels side by side, as a whole <svg> (see EL.optKit.fig.panels). */
  X.panels = O.panels;
  X.title = B.title;
  X.note = B.note;
  X.t = B.t;
  /**
   * A signal name or a small expression. (x, y) is the baseline. o: {size (14), anchor, color, plain}
   *   - a register transfer or a comparison (←, <, >), a name with a subscript of several letters (A_{in}), or
   *     anything with o.plain: upright, in the body font ("_" still gives a subscript);
   *   - a Boolean expression (=, +, ·, ⊕) or a name with a one-letter subscript (Q_1): like the formulas of the text,
   *     two sizes up, so that the subscript stays readable;
   *   - otherwise a signal name: single letters like the formulas, words upright; "~" puts a bar over it.
   */
  X.sig = (x, y, t, o = {}) => {
    const str = String(t);
    if (o.plain || /[←<>]/.test(str) || /_\{[A-Za-z]{2,}\}/.test(str)) return G.text(x, y, str, { size: (o.size || 14) + 0.5, weight: o.weight || 700, anchor: o.anchor, color: o.color });
    if (/[=−+·⊕]/.test(str) || /_/.test(str)) return G.fx(x, y, str, { size: (o.size || 14) + 2, anchor: o.anchor, color: o.color });
    return B.name(x, y, str, o);
  };
  /** A note with a thin leader line to the thing it explains. lines: text or [lines]; (x, y) = baseline of the first line; to = [x, y] of the target.
   *  o: {anchor ('start'), color, from: [x, y] (start of the leader; default: beside the text), size (12.5)} */
  X.callout = (x, y, lines, to, o = {}) => {
    const ls = [].concat(lines);
    const size = o.size || 12.5;
    const col = o.color || C.muted;
    let s = '';
    ls.forEach((t, i) => (s += G.text(x, y + i * (size + 3.5), t, { size, weight: 600, color: col, anchor: o.anchor || 'start' })));
    if (to) {
      const from = o.from || [x + (o.anchor === 'end' ? 5 : o.anchor === 'middle' ? 0 : -5), y - size * 0.34];
      s += G.line(from[0], from[1], to[0], to[1], { color: col, width: 1.1 });
      s += '<circle cx="' + r1(to[0]) + '" cy="' + r1(to[1]) + '" r="2.6" style="fill:' + col + '"/>';
    }
    return s;
  };

  /* ---------------------------------------------------------------- state diagrams */
  /**
   * State diagram (a fragment). spec: {r (28), head (arrowhead length, 9), states: [{x, y, label, sub (small text under the name), subColor, r,
   *   initial (true = from the left, or the angle the reset arrow comes from, radians), double (inner ring), tint (color:
   *   soft fill and outline), color (outline and name), dash, size}],
   *   edges: [{a, b (indices of the states), label, bend (bow to the left of the direction of travel, as a fraction of
   *   the length), loop (angle of a self-loop, radians; default up), side (+1 / −1: which side the label sits on),
   *   off (distance of the label from the line, 12), t (position of the label along the arrow, 0.5), dx, dy (nudge),
   *   color, labelColor, width, dash, fx}]}
   * A label with "~" (or an edge with fx: true) is set like the formulas, with bars (~B → B with a bar over it);
   * other labels are monospace.
   */
  X.diagram = function (spec) {
    const r0 = spec.r || 28;
    const hd = spec.head || 9;
    const P = spec.states.map((st) => ({ x: st.x, y: st.y, r: st.r || r0 }));
    let s = '';
    let labels = '';
    (spec.edges || []).forEach((e) => {
      const a = P[e.a];
      const b = P[e.b];
      const col = e.color || C.wire;
      const st = { color: col, width: e.width || 1.8, dash: e.dash };
      const lab = (x, y) => {
        if (e.label == null || e.label === '') return;
        x += e.dx || 0;
        y += e.dy || 0;
        const lc = e.labelColor || e.color || C.ink;
        const str = String(e.label);
        if (e.fx || /[~_]/.test(str)) {
          const w = G.fxW(str, 15) + 6;
          labels += '<rect x="' + r1(x - w / 2) + '" y="' + r1(y - 12) + '" width="' + r1(w) + '" height="22" rx="4" style="fill:' + X.BG + '"/>' + G.fx(x, y + 5, str, { size: 15, anchor: 'middle', color: lc });
        } else labels += G.text(x, y + 4.6, str, { size: 13, weight: 700, mono: true, anchor: 'middle', color: X.halo(lc), raw: true });
      };
      if (e.a === e.b) {
        const r = a.r;
        const ang = e.loop == null ? -Math.PI / 2 : e.loop;
        const p0 = [a.x + Math.cos(ang - 0.44) * r, a.y + Math.sin(ang - 0.44) * r];
        const p3 = [a.x + Math.cos(ang + 0.44) * (r + 5), a.y + Math.sin(ang + 0.44) * (r + 5)];
        const k = r * 2.5;
        const c1 = [a.x + Math.cos(ang - 0.62) * k, a.y + Math.sin(ang - 0.62) * k];
        const c2 = [a.x + Math.cos(ang + 0.62) * k, a.y + Math.sin(ang + 0.62) * k];
        s += G.path('M' + p0.map(r1).join(',') + ' C' + c1.map(r1).join(',') + ' ' + c2.map(r1).join(',') + ' ' + p3.map(r1).join(','), st);
        const tip = [a.x + Math.cos(ang + 0.44) * r, a.y + Math.sin(ang + 0.44) * r];
        s += G.head(tip[0], tip[1], Math.atan2(tip[1] - c2[1], tip[0] - c2[0]), { color: col, head: hd });
        const apex = (2 * r * Math.cos(0.44) + 6 * k * Math.cos(0.62)) / 8 + (e.off == null ? 11 : e.off);
        lab(a.x + Math.cos(ang) * apex, a.y + Math.sin(ang) * apex);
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
      const p0 = [a.x + Math.cos(aa) * a.r, a.y + Math.sin(aa) * a.r];
      const p2 = [b.x + Math.cos(ab) * b.r, b.y + Math.sin(ab) * b.r];
      const dir = Math.atan2(p2[1] - cy, p2[0] - cx);
      const end = [p2[0] - Math.cos(dir) * 6, p2[1] - Math.sin(dir) * 6];
      s += G.path('M' + p0.map(r1).join(',') + (bend ? ' Q' + r1(cx) + ',' + r1(cy) + ' ' : ' L') + end.map(r1).join(','), st);
      s += G.head(p2[0], p2[1], dir, { color: col, head: hd });
      const t = e.t == null ? 0.5 : e.t;
      const mx = (1 - t) * (1 - t) * p0[0] + 2 * t * (1 - t) * cx + t * t * p2[0];
      const my = (1 - t) * (1 - t) * p0[1] + 2 * t * (1 - t) * cy + t * t * p2[1];
      const side = e.side || (bend ? Math.sign(bend) : -1);
      const off = e.off == null ? (e.fx || /[~_]/.test(String(e.label)) ? 15 : 12) : e.off;
      lab(mx + nx * off * side, my + ny * off * side);
    });
    s += labels;
    spec.states.forEach((p, k) => {
      const r = P[k].r;
      const col = p.color || C.ink;
      s += G.circle(r1(p.x), r1(p.y), r, { fill: C.panel, color: col, width: 2, dash: p.dash });
      if (p.tint) s += '<circle cx="' + r1(p.x) + '" cy="' + r1(p.y) + '" r="' + r + '" style="fill:' + p.tint + ';fill-opacity:.16;stroke:' + p.tint + ';stroke-width:2.4"/>';
      if (p.double) s += G.circle(r1(p.x), r1(p.y), r - 4.5, { fill: 'none', color: p.tint || col, width: 1.5 });
      if (p.initial != null && p.initial !== false) {
        const ang = p.initial === true ? Math.PI : p.initial;
        s += G.arrow(p.x + Math.cos(ang) * (r + 26), p.y + Math.sin(ang) * (r + 26), p.x + Math.cos(ang) * (r + 2), p.y + Math.sin(ang) * (r + 2), { color: C.ink, width: 2 });
      }
      const tc = p.textColor || p.tint || col;
      if (p.label != null && p.label !== '') s += G.text(p.x, p.y + (p.sub != null ? -1.5 : 5.4), p.label, { anchor: 'middle', size: p.size || 15, weight: 700, color: tc, raw: true });
      if (p.sub != null) s += G.text(p.x, p.y + 14, p.sub, { anchor: 'middle', size: 12, weight: 600, mono: true, color: p.subColor || C.muted, raw: true });
    });
    return s;
  };
  /**
   * The arrows of a kit machine (F.machine / F.detector / F.presets) for X.diagram: one per (from, to) pair, with the
   * label computed from the model. hints: {'from>to': {bend, loop, side, off, t, dx, dy, color, labelColor, label}}.
   */
  X.edgesOf = function (m, hints = {}) {
    return F.edges(m).map((e) => {
      let label = e.label;
      if (m.labels && m.labels[e.key] != null) label = String(label).replace(/([A-Za-z])̄/g, '~$1');
      return Object.assign({ a: e.from, b: e.to, label, fx: !!m.labels }, hints[e.key] || {});
    });
  };

  /**
   * The crosswalk controller (F.presets.crossing) as a ring of four states (a fragment, about 340 × 290).
   * o: {codes: [code per state] (written under the names instead of the outputs), plain (true: no input labels and no
   *     self-loops; the steps that change both code bits are marked)}
   */
  X.crossingRing = function (o = {}) {
    const m = F.presets.crossing();
    const pos = [[100, 96], [250, 96], [250, 226], [100, 226]];
    const outs = m.states.map((st) => m.outputs.filter((nm, k) => st.out[k]).join(' '));
    let edges = X.edgesOf(m, { '0>0': { loop: -Math.PI / 2 }, '2>2': { loop: 0, off: 14 } });
    if (o.plain) {
      edges = edges.filter((e) => e.a !== e.b).map((e) => {
        const two = (o.codes[e.a] ^ o.codes[e.b]) === 3;
        return { a: e.a, b: e.b, label: two ? 'both bits' : '', off: 46, color: two ? C.bad : C.wire, labelColor: C.bad, width: two ? 2.6 : 1.8 };
      });
    }
    return X.diagram({
      r: 31,
      states: m.states.map((st, k) => ({
        x: pos[k][0], y: pos[k][1], label: st.name, sub: o.codes ? F.bin(o.codes[k], 2) : outs[k], subColor: o.codes ? C.acc : undefined,
        initial: k === 0 && !o.plain ? Math.PI : undefined, tint: !o.codes && k === 2 ? C.good : undefined,
      })),
      edges,
    });
  };

  /* ---------------------------------------------------------------- ASM charts */
  const A = (X.asm = {});
  /** State box: its top edge is centered at (cx, top). o: {w (120), h (40), name (outside, top left), code (outside, top
   *  right), lines: [outputs…], color (outline), tint (soft fill), nameColor}. Returns {svg, top, bot, l, r: [x, y], cx, w, h}. */
  A.state = function (cx, top, o = {}) {
    const w = o.w || 120;
    const h = o.h || 40;
    const x = cx - w / 2;
    let s = G.rect(x, top, w, h, { rx: 3, fill: C.panel, color: o.color || C.ink, width: o.color ? 2.4 : 2 });
    if (o.tint) s += '<rect x="' + r1(x) + '" y="' + r1(top) + '" width="' + w + '" height="' + h + '" rx="3" style="fill:' + o.tint + ';fill-opacity:.14;stroke:none"/>';
    if (o.name) s += G.text(x, top - 7, o.name, { size: 13, weight: 700, color: o.nameColor || C.dig, raw: true });
    if (o.code) s += G.text(x + w, top - 7, o.code, { size: 12, weight: 600, mono: true, anchor: 'end', color: C.muted, raw: true });
    const ls = o.lines || [];
    ls.forEach((ln, k) => (s += X.sig(cx, top + h / 2 + 5 + (k - (ls.length - 1) / 2) * 17, ln, { anchor: 'middle', size: 14, color: o.textColor })));
    return { svg: s, top: [cx, top], bot: [cx, top + h], l: [x, top + h / 2], r: [x + w, top + h / 2], cx, w, h };
  };
  /** Decision box (diamond) centered at (cx, cy). o: {w (96), h (48), color, tint, plain (the condition upright)}. Returns {svg, top, bot, l, r}. */
  A.dec = function (cx, cy, cond, o = {}) {
    const w = o.w || 96;
    const h = o.h || 48;
    const pts = cx + ',' + r1(cy - h / 2) + ' ' + r1(cx + w / 2) + ',' + cy + ' ' + cx + ',' + r1(cy + h / 2) + ' ' + r1(cx - w / 2) + ',' + cy;
    let s = '<polygon points="' + pts + '" style="fill:' + C.panel + ';stroke:' + (o.color || C.ink) + ';stroke-width:' + (o.color ? 2.4 : 2) + ';stroke-linejoin:round"/>';
    if (o.tint) s += '<polygon points="' + pts + '" style="fill:' + o.tint + ';fill-opacity:.14;stroke:none"/>';
    s += X.sig(cx, cy + 5, cond, { anchor: 'middle', size: 14, color: o.textColor, plain: o.plain });
    return { svg: s, top: [cx, cy - h / 2], bot: [cx, cy + h / 2], l: [cx - w / 2, cy], r: [cx + w / 2, cy], cx, cy, w, h };
  };
  /** Conditional output box (rounded ends) centered at (cx, cy). o: {w (110), h (34), color, tint}. Returns {svg, top, bot, l, r}. */
  A.cond = function (cx, cy, lines, o = {}) {
    const ls = [].concat(lines || []);
    const w = o.w || 110;
    const h = o.h || (ls.length > 1 ? 46 : 34);
    let s = G.rect(cx - w / 2, cy - h / 2, w, h, { rx: Math.min(h / 2, 17), fill: C.panel, color: o.color || C.ink, width: o.color ? 2.4 : 2 });
    if (o.tint) s += '<rect x="' + r1(cx - w / 2) + '" y="' + r1(cy - h / 2) + '" width="' + w + '" height="' + h + '" rx="' + Math.min(h / 2, 17) + '" style="fill:' + o.tint + ';fill-opacity:.14;stroke:none"/>';
    ls.forEach((ln, k) => (s += X.sig(cx, cy + 5 + (k - (ls.length - 1) / 2) * 18, ln, { anchor: 'middle', size: 14, color: o.textColor })));
    return { svg: s, top: [cx, cy - h / 2], bot: [cx, cy + h / 2], l: [cx - w / 2, cy], r: [cx + w / 2, cy], cx, cy, w, h };
  };
  /** Flow line through the points, ending in an arrowhead (o.head === false: a plain line). o: {color, width, dash} */
  A.flow = function (pts, o = {}) {
    const col = o.color || C.ink;
    const n = pts.length;
    if (o.head === false) return G.wire(pts, { color: col, width: o.width || 1.8, dash: o.dash });
    const a = Math.atan2(pts[n - 1][1] - pts[n - 2][1], pts[n - 1][0] - pts[n - 2][0]);
    const end = [pts[n - 1][0] - Math.cos(a) * 5.5, pts[n - 1][1] - Math.sin(a) * 5.5];
    return G.wire(pts.slice(0, n - 1).concat([end]), { color: col, width: o.width || 1.8, dash: o.dash }) + G.head(pts[n - 1][0], pts[n - 1][1], a, { color: col, head: 8.5 });
  };
  A.line = (pts, o = {}) => A.flow(pts, Object.assign({ head: false }, o));
  A.dot = (x, y, o = {}) => G.dot(x, y, { r: 3.4, color: o.color || C.ink });
  /** The 0 or 1 written at an exit of a decision box. */
  A.exit = (x, y, t, o = {}) => G.text(x, y, t, { size: 13, weight: 700, mono: true, anchor: o.anchor || 'middle', color: o.color || C.muted, raw: true });

  /* ---------------------------------------------------------------- waveforms from a kit machine */
  /** Events of an input that is one bit per clock cycle: bit i is there from i + dx to i + 1 + dx, so the rising edge
   *  number i + 1 (at t = i + 1) samples it. → [[t, v]…] */
  X.bitsEv = (bits, dx = 0.14) => B.slots(bits, { t0: dx });
  /**
   * Run a one-input kit machine against an input waveform. xev: [[t, v]…] (the first event sets the starting level);
   * rising clock edges are at t = 1 … n. The register changes dq after an edge; the output follows the state (Moore) or
   * the state and the input (Mealy) after the delay dz.
   * o: {s0 (0), dq (0.07), dz (0.05), T (n + 0.6)}
   * Returns {st: [[t, state]…], z: [[t, v]…] (the first output), outs: [events of each output], bus(o) (one box per clock cycle with the state name, for X.timing), seq: [state in cycle 0…n], T}.
   */
  X.wave = function (m, xev, n, o = {}) {
    const dq = o.dq == null ? 0.07 : o.dq;
    const dz = o.dz == null ? 0.05 : o.dz;
    const T = o.T || n + 0.6;
    const at = (ev, t) => {
      let v = ev[0][1];
      ev.forEach(([tt, vv]) => {
        if (tt <= t) v = vv;
      });
      return v;
    };
    let s = o.s0 || 0;
    const st = [[0, s]];
    const seq = [s];
    for (let k = 1; k <= n; k++) {
      s = m.step(s, at(xev, k - 1e-6)).n;
      st.push([k + dq, s]);
      seq.push(s);
    }
    const times = Array.from(new Set(st.map((e) => e[0]).concat(xev.map((e) => e[0])))).sort((p, q) => p - q);
    const outs = m.outputs.map((nm, j) => times.filter((t) => t < T).map((t) => [t === 0 ? 0 : t + dz, m.step(at(st, t), at(xev, t)).o[j]]));
    const z = outs[0];
    const bus = (b = {}) =>
      seq.map((q, k) => {
        const t0 = k === 0 ? 0 : k + dq;
        const t1 = Math.min(T, k + 1 + dq);
        const hot = b.hot ? b.hot(q) : false;
        return [t0, t1, t1 - t0 < 0.45 ? '' : b.fmt ? b.fmt(q) : m.name(q), { color: hot ? b.hotColor || C.acc : b.color || C.ink, stroke: hot ? b.hotColor || C.acc : undefined, size: b.size }];
      });
    return { st, z, outs, bus, seq, T, xev };
  };
  /**
   * Timing diagram with a clock row on top and the rising edges numbered (a fragment). (x, y) = top-left corner of the
   * waveform area (the edge numbers are written above y; the names to the left of x).
   * rows as for EL.blocksFigs.timing, without the clock. o: {n (clock edges), sw (px per clock period), T, rh, amp,
   *   guides (true: a dashed line at every edge), clk ('CLK')}
   * Returns what EL.blocksFigs.timing returns (row 0 is the clock), with svg including the numbers and guides.
   */
  X.timing = function (x, y, rows, o = {}) {
    const n = o.n;
    const T = o.T || n + 0.6;
    const all = [{ name: o.clk || 'CLK', ev: B.clock(n, { p: 1, t0: 1 }).filter((e) => e[0] <= T), color: C.muted, width: 1.8 }].concat(rows);
    const tm = B.timing(x, y, all, { sw: o.sw || 60, T, rh: o.rh || 36, amp: o.amp || 18, nameSize: o.nameSize });
    let s = '';
    for (let k = 1; k <= n; k++) {
      if (o.guides !== false) s += tm.guide(k, 0, all.length - 1, { color: C.line, dash: '4 4' });
      s += G.text(tm.X(k), y - 4, String(k), { size: 12, weight: 700, anchor: 'middle', color: C.muted, raw: true });
    }
    tm.svg = s + tm.svg;
    return tm;
  };

  /* ---------------------------------------------------------------- Karnaugh maps */
  /** A synthesized function as an expression for S.fx: 'D_1 = Q_0x + Q_1~{Q_0}~x'. */
  X.fx = (f) => f.tex.replace(/_(\w)/, '_$1') + ' = ' + F.richExpr(f).replace(/~([A-Za-z])(_\{[^}]*\}|_.)?/g, (mm, a, b) => '~{' + a + (b || '') + '}');
  /**
   * Karnaugh map of a function of F.synth (or {nv, names, values, terms, tex}) with its groups looped and the
   * minimal expression above it (a fragment drawn from (0, 0)). The variable names of the axes are set like the formulas
   * of the text. o: {cs (44), colors, title (false = no expression)}
   * Returns {svg, W, H}.
   */
  X.kmap = function (f, o = {}) {
    const cs = o.cs || 44;
    const cols = o.colors || [C.acc, C.good, C.warn, C.ana];
    const names = f.names.map((nm) => nm.replace(/_\{?(\w+)\}?/, (mm, d) => F.sub(d)));
    const loops = (f.terms || []).map((p, k) => {
      const cells = [];
      for (let x = 0; x < 1 << f.nv; x++) if (DL.covers(p, x)) cells.push(x);
      return { cells, color: cols[k % cols.length], ins: 5 + (k % 2) * 3 };
    });
    const th = o.title === false ? 0 : 32;
    const nv = f.nv;
    const rowN = nv === 4 ? 2 : 1;
    const fxn = (list) => list.join('');
    const rowName = fxn(f.names.slice(0, rowN));
    const colName = fxn(f.names.slice(rowN));
    const rw = G.fxW(rowName, 16);
    const left = rw + 10 + (rowN === 2 ? 24 : 14);
    const km = G.kmap(nv, (x) => (f.values[x] === 'X' ? 'X' : String(f.values[x])), { x: left - 8, y: th + 34, cs, loops, axis: false });
    let s = km.svg;
    // axes: the variable names set like the formulas of the text, the codes in Gray order
    const nr = km.h / cs;
    const nc = km.w / cs;
    const code = (k, n) => (n === 4 ? F.bin(DL.GRAY[k], 2) : String(k));
    for (let c = 0; c < nc; c++) s += G.text(km.x0 + c * cs + cs / 2, km.y0 - 7, code(c, nc), { size: 13, mono: true, anchor: 'middle', color: C.muted, raw: true });
    for (let r = 0; r < nr; r++) s += G.text(km.x0 - 8, km.y0 + r * cs + cs / 2 + 4.5, code(r, nr), { size: 13, mono: true, anchor: 'end', color: C.muted, raw: true });
    s += G.fx(km.x0 + km.w / 2, km.y0 - 25, colName, { size: 16, anchor: 'middle' });
    s += G.fx(rw + 4, km.y0 + km.h / 2 + 5.5, rowName, { size: 16, anchor: 'end' });
    const ex = o.title === false ? '' : X.fx(f);
    const ew = ex ? G.fxW(ex, 16) : 0;
    const mapW = km.x0 + km.w + 8;
    const W = Math.max(mapW, ew + 8);
    if (ex) s += G.fx(Math.max(ew / 2 + 4, Math.min(km.x0 + km.w / 2, W - ew / 2 - 4)), 20, ex, { size: 16, anchor: 'middle', color: C.ink });
    return { svg: s, W, H: km.y0 + km.h + 10, km };
  };

  /* ---------------------------------------------------------------- small tables */
  /**
   * A small grid of text (a fragment). (x, y) = top-left corner. o: {cols: [width…], head: [text…], rows: [[cell…]…],
   *   rh (26), size (13), mono (true: cells monospace), hi: {row: color} (tinted rows), cellColor(r, c) → color}
   * A cell is a string or {t, color, weight, fx (true: set with S.fx)}. Returns {svg, W, H, cx(c), cy(r), x(c), rowY(r)}.
   */
  X.table = function (x, y, o) {
    const rh = o.rh || 26;
    const size = o.size || 13;
    const xs = [x];
    o.cols.forEach((w) => xs.push(xs[xs.length - 1] + w));
    const W = xs[xs.length - 1] - x;
    const hh = o.head ? rh : 0;
    const H = hh + o.rows.length * rh;
    const cx = (c) => (xs[c] + xs[c + 1]) / 2;
    const cy = (r) => y + hh + r * rh + rh / 2;
    let s = '';
    Object.keys(o.hi || {}).forEach((r) => (s += B.area(x, y + hh + r * rh, W, rh, o.hi[r], 0.14, 3)));
    if (o.head) {
      o.head.forEach((t, c) => (s += X.sig(cx(c), y + rh / 2 + 4.5, t, { size: size, anchor: 'middle', color: C.muted })));
      s += G.line(x, y + hh, x + W, y + hh, { color: C.ink, width: 1.4 });
    }
    o.rows.forEach((row, r) => {
      if (r) s += G.line(x, y + hh + r * rh, x + W, y + hh + r * rh, { color: C.line, width: 1 });
      row.forEach((c0, c) => {
        const k = typeof c0 === 'object' ? c0 : { t: c0 };
        const col = k.color || (o.cellColor && o.cellColor(r, c)) || C.ink;
        if (k.fx) s += G.fx(cx(c), cy(r) + 5, k.t, { size: size + 1, anchor: 'middle', color: col });
        else s += G.text(cx(c), cy(r) + size * 0.36, k.t, { size, weight: k.weight || 600, mono: o.mono !== false && !k.plain, anchor: 'middle', color: col, raw: true });
      });
    });
    (o.vlines || []).forEach((c) => (s += G.line(xs[c], y + 3, xs[c], y + H - 2, { color: C.line, width: 1 })));
    return { svg: s, W, H, cx, cy, x: (c) => xs[c], rowY: (r) => y + hh + r * rh };
  };
})();
