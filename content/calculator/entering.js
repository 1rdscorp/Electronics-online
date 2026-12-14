/* Calculator Skills — Lesson: Entering calculations correctly (calc-entering), with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-basics';
  const LESSON = 'calc-entering';

  /** What each calculator's display shows for a calculation, read from the keys engine. */
  function shows(calc) {
    try {
      const p = EL.calc.plan(calc);
      const last = p.steps[p.steps.length - 1];
      const lcd = (md) => (last[md].lcd ? last[md].lcd[0] : '');
      return { ms: lcd('ms'), ex: lcd('ex'), sd: last.ex.sd || null };
    } catch (e) {
      return null;
    }
  }
  /** A display reading as markdown: a formula stays a formula, anything else becomes `code`. */
  const lcd = (t) => (/^\$.*\$$/.test(t) ? t : '`' + t + '`');
  /** The fx-991EX line of a solution: the exact form and S⇔D, or the same decimal. */
  const exLine = (s) => (s && s.sd ? 'The fx-991EX shows ' + lcd(s.ex) + '; press [[key:S⇔D]] for the decimal.' : 'The fx-991EX shows the same decimal.');

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Entering calculations correctly',
    summary: 'Order of operations, brackets for fraction bars, Type A and Type B functions, negative numbers, π, parallel resistors with x⁻¹, fractions, editing, Ans — and what the error messages mean.',
    level: 'beginner',
    minutes: 40,
    objectives: [
      'Predict the order in which the calculator works through a typed line',
      'Bracket the top and bottom of a fraction, as in $\\frac{R_2}{R_1 + R_2}$ and $\\frac{1}{2\\pi f C}$',
      'Key Type A functions (x², x⁻¹) after their value and Type B functions (√, sin, log) before it, on both calculators',
      'Tell the negative-sign key (−) from the subtract key, and bracket negative values where the fx-115MS needs it',
      'Work out parallel resistances with x⁻¹',
      'Enter fractions with ab/c on the fx-115MS and the fraction template on the fx-991EX',
      'Edit a calculation after = instead of retyping it, and chain results with Ans',
      'Explain what Syntax ERROR and Math ERROR mean and fix the calculation',
    ],
    references: [
      { book: 'casio-ms', where: 'Before getting started… (Making Corrections During Input, Replay Function, Error Locator); Basic Calculations (Arithmetic Calculations, Fraction Operations); Memory Calculations (Answer Memory, Consecutive Calculations); Technical Information (Error Messages, Order of Operations)' },
      { book: 'casio-ex', where: 'Entering expressions in the natural display; the fraction and √ templates; editing and calculation history; Ans; order of operations; error messages' },
    ],
    tags: ['order of operations', 'brackets', 'Type A', 'Type B', 'negative sign', 'x⁻¹', 'parallel resistors', 'fractions', 'Ans', 'Syntax ERROR', 'Math ERROR'],
    blocks: [
      {
        type: 'text',
        md:
          'A calculator does exactly what you type, in its own order of operations. ' +
          'Most wrong answers in electronics are not arithmetic slips but typing slips: a missing bracket, a minus where a negative sign was meant, a reciprocal applied to the wrong thing. ' +
          'This lesson builds the habits that prevent them, and shows how to fix a calculation without typing it all again.',
      },
      {
        type: 'text',
        md: '## The order of operations\n\nBoth calculators follow the usual rules of algebra. Simplified, they work through a line in this order:',
      },
      {
        type: 'table',
        head: ['Order', 'What', 'Examples'],
        rows: [
          ['1', 'Brackets', '( 10 + 4.7 )'],
          ['2', 'Functions keyed **after** their value ([[Type A function|Type A]])', 'x², x³, x⁻¹, x!'],
          ['3', 'Powers and roots', '^ on the fx-115MS; x■ and ˣ√■ on the fx-991EX'],
          ['4', 'Multiplication with no sign, in front of π or a memory letter', '2π, 5A'],
          ['5', 'Functions keyed **before** their value ([[Type B function|Type B]]), including the negative sign', '√, log, ln, sin, eˣ, (−)'],
          ['6', 'Multiplication and division, left to right', '×, ÷'],
          ['7', 'Addition and subtraction, left to right', '+, −'],
        ],
        caption: 'Simplified from the order of operations in the fx-115MS guide. The fx-991EX’s own list may differ in detail, especially for multiplication without a sign. Whenever you are not sure, add brackets: they never hurt.',
      },
      {
        type: 'text',
        md:
          '## A fraction bar is a pair of hidden brackets\n\n' +
          'On paper a fraction bar groups the top and the bottom for you. On a calculator, [[key:÷]] divides by the **next value only**, so anything with more than one term below the line needs brackets.\n\n' +
          'The voltage divider is the classic case: $V_{out} = V \\cdot \\frac{R_2}{R_1 + R_2}$.',
      },
      {
        type: 'keys',
        title: 'Divider: brackets round $R_1 + R_2$',
        caption: '9 V across 3.3 kΩ (top) and 6.8 kΩ (bottom). Both resistors are in kΩ, so the kilo cancels and you can type the plain numbers.',
        calc: '9*6.8/(3.3+6.8)',
        unit: 'V',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Without the brackets',
        md:
          '[[keys:9 × 6.8 ÷ 3.3 + 6.8 =]] gives **25.35** — the calculator worked out $\\frac{9 \\times 6.8}{3.3} + 6.8$. ' +
          'A divider can never give more than its supply, so a quick sense check catches it. Ask “is this answer possible?” after every calculation.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'fx-115MS: type the brackets',
            md:
              'Everything is on one line, so you type the brackets yourself: [[keys:9 × 6.8 ÷ ( 3.3 + 6.8 ) =]].\n\n' +
              'You may leave off closing brackets just before [[key:=]], but typing them keeps a good habit and makes the line easier to check.',
          },
          {
            title: 'fx-991EX: brackets or the fraction template',
            md:
              'The same brackets work. Or use the fraction template [[key:■/■]]: it draws a fraction with a box for the top and a box for the bottom, so the grouping is built in.\n\n' +
              'Type the top, press [[key:▼]] to move to the bottom, type it, then press [[key:▶]] to leave the fraction (or just = if nothing follows).',
          },
        ],
      },
      {
        type: 'keys',
        title: 'The same divider with the fx-991EX fraction template',
        caption: 'Written out, because the template is a choice you make at the keyboard. The fx-115MS line is the bracket version from above.',
        calc: {
          keys: { ms: '9 [×] 6.8 [÷] [(] 3.3 [+] 6.8 [)] [=]', ex: '9 [×] [■/■] 6.8 [▼] 3.3 [+] 6.8 [=]' },
          shows: { ms: '6.059405941', ex: '$\\frac{612}{101}$' },
          label: 'Top in the upper box, $R_1 + R_2$ in the lower box',
          note: { ex: 'Press [[key:S⇔D]] for 6.059405941.' },
        },
      },
      {
        type: 'text',
        md:
          '## $\\frac{1}{2\\pi fC}$: bracket the whole bottom\n\n' +
          'Reactance formulas put a product under the line: $X_C = \\frac{1}{2\\pi f C}$. Bracket the whole product. ' +
          'Without the bracket the calculator divides 1 by 2 and then *multiplies* by π, f and C.',
      },
      {
        type: 'keys',
        title: 'Capacitive reactance of 10 µF at 50 Hz',
        caption: 'π is [[keys:SHIFT π]] on both calculators, and 10 µF goes in as 10 EXP (−) 6 (×10ˣ on the fx-991EX). Type × between the factors: it makes the keys easy to check against the formula.',
        calc: '1/(2*pi*50*10e-6)',
        unit: 'Ω',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'The missing bracket',
        md:
          '[[keys:1 ÷ 2 × SHIFT π × 50 × 10 EXP (−) 6 =]] gives `7.853981634⁻⁰⁴` — about 0.0008 Ω instead of 318 Ω. (The fx-991EX even shows it as $\\frac{\\pi}{4000}$.)\n\n' +
          'Typing 2π with no × sign happens to work on the fx-115MS, because its guide ranks multiplication without a sign ahead of ÷. Do not rely on that: bracket the denominator every time, on both calculators.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Use your calculator to find the reactance of a 100 nF capacitor at 1 kHz, $X_C = \\frac{1}{2\\pi f C}$.',
          answer: 1591.5,
          unit: 'Ω',
          calc: '1/(2*pi*1e3*100e-9)',
          explain:
            'Key [[keys:1 ÷ ( 2 × SHIFT π × 1 EXP 3 × 100 EXP (−) 9 ) =]] (×10ˣ for EXP on the fx-991EX). The result is **1591.5 Ω**, about 1.59 kΩ. ' +
            'If you got 0.000314, the bracket round the bottom was missing.',
        },
      },
      {
        type: 'text',
        md: '## Type A and Type B functions\n\nFunctions come in two kinds, depending on whether you key them after or before the value they work on.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Type A: value first, then the key',
            md:
              '[[key:x²]], [[key:x³]], [[key:x⁻¹]] and [[keys:SHIFT x!]] act on the value just before them, on both calculators.\n\n' +
              'Power in a 220 Ω resistor carrying 25 mA, $P = I^2 R$: [[keys:0.025 x² × 220 =]] gives 0.1375 W.\n\n' +
              'To square a whole expression, bracket it first: [[keys:( 2.2 + 4.7 ) x²]].',
          },
          {
            title: 'Type B: the key first, then the value',
            md:
              '[[key:√]], [[key:log]], [[key:ln]], [[key:sin]], [[keys:SHIFT eˣ]], [[keys:SHIFT 10ˣ]] and the negative sign [[key:(−)]] come before their value.\n\n' +
              '* **fx-115MS:** the function takes only the next number. [[keys:√ 9 + 16 =]] is √9 + 16 = 19. For $\\sqrt{9 + 16}$ type [[keys:√ ( 9 + 16 ) =]].\n' +
              '* **fx-991EX:** [[key:√■]] draws a root sign with a box under it, and sin(, log( and ln( open a bracket for you. What you type goes inside until you press [[key:▶]] (template) or [[key:)]] (bracket).',
          },
        ],
      },
      {
        type: 'keys',
        title: 'Impedance size: $Z = \\sqrt{R^2 + X^2}$',
        caption: 'A 3.3 kΩ resistance in series with a 4.7 kΩ reactance (answer in kΩ). On the fx-115MS the bracket after √ keeps both squares under the root; on the fx-991EX the √■ template does the same job.',
        calc: 'sqrt(3.3^2+4.7^2)',
      },
      {
        type: 'text',
        md:
          '## Negative numbers: (−) is not −\n\n' +
          '[[key:(−)]] types a negative sign; [[key:−]] subtracts. They look alike on the display, but they are different keys. Three things to remember:\n\n' +
          '* Pressing − straight after a result subtracts from that result: the calculator puts **Ans** in front for you. To start a new line with a negative number, use (−).\n' +
          '* On the fx-115MS a negative value inside a calculation needs brackets: write sin(−30°) as [[keys:sin ( (−) 30 ) =]]. A negative exponent is different: [[keys:2.2 EXP (−) 6]] needs no brackets.\n' +
          '* The negative sign ranks below x² and powers: [[keys:(−) 5 x²]] means $-(5^2) = -25$, not $(-5)^2 = 25$.',
      },
      {
        type: 'keys',
        title: 'Power from a negative voltage: $P = V^2 / R$',
        caption: '−5 V across 10 Ω. The bracket round −5 makes the square apply to the negative number, giving 2.5 W — power in a resistor is never negative. Without it, [[keys:(−) 5 x² ÷ 10 =]] gives −2.5.',
        calc: '(-5)^2/10',
        unit: 'W',
      },
      {
        type: 'keys',
        title: 'An AC voltage at −30°: $v = 10 \\sin(-30°)$',
        caption: 'A 10 V peak sine wave, 30° before it crosses zero going up. The fx-115MS needs the brackets round (−) 30; the fx-991EX opens the bracket after sin for you, so you only close it.',
        calc: '10*sin(-30)',
        unit: 'V',
      },
      {
        type: 'text',
        md:
          '## π and multiplication\n\n' +
          '[[keys:SHIFT π]] gives π to the calculator’s full precision — never type 3.14. Put a [[key:×]] on each side of it: 2 × π × f × L reads like the formula and leaves nothing to the order of operations.\n\n' +
          'On the fx-991EX an answer that is a simple multiple of π stays exact, such as $20\\pi$. Press [[key:S⇔D]] for the decimal.',
      },
      {
        type: 'keys',
        title: 'Inductive reactance: $X_L = 2\\pi f L$',
        caption: '10 mH at 1 kHz. The fx-991EX answers $20\\pi$ exactly; S⇔D gives 62.83 Ω.',
        calc: '2*pi*1e3*10e-3',
        unit: 'Ω',
      },
      {
        type: 'text',
        md:
          '## Parallel resistors with x⁻¹\n\n' +
          '$R = \\frac{1}{1/R_1 + 1/R_2 + \\dots}$ is the reciprocal of a sum of reciprocals. [[key:x⁻¹]] is a Type A key, so type each resistor followed by x⁻¹, add them inside a bracket, then press x⁻¹ once more for the whole bracket.\n\n' +
          'Give every resistor in the same unit — all kΩ, say — and the answer comes out in that unit.',
      },
      {
        type: 'keys',
        title: '4.7 kΩ in parallel with 10 kΩ',
        caption: 'Answer in kΩ. For two resistors, product over sum gives the same 3.197 kΩ — with brackets again: [[keys:4.7 × 10 ÷ ( 4.7 + 10 ) =]].',
        calc: 'par(4.7,10)',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Use [[key:x⁻¹]] to find the resistance of 2.2 kΩ, 3.3 kΩ and 10 kΩ in parallel.',
          answer: 1.166,
          unit: 'kΩ',
          calc: 'par(2.2,3.3,10)',
          explain:
            'Key [[keys:( 2.2 x⁻¹ + 3.3 x⁻¹ + 10 x⁻¹ ) x⁻¹ =]] on either calculator. The fx-115MS shows 1.166077739; the fx-991EX shows $\\frac{330}{283}$ until you press S⇔D. ' +
            'The answer is **1.166 kΩ** — smaller than the smallest resistor, as a parallel combination must be.',
        },
      },
      {
        type: 'text',
        md: '## Fractions',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'fx-115MS: the ab/c key',
            md:
              '[[key:ab/c]] builds a fraction: [[keys:1 ab/c 6 + 1 ab/c 3 =]] shows `1⌟2.` — one half. The ⌟ separates the parts, so `1⌟2⌟3.` would be $1\\frac{2}{3}$.\n\n' +
              '* [[key:ab/c]] pressed after a result switches between fraction and decimal.\n' +
              '* [[keys:SHIFT d/c]] shows a mixed number as an improper fraction.\n' +
              '* A result that would need more than 10 characters, or any calculation that mixes in a decimal, comes out as a decimal.',
          },
          {
            title: 'fx-991EX: the ■/■ template',
            md:
              '[[key:■/■]] draws a fraction to fill in: [[keys:■/■ 1 ▼ 6 ▶ + ■/■ 1 ▼ 3 =]] shows $\\frac{1}{2}$.\n\n' +
              'In MathI/MathO the fx-991EX gives fractions even from ordinary division: 1 ÷ 6 + 1 ÷ 3 also answers $\\frac{1}{2}$. [[key:S⇔D]] switches to the decimal. ' +
              'Whether a fraction comes out mixed ($1\\frac{2}{3}$) or improper ($\\frac{5}{3}$) is the Fraction Result choice in SETUP.',
          },
        ],
      },
      {
        type: 'keys',
        title: '6 Ω and 3 Ω in parallel, as fractions',
        caption: 'The conductances add: $\\frac{1}{6} + \\frac{1}{3} = \\frac{1}{2}$ siemens. Pressing x⁻¹ straight after the result turns it back into a resistance.',
        calc: {
          steps: [
            {
              keys: { ms: '1 [ab/c] 6 [+] 1 [ab/c] 3 [=]', ex: '[■/■] 1 [▼] 6 [▶] [+] [■/■] 1 [▼] 3 [=]' },
              shows: { ms: '1⌟2.', ex: '$\\frac{1}{2}$' },
              label: 'Add the two fractions',
            },
            { keys: { ms: '[x⁻¹] [=]', ex: '[x⁻¹] [=]' }, shows: { ms: '2.', ex: '2' }, label: 'Reciprocal of the answer: 2 Ω' },
          ],
        },
      },
      {
        type: 'text',
        md:
          '## Editing instead of retyping\n\n' +
          'After [[key:=]] the calculation is still there. Press [[key:◀]] or [[key:▶]] to bring it back with a cursor in it, change what you need and press = again. ' +
          '[[key:▲]] steps back through earlier calculations, newest first. This is the **[[replay]]** function.\n\n' +
          '* **fx-115MS:** typing replaces the character under the cursor. [[key:DEL]] deletes the character at the cursor, and [[keys:SHIFT INS]] (INS is printed above DEL) switches to an insert cursor so that what you type is added instead.\n' +
          '* **fx-991EX:** what you type is inserted at the cursor, and [[key:DEL]] removes the character just before it.\n\n' +
          '[[key:AC]] clears the screen but not the list of earlier calculations, so ▲ still finds them.',
      },
      {
        type: 'example',
        title: 'Change one value',
        problem: 'You have just worked out the divider [[keys:9 × 6.8 ÷ ( 3.3 + 6.8 ) =]] = 6.059 V. Now R2 changes to 4.7 kΩ — in both places. Edit the line instead of retyping it.',
        steps: [
          'Press [[key:◀]]: the calculation comes back with a cursor in it.',
          'Move the cursor to the first 6.8 with [[key:◀]] and [[key:▶]].',
          'fx-115MS: type 4.7 over it — each digit replaces the one under the cursor, and 6.8 and 4.7 have the same length. fx-991EX: put the cursor just after 6.8, press [[key:DEL]] three times and type 4.7.',
          'Do the same for the second 6.8, then press [[key:=]].',
        ],
        answer: '5.2875 V. The fx-115MS shows `5.2875`; the fx-991EX shows $\\frac{423}{80}$ until you press S⇔D.',
      },
      {
        type: 'text',
        md:
          '## Chaining with Ans\n\n' +
          'Every = stores the result in **[[Ans]]**. Press an operator straight after a result and the calculator starts the next line with Ans; you can also press [[key:Ans]] anywhere in a line. ' +
          'Ans keeps more digits than the display shows, so chaining is more accurate than copying a rounded number back in.',
      },
      {
        type: 'keys',
        title: 'Series resistance, then the current',
        caption: 'Step 1 adds 2.2 kΩ and 4.7 kΩ. Step 2 divides 12 V by that total. Because 12 comes first, step 2 needs the [[key:Ans]] key; pressing ÷ 12 straight after the result would work out Ans ÷ 12 instead.',
        calc: {
          steps: [
            { expr: '2.2e3+4.7e3', unit: 'Ω', label: 'Total resistance, $R_1 + R_2$' },
            { expr: '12/Ans', label: 'Current, $I = V / R$' },
          ],
        },
        unit: 'A',
      },
      {
        type: 'text',
        md: '## Error messages\n\nAn error message locks the calculator until you deal with it. The two you will meet most:',
      },
      {
        type: 'table',
        head: ['Message', 'What it means', 'Typical causes', 'What to do'],
        rows: [
          ['**[[Syntax ERROR]]**', 'The keys do not make a valid calculation.', 'Two operators in a row (× ÷); EXP or ×10ˣ with no exponent after it; a bracket closed before anything was opened.', 'Press [[key:◀]] or [[key:▶]]: the cursor jumps to the problem. Fix it and press =.'],
          ['**[[Math ERROR]]**', 'The line is valid, but the answer cannot exist or is out of range.', 'A current of 0 in $R = V/I$; [[keys:0 x⁻¹]] for a 0 Ω resistor in parallel; √ or log of a negative number in ordinary calculations.', 'Check the values (including any stored in memory) and the brackets. ◀ or ▶ shows where it happened.'],
          ['**Stack ERROR** (fx-115MS)', 'Too many brackets and waiting operations at once.', 'A very long formula typed in one go.', 'Split it into steps chained with Ans.'],
        ],
        caption: '[[key:AC]] clears an error message. The fx-991EX shows the same kinds of message and also returns to the calculation with ◀ or ▶.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'You key $R = V / I$ as [[keys:9 ÷ 0 =]] because the meter read 0 mA. What does the calculator show?',
          choices: ['Math ERROR', 'Syntax ERROR', '0', 'A very large number'],
          answer: 0,
          explain: 'Dividing by zero is a valid line with an impossible answer: **Math ERROR**. Syntax ERROR is for lines that are not a valid calculation at all.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'The calculator follows its own order of operations: brackets, then x² and x⁻¹, powers, Type B functions, × ÷, + −. When in doubt, add brackets.',
          'A fraction bar is a pair of hidden brackets: [[keys:9 × 6.8 ÷ ( 3.3 + 6.8 ) =]] and [[keys:1 ÷ ( 2 × SHIFT π × f × C ) =]]. The fx-991EX fraction template [[key:■/■]] groups for you.',
          'Type A keys (x², x⁻¹, x!) follow their value; Type B keys (√, log, sin, (−)) come first. On the fx-115MS a Type B function takes only the next number unless you bracket.',
          '(−) is the negative sign, − subtracts. Bracket negative values inside a calculation on the fx-115MS: [[keys:( (−) 5 ) x²]].',
          'Parallel resistors: [[keys:( R1 x⁻¹ + R2 x⁻¹ ) x⁻¹ =]] with every resistor in the same unit.',
          'Fractions: [[key:ab/c]] on the fx-115MS, the ■/■ template on the fx-991EX; [[key:S⇔D]] or ab/c switches to a decimal.',
          'After =, ◀ or ▶ brings the calculation back to edit; ▲ steps through earlier ones; Ans carries a result into the next line.',
          'Syntax ERROR: the line is not valid — ◀ or ▶ finds the spot. Math ERROR: the answer cannot exist — check the values.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'For a divider you key [[keys:12 × 4.7 ÷ 10 + 4.7 =]] and get 10.34 V from a 12 V supply. What went wrong?',
        choices: ['The ÷ applied only to the 10: $R_1 + R_2$ needed brackets', 'The calculator was in radians', 'You needed the EXP key for kΩ', 'You should have pressed S⇔D'],
        answer: 0,
        explain: 'Without brackets the line means $\\frac{12 \\times 4.7}{10} + 4.7$. Type [[keys:12 × 4.7 ÷ ( 10 + 4.7 ) =]] for 3.837 V.',
      },
      {
        type: 'numeric',
        q: 'Use your calculator to find the reactance of a 47 µF capacitor at 60 Hz, $X_C = \\frac{1}{2\\pi f C}$.',
        answer: 56.44,
        unit: 'Ω',
        calc: '1/(2*pi*60*47e-6)',
        explain: 'Key [[keys:1 ÷ ( 2 × SHIFT π × 60 × 47 EXP (−) 6 ) =]] (×10ˣ for EXP on the fx-991EX): **56.44 Ω**.',
      },
      {
        type: 'numeric',
        q: 'What is the resistance of 1 kΩ, 1.5 kΩ and 2.2 kΩ in parallel?',
        answer: 0.4714,
        unit: 'kΩ',
        calc: 'par(1,1.5,2.2)',
        explain: 'Key [[keys:( 1 x⁻¹ + 1.5 x⁻¹ + 2.2 x⁻¹ ) x⁻¹ =]]: **0.4714 kΩ** (471 Ω). The fx-991EX shows $\\frac{33}{70}$ until you press S⇔D.',
      },
      {
        type: 'mcq',
        q: 'Which of these is keyed **after** its value (a Type A function)?',
        choices: ['[[key:x⁻¹]]', '[[key:√]]', '[[key:log]]', '[[key:sin]]'],
        answer: 0,
        explain: 'x⁻¹, x², x³ and x! follow the value they act on. √, log, sin and the other Type B functions come before it.',
      },
      {
        type: 'tf',
        q: 'On the fx-115MS, [[keys:√ 9 + 16 =]] gives 5.',
        answer: false,
        explain: 'The √ takes only the next number, so the line is √9 + 16 = 19. For $\\sqrt{9 + 16} = 5$ type [[keys:√ ( 9 + 16 ) =]]. (On the fx-991EX the √■ template would keep + 16 under the root until you press ▶.)',
      },
      {
        type: 'multi',
        q: 'Which of these lines give **Math ERROR**? (choose all that apply)',
        choices: ['[[keys:12 ÷ 0 =]]', '[[keys:( 0 x⁻¹ + 4.7 x⁻¹ ) x⁻¹ =]]', '[[keys:log 0 =]]', '[[keys:12 × ÷ 3 =]]', '[[keys:( (−) 4 ) x² =]]'],
        answer: [0, 1, 2],
        explain: 'Dividing by zero, the reciprocal of 0 and the log of 0 have no answer: Math ERROR. Two operators in a row is a Syntax ERROR, and $(-4)^2 = 16$ is perfectly fine.',
      },
      {
        type: 'match',
        q: 'Match each key with what it does.',
        pairs: [
          ['(−)', 'Types a negative sign'],
          ['−', 'Subtracts'],
          ['Ans', 'Puts the last result into the line'],
          ['◀ straight after =', 'Brings the calculation back to edit'],
        ],
        explain: '(−) and − are different keys. Ans holds the last result; ◀ or ▶ after = is the replay function.',
      },
      {
        type: 'order',
        q: 'Put the fx-115MS keys for $V_{out} = 9 \\cdot \\frac{6.8}{3.3 + 6.8}$ in order.',
        items: ['9', '×', '6.8', '÷', '(', '3.3 + 6.8', ')', '='],
        explain: 'The bracket opens right after ÷ and closes after the whole bottom: [[keys:9 × 6.8 ÷ ( 3.3 + 6.8 ) =]].',
      },
      {
        type: 'numeric',
        q: 'A −12 V rail is connected across a 48 Ω load. Key $P = V^2 / R$ with V = −12 V. What power does the load take?',
        answer: 3,
        unit: 'W',
        calc: '(-12)^2/48',
        explain: 'Key [[keys:( (−) 12 ) x² ÷ 48 =]]: **3 W**. Without the brackets, (−) 12 x² means $-(12^2)$ and gives −3.',
      },
      {
        type: 'mcq',
        q: 'A result is on the display. You press [[keys:÷ 2 =]]. What does the calculator work out?',
        choices: ['The last result divided by 2 (Ans ÷ 2)', '2 divided by the last result', '0 ÷ 2', 'Syntax ERROR'],
        answer: 0,
        explain: 'An operator pressed straight after a result starts the next line with Ans, so the line is Ans ÷ 2. For 2 ÷ Ans you must type [[keys:2 ÷ Ans =]].',
      },
      {
        type: 'numeric',
        q: 'A 1 kΩ and a 2.2 kΩ resistor are in series across 5 V. Add them first, then use [[keys:5 ÷ Ans =]]. What current flows?',
        answer: 1.5625,
        unit: 'mA',
        calc: ['1+2.2', '5/Ans'],
        explain: 'Step 1: [[keys:1 + 2.2 =]] gives 3.2 (kΩ). Step 2: [[keys:5 ÷ Ans =]] gives 1.5625 — volts over kilohms is milliamperes, so **1.5625 mA**.',
      },
      { type: 'gen', exercise: 'calc-parallel-xinv' },
      { type: 'gen', exercise: 'calc-reactance-brackets' },
      { type: 'gen', exercise: 'calc-chain-ans' },
    ],
  });

  /* ------------------------------------------------------------------ practice */

  const KOHM = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2, 10, 12, 15, 22, 33, 47, 68, 100];

  EL.exercise({
    id: 'calc-parallel-xinv',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Parallel resistors with x⁻¹',
    description: 'Two or three resistors in parallel, keyed as reciprocals with the x⁻¹ key.',
    difficulty: 1,
    generate(rng) {
      const n = rng.bool(0.5) ? 2 : 3;
      const rs = [];
      while (rs.length < n) {
        const r = rng.pick(KOHM);
        if (!rs.includes(r)) rs.push(r);
      }
      const R = 1 / rs.reduce((s, r) => s + 1 / r, 0);
      const calc = 'par(' + rs.map((r) => EL.calc.n(r)).join(',') + ')';
      const s = shows(calc);
      const list = rs.map((r) => r + ' kΩ');
      return {
        type: 'numeric',
        q: 'Use your calculator to find the resistance of ' + (n === 2 ? list.join(' and ') : list.slice(0, 2).join(', ') + ' and ' + list[2]) + ' in parallel.',
        answer: R,
        unit: 'kΩ',
        calc,
        hint: 'Type each resistor followed by x⁻¹, add them inside a bracket, and press x⁻¹ again for the whole bracket.',
        solution: [
          '$R = \\frac{1}{' + rs.map((r, i) => '1/R_' + (i + 1)).join(' + ') + '}$. All the resistors are in kΩ, so the answer is in kΩ too.',
          'Key [[keys:( ' + rs.map((r) => r + ' x⁻¹').join(' + ') + ' ) x⁻¹ =]] on either calculator.',
          (s ? 'The fx-115MS shows ' + lcd(s.ms) + '. ' : '') + exLine(s),
          '$R$ = **' + U.sig(R, 4) + ' kΩ** — smaller than the smallest resistor, as it must be.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'calc-reactance-brackets',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Reactance with π and brackets',
    description: 'Capacitive reactance $1/(2\\pi fC)$ or inductive reactance $2\\pi fL$, keyed with SHIFT π and a bracketed denominator.',
    difficulty: 2,
    generate(rng) {
      const freqs = [[50, '50', '50 Hz'], [60, '60', '60 Hz'], [400, '400', '400 Hz'], [1e3, '1e3', '1 kHz'], [2.5e3, '2.5e3', '2.5 kHz'], [10e3, '10e3', '10 kHz'], [100e3, '100e3', '100 kHz']];
      const [f, fCalc, fText] = rng.pick(freqs);
      const fKeys = fCalc.replace(/e(\d+)/, ' EXP $1');
      if (rng.bool(0.6)) {
        const caps = [[10e-9, '10e-9', '10 nF', '10 EXP (−) 9'], [47e-9, '47e-9', '47 nF', '47 EXP (−) 9'], [100e-9, '100e-9', '100 nF', '100 EXP (−) 9'], [220e-9, '220e-9', '220 nF', '220 EXP (−) 9'],
          [1e-6, '1e-6', '1 µF', '1 EXP (−) 6'], [4.7e-6, '4.7e-6', '4.7 µF', '4.7 EXP (−) 6'], [10e-6, '10e-6', '10 µF', '10 EXP (−) 6'], [47e-6, '47e-6', '47 µF', '47 EXP (−) 6']];
        const [C, cCalc, cText, cKeys] = rng.pick(caps);
        const X = 1 / (2 * Math.PI * f * C);
        const wrong = (1 / 2) * Math.PI * f * C;
        return {
          type: 'numeric',
          q: 'Use your calculator to find the reactance of a ' + cText + ' capacitor at ' + fText + ', $X_C = \\frac{1}{2\\pi f C}$.',
          answer: X,
          unit: 'Ω',
          calc: '1/(2*pi*' + fCalc + '*' + cCalc + ')',
          hint: 'Bracket the whole bottom: 1 ÷ ( 2 × π × f × C ). π is SHIFT π.',
          solution: [
            'The whole product $2\\pi f C$ is under the fraction bar, so it goes in brackets.',
            'fx-115MS: [[keys:1 ÷ ( 2 × SHIFT π × ' + fKeys + ' × ' + cKeys + ' ) =]]. On the fx-991EX press ×10ˣ wherever this shows EXP.',
            '$X_C$ = **' + U.fmt(X, 'Ω', { notation: 'engineering', digits: 4 }) + '**. Without the bracket you would get ' + U.sig(wrong, 3) + ' — a sign that the bracket is missing.',
          ],
        };
      }
      const inds = [[100e-6, '100e-6', '100 µH', '100 EXP (−) 6'], [470e-6, '470e-6', '470 µH', '470 EXP (−) 6'], [1e-3, '1e-3', '1 mH', '1 EXP (−) 3'], [4.7e-3, '4.7e-3', '4.7 mH', '4.7 EXP (−) 3'],
        [10e-3, '10e-3', '10 mH', '10 EXP (−) 3'], [33e-3, '33e-3', '33 mH', '33 EXP (−) 3'], [100e-3, '100e-3', '100 mH', '100 EXP (−) 3'], [1, '1', '1 H', '1']];
      const [L, lCalc, lText, lKeys] = rng.pick(inds);
      const X = 2 * Math.PI * f * L;
      const calc = '2*pi*' + fCalc + '*' + lCalc;
      const s = shows(calc);
      return {
        type: 'numeric',
        q: 'Use your calculator to find the reactance of a ' + lText + ' inductor at ' + fText + ', $X_L = 2\\pi f L$.',
        answer: X,
        unit: 'Ω',
        calc,
        hint: 'Multiply 2 × π × f × L, with π from SHIFT π and the prefixes entered with EXP (fx-115MS) or ×10ˣ (fx-991EX).',
        solution: [
          'Nothing is under a fraction bar here, so no brackets are needed — just put × between the factors.',
          'fx-115MS: [[keys:2 × SHIFT π × ' + fKeys + ' × ' + lKeys + ' =]]. On the fx-991EX press ×10ˣ wherever this shows EXP.',
          s && s.sd ? 'The fx-991EX keeps the answer exact: ' + lcd(s.ex) + '. Press [[key:S⇔D]] for ' + lcd(s.sd) + '.' : 'Both calculators show ' + (s ? lcd(s.ms) : 'the decimal') + '.',
          '$X_L$ = **' + U.fmt(X, 'Ω', { notation: 'engineering', digits: 4 }) + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'calc-chain-ans',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Chain two steps with Ans',
    description: 'Add series resistors, then use the Ans key to find the current from the total.',
    difficulty: 1,
    generate(rng) {
      const V = rng.pick([3.3, 5, 9, 12, 15, 24]);
      let R1, R2;
      do {
        R1 = rng.pick(KOHM);
        R2 = rng.pick(KOHM);
      } while (R1 === R2);
      const I = V / (R1 + R2);
      return {
        type: 'numeric',
        q: 'A ' + R1 + ' kΩ and a ' + R2 + ' kΩ resistor are in series across ' + V + ' V. Add the resistances first, then divide the voltage by **Ans**. What current flows, in mA?',
        answer: I,
        unit: 'mA',
        calc: [EL.calc.expr`${R1}+${R2}`, EL.calc.expr`${V}/Ans`],
        hint: 'Step 1: R1 + R2 =. Step 2: the voltage ÷ Ans =. Volts over kilohms gives milliamperes.',
        solution: [
          'Step 1: [[keys:' + R1 + ' + ' + R2 + ' =]] gives ' + U.sig(R1 + R2, 6) + ' (kΩ).',
          'Step 2: [[keys:' + V + ' ÷ Ans =]]. The voltage comes first, so press the [[key:Ans]] key; pressing ÷ straight after the result would divide the total by the voltage instead.',
          'Volts over kilohms is milliamperes: $I$ = **' + U.sig(I, 4) + ' mA**.',
        ],
      };
    },
  });
})();
