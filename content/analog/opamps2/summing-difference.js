/* Lesson: Summing, difference and follower circuits (Analog → Operational amplifiers). */
(function () {
  const K = EL.oa2Kit;
  const S = K.svg;
  const c = S.c;

  /** Inverting summing amplifier with three inputs and the currents meeting at the summing point. */
  function summerSvg() {
    let b = '';
    const ys = [46, 100, 154];
    const amp = S.opamp(236, 118, { w: 76, h: 76 });
    const yM = amp.inM[1], yP = amp.inP[1];
    // inputs
    ys.forEach((y, i) => {
      const n = i + 1;
      b += S.term(34, y, c.analog);
      b += S.t(26, y + 4, 'V_{' + n + '}', { anchor: 'end', size: 13, color: c.analog });
      b += S.L(38, y, 70, y) + S.res(70, y, 124, y, { len: 40 }) + S.L(124, y, 180, y);
      b += S.t(97, y - 12, 'R_{' + n + '}', { size: 12.5 });
      b += S.iArrow(134, y, 166, y, 'I_{' + n + '}', c.analog, { ly: y - 9, size: 11.5 });
    });
    // bus and node
    b += S.L(180, ys[0], 180, ys[2]);
    b += S.W([[180, yM], [236, yM]]);
    b += S.dot(180, ys[1], 3.4) + S.dot(206, yM, 3.6, c.accent);
    // + input to ground
    b += S.W([[236, yP], [220, yP], [220, 166]]) + S.gnd(220, 173);
    // feedback
    b += S.W([[206, yM], [206, 18], [252, 18]]) + S.res(252, 18, 300, 18, { len: 40 }) + S.W([[300, 18], [338, 18], [338, 118]]);
    b += S.t(276, 38, 'R_{f}', { size: 12.5 });
    b += S.iArrow(304, 18, 332, 18, 'I_{f}', c.analog, { ly: 9, size: 11.5 });
    b += amp.svg;
    b += S.L(312, 118, 370, 118) + S.dot(338, 118, 3.2) + S.term(374, 118, c.accent);
    b += S.t(374, 140, 'V_{out}', { size: 13, color: c.accent });
    // summing-point tag
    b += S.t(214, 72, 'summing point', { anchor: 'start', size: 11, color: c.accent, weight: 600 });
    b += S.t(214, 85, '0 V', { anchor: 'start', size: 11, color: c.accent, weight: 600 });
    b += S.t(92, 186, 'I_{f} = I_{1} + I_{2} + I_{3}', { size: 12, color: c.muted });
    return S.svg(400, 200, b, 'Inverting summing amplifier: three inputs through R1, R2 and R3 meet at the summing point; Rf feeds back from the output', 400);
  }

  /** Difference amplifier (four resistors). */
  function diffSvg() {
    let b = '';
    const amp = S.opamp(222, 112, { w: 76, h: 76 });
    const yM = amp.inM[1], yP = amp.inP[1];
    b += S.term(34, yM, c.analog) + S.t(26, yM + 4, 'V_{1}', { anchor: 'end', size: 13, color: c.analog });
    b += S.term(34, yP + 24, c.field) + S.t(26, yP + 28, 'V_{2}', { anchor: 'end', size: 13, color: c.field });
    b += S.L(38, yM, 80, yM) + S.res(80, yM, 132, yM, { len: 40 }) + S.L(132, yM, 222, yM);
    b += S.t(106, yM - 12, 'R_{1}', { size: 12.5 });
    b += S.L(38, yP + 24, 80, yP + 24) + S.res(80, yP + 24, 132, yP + 24, { len: 40 }) + S.W([[132, yP + 24], [196, yP + 24], [196, yP], [222, yP]]);
    b += S.t(106, yP + 12, 'R_{3}', { size: 12.5 });
    b += S.dot(196, yP + 24, 3.2) + S.W([[196, yP + 24], [196, 162]]) + S.res(196, 162, 196, 200, { len: 30 }) + S.L(196, 200, 196, 206) + S.gnd(196, 213);
    b += S.t(184, 186, 'R_{4}', { anchor: 'end', size: 12.5 });
    b += S.dot(186, yM, 3.2) + S.W([[186, yM], [186, 26], [238, 26]]) + S.res(238, 26, 288, 26, { len: 40 }) + S.W([[288, 26], [326, 26], [326, 112]]);
    b += S.t(263, 46, 'R_{2}', { size: 12.5 });
    b += amp.svg;
    b += S.L(298, 112, 362, 112) + S.dot(326, 112, 3.2) + S.term(366, 112, c.accent);
    b += S.t(366, 134, 'V_{out}', { size: 13, color: c.accent });
    b += S.t(286, 176, 'V(−) = V(+)', { size: 12, color: c.muted });
    return S.svg(400, 226, b, 'Difference amplifier: V1 through R1 to the inverting input with R2 as feedback; V2 through the R3–R4 divider to the non-inverting input', 400);
  }

  /** Transimpedance amplifier with a photodiode at the summing point. */
  function tiaSvg() {
    let b = '';
    const amp = S.opamp(200, 100, { w: 72, h: 72 });
    const yM = amp.inM[1], yP = amp.inP[1];
    b += S.dot(150, yM, 3.4, c.accent) + S.W([[150, yM], [200, yM]]);
    // photodiode: anode at ground, cathode at the node
    b += S.W([[150, yM], [150, 106]]) + S.diode(150, 150, 150, 106, { kind: 'photo', color: c.wire }) + S.L(150, 150, 150, 160) + S.gnd(150, 167);
    b += S.t(132, 152, 'photodiode', { anchor: 'end', size: 11.5, color: c.muted });
    b += S.iArrow(118, 96, 118, 120, 'I', c.analog, { lx: 108, ly: 112, size: 12 });
    b += S.W([[200, yP], [186, yP], [186, 160]]) + S.gnd(186, 167);
    b += S.W([[150, yM], [150, 26], [204, 26]]) + S.res(204, 26, 252, 26, { len: 40 }) + S.W([[252, 26], [296, 26], [296, 100]]);
    b += S.t(228, 46, 'R_{f}', { size: 12.5 });
    b += S.iArrow(262, 14, 222, 14, 'I', c.analog, { lx: 242, ly: 9, size: 11 });
    b += amp.svg;
    b += S.L(272, 100, 326, 100) + S.dot(296, 100, 3.2) + S.term(330, 100, c.accent);
    b += S.t(330, 122, 'V_{out} = +I R_{f}', { size: 12.5, color: c.accent, anchor: 'end' });
    b += S.t(168, 198, 'the node, and the diode, stay at 0 V', { size: 11, color: c.muted });
    return S.svg(350, 208, b, 'Transimpedance amplifier: a photodiode from the inverting input to ground, Rf from the output back to the inverting input', 350);
  }

  EL.lesson({
    id: 'summing-difference',
    subcategory: 'op-amps',
    title: 'Summing, difference and follower circuits',
    summary: 'Use the virtual-ground node as a meeting point to add signals, subtract one from another, buffer a weak source and turn a current into a voltage.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain why input currents add at the summing point and find the output of an inverting summing, scaling or averaging amplifier',
      'Find the output of a difference amplifier and explain why its resistor ratios must match',
      'Estimate the common-mode error caused by resistor mismatch and state the input resistance of each input',
      'Use a voltage follower to stop a weak source being loaded',
      'Convert a photodiode current into a voltage with a transimpedance amplifier',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 19, section 2 (Summing amplifiers: unity-gain, averaging and scaling adders)' },
      { book: 'terrell', where: 'Chapter 2 (2.4 voltage follower, 2.5 inverting summing amplifier, 2.6 non-inverting summing amplifier, 2.8 current amplifier) and chapter 9 (9.1 adder, 9.2 subtracter, 9.3 averaging amplifier)' },
      { book: 'grob', where: 'Chapter 33, section 33-4 (popular op-amp circuits)' },
      { book: 'scherz', where: 'Chapter 8, Operational Amplifiers (8.4 Negative Feedback: summing and difference amplifiers)' },
    ],
    tags: ['op-amp', 'summing amplifier', 'averager', 'mixer', 'difference amplifier', 'subtractor', 'CMRR', 'voltage follower', 'transimpedance', 'photodiode'],
    blocks: [
      { type: 'text', md:
        'In an inverting amplifier the − input is held at 0 V by the feedback: a [[virtual ground]]. Look at that node again. Current arrives through the input resistor, and since none can enter the op-amp ([the golden rules](#lesson-op-amp-basics)), all of it leaves through the feedback resistor. The node is a **meeting point** for currents.\n\n' +
        'So connect *more than one* input resistor to it. Each one pushes its own current into the node, the currents add, and their total flows through $R_f$. The output then shows the sum. That one idea gives you adders, mixers and averagers; turn the idea around and you get a subtractor; and if you feed in a current directly you get a current-to-voltage converter. This lesson builds all of them from the [inverting and non-inverting amplifiers](#lesson-inverting-noninverting) you already know.' },

      { type: 'text', md: '## The inverting summing amplifier' },
      { type: 'figure', svg: summerSvg(),
        caption: 'An inverting [[summing amplifier]]. Each input drives its own resistor into the [[summing point]], which the op-amp holds at 0 V. The input currents add, and the total returns through $R_f$.' },
      { type: 'steps', title: 'Why the output is a sum', items: [
        { title: 'The node stays at 0 V', md: 'The + input is grounded, so the feedback holds the − input at 0 V: it is a virtual ground, as long as the output is not clipping.' },
        { title: 'Each input current is independent', md: 'Resistor $R_1$ has $V_1$ on one end and 0 V on the other, so $I_1 = V_1/R_1$, whatever the other inputs are doing. The same holds for $I_2$ and $I_3$.' },
        { title: 'The currents add', md: 'No current enters the op-amp, so by Kirchhoff’s current law everything arriving at the node leaves through $R_f$: $I_f = I_1 + I_2 + I_3$.' },
        { title: 'The output', md: 'Current flows through $R_f$ away from a 0 V node, so the output is below 0 V by $I_f R_f$: $V_{out} = -I_f R_f$.' },
      ] },
      { type: 'formula', tex: 'V_{out} = -R_f \\left( \\frac{V_1}{R_1} + \\frac{V_2}{R_2} + \\frac{V_3}{R_3} \\right)', caption: 'Output of an inverting summing amplifier (any number of inputs).',
        where: [['V_{out}', 'output voltage, V'], ['V_1, V_2, V_3', 'input voltages, V'], ['R_1, R_2, R_3', 'input resistors, Ω'], ['R_f', 'feedback resistor, Ω']] },
      { type: 'text', md:
        'Each input has its own gain, $-R_f/R_k$, and the inputs do not disturb one another: changing $V_2$ does not change the current in $R_1$, because the node it flows into never moves. That isolation is what makes the circuit so useful.' },
      { type: 'sim', id: 'summing-amp-inside', params: { preset: 'summer', mode: 'dc' }, title: 'Currents meeting at the summing point',
        caption: 'Each input pushes a current into the summing point (watch the dots), the currents merge and return through $R_f$. The right-hand panel stacks each input’s contribution $-(R_f/R_k)V_k$ to make the output. Push the total past ±13.5 V and the node stops being a virtual ground.' },
      { type: 'example', title: 'Adding three signals with different weights',
        problem: 'A summing amplifier has $R_1$ = 10 kΩ, $R_2$ = 22 kΩ, $R_3$ = 47 kΩ and $R_f$ = 22 kΩ. The inputs are $V_1$ = +0.5 V, $V_2$ = −1.2 V and $V_3$ = +2.0 V. Find each input current, the feedback current and the output.',
        steps: [
          '$I_1$ = 0.5 V / 10 kΩ = **50 µA**; $I_2$ = −1.2 V / 22 kΩ = **−54.5 µA** (it flows *out* of the node); $I_3$ = 2.0 V / 47 kΩ = **42.6 µA**.',
          'Feedback current: $I_f$ = 50 − 54.5 + 42.6 = **38.0 µA**.',
          '$V_{out} = -I_f R_f$ = −38.0 µA × 22 kΩ = **−0.836 V**.',
          'Check with the weights: $-(22/10)(0.5) - (22/22)(-1.2) - (22/47)(2.0)$ = −1.10 + 1.20 − 0.94 = −0.84 V ✓.',
        ],
        answer: '$I_1$ = 50 µA, $I_2$ = −54.5 µA, $I_3$ = 42.6 µA, $I_f$ = 38.0 µA, $V_{out}$ ≈ −0.84 V.' },
      { type: 'check', question: { type: 'numeric',
        q: 'Three 10 kΩ input resistors and a 10 kΩ feedback resistor. The inputs are +1 V, +2 V and −0.5 V. What is the output?',
        answer: -2.5, unit: 'V', tolerance: 0.02, calc: '-(1+2-0.5)',
        explain: 'Every input has a gain of −1, so $V_{out}$ = −(1 + 2 − 0.5) = **−2.5 V**.' } },

      { type: 'text', md:
        '## Scaling, averaging and mixing\n\n' +
        'The same circuit does three jobs, depending only on the resistor values.' },
      { type: 'table', caption: 'One circuit, three uses.',
        head: ['Resistors', 'Output', 'Name'],
        rows: [
          ['All equal: $R_1 = R_2 = R_3 = R_f$', '$-(V_1 + V_2 + V_3)$', 'Unity-gain adder'],
          ['Inputs equal ($R$), $R_f = R/n$ for $n$ inputs', '$-(V_1 + V_2 + \\dots + V_n)/n$', '[[averaging amplifier|Averaging amplifier]]'],
          ['Different $R_k$', '$-(R_f/R_1)V_1 - (R_f/R_2)V_2 - \\dots$', '[[scaling amplifier|Scaling (weighted) adder]]'],
        ] },
      { type: 'text', md:
        'A scaling adder whose input resistors go $R$, $2R$, $4R$, $8R$ gives weights of 1, ½, ¼, ⅛. Feed it the bits of a binary number (each input 0 V or +5 V) and the output is proportional to the number itself: a simple **digital-to-analog converter**. Try the *Binary weights* preset above, and see where the idea leads in [Digital-to-analog converters](#lesson-dac).' },
      { type: 'callout', kind: 'tip', title: 'An audio mixer', md:
        'A mixing console is a summing amplifier with a volume control in front of each input resistor. Because every input feeds a node held at 0 V, turning one channel up does not change the others, and two sources never drive into each other. Want a quiet microphone to count 20 times as much as a line-level player? With $R_f$ = 100 kΩ, give the microphone a 4.7 kΩ input resistor (gain ≈ 21) and the player 100 kΩ (gain 1). The output is inverted, which the ear cannot hear.' },
      { type: 'reveal', title: 'The non-inverting summer', md:
        'You can also join equal resistors from each input to the **+** input and add a non-inverting gain stage. With equal resistors the + input sits at the *average* of the inputs (it is a resistor network, not a virtual ground), and a gain of $n$ for $n$ inputs ($R_f = (n-1)R_i$) turns that average into the plain sum, without inversion.\n\n' +
        'The catch: the inputs are no longer isolated. Each source is loaded by the others through the resistor network, so the source resistances become part of the weights. Use it when the sources are low-impedance; use the inverting summer when they are not.' },

      { type: 'text', md: '## The difference amplifier' },
      { type: 'text', md:
        'Many sensors give their signal as a small *difference* between two voltages that both sit at some larger level. A [[Wheatstone bridge]] at balance has both outputs at half the supply; under strain one rises a few millivolts and the other falls. You want the millivolts, not the 2.5 V that both share. That shared part is the [[common-mode voltage]].\n\n' +
        'Combine the two amplifiers you know. Feed $V_1$ to an inverting stage and $V_2$, through a divider, to the + input of the same op-amp. One gets a negative gain, the other a positive one, and with the right resistors the two gains are equal. Then anything common to both inputs cancels.' },
      { type: 'figure', svg: diffSvg(),
        caption: 'A [[difference amplifier]] (subtractor). $V_1$ sees an inverting amplifier; $V_2$ sees a divider followed by a non-inverting amplifier.' },
      { type: 'steps', title: 'Working out the output (by superposition)', items: [
        { title: 'V₁ alone (V₂ grounded)', md: 'The + input is at 0 V, so this is an inverting amplifier: $V_{out} = -(R_2/R_1)V_1$.' },
        { title: 'V₂ alone (V₁ grounded)', md: 'The divider puts $V_2 R_4/(R_3 + R_4)$ on the + input, and the non-inverting gain is $1 + R_2/R_1$.' },
        { title: 'Add the two', md: 'By [[superposition]], the output is the sum of the two results (the general formula below).' },
        { title: 'Match the ratios', md: 'Choose $R_4/R_3 = R_2/R_1$. The algebra collapses: $V_{out} = (R_2/R_1)(V_2 - V_1)$. Only the difference is amplified.' },
      ] },
      { type: 'formula', tex: 'V_{out} = \\frac{R_4}{R_3 + R_4} \\left( 1 + \\frac{R_2}{R_1} \\right) V_2 - \\frac{R_2}{R_1} V_1 \\quad V_{out} = \\frac{R_2}{R_1} (V_2 - V_1)', caption: 'Left: any resistors. Right: when $R_4/R_3 = R_2/R_1$ (the usual choice is $R_3 = R_1$ and $R_4 = R_2$).',
        where: [['V_1', 'voltage at the inverting side (through $R_1$), V'], ['V_2', 'voltage at the non-inverting side (through $R_3$), V'], ['R_2/R_1', 'differential gain when the ratios match']] },
      { type: 'example', title: 'Reading a strain-gauge bridge',
        problem: 'A bridge powered from 5 V gives $V_1$ = 2.491 V and $V_2$ = 2.509 V under load. It feeds a difference amplifier with $R_1 = R_3$ = 1 kΩ and $R_2 = R_4$ = 100 kΩ. Find the output, and what happens to the 2.5 V that both inputs share.',
        steps: [
          'Differential gain: $R_2/R_1$ = 100 kΩ / 1 kΩ = 100.',
          'Difference: $V_2 - V_1$ = 2.509 − 2.491 = 18 mV.',
          '$V_{out}$ = 100 × 18 mV = **1.8 V**.',
          'The common-mode 2.5 V appears equally at both inputs and, with perfectly matched ratios, contributes nothing. Without the subtraction, a gain of 100 would have tried to turn 2.5 V into 250 V and the output would sit hard against the rail.',
        ],
        answer: '$V_{out}$ = 1.8 V; the common 2.5 V is rejected.' },
      { type: 'text', md:
        '### Mismatch spoils the rejection\n\n' +
        'The cancellation is only as good as the match between $R_4/R_3$ and $R_2/R_1$. If they differ by a small fraction δ, part of the common-mode voltage leaks through with a **common-mode gain** $A_{cm}$. The figure of merit is the [[CMRR|common-mode rejection ratio]], differential gain divided by common-mode gain.' },
      { type: 'formula', tex: '\\text{CMRR} = \\frac{A_d}{A_{cm}} \\approx \\frac{1 + R_2/R_1}{\\delta}', caption: 'Common-mode rejection of a difference amplifier with slightly mismatched resistors.',
        where: [['A_d', 'differential gain, $R_2/R_1$'], ['A_{cm}', 'common-mode gain (zero when the ratios match exactly)'], ['\\delta', 'fractional mismatch between $R_4/R_3$ and $R_2/R_1$ (0.01 for 1 %)']] },
      { type: 'text', md:
        'In the bridge example, four ordinary 1 % resistors can be mismatched by up to about 4 %. Then CMRR ≈ 101/0.04 ≈ 2500 (68 dB), so $A_{cm}$ ≈ 100/2500 = 0.04, and the 2.5 V common-mode level adds about 0.1 V of error to a 1.8 V reading. That is why precision difference amplifiers use matched resistor networks trimmed to 0.01 %.' },
      { type: 'sim', id: 'difference-amp-bench', params: { Vd: 0.1, Vcm: 5, hum: 2, gain: 10, err: 0 }, title: 'Common-mode rejection on the bench',
        caption: 'The sensor’s two wires carry a small difference on top of a 5 V common level plus 60 Hz hum picked up from the power line. With matched resistors the output is a flat line. Mistune $R_4$ by a percent or two and switch CH3 to AC to see the hum leak through.' },
      { type: 'text', md:
        '### Input resistance\n\n' +
        'The two inputs do not look the same to the sensor. $V_2$ drives $R_3$ and $R_4$ in series to ground, so it sees $R_3 + R_4$. $V_1$ drives $R_1$ into the − input, which sits at the same voltage as the + input; with $V_2$ grounded it sees just $R_1$. These are moderate values and they are unequal, and any resistance in the sensor adds to $R_1$ or $R_3$ and upsets the matched ratio. Buffering each input with a follower fixes that, and leads to the [[instrumentation amplifier]] (see [Instrumentation, log and special amplifiers](#lesson-instrumentation-amps)).' },
      { type: 'check', question: { type: 'mcq',
        q: 'A difference amplifier is built with $R_1 = R_3$ = 10 kΩ and $R_2 = R_4$ = 100 kΩ, but $R_4$ is really 98 kΩ. What changes?',
        choices: ['Nothing: only $R_2/R_1$ sets the gain', 'Part of the common-mode voltage now reaches the output', 'The circuit becomes a summing amplifier', 'The output inverts'], answer: 1,
        explain: '$R_4/R_3$ (9.8) no longer matches $R_2/R_1$ (10), so the cancellation is incomplete and some common-mode voltage leaks through. The differential gain is still about 10, but the CMRR is now finite (about 11/0.02 ≈ 550).' } },

      { type: 'text', md:
        '## The voltage follower as a buffer\n\n' +
        'You met the [[voltage follower]] in the last lesson: output tied to the − input, gain exactly 1. Its value is not gain but **impedance**. Its input draws almost no current, and its output can supply milliamps while staying at the input voltage. Put it between a weak source and a heavy load and the [[loading effect]] disappears.' },
      { type: 'example', title: 'A sensor that cannot drive a converter',
        problem: 'A sensor has an internal resistance of 100 kΩ and produces 1.00 V open-circuit. It feeds an analog-to-digital converter whose input looks like 20 kΩ to ground. What does the converter see, directly and through a follower?',
        steps: [
          'Directly, the sensor resistance and the converter input form a divider: 1.00 V × 20 kΩ / (100 kΩ + 20 kΩ) = **0.167 V**. Five-sixths of the signal is lost in the sensor.',
          'Through a follower: the follower’s input resistance is many megohms, so almost no current flows in the sensor and its terminal stays at 1.00 V.',
          'The follower’s output copies that **1.00 V** and supplies the 1.00 V / 20 kΩ = 50 µA the converter needs.',
        ],
        answer: '0.167 V directly; 1.00 V through the follower.' },

      { type: 'text', md:
        '## Turning a current into a voltage\n\n' +
        'Some sensors give a *current*, not a voltage. A [[photodiode]] is the classic one: light frees charge in the junction and a current of nanoamps to microamps flows, proportional to the light. Feed that current straight into the summing point, with no input resistor at all.' },
      { type: 'figure', svg: tiaSvg(),
        caption: 'A [[transimpedance amplifier]]. The photodiode’s current has nowhere to go but through $R_f$. Here the diode pulls current *out* of the node, so the output goes positive.' },
      { type: 'formula', tex: 'V_{out} = -I_{in} R_f', caption: 'Transimpedance (current-to-voltage) amplifier. The gain is in volts per ampere: ohms.',
        where: [['I_{in}', 'current flowing into the summing point, A'], ['R_f', 'feedback resistor, Ω (the transimpedance)']] },
      { type: 'text', md:
        'Why not just pass the current through a resistor to ground? With 3 µA and 1 MΩ you would get 3 V, but that 3 V would appear *across the photodiode*, forward-biasing it so that its current no longer follows the light. The virtual ground keeps the diode at 0 V whatever the light level, so the output stays proportional to the light. In practice a few picofarads across $R_f$ keep the circuit stable.' },
      { type: 'example', title: 'A light meter',
        problem: 'In bright light a photodiode delivers 3 µA, pulled out of the summing point as in the figure. You want +3 V at the output. Choose $R_f$, and find the output when the light drops to 0.4 µA.',
        steps: [
          '$|V_{out}| = I R_f$, so $R_f$ = 3 V / 3 µA = **1 MΩ**.',
          'The current leaves the node, so $I_{in}$ = −3 µA and $V_{out}$ = −(−3 µA)(1 MΩ) = **+3 V**.',
          'At 0.4 µA: $V_{out}$ = 0.4 µA × 1 MΩ = **0.4 V**. The output follows the light in a straight line.',
        ],
        answer: '$R_f$ = 1 MΩ; 0.4 V at the lower light level.' },

      { type: 'callout', kind: 'note', title: 'Three slips to watch for', md:
        '* **The sign.** The summing amplifier and the transimpedance amplifier both invert: positive inputs (or current pushed *into* the node) give a negative output. In the difference amplifier the input on the $R_1$ side is the one that is subtracted.\n' +
        '* **Units.** Volts divided by kilohms give milliamps; microamps times megohms give volts. Write the prefixes down and the powers of ten look after themselves.\n' +
        '* **The rails.** Every formula here assumes the output can reach the value it asks for. On ±15 V supplies it stops at about ±13.5 V; ask for more and the output clips and the − input stops being a virtual ground.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'summing-amp', height: 360 }, title: 'Build it: a two-input summing amplifier',
        caption: 'The builder’s summing example mixes a 1 V, 1 kHz sine (probe **a**) with a 0.5 V, 3 kHz sine (probe **b**). The builder numbers parts in the order they were placed, so here R1 and R2 are the input resistors and **R3 is the feedback resistor** (the lesson’s $R_f$); all three are 10 kΩ. The output is $-(a + b)$: the two sines added and turned upside down, about 2.15 V peak to peak. Click R3 and make it 22 kΩ: both inputs now get a gain of −2.2 and the output grows to about 4.7 V peak to peak. Then make R2 22 kΩ as well: input b drops back to a gain of −1 while input a keeps −2.2, the first two weights of the worked example above, and the output is about 3.9 V peak to peak.' },

      { type: 'keypoints', items: [
        'The − input of an inverting stage is a meeting point: input currents $V_k/R_k$ add there and the total flows through $R_f$.',
        'Summing amplifier: $V_{out} = -R_f(V_1/R_1 + V_2/R_2 + \\dots)$. Equal resistors add, $R_f = R/n$ averages, unequal resistors scale (binary weights make a DAC).',
        'The inputs of an inverting summer do not interact, which makes it ideal for mixing.',
        'Difference amplifier: $V_{out} = (R_2/R_1)(V_2 - V_1)$ when $R_4/R_3 = R_2/R_1$. A mismatch δ limits CMRR to about $(1 + R_2/R_1)/\\delta$.',
        'Its inputs see $R_1$ and $R_3 + R_4$: unequal and moderate. Buffer them for high-impedance sensors.',
        'A voltage follower has gain 1 but huge input and low output impedance: the standard buffer.',
        'Transimpedance amplifier: $V_{out} = -I_{in}R_f$, with the sensor held at 0 V by the virtual ground.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'A summing amplifier has $R_1 = R_2$ = 10 kΩ, $R_3$ = 20 kΩ and $R_f$ = 20 kΩ. The inputs are $V_1$ = 0.4 V, $V_2$ = 0.6 V and $V_3$ = 1.0 V. What is the output?',
        answer: -3, unit: 'V', tolerance: 0.02, calc: '-20e3*(0.4/10e3+0.6/10e3+1/20e3)',
        explain: '$V_{out}$ = −20k × (0.4/10k + 0.6/10k + 1.0/20k) = −(0.8 + 1.2 + 1.0) = **−3.0 V**.' },
      { type: 'mcq', q: 'An averaging amplifier has three 30 kΩ input resistors. What feedback resistor makes it average the inputs?',
        choices: ['90 kΩ', '30 kΩ', '10 kΩ', '3.3 kΩ'], answer: 2, calc: '30e3/3',
        explain: 'For $n$ equal inputs, $R_f = R/n$ = 30 kΩ / 3 = **10 kΩ**, giving $V_{out} = -(V_1 + V_2 + V_3)/3$.' },
      { type: 'tf', q: 'In an inverting summing amplifier, changing $V_2$ changes the current flowing through $R_1$.',
        answer: false, explain: '$R_1$ has $V_1$ on one end and the virtual ground (0 V) on the other, so its current is $V_1/R_1$ whatever $V_2$ does. This isolation is why the circuit is used as a mixer.' },
      { type: 'numeric', q: 'A difference amplifier uses $R_1 = R_3$ = 10 kΩ and $R_2 = R_4$ = 47 kΩ. $V_1$ = 1.20 V and $V_2$ = 1.35 V. What is the output?',
        answer: 0.705, unit: 'V', tolerance: 0.02, calc: '(47e3/10e3)*(1.35-1.2)',
        explain: '$V_{out} = (R_2/R_1)(V_2 - V_1)$ = 4.7 × 0.15 V = **0.705 V**.' },
      { type: 'multi', q: 'Which statements about the four-resistor difference amplifier are true? (Select all that apply.)',
        choices: ['It needs $R_4/R_3$ to equal $R_2/R_1$ to reject common-mode signals', 'Its two inputs present the same input resistance', 'Ordinary 5 % resistors give excellent common-mode rejection', 'With matched ratios its output is $(R_2/R_1)(V_2 - V_1)$'],
        answer: [0, 3], explain: 'The inputs see $R_1$ and $R_3 + R_4$, which are different. With 5 % resistors the mismatch can be 10 % or more, so the CMRR is poor, roughly $(1 + R_2/R_1)/0.1$.' },
      { type: 'match', q: 'Match each circuit with its output.',
        pairs: [['Inverting adder, all resistors equal', '$-(V_1 + V_2 + V_3)$'], ['Averager with 3 inputs', '$-(V_1 + V_2 + V_3)/3$'], ['Difference amplifier, matched', '$(R_2/R_1)(V_2 - V_1)$'], ['Transimpedance amplifier', '$-I_{in}R_f$']],
        explain: 'All four come from the same two rules: no current into the inputs, and the feedback holds $V_- = V_+$.' },
      { type: 'numeric', q: 'A sensor pushes 2.5 µA *into* the summing point of a transimpedance amplifier with $R_f$ = 680 kΩ. What is the output voltage?',
        answer: -1.7, unit: 'V', tolerance: 0.02, calc: '-2.5e-6*680e3',
        explain: '$V_{out} = -I_{in}R_f$ = −2.5 µA × 680 kΩ = **−1.7 V**. Current flowing into the node leaves through $R_f$ toward the output, so the output is negative.' },
      { type: 'order', q: 'Put the reasoning for the summing amplifier’s output in order.',
        items: ['The feedback holds the − input at 0 V', 'Each input current is $V_k/R_k$', 'The input currents add at the summing point', 'The total current flows through $R_f$', '$V_{out} = -I_f R_f$'],
        explain: 'Virtual ground first; then Ohm’s law for each input; Kirchhoff’s current law at the node; and Ohm’s law again for $R_f$.' },
      { type: 'text', q: 'What name is given to the − input node of an inverting summing amplifier, where all the input currents meet? (two words)',
        answer: ['summing point', 'summing junction', 'summing node', 'virtual ground', 'virtual earth'],
        explain: 'It is the **summing point** (or summing junction). It is also a virtual ground: held at 0 V without being connected to ground.' },
      { type: 'gen', exercise: 'summing-amp-output' },
    ],
  });
})();
