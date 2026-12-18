/* Lesson: JFETs (Analog → Semiconductor devices, Stage 2). */
(function () {
  'use strict';
  const S = EL.dev2Kit.svg;
  const MUTED = 'var(--c-muted)';

  // Cross-section of an n-channel JFET with depletion regions, plus the n- and p-channel symbols.
  function structure(ox, oy) {
    let b = '';
    const x0 = ox + 30, w = 240, y0 = oy + 70, h = 64;
    b += S.rect(x0, y0, w, h, { fill: 'var(--c-ntype)', color: 'var(--c-line)', w: 1.2 });
    b += S.rect(x0 + 70, y0 - 30, 100, 30, { fill: 'var(--c-ptype)', color: 'var(--c-line)', w: 1.2 });
    b += S.rect(x0 + 70, y0 + h, 100, 30, { fill: 'var(--c-ptype)', color: 'var(--c-line)', w: 1.2 });
    // depletion regions, wider at the drain end
    b += S.path('M' + (x0 + 70) + ' ' + y0 + ' L' + (x0 + 70) + ' ' + (y0 + 8) + ' Q' + (x0 + 120) + ' ' + (y0 + 12) + ' ' + (x0 + 170) + ' ' + (y0 + 22) + ' L' + (x0 + 170) + ' ' + y0 + ' Z', { fill: 'var(--c-sim-bg)', color: 'var(--c-field)', w: 1.4, dash: '4 3', opacity: 0.85 });
    b += S.path('M' + (x0 + 70) + ' ' + (y0 + h) + ' L' + (x0 + 70) + ' ' + (y0 + h - 8) + ' Q' + (x0 + 120) + ' ' + (y0 + h - 12) + ' ' + (x0 + 170) + ' ' + (y0 + h - 22) + ' L' + (x0 + 170) + ' ' + (y0 + h) + ' Z', { fill: 'var(--c-sim-bg)', color: 'var(--c-field)', w: 1.4, dash: '4 3', opacity: 0.85 });
    b += S.t(x0 + 120, y0 - 11, 'p', { size: 13, color: 'var(--c-hole)' }) + S.t(x0 + 120, y0 + h + 20, 'p', { size: 13, color: 'var(--c-hole)' });
    b += S.t(x0 + 120, y0 + h / 2 + 5, 'n channel', { size: 12.5, color: 'var(--c-electron)' });
    b += S.t(x0 + 36, y0 + h / 2 + 5, 'n', { size: 12.5, color: 'var(--c-electron)' }) + S.t(x0 + w - 36, y0 + h / 2 + 5, 'n', { size: 12.5, color: 'var(--c-electron)' });
    // terminals
    b += S.rect(x0 - 10, y0 + 8, 10, h - 16, { fill: 'var(--c-metal)' }) + S.rect(x0 + w, y0 + 8, 10, h - 16, { fill: 'var(--c-metal)' });
    b += S.W([[x0 - 5, y0 + 8], [x0 - 5, oy + 22]]) + S.t(x0 - 5, oy + 14, 'Source', { size: 12.5 });
    b += S.W([[x0 + w + 5, y0 + 8], [x0 + w + 5, oy + 22]]) + S.t(x0 + w + 5, oy + 14, 'Drain', { size: 12.5 });
    b += S.W([[x0 + 120, y0 - 30], [x0 + 120, oy + 22]]) + S.t(x0 + 120, oy + 14, 'Gate', { size: 12.5 });
    b += S.W([[x0 + 120, y0 + h + 30], [x0 + 120, y0 + h + 42], [x0 + 196, y0 + h + 42]], { dash: '4 3' }) + S.t(x0 + 202, y0 + h + 46, 'gates joined', { size: 11, anchor: 'start', color: MUTED, weight: 500 });
    b += S.t(x0 + 120, y0 + h + 72, 'depletion regions (dashed) grow as V_{GS} goes negative', { size: 11.5, color: 'var(--c-field)', weight: 500 });
    return b;
  }
  function symbols(ox, oy) {
    let b = '';
    const n = S.jfet(ox + 60, oy + 80, 22);
    b += n.svg + S.t(n.d[0] + 8, n.d[1] + 4, 'D', { size: 12, anchor: 'start' }) + S.t(n.s[0] + 8, n.s[1] + 4, 'S', { size: 12, anchor: 'start' }) + S.t(n.g[0] - 6, n.g[1] + 4, 'G', { size: 12, anchor: 'end' });
    b += S.t(ox + 60, oy + 140, 'n-channel', { size: 12.5 }) + S.t(ox + 60, oy + 156, 'arrow in', { size: 11, color: MUTED, weight: 500 });
    const p = S.jfet(ox + 160, oy + 80, 22, { p: true });
    b += p.svg + S.t(p.d[0] + 8, p.d[1] + 4, 'D', { size: 12, anchor: 'start' }) + S.t(p.s[0] + 8, p.s[1] + 4, 'S', { size: 12, anchor: 'start' }) + S.t(p.g[0] - 6, p.g[1] + 4, 'G', { size: 12, anchor: 'end' });
    b += S.t(ox + 160, oy + 140, 'p-channel', { size: 12.5 }) + S.t(ox + 160, oy + 156, 'arrow out', { size: 11, color: MUTED, weight: 500 });
    return b;
  }
  function structureFigure(narrow) {
    const label = 'Cross-section of an n-channel JFET with source, drain and two joined p-type gate regions, and the schematic symbols of n-channel and p-channel JFETs';
    if (narrow) return S.svg(330, 400, structure(10, 0) + symbols(50, 226), label);
    return S.svg(560, 220, structure(0, 0) + symbols(320, 20), label);
  }

  // Self-bias circuit and graphical Q-point for two devices of the same type (spread).
  function selfBiasFigure(narrow) {
    const A = { IDSS: 6, Voff: -2.5 }, B = { IDSS: 14, Voff: -6 };
    const RS = 0.47; // kΩ → V per mA
    const solve = (d) => {
      let lo = d.Voff, hi = 0;
      for (let k = 0; k < 60; k++) {
        const m = (lo + hi) / 2;
        const id = d.IDSS * Math.pow(1 - m / d.Voff, 2);
        if (m + id * RS > 0) hi = m; else lo = m;
      }
      const v = (lo + hi) / 2;
      return [v, -v / RS];
    };
    let b = '';
    // circuit
    const cx0 = narrow ? 70 : 20;
    const j = S.jfet(cx0 + 90, 110, 22);
    b += j.svg;
    b += S.L(j.d[0] - 14, 30, j.d[0] + 14, 30, { w: 2.4 }) + S.t(j.d[0], 20, '+V_{DD}', { size: 12.5 });
    b += S.res(j.d[0], 30, j.d[0], j.d[1], { len: 34 }) + S.t(j.d[0] + 12, 62, 'R_{D}', { size: 12.5, anchor: 'start' });
    b += S.res(j.s[0], j.s[1], j.s[0], 206, { len: 34 }) + S.t(j.s[0] + 12, 178, 'R_{S}', { size: 12.5, anchor: 'start' }) + S.gnd(j.s[0], 212);
    b += S.W([[j.g[0], j.g[1]], [cx0 + 30, j.g[1]]]) + S.res(cx0 + 30, j.g[1], cx0 + 30, 206, { len: 34 }) + S.t(cx0 + 18, 178, 'R_{G}', { size: 12.5, anchor: 'end' }) + S.gnd(cx0 + 30, 212);
    b += S.t(cx0 + 20, 238, 'V_{G} = 0, V_{S} = I_{D}R_{S}', { size: 11.5, anchor: 'start', color: MUTED, weight: 500 });
    b += S.t(cx0 + 20, 254, 'so V_{GS} = −I_{D}R_{S}', { size: 11.5, anchor: 'start', color: 'var(--c-analog)' });
    // graph
    const gx = narrow ? 56 : 266, gy = narrow ? 300 : 24, gw = 250, gh = 200;
    const X = (v) => gx + ((v + 6) / 6) * gw;
    const Y = (i) => gy + gh - (i / 15) * gh;
    b += S.L(gx, Y(0), gx + gw + 6, Y(0), { color: 'var(--c-ink)', w: 1.5 }) + S.L(X(0), Y(0), X(0), gy - 6, { color: 'var(--c-ink)', w: 1.5 });
    [-6, -4, -2].forEach((v) => { b += S.t(X(v), Y(0) + 16, String(v).replace('-', '−'), { size: 10.5, color: MUTED, weight: 500 }); });
    [5, 10, 15].forEach((i) => { b += S.L(X(0) - 4, Y(i), X(0), Y(i), { color: 'var(--c-ink)', w: 1.2 }) + S.t(X(0) + 6, Y(i) + 4, i + ' mA', { size: 10.5, anchor: 'start', color: MUTED, weight: 500 }); });
    b += S.t(gx, Y(0) + 32, 'V_{GS} (V)', { size: 12, anchor: 'start' }) + S.t(X(0) - 6, gy - 10, 'I_{D}', { size: 12, anchor: 'end' });
    const curve = (d, col, name) => {
      let p = '';
      for (let k = 0; k <= 40; k++) {
        const v = d.Voff + (k / 40) * -d.Voff;
        p += (k ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(d.IDSS * Math.pow(1 - v / d.Voff, 2)).toFixed(1);
      }
      return S.path(p, { color: col, w: 2.2 });
    };
    b += curve(B, 'var(--c-trace2)') + curve(A, 'var(--c-trace1)');
    b += S.L(X(-5.8), Y(4.4), X(-5.2), Y(4.4), { color: 'var(--c-trace2)', w: 2.4 }) + S.t(X(-5.1), Y(4.4) + 4, 'max device', { size: 11, anchor: 'start', color: 'var(--c-trace2)' });
    b += S.L(X(-5.8), Y(3.0), X(-5.2), Y(3.0), { color: 'var(--c-trace1)', w: 2.4 }) + S.t(X(-5.1), Y(3.0) + 4, 'min device', { size: 11, anchor: 'start', color: 'var(--c-trace1)' });
    // fixed V_GS = -1.5 V line
    b += S.L(X(-1.5), Y(0), X(-1.5), Y(15), { color: MUTED, w: 1.4, dash: '4 4' }) + S.t(X(-1.5) - 4, Y(12.2), 'fixed V_{GS}', { size: 10.5, anchor: 'end', color: MUTED, weight: 500 });
    // self-bias line
    const v1 = -6;
    b += S.L(X(0), Y(0), X(v1), Y(-v1 / RS > 15 ? 15 : -v1 / RS), { color: 'var(--c-analog)', w: 2.2 });
    b += S.t(X(-4.7), Y(14.4), 'bias line', { size: 11, anchor: 'start', color: 'var(--c-analog)' }) + S.t(X(-4.7), Y(13.4), 'I_{D} = −V_{GS}/R_{S}', { size: 10.5, anchor: 'start', color: 'var(--c-analog)', weight: 500 });
    [solve(A), solve(B)].forEach(([v, i]) => { b += S.circ(X(v), Y(i), 5, { color: 'var(--c-warn)', w: 2.4, fill: 'var(--c-warn)' }); });
    const qa = solve(A), qb = solve(B);
    b += S.t(X(qb[0]) - 10, Y(qb[1]) - 8, 'Q', { size: 12, anchor: 'end', color: 'var(--c-warn)' }) + S.t(X(qa[0]) - 10, Y(qa[1]) - 6, 'Q', { size: 12, anchor: 'end', color: 'var(--c-warn)' });
    const label = 'Self-bias circuit with R_G from gate to ground and R_S in the source, and a graph of two transfer curves (minimum and maximum device) crossed by the self-bias line, giving two Q-points close together';
    return narrow ? S.svg(360, 560, b, label) : S.svg(560, 270, b, label);
  }

  EL.lesson({
    id: 'jfet',
    subcategory: 'semiconductors',
    title: 'JFETs',
    summary: 'The junction field-effect transistor: a channel whose width — and so its current — is squeezed by the depletion regions of a reverse-biased gate. Voltage-controlled, almost no gate current, square-law transfer curve.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Explain how the depletion regions of the gate junction control the channel, and what pinch-off and $V_{GS(off)}$ mean',
      'Read the drain characteristics: ohmic region, pinch-off, constant-current region, cutoff',
      'Use the square law $I_D = I_{DSS}(1 - V_{GS}/V_{GS(off)})^2$',
      'Bias a JFET with self-bias or voltage-divider bias and find the Q-point graphically and algebraically',
      'Compare JFETs with BJTs and MOSFETs and use a JFET as a voltage-controlled resistor or switch',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 17, section 17-5 DC Operation of FETs (JFET characteristics, self-bias, voltage-divider bias)' },
      { book: 'grob', where: 'Chapter 30, sections 30-1 JFETs and Their Characteristics and 30-2 JFET Biasing Techniques' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.3 Junction Field-Effect Transistors)' },
    ],
    tags: ['JFET', 'FET', 'pinch-off', 'IDSS', 'VGS(off)', 'self-bias', 'square law'],
    blocks: [
      { type: 'text', md:
        'A [[bipolar junction transistor]] is *current*-controlled: base current in, collector current out. A [[field-effect transistor]] is *voltage*-controlled: the voltage on its gate sets the current, and the gate itself draws practically nothing. You have met one FET already, the [MOSFET](#lesson-mosfet). The **[[JFET]]** — junction FET — is the older, simpler cousin.\n\n' +
        'Picture a soft garden hose with water flowing through it. Squeeze it from both sides and less water gets through; squeeze hard enough and the flow stops. In a JFET the “hose” is a conducting **channel** of doped silicon, and the hands that squeeze it are the **depletion regions** of a reverse-biased PN junction. The gate voltage sets how hard they squeeze.' },

      { type: 'text', md:
        '## Construction\n\n' +
        'An **n-channel JFET** is a bar of N-type silicon with a contact at each end: the **source** (where electrons enter) and the **drain** (where they leave). Two P-type regions, connected together, are diffused into the sides of the bar: the **gate**. Each gate region forms a PN junction with the channel.\n\n' +
        'In normal use the gate–channel junctions are always **reverse-biased**: for an n-channel JFET the gate is made negative with respect to the source. A reverse-biased junction passes only a tiny [[leakage current]] (nanoamps), which is why a JFET’s input resistance is enormous — typically 10⁹ Ω or more. A **p-channel JFET** is the mirror image: P-type channel, N-type gate, all polarities reversed.' },
      { type: 'figure', svg: structureFigure(false), svgNarrow: structureFigure(true), caption: 'An n-channel JFET. Left: the channel between source and drain, with the P-type gate regions on both sides. Right: the symbols. The gate arrow points into an n-channel (from P to N, like a diode) and out of a p-channel.' },

      { type: 'text', md:
        '## Squeezing the channel: $V_{GS}$\n\n' +
        'With the gate tied to the source ($V_{GS}$ = 0) only the thin built-in [[depletion region]] eats into the channel: it is wide open, and the current is the largest the JFET can carry.\n\n' +
        'Make the gate negative and the reverse bias grows. The depletion regions — which contain no free electrons — spread into the channel from both sides. The conducting path gets narrower, its resistance rises and the drain current falls. At one particular voltage the two depletion regions meet in the middle and the channel is closed: the [[gate–source cutoff voltage]] $V_{GS(off)}$, typically −0.5 V to −8 V. Beyond it, $I_D$ ≈ 0.\n\n' +
        'So the gate voltage *depletes* a channel that is normally conducting. A JFET is a **depletion-mode** device: it is ON with zero gate voltage and you turn it OFF with reverse bias — the opposite of the enhancement MOSFETs used in logic.' },

      { type: 'text', md:
        '## Pinch-off and the constant-current region\n\n' +
        'Now hold $V_{GS}$ fixed and raise the drain–source voltage $V_{DS}$ from zero.\n\n' +
        '1. **Ohmic region.** At small $V_{DS}$ the channel acts like a resistor: double $V_{DS}$ and $I_D$ nearly doubles.\n' +
        '2. **Pinch-off.** The drain end of the channel is more positive than the source end, so the gate junction is more reverse-biased *there*. As $V_{DS}$ rises, the depletion regions bulge toward the drain end until they almost touch. This happens at $V_{DS} = V_{GS} - V_{GS(off)}$, the [[pinch-off]] point.\n' +
        '3. **Constant-current region.** Raising $V_{DS}$ further only lengthens the pinched zone. Any extra voltage is dropped across it, and $I_D$ levels off — the JFET now behaves like a current source whose value is set by $V_{GS}$. This is the region used for amplifiers.\n' +
        '4. **Breakdown.** At a high enough $V_{DS}$ (typically 25–50 V) the gate junction breaks down at the drain end and the current rises sharply. Stay below the rating.\n\n' +
        'The curve for $V_{GS}$ = 0 levels off at the [[drain–source saturation current]] $I_{DSS}$ — the maximum useful drain current. For $V_{GS}$ = 0, pinch-off happens at $V_{DS} = |V_{GS(off)}|$, a value often called the **pinch-off voltage** $V_P$.' },
      { type: 'sim', id: 'jfet-inside', caption: 'Inside an n-channel JFET. Make $V_{GS}$ more negative and watch the depletion regions squeeze the channel; raise $V_{DS}$ and see the channel pinch off at the drain end while the current levels off. The orange dot follows the operating point on both graphs.' },
      { type: 'callout', kind: 'note', title: '“Saturation” means different things', md: 'For a JFET (and a MOSFET), the flat part of the drain curves is often called the *saturation* region — the current has saturated. For a BJT, [[saturation]] means the opposite end: the transistor is fully on with almost no voltage across it. To avoid confusion this course calls the flat JFET region the **constant-current region**.' },
      { type: 'check', question: { type: 'numeric', q: 'A JFET has $V_{GS(off)}$ = −5 V and is biased at $V_{GS}$ = −2 V. At what drain–source voltage does the channel pinch off?', answer: 3, unit: 'V', tolerance: 0.02, calc: '-2-(-5)', explain: 'Pinch-off occurs at $V_{DS} = V_{GS} - V_{GS(off)} = -2 - (-5) = 3$ V. Below 3 V the JFET is in the ohmic region; above it, in the constant-current region.' } },

      { type: 'text', md:
        '## The transfer characteristic: a square law\n\n' +
        'In the constant-current region the drain current depends only on $V_{GS}$. Plotting $I_D$ against $V_{GS}$ gives the [[transfer characteristic]]: a parabola that starts at $I_{DSS}$ (for $V_{GS}$ = 0) and falls to zero at $V_{GS(off)}$.' },
      { type: 'formula', tex: 'I_D = I_{DSS} \\left(1 - \\frac{V_{GS}}{V_{GS(off)}}\\right)^2', caption: 'JFET square law (constant-current region, $V_{GS(off)} \\le V_{GS} \\le 0$)', where: [['I_D', 'drain current (A)'], ['I_{DSS}', 'drain current with $V_{GS}$ = 0 (A), from the datasheet'], ['V_{GS}', 'gate–source voltage (V), negative for an n-channel JFET'], ['V_{GS(off)}', 'gate–source cutoff voltage (V), where $I_D$ falls to zero']] },
      { type: 'example', title: 'Using the square law', problem: 'A JFET has $I_{DSS}$ = 12 mA and $V_{GS(off)}$ = −5 V. Find $I_D$ at $V_{GS}$ = 0, −1, −2.5 and −4 V.', steps: [
        '$V_{GS}$ = 0: $I_D = I_{DSS}$ = **12 mA**.',
        '$V_{GS}$ = −1 V: $V_{GS}/V_{GS(off)} = 0.2$, so $I_D = 12 \\times (0.8)^2 = 12 \\times 0.64$ = **7.68 mA**.',
        '$V_{GS}$ = −2.5 V (half of $V_{GS(off)}$): $I_D = 12 \\times (0.5)^2$ = **3 mA** — only a quarter of $I_{DSS}$.',
        '$V_{GS}$ = −4 V: $I_D = 12 \\times (0.2)^2 = 12 \\times 0.04$ = **0.48 mA**.',
      ], answer: '12 mA, 7.68 mA, 3 mA and 0.48 mA: the curve is steep near 0 V and flattens near cutoff.' },
      { type: 'callout', kind: 'warning', title: 'Huge spread between parts', md: '$I_{DSS}$ and $V_{GS(off)}$ vary enormously between JFETs with the same part number — a datasheet may give $I_{DSS}$ from 1 mA to 5 mA and $V_{GS(off)}$ from −0.5 V to −6 V. A design must work for the whole range, which is what the bias circuits below are for. Also, never forward-bias the gate: above about +0.5 V the gate junction conducts and the high input resistance is gone.' },

      { type: 'text', md:
        '## Biasing a JFET\n\n' +
        'The simplest idea — a fixed negative voltage on the gate (“gate bias”) — works badly: with the spread above, the same $V_{GS}$ could give almost any current from zero to several mA. Two circuits do much better, both with an n-channel JFET running from a single positive supply.\n\n' +
        '### Self-bias\n\n' +
        'Connect the gate to ground through a large resistor $R_G$ (say 1 MΩ; no current flows in it, so the gate sits at 0 V) and put a resistor $R_S$ in the source lead. The drain current through $R_S$ lifts the source to $V_S = I_D R_S$, so the gate is *negative relative to the source*:\n\n' +
        '$$V_{GS} = V_G - V_S = -I_D R_S$$\n\n' +
        'The JFET biases itself. And it is self-correcting: if a particular JFET tries to pass more current, $V_{GS}$ becomes more negative, which pulls the current back down. This is called [[self-bias]].' },
      { type: 'figure', svg: selfBiasFigure(false), svgNarrow: selfBiasFigure(true), caption: 'Self-bias. The bias line $I_D = -V_{GS}/R_S$ (here $R_S$ = 470 Ω) crosses each transfer curve at that JFET’s Q-point. For two extreme parts of the same type, a fixed $V_{GS}$ of −1.5 V would give 0.96 mA or 7.9 mA; self-bias gives 2.1 mA or 5.1 mA — a much smaller spread.' },
      { type: 'steps', title: 'Finding the Q-point graphically', items: [
        { title: 'Draw the transfer curve', md: 'Plot a few points from the square law between $V_{GS(off)}$ and 0 (or use the datasheet curve).' },
        { title: 'Draw the bias line', md: 'For self-bias it passes through the origin, with $I_D = -V_{GS}/R_S$. Pick any $V_{GS}$, say −2 V, and mark $I_D = 2/R_S$.' },
        { title: 'Read the intersection', md: 'Where the line crosses the curve is the Q-point: read off $I_D$ and $V_{GS}$.' },
        { title: 'Find the other voltages', md: '$V_S = I_D R_S$, $V_D = V_{DD} - I_D R_D$, $V_{DS} = V_D - V_S$. Check that $V_{DS}$ is above $V_{GS} - V_{GS(off)}$ so the JFET is in its constant-current region.' },
      ] },
      { type: 'example', title: 'Self-bias Q-point by algebra', problem: 'A JFET with $I_{DSS}$ = 10 mA and $V_{GS(off)}$ = −4 V is self-biased with $R_S$ = 470 Ω, $R_D$ = 1.5 kΩ and $V_{DD}$ = 15 V. Find $I_D$, $V_{GS}$ and $V_{DS}$.', steps: [
        'Substitute $V_{GS} = -I_D R_S$ into the square law: $I_D = 10\\text{ mA} \\left(1 - \\frac{470\\, I_D}{4}\\right)^2$.',
        'Working in mA (so $R_S$ = 0.47 kΩ): $x = 10(1 - 0.1175x)^2$, which expands to $0.138x^2 - 3.35x + 10 = 0$.',
        'The quadratic formula gives $x$ = 3.49 or 20.8 mA. The second is impossible: it would make $V_{GS} = -20.8\\text{ mA} \\times 470\\ \\Omega = -9.8$ V, far beyond $V_{GS(off)}$ = −4 V, where the JFET is cut off and carries no current at all (it is also more than $I_{DSS}$). Always keep the root that leaves $V_{GS}$ between $V_{GS(off)}$ and 0, which is the smaller one: **$I_D$ = 3.49 mA**.',
        '$V_{GS} = -3.49\\text{ mA} \\times 470\\ \\Omega$ = **−1.64 V**.',
        '$V_{DS} = 15 - 3.49\\text{ mA} \\times (1.5\\text{ kΩ} + 0.47\\text{ kΩ}) = 15 - 6.9$ = **8.1 V** — well above pinch-off ($-1.64 + 4 = 2.4$ V), so the JFET is in the constant-current region.',
      ], answer: '$I_D$ ≈ 3.5 mA, $V_{GS}$ ≈ −1.64 V, $V_{DS}$ ≈ 8.1 V. Try it in the sim: Self-bias mode, $R_S$ = 470 Ω.' },
      { type: 'text', md:
        '### Voltage-divider bias\n\n' +
        'Add a divider $R_1$–$R_2$ to put a positive voltage $V_G$ on the gate. Now $V_{GS} = V_G - I_D R_S$. The bias line no longer passes through the origin: it crosses the $V_{GS}$ axis at $+V_G$ and has slope $-1/R_S$. With a larger $V_G$ and a larger $R_S$ the line is flatter, so the Q-point moves even less between devices — the same idea as voltage-divider bias for a BJT, where a larger voltage across $R_E$ gives more stability. Because the gate draws no current, $R_1$ and $R_2$ can be hundreds of kilohms or megohms.' },
      { type: 'formula', tex: 'V_{GS} = V_G - I_D R_S \\qquad V_G = V_{DD} \\frac{R_2}{R_1 + R_2} \\qquad V_{DS} = V_{DD} - I_D (R_D + R_S)', caption: 'JFET voltage-divider bias (self-bias is the case $V_G$ = 0)', where: [['V_G', 'gate voltage to ground (V)'], ['R_S, R_D', 'source and drain resistors (Ω)'], ['R_1, R_2', 'gate divider resistors (Ω)'], ['V_{DD}', 'drain supply voltage (V)']] },
      { type: 'check', question: { type: 'mcq', q: 'Why is self-bias better than applying a fixed $V_{GS}$ to a JFET?', choices: [
        'If a JFET passes more current, $V_{GS}$ becomes more negative and pulls the current back down',
        'It makes the gate current larger and therefore more predictable',
        'It forward-biases the gate so the JFET turns on harder',
        'It removes the need for a drain resistor',
      ], answer: 0, explain: 'With $V_{GS} = -I_D R_S$, any increase in $I_D$ automatically makes the gate more negative, reducing $I_D$ again. That negative feedback squeezes the spread of Q-points between different devices.' } },

      { type: 'text', md:
        '## JFET, BJT or MOSFET?\n\n' +
        'All three can amplify and switch. Each has its own strengths.' },
      { type: 'table', head: ['', 'BJT', 'JFET', 'Enhancement MOSFET'], rows: [
        ['Controlled by', 'base current', 'gate voltage (reverse-biased junction)', 'gate voltage (insulated gate)'],
        ['Input resistance', 'low (kΩ)', 'very high (~10⁹ Ω)', 'extremely high (~10¹² Ω and more)'],
        ['With zero input', 'off', '**on** ($I_{DSS}$) — depletion mode', 'off — enhancement mode'],
        ['Transfer law', 'exponential ($I_C$ vs $V_{BE}$)', 'square law', 'square law (above threshold)'],
        ['Gain ($g_m$ at same current)', 'highest', 'moderate', 'moderate'],
        ['Noise', 'low', '**very low** — great for small signals', 'higher at low frequencies'],
        ['ESD sensitivity', 'robust', 'fairly robust', 'gate oxide easily damaged'],
        ['Typical use', 'general amplifiers, switches', 'low-noise preamps, input stages, analog switches, current sources', 'power switching, all digital logic'],
      ], caption: 'Comparing the three transistor families (typical figures).' },

      { type: 'text', md:
        '## Two more jobs: voltage-controlled resistor and switch\n\n' +
        'Close to the origin of the drain curves — small $V_{DS}$, well below pinch-off — the JFET is simply a resistor whose value the gate sets. Its lowest value, $r_{DS(on)}$, is at $V_{GS}$ = 0 (typically 50–500 Ω), and it rises toward infinity as $V_{GS}$ approaches $V_{GS(off)}$. That makes the JFET a [[voltage-controlled resistor]]: used in automatic gain control, in oscillators that stabilize their own amplitude, and in electronic attenuators.\n\n' +
        'Go to the extremes and it is an **analog switch**: $V_{GS}$ = 0 is ON (a few hundred ohms), $V_{GS}$ beyond $V_{GS(off)}$ is OFF (gigaohms). Audio muting circuits and sample-and-hold circuits use JFET switches. And a JFET with its gate tied to its source is a simple two-terminal **constant-current source** of about $I_{DSS}$.' },
      { type: 'formula', tex: 'r_{DS} \\approx \\frac{r_{DS(on)}}{1 - V_{GS}/V_{GS(off)}} \\qquad r_{DS(on)} \\approx \\frac{|V_{GS(off)}|}{2 I_{DSS}}', caption: 'Channel resistance in the ohmic region (small $V_{DS}$)', where: [['r_{DS}', 'drain–source resistance at the given $V_{GS}$ (Ω)'], ['r_{DS(on)}', 'resistance with $V_{GS}$ = 0 (Ω)']] },
      { type: 'reveal', title: 'Dig deeper: transconductance', md: 'Because the JFET is voltage-controlled, its gain is described by the **transconductance** $g_m = \\Delta I_D / \\Delta V_{GS}$ — the slope of the transfer curve at the Q-point, in siemens. Differentiating the square law gives $g_m = g_{m0}(1 - V_{GS}/V_{GS(off)})$ with $g_{m0} = 2I_{DSS}/|V_{GS(off)}|$. For the example above (10 mA, −4 V) $g_{m0}$ = 5 mS, and at the Q-point ($V_{GS}$ = −1.64 V) $g_m$ ≈ 3 mS. How $g_m$ turns into voltage gain is covered in the amplifier lessons.' },
      { type: 'keypoints', items: [
        'A JFET is a channel between source and drain whose width is set by the depletion regions of a reverse-biased gate junction. Gate current is almost zero.',
        'It is a depletion-mode device: fully on at $V_{GS}$ = 0 (current $I_{DSS}$), off at $V_{GS} \\le V_{GS(off)}$.',
        'Raising $V_{DS}$ pinches the channel off at the drain end at $V_{DS} = V_{GS} - V_{GS(off)}$; beyond that the current is nearly constant.',
        'In the constant-current region $I_D = I_{DSS}(1 - V_{GS}/V_{GS(off)})^2$.',
        'Self-bias ($V_{GS} = -I_D R_S$) and voltage-divider bias ($V_{GS} = V_G - I_D R_S$) give stable Q-points despite the large spread in $I_{DSS}$ and $V_{GS(off)}$. The Q-point is where the bias line crosses the transfer curve.',
        'Below pinch-off a JFET is a voltage-controlled resistor; switched between the two extremes ($V_{GS}$ = 0 and beyond $V_{GS(off)}$) it is an analog switch.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'Why does a JFET draw almost no gate current in normal operation?', choices: [
        'The gate–channel junction is reverse-biased',
        'The gate is insulated from the channel by a layer of oxide',
        'The gate is made of metal',
        'The channel has no free electrons',
      ], answer: 0, explain: 'The JFET gate forms a PN junction with the channel and is kept reverse-biased, so only a tiny leakage current flows. An oxide-insulated gate is the MOSFET’s trick, not the JFET’s.' },
      { type: 'numeric', q: 'A JFET has $I_{DSS}$ = 8 mA and $V_{GS(off)}$ = −3 V. What is $I_D$ at $V_{GS}$ = −1 V?', answer: 3.56, unit: 'mA', tolerance: 0.02, calc: '8e-3*(1-(-1)/(-3))^2', explain: '$I_D = 8 \\times (1 - (-1)/(-3))^2 = 8 \\times (2/3)^2 = 8 \\times 0.444 = 3.56$ mA.' },
      { type: 'tf', q: 'When a JFET’s channel pinches off, the drain current falls to zero.', answer: false, explain: 'Pinch-off is where the drain current *stops increasing*, not where it stops. Beyond pinch-off the current stays nearly constant. The current is zero only at cutoff, when $V_{GS} \\le V_{GS(off)}$.' },
      { type: 'mcq', q: 'An n-channel JFET has $V_{GS(off)}$ = −4 V and is biased at $V_{GS}$ = −1 V. At which $V_{DS}$ does it reach pinch-off?', choices: ['3 V', '4 V', '5 V', '1 V'], answer: 0, calc: '-1-(-4)', explain: '$V_{DS(p)} = V_{GS} - V_{GS(off)} = -1 - (-4) = 3$ V.' },
      { type: 'numeric', q: 'A self-biased JFET has $R_S$ = 820 Ω and a measured drain current of 2.5 mA. What is $V_{GS}$?', answer: -2.05, unit: 'V', tolerance: 0.02, calc: [{ expr: '2.5e-3*820', label: '$V_S = I_D R_S$' }, { expr: '-Ans', label: '$V_{GS} = 0 - V_S$' }], explain: 'The gate is at 0 V and the source at $I_D R_S = 2.5\\text{ mA} \\times 820\\ \\Omega = 2.05$ V, so $V_{GS} = 0 - 2.05 = -2.05$ V.' },
      { type: 'multi', q: 'Which statements about an n-channel JFET are true? (Select all.)', choices: [
        'It conducts with $V_{GS}$ = 0',
        'Its input resistance is very high',
        'Its transfer characteristic is a square law',
        'It is turned on by making the gate positive',
        'Its $I_{DSS}$ is the same for every device of a given type',
      ], answer: [0, 1, 2], explain: 'A JFET is a depletion-mode device (on at $V_{GS}$ = 0, turned *off* by a negative gate), with a reverse-biased, very-high-resistance gate and a square-law transfer curve. $I_{DSS}$ varies widely between parts — which is why bias circuits matter. Making the gate positive forward-biases the junction, which you must avoid.' },
      { type: 'match', q: 'Match each part of the JFET drain characteristic to what happens there.', pairs: [
        ['Ohmic region', 'Channel behaves like a gate-controlled resistor'],
        ['Constant-current region', 'Channel pinched off; $I_D$ set by $V_{GS}$'],
        ['Cutoff', 'Depletion regions close the whole channel'],
        ['Breakdown', 'Gate junction avalanches at the drain end'],
      ], explain: 'Small $V_{DS}$: ohmic. Past pinch-off: constant current (used for amplifiers). $V_{GS} \\le V_{GS(off)}$: cutoff. Too much $V_{DS}$: breakdown.' },
      { type: 'order', q: 'With $V_{GS}$ held at −1 V, put what happens in order as $V_{DS}$ is raised from 0 to a high value.', items: [
        'The channel behaves like a resistor; $I_D$ rises in proportion to $V_{DS}$',
        'The channel narrows at the drain end and $I_D$ rises more slowly',
        'The channel pinches off and $I_D$ levels off',
        'The gate junction breaks down and $I_D$ shoots up',
      ], explain: 'Ohmic region, then the bend as the drain end narrows, pinch-off and the constant-current region, and finally breakdown at the maximum rating.' },
      { type: 'gen', exercise: 'jfet-square-law' },
      { type: 'gen', exercise: 'jfet-self-bias' },
    ],
  });
})();
