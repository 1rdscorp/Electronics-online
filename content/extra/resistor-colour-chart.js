/* Extra Materials — Lesson: The resistor colour code chart (resistor-colour-chart), built around the
 * chart tool (sim-resistor-colour-chart.js). */
EL.lesson({
  id: 'resistor-colour-chart',
  subcategory: 'reference-tools',
  title: 'The resistor colour code chart',
  summary: 'A colour code calculator for 4- and 5-band resistors with the whole chart in view. Read a resistor’s value, tolerance, E-series and RKM code, or type a value to see its bands.',
  level: 'beginner',
  minutes: 15,
  objectives: [
    'Read a 4- or 5-band resistor from the right end',
    'Work out the range a resistor’s tolerance allows',
    'Use the E-series to catch a misread band',
    'Read and write RKM codes such as 4K7J and 2R2F',
  ],
  references: [
    { book: 'grob', where: 'Chapter 2, Resistors (2–1 to 2–6)' },
    { book: 'floyd', where: 'Chapter 2, Voltage, Current, and Resistance (2–5 Resistance, including the colour code)' },
    { book: 'scherz', where: 'Chapter 3, Basic Electronic Circuit Components (3.5.3 Reading Resistor Labels)' },
  ],
  exercises: ['color-code-decode'],
  tags: ['resistor', 'colour code', 'color code', 'E-series', 'RKM code', 'tolerance', 'reference'],
  blocks: [
    { type: 'text', md:
      'Most through-hole resistors are too small to print a value on, so it is painted on as coloured bands. ' +
      'This chart decodes them both ways: pick the colours to read the value, or type a value to see which colours it needs.\n\n' +
      'Try it: click a colour in each column, or click a band on the drawing to step it through its colours.' },
    { type: 'sim', id: 'resistor-colour-chart' },
    { type: 'text', md:
      '## Reading the bands\n\n' +
      'Hold the resistor so the bands that sit close together are on the left. The first bands are the **digits** (two on a 4-band resistor, three on a 5-band one), ' +
      'the next is the **multiplier**, the power of ten to multiply the digits by, and the band standing apart on the right is the **tolerance**.\n\n' +
      'Yellow, violet, red, gold is 4, 7, then ×100: $47 \\times 100 = 4700$ Ω, or 4.7 kΩ, within ±5 %. ' +
      'Gold and silver as a multiplier divide instead: gold is ×0.1 and silver ×0.01, so green, blue, gold, gold is 5.6 Ω.\n\n' +
      'Four bands usually mean a carbon film resistor of ±5 % or ±10 %, often with a beige body; five bands mean a precision metal film resistor of ±1 % or better, often blue.' },
    { type: 'text', md:
      '## The details panel\n\n' +
      '- **Range** is the lowest and highest resistance the tolerance allows. A 4.7 kΩ ±5 % resistor can measure anywhere from 4.465 kΩ to 4.935 kΩ and still be good.\n' +
      '- **Series** names the standard set of preferred values the value belongs to: E6, E12 and E24 for everyday parts, E48 to E192 for precision ones. ' +
      'Resistors are only made in these values, so a reading in none of them, marked *Not standard*, almost always means a misread band, or reading from the wrong end. Brown, red and orange are the easiest to confuse.\n' +
      '- **RKM code** is how values are printed on diagrams and on parts too small for bands: the unit letter R, K or M stands in for the decimal point, and a last letter gives the tolerance. ' +
      '4K7J is 4.7 kΩ ±5 %, 2R2F is 2.2 Ω ±1 %, and 470R is 470 Ω.' },
    { type: 'callout', kind: 'note', title: 'Two charts for grey', md:
      'This chart follows the current standard, IEC 60062:2016, where a grey tolerance band means ±0.01 %, orange ±0.05 % and yellow ±0.02 %. ' +
      'Many older charts, and the [Resistance and resistors](#lesson-resistance-and-resistors) lesson, give grey as ±0.05 %. Grey, orange and yellow tolerance bands are only found on precision parts, so check the datasheet when you meet one.' },
    { type: 'callout', kind: 'tip', title: 'Check with a meter', md:
      'Colours fade and look different under warm light. When a reading matters, or the chart says *Not standard*, measure the resistor out of circuit with a multimeter on its ohms range.' },
  ],
  quiz: [
    { type: 'mcq',
      q: 'A 4-band resistor reads yellow, violet, red, gold. What is it?',
      choices: ['4.7 kΩ ±5 %', '47 kΩ ±5 %', '472 Ω ±5 %', '4.7 kΩ ±10 %'],
      answer: 0,
      explain: 'Yellow 4 and violet 7 give 47; red multiplies by 100, so 4700 Ω = 4.7 kΩ. Gold is ±5 %. Red is a multiplier here, not a third digit: a 4-band resistor has only two digits.' },
    { type: 'mcq',
      q: 'A 5-band resistor reads brown, black, black, red, brown. What is it?',
      choices: ['10 kΩ ±1 %', '1 kΩ ±1 %', '100 kΩ ±1 %', '10 kΩ ±2 %'],
      answer: 0,
      explain: 'Three digits: brown 1, black 0, black 0 make 100. Red multiplies by 100: 10 000 Ω = 10 kΩ. Brown in the tolerance place is ±1 %.' },
    { type: 'numeric',
      q: 'A resistor is marked 4.7 kΩ ±5 %. What is the highest resistance it can measure and still be within tolerance?',
      answer: 4935, unit: 'Ω', tolerance: 0.002, calc: '4.7e3*1.05',
      explain: '5 % of 4700 Ω is 235 Ω, so the most it can be is 4700 × 1.05 = 4935 Ω, or 4.935 kΩ.' },
    { type: 'mcq',
      q: 'What is the RKM code of a 2.2 Ω ±5 % resistor?',
      choices: ['2R2J', '2K2J', '22RJ', '2R2K'],
      answer: 0,
      explain: 'R marks the decimal point for ohms, so 2.2 Ω is 2R2. J is the letter for ±5 % (K would be ±10 %, and 2K2 would be 2.2 kΩ).' },
    { type: 'mcq',
      q: 'You read a 4-band resistor as 4.8 kΩ and the chart marks it *Not standard*. What is the most likely explanation?',
      choices: [
        'A band was misread, or the resistor was read from the wrong end',
        'It is a precision resistor from the E192 series',
        'Its tolerance is ±20 %',
        'It is a metal film resistor',
      ],
      answer: 0,
      explain: '48 is in none of the E-series, and resistors are only made in those values. A real 4-band part near 4.8 kΩ would be 4.7 kΩ (yellow, violet) — so look again at the second band.' },
  ],
});

EL.glossary([
  { term: 'RKM code', category: 'calculator', see: 'resistor-colour-chart', aliases: ['R notation', 'letter and digit code', 'IEC 60062 code'],
    def: 'A way of printing a resistor’s value in which a letter stands in for the decimal point — R for ohms, K for kilohms, M for megohms — and a last letter gives the tolerance. 4K7J is 4.7 kΩ ±5 %, 2R2F is 2.2 Ω ±1 %.' },
]);
