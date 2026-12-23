/* Digital → Logic gates & Boolean algebra — lesson: multilevel synthesis and optimization */
(function () {
  'use strict';
  const R = String.raw;
  const O = EL.optKit;
  const FG = O.fig;
  const G = FG.S;
  const L = FG.L;
  const C = FG.C;
  const P = O.FACTOR_PRESETS;

  /* ------------------------------------------------------------------ figures */
  const gate = (type, ...ins) => ({ type, ins });
  /* the running example F = ACE + ADE + BCE + BDE, flat and factored (pins ordered for a tidy drawing) */
  const FLAT = P.shared.forms[0].net;
  const FACT = { out: 'G3', gates: { G1: gate('OR', 'A', 'B'), G2: gate('OR', 'C', 'D'), G3: gate('AND', 'G1', 'E', 'G2') } };
  const counts = (net) => {
    const m = O.netMetrics(net);
    return m.gates + ' gates · ' + m.literals + ' literals · ' + m.levels + ' levels · ' + m.delay.toFixed(1) + ' ns';
  };
  /** A circuit with its expression and its counts under it, as a panel for FG.panels. */
  function circuitPanel(net, o, expr, title, color) {
    const N = FG.net(net, o);
    const w = Math.max(N.W + 40, G.fxW(expr, 15) + 8, 236);
    let s = FG.at((w - N.W) / 2, 0, N.svg);
    s += G.fx(w / 2, N.H + 22, expr, { size: 15, anchor: 'middle' });
    s += L.note(w / 2, N.H + 44, counts(net));
    return { svg: s, w, h: N.H + 52, title, color };
  }

  function sharedFig(nar) {
    return FG.panels(
      [
        circuitPanel(FLAT, { colW: 112 }, 'F = ACE + ADE + BCE + BDE', 'Two-level sum of products'),
        circuitPanel(FACT, { colW: 104, vGap: 26 }, 'F = (A + B)(C + D)E', 'Factored', C.acc),
      ],
      'Two circuits for the same function. Left: four 3-input AND gates for ACE, ADE, BCE and BDE feeding a 4-input OR gate: 5 gates, 12 literals. Right: an OR of A and B, an OR of C and D, and a 3-input AND of the two OR outputs and E: 3 gates, 5 literals.',
      { gap: 50, pad: 6, stack: nar, arrows: nar ? null : ['factor'] }
    );
  }

  /** How the cost measures are counted, on the flat circuit. */
  function costFig() {
    const N = FG.net(FLAT, { colW: 122 });
    const m = O.netMetrics(FLAT);
    const ox = 12;
    const oy = 30;
    const W = ox + N.W + 326;
    const H = oy + N.H + 30;
    let s = G.open(W, H, 'The two-level circuit of F = ACE + ADE + BCE + BDE with its cost measures marked: 12 gate inputs fed by input variables (the literals), 4 gate inputs fed by other gates, 16 gate inputs in all, 5 gates, the 4-input OR gate as the widest gate, and 2 levels.');
    // level bands behind the two columns of gates
    const cols = [1, 2].map((l) => Object.values(N.gates).filter((q) => q.level === l));
    cols.forEach((col, i) => {
      const x1 = Math.min(...col.map((q) => q.x)) - 12;
      const x2 = Math.max(...col.map((q) => q.x + q.w)) + 10;
      s += L.area(ox + x1, oy - 4, x2 - x1, N.H + 8, C.muted, 0.09, 8) + L.note(ox + (x1 + x2) / 2, 18, 'level ' + (i + 1), { size: 12.5 });
    });
    s += FG.at(ox, oy, N.svg);
    N.lits.forEach((q) => (s += G.dot(ox + q[0], oy + q[1], { color: C.acc, r: 4 })));
    N.inner.forEach((q) => (s += G.dot(ox + q[0], oy + q[1], { color: C.ana, r: 4 })));
    const lx = ox + N.W + 34;
    const rows = [
      [C.acc, m.literals + ' literals', 'gate inputs fed by an input variable'],
      [C.ana, m.inputs - m.literals + ' inner connections', 'gate inputs fed by another gate'],
      [null, m.inputs + ' gate inputs', 'all the dots together: ' + m.literals + ' + ' + (m.inputs - m.literals)],
      [null, m.gates + ' gates', 'every gate symbol counts once'],
      [null, 'widest gate: ' + m.maxFanIn + ' inputs', 'the OR gate; it sets the fan-in needed'],
      [null, m.levels + ' levels', 'gates on the longest path from input to F'],
    ];
    rows.forEach(([col, head, sub], i) => {
      const y = oy + 22 + i * 44;
      if (col) s += G.dot(lx - 14, y - 4.5, { color: col, r: 4.5 });
      s += G.text(lx, y, head, { size: 14, weight: 700, color: col || C.ink }) + G.text(lx, y + 18, sub, { size: 12.5, weight: 500, color: C.muted });
    });
    return s + G.close();
  }

  /** An 8-input AND from 2-input gates: balanced tree against chain. */
  function treeFig() {
    const wide = P.wide.forms[0].net;
    const tree = O.limitFanIn(wide, 2);
    const chain = O.limitFanIn(wide, 2, { chain: true });
    const mt = O.netMetrics(tree);
    const mc = O.netMetrics(chain);
    const T = FG.net(tree, { colW: 96, outName: 'Y', vGap: 14 });
    const K = FG.net(chain, { colW: 78, outName: 'Y', long: false, stub: 12 });
    const line = (m) => m.gates + ' gates · ' + m.levels + ' levels · ' + m.delay.toFixed(1) + ' ns';
    const W = Math.max(T.W + 250, K.W) + 20;
    const yK = 30 + T.H + 44;
    const H = yK + K.H + 34;
    let s = G.open(W, H, 'An 8-input AND built from 2-input AND gates in two ways. Balanced tree: four gates combine A and B, C and D, E and F, G and H; two gates combine their outputs in pairs; one gate gives Y. 7 gates in 3 levels. Chain: the first gate combines A and B, and each of the next six gates adds one more input, C to H. 7 gates in 7 levels.');
    s += L.title(10, 18, 'Balanced tree: ' + line(mt), { anchor: 'start', color: C.acc });
    s += FG.at(10, 30, T.svg);
    const nx = 10 + T.W + 34;
    ['Every input passes through', mt.levels + ' gates on its way to Y.', '', 'One 8-input gate would take', O.gateDelay('AND', 8).toFixed(1) + ' ns in this model, if the', 'technology offered it.'].forEach((t, i) => t && (s += G.text(nx, 30 + T.H / 2 - 44 + i * 19, t, { size: 13, weight: 600, color: C.muted })));
    s += L.title(10, yK - 12, 'Chain: ' + line(mc), { anchor: 'start' });
    s += FG.at(10, yK, K.svg);
    s += L.note(10, yK + K.H + 22, 'A and B pass through all ' + mc.levels + ' gates; H through one.', { anchor: 'start', size: 13 });
    return s + G.close();
  }

  /** The decomposition chart of F = ABD + CD + A'C'E + B'C'E: columns chosen by A B C, rows by D E. */
  const MUXF = P.mux.forms[0].net;
  function chartFig() {
    const cw = 50;
    const ch = 32;
    const x0 = 112;
    const y0 = 50;
    const val = (abc, de) => O.evalNet(MUXF, { A: (abc >> 2) & 1, B: (abc >> 1) & 1, C: abc & 1, D: (de >> 1) & 1, E: de & 1 });
    const pat = (abc) => [0, 1, 2, 3].map((de) => val(abc, de)).join('');
    const kind = (abc) => (pat(abc) === '0011' ? 'D' : pat(abc) === '0101' ? 'E' : '?');
    const col = (abc) => (kind(abc) === 'D' ? C.acc : C.ana);
    const W = x0 + 8 * cw + 228;
    const H = y0 + 4 * ch + 92;
    let s = G.open(W, H, 'Truth table of F as a chart with eight columns for A B C = 000 to 111 and four rows for D E = 00, 01, 10, 11. The columns 001, 011, 101, 110 and 111 all read 0, 0, 1, 1 from top to bottom, which is the value of D. The columns 000, 010 and 100 all read 0, 1, 0, 1, which is the value of E. Under the chart, g is 1 for the first kind of column and 0 for the second.');
    s += G.fx(x0 - 12, y0 - 9, 'ABC', { size: 15, anchor: 'end' }) + G.fx(x0 - 46, y0 + 2 * ch + 5, 'DE', { size: 15, anchor: 'end' });
    for (let c = 0; c < 8; c++) {
      const x = x0 + c * cw;
      s += L.area(x + 2, y0 - 26, cw - 4, 4 * ch + 26 + 78, col(c), 0.13, 6);
      s += G.text(x + cw / 2, y0 - 9, c.toString(2).padStart(3, '0'), { size: 13, mono: true, weight: 600, anchor: 'middle', color: C.muted, raw: true });
      for (let r = 0; r < 4; r++) s += G.text(x + cw / 2, y0 + r * ch + ch / 2 + 5.5, String(val(c, r)), { size: 16, mono: true, weight: 700, anchor: 'middle', color: val(c, r) ? C.ink : C.muted, raw: true });
      s += G.fx(x + cw / 2, y0 + 4 * ch + 26, kind(c), { size: 16, anchor: 'middle', color: col(c) });
      s += G.text(x + cw / 2, y0 + 4 * ch + 62, kind(c) === 'D' ? '1' : '0', { size: 16, mono: true, weight: 700, anchor: 'middle', color: col(c), raw: true });
    }
    for (let r = 0; r < 4; r++) s += G.text(x0 - 12, y0 + r * ch + ch / 2 + 5, r.toString(2).padStart(2, '0'), { size: 13, mono: true, weight: 600, anchor: 'end', color: C.muted, raw: true });
    s += G.rect(x0, y0, 8 * cw, 4 * ch, { rx: 0, fill: 'none', color: C.ink, width: 1.5 });
    for (let r = 1; r < 4; r++) s += G.line(x0, y0 + r * ch, x0 + 8 * cw, y0 + r * ch, { color: C.line, width: 1 });
    s += G.text(x0 - 12, y0 + 4 * ch + 26, 'the column is', { size: 12.5, weight: 600, anchor: 'end', color: C.muted });
    s += G.fx(x0 - 12, y0 + 4 * ch + 67, 'g =', { size: 16, anchor: 'end' });
    const lx = x0 + 8 * cw + 26;
    s += L.area(lx, y0 + 2, 16, 16, C.acc, 0.3, 4) + G.text(lx + 24, y0 + 15, 'reads 0 0 1 1 down the', { size: 13, weight: 600 }) + G.text(lx + 24, y0 + 33, 'column: a copy of D', { size: 13, weight: 600 });
    s += L.area(lx, y0 + 54, 16, 16, C.ana, 0.3, 4) + G.text(lx + 24, y0 + 67, 'reads 0 1 0 1 down the', { size: 13, weight: 600 }) + G.text(lx + 24, y0 + 85, 'column: a copy of E', { size: 13, weight: 600 });
    s += G.text(lx, y0 + 4 * ch + 26, 'only two kinds of column:', { size: 13, weight: 600, color: C.muted }) + G.text(lx, y0 + 4 * ch + 44, 'one bit, g, tells which', { size: 13, weight: 600, color: C.muted });
    s += G.fx(lx, y0 + 4 * ch + 68, 'g = AB + C', { size: 15.5 });
    return s + G.close();
  }

  /** The decomposition as two blocks with their gates inside. */
  function decompFig() {
    const W = 660;
    const H = 256;
    let s = G.open(W, H, 'The decomposed circuit in two dashed blocks. The first block has inputs A, B and C: an AND gate of A and B feeds an OR gate with C, which gives g. The second block has inputs g, D and E: an AND gate of g and D, an inverter for g followed by an AND gate with E, and an OR gate of the two AND outputs, which gives F. Each block has three inputs and one output.');
    const b1 = [70, 30, 196, 158];
    const b2 = [342, 12, 250, 206];
    [b1, b2].forEach((b) => (s += G.rect(b[0], b[1], b[2], b[3], { rx: 12, fill: C.acc, fillOpacity: 0.05, color: C.acc, width: 1.6, dash: '6 5' })));
    const g1 = G.gate('and', 104, 80, { h: 40 });
    const g2 = G.gate('or', 186, 90, { h: 40 });
    const n3 = G.gate('not', 392, 146, { h: 26 });
    const g4 = G.gate('and', 446, 62, { h: 40 });
    const g5 = G.gate('and', 446, 156, { h: 40 });
    const g6 = G.gate('or', 524, 109, { h: 40 });
    // block 1
    [['A', g1.ins[0]], ['B', g1.ins[1]]].forEach(([n, p]) => (s += G.wire([[34, p[1]], p]) + G.fx(28, p[1] + 5, n, { size: 15, anchor: 'end' })));
    s += G.wire([[34, 140], [166, 140], [166, g2.ins[1][1]], g2.ins[1]]) + G.fx(28, 145, 'C', { size: 15, anchor: 'end' });
    s += G.wire([g1.out, g2.ins[0]]);
    // g between the blocks, with its two branches
    const xg = 366;
    s += G.wire([g2.out, [xg, g2.out[1]], [xg, g4.ins[1][1]], g4.ins[1]], { color: C.acc }) + G.wire([[xg, g2.out[1]], [xg, n3.ins[0][1]], n3.ins[0]], { color: C.acc }) + G.dot(xg, g2.out[1], { color: C.acc });
    s += G.fx(298, g2.out[1] - 9, 'g', { size: 16, color: C.acc, anchor: 'middle' });
    s += G.wire([n3.out, g5.ins[0]], { color: C.acc }) + G.fx((n3.out[0] + g5.ins[0][0]) / 2, n3.out[1] - 8, '~g', { size: 14, color: C.acc, anchor: 'middle' });
    // block 2
    s += G.wire([[314, g4.ins[0][1]], g4.ins[0]]) + G.fx(308, g4.ins[0][1] + 5, 'D', { size: 15, anchor: 'end' });
    s += G.wire([[314, g5.ins[1][1]], g5.ins[1]]) + G.fx(308, g5.ins[1][1] + 5, 'E', { size: 15, anchor: 'end' });
    s += L.route(g4.out, g6.ins[0], 506) + L.route(g5.out, g6.ins[1], 506);
    s += G.wire([g6.out, [618, g6.out[1]]]) + G.fx(624, g6.out[1] + 5, 'F', { size: 15 });
    s += g1.svg + g2.svg + n3.svg + g4.svg + g5.svg + g6.svg;
    s += G.fx(b1[0] + b1[2] / 2, b1[1] + b1[3] - 14, 'g = AB + C', { size: 15, anchor: 'middle' });
    s += G.fx(b2[0] + b2[2] / 2, b2[1] + b2[3] - 12, 'F = gD + ~gE', { size: 15, anchor: 'middle' });
    s += L.note(b1[0] + b1[2] / 2, b1[1] + b1[3] + 20, '3 inputs: A, B, C', { size: 12.5, color: C.acc });
    s += L.note(b2[0] + b2[2] / 2, b2[1] + b2[3] + 20, '3 inputs: g, D, E', { size: 12.5, color: C.acc });
    s += L.note(b1[0] + b1[2] / 2, b1[1] + b1[3] + 40, 'each dashed block fits', { size: 12.5 }) + L.note(b1[0] + b1[2] / 2, b1[1] + b1[3] + 58, 'one look-up table', { size: 12.5 });
    return s + G.close();
  }

  /** The factored function as OR–AND and as NOR–NOR. */
  const NORNOR = { out: 'G3', gates: { G1: gate('NOR', 'A', 'B'), G2: gate('NOR', 'C', 'D'), G3: gate('NOR', 'G1', '~E', 'G2') } };
  function norFig(nar) {
    const o = { colW: 104, vGap: 26 };
    const panel = (net, expr, title, color) => {
      const N = FG.net(net, o);
      const w = Math.max(N.W + 30, G.fxW(expr, 15) + 8);
      return { svg: FG.at((w - N.W) / 2, 0, N.svg) + G.fx(w / 2, N.H + 24, expr, { size: 15, anchor: 'middle' }), w, h: N.H + 34, title, color };
    };
    return FG.panels(
      [panel(FACT, 'F = (A + B)(C + D)E', 'OR–AND: the factored form'), panel(NORNOR, 'F = ~{~{A + B} + ~{C + D} + ~E}', 'NOR–NOR: 3 NOR gates, 2 levels', C.acc)],
      'Left: the factored circuit, an OR of A and B and an OR of C and D feeding a 3-input AND gate together with E. Right: the same function with NOR gates only: a NOR of A and B, a NOR of C and D, and a 3-input NOR of those two outputs and E-bar.',
      { gap: 78, pad: 6, stack: nar, arrows: nar ? null : [['bubble', 'pairs']], arrowDy: -22 }
    );
  }

  /** The decomposed multiplexer with NAND gates. */
  const NANDMUX = { out: 'N6', gates: {
    N1: gate('NAND', 'A', 'B'), N2: Object.assign(gate('NAND', 'N1', '~C'), { tag: 'g' }), N3: Object.assign(gate('NOT', 'N2'), { tag: '~g', y: 112 }),
    N4: Object.assign(gate('NAND', 'N2', 'D'), { col: 4 }), N5: gate('NAND', 'N3', 'E'), N6: gate('NAND', 'N4', 'N5'),
  } };
  function nandMuxFig() {
    const N = FG.net(NANDMUX, { colW: 104, tags: true, wire: { N2: C.acc, N3: C.acc }, long: false });
    const W = N.W + 24;
    const H = N.H + 44;
    return G.open(W, H, 'The decomposed function with NAND gates. A NAND of A and B feeds a NAND together with C-bar: its output is g. A NAND of g and D, and a NAND of g-bar (from an inverter) and E, feed the output NAND, which gives F. Five NAND gates and one inverter.') +
      FG.at(12, 6, N.svg) + L.note(W / 2, H - 8, '5 NAND gates and 1 inverter · C enters complemented · 5 levels') + G.close();
  }

  /** NAND circuit to analyze, and the same circuit with the expression of every signal. */
  const NAND_NET = { out: 'G4', gates: { G1: Object.assign(gate('NAND', 'A', 'B'), { tag: 'P_1' }), G2: Object.assign(gate('NAND', 'C', 'D'), { tag: 'P_2' }), G3: Object.assign(gate('NAND', 'G1', 'E'), { tag: 'P_3' }), G4: gate('NAND', 'G3', 'G2') } };
  function analysisFig(solved) {
    const N = FG.net(NAND_NET, { colW: solved ? 150 : 112, tags: !solved, long: false, vGap: solved ? 34 : 22, outName: solved ? 'F = ~AE + ~BE + CD' : 'F' });
    const W = N.W + 24;
    const H = N.H + (solved ? 30 : 12);
    let s = G.open(W, H, solved
      ? 'The NAND circuit with the expression of every signal: P1 is the complement of A B, P2 the complement of C D, P3 = A B + E-bar, and F = A-bar E + B-bar E + C D. The output gate is at level 1, the gates of P3 and P2 at level 2, the gate of P1 at level 3.'
      : 'A NAND circuit: P1 = NAND(A, B), P2 = NAND(C, D), P3 = NAND(P1, E), F = NAND(P3, P2)');
    s += FG.at(12, 6, N.svg);
    if (solved) {
      const lab = (id, expr, dy) => (s += G.fx(12 + N.gates[id].out[0] + 5, 6 + N.gates[id].out[1] + dy, expr, { size: 15, color: C.acc }));
      lab('G1', 'P_1 = ~{AB}', -9);
      lab('G3', 'P_3 = AB + ~E', -9);
      lab('G2', 'P_2 = ~{CD}', -9);
      [['G1', 3], ['G3', 2], ['G2', 2], ['G4', 1]].forEach(([id, lv]) => (s += L.note(12 + N.gates[id].x + 22, 6 + N.gates[id].bot + 17, 'level ' + lv, { size: 12.5 })));
    }
    return s + G.close();
  }

  /** Literals against delay for the forms of the two example functions (computed from the netlists). */
  function tradeFig() {
    const W = 640;
    const H = 318;
    const pl = L.plot({ x: 64, y: 16, w: 372, h: 236, x0: 0, x1: 14, y0: 0, y1: 5 });
    const series = [
      { color: C.acc, forms: P.shared.forms, labels: { flat: [6, -11, 'start'], factored: [0, 22, 'middle'] } },
      { color: C.ana, forms: P.mux.forms, labels: { flat: [2, 23, 'middle'], factored: [10, -9, 'start'], decomposed: [0, -13, 'middle'] } },
    ];
    let s = G.open(W, H, 'A plot of the delay of the slowest path against the number of literals. The first function goes from 12 literals and 2.9 ns as a flat sum of products to 5 literals and 2.3 ns factored: smaller and faster. The second goes from 11 literals and 2.9 ns flat, to 8 literals and 4.0 ns factored, to 5 literals and 4.5 ns decomposed: smaller but slower.');
    s += pl.xticks([0, 2, 4, 6, 8, 10, 12, 14]) + pl.yticks([0, 1, 2, 3, 4, 5]) + pl.frame();
    s += pl.xlabel('literals (a measure of area)') + pl.ylabel('delay of the slowest path (ns)', 40);
    series.forEach((sr) => {
      const pts = sr.forms.map((f) => {
        const m = O.netMetrics(f.net);
        return { x: m.literals, y: m.delay, id: f.id, name: f.name };
      });
      for (let i = 1; i < pts.length; i++) {
        const a = [pl.X(pts[i - 1].x), pl.Y(pts[i - 1].y)];
        const b = [pl.X(pts[i].x), pl.Y(pts[i].y)];
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
        s += G.arrow(a[0] + u[0] * 8, a[1] + u[1] * 8, b[0] - u[0] * 8, b[1] - u[1] * 8, { color: sr.color, width: 2 });
      }
      pts.forEach((q) => {
        const lb = sr.labels[q.id];
        s += pl.point(q.x, q.y, { color: sr.color, r: 5 });
        s += G.text(pl.X(q.x) + lb[0], pl.Y(q.y) + lb[1], q.name.replace('Flat', 'flat').replace('Factored', 'factored').replace('Decomposed', 'decomposed'), { size: 12.5, weight: 700, anchor: lb[2], color: FG.halo(sr.color, 3) });
      });
    });
    const lx = 458;
    s += G.line(lx, 34, lx + 22, 34, { color: C.acc, width: 2.4 }) + G.fx(lx, 58, 'F = ACE + ADE', { size: 14 }) + G.fx(lx + 20, 78, '+ BCE + BDE', { size: 14 });
    s += G.text(lx, 98, 'factoring: smaller and faster', { size: 12.5, weight: 700, color: C.acc });
    s += G.line(lx, 136, lx + 22, 136, { color: C.ana, width: 2.4 }) + G.fx(lx, 160, 'F = ABD + CD', { size: 14 }) + G.fx(lx + 20, 180, '+ ~A~CE + ~B~CE', { size: 14 });
    s += G.text(lx, 200, 'smaller, but more levels:', { size: 12.5, weight: 700, color: C.ana }) + G.text(lx, 218, 'slower', { size: 12.5, weight: 700, color: C.ana });
    return s + G.close();
  }

  /* ------------------------------------------------------------------ lesson */
  EL.lesson({
    id: 'multilevel-synthesis',
    subcategory: 'logic',
    title: 'Multilevel synthesis and optimization',
    summary: 'Why the minimal two-level sum of products is not always the best circuit, and how factoring, functional decomposition and NAND/NOR conversion produce smaller multilevel circuits — trading literals and gates against levels of delay, the way synthesis tools do.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Explain why fan-in limits, look-up-table sizes and area make two-level circuits impractical for many functions',
      'Factor an expression and decompose a function into smaller sub-functions, and count the cost before and after',
      'Compare circuits by gates, literals, gate inputs and levels, and relate levels to delay',
      'Convert a multilevel AND/OR circuit to NAND or NOR gates and analyze a multilevel circuit back to an expression',
      'Describe the main steps a synthesis tool performs: netlist generation, gate optimization and technology mapping',
    ],
    references: [
      { book: 'brown', where: 'Chapter 8, sections 8.1 Multilevel Synthesis (factoring, functional decomposition, NAND and NOR networks) and 8.2 Analysis of Multilevel Circuits; Chapter 10, section 10.1 Synthesis' },
      { book: 'mano', where: 'Chapter 3, section 3-2 Technology Mapping' },
    ],
    tags: ['multilevel synthesis', 'factoring', 'functional decomposition', 'fan-in', 'literal count', 'gate input cost', 'technology mapping', 'NAND', 'NOR', 'synthesis'],
    blocks: [
      {
        type: 'text',
        md:
          'A [[Karnaugh map]] gives the cheapest **two-level** circuit: one level of AND gates feeding one OR gate (or the dual). Two levels are fast — every signal passes through just two gates — and for small functions they are hard to beat. But they have limits:\n\n' +
          '* **[[Fan-in]]**. A gate with many inputs is slow and large. In CMOS, an $n$-input NAND has $n$ transistors in series; beyond about four inputs it is better to build a tree of smaller gates. A sum of eight 4-literal products cannot be built as drawn.\n' +
          '* **[[Look-up table|Look-up tables]]**. An FPGA implements logic in LUTs with a fixed number of inputs, typically 4 to 6. A function of seven variables does not fit in one LUT, however few products it has.\n' +
          '* **Repetition**. Two-level forms often repeat the same sub-expression in many products, and each repeat costs gates and wires.\n\n' +
          '**Multilevel synthesis** builds circuits with more than two levels of gates to save area and to fit the available building blocks. The price is usually extra delay — and choosing the right balance is the art.',
      },

      { type: 'text', md: '## Factoring' },
      {
        type: 'text',
        md: 'Take $F = A\\,C\\,E + A\\,D\\,E + B\\,C\\,E + B\\,D\\,E$. It is already a minimal sum of products: no K-map group can be made larger. Yet every product contains $E$, and the rest is a product of two sums in disguise. The distributive law, applied in reverse, pulls the common parts out — that is [[Factoring|factoring]]:',
      },
      {
        type: 'formula',
        tex: R`F = E\,(A\,C + A\,D + B\,C + B\,D) \\ \quad = E\,(A\,(C + D) + B\,(C + D)) \\ \quad = (A + B)(C + D)\,E`,
        caption: 'Twelve literals in four products shrink to five literals in three gates.',
        where: [
          ['A \\dots E', 'input variables'],
          ['F', 'the output; every form has the same truth table'],
        ],
      },
      { type: 'figure', svg: sharedFig(false), svgNarrow: sharedFig(true), caption: 'The same function before and after factoring. Both have two levels here, so factoring saved area without costing speed — the narrower gates are even a little faster.' },
      {
        type: 'text',
        md:
          'To compare circuits we need **cost measures**. The usual ones are counted on the circuit, not the expression:\n\n' +
          '* **gates** — every gate counts once (inverters on inputs are often ignored when both polarities of each input are available);\n' +
          '* **[[Literal|literals]]** — appearances of input variables, i.e. connections from the inputs into the logic;\n' +
          '* **gate inputs** — all input pins together, including those fed by other gates; a good estimate of wiring and transistor count;\n' +
          '* **levels** — the largest number of gates on any path from an input to the output, a rough measure of delay.',
      },
      { type: 'figure', svg: costFig(), caption: 'The four measures counted on the two-level circuit: every dot is one gate input. Count the factored circuit of the figure above in the same way, then compare with the table.' },
      {
        type: 'table',
        caption: 'The function $F$ above in both forms, and the 4-input parity function as a sum of minterms and as a tree of XOR gates. Widest = most inputs on one gate; delay of the slowest path in the model used in this lesson: a gate takes 0.4 ns + 0.3 ns per input, an XOR 1.6 ns, a NOT 0.5 ns.',
        head: ['Circuit', 'Gates', 'Literals', 'Gate inputs', 'Widest', 'Levels', 'Delay'],
        rows: [
          ['$F$ as flat SOP', '5', '12', '16', '4', '2', '2.9 ns'],
          ['$F$ factored', '3', '5', '7', '3', '2', '2.3 ns'],
          ['Parity, 8 minterms', '9', '32', '40', '8', '2', '4.4 ns'],
          ['Parity, XOR tree', '3', '4', '6', '2', '2', '3.2 ns'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Factor $G = P\\,Q\\,R + P\\,Q\\,S + P\\,T$ as far as you can. How many literals does the factored form have?',
          answer: 5,
          tolerance: 0,
          explain: '$G = P\\,(Q\\,R + Q\\,S + T) = P\\,(Q\\,(R + S) + T)$: the literals are $P, Q, R, S, T$ — five, against eight in the sum of products.',
        },
      },

      { type: 'text', md: '## Fan-in limits and gate trees' },
      {
        type: 'text',
        md: 'When a gate needs more inputs than the technology allows, it is split into a tree of smaller gates of the same kind (AND, OR and XOR are associative, so the grouping does not matter). A **balanced** tree keeps the levels low; a **chain**, where each gate adds one more input, is just as cheap but much slower.',
      },
      {
        type: 'formula',
        tex: R`N_{gates} = \lceil \frac{n - 1}{k - 1} \rceil \qquad L_{tree} = \lceil \log_k n \rceil`,
        caption: 'An $n$-input AND, OR or XOR from $k$-input gates. Each $k$-input gate reduces the number of signals by $k - 1$. For $n = 8$, $k = 2$: 7 gates in 3 levels (a chain would need 7 levels).',
        where: [
          ['n', 'number of inputs of the wide gate'],
          ['k', 'largest fan-in allowed'],
          ['N_{gates}', 'number of $k$-input gates needed'],
          ['L_{tree}', 'number of levels of a balanced tree'],
        ],
      },
      { type: 'figure', svg: treeFig(), caption: 'An 8-input AND from 2-input gates, both ways. The gate count is the same; only the arrangement differs, and with it the longest path. The delays use the model of the table above (1.0 ns for a 2-input gate).' },
      {
        type: 'sim',
        id: 'factoring-explorer',
        caption: 'Switch between the forms of each function and watch the table. Then set a fan-in limit: the flat sum of products grows the most, because its wide gates turn into trees. The colored path is the slowest one.',
      },

      { type: 'text', md: '## Functional decomposition' },
      {
        type: 'text',
        md:
          'Factoring rearranges an expression. [[Functional decomposition|Functional decomposition]] goes further: it looks for a **new signal** that captures part of the function, so that the rest can be written in terms of that signal. Consider',
      },
      {
        type: 'formula',
        tex: R`F = A\,B\,D + C\,D + \overline{A}\,\overline{C}\,E + \overline{B}\,\overline{C}\,E`,
        caption: 'A minimal sum of products of five variables: 4 products, 11 literals. As a whole it needs a 5-input LUT.',
        where: [['A \\dots E', 'input variables']],
      },
      {
        type: 'text',
        md:
          'Write the truth table with $A, B, C$ choosing a column and $D, E$ choosing a row. Each of the eight columns is one of only **two** patterns: either $F = D$ (columns $A\\,B\\,C$ = 001, 011, 101, 110, 111) or $F = E$ (columns 000, 010, 100). So $A$, $B$ and $C$ matter only through *which* pattern they select — one bit of information. Call that bit $g$: it is 1 exactly in the first group of columns, which is $g = A\\,B + C$. Then',
      },
      { type: 'figure', svg: chartFig(), caption: 'The truth table of $F$ arranged as a chart. Read each column from top to bottom: it is either a copy of $D$ or a copy of $E$, never anything else.' },
      {
        type: 'formula',
        tex: R`g = A\,B + C \qquad F = g\,D + \overline{g}\,E`,
        caption: 'The decomposed form: two 3-input functions in series. In a 4-input-LUT FPGA it takes two LUTs instead of a function that does not fit in one. As gates: 5 literals instead of 11 — but more levels.',
        where: [
          ['g', 'the new intermediate signal, a function of $A, B, C$ only'],
          ['F', 'now a function of $g$, $D$ and $E$ — a 2-to-1 multiplexer with select $g$'],
        ],
      },
      { type: 'figure', svg: decompFig(), caption: 'The decomposition as two blocks, with one way to build each from gates. The signal $g$ is made once and used twice. Finding such a split by hand is guesswork; synthesis tools search for them systematically.' },
      {
        type: 'callout',
        kind: 'note',
        title: 'Factoring versus decomposition',
        md: 'Both produce multilevel circuits. **Factoring** uses the algebra of the expression you have (common literals and sub-expressions). **Decomposition** finds new intermediate functions, possibly ones that never appear as a sub-expression of the original, like $g$ above whose complement is hidden in two different products. In this example the factored form $(A\\,B + C)\\,D + (\\overline{A} + \\overline{B})\\,\\overline{C}\\,E$ needs 8 literals; the decomposition reuses $g$ for both halves and needs 5.',
      },

      { type: 'text', md: '## Multilevel NAND and NOR circuits' },
      {
        type: 'text',
        md:
          'Real libraries prefer NAND and NOR gates ([universal gates lesson](#lesson-universal-gates)). A two-level AND–OR circuit becomes NAND–NAND, and OR–AND becomes NOR–NOR, by [[Bubble pushing|bubble pushing]]. The same works for any number of levels: if the levels **alternate** AND, OR, AND, OR…, add a bubble pair on every wire between levels and every gate becomes a NAND (or NOR). Where two gates of the same kind follow each other, or an input enters at an odd level, the bubble pair cannot be absorbed and you need an inverter — or the complemented input.\n\n' +
          'The factored $F = (A + B)(C + D)\\,E$ is a product of sums, so it maps straight to NOR–NOR. The single literal $E$ enters the output NOR complemented:',
      },
      { type: 'figure', svg: norFig(false), svgNarrow: norFig(true), caption: 'A bubble pair on each wire between the levels turns the OR gates into NORs and the AND gate into an OR with inverted inputs, which is a NOR too. The input $E$ has no partner bubble, so it must be supplied as $\\overline{E}$.' },
      {
        type: 'text',
        md: 'For the decomposed multiplexer, $g = A\\,B + C$ becomes $g = \\text{NAND}(\\text{NAND}(A, B), \\overline{C})$ and $F = \\text{NAND}(\\text{NAND}(g, D), \\text{NAND}(\\overline{g}, E))$, with one inverter to make $\\overline{g}$: five NANDs and a NOT.',
      },
      { type: 'figure', svg: nandMuxFig(), caption: 'The decomposed function mapped onto NAND gates. The shared signal $g$ (blue) feeds one output-side NAND directly and the other through the inverter.' },

      { type: 'text', md: '## Analyzing a multilevel circuit' },
      {
        type: 'text',
        md: 'Going the other way — from a circuit back to its function — is a matter of bookkeeping: label every gate output, write each label as an expression of its inputs, working from the inputs toward the output, and simplify at the end.',
      },
      { type: 'figure', svg: analysisFig(false), caption: 'A three-level NAND circuit with its internal signals labeled.' },
      {
        type: 'example',
        title: 'What does this NAND circuit compute?',
        problem: 'Find $F$ as a sum of products.',
        steps: [
          'First level: $P_1 = \\overline{A\\,B}$ and $P_2 = \\overline{C\\,D}$.',
          'Second level: $P_3 = \\overline{P_1\\,E} = \\overline{P_1} + \\overline{E} = A\\,B + \\overline{E}$ (De Morgan, then $\\overline{\\overline{A\\,B}} = A\\,B$).',
          'Output: $F = \\overline{P_3\\,P_2} = \\overline{P_3} + \\overline{P_2} = \\overline{A\\,B + \\overline{E}} + C\\,D$.',
          'Simplify the first part with De Morgan: $\\overline{A\\,B + \\overline{E}} = \\overline{A\\,B}\\cdot E = (\\overline{A} + \\overline{B})\\,E$.',
        ],
        answer: '$F = \\overline{A}\\,E + \\overline{B}\\,E + C\\,D$ — 4 NAND gates and 3 levels for a function whose two-level form needs 4 gates and 2 levels.',
        solved: { svg: analysisFig(true), caption: 'The circuit with the expression of every signal, written from the inputs toward the output. The levels are counted from the output, as the shortcut below uses them.' },
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'A shortcut for NAND circuits',
        md: 'Count the levels from the output: a NAND at an **odd** level (1, 3, …) acts as an OR of its complemented inputs, a NAND at an **even** level as an AND. Inputs that enter at an odd level appear complemented in the result — here $E$ enters at level 2, so it appears true; $A$ and $B$ enter at level 3 and appear complemented.',
      },

      { type: 'text', md: '## Cost against speed' },
      {
        type: 'text',
        md:
          'Every transformation above saved literals; several cost levels. The decomposed multiplexer has 5 literals but 5 levels (counting the inverter), against 11 literals and 2 levels for the flat form, and in the delay model of the explorer its slowest path is 4.5 ns against 2.9 ns. Which is better depends on the goal:\n\n' +
          '* when the path is not [[Critical path|critical]], take the smallest circuit;\n' +
          '* on the critical path, keep few levels and narrow gates — sometimes by *duplicating* logic or flattening it back toward two levels;\n' +
          '* in an FPGA, count LUTs and LUT levels rather than gates: a sub-function with up to $k$ inputs costs one LUT whatever its gate count.',
      },
      { type: 'figure', svg: tradeFig(), caption: 'Area against delay for the circuits of this lesson, with the numbers of the explorer. Each arrow is one transformation. Factoring the first function was free; the second function gets smaller only by getting slower, and the designer has to choose a point.' },
      {
        type: 'steps',
        title: 'What a synthesis tool does',
        items: [
          { title: 'Netlist generation', md: 'The HDL code is translated into a network of generic logic: Boolean equations, adders, multiplexers and flip-flops, without regard to the target.' },
          { title: 'Gate optimization', md: 'Technology-independent clean-up and restructuring: remove redundant logic, find common sub-expressions shared by several outputs, factor, decompose, flatten where speed matters. The cost functions are literals or gate inputs, under delay constraints.' },
          { title: 'Technology mapping', md: 'The optimized network is covered with the cells that really exist: gates of a standard-cell library for an ASIC (NAND, NOR, AOI cells…), or LUTs of a given size for an FPGA. Each cover has an area and a delay.' },
          { title: 'Timing-driven iteration', md: 'After placement and routing the real delays are known; paths that miss the clock target are restructured, sped up with larger cells, or duplicated.' },
        ],
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'Why you still learn this by hand',
        md: 'Nobody factors a 32-bit adder by hand today; the [[Synthesis|synthesis]] tool does. But the tool optimizes what you describe, under the constraints you give it. Knowing how factoring, decomposition and mapping trade area for speed lets you write HDL that synthesizes well, read the timing reports, and recognize when a different architecture would help more than any optimization could.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A design meets its area budget but one path is too slow. Which change is most likely to help that path?',
          choices: [
            'Flatten the logic on that path toward fewer levels, even if it costs more gates',
            'Factor the logic on that path to save more literals',
            'Replace the balanced gate trees on that path with chains',
            'Decompose the logic on that path into more, smaller blocks',
          ],
          answer: 0,
          explain: 'Delay grows with the number of levels (and gate width). Factoring and decomposition usually add levels; chains are the slowest tree shape. Spending area to cut levels is the usual fix for a critical path.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'Two-level SOP is fast but can need impossible **fan-in**, overflow a **LUT**, and repeat sub-expressions.',
          '**Factoring** pulls common literals out: $A\\,C\\,E + A\\,D\\,E + B\\,C\\,E + B\\,D\\,E$ becomes $(A + B)(C + D)\\,E$ — 12 literals become 5.',
          '**Functional decomposition** introduces a new signal: $F = g\\,D + \\overline{g}E$ with $g = A\\,B + C$ splits a 5-input function into two 3-input ones.',
          'An $n$-input gate from $k$-input gates needs $\\lceil (n - 1)/(k - 1) \\rceil$ gates in $\\lceil \\log_k n \\rceil$ levels as a balanced tree.',
          'Measure **cost** in gates, literals and gate inputs; measure **speed** in levels and path delay. Multilevel circuits usually trade one for the other.',
          'Alternating AND/OR levels convert to NAND or NOR by **bubble pushing**; to analyze a circuit, label every gate output and work from the inputs to the output.',
          'Synthesis tools generate a netlist, optimize it independently of technology, then **map** it onto the cells or LUTs of the target.',
        ],
      },
    ],
    quiz: [
      {
        type: 'multi',
        q: 'Why might a designer (or tool) prefer a multilevel circuit to the minimal two-level sum of products?',
        choices: [
          'The SOP needs gates with more inputs than the technology allows',
          'The function has more inputs than one look-up table',
          'Common sub-expressions can be shared, saving area',
          'Multilevel circuits always have fewer levels of delay',
        ],
        answer: [0, 1, 2],
        explain: 'Multilevel circuits save area and fit fan-in and LUT limits, but they usually have **more** levels, not fewer.',
      },
      {
        type: 'numeric',
        q: 'How many literals does $F = W\\,X\\,Y + W\\,X\\,Z + W\\,V$ have, and how many after factoring it as $W\\,(X\\,(Y + Z) + V)$? Enter the **saving** (literals before minus literals after).',
        answer: 3,
        tolerance: 0,
        calc: [{ expr: '3+3+2', label: 'Literals before: one per letter in each product' }, { expr: 'Ans-5', label: 'Minus the 5 literals of the factored form' }],
        explain: 'Before: 3 + 3 + 2 = 8 literals. After: $W, X, Y, Z, V$ = 5 literals. Saving: 3.',
      },
      {
        type: 'numeric',
        q: 'A 16-input AND function must be built from gates with at most 4 inputs. How many gates does a balanced tree need?',
        answer: 5,
        tolerance: 0,
        calc: '(16-1)/(4-1)',
        explain: '$\\lceil (16 - 1)/(4 - 1) \\rceil = 5$: four 4-input ANDs, then one more combining their outputs, in $\\log_4 16 = 2$ levels.',
      },
      {
        type: 'tf',
        q: 'Factoring an expression never changes its truth table.',
        answer: true,
        explain: 'Factoring applies the distributive law and other identities: the circuit changes, the function does not.',
      },
      {
        type: 'text',
        q: 'Factor $X\\,Y + X\\,Z$ into a product with as few literals as possible. (Write it like `A(B+C)`.)',
        answer: ['X(Y+Z)', 'X(Z+Y)', '(Y+Z)X', '(Z+Y)X', 'X (Y + Z)', 'X(Y + Z)', 'X·(Y+Z)', 'X*(Y+Z)', 'X.(Y+Z)', 'X (Y+Z)'],
        explain: 'Pull out the common literal: $X\\,(Y + Z)$ — three literals instead of four.',
      },
      {
        type: 'mcq',
        q: 'In functional decomposition of $F(A, B, C, D, E)$ with $A, B, C$ choosing the columns of the truth table, all eight columns turn out to be one of just two patterns. What does that tell you?',
        choices: [
          'F can be written as a function of D, E and one new signal g(A, B, C)',
          'F does not depend on A, B or C',
          'F is a two-level function',
          'F needs at least eight look-up tables',
        ],
        answer: 0,
        explain: 'Two different patterns means that $A, B, C$ only decide *which* pattern applies — one bit, the new signal $g$. Then $F = h(g, D, E)$.',
      },
      {
        type: 'match',
        q: 'Match each cost measure with what it counts.',
        pairs: [
          ['Literals', 'appearances of input variables'],
          ['Gate inputs', 'all gate input pins, including internal ones'],
          ['Levels', 'gates on the longest input-to-output path'],
          ['Fan-in', 'inputs of a single gate'],
        ],
        explain: 'Literals and gate inputs measure size; levels measure speed; fan-in is the width of a single gate, limited by the technology.',
      },
      {
        type: 'order',
        q: 'Put the phases of logic synthesis in order.',
        items: ['Generate a netlist from the HDL', 'Optimize the logic independently of the technology', 'Map the logic onto library cells or LUTs', 'Restructure the paths that miss timing'],
        explain: 'Translate, optimize in generic form, cover with the real building blocks, then fix what timing analysis reports.',
      },
      {
        type: 'mcq',
        q: 'A circuit has a NAND gate at the output whose inputs are NAND gates fed directly by inputs. Which function does it compute?',
        choices: ['A sum of products (AND–OR)', 'A product of sums (OR–AND)', 'An XOR of the inputs', 'The complement of a sum of products'],
        answer: 0,
        explain: 'NAND–NAND is AND–OR with a bubble pair on each internal wire: the output NAND acts as an OR of complemented inputs, canceling the bubbles of the first-level NANDs.',
      },
      { type: 'gen', exercise: 'fanin-tree' },
    ],
  });
})();
