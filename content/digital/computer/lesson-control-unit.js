/* Digital → Computer design — lesson: Control units */
(function () {
  'use strict';
  const R = String.raw;
  const X = EL.rtlKit;
  const SQ = X.sq;
  const G = X.fig;
  const S = G.S;
  const C = G.C;
  const LAYER = [C.acc, C.ana, C.good, 'var(--c-field)'];

  /* ------------------------------------------------------------------ figures */
  /** The cam drum of a washing machine, unrolled: one track per switch, one column per step. */
  function camSvg() {
    const steps = ['fill', 'heat', 'wash', 'drain', 'spin'];
    const sig = ['water valve', 'heater', 'drum motor', 'pump'];
    const on = [[0], [1], [2], [3], [2, 3]];
    const x0 = 176, cw = 86, y0 = 64, rh = 34, now = 2;
    let s = G.area(x0 + now * cw, y0 - 30, cw, rh * 4 + 36, C.acc, 0.1, 8);
    s += '<rect x="' + (x0 + now * cw) + '" y="' + (y0 - 30) + '" width="' + cw + '" height="' + (rh * 4 + 36) + '" rx="8" style="fill:none;stroke:var(--c-accent);stroke-width:1.8"/>';
    s += S.text(x0 + now * cw + cw / 2, 20, 'the drum is here: its position is the state', { size: 12.5, weight: 700, anchor: 'middle', color: C.acc });
    steps.forEach((t, k) => (s += S.text(x0 + k * cw + cw / 2, y0 - 10, t, { size: 13.5, weight: 700, anchor: 'middle', color: k === now ? C.acc : C.ink })));
    sig.forEach((t, r) => {
      const y = y0 + r * rh;
      s += S.text(x0 - 14, y + rh / 2 + 4.5, t, { size: 13, weight: 700, anchor: 'end' });
      s += S.line(x0, y + rh - 7, x0 + 5 * cw, y + rh - 7, { color: C.muted, width: 1.6, cap: 'butt' });
      steps.forEach((st, k) => {
        const hit = on[k].includes(r);
        if (hit) s += '<rect x="' + (x0 + k * cw + 5) + '" y="' + (y + 6) + '" width="' + (cw - 10) + '" height="' + (rh - 13) + '" rx="6" style="fill:var(--c-analog);fill-opacity:0.2;stroke:var(--c-analog);stroke-width:1.6"/>';
        s += S.text(x0 + k * cw + cw / 2, y + rh / 2 + (hit ? 3.5 : 2), hit ? '1' : '0', { size: 13.5, weight: 700, mono: true, anchor: 'middle', color: hit ? C.ana : C.muted });
      });
    });
    s += G.note(x0 + (5 * cw) / 2 - 60, y0 + 4 * rh + 30, 'one track with its cams = one control signal;  one column = one step = one stored control word');
    return G.fig(680, 244, 'The cam drum of a washing-machine timer drawn flat: four tracks, for the water valve, the heater, the drum motor and the pump, and five steps, fill, heat, wash, drain and spin. A raised cam, marked 1, closes its switch during that step. The drum is at the step wash, where only the drum motor is on', s);
  }

  /** Controller and datapath with control signals one way and status signals the other. */
  function splitSvg() {
    const box = (x, t, lines, col) => {
      let b = G.box(x, 50, 210, 150, { rx: 10, color: col }) + S.text(x + 105, 80, t, { size: 15.5, weight: 700, anchor: 'middle', color: col });
      lines.forEach((l, i) => (b += S.text(x + 105, 110 + i * 22, l, { size: 13, weight: 600, anchor: 'middle', color: C.muted })));
      return b;
    };
    let s = box(74, 'Controller', ['state register', 'next-state logic', 'output logic'], C.acc) + box(424, 'Datapath', ['registers', 'ALU, shifter', 'multiplexers, buses'], C.ink);
    s += G.arrow([[284, 98], [424, 98]], { color: C.acc, width: 2.6, head: 10 }) + S.text(354, 88, 'control signals', { size: 13.5, weight: 700, anchor: 'middle', color: C.acc });
    s += S.text(354, 117, 'load, select, FN', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    s += G.arrow([[424, 160], [284, 160]], { color: C.ana, width: 2.6, head: 10 }) + S.text(354, 150, 'status signals', { size: 13.5, weight: 700, anchor: 'middle', color: C.ana });
    s += S.text(354, 179, 'flags, comparisons', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    s += G.arrow([[14, 98], [74, 98]], { width: 2.2 }) + S.text(16, 88, 'Start', { size: 13.5, weight: 700 });
    s += G.arrow([[74, 160], [14, 160]], { width: 2.2 }) + S.text(16, 150, 'Ready', { size: 13.5, weight: 700 });
    s += G.arrow([[529, 12], [529, 50]], { width: 2.4 }) + S.text(540, 28, 'data in', { size: 13.5, weight: 700 });
    s += G.arrow([[529, 200], [529, 240]], { width: 2.4 }) + S.text(540, 228, 'data out', { size: 13.5, weight: 700 });
    s += G.wire([[124, 256], [474, 256], [474, 200]], { color: C.muted }) + G.wire([[179, 256], [179, 200]], { color: C.muted }) + S.dot(179, 256, { color: C.muted });
    s += S.text(116, 261, 'CLK', { size: 13, weight: 700, anchor: 'end', color: C.muted });
    return G.fig(700, 270, 'A digital system split into a controller and a datapath: control signals go from the controller to the datapath and status signals come back; the commands Start and Ready belong to the controller, the data goes in and out of the datapath, and both run on the same clock', s);
  }

  /** Odd numbers as L-shaped layers of a square, and odd numbers taken from N = 20. */
  function oddSquaresSvg() {
    let s = '';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) s += '<circle cx="' + (44 + c * 30) + '" cy="' + (48 + r * 30) + '" r="9.5" style="fill:' + LAYER[Math.max(r, c)] + ';fill-opacity:0.85"/>';
    [['1', '= 1 = 1²'], ['1 + 3', '= 4 = 2²'], ['1 + 3 + 5', '= 9 = 3²'], ['1 + 3 + 5 + 7', '= 16 = 4²']].forEach(([a, b], i) => {
      s += '<circle cx="186" cy="' + (48 + i * 30) + '" r="6" style="fill:' + LAYER[i] + '"/>';
      s += S.text(200, 52.5 + i * 30, a, { size: 13, weight: 700, mono: true, raw: true }) + S.text(312, 52.5 + i * 30, b, { size: 13, weight: 600, mono: true, color: C.muted, raw: true });
    });
    s += G.note(200, 182, 'each odd number adds one L-shaped layer');
    s += G.divider(410, 12, 410, 190);
    // right: the algorithm on N = 20
    const x0 = 436, u = 14, y = 56;
    s += G.title(576, 24, 'Taking odd numbers from N = 20');
    let x = x0;
    [1, 3, 5, 7].forEach((d, i) => {
      s += '<rect x="' + x + '" y="' + y + '" width="' + d * u + '" height="30" rx="4" style="fill:' + LAYER[i] + ';fill-opacity:0.22;stroke:' + LAYER[i] + ';stroke-width:1.6"/>';
      s += S.text(x + (d * u) / 2, y + 20, String(d), { size: 13.5, weight: 700, mono: true, anchor: 'middle', color: LAYER[i] });
      x += d * u;
    });
    s += '<rect x="' + x + '" y="' + y + '" width="' + 4 * u + '" height="30" rx="4" style="fill:none;stroke:var(--c-muted);stroke-width:1.6;stroke-dasharray:5 4"/>' + S.text(x + 2 * u, y + 20, '4 left', { size: 12.5, weight: 700, anchor: 'middle', color: C.muted });
    s += S.bracket(x0, x0 + 20 * u, y + 36, { color: C.muted }) + S.text(x0 + 10 * u, y + 60, 'N = 20', { size: 12.5, weight: 700, anchor: 'middle', color: C.muted });
    s += S.text(576, 142, 'the next odd number, 9, does not fit in 4: stop', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    s += S.text(576, 166, '4 subtractions, so R = 4', { size: 13.5, weight: 700, anchor: 'middle', color: C.acc });
    s += G.note(576, 186, '(4² = 16 ≤ 20 < 25 = 5²)');
    return G.fig(740, 200, 'Left: dots in L-shaped layers of 1, 3, 5 and 7 build squares of 1, 4, 9 and 16 dots. Right: a bar of length 20 from which pieces of 1, 3, 5 and 7 are taken; 4 is left, less than the next odd number 9, so four odd numbers fit and the integer square root of 20 is 4', s);
  }

  /** Datapath of the square-root processor. */
  function sqrtDatapathSvg() {
    let s = '';
    [['N', 140, 'N_{in}', 'N − D'], ['D', 350, '1', 'D + 2'], ['R', 560, '0', 'R + 1']].forEach(([k, x, init, unit], i) => {
      const m = G.muxV(x - 52, 46, 104, 30, { n: 2 });
      s += S.text(m.ins[1][0], 20, init, { size: 14, weight: 700, anchor: 'middle', mono: i > 0 }) + G.arrow([[m.ins[1][0], 26], m.ins[1]], { head: 7 });
      s += G.arrow([[m.right[0] + 26, m.right[1]], m.right], { color: C.acc, head: 6, width: 1.8 }) + G.ctl(m.right[0] + 30, m.right[1] + 5, 'INIT', { size: 13.5 });
      const r = G.reg(x - 60, 98, 120, 46, k, { clk: 0.2, size: 15.5 });
      s += G.arrow([m.out, r.t], { width: 2.2 });
      s += G.arrow([[x + 86, 121], [x + 60, 121]], { color: C.acc, head: 6, width: 1.8 }) + G.ctl(x + 90, 126, 'LD', { size: 13.5 });
      // new value: down from the function unit, round the left side, into input 0
      const fb = [[x, 226], [x, 248], [x - 84, 248], [x - 84, 30], [m.ins[0][0], 30], m.ins[0]];
      if (i === 1) s += G.wire([[x, 226], [x, 248], [x - 84, 248], [x - 84, 176]]) + S.path('M' + (x - 84) + ',176 A6,6 0 0 1 ' + (x - 84) + ',164', { color: C.wire, width: 2 }) + G.arrow([[x - 84, 164], [x - 84, 30], [m.ins[0][0], 30], m.ins[0]], { head: 7 });
      else s += G.arrow(fb, { head: 7 });
      s += G.box(x - 56, 194, 112, 32, { rx: 6 }) + S.text(x, 215, unit, { size: 14, weight: 700, mono: true, anchor: 'middle', raw: true });
      s += m.svg + r.svg;
    });
    // operands of the function units
    s += G.arrow([[140, 144], [140, 160], [118, 160], [118, 194]], { head: 7, width: 2.2 });
    s += G.arrow([[350, 144], [350, 194]], { head: 7, width: 2.2 }) + S.dot(350, 170) + G.arrow([[350, 170], [164, 170], [164, 194]], { head: 7, width: 2.2 });
    s += G.arrow([[560, 144], [560, 194]], { head: 7, width: 2.2 });
    // status
    s += G.arrow([[184, 226], [184, 286]], { color: C.ana, width: 2.4, head: 9 });
    s += S.text(196, 276, 'GE = carry out of N − D:  1 when N ≥ D', { size: 13.5, weight: 700, color: C.ana });
    s += G.note(350, 310, 'LD = INIT or STEP for all three registers;  INIT = 1 selects the start values');
    return G.fig(700, 322, 'Datapath of the square-root processor: registers N, D and R, each behind a multiplexer that chooses its start value (the input, 1 and 0) when INIT is 1 or its new value otherwise; a subtractor N minus D, an adder D plus 2 and an incrementer R plus 1 form the new values; the carry out of the subtractor is the status signal GE', s);
  }

  /** ASM chart of the square-root controller, four states (variant 4) or two (variant 2), centered on cx. */
  function asmChart(cx, variant) {
    let s = '';
    const code = (st) => (variant === 2 ? String(st) : X.bin(st, 2));
    const w = 204;
    const num = (x, y, t, anchor) => S.text(x, y, t, { size: 13, weight: 700, mono: true, anchor, color: C.ana });
    const wait = G.asmState(cx, 30, w, 44, 'WAIT', ['Ready'], { code: code(0) });
    const dS = G.asmDecision(cx, 114, 124, 44, 'Start');
    s += G.wire([wait.bot, dS.top]) + G.arrow([dS.r, [cx + 142, 114], [cx + 142, 52], wait.r]);
    s += num(cx + 72, 106, '0') + num(cx + 9, 152, '1');
    const dG = G.asmDecision(cx, 334, 124, 44, 'GE');
    let last;
    if (variant === 4) {
      const init = G.asmState(cx, 170, w, 48, 'INIT', ['N ← Nin', 'D ← 1,  R ← 0'], { code: '01', mono: true });
      const test = G.asmState(cx, 260, w, 34, 'TEST', [], { code: '10' });
      const step = G.asmState(cx, 390, w, 48, 'STEP', ['N ← N − D,  D ← D + 2', 'R ← R + 1'], { code: '11', mono: true, tint: C.acc });
      s += G.arrow([dS.bot, init.top]) + G.arrow([init.bot, test.top]) + G.wire([test.bot, dG.top]) + G.arrow([dG.bot, step.top]);
      s += wait.svg + init.svg + test.svg + step.svg;
      last = step.bot;
    } else {
      const c1 = G.asmCond(cx, 190, 214, 46, ['N ← Nin', 'D ← 1,  R ← 0'], { mono: true });
      const loop = G.asmState(cx, 260, w, 34, 'LOOP', [], { code: '1' });
      const c2 = G.asmCond(cx, 414, 214, 46, ['N ← N − D,  D ← D + 2', 'R ← R + 1'], { mono: true });
      s += G.arrow([dS.bot, c1.top]) + G.arrow([c1.bot, loop.top]) + G.wire([loop.bot, dG.top]) + G.arrow([dG.bot, c2.top]);
      s += wait.svg + c1.svg + loop.svg + c2.svg;
      last = c2.bot;
    }
    s += dS.svg + dG.svg;
    s += G.arrow([dG.l, [cx - 142, 334], [cx - 142, 52], wait.l]) + num(cx - 72, 326, '0', 'end') + num(cx + 9, 372, '1');
    s += G.wire([last, [cx, 458], [cx + 142, 458], [cx + 142, 240], [cx, 240]]) + S.dot(cx, 240) + S.head(cx + 142, 340, -Math.PI / 2, { color: C.wire, head: 9 });
    return s;
  }
  function asmSvg() {
    let s = asmChart(180, 4) + asmChart(550, 2);
    s += G.note(180, 486, 'four states, Moore outputs') + G.note(550, 486, 'two states, conditional outputs');
    s += G.divider(365, 12, 365, 492);
    return G.fig(730, 498, 'Two ASM charts for the square-root controller. Left, four states: WAIT shows Ready and tests Start; INIT loads the start values; TEST tests GE; STEP does the three transfers and returns to TEST. Right, two states: WAIT and LOOP, with the same transfers in conditional output boxes behind the decisions on Start and GE', s);
  }

  /** The hardwired four-state controller as gates and two D flip-flops. */
  function gatesSvg() {
    const rail = { q1: 70, nq1: 96, q0: 122, nq0: 148, st: 186, ge: 224 };
    let s = '';
    const tap = (key, y, to) => S.dot(rail[key], y, { r: 3.2 }) + G.wire([[rail[key], y], [to, y]], { width: 1.8 });
    // gates of the next-state logic
    const g1 = S.gate('and', 264, 58, { h: 32 });
    const g2 = S.gate('and', 264, 126, { h: 32 });
    const g3 = S.gate('or', 352, 69, { h: 44 });
    const g4 = S.gate('or', 352, 115, { h: 44 });
    const g5 = S.gate('and', 446, 124, { h: 36 });
    // output logic
    const o1 = S.gate('and', 264, 214, { h: 32 });
    const o2 = S.gate('and', 264, 264, { h: 32 });
    const o3 = S.gate('and', 264, 314, { h: 32 });
    const ff1 = G.ff(544, g3.out[1] - 0.26 * 84, { ins: ['D'], w: 70, h: 84, len: 16, clk: false, labels: { q: 'Q_1', qn: '~{Q_1}' } });
    const ff0 = G.ff(544, 154, { ins: ['D'], w: 70, h: 84, len: 16, clk: false, labels: { q: 'Q_0', qn: '~{Q_0}' } });
    // rails
    const ends = { q1: o3.ins[0][1], nq1: o2.ins[0][1], q0: o3.ins[1][1], nq0: o1.ins[1][1], st: g2.ins[1][1], ge: g1.ins[1][1] };
    [['q1', 'Q_1'], ['nq1', '~{Q_1}'], ['q0', 'Q_0'], ['nq0', '~{Q_0}']].forEach(([k, nm]) => (s += G.wire([[rail[k], 42], [rail[k], ends[k]]], { width: 1.8 }) + S.fx(rail[k], 32, nm, { size: 14, anchor: 'middle' })));
    s += G.wire([[rail.st, 42], [rail.st, ends.st]], { width: 1.8, color: C.ana }) + S.text(rail.st, 32, 'Start', { size: 13, weight: 700, anchor: 'middle', color: C.ana });
    s += G.wire([[rail.ge, 42], [rail.ge, ends.ge]], { width: 1.8, color: C.ana }) + S.text(rail.ge, 32, 'GE', { size: 13, weight: 700, anchor: 'middle', color: C.ana });
    // next state
    s += tap('q1', g1.ins[0][1], g1.ins[0][0]) + G.wire([[rail.ge, g1.ins[1][1]], g1.ins[1]], { width: 1.8, color: C.ana });
    s += tap('nq1', g2.ins[0][1], g2.ins[0][0]) + G.wire([[rail.st, g2.ins[1][1]], g2.ins[1]], { width: 1.8, color: C.ana });
    s += G.wire([g1.out, g3.ins[0]], { width: 1.8 }) + S.dot(322, g1.out[1], { r: 3.2 }) + G.wire([[322, g1.out[1]], [322, g4.ins[0][1]], g4.ins[0]], { width: 1.8 });
    s += tap('q0', g3.ins[1][1], g3.ins[1][0]);
    s += G.wire([g2.out, [330, g2.out[1]], [330, g4.ins[1][1]], g4.ins[1]], { width: 1.8 });
    s += G.wire([g4.out, g5.ins[0]], { width: 1.8 });
    s += S.dot(rail.nq0, 154, { r: 3.2 }) + G.wire([[rail.nq0, 154], [428, 154], [428, g5.ins[1][1]], g5.ins[1]], { width: 1.8 });
    s += G.wire([g3.out, ff1.in[0]], { width: 2 }) + S.fx(486, g3.out[1] - 8, 'D_1', { size: 14, anchor: 'middle', color: C.acc });
    s += G.wire([g5.out, [500, g5.out[1]], [500, ff0.in[0][1]]], { width: 2 }) + G.hop(500, ff0.in[0][0], ff0.in[0][1], 514, { width: 2 }) + S.fx(492, g5.out[1] - 8, 'D_0', { size: 14, anchor: 'middle', color: C.acc });
    // clock
    s += G.wire([ff1.clk, [514, ff1.clk[1]], [514, 262]], { color: C.muted, width: 1.8 }) + G.wire([[514, ff0.clk[1]], ff0.clk], { color: C.muted, width: 1.8 }) + S.dot(514, ff0.clk[1], { color: C.muted, r: 3.2 });
    s += S.text(514, 278, 'CLK', { size: 13, weight: 700, anchor: 'middle', color: C.muted });
    // outputs
    [[o1, 'nq1', 'nq0', 'Ready'], [o2, 'nq1', 'q0', 'INIT'], [o3, 'q1', 'q0', 'STEP']].forEach(([g, a, b, nm]) => {
      s += tap(a, g.ins[0][1], g.ins[0][0]) + tap(b, g.ins[1][1], g.ins[1][0]);
      s += G.arrow([g.out, [360, g.out[1]]], { color: C.acc, width: 2.2 }) + S.text(368, g.out[1] + 4.6, nm, { size: 13.5, weight: 700, color: C.acc });
    });
    s += [g1, g2, g3, g4, g5, o1, o2, o3].map((g) => g.svg).join('') + ff1.svg + ff0.svg;
    s += S.text(352, 20, 'next-state logic', { size: 12.5, weight: 700, anchor: 'middle', color: C.muted }) + S.text(579, 20, 'state register', { size: 12.5, weight: 700, anchor: 'middle', color: C.muted });
    s += S.text(264, 184, 'output logic', { size: 12.5, weight: 700, color: C.muted });
    s += S.text(430, 268, 'control signals:', { size: 12.5, weight: 600, color: C.muted }) + S.text(430, 286, 'Ready to the outside,', { size: 12.5, weight: 600, color: C.muted }) + S.text(430, 304, 'INIT and STEP to the datapath', { size: 12.5, weight: 600, color: C.muted });
    return G.fig(690, 340, 'The hardwired controller as a circuit. Six vertical lines carry Q1, not Q1, Q0, not Q0, Start and GE. An AND of Q1 and GE and an OR with Q0 form D1; an AND of not Q1 and Start, an OR with Q1 AND GE, and an AND with not Q0 form D0; two D flip-flops hold Q1 and Q0. Three more AND gates decode the state into Ready, INIT and STEP', s);
  }

  /** The square-root processor traced clock by clock (four-state controller). o: {nin} */
  function traceSvg(nin) {
    const d = 0.08;
    let st = 0, reg = null;
    const seq = [{ s: 0, reg: null }];
    for (let k = 1; k < 60; k++) {
      const ge = reg ? SQ.ge(reg) : 0;
      const c = SQ.ctrl4(st, 1, ge);
      const ns = SQ.next4(st, k === 1 ? 1 : 0, ge);
      if (c.INIT || c.STEP) reg = SQ.edge(reg || { N: 0, D: 0, R: 0 }, c, nin);
      st = ns;
      seq.push({ s: st, reg: reg && Object.assign({}, reg) });
      if (st === 0) break;
    }
    const n = seq.length - 1; // number of clock edges
    const T = n + 0.75;
    const t0 = (k) => (k === 0 ? 0 : k + d);
    const span = (val, opt) => {
      const out = [];
      for (let k = 0; k <= n; k++) {
        const v = val(seq[k]);
        const last = out[out.length - 1];
        if (last && last[2] === v) last[1] = k === n ? T : t0(k + 1);
        else out.push([t0(k), k === n ? T : t0(k + 1), v, opt ? opt(seq[k]) : undefined]);
      }
      return out;
    };
    const stCol = (q) => (q.s === 3 ? { color: C.acc, stroke: C.acc, size: 12 } : { size: 12, color: q.s === 2 ? C.muted : C.ink });
    const rv = (key) => (q) => (q.reg ? String(q.reg[key]) : '–');
    const geEv = [[2 + d, 1]];
    for (let k = 3; k <= n; k++) if (seq[k].reg && SQ.ge(seq[k].reg) !== SQ.ge(seq[k - 1].reg)) geEv.push([k + d, SQ.ge(seq[k].reg)]);
    const rows = [
      { label: 'CLK', ev: G.clock(n, { t0: 1 }), color: C.muted },
      { label: 'Start', ev: [[0, 0], [0.45, 1], [1.45, 0]], color: C.ink },
      { label: 'state', bus: span((q) => SQ.names4[q.s], stCol).map((b, k) => b), h: 34 },
      { label: 'N', bus: span(rv('N')) },
      { label: 'D', bus: span(rv('D')) },
      { label: 'R', bus: span(rv('R'), (q) => (q.reg ? { color: C.acc } : undefined)) },
      { label: 'GE', ev: geEv, color: C.ana },
      { label: 'Ready', ev: [[0, 1], [1 + d, 0], [n + d, 1]], color: C.acc },
    ];
    // the state row keeps one box per cycle (TEST and STEP alternate anyway)
    const sw = 46;
    const t = G.timing(74, 40, rows, { sw, T, rh: 32 });
    let s = '';
    for (let k = 1; k <= n; k++) s += t.guide(k, 0, rows.length - 1, { color: C.muted }) + S.text(t.X(k), 28, String(k), { size: 12.5, weight: 700, mono: true, anchor: 'middle', color: C.muted });
    s += S.text(t.X(0) + 4, 28, 'edge', { size: 12, weight: 600, color: C.muted });
    s += t.svg;
    return { s, t, n, last: seq[n] };
  }
  function traceSolvedSvg() {
    const r = traceSvg(30);
    const s = r.s + G.note(74 + (r.t.w / 2), r.t.bottom + 20, 'every STEP (blue) is followed by a TEST of the new N and D;  GE falls when N = 5 < D = 11');
    return G.fig(720, r.t.bottom + 32, 'Timing diagram of the square-root processor for an input of 30 over 13 clock edges. The state goes WAIT, INIT, then TEST and STEP five times, a last TEST, and back to WAIT. N falls 30, 29, 26, 21, 14, 5; D rises 1, 3, 5, 7, 9, 11; R counts 0 to 5. GE is 1 until N = 5 is less than D = 11; Ready is 0 from edge 1 to edge 13', s);
  }

  /** The same job with four states and with two states, cycle by cycle, for N = 10. */
  function fourTwoSvg() {
    const bw = 62, x0 = 86;
    const row = (y, title, cells, total) => {
      let t = S.text(x0, y - 12, title, { size: 13.5, weight: 700 });
      cells.forEach(([nm, sub, col], k) => {
        const x = x0 + k * bw;
        const c = col || C.muted;
        t += '<rect x="' + (x + 2) + '" y="' + y + '" width="' + (bw - 4) + '" height="30" rx="6" style="fill:' + c + ';fill-opacity:' + (col ? 0.16 : 0.06) + ';stroke:' + c + ';stroke-width:1.5"/>';
        t += S.text(x + bw / 2, y + 20, nm, { size: 12.5, weight: 700, mono: true, anchor: 'middle', color: col || C.ink, raw: true });
        if (sub) t += S.text(x + bw / 2, y + 48, sub, { size: 12, weight: 600, mono: true, anchor: 'middle', color: C.muted, raw: true });
        if (k > 0) t += S.line(x, y - 4, x, y + 34, { color: C.muted, width: 1, dash: '3 3', cap: 'butt' }) + S.text(x, y + 66, String(k), { size: 12, weight: 700, mono: true, anchor: 'middle', color: C.muted });
      });
      t += S.text(x0 - 10, y + 48, 'N,D,R', { size: 12, weight: 600, anchor: 'end', color: C.muted }) + S.text(x0 - 10, y + 66, 'edge', { size: 12, weight: 600, anchor: 'end', color: C.muted });
      t += S.text(x0 + cells.length * bw + 10, y + 20, total, { size: 13, weight: 700, color: C.acc });
      return t;
    };
    const W = ['WAIT', '', null], T = (v) => ['TEST', v, null], St = (v) => ['STEP', v, C.acc];
    let s = row(40, 'Four states: a STEP and a TEST for every odd number', [W, ['INIT', '', C.good], T('10,1,0'), St('10,1,0'), T('9,3,1'), St('9,3,1'), T('6,5,2'), St('6,5,2'), T('1,7,3'), ['WAIT', '1,7,3', null]], '');
    s += S.text(x0 + 9.5 * bw, 28, '9 cycles = 2R + 3', { size: 13, weight: 700, anchor: 'end', color: C.acc });
    s += row(164, 'Two states: the test and the step share a cycle', [['WAIT', '', C.good], ['LOOP', '10,1,0', C.acc], ['LOOP', '9,3,1', C.acc], ['LOOP', '6,5,2', C.acc], ['LOOP', '1,7,3', null], ['WAIT', '1,7,3', null]], '');
    s += S.text(x0 + 9.5 * bw, 152, '5 cycles = R + 2', { size: 13, weight: 700, anchor: 'end', color: C.acc });
    s += S.text(x0, 256, 'green: the start values are loaded at the edge that ends the cycle', { size: 12.5, weight: 600, color: C.good }) + S.text(x0 + 9.5 * bw, 256, 'blue: a STEP happens at that edge', { size: 12.5, weight: 600, anchor: 'end', color: C.acc });
    return G.fig(740, 270, 'Two rows of clock cycles for an input of 10, whose square root is 3. With four states the processor passes WAIT, INIT, then TEST and STEP three times and a last TEST: 9 clock edges. With two states it passes WAIT and four cycles of LOOP, three of which perform a step: 5 clock edges. Under each cycle the contents of N, D and R during that cycle', s);
  }

  /** Structure of a microprogrammed controller with two-address microinstructions. */
  function sequencerSvg() {
    const car = G.reg(40, 70, 92, 52, 'CAR', { clk: 0.22, size: 15 });
    let s = G.arrow([car.r, [196, car.r[1]]], { width: 2.4 }) + S.text(164, 87, 'address', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    s += G.box(196, 36, 420, 120, { rx: 8 }) + S.text(406, 92, 'control memory', { size: 15, weight: 700, anchor: 'middle' });
    s += S.text(406, 114, 'ROM: one microinstruction for every step', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    s += G.arrow([[406, 156], [406, 182]], { width: 2.4 });
    const fld = [['READY  INIT  STEP', 196, 180, C.acc], ['COND', 392, 78, C.ana], ['A1', 486, 64, C.ink], ['A0', 566, 64, C.ink]];
    fld.forEach(([t, x, w, col]) => (s += G.box(x, 182, w, 30, { rx: 4, color: col }) + S.text(x + w / 2, 202, t, { size: 13, weight: 700, anchor: 'middle', color: col })));
    s += S.text(644, 194, 'micro-', { size: 12.5, weight: 600, color: C.muted }) + S.text(644, 210, 'instruction', { size: 12.5, weight: 600, color: C.muted });
    s += G.arrow([[286, 212], [286, 296]], { color: C.acc, width: 2.4 }) + S.text(286, 314, 'control signals', { size: 13, weight: 700, anchor: 'middle', color: C.acc }) + S.text(286, 331, 'to the datapath', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    // condition multiplexer under COND, next-address multiplexer under A1 and A0
    const cm = G.mux(411, 238, { n: 4, w: 40, h: 96, pad: 8, labels: false });
    ['0', 'Start', 'GE', '1'].forEach((nm, i) => (s += G.wire([[395, cm.ins[i][1]], cm.ins[i]], { color: C.ana, width: 1.8 }) + S.text(389, cm.ins[i][1] + 4.5, nm, { size: 12.5, weight: 700, anchor: 'end', mono: nm.length === 1, color: C.ana })));
    s += G.arrow([[431, 212], cm.top(0.5)], { color: C.ana, head: 7, width: 1.8 });
    const nm = G.muxV(463.7, 269, 188.6, 34, { n: 2, labels: ['1', '0'] });
    s += G.arrow([[518, 212], nm.ins[0]], { width: 2.2 }) + G.arrow([[598, 212], nm.ins[1]], { width: 2.2 });
    s += cm.svg + nm.svg + G.arrow([cm.out, nm.left], { color: C.ana, head: 7, width: 1.8 });
    s += G.arrow([nm.out, [nm.out[0], 356], [16, 356], [16, car.l[1]], car.l], { width: 2.4 });
    s += S.text(150, 348, 'next address', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    return G.fig(720, 372, 'Microprogrammed controller: the control address register CAR addresses the control memory; the control field of the word read drives the datapath, its condition field COND selects one of the conditions 0, Start, GE and 1, and that condition makes the next-address multiplexer choose address field A1 or A0, which is loaded into CAR at the next clock edge', s + car.svg);
  }

  /** The TEST microinstruction in both formats, field by field. */
  function wordsSvg() {
    const two = SQ.formats.two.words[2], inc = SQ.formats.inc.words[2];
    const o = { w: 30, h: 30, gap: 28, size: 15.5 };
    const b = (v, n) => X.bin(v, n);
    let s = S.text(20, 54, 'Two-address', { size: 13.5, weight: 700 }) + S.text(20, 72, 'word at 10 (TEST)', { size: 12.5, weight: 600, color: C.muted });
    const w1 = G.word(214, 40, [{ name: 'READY', bits: b(two.READY, 1), color: C.acc }, { name: 'INIT', bits: b(two.INIT, 1), color: C.acc }, { name: 'STEP', bits: b(two.STEP, 1), color: C.acc },
      { name: 'COND', bits: b(two.COND, 2), color: C.ana }, { name: 'A1', bits: b(two.A1, 2) }, { name: 'A0', bits: b(two.A0, 2) }], o);
    s += w1.svg;
    const sub = (w, k, lines, col) => [].concat(lines).map((t, i) => S.text(w.f[k].mid, w.y + 50 + 17 * i, t, { size: 12.5, weight: 600, anchor: 'middle', color: col || C.muted })).join('');
    s += sub(w1, 1, 'no control outputs', C.acc) + sub(w1, 3, 'test GE', C.ana) + sub(w1, 4, ['GE = 1:', 'to 11 (STEP)']) + sub(w1, 5, ['GE = 0:', 'to 00 (WAIT)']);
    s += G.divider(20, 126, 700, 126);
    s += S.text(20, 180, 'Increment-or-branch', { size: 13.5, weight: 700 }) + S.text(20, 198, 'word at 10 (TEST)', { size: 12.5, weight: 600, color: C.muted });
    const w2 = G.word(214, 166, [{ name: 'READY', bits: b(inc.READY, 1), color: C.acc }, { name: 'INIT', bits: b(inc.INIT, 1), color: C.acc }, { name: 'STEP', bits: b(inc.STEP, 1), color: C.acc },
      { name: 'COND', bits: b(inc.COND, 2), color: C.ana }, { name: 'ADDR', bits: b(inc.ADDR, 2) }], o);
    s += w2.svg;
    s += sub(w2, 1, 'no control outputs', C.acc) + sub(w2, 3, 'test not GE', C.ana) + sub(w2, 4, ['GE = 0:', 'to 00 (WAIT)']);
    s += S.text(w2.f[4].x1 + 26, w2.y + 14, 'otherwise CAR + 1:', { size: 12.5, weight: 600, color: C.muted }) + S.text(w2.f[4].x1 + 26, w2.y + 31, '10 + 1 = 11 (STEP)', { size: 12.5, weight: 600, color: C.muted });
    return G.fig(720, 248, 'The microinstruction of the state TEST in both formats. Two-address, 9 bits: control bits 000, condition 10 (test GE), address 11 for GE = 1 and address 00 for GE = 0. Increment-or-branch, 7 bits: control bits 000, condition 10 (test not GE), branch address 00; when GE is 1 the address register simply counts on from 10 to 11', s);
  }

  /** Horizontal against vertical coding of the control field. */
  function horizVertSvg() {
    let s = G.title(185, 22, 'Horizontal: one bit per control signal');
    const hz = G.bits(41, 50, '01001001', { w: 36, h: 30 });
    s += hz.svg;
    hz.cx.forEach((x, i) => {
      const one = '01001001'[i] === '1';
      s += G.arrow([[x, 82], [x, 122]], { head: 7, width: one ? 2.4 : 1.5, color: one ? C.acc : C.muted });
      s += S.text(x, 140, 'LD_' + (7 - i), { size: 12.5, weight: 700, anchor: 'middle', color: one ? C.acc : C.muted });
    });
    s += G.note(185, 176, '8 bits; any combination in one cycle') + G.note(185, 196, '(here three registers load at once)');
    s += G.divider(370, 12, 370, 210);
    s += G.title(555, 22, 'Vertical: a coded field and a decoder');
    const vt = G.bits(510, 42, '101', { w: 30, h: 30 });
    s += vt.svg;
    vt.cx.forEach((x) => (s += G.arrow([[x, 74], [x, 92]], { head: 6, width: 1.8 })));
    s += G.box(411, 92, 288, 30, { rx: 6 }) + S.text(555, 112, '3-to-8 decoder', { size: 13, weight: 700, anchor: 'middle' });
    for (let i = 0; i < 8; i++) {
      const x = 429 + 36 * i, one = 7 - i === 5;
      s += G.arrow([[x, 122], [x, 146]], { head: 7, width: one ? 2.4 : 1.5, color: one ? C.acc : C.muted });
      s += S.text(x, 163, 'LD_' + (7 - i), { size: 12.5, weight: 700, anchor: 'middle', color: one ? C.acc : C.muted });
    }
    s += G.note(555, 186, '3 bits; only one of the eight at a time') + G.note(555, 204, '(101 selects LD_5)');
    return G.fig(740, 216, 'Left, a horizontal control field: eight bits 0100 1001, each wired straight to one of the load enables LD7 to LD0, so that LD6, LD3 and LD0 are active together. Right, a vertical control field: the three bits 101 go through a 3-to-8 decoder, which makes only LD5 active', s);
  }

  /** The two kinds of controller side by side. */
  function compareSvg() {
    const panel = (ox, title, boxes, back, note) => {
      let s = G.title(ox + 182, 22, title);
      const xs = [ox + 14, ox + 136, ox + 258];
      boxes.forEach(([t1, t2, col], k) => {
        s += G.box(xs[k], 66, 96, 56, { rx: 7, color: col || C.ink }) + S.text(xs[k] + 48, 90, t1, { size: 13, weight: 700, anchor: 'middle', color: col || C.ink }) + S.text(xs[k] + 48, 108, t2, { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
        if (k < 2) s += G.arrow([[xs[k] + 96, 94], [xs[k + 1], 94]], { width: 2.2 });
      });
      s += G.arrow([[xs[0] + 30, 36], [xs[0] + 30, 66]], { color: C.ana, width: 2.2 }) + S.text(xs[0] + 40, 50, 'Start, status', { size: 12.5, weight: 700, color: C.ana });
      s += G.arrow([[xs[2] + 70, 122], [xs[2] + 70, 168]], { color: C.acc, width: 2.4 }) + S.text(xs[2] + 96, 186, 'control signals', { size: 12.5, weight: 700, anchor: 'end', color: C.acc });
      const xf = back === 'state' ? xs[1] + 106 : xs[2] + 30;
      const yf = back === 'state' ? 94 : 122;
      s += (back === 'state' ? S.dot(xf, yf) : '') + G.arrow([[xf, yf], [xf, 150], [xs[0] + 60, 150], [xs[0] + 60, 122]], { width: 2 });
      s += S.text((xf + xs[0] + 60) / 2, 143, back === 'state' ? 'state' : 'condition and address fields', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
      s += G.note(ox + 182, 214, note);
      return s;
    };
    const s = panel(0, 'Hardwired', [['next-state', 'logic (gates)'], ['state', 'register', C.acc], ['output', 'logic (gates)']], 'state', 'what it does is fixed in the gates') +
      G.divider(370, 12, 370, 224) +
      panel(370, 'Microprogrammed', [['sequencer', 'next address'], ['CAR', 'address register', C.acc], ['control', 'memory (ROM)']], 'fields', 'what it does is stored in the control memory');
    return G.fig(740, 230, 'Two block diagrams side by side. Hardwired control: next-state logic, a state register and output logic, with the state fed back to the next-state logic. Microprogrammed control: a sequencer, the control address register CAR and a control memory whose condition and address fields go back to the sequencer. In both, Start and the status signals come in on the left and the control signals leave on the right', s);
  }

  const VHDL = "library ieee;\nuse ieee.std_logic_1164.all;\nuse ieee.numeric_std.all;\n\nentity isqrt8 is\n  port (\n    clk, reset, start : in  std_logic;\n    nin               : in  unsigned(7 downto 0);\n    r                 : out unsigned(7 downto 0);\n    ready             : out std_logic\n  );\nend entity;\n\narchitecture rtl of isqrt8 is\n  type state_t is (WAIT_S, INIT_S, TEST_S, STEP_S);\n  signal state         : state_t;\n  signal n, d, rr      : unsigned(7 downto 0);\n  signal init, step, ge : std_logic;\nbegin\n  -- controller: state register and next-state logic\n  process (clk)\n  begin\n    if rising_edge(clk) then\n      if reset = '1' then\n        state <= WAIT_S;\n      else\n        case state is\n          when WAIT_S => if start = '1' then\n                           state <= INIT_S;\n                         end if;\n          when INIT_S => state <= TEST_S;\n          when TEST_S => if ge = '1' then\n                           state <= STEP_S;\n                         else\n                           state <= WAIT_S;\n                         end if;\n          when STEP_S => state <= TEST_S;\n        end case;\n      end if;\n    end if;\n  end process;\n  -- controller: Moore outputs\n  ready <= '1' when state = WAIT_S else '0';\n  init  <= '1' when state = INIT_S else '0';\n  step  <= '1' when state = STEP_S else '0';\n\n  -- datapath\n  ge <= '1' when n >= d else '0';       -- status\n  process (clk)\n  begin\n    if rising_edge(clk) then\n      if init = '1' then\n        n  <= nin;\n        d  <= to_unsigned(1, 8);\n        rr <= (others => '0');\n      elsif step = '1' then\n        n  <= n - d;                    -- simultaneous\n        d  <= d + 2;\n        rr <= rr + 1;\n      end if;\n    end if;\n  end process;\n  r <= rr;\nend architecture;";
  const VERILOG = "module isqrt8 (\n  input            clk, reset, start,\n  input      [7:0] nin,\n  output reg [7:0] r,\n  output           ready\n);\n  localparam WAIT = 2'b00, INIT = 2'b01,\n             TEST = 2'b10, STEP = 2'b11;\n  reg  [1:0] state;\n  reg  [7:0] n, d;\n  wire       init, step, ge;\n\n  // controller: state register and next-state logic\n  always @(posedge clk)\n    if (reset) state <= WAIT;\n    else case (state)\n      WAIT:    if (start) state <= INIT;\n      INIT:    state <= TEST;\n      TEST:    state <= ge ? STEP : WAIT;\n      default: state <= TEST;           // STEP\n    endcase\n  // controller: Moore outputs\n  assign ready = (state == WAIT);\n  assign init  = (state == INIT);\n  assign step  = (state == STEP);\n\n  // datapath\n  assign ge = (n >= d);                 // status\n  always @(posedge clk)\n    if (init) begin\n      n <= nin;  d <= 8'd1;  r <= 8'd0;\n    end else if (step) begin\n      n <= n - d;  d <= d + 8'd2;  r <= r + 8'd1;\n    end\nendmodule";

  const two = SQ.formats.two, inc = SQ.formats.inc;
  const wordRow = (fmt, k) => [X.bin(k, 2) + ' ' + SQ.names4[k]].concat(fmt.fields.map(([f, n]) => X.bin(fmt.words[k][f], n)));

  EL.lesson({
    id: 'control-unit',
    subcategory: 'computer',
    title: 'Control units',
    summary: 'How the controller of a digital system is built: the split into datapath and controller, hardwired control designed from an ASM chart, a complete dedicated processor that computes integer square roots, and microprogrammed control with a control memory and a sequencer.',
    level: 'advanced',
    minutes: 60,
    objectives: [
      'Split a digital system into a datapath and a controller, and list the control and status signals between them',
      'Turn an ASM chart into a hardwired controller: state codes, next-state equations and output equations',
      'Design a dedicated processor from an algorithm — datapath, ASM chart and controller — and count the clock cycles it needs',
      'Explain how a microprogrammed controller works: control memory, control address register, microinstruction fields and next-address logic',
      'Compare hardwired and microprogrammed control and say where each is used',
    ],
    references: [
      { book: 'mano', where: 'Chapter 6, sections 6-10 and 6-13 (control of register transfers)' },
      { book: 'hwang', where: 'Chapter 10 (control units) and Chapter 11 (dedicated microprocessors)' },
      { book: 'brown', where: 'Chapter 7, section 7.2 (a simple processor and its control circuit)' },
      { book: 'maini', where: 'Chapter 13, Microprocessors (13.3 Inside a Microprocessor: the control unit)' },
    ],
    tags: ['control unit', 'controller', 'hardwired control', 'microprogrammed control', 'microinstruction', 'dedicated processor', 'ASM chart', 'datapath'],
    blocks: [
      {
        type: 'text',
        md:
          'An old washing machine has no processor. Behind its big dial sits a **cam timer**: a motor turns a drum slowly, and cams on the drum open and close switches — water valve, heater, drum motor, pump — each at the right moment of the program. The position of the drum is the machine’s *state*; each cam is one control signal; the whole drum is a stored list of control settings, read one step at a time.\n\n' +
          'The [[Control unit|control unit]] of a digital system does exactly this, millions of times faster. It decides, clock by clock, which register transfers the datapath performs. There are two ways to build one: as a state machine made of gates — **hardwired** — or, like the cam drum, as a memory of control words read out step by step — **microprogrammed**.',
      },
      {
        type: 'figure',
        svg: camSvg(),
        caption: 'The cam drum drawn flat. Reading across a track tells when one switch is closed; reading down the column under the pointer gives all the switch positions of the present step. A control unit produces exactly such a column of control signals in every clock cycle.',
      },
      { type: 'text', md: '## Datapath and controller' },
      {
        type: 'text',
        md:
          'Every system that runs an algorithm splits into two parts ([ASM charts](#lesson-asm-charts) introduced the idea). The [[Datapath|datapath]] stores and transforms the data. The **controller** tells it what to do: in each cycle it sets the [[Control signal|control signals]] — load enables, multiplexer selects, the ALU function — and it reads back [[Status signal|status signals]] such as flags or the result of a comparison to decide what comes next.',
      },
      {
        type: 'figure',
        svg: splitSvg(),
        caption: 'The controller sends control signals to the datapath and receives status signals from it. External control inputs (Start) and outputs (Ready) belong to the controller; the data goes in and out of the datapath. Both run on the same clock.',
      },
      {
        type: 'text',
        md:
          'The datapath alone can do many things but decides nothing; the controller alone decides but cannot compute. Keeping them apart makes each part simple to design and to check — and lets the same datapath serve many algorithms, which is what a general-purpose processor does.',
      },
      { type: 'text', md: '## Hardwired control' },
      {
        type: 'text',
        md:
          'In [[Hardwired control|hardwired control]] the controller is an ordinary synchronous state machine, designed as in [State machine design](#lesson-fsm-design): an ASM chart gives the states, each state gets a code, and the state register, next-state logic and output logic follow. The outputs of the controller are the control signals; its inputs are the external commands and the status signals.',
      },
      {
        type: 'steps',
        title: 'From ASM chart to hardwired controller',
        items: [
          { title: 'List the signals', md: 'Control signals (outputs) from the boxes and ovals of the chart; status and external signals (inputs) from the decision boxes.' },
          { title: 'Assign state codes', md: 'Binary codes need the fewest flip-flops ($\\lceil \\log_2 N \\rceil$ for N states). [[One-hot encoding|One-hot]] uses one flip-flop per state and makes the logic almost a copy of the chart.' },
          { title: 'Write the next-state table', md: 'For each state and each combination of the inputs that the state tests, the next state.' },
          { title: 'Derive the equations', md: 'Next-state equations for the flip-flop inputs and output equations for the control signals, simplified with Karnaugh maps or by inspection.' },
        ],
      },
      { type: 'text', md: '## A dedicated processor: the integer square root' },
      {
        type: 'text',
        md:
          'A [[Dedicated processor|dedicated processor]] is a datapath and controller built for **one** algorithm. Ours will find the integer square root $R = \\lfloor \\sqrt{N} \\rfloor$ of an 8-bit number — useful for distances in graphics or for a quick magnitude of a signal — without a multiplier or a divider.\n\n' +
          'The trick: the odd numbers add up to squares. $1 = 1^2$, $1 + 3 = 2^2$, $1 + 3 + 5 = 3^2$, and in general the first $k$ odd numbers sum to $k^2$. So subtract 1, 3, 5, … from N for as long as the next odd number still fits. The number of subtractions is the square root.',
      },
      {
        type: 'figure',
        svg: oddSquaresSvg(),
        caption: 'Left: each odd number adds an L-shaped layer around a square and makes the next square: $1 + 3 + 5 + \\dots + (2k-1) = k^2$. Right: the same idea run backward on N = 20. Four odd numbers can be taken away before the next one is too big, so $\\lfloor\\sqrt{20}\\rfloor = 4$.',
      },
      {
        type: 'formula',
        tex: R`1 + 3 + 5 + \dots + (2k-1) = k^{2} \qquad R = \lfloor \sqrt{N} \rfloor`,
        caption: 'Integer square root by subtracting odd numbers',
        where: [['N', 'the 8-bit input, 0 to 255'], ['k', 'how many odd numbers have been subtracted'], ['R', 'the result, 0 to 15: the number of odd numbers 1, 3, 5, … that can be taken from N in turn']],
      },
      {
        type: 'text',
        md:
          'The datapath needs three registers: **N** (what is left of the input), **D** (the next odd number) and **R** (the count). Two register transfers do all the work:\n\n' +
          '* **INIT:** $N \\leftarrow N_{in},\\ D \\leftarrow 1,\\ R \\leftarrow 0$\n' +
          '* **STEP:** $N \\leftarrow N - D,\\ D \\leftarrow D + 2,\\ R \\leftarrow R + 1$ — three simultaneous transfers in one clock.\n\n' +
          'The controller must know whether the next odd number still fits. The status signal is **GE** $= (N \\ge D)$, and it costs almost nothing: the datapath already has a subtractor for $N - D$, and its carry out is exactly “no borrow”, i.e. $N \\ge D$ (see the C flag in [Datapaths, ALUs and shifters](#lesson-datapath-alu)).',
      },
      {
        type: 'figure',
        svg: sqrtDatapathSvg(),
        caption: 'Datapath of the square-root processor. INIT steers the three multiplexers to the start values; each register loads when INIT or STEP is 1. The subtractor’s carry out is the status signal GE.',
      },
      {
        type: 'text',
        md:
          'The ASM chart on the left below has four states. **WAIT** shows Ready and waits for Start; **INIT** loads the start values; **TEST** only looks at GE; **STEP** does the three transfers. TEST is needed because GE must be judged on the values **after** a STEP: a decision in the same block as STEP would still see the old N and D.',
      },
      {
        type: 'figure',
        svg: asmSvg(),
        caption: 'Two controllers for the same datapath. With four states, the state boxes hold all the transfers (Moore outputs). With two states, the transfers sit in conditional output boxes (ovals), so they happen in the same cycle as the decision. State codes are written top right of each state box.',
      },
      {
        type: 'table',
        caption: 'Four-state controller with binary codes $Q_1Q_0$',
        head: ['State', '$Q_1Q_0$', 'Control outputs', 'Next state'],
        rows: [
          ['WAIT', '00', 'Ready', 'INIT if Start, else WAIT'],
          ['INIT', '01', 'INIT', 'TEST'],
          ['TEST', '10', '—', 'STEP if GE, else WAIT'],
          ['STEP', '11', 'STEP', 'TEST'],
        ],
      },
      {
        type: 'formula',
        tex: R`Q_1^{+} = Q_0 + Q_1 \cdot GE \qquad Q_0^{+} = \overline{Q_0}\,(\overline{Q_1} \cdot Start + Q_1 \cdot GE) \qquad Ready = \overline{Q_1}\,\overline{Q_0} \quad INIT = \overline{Q_1}\,Q_0 \quad STEP = Q_1 Q_0`,
        caption: 'Hardwired controller: next-state and output equations (D flip-flops)',
        where: [['Q_1, Q_0', 'state register bits'], [R`Q^{+}`, 'value loaded at the next clock edge'], ['GE', 'status signal N ≥ D from the datapath'], ['Start', 'external command']],
      },
      {
        type: 'figure',
        svg: gatesSvg(),
        caption: 'The equations as a circuit: five gates of next-state logic in front of two D flip-flops ($D_1 = Q_1^{+}$, $D_0 = Q_0^{+}$), and three AND gates that decode the state into the control signals. A dot is a connection; lines that merely cross are not joined. The AND gate $Q_1 \\cdot GE$ is used by both next-state equations.',
      },
      {
        type: 'text',
        md: 'Check one entry: in TEST ($Q_1Q_0 = 10$) with GE = 1, $Q_1^{+} = 0 + 1 \\cdot 1 = 1$ and $Q_0^{+} = 1 \\cdot (0 + 1) = 1$: next state 11, STEP. With GE = 0 both become 0: WAIT.',
      },
      {
        type: 'example',
        title: 'Running the processor with N = 30',
        problem: 'Trace the four-state processor for $N_{in} = 30$ from the clock edge that samples Start = 1 until it is back in WAIT. How many clock cycles does it take, and what is R?',
        steps: [
          'Edge 1: WAIT sees Start = 1 → INIT. Edge 2: INIT loads N = 30, D = 1, R = 0 → TEST.',
          'Each round of TEST and STEP takes two edges. The STEPs give (N, D, R) = (29, 3, 1), (26, 5, 2), (21, 7, 3), (14, 9, 4), (5, 11, 5) — at edges 4, 6, 8, 10 and 12.',
          'Edge 13: TEST sees N = 5 < D = 11, so GE = 0 → WAIT, and Ready = 1 again.',
          'In general: 2 edges to start, 2 per odd number that fits (R of them), 1 for the final TEST: $2R + 3$.',
        ],
        answer: 'R = 5 = ⌊√30⌋ after 13 clock cycles (2 × 5 + 3).',
        solved: { svg: traceSolvedSvg(), caption: 'The whole run. The registers change only at the edges that end INIT and STEP; GE is worked out from N and D all the time, and the controller looks at it only in TEST. At edge 13 the controller is back in WAIT with R = 5.' },
      },
      {
        type: 'formula',
        tex: R`T_{4} = 2R + 3 \qquad T_{2} = R + 2`,
        caption: 'Clock cycles from the edge that samples Start to the return to WAIT',
        where: [[R`T_{4}`, 'cycles with the four-state controller'], [R`T_{2}`, 'cycles with the two-state controller'], ['R', 'the result ⌊√N⌋, at most 15 for 8 bits']],
      },
      {
        type: 'sim',
        id: 'sqrt-processor',
        params: { nin: 30, variant: 4 },
        caption: 'The square-root processor running. Press *Start*, then play: the token follows the ASM chart while the registers load at each edge. Switch to the two-state controller and compare the clock counts in the trace.',
      },
      {
        type: 'text',
        md:
          'The two-state chart on the right is faster because the decision and the transfer share a clock cycle. In LOOP, the conditional output STEP is active only while GE = 1, and the same edge that performs the step also re-enters LOOP — so each odd number now costs one cycle instead of two. The price: the control signals INIT and STEP now depend on inputs (Start, GE) as well as on the state, like Mealy outputs. Their timing depends on how quickly GE settles inside the cycle.',
      },
      {
        type: 'figure',
        svg: fourTwoSvg(),
        caption: 'Both controllers on an input of 10 (R = 3), one box per clock cycle. The registers go through the same values in both rows; the two-state controller simply does not spend a separate cycle on each test.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'How many clock cycles does the **four-state** processor need for $N_{in} = 100$, counted as above?',
          answer: 23,
          tolerance: 0,
          calc: [{ expr: 'sqrt(100)', label: 'R = √100, rounded down', round: 'down' }, { expr: '2*10+3', label: '2R + 3 cycles' }],
          explain: '$\\lfloor\\sqrt{100}\\rfloor = 10$, so $2R + 3 = 23$ cycles. The two-state version needs $R + 2 = 12$.',
        },
      },
      {
        type: 'reveal',
        title: 'Do we even need register D?',
        md:
          'Look at the trace: D is always $2R + 1$. So D can be dropped and computed from R by wiring: shift R left one place (2R) and add 1. Better still, $N - (2R + 1) = N + \\overline{2R}$ in two’s complement (because $-(2R+1) = \\overline{2R+1} + 1 = \\overline{2R}$), so the subtractor becomes an adder fed with the inverted, shifted R and a carry in of 0, and its carry out is still GE. One register and one adder fewer — the kind of saving a designer looks for once the first version works.',
      },
      {
        type: 'code',
        caption: 'The square-root processor in VHDL and Verilog, written as a controller (state register, next-state logic, Moore outputs) and a datapath that obeys INIT and STEP. Both versions were checked by simulation for every input 0–255.',
        variants: [
          { lang: 'vhdl', code: VHDL, mark: [43, 44, 45, 48] },
          { lang: 'verilog', code: VERILOG, mark: [23, 24, 25, 28] },
        ],
      },
      { type: 'text', md: '## Microprogrammed control' },
      {
        type: 'text',
        md:
          'Look again at the four-state controller. Each state produces a fixed set of control outputs and then picks the next state, perhaps depending on one status signal. That is a small table — and a table can be stored in a memory.\n\n' +
          'In [[Microprogrammed control|microprogrammed control]] the controller is a [[Control memory|control memory]] (usually a ROM) addressed by a [[Control address register|control address register]] (CAR), which plays the part of the state register. Each word of the memory is a [[Microinstruction|microinstruction]] with fields:\n\n' +
          '* a **control field**: the control signals for this cycle, sent straight to the datapath;\n' +
          '* a **condition field**: which status signal (if any) decides the next step;\n' +
          '* one or more **address fields**: where to go next.\n\n' +
          'Next-address logic — the [[Microprogram sequencer|microprogram sequencer]] — combines the condition field, the selected status signal and the address fields into the next value of CAR. The sequence of microinstructions is the **microprogram**.',
      },
      {
        type: 'figure',
        svg: sequencerSvg(),
        caption: 'A microprogrammed controller with two-address microinstructions. CAR selects a word. Its control field goes to the datapath; COND picks one of the conditions 0, Start, GE or 1; that condition chooses address field A1 (condition true) or A0 (false) as the next CAR.',
      },
      {
        type: 'text',
        md: 'For the square-root processor, give each microinstruction the address of its ASM state. With the **two-address** format the microprogram has four 9-bit words:',
      },
      {
        type: 'table',
        caption: 'Two-address microprogram. COND: 00 = 0 (always A0), 01 = Start, 10 = GE, 11 = 1 (always A1). Next address = condition ? A1 : A0.',
        head: ['Address', 'READY', 'INIT', 'STEP', 'COND', 'A1', 'A0'],
        rows: [0, 1, 2, 3].map((k) => wordRow(two, k)),
      },
      {
        type: 'text',
        md:
          'Reading the TEST word (address 10): no control outputs, COND = 10 tests GE, A1 = 11 (STEP) if GE = 1, A0 = 00 (WAIT) otherwise. The STEP word drives STEP and always goes back to 10.\n\n' +
          'Many microinstructions simply go to the next address, so a cheaper format keeps one address field and uses an incrementer: **increment-or-branch**. If the condition is true, CAR loads the address field; otherwise CAR becomes CAR + 1. With the states numbered in the order of the chart, the words shrink to 7 bits. The condition codes are chosen so that the usual case is the increment:',
      },
      {
        type: 'table',
        caption: 'Increment-or-branch microprogram. COND: 00 = never, 01 = not Start, 10 = not GE, 11 = always. Next address = condition ? ADDR : CAR + 1.',
        head: ['Address', 'READY', 'INIT', 'STEP', 'COND', 'ADDR'],
        rows: [0, 1, 2, 3].map((k) => wordRow(inc, k)),
      },
      {
        type: 'figure',
        svg: wordsSvg(),
        caption: 'The microinstruction for TEST in the two formats. Both do the same thing; the second saves an address field because “go to the next word” needs no address, only an incrementer on CAR.',
      },
      {
        type: 'formula',
        tex: R`\text{control memory size} = 2^{a} \times w \text{ bits}`,
        caption: 'Size of the control memory',
        where: [['a', 'width of CAR in bits (2 here: 4 microinstructions)'], ['w', 'width of a microinstruction (9 or 7 bits here)']],
      },
      {
        type: 'sim',
        id: 'microprogram-sequencer',
        params: { format: 'two', nin: 30 },
        caption: 'The same processor with a microprogrammed controller. Watch CAR select a row, COND pick a condition and the next-address multiplexer choose. The panel checks every step against the hardwired equations. Switch formats, and click bits of the control memory to see what a wrong microprogram does (*Restore* fixes it).',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A microprogrammed controller has a 10-bit CAR and microinstructions with a 48-bit control field, a 3-bit condition field and one 10-bit address field (increment-or-branch). How many bits does its control memory hold?',
          answer: 62464,
          tolerance: 0,
          calc: '2^10*(48+3+10)',
          explain: 'Width $w = 48 + 3 + 10 = 61$ bits; $2^{10} = 1024$ words. $1024 \\times 61 = 62,464$ bits.',
        },
      },
      {
        type: 'text',
        md:
          'Two details are worth noticing. First, a microinstruction’s control field is fixed, so microprogrammed outputs behave like Moore outputs: the two-state chart with its conditional outputs cannot be stored word for word — a conditional output costs an extra microinstruction and a branch. Second, how the control field is coded is a design choice. A **horizontal** microinstruction has one bit per control signal: wide words, but any combination of signals in one cycle. A **vertical** microinstruction packs signals that are never active together into short coded fields, decoded by [[Decoder|decoders]] after the memory: narrower words, more decoding, fewer combinations. Our datapath control word with its 2-bit register numbers and 4-bit FN is already partly vertical.',
      },
      {
        type: 'figure',
        svg: horizVertSvg(),
        caption: 'Eight load enables coded two ways. The horizontal field spends eight bits and can load any set of registers in one cycle; the vertical field spends three bits and a decoder, and can load only one.',
      },
      { type: 'text', md: '## Hardwired or microprogrammed?' },
      {
        type: 'figure',
        svg: compareSvg(),
        caption: 'The same job, built two ways. The state register and the control address register play the same part. What differs is where the next state and the outputs come from: gates designed for this one controller, or a memory whose contents can be rewritten.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Hardwired control',
            md: '* A state machine of gates and flip-flops\n* Fastest: no memory access in the control path\n* Compact for small controllers\n* Changing the behavior means redesigning the logic\n* Used in dedicated processors, simple controllers and most RISC processors',
          },
          {
            title: 'Microprogrammed control',
            md: '* A memory of microinstructions and a sequencer\n* Regular structure: the design effort goes into the microprogram\n* Easy to change or extend — edit the memory\n* Slower: every cycle includes a control-memory read\n* Used for complex instruction sets, and where behavior may need fixing later',
          },
        ],
      },
      {
        type: 'text',
        md:
          'Microprogramming made one of the most influential ideas in computing possible. When IBM launched the System/360 family in 1964, small and large models had very different hardware but ran the same programs: most models were microprogrammed, so each one’s microprogram translated the common instruction set into the register transfers of its own datapath. Today’s x86 processors decode most instructions with hardwired logic into internal micro-operations, but keep a microcode ROM for the complicated ones — and that microcode can be updated in the field to correct errors after the chip has shipped. Simple RISC cores, and controllers such as our square-root processor, stay hardwired.',
      },
      {
        type: 'keypoints',
        title: 'Key points',
        items: [
          'A digital system splits into a datapath (storage and operations) and a controller that sends control signals and reads status signals.',
          'A hardwired controller is a state machine designed from an ASM chart: state codes, next-state equations, output equations.',
          'A dedicated processor implements one algorithm: here ⌊√N⌋ by subtracting 1, 3, 5, … with registers N, D, R, two transfers (INIT, STEP) and the status signal GE = N ≥ D, the carry of the subtractor.',
          'Decisions see the register values before the edge, so the four-state chart needs a TEST state (2R + 3 cycles); conditional outputs merge decision and transfer (R + 2 cycles).',
          'A microprogrammed controller stores one microinstruction per step in a control memory addressed by CAR: control field, condition field, address field(s); the sequencer forms the next address.',
          'Two-address microinstructions choose between two addresses; increment-or-branch uses CAR + 1 and one address field, for narrower words.',
          'Hardwired control is faster and smaller for simple tasks; microprogrammed control is regular and easy to change.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'In the datapath/controller split, which of these is a **status** signal?',
        choices: ['The carry out of a subtractor that compares two registers', 'The load enable of a register', 'The select input of the ALU’s output multiplexer', 'The function select FN'],
        answer: 0,
        explain: 'Status signals go from the datapath to the controller and report facts about the data — flags, comparisons. Load enables, selects and FN are control signals going the other way.',
      },
      {
        type: 'mcq',
        q: 'Why does the four-state square-root controller need a separate TEST state between STEP and the next STEP?',
        choices: ['A decision in the STEP block would see N and D from before the step', 'The subtractor needs two cycles', 'The controller can only have Moore outputs', 'R must be read before it is incremented'],
        answer: 0,
        explain: 'All transfers of a block happen at the edge that ends it, so a decision box inside the STEP block would test GE for the old N and D. Testing in a separate state uses the updated values — or the transfers can be moved into conditional outputs, as in the two-state chart.',
      },
      {
        type: 'numeric',
        q: 'How many clock cycles does the **two-state** square-root processor take for $N_{in} = 200$?',
        answer: 16,
        tolerance: 0,
        calc: [{ expr: 'sqrt(200)', label: 'R = √200, rounded down', round: 'down' }, { expr: '14+2', label: 'R + 2 cycles' }],
        explain: '$\\lfloor\\sqrt{200}\\rfloor = 14$ (14² = 196, 15² = 225), so $R + 2 = 16$ cycles. The four-state version needs $2 \\times 14 + 3 = 31$.',
      },
      {
        type: 'tf',
        q: 'In the square-root processor, the status signal GE can be taken from the carry out of the subtractor that computes N − D.',
        answer: true,
        explain: 'The subtractor computes $N + \\overline{D} + 1$; its carry out is 1 exactly when no borrow occurs, i.e. when $N \\ge D$ as unsigned numbers.',
      },
      {
        type: 'mcq',
        q: 'Our four-state controller is in TEST ($Q_1Q_0 = 10$) and GE = 0. Using $Q_1^{+} = Q_0 + Q_1 \\cdot GE$ and $Q_0^{+} = \\overline{Q_0}(\\overline{Q_1} \\cdot Start + Q_1 \\cdot GE)$, what is the next state?',
        choices: ['00 (WAIT)', '11 (STEP)', '10 (TEST)', '01 (INIT)'],
        answer: 0,
        explain: '$Q_1^{+} = 0 + 1 \\cdot 0 = 0$ and $Q_0^{+} = 1 \\cdot (0 \\cdot Start + 1 \\cdot 0) = 0$: state 00, WAIT. The odd number no longer fits, so the result is ready.',
      },
      {
        type: 'match',
        q: 'Match each part of a microprogrammed controller with its job.',
        pairs: [
          ['Control address register', 'Holds the address of the current microinstruction'],
          ['Control memory', 'Stores one microinstruction per step'],
          ['Condition field', 'Chooses which status signal decides the next address'],
          ['Sequencer', 'Forms the next address from the address fields and the condition'],
        ],
        explain: 'CAR plays the part of the state register, the control memory replaces the next-state and output logic, and the sequencer is the small piece of logic that turns condition and address fields into the next CAR.',
      },
      {
        type: 'multi',
        q: 'Which are advantages of **microprogrammed** control over hardwired control?',
        choices: ['The behavior can be changed by changing the memory contents', 'Its regular structure makes complex controllers easier to design', 'It is faster, because no memory has to be read', 'Conditional (Mealy-type) outputs come for free'],
        answer: [0, 1],
        explain: 'Changeability and regularity are the strengths. Reading the control memory every cycle makes it slower, and because each word’s control field is fixed, a conditional output needs an extra microinstruction.',
      },
      {
        type: 'mcq',
        q: 'An increment-or-branch microinstruction at address 0110 has its condition false. What is the next address?',
        choices: ['0111', 'The address field', '0000', '0110'],
        answer: 0,
        explain: 'Condition false means no branch: CAR ← CAR + 1 = 0111. Only a true condition loads the address field.',
      },
      { type: 'gen', exercise: 'sqrt-processor-cycles' },
      { type: 'gen', exercise: 'microprogram-size' },
    ],
  });
})();
