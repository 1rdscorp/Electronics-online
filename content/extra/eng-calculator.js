/* Extra Materials — Lesson: The engineering calculator (eng-calculator), built around the
 * calculator tool (sim-eng-calculator.js). */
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
    { type: 'text', md:
      '## Reading the result\n\n' +
      'Results are shown with a prefix, and the small line under the result gives the plain number: 470 µ, with 0.00047 below it. ' +
      'The button marked **SI** on the screen steps through the other ways of writing a number: engineering (ENG), scientific (SCI) and plain (NORM). ' +
      '**DEG** switches angles between degrees and radians, and **9 DIG** sets how many significant digits are shown.\n\n' +
      '**SHIFT 0** (ENG) moves the result to the next smaller prefix and **SHIFT .** (←ENG) to the next larger one: ' +
      '470 µ becomes 0.47 m, so you can match the units in a parts list. The value never changes, only the way it is written.' },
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
      '**RECT** / **POLAR** on the screen chooses how complex results are shown, and the small line under the result always shows the other form.\n\n' +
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
