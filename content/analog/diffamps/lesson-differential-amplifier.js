/* Lesson: The differential amplifier (Stage 3, transistor amplifiers → long-tailed pair). */
(function () {
  'use strict';
  const EL = window.EL;
  const K = EL.diffKit;
  const S = K.svg;
  const gl = K.gl;

  /* -------------------------------------------------------------- figures */
  function pairSvg() {
    let b = '';
    const yR = 34, yN = 252, yQ = 138, cx = 220;
    const q1 = S.bjt(cx - 66, yQ, 18);
    const q2 = S.bjt(cx + 66, yQ, 18, { mirror: true });
    const x1 = q1.c[0], x2 = q2.c[0];
    const yC = 84, yE = 190;
    // rails
    b += S.wire([[x1 - 26, yR], [x2 + 26, yR]]) + S.t(x1 - 32, yR + 4, '+V_{CC}', { anchor: 'end', color: 'var(--c-pos)' });
    b += S.wire([[cx - 34, yN], [cx + 34, yN]]) + S.t(cx + 40, yN + 4, '−V_{EE}', { anchor: 'start', color: 'var(--c-neg)' });
    // collectors
    b += S.res(x1, yR, x1, yC) + S.res(x2, yR, x2, yC) + S.dot(x1, yR) + S.dot(x2, yR);
    b += S.t(x1 - 14, 64, 'R_C', { anchor: 'end' }) + S.t(x2 + 14, 64, 'R_C', { anchor: 'start' });
    b += S.wire([[x1, yC], q1.c]) + S.wire([[x2, yC], q2.c]) + S.dot(x1, yC) + S.dot(x2, yC);
    b += q1.s + q2.s;
    // outputs
    b += S.wire([[x1, yC], [x1 - 50, yC]]) + S.dot(x1 - 50, yC, 3.5, S.accent);
    b += S.wire([[x2, yC], [x2 + 50, yC]]) + S.dot(x2 + 50, yC, 3.5, S.accent);
    b += S.t(x1 - 54, yC + 4, 'V_{out1}', { anchor: 'end', color: S.accent });
    b += S.t(x2 + 54, yC + 4, 'V_{out2}', { anchor: 'start', color: S.accent });
    // emitters and tail
    b += S.wire([q1.e, [x1, yE], [x2, yE], q2.e]) + S.dot(cx, yE, 4);
    b += S.res(cx, yE, cx, yN) + S.dot(cx, yN);
    b += S.t(cx + 14, 226, 'R_E', { anchor: 'start' }) + S.t(cx - 14, 226, 'tail', { anchor: 'end', size: 11, color: S.muted, weight: 500 });
    // currents
    b += S.arrow(x1 + 10, yE - 30, x1 + 10, yE - 12, S.analog) + S.t(x1 + 16, yE - 22, 'I_{E1}', { anchor: 'start', size: 12, color: S.analog });
    b += S.arrow(x2 - 10, yE - 30, x2 - 10, yE - 12, S.analog) + S.t(x2 - 16, yE - 22, 'I_{E2}', { anchor: 'end', size: 12, color: S.analog });
    b += S.arrow(cx - 10, yE + 8, cx - 10, yE + 26, 'var(--c-good)') + S.t(cx - 16, yE + 22, 'I_T', { anchor: 'end', size: 12, color: 'var(--c-good)' });
    // inputs
    b += S.wire([q1.b, [40, yQ]]) + S.dot(40, yQ, 3.5, S.analog) + S.t(36, yQ + 4, 'V_1', { anchor: 'end', color: S.analog });
    b += S.wire([q2.b, [400, yQ]]) + S.dot(400, yQ, 3.5, S.analog) + S.t(404, yQ + 4, 'V_2', { anchor: 'start', color: S.analog });
    b += S.t(x1 - 34, yQ - 26, 'Q_1', { size: 12, color: S.muted }) + S.t(x2 + 34, yQ - 26, 'Q_2', { size: 12, color: S.muted });
    return S.svg(440, 270, b, 'Long-tailed pair: two matched NPN transistors Q1 and Q2 with equal collector resistors RC to plus VCC. Their emitters are joined and connected through the tail resistor RE to minus VEE. Inputs V1 and V2 drive the bases; outputs are taken from the collectors. The tail current IT divides into IE1 and IE2.');
  }

  /** The three tails; narrow = two panels on top and one below (for phones). */
  function tailsSvg(narrow) {
    const at = narrow ? [[0, 0], [158, 0], [79, 206]] : [[0, 0], [158, 0], [316, 0]];
    const grp = (k, body) => '<g transform="translate(' + at[k][0] + ',' + at[k][1] + ')">' + body + '</g>';
    const panel = (title) => S.rect(4, 6, 150, 196, 'none', 'var(--c-line)') + S.t(79, 24, title, { size: 12, color: S.muted, weight: 600 });
    // (a) resistor
    let a = panel('(a) resistor');
    a += S.wire([[79, 46], [79, 60]]) + S.dot(79, 46, 3.5) + S.t(89, 50, 'to emitters', { anchor: 'start', size: 10.5, color: S.muted, weight: 500 });
    a += S.res(79, 60, 79, 160) + S.t(92, 114, 'R_E', { anchor: 'start' });
    a += S.wire([[79, 160], [79, 176]]) + S.t(79, 192, '−V_{EE}', { size: 12, color: 'var(--c-neg)' });
    // (b) transistor current source
    let bb = panel('(b) current source');
    const q3 = S.bjt(70, 96, 15);
    bb += S.wire([[q3.c[0], 46], q3.c]) + S.dot(q3.c[0], 46, 3.5);
    bb += q3.s;
    bb += S.wire([q3.e, [q3.c[0], 126]]) + S.res(q3.c[0], 126, q3.c[0], 172) + S.wire([[q3.c[0], 172], [q3.c[0], 178]]);
    bb += S.t(q3.c[0] + 12, 152, 'R_3', { anchor: 'start', size: 12 });
    bb += S.wire([q3.b, [26, 96]]) + S.t(28, 84, 'fixed', { size: 10.5, color: S.muted, weight: 500 }) + S.t(30, 114, 'V_{bias}', { size: 11, color: S.muted, weight: 500 });
    bb += S.t(q3.c[0], 192, '−V_{EE}', { size: 12, color: 'var(--c-neg)' });
    bb += S.t(q3.c[0] + 12, 62, 'I_T', { anchor: 'start', size: 11, color: 'var(--c-good)' });
    // (c) current mirror
    let cc = panel('(c) current mirror');
    const q4 = S.bjt(42, 132, 14, { mirror: true });
    const q5 = S.bjt(112, 132, 14);
    cc += q4.s + q5.s;
    cc += S.wire([q4.b, q5.b]);
    cc += S.wire([[q4.c[0], 112], [q4.c[0], 104], [60, 104], [60, 132]]) + S.dot(60, 132, 3);
    cc += S.res(q4.c[0], 46, q4.c[0], 104) + S.dot(q4.c[0], 46, 3.5) + S.t(q4.c[0] - 10, 78, 'R_{ref}', { anchor: 'end', size: 11 });
    cc += S.t(q4.c[0] + 4, 40, '+V', { anchor: 'start', size: 11, color: 'var(--c-pos)' });
    cc += S.wire([[q5.c[0], 46], q5.c]) + S.dot(q5.c[0], 46, 3.5);
    cc += S.wire([q4.e, [q4.c[0], 176], [q5.c[0], 176], q5.e]);
    cc += S.t(82, 192, '−V_{EE}', { size: 12, color: 'var(--c-neg)' });
    cc += S.t(q5.c[0] + 10, 70, 'I_T ≈', { anchor: 'start', size: 11, color: 'var(--c-good)' }) + S.t(q5.c[0] + 10, 84, 'I_{ref}', { anchor: 'start', size: 11, color: 'var(--c-good)' });
    const w = narrow ? 316 : 474, h = narrow ? 412 : 206;
    return S.svg(w, h, grp(0, a) + grp(1, bb) + grp(2, cc), 'Three kinds of tail: (a) a plain resistor RE to the negative supply; (b) a transistor current source whose base is held at a fixed bias voltage, with an emitter resistor R3; (c) a current mirror, in which a reference current set by Rref through a diode-connected transistor is copied by a second, matched transistor.');
  }

  function blocksSvg(narrow) {
    let b = '';
    const box = (x, y, w, h, t1, t2, col) =>
      S.rect(x, y, w, h, 'var(--c-panel)', col || 'var(--c-line)') + S.t(x + w / 2, y + h / 2 - 4, t1, { size: 12.5 }) + S.t(x + w / 2, y + h / 2 + 13, t2, { size: 11, color: S.muted, weight: 500 });
    const cap = (x1, x2, y) => S.wire([[x1, y + 18], [x1, y], [(x1 + x2) / 2 - 9, y]]) + S.cap((x1 + x2) / 2 - 9, y, (x1 + x2) / 2 + 9, y) + S.wire([[(x1 + x2) / 2 + 9, y], [x2, y], [x2, y + 18]]) + S.t((x1 + x2) / 2 + 15, y - 5, 'C_c', { anchor: 'start', size: 11 });
    if (!narrow) {
      b += box(60, 40, 128, 70, 'input stage', 'long-tailed pair', 'var(--c-analog)');
      b += box(222, 40, 118, 70, 'gain stage', 'gain ≈ hundreds');
      b += box(374, 40, 104, 70, 'output stage', 'push-pull');
      b += S.arrow(188, 75, 220, 75, S.ink) + S.arrow(340, 75, 372, 75, S.ink) + S.wire([[478, 75], [500, 75]]) + S.dot(500, 75, 3.5, S.accent);
      b += S.t(500, 62, 'out', { size: 12, color: S.accent });
      b += S.wire([[22, 58], [60, 58]]) + S.wire([[22, 92], [60, 92]]);
      b += S.t(16, 62, '−', { anchor: 'end', size: 16, color: 'var(--c-neg)' }) + S.t(16, 97, '+', { anchor: 'end', size: 15, color: 'var(--c-pos)' });
      b += cap(246, 316, 22);
      b += S.t(124, 132, 'amplifies V₊ − V₋', { size: 11, color: S.analog, weight: 500 });
      b += S.t(281, 132, 'sets the bandwidth', { size: 11, color: S.muted, weight: 500 });
      b += S.t(426, 132, 'drives the load', { size: 11, color: S.muted, weight: 500 });
      return S.svg(520, 146, b, 'Block diagram of an op-amp: a differential input stage (long-tailed pair) amplifies V plus minus V minus, a voltage-gain stage with a compensation capacitor Cc adds most of the gain and sets the bandwidth, and a push-pull output stage drives the load.');
    }
    b += box(70, 14, 150, 62, 'input stage', 'long-tailed pair', 'var(--c-analog)');
    b += box(70, 118, 150, 62, 'gain stage', 'sets the bandwidth');
    b += box(70, 222, 150, 62, 'output stage', 'push-pull, drives the load');
    b += S.arrow(145, 76, 145, 116, S.ink) + S.arrow(145, 180, 145, 220, S.ink);
    b += S.wire([[220, 253], [262, 253]]) + S.dot(262, 253, 3.5, S.accent) + S.t(266, 257, 'out', { anchor: 'start', size: 12, color: S.accent });
    b += S.wire([[30, 34], [70, 34]]) + S.wire([[30, 58], [70, 58]]);
    b += S.t(24, 39, '−', { anchor: 'end', size: 16, color: 'var(--c-neg)' }) + S.t(24, 63, '+', { anchor: 'end', size: 15, color: 'var(--c-pos)' });
    b += S.wire([[220, 130], [246, 130], [246, 140]]) + S.cap(246, 140, 246, 158) + S.wire([[246, 158], [246, 168], [220, 168]]) + S.t(262, 153, 'C_c', { anchor: 'start', size: 11 });
    b += S.t(153, 100, 'amplifies V₊ − V₋', { anchor: 'start', size: 11, color: S.analog, weight: 500 });
    return S.svg(300, 296, b, 'Block diagram of an op-amp, stacked: a differential input stage amplifies V plus minus V minus, a gain stage with compensation capacitor Cc sets the bandwidth, and a push-pull output stage drives the load.');
  }

  /* -------------------------------------------------------------- lesson */
  EL.lesson({
    id: 'differential-amplifier',
    subcategory: 'amplifiers',
    title: 'The differential amplifier',
    summary: 'Two matched transistors sharing one tail current: how a long-tailed pair amplifies the difference between its inputs, rejects what they have in common, and becomes the input stage of every op-amp.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Explain how a long-tailed pair shares its tail current and how a differential input steers it from one side to the other',
      "Calculate the differential gain for a single-ended and a differential output from $r'_e$",
      'Calculate the common-mode gain and the CMRR (as a ratio and in decibels), and explain why a current-source tail improves it',
      'Describe the large-signal limit (about $\\pm 4V_T$) and the pair’s role as the input stage of an op-amp',
    ],
    references: [
      { book: 'grob', where: 'Chapter 33, section 33-1 Differential Amplifiers' },
      { book: 'floyd', where: 'Chapter 18, section 18-2 The Differential Amplifier (and 18-1 for the op-amp’s internal blocks)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.2 Bipolar Transistors: the differential amplifier)' },
    ],
    tags: ['differential amplifier', 'long-tailed pair', 'tail current', 'common-mode', 'CMRR', 'current mirror', 'op-amp input stage'],
    blocks: [
      {
        type: 'text',
        md:
          'A microphone cable, a thermocouple lead or an ECG electrode carries a tiny signal — and, on top of it, a large unwanted voltage picked up from the AC power wiring around it. The unwanted part is almost the same on both wires; the signal is the **difference** between them. What you need is an amplifier that responds to the difference and ignores whatever the two wires have in common.\n\n' +
          'That amplifier is the [[differential amplifier]], usually built as a **long-tailed pair**. Here is the picture to keep in mind: two transistors share a fixed allowance of current, supplied by the “tail”. The inputs cannot change the allowance — they can only argue about how it is **split**. Push one input up a few millivolts and that transistor grabs a bigger share; the other gets less by exactly the same amount.\n\n' +
          'It builds directly on the ' + K.lessonLink('common-emitter-amp', 'common-emitter amplifier') + ': each half is a transistor with a collector resistor, and the gain comes from the same $r\'_e$.',
      },
      { type: 'figure', svg: pairSvg(), caption: 'The long-tailed pair. Two matched transistors with equal collector resistors; their emitters are joined and fed from one tail resistor $R_E$ to a negative supply. Each base is an input, each collector an output.' },
      {
        type: 'text',
        md:
          '## The DC picture: an even split\n\n' +
          'Ground both bases. Each base–emitter junction needs about 0.7 V, so the joined emitters sit at about −0.7 V. The tail resistor then has $V_{EE} - 0.7$ V across it, which fixes the [[tail current]]:',
      },
      {
        type: 'formula',
        tex: 'I_T = \\frac{V_{EE} - 0.7\\text{ V}}{R_E} \\quad I_{E1} = I_{E2} = \\frac{I_T}{2} \\quad V_C = V_{CC} - I_C R_C',
        caption: 'DC conditions with both inputs at 0 V (matched transistors, $I_C \\approx I_E$)',
        where: [['I_T', 'tail current (A)'], ['V_{EE}', 'size of the negative supply (V)'], ['R_E', 'tail resistor (Ω)'], ['I_{E1}, I_{E2}', 'emitter currents of the two transistors (A)'], ['V_C', 'collector voltage of either transistor (V)']],
      },
      {
        type: 'example',
        title: 'Biasing a long-tailed pair',
        problem: 'A pair runs from ±12 V with $R_C$ = 3.3 kΩ and $R_E$ = 5.6 kΩ, both bases grounded. Find the tail current, each emitter current, the collector voltages and $r\'_e$.',
        steps: [
          'Emitters at −0.7 V, so $R_E$ has 12 − 0.7 = 11.3 V across it: $I_T$ = 11.3 V / 5.6 kΩ = **2.02 mA**.',
          'The matched transistors split it evenly: $I_{E1} = I_{E2}$ = **1.01 mA**.',
          'Each collector resistor drops 1.01 mA × 3.3 kΩ = 3.33 V, so $V_{C1} = V_{C2}$ = 12 − 3.33 ≈ **8.67 V**. The output between the collectors is zero.',
          "$r'_e$ = 25 mV / 1.01 mA ≈ **24.8 Ω** for each transistor — the same rule as in a common-emitter stage.",
        ],
        answer: '$I_T$ ≈ 2.02 mA, 1.01 mA each, $V_C$ ≈ 8.67 V, $r\'_e$ ≈ 24.8 Ω.',
      },
      {
        type: 'sim',
        id: 'diff-pair-inside',
        caption: 'The tail current (green) splits into the two collector currents (orange and blue); each charge’s speed is proportional to its branch current. Watch the sweep: a few tens of millivolts move most of the current to one side. Then stop the sweep and move $V_{cm}$ — the split does not change.',
      },
      {
        type: 'text',
        md:
          '## Steering: the differential input\n\n' +
          'Now raise $V_1$ by a small amount $v_d/2$ and lower $V_2$ by the same amount, so that the [[differential input voltage]] is $v_d = V_1 - V_2$. Because one emitter current rises exactly as much as the other falls, the joined emitters **do not move** — for a differential signal they behave as an AC ground. Each base–emitter junction therefore sees half the input, $v_d/2$, across its $r\'_e$:',
      },
      {
        type: 'steps',
        title: 'Where the differential gain comes from',
        items: [
          { title: 'Half the input per side', md: "With the emitter node still, each junction gets $v_d/2$, so each emitter current changes by $i_e = (v_d/2)/r'_e$ — one up, one down." },
          { title: 'Collector swing', md: 'Each collector current follows its emitter current, so each collector voltage changes by $i_e R_C$: one goes down, the other up.' },
          { title: 'Single-ended output', md: "Taking the output from one collector: $v_{out} = i_e R_C = v_d R_C / (2r'_e)$." },
          { title: 'Differential output', md: "Taking it *between* the two collectors adds both swings: $v_{out} = 2 i_e R_C = v_d R_C / r'_e$ — twice as much." },
        ],
      },
      {
        type: 'formula',
        tex: "A_{d(se)} = \\frac{R_C}{2r'_e} \\quad A_{d(diff)} = \\frac{R_C}{r'_e} \\quad r'_e = \\frac{25\\text{ mV}}{I_T/2}",
        caption: '[[Differential gain]] of a long-tailed pair: single-ended output (se) and output between the collectors (diff)',
        where: [['A_{d(se)}, A_{d(diff)}', 'differential voltage gain: output divided by $v_d$'], ['R_C', 'collector resistor of each side (Ω)'], ["r'_e", 'AC emitter resistance of each transistor (Ω)'], ['I_T/2', 'each transistor’s DC emitter current (A)']],
      },
      {
        type: 'compare',
        items: [
          { title: 'Single-ended output', md: "Output from one collector to ground. Gain $R_C/(2r'_e)$. Simple — one wire — but the output also carries the DC collector voltage and any common-mode leakage. One collector is inverting, the other non-inverting: $V_{out2}$ rises when $V_1$ rises." },
          { title: 'Differential output', md: "Output between the two collectors. Gain $R_C/r'_e$, twice as much, and the DC levels cancel. Anything that moves both collectors together — supply ripple, temperature, common-mode input — cancels too, as long as the two sides are matched." },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A long-tailed pair has a tail current of 1.5 mA and $R_C$ = 6.8 kΩ. What is its differential gain with a **single-ended** output? (Use 25 mV for $V_T$.)',
          answer: 102,
          calc: [{ expr: '1.5e-3/2', label: '$I_E$ in each transistor' }, { expr: '25e-3/Ans', label: "$r'_e$" }, { expr: '6.8e3/(2*Ans)', label: '$A_d$' }],
          tolerance: 0.02,
          explain: "Each transistor carries 0.75 mA, so $r'_e$ = 25 mV / 0.75 mA = 33.3 Ω. $A_d = R_C/(2r'_e)$ = 6800 / 66.7 = **102**. A differential output would give 204.",
        },
      },
      {
        type: 'text',
        md:
          '## Common-mode signals\n\n' +
          'Now move both inputs **together** by the same amount: a [[common-mode voltage]] $v_{cm}$. Neither transistor has any reason to take more than its half, so the split stays 50/50. But the emitter node follows the bases up, so the voltage across $R_E$ grows and the tail current rises a little. Both collector currents rise by half of that, and both collectors fall together.\n\n' +
          'For a common-mode signal the two halves carry the same current change, which all flows through $R_E$: from each half’s point of view the tail looks like $2R_E$. Each half becomes a heavily swamped common-emitter stage with gain $R_C/(2R_E)$ — small, because $R_E$ is much larger than $r\'_e$. That small leakage is the [[common-mode gain]].',
      },
      {
        type: 'formula',
        tex: 'A_{cm} = \\frac{R_C}{2R_E} \\quad CMRR = \\frac{A_d}{A_{cm}} \\quad CMRR_{dB} = 20\\log_{10}\\frac{A_d}{A_{cm}}',
        caption: 'Common-mode gain (single-ended output) and the [[common-mode rejection ratio]]',
        where: [['A_{cm}', 'common-mode gain: output divided by the common-mode input'], ['R_E', 'tail resistance (Ω) — or the output resistance of a current-source tail'], ['CMRR', 'how many times more the pair amplifies a difference than a common-mode signal']],
      },
      {
        type: 'text',
        md: "For the single-ended pair the ratio simplifies nicely: $CMRR = (R_C/2r'_e)/(R_C/2R_E) = R_E/r'_e$. The collector resistor drops out — only the **tail resistance** compared with $r'_e$ matters. To reject hum, make the tail look like a very large resistance.",
      },
      {
        type: 'example',
        title: 'How much hum gets through?',
        problem: 'A pair on ±15 V has $R_C$ = 10 kΩ and $R_E$ = 15 kΩ. Its inputs carry a 2 mV differential signal plus 1 V of 60 Hz power-line hum common to both. Find $A_d$ (single-ended), $A_{cm}$, the CMRR in dB, and the signal and hum at the output. Then repeat with a current-source tail of 2 MΩ output resistance.',
        steps: [
          "$I_T$ = (15 − 0.7)/15 k = 0.953 mA, so each side has 0.477 mA and $r'_e$ = 25 mV/0.477 mA = 52.4 Ω.",
          "$A_d = R_C/(2r'_e)$ = 10 k / 104.8 = **95.4**; $A_{cm} = R_C/(2R_E)$ = 10 k/30 k = **0.333**.",
          '$CMRR$ = 95.4/0.333 = 286, or $20\\log_{10}286$ = **49.1 dB**.',
          'At the output: signal 95.4 × 2 mV = **191 mV**, hum 0.333 × 1 V = **333 mV**. The hum is still bigger than the signal!',
          'With a 2 MΩ current-source tail: $A_{cm}$ = 10 k/4 M = 0.0025, hum out = **2.5 mV**, and $CMRR$ = 95.4/0.0025 ≈ 38,000 = **91.6 dB**. The signal is unchanged.',
        ],
        answer: '$A_d$ ≈ 95, $A_{cm}$ ≈ 0.33, 49 dB; 191 mV of signal with 333 mV of hum. With the current source: 2.5 mV of hum, ≈ 92 dB.',
      },
      {
        type: 'text',
        md:
          '## Why a current-source tail?\n\n' +
          'To make $R_E$ huge with a plain resistor you would need a huge negative supply to keep the same tail current. A transistor does the job far better. Its collector current hardly changes when its collector voltage changes, so seen from the emitters it looks like a resistance of hundreds of kilohms to megohms — while needing only a few volts. That is an [[ideal current source|current source]] tail.\n\n' +
          'Integrated circuits usually make the tail from a [[current mirror]]: one diode-connected transistor sets up a reference current, and a matched transistor with the same base–emitter voltage copies it. Matched transistors are easy on one chip, resistors of exact value are not — so op-amps use mirrors everywhere, for tails and as collector loads.',
      },
      { type: 'figure', svg: tailsSvg(false), svgNarrow: tailsSvg(true), caption: 'Three tails. (a) A resistor: simple, but its CMRR is only $R_E/r\'_e$. (b) A transistor current source: its base is held at a fixed voltage, so its collector current stays constant. (c) A current mirror: the right-hand transistor copies the reference current set by $R_{ref}$.' },
      {
        type: 'sim',
        id: 'cmrr-explorer',
        caption: 'CH1 is input 1: mostly hum. CH2 is the output. With the resistor tail the 400 Hz signal comes out amplified but the 60 Hz hum is visible underneath; switch to the current-source tail, or to a differential output, and the hum vanishes while the signal stays.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Differential output and matching',
        md: 'With the output taken between the collectors, a common-mode input moves both collectors by the same amount, so in a perfectly matched pair it cancels completely. Real resistors and transistors differ by a fraction of a percent, so a little leaks through — the CMRR is then set mostly by **matching**. That is why the best differential circuits are integrated: transistors made side by side on one chip match closely and stay at the same temperature.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A pair has $A_d$ = 120 and $A_{cm}$ = 0.012. What is its CMRR in decibels?',
          choices: ['40 dB', '60 dB', '80 dB', '10,000 dB'],
          answer: 2,
          calc: '20*log(120/0.012)',
          explain: 'The ratio is 120/0.012 = 10,000. In decibels, $20\\log_{10}10,000$ = 20 × 4 = **80 dB**.',
        },
      },
      {
        type: 'text',
        md:
          '## The large-signal limit\n\n' +
          'The gain formulas assume small signals. Because each transistor’s current grows exponentially with its base–emitter voltage, the exact split is an S-shaped curve:',
      },
      {
        type: 'formula',
        tex: 'I_{C1} = \\frac{I_T}{1 + e^{-v_d/V_T}} \\quad I_{C2} = \\frac{I_T}{1 + e^{+v_d/V_T}}',
        caption: 'Exact share of the tail current (matched transistors, $I_C \\approx I_E$). The difference $I_{C1} - I_{C2} = I_T\\tanh(v_d/2V_T)$.',
        where: [['v_d', 'differential input $V_1 - V_2$ (V)'], ['V_T', 'thermal voltage, about 25 mV at room temperature']],
      },
      {
        type: 'table',
        caption: 'How the tail current divides as the differential input grows.',
        head: ['$v_d$', '0', '10 mV', '25 mV ($V_T$)', '50 mV', '100 mV ($4V_T$)'],
        rows: [['Share in $Q_1$', '50 %', '60 %', '73 %', '88 %', '98 %'], ['Share in $Q_2$', '50 %', '40 %', '27 %', '12 %', '2 %']],
      },
      {
        type: 'text',
        md:
          'Within about ±10 mV the curve is practically straight and the pair is a clean linear amplifier. Past $\\pm V_T$ it bends, and by about $\\pm 4V_T$ (±100 mV) one transistor carries nearly all the current: the pair has become a **current switch**. No input, however large, can make a collector current exceed $I_T$ — the tail is a built-in limit. Fast logic families (ECL) and the comparator behavior of an open-loop op-amp both come from this switching.',
      },
      {
        type: 'text',
        md:
          '## The input stage of every op-amp\n\n' +
          'Open up an ' + K.lessonLink('op-amp-basics', 'op-amp') + ' and the first thing the two input pins meet is a differential pair. Its bases **are** the + and − inputs. The pair amplifies $V_+ - V_-$ and rejects what they have in common, a second stage adds most of the gain, and a push-pull output stage drives the load. The ' + K.lessonLink('op-amp-basics', 'op-amp-inside animation') + ' showed the result from the outside; here is the inside.',
      },
      { type: 'figure', svg: blocksSvg(false), svgNarrow: blocksSvg(true), caption: 'Inside an op-amp. The long-tailed pair (with a current-source tail and current-mirror loads in a real chip) amplifies the difference between the inputs; a gain stage with its compensation capacitor $C_c$ adds most of the gain; a push-pull stage drives the output.' },
      {
        type: 'text',
        md:
          'Several op-amp “imperfections” that you will meet in ' + K.lessonLink('nonideal-op-amps', 'non-ideal op-amp behavior') + ' are simply properties of this pair:\n\n' +
          '* The [[input bias current]] is the base current of the input transistors — tiny because the tail current is only a few microamps.\n' +
          '* The [[input offset voltage]] is the small mismatch between the two base–emitter voltages: the pair needs a fraction of a millivolt of $v_d$ to balance.\n' +
          '* The op-amp’s CMRR is the pair’s CMRR — usually 80 dB to well over 100 dB thanks to a current-source tail and matched transistors.\n' +
          '* The open-loop op-amp saturating at microvolts is the pair switching over at $\\pm 4V_T$, multiplied by the following stages.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistakes',
        md:
          "- **Using $I_T$ instead of $I_T/2$ for $r'_e$.** Each transistor carries half the tail current, so $r'_e = 25\\text{ mV}/(I_T/2)$: twice what the whole tail current would give.\n" +
          '- **Forgetting the 2 in $2R_E$.** The tail resistor carries both emitter currents, so for a common-mode signal it acts like $2R_E$ in each emitter: $A_{cm} = R_C/(2R_E)$.\n' +
          '- **Using $10\\log_{10}$ for CMRR.** CMRR is a ratio of voltage gains, so it takes $20\\log_{10}$: a ratio of 1000 is 60 dB, not 30 dB.\n' +
          '- **Mixing the two outputs.** Taking the output between the collectors doubles $A_d$. Say which output a gain or a CMRR figure belongs to.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Grob, section 33-1, analyzes the long-tailed pair with single-ended and differential inputs and outputs and defines CMRR in decibels. Floyd, section 18-2, describes the modes of operation (single-ended, differential and common-mode inputs) and the CMRR. Both use $r\'_e = 25\\text{ mV}/I_E$, as here.',
      },
      {
        type: 'keypoints',
        items: [
          'A long-tailed pair is two matched transistors sharing a **tail current** $I_T$; with equal inputs each carries $I_T/2$.',
          "A differential input $v_d$ steers the current from one side to the other. Gain $R_C/(2r'_e)$ single-ended, $R_C/r'_e$ between the collectors, with $r'_e = 25\\text{ mV}/(I_T/2)$.",
          'A common-mode input barely changes the split; with a resistor tail the gain is $A_{cm} = R_C/(2R_E)$, so $CMRR = R_E/r\'_e$ (single-ended).',
          'CMRR in decibels is $20\\log_{10}(A_d/A_{cm})$. A current-source or current-mirror tail looks like megohms and pushes it to 80–100 dB or more; a differential output with matched parts rejects common mode almost completely.',
          'The pair is linear only for small inputs: practically straight within about ±10 mV, bending past $\\pm V_T$ ≈ ±25 mV; by $\\pm 4V_T$ ≈ ±100 mV one side has about 98 % of the current.',
          'Every op-amp’s input stage is a differential pair: its bias current, offset voltage and CMRR come from here.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Both bases of a matched long-tailed pair are at 0 V and the tail current is 3 mA. How much emitter current does each transistor carry?',
        choices: ['3 mA each', '1.5 mA each', '0 mA — both are off', 'It depends on $R_C$'],
        answer: 1,
        explain: 'With equal base voltages the matched transistors share the tail current equally: **1.5 mA** each. $R_C$ only sets the collector voltages.',
      },
      {
        type: 'numeric',
        q: 'A pair has a tail current of 2 mA and $R_C$ = 4.7 kΩ. What is its single-ended differential gain? ($V_T$ = 25 mV)',
        answer: 94,
        calc: [{ expr: '2e-3/2', label: '$I_E$ in each transistor' }, { expr: '25e-3/Ans', label: "$r'_e$" }, { expr: '4.7e3/(2*Ans)', label: '$A_d$' }],
        tolerance: 0.02,
        explain: "Each side carries 1 mA, so $r'_e$ = 25 Ω. $A_d = R_C/(2r'_e)$ = 4700/50 = **94**.",
      },
      {
        type: 'numeric',
        q: 'A differential amplifier has $A_d$ = 80 and $A_{cm}$ = 0.02. What is its CMRR in decibels?',
        answer: 72.04,
        calc: [{ expr: '80/0.02', label: '$A_d/A_{cm}$' }, { expr: '20*log(Ans)', label: 'CMRR in dB' }],
        unit: 'dB',
        tolerance: 0.01,
        explain: '$A_d/A_{cm}$ = 4000, and $20\\log_{10}4000$ = **72.0 dB**.',
      },
      {
        type: 'tf',
        q: 'Taking the output between the two collectors, instead of from one collector to ground, doubles the differential gain.',
        answer: true,
        explain: "One collector falls by $i_eR_C$ while the other rises by the same amount, so the difference between them is $2i_eR_C$: gain $R_C/r'_e$ instead of $R_C/(2r'_e)$.",
      },
      {
        type: 'multi',
        q: 'Which of these **raise** the CMRR of a long-tailed pair? (Select all that apply.)',
        choices: [
          'Replacing the tail resistor with a transistor current source',
          'Taking a differential output between well-matched collectors',
          'Making $R_E$ larger, with a larger negative supply to keep the same tail current',
          'Halving both collector resistors',
          'Making the differential input signal larger',
        ],
        answer: [0, 1, 2],
        explain: 'Single-ended, $CMRR = R_E/r\'_e$, so a larger (or current-source) tail raises it. A differential output cancels the common-mode swing if the halves match. Halving $R_C$ lowers both gains equally (no change in the ratio), and the signal size does not affect the ratio at all.',
      },
      {
        type: 'order',
        q: '$V_1$ rises by a few millivolts while $V_2$ stays put. Put the events in order.',
        items: [
          'The base–emitter voltage of $Q_1$ increases slightly',
          '$Q_1$ takes a bigger share of the tail current, so $Q_2$ gets less',
          '$V_{C1}$ falls and $V_{C2}$ rises',
          'The differential output $V_{C2} - V_{C1}$ becomes positive',
        ],
        explain: 'The tail fixes the total, so any current $Q_1$ gains is current $Q_2$ loses; the collector resistors turn the opposite current changes into opposite voltage swings.',
      },
      {
        type: 'mcq',
        q: 'Roughly how large a differential input makes one transistor of the pair carry about 98 % of the tail current (at room temperature)?',
        choices: ['About 1 mV', 'About 25 mV ($V_T$)', 'About 100 mV ($4V_T$)', 'About 0.7 V'],
        answer: 2,
        explain: '$I_{C1}/I_T = 1/(1 + e^{-v_d/V_T})$; at $v_d = 4V_T$ ≈ 100 mV this is $1/(1 + e^{-4})$ ≈ 0.98. Beyond that the pair is fully switched.',
      },
      {
        type: 'match',
        q: 'Match each term with its meaning.',
        pairs: [
          ['Tail current', 'the fixed total current the two transistors share'],
          ['Differential gain', 'output divided by V1 − V2'],
          ['Common-mode gain', 'output divided by a voltage applied to both inputs'],
          ['CMRR', 'differential gain divided by common-mode gain'],
        ],
        explain: 'A good differential amplifier has a large differential gain, a tiny common-mode gain, and so a large CMRR.',
      },
      {
        type: 'mcq',
        q: 'Why is the input stage of almost every op-amp a differential pair?',
        choices: [
          'It amplifies only the difference between the + and − inputs and rejects what they have in common',
          'It has the lowest possible output resistance',
          'It needs no power supply',
          'It makes the op-amp’s gain exactly 1',
        ],
        answer: 0,
        explain: 'The op-amp’s defining job is $V_{out} = A_{OL}(V_+ - V_-)$. The pair’s bases are the two inputs; it responds to their difference and its CMRR rejects the common part. Its base currents and its mismatch are the op-amp’s input bias current and offset voltage.',
      },
      { type: 'gen', exercise: 'diffamp-gain' },
    ],
  });
})();
