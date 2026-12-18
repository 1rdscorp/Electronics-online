/* Guided labs on the analog circuit builder.
 * Every check reads the builder's state(): kinds (type of every part), values, v / i per part, meters,
 * scope (per probe label: vpp, mean, rms, freq), warnings, bode, tdiv, tab.
 * Every "Do it for me" is a patch for the builder's set(): a finished circuit for that step, or new values.
 * The checks look at what the circuit does (a meter reading, a current), not at where the parts are, so a
 * learner's own layout and part names pass as long as the circuit is right.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const AB = EL.analogBuilder;
  const H = AB.presetHelpers;
  const { R, C, VDC, VSIG, GND, VM, PROBE, w } = H;

  const circuit = (name, parts, wires, extra) => Object.assign({ v: 1, name, parts, wires: wires || [] }, extra || {});
  const idsOf = (s, type) => Object.keys((s && s.kinds) || {}).filter((id) => s.kinds[id] === type);
  const near = (x, want, tol) => typeof x === 'number' && Math.abs(x - want) <= tol;
  /** The reading of the first voltmeter (ammeter), or NaN. */
  const meter = (s, unit) => {
    const m = (s && s.meters) || {};
    const k = Object.keys(m).find((id) => m[id].unit === unit);
    return k ? m[k].value : NaN;
  };
  const volts = (s) => Math.abs(meter(s, 'V'));
  const hasValue = (s, type, value) => idsOf(s, type).some((id) => near(s.values[id], value, value * 1e-6));
  const count = (s, type) => idsOf(s, type).length;
  const sound = (s) => !!s && s.ok && s.open === 0 && !s.errors.length;

  /* ================================================================ 1. build and load a voltage divider */
  const DIV = {
    supply: circuit('Divider: the supply', [VDC('V1', 6, 6, 1, 12), GND('G1', 6, 12)], [w(6, 10, 6, 12)]),
    loop: circuit('Divider: two resistors', [VDC('V1', 6, 6, 1, 12), GND('G1', 6, 12), R('R1', 14, 4, 1, 10000), R('R2', 14, 8, 1, 4700)],
      [w(6, 6, 6, 4, 14, 4), w(6, 10, 6, 12, 14, 12)]),
    metered: circuit('Divider with a voltmeter', [VDC('V1', 6, 6, 1, 12), GND('G1', 6, 12), R('R1', 14, 4, 1, 10000), R('R2', 14, 8, 1, 4700), VM('VM1', 26, 8, 1)],
      [w(6, 6, 6, 4, 14, 4), w(6, 10, 6, 12, 14, 12), w(14, 8, 26, 8), w(14, 12, 26, 12)]),
    loaded: (load) => circuit('Loaded divider', [VDC('V1', 6, 6, 1, 12), GND('G1', 6, 12), R('R1', 14, 4, 1, 10000), R('R2', 14, 8, 1, 4700), VM('VM1', 26, 8, 1),
      R('R3', 20, 8, 1, load)], [w(6, 6, 6, 4, 14, 4), w(6, 10, 6, 12, 14, 12), w(14, 8, 26, 8), w(14, 12, 26, 12)]),
  };
  const par = (a, b) => (a * b) / (a + b);
  const divOut = (load) => (12 * par(4700, load)) / (10000 + par(4700, load));

  EL.lab({
    id: 'build-divider-lab',
    subcategory: 'dc-circuits',
    lesson: 'voltage-dividers',
    title: 'Build and load a voltage divider',
    level: 'beginner',
    minutes: 25,
    intro:
      'In this lab you start from an empty grid in the circuit builder and build a voltage divider yourself: a battery, two resistors and a voltmeter. Then you connect a load to its output and watch the voltage drop, which is the one thing about dividers that catches everybody once.',
    objectives: [
      'Place parts on the grid, set their values and wire them into a loop',
      'Measure the output of a divider and compare it with $V_{out} = V_{in} \\cdot R_{2} / (R_{1} + R_{2})$',
      'See how a load in parallel with the lower resistor pulls the output down',
      'Judge how large a load must be before a divider can be trusted',
    ],
    equipment: ['Circuit builder (empty grid)', '12 V battery', 'Resistors: 10 kΩ, 4.7 kΩ and a load', 'Voltmeter'],
    sim: { id: 'analog-builder', params: { preset: 'empty' } },
    steps: [
      {
        title: 'A 12 V battery and a ground',
        md: 'Drag a **Battery** from the palette on the left onto the grid, then press **R** once so that it stands upright with its + end at the top. Select it and type **12** in its *Voltage* box.\n\nThen drag a **Ground** symbol to just below the battery and join it to the battery’s lower end: click the open end of the battery, then click the ground. Ground is the point every voltage is measured from.',
        check: (s) => hasValue(s, 'VDC', 12) && count(s, 'GND') >= 1,
        apply: { circuit: DIV.supply },
        hint: 'A part you have just dropped is selected, so R turns it at once. Its settings are in the panel on the right.',
      },
      {
        title: 'Two resistors in series',
        md: 'Add **two resistors**, one above the other to the right of the battery (turn each with **R** so that it stands upright). Set the upper one to **10 kΩ** (type `10k`) and the lower one to **4.7 kΩ** (type `4k7` or `4.7k`).\n\nNow wire the loop: battery + to the top of the upper resistor, the two resistors end to end, and the bottom of the lower resistor back to the battery’s − end. Click a pin to start a wire, click again to turn a corner, and click a pin or a wire to finish.\n\nThe step is done when nothing is left unconnected and current flows around the loop: you will see the charges move.',
        check: (s) => sound(s) && hasValue(s, 'R', 10000) && hasValue(s, 'R', 4700) && idsOf(s, 'VDC').some((id) => near(Math.abs(s.i[id]), 12 / 14700, 3e-5)),
        apply: { circuit: DIV.loop },
        hint: 'An orange ring marks a pin that is not connected to anything. With 14.7 kΩ in the loop the current is 12 V / 14.7 kΩ = 0.82 mA; if yours is different, check the two values.',
      },
      {
        title: 'A voltmeter across the lower resistor',
        md: 'The output of a divider is the voltage across its lower resistor. Add a **Voltmeter** to the right and wire its two ends to the two ends of the 4.7 kΩ resistor.',
        check: (s) => sound(s) && near(volts(s), divOut(1e7), 0.05),
        apply: { circuit: DIV.metered },
        hint: 'A voltmeter always goes in parallel with the part it measures: one lead to each end. If it reads 8.16 V it is across the upper resistor.',
      },
      {
        title: 'Read the output',
        md: 'Read the voltmeter.',
        record: [{ key: 'open', label: 'Output voltage with no load', unit: 'V', expect: (s) => volts(s), tolerance: 0.02 }],
      },
      {
        title: 'Does it agree with the formula?',
        md: 'The two resistors carry the same current, so each takes a share of the 12 V in proportion to its resistance.',
        question: {
          type: 'mcq',
          q: 'Which calculation gives the output voltage you measured?',
          choices: ['12 V × 4.7 kΩ / (10 kΩ + 4.7 kΩ) = 3.84 V', '12 V × 10 kΩ / (10 kΩ + 4.7 kΩ) = 8.16 V', '12 V × 4.7 kΩ / 10 kΩ = 5.64 V', '12 V / 2 = 6 V'],
          answer: 0,
          explain: 'The output is taken across the lower resistor, so its value goes on top: $V_{out} = V_{in} \\cdot R_{2} / (R_{1} + R_{2})$. The second choice is the voltage across the upper resistor; the two add up to 12 V.',
        },
      },
      {
        title: 'Connect a load',
        md: 'A divider is only useful if something is connected to its output. Add a third resistor of **10 kΩ** as the load, in parallel with the lower resistor: one end to the output, the other to ground (drop it on the two wires that go to the voltmeter and it connects itself).',
        check: (s) => sound(s) && count(s, 'R') >= 3 && near(volts(s), divOut(10000), 0.05),
        apply: { circuit: DIV.loaded(10000) },
        hint: 'A two-terminal part dropped onto a wire cuts the wire and sits in series with it. Here you want it across the two wires instead, so place it upright with one end on each.',
      },
      {
        title: 'Read the loaded output',
        md: 'Read the voltmeter again.',
        record: [{ key: 'loaded', label: 'Output voltage with the 10 kΩ load', unit: 'V', expect: (s) => volts(s), tolerance: 0.02 }],
      },
      {
        title: 'Why did it drop?',
        md: 'Nothing about the battery or the two divider resistors changed, yet the output fell by almost a volt.',
        question: {
          type: 'mcq',
          q: 'What pulled the output down?',
          choices: [
            'The load is in parallel with the lower resistor, so the lower part of the divider is now 3.2 kΩ instead of 4.7 kΩ',
            'The load uses up some of the battery’s voltage before it reaches the divider',
            'The voltmeter reads low when there are three resistors',
            'The load is in series with the upper resistor, so the total resistance went up',
          ],
          answer: 0,
          explain: '10 kΩ in parallel with 4.7 kΩ is 3.2 kΩ, and 12 V × 3.2 / (10 + 3.2) = 2.91 V. A divider’s formula holds only while the load takes much less current than the divider itself.',
        },
      },
      {
        title: 'A lighter load',
        md: 'Select the load resistor and make it **100 kΩ**: more than twenty times the lower resistor. Watch the voltmeter as you change it.',
        check: (s) => sound(s) && hasValue(s, 'R', 100000) && near(volts(s), divOut(100000), 0.04),
        apply: { circuit: DIV.loaded(100000) },
        hint: 'Type 100k in the Resistance box, or step up through the standard values with the + button.',
      },
      {
        title: 'Read it once more',
        md: 'Read the voltmeter with the 100 kΩ load.',
        record: [{ key: 'light', label: 'Output voltage with the 100 kΩ load', unit: 'V', expect: (s) => volts(s), tolerance: 0.02 }],
      },
    ],
    conclusion:
      'You built a divider that gives 3.84 V from 12 V, and saw that a 10 kΩ load pulls it down to 2.91 V while a 100 kΩ load leaves it at 3.72 V. The rule of thumb: a divider is stiff enough when its load is at least ten times the lower resistor, or, put the other way, when the divider’s own current is at least ten times the load current. When the load is heavier than that, use smaller divider resistors (at the cost of more wasted power), or follow the divider with a buffer: see the *Voltage follower* example in the builder.',
  });

  /* ================================================================ 2. an RC time constant on the scope */
  const RC = circuit('RC on a square wave', [
    VSIG('V1', 6, 6, 1, 'square', 2.5, 50, { offset: 2.5 }),
    R('R1', 10, 4, 0, 10000),
    C('C1', 18, 4, 1, 100e-9),
    PROBE('PR1', 8, 4, 'in'), PROBE('PR2', 16, 4, 'out'),
    GND('G1', 6, 10),
  ], [w(6, 6, 6, 4, 10, 4), w(14, 4, 18, 4), w(18, 8, 18, 10, 6, 10)]);
  const tauMs = (s) => {
    const r = idsOf(s, 'R')[0], c = idsOf(s, 'C')[0];
    return r && c ? s.values[r] * s.values[c] * 1000 : NaN;
  };

  EL.lab({
    id: 'scope-rc-lab',
    subcategory: 'ac-circuits',
    lesson: 'rc-time-constant',
    title: 'Measure an RC time constant on the scope',
    level: 'beginner',
    minutes: 20,
    intro:
      'A capacitor charging through a resistor reaches 63 % of the way to its final voltage after one time constant, τ = RC. Here a signal generator switches between 0 V and 5 V fifty times a second, so the capacitor charges and discharges over and over, and the oscilloscope draws the same curve on every sweep. You will read τ straight off the screen, the way it is done on a real bench.',
    objectives: [
      'Set the oscilloscope’s time base so that the part of the signal you care about fills the screen',
      'Read a time and a voltage from a trace with the cursor',
      'Measure a time constant at the 63 % point and compare it with R × C',
    ],
    equipment: ['Signal generator: square wave, 0 V to 5 V, 50 Hz', '10 kΩ resistor', '100 nF capacitor', 'Two-channel oscilloscope'],
    sim: { id: 'analog-builder', params: { circuit: RC } },
    steps: [
      {
        title: 'Predict it first',
        md: 'The circuit is a **10 kΩ** resistor feeding a **100 nF** capacitor. The yellow trace (*in*) is the generator and the other trace (*out*) is the voltage on the capacitor.',
        question: {
          type: 'mcq',
          q: 'What time constant do you expect?',
          choices: ['1 ms', '0.1 ms', '10 ms', '1 s'],
          answer: 0,
          explain: 'τ = RC = 10,000 Ω × 100 × 10⁻⁹ F = 0.001 s = 1 ms.',
        },
      },
      {
        title: 'Zoom in on the rise',
        md: 'At 5 ms per division the whole 20 ms cycle is on screen and the rise is squeezed into the first division. In the oscilloscope panel, set **Time** to **0.5 ms/div**. Every sweep starts at the moment the generator steps up, so the screen now shows just the first 5 ms of the charge.',
        check: (s) => near(s.tdiv, 0.0005, 1e-9),
        apply: { tdiv: 0.0005 },
        hint: 'The Time box is under the oscilloscope screen. Auto picks a time base that shows a couple of whole cycles.',
      },
      {
        title: 'Find the 63 % point',
        md: 'The capacitor is heading for 5 V, and 63 % of 5 V is **3.16 V**. Move the pointer over the oscilloscope screen: a cursor shows the time from the start of the sweep and the voltage of each trace there. Find the place where *out* reads 3.16 V and note the time.',
        record: [{ key: 'tau1', label: 'Time for the capacitor to reach 3.16 V', unit: 'ms', expect: (s) => tauMs(s), tolerance: 0.12 }],
        hint: 'Each division is 0.5 ms, so one time constant should be about two divisions in.',
      },
      {
        title: 'A larger resistor',
        md: 'Select the resistor and change it to **22 kΩ**. The curve becomes lazier at once.',
        check: (s) => hasValue(s, 'R', 22000) && hasValue(s, 'C', 100e-9),
        apply: { values: { R1: 22000 } },
        hint: 'Click the resistor and type 22k in its Resistance box.',
      },
      {
        title: 'Measure the new time constant',
        md: 'Find the 3.16 V point again with the cursor.',
        record: [{ key: 'tau2', label: 'Time to reach 3.16 V with 22 kΩ', unit: 'ms', expect: (s) => tauMs(s), tolerance: 0.12 }],
      },
      {
        title: 'How long until it is full?',
        md: 'With 22 kΩ the generator stays high for 10 ms, which is about 4.5 time constants.',
        question: {
          type: 'mcq',
          q: 'A capacitor is usually called fully charged after five time constants. How close to the final voltage is it by then?',
          choices: ['Within 1 %', 'Within 37 %', 'Within 10 %', 'Exactly there'],
          answer: 0,
          explain: 'What is left to go shrinks by a factor of e = 2.72 every time constant: 37 %, 14 %, 5 %, 1.8 %, 0.7 %. In theory it never quite arrives; in practice 5τ is close enough.',
        },
      },
    ],
    conclusion:
      'You read the time constant from the screen twice, about 1 ms with 10 kΩ and 2.2 ms with 22 kΩ, and both agree with τ = RC. The same measurement works on any exponential rise or fall: find the point 63 % of the way from start to finish. Try the *RC charge and discharge* example in the builder to see a much slower version (τ ≈ 1 s) that you can follow by eye.',
  });

  /* ================================================================ 3. the resistor for an LED */
  const ledI = (s) => {
    const k = idsOf(s, 'LED')[0];
    return k ? Math.abs(s.i[k]) * 1000 : NaN;
  };
  const ledV = (s) => {
    const k = idsOf(s, 'LED')[0];
    return k ? Math.abs(s.v[k]) : NaN;
  };
  const calm = (s) => sound(s) && !s.warnings.includes('over-limit');

  EL.lab({
    id: 'led-resistor-lab',
    subcategory: 'semiconductors',
    lesson: 'special-diodes',
    title: 'Pick the resistor for an LED',
    level: 'beginner',
    minutes: 20,
    intro:
      'An LED has almost no resistance of its own once it conducts: connected straight across a battery it takes far too much current and burns out. A series resistor sets the current. In this lab you measure what the LED needs, calculate the resistor for a chosen current, try it, and see what the builder says when you get it wrong.',
    objectives: [
      'Measure the forward voltage of an LED',
      'Calculate the series resistor for a chosen current: $R = (V_{S} - V_{F}) / I$',
      'Choose the nearest standard value and check the result',
      'See why a different LED color needs a different resistor',
    ],
    equipment: ['9 V battery', 'Red LED', '470 Ω resistor and others', 'Ammeter'],
    sim: { id: 'analog-builder', params: { preset: 'led-resistor' } },
    steps: [
      {
        title: 'What the LED takes',
        md: 'The circuit is running: a 9 V battery, a 470 Ω resistor, an ammeter and a red LED in one loop. Hold the pointer over the **LED** to see the voltage across it, and read the **ammeter**.',
        record: [
          { key: 'vf', label: 'Voltage across the LED', unit: 'V', expect: (s) => ledV(s), tolerance: 0.04 },
          { key: 'i470', label: 'Current with 470 Ω', unit: 'mA', expect: (s) => ledI(s), tolerance: 0.03 },
        ],
        hint: 'The card that appears when the pointer is over a part shows V, I and P for it.',
      },
      {
        title: 'Where the rest of the voltage goes',
        md: 'The LED keeps about 1.8 V for itself whatever the current, so the resistor has to take up the rest of the 9 V.',
        question: {
          type: 'mcq',
          q: 'You want about 10 mA through the LED. Which standard resistor is closest?',
          choices: ['680 Ω', '180 Ω', '900 Ω', '6.8 kΩ'],
          answer: 0,
          explain: 'R = (9 V − 1.8 V) / 10 mA = 720 Ω. The nearest values in the E12 series are 680 Ω and 820 Ω; 680 Ω gives a little over 10 mA.',
        },
      },
      {
        title: 'Try 680 Ω',
        md: 'Select the resistor and set it to **680 Ω** (type `680`, or step with the − and + buttons, which move through the standard values).',
        check: (s) => calm(s) && hasValue(s, 'R', 680) && near(ledI(s), 10.6, 0.6),
        apply: { values: { R1: 680 } },
      },
      {
        title: 'Read the current',
        md: 'Read the ammeter.',
        record: [{ key: 'i680', label: 'Current with 680 Ω', unit: 'mA', expect: (s) => ledI(s), tolerance: 0.03 }],
      },
      {
        title: 'Too small a resistor',
        md: 'Now make the mistake on purpose: set the resistor to **100 Ω**. Watch the ammeter, the LED and the line under the drawing.',
        check: (s) => hasValue(s, 'R', 100) && s.warnings.includes('over-limit') && ledI(s) > 40,
        apply: { values: { R1: 100 } },
        hint: 'The warning takes a moment to appear: the builder waits to be sure the overload is not just a brief spike.',
        latch: true,
      },
      {
        title: 'What went wrong?',
        md: 'The builder rings the LED and the resistor and says why. On a real bench there would be a smell instead.',
        question: {
          type: 'mcq',
          q: 'With 100 Ω about 69 mA flows. Why is that a problem?',
          choices: [
            'An ordinary LED is rated for about 20 mA, with 30 mA as the limit, and the resistor is dissipating more than its ¼ W rating',
            'The battery cannot supply 69 mA',
            'The LED’s voltage has risen above 9 V',
            'The ammeter is in the wrong place',
          ],
          answer: 0,
          explain: 'Both parts are overloaded: the LED carries more than twice its limit, and the resistor dissipates I²R = (0.069 A)² × 100 Ω ≈ 0.48 W.',
        },
      },
      {
        title: 'A 5 V supply',
        md: 'Many circuits run from 5 V. Select the battery and set it to **5 V**, then choose a resistor that gives the LED between **13 mA and 16 mA**, with no warnings.',
        check: (s) => calm(s) && hasValue(s, 'VDC', 5) && ledI(s) >= 13 && ledI(s) <= 16,
        apply: { values: { V1: 5, R1: 220 } },
        hint: 'R = (5 V − 1.8 V) / 15 mA ≈ 213 Ω. The nearest standard value is 220 Ω.',
      },
      {
        title: 'A blue LED',
        md: 'Select the LED and change its **Color** to **blue**. Blue (and white) LEDs are made of a different material and need about 3 V.',
        check: (s) => calm(s) && ledV(s) > 2.6,
        apply: { values: { LED1: { color: 'blue' } } },
      },
      {
        title: 'Read the current again',
        md: 'Nothing else changed: same 5 V supply, same resistor. Read the ammeter.',
        record: [{ key: 'iblue', label: 'Current through the blue LED', unit: 'mA', expect: (s) => ledI(s), tolerance: 0.04 }],
      },
      {
        title: 'Why is it dimmer?',
        md: 'The current fell by more than a third when you swapped the LED.',
        question: {
          type: 'mcq',
          q: 'What explains the lower current?',
          choices: [
            'The blue LED keeps about 3 V, so only 2 V is left across the resistor instead of 3.2 V',
            'Blue LEDs have a much larger resistance',
            'The battery gives less voltage to a blue LED',
            'The resistor heats up and its value rises',
          ],
          answer: 0,
          explain: 'I = (5 V − 3 V) / 220 Ω ≈ 9 mA. The resistor must always be worked out for the LED’s own forward voltage: for 15 mA here you would need about 130 Ω.',
        },
      },
    ],
    conclusion:
      'The series resistor takes up whatever the LED does not: $R = (V_{S} - V_{F}) / I$. You measured $V_{F}$ ≈ 1.8 V for a red LED and ≈ 3 V for a blue one, picked standard values for 10 mA and 15 mA, and saw both parts flagged when the resistor was far too small. When the supply voltage is only a little above $V_{F}$, small changes in either make a large change in the current, which is why LEDs are never run without something to limit it.',
  });

  /* ================================================================ 4. an inverting amplifier */
  const sc = (s, name) => (s && s.scope && s.scope[name]) || {};
  const ratio = (s) => {
    const a = sc(s, 'in').vpp, b = sc(s, 'out').vpp;
    return a > 0 ? b / a : NaN;
  };

  EL.lab({
    id: 'inverting-amp-lab',
    subcategory: 'op-amps',
    lesson: 'inverting-noninverting',
    title: 'An inverting amplifier: set the gain, then make it clip',
    level: 'intermediate',
    minutes: 25,
    intro:
      'Two resistors set the gain of an inverting amplifier, and the op-amp’s supply sets how far its output can swing. In this lab you measure the gain on the oscilloscope, change it to −10, drive the amplifier into clipping, and then look at how the gain you chose limits the bandwidth.',
    objectives: [
      'Measure a voltage gain from two oscilloscope traces',
      'Set the gain with the feedback resistor: $A_{v} = -R_{2} / R_{1}$',
      'Recognize clipping and relate it to the supply rails',
      'Read the −3 dB bandwidth from a Bode plot',
    ],
    equipment: ['Op-amp on ±15 V supplies', 'Resistors: 10 kΩ, 22 kΩ, 100 kΩ', 'Signal generator: 1 kHz sine', 'Two-channel oscilloscope'],
    sim: { id: 'analog-builder', params: { preset: 'inverting-amp' } },
    steps: [
      {
        title: 'Measure the gain as built',
        md: 'The generator gives a 1 V peak sine (2 V peak to peak). Under the oscilloscope screen each trace has a line of measurements. Read the **peak-to-peak** voltage (Vpp) of *out*.',
        record: [{ key: 'vpp1', label: 'Output, peak to peak', unit: 'V', expect: (s) => sc(s, 'out').vpp, tolerance: 0.04 }],
        hint: 'The measurements are in the legend below the screen: Vpp, mean, RMS and frequency.',
      },
      {
        title: 'Which way up?',
        md: 'Compare the two traces: when *in* is at its top, where is *out*?',
        question: {
          type: 'mcq',
          q: 'The output is 4.4 V peak to peak for 2 V in, and upside down. What is the voltage gain?',
          choices: ['−2.2', '+2.2', '−0.45', '−4.4'],
          answer: 0,
          explain: '$A_{v} = -R_{2} / R_{1}$ = −22 kΩ / 10 kΩ = −2.2. The minus sign is the inversion you see on the screen: the output is 180° out of step with the input.',
        },
      },
      {
        title: 'Make the gain −10',
        md: 'Change the **feedback resistor R2** (the one from the output back to the − input) so that the gain becomes −10. Leave R1 at 10 kΩ.',
        check: (s) => sound(s) && near(ratio(s), 10, 0.4) && near(sc(s, 'in').vpp, 2, 0.1),
        apply: { values: { R2: 100000, R1: 10000, V1: 1 } },
        hint: 'R2 = 10 × R1 = 100 kΩ. Type 100k in its Resistance box.',
      },
      {
        title: 'Check it',
        md: 'Read the output’s peak-to-peak voltage again.',
        record: [{ key: 'vpp10', label: 'Output, peak to peak, at gain −10', unit: 'V', expect: (s) => sc(s, 'out').vpp, tolerance: 0.04 }],
      },
      {
        title: 'Ask for too much',
        md: 'Select the generator and raise its **amplitude to 2 V**. A gain of −10 would need the output to reach ±20 V, but the op-amp runs from ±15 V.',
        check: (s) => sound(s) && near(sc(s, 'in').vpp, 4, 0.2) && sc(s, 'out').vpp > 25 && sc(s, 'out').vpp < 30,
        apply: { values: { V1: 2, R2: 100000, R1: 10000 } },
        hint: 'Click the generator (the circle on the left) and change Amplitude to 2.',
        latch: true,
      },
      {
        title: 'Measure where it clips',
        md: 'The tops and bottoms of the output are cut off flat. Read its peak-to-peak voltage.',
        record: [{ key: 'vclip', label: 'Clipped output, peak to peak', unit: 'V', expect: (s) => sc(s, 'out').vpp, tolerance: 0.04 }],
      },
      {
        title: 'Why not ±15 V?',
        md: 'Half of what you measured is the highest voltage the output can reach: about 13.5 V.',
        question: {
          type: 'mcq',
          q: 'Why does the output stop at about ±13.5 V and not at the ±15 V supply?',
          choices: [
            'The output transistors inside an ordinary op-amp need a volt or two of headroom, so it cannot swing all the way to its rails',
            'The feedback resistor drops 1.5 V',
            'The generator cannot give more than 13.5 V',
            'The oscilloscope cannot show more than 13.5 V',
          ],
          answer: 0,
          explain: 'A general-purpose op-amp saturates a volt or two inside each supply rail. “Rail-to-rail” op-amps get within millivolts, which matters on low supply voltages.',
        },
      },
      {
        title: 'Back to a clean signal, and the Bode plot',
        md: 'Set the generator’s amplitude back to **1 V**, then open the **Bode plot** tab above the oscilloscope. It shows the gain at every frequency, not only at 1 kHz.',
        check: (s) => sound(s) && s.tab === 'bode' && !!s.bode && s.bode.ok && s.bode.f3db.length > 0 && near(s.bode.peakDb, 20, 0.5),
        apply: [{ values: { V1: 1, R2: 100000, R1: 10000 } }, { tab: 'bode' }],
        hint: 'The Bode plot works out the response for small signals, so it does not show clipping.',
      },
      {
        title: 'Read the bandwidth',
        md: 'The flat part of the curve is at 20 dB, which is a gain of 10. The dot marks where it has fallen by 3 dB. Read that frequency from the line under the plot, or by moving the pointer along the curve.',
        record: [{ key: 'bw', label: 'The −3 dB frequency at gain −10', unit: 'kHz', expect: (s) => (s.bode && s.bode.ok && s.bode.f3db.length ? s.bode.f3db[0] / 1000 : NaN), tolerance: 0.1 }],
      },
      {
        title: 'Gain against bandwidth',
        md: 'At the original gain of −2.2 the same amplifier was flat to about 310 kHz.',
        question: {
          type: 'mcq',
          q: 'What happens to the bandwidth of an op-amp amplifier when you raise its gain?',
          choices: ['It falls: more gain, less bandwidth', 'It rises in proportion', 'It does not change', 'It falls only if the output clips'],
          answer: 0,
          explain: 'The op-amp’s own gain falls with frequency, and feedback can only hold the amplifier’s gain steady while there is gain to spare. The product of the two (strictly, of 1 + R2/R1 and the bandwidth) stays about constant: 1 MHz for this op-amp.',
        },
      },
    ],
    conclusion:
      'The gain of an inverting amplifier is set by two resistors, $A_{v} = -R_{2} / R_{1}$: you measured −2.2 and then −10. The output can only swing to within a volt or two of the supply rails, so asking for more gives a clipped, flat-topped signal. And gain is paid for in bandwidth: about 310 kHz at a gain of 2.2, about 90 kHz at a gain of 10.',
  });
})();
