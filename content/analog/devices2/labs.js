/* Guided labs for Stage 2 semiconductor devices: Zener regulator, transistor switch, rectifier filter. */
(function () {
  'use strict';
  const SUB = 'semiconductors';
  const near = (a, b, rel) => Math.abs(a - b) <= Math.abs(b) * (rel || 0.01) + 1e-12;
  /** Only accept a reading when the bench is set up as the step asks (otherwise the expected value is unreachable). */
  const when = (cond, fn) => (s, d) => (cond(s) ? fn(s, d) : -1e9);

  /* ============================================================ Zener regulator */
  const zAt = (Vin, load, RL, RS) => (s) => near(s.Vin, Vin, 0.005) && s.load === load && (!load || near(s.RL, RL)) && near(s.RS, RS || 220) && near(s.Vz, 5.1);
  EL.lab({
    id: 'zener-regulator-lab',
    subcategory: SUB,
    lesson: 'special-diodes',
    title: 'Testing a Zener regulator',
    level: 'intermediate',
    minutes: 25,
    intro:
      'You will build a 5.1 V Zener shunt regulator on the bench and put it through the tests every regulator gets: how much the output moves when the **input** changes (line regulation), how much it sags when you add a **load** (load regulation), how much load current it can deliver before it **drops out**, and what happens to the Zener when the input is high and the load is removed.',
    objectives: [
      'Measure the line regulation and the load regulation of a Zener regulator',
      'Find the maximum load current and see the output collapse when the Zener current falls below the knee',
      'Relate the measurements to $I_S = I_Z + I_L$ and check the worst-case Zener dissipation',
    ],
    equipment: ['Variable DC supply 0–25 V', '5.1 V, 0.5 W Zener diode', 'Series resistors 100 Ω and 220 Ω (0.5 W)', 'Load resistors 1 kΩ, 180 Ω, 150 Ω with a switch', 'Three ammeters and a voltmeter'],
    sim: { id: 'zener-regulator', params: { Vin: 12, RS: 220, Vz: 5.1, RL: 1000, load: false, graph: 'line' } },
    steps: [
      {
        title: 'Set up the regulator',
        md: 'Set the supply to **12 V**, $R_S$ to **220 Ω** and the Zener to **5.1 V**. Leave the load **switched off**.',
        check: zAt(12, false, 0, 220),
        apply: { Vin: 12, RS: 220, Vz: 5.1, load: false, RL: 1000, graph: 'line' },
        hint: 'Use the supply slider, the $R_S$ and Zener selectors, and the load switch.',
      },
      {
        title: 'No-load readings',
        md: 'With no load, every bit of the current through $R_S$ has to go through the Zener. Read the meters.',
        check: zAt(12, false, 0, 220),
        apply: { Vin: 12, RS: 220, Vz: 5.1, load: false },
        record: [
          { key: 'VNL', label: 'Output voltage $V_{NL}$ (no load, 12 V in)', unit: 'V', expect: when(zAt(12, false, 0, 220), (s) => s.Vout), tolerance: 0.01 },
          { key: 'IS0', label: 'Current through $R_S$ (no load)', unit: 'mA', expect: when(zAt(12, false, 0, 220), (s) => s.IS * 1000), tolerance: 0.03 },
          { key: 'IZ0', label: 'Zener current (no load)', unit: 'mA', expect: when(zAt(12, false, 0, 220), (s) => s.IZ * 1000), tolerance: 0.03 },
        ],
        question: { type: 'numeric', q: 'Check the current through $R_S$ with Ohm’s law: what is $(12 - V_{NL})/220\\ \\Omega$ if $V_{NL}$ = 5.18 V?', answer: 31.0, unit: 'mA', tolerance: 0.03, explain: '$(12 - 5.18)/220 = 31.0$ mA — the same as the ammeter, and all of it flows in the Zener because there is no load.' },
      },
      {
        title: 'Line regulation: low input',
        md: 'Turn the supply down to **10 V**. Watch the output: it hardly moves.',
        check: zAt(10, false, 0, 220),
        apply: { Vin: 10 },
        record: [{ key: 'V10', label: 'Output at 10 V in', unit: 'V', expect: when(zAt(10, false, 0, 220), (s) => s.Vout), tolerance: 0.01 }],
      },
      {
        title: 'Line regulation: high input',
        md: 'Now turn the supply up to **15 V**.',
        check: zAt(15, false, 0, 220),
        apply: { Vin: 15 },
        record: [{ key: 'V15', label: 'Output at 15 V in', unit: 'V', expect: when(zAt(15, false, 0, 220), (s) => s.Vout), tolerance: 0.01 }],
      },
      {
        title: 'Work out the line regulation',
        md: 'The input changed by 5 V. Line regulation is $\\Delta V_{out}/\\Delta V_{in} \\times 100\\%$.',
        record: [{ key: 'lineReg', label: 'Line regulation $(V_{15} - V_{10})/5 \\times 100$', unit: '%', expect: (s, d) => ((d.V15 - d.V10) / 5) * 100, tolerance: 0.1 }],
        hint: 'Subtract your two readings, divide by 5 V and multiply by 100. Expect a few percent.',
        question: { type: 'mcq', q: 'The output moved by roughly 3 % of the input change. What in the circuit sets that figure?', choices: [
          'The Zener’s small dynamic impedance $Z_Z$ forming a divider with $R_S$ for changes',
          'The load resistor',
          'The ammeters',
          'The Zener’s power rating',
        ], answer: 0, explain: 'For changes, $R_S$ and the Zener impedance (a few ohms) form a voltage divider: $\\Delta V_{out} \\approx \\Delta V_{in} \\cdot Z_Z/(R_S + Z_Z)$. With $Z_Z$ ≈ 7 Ω and 220 Ω that is about 3 %.' },
      },
      {
        title: 'Add a load',
        md: 'Set the supply back to **12 V**, choose $R_L$ = **1 kΩ** and switch the load **on**.',
        check: zAt(12, true, 1000, 220),
        apply: { Vin: 12, RL: 1000, load: true },
        record: [
          { key: 'VFL', label: 'Output with the 1 kΩ load', unit: 'V', expect: when(zAt(12, true, 1000, 220), (s) => s.Vout), tolerance: 0.01 },
          { key: 'IL1k', label: 'Load current (1 kΩ)', unit: 'mA', expect: when(zAt(12, true, 1000, 220), (s) => s.IL * 1000), tolerance: 0.03 },
          { key: 'IZ1k', label: 'Zener current (1 kΩ)', unit: 'mA', expect: when(zAt(12, true, 1000, 220), (s) => s.IZ * 1000), tolerance: 0.03 },
        ],
        hint: 'Notice that $I_S$ barely changed: the Zener simply gave up the current the load now takes.',
      },
      {
        title: 'Work out the load regulation',
        md: 'Load regulation compares the no-load and full-load outputs: $(V_{NL} - V_{FL})/V_{FL} \\times 100\\%$.',
        record: [{ key: 'loadReg', label: 'Load regulation', unit: '%', expect: (s, d) => ((d.VNL - d.VFL) / d.VFL) * 100, tolerance: 0.1 }],
      },
      {
        title: 'Heavier load',
        md: 'Reduce $R_L$ to **180 Ω**. The load now takes most of the current through $R_S$.',
        check: zAt(12, true, 180, 220),
        apply: { RL: 180 },
        record: [
          { key: 'V180', label: 'Output with 180 Ω', unit: 'V', expect: when(zAt(12, true, 180, 220), (s) => s.Vout), tolerance: 0.01 },
          { key: 'IL180', label: 'Load current (180 Ω)', unit: 'mA', expect: when(zAt(12, true, 180, 220), (s) => s.IL * 1000), tolerance: 0.03 },
          { key: 'IZ180', label: 'Zener current (180 Ω)', unit: 'mA', expect: when(zAt(12, true, 180, 220), (s) => s.IZ * 1000), tolerance: 0.05 },
        ],
      },
      {
        title: 'Past the limit',
        md: 'Reduce $R_L$ to **150 Ω**. The load now asks for more than $R_S$ can supply.',
        check: zAt(12, true, 150, 220),
        apply: { RL: 150 },
        record: [
          { key: 'V150', label: 'Output with 150 Ω', unit: 'V', expect: when(zAt(12, true, 150, 220), (s) => s.Vout), tolerance: 0.01 },
          { key: 'IL150', label: 'Load current (150 Ω)', unit: 'mA', expect: when(zAt(12, true, 150, 220), (s) => s.IL * 1000), tolerance: 0.03 },
        ],
        question: { type: 'mcq', q: 'Why did the output fall noticeably this time?', choices: [
          'The Zener current dropped below its knee current, so the Zener stopped regulating',
          'The Zener overheated and failed',
          'The supply voltage fell',
          'The series resistor burned out',
        ], answer: 0, explain: 'About 31 mA is available through $R_S$. A 150 Ω load at 5.1 V would need 34 mA, leaving nothing for the Zener. With less than its knee current the Zener is just an open circuit, and $R_S$ and $R_L$ become an ordinary voltage divider.' },
      },
      {
        title: 'Plot the load test',
        md: 'Your three loaded readings show the output staying flat and then falling away once the Zener runs out of current.',
        plot: { x: ['IL1k', 'IL180', 'IL150'], y: ['VFL', 'V180', 'V150'], xLabel: 'load current (mA)', yLabel: 'V_out (V)', fit: false },
        question: { type: 'numeric', q: 'Estimate the maximum load current for this regulator at 12 V in: $I_{L(max)} \\approx I_S - I_{ZK}$ with $I_S$ ≈ 31 mA and $I_{ZK}$ ≈ 1 mA.', answer: 30, unit: 'mA', tolerance: 0.05, explain: 'About 30 mA. Any more and the Zener falls out of breakdown. To deliver more, use a smaller $R_S$ — but then check the Zener power with no load.' },
      },
      {
        title: 'The worst case for the Zener',
        md: 'Now the opposite extreme. Switch the load **off**, set $R_S$ to **100 Ω** and turn the supply up to **20 V**.',
        check: (s) => near(s.Vin, 20, 0.005) && !s.load && near(s.RS, 100) && near(s.Vz, 5.1),
        apply: { load: false, RS: 100, Vin: 20 },
        record: [{ key: 'PZhot', label: 'Zener power (20 V in, $R_S$ = 100 Ω, no load)', unit: 'mW', expect: when((s) => near(s.Vin, 20, 0.005) && !s.load && near(s.RS, 100), (s) => s.PZ * 1000), tolerance: 0.03 }],
        question: { type: 'tf', q: 'This Zener (rated 0.5 W) is safe in this condition.', answer: false, explain: 'With no load, the whole $I_S = (20 - 5.9)/100 ≈ 140$ mA flows in the Zener, dissipating over 0.8 W — well beyond its 0.5 W rating. A design must survive maximum input with no load.' },
      },
    ],
    conclusion:
      'A Zener regulator holds its output within a few percent over a wide input range (line regulation ≈ 3 % here) and from no load to a modest load (load regulation well under 1 %). Its limits come from the current through $R_S$: if the load takes almost all of it the Zener drops out of regulation, and if the load takes none of it at high input the Zener must dissipate it all. Designing one means checking **both** extremes.',
  });

  /* ============================================================ Transistor switch */
  const sw = (load, RB, beta, input) => (s) => s.load === load && near(s.RB, RB) && (beta == null || near(s.beta, beta)) && (input == null || s.input === input) && near(s.logic, 5);
  EL.lab({
    id: 'transistor-switch-lab',
    subcategory: SUB,
    lesson: 'bjt-biasing',
    title: 'Designing a transistor switch',
    level: 'intermediate',
    minutes: 25,
    intro:
      'A 5 V logic output cannot light a 12 V LED string or pull in a relay by itself, but it can drive the base of a transistor that does. In this lab you design the base resistor for **hard saturation**, measure $V_{CE(sat)}$, see what happens when the base resistor is too large or the transistor has a low β, and finally switch a relay coil — with and without a flyback diode.',
    objectives: [
      'Calculate $I_{C(sat)}$ and the base resistor needed for hard saturation with a safety factor',
      'Measure $V_{CE(sat)}$ and the forced beta of a saturated switch',
      'Show that too little base current leaves the transistor in the active region, dissipating power',
      'Observe the inductive kick of a relay coil and the effect of a flyback diode',
    ],
    equipment: ['12 V supply', 'NPN transistor (β 60–150)', 'Red LED with 470 Ω resistor', '12 V relay (240 Ω coil) with 1N4148 flyback diode', 'Base resistors 4.7 kΩ to 100 kΩ', '5 V logic signal', 'Two-channel oscilloscope'],
    sim: { id: 'transistor-switch', params: { input: 'low', logic: 5, RB: 10000, beta: 150, load: 'led', flyback: true } },
    steps: [
      {
        title: 'Set up the bench',
        md: 'Choose the **LED** load, a **5 V** logic signal, β = **150** and $R_B$ = **10 kΩ**. Keep the input **LOW** for now.',
        check: sw('led', 10000, 150, 'low'),
        apply: { load: 'led', logic: 5, beta: 150, RB: 10000, input: 'low', flyback: true },
        hint: 'Use the load selector, the β slider, the $R_B$ slider and the input buttons.',
        record: [{ key: 'VCEoff', label: '$V_{CE}$ with the input LOW', unit: 'V', expect: when(sw('led', 10000, 150, 'low'), (s) => s.VCE), tolerance: 0.02 }],
        question: { type: 'mcq', q: 'With the input LOW, $V_{CE}$ equals the supply voltage. Which region is the transistor in?', choices: ['Cutoff', 'Active', 'Saturation', 'Breakdown'], answer: 0, explain: 'No base current, no collector current, no voltage drop in the LED or resistor — so the whole 12 V appears across the transistor. That is cutoff: the switch is open.' },
      },
      {
        title: 'Calculate the saturation current',
        md: 'When the transistor is fully on, about 0.15 V is left across it. The LED drops about 2.0 V and the 470 Ω resistor takes the rest.',
        question: { type: 'numeric', q: 'Estimate $I_{C(sat)} = (12 - 2.0 - 0.15)/470\\ \\Omega$.', answer: 20.96, unit: 'mA', tolerance: 0.03, explain: '$9.85/470 = 21$ mA. That is the most current the circuit will ever let flow, whatever the base current.' },
      },
      {
        title: 'Choose the base resistor',
        md: 'Design for the **minimum** β the datasheet promises, here 100, and give at least twice the base current that would just saturate it.',
        question: { type: 'numeric', q: 'With $I_{B(min)} = 21\\text{ mA}/100$ and an overdrive of 2, what $R_B$ do you need from the 5 V logic output? ($V_{BE}$ = 0.7 V)', answer: 10.2, unit: 'kΩ', tolerance: 0.04, explain: '$I_B = 2 \\times 0.21 = 0.42$ mA, so $R_B = (5 - 0.7)/0.42\\text{ mA} = 10.2$ kΩ. The standard 10 kΩ gives a little more base current — good.' },
      },
      {
        title: 'Switch it on',
        md: 'With $R_B$ = 10 kΩ, set the input **HIGH**.',
        check: sw('led', 10000, 150, 'high'),
        apply: { input: 'high', RB: 10000, beta: 150, load: 'led', logic: 5 },
        record: [
          { key: 'IB10k', label: 'Base current $I_B$ (10 kΩ)', unit: 'mA', expect: when(sw('led', 10000, 150, 'high'), (s) => s.IB * 1000), tolerance: 0.03 },
          { key: 'IC10k', label: 'Collector current $I_C$ (10 kΩ)', unit: 'mA', expect: when(sw('led', 10000, 150, 'high'), (s) => s.IC * 1000), tolerance: 0.03 },
          { key: 'VCEsat', label: '$V_{CE(sat)}$', unit: 'V', expect: when(sw('led', 10000, 150, 'high'), (s) => s.VCE), tolerance: 0.05 },
        ],
      },
      {
        title: 'Forced beta',
        md: 'In saturation the circuit, not the transistor, sets $I_C$. The ratio $I_C/I_B$ is the **forced beta**.',
        record: [{ key: 'bForced', label: 'Forced beta $I_C/I_B$', unit: '', expect: (s, d) => d.IC10k / d.IB10k, tolerance: 0.05 }],
        question: { type: 'mcq', q: 'The forced beta (about 49) is far below the transistor’s β of 150. What does that tell you?', choices: [
          'The transistor is getting about three times more base current than it needs: it is in hard saturation',
          'The transistor is faulty',
          'The transistor is in the active region',
          'The LED is limiting the base current',
        ], answer: 0, explain: '$\\beta I_B$ would allow 150 × 0.43 = 64 mA, but the circuit only lets 21 mA flow. The spare base current (overdrive ≈ 3) guarantees saturation even for a weaker transistor.' },
      },
      {
        title: 'Base resistor too large',
        md: 'Change $R_B$ to **47 kΩ**, keeping the input HIGH.',
        check: sw('led', 47000, 150, 'high'),
        apply: { RB: 47000 },
        record: [
          { key: 'IB47k', label: 'Base current (47 kΩ)', unit: 'mA', expect: when(sw('led', 47000, 150, 'high'), (s) => s.IB * 1000), tolerance: 0.03 },
          { key: 'IC47k', label: 'Collector current (47 kΩ)', unit: 'mA', expect: when(sw('led', 47000, 150, 'high'), (s) => s.IC * 1000), tolerance: 0.03 },
          { key: 'VCE47k', label: '$V_{CE}$ (47 kΩ)', unit: 'V', expect: when(sw('led', 47000, 150, 'high'), (s) => s.VCE), tolerance: 0.03 },
        ],
      },
      {
        title: 'Much too large',
        md: 'Now try $R_B$ = **100 kΩ**.',
        check: sw('led', 100000, 150, 'high'),
        apply: { RB: 100000 },
        record: [
          { key: 'IB100k', label: 'Base current (100 kΩ)', unit: 'mA', expect: when(sw('led', 100000, 150, 'high'), (s) => s.IB * 1000), tolerance: 0.03 },
          { key: 'IC100k', label: 'Collector current (100 kΩ)', unit: 'mA', expect: when(sw('led', 100000, 150, 'high'), (s) => s.IC * 1000), tolerance: 0.03 },
          { key: 'PD100k', label: 'Power in the transistor (100 kΩ)', unit: 'mW', expect: when(sw('led', 100000, 150, 'high'), (s) => s.PD * 1000), tolerance: 0.04 },
        ],
        question: { type: 'multi', q: 'With 100 kΩ, which of these are true? (Select all.)', choices: [
          'The transistor is in the active region',
          'The LED is dimmer than it should be',
          'The transistor dissipates far more power than when saturated',
          'The transistor is in cutoff',
        ], answer: [0, 1, 2], explain: '$I_C = \\beta I_B$ ≈ 6.4 mA is less than the 21 mA the circuit allows, so several volts remain across the transistor. $P = V_{CE} I_C$ is about 46 mW instead of 3 mW. It is not in cutoff — some current does flow.' },
      },
      {
        title: 'Plot collector current against base current',
        md: 'Your three readings trace the transfer from active region to saturation. Picture a straight line from the origin through the first two points: that is $I_C = \\beta I_B$.',
        plot: { x: ['IB100k', 'IB47k', 'IB10k'], y: ['IC100k', 'IC47k', 'IC10k'], xLabel: 'I_B (mA)', yLabel: 'I_C (mA)', fit: false },
        question: { type: 'mcq', q: 'Why does the last point not lie on the straight line through the first two?', choices: [
          'In saturation $I_C$ is limited by the load, not by $\\beta I_B$',
          'The transistor’s β fell to zero',
          'The base–emitter junction broke down',
          'The LED turned off',
        ], answer: 0, explain: 'In the active region $I_C = \\beta I_B$ (a straight line through the origin). Once $\\beta I_B$ exceeds $I_{C(sat)}$, the collector current stops rising: the line flattens out at about 21 mA.' },
      },
      {
        title: 'A weak transistor',
        md: 'Datasheets give a *range* of β. Put $R_B$ back to **10 kΩ** and set β to **60** — a low-gain sample of the same type.',
        check: sw('led', 10000, 60, 'high'),
        apply: { RB: 10000, beta: 60 },
        record: [{ key: 'VCEb60', label: '$V_{CE}$ with β = 60', unit: 'V', expect: when(sw('led', 10000, 60, 'high'), (s) => s.VCE), tolerance: 0.06 }],
        question: { type: 'tf', q: 'Because we designed for β = 100 with an overdrive of 2, even this β = 60 transistor still saturates (just).', answer: true, explain: '60 × 0.43 mA = 26 mA, still a little above the 21 mA the load allows, so $V_{CE}$ stays low. The overdrive margin is what makes the design work across the spread of β.' },
      },
      {
        title: 'Drive a relay',
        md: 'Switch the load to the **relay** coil (240 Ω, about 50 mA), set β back to **150**, choose $R_B$ = **4.7 kΩ** and make sure the **flyback diode** is on. Keep the input HIGH.',
        check: (s) => sw('relay', 4700, 150, 'high')(s) && s.flyback,
        apply: { load: 'relay', beta: 150, RB: 4700, flyback: true, input: 'high' },
        record: [
          { key: 'ICrelay', label: 'Relay coil current', unit: 'mA', expect: when((s) => sw('relay', 4700, 150, 'high')(s), (s) => s.IC * 1000), tolerance: 0.03 },
          { key: 'VCErelay', label: '$V_{CE}$ driving the relay', unit: 'V', expect: when((s) => sw('relay', 4700, 150, 'high')(s), (s) => s.VCE), tolerance: 0.06 },
        ],
        hint: 'The relay needs about 50 mA, so it needs more base current than the LED did: that is why $R_B$ is smaller.',
      },
      {
        title: 'Remove the flyback diode',
        md: 'Turn the **flyback diode off**, then switch the input **LOW**. Watch $V_{CE}$ on the scope at the moment of turn-off.',
        check: (s) => s.load === 'relay' && !s.flyback && s.input === 'low' && s.spike > 50,
        apply: { flyback: false, input: 'low' },
        hint: 'Order matters: diode off first, then input LOW. If you switched LOW first, switch HIGH and then LOW again.',
        record: [{ key: 'spike', label: 'Peak $V_{CE}$ at turn-off', unit: 'V', expect: when((s) => s.load === 'relay' && !s.flyback, (s) => s.spike), tolerance: 0.1 }],
        question: { type: 'mcq', q: 'Where does a spike of well over 100 V come from in a 12 V circuit?', choices: [
          'The coil’s magnetic field collapses and the inductance forces the current to keep flowing, generating a large voltage',
          'The supply voltage briefly jumps',
          'The base resistor charges up',
          'The transistor amplifies the 5 V logic signal',
        ], answer: 0, explain: 'An inductor resists any sudden change of current: $v = L\\,di/dt$. Stopping the coil current in microseconds makes $di/dt$ huge, so the voltage soars — easily beyond the transistor’s $V_{CE}$ rating. The flyback diode gives the current a safe path and clamps the spike to about 0.7 V above the supply.' },
      },
    ],
    conclusion:
      'A saturated switch is designed from the load backward: find $I_{C(sat)}$, divide by the **minimum** β and add an overdrive of 2–10. With enough base current the transistor drops only about 0.15 V and stays cool; with too little it sits in the active region, the load is starved and the transistor heats up. Inductive loads must always have a flyback diode — without one, every turn-off produces a spike many times the supply voltage.',
  });

  /* ============================================================ Rectifier filter */
  const rf = (mode, C, RL) => (s) => s.mode === mode && s.filter === true && near(s.C, C) && near(s.RL, RL) && near(s.Vin, 12, 0.005) && near(s.f, 60);
  EL.lab({
    id: 'rectifier-filter-lab',
    subcategory: SUB,
    lesson: 'rectifiers',
    title: 'Ripple in a capacitor-input filter',
    level: 'intermediate',
    minutes: 25,
    intro:
      'A rectifier with a reservoir capacitor gives DC with a small sawtooth **ripple** on top. In this lab you measure the ripple for several capacitor sizes and load currents and compare it with the estimate $V_{r(pp)} \\approx I_L/(f_r C)$, where $f_r$ is the ripple frequency: 120 Hz for a full-wave rectifier on the 60 Hz AC line, 60 Hz for half-wave.',
    objectives: [
      'Measure the DC output and the peak-to-peak ripple of a bridge rectifier with a capacitor filter',
      'Show that the ripple is inversely proportional to the capacitance and proportional to the load current',
      'Compare full-wave and half-wave ripple and explain the factor of two',
      'Judge how good the estimate $I_L/(f_r C)$ is',
    ],
    equipment: ['12 V (peak) 60 Hz transformer secondary', 'Bridge rectifier and a single diode', 'Reservoir capacitors 470 µF, 1000 µF, 2200 µF', 'Load resistors 470 Ω and 220 Ω', 'Oscilloscope and DC voltmeter'],
    sim: { id: 'rectifier-scope', params: { mode: 'bridge', filter: true, C: 470e-6, RL: 470, Vs: 12, f: 60 } },
    steps: [
      {
        title: 'Set up a filtered bridge',
        md: 'Select the **bridge** rectifier, turn the **filter capacitor on**, and set **C = 470 µF**, **$R_L$ = 470 Ω**, **12 V** peak and **60 Hz**.',
        check: rf('bridge', 470e-6, 470),
        apply: { mode: 'bridge', filter: true, C: 470e-6, RL: 470, Vs: 12, f: 60 },
        hint: 'Use the rectifier selector, the filter toggle and the C, R_L, voltage and frequency controls.',
      },
      {
        title: 'First readings',
        md: 'Read the DC output, the ripple (peak-to-peak) and the load current.',
        check: rf('bridge', 470e-6, 470),
        apply: { mode: 'bridge', filter: true, C: 470e-6, RL: 470, Vs: 12, f: 60 },
        record: [
          { key: 'Vdc470', label: 'DC output voltage (470 µF)', unit: 'V', expect: when(rf('bridge', 470e-6, 470), (s) => s.Vdc), tolerance: 0.02 },
          { key: 'IL470', label: 'Load current $I_L$ (470 µF, 470 Ω)', unit: 'mA', expect: when(rf('bridge', 470e-6, 470), (s) => s.IL * 1000), tolerance: 0.03 },
          { key: 'C470', label: 'Capacitance (first)', unit: 'µF', expect: when(rf('bridge', 470e-6, 470), (s) => s.C * 1e6), tolerance: 0.01 },
          { key: 'r470', label: 'Ripple, peak-to-peak (470 µF)', unit: 'V', expect: when(rf('bridge', 470e-6, 470), (s) => s.ripple), tolerance: 0.06 },
        ],
      },
      {
        title: 'Compare with the estimate',
        md: 'Full-wave rectification of the 60 Hz line recharges the capacitor 120 times a second, so $f_r$ = 120 Hz and the recharges are 8.33 ms apart. Between recharges the load drains the capacitor: $\\Delta V \\approx I_L \\Delta t / C$.',
        record: [{ key: 'pred470', label: 'Estimate $I_L/(120\\text{ Hz} \\times C)$ using your $I_L$', unit: 'V', expect: (s, d) => d.IL470 / 1000 / (120 * 470e-6), tolerance: 0.05 }],
        question: { type: 'mcq', q: 'The measured ripple is about 15 % smaller than the estimate. Why?', choices: [
          'The estimate assumes the capacitor discharges for the whole 8.33 ms, but it actually starts recharging a little earlier',
          'The estimate ignores the diodes, which add ripple',
          'The oscilloscope reads too low',
          'The capacitor is larger than marked',
        ], answer: 0, explain: 'The capacitor discharges only until the rising sine wave catches it up again, which is a little less than a full ripple period. So $I_L/(f_r C)$ slightly overestimates the ripple — a safe error for design.' },
      },
      {
        title: 'Double the capacitor',
        md: 'Change C to **1000 µF**.',
        check: rf('bridge', 1000e-6, 470),
        apply: { C: 1000e-6 },
        record: [
          { key: 'C1000', label: 'Capacitance (second)', unit: 'µF', expect: when(rf('bridge', 1000e-6, 470), (s) => s.C * 1e6), tolerance: 0.01 },
          { key: 'r1000', label: 'Ripple, peak-to-peak (1000 µF)', unit: 'V', expect: when(rf('bridge', 1000e-6, 470), (s) => s.ripple), tolerance: 0.06 },
        ],
      },
      {
        title: 'Even bigger',
        md: 'Change C to **2200 µF**.',
        check: rf('bridge', 2200e-6, 470),
        apply: { C: 2200e-6 },
        record: [
          { key: 'C2200', label: 'Capacitance (third)', unit: 'µF', expect: when(rf('bridge', 2200e-6, 470), (s) => s.C * 1e6), tolerance: 0.01 },
          { key: 'r2200', label: 'Ripple, peak-to-peak (2200 µF)', unit: 'V', expect: when(rf('bridge', 2200e-6, 470), (s) => s.ripple), tolerance: 0.06 },
        ],
      },
      {
        title: 'Plot ripple against capacitance',
        md: 'Your three points show how the ripple falls as C grows — not along a straight line, but so that ripple × C stays nearly constant.',
        plot: { x: ['C470', 'C1000', 'C2200'], y: ['r470', 'r1000', 'r2200'], xLabel: 'C (µF)', yLabel: 'ripple (V p-p)', fit: false },
        question: { type: 'mcq', q: 'Roughly what C would halve the ripple you measured with 2200 µF?', choices: ['About 4700 µF', 'About 3300 µF', 'About 1000 µF', 'About 22,000 µF'], answer: 0, explain: 'Ripple is inversely proportional to C, so halving it needs twice the capacitance: about 4400 µF, i.e. a standard 4700 µF part.' },
      },
      {
        title: 'Heavier load',
        md: 'Set C back to **1000 µF** and reduce $R_L$ to **220 Ω** — roughly twice the load current.',
        check: rf('bridge', 1000e-6, 220),
        apply: { C: 1000e-6, RL: 220 },
        record: [
          { key: 'IL220', label: 'Load current (220 Ω)', unit: 'mA', expect: when(rf('bridge', 1000e-6, 220), (s) => s.IL * 1000), tolerance: 0.03 },
          { key: 'r220', label: 'Ripple, peak-to-peak (220 Ω, 1000 µF)', unit: 'V', expect: when(rf('bridge', 1000e-6, 220), (s) => s.ripple), tolerance: 0.06 },
        ],
        question: { type: 'tf', q: 'Doubling the load current roughly doubles the ripple.', answer: true, explain: 'The capacitor loses charge $I_L \\Delta t$ between recharges, so the voltage dip is proportional to $I_L$. Compare your 1000 µF readings at 470 Ω and 220 Ω.' },
      },
      {
        title: 'Half-wave instead',
        md: 'Set $R_L$ back to **470 Ω** (C still **1000 µF**) and switch to the **half-wave** rectifier.',
        check: rf('half', 1000e-6, 470),
        apply: { mode: 'half', RL: 470, C: 1000e-6 },
        record: [
          { key: 'ILhalf', label: 'Load current (half-wave)', unit: 'mA', expect: when(rf('half', 1000e-6, 470), (s) => s.IL * 1000), tolerance: 0.03 },
          { key: 'rhalf', label: 'Ripple, peak-to-peak (half-wave)', unit: 'V', expect: when(rf('half', 1000e-6, 470), (s) => s.ripple), tolerance: 0.06 },
        ],
      },
      {
        title: 'Why twice the ripple?',
        md: 'Compare the half-wave ripple with your full-wave reading for the same C and load.',
        record: [{ key: 'predHalf', label: 'Estimate $I_L/(60\\text{ Hz} \\times C)$ using your half-wave $I_L$', unit: 'V', expect: (s, d) => d.ILhalf / 1000 / (60 * 1000e-6), tolerance: 0.05 }],
        question: { type: 'mcq', q: 'Why is the half-wave ripple about twice the full-wave ripple?', choices: [
          'The capacitor is recharged only once per cycle (60 Hz), so it discharges for twice as long',
          'The half-wave rectifier has a higher peak voltage',
          'Half-wave rectifiers use smaller capacitors',
          'The load current is twice as large',
        ], answer: 0, explain: 'With one pulse per cycle the gap between recharges is 16.7 ms instead of 8.33 ms, so the capacitor loses about twice as much voltage: $f_r$ = 60 Hz instead of 120 Hz in $I_L/(f_r C)$.' },
      },
    ],
    conclusion:
      'The ripple of a capacitor-input filter follows $V_{r(pp)} \\approx I_L/(f_r C)$: inversely proportional to the capacitance, proportional to the load current, and twice as large for half-wave (60 Hz) as for full-wave (120 Hz) rectification. The formula slightly overestimates, which is the safe direction for a designer. A Zener or an IC regulator after the filter then removes most of what is left.',
  });
})();
