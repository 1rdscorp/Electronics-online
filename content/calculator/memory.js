/* Calculator Skills — Memory, variables and formulas (Ans, STO/RCL, M+, CALC) on the fx-115MS and fx-991EX. */
(function () {
  'use strict';
  const SUB = 'calc-basics';
  const LESSON = 'calc-memory';
  const U = EL.util;
  const C = EL.calc;

  /* ---- helpers for the practice generators ---------------------------------------------- */
  /** Calculation text in engineering form: 4700 -> '4.7e3', 33e-9 -> '33e-9', 12 -> '12'. */
  const en = (x) => {
    if (x >= 1e3 && x < 1e6) return Number((x / 1e3).toPrecision(6)) + 'e3';
    if (x >= 1e6 && x < 1e9) return Number((x / 1e6).toPrecision(6)) + 'e6';
    return C.n(x);
  };
  /** Written-out keys for one number on one model: '4.7e3' -> '4.7 [EXP] 3' (MS) or '4.7 [×10ˣ] 3' (EX). */
  const numKeys = (s, md) => {
    const m = /^(\d*\.?\d*)(?:e([+-]?\d+))?$/.exec(String(s));
    if (!m || m[2] == null) return String(s);
    const e = Number(m[2]);
    return m[1] + (md === 'ms' ? ' [EXP] ' : ' [×10ˣ] ') + (e < 0 ? '[(−)] ' : '') + Math.abs(e);
  };
  /** Inline keys text for a number: '4.7e3' -> '4.7 EXP 3' (for [[keys:…]] on the fx-115MS). */
  const msInline = (s) => numKeys(s, 'ms').replace(/[[\]]/g, '');
  const ohm = (r) => U.fmt(r, 'Ω', { notation: 'engineering', digits: 3 });
  const far = (c) => U.fmt(c, 'F', { notation: 'engineering', digits: 3 });

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Memory, variables and formulas',
    summary: 'Stop retyping rounded numbers: chain results with Ans, keep component values in lettered memories, total several branches with M+, and run one formula for many values with CALC — on the fx-115MS and the fx-991EX.',
    level: 'beginner',
    minutes: 35,
    objectives: [
      'Chain calculations with Ans instead of retyping rounded results',
      'Store component values in the letters A–F, X, Y with SHIFT STO, use them in formulas with ALPHA and check them with RCL',
      'Reuse stored resistor and capacitor values in divider and RC-filter formulas',
      'Keep a running total of branch currents or powers with M+ and SHIFT M−',
      'Evaluate one formula for several values with CALC',
      'Clear one letter, all letters or the whole calculator, and know what survives switching off',
    ],
    references: [
      { book: 'casio-ms', where: 'Memory Calculations (Answer Memory, Consecutive Calculations, Independent Memory, Variables); Initializing the Calculator; Order of Operations' },
      { book: 'casio-ex', where: 'Answer Memory, variables and independent memory; CALC; RESET' },
    ],
    tags: ['Ans', 'variables', 'STO', 'RCL', 'M+', 'CALC', 'memory', 'fx-115MS', 'fx-991EX'],
    blocks: [
      {
        type: 'text',
        md:
          'Most electronics answers take two or three calculations: add the resistors, then divide; find the reactance, then the impedance, then the current. ' +
          'If you copy an in-between result off the display and type it back in, two things go wrong. You round it, so the final answer drifts. And sooner or later you mistype a digit.\n\n' +
          'Both calculators keep more digits inside than they show (the fx-115MS holds 12). This lesson is about letting the calculator carry those full-precision numbers for you:\n\n' +
          '* **Ans** — the last answer, there automatically.\n' +
          '* **Lettered memories** A–F, X and Y — values you choose to keep, such as R1, R2 and C.\n' +
          '* **M** — a running total you add to with [[key:M+]].\n' +
          '* **CALC** — one formula, typed once, worked out for as many values as you like.',
      },

      /* ---------------------------------------------------------------- Ans */
      {
        type: 'text',
        md:
          '## Ans: the last answer\n\n' +
          'Every time you press [[key:=]], the result is copied into a memory called **Ans** ([[Ans|answer memory]]). Press [[key:Ans]] — it is a key of its own on both calculators, next to [[key:=]] — and that full-precision value drops into your new calculation.\n\n' +
          'There is an even quicker way. If you press an operator such as [[key:÷]] or [[key:+]] straight after a result, the calculator starts the new line with Ans for you: the fx-115MS shows `Ans÷` on its top line. ' +
          'That is how you chain a calculation: series resistance first, then the current.',
      },
      {
        type: 'keys',
        title: 'Chain two steps with Ans',
        unit: 'A',
        caption: 'R1 = 2.2 kΩ and R2 = 4.7 kΩ in series across 12 V. Add the resistors, then divide 12 by **Ans**. The ENG reading 1.739…×10⁻³ means **1.739 mA**.',
        calc: [
          { expr: '2.2e3+4.7e3', label: 'Total resistance $R_T$ = R1 + R2', unit: 'Ω' },
          { expr: '12/Ans', label: 'Current: 12 V ÷ Ans' },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Ans moves on every time',
        md:
          'Ans holds only the **latest** result. A quick side calculation in between — checking a power rating, say — replaces it, and your next [[key:Ans]] uses the wrong number. ' +
          'On the fx-115MS the guide notes that storing with [[keys:SHIFT STO]] and adding with [[key:M+]] also update Ans. If you will need a value twice, or after a detour, store it in a letter instead.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'R1 = 3.3 kΩ and R2 = 6.8 kΩ are in series across a 9 V battery. Key R1 + R2 first, then use Ans to find the current.',
          answer: 0.891,
          unit: 'mA',
          calc: [
            { expr: '3.3e3+6.8e3', label: 'R1 + R2', unit: 'Ω' },
            { expr: '9/Ans', label: '9 V ÷ Ans' },
          ],
          explain: '[[keys:3.3 EXP 3 + 6.8 EXP 3 =]] gives 10 100 Ω, then [[keys:9 ÷ Ans =]] gives 8.910891089 × 10⁻⁴ A = **0.891 mA**. On the fx-991EX use ×10ˣ instead of EXP, and press S⇔D if the answer appears as a fraction.',
        },
      },

      /* ---------------------------------------------------------------- variables */
      {
        type: 'text',
        md:
          '## Lettered memories: A–F, X and Y\n\n' +
          'For values you want to keep — component values above all — use the lettered memories. The fx-115MS has nine of them: **A, B, C, D, E, F, X, Y** and **M**. The fx-991EX has the same set, with the last two written as small *x* and *y*. ' +
          'Three operations are all you need:\n\n' +
          '* **Store** the value on the display: [[keys:SHIFT STO A]]. STO is the SHIFT function of the RCL key.\n' +
          '* **Use** it inside a formula: [[keys:ALPHA A]] types the letter A, and the calculator uses its value when you press [[key:=]].\n' +
          '* **Look** at it: [[keys:RCL A]] shows what A holds, without changing anything.\n\n' +
          'A stored value keeps all its digits, so a capacitor stored as 33 nF is still exactly 33 nF ten calculations later.',
      },
      {
        type: 'table',
        head: ['Job', 'fx-115MS', 'fx-991EX'],
        rows: [
          ['Store the result in A', '[[keys:SHIFT STO A]]', '[[keys:SHIFT STO A]]'],
          ['Use A in a formula', '[[keys:ALPHA A]]', '[[keys:ALPHA A]]'],
          ['Show what A holds', '[[keys:RCL A]]', '[[keys:RCL A]]'],
          ['Clear only A', '[[keys:0 SHIFT STO A]]', '[[keys:0 SHIFT STO A]]'],
          ['Letters available', 'A–F, X, Y, M', 'A–F, x, y, M'],
        ],
        caption: 'The same keys on both calculators. A letter shares its key with another function, which is why ALPHA must come first.',
      },
      {
        type: 'text',
        md:
          '### A voltage divider from stored resistors\n\n' +
          'Store R1 in A and R2 in B once, and the divider formula $V_{out} = V_{in} \\cdot \\dfrac{R_2}{R_1 + R_2}$ becomes `12×B÷(A+B)`. ' +
          'Change the supply and you retype only the 12 — the resistors are still there.',
      },
      {
        type: 'keys',
        title: 'Store R1 and R2, then reuse them',
        unit: 'V',
        caption: 'R1 = 10 kΩ goes into A and R2 = 4.7 kΩ into B. The same two letters then give $V_{out}$ for a 12 V and a 9 V supply.',
        calc: [
          { expr: '10e3', store: 'A', label: 'Store R1 = 10 kΩ in A', unit: 'Ω' },
          { expr: '4.7e3', store: 'B', label: 'Store R2 = 4.7 kΩ in B', unit: 'Ω' },
          { expr: '12*B/(A+B)', label: '$V_{out}$ with 12 V in', unit: 'V' },
          { expr: '9*B/(A+B)', label: 'Same divider with 9 V in' },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'ALPHA to use, STO to store, RCL to look',
        md:
          'Two slips cause most memory mistakes:\n\n' +
          '* **Forgetting ALPHA.** Each letter is printed beside a key that has an ordinary job too. Press the key without [[key:ALPHA]] and you type that ordinary function instead of the letter — the formula changes without any error message.\n' +
          '* **Pressing STO when you meant to look.** [[keys:SHIFT STO B]] overwrites B with whatever is on the display. To check a value, use [[keys:RCL B]].',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'You store R1 = 22 kΩ in A and R2 = 10 kΩ in B. What output does `15×B÷(A+B)` give for a 15 V input?',
          answer: 4.6875,
          unit: 'V',
          calc: [
            { expr: '22e3', store: 'A', label: 'R1 = 22 kΩ into A', unit: 'Ω' },
            { expr: '10e3', store: 'B', label: 'R2 = 10 kΩ into B', unit: 'Ω' },
            { expr: '15*B/(A+B)', label: '$V_{out}$' },
          ],
          explain: '$V_{out}$ = 15 × 10 kΩ / (22 kΩ + 10 kΩ) = **4.6875 V**. Typed with letters: [[keys:15 × ALPHA B ÷ ( ALPHA A + ALPHA B ) =]].',
        },
      },
      {
        type: 'text',
        md:
          '### An RC filter from stored R and C\n\n' +
          'The cut-off frequency of an RC low-pass filter is $f_c = \\dfrac{1}{2\\pi R C}$ and its time constant is $\\tau = RC$. Store R in A and C in B, and both formulas become short and hard to get wrong. ' +
          'Notice the brackets around the whole bottom line: they make sure the calculator divides 1 by the complete product.',
      },
      {
        type: 'keys',
        title: 'RC low-pass: $f_c$ and $\\tau$ from A and B',
        caption: 'R = 4.7 kΩ in A, C = 33 nF in B. Read the ENG results with prefixes: 1.026×10³ Hz is **1.026 kHz**, and 155.1×10⁻⁶ s is **155.1 µs**.',
        unit: 's',
        calc: [
          { expr: '4.7e3', store: 'A', label: 'Store R = 4.7 kΩ in A', unit: 'Ω' },
          { expr: '33e-9', store: 'B', label: 'Store C = 33 nF in B', unit: 'F' },
          { expr: '1/(2*pi*A*B)', label: 'Cut-off frequency $f_c$', unit: 'Hz' },
          { expr: 'A*B', label: 'Time constant $\\tau$ = RC' },
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Brackets beat guessing',
        md:
          'The fx-115MS guide lists "abbreviated multiplication" — a number written straight against π or a letter, as in 2π or 5A — as coming **before** × and ÷, so `1÷2πAB` happens to mean 1/(2πAB) on that calculator. ' +
          'Do not build on that: it is easy to misread, and other calculators and spreadsheets treat it differently. Type the brackets, or on the fx-991EX use the fraction template, and the order is never in doubt.',
      },
      {
        type: 'example',
        title: 'Retune an RC filter without retyping',
        problem: 'An RC low-pass filter uses R = 6.8 kΩ and C = 22 nF. Find (a) its cut-off frequency, (b) its time constant, and (c) the new cut-off frequency if R is changed to 3.3 kΩ.',
        steps: [
          'Store the parts: [[keys:6.8 EXP 3 SHIFT STO A]] and [[keys:22 EXP (−) 9 SHIFT STO B]] (on the fx-991EX press ×10ˣ where the fx-115MS has EXP). You may press [[key:=]] before [[keys:SHIFT STO]]; either way the value on the display is stored.',
          '(a) [[keys:1 ÷ ( 2 × SHIFT π × ALPHA A × ALPHA B ) =]] → 1063.869940, so $f_c$ ≈ **1.064 kHz**.',
          '(b) [[keys:ALPHA A × ALPHA B =]] → 1.496 × 10⁻⁴; press [[key:ENG]] to read 149.6 × 10⁻⁶: $\\tau$ ≈ **149.6 µs**.',
          '(c) Store the new resistor over the old one: [[keys:3.3 EXP 3 SHIFT STO A]]. Key the short formula again — or bring it back with [[key:▲]] and press [[key:▶]] to open it for editing — and press [[key:=]] → 2192.216847, so $f_c$ ≈ **2.192 kHz**. Only A changed; B still holds 22 nF.',
        ],
        answer: '≈ 1.064 kHz; ≈ 149.6 µs; ≈ 2.192 kHz with 3.3 kΩ.',
      },

      /* ---------------------------------------------------------------- M+ */
      {
        type: 'text',
        md:
          '## Running totals with M+ and M−\n\n' +
          'The letter M doubles as an [[independent memory]] for totals. [[key:M+]] adds the current result to M, and [[keys:SHIFT M−]] subtracts it. You do not even need [[key:=]]: type a calculation and press [[key:M+]], and it is worked out and added in one go. ' +
          '[[keys:RCL M]] shows the total, and [[keys:0 SHIFT STO M]] clears it before you start.\n\n' +
          'This suits any "add up the branches" job: the total current drawn by parallel loads, or the total power taken from several supply rails.',
      },
      {
        type: 'keys',
        title: 'Total power drawn from three supply rails',
        unit: 'W',
        caption: 'A power supply feeds a 12 V rail at 150 mA, a 5 V rail at 440 mA and a 24 V rail at 250 mA. Each rail’s power $P = V \\cdot I$ is added straight into M.',
        calc: [
          { keys: { ms: '0 [SHIFT][STO] [M]', ex: '0 [SHIFT][STO] [M]' }, label: 'Clear M first (store 0 in it)' },
          { keys: { ms: '12 [×] 150 [EXP] [(−)] 3 [M+]', ex: '12 [×] 150 [×10ˣ] [(−)] 3 [M+]' }, shows: { ms: '1.8' }, label: '12 V rail: 12 × 150 mA, then M+ instead of =' },
          { keys: { ms: '5 [×] 440 [EXP] [(−)] 3 [M+]', ex: '5 [×] 440 [×10ˣ] [(−)] 3 [M+]' }, shows: { ms: '2.2' }, label: '5 V rail' },
          { keys: { ms: '24 [×] 250 [EXP] [(−)] 3 [M+]', ex: '24 [×] 250 [×10ˣ] [(−)] 3 [M+]' }, shows: { ms: '6.' }, label: '24 V rail' },
          { keys: { ms: '[RCL] [M]', ex: '[RCL] [M]' }, shows: { ms: '10.', ex: '10' }, label: 'Read the total in watts' },
          { expr: '12*150e-3+5*440e-3+24*250e-3', label: 'Check: the same total typed in one line' },
        ],
      },
      {
        type: 'text',
        md:
          'If a load is later switched off, take it back out: [[keys:24 × 250 EXP (−) 3 SHIFT M−]] leaves 4 W in M. ' +
          'A small **M** indicator on the display reminds you that the memory is not empty.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'M is a letter too',
        md:
          'The running total lives in the same place as the letter M. [[keys:SHIFT STO M]] does not add — it **replaces** the total. And because memory survives switching off, an old total is still there tomorrow: always start a new sum with [[keys:0 SHIFT STO M]].',
      },

      /* ---------------------------------------------------------------- CALC */
      {
        type: 'text',
        md:
          '## One formula, many values: CALC\n\n' +
          'Some jobs need the same formula again and again — the reactance of one capacitor at several frequencies, or a divider for several supply voltages. ' +
          'Type the formula **once** with letters in place of the numbers, and press [[key:CALC]] instead of [[key:=]]. The calculator asks for each letter in turn; you type a value and press [[key:=]] after each. ' +
          'Press [[key:CALC]] again and it asks again, offering the values you gave last time — press [[key:=]] to keep one, or type a new one.\n\n' +
          'Pick letters that remind you of the quantity. For capacitive reactance $X_C = \\dfrac{1}{2\\pi f C}$, F for the frequency and C for the capacitance work well.',
      },
      {
        type: 'keys',
        title: 'Reactance of 100 nF at 1 kHz and 10 kHz with CALC',
        unit: 'Ω',
        caption: 'The formula is typed once. CALC then fills in F and C; the second run changes only the frequency. The last line keys 10 kHz directly as a check.',
        calc: [
          {
            keys: { ms: '1 [÷] [(] 2 [×] [SHIFT][π] [×] [ALPHA][F] [×] [ALPHA][C] [)]', ex: '1 [÷] [(] 2 [×] [SHIFT][π] [×] [ALPHA][F] [×] [ALPHA][C] [)]' },
            shows: { ms: '1÷(2×π×F×C)', ex: '1÷(2×π×F×C)' },
            label: 'Type the formula with letters — do not press =',
          },
          {
            keys: { ms: '[CALC]', ex: '[CALC]' },
            shows: { ms: 'F?' },
            label: 'CALC asks for F',
            note: { ex: 'The fx-991EX asks for each letter in turn, showing the value it holds now.' },
          },
          { keys: { ms: '1 [EXP] 3 [=]', ex: '1 [×10ˣ] 3 [=]' }, shows: { ms: 'C?' }, label: 'F = 1 kHz, then it asks for C' },
          { keys: { ms: '100 [EXP] [(−)] 9 [=]', ex: '100 [×10ˣ] [(−)] 9 [=]' }, shows: { ms: '1591.549431', ex: '1591.549431' }, label: 'C = 100 nF: $X_C$ at 1 kHz' },
          { keys: { ms: '[CALC] 10 [EXP] 3 [=] [=]', ex: '[CALC] 10 [×10ˣ] 3 [=] [=]' }, shows: { ms: '159.1549431', ex: '159.1549431' }, label: 'Again for F = 10 kHz; the second = keeps C' },
          { expr: '1/(2*pi*10e3*100e-9)', label: 'Check: 10 kHz keyed directly' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'With the reactance formula still on the display and C still holding 100 nF, run CALC once more for **F = 50 kHz**. What reactance do you get?',
          answer: 31.83,
          unit: 'Ω',
          calc: [
            { keys: { ms: '[CALC] 50 [EXP] 3 [=] [=]', ex: '[CALC] 50 [×10ˣ] 3 [=] [=]' }, label: 'CALC, F = 50 kHz, = keeps C' },
            { expr: '1/(2*pi*50e3*100e-9)', label: 'Check: the same keyed directly' },
          ],
          explain: '$X_C = 1/(2\\pi \\times 50\\text{ kHz} \\times 100\\text{ nF})$ ≈ **31.83 Ω**. Five times the frequency gives one fifth of the 159.2 Ω at 10 kHz.',
        },
      },
      {
        type: 'compare',
        items: [
          {
            title: 'fx-115MS',
            md:
              'Two-line display: the formula stays on the top line while CALC asks `F?` and then `C?` on the bottom line. ' +
              'Letters are typed with [[key:ALPHA]]; X and Y are capitals. After the result, [[key:CALC]] starts the questions again.',
          },
          {
            title: 'fx-991EX',
            md:
              'CALC works the same way on the natural display: the formula stays visible while you fill in each letter and press [[key:=]]. ' +
              'You can also type the formula with the fraction template, so it looks like the one in your notes. The last two letters are small *x* and *y*.',
          },
        ],
      },

      /* ---------------------------------------------------------------- clearing */
      {
        type: 'text',
        md:
          '## Clearing memory, and what survives switching off\n\n' +
          '[[key:AC]] clears only the display: Ans, the letters and M are untouched. That is usually what you want — but it also means old values hang around. ' +
          'On both calculators the letters and M keep their values when you switch off. What the fx-115MS does lose at switch-off, according to its guide, is its **replay** list: the earlier calculations you step through with [[key:▲]].',
      },
      {
        type: 'table',
        head: ['To clear…', 'fx-115MS', 'fx-991EX'],
        rows: [
          ['The display only', '[[key:AC]]', '[[key:AC]]'],
          ['One letter, e.g. A', '[[keys:0 SHIFT STO A]]', '[[keys:0 SHIFT STO A]]'],
          ['The running total M', '[[keys:0 SHIFT STO M]]', '[[keys:0 SHIFT STO M]]'],
          ['All letters at once', '[[keys:SHIFT CLR 1 =]] (Mcl)', '[[keys:SHIFT RESET]], choose **Variable Memory**, [[key:=]]'],
          ['Everything: modes, setup and memory', '[[keys:SHIFT CLR 3 =]] (All)', '[[keys:SHIFT RESET]], choose **Initialize All**, [[key:=]]'],
        ],
        caption: 'CLR is the SHIFT function of MODE on the fx-115MS; RESET is the SHIFT function of the 9 key on the fx-991EX. On the fx-115MS a full reset also returns to COMP mode, degrees and Norm 1.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Stale values: store fresh, or look first',
        md:
          'Because memory survives switching off, A may still hold yesterday’s resistor. Before a new problem, either store every value you are going to use, or check with [[keys:RCL A]]. ' +
          'And keep a written note of anything important: the fx-115MS guide warns that a weak battery can corrupt or lose memory contents.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Letters the calculator writes to itself',
        md:
          'On the fx-115MS, the coordinate functions Pol( and Rec( put their two results in **E** and **F**, overwriting whatever was there (you meet them in *Logs, exponentials and angles*). ' +
          'And in complex mode it is safest to keep your own values in A, B, C and M. So use A–D for component values you want to keep for a while.',
      },
      {
        type: 'keypoints',
        items: [
          'Every = puts the result in **Ans**; pressing an operator straight after a result starts the next line with Ans.',
          'Ans changes with every result, so store anything you need twice: [[keys:SHIFT STO A]] to store, [[keys:ALPHA A]] to use, [[keys:RCL A]] to look.',
          'Stored values keep all their digits — no rounding creeps in between steps.',
          '[[key:M+]] and [[keys:SHIFT M−]] keep a running total in M; clear it first with [[keys:0 SHIFT STO M]], and remember STO M replaces the total.',
          '[[key:CALC]] evaluates one formula for many values: type it with letters, then answer each prompt with a value and [[key:=]].',
          '[[key:AC]] never clears memory. Letters and M survive switching off, so store fresh values or check them before you trust them.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'On the fx-115MS you key `2.2 EXP 3 + 4.7 EXP 3 =` and then press [[key:÷]]. What does the top line show?',
        choices: ['Ans÷', '6900÷', '÷', 'Syntax ERROR'],
        answer: 0,
        explain: 'Pressing an operator straight after a result starts the new calculation with Ans — the full-precision 6900 — so the line reads `Ans÷`.',
      },
      {
        type: 'numeric',
        q: 'R1 = 1.5 kΩ and R2 = 2.7 kΩ are in series across 12 V. Key the total resistance, then divide 12 by Ans. What current flows?',
        answer: 2.857,
        unit: 'mA',
        calc: [
          { expr: '1.5e3+2.7e3', label: 'R1 + R2', unit: 'Ω' },
          { expr: '12/Ans', label: '12 V ÷ Ans' },
        ],
        explain: '1.5 kΩ + 2.7 kΩ = 4.2 kΩ, and 12 V ÷ 4.2 kΩ = **2.857 mA**.',
      },
      {
        type: 'tf',
        q: 'Pressing [[key:AC]] clears the values stored in A–F, X and Y.',
        answer: false,
        explain: 'AC only clears the display. Letters are cleared one at a time with 0 SHIFT STO, or all together with SHIFT CLR 1 = (fx-115MS) or RESET, Variable Memory (fx-991EX).',
      },
      {
        type: 'multi',
        q: 'You switch the fx-115MS off and on again. Which of these are **still there**? (choose all that apply)',
        choices: ['A resistor value stored in B', 'A running total in M', 'The list of earlier calculations you step through with ▲', 'A value stored in X'],
        answer: [0, 1, 3],
        explain: 'Letters and M keep their values when the calculator is switched off. The replay list is cleared at switch-off (and when you change mode).',
      },
      {
        type: 'match',
        q: 'Match each job with its keys.',
        pairs: [
          ['Store the displayed value in B', 'SHIFT STO B'],
          ['Use B inside a formula', 'ALPHA B'],
          ['Look at what B holds', 'RCL B'],
          ['Add the result to the running total', 'M+'],
          ['Take the result off the running total', 'SHIFT M−'],
        ],
        explain: 'STO stores, ALPHA types the letter into a formula, RCL shows the value; M+ and SHIFT M− change the total in M.',
      },
      {
        type: 'order',
        q: 'Put the steps for finding a capacitor’s reactance at a new frequency with **CALC** in order.',
        items: [
          'Type 1 ÷ (2 × π × F × C) using ALPHA for F and C',
          'Press CALC',
          'Type the frequency at the F prompt and press =',
          'Type the capacitance at the C prompt (or keep the old one) and press =',
          'Read the reactance',
        ],
        explain: 'The formula comes first, without =. CALC then asks for each letter in turn, and the result appears after the last one.',
      },
      {
        type: 'numeric',
        q: 'After [[keys:0 SHIFT STO M]] you key `9 × 120 EXP (−) 3 M+`, then `5 × 300 EXP (−) 3 M+`, then `3.3 × 200 EXP (−) 3 M+` — three rails’ powers. What does [[keys:RCL M]] show?',
        answer: 3.24,
        unit: 'W',
        calc: [
          { keys: { ms: '0 [SHIFT][STO] [M]', ex: '0 [SHIFT][STO] [M]' }, label: 'Clear M' },
          { keys: { ms: '9 [×] 120 [EXP] [(−)] 3 [M+]', ex: '9 [×] 120 [×10ˣ] [(−)] 3 [M+]' }, shows: { ms: '1.08' }, label: '9 V × 120 mA' },
          { keys: { ms: '5 [×] 300 [EXP] [(−)] 3 [M+]', ex: '5 [×] 300 [×10ˣ] [(−)] 3 [M+]' }, shows: { ms: '1.5' }, label: '5 V × 300 mA' },
          { keys: { ms: '3.3 [×] 200 [EXP] [(−)] 3 [M+]', ex: '3.3 [×] 200 [×10ˣ] [(−)] 3 [M+]' }, shows: { ms: '0.66' }, label: '3.3 V × 200 mA' },
          { keys: { ms: '[RCL] [M]', ex: '[RCL] [M]' }, label: 'The total' },
          { expr: '9*120e-3+5*300e-3+3.3*200e-3', label: 'Check: the same total in one line' },
        ],
        explain: '1.08 W + 1.5 W + 0.66 W = **3.24 W**.',
      },
      {
        type: 'mcq',
        q: 'M holds the total power of several loads. One 1.5 W load is unplugged. Which keys correct the total?',
        choices: ['1.5 SHIFT M−', '1.5 SHIFT STO M', 'RCL M − 1.5 =', '1.5 ALPHA M'],
        answer: 0,
        explain: 'SHIFT M− subtracts from M. SHIFT STO M would replace the whole total with 1.5; RCL M − 1.5 = shows the right number but leaves M unchanged; ALPHA M just types the letter.',
      },
      {
        type: 'numeric',
        q: 'A holds R = 6.8 kΩ and B holds C = 47 nF. What cut-off frequency does `1 ÷ (2 × π × A × B)` give?',
        answer: 498,
        unit: 'Hz',
        calc: [
          { expr: '6.8e3', store: 'A', label: 'R = 6.8 kΩ into A', unit: 'Ω' },
          { expr: '47e-9', store: 'B', label: 'C = 47 nF into B', unit: 'F' },
          { expr: '1/(2*pi*A*B)', label: '$f_c$' },
        ],
        explain: '$f_c = 1/(2\\pi \\times 6.8\\text{ kΩ} \\times 47\\text{ nF})$ ≈ **498 Hz**.',
      },
      { type: 'gen', exercise: 'calc-mem-divider' },
      { type: 'gen', exercise: 'calc-mem-rc-filter' },
      { type: 'gen', exercise: 'calc-mem-branch-total' },
    ],
  });

  /* ======================================================================= practice */

  /* 1 ─ divider (or its current) from stored resistors */
  EL.exercise({
    id: 'calc-mem-divider',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Voltage divider from stored resistors',
    description: 'Store R1 and R2 in A and B, then reuse them for the divider output or the divider current.',
    difficulty: 1,
    generate(rng) {
      const R1 = rng.resistor(1000, 100000, 'E12');
      let R2;
      do R2 = rng.resistor(1000, 100000, 'E12'); while (R2 === R1);
      const V = rng.pick([5, 6, 9, 12, 15, 18, 24]);
      const kind = rng.pick(['vout', 'vout', 'current']);
      const r1 = en(R1), r2 = en(R2);
      const store = [
        { expr: r1, store: 'A', label: 'R1 = ' + ohm(R1) + ' into A', unit: 'Ω' },
        { expr: r2, store: 'B', label: 'R2 = ' + ohm(R2) + ' into B', unit: 'Ω' },
      ];
      const intro = 'A divider has R1 = **' + ohm(R1) + '** (top) and R2 = **' + ohm(R2) + '** (bottom) across **' + V + ' V**. Store R1 in A and R2 in B, then ';
      const hint = 'Key R1 and press [[keys:SHIFT STO A]], key R2 and press [[keys:SHIFT STO B]]. In the formula, [[keys:ALPHA A]] and [[keys:ALPHA B]] type the letters.';
      const storeSteps = 'Store: [[keys:' + msInline(r1) + ' SHIFT STO A]] and [[keys:' + msInline(r2) + ' SHIFT STO B]] (×10ˣ instead of EXP on the fx-991EX).';
      if (kind === 'current') {
        const I = V / (R1 + R2);
        return {
          type: 'numeric',
          q: intro + 'find the current through the divider, $I = V/(R_1 + R_2)$.',
          answer: Number((I * 1e3).toPrecision(6)),
          unit: 'mA',
          calc: store.concat([{ expr: V + '/(A+B)', label: 'I = V ÷ (A + B)' }]),
          hint,
          solution: [
            storeSteps,
            'Current: [[keys:' + V + ' ÷ ( ALPHA A + ALPHA B ) =]] → ' + U.sig(I, 4) + ' A.',
            'In milliamperes: **' + U.sig(I * 1e3, 4) + ' mA** (press [[key:ENG]] to see it with ×10⁻³).',
          ],
        };
      }
      const Vo = (V * R2) / (R1 + R2);
      return {
        type: 'numeric',
        q: intro + 'find the output voltage $V_{out} = V_{in} \\cdot R_2/(R_1 + R_2)$.',
        answer: Number(Vo.toPrecision(6)),
        unit: 'V',
        calc: store.concat([{ expr: V + '*B/(A+B)', label: '$V_{out}$ = V × B ÷ (A + B)' }]),
        hint,
        solution: [
          storeSteps,
          'Output: [[keys:' + V + ' × ALPHA B ÷ ( ALPHA A + ALPHA B ) =]].',
          '$V_{out}$ = ' + V + ' × ' + ohm(R2) + ' / (' + ohm(R1) + ' + ' + ohm(R2) + ') = **' + U.sig(Vo, 4) + ' V**.',
        ],
      };
    },
  });

  /* 2 ─ RC filter from stored R and C */
  EL.exercise({
    id: 'calc-mem-rc-filter',
    subcategory: SUB,
    lesson: LESSON,
    title: 'RC filter from stored R and C',
    description: 'Store R and C once, then work out the cut-off frequency or the time constant from the letters.',
    difficulty: 2,
    generate(rng) {
      const R = rng.resistor(1000, 100000, 'E12');
      const Cap = rng.pick([10e-9, 22e-9, 33e-9, 47e-9, 68e-9, 100e-9, 220e-9, 330e-9, 470e-9, 1e-6]);
      const kind = rng.pick(['fc', 'fc', 'tau']);
      const r = en(R), c = en(Cap);
      const store = [
        { expr: r, store: 'A', label: 'R = ' + ohm(R) + ' into A', unit: 'Ω' },
        { expr: c, store: 'B', label: 'C = ' + far(Cap) + ' into B', unit: 'F' },
      ];
      const hint = 'Store R with [[keys:SHIFT STO A]] and C with [[keys:SHIFT STO B]]; then use [[keys:ALPHA A]] and [[keys:ALPHA B]]. Put the whole bottom line of $1/(2\\pi RC)$ in brackets.';
      const storeSteps = 'Store: [[keys:' + msInline(r) + ' SHIFT STO A]] and [[keys:' + msInline(c) + ' SHIFT STO B]] (on the fx-991EX, ×10ˣ in place of EXP).';
      if (kind === 'tau') {
        const tau = R * Cap;
        const ms = tau >= 1e-3;
        return {
          type: 'numeric',
          q: 'An RC circuit has R = **' + ohm(R) + '** and C = **' + far(Cap) + '**. Store them in A and B and find the time constant $\\tau = RC$' + (ms ? ' in milliseconds.' : ' in microseconds.'),
          answer: Number((tau * (ms ? 1e3 : 1e6)).toPrecision(6)),
          unit: ms ? 'ms' : 'µs',
          calc: store.concat([{ expr: 'A*B', label: '$\\tau$ = A × B' }]),
          hint,
          solution: [
            storeSteps,
            '[[keys:ALPHA A × ALPHA B =]] → ' + U.sig(tau, 4) + ' s; [[key:ENG]] shows the ×10⁻³ or ×10⁻⁶ form.',
            '$\\tau$ = **' + U.fmt(tau, 's', { notation: 'engineering', digits: 4 }) + '**.',
          ],
        };
      }
      const fc = 1 / (2 * Math.PI * R * Cap);
      return {
        type: 'numeric',
        q: 'An RC low-pass filter has R = **' + ohm(R) + '** and C = **' + far(Cap) + '**. Store them in A and B and find the cut-off frequency $f_c = 1/(2\\pi RC)$ in hertz.',
        answer: Number(fc.toPrecision(6)),
        unit: 'Hz',
        calc: store.concat([{ expr: '1/(2*pi*A*B)', label: '$f_c$ = 1 ÷ (2πAB)' }]),
        hint,
        solution: [
          storeSteps,
          '[[keys:1 ÷ ( 2 × SHIFT π × ALPHA A × ALPHA B ) =]].',
          '$f_c$ ≈ **' + U.fmt(fc, 'Hz', { notation: 'engineering', digits: 4 }) + '**.',
        ],
      };
    },
  });

  /* 3 ─ total current of parallel branches with M+ (and M−) */
  EL.exercise({
    id: 'calc-mem-branch-total',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Total branch current with M+',
    description: 'Add the currents of parallel branches into M with M+, and take one out again with SHIFT M−.',
    difficulty: 2,
    generate(rng) {
      const V = rng.pick([5, 9, 12, 15, 24]);
      const Rs = [];
      while (Rs.length < 3) {
        const r = rng.resistor(220, 10000, 'E12');
        if (!Rs.includes(r)) Rs.push(r);
      }
      const remove = rng.bool(0.4) ? rng.int(0, 2) : -1;
      const rs = Rs.map(en);
      const branch = (k) => ({
        keys: { ms: V + ' [÷] ' + numKeys(rs[k], 'ms') + ' [M+]', ex: V + ' [÷] ' + numKeys(rs[k], 'ex') + ' [M+]' },
        label: 'Branch ' + (k + 1) + ': ' + V + ' V ÷ ' + ohm(Rs[k]) + ', then M+',
      });
      const steps = [{ keys: { ms: '0 [SHIFT][STO] [M]', ex: '0 [SHIFT][STO] [M]' }, label: 'Clear M' }, branch(0), branch(1), branch(2)];
      let total = Rs.reduce((s, r) => s + V / r, 0);
      let check = rs.map((r) => V + '/' + r).join('+');
      if (remove >= 0) {
        steps.push({
          keys: { ms: V + ' [÷] ' + numKeys(rs[remove], 'ms') + ' [SHIFT][M−]', ex: V + ' [÷] ' + numKeys(rs[remove], 'ex') + ' [SHIFT][M−]' },
          label: 'Branch ' + (remove + 1) + ' switched off: SHIFT M−',
        });
        total -= V / Rs[remove];
        check = rs.filter((_, k) => k !== remove).map((r) => V + '/' + r).join('+');
      }
      steps.push({ keys: { ms: '[RCL] [M]', ex: '[RCL] [M]' }, label: 'Read the total from M' });
      steps.push({ expr: check, label: 'Check: the same total typed in one line' });
      const list = Rs.map((r, k) => '**' + ohm(r) + '**' + (k === 2 ? '' : k === 1 ? ' and ' : ', ')).join('');
      return {
        type: 'numeric',
        q: 'Three resistors, ' + list + ', are each connected across a **' + V + ' V** supply. Add the branch currents into M with M+' +
          (remove >= 0 ? '. Then branch ' + (remove + 1) + ' (' + ohm(Rs[remove]) + ') is switched off: take its current back out with SHIFT M−. What total current is now drawn?' : '. What total current does the supply provide?'),
        answer: Number((total * 1e3).toPrecision(6)),
        unit: 'mA',
        calc: steps,
        hint: 'Start with [[keys:0 SHIFT STO M]]. For each branch type V ÷ R and press [[key:M+]] instead of [[key:=]]' + (remove >= 0 ? '; [[keys:SHIFT M−]] subtracts' : '') + '. [[keys:RCL M]] shows the total.',
        solution: [
          'Clear the memory: [[keys:0 SHIFT STO M]].',
          'Each branch: ' + Rs.map((r, k) => '[[keys:' + V + ' ÷ ' + msInline(rs[k]) + ' M+]]').join(', ') + ' (×10ˣ for EXP on the fx-991EX).',
          remove >= 0 ? 'Remove branch ' + (remove + 1) + ': [[keys:' + V + ' ÷ ' + msInline(rs[remove]) + ' SHIFT M−]].' : 'Each M+ adds that branch’s current to M.',
          '[[keys:RCL M]] → ' + U.sig(total, 4) + ' A = **' + U.sig(total * 1e3, 4) + ' mA**.',
        ],
      };
    },
  });
})();
