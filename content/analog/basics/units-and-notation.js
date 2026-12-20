/* Lesson: Units, prefixes and engineering notation */
EL.lesson({
  id: 'units-and-notation',
  subcategory: 'basics',
  title: 'Units, prefixes and engineering notation',
  summary: 'The units of electricity, powers of ten, and the metric prefixes that turn 0.0047 A into 4.7 mA.',
  level: 'beginner',
  minutes: 25,
  objectives: [
    'Name the unit and symbol of the main electrical quantities',
    'Write any number in scientific notation and in engineering notation',
    'Use the metric prefixes from pico to tera and convert between them',
    'Multiply and divide quantities with prefixes without a calculator slip',
  ],
  references: [
    { book: 'grob', where: 'Introduction to Powers of 10 (I–1 to I–5: scientific and engineering notation, metric prefixes, converting between prefixes, arithmetic with powers of 10)' },
    { book: 'floyd', where: 'Chapter 1, Quantities and Units (1–1 to 1–4)' },
    { book: 'scherz', where: 'Appendix C, Useful Facts and Formulas (C.2 Powers of 10 Unit Prefixes)' },
  ],
  tags: ['units', 'SI', 'prefixes', 'scientific notation', 'engineering notation'],
  blocks: [
    {
      type: 'text',
      md:
        'Electronics deals with numbers that are wildly different in size. A space heater draws about **12 amperes**; the input of a measuring instrument may draw a few **billionths** of an ampere. ' +
        'A radio receiver works at **a hundred million** cycles per second, while a resistor in the same radio might be **a hundred thousand** ohms.\n\n' +
        'Writing all those zeros is slow and error-prone. Engineers solve it with two tools you will use in every lesson that follows: **powers of ten** and **[[metric prefix|metric prefixes]]**. ' +
        'Before that, we need the units themselves.',
    },
    {
      type: 'table',
      head: ['Quantity', 'Symbol', 'Unit', 'Unit symbol'],
      rows: [
        ['[[Charge]]', '*Q*', '[[coulomb]]', 'C'],
        ['[[Voltage]] (potential difference)', '*V*', '[[volt]]', 'V'],
        ['[[Current]]', '*I*', '[[ampere]]', 'A'],
        ['[[Resistance]]', '*R*', '[[ohm]]', 'Ω'],
        ['[[Conductance]]', '*G*', 'siemens', 'S'],
        ['[[Power]]', '*P*', '[[watt]]', 'W'],
        ['[[Energy]] (work)', '*W*', '[[joule]]', 'J'],
        ['Time', '*t*', 'second', 's'],
        ['Frequency', '*f*', 'hertz', 'Hz'],
        ['Capacitance', '*C*', 'farad', 'F'],
        ['Inductance', '*L*', 'henry', 'H'],
      ],
      caption: 'The units of electricity are part of the SI (International System of Units).',
    },
    {
      type: 'callout',
      kind: 'note',
      title: 'Quantity symbol or unit symbol?',
      md:
        'The letter for a *quantity* is written in italics (*V*, *I*, *R*); the letter for a *unit* is upright (V, A, Ω). So "$V = 9\\text{ V}$" reads "the voltage is nine volts". ' +
        'Watch out for the double meanings: *W* is energy but W is the watt; *C* is capacitance but C is the coulomb. Context — and the italics — tell you which is meant.',
    },
    {
      type: 'text',
      md:
        '## Scientific notation\n\n' +
        'Any number can be written as a value between 1 and 10 multiplied by a power of ten. The power counts how many places the decimal point was moved: ' +
        'to the **left** gives a positive power, to the **right** gives a negative one.\n\n' +
        '* 52,000 = $5.2 \\times 10^{4}$ (point moved 4 places left)\n' +
        '* 0.000 39 = $3.9 \\times 10^{-4}$ (point moved 4 places right)\n' +
        '* 7 = $7 \\times 10^{0}$ (point not moved; $10^{0} = 1$)',
    },
    {
      type: 'formula',
      tex: 'x = M \\times 10^{n} \\quad\\quad 1 \\le |M| < 10',
      caption: 'Scientific notation',
      where: [
        ['M', 'the mantissa: one non-zero digit before the decimal point'],
        ['n', 'a whole number: the power of ten (how many places the point moved)'],
      ],
    },
    {
      type: 'text',
      md:
        '## Engineering notation\n\n' +
        '[[Engineering notation]] is a small change with a big payoff: the power of ten must be a **multiple of 3** (…, −6, −3, 0, 3, 6, …), and the number in front is allowed to be anything from **1 to 999**. ' +
        'So 52,000 becomes $52 \\times 10^{3}$ rather than $5.2 \\times 10^{4}$, and 0.000 39 becomes $390 \\times 10^{-6}$.\n\n' +
        'Why multiples of 3? Because each of them has a **name** — a metric prefix — so $52 \\times 10^{3}\\ \\Omega$ can simply be written **52 kΩ**.',
    },
    {
      type: 'table',
      head: ['Prefix', 'Symbol', 'Power of ten', 'Meaning', 'Typical use'],
      rows: [
        ['tera', 'T', '$10^{12}$', 'million million', 'insulation resistance (TΩ)'],
        ['giga', 'G', '$10^{9}$', 'thousand million', 'Wi-Fi and processor clocks (GHz)'],
        ['mega', 'M', '$10^{6}$', 'million', 'large resistors (MΩ), FM radio (MHz)'],
        ['kilo', 'k', '$10^{3}$', 'thousand', 'resistors (kΩ), power (kW)'],
        ['—', '—', '$10^{0}$', 'one', 'the plain unit'],
        ['milli', 'm', '$10^{-3}$', 'thousandth', 'LED currents (mA), small voltages (mV)'],
        ['micro', 'µ', '$10^{-6}$', 'millionth', 'capacitors (µF), sensor currents (µA)'],
        ['nano', 'n', '$10^{-9}$', 'thousand-millionth', 'capacitors (nF), gate delays (ns)'],
        ['pico', 'p', '$10^{-12}$', 'million-millionth', 'tiny capacitors (pF)'],
      ],
      caption: 'Metric prefixes used in electronics. Capital M is mega, small m is milli — a factor of a thousand million apart!',
    },
    {
      type: 'sim',
      id: 'prefix-ladder',
      title: 'Try it: one quantity, every prefix',
      caption: 'Every rung shows the same current. Click rungs (or use the buttons) and watch the digits stay where they are while the decimal point slides three places per step. Type your own values — `33k`, `0.00056`, `2.2e-9` — and change the unit.',
    },
    {
      type: 'text',
      md:
        '## Converting between prefixes\n\n' +
        'The quantity never changes — only the way it is written. That gives one rule that never fails:\n\n' +
        '* Move to a **bigger** prefix (m → none → k → M) and the **number gets smaller**: divide by 1000 per step, point moves 3 places **left**.\n' +
        '* Move to a **smaller** prefix (k → none → m → µ) and the **number gets bigger**: multiply by 1000 per step, point moves 3 places **right**.\n\n' +
        'A quick sanity check: kilohms are big "pieces", so you need *fewer* of them; microamperes are tiny pieces, so you need *more* of them.',
    },
    {
      type: 'steps',
      title: 'Converting 0.068 MΩ to kΩ',
      items: [
        { title: 'Compare the prefixes', md: 'M is $10^{6}$, k is $10^{3}$. Going from M to k is one step **down** the ladder (a smaller prefix).' },
        { title: 'Decide the direction', md: 'Smaller prefix → bigger number → multiply by 1000 (point 3 places right).' },
        { title: 'Move the point', md: '0.068 → 068. → **68 kΩ**. Check: 68 kΩ = 68,000 Ω = 0.068 MΩ ✓' },
      ],
    },
    {
      type: 'example',
      title: 'A capacitor in three notations',
      problem: 'A datasheet lists a capacitor as 0.000022 F. Write it in scientific notation, in engineering notation, with a prefix, and finally in nanofarads.',
      steps: [
        'Scientific: move the point 5 places right to get a number between 1 and 10: $2.2 \\times 10^{-5}$ F.',
        'Engineering: the exponent must be a multiple of 3. Lower −5 to −6 by moving the point one more place right: $22 \\times 10^{-6}$ F.',
        'With a prefix: $10^{-6}$ is micro, so this is **22 µF**.',
        'In nanofarads: n is one step smaller than µ, so the number gets 1000 times bigger: 22 µF = **22,000 nF**.',
      ],
      answer: '$2.2 \\times 10^{-5}$ F = $22 \\times 10^{-6}$ F = 22 µF = 22,000 nF',
    },
    {
      type: 'check',
      question: {
        type: 'mcq',
        q: 'Which of these is **not** in engineering notation?',
        choices: ['$470 \\times 10^{3}$', '$4.7 \\times 10^{-6}$', '$47 \\times 10^{4}$', '$1 \\times 10^{0}$'],
        answer: 2,
        explain: 'In engineering notation the exponent must be a multiple of 3. $47 \\times 10^{4}$ has exponent 4; written properly it is $470 \\times 10^{3}$ (470 k).',
      },
    },
    {
      type: 'text',
      md:
        '## Calculating with powers of ten\n\n' +
        'When you **multiply**, multiply the numbers and **add** the exponents. When you **divide**, divide the numbers and **subtract** the exponents.\n\n' +
        '* $(3 \\times 10^{-3}) \\times (2 \\times 10^{3}) = 6 \\times 10^{0} = 6$\n' +
        '* $\\frac{12}{4 \\times 10^{3}} = 3 \\times 10^{-3}$\n\n' +
        'Because the prefixes cancel so neatly, a few combinations come up again and again in circuit work. Learn them and you can do most beginner calculations in your head:',
    },
    {
      type: 'table',
      head: ['Calculation', 'Units', 'Result unit', 'Example'],
      rows: [
        ['voltage ÷ resistance', 'V ÷ kΩ', 'mA', '9 V ÷ 3 kΩ = 3 mA'],
        ['current × resistance', 'mA × kΩ', 'V', '2 mA × 4.7 kΩ = 9.4 V'],
        ['voltage ÷ current', 'V ÷ mA', 'kΩ', '5 V ÷ 2 mA = 2.5 kΩ'],
        ['voltage × current', 'V × mA', 'mW', '12 V × 20 mA = 240 mW'],
        ['voltage ÷ resistance', 'V ÷ MΩ', 'µA', '10 V ÷ 2 MΩ = 5 µA'],
      ],
      caption: 'Prefix pairs that cancel: the "k" below the line becomes an "m" above it.',
    },
    {
      type: 'callout',
      kind: 'tip',
      title: 'Use the calculator’s prefix keys',
      md: 'The site’s [engineering calculator](#sim-eng-calculator) takes a prefix as it is written. To enter 4.7 µ type `4.7`, press **SHIFT**, then the key with µ printed above it (the 6 key). On a keyboard, type `4.7u`. ' +
        'For a power of ten that is not a prefix, use the **EXP** key, which means “times ten to the power of”: $6.02 \\times 10^{23}$ is `6.02` **EXP** `23`. Do **not** type `× 10` in front of it as well: that multiplies by ten once too often and gives an answer ten times too big. On other calculators this key is marked EXP, EE or ×10ˣ. ' +
        'Results come back with a prefix too, so 0.0000047 reads 4.7 µ. The calculator lesson [Scientific and engineering notation](#lesson-calc-notation) goes through these keys one at a time.',
    },
    {
      type: 'keys',
      calc: '10/2e6',
      unit: 'A',
      title: 'On the calculator: 10 V ÷ 2 MΩ',
      caption: 'One press of the power-of-ten key enters “× 10⁶”. The exponent of the answer, −6, is a multiple of 3, so 5 × 10⁻⁶ A reads straight off as 5 µA.',
    },
    {
      type: 'check',
      question: {
        type: 'numeric',
        q: 'An LED current of 0.0185 A is easier to read in milliamperes. How many milliamperes is it? (type the number only)',
        answer: 18.5,
        unit: 'mA',
        tolerance: 0.001,
        placeholder: 'number of mA',
        calc: '0.0185*1000',
        explain: 'milli is one step smaller than the plain unit, so multiply by 1000 (point 3 places right): 0.0185 A = **18.5 mA**.',
      },
    },
    {
      type: 'reveal',
      title: 'Dig deeper: how many digits should I keep?',
      md:
        'A measured value can only be as precise as the instrument. A meter that shows **4.73 V** has three **significant figures**; writing the answer of a calculation as 4.729836 V pretends to a precision you do not have. ' +
        'A sensible habit for circuit work is to keep **three significant figures** in final answers (4.73 V, 2.13 mA, 18.0 kΩ) and to round only at the end of a calculation.\n\n' +
        'Leading zeros are never significant (0.004 7 has two significant figures, 4 and 7); trailing zeros after a decimal point are (2.50 V says "to the nearest hundredth").',
    },
    {
      type: 'keypoints',
      items: [
        'Each electrical quantity has a unit: charge in coulombs (C), voltage in volts (V), current in amperes (A), resistance in ohms (Ω), power in watts (W), energy in joules (J).',
        'Scientific notation: one digit before the point, times a power of ten.',
        'Engineering notation: a number from 1 to 999 times a power of ten that is a multiple of 3 — which maps straight onto a prefix.',
        'T G M k — m µ n p: each step is a factor of 1000.',
        'Bigger prefix → smaller number; smaller prefix → bigger number. The digits never change, only the decimal point moves.',
        'Handy pairs: V ÷ kΩ = mA, mA × kΩ = V, V × mA = mW.',
      ],
    },
  ],
  quiz: [
    {
      type: 'mcq',
      q: 'Which prefix means $10^{-6}$?',
      choices: ['milli (m)', 'micro (µ)', 'nano (n)', 'mega (M)'],
      answer: 1,
      explain: 'micro (µ) is one millionth, $10^{-6}$. milli is $10^{-3}$, nano is $10^{-9}$ and mega is $10^{6}$.',
    },
    {
      type: 'tf',
      q: 'In engineering notation the power of ten is always a multiple of 3.',
      answer: true,
      explain: 'That is the defining rule — it is what lets every engineering-notation value be written with a metric prefix.',
    },
    {
      type: 'numeric',
      q: 'A resistor is marked 470,000 Ω. How many **kilohms** is that? (type the number only)',
      answer: 470,
      unit: 'kΩ',
      tolerance: 0.001,
      placeholder: 'number of kΩ',
      calc: '470000/1000',
      explain: 'kilo is a bigger "piece" than the plain ohm, so the number gets smaller: divide by 1000. 470,000 Ω = **470 kΩ**.',
    },
    {
      type: 'match',
      q: 'Match each prefix symbol with its power of ten.',
      pairs: [['k', '10³'], ['M', '10⁶'], ['m', '10⁻³'], ['n', '10⁻⁹'], ['p', '10⁻¹²']],
      explain: 'k = kilo ($10^{3}$), M = mega ($10^{6}$), m = milli ($10^{-3}$), n = nano ($10^{-9}$), p = pico ($10^{-12}$). Capital M and small m are a factor of $10^{9}$ apart.',
    },
    {
      type: 'order',
      q: 'Put these quantities in order from **smallest** to **largest**.',
      items: ['950 nA', '0.0012 mA', '2000 µA', '0.04 A', '1.2 A'],
      explain: 'Put them all in the same unit: 950 nA = 0.95 µA; 0.0012 mA = 1.2 µA; 2000 µA = 2 mA; 0.04 A = 40 mA; 1.2 A = 1200 mA.',
    },
    {
      type: 'multi',
      q: 'Which of these are equal to **2.2 kΩ**? (choose all that apply)',
      choices: ['2200 Ω', '$2.2 \\times 10^{3}$ Ω', '0.0022 MΩ', '22,000 Ω', '$220 \\times 10^{3}$ Ω'],
      answer: [0, 1, 2],
      explain: '2.2 kΩ = 2200 Ω = $2.2 \\times 10^{3}$ Ω = 0.0022 MΩ. 22,000 Ω is 22 kΩ and $220 \\times 10^{3}$ Ω is 220 kΩ.',
    },
    {
      type: 'numeric',
      q: 'Using powers of ten: what current flows when 6 V is applied across 1.5 kΩ? ($I = V/R$)',
      answer: 0.004,
      unit: 'A',
      tolerance: 0.01,
      calc: '6/1.5e3',
      explain: '$6 / (1.5 \\times 10^{3}) = 4 \\times 10^{-3}$ A = **4 mA**. The shortcut "V ÷ kΩ = mA" gives the same answer directly.',
    },
    {
      type: 'mcq',
      q: 'A student types `5.6 × 10 EE 3` into a calculator to enter 5.6 kΩ. What value has she actually entered?',
      choices: ['5.6 kΩ', '56 kΩ', '560 Ω', '5.6 MΩ'],
      answer: 1,
      explain: 'The EE key already means "× 10 to the power". Typing an extra × 10 makes it $5.6 \\times 10 \\times 10^{3} = 56 \\times 10^{3}$ — ten times too big.',
    },
    { type: 'gen', exercise: 'prefix-conversion' },
    { type: 'gen', exercise: 'sci-to-eng-notation' },
  ],
});
