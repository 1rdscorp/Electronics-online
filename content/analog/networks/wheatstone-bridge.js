/* Network analysis (DC) — lesson: The Wheatstone bridge */
(function () {
  'use strict';
  const EL = window.EL;

  /* Bridge diagram. mode 'measure': ratio arms, unknown and decade box with a galvanometer;
     mode 'strain': quarter bridge with a strain gauge and an output voltage. */
  function bridgeSvg(narrow, mode) {
    const W = narrow ? 340 : 460;
    const H = 300;
    const b = EL.netSvg.start(W, H, mode === 'strain' ? 'Quarter-bridge strain-gauge circuit' : 'Wheatstone bridge with an unknown resistor, ratio arms, a decade box and a galvanometer');
    const C = b.C;
    const xs = narrow ? 30 : 46;
    const xc = narrow ? 196 : 262;
    const hw = narrow ? 96 : 128;
    const yt = 46;
    const yb = 250;
    const ym = (yt + yb) / 2;
    const xl = xc - hw;
    const xr = xc + hw;
    b.wire([[xc, yt], [xc, yt - 18], [xs, yt - 18], [xs, ym - 20]]);
    b.bat(xs, ym - 20, xs, ym + 20, { plusSide: 1 });
    b.wire([[xs, ym + 20], [xs, yb + 18], [xc, yb + 18], [xc, yb]]);
    b.text(xs + 20, ym + 4, 'V_S', { a: 'l', b: 1, sz: 13 });
    const st = mode === 'strain';
    b.res(xc, yt, xl, ym, { len: 46 });
    b.res(xl, ym, xc, yb, { len: 46, c: st ? C.warn : C.analog });
    b.res(xc, yt, xr, ym, { len: 46 });
    b.res(xr, ym, xc, yb, { len: 46, c: st ? C.ink : C.accent });
    const mx1 = (xc + xl) / 2;
    const my1 = (yt + ym) / 2;
    const my2 = (ym + yb) / 2;
    const mx2 = (xc + xr) / 2;
    b.text(mx1 - 30, my1 - 6, 'R_1', { a: 'r', b: 1, sz: 13 });
    b.text(mx1 - 30, my1 + 10, st ? '350 Ω' : 'ratio arm', { a: 'r', sz: 11, c: C.muted });
    b.text(mx1 - 30, my2 + 4, st ? 'gauge' : 'R_x', { a: 'r', b: 1, sz: 13, c: st ? C.warn : C.analog });
    b.text(mx1 - 30, my2 + 20, st ? '350 Ω + ΔR' : 'unknown', { a: 'r', sz: 11, c: C.muted });
    b.text(mx2 + 30, my1 - 6, 'R_2', { a: 'l', b: 1, sz: 13 });
    b.text(mx2 + 30, my1 + 10, st ? '350 Ω' : 'ratio arm', { a: 'l', sz: 11, c: C.muted });
    b.text(mx2 + 30, my2 + 4, 'R_3', { a: 'l', b: 1, sz: 13, c: st ? C.ink : C.accent });
    b.text(mx2 + 30, my2 + 20, st ? '350 Ω' : 'decade box', { a: 'l', sz: 11, c: C.muted });
    if (st) {
      b.wire([[xl, ym], [xc - 34, ym]]);
      b.wire([[xc + 34, ym], [xr, ym]]);
      b.term(xc - 34, ym);
      b.term(xc + 34, ym);
      b.text(xc, ym + 5, 'V_{out}', { b: 1, sz: 13, c: C.field });
      b.text(xc - 34, ym - 12, '+', { b: 1, sz: 13, c: C.pos });
      b.text(xc + 34, ym - 12, '−', { b: 1, sz: 13, c: C.muted });
    } else {
      b.wire([[xl, ym], [xr, ym]]);
      b.meter(xc, ym, 'G', { r: 15 });
    }
    [[xc, yt], [xc, yb], [xl, ym], [xr, ym]].forEach(([x, y]) => b.dot(x, y));
    b.text(xl - 6, ym - 12, 'A', { a: 'r', b: 1, sz: 13, c: C.field });
    b.text(xr + 6, ym - 12, 'B', { a: 'l', b: 1, sz: 13, c: C.field });
    return b.svg(narrow ? null : 480);
  }

  EL.lesson({
    id: 'wheatstone-bridge',
    subcategory: 'dc-circuits',
    title: 'The Wheatstone bridge',
    summary: 'Two voltage dividers side by side and a sensitive detector between them. Balance the bridge to measure an unknown resistance precisely, then use the unbalanced bridge to turn the tiny resistance changes of strain gauges and thermistors into a voltage.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Explain the bridge as two voltage dividers and find its output voltage $V_A - V_B$',
      'Derive and use the balance condition $R_x = R_3 \\cdot R_1/R_2$',
      'Choose a ratio and use a decade box and galvanometer to balance a bridge',
      'Estimate the output of a slightly unbalanced bridge, including a strain-gauge quarter bridge',
      'Find the Thevenin equivalent a bridge presents to its detector',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 6, sections 6–5 (The Wheatstone bridge, including the unbalanced bridge and strain gauges) and 6–6 (Thevenizing a bridge circuit)' },
      { book: 'grob', where: 'Chapter 6, section 6–6 (The Wheatstone bridge); Chapter 10, section 10–4 (Thevenizing a bridge circuit)' },
    ],
    tags: ['wheatstone bridge', 'balanced bridge', 'galvanometer', 'null method', 'strain gauge', 'thermistor', 'decade box'],
    blocks: [
      {
        type: 'text',
        md:
          'How would you measure a resistor to four significant figures? An ordinary ohmmeter reads perhaps ±1 %. The **[[Wheatstone bridge]]**, popularized by Charles Wheatstone in the 1840s, does far better with a clever trick: instead of *reading* a value off a meter, it **compares** the unknown with accurate standard resistors, and the meter only has to say “zero” or “not zero”. That is called a **null method**, and it is the reason the bridge is still the heart of precision resistance measurement and of most strain, pressure and weight sensors.',
      },
      { type: 'text', md: '## Two dividers side by side' },
      {
        type: 'figure',
        svg: bridgeSvg(false, 'measure'),
        svgNarrow: bridgeSvg(true, 'measure'),
        caption: 'The bridge used in this lesson. $R_1$ and $R_x$ form a divider whose middle is node A; $R_2$ and $R_3$ form a second divider with middle B. The [[galvanometer]] G compares the two.',
      },
      {
        type: 'text',
        md:
          'Look past the diamond shape: the bridge is just **two [[voltage divider|voltage dividers]] connected across the same source**. The left divider ($R_1$ over $R_x$) sets node A, the right divider ($R_2$ over $R_3$) sets node B. The detector sits between A and B and responds to their **difference**:',
      },
      {
        type: 'formula',
        tex: 'V_A = V_S \\cdot \\frac{R_x}{R_1 + R_x} \\\\ V_B = V_S \\cdot \\frac{R_3}{R_2 + R_3} \\\\ V_{out} = V_A - V_B',
        caption: 'Node voltages and output of an unloaded bridge',
        where: [
          ['V_A, V_B', 'node voltages measured from the bottom of the bridge'],
          ['V_{out}', 'output voltage across the detector terminals (with no detector current)'],
          ['R_1, R_2', 'the ratio arms; $R_3$ is the adjustable arm; $R_x$ is the unknown'],
        ],
      },
      { type: 'text', md: '## Balance' },
      {
        type: 'text',
        md:
          'The bridge is **balanced** when $V_A = V_B$. Then there is no voltage across the detector and no current through it — the galvanometer needle sits on zero. Setting the two divider fractions equal and cross-multiplying gives the **[[balanced bridge|balance condition]]**:',
      },
      {
        type: 'formula',
        tex: '\\frac{R_x}{R_1} = \\frac{R_3}{R_2} \\\\ R_x = R_3 \\cdot \\frac{R_1}{R_2}',
        caption: 'Balance condition of the Wheatstone bridge',
        where: [
          ['R_1/R_2', 'the ratio (or multiplier), usually a switch with steps of 0.01, 0.1, 1, 10, 100'],
          ['R_3', 'the reading of the adjustable standard (a decade box) at balance'],
        ],
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Why balance is so powerful',
        md: 'The balance condition contains **no $V_S$ and no detector resistance**. A drifting supply or an uncalibrated meter does not matter: at balance there is no current in the detector, so it cannot load anything. The accuracy depends only on $R_1$, $R_2$ and $R_3$ — and precision resistors are far easier to make than precision meters. An easy way to remember the condition: the **products of opposite arms are equal**, $R_x R_2 = R_1 R_3$.',
      },
      {
        type: 'example',
        title: 'Measuring an unknown',
        problem: 'A bridge has ratio arms $R_1$ = 100 Ω and $R_2$ = 1 kΩ. It balances with the decade box at 3,476 Ω. What is $R_x$, and why was this ratio a good choice?',
        steps: [
          'Ratio: $R_1/R_2$ = 100 Ω / 1 kΩ = 0.1.',
          '$R_x$ = 3,476 Ω × 0.1 = **347.6 Ω**.',
          'With a ratio of 1 the decade box would have balanced near 348 Ω, using only three of its four decades. The 0.1 ratio makes $R_3$ ten times larger and adds a significant figure.',
          'Check the arithmetic the other way: $R_x R_2$ = 347.6 × 1000 = 347,600, and $R_1 R_3$ = 100 × 3476 = 347,600 ✓.',
        ],
        answer: '$R_x$ = 347.6 Ω',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A bridge balances with $R_1$ = 10 kΩ, $R_2$ = 1 kΩ and the decade box $R_3$ at 1,562 Ω. What is the unknown $R_x$?',
          answer: 15620,
          unit: 'Ω',
          tolerance: 0.001,
          calc: '1562*10e3/1e3',
          explain: '$R_x = R_3 R_1/R_2$ = 1,562 Ω × 10 = 15,620 Ω = 15.62 kΩ.',
        },
      },
      {
        type: 'steps',
        title: 'Balancing a bridge on the bench',
        items: [
          { title: 'Estimate the unknown', md: 'A quick ohmmeter reading tells you roughly where you are.' },
          { title: 'Choose the ratio', md: 'Pick $R_1/R_2$ so that $R_x$ divided by the ratio lands between 1,000 and 9,999 Ω on the decade box: all four decades in use.' },
          { title: 'Protect the galvanometer', md: 'Switch the **shunt** in. Far from balance the detector current can be many times full scale.' },
          { title: 'Coarse to fine', md: 'Set the ×1000 decade for the smallest deflection, then ×100, ×10, ×1. Needle to one side means $R_3$ is too small, to the other side too large.' },
          { title: 'Remove the shunt and finish', md: 'Near balance, take the shunt out for full sensitivity and touch up the last decade. Then $R_x = R_3 \\cdot R_1/R_2$.' },
        ],
      },
      {
        type: 'sim',
        id: 'wheatstone-bridge',
        params: { mode: 'unknown', unknown: 'B', ratio: 1, R3: 2000, Vs: 5, shunt: true },
        caption: 'A bench bridge with a four-decade box. Balance unknown B: start with the shunt in and the ×1000 decade, watch which way the needle swings, and work down the decades. Then try unknowns C and D — they need a different ratio — and the mystery resistor.',
      },
      { type: 'text', md: '## Sensitivity' },
      {
        type: 'text',
        md:
          'Near balance, how much does the output change when $R_x$ changes a little? For a bridge with all four arms close to the same value $R$, a small change $\\Delta R$ in one arm gives an output of about',
      },
      {
        type: 'formula',
        tex: 'V_{out} \\approx V_S \\cdot \\frac{\\Delta R}{4 R}',
        caption: 'Output of a nearly balanced bridge with four equal arms (one arm changed by ΔR)',
        where: [
          ['\\Delta R', 'the small change of one arm, with $\\Delta R \\ll R$'],
          ['R', 'the nominal value of every arm'],
        ],
      },
      {
        type: 'text',
        md:
          'With 1 kΩ arms and 5 V, a 1 Ω step (0.1 %) gives only 1.25 mV. That is why the detector must be **sensitive** rather than accurate, and why a higher supply voltage helps — up to the point where the current starts to heat the resistors. A galvanometer reading microamperes, or an electronic null detector, makes such small differences visible.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Watch the power in each arm',
        md: 'A low-value unknown with a low ratio arm takes a lot of current: 10 Ω in series with 82 Ω across 12 V passes 130 mA and puts about 1.4 W into the 82 Ω resistor. A small resistor gets hot, its value drifts while you measure, and it may be damaged. Keep $V_S$ low for low resistances, and never exceed the rated current of a sensor — strain gauges are typically run from only a few volts.',
      },
      { type: 'text', md: '## The unbalanced bridge: sensors' },
      {
        type: 'text',
        md:
          'Turn the idea around: balance the bridge once, then let one arm be a **sensor** whose resistance changes. The output voltage now measures the change, and because the bridge starts at zero, a very small change gives a clean signal that is not buried under a large steady voltage.\n\n' +
          'A **[[strain gauge]]** is a fine metal-foil zig-zag glued to a beam or a diaphragm. When the part stretches, the foil gets longer and thinner and its resistance rises in proportion to the strain $\\varepsilon$ (the fractional change in length; 1 µε = $10^{-6}$):',
      },
      {
        type: 'formula',
        tex: '\\frac{\\Delta R}{R} = GF \\cdot \\varepsilon \\\\ V_{out} \\approx V_S \\cdot \\frac{GF \\cdot \\varepsilon}{4}',
        caption: 'Strain-gauge resistance change, and the output of a quarter bridge (one active gauge)',
        where: [
          ['GF', '[[gauge factor]], about 2 for metal-foil gauges'],
          ['\\varepsilon', 'strain, dimensionless (often given in µε)'],
          ['V_S', 'bridge supply (excitation) voltage'],
        ],
      },
      {
        type: 'figure',
        svg: bridgeSvg(false, 'strain'),
        svgNarrow: bridgeSvg(true, 'strain'),
        caption: 'A quarter bridge: one active strain gauge and three fixed resistors of the same nominal value. At zero strain the output is zero.',
      },
      {
        type: 'example',
        title: 'A strain-gauge quarter bridge',
        problem: 'A 350 Ω gauge with a gauge factor of 2.0 forms a quarter bridge with three 350 Ω resistors and a 10 V supply. The beam is strained by 500 µε. Find the gauge resistance and the output voltage.',
        steps: [
          '$\\Delta R$ = 350 Ω × 2.0 × 500 × 10⁻⁶ = 0.35 Ω, so the gauge reads **350.35 Ω**.',
          'Exact: $V_A$ = 10 V × 350.35 / 700.35 = 5.002499 V; $V_B$ = 5 V; $V_{out}$ = **2.499 mV**.',
          'Quick formula: 10 V × 2.0 × 500 × 10⁻⁶ / 4 = 2.500 mV — within 0.05 %.',
          'A 0.1 % change of resistance gives a few millivolts. In practice an **instrumentation amplifier** raises it to volts for a converter or a display (see [Instrumentation, log and special amplifiers](#lesson-instrumentation-amps)).',
        ],
        answer: 'Gauge 350.35 Ω; $V_{out}$ ≈ 2.50 mV',
      },
      {
        type: 'sim',
        id: 'wheatstone-bridge',
        title: 'Strain gauge and thermistor bridges',
        params: { mode: 'strain', strain: 500, Vs: 10, detector: 'mV' },
        caption: 'Drag the strain and compare the exact output (solid) with the $V_S \\cdot GF \\cdot \\varepsilon/4$ line (dashed): almost the same. Then switch to **Thermistor**: an NTC thermistor changes by several percent per degree, so the output is large — and clearly curved.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A quarter bridge with a gauge factor of 2.1 is run from 5 V. The output is 1.05 mV. What is the strain, in microstrain (µε)?',
          answer: 400,
          unit: 'µε',
          tolerance: 0.01,
          calc: [{ expr: '4*1.05e-3/(5*2.1)', label: 'Strain ε' }, { expr: 'Ans*1e6', label: 'In microstrain' }],
          explain: '$\\varepsilon = 4 V_{out} / (V_S \\cdot GF)$ = 4 × 1.05 mV / (5 V × 2.1) = 4.2 mV / 10.5 V = 4 × 10⁻⁴ = 400 µε.',
        },
      },
      {
        type: 'reveal',
        title: 'Dig deeper: temperature compensation, half and full bridges, thermistors',
        md:
          '- **Temperature.** A gauge’s resistance also changes with temperature, which would look like strain. Put an identical, unstrained “dummy” gauge in the arm **next to** the active one ($R_1$ here). Both change equally with temperature, node A does not move, and only strain shows.\n' +
          '- **Half and full bridges.** Two active gauges, one stretched and one compressed (top and bottom of a bending beam), double the output. Four active gauges — a full bridge — give four times the quarter-bridge output and good temperature cancellation. Load cells in kitchen and industrial scales use full bridges.\n' +
          '- **Thermistors.** A [[thermistor]] in one arm makes a temperature bridge: balanced at the set temperature, with the sign of $V_{out}$ saying “too hot” or “too cold”. A comparator on the output makes a thermostat. Because an NTC thermistor’s resistance falls roughly exponentially with temperature, the output is not proportional to temperature away from the balance point.\n' +
          '- **Very small resistances.** Below about 1 Ω the resistance of the leads and contacts spoils the measurement; the Kelvin double bridge (and four-wire measurement) avoids it.',
      },
      { type: 'text', md: '## What the detector sees: the Thevenin view' },
      {
        type: 'text',
        md:
          'How much current actually flows in the galvanometer of an unbalanced bridge? The detector connects to A and B, so [[Thevenin’s theorem]] (from [Thevenin’s and Norton’s theorems](#lesson-thevenin-norton)) answers directly. With the detector removed, the voltage between A and B is $V_{out}$ — that is $V_{TH}$. With the source shorted, the top and bottom of the bridge are joined, so from A you see $R_1 \\parallel R_x$ and from B you see $R_2 \\parallel R_3$, in series:',
      },
      {
        type: 'formula',
        tex: 'V_{TH} = V_A - V_B \\\\ R_{TH} = R_1 \\parallel R_x + R_2 \\parallel R_3 \\\\ I_G = \\frac{V_{TH}}{R_{TH} + R_G}',
        caption: 'Thevenin equivalent of a bridge seen from the detector',
        where: [
          ['R_G', 'resistance of the galvanometer (or any detector or load across A–B)'],
          ['I_G', 'current through the detector, from A to B when positive'],
        ],
      },
      {
        type: 'example',
        title: 'Galvanometer current in an unbalanced bridge',
        problem: 'A bridge has $R_1 = R_2 = R_3$ = 1 kΩ, $R_x$ = 1.1 kΩ and $V_S$ = 10 V. The galvanometer has $R_G$ = 100 Ω and a full scale of 50 µA. Find the galvanometer current.',
        steps: [
          '$V_A$ = 10 × 1.1 / 2.1 = 5.238 V, $V_B$ = 10 × 1 / 2 = 5 V, so $V_{TH}$ = 0.238 V.',
          '$R_{TH}$ = 1 k ∥ 1.1 k + 1 k ∥ 1 k = 523.8 + 500 = 1,023.8 Ω.',
          '$I_G$ = 0.238 V / (1,023.8 + 100) Ω = **212 µA**, from A to B.',
          'That is more than four times full scale: the needle would hit the stop. This is exactly why the galvanometer shunt stays in until the bridge is close to balance.',
        ],
        answer: '$I_G$ ≈ 212 µA (off scale on a 50 µA meter)',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A bridge is balanced with a 5 V supply. The supply is changed to 10 V. What happens?',
          choices: [
            'It stays balanced; the balance condition does not contain $V_S$',
            'It becomes unbalanced with $V_A > V_B$',
            'It becomes unbalanced with $V_A < V_B$',
            '$R_3$ must be doubled to restore balance',
          ],
          answer: 0,
          explain: 'Both dividers scale by the same factor, so $V_A$ and $V_B$ stay equal. Only the **sensitivity** changes: away from balance, a higher supply gives a larger output.',
        },
      },
      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'wheatstone', height: 400 }, title: 'A bridge to balance',
        caption: 'The meter between the two dividers reads zero only when the ratios match. Select R4 and change it until the bridge balances, then unbalance it a little and see how sensitive the reading is.' },
      {
        type: 'keypoints',
        items: [
          'A Wheatstone bridge is two voltage dividers across one source; the detector responds to $V_A - V_B$.',
          'Balance: $V_A = V_B$, no detector current, $R_x = R_3 \\cdot R_1/R_2$ (products of opposite arms equal). It does not depend on $V_S$ or the detector.',
          'Choose the ratio so the adjustable arm uses all its digits; protect the galvanometer with a shunt until you are near balance.',
          'Near balance, one arm changing by $\\Delta R$ gives $V_{out} \\approx V_S \\Delta R / 4R$: small, so the detector must be sensitive.',
          'Quarter bridge strain gauge: $\\Delta R/R = GF \\cdot \\varepsilon$ and $V_{out} \\approx V_S \\cdot GF \\cdot \\varepsilon/4$ — millivolts, which are then amplified.',
          'Seen from the detector, a bridge is a Thevenin source: $V_{TH} = V_A - V_B$, $R_{TH} = R_1 \\parallel R_x + R_2 \\parallel R_3$.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A Wheatstone bridge balances with $R_1$ = 1 kΩ, $R_2$ = 10 kΩ and $R_3$ = 4,270 Ω (labeling as in the lesson). What is $R_x$?',
        answer: 427,
        unit: 'Ω',
        tolerance: 0.001,
        calc: '4270*1e3/10e3',
        explain: '$R_x = R_3 \\cdot R_1/R_2$ = 4,270 × 0.1 = 427.0 Ω.',
      },
      {
        type: 'tf',
        q: 'At balance, the reading of a Wheatstone bridge is only as accurate as the galvanometer’s calibration.',
        answer: false,
        explain: 'At balance the galvanometer only has to show zero. The result depends on the ratio arms and the adjustable standard, not on the meter’s scale — that is the advantage of a null method.',
      },
      {
        type: 'mcq',
        q: 'At balance, how much current flows through the galvanometer?',
        choices: ['None', 'The same as through $R_x$', 'Half of the supply current', 'It depends on $V_S$'],
        answer: 0,
        explain: 'At balance $V_A = V_B$, so there is no voltage across the galvanometer and no current through it.',
      },
      {
        type: 'numeric',
        q: 'A bridge has $R_1 = R_2 = R_3$ = 2 kΩ and $R_x$ = 2.2 kΩ, fed from 12 V. What is the open-circuit output $V_A - V_B$?',
        answer: 0.2857,
        unit: 'V',
        tolerance: 0.01,
        calc: [{ expr: '12*2.2/4.2', label: '$V_A$', store: 'A', unit: 'V' }, { expr: '12*2/4', label: '$V_B$', unit: 'V' }, { expr: 'A-Ans', label: '$V_A - V_B$' }],
        explain: '$V_A$ = 12 × 2.2/4.2 = 6.286 V, $V_B$ = 6 V, so $V_{out}$ = 0.286 V.',
      },
      {
        type: 'mcq',
        q: 'An unknown of roughly 56 Ω is to be measured with a decade box that goes up to 9,999 Ω. Which ratio $R_1/R_2$ gives the most significant figures?',
        choices: ['0.01', '0.1', '1', '10'],
        answer: 0,
        explain: 'With 0.01 the decade box balances near 5,600 Ω — four digits. With 0.1 it would read about 560 Ω (three digits), with 1 only about 56 Ω (two digits).',
      },
      {
        type: 'multi',
        q: 'Which changes make the output voltage $V_{out}$ of a slightly unbalanced bridge **larger**? Select all that apply.',
        choices: ['A higher supply voltage', 'A larger resistance change in the sensor arm', 'A galvanometer with a smaller full-scale current', 'Putting an identical sensor that changes the same way in the arm next to it'],
        answer: [0, 1],
        explain: 'The open-circuit output $V_S \\Delta R/4R$ grows with $V_S$ and with $\\Delta R$. A more sensitive galvanometer shows a small output more clearly but does not change it. An identical sensor in the **adjacent** arm, changing the same way, cancels the change — that is how temperature compensation works.',
      },
      {
        type: 'numeric',
        q: 'A 120 Ω strain gauge with a gauge factor of 2.0 is in a quarter bridge with a 6 V supply. What output does a strain of 800 µε produce? (Use the approximation.)',
        answer: 0.0024,
        unit: 'V',
        tolerance: 0.01,
        calc: '6*2*800e-6/4',
        explain: '$V_{out} \\approx V_S \\cdot GF \\cdot \\varepsilon/4$ = 6 × 2.0 × 800 × 10⁻⁶ / 4 = 2.4 mV. (The gauge’s nominal resistance does not appear.)',
      },
      {
        type: 'match',
        q: 'Match each part of a bench bridge with its job.',
        pairs: [
          ['Ratio arms $R_1$, $R_2$', 'set the multiplier'],
          ['Decade box $R_3$', 'adjusted until balance'],
          ['Galvanometer', 'shows zero at balance'],
          ['Galvanometer shunt', 'protects the meter far from balance'],
        ],
        explain: 'The ratio arms and the decade box define the result; the galvanometer only detects balance, and its shunt keeps it safe while you search.',
      },
      { type: 'gen', exercise: 'bridge-unknown' },
      { type: 'gen', exercise: 'bridge-output' },
    ],
  });
})();
