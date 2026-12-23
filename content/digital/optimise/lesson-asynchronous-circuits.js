/* Digital → State machines — lesson: asynchronous circuits, races and hazards */
(function () {
  'use strict';
  const R = String.raw;
  const O = EL.optKit;
  const FG = O.fig;
  const G = FG.S;
  const L = FG.L;
  const C = FG.C;

  /* ------------------------------------------------------------------ figures */
  /** A clocked machine beside the asynchronous model: the same loop, with a register or with nothing but delays in it. */
  function modelFig(nar) {
    const pw = 362;
    const ph = 238;
    const panel = (clocked) => {
      const bx = 104;
      const bw = 150;
      let s = L.block(bx, 12, bw, 104, ['combinational', 'logic']);
      s += G.arrow(24, 42, bx, 42, { color: C.wire }) + G.text(bx - 8, 34, 'x_1 … x_n', { size: 13.5, weight: 700, anchor: 'end' });
      s += G.arrow(bx + bw, 42, bx + bw + 84, 42, { color: C.wire }) + G.text(bx + bw + 8, 34, 'z_1 … z_m', { size: 13.5, weight: 700 });
      // the loop: out of the logic on the right, through the box under it, back in on the left
      const yl = 92;
      const yb = 170;
      const xr = bx + bw + 76;
      const xl = bx - 76;
      const cx = bx + bw / 2;
      const col = clocked ? C.ink : C.warn;
      s += G.wire([[bx + bw, yl], [xr, yl], [xr, yb], [cx + 62, yb]]) + G.head(cx + 58, yb, Math.PI, { color: C.wire, head: 9 });
      s += G.wire([[cx - 58, yb], [xl, yb], [xl, yl], [bx - 6, yl]]) + G.head(bx, yl, 0, { color: C.wire, head: 9 });
      s += G.text(bx + bw + 8, yl - 8, 'Y_1 … Y_k', { size: 13.5, weight: 700, color: C.acc });
      s += G.text(bx - 12, yl - 8, 'y_1 … y_k', { size: 13.5, weight: 700, anchor: 'end', color: C.acc });
      s += L.block(cx - 58, yb - 21, 116, 42, clocked ? 'k flip-flops' : 'Δ_1 … Δ_k', { color: col, textColor: col, size: 13.5 });
      if (clocked) {
        s += G.path('M' + (cx - 8) + ',' + (yb + 21) + ' L' + cx + ',' + (yb + 11) + ' L' + (cx + 8) + ',' + (yb + 21), { width: 1.8 });
        s += G.wire([[cx, yb + 21], [cx, yb + 38], [cx - 26, yb + 38]], { color: C.acc }) + G.text(cx - 32, yb + 42.5, 'clock', { size: 13, weight: 700, anchor: 'end', color: C.acc });
        s += L.note(cx, yb + 62, 'the state changes only at a clock edge', { size: 12.5, color: C.ink });
      } else {
        s += L.note(cx, yb + 42, 'gate and wire delays: the only memory', { size: 12.5 });
        s += L.note(cx, yb + 62, 'stable when every y_i = Y_i', { size: 13.5, color: C.ink });
      }
      return { svg: s, w: pw, h: ph, title: clocked ? 'Clocked machine: a register in the loop' : 'Asynchronous circuit: only delays in the loop', color: clocked ? C.ink : C.acc };
    };
    return FG.panels([panel(true), panel(false)], 'Two block diagrams. Left, a clocked machine: combinational logic with inputs x and outputs z, whose next-state outputs Y1 to Yk go through k flip-flops with a clock and come back as the present-state inputs y1 to yk. Right, the model of an asynchronous circuit: the same loop, but Y1 to Yk come back as y1 to yk through nothing but the delays Delta 1 to Delta k; the circuit is stable when every y equals its Y.', { gap: 12, pad: 6, stack: nar });
  }

  /** The C-element: Y = ab + ay + by with the output fed back. */
  function celFig() {
    const W = 500;
    const H = 256;
    let s = G.open(W, H, 'Gate circuit of Y = ab + ay + by: three AND gates feed a three-input OR gate. The first AND gate has inputs a and b, the second a and y, the third b and y. The OR output Y is the state variable: it leaves the circuit as y and is fed back to the second and third AND gates.');
    const g1 = G.gate('and', 196, 50, { h: 40 });
    const g2 = G.gate('and', 196, 122, { h: 40 });
    const g3 = G.gate('and', 196, 194, { h: 40 });
    const go = G.gate('or', 318, 122, { h: 58, n: 3 });
    const xa = 62;
    const xb = 96;
    const xy = 138;
    s += G.fx(xa, 18, 'a', { size: 16, anchor: 'middle' }) + G.fx(xb, 18, 'b', { size: 16, anchor: 'middle' });
    s += G.wire([[xa, 26], [xa, g2.ins[0][1]], g2.ins[0]]) + G.wire([[xa, g1.ins[0][1]], g1.ins[0]]) + G.dot(xa, g1.ins[0][1]);
    s += G.wire([[xb, 26], [xb, g3.ins[0][1]], g3.ins[0]]) + G.wire([[xb, g1.ins[1][1]], g1.ins[1]]) + G.dot(xb, g1.ins[1][1]);
    // the fed-back state variable
    const yo = go.out[1];
    const xj = 424;
    const yf = 238;
    s += G.wire([[xj, yo], [xj, yf], [xy, yf], [xy, g2.ins[1][1]], g2.ins[1]], { color: C.acc }) + G.wire([[xy, g3.ins[1][1]], g3.ins[1]], { color: C.acc });
    s += G.dot(xy, g3.ins[1][1], { color: C.acc }) + G.dot(xj, yo, { color: C.acc });
    s += G.wire([go.out, [xj, yo]]) + G.wire([[xj, yo], [466, yo]], { color: C.acc });
    s += G.fx(472, yo + 5.5, 'y', { size: 16, color: C.acc });
    s += G.fx(280, yf - 8, 'y', { size: 16, color: C.acc, anchor: 'middle' }) + G.text(292, yf - 8, 'fed back', { size: 12.5, weight: 600, color: C.acc });
    // where the loop is cut for the analysis
    const xc = 402;
    s += G.line(xc, yo - 17, xc, yo + 17, { color: C.ana, width: 2, dash: '4 3' }) + G.text(xc, yo + 32, 'cut', { size: 12.5, weight: 700, anchor: 'middle', color: C.ana });
    s += G.fx(xc - 9, yo - 9, 'Y', { size: 16, anchor: 'end' }) + G.fx(xc + 9, yo - 9, 'y', { size: 16, color: C.acc });
    s += L.route(g1.out, go.ins[0], 286) + G.wire([g2.out, go.ins[1]]) + L.route(g3.out, go.ins[2], 286);
    s += g1.svg + g2.svg + g3.svg + go.svg;
    return s + G.close();
  }

  /** The excitation table of the C-element and what the circuit does (the results of the worked example). */
  const CEL = (a, b, y) => ((a && b) || (a && y) || (b && y) ? 1 : 0);
  function celSolvedFig() {
    const cols = ['00', '01', '11', '10'];
    const T = FG.grid(0, 0, {
      head: 'inputs a b', cols, cw: 60, ch: 58, rw: 58,
      rows: [0, 1].map((y) => ({ name: 'y = ' + y, cells: cols.map((c) => ({ t: String(CEL(+c[0], +c[1], y)), stable: CEL(+c[0], +c[1], y) === y, color: CEL(+c[0], +c[1], y) === y ? C.ink : C.ana })) })),
    });
    let a = T.svg;
    [[0, 2, 1], [1, 0, -1]].forEach(([r, c, d]) => (a += G.arrow(T.cx(c), T.cy(r) + d * 13, T.cx(c), T.cy(r + d) - d * (T.R + 3), { color: C.ana, width: 2, head: 8 })));
    a += G.circle(8, T.H + 22, 7, { fill: 'none', width: 1.6 }) + G.text(22, T.H + 26.5, 'Y = y: stable', { size: 12.5, weight: 600 });
    a += G.arrow(8, T.H + 34, 8, T.H + 54, { color: C.ana, width: 2, head: 7 }) + G.text(22, T.H + 48.5, 'Y ≠ y: y is about to change', { size: 12.5, weight: 600, color: C.ana });
    const pa = { svg: a, w: T.W + 6, h: T.H + 60, title: 'Excitation table: the value of Y' };
    // a, b and y in fundamental mode; y follows 0.4 time units after the inputs agree
    const d = 0.4;
    const W2 = 388;
    const TM = FG.timing({ x: 0, y: 22, w: W2, t0: 0, t1: 10, lab: 34, rowH: 46, amp: 22, rows: [
      { name: 'a', init: 0, ch: [[1, 1], [6.5, 0]], color: C.wire },
      { name: 'b', init: 0, ch: [[2.5, 1], [5, 0], [8, 1]], color: C.wire },
      { name: 'y', init: 0, ch: [[2.5 + d, 1], [6.5 + d, 0]], color: C.acc, nameColor: C.acc },
    ] });
    let w = '';
    [[1, 2.5], [5, 6.5], [8, 10]].forEach(([t1, t2]) => {
      w += L.area(TM.X(t1), 18, TM.X(t2) - TM.X(t1), TM.H + 2, C.warn, 0.13, 3);
      w += G.text((TM.X(t1) + TM.X(t2)) / 2, 12, 'holds', { size: 12.5, weight: 700, anchor: 'middle', color: C.warn });
    });
    w += G.text((TM.X(2.5) + TM.X(5)) / 2, 12, 'both 1', { size: 12.5, weight: 700, anchor: 'middle', color: C.muted }) + G.text((TM.X(6.5) + TM.X(8)) / 2, 12, 'both 0', { size: 12.5, weight: 700, anchor: 'middle', color: C.muted });
    w += TM.svg;
    w += L.note(34 + (W2 - 34) / 2, TM.H + 40, 'tinted: a and b differ, so y keeps its value');
    const pb = { svg: w, w: W2 + 4, h: TM.H + 48, title: 'What it does: y follows a and b when they agree', color: C.acc };
    return FG.panels([pa, pb], 'Left: the excitation table of Y = ab + ay + by. In row y = 0 the entries for a b = 00, 01, 11, 10 are 0, 0, 1, 0; in row y = 1 they are 0, 1, 1, 1. The entries equal to y are circled as stable; the other two have an arrow to the other row. Right: a timing diagram of a, b and y. The output y rises just after both inputs are 1 and falls just after both are 0; while the inputs differ it holds its value.', { gap: 34, pad: 6 });
  }

  /** Walking on the flow table of the C-element: sideways for an input change, up or down for a state change. */
  function walkFig() {
    const cols = ['00', '01', '11', '10'];
    const name = (y) => 'S' + y;
    const T = FG.grid(14, 6, {
      head: 'inputs a b', cols, cw: 84, ch: 64, rw: 46,
      rows: [0, 1].map((y) => ({ name: name(y), cells: cols.map((c) => ({ t: name(CEL(+c[0], +c[1], y)), stable: CEL(+c[0], +c[1], y) === y })) })),
    });
    const W = 14 + T.W + 300;
    const H = 6 + T.H + 34;
    let s = G.open(W, H, 'The flow table of the C-element with a path drawn on it. The path starts on the stable entry S0 in column 00. Step 1: b rises, a move sideways to column 01, where the entry S0 is stable. Step 2: a rises, a move sideways to column 11, where the entry S1 is not stable. Step 3: the state changes, a move down the column to the stable entry S1. Step 4: b falls, a move sideways to column 10, where S1 is stable.');
    s += L.area(T.cx(0) - T.R - 5, T.cy(0) - T.R - 5, 2 * T.R + 10, 2 * T.R + 10, C.acc, 0.16, T.R + 5);
    s += T.svg;
    const badge = (x, y, n, col) => G.circle(x, y, 9.5, { color: col, width: 1.6, fill: FG.BG }) + G.text(x, y + 4.5, n, { size: 12.5, weight: 700, anchor: 'middle', color: col });
    const R = T.R + 3;
    s += G.arrow(T.cx(0) + R, T.cy(0), T.cx(1) - R, T.cy(0), { color: C.acc, width: 2.2 }) + badge((T.cx(0) + T.cx(1)) / 2, T.cy(0) - 16, 1, C.acc);
    s += G.arrow(T.cx(1) + R, T.cy(0), T.cx(2) - R, T.cy(0), { color: C.acc, width: 2.2 }) + badge((T.cx(1) + T.cx(2)) / 2, T.cy(0) - 16, 2, C.acc);
    s += G.arrow(T.cx(2), T.cy(0) + 14, T.cx(2), T.cy(1) - R, { color: C.ana, width: 2.2 }) + badge(T.cx(2) + 18, (T.cy(0) + T.cy(1)) / 2 + 2, 3, C.ana);
    s += G.arrow(T.cx(2) + R, T.cy(1), T.cx(3) - R, T.cy(1), { color: C.acc, width: 2.2 }) + badge((T.cx(2) + T.cx(3)) / 2, T.cy(1) - 16, 4, C.acc);
    const lx = 14 + T.W + 26;
    [['start', 'stable in S0, a b = 00', C.acc], [1, 'b rises: the entry is circled, stay', C.acc], [2, 'a rises: the entry says S1', C.acc], [3, 'the state changes: down to S1', C.ana], [4, 'b falls: circled, stay in S1', C.acc]].forEach(([n, t, col], i) => {
      const y = T.y0 + 4 + i * 27;
      if (n === 'start') s += L.area(lx - 10, y - 10, 20, 20, C.acc, 0.16, 10) + G.circle(lx, y, 6, { fill: 'none', width: 1.6 });
      else s += badge(lx, y, n, col);
      s += G.text(lx + 18, y + 4.5, t, { size: 13, weight: 600 });
    });
    s += G.text(T.x0, 6 + T.H + 24, 'sideways: an input changed', { size: 12.5, weight: 700, color: C.acc }) + G.text(T.x0 + 190, 6 + T.H + 24, 'up or down: the state changes', { size: 12.5, weight: 700, color: C.ana });
    return s + G.close();
  }

  /** The quiz buzzer: transition diagram and flow table. */
  function buzzerFig(nar) {
    const loopLab = { R: '00', A: '10, 11, 01', B: '01, 11, 10' };
    const st = { R: { x: 90, y: 148, sub: 'rest' }, A: { x: 240, y: 84, sub: 'lamp a' }, B: { x: 240, y: 212, sub: 'lamp b' } };
    const edges = [
      { from: 'R', to: 'A', label: '10', bend: -0.16 }, { from: 'A', to: 'R', label: '00', bend: -0.16, t: 0.3 },
      { from: 'R', to: 'B', label: '01', bend: 0.16 }, { from: 'B', to: 'R', label: '00', bend: 0.16, t: 0.3 },
      { from: 'R', to: 'R', label: loopLab.R, loop: Math.PI }, { from: 'A', to: 'A', label: loopLab.A, loop: -Math.PI / 2 }, { from: 'B', to: 'B', label: loopLab.B, loop: Math.PI / 2 },
    ];
    const pa = { svg: FG.fsm({ states: st, edges }, { r: 28 }), w: 310, h: 296, title: 'Transitions (arrows labeled with a b)' };
    const cols = ['00', '01', '11', '10'];
    const T = FG.grid(0, 26, {
      head: 'buttons a b', cols, cw: 66, ch: 56, rw: 40, mono: false,
      rows: ['R', 'A', 'B'].map((q) => ({ name: q, cells: cols.map((c) => { const n = O.BUZZER.flow[q][c]; return n == null ? { t: '–', muted: true } : { t: n, stable: n === q }; }) })),
    });
    let b = T.svg;
    b += G.circle(8, 26 + T.H + 22, 7, { fill: 'none', width: 1.6 }) + G.text(22, 26 + T.H + 26.5, 'stable: the circuit rests here', { size: 12.5, weight: 600 });
    b += G.text(8, 26 + T.H + 48, '–', { size: 14, weight: 700, anchor: 'middle', color: C.muted }) + G.text(22, 26 + T.H + 48, 'cannot happen: one button moves at a time', { size: 12.5, weight: 600, color: C.muted });
    const pb = { svg: b, w: Math.max(T.W + 6, 300), h: 26 + T.H + 58, title: 'Flow table' };
    return FG.panels([pa, pb], 'Left: transition diagram of the quiz buzzer with three states. From R, rest, the input a b = 10 leads to A, lamp a, and a b = 01 leads to B, lamp b. A stays in A for 10, 11 and 01; B stays in B for 01, 11 and 10; both return to R for 00. Right: the same as a flow table with rows R, A, B and columns a b = 00, 01, 11, 10. Row R: R stable, B, no entry, A. Row A: R, then A stable three times. Row B: R, then B stable three times.', { gap: 40, pad: 6, stack: nar });
  }

  /** Races on the square of codes y1 y2: a critical race, a non-critical race, and the race-free assignment. */
  function raceFig(nar) {
    const P = { '00': [58, 50], '01': [178, 50], 10: [58, 170], 11: [178, 170] };
    const panel = (codes, edges, title, notes, color) => {
      const st = {};
      Object.keys(P).forEach((c) => {
        const q = Object.keys(codes).find((k) => codes[k] === c);
        st[c] = q ? { x: P[c][0], y: P[c][1], label: q, sub: c } : { x: P[c][0], y: P[c][1], label: c, size: 13, color: C.muted, dash: '4 3' };
      });
      let s = FG.fsm({ states: st, edges }, { r: 25 });
      notes.forEach(([t, col], i) => (s += G.text(118, 222 + i * 19, t, { size: 13, weight: 700, anchor: 'middle', color: col || C.muted })));
      return { svg: s, w: 236, h: 222 + notes.length * 19 - 8, title, color };
    };
    const racy = { R: '00', A: '11', B: '10' };
    const want = (a, b) => ({ from: a, to: b, color: C.muted, dash: '5 4', width: 1.6 });
    const ok = (a, b) => ({ from: a, to: b, color: C.good, width: 2.4 });
    return FG.panels(
      [
        panel(racy, [want('00', '11'), ok('00', '01'), ok('01', '11'), { from: '00', to: '10', color: C.bad, width: 2.4 }], 'Racy codes: a pressed in R',
          [['wanted: 00 → 11, two variables', C.muted], ['y_2 first: through 01 to A', C.good], ['y_1 first: stuck in B. Critical race', C.bad]]),
        panel(racy, [want('11', '00'), ok('11', '01'), ok('01', '00'), ok('11', '10'), ok('10', '00')], 'Racy codes: both released in A',
          [['wanted: 11 → 00, two variables', C.muted], ['through 01 or through 10:', C.good], ['R either way. Non-critical race', C.good]]),
        panel({ R: '00', A: '01', B: '10' }, [{ from: '00', to: '01', color: C.acc, width: 2.4, bend: -0.16 }, { from: '01', to: '00', color: C.acc, width: 2.4, bend: -0.16 }, { from: '00', to: '10', color: C.acc, width: 2.4, bend: 0.16 }, { from: '10', to: '00', color: C.acc, width: 2.4, bend: 0.16 }], 'Race-free codes',
          [['R ↔ A and R ↔ B:', C.acc], ['every transition changes', C.acc], ['one variable. No race', C.acc]], C.acc),
      ],
      'Three squares whose corners are the codes 00, 01, 11 and 10 of the state variables y1 y2; codes on one side of the square differ in one variable. First square, racy codes R = 00, A = 11, B = 10: the wanted transition from R to A is the diagonal 00 to 11. If y2 changes first the circuit goes through 01 to 11, state A; if y1 changes first it goes to 10, state B, and stays there: a critical race. Second square, the same codes: the transition from A to R, 11 to 00, goes through 01 or through 10 and reaches 00 either way: a non-critical race. Third square, race-free codes R = 00, A = 01, B = 10: both transitions run along one side of the square.',
      { gap: 16, pad: 6, stack: nar }
    );
  }

  /** The three hazards that show on a waveform. */
  function hazardWavesFig(nar) {
    const panel = (title, init, ch, ideal, note) => {
      const w = 228;
      const TM = FG.timing({ x: 0, y: 4, w, t0: 0, t1: 10, lab: 30, rowH: 50, amp: 24, rows: [{ name: 'X', init: 0, ch: [[3.4, 1]], color: C.wire }, { name: 'F', init, ch, color: C.acc, nameColor: C.acc }] });
      const t1 = ch[0][0];
      const t2 = ch[ch.length - 1][0];
      let s = L.area(TM.X(t1) - 3, TM.y1(1) - 6, TM.X(t2) - TM.X(t1) + 6, 24 + 12, C.bad, 0.16, 4);
      // what the output should do: a dashed line across the glitch
      const yi = ideal ? TM.y1(1) : TM.y0(1);
      s += G.line(TM.X(t1), yi, TM.X(t2), yi, { color: C.muted, width: 1.8, dash: '4 3', cap: 'butt' });
      s += TM.svg;
      s += G.text(30 + (w - 30) / 2, TM.H + 18, note[0], { size: 12.5, weight: 600, anchor: 'middle', color: C.muted }) + G.text(30 + (w - 30) / 2, TM.H + 37, note[1], { size: 13, weight: 700, mono: true, anchor: 'middle', color: C.bad, raw: true });
      return { svg: s, w, h: TM.H + 44, title };
    };
    return FG.panels(
      [
        panel('Static-1 hazard', 1, [[4.6, 0], [5.9, 1]], 1, ['should stay 1', '1 → 0 → 1']),
        panel('Static-0 hazard', 0, [[4.6, 1], [5.9, 0]], 0, ['should stay 0', '0 → 1 → 0']),
        panel('Dynamic hazard', 0, [[4.6, 1], [5.5, 0], [6.4, 1]], 1, ['should change once', '0 → 1 → 0 → 1']),
      ],
      'Three small timing diagrams, each with an input X that changes once and an output F. Static-1 hazard: F should stay 1 but dips to 0 for a moment. Static-0 hazard: F should stay 0 but pulses to 1 for a moment. Dynamic hazard: F should change from 0 to 1 once but goes 0, 1, 0, 1.',
      { gap: 22, pad: 6, stack: nar }
    );
  }

  /** K-map of F = A'C' + ABD and its timing when A changes with B = 1, C = 0, D = 1; fixed = with the consensus term BC'D. */
  const F1 = (m) => ((!(m & 8) && !(m & 2)) || ((m & 8) && (m & 4) && (m & 1)) ? 1 : 0);
  function hazardFig(fixed, nar) {
    const loops = [{ cells: [0, 1, 4, 5], color: C.dig }, { cells: [13, 15], color: C.warn }];
    if (fixed) loops.push({ cells: [5, 13], color: C.good, ins: 20.5, width: 3 });
    const K = G.kmap(4, (m) => (F1(m) ? '1' : ''), { cs: 60, index: true, loops });
    let a = K.svg;
    if (!fixed) {
      const x = K.cx(5);
      const yb = K.y0 + 2 * K.cs; // the border between cells 5 and 13
      a += G.arrow(x, yb - 15, x, yb + 15, { color: C.bad, width: 2.4, both: true, head: 8 });
      a += G.text(x + 12, yb - 5, 'A changes', { size: 12.5, weight: 700, color: FG.halo(C.bad) });
    }
    const pa = { svg: a, w: K.W, h: K.H, title: fixed ? 'With the consensus group' : 'Two groups that only touch', color: fixed ? C.good : C.ink };
    // delays: inverter 1 ns, AND and OR gates 2 ns; A falls at 3 ns and rises at 10 ns
    const tn = 1;
    const tg = 2;
    const fall = 3;
    const rise = 10;
    const p2 = [[fall + tg, 0], [rise + tg, 1]]; // ABD follows A
    const p1 = [[fall + tn + tg, 1], [rise + tn + tg, 0]]; // A'C' follows the inverter
    const rows = [
      { name: 'A', init: 1, ch: [[fall, 0], [rise, 1]], color: C.wire },
      { name: '~A', init: 0, ch: [[fall + tn, 1], [rise + tn, 0]], color: C.wire },
      { name: 'ABD', init: 1, ch: p2, color: C.warn, nameColor: C.warn },
      { name: '~A~C', init: 0, ch: p1, color: C.dig, nameColor: C.dig },
    ];
    if (fixed) rows.push({ name: 'B~CD', init: 1, ch: [], color: C.good, nameColor: C.good });
    // F = OR of the products, one OR delay later: it is 0 only while every product is 0
    const gap = [p2[0][0], p1[0][0]]; // both products 0 from the fall of ABD to the rise of A'C'
    rows.push({ name: 'F', init: 1, ch: fixed ? [] : [[gap[0] + tg, 0], [gap[1] + tg, 1]], color: C.acc, nameColor: C.acc });
    const W2 = 400;
    const TM = FG.timing({ x: 0, y: 26, w: W2, t0: 0, t1: 16, lab: 58, rowH: fixed ? 40 : 42, amp: 19, rows });
    const iF = rows.length - 1;
    let w = L.note(58 + (W2 - 58) / 2, 12, 'B = 1, C = 0, D = 1 · inverter 1 ns, other gates 2 ns', { size: 12.5 });
    w += L.area(TM.X(gap[0]), TM.y1(2) - 5, TM.X(gap[1]) - TM.X(gap[0]), TM.y0(3) - TM.y1(2) + 10, C.bad, 0.18, 3);
    w += L.area(TM.X(rise + tg), TM.y1(2) - 5, TM.X(rise + tn + tg) - TM.X(rise + tg), TM.y0(3) - TM.y1(2) + 10, C.good, 0.2, 3);
    if (fixed) w += G.path('M' + TM.X(gap[0] + tg) + ',' + TM.y1(iF) + ' V' + TM.y0(iF) + ' H' + TM.X(gap[1] + tg) + ' V' + TM.y1(iF), { color: C.muted, width: 1.6, dash: '4 3' });
    else w += L.area(TM.X(gap[0] + tg) - 3, TM.y1(iF) - 5, TM.X(gap[1] + tg) - TM.X(gap[0] + tg) + 6, 29, C.bad, 0.18, 3);
    w += TM.svg;
    const yAx = 26 + TM.H + 2;
    [0, 4, 8, 12, 16].forEach((t) => (w += G.line(TM.X(t), yAx, TM.X(t), yAx + 5, { color: C.muted, width: 1.4 }) + G.text(TM.X(t), yAx + 19, String(t), { size: 12, anchor: 'middle', color: C.muted, raw: true })));
    w += G.text(TM.X(16) + 10, yAx + 19, 'ns', { size: 12, color: C.muted, raw: true });
    w += G.text(TM.X(gap[1]) + 8, TM.y1(3) - 6, 'both 0 for 1 ns', { size: 12.5, weight: 700, color: C.bad });
    w += G.text(TM.X(rise + tn + tg) + 8, TM.y1(3) - 6, 'overlap', { size: 12.5, weight: 700, color: C.good });
    w += G.text(TM.X(gap[1] + tg) + 8, TM.y0(iF) - 6, fixed ? 'no dip: F stays 1' : 'glitch: 1 ns', { size: 12.5, weight: 700, color: FG.halo(fixed ? C.good : C.bad) });
    const pb = { svg: w, w: W2 + 26, h: yAx + 26, title: fixed ? 'The third product holds F at 1' : 'A falls, then rises again', color: fixed ? C.good : C.ink };
    const label = fixed
      ? 'Left: the Karnaugh map of F = A-bar C-bar + A B D with a third group, B C-bar D, around cells 5 and 13. Right: the timing diagram when A falls and rises with B = 1, C = 0, D = 1. The product A B D switches off 1 ns before A-bar C-bar switches on, but B C-bar D is 1 all the time, so F stays 1.'
      : 'Left: the Karnaugh map of F = A-bar C-bar + A B D: a group of four 1s in cells 0, 1, 4 and 5 and a group of two in cells 13 and 15. An arrow marks the move between cells 5 and 13 when A changes: no group covers both. Right: the timing diagram when A falls and rises with B = 1, C = 0, D = 1. After A falls, the product A B D switches off 1 ns before A-bar C-bar switches on, and F dips to 0 for 1 ns. After A rises the two products overlap and F stays 1.';
    return FG.panels([pa, pb], label, { gap: 14, pad: 4, stack: nar });
  }

  /** A two-flip-flop synchronizer in front of the clocked logic. */
  function syncFig() {
    const W = 640;
    const H = 172;
    let s = G.open(W, H, 'A synchronizer: an asynchronous input goes into the D input of a first flip-flop, whose output goes into a second flip-flop, whose output feeds the clocked logic. Both flip-flops are clocked by the clock of the receiving system. The signal between the two flip-flops may be metastable for a moment; the output of the second one is a clean, clocked copy.');
    const f1 = L.dff(190, 34);
    const f2 = L.dff(350, 34);
    s += G.wire([[46, f1.d[1]], f1.d]) + G.text(112, f1.d[1] - 9, 'asynchronous input', { size: 12.5, weight: 700, anchor: 'middle', color: C.ana });
    s += G.wire([f1.q, f2.d]) + G.text((f1.q[0] + f2.d[0]) / 2, f1.q[1] - 9, 'may be', { size: 12.5, weight: 700, anchor: 'middle', color: C.warn }) + G.text((f1.q[0] + f2.d[0]) / 2, f1.q[1] + 18, 'metastable', { size: 12.5, weight: 700, anchor: 'middle', color: C.warn });
    s += G.wire([f2.q, [510, f2.q[1]]]) + G.head(510, f2.q[1], 0, { color: C.wire, head: 9 }) + G.text((f2.q[0] + 510) / 2, f2.q[1] - 9, 'clean, clocked', { size: 12.5, weight: 700, anchor: 'middle', color: C.good });
    s += L.block(510, 22, 112, 76, ['clocked', 'logic']);
    const yc = 138;
    s += G.wire([[120, yc], [566, yc], [566, 98]], { color: C.acc }) + G.text(112, yc + 4.5, 'receiving clock', { size: 12.5, weight: 700, anchor: 'end', color: C.acc });
    [f1, f2].forEach((f) => (s += G.wire([[f.clk[0] - 22, yc], [f.clk[0] - 22, f.clk[1]], f.clk], { color: C.acc }) + G.dot(f.clk[0] - 22, yc, { color: C.acc })));
    s += f1.svg + f2.svg;
    return s + G.close();
  }

  /* ------------------------------------------------------------------ lesson */
  EL.lesson({
    id: 'asynchronous-circuits',
    subcategory: 'state-machines',
    title: 'Asynchronous circuits and hazards',
    summary: 'Sequential circuits without a clock: how feedback loops store state, how to analyze them with excitation and flow tables, why careless state codes cause races, and how static, dynamic and essential hazards arise and are removed.',
    level: 'advanced',
    minutes: 50,
    objectives: [
      'Describe an asynchronous circuit as combinational logic with delayed feedback, and state the fundamental-mode assumptions',
      'Analyze a feedback circuit: derive the excitation table, circle the stable states and write the flow table',
      'Tell critical from non-critical races and choose a race-free state assignment',
      'Recognize static-1, static-0, dynamic and essential hazards and remove static hazards with consensus terms',
      'Explain why asynchronous inputs to a clocked system need a synchronizer',
    ],
    references: [
      { book: 'brown', where: 'Chapter 9, sections 9.1 Asynchronous Behavior to 9.6 Hazards' },
      { book: 'mano', where: 'Chapter 4, sections 4-11 Asynchronous Interactions and 4-12 Synchronization and Metastability' },
    ],
    tags: ['asynchronous circuit', 'fundamental mode', 'flow table', 'excitation table', 'stable state', 'race', 'critical race', 'hazard', 'static hazard', 'dynamic hazard', 'essential hazard', 'consensus'],
    blocks: [
      {
        type: 'text',
        md:
          'A clocked state machine is forgiving. Its state can only change at a clock edge, and between edges the combinational logic may wobble as much as it likes, as long as it has settled before the next edge. Take the clock away and that safety net is gone: every change of an input travels straight through the logic, and every momentary blip can be **stored**.\n\n' +
          'You have already met such circuits. A [[Latch|latch]] is two gates feeding each other: no clock, and the state lives in the loop ([latches lesson](#lesson-latches)). An [[Asynchronous circuit|asynchronous circuit]] is the general version — any number of feedback loops around a block of logic. They are used where a clock is unavailable or unwelcome: handshakes between independent systems, arbiters, the inside of every flip-flop, and some low-power designs. Even in a fully clocked design, the ideas here explain glitches on signals that are used without a clock, such as asynchronous resets.',
      },

      { type: 'text', md: '## Feedback without a clock' },
      { type: 'figure', svg: modelFig(false), svgNarrow: modelFig(true), caption: 'Every asynchronous circuit fits the model on the right. The logic computes the **next-state** variables $Y_i$; after the delay of its loop each one arrives back as a **present-state** variable $y_i$. A clocked machine has the same loop, but its flip-flops let the new state through only at a clock edge.' },
      {
        type: 'formula',
        tex: R`y_i(t) = Y_i(t - \Delta_i) \qquad \text{stable} \iff y_i = Y_i \;\text{for every}\; i`,
        caption: 'The loops behave like delays. While some $Y_i$ differs from its $y_i$, the circuit is still moving; when all agree, it rests in a **stable state**.',
        where: [
          ['Y_i', 'next-state variable, an output of the combinational logic'],
          ['y_i', 'present-state variable, the same signal after the loop delay'],
          ['\\Delta_i', 'delay of loop $i$ (gate and wire delays lumped together)'],
        ],
      },
      {
        type: 'text',
        md:
          'To make such circuits analyzable, the textbooks assume [[Fundamental mode|fundamental mode]] operation:\n\n' +
          '* **only one input changes at a time**, and\n' +
          '* **the next input change waits until the circuit is stable** again.\n\n' +
          'The environment, not the circuit, must guarantee this — for example, a handshake partner waits for an acknowledge before it changes its request. Under these rules you can follow the circuit from one stable state to the next, one input change at a time.',
      },

      { type: 'text', md: '## Analysis: excitation table and flow table' },
      {
        type: 'text',
        md: 'Here is a small but famous circuit. Its single loop variable $y$ is fed back into an OR of three products:',
      },
      { type: 'figure', svg: celFig(), caption: 'The circuit for $Y = a\\,b + a\\,y + b\\,y$. Cut the loop at the OR output: the signal going in is $Y$, the one coming back is $y$.' },
      {
        type: 'example',
        title: 'Analyzing $Y = a\\,b + a\\,y + b\\,y$',
        problem: 'Find the stable states of the circuit and describe what it does.',
        steps: [
          'The circuit has one loop, so one state variable. The next-state equation is the logic itself: $Y = a\\,b + a\\,y + b\\,y$.',
          'Write the **excitation table**: one row per value of $y$, one column per input combination $a\\,b$ (in Gray order 00, 01, 11, 10), and $Y$ in each cell. For $y = 0$: $Y = a\\,b$, so 0, 0, 1, 0. For $y = 1$: $Y = a + b$, so 0, 1, 1, 1.',
          'Circle every entry where $Y = y$ (below they are in bold): those are **stable**. Row $y = 0$ is stable in columns 00, 01 and 10; row $y = 1$ in 01, 11 and 10. The uncircled entries ($y = 0$ with $a\\,b = 11$; $y = 1$ with $a\\,b = 00$) send the circuit to the other row.',
          'Name the states — S0 for $y = 0$ and S1 for $y = 1$ — and replace codes by names: that is the **[[Flow table|flow table]]**.',
          'Read the behavior: when both inputs are 1 the circuit goes to S1; when both are 0 it goes to S0; when they differ it **keeps** whatever it had.',
        ],
        answer: 'The output follows $a$ and $b$ when they agree and holds its value when they disagree. This is the Muller C-element, a basic building block of asynchronous handshake circuits.',
        solved: { svg: celSolvedFig(), caption: 'The excitation table with its stable entries circled, and the behavior it describes. Each input change in the timing diagram is one step sideways in the table; $y$ changes only where an arrow leaves the row.' },
      },
      {
        type: 'table',
        caption: 'Flow table of the C-element: one column per input combination $a\\,b$, state S0 means $y = 0$ and S1 means $y = 1$. Bold entries are stable states (circled in a hand-drawn table); each other entry tells you where the circuit goes.',
        head: ['State', '$a\\,b = 00$', '01', '11', '10', 'Output $y$'],
        rows: [
          ['S0', '**S0**', '**S0**', 'S1', '**S0**', '0'],
          ['S1', 'S0', '**S1**', '**S1**', '**S1**', '1'],
        ],
      },
      {
        type: 'text',
        md:
          'Reading a flow table is like walking on it. You stand on a stable entry. An input change moves you **sideways** to another column of the same row. If the entry there is stable, you stay; if not, it names the row to move to, and you move **vertically** in that column to the stable entry. A circuit where the trip would never reach a stable entry *oscillates*.',
      },
      { type: 'figure', svg: walkFig(), caption: 'A walk on the flow table of the C-element. Three input changes make four moves: only the second one lands on an entry that is not circled, so only there does the state change.' },
      {
        type: 'text',
        md: 'Designing goes the other way: specification → flow table → (minimize states) → **state assignment** → excitation table → equations. The new problem compared with a clocked machine lies in the third step.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The C-element is stable in S1 with $a\\,b = 11$. Now $a$ goes to 0 (inputs $a\\,b = 01$). Then $b$ goes to 0. Where does it end up?',
          choices: ['S1 after the first change, S0 after the second', 'S0 after the first change', 'S1 after both changes', 'It oscillates'],
          answer: 0,
          explain: 'Row S1, column 01 is stable: it stays in S1 (the inputs disagree, so it holds). Then column 00 of row S1 says S0: it moves up to the stable S0 in that column.',
        },
      },

      { type: 'text', md: '## Races and race-free state assignment' },
      {
        type: 'text',
        md:
          'Consider a quiz buzzer with two push buttons $a$ and $b$. Whoever presses first lights a lamp, which stays lit until both buttons are released. There are three states: **R** (rest), **A** (a was first) and **B** (b was first). From R, pressing $a$ leads to A and pressing $b$ leads to B; A and B return to R when both buttons are up.',
      },
      { type: 'figure', svg: buzzerFig(false), svgNarrow: buzzerFig(true), caption: 'The buzzer as a transition diagram and as a flow table. Once A or B is reached, the other button changes nothing: every entry of those rows is stable except the one for both buttons released.' },
      {
        type: 'text',
        md:
          'Three states need two variables $y_1y_2$. Suppose we choose R = 00, A = 11, B = 10. Pressing $a$ in R then asks **both** variables to change, 00 → 11. In real hardware the two loops never have exactly equal delays, so one of them wins:',
      },
      {
        type: 'compare',
        items: [
          { title: '$y_2$ changes first', md: '00 → 01. Code 01 is unused; we can make its entries lead to 11, so the circuit continues 01 → 11 = **A**. Correct.' },
          { title: '$y_1$ changes first', md: '00 → 10 = **B**. With $a$ pressed, B is a stable state (in B, a press of either button keeps B). The circuit stops there: lamp **B** lights although $a$ was first.' },
        ],
      },
      {
        type: 'text',
        md:
          'This is a [[Race|race]]: a transition in which two or more state variables must change. A race is **critical** when the final state depends on which variable wins, as here. It is **non-critical** when every possible order ends in the right state — for example A = 11 back to R = 00: through 01 or through 10, both lead on to 00 (though a lamp may flash on the way).',
      },
      { type: 'figure', svg: raceFig(false), svgNarrow: raceFig(true), caption: 'The codes $y_1 y_2$ on a square: one side of the square is a change of one variable, a diagonal is a change of both. A transition along a diagonal is a race, because the circuit really goes around by one of the two corners. The third square shows the cure described next.' },
      {
        type: 'text',
        md:
          'The cure is a **race-free state assignment**: give every pair of states that have a transition between them **adjacent codes**, so each transition changes one variable. For the buzzer, R = 00, A = 01, B = 10 does it — A and B never go directly to each other, so they need not be adjacent. This is not always possible directly. When the transition diagram has a triangle (three states that all go to each other), no codes work, however many variables you use: two codes that are both adjacent to a third differ from it in different bits, so they differ from each other in two bits. Designers then route one of the transitions through an unused code, one step at a time, and add a state variable when no code is spare.',
      },
      {
        type: 'formula',
        tex: R`Y_1 = \overline{y_2}\,b + y_1\,a \qquad Y_2 = \overline{y_1}\,a + y_2\,b \qquad z_a = y_2 \qquad z_b = y_1`,
        caption: 'Next-state and lamp equations of the buzzer with the race-free codes R = 00, A = 01, B = 10 (code 11 unused).',
        where: [
          ['y_1 y_2', 'state variables (fed back)'],
          ['a, b', 'the two push buttons (1 = pressed)'],
          ['z_a, z_b', 'lamps of player a and player b'],
        ],
      },
      {
        type: 'sim',
        id: 'async-race',
        caption: 'The buzzer with two feedback delays. With the racy codes and $\\Delta_1 < \\Delta_2$, the first press of **a** lights lamp B — watch the trail in the excitation table. Swap the delays, then switch to the race-free assignment.',
      },

      { type: 'text', md: '## Hazards' },
      {
        type: 'text',
        md:
          'Races are about two *state variables* changing together. A [[Hazard|hazard]] is a timing problem inside the combinational logic: one input changes, and because its effect travels along paths with different delays, an output shows a short false pulse — a **glitch** — before it settles.\n\n' +
          'In a clocked circuit glitches usually do no harm, because they are over before the next clock edge (see [gate timing](#lesson-gate-timing)). In an asynchronous circuit the next-state logic feeds straight back, and a glitch on $Y_i$ can be **captured** as a wrong state. So asynchronous design needs hazard-free logic.',
      },
      {
        type: 'table',
        caption: 'The four kinds of hazard',
        head: ['Hazard', 'What goes wrong', 'Typical cause and cure'],
        rows: [
          ['[[Static hazard|Static-1]]', 'should stay 1, but goes 1 → 0 → 1', 'two product terms of an SOP hand over; add the consensus term'],
          ['Static-0', 'should stay 0, but goes 0 → 1 → 0', 'two sum terms of a POS hand over; add the consensus sum'],
          ['[[Dynamic hazard|Dynamic]]', 'should change once, but goes 0 → 1 → 0 → 1', 'three or more paths of different delay in a multilevel circuit; use a hazard-free two-level form'],
          ['[[Essential hazard|Essential]]', 'should make one state change, but ends in the wrong state', 'the input change reaches part of the logic after the state change; add delay in the feedback'],
        ],
      },
      { type: 'figure', svg: hazardWavesFig(false), svgNarrow: hazardWavesFig(true), caption: 'The first three hazards on a timing diagram: one change of an input $X$, and an output that makes one or two extra transitions (red) before it settles. An essential hazard does not show as a pulse: the circuit ends in the wrong state.' },
      {
        type: 'text',
        md:
          'A static-1 hazard is easy to see on a [[Karnaugh map|K-map]]. Take $F = \\overline{A}\\,\\overline{C} + A\\,B\\,D$. Cells 5 (0101) and 13 (1101) are both 1 and differ only in $A$, but they lie in **different** groups. With $B = 1$, $C = 0$, $D = 1$, a change of $A$ hands $F$ over from one product to the other. Because $\\overline{A}$ comes through an inverter, one product may switch off before the other switches on: for a moment both are 0, and so is $F$.',
      },
      { type: 'figure', svg: hazardFig(false, false), svgNarrow: hazardFig(false, true), caption: 'Groups $\\overline{A}\\,\\overline{C}$ (blue) and $A\\,B\\,D$ (amber) touch at cells 5 and 13, but no group covers both. When $A$ falls, $A\\,B\\,D$ switches off one inverter delay before $\\overline{A}\\,\\overline{C}$ switches on, and $F$ dips. When $A$ rises the two products overlap instead, and nothing shows.' },
      {
        type: 'formula',
        tex: R`X\,Y + \overline{X}\,Z = X\,Y + \overline{X}\,Z + Y\,Z \qquad (X + Y)(\overline{X} + Z) = (X + Y)(\overline{X} + Z)(Y + Z)`,
        caption: 'The consensus theorem and its dual. The added term $Y\\,Z$ (or $Y + Z$) is the [[Consensus term|consensus term]]: logically redundant, but it holds the output while $X$ changes.',
        where: [
          ['X', 'the variable that changes (appears true in one term and complemented in the other)'],
          ['Y, Z', 'the rest of the two terms'],
          ['Y\\,Z', 'consensus term of the SOP; $Y + Z$ of the POS'],
        ],
      },
      {
        type: 'example',
        title: 'Making $F = \\overline{A}\\,\\overline{C} + A\\,B\\,D$ hazard-free',
        problem: 'Find all static-1 hazards of this two-level circuit for single input changes and remove them.',
        steps: [
          'List the 1-cells: $\\overline{A}\\,\\overline{C}$ covers 0, 1, 4, 5; $A\\,B\\,D$ covers 13 and 15.',
          'Look for pairs of **adjacent** 1-cells (differing in one variable) that no single product covers. Cell 5 (0101) and cell 13 (1101) are adjacent through $A$; all other adjacent pairs lie inside one group.',
          'The consensus of $\\overline{A}\\,\\overline{C}$ and $A\\,B\\,D$ on variable $A$ is the AND of what remains: $\\overline{C} \\cdot B\\,D = B\\,\\overline{C}\\,D$. It covers exactly cells 5 and 13.',
          'Add it: $F = \\overline{A}\\,\\overline{C} + A\\,B\\,D + B\\,\\overline{C}\\,D$. Its value never changes $F$ (it is redundant), but while $A$ changes with $B = 1$, $C = 0$, $D = 1$ it stays 1 and holds $F$ up.',
        ],
        answer: '$F = \\overline{A}\\,\\overline{C} + A\\,B\\,D + B\\,\\overline{C}\\,D$: one extra AND gate, no static-1 hazard left.',
        solved: { svg: hazardFig(true, false), caption: 'The consensus group (green) covers cells 5 and 13 together. Its product is 1 before, during and after the change of $A$, so the gap between the other two products no longer reaches the output.' },
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Rule for hazard-free two-level logic',
        md: 'A sum of products is free of static-1 hazards for single input changes when **every pair of adjacent 1-cells is covered by at least one common product term**. Including all prime implicants always achieves this; usually a few consensus terms are enough. For a product of sums, the same rule applies to the 0-cells. Such two-level circuits also have no dynamic hazards for single input changes.',
      },
      {
        type: 'sim',
        id: 'hazard-scope',
        caption: 'Another circuit on the logic analyzer: $F = A\\overline{C} + B\\,C\\,D$. With $A = B = D = 1$, toggle $C$ and measure the glitch; change the gate delays and compare with the predicted width; then add the consensus term $A\\,B\\,D$. The POS circuit shows the static-0 version.',
      },
      {
        type: 'formula',
        tex: R`t_{glitch} \approx t_{NOT} + t_{1} - t_{2}`,
        caption: 'For the SOP circuit $A\\overline{C} + B\\,C\\,D$ when $C$ falls: $\\overline{C}$ is late by the inverter delay, and the product that must take over ($P_1$) has its own delay. If the result is negative, the glitch appears on the other edge instead.',
        where: [
          ['t_{NOT}', 'delay of the inverter that makes $\\overline{C}$'],
          ['t_1', 'delay of the gate of the product that switches on ($A\\overline{C}$)'],
          ['t_2', 'delay of the gate of the product that switches off ($B\\,C\\,D$)'],
        ],
      },
      {
        type: 'reveal',
        title: 'Dynamic and essential hazards in a little more detail',
        md:
          '**Dynamic hazards.** A single input change that should flip the output once can flip it three times if the input reaches the output along three or more paths with different delays. That needs a multilevel structure — for example a factored circuit in which one input feeds several levels. A two-level circuit that is free of static hazards has none; a factored one must be checked path by path.\n\n' +
          '**Essential hazards.** These belong to the *flow table*, not to a particular gate circuit. Suppose that from some stable state one change of input $x$ leads to state S, but changing $x$ three times ($x$, back, and again) would lead to a different state. If the change of $x$ is slow to reach part of the logic, that part may see the *new* state together with the *old* input — as if $x$ had already changed back — and send the circuit toward the wrong state. Consensus terms cannot fix this. The cure is timing: make sure an input change has reached every gate before the resulting state change comes around the loop, typically by adding delay in the feedback paths.',
      },

      { type: 'text', md: '## Asynchronous signals meeting a clock' },
      {
        type: 'text',
        md:
          'Most systems are synchronous inside but must accept signals that are not: a push button, a sensor, data from another clock domain. Such a signal can change at any moment, including inside a flip-flop’s [[Setup time|setup and hold window]], and then the flip-flop may become [[Metastability|metastable]]. It can also reach two flip-flops on different sides of a clock edge, so that one sees the old value and one the new — a race between the signal and the clock.\n\n' +
          'The standard defense is to pass every asynchronous input through a [[Synchronizer|synchronizer]] (two flip-flops in series, clocked by the receiving clock) **before** it fans out into the logic, so the rest of the system sees one clean, clocked copy. The [sequential timing lesson](#lesson-sequential-timing) shows how it works and how to estimate its reliability.',
      },
      { type: 'figure', svg: syncFig(), caption: 'A synchronizer. The first flip-flop may catch the input in the middle of a change; the second gives it a full clock period to settle, so the logic only ever sees a signal that changes just after a clock edge.' },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Which term removes the static-0 hazard of $F = (A + B)(\\overline{A} + C)$ when $A$ changes?',
          choices: ['$(B + C)$', '$(A + C)$', '$B\\,C$', '$(\\overline{B} + \\overline{C})$'],
          answer: 0,
          explain: 'By the dual consensus theorem, $(A + B)(\\overline{A} + C) = (A + B)(\\overline{A} + C)(B + C)$. With $B = C = 0$ the extra sum is 0 and holds $F$ at 0 while $A$ changes.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'An **asynchronous circuit** is combinational logic whose next-state outputs $Y_i$ are fed back as $y_i$ through delays; it is **stable** when all $y_i = Y_i$.',
          '**Fundamental mode**: one input change at a time, and only when the circuit is stable.',
          'Analysis: equations → **excitation table** (codes) → circle stable entries → **flow table** (names) → behavior.',
          'A **race** happens when two state variables must change together; it is **critical** if the end state depends on which wins. Adjacent codes for every transition give a race-free assignment.',
          '**Static hazards** (1 → 0 → 1 or 0 → 1 → 0) appear where adjacent K-map cells sit in different groups; the **consensus term** removes them. **Dynamic hazards** need a multilevel structure; **essential hazards** come from the flow table and are fixed by delay in the feedback.',
          'Asynchronous inputs to a clocked system go through a **synchronizer** first.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What does **fundamental mode** operation assume?',
        choices: [
          'Only one input changes at a time, and only when the circuit is stable',
          'All inputs change together at a clock edge',
          'The feedback delays are all equal',
          'Every state variable changes at most once per clock cycle',
        ],
        answer: 0,
        explain: 'Fundamental mode lets you analyze the circuit one input change at a time: change, let it settle in a stable state, then the next change.',
      },
      {
        type: 'tf',
        q: 'An asynchronous circuit is in a stable state when every next-state variable $Y_i$ equals its present-state variable $y_i$.',
        answer: true,
        explain: 'Then nothing traveling around any loop will change, so the circuit stays put until an input changes.',
      },
      {
        type: 'order',
        q: 'Put the steps for analyzing an asynchronous circuit in order.',
        items: [
          'Cut the feedback loops and name the variables $y_i$ and $Y_i$',
          'Write the next-state equations $Y_i$',
          'Fill in the excitation table',
          'Circle the stable entries',
          'Name the states to get the flow table, and read off the behavior',
        ],
        explain: 'From the circuit to equations, from equations to a table of codes, then mark where $Y = y$, then replace codes by names.',
      },
      {
        type: 'multi',
        q: 'A transition must change state variables $y_1$ and $y_2$ together. Which statements are true?',
        choices: [
          'This is a race',
          'If every order of changes ends in the intended state, the race is non-critical',
          'If the end state depends on which variable changes first, the race is critical',
          'A race can always be fixed by adding a consensus term',
          'Giving the two states adjacent codes avoids the race',
        ],
        answer: [0, 1, 2, 4],
        explain: 'Races are fixed by the state assignment (adjacent codes, extra variables or routing through spare codes). Consensus terms fix static hazards in the combinational logic, not races.',
      },
      {
        type: 'text',
        q: 'Give the consensus term that removes the static-1 hazard of $F = A\\,B + \\overline{A}C$. (Write it as a product such as `XY`.)',
        answer: ['BC', 'CB', 'B C', 'C B', 'B·C', 'C·B', 'B*C', 'C*B', 'B.C', 'C.B'],
        explain: 'The terms contain $A$ and $\\overline{A}$; the consensus is the AND of the rest, $B \\cdot C$. With $B = C = 1$ it holds $F = 1$ while $A$ changes.',
      },
      {
        type: 'numeric',
        q: 'In the SOP circuit $A\\overline{C} + B\\,C\\,D$ with $A = B = D = 1$, the inverter takes 1.2 ns, the gate for $A\\overline{C}$ 2.0 ns and the gate for $B\\,C\\,D$ 1.5 ns. How wide is the glitch when $C$ falls?',
        answer: 1.7,
        unit: 'ns',
        tolerance: 0.02,
        calc: '1.2+2-1.5',
        explain: '$B\\,C\\,D$ switches off after 1.5 ns; $A\\overline{C}$ switches on after $1.2 + 2.0 = 3.2$ ns. Between them both are 0: $3.2 - 1.5 = 1.7$ ns.',
      },
      {
        type: 'match',
        q: 'Match each hazard with what the output does.',
        pairs: [
          ['Static-1 hazard', 'should stay 1 but dips to 0'],
          ['Static-0 hazard', 'should stay 0 but pulses to 1'],
          ['Dynamic hazard', 'should change once but changes three times'],
          ['Essential hazard', 'a single input change ends in the wrong state'],
        ],
        explain: 'Static hazards are momentary false pulses on a steady output, dynamic ones extra transitions on a changing output, and essential hazards a property of the flow table of an asynchronous circuit.',
      },
      {
        type: 'mcq',
        q: 'How is an **essential hazard** usually prevented?',
        choices: [
          'By adding delay in the feedback paths, so the input change reaches all gates first',
          'By adding the consensus term',
          'By using a Gray-code state assignment',
          'By converting the logic to NAND gates',
        ],
        answer: 0,
        explain: 'An essential hazard is caused by the input change arriving late at part of the logic, after the state change has come around the loop. It is in the flow table itself, so logic changes cannot remove it; timing (feedback delay) can.',
      },
      {
        type: 'mcq',
        q: 'States R, A and B of an asynchronous machine have transitions R ↔ A and R ↔ B, but none between A and B. Which two-variable assignment is race-free?',
        choices: ['R = 00, A = 01, B = 10', 'R = 00, A = 11, B = 10', 'R = 01, A = 10, B = 11', 'R = 11, A = 00, B = 01'],
        answer: 0,
        explain: 'Each transition must change one variable: 00 ↔ 01 and 00 ↔ 10 do. In the other choices at least one transition (00 ↔ 11, 01 ↔ 10 or 11 ↔ 00) changes both.',
      },
      { type: 'gen', exercise: 'hazard-consensus' },
    ],
  });
})();
