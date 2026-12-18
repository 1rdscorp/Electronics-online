/* Guided labs for conductors, sources and meters (content/analog/basics2). */
(function () {
  'use strict';
  const near = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 0.02 : tol) * Math.max(1e-12, Math.abs(b));

  /* ------------------------------------------------ internal resistance and maximum power */
  // The mystery box in the internal-resistance sim: E = 6 V, r = 15 Ω.
  const BOX_E = 6;
  const BOX_R = 15;
  const boxV = (R) => (BOX_E * R) / (R + BOX_R);
  const boxP = (R) => (BOX_E * BOX_E * R) / Math.pow(R + BOX_R, 2);
  const LOADS = [4.7, 10, 15, 22, 47, 100];

  EL.lab({
    id: 'internal-resistance-lab', subcategory: 'basics', lesson: 'batteries-and-sources',
    title: 'The mystery box: internal resistance and maximum power',
    level: 'beginner', minutes: 25,
    intro:
      'A sealed box has two terminals. Inside is a source with an unknown EMF $E$ and an unknown internal resistance $r$. ' +
      'Using only a voltmeter, an ammeter and a variable load resistor, you will find both, predict the load that takes the most power, and check it by plotting the load power against $R_L$.',
    objectives: [
      'Measure the open-circuit voltage of a source and recognize it as the EMF',
      'Find the internal resistance from one loaded measurement: $r = (E - V)/I$',
      'Predict and confirm the load that gives maximum power ($R_L = r$)',
      'Plot load power against load resistance and explain the 50 % efficiency at the peak',
    ],
    equipment: ['Mystery source box with two terminals', 'Decade resistance box (or a set of resistors from 4.7 Ω to 100 Ω)', 'Digital voltmeter across the terminals', 'Digital ammeter in series with the load'],
    sim: { id: 'internal-resistance', params: { source: 'box', RL: 47, connected: false, theory: false, view: 'power' } },
    steps: [
      { title: 'Set up the box',
        md: 'Choose the **Mystery box** as the source, switch the load **off** (Load connected off) and turn the **theory curve** off. Leave *Reveal the box* off.',
        check: (s) => s.source === 'box' && !s.connected && !s.revealed,
        apply: { source: 'box', connected: false, theory: false, view: 'power', reveal: false, clear: true },
        hint: 'With the load disconnected no current flows, so the ammeter reads zero.' },
      { title: 'Measure the open-circuit voltage',
        md: 'With no current, nothing is lost inside the box, so the voltmeter shows the EMF. Read it.',
        record: [{ key: 'Voc', label: 'Open-circuit voltage $V_{oc}$', unit: 'V', expect: (s) => s.E, tolerance: 0.01 }] },
      { title: 'Connect a 47 Ω load',
        md: 'Set $R_L$ to **47 Ω** and switch the load **on**.',
        check: (s) => s.source === 'box' && s.connected && near(s.RL, 47, 0.01),
        apply: { connected: true, RL: 47 } },
      { title: 'Measure under load',
        md: 'Read the terminal voltage and the current. The voltage has dropped: some of the EMF is now lost inside the box.',
        record: [
          { key: 'V47', label: 'Terminal voltage $V$ with 47 Ω', unit: 'V', expect: () => boxV(47), tolerance: 0.02 },
          { key: 'I47', label: 'Current $I$ with 47 Ω', unit: 'mA', expect: () => (boxV(47) / 47) * 1000, tolerance: 0.02 },
        ] },
      { title: 'Work out the internal resistance',
        md: 'The volts that went missing were dropped across $r$ by the current $I$: $r = (V_{oc} - V)/I$. Remember to convert your current to amperes.',
        table: { rows: [['$V_{oc}$', 'Voc', 'V'], ['$V$ with 47 Ω', 'V47', 'V'], ['$I$ with 47 Ω', 'I47', 'mA']] },
        record: [{ key: 'r', label: 'Internal resistance $r$', unit: 'Ω', expect: (s, d) => (d.Voc - d.V47) / (d.I47 / 1000), tolerance: 0.04 }],
        hint: '(6.00 − 4.55) V ÷ 0.0968 A is about 15 Ω.' },
      { title: 'Predict the short-circuit current',
        md: '',
        question: { type: 'numeric', q: 'Using your values of $E$ and $r$, what current would flow if the terminals were shorted ($R_L = 0$)?',
          answer: BOX_E / BOX_R, unit: 'A', tolerance: 0.04,
          explain: '$I_{sc} = E/r$ = 6 V / 15 Ω = **0.40 A**. Only the internal resistance limits it.' } },
      { title: 'Predict the best load',
        md: '',
        question: { type: 'numeric', q: 'Which load resistance should take the **most power** from this box?',
          answer: BOX_R, unit: 'Ω', tolerance: 0.05,
          explain: 'Maximum power transfer happens when $R_L = r$ ≈ **15 Ω**. The power should then be $E^2/4r$ = 36/60 = 0.6 W.' } },
      { title: 'Sweep the load',
        md: 'Set $R_L$ in turn to **4.7, 10, 15, 22, 47 and 100 Ω**. At each value read the **Load power**, jot it down (the next two steps ask for all six) and press **Log reading**. The dots build up the power curve on the graph.',
        check: (s) => s.source === 'box' && s.logged >= 6,
        apply: { connected: true, sweep: LOADS, RL: 15 },
        hint: 'The slider steps through standard resistor values. The logged dots stay on the graph; Clear log starts again.' },
      { title: 'Record the low-resistance half',
        md: 'Note each load and its power. Move the slider back to a value if you need to read it again.',
        record: [
          { key: 'R1', label: 'Load 1, $R_L$', unit: 'Ω', expect: () => 4.7, tolerance: 0.01 },
          { key: 'P1', label: 'Load 1, power $P_L$', unit: 'mW', expect: () => boxP(4.7) * 1000, tolerance: 0.03 },
          { key: 'R2', label: 'Load 2, $R_L$', unit: 'Ω', expect: () => 10, tolerance: 0.01 },
          { key: 'P2', label: 'Load 2, power $P_L$', unit: 'mW', expect: () => boxP(10) * 1000, tolerance: 0.03 },
          { key: 'R3', label: 'Load 3, $R_L$', unit: 'Ω', expect: () => 15, tolerance: 0.01 },
          { key: 'P3', label: 'Load 3, power $P_L$', unit: 'mW', expect: () => boxP(15) * 1000, tolerance: 0.03 },
        ] },
      { title: 'Record the high-resistance half',
        md: 'Now the three larger loads. The next step plots all six of your points.',
        record: [
          { key: 'R4', label: 'Load 4, $R_L$', unit: 'Ω', expect: () => 22, tolerance: 0.01 },
          { key: 'P4', label: 'Load 4, power $P_L$', unit: 'mW', expect: () => boxP(22) * 1000, tolerance: 0.03 },
          { key: 'R5', label: 'Load 5, $R_L$', unit: 'Ω', expect: () => 47, tolerance: 0.01 },
          { key: 'P5', label: 'Load 5, power $P_L$', unit: 'mW', expect: () => boxP(47) * 1000, tolerance: 0.03 },
          { key: 'R6', label: 'Load 6, $R_L$', unit: 'Ω', expect: () => 100, tolerance: 0.01 },
          { key: 'P6', label: 'Load 6, power $P_L$', unit: 'mW', expect: () => boxP(100) * 1000, tolerance: 0.03 },
        ] },
      { title: 'Plot and read the curve',
        md: 'Here are your six readings: load power against load resistance, with resistance on a logarithmic scale so the small and large loads both get room.',
        plot: { x: ['R1', 'R2', 'R3', 'R4', 'R5', 'R6'], y: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'], xLabel: 'R_L (Ω)', yLabel: 'P_L (mW)', fit: false, xLog: true },
        question: { type: 'mcq', q: 'Look at your table and plot. Which statement fits the data?',
          choices: [
            'The power peaks at about 15 Ω (= r), and falls off on both sides',
            'The power keeps rising as the load resistance falls',
            'The power keeps rising as the load resistance rises',
            'The power is the same for every load',
          ], answer: 0,
          explain: 'The largest power, about **600 mW**, came at 15 Ω — equal to the internal resistance you measured. Below it the current is large but the terminal voltage small; above it the reverse. Note how 10 Ω and 22 Ω give almost the same power: they sit either side of the peak.' } },
      { title: 'Efficiency at the peak',
        md: '',
        question: { type: 'numeric', q: 'With $R_L$ = 15 Ω, what percentage of the power produced by the EMF reaches the load?',
          answer: 50, unit: '%', tolerance: 0.02,
          explain: 'The same current flows through $r$ and $R_L$; with equal resistances they dissipate equal power, so the efficiency is $R_L/(R_L + r)$ = **50 %**. The box gets as hot as the load.' } },
      { title: 'Open the box',
        md: 'Switch on **Reveal the box** and the **theory curve**. Compare the hidden $E$ and $r$ with your measured values, and your dots with the theory curve.',
        check: (s) => s.revealed && s.theory,
        apply: { reveal: true, theory: true },
        okText: 'Inside: E = 6 V and r = 15 Ω.' },
      { title: 'Big batteries',
        md: 'Switch the source to the **12 V lead-acid** battery to see why nobody matches a load to a car battery.',
        question: { type: 'mcq', q: 'A 12.7 V car battery has $r$ = 0.02 Ω. What would happen with a matched load of 0.02 Ω?',
          choices: [
            'It would deliver about 2 kW to the load while dissipating another 2 kW inside itself — it would overheat and could burst',
            'Nothing special: 12.7 V across 0.02 Ω is a normal load',
            'The battery voltage would rise to 25 V',
            'The current would be about 6 A',
          ], answer: 0,
          explain: '$P_{max} = E^2/4r$ = 12.7² / 0.08 ≈ **2 kW**, with an equal 2 kW cooking the battery and over 300 A flowing. Power systems are designed with $R_L \\gg r$ for efficiency; matching is only for weak signal sources.' } },
    ],
    conclusion:
      'From two voltage readings and one current you found the hidden internal resistance, and the power sweep peaked exactly where theory says: at $R_L = r$, with only half the energy reaching the load. ' +
      'The same two measurements — open-circuit voltage and a loaded reading — work on any battery, power supply or circuit output, and they are the experimental heart of Thevenin’s theorem.',
  });

  /* ------------------------------------------------ meter loading */
  const vread = (Vs, R1, R2, RM) => {
    const Rp = (R2 * RM) / (R2 + RM);
    return (Vs * Rp) / (R1 + Rp);
  };
  // Loading error in percent from the learner's own readings. The reading may be recorded in
  // the same click (data not yet filled in), so fall back to the bench's reading and true value.
  const pctErr = (vr, s, d) => {
    const v = isFinite(vr) ? vr : s.Vread;
    const t = isFinite(d.Vt) ? d.Vt : s.Vtrue;
    return ((v - t) / t) * 100;
  };

  EL.lab({
    id: 'meter-loading-lab', subcategory: 'dc-circuits', lesson: 'multimeters',
    title: 'Meter loading: analog versus digital',
    level: 'intermediate', minutes: 20,
    intro:
      'You will measure the middle of a 100 kΩ / 100 kΩ divider with an ideal meter, a 20 kΩ/V analog meter on two ranges and a 10 MΩ DMM, then repeat with a low-resistance divider and a cheap 1 kΩ/V meter. ' +
      'Each time you will compare the reading with the true value and calculate the loading error.',
    objectives: [
      'Measure the true output of a divider and the reading of real meters across it',
      'Calculate an analog meter’s resistance from its ohms-per-volt rating and range',
      'Calculate the loading error and explain why it depends on the circuit resistance',
      'Choose a meter and range that keep the error small',
    ],
    equipment: ['DC supply set to 12 V', 'Resistors: two 100 kΩ, two 10 kΩ', 'Analog multimeter, 20 kΩ/V', 'Analog multimeter, 1 kΩ/V', 'Digital multimeter, 10 MΩ input'],
    sim: { id: 'meter-loading', params: { Vs: 12, R1: 100000, R2: 100000, meter: 'ideal', range: 10, connected: true } },
    steps: [
      { title: 'Set up the divider',
        md: 'Set the supply to **12 V** and both resistors to **100 kΩ**. Choose the **ideal voltmeter** and make sure it is connected.',
        check: (s) => near(s.Vs, 12, 0.001) && near(s.R1, 100e3, 0.001) && near(s.R2, 100e3, 0.001) && s.meter === 'ideal' && s.connected,
        apply: { Vs: 12, R1: 100e3, R2: 100e3, meter: 'ideal', connected: true } },
      { title: 'The true value',
        md: 'An ideal meter draws no current, so it shows what the divider really produces. Read it.',
        record: [{ key: 'Vt', label: 'True output $V_{true}$', unit: 'V', expect: () => 6, tolerance: 0.01 }] },
      { title: 'A 20 kΩ/V analog meter on the 10 V range',
        md: 'Change the meter to **Analog, 20 kΩ/V** and select the **10 V** range.',
        check: (s) => s.meter === 'a20k' && s.range === 10 && s.connected && near(s.R1, 100e3, 0.001) && near(s.R2, 100e3, 0.001),
        apply: { meter: 'a20k', range: 10, connected: true },
        question: { type: 'numeric', q: 'What is this meter’s resistance $R_M$ on the 10 V range?',
          answer: 200e3, unit: 'Ω', tolerance: 0.01,
          explain: '$R_M$ = sensitivity × range = 20 kΩ/V × 10 V = **200 kΩ** — only twice the 100 kΩ resistor it is connected across.' } },
      { title: 'Read the analog meter',
        md: 'Read the pointer (the bar below the meter face gives the exact value). Then work out the error, $(V_{read} - V_{true})/V_{true}$, as a percentage.',
        record: [
          { key: 'Va10', label: 'Reading on the 10 V range', unit: 'V', expect: () => vread(12, 100e3, 100e3, 200e3), tolerance: 0.02 },
          { key: 'Ea10', label: 'Loading error (negative: the meter reads low)', unit: '%', expect: (s, d) => pctErr(d.Va10, s, d), tolerance: 0.04 },
        ],
        hint: 'The meter reads 4.8 V instead of 6 V: (4.8 − 6)/6 = −0.20, so −20 %.' },
      { title: 'Try the 50 V range',
        md: 'Switch the same meter to the **50 V** range.',
        check: (s) => s.meter === 'a20k' && s.range === 50 && s.connected,
        apply: { range: 50 } },
      { title: 'Read again',
        md: 'The meter resistance is now 20 kΩ/V × 50 V = 1 MΩ. Read the voltage and work out the error.',
        record: [
          { key: 'Va50', label: 'Reading on the 50 V range', unit: 'V', expect: () => vread(12, 100e3, 100e3, 1e6), tolerance: 0.02 },
          { key: 'Ea50', label: 'Loading error (negative: the meter reads low)', unit: '%', expect: (s, d) => pctErr(d.Va50, s, d), tolerance: 0.06 },
        ],
        question: { type: 'mcq', q: 'The 50 V range gave a much better reading. What is the catch?',
          choices: [
            'The pointer moves only about a tenth of the way, so the reading is harder to read precisely',
            'The meter now draws more current from the circuit',
            'The 50 V range is not allowed for 6 V',
            'There is no catch: always use the highest range',
          ], answer: 0,
          explain: 'A higher range raises $R_M$ and cuts the loading, but 5.7 V on a 50 V scale is near the bottom of the dial, where reading errors are large. Choosing a range is a compromise between loading and readability.' } },
      { title: 'Use the DMM',
        md: 'Change to the **DMM, 10 MΩ**.',
        check: (s) => s.meter === 'dmm' && s.connected && near(s.R2, 100e3, 0.001),
        apply: { meter: 'dmm' } },
      { title: 'Read the DMM',
        md: 'Read the display.',
        record: [{ key: 'Vd', label: 'DMM reading', unit: 'V', expect: () => vread(12, 100e3, 100e3, 10e6), tolerance: 0.005 }],
        question: { type: 'mcq', q: 'The DMM reads about 5.97 V. Roughly what is its loading error?',
          choices: ['about −0.5 %', 'about −5 %', 'about −20 %', 'exactly 0 %'], answer: 0,
          explain: '$R_{TH}$ = 50 kΩ and $R_M$ = 10 MΩ: error = −50k/(10M + 50k) ≈ **−0.5 %**. The DMM is 200 times the circuit resistance.' } },
      { title: 'A low-resistance divider',
        md: 'Go back to the **Analog, 20 kΩ/V** meter on the **10 V** range, and change both resistors to **10 kΩ**.',
        check: (s) => s.meter === 'a20k' && s.range === 10 && near(s.R1, 10e3, 0.001) && near(s.R2, 10e3, 0.001) && s.connected,
        apply: { meter: 'a20k', range: 10, R1: 10e3, R2: 10e3 } },
      { title: 'Read it',
        md: 'The true value is still 6 V. Read the meter.',
        record: [{ key: 'Vlow', label: 'Reading with 10 kΩ resistors', unit: 'V', expect: () => vread(12, 10e3, 10e3, 200e3), tolerance: 0.02 }],
        question: { type: 'numeric', q: 'What is the loading error now, in percent? (Enter a negative number.)',
          answer: ((vread(12, 10e3, 10e3, 200e3) - 6) / 6) * 100, unit: '%', tolerance: 0.05,
          explain: 'The same meter now reads 5.85 V, an error of about **−2.4 %**. Its 200 kΩ is 40 times the 5 kΩ circuit resistance instead of 4 times: the loading depends on the circuit, not just the meter.' } },
      { title: 'A cheap meter in a high-resistance circuit',
        md: 'Set both resistors back to **100 kΩ** and choose the **Analog, 1 kΩ/V** meter on the **10 V** range.',
        check: (s) => s.meter === 'a1k' && s.range === 10 && near(s.R1, 100e3, 0.001) && near(s.R2, 100e3, 0.001) && s.connected,
        apply: { meter: 'a1k', range: 10, R1: 100e3, R2: 100e3 } },
      { title: 'How bad can it get?',
        md: 'Read the meter. Its resistance on this range is only 10 kΩ.',
        record: [{ key: 'Vcheap', label: 'Reading with the 1 kΩ/V meter', unit: 'V', expect: () => vread(12, 100e3, 100e3, 10e3), tolerance: 0.02 }],
        question: { type: 'numeric', q: 'Predict: a 20 kΩ/V meter on its 10 V range across the lower resistor of a **1 MΩ + 1 MΩ** divider on 12 V. What will it read?',
          answer: vread(12, 1e6, 1e6, 200e3), unit: 'V', tolerance: 0.02,
          explain: '$R_{TH}$ = 500 kΩ, $R_M$ = 200 kΩ, so $V = 6 \\times 200/(200 + 500)$ = **1.71 V** instead of 6 V. You can check it on the bench by choosing 1 MΩ resistors.' } },
    ],
    conclusion:
      'The same 6 V point read anywhere from 1 V to 5.97 V depending on the meter. A voltmeter is a resistor in parallel with what it measures, and the error is about $-R_{TH}/R_M$: ' +
      'a 20 kΩ/V meter is fine in a 10 kΩ circuit but 20 % low in a 100 kΩ one, while a 10 MΩ DMM stays within half a percent. In high-resistance circuits, use a DMM — or account for the loading.',
  });

  /* ------------------------------------------------ build a meter from a movement */
  EL.lab({
    id: 'meter-range-lab', subcategory: 'dc-circuits', lesson: 'multimeters',
    title: 'Build an ammeter and a voltmeter from a movement',
    level: 'intermediate', minutes: 20,
    intro:
      'Starting from a bare 1 mA, 100 Ω moving-coil movement you will design a shunt for a 100 mA range and a multiplier for a 10 V range, check your designs on the bench, and see how a more sensitive movement makes a better voltmeter.',
    objectives: [
      'Find the full-scale voltage of a movement',
      'Calculate and verify a shunt resistor for a current range',
      'Calculate and verify a multiplier resistor for a voltage range',
      'Relate the ohms-per-volt rating to the full-scale current',
    ],
    equipment: ['Moving-coil movement, 1 mA, 100 Ω', 'Moving-coil movement, 50 µA, 2 kΩ', 'Precision resistors for shunts and multipliers', 'Adjustable current and voltage source'],
    sim: { id: 'moving-coil-meter', params: { mode: 'movement', movement: '1mA', value: 0.5 } },
    steps: [
      { title: 'The bare movement',
        md: 'Choose **Bare movement** with the **1 mA, 100 Ω** movement. Slide the input to about half scale and watch the coil turn.',
        check: (s) => s.mode === 'movement' && s.movement === '1mA',
        apply: { mode: 'movement', movement: '1mA', value: 0.5 } },
      { title: 'Full-scale voltage',
        md: '',
        question: { type: 'numeric', q: 'What voltage is across this movement when it reads full scale?',
          answer: 0.1, unit: 'V', tolerance: 0.01,
          explain: '$V = I_{fs} R_m$ = 1 mA × 100 Ω = **0.1 V**. The movement alone is a 0.1 V voltmeter or a 1 mA ammeter.' } },
      { title: 'Design a 100 mA shunt',
        md: '',
        question: { type: 'numeric', q: 'What shunt resistance makes this movement read 100 mA at full scale?',
          answer: 0.1 / 0.099, unit: 'Ω', tolerance: 0.01,
          explain: 'The shunt carries 99 mA with 0.1 V across it: $R_{sh}$ = 0.1/0.099 = **1.0101 Ω**.' } },
      { title: 'Build the ammeter',
        md: 'Choose **Ammeter** and the **100 mA** range. The panel shows the shunt the meter uses.',
        check: (s) => s.mode === 'ammeter' && s.movement === '1mA' && near(s.range, 0.1, 0.001),
        apply: { mode: 'ammeter', range: 0.1, value: 0.5 } },
      { title: 'Check your design',
        md: 'Read the shunt resistance and the resistance of the whole meter from the panel.',
        record: [
          { key: 'Rsh', label: 'Shunt resistance $R_{sh}$', unit: 'Ω', expect: (s) => s.Rsh, tolerance: 0.01 },
          { key: 'Ram', label: 'Ammeter resistance $R_m \\parallel R_{sh}$', unit: 'Ω', expect: (s) => s.Rmeter, tolerance: 0.02 },
        ] },
      { title: 'Measure 60 mA',
        md: 'Set the input current to **60 mA** and let the pointer settle.',
        check: (s) => s.mode === 'ammeter' && near(s.input, 0.06, 0.02) && s.settled,
        apply: { input: 0.06, settle: true },
        record: [{ key: 'Im60', label: 'Current in the coil $I_m$', unit: 'mA', expect: (s) => Math.abs(s.Im) * 1000, tolerance: 0.03 }],
        hint: 'The coil gets the same fraction of the input as at full scale: 60 mA × (1/100) = 0.6 mA.' },
      { title: 'Design a 10 V multiplier',
        md: '',
        question: { type: 'numeric', q: 'What multiplier resistance turns the 1 mA, 100 Ω movement into a 10 V voltmeter?',
          answer: 9900, unit: 'Ω', tolerance: 0.01,
          explain: '$R_{mult} = V/I_{fs} - R_m$ = 10 V / 1 mA − 100 Ω = **9.9 kΩ**.' } },
      { title: 'Build the voltmeter',
        md: 'Choose **Voltmeter** and the **10 V** range. Read the multiplier and the meter’s total resistance.',
        check: (s) => s.mode === 'voltmeter' && s.movement === '1mA' && near(s.range, 10, 0.001),
        apply: { mode: 'voltmeter', range: 10, value: 0.5 },
        record: [
          { key: 'Rmult', label: 'Multiplier $R_{mult}$', unit: 'Ω', expect: (s) => s.Rmult, tolerance: 0.01 },
          { key: 'Rv1', label: 'Voltmeter resistance', unit: 'Ω', expect: (s) => s.Rmeter, tolerance: 0.01 },
        ] },
      { title: 'A more sensitive movement',
        md: 'Keep the 10 V range but change the movement to **50 µA, 2 kΩ**.',
        check: (s) => s.mode === 'voltmeter' && s.movement === '50uA' && near(s.range, 10, 0.001),
        apply: { movement: '50uA' },
        record: [{ key: 'Rv2', label: 'Voltmeter resistance now', unit: 'Ω', expect: (s) => s.Rmeter, tolerance: 0.01 }],
        question: { type: 'numeric', q: 'What is the ohms-per-volt rating of a meter built on the 50 µA movement?',
          answer: 20000, unit: 'Ω/V', tolerance: 0.01,
          explain: '$S = 1/I_{fs}$ = 1 / 50 µA = **20 kΩ/V**, twenty times the 1 kΩ/V of the 1 mA movement — so it loads circuits twenty times less.' } },
      { title: 'Polarity',
        md: 'Switch on **Reverse the leads**.',
        check: (s) => s.reversed,
        apply: { reversed: true },
        question: { type: 'mcq', q: 'What happened, and why?',
          choices: [
            'The torque reversed and the pointer hit the zero stop: moving-coil meters are polarized',
            'The meter read the same: polarity does not matter',
            'The meter read twice as much',
            'The multiplier burned out',
          ], answer: 0,
          explain: 'Reversed current reverses the force on each coil side, driving the pointer below zero against its stop pin. A DMM would just show a minus sign.' } },
    ],
    conclusion:
      'One small movement became a 100 mA ammeter with a 1 Ω shunt and a 10 V voltmeter with a 9.9 kΩ multiplier. ' +
      'The ammeter ended up with a very **low** resistance (good, it goes in series); the voltmeter with a **high** one (good, it goes in parallel) — and the more sensitive 50 µA movement made a voltmeter twenty times better at not disturbing the circuit.',
  });
})();
