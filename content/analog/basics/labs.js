/* Electricity Fundamentals — guided labs on the DC bench. */
(function () {
  'use strict';
  const near = (a, b, tol) => Math.abs(a - b) <= tol;

  /* ------------------------------------------------------------------ */
  /* Lab 1: Verifying Ohm’s law                                          */
  /* ------------------------------------------------------------------ */
  const SUBS = ['₀', '₁', '₂', '₃', '₄'];
  const setStep = (V, extra) => ({
    title: 'Set the supply to ' + V + ' V',
    md: (extra || '') + 'Turn the supply knob (or drag the slider under the bench) until the supply reads **' + V + ' V**.',
    check: (s) => s.load === 'resistor' && near(s.V, V, 0.06),
    apply: { V, R: 1000, load: 'resistor' },
    hint: 'Drag the knob on the power supply, use the mouse wheel over it, or use the "Supply voltage" slider.',
    okText: 'Supply at ' + V + ' V.',
  });
  const recStep = (V, k) => ({
    title: 'Record the readings at ' + V + ' V',
    md: 'Read the **voltmeter** (across the resistor) and the **ammeter** (in series with it), and type both readings in.',
    record: [
      { key: 'V' + k, label: 'Voltmeter reading V' + SUBS[k] + ' (at ' + V + ' V)', unit: 'V', expect: (s) => s.V, tolerance: 0.03 },
      { key: 'I' + k, label: 'Ammeter reading I' + SUBS[k] + ' (at ' + V + ' V)', unit: 'mA', expect: (s) => s.I * 1000, tolerance: 0.03 },
    ],
  });

  EL.lab({
    id: 'ohms-law-lab',
    subcategory: 'basics',
    lesson: 'ohms-law',
    title: 'Verifying Ohm’s law',
    level: 'beginner',
    minutes: 20,
    intro:
      'Ohm’s law predicts that the current through a resistor is proportional to the voltage across it. In this lab you will test that claim the way an engineer would: ' +
      'set several voltages, measure the current each time, plot the results and read the resistance from the slope of the line.',
    objectives: [
      'Connect and read an ammeter (in series) and a voltmeter (in parallel)',
      'Collect a set of V–I measurements for a 1 kΩ resistor',
      'Show that the V–I graph is a straight line through the origin and relate its slope to R',
      'Use the measured slope to predict a new reading, then check the prediction',
    ],
    equipment: ['Variable DC power supply, 0–24 V', '1 kΩ resistor, ½ W', 'Two digital multimeters (one as ammeter, one as voltmeter)', 'Test leads'],
    sim: { id: 'dc-bench', params: { V: 0, R: 1000, rating: 0.5, load: 'resistor' } },
    steps: [
      {
        title: 'Meet the bench',
        md:
          'The **power supply** has a big VOLTAGE knob. The red cable runs from its + terminal to the **ammeter** (the meter labeled *in series*): every bit of current must pass through it on its way to the resistor. ' +
          'The **voltmeter** (labeled *across*) is connected across the resistor, measuring the voltage between its two leads.\n\n' +
          'The supply starts at 0 V. What do you expect both meters to read?',
        question: {
          type: 'mcq',
          q: 'With the supply at 0 V, what should the ammeter read?',
          choices: ['0 mA', '1 mA', '1000 mA', 'It cannot be predicted'],
          answer: 0,
          explain: 'No voltage, no push: $I = V/R = 0/1000 = 0$. A resistor’s V–I line passes through the origin.',
        },
      },
      setStep(3),
      recStep(3, 1),
      setStep(6, 'Double the voltage. Before you look: what current do you expect? '),
      recStep(6, 2),
      setStep(9),
      recStep(9, 3),
      setStep(12),
      recStep(12, 4),
      {
        title: 'Your results',
        md: 'Here are your four readings. Plotted with voltage across and current up, they should fall on a straight line through the origin; the dashed line is the best fit.',
        table: { rows: [['3 V', 'I1', 'mA'], ['6 V', 'I2', 'mA'], ['9 V', 'I3', 'mA'], ['12 V', 'I4', 'mA']] },
        plot: { x: ['V1', 'V2', 'V3', 'V4'], y: ['I1', 'I2', 'I3', 'I4'], xLabel: 'V (volts)', yLabel: 'I (mA)' },
      },
      {
        title: 'What does the slope mean?',
        md: 'The best-fit line has a slope of about **1 mA per volt**: every extra volt adds one more milliampere.',
        question: {
          type: 'mcq',
          q: 'What does a slope of 1 mA per volt tell you about the resistor?',
          choices: [
            'Its resistance is 1/slope = 1 V / 1 mA = 1 kΩ',
            'Its resistance is 1 Ω',
            'Its resistance grows by 1 kΩ for every volt',
            'Nothing — the slope is unrelated to resistance',
          ],
          answer: 0,
          explain: 'On an I-against-V graph the slope is ΔI/ΔV = 1/R. A slope of 1 mA/V means R = 1 V ÷ 1 mA = **1 kΩ** — exactly the marked value. A steeper line would mean a smaller resistance.',
        },
      },
      {
        title: 'Calculate R from one reading',
        md: 'Take your 9 V reading and work out the resistance with Ohm’s law.',
        question: {
          type: 'numeric',
          q: 'Using $R = V/I$ and your reading at 9 V (about 9 mA), what is the resistance?',
          answer: 1000,
          unit: 'Ω',
          tolerance: 0.03,
          explain: '$R = V/I$ = 9 V / 9 mA = **1 kΩ**. Every point on the line gives the same answer — that is what "linear" means.',
        },
      },
      {
        title: 'Predict, then test',
        md: 'A good law lets you predict. Without touching the bench yet, use the slope you found to predict the current at **18 V**.',
        question: {
          type: 'numeric',
          q: 'What current do you predict at 18 V, in milliamperes?',
          answer: 18,
          unit: 'mA',
          tolerance: 0.02,
          placeholder: 'number of mA',
          explain: '18 V × 1 mA/V = **18 mA** (or $I = 18\\text{ V} / 1\\text{ kΩ}$).',
        },
      },
      setStep(18, 'Now check your prediction. '),
      {
        title: 'Record the 18 V reading',
        md: 'Did the ammeter agree with your prediction? Record what it shows.',
        record: [{ key: 'I18', label: 'Current at 18 V', unit: 'mA', expect: (s) => s.I * 1000, tolerance: 0.03 }],
      },
      {
        title: 'A different resistor',
        md:
          'Change the load to **2.2 kΩ** (use the *Load* selector) and keep the supply at 18 V. The current should drop — by how much?',
        check: (s) => s.load === 'resistor' && near(s.R, 2200, 1) && near(s.V, 18, 0.1),
        apply: { R: 2200, V: 18, load: 'resistor' },
        hint: 'The Load selector is under the bench, next to the power-rating selector.',
        okText: '2.2 kΩ at 18 V.',
      },
      {
        title: 'Compare the two lines',
        md: 'The ammeter now reads about 8.2 mA instead of 18 mA.',
        question: {
          type: 'mcq',
          q: 'Compared with the 1 kΩ line, the V–I line of the 2.2 kΩ resistor is…',
          choices: ['flatter (smaller slope)', 'steeper (larger slope)', 'identical', 'curved'],
          answer: 0,
          explain: 'Slope = 1/R = 1/2.2 kΩ ≈ 0.45 mA per volt — less than half as steep as the 1 kΩ line. It is still a straight line through the origin.',
        },
      },
    ],
    conclusion:
      'Your measurements fell on a straight line through the origin: doubling the voltage doubled the current. That is Ohm’s law, $I = V/R$. ' +
      'The slope of the V–I line is $1/R$, so a bigger resistance gives a flatter line, and once you know the slope you can predict the current at any voltage — as you did at 18 V.',
  });

  /* ------------------------------------------------------------------ */
  /* Lab 2: Power rating — when does a ¼ W resistor overheat?             */
  /* ------------------------------------------------------------------ */
  EL.lab({
    id: 'power-rating-lab',
    subcategory: 'basics',
    lesson: 'power-and-energy',
    title: 'Finding the limit of a ¼ W resistor',
    level: 'beginner',
    minutes: 20,
    intro:
      'Every resistor has a **power rating** — the heat it can shed continuously. In this lab you will predict the voltage at which a 100 Ω, ¼ W resistor reaches its limit, ' +
      'confirm it on the bench, calculate the power three different ways, and then choose a resistor that can survive a 12 V supply.',
    objectives: [
      'Predict the voltage at which a resistor reaches its power rating',
      'Calculate power with $P = V \\cdot I$, $P = I^{2}R$ and $P = V^{2}/R$ and see that they agree',
      'Choose a resistor wattage with a safety margin',
    ],
    equipment: ['Variable DC power supply, 0–24 V', '100 Ω resistor, ¼ W', 'Assorted higher-wattage 100 Ω resistors', 'Two digital multimeters'],
    sim: { id: 'dc-bench', params: { V: 0, R: 100, rating: 0.25, load: 'resistor' } },
    steps: [
      {
        title: 'Predict the limit',
        md: 'The resistor is **100 Ω** and rated **¼ W (0.25 W)**. Before touching anything, predict the voltage that makes it dissipate exactly 0.25 W.',
        question: {
          type: 'numeric',
          q: 'At what voltage does a 100 Ω resistor dissipate 0.25 W?',
          answer: 5,
          unit: 'V',
          tolerance: 0.02,
          hint: 'Rearrange $P = V^{2}/R$ for V.',
          explain: '$P = V^{2}/R$, so $V = \\sqrt{P \\cdot R} = \\sqrt{0.25 \\times 100} = \\sqrt{25}$ = **5 V**. Above 5 V the resistor is beyond its rating.',
        },
      },
      {
        title: 'A safe starting point: 3 V',
        md: 'Set the supply to **3 V**. The resistor should stay cool.',
        check: (s) => !s.burnt && near(s.V, 3, 0.06),
        apply: { V: 3, replace: true },
        okText: 'Supply at 3 V.',
      },
      {
        title: 'Measure at 3 V',
        md: 'Read the meters and record the current. Then work out the power from your readings.',
        record: [
          { key: 'I3', label: 'Current at 3 V', unit: 'mA', expect: (s) => s.I * 1000, tolerance: 0.03 },
          { key: 'P3', label: 'Power at 3 V ($P = V \\cdot I$)', unit: 'mW', expect: (s) => s.V * s.I * 1000, tolerance: 0.05 },
        ],
      },
      {
        title: 'Turn it up until it overheats',
        md:
          'Now raise the voltage **slowly**, keeping an eye on the power readout and the resistor itself. Stop as soon as the bench warns that the resistor is **over its rating** — just above your predicted 5 V. ' +
          'Do not keep going, or it will burn out!',
        check: (s) => s.overheated && !s.burnt && s.V < 5.6,
        apply: { V: 5.1, replace: true },
        hint: 'Small steps: use the mouse wheel on the supply knob, or the arrow keys on the slider. The warning appears once P exceeds 0.25 W. If you have gone well past 5 V, come back down until the warning only just shows; if the resistor has burned out, press Replace part and start again from 3 V.',
        okText: 'There it is — over its rating.',
        latch: true,
      },
      {
        title: 'Record the overheating point',
        md: 'Record the supply voltage and current at the point where the warning appeared.',
        record: [
          { key: 'Vhot', label: 'Voltage at the warning', unit: 'V', expect: (s) => s.V, tolerance: 0.03 },
          { key: 'Ihot', label: 'Current at the warning', unit: 'mA', expect: (s) => s.I * 1000, tolerance: 0.03 },
        ],
      },
      {
        title: 'Power three ways',
        md:
          'Use your **recorded** voltage and current (and R = 100 Ω) to calculate the power with each of the three formulas. Give each answer in milliwatts. ' +
          'They should agree with each other — and be a little above 250 mW.',
        record: [
          { key: 'Pvi', label: '$P = V \\cdot I$', unit: 'mW', expect: (s, d) => d.Vhot * d.Ihot, tolerance: 0.05 },
          { key: 'Pi2r', label: '$P = I^{2} R$', unit: 'mW', expect: (s, d) => (d.Ihot / 1000) * (d.Ihot / 1000) * 100 * 1000, tolerance: 0.06 },
          { key: 'Pv2r', label: '$P = V^{2} / R$', unit: 'mW', expect: (s, d) => (d.Vhot * d.Vhot) / 100 * 1000, tolerance: 0.06 },
        ],
      },
      {
        title: 'Why so sensitive?',
        md: 'Between 3 V and about 5 V the power rose from roughly 90 mW to 250 mW — almost three times — although the voltage did not even double.',
        question: {
          type: 'mcq',
          q: 'Why does the power grow so much faster than the voltage?',
          choices: [
            'Power depends on the square of the voltage ($P = V^{2}/R$)',
            'The resistance falls as the voltage rises',
            'The supply adds extra power at higher voltages',
            'Power is proportional to voltage, so it should not grow faster',
          ],
          answer: 0,
          explain: 'Raising V raises the current too, and $P = V \\cdot I$ multiplies the two: $P = V^{2}/R$. (5/3)² ≈ 2.8, which matches the jump from 90 mW to 250 mW.',
        },
      },
      {
        title: 'Design for 12 V',
        md: 'Suppose this 100 Ω resistor must sit across a **12 V** supply permanently.',
        question: {
          type: 'mcq',
          q: 'Which power rating should you choose, allowing a safety margin of about 2×?',
          choices: ['½ W', '1 W', '2 W', '5 W'],
          fixedOrder: true,
          answer: 3,
          explain: '$P = V^{2}/R$ = 144 / 100 = **1.44 W**. With a 2× margin you need at least 2.88 W, so the smallest standard rating that works is **5 W**. A 2 W part would run at 72 % of its rating — too hot for comfort.',
        },
      },
      {
        title: 'Fit the bigger resistor',
        md: 'Use the **Power rating** selector to fit a **5 W** resistor, then set the supply to **12 V**. It should get warm but stay within its rating.',
        check: (s) => s.rating >= 5 && near(s.V, 12, 0.1) && !s.overheated && !s.burnt,
        apply: { rating: 5, V: 12, replace: true },
        hint: 'The Power rating selector is beneath the bench. If the old resistor burned out, press Replace part.',
        okText: '5 W resistor at 12 V — running at about 29 % of its rating.',
      },
    ],
    conclusion:
      'The ¼ W resistor reached its limit at 5 V, just as $P = V^{2}/R$ predicted. All three power formulas gave the same answer because they are the same law written with different pairs of quantities. ' +
      'Since power grows with the **square** of voltage or current, a small increase can push a part far past its rating — which is why designers calculate the dissipation and pick a rating with roughly a 2× margin.',
  });
})();
