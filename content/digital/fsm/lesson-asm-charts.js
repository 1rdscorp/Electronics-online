/* Digital → Finite state machines — lesson: ASM charts */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.fsmKit;
  const X = F.fig;
  const G = X.G;
  const C = X.C;
  const FB = X.B;
  const A = X.asm;
  const HALF = Math.PI / 2;
  const edgeMealy = F.presets.edgeMealy();

  /* ------------------------------------------------------------------ figures */
  /** The three kinds of box. */
  function elementsSvg(narrow) {
    const cx = 115;
    const note = (lines) => lines.map((l, k) => X.note(cx, 140 + k * 17, l)).join('');
    const st = A.state(cx, 44, { w: 130, h: 42, name: 'Name', code: 'code', lines: ['outputs'] });
    const a = A.flow([[cx, 6], [cx, 44]]) + A.line([st.bot, [cx, 114]]) + st.svg + note(['one state; the Moore outputs', 'that are 1 in this state']);
    const d = A.dec(cx, 70, 'condition', { w: 140, h: 56 });
    const b = A.flow([[cx, 6], d.top]) + A.line([d.bot, [cx, 114]]) + A.line([d.r, [cx + 100, 70]]) + A.exit(cx + 12, 112, '1') + A.exit(cx + 86, 62, '0') + d.svg + note(['tests an input or a status', 'signal; one exit per result']);
    const c0 = A.cond(cx, 70, ['outputs'], { w: 130, h: 36 });
    const c = A.flow([[cx, 6], c0.top]) + A.line([c0.bot, [cx, 114]]) + c0.svg + note(['on an exit path: Mealy outputs,', '1 only when this path is taken']);
    return X.panels(
      [{ title: 'State box', svg: a, w: 230, h: 166 }, { title: 'Decision box', svg: b, w: 230, h: 166 }, { title: 'Conditional output box', svg: c, w: 230, h: 166 }],
      'The three elements of an ASM chart: the state box, a rectangle with the state name outside it; the decision box, a diamond with one exit per result; and the conditional output box with rounded ends',
      { gap: 14, pad: 4, stack: narrow, valign: 'top' }
    );
  }

  /** One ASM block and its timing (the waveforms come from a small machine with a Moore output M and a conditional output C). */
  function blockTimingSvg() {
    const cx = 120;
    const st = A.state(cx, 52, { w: 110, h: 38, name: 'S1', lines: ['M'], color: C.good });
    const d = A.dec(cx, 130, 'x', { w: 84, h: 46 });
    const c = A.cond(cx, 190, ['C'], { w: 84, h: 32, color: C.warn });
    let blk = G.rect(22, 22, 222, 198, { rx: 10, fill: 'none', color: C.acc, dash: '6 5', width: 1.5 });
    blk += G.text(238, 39, 'ASM block of S1', { size: 12.5, weight: 700, anchor: 'end', color: C.acc });
    blk += A.flow([[cx, 4], [cx, 52]]) + A.line([st.bot, d.top]) + A.flow([d.bot, c.top]) + A.flow([c.bot, [cx, 246]]) + A.flow([d.r, [214, 130], [214, 246]]);
    blk += A.exit(cx + 12, 165, '1') + A.exit(174, 122, '0');
    blk += G.text(cx, 263, 'to S2', { size: 13, weight: 700, anchor: 'middle' }) + G.text(214, 263, 'to S3', { size: 13, weight: 700, anchor: 'middle' });
    blk += st.svg + d.svg + c.svg;
    const m = F.machine({
      id: 'asm-block', kind: 'mealy', inputs: ['x'], outputs: ['M', 'C'],
      states: [{ name: 'S0' }, { name: 'S1' }, { name: 'S2' }, { name: 'S3' }],
      next: (q, i) => (q === 0 ? 1 : q === 1 ? (i ? 2 : 3) : q),
      out: (q, i) => [q === 1 ? 1 : 0, q === 1 && i ? 1 : 0],
    });
    const xev = [[0, 0], [1.45, 1], [2.55, 0]];
    const T = 3.42;
    const w = X.wave(m, xev, 3, { T });
    const rows = [
      { name: 'state', bus: w.bus({ hot: (q) => q === 1, hotColor: C.acc }) },
      { name: 'x', ev: xev, color: C.ink },
      { name: 'M', ev: w.outs[0], color: C.good },
      { name: 'C', ev: w.outs[1], color: C.warn },
    ];
    const x0 = 336;
    const tm = X.timing(x0, 64, rows, { n: 3, sw: 100, T, rh: 38 });
    let s = blk + tm.band(1, 2, { color: C.acc, opacity: 0.1 }) + tm.svg;
    s += G.text(tm.X(1.5), 38, 'one ASM block = one clock cycle', { size: 13, weight: 700, anchor: 'middle', color: C.acc });
    return X.fig(x0 + T * 100 + 8, 272, 'One ASM block (state box S1 with output M, a decision box for x and a conditional output box with C) and its timing: S1 lasts one clock cycle, M is 1 for all of it, C is 1 only while x is 1 in that cycle', s);
  }

  /**
   * The rising-edge detector as an ASM chart (a fragment, about 300 wide). kind: 'moore' | 'mealy'.
   * col: {low, stay, go} colors of the block of Low in the Mealy chart (for the figure beside the state diagram).
   */
  function edgeAsm(kind, col = {}) {
    const cx = 150;
    let s = '';
    if (kind === 'moore') {
      const lo = A.state(cx, 44, { w: 104, h: 36, name: 'Low' });
      const d1 = A.dec(cx, 118, 'x', { w: 76, h: 44 });
      const ri = A.state(cx, 168, { w: 104, h: 36, name: 'Rise', lines: ['z'], color: C.dig, tint: C.dig, nameColor: C.dig });
      const d2 = A.dec(cx, 242, 'x', { w: 76, h: 44 });
      const hi = A.state(cx, 304, { w: 104, h: 36, name: 'High' });
      const d3 = A.dec(cx, 378, 'x', { w: 76, h: 44 });
      s += A.flow([[cx, 14], lo.top]) + A.line([lo.bot, d1.top]) + A.flow([d1.bot, ri.top]) + A.line([ri.bot, d2.top]) + A.flow([d2.bot, hi.top]) + A.line([hi.bot, d3.top]);
      s += A.line([d1.l, [40, 118]]) + A.line([d2.l, [40, 242]]) + A.line([d3.l, [40, 378], [40, 14], [cx, 14]]) + A.dot(40, 118) + A.dot(40, 242);
      s += A.line([d3.r, [262, 378], [262, 288], [cx, 288]]) + A.dot(cx, 288);
      s += A.exit(cx + 12, 152, '1') + A.exit(96, 110, '0') + A.exit(cx + 12, 280, '1') + A.exit(96, 234, '0') + A.exit(96, 370, '0') + A.exit(206, 370, '1');
      return s + lo.svg + d1.svg + ri.svg + d2.svg + hi.svg + d3.svg;
    }
    const stay = col.stay || C.ink, go = col.go || C.ink;
    const lo = A.state(cx, 44, { w: 104, h: 36, name: 'Low', color: col.low, tint: col.low, nameColor: col.low });
    const d1 = A.dec(cx, 118, 'x', { w: 76, h: 44 });
    const cz = A.cond(cx, 176, ['z'], { w: 70, h: 30, color: col.go || C.dig, tint: col.go ? undefined : C.dig });
    const hi = A.state(cx, 232, { w: 104, h: 36, name: 'High' });
    const d2 = A.dec(cx, 306, 'x', { w: 76, h: 44 });
    s += A.line([[24, 4], [cx, 4]]) + A.flow([[cx, 4], lo.top]) + A.line([lo.bot, d1.top]);
    s += A.flow([d1.bot, cz.top], { color: go, width: col.go ? 2.4 : 1.8 }) + A.flow([cz.bot, hi.top], { color: go, width: col.go ? 2.4 : 1.8 });
    s += A.line([d1.l, [46, 118], [46, 18], [cx, 18]], { color: stay, width: col.stay ? 2.4 : 1.8 }) + A.dot(cx, 18, { color: stay });
    s += A.line([hi.bot, d2.top]) + A.line([d2.l, [24, 306], [24, 4]]);
    s += A.line([d2.r, [262, 306], [262, 216], [cx, 216]]) + A.dot(cx, 216);
    s += A.exit(cx + 12, 152, '1', { color: col.go }) + A.exit(98, 110, '0', { color: col.stay }) + A.exit(98, 298, '0') + A.exit(206, 298, '1');
    return s + lo.svg + d1.svg + cz.svg + hi.svg + d2.svg;
  }
  /** Moore outputs in state boxes against Mealy outputs in conditional boxes. */
  function edgeAsmSvg(narrow) {
    return X.panels(
      [{ title: 'Moore: z in the state box Rise', svg: edgeAsm('moore'), w: 300, h: 408 }, { title: 'Mealy: z in a conditional output box', svg: edgeAsm('mealy'), w: 300, h: 408 }],
      'The rising-edge detector as ASM charts: the Moore version with three state boxes and z written in the box of Rise, the Mealy version with two state boxes and z in a conditional output box on the path from Low to High',
      { gap: 40, pad: 4, stack: narrow, valign: 'top' }
    );
  }
  /** The Mealy edge detector as a state diagram and as an ASM chart, with the parts of state Low in matching colors. */
  function diagramChartSvg(narrow) {
    const col = { low: C.acc, stay: C.ana, go: C.good };
    let dia = X.diagram({
      r: 31,
      states: [{ x: 170, y: 86, label: 'Low', tint: col.low, initial: -HALF }, { x: 170, y: 250, label: 'High' }],
      edges: X.edgesOf(edgeMealy, {
        '0>0': { loop: Math.PI, color: col.stay, labelColor: col.stay, width: 2.4, off: 20 },
        '0>1': { bend: -0.2, color: col.go, labelColor: col.go, width: 2.4, off: 20 },
        '1>0': { bend: -0.2, off: 20 },
        '1>1': { loop: Math.PI, off: 20 },
      }),
    });
    dia += X.note(170, 322, 'labels: x / z');
    return X.panels(
      [{ title: 'State diagram', svg: dia, w: 320, h: 340 }, { title: 'ASM chart', svg: edgeAsm('mealy', col), w: 300, h: 340 }],
      'The Mealy edge detector as a state diagram and as an ASM chart: the state Low becomes a state box, its two arrows become the two exits of a decision box for x, and the output z of the arrow to High becomes a conditional output box on that exit',
      { gap: 40, pad: 4, stack: narrow, valign: 'top' }
    );
  }

  /** The crosswalk controller of the previous lesson as a state diagram (given) and as an ASM chart (the answer). */
  function crossingDiagramSvg() {
    let s = X.crossingRing();
    [['00', 52, 66], ['01', 298, 66], ['11', 298, 268], ['10', 52, 268]].forEach(([t, x, y]) => (s += G.text(x, y, t, { size: 13.5, weight: 700, mono: true, anchor: 'middle', color: C.acc })));
    return X.fig(360, 300, 'State diagram of the crosswalk controller with its outputs and Gray codes: Go (G, code 00) waits for the button B, Slow (Y, 01) and Clear (R, 10) last one clock period, Walk (R and W, 11) waits for the timer T', s);
  }
  function crossingAsmSvg() {
    const cx = 160;
    const go = A.state(cx, 44, { w: 120, h: 36, name: 'Go', code: '00', lines: ['G'] });
    const dB = A.dec(cx, 120, 'B', { w: 80, h: 46 });
    const sl = A.state(cx, 172, { w: 120, h: 36, name: 'Slow', code: '01', lines: ['Y'] });
    const wk = A.state(cx, 252, { w: 120, h: 36, name: 'Walk', code: '11', lines: ['R, W'] });
    const dT = A.dec(cx, 328, 'T', { w: 80, h: 46 });
    const cl = A.state(cx, 380, { w: 120, h: 36, name: 'Clear', code: '10', lines: ['R'] });
    let s = A.flow([[cx, 14], go.top]) + A.line([go.bot, dB.top]) + A.flow([dB.bot, sl.top]) + A.flow([sl.bot, wk.top]) + A.line([wk.bot, dT.top]) + A.flow([dT.bot, cl.top]);
    s += A.line([dB.l, [44, 120]]) + A.dot(44, 120);
    s += A.line([cl.bot, [cx, 434], [44, 434], [44, 14], [cx, 14]]);
    s += A.line([dT.r, [284, 328], [284, 226], [cx, 226]]) + A.dot(cx, 226);
    s += A.exit(cx + 12, 156, '1') + A.exit(100, 112, '0') + A.exit(cx + 12, 364, '1') + A.exit(220, 320, '0');
    s += go.svg + dB.svg + sl.svg + wk.svg + dT.svg + cl.svg;
    return X.fig(320, 446, 'ASM chart of the crosswalk controller: state boxes Go with G, Slow with Y, Walk with R and W, Clear with R, a decision box for B after Go and one for T after Walk', s);
  }

  /** ASMD chart of the GCD machine (same layout as the asm-chart-runner simulation). */
  function gcdChartSvg() {
    const cx = 170, rx = 372;
    const idle = A.state(cx, 44, { w: 130, h: 40, name: 'Idle', code: '100', lines: ['Ready'] });
    const dS = A.dec(cx, 128, 'Start', { w: 112, h: 50 });
    const cL = A.cond(cx, 196, ['A ← A_{in}', 'B ← B_{in}'], { w: 150, h: 52 });
    const test = A.state(cx, 262, { w: 130, h: 40, name: 'Test', code: '010' });
    const dE = A.dec(cx, 346, 'A = B', { w: 112, h: 50, plain: true });
    const done = A.state(rx, 326, { w: 110, h: 40, name: 'Done', code: '001', lines: ['Done'] });
    const dG = A.dec(cx, 426, 'A > B', { w: 112, h: 50, plain: true });
    const cA = A.cond(rx, 426, ['A ← A − B'], { w: 130, h: 36 });
    const cB = A.cond(cx, 498, ['B ← B − A'], { w: 130, h: 36 });
    let s = A.flow([[cx, 20], idle.top]) + A.line([idle.bot, dS.top]) + A.flow([dS.bot, cL.top]) + A.line([cL.bot, [cx, 242]]);
    s += A.line([dS.l, [40, 128], [40, 20], [cx, 20]]);
    s += A.flow([[cx, 242], test.top]) + A.line([test.bot, dE.top]) + A.flow([dE.r, done.l]) + A.flow([dE.bot, dG.top]);
    s += A.flow([dG.r, cA.l]) + A.line([cA.r, [452, 426], [452, 242], [cx, 242]]);
    s += A.flow([dG.bot, cB.top]) + A.line([cB.bot, [cx, 532], [40, 532], [40, 242], [cx, 242]]);
    s += A.line([done.r, [470, 346], [470, 20], [cx, 20]]);
    s += A.dot(cx, 20) + A.dot(cx, 242);
    s += A.exit(cx - 68, 120, '0') + A.exit(cx + 12, 166, '1') + A.exit(cx + 68, 338, '1') + A.exit(cx + 12, 388, '0') + A.exit(cx + 68, 418, '1') + A.exit(cx + 12, 468, '0');
    s += idle.svg + dS.svg + cL.svg + test.svg + dE.svg + done.svg + dG.svg + cA.svg + cB.svg;
    return X.fig(484, 544, 'ASMD chart of a greatest-common-divisor machine: state Idle with output Ready, where Start loads A and B; state Test, which goes to Done when A equals B and otherwise subtracts the smaller register from the larger; state Done with output Done, which returns to Idle', s);
  }

  /** Controller and datapath of the GCD machine. */
  function datapathSvg() {
    const box = (x, y, w, h, t, o = {}) => G.rect(x, y, w, h, { rx: 5, fill: C.panel, color: o.col || C.ink, width: 2 }) + (G.text(x + w / 2, y + h / 2 + (o.big ? 5.4 : 4.8), t, { size: o.big ? 15 : 13.5, weight: 700, anchor: 'middle', color: o.tcol }));
    const ar = (pts, o = {}) => A.flow(pts, Object.assign({ color: C.wire }, o));
    // the datapath, in its own coordinates
    let d = '';
    const mA = FB.mux(70, 38, { n: 2, w: 34, h: 64, labels: ['1', '0'] });
    const mB = FB.mux(70, 198, { n: 2, w: 34, h: 64, labels: ['0', '1'] });
    d += ar([[8, mA.ins[1][1]], mA.ins[1]]) + X.sig(8, mA.ins[1][1] - 8, 'A_{in}');
    d += ar([[8, mB.ins[0][1]], mB.ins[0]]) + X.sig(8, mB.ins[0][1] - 8, 'B_{in}');
    d += ar([mA.out, [128, 70]]) + ar([mB.out, [128, 230]]);
    d += box(128, 52, 66, 36, 'A', { col: C.dig, tcol: C.dig, big: true }) + box(128, 212, 66, 36, 'B', { col: C.dig, tcol: C.dig, big: true });
    d += G.text(52, 122, 'load: LoadAB or SubA', { size: 12, weight: 600, color: C.acc });
    d += G.text(52, 282, 'load: LoadAB or SubB', { size: 12, weight: 600, color: C.acc });
    // select inputs of the multiplexers
    const tA = mA.top(0.5), tB = mB.top(0.5);
    d += G.wire([[tA[0], tA[1]], [tA[0], tA[1] - 9]], { color: C.acc, width: 1.6 }) + G.text(tA[0], tA[1] - 14, 'SubA', { size: 12.5, weight: 700, anchor: 'middle', color: C.acc });
    d += G.wire([[tB[0], tB[1]], [tB[0], tB[1] - 9]], { color: C.acc, width: 1.6 }) + G.text(tB[0], tB[1] - 14, 'SubB', { size: 12.5, weight: 700, anchor: 'middle', color: C.acc });
    // the two buses that carry A and B to the subtractors and the comparator
    const xa = 222, xb = 244;
    d += G.wire([[194, 70], [xa, 70]]) + G.wire([[xa, 28], [xa, 272]]) + G.dot(xa, 70);
    d += G.wire([[194, 230], [xb, 230]]) + G.wire([[xb, 46], [xb, 254]]) + G.dot(xb, 230);
    d += box(280, 16, 86, 42, 'A − B') + box(280, 128, 86, 44, 'compare') + box(280, 242, 86, 42, 'B − A');
    d += ar([[xa, 28], [280, 28]]) + ar([[xb, 46], [280, 46]]);
    d += ar([[xa, 140], [280, 140]]) + ar([[xb, 160], [280, 160]]) + G.dot(xa, 140) + G.dot(xb, 160);
    d += ar([[xb, 254], [280, 254]]) + ar([[xa, 272], [280, 272]]);
    // the differences go back to the multiplexers
    d += ar([[366, 37], [386, 37], [386, 6], [40, 6], [40, mA.ins[0][1]], mA.ins[0]]);
    d += ar([[366, 263], [386, 263], [386, 298], [40, 298], [40, mB.ins[1][1]], mB.ins[1]]);
    d += mA.svg + mB.svg;
    // status signals leave at the lower left, toward the controller
    d += G.wire([[366, 140], [404, 140], [404, 318], [-10, 318]], { color: C.good }) + G.wire([[366, 160], [420, 160], [420, 342], [-10, 342]], { color: C.good });
    d += G.text(372, 133, 'Eq', { size: 12.5, weight: 700, color: C.good }) + G.text(372, 176, 'Gt', { size: 12.5, weight: 700, color: C.good });
    const ox = 292, oy = 40;
    let s = '';
    s += G.rect(ox - 12, oy - 22, 446, 378, { rx: 10, fill: 'none', color: C.line, width: 1.4 });
    s += G.text(ox + 426, oy - 5, 'Datapath', { size: 13, weight: 700, anchor: 'end', color: C.muted });
    s += X.at(ox, oy, d);
    // controller
    s += G.rect(76, 96, 122, 300, { rx: 10, fill: C.panel, color: C.acc, width: 2.2 });
    s += G.text(137, 124, 'Controller', { size: 14, weight: 700, anchor: 'middle' }) + G.text(137, 142, '(the ASM chart)', { size: 12, weight: 600, anchor: 'middle', color: C.muted });
    ['Idle', 'Test', 'Done'].forEach((t, i) => (s += G.text(137, 250 + i * 19, t, { size: 13, weight: 700, anchor: 'middle', color: C.dig })));
    s += G.text(137, 228, 'states', { size: 12, weight: 600, anchor: 'middle', color: C.muted });
    [['LoadAB', 166], ['SubA', 190], ['SubB', 214]].forEach(([t, y]) => {
      s += A.flow([[198, y], [ox - 12, y]], { color: C.acc }) + G.text(239, y - 5, t, { size: 12.5, weight: 700, anchor: 'middle', color: C.acc });
    });
    [['Eq', oy + 318], ['Gt', oy + 342]].forEach(([t, y]) => {
      s += A.flow([[ox - 12, y], [198, y]], { color: C.good }) + G.text(239, y - 5, t, { size: 12.5, weight: 700, anchor: 'middle', color: C.good });
    });
    s += G.text(239, 146, 'control', { size: 12, weight: 600, anchor: 'middle', color: C.muted }) + G.text(239, oy + 298, 'status', { size: 12, weight: 600, anchor: 'middle', color: C.muted });
    s += A.flow([[20, 166], [76, 166]]) + G.text(22, 158, 'Start', { size: 13, weight: 700 });
    s += A.flow([[76, 300], [20, 300]]) + G.text(22, 292, 'Ready', { size: 13, weight: 700 });
    s += A.flow([[76, 344], [20, 344]]) + G.text(22, 336, 'Done', { size: 13, weight: 700 });
    return X.fig(ox + 440, oy + 366, 'A controller (the ASM chart) beside the datapath of the GCD machine: the control signals LoadAB, SubA and SubB go to the datapath, the status signals Eq and Gt come back from its comparator; in the datapath each of the registers A and B has a multiplexer that selects the external input or the difference from a subtractor', s);
  }

  /** GCD of 12 and 18, cycle by cycle (computed by stepping the chart). */
  function gcdTimingSvg() {
    // one entry per clock cycle: the state, the registers during the cycle and the control signals the chart gives
    const cyc = [];
    let st = 'Idle', a = null, b = null;
    const ain = 12, bin = 18;
    for (let k = 0; k < 6; k++) {
      const c = { st, a, b, load: 0, subA: 0, subB: 0, done: 0 };
      if (st === 'Idle') {
        if (k === 0) { c.load = 1; cyc.push(c); a = ain; b = bin; st = 'Test'; } else cyc.push(c);
      } else if (st === 'Test') {
        if (a === b) { cyc.push(c); st = 'Done'; } else if (a > b) { c.subA = 1; cyc.push(c); a -= b; } else { c.subB = 1; cyc.push(c); b -= a; }
      } else { c.done = 1; cyc.push(c); st = 'Idle'; }
    }
    const n = 5;
    const T = 5.72;
    const dq = 0.07;
    const span = (k) => [k === 0 ? 0 : k + dq, Math.min(T, k + 1 + dq)];
    const bus = (get, hot) => cyc.map((c, k) => {
      const [t0, t1] = span(k);
      const h = hot(c, k);
      return [t0, t1, get(c), { color: h ? C.acc : C.ink, stroke: h ? C.acc : undefined }];
    });
    const val = (v) => (v == null ? '–' : String(v));
    const sig = (key) => {
      const ev = [[0, cyc[0][key]]];
      cyc.forEach((c, k) => k && ev.push([k + dq + 0.05, c[key]]));
      return ev;
    };
    const rows = [
      { name: 'cycle', bus: cyc.map((c, k) => [k, Math.min(T, k + 1), k < n ? String(k + 1) : '', { color: C.muted, fill: 'none', stroke: 'none' }]), h: 26 },
      { name: 'state', bus: bus((c) => c.st, () => false) },
      { name: 'A', bus: bus((c) => val(c.a), (c, k) => k > 0 && c.a !== cyc[k - 1].a) },
      { name: 'B', bus: bus((c) => val(c.b), (c, k) => k > 0 && c.b !== cyc[k - 1].b) },
      { name: 'LoadAB', ev: sig('load'), color: C.acc },
      { name: 'SubB', ev: sig('subB'), color: C.acc },
      { name: 'SubA', ev: sig('subA'), color: C.acc },
      { name: 'Done', ev: sig('done'), color: C.good },
    ];
    const x0 = 92, sw = 100;
    const tm = X.timing(x0, 26, rows, { n, sw, T, rh: 34, amp: 16 });
    return X.fig(x0 + T * sw + 8, tm.bottom + 6, 'Timing diagram of the GCD machine for 12 and 18: cycle 1 in Idle with LoadAB, cycles 2 to 4 in Test with A and B going from 12 and 18 to 12 and 6 and then to 6 and 6, cycle 5 in Done', tm.svg);
  }

  /** Each element of the chart and its piece of hardware in a one-hot controller. */
  function elementHardwareSvg(narrow) {
    const cx = 88;
    const down = G.arrow(cx, 128, cx, 150, { color: C.acc, width: 2.2 });
    const note = (lines) => lines.map((l, k) => X.note(cx, 268 + k * 17, l)).join('');
    const inLab = (p, t, o = {}) => G.wire([[p[0] - 16, p[1]], p]) + FB.name(p[0] - 21, p[1] + 4.6, t, { anchor: 'end', size: 14, color: o.color || C.dig });
    // state box → D flip-flop
    const st = A.state(cx, 50, { w: 100, h: 36, name: 'Test' });
    const ff = FB.ff(58, 162, { w: 60, h: 78, qn: false, clk: false, len: 16 });
    const p1 = A.flow([[cx, 20], st.top]) + A.line([st.bot, [cx, 110]]) + st.svg + down + ff.svg + G.text(ff.q[0] + 5, ff.q[1] + 4.6, 'Test', { size: 13, weight: 700, color: C.dig }) + note(['one D flip-flop; its Q', 'means “in this state”']);
    // decision box → two AND gates
    const dc = A.dec(cx, 70, 'Eq', { w: 80, h: 44 });
    const g1 = G.gate('and', 78, 178, { h: 34 }), g2 = G.gate('and', 78, 228, { h: 34 });
    let p2 = A.flow([[cx, 20], dc.top]) + A.line([dc.bot, [cx, 112]]) + A.line([dc.r, [cx + 62, 70]]) + A.exit(cx + 12, 110, '1') + A.exit(cx + 52, 62, '0') + dc.svg + down;
    p2 += inLab(g1.ins[0], 'path') + inLab(g1.ins[1], 'Eq') + inLab(g2.ins[0], 'path') + inLab(g2.ins[1], '~{Eq}');
    p2 += G.wire([g1.out, [g1.out[0] + 14, g1.out[1]]]) + G.wire([g2.out, [g2.out[0] + 14, g2.out[1]]]) + g1.svg + g2.svg;
    p2 += G.text(g1.out[0] + 19, g1.out[1] + 4.6, 'exit 1', { size: 13, weight: 700 }) + G.text(g2.out[0] + 19, g2.out[1] + 4.6, 'exit 0', { size: 13, weight: 700 });
    p2 += note(['two AND gates: the path', 'with Eq and with its complement']);
    // paths joining → OR gate
    const sj = A.state(cx, 76, { w: 100, h: 36, name: 'Test' });
    const go = G.gate('or', 84, 204, { h: 40 });
    let p3 = A.line([[cx - 44, 14], [cx - 44, 46], [cx, 46]]) + A.line([[cx + 44, 14], [cx + 44, 46], [cx, 46]]) + A.dot(cx, 46) + A.flow([[cx, 46], sj.top]) + sj.svg + down;
    p3 += inLab(go.ins[0], 'path 1') + inLab(go.ins[1], 'path 2') + G.wire([go.out, [go.out[0] + 14, go.out[1]]]) + go.svg + FB.name(go.out[0] + 19, go.out[1] + 5, 'D', { size: 14 });
    p3 += note(['one OR gate in front of', 'that flip-flop’s D input']);
    // conditional output box → the path signal itself
    const co = A.cond(cx, 68, ['SubA'], { w: 96, h: 32 });
    let p4 = A.flow([[cx, 20], co.top]) + A.line([co.bot, [cx, 112]]) + co.svg + down;
    p4 += G.wire([[40, 196], [136, 196]]) + FB.name(34, 200.6, 'path', { anchor: 'end', size: 14, color: C.dig }) + G.head(144, 196, 0, { color: C.wire, head: 9 });
    p4 += G.dot(96, 196) + G.wire([[96, 196], [96, 232], [118, 232]]) + G.head(126, 232, 0, { color: C.wire, head: 9 }) + G.text(132, 236.6, 'SubA', { size: 13, weight: 700, color: C.acc });
    p4 += note(['no gate: the signal of the', 'path that passes through it']);
    return X.panels(
      [
        { title: 'State box', svg: p1, w: 176, h: 292 },
        { title: 'Decision box', svg: p2, w: 176, h: 292 },
        { title: 'Paths that join', svg: p3, w: 176, h: 292 },
        { title: 'Conditional output box', svg: p4, w: 176, h: 292 },
      ],
      'Each element of an ASM chart and its hardware in a one-hot controller: a state box becomes a D flip-flop, a decision box two AND gates, paths that join an OR gate, and a conditional output box the signal of its path',
      { gap: 12, pad: 4, stack: narrow, valign: 'top' }
    );
  }

  /** One-hot controller of the GCD machine. */
  function oneHotSvg() {
    let s = '';
    const inLab = (p, t) => G.wire([[p[0] - 18, p[1]], p]) + FB.name(p[0] - 23, p[1] + 4.6, t, { anchor: 'end', size: 14, color: C.dig });
    const ffBlock = (y, name, rst) => {
      const f = FB.ff(300, y - 0.26 * 84, { w: 66, h: 84, qn: false, clk: false });
      let t = f.svg + G.text(f.q[0] + 6, f.q[1] + 4.6, name, { size: 13.5, weight: 700, color: C.dig });
      t += G.text(333, f.y - 7, name + ' flip-flop', { size: 12.5, weight: 700, anchor: 'middle', color: C.muted });
      t += G.text(333, f.y + 84 + 15, rst, { size: 12, weight: 600, anchor: 'middle', color: C.muted });
      return { svg: t, f };
    };
    const join = (a, b) => G.wire([a, [182, a[1]], [182, b[1]], b]);
    // Idle: D = Idle·~Start + Done
    const a1 = G.gate('and', 120, 42);
    const o1 = G.gate('or', 204, 64);
    const fI = ffBlock(64, 'Idle', 'reset sets it to 1');
    s += inLab(a1.ins[0], 'Idle') + inLab(a1.ins[1], '~{Start}') + join(a1.out, o1.ins[0]);
    s += G.wire([[102, 88], [190, 88], [190, o1.ins[1][1]], o1.ins[1]]) + FB.name(97, 92.6, 'Done', { anchor: 'end', size: 14, color: C.dig });
    s += G.wire([o1.out, fI.f.in[0]]) + a1.svg + o1.svg + fI.svg;
    // Test: D = Idle·Start + Test·~Eq
    const a2 = G.gate('and', 120, 194);
    const a3 = G.gate('and', 120, 250);
    const o2 = G.gate('or', 204, 222);
    const fT = ffBlock(222, 'Test', 'reset clears it');
    s += inLab(a2.ins[0], 'Idle') + inLab(a2.ins[1], 'Start') + inLab(a3.ins[0], 'Test') + inLab(a3.ins[1], '~{Eq}');
    s += join(a2.out, o2.ins[0]) + join(a3.out, o2.ins[1]);
    s += G.dot(172, a2.out[1]) + G.wire([[172, a2.out[1]], [172, 164], [196, 164]]) + G.head(204, 164, 0, { color: C.wire, head: 9 }) + G.text(210, 168.6, 'LoadAB', { size: 13, weight: 700, color: C.acc });
    s += G.wire([o2.out, fT.f.in[0]]) + a2.svg + a3.svg + o2.svg + fT.svg;
    // Done: D = Test·Eq
    const a4 = G.gate('and', 120, 372);
    const fD = ffBlock(372, 'Done', 'reset clears it');
    s += inLab(a4.ins[0], 'Test') + inLab(a4.ins[1], 'Eq') + G.wire([a4.out, fD.f.in[0]]) + a4.svg + fD.svg;
    // outputs
    s += G.line(462, 16, 462, 446, { color: C.line, width: 1 });
    s += X.title(600, 26, 'Outputs');
    s += G.text(486, 58, 'Ready: the output of the Idle flip-flop', { size: 12.5, weight: 600, color: C.muted });
    s += G.text(486, 78, 'Done: the output of the Done flip-flop', { size: 12.5, weight: 600, color: C.muted });
    s += G.text(486, 98, 'LoadAB: tapped from the gate Idle·Start', { size: 12.5, weight: 600, color: C.muted });
    const a5 = G.gate('and', 556, 222, { n: 3, h: 60 });
    const a6 = G.gate('and', 556, 346, { n: 3, h: 60 });
    s += inLab(a5.ins[0], 'Test') + inLab(a5.ins[1], '~{Eq}') + inLab(a5.ins[2], 'Gt') + G.wire([a5.out, [a5.out[0] + 20, a5.out[1]]]) + G.head(a5.out[0] + 28, a5.out[1], 0, { color: C.wire, head: 9 }) + G.text(a5.out[0] + 34, a5.out[1] + 4.6, 'SubA', { size: 13, weight: 700, color: C.acc });
    s += inLab(a6.ins[0], 'Test') + inLab(a6.ins[1], '~{Eq}') + inLab(a6.ins[2], '~{Gt}') + G.wire([a6.out, [a6.out[0] + 20, a6.out[1]]]) + G.head(a6.out[0] + 28, a6.out[1], 0, { color: C.wire, head: 9 }) + G.text(a6.out[0] + 34, a6.out[1] + 4.6, 'SubB', { size: 13, weight: 700, color: C.acc });
    s += a5.svg + a6.svg;
    return X.fig(740, 462, 'One-hot implementation of the GCD controller: three D flip-flops Idle, Test and Done; an AND gate of Idle and NOT Start joined by an OR gate with Done drives the Idle flip-flop; AND gates of Idle with Start and of Test with NOT Eq joined by an OR gate drive the Test flip-flop; an AND gate of Test and Eq drives the Done flip-flop; three-input AND gates give SubA and SubB', s);
  }

  /** Binary against one-hot codes for the three states of the GCD controller. */
  function binaryOneHotSvg(narrow) {
    const names = ['Idle', 'Test', 'Done'];
    const panel = (hot) => {
      const codes = names.map((nm, k) => (hot ? F.bin(4 >> k, 3) : F.bin(k, 2)));
      const heads = hot ? names : ['Q_1', 'Q_0'];
      const cw = hot ? 46 : 40;
      const x0 = 62;
      let s = '';
      heads.forEach((h, i) => (s += X.sig(x0 + i * cw + cw / 2, 20, h, { anchor: 'middle', size: hot ? 13.5 : 14, color: C.muted })));
      names.forEach((nm, k) => {
        const y = 30 + k * 38;
        s += G.text(x0 - 12, y + 21, nm, { size: 13.5, weight: 700, anchor: 'end' });
        s += FB.cells(x0, y, codes[k].split(''), { w: cw, h: 32, size: 15, tint: (i, v) => (hot && v === '1' ? C.acc : null) }).svg;
      });
      const tx = x0 + heads.length * cw + 18;
      const lines = hot
        ? ['3 flip-flops, one per state', '“in Test” is the Q of the', 'Test flip-flop: a wire', '20 states: 20 flip-flops']
        : ['2 flip-flops', '“in Test” must be decoded', 'from the code: a gate', '20 states: 5 flip-flops'];
      lines.forEach((t, i) => (s += G.text(tx, 46 + i * 20 + (i === 3 ? 10 : 0), t, { size: 12.5, weight: i === 0 ? 700 : 600, color: i === 0 ? C.ink : C.muted })));
      return s;
    };
    return X.panels(
      [{ title: 'Binary code', svg: panel(false), w: 328, h: 150 }, { title: 'One-hot code', color: C.acc, svg: panel(true), w: 386, h: 150 }],
      'The three states of the GCD controller with a binary code (00, 01, 10 in two flip-flops) and with a one-hot code (100, 010, 001 in three flip-flops, one per state)',
      { gap: 12, pad: 4, stack: narrow, valign: 'top' }
    );
  }

  const VERILOG = `module gcd (
  input  wire       clk, reset, start,
  input  wire [5:0] a_in, b_in,
  output wire       ready, done,
  output reg  [5:0] a, b
);
  localparam IDLE = 2'd0, TEST = 2'd1, DONE = 2'd2;
  reg [1:0] state;

  assign ready = (state == IDLE);       // Moore outputs: state boxes
  assign done  = (state == DONE);

  always @(posedge clk) begin           // one ASM block per clock cycle
    if (reset) state <= IDLE;
    else case (state)
      IDLE: if (start) begin             // decision box
              a <= a_in;  b <= b_in;     // conditional box (LoadAB)
              state <= TEST;
            end
      TEST: if (a == b)     state <= DONE;
            else if (a > b) a <= a - b;  // conditional box (SubA)
            else            b <= b - a;  // conditional box (SubB)
      default: state <= IDLE;            // DONE (and any unused code)
    endcase
  end
endmodule`;

  EL.lesson({
    id: 'asm-charts',
    subcategory: 'state-machines',
    title: 'ASM charts',
    summary: 'Algorithmic state machine charts: state, decision and conditional output boxes, why one ASM block is one clock cycle, Moore and Mealy outputs on a chart, translating between state diagrams and ASM charts, ASMD charts with register transfers that drive a datapath, and a one-hot implementation built box by box.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Name the three elements of an ASM chart and say what each one means',
      'Explain why one ASM block takes exactly one clock cycle and read the timing of a chart',
      'Show Moore and Mealy outputs on an ASM chart and translate between ASM charts and state diagrams',
      'Read an ASMD chart with register transfers and explain how the controller and the datapath work together',
      'Implement an ASM chart with one flip-flop per state, box by box',
    ],
    references: [
      { book: 'brown', where: 'Chapter 6, section 6.10 Algorithmic State Machine (ASM) Charts; Chapter 7, section 7.3 A Bit-Counting Circuit (ASMD charts)' },
      { book: 'mano', where: 'Chapter 4, section 4-6 State-Machine Diagrams and Applications' },
      { book: 'hwang', where: 'Chapter 7, section 7.2 State Diagrams; Chapter 10, sections Constructing the Control Unit, Generating Status Signals and ASM Charts and State Action Tables' },
    ],
    tags: ['ASM chart', 'ASMD chart', 'algorithmic state machine', 'datapath', 'controller', 'register transfer', 'one-hot'],
    blocks: [
      {
        type: 'text',
        md:
          'State diagrams are perfect for a handful of states and one or two inputs. Real controllers test many inputs, but usually only one or two of them in each state, and they do things to registers: “load A”, “subtract B from A”, “count up”. Writing every input combination on every arrow becomes unreadable.\n\n' +
          'An [[ASM chart|ASM chart]] (algorithmic state machine chart) describes the same machine as a **flowchart**: one box per state, diamonds for the tests, and the actions written where they happen. It reads like an algorithm — but with one strict rule about timing that makes it a precise hardware description.',
      },
      { type: 'text', md: '## Three kinds of box' },
      {
        type: 'figure',
        svg: elementsSvg(false),
        svgNarrow: elementsSvg(true),
        caption: 'The elements of an ASM chart. The state name is written outside the state box at the top left, its code at the top right.',
      },
      {
        type: 'text',
        md:
          '* A [[State box|state box]] (rectangle) is one state. Inside it are the outputs that are 1 while the machine is in that state — **Moore outputs**. Outputs not written are 0.\n' +
          '* A [[Decision box|decision box]] (diamond) tests an input or a status signal and has one exit for each result, usually 1 and 0. Several decision boxes may follow each other to test several conditions.\n' +
          '* A [[Conditional output box|conditional output box]] (rounded ends) sits on an exit path of a decision box. Its outputs are 1 only when the machine is in that state **and** the conditions lead along that path — **Mealy outputs**.',
      },
      { type: 'text', md: '## One ASM block = one clock cycle' },
      {
        type: 'text',
        md:
          'An [[ASM block|ASM block]] is one state box plus every decision and conditional output box you can reach from it before arriving at the next state box. The rule that turns a flowchart into hardware:\n\n' +
          '> **Everything inside one ASM block happens in the same clock cycle.**\n\n' +
          'The decision boxes are not steps executed one after another — they are combinational logic that looks at the inputs all the time during the cycle. The exit path the inputs select when the clock edge comes decides the next state. The diamonds take no time of their own.',
      },
      {
        type: 'figure',
        svg: blockTimingSvg(),
        caption: 'One ASM block and its timing. The Moore output M is 1 for the whole cycle spent in S1. The conditional output C follows x during that cycle: it switches on when x rises, before any clock edge. At the edge that ends the block x = 1, so the next state is S2.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'An ASM block containing three decision boxes in a row needs three clock cycles to be completed.',
          answer: false,
          explain: 'All decision boxes of a block are evaluated together by combinational logic in **one** clock cycle. Only the step from one state box to the next takes a clock edge.',
        },
      },
      { type: 'text', md: '## From state diagram to ASM chart' },
      {
        type: 'text',
        md:
          'Converting a state diagram is mechanical:\n\n' +
          '1. Every state becomes a state box, with its Moore outputs written inside.\n' +
          '2. The arrows leaving a state become a tree of decision boxes that sorts the input combinations into the exits.\n' +
          '3. A Mealy output written on an arrow becomes a conditional output box on that exit path.\n' +
          '4. Each exit path ends at the state box of the target state.',
      },
      {
        type: 'figure',
        svg: diagramChartSvg(false),
        svgNarrow: diagramChartSvg(true),
        caption: 'The Mealy edge detector of the first lesson, translated. State Low (blue) becomes a state box. Its two arrows become the exits of one decision box: x = 0 leads back to Low (orange), x = 1 leads to High (green), and the output z of that arrow becomes a conditional output box on the way.',
      },
      {
        type: 'text',
        md:
          'Here is the rising-edge detector from the first lesson both ways. The Moore chart needs the extra state box *Rise* to hold the output; the Mealy chart puts z in a conditional box on the path Low → High.',
      },
      {
        type: 'figure',
        svg: edgeAsmSvg(false),
        svgNarrow: edgeAsmSvg(true),
        caption: 'The rising-edge detector as ASM charts. Moore: z is written in the state box Rise. Mealy: z is in a conditional output box, so it is 1 in state Low while x = 1.',
      },
      {
        type: 'example',
        title: 'The crosswalk controller as an ASM chart',
        problem: 'Draw the crosswalk controller of the previous lesson (states Go, Slow, Walk, Clear; inputs B and T; outputs G, Y, R, W) as an ASM chart, with the Gray codes chosen there.',
        figure: {
          svg: crossingDiagramSvg(),
          caption: 'The state diagram to translate. The outputs are written in the states, the Gray codes (blue) beside them; “–” marks a transition taken whatever the inputs are.',
        },
        solved: {
          svg: crossingAsmSvg(),
          caption: 'ASM chart of the crosswalk controller. State boxes carry the Moore outputs; the two decision boxes test the button B and the walk timer T.',
        },
        steps: [
          'Four state boxes: Go with G, Slow with Y, Walk with R and W, Clear with R. Codes 00, 01, 11, 10 go at the top right.',
          'Go tests only B: one decision box. Exit 0 returns to Go, exit 1 goes to Slow.',
          'Slow has no condition: its only exit goes straight to Walk. The same for Clear → Go.',
          'Walk tests only T: exit 0 returns to Walk, exit 1 goes to Clear.',
          'All outputs belong to states, so there are no conditional output boxes — a Moore machine.',
        ],
        answer: 'The chart shown with this answer. Notice how little there is to write: each state tests only the one input it cares about, where the state diagram would need every combination of B and T on every arrow for a complete specification.',
      },
      { type: 'text', md: '## ASMD charts: a controller with a datapath' },
      {
        type: 'text',
        md:
          'Many digital systems are split into two parts. The [[Datapath|datapath]] holds the data in [[Register|registers]] and processes it with adders, comparators and multiplexers. The **controller** is a state machine that decides, cycle by cycle, what the datapath does. It sends **control signals** (load this register, select that input) and receives **status signals** (are the two numbers equal?).\n\n' +
          'An **ASMD chart** (ASM with datapath) writes the actions as **register transfers** such as $A \\leftarrow A - B$ instead of control-signal names. A register transfer in a box means: *at the clock edge that ends this ASM block, load A with A − B*. Until that edge, A keeps its old value — so every decision in the same block still sees the old A.',
      },
      {
        type: 'text',
        md:
          '**Example: greatest common divisor.** If two positive whole numbers differ, subtracting the smaller from the larger does not change their greatest common divisor. Repeat until they are equal — that value is the GCD. A machine with three states does it:\n\n' +
          '* **Idle** — output *Ready*. When *Start* = 1, load $A \\leftarrow A_{in}$ and $B \\leftarrow B_{in}$ and go to Test.\n' +
          '* **Test** — if $A = B$, go to Done. Otherwise subtract: $A \\leftarrow A - B$ if $A > B$, else $B \\leftarrow B - A$, and stay in Test.\n' +
          '* **Done** — output *Done* for one cycle, then back to Idle. The result is in A (and in B).',
      },
      {
        type: 'figure',
        svg: gcdChartSvg(),
        caption: 'ASMD chart of the GCD machine. The register transfers are written in conditional boxes because they depend on Start or on the comparison. The codes are one-hot: one bit per state.',
      },
      {
        type: 'figure',
        svg: datapathSvg(),
        caption: 'The controller drives the datapath with the control signals LoadAB, SubA and SubB (blue) and reads the status signals Eq (A = B) and Gt (A > B) from the comparator (green). Each register loads either the external input or the difference, chosen by a multiplexer.',
      },
      {
        type: 'sim',
        id: 'asm-chart-runner',
        params: { a: 12, b: 18 },
        caption: 'The GCD ASMD chart running. The token walks one ASM block per clock cycle, the conditional output boxes it passes light up, and the registers change at the edge that ends the block. Beside the chart: the datapath with its comparator, and the three one-hot flip-flops of the controller.',
      },
      {
        type: 'example',
        title: 'GCD of 12 and 18, cycle by cycle',
        problem: 'The machine is in Idle and Start = 1 with $A_{in} = 12$, $B_{in} = 18$. List the state and the register values in every cycle until Done.',
        steps: [
          'Cycle 1, **Idle**: Start = 1, so the LoadAB path is taken. At the edge: A = 12, B = 18, next state Test.',
          'Cycle 2, **Test**: A = 12, B = 18. A ≠ B and A < B, so the path through B ← B − A is taken. At the edge: B = 6.',
          'Cycle 3, **Test**: A = 12, B = 6. A > B, so A ← A − B. At the edge: A = 6.',
          'Cycle 4, **Test**: A = 6, B = 6. A = B, so the next state is Done; no register changes.',
          'Cycle 5, **Done**: output Done = 1. At the edge the machine returns to Idle.',
        ],
        answer: 'GCD(12, 18) = 6, found after three cycles in Test (five cycles from Idle to Done).',
        solved: {
          svg: gcdTimingSvg(),
          caption: 'The five cycles as a timing diagram. A control signal is 1 during the cycle in which its path is taken; the register it loads changes only at the clock edge that ends that cycle (new values in blue), so the tests of that cycle still see the old values.',
        },
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'The GCD machine starts with A = 21 and B = 6. How many clock cycles does it spend in state Test?',
          answer: 5,
          tolerance: 0,
          explain: 'Test cycles: (21, 6) → A = 15; (15, 6) → A = 9; (9, 6) → A = 3; (3, 6) → B = 3; (3, 3) → Done. That is **5** cycles, and the GCD is 3.',
        },
      },
      { type: 'text', md: '## One-hot implementation, box by box' },
      {
        type: 'text',
        md:
          'An ASM chart can be turned into gates without any state table at all if you give the controller **one flip-flop per state** — exactly one flip-flop is 1 at any time (a [[One-hot encoding|one-hot]] code; see [state assignment](#lesson-state-minimisation) for the trade-offs). Then each element of the chart has its own piece of hardware:\n\n' +
          '* **State box** → one D flip-flop. Its Q output *is* the state signal, and its Moore outputs are wired directly to it.\n' +
          '* **Decision box** → splits a path into two: an AND gate with the condition and an AND gate with its complement.\n' +
          '* **Paths joining** before a state box → an OR gate in front of that flip-flop’s D input.\n' +
          '* **Conditional output box** → the signal of the path that passes through it: an AND of the state and all conditions on the way.\n\n' +
          'So the D input of each flip-flop is the OR of all paths that **enter** its state box:',
      },
      {
        type: 'figure',
        svg: elementHardwareSvg(false),
        svgNarrow: elementHardwareSvg(true),
        caption: 'Chart element above, its hardware below. “Path” is the signal that is 1 when the machine is on that path of the chart: at a state box it is the flip-flop output, after a decision box it is the output of one of the two AND gates.',
      },
      {
        type: 'formula',
        tex: R`D_{Idle} = Idle\cdot\overline{Start} + Done \qquad D_{Test} = Idle\cdot Start + Test\cdot\overline{Eq} \qquad D_{Done} = Test\cdot Eq`,
        caption: 'One-hot next-state equations of the GCD controller, read straight off the chart',
        where: [
          ['Idle, Test, Done', 'outputs of the three state flip-flops (exactly one is 1)'],
          ['Start', 'external input'],
          ['Eq, Gt', 'status signals from the comparator: A = B and A > B'],
        ],
      },
      {
        type: 'formula',
        tex: R`LoadAB = Idle\cdot Start \qquad SubA = Test\cdot\overline{Eq}\cdot Gt \qquad SubB = Test\cdot\overline{Eq}\cdot\overline{Gt}`,
        caption: 'Control signals from the conditional output boxes; Ready = Idle and Done = Done come from the state boxes',
      },
      {
        type: 'figure',
        svg: oneHotSvg(),
        caption: 'The GCD controller built one-hot: one D flip-flop per state box, AND gates for the decision paths, OR gates where paths join. At reset the Idle flip-flop is set and the others are cleared. Signal names at gate inputs stand for wires to the flip-flop outputs and status signals.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'Why FPGA tools like one-hot',
        md: 'One-hot costs more flip-flops — 3 instead of 2 here, 20 instead of 5 for a 20-state controller — but the logic in front of each flip-flop is small and fast, and adding a state never forces you to redesign the others. An [[FPGA]] has a flip-flop after every small lookup table, so flip-flops are cheap there, and synthesis tools often choose one-hot codes for state machines on their own.',
      },
      {
        type: 'figure',
        svg: binaryOneHotSvg(false),
        svgNarrow: binaryOneHotSvg(true),
        caption: 'The same three states with both codes. One-hot spends a flip-flop on every state and gets each state signal for nothing; a binary code saves flip-flops and pays with decoding logic.',
      },
      {
        type: 'text',
        md: 'In a hardware description language the ASM chart translates almost line by line: one `case` branch per ASM block, an `if` for every decision box, and register assignments for the conditional boxes. All assignments in the clocked block take effect together at the clock edge — the same rule as for an ASM block.',
      },
      {
        type: 'code',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            'use ieee.numeric_std.all;\n' +
            '\n' +
            'entity gcd is\n' +
            '  port (\n' +
            '    clk, reset, start : in  std_logic;\n' +
            '    a_in, b_in        : in  unsigned(5 downto 0);\n' +
            '    ready, done       : out std_logic;\n' +
            '    a, b              : out unsigned(5 downto 0)\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of gcd is\n' +
            '  type state_t is (S_IDLE, S_TEST, S_DONE);\n' +
            '  signal state  : state_t := S_IDLE;\n' +
            '  signal ra, rb : unsigned(5 downto 0);\n' +
            'begin\n' +
            '  ready <= \'1\' when state = S_IDLE else \'0\';  -- Moore outputs:\n' +
            '  done  <= \'1\' when state = S_DONE else \'0\';  -- state boxes\n' +
            '  a <= ra;\n' +
            '  b <= rb;\n' +
            '\n' +
            '  process (clk)              -- one ASM block per clock cycle\n' +
            '  begin\n' +
            '    if rising_edge(clk) then\n' +
            '      if reset = \'1\' then\n' +
            '        state <= S_IDLE;\n' +
            '      else\n' +
            '        case state is\n' +
            '          when S_IDLE =>\n' +
            '            if start = \'1\' then          -- decision box\n' +
            '              ra <= a_in;  rb <= b_in;   -- conditional box (LoadAB)\n' +
            '              state <= S_TEST;\n' +
            '            end if;\n' +
            '          when S_TEST =>\n' +
            '            if ra = rb then\n' +
            '              state <= S_DONE;\n' +
            '            elsif ra > rb then\n' +
            '              ra <= ra - rb;             -- conditional box (SubA)\n' +
            '            else\n' +
            '              rb <= rb - ra;             -- conditional box (SubB)\n' +
            '            end if;\n' +
            '          when S_DONE =>\n' +
            '            state <= S_IDLE;\n' +
            '        end case;\n' +
            '      end if;\n' +
            '    end if;\n' +
            '  end process;\n' +
            'end architecture;' },
          { lang: 'verilog', code: VERILOG },
        ],
        caption: 'The GCD machine in VHDL and in Verilog. Compare each branch of the case statement with an ASM block of the chart.',
      },
      {
        type: 'compare',
        items: [
          { title: 'State diagram', md: '* Compact for few states and inputs\n* Every arrow lists its input combination\n* Shows the structure (loops, rings) at a glance\n* Outputs only as state or arrow labels' },
          { title: 'ASM chart', md: '* Scales to many inputs: each state tests only what it needs\n* Reads like the algorithm the hardware performs\n* Exact timing: one ASM block = one clock cycle\n* ASMD form shows register transfers for a datapath' },
        ],
      },
      {
        type: 'keypoints',
        items: [
          'ASM charts use **state boxes** (Moore outputs), **decision boxes** (tests) and **conditional output boxes** (Mealy outputs on a path).',
          'An **ASM block** = one state box plus everything reachable before the next state box. All of it happens in **one clock cycle**; the exit path at the clock edge picks the next state.',
          'State diagram → ASM chart: states → state boxes, arrows → decision trees, outputs on arrows → conditional boxes.',
          R`An **ASMD chart** writes register transfers such as $A \leftarrow A - B$. They take effect at the edge that ends the block, so decisions in the same block still see the old values. The controller drives the **datapath** with control signals and reads its status signals.`,
          'One-hot, box by box: one D flip-flop per state box; the D input is the OR of all paths entering the box; each path is an AND of the source state and the conditions on it.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Where are the Moore outputs of a state written in an ASM chart?',
        choices: ['Inside its state box', 'In a decision box', 'In a conditional output box', 'On the arrows leaving the state'],
        answer: 0,
        explain: 'Moore outputs depend only on the state, so they belong in the **state box**. Conditional output boxes hold the Mealy outputs.',
      },
      {
        type: 'mcq',
        q: 'What does a conditional output box mean?',
        choices: [
          'Its outputs are 1 only in that state and only when the path through the box is taken',
          'Its outputs are 1 during the next clock cycle',
          'Its outputs are 1 whenever the input tested before it is 1, in any state',
          'It adds one clock cycle of delay to the path',
        ],
        answer: 0,
        explain: 'A conditional output depends on the state **and** the conditions on the path — a Mealy output. It takes no extra clock cycle.',
      },
      {
        type: 'tf',
        q: 'A register transfer A ← A − B written in an ASM block changes A at the clock edge that ends the block, not at the moment the box is reached.',
        answer: true,
        explain: 'All register transfers of a block happen together at the edge that ends it. Decisions in the same block therefore use the old value of A.',
      },
      {
        type: 'numeric',
        q: 'The GCD machine of the lesson loads A = 15 and B = 9. How many clock cycles does it spend in state Test?',
        answer: 4,
        tolerance: 0,
        explain: '(15, 9) → A = 6; (6, 9) → B = 3; (6, 3) → A = 3; (3, 3) → Done: **4** cycles, GCD = 3.',
      },
      {
        type: 'mcq',
        q: 'The GCD machine is in Test with A = 9 and B = 6. What happens at the next clock edge?',
        choices: ['A becomes 3 and the machine stays in Test', 'B becomes 3 and the machine stays in Test', 'The machine goes to Done', 'A becomes 3 and the machine goes to Done'],
        answer: 0,
        explain: 'A ≠ B and A > B, so the path through A ← A − B is taken: A = 9 − 6 = **3**, and the path leads back to Test. Equality is tested again in the next cycle.',
      },
      {
        type: 'match',
        q: 'Match each ASM chart element with its hardware in a one-hot implementation.',
        pairs: [
          ['State box', 'One D flip-flop'],
          ['Decision box', 'Two AND gates: one with the condition, one with its complement'],
          ['Paths joining before a state box', 'An OR gate at that flip-flop’s D input'],
          ['Conditional output box', 'AND of the state and the conditions on its path'],
        ],
        explain: 'This is why one-hot designs can be built straight from the chart without a state table.',
      },
      {
        type: 'numeric',
        q: 'A controller’s ASM chart has 9 state boxes. How many flip-flops does a one-hot implementation use?',
        answer: 9,
        tolerance: 0,
        explain: 'One flip-flop per state box: **9**. A binary code would need only 4, but more complex next-state logic.',
      },
      {
        type: 'multi',
        q: 'Which statements about controllers and datapaths are true? Select all that apply.',
        choices: [
          'The controller sends control signals such as “load register A” to the datapath',
          'The datapath sends status signals such as A = B back to the controller',
          'The datapath decides which state the controller goes to next',
          'Registers, adders and comparators belong to the datapath',
        ],
        answer: [0, 1, 3],
        explain: 'The datapath only reports status; the **controller** chooses the next state using those status signals.',
      },
      {
        type: 'order',
        q: 'Put the events of one clock cycle of an ASM chart in order.',
        items: [
          'A clock edge makes a new state box the present state',
          'The decision boxes select an exit path from the current inputs and status',
          'The conditional outputs on that path become 1',
          'At the next clock edge the register transfers happen and the next state is loaded',
        ],
        explain: 'Within the cycle everything is combinational; the edges at the start and end are the only moments when state and registers change.',
      },
      { type: 'gen', exercise: 'asm-chart-trace' },
    ],
  });
})();
