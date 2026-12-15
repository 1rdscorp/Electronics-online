/* Guided labs for Analog → Semiconductor devices. */
(function () {
  'use strict';
  const EL = window.EL;

  // Two steps per measurement point: set the supply, then record the meters.
  function diodePoint(Vs, tag, note) {
    return [
      { title: 'Set the supply to ' + Vs + ' V', md: 'Set the supply voltage $V_S$ to **' + Vs + ' V**.' + (note ? ' ' + note : ''),
        check: { key: 'Vs', op: 'approx', value: Vs, tol: 0.03 }, apply: { Vs: Vs },
        hint: 'Drag the supply slider, or click its value and type it in.' },
      { title: 'Record at ' + Vs + ' V', md: 'Read the two meters and record them. Enter the current **in mA** — for example, 15.2 µA is 0.0152 mA.',
        record: [
          { key: 'Vd' + tag, label: 'Diode voltage $V_D$', unit: 'V', expect: (s) => s.Vd, tolerance: 0.03 },
          { key: 'Id' + tag, label: 'Diode current $I_D$', unit: 'mA', expect: (s) => s.Id * 1000, tolerance: 0.05 },
        ] },
    ];
  }

  EL.lab({
    id: 'diode-iv-lab',
    subcategory: 'semiconductors',
    lesson: 'pn-junction-diode',
    title: 'Measuring a diode’s I–V curve',
    level: 'beginner',
    minutes: 25,
    intro:
      'A resistor’s current is proportional to its voltage. A diode’s is not — and in this lab you will measure exactly how. You will feed a silicon diode through a 1 kΩ resistor from an adjustable supply, record the diode voltage and current at several settings, plot them, and find the **knee**. Then you will repeat a measurement with a red LED and check the reverse direction.',
    objectives: [
      'Measure the forward I–V characteristic of a silicon diode',
      'Locate the knee voltage from your own data',
      'Compare the forward voltage of a silicon diode and an LED',
      'Observe the very small reverse current',
    ],
    equipment: ['Adjustable DC supply −10 V to +10 V', '1 kΩ series resistor', 'Silicon rectifier diode', 'Red LED', 'Ammeter (in series)', 'Voltmeter (across the diode)'],
    sim: { id: 'diode-iv-tracer', params: { Vs: 0, R: 1000, type: 'si' } },
    steps: [
      { title: 'Set up the circuit', md: 'Choose the **Silicon** diode and a **1 kΩ** series resistor. The ammeter measures the loop current; the voltmeter measures only the diode.',
        check: { all: [{ key: 'type', op: 'eq', value: 'si' }, { key: 'R', op: 'eq', value: 1000 }] }, apply: { type: 'si', R: 1000 },
        hint: 'Use the Diode buttons and the Series resistor menu under the bench.' },
      ...diodePoint(0.5, '1', 'This is below the knee.'),
      ...diodePoint(0.8, '2'),
      { title: 'Predict before you measure', md: 'The next setting is **2 V**. Before you touch the supply, work out what you expect: treat the conducting diode as a fixed 0.7 V drop and let the 1 kΩ resistor take the rest.',
        question: { type: 'numeric', q: 'With $V_S$ = 2 V and R = 1 kΩ, what current does the 0.7 V model predict (in mA)?',
          answer: 1.3, unit: 'mA', tolerance: 0.03,
          calc: '(2-0.7)/1e3',
          explain: '$I = (V_S - 0.7)/R = 1.3\\text{ V}/1\\text{ kΩ}$ = **1.3 mA**. Now measure it: you should find a few per cent more, because at this modest current the diode drops nearer 0.63 V than 0.7 V.' } },
      ...diodePoint(2, '3'),
      ...diodePoint(10, '4', 'This is the largest current in the lab — about 9 mA.'),
      { title: 'Plot and find the knee', md: 'Here are your four points, current against diode voltage. Raising the supply twenty-fold (0.5 V → 10 V) multiplied the current several hundred times, yet the diode voltage only rose by about 0.2 V.',
        plot: { x: ['Vd1', 'Vd2', 'Vd3', 'Vd4'], y: ['Id1', 'Id2', 'Id3', 'Id4'], xLabel: 'V_D (V)', yLabel: 'I_D (mA)', fit: false },
        question: { type: 'mcq', q: 'From your measurements, where is the knee of this silicon diode?',
          choices: ['About 0.6–0.7 V', 'About 0.2–0.3 V', 'About 1.8–2 V', 'There is no knee: the current is proportional to the voltage'], answer: 0,
          explain: 'Below about 0.6 V the current is tiny; above it, the current rises steeply while $V_D$ stays near 0.6–0.7 V. That is the knee of a silicon junction.' } },
      { title: 'Switch to the LED', md: 'Now choose the **Red LED** and set the supply to **5 V**. Watch it light up.',
        check: { all: [{ key: 'type', op: 'eq', value: 'led' }, { key: 'Vs', op: 'approx', value: 5, tol: 0.03 }] }, apply: { type: 'led', Vs: 5 } },
      { title: 'Record the LED', md: 'Record the LED voltage and current (current in mA).',
        record: [
          { key: 'VdLed', label: 'LED voltage $V_D$', unit: 'V', expect: (s) => s.Vd, tolerance: 0.03 },
          { key: 'IdLed', label: 'LED current $I_D$', unit: 'mA', expect: (s) => s.Id * 1000, tolerance: 0.05 },
        ] },
      { title: 'Compare', md: 'Compare the LED voltage with the silicon diode voltage you measured at a similar current.',
        question: { type: 'mcq', q: 'How does the red LED’s forward voltage compare with the silicon diode’s?',
          choices: ['It is roughly 2½ to 3 times larger (≈1.7–2 V instead of ≈0.65 V)', 'It is about the same', 'It is smaller', 'It is about ten times larger'], answer: 0,
          explain: 'An LED is made from a different semiconductor whose electrons release more energy when they recombine — enough to make visible light. That larger energy step shows up as a larger forward voltage, about 1.7–2 V for red.' } },
      { title: 'Reverse bias', md: 'Go back to the **Silicon** diode and set the supply to **−5 V**, so the cathode is now the positive end.',
        check: { all: [{ key: 'type', op: 'eq', value: 'si' }, { key: 'Vs', op: 'approx', value: -5, tol: 0.05 }] }, apply: { type: 'si', Vs: -5 },
        question: { type: 'mcq', q: 'With the diode reverse-biased at −5 V, what do the meters show?',
          choices: ['Almost no current, and nearly all 5 V across the diode', 'About 4.3 mA and 0.7 V across the diode', 'About 5 mA and 0 V across the diode', 'The diode breaks down'], answer: 0,
          explain: 'A reverse-biased junction only passes a minority-carrier leakage current — far below a microamp for silicon — so there is no voltage across the resistor and the whole supply appears across the diode.' } },
    ],
    conclusion:
      'You measured the classic diode curve: almost no current below about 0.6 V, then a steep rise with the voltage staying close to 0.65–0.7 V. That is why the **0.7 V model** works so well. A red LED behaves the same way but with a forward voltage near 2 V, and in reverse a silicon diode passes practically nothing until breakdown. Try the germanium diode and the Zener on the tracer to see how their curves differ.',
  });

  /* ------------------------------------------------------------------ BJT β */

  function betaPoint(uA, n) {
    const tag = String(n);
    return [
      { title: 'Set the base current to ' + uA + ' µA', md: 'Adjust the base supply $V_{BB}$ until the base current is about **' + uA + ' µA** (anything from ' + (uA - 1) + ' to ' + (uA + 1) + ' µA is fine).',
        check: { key: 'IB', op: 'between', min: (uA - 1) * 1e-6, max: (uA + 1) * 1e-6 }, apply: { IB: uA * 1e-6 },
        hint: 'With $R_B$ = 100 kΩ, each extra volt of $V_{BB}$ adds about 10 µA. You need roughly $V_{BB}$ ≈ 0.7 V + ' + uA + ' µA × 100 kΩ = ' + (0.7 + uA * 0.1).toFixed(1) + ' V.' },
      { title: 'Record at ' + uA + ' µA', md: 'Record the base current (µA) and the collector current (mA), then work out $\\beta = I_C / I_B$. Remember to convert: 1 mA = 1000 µA.',
        record: [
          { key: 'IB' + tag, label: 'Base current $I_B$', unit: 'µA', expect: (s) => s.IB * 1e6, tolerance: 0.03 },
          { key: 'IC' + tag, label: 'Collector current $I_C$', unit: 'mA', expect: (s) => s.IC * 1000, tolerance: 0.03 },
          { key: 'b' + tag, label: 'Current gain β', unit: '', expect: (s, d) => (d['IC' + tag] && d['IB' + tag] ? (d['IC' + tag] * 1000) / d['IB' + tag] : s.IC / s.IB), tolerance: 0.04 },
        ] },
    ];
  }

  EL.lab({
    id: 'bjt-beta-lab',
    subcategory: 'semiconductors',
    lesson: 'bjt',
    title: 'Measuring a transistor’s current gain',
    level: 'intermediate',
    minutes: 25,
    intro:
      'In this lab you drive an NPN transistor with known base currents, measure the collector current that results and calculate the current gain $\\beta = I_C / I_B$. Then you push the base current up until the transistor **saturates** and see why β stops applying.',
    objectives: [
      'Set the base current of a transistor with a base supply and resistor',
      'Measure $I_C$ for several values of $I_B$ and calculate β',
      'Use β to predict the collector current',
      'Recognise saturation and find the largest collector current $V_{CC}/R_C$',
    ],
    equipment: ['NPN small-signal transistor', 'Base supply 0–12 V ($V_{BB}$) and 100 kΩ base resistor', 'Collector supply 12 V ($V_{CC}$) and 1 kΩ collector resistor', 'Microammeter (base), milliammeter (collector), voltmeter ($V_{CE}$)'],
    sim: { id: 'bjt-bench', params: { VBB: 0, RB: 100000, VCC: 12, RC: 1000 } },
    steps: [
      { title: 'Set up the bench', md: 'Make sure $V_{CC}$ = **12 V**, $R_C$ = **1 kΩ** and $R_B$ = **100 kΩ**.',
        check: { all: [{ key: 'VCC', op: 'approx', value: 12, tol: 0.05 }, { key: 'RC', op: 'eq', value: 1000 }, { key: 'RB', op: 'eq', value: 100000 }] },
        apply: { VCC: 12, RC: 1000, RB: 100000 } },
      { title: 'Below the turn-on voltage', md: 'Set $V_{BB}$ to **0.5 V** and look at the meters.',
        check: { key: 'VBB', op: 'approx', value: 0.5, tol: 0.02 }, apply: { VBB: 0.5 },
        question: { type: 'mcq', q: 'With $V_{BB}$ = 0.5 V, what state is the transistor in?',
          choices: ['Cutoff: $I_B \\approx 0$, $I_C \\approx 0$ and $V_{CE} \\approx V_{CC}$', 'Active: $I_C = \\beta I_B$', 'Saturation: $V_{CE} \\approx 0.2$ V', 'Breakdown'], answer: 0,
          explain: '0.5 V is not enough to forward-bias the base–emitter junction (it needs about 0.6–0.7 V), so no base current flows and the transistor is **off**. With no current through $R_C$, the full 12 V appears across the transistor.' } },
      ...betaPoint(20, 1),
      ...betaPoint(40, 2),
      ...betaPoint(60, 3),
      { title: 'Plot IC against IB', md: 'Your points should lie close to a straight line through the origin. The dashed best-fit line’s slope is in mA per µA, so multiply it by 1000 to get β.',
        plot: { x: ['IB1', 'IB2', 'IB3'], y: ['IC1', 'IC2', 'IC3'], xLabel: 'I_B (µA)', yLabel: 'I_C (mA)' },
        question: { type: 'numeric', q: 'Using your measured β, predict the collector current for a base current of **50 µA** (in mA).',
          answer: 7.7, unit: 'mA', tolerance: 0.06,
          calc: '155*50e-6',
          explain: 'With β ≈ 150–160, $I_C = \\beta I_B$ ≈ 155 × 50 µA ≈ **7.7 mA**. You can check it on the bench.' } },
      { title: 'Drive it into saturation', md: 'Now turn $V_{BB}$ right up to **12 V**, giving more than 100 µA of base current, and watch $V_{CE}$.',
        check: { all: [{ key: 'VBB', op: 'gte', value: 11.5 }, { key: 'region', op: 'eq', value: 'saturation' }] }, apply: { VBB: 12 },
        hint: 'Drag the base-supply slider to the right-hand end. $V_{CE}$ should fall below about 0.25 V.' },
      { title: 'Record saturation', md: 'Record the collector current, the collector–emitter voltage and the ratio $I_C/I_B$ shown on the bench.',
        record: [
          { key: 'ICs', label: 'Collector current $I_C$', unit: 'mA', expect: (s) => s.IC * 1000, tolerance: 0.03 },
          { key: 'VCEs', label: 'Collector–emitter voltage $V_{CE}$', unit: 'V', expect: (s) => s.VCE, tolerance: 0.12 },
          { key: 'ratio', label: 'Ratio $I_C / I_B$', unit: '', expect: (s) => s.IC / s.IB, tolerance: 0.05 },
        ] },
      { title: 'Why did β “drop”?', md: 'Compare the ratio you just recorded with the β you measured earlier.',
        question: { type: 'mcq', q: 'In saturation, $I_C/I_B$ is well below the β you measured earlier. What is limiting the collector current?',
          choices: ['$R_C$ and $V_{CC}$: almost the whole supply is across $R_C$, so $I_C$ cannot exceed about $V_{CC}/R_C$', 'The transistor has been damaged', 'β falls because the base current is too small', 'The base resistor'], answer: 0,
          explain: 'With $V_{CE}$ ≈ 0.1–0.2 V, $R_C$ has about 11.8 V across it, so $I_C$ ≈ 11.8 V / 1 kΩ ≈ 11.8 mA. Extra base current cannot push more current through $R_C$; the transistor is simply a closed switch.' } },
      { title: 'Predict a new limit', md: 'Use what you found to predict the saturation current with a different collector resistor. Then try it on the bench.',
        question: { type: 'numeric', q: 'If $R_C$ is changed to **2.2 kΩ** (with $V_{CC}$ = 12 V and $V_{CE(sat)}$ ≈ 0.2 V), what is the saturation collector current (in mA)?',
          answer: 5.36, unit: 'mA', tolerance: 0.04,
          calc: '(12-0.2)/2.2e3',
          explain: '$I_{C(sat)} \\approx (V_{CC} - V_{CE(sat)})/R_C = 11.8/2200$ ≈ **5.4 mA**. A smaller base current (about 35 µA with β ≈ 155) is now enough to saturate the transistor.' } },
    ],
    conclusion:
      'In the active region the collector current followed the base current closely, with $\\beta = I_C/I_B$ around 150–160 for this transistor (it varies a little with the operating point). Once $\\beta I_B$ asked for more than $V_{CC}/R_C$ could supply, the transistor **saturated**: $V_{CE}$ fell to about 0.1–0.2 V and $I_C$ stopped rising. That is exactly the condition a transistor switch is designed for — overdrive the base so it saturates even if β is low.',
  });
})();
