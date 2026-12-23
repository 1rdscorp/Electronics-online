/* Digital → State machines — lesson: state minimization and state assignment */
(function () {
  'use strict';
  const R = String.raw;
  const O = EL.optKit;
  const FG = O.fig;
  const G = FG.S;
  const L = FG.L;
  const C = FG.C;

  /* ------------------------------------------------------------------ figures */
  const PAIRS = O.MACHINES.pairs;
  const pairsSteps = O.partition(PAIRS);
  const pairsMin = O.merge(PAIRS, pairsSteps[pairsSteps.length - 1].blocks);
  /** The equal-pair detector before and after minimization; the states that merge share a color. */
  function pairsFig(nar) {
    const tint = { B: C.acc, F: C.acc, C: C.ana, E: C.ana };
    const a = FG.machine(PAIRS, 442, 300, {
      r: 27, mx: 54, mxR: 78, my: 44,
      pos: { A: [0, 0.5], B: [0.25, 0.14], C: [0.25, 0.86], D: [0.5, 0.5], E: [0.72, 0], F: [0.72, 1], G: [1, 0.5] },
      hints: { 'C>G': { bend: -0.07, t: 0.16 }, 'B>E': { bend: -0.12 }, 'C>F': { bend: 0.12 }, 'D>E': { t: 0.42 }, 'F>D': { t: 0.42 }, 'E>F': { off: 10 }, 'F>E': { off: 10 } },
      subs: { A: 'start', B: 'saw 0', C: 'saw 1', D: '00', E: '01', F: '10', G: '11' }, loops: { D: -Math.PI / 2, G: 0 }, tint,
    });
    const b = FG.machine(pairsMin, 306, 300, {
      r: 27, mx: 54, mxR: 36, my: 84,
      pos: { A: [0, 0.5], B: [0.5, 0], C: [0.5, 1], D: [1, 0], G: [1, 1] }, hints: { 'D>C': { bend: 0.14, t: 0.26 }, 'G>B': { bend: 0.14, t: 0.26 }, 'B>D': { side: -1 } },
      names: { B: 'BF', C: 'CE' }, subs: { A: 'start', B: 'last 0', C: 'last 1', D: '00', G: '11' }, loops: { D: -Math.PI / 2, G: Math.PI / 2 }, tint,
    });
    return FG.panels(
      [
        { svg: a, w: 442, h: 300, title: 'Written straight from the specification: 7 states' },
        { svg: b, w: 306, h: 300, title: 'After minimization: 5 states', color: C.acc },
      ],
      'Two state diagrams of a detector whose output is 1 when the last two input bits were equal. The first has seven states, one for every history of up to two bits; the second has five, because the states that saw 0 and 10 were merged, and so were the states that saw 1 and 01.',
      { gap: 4, pad: 4, stack: nar }
    );
  }

  /** The one-step test for equivalence: the outputs now, and the pair of next states for each input value. */
  function testFig() {
    const W = 620;
    const H = 300;
    const xs = [84, 300, 506];
    const ya = 100;
    const yb = 208;
    const r = 24;
    let s = G.open(W, H, 'The test for equivalent states. Two states S i and S j are drawn one above the other. Test 1: their outputs must be equal. From each state an arrow labeled 0 leads to its next state for input 0, and an arrow labeled 1 to its next state for input 1. Test 2: the two next states for input 0 must be equivalent. Test 3: the two next states for input 1 must be equivalent.');
    ['the pair', 'next states for w = 0', 'next states for w = 1'].forEach((t, i) => (s += L.note(xs[i], 18, t)));
    const pill = (x, y, t) => G.rect(x - 50, y - 16, 100, 32, { rx: 16, color: C.ink, width: 1.8 }) + G.text(x, y + 5, t, { size: 13.5, weight: 700, anchor: 'middle' });
    [[ya, 'S_i', -1], [yb, 'S_j', 1]].forEach(([y, name, up]) => {
      // input 0: straight; input 1: an arc that clears the first pill
      s += G.arrow(xs[0] + r, y, xs[1] - 50, y, { color: C.wire, width: 1.8, head: 9 });
      s += G.text((xs[0] + r + xs[1] - 50) / 2, y - 7, '0', { size: 13, weight: 700, mono: true, anchor: 'middle', raw: true });
      const x1 = xs[0] + r * Math.cos(0.5);
      const y1 = y + up * r * Math.sin(0.5);
      const x2 = xs[2] - 50 + 6;
      const y2 = y + up * 13;
      const cx = (x1 + x2) / 2;
      const cy = y + up * 78;
      s += G.path('M' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' Q' + cx.toFixed(1) + ',' + cy + ' ' + x2.toFixed(1) + ',' + y2, { color: C.wire, width: 1.8 });
      s += G.head(x2 + 3, y2 + up * -2, Math.atan2(y2 - cy, x2 - cx), { color: C.wire, head: 9 });
      s += G.text(cx, y + up * 53 + 4.5, '1', { size: 13, weight: 700, mono: true, anchor: 'middle', raw: true });
      s += G.circle(xs[0], y, r, { width: 2 }) + G.text(xs[0], y + 5.4, name, { size: 15, weight: 700, anchor: 'middle' });
      s += pill(xs[1], y, 'N(' + name + ', 0)') + pill(xs[2], y, 'N(' + name + ', 1)');
    });
    [['1', 'same output?', r], ['2', 'equivalent?', 16], ['3', 'equivalent?', 16]].forEach(([n, t, d], i) => {
      s += G.arrow(xs[i], ya + d + 3, xs[i], yb - d - 3, { color: C.acc, width: 2, both: true, head: 8, dash: i ? '5 4' : undefined });
      s += G.circle(xs[i] + 22, (ya + yb) / 2, 10, { color: C.acc, width: 1.6, fill: 'none' }) + G.text(xs[i] + 22, (ya + yb) / 2 + 4.6, n, { size: 13, weight: 700, anchor: 'middle', color: C.acc });
      s += G.text(xs[i] + 37, (ya + yb) / 2 + 4.6, t, { size: 13, weight: 700, color: C.acc });
    });
    s += L.note(W / 2, H - 8, 'All three must hold. Tests 2 and 3 ask the same question about another pair of states.');
    return s + G.close();
  }

  /* machine M */
  const M7 = O.MACHINES.m7;
  const m7Steps = O.partition(M7);
  const m7Min = O.merge(M7, m7Steps[m7Steps.length - 1].blocks);
  const IMP = O.implication(M7);

  /** The partitions P1 … P4 of machine M as a tree of blocks, and the minimal machine they give. */
  function partFig() {
    const rows = m7Steps.slice(0, -1).map((st) => st.blocks);
    const bw = (b) => 18 * b.length + 18;
    const bh = 30;
    const gap = 16;
    const x0 = 46;
    const ys = rows.map((_, i) => 26 + i * 62);
    // the blocks of the last row stand side by side; every earlier block is centered over the blocks it splits into
    const box = [];
    let x = x0;
    box[rows.length - 1] = rows[rows.length - 1].map((b) => {
      const q = { b, x, w: bw(b) };
      x += q.w + gap;
      return q;
    });
    for (let i = rows.length - 2; i >= 0; i--) {
      box[i] = rows[i].map((b) => {
        const kids = box[i + 1].filter((k) => b.includes(k.b[0]));
        const mid = (kids[0].x + kids[kids.length - 1].x + kids[kids.length - 1].w) / 2;
        kids.forEach((k) => (k.from = b));
        return { b, x: mid - bw(b) / 2, w: bw(b), kids };
      });
    }
    let s = '';
    const why = [['all states in one block'], ['split by the output z'], ['A, D → (1, 1)', 'C, F → (2, 1)'], ['B → (3, 2)', 'E, G → (3, 1)']];
    const xr = x + 4;
    rows.forEach((row, i) => {
      s += G.text(x0 - 12, ys[i] + bh / 2 + 5, 'P_' + (i + 1), { size: 14, weight: 700, anchor: 'end' });
      box[i].forEach((q) => {
        const split = q.kids && q.kids.length > 1;
        (q.kids || []).forEach((k) => (s += G.line(q.x + q.w / 2, ys[i] + bh, k.x + k.w / 2, ys[i + 1], { color: split ? C.acc : C.line, width: split ? 2 : 1.6 })));
        const fresh = i && q.from && q.from.length !== q.b.length;
        s += G.rect(q.x, ys[i], q.w, bh, { rx: 8, color: fresh ? C.acc : C.ink, width: 1.8 });
        s += G.text(q.x + q.w / 2, ys[i] + bh / 2 + 5, q.b.join(''), { size: 14, weight: 700, mono: true, anchor: 'middle', color: fresh ? C.acc : C.ink, raw: true });
      });
      why[i].forEach((t, k) => (s += G.text(xr + k * 104, ys[i] + bh / 2 + 4.5, t, { size: 12.5, weight: 600, color: C.muted })));
    });
    const yEnd = ys[rows.length - 1] + bh + 28;
    s += G.text(x0, yEnd, 'The next step splits nothing: P_5 = P_4. Stop.', { size: 13.5, weight: 700, color: C.good });
    const wTree = xr + 196;
    const hTree = yEnd + 10;
    const sub = {};
    m7Min.blocks.forEach((b) => (sub[b[0]] = b.length > 1 ? b.join(', ') : undefined));
    const m = FG.machine(m7Min, 236, 250, { r: 26, mx: 66, mxR: 44, my: 78, myB: 44, pos: { A: [0, 0], E: [1, 0], C: [0, 1], B: [1, 1] }, subs: sub, loops: { A: -Math.PI / 2, E: -Math.PI / 2 }, hints: { 'E>A': { bend: 0 } } });
    return FG.panels(
      [
        { svg: s, w: wTree, h: hTree, title: 'The partitions of machine M' },
        { svg: m, w: 236, h: 250, title: 'One state per block: 4 states', color: C.acc },
      ],
      'Left: the partitions of machine M drawn as a tree. P1 is the single block ABCDEFG. P2 splits it by output into ACDF and BEG. P3 splits ACDF into AD and CF. P4 splits BEG into B and EG. Right: the minimal machine with the four states A (for A and D), B, C (for C and F) and E (for E and G); B and E have output 1.',
      { gap: 20, pad: 4 }
    );
  }

  /** The finished implication chart of machine M. */
  function chartFig() {
    const S7 = M7.states;
    const cw = 76;
    const ch = 50;
    const x0 = 34;
    const y0 = 8;
    const gw = cw * (S7.length - 1);
    const gh = ch * (S7.length - 1);
    const W = x0 + gw + 56;
    const H = y0 + gh + 28;
    const passOf = {};
    IMP.passes.forEach((ks, p) => ks.forEach((k) => (passOf[k] = p)));
    const col = [C.muted, C.warn, C.bad];
    const dash = (a) => a[0] + '–' + a[1];
    let s = G.open(W, H, 'Implication chart of machine M: a triangle of cells, one for each pair of states. Twelve cells are crossed in the first pass because the outputs differ, four more in the second pass and two in the third. Cells A-D, C-F and E-G stay open: those pairs are equivalent.');
    const xMark = (x, y, c, w, d) => G.line(x - d, y - d, x + d, y + d, { color: c, width: w }) + G.line(x - d, y + d, x + d, y - d, { color: c, width: w });
    for (let i = 1; i < S7.length; i++) {
      s += G.text(x0 - 10, y0 + (i - 1) * ch + ch / 2 + 5, S7[i], { anchor: 'end', size: 14, weight: 700 });
      for (let j = 0; j < i; j++) {
        const k = O.pairKey(S7[i], S7[j]);
        const c = IMP.cell[k];
        const x = x0 + j * cw;
        const y = y0 + (i - 1) * ch;
        const eq = !IMP.crossed.has(k);
        const p = passOf[k];
        s += G.rect(x, y, cw, ch, { rx: 0, fill: eq ? C.good : p ? col[p] : C.panel, fillOpacity: eq ? 0.16 : p ? 0.13 : 1, color: C.line, width: 1.2 });
        if (c.out) {
          s += '<g style="opacity:.55">' + G.line(x + 12, y + 9, x + cw - 12, y + ch - 9, { color: C.muted, width: 1.5 }) + G.line(x + cw - 12, y + 9, x + 12, y + ch - 9, { color: C.muted, width: 1.5 }) + '</g>';
          continue;
        }
        if (!eq) s += xMark(x + cw - 11, y + 11, col[p], 2.2, 4.5);
        const lines = c.implied.length ? c.implied : [null];
        lines.forEach((q, n) => {
          const ty = y + ch / 2 + 4.5 + (n - (lines.length - 1) / 2) * 16;
          const bad = q && !eq && passOf[q] != null && passOf[q] < p; // the implied pair that was already crossed
          const tc = eq ? C.good : bad ? col[p] : C.muted;
          s += G.text(x + cw / 2, ty, q ? dash(q) : '✓', { anchor: 'middle', size: q ? 13 : 17, mono: true, weight: 700, color: tc, raw: true });
          if (bad) s += G.line(x + cw / 2 - 15, ty - 4.5, x + cw / 2 + 15, ty - 4.5, { color: tc, width: 1.6, cap: 'butt' });
        });
      }
    }
    for (let j = 0; j < S7.length - 1; j++) s += G.text(x0 + j * cw + cw / 2, y0 + gh + 20, S7[j], { anchor: 'middle', size: 14, weight: 700 });
    // legend in the empty corner of the triangle
    const lx = x0 + 3 * cw + 34;
    const ly = y0 + 14;
    const items = [['first pass: outputs differ', 0], ['second pass: it needs the', 1], ['third pass: the same', 2], ['never crossed: equivalent', 3]];
    let yy = ly;
    items.forEach(([t, kind]) => {
      if (kind === 0) s += '<g style="opacity:.7">' + xMark(lx + 9, yy, C.muted, 1.5, 7) + '</g>';
      else {
        const cc = kind === 3 ? C.good : col[kind];
        s += G.rect(lx, yy - 9, 18, 18, { rx: 3, fill: cc, fillOpacity: 0.16, color: cc, width: 1.2 });
        if (kind !== 3) s += xMark(lx + 9, yy, cc, 2, 4);
      }
      s += G.text(lx + 28, yy + 4.5, t, { size: 12.5, weight: 600 });
      if (kind === 1) {
        yy += 17;
        s += G.text(lx + 28, yy + 4.5, 'struck-out pair, already crossed', { size: 12.5, weight: 600 });
      }
      yy += 27;
    });
    return s + G.close();
  }

  /* state assignment: the five-state detector */
  const A5 = O.ASSIGN;
  const CODES = [
    { name: 'Gray', code: O.ENCODINGS.gray },
    { name: 'Binary', code: O.ENCODINGS.binary },
    { name: 'Best of all', code: { A: 0, B: 1, C: 2, D: 5, E: 6 }, best: true },
  ];
  /** The five states on a map of the 3-bit codes (laid out like a K-map) for three assignments; the pairs of rule 1 are looped. */
  function mapsFig(nar) {
    const pairs = [['B', 'D', C.acc], ['C', 'E', C.ana]];
    const oneBit = (a, b) => [1, 2, 4].includes(a ^ b);
    const panel = (enc) => {
      const at = {};
      A5.states.forEach((q) => (at[enc.code[q]] = q));
      const tintOf = {};
      const loops = [];
      const notes = [];
      pairs.forEach(([p, q, col]) => {
        tintOf[p] = tintOf[q] = col;
        const adj = oneBit(enc.code[p], enc.code[q]);
        if (adj) loops.push({ cells: [enc.code[p], enc.code[q]], color: col, width: 3 });
        else loops.push({ cells: [enc.code[p]], color: col, dash: '5 4', width: 2 }, { cells: [enc.code[q]], color: col, dash: '5 4', width: 2 });
        notes.push([p + ' and ' + q + ': ' + (adj ? 'one bit apart, one loop' : 'two bits apart'), adj ? C.good : C.bad]);
      });
      // the map without its own axis labels: the names of the code bits need subscripts
      const K = G.kmap(3, (m) => (at[m] ? { text: at[m], color: tintOf[at[m]] || C.ink } : { text: '–', color: C.muted, size: 15 }), { x: 42, y: 40, cs: 44, axis: false, loops, fill1: false });
      let s = K.svg;
      s += G.line(K.x0 - 28, K.y0 - 21, K.x0, K.y0, { color: C.muted, width: 1.2 });
      s += G.text(K.x0 - 2, K.y0 - 30, 'y_1y_0', { size: 13.5, weight: 700, anchor: 'end' }) + G.text(K.x0 - 32, K.y0 - 3, 'y_2', { size: 13.5, weight: 700, anchor: 'middle' });
      ['00', '01', '11', '10'].forEach((t, c) => (s += G.text(K.x0 + c * K.cs + K.cs / 2, K.y0 - 8, t, { size: 13, mono: true, anchor: 'middle', color: C.muted, raw: true })));
      ['0', '1'].forEach((t, r) => (s += G.text(K.x0 - 9, K.y0 + r * K.cs + K.cs / 2 + 4.5, t, { size: 13, mono: true, anchor: 'end', color: C.muted, raw: true })));
      const yb = K.y0 + K.h;
      notes.forEach(([t, col], n) => (s += G.text(K.x0 + K.w / 2, yb + 22 + n * 19, t, { size: 12.5, weight: 700, anchor: 'middle', color: col })));
      return { svg: s, w: K.x0 + K.w + 12, h: yb + 48, title: enc.name + ': ' + O.assignCost(enc.code).literals + ' literals', color: enc.best ? C.acc : C.ink };
    };
    return FG.panels(
      CODES.map(panel),
      'Three maps of the eight 3-bit codes, laid out like Karnaugh maps, each with the five states A to E in the cells of their codes. States B and D, which go to the same next state, and states C and E, which do too, are marked. In the Gray assignment both pairs are two bits apart; in the binary assignment B and D are neighbors but C and E are not; in the best assignment both pairs are neighbors and each pair has one loop.',
      { gap: 10, pad: 4, stack: nar }
    );
  }

  /** The five-state detector with its one-hot codes (the problem of the one-hot example). */
  const HOT = {};
  A5.states.forEach((q, i) => (HOT[q] = A5.states.map((_, k) => (k === i ? '1' : '0')).join('')));
  function oneHotFig() {
    const W = 440;
    const H = 268;
    return G.open(W, H, 'State diagram of the five-state detector. A, the start state, goes to B on input 0 and to C on input 1. B goes to D on 0 and to C on 1. C goes to B on 0 and to E on 1. D stays in D on 0 and goes to C on 1. E goes to B on 0 and stays in E on 1. D and E have output 1. Under each name is its one-hot code: A 10000, B 01000, C 00100, D 00010, E 00001.') +
      FG.machine(A5, W, H, { r: 28, mx: 62, mxR: 88, my: 50, pos: { A: [0, 0.5], B: [0.5, 0], C: [0.5, 1], D: [1, 0], E: [1, 1] }, hints: { 'D>C': { bend: 0.14, t: 0.3 }, 'E>B': { bend: 0.14, t: 0.3 } }, subs: HOT, loops: { D: 0, E: 0 } }) + G.close();
  }
  /** The one-hot next-state logic as gates (the answer of the example). */
  function oneHotSolvedFig() {
    const into = (q) => A5.states.filter((p) => A5.next[p].includes(q));
    const cells = ['B', 'D', 'C', 'E'].map((q) => {
      const w = A5.next[into(q)[0]].indexOf(q);
      return FG.net({ out: 'G2', gates: { G1: { type: 'OR', ins: into(q).map((p) => 'y_' + p) }, G2: { type: 'AND', ins: ['G1', w ? 'w' : '~w'] } } }, { outName: 'Y_' + q, colW: 106, size: 14.5, pad: 6 });
    });
    const zNet = FG.net({ out: 'G1', gates: { G1: { type: 'OR', ins: A5.states.filter((q) => A5.out[q]).map((q) => 'y_' + q) } } }, { outName: 'z', size: 14.5, pad: 6 });
    const cw = Math.max(...cells.map((c) => c.W)) + 26;
    const rh = Math.max(...cells.map((c) => c.H)) + 12;
    const W = 2 * cw + 8;
    const H = 3 * rh + 6;
    let s = G.open(W, H, 'The one-hot next-state logic as gates. Y B is an OR of y A, y C and y E, ANDed with w-bar. Y D is an OR of y B and y D, ANDed with w-bar. Y C is an OR of y A, y B and y D, ANDed with w. Y E is an OR of y C and y E, ANDed with w. The output z is an OR of y D and y E. Y A is 0: state A is only entered by reset.');
    cells.forEach((c, i) => (s += FG.at(8 + (i % 2) * cw, 4 + Math.floor(i / 2) * rh + (rh - c.H) / 2, c.svg)));
    s += FG.at(8 + (cells[0].x0 - zNet.x0), 4 + 2 * rh + (rh - zNet.H) / 2, zNet.svg);
    s += G.fx(8 + cw + 30, 4 + 2.5 * rh + 1, 'Y_A = 0', { size: 15 });
    s += G.text(8 + cw + 30, 4 + 2.5 * rh + 21, 'no arrow enters A: reset only', { size: 12.5, weight: 600, color: C.muted });
    return s + G.close();
  }

  const M7rows = M7.states.map((q) => [q, M7.next[q][0], M7.next[q][1], M7.out[q]]);

  /* ------------------------------------------------------------------ lesson */
  EL.lesson({
    id: 'state-minimisation',
    subcategory: 'state-machines',
    title: 'State minimization and assignment',
    summary: 'How to find and merge equivalent states with the partitioning method or an implication chart, and how the codes you give the states — binary, Gray, one-hot or a clever custom choice — change the cost and speed of the logic.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain when two states of a state machine are equivalent and why merging them is safe',
      'Minimize a completely specified state table with the partitioning method and with an implication chart',
      'Recognize why incompletely specified machines need more care (compatible states are not always mergeable together)',
      'Compare binary, Gray and one-hot state assignments by flip-flops, gates and literals, and use adjacency rules to choose better codes',
    ],
    references: [
      { book: 'brown', where: 'Chapter 6, section 6.2 State-Assignment Problem (6.2.1 One-Hot Encoding) and section 6.6 State Minimization (6.6.1 Partitioning Minimization Procedure, 6.6.2 Incompletely Specified FSMs)' },
      { book: 'mano', where: 'Chapter 4, section 4-5 Sequential Circuit Design (State Assignment)' },
    ],
    tags: ['state minimization', 'state reduction', 'equivalent states', 'partitioning', 'implication chart', 'state assignment', 'one-hot', 'Gray code'],
    blocks: [
      {
        type: 'text',
        md:
          'When you write a [[Finite state machine|state machine]] straight from a specification (see the [introduction](#lesson-fsm-intro) and the [design procedure](#lesson-fsm-design)), it is easy to give it more states than it needs. Take a detector whose output $z$ is 1 when the last two input bits were equal. The obvious design remembers the whole history of up to two bits: start, saw 0, saw 1, saw 00, saw 01, saw 10, saw 11 — seven states.\n\n' +
          'But look at what the machine must really know to do its job: only the **last bit**, and whether the bit before it was the same. "Saw 0" and "saw 10" both mean *the last bit was 0 and nothing matched yet*; from either one, a 0 gives a match and a 1 does not. No experiment at the input can ever tell them apart. They are **[[Equivalent states|equivalent states]]**, and so are "saw 1" and "saw 01".',
      },
      { type: 'figure', svg: pairsFig(false), svgNarrow: pairsFig(true), caption: 'The same detector before and after [[State minimization|state minimization]]. Double circles are states with $z = 1$; the states that merge have the same color. Merging B with F and C with E changes nothing that can be observed at the output.' },
      {
        type: 'text',
        md:
          'Why bother? Fewer states can mean **fewer flip-flops** ($n$ states need $\\lceil \\log_2 n \\rceil$ of them in a binary code — 7 states need 3, but so do 5), and almost always **simpler next-state logic**: fewer rows, more unused codes to treat as [[Don’t-care|don’t-cares]], fewer transitions to test. A smaller machine is also easier to read and to verify.\n\n' +
          'Minimization is the first half of this lesson. The second half asks the next question: once you know the states, **which binary code** should each get? That choice can change the amount of logic by a factor of three or more.',
      },

      { type: 'text', md: '## Equivalent states' },
      {
        type: 'text',
        md:
          'Two states are equivalent when the machine produces **the same output sequence** from either of them, for **every** possible input sequence. Checking every sequence sounds impossible, but it reduces to a test you can apply one step at a time:',
      },
      {
        type: 'formula',
        tex: R`S_i \equiv S_j \iff z(S_i) = z(S_j) \\ \quad\text{and}\; N(S_i, w) \equiv N(S_j, w) \;\text{for every}\; w`,
        caption: 'The outputs must agree now, and the next states must again be equivalent — for each value of the input. (For a Mealy machine, $z$ must agree for every input value too.)',
        where: [
          ['S_i, S_j', 'two states of the machine'],
          ['z(S)', 'the output in state $S$'],
          ['N(S, w)', 'the next state from $S$ when the input is $w$'],
          ['\\equiv', 'is equivalent to'],
        ],
      },
      { type: 'figure', svg: testFig(), caption: 'The test as a picture. Test 1 can be answered at once from the state table. Tests 2 and 3 only pass the question on to two other pairs of states, which is why a pair cannot be decided in one look.' },
      {
        type: 'text',
        md:
          'The definition refers to itself — the next states must be equivalent too — so you cannot decide a pair in one look. Both methods below start from the easy part (states with **different outputs** are certainly *not* equivalent) and then keep separating states whose successors have been separated, until nothing changes. Equivalence is transitive: if $A \\equiv B$ and $B \\equiv C$ then $A \\equiv C$, so the equivalent states fall into neat groups, and each group becomes one state.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'In a Moore machine, states P and Q both have output 1. P goes to R on $w = 0$ and to S on $w = 1$; Q goes to S on $w = 0$ and to R on $w = 1$. R has output 0 and S has output 1. True or false: P and Q are equivalent.',
          answer: false,
          explain: 'Same output now, but not the same successors: on $w = 0$, P goes to R (output 0) and Q goes to S (output 1). The input sequence 0 tells them apart one step later.',
        },
      },

      { type: 'text', md: '## The partitioning method' },
      {
        type: 'steps',
        title: 'Partitioning, step by step',
        items: [
          { title: 'Start with one block', md: '$P_1$ = all states in one block: so far nothing has been told apart.' },
          { title: 'Split by output', md: '$P_2$: put states with the same output (for a Mealy machine: the same output row) in the same block. States in different blocks are certainly not equivalent.' },
          { title: 'Split by successors', md: 'For each state, write down **which block** each of its next states is in (one block number per input value). Inside every block, states with the same list stay together; the others split off. This gives $P_3$.' },
          { title: 'Repeat', md: 'Number the blocks of the new partition and do the previous step again, giving $P_4$, $P_5$, …' },
          { title: 'Stop when nothing splits', md: 'When $P_{k+1} = P_k$, the blocks are the classes of equivalent states. Replace each block by one state and redirect the transitions.' },
        ],
      },
      {
        type: 'text',
        md: 'Here is a seven-state Moore machine with one input $w$. It has no obvious meaning — which is typical of a table produced by a careless design or by a tool — so the method has to do all the work.',
      },
      {
        type: 'table',
        caption: 'State table of machine M (Moore output $z$)',
        head: ['Present state', 'Next state, $w = 0$', 'Next state, $w = 1$', 'Output $z$'],
        rows: M7rows,
      },
      {
        type: 'example',
        title: 'Minimizing machine M by partitioning',
        problem: 'Find the equivalent states of machine M and the minimal state table.',
        steps: [
          '$P_1 = \\mathrm{(ABCDEFG)}$.',
          'Split by output: $z = 0$ in A, C, D, F and $z = 1$ in B, E, G. So $P_2 = \\mathrm{(ACDF)(BEG)}$. Call the blocks 1 and 2.',
          'Successor blocks under $P_2$, as (block for $w = 0$, block for $w = 1$): A → D, F = (1, 1); C → B, D = (2, 1); D → A, C = (1, 1); F → B, A = (2, 1). In the other block B → E, F = (2, 1); E → G, A = (2, 1); G → E, A = (2, 1). Block 1 splits into (AD) and (CF); block 2 stays. $P_3 = \\mathrm{(AD)(CF)(BEG)}$.',
          'Renumber: 1 = (AD), 2 = (CF), 3 = (BEG). A → (1, 2) and D → (1, 2); C → (3, 1) and F → (3, 1); but B → E, F = (3, 2) while E → G, A = (3, 1) and G → E, A = (3, 1). B splits off: $P_4 = \\mathrm{(AD)(CF)(B)(EG)}$.',
          'Renumber again and repeat: A and D still agree, C and F still agree, E → G, A and G → E, A both give (EG-block, AD-block). Nothing splits, so $P_5 = P_4$ and we stop.',
          'Merge each block into one state, named after its first member: A (= A, D), B, C (= C, F), E (= E, G). From the original rows: A: $w = 0$ → D = A, $w = 1$ → F = C. B: → E, → F = C. C: → B, → D = A. E: → G = E, → A.',
        ],
        answer: '4 states instead of 7. Minimal table — A: 0 → A, 1 → C, z = 0; B: 0 → E, 1 → C, z = 1; C: 0 → B, 1 → A, z = 0; E: 0 → E, 1 → A, z = 1.',
        solved: { svg: partFig(), caption: 'Every row is one partition, and a blue block is one that has just split off. The pairs in parentheses are the successor blocks for ($w = 0$, $w = 1$) that caused the split. The four blocks of $P_4$ become the four states of the minimal machine.' },
      },
      {
        type: 'sim',
        id: 'state-partition',
        caption: 'The partitioning method animated on machine M: each step colors the blocks, then tints every next-state entry with the color of the block it lands in. Rows whose color pattern differs from the rest of their block split off. Switch to the seven-state equal-pair detector or to a Mealy machine to see it again.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Why it always stops',
        md: 'Every step either splits at least one block or changes nothing. A machine with $n$ states cannot have more than $n$ blocks, so after at most $n - 1$ splitting steps the partition must repeat. When a step changes nothing, the next one cannot change anything either: the lists it compares are exactly the same.',
      },

      { type: 'text', md: '## The implication chart' },
      {
        type: 'text',
        md:
          'The [[Implication chart|implication chart]] reaches the same answer pair by pair. Draw a triangle of cells, one for every pair of states (B–A, C–A, C–B, …). Then:\n\n' +
          '1. **Cross** every cell whose two states have different outputs.\n' +
          '2. In each remaining cell, write the pairs of next states that must be equivalent for this pair to be equivalent — the **implied pairs**. A cell whose next states are identical (or just swap the pair itself) gets a ✓: nothing more is required.\n' +
          '3. Make a pass over the chart: cross every cell that lists an implied pair whose own cell is already crossed.\n' +
          '4. Repeat passes until one adds no new cross. Every cell still open is an equivalent pair.',
      },
      { type: 'figure', svg: chartFig(), caption: 'The finished chart of machine M. Each cell that survived the first pass shows its implied pairs. The second pass crosses A–C, A–F, C–D and D–F because each needs a pair with different outputs (such as B–D); the third pass crosses B–E and B–G because they need A–F. The green cells A–D, C–F and E–G give the same classes as partitioning: (AD)(CF)(EG)(B).' },
      {
        type: 'text',
        md:
          'Notice cells A–D and C–F: A–D needs C–F, and C–F needs A–D. The two conditions only refer to each other, so no pass can ever cross them — and that is exactly what equivalence means: whatever input you apply, the two copies keep stepping in lock-step without ever producing different outputs.\n\n' +
          'Partitioning is quicker by hand for big tables; the chart shows *why* each pair was separated, and it adapts more easily to machines with unspecified entries.',
      },
      {
        type: 'sim',
        id: 'implication-chart',
        caption: 'Do the chart yourself: click a cell to cross it. The sim refuses a cross you cannot justify yet. **Next pass** does one pass for you; the hint toggle marks every cell that can be crossed now.',
      },
      {
        type: 'reveal',
        title: 'Incompletely specified machines',
        md:
          'Real specifications often leave entries open: an input combination that cannot occur in some state, or an output nobody looks at. Such a table has **don’t-care** entries, and pairs of states are now called **compatible** when they agree wherever both are specified.\n\n' +
          'Compatibility is *not* transitive. Suppose P has output 0, Q has output "–" (don’t care) and R has output 1, with the same next states. P is compatible with Q (choose 0 for Q) and Q with R (choose 1 for Q), but P and R can never be merged. So you cannot simply take the open cells of the chart and lump everything together; you must choose a set of **compatible classes** that covers every state, where each class is compatible pairwise and its implied classes are also in the set. Different choices of the don’t-cares can give different, and differently sized, results — finding the smallest one is a much harder problem than for completely specified machines, and tools use heuristics.',
      },

      { type: 'text', md: '## State assignment' },
      {
        type: 'text',
        md:
          'Once the states are fixed, each needs a binary code: this is [[State assignment|state assignment]]. Below, the minimized equal-pair detector is renamed A (start), B (last input 0), C (last input 1), D (two 0s in a row, $z = 1$) and E (two 1s in a row, $z = 1$). Five states need at least three flip-flops, and there are many ways to give them codes:',
      },
      {
        type: 'formula',
        tex: R`k = \lceil \log_2 n \rceil \qquad N_{\text{assign}} = \frac{(2^k)!}{(2^k - n)!}`,
        caption: 'Minimum number of flip-flops, and the number of ways to give $n$ states different $k$-bit codes. For $n = 5$, $k = 3$: $8 \\cdot 7 \\cdot 6 \\cdot 5 \\cdot 4 = 6720$ assignments.',
        where: [
          ['n', 'number of states'],
          ['k', 'number of state flip-flops (binary or Gray code)'],
          ['N_{\\text{assign}}', 'number of different assignments of $k$-bit codes'],
        ],
      },
      {
        type: 'text',
        md:
          'Many of those assignments are just relabelings of each other (swapping two bits, or inverting one), but the rest really differ in cost. The usual families are:\n\n' +
          '* **Binary** — states numbered 000, 001, 010, … in the order you happened to write them. Fewest flip-flops, but the logic is a matter of luck.\n' +
          '* **Gray** — consecutive states get codes that differ in one bit. Good for machines that run around a ring of states, like a counter or the crosswalk controller of the [design lesson](#lesson-fsm-design).\n' +
          '* **[[One-hot encoding|One-hot]]** — one flip-flop per state, exactly one of them 1. More flip-flops, but every next-state equation can be written by inspection and is a small two-level function.\n' +
          '* **Custom** — codes chosen so that related states are **adjacent** (differ in one bit), which lets K-map groups grow.',
      },
      {
        type: 'table',
        caption: 'The five-state detector with D flip-flops, unused codes as don’t-cares, complemented inputs available. AND = product terms of two or more literals.',
        head: ['Assignment (A, B, C, D, E)', 'Flip-flops', 'AND + OR gates', 'Literals'],
        rows: [
          ['Binary: 000, 001, 010, 011, 100', '3', '4 + 3', '13'],
          ['Gray: 000, 001, 011, 010, 110', '3', '10 + 3', '25'],
          ['One-hot: 10000, 01000, …, 00001', '5', '10 + 5', '22'],
          ['Best of all 6720: 000, 001, 010, 101, 110', '3', '2 + 1', '7'],
        ],
      },
      { type: 'figure', svg: mapsFig(false), svgNarrow: mapsFig(true), caption: 'Three of the assignments on a map of the codes $y_2 y_1 y_0$, laid out like a K-map: neighboring cells are codes one bit apart (the first and last columns are neighbors too). B and D (blue) go to the same next state when $w = 1$, and so do C and E (orange) when $w = 0$. The more of these pairs sit side by side, the larger the groups in the next-state K-maps and the fewer the literals.' },
      {
        type: 'text',
        md:
          'Gray codes are *worse* here than plain binary: this machine does not walk around a ring, so making A–B–C–D–E adjacent in that order helps nothing. The best assignment gives',
      },
      {
        type: 'formula',
        tex: R`Y_2 = y_0\,\overline{w} + y_1\,w \qquad Y_1 = w \qquad Y_0 = \overline{w} \qquad z = y_2`,
        caption: 'With A = 000, B = 001, C = 010, D = 101, E = 110: $y_1$ simply stores the last input, $y_0$ is 1 when the last input was 0, and $y_2$ says "the last two inputs were equal". The codes match the meaning of the states.',
        where: [
          ['y_2 y_1 y_0', 'present-state bits (flip-flop outputs)'],
          ['Y_2 Y_1 Y_0', 'next-state bits (flip-flop D inputs)'],
          ['w, z', 'input and output of the detector'],
        ],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Rules of thumb for good codes',
        md:
          'Try to give **adjacent codes** (one bit apart) to:\n\n' +
          '1. states that go to the **same next state** for the same input — here B and D both go to C on $w = 1$ (001, 101), and C and E both go to B on $w = 0$ (010, 110): the solid loops in the figure above;\n' +
          '2. the next states of **one** state (the two successors of A);\n' +
          '3. states with the **same output**.\n\n' +
          'Rule 1 matters most. The rules can conflict, so they guide a search rather than replace it; tools try many assignments and keep the cheapest.',
      },
      {
        type: 'sim',
        id: 'state-assignment-explorer',
        caption: 'Choose an encoding and compare the equations and costs. With **Custom**, give each state a code and try to beat binary; **Search all assignments** tries all 6720.',
      },
      {
        type: 'example',
        title: 'One-hot equations by inspection',
        problem: 'Give the one-hot next-state equations of the five-state detector (flip-flops $y_A \\dots y_E$).',
        figure: { svg: oneHotFig(), caption: 'The detector with its one-hot codes $y_A y_B y_C y_D y_E$ under the state names. For each state, look at the arrows that end on it.' },
        steps: [
          'In a one-hot machine the flip-flop of state X must be 1 after the clock exactly when the machine moves into X. So $Y_X$ is an OR with one term per arrow into X: (present state) · (input condition of the arrow).',
          'Arrows into B (input 0) come from A, C and E: $Y_B = y_A\\overline{w} + y_C\\overline{w} + y_E\\overline{w}$. Into C (input 1) from A, B and D: $Y_C = y_A w + y_B w + y_D w$.',
          'Into D: from B and D on 0, $Y_D = y_B\\overline{w} + y_D\\overline{w}$. Into E: from C and E on 1, $Y_E = y_C w + y_E w$.',
          'No arrow enters A, so $Y_A = 0$: A is only ever entered by **reset**, which must set $y_A = 1$ and clear the others. The output is the OR of the states where $z = 1$: $z = y_D + y_E$.',
        ],
        answer: '$Y_A = 0$, $Y_B = (y_A + y_C + y_E)\\,\\overline{w}$, $Y_C = (y_A + y_B + y_D)\\,w$, $Y_D = (y_B + y_D)\\,\\overline{w}$, $Y_E = (y_C + y_E)\\,w$, $z = y_D + y_E$.',
        solved: { svg: oneHotSolvedFig(), caption: 'The answer as gates. Each OR gate collects the states with an arrow into the state, and the AND gate adds the input value on those arrows. No signal passes through more than two gates.' },
      },
      {
        type: 'compare',
        items: [
          { title: 'Binary or custom codes', md: 'Fewest flip-flops — matters in an ASIC or a small CPLD. The next-state logic depends heavily on the codes and can be deep and wide; every next-state bit may depend on every state bit.' },
          { title: 'One-hot', md: 'One flip-flop per state, which an [[FPGA]] has in abundance. Each next-state function only looks at the states with arrows into it, so the logic is shallow and fast, easy to write and easy to change. Unused codes are illegal, so the machine needs a proper reset (or a variant where the start state is all zeros).' },
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Cost and speed go together',
        md: 'Fewer literals mean fewer and narrower gates, which usually also means fewer [[gate delay|gate delays]] between the state register and its own inputs. That path sets the shortest possible clock period, so a good assignment can make a machine both smaller and faster. See [multilevel synthesis](#lesson-multilevel-synthesis) for how tools trade the two.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A controller has 11 states. How many flip-flops does a binary (or Gray) assignment need, and how many does one-hot need? Enter the **difference** (one-hot minus binary).',
          answer: 7,
          tolerance: 0,
          calc: [{ expr: 'log(11)/log(2)', label: 'Binary: log₂ 11, rounded up', round: 'up' }, { expr: '11-4', label: 'One-hot (11) minus binary (4)' }],
          explain: 'Binary: $\\lceil \\log_2 11 \\rceil = 4$ flip-flops (8 < 11 ≤ 16). One-hot: 11 flip-flops. Difference 11 − 4 = 7.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'Two states are **equivalent** if no input sequence can make them give different outputs: same outputs now, and equivalent next states for every input.',
          '**Partitioning**: split by output, then repeatedly split blocks whose states lead into different blocks; stop when a step changes nothing. Each final block becomes one state.',
          'The **implication chart** does the same per pair: cross pairs with different outputs, then pairs that imply a crossed pair, until a pass adds nothing. Open cells are equivalent pairs.',
          'With don’t-cares, states are only **compatible**, and compatibility is not transitive — merging needs a careful choice of classes.',
          'A machine with $n$ states needs $\\lceil \\log_2 n \\rceil$ flip-flops in binary or Gray code and $n$ in **one-hot**; one-hot logic is written by inspection and is shallow.',
          'The **state assignment** can change the logic cost several times over. Give adjacent codes to states with common next states, common predecessors and equal outputs.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which statement defines **equivalent states** of a completely specified state machine?',
        choices: [
          'Starting from either state, every input sequence produces the same output sequence',
          'The two states have the same output',
          'The two states have the same next states',
          'The two states have codes that differ in one bit',
        ],
        answer: 0,
        explain: 'Equivalence is about observable behavior from that state on, for every input sequence. Equal outputs alone are not enough, and identical next states are sufficient (with equal outputs) but not necessary.',
      },
      {
        type: 'tf',
        q: 'In the partitioning method you may stop as soon as one step produces the same partition as the step before.',
        answer: true,
        explain: 'The next step compares exactly the same block lists, so it cannot split anything either. The partition is final.',
      },
      {
        type: 'order',
        q: 'Put the steps of the partitioning method in order.',
        items: [
          'Put all states in one block',
          'Split the states by their outputs',
          'Split each block by the blocks its states’ successors lie in',
          'Repeat the successor test until nothing splits',
          'Replace each block by a single state',
        ],
        explain: 'Outputs first (states with different outputs can never be equivalent), then successor tests until the partition stops changing, then merge.',
      },
      {
        type: 'text',
        q: 'In an implication chart, what do you do to the cell of a pair whose implied pair is already crossed? (one word)',
        answer: ['cross', 'cross it', 'cross out', 'mark', 'x'],
        explain: 'If the next states for some input are known not to be equivalent, the pair cannot be equivalent either, so its cell is crossed too. Passes continue until no new cell is crossed.',
      },
      {
        type: 'mcq',
        q: 'In an implication chart, cell P–Q lists only the implied pair R–S, and cell R–S lists only P–Q. Neither is crossed by the outputs. What can you conclude after all passes?',
        choices: [
          'Both pairs are equivalent',
          'Both pairs must be crossed',
          'Nothing: the chart cannot decide',
          'Only one of the two pairs is equivalent',
        ],
        answer: 0,
        explain: 'Each pair only depends on the other, and no output difference can ever reach them, so neither cell gets crossed. Open cells are equivalent pairs — just like A–D and C–F in machine M.',
      },
      {
        type: 'numeric',
        q: 'A minimized machine has 9 states. How many flip-flops does a binary state assignment need?',
        answer: 4,
        tolerance: 0,
        calc: { expr: 'log(9)/log(2)', label: 'log₂ 9, rounded up', round: 'up' },
        explain: '$\\lceil \\log_2 9 \\rceil = 4$: three flip-flops give only 8 codes.',
      },
      {
        type: 'multi',
        q: 'Which statements about **one-hot** encoding are true?',
        choices: [
          'It uses one flip-flop per state',
          'Each next-state equation can be written by inspection of the arrows into the state',
          'It always needs fewer gates than a binary encoding',
          'It is popular in FPGAs, which have many flip-flops',
          'It needs only $\\lceil \\log_2 n \\rceil$ flip-flops',
        ],
        answer: [0, 1, 3],
        explain: 'One-hot spends flip-flops ($n$ of them) to get simple, shallow logic: $Y_X$ is an OR over the arrows into X. It is not always cheaper in gates — for the five-state detector a good 3-bit assignment needs fewer.',
      },
      {
        type: 'match',
        q: 'Match each term with its meaning.',
        pairs: [
          ['Partitioning', 'repeatedly splitting groups of states until they stop changing'],
          ['Implication chart', 'a triangle of state pairs, crossed when they cannot be equivalent'],
          ['State assignment', 'choosing a binary code for every state'],
          ['Compatible states', 'states that agree wherever both are specified'],
        ],
        explain: 'Partitioning and the implication chart both find equivalent states; state assignment comes after minimization; compatibility replaces equivalence when the table has don’t-cares.',
      },
      {
        type: 'mcq',
        q: 'For an incompletely specified machine, P is compatible with Q and Q is compatible with R. Which is right?',
        choices: [
          'P and R may still be incompatible, so the three cannot necessarily be merged into one state',
          'P, Q and R can always be merged into one state',
          'P and R are always compatible as well',
          'Q must be removed from the machine',
        ],
        answer: 0,
        explain: 'Compatibility is not transitive: Q’s don’t-cares may be filled one way to match P and another way to match R. You must pick classes that are compatible pairwise.',
      },
      { type: 'gen', exercise: 'state-min-count' },
    ],
  });
})();
