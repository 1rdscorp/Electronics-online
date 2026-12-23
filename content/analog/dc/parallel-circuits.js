/* Lesson: Parallel circuits (Analog → DC circuits). */
(function () {
  'use strict';
  const EL = window.EL;

  const F = EL.dcFigs;

  /* One parallel circuit drawn two ways, with its two nodes colored. */
  function nodesSvg() {
    const b = F.start(700, 286, 'The same parallel circuit drawn as a ladder and drawn sideways: in both, a source and three resistors each reach from node A to node B');
    const C = b.C;
    const nA = { c: C.analog, w: 3.2 }, nB = { c: C.accent, w: 3.2 };
    // ladder
    b.panel(4, 8, 340, 270, 'The usual drawing');
    {
      const xs = [64, 150, 220, 290], yT = 84, yB = 234, ym = (yT + yB) / 2;
      b.wire([[xs[0], ym - 24], [xs[0], yT], [xs[3], yT], [xs[3], ym - 26]], nA);
      b.wire([[xs[0], ym + 24], [xs[0], yB], [xs[3], yB], [xs[3], ym + 26]], nB);
      b.bat(xs[0], ym - 24, xs[0], ym + 24);
      b.text(xs[0] - 22, ym + 5, 'V_S', { a: 'r', b: 1, sz: 15 });
      for (let k = 1; k <= 3; k++) {
        if (k < 3) { b.line(xs[k], yT, xs[k], ym - 26, nA); b.line(xs[k], yB, xs[k], ym + 26, nB); }
        b.res(xs[k], ym - 27, xs[k], ym + 27, { len: 50 });
        b.text(xs[k] + 15, ym + 5, 'R_' + k, { a: 'l', b: 1, sz: 15 });
        if (k < 3) { b.dot(xs[k], yT, { c: C.analog, r: 4.5 }); b.dot(xs[k], yB, { c: C.accent, r: 4.5 }); }
      }
      b.text(107, yT - 12, 'node A', { b: 1, sz: 13.5, c: C.analog });
      b.text(107, yB + 24, 'node B', { b: 1, sz: 13.5, c: C.accent });
    }
    // the same circuit, turned and reordered
    b.panel(356, 8, 340, 270, 'The same circuit, drawn another way');
    {
      const xA = 432, xB = 628, ys = [72, 126, 180, 234], xm = (xA + xB) / 2;
      b.line(xA, ys[0], xA, ys[3], nA);
      b.line(xB, ys[0], xB, ys[3], nB);
      const row = (y, k) => {
        b.line(xA, y, xm - 26, y, nA);
        b.line(xB, y, xm + 26, y, nB);
        if (k) {
          b.res(xm - 27, y, xm + 27, y, { len: 50 });
          b.text(xm, y - 15, 'R_' + k, { b: 1, sz: 15 });
        } else {
          b.bat(xm - 24, y, xm + 24, y, { plus: false });
          b.line(xm - 26, y, xm - 24, y, nA);
          b.line(xm + 26, y, xm + 24, y, nB);
          b.text(xm - 16, y - 13, '+', { sz: 14, b: 1, c: C.pos });
          b.text(xm + 6, y - 20, 'V_S', { b: 1, sz: 15, a: 'l' });
        }
      };
      row(ys[0], 1); row(ys[1], 0); row(ys[2], 2); row(ys[3], 3);
      [1, 2].forEach((k) => { b.dot(xA, ys[k], { c: C.analog, r: 4.5 }); b.dot(xB, ys[k], { c: C.accent, r: 4.5 }); });
      b.text(xA - 14, 157, 'node', { a: 'r', b: 1, sz: 13.5, c: C.analog });
      b.text(xA - 14, 174, 'A', { a: 'r', b: 1, sz: 13.5, c: C.analog });
      b.text(xB + 14, 157, 'node', { a: 'l', b: 1, sz: 13.5, c: C.accent });
      b.text(xB + 14, 174, 'B', { a: 'l', b: 1, sz: 13.5, c: C.accent });
    }
    return b.svg();
  }

  /* The three-branch example solved, and the single resistor that draws the same current.
     given: only the circuit as the problem states it, without the results. */
  function solvedSvg(given) {
    const b = given
      ? F.start(470, 292, 'The circuit of the example: a 12 volt source with resistors of 2, 3 and 6 kilohms in parallel across it')
      : F.start(748, 292, 'The 12 volt example: 12 milliamps leaves the source, 6, 4 and 2 milliamps turn down the three branches, and a single 1 kilohm resistor would draw the same 12 milliamps');
    const C = b.C;
    const xS = 62, xs = [172, 282, 392], yT = 84, yB = 234, ym = (yT + yB) / 2;
    b.wire([[xS, ym - 22], [xS, yT], [xs[2], yT], [xs[2], yT + 30]]);
    b.wire([[xS, ym + 22], [xS, yB], [xs[2], yB]]);
    b.bat(xS, ym - 22, xS, ym + 22);
    b.text(xS - 22, ym + 5, '12 V', { a: 'r', b: 1, sz: 14 });
    const nm = ['R_1', 'R_2', 'R_3'], val = ['2 kΩ', '3 kΩ', '6 kΩ'], ib = ['6 mA', '4 mA', '2 mA'], rail = ['12 mA', '6 mA', '2 mA'];
    xs.forEach((x, k) => {
      if (k < 2) b.line(x, yT, x, yT + 30);
      b.res(x, yT + 30, x, yB, { len: 50 });
      if (k < 2) { b.dot(x, yT); b.dot(x, yB); }
      b.text(x + 16, ym + 20, nm[k], { a: 'l', b: 1, sz: 15 });
      b.text(x + 16, ym + 38, val[k], { a: 'l', sz: 13, c: C.muted });
      if (given) return;
      b.flow(x, yT + 24, 0, 1);
      b.text(x + 13, yT + 30, ib[k], { a: 'l', b: 1, sz: 13.5, c: C.analog });
      const xa = k === 0 ? (xS + x) / 2 : (xs[k - 1] + x) / 2 + 6;
      b.flow(xa, yT, 1, 0, C.accent);
      b.text(xa, yT - 13, rail[k], { b: 1, sz: 13.5, c: C.accent });
      b.flow(xa, yB, -1, 0, C.accent);
      b.text(xa, yB + 24, rail[k], { b: 1, sz: 13.5, c: C.accent });
    });
    if (given) return b.svg();
    // equivalent
    b.text(497, ym - 4, 'acts on the', { sz: 13, c: C.muted });
    b.text(497, ym + 13, 'source like', { sz: 13, c: C.muted });
    const x1 = 592, x2 = 682;
    b.wire([[x1, ym - 22], [x1, yT], [x2, yT]]);
    b.wire([[x1, ym + 22], [x1, yB], [x2, yB]]);
    b.bat(x1, ym - 22, x1, ym + 22);
    b.text(x1 - 22, ym + 5, '12 V', { a: 'r', b: 1, sz: 14 });
    b.res(x2, yT, x2, yB, { len: 50 });
    b.text(x2 + 16, ym + 2, 'R_T', { a: 'l', b: 1, sz: 15 });
    b.text(x2 + 16, ym + 20, '1 kΩ', { a: 'l', sz: 13, c: C.muted });
    b.flow((x1 + x2) / 2, yT, 1, 0, C.accent);
    b.text((x1 + x2) / 2, yT - 13, '12 mA', { b: 1, sz: 13.5, c: C.accent });
    b.flow((x1 + x2) / 2, yB, -1, 0, C.accent);
    b.text((x1 + x2) / 2, yB + 24, '12 mA', { b: 1, sz: 13.5, c: C.accent });
    return b.svg();
  }

  /* R_T of a 10 kΩ resistor with a second resistor R2 across it, against R2 (computed from product over sum). */
  function pairPlotSvg() {
    const b = F.start(600, 318, 'Plot of the resistance of 10 kilohms in parallel with R2, for R2 from 1 kilohm to 1 megohm: the curve stays below both resistors and passes through 0.91, 5 and 9.09 kilohms');
    const C = b.C;
    const R1 = 10;
    const P = b.plot({ x: 84, y: 30, w: 480, h: 226, x0: 1, x1: 1000, y0: 0, y1: 12, log: true });
    P.yticks([0, 2.5, 5, 7.5, 10], (v) => v + ' kΩ');
    P.xticks([1, 10, 100, 1000], (v) => (v === 1000 ? '1 MΩ' : v + ' kΩ'));
    P.axes();
    P.curve(() => R1, 1, 1000, { c: C.muted, w: 1.8, dash: '6 5', n: 2 });
    P.curve((x) => x, 1, 12, { c: C.muted, w: 1.8, dash: '6 5' });
    P.curve((x) => (R1 * x) / (R1 + x), 1, 1000, { c: C.accent, w: 2.8 });
    b.text(P.X(300), P.Y(R1) - 9, 'R_1 alone: 10 kΩ', { sz: 13, c: C.muted });
    b.text(P.X(5.2) - 8, P.Y(8.6), 'R_2 alone', { sz: 13, c: C.muted, a: 'r' });
    // [R2, first line, second line, text x (kΩ on the axis), text y (kΩ), leader]
    [[1, 'R_2 ten times smaller:', '0.91 kΩ, just under R_2', 5, 1.75, 1], [10, 'R_2 = R_1:', '5 kΩ, half of either', 13, 4.1, 0], [100, 'R_2 ten times larger:', '9.09 kΩ, just under R_1', 62, 7.6, 0]].forEach((p) => {
      const y = (R1 * p[0]) / (R1 + p[0]);
      if (p[5]) b.line(P.X(p[0]) + 6, P.Y(y) + 1, P.X(p[3]) - 6, P.Y(p[4]) + 4, { c: C.muted, w: 1.2 });
      b.dot(P.X(p[0]), P.Y(y), { c: C.accent, r: 5 });
      b.text(P.X(p[3]), P.Y(p[4]), p[1], { a: 'l', sz: 12.5, c: C.muted });
      b.text(P.X(p[3]), P.Y(p[4]) + 16, p[2], { a: 'l', sz: 12.5, b: 1, c: C.accent });
    });
    b.text(P.X(31.6), 300, 'R_2, the resistor placed across R_1 = 10 kΩ', { sz: 13, c: C.ink });
    b.text(84, 18, 'R_T of the pair', { sz: 13, c: C.ink, a: 'l' });
    return b.svg();
  }

  /* The 12 V example with branch 2 open and with branch 2 shorted (the fuse then opens). */
  function faultsSvg() {
    const b = F.start(748, 316, 'The 12 volt example with a fault in branch 2. Open: branches 1 and 3 still carry 6 and 2 milliamps at 12 volts, total 8 milliamps. Shorted: the fuse has blown, every branch reads 0 volts and 0 milliamps, and the 12 volts is across the fuse');
    const C = b.C;
    const draw = (x0, short) => {
      const xS = x0 + 58, xs = [x0 + 178, x0 + 244, x0 + 310], yT = 96, yB = 246, ym = (yT + yB) / 2;
      b.panel(x0, 8, 366, 300, short ? 'Branch 2 shorted' : 'Branch 2 open', { c: C.bad });
      b.wire([[xS, ym - 22], [xS, yT], [xS + 14, yT]]);
      b.fuse(xS + 14, yT, xS + 84, yT, { blown: short, c: short ? C.bad : C.ink });
      b.wire([[xS + 84, yT], [xs[2], yT], [xs[2], yT + 30]]);
      b.wire([[xS, ym + 22], [xS, yB], [xs[2], yB]]);
      b.bat(xS, ym - 22, xS, ym + 22);
      b.text(xS - 22, ym + 5, '12 V', { a: 'r', b: 1, sz: 14 });
      b.text(xS + 49, yT - 15, short ? 'fuse blown' : 'fuse', { sz: 13, b: short ? 1 : 0, c: short ? C.bad : C.muted });
      if (short) b.text(xS + 49, yT + 26, '12 V across it', { sz: 13, b: 1, c: C.bad });
      const cur = short ? ['0 mA', '0 mA', '0 mA'] : ['6 mA', '0 mA', '2 mA'];
      const volt = short ? ['0 V', '0 V', '0 V'] : ['12 V', '12 V', '12 V'];
      xs.forEach((x, k) => {
        const hit = k === 1;
        if (k < 2) b.line(x, yT, x, yT + 30);
        if (hit && !short) {
          b.line(x, yT + 30, x, ym + 2);
          b.line(x, ym + 28, x, yB);
          b.term(x, ym + 2, { c: C.bad });
          b.term(x, ym + 28, { c: C.bad });
        } else {
          b.res(x, yT + 30, x, yB, { len: 50, c: hit ? C.muted : C.ink });
        }
        if (hit && short) b.wire([[x, ym - 16], [x - 22, ym - 16], [x - 22, ym + 46], [x, ym + 46]], { c: C.bad, w: 2.6 });
        if (k < 2) { b.dot(x, yT); b.dot(x, yB); }
        b.text(x + 15, ym + 20, 'R_' + (k + 1), { a: 'l', b: 1, sz: 14, c: hit ? C.bad : C.ink });
        b.text(x, yB + 23, cur[k], { b: 1, sz: 13.5, c: hit ? C.bad : C.analog });
        b.text(x, yB + 41, volt[k], { b: 1, sz: 13.5, c: C.accent });
      });
      b.text(xS + 60, ym + 4, short ? 'I_T = 0 mA' : 'I_T = 8 mA', { b: 1, sz: 14, c: C.analog });
      b.text(xS + 60, ym + 22, 'was 12 mA', { sz: 12.5, c: C.muted });
    };
    draw(4, false);
    draw(378, true);
    return b.svg();
  }

  EL.lesson({
    id: 'parallel-circuits',
    subcategory: 'dc-circuits',
    title: 'Parallel circuits',
    summary: 'Many paths, one voltage: branch currents, KCL and why adding branches lowers the resistance.',
    level: 'beginner',
    minutes: 30,
    objectives: [
      'Recognize a parallel connection and explain why every branch has the same voltage',
      'Calculate each branch current and the total current',
      'State Kirchhoff’s current law and use it at a junction',
      'Find the equivalent resistance with the reciprocal formula, product-over-sum and conductances',
      'Calculate the power in each branch and in total',
      'Predict what an open or a shorted branch does to a parallel circuit',
    ],
    references: [
      { book: 'grob', where: 'Chapter 5, Parallel Circuits (sections 5-1 to 5-8)' },
      { book: 'floyd', where: 'Chapter 5, Parallel Circuits (sections 5-1 to 5-5, 5-7 power, 5-8 troubleshooting)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.12.2 Resistors in Parallel)' },
    ],
    tags: ['parallel', 'resistance', 'KCL', 'conductance', 'troubleshooting'],
    blocks: [
      { type: 'text', md:
        'Now imagine a highway with several lanes between the same two junctions. Every lane starts at the same place and ends at the same place, so every driver faces the same “height difference” — but each lane carries its own share of the traffic. Open an extra lane and *more* cars get through in total.\n\n' +
        'In a [[parallel circuit]] every component is connected across the same two [[node|nodes]]. That gives each one **the same voltage** — the full voltage between those two points — and its own [[branch]] for current. The branch currents join up again, so the source supplies their **sum**.' },
      { type: 'figure', svg: nodesSvg(),
        caption: 'How to recognize a parallel connection: color everything that is joined by plain wire. Here that leaves just two nodes, A and B, and every part reaches from one to the other, however the circuit is drawn.' },
      { type: 'callout', kind: 'key', title: 'The one rule that makes parallel circuits easy', md:
        'In a parallel circuit the **voltage is the same** across every branch. The currents are what differ.' },
      { type: 'sim', id: 'series-parallel-explorer', params: { mode: 'parallel', n: 3 }, title: 'Parallel branches, live',
        caption: 'The charges in each branch move at a speed proportional to its current — the smallest resistor is the busiest lane. Try adding a fourth branch and watch the total current grow.' },

      { type: 'text', md:
        '## Branch currents\n\n' +
        'Each branch is just one resistor with the source voltage across it, so [[Ohm’s law]] gives its current on its own — the other branches do not matter. A small resistance means a **large** branch current.' },
      { type: 'formula', tex: 'I_n = \\frac{V_S}{R_n}', caption: 'Current in one parallel branch.',
        where: [['I_n', 'current in branch n, A'], ['V_S', 'the voltage across all branches, V'], ['R_n', 'resistance of that branch, Ω']] },

      { type: 'text', md:
        '## Kirchhoff’s current law (first look)\n\n' +
        'Where the branches split and where they join again, no charge can be created or lost. Whatever flows into a junction must flow out of it. This is [[Kirchhoff’s current law]] (KCL). For a parallel circuit it means the source current is the sum of the branch currents.' },
      { type: 'formula', tex: 'I_T = I_1 + I_2 + I_3 + \\cdots + I_n', caption: 'KCL for parallel branches.',
        where: [['I_T', 'total current from the source, A'], ['I_1 \\cdots I_n', 'branch currents, A']] },

      { type: 'text', md:
        '## Equivalent resistance\n\n' +
        'Each new branch is an extra path, so the total current goes **up** and the [[equivalent resistance]] $R_T = V_S/I_T$ goes **down**. In fact $R_T$ is always *smaller than the smallest branch*. Dividing KCL by $V_S$ gives the general rule — add the reciprocals:' },
      { type: 'formula', tex: '\\frac{1}{R_T} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\cdots + \\frac{1}{R_n}', caption: 'The reciprocal formula — works for any number of branches.',
        where: [['R_T', 'equivalent resistance of the parallel group, Ω'], ['R_1 \\cdots R_n', 'the branch resistances, Ω']] },
      { type: 'text', md:
        'Reciprocals of resistance are [[conductance|conductances]], $G = 1/R$, measured in siemens (S). So the reciprocal formula is really the statement that **parallel conductances add** — the mirror image of series resistances adding.' },
      { type: 'formula', tex: 'G_T = G_1 + G_2 + \\cdots + G_n', caption: 'The same rule written with conductances; then $R_T = 1/G_T$.',
        where: [['G_n', 'conductance of branch n = $1/R_n$, S'], ['G_T', 'total conductance, S']] },
      { type: 'text', md:
        'Two handy shortcuts:\n\n' +
        '* **Two branches:** product over sum.\n' +
        '* **n equal resistors:** $R_T = R/n$ (two 10 kΩ in parallel make 5 kΩ).' },
      { type: 'formula', tex: 'R_T = \\frac{R_1 \\times R_2}{R_1 + R_2}', caption: 'Product over sum — for exactly two branches.',
        where: [['R_1, R_2', 'the two branch resistances, Ω']] },
      { type: 'callout', kind: 'tip', title: 'Quick sanity check', md:
        'Your answer for $R_T$ must be **below the smallest branch**. And if one branch is ten or more times larger than another, $R_T$ is only a little under the smaller one.' },
      { type: 'figure', svg: pairPlotSvg(),
        caption: 'A 10 kΩ resistor with a second resistor across it. The blue curve, from product over sum, stays below both dashed lines (each resistor alone). A much smaller $R_2$ takes over; a much larger one hardly matters.' },

      { type: 'example', title: 'Three branches on 12 V',
        problem: 'Resistors of 2 kΩ, 3 kΩ and 6 kΩ are connected in parallel across a 12 V supply. Find the branch currents, the total current and $R_T$.',
        steps: [
          'Every branch has 12 V across it. $I_1$ = 12 V / 2 kΩ = **6 mA**, $I_2$ = 12 V / 3 kΩ = **4 mA**, $I_3$ = 12 V / 6 kΩ = **2 mA**.',
          'KCL: $I_T$ = 6 + 4 + 2 = **12 mA**.',
          '$R_T = V_S/I_T$ = 12 V / 12 mA = **1 kΩ** — smaller than the smallest branch (2 kΩ), as it must be.',
          'Check with conductances: 0.5 mS + 0.333 mS + 0.167 mS = 1 mS, and 1 / 1 mS = 1 kΩ ✓.',
        ],
        answer: 'Branch currents 6, 4 and 2 mA; $I_T$ = 12 mA; $R_T$ = 1 kΩ.',
        figure: { svg: solvedSvg(true), caption: 'The circuit as given: every branch reaches from the top wire to the bottom wire, so each has the full 12 V across it.' },
        solved: { svg: solvedSvg(),
          caption: 'The example, solved. Follow the 12 mA along the top wire: 6 mA turns down at the first junction and 4 mA at the second, leaving 2 mA for the last branch, and the same currents join up again along the bottom. The source cannot tell the three branches from a single 1 kΩ resistor.' } },
      { type: 'example', title: 'Product over sum',
        problem: 'What is 4.7 kΩ in parallel with 10 kΩ?',
        steps: [
          'Product: 4.7 kΩ × 10 kΩ = 47 kΩ² (keep the units in kΩ to keep the numbers small).',
          'Sum: 4.7 kΩ + 10 kΩ = 14.7 kΩ.',
          '$R_T$ = 47 / 14.7 = **3.20 kΩ** — below 4.7 kΩ ✓.',
        ],
        answer: '$R_T$ ≈ 3.2 kΩ.' },
      { type: 'check', question: { type: 'numeric',
        q: 'Three 3.3 kΩ resistors are connected in parallel. What is the equivalent resistance?',
        answer: 1100, unit: 'Ω', tolerance: 0.02,
        calc: '3.3e3/3',
        explain: 'Equal resistors: $R_T = R/n$ = 3.3 kΩ / 3 = **1.1 kΩ**.' } },

      { type: 'text', md:
        '## Power\n\n' +
        'Each branch dissipates $P_n = V_S I_n = V_S^2/R_n$. With the same voltage on all of them, the **smallest resistor dissipates the most** — the opposite of a series circuit. The total is again the sum of the parts, or $V_S I_T$.' },
      { type: 'formula', tex: 'P_T = P_1 + P_2 + \\cdots + P_n = V_S \\, I_T', caption: 'Total power in a parallel circuit.',
        where: [['P_n', 'power in branch n = $V_S^2/R_n$, W'], ['I_T', 'total current, A']] },
      { type: 'callout', kind: 'note', title: 'In the three-branch example above', md:
        '$P_1$ = 12 V × 6 mA = 72 mW, $P_2$ = 12 V × 4 mA = 48 mW, $P_3$ = 12 V × 2 mA = 24 mW. Total 144 mW — and 12 V × 12 mA is also 144 mW. The 2 kΩ branch, the smallest resistor, runs warmest.' },

      { type: 'text', md:
        '## Troubleshooting: opens and shorts\n\n' +
        'Because each branch has its own path, faults behave very differently from a series circuit.' },
      { type: 'compare', items: [
        { title: 'One branch goes open', md:
          'That branch’s current drops to zero, but **the other branches keep working unchanged** — they still have the full supply voltage. The total current falls by the missing branch current, and $R_T$ rises. (This is why house lights are wired in parallel.)' },
        { title: 'One branch is shorted', md:
          'The short is a near-zero resistance straight across the supply. The total current shoots up; a fuse blows or the supply current-limits, and then **every** branch loses its voltage. A short in one branch takes the whole parallel circuit down.' },
      ] },
      { type: 'figure', svg: faultsSvg(),
        caption: 'The 12 V example with a fault in branch 2 and a fuse in the supply lead. Open: the other two branches do not notice, and the open branch still has 12 V across it. Shorted: the surge blows the fuse, and then all three branches read 0 V while the whole 12 V sits across the blown fuse.' },
      { type: 'callout', kind: 'warning', title: 'Measuring a parallel circuit', md:
        'A voltmeter across any branch reads the same voltage whether that branch is open or fine, so voltage alone will not find an open branch. Measure the **current** of each branch (or the total current and compare it with what it should be). An ohmmeter needs care too: with the power off, a meter across one branch reads the whole parallel group, so lift one end of the branch before you measure its resistance.' },
      { type: 'callout', kind: 'tip', title: 'Try it', md:
        'In the simulator above, use **Fault** to open one branch: its current stops and the others do not notice. Then short a branch: the fuse in the supply lead blows and *every* branch goes dead. Press **Meter** and put the probes across the blown fuse, then across a branch, to see where the supply voltage has gone.' },
      { type: 'check', question: { type: 'mcq',
        q: 'Four lamps are in parallel on 12 V. One lamp burns out (opens). What happens to the other three?',
        choices: ['They go out', 'They stay at the same brightness', 'They get brighter', 'They get dimmer'], answer: 1,
        explain: 'Each lamp still has the full 12 V across it, so its current and brightness do not change. Only the total current from the supply goes down.' } },

      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'current-divider', height: 400 }, title: 'A current divider on the workbench',
        caption: 'The 10 mA from the source splits between the two branches, more of it through the smaller resistor. Change either resistor and check that the two branch currents still add up to 10 mA.' },
      { type: 'keypoints', items: [
        'Parallel = all parts across the same two nodes. The **voltage is the same** on every branch.',
        'Each branch current is $V_S/R_n$, independent of the others.',
        'KCL: the total current is the sum of the branch currents.',
        '$1/R_T = 1/R_1 + 1/R_2 + \\cdots$, or conductances add. Two branches: product over sum. Equal resistors: $R/n$.',
        '$R_T$ is always smaller than the smallest branch; adding branches lowers it.',
        'An open branch leaves the others working; a shorted branch pulls the whole supply down.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'A 100 Ω and a 10 kΩ resistor are in parallel. Which one has the larger voltage across it?',
        choices: ['The 100 Ω resistor', 'The 10 kΩ resistor', 'Both have the same voltage', 'It depends on the supply'],
        answer: 2, explain: 'Both are connected across the same two nodes, so they share the same voltage. Their **currents** differ: the 100 Ω carries 100× more.' },
      { type: 'numeric', q: 'What is 6.8 kΩ in parallel with 3.3 kΩ?',
        answer: 2222, unit: 'Ω', tolerance: 0.02,
        calc: '6.8e3*3.3e3/(6.8e3+3.3e3)',
        explain: 'Product over sum: (6.8 × 3.3)/(6.8 + 3.3) = 22.44/10.1 ≈ **2.22 kΩ**, below the smaller resistor ✓.' },
      { type: 'numeric', q: 'Branches of 1 kΩ, 2 kΩ and 4 kΩ are in parallel. Find the equivalent resistance.',
        answer: 571.4, unit: 'Ω', tolerance: 0.02,
        calc: 'par(1e3,2e3,4e3)',
        explain: '$1/R_T$ = 1/1k + 1/2k + 1/4k = 1.75 mS, so $R_T$ = 1/1.75 mS ≈ **571 Ω**.' },
      { type: 'numeric', q: 'A 24 V supply feeds two parallel branches, 1.2 kΩ and 2.4 kΩ. What is the total current?',
        answer: 0.03, unit: 'A', tolerance: 0.02,
        calc: [{ expr: '24/1.2e3', label: 'Branch current, 1.2 kΩ', store: 'A', unit: 'A' }, { expr: '24/2.4e3', label: 'Branch current, 2.4 kΩ', unit: 'A' }, { expr: 'A+Ans', label: 'Total current (KCL)' }],
        explain: 'Branch currents: 24/1.2k = 20 mA and 24/2.4k = 10 mA. KCL: $I_T$ = **30 mA**.' },
      { type: 'tf', q: 'Adding another resistor in parallel always increases the total current drawn from the source.',
        answer: true, explain: 'The new branch adds its own current $V_S/R$ while the others are unchanged, so $I_T$ rises and $R_T$ falls.' },
      { type: 'numeric', q: 'Current enters a junction as 40 mA and leaves through two branches. One branch carries 15 mA. What does the other carry?',
        answer: 0.025, unit: 'A', tolerance: 0.01,
        calc: '40e-3-15e-3',
        explain: 'KCL: in = out, so 40 mA = 15 mA + $I_2$ and $I_2$ = **25 mA**.' },
      { type: 'multi', q: 'Which statements about a parallel circuit are true? (Select all that apply.)',
        choices: ['The smallest resistor dissipates the most power', '$R_T$ is larger than the largest branch', 'Conductances add', 'An open branch stops current in all branches', 'Each branch current is independent of the other branches'],
        answer: [0, 2, 4], explain: 'Same voltage means $P = V^2/R$ is largest for the smallest $R$. Conductances add, so $R_T$ is *below* the smallest branch. An open branch only affects itself.' },
      { type: 'match', q: 'Match each situation with its equivalent resistance.',
        pairs: [['Two 10 kΩ in parallel', '5 kΩ'], ['Four 10 kΩ in parallel', '2.5 kΩ'], ['10 kΩ ∥ 10 MΩ', 'just under 10 kΩ'], ['10 kΩ ∥ a short', '0 Ω']],
        explain: 'Equal resistors give $R/n$. A much larger branch barely changes things. A short in parallel with anything is a short.' },
      { type: 'gen', exercise: 'parallel-two-resistors' },
      { type: 'gen', exercise: 'parallel-branch-current' },
    ],
  });
})();
