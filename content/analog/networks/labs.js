/* Network analysis (DC) — guided labs: measuring a Thevenin equivalent, and a Wheatstone bridge. */
(function () {
  'use strict';
  const SUB = 'dc-circuits';
  const near = (a, b, rel) => Math.abs(a - b) <= Math.abs(b) * (rel || 0.005);

  /* ------------------------------------------------------------------ Thevenin black box */
  const onBox2 = (fn) => (s, d) => s.box === 2 && fn(s, d);
  const loadStep = (RL, key, label) => ({
    title: 'Load: ' + label,
    md: 'Choose **Load** across A–B and set $R_L$ = **' + label + '**. Record the load current the box delivers, in milliamperes.',
    check: onBox2((s) => s.meter === 'load' && near(s.RL, RL)),
    apply: { meter: 'load', RL },
    record: [{ key, label: 'Measured $I_L$ with ' + label, unit: 'mA', expect: (s) => s.IL * 1000, tolerance: 0.01 }],
    hint: 'The $I_L$ (box) readout under the bench shows the current.',
  });

  EL.lab({
    id: 'thevenin-lab',
    subcategory: SUB,
    lesson: 'thevenin-norton',
    title: 'Measuring a Thevenin equivalent',
    level: 'intermediate',
    minutes: 25,
    intro:
      'You are handed a sealed box with two terminals. Inside is a network of resistors and sources, but you are not allowed to look. With only a voltmeter, an ammeter and a few load resistors you will measure its **Thevenin equivalent**, use it to **predict** the current in three different loads, and then check the predictions against the box. Finally you open the box and confirm $R_{TH}$ from the components.',
    objectives: [
      'Measure the open-circuit voltage and the short-circuit current of an unknown network',
      'Calculate $R_{TH} = V_{oc}/I_{sc}$ and build an equivalent circuit that matches the box',
      'Predict load currents from $V_{TH}$ and $R_{TH}$ and verify them by measurement',
      'Convert the result to a Norton equivalent',
    ],
    equipment: [
      'Sealed network (box 2) with terminals A and B',
      'Ideal voltmeter and ammeter',
      'Load resistors: 1 kΩ, 2.2 kΩ, 10 kΩ',
      'Adjustable reference source and resistor to build the equivalent',
    ],
    sim: { id: 'thevenin-box', params: { box: 2, hidden: true, meter: 'open' } },
    steps: [
      {
        title: 'Set up the bench',
        md: 'Select **Box 2** and make sure **Show inside** is **off** — you are working blind. Leave the terminals open for now.',
        check: (s) => s.box === 2 && s.hidden,
        apply: { box: 2, hidden: true, meter: 'open' },
        hint: 'Use the **Network** menu and the **Show inside** switch.',
      },
      {
        title: 'Open-circuit voltage',
        md: 'Connect the **Voltmeter** across A–B. An ideal voltmeter draws no current, so it reads the open-circuit voltage $V_{oc}$ — which is $V_{TH}$. Record it.',
        check: onBox2((s) => s.meter === 'volt'),
        apply: { meter: 'volt' },
        record: [{ key: 'Voc', label: 'Open-circuit voltage $V_{oc}$', unit: 'V', expect: (s) => s.Voc, tolerance: 0.01 }],
      },
      {
        title: 'Short-circuit current',
        md: 'Now connect the **Ammeter** across A–B. An ideal ammeter is a short circuit, so it reads $I_{sc}$. Record it in milliamperes.\n\nOn a real bench, do this only with a source that can safely be shorted — through a current-limited meter range, never across a battery or a line-powered supply.',
        check: onBox2((s) => s.meter === 'amp'),
        apply: { meter: 'amp' },
        record: [{ key: 'Isc', label: 'Short-circuit current $I_{sc}$', unit: 'mA', expect: (s) => s.Isc * 1000, tolerance: 0.01 }],
      },
      {
        title: 'Calculate the Thevenin resistance',
        md: 'Divide your two readings: $R_{TH} = V_{oc}/I_{sc}$. Volts divided by milliamperes gives kilohms.',
        record: [{ key: 'Rth', label: '$R_{TH}$', unit: 'kΩ', expect: (s, d) => d.Voc / d.Isc, tolerance: 0.01 }],
        question: {
          type: 'mcq',
          q: 'Suppose you could not short the terminals. Which load would make the terminal voltage exactly $V_{oc}/2$?',
          choices: ['$R_L = R_{TH}/2$', '$R_L = R_{TH}$', '$R_L = 2R_{TH}$', 'Any load: it is always half'],
          answer: 1,
          explain: 'With $R_L = R_{TH}$ the load and the internal resistance form an equal divider, so half of $V_{TH}$ appears at the terminals. That is the bench method for $R_{TH}$ without a short circuit.',
        },
      },
      {
        title: 'Build the equivalent',
        md: 'Set **Your $V_{TH}$** to your measured $V_{oc}$ and **Your $R_{TH}$** to the $R_{TH}$ you calculated. The lower circuit is now your Thevenin model of the box. With the ammeter still connected, both circuits should read the same short-circuit current.',
        check: onBox2((s) => s.match),
        apply: { VTH: 10.31, RTH: 2030 },
        hint: 'Both values must be within 1 % of the box’s true values. $R_{TH}$ moves in 5 Ω steps.',
      },
      {
        title: 'Predict three load currents',
        md: 'Before connecting any load, use your model: $I_L = V_{TH}/(R_{TH} + R_L)$. Record your predictions for 1 kΩ, 2.2 kΩ and 10 kΩ, in milliamperes.',
        record: [
          { key: 'p1', label: 'Predicted $I_L$ for 1 kΩ', unit: 'mA', expect: (s, d) => d.Voc / (d.Rth + 1), tolerance: 0.02 },
          { key: 'p2', label: 'Predicted $I_L$ for 2.2 kΩ', unit: 'mA', expect: (s, d) => d.Voc / (d.Rth + 2.2), tolerance: 0.02 },
          { key: 'p3', label: 'Predicted $I_L$ for 10 kΩ', unit: 'mA', expect: (s, d) => d.Voc / (d.Rth + 10), tolerance: 0.02 },
        ],
        hint: 'With $V$ in volts and resistances in kilohms, $V/R$ comes out directly in milliamperes.',
      },
      loadStep(1000, 'm1', '1 kΩ'),
      loadStep(2200, 'm2', '2.2 kΩ'),
      loadStep(10000, 'm3', '10 kΩ'),
      {
        title: 'Compare prediction and measurement',
        md: 'Each point plots a measured current against your prediction. Look at the V–I plot on the bench too: every reading you took lies on one straight line.',
        plot: { x: ['p1', 'p2', 'p3'], y: ['m1', 'm2', 'm3'], xLabel: 'predicted I_L (mA)', yLabel: 'measured I_L (mA)' },
        question: {
          type: 'mcq',
          q: 'The points lie on a line of slope 1 through the origin. What does that show?',
          choices: [
            'The two-number model predicts the box exactly, for any load',
            'The box contains only one resistor',
            'The load current does not depend on the load',
            'The box is non-linear',
          ],
          answer: 0,
          explain: 'Predicted = measured for three very different loads: the box behaves exactly like $V_{TH}$ in series with $R_{TH}$. That is Thevenin’s theorem in action.',
        },
      },
      {
        title: 'Open the box',
        md: 'Switch **Show inside** on. The box contains a 12 V source with $R_1$ = 1.5 kΩ, a node with $R_2$ = 3.3 kΩ to B and a 2 mA current source feeding it, and $R_3$ = 1 kΩ to terminal A.',
        check: onBox2((s) => !s.hidden),
        apply: { hidden: false },
        question: {
          type: 'numeric',
          q: 'Kill both sources (12 V source → short, 2 mA source → open) and calculate the resistance looking into A–B, in kilohms.',
          answer: 2.03125,
          unit: 'kΩ',
          tolerance: 0.01,
          calc: [{ expr: 'par(1.5e3,3.3e3)', label: '$R_1 \\parallel R_2$', unit: 'Ω' }, { expr: 'Ans+1e3', label: '$R_{TH}$' }],
          explain: '$R_1 \\parallel R_2$ = 1.5 k ∥ 3.3 k = 1.031 kΩ, plus $R_3$ = 1 kΩ: $R_{TH}$ = 2.031 kΩ. The open current source adds nothing. It matches your measurement.',
        },
      },
      {
        title: 'Norton form',
        md: 'Choose **Draw equivalent as: Norton**. The same model is now a current source $I_N$ in parallel with $R_N = R_{TH}$. Record $I_N$ from your own data.',
        check: onBox2((s) => s.form === 'norton'),
        apply: { form: 'norton' },
        record: [{ key: 'IN', label: 'Norton current $I_N = V_{TH}/R_{TH}$', unit: 'mA', expect: (s, d) => d.Voc / d.Rth, tolerance: 0.02 }],
        hint: 'It should equal the short-circuit current you measured in step 3.',
      },
    ],
    conclusion:
      'Two measurements at the terminals — the open-circuit voltage and the short-circuit current — were enough to describe the whole box. The model $V_{TH}$ = 10.3 V with $R_{TH}$ = 2.03 kΩ predicted the current in every load, and opening the box confirmed $R_{TH}$ = $R_3 + R_1 \\parallel R_2$ with the current source opened. The Norton form, 5.08 mA in parallel with 2.03 kΩ, is the same line seen from the other end.',
  });

  /* ------------------------------------------------------------------ Wheatstone bridge */
  const uk = (id, fn) => (s, d) => s.mode === 'unknown' && s.unknown === id && fn(s, d);

  EL.lab({
    id: 'bridge-lab',
    subcategory: SUB,
    lesson: 'wheatstone-bridge',
    title: 'Measuring resistance with a Wheatstone bridge',
    level: 'intermediate',
    minutes: 30,
    intro:
      'A bench Wheatstone bridge has two ratio arms, a four-decade resistance box and a center-zero galvanometer. You will balance it for three unknown resistors of very different sizes, choosing the ratio each time for the most significant figures, and see why the supply voltage does not affect the result. Then you will use the same bridge with a strain gauge and measure its tiny output.',
    objectives: [
      'Balance a bridge from coarse to fine with the galvanometer shunt',
      'Calculate $R_x = R_3 \\cdot R_1/R_2$ and choose the ratio for four significant figures',
      'Show that the balance does not depend on the supply voltage, and keep the power in low-value arms safe',
      'Measure the output of a strain-gauge quarter bridge and compare it with $V_S \\cdot GF \\cdot \\varepsilon/4$',
    ],
    equipment: [
      'Bridge with ratio arms ×0.01 to ×100 ($R_2$ = 1 kΩ)',
      'Four-decade resistance box, 0–9,999 Ω',
      'Center-zero galvanometer, ±50 µA, 100 Ω, with a ×10 shunt',
      'Adjustable DC supply 0.5–12 V',
      'Unknown resistors A, C and D; a 350 Ω strain gauge (GF 2.0) with three 350 Ω completion resistors; a millivoltmeter',
    ],
    sim: { id: 'wheatstone-bridge', params: { mode: 'unknown', unknown: 'A', ratio: 1, R3: 500, Vs: 5, shunt: true } },
    steps: [
      {
        title: 'Set up the bench',
        md: 'Choose **Unknown R**, **Unknown A**, ratio **×1** and a **5 V** supply. Make sure the **galvanometer shunt** is **on**: far from balance the current could be many times full scale.',
        check: uk('A', (s) => s.ratio === 1 && s.shunt && near(s.Vs, 5, 0.02) && s.detector === 'G'),
        apply: { mode: 'unknown', unknown: 'A', ratio: 1, Vs: 5, shunt: true, detector: 'G', R3: 500 },
      },
      {
        title: 'Coarse balance',
        md: 'Turn the **×1000** decade, then the **×100**, watching the needle. Needle right means $R_3$ is too small; needle left means it is too large. Get $R_3$ within about 1 % of balance (the needle near zero even with the shunt in).',
        check: uk('A', (s) => s.ratio === 1 && Math.abs(s.R3 - s.Rx) <= 0.01 * s.Rx),
        apply: { R3: 1000 },
        hint: 'Unknown A is about 1 kΩ — try ×1000 = 1 first.',
      },
      {
        title: 'Fine balance',
        md: 'Switch the **shunt off** for full sensitivity and adjust the ×10 and ×1 decades until the needle rests on zero. Record the decade setting and calculate $R_x$.',
        check: uk('A', (s) => !s.shunt && s.balanced),
        apply: { shunt: false, R3: 1008 },
        record: [
          { key: 'R3A', label: 'Decade box $R_3$ at balance', unit: 'Ω', expect: (s) => s.R3, tolerance: 0.001 },
          { key: 'RxA', label: '$R_x = R_3 \\cdot R_1/R_2$', unit: 'Ω', expect: (s) => s.ratio * s.R3, tolerance: 0.002 },
        ],
      },
      {
        title: 'Does the supply matter?',
        md: 'Keep the bridge balanced and raise the supply to **10 V**. Watch the needle.',
        check: uk('A', (s) => s.Vs >= 9.5 && s.balanced),
        apply: { Vs: 10 },
        question: {
          type: 'mcq',
          q: 'What happened when you doubled the supply?',
          choices: ['The bridge stayed balanced', 'The needle swung right', 'The needle swung left', 'The bridge had to be re-balanced with half the $R_3$'],
          answer: 0,
          explain: 'Both dividers scale together, so $V_A$ and $V_B$ stay equal. The balance condition contains no $V_S$ — only the sensitivity away from balance changes.',
        },
      },
      {
        title: 'A larger unknown',
        md: 'Select **Unknown C** (about 22 kΩ) and set the supply back to 5 V with the shunt on.',
        check: uk('C', (s) => s.shunt && near(s.Vs, 5, 0.02)),
        apply: { unknown: 'C', Vs: 5, shunt: true },
        question: {
          type: 'mcq',
          q: 'Which ratio $R_1/R_2$ lets the four-decade box (maximum 9,999 Ω) balance about 22 kΩ with the most digits?',
          choices: ['×0.1', '×1', '×10', '×100'],
          answer: 2,
          explain: 'With ×1 the box would need 22,000 Ω — out of range. With ×10 it balances near 2,200 Ω, using all four decades. ×100 would leave only three (about 220 Ω).',
        },
      },
      {
        title: 'Balance unknown C',
        md: 'Set the ratio to **×10**, balance coarse to fine (shunt off at the end) and record $R_x$ in kilohms.',
        check: uk('C', (s) => s.ratio === 10 && !s.shunt && s.balanced),
        apply: { ratio: 10, R3: 2215, shunt: false },
        record: [{ key: 'RxC', label: '$R_x$ for unknown C', unit: 'kΩ', expect: (s) => (s.ratio * s.R3) / 1000, tolerance: 0.002 }],
      },
      {
        title: 'A small unknown — mind the power',
        md: 'Select **Unknown D** (below 100 Ω) with ratio **×0.01**: now $R_1$ is only 10 Ω. Before balancing, turn the supply **down to 2 V** or less. At 12 V the unknown would dissipate more than a watt, heat up and change while you measure.',
        check: uk('D', (s) => s.ratio === 0.01 && s.Vs <= 3 && !s.hot),
        apply: { unknown: 'D', ratio: 0.01, Vs: 2, shunt: true },
      },
      {
        title: 'Balance unknown D',
        md: 'Balance the bridge (shunt off at the end) and record $R_x$.',
        check: uk('D', (s) => s.ratio === 0.01 && !s.shunt && s.balanced),
        apply: { R3: 8247, shunt: false },
        record: [{ key: 'RxD', label: '$R_x$ for unknown D', unit: 'Ω', expect: (s) => s.ratio * s.R3, tolerance: 0.002 }],
        question: {
          type: 'mcq',
          q: 'Why use ×0.01 rather than ×1 for this unknown?',
          choices: [
            'With ×1 the decade box would read about 82 Ω — only two significant figures',
            'With ×1 the bridge cannot balance at all',
            'The ×0.01 ratio makes the bridge independent of the supply',
            'The galvanometer only works with small ratios',
          ],
          answer: 0,
          explain: 'The ratio scales the decade reading. ×0.01 puts the balance near 8,247 Ω on the box, so all four decades carry information: 82.47 Ω instead of 82 Ω.',
        },
      },
      {
        title: 'Strain-gauge bridge',
        md: 'Switch the bench to **Strain gauge**: one 350 Ω gauge (gauge factor 2.0) and three 350 Ω arms. Use the **Millivoltmeter** as the detector and a **10 V** supply, with the strain at **0 µε**. The output should read zero — the bridge is balanced.',
        check: (s) => s.mode === 'strain' && s.detector === 'mV' && near(s.Vs, 10, 0.02) && Math.abs(s.strain) < 1,
        apply: { mode: 'strain', detector: 'mV', Vs: 10, strain: 0 },
      },
      {
        title: 'Strain 250 µε',
        md: 'Set the strain to **250 µε**. Record the strain and the output voltage in millivolts.',
        check: (s) => s.mode === 'strain' && near(s.strain, 250, 0.01),
        apply: { strain: 250 },
        record: [
          { key: 'e1', label: 'Strain', unit: 'µε', expect: (s) => s.strain, tolerance: 0.01 },
          { key: 'v1', label: 'Output $V_{out}$', unit: 'mV', expect: (s) => s.Vout * 1000, tolerance: 0.02 },
        ],
      },
      {
        title: 'Strain 500 µε',
        md: 'Set the strain to **500 µε** and record again.',
        check: (s) => s.mode === 'strain' && near(s.strain, 500, 0.01),
        apply: { strain: 500 },
        record: [
          { key: 'e2', label: 'Strain', unit: 'µε', expect: (s) => s.strain, tolerance: 0.01 },
          { key: 'v2', label: 'Output $V_{out}$', unit: 'mV', expect: (s) => s.Vout * 1000, tolerance: 0.02 },
        ],
      },
      {
        title: 'Strain 1000 µε',
        md: 'Set the strain to **1000 µε** and record once more.',
        check: (s) => s.mode === 'strain' && near(s.strain, 1000, 0.01),
        apply: { strain: 1000 },
        record: [
          { key: 'e3', label: 'Strain', unit: 'µε', expect: (s) => s.strain, tolerance: 0.01 },
          { key: 'v3', label: 'Output $V_{out}$', unit: 'mV', expect: (s) => s.Vout * 1000, tolerance: 0.02 },
        ],
      },
      {
        title: 'Output against strain',
        md: 'Your three readings, with the best line through the origin.',
        plot: { x: ['e1', 'e2', 'e3'], y: ['v1', 'v2', 'v3'], xLabel: 'strain (µε)', yLabel: 'V_out (mV)' },
        question: {
          type: 'numeric',
          q: 'Using $V_{out} \\approx V_S \\cdot GF \\cdot \\varepsilon/4$, what output do you expect at 1000 µε with 10 V and GF = 2.0? (in mV)',
          answer: 5,
          unit: 'mV',
          tolerance: 0.02,
          calc: '10*2*1000e-6/4',
          explain: '10 V × 2.0 × 1000 × 10⁻⁶ / 4 = 5.0 mV — matching your reading to within a fraction of a percent. The output is proportional to strain, but tiny: a 0.2 % change in the gauge gives only 5 mV.',
        },
      },
    ],
    conclusion:
      'At balance the galvanometer carried no current, so the result $R_x = R_3 \\cdot R_1/R_2$ depended only on the ratio arms and the decade box — not on the supply or the meter. Choosing the ratio so the decade box used all four digits gave four significant figures for a 1 kΩ, a 22 kΩ and an 82 Ω resistor alike, and the low-value unknown needed a low supply to stay cool. Used unbalanced, the same bridge turned a strain of a few hundred microstrain into a few millivolts, proportional to strain — a signal ready for an instrumentation amplifier.',
  });
})();
