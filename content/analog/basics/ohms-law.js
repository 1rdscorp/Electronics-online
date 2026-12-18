/* Lesson: Ohm’s law */
(function () {
  'use strict';

  /* The "Ohm’s law triangle" memory aid. */
  function triangleSvg() {
    const t = (x, y, s, c, it, sz) => '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + (sz || 30) + '"' + (it ? ' font-style="italic"' : '') + ' font-weight="700" fill="' + c + '" font-family="system-ui,sans-serif">' + s + '</text>';
    const small = (x, y, s) => '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="13" fill="var(--c-muted)" font-family="system-ui,sans-serif">' + s + '</text>';
    return '<svg viewBox="0 0 520 190" width="100%" style="max-width:560px" role="img" aria-label="Ohm’s law triangle with V on top and I and R at the bottom">' +
      '<path d="M120 14 L222 176 L18 176 Z" fill="none" stroke="var(--c-accent)" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<line x1="62" y1="110" x2="178" y2="110" stroke="var(--c-accent)" stroke-width="2"/>' +
      '<line x1="120" y1="110" x2="120" y2="176" stroke="var(--c-accent)" stroke-width="2"/>' +
      t(120, 92, 'V', 'var(--c-analog)', true) + t(86, 156, 'I', 'var(--c-ink)', true) + t(154, 156, 'R', 'var(--c-ink)', true) +
      small(355, 40, 'Cover the quantity you want:') +
      t(300, 86, 'I = V / R', 'var(--c-ink)', false, 18) + small(300, 104, 'cover I: V over R') +
      t(420, 86, 'R = V / I', 'var(--c-ink)', false, 18) + small(420, 104, 'cover R: V over I') +
      t(360, 148, 'V = I × R', 'var(--c-ink)', false, 18) + small(360, 166, 'cover V: I beside R') +
      '</svg>';
  }

  EL.lesson({
    id: 'ohms-law',
    subcategory: 'basics',
    title: 'Ohm’s law',
    summary: 'The rule that ties voltage, current and resistance together — and the straight-line graph that proves it.',
    level: 'beginner',
    minutes: 30,
    sims: ['ohms-law-wheel'],
    objectives: [
      'State Ohm’s law and use it in all three forms: $I = V/R$, $V = I \\cdot R$, $R = V/I$',
      'Calculate with practical units (V, mA, kΩ) without converting to base units',
      'Read a V–I graph and relate its slope to resistance',
      'Predict what happens to current and voltages when a circuit develops an open or a short',
    ],
    references: [
      { book: 'grob', where: 'Chapter 3, Ohm’s Law (3–1 to 3–6 and 3–12 open-circuit and short-circuit troubles)' },
      { book: 'floyd', where: 'Chapter 3, Ohm’s Law, Energy, and Power (3–1 Ohm’s law, 3–2 application of Ohm’s law, 3–8 troubleshooting)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.12 Ohm’s Law and Resistors, 2.16 Open and Short Circuits)' },
    ],
    tags: ['Ohm’s law', 'V-I graph', 'linear', 'open circuit', 'short circuit'],
    blocks: [
      {
        type: 'text',
        md:
          'You now know the three main characters: **voltage** pushes, **resistance** opposes, and **current** is the result. ' +
          'Ohm’s law says exactly how they are related — and it is so simple that you will use it in your head for the rest of your electronics life.\n\n' +
          'Think of it intuitively first:\n\n' +
          '* **Double the push, double the flow.** With the same resistor, twice the voltage drives twice the current.\n' +
          '* **Double the opposition, half the flow.** With the same voltage, twice the resistance lets only half the current through.',
      },
      {
        type: 'formula',
        tex: 'I = \\frac{V}{R}',
        caption: 'Ohm’s law: the current through a resistance equals the voltage across it divided by the resistance.',
        where: [
          ['I', 'current through the resistance, in amperes (A)'],
          ['V', 'voltage across the resistance, in volts (V)'],
          ['R', 'resistance, in ohms (Ω)'],
        ],
      },
      {
        type: 'text',
        md:
          'The same relationship can be turned around to find whichever quantity is unknown:\n\n' +
          '* $V = I \\times R$ — the voltage across a resistor carrying a known current (often called the **voltage drop** across it).\n' +
          '* $R = V / I$ — the resistance that lets a given voltage drive a given current.',
      },
      { type: 'figure', svg: triangleSvg(), caption: 'A memory aid: cover the quantity you want; the other two show how to combine them.' },
      {
        type: 'sim',
        id: 'ohm-explorer',
        title: 'Explore: the V–I graph',
        caption: 'Drag the dot to change the voltage, or drag anywhere else to tilt the line (change R). Switch on **Compare a second resistor** to see how a bigger resistance gives a flatter line.',
      },
      {
        type: 'text',
        md:
          '## The V–I graph\n\n' +
          'Plot current against voltage for a resistor and you get a **straight line through the origin**: zero volts, zero current; double the voltage, double the current. ' +
          'A component that behaves like this is called **linear** or **ohmic**.\n\n' +
          'The steepness of the line tells you the resistance. The slope is "how much more current for each extra volt":',
      },
      {
        type: 'formula',
        tex: '\\text{slope} = \\frac{\\Delta I}{\\Delta V} = \\frac{1}{R} = G',
        caption: 'A steep line means little resistance; a flat line means a lot.',
        where: [
          ['\\Delta I', 'change in current between two points on the line'],
          ['\\Delta V', 'the matching change in voltage'],
          ['G', '[[conductance]], in siemens (S)'],
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Not everything is ohmic',
        md:
          'A lamp filament heats up as the current rises, so its resistance grows and its V–I graph **bends over**. Diodes and transistors are even less linear. ' +
          'Ohm’s law still tells you the resistance *at that moment* ($R = V/I$), but that resistance is not constant. Try the **12 V lamp** load on the DC bench below to see it.',
      },
      {
        type: 'text',
        md:
          '## Practical units\n\n' +
          'Circuits are full of kilohms and milliamperes. Instead of converting everything to amperes and ohms, use pairs of units that cancel:',
      },
      {
        type: 'table',
        head: ['If you know…', '…and…', 'Ohm’s law gives', 'Example'],
        rows: [
          ['V in volts', 'R in kΩ', 'I in **mA**', '12 V / 4 kΩ = 3 mA'],
          ['I in mA', 'R in kΩ', 'V in **volts**', '1.5 mA × 2.2 kΩ = 3.3 V'],
          ['V in volts', 'I in mA', 'R in **kΩ**', '9 V / 3 mA = 3 kΩ'],
          ['V in volts', 'R in MΩ', 'I in **µA**', '10 V / 1 MΩ = 10 µA'],
          ['I in µA', 'R in kΩ', 'V in **mV**', '50 µA × 2 kΩ = 100 mV'],
        ],
      },
      {
        type: 'example',
        title: 'A battery and one resistor',
        problem: 'A 9 V battery is connected across a 1.8 kΩ resistor. (a) What current flows? (b) Which resistance would reduce the current to 2 mA? (c) With that new resistor, what current flows if the battery sags to 7.5 V?',
        steps: [
          '(a) $I = V / R$ = 9 V / 1.8 kΩ = **5 mA** (volts over kilohms gives milliamperes).',
          '(b) $R = V / I$ = 9 V / 2 mA = **4.5 kΩ**.',
          '(c) $I = V / R$ = 7.5 V / 4.5 kΩ ≈ **1.67 mA** — the current falls in proportion to the voltage.',
        ],
        answer: '5 mA; 4.5 kΩ; about 1.67 mA.',
      },
      {
        type: 'keys',
        calc: '7.5/4.5e3',
        unit: 'A',
        title: 'On the calculator: part (c), 7.5 V ÷ 4.5 kΩ',
        caption: 'Key the kilohms with the power-of-ten key and the answer comes out in amperes: 1.667 × 10⁻³ A, which is 1.667 mA.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Three slips that catch beginners',
        md:
          '* **The wrong voltage.** The $V$ in Ohm’s law is the voltage *across that one resistor*. In the one-resistor circuits of this lesson that is the whole supply voltage; once a circuit has more parts, it usually is not.\n' +
          '* **Mixed units.** 9 V ÷ 1.8 kΩ is 5 mA, not 5 A. Either put everything in volts, amperes and ohms, or use one of the pairs in the table above. Never half and half.\n' +
          '* **Dividing the wrong way around.** 1800 ÷ 9 = 200, and a small battery does not push 200 A through a resistor. If an answer looks absurd, check which number went on top: more resistance must always mean *less* current.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A current of 3 mA flows through a 4.7 kΩ resistor. What is the voltage across it?',
          answer: 14.1,
          unit: 'V',
          calc: '3e-3*4.7e3',
          explain: '$V = I \\cdot R$ = 3 mA × 4.7 kΩ = **14.1 V** (mA × kΩ gives volts).',
        },
      },
      {
        type: 'sim',
        id: 'dc-bench',
        params: { V: 5, R: 1000, rating: 0.5 },
        title: 'On the bench: measure it',
        caption: 'A real-looking bench: power supply, resistor, an ammeter in series and a voltmeter across the resistor. Turn the supply knob (or use the slider) and check that the ammeter always reads V ÷ R. Then choose another resistor with **Load** and check again, or fit the **12 V lamp** to meet a part whose resistance does not stay fixed.',
      },
      {
        type: 'text',
        md:
          '## Open and short circuits\n\n' +
          'Most faults in a simple circuit are one of two kinds, and Ohm’s law predicts exactly what you will measure:',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Open circuit: R → ∞',
            md:
              'A break in the path — a burned-out resistor, a cracked track, a loose wire. ' +
              '**Current is zero** everywhere in the loop ($I = V/\\infty = 0$). With no current, no voltage is lost across the good parts, so the **full supply voltage appears across the break**. ' +
              'Nothing gets hot; the circuit simply stops working.',
          },
          {
            title: 'Short circuit: R → 0',
            md:
              'A path of almost zero resistance bypasses the load — a solder bridge, touching wires. ' +
              'Ohm’s law gives a **very large current** ($I = V/R$ with tiny R), limited only by the wiring and the source. The voltage across the short is close to zero. ' +
              'Wires overheat and batteries can be damaged; fuses and current limits exist for this reason.',
          },
        ],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Try the faults',
        md: 'Scroll back to the V–I explorer and use its **Fault** buttons. *Open* flattens the line to zero current at every voltage; *Short* sends it shooting off the top of the graph.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In a circuit with a 12 V supply and a single resistor, the ammeter reads 0 mA and a voltmeter across the resistor reads 12 V. What is wrong?',
          choices: ['The resistor is shorted', 'The resistor is open', 'The supply is dead', 'Nothing — this is normal'],
          answer: 1,
          explain: 'Zero current with the full supply voltage across the resistor means the path is broken inside the resistor: it has gone **open**. A dead supply would show 0 V; a short would show a large current and about 0 V.',
        },
      },
      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'ohms-law', height: 400 }, title: 'Ohm’s law on the workbench',
        caption: 'Select the battery or the resistor and type a new value: the ammeter follows $I = V / R$. Try 9 V across 470 Ω and predict the reading first.' },
      {
        type: 'keypoints',
        items: [
          'Ohm’s law: $I = V/R$, so also $V = I \\cdot R$ and $R = V/I$.',
          'More voltage → proportionally more current; more resistance → proportionally less.',
          'For a resistor the V–I graph is a straight line through the origin with slope $1/R$: steeper means smaller R.',
          'Unit pairs save work: V ÷ kΩ = mA, mA × kΩ = V, V ÷ mA = kΩ.',
          'Lamps and semiconductors are not ohmic — their resistance changes with current.',
          'Open circuit: no current, full source voltage across the break. Short circuit: very large current, almost no voltage across the short.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'The voltage across a resistor is doubled. What happens to the current through it?',
        choices: ['It doubles', 'It halves', 'It stays the same', 'It becomes four times larger'],
        answer: 0,
        explain: 'With R fixed, $I = V/R$ is proportional to V: double the voltage, double the current.',
      },
      {
        type: 'numeric',
        q: 'What current flows when 24 V is applied across 8 kΩ?',
        answer: 0.003,
        unit: 'A',
        calc: '24/8e3',
        explain: '$I = V/R$ = 24 V / 8 kΩ = **3 mA**.',
      },
      {
        type: 'numeric',
        q: 'A resistor drops 6.6 V while carrying 2 mA. What is its resistance?',
        answer: 3300,
        unit: 'Ω',
        calc: '6.6/2e-3',
        explain: '$R = V/I$ = 6.6 V / 2 mA = **3.3 kΩ**.',
      },
      {
        type: 'tf',
        q: 'On a graph of current (vertical) against voltage (horizontal), a 100 Ω resistor gives a steeper line than a 1 kΩ resistor.',
        answer: true,
        explain: 'The slope is $1/R$. 1/100 Ω is ten times larger than 1/1 kΩ, so the 100 Ω line is ten times steeper.',
      },
      {
        type: 'mcq',
        q: 'Two points on a resistor’s V–I line are (2 V, 4 mA) and (6 V, 12 mA). What is the resistance?',
        choices: ['500 Ω', '2 kΩ', '8 kΩ', '0.5 Ω'],
        answer: 0,
        calc: '(6-2)/(12e-3-4e-3)',
        explain: 'Slope = ΔI/ΔV = 8 mA / 4 V = 2 mA/V, so R = ΔV/ΔI = 4 V / 8 mA = **500 Ω**. Any single point gives the same: 2 V / 4 mA = 500 Ω.',
      },
      {
        type: 'match',
        q: 'Match each calculation with the unit of its result.',
        pairs: [['volts ÷ kilohms', 'milliamperes'], ['milliamperes × kilohms', 'volts'], ['volts ÷ milliamperes', 'kilohms'], ['volts ÷ megohms', 'microamperes']],
        explain: 'The prefixes cancel: 1/k = m, m × k = 1, 1/m = k, 1/M = µ.',
      },
      {
        type: 'multi',
        q: 'A load resistor develops a **short circuit**. Which of these will you observe? (choose all that apply)',
        choices: ['The current rises sharply', 'The voltage across the shorted part falls to almost zero', 'The current drops to zero', 'Wires or the source may overheat, or a fuse may blow'],
        answer: [0, 1, 3],
        explain: 'A short means R ≈ 0, so I = V/R becomes very large, the voltage across the short is close to zero, and the excess current heats wiring — which is what fuses protect against. Zero current is the sign of an open, not a short.',
      },
      {
        type: 'order',
        q: 'A 9 V battery is connected across each of these resistors in turn. Order them from the **largest** current to the **smallest**.',
        items: ['100 Ω', '470 Ω', '2.2 kΩ', '10 kΩ', '1 MΩ'],
        explain: 'With the same voltage, current is inversely proportional to resistance: 90 mA, 19 mA, 4.1 mA, 0.9 mA, 9 µA.',
      },
      { type: 'gen', exercise: 'ohms-law-current' },
      { type: 'gen', exercise: 'ohms-law-voltage' },
    ],
  });
})();
