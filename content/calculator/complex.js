/* Calculator Skills — Lesson: Complex numbers for AC circuits (calc-complex): j, impedance, current and
 * polar results on the engineering calculator; with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-circuits';
  const LESSON = 'calc-complex';
  const X = EL.calc.expr;
  const eng = (v, unit, d) => U.fmt(v, unit, { notation: 'engineering', digits: d || 3 });

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Complex numbers for AC circuits',
    summary: 'Impedance, current and voltage as complex numbers, with no special mode: the j key, ∥ for parallel branches, rectangular and polar results side by side, and magnitude and angle on their own keys.',
    level: 'intermediate',
    minutes: 20,
    objectives: [
      'Enter an impedance in rectangular form with j and in polar form with ∠',
      'Find the impedance of series and parallel combinations',
      'Read a result in rectangular and in polar form',
      'Find a current as V ÷ Z and read its size and phase',
    ],
    exercises: ['calc-series-impedance', 'calc-ac-current-complex', 'calc-parallel-impedance'],
    tags: ['complex number', 'impedance', 'j', 'polar', 'rectangular', 'phasor', 'RECT', 'POLAR'],
    blocks: [
      { type: 'text', md:
        'In an AC circuit a resistor, a capacitor and an inductor each oppose current, but not in step with each other. A [[complex number]] keeps both parts of the story: the resistance is its real part and the reactance its imaginary part. ' +
        'Electronics writes the imaginary unit **j**, because *i* is already the current.\n\n' +
        'There is nothing to switch on. Any entry may contain [[key:j]], and from then on the calculator works in complex numbers by itself. ' +
        'Key j before or after its number, whichever you prefer: `j680` and `680j` are the same value. Results are written with j in front.\n\n' +
        '- an inductor is $jX_L = j2\\pi fL$\n' +
        '- a capacitor is $-jX_C = \\dfrac{1}{j2\\pi fC}$' },
      { type: 'keys',
        title: 'Series RC impedance: $Z = R + \\dfrac{1}{j2\\pi fC}$',
        caption: '1 kΩ in series with 100 nF at 1 kHz. The result is 1 k − j1.59 k, and the small line under it gives the same impedance as a size and an angle.',
        unit: 'Ω',
        calc: '1e3+1/(2*pi*1e3*100e-9*i)' },
      { type: 'text', md:
        '## Rectangular and polar\n\n' +
        'Every complex result is shown both ways. The main line is in **rectangular** form, `a + jb`, and the small line under it in **polar** form, `r ∠ θ`. The fourth button on the screen, **RECT**, swaps them: press it to read **POLAR** on the main line. ' +
        'The angle is in degrees or radians according to the first button.\n\n' +
        'You can enter either form too. [[keys:SHIFT ∠]] is above the j key: `10∠30` is a phasor of 10 at 30°.' },
      { type: 'keys',
        title: 'Current: $I = V / Z$',
        caption: 'A 10 V source across the same series RC. The current leads the voltage, so its angle is positive.',
        unit: 'A',
        calc: '10/(1e3-1.59e3i)' },
      { type: 'text', md:
        '## Size and angle on their own\n\n' +
        'Often you need only one number: how many ohms, or how many degrees. [[key:|x|]] gives the magnitude of a complex value and [[keys:SHIFT arg]] its angle. Put the whole impedance inside the parentheses.' },
      { type: 'keys',
        title: 'Magnitude and phase of an RL impedance',
        caption: '470 Ω in series with an inductive reactance of 680 Ω.',
        calc: [{ expr: 'abs(470+680i)', label: '$|Z|$', unit: 'Ω' }, { expr: 'arg(470+680i)', label: 'Phase angle in degrees', eng: false }] },
      { type: 'text', md:
        '## Parallel branches\n\n' +
        'The [[key:∥]] key works on complex values exactly as it does on resistors, which saves the "product over sum" formula. Put a branch that has more than one term in parentheses.' },
      { type: 'keys',
        title: 'A resistor in parallel with an inductor',
        caption: '1 kΩ in parallel with an inductive reactance of 2.2 kΩ.',
        unit: 'Ω',
        calc: 'par(1e3,2.2e3i)' },
      { type: 'callout', kind: 'tip', title: 'A program for a whole impedance', md:
        'The example program `zrc(f, r, c)` on the Programs tab gives the series RC impedance for any frequency: `zrc(1k, 1k, 100n)`. Write your own in the same way for the circuits you meet often.' },
      { type: 'keypoints', items: [
        'Enter j like any other key: `1k + j…`, `4.7k − 2.2kj`. No mode to switch on.',
        'Inductor: $+jX_L$. Capacitor: $-jX_C$, or $1/(j2\\pi fC)$ straight from the part values.',
        'The main line shows a + jb and the line under it r ∠ θ; the **RECT** button swaps them.',
        '[[key:|x|]] is the magnitude, [[keys:SHIFT arg]] the angle, and [[key:∥]] combines branches in parallel.',
      ] },
    ],
    quiz: [
      { type: 'numeric',
        q: 'Use the calculator: what is the magnitude of the impedance of 330 Ω in series with a capacitive reactance of 560 Ω?',
        answer: 650, unit: 'Ω', tolerance: 0.005, calc: 'abs(330-560i)',
        explain: 'Z = 330 − j560, and |Z| = √(330² + 560²) = 650 Ω.' },
      { type: 'numeric',
        q: 'For the same circuit, 330 Ω in series with −j560 Ω, what is the phase angle of the impedance in degrees?',
        answer: -59.49, unit: '°', tolerance: 0.005, calc: [{ expr: 'arg(330-560i)', eng: false }],
        explain: 'arg(330 − j560) = −59.49°. A capacitive circuit has a negative impedance angle.' },
      { type: 'mcq',
        q: 'How does the calculator write the impedance of a capacitor with 1.59 kΩ of reactance?',
        choices: ['−j1.59k', '+j1.59k', '1.59k ∠ 90°', '1.59k'],
        answer: 0,
        explain: 'A capacitor’s impedance is −jX_C. In polar form that is 1.59 k ∠ −90°.' },
      { type: 'numeric',
        q: 'Use the calculator: 24 V is applied to an impedance of 1.2 kΩ + j1.6 kΩ. What is the size of the current?',
        answer: 12, unit: 'mA', tolerance: 0.005, calc: 'abs(24/(1.2e3+1.6e3i))',
        explain: '|Z| = 2 kΩ, so |I| = 24 ÷ 2 k = 12 mA. On the calculator: abs(24 ÷ (1.2k + 1.6kj)).' },
      { type: 'mcq',
        q: 'A result reads `1k − j1.59154943k` with `1.87963549k ∠ −57.8581°` under it. What does pressing the RECT button do?',
        choices: ['Swaps the two lines, so the polar form is on the main line', 'Changes the value to its conjugate', 'Switches the angle to radians', 'Clears the imaginary part'],
        answer: 0,
        explain: 'RECT and POLAR only choose which form is written large. The value is the same.' },
    ],
  });

  /* ---------- practice ---------- */
  EL.exercise({
    id: 'calc-series-impedance',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Series impedance with j',
    description: 'The magnitude of a series RL or RC impedance.',
    difficulty: 2,
    generate(rng) {
      const R = rng.resistor(100, 10e3, 'E12');
      const Xr = rng.resistor(100, 10e3, 'E12');
      const cap = rng.bool(0.5);
      const Z = Math.hypot(R, Xr);
      return {
        type: 'numeric',
        q: 'A resistor of ' + eng(R, 'Ω') + ' is in series with ' + (cap ? 'a capacitive' : 'an inductive') + ' reactance of ' + eng(Xr, 'Ω') + '. Use the calculator to find the magnitude of the impedance.',
        answer: Z, unit: 'Ω',
        calc: X`abs(${R}${cap ? '-' : '+'}${Xr}i)`,
        hint: 'Z = R ' + (cap ? '−' : '+') + ' jX. The |x| key gives its size.',
        solution: ['$Z = R ' + (cap ? '-' : '+') + ' jX$.', 'Key [[key:|x|]], the resistance, ' + (cap ? '−' : '+') + ', the reactance, [[key:j]], then ) and =.', '$|Z|$ = **' + eng(Z, 'Ω', 4) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'calc-ac-current-complex',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Current I = V/Z with complex numbers',
    description: 'The size of the current through a series impedance.',
    difficulty: 3,
    generate(rng) {
      const V = rng.pick([5, 10, 12, 24, 120]);
      const R = rng.resistor(100, 10e3, 'E12');
      const Xr = rng.resistor(100, 10e3, 'E12');
      const cap = rng.bool(0.5);
      const I = V / Math.hypot(R, Xr);
      return {
        type: 'numeric',
        q: 'A ' + V + ' V source drives ' + eng(R, 'Ω') + ' in series with ' + (cap ? 'a capacitive' : 'an inductive') + ' reactance of ' + eng(Xr, 'Ω') + '. Use the calculator to find the size of the current.',
        answer: I, unit: 'A',
        calc: X`abs(${V}/(${R}${cap ? '-' : '+'}${Xr}i))`,
        hint: 'I = V ÷ Z with Z in parentheses, all inside the |x| key.',
        solution: ['$I = \\frac{V}{Z}$ with $Z = R ' + (cap ? '-' : '+') + ' jX$.', 'Key [[key:|x|]] ' + V + ' ÷ ( R ' + (cap ? '−' : '+') + ' X [[key:j]] ) ) =.', '$|I|$ = **' + eng(I, 'A', 4) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'calc-parallel-impedance',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Parallel impedance with ∥',
    description: 'A resistor in parallel with a reactance: the magnitude of the combination.',
    difficulty: 3,
    generate(rng) {
      const R = rng.resistor(470, 10e3, 'E12');
      const Xr = rng.resistor(470, 10e3, 'E12');
      const cap = rng.bool(0.5);
      const Z = (R * Xr) / Math.hypot(R, Xr);
      return {
        type: 'numeric',
        q: 'A resistor of ' + eng(R, 'Ω') + ' is in parallel with ' + (cap ? 'a capacitive' : 'an inductive') + ' reactance of ' + eng(Xr, 'Ω') + '. Use the calculator to find the magnitude of the combined impedance.',
        answer: Z, unit: 'Ω',
        calc: X`abs(par(${R},${cap ? '-' : ''}${Xr}i))`,
        hint: 'Key the two branches with ∥ between them, inside the |x| key. The reactance branch is ' + (cap ? '−' : '') + 'jX.',
        solution: ['$Z = R \\parallel (' + (cap ? '-' : '') + 'jX)$.', 'Key [[key:|x|]], the resistance, [[key:∥]], ' + (cap ? '−, ' : '') + 'the reactance, [[key:j]], then ) and =.', '$|Z|$ = **' + eng(Z, 'Ω', 4) + '**, smaller than either branch.'],
      };
    },
  });
})();
