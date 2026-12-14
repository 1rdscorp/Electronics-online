/* Calculator Skills — Complex numbers for AC circuits: CMPLX / Complex mode, impedance, current, polar results. */
(function () {
  'use strict';
  const SUB = 'calc-circuits';
  const LESSON = 'calc-complex';
  const U = EL.util;
  const C = EL.calc;
  const K = C.expr;
  const ohm = (r) => U.fmt(r, 'Ω', { notation: 'engineering', digits: 3 });
  const far = (c) => U.fmt(c, 'F', { notation: 'engineering', digits: 3 });
  const hen = (l) => U.fmt(l, 'H', { notation: 'engineering', digits: 3 });
  const hz = (f) => U.fmt(f, 'Hz', { notation: 'engineering', digits: 3 });
  /** Inline fx-115MS keys for a number in calc text: '4.7e3' -> '4.7 EXP 3', '22e-9' -> '22 EXP (−) 9'. */
  const msNum = (s) => String(s).replace(/^(\d*\.?\d*)e(-?)(\d+)$/, (m, a, neg, e) => a + ' EXP ' + (neg ? '(−) ' : '') + e);
  const deg = (z) => (Math.atan2(z[1], z[0]) * 180) / Math.PI;
  const mag = (z) => Math.hypot(z[0], z[1]);
  /** R + jX as calc text: '470+820i', '470-1.2e3i'. */
  const rect = (R, X) => C.n(R) + (X < 0 ? '-' : '+') + C.n(Math.abs(X)) + 'i';
  const rectText = (R, X) => ohm(R).replace(' Ω', '') + ' ' + (X < 0 ? '−' : '+') + ' j' + ohm(Math.abs(X));

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Complex numbers for AC circuits',
    summary: 'Let the calculator do the j-algebra: enter complex mode, type impedances as R + jX or r∠θ, add them in series and parallel, divide to get the current, and read the answer in rectangular or polar form on the fx-115MS and the fx-991EX.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Enter and leave complex mode on both calculators, with the angle unit set to degrees',
      'Type an impedance as R + jX using the calculator’s i, or as a magnitude and angle with ∠',
      'Work out series impedance R + j(X_L − X_C) and the parallel impedance of two branches',
      'Find the current I = V/Z and read its magnitude and phase angle',
      'Switch between rectangular and polar results: Re⇔Im and ▶r∠θ on the fx-115MS, OPTN on the fx-991EX',
      'Get the power factor from the impedance angle',
    ],
    references: [
      { book: 'casio-ms', where: 'Coordinate Conversion (Pol, Rec); Angle Unit setup; complex-number mode (CMPLX) is described in the separate User’s Guide 2 (Additional Functions)' },
      { book: 'casio-ex', where: 'Complex number calculations (Complex app; OPTN: Argument, Real Part, Imaginary Part, ▶r∠θ, ▶a+bi); SETUP (Complex, Angle Unit)' },
    ],
    tags: ['complex numbers', 'j operator', 'impedance', 'polar form', 'rectangular form', 'phasor', 'power factor', 'CMPLX', 'fx-115MS', 'fx-991EX'],
    blocks: [
      {
        type: 'text',
        md:
          'In AC circuits every impedance has two parts: a resistance R and a reactance X at right angles to it. Written as a [[complex number]], a series RL branch is $Z = R + jX$ — and once impedances are complex numbers, the DC rules come back: impedances in series add, parallel ones combine like parallel resistors, and $I = V/Z$.\n\n' +
          'Doing that algebra by hand means multiplying out brackets and juggling $j^2 = -1$. Both calculators have a complex mode that does it for you, and turns the answer into magnitude-and-angle ([[polar form]]) or real-and-imaginary ([[rectangular form]]) whenever you like.',
      },

      /* ---------------------------------------------------------------- mode and i */
      {
        type: 'text',
        md:
          '## Into complex mode\n\n' +
          'On the fx-115MS [[complex mode]] is called **CMPLX** and is mode 2: [[keys:MODE 2]]. On the fx-991EX it is the **Complex** app: press [[key:MENU]] and choose the Complex icon. ' +
          'To get back to ordinary calculations, use [[keys:MODE 1]] (COMP) or [[key:MENU]] and **Calculate**.\n\n' +
          'Check the angle unit at the same time. Phasor and impedance angles are degrees, so the **D** indicator should be showing.',
      },
      {
        type: 'keys',
        title: 'Enter complex mode, in degrees',
        caption: 'The fx-991EX can also be told how to show complex results: a+bi (rectangular) or r∠θ (polar). The fx-115MS shows rectangular unless you ask for polar.',
        calc: [
          { keys: { ms: '[MODE] 2', ex: '[MENU] {Complex}' }, shows: { ms: 'CMPLX', ex: 'Complex' }, label: 'Complex mode' },
          { keys: { ms: '[MODE] {press until Deg Rad Gra shows} 1', ex: '[SHIFT][SETUP] {Angle Unit} {Degree}' }, shows: { ms: 'D', ex: 'D' }, label: 'Angle unit: degrees' },
          { keys: { ms: '', ex: '[SHIFT][SETUP] {Complex} {a+bi}' }, label: 'fx-991EX only: result format', note: { ms: 'Nothing to set: the fx-115MS gives a+bi results, and ▶r∠θ converts them.', ex: 'Choose r∠θ instead if you want every answer as magnitude and angle.' } },
        ],
      },
      {
        type: 'text',
        md:
          '## i on the calculator, j in electronics\n\n' +
          'Mathematicians write the square root of −1 as *i*. Electronics uses i for current, so engineers write the same thing as *j* (the [[j operator]]). They are the same number: the calculator’s **i is your j**. ' +
          'In complex mode the [[key:ENG]] key types i on both calculators.\n\n' +
          'One more habit to swap: engineers write $3 + j4$ with the j in front; you key it as **3 + 4i**, the way the calculator writes it. A capacitive reactance of 1.5 kΩ, $-j1.5\\text{ k}\\Omega$, is keyed `(−) 1.5 EXP 3 × i`.\n\n' +
          'For polar form there is an angle key: **∠** is [[keys:SHIFT (−)]] on both calculators. $10\\angle{-30°}$ is keyed [[keys:10 SHIFT ∠ ( (−) 30 )]].',
      },
      {
        type: 'keys',
        title: 'Z = 300 + j400 Ω, read as magnitude and angle',
        caption: 'Type the impedance in rectangular form, then ask for polar form before =. The answer is |Z| = 500 Ω at an angle of 53.13°.',
        calc: { expr: '300+400i', show: 'polar', label: '300 + 400i, shown as r∠θ' },
      },
      {
        type: 'keys',
        title: 'A phasor typed in polar form: 10 V ∠ −30°',
        caption: 'The ∠ key takes a magnitude and an angle; without ▶r∠θ the answer comes back in rectangular form: 8.660 − 5i.',
        calc: { expr: 'polar(10,-30)', label: '10∠(−30), shown as a+bi' },
      },

      /* ---------------------------------------------------------------- reading results */
      {
        type: 'text',
        md:
          '## Reading the result\n\n' +
          'The two calculators show complex answers very differently, and this is where most of the confusion comes from.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'fx-115MS: one part at a time',
            md:
              'The two-line display shows **one number**: first the real part, with a small **R⇔I** indicator to tell you there is more. ' +
              'Press [[keys:SHIFT Re⇔Im]] to see the imaginary part (it ends in *i*), and again to go back.\n\n' +
              'For polar form, press [[keys:SHIFT ▶r∠θ]] **before** [[key:=]]: the display shows r, and [[keys:SHIFT Re⇔Im]] then shows the angle θ. [[keys:SHIFT ▶a+bi]] asks for rectangular form.',
          },
          {
            title: 'fx-991EX: the whole number on one line',
            md:
              'The answer appears complete, such as `300+400i`. For polar form press [[key:OPTN]] and choose **▶r∠θ** before [[key:=]]; the answer then reads `500∠53.13010235`. **▶a+bi** goes back.\n\n' +
              'If you nearly always want polar answers, set [[keys:SHIFT SETUP]] **Complex** to r∠θ once. The OPTN menu in the Complex app also has **Argument**, **Real Part**, **Imaginary Part** and **Conjugate**.',
          },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'A real part is not the answer',
        md:
          'The commonest fx-115MS mistake is to copy down the first number it shows. For $12 ÷ (470 + 820i)$ the display first shows **0.006313…** — only the real part of the current. ' +
          'The current you would measure is the magnitude, **12.70 mA**, which you get with ▶r∠θ. Watch for the R⇔I indicator: if it is lit, there is a second part.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A series circuit has R = 470 Ω and $X_L$ = 820 Ω, so Z = 470 + j820 Ω. Key it in complex mode and read its magnitude |Z|.',
          answer: 945.1,
          unit: 'Ω',
          calc: { expr: '470+820i', show: 'polar', label: '470 + 820i as r∠θ' },
          explain: '|Z| = $\\sqrt{470^2 + 820^2}$ ≈ **945.1 Ω**, at an angle of 60.18°. On the fx-115MS this is the first number after ▶r∠θ; the angle follows with SHIFT Re⇔Im.',
        },
      },

      /* ---------------------------------------------------------------- series */
      {
        type: 'text',
        md:
          '## Series impedance\n\n' +
          'In series, impedances add. An inductor contributes $+jX_L$ and a capacitor $-jX_C$, so a series RLC branch is',
      },
      {
        type: 'formula',
        tex: 'Z = R + j\\left(X_L - X_C\\right), \\qquad X_L = 2\\pi f L, \\quad X_C = \\frac{1}{2\\pi f C}',
        caption: 'Series RLC impedance. The bracket is keyed with i after it: R + (X_L − X_C) × i.',
      },
      {
        type: 'text',
        md:
          'Work out the two reactances first and store them; then the impedance is one short line. ' +
          'On the fx-115MS, keep your own values in **A, B, C** and **M** while in complex mode — the calculator may use the other letters itself.',
      },
      {
        type: 'keys',
        title: 'Series RLC at 1 kHz, then the current from 10 V',
        unit: 'Ω',
        caption: 'R = 100 Ω, L = 50 mH, C = 2.2 µF at 1 kHz. $X_L$ goes into A, $X_C$ into B, and Z = 100 + (A − B)i into C. Then C is shown in polar form, and 10 V ÷ C gives the current.',
        calc: [
          { expr: '2*pi*1e3*50e-3', store: 'A', label: '$X_L = 2\\pi f L$ into A', unit: 'Ω' },
          { expr: '1/(2*pi*1e3*2.2e-6)', store: 'B', label: '$X_C = 1/(2\\pi f C)$ into B', unit: 'Ω' },
          { expr: '100+(A-B)*i', store: 'C', label: 'Z = R + (A − B)i into C (rectangular)' },
          { expr: 'C', show: 'polar', label: 'Z in polar form: |Z| and θ' },
          { expr: '10/C', show: 'polar', label: 'I = 10 V ÷ C: 38.2 mA at −67.5°' },
        ],
      },
      {
        type: 'text',
        md:
          '### Power factor\n\n' +
          'The [[power factor]] is $\\cos\\theta$, where θ is the impedance angle — 67.53° above. You can press [[keys:cos 67.53 =]], or use the equivalent $R/|Z|$: [[keys:100 ÷ 261.677 =]]. Both give **0.382**, lagging because the circuit is inductive. ' +
          'For a capacitive circuit the angle is negative, cos θ is the same, and the power factor is called leading.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 12 V (at 0°) source drives Z = 470 + j820 Ω. What is the magnitude of the current, I = V/Z?',
          answer: 12.70,
          unit: 'mA',
          calc: { expr: '12/(470+820i)', show: 'polar', label: '12 ÷ (470 + 820i) as r∠θ' },
          explain: '$|I| = 12/945.1$ ≈ **12.70 mA**, at −60.18°: the current lags the voltage by the impedance angle.',
        },
      },

      /* ---------------------------------------------------------------- parallel */
      {
        type: 'text',
        md:
          '## Parallel impedance\n\n' +
          'Two branches in parallel combine like parallel resistors, but with complex numbers: product over sum, $Z = \\dfrac{Z_1 Z_2}{Z_1 + Z_2}$, or for any number of branches $Z = 1 \\div \\left(\\dfrac{1}{Z_1} + \\dfrac{1}{Z_2} + \\dots\\right)$. ' +
          'Store each branch first, so the formula is all letters. Typed with × and ÷ like this, the keys are the same on both calculators.',
      },
      {
        type: 'keys',
        title: '1 kΩ in parallel with −j1.5 kΩ (a capacitor)',
        caption: 'Z1 = 1 kΩ goes into A and Z2 = −j1.5 kΩ into B. Product over sum gives 832 Ω at −33.69°: smaller than either branch, and partly capacitive.',
        calc: [
          { expr: '1e3', store: 'A', label: '$Z_1$ = 1 kΩ into A', unit: 'Ω' },
          { expr: '-1.5e3*i', store: 'B', label: '$Z_2 = -j1.5$ kΩ into B' },
          { expr: 'A*B/(A+B)', show: 'polar', label: 'Z = A × B ÷ (A + B), as r∠θ' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 2.2 kΩ resistor is in parallel with an inductor of $X_L$ = 3.3 kΩ (so $Z_2 = +j3.3$ kΩ). What is the angle of the combined impedance?',
          answer: 33.69,
          unit: '°',
          calc: [
            { expr: '2.2e3', store: 'A', label: '$Z_1$ into A', unit: 'Ω' },
            { expr: '3.3e3*i', store: 'B', label: '$Z_2 = j3.3$ kΩ into B' },
            { expr: 'A*B/(A+B)', show: 'polar', label: 'A × B ÷ (A + B), as r∠θ' },
          ],
          explain: 'Z = 1.831 kΩ ∠ **33.69°**. In parallel, the larger impedance has the smaller say: the angle is 90° − 56.31°.',
        },
      },

      /* ---------------------------------------------------------------- abs, arg and degrees */
      {
        type: 'text',
        md:
          '## Abs and arg\n\n' +
          '▶r∠θ shows both parts of the polar form. If you want just one of them as an ordinary number, both calculators also have **Abs** (the magnitude) and **arg** (the angle) in complex mode: on the fx-115MS they are SHIFT functions, and on the fx-991EX Abs is a SHIFT function while **Argument** is in the [[key:OPTN]] menu. ' +
          'In the keys below, ▶r∠θ is used because it works the same way on both models.',
      },
      {
        type: 'keys',
        title: 'Magnitude of 1.2 kΩ − j1.6 kΩ',
        unit: 'Ω',
        caption: 'The magnitude is the first part of the polar answer: 2 kΩ. The angle, −53.13°, is the second.',
        calc: { expr: 'abs(1.2e3-1.6e3i)', label: '|1.2 kΩ − j1.6 kΩ|' },
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Keep the angle unit in degrees',
        md:
          'Complex mode uses the same angle setting as the trig keys. In **Rad**, `10∠30` means 30 radians, and the angles that ▶r∠θ shows come out in radians — 0.927 instead of 53.13°. ' +
          'The magnitudes and rectangular answers are not affected, which makes the mistake easy to miss. Check for the **D** before you start.',
      },
      {
        type: 'example',
        title: 'A series RC load on the 230 V, 50 Hz mains',
        problem: 'A 33 Ω resistor in series with a 100 µF capacitor is connected to 230 V at 50 Hz. Find (a) the impedance in polar form, (b) the current and its phase, (c) the power factor.',
        steps: [
          'Complex mode, degrees. $X_C$ = [[keys:1 ÷ ( 2 × SHIFT π × 50 × 100 EXP (−) 6 ) = SHIFT STO A]] → 31.83 Ω.',
          '(a) [[keys:33 − ALPHA A × i = SHIFT STO B]] stores Z = 33 − j31.83 Ω. Then [[keys:ALPHA B SHIFT ▶r∠θ =]] → 45.85, and [[keys:SHIFT Re⇔Im]] → −43.97: **Z ≈ 45.85 Ω ∠ −43.97°**. (fx-991EX: [[key:OPTN]] ▶r∠θ instead of SHIFT ▶r∠θ; the whole answer shows on one line.)',
          '(b) [[keys:230 ÷ ALPHA B SHIFT ▶r∠θ =]] → 5.016, then the angle 43.97: **I ≈ 5.02 A ∠ +43.97°** — the current leads, as it does in a capacitive circuit.',
          '(c) Power factor = cos 43.97° = 33 ÷ 45.85 ≈ **0.720 leading**.',
        ],
        answer: '45.85 Ω ∠ −43.97°; 5.02 A ∠ +43.97°; power factor 0.720 leading.',
      },
      {
        type: 'keypoints',
        items: [
          'Complex mode: [[keys:MODE 2]] (CMPLX) on the fx-115MS, [[key:MENU]] **Complex** on the fx-991EX. Back with MODE 1 or MENU Calculate.',
          'The calculator’s i is the j of electronics: key $R + jX$ as R + X i, and $-jX_C$ as (−) X_C × i. ∠ is SHIFT (−).',
          'Series: Z = R + (X_L − X_C)i. Parallel: A × B ÷ (A + B) with the branches stored. Current: I = V ÷ Z.',
          'fx-115MS answers come one part at a time — real first, SHIFT Re⇔Im for the rest; SHIFT ▶r∠θ before = gives r, then θ. The fx-991EX shows the whole number; OPTN ▶r∠θ for polar.',
          'The magnitude is what a meter reads; a real part on its own is not the answer.',
          'Power factor = cos θ = R/|Z|. Keep the angle unit in degrees throughout.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'How do you enter complex mode?',
        choices: [
          'fx-115MS: MODE 2 · fx-991EX: MENU, then Complex',
          'fx-115MS: SHIFT i · fx-991EX: SHIFT i',
          'fx-115MS: MODE 1 · fx-991EX: MENU, then Calculate',
          'Neither needs a mode: just type i',
        ],
        answer: 0,
        explain: 'CMPLX is mode 2 on the fx-115MS; on the fx-991EX it is the Complex app in the MENU. MODE 1 and Calculate are the ordinary modes you go back to.',
      },
      {
        type: 'tf',
        q: 'When you type 3 + 4i on the calculator, the i stands for the j that electronics books write in $3 + j4$.',
        answer: true,
        explain: 'Both are the square root of −1. Electronics writes j because i is already used for current.',
      },
      {
        type: 'mcq',
        q: 'On the fx-115MS you key 300 + 400i = and the display shows **300.** with the R⇔I indicator. How do you see the 400?',
        choices: ['SHIFT Re⇔Im', 'SHIFT ▶r∠θ', 'ALPHA i', 'RCL i'],
        answer: 0,
        explain: 'Re⇔Im switches between the real and imaginary parts. ▶r∠θ (before =) would give the polar form 500 and 53.13° instead.',
      },
      {
        type: 'numeric',
        q: 'A voltage phasor is 50 V ∠ −30°. Type it with ∠ in complex mode: what is its real (in-phase) part?',
        answer: 43.30,
        unit: 'V',
        calc: { expr: 'polar(50,-30)', label: '50∠(−30)' },
        explain: '50 cos(−30°) = **43.30 V**; the imaginary part is −25 V.',
      },
      {
        type: 'numeric',
        q: 'A series circuit has R = 220 Ω, $X_L$ = 500 Ω and $X_C$ = 200 Ω, fed with 10 V. What current flows?',
        answer: 26.88,
        unit: 'mA',
        calc: { expr: '10/(220+(500-200)*i)', show: 'polar', label: '10 ÷ (220 + (500 − 200)i) as r∠θ' },
        explain: 'Z = 220 + j300 Ω = 372.0 Ω ∠ 53.75°, so |I| = 10/372.0 ≈ **26.88 mA** at −53.75°.',
      },
      {
        type: 'numeric',
        q: 'A 1 kΩ resistor is in parallel with a capacitor whose reactance is also 1 kΩ ($Z_2 = -j1$ kΩ). What is the magnitude of the combination?',
        answer: 707.1,
        unit: 'Ω',
        calc: [
          { expr: '1e3', store: 'A', label: '$Z_1$ into A', unit: 'Ω' },
          { expr: '-1e3*i', store: 'B', label: '$Z_2$ into B' },
          { expr: 'A*B/(A+B)', show: 'polar', label: 'A × B ÷ (A + B), as r∠θ' },
        ],
        explain: 'Z = 500 − j500 Ω = **707.1 Ω** ∠ −45°: equal branches at right angles give $1/\\sqrt{2}$ of either.',
      },
      {
        type: 'order',
        q: 'Put the steps for finding a series circuit’s current I = V/Z in order.',
        items: [
          'Enter complex mode and check the D indicator',
          'Key Z = R + (X_L − X_C)i and store it in C',
          'Key V ÷ ALPHA C',
          'Ask for polar form: SHIFT ▶r∠θ (fx-991EX: OPTN ▶r∠θ)',
          'Press = and read |I|, then its angle',
        ],
        explain: 'Mode and angle unit first; then the impedance, the division and the polar conversion before =.',
      },
      {
        type: 'match',
        q: 'Match each key with its job in complex mode.',
        pairs: [
          ['i (the ENG key)', 'the j of electronics'],
          ['SHIFT (−)', '∠, for typing a magnitude and angle'],
          ['SHIFT Re⇔Im (fx-115MS)', 'switch between real and imaginary part'],
          ['OPTN ▶r∠θ (fx-991EX)', 'show the answer as magnitude and angle'],
          ['MODE 1 / MENU Calculate', 'back to ordinary calculations'],
        ],
        explain: 'i and ∠ type complex numbers; Re⇔Im and ▶r∠θ change how the answer is shown; MODE 1 or Calculate leaves complex mode.',
      },
      {
        type: 'multi',
        q: 'You forget to switch from Rad to Deg before a complex calculation. Which of these are affected? (choose all that apply)',
        choices: [
          'The angle shown after ▶r∠θ',
          'The value of a number typed as 10∠30',
          'The magnitude of 3 + 4i',
          '(3 + 4i) × (1 − 2i) shown in rectangular form',
        ],
        answer: [0, 1],
        explain: 'Only angles change meaning: those you type after ∠ and those the calculator shows in polar form. Magnitudes and rectangular arithmetic are the same in either unit.',
      },
      { type: 'gen', exercise: 'calc-series-impedance' },
      { type: 'gen', exercise: 'calc-ac-current-complex' },
      { type: 'gen', exercise: 'calc-parallel-impedance' },
    ],
  });

  /* ======================================================================= practice */

  /* 1 ─ series RLC (or RL, RC) impedance: magnitude or angle */
  EL.exercise({
    id: 'calc-series-impedance',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Series impedance in complex mode',
    description: 'Work out X_L and X_C, combine them with R as R + (X_L − X_C)i, and read |Z| or its angle.',
    difficulty: 2,
    generate(rng) {
      // draw until the net reactance is comparable with R (0.2 R to 5 R), so the angle is neither ~0° nor ~±90°
      let R, L, Cap, f, XL, XC, tries = 0;
      do {
        R = rng.resistor(47, 4700, 'E12');
        L = rng.pick([1e-3, 2.2e-3, 4.7e-3, 10e-3, 22e-3, 47e-3, 100e-3]);
        Cap = rng.pick([10e-9, 22e-9, 47e-9, 100e-9, 220e-9, 470e-9, 1e-6, 2.2e-6]);
        f = rng.pick([100, 200, 500, 1e3, 2e3, 5e3, 10e3]);
        XL = 2 * Math.PI * f * L;
        XC = 1 / (2 * Math.PI * f * Cap);
      } while ((Math.abs(XL - XC) < 0.2 * R || Math.abs(XL - XC) > 5 * R) && ++tries < 200);
      const z = [R, XL - XC];
      const want = rng.pick(['mag', 'mag', 'angle']);
      const steps = [
        { expr: K`2*pi*${f}*${L}`, store: 'A', label: '$X_L$ into A', unit: 'Ω' },
        { expr: K`1/(2*pi*${f}*${Cap})`, store: 'B', label: '$X_C$ into B', unit: 'Ω' },
        { expr: K`${R}+(A-B)*i`, show: 'polar', label: 'Z = R + (A − B)i, as r∠θ' },
      ];
      const q = 'A series circuit has R = **' + ohm(R) + '**, L = **' + hen(L) + '** and C = **' + far(Cap) + '**, driven at **' + hz(f) + '**. ' +
        (want === 'mag' ? 'What is the magnitude of its impedance |Z|?' : 'What is the angle of its impedance, in degrees (negative if the circuit is capacitive)?');
      return {
        type: 'numeric',
        q,
        answer: want === 'mag' ? Number(mag(z).toPrecision(5)) : Number(deg(z).toPrecision(5)),
        unit: want === 'mag' ? 'Ω' : '°',
        calc: steps,
        hint: 'In complex mode (degrees): store $X_L = 2\\pi f L$ in A and $X_C = 1/(2\\pi f C)$ in B, then key R + (A − B) × i and ask for ▶r∠θ before =.',
        solution: [
          '$X_L$ = ' + ohm(XL) + ' → [[keys:SHIFT STO A]]; $X_C$ = ' + ohm(XC) + ' → [[keys:SHIFT STO B]].',
          '[[keys:' + msNum(C.n(R)) + ' + ( ALPHA A − ALPHA B ) × i SHIFT ▶r∠θ =]] (fx-991EX: [[key:OPTN]] ▶r∠θ, then [[key:=]]).',
          'Z ≈ **' + U.sig(mag(z), 4) + ' Ω ∠ ' + U.sig(deg(z), 4) + '°** (' + (XL > XC ? 'inductive' : 'capacitive') + '). On the fx-115MS, r shows first and [[keys:SHIFT Re⇔Im]] shows θ.',
        ],
      };
    },
  });

  /* 2 ─ current from a voltage and a complex impedance */
  EL.exercise({
    id: 'calc-ac-current-complex',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Current I = V/Z with complex numbers',
    description: 'Divide a source voltage by an impedance given as R ± jX and read the current’s magnitude or phase.',
    difficulty: 2,
    generate(rng) {
      const V = rng.pick([5, 10, 12, 24, 120, 230]);
      const R = rng.resistor(22, 4700, 'E12');
      let X, tries = 0;
      do X = rng.resistor(22, 10000, 'E12'); while ((X < 0.2 * R || X > 5 * R) && ++tries < 200);
      if (rng.bool()) X = -X;
      const z = [R, X];
      const I = V / mag(z);
      const want = rng.pick(['mag', 'mag', 'angle']);
      const mA = I < 1;
      const zs = rect(R, X);
      return {
        type: 'numeric',
        q: 'A **' + V + ' V** source (at 0°) drives Z = **' + rectText(R, X) + '**. ' +
          (want === 'mag' ? 'What is the magnitude of the current' + (mA ? ', in milliamperes?' : ', in amperes?') : 'What is the phase angle of the current, in degrees?'),
        answer: want === 'mag' ? Number((I * (mA ? 1e3 : 1)).toPrecision(5)) : Number((-deg(z)).toPrecision(5)),
        unit: want === 'mag' ? (mA ? 'mA' : 'A') : '°',
        calc: { expr: V + '/(' + zs + ')', show: 'polar', label: 'I = V ÷ Z, as r∠θ' },
        hint: 'In complex mode key V ÷ (R ' + (X < 0 ? '−' : '+') + ' X i) — the brackets matter — and ask for ▶r∠θ before =. The angle of I is minus the angle of Z.',
        solution: [
          'Complex mode, degrees: [[keys:' + V + ' ÷ ( ' + msNum(C.n(R)) + (X < 0 ? ' − ' : ' + ') + msNum(C.n(Math.abs(X))) + ' i ) SHIFT ▶r∠θ =]] (fx-991EX: OPTN ▶r∠θ before =).',
          '|Z| = ' + ohm(mag(z)) + ' at ' + U.sig(deg(z), 4) + '°, so |I| = ' + V + ' ÷ ' + U.sig(mag(z), 4) + '.',
          'I ≈ **' + U.fmt(I, 'A', { notation: 'engineering', digits: 4 }) + ' ∠ ' + U.sig(-deg(z), 4) + '°** — ' + (X > 0 ? 'lagging (inductive load).' : 'leading (capacitive load).'),
        ],
      };
    },
  });

  /* 3 ─ R in parallel with L or C */
  EL.exercise({
    id: 'calc-parallel-impedance',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Parallel impedance: product over sum',
    description: 'Store a resistor and a reactance as complex numbers in A and B, then combine them with A × B ÷ (A + B).',
    difficulty: 3,
    generate(rng) {
      const cap = rng.bool();
      // draw until the reactance is comparable with R (0.2 R to 5 R)
      let R, f, Cap, L, X, tries = 0;
      do {
        R = rng.resistor(100, 10000, 'E12');
        f = rng.pick([100, 500, 1e3, 2e3, 5e3, 10e3]);
        if (cap) { Cap = rng.pick([10e-9, 22e-9, 47e-9, 100e-9, 220e-9, 470e-9, 1e-6]); X = -1 / (2 * Math.PI * f * Cap); }
        else { L = rng.pick([4.7e-3, 10e-3, 22e-3, 47e-3, 100e-3, 220e-3]); X = 2 * Math.PI * f * L; }
      } while ((Math.abs(X) < 0.2 * R || Math.abs(X) > 5 * R) && ++tries < 200);
      const Bstep = cap
        ? { expr: K`-i/(2*pi*${f}*${Cap})`, store: 'B', label: '$Z_2 = -jX_C$ into B' }
        : { expr: K`2*pi*${f}*${L}*i`, store: 'B', label: '$Z_2 = jX_L$ into B' };
      const part = cap ? 'a capacitor C = **' + far(Cap) + '**' : 'an inductor L = **' + hen(L) + '**';
      // product over sum of R and jX
      const den = [R, X];
      const num = [0, R * X];
      const d2 = R * R + X * X;
      const z = [(num[0] * den[0] + num[1] * den[1]) / d2, (num[1] * den[0] - num[0] * den[1]) / d2];
      const want = rng.pick(['mag', 'angle']);
      return {
        type: 'numeric',
        q: 'A resistor R = **' + ohm(R) + '** is in parallel with ' + part + ' at **' + hz(f) + '**. ' +
          (want === 'mag' ? 'What is the magnitude of the combined impedance?' : 'What is the angle of the combined impedance, in degrees?'),
        answer: want === 'mag' ? Number(mag(z).toPrecision(5)) : Number(deg(z).toPrecision(5)),
        unit: want === 'mag' ? 'Ω' : '°',
        calc: [
          { expr: C.n(R), store: 'A', label: '$Z_1 = R$ into A', unit: 'Ω' },
          Bstep,
          { expr: 'A*B/(A+B)', show: 'polar', label: 'Z = A × B ÷ (A + B), as r∠θ' },
        ],
        hint: 'Complex mode, degrees. Store R in A and the reactance as ' + (cap ? '$-jX_C$ (a negative multiple of i)' : '$+jX_L$') + ' in B, then key A × B ÷ (A + B) with ▶r∠θ before =.',
        solution: [
          (cap ? '$X_C$' : '$X_L$') + ' = ' + ohm(Math.abs(X)) + ', so $Z_2$ = ' + (cap ? '−' : '+') + 'j' + ohm(Math.abs(X)) + '.',
          '[[keys:' + msNum(C.n(R)) + ' SHIFT STO A]]; key $Z_2$ (' + (cap ? '[[keys:(−) i ÷ ( 2 × SHIFT π × f × C )]]' : '[[keys:2 × SHIFT π × f × L × i]]') + ') and [[keys:SHIFT STO B]].',
          '[[keys:ALPHA A × ALPHA B ÷ ( ALPHA A + ALPHA B ) SHIFT ▶r∠θ =]] → Z ≈ **' + U.sig(mag(z), 4) + ' Ω ∠ ' + U.sig(deg(z), 4) + '°**.',
        ],
      };
    },
  });

  EL.glossary([
    { term: 'Complex number', category: 'calculator', see: LESSON, aliases: ['complex numbers'], def: 'A number with a real part and an imaginary part, such as 3 + 4i. Electronics writes the imaginary unit as j (because i means current), so an impedance R + jX is a complex number; in complex mode the calculator’s i plays the part of j.' },
  ]);
})();
