/* Digital → State machines — lesson: asynchronous circuits, races and hazards */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.logic2Kit.svg;
  const DL = EL.dlogic;

  /* ------------------------------------------------------------------ figures */
  /** The general model: combinational logic with the next-state variables fed back through delays. */
  function modelFig(nar) {
    const W = nar ? 360 : 540;
    const H = 252;
    const bx = nar ? 78 : 130;
    const bw = nar ? 170 : 240;
    let s = S.open(W, H, 'Model of an asynchronous sequential circuit: a block of combinational logic with primary inputs x and outputs z. Its next-state outputs Y1 to Yk are fed back to its inputs as y1 to yk through delays Delta 1 to Delta k.');
    s += S.rect(bx, 20, bw, 132, { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1.8, rx: 10 });
    s += S.text(bx + bw / 2, 82, 'combinational', { anchor: 'middle', size: 13, weight: 700 });
    s += S.text(bx + bw / 2, 100, 'logic', { anchor: 'middle', size: 13, weight: 700 });
    // inputs and outputs
    [['x_1', 40], ['x_n', 64]].forEach(([t, y], i) => {
      s += S.arrow(bx - (nar ? 54 : 80), y, bx, y);
      s += S.text(bx - (nar ? 58 : 84), y + 4, i ? 'xₙ' : 'x₁', { anchor: 'end', size: 12.5, weight: 700 });
    });
    s += S.text(bx - (nar ? 30 : 44), 56, '⋮', { anchor: 'middle', size: 12, color: 'var(--c-muted)' });
    [['z₁', 40], ['zₘ', 64]].forEach(([t, y]) => {
      s += S.arrow(bx + bw, y, bx + bw + (nar ? 46 : 80), y);
      s += S.text(bx + bw + (nar ? 50 : 84), y + 4, t, { size: 12.5, weight: 700 });
    });
    // feedback loops
    const fb = [[110, 176, 'Y₁', 'y₁', 'Δ₁'], [138, 212, 'Yₖ', 'yₖ', 'Δₖ']];
    fb.forEach(([yo, yl, Yn, yn, dn]) => {
      const xr = bx + bw + (nar ? 34 : 50);
      const xl = bx - (nar ? 30 : 44);
      const dx = bx + bw / 2 - 26;
      s += S.line(bx + bw, yo, xr, yo, { width: 1.6 });
      s += S.text(bx + bw + 4, yo - 5, Yn, { size: 11.5, weight: 700, color: 'var(--c-accent)' });
      s += S.poly([[xr, yo], [xr, yl], [dx + 52, yl]], { color: 'var(--c-ink)' });
      s += S.rect(dx, yl - 12, 52, 24, { fill: 'var(--c-panel)', color: 'var(--c-warn)', width: 1.8, rx: 5 });
      s += S.text(dx + 26, yl + 5, dn, { anchor: 'middle', size: 13, weight: 700, color: 'var(--c-warn)' });
      s += S.poly([[dx, yl], [xl, yl], [xl, yo]], { color: 'var(--c-ink)' });
      s += S.arrow(xl, yo, bx, yo);
      s += S.text(xl + 6, yo - 5, yn, { size: 11.5, weight: 700, color: 'var(--c-accent)' });
    });
    s += S.text(bx + bw / 2, 196, '⋮', { anchor: 'middle', size: 12, color: 'var(--c-muted)' });
    s += S.text(W / 2, H - 6, 'stable when every yᵢ = Yᵢ', { anchor: 'middle', size: 11.5, color: 'var(--c-muted)', weight: 600 });
    return s + S.close();
  }

  /** The C-element: Y = ab + ay + by with the output fed back. */
  function celFig() {
    const W = 420;
    const H = 214;
    let s = S.open(W, H, 'Gate circuit of Y = ab + ay + by: three AND gates feed a three-input OR gate; the OR output is the state variable y and is fed back to two of the AND gates.');
    const g1 = S.gate('and', 150, 44, 40, 34);
    const g2 = S.gate('and', 150, 102, 40, 34);
    const g3 = S.gate('and', 150, 160, 40, 34);
    const go = S.gate('or', 250, 102, 44, 48, { n: 3 });
    const ra = 50;
    const rb = 74;
    const ry = 104;
    // input rails a, b and the fed-back y
    s += S.line(ra, 20, ra, g2.ins[0][1]) + S.line(rb, 20, rb, g3.ins[0][1]);
    s += S.text(ra, 14, 'a', { anchor: 'middle', size: 13, weight: 700 }) + S.text(rb, 14, 'b', { anchor: 'middle', size: 13, weight: 700 });
    [[g1.ins[0], ra], [g1.ins[1], rb], [g2.ins[0], ra], [g3.ins[0], rb]].forEach(([p, x]) => {
      s += S.line(x, p[1], p[0], p[1]);
      s += S.dot(x, p[1], { r: 2.6 });
    });
    // feedback y
    const yy = 200;
    const xr = 344;
    s += S.line(go.out[0], go.out[1], 400, go.out[1]);
    s += S.text(404, go.out[1] + 4, 'y', { size: 13, weight: 700, color: 'var(--c-accent)' });
    s += S.poly([[xr, go.out[1]], [xr, yy], [ry, yy], [ry, g3.ins[1][1]], [g3.ins[1][0], g3.ins[1][1]]], { color: 'var(--c-accent)' });
    s += S.poly([[ry, g3.ins[1][1]], [ry, g2.ins[1][1]], [g2.ins[1][0], g2.ins[1][1]]], { color: 'var(--c-accent)' });
    s += S.dot(xr, go.out[1], { r: 2.6, color: 'var(--c-accent)' }) + S.dot(ry, g3.ins[1][1], { r: 2.6, color: 'var(--c-accent)' });
    s += S.text(ry - 6, yy - 6, 'y (fed back)', { anchor: 'end', size: 11, color: 'var(--c-accent)', weight: 600 });
    // AND → OR
    [[g1, 0], [g2, 1], [g3, 2]].forEach(([gg, i]) => {
      const [x1, y1] = gg.out;
      const [x2, y2] = go.ins[i];
      const xm = 222;
      s += S.poly([[x1, y1], [xm, y1], [xm, y2], [x2, y2]]);
    });
    s += g1.svg + g2.svg + g3.svg + go.svg;
    s += S.text(go.out[0] + 6, go.out[1] - 8, 'Y', { size: 12, weight: 700 });
    return s + S.close();
  }

  /** K-map of F = A'C' + ABD with the consensus term BC'D. */
  const F1 = (m) => ((!(m & 8) && !(m & 2)) || ((m & 8) && (m & 4) && (m & 1)) ? 1 : 0);
  function kmapFig() {
    return DL.kmapSvg(4, (m) => (F1(m) ? '1' : ''), {
      label: 'Karnaugh map of F = A-bar C-bar + A B D: a block of four 1s in cells 0, 1, 4 and 5, a pair of 1s in cells 13 and 15, and the consensus term B C-bar D covering cells 5 and 13 where the two groups touch',
      loops: [
        { cells: [0, 1, 4, 5], color: 'var(--c-digital)' },
        { cells: [13, 15], color: 'var(--c-warn)' },
        { cells: [5, 13], color: 'var(--c-good)' },
      ],
    });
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
      { type: 'figure', svg: modelFig(false), svgNarrow: modelFig(true), caption: 'Every asynchronous circuit fits this model. The logic computes the **next-state** variables $Y_i$; after the delay of its loop each one arrives back as a **present-state** variable $y_i$.' },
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
          'Reading a flow table is like walking on it. You stand on a stable entry. An input change moves you **sideways** to another column of the same row. If the entry there is stable, you stay; if not, it names the row to move to, and you move **vertically** in that column to the stable entry. A circuit where the trip would never reach a stable entry *oscillates*.\n\n' +
          'Designing goes the other way: specification → flow table → (minimize states) → **state assignment** → excitation table → equations. The new problem compared with a clocked machine lies in the third step.',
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
          'Consider a quiz buzzer with two push buttons $a$ and $b$. Whoever presses first lights a lamp, which stays lit until both buttons are released. There are three states: **R** (rest), **A** (a was first) and **B** (b was first). From R, pressing $a$ leads to A and pressing $b$ leads to B; A and B return to R when both buttons are up.\n\n' +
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
          'This is a [[Race|race]]: a transition in which two or more state variables must change. A race is **critical** when the final state depends on which variable wins, as here. It is **non-critical** when every possible order ends in the right state — for example A = 11 back to R = 00: through 01 or through 10, both lead on to 00 (though a lamp may flash on the way).\n\n' +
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
      {
        type: 'text',
        md:
          'A static-1 hazard is easy to see on a [[Karnaugh map|K-map]]. Take $F = \\overline{A}\\,\\overline{C} + A\\,B\\,D$. Cells 5 (0101) and 13 (1101) are both 1 and differ only in $A$, but they lie in **different** groups. With $B = 1$, $C = 0$, $D = 1$, a change of $A$ hands $F$ over from one product to the other. Because $\\overline{A}$ comes through an inverter, one product may switch off before the other switches on: for a moment both are 0, and so is $F$.',
      },
      { type: 'figure', svg: kmapFig(), caption: 'Groups $\\overline{A}\\,\\overline{C}$ (blue) and $A\\,B\\,D$ (amber) touch at cells 5 and 13 without sharing a term. The green group $B\\,\\overline{C}\\,D$ covers both cells: it stays 1 while $A$ changes.' },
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
