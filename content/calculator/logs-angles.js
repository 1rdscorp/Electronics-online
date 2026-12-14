/* Calculator Skills — Logs, exponentials and angles: decibels, RC charging, Deg/Rad, phase angles, Pol( and Rec(. */
(function () {
  'use strict';
  const SUB = 'calc-circuits';
  const LESSON = 'calc-logs-angles';
  const U = EL.util;
  const C = EL.calc;
  const K = C.expr;
  const ohm = (r) => U.fmt(r, 'Ω', { notation: 'engineering', digits: 3 });
  const far = (c) => U.fmt(c, 'F', { notation: 'engineering', digits: 3 });
  const volt = (v) => U.fmt(v, 'V', { notation: 'engineering', digits: 3 });
  const watt = (p) => U.fmt(p, 'W', { notation: 'engineering', digits: 3 });
  const hz = (f) => U.fmt(f, 'Hz', { notation: 'engineering', digits: 3 });
  const secs = (t) => U.fmt(t, 's', { notation: 'engineering', digits: 3 });
  /** Inline fx-115MS keys for a number in calc text: '4.7e3' -> '4.7 EXP 3', '22e-9' -> '22 EXP (−) 9'. */
  const msNum = (s) => String(s).replace(/^(\d*\.?\d*)e(-?)(\d+)$/, (m, a, neg, e) => a + ' EXP ' + (neg ? '(−) ' : '') + e);

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Logs, exponentials and angles',
    summary: 'Decibels with log and 10ˣ, RC charging and discharging with eˣ and ln, and angles: when to be in degrees or radians, phase angles with tan⁻¹, and magnitude and angle together with Pol( and Rec( — keyed on the fx-115MS and the fx-991EX.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Find the log, ln, 10ˣ and eˣ keys on both calculators and key their arguments with the right brackets',
      'Convert voltage and power ratios to decibels and back again',
      'Work out RC charging and discharging voltages with eˣ, and the time to reach a voltage with ln',
      'Choose degrees or radians for a calculation, set the angle unit and read the D/R indicator',
      'Find a phase angle with tan⁻¹ and a magnitude and angle together with Pol(, and go back with Rec(',
      'Recognise the answers that a wrong angle unit produces',
    ],
    references: [
      { book: 'casio-ms', where: 'Scientific Function Calculations (Trigonometric functions; Common and Natural Logarithms/Antilogarithms; Angle Unit Conversion; Coordinate Conversion (Pol, Rec)); Order of Operations' },
      { book: 'casio-ex', where: 'Logarithms and exponentials; SETUP (Angle Unit); Coordinate conversion (Pol, Rec)' },
    ],
    tags: ['log', 'ln', 'decibels', 'eˣ', 'RC charging', 'time constant', 'degrees', 'radians', 'phase angle', 'Pol', 'Rec', 'fx-115MS', 'fx-991EX'],
    blocks: [
      {
        type: 'text',
        md:
          'Three families of keys do most of the work in AC and timing calculations: the **logarithms** (log and ln) with their opposites (10ˣ and eˣ), and the **angle** functions. ' +
          'None of them is hard to press. What goes wrong is the small print: which key is the SHIFT of which, how much of the expression a function takes, and — the classic — leaving the calculator in the wrong angle unit.',
      },
      {
        type: 'table',
        head: ['Function', 'Electronics use', 'fx-115MS', 'fx-991EX'],
        rows: [
          ['log (base 10)', 'decibels', '[[key:log]]', '[[key:log]] (opens a bracket)'],
          ['10ˣ', 'decibels back to a ratio', '[[keys:SHIFT 10ˣ]] (above log)', '[[keys:SHIFT 10■]] (template)'],
          ['ln (base e)', 'time to reach a voltage', '[[key:ln]]', '[[key:ln]] (opens a bracket)'],
          ['eˣ', 'RC and RL charging curves', '[[keys:SHIFT eˣ]] (above ln)', '[[keys:SHIFT e■]] (template)'],
          ['tan⁻¹', 'phase angle from X and R', '[[keys:SHIFT tan⁻¹]]', '[[keys:SHIFT tan⁻¹]] (opens a bracket)'],
        ],
        caption: 'On both calculators 10ˣ is the SHIFT function of log and eˣ the SHIFT function of ln, so each function and its opposite share a key.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'fx-115MS: the function takes the next value',
            md:
              'log, ln, 10ˣ, eˣ, sin and the rest are keyed **before** their value, and they take only the next number. ' +
              '`log 2 ÷ 5` is (log 2) ÷ 5. If the argument is more than one number, put it in brackets: [[keys:log ( 2 ÷ 5 ) =]]. ' +
              'A negative argument needs brackets too: [[keys:SHIFT eˣ ( (−) 0.5 ÷ 2 ) =]].',
          },
          {
            title: 'fx-991EX: brackets and templates',
            md:
              '[[key:log]], [[key:ln]] and the trig keys type `log(`, `ln(`, `sin(` — the bracket is opened for you, and everything up to your [[key:)]] is the argument. ' +
              '10■ and e■ are **templates**: you type the exponent in a little box and press [[key:▶]] to come back out. The display shows them as a real power, so you can see what you typed.',
          },
        ],
      },

      /* ---------------------------------------------------------------- decibels */
      {
        type: 'text',
        md:
          '## Decibels\n\n' +
          'A [[decibel]] figure compares two levels on a logarithmic scale. For voltages (or currents) use 20 log, for powers 10 log:',
      },
      {
        type: 'formula',
        tex: 'G_{dB} = 20\\log_{10}\\frac{V_{out}}{V_{in}} \\qquad G_{dB} = 10\\log_{10}\\frac{P_{out}}{P_{in}}',
        caption: 'Voltage gain and power gain in decibels. A ratio below 1 gives a negative figure: a loss.',
      },
      {
        type: 'keys',
        title: 'Voltage gain in dB',
        unit: 'dB',
        caption: 'An amplifier turns a 50 mV input into 2.5 V. Divide first, inside the log’s brackets, then multiply by 20.',
        calc: '20*log(2.5/50e-3)',
      },
      {
        type: 'text',
        md:
          'Power works the same way with 10 instead of 20: an RF stage that turns 2 mW into 500 mW has a gain of [[keys:10 × log ( 500 EXP (−) 3 ÷ 2 EXP (−) 3 ) =]] → **23.98 dB**. ' +
          'For a level in [[dBm]], the reference is 1 mW: 10 log(P ÷ 1 mW).\n\n' +
          '### From decibels back to a ratio\n\n' +
          'Undo the log with 10ˣ. Divide the decibels by 20 (voltage) or 10 (power) **inside** the power, then raise 10 to it: $\\dfrac{V_{out}}{V_{in}} = 10^{G_{dB}/20}$.',
      },
      {
        type: 'keys',
        title: 'Output of a 40 dB amplifier',
        unit: 'V',
        caption: 'A 40 dB amplifier is fed 15 mV. First the voltage ratio $10^{40/20}$, then multiply the input by Ans.',
        calc: [
          { expr: 'pow10(40/20)', label: 'Voltage ratio $10^{40/20}$' },
          { expr: '15e-3*Ans', label: 'Output = 15 mV × Ans' },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Brackets round the exponent (fx-115MS)',
        md:
          'On the fx-115MS, [[keys:SHIFT 10ˣ 40 ÷ 20 =]] works out $10^{40} ÷ 20$ = 5 × 10³⁸, because 10ˣ takes only the next number. Key [[keys:SHIFT 10ˣ ( 40 ÷ 20 ) =]] instead. ' +
          'On the fx-991EX the 10■ template keeps everything in its box until you press [[key:▶]], so the same mistake shows up on the display as a wrong-looking power.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A preamplifier takes 0.2 V in and gives 3.5 V out. What is its voltage gain in decibels?',
          answer: 24.86,
          unit: 'dB',
          calc: '20*log(3.5/0.2)',
          explain: '$20\\log(3.5/0.2) = 20\\log 17.5$ ≈ **24.86 dB**. Keys: [[keys:20 × log ( 3.5 ÷ 0.2 ) =]].',
        },
      },

      /* ---------------------------------------------------------------- RC exponentials */
      {
        type: 'text',
        md:
          '## RC charging and discharging: eˣ and ln\n\n' +
          'When a capacitor charges through a resistor from 0 V towards a supply V, and when it discharges from V towards 0 V, the voltage follows an exponential with the [[time constant]] $\\tau = RC$:',
      },
      {
        type: 'formula',
        tex: 'v_{charge} = V\\left(1 - e^{-t/RC}\\right) \\qquad v_{discharge} = V e^{-t/RC} \\qquad t = -RC\\,\\ln\\!\\left(1 - \\frac{v}{V}\\right)',
        caption: 'Charging and discharging voltages, and (rearranged with ln) the time a charging capacitor takes to reach v.',
        where: [
          ['v', 'capacitor voltage at time t'],
          ['V', 'supply voltage (charging) or starting voltage (discharging)'],
          ['RC', 'time constant τ in seconds (ohms × farads)'],
        ],
      },
      {
        type: 'text',
        md:
          'The exponent $-t/RC$ is a whole expression with a minus sign, so it needs care. Storing τ first keeps it short: put RC in A, and the exponent becomes `(−)t ÷ A`.',
      },
      {
        type: 'keys',
        title: 'Charging voltage after 0.5 s',
        unit: 'V',
        caption: 'R = 10 kΩ, C = 47 µF, supply 12 V. τ = 0.47 s goes into A; then $v = 12(1 - e^{-0.5/A})$. The minus is the (−) key, inside the exponent.',
        calc: [
          { expr: '10e3*47e-6', store: 'A', label: 'τ = RC, stored in A', unit: 's' },
          { expr: '12*(1-exp(-0.5/A))', label: '$v = 12\\,(1 - e^{-0.5/A})$' },
        ],
      },
      {
        type: 'keys',
        title: 'Time to charge to 5 V',
        unit: 's',
        caption: 'Same circuit: how long until the capacitor reaches 5 V? $t = -\\tau\\ln(1 - 5/12)$. The ln is negative, so the (−) in front makes the time positive.',
        calc: [
          { expr: '10e3*47e-6', store: 'A', label: 'τ = RC into A', unit: 's' },
          { expr: '-A*ln(1-5/12)', label: '$t = -A \\ln(1 - 5/12)$' },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'ln, not log — and a minus sign, not a subtraction',
        md:
          '* The time formula uses the [[natural logarithm|natural log]]. Pressing [[key:log]] instead gives an answer 2.303 times too small, and nothing on the display warns you.\n' +
          '* In $e^{-t/RC}$ the minus belongs to the exponent. Use [[key:(−)]] at the start of the exponent; [[key:−]] there means "subtract" and gives a Syntax ERROR or a wrong value.\n' +
          '* A quick sense check: after one τ a charging capacitor is at 63 % of V, after 5τ it is practically full. An answer above V, or a negative time, means a sign has gone astray.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 220 µF capacitor charges through 4.7 kΩ from a 5 V supply. How long does it take to go from 0 V to 4 V?',
          answer: 1.664,
          unit: 's',
          calc: '-4.7e3*220e-6*ln(1-4/5)',
          explain: '$t = -RC\\ln(1 - 4/5)$ = −1.034 s × ln 0.2 ≈ **1.664 s** (about 1.6 time constants).',
        },
      },

      /* ---------------------------------------------------------------- angles */
      {
        type: 'text',
        md:
          '## Degrees or radians?\n\n' +
          'Trig functions need to know what kind of angle you are giving them. Both calculators show the current [[angle unit]] as a small letter at the top of the display: **D** for degrees, **R** for radians. Check it before any sin, cos, tan or tan⁻¹.\n\n' +
          'The rule for electronics is simple. Angles you read or write with a ° sign — phase angles, phasor angles — are **degrees**. ' +
          'The angle inside $\\sin(\\omega t)$ or $\\sin(2\\pi f t)$ is in [[radians]], because ω is in radians per second.',
      },
      {
        type: 'table',
        head: ['Calculation', 'Angle unit', 'Why'],
        rows: [
          ['Phase angle $\\theta = \\tan^{-1}(X/R)$', '**Deg**', 'phase angles are quoted in degrees'],
          ['Pol( and Rec(, phasors, complex mode', '**Deg**', 'the angles you type and read are degrees'],
          ['$v = V_p \\sin(2\\pi f t)$', '**Rad**', '$2\\pi f t$ comes out in radians'],
          ['$v = V_p \\sin(360 f t)$', '**Deg**', 'the same angle worked out in degrees'],
        ],
        caption: 'Most AC work stays in degrees. Switch to radians only for sin(ωt)-type formulas — or convert ωt to degrees and stay put.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'fx-115MS: set the angle unit',
            md:
              'Press [[key:MODE]] repeatedly until the screen shows **Deg Rad Gra**, then [[key:1]] for degrees or [[key:2]] for radians. ' +
              'The D or R indicator at the top changes. A full reset ([[keys:SHIFT CLR 3 =]]) also returns to degrees.',
          },
          {
            title: 'fx-991EX: set the angle unit',
            md:
              'Press [[keys:SHIFT SETUP]], choose **Angle Unit**, then **Degree** or **Radian**. ' +
              'The D or R indicator at the top of the display changes. The setting stays until you change it again.',
          },
        ],
      },
      {
        type: 'keys',
        title: 'Instantaneous voltage: sin of ωt in radians',
        unit: 'V',
        caption: 'A 50 Hz sine wave of 10 V peak. What is the voltage 2 ms after it crosses zero going up? $v = 10\\sin(2\\pi \\cdot 50 \\cdot 2\\text{ ms})$ — set **Rad** first.',
        calc: { steps: [{ expr: '10*sin(2*pi*50*2e-3)', label: '$10\\sin(2\\pi f t)$ in radians' }], angle: 'rad' },
      },
      {
        type: 'keys',
        title: 'The same voltage, staying in degrees',
        unit: 'V',
        caption: 'Instead of switching to Rad, turn the time into degrees: one cycle is 360°, so the angle is $360 \\cdot f \\cdot t$ = 36°.',
        calc: [
          { expr: '360*50*2e-3', label: 'Angle in degrees: 360 × f × t', unit: '°' },
          { expr: '10*sin(Ans)', label: '10 sin(Ans), in Deg' },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'The classic: the wrong angle unit',
        md:
          'The keys are identical in both units, so the calculator cannot tell you that you meant the other one. Learn to recognise the symptoms:\n\n' +
          '* $10\\sin(2\\pi \\cdot 50 \\cdot 2\\text{ ms})$ keyed in **Deg** gives **0.1097 V** instead of 5.878 V — a tiny answer from a tiny "angle" of 0.628°.\n' +
          '* $\\tan^{-1}(1.5)$ in **Rad** gives **0.9828** instead of 56.31°. A phase angle below about 1.6 is almost always radians in disguise.\n' +
          '* Quick test of the mode: [[keys:sin 90 =]] gives exactly 1 in degrees and 0.894 in radians.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'One value in the other unit (fx-115MS)',
        md:
          'To use a single radian value while staying in Deg mode, mark it with [[keys:SHIFT DRG▶]] and choose **r** (2): the fx-115MS converts it to the current unit. ' +
          'For example, in Deg mode [[keys:4.25 SHIFT DRG▶ 2 =]] gives 243.507° — the guide’s own example. Switching the angle unit is usually simpler, though, and easier to check.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 60 Hz mains waveform has a peak of 170 V: $v = 170\\sin(2\\pi \\cdot 60 \\cdot t)$. What is v at t = 3 ms?',
          answer: 153.8,
          unit: 'V',
          calc: { steps: [{ expr: '170*sin(2*pi*60*3e-3)', label: 'In Rad' }], angle: 'rad' },
          explain: '$2\\pi \\cdot 60 \\cdot 3\\text{ ms}$ = 1.131 rad, and 170 × sin 1.131 ≈ **153.8 V**. In Deg mode the same keys would give about 3.35 V.',
        },
      },

      /* ---------------------------------------------------------------- phase angle and Pol/Rec */
      {
        type: 'text',
        md:
          '## Phase angle with tan⁻¹\n\n' +
          'In a series circuit of resistance R and reactance X, the impedance’s [[phase angle]] is $\\theta = \\tan^{-1}(X/R)$: positive for an inductive circuit, negative for a capacitive one (use −X). ' +
          'Stay in **Deg**, and put X ÷ R in brackets on the fx-115MS.',
      },
      {
        type: 'keys',
        title: 'Phase angle of a series RL circuit',
        unit: '°',
        caption: 'R = 2.2 kΩ and $X_L$ = 3.3 kΩ. The kilohms cancel inside the bracket.',
        calc: 'atan(3.3e3/2.2e3)',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A series RC circuit has R = 1 kΩ and $X_C$ = 1.8 kΩ. What is the phase angle of its impedance, $\\theta = -\\tan^{-1}(X_C/R)$? Give it with its sign.',
          answer: -60.95,
          unit: '°',
          calc: '-atan(1.8e3/1e3)',
          explain: '$\\tan^{-1}(1.8)$ = 60.95°, negative because the circuit is capacitive: **−60.95°**.',
        },
      },
      {
        type: 'text',
        md:
          '## Magnitude and angle together: Pol( and Rec(\n\n' +
          'R and X are the two sides of a right-angled triangle; the impedance $|Z| = \\sqrt{R^2 + X^2}$ is its long side and θ its angle. ' +
          '**Pol(** — rectangular to polar — gives both in one go: you type `Pol(R, X)` and get $|Z|$ and θ. **Rec(** goes the other way: from a [[phasor]] $V\\angle\\theta$ to its two parts $V\\cos\\theta$ and $V\\sin\\theta$.\n\n' +
          'On the fx-115MS, Pol( and Rec( are SHIFT functions, and the comma between the two values is a key of its own. The result shows r (or x); the fx-115MS also stores it in **E** and the second result in **F**, so [[keys:RCL F]] shows θ (or y). ' +
          'On the fx-991EX, Pol and Rec are SHIFT functions as well, the comma is a SHIFT function (printed above a key, usually the close bracket), and both results appear together.',
      },
      {
        type: 'keys',
        title: 'Pol(: impedance and angle of R = 2.2 kΩ, X = 3.3 kΩ',
        unit: '°',
        caption: 'Make sure the D indicator is showing. The last two lines check the same answers with √(R² + X²) and tan⁻¹(X/R).',
        calc: [
          {
            keys: { ms: '[SHIFT][Pol(] 2.2 [EXP] 3 [,] 3.3 [EXP] 3 [)] [=]', ex: '[SHIFT][Pol] 2.2 [×10ˣ] 3 [SHIFT][,] 3.3 [×10ˣ] 3 [)] [=]' },
            shows: { ms: '3966.106403', ex: ['r=3966.106403', 'θ=56.30993247'] },
            label: 'Pol(R, X): r is the impedance',
          },
          { keys: { ms: '[RCL] [F]', ex: '' }, shows: { ms: '56.30993247' }, label: 'fx-115MS: θ is waiting in F', note: { ex: 'The fx-991EX already shows θ under r.' } },
          { expr: 'sqrt(2.2e3^2+3.3e3^2)', label: 'Check |Z| = √(R² + X²)', unit: 'Ω' },
          { expr: 'atan(3.3e3/2.2e3)', label: 'Check θ = tan⁻¹(X/R)' },
        ],
      },
      {
        type: 'keys',
        title: 'Rec(: the two parts of a 10 V ∠ −30° phasor',
        unit: 'V',
        caption: 'Rec(10, −30) gives the in-phase part 10 cos(−30°) and the quadrature part 10 sin(−30°). The last two lines check them with cos and sin.',
        calc: [
          {
            keys: { ms: '[SHIFT][Rec(] 10 [,] [(−)] 30 [)] [=]', ex: '[SHIFT][Rec] 10 [SHIFT][,] [(−)] 30 [)] [=]' },
            shows: { ms: '8.660254038', ex: ['x=8.660254038', 'y=−5'] },
            label: 'Rec(r, θ): x first',
          },
          { keys: { ms: '[RCL] [F]', ex: '' }, shows: { ms: '−5.' }, label: 'fx-115MS: y is in F', note: { ex: 'The fx-991EX already shows y under x.' } },
          { expr: '10*cos(-30)', label: 'Check x = 10 cos(−30°)', unit: 'V' },
          { expr: '10*sin(-30)', label: 'Check y = 10 sin(−30°)' },
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Pol( overwrites E and F',
        md:
          'Because the fx-115MS writes Pol( and Rec( results into E and F, anything you had stored there is lost. Keep component values in A–D. ' +
          'In the next lesson, complex mode does the same job — and more — with the whole impedance as one number.',
      },
      {
        type: 'example',
        title: 'Gain, settling time and phase of one RC network',
        problem: 'An RC low-pass filter with R = 10 kΩ and C = 10 nF is driven at 3 kHz. (a) Its output is 0.47 of the input: what is that in dB? (b) How long does its output take to settle to 99 % after a step (t = −RC ln 0.01)? (c) What is the phase angle of the series impedance, given $X_C$ = 5.305 kΩ at 3 kHz?',
        steps: [
          '(a) [[keys:20 × log 0.47 =]] → **−6.56 dB** (on the fx-991EX: [[keys:20 × log 0.47 ) =]]). Less than 1 gives a negative figure: a loss.',
          '(b) τ = RC = 10 kΩ × 10 nF = 100 µs. [[keys:(−) 100 EXP (−) 6 × ln 0.01 =]] → 4.605 × 10⁻⁴ s, so about **460.5 µs** (4.6 τ).',
          '(c) Check **D** is showing, then [[keys:(−) SHIFT tan⁻¹ ( 5.305 ÷ 10 ) =]] → **−27.94°** (kilohms cancel, so type them as plain numbers).',
        ],
        answer: '−6.56 dB; about 460.5 µs; −27.94°.',
      },
      {
        type: 'keypoints',
        items: [
          '10ˣ is SHIFT log and eˣ is SHIFT ln on both calculators: each function shares a key with its opposite.',
          'On the fx-115MS a function takes only the next number — bracket any longer argument. The fx-991EX opens the bracket (log, ln, trig) or gives a template (10■, e■).',
          'Voltage ratios use 20 log, power ratios 10 log; back from dB with $10^{dB/20}$ or $10^{dB/10}$, dividing inside the power.',
          'RC charging: $V(1 - e^{-t/RC})$; discharging $V e^{-t/RC}$; time to reach v: $-RC\\ln(1 - v/V)$ — ln, not log, and (−) for the minus.',
          'Degrees for phase and phasor angles, radians for $\\sin(\\omega t)$. Check the D or R indicator before every trig calculation.',
          'Pol(R, X) gives |Z| and θ at once; Rec(r, θ) gives the two parts. On the fx-115MS the second result is in F.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'An amplifier turns 25 mV into 1.2 V. What is its voltage gain in dB?',
        answer: 33.62,
        unit: 'dB',
        calc: '20*log(1.2/25e-3)',
        explain: '$20\\log(1.2/0.025) = 20\\log 48$ ≈ **33.62 dB**.',
      },
      {
        type: 'numeric',
        q: 'A −6 dB attenuator is fed 2 V. What voltage comes out?',
        answer: 1.002,
        unit: 'V',
        calc: [
          { expr: 'pow10(-6/20)', label: 'Ratio $10^{-6/20}$' },
          { expr: '2*Ans', label: 'Output = 2 V × Ans' },
        ],
        explain: '$10^{-6/20}$ = 0.5012, and 2 V × 0.5012 ≈ **1.002 V** — "−6 dB" is very nearly half the voltage.',
      },
      {
        type: 'tf',
        q: 'When you work out $t = -RC\\ln(1 - v/V)$, the log key gives the same answer as the ln key.',
        answer: false,
        explain: 'log is base 10 and ln is base e; ln x = 2.303 log x. Using log makes the time 2.303 times too small.',
      },
      {
        type: 'numeric',
        q: 'A 100 µF capacitor charged to 9 V discharges through 22 kΩ. What is its voltage after 3 s?',
        answer: 2.302,
        unit: 'V',
        calc: '9*exp(-3/(22e3*100e-6))',
        explain: 'τ = 2.2 s, so $v = 9e^{-3/2.2}$ ≈ **2.30 V**. On the fx-115MS the whole exponent goes in brackets: [[keys:9 × SHIFT eˣ ( (−) 3 ÷ ( 22 EXP 3 × 100 EXP (−) 6 ) ) =]].',
      },
      {
        type: 'mcq',
        q: 'The display shows an **R** indicator at the top and you key [[keys:sin 30 =]]. What do you see?',
        choices: ['−0.988031624', '0.5', '0.523598776', 'Math ERROR'],
        answer: 0,
        explain: 'In radians, 30 is 30 rad (almost five turns), and sin 30 rad = −0.988. Only in degrees does sin 30 give 0.5.',
      },
      {
        type: 'multi',
        q: 'Which of these must be keyed with the calculator in **radians** (or converted first)? (choose all that apply)',
        choices: [
          '$v = V_p\\sin(2\\pi f t)$ with $2\\pi f t$ worked out as it stands',
          'A phase angle $\\theta = \\tan^{-1}(X_L/R)$ wanted in degrees',
          'Typing a phasor as 10∠30 meaning 30°',
          '$i = I_p\\sin(\\omega t)$ with ω in rad/s',
        ],
        answer: [0, 3],
        explain: '2πft and ωt are radians. Phase angles and phasor angles are degrees, so those need Deg.',
      },
      {
        type: 'match',
        q: 'Match each job with the function you need.',
        pairs: [
          ['Voltage ratio from a dB figure', '10ˣ (SHIFT log)'],
          ['Charging voltage after a time t', 'eˣ (SHIFT ln)'],
          ['Time for a capacitor to reach a voltage', 'ln'],
          ['Phase angle from X and R', 'tan⁻¹ (SHIFT tan)'],
          ['Impedance and phase angle at once', 'Pol('],
        ],
        explain: '10ˣ undoes log, ln undoes eˣ, tan⁻¹ turns X/R into an angle, and Pol( gives magnitude and angle together.',
      },
      {
        type: 'order',
        q: 'Put the fx-115MS steps for finding |Z| and θ of R = 470 Ω, X = 820 Ω with Pol( in order.',
        items: [
          'Check the D indicator (degrees)',
          'Press SHIFT Pol(',
          'Type 470, the comma key, 820 and the close bracket',
          'Press = and read |Z|',
          'Press RCL F to read θ',
        ],
        explain: 'Angle unit first, then Pol( with R and X separated by the comma; = shows r, and θ is waiting in F.',
      },
      {
        type: 'numeric',
        q: 'Use Pol( to find the impedance of a series circuit with R = 470 Ω and $X_L$ = 820 Ω.',
        answer: 945.1,
        unit: 'Ω',
        calc: [
          { keys: { ms: '[SHIFT][Pol(] 470 [,] 820 [)] [=]', ex: '[SHIFT][Pol] 470 [SHIFT][,] 820 [)] [=]' }, shows: { ms: '945.1454914', ex: ['r=945.1454914', 'θ=60.17992743'] }, label: 'Pol(470, 820)' },
          { expr: 'sqrt(470^2+820^2)', label: 'Check: √(R² + X²)' },
        ],
        explain: '$\\sqrt{470^2 + 820^2}$ ≈ **945.1 Ω**; the angle (RCL F on the fx-115MS) is 60.18°.',
      },
      { type: 'gen', exercise: 'calc-decibels' },
      { type: 'gen', exercise: 'calc-rc-exponential' },
      { type: 'gen', exercise: 'calc-phase-angle' },
    ],
  });

  /* ======================================================================= practice */

  /* 1 ─ decibels: ratio to dB and back */
  EL.exercise({
    id: 'calc-decibels',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Decibels with log and 10ˣ',
    description: 'Turn a voltage or power ratio into decibels, or a dB figure back into an output voltage.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['volt', 'power', 'back']);
      if (kind === 'volt') {
        const Vin = rng.pick([5e-3, 10e-3, 20e-3, 50e-3, 0.1, 0.2, 0.5]);
        const g = rng.pick([3.3, 4.7, 8, 12, 15, 22, 33, 47, 68, 100, 150]);
        const Vout = Number((Vin * g).toPrecision(3));
        const dB = 20 * Math.log10(Vout / Vin);
        return {
          type: 'numeric',
          q: 'An amplifier turns **' + volt(Vin) + '** into **' + volt(Vout) + '**. What is its voltage gain in decibels?',
          answer: Number(dB.toFixed(3)),
          unit: 'dB',
          tolerance: 0.005,
          calc: K`20*log(${Vout}/${Vin})`,
          hint: 'Voltage ratios use 20 log. Put the whole ratio inside the log’s brackets.',
          solution: [
            '$G = 20\\log_{10}(V_{out}/V_{in})$.',
            'Keys: [[keys:20 × log ( ' + msNum(C.n(Vout)) + ' ÷ ' + msNum(C.n(Vin)) + ' ) =]] (fx-991EX: ×10ˣ for EXP; log opens its own bracket).',
            '$G$ ≈ **' + U.sig(dB, 4) + ' dB**.',
          ],
        };
      }
      if (kind === 'power') {
        const Pin = rng.pick([1e-3, 2e-3, 5e-3, 10e-3, 50e-3, 0.1, 0.5]);
        const g = rng.pick([0.25, 0.4, 2.5, 5, 8, 20, 50, 120, 250]);
        const Pout = Number((Pin * g).toPrecision(3));
        const dB = 10 * Math.log10(Pout / Pin);
        return {
          type: 'numeric',
          q: 'A stage takes **' + watt(Pin) + '** in and delivers **' + watt(Pout) + '**. What is its power gain in decibels (negative for a loss)?',
          answer: Number(dB.toFixed(3)),
          unit: 'dB',
          tolerance: 0.005,
          calc: K`10*log(${Pout}/${Pin})`,
          hint: 'Power ratios use 10 log. A ratio below 1 gives a negative answer.',
          solution: [
            '$G = 10\\log_{10}(P_{out}/P_{in})$.',
            'Keys: [[keys:10 × log ( ' + msNum(C.n(Pout)) + ' ÷ ' + msNum(C.n(Pin)) + ' ) =]].',
            '$G$ ≈ **' + U.sig(dB, 4) + ' dB**.',
          ],
        };
      }
      const dB = rng.pick([-20, -12, -10, -6, -3, 6, 10, 14, 20, 26, 32, 40]);
      const Vin = rng.pick([10e-3, 25e-3, 50e-3, 0.1, 0.5, 1, 2]);
      const ratio = Math.pow(10, dB / 20);
      const Vout = Vin * ratio;
      const mV = Vout < 1;
      return {
        type: 'numeric',
        q: 'A stage with a voltage gain of **' + String(dB).replace('-', '−') + ' dB** is fed **' + volt(Vin) + '**. What is the output voltage' + (mV ? ' in millivolts?' : ' in volts?'),
        answer: Number((Vout * (mV ? 1e3 : 1)).toPrecision(5)),
        unit: mV ? 'mV' : 'V',
        calc: [
          { expr: K`pow10(${dB}/20)`, label: 'Voltage ratio $10^{dB/20}$' },
          { expr: K`${Vin}*Ans`, label: 'Output = input × Ans' },
        ],
        hint: 'Undo 20 log: ratio = $10^{dB/20}$. On the fx-115MS put the exponent in brackets after [[keys:SHIFT 10ˣ]].',
        solution: [
          'Ratio: [[keys:SHIFT 10ˣ ( ' + (dB < 0 ? '(−) ' : '') + Math.abs(dB) + ' ÷ 20 ) =]] → ' + U.sig(ratio, 4) + ' (fx-991EX: [[keys:SHIFT 10■]], type the exponent, [[key:▶]]).',
          'Output: [[keys:' + msNum(C.n(Vin)) + ' × Ans =]].',
          '$V_{out}$ ≈ **' + volt(Vout) + '**.',
        ],
      };
    },
  });

  /* 2 ─ RC charging, discharging and time to reach a voltage */
  EL.exercise({
    id: 'calc-rc-exponential',
    subcategory: SUB,
    lesson: LESSON,
    title: 'RC charging with eˣ and ln',
    description: 'Charging or discharging voltage after a time, or the time to charge to a voltage, from R, C and the supply.',
    difficulty: 2,
    generate(rng) {
      const R = rng.resistor(1000, 100000, 'E6');
      const Cap = rng.pick([1e-6, 2.2e-6, 4.7e-6, 10e-6, 22e-6, 47e-6, 100e-6]);
      const V = rng.pick([5, 9, 12, 15, 24]);
      const tau = R * Cap;
      const kind = rng.pick(['charge', 'discharge', 'time']);
      const tauStep = { expr: K`${R}*${Cap}`, store: 'A', label: 'τ = RC into A', unit: 's' };
      const tauKeys = '[[keys:' + msNum(C.n(R)) + ' × ' + msNum(C.n(Cap)) + ' = SHIFT STO A]]';
      const intro = 'R = **' + ohm(R) + '**, C = **' + far(Cap) + '**';
      if (kind === 'time') {
        const frac = rng.pick([0.25, 0.4, 0.5, 0.6, 0.75, 0.8, 0.9, 0.95]);
        const v = Number((V * frac).toPrecision(3));
        const t = -tau * Math.log(1 - v / V);
        return {
          type: 'numeric',
          q: intro + ', charging from 0 V towards **' + V + ' V**. How long does the capacitor take to reach **' + volt(v) + '**?',
          answer: Number((t < 1 ? t * 1e3 : t).toPrecision(5)),
          unit: t < 1 ? 'ms' : 's',
          calc: [tauStep, { expr: K`-A*ln(1-${v}/${V})`, label: '$t = -A\\ln(1 - v/V)$' }],
          hint: '$t = -RC\\ln(1 - v/V)$ — use ln, not log. Store RC in A first.',
          solution: [
            'τ = RC = ' + secs(tau) + ': ' + tauKeys + '.',
            '[[keys:(−) ALPHA A × ln ( 1 − ' + v + ' ÷ ' + V + ' ) =]] (on the fx-991EX, ln opens the bracket for you).',
            '$t$ ≈ **' + secs(t) + '** (' + U.sig(t / tau, 3) + ' τ).',
          ],
        };
      }
      const t = Number((tau * rng.pick([0.3, 0.5, 0.7, 1, 1.5, 2, 3])).toPrecision(2));
      const charge = kind === 'charge';
      const v = charge ? V * (1 - Math.exp(-t / tau)) : V * Math.exp(-t / tau);
      return {
        type: 'numeric',
        q: intro + '. ' + (charge ? 'The capacitor starts empty and charges from a **' + V + ' V** supply.' : 'The capacitor starts at **' + V + ' V** and discharges through R.') + ' What is its voltage after **' + secs(t) + '**?',
        answer: Number(v.toPrecision(5)),
        unit: 'V',
        calc: [tauStep, { expr: charge ? K`${V}*(1-exp(-${t}/A))` : K`${V}*exp(-${t}/A)`, label: charge ? '$v = V(1 - e^{-t/A})$' : '$v = V e^{-t/A}$' }],
        hint: (charge ? '$v = V(1 - e^{-t/RC})$' : '$v = Ve^{-t/RC}$') + '. eˣ is [[keys:SHIFT eˣ]] (fx-991EX: [[keys:SHIFT e■]]); start the exponent with [[key:(−)]].',
        solution: [
          'τ = RC = ' + secs(tau) + ': ' + tauKeys + '.',
          charge
            ? '[[keys:' + V + ' × ( 1 − SHIFT eˣ ( (−) ' + msNum(C.n(t)) + ' ÷ ALPHA A ) ) =]]'
            : '[[keys:' + V + ' × SHIFT eˣ ( (−) ' + msNum(C.n(t)) + ' ÷ ALPHA A ) =]]',
          '$v$ ≈ **' + U.sig(v, 4) + ' V**' + (charge ? ' (charging towards ' + V + ' V).' : ' (falling towards 0 V).'),
        ],
      };
    },
  });

  /* 3 ─ phase angle with tan⁻¹ (Deg), or an instantaneous value with sin (Rad) */
  EL.exercise({
    id: 'calc-phase-angle',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Phase angles and the angle unit',
    description: 'Find the phase angle of a series RC or RL circuit in degrees, or an instantaneous sine value in radians.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['rc', 'rl', 'sin']);
      if (kind === 'sin') {
        const Vp = rng.pick([5, 10, 12, 50, 100, 170, 325]);
        const f = rng.pick([50, 60, 100, 400, 1000]);
        const T = 1 / f;
        const t = Number((T * rng.pick([0.05, 0.1, 0.15, 0.2, 0.3, 0.35, 0.4, 0.6, 0.7, 0.85])).toPrecision(2));
        const v = Vp * Math.sin(2 * Math.PI * f * t);
        return {
          type: 'numeric',
          q: 'A sine wave $v = ' + Vp + '\\sin(2\\pi \\cdot ' + f + ' \\cdot t)$ volts. What is v at **t = ' + secs(t) + '**? (Watch the angle unit.)',
          answer: Number(v.toPrecision(5)),
          unit: 'V',
          calc: { steps: [{ expr: K`${Vp}*sin(2*pi*${f}*${t})`, label: 'In Rad' }], angle: 'rad' },
          hint: '$2\\pi f t$ is in radians: set **Rad** (fx-115MS: MODE until Deg Rad Gra, then 2; fx-991EX: SHIFT SETUP, Angle Unit, Radian).',
          solution: [
            'Set radians: the **R** indicator must show.',
            '[[keys:' + Vp + ' × sin ( 2 × SHIFT π × ' + f + ' × ' + msNum(C.n(t)) + ' ) =]].',
            '$v$ ≈ **' + U.sig(v, 4) + ' V**. (In Deg mode the same keys would give ' + U.sig(Vp * Math.sin(2 * Math.PI * f * t * Math.PI / 180), 3) + ' V.)',
          ],
        };
      }
      // draw until X is comparable with R (0.15 R to 7 R), so the angle is neither ~0° nor ~90°
      let R, f, Cap, L, X, tries = 0;
      do {
        R = rng.resistor(100, 10000, 'E12');
        f = rng.pick([100, 500, 1000, 2000, 5000, 10000]);
        if (kind === 'rc') { Cap = rng.pick([10e-9, 22e-9, 47e-9, 100e-9, 220e-9, 470e-9, 1e-6]); X = 1 / (2 * Math.PI * f * Cap); }
        else { L = rng.pick([1e-3, 4.7e-3, 10e-3, 22e-3, 47e-3, 100e-3]); X = 2 * Math.PI * f * L; }
      } while ((X < 0.15 * R || X > 7 * R) && ++tries < 200);
      const Xstep = kind === 'rc'
        ? { expr: K`1/(2*pi*${f}*${Cap})`, store: 'A', label: '$X_C$ into A', unit: 'Ω' }
        : { expr: K`2*pi*${f}*${L}`, store: 'A', label: '$X_L$ into A', unit: 'Ω' };
      const partText = kind === 'rc' ? 'C = **' + far(Cap) + '**' : 'L = **' + U.fmt(L, 'H', { notation: 'engineering', digits: 3 }) + '**';
      const sign = kind === 'rc' ? -1 : 1;
      const th = sign * Math.atan(X / R) * 180 / Math.PI;
      return {
        type: 'numeric',
        q: 'A series circuit of R = **' + ohm(R) + '** and ' + partText + ' is driven at **' + hz(f) + '**. Find the reactance, then the phase angle of the impedance in degrees' + (kind === 'rc' ? ' (negative: the circuit is capacitive).' : ' (positive: the circuit is inductive).'),
        answer: Number(th.toPrecision(5)),
        unit: '°',
        calc: [Xstep, { expr: (sign < 0 ? '-' : '') + K`atan(A/${R})`, label: 'θ = ' + (sign < 0 ? '−' : '') + 'tan⁻¹(X/R)' }],
        hint: 'Work out ' + (kind === 'rc' ? '$X_C = 1/(2\\pi f C)$' : '$X_L = 2\\pi f L$') + ' and store it in A, then θ = ' + (sign < 0 ? '−' : '') + 'tan⁻¹(A/R) with the **D** indicator showing.',
        solution: [
          (kind === 'rc' ? '$X_C$' : '$X_L$') + ' = ' + ohm(X) + '; store it with [[keys:SHIFT STO A]].',
          'In Deg: [[keys:' + (sign < 0 ? '(−) ' : '') + 'SHIFT tan⁻¹ ( ALPHA A ÷ ' + msNum(C.n(R)) + ' ) =]].',
          'θ ≈ **' + U.sig(th, 4) + '°**.',
        ],
      };
    },
  });

  EL.glossary([
    { term: 'Natural logarithm', symbol: '\\ln', category: 'calculator', see: LESSON, aliases: ['natural log', 'ln'], def: 'The logarithm to base e ≈ 2.718, keyed with ln; its opposite is eˣ. It appears in RC and RL timing: the time for a charging capacitor to reach v is $t = -RC\\ln(1 - v/V)$. $\\ln x = 2.303\\log_{10} x$.' },
    { term: 'Radian', unit: 'rad', category: 'calculator', see: LESSON, aliases: ['radians'], def: 'The angle unit used inside $\\sin(\\omega t)$: one full turn is $2\\pi$ rad = 360°, so 1 rad ≈ 57.3°. Set the calculator to Rad (R indicator) for such formulas and to Deg (D) for phase angles.' },
  ]);
})();
