/* Lesson: Electric power and energy */
EL.lesson({
  id: 'power-and-energy',
  subcategory: 'basics',
  title: 'Electric power and energy',
  summary: 'How fast a circuit turns electrical energy into heat, light or motion — P = VI, I²R and V²/R — plus resistor wattage, kilowatt-hours, efficiency and shock safety.',
  level: 'beginner',
  minutes: 35,
  sims: ['ohms-law-wheel'],
  objectives: [
    'Tell energy (joules) from power (watts) and use $W = P \\cdot t$',
    'Calculate power with $P = V \\cdot I$, $P = I^{2}R$ and $P = V^{2}/R$ and choose the right form',
    'Pick a resistor power rating with a sensible safety margin',
    'Work out energy use in kilowatt-hours and its cost, and calculate efficiency',
    'Explain why current through the body is dangerous and follow basic bench-safety rules',
  ],
  references: [
    { book: 'grob', where: 'Chapter 3, Ohm’s Law (3–7 to 3–11: electric power, power dissipation in resistance, power formulas, choosing a resistor, electric shock)' },
    { book: 'floyd', where: 'Chapter 3, Ohm’s Law, Energy, and Power (3–3 to 3–6) and Chapter 1 section 1–5, Electrical Safety' },
    { book: 'scherz', where: 'Chapter 2, Theory (2.7 Heat and Power, 2.12.1 Resistor Power Ratings)' },
  ],
  tags: ['power', 'energy', 'watt', 'kilowatt-hour', 'efficiency', 'power rating', 'safety'],
  blocks: [
    {
      type: 'text',
      md:
        'Every circuit exists to move energy somewhere: into the light of an LED, the heat of a toaster, the motion of a motor, the sound of a speaker. ' +
        'Two related ideas describe this:\n\n' +
        '* **[[Energy]]** is *how much* — the total amount of work done, in **[[joule|joules]]** (J).\n' +
        '* **[[Power]]** is *how fast* — the energy transferred each second, in **[[watt|watts]]** (W). One watt is one joule per second.\n\n' +
        'A 100 W lamp uses energy ten times as fast as a 10 W lamp: in one hour it uses as much as the 10 W lamp does in ten.',
    },
    {
      type: 'formula',
      tex: 'P = \\frac{W}{t} \\quad\\quad W = P \\cdot t',
      caption: 'Power is energy per unit time; energy is power multiplied by time.',
      where: [
        ['P', 'power, in watts (W = J/s)'],
        ['W', 'energy, in joules (J)'],
        ['t', 'time, in seconds (s)'],
      ],
    },
    {
      type: 'text',
      md:
        '## Power in a circuit: P = V × I\n\n' +
        'Voltage tells you how many joules each coulomb delivers; current tells you how many coulombs pass each second. Multiply them and you get joules per second — watts:\n\n' +
        '$$\\frac{\\text{joules}}{\\text{coulomb}} \\times \\frac{\\text{coulombs}}{\\text{second}} = \\frac{\\text{joules}}{\\text{second}}$$',
    },
    {
      type: 'formula',
      tex: 'P = V \\cdot I',
      caption: 'The power taken by any part equals the voltage across it times the current through it.',
      where: [
        ['P', 'power, in watts (W)'],
        ['V', 'voltage across the part, in volts (V)'],
        ['I', 'current through the part, in amperes (A)'],
      ],
    },
    {
      type: 'text',
      md:
        'For a resistor, Ohm’s law lets you swap V or I for the other two quantities, which gives two more versions. Use whichever matches what you know:\n\n' +
        '* Replace V with $I \\cdot R$: $P = (I \\cdot R) \\cdot I = I^{2}R$\n' +
        '* Replace I with $V/R$: $P = V \\cdot (V/R) = V^{2}/R$',
    },
    {
      type: 'formula',
      tex: 'P = I^{2} R = \\frac{V^{2}}{R}',
      caption: 'Power dissipated in a resistance. The squares matter: double the current (or voltage) and the heat goes up four times.',
      where: [
        ['I', 'current through the resistance, in amperes'],
        ['V', 'voltage across the resistance, in volts'],
        ['R', 'resistance, in ohms'],
      ],
    },
    {
      type: 'sim',
      id: 'dc-bench',
      params: { V: 3, R: 100, rating: 0.25 },
      title: 'Watch a ¼ W resistor warm up',
      caption: 'A 100 Ω, ¼ W resistor on the bench. Turn the supply up slowly and watch the power readout — and the resistor. Where does it start to overheat? What happens if you keep going? (**Replace part** fixes it.)',
    },
    {
      type: 'callout',
      kind: 'key',
      title: 'All the power in a resistor becomes heat',
      md:
        'A resistor does not store energy: every joule it receives leaves as heat. That heat must escape into the air (or the board) fast enough, or the resistor’s temperature keeps climbing. ' +
        'The **[[power rating]]** is the power a resistor can dissipate continuously without overheating. Exceed it and the resistor discolors, drifts in value and finally burns open.',
    },
    {
      type: 'text',
      md:
        '## Choosing a resistor’s wattage\n\n' +
        'Calculate the power the resistor will dissipate, then choose a standard rating that is comfortably **larger** — a margin of about **two** is the usual rule of thumb. ' +
        'The margin covers supply variations, resistor tolerance and a hot environment, and a resistor running at half its rating lives longer.',
    },
    {
      type: 'table',
      head: ['Rating', 'Typical body size (leaded)', 'Typical use'],
      rows: [
        ['⅛ W', 'about 3 mm long', 'signal circuits, LED resistors in low-power gear'],
        ['¼ W', 'about 6 mm long', 'the everyday general-purpose resistor'],
        ['½ W', 'about 9 mm long', 'small power circuits'],
        ['1 W, 2 W', '12–18 mm', 'supplies, LED strings'],
        ['5 W and up', 'cement-coated or metal-clad blocks', 'loads, current sensing, heaters'],
      ],
      caption: 'Power rating is mainly a question of size: a bigger body has more surface to shed heat.',
    },
    {
      type: 'example',
      title: 'Picking the right resistor',
      problem: 'A 330 Ω resistor will be connected directly across a 12 V supply. How much power will it dissipate, and which rating should you use?',
      steps: [
        'You know V and R, so use $P = V^{2}/R$ = 12² / 330 = 144 / 330 = **0.436 W**.',
        'Check with the current: $I = V/R$ = 12 / 330 = 36.36 mA, and $P = V \\cdot I$ = 12 × 0.03636 = 0.436 W ✓',
        'A ¼ W part would burn; a ½ W part would run at 87 % of its rating — hot and short-lived.',
        'With a margin of two you need at least 0.87 W, so choose a **1 W** resistor.',
      ],
      answer: 'About 0.44 W — use a 1 W resistor.',
    },
    {
      type: 'keys',
      calc: '12^2/330',
      unit: 'W',
      title: 'On the calculator: 12² ÷ 330 Ω',
      caption: 'The x² key squares the voltage before the division; the result comes with its prefix, so it reads 436.4 mW.',
    },
    {
      type: 'check',
      question: {
        type: 'numeric',
        q: 'A current of 50 mA flows through a 220 Ω resistor. How much power does it dissipate?',
        answer: 0.55,
        unit: 'W',
        calc: '(50e-3)^2*220',
        explain: 'You know I and R, so $P = I^{2}R$ = (0.05 A)² × 220 Ω = 0.0025 × 220 = **0.55 W** — too much for a ½ W part.',
      },
    },
    {
      type: 'text',
      md:
        '## Energy and the kilowatt-hour\n\n' +
        'The joule is tiny on a household scale — an electric kettle uses hundreds of thousands of them to boil a quart of water. Electric utilities therefore bill in **[[kilowatt-hour|kilowatt-hours]]** (kWh): ' +
        'the energy used by a 1 kW load running for one hour.',
    },
    {
      type: 'formula',
      tex: '1\\text{ kWh} = 1000\\text{ W} \\times 3600\\text{ s} = 3.6 \\times 10^{6}\\text{ J} = 3.6\\text{ MJ}',
      caption: 'Energy in kWh = power in kilowatts × time in hours.',
      where: [
        ['\\text{kWh}', 'kilowatt-hour, a unit of energy (not of power!)'],
        ['\\text{W}', 'watt (here the unit, not the symbol for energy)'],
        ['\\text{J}', 'joule, the SI unit of energy'],
      ],
    },
    {
      type: 'example',
      title: 'Running a heater',
      problem: 'A 1.5 kW space heater runs for 3 hours a day for 30 days. Electricity costs 20 cents per kWh. How much energy is used, and what does it cost?',
      steps: [
        'Total time: 3 h × 30 = 90 h.',
        'Energy: 1.5 kW × 90 h = **135 kWh** (that is 135 × 3.6 MJ ≈ 486 MJ).',
        'Cost: 135 kWh × 20 cents = **2700 cents**, which is \\$27.00.',
      ],
      answer: '135 kWh, costing 2700 cents (\\$27).',
    },
    {
      type: 'text',
      md:
        '## Efficiency\n\n' +
        'No real device turns all its input energy into the form we want. A power supply, a motor or a lamp always loses some as heat. ' +
        '**[[Efficiency]]** compares the useful output with the input:',
    },
    {
      type: 'formula',
      tex: '\\eta = \\frac{P_{out}}{P_{in}} \\times 100\\%',
      caption: 'Efficiency is always less than 100 %. The difference, $P_{in} - P_{out}$, is lost — almost always as heat.',
      where: [
        ['\\eta', 'efficiency (Greek letter eta), in percent'],
        ['P_{out}', 'useful output power, in watts'],
        ['P_{in}', 'input power, in watts'],
      ],
    },
    {
      type: 'example',
      title: 'A phone charger',
      problem: 'A charger takes 12 W from the wall outlet and delivers 5 V at 2 A to a phone. What is its efficiency, and how much power is lost as heat?',
      steps: [
        'Output power: $P_{out} = V \\cdot I$ = 5 V × 2 A = 10 W.',
        'Efficiency: η = 10 / 12 × 100 % ≈ **83 %**.',
        'Losses: 12 W − 10 W = **2 W** of heat — which is why the charger feels warm.',
      ],
      answer: 'About 83 % efficient, with 2 W lost as heat.',
    },
    {
      type: 'callout',
      kind: 'safety',
      title: 'Electric shock: it is the current that hurts',
      md:
        'Your body is a resistor. Touch two points at different voltages and Ohm’s law decides the current through you: $I = V / R_{body}$. ' +
        'Dry skin hand-to-hand is roughly tens of kilohms, but wet or broken skin can drop to around 1 kΩ — so the same voltage drives far more current.\n\n' +
        '* About **1 mA** can be felt as a tingle.\n' +
        '* Around **10 mA** or more makes muscles clamp, so you may be unable to let go.\n' +
        '* Around **100 mA** through the chest can stop the heart’s normal rhythm — often fatal.\n\n' +
        'Voltages above roughly 30 V should be treated as dangerous, and line voltage (the 120 V of a wall outlet) can kill. On the bench: switch off and unplug before touching a circuit, ' +
        'keep one hand away from the circuit (so current cannot pass across your chest), remove rings and watches, leave work on live line-voltage wiring to people trained for it (and never work on line-powered equipment alone), and remember that large capacitors can stay charged after power is removed.',
    },
    {
      type: 'check',
      question: {
        type: 'mcq',
        q: 'Why is a 120 V shock with wet hands much more dangerous than with dry hands?',
        choices: [
          'Water raises the voltage of the supply',
          'Wet skin has much lower resistance, so a much larger current flows through the body',
          'Water stores electric charge like a battery',
          'It is not — only the voltage matters',
        ],
        answer: 1,
        explain: 'With the same voltage, $I = V/R$: dropping the body’s resistance from tens of kilohms to around 1 kΩ raises the current many times — at 120 V from around 5 mA, a painful shock, to roughly 120 mA, more than enough to stop the heart. Dry hands are no protection, though: at line voltage the skin’s resistance soon breaks down, so a 120 V shock can kill in any conditions.',
      },
    },
    {
      type: 'keypoints',
      items: [
        'Energy (J) is how much; power (W = J/s) is how fast. $W = P \\cdot t$.',
        'For any part, $P = V \\cdot I$; for a resistance also $P = I^{2}R$ and $P = V^{2}/R$ — pick the form that uses what you know.',
        'Power goes up with the **square** of current or voltage: double either one and the heat quadruples.',
        'All the power in a resistor becomes heat. Choose a rating at least about twice the calculated dissipation.',
        '1 kWh = 3.6 MJ; energy in kWh = kilowatts × hours, and cost = kWh × price per kWh.',
        'Efficiency η = $P_{out}/P_{in}$; the rest is lost as heat.',
        'Shock danger depends on the current through the body; treat anything above about 30 V with respect and work on circuits only when they are off.',
      ],
    },
  ],
  quiz: [
    {
      type: 'mcq',
      q: 'What is the difference between energy and power?',
      choices: [
        'Energy is how much work is done; power is how fast it is done',
        'Power is how much work is done; energy is how fast it is done',
        'They are two names for the same thing',
        'Energy is only for AC, power is only for DC',
      ],
      answer: 0,
      explain: 'Energy (joules) is the total amount; power (watts) is the rate — joules per second.',
    },
    {
      type: 'numeric',
      q: 'A 12 V car headlamp draws 4.5 A. What is its power?',
      answer: 54,
      unit: 'W',
      calc: '12*4.5',
      explain: '$P = V \\cdot I$ = 12 V × 4.5 A = **54 W**.',
    },
    {
      type: 'numeric',
      q: 'A 1 kΩ resistor is connected across 20 V. What power does it dissipate?',
      answer: 0.4,
      unit: 'W',
      calc: '20^2/1e3',
      explain: 'You know V and R: $P = V^{2}/R$ = 400 / 1000 = **0.4 W** (400 mW).',
    },
    {
      type: 'mcq',
      q: 'The current through a resistor is tripled. By what factor does the power it dissipates change?',
      choices: ['× 3', '× 6', '× 9', '× 1/3'],
      answer: 2,
      calc: '3^2',
      explain: '$P = I^{2}R$: tripling I multiplies P by 3² = **9**.',
    },
    {
      type: 'tf',
      q: 'The kilowatt-hour is a unit of power.',
      answer: false,
      explain: 'A kilowatt-hour is **energy**: power (kW) multiplied by time (h). 1 kWh = 3.6 MJ.',
    },
    {
      type: 'match',
      q: 'Match the quantities you know with the most direct power formula.',
      pairs: [['V and I', 'P = V · I'], ['I and R', 'P = I² · R'], ['V and R', 'P = V² / R'], ['energy W and time t', 'P = W / t']],
      explain: 'Each form saves you a step: use the one built from the two quantities you already have.',
    },
    {
      type: 'multi',
      q: 'Which are good bench-safety habits? (choose all that apply)',
      choices: [
        'Switch off and unplug before touching a circuit',
        'Keep one hand away from the circuit when probing live equipment',
        'Remove rings and metal watch straps',
        'Assume a large capacitor is discharged as soon as the power is off',
        'Test a line-voltage circuit by touching it briefly with dry fingers',
      ],
      answer: [0, 1, 2],
      explain: 'Working dead, the one-hand rule and removing jewelry all reduce risk. Large capacitors can stay charged for a long time, and touching a live circuit is never a test.',
    },
    {
      type: 'numeric',
      q: 'A motor takes 400 W from the supply and delivers 340 W of mechanical power. What is its efficiency, in percent?',
      answer: 85,
      unit: '%',
      tolerance: 0.01,
      calc: '340/400*100',
      explain: 'η = 340 / 400 × 100 % = **85 %**; the other 60 W become heat.',
    },
    { type: 'gen', exercise: 'power-three-forms' },
    { type: 'gen', exercise: 'energy-cost-kwh' },
  ],
});
