/* Extra Materials — Lesson: The resistor color code chart (resistor-colour-chart), built around the
 * chart tool (sim-resistor-colour-chart.js). Figures: built below with EL.extraFigs (figs.js). */
(function () {
'use strict';
const EL = window.EL;
const F = EL.extraFigs;

/* The same 4.7 kΩ as a 4-, 5- and 6-band resistor, with every band labeled by its role. */
function figBands() {
  const b = F.start(720, 396, 'Three resistors of 4.7 kΩ. Four bands: yellow, violet, red, gold: digits 4 and 7, multiplier ×100, tolerance ±5 %. Five bands: yellow, violet, black, brown, brown: digits 4, 7, 0, multiplier ×10, tolerance ±1 %. Six bands: the same five and a red band, a temperature coefficient of 50 ppm/K.');
  const C = b.C;
  const role = { d: C.accent, m: C.analog, t: C.good, k: C.field };
  b.arrow(190, 22, 300, 22, { c: C.muted, w: 1.6, head: 7 });
  b.text(310, 26, 'read from the end where the bands sit close together', { a: 'l', sz: 12.5, c: C.muted });
  const rows = [
    { name: '4 bands', sub: 'usually carbon film', body: F.BODY.carbon, bands: ['yellow', 'violet', 'red', 'gold'], pos: [0.11, 0.3, 0.46, 0.88],
      val: ['4', '7', '×100', '±5 %'], roles: 'ddmt', sum: '47 × 100 Ω', res: '= 4.7 kΩ ±5 %' },
    { name: '5 bands', sub: 'usually metal film', body: F.BODY.metal, bands: ['yellow', 'violet', 'black', 'brown', 'brown'], pos: [0.11, 0.29, 0.41, 0.53, 0.88],
      val: ['4', '7', '0', '×10', '±1 %'], roles: 'dddmt', sum: '470 × 10 Ω', res: '= 4.7 kΩ ±1 %' },
    { name: '6 bands', sub: '5 bands and a tempco', body: F.BODY.metal, bands: ['yellow', 'violet', 'black', 'brown', 'brown', 'red'], pos: [0.11, 0.28, 0.39, 0.5, 0.67, 0.88],
      val: ['4', '7', '0', '×10', '±1 %', '50'], roles: 'dddmtk', sum: '470 × 10 Ω', res: '= 4.7 kΩ ±1 %', extra: '50 ppm/K: 0.005 % per degree' },
  ];
  rows.forEach((r, k) => {
    const cy = 86 + 118 * k;
    b.text(22, cy - 2, r.name, { a: 'l', sz: 14.5, b: 1 });
    b.text(22, cy + 16, r.sub, { a: 'l', sz: 12, c: C.muted });
    const R = b.resistor(190, cy, 240, r.bands, { pos: r.pos, body: r.body, h: 42 });
    const nd = r.roles.lastIndexOf('d');
    R.xs.forEach((x, i) => b.text(x, cy + 39, r.val[i], { sz: 12.5, b: 1, mono: 1, c: role[r.roles[i]] }));
    // below: the digits and the tolerance
    b.brace(R.xs[0] - 9, R.xs[nd] + 9, cy + 46, { c: role.d });
    b.text((R.xs[0] + R.xs[nd]) / 2, cy + 66, 'digits', { sz: 12.5, c: role.d });
    const it = r.roles.indexOf('t');
    b.brace(R.xs[it] - 14, R.xs[it] + 14, cy + 46, { c: role.t });
    b.text(R.xs[it], cy + 66, 'tolerance', { sz: 12.5, c: role.t });
    // above: the multiplier and the temperature coefficient
    const im = r.roles.indexOf('m');
    b.line(R.xs[im], cy - 20, R.xs[im], cy - 28, { c: role.m, w: 1.6 });
    b.text(R.xs[im], cy - 33, 'multiplier', { sz: 12.5, c: role.m });
    const ik = r.roles.indexOf('k');
    if (ik >= 0) {
      b.line(R.xs[ik], cy - 23, R.xs[ik], cy - 28, { c: role.k, w: 1.6 });
      b.text(R.xs[ik], cy - 33, 'tempco, ppm/K', { sz: 12.5, c: role.k });
    }
    b.text(492, cy - 6, r.sum, { a: 'l', sz: 14 });
    b.text(492, cy + 16, r.res, { a: 'l', sz: 15.5, b: 1 });
    if (r.extra) b.text(492, cy + 36, r.extra, { a: 'l', sz: 12, c: C.field });
  });
  return b.svg();
}

/* Which end to start from: the spacing rule, the colors that cannot come first, and reading both ways. */
function figWhichEnd() {
  const b = F.start(740, 236, 'Three cases of finding the first band. One: the bands that sit close together go on the left, and the lone band is the tolerance. Two: a resistor that starts with gold is the wrong way around. Three: brown, black, orange, red reads 10 kΩ ±2 %, a standard value, one way and 23 Ω ±1 %, not a standard value, the other way.');
  const C = b.C;
  const px = [10, 253.5, 497];
  const cy = 98;
  // (a) the spacing
  b.panel(px[0], 10, 233, 216, 'Close bands go on the left');
  let R = b.resistor(px[0] + 42, cy, 150, ['yellow', 'violet', 'red', 'gold'], { pos: [0.12, 0.31, 0.47, 0.88], h: 34, lead: 24, bw: 9 });
  b.brace(R.xs[0] - 8, R.xs[2] + 8, cy - 23, { up: 1, c: C.accent });
  b.text((R.xs[0] + R.xs[2]) / 2, cy - 35, 'start here', { sz: 12.5, b: 1, c: C.accent });
  b.text((R.xs[2] + R.xs[3]) / 2 + 3, cy - 26, 'gap', { sz: 12, c: C.muted });
  ['4', '7', '×100', '±5 %'].forEach((s, i) => b.text(R.xs[i] + (i === 2 ? 4 : 0), cy + 36, s, { sz: 12, b: 1, mono: 1 }));
  b.text(px[0] + 116.5, cy + 68, '4.7 kΩ ±5 %', { sz: 14, b: 1, c: C.good });
  b.text(px[0] + 116.5, cy + 90, 'the band standing apart', { sz: 12, c: C.muted });
  b.text(px[0] + 116.5, cy + 106, 'is the tolerance', { sz: 12, c: C.muted });
  // (b) a color that cannot be a first digit
  b.panel(px[1], 10, 233, 216, 'Gold first? Turn it around');
  R = b.resistor(px[1] + 42, cy, 150, ['gold', 'red', 'violet', 'yellow'], { pos: [0.12, 0.53, 0.69, 0.88], h: 34, lead: 24, bw: 9 });
  b.box(R.xs[0] - 9, cy - 22, 18, 44, { c: C.bad, w: 2, r: 4 });
  b.text(R.xs[0] + 4, cy - 30, 'not a digit', { sz: 12.5, b: 1, c: C.bad });
  b.text(R.xs[0], cy + 38, '?', { sz: 13, b: 1, c: C.bad });
  b.text(px[1] + 116.5, cy + 68, 'gold, silver and black', { sz: 13, b: 1 });
  b.text(px[1] + 116.5, cy + 90, 'are never a first digit:', { sz: 12, c: C.muted });
  b.text(px[1] + 116.5, cy + 106, 'the first band is at the other end', { sz: 12, c: C.muted });
  // (c) both ends possible
  b.panel(px[2], 10, 233, 216, 'Both ends possible? Read both');
  R = b.resistor(px[2] + 42, cy - 4, 150, ['brown', 'black', 'orange', 'red'], { pos: [0.12, 0.373, 0.627, 0.88], h: 34, lead: 24, bw: 9 });
  const x0 = px[2] + 18;
  b.arrow(x0, cy + 40, x0 + 26, cy + 40, { w: 1.8, head: 7 });
  b.text(x0 + 34, cy + 44, '10 kΩ ±2 %', { a: 'l', sz: 13, b: 1 });
  b.text(x0 + 114, cy + 44, 'standard', { a: 'l', sz: 12.5, b: 1, c: C.good });
  b.arrow(x0 + 26, cy + 64, x0, cy + 64, { w: 1.8, head: 7 });
  b.text(x0 + 34, cy + 68, '23 Ω ±1 %', { a: 'l', sz: 13, b: 1 });
  b.text(x0 + 114, cy + 68, 'not standard', { a: 'l', sz: 12.5, b: 1, c: C.bad });
  b.text(px[2] + 116.5, cy + 98, 'so the first reading is the right one', { sz: 12, c: C.muted });
  return b.svg();
}

/* One decade of E6, E12 and E24 on a logarithmic line, each value with the range its tolerance allows. */
function figESeries() {
  const W = 740;
  const b = F.start(W, 344, 'One decade, 10 to 100, on a logarithmic line, three times. E6 has 6 values, each with a ±20 % range; E12 has 12 values with ±10 % ranges; E24 has 24 values with ±5 % ranges. In every row the ranges of neighboring values just meet, so the decade is covered. 52 is marked on the E24 row: it is not one of the values.');
  const C = b.C;
  const lo = 8.3;
  const hi = 121;
  const X = (v) => 36 + (Math.log(Math.max(lo, Math.min(hi, v)) / lo) / Math.log(hi / lo)) * (W - 72);
  const rows = [
    { name: 'E6', note: 'for ±20 % parts: 6 values in a decade, each about 1.47 × the one before', tol: 0.2, vals: [10, 15, 22, 33, 47, 68] },
    { name: 'E12', note: 'for ±10 % parts: 12 values, each about 1.21 × the one before', tol: 0.1, vals: [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82] },
    { name: 'E24', note: 'for ±5 % parts: 24 values, each about 1.10 × the one before', tol: 0.05, vals: [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91] },
  ];
  rows.forEach((r, k) => {
    const y = 26 + 100 * k;
    b.text(36, y, r.name, { a: 'l', sz: 14, b: 1 });
    b.text(36 + (r.name.length > 2 ? 34 : 26), y, r.note, { a: 'l', sz: 12.5, c: C.muted });
    b.line(36, y + 46, W - 36, y + 46, { c: C.ink, w: 1.6 });
    r.vals.concat([100]).forEach((v, i) => {
      const next = v === 100; // the first value of the next decade
      const c = next ? C.muted : C.accent;
      const x1 = X(v * (1 - r.tol));
      const x2 = X(v * (1 + r.tol));
      const yb = y + (i % 2 ? 27 : 13); // two lanes, so that the ends of neighboring ranges can be compared
      b.raw('<rect x="' + x1.toFixed(1) + '" y="' + yb + '" width="' + (x2 - x1).toFixed(1) + '" height="12" rx="3" style="fill:' + c + ';fill-opacity:.2;stroke:' + c + ';stroke-width:1.2"/>');
      b.line(X(v), yb, X(v), y + 51, { c: next ? C.muted : C.ink, w: 1.4 });
      b.text(X(v), y + 66, String(v), { sz: k === 2 ? 11.5 : 12.5, b: k < 2, c: next ? C.muted : C.ink });
    });
  });
  // a reading that is on none of the lines
  const y = 226;
  b.line(X(52), y + 6, X(52), y + 46, { c: C.bad, w: 1.8, dash: '4 3' });
  b.text(X(52) + 6, y, '52? not a value', { a: 'l', sz: 12.5, b: 1, c: C.bad });
  b.text(W / 2, 326, 'Logarithmic scale: equal steps are equal ratios. The same numbers serve every decade: 4.7 Ω, 47 Ω, 470 Ω, 4.7 kΩ …', { sz: 12, c: C.muted });
  return b.svg();
}

/* RKM codes taken apart character by character. */
function figRkm() {
  const b = F.start(660, 196, 'Three RKM codes. 4K7J: K marks the decimal point and means kilohms, J is ±5 %: 4.7 kΩ ±5 %. 2R2F: R marks the point and means ohms, F is ±1 %: 2.2 Ω ±1 %. 470R: R at the end, 470 Ω.');
  const C = b.C;
  const codes = [
    { cx: 115, ch: ['4', 'K', '7', 'J'], unit: 1, tol: 3, up: 'the point, in kΩ', res: '4.7 kΩ ±5 %', tl: '±5 %' },
    { cx: 330, ch: ['2', 'R', '2', 'F'], unit: 1, tol: 3, up: 'the point, in Ω', res: '2.2 Ω ±1 %', tl: '±1 %' },
    { cx: 545, ch: ['4', '7', '0', 'R'], unit: 3, tol: -1, up: 'Ω, no decimals', res: '470 Ω' },
  ];
  codes.forEach((g) => {
    const x = g.cx - 72;
    const col = g.ch.map((c, i) => (i === g.unit ? C.accent : i === g.tol ? C.good : null));
    const xs = b.cells(x, 44, g.ch, { cw: 36, ch: 42, sz: 21, c: col });
    b.line(xs[g.unit], 44, xs[g.unit], 36, { c: C.accent, w: 1.6 });
    b.text(xs[g.unit], 30, g.up, { sz: 12.5, c: C.accent });
    if (g.tol >= 0) {
      b.line(xs[g.tol], 86, xs[g.tol], 94, { c: C.good, w: 1.6 });
      b.text(xs[g.tol], 108, g.tl, { sz: 12.5, c: C.good });
    }
    b.text(g.cx, 136, g.res, { sz: 15.5, b: 1 });
  });
  b.text(330, 166, 'unit letter, in the place of the point: R = Ω · K = kΩ · M = MΩ', { sz: 12.5, c: C.muted });
  b.text(330, 184, 'last letter, the tolerance: F = ±1 % · G = ±2 % · J = ±5 % · K = ±10 %', { sz: 12.5, c: C.muted });
  return b.svg();
}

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
      'Gold and silver as a multiplier divide instead: gold is ×0.1 and silver ×0.01, so green, blue, gold, gold is 5.6 Ω.' },
    { type: 'figure', svg: figBands(),
      caption: 'One value, 4.7 kΩ, coded three ways. With a third digit the same number needs a smaller multiplier: 47 × 100 becomes 470 × 10. The tolerance is always the band after the multiplier.' },
    { type: 'text', md:
      'Four bands usually mean a carbon film resistor of ±5 % or ±10 %, often with a beige body; five bands mean a precision metal film resistor of ±1 % or better, often blue.\n\n' +
      '### Three bands, six bands and one band\n\n' +
      '- **Three bands** are two digits and a multiplier with no tolerance band at all. No band means ±20 %. You will meet these on old equipment.\n' +
      '- **Six bands** are a 5-band code with one more band after the tolerance: the **temperature coefficient**, in parts per million per kelvin (ppm/K). ' +
      'It says how far the resistance drifts as the part warms up. Brown is 100 ppm/K, red 50, orange 15, yellow 25, blue 10 and violet 5. ' +
      'A 10 kΩ resistor at 100 ppm/K changes by 0.01 % for each degree, which is 1 Ω per °C, so 30 °C of warming moves it by 30 Ω.\n' +
      '- **One black band** on its own is a **zero-ohm link**: a wire jumper in a resistor body, used so that the machine that places resistors can place jumpers too. It has no value to read.\n\n' +
      'If the first band you read would be black, gold or silver, you are holding the resistor the wrong way around: none of them can be a first digit. ' +
      'When both ends look possible, read it both ways. Usually only one reading is a standard value.' },
    { type: 'figure', svg: figWhichEnd(),
      caption: 'Three ways to find the first band, in the order to try them: the spacing, a color that cannot be a first digit, and reading both ways to see which value exists.' },
    { type: 'text', md:
      '## The details panel\n\n' +
      '- **Range** is the lowest and highest resistance the tolerance allows. A 4.7 kΩ ±5 % resistor can measure anywhere from 4.465 kΩ to 4.935 kΩ and still be good.\n' +
      '- **Series** names the standard set of preferred values the value belongs to: E6, E12 and E24 for everyday parts, E48 to E192 for precision ones. ' +
      'Resistors are only made in these values, so a reading in none of them, marked *Not standard*, almost always means a misread band, or reading from the wrong end. The chart then lists the nearest standard values. Brown, red and orange are the easiest to confuse.' },
    { type: 'figure', svg: figESeries(),
      caption: 'Why the preferred values are what they are. Each value is a fixed percentage above the last, and the step matches the tolerance, so the ranges of neighbors just meet: whatever resistance a part turns out to have, it is in tolerance for some marked value. Bands can only spell the marked values, so a reading like 52 means a band was misread (51 is green, brown).' },
    { type: 'text', md:
      '- **RKM code** is how values are printed on diagrams and on parts too small for bands: the unit letter R, K or M stands in for the decimal point, and a last letter gives the tolerance. ' +
      '4K7J is 4.7 kΩ ±5 %, 2R2F is 2.2 Ω ±1 %, and 470R is 470 Ω.' },
    { type: 'figure', svg: figRkm(),
      caption: 'Read an RKM code like a number with a letter where the decimal point would be. A letter at the very end of the digits means there is nothing after the point.' },
    { type: 'text', md:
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
})();
