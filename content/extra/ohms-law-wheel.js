/* Extra Materials — Lesson: The Ohm's law wheel (ohms-law-wheel), built around the wheel tool
 * (sim-ohms-law-wheel.js). Quiz answers carry calculator keys for the engineering calculator.
 * Figures: built below with EL.extraFigs (figs.js). */
(function () {
'use strict';
const EL = window.EL;
const F = EL.extraFigs;

/* The two formulas as triangles: cover the quantity you want, the other two show the formula. */
function figTriangles() {
  const b = F.start(700, 232, 'Two formula triangles. Ohm’s law: V on top, I and R below, giving V = I × R, I = V / R and R = V / I. Power: P on top, V and I below, giving P = V × I, V = P / I and I = P / V.');
  const C = b.C;
  const panel = (px, title, L, rows) => {
    b.panel(px, 10, 335, 212, title);
    rows.forEach((r, k) => {
      const cx = px + 62 + 105.5 * k;
      b.tri(cx, 52, 96, 80, L, k);
      b.text(cx, 158, 'cover ' + L[k], { sz: 12.5, c: C.muted });
      b.text(cx, 182, r, { sz: 14.5, b: 1 });
    });
  };
  panel(10, 'Ohm’s law', ['V', 'I', 'R'], ['V = I × R', 'I = V / R', 'R = V / I']);
  panel(355, 'Power', ['P', 'V', 'I'], ['P = V × I', 'V = P / I', 'I = P / V']);
  b.text(177.5, 208, 'side by side: multiply · one over the other: divide', { sz: 12, c: C.muted });
  b.text(522.5, 208, 'side by side: multiply · one over the other: divide', { sz: 12, c: C.muted });
  return b.svg();
}

/* All twelve formulas of the wheel, laid out by where they come from. */
function figTwelve() {
  const b = F.start(680, 300, 'The twelve formulas of the wheel in four rows of three. Rows one and two: V = I × R and P = V × I, each rearranged for its other two letters. Rows three and four: the two put together, P = I squared × R and P = V squared / R, each rearranged for its other two letters.');
  const C = b.C;
  const cx = [110, 374, 560];
  const row = (y, fs, c) => {
    b.chip(cx[0], y, 168, 34, fs[0], { c, tc: c, sw: 2 });
    b.arrow(200, y, 284, y, { c: C.muted, w: 1.6, head: 7 });
    b.chip(cx[1], y, 168, 34, fs[1]);
    b.chip(cx[2], y, 168, 34, fs[2]);
  };
  b.text(cx[0], 26, 'the two you start with', { sz: 12.5, c: C.muted });
  b.text((cx[1] + cx[2]) / 2, 26, 'rearranged for the other two letters', { sz: 12.5, c: C.muted });
  row(56, ['V = I × R', 'I = V / R', 'R = V / I'], C.accent);
  row(100, ['P = V × I', 'I = P / V', 'V = P / I'], C.accent);
  b.line(26, 134, 654, 134, { c: C.line, w: 1.2 });
  b.text(26, 160, 'P = V × I with I × R in place of V:', { a: 'l', sz: 12.5, c: C.muted });
  row(186, ['P = I^{2} × R', 'R = P / I^{2}', 'I = √(P / R)'], C.analog);
  b.text(26, 232, 'P = V × I with V / R in place of I:', { a: 'l', sz: 12.5, c: C.muted });
  row(258, ['P = V^{2} / R', 'R = V^{2} / P', 'V = √(P × R)'], C.analog);
  return b.svg();
}

/* The circuit of the worked example: a 60 W lamp on a 120 V outlet. */
function figLamp(given) {
  const b = given
    ? F.start(400, 250, 'A 120 V outlet feeding a 60 W lamp: the current I and the resistance R of the hot filament are to be found')
    : F.start(700, 250, 'A 120 V outlet feeding a 60 W lamp. From the voltage and the power: current 0.5 A and hot resistance 240 Ω; the check 0.5 A × 240 Ω gives 120 V.');
  const C = b.C;
  // circuit
  b.wire([[120, 114], [120, 62], [270, 62], [270, 82]]);
  b.wire([[270, 182], [270, 202], [120, 202], [120, 142]]);
  b.acsrc(120, 128);
  b.res(270, 82, 270, 182);
  b.flow(195, 62, 1, 0);
  b.text(195, 46, given ? 'I = ?' : 'I = 0.5 A', { sz: 13.5, b: 1, c: C.analog });
  b.text(98, 124, 'E = 120 V', { a: 'r', sz: 13.5, b: 1 });
  b.text(98, 142, 'outlet', { a: 'r', sz: 12, c: C.muted });
  b.text(288, 120, '60 W lamp', { a: 'l', sz: 13.5, b: 1 });
  b.text(288, 139, given ? 'R = ?' : 'R = 240 Ω', { a: 'l', sz: 13.5, b: 1, c: C.accent });
  b.text(288, 156, 'hot filament', { a: 'l', sz: 12, c: C.muted });
  if (given) return b.svg();
  // from two known values to the other two
  const x = 410;
  b.text(x, 40, 'you know', { a: 'l', sz: 12.5, c: C.muted });
  b.chip(x + 52, 64, 104, 30, 'E = 120 V');
  b.chip(x + 170, 64, 104, 30, 'P = 60 W');
  b.text(x, 112, 'the wheel gives', { a: 'l', sz: 12.5, c: C.muted });
  b.text(x, 136, 'I = P / E', { a: 'l', sz: 14, b: 1, c: C.analog });
  b.text(x + 88, 136, '= 60 / 120 = 0.5 A', { a: 'l', sz: 14 });
  b.text(x, 162, 'R = E^{2} / P', { a: 'l', sz: 14, b: 1, c: C.accent });
  b.text(x + 88, 162, '= 14,400 / 60 = 240 Ω', { a: 'l', sz: 14 });
  b.text(x, 200, 'check with a third slice', { a: 'l', sz: 12.5, c: C.muted });
  b.text(x, 224, 'E = I × R', { a: 'l', sz: 14, b: 1, c: C.good });
  b.text(x + 88, 224, '= 0.5 × 240 = 120 V', { a: 'l', sz: 14 });
  return b.svg();
}

EL.lesson({
  id: 'ohms-law-wheel',
  subcategory: 'reference-tools',
  title: 'The Ohm’s law wheel',
  summary: 'One chart with the twelve formulas that link voltage, current, resistance and power. Type any two values and it works out the other two.',
  level: 'beginner',
  minutes: 15,
  objectives: [
    'Find the formula you need on the wheel from the two values you know',
    'See how all twelve formulas come from $V = I \\times R$ and $P = V \\times I$',
    'Key a wheel formula into the calculator in one go',
    'Say when the wheel applies, and when a circuit needs impedance instead',
  ],
  references: [
    { book: 'grob', where: 'Chapter 3, Ohm’s Law (3–1 to 3–6 Ohm’s law, 3–9 power formulas)' },
    { book: 'floyd', where: 'Chapter 3, Ohm’s Law, Energy, and Power (3–1 Ohm’s law, 3–3 to 3–4 energy and power)' },
    { book: 'scherz', where: 'Chapter 2, Theory (2.7 Heat and Power, 2.12 Ohm’s Law and Resistors)' },
  ],
  exercises: ['ohms-law-current', 'ohms-law-voltage', 'ohms-law-resistance', 'power-three-forms', 'resistor-wattage-choice'],
  tags: ['Ohm’s law', 'power', 'formula wheel', 'PIER chart', 'reference'],
  blocks: [
    { type: 'text', md:
      'Four quantities describe a resistor, or any other load that behaves like one: **voltage**, **current**, **resistance** and **power**. ' +
      'Know any two of them and you can work out the other two. The Ohm’s law wheel puts the twelve formulas that do it in one chart, so you can find the one you need at a glance.\n\n' +
      'Try it: type two values into the calculator beside the wheel, or click a slice to see what its formula is for. Values can carry a metric prefix: type `20m` for 20 mA or `4.7k` for 4.7 kΩ.' },
    { type: 'sim', id: 'ohms-law-wheel' },
    { type: 'text', md:
      '## How to read the wheel\n\n' +
      'Each colored quarter solves for one quantity, named on the rim and by its letter in the center: **E** for voltage, **I** for current, **R** for resistance and **P** for power. ' +
      'The wheel writes voltage as E, for electromotive force; the rest of this course writes it as V, and the formulas are the same.\n\n' +
      'Each quarter has three slices, one for each pair of the other quantities you might know. Find the quarter for the value you want, then the slice that uses the two values you have.' },
    { type: 'formula', tex: 'V = I \\times R \\qquad P = V \\times I',
      caption: 'Ohm’s law and the power formula. Put one into the other and rearrange, and you get the other ten.' },
    { type: 'figure', svg: figTriangles(),
      caption: 'Each formula is really three. Cover the quantity you want: what is left shows how to get it from the other two. Those are six of the twelve slices (the wheel writes E where these triangles have V).' },
    { type: 'text', md:
      'For example, put $V = I \\times R$ into $P = V \\times I$ and you get $P = I^2 R$. Put $I = V / R$ in instead and you get $P = V^2 / R$. ' +
      'Rearranging those two for R or I gives the slices with squares and square roots.' },
    { type: 'figure', svg: figTwelve(),
      caption: 'All twelve slices and where they come from. The top two rows are the triangles again; the bottom two come from putting Ohm’s law into the power formula, which is why they hold a square or a square root.' },
    { type: 'example', title: 'A 60 W lamp on a 120 V outlet',
      problem: 'An incandescent lamp is rated 60 W at 120 V. How much current does it draw, and what is the resistance of its hot filament?',
      steps: [
        'You know power and voltage, so stay with slices that use P and E. Current quarter: $I = P / E = 60 / 120 = 0.5$ A.',
        'Resistance quarter, again from E and P: $R = E^2 / P = 120^2 / 60 = 14,400 / 60 = 240$ Ω.',
        'Check with a third slice: $E = I \\times R = 0.5 \\times 240 = 120$ V. The numbers agree.',
      ],
      answer: '0.5 A and 240 Ω. A 1500 W heater on the same outlet draws $1500 / 120 = 12.5$ A, most of what a 15 A branch circuit can supply.',
      figure: { svg: figLamp(true), caption: 'Two of the four quantities are known: the voltage and the power.' },
      solved: { svg: figLamp(),
        caption: 'The example as a circuit. Two values were given, and one slice for each unknown turned them straight into the other two; a third slice checks the pair.' } },
    { type: 'keys', calc: 'sqrt(50*8)', unit: 'V',
      title: 'On the calculator: an 8 Ω speaker driven with 50 W, $E = \\sqrt{P \\times R}$',
      caption: 'Key the whole formula in one go, so nothing is rounded along the way.' },
    { type: 'callout', kind: 'tip', title: 'Which slice?', md:
      'Use the slice whose two inputs you already have, rather than working out a third value first and feeding it back in. ' +
      'Fewer steps means fewer chances to slip, and no rounded middle result.' },
    { type: 'callout', kind: 'note', title: 'Where the wheel applies', md:
      'The wheel is for resistance: resistors, heaters, lamps and wires, at DC or with the RMS values of an AC voltage and current. ' +
      'Capacitors and inductors in AC circuits need impedance and phase instead (see [Phasors, complex numbers and impedance](#lesson-phasors-impedance)), and their power needs a power factor.' },
  ],
  quiz: [
    { type: 'mcq',
      q: 'You know the voltage across a resistor and its resistance. Which slice gives the power it turns into heat?',
      choices: ['$P = \\frac{E^2}{R}$', '$P = I^2 \\times R$', '$P = E \\times I$', '$P = \\frac{R}{E^2}$'],
      answer: 0,
      explain: 'Pick the slice whose two inputs you know: E and R. The other two power slices need the current, which you would have to work out first. $\\frac{R}{E^2}$ is not on the wheel at all.' },
    { type: 'numeric',
      q: 'An 8 Ω speaker is driven with 50 W. What voltage is across its terminals?',
      answer: 20, unit: 'V', tolerance: 0.01, calc: 'sqrt(50*8)',
      explain: 'Voltage quarter, slice from power and resistance: $E = \\sqrt{P \\times R} = \\sqrt{50 \\times 8} = \\sqrt{400} = 20$ V.' },
    { type: 'numeric',
      q: 'A 470 Ω resistor is rated for 0.25 W. What is the most current it can carry?',
      answer: 23.06, unit: 'mA', tolerance: 0.01, calc: 'sqrt(0.25/470)',
      explain: 'Current quarter, slice from power and resistance: $I = \\sqrt{P / R} = \\sqrt{0.25 / 470} = 0.02306$ A, which is 23.06 mA.' },
    { type: 'numeric',
      q: 'A heater is rated 1500 W at 120 V. What is the resistance of its element when hot?',
      answer: 9.6, unit: 'Ω', tolerance: 0.01, calc: '120^2/1500',
      explain: 'Resistance quarter, slice from voltage and power: $R = E^2 / P = 14,400 / 1500 = 9.6$ Ω.' },
    { type: 'numeric',
      q: 'A series resistor has to drop 7 V while 15 mA flows through it. What resistance do you need?',
      answer: 466.7, unit: 'Ω', tolerance: 0.01, calc: '7/15e-3',
      explain: 'Resistance quarter, slice from voltage and current: $R = E / I = 7 / 0.015 = 466.7$ Ω. In practice you would pick the next standard value, 470 Ω.' },
    { type: 'mcq',
      q: 'The current through a resistor doubles. What happens to the power it dissipates?',
      choices: ['It doubles', 'It becomes four times as large', 'It stays the same', 'It halves'],
      answer: 1,
      explain: '$P = I^2 \\times R$: the current is squared, so twice the current gives $2^2 = 4$ times the power.' },
  ],
});

EL.glossary([
  { term: 'Ohm’s law wheel', category: 'calculator', see: 'ohms-law-wheel', aliases: ['Ohms law wheel', 'PIER chart', 'Ohm’s law pie chart', 'formula wheel'],
    def: 'A circular chart of the twelve formulas that link voltage, current, resistance and power. Each quarter solves for one quantity, and each of its three slices uses a different pair of the others.' },
]);
})();
