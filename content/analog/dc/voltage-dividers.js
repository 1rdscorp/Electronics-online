/* Lesson: Voltage and current dividers (Analog → DC circuits). */
EL.lesson({
  id: 'voltage-dividers',
  subcategory: 'dc-circuits',
  title: 'Voltage and current dividers',
  summary: 'Get any fraction of a voltage from two resistors — and see why a load pulls it down.',
  level: 'beginner',
  minutes: 35,
  objectives: [
    'Use the voltage-divider rule to find the voltage across any series resistor without finding the current first',
    'Design a two-resistor divider for a wanted output voltage',
    'Explain how a potentiometer works as an adjustable divider',
    'Use the current-divider rule for two parallel branches',
    'Calculate the output of a loaded divider and explain the loading effect',
  ],
  references: [
    { book: 'grob', where: 'Chapter 7, Voltage Dividers and Current Dividers (sections 7-1 to 7-5)' },
    { book: 'floyd', where: 'Chapter 4, section 4-7 Voltage Dividers; Chapter 5, section 5-6 Current Dividers; Chapter 6, sections 6-3 and 6-4 (resistive loads and voltmeter loading)' },
    { book: 'scherz', where: 'Chapter 2, Theory (2.12.2 to 2.12.5, including 2.12.5 Multiple Voltage Dividers)' },
  ],
  tags: ['voltage divider', 'current divider', 'potentiometer', 'loading'],
  blocks: [
    { type: 'text', md:
      'In the series-circuit lesson you saw that a string of resistors shares the supply voltage **in proportion to the resistances**. That is not just a side effect — it is one of the most useful tricks in electronics. Two resistors in series, with a connection taken from the point between them, give you a fixed fraction of the input voltage. That is a [[voltage divider]].\n\n' +
      'Dividers set bias voltages for transistors, scale a 12 V signal down to what a microcontroller can read, and sit inside every volume knob.' },
    { type: 'sim', id: 'voltage-divider', params: { mode: 'fixed', loaded: false }, title: 'A two-resistor divider',
      caption: 'The tank on the right shows the potential at each point: the input is shared between R₁ and R₂, and the output is the level at the tap between them. Change R₂ and watch the share move.' },

    { type: 'text', md:
      '## The voltage-divider rule\n\n' +
      'You could find the current first and then multiply — but the ratio does it in one step. The voltage across any series resistor is the supply voltage times that resistor’s **fraction of the total resistance**:' },
    { type: 'formula', tex: 'V_x = V_S \\times \\frac{R_x}{R_T}', caption: 'Voltage-divider rule — any number of series resistors.',
      where: [['V_x', 'voltage across resistor x, V'], ['V_S', 'total voltage across the string, V'], ['R_x', 'the resistor you want, Ω'], ['R_T', 'sum of all the series resistors, Ω']] },
    { type: 'text', md:
      'For the usual two-resistor divider, the output is taken across the **bottom** resistor $R_2$:' },
    { type: 'formula', tex: 'V_{out} = V_{in} \\times \\frac{R_2}{R_1 + R_2}', caption: 'Two-resistor (unloaded) voltage divider.',
      where: [['V_{out}', 'output, measured across $R_2$, V'], ['V_{in}', 'input voltage, V'], ['R_1', 'top resistor, Ω'], ['R_2', 'bottom resistor, Ω']] },
    { type: 'callout', kind: 'tip', title: 'Ratios, not values', md:
      'Only the **ratio** matters for an unloaded divider: 1 kΩ + 1 kΩ and 100 kΩ + 100 kΩ both give exactly half. The values decide how much current the divider wastes — and, as you will see below, how easily a load pulls it down.' },

    { type: 'example', title: 'Designing a 3 V reference from 9 V',
      problem: 'You need about 3 V from a 9 V battery. Choose $R_1$ and $R_2$, with $R_2$ = 10 kΩ.',
      steps: [
        'You want $V_{out}/V_{in}$ = 3/9 = 1/3, so $R_2$ must be one third of the total: $R_1 + R_2 = 3R_2$, i.e. $R_1 = 2R_2$.',
        'With $R_2$ = 10 kΩ, $R_1$ = **20 kΩ**.',
        'Check: $V_{out}$ = 9 × 10/(20 + 10) = **3.0 V** ✓. The divider draws 9 V / 30 kΩ = 0.3 mA from the battery.',
        'If you only stock E12 values, 22 kΩ gives 9 × 10/32 = 2.81 V; 18 kΩ gives 3.21 V. Pick whichever error is acceptable, or use two resistors in series for $R_1$.',
      ],
      answer: '$R_1$ = 20 kΩ, $R_2$ = 10 kΩ gives 3.0 V.' },
    { type: 'check', question: { type: 'numeric',
      q: 'A divider has $R_1$ = 6.8 kΩ on top and $R_2$ = 3.2 kΩ on the bottom, fed from 15 V. What is $V_{out}$?',
      answer: 4.8, unit: 'V', tolerance: 0.02,
      calc: '15*3.2/(6.8+3.2)',
      explain: '$V_{out}$ = 15 × 3.2/(6.8 + 3.2) = 15 × 0.32 = **4.8 V**.' } },

    { type: 'text', md:
      '## The potentiometer: an adjustable divider\n\n' +
      'A [[potentiometer]] is a resistive track with a sliding contact (the **wiper**) between its ends. Connect the ends across $V_{in}$ and the wiper splits the track into two parts — a top part and a bottom part. They are $R_1$ and $R_2$ of a divider whose ratio you set by turning the knob. With the wiper at the bottom the output is 0 V; at the top it is the full input; in between it is proportional to the wiper position (for a linear track).' },
    { type: 'sim', id: 'voltage-divider', params: { mode: 'pot', Rpot: 10000, wiper: 0.3 }, title: 'A potentiometer as a divider',
      caption: 'Drag the wiper position: the track above the wiper (R₁) and the track below it (R₂) always add up to the full potentiometer resistance, and the output follows the wiper. Then connect the load: the output sags, and it is no longer simply proportional to the wiper position.' },

    { type: 'text', md:
      '## The current divider\n\n' +
      'Parallel branches share a total current in the same way series resistors share a voltage — but **upside down**: the smaller resistance takes the larger share, because it is the easier path. For two branches, each branch gets the total times the **other** resistor over the sum:' },
    { type: 'formula', tex: 'I_1 = I_T \\times \\frac{R_2}{R_1 + R_2}', caption: 'Two-branch current divider — note the *opposite* resistor on top. Likewise $I_2 = I_T R_1/(R_1 + R_2)$.',
      where: [['I_1', 'current in the branch with $R_1$, A'], ['I_T', 'total current entering the pair, A'], ['R_1, R_2', 'branch resistances, Ω']] },
    { type: 'text', md:
      'With more than two branches it is cleaner to use conductances: each branch takes its share of the total conductance, $I_x = I_T \\, G_x / G_T$.' },
    { type: 'example', title: 'Splitting 30 mA',
      problem: 'A current of 30 mA enters a 1 kΩ resistor in parallel with a 2 kΩ resistor. How does it divide?',
      steps: [
        '$I_{1k}$ = 30 mA × 2 kΩ/(1 kΩ + 2 kΩ) = **20 mA**.',
        '$I_{2k}$ = 30 mA × 1 kΩ/(3 kΩ) = **10 mA**.',
        'Check: 20 + 10 = 30 mA (KCL) ✓, and both branches have the same voltage: 20 mA × 1 kΩ = 10 mA × 2 kΩ = 20 V ✓.',
      ],
      answer: '20 mA through the 1 kΩ, 10 mA through the 2 kΩ.' },
    { type: 'callout', kind: 'warning', title: 'The classic slip: the wrong resistor on top', md:
      'In the **voltage** divider, the resistor you measure across goes on top of the fraction. In the **current** divider it is the *other* resistor. Mix them up and you get the share of the wrong part.\n\n' +
      'A ten-second check catches it: in series the **larger** resistor takes the larger voltage; in parallel the **smaller** resistor takes the larger current. If your answer says the opposite, the fraction is upside down.' },

    { type: 'text', md:
      '## The loaded divider\n\n' +
      'The divider rule assumes nothing is connected to the output. In real life you connect *something* — a load resistor $R_L$, a transistor base, a meter — and it draws current. Electrically, $R_L$ is **in parallel with $R_2$**. That parallel pair is smaller than $R_2$ alone, so it gets a smaller share of the input, and the output **drops**. This is the [[loading effect]].' },
    { type: 'formula', tex: 'V_{out} = V_{in} \\times \\frac{R_2 \\parallel R_L}{R_1 + R_2 \\parallel R_L}', caption: 'Loaded voltage divider.',
      where: [['R_L', 'load resistance connected across the output, Ω'], ['R_2 \\parallel R_L', '$R_2$ and $R_L$ in parallel $= R_2R_L/(R_2 + R_L)$, Ω']] },
    { type: 'sim', id: 'voltage-divider', params: { mode: 'fixed', Vin: 10, R1: 10000, R2: 10000, RL: 10000, loaded: true }, title: 'Loading a divider',
      caption: 'Switch the load in and out. The dashed line marks the unloaded output; the red arrow is the sag. Now make the load ten times bigger than R₂ and see how small the sag becomes.' },
    { type: 'example', title: 'How much does a load pull it down?',
      problem: 'A divider of $R_1$ = 2 kΩ and $R_2$ = 1 kΩ runs from 12 V. Find $V_{out}$ unloaded, with a 1 kΩ load, and with a 10 kΩ load.',
      steps: [
        'Unloaded: 12 × 1/(2 + 1) = **4.0 V**.',
        '1 kΩ load: $R_2 \\parallel R_L$ = 1k ∥ 1k = 500 Ω. $V_{out}$ = 12 × 0.5/(2 + 0.5) = **2.4 V** — 40 % low.',
        '10 kΩ load: 1k ∥ 10k = 909 Ω. $V_{out}$ = 12 × 0.909/(2 + 0.909) = **3.75 V** — about 6 % low.',
      ],
      answer: '4.0 V unloaded; 2.4 V with 1 kΩ; 3.75 V with 10 kΩ.' },
    { type: 'callout', kind: 'key', title: 'The ten-times rule', md:
      'Keep the load at least **ten times larger** than the bottom resistor ($R_L \\ge 10R_2$) and the output stays within about 10 % of the unloaded value. A divider that holds its voltage like this is called *stiff*. (What the load really works against is $R_1 \\parallel R_2$; that is never more than $R_2$, so the ten-times rule is always on the safe side.) If the load is too small, use smaller divider resistors (more wasted current) or put a buffer — an op-amp [[voltage follower]] — between divider and load.' },
    { type: 'callout', kind: 'note', title: 'Meters load circuits too', md:
      'A voltmeter is a load. A digital multimeter typically has about 10 MΩ of input resistance, which hardly disturbs a divider made of kilohms — but across a 1 MΩ resistor it causes a noticeable error.' },
    { type: 'check', question: { type: 'mcq',
      q: 'A 10 kΩ / 10 kΩ divider gives 5.0 V unloaded. Which load changes the output the **least**?',
      choices: ['1 kΩ', '10 kΩ', '47 kΩ', '1 MΩ'], answer: 3,
      explain: 'The larger the load, the less current it draws and the less it lowers $R_2 \\parallel R_L$. 1 MΩ is 100× $R_2$, so the output is only about 0.5 % low (4.98 V).' } },

    { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
    { type: 'sim', id: 'analog-builder', params: { preset: 'loaded-divider', height: 400 }, title: 'A loaded divider you can rewire',
      caption: 'Select the potentiometer and drag its slider, then click the switch to connect the 10 kΩ load and watch the output sag. Every part can be changed, moved or replaced.' },
    { type: 'keypoints', items: [
      'Voltage-divider rule: $V_x = V_S\\,R_x/R_T$; two resistors: $V_{out} = V_{in}R_2/(R_1+R_2)$.',
      'Only the ratio sets an unloaded divider’s output; the values set its current and stiffness.',
      'A potentiometer is a divider whose ratio is set by the wiper position.',
      'Current divider: the smaller resistance takes the bigger share; $I_1 = I_T R_2/(R_1+R_2)$.',
      'A load sits in parallel with $R_2$ and pulls the output down — the loading effect.',
      'Keep $R_L \\ge 10R_2$ for a stiff divider, or buffer the output.',
    ] },
  ],
  quiz: [
    { type: 'numeric', q: 'A divider has $R_1$ = 3 kΩ and $R_2$ = 1 kΩ across 20 V. What is the voltage across $R_2$?',
      answer: 5, unit: 'V', tolerance: 0.02,
      calc: '20*1/(3+1)',
      explain: '$V_{out}$ = 20 × 1/(3 + 1) = **5 V**.' },
    { type: 'numeric', q: 'Three resistors of 1 kΩ, 2 kΩ and 7 kΩ are in series across 50 V. Using the divider rule, what is the voltage across the 2 kΩ resistor?',
      answer: 10, unit: 'V', tolerance: 0.02,
      calc: [{ expr: '1+2+7', label: '$R_T$ in kΩ' }, { expr: '50*2/Ans', label: 'Divider rule' }],
      explain: '$R_T$ = 10 kΩ, so $V$ = 50 × 2/10 = **10 V**. No need to find the current first.' },
    { type: 'tf', q: 'A 1 kΩ + 1 kΩ divider and a 1 MΩ + 1 MΩ divider give the same unloaded output.',
      answer: true, explain: 'Both have the ratio 1/2. They differ in current drawn (1000× different) and in how easily a load pulls them down.' },
    { type: 'numeric', q: 'A total of 12 mA divides between 3 kΩ and 6 kΩ in parallel. How much current flows in the 3 kΩ branch?',
      answer: 0.008, unit: 'A', tolerance: 0.02,
      calc: '12e-3*6/(3+6)',
      explain: '$I_{3k}$ = 12 mA × 6/(3 + 6) = **8 mA** (the smaller resistor takes the bigger share). The 6 kΩ branch carries 4 mA.' },
    { type: 'mcq', q: 'A load resistor is connected across the output of a voltage divider. What happens to $V_{out}$?',
      choices: ['It rises', 'It falls', 'It stays the same', 'It reverses polarity'], answer: 1,
      explain: 'The load is in parallel with $R_2$, which lowers the bottom resistance and its share of the input voltage.' },
    { type: 'numeric', q: 'A 10 kΩ / 10 kΩ divider runs from 10 V. What is the output with a 10 kΩ load connected?',
      answer: 3.333, unit: 'V', tolerance: 0.02,
      calc: [{ expr: 'par(10e3,10e3)', label: '10 kΩ ∥ 10 kΩ', unit: 'Ω' }, { expr: '10*Ans/(10e3+Ans)', label: 'Loaded output' }],
      explain: '10k ∥ 10k = 5 kΩ, so $V_{out}$ = 10 × 5/(10 + 5) = **3.33 V** — down from 5 V unloaded.' },
    { type: 'multi', q: 'Which of these make a divider’s output **less** sensitive to its load? (Select all that apply.)',
      choices: ['Using smaller values for R₁ and R₂ with the same ratio', 'Using a larger load resistance', 'Adding a voltage follower between the divider and the load', 'Using larger values for R₁ and R₂ with the same ratio'],
      answer: [0, 1, 2], explain: 'Smaller divider resistors (or a bigger load) make $R_L$ relatively large compared with $R_2$. A follower draws almost no current from the divider. Bigger divider resistors make loading **worse**.' },
    { type: 'match', q: 'A potentiometer is connected across 10 V. Match each wiper position (measured from the bottom end) with the output.',
      pairs: [['Bottom end', '0 V'], ['One quarter up', '2.5 V'], ['Half way', '5 V'], ['Top end', '10 V']],
      explain: 'With no load, a linear potentiometer is a divider whose ratio equals the wiper position.' },
    { type: 'gen', exercise: 'voltage-divider-output' },
    { type: 'gen', exercise: 'loaded-divider-output' },
  ],
});
