/* Extra Materials — Lesson: The engineering calculator (eng-calculator), built around the
 * calculator tool (sim-eng-calculator.js). Figures: built below with EL.extraFigs (figs.js); the values in
 * them are what the calculator shows. */
(function () {
'use strict';
const EL = window.EL;
const F = EL.extraFigs;

/* A prefix is a power of ten: the entry of the opening example both ways, and the ladder of prefixes with their keys. */
function figPrefix() {
  const b = F.start(750, 292, 'Top: 4.7 k × 2.2 m as it is keyed in, and what it stands for, 4.7 × 10 to the 3 × 2.2 × 10 to the −3, both giving 10.34. Below: the prefixes from femto, 10 to the −15, to tera, 10 to the 12, in steps of a thousand, each with the digit key that enters it after SHIFT: f 3, p 2, n 1, µ 6, m 5, k 4, M 9, G 8, T 7.');
  const C = b.C;
  // the same entry, with prefixes and with powers of ten
  b.text(24, 42, 'you key in', { a: 'l', sz: 12.5, c: C.muted });
  b.text(24, 88, 'it stands for', { a: 'l', sz: 12.5, c: C.muted });
  const term = (x, num, pre, pow, c) => {
    b.text(x, 44, num, { a: 'r', sz: 18, b: 1, mono: 1 });
    b.text(x + 5, 44, pre, { a: 'l', sz: 18, b: 1, mono: 1, c });
    b.text(x, 90, num, { a: 'r', sz: 18, b: 1, mono: 1 });
    b.text(x + 5, 90, '×10^{' + pow + '}', { a: 'l', sz: 18, b: 1, mono: 1, c });
    b.arrow(x + 11, 52, x + 11, 70, { c, w: 1.6, head: 6 });
  };
  term(250, '4.7', 'k', '3', C.accent);
  term(430, '2.2', 'm', '−3', C.analog);
  [44, 90].forEach((y) => {
    b.text(348, y, '×', { sz: 18, b: 1, mono: 1 });
    b.text(545, y, '=', { sz: 18, b: 1, mono: 1 });
    b.text(570, y, '10.34', { a: 'l', sz: 18, b: 1, mono: 1 });
  });
  // the ladder of prefixes
  const P = [['f', 'femto', '−15', '3'], ['p', 'pico', '−12', '2'], ['n', 'nano', '−9', '1'], ['µ', 'micro', '−6', '6'], ['m', 'milli', '−3', '5'],
    ['', '', '0', ''], ['k', 'kilo', '3', '4'], ['M', 'mega', '6', '9'], ['G', 'giga', '9', '8'], ['T', 'tera', '12', '7']];
  const X = (i) => 138 + 64 * i;
  b.text(24, 166, 'power of ten', { a: 'l', sz: 12.5, c: C.muted });
  b.text(24, 207, 'prefix', { a: 'l', sz: 12.5, c: C.muted });
  b.text(24, 263, 'SHIFT, then', { a: 'l', sz: 12.5, c: C.muted });
  b.line(X(0) - 22, 178, X(9) + 22, 178, { c: C.ink, w: 1.6 });
  P.forEach((p, i) => {
    const c = i === 4 ? C.analog : i === 6 ? C.accent : C.ink;
    b.line(X(i), 173, X(i), 183, { c: C.ink, w: 1.6 });
    b.text(X(i), 166, '10^{' + p[2] + '}', { sz: 13.5, mono: 1 });
    if (p[0]) {
      b.text(X(i), 207, p[0], { sz: 18, b: 1, c });
      b.text(X(i), 225, p[1], { sz: 12, c: C.muted });
      b.key(X(i), 258, p[3]);
    } else {
      b.text(X(i), 206, 'none', { sz: 12.5, c: C.muted });
    }
  });
  // m and M
  b.brace(X(4), X(7), 138, { up: 1, c: C.warn, d: 6 });
  b.text((X(4) + X(7)) / 2, 124, 'm and M are 10^{9} apart: mind the letter case', { sz: 12.5, b: 1, c: C.warn });
  return b.svg();
}

/* One value read with different prefixes (ENG and ←ENG) and in the four notations of the SI button. */
function figNotations() {
  const b = F.start(720, 340, 'Top: the digits of 0.00047 in groups of three. Putting the point after the thousandths gives 0.47 m, after the millionths 470 µ, after the billionths 470000 n. ←ENG moves to the larger prefix, ENG to the smaller one. Bottom: the same value in the four notations: SI 470 µ, ENG 470 × 10 to the −6, SCI 4.7 × 10 to the −4, NORM 0.00047.');
  const C = b.C;
  b.panel(10, 10, 700, 196, 'ENG and ←ENG: the point moves three places, the digits stay');
  const groups = [['0'], ['0', '0', '0'], ['4', '7', '0'], ['0', '0', '0']];
  const heads = ['ones', 'thousandths', 'millionths', 'billionths'];
  const reads = [['0.00047', 'no prefix'], ['0.47 m', 'milli'], ['470 µ', 'micro'], ['470000 n', 'nano']];
  let x = 189;
  const bx = [];
  groups.forEach((g, k) => {
    const live = k === 2;
    b.cells(x, 62, g, { cw: 30, ch: 36, sz: 18, c: live ? g.map(() => C.accent) : null });
    b.text(x + g.length * 15, 54, heads[k], { sz: 12, c: C.muted });
    x += g.length * 30;
    bx.push(x + 7);
    x += 14;
  });
  b.text(bx[0], 95, '.', { sz: 24, b: 1 });
  bx.forEach((v, k) => {
    const c = k === 2 ? C.accent : C.ink;
    b.raw('<polygon points="' + v + ',103 ' + (v - 6) + ',113 ' + (v + 6) + ',113" style="fill:' + c + '"/>');
    b.text(v, 132, reads[k][0], { sz: 14.5, b: 1, c });
    b.text(v, 148, reads[k][1], { sz: 12, c: C.muted });
  });
  b.arrow(bx[2] - 14, 166, bx[1] + 14, 166, { c: C.analog, w: 1.8, head: 7 });
  b.arrow(bx[1] - 14, 166, bx[0] + 14, 166, { c: C.analog, w: 1.8, head: 7 });
  b.arrow(bx[2] + 14, 166, bx[3] - 14, 166, { c: C.field, w: 1.8, head: 7 });
  b.text(bx[1], 187, 'SHIFT . (←ENG): larger prefix', { sz: 12.5, b: 1, c: C.analog });
  b.text(bx[3] - 20, 187, 'SHIFT 0 (ENG): smaller prefix', { sz: 12.5, b: 1, c: C.field });
  b.panel(10, 216, 700, 114, 'The SI button: one value, four ways to write it');
  [['SI', '470 µ'], ['ENG', '470×10^{−6}'], ['SCI', '4.7×10^{−4}'], ['NORM', '0.00047']].forEach((m, k) => {
    const cx = 105 + 170 * k;
    b.text(cx, 266, m[0], { sz: 12.5, b: 1, c: k === 0 ? C.accent : C.muted });
    b.chip(cx, 294, 140, 36, m[1], { sz: 15.5, mono: 1, c: k === 0 ? C.accent : C.line, tc: C.ink, sw: k === 0 ? 2 : 1.5 });
  });
  return b.svg();
}

/* Parallel resistors with par( ), and a series impedance in the complex plane with its two readings. */
function figImpedance() {
  const b = F.start(760, 306, 'Left: three resistors, 10 kΩ, 15 kΩ and 22 kΩ, in parallel: par(10k, 15k, 22k) gives 4.714 kΩ. Right: 1 kΩ in series with 100 nF at 1 kHz, drawn in the complex plane: 1 kΩ to the right, 1.59 kΩ down, giving 1.88 kΩ at −57.9 degrees. The calculator shows it as 1k − j1.59154943k in RECT and 1.87963549k ∠ −57.8581° in POLAR.');
  const C = b.C;
  // parallel
  b.panel(10, 10, 250, 286, 'par(10k, 15k, 22k)');
  const xs = [82, 144, 206];
  b.wire([[36, 78], [206, 78]]);
  b.wire([[36, 206], [206, 206]]);
  xs.forEach((x, i) => {
    b.res(x, 78, x, 206);
    if (i < 2) { b.dot(x, 78); b.dot(x, 206); }
    b.text(x + 11, 138, ['10 kΩ', '15 kΩ', '22 kΩ'][i], { a: 'l', sz: 12.5, b: 1 });
  });
  b.term(36, 78);
  b.term(36, 206);
  b.arrow(36, 90, 36, 194, { c: C.accent, w: 1.6, head: 7, both: 1 });
  b.text(135, 244, 'between the terminals: 4.714 kΩ', { sz: 13, b: 1, c: C.accent });
  b.text(135, 266, 'less than the smallest branch, 10 kΩ', { sz: 12, c: C.muted });
  // series impedance
  b.panel(270, 10, 480, 286, 'In series at 1 kHz:  1k + 1÷(j×2π×1k×100n)');
  b.wire([[296, 84], [312, 84]]);
  b.res(312, 84, 392, 84);
  b.cap(392, 84, 446, 84);
  b.wire([[446, 84], [462, 84]]);
  b.term(296, 84);
  b.term(462, 84);
  b.text(352, 66, '1 kΩ', { sz: 12.5, b: 1, c: C.analog });
  b.text(419, 62, '100 nF', { sz: 12.5, b: 1, c: C.field });
  b.text(290, 150, 'RECT', { a: 'l', sz: 12, b: 1, c: C.muted });
  b.text(290, 172, '1k − j1.59154943k', { a: 'l', sz: 14.5, b: 1, mono: 1 });
  b.text(290, 216, 'POLAR', { a: 'l', sz: 12, b: 1, c: C.muted });
  b.text(290, 238, '1.87963549k ∠ −57.8581°', { a: 'l', sz: 14.5, b: 1, mono: 1, c: C.accent });
  b.text(290, 268, 'one impedance, written two ways', { a: 'l', sz: 12, c: C.muted });
  // the complex plane, drawn to scale from the real numbers
  const R = 1000;
  const Xc = 1 / (2 * Math.PI * 1000 * 100e-9); // 1591.5 Ω
  const k = 0.08; // pixels per ohm
  const ox = 548;
  const oy = 92;
  const px = ox + R * k;
  const py = oy + Xc * k;
  b.arrow(ox - 14, oy, ox + 176, oy, { c: C.muted, w: 1.4, head: 7 });
  b.arrow(ox, oy + 172, ox, oy - 34, { c: C.muted, w: 1.4, head: 7 });
  b.text(ox + 180, oy - 8, 'real', { a: 'r', sz: 12, c: C.muted });
  b.text(ox - 8, oy - 24, '+j', { a: 'r', sz: 12, c: C.muted });
  b.text(ox - 8, oy + 170, '−j', { a: 'r', sz: 12, c: C.muted });
  b.line(ox, oy, px, oy, { c: C.analog, w: 3 });
  b.line(px, oy, px, py, { c: C.field, w: 3 });
  b.arrow(ox, oy, px, py, { c: C.accent, w: 2.4, head: 9 });
  b.text((ox + px) / 2, oy - 9, '1 k', { sz: 13, b: 1, c: C.analog });
  b.text(px + 9, (oy + py) / 2 + 4, '−j1.59 k', { a: 'l', sz: 13, b: 1, c: C.field });
  const ang = Math.atan2(Xc, R); // below the real axis
  const mag = Math.hypot(R, Xc);
  b.loop(ox, oy, 30, { c: C.accent, from: 0, sweep: (ang * 180) / Math.PI, w: 1.6, head: 6 });
  b.text(ox + 33, oy + 30, '−' + ((ang * 180) / Math.PI).toFixed(1) + '°', { a: 'l', sz: 12.5, b: 1, c: C.accent });
  b.text(ox + 30, oy + 116, (mag / 1000).toFixed(2) + ' k', { sz: 13, b: 1, c: C.accent });
  return b.svg();
}

/* The example program ledr: the circuit it solves, and the program as a formula with named inputs. */
function figProgram() {
  const b = F.start(760, 262, 'Left: a 5 V supply, a series resistor and an LED that drops 2 V at 20 mA; the resistor has to drop 3 V. Right: the program ledr(vs, vf, i) as a box. The inputs vs = 5, vf = 2 and i = 20m go in; the first line, vr = vs − vf, gives 3; the last line, e12(vr ÷ i), gives the answer, 150.');
  const C = b.C;
  b.panel(10, 10, 290, 242, 'The circuit');
  b.bat(82, 96, 82, 196);
  b.wire([[82, 96], [82, 76], [112, 76]]);
  b.res(112, 76, 192, 76);
  b.wire([[192, 76], [236, 76], [236, 106]]);
  b.led(236, 106, 236, 170);
  b.wire([[236, 170], [236, 216], [82, 216], [82, 196]]);
  b.text(58, 144, 'vs', { a: 'r', sz: 14, b: 1, mono: 1, c: C.accent });
  b.text(58, 162, '5 V', { a: 'r', sz: 12.5, c: C.muted });
  b.text(152, 58, 'R = ?', { sz: 13.5, b: 1 });
  b.text(152, 104, 'vr = vs − vf', { sz: 12.5, b: 1, mono: 1, c: C.analog });
  b.text(152, 122, '3 V', { sz: 12.5, c: C.muted });
  b.text(206, 134, 'vf', { a: 'r', sz: 14, b: 1, mono: 1, c: C.accent });
  b.text(206, 152, '2 V', { a: 'r', sz: 12.5, c: C.muted });
  b.flow(160, 216, -1, 0);
  b.text(160, 238, 'i = 20 mA', { sz: 12.5, b: 1, mono: 1, c: C.accent });
  // the program
  b.panel(310, 10, 440, 242, 'The program: ledr(5, 2, 20m)');
  b.text(372, 58, 'inputs', { sz: 12.5, c: C.muted });
  ['vs = 5', 'vf = 2', 'i = 20m'].forEach((s, i) => {
    const y = 86 + 42 * i;
    b.chip(372, y, 92, 30, s, { sz: 13.5, mono: 1, c: C.accent, tc: C.ink });
    b.arrow(420, y, 452, y, { c: C.accent, w: 1.6, head: 7 });
  });
  b.box(454, 64, 204, 132, { c: C.ink, fill: C.panel, w: 2 });
  b.text(556, 88, 'ledr(vs, vf, i)', { sz: 13.5, b: 1, mono: 1, c: C.accent });
  b.line(466, 98, 646, 98, { c: C.line, w: 1.2 });
  b.text(468, 124, 'vr = vs − vf', { a: 'l', sz: 13.5, mono: 1 });
  b.text(646, 124, '3', { a: 'r', sz: 13.5, b: 1, mono: 1, c: C.analog });
  b.text(468, 154, 'e12(vr ÷ i)', { a: 'l', sz: 13.5, mono: 1 });
  b.text(646, 154, '150', { a: 'r', sz: 13.5, b: 1, mono: 1, c: C.good });
  b.text(468, 180, 'last line: the answer', { a: 'l', sz: 12, c: C.muted });
  b.arrow(660, 150, 694, 150, { c: C.good, w: 1.8, head: 8 });
  b.text(720, 156, '150', { sz: 18, b: 1, mono: 1, c: C.good });
  b.text(720, 176, 'ohms', { sz: 12, c: C.muted });
  b.text(530, 226, 'each line is a step; a step can store a value for the steps after it', { sz: 12, c: C.muted });
  return b.svg();
}

EL.lesson({
  id: 'eng-calculator',
  subcategory: 'reference-tools',
  title: 'The engineering calculator',
  summary: 'A programmable calculator made for electronics: enter values with their prefix, read results with one, combine parts in parallel, work with complex impedance and save your own formulas as programs.',
  level: 'beginner',
  minutes: 15,
  objectives: [
    'Enter values with metric prefixes using SHIFT and a digit key, on screen or on the keyboard, or by typing the letter',
    'Read a result with a prefix and move it to another prefix with ENG',
    'Use Ans, variables, the parallel operator and complex numbers, and find the rest in the Menu',
    'Save a formula as a program and use it like a built-in function',
  ],
  tags: ['calculator', 'engineering notation', 'metric prefixes', 'SHIFT', 'ENG', 'parallel', 'complex numbers', 'programs', 'programmable', 'decibels', 'E-series'],
  blocks: [
    { type: 'text', md:
      'This calculator takes values the way they are printed on parts and written in circuit diagrams, so there are no powers of ten to count. ' +
      'Only the calculator is on screen. Two small buttons above its screen do the rest: the moon or sun switches between light and dark, and **Menu** opens a panel with the history tape, variables, constants, the function list, programs and help.\n\n' +
      'Try it: press `4` `.` `7`, then **SHIFT** and `4` for k, then `×` `2` `.` `2`, **SHIFT** and `5` for m, and `=`. That is 4.7 kΩ × 2.2 mA: 10.34 V.' },
    { type: 'sim', id: 'eng-calculator' },
    { type: 'text', md:
      '## Entering a prefix\n\n' +
      'The small copper letter above each digit key is a prefix. Enter the number, press **SHIFT**, then the digit key under the prefix you want:\n\n' +
      '- top row: **7** T (tera), **8** G (giga), **9** M (mega)\n' +
      '- middle row: **4** k (kilo), **5** m (milli), **6** µ (micro)\n' +
      '- bottom row: **1** n (nano), **2** p (pico), **3** f (femto)\n\n' +
      'A keyboard works the same way: type the number, tap the Shift key by itself so that SHIFT lights up on the screen, then press the digit. Holding Shift down with another key is ordinary typing, so `*` and `(` still work.\n\n' +
      'You can also type the letter straight after the number: `4.7k`, `100n`, `1M`, and `u` for µ as in `2.2u`. ' +
      'Capital M is mega and small m is milli, so watch the Shift key. Part codes work too: `4k7` is 4.7 k and `2R2` is 2.2.' },
    { type: 'figure', svg: figPrefix(),
      caption: 'A prefix is a power of ten that the calculator keeps track of for you. Each step along the line is a factor of 1000, and the digit key under each prefix is the one to press after SHIFT.' },
    { type: 'text', md:
      '## Reading the result\n\n' +
      'Results are shown with a prefix, and the small line under the result gives the plain number: 470 µ, with 0.00047 below it. ' +
      'The button marked **SI** on the screen steps through the other ways of writing a number: engineering (ENG), scientific (SCI) and plain (NORM). ' +
      '**DEG** switches angles between degrees and radians, and **9 DIG** sets how many significant digits are shown.\n\n' +
      '**SHIFT 0** (ENG) moves the result to the next smaller prefix and **SHIFT .** (←ENG) to the next larger one: ' +
      '470 µ becomes 0.47 m, so you can match the units in a parts list. The value never changes, only the way it is written.' },
    { type: 'figure', svg: figNotations(),
      caption: 'The digits of 0.00047 never move. A prefix only says after which group of three the point is read, and the SI button only changes the notation.' },
    { type: 'text', md:
      '## Carrying on from a result\n\n' +
      '`Ans` holds the last result. If you start an entry with an operator, such as `÷ 2`, the calculator puts `Ans` in front for you. ' +
      'To keep a value, end the entry with **SHIFT STO** and one of the letter keys A to F (`4.7k→A`), or from a keyboard give it any name: `r1 = 4.7k`. After that the letter or name can be used in any calculation. ' +
      'The *History* tab in the Menu keeps every entry: press one to bring it back, or press its result to use the value.' },
    { type: 'text', md:
      '## Parallel parts and impedance\n\n' +
      'The `∥` key combines parts in parallel: `10k ∥ 15k` is 6 k. For three or more, use `par(10k, 15k, 22k)`.\n\n' +
      'Complex numbers use `j`. Enter rectangular values as `3+4j` or `3+j4`, and polar ones with the angle key: `10∠30`. ' +
      'The impedance of 1 kΩ in series with 100 nF at 1 kHz is `1k + 1÷(j×2π×1k×100n)`, which gives `1k − j1.59154943k`: 1 kΩ of resistance and 1.59 kΩ of capacitive reactance. ' +
      '**RECT** / **POLAR** on the screen chooses how complex results are shown, and the small line under the result always shows the other form.' },
    { type: 'figure', svg: figImpedance(),
      caption: 'Left: par( ) with three branches. Right: the impedance of the series example drawn to scale. RECT gives the two legs, 1 kΩ across and 1.59 kΩ down; POLAR gives the length and the angle of the same arrow.' },
    { type: 'text', md:
      'The *Functions* tab in the Menu lists everything else: decibels (`db`, `dbm`), the nearest standard value (`e12`, `e24`, `e96`), hex and binary, simultaneous equations (`simul`), statistics, sums, integrals and an equation solver. ' +
      'The lessons in [Calculator Basics](#sub-calc-basics) and [Calculator for Circuits](#sub-calc-circuits) go through them one at a time.' },
    { type: 'text', md:
      '## Programs\n\n' +
      'A program is a formula you give a name to, so you never have to key it in again. Type it in the entry line:\n\n' +
      '`tau(r, c) = r × c`\n\n' +
      'and press Enter. From then on `tau(10k, 100u)` gives 1. For a formula with several steps, open **Menu**, choose *Programs* and press **New program**. ' +
      'Each line is one step, a step can store a value for the steps after it, and the last line is the answer:\n\n' +
      '`vr = vs − vf`\n\n`e12(vr ÷ i)`\n\n' +
      'That is the example program `ledr(vs, vf, i)`: the series resistor for an LED, rounded to the nearest E12 value. `ledr(5, 2, 20m)` gives 150. ' +
      'Programs can use `if(test, then, else)` to make a decision and can call other programs.' },
    { type: 'figure', svg: figProgram(),
      caption: 'A program is a formula with named inputs. The values in the parentheses are handed to vs, vf and i in that order, the lines run from the top, and the last line is what comes back.' },
    { type: 'callout', kind: 'tip', title: 'Check the units before you trust the number', md:
      'The calculator works with numbers, not units. It will happily add volts to ohms. Before you press =, say the formula with its units: kilohms times milliamps gives volts.' },
    { type: 'callout', kind: 'note', title: 'Where your work is kept', md:
      'Settings, variables, programs and the history tape are saved in this browser on this device. They are not part of your course progress and do not move with a backup or a transfer code.' },
  ],
  quiz: [
    { type: 'mcq',
      q: 'Which keys enter 4.7 kΩ on the engineering calculator’s keypad?',
      choices: ['4 . 7 SHIFT 4', '4 . 7 SHIFT 7', 'SHIFT 4 then 4 . 7', '4 . 7 EXP k'],
      answer: 0,
      explain: 'The number comes first, then SHIFT and the digit key under the prefix. The k legend is above the 4 key. Above 7 is T, for tera.' },
    { type: 'mcq',
      q: 'On a keyboard you type `2.2M` when you meant 2.2 milliamps. What does the calculator read?',
      choices: ['2,200,000', '0.0022', '2.2', 'An error'],
      answer: 0,
      explain: 'Capital M is mega, 10⁶, and small m is milli, 10⁻³. The two differ by a factor of a billion, so check the letter case.' },
    { type: 'mcq',
      q: 'The result reads 470 µ. Which keys rewrite it as 0.47 m?',
      choices: ['SHIFT then . (←ENG)', 'SHIFT then 0 (ENG)', 'SHIFT then 5', 'The DEG button'],
      answer: 0,
      explain: '←ENG moves to the next larger prefix, so the number in front gets smaller. ENG goes the other way and would show 470000 n.' },
    { type: 'mcq',
      q: 'What does `10k ∥ 15k` give?',
      choices: ['6 k', '25 k', '12.5 k', '150 k'],
      answer: 0,
      explain: 'Two resistors in parallel: product over sum, 10 k × 15 k ÷ 25 k = 6 kΩ. The result is always less than the smaller one.' },
    { type: 'mcq',
      q: 'You enter `tau(r, c) = r × c` and press Enter. What has happened?',
      choices: [
        'A program called tau is saved, and tau(10k, 100u) now gives 1',
        'The calculator shows an error because r and c have no values',
        'r × c is stored in a variable called tau',
        'Nothing until both r and c are stored as variables',
      ],
      answer: 0,
      explain: 'A name followed by inputs in parentheses and an equals sign saves a program. r and c are its inputs: they get their values each time you use it.' },
  ],
});
})();
