/* Calculator Skills — Lesson: Scientific and engineering notation (calc-notation), with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-basics';
  const LESSON = 'calc-notation';

  /** What each display shows for a calculation (Norm 1, then S⇔D and ENG where the keys box shows them). */
  function readout(calc, unit) {
    try {
      const p = EL.calc.plan(calc, { unit });
      const st = p.steps[p.steps.length - 1];
      return { ms: st.ms.lcd[0], msEng: st.ms.eng || null, ex: st.ex.lcd[0], exSd: st.ex.sd || null, exEng: st.ex.eng || null };
    } catch (e) {
      return null;
    }
  }
  /** A display reading as markdown: a formula stays a formula, anything else becomes `code`. */
  const lcd = (t) => (/^\$.*\$$/.test(t) ? t : '`' + t + '`');
  /** Solution lines describing both displays. */
  function displayLines(r) {
    if (!r) return [];
    const ms = 'fx-115MS: ' + lcd(r.ms) + (r.msEng ? ', and [[key:ENG]] gives ' + lcd(r.msEng) : '') + '.';
    let ex = 'fx-991EX: ' + lcd(r.ex);
    if (r.exSd) ex += ', [[key:S⇔D]] gives ' + lcd(r.exSd);
    if (r.exEng) ex += (r.exSd ? ', then ' : ', and ') + '[[key:ENG]] gives ' + lcd(r.exEng);
    return [ms, ex + '.'];
  }
  /** Keys for a number with a power of ten on each model: (4.7, -6) -> '4.7 EXP (−) 6' / '4.7 ×10ˣ (−) 6'. */
  const numKeys = (m, e, ms) => (e === 0 ? String(m) : m + (ms ? ' EXP ' : ' ×10ˣ ') + (e < 0 ? '(−) ' : '') + Math.abs(e));
  /** A quantity in words: (4.7, -6, 'F') -> '4.7 µF'. */
  const PFX = { 9: 'G', 6: 'M', 3: 'k', 0: '', '-3': 'm', '-6': 'µ', '-9': 'n', '-12': 'p' };
  const qty = (m, e, unit) => m + ' ' + PFX[e] + unit;
  /** Calculation text for m × 10^e: (4.7, -6) -> '4.7e-6'; e = 0 -> '4.7'. */
  const cnum = (m, e) => (e === 0 ? String(m) : m + 'e' + e);
  /** Value in a unit chosen from a list of [unit, scale], the first that gives at least 1. */
  function inUnit(v, units) {
    for (const [u, sc] of units) if (Math.abs(v) / sc >= 1) return [v / sc, u];
    const last = units[units.length - 1];
    return [v / last[1], last[0]];
  }

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Scientific and engineering notation',
    summary: 'Enter k, M, m, µ, n and p with EXP or ×10ˣ, read the exponent on each display, switch to engineering form with ENG, and control the digits with Fix, Sci, Norm and Rnd.',
    level: 'beginner',
    minutes: 35,
    objectives: [
      'Enter values with metric prefixes as powers of ten: k, M, m, µ, n and p with EXP (fx-115MS) or ×10ˣ (fx-991EX)',
      'Read the exponent of a result on the two-line display and on the natural textbook display',
      'Rewrite a result in engineering form with ENG, step back with SHIFT ←, and read it as a prefix',
      'Choose between Norm 1 and Norm 2, and use Fix and Sci to set the number of digits shown',
      'Round a result to a sensible number of significant figures without losing accuracy along the way',
      'Explain why the calculator keeps 12 digits inside, and what SHIFT Rnd changes',
    ],
    references: [
      { book: 'casio-ms', where: 'Before getting started… (Exponential Display Formats); Basic Calculations (Arithmetic Calculations; FIX, SCI, RND); Scientific Function Calculations (Engineering Notation Calculations); Technical Information (Input Ranges)' },
      { book: 'casio-ex', where: 'Entering a power of ten with ×10ˣ; Number Format (Fix, Sci, Norm); engineering notation (ENG); Engineer Symbol; rounding (Rnd); calculation precision' },
    ],
    tags: ['EXP', '×10ˣ', 'ENG', 'engineering notation', 'scientific notation', 'metric prefixes', 'Norm 1', 'Norm 2', 'Fix', 'Sci', 'Rnd', 'significant figures'],
    blocks: [
      {
        type: 'text',
        md:
          'Electronics values run from picofarads to megohms: twenty-four powers of ten between the smallest and the largest you meet every day. ' +
          'Your calculator handles them with one key — [[key:EXP]] on the fx-115MS, [[key:×10ˣ]] on the fx-991EX — and shows them back with an exponent. ' +
          'Use that key as your **prefix key** and you never have to count zeros again.',
      },
      {
        type: 'text',
        md:
          '## Prefixes are powers of ten\n\n' +
          'Each [[metric prefix]] is a power of ten, and the exponent is what you type after the power-of-ten key. Negative exponents use the negative-sign key [[key:(−)]], not the subtract key.',
      },
      {
        type: 'table',
        head: ['Prefix', 'Power', 'Example', 'fx-115MS', 'fx-991EX'],
        rows: [
          ['M (mega)', '$10^{6}$', '2.2 MΩ', '[[keys:2.2 EXP 6]]', '[[keys:2.2 ×10ˣ 6]]'],
          ['k (kilo)', '$10^{3}$', '4.7 kΩ', '[[keys:4.7 EXP 3]]', '[[keys:4.7 ×10ˣ 3]]'],
          ['m (milli)', '$10^{-3}$', '15 mA', '[[keys:15 EXP (−) 3]]', '[[keys:15 ×10ˣ (−) 3]]'],
          ['µ (micro)', '$10^{-6}$', '22 µF', '[[keys:22 EXP (−) 6]]', '[[keys:22 ×10ˣ (−) 6]]'],
          ['n (nano)', '$10^{-9}$', '100 nF', '[[keys:100 EXP (−) 9]]', '[[keys:100 ×10ˣ (−) 9]]'],
          ['p (pico)', '$10^{-12}$', '47 pF', '[[keys:47 EXP (−) 12]]', '[[keys:47 ×10ˣ (−) 12]]'],
        ],
        caption: 'Type the number exactly as it is written on the part, then the power-of-ten key and the prefix’s exponent. Never type × 10 before EXP or ×10ˣ: the key already means “times ten to the power”.',
      },
      {
        type: 'keys',
        title: 'Ohm’s law with prefixes: $V = I \\cdot R$',
        caption: '2.5 mA through 4.7 kΩ. Each value goes in exactly as written, with its prefix as a power of ten. The fx-991EX answers with an exact fraction first; S⇔D gives 11.75 V.',
        calc: '2.5e-3*4.7e3',
        unit: 'V',
      },
      {
        type: 'text',
        md:
          '## Reading the exponent\n\n' +
          'A result that is too small or too large for plain digits comes back with a power of ten. The two calculators write it differently, but it means the same.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'fx-115MS',
            md:
              'The mantissa fills the lower line and the exponent sits small at the top right, always with two digits: `1.515151515⁻⁰⁵` means $1.515151515 \\times 10^{-5}$.\n\n' +
              'The exponent is easy to overlook. Get into the habit of glancing at the top right corner every time.',
          },
          {
            title: 'fx-991EX',
            md:
              'The power of ten is written out: `1.515151515×10⁻⁵`.\n\n' +
              'In MathI/MathO the first answer may be an exact fraction such as $\\frac{1}{66000}$ — correct, but hard to read. Press [[key:S⇔D]] before you read the exponent.',
          },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'The exponent you did not see',
        md:
          'Reading `1.515151515⁻⁰⁵` as “1.5” is the most common calculator mistake in electronics — the answer is a hundred thousand times smaller. ' +
          'Before you write anything down, ask whether the size makes sense: a few volts across a few hundred kilohms must give microamperes, not amperes.',
      },
      {
        type: 'text',
        md:
          '## ENG: engineering form in one key\n\n' +
          'Scientific form, $1.515 \\times 10^{-5}$, is correct but does not match any prefix. [[Engineering notation]] uses only powers of ten that are multiples of three, so the exponent *is* the prefix: $15.15 \\times 10^{-6}$ is 15.15 µ.\n\n' +
          'Press [[key:ENG]] after a result and the calculator rewrites it that way. Each further press of ENG moves the decimal point three more places and lowers the exponent by three. ' +
          '[[keys:SHIFT ←]] (← is printed above ENG) goes the other way. The value never changes, only the way it is written.',
      },
      {
        type: 'keys',
        title: 'Current through a high resistance: $I = 5\\text{ V} / 330\\text{ kΩ}$',
        caption: 'The plain result has exponent −5, which is not a prefix. ENG turns it into $15.15 \\times 10^{-6}$: read it as **15.15 µA**.',
        calc: '5/330e3',
        unit: 'A',
      },
      {
        type: 'table',
        head: ['Exponent after ENG', '3', '0', '−3', '−6', '−9', '−12'],
        rows: [['Read it as', 'k (kilo)', 'no prefix', 'm (milli)', 'µ (micro)', 'n (nano)', 'p (pico)']],
        caption: 'Exponents of 6 and 9 are M (mega) and G (giga).',
      },
      {
        type: 'keys',
        title: 'Choosing the prefix you want: ENG and SHIFT ←',
        caption: 'A capacitor for a 47 ms time constant with 100 Ω: $C = \\tau / R$. ENG gives 470 µF; SHIFT ← shows the same value as 0.47 mF. Use whichever matches the parts list.',
        calc: {
          steps: [
            { expr: '47e-3/100', label: 'Work it out, then press ENG' },
            {
              keys: { ms: '[SHIFT][←]', ex: '[SHIFT][←]' },
              shows: { ms: '0.47⁻⁰³', ex: '0.47×10⁻³' },
              label: 'SHIFT ← moves the point the other way: 0.47 mF',
            },
          ],
        },
        unit: 'F',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 470 µA current flows through a 3.3 kΩ resistor. Enter both values with their prefixes and find the voltage across it.',
          answer: 1.551,
          unit: 'V',
          calc: '470e-6*3.3e3',
          explain:
            'fx-115MS: [[keys:470 EXP (−) 6 × 3.3 EXP 3 =]]; fx-991EX: the same with ×10ˣ. The answer is **1.551 V** (the fx-991EX shows $\\frac{1551}{1000}$ until you press S⇔D). ' +
            'µ × k = m, so you could also have worked it as 0.470 mA × 3.3 kΩ.',
        },
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Squaring a value with a prefix',
        md:
          'For $I^2 R$ with I = 3.5 mA, put the current in brackets before squaring: [[keys:( 3.5 EXP (−) 3 ) x² × 2.2 EXP 3 =]] (×10ˣ on the fx-991EX) gives 26.95 mW. ' +
          'The bracket makes it certain that x² squares the whole number, power of ten included, on either calculator.',
      },
      {
        type: 'text',
        md:
          '## Norm 1 and Norm 2\n\n' +
          'In the normal number format, **Norm**, the calculator decides by itself when to switch to a power of ten. There are two versions:\n\n' +
          '* **Norm 1** (the course setting) switches for anything smaller than 0.01, and for whole numbers of more than 10 digits.\n' +
          '* **Norm 2** keeps plain decimals down to $10^{-9}$, as long as they fit on the display.\n\n' +
          'Norm 1 is easier to read for electronics: `4.7⁻⁰⁵` is quicker to take in than `0.000047`, and ENG works from either.',
      },
      {
        type: 'table',
        head: ['Value', 'Norm 1 (fx-115MS)', 'Norm 2 (fx-115MS)', 'Norm 1 (fx-991EX)'],
        rows: [
          ['4.7 mA', '`4.7⁻⁰³`', '`0.0047`', '`4.7×10⁻³`'],
          ['47 µF', '`4.7⁻⁰⁵`', '`0.000047`', '`4.7×10⁻⁵`'],
          ['33 nF', '`3.3⁻⁰⁸`', '`0.000000033`', '`3.3×10⁻⁸`'],
          ['47 pF', '`4.7⁻¹¹`', '`4.7⁻¹¹`', '`4.7×10⁻¹¹`'],
          ['0.25 A', '`0.25`', '`0.25`', '`0.25` (or $\\frac{1}{4}$ before S⇔D)'],
        ],
        caption: 'The same values in Norm 1 and Norm 2. Change it on the fx-115MS with MODE (Fix Sci Norm screen, 3, then 1 or 2) and on the fx-991EX in SETUP → Number Format → Norm.',
      },
      {
        type: 'text',
        md:
          '## Fix and Sci: choosing the digits shown\n\n' +
          '* **Fix** shows a fixed number of decimal places: Fix 2 shows 3.84 for 3.836734694.\n' +
          '* **Sci** shows a fixed number of significant digits in scientific form: Sci 3 shows $3.84 \\times 10^{0}$.\n\n' +
          'A **FIX** or **SCI** indicator appears at the top of the display while either is on. Both change only what you see: the calculator still keeps its full result inside. Go back to Norm 1 when you are done.',
      },
      {
        type: 'keys',
        title: 'Fix 3, the hidden digits, and SHIFT Rnd',
        caption:
          'Ten volts shared by three equal resistors: 3.333 V each with Fix 3. Add three of them back and you get exactly 10 — the calculator used every digit it kept, not the three it showed. ' +
          '[[keys:SHIFT Rnd]] rounds the kept value to what is shown, and then the sum is 9.999. Written out, because Fix changes the display.',
        calc: {
          steps: [
            { keys: { ms: '[MODE] {press until Fix Sci Norm shows} 1 3', ex: '[SHIFT][SETUP] {Number Format} {Fix} 3' }, label: 'Fix 3: three decimal places (FIX at the top)' },
            { keys: { ms: '10 [÷] 3 [=]', ex: '10 [÷] 3 [=]' }, shows: { ms: '3.333', ex: '3.333' }, label: 'One third of 10 V', note: { ex: 'If the fx-991EX shows $\\frac{10}{3}$, press S⇔D.' } },
            { keys: { ms: '[×] 3 [=]', ex: '[×] 3 [=]' }, shows: { ms: '10.000', ex: '10.000' }, label: 'Times 3: exactly 10, because all the digits were kept' },
            {
              keys: { ms: '10 [÷] 3 [=] [SHIFT][Rnd]', ex: '10 [÷] 3 [=] [SHIFT][Rnd] [=]' },
              shows: { ms: '3.333', ex: '3.333' },
              label: 'Again, then round the kept value to the 3 places shown',
              note: { ex: 'On the fx-991EX Rnd works on Ans; = applies it.' },
            },
            { keys: { ms: '[×] 3 [=]', ex: '[×] 3 [=]' }, shows: { ms: '9.999', ex: '9.999' }, label: 'Times 3 now gives 9.999' },
            { keys: { ms: '[MODE] {press until Fix Sci Norm shows} 3 1', ex: '[SHIFT][SETUP] {Number Format} {Norm} {Norm 1}' }, label: 'Back to Norm 1' },
          ],
        },
      },
      {
        type: 'text',
        md:
          '## Twelve digits inside, ten on show\n\n' +
          'The fx-115MS shows at most 10 digits but calculates with 12; the fx-991EX also keeps more digits than it shows. **Ans** and the memories store the full value. ' +
          'That is why chaining with Ans is better than retyping a displayed result, and why you should round only the **final** answer.\n\n' +
          'Rnd exists for the rare case where you *want* the rounded value to carry on — matching a hand calculation, say, or money. In electronics you almost never do.',
      },
      {
        type: 'text',
        md:
          '## How many digits to write down\n\n' +
          'A 5 % resistor is known to about two significant figures, a 1 % resistor to about three. Writing a current as 1.515151515 µA claims a precision no circuit has. ' +
          'Keep every digit inside the calculator while you work, then round the final answer to **three [[significant figures]]** unless you have a reason to do otherwise.',
      },
      {
        type: 'table',
        head: ['Calculator shows', 'Read with its prefix', 'Three significant figures'],
        rows: [
          ['`1.598639456`', '1.598639456 V', '**1.60 V** (the zero counts: it says “not 1.59 or 1.61”)'],
          ['`15.15151515⁻⁰⁶` (after ENG)', '15.15151515 µA', '**15.2 µA**'],
          ['`5.03292121⁰³` (after ENG)', '5.03292121 kHz', '**5.03 kHz**'],
          ['`470.⁻⁰⁶` (after ENG)', '470 µF', '**470 µF**'],
          ['`0.471428571`', '0.471428571 kΩ', '**0.471 kΩ**, better written **471 Ω**'],
        ],
        caption: 'Count significant figures from the first non-zero digit. Look at the next digit to decide: 5 or more rounds up.',
      },
      {
        type: 'example',
        title: 'Resonant frequency, read in kHz',
        problem: 'Find the resonant frequency of a 10 mH inductor with a 100 nF capacitor, $f = \\frac{1}{2\\pi\\sqrt{LC}}$, and give it to three significant figures.',
        steps: [
          'Bracket the whole bottom, and put L × C under the root: on the fx-115MS [[keys:1 ÷ ( 2 × SHIFT π × √ ( 10 EXP (−) 3 × 100 EXP (−) 9 ) ) =]].',
          'On the fx-991EX: [[keys:1 ÷ ( 2 × SHIFT π × √■ 10 ×10ˣ (−) 3 × 100 ×10ˣ (−) 9 ▶ ) =]] — ▶ leaves the root before the closing bracket.',
          'Both show `5032.92121`. Press [[key:ENG]]: `5.03292121⁰³` (fx-115MS) or `5.03292121×10³` (fx-991EX), so the frequency is in kHz.',
          'Round to three significant figures: 5.03 kHz.',
        ],
        answer: '**5.03 kHz**',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Find the time constant $\\tau = RC$ of a 47 kΩ resistor and a 220 nF capacitor. Give it in milliseconds.',
          answer: 10.34,
          unit: 'ms',
          calc: '47e3*220e-9',
          explain:
            'Key [[keys:47 EXP 3 × 220 EXP (−) 9 =]] (×10ˣ on the fx-991EX, then S⇔D if a fraction appears). The display shows `0.01034`; [[key:ENG]] gives $10.34 \\times 10^{-3}$, so **10.34 ms**.',
        },
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The fx-115MS shows `6.8⁻⁰⁵` for a capacitance in farads. What does it show after you press [[key:ENG]]?',
          choices: ['`68.⁻⁰⁶` — 68 µF', '`0.068⁻⁰³` — 0.068 mF', '`680.⁻⁰⁷`', '`6.8⁻⁰⁵` — ENG has no effect'],
          answer: 0,
          explain: 'ENG picks the multiple of three at or below the exponent: −6. The point moves one place right, so 6.8 becomes 68: **68 µF**. SHIFT ← would then show 0.068⁻⁰³.',
        },
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'fx-991EX: Engineer Symbol',
        md:
          'The fx-991EX has a SETUP option, **Engineer Symbol**. With it on, results written with ENG show a prefix letter such as k, m or µ in place of the ×10 power, so 15.15 µA reads almost as you would write it. ' +
          'It changes only the display; the keys in this course stay the same. The course does not use engineering symbols on the fx-115MS: EXP and ENG do the job.',
      },
      {
        type: 'keypoints',
        items: [
          'Prefixes are powers of ten: k = 3, M = 6, m = −3, µ = −6, n = −9, p = −12. Type them after [[key:EXP]] (fx-115MS) or [[key:×10ˣ]] (fx-991EX), with [[key:(−)]] for the minus.',
          'Never type × 10 before the power-of-ten key: [[keys:4.7 EXP 3]] already means 4.7 × 10³.',
          'The fx-115MS shows the exponent small at the top right (`⁻⁰⁵`); the fx-991EX writes `×10⁻⁵`, after S⇔D if it first gives a fraction. Always look at the exponent.',
          '[[key:ENG]] rewrites a result with an exponent that is a multiple of three, which you read as a prefix; [[keys:SHIFT ←]] goes the other way.',
          'Norm 1 (course setting) switches to a power of ten below 0.01; Norm 2 only below $10^{-9}$. Fix sets decimal places, Sci sets significant digits; neither changes the value kept inside.',
          'The calculator keeps more digits than it shows. Chain with Ans, round only the final answer — three significant figures suits most electronics — and use SHIFT Rnd only when you really want the rounded value to carry on.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'How do you enter 47 nF on the fx-115MS?',
        choices: ['[[keys:47 EXP (−) 9]]', '[[keys:47 × 10 EXP (−) 9]]', '[[keys:47 EXP 9]]', '[[keys:47 EXP − 9]]'],
        answer: 0,
        explain: 'n is $10^{-9}$: the number, then EXP, then the negative sign (−) and 9. × 10 EXP would make it ten times too big, and the subtract key − is not the negative sign.',
      },
      {
        type: 'numeric',
        q: 'Find the resonant frequency of 10 mH and 100 nF, $f = \\frac{1}{2\\pi\\sqrt{LC}}$, in kHz.',
        answer: 5.033,
        unit: 'kHz',
        calc: '1/(2*pi*sqrt(10e-3*100e-9))',
        explain: 'Key [[keys:1 ÷ ( 2 × SHIFT π × √ ( 10 EXP (−) 3 × 100 EXP (−) 9 ) ) =]] on the fx-115MS (on the fx-991EX, ×10ˣ and the √■ template, ▶ before the last bracket). 5032.92121 Hz; ENG reads it as **5.033 kHz**.',
      },
      {
        type: 'numeric',
        q: 'What current flows when 5 V is applied across 2.2 MΩ? Give it in µA.',
        answer: 2.273,
        unit: 'µA',
        calc: '5/2.2e6',
        explain: 'Key [[keys:5 ÷ 2.2 EXP 6 =]]: `2.272727273⁻⁰⁶` — the exponent is already −6, so it reads as **2.273 µA**.',
      },
      {
        type: 'tf',
        q: 'Each press of [[key:ENG]] moves the decimal point three places and changes the exponent by three, without changing the value.',
        answer: true,
        explain: 'ENG changes only how the number is written: 0.0047 becomes $4.7 \\times 10^{-3}$, then $4700 \\times 10^{-6}$ on the next press. SHIFT ← goes the other way.',
      },
      {
        type: 'match',
        q: 'Match each prefix with the exponent you type after EXP or ×10ˣ.',
        pairs: [['k (kilo)', '3'], ['M (mega)', '6'], ['µ (micro)', '(−) 6'], ['p (pico)', '(−) 12']],
        explain: 'Positive exponents for the big prefixes, negative ones — typed with (−) — for the small ones.',
      },
      {
        type: 'mcq',
        q: 'Working out a current, the fx-115MS shows `1.515151515⁻⁰⁵`. What is the current?',
        choices: ['15.15 µA', '1.515 mA', '1.515 A', '151.5 µA'],
        answer: 0,
        explain: '$1.515 \\times 10^{-5}$ A = $15.15 \\times 10^{-6}$ A = **15.15 µA**. Press ENG to let the calculator do the shift.',
      },
      {
        type: 'multi',
        q: 'Which of these change only how a result is **displayed**, leaving the value the calculator keeps unchanged? (choose all that apply)',
        choices: ['Fix 3', '[[key:ENG]]', 'Norm 2', '[[keys:SHIFT Rnd]]', 'Typing the displayed digits back into a new calculation'],
        answer: [0, 1, 2],
        explain: 'Fix, Sci, Norm and ENG are display settings. SHIFT Rnd rounds the kept value itself, and retyping the shown digits throws the hidden ones away too.',
      },
      {
        type: 'order',
        q: 'Put these fx-115MS readings (all in farads) in order from the **smallest** to the **largest**.',
        items: ['`3.3⁻⁰⁹`', '`470.⁻⁰⁹`', '`2.2⁻⁰⁶`', '`68.⁻⁰⁶`', '`1.⁻⁰³`'],
        explain: '3.3 nF, 470 nF, 2.2 µF, 68 µF, 1 mF. Compare the exponents first, then the digits.',
      },
      {
        type: 'numeric',
        q: 'With Fix 3 set, you key 10 ÷ 3 =, press [[keys:SHIFT Rnd]], and then × 3 =. What number does the display show?',
        answer: 9.999,
        tolerance: 0,
        calc: [{ expr: '3.333*3', label: 'After Rnd the kept value is 3.333, so × 3 = works on 3.333' }],
        explain: 'Rnd replaced the kept 3.33333333333 with the shown 3.333, so the sum is **9.999**. Without Rnd the answer would have been 10.000.',
      },
      {
        type: 'mcq',
        q: 'Which number format shows 0.0047 as `4.7⁻⁰³` on the fx-115MS?',
        choices: ['Norm 1', 'Norm 2', 'Fix 4', 'Fix 2'],
        answer: 0,
        explain: 'Norm 1 switches to a power of ten for anything below 0.01. Norm 2 would show 0.0047, Fix 4 shows 0.0047 and Fix 2 shows 0.00.',
      },
      {
        type: 'numeric',
        q: 'A 2.2 kΩ resistor has 7.7 V across it. Find the power, $P = V^2 / R$, in mW.',
        answer: 26.95,
        unit: 'mW',
        calc: '7.7^2/2.2e3',
        explain: 'Key [[keys:7.7 x² ÷ 2.2 EXP 3 =]] (×10ˣ on the fx-991EX): `0.02695`, and ENG gives $26.95 \\times 10^{-3}$ — **26.95 mW**, or 27.0 mW to three significant figures.',
      },
      { type: 'gen', exercise: 'calc-prefix-ohms' },
      { type: 'gen', exercise: 'calc-time-constant' },
      { type: 'gen', exercise: 'calc-resonance-eng' },
    ],
  });

  /* ------------------------------------------------------------------ practice */

  EL.exercise({
    id: 'calc-prefix-ohms',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Ohm’s law with prefixes',
    description: 'Enter mA, µA, kΩ and MΩ as powers of ten and read the answer with ENG.',
    difficulty: 1,
    generate(rng) {
      if (rng.bool(0.5)) {
        // I = V / R
        const V = rng.pick([1.5, 3.3, 5, 9, 12, 24]);
        const big = rng.bool(0.4);
        const Rm = big ? rng.pick([1, 1.5, 2.2, 3.3, 4.7, 10]) : rng.pick([1.2, 2.7, 3.9, 5.6, 8.2, 15, 39, 82, 120, 270, 560]);
        const Re = big ? 6 : 3;
        const I = V / (Rm * Math.pow(10, Re));
        const [ans, unit] = inUnit(I, [['A', 1], ['mA', 1e-3], ['µA', 1e-6], ['nA', 1e-9]]);
        const calc = V + '/' + cnum(Rm, Re);
        return {
          type: 'numeric',
          q: 'What current flows when ' + V + ' V is applied across ' + qty(Rm, Re, 'Ω') + '? Enter the resistance with its prefix and give the current in ' + unit + '.',
          answer: ans,
          unit,
          calc,
          hint: big ? 'M is 10⁶: type EXP 6 (fx-115MS) or ×10ˣ 6 (fx-991EX) after the number.' : 'k is 10³: type EXP 3 (fx-115MS) or ×10ˣ 3 (fx-991EX) after the number.',
          solution: [
            '$I = V / R$, with ' + qty(Rm, Re, 'Ω') + ' = $' + Rm + ' \\times 10^{' + Re + '}$ Ω.',
            'fx-115MS: [[keys:' + V + ' ÷ ' + numKeys(Rm, Re, true) + ' =]]; fx-991EX: [[keys:' + V + ' ÷ ' + numKeys(Rm, Re, false) + ' =]].',
          ].concat(displayLines(readout(calc, 'A')), ['$I$ = **' + U.sig(ans, 4) + ' ' + unit + '**.']),
        };
      }
      // V = I * R
      const small = rng.bool(0.5);
      const Im = small ? rng.pick([15, 33, 50, 82, 120, 250, 470]) : rng.pick([1.2, 1.5, 2.5, 3.3, 4.5, 8, 12]);
      const Ie = small ? -6 : -3;
      const Rm = rng.pick([1, 1.8, 2.2, 3.3, 4.7, 6.8, 10, 22, 47, 100]);
      const Re = 3;
      const V = Im * Math.pow(10, Ie) * Rm * 1e3;
      const [ans, unit] = inUnit(V, [['V', 1], ['mV', 1e-3]]);
      const calc = cnum(Im, Ie) + '*' + cnum(Rm, Re);
      return {
        type: 'numeric',
        q: 'A current of ' + qty(Im, Ie, 'A') + ' flows through a ' + qty(Rm, Re, 'Ω') + ' resistor. Enter both values with their prefixes and find the voltage across it, in ' + unit + '.',
        answer: ans,
        unit,
        calc,
        hint: (small ? 'µ is 10⁻⁶' : 'm is 10⁻³') + ' and k is 10³. Use (−) for the negative exponent.',
        solution: [
          '$V = I \\cdot R$ = $' + Im + ' \\times 10^{' + Ie + '}$ A × $' + Rm + ' \\times 10^{3}$ Ω.',
          'fx-115MS: [[keys:' + numKeys(Im, Ie, true) + ' × ' + numKeys(Rm, Re, true) + ' =]]; fx-991EX: [[keys:' + numKeys(Im, Ie, false) + ' × ' + numKeys(Rm, Re, false) + ' =]].',
        ].concat(displayLines(readout(calc, 'V')), ['$V$ = **' + U.sig(ans, 4) + ' ' + unit + '**.']),
      };
    },
  });

  EL.exercise({
    id: 'calc-time-constant',
    subcategory: SUB,
    lesson: LESSON,
    title: 'RC time constant in engineering form',
    description: 'Multiply a resistance and a capacitance entered with prefixes, and read τ in ms or µs with ENG.',
    difficulty: 1,
    generate(rng) {
      const Rs = [[1, 3], [2.2, 3], [4.7, 3], [10, 3], [22, 3], [47, 3], [100, 3], [220, 3], [470, 3], [1, 6], [2.2, 6]];
      const Cs = [[100, -12], [470, -12], [1, -9], [4.7, -9], [10, -9], [33, -9], [100, -9], [220, -9], [470, -9], [1, -6], [2.2, -6], [10, -6], [47, -6], [100, -6]];
      let Rm, Re, Cm, Ce, tau;
      do {
        [Rm, Re] = rng.pick(Rs);
        [Cm, Ce] = rng.pick(Cs);
        tau = Rm * Math.pow(10, Re) * Cm * Math.pow(10, Ce);
      } while (tau > 50);
      const [ans, unit] = inUnit(tau, [['s', 1], ['ms', 1e-3], ['µs', 1e-6], ['ns', 1e-9]]);
      const calc = cnum(Rm, Re) + '*' + cnum(Cm, Ce);
      return {
        type: 'numeric',
        q: 'Find the time constant $\\tau = RC$ of a ' + qty(Rm, Re, 'Ω') + ' resistor and a ' + qty(Cm, Ce, 'F') + ' capacitor. Give it in ' + unit + '.',
        answer: ans,
        unit,
        calc,
        hint: 'Enter each value with its prefix as a power of ten, multiply, and press ENG to read the prefix of the answer.',
        solution: [
          '$\\tau = R \\cdot C$ = $' + Rm + ' \\times 10^{' + Re + '}$ Ω × $' + Cm + ' \\times 10^{' + Ce + '}$ F.',
          'fx-115MS: [[keys:' + numKeys(Rm, Re, true) + ' × ' + numKeys(Cm, Ce, true) + ' =]]; fx-991EX: [[keys:' + numKeys(Rm, Re, false) + ' × ' + numKeys(Cm, Ce, false) + ' =]].',
        ].concat(displayLines(readout(calc, 's')), ['$\\tau$ = **' + U.sig(ans, 4) + ' ' + unit + '**.']),
      };
    },
  });

  EL.exercise({
    id: 'calc-resonance-eng',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Resonant frequency read with ENG',
    description: 'Key $f = 1/(2\\pi\\sqrt{LC})$ with prefixed values and read the answer in kHz or MHz.',
    difficulty: 2,
    generate(rng) {
      const Ls = [[10, -6], [22, -6], [47, -6], [100, -6], [220, -6], [470, -6], [1, -3], [2.2, -3], [10, -3], [47, -3]];
      const Cs = [[10, -12], [47, -12], [100, -12], [220, -12], [470, -12], [1, -9], [4.7, -9], [10, -9], [47, -9], [100, -9], [470, -9]];
      const [Lm, Le] = rng.pick(Ls);
      const [Cm, Ce] = rng.pick(Cs);
      const L = Lm * Math.pow(10, Le), C = Cm * Math.pow(10, Ce);
      const f = 1 / (2 * Math.PI * Math.sqrt(L * C));
      const [ans, unit] = inUnit(f, [['MHz', 1e6], ['kHz', 1e3], ['Hz', 1]]);
      const calc = '1/(2*pi*sqrt(' + cnum(Lm, Le) + '*' + cnum(Cm, Ce) + '))';
      return {
        type: 'numeric',
        q: 'Find the resonant frequency of a ' + qty(Lm, Le, 'H') + ' inductor and a ' + qty(Cm, Ce, 'F') + ' capacitor, $f = \\frac{1}{2\\pi\\sqrt{LC}}$. Give it in ' + unit + '.',
        answer: ans,
        unit,
        calc,
        hint: 'Bracket the whole bottom of the fraction; put L × C under the root. Read the answer with ENG.',
        solution: [
          'Everything below the fraction bar goes in one bracket, and L × C goes under the root.',
          'fx-115MS: [[keys:1 ÷ ( 2 × SHIFT π × √ ( ' + numKeys(Lm, Le, true) + ' × ' + numKeys(Cm, Ce, true) + ' ) ) =]]',
          'fx-991EX: [[keys:1 ÷ ( 2 × SHIFT π × √■ ' + numKeys(Lm, Le, false) + ' × ' + numKeys(Cm, Ce, false) + ' ▶ ) =]] — ▶ leaves the root before the closing bracket.',
        ].concat(displayLines(readout(calc, 'Hz')), ['$f$ = **' + U.sig(ans, 4) + ' ' + unit + '**' + (unit === 'Hz' ? '.' : ' (' + U.fmt(f, 'Hz', { notation: 'engineering', digits: 3 }) + ' to three significant figures).')]),
      };
    },
  });
})();
