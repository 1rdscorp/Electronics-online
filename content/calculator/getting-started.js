/* Calculator Skills — Lesson: Meet the fx-115MS and fx-991EX (calc-getting-started), with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-basics';
  const LESSON = 'calc-getting-started';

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
  /** "4.7" -> "4.7", "10" -> "10" (kΩ values written as typed). */
  const k = (v) => String(v);

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Meet the fx-115MS and fx-991EX',
    summary: 'Find your way around both Casio calculators: the two displays, SHIFT and ALPHA, modes and menus, a setup for this course, resetting, and how the course shows keys.',
    level: 'beginner',
    minutes: 30,
    objectives: [
      'Read a result on the two-line display of the fx-115MS and on the natural textbook display of the fx-991EX, including a power of ten',
      'Find a SHIFT or ALPHA function from the label printed above a key',
      'Reach ordinary calculations and the setup screens: MODE on the fx-115MS, MENU and SETUP on the fx-991EX',
      'Set up both calculators the way this course assumes: COMP or Calculate, degrees, Norm 1, and MathI/MathO on the fx-991EX',
      'Turn an exact fx-991EX answer into a decimal with S⇔D',
      'Reset either calculator when it behaves unexpectedly',
      'Use the keys boxes of this course and check the power-of-ten key with 2 ×10ˣ 3 + 1 = 2001',
    ],
    references: [
      { book: 'casio-ms', where: 'Two-line Display; Before getting started… (Modes, Exponential Display Formats, Initializing the Calculator); Technical Information (When you have a problem)' },
      { book: 'casio-ex', where: 'The display; SHIFT and ALPHA keys; MENU and the calculation apps; SETUP (Input/Output, Angle Unit, Number Format); RESET' },
    ],
    tags: ['fx-115MS', 'fx-991EX', 'calculator setup', 'MODE', 'SETUP', 'SHIFT', 'ALPHA', 'S⇔D', 'reset'],
    blocks: [
      {
        type: 'text',
        md:
          'This track is about the calculator side of electronics: how to get a formula such as $\\frac{1}{2\\pi fC}$ into a Casio **fx-115MS** or **fx-991EX**, and how to read what comes back. ' +
          'Every keys box in the course shows both calculators side by side, so it does not matter which one you own — or whether you own both.\n\n' +
          'From a distance the two look alike, but they work differently. The fx-115MS is the older design with a two-line display. ' +
          'The fx-991EX (one of Casio’s ClassWiz models) has a sharp natural textbook display and keeps most of its features in menus. ' +
          'This lesson finds your way around both and sets them up the way the rest of the course expects.',
      },
      {
        type: 'text',
        md: '## Two kinds of display',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'fx-115MS: two lines',
            md:
              'The **upper line** shows what you typed; a long calculation scrolls sideways. The **lower line** shows the result, up to 10 digits.\n\n' +
              '* Whole numbers carry a decimal point: three hundred and fifty shows as `350.`\n' +
              '* A power of ten appears as a small number at the top right of the result: `2.553191489⁻⁰³` means $2.553191489 \\times 10^{-3}$.\n' +
              '* Small indicators across the top show the state, for example **S** after SHIFT, **A** after ALPHA, **D** for degrees, **FIX** or **SCI** for a number format.',
          },
          {
            title: 'fx-991EX: natural textbook display',
            md:
              'Your input appears as it would in a textbook: fractions stacked, square roots drawn over their contents, powers raised. The result appears below it.\n\n' +
              '* With the usual input/output setting, **[[MathI/MathO]]**, the answer is **exact** when it can be: $\\frac{3}{1175}$, $\\sqrt{2}$, $20\\pi$. The [[key:S⇔D]] key turns it into a decimal.\n' +
              '* A power of ten is written out: `2.553191489×10⁻³`.\n' +
              '* Small icons across the top show the state, such as **S** after SHIFT, **A** after ALPHA and **D** for degrees.',
          },
        ],
      },
      {
        type: 'keys',
        title: 'A first calculation: an LED series resistor',
        caption:
          'A 9 V battery drives an LED that drops 2 V, and you want 20 mA through it. The resistor must drop the other 7 V, so $R = (9 - 2) \\div 0.02$. ' +
          'Press **Play the keys** to watch each display fill in.',
        calc: '(9-2)/0.02',
        unit: 'Ω',
      },
      {
        type: 'keys',
        title: 'A result with a power of ten — and an exact fraction',
        caption:
          'The current in a 4.7 kΩ resistor across 12 V. Copy the keys for now; the power-of-ten key gets a lesson of its own. ' +
          'The fx-115MS shows the exponent small at the top right. The fx-991EX first answers with the exact fraction; [[key:S⇔D]] gives the decimal. Both mean 2.553 mA.',
        calc: '12/4.7e3',
        unit: 'A',
      },
      {
        type: 'text',
        md:
          '## SHIFT, ALPHA and the labels above the keys\n\n' +
          'Most keys do more than one job. The main function is printed on the key itself. The smaller labels printed **above** a key are reached with a prefix key:\n\n' +
          '* [[key:SHIFT]] and then the key gives the function printed above it in the same colour as the SHIFT key.\n' +
          '* [[key:ALPHA]] and then the key gives the letter or symbol printed in the ALPHA colour — mostly the memory letters A to F, X, Y and M.\n\n' +
          'Press the prefix key, let go, then press the key. While SHIFT or ALPHA is waiting, an **S** or an **A** shows at the top of the display.\n\n' +
          'This course writes a SHIFT function as SHIFT followed by the label printed above the key, so [[keys:SHIFT π]] means “press SHIFT, then the key with π printed above it”. ' +
          'The label is the same on both calculators even when the key underneath differs: π sits above [[key:EXP]] on the fx-115MS and above [[key:×10ˣ]] on the fx-991EX.',
      },
      {
        type: 'table',
        head: ['You want', 'fx-115MS', 'fx-991EX'],
        rows: [
          ['π', '[[keys:SHIFT π]] (above EXP)', '[[keys:SHIFT π]] (above ×10ˣ)'],
          ['Cube, $x^3$', '[[key:x³]] — a key of its own', '[[keys:SHIFT x³]] (above x²)'],
          ['Cube root', '[[keys:SHIFT ∛]]', '[[keys:SHIFT ∛■]] (above √■)'],
          ['$e^x$', '[[keys:SHIFT eˣ]] (above ln)', '[[keys:SHIFT e■]] (above ln)'],
          ['$10^x$', '[[keys:SHIFT 10ˣ]] (above log)', '[[keys:SHIFT 10■]] (above log)'],
          ['Factorial, $x!$', '[[keys:SHIFT x!]] (above x⁻¹)', '[[keys:SHIFT x!]] (above x⁻¹)'],
          ['Memory letter A', '[[keys:ALPHA A]]', '[[keys:ALPHA A]]'],
        ],
        caption: 'Some SHIFT and ALPHA functions used in this course. A ■ in a label marks a box the fx-991EX draws for you to type into (a template). If a key on your calculator is placed differently, look for the printed label: that is what the keys boxes name.',
      },
      {
        type: 'text',
        md:
          '## Switching on and off\n\n' +
          'Press **ON** to switch on. To switch off, press [[keys:SHIFT OFF]] — OFF is printed above [[key:AC]]. Both calculators also switch themselves off after some minutes without a key press.\n\n' +
          'Switching off keeps your settings and the values stored in memory. On the fx-115MS it does clear the list of earlier calculations that the replay keys step through.',
      },
      {
        type: 'text',
        md:
          '## Modes, menus and setup\n\n' +
          'Both calculators do different kinds of work in different **[[calculation mode|modes]]**. Ordinary arithmetic — everything in the first part of this track — happens in the normal calculation mode. The two models reach their modes and settings in different ways.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'fx-115MS: MODE screens',
            md:
              'Press [[key:MODE]] and a screen lists mode names with a number under each; press the number. Press MODE again for the next screen:\n\n' +
              '* [[keys:MODE 1]] — **COMP**, ordinary calculations.\n' +
              '* [[keys:MODE MODE 1]] — **SD**, statistics on one variable; [[keys:MODE MODE 2]] — **REG**, regression.\n' +
              '* [[keys:MODE MODE MODE 1]] — **EQN**, equations.\n' +
              '* **CMPLX** (complex numbers) and **BASE** (number bases) are on these screens too: read the names and press the number under the one you want.\n\n' +
              'Keep pressing MODE and the **setup screens** follow: the angle unit (Deg Rad Gra), the number format (Fix Sci Norm) and the display options (Disp). Indicators such as **SD**, **D** or **FIX** at the top of the display tell you what is set.',
          },
          {
            title: 'fx-991EX: MENU, SETUP and OPTN',
            md:
              '[[key:MENU]] opens a screen of **apps** with icons — Calculate, Complex, Base-N, Matrix, Vector, Statistics, Table, Equation/Func and others. Select one with the cursor keys and press [[key:=]].\n\n' +
              '**Calculate** is ordinary arithmetic. The settings live in **SETUP**, [[keys:SHIFT SETUP]] (printed above MENU): Input/Output, Angle Unit, Number Format, Engineer Symbol, Fraction Result and more. ' +
              '[[key:OPTN]] lists extra functions for the app you are in.\n\n' +
              'The course names menu items (drawn as outlined chips) rather than their numbers: look for the words on your screen.',
          },
        ],
      },
      {
        type: 'text',
        md:
          '## A setup for this course\n\n' +
          'Every keys box in this course assumes the same starting point. Set it once:\n\n' +
          '* **Ordinary calculations**: COMP on the fx-115MS, the Calculate app on the fx-991EX.\n' +
          '* **Degrees** for angles (the **D** indicator). Lessons that need radians say so and show the keys.\n' +
          '* **[[Norm 1]]** number format: results smaller than 0.01 switch to a power of ten.\n' +
          '* On the fx-991EX, **MathI/MathO**: textbook input, exact answers where possible, and [[key:S⇔D]] for the decimal.',
      },
      {
        type: 'keys',
        title: 'Set up both calculators',
        caption: 'These are also the factory settings, so a reset (further down) brings you here too. An outlined chip is a choice you pick on the screen, not a key.',
        calc: {
          steps: [
            { keys: { ms: '[MODE] 1', ex: '[MENU] {Calculate} [=]' }, label: 'Ordinary calculations: COMP / Calculate' },
            { keys: { ms: '[MODE] {press until Deg Rad Gra shows} 1', ex: '[SHIFT][SETUP] {Angle Unit} {Degree}' }, shows: { ms: 'D', ex: 'D' }, label: 'Angle unit: degrees (D at the top of the display)' },
            { keys: { ms: '[MODE] {press until Fix Sci Norm shows} 3 1', ex: '[SHIFT][SETUP] {Number Format} {Norm} {Norm 1}' }, label: 'Number format: Norm 1' },
            {
              keys: { ms: '', ex: '[SHIFT][SETUP] {Input/Output} {MathI/MathO}' },
              label: 'Input and output (fx-991EX only)',
              note: { ms: 'Nothing to set: the fx-115MS always works on one line and answers in decimals.', ex: 'Textbook input, exact output where possible.' },
            },
          ],
        },
      },
      {
        type: 'text',
        md:
          '## Exact answers and S⇔D\n\n' +
          'In MathI/MathO the fx-991EX keeps an answer exact when it can. Twelve volts over 4.7 kΩ came out above as $\\frac{3}{1175}$ — true, but no use when you are comparing it with a meter. ' +
          'Press [[key:S⇔D]] (standard ⇔ decimal) to switch to `2.553191489×10⁻³`, and press it again to switch back. Answers with π, such as $20\\pi$, or with a square root switch the same way.\n\n' +
          'The fx-115MS always answers in decimals, so it has nothing to switch. ' +
          'If you would rather the fx-991EX always answered in decimals, its Input/Output setting has a choice that keeps textbook input with decimal output (MathI/DecimalO on the units we have seen). The course keeps MathI/MathO, so its boxes show the fraction and the S⇔D press.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 5 V supply feeds a divider of 10 kΩ (top) and 4.7 kΩ (bottom). Key $V_{out} = 5 \\times 4.7 \\div (10 + 4.7)$ on your calculator. What is the output voltage?',
          answer: 1.599,
          unit: 'V',
          calc: '5*4.7/(10+4.7)',
          explain:
            'Key [[keys:5 × 4.7 ÷ ( 10 + 4.7 ) =]] on either calculator — both resistors are in kΩ, so the kilo cancels. ' +
            'The fx-115MS shows `1.598639456`. The fx-991EX shows $\\frac{235}{147}$; press [[key:S⇔D]] for 1.598639456. The output is about **1.60 V**.',
        },
      },
      {
        type: 'text',
        md:
          '## When something is wrong: reset\n\n' +
          'If a calculator gives strange answers — a **FIX** or **SCI** you did not ask for, **R** instead of **D**, a mode name you do not recognise — reset it. ' +
          'A full [[calculator reset|reset]] puts everything back to the factory settings, which are the course settings above. It also clears stored values, so copy down anything you need first.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'fx-115MS: SHIFT CLR',
            md:
              'CLR is printed above the [[key:MODE]] key. Choose what to clear, then press [[key:=]]:\n\n' +
              '* [[keys:SHIFT CLR 3 =]] — **All**: modes, setup and every stored value.\n' +
              '* [[keys:SHIFT CLR 2 =]] — **Mode**: modes and setup only; stored values stay.\n' +
              '* [[keys:SHIFT CLR 1 =]] — **Mcl**: stored values only.',
          },
          {
            title: 'fx-991EX: SHIFT RESET',
            md:
              'RESET is printed above the [[key:9]] key. [[keys:SHIFT RESET]] offers three choices:\n\n' +
              '* **Setup Data** — settings only.\n' +
              '* **Variable Memory** — stored values only.\n' +
              '* **Initialize All** — everything.\n\n' +
              'Pick one, then confirm when the calculator asks ([[key:=]] for yes, [[key:AC]] to cancel).',
          },
        ],
      },
      {
        type: 'keys',
        title: 'Reset everything',
        caption: 'Use this when nothing else explains an odd answer. Afterwards both calculators are in the course setup.',
        calc: {
          keys: { ms: '[SHIFT][CLR] 3 [=]', ex: '[SHIFT][RESET] {Initialize All} [=]' },
          label: 'Full reset',
          note: { ms: 'Choose 2 (Mode) instead of 3 to keep your stored values.', ex: 'Choose Setup Data instead to keep your stored values.' },
        },
      },
      {
        type: 'text',
        md:
          '## How this course shows keys\n\n' +
          '* Each box has a **fx-115MS / fx-991EX / Both** switch at the top right. Pick your calculator and every box on the site follows; the choice is remembered.\n' +
          '* The same choice is in **Settings → Calculator keystrokes** (under *Quizzes, practice and tests*). **Off** hides the keys in quizzes and practice; boxes inside lessons stay.\n' +
          '* Keys are drawn as small key caps. A SHIFT or ALPHA function shows the prefix key and then the label printed above the key. An outlined chip is a choice you pick on a screen or menu, and a plain number is typed digit by digit.\n' +
          '* The reading under the keys is what your display should show, and for a value with a unit the box adds what it means (“= 2.553 mA”).\n' +
          '* **Play the keys** lights the keys one at a time and fills in the display above them.\n' +
          '* A numeric question in a quiz or practice set has a **Show the calculator keys** link. In tests the keys appear only in the review afterwards.',
      },
      {
        type: 'keys',
        title: 'Self-check: does your power-of-ten key work as the course assumes?',
        caption:
          'Key 2, then [[key:EXP]] (fx-115MS) or [[key:×10ˣ]] (fx-991EX), then 3 + 1 =. The answer must be **2001**: two times ten cubed, plus one. ' +
          'The course writes values such as 4.7 kΩ this way all the time, so do this check once on your own calculator.',
        calc: '2e3+1',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'If you did not get 2001',
        md:
          '* **20001** — you pressed [[keys:× 10]] before EXP or ×10ˣ. That key already means “times ten to the power”; never type × 10 as well.\n' +
          '* **20000** on the fx-991EX — you used [[keys:SHIFT 10■]] (above log) instead of [[key:×10ˣ]], and the + 1 went into the raised exponent. Use ×10ˣ, or press [[key:▶]] to leave the exponent before typing + 1.\n' +
          '* **FIX, SCI or R at the top of the display**, or a strange number of digits — reset (above) and try again.\n' +
          '* **Still not 2001 after a reset?** Your unit may handle the exponent differently from the units this course was written on. Whenever a box shows a power of ten followed by more keys, press [[key:▶]] after the exponent digits to move the cursor back down before you go on, and check the result against the box.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 5 V supply lights a red LED that drops 1.8 V, and you want 10 mA. Key $R = (5 - 1.8) \\div (10 \\times 10^{-3})$. What series resistance do you need?',
          answer: 320,
          unit: 'Ω',
          calc: '(5-1.8)/10e-3',
          explain:
            'On the fx-115MS: [[keys:( 5 − 1.8 ) ÷ 10 EXP (−) 3 =]]; on the fx-991EX the same with [[key:×10ˣ]] in place of EXP. Both show **320**. ' +
            'Without the brackets the calculator would divide only the 1.8 V by the current and give 5 − 180 = −175 — a sure sign of a missing bracket.',
        },
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Trademarks',
        md: 'Casio, fx-115MS and fx-991EX are trademarks of CASIO Computer Co., Ltd. This course is independent and not affiliated with Casio.',
      },
      {
        type: 'keypoints',
        items: [
          'The fx-115MS shows your input on the upper line and a 10-digit result on the lower line, with any power of ten small at the top right (`⁻⁰³`). The fx-991EX shows textbook-style input and writes `×10⁻³`.',
          'A label printed above a key is reached with SHIFT or ALPHA first: press the prefix, let go, then the key. The course writes it as SHIFT followed by that label, such as [[keys:SHIFT π]].',
          'fx-115MS: modes and setup are on the MODE screens ([[keys:MODE 1]] is COMP). fx-991EX: apps are under MENU, settings under SETUP ([[keys:SHIFT SETUP]]).',
          'Course setup: COMP / Calculate, degrees, Norm 1, and MathI/MathO on the fx-991EX — the factory settings.',
          'The fx-991EX may answer with an exact fraction, π form or root: [[key:S⇔D]] gives the decimal.',
          'Reset with [[keys:SHIFT CLR 3 =]] on the fx-115MS or [[keys:SHIFT RESET]] → Initialize All on the fx-991EX.',
          '2 ×10ˣ 3 + 1 must give 2001 (2 EXP 3 + 1 on the fx-115MS); never type × 10 before the power-of-ten key.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'The lower line of the fx-115MS shows `4.7` with a small `⁻⁰⁶` at the top right. What value is that?',
        choices: ['$4.7 \\times 10^{-6}$, that is 0.0000047', '4.7 − 6 = −1.3', '$4.7^{-6}$', '4.7 with an error code 06'],
        answer: 0,
        explain: 'The small digits are the power of ten: `4.7⁻⁰⁶` means $4.7 \\times 10^{-6}$ — 4.7 µ of whatever unit you are working in. The fx-991EX would write `4.7×10⁻⁶`.',
      },
      {
        type: 'tf',
        q: 'To use a SHIFT function you hold SHIFT down while you press the second key.',
        answer: false,
        explain: 'Press [[key:SHIFT]], let go, then press the key. An **S** at the top of the display shows that SHIFT is waiting.',
      },
      {
        type: 'mcq',
        q: 'Where do you choose degrees or radians on the fx-991EX?',
        choices: ['SETUP ([[keys:SHIFT SETUP]], printed above MENU), then Angle Unit', 'MENU, then the Calculate app', '[[key:OPTN]], then Angle', 'Press MODE until Deg Rad Gra appears'],
        answer: 0,
        explain: 'All fx-991EX settings are in **SETUP** ([[keys:SHIFT SETUP]]). Pressing MODE until Deg Rad Gra appears is how the fx-115MS does it.',
      },
      {
        type: 'multi',
        q: 'Which settings does this course assume? (choose all that apply)',
        choices: ['COMP on the fx-115MS, Calculate on the fx-991EX', 'Degrees as the angle unit', 'Norm 1 number format', 'MathI/MathO on the fx-991EX', 'Fix 2, so every answer has two decimal places', 'Radians as the angle unit'],
        answer: [0, 1, 2, 3],
        explain: 'The course setup is the factory setup: ordinary calculations, degrees, Norm 1 and, on the fx-991EX, MathI/MathO. A reset gets you there.',
      },
      {
        type: 'match',
        q: 'Match each job with its keys.',
        pairs: [
          ['Full reset of the fx-115MS', 'SHIFT CLR 3 ='],
          ['Full reset of the fx-991EX', 'SHIFT RESET, Initialize All'],
          ['Open the fx-991EX settings', 'SHIFT SETUP (above MENU)'],
          ['Ordinary calculations on the fx-115MS', 'MODE 1'],
        ],
        explain: 'The fx-115MS keeps modes on its MODE screens and resets with SHIFT CLR; the fx-991EX keeps settings in SETUP and resets with SHIFT RESET (above 9).',
      },
      {
        type: 'numeric',
        q: 'A 12 V supply feeds a divider of 10 kΩ (top) and 4.7 kΩ (bottom). Use your calculator to find the output voltage, $V_{out} = 12 \\times 4.7 \\div (10 + 4.7)$.',
        answer: 3.837,
        unit: 'V',
        calc: '12*4.7/(10+4.7)',
        explain: 'Key [[keys:12 × 4.7 ÷ ( 10 + 4.7 ) =]]. The fx-115MS shows `3.836734694`; the fx-991EX shows $\\frac{188}{49}$, and [[key:S⇔D]] gives the decimal. About **3.84 V**.',
      },
      {
        type: 'mcq',
        q: 'Your fx-991EX answers $\\frac{66}{23}$ for a divider output. What do you press to see it as a decimal?',
        choices: ['[[key:S⇔D]]', '[[key:ENG]]', '[[key:=]] again', '[[key:AC]]'],
        answer: 0,
        explain: '[[key:S⇔D]] switches an exact answer to a decimal (2.869565217) and back. ENG changes how a decimal is written with powers of ten; AC clears the display.',
      },
      {
        type: 'order',
        q: 'Put the keys of the power-of-ten self-check in order (fx-991EX names; the fx-115MS uses EXP).',
        items: ['2', '×10ˣ', '3', '+', '1', '='],
        explain: 'Two, the power-of-ten key, the exponent 3, then + 1 =. The display must read **2001**.',
      },
      {
        type: 'mcq',
        q: 'Doing the self-check, you get **20001** instead of 2001. What happened?',
        choices: ['You typed × 10 before the EXP or ×10ˣ key', 'The calculator is in radians', 'You pressed AC instead of =', 'The battery is low'],
        answer: 0,
        explain: '2 × 10 × 10³ + 1 = 20001. The EXP / ×10ˣ key already means “times ten to the power”, so 2 EXP 3 is 2000 on its own.',
      },
      {
        type: 'numeric',
        q: 'Two white LEDs in series, each dropping 3.1 V, run from 12 V at 20 mA. Key $R = (12 - 2 \\times 3.1) \\div (20 \\times 10^{-3})$. What resistor do you need?',
        answer: 290,
        unit: 'Ω',
        calc: '(12-2*3.1)/20e-3',
        explain: 'Key [[keys:( 12 − 2 × 3.1 ) ÷ 20 EXP (−) 3 =]] (×10ˣ in place of EXP on the fx-991EX): 5.8 V ÷ 0.02 A = **290 Ω**. The bracket makes the calculator finish the subtraction before it divides.',
      },
      {
        type: 'tf',
        q: 'On the fx-115MS, [[keys:SHIFT CLR 2 =]] (Mode) also clears the values stored in A to F.',
        answer: false,
        explain: 'Mode (2) resets only the modes and setup. Mcl (1) clears stored values, and All (3) does both.',
      },
      { type: 'gen', exercise: 'calc-divider-first' },
      { type: 'gen', exercise: 'calc-led-resistor' },
    ],
  });

  /* ------------------------------------------------------------------ practice */

  const KOHM = [1, 1.5, 2.2, 3.3, 4.7, 6.8, 10, 15, 22, 33, 47];

  EL.exercise({
    id: 'calc-divider-first',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Key a voltage divider',
    description: 'Work out a divider output on your calculator: brackets round $R_1 + R_2$, and S⇔D on the fx-991EX.',
    difficulty: 1,
    generate(rng) {
      const V = rng.pick([5, 9, 12, 15, 24]);
      let R1, R2;
      do {
        R1 = rng.pick(KOHM);
        R2 = rng.pick(KOHM);
      } while (R1 === R2);
      const Vout = (V * R2) / (R1 + R2);
      const calc = EL.calc.expr`${V}*${R2}/(${R1}+${R2})`;
      const s = shows(calc);
      const exLine = s && s.sd ? 'The fx-991EX shows the exact fraction ' + lcd(s.ex) + '; press [[key:S⇔D]] for the decimal.' : 'The fx-991EX shows the same decimal.';
      return {
        type: 'numeric',
        q: 'A ' + V + ' V supply feeds a voltage divider: R1 = ' + k(R1) + ' kΩ on top, R2 = ' + k(R2) + ' kΩ to ground. Use your calculator to find the output voltage across R2.',
        answer: Vout,
        unit: 'V',
        calc,
        hint: '$V_{out} = V \\times R_2 \\div (R_1 + R_2)$ — type the brackets round the bottom of the fraction.',
        solution: [
          '$V_{out} = V \\cdot \\frac{R_2}{R_1 + R_2}$. Both resistors are in kΩ, so the kilo cancels: type the plain numbers.',
          'Key [[keys:' + V + ' × ' + R2 + ' ÷ ( ' + R1 + ' + ' + R2 + ' ) =]] on either calculator.',
          (s ? 'The fx-115MS shows ' + lcd(s.ms) + '. ' : '') + exLine,
          '$V_{out}$ = **' + U.sig(Vout, 4) + ' V**. (Without the brackets you would get ' + U.sig((V * R2) / R1 + R2, 4) + ' — far too big.)',
        ],
      };
    },
  });

  EL.exercise({
    id: 'calc-led-resistor',
    subcategory: SUB,
    lesson: LESSON,
    title: 'LED series resistor on the calculator',
    description: 'Find the resistor for one or two LEDs: brackets round the subtraction, and the current entered with EXP or ×10ˣ.',
    difficulty: 1,
    generate(rng) {
      const leds = [['red', 1.8], ['yellow', 2.0], ['green', 2.2], ['blue', 3.0], ['white', 3.2]];
      const [colour, Vf] = rng.pick(leds);
      const Vs = rng.pick([5, 9, 12, 15, 24]);
      const n = Vs - 2 * Vf > 2 && rng.bool(0.4) ? 2 : 1;
      const I = rng.pick([5, 8, 10, 15, 20, 25]);
      const R = (Vs - n * Vf) / (I * 1e-3);
      const drop = n === 1 ? String(Vf) : '2*' + Vf;
      const calc = EL.calc.expr`(${Vs}-${drop})/${I + 'e-3'}`;
      const dropKeys = n === 1 ? String(Vf) : '2 × ' + Vf;
      return {
        type: 'numeric',
        q: (n === 1 ? 'A ' + colour + ' LED (' + Vf + ' V forward drop)' : 'Two ' + colour + ' LEDs in series (' + Vf + ' V each)') +
          (n === 1 ? ' runs' : ' run') + ' from a ' + Vs + ' V supply at ' + I + ' mA. Use your calculator to find the series resistor, $R = (V_s - V_{LED}) \\div I$.',
        answer: R,
        unit: 'Ω',
        calc,
        hint: 'Bracket the subtraction, and enter ' + I + ' mA as ' + I + ' EXP (−) 3 (fx-115MS) or ' + I + ' ×10ˣ (−) 3 (fx-991EX).',
        solution: [
          'The resistor drops what the LED' + (n === 1 ? '' : 's') + ' leave' + (n === 1 ? 's' : '') + ': $V_s - V_{LED}$, divided by the current.',
          'fx-115MS: [[keys:( ' + Vs + ' − ' + dropKeys + ' ) ÷ ' + I + ' EXP (−) 3 =]]',
          'fx-991EX: [[keys:( ' + Vs + ' − ' + dropKeys + ' ) ÷ ' + I + ' ×10ˣ (−) 3 =]]',
          '$R$ = ' + U.sig(Vs - n * Vf, 4) + ' V ÷ ' + I + ' mA = **' + U.sig(R, 4) + ' Ω**. Pick the nearest standard value at or above it.',
        ],
      };
    },
  });
})();
