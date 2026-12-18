/* Lesson: Charge, voltage and current */
(function () {
  'use strict';

  /* Copper atom figure: 29 protons, electron shells 2 · 8 · 18 · 1 (drawn flat, not to scale). */
  function atomSvg() {
    const cx = 150, cy = 140;
    const shells = [[34, 2], [56, 8], [82, 18], [112, 1]];
    let s = '<svg viewBox="0 0 530 280" width="100%" style="max-width:580px" role="img" aria-label="Simplified copper atom: nucleus with 29 protons and electron shells holding 2, 8, 18 and 1 electrons">';
    shells.forEach(([r, n], k) => {
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="var(--c-line)" stroke-width="' + (k === 3 ? 1.6 : 1.1) + '"' + (k === 3 ? ' stroke-dasharray="5 4"' : '') + '/>';
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + k * 0.5 - (k === 3 ? 0.62 : 0);
        const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        const val = k === 3;
        s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (val ? 8 : 5.5) + '" fill="var(--c-electron)"' + (val ? ' stroke="var(--c-warn)" stroke-width="3"' : '') + '/>';
        if (val) s += '<text x="' + x.toFixed(1) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">−</text>';
      }
    });
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="19" fill="var(--c-pos)"/>';
    s += '<text x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle" font-size="14" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">+29</text>';
    const lab = (x, y, t, b, c) => '<text x="' + x + '" y="' + y + '" font-size="' + (b ? 14 : 13) + '"' + (b ? ' font-weight="700"' : '') + ' fill="' + (c || 'var(--c-ink)') + '" font-family="system-ui,sans-serif">' + t + '</text>';
    s += lab(290, 52, 'Copper (Cu), 29 electrons', true);
    s += lab(290, 80, 'Inner shells: 2 + 8 + 18', false, 'var(--c-muted)');
    s += lab(290, 100, 'held tightly by the nucleus', false, 'var(--c-muted)');
    s += lab(290, 140, 'Outer (valence) shell: 1', true, 'var(--c-warn)');
    s += lab(290, 160, 'held so weakly that it wanders', false, 'var(--c-muted)');
    s += lab(290, 180, 'off and becomes a free electron', false, 'var(--c-muted)');
    s += lab(290, 222, 'Nucleus: 29 protons (+)', false, 'var(--c-muted)');
    s += '<line x1="246" y1="128" x2="284" y2="136" stroke="var(--c-warn)" stroke-width="1.5"/>';
    return s + '</svg>';
  }

  /* DC vs AC sketch: two small graphs of current against time. */
  function dcAcSvg() {
    const panel = (x0, title, path, col) =>
      '<g transform="translate(' + x0 + ',0)">' +
      '<text x="0" y="18" font-size="13" font-weight="700" fill="var(--c-ink)" font-family="system-ui,sans-serif">' + title + '</text>' +
      '<line x1="10" y1="40" x2="10" y2="150" stroke="var(--c-muted)" stroke-width="1.2"/>' +
      '<line x1="10" y1="100" x2="210" y2="100" stroke="var(--c-muted)" stroke-width="1.2"/>' +
      '<text x="214" y="104" font-size="11" fill="var(--c-muted)" font-family="system-ui,sans-serif">t</text>' +
      '<text x="16" y="44" font-size="11" fill="var(--c-muted)" font-family="system-ui,sans-serif">I</text>' +
      '<path d="' + path + '" fill="none" stroke="' + col + '" stroke-width="3" stroke-linecap="round"/>' +
      '</g>';
    let sine = '';
    for (let i = 0; i <= 100; i++) {
      const x = 10 + i * 1.95, y = 100 - 42 * Math.sin((i / 100) * Math.PI * 4);
      sine += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
    }
    return '<svg viewBox="0 0 480 160" width="100%" style="max-width:520px" role="img" aria-label="Direct current is a flat line on one side of zero; alternating current swings above and below zero">' +
      panel(10, 'Direct current (DC)', 'M10 62 L205 62', 'var(--c-analog)') +
      panel(260, 'Alternating current (AC)', sine, 'var(--c-trace2)') +
      '</svg>';
  }

  EL.lesson({
    id: 'charge-voltage-current',
    subcategory: 'basics',
    title: 'Charge, voltage and current',
    summary: 'Free electrons, the coulomb, voltage as energy per charge, current as charge per second, and why a circuit must be closed.',
    level: 'beginner',
    minutes: 30,
    objectives: [
      'Explain where the free electrons in a metal come from',
      'Define the coulomb, the volt and the ampere in terms of charge, energy and time',
      'Use $I = Q/t$ and $V = W/Q$',
      'Describe what is needed for current to flow, and the difference between DC and AC',
      'Tell conventional current from electron flow',
    ],
    references: [
      { book: 'grob', where: 'Chapter 1, Electricity (1–1 to 1–10: charge, the coulomb, the volt, current, the closed circuit, direction of current, DC and AC)' },
      { book: 'floyd', where: 'Chapter 2, Voltage, Current, and Resistance (2–1 to 2–4 and 2–6)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.2 Electric Current, 2.3 Voltage, 2.4 A Microscopic View of Conduction)' },
    ],
    tags: ['charge', 'voltage', 'current', 'electron', 'coulomb', 'DC', 'AC'],
    blocks: [
      {
        type: 'text',
        md:
          'Switch on a flashlight and the bulb lights instantly. Nothing visible moves, yet energy has traveled from the battery to the lamp. ' +
          'To understand how, we need three ideas: **charge** (the "stuff" that moves), **voltage** (the push that gives it energy) and **current** (how fast it moves past a point).',
      },
      {
        type: 'text',
        md:
          '## Atoms and free electrons\n\n' +
          'Every atom has a small, heavy **nucleus** of positively charged protons (plus neutral neutrons), surrounded by much lighter, negatively charged **electrons**. ' +
          'Normally the number of electrons equals the number of protons, so the atom as a whole is neutral.\n\n' +
          'Electrons sit in shells. The ones in the inner shells are held firmly; the outermost ones — the [[valence electron|valence electrons]] — are held more loosely. ' +
          'In a metal such as copper, the single valence electron of each atom is held so weakly that it drifts away and roams through the solid. ' +
          'These **[[free electron|free electrons]]** — roughly one per atom, an enormous number in every cubic millimeter — are what make metals good conductors.',
      },
      { type: 'figure', svg: atomSvg(), caption: 'A simplified copper atom. Real electrons do not run on flat circular tracks, but the picture shows the key fact: one lonely outer electron per atom, easily set free.' },
      {
        type: 'text',
        md:
          '## Charge and the coulomb\n\n' +
          '[[Charge]] is a property of particles, like mass. It comes in two kinds: **positive** (protons) and **negative** (electrons). ' +
          'Like charges repel, unlike charges attract — and that force is what drives everything in electricity.\n\n' +
          'A single electron carries a minute charge, so we count charge in a much bigger unit, the **[[coulomb]]** (C):',
      },
      {
        type: 'formula',
        tex: '1\\text{ C} \\approx 6.25 \\times 10^{18} \\text{ electrons} \\quad\\quad e = 1.602 \\times 10^{-19}\\text{ C}',
        caption: 'One coulomb is the charge of about six and a quarter billion billion electrons.',
        where: [
          ['\\text{C}', 'coulomb, the unit of charge (symbol for the quantity: *Q*)'],
          ['e', 'the charge of one electron (negative) or one proton (positive)'],
        ],
      },
      {
        type: 'text',
        md:
          'An object is **charged** when its electrons and protons no longer balance: extra electrons make it negative, missing electrons make it positive. ' +
          'Rubbing a balloon on your hair moves a tiny fraction of a microcoulomb — enough to make your hair stand up.',
      },
      {
        type: 'text',
        md:
          '## Voltage: energy per charge\n\n' +
          'Pulling positive and negative charges apart takes work, just as lifting a weight does. A battery uses a chemical reaction to do that work: it piles electrons up on its negative terminal and removes them from the positive one. ' +
          'The separated charges now store energy — they "want" to get back together.\n\n' +
          '[[Voltage]] (also called **potential difference**) measures how much energy each coulomb of charge gains or loses between two points:',
      },
      {
        type: 'formula',
        tex: 'V = \\frac{W}{Q}',
        caption: 'One volt is one joule of energy per coulomb of charge: 1 V = 1 J/C.',
        where: [
          ['V', 'voltage between two points, in volts (V)'],
          ['W', 'energy (work) given to or taken from the charge, in joules (J)'],
          ['Q', 'charge moved between the two points, in coulombs (C)'],
        ],
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Voltage is always between two points',
        md:
          'A voltage is like a difference in height: it only makes sense between *two* places. "The battery is 9 V" means its + terminal is 9 V above its − terminal. ' +
          'When someone gives the voltage "at" a single point, they mean measured from a shared reference point called [[ground]].',
      },
      {
        type: 'text',
        md:
          '## Current: charge on the move\n\n' +
          'Join the two terminals through a lamp and its connecting wires, and the free electrons in the metal feel the push. They keep bumping into the metal’s atoms, but on top of their random jiggling they slowly **drift** from the − terminal toward the + terminal. ' +
          'This steady flow of charge is the [[current]]:',
      },
      {
        type: 'formula',
        tex: 'I = \\frac{Q}{t}',
        caption: 'One ampere is one coulomb of charge passing a point every second: 1 A = 1 C/s.',
        where: [
          ['I', 'current, in amperes (A)'],
          ['Q', 'charge passing a point, in coulombs (C)'],
          ['t', 'time taken, in seconds (s)'],
        ],
      },
      {
        type: 'sim',
        id: 'electron-drift',
        title: 'Inside a copper wire',
        caption: 'Raise the voltage and watch the zig-zag paths lean toward the + end. The net count on the dashed line is the current. Notice how small the drift is compared with the random motion.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Slow electrons, fast signal',
        md:
          'In a typical wire the electrons drift at well under a millimeter per second — yet the lamp lights the instant you close the switch. ' +
          'That is because the wire is already **full** of free electrons. Like water in a full hose, pushing at one end makes charge move everywhere along the loop almost at once; the push (the electric field) travels at close to the speed of light.',
      },
      {
        type: 'example',
        title: 'Charging a phone',
        problem: 'A charger pushes a steady 0.5 A into a phone battery for 2 hours. (a) How much charge is delivered? (b) If the battery voltage is 3.7 V, how much energy does that charge carry?',
        steps: [
          'Convert time to seconds: 2 h = 2 × 3600 s = 7200 s.',
          '(a) $Q = I \\cdot t$ = 0.5 A × 7200 s = **3600 C**.',
          '(b) Rearrange $V = W/Q$ to $W = V \\cdot Q$ = 3.7 V × 3600 C = **13,320 J** (about 13.3 kJ).',
        ],
        answer: '3600 C of charge, carrying about 13.3 kJ of energy.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'In 4 seconds, 10 C of charge flows past a point in a wire. What is the current?',
          answer: 2.5,
          unit: 'A',
          calc: '10/4',
          explain: '$I = Q / t$ = 10 C / 4 s = **2.5 A** (2.5 coulombs every second).',
        },
      },
      {
        type: 'text',
        md:
          '## The closed circuit\n\n' +
          'Current only flows when there is a **complete loop** of conducting material from one terminal of the source, through the load, and back to the other terminal. ' +
          'Every working circuit has the same three parts:',
      },
      {
        type: 'steps',
        title: 'Three things every circuit needs',
        items: [
          { title: 'A source of voltage', md: 'A battery, a power supply or a generator: it gives energy to the charge.' },
          { title: 'A load', md: 'The part that uses the energy — a lamp, a heater, a motor, a resistor.' },
          { title: 'A closed conducting path', md: 'Wires (and usually a switch) that connect the load across the source, forming a [[closed circuit]].' },
        ],
      },
      {
        type: 'text',
        md:
          'Open a switch or break a wire and you have an [[open circuit]]: the current stops everywhere in the loop at once. The voltage of the source is still there — it now appears across the gap — but no charge can move. ' +
          'Charge is not used up in the load: the same current that leaves the source comes back to it. What the load uses is the **energy** the charge carries.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Conventional current (+ → −)',
            md:
              'The direction in which **positive** charge would move: out of the + terminal, through the circuit, into the − terminal. ' +
              'It was chosen before the electron was discovered and is used on schematics, in semiconductor symbols and in most textbooks.',
          },
          {
            title: 'Electron flow (− → +)',
            md:
              'The direction the electrons in a metal actually drift: out of the − terminal, around the loop, into the + terminal. ' +
              'Some technician courses prefer it. Both give exactly the same answers — only the arrows are reversed.',
          },
        ],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Choose your direction',
        md: 'The animations on this site follow the setting **Direction of current in animations** (in Settings). Switch it and replay the copper-wire animation above: the arrow flips, the electrons do not.',
      },
      {
        type: 'text',
        md:
          '## Direct and alternating current\n\n' +
          '[[Direct current]] (DC) flows in **one direction** only, because the source keeps the same polarity — batteries, solar cells and the supplies inside electronic equipment give DC. ' +
          '[[Alternating current]] (AC) **reverses direction** periodically because the source keeps swapping its polarity; the power line in North America goes through 60 complete back-and-forth cycles every second (50 in much of the rest of the world).',
      },
      { type: 'figure', svg: dcAcSvg(), caption: 'DC stays on one side of zero; AC swings back and forth. Electricity Fundamentals uses DC — AC gets its own section later.' },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Measuring voltage and current',
        md:
          'A **voltmeter** is connected *across* the two points you are comparing — nothing needs to be disconnected. ' +
          'An **ammeter** must be put *in* the path of the current, so the circuit is broken and the meter inserted into the gap. ' +
          'A [[multimeter]] does both; you will use one on the DC bench in the [Ohm’s law lesson](#lesson-ohms-law).',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A flashlight has a good battery and a good bulb, but the switch is off. Which statement is true?',
          choices: [
            'There is no voltage anywhere in the flashlight',
            'The battery voltage appears across the open switch, but no current flows',
            'A small current still flows through the bulb',
            'The battery slowly loses its charge through the bulb',
          ],
          answer: 1,
          explain: 'With the switch open the loop is broken, so the current is zero everywhere. The battery still has its voltage, and it appears across the gap in the switch.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'Metals conduct because each atom gives up a loosely held valence electron, which becomes a free electron.',
          'Charge is measured in coulombs; 1 C is the charge of about $6.25 \\times 10^{18}$ electrons.',
          'Voltage is energy per unit charge between two points: $V = W/Q$, 1 V = 1 J/C.',
          'Current is the rate of flow of charge: $I = Q/t$, 1 A = 1 C/s.',
          'Current needs a closed circuit: a source, a load and a complete conducting path. Opening the path stops the current everywhere.',
          'Conventional current goes + → −; electron flow goes − → +. Both describe the same thing.',
          'DC keeps one direction; AC reverses periodically.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why is copper a good conductor?',
        choices: [
          'Its atoms have no electrons',
          'Each atom’s single outer electron is so weakly held that it becomes a free electron',
          'Its protons can move freely through the metal',
          'It is magnetic',
        ],
        answer: 1,
        explain: 'Copper atoms have one loosely held valence electron. These electrons leave their atoms and roam the metal as free electrons, ready to carry current. Protons stay locked in the nuclei.',
      },
      {
        type: 'tf',
        q: 'The voltage of a battery is a property of a single terminal.',
        answer: false,
        explain: 'Voltage is always a difference between two points — here between the + and − terminals. A "voltage at a point" really means measured from a reference point, usually ground.',
      },
      {
        type: 'numeric',
        q: 'A current of 20 mA flows for 5 minutes. How much charge passes? (answer in coulombs)',
        answer: 6,
        unit: 'C',
        calc: '20e-3*300',
        explain: '$Q = I \\cdot t$ = 0.020 A × 300 s = **6 C**. Remember to turn minutes into seconds and mA into A.',
      },
      {
        type: 'numeric',
        q: 'A source gives 36 J of energy to 4 C of charge. What is its voltage?',
        answer: 9,
        unit: 'V',
        calc: '36/4',
        explain: '$V = W / Q$ = 36 J / 4 C = **9 V** (9 joules for every coulomb).',
      },
      {
        type: 'match',
        q: 'Match each quantity with its unit and the definition of that unit.',
        pairs: [
          ['Charge', 'coulomb (≈ 6.25 × 10¹⁸ electrons)'],
          ['Voltage', 'volt (1 J per C)'],
          ['Current', 'ampere (1 C per s)'],
          ['Energy', 'joule'],
        ],
        explain: 'Charge → coulomb; voltage → volt = joule per coulomb; current → ampere = coulomb per second; energy → joule.',
      },
      {
        type: 'multi',
        q: 'Which of these are needed for a steady current to flow? (choose all that apply)',
        choices: ['A source of voltage', 'A complete, closed path', 'A load or other conducting route between the terminals', 'An ammeter in the circuit', 'Alternating voltage'],
        answer: [0, 1, 2],
        explain: 'Current needs a source and a closed conducting path through something connected between the terminals. Meters are optional, and DC works perfectly well.',
      },
      {
        type: 'mcq',
        q: 'In a metal wire carrying current, which way do the electrons drift?',
        choices: ['From the + terminal toward the − terminal', 'From the − terminal toward the + terminal', 'They do not move at all', 'Back and forth, even with DC'],
        answer: 1,
        explain: 'Electrons are negative, so they are pushed away from − and pulled toward +. Conventional current is drawn the other way, + → −.',
      },
      {
        type: 'order',
        q: 'Put these steps in order for what happens when you close the switch of a flashlight.',
        items: [
          'The switch completes the loop',
          'The electric field spreads around the circuit almost at the speed of light',
          'Free electrons everywhere in the loop start drifting together',
          'Charge passing through the lamp filament gives up its energy as heat and light',
        ],
        explain: 'Closing the switch completes the path; the push travels around the loop almost instantly; electrons all along the wire start drifting; energy is delivered in the lamp. No electron has to travel from the battery to the lamp first.',
      },
      { type: 'gen', exercise: 'charge-current-time' },
      { type: 'gen', exercise: 'voltage-energy-charge' },
    ],
  });
})();
