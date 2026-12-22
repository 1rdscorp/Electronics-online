/* Lesson: The operational amplifier (Analog → Operational amplifiers). */
(function () {
  /* Op-amp schematic symbol with pin names, drawn as theme-aware inline SVG. */
  function symbolSvg() {
    const ink = 'var(--c-ink)', mut = 'var(--c-muted)', an = 'var(--c-analog)', ac = 'var(--c-accent)';
    const o = [];
    const ln = (x1, y1, x2, y2, c, w) => o.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" style="stroke:' + (c || ink) + ';stroke-width:' + (w || 2) + ';stroke-linecap:round"/>');
    const tx = (x, y, s, opt) => {
      opt = opt || {};
      o.push('<text x="' + x + '" y="' + y + '" text-anchor="' + (opt.a || 'middle') + '" style="font:' + (opt.b ? '600 ' : '') + (opt.sz || 13) + 'px system-ui,sans-serif;fill:' + (opt.c || ink) + '">' + s + '</text>');
    };
    o.push('<polygon points="200,40 200,190 330,115" style="fill:var(--c-panel);stroke:' + ink + ';stroke-width:2.2;stroke-linejoin:round"/>');
    ln(24, 85, 200, 85); ln(24, 145, 200, 145); ln(330, 115, 430, 115);
    o.push('<circle cx="24" cy="85" r="3.5" style="fill:' + ink + '"/><circle cx="24" cy="145" r="3.5" style="fill:' + ink + '"/><circle cx="430" cy="115" r="3.5" style="fill:' + ink + '"/>');
    tx(214, 91, '−', { b: 1, sz: 20, a: 'start' }); tx(214, 152, '+', { b: 1, sz: 18, a: 'start' });
    tx(28, 76, 'inverting input (V₋)', { a: 'start', sz: 12 });
    tx(28, 166, 'non-inverting input (V₊)', { a: 'start', sz: 12 });
    tx(426, 105, 'output', { a: 'end', sz: 12 });
    // supply pins
    ln(265, 78, 265, 26, mut); ln(265, 152, 265, 204, mut);
    tx(274, 30, '+V (e.g. +15 V)', { a: 'start', sz: 12, c: mut });
    tx(274, 207, '−V (e.g. −15 V)', { a: 'start', sz: 12, c: mut });
    // differential input bracket
    ln(160, 93, 160, 137, an, 1.5); ln(155, 93, 165, 93, an, 1.5); ln(155, 137, 165, 137, an, 1.5);
    tx(152, 119, 'V', { a: 'end', b: 1, c: an, sz: 14 });
    o.push('<text x="153" y="123" text-anchor="start" style="font:600 10px system-ui,sans-serif;fill:' + an + '">d</text>');
    tx(380, 140, 'V<tspan dy="3" style="font-size:9px">out</tspan>', { b: 1, c: ac });
    return '<svg viewBox="0 0 460 222" width="460" height="222" role="img" aria-label="Op-amp symbol: triangle with inverting and non-inverting inputs on the left, output on the right, supply pins top and bottom">' + o.join('') + '</svg>';
  }

  EL.lesson({
    id: 'op-amp-basics',
    subcategory: 'op-amps',
    title: 'The operational amplifier',
    summary: 'A chip that amplifies the difference between two voltages by about a hundred thousand — and how feedback tames it.',
    level: 'beginner',
    minutes: 35,
    objectives: [
      'Identify the pins of the op-amp symbol and describe what the device amplifies',
      'Calculate the open-loop output and recognize when it saturates at the rails',
      'Use an op-amp without feedback as a comparator',
      'List the ideal op-amp assumptions and compare them with a real general-purpose op-amp',
      'Explain why negative feedback is used and what the virtual short means',
    ],
    references: [
      { book: 'grob', where: 'Chapter 33, Operational Amplifiers (sections 33-1 to 33-3)' },
      { book: 'floyd', where: 'Chapter 18, The Operational Amplifier (sections 18-1 to 18-4); Chapter 19, section 19-1 Comparators' },
      { book: 'terrell', where: 'Chapter 1, Overview, ideal and practical op amps (1.1–1.4); Chapter 3, Voltage Comparators (3.1–3.2)' },
      { book: 'scherz', where: 'Chapter 8, Operational Amplifiers (8.1 Operational Amplifier Water Analogy to 8.4 Negative Feedback)' },
    ],
    tags: ['op-amp', 'open-loop gain', 'comparator', 'negative feedback', 'virtual short'],
    blocks: [
      { type: 'text', md:
        'An [[operational amplifier]] (op-amp) is a complete amplifier — a few dozen transistors — packed into one small chip. It does one job: it looks at **two** input voltages and amplifies the **difference** between them, enormously.\n\n' +
        'Picture an extremely eager assistant watching two needles. If the “+” needle is higher than the “−” needle by even a few millionths of a volt, the assistant shoves the output up as hard as possible. If the “−” needle is higher, the output gets shoved down. On its own, that is almost too sensitive to be useful. With a little **feedback**, it becomes the most versatile building block in analog electronics.' },
      { type: 'figure', svg: symbolSvg(),
        caption: 'The op-amp symbol. The supply pins are often left off schematics, but they are always there — and they limit how far the output can swing.' },
      { type: 'text', md:
        '## Pins and what it amplifies\n\n' +
        '* **Inverting input (−)** — a rise here pushes the output **down**.\n' +
        '* **Non-inverting input (+)** — a rise here pushes the output **up**.\n' +
        '* **Output** — measured from ground (the midpoint of a split supply such as ±15 V).\n' +
        '* **Supply pins** +V and −V — the [[supply rails]]. Many op-amps have no ground pin at all.\n\n' +
        'The input stage is a differential amplifier, so the op-amp responds only to the [[differential input voltage]] $V_d$. The multiplication factor with nothing connected around it is the [[open-loop gain]] $A_{OL}$.' },
      { type: 'formula', tex: 'V_{out} = A_{OL} \\, (V_+ - V_-) = A_{OL} \\, V_d', caption: 'The op-amp equation (valid while the output is inside the rails).',
        where: [['V_{out}', 'output voltage relative to ground, V'], ['A_{OL}', 'open-loop voltage gain, typically $10^5$ to $10^6$ (no unit)'], ['V_+, V_-', 'voltages at the non-inverting and inverting inputs, V'], ['V_d', 'differential input voltage, V']] },

      { type: 'text', md:
        '## Huge gain, limited swing\n\n' +
        'A general-purpose op-amp of the classic 741 type has an open-loop gain of around **200,000**. Newer parts often exceed a million. But the output is made by transistors running from the supply, so it can never go beyond the rails. A typical op-amp gets to within about 1–2 V of each rail; “rail-to-rail” types get within a few tens of millivolts. Push further and the output stops at $\\pm V_{sat}$ — it [[op-amp saturation|saturates]].' },
      { type: 'example', title: 'How big a difference is “too big”?',
        problem: 'An op-amp with $A_{OL}$ = 200,000 runs from ±15 V and saturates at ±13.5 V. (a) What is $V_{out}$ for $V_d$ = 25 µV? (b) What is the largest $V_d$ it can amplify without saturating?',
        steps: [
          '(a) $V_{out}$ = 200,000 × 25 µV = **5 V** — inside the rails, so this is the real output.',
          '(b) Saturation starts when $A_{OL}V_d$ = 13.5 V: $V_d$ = 13.5 V / 200,000 = **67.5 µV**.',
          'So the whole linear range of the input is about ±70 µV. Any difference bigger than that — less than the noise on a typical wire — slams the output into a rail.',
        ],
        answer: '(a) 5 V; (b) about 67.5 µV.' },
      { type: 'sim', id: 'op-amp-inside', params: { mode: 'open', amp: 1 }, title: 'An op-amp with no feedback',
        caption: 'A slow ±1 mV wave on the + input, the − input held at 0 V. The top trace zooms into the input difference; the shaded band is the tiny linear window. The output spends almost all its time stuck at a rail.' },
      { type: 'check', question: { type: 'numeric',
        q: 'An op-amp with $A_{OL}$ = 100,000 and ±12 V supplies has $V_+$ = 2.00004 V and $V_-$ = 2.00000 V. What is the output voltage?',
        answer: 4, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '2.00004-2', label: '$V_d$', unit: 'V' }, { expr: '100e3*Ans', label: '$V_{out}$' }],
        explain: '$V_d$ = 40 µV, so $V_{out}$ = 100,000 × 40 µV = **4 V**, which is inside the rails. Notice that the 2 V common to both inputs does not matter — only the difference is amplified.' } },

      { type: 'text', md:
        '## Using it with no feedback: the comparator\n\n' +
        'Because any real difference saturates the output, an op-amp with no feedback is effectively a **switch** that tells you which input is higher. That is a [[comparator]]:\n\n' +
        '* $V_+ > V_-$ → output at $+V_{sat}$\n' +
        '* $V_+ < V_-$ → output at $-V_{sat}$\n\n' +
        'Ground the − input and you get a **zero-crossing detector**: a sine wave on the + input becomes a square wave at the output. Put a reference voltage (from a [[voltage divider]], say) on the − input and the output tells you whether a sensor voltage is above or below the threshold. (Purpose-built comparator chips, and the hysteresis that stops a noisy input from making the output chatter, are the subject of [Comparators and Schmitt triggers](#lesson-comparators).)' },
      { type: 'example', title: 'A threshold detector',
        problem: 'A divider puts 2.5 V on the − input of an op-amp powered from ±15 V ($V_{sat}$ ≈ ±13.5 V). A temperature sensor drives the + input. What is the output when the sensor gives 2.6 V? And 2.4 V?',
        steps: [
          'At 2.6 V: $V_d$ = +0.1 V. Times 200,000 that would be 20,000 V, so the output saturates **high: about +13.5 V**.',
          'At 2.4 V: $V_d$ = −0.1 V, so the output saturates **low: about −13.5 V**.',
          'The output flips as the sensor crosses 2.5 V — a two-state signal you could use to switch on a fan.',
        ],
        answer: '+13.5 V at 2.6 V; −13.5 V at 2.4 V.' },

      { type: 'text', md:
        '## The ideal op-amp\n\n' +
        'Real op-amps are so good that, for designing circuits, we can pretend they are perfect. The ideal model keeps the math simple and is usually accurate to well under 1 %.' },
      { type: 'table', caption: 'Ideal assumptions compared with a classic general-purpose op-amp (741 type). Modern parts are often much better.',
        head: ['Property', 'Ideal op-amp', 'Typical real op-amp'],
        rows: [
          ['Open-loop gain $A_{OL}$', 'infinite', '≈ 200,000'],
          ['Input resistance', 'infinite (no input current)', '≈ 2 MΩ (FET-input types: 10¹² Ω)'],
          ['Output resistance', 'zero', '≈ 75 Ω (much lower with feedback)'],
          ['Bandwidth', 'infinite', 'gain falls with frequency; ≈ 1 MHz at gain 1'],
          ['Output with $V_+ = V_-$', '0 V', 'a few mV × gain (input offset)'],
          ['Output swing', 'up to the rails', 'about 1–2 V inside the rails'],
        ] },

      { type: 'text', md:
        '## Why negative feedback?\n\n' +
        'A gain of 200,000 sounds great, but it is useless as it stands: the linear range is microvolts wide, and $A_{OL}$ itself varies widely from one chip to the next and with temperature. Nobody can build a reliable “×10” amplifier out of that directly.\n\n' +
        'The fix is [[negative feedback]]: connect a fraction $\\beta$ of the output back to the **inverting** input. Now the circuit corrects itself. If the output is too high, the − input rises, $V_d$ shrinks and the output comes down; if it is too low, the opposite happens. It settles where the output is just right to make $V_d$ tiny. The result is a **closed-loop gain** that depends almost only on $\\beta$ — that is, on resistors.' },
      { type: 'formula', tex: 'A_{CL} = \\frac{A_{OL}}{1 + A_{OL}\\,\\beta} \\approx \\frac{1}{\\beta}', caption: 'Closed-loop gain with negative feedback; the approximation holds because $A_{OL}\\beta$ ≫ 1.',
        where: [['A_{CL}', 'closed-loop gain of the whole circuit'], ['A_{OL}', 'open-loop gain of the op-amp'], ['\\beta', 'fraction of the output fed back to the − input']] },
      { type: 'example', title: 'Feedback makes the gain dependable',
        problem: 'Half the output is fed back ($\\beta$ = 0.5). Find the closed-loop gain for $A_{OL}$ = 200,000 and for a weaker chip with $A_{OL}$ = 100,000. What is $V_d$ when the output is 6 V?',
        steps: [
          '$A_{OL}$ = 200,000: $A_{CL}$ = 200,000 / (1 + 100,000) = **1.99998**.',
          '$A_{OL}$ = 100,000: $A_{CL}$ = 100,000 / (1 + 50,000) = **1.99996**.',
          'The op-amp’s gain halved, yet the circuit’s gain changed by 0.001 %. Both are “2” for any practical purpose — set by the feedback fraction alone.',
          'With $V_{out}$ = 6 V: $V_d = V_{out}/A_{OL}$ = 6 / 200,000 = **30 µV**. The two inputs are within 30 millionths of a volt of each other.',
        ],
        answer: '$A_{CL}$ ≈ 2 in both cases; $V_d$ = 30 µV.' },
      { type: 'sim', id: 'op-amp-inside', params: { mode: 'feedback', gain: 2 }, title: 'Closing the loop',
        caption: 'Now the output is fed back to the − input. Watch the error being corrected after each input step: the output settles at gain × input and the input difference shrinks to microvolts.' },
      { type: 'callout', kind: 'key', title: 'The two golden rules (ideal op-amp with negative feedback)', md:
        '1. **No current flows into either input.**\n' +
        '2. **The output does whatever it takes to make $V_-$ equal to $V_+$.**\n\n' +
        'Rule 2 is the [[virtual short]]: the inputs sit at the same voltage *as if* shorted, yet no current flows between them. It holds only while the output is **not saturated** — once the output hits a rail, it can do no more and the inputs can differ.' },
      { type: 'check', question: { type: 'mcq',
        q: 'To get **negative** feedback, the fraction of the output must be returned to which input?',
        choices: ['The non-inverting (+) input', 'The inverting (−) input', 'Either input — it makes no difference', 'Neither; it goes to the supply pin'], answer: 1,
        explain: 'Feeding back to the − input opposes the change that caused it, so errors are corrected. Feeding back to the + input reinforces the change — positive feedback — which drives the output to a rail (useful for Schmitt triggers and oscillators, not amplifiers).' } },

      { type: 'keypoints', items: [
        'An op-amp amplifies the difference $V_d = V_+ - V_-$ by its open-loop gain $A_{OL}$, typically 10⁵ or more.',
        'The output cannot pass the rails: it saturates at about $\\pm V_{sat}$, 1–2 V inside the supply.',
        'Without feedback the linear input range is only tens of microvolts, so it acts as a comparator.',
        'Ideal model: infinite gain and input resistance, zero output resistance, no input current.',
        'Negative feedback (output to the − input) gives a stable gain $\\approx 1/\\beta$ set by resistors.',
        'Virtual short: with negative feedback and no saturation, $V_- \\approx V_+$ and no input current flows.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'What does an op-amp amplify?',
        choices: ['The voltage on its + input', 'The voltage on its − input', 'The difference between its + and − inputs', 'The sum of its two inputs'], answer: 2,
        explain: '$V_{out} = A_{OL}(V_+ - V_-)$. Any voltage common to both inputs is (ideally) ignored.' },
      { type: 'numeric', q: 'An op-amp has $A_{OL}$ = 150,000 and the output is not saturated. If $V_{out}$ = 9 V, what is $V_d$?',
        answer: 0.00006, unit: 'V', tolerance: 0.02,
        calc: '9/150e3',
        explain: '$V_d = V_{out}/A_{OL}$ = 9 / 150,000 = **60 µV**.' },
      { type: 'numeric', q: 'An op-amp with no feedback, $A_{OL}$ = 200,000, ±9 V supplies ($V_{sat}$ ≈ ±7.5 V), has 1 mV more on its − input than on its + input. What is the output voltage?',
        answer: -7.5, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '200e3*-1e-3', label: 'Ideal output $A_{OL}V_d$', unit: 'V' }, { run: 'max(Ans, -7.5)', label: 'It cannot pass the −7.5 V rail: the larger of the two' }],
        explain: 'Ideal output = 200,000 × (−1 mV) = −200 V, far beyond the rail. The output saturates at **−7.5 V**.' },
      { type: 'tf', q: 'An op-amp used as a comparator has negative feedback from its output to its − input.',
        answer: false, explain: 'A basic comparator uses **no** feedback (open loop): the huge gain drives the output to one rail or the other.' },
      { type: 'multi', q: 'Which of these are assumptions of the **ideal** op-amp? (Select all that apply.)',
        choices: ['Infinite open-loop gain', 'Zero current into the inputs', 'Zero output resistance', 'Output can exceed the supply voltage', 'Infinite bandwidth'],
        answer: [0, 1, 2, 4], explain: 'Even an ideal op-amp cannot produce more voltage than its supply provides — it has no energy source beyond the rails.' },
      { type: 'match', q: 'Match each term with its meaning.',
        pairs: [['Open-loop gain', 'gain with no feedback connected'], ['Saturation', 'output stuck near a supply rail'], ['Virtual short', 'feedback holds both inputs at the same voltage'], ['Comparator', 'output shows which input is higher']],
        explain: 'These four ideas describe almost everything an op-amp does in simple circuits.' },
      { type: 'order', q: 'The output of an op-amp with negative feedback is momentarily too high. Put the self-correction in order.',
        items: ['The output is above its correct value', 'More voltage is fed back, so the − input rises', 'The difference V₊ − V₋ becomes smaller (or negative)', 'The output is driven back down', 'The circuit settles where V₊ ≈ V₋'],
        explain: 'Negative feedback always opposes the change, so the loop settles at the balance point — the virtual short.' },
      { type: 'numeric', q: 'An op-amp with $A_{OL}$ = 100,000 has a feedback fraction $\\beta$ = 0.1. What is the closed-loop gain (to 3 significant figures)?',
        answer: 9.999, tolerance: 0.005,
        calc: '100e3/(1+100e3*0.1)',
        explain: '$A_{CL}$ = 100,000 / (1 + 10,000) = 9.999, which is **10.0** to three significant figures — just what 1/β = 10 predicts.' },
      { type: 'gen', exercise: 'open-loop-output' },
    ],
  });
})();
