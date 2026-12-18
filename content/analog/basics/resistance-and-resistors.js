/* Lesson: Resistance and resistors */
(function () {
  'use strict';
  const K = EL.basicsKit;

  /* A length of wire with its length L and cross-section A marked. */
  function wireSvg() {
    return '<svg viewBox="0 0 560 170" width="100%" style="max-width:600px" role="img" aria-label="A cylindrical wire of length L and cross-sectional area A">' +
      '<defs><linearGradient id="bk-cu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3b27a"/><stop offset=".45" stop-color="#c8743b"/><stop offset="1" stop-color="#7d4220"/></linearGradient></defs>' +
      '<rect x="70" y="58" width="330" height="44" fill="url(#bk-cu)"/>' +
      '<ellipse cx="400" cy="80" rx="12" ry="22" fill="#e9a36b" stroke="#7d4220" stroke-width="1.5"/>' +
      '<ellipse cx="70" cy="80" rx="12" ry="22" fill="#c8743b" stroke="#7d4220" stroke-width="1.5"/>' +
      '<line x1="70" y1="128" x2="400" y2="128" stroke="var(--c-ink)" stroke-width="1.4"/>' +
      '<path d="M70 122 L70 134 M400 122 L400 134" stroke="var(--c-ink)" stroke-width="1.4"/>' +
      '<path d="M78 124 L70 128 L78 132 M392 124 L400 128 L392 132" fill="none" stroke="var(--c-ink)" stroke-width="1.4"/>' +
      '<text x="235" y="152" text-anchor="middle" font-size="14" font-style="italic" fill="var(--c-ink)" font-family="system-ui,sans-serif">L  (length)</text>' +
      '<line x1="416" y1="80" x2="452" y2="50" stroke="var(--c-accent)" stroke-width="1.4"/>' +
      '<text x="456" y="46" font-size="14" font-style="italic" fill="var(--c-accent)" font-family="system-ui,sans-serif">A</text>' +
      '<text x="456" y="64" font-size="11" fill="var(--c-muted)" font-family="system-ui,sans-serif">(cross-section)</text>' +
      '<text x="235" y="36" text-anchor="middle" font-size="13" fill="var(--c-muted)" font-family="system-ui,sans-serif">longer → more collisions on the way → more R</text>' +
      '<text x="235" y="18" text-anchor="middle" font-size="13" fill="var(--c-muted)" font-family="system-ui,sans-serif">thicker → more lanes side by side → less R</text>' +
      '</svg>';
  }

  EL.lesson({
    id: 'resistance-and-resistors',
    subcategory: 'basics',
    title: 'Resistance and resistors',
    summary: 'Why materials resist current, what sets the resistance of a wire, and how to read, choose and check real resistors.',
    level: 'beginner',
    minutes: 35,
    sims: ['resistor-colour-chart'],
    objectives: [
      'Explain resistance as collisions between drifting electrons and the atoms of a conductor',
      'Use $R = \\rho L / A$ for the resistance of a wire',
      'Recognize the main types of fixed and variable resistor',
      'Read 4- and 5-band color codes and work out the tolerance range',
      'Tell a potentiometer from a rheostat, and know how resistors usually fail',
    ],
    references: [
      { book: 'grob', where: 'Chapter 2, Resistors (2–1 to 2–6); Chapter 11, Conductors and Insulators (11–8 wire resistance, 11–9 temperature coefficient)' },
      { book: 'floyd', where: 'Chapter 2, Voltage, Current, and Resistance (2–5 Resistance, including the color code and wire resistance)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.5 Resistance, Resistivity, Conductivity); Chapter 3, Basic Electronic Circuit Components (3.5 Resistors, 3.5.3 Reading Resistor Labels to 3.5.7 Potentiometer Characteristics)' },
    ],
    tags: ['resistance', 'resistor', 'color code', 'resistivity', 'tolerance', 'potentiometer', 'rheostat'],
    blocks: [
      {
        type: 'text',
        md:
          'Every material opposes current a little — or a lot. Copper wire barely notices a few amperes; the thin coil in a toaster glows red-hot with the same current. ' +
          'That opposition is **[[resistance]]**, and the parts made to provide a known amount of it are **resistors** — the most common component in electronics.',
      },
      {
        type: 'text',
        md:
          '## Where resistance comes from\n\n' +
          'Inside a metal, the free electrons drift through a regular lattice of atoms that are constantly vibrating. ' +
          'Every so often an electron collides with one and loses the energy it picked up from the field. It then accelerates again, collides again, and so on. ' +
          'Each collision turns some electrical energy into **heat** — the lattice vibrates harder. The more collisions a material causes, the higher its resistance.',
      },
      {
        type: 'sim',
        id: 'electron-drift',
        params: { V: 2, hot: true },
        title: 'A hot wire: more vibration, more collisions',
        caption: 'This copy starts with **Hot wire** switched on: the atoms vibrate harder, electrons collide more often, and the drift — the current — drops for the same voltage. Switch it off to compare.',
      },
      {
        type: 'text',
        md:
          'Resistance is measured in **[[ohm|ohms]]** (Ω). A component has a resistance of 1 Ω if a voltage of 1 V across it drives a current of 1 A through it. ' +
          'Sometimes it is handier to talk about how easily current flows: that is [[conductance]], $G = 1/R$, measured in siemens (S).',
      },
      {
        type: 'text',
        md:
          '## The resistance of a wire\n\n' +
          'For a wire or any uniform bar of material, three things decide the resistance: what it is made of, how **long** it is, and how **thick** it is. ' +
          'Twice the length means twice as many collisions on the way through; twice the cross-section is like opening a second lane alongside the first.',
      },
      { type: 'figure', svg: wireSvg(), caption: 'Resistance grows with length and shrinks with cross-sectional area.' },
      {
        type: 'formula',
        tex: 'R = \\frac{\\rho \\, L}{A}',
        caption: 'Resistance of a uniform conductor.',
        where: [
          ['R', 'resistance, in ohms (Ω)'],
          ['\\rho', 'resistivity of the material, in ohm-meters (Ω·m) — a property of the material alone'],
          ['L', 'length, in meters (m)'],
          ['A', 'cross-sectional area, in square meters (m²); 1 mm² = 10⁻⁶ m²'],
        ],
      },
      {
        type: 'table',
        head: ['Material', 'Resistivity ρ at 20 °C (Ω·m)', 'Typical use'],
        rows: [
          ['Silver', '$1.6 \\times 10^{-8}$', 'contacts, high-end connectors'],
          ['Copper', '$1.72 \\times 10^{-8}$', 'almost all wiring and PCB tracks'],
          ['Aluminum', '$2.8 \\times 10^{-8}$', 'overhead power lines'],
          ['Nichrome', '$1.1 \\times 10^{-6}$', 'heating elements, wire-wound resistors'],
          ['Carbon (graphite)', 'about $3.5 \\times 10^{-5}$', 'carbon resistors, brushes'],
          ['Glass, rubber, PVC', '$10^{10}$ to $10^{15}$ and more', 'insulators'],
        ],
        caption: '[[Resistivity]] spans more than twenty powers of ten — from the best conductors to the best insulators.',
      },
      {
        type: 'example',
        title: 'An extension cord',
        problem: 'A 50 ft (15.24 m) extension cord has two 16 AWG copper conductors; a 16 AWG wire has a cross-section of 1.31 mm². What is the resistance of one conductor, and of the whole loop (out and back)?',
        steps: [
          'The formula needs meters and square meters, whatever units the cord is sold in. The length is 15.24 m; the area is 1.31 mm² = $1.31 \\times 10^{-6}$ m².',
          'One conductor: $R = \\rho L / A = (1.72 \\times 10^{-8} \\times 15.24) / (1.31 \\times 10^{-6})$ = **0.200 Ω**.',
          'Current goes out along one conductor and back along the other, so the loop is 100 ft of copper, twice the resistance: 2 × 0.200 = **0.400 Ω**.',
          'Small — but with 10 A flowing, Ohm’s law (next lesson) shows a loss of 4 V along the cord — a noticeable slice of a 120 V outlet.',
        ],
        answer: 'About 0.20 Ω per conductor, 0.40 Ω for the loop.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Temperature matters',
        md:
          'In metals, resistance **rises** with temperature (the lattice vibrates harder, so collisions are more frequent) — a lamp filament has roughly ten times more resistance when glowing than when cold. ' +
          'Carbon and semiconductors behave the other way: their resistance **falls** as they warm up. Thermistors exploit this to measure temperature.',
      },
      {
        type: 'text',
        md:
          '## Kinds of resistor\n\n' +
          'A resistor is just a controlled piece of resistive material with two leads. How it is made decides its accuracy, noise, size and how much heat it can survive:',
      },
      {
        type: 'table',
        head: ['Type', 'How it is made', 'Where you meet it'],
        rows: [
          ['Carbon composition', 'carbon powder and binder pressed into a rod', 'old equipment; survives short surges'],
          ['Carbon film', 'thin carbon layer on a ceramic rod, spiral-cut to value', 'cheap general-purpose, ±5 %'],
          ['Metal film', 'thin nickel-chromium layer, laser-trimmed', 'precise and low-noise, ±1 % or better'],
          ['Wire-wound', 'resistance wire wound on a ceramic former, often in a cement or metal case', 'high power (several watts and up)'],
          ['Surface-mount chip', 'thick or thin film printed on a tiny ceramic block', 'almost every modern circuit board'],
          ['Thermistor, LDR', 'materials whose resistance changes with temperature or light', 'sensors'],
        ],
      },
      {
        type: 'text',
        md:
          '## The resistor color code\n\n' +
          'Small leaded resistors are too small to print a value on, so the value is painted on as colored bands. Hold the resistor so the bands bunched near one end are on the **left**; the tolerance band, set slightly apart, is on the right.\n\n' +
          '* **4 bands:** digit, digit, multiplier, tolerance.\n' +
          '* **5 bands:** digit, digit, digit, multiplier, tolerance (used for 1 % and better parts).\n\n' +
          'The value is the digits written side by side, multiplied by the multiplier.',
      },
      {
        type: 'table',
        head: ['Color', 'Digit', 'Multiplier', 'Tolerance'],
        rows: [
          ['black', '0', '× 1', '—'],
          ['brown', '1', '× 10', '±1 %'],
          ['red', '2', '× 100', '±2 %'],
          ['orange', '3', '× 1 k', '—'],
          ['yellow', '4', '× 10 k', '—'],
          ['green', '5', '× 100 k', '±0.5 %'],
          ['blue', '6', '× 1 M', '±0.25 %'],
          ['violet', '7', '× 10 M', '±0.1 %'],
          ['gray', '8', '× 100 M', '±0.05 %'],
          ['white', '9', '× 1 G', '—'],
          ['gold', '—', '× 0.1', '±5 %'],
          ['silver', '—', '× 0.01', '±10 %'],
          ['no band', '—', '—', '±20 %'],
        ],
        caption: 'The digits follow the order of the rainbow, with black and brown in front and gray and white at the end. The multiplier is simply "add that many zeros".',
      },
      { type: 'figure', svg: K.resistorSvg(['yellow', 'violet', 'red', 'gold'], { labels: true }), caption: 'Yellow (4), violet (7), red (× 100), gold (±5 %): 47 × 100 = 4700 Ω = 4.7 kΩ ±5 %.' },
      {
        type: 'sim',
        id: 'resistor-color-code',
        title: 'Color-code calculator',
        caption: 'Click a band, then a color chip. Or type a value such as `4k7` and press **Show bands**. Use **Hide value** and **Random** to practice reading codes.',
      },
      {
        type: 'text',
        md:
          '## Tolerance and preferred values\n\n' +
          'No factory makes resistors of exactly 4700 Ω. The **[[tolerance]]** band promises how far the real value may be from the marked one: a 4.7 kΩ ±5 % resistor may be anything from 4465 Ω to 4935 Ω.\n\n' +
          'Because of this spread there is no point making every possible value. Resistors come in **[[preferred values]]** spaced so that the tolerance ranges just about touch: the E12 series (10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82 and their multiples of ten) for ±10 %, E24 for ±5 %, E96 for ±1 %.',
      },
      {
        type: 'example',
        title: 'A precision resistor',
        problem: 'A 5-band resistor reads brown – black – black – red – brown. Find its value and the range it is guaranteed to be within.',
        steps: [
          'Three digit bands: brown 1, black 0, black 0 → **100**.',
          'Multiplier: red → × 100. Value = 100 × 100 = **10,000 Ω = 10 kΩ**.',
          'Tolerance: brown → ±1 % → ±100 Ω.',
          'Range: 10 kΩ − 100 Ω = **9.9 kΩ** up to 10 kΩ + 100 Ω = **10.1 kΩ**.',
        ],
        answer: '10 kΩ ±1 %, i.e. between 9.9 kΩ and 10.1 kΩ.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A resistor is banded orange – orange – brown – gold. What is it?',
          figure: K.resistorSvg(['orange', 'orange', 'brown', 'gold'], { max: 300 }),
          choices: ['33 Ω ±5 %', '330 Ω ±5 %', '3.3 kΩ ±5 %', '331 Ω ±1 %'],
          answer: 1,
          explain: 'Orange 3, orange 3 → 33; brown multiplier × 10 → **330 Ω**; gold → ±5 %.',
        },
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Codes on chip resistors',
        md:
          'Surface-mount resistors use digits instead of colors: the last digit is the number of zeros. `472` = 47 followed by 2 zeros = 4700 Ω; `1003` = 100 kΩ (four-digit code, 1 %). ' +
          'An **R** marks the decimal point: `4R7` = 4.7 Ω. A part marked `0` or `000` is a zero-ohm link — just a jumper.',
      },
      {
        type: 'text',
        md:
          '## Variable resistors\n\n' +
          'A variable resistor has a resistive **track** and a sliding contact, the **wiper**, that can be moved along it. How it is wired decides its job:',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Potentiometer (3 terminals)',
            md:
              'Both ends of the track are connected across a voltage and the output is taken from the wiper. Turning the knob picks off any fraction of the voltage — a volume control, for example. ' +
              'See the [[potentiometer]] glossary entry and the [voltage-divider lesson](#lesson-voltage-dividers).',
          },
          {
            title: 'Rheostat (2 terminals)',
            md:
              'Only one end and the wiper are used, so the part is simply a resistance you can adjust, put in series to **control the current** — for example to dim a lamp or set a motor speed. ' +
              'Rheostats for large currents are often wire-wound.',
          },
        ],
      },
      {
        type: 'text',
        md:
          'Small screwdriver-adjusted versions mounted on a board are called **trimmers** or presets: they are set once during calibration and then left alone.\n\n' +
          '## Power rating and failures\n\n' +
          'A resistor turns electrical energy into heat, and it must be able to get rid of that heat. Its **[[power rating]]** — ⅛ W, ¼ W, ½ W, 1 W and up — depends mainly on its physical size. ' +
          'You will learn to calculate the power in the [power lesson](#lesson-power-and-energy); for now, remember that a bigger body survives more heat.\n\n' +
          'When a resistor is overloaded it gets hot, its value drifts, it may discolor or crack — and it usually ends up **[[open circuit|open]]** (infinite resistance) rather than shorted.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Checking a resistor with an ohmmeter',
        md:
          'Measure resistance only with the circuit **switched off** (and any large capacitors discharged): an ohmmeter uses its own small battery, and outside voltage gives false readings or damages the meter. ' +
          'Lift one end of the resistor out of the circuit if you can — otherwise other parts in parallel with it change the reading. And keep your fingers off both probe tips on high values: your body is a resistor too!',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 2.2 kΩ resistor has a ±10 % tolerance. What is the **highest** resistance it could have and still be within specification?',
          answer: 2420,
          unit: 'Ω',
          tolerance: 0.005,
          calc: [{ expr: '2.2e3*10/100', label: '10 % of 2.2 kΩ', unit: 'Ω' }, { expr: '2.2e3+Ans', label: 'Highest value' }],
          explain: '10 % of 2.2 kΩ is 220 Ω, so the allowed range is 1980 Ω to **2420 Ω** (2.42 kΩ).',
        },
      },
      {
        type: 'keypoints',
        items: [
          'Resistance comes from collisions between drifting electrons and the vibrating atoms of a material; it turns electrical energy into heat.',
          'Unit: the ohm (Ω). Conductance $G = 1/R$ is measured in siemens.',
          'For a wire $R = \\rho L / A$: longer → more resistance, thicker → less, and the material sets ρ.',
          'Metals have more resistance when hot; carbon and semiconductors have less.',
          'Color code: 4-band = 2 digits + multiplier + tolerance; 5-band = 3 digits + multiplier + tolerance. Gold and silver multipliers are × 0.1 and × 0.01.',
          'Tolerance gives the allowed spread; preferred values (E12, E24, E96) are spaced to match it.',
          'Potentiometer: 3 terminals, divides a voltage. Rheostat: 2 terminals, controls a current.',
          'Overloaded resistors usually fail open. Measure resistance only with the power off.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'At the level of atoms, what causes the resistance of a metal?',
        choices: [
          'Free electrons colliding with the vibrating atoms of the lattice',
          'A shortage of free electrons in all metals',
          'Protons flowing against the electrons',
          'Electrons being destroyed as they flow',
        ],
        answer: 0,
        explain: 'Drifting electrons keep colliding with the lattice atoms, handing over energy that becomes heat. Charge is never destroyed, and protons stay in place.',
      },
      {
        type: 'mcq',
        q: 'A copper wire is replaced by one of the same material that is **twice as long** and has **twice the cross-sectional area**. Its resistance is…',
        choices: ['four times as large', 'twice as large', 'the same', 'half as large'],
        answer: 2,
        explain: '$R = \\rho L / A$: doubling L doubles R, doubling A halves it. The two effects cancel, so R is unchanged.',
      },
      {
        type: 'tf',
        q: 'The resistance of a tungsten lamp filament is higher when it is glowing than when it is cold.',
        answer: true,
        explain: 'Metals have a positive temperature coefficient: hotter lattice, more collisions, more resistance. A glowing filament has roughly ten times its cold resistance.',
      },
      {
        type: 'mcq',
        q: 'What is the value of a resistor banded **brown – black – orange – gold**?',
        figure: K.resistorSvg(['brown', 'black', 'orange', 'gold'], { max: 300 }),
        choices: ['10 kΩ ±5 %', '1 kΩ ±5 %', '103 Ω ±5 %', '100 kΩ ±10 %'],
        answer: 0,
        explain: 'Brown 1, black 0 → 10; orange → × 1000; so 10 × 1000 = **10 kΩ**; gold → ±5 %.',
      },
      {
        type: 'match',
        q: 'Match each band color with its meaning **as a multiplier**.',
        pairs: [['black', '× 1'], ['red', '× 100'], ['yellow', '× 10 k'], ['gold', '× 0.1'], ['silver', '× 0.01']],
        explain: 'A multiplier band means "add that many zeros": black 0 zeros, red 2, yellow 4. Gold and silver divide by 10 and by 100, for values under 10 Ω.',
      },
      {
        type: 'numeric',
        q: 'A 470 Ω ±5 % resistor is measured. What is the **lowest** reading that is still within tolerance?',
        answer: 446.5,
        unit: 'Ω',
        tolerance: 0.002,
        calc: [{ expr: '470*5/100', label: '5 % of 470 Ω', unit: 'Ω' }, { expr: '470-Ans', label: 'Lowest value' }],
        explain: '5 % of 470 Ω = 23.5 Ω, so the range is **446.5 Ω** to 493.5 Ω.',
      },
      {
        type: 'multi',
        q: 'Which statements about variable resistors are correct? (choose all that apply)',
        choices: [
          'A potentiometer uses all three terminals to give an adjustable fraction of a voltage',
          'A rheostat uses two terminals and is placed in series to control current',
          'A trimmer is adjusted once to calibrate a circuit',
          'A rheostat must always be wire-wound',
        ],
        answer: [0, 1, 2],
        explain: 'Potentiometers divide a voltage; rheostats (two terminals) set a current; trimmers are set-and-forget. Rheostats for high current are often wire-wound, but they do not have to be.',
      },
      {
        type: 'mcq',
        q: 'A ¼ W resistor in an old amplifier is brown and cracked. What is the most likely reading on an ohmmeter (power off, one end lifted)?',
        choices: ['0 Ω (shorted)', 'Infinite resistance (open)', 'Exactly the marked value', 'A negative value'],
        answer: 1,
        explain: 'Overheated resistors almost always fail open. A discolored part should be replaced — and the reason it overheated should be found.',
      },
      {
        type: 'order',
        q: 'Put these materials in order of resistivity, from **lowest** (best conductor) to **highest**.',
        items: ['Silver', 'Copper', 'Aluminum', 'Nichrome', 'Glass'],
        explain: 'Silver ($1.6 \\times 10^{-8}$) < copper ($1.72 \\times 10^{-8}$) < aluminum ($2.8 \\times 10^{-8}$) < nichrome ($1.1 \\times 10^{-6}$) ≪ glass (above $10^{10}$ Ω·m).',
      },
      { type: 'gen', exercise: 'color-code-decode' },
    ],
  });
})();
