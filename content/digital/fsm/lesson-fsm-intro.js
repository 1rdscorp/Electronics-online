/* Digital → Finite state machines — lesson: State machines: Moore and Mealy */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.fsmKit;
  const S = F.svg;

  /* ------------------------------------------------------------------ figures */
  /** The three parts of every state machine (wide: left to right; narrow: top to bottom). */
  function structureSvg(narrow) {
    const box = (x, y, w, h, title, sub, col) =>
      S.rect(x, y, w, h, { r: 8, col: col || 'var(--c-ink)' }) +
      S.text(x + w / 2, y + h / 2 - 3, title, { anchor: 'middle', size: 13, w: 700 }) +
      S.text(x + w / 2, y + h / 2 + 15, sub, { anchor: 'middle', size: 11.5, w: 500, col: 'var(--c-muted)' });
    const clkTri = (x, y, dir) => (dir === 'up' ? S.line([[x - 7, y], [x, y - 9], [x + 7, y]], { w: 1.6 }) : S.line([[x, y - 7], [x + 9, y], [x, y + 7]], { w: 1.6 }));
    const mealy = { col: 'var(--c-warn)', dash: '6 4', w: 1.8 };
    if (!narrow) {
      let s = S.open(700, 250, 'Block diagram of a state machine: next-state logic, state register and output logic, with the present state fed back');
      s += S.arrow([[14, 100], [120, 100]]);
      s += S.text(16, 92, 'inputs x', { size: 12.5, w: 700 });
      s += box(120, 55, 150, 90, 'Next-state logic', 'S⁺ = δ(S, x)');
      s += S.arrow([[270, 100], [340, 100]]);
      s += S.text(305, 92, 'S⁺', { anchor: 'middle', size: 12, w: 700, col: 'var(--c-accent)' });
      s += box(340, 60, 110, 80, 'State register', 'n flip-flops', 'var(--c-digital)');
      s += clkTri(395, 140, 'up');
      s += S.line([[395, 140], [395, 232]], { w: 1.6 });
      s += S.text(403, 236, 'CLK', { size: 11.5, w: 700, col: 'var(--c-muted)' });
      s += S.arrow([[450, 100], [520, 100]]);
      s += S.text(472, 92, 'S', { anchor: 'middle', size: 12, w: 700, col: 'var(--c-accent)' });
      s += box(520, 55, 120, 90, 'Output logic', 'z = λ(S) or λ(S, x)');
      s += S.arrow([[640, 100], [692, 100]]);
      s += S.text(690, 88, 'z', { anchor: 'end', size: 12.5, w: 700 });
      // feedback with a hop over the clock line
      s += S.dot(488, 100);
      s += '<path d="M488 100 V196 H401 A6 6 0 0 0 389 196 H86 V125" style="fill:none;stroke:var(--c-ink);stroke-width:1.8;stroke-linejoin:round"/>';
      s += S.arrow([[86, 125], [120, 125]]);
      s += S.text(250, 214, 'present state S fed back', { anchor: 'middle', size: 11.5, w: 600, col: 'var(--c-muted)' });
      // Mealy path
      s += S.dot(104, 100);
      s += S.line([[104, 100], [104, 26], [580, 26]], mealy);
      s += S.arrow([[580, 26], [580, 55]], mealy);
      s += S.text(320, 19, 'Mealy only: inputs also reach the output logic', { anchor: 'middle', size: 11.5, w: 600, col: 'var(--c-warn)' });
      return s + '</svg>';
    }
    let s = S.open(360, 440, 'Block diagram of a state machine, drawn top to bottom');
    s += S.arrow([[180, 8], [180, 44]]);
    s += S.text(188, 22, 'inputs x', { size: 12.5, w: 700 });
    s += box(95, 44, 170, 72, 'Next-state logic', 'S⁺ = δ(S, x)');
    s += S.arrow([[180, 116], [180, 166]]);
    s += S.text(188, 145, 'S⁺', { size: 12, w: 700, col: 'var(--c-accent)' });
    s += box(115, 166, 130, 70, 'State register', 'n flip-flops', 'var(--c-digital)');
    s += clkTri(115, 222, 'right');
    s += S.line([[62, 222], [115, 222]], { w: 1.6 });
    s += S.text(64, 214, 'CLK', { size: 11.5, w: 700, col: 'var(--c-muted)' });
    s += S.arrow([[180, 236], [180, 300]]);
    s += S.text(188, 262, 'S', { size: 12, w: 700, col: 'var(--c-accent)' });
    s += box(95, 300, 170, 72, 'Output logic', 'z = λ(S) or λ(S, x)');
    s += S.arrow([[180, 372], [180, 420]]);
    s += S.text(188, 404, 'outputs z', { size: 12.5, w: 700 });
    s += S.dot(180, 272);
    s += S.line([[180, 272], [318, 272], [318, 80]]);
    s += S.arrow([[318, 80], [265, 80]]);
    s += S.text(322, 180, 'S', { size: 11.5, w: 700, col: 'var(--c-muted)' });
    s += S.dot(180, 28);
    s += S.line([[180, 28], [36, 28], [36, 336]], mealy);
    s += S.arrow([[36, 336], [95, 336]], mealy);
    s += S.text(42, 300, 'Mealy', { size: 11.5, w: 700, col: 'var(--c-warn)' });
    s += S.text(42, 315, 'only', { size: 11.5, w: 700, col: 'var(--c-warn)' });
    return s + '</svg>';
  }

  /* The figures below are drawn with the kit's lesson-figure builders (F.fig) from the kit's own machines. */
  const X = F.fig;
  const G = X.G;
  const C = X.C;
  const FB = X.B;
  const edgeMoore = F.presets.edgeMoore();
  const edgeMealy = F.presets.edgeMealy();

  /** Five states need three flip-flops: the codes of two and of three flip-flops. */
  function codesSvg() {
    const cell = { w: 46, h: 32, size: 15 };
    let s = '';
    s += X.title(8, 50, '2 flip-flops', { anchor: 'start' }) + X.note(8, 68, '2² = 4 codes', { anchor: 'start' });
    const r2 = FB.cells(140, 34, ['00', '01', '10', '11'], Object.assign({ tint: () => C.acc }, cell));
    s += r2.svg;
    r2.cx.forEach((x, i) => (s += G.text(x, 84, 'S' + i, { size: 13, weight: 700, anchor: 'middle', color: C.acc })));
    s += G.text(r2.x1 + 22, 48, 'no code is left for S4:', { size: 13, weight: 700, color: C.bad });
    s += G.text(r2.x1 + 22, 65, 'one flip-flop too few', { size: 13, weight: 700, color: C.bad });
    s += X.title(8, 134, '3 flip-flops', { anchor: 'start' }) + X.note(8, 152, '2³ = 8 codes', { anchor: 'start' });
    const codes = Array.from({ length: 8 }, (_, k) => F.bin(k, 3));
    const r3 = FB.cells(140, 118, codes, Object.assign({ tint: (i) => (i < 5 ? C.acc : null), fill: () => 'none', dash: (i) => i >= 5, color: (i) => (i < 5 ? null : C.muted) }, cell));
    s += r3.svg;
    r3.cx.forEach((x, i) => i < 5 && (s += G.text(x, 168, 'S' + i, { size: 13, weight: 700, anchor: 'middle', color: C.acc })));
    s += G.bracket(r3.cx[5] - 20, r3.cx[7] + 20, 156, { color: C.muted });
    s += G.text(r3.cx[6], 178, '3 codes never used', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    return X.fig(r3.x1 + 12, 188, 'The codes of two flip-flops (four codes, not enough for five states) and of three flip-flops (eight codes: five used for the states S0 to S4, three unused)', s);
  }

  /** How to read a state diagram: the parts named. */
  function anatomySvg(narrow) {
    // Moore: Low and Rise of the edge detector
    let a = X.diagram({
      r: 30,
      states: [
        { x: 140, y: 150, label: 'Low', sub: 'z=0', initial: Math.PI },
        { x: 310, y: 150, label: 'Rise', sub: 'z=1' },
      ],
      edges: [
        { a: 0, b: 0, label: '0' },
        { a: 0, b: 1, label: '1', bend: -0.2 },
        { a: 1, b: 0, label: '0', bend: -0.2 },
      ],
    });
    a += X.callout(6, 30, ['self-loop: stay in', 'this state'], [125, 108], { from: [66, 52] });
    a += X.callout(150, 30, ['arrow: a transition,', 'taken at a clock edge'], [196, 130], { from: [196, 52] });
    a += X.callout(290, 52, ['its label: the input value', 'that selects this arrow'], [234, 112], { from: [286, 56] });
    a += X.callout(352, 132, ['circle: a state', 'and its name'], [341, 146], { from: [348, 134] });
    a += X.callout(310, 220, ['Moore output: z has this value', 'while the machine is in this state'], [310, 171], { from: [310, 206], anchor: 'middle' });
    a += X.callout(6, 214, ['reset arrow: the state', 'the machine starts in'], [94, 152], { from: [62, 198] });
    // Mealy: the arrow Low → High
    let b = X.diagram({
      r: 30,
      states: [
        { x: 50, y: 150, label: 'Low' },
        { x: 220, y: 150, label: 'High' },
      ],
      edges: [{ a: 0, b: 1, label: '1/1', bend: -0.2 }],
    });
    b += X.callout(6, 52, ['input x that', 'selects the arrow'], [126, 103], { from: [84, 74] });
    b += X.callout(150, 52, ['output z while the', 'machine is still in Low'], [144, 103], { from: [176, 74] });
    b += X.note(135, 220, 'label on a Mealy arrow: input / output');
    return X.panels(
      [{ title: 'Moore machine: output in the state', svg: a, w: 456, h: 240 }, { title: 'Mealy machine: output on the arrow', svg: b, w: 284, h: 240 }],
      'How to read a state diagram: a circle is a state with its name, an arrow is a transition labeled with the input value that selects it, a self-loop means stay, a short arrow from nowhere marks the reset state; a Moore output is written in the state, a Mealy output after a slash on the arrow',
      { gap: 12, pad: 4, stack: narrow, valign: 'top' }
    );
  }

  /** Moore and Mealy rising-edge detectors, drawn from the kit's machines. */
  function edgeDiagramsSvg(narrow) {
    const moore = X.diagram({
      r: 29,
      states: [
        { x: 70, y: 100, label: 'Low', sub: 'z=0', initial: Math.PI },
        { x: 200, y: 100, label: 'Rise', sub: 'z=1', tint: C.dig, subColor: C.dig },
        { x: 330, y: 100, label: 'High', sub: 'z=0' },
      ],
      edges: X.edgesOf(edgeMoore, { '0>1': { bend: -0.2 }, '1>0': { bend: -0.2 }, '1>2': { side: -1 }, '2>0': { bend: -0.42 } }),
    });
    const mealy = X.diagram({
      r: 29,
      states: [
        { x: 60, y: 100, label: 'Low', initial: Math.PI },
        { x: 210, y: 100, label: 'High' },
      ],
      edges: X.edgesOf(edgeMealy, { '0>1': { bend: -0.22, labelColor: C.dig, color: C.dig }, '1>0': { bend: -0.22 } }),
    });
    return X.panels(
      [{ title: 'Moore: output written in the state', svg: moore, w: 380, h: 200 }, { title: 'Mealy: output written on the arrow', svg: mealy, w: 270, h: 200 }],
      'State diagrams of a rising-edge detector: a Moore machine with three states and a Mealy machine with two',
      { gap: 36, pad: 4, stack: narrow, valign: 'top' }
    );
  }

  /** One row of the state table is the set of arrows that leave one state. */
  function tableDiagramSvg(narrow) {
    const dia = X.diagram({
      r: 29,
      states: [
        { x: 70, y: 100, label: 'Low', sub: 'z=0', initial: Math.PI, tint: C.acc, subColor: C.ana },
        { x: 200, y: 100, label: 'Rise', sub: 'z=1' },
        { x: 330, y: 100, label: 'High', sub: 'z=0' },
      ],
      edges: X.edgesOf(edgeMoore, {
        '0>0': { color: C.good, width: 2.4 },
        '0>1': { bend: -0.2, color: C.acc, width: 2.4 },
        '1>0': { bend: -0.2 }, '1>2': { side: -1 }, '2>0': { bend: -0.42 },
      }),
    });
    const m = edgeMoore;
    const rows = m.states.map((st, s) => [
      { t: st.name, plain: true, weight: 700 },
      { t: m.name(m.step(s, 0).n), plain: true, color: s === 0 ? C.good : undefined, weight: s === 0 ? 700 : 600 },
      { t: m.name(m.step(s, 1).n), plain: true, color: s === 0 ? C.acc : undefined, weight: s === 0 ? 700 : 600 },
      { t: String(st.out[0]), color: s === 0 ? C.ana : undefined, weight: s === 0 ? 700 : 600 },
    ]);
    const tb = X.table(4, 34, { cols: [76, 70, 70, 44], head: ['State', 'x = 0', 'x = 1', 'z'], rows, rh: 30, size: 13.5, hi: { 0: C.acc }, vlines: [1, 3] });
    let t = tb.svg + G.text(tb.x(1) + 70, 24, 'next state', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    t += X.note(tb.W / 2 + 4, 34 + tb.H + 26, 'the row of Low = the two arrows');
    t += X.note(tb.W / 2 + 4, 34 + tb.H + 43, 'that leave Low, and its output');
    return X.panels(
      [{ title: 'State diagram', svg: dia, w: 380, h: 200 }, { title: 'State table', svg: t, w: 270, h: 200 }],
      'The Moore edge detector as a state diagram and as a state table: the row of state Low holds the two arrows that leave Low (x = 0 stays in Low, x = 1 goes to Rise) and its output z = 0',
      { gap: 36, pad: 4, stack: narrow, valign: 'top' }
    );
  }

  /** Timing of both detectors for the same input, computed from the two machines; a short pulse lies between two edges. */
  function timingSvg() {
    const xev = [[0, 0], [1.6, 1], [4.4, 0], [5.3, 1], [5.6, 0], [6.7, 1]];
    const n = 8;
    const T = 8.72;
    const mo = X.wave(edgeMoore, xev, n, { T });
    const me = X.wave(edgeMealy, xev, n, { T });
    const rows = [
      { name: 'x', ev: xev, color: C.ink },
      { name: 'Moore state', bus: mo.bus({ hot: (q) => q === 1, hotColor: C.good }) },
      { name: 'Moore z', ev: mo.z, color: C.good },
      { name: 'Mealy state', bus: me.bus() },
      { name: 'Mealy z', ev: me.z, color: C.warn },
    ];
    const x0 = 112;
    const tm = X.timing(x0, 26, rows, { n, sw: 66, T, rh: 38 });
    let s = '';
    // the Moore pulses, and where the Mealy output was already 1 one edge earlier
    s += tm.band(2, 3, { color: C.good, opacity: 0.1 }) + tm.band(7, 8, { color: C.good, opacity: 0.1 });
    s += tm.svg;
    s += G.text(tm.X(5.45), tm.hi(5) - 7, 'glitch', { size: 12.5, weight: 700, anchor: 'middle', color: C.bad });
    s += G.text(tm.X(5.45), tm.hi(1) - 6, 'short spike', { size: 12.5, weight: 700, anchor: 'middle', color: C.muted });
    // what a circuit on the same clock samples: the Mealy 1 at edge 2, the Moore 1 at edge 3
    s += G.circle(tm.X(2), tm.hi(5), 4.5, { fill: X.BG, color: C.warn, width: 2 }) + G.circle(tm.X(3), tm.hi(3), 4.5, { fill: X.BG, color: C.good, width: 2 });
    s += G.text(tm.X(2.3), tm.mid(5) + 1, 'sampled as 1 at edge 2', { size: 12.5, weight: 700, color: C.warn });
    s += G.text(tm.X(3.3), tm.mid(3) + 1, 'sampled as 1 at edge 3', { size: 12.5, weight: 700, color: C.good });
    return X.fig(x0 + T * 66 + 10, tm.bottom + 6, 'Timing diagram of the two edge detectors for the same input x: the Moore output is 1 for the whole cycle after edges 2 and 7, the Mealy output is 1 earlier and only until the edge, and a short spike on x between edges 5 and 6 appears on the Mealy output only', s);
  }

  /** A clocked circuit to analyze: D0 = Q0 ⊕ x, D1 = Q1 ⊕ Q0·x, z = Q1·Q0·x. */
  function analysisSvg() {
    const RX = 40, R0 = 66, R1 = 92;
    const QC = C.dig;
    let s = '';
    const tap = (rx, p, col) => G.wire([[rx, p[1]], p], { color: col }) + G.dot(rx, p[1], { color: col });
    // z = Q1·Q0·x
    const g3 = G.gate('and', 160, 62, { n: 3, h: 46 });
    s += tap(R1, g3.ins[0], QC) + tap(R0, g3.ins[1], QC) + tap(RX, g3.ins[2]);
    s += G.wire([g3.out, [506, g3.out[1]]]) + G.head(514, g3.out[1], 0, { color: C.wire, head: 9 });
    s += X.sig(522, g3.out[1] + 5, 'z', { color: C.warn });
    // D0 = Q0 ⊕ x
    const x0 = G.gate('xor', 262, 134);
    s += tap(RX, x0.ins[0]) + tap(R0, x0.ins[1], QC);
    // Q0·x, then D1 = Q1 ⊕ Q0·x
    const a1 = G.gate('and', 160, 226);
    s += tap(RX, a1.ins[0]) + tap(R0, a1.ins[1], QC);
    const x1 = G.gate('xor', 262, 250);
    s += G.wire([a1.out, [228, a1.out[1]], [228, x1.ins[0][1]], x1.ins[0]]);
    s += tap(R1, x1.ins[1], QC);
    // flip-flops
    const f0 = FB.ff(352, x0.out[1] - 0.26 * 92, { qn: false });
    const f1 = FB.ff(352, x1.out[1] - 0.26 * 92, { qn: false });
    s += G.wire([x0.out, f0.in[0]]) + G.wire([x1.out, f1.in[0]]);
    s += X.sig(322, x0.out[1] - 8, 'D_0', { anchor: 'middle' }) + X.sig(322, x1.out[1] - 8, 'D_1', { anchor: 'middle' });
    s += G.text(390, f0.y - 7, 'FF0', { size: 12.5, weight: 700, anchor: 'middle', color: C.muted }) + G.text(390, f1.y - 7, 'FF1', { size: 12.5, weight: 700, anchor: 'middle', color: C.muted });
    // feedback to the rails
    s += G.wire([f0.q, [484, f0.q[1]], [484, 352], [R0, 352], [R0, 36]], { color: QC });
    s += G.wire([f1.q, [466, f1.q[1]], [466, 338], [R1, 338], [R1, 36]], { color: QC });
    s += G.wire([[RX, 36], [RX, a1.ins[0][1]]]);
    s += X.sig(RX, 26, 'x', { anchor: 'middle' }) + X.sig(R0, 26, 'Q_0', { anchor: 'middle', color: QC }) + X.sig(R1, 26, 'Q_1', { anchor: 'middle', color: QC });
    s += X.sig(464, f0.q[1] - 8, 'Q_0', { anchor: 'middle', color: QC }) + X.sig(452, f1.q[1] - 8, 'Q_1', { anchor: 'middle', color: QC });
    s += g3.svg + x0.svg + a1.svg + x1.svg + f0.svg + f1.svg;
    return X.fig(540, 364, 'Circuit with two D flip-flops FF0 and FF1, two XOR gates and two AND gates: a three-input AND of Q1, Q0 and x gives the output z; an XOR of x and Q0 drives D0; an AND of x and Q0 feeds an XOR with Q1 that drives D1', s);
  }

  /** State diagram of the analyzed circuit. */
  function analysisDiagramSvg() {
    const q = Math.PI / 4;
    const s = X.diagram({
      r: 28,
      states: [
        { x: 110, y: 96, label: '00' },
        { x: 300, y: 96, label: '01' },
        { x: 300, y: 236, label: '10' },
        { x: 110, y: 236, label: '11' },
      ],
      edges: [
        { a: 0, b: 0, label: '0/0', loop: -3 * q, off: 22 },
        { a: 1, b: 1, label: '0/0', loop: -q, off: 22 },
        { a: 2, b: 2, label: '0/0', loop: q, off: 22 },
        { a: 3, b: 3, label: '0/0', loop: 3 * q, off: 22 },
        { a: 0, b: 1, label: '1/0' },
        { a: 1, b: 2, label: '1/0', off: 20 },
        { a: 2, b: 3, label: '1/0' },
        { a: 3, b: 0, label: '1/1', off: 20, color: C.warn, labelColor: C.warn, width: 2.4 },
      ],
    });
    return X.fig(410, 332, 'State diagram with the four states 00, 01, 10, 11 in a ring: with x = 0 each state loops on itself with output 0, with x = 1 the states follow 00, 01, 10, 11 and back to 00, and only the arrow from 11 to 00 has output 1', s);
  }

  const B = F.bitAnswers;

  EL.lesson({
    id: 'fsm-intro',
    subcategory: 'state-machines',
    title: 'State machines: Moore and Mealy',
    summary: 'What the state of a sequential circuit is, the three-part structure every synchronous state machine shares, state diagrams and state tables, the timing difference between Moore and Mealy outputs, and how to work out what an unknown clocked circuit does.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Explain what the state of a circuit is and why a finite number of states can summarize an endless input history',
      'Draw the structure of a synchronous state machine — next-state logic, state register, output logic — and say what happens at a clock edge',
      'Read and write state diagrams and state tables for Moore and Mealy machines',
      'Compare the output timing of Moore and Mealy machines, including glitches on Mealy outputs',
      'Analyze a clocked circuit: flip-flop input equations → next-state equations → state table → state diagram',
    ],
    references: [
      { book: 'brown', where: 'Chapter 6, sections 6.3 Mealy State Model and 6.9 Analysis of Synchronous Sequential Circuits' },
      { book: 'mano', where: 'Chapter 4, sections 4-1 Sequential Circuit Definitions and 4-4 Sequential Circuit Analysis' },
      { book: 'hwang', where: 'Chapter 7, sections 7.1 Finite-State-Machine (FSM) Models, 7.2 State Diagrams and 7.3 Analysis of Sequential Circuits' },
      { book: 'kleitz', where: 'Chapter 12, Counter Circuits and VHDL State Machines (12-1 Analysis of Sequential Circuits, 12-11 Implementing State Machines in VHDL)' },
    ],
    tags: ['state machine', 'FSM', 'Moore machine', 'Mealy machine', 'state diagram', 'state table', 'sequential circuit analysis'],
    blocks: [
      {
        type: 'text',
        md:
          'A push button is read by a circuit on every tick of a 1 kHz [[Clock|clock]]. Each press should add **one** to a counter — but a finger stays on the button for a few hundred clock cycles. A plain gate cannot tell the first cycle of a press from the two-hundredth; it only sees “the button is pressed now”.\n\n' +
          'What the circuit needs is a little **memory of the past**: “was the button already pressed at the previous tick?” With that one bit of history the problem becomes easy — produce a pulse only when the button is pressed now **and** was not pressed before. That bit of history is the circuit’s **state**.',
      },
      { type: 'text', md: '## The state: a summary of the past' },
      {
        type: 'text',
        md:
          'The complete input history of a running circuit grows without end. A useful circuit never needs all of it — only the part that matters for what it must do next. The **state** is exactly that summary. For the button, “pressed at the last tick” or “not pressed” is all there is to know; for a circuit that recognizes a code, the state says how much of the code has been seen so far.\n\n' +
          'When the number of different situations is finite, the circuit is a [[Finite state machine|finite state machine]] (FSM). Its state is held in [[Flip-flop|flip-flops]]: with $n$ flip-flops there are $2^{n}$ different codes, so up to $2^{n}$ states. Counters, shift registers, traffic-light controllers, the control unit of a processor and a USB interface are all state machines.',
      },
      {
        type: 'formula',
        tex: R`2^{n} \ge N \quad\Rightarrow\quad n = \lceil \log_{2} N \rceil`,
        caption: 'The smallest number of flip-flops for N states (with one code per state)',
        where: [['N', 'number of states the machine needs'], ['n', 'number of flip-flops in the state register'], [R`\lceil\;\rceil`, 'round up to the next whole number']],
      },
      {
        type: 'text',
        md: 'For example, a machine with 5 states needs $\\lceil \\log_{2} 5 \\rceil = 3$ flip-flops: two give only 4 codes, three give 8 — and 3 of those 8 codes are never used. That is the **minimum**. A designer may also spend more flip-flops to make the logic around them simpler; the extreme is a [[One-hot encoding|one-hot]] code with one flip-flop per state ($n = N$), which you will meet in [ASM charts](#lesson-asm-charts).',
      },
      {
        type: 'figure',
        svg: codesSvg(),
        caption: 'Five states S0 to S4 do not fit into the four codes of two flip-flops. Three flip-flops give eight codes: five are used and three are left over.',
      },
      { type: 'text', md: '## Three blocks and a loop' },
      {
        type: 'text',
        md:
          'Every synchronous state machine is built from the same three parts:\n\n' +
          '* The [[State register|state register]] — $n$ [[Edge-triggered|edge-triggered]] flip-flops sharing one clock. It holds the **present state** $S$.\n' +
          '* The [[Next-state logic|next-state logic]] — a combinational circuit that looks at the present state and the inputs and works out the **next state** $S^{+}$. Its outputs drive the flip-flop inputs.\n' +
          '* The [[Output logic|output logic]] — a combinational circuit that produces the outputs.\n\n' +
          'Between two clock edges the next-state logic has a whole clock period to settle. At the active edge the register loads $S^{+}$, which becomes the new present state, and the loop starts again. The state can therefore change **only at clock edges**, once per cycle.',
      },
      {
        type: 'figure',
        svg: structureSvg(false),
        svgNarrow: structureSvg(true),
        caption: 'The structure of a synchronous state machine. The present state is fed back to the next-state logic. In a Mealy machine (dashed path) the inputs also go directly to the output logic.',
      },
      {
        type: 'formula',
        tex: R`S^{+} = \delta(S,\,x) \qquad z = \lambda(S)\ \text{(Moore)} \qquad z = \lambda(S,\,x)\ \text{(Mealy)}`,
        caption: 'What the two blocks of logic compute',
        where: [
          ['S', 'present state (the contents of the state register)'],
          ['S^{+}', 'next state, loaded at the next active clock edge'],
          ['x, z', 'inputs and outputs'],
          [R`\delta`, 'next-state function, built as the next-state logic'],
          [R`\lambda`, 'output function, built as the output logic'],
        ],
      },
      {
        type: 'text',
        md:
          'The last two formulas are the only difference between the two kinds of state machine:\n\n' +
          '* In a [[Moore machine|Moore machine]] the outputs depend **only on the present state**.\n' +
          '* In a [[Mealy machine|Mealy machine]] the outputs depend on the present state **and the present inputs**.',
      },
      {
        type: 'sim',
        id: 'fsm-inside',
        params: { preset: 'edge', kind: 'moore' },
        caption: 'Inside a state machine: the rising-edge detector for a push button. Watch the next-state logic choose a new state during the cycle (dashed arrow) and the register take it at the clock edge. Switch between *Moore* and *Mealy*, and turn auto input off to set x yourself between edges.',
      },
      { type: 'text', md: '## State diagrams and state tables' },
      {
        type: 'text',
        md:
          'A [[State diagram|state diagram]] draws each state as a circle and each possible transition as an arrow, labeled with the input value that causes it. An arrow from a state back to itself means “stay”. A short arrow from nowhere marks the **reset state** the machine starts in.',
      },
      {
        type: 'figure',
        svg: anatomySvg(false),
        svgNarrow: anatomySvg(true),
        caption: 'How to read a state diagram, on two states of the edge detector that follows. In a Moore machine the output is written inside the state; in a Mealy machine it follows the input after a slash on the arrow.',
      },
      {
        type: 'text',
        md:
          'Here is the button edge detector in both forms. The Moore version needs **three** states: *Low* (button not pressed), *Rise* (just pressed — the only state with output 1) and *High* (still held). The Mealy version gets away with **two**, *Low* and *High*, because its output can look at x directly: it gives 1 on the arrow from Low with x = 1. Labels on Mealy arrows read **input / output**.',
      },
      {
        type: 'figure',
        svg: edgeDiagramsSvg(false),
        svgNarrow: edgeDiagramsSvg(true),
        caption: 'The rising-edge detector as a Moore machine (output z inside each state) and as a Mealy machine (x / z on each arrow). Both start in Low.',
      },
      {
        type: 'text',
        md: 'A [[State table|state table]] holds the same information as a list: one row per present state, one column per input value. It is the form you need for designing the logic.',
      },
      {
        type: 'table',
        caption: 'State tables of the edge detector. Moore: next state per input, one output per state. Mealy: next state / output for each input.',
        head: ['Present state', 'Moore: next, x = 0', 'next, x = 1', 'z', 'Mealy: x = 0', 'x = 1'],
        rows: [
          ['Low', 'Low', 'Rise', '0', 'Low / 0', 'High / 1'],
          ['Rise', 'Low', 'High', '**1**', '—', '—'],
          ['High', 'Low', 'High', '0', 'Low / 0', 'High / 0'],
        ],
      },
      {
        type: 'figure',
        svg: tableDiagramSvg(false),
        svgNarrow: tableDiagramSvg(true),
        caption: 'The same machine twice. One row of the state table is one state with the arrows that leave it: the row of Low says “stay for x = 0” (green loop), “go to Rise for x = 1” (blue arrow) and z = 0.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The Moore edge detector is in state **Rise**. At the next clock edge x is still 1. Which state follows, and what is z during the following clock cycle?',
          choices: ['High, z = 0', 'Rise, z = 1', 'Low, z = 0', 'High, z = 1'],
          answer: 0,
          explain: 'From Rise with x = 1 the arrow goes to **High**, and High has z = 0. So the output pulse lasts exactly one clock cycle, however long the button is held.',
        },
      },
      { type: 'text', md: '## Moore and Mealy: when does the output change?' },
      {
        type: 'text',
        md:
          'Both detectors give one pulse per press, but not at the same moment. Follow the timing diagram below, in which x goes to 1 between edges 1 and 2:\n\n' +
          '* The **Moore** output belongs to a state, so it can only change when the state changes — just after a clock edge. The register samples x = 1 at edge 2 and enters Rise; z is 1 for the whole cycle from edge 2 to edge 3.\n' +
          '* The **Mealy** output is computed from the state and x. It becomes 1 as soon as x rises (after a gate delay) and returns to 0 when the register moves to High at edge 2.\n\n' +
          'If another circuit on the same clock samples z, it sees the Mealy pulse at **edge 2** and the Moore pulse at **edge 3**: the Mealy machine reacts **one clock cycle earlier**. The price shows between edges 5 and 6, where x has a short spike that is gone before the next edge. The Moore machine never notices it. The Mealy output copies it — a [[Hazard|glitch]] on z. The same thing happens if x itself has glitches, or if it is an asynchronous signal that changes at any moment. (A signal from outside the clocked system, such as the push button, should first pass through a [[Synchronizer|synchronizer]]; [Setup, hold and metastability](#lesson-sequential-timing) explains why.)',
      },
      {
        type: 'figure',
        svg: timingSvg(),
        caption: 'Edge detectors fed with the same input, with the state written in every clock cycle. Numbers mark rising clock edges; green bands show the Moore pulses. A circuit that samples z sees the Mealy pulse one edge earlier, and the short spike on x between edges 5 and 6 appears on the Mealy output only.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Moore machine', md: '* Outputs depend on the state only: $z = \\lambda(S)$\n* Outputs change only just after a clock edge and stay steady for a whole cycle\n* Input glitches cannot reach the outputs\n* Often needs more states, and reacts one cycle later' },
          { title: 'Mealy machine', md: '* Outputs depend on the state and the inputs: $z = \\lambda(S, x)$\n* Outputs can change at any time when an input changes\n* Fewer states, and the response comes in the same cycle\n* Input changes and glitches pass straight to the outputs' },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistakes',
        md:
          '* **Reading a Mealy label x / z as “move, then output”.** The output on an arrow is present while the machine is still in the state the arrow **leaves**, as soon as x has that value — before the clock edge, not after it.\n' +
          '* **Giving a Moore output one cycle too early.** A Moore machine shows the output of the state it is in now. An input that is sampled at a clock edge can change z only after that edge.\n' +
          '* **Letting the state follow x between edges.** Only the next-state logic (and a Mealy output) follows x at once. The state register waits for the clock.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Getting the best of both',
        md: 'A common trick is to pass a Mealy output through one more flip-flop. The extra flip-flop removes the glitches and gives a steady output for a whole cycle — but it also adds back the cycle of delay, so the result behaves like a Moore output. Many FPGA designers register every output of a state machine for this reason.',
      },
      {
        type: 'sim',
        id: 'moore-mealy-detector',
        params: { pattern: '010' },
        caption: 'Two detectors for the input pattern 010 fed with the same bits: a Moore machine (four states) and a Mealy machine (three states). Step the clock by hand and compare when each z goes to 1. Change x between edges and watch the Mealy output react at once.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'A Moore machine’s output can change in the middle of a clock cycle if an input changes.',
          answer: false,
          explain: 'A Moore output is a function of the state only, and the state changes only at clock edges. (Strictly, it changes a short delay **after** the edge, while the output logic settles.)',
        },
      },
      { type: 'text', md: '## Analyzing a clocked circuit' },
      {
        type: 'text',
        md: 'Often you are given a circuit and must find out what it does. Analysis is the design procedure run backward. The flip-flops are the state register; everything else is next-state or output logic.',
      },
      {
        type: 'steps',
        title: 'From circuit to behavior',
        items: [
          { title: 'Name the state variables', md: 'Call the flip-flop outputs $Q_1, Q_0, \\dots$; the present state is the code $Q_1Q_0$. Mark the inputs and outputs.' },
          { title: 'Write the flip-flop input equations', md: 'Read the logic in front of every flip-flop input, for example $D_0 = Q_0 \\oplus x$. Write the output equations too.' },
          { title: 'Turn them into next-state equations', md: 'Use the [[Characteristic table|characteristic equation]] of the flip-flop. For a D flip-flop $Q^{+} = D$, so $Q_0^{+} = D_0$. For JK: $Q^{+} = J\\overline{Q} + \\overline{K}Q$; for T: $Q^{+} = T \\oplus Q$.' },
          { title: 'Fill in the state table', md: 'For every present state and every input combination, evaluate the next-state and output equations.' },
          { title: 'Draw the state diagram and describe it', md: 'Draw circles for the states and arrows from the table. Then look at the diagram and say in words what the machine does.' },
        ],
      },
      {
        type: 'example',
        title: 'What does this circuit do?',
        problem: 'Analyze this circuit: find its state table and state diagram and describe its behavior. Is it a Moore or a Mealy machine?',
        figure: {
          svg: analysisSvg(),
          caption: 'The circuit to analyze: two D flip-flops, two XOR gates and two AND gates. The rails on the left carry the input x and the fed-back flip-flop outputs. Output z comes from an AND gate that also looks at x.',
        },
        solved: {
          svg: analysisDiagramSvg(),
          caption: 'State diagram of the analyzed circuit (labels x / z). With x = 0 every state loops on itself; with x = 1 the states follow the ring 00 → 01 → 10 → 11 → 00. The carry output is 1 only on the arrow that wraps around.',
        },
        steps: [
          R`Input equations, read from the gates: $D_0 = Q_0 \oplus x$, $D_1 = Q_1 \oplus Q_0x$, and the output $z = Q_1Q_0x$.`,
          R`D flip-flops, so $Q_0^{+} = Q_0 \oplus x$ and $Q_1^{+} = Q_1 \oplus Q_0x$.`,
          R`With $x = 0$: $Q_0^{+} = Q_0$ and $Q_1^{+} = Q_1$ — every state stays where it is, and $z = 0$.`,
          R`With $x = 1$: $Q_0^{+} = \overline{Q_0}$, and $Q_1$ flips only when $Q_0 = 1$. So 00 → 01 → 10 → 11 → 00: the code counts up in binary.`,
          R`Output: $z = 1$ only in state 11 with $x = 1$, which is exactly the step from 11 back to 00.`,
          'Because z depends on x as well as on the state, it is a **Mealy** machine.',
        ],
        answer: 'A 2-bit binary up-counter with a count enable x: it counts when x = 1 and holds when x = 0. The Mealy output z is the carry: it is 1 during the cycle in which the counter wraps from 11 to 00.',
      },
      {
        type: 'table',
        caption: 'State table of the analyzed circuit (next state Q₁⁺Q₀⁺ / output z)',
        head: ['Present Q₁Q₀', 'x = 0', 'x = 1'],
        rows: [
          ['00', '00 / 0', '01 / 0'],
          ['01', '01 / 0', '10 / 0'],
          ['10', '10 / 0', '11 / 0'],
          ['11', '11 / 0', '00 / **1**'],
        ],
      },
      {
        type: 'reveal',
        title: 'Where does the machine start?',
        md: 'The table says nothing about where the machine starts. After power-up, flip-flops can hold any code, so real designs add a **reset** that forces the register to a known state — the one marked with the short entry arrow in the state diagram. In this counter any start state would do; in a controller, starting in the wrong state could switch on the wrong outputs.',
      },
      {
        type: 'keypoints',
        items: [
          'The **state** is the part of the past a circuit must remember to decide what to do next. With $n$ flip-flops a machine can have up to $2^{n}$ states.',
          'Every synchronous FSM = **next-state logic** + **state register** + **output logic**, with the present state fed back. The state changes only at clock edges.',
          '**Moore:** outputs depend on the state only — steady for a whole cycle, glitch-free, one cycle later. **Mealy:** outputs depend on state and inputs — earlier and often with fewer states, but input changes and glitches reach the outputs.',
          'A **state diagram** shows states as circles and transitions as labeled arrows (Moore: output in the circle; Mealy: input/output on the arrow). A **state table** lists the same information row by row.',
          'Analysis: flip-flop input equations → next-state equations (characteristic equations) → state table → state diagram → a description in words.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What does the state of a sequential circuit represent?',
        choices: [
          'The part of the input history the circuit needs to decide its future behavior',
          'The complete list of all inputs since power-up',
          'The value of the outputs at the last clock edge',
          'The number of clock edges since reset',
        ],
        answer: 0,
        explain: 'The state is a **summary** of the past — just enough to decide the next state and the outputs. Storing the full history would need unlimited memory.',
      },
      {
        type: 'numeric',
        q: 'A controller needs 12 different states. What is the smallest number of flip-flops it needs with a binary state code?',
        answer: 4,
        tolerance: 0,
        calc: { expr: 'log(12)/log(2)', label: 'log₂ 12, rounded up', round: 'up' },
        explain: '$2^{3} = 8 < 12 \\le 16 = 2^{4}$, so **4** flip-flops.',
      },
      {
        type: 'tf',
        q: 'In a Mealy machine the outputs depend on the present state and the present inputs.',
        answer: true,
        explain: 'Yes — that is the definition. In a Moore machine they depend on the present state only.',
      },
      {
        type: 'mcq',
        q: 'The Mealy edge detector is in state Low. Half-way through a clock cycle x changes from 0 to 1. When does z become 1?',
        choices: ['Right away, after the delay of the output logic', 'At the next rising clock edge', 'One clock cycle after the next edge', 'Never: Mealy outputs only change at edges'],
        answer: 0,
        explain: 'A Mealy output is combinational in the inputs: $z = \\overline{Q}\\,x$ becomes 1 as soon as x does. At the next edge the machine moves to High and z drops again.',
      },
      {
        type: 'multi',
        q: 'Which statements compare Moore and Mealy machines correctly? Select all that apply.',
        choices: [
          'A Mealy machine often needs fewer states for the same task',
          'A short glitch on an input can appear on a Mealy output',
          'Moore outputs stay constant for a whole clock cycle',
          'A Moore machine reacts to an input in the same clock cycle',
        ],
        answer: [0, 1, 2],
        explain: 'Moore outputs wait for the state to change, so the reaction comes **one cycle later**. The other three statements are true.',
      },
      {
        type: 'match',
        q: 'Match each part of a state machine with its job.',
        pairs: [
          ['Next-state logic', 'Works out the next state from the present state and the inputs'],
          ['State register', 'Holds the present state and loads the next state at the clock edge'],
          ['Output logic', 'Produces the outputs from the state (and, in a Mealy machine, the inputs)'],
        ],
        explain: 'Two combinational blocks and one register: the register is the only part with memory.',
      },
      {
        type: 'text',
        q: 'The **Moore** edge detector starts in Low. At five successive clock edges the input is x = 0, 1, 1, 0, 1. Write the output z during the cycle after each edge as a 5-bit string (for example 00000).',
        answer: B('01001'),
        explain: 'States after the edges: Low, Rise, High, Low, Rise. Only Rise has z = 1, so z = **01001**.',
      },
      {
        type: 'order',
        q: 'Put the steps of analyzing a clocked circuit in order.',
        items: [
          'Write the flip-flop input equations and the output equations',
          'Turn them into next-state equations with the characteristic equations',
          'Fill in the state table for every state and input',
          'Draw the state diagram and describe the behavior',
        ],
        explain: 'Equations first, then the table, then the diagram — the design procedure in reverse.',
      },
      {
        type: 'mcq',
        q: R`A circuit has two D flip-flops with $D_1 = Q_0$ and $D_0 = x$. It is in state $Q_1Q_0 = 10$ and $x = 1$. What is the state after the next clock edge?`,
        choices: ['01', '11', '10', '00'],
        answer: 0,
        explain: R`$Q_1^{+} = D_1 = Q_0 = 0$ and $Q_0^{+} = D_0 = x = 1$, so the next state is **01**. (This circuit is a 2-bit shift register for x.)`,
      },
      { type: 'gen', exercise: 'moore-mealy-output-string' },
    ],
  });
})();
