/* Network analysis (DC) — lesson: Series-parallel circuits */
(function () {
  'use strict';
  const EL = window.EL;

  /* The worked-example circuit: 12 V source, R1 in series, R2 across node A, R3 + R4 as a second branch. */
  function exampleSvg(narrow, faults) {
    const W = narrow ? 360 : 480;
    const H = 236;
    const b = EL.netSvg.start(W, H, 'Series-parallel example: R1 in series with R2 in parallel with R3 plus R4');
    const C = b.C;
    const xS = narrow ? 44 : 64;
    const xA = narrow ? 170 : 230;
    const xB = narrow ? 300 : 400;
    const yT = 52;
    const yB = 192;
    const ym = (yT + yB) / 2;
    b.wire([[xS, yB], [xB, yB]]);
    b.wire([[xS, yT], [xS, ym - 22]]);
    b.wire([[xS, ym + 22], [xS, yB]]);
    b.bat(xS, ym - 22, xS, ym + 22);
    b.res(xS, yT, xA, yT, { len: 50 });
    b.res(xA, yT, xB, yT, { len: 50 });
    b.res(xA, yT, xA, yB, { len: 50 });
    b.res(xB, yT, xB, yB, { len: 50 });
    b.dot(xA, yT);
    b.dot(xA, yB);
    b.gnd(xA, yB);
    b.text(xS - 22, ym - 2, 'V_S', { a: 'r', b: 1 });
    b.text(xS - 22, ym + 15, '12 V', { a: 'r', sz: 12, c: C.muted });
    b.text((xS + xA) / 2, yT - 16, 'R_1  1 kΩ', { b: 1, sz: 13 });
    b.text((xA + xB) / 2, yT - 16, 'R_3  1 kΩ', { b: 1, sz: 13 });
    b.text(xA + 14, ym - 2, 'R_2', { a: 'l', b: 1, sz: 13 });
    b.text(xA + 14, ym + 14, '3 kΩ', { a: 'l', sz: 12, c: C.muted });
    b.text(xB + 14, ym - 2, 'R_4', { a: 'l', b: 1, sz: 13 });
    b.text(xB + 14, ym + 14, '2 kΩ', { a: 'l', sz: 12, c: C.muted });
    b.text(xA, yT - 34, 'A', { b: 1, c: C.field });
    b.text(xB + 2, yT - 34, 'B', { b: 1, c: C.field });
    b.dot(xB, yT, { r: 3 });
    if (faults) {
      b.text(xA + 16, yB + 24, '0 V (ground)', { a: 'l', sz: 12, c: C.muted });
    } else {
      b.arrow(xS + 26, yT + 16, xS + 56, yT + 16, { c: C.analog, head: 7 });
      b.text(xS + 62, yT + 21, 'I_T', { a: 'l', b: 1, sz: 13, c: C.analog });
      b.text(xA + 16, yB + 24, '0 V (ground)', { a: 'l', sz: 12, c: C.muted });
    }
    return b.svg(narrow ? null : 520);
  }

  /* Three-section ladder with its node voltages. */
  function ladderSvg(narrow) {
    const step = narrow ? 92 : 128;
    const x0 = narrow ? 40 : 60;
    const W = x0 + step * 3 + (narrow ? 56 : 80);
    const H = 232;
    const b = EL.netSvg.start(W, H, 'Three-section ladder network with node voltages halving at each section');
    const C = b.C;
    const yT = 56;
    const yB = 188;
    const ym = (yT + yB) / 2;
    const xs = [x0, x0 + step, x0 + 2 * step, x0 + 3 * step];
    b.wire([[x0, yB], [xs[3], yB]]);
    b.wire([[x0, yT], [x0, ym - 22]]);
    b.wire([[x0, ym + 22], [x0, yB]]);
    b.bat(x0, ym - 22, x0, ym + 22);
    b.text(x0 - 22, ym + 4, '12 V', { a: 'r', b: 1, sz: 12 });
    const ser = ['1 kΩ', '1 kΩ', '1 kΩ'];
    const sh = ['2 kΩ', '2 kΩ', '1 kΩ'];
    const nv = ['6 V', '3 V', '1.5 V'];
    const nn = ['A', 'B', 'C'];
    for (let k = 0; k < 3; k++) {
      b.res(xs[k], yT, xs[k + 1], yT, { len: narrow ? 40 : 48 });
      b.res(xs[k + 1], yT, xs[k + 1], yB, { len: 48 });
      b.text((xs[k] + xs[k + 1]) / 2, yT - 15, ser[k], { sz: narrow ? 11 : 12, c: C.muted });
      b.text(xs[k + 1] + 11, ym + 4, sh[k], { a: 'l', sz: narrow ? 11 : 12, c: C.muted });
      b.dot(xs[k + 1], yT);
      if (k < 2) b.dot(xs[k + 1], yB);
      b.text(xs[k + 1], yT - 36, nn[k] + ': ' + nv[k], { b: 1, sz: narrow ? 12 : 13, c: C.field });
    }
    b.gnd(xs[1], yB);
    b.text((xs[0] + xs[1]) / 2, yB + 24, 'I_T = 6 mA', { sz: 12, b: 1, c: C.analog });
    return b.svg(narrow ? null : 560);
  }

  EL.lesson({
    id: 'series-parallel',
    subcategory: 'dc-circuits',
    title: 'Series-parallel circuits',
    summary: 'Real circuits mix series and parallel parts. Learn to see which is which, reduce a network to one equivalent resistance, work back out to every current and node voltage, handle ladder networks, and find faults from voltage readings.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Decide which resistors in a network are in series, which are in parallel, and which are neither',
      'Reduce a series-parallel network step by step to a single equivalent resistance',
      'Work back out from the total current to every branch current and every node voltage measured from ground',
      'Solve a ladder network from the far end and recognize the halving ladder',
      'Predict the readings an open or a shorted resistor produces, and use them to locate the fault',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 6, Series-Parallel Circuits, sections 6–1 (Identifying series-parallel relationships), 6–2 (Analysis of series-parallel resistive circuits) and 6–9 (Troubleshooting)' },
      { book: 'grob', where: 'Chapter 6, Series-Parallel Circuits, sections 6–1 to 6–5 and 6–7 (Troubleshooting: opens and shorts)' },
      { book: 'terrell', where: 'Chapter 8, section 8.3 (the R-2R ladder in a D/A converter)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.12.4 Reducing a Complex Resistor Network)' },
    ],
    tags: ['series-parallel', 'equivalent resistance', 'ladder', 'node voltage', 'troubleshooting', 'open', 'short'],
    blocks: [
      {
        type: 'text',
        md:
          'In the DC circuits lessons you met [[series circuit|series]] strings, where one current flows through everything, and [[parallel circuit|parallel]] banks, where every branch sees the same voltage. Almost no useful circuit is purely one or the other. A transistor stage, a sensor interface or a battery charger is a **[[series-parallel circuit]]**: some parts in series, some in parallel, and groups of parts nested inside other groups.\n\n' +
          'The good news is that you do not need any new laws. Ohm’s law, KVL and KCL (from [Kirchhoff’s laws](#lesson-kirchhoffs-laws)) still do all the work. What you need is a **method** — a reliable way to break the network into pieces you already know how to handle, and then to put the answers back together.',
      },
      { type: 'text', md: '## Seeing series and parallel' },
      {
        type: 'text',
        md:
          'Do not judge by how a drawing *looks*. Two resistors drawn side by side are not necessarily in parallel, and two drawn in a line are not necessarily in series. Judge by the **connections**:\n\n' +
          '- Two parts are in **series** when they share one [[node]] and **nothing else** is connected to that node. Then the same current must pass through both.\n' +
          '- Two parts are in **parallel** when they are connected between the **same two nodes**. Then they must have the same voltage across them.\n' +
          '- Many pairs are **neither**. In the circuit below, $R_1$ and $R_2$ are not in series, because $R_3$ also connects to node A; and they are not in parallel, because they do not share both ends.',
      },
      {
        type: 'figure',
        svg: exampleSvg(false),
        svgNarrow: exampleSvg(true),
        caption: 'The example circuit for this lesson. $R_3$ and $R_4$ are in series (only they touch node B). That pair is in parallel with $R_2$ (both run from node A to ground). The whole group is in series with $R_1$.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Name the nodes first',
        md: 'Put a letter on every junction and on ground. Every wire, however long or bent, is part of one node. Then list each resistor by the two nodes it joins — $R_2$: A–0, $R_3$: A–B, $R_4$: B–0. Parts with identical node pairs are in parallel; a node that appears in exactly two parts joins them in series.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In the example circuit, which statement is true?',
          choices: [
            '$R_1$ and $R_2$ are in series',
            '$R_2$ and $R_4$ are in parallel',
            '$R_3$ and $R_4$ are in series',
            '$R_1$ and $R_3$ are in series',
          ],
          answer: 2,
          explain: 'Node B joins only $R_3$ and $R_4$, so the same current flows through both: they are in series. $R_2$ and $R_4$ share ground but not their top ends (A and B differ), and node A has three parts on it, so $R_1$ is in series with neither $R_2$ nor $R_3$.',
        },
      },
      { type: 'text', md: '## Reduce, then work back out' },
      {
        type: 'steps',
        title: 'The method',
        items: [
          { title: 'Find the innermost group', md: 'Look for the simplest pure series or pure parallel combination — usually the part farthest from the source.' },
          { title: 'Replace it with one resistor', md: 'Series: add. Parallel: product over sum for two, or add conductances. Give the new resistor a name such as $R_{34}$.' },
          { title: 'Redraw and repeat', md: 'Each replacement makes a new series or parallel pair appear. Keep going until one [[equivalent resistance]] $R_T$ is left.' },
          { title: 'Find the total current', md: '$I_T = V_S / R_T$. This is the current the source delivers.' },
          { title: 'Work back out', md: 'Undo the reductions in reverse order. In a series part the current is known, so use $V = I R$. In a parallel part the voltage is known, so use $I = V / R$. Check each step with KVL or KCL.' },
        ],
      },
      {
        type: 'formula',
        tex: 'R_T = R_1 + R_2 \\parallel (R_3 + R_4) \\\\ R_a \\parallel R_b = \\frac{R_a \\cdot R_b}{R_a + R_b}',
        caption: 'The equivalent resistance of the example circuit, and the two-resistor parallel rule',
        where: [
          ['R_T', 'total (equivalent) resistance seen by the source, Ω'],
          ['\\parallel', 'read “in parallel with”; it is worked out before the addition, like multiplication'],
          ['R_a, R_b', 'any two resistances in parallel'],
        ],
      },
      {
        type: 'sim',
        id: 'network-reducer',
        params: { preset: 'two' },
        caption: 'The reduction, animated. Each step merges one series or parallel pair (highlighted) until only $R_T$ is left; then the animation expands the network again, filling in currents and node voltages. Use **Back** and **Next** to go at your own pace, or **New values** for fresh numbers.',
      },
      {
        type: 'example',
        title: 'Every current and voltage in the example circuit',
        problem: 'For the circuit above ($V_S$ = 12 V, $R_1$ = 1 kΩ, $R_2$ = 3 kΩ, $R_3$ = 1 kΩ, $R_4$ = 2 kΩ), find $R_T$, the total current, every resistor current and the node voltages $V_A$ and $V_B$.',
        steps: [
          '**Innermost group.** $R_3$ and $R_4$ are in series: $R_{34}$ = 1 kΩ + 2 kΩ = 3 kΩ.',
          '**Next group.** $R_{34}$ is in parallel with $R_2$: two equal 3 kΩ resistors give $R_{234}$ = 1.5 kΩ.',
          '**Total.** $R_{234}$ is in series with $R_1$: $R_T$ = 1 kΩ + 1.5 kΩ = 2.5 kΩ.',
          '**Total current.** $I_T$ = 12 V / 2.5 kΩ = 4.8 mA. It all flows through $R_1$, so $V_1$ = 4.8 mA × 1 kΩ = 4.8 V.',
          '**Back out to node A.** By KVL, $V_A$ = 12 V − 4.8 V = 7.2 V. (Or: 4.8 mA × 1.5 kΩ = 7.2 V across $R_{234}$ — the same thing.)',
          '**Parallel branches.** Both branches see 7.2 V: $I_2$ = 7.2 V / 3 kΩ = 2.4 mA and $I_{34}$ = 7.2 V / 3 kΩ = 2.4 mA. KCL check: 2.4 + 2.4 = 4.8 mA ✓.',
          '**Inside the series pair.** $V_3$ = 2.4 mA × 1 kΩ = 2.4 V and $V_4$ = 2.4 mA × 2 kΩ = 4.8 V, so $V_B$ = 4.8 V. KVL check around the branch: 2.4 + 4.8 = 7.2 V ✓.',
        ],
        answer: '$R_T$ = 2.5 kΩ, $I_T$ = 4.8 mA; $I_2$ = $I_3$ = $I_4$ = 2.4 mA; $V_A$ = 7.2 V, $V_B$ = 4.8 V',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'In the same circuit, $R_4$ is replaced by a 6 kΩ resistor. What is the new total current $I_T$?',
          answer: 0.003871,
          unit: 'A',
          tolerance: 0.02,
          calc: [{ expr: '1e3+6e3', label: '$R_{34}$', unit: 'Ω' }, { expr: 'par(Ans,3e3)', label: 'In parallel with 3 kΩ', unit: 'Ω' }, { expr: '1e3+Ans', label: '$R_T$', unit: 'Ω' }, { expr: '12/Ans', label: '$I_T$' }],
          explain: '$R_{34}$ = 1 k + 6 k = 7 kΩ. In parallel with 3 kΩ: 7 × 3 / 10 = 2.1 kΩ. $R_T$ = 1 k + 2.1 k = 3.1 kΩ, so $I_T$ = 12 V / 3.1 kΩ ≈ 3.87 mA. (Answers within 2 % are accepted.)',
        },
      },
      { type: 'text', md: '## Node voltages measured from ground' },
      {
        type: 'text',
        md:
          'In a bigger network it is easier to describe the circuit by its **node voltages**: the voltage of each node measured from one reference node, the [[ground]]. You measure them with the black lead of the meter left on ground and the red lead moved from node to node. A resistor’s own voltage is then simply the **difference** between the node voltages at its two ends:\n\n' +
          '$$V_{R3} = V_A - V_B = 7.2\\text{ V} - 4.8\\text{ V} = 2.4\\text{ V}$$\n\n' +
          'Ground is a choice, not a property of the circuit. Had we grounded the positive terminal of the source instead, every node voltage would be 12 V lower — $V_A$ = −4.8 V, $V_B$ = −7.2 V — yet every difference, every current and every resistor voltage would be unchanged. A negative [[node voltage]] just means the node is below the reference.',
      },
      {
        type: 'table',
        head: ['Node', 'Voltage to ground', 'How we got it'],
        rows: [
          ['+ terminal', '12 V', 'the source'],
          ['A', '7.2 V', '12 V minus the 4.8 V drop across $R_1$'],
          ['B', '4.8 V', '7.2 V minus the 2.4 V drop across $R_3$ (= the voltage across $R_4$)'],
          ['ground', '0 V', 'the reference'],
        ],
        caption: 'Node voltages of the example circuit. Walking from the source toward ground, each resistor’s drop is subtracted.',
      },
      { type: 'text', md: '## Ladder networks' },
      {
        type: 'text',
        md:
          'A **[[ladder network]]** is a chain of sections, each made of a series resistor (a “rail”) followed by a shunt resistor to ground (a “rung”). Ladders appear in attenuators, in long cables modeled section by section, and in digital-to-analog converters.\n\n' +
          'The rule for a ladder is simple: **start at the far end**. The last rung and the last rail are in series; that pair is in parallel with the rung before it; that is in series with the rail before it — and so on back to the source. Then work forward again: each node voltage is the previous one minus the drop on the rail between them.',
      },
      {
        type: 'figure',
        svg: ladderSvg(false),
        svgNarrow: ladderSvg(true),
        caption: 'A three-section ladder. From nodes A and B, everything to the right looks like 1 kΩ to ground (2 kΩ ∥ 2 kΩ), and the last rung is 1 kΩ too — the same as the rail feeding it. So each rail drops exactly as much as is left after it, and each node voltage is half of the one before.',
      },
      {
        type: 'example',
        title: 'Solving the ladder',
        problem: 'Find the total current and the node voltages A, B and C of the ladder above.',
        steps: [
          'Far end: 1 kΩ rail + 1 kΩ rung = 2 kΩ. In parallel with the 2 kΩ rung at B: 1 kΩ.',
          'Add the rail before it: 1 kΩ + 1 kΩ = 2 kΩ. In parallel with the 2 kΩ rung at A: 1 kΩ.',
          'Add the first rail: $R_T$ = 2 kΩ, so $I_T$ = 12 V / 2 kΩ = 6 mA.',
          'Forward: the first rail drops 6 mA × 1 kΩ = 6 V, so $V_A$ = 6 V.',
          'At A the current splits equally between the 2 kΩ rung and the 2 kΩ that the rest of the ladder presents: 3 mA each. The second rail drops 3 V, so $V_B$ = 3 V.',
          'Same again: 1.5 mA flows on, the last rail drops 1.5 V, and $V_C$ = 1.5 V.',
        ],
        answer: '$I_T$ = 6 mA; $V_A$ = 6 V, $V_B$ = 3 V, $V_C$ = 1.5 V',
      },
      {
        type: 'sim',
        id: 'network-reducer',
        title: 'Reducing a ladder',
        params: { preset: 'ladder' },
        caption: 'The same ladder, reduced from the far end and expanded again. Watch the node voltages appear: 6 V, 3 V, 1.5 V.',
      },
      {
        type: 'reveal',
        title: 'Dig deeper: the R-2R ladder in a D/A converter',
        md:
          'The halving you just saw is no accident. A ladder of rails $R$ and rungs $2R$, ended with $2R$, presents exactly $R$ when you look into it from any node, so the current divides in two at every node. A **digital-to-analog converter** uses this: each bit of a binary number switches one rung between ground and the output line, and each rung carries half the current of the rung before it. The output is then proportional to the binary number — and the converter needs only two resistor values, which are easy to match on a chip. You will meet it again with the op-amp circuits that turn the current into a voltage, in [Digital-to-analog converters](#lesson-dac).',
      },
      { type: 'text', md: '## Troubleshooting: opens and shorts' },
      {
        type: 'text',
        md:
          'A resistor can fail **[[open circuit|open]]** (cracked, burned or with a broken joint: infinite resistance) or **[[short circuit|shorted]]** (bridged by a solder splash or a damaged part: almost zero resistance). Because a series-parallel circuit has groups inside groups, each fault leaves a different fingerprint on the node voltages. The table compares them for the example circuit.',
      },
      {
        type: 'table',
        head: ['Fault', '$R_T$', '$I_T$', '$V_A$', '$V_B$'],
        rows: [
          ['none (normal)', '2.5 kΩ', '4.8 mA', '7.2 V', '4.8 V'],
          ['$R_1$ open', '∞', '0', '0 V', '0 V'],
          ['$R_2$ open', '4 kΩ', '3 mA', '9 V', '6 V'],
          ['$R_3$ open', '4 kΩ', '3 mA', '9 V', '0 V'],
          ['$R_4$ open', '4 kΩ', '3 mA', '9 V', '9 V'],
          ['$R_1$ shorted', '1.5 kΩ', '8 mA', '12 V', '8 V'],
          ['$R_2$ shorted', '1 kΩ', '12 mA', '0 V', '0 V'],
          ['$R_3$ shorted', '2.2 kΩ', '5.45 mA', '6.55 V', '6.55 V'],
          ['$R_4$ shorted', '1.75 kΩ', '6.86 mA', '5.14 V', '0 V'],
        ],
        caption: 'Fault fingerprints for the example circuit ($V_S$ = 12 V). With $R_1$ open the full 12 V appears across the break. An open $R_3$ and an open $R_4$ look the same at node A; only $V_B$ tells them apart.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'An open resistor',
            md: '- Total resistance **rises**, total current falls.\n- Its own branch current stops, and the voltage that the rest of that branch used to drop now appears **across the break**: the full 12 V when $R_1$ opens, but only the 9 V at node A when $R_3$ or $R_4$ opens.\n- Parallel parts next to it get **more** voltage (the divider shifts toward them).\n- With no current in the branch, a node takes the voltage of the side it is still connected to: $V_B$ rises to 9 V (the same as $V_A$) when $R_4$ opens, but falls to 0 V when $R_3$ opens. The break lies between the last node that reads right and the first that reads wrong.',
          },
          {
            title: 'A shorted resistor',
            md: '- Total resistance **falls**, total current rises — sometimes enough to overheat another part.\n- Its own voltage drops to **zero**: the nodes at its two ends read the same.\n- Anything in parallel with it is shorted too and loses its voltage.\n- Series parts upstream take **more** voltage and dissipate more power.',
          },
        ],
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Measure safely',
        md: 'Measure **voltages** with the circuit powered, one lead on ground. Measure **resistance** only with the power **off** and, if possible, one end of the part lifted — in circuit, the ohmmeter also sees every parallel path. A shorted part can make the supply deliver far more current than normal: if something smells hot, switch off first and investigate afterward.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In the example circuit you measure $V_A$ = 9 V and $V_B$ = 6 V. Which fault fits?',
          choices: ['$R_1$ open', '$R_2$ open', '$R_4$ open', '$R_3$ shorted'],
          answer: 1,
          explain: 'With $R_2$ open only the $R_3$–$R_4$ branch is left: $R_T$ = 4 kΩ, 3 mA, $V_A$ = 9 V, and $R_3$, $R_4$ divide it into 6 V at B. An open $R_4$ gives the same 9 V at A but 9 V at B as well, because no current flows through $R_3$; an open $R_3$ leaves B at 0 V. Measuring two nodes tells these faults apart.',
        },
      },
      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'series-parallel', height: 380 }, title: 'A series-parallel network to measure',
        caption: 'Hover over any part to read its voltage, current and power. Reduce the network by hand first, then check each of your values against the readings.' },
      {
        type: 'keypoints',
        items: [
          'Judge series and parallel by **nodes**, not by the drawing: series parts share a node with nothing else on it; parallel parts share both nodes.',
          'Reduce from the part farthest from the source, redraw after each step, and name the combinations ($R_{34}$, $R_{234}$…).',
          '$I_T = V_S / R_T$; then work back out: series parts share a current ($V = IR$), parallel parts share a voltage ($I = V/R$). Check with KVL and KCL.',
          'Node voltages are measured from ground; a resistor’s voltage is the difference of the node voltages at its ends. Moving ground changes node voltages, never differences.',
          'Solve ladders from the far end. A rail-$R$ / rung-$2R$ ladder halves the voltage at each node.',
          'An open raises $R_T$ and puts the whole voltage of its branch across the break; a short lowers $R_T$ and makes the voltage across itself zero. Measure several nodes to locate a fault.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Two resistors are connected so that both ends of one go to the same two nodes as both ends of the other. They are…',
        choices: ['in series', 'in parallel', 'neither', 'in series only if they are equal'],
        answer: 1,
        explain: 'Sharing both nodes is the definition of parallel: they must have the same voltage across them.',
      },
      {
        type: 'numeric',
        q: 'A 470 Ω resistor is in series with the parallel combination of 1 kΩ and 1.5 kΩ. What is the total resistance?',
        answer: 1070,
        unit: 'Ω',
        tolerance: 0.01,
        calc: [{ expr: 'par(1e3,1.5e3)', label: '1 kΩ ∥ 1.5 kΩ', unit: 'Ω' }, { expr: 'Ans+470', label: 'Add the series 470 Ω' }],
        explain: '1 kΩ ∥ 1.5 kΩ = 1.5 / 2.5 kΩ = 600 Ω. Adding the series 470 Ω gives 1070 Ω.',
      },
      {
        type: 'order',
        q: 'Put the steps of analyzing a series-parallel circuit in order.',
        items: [
          'Label the nodes',
          'Combine the innermost series or parallel group',
          'Redraw and repeat until one resistance $R_T$ is left',
          'Calculate $I_T = V_S / R_T$',
          'Work back out to each branch current and node voltage',
        ],
        explain: 'Reduce first, find the total current, then expand the network again in reverse order.',
      },
      {
        type: 'numeric',
        q: 'In a circuit, node A is at 9.0 V and node B at 3.5 V, both measured from ground. A 2.2 kΩ resistor connects A and B. What current flows through it?',
        answer: 0.0025,
        unit: 'A',
        tolerance: 0.02,
        calc: [{ expr: '9-3.5', label: 'Voltage across the resistor', unit: 'V' }, { expr: 'Ans/2.2e3', label: 'Current' }],
        explain: 'The resistor’s voltage is the difference: 9.0 − 3.5 = 5.5 V. $I$ = 5.5 V / 2.2 kΩ = 2.5 mA, from A to B.',
      },
      {
        type: 'tf',
        q: 'If you move the ground reference to a different node, the current in every resistor changes.',
        answer: false,
        explain: 'Ground is only the reference for measuring. Node voltages shift by the same amount, so every difference — and therefore every current — stays the same.',
      },
      {
        type: 'multi',
        q: 'In the lesson’s example circuit, $R_2$ (between node A and ground) fails **open**. What happens? Select all that apply.',
        choices: ['The total current falls', '$V_A$ rises', 'The current through $R_4$ rises', 'The voltage across $R_1$ rises'],
        answer: [0, 1, 2],
        explain: '$R_T$ rises from 2.5 kΩ to 4 kΩ, so $I_T$ falls from 4.8 to 3 mA and $R_1$ drops only 3 V instead of 4.8 V. $V_A$ rises from 7.2 to 9 V, so the $R_3$–$R_4$ branch carries 3 mA instead of 2.4 mA.',
      },
      {
        type: 'match',
        q: 'Match each symptom with the most likely fault in a series-parallel circuit.',
        pairs: [
          ['0 V across a resistor that should drop several volts, and higher total current', 'that resistor is shorted'],
          ['The full supply voltage across one series resistor, no current anywhere', 'that resistor is open'],
          ['One parallel branch carries no current; the others carry more than normal', 'a resistor in that branch is open'],
          ['Two adjacent nodes read exactly the same voltage', 'the part between them is shorted (or carries no current)'],
        ],
        explain: 'Opens stop current and collect voltage; shorts pass current and lose their voltage.',
      },
      {
        type: 'mcq',
        q: 'A ladder has 1 kΩ rails and 2 kΩ rungs and is ended with a 2 kΩ resistor. Looking into the first node from the source, the rest of the ladder is…',
        choices: ['0.5 kΩ', '1 kΩ', '2 kΩ', 'it depends on the number of sections'],
        answer: 1,
        calc: [{ expr: 'par(2e3,2e3)', label: 'Far end: 2 kΩ ∥ 2 kΩ', unit: 'Ω' }, { expr: 'Ans+1e3', label: 'Add a 1 kΩ rail', unit: 'Ω' }, { expr: 'par(Ans,2e3)', label: 'In parallel with the next 2 kΩ rung', unit: 'Ω' }],
        explain: 'At the far end 2 kΩ ∥ 2 kΩ = 1 kΩ; add a 1 kΩ rail to get 2 kΩ, in parallel with the next 2 kΩ rung gives 1 kΩ again — however many sections there are.',
      },
      { type: 'gen', exercise: 'sp-equivalent-resistance' },
      { type: 'gen', exercise: 'ladder-voltage' },
    ],
  });
})();
