/* Combinational building blocks — lesson: Multiplexers and demultiplexers */
(function () {
  'use strict';
  const R = String.raw;

  const F = EL.blocksFigs;
  const S = F.S;
  const C = F.C;

  /* A 2-to-1 multiplexer three ways, with S = 1: a changeover switch, the symbol, and the AND-OR gates. */
  function mux2Svg() {
    const W = 720, H = 250;
    let s = '';
    s += F.title(120, 26, 'As a switch') + F.title(360, 26, 'As a symbol') + F.title(604, 26, 'As gates');
    s += F.divider(240, 14, 240, H - 14) + F.divider(486, 14, 486, H - 14);
    // 1. the switch: S = 1 puts the wiper on the D1 contact
    s += S.wire([[62, 90], [98, 90]]) + S.wire([[62, 150], [98, 150]], { color: C.acc, width: 2.6 });
    s += F.name(54, 95, 'D_0', { anchor: 'end' }) + F.name(54, 155, 'D_1', { anchor: 'end', color: C.acc });
    s += S.line(170, 120, 102, 91, { color: C.muted, width: 1.6, dash: '4 4' });
    s += S.line(170, 120, 103, 149, { color: C.acc, width: 3.2 });
    s += S.wire([[170, 120], [204, 120]], { color: C.acc, width: 2.6 });
    s += S.circle(98, 90, 4.2, { fill: C.bg, width: 1.8 }) + S.circle(98, 150, 4.2, { fill: C.bg, width: 1.8, color: C.acc }) + S.circle(170, 120, 4.2, { fill: C.bg, width: 1.8, color: C.acc });
    s += F.name(212, 125, 'Y', { color: C.acc });
    s += S.line(136, 137, 136, 180, { color: C.ana, width: 1.6, dash: '3 4' });
    s += F.name(136, 198, 'S = 1', { anchor: 'middle', color: C.ana });
    s += F.note(120, 232, 'the select line moves the switch');
    // 2. the symbol
    const m = F.mux(330, 70, { n: 2, w: 52, h: 100 });
    s += S.wire([[296, m.ins[0][1]], m.ins[0]]) + S.wire([[296, m.ins[1][1]], m.ins[1]], { color: C.acc, width: 2.6 });
    s += F.name(288, m.ins[0][1] + 5, 'D_0', { anchor: 'end' }) + F.name(288, m.ins[1][1] + 5, 'D_1', { anchor: 'end', color: C.acc });
    s += m.svg;
    s += S.line(m.ins[1][0] + 18, m.ins[1][1], m.out[0] - 3, m.out[1], { color: C.acc, width: 2.4 });
    s += S.wire([m.out, [416, m.out[1]]], { color: C.acc, width: 2.6 }) + F.name(424, m.out[1] + 5, 'Y', { color: C.acc });
    const sp = m.sel(0.5);
    s += S.wire([sp, [sp[0], 184]], { color: C.ana }) + F.name(sp[0], 202, 'S = 1', { anchor: 'middle', color: C.ana });
    s += F.note(363, 232, 'the numbers name the inputs');
    // 3. the gates: Y = ~S·D0 + S·D1
    const g1 = S.gate('and', 584, 88, { h: 36 });
    const g2 = S.gate('and', 584, 152, { h: 36, color: C.acc });
    const go = S.gate('or', 648, 120, { h: 40 });
    const inv = S.gate('not', 544, g1.ins[1][1], { h: 20 });
    s += S.wire([[524, g1.ins[0][1]], g1.ins[0]]) + F.name(516, g1.ins[0][1] + 5, 'D_0', { anchor: 'end' });
    s += S.wire([[524, g2.ins[1][1]], g2.ins[1]], { color: C.acc, width: 2.6 }) + F.name(516, g2.ins[1][1] + 5, 'D_1', { anchor: 'end', color: C.acc });
    s += S.wire([[534, 196], [534, g1.ins[1][1]], inv.ins[0]], { color: C.ana }) + S.wire([[534, g2.ins[0][1]], g2.ins[0]], { color: C.ana }) + S.dot(534, g2.ins[0][1], { color: C.ana });
    s += S.wire([inv.out, g1.ins[1]], { color: C.ana });
    s += F.name(534, 214, 'S = 1', { anchor: 'middle', color: C.ana });
    s += F.route(g1.out, go.ins[0], 634) + F.route(g2.out, go.ins[1], 634, { color: C.acc, width: 2.6 });
    s += S.wire([go.out, [702, 120]], { color: C.acc, width: 2.6 }) + F.name(706, 125, 'Y', { color: C.acc });
    s += g1.svg + g2.svg + go.svg + inv.svg;
    s += F.note(g1.x + 17, g1.y - 24, 'closed') + F.t(g2.x + 17, g2.y + 36, 'open', { size: 12.5, anchor: 'middle', color: C.acc });
    s += S.fx(604, 236, 'Y = ~S·D_0 + S·D_1', { size: 15, anchor: 'middle' });
    return F.fig(W, H, 'A 2-to-1 multiplexer drawn three ways with the select line S at 1: as a changeover switch resting on the D1 contact, as the trapezoid symbol, and as two AND gates, an inverter and an OR gate in which the AND gate of D1 is open.', s);
  }

  /* An 8-to-1 multiplexer built as a tree: two 4:1 muxes and a 2:1 mux, with the select code 110 (input 6). */
  function muxTreeSvg() {
    const W = 720, H = 346;
    let s = '';
    const A = F.mux(190, 18, { n: 4, w: 60, h: 124 });
    const B = F.mux(190, 180, { n: 4, w: 60, h: 124 });
    const M = F.mux(420, 106, { n: 2, w: 54, h: 110, color: C.acc });
    [A, B].forEach((m, k) => {
      m.ins.forEach((p, i) => {
        const n = k * 4 + i;
        const hot = n === 6;
        s += S.wire([[146, p[1]], p], hot ? { color: C.acc, width: 2.6 } : {});
        s += F.name(138, p[1] + 5, 'D_' + n, { anchor: 'end', color: hot ? C.acc : n === 2 ? C.ink : C.muted });
      });
    });
    // the outputs of the first level into the 2:1 mux
    s += F.route(A.out, M.ins[0], 330) + F.route(B.out, M.ins[1], 356, { color: C.acc, width: 2.6 });
    s += A.svg + B.svg + M.svg;
    // which input each mux passes
    s += S.line(A.ins[2][0] + 20, A.ins[2][1], A.out[0] - 3, A.out[1], { color: C.ink, width: 2 });
    s += S.line(B.ins[2][0] + 20, B.ins[2][1], B.out[0] - 3, B.out[1], { color: C.acc, width: 2.4 });
    s += S.line(M.ins[1][0] + 18, M.ins[1][1], M.out[0] - 3, M.out[1], { color: C.acc, width: 2.4 });
    s += S.fx(262, A.out[1] - 10, 'Y_a = D_2', { size: 15 }) + S.fx(262, B.out[1] + 23, 'Y_b = D_6', { size: 15, color: C.acc });
    s += S.wire([M.out, [540, M.out[1]]], { color: C.acc, width: 2.6 }) + S.fx(548, M.out[1] + 5, 'Y = D_6', { size: 15, color: C.acc });
    s += F.note(220, 12, '4-to-1', { size: 12 }) + F.note(220, 174, '4-to-1', { size: 12 }) + F.t(447, 98, '2-to-1', { size: 12, anchor: 'middle', color: C.acc });
    // select lines: the low bits go to both first-level muxes, the high bit to the last one
    const sa = A.sel(0.5), sb = B.sel(0.5), sm = M.sel(0.5);
    s += S.wire([sa, [sa[0], 160], [84, 160]], { color: C.ana }) + S.wire([sb, [sb[0], 322], [84, 322], [84, 160]], { color: C.ana });
    s += S.dot(84, 240, { color: C.ana }) + S.wire([[84, 240], [72, 240]], { color: C.ana });
    s += S.fx(66, 236, 'S_1S_0', { size: 15, anchor: 'end', color: C.ana }) + F.t(66, 256, '= 10', { size: 13, weight: 700, anchor: 'end', color: C.ana });
    s += S.wire([sm, [sm[0], 262]], { color: C.ana });
    s += S.fx(sm[0] - 8, 282, 'S_2', { size: 15, anchor: 'end', color: C.ana }) + F.t(sm[0] - 4, 282, '= 1  (the top bit)', { size: 13, weight: 700, color: C.ana });
    s += F.note(548, 56, 'the low bits pick one', { anchor: 'start' }) + F.note(548, 73, 'input in each group', { anchor: 'start' });
    s += F.note(548, 236, 'the top bit picks', { anchor: 'start' }) + F.note(548, 253, 'the group', { anchor: 'start' });
    return F.fig(W, H, 'An 8-to-1 multiplexer built from two 4-to-1 multiplexers and one 2-to-1 multiplexer. With the select code 110 both 4-to-1 multiplexers pass their input number 2, D2 and D6, and the 2-to-1 multiplexer passes the lower one, so Y equals D6.', s);
  }

  /* The worked example F = Σm(0, 3, 4, 5) on a 4-to-1 mux: the truth table in pairs and the wiring that follows. */
  function muxFunctionSvg() {
    const W = 620, H = 352;
    let s = '';
    const Fv = [1, 0, 0, 1, 1, 1, 0, 0];
    const y0 = 62, rh = 28;
    const pairText = ['F = ~C', 'F = C', 'F = 1', 'F = 0'];
    s += F.title(118, 24, 'Truth table, rows in pairs') + F.title(456, 24, 'One multiplexer, one inverter');
    s += S.fx(110, 50, 'A', { size: 15, anchor: 'middle' }) + S.fx(136, 50, 'B', { size: 15, anchor: 'middle' }) + S.fx(162, 50, 'C', { size: 15, anchor: 'middle' }) + S.fx(204, 50, 'F', { size: 15, anchor: 'middle' });
    s += F.note(64, 49, 'row', { size: 12 });
    s += S.line(40, 57, 224, 57, { color: C.muted, width: 1.2 });
    const m = F.mux(430, y0 - 10, { n: 4, w: 64, h: 4 * 2 * rh + 38, padB: 28, labels: false });
    for (let k = 0; k < 4; k++) {
      const yt = y0 + k * 2 * rh;
      if (k % 2 === 0) s += F.area(40, yt + 2, 184, 2 * rh - 4, C.muted, 0.1);
      for (let r = 2 * k; r < 2 * k + 2; r++) {
        const yy = y0 + r * rh + rh / 2 + 5;
        s += S.text(64, yy, String(r), { size: 13, mono: true, anchor: 'middle', color: C.muted, raw: true });
        [r >> 2 & 1, r >> 1 & 1, r & 1].forEach((b, j) => (s += S.text(110 + j * 26, yy, String(b), { size: 15, weight: j === 2 ? 700 : 500, mono: true, anchor: 'middle', color: j === 2 ? C.ana : C.ink, raw: true })));
        s += S.text(204, yy, String(Fv[r]), { size: 15, weight: 700, mono: true, anchor: 'middle', color: Fv[r] ? C.acc : C.muted, raw: true });
      }
      const yc = yt + rh;
      s += S.path('M230,' + (yt + 6) + ' H236 V' + (yt + 2 * rh - 6) + ' H230', { color: C.muted, width: 1.6 });
      s += S.fx(246, yc + 5, pairText[k], { size: 15, color: C.acc });
      s += S.arrow(306, yc, 330, yc, { color: C.muted, width: 1.6, head: 7 });
    }
    // wiring of the data inputs
    const [d0, d1, d2, d3] = m.ins;
    const inv = S.gate('not', 362, d0[1], { h: 22 });
    s += S.wire([[346, 320], [346, d0[1]], inv.ins[0]], { color: C.ana }) + S.wire([inv.out, d0], { color: C.ana }) + S.wire([[346, d1[1]], d1], { color: C.ana }) + S.dot(346, d1[1], { color: C.ana });
    s += S.fx(346, 340, 'C', { size: 15, anchor: 'middle', color: C.ana });
    s += S.fx(408, d0[1] - 8, '~C', { size: 15, anchor: 'middle', color: C.ana });
    s += S.wire([[392, d2[1]], d2]) + S.wire([[392, d3[1]], d3]);
    s += F.val(380, d2[1] + 5, '1', { color: C.ink, size: 15 }) + F.val(380, d3[1] + 5, '0', { color: C.ink, size: 15 });
    s += F.note(372, d2[1] + 24, 'supply', { size: 12 }) + F.note(372, d3[1] + 24, 'ground', { size: 12 });
    s += m.svg + inv.svg;
    m.ins.forEach((p, i) => (s += F.name(p[0] + 7, p[1] + 5, 'D_' + i)));
    const s1 = m.sel(0.3), s0 = m.sel(0.7);
    s += S.wire([s1, [s1[0], 322]]) + S.wire([s0, [s0[0], 322]]);
    s += S.fx(s1[0], 340, 'A', { size: 15, anchor: 'middle' }) + S.fx(s0[0], 340, 'B', { size: 15, anchor: 'middle' });
    s += F.name(s1[0] - 1, s1[1] - 7, 'S_1', { anchor: 'middle', color: C.muted }) + F.name(s0[0] + 3, s0[1] - 7, 'S_0', { anchor: 'middle', color: C.muted });
    s += S.wire([m.out, [548, m.out[1]]], { color: C.acc, width: 2.6 }) + S.fx(556, m.out[1] + 5, 'F', { size: 16, color: C.acc });
    return F.fig(W, H, 'The truth table of F with its eight rows grouped in four pairs that share A and B. In the pairs F equals not C, C, 1 and 0, and these four signals are wired to the data inputs D0 to D3 of a 4-to-1 multiplexer whose select lines are A and B.', s);
  }

  /* Two routing jobs: a bus made with a multiplexer, and one line shared in turns by a mux and a demux. */
  function routingSvg() {
    const W = 740, H = 300;
    let s = '';
    s += F.title(170, 26, 'A bus: one source at a time') + F.title(556, 26, 'One line shared in turns');
    s += F.divider(350, 14, 350, H - 14);
    // left: four registers, a mux, an adder
    const m = F.mux(136, 52, { n: 4, w: 54, h: 188, labels: false });
    m.ins.forEach((p, i) => {
      const hot = i === 1;
      s += F.box(22, p[1] - 15, 64, 30, { color: hot ? C.acc : C.ink, rx: 5 });
      s += S.text(54, p[1] + 5, 'R' + i, { size: 13.5, weight: 700, anchor: 'middle', color: hot ? C.acc : C.ink, raw: true });
      s += S.wire([[86, p[1]], p], { color: hot ? C.acc : C.wire, width: 3 });
    });
    s += m.svg;
    s += S.line(m.ins[1][0] + 8, m.ins[1][1], m.out[0] - 3, m.out[1], { color: C.acc, width: 2.4 });
    s += F.box(240, 110, 76, 72, { rx: 5 }) + F.title(278, 151, 'adder');
    s += S.wire([m.out, [240, m.out[1]]], { color: C.acc, width: 3 });
    s += S.wire([[278, 86], [278, 110]], { width: 3 }) + F.note(278, 62, 'the other', { size: 12 }) + F.note(278, 78, 'operand', { size: 12 });
    s += S.arrow(316, 146, 340, 146, { color: C.wire, width: 3, head: 9 });
    const sp = m.sel(0.5);
    s += S.wire([sp, [sp[0], 256]], { color: C.ana });
    s += F.t(sp[0], 274, 'select = 01', { size: 13, weight: 700, anchor: 'middle', color: C.ana }) + F.note(sp[0], 291, 'from the control logic', { size: 12 });
    // right: mux, one line, demux, both stepped by the same counter
    const a = F.mux(418, 62, { n: 4, w: 50, h: 150, labels: false });
    const b = F.mux(646, 62, { n: 4, w: 50, h: 150, labels: false, flip: true });
    const names = ['A', 'B', 'C', 'D'];
    a.ins.forEach((p, i) => {
      const hot = i === 2;
      s += S.wire([[392, p[1]], p], hot ? { color: C.acc, width: 2.6 } : {}) + F.name(384, p[1] + 5, names[i], { anchor: 'end', color: hot ? C.acc : C.ink });
    });
    b.ins.forEach((p, i) => {
      const hot = i === 2;
      s += S.wire([p, [722, p[1]]], hot ? { color: C.acc, width: 2.6 } : {}) + F.name(728, p[1] + 5, names[i], { color: hot ? C.acc : C.ink });
    });
    s += a.svg + b.svg;
    s += S.line(a.ins[2][0] + 6, a.ins[2][1], a.out[0] - 3, a.out[1], { color: C.acc, width: 2.4 }) + S.line(b.out[0] + 3, b.out[1], b.ins[2][0] - 6, b.ins[2][1], { color: C.acc, width: 2.4 });
    s += S.wire([a.out, b.out], { color: C.acc, width: 2.6 });
    s += F.t(557, a.out[1] - 9, 'one line', { size: 12.5, anchor: 'middle', color: C.acc });
    s += F.note(443, 54, 'mux', { size: 12 }) + F.note(671, 54, 'demux', { size: 12 });
    s += F.box(512, 236, 90, 34, { rx: 5 }) + F.title(557, 258, 'counter', { size: 13 });
    const sa = a.sel(0.5), sb = b.sel(0.5);
    s += S.wire([sa, [sa[0], 253], [512, 253]], { color: C.ana }) + S.wire([sb, [sb[0], 253], [602, 253]], { color: C.ana });
    s += F.t(557, 289, 'both select lines: 10', { size: 12.5, weight: 700, anchor: 'middle', color: C.ana });
    return F.fig(W, H, 'Left: four registers R0 to R3 feed a multiplexer in front of an adder input; with select 01 only R1 reaches the adder. Right: a multiplexer and a demultiplexer joined by one line and stepped by the same counter; with select 10 source C is connected to destination C.', s);
  }

  EL.lesson({
    id: 'multiplexers',
    subcategory: 'combinational',
    title: 'Multiplexers and demultiplexers',
    summary: 'Choosing one of many signals with select lines: 2-to-1 and 4-to-1 multiplexers, their gate-level structure, mux trees, implementing logic functions with a mux, and demultiplexers for routing data.',
    level: 'beginner',
    minutes: 35,
    objectives: [
      'Describe what a multiplexer does and how many select lines a given number of inputs needs',
      'Write the Boolean expression of a 2-to-1 and a 4-to-1 multiplexer and draw its AND–OR structure',
      'Build a larger multiplexer from smaller ones (a mux tree)',
      'Implement a logic function of n variables with a multiplexer that has n − 1 select lines',
      'Explain what a demultiplexer does and how it relates to a decoder',
      'Recognize multiplexers as the routing switches of buses and FPGAs',
    ],
    references: [
      { book: 'brown', where: 'Chapter 4, sections 4.1 Multiplexers (including synthesis of logic functions using multiplexers) and 4.2.1 Demultiplexers' },
      { book: 'mano', where: 'Chapter 3, section 3-7 Selecting (multiplexers and their use to implement functions)' },
      { book: 'hwang', where: 'Chapter 4, section 4.9 Multiplexer' },
      { book: 'merrick', where: 'Chapter 6, Multiplexers and Demultiplexers (implementing a mux and a demux in Verilog and VHDL)' },
      { book: 'kleitz', where: 'Chapter 8, Code Converters, Multiplexers, and Demultiplexers (8-7 Multiplexers, 8-8 Demultiplexers)' },
      { book: 'maini', where: 'Chapter 8, Multiplexers and Demultiplexers (8.1 Multiplexer, 8.3 Demultiplexers and Decoders)' },
      { book: 'sarkar', where: 'Chapter 1, Combinational Circuits (1.29 Multiplexer Design Procedure and Applications, 1.30 Demultiplexers and Their Applications)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.3.1 Multiplexers (Data Selectors) and Bilateral Switches, 12.3.2 Demultiplexers (Data Distributors) and Decoders)' },
    ],
    tags: ['multiplexer', 'mux', 'demultiplexer', 'select lines', 'data selector', 'bus'],
    blocks: [
      {
        type: 'text',
        md:
          'Picture the input selector on a stereo amplifier: several sources are plugged in at the back, one knob decides which of them reaches the speakers. A [[Multiplexer|multiplexer]] (or **mux**) is the digital version of that knob. It has several **data inputs**, one **output**, and a few [[Select line|select lines]] that carry a binary number — the number of the input that is passed through.\n\n' +
          'Nothing is stored and nothing is computed: the output simply *is* the chosen input, a few gate delays later. That makes the multiplexer one of the most useful parts in digital design. Whenever a circuit has to choose — which register feeds an adder, which sensor is read, which bit is sent next on a serial line — there is a mux.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Counting select lines',
        md: R`With $n$ select lines you can name $2^{n}$ inputs. So a 2-input mux needs 1 select line, a 4-input mux needs 2, an 8-input mux needs 3, and a 16-input mux needs 4. Turned around: an $N$-input mux needs $\text{log}_{2}\,N$ select lines (rounded up) — the number of bits needed to count from 0 to $N-1$.`,
      },
      { type: 'text', md: '## The 2-to-1 multiplexer' },
      {
        type: 'text',
        md: R`The smallest mux has two data inputs $D_0$, $D_1$ and one select line $S$. When $S = 0$ the output follows $D_0$; when $S = 1$ it follows $D_1$. In words: “$D_0$ AND not-$S$, OR $D_1$ AND $S$”. Each AND gate acts as a gate that is opened by one value of $S$ — exactly one of them is open at any moment, and the OR gate collects whichever one is.`,
      },
      {
        type: 'formula',
        tex: R`Y = \overline{S}\,D_0 + S\,D_1`,
        caption: '2-to-1 multiplexer',
        where: [['S', 'select line'], ['D_0, D_1', 'data inputs'], ['Y', 'output']],
      },
      {
        type: 'table',
        caption: 'Compact function table of a 2-to-1 mux. Writing the data inputs into the output column saves listing all eight rows.',
        head: ['S', 'Y'],
        rows: [['0', '$D_0$'], ['1', '$D_1$']],
      },
      {
        type: 'figure',
        svg: mux2Svg(),
        caption: 'The same 2-to-1 multiplexer three ways, with S = 1. As gates, S opens the AND gate of $D_1$ and its complement closes the AND gate of $D_0$, so only $D_1$ reaches the OR gate.',
      },
      { type: 'text', md: '## The 4-to-1 multiplexer, gate by gate' },
      {
        type: 'text',
        md: R`With two select lines $S_1 S_0$ there are four data inputs. The structure is the same idea scaled up: **one AND gate per data input**, each enabled by one combination of the select lines, followed by a single OR gate. The select lines and their complements (made by two inverters) run past the AND gates as vertical “rails”, and each AND gate taps the two rails that spell its own number.`,
      },
      {
        type: 'formula',
        tex: R`Y = m_0 D_0 + m_1 D_1 + m_2 D_2 + m_3 D_3`,
        caption: R`4-to-1 multiplexer: each term is one AND gate, enabled by one minterm $m_i$ of the select lines`,
        where: [
          ['m_0', R`$\overline{S_1}\,\overline{S_0}$ (select = 00)`],
          ['m_1', R`$\overline{S_1}\,S_0$ (select = 01)`],
          ['m_2', R`$S_1\,\overline{S_0}$ (select = 10)`],
          ['m_3', R`$S_1\,S_0$ (select = 11)`],
        ],
      },
      {
        type: 'sim',
        id: 'mux-demux',
        params: { mode: 'mux' },
        caption: 'Set the data bits D₃–D₀ and the select lines S₁, S₀. The highlighted path shows the one AND gate that is open; dots travel along it, and changes ripple through the gates with a visible delay. Change a data input that is *not* selected and watch nothing happen at the output.',
      },
      {
        type: 'table',
        caption: 'Function table of the 4-to-1 multiplexer',
        head: ['$S_1$', '$S_0$', 'AND gate that is enabled', 'Y'],
        rows: [
          ['0', '0', '$\\overline{S_1}\\,\\overline{S_0}\\,D_0$', '$D_0$'],
          ['0', '1', '$\\overline{S_1}\\,S_0\\,D_1$', '$D_1$'],
          ['1', '0', '$S_1\\,\\overline{S_0}\\,D_2$', '$D_2$'],
          ['1', '1', '$S_1\\,S_0\\,D_3$', '$D_3$'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 4-to-1 mux has $D_3D_2D_1D_0 = 0110$ and $S_1S_0 = 01$. What is the output?',
          choices: ['0', '1', 'It depends on $D_0$ and $D_1$ together', 'Both 0 and 1 (conflict)'],
          answer: 1,
          explain: 'S₁S₀ = 01 is the number 1, so the output copies D₁. In the pattern D₃D₂D₁D₀ = 0110, D₁ is the second bit from the right: **1**.',
        },
      },
      { type: 'text', md: '## Bigger multiplexers: mux trees' },
      {
        type: 'text',
        md:
          'Integrated multiplexers come with 2, 4, 8 or 16 inputs, but you can always build a larger one from smaller ones. Arrange them as a **tree**: the first level of muxes uses the **low** select bits to pick one input inside each group, and the next level uses the **high** bits to pick which group wins.\n\n' +
          'For an 8-to-1 mux, two 4-to-1 muxes share $S_1S_0$ and pick one input from $D_0$–$D_3$ and one from $D_4$–$D_7$; a 2-to-1 mux controlled by $S_2$ chooses between them. A 16-to-1 mux can be made from five 4-to-1 muxes: four in the first level, one in the second.',
      },
      {
        type: 'figure',
        svg: muxTreeSvg(),
        caption: 'An 8-to-1 multiplexer as a tree, with the select code $S_2S_1S_0 = 110$ (6). Both first-level muxes pass their input number 2 ($D_2$ and $D_6$); $S_2 = 1$ then chooses the lower one, so $Y = D_6$.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'How many 2-to-1 multiplexers do you need to build an 8-to-1 multiplexer as a tree?',
          answer: 7,
          placeholder: 'a whole number',
          tolerance: 0,
          calc: '8-1',
          explain: 'First level: 4 muxes (8 inputs → 4 signals), second level: 2 (→ 2 signals), last level: 1. 4 + 2 + 1 = **7**. In general a tree of 2-to-1 muxes for N inputs needs N − 1 of them.',
        },
      },
      { type: 'text', md: '## Implementing a logic function with a mux' },
      {
        type: 'text',
        md:
          'A mux is a *universal* logic block. Connect the variables of a function to the select lines and wire each data input to the function’s value for that row of the [[Truth table|truth table]] (a constant 0 or 1). The mux then *looks up* the answer — exactly how the look-up tables inside an [[FPGA]] work.\n\n' +
          'There is a neat saving: a function of $n$ variables only needs a mux with $n-1$ select lines. Use all variables but the last as the select lines. Each select combination then covers **two** rows of the truth table that differ only in the last variable, say $C$. In those two rows the function can only behave in four ways — always 0, always 1, equal to $C$, or equal to $\\overline{C}$ — so each data input is connected to $0$, $1$, $C$ or $\\overline{C}$.',
      },
      {
        type: 'example',
        title: 'A 3-variable function on a 4-to-1 mux',
        problem: R`Implement $F(A,B,C) = \sum m(0, 3, 4, 5)$ — it is 1 for the input numbers 0, 3, 4 and 5 — with one 4-to-1 multiplexer and, if needed, one inverter.`,
        steps: [
          'Use $A$ and $B$ as the select lines ($S_1 = A$, $S_0 = B$). Each combination of $A B$ selects one data input and covers two rows of the truth table: $C = 0$ and $C = 1$.',
          R`$AB = 00$ covers rows 0 and 1: $F = 1$ for row 0 ($C=0$) and $F = 0$ for row 1 ($C=1$). So $F = \overline{C}$ → connect $D_0 = \overline{C}$.`,
          R`$AB = 01$ covers rows 2 and 3: $F = 0$ then $1$, so $F = C$ → $D_1 = C$.`,
          R`$AB = 10$ covers rows 4 and 5: $F = 1$ in both → $D_2 = 1$ (tie to the supply).`,
          R`$AB = 11$ covers rows 6 and 7: $F = 0$ in both → $D_3 = 0$ (tie to ground).`,
          'Check one row: $A B C = 0 1 1$ (row 3) selects $D_1 = C = 1$ ✓. Row 7 ($111$) selects $D_3 = 0$ ✓.',
        ],
        answer: R`$S_1 = A$, $S_0 = B$, $D_0 = \overline{C}$, $D_1 = C$, $D_2 = 1$, $D_3 = 0$. One mux and one inverter replace a whole sum-of-products circuit.`,
        solved: {
          svg: muxFunctionSvg(),
          caption: 'Each pair of rows shares one select code, so it decides one data input: compare the F column of the pair with the C column beside it.',
        },
      },
      {
        type: 'table',
        caption: 'The truth table of the example grouped in pairs: each pair becomes one data input.',
        head: ['A B (select)', 'F when C = 0', 'F when C = 1', 'connect data input to'],
        rows: [
          ['0 0', '1', '0', '$D_0 = \\overline{C}$'],
          ['0 1', '0', '1', '$D_1 = C$'],
          ['1 0', '1', '1', '$D_2 = 1$'],
          ['1 1', '0', '0', '$D_3 = 0$'],
        ],
      },
      { type: 'text', md: '## Demultiplexers' },
      {
        type: 'text',
        md:
          'A [[Demultiplexer|demultiplexer]] (**demux**) does the opposite job: it has **one** data input and $2^{n}$ outputs, and the select lines decide **which output receives the data**. All the other outputs stay at 0. Think of a railroad switch sending one train down one of several tracks.\n\n' +
          R`Inside, it is again one AND gate per output: output $Y_i$ is $D$ ANDed with the select combination for $i$, for example $Y_2 = S_1\,\overline{S_0}\,D$. If you look closely, that is a [[Decoder|decoder]] whose enable input is used as the data input — the next lesson builds on this.`,
      },
      {
        type: 'sim',
        id: 'mux-demux',
        title: 'Inside a 1-to-4 demultiplexer',
        params: { mode: 'demux' },
        caption: 'Demultiplexer mode: toggle the data input D and choose an output with S₁S₀. Only the selected output follows D; the others stay at 0.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Multiplexer (many → one)', md: '* $2^{n}$ data inputs, $n$ select lines, 1 output\n* Output = the selected input\n* Used for: choosing a source, parallel-to-serial conversion, function look-up' },
          { title: 'Demultiplexer (one → many)', md: '* 1 data input, $n$ select lines, $2^{n}$ outputs\n* The selected output = the input, all others 0\n* Used for: steering data to a destination, serial-to-parallel conversion, enabling one device' },
        ],
      },
      { type: 'text', md: '## Routing data: buses and FPGAs' },
      {
        type: 'text',
        md:
          'Inside a processor, several registers must be able to send their contents to the same adder input. Wiring every register to the adder directly would short their outputs together, so a multiplexer sits in front of the adder and the control logic sets its select lines — this is a **bus** built from multiplexers. A mux and a demux can also share one wire between several sources and destinations by taking turns (*time-division multiplexing*), which is where the name comes from.',
      },
      {
        type: 'figure',
        svg: routingSvg(),
        caption: 'Two routing jobs. Left: the select lines decide which register the adder sees. Right: a counter steps a multiplexer and a demultiplexer together, so four connections take turns on one line.',
      },
      {
        type: 'text',
        md:
          'In an [[FPGA]] multiplexers are everywhere: the look-up tables are multiplexers whose data inputs are loaded from configuration memory, and the programmable routing between blocks is made of multiplexers too. In a hardware description language you rarely draw the gates — you describe the selection and the synthesis tool builds the mux:',
      },
      {
        type: 'code',
        caption: 'A 4-to-1 multiplexer. The selected signal assignment in VHDL and the conditional operator chain in Verilog both become multiplexer hardware in synthesis.',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            '\n' +
            'entity mux4 is\n' +
            '  port (\n' +
            '    sel            : in  std_logic_vector(1 downto 0);\n' +
            '    d0, d1, d2, d3 : in  std_logic;\n' +
            '    y              : out std_logic\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of mux4 is\n' +
            'begin\n' +
            '  with sel select\n' +
            '    y <= d0 when "00",\n' +
            '         d1 when "01",\n' +
            '         d2 when "10",\n' +
            '         d3 when others;\n' +
            'end architecture;' },
          { lang: 'verilog', code:
            'module mux4 (\n' +
            '  input  wire [1:0] sel,\n' +
            '  input  wire       d0, d1, d2, d3,\n' +
            '  output wire       y\n' +
            ');\n' +
            '  assign y = (sel == 2\'d0) ? d0 :\n' +
            '             (sel == 2\'d1) ? d1 :\n' +
            '             (sel == 2\'d2) ? d2 : d3;\n' +
            'endmodule' },
        ],
      },
      { type: 'text', md: '## Multiplexers on a circuit board' },
      {
        type: 'text',
        md: 'Outside an FPGA a multiplexer is a chip, and the classic 74-series parts show the choices a designer has: how many inputs, how many copies in one package, and an active-low **enable** (older datasheets call it *strobe*) that forces the output to its inactive level whatever the select lines say.',
      },
      {
        type: 'table',
        caption: 'Multiplexer and demultiplexer chips of the 74HC family',
        head: ['Chip', 'What is inside', 'Worth knowing'],
        rows: [
          ['74HC157', 'four 2-to-1 multiplexers', 'one select line for all four: it switches a whole 4-bit word between two sources'],
          ['74HC153', 'two 4-to-1 multiplexers', 'both share $S_1S_0$; each half has its own enable'],
          ['74HC151', 'one 8-to-1 multiplexer', 'gives the output both true and inverted'],
          ['74HC138', 'a 3-to-8 decoder, also sold as a 1-to-8 demultiplexer', 'the data goes to an enable input; the outputs are active-low (next lesson)'],
        ],
      },
      {
        type: 'keypoints',
        items: [
          'A multiplexer passes the data input whose number is on the select lines to its single output; $n$ select lines choose among $2^{n}$ inputs.',
          R`Gate level: one AND gate per data input, each enabled by one select combination, plus an OR gate. $Y = \overline{S}\,D_0 + S\,D_1$ for the 2-to-1 mux.`,
          'Large muxes are built as trees: the first level uses the low select bits, the last level the high bits.',
          R`A mux with $n-1$ select lines implements any function of $n$ variables: each data input becomes $0$, $1$, the last variable or its complement.`,
          'A demultiplexer sends one input to the selected one of $2^{n}$ outputs; it is a decoder with the enable used as data.',
          'Buses, parallel/serial converters, FPGA look-up tables and FPGA routing are all built from multiplexers.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'A 4-to-1 multiplexer has inputs $D_0 = 1$, $D_1 = 0$, $D_2 = 0$, $D_3 = 1$ and select lines $S_1 S_0 = 10$. What is the output?',
        choices: ['0', '1', 'Undefined — two inputs are 1', 'Equal to $S_0$'],
        answer: 0,
        explain: 'S₁S₀ = 10 is binary 2, so the output is D₂ = **0**. The other inputs do not matter while they are not selected.',
      },
      {
        type: 'numeric',
        q: 'How many select lines does a 32-to-1 multiplexer need?',
        answer: 5,
        placeholder: 'a whole number',
        tolerance: 0,
        calc: 'log(32)/log(2)',
        explain: '2⁵ = 32, so **5** select lines can name all 32 inputs.',
      },
      {
        type: 'tf',
        q: 'In a multiplexer, changing a data input that is not currently selected changes the output.',
        answer: false,
        explain: 'Only the AND gate of the selected input is enabled; every other AND gate outputs 0 regardless of its data input. The output ignores unselected inputs.',
      },
      {
        type: 'mcq',
        q: R`You implement $F = A \oplus B$ with a 2-to-1 multiplexer whose select line is $A$. What do you connect to $D_0$ and $D_1$?`,
        choices: [R`$D_0 = B$, $D_1 = \overline{B}$`, R`$D_0 = \overline{B}$, $D_1 = B$`, '$D_0 = 0$, $D_1 = 1$', '$D_0 = B$, $D_1 = B$'],
        answer: 0,
        explain: 'When A = 0, A ⊕ B = B, so D₀ = B. When A = 1, A ⊕ B = B̄, so D₁ = B̄. (Any n-variable function fits a mux with n − 1 select lines.)',
      },
      {
        type: 'numeric',
        q: 'How many 4-to-1 multiplexers are needed to build a 16-to-1 multiplexer as a two-level tree?',
        answer: 5,
        placeholder: 'a whole number',
        tolerance: 0,
        calc: '16/4+1',
        explain: 'Four 4-to-1 muxes reduce 16 inputs to 4 signals (using S₁S₀); one more 4-to-1 mux controlled by S₃S₂ picks the final output: 4 + 1 = **5**.',
      },
      {
        type: 'match',
        q: 'Match each part with its role.',
        pairs: [
          ['Select lines', 'carry the number of the chosen input or output'],
          ['Multiplexer', 'many inputs, one output'],
          ['Demultiplexer', 'one input, many outputs'],
          ['AND gate inside a mux', 'lets one data input through when its select code is present'],
        ],
        explain: 'Select lines carry a binary number; a mux funnels many inputs to one output, a demux steers one input to many outputs, and each internal AND gate is enabled by exactly one select code.',
      },
      {
        type: 'multi',
        q: 'Which statements about a 1-to-4 demultiplexer are true? Select all that apply.',
        choices: [
          'It has two select lines',
          'The unselected outputs are 0',
          'It has four data inputs',
          'It behaves like a 2-to-4 decoder whose enable input carries the data',
        ],
        answer: [0, 1, 3],
        explain: 'A 1-to-4 demux has one data input, two select lines and four outputs. Unselected outputs stay at 0, and the circuit is identical to a 2-to-4 decoder with the enable used as the data input.',
      },
      {
        type: 'order',
        q: 'Put the steps for implementing a 3-variable function with a 4-to-1 mux in order.',
        items: [
          'Write the truth table of the function',
          'Connect the first two variables to the select lines',
          'Group the rows in pairs that differ only in the last variable',
          'For each pair, decide whether the output is 0, 1, the last variable or its complement',
          'Wire each data input to that signal',
        ],
        explain: 'Start from the truth table, fix the select variables, split the table into pairs, find the behavior of each pair, then wire the data inputs.',
      },
      {
        type: 'mcq',
        q: 'Several registers must drive the same input of an adder, one at a time. What is the usual way to connect them?',
        choices: [
          'Join all register outputs together with a wire',
          'Put a multiplexer in front of the adder input and set its select lines',
          'Use a demultiplexer in front of the adder input',
          'Use an encoder in front of the adder input',
        ],
        answer: 1,
        explain: 'Joining outputs directly would make them fight each other. A **multiplexer** chooses which register reaches the adder; its select lines are driven by the control logic. This is a mux-based bus.',
      },
      { type: 'gen', exercise: 'mux-output' },
    ],
  });
})();
