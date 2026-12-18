/* Op-amp circuits II — guided labs: the difference amplifier and its CMRR, the Schmitt trigger,
 * and the integrator / differentiator on a scope. */
(function () {
  'use strict';
  const SUB = 'op-amps';
  const near = (a, b, tol) => isFinite(a) && Math.abs(a - b) <= tol;
  // component values come off E-series lists, so compare them to a part in a million
  const same = (a, b) => isFinite(a) && Math.abs(a - b) <= Math.abs(b) * 1e-6;

  /* ================================================================ difference amplifier */
  /** Common-mode gain of the bench amplifier: R1 = R3 = 10 kΩ, R2 = 10 kΩ × gain, R4 = R2 × (1 + error). */
  const acm = (g, errPct) => {
    const r4 = g * (1 + errPct / 100);
    return (r4 / (1 + r4)) * (1 + g) - g;
  };
  const diffSet = (s, g, e) => s.gain === g && near(s.err, e, 0.05) && near(s.Vd, 0.1, 0.005);

  EL.lab({
    id: 'difference-amp-lab',
    subcategory: SUB,
    lesson: 'summing-difference',
    title: 'Difference amplifier: rejecting common-mode voltage and hum',
    level: 'intermediate',
    minutes: 25,
    intro:
      'A bridge sensor gives a small **difference** of 0.1 V riding on a large **common-mode** voltage, and the long leads pick up 60 Hz **hum** from the power line that appears equally on both wires. You build a four-resistor difference amplifier with a gain of 10 and check how well it keeps the difference and throws away everything the two inputs share.\n\nThen you spoil one resistor by a fraction of a percent, as a real 1 % part may be, and measure how quickly the common-mode rejection falls apart.',
    objectives: [
      'Measure the output of a difference amplifier for a known difference voltage',
      'Show that a matched amplifier ignores DC common-mode voltage and common-mode hum',
      'Measure the common-mode gain caused by a resistor error and plot it against the error',
      'Work out the CMRR in decibels and see how it depends on the gain',
      'Compare the input resistances of the two inputs',
    ],
    equipment: [
      'Op-amp on ±15 V supplies',
      'Resistors: $R_1 = R_3$ = 10 kΩ, $R_2 = R_4$ = 100 kΩ, plus a 2 kΩ trimmer in series with $R_4$ to set an error of up to 2 %',
      'Two-channel source for $V_1$ and $V_2$ with a common-mode DC level and a 60 Hz hum generator',
      'Oscilloscope and DC voltmeter on the output',
    ],
    sim: { id: 'difference-amp-bench', params: { Vd: 0.1, Vcm: 0, hum: 0, gain: 10, err: 0, coupling: 'dc' } },
    steps: [
      {
        title: 'The difference alone',
        md: 'Set the gain to **×10** with no resistor error, a difference $V_d$ = **0.1 V**, and no common-mode DC or hum ($V_{cm}$ = 0, hum = 0). Read the DC output and record it.',
        check: (s) => diffSet(s, 10, 0) && near(s.Vcm, 0, 0.05) && s.hum === 0,
        apply: { gain: 10, err: 0, Vd: 0.1, Vcm: 0, hum: 0, coupling: 'dc' },
        record: [{ key: 'v0', label: 'Output $V_{out}$', unit: 'V', expect: (s) => s.Vout, tolerance: 0.03 }],
        hint: 'With matched resistors, $V_{out} = (R_2/R_1)(V_2 - V_1)$ = 10 × 0.1 V.',
      },
      {
        title: 'Add a common-mode DC level',
        md: 'Now lift **both** inputs by the same amount: set $V_{cm}$ = **+5 V**, keeping $V_d$ = 0.1 V. In a bridge this is the half-supply level that both sensor wires sit at. Record the output again.',
        check: (s) => diffSet(s, 10, 0) && near(s.Vcm, 5, 0.05),
        apply: { gain: 10, err: 0, Vd: 0.1, Vcm: 5 },
        record: [{ key: 'v5', label: 'Output with $V_{cm}$ = 5 V', unit: 'V', expect: (s) => s.Vout, tolerance: 0.03 }],
        question: {
          type: 'mcq',
          q: 'Both inputs rose by 5 V. Why did the output not move?',
          choices: [
            'The amplifier responds only to $V_2 - V_1$, and a voltage added equally to both inputs cancels',
            'The op-amp output is saturated',
            'The 5 V is blocked by a coupling capacitor',
            'The common-mode voltage is too small to matter',
          ],
          answer: 0,
          explain: 'With $R_2/R_1 = R_4/R_3$, the gain from $V_2$ is exactly the negative of the gain from $V_1$. A common-mode voltage arrives at both and the two contributions cancel, so only the difference is amplified.',
        },
      },
      {
        title: 'Add hum on both wires',
        md: 'Turn the **60 Hz hum** up to **2 V peak**. It is the same on both wires, as interference picked up by a twisted pair would be. Look at the input traces and the output trace on the scope.',
        check: (s) => diffSet(s, 10, 0) && near(s.Vcm, 5, 0.05) && near(s.hum, 2, 0.05),
        apply: { gain: 10, err: 0, Vd: 0.1, Vcm: 5, hum: 2 },
        question: {
          type: 'mcq',
          q: 'The inputs swing by 4 V peak-to-peak. How much hum reaches the output of the matched amplifier?',
          choices: ['None: the output is a steady 1 V', 'About 4 V p-p', 'About 40 V p-p, so it clips', 'About 0.4 V p-p'],
          answer: 0,
          explain: 'Hum on both wires is just a common-mode voltage that changes with time, so it cancels like the DC level did. The output stays at a flat +1.0 V.',
        },
      },
      {
        title: 'Spoil one resistor by 1 %',
        md: 'Real resistors are not perfect. Set the **error in $R_4$** to **+1 %**, which a 1 % resistor is allowed to have. Keep $V_{cm}$ = 5 V and the hum at 2 V. Record the DC output, the common-mode gain $A_{cm}$ from the readout, and the hum now at the output in millivolts peak-to-peak. Switch CH3 to **AC** to see the hum clearly.',
        check: (s) => diffSet(s, 10, 1) && near(s.Vcm, 5, 0.05) && near(s.hum, 2, 0.05),
        apply: { gain: 10, err: 1, Vd: 0.1, Vcm: 5, hum: 2, coupling: 'ac' },
        record: [
          { key: 'e1', label: 'Error in $R_4$', unit: '%', expect: (s) => s.err, tolerance: 0.02 },
          { key: 'v1pc', label: 'Output $V_{out}$ (DC part)', unit: 'V', expect: (s) => s.Vout, tolerance: 0.02 },
          { key: 'a1', label: 'Common-mode gain $A_{cm}$ × 1000', unit: '', expect: (s) => s.Acm * 1000, tolerance: 0.05 },
          { key: 'hum1', label: 'Hum at the output', unit: 'mV', expect: (s) => s.ripplePP * 1000, tolerance: 0.05 },
        ],
        hint: 'The DC error is $A_{cm} \\times V_{cm}$ and the output hum is $A_{cm} \\times$ 4 V p-p.',
      },
      {
        title: 'Two more errors',
        md: 'Set the error to **+0.5 %** and record $A_{cm}$, then set it to **+2 %** and record $A_{cm}$ again. Multiply each readout by 1000, as before.',
        check: (s) => diffSet(s, 10, 2),
        apply: { gain: 10, err: 2, Vd: 0.1, Vcm: 5, hum: 2 },
        record: [
          { key: 'e05', label: 'First error', unit: '%', expect: () => 0.5, tolerance: 0.02 },
          { key: 'a05', label: '$A_{cm}$ × 1000 at the first error', unit: '', expect: () => acm(10, 0.5) * 1000, tolerance: 0.05 },
          { key: 'e2', label: 'Second error', unit: '%', expect: (s) => s.err, tolerance: 0.02 },
          { key: 'a2', label: '$A_{cm}$ × 1000 at the second error', unit: '', expect: (s) => s.Acm * 1000, tolerance: 0.05 },
        ],
        hint: 'Set +0.5 % first and note the readout, then move on to +2 %. The step is ticked once the slider is at +2 %.',
      },
      {
        title: 'Plot the common-mode gain',
        md: 'Your three readings, with the resistor error along the bottom. A straight line through the origin means $A_{cm}$ is proportional to the mismatch: a perfect match would give no common-mode gain at all.',
        plot: { x: ['e05', 'e1', 'e2'], y: ['a05', 'a1', 'a2'], xLabel: 'error in R_{4} (%)', yLabel: 'A_{cm} × 1000' },
        question: {
          type: 'numeric',
          q: 'From your readings, what is the CMRR at 1 % error, as a plain ratio $A_d/A_{cm}$ with $A_d$ = 10?',
          answer: 1110, unit: '', tolerance: 0.05,
          explain: '$A_{cm} \\approx$ 0.0090, so CMRR = 10/0.0090 ≈ **1110**, or 20 log 1110 ≈ 61 dB. The estimate $(1 + R_2/R_1)/\\delta$ = 11/0.01 = 1100 is close.',
        },
      },
      {
        title: 'Lower the gain',
        md: 'Keep the 1 % error but set the gain to **×1** (all four resistors 10 kΩ). Record the CMRR in decibels from the readout.',
        check: (s) => diffSet(s, 1, 1),
        apply: { gain: 1, err: 1, Vd: 0.1, Vcm: 5, hum: 2 },
        record: [{ key: 'cmrr1', label: 'CMRR at gain 1', unit: 'dB', expect: (s) => s.CMRRdB, tolerance: 0.03 }],
        question: {
          type: 'mcq',
          q: 'With the same 1 % error, the CMRR fell from about 61 dB at gain 10 to about 46 dB at gain 1. Why?',
          choices: [
            'The common-mode gain depends mainly on the mismatch, while the differential gain fell tenfold, so their ratio fell',
            'Lower-value resistors are always less accurate',
            'At gain 1 the op-amp saturates',
            'The hum frequency changed',
          ],
          answer: 0,
          explain: 'CMRR is roughly $(1 + R_2/R_1)/\\delta$. The mismatch δ sets $A_{cm}$ at roughly the same size, and dividing a smaller $A_d$ by it gives a smaller ratio. A difference amplifier that must reject a lot of common-mode voltage at low gain needs very well matched resistors.',
        },
      },
      {
        title: 'Input resistance of the two inputs',
        md: 'Go back to gain **×10** with no error. Read the input resistances from the footer of the schematic and record them in kilohms.',
        check: (s) => diffSet(s, 10, 0),
        apply: { gain: 10, err: 0, Vd: 0.1, Vcm: 5, hum: 2, coupling: 'dc' },
        record: [
          { key: 'rin1', label: 'Inverting input $R_{in1}$', unit: 'kΩ', expect: (s) => s.Rin1 / 1000, tolerance: 0.02 },
          { key: 'rin2', label: 'Non-inverting input $R_{in2}$', unit: 'kΩ', expect: (s) => s.Rin2 / 1000, tolerance: 0.02 },
        ],
        question: {
          type: 'mcq',
          q: 'The bridge arms are 10 kΩ each. What goes wrong if you connect them straight to these inputs?',
          choices: [
            'The two inputs load the bridge unequally, which upsets both the gain and the common-mode rejection',
            'Nothing: the op-amp inputs draw no current',
            'The output can no longer reach saturation',
            'The bridge supply is shorted out',
          ],
          answer: 0,
          explain: 'Each input draws current through its resistors, and the two inputs present different resistances (10 kΩ against 110 kΩ). The bridge’s own 10 kΩ arms then add to $R_1$ and $R_3$ unequally and spoil the match. Buffering both inputs with followers, as an instrumentation amplifier does, removes the problem.',
        },
      },
    ],
    conclusion:
      'With matched resistors and a gain of 10, the amplifier turned 0.1 V of difference into 1.0 V and ignored both the 5 V common-mode level and 4 V p-p of hum on both wires. A 1 % error in one resistor gave a common-mode gain of about 0.009: the output moved by 45 mV and picked up about 36 mV p-p of hum, a CMRR of about 1100 (61 dB). The common-mode gain grew in proportion to the error, and at gain 1 the same error gave only about 46 dB. The two inputs also load the source unequally (10 kΩ and 110 kΩ). Precision difference amplifiers therefore use laser-trimmed resistor networks, and an instrumentation amplifier adds two buffers in front.',
  });

  /* ================================================================ Schmitt trigger */
  const invSet = (s, r2) => s.circuit === 'inv' && same(s.R1, 10000) && same(s.R2, r2) && s.limit === 'rails' && Math.abs(s.Vref) < 0.03;

  EL.lab({
    id: 'schmitt-trigger-lab',
    subcategory: SUB,
    lesson: 'comparators',
    title: 'Schmitt trigger: curing chatter with hysteresis',
    level: 'intermediate',
    minutes: 30,
    intro:
      'A slow sine with a little noise on it is fed to a plain op-amp **comparator**, and the output **chatters** at every crossing. You then add positive feedback to make an **inverting Schmitt trigger**, measure its two **trip points** both from the readouts and by turning a DC knob slowly, and find how the hysteresis depends on the feedback resistor. Finally you see what happens when the hysteresis is smaller than the noise, what a reference voltage does, and how Zener diodes on the output change the thresholds.',
    objectives: [
      'Show that noise makes a plain comparator switch several times at each crossing',
      'Measure the upper and lower trip points of an inverting Schmitt trigger and compare them with $\\pm B V_{sat}$',
      'Plot the hysteresis against the feedback fraction $B$',
      'Choose a hysteresis that is larger than the peak-to-peak noise',
      'Predict how a reference voltage and output limiting move the trip points',
    ],
    equipment: [
      'Op-amp on ±15 V supplies (output saturates at about ±13.5 V)',
      'Resistors: $R_1$ = 10 kΩ, $R_2$ = 22 kΩ, 47 kΩ, 100 kΩ and 1 MΩ',
      'Function generator: 5 V peak sine with added noise; a DC source on a knob',
      'Two-channel oscilloscope',
      'Two 4.7 V Zener diodes for output limiting',
    ],
    sim: { id: 'schmitt-trigger-scope', params: { circuit: 'comp', R1: 10000, R2: 47000, Vref: 0, input: 'sine', amp: 5, noise: 0.4, limit: 'rails', zoom: false } },
    steps: [
      {
        title: 'A plain comparator on a noisy sine',
        md: 'The circuit is a **comparator** with its reference at 0 V, fed with a 5 V peak sine that has **0.4 V of noise** on it. Turn on **Zoom on the crossing** to spread one zero crossing across the screen. Watch the **Output edges per cycle** readout: a clean square wave would have exactly 2.',
        check: (s) => s.circuit === 'comp' && s.input === 'sine' && s.noise >= 0.2 && s.zoom && s.chatter,
        latch: true,
        apply: { circuit: 'comp', input: 'sine', amp: 5, noise: 0.4, Vref: 0, limit: 'rails', zoom: true },
        okText: 'Chatter: more than two edges per cycle.',
        question: {
          type: 'mcq',
          q: 'Why does the output switch several times at each crossing?',
          choices: [
            'Near 0 V the noise carries the input back and forth across the threshold, and the comparator follows every crossing',
            'The op-amp is too slow',
            'The sine wave is too large',
            'The comparator has too much hysteresis',
          ],
          answer: 0,
          explain: 'With a single threshold, any wiggle that crosses it switches the output. Near the crossing the slowly moving sine spends long enough close to 0 V for the noise to cross it several times.',
        },
      },
      {
        title: 'Take the noise away',
        md: 'Set the **noise** to **0 V** and check that the comparator now gives a clean square wave with 2 edges per cycle. The fault was the noise, not the comparator.',
        check: (s) => s.circuit === 'comp' && s.input === 'sine' && s.noise === 0 && s.edgesPerCycle === 2,
        apply: { circuit: 'comp', input: 'sine', noise: 0 },
      },
      {
        title: 'Build an inverting Schmitt trigger',
        md: 'Put the noise back to **0.4 V**, turn the zoom off and choose **Inverting Schmitt**, with $R_1$ = **10 kΩ** from the + input to ground and $R_2$ = **47 kΩ** from the output to the + input. The output now changes only twice per cycle. Record the two trip points and the hysteresis from the readouts.',
        check: (s) => invSet(s, 47000) && s.input === 'sine' && s.noise >= 0.3 && s.edgesPerCycle === 2,
        apply: { circuit: 'inv', R1: 10000, R2: 47000, Vref: 0, limit: 'rails', input: 'sine', amp: 5, noise: 0.4, zoom: false },
        record: [
          { key: 'utp', label: 'Upper trip point UTP', unit: 'V', expect: (s) => s.UTP, tolerance: 0.02 },
          { key: 'ltp', label: 'Lower trip point LTP', unit: 'V', expect: (s) => s.LTP, tolerance: 0.02 },
          { key: 'h47', label: 'Hysteresis UTP − LTP', unit: 'V', expect: (s) => s.hyst, tolerance: 0.02 },
        ],
      },
      {
        title: 'Check with the formula',
        md: 'The + input sees a fraction $B = R_1/(R_1 + R_2)$ of the output. Work out $B$ for 10 kΩ and 47 kΩ and record it. Then check that $B \\times$ 13.5 V gives your UTP.',
        record: [{ key: 'b47', label: 'Feedback fraction $B$', unit: '', expect: () => 10 / 57, tolerance: 0.02 }],
        question: {
          type: 'numeric',
          q: 'Using your value of $B$, what hysteresis $V_H = 2 B V_{sat}$ do you predict, with $V_{sat}$ = 13.5 V?',
          answer: 4.737, unit: 'V', tolerance: 0.03,
          explain: '$B$ = 10/57 = 0.1754, so $V_H$ = 2 × 0.1754 × 13.5 = **4.74 V**, matching UTP − LTP on the readouts.',
        },
      },
      {
        title: 'Find the trip points by hand',
        md: 'Switch the input to **DC knob**. Start at **−5 V** and turn the knob slowly up to **+4 V**: the output (shown in the readout) switches from high to low at one voltage. Note it. Then turn back down to **−4 V** and note where it switches back. Record both.',
        check: (s) => invSet(s, 47000) && s.input === 'dc' && s.tripUp != null && s.tripDown != null,
        apply: { circuit: 'inv', R1: 10000, R2: 47000, Vref: 0, limit: 'rails', input: 'dc', Vin: [-5, 4, -4] },
        record: [
          { key: 'up', label: 'Switching point going up', unit: 'V', expect: (s) => s.tripUp, tolerance: 0.03 },
          { key: 'down', label: 'Switching point going down', unit: 'V', expect: (s) => s.tripDown, tolerance: 0.03 },
        ],
        hint: 'The readout **Output / last switch** shows where the output last changed. If you overshoot, go back below −3 V and come up again.',
        question: {
          type: 'mcq',
          q: 'Set the knob to 0 V. Is the output high or low?',
          choices: [
            'It depends on where the input came from: high if it came up from below the LTP, low if it came down from above the UTP',
            'Always high',
            'Always low',
            'Zero, halfway between the rails',
          ],
          answer: 0,
          explain: 'Between the trip points the Schmitt trigger has two stable states and keeps the one it was last in. That memory is the hysteresis.',
        },
      },
      {
        title: 'A smaller feedback resistor',
        md: 'Back to the **noisy sine**. Change $R_2$ to **22 kΩ** and record the feedback fraction $B$ and the hysteresis.',
        check: (s) => invSet(s, 22000) && s.input === 'sine',
        apply: { circuit: 'inv', R1: 10000, R2: 22000, Vref: 0, limit: 'rails', input: 'sine', amp: 5, noise: 0.4, zoom: false },
        record: [
          { key: 'b22', label: 'Feedback fraction $B$', unit: '', expect: (s) => s.beta, tolerance: 0.02 },
          { key: 'h22', label: 'Hysteresis', unit: 'V', expect: (s) => s.hyst, tolerance: 0.02 },
        ],
      },
      {
        title: 'A larger feedback resistor',
        md: 'Now change $R_2$ to **100 kΩ** and record $B$ and the hysteresis again.',
        check: (s) => invSet(s, 100000) && s.input === 'sine',
        apply: { circuit: 'inv', R1: 10000, R2: 100000, Vref: 0, limit: 'rails', input: 'sine', amp: 5, noise: 0.4, zoom: false },
        record: [
          { key: 'b100', label: 'Feedback fraction $B$', unit: '', expect: (s) => s.beta, tolerance: 0.02 },
          { key: 'h100', label: 'Hysteresis', unit: 'V', expect: (s) => s.hyst, tolerance: 0.02 },
        ],
      },
      {
        title: 'Plot hysteresis against B',
        md: 'Your three resistor settings. The points fall on a straight line through the origin, as $V_H = 2 B V_{sat}$ says. The dashed line is the best fit through the origin.',
        plot: { x: ['b22', 'b47', 'b100'], y: ['h22', 'h47', 'h100'], xLabel: 'B', yLabel: 'V_{H} (V)' },
        question: {
          type: 'numeric',
          q: 'What is the slope of the line, in volts?',
          answer: 27, unit: 'V', tolerance: 0.03,
          explain: 'The slope is $2V_{sat}$ = 2 × 13.5 V = **27 V**: the full swing of the output from one rail to the other.',
        },
      },
      {
        title: 'Too little hysteresis',
        md: 'Set $R_2$ to **1 MΩ**, so $B$ is only about 0.01. Turn on **Zoom on the crossing** and watch the edges-per-cycle readout over a few sweeps.',
        check: (s) => invSet(s, 1000000) && s.input === 'sine' && s.noise >= 0.3 && s.chatter,
        latch: true,
        apply: { circuit: 'inv', R1: 10000, R2: 1000000, Vref: 0, limit: 'rails', input: 'sine', amp: 5, noise: 0.4, zoom: true },
        okText: 'The output chatters again.',
        question: {
          type: 'mcq',
          q: 'The hysteresis is now about 0.27 V and the noise is 0.4 V peak (0.8 V peak-to-peak). Which rule should you use when you design a Schmitt trigger?',
          choices: [
            'Make the hysteresis larger than the peak-to-peak noise, with some margin',
            'Make the hysteresis as small as possible',
            'Make the hysteresis equal to the signal amplitude',
            'Hysteresis does not depend on the resistors',
          ],
          answer: 0,
          explain: 'If the noise can swing the input by more than $V_H$, it can carry the input across both trip points and the output switches back. Here 0.27 V is less than 0.8 V p-p, so chatter returns. Too much hysteresis has its own cost: the output switches later, and a small signal may never reach the trip points.',
        },
      },
      {
        title: 'Move the window with a reference',
        md: 'Set $R_2$ back to **47 kΩ**, zoom off, and connect a reference of **+2 V** to the bottom of $R_1$ (**Reference $V_{ref}$**). Record the new trip points.',
        check: (s) => s.circuit === 'inv' && same(s.R1, 10000) && same(s.R2, 47000) && s.limit === 'rails' && near(s.Vref, 2, 0.03) && s.input === 'sine',
        apply: { circuit: 'inv', R1: 10000, R2: 47000, Vref: 2, limit: 'rails', input: 'sine', amp: 5, noise: 0.4, zoom: false },
        record: [
          { key: 'utpR', label: 'UTP with the reference', unit: 'V', expect: (s) => s.UTP, tolerance: 0.02 },
          { key: 'ltpR', label: 'LTP with the reference', unit: 'V', expect: (s) => s.LTP, tolerance: 0.03 },
        ],
        question: {
          type: 'mcq',
          q: 'Compare with your earlier ±2.37 V. What did the reference do?',
          choices: [
            'It moved both trip points up by $V_{ref}(1 - B)$ ≈ 1.65 V, leaving the hysteresis the same',
            'It moved the trip points apart, so the hysteresis grew',
            'It moved both trip points up by exactly 2 V',
            'It had no effect',
          ],
          answer: 0,
          explain: 'The reference adds $V_{ref} R_2/(R_1 + R_2) = V_{ref}(1 - B)$ = 2 × 0.825 = 1.65 V to the + input in both states, so the center moves from 0 V to 1.65 V. UTP − LTP is still 4.74 V.',
        },
      },
      {
        title: 'Limit the output with Zener diodes',
        md: 'Set the reference back to **0 V** and choose **Output: Zener-limited**. The output now swings to about ±5.4 V instead of ±13.5 V. Record the new UTP.',
        check: (s) => s.circuit === 'inv' && same(s.R1, 10000) && same(s.R2, 47000) && s.limit === 'zener' && Math.abs(s.Vref) < 0.03,
        apply: { circuit: 'inv', R1: 10000, R2: 47000, Vref: 0, limit: 'zener', input: 'sine', amp: 5, noise: 0.4, zoom: false },
        record: [{ key: 'utpZ', label: 'UTP with Zener limiting', unit: 'V', expect: (s) => s.UTP, tolerance: 0.02 }],
        question: {
          type: 'mcq',
          q: 'Why did the trip points shrink?',
          choices: [
            'They are a fraction $B$ of the output level, and the output level is now about 5.4 V instead of 13.5 V',
            'The Zener diodes add a second reference',
            'The Zener diodes reduce the input voltage',
            'The feedback fraction $B$ changed',
          ],
          answer: 0,
          explain: 'UTP = $B V_{out(high)}$ = 0.1754 × 5.4 V = 0.95 V. Limiting the output also makes the trip points independent of the supply voltage, which drifts more than a Zener does.',
        },
      },
    ],
    conclusion:
      'A plain comparator turned 0.4 V of noise into a burst of edges at every crossing. Positive feedback through $R_2$ = 47 kΩ and $R_1$ = 10 kΩ gave trip points of ±2.37 V, a hysteresis of 4.74 V, and a clean output, and turning a DC knob slowly up and down found the same two points. The hysteresis followed $V_H = 2BV_{sat}$, a straight line of slope 27 V. With $R_2$ = 1 MΩ the hysteresis (0.27 V) fell below the noise (0.8 V p-p) and the chatter came back. A reference shifted both trip points by $V_{ref}(1-B)$ without changing their spacing, and Zener limiting shrank them in proportion to the output level.',
  });

  /* ================================================================ integrator and differentiator */
  const intBase = (s) => s.mode === 'int' && s.wave === 'square' && near(s.amp, 1, 0.01) && near(s.offset, 0, 0.001) && s.rf === 'none' && !s.noise;
  const settled = (s) => s.periods >= 2;

  EL.lab({
    id: 'integrator-lab',
    subcategory: SUB,
    lesson: 'integrator-differentiator',
    title: 'Integrator and differentiator on the scope',
    level: 'intermediate',
    minutes: 30,
    intro:
      'You drive an op-amp **integrator** with a 1 kHz square wave and measure the **ramps** at its output. Changing $R$ and the frequency shows how the slope and the amplitude depend on $R C$. A tiny DC offset then shows why a practical integrator needs a **leak resistor**. Finally you swap $R$ and $C$ to make a **differentiator**, feed it a triangle wave, and see why it needs a **series resistor** to tame noise.',
    objectives: [
      'Measure the ramp rate of an integrator and compare it with $V_{in}/(R C)$',
      'Plot the ramp rate against $1/(R C)$',
      'Show that a small DC offset drives an integrator into saturation and that a resistor across $C$ prevents it',
      'Measure the square-wave output of a differentiator fed with a triangle wave',
      'Show how a series input resistor reduces the high-frequency noise of a differentiator',
    ],
    equipment: [
      'Op-amp on ±15 V supplies',
      'Resistors 4.7 kΩ, 10 kΩ and 22 kΩ; capacitors 10 nF and 100 nF',
      'Leak resistors 100 kΩ and 1 MΩ; series resistors 470 Ω and 4.7 kΩ',
      'Function generator (50 Ω output) with square, triangle and sine waves and a DC offset control',
      'Two-channel oscilloscope',
    ],
    sim: { id: 'integrator-differentiator-scope', params: { mode: 'int', wave: 'square', amp: 1, f: 1000, R: 10000, C: 1e-7, rf: 'none', offset: 0, rs: 'none', noise: false, ch2: 'auto' } },
    steps: [
      {
        title: 'Square in, triangle out',
        md: 'The integrator has $R$ = **10 kΩ** and $C$ = **100 nF**, and the generator gives a **1 V peak, 1 kHz square wave**. While the input sits at +1 V, a constant current of 1 V / 10 kΩ = 0.1 mA charges $C$, so the output ramps down in a straight line; at −1 V it ramps back up. Record the ramp rate from the readout and the output peak-to-peak voltage.',
        check: (s) => intBase(s) && same(s.f, 1000) && same(s.R, 10000) && same(s.C, 1e-7) && settled(s) && !s.saturated,
        apply: { mode: 'int', wave: 'square', amp: 1, f: 1000, R: 10000, C: 1e-7, rf: 'none', offset: 0, rs: 'none', noise: false, ch2: 'auto' },
        record: [
          { key: 'k10', label: 'Ramp rate (size)', unit: 'V/s', expect: (s) => s.slopeAbs, tolerance: 0.04 },
          { key: 'pp1k', label: 'Output peak-to-peak', unit: 'V', expect: (s) => s.outPP, tolerance: 0.04 },
        ],
        hint: 'The readout shows a negative rate while the input is positive: the integrator is inverting. Record the size, about 1000 V/s (1 V/ms).',
      },
      {
        title: 'Predict the amplitude',
        md: 'Each ramp lasts half a period. The output therefore changes by the ramp rate times $T/2$ between its peaks.',
        record: [{ key: 'ir10', label: '$1/(R C)$ for 10 kΩ and 100 nF', unit: 's⁻¹', expect: (s) => 1 / (10000 * 1e-7), tolerance: 0.02 }],
        question: {
          type: 'numeric',
          q: 'Using $V_{pp} = \\dfrac{V_p}{R C} \\cdot \\dfrac{T}{2}$, predict the output peak-to-peak for 1 V peak at 1 kHz.',
          answer: 0.5, unit: 'V', tolerance: 0.03,
          explain: '1 V / 1 ms = 1000 V/s, for $T/2$ = 0.5 ms: **0.5 V** p-p, as measured.',
        },
      },
      {
        title: 'A smaller resistor',
        md: 'Change $R$ to **4.7 kΩ**. The charging current rises, so the ramps get steeper. Record $1/(R C)$ and the measured ramp rate.',
        check: (s) => intBase(s) && same(s.f, 1000) && same(s.R, 4700) && same(s.C, 1e-7) && settled(s) && !s.saturated,
        apply: { mode: 'int', wave: 'square', amp: 1, f: 1000, R: 4700, C: 1e-7, rf: 'none', offset: 0, noise: false },
        record: [
          { key: 'ir4', label: '$1/(R C)$', unit: 's⁻¹', expect: (s) => s.invRC, tolerance: 0.02 },
          { key: 'k4', label: 'Ramp rate (size)', unit: 'V/s', expect: (s) => s.slopeAbs, tolerance: 0.04 },
        ],
      },
      {
        title: 'A larger resistor',
        md: 'Change $R$ to **22 kΩ** and record $1/(R C)$ and the ramp rate again.',
        check: (s) => intBase(s) && same(s.f, 1000) && same(s.R, 22000) && same(s.C, 1e-7) && settled(s) && !s.saturated,
        apply: { mode: 'int', wave: 'square', amp: 1, f: 1000, R: 22000, C: 1e-7, rf: 'none', offset: 0, noise: false },
        record: [
          { key: 'ir22', label: '$1/(R C)$', unit: 's⁻¹', expect: (s) => s.invRC, tolerance: 0.02 },
          { key: 'k22', label: 'Ramp rate (size)', unit: 'V/s', expect: (s) => s.slopeAbs, tolerance: 0.04 },
        ],
      },
      {
        title: 'Plot the ramp rate',
        md: 'Ramp rate against $1/(R C)$ for your three resistors. The points lie on a straight line through the origin.',
        plot: { x: ['ir22', 'ir10', 'ir4'], y: ['k22', 'k10', 'k4'], xLabel: '1/(RC) (1/s)', yLabel: 'ramp rate (V/s)' },
        question: {
          type: 'numeric',
          q: 'What is the slope of this line, in volts?',
          answer: 1, unit: 'V', tolerance: 0.04,
          explain: 'Ramp rate = $V_{in} \\times 1/(R C)$, so the slope is the input level, **1 V**.',
        },
      },
      {
        title: 'Lower the frequency',
        md: 'Set $R$ back to **10 kΩ** and lower the frequency to **100 Hz**. Set **CH2 scale** to **5 V/div fixed** so the size change is easy to see. Record the output peak-to-peak.',
        check: (s) => intBase(s) && same(s.f, 100) && same(s.R, 10000) && same(s.C, 1e-7) && settled(s) && !s.saturated,
        apply: { mode: 'int', wave: 'square', amp: 1, f: 100, R: 10000, C: 1e-7, rf: 'none', offset: 0, noise: false, ch2: 'fixed' },
        record: [{ key: 'pp100', label: 'Output peak-to-peak at 100 Hz', unit: 'V', expect: (s) => s.outPP, tolerance: 0.04 }],
        question: {
          type: 'mcq',
          q: 'The frequency fell tenfold and the output grew tenfold. What would happen at 10 Hz?',
          choices: [
            'The output would try to swing 50 V p-p, so it would clip at the ±13.5 V rails',
            'The output would grow to 50 V p-p',
            'The output would stay at 5 V p-p',
            'The output would fall to 0.5 V p-p',
          ],
          answer: 0,
          explain: 'Each ramp now lasts 50 ms, and 1000 V/s × 50 ms = 50 V. The op-amp cannot go past its saturation levels, so the triangle would be flattened at the rails. An integrator’s gain rises without limit as the frequency falls.',
        },
      },
      {
        title: 'A small DC offset',
        md: 'Give the generator a **DC offset** of **+50 mV**, about what a cheap generator or a careless coupling might add. Watch the output mean over a few seconds.',
        check: (s) => s.mode === 'int' && s.offset >= 0.02 && s.rf === 'none' && s.saturated,
        latch: true,
        apply: { mode: 'int', wave: 'square', amp: 1, f: 100, R: 10000, C: 1e-7, rf: 'none', offset: 0.05, noise: false, ch2: 'fixed' },
        okText: 'The output has drifted into saturation.',
        question: {
          type: 'mcq',
          q: 'The square wave itself averages to zero. Why does the output end up stuck at a rail?',
          choices: [
            'The 50 mV offset is integrated too: it adds charge to $C$ every period and never takes it away',
            'The offset makes the square wave too large',
            'The capacitor leaks',
            'The op-amp oscillates',
          ],
          answer: 0,
          explain: 'An integrator has unlimited gain at DC. 50 mV / 1 ms = 50 V/s of drift reaches the rail in about 0.3 s. The op-amp’s own input offset voltage does the same thing on a real bench even with a perfect generator.',
        },
      },
      {
        title: 'Add a leak resistor',
        md: 'Put a **100 kΩ** resistor $R_f$ across $C$ (**Leak resistor $R_f$**). Keep the 50 mV offset. Record the output mean once it has settled, and the lower limit $f_L$ shown on the Bode plot.',
        // settled once the mean sits at the DC gain −R_f/R times the offset
        check: (s) => s.mode === 'int' && s.offset >= 0.02 && s.rf === '100k' && !s.saturated && settled(s) && near(s.outMean, (-s.offset * 1e5) / s.R, 0.04),
        apply: { mode: 'int', wave: 'square', amp: 1, f: 100, R: 10000, C: 1e-7, rf: '100k', offset: 0.05, noise: false, ch2: 'fixed' },
        record: [
          { key: 'mean', label: 'Output mean', unit: 'V', expect: (s) => s.outMean, tolerance: 0.08 },
          { key: 'fl', label: 'Lower limit $f_L = 1/(2\\pi R_f C)$', unit: 'Hz', expect: (s) => s.fL, tolerance: 0.03 },
        ],
        question: {
          type: 'mcq',
          q: 'The mean settles at about −0.5 V. Where does that number come from?',
          choices: [
            'At DC the circuit is an inverting amplifier of gain $-R_f/R$ = −10, and −10 × 50 mV = −0.5 V',
            'It is the capacitor’s leakage voltage',
            'It is half the square wave amplitude',
            'It is the op-amp offset voltage',
          ],
          answer: 0,
          explain: 'For DC the capacitor is an open circuit, leaving $R_f$ and $R$ as an inverting amplifier. The offset is amplified by 10 instead of without limit. The price: well below $f_L$ ≈ 16 Hz the circuit no longer integrates.',
        },
      },
      {
        title: 'Swap R and C: a differentiator',
        md: 'Choose **Differentiator**, a **triangle** wave of **1 V peak at 1 kHz**, $R$ = **10 kΩ**, $C$ = **10 nF**, no offset and no noise. The triangle rises at 4 V/ms and falls at 4 V/ms, so the capacitor current is constant on each slope and the output is a square wave. Record the size of its level.',
        check: (s) => s.mode === 'diff' && s.wave === 'triangle' && near(s.amp, 1, 0.01) && same(s.f, 1000) && same(s.R, 10000) && same(s.C, 1e-8) && s.rs === 'none' && !s.noise && near(s.offset, 0, 0.001) && settled(s),
        apply: { mode: 'diff', wave: 'triangle', amp: 1, f: 1000, R: 10000, C: 1e-8, rf: 'none', rs: 'none', offset: 0, noise: false, ch2: 'auto' },
        record: [{ key: 'lev', label: 'Output level (size)', unit: 'V', expect: (s) => s.levelAbs, tolerance: 0.04 }],
        hint: '$V_{out} = -R C \\, \\dfrac{dV_{in}}{dt}$ = 10 kΩ × 10 nF × 4000 V/s = 0.4 V.',
      },
      {
        title: 'Add noise',
        md: 'Turn on **Add noise**: just 3 % of the amplitude, far above the signal frequency. Look at the output.',
        check: (s) => s.mode === 'diff' && s.noise && s.rs === 'none',
        apply: { mode: 'diff', wave: 'triangle', amp: 1, f: 1000, R: 10000, C: 1e-8, rs: 'none', noise: true },
        question: {
          type: 'mcq',
          q: 'The noise is only 3 % on the input, but the output is buried in it. Why?',
          choices: [
            'A differentiator’s gain rises in proportion to frequency, so fast noise is amplified far more than the slow signal',
            'The noise adds to the DC offset',
            'The differentiator saturates',
            'The capacitor generates noise',
          ],
          answer: 0,
          explain: 'The gain is $2\\pi f R C$. Noise at 30 to 90 times the signal frequency gets 30 to 90 times more gain than the signal, so a few percent of noise in becomes most of the output.',
        },
      },
      {
        title: 'Add a series resistor',
        md: 'Put a **4.7 kΩ** resistor $R_s$ in series with $C$. Record the output level of the square wave and the upper limit $f_H$ from the Bode plot.',
        check: (s) => s.mode === 'diff' && s.wave === 'triangle' && s.noise && s.rs === '4.7k' && same(s.C, 1e-8) && same(s.R, 10000) && settled(s),
        apply: { mode: 'diff', wave: 'triangle', amp: 1, f: 1000, R: 10000, C: 1e-8, rs: '4.7k', noise: true },
        record: [
          { key: 'levRs', label: 'Output level (size)', unit: 'V', expect: (s) => s.levelAbs, tolerance: 0.06 },
          { key: 'fh', label: 'Upper limit $f_H$', unit: 'Hz', expect: (s) => s.fH, tolerance: 0.03 },
        ],
        question: {
          type: 'mcq',
          q: 'What did $R_s$ do?',
          choices: [
            'Above $f_H = 1/(2\\pi R_s C)$ the gain stops rising, so the fast noise is no longer amplified more than the signal',
            'It removed the triangle wave',
            'It doubled the gain at 1 kHz',
            'It turned the circuit into an integrator at all frequencies',
          ],
          answer: 0,
          explain: 'At high frequency $C$ is almost a short, and the gain levels off at $R/R_s$ ≈ 2. The 1 kHz signal is well below $f_H$ ≈ 3.4 kHz, so it is still differentiated, with slightly rounded corners.',
        },
      },
    ],
    conclusion:
      'A 1 V square wave into a 10 kΩ / 100 nF integrator gave straight ramps of 1000 V/s and a 0.5 V p-p triangle. The ramp rate followed $V_{in}/(R C)$: a straight line of slope 1 V against $1/(R C)$. Dropping the frequency to 100 Hz made the output ten times larger, because an integrator’s gain rises as frequency falls. For the same reason a 50 mV offset drove it to the rail within a fraction of a second, and a 100 kΩ leak resistor fixed that, leaving a −0.5 V offset and an integrator that works only above about 16 Hz. Swapping $R$ and $C$ gave a differentiator that turned a 4 V/ms triangle into a ±0.4 V square wave. Its gain rises with frequency, so 3 % of noise swamped the output until a 4.7 kΩ series resistor capped the gain above about 3.4 kHz.',
  });
})();
