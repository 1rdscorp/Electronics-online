/* Calculator Skills — Lesson: Scientific and engineering notation (calc-notation): metric prefixes on the
 * calculator's SHIFT keys, EXP for other powers of ten, and reading results; with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-basics';
  const LESSON = 'calc-notation';
  const X = EL.calc.expr;
  const PFX = { 9: 'G', 6: 'M', 3: 'k', 0: '', '-3': 'm', '-6': 'µ', '-9': 'n', '-12': 'p' };
  /** A quantity as it is written: (4.7, -6, 'F') -> '4.7 µF'. */
  const qty = (m, e, unit) => m + ' ' + PFX[e] + unit;
  /** The same quantity as it is keyed: (4.7, -6) -> '4.7 SHIFT µ'; no prefix -> '4.7'. */
  const keyed = (m, e) => (e === 0 ? String(m) : m + ' SHIFT ' + PFX[e]);
  const eng = (v, unit) => U.fmt(v, unit, { notation: 'engineering', digits: 4 });

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Scientific and engineering notation',
    summary: 'Enter every value with its metric prefix, as it is printed on the part, and read every result with one. EXP covers the powers of ten that are not a prefix, and the screen can show any result in prefix, engineering, scientific or plain form.',
    level: 'beginner',
    minutes: 20,
    objectives: [
      'Enter values with the prefixes T, G, M, k, m, µ, n, p and f using SHIFT and a digit key',
      'Enter any other power of ten with EXP',
      'Read a result with its prefix, and move it to another prefix with ENG and ←ENG',
      'Switch the screen between prefix (SI), engineering, scientific and plain notation',
      'Round a final answer to three significant figures',
    ],
    exercises: ['calc-prefix-ohms', 'calc-time-constant', 'calc-resonance-eng'],
    tags: ['metric prefixes', 'SHIFT', 'EXP', 'ENG', 'engineering notation', 'scientific notation', 'SI', 'significant figures'],
    blocks: [
      { type: 'text', md:
        'Circuit values are written with [[metric prefix]]es: 4.7 kΩ, 100 nF, 2.5 mA. Each prefix is a power of ten, and on most calculators you have to turn it into one: 4.7 kΩ becomes 4.7 × 10³. ' +
        'On this calculator you do not. You enter the prefix itself, and the calculator keeps track of the powers of ten.\n\n' +
        'The rule is always the same: **the number, then [[key:SHIFT]], then the digit key with the prefix printed above it.**' },
      { type: 'table',
        head: ['Prefix', 'Means', 'Keys after the number', 'On a keyboard', 'Example'],
        rows: [
          ['T (tera)', '$10^{12}$', '[[keys:SHIFT T]], the 7 key', '`T`', '2 THz'],
          ['G (giga)', '$10^{9}$', '[[keys:SHIFT G]], the 8 key', '`G`', '2.4 GHz'],
          ['M (mega)', '$10^{6}$', '[[keys:SHIFT M]], the 9 key', '`M`', '1 MΩ'],
          ['k (kilo)', '$10^{3}$', '[[keys:SHIFT k]], the 4 key', '`k`', '4.7 kΩ'],
          ['m (milli)', '$10^{-3}$', '[[keys:SHIFT m]], the 5 key', '`m`', '2.5 mA'],
          ['µ (micro)', '$10^{-6}$', '[[keys:SHIFT µ]], the 6 key', '`u`', '10 µF'],
          ['n (nano)', '$10^{-9}$', '[[keys:SHIFT n]], the 1 key', '`n`', '100 nF'],
          ['p (pico)', '$10^{-12}$', '[[keys:SHIFT p]], the 2 key', '`p`', '22 pF'],
          ['f (femto)', '$10^{-15}$', '[[keys:SHIFT f]], the 3 key', '`f`', '5 fA'],
        ],
        caption: 'The prefixes sit on the digit keys in order of size: the big ones T, G, M on the top row, then k, m, µ, then n, p, f on the bottom row.' },
      { type: 'keys',
        title: 'Ohm’s law with prefixes: $V = I \\cdot R$',
        caption: '2.5 mA through 4.7 kΩ. Each value goes in exactly as it is written. Milli times kilo cancels, and the calculator knows it: 11.75 V.',
        unit: 'V',
        calc: '2.5e-3*4.7e3' },
      { type: 'callout', kind: 'warning', title: 'Capital M and small m', md:
        'M is mega, a million; m is milli, a thousandth. They differ by a factor of a billion. On the keypad they are different keys (9 and 5), so they are hard to confuse. On a keyboard it is the Shift key that decides, so look at the entry line before you press Enter.' },
      { type: 'text', md:
        'The prefix belongs to its number. It must follow the digits directly, and anything that comes after it acts on the whole value: `2.2k²` squares 2200, and `1÷4.7k` divides by 4700. ' +
        'Typed on a keyboard, the part codes printed on small components work too: `4k7` is 4.7 k, `2R2` is 2.2, `1n5` is 1.5 n.' },
      { type: 'keys',
        title: 'A time constant: $\\tau = R \\cdot C$',
        caption: '10 kΩ and 4.7 µF. The result comes back with its own prefix: 47 m, that is 47 ms.',
        unit: 's',
        calc: '10e3*4.7e-6' },
      { type: 'text', md:
        '## Powers of ten that are not a prefix: EXP\n\n' +
        'Some values have a power of ten with no prefix of its own, such as the charge of an electron, $1.6 \\times 10^{-19}$ C. For these use [[key:EXP]], which means "times ten to the power of": [[keys:1.6 EXP − 19]]. ' +
        'The entry line shows it as `1.6E−19`.\n\n' +
        'Do **not** key `× 10` in front of EXP as well. EXP already says "times ten to the power", so `1.6 × 10 EXP −19` is ten times too big. This is the number-entry mistake that costs the most points.' },
      { type: 'keys',
        title: 'Charge: how many coulombs are $6.25 \\times 10^{18}$ electrons?',
        caption: 'Neither power of ten is a prefix, so both go in with EXP. The result is 1: one coulomb.',
        calc: '1.6e-19*6.25e18' },
      { type: 'text', md:
        '## Reading the result\n\n' +
        'A result is shown with the prefix that leaves one to three digits in front of the point, which is [[engineering notation]] with the power of ten written as a letter. ' +
        'The second button on the screen, marked **SI**, steps through four ways of writing the same value. Take 5 V across 330 kΩ:' },
      { type: 'table',
        head: ['Screen button', 'Name', 'The result reads', 'Use it when'],
        rows: [
          ['**SI**', 'Prefix', '`15.1515152 µ`', 'Always, for circuit values: read it as 15.15 µA'],
          ['**ENG**', 'Engineering notation', '`15.1515152×10⁻⁶`', 'You want the power of ten spelled out; the exponent is always a multiple of 3'],
          ['**SCI**', 'Scientific notation', '`1.51515152×10⁻⁵`', 'A formula or a table asks for one digit before the point'],
          ['**NORM**', 'Plain number', '`0.0000151515152`', 'Everyday numbers, money, counts'],
        ],
        caption: 'The value never changes, only the way it is written. Whatever the setting, the small line under the result shows the plain number or the prefix form, whichever the main line does not.' },
      { type: 'keys',
        title: 'A small current: $I = V / R$',
        caption: '5 V across 330 kΩ. Read the result with the unit: 15.15 µA.',
        unit: 'A',
        calc: '5/330e3' },
      { type: 'text', md:
        '## Choosing the prefix: ENG and ←ENG\n\n' +
        'Sometimes the prefix the calculator picks is not the one in the parts list: it says 470 µ, the capacitor is sold as 0.47 mF. After a result, [[keys:SHIFT ←ENG]] (the point key) moves to the next larger prefix and [[keys:SHIFT ENG]] (the 0 key) to the next smaller one. ' +
        'Again the value does not change.' },
      { type: 'keys',
        title: 'The capacitor for a 47 ms time constant with 100 Ω: $C = \\tau / R$',
        caption: 'The result is 470 µ. One press of ←ENG shows the same value as 0.47 m; ENG from there goes back, and once more gives 470000 n.',
        calc: [
          { run: '47m÷100', label: '$C = \\tau / R$', unit: 'F' },
          { keys: '[SHIFT][←ENG]', shows: '0.47 m', label: 'The next larger prefix' },
          { keys: '[SHIFT][ENG] [SHIFT][ENG]', shows: '470000 n', label: 'Back, and on to the next smaller prefix' },
        ] },
      { type: 'text', md:
        '## How many digits\n\n' +
        'The calculator works with about 15 digits and shows up to nine of them. The third screen button, **9 DIG**, changes how many you see: 4, 6, 9 or 12. It changes the screen only. `Ans` and stored values always keep full precision, so carry on from them and never retype a rounded number in the middle of a calculation.\n\n' +
        'Round once, at the end. Components are rarely better than 1 %, so three [[significant figures]] is right for most answers: 15.1515152 µA is written 15.2 µA.' },
      { type: 'keys',
        title: 'Resonant frequency: $f_0 = \\dfrac{1}{2\\pi\\sqrt{LC}}$',
        caption: '10 mH and 100 nF. Everything under the fraction bar is in parentheses, and L × C is inside the root. Read the result as 5.03 kHz.',
        unit: 'Hz',
        calc: '1/(2*pi*sqrt(10e-3*100e-9))' },
      { type: 'keypoints', items: [
        'Number, [[key:SHIFT]], prefix. The prefixes are printed above the digit keys: T G M on 7 8 9, k m µ on 4 5 6, n p f on 1 2 3.',
        'On a keyboard type the letter after the number: `4.7k`, `100n`, `2.2u`, `1M`. Mind capital M (mega) and small m (milli).',
        'A power of ten that is not a prefix goes in with [[key:EXP]], never with × 10 in front.',
        'Results come with a prefix. **SI** on the screen changes the notation; [[keys:SHIFT ENG]] and [[keys:SHIFT ←ENG]] move a result to the next prefix.',
        'Chain with Ans at full precision and round only the final answer, usually to three significant figures.',
      ] },
    ],
    quiz: [
      { type: 'mcq',
        q: 'Which keys enter 100 nF?',
        choices: ['100 SHIFT 1', '100 SHIFT 2', 'SHIFT 1 then 100', '100 EXP 9'],
        answer: 0,
        explain: 'The number comes first, then SHIFT and the digit key under the prefix. n is printed above the 1 key; p is above 2.' },
      { type: 'numeric',
        q: 'Use the calculator: 470 µA flows through a 3.3 kΩ resistor. Enter both values with their prefixes and find the voltage across it.',
        answer: 1.551, unit: 'V', tolerance: 0.005, calc: '470e-6*3.3e3',
        explain: '470 SHIFT µ × 3.3 SHIFT k = 1.551 V.' },
      { type: 'mcq',
        q: 'How should $6.02 \\times 10^{23}$ be keyed?',
        choices: ['6.02 EXP 23', '6.02 × 10 EXP 23', '6.02 SHIFT 23', '6.02 × 23'],
        answer: 0,
        explain: 'EXP means "times ten to the power of". Typing × 10 as well multiplies by ten once too often.' },
      { type: 'numeric',
        q: 'Use the calculator: what is the time constant of 22 kΩ with 470 nF? Give it in milliseconds.',
        answer: 10.34, unit: 'ms', tolerance: 0.005, calc: '22e3*470e-9',
        explain: '22 SHIFT k × 470 SHIFT n = 10.34 m: 10.34 ms.' },
      { type: 'mcq',
        q: 'The screen reads `68 µ`. Which keys make it read `0.068 m`?',
        choices: ['SHIFT, then the point key (←ENG)', 'SHIFT, then 0 (ENG)', 'SHIFT, then 5 (m)', 'The SI button'],
        answer: 0,
        explain: '←ENG moves to the next larger prefix, so the number in front gets smaller. ENG goes the other way: 68000 n.' },
      { type: 'mcq',
        q: 'The screen button reads SCI and the result is `1.515×10⁻⁵`. What will it read after you press the button until it says SI?',
        choices: ['15.15 µ', '1.515 µ', '0.01515 m', '151.5 n'],
        answer: 0,
        explain: 'The prefix form uses a power of ten that is a multiple of three: $1.515 \\times 10^{-5} = 15.15 \\times 10^{-6}$, and $10^{-6}$ is µ.' },
      { type: 'numeric',
        q: 'Use the calculator: what is the resonant frequency of 2.2 mH with 47 nF? Give it in kHz.',
        answer: 15.65, unit: 'kHz', tolerance: 0.005, calc: '1/(2*pi*sqrt(2.2e-3*47e-9))',
        explain: '1 ÷ ( 2 × π × √( 2.2 SHIFT m × 47 SHIFT n ) ) = 15.65 k: 15.65 kHz.' },
    ],
  });

  /* ---------- practice ---------- */
  EL.exercise({
    id: 'calc-prefix-ohms',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Ohm’s law with prefixes',
    description: 'Voltage, current or resistance from values given with prefixes. Enter them as written.',
    difficulty: 1,
    generate(rng) {
      const kind = rng.pick(['V', 'I', 'R']);
      // bench-sized values: a voltage between 0.1 V and 60 V
      let Im, Ie, Rm, Re, I, R, V;
      do {
        Im = rng.pick([0.47, 1.2, 2.5, 4.7, 15, 22, 68, 150, 330]);
        Ie = rng.pick([-6, -3]);
        Rm = rng.pick([1, 1.5, 2.2, 3.3, 4.7, 6.8, 10, 22, 47]);
        Re = rng.pick([0, 3, 3, 6]);
        I = Im * Math.pow(10, Ie); R = Rm * Math.pow(10, Re); V = I * R;
      } while (V < 0.1 || V > 60);
      if (kind === 'V') {
        return {
          type: 'numeric',
          q: 'A current of ' + qty(Im, Ie, 'A') + ' flows through ' + qty(Rm, Re, 'Ω') + '. Use the calculator to find the voltage across the resistor.',
          answer: V, unit: 'V', calc: X`${I}*${R}`,
          hint: 'Enter each value as it is written: the number, SHIFT, then the prefix.',
          solution: ['$V = I \\cdot R$.', 'Key [[keys:' + keyed(Im, Ie) + ' × ' + keyed(Rm, Re) + ' =]].', '$V$ = **' + eng(V, 'V') + '**.'],
        };
      }
      const Vg = Number(V.toPrecision(3));
      if (kind === 'I') {
        return {
          type: 'numeric',
          q: 'A voltage of ' + eng(Vg, 'V') + ' is across ' + qty(Rm, Re, 'Ω') + '. Use the calculator to find the current.',
          answer: Vg / R, unit: 'A', calc: X`${Vg}/${R}`,
          hint: '$I = V \\div R$. The result comes with its prefix: read it with the unit A.',
          solution: ['$I = V / R$.', 'Enter the voltage and the resistance with their prefixes, with ÷ between them.', '$I$ = **' + eng(Vg / R, 'A') + '**.'],
        };
      }
      return {
        type: 'numeric',
        q: 'A voltage of ' + eng(Vg, 'V') + ' drives ' + qty(Im, Ie, 'A') + ' through a resistor. Use the calculator to find its resistance.',
        answer: Vg / I, unit: 'Ω', calc: X`${Vg}/${I}`,
        hint: '$R = V \\div I$. Divide by the current as it is written, with its prefix.',
        solution: ['$R = V / I$.', 'Key the voltage, ÷, then [[keys:' + keyed(Im, Ie) + ' =]].', '$R$ = **' + eng(Vg / I, 'Ω') + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'calc-time-constant',
    subcategory: SUB,
    lesson: LESSON,
    title: 'RC time constant, read with its prefix',
    description: 'τ = R × C with kilohms and microfarads or nanofarads. Read the result as a time.',
    difficulty: 1,
    generate(rng) {
      const Rm = rng.pick([1, 2.2, 3.3, 4.7, 10, 22, 47, 100, 220]);
      const Cm = rng.pick([1, 2.2, 4.7, 10, 22, 47, 100, 220, 470]);
      const Ce = rng.pick([-9, -6]);
      const R = Rm * 1e3, C = Cm * Math.pow(10, Ce), tau = R * C;
      return {
        type: 'numeric',
        q: 'Use the calculator to find the time constant of ' + qty(Rm, 3, 'Ω') + ' with ' + qty(Cm, Ce, 'F') + '.',
        answer: tau, unit: 's', calc: X`${R}*${C}`,
        hint: '$\\tau = R \\cdot C$. The result shows a prefix: m is milliseconds, µ is microseconds.',
        solution: [
          '$\\tau = R \\cdot C$.',
          'Key [[keys:' + keyed(Rm, 3) + ' × ' + keyed(Cm, Ce) + ' =]].',
          '$\\tau$ = **' + eng(tau, 's') + '**. The capacitor is charged, near enough, after five of them: ' + eng(5 * tau, 's') + '.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'calc-resonance-eng',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Resonant frequency with prefixes',
    description: 'f₀ = 1 / (2π√(LC)) from millihenries or microhenries and nanofarads or picofarads.',
    difficulty: 2,
    generate(rng) {
      const Lm = rng.pick([1, 2.2, 4.7, 10, 22, 47, 100]);
      const Le = rng.pick([-6, -3]);
      const Cm = rng.pick([10, 22, 47, 100, 220, 470]);
      const Ce = rng.pick([-12, -9]);
      const L = Lm * Math.pow(10, Le), C = Cm * Math.pow(10, Ce);
      const f = 1 / (2 * Math.PI * Math.sqrt(L * C));
      return {
        type: 'numeric',
        q: 'Use the calculator to find the resonant frequency of ' + qty(Lm, Le, 'H') + ' with ' + qty(Cm, Ce, 'F') + '.',
        answer: f, unit: 'Hz', calc: X`1/(2*pi*sqrt(${L}*${C}))`,
        hint: '$f_0 = \\frac{1}{2\\pi\\sqrt{LC}}$: parentheses around the whole bottom, and L × C inside the root.',
        solution: [
          '$f_0 = \\frac{1}{2\\pi\\sqrt{LC}}$.',
          'Key 1 ÷ ( 2 × π × √( [[keys:' + keyed(Lm, Le) + ' × ' + keyed(Cm, Ce) + ']] ) ) =. The √ key opens its own parenthesis.',
          '$f_0$ = **' + eng(f, 'Hz') + '**.',
        ],
      };
    },
  });
})();
