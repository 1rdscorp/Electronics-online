/* Lesson: Comparators and Schmitt triggers (Analog → Operational amplifiers). */
(function () {
  const K = EL.oa2Kit;
  const S = K.svg;
  const c = S.c;

  /** Inverting Schmitt trigger: schematic body (about 280 × 230). */
  function schmittBody() {
    let b = '';
    const amp = S.opamp(120, 106, { w: 74, h: 74 });
    const yM = amp.inM[1], yP = amp.inP[1];
    b += S.term(30, yM, c.analog) + S.t(30, yM - 12, 'V_{in}', { size: 13, color: c.analog });
    b += S.L(34, yM, 120, yM);
    b += S.W([[120, yP], [90, yP], [90, 168]]) + S.dot(90, 168, 3.2);
    b += S.res(90, 168, 90, 204, { len: 30 }) + S.gnd(90, 211);
    b += S.t(78, 192, 'R_{1}', { anchor: 'end', size: 12.5 });
    b += S.L(90, 168, 128, 168) + S.res(128, 168, 182, 168, { len: 40, color: c.accent }) + S.W([[182, 168], [222, 168], [222, 106]]);
    b += S.t(155, 190, 'R_{2}', { size: 12.5, color: c.accent });
    b += S.t(155, 154, 'positive feedback', { size: 10.5, color: c.accent, weight: 600 });
    b += amp.svg;
    b += S.L(194, 106, 256, 106) + S.dot(222, 106, 3.2) + S.term(260, 106, c.accent);
    b += S.t(260, 92, 'V_{out}', { size: 13, color: c.accent, anchor: 'end' });
    b += S.t(98, yP - 5, 'V_{+}', { size: 11.5, color: c.muted, anchor: 'start' });
    return b;
  }
  /** Hysteresis loop (about 250 × 210), origin (ox, oy) at the top left. */
  function loopBody(ox, oy) {
    let b = '';
    const X = (u) => ox + 125 + u * 18; // volts → x (±6 V)
    const yH = oy + 36, yL = oy + 176, y0 = oy + 106;
    const xU = X(2.4), xL = X(-2.4);
    b += S.rect(xL, yH, xU - xL, yL - yH, { fill: c.warn, opacity: 0.12 });
    b += S.arrow(ox + 8, y0, ox + 246, y0, { color: c.muted, w: 1.4, head: 7 }) + S.arrow(X(0), oy + 196, X(0), oy + 10, { color: c.muted, w: 1.4, head: 7 });
    b += S.t(ox + 246, y0 + 18, 'V_{in}', { size: 12, color: c.muted, anchor: 'end' });
    b += S.t(X(0) + 6, oy + 14, 'V_{out}', { size: 12, color: c.muted, anchor: 'start' });
    b += S.L(ox + 14, yH, xU, yH, { color: c.accent, w: 2.6 }) + S.L(xL, yL, ox + 236, yL, { color: c.accent, w: 2.6 });
    b += S.L(xU, yH, xU, yL, { color: c.accent, w: 2.6 }) + S.L(xL, yL, xL, yH, { color: c.accent, w: 2.6 });
    b += S.head(xU, y0 + 22, Math.PI / 2, c.accent, 9) + S.head(xL, y0 - 22, -Math.PI / 2, c.accent, 9);
    b += S.head(X(-4.6), yH, 0, c.accent, 8) + S.head(X(4.6), yL, Math.PI, c.accent, 8);
    b += S.t(xU + 4, y0 + 18, 'UTP', { size: 11.5, color: c.warn, anchor: 'start', weight: 700 });
    b += S.t(xL - 6, y0 - 8, 'LTP', { size: 11.5, color: c.field, anchor: 'end', weight: 700 });
    b += S.t(xU + 6, yH - 6, '+V_{sat}', { size: 11, color: c.muted, anchor: 'start' });
    b += S.t(xL - 6, yL - 6, '−V_{sat}', { size: 11, color: c.muted, anchor: 'end' });
    b += S.arrow(xL + 3, oy + 190, xU - 3, oy + 190, { color: c.warn, w: 1.4, head: 6 }) + S.arrow(xU - 3, oy + 190, xL + 3, oy + 190, { color: c.warn, w: 1.4, head: 6 });
    b += S.t(X(0), oy + 206, 'hysteresis', { size: 11, color: c.warn, weight: 600 });
    return b;
  }
  const schmittSvg = () => S.svg(540, 230, schmittBody() + '<g>' + loopBody(282, 8) + '</g>', 'Inverting Schmitt trigger schematic and its hysteresis loop', 540);
  const schmittSvgNarrow = () => S.svg(290, 460, schmittBody() + loopBody(16, 236), 'Inverting Schmitt trigger schematic and its hysteresis loop', 290);

  /** Over-temperature alarm: NTC divider into the + input, a reference into the − input, LED on the output. */
  function alarmSvg() {
    let b = '';
    const amp = S.opamp(180, 110, { w: 72, h: 72, flip: true, supplies: true });
    const yP = amp.inP[1], yM = amp.inM[1];
    b += S.rail(50, 22, '+12 V');
    b += S.res(50, 22, 50, 80, { len: 40, color: c.bad });
    b += S.L(36, 66, 64, 38, { color: c.bad, w: 1.6 }) + S.L(36, 66, 30, 66, { color: c.bad, w: 1.6 });
    b += S.t(64, 50, 'NTC', { size: 11.5, anchor: 'start', color: c.bad });
    b += S.W([[50, 80], [50, yP]]) + S.dot(50, yP, 3.2);
    b += S.res(50, yP, 50, 158, { len: 40 }) + S.L(50, 158, 50, 186) + S.gnd(50, 193);
    b += S.t(64, 130, '10 kΩ', { size: 11.5, anchor: 'start' });
    b += S.L(50, yP, 180, yP) + S.t(112, yP - 8, 'V_{T}', { size: 12.5, color: c.bad });
    b += S.W([[180, yM], [140, yM], [140, 150]]);
    b += S.L(128, 150, 152, 150, { w: 2.6 }) + S.L(134, 158, 146, 158, { w: 2.6 }) + S.W([[140, 158], [140, 186]]) + S.gnd(140, 193);
    b += S.t(124, 152, 'V_{ref}', { size: 12.5, color: c.warn, anchor: 'end' });
    b += S.t(124, 167, '9.6 V', { size: 11, color: c.warn, anchor: 'end' });
    b += amp.svg;
    b += S.t(210, 70, '+12 V', { size: 10.5, color: c.pos, anchor: 'start' });
    b += S.t(210, 158, '0 V', { size: 10.5, color: c.muted, anchor: 'start' });
    b += S.L(252, 110, 300, 110) + S.dot(300, 110, 3.2);
    b += S.res(300, 110, 300, 148, { len: 30 }) + S.t(312, 132, '1 kΩ', { size: 11.5, anchor: 'start' });
    b += S.diode(300, 152, 300, 184, { kind: 'led' }) + S.L(300, 148, 300, 152) + S.L(300, 184, 300, 194) + S.gnd(300, 201);
    b += S.t(328, 176, 'alarm', { size: 11.5, anchor: 'start', color: c.bad, weight: 700 });
    return S.svg(376, 220, b, 'Over-temperature alarm: an NTC thermistor divider drives the non-inverting input, a 9.6 V reference the inverting input, and the output lights an LED', 376);
  }

  EL.lesson({
    id: 'comparators',
    subcategory: 'op-amps',
    title: 'Comparators and Schmitt triggers',
    summary: 'Without negative feedback an op-amp makes a yes/no decision; positive feedback adds hysteresis so that noise cannot make it change its mind.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain how a comparator turns the sign of $V_+ - V_-$ into a high or low output, and set its threshold with a divider or Zener reference',
      'Explain why noise makes a plain comparator chatter, and how positive feedback creates two trip points',
      'Calculate the upper and lower trip points and the hysteresis of inverting and non-inverting Schmitt triggers',
      'Describe window comparators, output limiting and the open-collector outputs of dedicated comparator ICs',
      'Design a simple threshold alarm and a sine-to-square converter',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 19, section 1 (Comparators: zero-level detection, nonzero-level detection, effects of input noise, hysteresis, output bounding)' },
      { book: 'terrell', where: 'Chapter 3, Comparators (3.1 fundamentals, 3.2 zero-crossing detector, 3.3–3.4 hysteresis, 3.5 window comparator, 3.6 output limiting, 3.8 nonideal considerations)' },
      { book: 'grob', where: 'Chapter 33, section 33-4 (popular op-amp circuits)' },
      { book: 'scherz', where: 'Chapter 8, Operational Amplifiers (8.5 Positive Feedback, 8.12 Comparators to 8.16 Voltage-Level Indicator)' },
      { book: 'kleitz', where: 'Chapter 11, Practical Considerations for Digital Design (11-3 Schmitt Trigger ICs)' },
      { book: 'maini', where: 'Chapter 4, Logic Gates and Related Devices (4.8 Schmitt Gates)' },
    ],
    tags: ['comparator', 'Schmitt trigger', 'hysteresis', 'positive feedback', 'trip point', 'window comparator', 'open collector', 'zero-crossing detector'],
    blocks: [
      { type: 'text', md:
        'An op-amp’s [[open-loop gain]] is enormous, perhaps 200,000. Every circuit so far tamed it with [[negative feedback]]. Now leave the feedback off. If $V_+$ is above $V_-$ by even a fraction of a millivolt, the output races to its positive limit; if it is below, the output slams to the negative one. There is no useful middle ground.\n\n' +
        'That is exactly what you want when the question is **yes or no**: is the temperature above the limit? Is the sine wave positive right now? Is the battery run down? A circuit that answers that question is a [[comparator]]: it compares two voltages and reports which is larger as one of two output levels. (It has nothing to do with the digital [magnitude comparator](#lesson-comparators-digital), which compares two binary numbers bit by bit.)' },
      { type: 'formula', tex: 'V_{out} = +V_{sat} \\text{ if } V_+ > V_- \\quad V_{out} = -V_{sat} \\text{ if } V_+ < V_-', caption: 'The comparator rule (the output sits at the saturation limits, not at the supply rails).',
        where: [['V_+, V_-', 'voltages at the non-inverting and inverting inputs, V'], ['V_{sat}', 'output saturation level, V (about 1.5 V inside the supplies for a general-purpose op-amp)']] },

      { type: 'text', md:
        '## Zero-crossing and reference levels\n\n' +
        'Ground the − input and drive the + input with a sine wave. Whenever the sine is positive the output is high; whenever it is negative, low. The output changes state each time the input crosses 0 V: this is a [[zero-crossing detector]], and it turns any waveform into a square wave of the same frequency. Swap the inputs and the output is inverted.\n\n' +
        'To switch at some other level, put a **reference voltage** on the other input. A divider from the supply is the simplest source, $V_{ref} = V_S R_2/(R_1 + R_2)$; a [[Zener diode]] with a series resistor gives a reference that does not follow supply ripple.' },
      { type: 'example', title: 'A comparator sets the duty cycle',
        problem: 'A 5 V peak sine wave drives the + input of a comparator on ±15 V supplies ($V_{sat}$ = ±13.5 V). The − input is held at +2.0 V. Describe the output and find the fraction of each cycle for which it is high.',
        steps: [
          'The output is high while $5\\sin\\theta > 2$, that is while $\\sin\\theta > 0.4$.',
          '$\\sin\\theta = 0.4$ at θ = 23.6° and at 180° − 23.6° = 156.4°.',
          'High for 156.4° − 23.6° = 132.8° of every 360°: a duty cycle of 132.8/360 = **36.9 %**.',
          'The output is a rectangular wave between +13.5 V and −13.5 V at the input frequency. Moving the reference changes its duty cycle.',
        ],
        answer: 'A ±13.5 V rectangular wave, high for about 37 % of each cycle.' },

      { type: 'text', md:
        '## Noise makes a comparator chatter\n\n' +
        'Real signals carry noise. Far from the threshold that does not matter. But a slow signal spends a long time *near* the threshold, and there a few millivolts of noise can carry the input back and forth across it many times. The comparator obediently follows every crossing, and instead of one clean edge the output gives a burst of them: [[chatter]]. A counter would count each one; a relay would buzz.' },
      { type: 'sim', id: 'schmitt-trigger-scope', params: { circuit: 'comp', input: 'sine', amp: 5, noise: 0.4, Vref: 0, zoom: false }, title: 'A plain comparator chatters',
        caption: 'A slow sine with a little noise, into a comparator with its threshold at 0 V. Count the output edges per cycle, then switch on **Zoom** to see a burst. Later, change the circuit to *Inverting Schmitt* and watch the chatter disappear.' },
      { type: 'check', question: { type: 'mcq',
        q: 'A comparator switches cleanly with a fast square-wave input, but chatters when the same circuit watches a slowly changing temperature sensor. Why?',
        choices: ['The temperature sensor’s voltage is too large', 'The slow signal lingers near the threshold, so noise can cross it several times', 'Comparators only work at high frequencies', 'The op-amp has negative feedback'], answer: 1,
        explain: 'A fast edge goes straight through the threshold. A slow signal spends a long time within a few millivolts of it, and noise carries it back and forth across the threshold several times.' } },

      { type: 'text', md:
        '## Positive feedback: two thresholds\n\n' +
        'The cure is to make the threshold **move** once the output has switched. Feed a fraction of the output back to the **+** input, the opposite of negative feedback. While the output is high, the + input sits a little above the reference, so the input must rise to that higher level, the **upper trip point (UTP)**, before the output switches. The moment it does, the output goes low and drags the + input below the reference, to the **lower trip point (LTP)**. A small wobble of noise back across the old threshold now changes nothing: the input would have to fall all the way to the LTP.\n\n' +
        'This is [[positive feedback]]: it helps the change along instead of resisting it, which also makes the edge faster. A comparator with positive feedback is a [[Schmitt trigger]], and the gap between its two [[trip point|trip points]] is its [[comparator hysteresis|hysteresis]].' },
      { type: 'figure', svg: schmittSvg(), svgNarrow: schmittSvgNarrow(),
        caption: 'Inverting Schmitt trigger. $R_1$ and $R_2$ feed a fraction of the output back to the + input. The transfer curve is a loop: going up, the output switches at the UTP; coming down, at the LTP.' },
      { type: 'steps', title: 'Finding the trip points (inverting Schmitt, reference at 0 V)', items: [
        { title: 'Feedback fraction', md: 'With no current into the + input, $R_1$ and $R_2$ divide the output: $V_+ = V_{out} \\cdot R_1/(R_1 + R_2)$. Call that fraction $B$.' },
        { title: 'Output high', md: '$V_+ = +B V_{sat}$. The input must rise past this to switch the output: UTP = $+B V_{sat}$.' },
        { title: 'Output low', md: '$V_+ = -B V_{sat}$. The input must fall below this to switch back: LTP = $-B V_{sat}$.' },
        { title: 'Hysteresis', md: 'The gap is $2 B V_{sat}$. Make it larger than the noise peak-to-peak and the chatter is gone.' },
      ] },
      { type: 'formula', tex: 'B = \\frac{R_1}{R_1 + R_2} \\quad V_{UTP} = +B V_{sat} \\quad V_{LTP} = -B V_{sat} \\quad V_H = 2 B V_{sat}', caption: 'Inverting Schmitt trigger with $R_1$ returned to 0 V.',
        where: [['B', 'feedback fraction'], ['R_1', 'resistor from the + input to the reference (here ground), Ω'], ['R_2', 'feedback resistor from the output to the + input, Ω'], ['V_H', 'hysteresis, V'], ['V_{sat}', 'output level, V (use the actual positive and negative levels if they differ)']] },
      { type: 'text', md:
        'If $R_1$ goes to a reference $V_{ref}$ instead of ground, both trip points shift by $V_{ref}R_2/(R_1 + R_2)$ and the width stays the same.\n\n' +
        'In the **non-inverting** Schmitt trigger the input goes through $R_1$ to the + input, $R_2$ feeds back from the output, and the − input sits at the reference. With the reference at 0 V the trip points are $\\pm V_{sat} R_1/R_2$, and the output goes *high* as the input rises past the UTP.' },
      { type: 'formula', tex: 'V_{UTP} = +V_{sat} \\frac{R_1}{R_2} \\quad V_{LTP} = -V_{sat} \\frac{R_1}{R_2} \\quad V_H = 2 V_{sat} \\frac{R_1}{R_2}', caption: 'Non-inverting Schmitt trigger with the − input at 0 V. The + input is at 0 V, and the output switches, when $V_{in}/R_1 = -V_{out}/R_2$.',
        where: [['R_1', 'resistor from the input to the + input, Ω'], ['R_2', 'feedback resistor from the output to the + input, Ω (it must be larger than $R_1$, or the trip points lie beyond the output levels)'], ['V_{sat}', 'output level, V'], ['V_H', 'hysteresis, V']] },
      { type: 'example', title: 'The same two resistors, the other way around',
        problem: 'A non-inverting Schmitt trigger has $R_1$ = 10 kΩ from the input and $R_2$ = 47 kΩ from the output, with the − input grounded and $V_{sat}$ = ±13.5 V. Find its trip points. What does it do with a 5 V peak triangle wave, and with one of 2.5 V peak?',
        steps: [
          '$R_1/R_2$ = 10/47 = 0.213.',
          'UTP = +13.5 × 0.213 = **+2.87 V**; LTP = **−2.87 V**; hysteresis 5.74 V.',
          'The 5 V triangle passes both trip points, so the output is a ±13.5 V square wave at the input frequency: it goes high as the input rises through +2.87 V and low as it falls through −2.87 V.',
          'The 2.5 V triangle never reaches either trip point. The output stays where it was and nothing comes out.',
          'For comparison, the same resistors in the inverting circuit give $B$ = 10/57 and trip points of ±2.37 V: the divider is $R_1/(R_1 + R_2)$ there and $R_1/R_2$ here.',
        ],
        answer: 'Trip points ±2.87 V. The 5 V wave gives a square wave; the 2.5 V wave gives no output change at all.' },
      { type: 'sim', id: 'schmitt-trigger-scope', params: { circuit: 'inv', input: 'sine', amp: 5, noise: 0.4, R1: 10000, R2: 47000, Vref: 0 }, title: 'Schmitt trigger bench',
        caption: 'The dashed lines on the scope are the UTP and LTP. Shrink the hysteresis (raise $R_2$) until it is smaller than the noise and the chatter comes back. Choose **Input: DC knob** to measure the trip points yourself.' },
      { type: 'example', title: 'Designing for ±0.5 V trip points',
        problem: 'An inverting Schmitt trigger on ±15 V supplies ($V_{sat}$ = ±13.5 V) should switch at about +0.5 V and −0.5 V. Choose $R_1$ and $R_2$ from the E12 series.',
        steps: [
          '$B = V_{UTP}/V_{sat}$ = 0.5 / 13.5 = 0.037.',
          '$B = R_1/(R_1 + R_2)$, so $R_2/R_1 = 1/B - 1$ = 26.',
          'Choose $R_1$ = 1 kΩ; then $R_2$ ≈ 26 kΩ, and the nearest E12 value is **27 kΩ**.',
          'Check: $B$ = 1/28 = 0.0357, UTP = +0.482 V, LTP = −0.482 V, hysteresis **0.96 V**.',
        ],
        answer: '$R_1$ = 1 kΩ, $R_2$ = 27 kΩ: trip points ±0.48 V.' },
      { type: 'check', question: { type: 'numeric',
        q: 'An inverting Schmitt trigger has $R_1$ = 10 kΩ (to ground) and $R_2$ = 47 kΩ, and its output saturates at ±13.5 V. What is its upper trip point?',
        answer: 2.368, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '10e3/(10e3+47e3)', label: 'Feedback fraction B', eng: false }, { expr: 'Ans*13.5', label: 'UTP = B × Vsat' }],
        explain: '$B$ = 10/(10 + 47) = 0.1754, so UTP = 0.1754 × 13.5 = **+2.37 V** (and the LTP is −2.37 V).' } },
      { type: 'callout', kind: 'note', title: 'Hysteresis is not free', md:
        'The output now switches 0.5 V (or 2.4 V) after the true crossing, not at it. For a sine-to-square converter that is a small delay; for a level alarm it means the alarm switches on at one level and off at a lower one. That is often exactly what you want: a thermostat with no hysteresis would click on and off continuously as the temperature hovered at the set point.' },

      { type: 'text', md:
        '## Window comparators\n\n' +
        'Sometimes the question is “is the voltage *between* two limits?” A battery should be above 11 V but below 14.4 V; a supply rail should stay within ±5 %. Use two comparators: one watches the upper limit $V_H$, the other the lower limit $V_L$, and their outputs are combined. That is a [[window comparator]].' },
      { type: 'sim', id: 'window-comparator', params: { mode: 'diode', source: 'sweep', VL: 3, VH: 7 }, title: 'Window comparator',
        caption: 'Watch the input sweep through the window. With op-amps, two diodes OR the outputs so that either comparator can raise the alarm. Switch to *Open-collector + pull-up*: the two outputs are simply wired together, and the line is high only when both let go.' },
      { type: 'table', caption: 'What the two comparators decide.',
        head: ['Input', 'Upper comparator', 'Lower comparator', 'Diode-OR output (alarm)', 'Open-collector line'],
        rows: [
          ['above $V_H$', 'active', 'idle', 'high: alarm on', 'pulled low'],
          ['between $V_L$ and $V_H$', 'idle', 'idle', '0 V: alarm off', 'high (in range)'],
          ['below $V_L$', 'idle', 'active', 'high: alarm on', 'pulled low'],
        ] },

      { type: 'text', md:
        '## Limiting the output\n\n' +
        'An op-amp comparator swings between about ±13.5 V, which would destroy a 5 V logic input. [[output limiting|Limit the output]]: a series resistor and two Zener diodes back to back from the output to ground clamp it at about $\\pm(V_Z + 0.7)$ V. Put the same Zeners across the feedback path and the op-amp itself is held at those levels. For one-sided limiting, use a single Zener or a diode so that the output runs from about −0.7 V to $V_Z$.' },
      { type: 'formula', tex: 'V_{out} \\approx \\pm(V_Z + 0.7 \\text{ V})', caption: 'Output of a comparator limited by two back-to-back Zener diodes.',
        where: [['V_Z', 'Zener voltage, V'], ['0.7 V', 'forward drop of the other Zener, which conducts like an ordinary diode']] },

      { type: 'text', md:
        '## Dedicated comparator chips\n\n' +
        'Any op-amp can be a comparator, but chips built for the job do it better. An op-amp is designed to be *stable* with feedback, which makes it slow when driven hard: a general-purpose op-amp with a [[slew rate]] of 0.5 V/µs needs about 50 µs to swing from −13.5 V to +13.5 V. A comparator chip switches in a microsecond or less.\n\n' +
        'Most comparator chips have an [[open-collector output]]: the output pin is just a transistor that can pull the line to ground, or let go. You add a [[pull-up resistor]] to whatever supply the next stage uses, so a comparator running from ±15 V can hand a clean 0 V / 5 V signal to a microcontroller. Several open-collector outputs can share one pull-up; the line is high only when all of them let go, a [[wired-AND]].' },
      { type: 'compare', items: [
        { title: 'Op-amp used as a comparator', md: '* Output swings to about ±$V_{sat}$, set by its supplies\n* Slow to switch (limited by slew rate)\n* Some op-amps misbehave with large voltages between the inputs\n* Fine for slow signals and simple jobs' },
        { title: 'Comparator chip', md: '* Open-collector output: a pull-up sets the output level\n* Switches in a microsecond or less\n* Outputs can be wired together\n* Not meant for linear amplification: no negative feedback' },
      ] },

      { type: 'text', md:
        '## Practical uses\n\n' +
        'A comparator watching a sensor makes an **alarm or a thermostat**; a Schmitt trigger after a slow or noisy signal makes a clean **square wave** for a counter or a microcontroller; two of them make a **window** monitor. The next example puts a temperature sensor on the + input.' },
      { type: 'figure', svg: alarmSvg(),
        caption: 'Over-temperature alarm. As the [[thermistor]] warms, its resistance falls and $V_T$ rises. When $V_T$ passes $V_{ref}$ the output goes high and the LED lights.' },
      { type: 'example', title: 'An over-temperature alarm',
        problem: 'An NTC thermistor of 10 kΩ at 25 °C (about 2.49 kΩ at 60 °C) sits at the top of a divider with a fixed 10 kΩ, across 12 V. The alarm should come on at 60 °C. Find $V_T$ at 25 °C and at 60 °C, and choose a reference divider $R_A$ (top) and $R_B$ = 10 kΩ (bottom) from the same 12 V.',
        steps: [
          'At 25 °C: $V_T$ = 12 × 10/(10 + 10) = **6.0 V**.',
          'At 60 °C: $V_T$ = 12 × 10/(10 + 2.49) = **9.6 V**.',
          'The reference must equal 9.6 V. A divider with the same bottom resistor matches exactly when its top resistor equals the thermistor’s value at 60 °C: $R_A$ = **2.49 kΩ** (a 1 % E96 value), or a trimmer set on the bench.',
          'Below 60 °C, $V_T$ < $V_{ref}$ and the output is low; above it, high. A 220 kΩ resistor from the output back to the + input adds about 0.1 V of hysteresis (about 1.5 °C here, where $V_T$ changes by about 0.07 V per degree), so the alarm does not flicker at the limit.',
        ],
        answer: '$V_T$ = 6.0 V at 25 °C and 9.6 V at 60 °C; $R_A$ = 2.49 kΩ.' },
      { type: 'callout', kind: 'safety', title: 'Sensors on line-powered equipment', md:
        'If the alarm watches a heater, a motor or a power supply, the thermistor may be bolted to something connected to the 120 V AC line. Use a sensor insulated for line voltage, keep the low-voltage comparator circuit separated from line-voltage wiring, and switch any line-powered load through a relay or optocoupler rated for it, never directly from the comparator. Never work on line-voltage wiring while it is plugged in.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'schmitt-trigger', height: 360 }, title: 'Build it: a Schmitt trigger',
        caption: 'The builder’s example is the **non-inverting** trigger of the worked example above ($R_1$ = 10 kΩ from the input, $R_2$ = 47 kΩ from the output, ±15 V supplies), driven by a 5 V peak, 1 kHz triangle wave. Its trip points are ±2.87 V, not the ±2.37 V of the inverting circuit on the bench earlier in this lesson. The output is a square wave of about ±13.5 V (27 V peak to peak). Click the source V1 and lower its amplitude to 2.8 V: the wave no longer reaches a trip point and the output stops switching. Put it back to 5 V and change R2 to 100 kΩ: the trip points close in to ±1.35 V and the edges move nearer to the zero crossings.' },

      { type: 'keypoints', items: [
        'Without negative feedback the op-amp’s huge gain makes the output go to $+V_{sat}$ when $V_+ > V_-$ and $-V_{sat}$ when $V_+ < V_-$: a comparator.',
        'A zero-crossing detector compares with 0 V; a divider or Zener sets any other reference.',
        'Noise near the threshold makes a plain comparator chatter.',
        'Positive feedback creates two trip points; the gap (hysteresis) must exceed the noise. Inverting Schmitt: trip points $\\pm V_{sat}R_1/(R_1 + R_2)$; non-inverting: $\\pm V_{sat}R_1/R_2$.',
        'A window comparator uses two comparators to tell whether an input lies between two limits.',
        'Zeners limit the output to about $\\pm(V_Z + 0.7)$ V.',
        'Comparator chips are fast and have open-collector outputs: add a pull-up to the logic supply; outputs can be wired together.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'An inverting Schmitt trigger has $R_1$ = 4.7 kΩ to ground and $R_2$ = 47 kΩ from the output, and its output saturates at ±12 V. What is its upper trip point?',
        answer: 1.091, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '4.7e3/(4.7e3+47e3)', label: 'Feedback fraction B', eng: false }, { expr: 'Ans*12', label: 'UTP = B × Vsat' }],
        explain: '$B$ = 4.7/(4.7 + 47) = 0.0909, so UTP = 0.0909 × 12 = **+1.09 V**.' },
      { type: 'mcq', q: 'What causes the output of a plain comparator to chatter?',
        choices: ['Too little gain in the op-amp', 'Noise carrying a slowly changing input back and forth across the threshold', 'Using a Zener reference', 'The output saturating'], answer: 1,
        explain: 'Near the threshold, noise makes the input cross it several times, and the comparator switches each time. Hysteresis cures it.' },
      { type: 'tf', q: 'A Schmitt trigger uses negative feedback to set its two thresholds.',
        answer: false, explain: 'It uses **positive** feedback: part of the output is fed back to the + input, which moves the threshold in the direction that reinforces the change.' },
      { type: 'multi', q: 'Which are typical of a dedicated comparator chip with an open-collector output? (Select all that apply.)',
        choices: ['It needs a pull-up resistor to produce a high level', 'It switches much faster than a general-purpose op-amp', 'Several outputs can be wired together on one pull-up', 'It is designed to be used with negative feedback as an amplifier'],
        answer: [0, 1, 2], explain: 'Comparator chips are not compensated for linear operation with negative feedback; they are built to switch fast between two states.' },
      { type: 'match', q: 'Match each circuit with what it does.',
        pairs: [['Zero-crossing detector', 'Switches each time the input passes 0 V'], ['Schmitt trigger', 'Two thresholds, so noise cannot cause chatter'], ['Window comparator', 'Tells whether the input lies between two limits'], ['Back-to-back Zeners at the output', 'Limits the output swing']],
        explain: 'All four are built from comparators; they differ in the reference, the feedback and what is added to the output.' },
      { type: 'numeric', q: 'A comparator’s reference comes from a divider across 12 V: 10 kΩ on top and 4.7 kΩ to ground. At what input voltage does it switch?',
        answer: 3.837, unit: 'V', tolerance: 0.02, calc: '12*4.7e3/(10e3+4.7e3)',
        explain: '$V_{ref}$ = 12 × 4.7/(10 + 4.7) = **3.84 V**.' },
      { type: 'order', q: 'An inverting Schmitt trigger starts with a low input and a high output. Put the events in order as the input rises and then falls again.',
        items: ['The threshold sits at the UTP while the output is high', 'The input rises past the UTP', 'The output switches low and the threshold moves to the LTP', 'The input must fall below the LTP', 'The output switches high again'],
        explain: 'Each switch moves the threshold away from the input, which is what stops noise from switching it straight back.' },
      { type: 'numeric', q: 'A Schmitt trigger has trip points of +1.5 V and −0.9 V. What is its hysteresis?',
        answer: 2.4, unit: 'V', tolerance: 0.02, calc: '1.5-(-0.9)',
        explain: 'Hysteresis = UTP − LTP = 1.5 − (−0.9) = **2.4 V**.' },
      { type: 'text', q: 'What word describes the gap between the upper and lower trip points of a Schmitt trigger?',
        answer: ['hysteresis', 'hysteresis voltage', 'hysteresis width', 'dead band', 'deadband'],
        explain: 'The gap is the **hysteresis**: the output depends on the input *and* on what it was doing before.' },
      { type: 'gen', exercise: 'schmitt-trip-points' },
      { type: 'numeric', q: 'A non-inverting Schmitt trigger has $R_1$ = 10 kΩ from the input and $R_2$ = 100 kΩ from the output. The − input is grounded and the output saturates at ±13.5 V. What is its upper trip point?',
        answer: 1.35, unit: 'V', tolerance: 0.02, calc: '13.5*10e3/100e3',
        explain: 'In the non-inverting circuit the trip points are $\\pm V_{sat}R_1/R_2$ = ±13.5 × 10/100, so UTP = **+1.35 V**. (The inverting circuit with the same resistors would give 13.5 × 10/110 = 1.23 V.)' },
    ],
  });
})();
