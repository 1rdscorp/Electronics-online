/* Sequential logic — lesson: Setup, hold and metastability */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.regKit.fig;
  const S = F.S;
  const C = F.C;
  const soft = (col, o) => Object.assign({ fill: col, opacity: 0.14, color: col, stroke: col, mono: false, size: 12.5 }, o || {});
  const plain = { mono: false, size: 12.5, color: C.muted };

  /* The delays of a flip-flop and of the logic behind it, on one clock edge. */
  function timesSvg() {
    const W = 740, H = 340;
    let s = '';
    const te = 2.4, tsu = 0.9, th = 0.5, cmin = 0.7, cmax = 1.4, lmin = 1.0, lmax = 3.2, T = 9.2;
    const rows = [
      { name: 'CLK', ev: [[0, 0], [te, 1]], color: C.ink, h: 52 },
      { name: 'D', bus: [[0, te - tsu, 'may change', plain], [te - tsu, te + th, 'stable', soft(C.warn)], [te + th, T, 'may change again', plain]], h: 66 },
      { name: 'Q', bus: [[0, te + cmin, 'old value', plain], [te + cmin, te + cmax, '', soft(C.ana)], [te + cmax, T, 'new value', soft(C.acc)]], h: 84 },
      { name: '', bus: [[0, te + cmin + lmin, 'old result', plain], [te + cmin + lmin, te + cmax + lmax, 'changing', soft(C.ana)], [te + cmax + lmax, T, 'new result', soft(C.acc)]], h: 84 },
    ];
    const tm = F.timing(132, 34, rows, { sw: 63, T, slope: 8, amp: 20 });
    s += tm.guide(te, 0, 3, { color: C.acc, dy0: -6 });
    s += tm.svg + tm.edge(0, te, { color: C.ink });
    s += F.t(tm.X(te), 26, 'the active clock edge', { size: 12.5, color: C.acc, anchor: 'middle' });
    s += F.note(120, tm.mid(3) - 3, 'logic', { anchor: 'end', size: 13, color: C.ink }) + F.note(120, tm.mid(3) + 13, 'output', { anchor: 'end', size: 13, color: C.ink });
    // setup and hold under D
    const yd = tm.mid(1) + 24;
    s += F.dim(tm.X(te - tsu), tm.X(te), yd, '', { color: C.warn }) + F.dim(tm.X(te), tm.X(te + th), yd, '', { color: C.warn });
    s += F.t(tm.X(te - tsu / 2), yd + 18, 't_{su}', { size: 14.5, weight: 700, anchor: 'middle', color: C.warn }) + F.t(tm.X(te + th / 2) + 4, yd + 18, 't_h', { size: 14.5, weight: 700, anchor: 'middle', color: C.warn });
    // clock-to-Q: fastest above the row, slowest below
    const yq0 = tm.mid(2) - 22, yq1 = tm.mid(2) + 23;
    s += F.dim(tm.X(te), tm.X(te + cmin), yq0, '', { color: C.ana }) + F.t(tm.X(te + cmin) + 8, yq0 + 5, 't_{cq,min}: Q starts to change', { size: 14.5, weight: 700, color: C.ana });
    s += F.dim(tm.X(te), tm.X(te + cmax), yq1, '', { color: C.acc }) + F.t(tm.X(te + cmax) + 8, yq1 + 5, 't_{cq,max}: Q is valid', { size: 14.5, weight: 700, color: C.acc });
    // logic delays
    const yl0 = tm.mid(3) - 22, yl1 = tm.mid(3) + 23;
    s += F.dim(tm.X(te + cmin), tm.X(te + cmin + lmin), yl0, '', { color: C.ana }) + F.t(tm.X(te + cmin + lmin) + 8, yl0 + 5, 't_{logic,min}: the fastest path', { size: 14.5, weight: 700, color: C.ana });
    s += F.dim(tm.X(te + cmax), tm.X(te + cmax + lmax), yl1, '', { color: C.acc }) + F.t(tm.X(te + cmax + lmax) - 8, yl1 + 20, 't_{logic,max}: the slowest path', { size: 14.5, weight: 700, color: C.acc, anchor: 'end' });
    s += S.line(tm.X(te + cmin), tm.mid(2) + 11, tm.X(te + cmin), yl0 + 4, { color: C.ana, width: 1.2, dash: '3 3', cap: 'butt' }) + S.line(tm.X(te + cmax), tm.mid(2) + 11, tm.X(te + cmax), yl1 + 4, { color: C.acc, width: 1.2, dash: '3 3', cap: 'butt' });
    return F.fig(W, H, 'Timing around one active clock edge. D must be stable from the setup time before the edge to the hold time after it. Q keeps its old value until the minimum clock-to-Q delay, is changing until the maximum clock-to-Q delay and then holds the new value. The output of the logic behind Q keeps its old result until the fastest logic path has reacted to the first change of Q, and has its new result only after the slowest logic path has followed the valid Q.', s);
  }

  /* The register-to-register path and the setup check as a budget of one clock period. */
  function setupSvg() {
    const W = 740, H = 348;
    let s = '';
    const p = F.path(170, 58, { gap: 340, logic: 'combinational logic', logicW: 170, l1: 't_{cq}', lLogic: 't_{logic,max}', l2: 't_{su}', c2: C.warn });
    s += p.svg;
    s += F.note(p.a.x - 30, p.a.d[1] - 22, 'launches', { anchor: 'end', size: 12.5 }) + F.note(p.b.x + p.b.w + 30, p.b.q[1] - 22, 'captures', { anchor: 'start', size: 12.5 });
    // the period
    const tcq = 1.2, tl = 5.6, tsu = 1.4, T = 10;
    const rows = [
      { name: 'CLK', ev: [[0, 0], [1, 1], [6, 0], [11, 1]], color: C.ink, h: 44 },
      { name: '', bus: [[1, 1 + tcq, '', soft(C.acc)], [1 + tcq, 1 + tcq + tl, '', soft(C.ana)], [1 + tcq + tl, 11 - tsu, 'slack', soft(C.good, { size: 13 })], [11 - tsu, 11, '', soft(C.warn)]], h: 40 },
    ];
    const tm = F.timing(120, 212, rows, { sw: 46, T: 12, amp: 18 });
    s += tm.guide(1, 0, 1, { color: C.acc, dy0: -10, dy1: 8 }) + tm.guide(11, 0, 1, { color: C.acc, dy0: -10, dy1: 8 });
    s += tm.svg + tm.edge(0, 1) + tm.edge(0, 11);
    [[1 + tcq / 2, 't_{cq}', C.acc], [1 + tcq + tl / 2, 'longest logic path: t_{logic,max}', C.ana], [11 - tsu / 2, 't_{su}', C.warn]].forEach(([t, txt, col]) => (s += F.t(tm.X(t), tm.mid(1) + 5, txt, { size: 14.5, weight: 700, anchor: 'middle', color: col })));
    s += F.dim(tm.X(1), tm.X(11), 204, '', { color: C.acc }) + F.t(tm.X(6), 196, 'clock period T', { anchor: 'middle', color: C.acc });
    s += F.note(tm.X(1), 316, 'launch edge at FF₁', { size: 12.5 }) + F.note(tm.X(11), 316, 'next edge: FF₂ captures', { size: 12.5 });
    s += F.note(tm.X(6), 338, 'the three delays must fit into one period; what is left over is the setup slack', { size: 12.5 });
    return F.fig(W, H, 'Top: a register-to-register path. Flip-flop FF1 launches data, which passes through combinational logic to the D input of flip-flop FF2; both flip-flops are on the same clock. Bottom: one clock period between the launch edge and the next edge, filled in order by the clock-to-Q delay, the longest logic path, the slack that is left over, and the setup time just before the capturing edge.', s);
  }

  /* The first worked example as given. */
  function ex1Svg() {
    const W = 720, H = 186;
    const p = F.path(150, 62, { gap: 340, logic: 'logic', logicW: 150, l1: 't_{cq} = 0.6 ns', lLogic: 't_{logic,max} = 4.2 ns', l2: 't_{su} = 0.5 ns', c2: C.warn });
    return F.fig(W, H, 'The path of the problem: flip-flop FF1 with a clock-to-Q delay of 0.6 nanoseconds, logic with a slowest path of 4.2 nanoseconds, and flip-flop FF2 with a setup time of 0.5 nanoseconds, both on the same clock.', p.svg + F.note(W / 2, 176, 'clock: 150 MHz, then 200 MHz', { size: 12.5 }));
  }

  /* The first worked example solved: the 5.3 ns that the path needs against the two clock periods. */
  function ex1SolvedSvg() {
    const W = 740, H = 318;
    let s = '';
    const need = 0.6 + 4.2 + 0.5;
    const T150 = 1000 / 150, T200 = 5;
    const rows = [
      { name: '', bus: [[0, 0.6, '0.6', soft(C.acc)], [0.6, 4.8, 'logic: 4.2 ns', soft(C.ana)], [4.8, need, '0.5', soft(C.warn)]], h: 44 },
      { name: '150 MHz', ev: [[0, 1], [T150 / 2, 0], [T150, 1]], color: C.ink, h: 62 },
      { name: '200 MHz', ev: [[0, 1], [T200 / 2, 0], [T200, 1]], color: C.ink, h: 62 },
    ];
    const tm = F.timing(118, 58, rows, { sw: 78, T: 7.4, amp: 18, nameSize: 13.5 });
    s += tm.guide(0, 0, 2, { color: C.acc, dy0: -8 }) + tm.guide(need, 0, 2, { color: C.ana, dy0: -8, dy1: 6 });
    s += tm.band(need, T150, { i0: 1, i1: 1, color: C.good, opacity: 0.14 }) + tm.band(T200, need, { i0: 2, i1: 2, color: C.bad, opacity: 0.16 });
    s += tm.svg + tm.edge(1, T150) + tm.edge(2, T200);
    s += F.note(106, tm.mid(0) + 4.5, 'path needs', { anchor: 'end', size: 12.5 });
    s += F.t(tm.X(0), 40, 'launch edge', { size: 12.5, color: C.acc, anchor: 'middle' }) + F.t(tm.X(need), 40, 'T_{min} = 0.6 + 4.2 + 0.5 = 5.3 ns', { size: 14.5, weight: 700, color: C.ana, anchor: 'middle' });
    s += F.t(tm.X(need) - 8, tm.mid(1) - 14, 'next edge at 6.67 ns:', { size: 12.5, color: C.good, anchor: 'end' }) + F.t(tm.X(need) - 8, tm.mid(1) + 3, 'slack +1.37 ns', { size: 13, weight: 700, color: C.good, anchor: 'end' });
    s += F.t(tm.X(T200) - 8, tm.mid(2) - 14, 'next edge at 5 ns:', { size: 12.5, color: C.bad, anchor: 'end' }) + F.t(tm.X(T200) - 8, tm.mid(2) + 3, 'slack −0.3 ns', { size: 13, weight: 700, color: C.bad, anchor: 'end' });
    const ax = F.axis(tm.X(0), tm.X(7), 244, 0, 7, 1, { unit: 'ns' });
    s += ax.svg + F.t(W / 2, 304, 'f_{max} = 1 / 5.3 ns ≈ 189 MHz: 150 MHz is below it, 200 MHz above', { size: 14.5, weight: 700, anchor: 'middle' });
    return F.fig(W, H, 'A time axis in nanoseconds starting at the launch edge. The path needs 0.6 plus 4.2 plus 0.5 = 5.3 nanoseconds. At 150 megahertz the next clock edge comes at 6.67 nanoseconds, 1.37 nanoseconds after the path is ready: positive slack. At 200 megahertz the next edge comes at 5 nanoseconds, 0.3 nanoseconds before the path is ready: negative slack. The maximum frequency is 1 divided by 5.3 nanoseconds, about 189 megahertz.', s);
  }

  /* Pipelining: one long path split by an extra register. */
  function pipelineSvg() {
    const W = 740, H = 300;
    let s = '';
    const row = (y, xs, boxes, text, col) => {
      const st = xs.map((x) => F.stage(x, y, { w: 54, h: 58 }));
      boxes.forEach(([a, b, label], k) => {
        const yw = st[0].q[1];
        s += S.wire([st[k].q, [a, yw]], { width: 2.4 }) + S.wire([[b, yw], st[k + 1].d], { width: 2.4 });
        s += F.box(a, yw - 20, b - a, 40, { rx: 6, color: C.ana }) + S.text((a + b) / 2, yw + 5, label, { size: 13.5, weight: 700, anchor: 'middle', color: C.ana });
      });
      const yc = y + 58 + 20;
      st.forEach((f, i) => {
        s += S.wire([[f.x - 14, yc], [f.x - 14, f.clk[1]], f.clk], { color: C.muted });
        if (i) s += S.wire([[st[i - 1].x - 14, yc], [f.x - 14, yc]], { color: C.muted });
        if (i < st.length - 1) s += S.dot(f.x - 14, yc, { color: C.muted });
        s += f.svg;
      });
      s += S.wire([[st[0].x - 38, yc], [st[0].x - 14, yc]], { color: C.muted }) + F.name(st[0].x - 44, yc + 5, 'CLK', { anchor: 'end', color: C.muted, size: 13.5 });
      s += F.t(596, y + 16, text[0], { color: col, size: 14.5 }) + F.t(596, y + 36, text[1], { color: col, size: 14.5, weight: 700 }) + F.note(596, y + 56, text[2], { anchor: 'start', size: 12.5 });
    };
    s += F.title(100, 28, 'One long path', { anchor: 'start' }) + F.title(100, 158, 'Split by a pipeline register', { anchor: 'start' });
    row(48, [100, 512], [[180, 486, 'logic: 8 ns']], ['T_{min} = 1 + 8 + 1', '= 10 ns: 100 MHz', 'result after 1 clock'], C.ink);
    row(178, [100, 306, 512], [[168, 292, 'first half: 4 ns'], [374, 498, 'second half: 4 ns']], ['T_{min} = 1 + 4 + 1', '= 6 ns: 167 MHz', 'result after 2 clocks'], C.acc);
    s += F.note(W / 2, 288, 'every flip-flop: clock-to-Q 1 ns, setup 1 ns · the extra register costs one clock of latency and buys a much faster clock', { size: 12.5 });
    return F.fig(W, H, 'Top: two flip-flops with 8 nanoseconds of logic between them; with a clock-to-Q delay and a setup time of 1 nanosecond each, the minimum period is 10 nanoseconds, 100 megahertz, and the result appears after one clock. Bottom: the same logic split into two halves of 4 nanoseconds by an extra flip-flop in the middle; the minimum period is 6 nanoseconds, 167 megahertz, and the result appears after two clocks.', s);
  }

  /* The hold check: what happens at FF2 just after the edge that also launches new data at FF1. */
  function holdSvg() {
    const W = 740, H = 266;
    let s = '';
    const te = 2, th = 0.9, cmin = 1.0, lmin = 1.3, T = 8.6;
    const arr = te + cmin + lmin;
    const rows = [
      { name: 'CLK', ev: [[0, 0], [te, 1]], color: C.ink, h: 50 },
      { name: '', bus: [[0, te + cmin, 'old value', plain], [te + cmin, T, 'new value', soft(C.acc)]], h: 60 },
      { name: '', bus: [[0, arr, 'old data: what FF₂ has to capture', plain], [arr, T, 'new data: one edge too early for FF₂', soft(C.acc)]], h: 96 },
    ];
    const tm = F.timing(138, 40, rows, { sw: 66, T, slope: 8, amp: 20 });
    s += tm.band(te, te + th, { i0: 2, i1: 2, color: C.warn, opacity: 0.2, pad: -14 });
    s += tm.guide(te, 0, 2, { color: C.acc, dy0: -6 }) + tm.svg + tm.edge(0, te, { color: C.ink });
    s += F.t(tm.X(te), 32, 'the same edge at both flip-flops', { size: 12.5, color: C.acc, anchor: 'middle' });
    s += F.t(126, tm.mid(1) + 4.5, 'Q of FF₁', { anchor: 'end' }) + F.t(126, tm.mid(2) + 4.5, 'D of FF₂', { anchor: 'end' });
    const y1 = tm.mid(1) + 22;
    s += F.dim(tm.X(te), tm.X(te + cmin), y1, '', { color: C.ana }) + F.t(tm.X(te + cmin) + 8, y1 + 5, 't_{cq,min}', { size: 14.5, weight: 700, color: C.ana });
    const y2 = tm.mid(2) - 26, y3 = tm.mid(2) + 28;
    s += F.dim(tm.X(te + cmin), tm.X(arr), y2, '', { color: C.ana }) + F.t(tm.X(arr) + 8, y2 + 5, 't_{logic,min}: the fastest path', { size: 14.5, weight: 700, color: C.ana });
    s += S.line(tm.X(te + cmin), tm.mid(1) + 11, tm.X(te + cmin), y2 + 4, { color: C.ana, width: 1.2, dash: '3 3', cap: 'butt' });
    s += F.dim(tm.X(te), tm.X(te + th), y3, '', { color: C.warn }) + F.t(tm.X(te + th / 2), y3 + 19, 't_h', { size: 14.5, weight: 700, color: C.warn, anchor: 'middle' });
    s += F.dim(tm.X(te + th), tm.X(arr), y3, '', { color: C.good }) + F.t(tm.X((te + th + arr) / 2), y3 + 19, 'hold slack', { size: 13, weight: 700, color: C.good, anchor: 'middle' });
    s += F.note(tm.X(arr) + 16, y3 + 19, 'the clock period appears nowhere in this picture', { anchor: 'start', size: 12.5 });
    return F.fig(W, H, 'Timing just after one clock edge that reaches both flip-flops. The output Q of FF1 changes to the new value after the minimum clock-to-Q delay. The D input of FF2 keeps the old data, which FF2 has to capture, until the fastest logic path has passed the change on. FF2 needs D to stay stable for the hold time after the edge; the time between the end of the hold time and the arrival of the new data is the hold slack.', s);
  }

  /* Clock skew: the capturing clock arrives late, which helps the setup check and hurts the hold check. */
  function skewSvg() {
    const W = 740, H = 440;
    let s = '';
    const p = F.path(170, 54, { gap: 340, logic: 'logic', logicW: 130, skew: 'clock delay: t_{skew}', names: ['FF_1', 'FF_2'] });
    s += p.svg;
    const T = 7, sk = 0.9, th = 0.6, tsu = 0.9, amin = 1.9, amax = 5.6, e = 1;
    const rows = [
      { name: '', ev: [[0, 0], [e, 1], [e + T / 2, 0], [e + T, 1]], color: C.ink, h: 46 },
      { name: '', ev: [[0, 0], [e + sk, 1], [e + sk + T / 2, 0], [e + sk + T, 1]], color: C.warn, h: 50 },
      { name: '', bus: [[0, e + amin, 'old', plain], [e + amin, e + amax, 'settling', soft(C.ana)], [e + amax, 10.4, 'new data', soft(C.acc)]], h: 104 },
    ];
    const tm = F.timing(138, 196, rows, { sw: 54, T: 10.4, amp: 18 });
    s += tm.band(e + sk, e + sk + th, { i0: 2, i1: 2, color: C.warn, opacity: 0.22, pad: -18 }) + tm.band(e + sk + T - tsu, e + sk + T, { i0: 2, i1: 2, color: C.warn, opacity: 0.22, pad: -18 });
    s += tm.guide(e, 0, 1, { color: C.muted }) + tm.guide(e + T, 0, 1, { color: C.muted }) + tm.guide(e + sk, 1, 2, { color: C.warn }) + tm.guide(e + sk + T, 1, 2, { color: C.warn });
    s += tm.svg + tm.edge(0, e) + tm.edge(0, e + T) + tm.edge(1, e + sk, { color: C.warn }) + tm.edge(1, e + sk + T, { color: C.warn });
    s += F.t(126, tm.mid(0) + 4.5, 'CLK at FF₁', { anchor: 'end' }) + F.t(126, tm.mid(1) + 4.5, 'CLK at FF₂', { anchor: 'end', color: C.warn }) + F.t(126, tm.mid(2) + 4.5, 'D of FF₂', { anchor: 'end' });
    // the skew itself
    const ys = tm.hi(1) - 9;
    s += F.dim(tm.X(e), tm.X(e + sk), ys, '', { color: C.warn, head: 6 }) + F.t(tm.X(e) - 8, ys + 5, 't_{skew}', { size: 14.5, weight: 700, color: C.warn, anchor: 'end' });
    s += F.dim(tm.X(e + T), tm.X(e + sk + T), ys, '', { color: C.warn, head: 6 });
    // hold side
    const yb = tm.mid(2) + 30;
    s += F.t(tm.X(e + sk + th / 2), tm.mid(2) - 24, 'hold', { size: 12.5, color: C.warn, anchor: 'middle' });
    s += F.dim(tm.X(e + sk + th), tm.X(e + amin), yb, '', { color: C.bad, head: 5 });
    s += F.t(tm.X(e + sk) - 4, yb + 22, 'hold slack: smaller by the skew', { size: 13, weight: 700, color: C.bad });
    // setup side
    s += F.t(tm.X(e + sk + T - tsu / 2), tm.mid(2) - 24, 'setup', { size: 12.5, color: C.warn, anchor: 'middle' });
    s += F.dim(tm.X(e + amax), tm.X(e + sk + T - tsu), yb, '', { color: C.good });
    s += F.t(tm.X(10.4), yb + 22, 'setup slack: larger by the skew', { size: 13, weight: 700, color: C.good, anchor: 'end' });
    s += F.note(W / 2, 428, 'a late clock at FF₂ moves both of its windows to the right: away from the slow data, toward the fast data', { size: 12.5 });
    return F.fig(W, H, 'Top: a register-to-register path in which the clock reaches FF2 through a delay, the clock skew. Bottom: timing with the clock at FF1, the same clock arriving later at FF2, and the D input of FF2, which holds the old data, then settles, then holds the new data. The hold window after the first edge at FF2 has moved closer to the moment the old data ends, so the hold slack is smaller by the skew. The setup window before the next edge at FF2 has moved away from the moment the new data is ready, so the setup slack is larger by the skew.', s);
  }

  /* The shift-register example as given. */
  function ex2Svg() {
    const W = 720, H = 200;
    const p = F.path(170, 62, { gap: 300, logic: false, l1: 't_{cq,min} = 0.3 ns', lLogic: 'no logic: t_{logic,min} = 0', l2: 't_h = 0.1 ns', c2: C.warn, cLogic: C.ana, skew: 'case 2: clock 0.5 ns later here' });
    return F.fig(W, H, 'Two flip-flops of a shift register: the output of FF1 drives the D input of FF2 directly, with no logic between them. FF1 has a minimum clock-to-Q delay of 0.3 nanoseconds and FF2 a hold time of 0.1 nanoseconds. In the second case the clock reaches FF2 through a delay of 0.5 nanoseconds.', p.svg);
  }

  /* The shift-register example solved: the hold check without skew and with 0.5 ns of skew. */
  function ex2SolvedSvg() {
    const W = 740, H = 300;
    let s = '';
    s += F.title(190, 26, 'No skew: hold slack +0.2 ns', { color: C.good }) + F.title(562, 26, '0.5 ns of skew: hold slack −0.3 ns', { color: C.bad }) + F.divider(376, 14, 376, H - 14);
    const panel = (x0, sk) => {
      const rows = [
        { name: '', ev: [[0, 0], [0.2, 1]], color: C.ink, h: 40 },
        { name: '', ev: [[0, 0], [0.2 + sk, 1]], color: sk ? C.warn : C.ink, h: 40 },
        { name: '', bus: [[0, 0.5, 'old bit', plain], [0.5, 1.15, 'new bit', soft(C.acc)]], h: 74 },
      ];
      const tm = F.timing(x0, 46, rows, { sw: 220, T: 1.15, amp: 16 });
      s += tm.band(0.2 + sk, 0.3 + sk, { i0: 2, i1: 2, color: C.warn, opacity: 0.24, pad: -12 });
      s += tm.guide(0.2, 0, 2, { color: C.muted }) + (sk ? tm.guide(0.2 + sk, 1, 2, { color: C.warn }) : '');
      s += tm.svg + tm.edge(0, 0.2) + tm.edge(1, 0.2 + sk, { color: sk ? C.warn : C.ink });
      s += F.t(x0 - 8, tm.mid(0) + 4.5, 'CLK at FF₁', { anchor: 'end' }) + F.t(x0 - 8, tm.mid(1) + 4.5, 'CLK at FF₂', { anchor: 'end', color: sk ? C.warn : C.ink }) + F.t(x0 - 8, tm.mid(2) + 4.5, 'D of FF₂', { anchor: 'end' });
      const yb = tm.mid(2) + 24;
      const a = 0.3 + sk, b = 0.5;
      s += F.dim(tm.X(Math.min(a, b)), tm.X(Math.max(a, b)), yb, '', { color: sk ? C.bad : C.good, head: 6 });
      s += F.t(tm.X((a + b) / 2), yb + 19, sk ? '−0.3 ns' : '+0.2 ns', { size: 13, weight: 700, color: sk ? C.bad : C.good, anchor: 'middle' });
      const ax = F.axis(tm.X(0.2), tm.X(1.0), 226, 0, 0.8, 0.2, { unit: 'ns', minor: 0.1 });
      s += ax.svg;
      return tm;
    };
    panel(118, 0);
    panel(492, 0.5);
    s += F.note(190, 270, 'the new bit arrives at 0.3 ns, after the hold') + F.note(190, 287, 'window (0 to 0.1 ns) has closed');
    s += F.t(562, 270, 'FF₂ still needs the old bit until 0.6 ns,', { size: 12.5, color: C.bad, anchor: 'middle' }) + F.t(562, 287, 'but the new bit is there at 0.3 ns', { size: 12.5, color: C.bad, anchor: 'middle' });
    return F.fig(W, H, 'Two timing diagrams on a nanosecond axis that starts at the clock edge at FF1. In both, the new bit reaches the D input of FF2 0.3 nanoseconds after that edge. Left, no skew: FF2 sees the edge at 0 and its hold window ends at 0.1 nanoseconds, 0.2 nanoseconds before the new bit arrives: hold slack plus 0.2 nanoseconds. Right, the clock reaches FF2 0.5 nanoseconds late: its hold window lasts from 0.5 to 0.6 nanoseconds, but the new bit has been there since 0.3 nanoseconds: hold slack minus 0.3 nanoseconds.', s);
  }

  /* Two-flip-flop synchronizer: the circuit and what its two outputs do when the input changes at a bad moment. */
  function syncSvg() {
    const W = 740, H = 412;
    let s = '';
    const ch = F.chain(236, 52, 2, { pitch: 176, names: ['FF_1', 'FF_2'], clkDy: 24, wire: C.warn });
    const y = ch.st[0].d[1];
    s += S.wire([[126, y], ch.st[0].d], { color: C.ana, width: 2.4 }) + F.t(118, y - 4, 'asynchronous', { color: C.ana, anchor: 'end' }) + F.t(118, y + 13, 'input', { color: C.ana, anchor: 'end' });
    s += S.wire([ch.st[1].q, [548, y]], { color: C.good, width: 2.4 }) + F.box(548, y - 24, 150, 48, { rx: 8, color: C.good }) + F.t(623, y - 3, 'synchronous', { color: C.good, anchor: 'middle' }) + F.t(623, y + 14, 'logic', { color: C.good, anchor: 'middle' });
    s += ch.svg;
    s += S.fx(ch.st[0].q[0] + 18, y - 9, 'Q_1', { anchor: 'middle', size: 16, color: C.warn }) + S.fx(ch.st[1].q[0] + 22, y - 9, 'Q_2', { anchor: 'middle', size: 16, color: C.good });
    s += F.t((ch.st[0].q[0] + ch.st[1].d[0]) / 2 + 10, y - 26, 'no logic here', { size: 12.5, color: C.warn, anchor: 'middle' });
    // timing
    const rows = [
      { name: 'CLK', ev: F.clock(4, { t0: 1, p: 2 }), color: C.ink, h: 44 },
      { name: '', ev: [[0, 0], [2.93, 1]], color: C.ana, h: 44 },
      { name: '', ev: [[0, 0]], color: 'none', h: 56, amp: 26 },
      { name: '', ev: [[0, 0], [5.08, 1]], color: C.good, width: 2.8, h: 50 },
    ];
    const tm = F.timing(150, 184, rows, { sw: 62, T: 8.4, amp: 18 });
    s += tm.band(3 - 0.16, 3 + 0.12, { i0: 0, i1: 1, color: C.bad, opacity: 0.16 });
    [1, 3, 5, 7].forEach((t) => (s += tm.guide(t, 0, 3, { color: t === 3 || t === 5 ? C.acc : C.line })));
    s += tm.svg;
    [1, 3, 5, 7].forEach((t) => (s += tm.edge(0, t)));
    s += F.note(138, tm.mid(1) + 4.5, 'input', { anchor: 'end', size: 13, color: C.ana });
    s += S.fx(138, tm.mid(2) + 5, 'Q_1', { anchor: 'end', size: 16, color: C.warn }) + S.fx(138, tm.mid(3) + 5, 'Q_2', { anchor: 'end', size: 16, color: C.good });
    // Q1: low, then undecided near the middle, then it falls to one side
    const lo = tm.lo(2), hi = tm.hi(2), mid = (lo + hi) / 2;
    let d = 'M' + tm.X(0) + ',' + lo + ' H' + tm.X(3.05) + ' L' + tm.X(3.14) + ',' + (mid + 2);
    const n = 9;
    for (let k = 1; k <= n; k++) d += ' L' + (tm.X(3.14) + (k * (tm.X(4.0) - tm.X(3.14))) / n).toFixed(1) + ',' + (mid + (k % 2 ? -2.5 : 2.5)).toFixed(1);
    s += S.path(d, { color: C.warn, width: 2.6 });
    s += S.path('M' + tm.X(4.0) + ',' + mid + ' C' + tm.X(4.12) + ',' + mid + ' ' + tm.X(4.14) + ',' + hi + ' ' + tm.X(4.3) + ',' + hi + ' H' + tm.X(8.4), { color: C.warn, width: 2.6 });
    s += S.path('M' + tm.X(4.0) + ',' + mid + ' C' + tm.X(4.12) + ',' + mid + ' ' + tm.X(4.14) + ',' + lo + ' ' + tm.X(4.3) + ',' + lo + ' H' + tm.X(4.9), { color: C.warn, width: 1.8, dash: '5 4' });
    s += F.t(tm.X(3.6), hi - 8, 'undecided', { size: 12.5, color: C.warn, anchor: 'middle' }) + F.note(tm.X(5.0), lo - 5, 'or back to 0', { anchor: 'start', size: 12 });
    s += F.t(tm.X(3), 176, 'the input changes inside the setup/hold window of FF₁', { size: 12.5, color: C.bad, anchor: 'middle' });
    s += F.dim(tm.X(3), tm.X(5), tm.rowBot(2) + 3, '', { color: C.acc }) + F.t(tm.X(4.6), tm.rowBot(3) + 14, 'one clock period to settle: FF₂ samples at the next edge and finds a clean level', { size: 12.5, color: C.acc, anchor: 'middle' });
    return F.fig(W, H, 'Top: a two-flip-flop synchronizer. The asynchronous input goes to flip-flop FF1, whose output Q1 goes straight to flip-flop FF2; the output Q2 of FF2 feeds the synchronous logic, and both flip-flops share the system clock. Bottom: a timing diagram. The input rises just before a clock edge, inside the setup and hold window of FF1. Q1 hangs between 0 and 1 for part of the clock period and then settles at 1, or possibly back at 0. At the next clock edge FF2 samples the settled Q1, so Q2 changes cleanly.', s);
  }

  /* The MTBF example as given: how much of the 10 ns clock period is left for resolving. */
  function mtbfSvg() {
    const W = 720, H = 216;
    let s = '';
    const x0 = 150, sw = 50;
    const X = (t) => x0 + t * sw;
    s += F.t(x0 - 14, 71, '(a) one flip-flop', { anchor: 'end' }) + F.t(x0 - 14, 133, '(b) two flip-flops', { anchor: 'end' });
    s += F.seg(X(0), 52, X(2) - X(0), 32, 't_r = 2 ns', C.acc, { size: 14.5 }) + F.seg(X(2), 52, X(10) - X(2), 32, 'used up by the logic behind the flip-flop', C.muted, { size: 12.5, opacity: 0.08 });
    s += F.seg(X(0), 114, X(9) - X(0), 32, 't_r = 9 ns: nothing but a wire to the second flip-flop', C.acc, { size: 14.5 }) + F.seg(X(9), 114, X(10) - X(9), 32, '', C.muted, { opacity: 0.08 });
    s += S.line(X(0), 40, X(0), 158, { color: C.muted, width: 1.2, dash: '4 4', cap: 'butt' }) + S.line(X(10), 40, X(10), 158, { color: C.muted, width: 1.2, dash: '4 4', cap: 'butt' });
    s += F.note(X(0), 32, 'clock edge', { size: 12.5 }) + F.note(X(10), 32, 'next clock edge', { size: 12.5 });
    s += F.axis(X(0), X(10), 166, 0, 10, 1, { unit: 'ns' }).svg;
    s += F.note(W / 2, 208, '100 MHz clock: 10 ns per period · τ = 0.2 ns, T_w = 0.1 ns, 10⁶ input changes per second', { size: 14.5 });
    return F.fig(W, H, 'One 10 nanosecond clock period for the two cases. Case a, one flip-flop: only the first 2 nanoseconds are resolution time, the rest of the period is used up by the logic behind the flip-flop. Case b, two flip-flops: 9 nanoseconds of the period are resolution time, because only a wire leads to the second flip-flop.', s);
  }

  /* The MTBF example solved: MTBF against resolution time on a logarithmic scale, computed from the formula. */
  function mtbfSolvedSvg() {
    const W = 740, H = 360;
    let s = '';
    const tau = 0.2, den = 0.1e-9 * 100e6 * 1e6; // 1e4 per second
    const lg = (tr) => (tr / tau) * Math.LOG10E - Math.log10(den); // log10 of the MTBF in seconds
    const x0 = 96, x1 = 560, y0 = 290, y1 = 40, L0 = -4, L1 = 18;
    const X = (t) => x0 + (t / 10) * (x1 - x0);
    const Y = (l) => y0 + ((l - L0) / (L1 - L0)) * (y1 - y0);
    for (let l = -4; l <= 16; l += 4) {
      s += S.line(x0, Y(l), x1, Y(l), { color: C.grid, width: 1, cap: 'butt' });
      s += S.text(x0 - 8, Y(l) + 4.5, l === 0 ? '1 s' : '10' + EL.regKit.sup(l) + ' s', { size: 12.5, weight: 600, anchor: 'end', color: C.muted, raw: true });
    }
    s += F.axis(x0, x1, y0, 0, 10, 1, { unit: 'ns' }).svg + S.line(x0, y0, x0, y1 - 6, { color: C.muted, width: 1.2, cap: 'butt' });
    s += F.note((x0 + x1) / 2, y0 + 40, 'resolution time t_r', { size: 14.5 }) + F.note(x0 - 10, y1 - 14, 'MTBF', { size: 12.5, anchor: 'end' });
    // landmarks on the right
    [['1 second', 1], ['1 day', 86400], ['1 year', 3.156e7], ['1 million years', 3.156e13], ['age of the universe', 4.35e17]].forEach(([t, sec]) => {
      const y = Y(Math.log10(sec));
      s += S.line(x1, y, x1 + 10, y, { color: C.muted, width: 1.2, cap: 'butt' }) + F.note(x1 + 16, y + 4.5, t, { anchor: 'start', size: 12.5 });
    });
    // the line of the formula, from computed points
    const pts = [];
    for (let t = 0; t <= 10.001; t += 0.5) pts.push([X(t), Y(lg(t))]);
    s += S.wire(pts, { color: C.acc, width: 2.6 });
    const mark = (tr, label1, label2, dx, dy, anchor) => {
      const px = X(tr), py = Y(lg(tr));
      s += S.line(px, y0, px, py, { color: C.acc, width: 1.2, dash: '4 4', cap: 'butt' }) + '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="5.5" style="fill:' + C.acc + ';stroke:' + C.bg + ';stroke-width:1.5"/>';
      s += F.t(px + dx, py + dy, label1, { color: C.acc, anchor, size: 13, weight: 700 }) + F.t(px + dx, py + dy + 17, label2, { color: C.acc, anchor, size: 12.5 });
    };
    mark(2, '(a) 2 ns: MTBF ≈ 2.2 s', 'a failure every couple of seconds', 12, 22, 'start');
    mark(9, '(b) 9 ns: MTBF ≈ 3.5 × 10¹⁵ s', 'about a hundred million years', -12, -26, 'end');
    s += F.note(X(0.3), Y(14.2), 'a straight line on this scale:', { anchor: 'start', size: 12.5 }) + F.note(X(0.3), Y(12.7), 'every 0.2 ns (one τ) more', { anchor: 'start', size: 12.5 }) + F.note(X(0.3), Y(11.2), 'multiplies the MTBF by e ≈ 2.7', { anchor: 'start', size: 12.5 });
    return F.fig(W, H, 'A plot of the mean time between failures against the resolution time from 0 to 10 nanoseconds, with a logarithmic vertical scale from a ten-thousandth of a second to 10 to the 18 seconds. The formula gives a straight rising line. At 2 nanoseconds, case a, the MTBF is about 2.2 seconds; at 9 nanoseconds, case b, it is about 3.5 times 10 to the 15 seconds, about a hundred million years. Marks on the right show one second, one day, one year, one million years and the age of the universe.', s);
  }

  /* Why the bits of a changing bus must not be synchronized one by one, and why Gray code is safe. */
  function busSvg() {
    const W = 740, H = 268;
    let s = '';
    s += F.title(190, 26, 'Binary count: 7 → 8') + F.title(562, 26, 'Gray code: 7 → 8') + F.divider(376, 14, 376, H - 14);
    const cw = 36;
    const panel = (x0, oldB, newB, readB, col, l1, l2) => {
      const ch = (i) => oldB[i] !== newB[i];
      s += F.bits(x0, 52, oldB, { w: cw, h: 32, tint: (i) => (ch(i) ? C.warn : null) }).svg + F.note(x0 - 12, 73, 'old value', { anchor: 'end', size: 12.5 });
      s += F.bits(x0, 96, newB, { w: cw, h: 32, tint: (i) => (ch(i) ? C.warn : null) }).svg + F.note(x0 - 12, 117, 'new value', { anchor: 'end', size: 12.5 });
      s += S.text(x0 + 4 * cw + 12, 73.5, '= 7', { size: 14, weight: 700, mono: true, raw: true }) + S.text(x0 + 4 * cw + 12, 117.5, '= 8', { size: 14, weight: 700, mono: true, raw: true });
      for (let i = 0; i < 4; i++) s += S.arrow(x0 + i * cw + cw / 2, 131, x0 + i * cw + cw / 2, 153, { color: ch(i) ? C.warn : C.line, width: 1.6, head: 6 });
      s += F.bits(x0, 158, readB, { w: cw, h: 32, tint: (i) => (ch(i) ? col : null) }).svg + F.note(x0 - 12, 172, 'sampled during', { anchor: 'end', size: 12.5 }) + F.note(x0 - 12, 188, 'the change', { anchor: 'end', size: 12.5 });
      s += F.t(x0 + 2 * cw, 222, l1, { size: 12.5, color: col, anchor: 'middle' }) + F.t(x0 + 2 * cw, 240, l2, { size: 12.5, color: col, anchor: 'middle' });
    };
    panel(140, '0111', '1000', ['?', '?', '?', '?'], C.bad, 'all four bits change: each ? may be old or new,', 'so any value from 0 to 15 can be read, such as 1111');
    panel(512, '0100', '1100', ['?', '1', '0', '0'], C.good, 'one bit changes: the reading is', '0100 or 1100, the old 7 or the new 8');
    s += F.note(W / 2, 260, 'orange: the bits that change, each caught by its own synchronizer at a slightly different moment', { size: 12.5 });
    return F.fig(W, H, 'Left: a binary counter goes from 7, 0111, to 8, 1000. All four bits change, and when each bit is synchronized on its own every bit may be read as old or new, so any 4-bit value can come out, for example 1111. Right: the same step in Gray code, 0100 to 1100. Only one bit changes, so the value read is either the old one or the new one.', s);
  }

  /* From the bouncing contact to a clean signal: the stages of the debouncer. */
  function debounceSvg() {
    const W = 740, H = 196;
    let s = '';
    const y = 44, h = 62;
    const boxes = [
      [20, 124, ['push-button', 'with pull-up'], C.ana],
      [196, 150, ['two-flip-flop', 'synchronizer'], C.warn],
      [398, 160, ['counter: has the input', 'differed for 10 ms?'], C.dig],
      [610, 110, ['debounced', 'output'], C.good],
    ];
    boxes.forEach(([x, w, t, col], k) => {
      s += F.box(x, y, w, h, { rx: 8, color: col }) + F.t(x + w / 2, y + 28, t[0], { size: 12.5, color: col, anchor: 'middle' }) + F.t(x + w / 2, y + 45, t[1], { size: 12.5, color: col, anchor: 'middle' });
      if (k) s += S.arrow(boxes[k - 1][0] + boxes[k - 1][1], y + h / 2, x - 1, y + h / 2, { color: C.wire, width: 2.2 });
    });
    // the output is compared with the synchronized input
    s += S.wire([[665, y + h], [665, y + h + 24], [478, y + h + 24]], { color: C.good }) + S.head(478, y + h + 3, -Math.PI / 2, { color: C.good });
    s += S.wire([[478, y + h + 24], [478, y + h + 4]], { color: C.good }) + F.t(572, y + h + 42, 'compared with the output', { size: 12.5, color: C.good, anchor: 'middle' });
    const notes = [[82, 'asynchronous,', 'bouncing'], [271, 'on the clock,', 'still bouncing'], [665, 'one change per', 'press or release']];
    notes.forEach(([x, a, b]) => (s += F.note(x, y + h + (x > 600 ? 64 : 22), a, { size: 12.5 }) + F.note(x, y + h + (x > 600 ? 81 : 39), b, { size: 12.5 })));
    s += F.note(271, 28, 'CLK', { size: 12.5 }) + F.note(478, 28, 'CLK', { size: 12.5 }) + S.wire([[271, 32], [271, y]], { color: C.muted }) + S.wire([[478, 32], [478, y]], { color: C.muted });
    return F.fig(W, H, 'Four stages in a row. A push-button with a pull-up resistor gives an asynchronous, bouncing signal. A two-flip-flop synchronizer brings it onto the clock, still bouncing. A counter checks whether the synchronized input has differed from the present output for 10 milliseconds without interruption. Only then does the debounced output change, once per press or release; the output is fed back to the counter stage for the comparison.', s);
  }

  /* A bouncing push-button and the debounced signal. */
  function bounceSvg() {
    const W = 740, H = 252;
    let s = '';
    const raw = [[0, 1], [10, 0], [10.6, 1], [11.4, 0], [11.9, 1], [12.7, 0], [13.1, 1], [13.6, 0], [60, 1], [60.5, 0], [61.3, 1], [61.8, 0], [62.4, 1]];
    const rows = [
      { name: '', ev: raw, color: C.ana, h: 74, amp: 30 },
      { name: '', ev: [[0, 1], [23.6, 0], [72.4, 1]], color: C.dig, width: 2.8, h: 78, amp: 30 },
    ];
    const tm = F.timing(150, 30, rows, { sw: 6.2, T: 90 });
    s += tm.band(10, 13.6, { i0: 0, i1: 0, color: C.ana, opacity: 0.14 }) + tm.band(60, 62.4, { i0: 0, i1: 0, color: C.ana, opacity: 0.14 });
    s += tm.svg;
    s += F.t(138, tm.mid(0) - 2, 'switch', { color: C.ana, anchor: 'end' }) + F.note(138, tm.mid(0) + 15, '0 = pressed', { anchor: 'end', size: 12.5 });
    s += F.t(138, tm.mid(1) + 4.5, 'debounced', { color: C.dig, anchor: 'end' });
    s += F.t(tm.X(11.8), tm.hi(0) - 8, 'bounce', { size: 12.5, color: C.ana, anchor: 'middle' }) + F.t(tm.X(61.2), tm.hi(0) - 8, 'bounce', { size: 12.5, color: C.ana, anchor: 'middle' });
    s += F.note(tm.X(36), tm.lo(0) - 8, 'held down', { size: 12.5 });
    const yd = tm.hi(1) - 12;
    s += F.dim(tm.X(13.6), tm.X(23.6), yd, '', { color: C.dig, head: 6 }) + F.dim(tm.X(62.4), tm.X(72.4), yd, '', { color: C.dig, head: 6 });
    s += F.t(tm.X(25), yd + 4.5, 'stable for 10 ms', { size: 12.5, color: C.dig }) + F.t(tm.X(74), yd + 4.5, 'stable for 10 ms', { size: 12.5, color: C.dig });
    s += F.axis(tm.X(0), tm.X(90), 196, 0, 90, 10, { unit: 'ms' }).svg;
    s += F.note(W / 2 + 40, 244, 'every bounce restarts the 10 ms wait, so the output changes once per press and once per release', { size: 12.5 });
    return F.fig(W, H, 'Timing diagram of a push-button over 90 milliseconds. The raw switch signal, which is 0 while the button is pressed, bounces between 0 and 1 for a few milliseconds after the press at 10 milliseconds and after the release at 60 milliseconds. The debounced output changes once for each: it falls at 23.6 milliseconds and rises at 72.4 milliseconds, each time 10 milliseconds after the bouncing has stopped.', s);
  }

  EL.lesson({
    id: 'sequential-timing',
    subcategory: 'sequential',
    title: 'Setup, hold and metastability',
    summary: 'Why every synchronous circuit has a speed limit and a second, frequency-independent hold check: clock-to-Q, setup and hold times, the register-to-register timing budget, slack and clock skew, then metastability, MTBF, the two-flip-flop synchronizer and switch debouncing.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Use clock-to-Q delay, setup time and hold time to check a register-to-register path',
      R`Calculate the minimum clock period, $f_{max}$ and the setup and hold slack, including clock skew`,
      'Explain why a hold violation cannot be fixed by slowing the clock, and how it is fixed instead',
      'Describe metastability and explain how a two-flip-flop synchronizer makes failures extremely rare',
      'Bring a bouncing push-button safely into a clocked design',
    ],
    references: [
      { book: 'brown', where: 'Chapter 5, section 5.15 Timing Analysis of Flip-flop Circuits (5.15.1 Timing Analysis with Clock Skew); Chapter 7, section 7.8 Clock Synchronization and Timing Issues (7.8.1 Clock Distribution, 7.8.2 Flip-Flop Timing Parameters, 7.8.3 Asynchronous Inputs to Flip-Flops, 7.8.4 Switch Debouncing)' },
      { book: 'mano', where: 'Chapter 4, sections 4-9 Flip-Flop Timing, 4-10 Sequential Circuit Timing, 4-11 Asynchronous Interactions and 4-12 Synchronization and Metastability' },
      { book: 'hwang', where: 'Chapter 6, section 6.11 Timing Issues' },
      { book: 'kleitz', where: 'Chapter 11, Practical Considerations for Digital Design (11-1 Flip-Flop Time Parameters, 11-4 Switch Debouncing)' },
      { book: 'maini', where: 'Chapter 10, Flip-Flops and Related Devices (10.9 Flip-Flop Timing Parameters)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.6.6 Practical Timing Considerations with Flip-Flops)' },
    ],
    tags: ['setup time', 'hold time', 'clock-to-Q', 'slack', 'f_max', 'clock skew', 'metastability', 'MTBF', 'synchronizer', 'debouncing', 'timing analysis'],
    blocks: [
      {
        type: 'text',
        md:
          'In a synchronous circuit every bit lives a simple life: a clock edge releases it from one [[Flip-flop|flip-flop]], it runs through some combinational logic, and the **next** clock edge catches it in another flip-flop. Think of a relay race in which every runner must reach the next handover point before the starting gun fires again — and must not arrive so early that they knock the baton out of the hand of the runner still waiting there.\n\n' +
          'Those two conditions are the **setup check** (not too slow) and the **hold check** (not too fast). The [flip-flops lesson](#lesson-flip-flops) introduced them briefly; here we work with them the way timing tools do, then look at what happens when the rules are broken by signals that do not follow our clock at all.',
      },
      { type: 'text', md: '## Three numbers per flip-flop' },
      {
        type: 'table',
        caption: 'The timing parameters of an edge-triggered flip-flop (typical values for a modern FPGA are fractions of a nanosecond)',
        head: ['Parameter', 'Meaning', 'Measured'],
        rows: [
          ['[[Setup time]] $t_{su}$', 'D must be stable this long **before** the active edge', 'before the edge'],
          ['[[Hold time]] $t_h$', 'D must stay stable this long **after** the edge', 'after the edge'],
          ['[[Clock-to-Q delay]] $t_{cq}$', 'time from the edge until Q shows the new value; datasheets give a minimum $t_{cq,min}$ and a maximum $t_{cq,max}$', 'after the edge'],
        ],
      },
      {
        type: 'text',
        md: 'Combinational logic also has two delays that matter: the **longest** path $t_{logic,max}$ (the last output to settle — the propagation delay, see [gate timing](#lesson-gate-timing)) and the **shortest** path $t_{logic,min}$ (the first output to start changing — the contamination delay). The setup check uses the maximum delays, the hold check the minimum ones.',
      },
      {
        type: 'figure',
        svg: timesSvg(),
        caption: 'All five delays on one clock edge. D has to hold still inside the orange window. Q and the logic behind it each have an early time, when the old value starts to go, and a late time, when the new value is finally valid. The late times decide the setup check, the early times the hold check.',
      },
      { type: 'text', md: '## The setup check: is the clock slow enough?' },
      {
        type: 'text',
        md:
          'Follow one [[Register-to-register path|register-to-register path]]: flip-flop FF₁ launches new data at a clock edge, the logic computes, and FF₂ must capture the result at the **next** edge, one clock period $T$ later. The data needs $t_{cq}$ to leave FF₁ and $t_{logic,max}$ to get through the slowest path, and then it must wait at FF₂’s input for $t_{su}$ before the edge. Whatever time is left over is the **[[Slack|slack]]**:',
      },
      {
        type: 'formula',
        tex: R`T \ge t_{cq} + t_{logic,max} + t_{su} \qquad \text{setup slack} = T - (t_{cq} + t_{logic,max} + t_{su})`,
        caption: 'Setup check for one register-to-register path (no clock skew)',
        where: [['T', 'clock period'], ['t_{cq}', 'clock-to-Q delay of the launching flip-flop (maximum)'], ['t_{logic,max}', 'delay of the slowest logic path'], ['t_{su}', 'setup time of the capturing flip-flop']],
      },
      {
        type: 'figure',
        svg: setupSvg(),
        caption: 'One clock period as a budget. The data leaves FF₁ after $t_{cq}$, crosses the slowest logic path and must then wait $t_{su}$ at FF₂ before the next edge. Whatever is left of the period is the slack; if the three delays do not fit, the slack is negative.',
      },
      {
        type: 'text',
        md:
          'A real design has thousands of such paths. The one with the least slack — usually the longest logic path — limits the whole circuit and is called the [[Critical path|critical path]] (the same idea as in the [gate timing lesson](#lesson-gate-timing), now measured between flip-flops). The highest safe clock frequency follows from it:',
      },
      {
        type: 'formula',
        tex: R`f_{max} = \frac{1}{T_{min}} = \frac{1}{t_{cq} + t_{logic,max} + t_{su}}`,
        caption: 'Maximum clock frequency, set by the slowest register-to-register path',
        where: [['T_{min}', 'smallest clock period with zero setup slack']],
      },
      {
        type: 'example',
        title: 'Checking a path at two clock frequencies',
        problem: 'A path has $t_{cq} = 0.6\\text{ ns}$, a slowest logic path of $4.2\\text{ ns}$ and $t_{su} = 0.5\\text{ ns}$. What is $f_{max}$? What is the setup slack at 150 MHz and at 200 MHz?',
        steps: [
          '$T_{min} = 0.6 + 4.2 + 0.5 = 5.3\\text{ ns}$, so $f_{max} = 1/5.3\\text{ ns} \\approx 189\\text{ MHz}$.',
          'At 150 MHz, $T = 6.67\\text{ ns}$: slack $= 6.67 - 5.3 = +1.37\\text{ ns}$ ✓.',
          'At 200 MHz, $T = 5\\text{ ns}$: slack $= 5 - 5.3 = -0.3\\text{ ns}$ ✗ — the data arrives 0.3 ns too late and FF₂ may capture the old value or go metastable.',
        ],
        answer: '$f_{max} \\approx 189\\text{ MHz}$; slack +1.37 ns at 150 MHz, −0.3 ns (a violation) at 200 MHz.',
        figure: {
          svg: ex1Svg(),
          caption: 'The path of the problem with its three delays.',
        },
        solved: {
          svg: ex1SolvedSvg(),
          caption: 'The path needs 5.3 ns, whatever the clock does. A 150 MHz clock brings its next edge 1.37 ns later than that (green); a 200 MHz clock brings it 0.3 ns too early (red).',
        },
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Too slow? Pipeline it',
        md: 'If the slowest path cannot be made faster, split it in two with an extra register in the middle. Each half now has a whole clock period, so the clock can almost double. The result appears one clock later (more *latency*), but a new result still comes out every clock — the trick behind every fast processor and FPGA design.',
      },
      {
        type: 'figure',
        svg: pipelineSvg(),
        caption: 'Pipelining a path whose logic takes 8 ns. The register in the middle halves the logic that has to fit between two edges, so the minimum period drops from 10 ns to 6 ns. It does not drop to half, because every stage still pays its own clock-to-Q and setup time.',
      },
      { type: 'text', md: '## The hold check: is the fastest path slow enough?' },
      {
        type: 'text',
        md:
          'The same edge that makes FF₂ capture its input also makes FF₁ launch new data. FF₂ needs its input to stay put for $t_h$ after the edge. If the new data from FF₁ races through a **short** logic path and arrives before $t_h$ has passed, it overwrites the value FF₂ was supposed to capture. Both times are measured from the same edge, so the clock period does not appear:',
      },
      {
        type: 'formula',
        tex: R`t_{cq,min} + t_{logic,min} \ge t_h \qquad \text{hold slack} = t_{cq,min} + t_{logic,min} - t_h`,
        caption: 'Hold check for one register-to-register path (no clock skew)',
        where: [['t_{cq,min}', 'fastest clock-to-Q delay of the launching flip-flop'], ['t_{logic,min}', 'delay of the fastest logic path'], ['t_h', 'hold time of the capturing flip-flop']],
      },
      {
        type: 'figure',
        svg: holdSvg(),
        caption: 'The hold check at one edge. FF₂ is still taking in the old data during its hold time (orange) while FF₁ is already sending the next value. The new data must not reach FF₂ before the orange window has closed; the gap between the two is the hold slack.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'A hold violation cannot be fixed by slowing the clock',
        md: 'Setup problems disappear at a lower clock frequency; hold problems do not, because $T$ is not in the hold check. A chip with a hold violation fails at **every** frequency. The fix is in the hardware: add delay (buffers) to the short path or reduce the clock skew. Timing tools insert such buffers automatically.',
      },
      { type: 'text', md: '## Clock skew' },
      {
        type: 'text',
        md:
          'So far both flip-flops saw the clock edge at the same moment. In reality the clock travels through wires and buffers, and it reaches different flip-flops at slightly different times. The difference is the **[[Clock skew|clock skew]]**; here $t_{skew}$ = (arrival of the clock at the capturing FF₂) − (arrival at the launching FF₁).\n\n' +
          'A **positive** skew moves FF₂’s capturing edge later. That gives the slow path extra time (good for setup) but also keeps FF₂ waiting longer for the hold time to end while the fast data is already coming (bad for hold). A negative skew does the opposite.',
      },
      {
        type: 'figure',
        svg: skewSvg(),
        caption: 'Positive skew: the clock reaches FF₂ later than FF₁. Both windows of FF₂ move to the right with its clock. The setup window moves away from the slow data, which gains $t_{skew}$ of slack; the hold window moves toward the fast data, which loses the same amount.',
      },
      {
        type: 'formula',
        tex: R`T \ge t_{cq} + t_{logic,max} + t_{su} - t_{skew} \\ t_{cq,min} + t_{logic,min} \ge t_h + t_{skew}`,
        caption: 'Setup check (top) and hold check (bottom) with clock skew',
        where: [['t_{skew}', 'clock arrival at the capturing flip-flop minus clock arrival at the launching flip-flop']],
      },
      {
        type: 'sim',
        id: 'timing-budget',
        caption: 'The timing budget of one path. The slow and fast fronts race from FF₁ to FF₂ while the timing diagram marks the setup window before the capturing edge and the hold window after the edge that launched the data, as FF₂ sees it. Use the presets: make the clock too fast, then add a late clock at FF₂ and watch the hold slack go negative — and stay negative at any clock period.',
      },
      {
        type: 'example',
        title: 'A shift register that fails at every speed',
        problem: 'In a shift register each flip-flop drives the next one directly (no logic, $t_{logic,min} = 0$). The flip-flops have $t_{cq,min} = 0.3\\text{ ns}$ and $t_h = 0.1\\text{ ns}$. Check the hold time without skew, and with a clock that arrives $0.5\\text{ ns}$ later at the capturing flip-flop.',
        steps: [
          'No skew: hold slack $= 0.3 + 0 - 0.1 = +0.2\\text{ ns}$ ✓.',
          'With $t_{skew} = 0.5\\text{ ns}$: hold slack $= 0.3 + 0 - 0.1 - 0.5 = -0.3\\text{ ns}$ ✗.',
          'The new bit from the previous stage arrives 0.3 ns after the edge, but the capturing flip-flop’s own edge only comes 0.5 ns after that edge, and it still needs its old input for 0.1 ns more. The bit runs through two stages in one clock.',
          'Fix: route the clock so that it reaches the stages in the opposite order, or add at least 0.3 ns of buffer delay between the stages.',
        ],
        answer: '+0.2 ns without skew (fine); −0.3 ns with 0.5 ns of skew — a hold violation at any clock frequency.',
        figure: {
          svg: ex2Svg(),
          caption: 'Two neighboring stages of the shift register. In the second case the clock reaches FF₂ through a delay.',
        },
        solved: {
          svg: ex2SolvedSvg(),
          caption: 'Both cases on the same time axis, starting at FF₁’s clock edge. The new bit always arrives at 0.3 ns. Without skew the hold window of FF₂ is long over by then; with the late clock the window has not even begun, so FF₂ captures the new bit instead of the old one.',
        },
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A path fails its hold check. Which change fixes it?',
          choices: [
            'Adding a buffer delay in the logic path between the two flip-flops',
            'Lowering the clock frequency',
            'Raising the clock frequency',
            'Using a flip-flop with a shorter setup time',
          ],
          answer: 0,
          explain: 'The hold check $t_{cq,min} + t_{logic,min} \\ge t_h + t_{skew}$ contains no clock period, so frequency changes do nothing. Making the fastest path **slower** (or the skew smaller) is the fix.',
        },
      },
      { type: 'text', md: '## Metastability' },
      {
        type: 'text',
        md:
          'Timing analysis assumes that every input of a flip-flop comes from the same clock. A push button, a sensor, a serial line or a signal from a circuit with its own clock changes whenever it likes. Sooner or later it will change inside the setup/hold window, and then the flip-flop’s internal latch receives a push that is neither clearly 0 nor clearly 1.\n\n' +
          'The latch is two inverters in a loop: stable at 0, stable at 1, and *balanced* in between, like a ball on the top of a hill. A push close to the top leaves the output hanging near half the supply voltage for a while — the flip-flop is **[[Metastability|metastable]]** — until noise and the loop gain tip it to one side. The closer the push was to the balance point, the longer this takes; there is no upper limit, only a probability that shrinks **exponentially** with time: every extra time constant $\\tau$ of waiting divides the chance of still being undecided by $e \\approx 2.7$.',
      },
      {
        type: 'sim',
        id: 'metastability',
        params: { view: 'one' },
        caption: 'Move the data change Δ toward the clock edge. Outside the setup/hold window Q switches after the normal clock-to-Q delay; inside it, Q hangs near the middle before falling to 0 or 1. *Auto-sample with jitter* overlays many runs like an oscilloscope in persistence mode.',
      },
      {
        type: 'formula',
        tex: R`\text{MTBF} = \frac{e^{t_r/\tau}}{T_w \cdot f_{clk} \cdot f_{data}}`,
        caption: 'Mean time between synchronizer failures',
        where: [
          ['t_r', 'time the flip-flop is allowed to resolve before its output is used'],
          [R`\tau`, 'resolution time constant of the flip-flop (tens to hundreds of picoseconds)'],
          ['T_w', 'width of the window in which a data change can cause metastability'],
          ['f_{clk}, f_{data}', 'clock frequency and rate of input changes'],
        ],
      },
      {
        type: 'text',
        md: 'The formula reads: failures need an input change (rate $f_{data}$) that hits the window ($T_w f_{clk}$ is the fraction of time covered by windows) **and** stays undecided for longer than $t_r$. The [[MTBF]] is the average time between such events. Because $t_r$ sits in an exponent, a few extra nanoseconds of resolution time change the MTBF from seconds to longer than the age of the universe.',
      },
      { type: 'text', md: '## The two-flip-flop synchronizer' },
      {
        type: 'text',
        md:
          'We cannot prevent metastability, but we can wait for it to end. A **[[Synchronizer|synchronizer]]** samples the asynchronous signal with one flip-flop and then samples that flip-flop’s output with a second one, one clock later. The first flip-flop may go metastable; it then has almost a whole clock period to settle before the second one looks at it. Only the second flip-flop’s output is used by the rest of the circuit.',
      },
      {
        type: 'figure',
        svg: syncSvg(),
        caption: 'A two-flip-flop synchronizer. FF₁ may go metastable when the input changes near a clock edge; FF₂ samples it a full clock period later, by which time it has almost certainly settled. Whether $Q_1$ settles at 1 or falls back to 0, the logic only ever sees a clean $Q_2$, at most one clock later.',
      },
      {
        type: 'example',
        title: 'How much does the second flip-flop buy?',
        problem: 'A flip-flop has $\\tau = 0.2\\text{ ns}$ and $T_w = 0.1\\text{ ns}$. The clock runs at 100 MHz and an asynchronous input changes about $10^6$ times per second. (a) Logic uses the flip-flop output directly, leaving $t_r = 2\\text{ ns}$. (b) A second flip-flop is added, leaving $t_r = 9\\text{ ns}$. Find the MTBF in both cases.',
        steps: [
          'Denominator: $T_w f_{clk} f_{data} = 10^{-10} \\cdot 10^{8} \\cdot 10^{6} = 10^{4}\\text{ s}^{-1}$.',
          '(a) $e^{2/0.2} = e^{10} \\approx 22026$ → MTBF $\\approx 2.2\\text{ s}$. The system fails every couple of seconds!',
          '(b) $e^{9/0.2} = e^{45} \\approx 3.5 \\times 10^{19}$ → MTBF $\\approx 3.5 \\times 10^{15}\\text{ s}$, about $10^{8}$ years.',
          'The extra 7 ns multiply the MTBF by $e^{7/0.2} = e^{35} \\approx 1.6 \\times 10^{15}$.',
        ],
        answer: 'About 2 seconds with one flip-flop, about a hundred million years with two.',
        figure: {
          svg: mtbfSvg(),
          caption: 'The two cases inside one 10 ns clock period: how much of it is left for a metastable output to settle.',
        },
        solved: {
          svg: mtbfSolvedSvg(),
          caption: 'The MTBF formula drawn on a logarithmic scale. The extra 7 ns of settling time move the design from the bottom of the chart, a failure every 2 seconds, almost to the top.',
        },
      },
      {
        type: 'keys',
        title: 'On the calculator: case (a), $e^{t_r/\\tau} \\div (T_w \\cdot f_{clk} \\cdot f_{data})$',
        calc: 'exp(2/0.2)/(0.1e-9*100e6*1e6)',
        unit: 's',
        caption: 'The exponent $t_r/\\tau$ is a ratio of two times, so both may stay in nanoseconds. Below the line $T_w$ must be in seconds: 0.1 ns is keyed as 0.1 × 10⁻⁹. For case (b) change the 2 into a 9; the display then shows about 3.49 × 10¹⁵.',
      },
      {
        type: 'sim',
        id: 'metastability',
        params: { view: 'sync' },
        caption: 'The synchronizer at work. In the traces the metastable time is hugely exaggerated so that events are visible; the bar chart uses real numbers. Change the clock frequency and the resolution constant τ and watch the MTBF of one, two and three flip-flops.',
      },
      {
        type: 'steps',
        title: 'Rules for crossing into a clock domain',
        items: [
          { title: 'Synchronize every asynchronous input once', md: 'Each signal from outside the clock domain goes through its own two-flip-flop synchronizer (three at very high clock rates), and the rest of the design uses only the synchronized copy.' },
          { title: 'No logic between the synchronizer flip-flops', md: 'Every gate between FF₁ and FF₂ eats resolution time, which costs MTBF exponentially.' },
          { title: 'Never synchronize the bits of a bus separately', md: 'Each bit may resolve differently, so a changing number can be read as a mixture of old and new bits. Pass multi-bit values with a handshake, a FIFO, or as [[Gray code]], where only one bit changes at a time.' },
          { title: 'Accept the latency', md: 'The synchronized signal arrives one or two clocks late. For a button, a sensor or a slow control line this does not matter.' },
        ],
      },
      {
        type: 'figure',
        svg: busSvg(),
        caption: 'Rule 3 in a picture. A binary counter stepping from 7 to 8 changes all four bits, and four separate synchronizers can return any mixture of old and new bits. In Gray code the same step changes a single bit, so the worst that can happen is reading the old value once more.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'Adding a second flip-flop to a synchronizer makes metastability impossible.',
          answer: false,
          explain: 'Nothing makes it impossible: the resolution time has no upper limit. The second flip-flop gives the first one about a whole clock period to settle, which makes failures exponentially rarer — typically from seconds to millions of years.',
        },
      },
      { type: 'text', md: '## Switch bounce and debouncing' },
      {
        type: 'text',
        md:
          'A push-button is the most common asynchronous input of all, and it has a second problem: **[[Switch bounce|contact bounce]]**. The metal contacts hit, spring apart and hit again several times over a few milliseconds, so one press looks like a burst of presses. The [latches lesson](#lesson-latches) shows a hardware fix with an SR latch and a changeover switch. In a clocked design the usual fix is **[[Debouncing|debouncing]]** in logic:\n\n' +
          '1. Pass the raw button through a two-flip-flop synchronizer.\n' +
          '2. Compare the synchronized input with the current debounced output. While they agree, keep a counter at zero.\n' +
          '3. While they differ, count clock cycles. Only when the input has been different for, say, 10 ms without interruption, copy it to the output.\n\n' +
          'Every bounce resets the counter, so the output changes exactly once per press and once per release.',
      },
      {
        type: 'figure',
        svg: debounceSvg(),
        caption: 'The debouncer as a chain of stages. The synchronizer comes first, so that the counter only ever sees a signal that belongs to the clock; the counter then removes the bounces.',
      },
      {
        type: 'figure',
        svg: bounceSvg(),
        caption: 'A push-button with a pull-up resistor reads 0 while pressed. The raw contact bounces for a few milliseconds at each press and release; the debounced output changes once, 10 ms after the bouncing has stopped.',
      },
      {
        type: 'formula',
        tex: R`N = t_{stable} \cdot f_{clk} \qquad \text{counter bits} = \lceil \log_2 N \rceil`,
        caption: 'Size of the debounce counter',
        where: [['t_{stable}', 'how long the input must stay unchanged (longer than the worst bounce)'], ['N', 'number of clock cycles to count']],
      },
      {
        type: 'code',
        caption: 'A synchronizer and a counter debouncer. With a 50 MHz clock, 2¹⁹ cycles are about 10.5 ms.',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            'use ieee.numeric_std.all;\n' +
            '\n' +
            'entity debounce is\n' +
            '  generic (N : positive := 19);\n' +
            '  port (\n' +
            '    clk       : in  std_logic;\n' +
            '    btn_async : in  std_logic;  -- raw button: asynchronous, bouncing\n' +
            '    btn       : out std_logic   -- clean level, synchronous to clk\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of debounce is\n' +
            '  signal s1, s2 : std_logic := \'0\';  -- two-flip-flop synchronizer\n' +
            '  signal cnt    : unsigned(N-1 downto 0) := (others => \'0\');\n' +
            '  signal clean  : std_logic := \'0\';\n' +
            'begin\n' +
            '  process (clk)\n' +
            '  begin\n' +
            '    if rising_edge(clk) then\n' +
            '      s1 <= btn_async;\n' +
            '      s2 <= s1;\n' +
            '      if s2 = clean then\n' +
            '        cnt <= (others => \'0\');  -- nothing new: counter stays at 0\n' +
            '      else\n' +
            '        cnt <= cnt + 1;          -- input differs: measure how long\n' +
            '        if cnt = 2**N - 1 then   -- all ones: stable long enough\n' +
            '          clean <= s2;           -- accept the new level\n' +
            '        end if;\n' +
            '      end if;\n' +
            '    end if;\n' +
            '  end process;\n' +
            '  btn <= clean;\n' +
            'end architecture;' },
          { lang: 'verilog', code:
            'module debounce #(parameter N = 19) (\n' +
            '  input  wire clk,\n' +
            '  input  wire btn_async,      // raw button: asynchronous and bouncing\n' +
            '  output reg  btn = 1\'b0     // clean level, synchronous to clk\n' +
            ');\n' +
            '  reg s1 = 1\'b0, s2 = 1\'b0;   // two-flip-flop synchronizer\n' +
            '  reg [N-1:0] cnt = 0;\n' +
            '  always @(posedge clk) begin\n' +
            '    s1 <= btn_async;\n' +
            '    s2 <= s1;\n' +
            '    if (s2 == btn) cnt <= 0;            // nothing new: keep the counter at 0\n' +
            '    else begin\n' +
            '      cnt <= cnt + 1\'b1;               // input differs: measure for how long\n' +
            '      if (&cnt) btn <= s2;              // all ones: stable long enough, accept\n' +
            '    end\n' +
            '  end\n' +
            'endmodule' },
        ],
      },
      {
        type: 'keypoints',
        items: [
          R`A flip-flop needs D stable $t_{su}$ before and $t_h$ after the edge; its output follows $t_{cq}$ after the edge.`,
          R`Setup check: $T \ge t_{cq} + t_{logic,max} + t_{su} - t_{skew}$. The path with the least slack is the critical path and sets $f_{max}$.`,
          R`Hold check: $t_{cq,min} + t_{logic,min} \ge t_h + t_{skew}$. It has no $T$ in it, so slowing the clock never fixes a hold violation.`,
          'Positive skew (capturing clock late) helps setup and hurts hold; buffers in short paths and careful clock trees fix hold problems.',
          'An input that changes inside the setup/hold window can leave a flip-flop metastable for an unbounded but exponentially unlikely time.',
          R`MTBF $= e^{t_r/\tau} / (T_w f_{clk} f_{data})$: a two-flip-flop synchronizer adds almost a clock period of $t_r$ and turns seconds into millions of years.`,
          'Debounce buttons in logic: synchronize, then accept a new level only after it has been stable for several milliseconds.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which flip-flop parameter describes how long D must be stable **before** the clock edge?',
        choices: ['Setup time', 'Hold time', 'Clock-to-Q delay', 'Clock skew'],
        answer: 0,
        explain: 'Setup time comes before the edge, hold time after it; clock-to-Q is the output delay and skew is a property of the clock network.',
      },
      {
        type: 'numeric',
        q: 'A path has $t_{cq} = 0.5\\text{ ns}$, a slowest logic path of $3.0\\text{ ns}$ and $t_{su} = 0.5\\text{ ns}$, with no skew. What is $f_{max}$?',
        answer: 250e6,
        unit: 'Hz',
        tolerance: 0.01,
        calc: '1/(0.5e-9+3e-9+0.5e-9)',
        explain: '$T_{min} = 0.5 + 3.0 + 0.5 = 4\\text{ ns}$, so $f_{max} = 1/4\\text{ ns} = 250\\text{ MHz}$.',
      },
      {
        type: 'numeric',
        q: 'The clock period is 5 ns. A path has $t_{cq} = 0.7\\text{ ns}$, $t_{logic,max} = 3.6\\text{ ns}$ and $t_{su} = 0.4\\text{ ns}$. What is the setup slack?',
        answer: 0.3,
        unit: 'ns',
        tolerance: 0.02,
        calc: { expr: '5-(0.7+3.6+0.4)' },
        explain: 'Slack $= 5 - (0.7 + 3.6 + 0.4) = 0.3\\text{ ns}$ — positive, so the path meets timing.',
      },
      {
        type: 'tf',
        q: 'A hold-time violation can be fixed by lowering the clock frequency.',
        answer: false,
        explain: 'The hold check compares two times measured from the **same** clock edge; the clock period does not appear in it. Only more delay in the short path or less skew helps.',
      },
      {
        type: 'mcq',
        q: 'The clock reaches the capturing flip-flop 0.4 ns later than the launching flip-flop. What does this do to the two timing checks?',
        choices: [
          'Setup slack grows by 0.4 ns, hold slack shrinks by 0.4 ns',
          'Setup slack shrinks by 0.4 ns, hold slack grows by 0.4 ns',
          'Both slacks shrink by 0.4 ns',
          'Neither changes, because skew only affects the clock',
        ],
        answer: 0,
        explain: 'The capturing edge comes later, so the slow data has more time (setup improves) but the capturing flip-flop also needs its old input for longer while the fast data is already on its way (hold gets worse).',
      },
      {
        type: 'match',
        q: 'Match each term with its meaning.',
        pairs: [
          ['Clock-to-Q delay', 'time from the clock edge until the output changes'],
          ['Hold time', 'how long the input must stay stable after the edge'],
          ['Slack', 'time to spare in a timing check'],
          ['Clock skew', 'difference in clock arrival time between two flip-flops'],
        ],
        explain: 'These four numbers are all you need to check a register-to-register path.',
      },
      {
        type: 'multi',
        q: 'Which are good practice for bringing an asynchronous signal into a clocked design? Select all that apply.',
        choices: [
          'Pass it through two flip-flops in series before using it',
          'Put no logic between the two synchronizer flip-flops',
          'Synchronize each bit of a changing 8-bit counter value separately',
          'Use only the synchronized copy in the rest of the design',
        ],
        answer: [0, 1, 3],
        explain: 'A two-flip-flop chain with nothing in between gives the most resolution time. Bits of a bus synchronized separately can resolve differently and give a mixture of old and new bits, so buses need a handshake, a FIFO or Gray code.',
      },
      {
        type: 'order',
        q: 'Put the stages of a button input in a clocked design in order, from the button to the logic that uses it.',
        items: [
          'The raw, bouncing switch contact',
          'The first synchronizer flip-flop (may go metastable)',
          'The second synchronizer flip-flop',
          'The debounce counter that waits for a stable level',
          'The clean, synchronous button signal used by the design',
        ],
        explain: 'Synchronize first, so that the debounce logic only ever sees a signal that belongs to the clock domain; then filter out the bounces.',
      },
      {
        type: 'numeric',
        q: 'A synchronizer flip-flop has a resolution time constant $\\tau = 0.25\\text{ ns}$. Adding a second flip-flop gives it 8 ns more time to resolve. By roughly what factor does the MTBF increase? (Give the number, e.g. 1e12.)',
        answer: Math.exp(32),
        tolerance: 0.05,
        calc: 'exp(8/0.25)',
        explain: 'The MTBF grows by $e^{\\Delta t_r / \\tau} = e^{8/0.25} = e^{32} \\approx 7.9 \\times 10^{13}$.',
      },
      { type: 'gen', exercise: 'setup-slack' },
    ],
  });
})();
