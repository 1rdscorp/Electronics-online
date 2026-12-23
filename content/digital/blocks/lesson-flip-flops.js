/* Sequential logic — lesson: Edge-triggered flip-flops */
(function () {
  'use strict';
  const R = String.raw;

  const F = EL.blocksFigs;
  const S = F.S;
  const C = F.C;
  const CLKCOL = C.ink;
  // rising edges at t = 1, 2, … n, high for half a period
  const clk = (n) => F.clock(n, { t0: 1 });

  /* The +1 loop of the opening text around a transparent latch and around a flip-flop. */
  function raceSvg() {
    const W = 740, H = 290;
    let s = '';
    s += F.title(185, 26, 'Around a latch: the count races') + F.title(555, 26, 'Around a flip-flop: one step per edge');
    s += F.divider(370, 14, 370, H - 14);
    const ev = [[0, 0], [1, 1], [2.6, 0], [4, 1], [5.6, 0]];
    const panel = (x0, ffMode) => {
      const b = F.ff(x0 + 96, 52, { w: 70, h: 66, qn: false, edge: ffMode, en: '', clk: ffMode ? 'CLK' : false, color: ffMode ? C.acc : C.ink });
      s += F.box(x0 + 222, b.q[1] - 18, 56, 36, { rx: 5 }) + S.text(x0 + 250, b.q[1] + 5.5, '+1', { size: 15, weight: 700, mono: true, anchor: 'middle', raw: true });
      s += S.wire([b.q, [x0 + 222, b.q[1]]]) + S.wire([[x0 + 278, b.q[1]], [x0 + 304, b.q[1]], [x0 + 304, 40], [x0 + 62, 40], [x0 + 62, b.in[0][1]], b.in[0]]);
      s += S.head(x0 + 180, 40, Math.PI, { color: C.wire, head: 8 });
      s += b.svg;
      if (!ffMode) s += F.name(b.clk[0] - 6, b.clk[1] + 5, 'EN', { anchor: 'end', color: C.ana });
      s += F.note(x0 + 131, 136, ffMode ? 'flip-flop' : 'D latch', { size: 12.5 });
      const vals = ffMode ? [[0, 1.1, '0'], [1.1, 4.1, '1'], [4.1, 6, '2']] : [[0, 1.1, '0'], [1.1, 1.6, '1'], [1.6, 2.1, '2'], [2.1, 4.1, '3'], [4.1, 4.6, '4'], [4.6, 5.1, '5'], [5.1, 6, '6']];
      const rows = [
        { name: ffMode ? 'CLK' : 'EN', ev, color: ffMode ? CLKCOL : C.ana },
        { name: '', bus: vals.map((v) => [v[0], v[1], v[2], { fill: C.acc, opacity: 0.14, color: C.acc, stroke: C.acc }]), h: 38 },
      ];
      const tm = F.timing(x0 + 78, 160, rows, { sw: 45, T: 6 });
      if (ffMode) s += tm.guide(1, 0, 1) + tm.guide(4, 0, 1);
      else s += tm.band(1, 2.6, { color: C.ana, opacity: 0.1 }) + tm.band(4, 5.6, { color: C.ana, opacity: 0.1 });
      s += tm.svg;
      if (ffMode) s += tm.edge(0, 1) + tm.edge(0, 4);
      s += F.note(x0 + 66, tm.mid(1) + 4.5, 'count', { size: 12.5, anchor: 'end' });
      s += F.t(x0 + 185, 264, ffMode ? 'exactly one step for every rising edge' : 'three steps per pulse: as many as the delays allow', { size: 12.5, anchor: 'middle', color: ffMode ? C.acc : C.bad });
    };
    panel(0, false);
    panel(370, true);
    return F.fig(W, H, 'A stored number goes through a plus-one circuit and back to the input of its storage element. Around a transparent D latch the number runs from 0 to 3 during one enable pulse and on to 6 during the next. Around an edge-triggered flip-flop it goes up by exactly one at each rising clock edge.', s);
  }

  /* Symbols: positive-edge D, negative-edge D with preset and clear, JK and T flip-flops. */
  function symbolsSvg() {
    const W = 740, H = 226;
    let s = '';
    const items = [
      [{ ins: ['D'] }, 'D, rising edge', ''],
      [{ ins: ['D'], neg: true, pre: true, clr: true }, 'D, falling edge,', 'preset and clear'],
      [{ ins: ['J', 'K'] }, 'JK, rising edge', ''],
      [{ ins: ['T'] }, 'T, rising edge', ''],
    ];
    items.forEach(([o, l1, l2], i) => {
      const x = 74 + i * 178;
      const f = F.ff(x, 48, Object.assign({ w: 80, h: 100 }, o));
      s += f.svg;
      s += F.note(x + 40, 196, l1) + (l2 ? F.note(x + 40, 213, l2) : '');
    });
    return F.fig(W, H, 'Four flip-flop symbols: a D flip-flop triggered by the rising edge; a D flip-flop triggered by the falling edge, with a small circle at its clock input and active-low preset and clear inputs; a JK flip-flop; and a T flip-flop. Each has a triangle at the clock input and the outputs Q and its complement.', s);
  }

  /* A T flip-flop made from a D flip-flop and an XOR gate, and its output with T = 1: half the clock frequency. */
  function toggleSvg() {
    const W = 740, H = 236;
    let s = '';
    s += F.title(180, 26, 'T flip-flop from a D flip-flop') + F.title(560, 26, 'With T = 1: half the clock frequency');
    s += F.divider(372, 14, 372, H - 14);
    const f = F.ff(226, 66, { w: 76, h: 92 });
    const g = S.gate('xor', 118, f.in[0][1], { h: 38 });
    s += S.wire([g.out, f.in[0]]);
    s += S.wire([f.q, [346, f.q[1]]]) + S.dot(328, f.q[1]) + S.wire([[328, f.q[1]], [328, 46], [84, 46], [84, g.ins[0][1]], g.ins[0]]);
    s += S.wire([[70, g.ins[1][1]], g.ins[1]]) + F.name(62, g.ins[1][1] + 5, 'T', { anchor: 'end' });
    s += F.name(352, f.q[1] + 5, 'Q');
    s += g.svg + f.svg;
    s += S.fx(180, 204, 'D = T ⊕ Q', { size: 15, anchor: 'middle' });
    s += F.note(180, 222, 'T = 1 inverts Q on its way back to D', { size: 12.5 });
    const rows = [
      { name: 'CLK', ev: clk(5), color: CLKCOL },
      { name: 'Q', ev: [[0, 0], [1.06, 1], [2.06, 0], [3.06, 1], [4.06, 0], [5.06, 1]], color: C.dig, width: 2.8, h: 46 },
    ];
    const tm = F.timing(446, 76, rows, { sw: 48, T: 5.7 });
    for (let k = 1; k <= 5; k++) s += tm.guide(k, 0, 1, { color: C.line, dash: '3 4' });
    s += tm.svg;
    for (let k = 1; k <= 5; k++) s += tm.edge(0, k);
    s += F.dim(tm.X(1), tm.X(2), 62, 'one clock period', { color: C.muted, size: 12.5, anchor: 'start', dx: -22 });
    s += F.dim(tm.X(1), tm.X(3), 176, 'one period of Q: two clock periods', { color: C.acc, size: 12.5, below: true, anchor: 'start', dx: -48, dy: 3 });
    s += F.note(560, 222, 'Q changes once for every rising edge', { size: 12.5 });
    return F.fig(W, H, 'Left: a T flip-flop built from a D flip-flop: an XOR gate combines the input T with the output Q and feeds D. Right: with T at 1 the output Q changes at every rising clock edge, so one period of Q lasts two clock periods.', s);
  }

  /* The worked example: a JK flip-flop over five rising edges. */
  function jkEdgesSvg() {
    const W = 700, H = 264;
    let s = '';
    const act = ['set', 'hold', 'toggle', 'toggle', 'reset'];
    const q = [1, 1, 0, 1, 0];
    const tint = { set: C.good, reset: C.ana, toggle: C.acc };
    const rows = [
      { name: '', bus: act.map((a, i) => [i + 0.5, i + 1.5, a, { mono: false, size: 12.5, fill: tint[a] || C.panel, opacity: tint[a] ? 0.16 : 1, color: tint[a] || C.muted }]), h: 34 },
      { name: 'CLK', ev: clk(5), color: CLKCOL },
      { name: 'J', ev: [[0, 1], [1.5, 0], [2.5, 1], [4.5, 0]], color: C.good },
      { name: 'K', ev: [[0, 0], [2.5, 1]], color: C.ana },
      { name: 'Q', ev: [[0, 0], [1.06, 1], [3.06, 0], [4.06, 1], [5.06, 0]], color: C.dig, width: 2.8, h: 44 },
      { name: '', bus: q.map((v, i) => [i + 1, i + 2, String(v), { fill: 'none', stroke: 'none', color: C.dig, size: 15 }]), h: 26 },
    ];
    const tm = F.timing(110, 40, rows, { sw: 90, T: 6 });
    for (let k = 1; k <= 5; k++) s += tm.guide(k, 1, 4);
    s += tm.svg;
    for (let k = 1; k <= 5; k++) s += tm.edge(1, k) + F.note(tm.X(k), 30, 'edge ' + k, { size: 12 });
    s += F.note(98, tm.mid(5) + 4.5, 'Q after', { size: 12, anchor: 'end' }) + F.note(98, tm.mid(0) + 4.5, 'J, K say', { size: 12, anchor: 'end' });
    return F.fig(W, H, 'Timing diagram of the example with five rising clock edges. Before the edges J and K are 1 0, 0 0, 1 1, 1 1 and 0 1. Q starts at 0 and after the edges is 1, 1, 0, 1 and 0: it changes only just after an edge.', s);
  }

  /* The same reset request on an asynchronous clear and on a synchronous reset. */
  function resetsSvg() {
    const W = 730, H = 268;
    let s = '';
    const rows = [
      { name: 'CLK', ev: clk(5), color: CLKCOL },
      { name: 'reset', ev: [[0, 0], [2.3, 1], [3.4, 0]], color: C.warn },
      { name: '', ev: [[0, 0], [1.06, 1], [2.36, 0], [4.06, 1]], color: C.dig, width: 2.8, h: 54, amp: 22 },
      { name: '', ev: [[0, 0], [1.06, 1], [3.06, 0], [4.06, 1]], color: C.dig, width: 2.8, h: 54, amp: 22 },
    ];
    const tm = F.timing(156, 44, rows, { sw: 96, T: 5.8 });
    s += tm.band(2.3, 3.4, { i0: 1, i1: 1, color: C.warn, opacity: 0.12 });
    for (let k = 1; k <= 5; k++) s += tm.guide(k, 0, 3, { color: k === 3 ? C.acc : C.line, dash: k === 3 ? '4 4' : '3 4' });
    s += tm.guide(2.3, 1, 2, { color: C.warn });
    s += tm.svg;
    for (let k = 1; k <= 5; k++) s += tm.edge(0, k) + F.note(tm.X(k), 34, 'edge ' + k, { size: 12 });
    s += F.name(144, tm.mid(2) - 2, 'Q', { anchor: 'end', color: C.dig }) + F.note(144, tm.mid(2) + 15, 'asynchronous clear', { size: 12.5, anchor: 'end' });
    s += F.name(144, tm.mid(3) - 2, 'Q', { anchor: 'end', color: C.dig }) + F.note(144, tm.mid(3) + 15, 'synchronous reset', { size: 12.5, anchor: 'end' });
    s += F.t(tm.X(2.36) + 7, tm.lo(2) - 6, 'at once', { size: 12.5, weight: 700, color: C.warn });
    s += F.t(tm.X(3.06) + 7, tm.lo(3) - 6, 'at edge 3', { size: 12.5, weight: 700, color: C.acc });
    s += F.note(tm.X(2.9), 258, 'D = 1 all the time: without a reset Q would stay at 1 from edge 1 on', { size: 12.5 });
    return F.fig(W, H, 'Timing diagram of two flip-flops with D held at 1 and the same reset request, which begins between clock edges 2 and 3 and ends between edges 3 and 4. With an asynchronous clear Q falls as soon as the request begins. With a synchronous reset Q falls only at edge 3. Both return to 1 at edge 4.', s);
  }

  /* Setup time, hold time and clock-to-Q delay around one rising edge. */
  function setupHoldSvg() {
    const W = 700, H = 300;
    let s = '';
    const te = 5, tsu = 1.7, th = 0.8, tcq = 1.2;
    const rows = [
      { name: 'CLK', ev: [[0, 0], [te, 1]], color: CLKCOL, h: 56 },
      { name: 'D', ev: [[0, 0], [2.3, 1], [7.4, 0]], color: C.good, h: 78 },
      { name: 'Q', ev: [[0, 0], [te + tcq, 1]], color: C.dig, width: 2.8, h: 84 },
    ];
    const tm = F.timing(110, 40, rows, { sw: 56, T: 9.4, slope: 9, amp: 22 });
    const yd = tm.lo(1) + 16; // dimension line under D
    const yq = tm.hi(2) - 14; // dimension line above Q
    s += F.area(tm.X(te - tsu), tm.hi(1) - 8, tm.X(te + th) - tm.X(te - tsu), tm.lo(1) - tm.hi(1) + 16, C.bad, 0.1, 3);
    s += S.line(tm.X(te), 40, tm.X(te), yq + 6, { color: C.acc, width: 1.2, dash: '4 4', cap: 'butt' });
    s += S.line(tm.X(te - tsu), tm.hi(1) - 8, tm.X(te - tsu), yd + 5, { color: C.bad, width: 1.2, dash: '4 4', cap: 'butt' }) + S.line(tm.X(te + th), tm.hi(1) - 8, tm.X(te + th), yd + 5, { color: C.bad, width: 1.2, dash: '4 4', cap: 'butt' });
    s += S.line(tm.X(te + tcq), yq - 6, tm.X(te + tcq), tm.hi(2), { color: C.ana, width: 1.2, dash: '4 4', cap: 'butt' });
    s += tm.svg;
    s += F.t(tm.X(te), 32, 'the active edge', { size: 12.5, weight: 700, anchor: 'middle', color: C.acc });
    s += F.dim(tm.X(te - tsu), tm.X(te), yd, '', { color: C.bad }) + F.dim(tm.X(te), tm.X(te + th), yd, '', { color: C.bad });
    s += F.t(tm.X(te - tsu / 2), yd + 19, 't_{su}', { size: 14.5, weight: 700, anchor: 'middle', color: C.bad }) + F.t(tm.X(te + th / 2), yd + 19, 't_h', { size: 14.5, weight: 700, anchor: 'middle', color: C.bad });
    s += F.dim(tm.X(te), tm.X(te + tcq), yq, '', { color: C.ana });
    s += F.t(tm.X(te + tcq) + 8, yq + 5, 't_{cq}', { size: 14.5, weight: 700, color: C.ana });
    s += F.note(tm.X(2.3) - 8, tm.mid(1) + 4, 'early enough', { size: 12.5, anchor: 'end' }) + F.note(tm.X(7.4) + 10, tm.mid(1) + 4, 'late enough', { size: 12.5, anchor: 'start' });
    s += F.note(tm.X(te + tcq) + 14, tm.mid(2) + 5, 'Q shows the stored 1', { size: 12.5, anchor: 'start' });
    s += F.t(tm.X(4.7), H - 10, 'red band: D must not change from the setup time before the edge to the hold time after it', { size: 12.5, anchor: 'middle', color: C.bad });
    return F.fig(W, H, 'Timing diagram around one rising clock edge. D rises well before the edge and falls well after it; between the setup time before the edge and the hold time after it D must not change. Q takes the new value one clock-to-Q delay after the edge.', s);
  }

  /* The worked example as given: flip-flop, adder, flip-flop on one clock. */
  function pathSvg() {
    const W = 660, H = 190;
    let s = '';
    const a = F.ff(96, 40, { w: 66, h: 76, qn: false, clk: false });
    const b = F.ff(486, 40, { w: 66, h: 76, qn: false, clk: false });
    s += F.box(264, a.q[1] - 26, 120, 52, { rx: 6, color: C.ana }) + S.text(324, a.q[1] + 5, 'adder', { size: 14, weight: 700, anchor: 'middle', color: C.ana });
    s += S.wire([a.q, [264, a.q[1]]], { width: 2.6 }) + S.wire([[384, a.q[1]], b.in[0]], { width: 2.6 });
    s += S.wire([b.q, [b.q[0] + 22, b.q[1]]]) + S.wire([[a.in[0][0] - 22, a.in[0][1]], a.in[0]]);
    s += S.wire([[56, 146], [b.clk[0], 146], b.clk]) + S.wire([[a.clk[0], 146], a.clk]) + S.dot(a.clk[0], 146);
    s += F.name(48, 151, 'CLK', { anchor: 'end', color: C.muted });
    s += a.svg + b.svg;
    s += F.t(129, 30, 't_{cq} = 1 ns', { size: 14.5, weight: 700, anchor: 'middle', color: C.acc });
    s += F.t(324, 30, 't_{logic} = 6 ns', { size: 14.5, weight: 700, anchor: 'middle', color: C.ana });
    s += F.t(519, 30, 't_{su} = 1 ns', { size: 14.5, weight: 700, anchor: 'middle', color: C.good });
    s += F.note(330, 180, 'both flip-flops see the same clock edge', { size: 12.5 });
    return F.fig(W, H, 'A path between two flip-flops on the same clock. The first flip-flop has a clock-to-Q delay of 1 nanosecond, the adder between them has a worst-case delay of 6 nanoseconds, and the second flip-flop has a setup time of 1 nanosecond.', s);
  }

  /* The worked example solved: one clock period filled by the three delays. */
  function periodSvg() {
    const W = 660, H = 214;
    let s = '';
    const rows = [
      { name: 'CLK', ev: [[0, 0], [1, 1], [5, 0], [9, 1]], color: CLKCOL },
      { name: '', bus: [[1, 2, '1 ns', { mono: false, fill: C.acc, opacity: 0.16, color: C.acc, stroke: C.acc }], [2, 8, 'adder: 6 ns', { mono: false, fill: C.ana, opacity: 0.16, color: C.ana, stroke: C.ana }], [8, 9, '1 ns', { mono: false, fill: C.good, opacity: 0.16, color: C.good, stroke: C.good }]], h: 40 },
    ];
    const tm = F.timing(110, 62, rows, { sw: 50, T: 10 });
    s += tm.guide(1, 0, 1, { color: C.acc, dy0: -8 }) + tm.guide(9, 0, 1, { color: C.acc, dy0: -8 });
    s += tm.svg + tm.edge(0, 1) + tm.edge(0, 9);
    s += F.dim(tm.X(1), tm.X(9), 46, '', { color: C.acc });
    s += F.t(tm.X(5), 36, 'T_{clk} ≥ 1 + 6 + 1 = 8 ns', { size: 14.5, weight: 700, anchor: 'middle', color: C.acc });
    s += F.note(tm.X(1.5), 160, 'clock-to-Q', { size: 12.5 }) + F.note(tm.X(8.5), 160, 'setup', { size: 12.5 });
    s += F.note(tm.X(1), 178, 'launch edge', { size: 12 }) + F.note(tm.X(9), 178, 'capture edge', { size: 12 });
    s += F.t(tm.X(5), 204, 'f_{max} = 1 / 8 ns = 125 MHz', { size: 14.5, weight: 700, anchor: 'middle' });
    return F.fig(W, H, 'One clock period between a launch edge and a capture edge, filled by three delays in a row: 1 nanosecond of clock-to-Q delay, 6 nanoseconds of adder delay and 1 nanosecond of setup time. The period must be at least 8 nanoseconds, so the maximum frequency is 125 megahertz.', s);
  }

  /* A D latch and a D flip-flop on the same clock and the same data. */
  function latchVsFfSvg() {
    const W = 720, H = 284;
    let s = '';
    const rows = [
      { name: 'CLK', ev: clk(5), color: CLKCOL },
      { name: 'D', ev: [[0, 0], [0.6, 1], [1.3, 0], [1.7, 1], [2.7, 0], [3.2, 1], [3.35, 0], [3.8, 1], [4.6, 0]], color: C.good },
      { name: '', ev: [[0, 0], [1.06, 1], [1.36, 0], [2.06, 1], [3.06, 0], [3.26, 1], [3.41, 0], [4.06, 1], [5.06, 0]], color: C.ana, width: 2.8, h: 52 },
      { name: '', ev: [[0, 0], [1.06, 1], [3.06, 0], [4.06, 1], [5.06, 0]], color: C.dig, width: 2.8, h: 52 },
    ];
    const tm = F.timing(176, 40, rows, { sw: 90, T: 5.8 });
    for (let k = 1; k <= 5; k++) s += tm.band(k, k + 0.5, { i0: 0, i1: 2, color: C.ana, opacity: 0.1 }) + tm.guide(k, 0, 3, { color: C.acc });
    s += tm.svg;
    for (let k = 1; k <= 5; k++) s += tm.edge(0, k);
    s += F.name(164, tm.mid(2) - 2, 'Q', { anchor: 'end', color: C.ana }) + F.note(164, tm.mid(2) + 15, 'D latch', { size: 12.5, anchor: 'end' });
    s += F.name(164, tm.mid(3) - 2, 'Q', { anchor: 'end', color: C.dig }) + F.note(164, tm.mid(3) + 15, 'D flip-flop', { size: 12.5, anchor: 'end' });
    [1, 2].forEach((i) => (s += '<ellipse cx="' + (tm.X(3.3) + (i === 2 ? 5 : 0)) + '" cy="' + tm.mid(i) + '" rx="17" ry="17" style="fill:none;stroke:' + C.bad + ';stroke-width:1.8"/>'));
    s += F.note(tm.X(2.9), 254, 'shaded: CLK = 1, the latch is transparent · dashed: the rising edges, where the flip-flop samples D', { size: 12.5 });
    s += F.t(tm.X(2.9), 273, 'circled: a glitch on D goes straight through the latch and never reaches the flip-flop output', { size: 12.5, anchor: 'middle', color: C.bad });
    return F.fig(W, H, 'Timing diagram of a D latch and a D flip-flop on the same clock and the same data. While the clock is 1 the latch output follows every change of D, including a short glitch. The flip-flop output changes only just after a rising edge, to the value D has at that edge.', s);
  }

  /* The other datasheet times: clock pulse widths, clear pulse width, recovery time. */
  function datasheetSvg() {
    const W = 700, H = 268;
    let s = '';
    const rows = [
      { name: 'CLK', ev: [[0, 0], [1, 1], [2, 0], [3, 1], [4, 0], [5.4, 1], [6.4, 0]], color: CLKCOL, h: 62 },
      { name: '~CLR', ev: [[0, 1], [3.5, 0], [4.5, 1]], color: C.warn, h: 68 },
      { name: 'Q', ev: [[0, 0], [1.08, 1], [3.6, 0], [5.48, 1]], color: C.dig, width: 2.8, h: 50 },
    ];
    const tm = F.timing(110, 44, rows, { sw: 78, T: 7.2, slope: 7, amp: 20 });
    s += tm.guide(1, 0, 0, { dy0: -16 }) + tm.guide(2, 0, 0, { dy0: -16 }) + tm.guide(3, 0, 0, { dy0: -16 });
    s += tm.guide(3.5, 1, 1, { dy1: 8 }) + tm.guide(4.5, 1, 1, { dy1: 8 }) + tm.guide(5.4, 0, 2, { dy1: 0, color: C.acc });
    s += tm.svg + tm.edge(0, 1) + tm.edge(0, 3) + tm.edge(0, 5.4);
    const y0 = 50;
    s += F.dim(tm.X(1), tm.X(2), y0, '', { color: C.ana }) + F.dim(tm.X(2), tm.X(3), y0, '', { color: C.ana });
    s += F.t(tm.X(1.5), y0 - 8, 't_{W(H)}', { size: 14.5, weight: 700, anchor: 'middle', color: C.ana }) + F.t(tm.X(2.5), y0 - 8, 't_{W(L)}', { size: 14.5, weight: 700, anchor: 'middle', color: C.ana });
    const y1 = tm.lo(1) + 16;
    s += F.dim(tm.X(3.5), tm.X(4.5), y1, '', { color: C.warn }) + F.dim(tm.X(4.5), tm.X(5.4), y1, '', { color: C.acc });
    s += F.t(tm.X(4), y1 + 19, 't_{W(CLR)}', { size: 14.5, weight: 700, anchor: 'middle', color: C.warn }) + F.t(tm.X(4.95), y1 + 19, 't_{rec}', { size: 14.5, weight: 700, anchor: 'middle', color: C.acc });
    s += F.note(tm.X(1.5), tm.lo(0) + 16, 'clock high', { size: 12.5 }) + F.note(tm.X(2.5), tm.lo(0) + 16, 'clock low', { size: 12.5 });
    s += F.note(tm.X(5.4), 258, 'the first edge that counts again', { size: 12.5 });
    return F.fig(W, H, 'Timing diagram with the clock, an active-low clear and the output Q. Marked are the minimum time the clock stays high and stays low, the minimum width of the clear pulse, and the recovery time from the end of the clear pulse to the next rising clock edge.', s);
  }

  /* Three everyday jobs: divide by two, a register, a synchronizer. */
  function jobsSvg() {
    const W = 740, H = 262;
    let s = '';
    s += F.title(120, 26, 'Divide by 2') + F.title(368, 26, 'Register') + F.title(618, 26, 'Synchronizer');
    s += F.divider(244, 14, 244, H - 14) + F.divider(492, 14, 492, H - 14);
    // 1. Q-bar back to D
    const a = F.ff(100, 78, { w: 70, h: 88, clk: false });
    s += S.wire([a.qn, [a.qn[0] + 10, a.qn[1]], [a.qn[0] + 10, 190], [68, 190], [68, a.in[0][1]], a.in[0]], { color: C.acc });
    s += S.wire([[22, a.clk[1]], a.clk]) + a.svg;
    s += S.wire([a.q, [a.q[0] + 12, a.q[1]]]);
    s += F.name(40, a.clk[1] - 8, 'CLK', { anchor: 'middle', color: C.muted }) + F.note(40, a.clk[1] + 18, 'f', { size: 13 });
    s += F.name(a.q[0] + 16, a.q[1] + 5, 'Q', {}) + F.note(a.q[0] + 14, a.q[1] + 24, 'f / 2', { size: 13, anchor: 'start' });
    s += F.note(122, 222, 'Q changes at every edge:') + F.note(122, 239, 'half the frequency, 50 % duty');
    // 2. flip-flops side by side on one clock
    for (let i = 0; i < 3; i++) {
      const y = 50 + i * 52;
      s += F.box(352, y, 56, 40, { rx: 4 });
      s += F.name(359, y + 18, 'D', { size: 13 }) + F.name(401, y + 18, 'Q', { size: 13, anchor: 'end' });
      s += S.path('M352,' + (y + 25) + ' l8,5 l-8,5', { width: 1.6 });
      s += S.wire([[330, y + 13], [352, y + 13]], { width: 2.4 }) + S.wire([[408, y + 13], [430, y + 13]], { width: 2.4 });
      s += F.name(326, y + 18, 'D_' + (2 - i), { anchor: 'end' }) + F.name(436, y + 18, 'Q_' + (2 - i), {});
      s += S.wire([[296, y + 30], [352, y + 30]], { color: C.acc });
      if (i < 2) s += S.dot(296, y + 30, { color: C.acc });
    }
    s += S.wire([[296, 80], [296, 206], [282, 206]], { color: C.acc }) + F.name(278, 211, 'CLK', { anchor: 'end', color: C.acc });
    s += F.note(368, 230, 'one edge captures', { size: 12.5 }) + F.note(368, 247, 'the whole word', { size: 12.5 });
    // 3. two flip-flops in a row
    const b = F.ff(560, 78, { w: 56, h: 76, qn: false, clk: false, len: 16 });
    const c = F.ff(656, 78, { w: 56, h: 76, qn: false, clk: false, len: 16 });
    s += S.wire([b.q, c.in[0]]) + S.wire([c.q, [c.q[0] + 6, c.q[1]]]);
    s += S.wire([[b.clk[0], 190], [c.clk[0], 190], c.clk], { color: C.acc }) + S.wire([[506, 190], [b.clk[0], 190], b.clk], { color: C.acc }) + S.dot(b.clk[0], 190, { color: C.acc });
    s += S.wire([[506, b.in[0][1]], b.in[0]]);
    s += b.svg + c.svg;
    s += F.note(524, b.in[0][1] + 18, 'outside', { size: 12, anchor: 'middle' }) + F.note(524, b.in[0][1] + 33, 'input', { size: 12, anchor: 'middle' });
    s += F.name(520, 208, 'CLK', { anchor: 'middle', color: C.acc });
    s += F.note(618, 230, 'the second flip-flop gives', { size: 12.5 }) + F.note(618, 247, 'the first one time to settle', { size: 12.5 });
    return F.fig(W, H, 'Three uses of flip-flops. Divide by 2: the inverted output of a D flip-flop is fed back to its D input, so Q has half the clock frequency. Register: three D flip-flops share one clock and capture a whole word at the same edge. Synchronizer: two D flip-flops in a row on the system clock take in a signal from outside.', s);
  }

  EL.lesson({
    id: 'flip-flops',
    subcategory: 'sequential',
    title: 'Edge-triggered flip-flops',
    summary: 'Why systems sample on a clock edge: the master–slave D flip-flop, positive and negative edges, JK and T flip-flops with their characteristic tables, asynchronous preset and clear, setup and hold time, and why FPGA designs use flip-flops instead of latches.',
    level: 'beginner',
    minutes: 45,
    objectives: [
      'Explain why a transparent latch is a problem inside a feedback loop and how edge-triggering solves it',
      'Describe how a master–slave D flip-flop captures D at the rising clock edge',
      'Read and use the characteristic tables and equations of D, JK and T flip-flops',
      'Explain asynchronous preset and clear inputs',
      'Define setup time, hold time and clock-to-Q delay, and estimate a maximum clock frequency',
      'Compare latches and flip-flops and explain why synchronous FPGA designs avoid latches',
    ],
    references: [
      { book: 'brown', where: 'Chapter 5, sections 5.4 Edge-Triggered D Flip-Flops, 5.5 T Flip-Flop, 5.6 JK Flip-Flop, 5.7 Summary of Terminology and 5.15 Timing Analysis of Flip-flop Circuits' },
      { book: 'mano', where: 'Chapter 4, sections 4-3 Flip-Flops, 4-9 Flip-Flop Timing and 4-12 Synchronization and Metastability' },
      { book: 'hwang', where: 'Chapter 6, sections 6.6 Clock, 6.7 D Flip-Flop, 6.9 Asynchronous Inputs, 6.10 Description of a Flip-Flop, 6.11 Timing Issues and 6.14 Flip-Flop Types' },
      { book: 'merrick', where: 'Chapter 4, Storing State with the Flip-Flop (How a Flip-Flop Works, The Clock Signal, The Dangers of Latches, Resetting a Flip-Flop)' },
      { book: 'maini', where: 'Chapter 10, Flip-Flops and Related Devices (10.4 Level-Triggered and Edge-Triggered Flip-Flops to 10.8 Synchronous and Asynchronous Inputs, 10.9 Flip-Flop Timing Parameters, 10.10 Flip-Flop Applications)' },
      { book: 'kleitz', where: 'Chapter 10, Flip-Flops and Registers (10-5 D Flip-Flop: 7474 IC, 10-7 Edge-Triggered J-K Flip-Flop); Chapter 11, Practical Considerations for Digital Design (11-1 Flip-Flop Time Parameters)' },
      { book: 'sarkar', where: 'Chapter 2, Sequential Circuit (2.4 Different Types of Flip-Flops and Their Application: the J–K, D and T flip-flops)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.6.3 D-Type Flip-Flops, 12.6.5 JK Flip-Flops, 12.6.6 Practical Timing Considerations with Flip-Flops)' },
    ],
    tags: ['flip-flop', 'edge-triggered', 'master-slave', 'D flip-flop', 'JK flip-flop', 'T flip-flop', 'setup time', 'hold time', 'clock'],
    blocks: [
      {
        type: 'text',
        md:
          'A D latch copies its input while it is enabled. Now imagine a circuit that should add 1 to a stored number on every tick of a [[Clock|clock]]: the latch output goes through an adder and back to the latch input. While the latch is transparent, the new value comes straight out, goes through the adder again, comes back in, gets 1 added again… In one enable pulse the number may race ahead by several steps — how many depends on gate delays, not on your design.',
      },
      {
        type: 'figure',
        svg: raceSvg(),
        caption: 'The same loop around two storage elements. The latch lets the count run for as long as its enable is 1; the flip-flop takes exactly one step at each rising edge, however long the clock stays high.',
      },
      {
        type: 'text',
        md:
          'The cure is to let the storage element look at its input only at **one instant** per clock cycle — the moment the clock changes from 0 to 1 (the **rising edge**) or from 1 to 0 (the **falling edge**). A storage element that does this is an [[Edge-triggered|edge-triggered]] [[Flip-flop|flip-flop]]. Between edges, whatever happens at its input is ignored, so the loop can never race.',
      },
      { type: 'text', md: '## The master–slave D flip-flop' },
      {
        type: 'text',
        md:
          'One classic way to build an edge-triggered D flip-flop is to put **two D latches in series** and drive their enables with opposite clock phases:\n\n' +
          '* While **CLK = 0**, the first latch — the **master** — is transparent and follows D. The second latch — the **slave** — holds, so Q does not change.\n' +
          '* At the **rising edge**, the master closes and keeps the value D had a moment before the edge. At the same time the slave opens and passes that value to Q.\n' +
          '* While **CLK = 1**, the master holds, so changes of D cannot get through. The slave is transparent but its input (the master’s output) is steady.\n\n' +
          'The two latches are never transparent at the same time, so there is never an open path from D to Q. The output changes only just after a rising edge and always to the value D had at that edge.',
      },
      {
        type: 'sim',
        id: 'd-flip-flop',
        params: { mode: 'ff' },
        caption: 'The master and slave latches inside a positive-edge-triggered D flip-flop. Watch which latch is transparent in each clock phase. Toggle D at any time (or let it change at random): Q only changes just after a rising edge (▲ in the timing diagram). Switch to *Gated D latch* to compare with level-sensitive behavior.',
      },
      {
        type: 'table',
        caption: 'Positive-edge-triggered D flip-flop (↑ = rising edge)',
        head: ['CLK', 'D', '$Q^{+}$', 'Comment'],
        rows: [
          ['↑', '0', '0', 'stores 0'],
          ['↑', '1', '1', 'stores 1'],
          ['0, 1 or ↓', 'X', '$Q$', 'no rising edge: holds'],
        ],
      },
      {
        type: 'formula',
        tex: R`Q^{+} = D`,
        caption: 'Characteristic equation of the D flip-flop (Q⁺ is the state after the next active edge)',
      },
      {
        type: 'text',
        md:
          'A flip-flop that reacts to the **falling** edge is built the same way with the inverter moved to the other latch: the master is open while CLK = 1 and the output changes when the clock falls. On a symbol, the small triangle at the clock input means “edge-triggered”, and an extra bubble in front of it means “falling edge”. Almost all modern designs use rising-edge flip-flops throughout.',
      },
      {
        type: 'figure',
        svg: symbolsSvg(),
        caption: 'Flip-flop symbols. The triangle marks an edge-triggered clock input; a bubble before it means the falling edge. The bubbles on PRE and CLR mean these asynchronous inputs are active-low.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'In a rising-edge D flip-flop, if D changes while CLK is 1, Q changes immediately as well.',
          answer: false,
          explain: 'While CLK = 1 the master latch is holding, so changes of D cannot reach Q. The new D value is only taken at the **next rising edge**.',
        },
      },
      { type: 'text', md: '## JK and T flip-flops' },
      {
        type: 'text',
        md:
          R`The **JK flip-flop** is an SR-style flip-flop that turns the forbidden input into something useful. $J$ acts like set and $K$ like reset; with $J = K = 0$ it holds, and with $J = K = 1$ it **toggles** — at the clock edge, Q becomes $\overline{Q}$. It is the most flexible flip-flop and was very common in counters built from separate chips.` + '\n\n' +
          R`The **T flip-flop** (T for toggle) has one input: with $T = 0$ it holds, with $T = 1$ it toggles on every active edge. You can build it from a D flip-flop with an XOR gate: $D = T \oplus Q$. A T flip-flop with $T = 1$ produces an output at **half** the clock frequency — the starting point for counters.`,
      },
      {
        type: 'figure',
        svg: toggleSvg(),
        caption: 'A T flip-flop from a D flip-flop and one XOR gate. With T = 1 the output changes at every rising edge, so it needs two clock periods for one full cycle.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'JK flip-flop',
            md: '| J | K | $Q^{+}$ | action |\n|---|---|---|---|\n| 0 | 0 | $Q$ | hold |\n| 0 | 1 | 0 | reset |\n| 1 | 0 | 1 | set |\n| 1 | 1 | $\\overline{Q}$ | toggle |\n\n$Q^{+} = J\\,\\overline{Q} + \\overline{K}\\,Q$',
          },
          {
            title: 'T flip-flop',
            md: '| T | $Q^{+}$ | action |\n|---|---|---|\n| 0 | $Q$ | hold |\n| 1 | $\\overline{Q}$ | toggle |\n\n$Q^{+} = T \\oplus Q$',
          },
        ],
      },
      {
        type: 'text',
        md: 'These two are [[Characteristic table|characteristic tables]]: they answer “what will the flip-flop do with these inputs?”. To *design* a counter or a state machine you need the question the other way around, “which inputs take Q to the value I want?”, and that [[Excitation table|excitation table]] is worked out in [Designing a state machine step by step](#lesson-fsm-design).',
      },
      {
        type: 'example',
        title: 'A JK flip-flop over five clock edges',
        problem: 'A rising-edge JK flip-flop starts with $Q = 0$. Before each of five rising edges the inputs are (J, K) = (1, 0), (0, 0), (1, 1), (1, 1), (0, 1). What is Q after each edge?',
        steps: [
          'Edge 1, (1, 0): set → $Q = 1$.',
          'Edge 2, (0, 0): hold → $Q = 1$.',
          'Edge 3, (1, 1): toggle → $Q = 0$.',
          'Edge 4, (1, 1): toggle → $Q = 1$.',
          'Edge 5, (0, 1): reset → $Q = 0$.',
          R`Check edge 3 with the equation: $Q^{+} = J\overline{Q} + \overline{K}Q = 1 \cdot 0 + 0 \cdot 1 = 0$ ✓.`,
        ],
        answer: 'Q = 1, 1, 0, 1, 0 after the five edges.',
        solved: {
          svg: jkEdgesSvg(),
          caption: 'J and K are read at each rising edge (dashed lines), and Q changes just after it. At edges 3 and 4, J = K = 1 makes Q toggle.',
        },
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A T flip-flop with $T = 1$ is clocked by a 10 kHz square wave. What is the frequency of its output Q?',
          choices: ['5 kHz', '10 kHz', '20 kHz', '2.5 kHz'],
          answer: 0,
          calc: '10e3/2',
          explain: 'Q toggles once per rising edge, so it takes **two** clock periods for Q to go through one full cycle: 10 kHz / 2 = **5 kHz**.',
        },
      },
      { type: 'text', md: '## Asynchronous preset and clear' },
      {
        type: 'text',
        md:
          'When power is switched on, a flip-flop can wake up holding either value. Systems therefore need a way to put every flip-flop into a known state. Many flip-flops have two extra inputs for this: **preset** (PRE, forces Q = 1) and **clear** (CLR, forces Q = 0). They are **asynchronous**: they act immediately, without waiting for a clock edge, and override D, J, K or T. They are usually active-low and must not be active at the same time.\n\n' +
          'A reset can also be **synchronous**: an ordinary input that makes the flip-flop load 0 at the next clock edge. FPGA tools support both; which one to use is a design convention, and a reset button signal should be synchronized to the clock before use.',
      },
      {
        type: 'figure',
        svg: resetsSvg(),
        caption: 'One reset request, two kinds of reset. The asynchronous clear pulls Q down as soon as the request arrives; the synchronous reset waits for the next rising edge (edge 3).',
      },
      { type: 'text', md: '## Setup time, hold time and clock-to-Q delay' },
      {
        type: 'text',
        md:
          'A real flip-flop needs D to be steady for a short time around the clock edge — its internal latches need a moment to close cleanly:\n\n' +
          '* [[Setup time|Setup time]] $t_{su}$: D must be stable at least this long **before** the edge.\n' +
          '* [[Hold time|Hold time]] $t_h$: D must stay stable at least this long **after** the edge.\n' +
          '* **Clock-to-Q delay** $t_{cq}$: after the edge, Q takes this long to show the new value.\n\n' +
          'If D changes inside the setup/hold window, the flip-flop may store the old or the new value — or hang between 0 and 1 for an unpredictable time, a condition called [[Metastability|metastability]]. In the simulator above, toggle D by hand right before a rising edge to see the window turn red. [Setup, hold and metastability](#lesson-sequential-timing) turns these three numbers into a full timing budget.',
      },
      {
        type: 'figure',
        svg: setupHoldSvg(),
        caption: 'The three times around one active edge. D has to be steady from $t_{su}$ before the edge to $t_h$ after it; Q shows the stored value $t_{cq}$ after the edge.',
      },
      {
        type: 'formula',
        tex: R`T_{clk} \ge t_{cq} + t_{logic} + t_{su}`,
        caption: 'Minimum clock period of a path from one flip-flop through combinational logic to the next',
        where: [['t_{cq}', 'clock-to-Q delay of the first flip-flop'], ['t_{logic}', 'worst-case delay of the logic in between'], ['t_{su}', 'setup time of the receiving flip-flop']],
      },
      {
        type: 'formula',
        tex: R`f_{max} = \frac{1}{t_{cq} + t_{logic} + t_{su}}`,
        caption: 'Highest safe clock frequency: one over the minimum period',
      },
      {
        type: 'example',
        title: 'How fast can it run?',
        problem: 'A flip-flop with $t_{cq} = 1\\text{ ns}$ feeds a ripple-carry adder whose worst-case delay is $6\\text{ ns}$; the result goes into a flip-flop with $t_{su} = 1\\text{ ns}$. What is the maximum clock frequency?',
        figure: {
          svg: pathSvg(),
          caption: 'The path of the problem: from the clock edge at the first flip-flop, through the adder, to the D input of the second flip-flop.',
        },
        steps: [
          'In one clock period the new value must leave the first flip-flop, travel through the adder and be ready before the next edge: $T_{clk} \\ge 1 + 6 + 1 = 8\\text{ ns}$.',
          '$f_{max} = 1 / 8\\text{ ns} = 125\\text{ MHz}$.',
          'A faster adder (carry lookahead) would shorten $t_{logic}$ and raise the clock frequency — this is why adder speed matters.',
        ],
        answer: '$T_{clk} \\ge 8\\text{ ns}$, so $f_{max} = 125\\text{ MHz}$.',
        solved: {
          svg: periodSvg(),
          caption: 'The three delays follow one another and must all fit between two rising edges.',
        },
      },
      { type: 'text', md: '## Latches or flip-flops?' },
      {
        type: 'figure',
        svg: latchVsFfSvg(),
        caption: 'The same clock and the same D on a latch and on a flip-flop. The latch output moves whenever D moves inside a shaded band; the flip-flop output moves only at the dashed lines.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Latch (level-sensitive)', md: '* Transparent for the whole time the enable is active\n* Output can change at any time during that phase\n* Fewer transistors\n* Timing is hard to analyze; loops through a transparent latch can race\n* In HDL code often created by accident' },
          { title: 'Flip-flop (edge-triggered)', md: '* Samples D only at the clock edge\n* Output changes only just after an edge\n* About twice the hardware of a latch\n* Timing is easy to check: every path must fit in one clock period\n* The standard storage element of synchronous design and of every FPGA logic block' },
        ],
      },
      {
        type: 'text',
        md: 'An [[FPGA]] logic block pairs each look-up table with a flip-flop, and FPGA timing tools are built around the rule “everything happens at the clock edge”. That is why FPGA designers store all state in flip-flops and treat an inferred latch as a warning sign. In an [[HDL]] a flip-flop is written as an assignment that happens on the clock edge:',
      },
      {
        type: 'code',
        caption: 'A rising-edge D flip-flop with an asynchronous active-low clear.',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            '\n' +
            'entity dff is\n' +
            '  port (\n' +
            '    clk   : in  std_logic;\n' +
            '    clr_n : in  std_logic;  -- asynchronous clear, active low\n' +
            '    d     : in  std_logic;\n' +
            '    q     : out std_logic\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of dff is\n' +
            'begin\n' +
            '  process (clk, clr_n)\n' +
            '  begin\n' +
            '    if clr_n = \'0\' then\n' +
            '      q <= \'0\';             -- acts at once, no clock needed\n' +
            '    elsif rising_edge(clk) then\n' +
            '      q <= d;               -- otherwise: sample D at the edge\n' +
            '    end if;\n' +
            '  end process;\n' +
            'end architecture;' },
          { lang: 'verilog', code:
            'module dff (\n' +
            '  input  wire clk,\n' +
            '  input  wire clr_n,   // asynchronous clear, active low\n' +
            '  input  wire d,\n' +
            '  output reg  q\n' +
            ');\n' +
            '  always @(posedge clk or negedge clr_n)\n' +
            '    if (!clr_n) q <= 1\'b0;   // acts at once, no clock needed\n' +
            '    else        q <= d;      // otherwise: sample D at the rising edge\n' +
            'endmodule' },
        ],
      },
      { type: 'text', md: '## Reading a flip-flop datasheet' },
      {
        type: 'text',
        md: 'Setup, hold and clock-to-Q delay are what a timing analysis needs, but the datasheet of a flip-flop chip such as the 74HC74 lists a few more limits. Each is a guaranteed minimum or maximum that the rest of the circuit has to respect:',
      },
      {
        type: 'table',
        caption: 'Flip-flop timing parameters on a datasheet (the sizes are typical of 74HC parts at 5 V)',
        head: ['Parameter', 'Symbol', 'What it limits', 'Typical size'],
        rows: [
          ['Propagation delay', '$t_{PLH}$, $t_{PHL}$', 'Clock edge (or PRE, CLR) to Q, given separately for Q rising and falling; the larger one goes into timing sums', '10–40 ns'],
          ['Setup and hold time', '$t_{su}$, $t_h$', 'How long D must be steady before and after the edge', '10–20 ns, 0–5 ns'],
          ['Minimum clock pulse width', '$t_{W(H)}$, $t_{W(L)}$', 'How long the clock must stay HIGH and stay LOW so the internal latches settle', '10–20 ns each'],
          ['Maximum clock frequency', '$f_{max}$', 'Fastest toggling, measured with nothing but a wire from $\\overline{Q}$ to D', '25–80 MHz'],
          ['Asynchronous pulse width', '$t_{W(PRE)}$, $t_{W(CLR)}$', 'How long PRE or CLR must stay active to take effect reliably', '10–20 ns'],
          ['Recovery time', '$t_{rec}$', 'How long after PRE or CLR is released the next clock edge may arrive: a setup time for the asynchronous inputs', '5–15 ns'],
        ],
      },
      {
        type: 'text',
        md:
          R`The datasheet $f_{max}$ is a best case — no logic between the flip-flops — and it can never exceed $1/(t_{W(H)} + t_{W(L)})$. The recovery time is the one that catches people out: release a clear too close to a clock edge and some flip-flops leave reset on that edge and others on the next, which is why a reset is released through a [[Reset synchronizer|reset synchronizer]].`,
      },
      {
        type: 'figure',
        svg: datasheetSvg(),
        caption: R`Where the other datasheet times sit. The clock must stay high for $t_{W(H)}$ and low for $t_{W(L)}$; a clear pulse must last $t_{W(CLR)}$, and the next clock edge must come at least $t_{rec}$ after it ends.`,
      },
      {
        type: 'text',
        md:
          'Three jobs for single flip-flops come up again and again:\n\n' +
          R`* **Frequency division.** A D flip-flop with $\overline{Q}$ fed back to D (or a T flip-flop with T = 1) changes state at every active edge, so its output is $f_{clk}/2$ with exactly 50 % duty, whatever the duty cycle of the clock. A chain of n divides by $2^n$ — the start of a [ripple counter](#lesson-counters).` + '\n' +
          '* **Parallel data storage.** Several flip-flops sharing one clock capture a whole word at the same instant: a register, such as the eight D flip-flops of a 74HC574 that hold a byte from a data bus (see [Registers and shift registers](#lesson-shift-registers)).\n' +
          '* **Synchronizing an input.** A push button or a signal from another clock domain can change at any moment. A flip-flop clocked by the system clock samples it, so the logic behind it only sees changes just after an edge; a second flip-flop gives the first time to recover if it went metastable (see [Clock domains](#lesson-clock-domains)).',
      },
      {
        type: 'figure',
        svg: jobsSvg(),
        caption: 'The three jobs as circuits: a flip-flop that feeds its own inverted output back, flip-flops side by side on one clock, and two flip-flops in a row.',
      },
      {
        type: 'keypoints',
        items: [
          'An edge-triggered flip-flop samples its input only at the active clock edge, so feedback loops through it cannot race.',
          'A master–slave D flip-flop is two D latches with opposite enables: the master follows D while CLK = 0, and at the rising edge the slave passes the captured value to Q.',
          R`D: $Q^{+} = D$. JK: $Q^{+} = J\overline{Q} + \overline{K}Q$ (11 toggles). T: $Q^{+} = T \oplus Q$. A T flip-flop with T = 1 halves the clock frequency.`,
          'Asynchronous preset and clear act immediately, without a clock edge; synchronous resets act at the next edge.',
          R`D must be stable for the setup time before and the hold time after the edge; violations can cause metastability. $T_{clk} \ge t_{cq} + t_{logic} + t_{su}$.`,
          'Synchronous designs, and FPGA designs in particular, store state in flip-flops and avoid latches.',
          R`Datasheets also give minimum clock HIGH and LOW widths, minimum PRE and CLR widths and a recovery time after them; the quoted $f_{max}$ is a best case.`,
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'In a positive-edge-triggered master–slave D flip-flop, which latch is transparent while CLK = 0?',
        choices: ['The master', 'The slave', 'Both', 'Neither'],
        answer: 0,
        explain: 'While CLK = 0 the master follows D and the slave holds. At the rising edge they swap: the master closes and the slave opens.',
      },
      {
        type: 'mcq',
        q: 'A JK flip-flop holds $Q = 1$. Before the next rising edge $J = 1$ and $K = 1$. What is Q after the edge?',
        choices: ['0', '1', 'Unchanged until K returns to 0', 'Unpredictable (forbidden input)'],
        answer: 0,
        explain: 'J = K = 1 is the **toggle** command of a JK flip-flop: Q goes from 1 to **0**. Unlike the SR latch, nothing is forbidden.',
      },
      {
        type: 'tf',
        q: 'An asynchronous clear input resets the flip-flop only at the next clock edge.',
        answer: false,
        explain: '“Asynchronous” means independent of the clock: the clear acts **immediately**. A reset that waits for the next edge is called synchronous.',
      },
      {
        type: 'match',
        q: 'Match each flip-flop with its characteristic equation.',
        pairs: [
          ['D', '$Q^{+} = D$'],
          ['T', '$Q^{+} = T \\oplus Q$'],
          ['JK', '$Q^{+} = J\\overline{Q} + \\overline{K}Q$'],
        ],
        explain: 'D copies its input, T toggles when T = 1, and JK holds, resets, sets or toggles depending on J and K.',
      },
      {
        type: 'numeric',
        q: 'A path has $t_{cq} = 0.5\\text{ ns}$, logic delay $3.5\\text{ ns}$ and setup time $1\\text{ ns}$. What is the maximum clock frequency?',
        answer: 200e6,
        unit: 'Hz',
        tolerance: 0.01,
        calc: '1/(0.5e-9+3.5e-9+1e-9)',
        explain: 'T ≥ 0.5 + 3.5 + 1 = 5 ns, so $f_{max}$ = 1 / 5 ns = **200 MHz**.',
      },
      {
        type: 'mcq',
        q: 'What can happen if D changes inside the setup/hold window around the clock edge?',
        choices: [
          'The flip-flop may store either value or become metastable for a while',
          'The flip-flop always stores the new value',
          'The flip-flop always keeps the old value',
          'The clock is delayed until D is stable',
        ],
        answer: 0,
        explain: 'A violated setup or hold time makes the result uncertain: old value, new value, or a metastable state that takes an unpredictable time to resolve.',
      },
      {
        type: 'multi',
        q: 'Why do synchronous FPGA designs avoid latches? Select all that apply.',
        choices: [
          'Their transparency makes timing hard to analyze',
          'A loop through a transparent latch can race',
          'Latches cannot store a bit',
          'In HDL code a latch is often inferred by mistake from incomplete combinational code',
        ],
        answer: [0, 1, 3],
        explain: 'Latches do store bits, but their level-sensitive transparency complicates timing and allows races; and an unintended latch is a classic HDL coding error.',
      },
      {
        type: 'order',
        q: 'A rising-edge D flip-flop with D = 1 receives a rising edge. Put the events in order.',
        items: [
          'D has been stable for at least the setup time',
          'The clock rises: the master latch closes and the slave opens',
          'D must stay stable for the hold time',
          'After the clock-to-Q delay, Q becomes 1',
        ],
        explain: 'Setup comes before the edge, hold just after it, and the output appears a clock-to-Q delay after the edge.',
      },
      { type: 'gen', exercise: 'flip-flop-next' },
      {
        type: 'numeric',
        q: 'A flip-flop’s datasheet gives minimum clock pulse widths $t_{W(H)}$ = 16 ns and $t_{W(L)}$ = 20 ns. What is the highest clock frequency these two limits allow, in MHz?',
        answer: 27.8, unit: 'MHz', tolerance: 0.02,
        calc: '1/(16e-9+20e-9)',
        explain: 'One clock period must contain a whole HIGH and a whole LOW phase: $T \\ge$ 16 ns + 20 ns = 36 ns, so f ≤ 1/36 ns = **27.8 MHz** — and only with a clock whose duty cycle is exactly 16 : 20. Any logic between flip-flops lowers it further.',
      },
    ],
  });
})();
