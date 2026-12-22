/* Extra Materials — Lesson: The resistor color code chart (resistor-color-chart), built around the
 * chart tool (sim-resistor-colour-chart.js). */
EL.lesson({
  id: 'resistor-colour-chart',
  subcategory: 'reference-tools',
  title: 'The resistor color code chart',
  summary: 'A color code calculator for 3-, 4-, 5- and 6-band resistors with the whole chart in view. Read a resistor’s value, tolerance, E-series, RKM code and temperature coefficient, or type a value to see its bands.',
  level: 'beginner',
  minutes: 15,
  objectives: [
    'Read a 3-, 4-, 5- or 6-band resistor, starting from the correct end',
    'Work out the range a resistor’s tolerance allows',
    'Use the E-series to catch a misread band',
    'Read and write RKM codes such as 4K7J and 2R2F',
  ],
  references: [
    { book: 'grob', where: 'Chapter 2, Resistors (2–1 to 2–6)' },
    { book: 'floyd', where: 'Chapter 2, Voltage, Current, and Resistance (2–5 Resistance, including the color code)' },
    { book: 'scherz', where: 'Chapter 3, Basic Electronic Circuit Components (3.5.3 Reading Resistor Labels)' },
  ],
  exercises: ['color-code-decode'],
  tags: ['resistor', 'color code', 'colour', 'tempco', 'zero-ohm link', 'E-series', 'RKM code', 'tolerance', 'reference'],
  blocks: [
    { type: 'text', md:
      'Most through-hole resistors are too small to print a value on, so it is painted on as colored bands. ' +
      'This chart decodes them both ways: pick the colors to read the value, or type a value to see which colors it needs.\n\n' +
      'Try it: click a color in each column, or click a band on the drawing to step it through its colors.' },
    { type: 'sim', id: 'resistor-colour-chart' },
    { type: 'text', md:
      '## Reading the bands\n\n' +
      'Hold the resistor so the bands that sit close together are on the left. The first bands are the **digits** (two on a 3- or 4-band resistor, three on a 5- or 6-band one), ' +
      'the next is the **multiplier**, the power of ten to multiply the digits by, and the band standing apart on the right is the **tolerance**.\n\n' +
      'Yellow, violet, red, gold is 4, 7, then ×100: $47 \\times 100 = 4700$ Ω, or 4.7 kΩ, within ±5 %. ' +
      'Gold and silver as a multiplier divide instead: gold is ×0.1 and silver ×0.01, so green, blue, gold, gold is 5.6 Ω.\n\n' +
      'Four bands usually mean a carbon film resistor of ±5 % or ±10 %, often with a beige body; five bands mean a precision metal film resistor of ±1 % or better, often blue.\n\n' +
      '### Three bands, six bands and one band\n\n' +
      '- **Three bands** are two digits and a multiplier with no tolerance band at all. No band means ±20 %. You will meet these on old equipment.\n' +
      '- **Six bands** are a 5-band code with one more band after the tolerance: the **temperature coefficient**, in parts per million per kelvin (ppm/K). ' +
      'It says how far the resistance drifts as the part warms up. Brown is 100 ppm/K, red 50, orange 15, yellow 25, blue 10 and violet 5. ' +
      'A 10 kΩ resistor at 100 ppm/K changes by 0.01 % for each degree, which is 1 Ω per °C, so 30 °C of warming moves it by 30 Ω.\n' +
      '- **One black band** on its own is a **zero-ohm link**: a wire jumper in a resistor body, used so that the machine that places resistors can place jumpers too. It has no value to read.\n\n' +
      'If the first band you read would be black, gold or silver, you are holding the resistor the wrong way around: none of them can be a first digit. ' +
      'When both ends look possible, read it both ways. Usually only one reading is a standard value.' },
    { type: 'text', md:
      '## The details panel\n\n' +
      '- **Range** is the lowest and highest resistance the tolerance allows. A 4.7 kΩ ±5 % resistor can measure anywhere from 4.465 kΩ to 4.935 kΩ and still be good.\n' +
      '- **Series** names the standard set of preferred values the value belongs to: E6, E12 and E24 for everyday parts, E48 to E192 for precision ones. ' +
      'Resistors are only made in these values, so a reading in none of them, marked *Not standard*, almost always means a misread band, or reading from the wrong end. The chart then lists the nearest standard values. Brown, red and orange are the easiest to confuse.\n' +
      '- **RKM code** is how values are printed on diagrams and on parts too small for bands: the unit letter R, K or M stands in for the decimal point, and a last letter gives the tolerance. ' +
      '4K7J is 4.7 kΩ ±5 %, 2R2F is 2.2 Ω ±1 %, and 470R is 470 Ω.\n' +
      '- **Tempco** appears for 6-band resistors: the temperature coefficient from the last band.' },
    { type: 'callout', kind: 'note', title: 'Two charts for gray', md:
      'This chart follows the current standard, IEC 60062:2016, where a gray tolerance band means ±0.01 %, orange ±0.05 % and yellow ±0.02 %. ' +
      'Many older charts, and the [Resistance and resistors](#lesson-resistance-and-resistors) lesson, give gray as ±0.05 %. Gray, orange and yellow tolerance bands are only found on precision parts, so check the datasheet when you meet one.' },
    { type: 'callout', kind: 'tip', title: 'Check with a meter', md:
      'Colors fade and look different under warm light. When a reading matters, or the chart says *Not standard*, measure the resistor out of circuit with a multimeter on its ohms range.' },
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
      explain: 'Three digits: brown 1, black 0, black 0 make 100. Red multiplies by 100: 10,000 Ω = 10 kΩ. Brown in the tolerance place is ±1 %.' },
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
