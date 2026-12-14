/* Calculator Skills — Statistics, tables and calculus: SD mode / Statistics app for repeated measurements,
 * REG mode linear regression for V–I data, the fx-991EX Table app (and CALC on the fx-115MS) for an RC curve,
 * and ∫ / d/dx for charge, energy and slopes. Practice: a batch of readings, a V–I fit, an RC curve. */
(function () {
  'use strict';
  const SUB = 'calc-circuits';
  const LESSON = 'calc-stats-tables';
  const U = EL.util;

  /** What a display shows for a value: 10 digits, a power of ten below 0.01 (ms: trailing point on whole numbers). */
  function disp(v, md) {
    const d = EL.calc.digits(v);
    let m = d.m.replace('-', '−');
    if (md === 'ms' && !/\./.test(m) && d.e == null) m += '.';
    if (d.e == null) return m;
    return md === 'ms' ? m + U.sup(String(d.e).padStart(d.e < 0 ? 3 : 2, '0').replace('-', '−')) : m + '×10' + U.sup(d.e);
  }
  /** A number written out as keys: '500e-6' -> '500 [EXP] [(−)] 6' (fx-115MS) or with [×10ˣ] (fx-991EX). */
  function nk(x, md) {
    const s = EL.calc.n(x);
    const m = /^(\d*\.?\d*)e(-?\d+)$/.exec(s);
    if (!m) return s;
    const e = Number(m[2]);
    return m[1] + ' [' + (md === 'ms' ? 'EXP' : '×10ˣ') + '] ' + (e < 0 ? '[(−)] ' : '') + Math.abs(e);
  }
  function stats(xs) {
    const n = xs.length, S = xs.reduce((a, b) => a + b, 0), m = S / n;
    const ss = xs.reduce((a, x) => a + (x - m) * (x - m), 0);
    return { n, S, m, sn: Math.sqrt(ss / n), sn1: Math.sqrt(ss / (n - 1)) };
  }
  function linreg(x, y) {
    const n = x.length;
    const Sx = x.reduce((a, b) => a + b, 0), Sy = y.reduce((a, b) => a + b, 0);
    const Sxx = x.reduce((a, b) => a + b * b, 0), Syy = y.reduce((a, b) => a + b * b, 0), Sxy = x.reduce((a, b, i) => a + b * y[i], 0);
    const B = (n * Sxy - Sx * Sy) / (n * Sxx - Sx * Sx);
    const A = (Sy - B * Sx) / n;
    const r = (n * Sxy - Sx * Sy) / Math.sqrt((n * Sxx - Sx * Sx) * (n * Syy - Sy * Sy));
    return { A, B, r };
  }
  /** Exact decimal text of an integer count of 10^-d units: (1251027, 4) -> '125.1027'. */
  function decStr(int, d) {
    if (!d) return String(int);
    const s = String(Math.abs(int)).padStart(d + 1, '0');
    return (int < 0 ? '-' : '') + (s.slice(0, -d) + '.' + s.slice(-d)).replace(/\.?0+$/, '');
  }

  /* data used in the lesson */
  const RES = [4680, 4730, 4710, 4660, 4750, 4690, 4720, 4700];
  const VOLT = [4.98, 5.02, 5.01, 4.97, 5.03];
  const VI = { x: [1, 2, 3, 4, 5], y: [0.46, 0.93, 1.37, 1.86, 2.31] };

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Statistics, tables and calculus',
    summary: 'Mean and standard deviation of a batch of measurements, a straight-line fit to V–I data, a table of an RC charging curve, and ∫ and d/dx for charge, energy and slopes.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Enter a batch of measurements in SD mode (fx-115MS) or the Statistics app (fx-991EX) and read the mean and standard deviation',
      'Choose between the population (σn) and sample (σn−1) standard deviation',
      'Fit a straight line to V–I data with linear regression, turn its slope into a resistance and judge the fit with r',
      'Tabulate an RC charging curve with the fx-991EX Table app, or with CALC on the fx-115MS',
      'Use ∫ and d/dx for charge, energy and the slope of a curve, and check the results with a formula',
    ],
    references: [
      { book: 'casio-ms', where: 'Statistical Calculations (Standard Deviation; Regression Calculations)' },
      { book: 'casio-ex', where: 'Statistics; Table; integration and differentiation; CALC' },
    ],
    tags: ['SD mode', 'Statistics app', 'standard deviation', 'mean', 'REG mode', 'linear regression', 'correlation coefficient', 'Table app', 'CALC', 'integration', 'differentiation', 'RC charging'],
    blocks: [
      {
        type: 'text',
        md:
          'Measure ten “4.7 kΩ” resistors and you get ten slightly different numbers. Read a regulator’s output five times and the last digit wanders. ' +
          'Statistics turns a pile of readings into two useful numbers — the **mean** (the typical value) and the **[[standard deviation]]** (how far readings typically stray from it) — and a regression line turns a set of V–I points into a resistance.\n\n' +
          'Both calculators keep a list of data and work these out for you ([[SD mode]] and [[REG mode]] on the fx-115MS, the [[Statistics app]] on the fx-991EX). This lesson also covers two tools for curves: a **[[Table app|table]]** of values, and the calculus keys **∫** and **d/dx**.',
      },
      {
        type: 'text',
        md:
          '## A batch of measurements\n\n' +
          'Eight resistors from a reel marked 4.7 kΩ measure (in ohms):\n\n' +
          '4680, 4730, 4710, 4660, 4750, 4690, 4720, 4700\n\n' +
          'Typing them in ohms rather than kΩ keeps every result in ohms, so the calculator’s ENG reading gives the right prefix.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'fx-115MS: SD mode',
            md:
              '* [[keys:MODE MODE 1]] chooses **SD**; the SD indicator lights.\n' +
              '* Clear old data first: [[keys:SHIFT CLR 1 =]] (Scl).\n' +
              '* After each value press [[key:DT]] (the M+ key acts as DT in this mode). The display counts *n=*.\n' +
              '* A repeated value: `110` [[keys:SHIFT ;]] `10` [[key:DT]] enters 110 ten times.\n' +
              '* Results: [[keys:SHIFT S-VAR]] then **1** x̄, **2** xσn, **3** xσn−1; [[keys:SHIFT S-SUM]] then **1** Σx², **2** Σx, **3** n. Press [[key:=]] to show the value.',
          },
          {
            title: 'fx-991EX: the Statistics app',
            md:
              '* [[key:MENU]] Statistics, then **1-Variable**. A table with an *x* column opens.\n' +
              '* Type each value and press [[key:=]]; the cursor moves down a row.\n' +
              '* Press [[key:AC]] when the list is complete, then [[key:OPTN]] and **1-Variable Calc** for the whole set of results.\n' +
              '* The results are named x̄, σx (population) and sx (sample), among others.\n' +
              '* The data stays in the table, so you can go back, fix a typing error and look again.',
          },
        ],
      },
      {
        type: 'keys',
        title: 'Mean of eight resistors',
        caption: 'Enter the data, read x̄, then check it the long way: the sum divided by the number of values.',
        unit: 'Ω',
        calc: [
          {
            keys: { ms: '[MODE] [MODE] 1 [SHIFT][CLR] 1 [=]', ex: '[MENU] {Statistics} {1-Variable}' },
            shows: { ms: 'SD  0.', ex: 'x column, row 1' },
            label: 'One-variable statistics, old data cleared',
          },
          {
            keys: { ms: RES.join(' [DT] ') + ' [DT]', ex: RES.join(' [=] ') + ' [=] [AC]' },
            shows: { ms: 'n= 8.', ex: '8 rows of data' },
            label: 'Enter the eight values',
          },
          {
            keys: { ms: '[SHIFT][S-VAR] 1 [=]', ex: '[OPTN] {1-Variable Calc}' },
            shows: { ms: '4705.', ex: ['x̄=4705', 'σx=26.92582404', 'sx=28.78491669', 'n=8'] },
            label: 'Read the mean x̄',
          },
          { expr: '(4680+4730+4710+4660+4750+4690+4720+4700)/8', label: 'Check: the sum divided by n' },
        ],
      },
      {
        type: 'text',
        md:
          '## Which standard deviation?\n\n' +
          'Both calculators give two standard deviations. They differ only in the last step of the formula — dividing by $n$ or by $n - 1$:',
      },
      {
        type: 'formula',
        tex: '\\sigma_{n} = \\sqrt{\\frac{\\sum (x - \\bar{x})^2}{n}} \\qquad\\qquad \\sigma_{n-1} = \\sqrt{\\frac{\\sum (x - \\bar{x})^2}{n - 1}}',
        caption: 'Population standard deviation (left) and sample standard deviation (right).',
        where: [
          ['\\bar{x}', 'the mean of the data'],
          ['n', 'the number of values'],
          ['\\sigma_{n}', 'fx-115MS xσn, fx-991EX σx'],
          ['\\sigma_{n-1}', 'fx-115MS xσn−1, fx-991EX sx'],
        ],
      },
      {
        type: 'table',
        caption: 'Most bench measurements are samples, so σn−1 is the one you usually want.',
        head: ['Your data is…', 'Use', 'Example'],
        rows: [
          ['a **sample** from something bigger, and you want to describe the bigger thing', '**σn−1** (sx)', '8 resistors from a reel of 5000; 5 readings of a regulator that you could read forever'],
          ['the **whole population**, every member measured', 'σn (σx)', 'all 12 boards of a small batch, and you only care about those 12'],
        ],
      },
      {
        type: 'keys',
        title: 'Sample standard deviation of the resistors',
        caption: 'With the data still entered, read σn−1. The check uses the two sums the calculator also keeps: $\\sigma_{n-1} = \\sqrt{(\\Sigma x^2 - (\\Sigma x)^2/n)/(n-1)}$, with Σx² = 177 102 000 and Σx = 37 640.',
        unit: 'Ω',
        calc: [
          {
            keys: { ms: '[SHIFT][S-VAR] 3 [=]', ex: '[OPTN] {1-Variable Calc}' },
            shows: { ms: '28.78491669', ex: 'sx=28.78491669' },
            label: 'Read σn−1 (fx-991EX: sx in the list)',
          },
          { expr: 'sqrt((177102000-37640^2/8)/7)', label: 'Check from Σx² and Σx' },
        ],
      },
      {
        type: 'text',
        md:
          'So the batch is **4705 Ω ± 29 Ω** (one standard deviation) — about 0.6 %, well inside a 1 % tolerance. With only a few readings the two standard deviations differ noticeably (here 26.9 Ω and 28.8 Ω); with hundreds they are almost equal.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 5 V regulator is read five times: 4.98, 5.02, 5.01, 4.97, 5.03 V. What is the sample standard deviation σn−1?',
          answer: 0.02588,
          unit: 'V',
          calc: [
            {
              keys: { ms: '[MODE] [MODE] 1 [SHIFT][CLR] 1 [=] ' + VOLT.join(' [DT] ') + ' [DT] [SHIFT][S-VAR] 3 [=]', ex: '[MENU] {Statistics} {1-Variable} ' + VOLT.join(' [=] ') + ' [=] [AC] [OPTN] {1-Variable Calc}' },
              shows: { ms: '0.025884358', ex: 'sx=0.025884358' },
              label: 'Enter the readings and read σn−1',
            },
            { expr: 'sqrt((125.1027-25.01^2/5)/4)', label: 'Check with Σx² = 125.1027 and Σx = 25.01' },
          ],
          explain: 'The mean is 5.002 V and σn−1 ≈ **0.0259 V** (26 mV). σn would be a little smaller, 0.0232 V.',
        },
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Statistics slips',
        md:
          '* **Old data still in memory.** Always clear first ([[keys:SHIFT CLR 1 =]] on the fx-115MS; on the fx-991EX check the table is empty, or delete the old rows).\n' +
          '* **[[key:=]] instead of [[key:DT]]** on the fx-115MS does not store a value. Watch *n=* count up.\n' +
          '* **σn when you wanted σn−1.** For a sample, take the one with $n - 1$.\n' +
          '* **Mixed units.** Do not type some values in kΩ and others in Ω.\n' +
          '* **Forgetting to leave the mode.** [[keys:MODE 1]] / [[key:MENU]] Calculate before ordinary sums.',
      },
      {
        type: 'text',
        md:
          '## A straight line through V–I data: regression\n\n' +
          'To find a resistance from several measurements, rather than from one, fit a straight line. With voltage on the $x$ axis and current on the $y$ axis, Ohm’s law says $I = V/R$, a line through the origin with slope $1/R$. ' +
          '[[Linear regression]] finds the best line $y = A + Bx$ through the points:\n\n' +
          '* **B** is the slope: here $1/R$ (mA per volt = 1/kΩ), so $R = 1/B$.\n' +
          '* **A** is the intercept: ideally 0. A small value is a meter offset.\n' +
          '* **r**, the [[correlation coefficient]], says how close the points lie to a line: ±1 is perfect, 0 is no line at all.\n\n' +
          'These readings were taken on an unknown resistor:',
      },
      {
        type: 'table',
        caption: 'V–I readings. Current in mA, so the slope comes out in mA/V and 1/B in kΩ.',
        head: ['$V$ (V)', '1', '2', '3', '4', '5'],
        rows: [['$I$ (mA)', '0.46', '0.93', '1.37', '1.86', '2.31']],
      },
      {
        type: 'keys',
        title: 'Resistance from a regression line',
        caption: 'On the fx-115MS each point is $x$ [[key:,]] $y$ then [[key:DT]]. On the fx-991EX fill the $x$ column, then move to the top of the $y$ column with the cursor keys and fill it.',
        calc: [
          {
            keys: { ms: '[MODE] [MODE] 2 1 [SHIFT][CLR] 1 [=]', ex: '[MENU] {Statistics} {y=a+bx}' },
            shows: { ms: 'REG  0.', ex: 'x and y columns' },
            label: 'Linear regression (Lin / y=a+bx), old data cleared',
          },
          {
            keys: {
              ms: VI.x.map((x, i) => x + ' [,] ' + VI.y[i] + ' [DT]').join(' '),
              ex: VI.x.join(' [=] ') + ' [=] [▶] {up to row 1} ' + VI.y.join(' [=] ') + ' [=] [AC]',
            },
            shows: { ms: 'n= 5.', ex: '5 rows of x and y' },
            label: 'Enter the five points',
          },
          {
            keys: { ms: '[SHIFT][S-VAR] [▶] [▶] 2 [=]', ex: '[OPTN] {Regression Calc}' },
            shows: { ms: '0.463', ex: ['a=−3×10⁻³', 'b=0.463', 'r=0.9998997207'] },
            label: 'Read the slope B (fx-115MS: 1 gives A, 2 gives B, 3 gives r)',
          },
          { expr: '1/0.463', label: '$R = 1/B$, in kΩ because $B$ is in mA/V' },
        ],
      },
      {
        type: 'text',
        md:
          'The resistor is about **2.16 kΩ**, and $r$ = 0.9999 says the points lie almost exactly on a line. The intercept $A$ = −0.003 mA is a tiny meter offset that one reading alone would have hidden inside the answer.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'What r does and does not tell you',
        md:
          'An $r$ close to 1 means the points are close to *a* straight line. It does not prove the part is ohmic: a gently curving lamp filament can still give $r$ = 0.99. Look at the points too. ' +
          'Also note which way round you put the axes: with $V$ on $y$ and $I$ on $x$ the slope is $R$ itself, not $1/R$.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A V–I regression with $V$ in volts on $x$ and $I$ in mA on $y$ gives $A$ = 0.004 and $B$ = 0.2128. What is the resistance?',
          answer: 4.699,
          unit: 'kΩ',
          calc: { expr: '1/0.2128', label: '$R = 1/B$ (kΩ)' },
          explain: 'B is the slope in mA per volt, so $R = 1/B$ = 1/0.2128 ≈ **4.70 kΩ**. A is the small offset and plays no part in R.',
        },
      },
      {
        type: 'text',
        md:
          '## A table of an RC charging curve\n\n' +
          'A capacitor of 10 µF charging through 47 kΩ from 5 V follows $v(t) = 5\\left(1 - e^{-t/0.47}\\right)$, with $\\tau$ = 0.47 s. ' +
          'The fx-991EX’s **Table** app lists $f(x)$ for a whole range of $x$ in one go. The fx-115MS has no table mode, but **CALC** gets you the same values one at a time.',
      },
      {
        type: 'keys',
        title: 'v(t) of an RC circuit, every 0.25 s',
        caption: 'Type the formula with the variable X, give the range, and read the values. The last step checks one row with an ordinary calculation.',
        unit: 'V',
        calc: [
          {
            keys: {
              ms: '5 [(] 1 [−] [SHIFT][eˣ] [(] [(−)] [ALPHA][X] [÷] 0.47 [)] [)] [CALC] 0.25 [=] [CALC] 0.5 [=]',
              ex: '[MENU] {Table} 5 [(] 1 [−] [SHIFT][e■] [(−)] [x] [÷] 0.47 [▶] [)] [=] {Start} 0 [=] {End} 2.5 [=] {Step} 0.25 [=]',
            },
            shows: { ms: ['X=0.25 → 2.062605339', 'X=0.5 → 3.274342521'], ex: ['x=0, 0.25, 0.5 …', 'f(x)=0, 2.0626, 3.2743 …'] },
            label: 'fx-115MS: CALC for each time · fx-991EX: Table from 0 to 2.5 s',
            note: {
              ms: 'CALC asks X? — type the time and press =. Press CALC again for the next time; the formula stays.',
              ex: 'If it asks for g(x), press = to leave it empty. If the range screen is still showing after Step, press = once more. Scroll the table with ▼.',
            },
          },
          { expr: '5*(1-exp(-0.5/0.47))', label: 'Check the row at t = 0.5 s' },
        ],
      },
      {
        type: 'table',
        caption: 'Part of the table. After 1τ (0.47 s) the capacitor is at 63 % of 5 V; after 5τ it is within 1 %.',
        head: ['$t$ (s)', '0', '0.25', '0.5', '0.75', '1', '1.5', '2', '2.5'],
        rows: [['$v$ (V)', '0', '2.063', '3.274', '3.986', '4.404', '4.794', '4.929', '4.976']],
      },
      {
        type: 'text',
        md:
          '## ∫ and d/dx\n\n' +
          'Both calculators integrate and differentiate numerically: you give the function and the limits (or the point), and they return a number.\n\n' +
          '* **Charge** is the integral of current: $Q = \\int i\\,dt$.\n' +
          '* **Energy** stored in a capacitor charged to $V$ is $\\int_0^V Cv\\,dv = \\tfrac12CV^2$.\n' +
          '* **Capacitor current** is $C$ times the slope of its voltage: $i = C\\,dv/dt$.\n\n' +
          'On the fx-115MS the integral key is labelled **∫dx**: type the function of X, then a comma, the lower limit, a comma, the upper limit and a closing bracket. ' +
          'On most units **d/dx** is the SHIFT function printed above it, written d/dx( function , point ). ' +
          'On the fx-991EX the ∫ key opens a template with three boxes (function, lower limit, upper limit) and SHIFT ∫ gives the d/dx template; move between the boxes with the cursor keys.',
      },
      {
        type: 'keys',
        title: 'Energy stored in 100 µF at 12 V, by integration',
        caption: 'Integrate $Cv$ from 0 to 12 V, then check with $\\tfrac12CV^2$.',
        unit: 'J',
        calc: [
          {
            keys: {
              ms: '[∫dx] 100 [EXP] [(−)] 6 [×] [ALPHA][X] [,] 0 [,] 12 [)] [=]',
              ex: '[∫] 100 [×10ˣ] [(−)] 6 [×] [x] [▶] 0 [▶] 12 [=]',
            },
            shows: { ms: '7.2⁻⁰³', ex: '7.2×10⁻³' },
            label: '$\\int_0^{12} 100\\times10^{-6}\\,x\\,dx$',
            note: { ms: 'The variable is X (ALPHA X). The result may take a moment.', ex: 'Fill the boxes in order: the function, then (▶) the lower limit, then (▶) the upper limit.' },
          },
          { expr: '0.5*100e-6*12^2', label: 'Check: $\\tfrac12CV^2$' },
        ],
      },
      {
        type: 'keys',
        title: 'Slope of the RC curve at t = τ, and the capacitor current',
        caption: 'd/dx gives the slope of $v(t)$ in V/s at $t$ = 0.47 s. The exact slope is $\\frac{5}{0.47}e^{-1}$; times $C$ = 10 µF it is the capacitor current, about 39 µA.',
        calc: [
          {
            keys: {
              ms: '[SHIFT][d/dx] 5 [(] 1 [−] [SHIFT][eˣ] [(] [(−)] [ALPHA][X] [÷] 0.47 [)] [)] [,] 0.47 [)] [=]',
              ex: '[SHIFT][d/dx] 5 [(] 1 [−] [SHIFT][e■] [(−)] [x] [÷] 0.47 [▶] [)] [▶] 0.47 [=]',
            },
            shows: { ms: '3.913611076', ex: '3.913611076' },
            label: 'd/dx of $5(1 - e^{-x/0.47})$ at $x$ = 0.47',
          },
          { expr: '5/0.47*exp(-1)', label: 'Check: the exact slope $\\frac{V}{\\tau}e^{-t/\\tau}$ (V/s)' },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Calculus on a calculator',
        md:
          '* The answer is a numerical estimate. It is usually excellent for smooth circuit functions, but check it with a formula when you can.\n' +
          '* A function with sin or cos needs **radians** ($\\omega t$ is in radians): change the angle unit first, and change it back afterwards.\n' +
          '* Integration can take several seconds; wait for the result.\n' +
          '* Watch the limits’ units: time in seconds, not ms, unless the function uses ms too.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A capacitor’s charging current is $i = 10\\ \\text{mA} \\times e^{-t/0.05}$ ($t$ in seconds). How much charge flows in the first 0.1 s? Use ∫ (from 0 to 0.1), and check with $Q = I_0\\tau(1 - e^{-0.1/\\tau})$.',
          answer: 432.3,
          unit: 'µC',
          calc: [
            {
              keys: {
                ms: '[∫dx] 0.01 [×] [SHIFT][eˣ] [(] [(−)] [ALPHA][X] [÷] 0.05 [)] [,] 0 [,] 0.1 [)] [=]',
                ex: '[∫] 0.01 [×] [SHIFT][e■] [(−)] [x] [÷] 0.05 [▶] [▶] 0 [▶] 0.1 [=]',
              },
              shows: { ms: '4.323323584⁻⁰⁴', ex: '4.323323584×10⁻⁴' },
              label: '$\\int_0^{0.1} 0.01\\,e^{-x/0.05}\\,dx$ (coulombs)',
            },
            { expr: '0.01*0.05*(1-exp(-0.1/0.05))', label: 'Check: $I_0\\tau(1 - e^{-t/\\tau})$' },
          ],
          explain: '$Q$ = 0.01 × 0.05 × (1 − e⁻²) ≈ 4.323 × 10⁻⁴ C = **432 µC**.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'fx-115MS: SD is MODE MODE 1, REG is MODE MODE 2; clear with SHIFT CLR 1 = and enter each value with DT ($x$ , $y$ DT for pairs).',
          'fx-991EX: MENU → Statistics → 1-Variable or y=a+bx; type the data into the table, AC, then OPTN for the results.',
          'Mean x̄; σn (σx) for a whole population; σn−1 (sx) for a sample — the usual case for bench measurements.',
          'Linear regression gives $y = A + Bx$: with $I$ on $y$ and $V$ on $x$, $B = 1/R$. r near ±1 means the points lie close to a line.',
          'The fx-991EX Table app lists $f(x)$ over a range; on the fx-115MS use CALC with the formula once per value.',
          '∫ gives charge from current and energy from $Cv$; d/dx gives slopes such as $dv/dt$ for $i = C\\,dv/dt$.',
          'Finish with a check: the mean as sum ÷ n, σ from Σx² and Σx, R from 1/B, a table row or an integral from its formula.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'You measure 12 capacitors from a reel of 4000 to estimate how much the whole reel varies. Which standard deviation do you report?',
        choices: ['σn−1 (fx-991EX: sx), because the 12 are a sample of the reel', 'σn (fx-991EX: σx), because you measured 12 values', 'The larger of the two, to be safe', 'Either: they are always equal'],
        answer: 0,
        explain: 'The 12 capacitors stand in for 4000, so they are a sample: use σn−1. σn describes only the 12 themselves.',
      },
      {
        type: 'numeric',
        q: 'Five readings of a reference: 2.497, 2.503, 2.501, 2.498, 2.506 V. What is their mean?',
        answer: 2.501,
        unit: 'V',
        tolerance: 0.0005,
        calc: [
          {
            keys: { ms: '[MODE] [MODE] 1 [SHIFT][CLR] 1 [=] 2.497 [DT] 2.503 [DT] 2.501 [DT] 2.498 [DT] 2.506 [DT] [SHIFT][S-VAR] 1 [=]', ex: '[MENU] {Statistics} {1-Variable} 2.497 [=] 2.503 [=] 2.501 [=] 2.498 [=] 2.506 [=] [AC] [OPTN] {1-Variable Calc}' },
            shows: { ms: '2.501', ex: 'x̄=2.501' },
            label: 'Enter the readings and read x̄',
          },
          { expr: '(2.497+2.503+2.501+2.498+2.506)/5', label: 'Check: sum ÷ n' },
        ],
        explain: 'Sum 12.505 V ÷ 5 = **2.501 V**.',
      },
      {
        type: 'numeric',
        q: 'For the same five readings (2.497, 2.503, 2.501, 2.498, 2.506 V), what is the sample standard deviation σn−1?',
        answer: 0.003674,
        unit: 'V',
        calc: [
          {
            keys: { ms: '[SHIFT][S-VAR] 3 [=]', ex: '[OPTN] {1-Variable Calc}' },
            shows: { ms: '3.674234614⁻⁰³', ex: 'sx=3.674234614×10⁻³' },
            label: 'With the data still entered, read σn−1',
          },
          { expr: 'sqrt((31.275059-12.505^2/5)/4)', label: 'Check with Σx² = 31.275059 and Σx = 12.505' },
        ],
        explain: 'σn−1 ≈ **0.0037 V** (3.7 mV). The fx-115MS shows it with a small exponent: 3.674234614⁻⁰³.',
      },
      {
        type: 'tf',
        q: 'In a linear regression with voltage on $x$ and current on $y$, the coefficient B is the resistance.',
        answer: false,
        explain: 'B is the slope ΔI/ΔV = 1/R (a conductance). Take 1/B for the resistance, or swap the axes so that B = R.',
      },
      {
        type: 'numeric',
        q: 'A regression of current (mA, on $y$) against voltage (V, on $x$) gives B = 0.4545. What is the resistance?',
        answer: 2.2,
        unit: 'kΩ',
        calc: { expr: '1/0.4545', label: '$R = 1/B$ (kΩ, because B is in mA/V)' },
        explain: '$R = 1/B$ = 1/0.4545 ≈ **2.20 kΩ**.',
      },
      {
        type: 'multi',
        q: 'Which statements about the correlation coefficient r are true? (choose all that apply)',
        choices: [
          'r = 0.9999 means the points lie very close to a straight line',
          'r near −1 means a good straight line that slopes downwards',
          'r has no unit',
          'r = 0.99 proves the component obeys Ohm’s law',
        ],
        answer: [0, 1, 2],
        explain: 'r measures how straight the points are, with its sign giving the direction of the slope. A slightly curved characteristic can still give r = 0.99, so it proves nothing on its own.',
      },
      {
        type: 'match',
        q: 'Match each bench task with the calculator tool.',
        pairs: [
          ['The spread of a batch of resistors', 'SD mode / 1-Variable statistics'],
          ['A resistance from several V–I points', 'REG Lin / y=a+bx regression'],
          ['Capacitor voltage every 0.1 s', 'Table (fx-991EX) or CALC (fx-115MS)'],
          ['Charge delivered by a changing current', '∫'],
        ],
        explain: 'One list of numbers → 1-variable statistics; pairs that should lie on a line → regression; a formula at many points → Table or CALC; area under a curve → ∫.',
      },
      {
        type: 'order',
        q: 'Put the fx-115MS steps for finding σn−1 of a set of readings in order.',
        items: ['MODE MODE 1 (SD)', 'SHIFT CLR 1 = (clear old data)', 'Each value followed by DT', 'SHIFT S-VAR 3', '='],
        explain: 'Choose SD, clear the statistics memory, enter the data with DT, then recall xσn−1 with SHIFT S-VAR 3 and =.',
      },
      {
        type: 'numeric',
        q: 'Use ∫ to find the energy stored in a 47 µF capacitor charged to 9 V ($\\int_0^9 47\\times10^{-6}\\,x\\,dx$).',
        answer: 1.9035,
        unit: 'mJ',
        calc: [
          {
            keys: {
              ms: '[∫dx] 47 [EXP] [(−)] 6 [×] [ALPHA][X] [,] 0 [,] 9 [)] [=]',
              ex: '[∫] 47 [×10ˣ] [(−)] 6 [×] [x] [▶] 0 [▶] 9 [=]',
            },
            shows: { ms: '1.9035⁻⁰³', ex: '1.9035×10⁻³' },
            label: 'The integral, in joules',
          },
          { expr: '0.5*47e-6*9^2', label: 'Check: $\\tfrac12CV^2$' },
        ],
        explain: '$W = \\tfrac12CV^2$ = 0.5 × 47 µF × 81 V² ≈ **1.90 mJ**, the same as the integral.',
      },
      {
        type: 'mcq',
        q: 'The fx-115MS has no Table mode. What is the quickest way to get $v(t) = 12(1 - e^{-t/0.01})$ at several times?',
        choices: [
          'Type the formula once with ALPHA X, then press CALC and give each time in turn',
          'Use REG mode with the times as x data',
          'Use EQN mode with degree 2',
          'Retype the whole formula for every time',
        ],
        answer: 0,
        explain: 'CALC keeps the formula and asks for X each time you press it, which is the fx-115MS’s stand-in for a table.',
      },
      {
        type: 'numeric',
        q: 'What is the slope $dv/dt$ of $v(t) = 12(1 - e^{-t/0.01})$ at $t$ = 0 (in V/s)? Use d/dx at 0, then check with $V/\\tau$.',
        answer: 1200,
        unit: 'V/s',
        calc: [
          {
            keys: {
              ms: '[SHIFT][d/dx] 12 [(] 1 [−] [SHIFT][eˣ] [(] [(−)] [ALPHA][X] [÷] 0.01 [)] [)] [,] 0 [)] [=]',
              ex: '[SHIFT][d/dx] 12 [(] 1 [−] [SHIFT][e■] [(−)] [x] [÷] 0.01 [▶] [)] [▶] 0 [=]',
            },
            shows: { ms: '1200.', ex: '1200' },
            label: 'd/dx at x = 0',
          },
          { expr: '12/0.01', label: 'Check: the initial slope is $V/\\tau$' },
        ],
        explain: 'At $t$ = 0 the slope is $V/\\tau$ = 12/0.01 = **1200 V/s**: if the capacitor kept charging at that rate, it would reach 12 V after one time constant.',
      },
      { type: 'gen', exercise: 'calc-stats-batch' },
      { type: 'gen', exercise: 'calc-regression-resistance' },
      { type: 'gen', exercise: 'calc-rc-curve' },
    ],
  });

  /* ------------------------------------------------------------ practice */
  EL.exercise({
    id: 'calc-stats-batch',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Mean and standard deviation of a batch',
    description: 'Enter a set of readings in SD mode or the Statistics app and read the mean, σn or σn−1.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['res', 'res', 'volt']);
      let ints, d, unit, what, label;
      const n = rng.int(5, 8);
      if (kind === 'res') {
        const nom = rng.pick([1000, 2200, 3300, 4700, 6800, 10000]);
        const stepv = nom >= 10000 ? 10 : nom >= 2200 ? 10 : 1;
        ints = [];
        for (let k = 0; k < n; k++) ints.push(Math.round((nom * (1 + (rng.next() - 0.5) * 0.03)) / stepv) * stepv);
        d = 0; unit = 'Ω'; what = n + ' resistors from a reel marked ' + U.ohm(nom) + ' measure (in ohms)';
      } else {
        const nom = rng.pick([3.3, 5, 12]);
        d = nom === 3.3 ? 3 : 2;
        const scale = Math.pow(10, d);
        ints = [];
        for (let k = 0; k < n; k++) ints.push(Math.round(nom * scale * (1 + (rng.next() - 0.5) * 0.012)));
        unit = 'V'; what = 'A ' + nom + ' V supply is read ' + n + ' times (in volts)';
      }
      const scale = Math.pow(10, d);
      const xs = ints.map((v) => v / scale);
      const txt = ints.map((v) => decStr(v, d));
      const S = ints.reduce((a, b) => a + b, 0), S2 = ints.reduce((a, b) => a + b * b, 0);
      const st = stats(xs);
      const ask = rng.pick(['mean', 'sample', 'pop']);
      const val = ask === 'mean' ? st.m : ask === 'sample' ? st.sn1 : st.sn;
      const msKey = { mean: 1, pop: 2, sample: 3 }[ask];
      const exName = { mean: 'x̄', pop: 'σx', sample: 'sx' }[ask];
      const msName = { mean: 'x̄', pop: 'xσn', sample: 'xσn−1' }[ask];
      const Ss = decStr(S, d), S2s = decStr(S2, 2 * d);
      const check = ask === 'mean'
        ? { expr: '(' + txt.join('+') + ')/' + n, label: 'Check: sum ÷ n' }
        : { expr: 'sqrt((' + S2s + '-' + Ss + '^2/' + n + ')/' + (ask === 'sample' ? n - 1 : n) + ')', label: 'Check with Σx² = ' + S2s + ' and Σx = ' + Ss };
      label = ask === 'mean' ? 'the mean' : ask === 'sample' ? 'the sample standard deviation σn−1' : 'the population standard deviation σn';
      return {
        type: 'numeric',
        q: what + ': ' + ints.map((v) => (v / scale).toFixed(d)).join(', ') + '. What is ' + label + '?',
        answer: Number(val.toPrecision(6)),
        unit,
        tolerance: ask === 'mean' ? 0.0005 : 0.01,
        calc: [
          {
            keys: {
              ms: '[MODE] [MODE] 1 [SHIFT][CLR] 1 [=] ' + txt.join(' [DT] ') + ' [DT] [SHIFT][S-VAR] ' + msKey + ' [=]',
              ex: '[MENU] {Statistics} {1-Variable} ' + txt.join(' [=] ') + ' [=] [AC] [OPTN] {1-Variable Calc}',
            },
            shows: { ms: disp(val, 'ms'), ex: exName + '=' + disp(val, 'ex') },
            label: 'Enter the data and read ' + msName + ' (fx-991EX: ' + exName + ')',
          },
          check,
        ],
        hint: 'Clear the statistics memory first, enter every value, and count n. ' + (ask === 'mean' ? 'The mean is x̄.' : ask === 'sample' ? 'Sample: the standard deviation with n − 1 (xσn−1, sx).' : 'Population: the standard deviation with n (xσn, σx).'),
        solution: [
          'fx-115MS: [[keys:MODE MODE 1]] (SD), [[keys:SHIFT CLR 1 =]], then each value followed by [[key:DT]] until *n=* ' + n + '.',
          'fx-991EX: [[key:MENU]] Statistics → 1-Variable, each value followed by [[key:=]], then [[key:AC]].',
          'Read ' + msName + ' with [[keys:SHIFT S-VAR]] ' + msKey + ' [[key:=]] (fx-115MS), or ' + exName + ' in [[key:OPTN]] 1-Variable Calc (fx-991EX).',
          ask === 'mean' ? 'x̄ = ' + Ss + ' ÷ ' + n + ' = **' + U.sig(val, 6) + ' ' + unit + '**.' : 'Σx = ' + Ss + ', Σx² = ' + S2s + ', so ' + msName + ' = **' + U.sig(val, 4) + ' ' + unit + '**.',
        ],
      };
    },
  });

  const RK = [0.47, 0.68, 1, 1.5, 2.2, 3.3, 4.7, 6.8, 10];
  EL.exercise({
    id: 'calc-regression-resistance',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Resistance from a V–I regression',
    description: 'Fit y = A + Bx to five V–I readings with REG Lin / y=a+bx and take R = 1/B.',
    difficulty: 2,
    generate(rng) {
      const R = rng.pick(RK);
      const xs = rng.pick([[1, 2, 3, 4, 5], [2, 4, 6, 8, 10], [0.5, 1, 1.5, 2, 2.5]]);
      const ys = xs.map((v) => Number(((v / R) * (1 + (rng.next() - 0.5) * 0.03)).toPrecision(3)));
      const { A, B, r } = linreg(xs, ys);
      const Rfit = 1 / B;
      const msShow = (v) => disp(v, 'ms'), exShow = (v) => disp(v, 'ex');
      return {
        type: 'numeric',
        q: 'A resistor is measured at five voltages. With $V$ (volts) on $x$ and $I$ (mA) on $y$: ' +
          xs.map((v, i) => '(' + v + ' V, ' + ys[i] + ' mA)').join(', ') + '. Use linear regression to find its resistance.',
        answer: Number(Rfit.toPrecision(6)),
        unit: 'kΩ',
        tolerance: 0.01,
        calc: [
          {
            keys: {
              ms: '[MODE] [MODE] 2 1 [SHIFT][CLR] 1 [=] ' + xs.map((v, i) => v + ' [,] ' + ys[i] + ' [DT]').join(' '),
              ex: '[MENU] {Statistics} {y=a+bx} ' + xs.join(' [=] ') + ' [=] [▶] {up to row 1} ' + ys.join(' [=] ') + ' [=] [AC]',
            },
            shows: { ms: 'n= 5.', ex: '5 rows of x and y' },
            label: 'Linear regression, data entered',
          },
          {
            keys: { ms: '[SHIFT][S-VAR] [▶] [▶] 2 [=]', ex: '[OPTN] {Regression Calc}' },
            shows: { ms: msShow(B), ex: ['a=' + exShow(A), 'b=' + exShow(B), 'r=' + exShow(r)] },
            label: 'Read the slope B',
          },
          { expr: EL.calc.expr`1/${B}`, label: '$R = 1/B$ (kΩ)' },
        ],
        hint: 'B is the slope in mA per volt, which is 1/R with R in kΩ.',
        solution: [
          'fx-115MS: [[keys:MODE MODE 2]] 1 (Lin), [[keys:SHIFT CLR 1 =]], then each point as $x$ [[key:,]] $y$ [[key:DT]]; B is [[keys:SHIFT S-VAR]] [[key:▶]] [[key:▶]] 2 [[key:=]].',
          'fx-991EX: [[key:MENU]] Statistics → y=a+bx, fill the x and y columns, [[key:AC]], then [[key:OPTN]] Regression Calc.',
          'B ≈ ' + U.sig(B, 5) + ' mA/V, A ≈ ' + U.sig(A, 3).replace('-', '−') + ' mA, r ≈ ' + U.sig(r, 6) + '.',
          '$R = 1/B$ ≈ **' + U.sig(Rfit, 4) + ' kΩ** (marked value ' + R + ' kΩ).',
        ],
      };
    },
  });

  const RC_R = [[10e3, '10 kΩ'], [22e3, '22 kΩ'], [47e3, '47 kΩ'], [100e3, '100 kΩ'], [4.7e3, '4.7 kΩ'], [1e3, '1 kΩ']];
  const RC_C = [[1e-6, '1 µF'], [2.2e-6, '2.2 µF'], [10e-6, '10 µF'], [22e-6, '22 µF'], [100e-6, '100 µF'], [470e-9, '470 nF']];
  EL.exercise({
    id: 'calc-rc-curve',
    subcategory: SUB,
    lesson: LESSON,
    title: 'An RC charging curve: table, ∫ and d/dx',
    description: 'Read a capacitor voltage from Table or CALC, integrate the charging current, or differentiate the voltage.',
    difficulty: 3,
    generate(rng) {
      const [R, Rt] = rng.pick(RC_R);
      const [C, Ct] = rng.pick(RC_C);
      const V = rng.pick([5, 9, 12, 15]);
      const tau = Number((R * C).toPrecision(4));
      const mult = rng.pick([0.25, 0.5, 0.75, 1, 1.5, 2, 3]);
      const t = Number((tau * mult).toPrecision(3));
      const kind = rng.pick(['table', 'charge', 'slope']);
      const plain = (x) => String(Number(x.toPrecision(4)));
      const tauS = plain(tau), tS = plain(t), tF = U.fmt(t, 's', { notation: 'engineering' });
      const intro = 'A ' + Ct + ' capacitor charges through ' + Rt + ' from ' + V + ' V, so $\\tau = RC$ = ' + U.fmt(tau, 's', { notation: 'engineering' }) + '. ';
      const fMs = V + ' [(] 1 [−] [SHIFT][eˣ] [(] [(−)] [ALPHA][X] [÷] ' + nk(tau, 'ms') + ' [)] [)]';
      const fEx = V + ' [(] 1 [−] [SHIFT][e■] [(−)] [x] [÷] ' + nk(tau, 'ex') + ' [▶] [)]';
      if (kind === 'table') {
        const v = V * (1 - Math.exp(-t / tau));
        return {
          type: 'numeric',
          q: intro + 'What is its voltage at $t$ = ' + U.fmt(t, 's', { notation: 'engineering' }) + '? (fx-991EX: Table with $f(x) = ' + V + '(1 - e^{-x/\\tau})$; fx-115MS: CALC.)',
          answer: Number(v.toPrecision(6)),
          unit: 'V',
          tolerance: 0.01,
          calc: [
            {
              keys: { ms: fMs + ' [CALC] ' + nk(t, 'ms') + ' [=]', ex: '[MENU] {Table} ' + fEx + ' [=] {Start} ' + nk(t, 'ex') + ' [=] {End} ' + nk(t, 'ex') + ' [=] {Step} 1 [=]' },
              shows: { ms: disp(v, 'ms'), ex: 'f(x)=' + disp(v, 'ex') },
              label: 'Formula, then the value at t (fx-991EX: a one-row table)',
            },
            { expr: EL.calc.expr`${V}*(1-exp(-${t}/${tau}))`, label: 'Check: $V(1 - e^{-t/\\tau})$' },
          ],
          hint: '$v(t) = V(1 - e^{-t/\\tau})$. Time in seconds.',
          solution: [
            'fx-115MS: type ' + V + '(1 − e^(−X ÷ ' + tauS + ')) with [[keys:ALPHA X]], press [[key:CALC]], give X = ' + tS + ', [[key:=]].',
            'fx-991EX: [[key:MENU]] Table, $f(x)$ = the same formula with the **x** key, Start and End ' + tS + ' (or a range that includes it).',
            '$t/\\tau$ = ' + mult + ', so $v$ = ' + V + '(1 − e^(−' + mult + ')) ≈ **' + U.sig(v, 4) + ' V**.',
          ],
        };
      }
      if (kind === 'charge') {
        const I0 = V / R;
        const Q = I0 * tau * (1 - Math.exp(-t / tau));
        const unitQ = Q < 1e-3 ? 'µC' : 'mC';
        const sc = unitQ === 'µC' ? 1e6 : 1e3;
        return {
          type: 'numeric',
          q: intro + 'The charging current is $i = (' + V + '\\ \\text{V}/\\text{' + Rt + '})\\,e^{-t/\\tau}$. Use ∫ to find the charge delivered in the first ' + U.fmt(t, 's', { notation: 'engineering' }) + ', in ' + unitQ + '.',
          answer: Number((Q * sc).toPrecision(6)),
          unit: unitQ,
          tolerance: 0.01,
          calc: [
            {
              keys: {
                ms: '[∫dx] ' + nk(I0, 'ms') + ' [×] [SHIFT][eˣ] [(] [(−)] [ALPHA][X] [÷] ' + nk(tau, 'ms') + ' [)] [,] 0 [,] ' + nk(t, 'ms') + ' [)] [=]',
                ex: '[∫] ' + nk(I0, 'ex') + ' [×] [SHIFT][e■] [(−)] [x] [÷] ' + nk(tau, 'ex') + ' [▶] [▶] 0 [▶] ' + nk(t, 'ex') + ' [=]',
              },
              shows: { ms: disp(Q, 'ms'), ex: disp(Q, 'ex') },
              label: '$\\int_0^{t} I_0e^{-x/\\tau}\\,dx$ with $I_0$ = ' + U.fmt(I0, 'A', { notation: 'engineering' }) + ' (coulombs)',
            },
            { expr: EL.calc.expr`${I0}*${tau}*(1-exp(-${t}/${tau}))`, label: 'Check: $I_0\\tau(1 - e^{-t/\\tau})$' },
          ],
          hint: '$I_0 = V/R$ = ' + U.fmt(I0, 'A', { notation: 'engineering' }) + '. Integrate from 0 to ' + tS + ' s; the result is in coulombs.',
          solution: [
            '$I_0 = V/R$ = ' + V + ' / ' + Rt + ' = ' + U.fmt(I0, 'A', { notation: 'engineering' }) + '.',
            'fx-115MS: [[key:∫dx]] ' + plain(I0) + ' × e^(−X ÷ ' + tauS + ') [[key:,]] 0 [[key:,]] ' + tS + ' [[key:)]] [[key:=]]. fx-991EX: [[key:∫]], the same function, then the limits 0 and ' + tS + '.',
            'Formula check: $Q = I_0\\tau(1 - e^{-t/\\tau})$ = ' + U.fmt(Q, 'C', { notation: 'engineering', digits: 4 }) + ' = **' + U.sig(Q * sc, 4) + ' ' + unitQ + '**.',
          ],
        };
      }
      const slope = (V / tau) * Math.exp(-t / tau);
      const iC = C * slope;
      const unitI = iC < 1e-3 ? 'µA' : 'mA';
      const sc = unitI === 'µA' ? 1e6 : 1e3;
      return {
        type: 'numeric',
        q: intro + 'Use d/dx on $v(t) = ' + V + '(1 - e^{-t/\\tau})$ at $t$ = ' + U.fmt(t, 's', { notation: 'engineering' }) + ', then $i = C\\,dv/dt$. What current flows into the capacitor, in ' + unitI + '?',
        answer: Number((iC * sc).toPrecision(6)),
        unit: unitI,
        tolerance: 0.01,
        calc: [
          {
            keys: {
              ms: '[SHIFT][d/dx] ' + fMs + ' [,] ' + nk(t, 'ms') + ' [)] [=]',
              ex: '[SHIFT][d/dx] ' + fEx + ' [▶] ' + nk(t, 'ex') + ' [=]',
            },
            shows: { ms: disp(slope, 'ms'), ex: disp(slope, 'ex') },
            label: '$dv/dt$ at $t$ = ' + tF + ' (V/s)',
          },
          { expr: EL.calc.expr`${C}*${V}/${tau}*exp(-${t}/${tau})`, label: 'Check: $i = C\\frac{V}{\\tau}e^{-t/\\tau}$' },
        ],
        hint: 'The slope of $V(1 - e^{-t/\\tau})$ is $\\frac{V}{\\tau}e^{-t/\\tau}$; multiply by C for the current.',
        solution: [
          'fx-115MS: [[keys:SHIFT d/dx]] ' + V + '(1 − e^(−X ÷ ' + tauS + ')) [[key:,]] ' + tS + ' [[key:)]] [[key:=]]. fx-991EX: [[keys:SHIFT d/dx]], the same function, then ' + tS + ' in the lower box.',
          '$dv/dt$ ≈ ' + U.sig(slope, 4) + ' V/s.',
          '$i = C\\,dv/dt$ = ' + Ct + ' × ' + U.sig(slope, 4) + ' V/s ≈ **' + U.sig(iC * sc, 4) + ' ' + unitI + '**.',
        ],
      };
    },
  });

  EL.glossary([
    {
      term: 'Standard deviation',
      see: LESSON,
      aliases: ['standard deviations', 'sample standard deviation', 'population standard deviation', 'σn−1', 'σn'],
      def: 'A measure of how far values typically lie from their mean: the square root of the average squared distance from the mean. Dividing by $n$ gives the population value σn; dividing by $n - 1$ gives the sample value σn−1, used when the data is a sample of something larger.',
    },
    {
      term: 'Linear regression',
      see: LESSON,
      aliases: ['regression line', 'least-squares line', 'line of best fit'],
      def: 'Fitting the straight line $y = A + Bx$ that best matches a set of points (the line with the smallest sum of squared vertical distances). For current against voltage, the slope B is 1/R.',
    },
    {
      term: 'Correlation coefficient',
      see: LESSON,
      aliases: ['correlation coefficient r', 'Pearson correlation'],
      def: 'A number r from −1 to +1 that says how closely points follow a straight line: ±1 is a perfect line (rising or falling), 0 is no linear relationship. It does not prove that a relationship really is linear.',
    },
  ]);
})();
