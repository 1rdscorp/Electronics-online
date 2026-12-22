/* Calculator Skills — Lesson: Complex numbers for AC circuits (calc-complex): j, impedance, current and
 * polar results on the engineering calculator; with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-circuits';
  const LESSON = 'calc-complex';
  const X = EL.calc.expr;
  const eng = (v, unit, d) => U.fmt(v, unit, { notation: 'engineering', digits: d || 3 });
  const F = EL.calcFigs;

  /* axes of a complex plane with the origin at (ox, oy); the arms are given in pixels */
  function axes(b, ox, oy, right, up, down, left) {
    const C = b.C;
    b.arrow(ox - (left || 10), oy, ox + right, oy, { c: C.muted, w: 1.4, head: 7 });
    b.arrow(ox, oy + (down || 10), ox, oy - up, { c: C.muted, w: 1.4, head: 7 });
  }

  /* Where R, L and C point on the complex plane, and the series RC of the first example. */
  function planeSvg() {
    const b = F.start(720, 312, 'Two drawings of the complex plane. First: a resistor points along the real axis, an inductor straight up as plus j X L and a capacitor straight down as minus j X C. Second: the series RC example, 1 kilohm to the right then 1.59 kilohms down, giving an impedance of 1.88 kilohms at minus 57.86 degrees');
    const C = b.C;
    b.panel(8, 8, 322, 296, 'Three parts, three directions');
    let ox = 96, oy = 170;
    axes(b, ox, oy, 214, 116, 116, 40);
    b.text(ox + 214, oy + 20, 'real', { a: 'r', sz: 12, c: C.muted });
    b.text(ox - 8, oy - 104, 'imaginary', { a: 'r', sz: 12, c: C.muted });
    b.arrow(ox, oy, ox + 120, oy, { c: C.ink, w: 3, head: 10 });
    b.text(ox + 66, oy - 12, 'resistor: R', { sz: 13.5, b: 1 });
    b.arrow(ox, oy, ox, oy - 84, { c: C.analog, w: 3, head: 10 });
    b.text(ox + 12, oy - 58, 'inductor: +jX_L', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.arrow(ox, oy, ox, oy + 84, { c: C.field, w: 3, head: 10 });
    b.text(ox + 12, oy + 66, 'capacitor: −jX_C', { a: 'l', sz: 13.5, b: 1, c: C.field });

    b.panel(340, 8, 372, 296, 'The series RC of the example');
    ox = 440; oy = 78;
    const sc = 0.1, R = 1000, XC = 1 / (2 * Math.PI * 1e3 * 100e-9);
    const tx = ox + R * sc, ty = oy + XC * sc;
    axes(b, ox, oy, 250, 26, 196);
    b.text(ox + 250, oy + 19, 'real', { a: 'r', sz: 12, c: C.muted });
    b.text(ox - 8, oy + 190, 'imaginary', { a: 'r', sz: 12, c: C.muted });
    b.line(ox, oy, tx, oy, { c: C.ink, w: 3 });
    b.line(tx, oy, tx, ty, { c: C.field, w: 3 });
    b.arrow(ox, oy, tx, ty, { c: C.accent, w: 2.6, head: 10 });
    b.ang(ox, oy, 46, 0, (-Math.atan2(XC, R) * 180) / Math.PI, { c: C.accent });
    b.text(tx - 6, oy + 36, '−57.86°', { a: 'r', sz: 13, b: 1, c: C.accent });
    b.text((ox + tx) / 2, oy - 11, 'R = 1 kΩ', { sz: 13.5, b: 1 });
    b.text(tx + 12, (oy + ty) / 2 + 2, '−jX_C', { a: 'l', sz: 13.5, b: 1, c: C.field });
    b.text(tx + 12, (oy + ty) / 2 + 21, '= −j1.59 kΩ', { a: 'l', sz: 13.5, b: 1, c: C.field });
    b.text(tx + 16, ty + 22, 'Z = 1 k − j1.59 k', { sz: 13.5, b: 1, c: C.accent });
    b.text(tx + 16, ty + 41, '= 1.88 kΩ ∠ −57.86°', { sz: 13.5, b: 1, c: C.accent });
    return b.svg();
  }

  /* The current of the example against the source voltage: as phasors and as waveforms. */
  function currentSvg() {
    const b = F.start(720, 292, 'The 10 volt source and the current of 5.32 milliamps drawn as phasors, with the current 57.8 degrees ahead of the voltage and parts of 2.834 and j 4.507 milliamps. Beside them the two sine waves at 1 kilohertz: the current peaks 0.161 milliseconds before the voltage');
    const C = b.C;
    const th = (Math.atan2(1590, 1000) * 180) / Math.PI; // the angle of 10 / (1 k − j1.59 k)
    b.panel(8, 8, 298, 276, 'As phasors');
    const ox = 58, oy = 226, L = 176;
    axes(b, ox, oy, 236, 180);
    const tip = b.pt(ox, oy, L, th);
    b.line(tip[0], tip[1], tip[0], oy, { c: C.accent, w: 1.4, dash: '4 4' });
    b.line(tip[0], tip[1], ox, tip[1], { c: C.accent, w: 1.4, dash: '4 4' });
    b.arrow(ox, oy, ox + 200, oy, { c: C.ink, w: 3, head: 10 });
    b.text(ox + 200, oy - 12, 'V = 10 V', { a: 'r', sz: 13.5, b: 1 });
    b.arrow(ox, oy, tip[0], tip[1], { c: C.accent, w: 3, head: 10 });
    b.ang(ox, oy, 44, 0, th, { c: C.accent });
    b.text(ox + 50, oy - 16, '57.8°', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(tip[0] + 12, tip[1] + 22, 'I = 5.32 mA', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(tip[0] + 12, tip[1] + 40, 'at +57.8°', { a: 'l', sz: 13, c: C.accent });
    b.text(tip[0], oy + 20, '2.834 mA', { sz: 12.5, c: C.accent });
    b.text(ox + 6, tip[1] - 7, 'j4.507 mA', { a: 'l', sz: 12.5, c: C.accent });

    b.panel(316, 8, 396, 276, 'As waveforms at 1 kHz');
    const P = b.plot({ x: 352, y: 76, w: 336, h: 150, x0: 0, x1: 1.5, y0: -1.25, y1: 1.4 });
    P.xticks([0, 0.5, 1, 1.5], (t) => t + ' ms', { grid: true });
    b.line(P.X(0), P.Y(0), P.X(1.5), P.Y(0), { c: C.muted, w: 1.2 });
    b.line(P.X(0), P.Y(-1.25), P.X(1.5), P.Y(-1.25), { c: C.ink, w: 1.6 });
    b.line(P.X(0), P.Y(-1.25), P.X(0), P.Y(1.4), { c: C.ink, w: 1.6 });
    const w = 2 * Math.PI;
    const ph = (th * Math.PI) / 180;
    P.curve((t) => Math.sin(w * t), 0, 1.5, { c: C.ink, w: 2.2 });
    P.curve((t) => Math.sin(w * t + ph), 0, 1.5, { c: C.accent, w: 2.4 });
    const tI = 0.25 - th / 360, tV = 0.25;
    b.line(P.X(tI), P.Y(1), P.X(tI), 62, { c: C.accent, w: 1.2, dash: '3 3' });
    b.line(P.X(tV), P.Y(1), P.X(tV), 62, { c: C.ink, w: 1.2, dash: '3 3' });
    b.arrow(P.X(tI), 66, P.X(tV), 66, { c: C.accent, w: 1.6, head: 6, both: true });
    b.text(P.X(tV) + 8, 62, 'the current peaks 0.161 ms (57.8°) earlier', { a: 'l', sz: 12.5, b: 1, c: C.accent });
    b.text(P.X(1.25) + 3, P.Y(1) - 6, 'v', { sz: 14, b: 1 });
    b.text(P.X(1 + tI), P.Y(1) - 6, 'i', { sz: 14, b: 1, c: C.accent });
    b.text(P.X(0.75), 268, 'time', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* 470 + j680 on the plane: |x| reads the length of the arrow, arg its angle. */
  function rlImpedanceSvg() {
    const b = F.start(660, 312, 'The impedance 470 plus j 680 ohms as an arrow on the complex plane: 470 ohms along the real axis and 680 ohms up. Its length is 826.6 ohms and its angle from the real axis is 55.35 degrees');
    const C = b.C;
    const ox = 96, oy = 262, sc = 0.3;
    const tx = ox + 470 * sc, ty = oy - 680 * sc;
    axes(b, ox, oy, 250, 232);
    b.text(ox + 250, oy + 20, 'real', { a: 'r', sz: 12, c: C.muted });
    b.text(ox - 8, oy - 222, 'imaginary', { a: 'r', sz: 12, c: C.muted });
    b.poly([[ox, oy], [tx, oy], [tx, ty]], { fill: C.accent, op: 0.07 });
    b.line(ox, oy, tx, oy, { c: C.ink, w: 3 });
    b.line(tx, oy, tx, ty, { c: C.analog, w: 3 });
    b.arrow(ox, oy, tx, ty, { c: C.accent, w: 2.6, head: 10 });
    b.ang(ox, oy, 46, 0, (Math.atan2(680, 470) * 180) / Math.PI, { c: C.accent });
    b.text(ox + 54, oy - 14, '55.35°', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text((ox + tx) / 2, oy + 22, 'R = 470 Ω', { sz: 13.5, b: 1 });
    b.text(tx + 12, (oy + ty) / 2 + 5, '+j680 Ω', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.text((ox + tx) / 2 - 2, (oy + ty) / 2 - 22, 'Z', { a: 'r', sz: 15, b: 1, c: C.accent });
    const xt = 370;
    b.text(xt, 96, 'The length of the arrow, with |x|', { a: 'l', sz: 12.5, c: C.muted });
    b.text(xt, 120, '|Z| = √(470^{2} + 680^{2})', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(xt, 142, '= 826.6 Ω', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(xt, 186, 'Its angle from the real axis, with arg', { a: 'l', sz: 12.5, c: C.muted });
    b.text(xt, 210, 'θ = tan^{−1}(680 / 470)', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(xt, 232, '= 55.35°', { a: 'l', sz: 14, b: 1, c: C.accent });
    return b.svg();
  }

  /* 1 kΩ in parallel with j2.2 kΩ: the circuit, and the three impedances as arrows. */
  function parallelZSvg() {
    const b = F.start(720, 300, 'A 1 kilohm resistor in parallel with an inductive reactance of 2.2 kilohms. On the complex plane the resistor is an arrow of 1 kilohm along the real axis, the inductor an arrow of 2.2 kilohms straight up, and the parallel result a shorter arrow to 828.8 plus j 376.7 ohms: 910.4 ohms at 24.44 degrees');
    const C = b.C;
    b.panel(8, 8, 262, 284, 'Two branches');
    const yT = 76, yB = 232, xR = 126, xL = 214;
    b.wire([[40, yT], [xL, yT]]);
    b.wire([[40, yB], [xL, yB]]);
    b.term(36, yT);
    b.term(36, yB);
    b.res(xR, yT, xR, yB, { len: 56, w: 2.4 });
    b.coil(xL, yT, xL, yB, { len: 60, c: C.analog });
    b.dot(xR, yT);
    b.dot(xR, yB);
    b.text(xR - 16, 150, 'R', { a: 'r', sz: 14.5, b: 1 });
    b.text(xR - 16, 168, '1 kΩ', { a: 'r', sz: 12.5, c: C.muted });
    b.text(xL - 16, 150, 'X_L', { a: 'r', sz: 14.5, b: 1, c: C.analog });
    b.text(xL - 16, 168, '2.2 kΩ', { a: 'r', sz: 12.5, c: C.muted });

    b.panel(280, 8, 432, 284, 'The three impedances as arrows');
    const ox = 336, oy = 248, sc = 0.088;
    axes(b, ox, oy, 180, 204);
    b.text(ox + 180, oy + 20, 'real', { a: 'r', sz: 12, c: C.muted });
    b.arrow(ox, oy, ox + 1000 * sc, oy, { c: C.ink, w: 3, head: 10 });
    b.text(ox + 500 * sc, oy + 22, '1 kΩ', { sz: 13.5, b: 1 });
    b.arrow(ox, oy, ox, oy - 2200 * sc, { c: C.analog, w: 3, head: 10 });
    b.text(ox + 12, oy - 2200 * sc + 22, 'j2.2 kΩ', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    const re = (1000 * 2200 * 2200) / (1000 * 1000 + 2200 * 2200), im = (1000 * 1000 * 2200) / (1000 * 1000 + 2200 * 2200);
    const tx = ox + re * sc, ty = oy - im * sc;
    b.ang(ox, oy, 40, 0, (Math.atan2(im, re) * 180) / Math.PI, { c: C.accent });
    b.arrow(ox, oy, tx, ty, { c: C.accent, w: 3, head: 10 });
    b.line(tx + 6, ty - 6, 466, 158, { c: C.accent, w: 1.2, dash: '3 3' });
    const xt = 472;
    b.text(xt, 124, 'The pair in parallel', { a: 'l', sz: 12.5, c: C.muted });
    b.text(xt, 147, '1 k ∥ j2.2 k', { a: 'l', sz: 14, mono: true, raw: true });
    b.text(xt, 170, '= 828.8 + j376.7 Ω', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(xt, 192, '= 910.4 Ω ∠ 24.44°', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(xt, 226, 'shorter than either branch,', { a: 'l', sz: 12.5, c: C.muted });
    b.text(xt, 243, 'at an angle between 0° and 90°', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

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
      { type: 'figure', svg: planeSvg(),
        caption: 'Resistance lies along the real axis. Reactance stands at right angles to it: upward for an inductor, downward for a capacitor. The impedance of the example is the arrow from the start of R to the end of $X_C$: 1 k across and 1.59 k down, which is the same as 1.88 kΩ at −57.86°.' },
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
      { type: 'figure', svg: currentSvg(),
        caption: 'The current of the example against its voltage. As phasors, the current arrow is turned 57.8° ahead of the voltage arrow. As waveforms, that is a current that reaches its peak 0.161 ms before the voltage does. The two arrows have different units, so only their directions can be compared.' },
      { type: 'text', md:
        '## Size and angle on their own\n\n' +
        'Often you need only one number: how many ohms, or how many degrees. [[key:|x|]] gives the magnitude of a complex value and [[keys:SHIFT arg]] its angle. Put the whole impedance inside the parentheses.' },
      { type: 'keys',
        title: 'Magnitude and phase of an RL impedance',
        caption: '470 Ω in series with an inductive reactance of 680 Ω.',
        calc: [{ expr: 'abs(470+680i)', label: '$|Z|$', unit: 'Ω' }, { expr: 'arg(470+680i)', label: 'Phase angle in degrees', eng: false }] },
      { type: 'figure', svg: rlImpedanceSvg(),
        caption: '|x| and arg read the two polar numbers off the same arrow: its length, 826.6 Ω, and its angle from the real axis, 55.35°.' },
      { type: 'text', md:
        '## Parallel branches\n\n' +
        'The [[key:∥]] key works on complex values exactly as it does on resistors, which saves the "product over sum" formula. Put a branch that has more than one term in parentheses.' },
      { type: 'keys',
        title: 'A resistor in parallel with an inductor',
        caption: '1 kΩ in parallel with an inductive reactance of 2.2 kΩ.',
        unit: 'Ω',
        calc: 'par(1e3,2.2e3i)' },
      { type: 'figure', svg: parallelZSvg(),
        caption: 'The parallel pair as arrows. The result is shorter than either branch, as it is for two resistors in parallel, and its angle lies between the 0° of the resistor and the 90° of the inductor.' },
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
