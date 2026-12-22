/* Calculator Skills — Lesson: Logs, exponentials and angles (calc-logs-angles): decibels, RC charging,
 * degrees and radians, phase angles and polar form on the engineering calculator; with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-circuits';
  const LESSON = 'calc-logs-angles';
  const X = EL.calc.expr;
  const eng = (v, unit, d) => U.fmt(v, unit, { notation: 'engineering', digits: d || 3 });

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Logs, exponentials and angles',
    summary: 'The keys behind decibels, charging curves and phase angles: log and 10ˣ, the dB key, ln and eˣ, the DEG / RAD button, inverse tangent, and polar entry with ∠.',
    level: 'intermediate',
    minutes: 20,
    objectives: [
      'Turn a voltage or power ratio into decibels and back',
      'Evaluate an RC charging curve with eˣ and solve it for time with ln',
      'Choose degrees or radians and know which a formula needs',
      'Find a phase angle with tan⁻¹ and convert between polar and rectangular form',
    ],
    exercises: ['calc-decibels', 'calc-rc-exponential', 'calc-phase-angle'],
    tags: ['logarithm', 'decibel', 'dB', 'exponential', 'ln', 'degrees', 'radians', 'phase angle', 'polar'],
    blocks: [
      { type: 'text', md:
        '## Decibels\n\n' +
        'A voltage gain in decibels is $20 \\log_{10}(V_{out}/V_{in})$; a power gain is $10 \\log_{10}(P_{out}/P_{in})$. [[key:log]] is the base-ten logarithm and opens a parenthesis for the ratio.' },
      { type: 'keys',
        title: 'Voltage gain in dB: $20 \\log(V_{out} / V_{in})$',
        caption: 'An amplifier turns 50 mV into 2 V.',
        calc: [{ expr: '20*log(2/50e-3)', label: 'Gain in dB', eng: false }] },
      { type: 'text', md:
        'Because this comes up so often, the calculator has a [[key:dB]] key that does the 20 log for a voltage ratio, and [[keys:SHIFT undB]] to go back from decibels to the ratio. ' +
        'For power ratios use `dbp( )` and `undbp( )`, and for power in dBm `dbm( )`, from the *Functions* tab in the Menu.' },
      { type: 'keys',
        title: 'The dB key, there and back',
        caption: 'The same gain with one key, and the ratio that −3 dB stands for.',
        calc: [{ run: 'db(2÷50m)', label: 'Ratio to decibels' }, { run: 'undb(−3)', label: '−3 dB as a voltage ratio' }] },
      { type: 'text', md:
        '## Exponentials: charging and discharging\n\n' +
        'A capacitor charging through a resistor follows $v = V(1 - e^{-t/\\tau})$ with $\\tau = RC$. [[keys:SHIFT eˣ]] enters `e^(`, and everything up to the closing parenthesis is the exponent.' },
      { type: 'keys',
        title: 'Capacitor voltage after 5 ms',
        caption: '12 V supply, 10 kΩ and 1 µF, so τ = 10 ms. The exponent is −t/τ, with its own parentheses around R × C.',
        unit: 'V',
        calc: '12*(1-exp(-(5e-3)/(10e3*1e-6)))' },
      { type: 'text', md:
        'To find the **time** for a given voltage, turn the formula around: $t = -\\tau \\ln(1 - v/V)$. [[key:ln]] is the [[natural logarithm]], the opposite of eˣ.' },
      { type: 'keys',
        title: 'Time to reach 8 V of 12 V with τ = 10 ms',
        unit: 's',
        calc: '-(10e-3)*ln(1-8/12)' },
      { type: 'text', md:
        '## Degrees or radians\n\n' +
        'The first button on the screen reads **DEG** or **RAD** and decides what sin, cos, tan and their inverses mean. Press it to change. ' +
        'Use degrees for phase angles and phasors. Use [[radian]]s when the angle is $\\omega t$ in $\\sin(\\omega t)$, because $\\omega = 2\\pi f$ is in radians per second.\n\n' +
        'A quick check when a trig result looks wrong: `sin(30)` is 0.5 in degrees and −0.988 in radians.' },
      { type: 'keys',
        title: 'Phase angle of an RL circuit: $\\theta = \\tan^{-1}(X_L / R)$',
        caption: '1 kΩ in series with 100 mH at 1 kHz. Reactance first, then the angle, in degrees.',
        calc: [{ expr: '2*pi*1e3*100e-3', label: '$X_L = 2\\pi f L$', unit: 'Ω' }, { expr: 'atan(Ans/1e3)', label: 'The angle in degrees', eng: false }] },
      { type: 'text', md:
        '## Polar and rectangular\n\n' +
        'A phasor is a length and an angle. [[keys:SHIFT ∠]] (above the j key) enters one in polar form: `10∠30` is 10 at 30°. The result shows its two parts, and the small line under it shows the polar form again.\n\n' +
        'Going the other way, [[key:|x|]] gives the length of a complex value and [[keys:SHIFT arg]] its angle.' },
      { type: 'keys',
        title: 'Polar to rectangular, and back',
        caption: 'j is the calculator’s name for the imaginary unit; the next lesson is about it.',
        calc: [{ run: '10∠30', label: '10 at 30° as two parts' }, { run: 'abs(3+4j)', label: 'Length of 3 + j4' }, { run: 'arg(3+4j)', label: 'Its angle in degrees' }] },
      { type: 'keypoints', items: [
        '[[key:dB]] is 20 log of a voltage ratio; [[keys:SHIFT undB]] goes back. Power ratios use 10 log.',
        '[[keys:SHIFT eˣ]] and [[key:ln]] undo each other: use eˣ for the voltage at a time, ln for the time to a voltage.',
        'DEG for phase angles, RAD when the angle is ωt. The button on the screen shows which is on.',
        '`r∠θ` enters a polar value; [[key:|x|]] and [[keys:SHIFT arg]] read the length and the angle.',
      ] },
    ],
    quiz: [
      { type: 'numeric',
        q: 'Use the calculator: an amplifier has a voltage gain of 150. What is that in decibels?',
        answer: 43.52, unit: 'dB', tolerance: 0.005, calc: [{ expr: '20*log(150)', eng: false }],
        explain: '20 × log(150) = 43.52 dB. The dB key gives the same: db(150).' },
      { type: 'numeric',
        q: 'A filter output is 6 dB down. What voltage ratio is −6 dB?',
        answer: 0.5012, tolerance: 0.005, calc: [{ run: 'undb(−6)' }],
        explain: 'undb(−6) = 10^(−6/20) = 0.501: very nearly half.' },
      { type: 'numeric',
        q: 'A 10 µF capacitor charges from 9 V through 47 kΩ. Use the calculator to find its voltage after 0.5 s.',
        answer: 5.894, unit: 'V', tolerance: 0.005, calc: '9*(1-exp(-0.5/(47e3*10e-6)))',
        explain: 'τ = 0.47 s, so v = 9 × (1 − e^(−0.5/0.47)) = 5.894 V.' },
      { type: 'mcq',
        q: 'You key `sin(30)` and the result is −0.988. What has happened?',
        choices: ['The calculator is in radians: the screen button reads RAD', 'The calculator is in degrees', '30 needs a prefix', 'sin needs SHIFT first'],
        answer: 0,
        explain: 'sin(30°) is 0.5. −0.988 is the sine of 30 radians. Press the RAD button so that it reads DEG.' },
      { type: 'numeric',
        q: 'A coil has 470 Ω of resistance and 680 Ω of reactance. Use the calculator to find its phase angle in degrees.',
        answer: 55.35, unit: '°', tolerance: 0.005, calc: [{ expr: 'atan(680/470)', eng: false }],
        explain: 'θ = tan⁻¹(680 ÷ 470) = 55.35°, with the calculator in DEG.' },
    ],
  });

  /* ---------- practice ---------- */
  EL.exercise({
    id: 'calc-decibels',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Decibels with log and 10ˣ',
    description: 'A voltage or power ratio into decibels, or decibels back into a ratio.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['v', 'p', 'back']);
      if (kind === 'back') {
        const dB = rng.pick([-20, -12, -6, -3, 3, 6, 10, 14, 26, 34]);
        return {
          type: 'numeric',
          q: 'A stage has a voltage gain of ' + dB + ' dB. Use the calculator to find the voltage ratio.',
          answer: Math.pow(10, dB / 20), tolerance: 0.01,
          calc: [{ expr: X`pow10(${dB}/20)`, eng: false }],
          hint: 'Ratio = $10^{dB/20}$: SHIFT 10ˣ, then the decibels divided by 20.',
          solution: ['$\\frac{V_{out}}{V_{in}} = 10^{dB/20}$.', 'Key [[keys:SHIFT 10ˣ]], the decibels ÷ 20, then ) and =. SHIFT undB does it in one key.', 'Ratio = **' + U.sig(Math.pow(10, dB / 20), 4) + '**.'],
        };
      }
      const a = rng.pick([0.02, 0.05, 0.1, 0.25, 0.5, 2, 5, 20, 50, 200]);
      const k = kind === 'v' ? 20 : 10;
      return {
        type: 'numeric',
        q: 'A stage has a ' + (kind === 'v' ? 'voltage' : 'power') + ' ratio (output ÷ input) of ' + a + '. Use the calculator to find the gain in decibels.',
        answer: k * Math.log10(a), unit: 'dB', tolerance: 0.01,
        calc: [{ expr: X`${k}*log(${a})`, eng: false }],
        hint: (kind === 'v' ? 'Voltage: $20 \\log$' : 'Power: $10 \\log$') + ' of the ratio. A ratio below 1 gives a negative answer, a loss.',
        solution: ['Gain = $' + k + ' \\log_{10}(\\text{ratio})$.', 'Key [[keys:' + k + ' × log ' + a + ' ) =]].', 'Gain = **' + U.sig(k * Math.log10(a), 4) + ' dB**.'],
      };
    },
  });

  EL.exercise({
    id: 'calc-rc-exponential',
    subcategory: SUB,
    lesson: LESSON,
    title: 'RC charging with eˣ and ln',
    description: 'The capacitor voltage at a time, or the time to reach a voltage.',
    difficulty: 3,
    generate(rng) {
      const V = rng.pick([5, 9, 12, 24]);
      const R = rng.pick([1e3, 2.2e3, 4.7e3, 10e3, 22e3, 47e3, 100e3]);
      const C = rng.pick([100e-9, 470e-9, 1e-6, 4.7e-6, 10e-6, 47e-6]);
      const tau = R * C;
      if (rng.bool(0.5)) {
        const t = Number((tau * rng.pick([0.3, 0.5, 0.8, 1, 1.5, 2])).toPrecision(2));
        const v = V * (1 - Math.exp(-t / tau));
        return {
          type: 'numeric',
          q: 'A ' + eng(C, 'F') + ' capacitor charges from ' + V + ' V through ' + eng(R, 'Ω') + '. Use the calculator to find its voltage after ' + eng(t, 's') + '.',
          answer: v, unit: 'V',
          calc: X`${V}*(1-exp(-(${t})/(${R}*${C})))`,
          hint: '$v = V(1 - e^{-t/RC})$. Put R × C in parentheses inside the exponent.',
          solution: ['$\\tau = RC$ = ' + eng(tau, 's') + '.', '$v = V(1 - e^{-t/\\tau})$, keyed with [[keys:SHIFT eˣ]] for the exponential.', '$v$ = **' + U.sig(v, 4) + ' V**.'],
        };
      }
      const frac = rng.pick([0.25, 0.4, 0.5, 0.6, 0.75, 0.9]);
      const v = Number((V * frac).toPrecision(3));
      const t = -tau * Math.log(1 - v / V);
      return {
        type: 'numeric',
        q: 'A ' + eng(C, 'F') + ' capacitor charges from ' + V + ' V through ' + eng(R, 'Ω') + '. Use the calculator to find how long it takes to reach ' + v + ' V.',
        answer: t, unit: 's',
        calc: X`-(${R}*${C})*ln(1-${v}/${V})`,
        hint: '$t = -RC \\ln(1 - v/V)$. The log of a number below 1 is negative, and the minus sign in front makes the time positive.',
        solution: ['$\\tau = RC$ = ' + eng(tau, 's') + '.', 'Turn the charging formula around: $t = -\\tau \\ln(1 - v/V)$.', '$t$ = **' + eng(t, 's', 4) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'calc-phase-angle',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Phase angles and the angle unit',
    description: 'The phase angle of a series RL or RC circuit with tan⁻¹, in degrees.',
    difficulty: 2,
    generate(rng) {
      const R = rng.resistor(100, 10e3, 'E12');
      const Xr = rng.resistor(100, 10e3, 'E12');
      const cap = rng.bool(0.5);
      const th = (Math.atan(Xr / R) * 180) / Math.PI;
      return {
        type: 'numeric',
        q: 'A series circuit has R = ' + eng(R, 'Ω') + ' and ' + (cap ? 'capacitive' : 'inductive') + ' reactance X = ' + eng(Xr, 'Ω') + '. Use the calculator to find the size of the phase angle between voltage and current, in degrees.',
        answer: th, unit: '°', tolerance: 0.01,
        calc: [{ expr: X`atan(${Xr}/${R})`, eng: false }],
        hint: '$\\theta = \\tan^{-1}(X / R)$. The screen button must read DEG.',
        solution: ['$\\theta = \\tan^{-1}\\!\\left(\\frac{X}{R}\\right)$.', 'Key [[keys:SHIFT tan⁻¹]], X ÷ R, then ) and =, with DEG on the screen.', '$\\theta$ = **' + U.sig(th, 4) + '°**. The current ' + (cap ? 'leads' : 'lags') + ' the voltage by this angle.'],
      };
    },
  });
})();
