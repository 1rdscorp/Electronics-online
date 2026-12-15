/* AC & Reactive Circuits — guided labs. */
(function () {
  'use strict';
  const SUB = 'ac-circuits';
  const near = (a, b, rel) => Math.abs(a - b) <= Math.abs(b) * (rel || 0.005);
  /** Only accept a reading when the bench is at the frequency the step asks for. */
  const atF = (F, fn) => (s, d) => (Math.abs(s.f - F) <= F * 0.03 ? fn(s, d) : -1e9);
  /** The reactance bench as the measuring steps need it: the 1 µF capacitor on 5 V, at frequency F. */
  const capAt = (F) => (s) => s.comp === 'C' && near(s.C, 1e-6) && Math.abs(s.V - 5) < 0.01 && near(s.f, F, 0.03);
  const setCap = (F) => ({ comp: 'C', C: 1e-6, V: 5, f: F });

  /* ------------------------------------------------------------------ RC charging */
  EL.lab({
    id: 'rc-charging-lab',
    subcategory: SUB,
    lesson: 'rc-time-constant',
    title: 'Measuring the RC time constant',
    level: 'intermediate',
    minutes: 25,
    intro:
      'You will charge and discharge a capacitor through a resistor while an oscilloscope records the capacitor voltage. By reading the time it takes to reach 63 % of the supply you will **measure** the time constant, compare it with the calculated ${R}{C}$ for two different combinations, and then drive the circuit with a square wave to see what long and short time constants do to a waveform.',
    objectives: [
      'Measure τ as the time for $v_C$ to reach 63.2 % of the supply',
      'Show that the measured τ equals ${R}{C}$ for two different R–C pairs',
      'Confirm that a discharging capacitor falls to 36.8 % in one time constant',
      'Compare the response to a square wave when τ is short and when it is long',
    ],
    equipment: [
      '10 V DC supply with a two-way switch (A = charge, B = discharge)',
      'Resistors: 1 kΩ, 4.7 kΩ, 10 kΩ',
      'Capacitors: 1 µF, 10 µF, 47 µF',
      'Square-wave generator',
      'Oscilloscope (CH1 across C, CH2 across R) with a time cursor',
    ],
    sim: { id: 'rc-scope', params: { mode: 'step', R: 10000, C: 10e-6 } },
    steps: [
      {
        title: 'Set up the bench',
        md: 'Set **Source** to **Switch** (a 10 V supply and a two-way switch). Set **R = 10 kΩ** and **C = 10 µF**. The switch starts in position **B**, so the capacitor is empty.',
        check: (s) => s.mode === 'step' && near(s.R, 10000) && near(s.C, 10e-6),
        apply: { mode: 'step', R: 10000, C: 10e-6 },
        hint: 'Use the **Source** buttons, then the R and C sliders under the scope.',
      },
      {
        title: 'Predict',
        md: 'Before measuring, calculate what the time constant should be.',
        question: {
          type: 'numeric',
          q: 'What is $\\tau = {R}{C}$ for 10 kΩ and 10 µF?',
          answer: 0.1,
          unit: 's',
          calc: '10e3*10e-6',
          explain: '$\\tau = 10\\,000 \\times 10 \\times 10^{-6} = 0.1$ s = 100 ms. The capacitor should be practically full after 5τ = 0.5 s.',
        },
      },
      {
        title: 'Charge the capacitor',
        md: 'Throw the switch to **A**. The scope triggers and records one sweep: CH1 ($v_C$) climbs while CH2 ($v_R$, which is proportional to the current) decays. Wait until the sweep has finished.',
        check: (s) => s.mode === 'step' && s.sw === 'A' && s.swept && near(s.R, 10000) && near(s.C, 10e-6),
        apply: { sw: 'A' },
        hint: 'The **A · charge** and **B · discharge** buttons are under the scope, beside **Source**. They only show while the source is set to **Switch**.',
      },
      {
        title: 'Measure τ',
        md:
          'Drag the cursor across the screen (or use the **Cursor** slider) until **$v_C$ at cursor** reads **6.32 V** — 63.2 % of 10 V. The **Cursor Δt** readout is then one time constant.\n\n' +
          'Record your calculated ${R}{C}$ and your measured τ, both in milliseconds.',
        record: [
          { key: 'RC1', label: 'Calculated ${R}{C}$', unit: 'ms', expect: 100, tolerance: 0.02 },
          { key: 'tau1', label: 'Measured τ (time to reach 6.32 V)', unit: 'ms', expect: (s) => s.tau * 1000, tolerance: 0.06 },
        ],
        hint: 'You do not need to hit 6.32 V exactly — anything from about 6.2 V to 6.4 V gives a good reading. Turn off the **τ markers** if you want to measure without help.',
      },
      {
        title: 'Change the components',
        md: 'Now set **R = 4.7 kΩ** and **C = 47 µF**. Changing a component empties the capacitor and puts the switch back to B.',
        check: (s) => s.mode === 'step' && near(s.R, 4700) && near(s.C, 47e-6),
        apply: { R: 4700, C: 47e-6 },
      },
      {
        title: 'Charge again',
        md: 'Throw the switch to **A** and let the sweep finish. Notice that the time/div setting has changed to fit the new, longer time constant.',
        check: (s) => s.mode === 'step' && s.sw === 'A' && s.swept && near(s.R, 4700) && near(s.C, 47e-6),
        apply: { sw: 'A' },
      },
      {
        title: 'Measure τ again',
        md: 'Calculate ${R}{C}$ for the new pair, then use the cursor to measure the time to 6.32 V as before.',
        record: [
          { key: 'RC2', label: 'Calculated ${R}{C}$', unit: 'ms', expect: 220.9, tolerance: 0.02 },
          { key: 'tau2', label: 'Measured τ (time to reach 6.32 V)', unit: 'ms', expect: (s) => s.tau * 1000, tolerance: 0.06 },
        ],
        hint: '${R}{C} = 4700 \\times 47 \\times 10^{-6}$ s. Multiply by 1000 for milliseconds.',
      },
      {
        title: 'Compare measurement and theory',
        md: 'Each point plots your measured τ against the calculated ${R}{C}$. The dashed line is the best straight line through the origin.',
        plot: { x: ['RC1', 'RC2'], y: ['tau1', 'tau2'], xLabel: 'RC (ms)', yLabel: 'measured τ (ms)' },
        question: {
          type: 'mcq',
          q: 'The slope of the line is close to 1. What does that tell you?',
          choices: ['The measured time constant equals RC', 'τ does not depend on R', 'τ is twice RC', 'The capacitor charges at a constant rate'],
          answer: 0,
          explain: 'A slope of 1 through the origin means measured τ = RC for both pairs: the time constant is set by the product of R and C.',
        },
      },
      {
        title: 'Discharge',
        md: 'With the capacitor charged, throw the switch to **B**. The capacitor now discharges through R: $v_C$ falls and the resistor voltage (CH2) goes **negative**, because the current has reversed.',
        check: (s) => s.mode === 'step' && s.sw === 'B' && s.swept && s.v0 > 8,
        apply: { sw: 'B' },
        hint: 'If the capacitor was not charged first, switch to A, wait for the sweep, then switch to B.',
      },
      {
        title: 'Measure the discharge',
        md: 'Set the cursor to one time constant (**Cursor Δt** = τ, the same time you measured before) and read the capacitor voltage there.',
        record: [{ key: 'vTau', label: '$v_C$ one time constant into the discharge', unit: 'V', expect: (s) => s.v0 * Math.exp(-1), tolerance: 0.05 }],
        hint: 'It should be about 36.8 % of the voltage the discharge started from.',
      },
      {
        title: 'Square wave: short time constant',
        md: 'Switch the source to **Square wave**, set **R = 1 kΩ**, **C = 1 µF** and the generator to **50 Hz**. Now τ = 1 ms, while each half-cycle lasts 10 ms.',
        check: (s) => s.mode === 'square' && near(s.R, 1000) && near(s.C, 1e-6) && near(s.f, 50, 0.01),
        apply: { mode: 'square', R: 1000, C: 1e-6, f: 50 },
      },
      {
        title: 'What do you see?',
        md: 'Look at both channels for a couple of sweeps.',
        question: {
          type: 'mcq',
          q: 'With τ ten times shorter than each half-cycle, what does the resistor voltage (CH2) look like?',
          choices: ['A copy of the square wave', 'Sharp spikes at each edge of the square wave, decaying to zero', 'A triangle wave', 'A flat line at 5 V'],
          answer: 1,
          explain: 'The capacitor charges and discharges completely within each half-cycle, so the current — and the voltage across R — is only a brief spike after each edge. The capacitor voltage is a square wave with rounded corners.',
        },
      },
      {
        title: 'Square wave: long time constant',
        md: 'Keep R and C the same and raise the generator to **5 kHz**. Each half-cycle now lasts only 0.1 ms — a tenth of τ.',
        check: (s) => s.mode === 'square' && near(s.R, 1000) && near(s.C, 1e-6) && near(s.f, 5000, 0.01),
        apply: { f: 5000 },
      },
      {
        title: 'What changed?',
        md: 'The trace drifts at first: $v_C$ needs about five time constants, some ten sweeps here, to settle. Wait until it stops drifting (the **4×** speed setting beside the play button gets there sooner), then compare with what you saw at 50 Hz.',
        question: {
          type: 'mcq',
          q: 'With τ ten times **longer** than each half-cycle, what does the capacitor voltage (CH1) look like once it has settled?',
          choices: ['A full 0–10 V square wave', 'Narrow spikes', 'A small triangle wave around 5 V, the average of the input', 'A steady 10 V'],
          answer: 2,
          explain: 'The capacitor only moves a little before the input reverses, so $v_C$ ramps up and down slightly around the input’s average (5 V) — an integrator. Almost the whole square wave appears across R, which is how a coupling capacitor passes signals.',
        },
      },
    ],
    conclusion:
      'You measured the time constant directly as the time to reach 63.2 % and found it equal to ${R}{C}$ for two quite different pairs, and saw the discharge fall to 36.8 % in the same time. With a square wave, a **short** τ turned the edges into spikes across R, while a **long** τ left only a small triangle across C and passed the waveform to R. Those two behaviours — differentiating and integrating/coupling — appear all over electronics.',
  });

  /* ------------------------------------------------------------------ Reactance */
  EL.lab({
    id: 'reactance-lab',
    subcategory: SUB,
    lesson: 'capacitive-reactance',
    title: 'Capacitive reactance and frequency',
    level: 'intermediate',
    minutes: 20,
    intro:
      'A capacitor’s opposition to AC depends on frequency. In this lab you connect a 1 µF capacitor to a variable-frequency source, measure the current at several frequencies, and use your readings to show that the capacitive reactance is inversely proportional to frequency. Finally you swap in an inductor to see the opposite behaviour.',
    objectives: [
      'Measure the current through a capacitor at four frequencies',
      'Calculate $X_C = V/I$ from measurements and compare with $1/(2\\pi {f}{C})$',
      'Show from a graph that current is proportional to frequency, so $X_C \\propto 1/f$',
      'Contrast the behaviour of an inductor',
    ],
    equipment: ['Sine-wave generator, 5 V rms, 20 Hz – 2 kHz', '1 µF capacitor', '100 mH inductor', 'AC ammeter', 'Two-channel oscilloscope'],
    sim: { id: 'reactance-explorer', params: { comp: 'C', C: 1e-6, V: 5, range: 2000, f: 500 } },
    steps: [
      {
        title: 'Set up the bench',
        md: 'Choose the **Capacitor**, set **C = 1 µF**, the source to **5 V rms**, and the frequency axis to **2 kHz**.',
        check: (s) => s.comp === 'C' && near(s.C, 1e-6) && Math.abs(s.V - 5) < 0.01 && s.range === 2000,
        apply: { comp: 'C', C: 1e-6, V: 5, range: 2000 },
      },
      {
        title: 'Predict',
        md: 'Before measuring, work out what to expect at the lowest test frequency.',
        question: {
          type: 'numeric',
          q: 'What is the reactance of a 1 µF capacitor at **200 Hz**?',
          answer: 795.8,
          unit: 'Ω',
          calc: '1/(2*pi*200*1e-6)',
          explain: '$X_C = \\frac{1}{2\\pi \\times 200 \\times 10^{-6}} = 796$ Ω, so with 5 V the current should be about $5/796 = 6.3$ mA.',
        },
      },
      {
        title: 'Measure at 200 Hz',
        md: 'Set the frequency to **200 Hz** and read the ammeter (**Current I (rms)**). Record the frequency and the current in milliamps.',
        check: capAt(200),
        apply: setCap(200),
        okText: 'The bench is at 200 Hz. Now record the readings.',
        record: [
          { key: 'f1', label: 'Frequency', unit: 'Hz', expect: atF(200, (s) => s.f), tolerance: 0.02 },
          { key: 'I1', label: 'Current $I$', unit: 'mA', expect: atF(200, (s) => s.I * 1000), tolerance: 0.04 },
        ],
        hint: 'Drag the **Frequency f** slider; the value shows beside it. The arrow keys move it in small steps. If a reading is refused, check the frequency is within a few hertz of 200 Hz.',
      },
      {
        title: 'Measure at 500 Hz',
        md: 'Now set **500 Hz** and record again.',
        check: capAt(500),
        apply: setCap(500),
        okText: 'The bench is at 500 Hz. Now record the readings.',
        record: [
          { key: 'f2', label: 'Frequency', unit: 'Hz', expect: atF(500, (s) => s.f), tolerance: 0.02 },
          { key: 'I2', label: 'Current $I$', unit: 'mA', expect: atF(500, (s) => s.I * 1000), tolerance: 0.04 },
        ],
      },
      {
        title: 'Measure at 1 kHz',
        md: 'Set **1000 Hz** and record.',
        check: capAt(1000),
        apply: setCap(1000),
        okText: 'The bench is at 1 kHz. Now record the readings.',
        record: [
          { key: 'f3', label: 'Frequency', unit: 'Hz', expect: atF(1000, (s) => s.f), tolerance: 0.02 },
          { key: 'I3', label: 'Current $I$', unit: 'mA', expect: atF(1000, (s) => s.I * 1000), tolerance: 0.04 },
        ],
      },
      {
        title: 'Measure at 2 kHz',
        md: 'Finally set **2000 Hz** (the top of the axis) and record.',
        check: capAt(2000),
        apply: setCap(2000),
        okText: 'The bench is at 2 kHz. Now record the readings.',
        record: [
          { key: 'f4', label: 'Frequency', unit: 'Hz', expect: atF(2000, (s) => s.f), tolerance: 0.02 },
          { key: 'I4', label: 'Current $I$', unit: 'mA', expect: atF(2000, (s) => s.I * 1000), tolerance: 0.04 },
        ],
      },
      {
        title: 'Plot current against frequency',
        md: 'Here are your four readings, with the best straight line through the origin.',
        plot: { x: ['f1', 'f2', 'f3', 'f4'], y: ['I1', 'I2', 'I3', 'I4'], xLabel: 'f (Hz)', yLabel: 'I (mA)' },
        question: {
          type: 'mcq',
          q: 'The points lie on a straight line through the origin. What does that say about the reactance $X_C = V/I$?',
          choices: ['$X_C$ is constant', '$X_C$ is proportional to $f$', '$X_C$ is inversely proportional to $f$', '$X_C$ depends only on the voltage'],
          answer: 2,
          explain: 'Current is proportional to frequency, and $X_C = V/I$ with V fixed — so $X_C$ is proportional to $1/f$. Double the frequency, half the reactance.',
        },
      },
      {
        title: 'Reactance from your readings',
        md: 'Use your 1 kHz reading to calculate the reactance: $X_C = V/I$ with V = 5 V (remember your current is in mA).',
        record: [{ key: 'Xc3', label: '$X_C$ at 1 kHz', unit: 'Ω', expect: (s, d) => 5 / (d.I3 / 1000), tolerance: 0.04 }],
        hint: '$X_C = 5 / (I_3 \\times 10^{-3})$. The formula predicts $1/(2\\pi \\times 1000 \\times 10^{-6}) = 159$ Ω.',
      },
      {
        title: 'Extrapolate',
        md: 'Your graph only goes to 2 kHz, but the pattern lets you predict beyond it.',
        question: {
          type: 'numeric',
          q: 'Without measuring, what would the reactance of the same capacitor be at **4 kHz**?',
          answer: 39.8,
          unit: 'Ω',
          calc: { expr: '159/4', label: 'A quarter of the 159 Ω it has at 1 kHz' },
          explain: 'Four times the frequency of 1 kHz, so a quarter of 159 Ω: about **39.8 Ω**.',
        },
      },
      {
        title: 'Swap in an inductor',
        md: 'Choose the **Inductor** and set **L = 100 mH**. Sweep the frequency slowly from low to high and watch the current readout and the scope. Then record the current at **200 Hz** and at **2000 Hz**, in milliamps.',
        check: (s) => s.comp === 'L' && near(s.L, 0.1),
        apply: { comp: 'L', L: 0.1 },
        record: [
          { key: 'IL1', label: 'Inductor current at 200 Hz', unit: 'mA', expect: 39.79, tolerance: 0.04 },
          { key: 'IL4', label: 'Inductor current at 2 kHz', unit: 'mA', expect: 3.979, tolerance: 0.04 },
        ],
        hint: 'The source is still 5 V rms. Read **Current I (rms)** with the frequency slider at 200 Hz, then again at 2000 Hz.',
      },
      {
        title: 'Compare',
        md: 'Think about what you saw.',
        question: {
          type: 'mcq',
          q: 'As the frequency rises, the current through the inductor…',
          choices: ['rises, just like the capacitor', 'falls, because $X_L = 2\\pi {f}{L}$ grows with frequency', 'stays constant', 'drops to zero at every frequency'],
          answer: 1,
          explain: 'An inductor’s reactance is proportional to frequency, so its current falls as $f$ rises — the mirror image of the capacitor. Your two readings show it: ten times the frequency gave a tenth of the current. On the scope the current now lags the voltage by 90° instead of leading it.',
        },
      },
    ],
    conclusion:
      'Your measurements showed the capacitor current rising in proportion to frequency, so the reactance $X_C = V/I$ falls as $1/f$ — exactly what $X_C = 1/(2\\pi {f}{C})$ predicts. An inductor does the opposite: $X_L = 2\\pi {f}{L}$ rises with frequency. That contrast is the basis of every filter, crossover network and tuned circuit you will meet.',
  });
})();
