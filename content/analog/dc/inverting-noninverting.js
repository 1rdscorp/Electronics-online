/* Lesson: Inverting and non-inverting amplifiers (Analog → Operational amplifiers). */
(function () {
  /* Small theme-aware schematics of the two basic amplifiers. kind: 'inv' | 'non'. */
  function ampSvg(kind) {
    const ink = 'var(--c-ink)', mut = 'var(--c-muted)', an = 'var(--c-analog)', ac = 'var(--c-accent)';
    const o = [];
    const ln = (x1, y1, x2, y2, c, w) => o.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" style="stroke:' + (c || ink) + ';stroke-width:' + (w || 2) + ';stroke-linecap:round"/>');
    const tx = (x, y, s, opt) => {
      opt = opt || {};
      o.push('<text x="' + x + '" y="' + y + '" text-anchor="' + (opt.a || 'middle') + '" style="font:' + (opt.b ? '600 ' : '') + (opt.sz || 13) + 'px system-ui,sans-serif;fill:' + (opt.c || ink) + '">' + s + '</text>');
    };
    const sub = (t, s) => t + '<tspan dy="3" style="font-size:10px">' + s + '</tspan>';
    const zig = (x1, x2, y) => {
      const pts = [[x1, y]];
      for (let k = 0; k < 6; k++) pts.push([x1 + ((x2 - x1) / 6) * (k + 0.5), y + (k % 2 ? 6 : -6)]);
      pts.push([x2, y]);
      o.push('<polyline points="' + pts.map((p) => p.join(',')).join(' ') + '" style="fill:none;stroke:' + ink + ';stroke-width:2;stroke-linejoin:round"/>');
    };
    const dot = (x, y, c) => o.push('<circle cx="' + x + '" cy="' + y + '" r="' + (c ? 3.5 : 4) + '" style="fill:' + (c || ink) + '"/>');
    const gnd = (x, y) => { ln(x, y, x, y + 6); ln(x - 10, y + 6, x + 10, y + 6); ln(x - 6, y + 10, x + 6, y + 10); ln(x - 2, y + 14, x + 2, y + 14); };
    const tri = (x, y, d, c) => o.push('<polygon points="' + (x + 6 * d) + ',' + y + ' ' + (x - 5 * d) + ',' + (y - 5) + ' ' + (x - 5 * d) + ',' + (y + 5) + '" style="fill:' + c + '"/>');
    // op-amp
    o.push('<polygon points="150,65 150,155 240,110" style="fill:var(--c-panel);stroke:' + ink + ';stroke-width:2.2;stroke-linejoin:round"/>');
    tx(160, 96, '−', { b: 1, sz: 17, a: 'start' }); tx(160, 136, '+', { b: 1, sz: 15, a: 'start' });
    // feedback resistor Rf (same in both)
    ln(125, 90, 150, 90); ln(125, 90, 125, 40); ln(125, 40, 165, 40); zig(165, 225, 40); ln(225, 40, 275, 40); ln(275, 40, 275, 110);
    ln(240, 110, 312, 110); dot(275, 110); dot(312, 110, ac); dot(125, 90);
    tx(195, 26, sub('R', 'f'), { b: 1 });
    tx(320, 114, sub('v', 'out'), { a: 'start', b: 1, c: ac });
    if (kind === 'inv') {
      ln(46, 90, 60, 90); zig(60, 110, 90); ln(110, 90, 125, 90); dot(46, 90, an);
      tx(40, 94, sub('v', 'in'), { a: 'end', b: 1, c: an });
      tx(85, 76, sub('R', 'i'), { b: 1 });
      ln(150, 130, 125, 130); ln(125, 130, 125, 150); gnd(125, 150);
      tx(117, 114, '0 V', { a: 'end', sz: 12, c: an });
      tri(118, 90, 1, an); tri(252, 40, 1, an); tx(252, 30, 'I', { b: 1, c: an, sz: 12 }); tx(118, 80, 'I', { b: 1, c: an, sz: 12 });
    } else {
      zig(65, 110, 90); ln(110, 90, 125, 90); ln(55, 90, 65, 90); ln(55, 90, 55, 104); gnd(55, 104);
      tx(88, 76, sub('R', 'i'), { b: 1 });
      ln(46, 130, 150, 130); dot(46, 130, an);
      tx(40, 134, sub('v', 'in'), { a: 'end', b: 1, c: an });
      tx(104, 118, 'V₋ ≈ ' + sub('v', 'in'), { sz: 11, c: mut });
    }
    return '<svg viewBox="0 0 356 172" width="356" height="172" role="img" aria-label="' + (kind === 'inv' ? 'Inverting amplifier' : 'Non-inverting amplifier') + ' schematic">' + o.join('') + '</svg>';
  }

  EL.lesson({
    id: 'inverting-noninverting',
    subcategory: 'op-amps',
    title: 'Inverting and non-inverting amplifiers',
    summary: 'Two resistors set the gain: −Rf/Ri or 1 + Rf/Ri. Plus the voltage follower and what happens at the rails.',
    level: 'beginner',
    minutes: 35,
    objectives: [
      'Derive and use the gain of the inverting amplifier, $-R_f/R_i$, using the virtual ground',
      'Derive and use the gain of the non-inverting amplifier, $1 + R_f/R_i$',
      'Explain what a voltage follower does and why it is used as a buffer',
      'Compare the input impedance of the two amplifiers',
      'Predict when the output clips at the rails and find the largest clean input',
      'Choose resistor values for a required gain',
    ],
    references: [
      { book: 'grob', where: 'Chapter 33, sections 33-3 and 33-4 (negative feedback circuits and popular op-amp circuits)' },
      { book: 'floyd', where: 'Chapter 18, sections 18-4 to 18-6 (negative feedback, op-amp configurations with negative feedback, op-amp resistances)' },
      { book: 'terrell', where: 'Chapter 2, Amplifiers (2.2 Inverting, 2.3 Noninverting, 2.4 Voltage Follower)' },
      { book: 'scherz', where: 'Chapter 8, Operational Amplifiers (8.4 Negative Feedback)' },
    ],
    tags: ['op-amp', 'inverting amplifier', 'non-inverting amplifier', 'voltage follower', 'gain', 'clipping'],
    blocks: [
      { type: 'text', md:
        'In the last lesson you met the two golden rules for an op-amp with [[negative feedback]]: **no current into the inputs**, and **the output makes $V_-$ equal $V_+$**. With just those two rules, two resistors and a little Ohm’s law, you can design amplifiers with any gain you like — and the gain will be as accurate as the resistors.\n\n' +
        'There are two basic ways to connect the signal: to the − input through a resistor (inverting) or straight into the + input (non-inverting).' },

      { type: 'text', md: '## The inverting amplifier' },
      { type: 'figure', svg: ampSvg('inv'),
        caption: 'Inverting amplifier: the input goes through $R_i$ to the − input; $R_f$ feeds the output back; the + input is grounded.' },
      { type: 'steps', title: 'Why the gain is −Rf/Ri', items: [
        { title: 'Virtual ground', md: 'The + input is at 0 V, so the virtual short holds the − input at 0 V too. It is a [[virtual ground]]: at ground potential, but not connected to ground.' },
        { title: 'Input current', md: '$R_i$ has $v_{in}$ on one end and 0 V on the other, so its current is $I = v_{in}/R_i$.' },
        { title: 'Where it goes', md: 'No current enters the op-amp input, so **all** of $I$ continues through $R_f$.' },
        { title: 'The output', md: 'Current flows through $R_f$ *away* from the 0 V node, so the output sits below it: $v_{out} = 0 - IR_f = -v_{in}R_f/R_i$.' },
      ] },
      { type: 'formula', tex: 'A_v = \\frac{v_{out}}{v_{in}} = -\\frac{R_f}{R_i}', caption: 'Gain of the inverting amplifier.',
        where: [['A_v', 'closed-loop voltage gain'], ['R_f', 'feedback resistor, output to − input, Ω'], ['R_i', 'input resistor, Ω']] },
      { type: 'text', md:
        'The **minus sign** means the output is upside down: a positive input gives a negative output, and a sine wave comes out shifted by 180°. The size of the gain can be anything — more than 1, exactly 1 ($R_f = R_i$, a pure inverter) or less than 1.\n\n' +
        '**Input impedance.** The source drives $R_i$ into a node held at 0 V, so it sees exactly $R_i$. If $R_i$ is small, the amplifier loads the source; that is the main drawback of this circuit.' },
      { type: 'sim', id: 'op-amp-amplifier', params: { mode: 'inverting', Ri: 10000, Rf: 22000, Vin: 1 }, title: 'Inverting amplifier on the bench',
        caption: 'Yellow is the input, cyan the output, on the same volts/div. The − input stays at 0 V while the output is an inverted, enlarged copy. Change $R_f$ and $R_i$ and watch the gain follow their ratio.' },
      { type: 'example', title: 'A ×10 inverting amplifier',
        problem: '$R_i$ = 4.7 kΩ and $R_f$ = 47 kΩ. The input is a 0.3 V peak sine wave. Find the gain, the output, the input current and the input impedance.',
        steps: [
          '$A_v = -R_f/R_i$ = −47 k/4.7 k = **−10**.',
          '$v_{out}$ = −10 × 0.3 V = **3 V peak**, inverted (when the input is at +0.3 V the output is at −3 V).',
          'Peak input current: 0.3 V / 4.7 kΩ = **63.8 µA** — and the same current flows through $R_f$: 63.8 µA × 47 kΩ = 3 V ✓.',
          'Input impedance = $R_i$ = **4.7 kΩ**.',
        ],
        answer: 'Gain −10; 3 V peak output, inverted; 63.8 µA; $Z_{in}$ = 4.7 kΩ.' },
      { type: 'check', question: { type: 'numeric',
        q: 'An inverting amplifier has $R_i$ = 10 kΩ and $R_f$ = 33 kΩ. The input is a steady +0.5 V. What is the output voltage?',
        answer: -1.65, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '-33/10', label: 'Gain $A_v$' }, { expr: 'Ans*0.5', label: '$v_{out}$' }],
        explain: '$A_v$ = −33/10 = −3.3, so $v_{out}$ = −3.3 × 0.5 = **−1.65 V**.' } },

      { type: 'text', md: '## The non-inverting amplifier' },
      { type: 'figure', svg: ampSvg('non'),
        caption: 'Non-inverting amplifier: the input goes straight to the + input; $R_f$ and $R_i$ form a divider that feeds part of the output back to the − input.' },
      { type: 'steps', title: 'Why the gain is 1 + Rf/Ri', items: [
        { title: 'Virtual short', md: 'The output adjusts until $V_- = V_+ = v_{in}$.' },
        { title: 'A divider on the output', md: '$R_f$ and $R_i$ are a [[voltage divider]] from $v_{out}$ to ground (no current is taken by the − input, so it is unloaded): $V_- = v_{out}\\,R_i/(R_i + R_f)$.' },
        { title: 'Put them together', md: '$v_{in} = v_{out}\\,R_i/(R_i + R_f)$, so $v_{out} = v_{in}(R_i + R_f)/R_i = v_{in}(1 + R_f/R_i)$.' },
      ] },
      { type: 'formula', tex: 'A_v = \\frac{v_{out}}{v_{in}} = 1 + \\frac{R_f}{R_i}', caption: 'Gain of the non-inverting amplifier.',
        where: [['A_v', 'closed-loop voltage gain (always ≥ 1)'], ['R_f', 'feedback resistor, output to − input, Ω'], ['R_i', 'resistor from − input to ground, Ω']] },
      { type: 'text', md:
        'The output is **in phase** with the input, and the gain can never be less than 1. The big advantage is the **input impedance**: the signal goes straight into the + pin, which draws almost no current, so the source sees a very high resistance — typically many megohms. It hardly loads anything.' },
      { type: 'sim', id: 'op-amp-amplifier', params: { mode: 'noninverting', Ri: 10000, Rf: 22000, Vin: 1 }, title: 'Non-inverting amplifier on the bench',
        caption: 'Same resistors as before, but now the gain is 1 + 22/10 = 3.2 and the output is in phase. Switch the configuration to **follower** to see a gain of exactly 1.' },
      { type: 'example', title: 'A gain of 11',
        problem: 'A non-inverting amplifier uses $R_f$ = 22 kΩ and $R_i$ = 2.2 kΩ. Find the output for a 0.5 V input.',
        steps: [
          '$A_v$ = 1 + 22 k/2.2 k = 1 + 10 = **11**.',
          '$v_{out}$ = 11 × 0.5 V = **5.5 V**, same polarity as the input.',
          'Check the virtual short: the divider gives $V_-$ = 5.5 × 2.2/(2.2 + 22) = 0.5 V = $v_{in}$ ✓.',
        ],
        answer: 'Gain 11; output 5.5 V.' },

      { type: 'text', md:
        '## The voltage follower\n\n' +
        'Take the non-inverting amplifier to the limit: make $R_f$ a plain wire (0 Ω) and remove $R_i$ (∞). The gain becomes $1 + 0/\\infty = 1$. The output simply **follows** the input. That sounds pointless, but the [[voltage follower]] draws almost no current from its source and can deliver plenty of current to a load. It is a **buffer**: it copies a voltage from a weak source to a heavy load without the [[loading effect]].' },
      { type: 'callout', kind: 'tip', title: 'Fixing the loaded divider', md:
        'In the divider lesson, a 10 kΩ load pulled a 10 kΩ / 10 kΩ divider from 5 V down to 3.3 V. Put a follower between them: the divider now sees the follower’s huge input resistance (essentially no load) and stays at 5 V, and the follower drives the 10 kΩ load with 5 V.' },

      { type: 'table', caption: 'The two basic amplifiers side by side.',
        head: ['', 'Inverting', 'Non-inverting'],
        rows: [
          ['Gain', '$-R_f/R_i$', '$1 + R_f/R_i$'],
          ['Phase', 'inverted (180°)', 'in phase'],
          ['Smallest gain', 'any (can attenuate)', '1 (the follower)'],
          ['Input impedance', '$R_i$ (moderate)', 'very high (≫ 1 MΩ)'],
          ['The − input sits at', '0 V (virtual ground)', '$v_{in}$'],
        ] },

      { type: 'text', md:
        '## Clipping at the rails\n\n' +
        'The gain formulas assume the output can go wherever it is told. It cannot pass $\\pm V_{sat}$ (about 1–2 V inside the supply). If gain × input would exceed that, the tops of the waveform are flattened — the output [[op-amp saturation|clips]]. While clipped, the feedback can no longer hold the inputs together, so the virtual short (and the virtual ground) are lost too.' },
      { type: 'formula', tex: 'v_{in(max)} = \\frac{V_{sat}}{|A_v|}', caption: 'Largest input peak that is amplified without clipping.',
        where: [['V_{sat}', 'output saturation voltage, V (≈ supply − 1.5 V for a general-purpose op-amp)'], ['|A_v|', 'size of the closed-loop gain']] },
      { type: 'example', title: 'Will it clip?',
        problem: 'The gain-of-11 amplifier above runs from ±12 V supplies ($V_{sat}$ ≈ ±10.5 V). The input is a 1.2 V peak sine wave. What comes out?',
        steps: [
          'Ideal output peak: 11 × 1.2 = 13.2 V — more than 10.5 V.',
          'So the output follows the sine wave up to **10.5 V** and is flat-topped there (and at −10.5 V on the negative half).',
          'The largest clean input is 10.5 / 11 ≈ **0.95 V peak**. Reduce the input, reduce the gain, or raise the supply.',
        ],
        answer: 'The output clips at about ±10.5 V; inputs up to about 0.95 V peak stay clean.' },
      { type: 'callout', kind: 'tip', title: 'Try it', md:
        'In either bench above, choose a ±9 V supply and turn the input up. The CLIP lamp lights, the cyan trace flattens and the dashed line shows what the output *should* have been. In the inverting bench, watch the $v_-$ reading as well: on the flat tops it leaves 0 V, because the virtual ground only exists while the output is free to move.' },

      { type: 'example', title: 'Designing for a required gain',
        problem: '(a) Design an inverting amplifier with a gain of −22 and an input impedance of 4.7 kΩ. (b) Design a non-inverting amplifier with a gain of 5 using $R_i$ = 10 kΩ.',
        steps: [
          '(a) Input impedance fixes $R_i$ = 4.7 kΩ. Then $R_f = |A_v| \\times R_i$ = 22 × 4.7 kΩ = **103.4 kΩ**. The nearest standard value, 100 kΩ, gives −21.3; 100 kΩ + 3.3 kΩ in series gives −22.0.',
          '(b) $1 + R_f/R_i = 5$, so $R_f = (A_v - 1)R_i$ = 4 × 10 kΩ = **40 kΩ**. With E12 values, 39 kΩ gives 4.9; 33 kΩ + 6.8 kΩ in series gives 4.98.',
        ],
        answer: '(a) $R_f$ ≈ 103 kΩ; (b) $R_f$ = 40 kΩ.' },
      { type: 'callout', kind: 'note', title: 'Sensible resistor values', md:
        'Only the ratio sets the gain, but the values still matter. Keep $R_f$ and $R_i$ roughly between 1 kΩ and 1 MΩ. Much smaller, and the op-amp’s output has to push a large current through its own feedback resistors; much larger, and the tiny currents a real op-amp input does draw (and stray pick-up) start to cause errors.' },
      { type: 'check', question: { type: 'mcq',
        q: 'You need to amplify the signal from a sensor that can only supply a few nanoamps. Which circuit is the better first stage?',
        choices: ['Inverting amplifier with $R_i$ = 1 kΩ', 'Non-inverting amplifier', 'Inverting amplifier with $R_f$ = 1 kΩ', 'A voltage divider'], answer: 1,
        explain: 'The non-inverting input draws almost no current, so the weak sensor is not loaded. An inverting amplifier would draw $v_{in}/R_i$ from it.' } },

      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'inverting-amp', height: 380 }, title: 'An inverting amplifier on the scope',
        caption: 'This example has a gain of −2.2, set by its two resistors. Select R2 and change it to set another gain, then raise the generator amplitude until the output clips at the supply limits.' },
      { type: 'keypoints', items: [
        'Inverting: $A_v = -R_f/R_i$, output inverted, − input at 0 V (virtual ground), $Z_{in} = R_i$.',
        'Non-inverting: $A_v = 1 + R_f/R_i$, in phase, gain ≥ 1, very high input impedance.',
        'Voltage follower: gain 1, used as a buffer to drive loads without loading the source.',
        'The gain depends only on the resistor ratio, not on the op-amp’s own gain.',
        'The output clips at about $\\pm V_{sat}$; the largest clean input is $V_{sat}/|A_v|$.',
        'Design: pick $R_i$ (input impedance or a convenient value), then $R_f = |A_v|R_i$ or $(A_v - 1)R_i$.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'An inverting amplifier has $R_i$ = 2.2 kΩ and $R_f$ = 68 kΩ. What is its voltage gain? (Include the sign.)',
        answer: -30.91, tolerance: 0.02,
        calc: '-68/2.2',
        explain: '$A_v = -R_f/R_i$ = −68/2.2 ≈ **−30.9**.' },
      { type: 'numeric', q: 'A non-inverting amplifier has $R_f$ = 47 kΩ and $R_i$ = 10 kΩ. The input is 0.2 V. What is the output?',
        answer: 1.14, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '1+47/10', label: 'Gain $A_v$' }, { expr: 'Ans*0.2', label: '$v_{out}$' }],
        explain: '$A_v$ = 1 + 47/10 = 5.7, so $v_{out}$ = 5.7 × 0.2 = **1.14 V**.' },
      { type: 'tf', q: 'A voltage follower has a voltage gain of 1, so it is of no practical use.',
        answer: false, explain: 'Its value is in the impedances: almost no input current, and it can drive a heavy load. It is the standard buffer.' },
      { type: 'mcq', q: 'In an inverting amplifier with its + input grounded, what is the voltage at the − input while the output is not clipping?',
        choices: ['Equal to $v_{in}$', 'About 0 V', 'Equal to $v_{out}$', 'Equal to the supply voltage'], answer: 1,
        explain: 'The virtual short holds the − input at the same voltage as the + input, which is grounded: a virtual ground at about 0 V.' },
      { type: 'multi', q: 'Which statements about the non-inverting amplifier are true? (Select all that apply.)',
        choices: ['The output is in phase with the input', 'Its gain can be set below 1', 'Its input impedance is very high', '$R_f$ and $R_i$ form a divider feeding the − input'],
        answer: [0, 2, 3], explain: 'Its gain is $1 + R_f/R_i$, which can never be below 1. For gains below 1 use an inverting stage (or a divider followed by a follower).' },
      { type: 'match', q: 'Match each circuit with its gain.',
        pairs: [['Inverting, $R_f$ = 20 kΩ, $R_i$ = 10 kΩ', '−2'], ['Non-inverting, $R_f$ = 20 kΩ, $R_i$ = 10 kΩ', '3'], ['Voltage follower', '1'], ['Inverting, $R_f = R_i$', '−1']],
        explain: 'Inverting: $-R_f/R_i$. Non-inverting: $1 + R_f/R_i$. Follower: exactly 1.' },
      { type: 'numeric', q: 'An amplifier with a gain of −15 runs from ±15 V and saturates at ±13.5 V. What is the largest input peak it can amplify without clipping?',
        answer: 0.9, unit: 'V', tolerance: 0.02,
        calc: '13.5/15',
        explain: '$v_{in(max)}$ = 13.5 / 15 = **0.9 V** peak.' },
      { type: 'gen', exercise: 'inverting-amp-output' },
      { type: 'gen', exercise: 'noninverting-amp' },
      { type: 'gen', exercise: 'choose-rf-for-gain' },
    ],
  });
})();
