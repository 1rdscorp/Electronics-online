/* Network analysis (DC) — lesson: Superposition and Millman’s theorem */
(function () {
  'use strict';
  const EL = window.EL;

  /* The two-source example: (a) both sources, (b) V1 alone, (c) V2 alone. */
  function supSvg(narrow) {
    const PW = 240;
    const PH = 214;
    const W = narrow ? PW + 20 : PW * 3 + 20;
    const H = narrow ? PH * 3 : PH;
    const b = EL.netSvg.start(W, H, 'Superposition: the circuit with both sources, with V1 alone and with V2 alone');
    const C = b.C;
    const panel = (x0, y0, mode) => {
      const xL = x0 + 34;
      const xA = x0 + 120;
      const xR = x0 + 206;
      const yT = y0 + 70;
      const yB = y0 + 162;
      const ym = (yT + yB) / 2;
      const titles = { both: '(a) both sources', v1: '(b) V_1 alone, V_2 shorted', v2: '(c) V_2 alone, V_1 shorted' };
      b.text(x0 + 120, y0 + 18, titles[mode], { b: 1, sz: 13 });
      b.wire([[xL, yB], [xR, yB]]);
      const src = (x, on, name, val, side) => {
        if (on) {
          b.wire([[x, yT], [x, ym - 18]]);
          b.bat(x, ym - 18, x, ym + 18, { plusSide: -side });
          b.wire([[x, ym + 18], [x, yB]]);
          b.text(x - side * 20, ym - 2, name, { a: side > 0 ? 'r' : 'l', b: 1, sz: 12 });
          b.text(x - side * 20, ym + 13, val, { a: side > 0 ? 'r' : 'l', sz: 11, c: C.muted });
        } else {
          b.wire([[x, yT], [x, yB]], { c: C.warn, w: 3 });
          b.text(x - side * 8, ym + 4, 'short', { a: side > 0 ? 'r' : 'l', b: 1, sz: 11, c: C.warn });
        }
      };
      src(xL, mode !== 'v2', 'V_1', '18 V', -1);
      src(xR, mode !== 'v1', 'V_2', '9 V', 1);
      b.res(xL, yT, xA, yT, { len: 40 });
      b.res(xA, yT, xR, yT, { len: 40 });
      b.res(xA, yT, xA, yB, { len: 40 });
      b.dot(xA, yT);
      b.dot(xA, yB);
      b.text((xL + xA) / 2, yT - 13, 'R_1 2 kΩ', { sz: 11, b: 1 });
      b.text((xA + xR) / 2, yT - 13, 'R_3 1 kΩ', { sz: 11, b: 1 });
      b.text(xA - 10, ym - 2, 'R_2', { a: 'r', sz: 11, b: 1 });
      b.text(xA - 10, ym + 12, '1 kΩ', { a: 'r', sz: 11, c: C.muted });
      b.arrow(xA + 12, ym - 14, xA + 12, ym + 12, { c: C.analog, head: 7 });
      const res = { both: ['I_2 = 7.2 mA', 'V_A = 7.2 V'], v1: ['I_2′ = 3.6 mA', 'V_A′ = 3.6 V'], v2: ['I_2″ = 3.6 mA', 'V_A″ = 3.6 V'] }[mode];
      b.text(x0 + 120, yB + 24, res[0] + ',  ' + res[1], { sz: 12, b: 1, c: mode === 'both' ? C.good : C.analog });
      b.text(xA, yT - 30, 'A', { b: 1, sz: 12, c: C.field });
    };
    if (!narrow) {
      panel(10, 0, 'both');
      panel(10 + PW, 0, 'v1');
      panel(10 + 2 * PW, 0, 'v2');
      return b.svg(720);
    }
    panel(10, 0, 'both');
    panel(10, PH, 'v1');
    panel(10, 2 * PH, 'v2');
    return b.svg();
  }

  /* Millman: three branches between a top node and ground. */
  function millmanSvg() {
    const W = 420;
    const H = 230;
    const b = EL.netSvg.start(W, H, 'Millman’s theorem: three parallel branches, two with sources, between one node and ground');
    const C = b.C;
    const yT = 46;
    const yB = 196;
    const xs = [70, 210, 340];
    b.wire([[xs[0], yT], [xs[2], yT]]);
    b.wire([[xs[0], yB], [xs[2], yB]]);
    const branch = (x, V, R, k) => {
      b.res(x, yT, x, yT + 62, { len: 40 });
      if (V) {
        b.bat(x, yT + 92, x, yT + 122, { plusSide: 1 });
        b.wire([[x, yT + 62], [x, yT + 92]]);
        b.wire([[x, yT + 122], [x, yB]]);
        b.text(x + 16, yT + 112, V, { a: 'l', b: 1, sz: 12 });
      } else {
        b.wire([[x, yT + 62], [x, yB]]);
      }
      b.text(x + 14, yT + 30, 'R_' + k, { a: 'l', b: 1, sz: 12 });
      b.text(x + 14, yT + 45, R, { a: 'l', sz: 11, c: C.muted });
    };
    branch(xs[0], '12 V', '1 kΩ', 1);
    branch(xs[1], '6 V', '2 kΩ', 2);
    branch(xs[2], null, '2 kΩ', 3);
    b.dot(xs[1], yT);
    b.dot(xs[1], yB);
    b.gnd(xs[1], yB);
    b.text(xs[1], yT - 14, 'V_M = 7.5 V', { b: 1, sz: 13, c: C.field });
    b.arrow(xs[0] + 34, yT - 10, xs[0] + 70, yT - 10, { c: C.analog, head: 7 });
    b.text(xs[0] + 34, yT - 18, '4.5 mA', { a: 'l', sz: 11, b: 1, c: C.analog });
    b.arrow(xs[1] - 20, yT + 16, xs[1] - 20, yT + 46, { c: C.analog, head: 7 });
    b.text(xs[1] - 28, yT + 36, '0.75 mA', { a: 'r', sz: 11, b: 1, c: C.analog });
    b.text(xs[2] + 14, yT + 92, '3.75 mA', { a: 'l', sz: 11, b: 1, c: C.analog });
    b.arrow(xs[2] + 50, yT + 100, xs[2] + 50, yT + 128, { c: C.analog, head: 7 });
    return b.svg(440);
  }

  EL.lesson({
    id: 'superposition',
    subcategory: 'dc-circuits',
    title: 'Superposition and Millman’s theorem',
    summary: 'Circuits with several sources: let one source act at a time and add the results, with the right signs. See exactly when superposition fails, and use Millman’s theorem for parallel branches with sources.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Explain why the superposition theorem works for linear circuits',
      'Analyse a circuit with two sources one source at a time, killing the others correctly',
      'Add partial currents and voltages with consistent reference directions and signs',
      'Recognise that power, and circuits with non-linear parts, cannot be superposed',
      'Use Millman’s theorem to find the common voltage of parallel branches containing sources',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 6, section 6–8 (The superposition theorem); Appendix C (Millman’s theorem)' },
      { book: 'grob', where: 'Chapter 10, Network Theorems, sections 10–1 (Superposition) and 10–8 (Millman’s theorem); Chapter 9, sections 9–4 and 9–5 (node-voltage and mesh analysis)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.18 Superposition Theorem)' },
    ],
    tags: ['superposition', 'millman', 'multiple sources', 'linear circuit', 'node voltage', 'mesh'],
    blocks: [
      {
        type: 'text',
        md:
          'A charger and a battery feeding the same load. A sensor bias supply plus the signal riding on it. Two supplies sharing a ground return. Whenever a circuit contains **more than one source**, the series-parallel method stops working: you cannot combine resistors through a source.\n\n' +
          'The **[[superposition theorem]]** turns one hard problem into several easy ones. Let each source act **on its own**, with the others switched off, and solve each simple circuit. The real current in any part is the **sum** of the currents each source causes on its own.',
      },
      { type: 'text', md: '## Why it works: linear circuits' },
      {
        type: 'text',
        md:
          'Superposition is a property of **[[linear circuit|linear circuits]]** — circuits built from resistors and ideal sources, in which every current is proportional to the source that causes it. Double a source and every current it causes doubles. In such a circuit each source pushes its own pattern of currents through the network, and these patterns simply **overlap** without disturbing each other, like two ripples crossing on a pond.\n\n' +
          'To let a source act alone, the others must contribute **nothing** while still leaving the circuit’s paths intact:\n\n' +
          '- an ideal **voltage source** is replaced by a **short circuit** — zero volts, but current can still pass;\n' +
          '- an ideal **current source** is replaced by an **open circuit** — zero amperes;\n' +
          '- any internal resistance of a real source **stays** in the circuit.',
      },
      {
        type: 'steps',
        title: 'Superposition, step by step',
        items: [
          { title: 'Choose reference directions', md: 'Draw an arrow for every current you want (and a + for every voltage) **before** you start. Keep the same arrows for every partial circuit.' },
          { title: 'Keep one source, kill the rest', md: 'Short the other voltage sources and open the other current sources.' },
          { title: 'Solve the simpler circuit', md: 'It is now an ordinary series-parallel circuit. Find each wanted current; give it a **minus sign** if it flows against your reference arrow.' },
          { title: 'Repeat for every source', md: 'One partial circuit per source.' },
          { title: 'Add the partial results', md: 'Add algebraically, signs included. Check the totals with KCL and KVL.' },
        ],
      },
      {
        type: 'figure',
        svg: supSvg(false),
        svgNarrow: supSvg(true),
        caption: 'The worked example. Each source alone drives 3.6 mA down through $R_2$, so together they drive 7.2 mA. The killed source becomes a plain wire.',
      },
      {
        type: 'example',
        title: 'Two voltage sources and a shared resistor',
        problem: '$V_1$ = 18 V feeds node A through $R_1$ = 2 kΩ; $V_2$ = 9 V feeds node A through $R_3$ = 1 kΩ; $R_2$ = 1 kΩ connects A to ground. Reference directions: $I_1$ flows from $V_1$ towards A, $I_3$ from $V_2$ towards A, $I_2$ down through $R_2$. Find all three currents and $V_A$.',
        steps: [
          '**$V_1$ alone** ($V_2$ shorted): $R_2 \\parallel R_3$ = 1 k ∥ 1 k = 500 Ω, in series with $R_1$: 2.5 kΩ. $I_1′$ = 18 V / 2.5 kΩ = 7.2 mA, and $V_A′$ = 7.2 mA × 500 Ω = 3.6 V.',
          'So $I_2′$ = 3.6 V / 1 kΩ = 3.6 mA, and the other 3.6 mA flows through $R_3$ **from A towards the shorted $V_2$** — against the $I_3$ arrow: $I_3′$ = **−3.6 mA**.',
          '**$V_2$ alone** ($V_1$ shorted): $R_1 \\parallel R_2$ = 2 k ∥ 1 k = 667 Ω, in series with $R_3$: 1.667 kΩ. $I_3″$ = 9 V / 1.667 kΩ = 5.4 mA, and $V_A″$ = 5.4 mA × 667 Ω = 3.6 V.',
          'So $I_2″$ = 3.6 mA, and 1.8 mA flows through $R_1$ from A back towards $V_1$: $I_1″$ = **−1.8 mA**.',
          '**Add:** $I_1$ = 7.2 − 1.8 = **5.4 mA**; $I_3$ = −3.6 + 5.4 = **1.8 mA**; $I_2$ = 3.6 + 3.6 = **7.2 mA**; $V_A$ = 3.6 + 3.6 = **7.2 V**.',
          '**Check:** KCL at A: $I_1 + I_3$ = 5.4 + 1.8 = 7.2 mA = $I_2$ ✓. KVL through $R_1$: 18 V − 5.4 mA × 2 kΩ = 7.2 V = $V_A$ ✓.',
        ],
        answer: '$I_1$ = 5.4 mA, $I_2$ = 7.2 mA, $I_3$ = 1.8 mA, $V_A$ = 7.2 V',
      },
      {
        type: 'sim',
        id: 'superposition-explorer',
        params: { mode: 'v1' },
        caption: 'Switch between **Both**, **$V_1$ only** and **Source 2 only** and watch the table fill in. The killed voltage source turns into a short (or the current source into a gap). The “Sum” column always equals “Both on” for currents and voltages — but not for power.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'In the example, $V_2$ is raised from 9 V to 18 V while $V_1$ stays 18 V. Using superposition, what is the new current $I_2$ through $R_2$?',
          answer: 0.0108,
          unit: 'A',
          tolerance: 0.01,
          calc: [{ expr: '2*3.6e-3', label: '$V_2$ part, doubled', unit: 'A' }, { expr: '3.6e-3+Ans', label: '$I_2$' }],
          explain: 'The $V_1$ part is unchanged: 3.6 mA. The $V_2$ part is proportional to $V_2$, so doubling it doubles its contribution: 7.2 mA. $I_2$ = 3.6 + 7.2 = 10.8 mA. Linearity lets you rescale one contribution without recalculating the others.',
        },
      },
      { type: 'text', md: '## Signs, and a current source' },
      {
        type: 'text',
        md:
          'The sign of each partial result is where most mistakes happen. In the example, $V_1$ alone pushes current through $R_3$ **towards** $V_2$, while $V_2$ alone pushes current through $R_3$ **away** from it. The two contributions partly cancel: the 1.8 mA that finally flows is the **difference** of 5.4 mA and 3.6 mA. If you drop the signs you get 9 mA — and a KCL check would show at once that something is wrong.',
      },
      {
        type: 'example',
        title: 'A voltage source and a current source',
        problem: 'A 10 V source feeds node A through $R_1$ = 1 kΩ. $R_2$ = 4 kΩ connects A to ground, and a 2 mA current source pushes current from ground into A. Find $V_A$ and the current in $R_1$ (reference: from the source towards A).',
        steps: [
          '**10 V alone** (current source **opened**): a plain divider. $V_A′$ = 10 V × 4 k / 5 k = 8 V, and $I_{R1}′$ = 10 V / 5 kΩ = 2 mA.',
          '**2 mA alone** (voltage source **shorted**): the 2 mA sees $R_1 \\parallel R_2$ = 800 Ω to ground, so $V_A″$ = 2 mA × 800 Ω = 1.6 V. $R_1$ now carries 1.6 V / 1 kΩ = 1.6 mA from A back into the shorted source: $I_{R1}″$ = −1.6 mA.',
          '**Add:** $V_A$ = 8 + 1.6 = **9.6 V**; $I_{R1}$ = 2 − 1.6 = **0.4 mA**.',
          '**Check:** $R_1$ drops 10 − 9.6 = 0.4 V, and 0.4 V / 1 kΩ = 0.4 mA ✓. KCL at A: 0.4 mA + 2 mA in, 9.6 V / 4 kΩ = 2.4 mA out ✓.',
        ],
        answer: '$V_A$ = 9.6 V; $I_{R1}$ = 0.4 mA',
      },
      { type: 'text', md: '## When superposition does not apply' },
      {
        type: 'text',
        md:
          '**Power does not superpose.** Power depends on the **square** of the current, $P = I^2 R$, and $(a + b)^2$ is not $a^2 + b^2$. In the first example each source alone heats $R_2$ with $(3.6\\text{ mA})^2 \\times 1\\text{ kΩ}$ = 12.96 mW, so adding powers would give 25.9 mW. The real current is 7.2 mA, and the real power is $(7.2\\text{ mA})^2 \\times 1\\text{ kΩ}$ = **51.8 mW** — twice as much. Always add **currents and voltages first**, then calculate power from the totals.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Superposition applies',
            md: '- Resistors with fixed values, ideal and real (linear) sources.\n- Currents and voltages anywhere in the circuit.\n- Mixed DC and AC sources — the basis of analysing amplifiers as “DC bias plus small signal”.',
          },
          {
            title: 'Superposition fails',
            md: '- **Power**, energy, heating — anything that depends on $I^2$ or $V^2$.\n- Circuits with **non-linear** parts: diodes, transistors driven over a wide range, lamps whose resistance changes with temperature, a supply in current limit.\n- Components whose value depends on the current through them.',
          },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'Source A alone heats a resistor with 20 mW, and source B alone heats it with 20 mW, both driving current the same way through it. With both sources on, the resistor dissipates 40 mW.',
          answer: false,
          explain: 'Equal powers mean equal currents, $I$ each. Together the current is $2I$, so the power is $(2I)^2 R = 4 I^2 R$ — **80 mW**, not 40 mW. Add currents, then square.',
        },
      },
      { type: 'text', md: '## Millman’s theorem' },
      {
        type: 'text',
        md:
          'A common special case: several branches, each a source in series with a resistor (or just a resistor), all connected **in parallel** between one node and ground. Batteries in parallel, a charger and a battery sharing a load, or several sensor outputs mixed through resistors all look like this. **[[Millman’s theorem]]** gives the common voltage in one step:',
      },
      {
        type: 'formula',
        tex: 'V_M = \\frac{\\frac{V_1}{R_1} + \\frac{V_2}{R_2} + \\frac{V_3}{R_3} + \\dots}{\\frac{1}{R_1} + \\frac{1}{R_2} + \\frac{1}{R_3} + \\dots}',
        caption: 'Millman’s theorem for parallel branches',
        where: [
          ['V_M', 'voltage of the common node, measured from the other common node (ground)'],
          ['V_k', 'source voltage in branch $k$, with its sign (0 for a branch with no source)'],
          ['R_k', 'total resistance of branch $k$; $1/R_k$ is its [[conductance]]'],
        ],
      },
      {
        type: 'text',
        md:
          'Read it as a **weighted average**: each branch pulls the node towards its own source voltage, with a strength equal to its conductance. A branch with a low resistance pulls hard; a resistor-only branch pulls towards 0 V. Each fraction $V_k/R_k$ is the short-circuit current of that branch — Millman is just every branch turned into its Norton equivalent, the currents added, the resistors combined in parallel, and the result turned back into a voltage. A current source in parallel can be included by adding its current to the top line.',
      },
      {
        type: 'figure',
        svg: millmanSvg(),
        caption: 'Two sources and a load in parallel. The weaker 6 V branch is pulled up to 7.5 V, so current flows **into** it — it is being charged.',
      },
      {
        type: 'example',
        title: 'A charger, a battery and a load',
        problem: 'Branch 1 is 12 V with 1 kΩ, branch 2 is 6 V with 2 kΩ, and branch 3 is a 2 kΩ load, all between the same two nodes. Find the common voltage and the current in each branch.',
        steps: [
          'Top line: 12 V / 1 kΩ + 6 V / 2 kΩ + 0 = 12 mA + 3 mA = 15 mA.',
          'Bottom line: 1/1 kΩ + 1/2 kΩ + 1/2 kΩ = 1 mS + 0.5 mS + 0.5 mS = 2 mS.',
          '$V_M$ = 15 mA / 2 mS = **7.5 V**.',
          'Branch 1 delivers (12 − 7.5) V / 1 kΩ = **4.5 mA** into the node.',
          'Branch 2: (6 − 7.5) V / 2 kΩ = **−0.75 mA** — negative, so 0.75 mA flows *into* the 6 V source.',
          'Load: 7.5 V / 2 kΩ = **3.75 mA**. KCL: 4.5 − 0.75 = 3.75 mA ✓.',
        ],
        answer: '$V_M$ = 7.5 V; 4.5 mA from branch 1, 0.75 mA into branch 2, 3.75 mA in the load',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Two car batteries are connected in parallel with no load: one at 12.6 V with 0.05 Ω internal resistance, one at 12.0 V with 0.1 Ω. What is the common terminal voltage?',
          answer: 12.4,
          unit: 'V',
          tolerance: 0.005,
          calc: [{ expr: '12.6/0.05+12/0.1', label: 'Top', store: 'A', unit: 'A' }, { expr: '1/0.05+1/0.1', label: 'Bottom', unit: 'S' }, { expr: 'A/Ans', label: '$V_M$' }],
          explain: 'Top: 12.6/0.05 + 12.0/0.1 = 252 + 120 = 372 A. Bottom: 20 + 10 = 30 S. $V_M$ = 372/30 = 12.4 V. The current circulating from one battery to the other is (12.6 − 12.4)/0.05 = **4 A** — with no load at all. This is why batteries in different states of charge should not simply be connected in parallel.',
        },
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Paralleling sources',
        md: 'Connecting sources in parallel makes current flow from the higher one into the lower one, limited only by their small internal resistances. With car batteries or lithium cells that current can be tens or hundreds of amperes: enough to melt wires, overheat a cell or make a lead-acid battery vent explosive gas. Match voltages first, or use proper isolation (diodes, a charge controller).',
      },
      {
        type: 'table',
        head: ['Method', 'Best for'],
        rows: [
          ['Series-parallel reduction', 'one source, resistors that can be combined'],
          ['Superposition', 'several sources; understanding what each source contributes'],
          ['Thevenin / Norton', 'one load that changes, or a circuit seen from two terminals'],
          ['Millman', 'parallel branches with sources between two nodes'],
          ['Node-voltage method', 'any network: KCL at each unknown node, solve the equations'],
          ['Mesh method', 'planar networks: KVL around each window, solve the equations'],
        ],
        caption: 'Choosing a method. They all rest on Ohm’s law, KVL and KCL, and always give the same answer.',
      },
      {
        type: 'reveal',
        title: 'Dig deeper: superposition versus node and mesh analysis',
        md:
          'The [[node-voltage method]] and [[mesh current|mesh analysis]] you met with [Kirchhoff’s laws](#lesson-kirchhoffs-laws) handle any number of sources in one go. Millman’s theorem is the node-voltage method for a circuit with only **one** unknown node: KCL at that node, $\\sum (V_k - V_M)/R_k = 0$, rearranged for $V_M$.\n\n' +
          'For two or more unknown nodes the node method gives simultaneous equations, which a calculator or a computer solves easily — circuit simulators do exactly this. Superposition takes more steps but each one is a simple circuit, and it shows **how much each source contributes**. That insight matters when a source is unwanted: hum from the mains, or noise from a digital supply leaking into an analog signal. You ask “what does this one source do on its own?” — a superposition question.',
      },
      {
        type: 'keypoints',
        items: [
          'In a linear circuit, the current or voltage anywhere is the sum of the contributions of each source acting alone.',
          'To let one source act alone, replace other voltage sources by shorts and current sources by opens; keep internal resistances.',
          'Fix reference directions first; a partial current against the arrow is negative. Add algebraically and check with KCL/KVL.',
          'Power does not superpose ($P = I^2R$), and nothing superposes in non-linear circuits.',
          'Millman: $V_M = \\sum(V_k/R_k) / \\sum(1/R_k)$ — a conductance-weighted average of the branch voltages.',
          'A branch whose source is below $V_M$ has current forced into it: parallel sources circulate current even with no load.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'When you analyse the effect of one source using superposition, an ideal voltage source that is switched off is replaced by…',
        choices: ['an open circuit', 'a short circuit', 'a resistor equal to the load', 'a current source'],
        answer: 1,
        explain: 'A voltage source set to zero holds zero volts across itself but still lets current through: a short circuit. Current sources are replaced by open circuits.',
      },
      {
        type: 'order',
        q: 'Put the superposition procedure in order.',
        items: [
          'Choose reference directions for the wanted currents',
          'Keep one source and kill all the others',
          'Solve the resulting series-parallel circuit',
          'Repeat for each of the other sources',
          'Add the partial results with their signs',
        ],
        explain: 'Directions first — otherwise the signs of the partial results cannot be compared.',
      },
      {
        type: 'numeric',
        q: 'Acting alone, source A drives 5 mA through a resistor from left to right. Acting alone, source B drives 2 mA through it from right to left. What current flows with both sources on (positive = left to right)?',
        answer: 0.003,
        unit: 'A',
        tolerance: 0.01,
        calc: '5e-3+(-2e-3)',
        explain: 'Take left to right as positive: +5 mA + (−2 mA) = +3 mA, left to right.',
      },
      {
        type: 'tf',
        q: 'Superposition can be used to find the current in a circuit containing a silicon diode, by treating each source separately.',
        answer: false,
        explain: 'A diode is non-linear: its current is not proportional to the voltage across it, so the contributions of separate sources do not add.',
      },
      {
        type: 'multi',
        q: 'In a linear circuit with two sources, which quantities can be found by adding the contributions of each source? Select all that apply.',
        choices: ['The current in a resistor', 'The voltage at a node', 'The power in a resistor', 'The voltage across a resistor'],
        answer: [0, 1, 3],
        explain: 'Currents and voltages superpose. Power depends on the square of the current, so it must be calculated from the total current.',
      },
      {
        type: 'numeric',
        q: 'Three branches share two nodes: 10 V in series with 1 kΩ, 4 V in series with 1 kΩ, and a 2 kΩ load. What is the common voltage?',
        answer: 5.6,
        unit: 'V',
        tolerance: 0.01,
        calc: [{ expr: '10/1e3+4/1e3', label: 'Top: source currents', store: 'A', unit: 'A' }, { expr: '1/1e3+1/1e3+1/2e3', label: 'Bottom: conductances', unit: 'S' }, { expr: 'A/Ans', label: 'Common voltage' }],
        explain: 'Millman: (10/1k + 4/1k + 0) / (1/1k + 1/1k + 1/2k) = 14 mA / 2.5 mS = 5.6 V.',
      },
      {
        type: 'mcq',
        q: 'In a Millman calculation, one branch comes out with a **negative** current (defined as flowing out of its source into the common node). What does that mean?',
        choices: [
          'The calculation is wrong',
          'Current flows into that branch’s source — it is being charged (or driven backwards)',
          'That branch is open-circuited',
          'That branch has no source',
        ],
        answer: 1,
        explain: 'Its source voltage is below the common node voltage, so the other branches push current into it — like a charger feeding a battery.',
      },
      {
        type: 'match',
        q: 'Match each situation with the most direct method.',
        pairs: [
          ['Several batteries with internal resistances in parallel', 'Millman’s theorem'],
          ['A sensor network feeding loads of different values', 'Thevenin’s theorem'],
          ['How much of the hum at a node comes from one supply', 'Superposition'],
          ['One source and resistors in nested groups', 'Series-parallel reduction'],
        ],
        explain: 'Each tool fits a shape of problem: parallel branches with sources (Millman), a changing load (Thevenin), the contribution of one source (superposition), a single source (reduction).',
      },
      { type: 'gen', exercise: 'superposition-current' },
      { type: 'gen', exercise: 'millman-voltage' },
    ],
  });
})();
