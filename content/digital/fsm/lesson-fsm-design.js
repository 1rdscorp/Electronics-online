/* Digital → Finite state machines — lesson: Designing a state machine step by step */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.fsmKit;

  /* ------------------------------------------------------------------ the machines */
  const X = F.fig;
  const G = X.G;
  const C = X.C;
  const FB = X.B;
  const DL = EL.dlogic;
  const mooreSpike = F.detector('010', 'moore');
  const mealySpike = F.detector('010', 'mealy');
  const syMoore = F.synth(mooreSpike, { assign: 'binary', ff: 'D' });
  const syMealy = F.synth(mealySpike, { assign: 'binary', ff: 'D' });
  const syMealyJK = F.synth(mealySpike, { assign: 'binary', ff: 'JK' });
  const crossing = F.presets.crossing();
  const syCrossGray = F.synth(crossing, { assign: 'gray', ff: 'D' });
  const syCrossBin = F.synth(crossing, { assign: 'binary', ff: 'D' });
  /** The non-overlapping version of the Moore detector: after a match, an input 1 leads back to S0. */
  const mooreNoOverlap = F.machine({
    id: 'det-010-moore-no', kind: 'moore', inputs: ['x'], outputs: ['z'],
    states: mooreSpike.states,
    next: (st, i) => (st === 3 && i === 1 ? 0 : mooreSpike.step(st, i).n),
  });
  /** The serial adder: the state is the carry, the inputs are the bits a and b, the output is the sum bit. */
  const serialAdder = F.machine({
    id: 'serial-adder', kind: 'mealy', inputs: ['a', 'b'], outputs: ['s'],
    states: [{ name: 'C0' }, { name: 'C1' }],
    next: (c, i) => ((i >> 1) + (i & 1) + c >= 2 ? 1 : 0),
    out: (c, i) => [((i >> 1) + (i & 1) + c) & 1],
  });
  const fn = (sy, id) => sy.funcs.find((g) => g.id === id);
  const HALF = Math.PI / 2;

  /* ------------------------------------------------------------------ figures */
  const mooreHints = {
    '0>1': { side: -1 }, '1>2': { side: -1 }, '2>3': { bend: -0.2 }, '3>2': { bend: -0.2 }, '2>0': { bend: -0.3 }, '3>1': { bend: -0.5 },
  };
  /** Moore detector for 010 (a fragment, 620 wide): states in a row. o: {dx, x0, y, r, noLabels, meaning} */
  function mooreRow(o = {}) {
    const dx = o.dx || 150, x0 = o.x0 || 80, y = o.y || 100;
    const hints = {};
    F.edges(mooreSpike).forEach((e) => (hints[e.key] = Object.assign({}, mooreHints[e.key], o.noLabels ? { label: '' } : {})));
    return X.diagram({
      r: o.r || 28, head: o.head,
      states: mooreSpike.states.map((st, k) => ({
        x: x0 + k * dx, y, label: st.name, size: o.size, sub: o.noLabels ? undefined : 'z=' + st.out[0],
        initial: k === 0 && !o.noLabels ? HALF : undefined, tint: st.out[0] ? C.dig : undefined, subColor: st.out[0] ? C.dig : undefined,
      })),
      edges: X.edgesOf(mooreSpike, hints),
    });
  }
  function mooreDiagram() {
    let s = mooreRow();
    const means = ['nothing useful yet', 'the input ends in 0', 'the input ends in 01', 'ends in 010: found'];
    means.forEach((t, k) => (s += G.text(80 + k * 150, 236, t, { size: 12.5, weight: 600, anchor: 'middle', color: k === 3 ? C.dig : C.muted })));
    return X.fig(620, 248, 'State diagram of the Moore detector for 010: states S0 to S3 in a row, each standing for how much of the pattern the input ends with; only S3 has z = 1', s);
  }

  /** The design procedure as a strip of stages, each with what it produces for the Moore 010 detector. */
  function procedureSvg() {
    const cw = 232, ch = 164, gx = 22, gy = 30;
    const cx = (k) => 4 + (k % 3) * (cw + gx);
    const cy = (k) => 4 + Math.floor(k / 3) * (ch + gy);
    const titles = ['Specification', 'State diagram', 'State table', 'State codes', 'Equations', 'Circuit, verified'];
    let s = '';
    titles.forEach((t, k) => {
      const x = cx(k), y = cy(k);
      s += G.rect(x, y, cw, ch, { rx: 9, fill: 'none', color: C.line, width: 1.4 });
      s += G.circle(x + 20, y + 20, 11, { fill: 'none', color: C.acc, width: 1.8 }) + G.text(x + 20, y + 24.6, String(k + 1), { size: 13, weight: 700, anchor: 'middle', color: C.acc });
      s += G.text(x + 38, y + 24.8, t, { size: 13.5, weight: 700 });
      if (k % 3 < 2) s += G.arrow(x + cw + 3, y + ch / 2, x + cw + gx - 3, y + ch / 2, { color: C.acc, width: 2.2 });
    });
    // from the end of the first row to the start of the second
    s += G.wire([[cx(2) + cw / 2, cy(2) + ch], [cx(2) + cw / 2, cy(2) + ch + gy / 2], [cx(3) + cw / 2, cy(2) + ch + gy / 2], [cx(3) + cw / 2, cy(3) - 7]], { color: C.acc, width: 2.2 });
    s += G.head(cx(3) + cw / 2, cy(3) - 1, HALF, { color: C.acc, head: 9 });
    const note = (k, t, dy) => G.text(cx(k) + cw / 2, cy(k) + ch - 10 - (dy || 0), t, { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    // 1 specification
    {
      const x = cx(0), y = cy(0);
      s += G.text(x + cw / 2, y + 56, 'one bit of x in every clock cycle', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
      const r = FB.cells(x + 34, y + 70, ['0', '1', '0'], { w: 30, h: 30, size: 15, tint: () => C.acc });
      s += r.svg + G.arrow(r.x1 + 10, y + 85, r.x1 + 38, y + 85, { color: C.ink, width: 1.8 }) + G.fx(r.x1 + 46, y + 90.5, 'z = 1', { size: 16 });
      s += note(0, 'for one cycle after 0, 1, 0;', 17) + note(0, 'patterns may overlap');
    }
    // 2 state diagram (the arrows of the model, without their labels)
    s += X.at(cx(1), cy(1) + 30, mooreRow({ dx: 57, x0: 30, y: 60, r: 15, size: 12, noLabels: true, head: 7 }));
    s += note(1, 'what to remember: 4 states');
    // 3 state table
    {
      const m = mooreSpike;
      const rows = m.states.map((st, k) => [{ t: st.name, plain: true, weight: 700 }, { t: m.name(m.step(k, 0).n), plain: true }, { t: m.name(m.step(k, 1).n), plain: true }, { t: String(st.out[0]), color: st.out[0] ? C.dig : undefined }]);
      s += X.table(cx(2) + 24, cy(2) + 36, { cols: [40, 54, 54, 36], head: ['', 'x = 0', 'x = 1', 'z'], rows, rh: 23, size: 12.5, vlines: [1, 3] }).svg;
    }
    // 4 codes
    {
      const x = cx(3), y = cy(3);
      mooreSpike.states.forEach((st, k) => {
        const xx = x + 22 + (k % 2) * 104, yy = y + 46 + Math.floor(k / 2) * 38;
        s += G.text(xx, yy + 19, st.name, { size: 13.5, weight: 700 });
        s += FB.cells(xx + 30, yy, F.bin(syMoore.codes[k], 2).split(''), { w: 26, h: 28, size: 15 }).svg;
      });
      s += note(3, '2 flip-flops hold the code Q₁Q₀');
    }
    // 5 equations
    ['D1', 'D0', 'z'].forEach((id, i) => (s += G.fx(cx(4) + 18, cy(4) + 62 + i * 27, X.fx(fn(syMoore, id)), { size: 16 })));
    s += note(4, 'one Karnaugh map for each');
    // 6 circuit: D1 = AND + AND → OR, D0 = NOT x, z = AND of the two flip-flop outputs
    {
      const x = cx(5), y = cy(5);
      const a1 = G.gate('and', x + 22, y + 52, { h: 18, lw: 1.8 }), a2 = G.gate('and', x + 22, y + 78, { h: 18, n: 3, lw: 1.8 });
      const o1 = G.gate('or', x + 64, y + 65, { h: 22, lw: 1.8 });
      const n1 = G.gate('not', x + 48, y + 122, { h: 16, lw: 1.8 });
      const az = G.gate('and', x + 178, y + 92, { h: 22, lw: 1.8 });
      const ffb = (yy, t) => G.rect(x + 108, yy, 42, 36, { rx: 4, fill: C.panel, color: C.ink, width: 1.8 }) + G.text(x + 129, yy + 22.5, t, { size: 12, weight: 700, anchor: 'middle' });
      let w = '';
      [a1, a2, n1].forEach((g) => g.ins.forEach((p) => (w += G.wire([[p[0] - 9, p[1]], p], { width: 1.6 }))));
      w += G.wire([a1.out, [x + 54, a1.out[1]], [x + 54, o1.ins[0][1]], o1.ins[0]], { width: 1.6 }) + G.wire([a2.out, [x + 54, a2.out[1]], [x + 54, o1.ins[1][1]], o1.ins[1]], { width: 1.6 });
      w += G.wire([o1.out, [x + 108, o1.out[1]]], { width: 1.6 }) + G.wire([n1.out, [x + 108, n1.out[1]]], { width: 1.6 });
      w += G.wire([[x + 150, o1.out[1]], [x + 164, o1.out[1]], [x + 164, az.ins[0][1]], az.ins[0]], { width: 1.6 }) + G.wire([[x + 150, n1.out[1]], [x + 164, n1.out[1]], [x + 164, az.ins[1][1]], az.ins[1]], { width: 1.6 });
      w += G.wire([az.out, [az.out[0] + 10, az.out[1]]], { width: 1.6 }) + X.sig(az.out[0] + 15, az.out[1] + 5, 'z');
      s += w + a1.svg + a2.svg + o1.svg + n1.svg + az.svg + ffb(y + 47, 'FF1') + ffb(y + 104, 'FF0');
      s += note(5, syMoore.cost.gates + ' gates, 2 flip-flops');
    }
    return X.fig(3 * cw + 2 * gx + 8, 2 * ch + gy + 8, 'The design procedure as six stages, each with its result for the 010 detector: the specification in words, the state diagram with four states, the state table, the codes of the states, the equations for D1, D0 and z, and the circuit of gates and two flip-flops', s);
  }

  /** The Moore detector with and without overlapping on the input 0101010 followed by 1, 1 (computed from the two machines). */
  function overlapTimingSvg() {
    const bits = [0, 1, 0, 1, 0, 1, 0, 1, 1];
    const n = bits.length;
    const T = n + 0.68;
    const xev = X.bitsEv(bits);
    const ov = X.wave(mooreSpike, xev, n, { T });
    const no = X.wave(mooreNoOverlap, xev, n, { T });
    const hot = (q) => q === 3;
    const rows = [
      { name: 'x', ev: xev, color: C.ink, h: 46 },
      { name: 'state', bus: ov.bus({ hot, hotColor: C.good }) },
      { name: 'z', ev: ov.z, color: C.good },
      { name: 'state', bus: no.bus({ hot, hotColor: C.ana }), h: 44 },
      { name: 'z', ev: no.z, color: C.ana },
    ];
    const x0 = 196, sw = 50;
    const tm = X.timing(x0, 26, rows, { n, sw, T });
    let s = tm.svg;
    bits.forEach((b, k) => (s += G.text(tm.X(k + 0.62), tm.hi(1) - 5, String(b), { size: 13, weight: 700, mono: true, anchor: 'middle', color: C.muted })));
    const side = (i0, i1, t, col) => {
      const ya = tm.rowTop(i0) + 6, yb = tm.rowBot(i1) - 5;
      return G.path('M128,' + ya + ' H122 V' + yb + ' H128', { color: col, width: 1.6 }) + G.text(114, (ya + yb) / 2 + 4.5, t, { size: 13, weight: 700, anchor: 'end', color: col });
    };
    s += side(2, 3, 'overlapping', C.good) + side(4, 5, 'non-overlapping', C.ana);
    const count = (w) => w.seq.filter(hot).length;
    s += G.text(x0 + T * sw + 8, tm.mid(3) + 4.5, count(ov) + ' pulses', { size: 13, weight: 700, color: C.good });
    s += G.text(x0 + T * sw + 8, tm.mid(5) + 4.5, count(no) + ' pulses', { size: 13, weight: 700, color: C.ana });
    return X.fig(x0 + T * sw + 68, tm.bottom + 6, 'Timing diagram of the Moore 010 detector for the input 0, 1, 0, 1, 0, 1, 0, 1, 1 with the state written in every clock cycle: the overlapping detector reaches S3 three times, the non-overlapping one twice', s);
  }

  /** K-maps of the Moore detector (D1, D0, z) with their groups and equations. */
  function mapsSvg() {
    let s = '';
    let x = 4;
    let H = 0;
    ['D1', 'D0', 'z'].forEach((id) => {
      const k = X.kmap(fn(syMoore, id));
      s += X.at(x, 0, k.svg);
      x += k.W + 26;
      H = Math.max(H, k.H);
    });
    return X.fig(x - 22, H, 'Karnaugh maps for D1, D0 and z of the Moore detector, each with its groups looped and its minimal equation', s);
  }

  /** Mealy detector for 010: three states in a row (a fragment). o: {dx, x0, y, r, codes (write the state codes), hints} */
  function mealyRow(o = {}) {
    const dx = o.dx || 140, x0 = o.x0 || 70, y = o.y || 100;
    const hints = Object.assign({ '0>1': { side: -1 }, '1>2': { bend: -0.2 }, '2>1': { bend: -0.2, color: C.dig, labelColor: C.dig, width: 2.2 }, '2>0': { bend: -0.5 } }, o.hints || {});
    return X.diagram({
      r: o.r || 28,
      states: mealySpike.states.map((st, k) => ({ x: x0 + k * dx, y, label: st.name, sub: o.codes ? F.bin(syMealy.codes[k], 2) : undefined, initial: k === 0 ? HALF : undefined })),
      edges: X.edgesOf(mealySpike, hints),
    });
  }
  function mealyDiagram() {
    return X.fig(420, 226, 'State diagram of the Mealy detector for 010 with three states; only the arrow from S2 with input 0 has output 1', mealyRow());
  }

  /** Moore and Mealy detectors on the same input (computed from the two machines): the Mealy 1 comes one cycle earlier. */
  function mooreMealyTimingSvg() {
    const bits = [0, 0, 1, 0, 1, 0, 1, 1];
    const n = bits.length;
    const T = n + 0.72;
    const xev = X.bitsEv(bits);
    const mo = X.wave(mooreSpike, xev, n, { T });
    const me = X.wave(mealySpike, xev, n, { T });
    const rows = [
      { name: 'x', ev: xev, color: C.ink, h: 46 },
      { name: 'Mealy state', bus: me.bus() },
      { name: 'Mealy z', ev: me.z, color: C.warn },
      { name: 'Moore state', bus: mo.bus({ hot: (q) => q === 3, hotColor: C.good }) },
      { name: 'Moore z', ev: mo.z, color: C.good },
    ];
    const x0 = 112, sw = 66;
    const tm = X.timing(x0, 26, rows, { n, sw, T });
    let s = '';
    me.seq.forEach((q, k) => k < n && mealySpike.step(q, bits[k]).o[0] && (s += tm.band(k, k + 1, { color: C.warn, opacity: 0.1, i0: 1, i1: 3 })));
    mo.seq.forEach((q, k) => q === 3 && (s += tm.band(k, k + 1, { color: C.good, opacity: 0.1, i0: 4, i1: 5 })));
    s += tm.svg;
    bits.forEach((b, k) => (s += G.text(tm.X(k + 0.62), tm.hi(1) - 5, String(b), { size: 13, weight: 700, mono: true, anchor: 'middle', color: C.muted })));
    s += G.text(tm.X(0.12), tm.lo(3) - 6, 'in the cycle of the last 0', { size: 12.5, weight: 700, color: C.warn });
    s += G.text(tm.X(0.12), tm.lo(5) - 6, 'one clock cycle later', { size: 12.5, weight: 700, color: C.good });
    return X.fig(x0 + T * sw + 10, tm.bottom + 6, 'Timing diagram of the Moore and the Mealy 010 detector for the input 0, 0, 1, 0, 1, 0, 1, 1: the Mealy output is 1 during the cycle of the last 0 of the pattern, the Moore output during the cycle after it', s);
  }

  /** The excitation tables as pictures: each flip-flop is a two-state machine. */
  function excitationSvg(narrow) {
    const panel = (type) => {
      const pins = type === 'JK' ? ['J', 'K'] : [type];
      const lab = (q, qn) => {
        const e = F.excite(type, q, qn);
        return pins.map((p) => String(e[p])).join('');
      };
      let s = X.diagram({
        r: 27,
        states: [{ x: 62, y: 86, label: 'Q=0', size: 14 }, { x: 180, y: 86, label: 'Q=1', size: 14 }],
        edges: [
          { a: 0, b: 0, label: lab(0, 0) },
          { a: 0, b: 1, label: lab(0, 1), bend: -0.24, color: C.acc, labelColor: C.acc },
          { a: 1, b: 0, label: lab(1, 0), bend: -0.24, color: C.ana, labelColor: C.ana },
          { a: 1, b: 1, label: lab(1, 1) },
        ],
      });
      s += X.note(121, 160, type === 'JK' ? 'labels: J K (X = either value)' : 'labels: the value of ' + type);
      return s;
    };
    return X.panels(
      [
        { title: 'D flip-flop: D is the next state', svg: panel('D'), w: 240, h: 168 },
        { title: 'JK flip-flop: one input is free', svg: panel('JK'), w: 240, h: 168 },
        { title: 'T flip-flop: 1 means change', svg: panel('T'), w: 240, h: 168 },
      ],
      'The excitation tables of the D, JK and T flip-flops as two-state diagrams: each arrow between Q = 0 and Q = 1 is labeled with the inputs that cause that change',
      { gap: 12, pad: 4, stack: narrow }
    );
  }

  /** The Mealy detector with its codes, and the unused code 11. */
  function mealyCodesSvg() {
    let s = mealyRow({ codes: true });
    s += X.diagram({ r: 28, states: [{ x: 478, y: 100, label: '11', sub: 'unused', dash: '5 4', color: C.muted, textColor: C.muted }] });
    s += X.note(478, 152, 'no state has this code');
    return X.fig(560, 226, 'The Mealy 010 detector with the codes 00, 01 and 10 written in its states S0, S1 and S2; the code 11 is not used', s);
  }

  /** The Mealy detector as a circuit, with D or with JK flip-flops (a fragment, 300 × 300). */
  function mealyCircuit(jk) {
    const sy = jk ? syMealyJK : syMealy;
    const QC = C.dig;
    let s = '';
    const a = G.gateIO('and', 76, 58, { ins: ['Q_0', 'x'], out: null, size: 16, h: 46 });
    const nt = G.gateIO('not', 76, 176, { ins: ['x'], out: null, size: 16 });
    const f1 = FB.ff(176, 58 - 0.26 * 88, { w: 70, h: 88, qn: false, ins: jk ? ['J', 'K'] : ['D'], labels: jk ? { in: [undefined, '1'] } : {} });
    const f0 = FB.ff(176, 176 - 0.26 * 88, { w: 70, h: 88, qn: false, ins: jk ? ['J', 'K'] : ['D'], labels: jk ? { in: [undefined, 'x'] } : {} });
    s += G.wire([a.out, f1.in[0]]) + G.wire([nt.out, f0.in[0]]);
    s += a.svg + nt.svg + f1.svg + f0.svg;
    s += G.text(211, f1.y - 7, 'FF1', { size: 12.5, weight: 700, anchor: 'middle', color: C.muted }) + G.text(211, f0.y - 7, 'FF0', { size: 12.5, weight: 700, anchor: 'middle', color: C.muted });
    s += X.sig(f1.q[0] + 6, f1.q[1] + 5, 'Q_1', { color: QC }) + X.sig(f0.q[0] + 6, f0.q[1] + 5, 'Q_0', { color: QC });
    const names = jk ? ['J_1', 'J_0'] : ['D_1', 'D_0'];
    s += X.sig(147, 58 - 9, names[0], { anchor: 'middle', color: C.muted }) + X.sig(147, 176 - 9, names[1], { anchor: 'middle', color: C.muted });
    const z = G.gateIO('and', 76, 282, { ins: ['Q_1', '~x'], out: 'z', size: 16, h: 46 });
    s += z.svg;
    s += G.text(204, 286.5, sy.cost.literals + ' literals in all', { size: 13, weight: 700, color: jk ? C.acc : C.ink });
    return s;
  }
  function dJkSvg(narrow) {
    return X.panels(
      [
        { title: 'With D flip-flops (Example 2)', svg: mealyCircuit(false), w: 300, h: 312 },
        { title: 'With JK flip-flops', color: C.acc, svg: mealyCircuit(true), w: 300, h: 312 },
      ],
      'The Mealy 010 detector as a circuit, with D flip-flops and with JK flip-flops: in both an AND gate of Q0 and x and an inverter of x drive the flip-flops and an AND gate of Q1 and NOT x gives z; the JK version also ties K1 to 1 and connects x to K0',
      { gap: 40, pad: 4, stack: narrow, valign: 'top' }
    );
  }

  const crossingRing = X.crossingRing;
  function crossingDiagram() {
    return X.fig(360, 300, 'State diagram of the crosswalk controller: Go (output G) waits for the button B, Slow (Y) and Clear (R) last one clock period, Walk (R and W) waits for the timer T', crossingRing());
  }
  /** The solved crosswalk controller: the ring with its Gray codes and the map of D0. */
  function crossingSolvedSvg() {
    let s = crossingRing({ codes: syCrossGray.codes });
    s += X.note(175, 290, 'Gray codes: one bit changes at every step');
    const k = X.kmap(fn(syCrossGray, 'D0'), { cs: 42 });
    s += X.at(366, 16, k.svg);
    s += G.fx(366 + 20, 16 + k.H + 22, X.fx(fn(syCrossGray, 'D1')), { size: 16 });
    s += X.note(366 + 96, 16 + k.H + 21, '(both states with Q₀ = 1 lead to Q₁ = 1)', { anchor: 'start' });
    return X.fig(366 + Math.max(k.W, 340) + 4, 16 + k.H + 36, 'The crosswalk controller with the Gray codes 00, 01, 11, 10 written in its states, and the Karnaugh map of D0 in the variables Q1 Q0 and B T with its three groups', s);
  }
  /** Gray against binary codes on the ring: where both bits change, and what the logic costs. */
  function codesCompareSvg(narrow) {
    const panel = (sy) => {
      let s = X.at(0, -40, crossingRing({ codes: sy.codes, plain: true }));
      s += G.fx(20, 258, X.fx(fn(sy, 'D1')), { size: 16 }) + G.fx(20, 286, X.fx(fn(sy, 'D0')), { size: 16 });
      return s;
    };
    return X.panels(
      [
        { title: 'Gray code: ' + syCrossGray.cost.literals + ' literals', color: C.acc, svg: panel(syCrossGray), w: 350, h: 296 },
        { title: 'Binary code: ' + syCrossBin.cost.literals + ' literals', svg: panel(syCrossBin), w: 350, h: 296 },
      ],
      'The ring of the crosswalk controller with Gray codes, where one bit changes at every step, and with binary codes, where two of the four steps change both bits, with the equations for D1 and D0 of each',
      { gap: 30, pad: 4, stack: narrow, valign: 'top' }
    );
  }

  /** Where the unused code 11 of the Mealy detector leads: with don't-cares, and in a safe design. */
  function unusedSvg(narrow) {
    const names = ['Q_1', 'Q_0', 'x'];
    // safe design: code 11 goes to S0 with z = 0, so nothing is left as a don't-care
    const safe = (tex, bit) => {
      const ones = [];
      for (let code = 0; code < 4; code++) for (let i = 0; i < 2; i++) if (code < 3 && bit(code, i)) ones.push((code << 1) | i);
      const res = DL.minimize(3, ones, []);
      return { tex, nv: 3, names, res, terms: res.terms, lits: res.terms.reduce((a, p) => a + p.lits, 0) };
    };
    const nx = (code, i) => syMealy.codes[mealySpike.step(code, i).n];
    const safeF = [safe('D_1', (c, i) => (nx(c, i) >> 1) & 1), safe('D_0', (c, i) => nx(c, i) & 1), safe('z', (c, i) => mealySpike.step(c, i).o[0])];
    const dcF = ['D1', 'D0', 'z'].map((id) => fn(syMealy, id));
    const lits = (fs) => fs.reduce((a, f) => a + f.lits, 0);
    const where = (fs, i) => {
      // next code and output for the flip-flops holding 11 and the input i, from the equations
      const v = (f) => F.evalFunc(f, (3 << 1) | i);
      return { n: (v(fs[0]) << 1) | v(fs[1]), z: v(fs[2]) };
    };
    const panel = (fs) => {
      const y = 150, dx = 93, x0 = 50;
      let s = mealyRow({ dx, x0, y, r: 25, hints: { '2>1': { bend: -0.2 }, '1>2': { bend: -0.2, t: 0.64 }, '0>0': { loop: -HALF - 0.5 }, '1>1': { loop: -HALF - 0.5 } } });
      const to = [where(fs, 0), where(fs, 1)];
      const edges = [];
      const st = [{ x: x0, y }, { x: x0 + dx, y }, { x: x0 + 2 * dx, y }, { x: x0 + 3 * dx, y, label: '11', dash: '5 4', color: C.bad, r: 25 }];
      const idx = (code) => syMealy.codes.indexOf(code);
      if (to[0].n === to[1].n) edges.push({ a: 3, b: idx(to[0].n), label: '0/' + to[0].z + ', 1/' + to[1].z, bend: 0.6, color: C.good, labelColor: C.good, width: 2.2 });
      else to.forEach((t, i) => edges.push({ a: 3, b: idx(t.n), label: i + '/' + t.z, bend: idx(t.n) === 2 ? 0 : 0.7, side: 1, color: t.z ? C.bad : C.wire, labelColor: t.z ? C.bad : C.ink, width: t.z ? 2.2 : 1.8 }));
      // only the dashed state and its arrows are drawn here; the three normal states are those of mealyRow
      const extra = X.diagram({ r: 25, states: st.map((p, k) => (k < 3 ? Object.assign({ label: '' }, p) : p)), edges });
      s = extra + s;
      fs.forEach((f, i) => (s += G.fx(14, 282 + i * 26, X.fx(f), { size: 16 })));
      s += G.text(350, 334, lits(fs) + ' literals', { size: 13, weight: 700, anchor: 'end', color: C.muted });
      return s;
    };
    return X.panels(
      [
        { title: 'Code 11 as a don’t-care', svg: panel(dcF), w: 362, h: 344 },
        { title: 'Safe design: 11 always returns to S0', color: C.good, svg: panel(safeF), w: 362, h: 344 },
      ],
      'The Mealy 010 detector with its unused code 11 drawn as a dashed state: with don’t-cares the equations send 11 to S1 with a false output 1 when x = 0 and to S2 when x = 1; in the safe design 11 always goes to S0 with output 0, at the cost of more literals',
      { gap: 16, pad: 4, stack: narrow, valign: 'top' }
    );
  }

  /** The serial adder: its state diagram (from the machine) and its circuit. */
  function serialAdderSvg(narrow) {
    const dia = X.diagram({
      r: 30,
      states: [{ x: 84, y: 124, label: 'C0', sub: 'c=0', initial: Math.PI }, { x: 264, y: 124, label: 'C1', sub: 'c=1' }],
      edges: X.edgesOf(serialAdder, { '0>1': { bend: -0.18 }, '1>0': { bend: -0.18 } }),
    });
    const fa = FB.block(64, 36, 100, 108, { title: ['full', 'adder'], left: [{ n: 'a', lab: 'a' }, { n: 'b', lab: 'b' }, { n: 'c' }], right: [{ n: 's', at: 0.3 }, { n: 'c⁺', at: 0.7 }] });
    const ff = FB.ff(226, fa.R[1][1] - 0.26 * 92, { qn: false });
    let c = fa.svg + ff.svg;
    c += G.wire([fa.R[1], ff.in[0]]);
    c += G.wire([ff.q, [334, ff.q[1]], [334, 222], [28, 222], [28, fa.L[2][1]], fa.L[2]], { color: C.dig });
    c += G.wire([fa.R[0], [336, fa.R[0][1]]]) + G.head(344, fa.R[0][1], 0, { color: C.wire, head: 9 }) + X.sig(350, fa.R[0][1] + 5, 's');
    c += G.text(264, 204, 'holds the carry c', { size: 12.5, weight: 600, anchor: 'middle', color: C.dig });
    return X.panels(
      [{ title: 'State diagram: labels ab / s', svg: dia, w: 350, h: 236 }, { title: 'Circuit: one full adder, one flip-flop', svg: c, w: 366, h: 236 }],
      'The serial adder as a two-state Mealy machine whose state is the carry, and as a circuit: a full adder whose carry output goes through a D flip-flop back to its carry input',
      { gap: 24, pad: 4, stack: narrow, valign: 'top' }
    );
  }

  const B = F.bitAnswers;

  EL.lesson({
    id: 'fsm-design',
    subcategory: 'state-machines',
    title: 'Designing a state machine step by step',
    summary: 'The complete design procedure for synchronous state machines — from a specification in words to a state diagram, a state table, codes for the states, flip-flop input equations from Karnaugh maps and a verified circuit — worked through for an overlapping sequence detector in Moore and Mealy form and for a crosswalk signal controller, with D, JK and T flip-flops.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Follow the design procedure from a word specification to a verified circuit',
      'Draw Moore and Mealy state diagrams for an overlapping sequence detector',
      'Derive flip-flop input equations with D flip-flops, and with JK and T flip-flops using excitation tables',
      'Use unused state codes as don’t-cares and compare the cost of different choices',
      'Design a small controller with several inputs and outputs',
    ],
    references: [
      { book: 'brown', where: 'Chapter 6, sections 6.1 Basic Design Steps, 6.3 Mealy State Model, 6.5 Serial Adder Example and 6.7 Design of a Counter Using the Sequential Circuit Approach' },
      { book: 'mano', where: 'Chapter 4, sections 4-5 Sequential Circuit Design and 4-6 State-Machine Diagrams and Applications' },
      { book: 'hwang', where: 'Chapter 7, sections 7.4 Synthesis of Sequential Circuits and 7.5 Unused State Encodings and the Encoding of States' },
      { book: 'kleitz', where: 'Chapter 12, Counter Circuits and VHDL State Machines (12-11 Implementing State Machines in VHDL)' },
      { book: 'maini', where: 'Chapter 11, Counters and Registers (11.11 Designing Counters with Arbitrary Sequences)' },
    ],
    tags: ['state machine design', 'sequence detector', 'excitation table', 'state assignment', 'JK flip-flop', 'T flip-flop', 'controller'],
    blocks: [
      {
        type: 'text',
        md:
          'Analysis starts from a circuit and ends with a description in words. **Design** goes the other way: someone tells you what a circuit should do, and you have to build it. For combinational logic that means a truth table and a Karnaugh map. A state machine needs a few more steps, because first you must decide **what the circuit has to remember** — that is, which states it needs.\n\n' +
          'The procedure below is the same for a two-state toggle and for a traffic-light controller. We will run through it three times: for a small [[Sequence detector|sequence detector]] as a Moore machine, again as a Mealy machine, and for a controller with two inputs and four outputs.',
      },
      {
        type: 'steps',
        title: 'The design procedure',
        items: [
          { title: 'Understand the specification', md: 'List the inputs and outputs. Decide what the machine must remember, and whether outputs should belong to states (Moore) or to transitions (Mealy).' },
          { title: 'Draw the state diagram', md: 'Start with the reset state. Give every state a meaning in words (“has seen 01”). Check that every state has exactly one outgoing arrow for every input combination.' },
          { title: 'Write the state table', md: 'One row per state. If two states behave identically they can be merged — see [state minimization](#lesson-state-minimisation).' },
          { title: 'Assign codes to the states', md: 'With $N$ states you need at least $\\lceil \\log_2 N \\rceil$ flip-flops. Each state gets a code; unused codes become don’t-cares.' },
          { title: 'Choose the flip-flops and fill in their inputs', md: 'With D flip-flops the input is simply the next-state bit. With JK or T flip-flops use the [[Excitation table|excitation table]].' },
          { title: 'Simplify', md: 'One [[Karnaugh map|Karnaugh map]] for every flip-flop input and every output gives minimal [[Sum of products|sum-of-products]] equations.' },
          { title: 'Draw the circuit and verify it', md: 'Simulate input sequences and compare with the specification. Check what happens if the machine ever lands in an unused code.' },
        ],
      },
      {
        type: 'figure',
        svg: procedureSvg(),
        caption: 'The procedure as a chain of results, shown for the 010 detector of Example 1 (stage 5 covers steps 5 and 6 of the list). Each stage turns the result of the one before it into something closer to hardware.',
      },
      { type: 'text', md: '## Example 1: a 010 detector as a Moore machine' },
      {
        type: 'text',
        md:
          '**Specification.** A serial input x delivers one bit per clock cycle. Output z must be 1 for one clock cycle each time the last three bits were **0, 1, 0** — a short positive spike in a signal that is otherwise steady. Patterns may **overlap**: in 01010 the middle 0 ends the first pattern and starts the second, so z must be 1 twice.\n\n' +
          '**States.** A detector only needs to remember how much of the pattern it has already seen — more exactly, the longest end of the input so far that is also a beginning of 010:\n\n' +
          '* **S0** — nothing useful (reset state; also after 11)\n' +
          '* **S1** — the input ends in 0\n' +
          '* **S2** — the input ends in 01\n' +
          '* **S3** — the input ends in 010: the pattern is complete, so z = 1 in this state.\n\n' +
          'For each state and each input, ask: *what is the longest useful ending now?* From S2 (seen 01) an input 1 gives …011 — no beginning of 010 is left, so back to S0. From S3 (seen 010) an input 1 gives …0101, whose ending 01 is already two thirds of a new pattern: go to S2. That arrow is what makes the detector **overlapping**.',
      },
      {
        type: 'figure',
        svg: mooreDiagram(),
        caption: 'Moore state diagram of the overlapping 010 detector. Each state stands for how much of the pattern the input ends with. The output belongs to the states: only S3 has z = 1. Arrows are labeled with the input x.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The Moore detector is in **S3** (it has just seen 010) and the next input is **0**. Which state comes next?',
          choices: ['S1', 'S0', 'S3', 'S2'],
          answer: 0,
          explain: 'The input now ends in …0100. Its longest ending that starts the pattern is the single **0**, so the next state is **S1**.',
        },
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Overlapping or not?',
        md: 'A specification must say whether the bits of one match may be used again for the next. In a **non-overlapping** detector they may not: after a match the machine starts from scratch, so from S3 an input 1 leads to S0 instead of S2 (an input 0 still leads to S1, because that 0 is a new bit). The two versions differ in this single arrow. For the input 0101010 the overlapping detector gives three pulses, the non-overlapping one only two (it finds bits 1–3 and 5–7).',
      },
      {
        type: 'figure',
        svg: overlapTimingSvg(),
        caption: 'The input 0101010 of the note (followed by 1, 1) through both versions, computed from their state tables, with the state written in every clock cycle. The bit above x is the one sampled at the next clock edge. After each match the overlapping detector goes on from S2, the non-overlapping one from S0; z is 1 during the cycle spent in S3.',
      },
      {
        type: 'text',
        md: '**State table and codes.** Four states need two flip-flops $Q_1Q_0$. The simplest assignment is the binary count: S0 = 00, S1 = 01, S2 = 10, S3 = 11. With D flip-flops, $D_1$ and $D_0$ must simply equal the bits of the next state, so the state table directly becomes the truth table of the next-state logic.',
      },
      {
        type: 'table',
        caption: 'State table of the Moore 010 detector with binary codes. The next-state code Q₁⁺Q₀⁺ is also what D₁D₀ must be.',
        head: ['Present state', 'Q₁Q₀', 'next, x = 0', 'next, x = 1', 'z'],
        rows: [
          ['S0', '00', 'S1 = 01', 'S0 = 00', '0'],
          ['S1', '01', 'S1 = 01', 'S2 = 10', '0'],
          ['S2', '10', 'S3 = 11', 'S0 = 00', '0'],
          ['S3', '11', 'S1 = 01', 'S2 = 10', '**1**'],
        ],
      },
      {
        type: 'figure',
        svg: mapsSvg(),
        caption: 'Karnaugh maps for the two flip-flop inputs (variables Q₁, Q₀, x) and the Moore output (variables Q₁, Q₀ only). Each loop is one product term of the equation above its map; the loop of D₀ wraps around the edges.',
      },
      {
        type: 'formula',
        tex: R`D_1 = Q_0x + Q_1\overline{Q_0}\,\overline{x} \qquad D_0 = \overline{x} \qquad z = Q_1Q_0`,
        caption: 'Equations of the Moore 010 detector with binary codes and D flip-flops',
        where: [['D_1, D_0', 'flip-flop inputs = next-state bits'], ['Q_1, Q_0', 'present-state bits'], ['x', 'serial input'], ['z', 'output, 1 in S3 only']],
      },
      {
        type: 'text',
        md: 'Look at $D_0 = \\overline{x}$: the low bit of the next state is 1 for S1 and S3, and those are exactly the states the machine enters after a 0. Some simplifications like that fall out of a lucky code choice; others need a different code — the subject of state assignment.\n\nThe synthesis bench below does all of these steps for you. Step through the tabs, then switch the flip-flop type and see how the equations change.',
      },
      {
        type: 'sim',
        id: 'fsm-synthesis',
        params: { preset: 'spike-moore', ff: 'D', assign: 'binary', step: '3' },
        caption: 'From state table to circuit. The tabs follow the design procedure; the circuit underneath is built from the equations and can be run with the input buttons and the clock. Try JK and T flip-flops and compare the cost at step 4.',
      },
      { type: 'text', md: '## Example 2: the same detector as a Mealy machine' },
      {
        type: 'text',
        md:
          'A Mealy machine can put the output on the **arrow** that completes the pattern instead of in a state of its own. The state “seen 010” is then unnecessary: from S2 (seen 01), input 0 gives z = 1 and leads to S1, because the final 0 can start the next pattern. Three states remain, and the 1 on z appears in the **same** cycle as the last 0 instead of one cycle later.',
      },
      {
        type: 'figure',
        svg: mealyDiagram(),
        caption: 'Mealy state diagram of the 010 detector: three states, labels x / z. Only the arrow from S2 with x = 0 carries z = 1.',
      },
      {
        type: 'figure',
        svg: mooreMealyTimingSvg(),
        caption: 'Both detectors on the input 0, 0, 1, 0, 1, 0, 1, 1, computed from their state tables (the bit above x is the one sampled at the next clock edge). The Mealy output is 1 during the cycle in which the last 0 of the pattern arrives (state S2 with x = 0); the Moore output is 1 during the cycle after it, spent in S3.',
      },
      {
        type: 'text',
        md:
          'With S0 = 00, S1 = 01, S2 = 10 the code 11 is never used. Its four rows (two inputs) in the transition table are **don’t-cares**: the machine never visits 11 in normal operation, so we may choose whatever simplifies the logic. The results are pleasantly small:',
      },
      {
        type: 'formula',
        tex: R`D_1 = Q_0x \qquad D_0 = \overline{x} \qquad z = Q_1\overline{x}`,
        caption: 'Mealy 010 detector, binary codes, D flip-flops (code 11 used as don’t-care)',
        where: [['Q_1\\overline{x}', 'in S2 with input 0: the pattern is complete in this very cycle']],
      },
      {
        type: 'sim',
        id: 'moore-mealy-detector',
        params: { pattern: '0110' },
        caption: 'The Moore and Mealy detectors side by side. Pick a pattern and count the states each version needs: for a pattern of n bits the Moore detector has n + 1 states and the Mealy detector n. Type your own bit string to test overlapping matches.',
      },
      { type: 'text', md: '## JK and T flip-flops: the excitation table' },
      {
        type: 'text',
        md:
          'A D flip-flop is easy to design with because its input **is** the next state. A JK or T flip-flop has to be **told** how to get there. The [[Characteristic table|characteristic table]] answers “what does the flip-flop do with these inputs?”. For design we need the opposite question: “which inputs make it go from Q to Q⁺?” The answer is the **excitation table**.',
      },
      {
        type: 'table',
        caption: 'Excitation tables: inputs needed for each change Q → Q⁺ (X = don’t care)',
        head: ['Q → Q⁺', 'D', 'J', 'K', 'T'],
        rows: [
          ['0 → 0', '0', '0', 'X', '0'],
          ['0 → 1', '1', '1', 'X', '1'],
          ['1 → 0', '0', 'X', '1', '1'],
          ['1 → 1', '1', 'X', '0', '0'],
        ],
      },
      {
        type: 'figure',
        svg: excitationSvg(false),
        svgNarrow: excitationSvg(true),
        caption: 'The excitation tables as pictures. Each flip-flop is itself a two-state machine, and every arrow carries the inputs that cause that change. On the JK arrows one of the two inputs is always X.',
      },
      {
        type: 'text',
        md: 'Read the JK row 0 → 1: J must be 1 to set the flip-flop, but K may be anything — with K = 0 the flip-flop **sets**, with K = 1 it **toggles**, and both give 1. Each JK input has an X in half of the rows, so the Karnaugh maps get many don’t-cares. That often makes the JK equations simpler, at the price of two functions per flip-flop instead of one.',
      },
      {
        type: 'example',
        title: 'The Mealy 010 detector with JK flip-flops',
        problem: 'Use the codes S0 = 00, S1 = 01, S2 = 10 (11 unused) and design the Mealy detector with JK flip-flops.',
        figure: {
          svg: mealyCodesSvg(),
          caption: 'The Mealy detector with its codes Q₁Q₀ written in the states. No state has the code 11.',
        },
        solved: {
          svg: dJkSvg(false),
          svgNarrow: dJkSvg(true),
          caption: 'The detector with D flip-flops (Example 2) and with JK flip-flops (this example). The gates are the same; the JK version adds only two connections: K₁ tied to 1 and x to K₀. A name at a gate input stands for a wire from the signal of that name.',
        },
        steps: [
          'Flip-flop 1 ($Q_1$) is 1 only in S2. From S2 the machine always leaves to S1 or S0, so $Q_1$ goes 1 → 0 in every row: $K_1 = 1$ (or X), never 0.',
          R`From the states with $Q_1 = 0$ (S0, S1), $Q_1$ must become 1 only for S1 → S2, which happens with $x = 1$: $J_1 = Q_0x$.`,
          R`Flip-flop 0: from S0 and S2 ($Q_0 = 0$) it must become 1 when $x = 0$ (next state S1): $J_0 = \overline{x}$.`,
          R`From S1 ($Q_0 = 1$) it must stay 1 with $x = 0$ and clear with $x = 1$: $K_0 = x$.`,
          R`The output does not depend on the flip-flop type: $z = Q_1\overline{x}$.`,
        ],
        answer: R`$J_1 = Q_0x,\; K_1 = 1,\; J_0 = \overline{x},\; K_0 = x,\; z = Q_1\overline{x}$ — the same two AND gates as with D flip-flops, and no OR gate.`,
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'For a JK flip-flop that must go from 0 to 1, J must be 1 and K does not matter.',
          answer: true,
          explain: 'With J = 1, K = 0 the flip-flop sets; with J = K = 1 it toggles from 0 to 1. Both work, so K is a don’t-care.',
        },
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Which flip-flop is cheapest?',
        md: 'For the Moore 010 detector the synthesis bench counts 8 literals with D flip-flops, 10 with JK and 15 with T. For the Mealy version: 5, 6 and 9. T flip-flops suit machines that mostly count; D flip-flops are the default for everything else, and they are the only kind inside an FPGA, where the synthesis tool does all of this work.',
      },
      { type: 'text', md: '## Example 3: a crosswalk controller' },
      {
        type: 'text',
        md:
          '**Specification.** At a mid-block crosswalk, the traffic signal for the cars normally shows green (output **G**). A pedestrian presses a button (input **B**). At the next clock edge the signal changes to yellow (**Y**) for one clock period, then to red (**R**), and the WALK signal (**W**) comes on. A separate timer runs while W is on and sets its output **T** = 1 when the walking time is over. Then W goes off while R stays on for one more period so the crosswalk can clear, and the cars get green again. (The clock is slow here — a period of a few seconds — so that one period is a sensible yellow time.)\n\n' +
          '**States.** Four situations, each with its own outputs — a natural Moore machine: **Go** (G), **Slow** (Y), **Walk** (R and W) and **Clear** (R). Slow and Clear last exactly one clock period whatever the inputs are; Go waits for B, Walk waits for T.',
      },
      {
        type: 'figure',
        svg: crossingDiagram(),
        caption: 'Crosswalk controller. Outputs are written in the states; B̄ means B = 0, and “–” marks a transition taken whatever the inputs are.',
      },
      {
        type: 'example',
        title: 'Designing the crosswalk controller',
        problem: 'Choose codes for the four states, derive the D flip-flop equations and the output equations.',
        steps: [
          'The machine runs around a ring Go → Slow → Walk → Clear → Go. Give the ring a **Gray code**, so only one bit changes on each step: Go = 00, Slow = 01, Walk = 11, Clear = 10.',
          R`$D_1$ (the next $Q_1$) is 1 when the next state is Walk or Clear. That happens from Slow, and from Walk whatever T is. Both have $Q_0 = 1$, and no other state has: $D_1 = Q_0$.`,
          R`$D_0$ is 1 when the next state is Slow or Walk: from Go with $B = 1$ ($\overline{Q_1}\,\overline{Q_0}B$), from Slow ($\overline{Q_1}Q_0$) and from Walk with $T = 0$ ($Q_1Q_0\overline{T}$). A Karnaugh map in four variables merges them into $D_0 = \overline{Q_1}B + \overline{Q_1}Q_0 + Q_0\overline{T}$.`,
          R`Outputs, one per state or pair of states: $G = \overline{Q_1}\,\overline{Q_0}$, $Y = \overline{Q_1}Q_0$, $R = Q_1$ (Walk and Clear), $W = Q_1Q_0$.`,
          'Check one path: in Walk (11) with T = 1, $D_1 = Q_0 = 1$ and $D_0 = 0 + 0 + 1 \\cdot 0 = 0$, so the next state is 10 = Clear ✓.',
        ],
        answer: R`$D_1 = Q_0,\; D_0 = \overline{Q_1}B + \overline{Q_1}Q_0 + Q_0\overline{T}$; outputs $G = \overline{Q_1}\,\overline{Q_0},\; Y = \overline{Q_1}Q_0,\; R = Q_1,\; W = Q_1Q_0$.`,
        solved: {
          svg: crossingSolvedSvg(),
          caption: 'The ring with its Gray codes, and the Karnaugh map of D₀ (rows Q₁Q₀, columns BT) with the three groups of the equation.',
        },
      },
      {
        type: 'text',
        md: 'With the plain binary code (Go = 00, Slow = 01, Walk = 10, Clear = 11) the same controller needs $D_1 = \\overline{Q_1}Q_0 + Q_1\\overline{Q_0}$ and $D_0 = \\overline{Q_1}\\,\\overline{Q_0}B + Q_1\\overline{Q_0}T$: 17 literals instead of 14. The choice of codes changes the cost; [state assignment](#lesson-state-minimisation) looks at this systematically.',
      },
      {
        type: 'figure',
        svg: codesCompareSvg(false),
        svgNarrow: codesCompareSvg(true),
        caption: 'The same ring with both codes (the blue digits are Q₁Q₀). With the Gray code one bit changes at every step; with the binary code two of the four steps change both bits, and the next-state logic needs more literals. The totals include the output equations.',
      },
      { type: 'text', md: 'Try both codes — and JK flip-flops — on the bench:' },
      {
        type: 'sim',
        id: 'fsm-synthesis',
        params: { preset: 'crossing', ff: 'D', assign: 'gray', step: '4' },
        caption: 'The crosswalk controller on the synthesis bench. Compare binary and Gray codes and D, JK and T flip-flops in the cost table, then run the circuit: press B, clock, and set T to finish the walk phase.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The crosswalk controller (Gray codes) is in **Go**, $Q_1Q_0 = 00$, with B = 1 and T = 0. What do the equations give for $D_1D_0$?',
          choices: ['01 — the next state is Slow', '00 — it stays in Go', '11 — the next state is Walk', '10 — the next state is Clear'],
          answer: 0,
          explain: '$D_1 = Q_0 = 0$. In $D_0 = \\overline{Q_1}B + \\overline{Q_1}Q_0 + Q_0\\overline{T}$ the first term is $1 \\cdot 1 = 1$, so $D_0 = 1$. The next code is **01**, Slow — the cars get yellow at the next clock edge, as the state diagram says.',
        },
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Unused codes and reset',
        md: 'Don’t-cares assume the machine never reaches an unused code. Noise or a power-up can still put it there. Check where the equations send each unused code: if it leads back into the normal states within a few clock cycles, the machine is **self-starting**; if it can circle among unused codes forever, it is locked out. Real designs add a reset input that forces the reset state, and safety-critical controllers send every unused code explicitly to a safe state.\n\nTry it on the Mealy detector of Example 2, where code 11 is unused. Its equations $D_1 = Q_0x$ and $D_0 = \\overline{x}$ send 11 to 01 (S1) when x = 0 and to 10 (S2) when x = 1, so the machine is back among its normal states after one clock edge: it is self-starting. But while it sits in 11 with x = 0, the output $z = Q_1\\overline{x}$ is 1 — one false detection. Whether that matters depends on what z drives.',
      },
      {
        type: 'figure',
        svg: unusedSvg(false),
        svgNarrow: unusedSvg(true),
        caption: 'The unused code 11 of the Mealy detector as a dashed state, with the arrows the equations give it. Left: with don’t-cares the machine falls back into its normal states, but on the way z can be 1 falsely (red). Right: a design that sends 11 to the reset state with z = 0, paid for with more logic.',
      },
      {
        type: 'reveal',
        title: 'A Mealy machine you already know: the serial adder',
        md:
          'To add two long binary numbers with very little hardware, feed them in **one bit pair per clock cycle**, least significant bit first, and produce one sum bit per cycle. The only thing to remember from one column to the next is the [[Carry|carry]] — so a [[Serial adder|serial adder]] is a state machine with just two states, *carry 0* and *carry 1*.\n\n' +
          'The sum bit $s = a \\oplus b \\oplus c$ depends on the inputs a, b **and** on the state c, so it is a Mealy output. The next state is the carry out of the column: 1 when at least two of a, b, c are 1. One full adder plus one D flip-flop is the whole circuit, whatever the word length. Each arrow below reads ab / s.',
      },
      {
        type: 'figure',
        svg: serialAdderSvg(false),
        svgNarrow: serialAdderSvg(true),
        caption: 'The serial adder as a two-state Mealy machine and as a circuit. The state is the carry: the flip-flop passes the carry out of one column (c⁺) to the next column as c.',
      },
      {
        type: 'keypoints',
        items: [
          'Design procedure: specification → state diagram → state table → codes → flip-flop input table → Karnaugh maps → circuit → verification.',
          'Give every state a meaning in words. For a sequence detector the state is the longest ending of the input that is also a beginning of the pattern — that also makes it overlapping.',
          'A Moore detector for an n-bit pattern needs n + 1 states; the Mealy version needs n and answers one cycle earlier.',
          R`With D flip-flops, $D_i$ = next-state bit $Q_i^{+}$. With JK or T, use the **excitation table**; JK inputs get many don’t-cares.`,
          'Unused state codes are don’t-cares, but check where they lead (self-starting) and provide a reset. The choice of codes changes the cost of the logic.',
        ],
      },
    ],
    quiz: [
      {
        type: 'order',
        q: 'Put the steps of designing a synchronous state machine in order.',
        items: [
          'Draw the state diagram from the specification',
          'Write the state table',
          'Assign a binary code to each state',
          'Derive the flip-flop input equations with Karnaugh maps',
          'Draw the circuit and simulate it',
        ],
        explain: 'Behavior first (diagram and table), then codes, then logic, then verification.',
      },
      {
        type: 'numeric',
        q: 'How many states does a **Moore** machine need to detect the overlapping pattern 1101 (output 1 for one cycle after the pattern)?',
        answer: 5,
        tolerance: 0,
        calc: { expr: '4+1', label: 'One state per bit of the pattern, plus the reset state' },
        explain: 'One state for each amount of the pattern seen: nothing, 1, 11, 110, 1101 → **5** states. The Mealy version needs 4, because “1101 complete” becomes an output on an arrow.',
      },
      {
        type: 'numeric',
        q: 'The overlapping Moore 010 detector receives x = 0, 1, 0, 1, 0, 1, 0 from its reset state. How many times does z become 1?',
        answer: 3,
        tolerance: 0,
        explain: '0101010 contains 010 starting at bit positions 1, 3 and 5; with overlapping allowed each counts, so z is 1 **three** times.',
      },
      {
        type: 'tf',
        q: 'With D flip-flops, the flip-flop input equations are the same as the next-state equations.',
        answer: true,
        explain: 'For a D flip-flop $Q^{+} = D$, so $D_i$ is simply the next-state bit $Q_i^{+}$.',
      },
      {
        type: 'match',
        q: 'Match each change of a JK flip-flop with the inputs it needs (X = don’t care).',
        pairs: [
          ['0 → 0', 'J = 0, K = X'],
          ['0 → 1', 'J = 1, K = X'],
          ['1 → 0', 'J = X, K = 1'],
          ['1 → 1', 'J = X, K = 0'],
        ],
        explain: 'From 0 only J matters (set or not); from 1 only K matters (reset or not).',
      },
      {
        type: 'mcq',
        q: 'Why may the next-state entries for unused state codes be treated as don’t-cares?',
        choices: [
          'Because the machine never reaches those codes in normal operation',
          'Because flip-flops cannot store unused codes',
          'Because the outputs are always 0 in unused states',
          'Because the clock is stopped in unused states',
        ],
        answer: 0,
        explain: 'If the machine is reset properly it only visits the assigned codes, so the logic may do anything for the others. It is still wise to check where an unused code leads.',
      },
      {
        type: 'text',
        q: R`The Mealy 010 detector has $D_1 = Q_0x$, $D_0 = \overline{x}$ and $z = Q_1\overline{x}$, and starts in $Q_1Q_0 = 00$. The input during five clock cycles is x = 0, 1, 0, 1, 0. Write z during the five cycles as a bit string.`,
        answer: B('00101'),
        explain: 'States 00 → 01 → 10 → 01 → 10 → 01. z = Q₁x̄ is 1 in cycles 3 and 5 (state 10 with x = 0): **00101**.',
      },
      {
        type: 'multi',
        q: 'Which checks belong to verifying a state machine design? Select all that apply.',
        choices: [
          'Every state has exactly one next state for every input combination',
          'The circuit’s next states and outputs agree with the state table',
          'Unused codes lead back into the normal states, or a reset covers them',
          'The number of states is a power of two',
        ],
        answer: [0, 1, 2],
        explain: 'Any number of states is fine; unused codes are simply don’t-cares that need checking.',
      },
      {
        type: 'mcq',
        q: 'In the crosswalk controller with Gray codes, why does $D_1 = Q_0$ come out so simple?',
        choices: [
          'The two states whose next state has Q₁ = 1 (Slow and Walk) are exactly the states with Q₀ = 1',
          'Because D flip-flops are used',
          'Because Q₁ never changes',
          'Because the outputs are Moore outputs',
        ],
        answer: 0,
        explain: 'Slow (01) always goes to Walk (11) and Walk (11) goes to Walk or Clear (10): Q₁⁺ = 1 exactly when Q₀ = 1. A good code makes such patterns appear.',
      },
      { type: 'gen', exercise: 'fsm-d-equation' },
    ],
  });
})();
