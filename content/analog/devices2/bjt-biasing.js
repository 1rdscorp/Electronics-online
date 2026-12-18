/* Lesson: Transistor biasing (Analog → Semiconductor devices, Stage 2). DC operating point only;
 * small-signal AC gain belongs to the amplifier lessons. */
(function () {
  'use strict';
  const S = EL.dev2Kit.svg;
  const MUTED = 'var(--c-muted)';

  // Four classic bias circuits, each in a 170 x 250 cell.
  function biasCell(kind, ox, oy) {
    let b = '';
    const yR = oy + 30, yG = oy + 214;
    const q = S.npn(ox + 104, oy + 124, 20);
    const cx = q.c[0];
    const xL = ox + 40;
    b += q.svg;
    const lab = (x, y, s, anchor) => S.t(x, y, s, { size: 12.5, anchor: anchor || 'start' });
    // collector resistor from the rail
    b += S.L(xL - 6, yR, cx + 12, yR, { w: 2.4 }) + S.t((xL + cx) / 2 + 4, yR - 10, '+V_{CC}', { size: 12.5 });
    if (kind === 'cfb') {
      b += S.res(cx, yR, cx, oy + 80, { len: 34 }) + lab(cx + 12, oy + 58, 'R_{C}');
      b += S.L(cx, oy + 80, cx, q.c[1]) + S.dot(cx, oy + 80);
      b += S.res(cx, oy + 80, xL, oy + 80, { len: 34 }) + S.t((cx + xL) / 2, oy + 70, 'R_{B}', { size: 12.5 });
      b += S.W([[xL, oy + 80], [xL, q.b[1]], [q.b[0], q.b[1]]]);
    } else {
      b += S.res(cx, yR, cx, q.c[1], { len: 36 }) + lab(cx + 12, (yR + q.c[1]) / 2 + 4, 'R_{C}');
    }
    if (kind === 'base') {
      b += S.L(xL, yR, xL, oy + 52) + S.res(xL, oy + 52, xL, q.b[1], { len: 36 }) + lab(xL - 10, oy + 92, 'R_{B}', 'end');
      b += S.L(xL, q.b[1], q.b[0], q.b[1]);
    }
    if (kind === 'divider') {
      b += S.res(xL, yR, xL, q.b[1], { len: 36 }) + lab(xL - 10, (yR + q.b[1]) / 2 + 4, 'R_{1}', 'end');
      b += S.res(xL, q.b[1], xL, yG, { len: 36 }) + lab(xL - 10, (q.b[1] + yG) / 2 + 4, 'R_{2}', 'end');
      b += S.L(xL, q.b[1], q.b[0], q.b[1]) + S.dot(xL, q.b[1]) + S.gnd(xL, yG + 6);
    }
    if (kind === 'emitter') {
      b += S.res(xL, q.b[1], xL, yG, { len: 36 }) + lab(xL - 10, (q.b[1] + yG) / 2 + 4, 'R_{B}', 'end');
      b += S.L(xL, q.b[1], q.b[0], q.b[1]) + S.gnd(xL, yG + 6);
    }
    // emitter side
    if (kind === 'divider') b += S.res(cx, q.e[1], cx, yG, { len: 34 }) + lab(cx + 12, (q.e[1] + yG) / 2 + 4, 'R_{E}') + S.gnd(cx, yG + 6);
    else if (kind === 'emitter') {
      b += S.res(cx, q.e[1], cx, yG, { len: 34 }) + lab(cx + 12, (q.e[1] + yG) / 2 + 4, 'R_{E}');
      b += S.L(cx - 12, yG, cx + 12, yG, { w: 2.4 }) + S.t(cx + 16, yG + 5, '−V_{EE}', { size: 12.5, anchor: 'start' });
    } else b += S.L(cx, q.e[1], cx, yG) + S.gnd(cx, yG + 6);
    const title = { base: 'Base bias', divider: 'Voltage-divider bias', emitter: 'Emitter bias', cfb: 'Collector-feedback bias' }[kind];
    b += S.t(ox + 85, oy + 246, title, { size: 13, weight: 700 });
    return b;
  }
  function biasFigure(narrow) {
    const kinds = ['base', 'divider', 'emitter', 'cfb'];
    let body = '';
    kinds.forEach((k, i) => {
      const ox = narrow ? (i % 2) * 175 : i * 178;
      const oy = narrow ? Math.floor(i / 2) * 262 : 0;
      body += biasCell(k, ox, oy);
    });
    return narrow
      ? S.svg(350, 520, body, 'Four bias circuits: base bias, voltage-divider bias, emitter bias with a negative supply, and collector-feedback bias')
      : S.svg(712, 258, body, 'Four bias circuits: base bias, voltage-divider bias, emitter bias with a negative supply, and collector-feedback bias');
  }

  // DC load line drawn over a set of collector curves.
  function loadLineSvg(narrow) {
    const x0 = 56, y0 = 222, W = narrow ? 218 : 360, H = 180;
    const VCC = 12, IMAX = 6;
    const X = (v) => x0 + (v / VCC) * W;
    const Y = (i) => y0 - (i / IMAX) * H;
    let b = '';
    // saturation band and cutoff band
    b += S.rect(x0, Y(IMAX), X(0.35) - x0, H, { fill: 'var(--c-bad)', opacity: 0.12 });
    b += S.rect(x0, Y(0.18), W, Y(0) - Y(0.18), { fill: 'var(--c-muted)', opacity: 0.18 });
    // axes
    b += S.L(x0, y0, x0 + W + 10, y0, { color: 'var(--c-ink)', w: 1.6 }) + S.L(x0, y0, x0, y0 - H - 10, { color: 'var(--c-ink)', w: 1.6 });
    b += S.t(x0 + W + 14, y0 + 5, 'V_{CE}', { size: 13, anchor: 'start' }) + S.t(x0 - 8, y0 - H - 16, 'I_{C}', { size: 13, anchor: 'start' });
    // curves
    [10, 20, 30, 40, 50].forEach((ib) => {
      let d = '';
      for (let k = 0; k <= 60; k++) {
        const v = (k / 60) * VCC;
        const i = (ib / 10) * (1 - Math.exp(-v / 0.22)) * (1 + v / 120);
        d += (k ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(i).toFixed(1);
      }
      b += S.path(d, { color: 'var(--c-muted)', w: 1.5 });
      b += S.t(x0 + W + 6, Y((ib / 10) * (1 + VCC / 120)) + 4, ib + ' µA', { size: 10.5, anchor: 'start', color: MUTED, weight: 500 });
    });
    b += S.t(x0 + W + 6, Y(0) - 11, 'I_{B} = 0', { size: 10.5, anchor: 'start', color: MUTED, weight: 500 });
    // load line for R_C = 3.3 k
    const RCk = 3.3;
    const ics = VCC / RCk;
    b += S.L(X(0), Y(ics), X(VCC), Y(0), { color: 'var(--c-analog)', w: 2.6 });
    b += S.dot(X(0), Y(ics), 4.5, 'var(--c-analog)') + S.dot(X(VCC), Y(0), 4.5, 'var(--c-analog)');
    b += S.t(x0 - 8, Y(ics) + 4, 'I_{C(sat)}', { size: 11.5, anchor: 'end', color: 'var(--c-analog)' });
    b += S.t(X(VCC), y0 + 18, 'V_{CE(off)} = V_{CC}', { size: 11.5, anchor: 'end', color: 'var(--c-analog)' });
    // Q-point on the 20 µA curve: i = 2(1 + v/120) and v = 12 - 3.3 i
    const iq = 2.2 / (1 + (2 * RCk) / 120);
    const vq = VCC - iq * RCk;
    b += S.circ(X(vq), Y(iq), 6, { color: 'var(--c-warn)', w: 2.6, fill: 'var(--c-warn)' });
    b += S.t(X(vq) + 10, Y(iq) - 10, 'Q', { size: 14, anchor: 'start', color: 'var(--c-warn)', weight: 700 });
    b += S.L(X(vq), Y(iq), X(vq), y0, { color: 'var(--c-warn)', w: 1.2, dash: '3 3' }) + S.L(X(vq), Y(iq), x0, Y(iq), { color: 'var(--c-warn)', w: 1.2, dash: '3 3' });
    b += S.t(X(vq), y0 + 18, 'V_{CEQ}', { size: 11.5, color: 'var(--c-warn)' }) + S.t(x0 - 8, Y(iq) + 4, 'I_{CQ}', { size: 11.5, anchor: 'end', color: 'var(--c-warn)' });
    b += S.t(X(0.35) + 4, Y(IMAX) + 10, 'saturation', { size: 11, anchor: 'start', color: 'var(--c-bad)' });
    b += S.t(X(8.6), Y(0.18) - 6, 'cutoff', { size: 11, anchor: 'middle', color: MUTED });
    b += S.t(X(8.2), Y(4.5), 'active region', { size: 12, anchor: 'middle', color: MUTED });
    return S.svg(narrow ? 340 : 476, 252, b, 'Collector characteristic curves with the DC load line from I_C(sat) on the current axis to V_CC on the voltage axis, and the Q-point where the line crosses the 20 microamp base current curve');
  }

  EL.lesson({
    id: 'bjt-biasing',
    subcategory: 'semiconductors',
    title: 'Transistor biasing',
    summary: 'Setting a transistor’s DC operating point — the Q-point — so it works where you want: in the middle of the active region for an amplifier, or hard on and fully off for a switch.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Draw the DC load line, find the Q-point and recognize saturation and cutoff on it',
      'Analyze base bias and voltage-divider bias, and explain why divider bias barely depends on β',
      'Compare the stability of base, voltage-divider, emitter and collector-feedback bias',
      'Design a transistor switch: choose $R_B$ so the transistor saturates hard for the worst-case β, and protect it from inductive kick',
      'Locate common faults in a biased transistor stage from DC voltage readings',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 17, sections 17-1 DC Operation of BJTs (voltage-divider bias), 17-2 BJT Class A Amplifiers (DC load line and Q-point) and 17-4 The BJT as a Switch' },
      { book: 'grob', where: 'Chapter 28, sections 28-3 Transistor Operating Regions and 28-6 Transistor Biasing Techniques' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.2 Bipolar Transistors: biasing)' },
    ],
    tags: ['bias', 'Q-point', 'load line', 'voltage divider', 'saturation', 'cutoff', 'switch', 'troubleshooting'],
    blocks: [
      { type: 'text', md:
        'You met the transistor in [the BJT lesson](#lesson-bjt): a small base current controls a collector current about β times larger. But a transistor on its own does nothing useful — it needs DC voltages and currents set up around it first. That set-up is called **biasing**, and the resting state it produces is the **operating point** or [[Q-point]] (Q for *quiescent*, “at rest”).\n\n' +
        'Think of a swing. If you want it to move both ways when pushed, it must hang in the middle, not be jammed against one end. An amplifier is biased the same way: the Q-point sits in the middle of the [[active region]] so a signal can push the collector current up *and* down. A switch is the opposite — you bias it to sit firmly at one end ([[cutoff]], off) or the other ([[saturation]], on), never in between.\n\n' +
        'This lesson is all about the DC side: where the Q-point is, how to put it there, and how to keep it there when the transistor’s β changes. How a signal is then amplified is the subject of the amplifier lessons.' },

      { type: 'text', md:
        '## The DC load line\n\n' +
        'Take a transistor with a collector resistor $R_C$ to the supply $V_{CC}$ and its emitter grounded. Whatever the transistor does, Kirchhoff’s voltage law around the collector loop must hold:\n\n' +
        '$$V_{CE} = V_{CC} - I_C R_C$$\n\n' +
        'That is a straight line on a graph of $I_C$ against $V_{CE}$ — the [[DC load line]]. It shows every combination of collector current and voltage the *circuit* allows. Its two ends are easy to find:\n\n' +
        '* Transistor fully on (an ideal short, $V_{CE} = 0$): $I_{C(sat)} = V_{CC}/R_C$.\n' +
        '* Transistor fully off ($I_C = 0$): $V_{CE(off)} = V_{CC}$.\n\n' +
        'The *transistor* adds the second condition: its collector current is set by the base current. The Q-point is where the load line crosses the curve for the actual base current.' },
      { type: 'figure', svg: loadLineSvg(), svgNarrow: loadLineSvg(true), caption: 'The DC load line ($V_{CC}$ = 12 V, $R_C$ = 3.3 kΩ) drawn over the collector curves. With $I_B$ = 20 µA the Q-point is near the middle. More base current slides Q up the line toward saturation; less slides it down toward cutoff.' },
      { type: 'formula', tex: 'V_{CE} = V_{CC} - I_C (R_C + R_E) \\qquad I_{C(sat)} = \\frac{V_{CC}}{R_C + R_E} \\qquad V_{CE(off)} = V_{CC}', caption: 'DC load line and its end points (with an emitter resistor $R_E$; set $R_E$ = 0 if there is none)', where: [['V_{CE}', 'collector–emitter voltage (V)'], ['V_{CC}', 'supply voltage (V)'], ['I_C', 'collector current (A); the emitter current is taken as equal'], ['R_C, R_E', 'collector and emitter resistors (Ω)'], ['I_{C(sat)}', 'collector current at the saturation end (A)'], ['V_{CE(off)}', 'collector–emitter voltage at cutoff (V)']] },
      { type: 'callout', kind: 'key', title: 'Saturation and cutoff on the line', md: '**Saturation**: Q is at the top end. The transistor is fully on, $V_{CE}$ is only about 0.1–0.3 V, and more base current cannot raise $I_C$ any further — the resistor limits it. **Cutoff**: Q is at the bottom end. $I_B$ = 0, $I_C$ ≈ 0 and the whole supply appears across the transistor. An amplifier is biased near the middle so the signal can swing both ways without hitting either end.' },

      { type: 'text', md:
        '## Base bias — simple but fragile\n\n' +
        'The simplest way to provide a base current is one resistor $R_B$ from the supply to the base: [[base bias]]. The base–emitter junction is a forward-biased diode, so about 0.7 V sits across it and the rest across $R_B$:' },
      { type: 'formula', tex: 'I_B = \\frac{V_{CC} - V_{BE}}{R_B} \\qquad I_C = \\beta I_B \\qquad V_{CE} = V_{CC} - I_C R_C', caption: 'Base bias (valid while the transistor is in the active region)', where: [['I_B', 'base current (A)'], ['V_{BE}', 'base–emitter voltage, about 0.7 V for silicon'], ['R_B', 'base resistor (Ω)'], ['\\beta', 'DC current gain $h_{FE}$']] },
      { type: 'example', title: 'Base bias with two different transistors', problem: 'A base-biased stage has $V_{CC}$ = 12 V, $R_B$ = 470 kΩ and $R_C$ = 2.2 kΩ. Find the Q-point with a transistor whose β is 100, then with one whose β is 300 (both are legal for the same part number).', steps: [
        '$I_B = (12 - 0.7)/470\\text{ kΩ} = 24.0$ µA — the same for both transistors, because it depends only on $R_B$.',
        'β = 100: $I_C = 100 \\times 24.0$ µA $= 2.40$ mA, so $V_{CE} = 12 - 2.40\\text{ mA} \\times 2.2\\text{ kΩ} = 6.7$ V. A nicely centered Q-point.',
        'β = 300: the formula gives $I_C = 7.21$ mA and $V_{CE} = 12 - 15.9 = -3.9$ V — impossible. A negative answer means the transistor has **saturated**.',
        'In saturation the resistor limits the current: $I_C \\approx I_{C(sat)} = 12/2.2\\text{ kΩ} = 5.45$ mA and $V_{CE}$ ≈ 0.2 V.',
      ], answer: 'β = 100: $I_C$ = 2.4 mA, $V_{CE}$ = 6.7 V. β = 300: saturated, $I_C$ ≈ 5.45 mA, $V_{CE}$ ≈ 0.2 V. The same circuit behaves completely differently.' },
      { type: 'text', md:
        'That is the weakness of base bias: $I_C$ is directly proportional to β, and β is one of the least predictable numbers in electronics. It varies 3:1 or more between transistors of the same type, and it rises with temperature. Worse, a hotter transistor conducts more, which heats it further — in a power stage this can run away. Base bias is fine for a switch (where you *want* saturation) but poor for an amplifier.' },

      { type: 'text', md:
        '## Voltage-divider bias — the standard answer\n\n' +
        '[[Voltage-divider bias]] uses two resistors $R_1$ and $R_2$ to hold the **base voltage** steady, and an emitter resistor $R_E$. Now the base current no longer sets the collector current. Instead:\n\n' +
        '1. The divider fixes $V_B$.\n' +
        '2. The emitter is one diode drop lower: $V_E = V_B - 0.7$ V.\n' +
        '3. Ohm’s law on $R_E$ gives the emitter current: $I_E = V_E / R_E$. And $I_C \\approx I_E$.\n\n' +
        'β does not appear anywhere! As long as the base draws only a small current from the divider, the Q-point is set by four resistors and $V_{CC}$.' },
      { type: 'formula', tex: 'V_B \\approx V_{CC} \\frac{R_2}{R_1 + R_2} \\qquad I_C \\approx I_E = \\frac{V_B - V_{BE}}{R_E} \\qquad V_{CE} \\approx V_{CC} - I_C (R_C + R_E)', caption: 'Voltage-divider bias (stiff divider approximation)', where: [['V_B', 'base voltage to ground (V)'], ['R_1, R_2', 'upper and lower divider resistors (Ω)'], ['I_E', 'emitter current (A)'], ['R_E', 'emitter resistor (Ω)']] },
      { type: 'text', md:
        '**When is the approximation good?** The divider is “stiff” when the current through it is much bigger than the base current. A handy rule: the resistance looking into the base, about $\\beta R_E$, should be at least ten times $R_2$:\n\n' +
        '$$R_2 \\le \\frac{\\beta_{min} R_E}{10}$$\n\n' +
        'If it is not, use the exact method: replace the divider with its Thevenin equivalent, $V_{TH} = V_{CC} R_2/(R_1 + R_2)$ and $R_{TH} = R_1 \\parallel R_2$, and solve the base loop: $I_B = (V_{TH} - V_{BE})/(R_{TH} + (\\beta + 1) R_E)$. See the [[stiff voltage divider]] entry and the [[loading effect]].' },
      { type: 'example', title: 'Analyze a divider-biased stage', problem: '$V_{CC}$ = 12 V, $R_1$ = 47 kΩ, $R_2$ = 10 kΩ, $R_C$ = 3.3 kΩ, $R_E$ = 1 kΩ, β = 150 (minimum 100). Find $V_B$, $V_E$, $I_C$, $V_C$ and $V_{CE}$.', steps: [
        'Stiffness check: $\\beta_{min} R_E / 10 = 100 \\times 1\\text{ kΩ}/10 = 10$ kΩ, and $R_2$ = 10 kΩ — just stiff enough, so the approximation will be good to within about 10 %.',
        '$V_B = 12 \\times 10/(47 + 10) = 2.11$ V, and $V_E = 2.11 - 0.7 = 1.41$ V.',
        '$I_C \\approx I_E = 1.41\\text{ V} / 1\\text{ kΩ} = 1.41$ mA.',
        '$V_C = 12 - 1.41\\text{ mA} \\times 3.3\\text{ kΩ} = 7.35$ V, and $V_{CE} = V_C - V_E = 7.35 - 1.41 = 5.9$ V.',
        'Exact check: $R_{TH} = 47 \\parallel 10 = 8.25$ kΩ, $I_B = (2.11 - 0.7)/(8.25\\text{ k} + 151 \\times 1\\text{ k}) = 8.8$ µA, $I_C = 150 \\times 8.8$ µA $= 1.32$ mA. The quick method was only 7 % high.',
      ], answer: '$V_B$ ≈ 2.1 V, $V_E$ ≈ 1.4 V, $I_C$ ≈ 1.3–1.4 mA, $V_C$ ≈ 7.4 V, $V_{CE}$ ≈ 6 V: comfortably in the active region.' },
      { type: 'sim', id: 'load-line', caption: 'Bias explorer. Switch between base bias and voltage-divider bias and move β from 50 to 400. With **Show β spread** on, the shaded band shows where the Q-point lands for β/2 … 2β. Base bias spreads all over the line (even into saturation); divider bias barely moves.' },
      { type: 'check', question: { type: 'numeric', q: 'A divider-biased stage has $V_{CC}$ = 15 V, $R_1$ = 33 kΩ, $R_2$ = 6.8 kΩ, $R_E$ = 680 Ω and $R_C$ = 2.7 kΩ. Using the stiff-divider approximation, what is $V_{CE}$?', answer: 5.74, unit: 'V', tolerance: 0.04, calc: [{ expr: '15*6.8e3/(33e3+6.8e3)', label: '$V_B$' }, { expr: 'Ans-0.7', label: '$V_E$' }, { expr: 'Ans/680', label: '$I_E$' }, { expr: '15-Ans*(2.7e3+680)', label: '$V_{CE}$' }], hint: 'Find $V_B$, then $V_E$, then $I_E$, then use $V_{CE} = V_{CC} - I_C(R_C + R_E)$.', explain: '$V_B = 15 \\times 6.8/39.8 = 2.56$ V, $V_E = 1.86$ V, $I_E = 1.86/680 = 2.74$ mA. $V_{CE} = 15 - 2.74\\text{ mA} \\times 3.38\\text{ kΩ} = 5.74$ V. The divider is stiff enough: $\\beta R_E/10$ = 6.8 kΩ for β = 100.' } },

      { type: 'text', md:
        '## Two more bias circuits\n\n' +
        '**[[Emitter bias]]** uses a negative supply $-V_{EE}$ at the bottom of $R_E$ and ties the base to ground through $R_B$. The base sits close to 0 V, so the emitter is at about −0.7 V and $I_E \\approx (V_{EE} - 0.7)/R_E$ — again independent of β, and with a larger voltage across $R_E$ the result is very stable. The cost is a second supply.\n\n' +
        '**[[Collector-feedback bias]]** connects $R_B$ from the *collector* (not the supply) to the base. If $I_C$ tries to rise, $V_C$ falls, which lowers the base current and pulls $I_C$ back: negative feedback. It also can never saturate, because if $V_C$ dropped toward 0.7 V the base current would vanish. $I_C = (V_{CC} - V_{BE})/(R_C + R_B/\\beta)$, so β still matters, but much less than in base bias.' },
      { type: 'figure', svg: biasFigure(false), svgNarrow: biasFigure(true), caption: 'The four classic bias circuits (NPN). Only the base and emitter connections change.' },
      { type: 'table', head: ['Bias circuit', 'Parts', 'How $I_C$ is set', 'Stability against β and temperature'], rows: [
        ['Base bias', '$R_B$, $R_C$', '$\\beta (V_{CC} - 0.7)/R_B$', '**Poor** — $I_C$ ∝ β; fine for switches only'],
        ['Collector feedback', '$R_B$ (from collector), $R_C$', '$(V_{CC} - 0.7)/(R_C + R_B/\\beta)$', 'Fair — feedback reduces the effect of β'],
        ['Voltage divider', '$R_1$, $R_2$, $R_C$, $R_E$', '$(V_B - 0.7)/R_E$', '**Good** — almost independent of β if the divider is stiff; one supply'],
        ['Emitter bias', '$R_B$, $R_C$, $R_E$, $\\pm$ supplies', '$(V_{EE} - 0.7)/R_E$', '**Very good** — but needs a negative supply'],
      ], caption: 'Comparing the bias methods. Voltage-divider bias is the workhorse of single-supply discrete amplifiers.' },
      { type: 'reveal', title: 'Dig deeper: why the emitter resistor stabilizes things', md:
        'Suppose $I_C$ tries to rise (a hotter transistor, or a higher β). The emitter current rises too, so $V_E = I_E R_E$ goes up. But $V_B$ is held by the divider, so $V_{BE} = V_B - V_E$ goes *down*, which reduces the base drive and pulls $I_C$ back. This self-correction is **negative feedback**, and it is the reason the emitter resistor appears in nearly every stable bias circuit. The more voltage you drop across $R_E$ (1–2 V is common), the less a 2 mV/°C change in $V_{BE}$ matters.' },

      { type: 'text', md:
        '## The transistor as a switch\n\n' +
        'A [[transistor switch]] uses only the two ends of the load line. **Off**: no base current, the transistor is in cutoff and the load has no current. **On**: enough base current to drive it into **hard saturation**, so $V_{CE}$ is only about 0.1–0.2 V and nearly the whole supply appears across the load.\n\n' +
        'Why *hard* saturation? Because β varies. If you supply exactly $I_{C(sat)}/\\beta$ of base current, a transistor with a lower β will sit in the active region with several volts across it — the load is dimmer and the transistor gets hot ($P = V_{CE} I_C$). So you design for the **lowest** β on the datasheet and then give two to ten times more base current than that. The ratio $I_C/I_B$ you end up with is called the [[forced beta]]; values of 10–20 are typical.' },
      { type: 'steps', title: 'Designing a saturated switch', items: [
        { title: 'Find the saturation current', md: '$I_{C(sat)} = (V_{CC} - V_{load} - V_{CE(sat)})/R_{load}$, where $V_{load}$ is any fixed drop in the load (an LED’s $V_F$) and $V_{CE(sat)}$ ≈ 0.2 V.' },
        { title: 'Minimum base current', md: '$I_{B(min)} = I_{C(sat)}/\\beta_{min}$ using the datasheet’s *minimum* β at that current.' },
        { title: 'Add overdrive', md: 'Choose $I_B$ two to ten times $I_{B(min)}$ — but no more than the driving output can supply (a logic pin may give only a few mA).' },
        { title: 'Base resistor', md: '$R_B = (V_{in} - V_{BE})/I_B$, then pick the next *lower* standard value.' },
        { title: 'Protect it', md: 'For a relay, solenoid or motor add a [[flyback diode]] across the coil. Check the transistor’s maximum $I_C$ and $V_{CE}$.' },
      ] },
      { type: 'formula', tex: 'I_{B(min)} = \\frac{I_{C(sat)}}{\\beta_{min}} \\qquad R_B = \\frac{V_{in} - V_{BE}}{k \\cdot I_{B(min)}} \\qquad \\beta_{forced} = \\frac{I_{C(sat)}}{I_B}', caption: 'Base resistor for a saturated switch', where: [['I_{B(min)}', 'base current that would just saturate the worst-case transistor (A)'], ['\\beta_{min}', 'minimum DC current gain from the datasheet'], ['V_{in}', 'high level of the driving signal (V)'], ['k', 'overdrive factor, typically 2 to 10'], ['\\beta_{forced}', 'forced beta — the actual $I_C/I_B$ in saturation, well below β']] },
      { type: 'example', title: 'Switch an LED from a 5 V logic pin', problem: 'A red LED ($V_F$ = 2.0 V) with a 470 Ω resistor runs from 12 V through an NPN transistor ($\\beta_{min}$ = 100). The base is driven from a 5 V logic output. Choose $R_B$ for an overdrive of at least 2.', steps: [
        '$I_{C(sat)} = (12 - 2.0 - 0.15)/470 = 21$ mA.',
        '$I_{B(min)} = 21\\text{ mA}/100 = 0.21$ mA. With overdrive 2: $I_B$ = 0.42 mA.',
        '$R_B = (5 - 0.7)/0.42\\text{ mA} = 10.2$ kΩ → choose **10 kΩ** (0.43 mA, forced beta ≈ 49).',
        'The logic pin supplies only 0.43 mA — well within what any logic output can give.',
      ], answer: '$R_B$ = 10 kΩ: $I_B$ ≈ 0.43 mA, $I_C$ ≈ 21 mA, $V_{CE(sat)}$ ≈ 0.15 V.' },
      { type: 'sim', id: 'transistor-switch', caption: 'A transistor switch on the bench. Try $R_B$ = 10 kΩ, then 100 kΩ: with too little base current the transistor drops into the active region, the LED is dim and $V_{CE}$ is several volts. Switch to the relay and turn the flyback diode off to see the inductive kick.' },
      { type: 'callout', kind: 'safety', title: 'Inductive loads bite back', md: 'A relay coil, solenoid or motor stores energy in its magnetic field. When the transistor switches off, the current cannot stop instantly: the coil generates whatever voltage it needs to keep it flowing — easily 100–300 V for a moment (the [[inductive kick]]). That spike exceeds the transistor’s $V_{CE}$ rating and destroys it. **Always fit a flyback diode across the coil**, cathode to the positive supply. It is cheap insurance.' },
      { type: 'check', question: { type: 'mcq', q: 'An NPN switch is meant to saturate, but you measure $V_{CE}$ = 4 V with the input high and the transistor is warm. What is the most likely fix?', choices: [
        'Reduce $R_B$ so the base gets more current',
        'Increase $R_B$ so the base gets less current',
        'Increase the collector supply voltage',
        'Remove the flyback diode',
      ], answer: 0, explain: '4 V across a conducting transistor means it is in the active region: the base current is too small for this transistor’s β. A smaller $R_B$ gives more base current, driving it into saturation (low $V_{CE}$, little heat).' } },

      { type: 'text', md:
        '## Troubleshooting with DC voltages\n\n' +
        'A biased stage tells you a lot with just a voltmeter. Measure $V_B$, $V_E$ and $V_C$ to ground and compare them with what the design predicts. In a healthy NPN stage $V_B - V_E$ ≈ 0.6–0.7 V and $V_C$ sits well between $V_E$ and $V_{CC}$. The table shows the classic faults in the divider-biased stage from the worked example (normal: $V_B$ ≈ 2.0 V, $V_E$ ≈ 1.3 V, $V_C$ ≈ 7.6 V).' },
      { type: 'table', head: ['Fault', '$V_B$', '$V_E$', '$V_C$', 'Clue'], rows: [
        ['None (healthy)', '2.0 V', '1.3 V', '7.6 V', '$V_{BE}$ ≈ 0.7 V, $V_C$ mid-way'],
        ['$R_1$ open', '0 V', '0 V', '12 V', 'no base drive: cutoff'],
        ['$R_2$ open', '≈ 3.6 V', '≈ 2.9 V', '≈ 3.1 V', 'far too much base current: saturated, $V_{CE}$ ≈ 0.2 V'],
        ['$R_E$ open', '≈ 2.1 V', 'floats (≈ 1.5 V)', '12 V', 'no current path through the emitter'],
        ['Base–emitter junction open', '≈ 2.1 V', '0 V', '12 V', 'base voltage normal (or a little high) but nothing flows'],
        ['Collector–emitter short', '≈ 2.1 V', '≈ 2.8 V', '≈ 2.8 V', '$V_C = V_E$; $V_E$ above $V_B$'],
      ], caption: 'DC fault-finding for the divider-biased stage ($V_{CC}$ = 12 V, $R_1$ = 47 kΩ, $R_2$ = 10 kΩ, $R_C$ = 3.3 kΩ, $R_E$ = 1 kΩ).' },
      { type: 'callout', kind: 'tip', title: 'Two quick rules', md: '* $V_C = V_{CC}$ → no collector current (cutoff, an open $R_E$ or emitter, or no base drive).\n* $V_C$ ≈ $V_E$ → the transistor is saturated or shorted collector to emitter.' },

      { type: 'keypoints', items: [
        'Biasing sets the DC operating point (Q-point). Amplifiers are biased mid-way along the load line; switches use the two ends — cutoff and saturation.',
        'DC load line: $V_{CE} = V_{CC} - I_C(R_C + R_E)$, from $I_{C(sat)} = V_{CC}/(R_C + R_E)$ to $V_{CE(off)} = V_{CC}$.',
        'Base bias: $I_C = \\beta (V_{CC} - 0.7)/R_B$. Simple, but the Q-point moves with β and temperature.',
        'Voltage-divider bias: $V_B$ from the divider, $I_E = (V_B - 0.7)/R_E$ — almost independent of β if $R_2 \\le \\beta_{min} R_E/10$.',
        'Emitter bias (dual supply) is the most stable; collector-feedback bias uses negative feedback and cannot saturate.',
        'For a saturated switch, size $R_B$ for the minimum β and add 2–10× overdrive. Always fit a flyback diode across inductive loads.',
        'Fault-find with $V_B$, $V_E$, $V_C$: $V_C = V_{CC}$ means no current; $V_C ≈ V_E$ means saturated or shorted.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'A stage has $V_{CC}$ = 9 V, $R_C$ = 1.8 kΩ and $R_E$ = 0. Where does the DC load line cross the two axes?', choices: [
        '$I_{C(sat)}$ = 5 mA and $V_{CE(off)}$ = 9 V',
        '$I_{C(sat)}$ = 9 mA and $V_{CE(off)}$ = 1.8 V',
        '$I_{C(sat)}$ = 5 mA and $V_{CE(off)}$ = 0 V',
        '$I_{C(sat)}$ = 16.2 mA and $V_{CE(off)}$ = 9 V',
      ], answer: 0, explain: '$I_{C(sat)} = V_{CC}/R_C = 9/1800 = 5$ mA (with $V_{CE}$ = 0), and at cutoff $I_C$ = 0 so $V_{CE} = V_{CC}$ = 9 V.' },
      { type: 'numeric', q: 'Base bias: $V_{CC}$ = 9 V, $R_B$ = 390 kΩ, $R_C$ = 1.5 kΩ, β = 120. What is $V_{CE}$?', answer: 5.17, unit: 'V', tolerance: 0.03, calc: [{ expr: '(9-0.7)/390e3', label: '$I_B$' }, { expr: '120*Ans', label: '$I_C$' }, { expr: '9-Ans*1.5e3', label: '$V_{CE}$' }], explain: '$I_B = (9 - 0.7)/390\\text{ kΩ} = 21.3$ µA, so $I_C = 120 \\times 21.3$ µA $= 2.55$ mA and $V_{CE} = 9 - 2.55\\text{ mA} \\times 1.5\\text{ kΩ} = 5.17$ V — in the active region, since it is well above 0.2 V.' },
      { type: 'tf', q: 'With a stiff voltage divider and an emitter resistor, doubling the transistor’s β roughly doubles the collector current.', answer: false, explain: 'In voltage-divider bias the emitter current is set by $(V_B - 0.7)/R_E$; β hardly appears. Doubling β changes $I_C$ by only a few percent (it slightly reduces the loading on the divider). Doubling would happen with *base* bias.' },
      { type: 'multi', q: 'Which readings tell you an NPN transistor is **saturated**? (Select all.)', choices: [
        '$V_{CE}$ is about 0.1–0.2 V',
        'Increasing the base current does not increase $I_C$',
        '$V_C$ is very close to $V_E$',
        '$V_C$ equals $V_{CC}$',
        '$I_B$ is zero',
      ], answer: [0, 1, 2], explain: 'In saturation the transistor is fully on: $V_{CE}$ is tiny, $V_C$ is just above $V_E$, and the resistors — not β — limit $I_C$, so more base current changes nothing. $V_C = V_{CC}$ and $I_B$ = 0 describe cutoff.' },
      { type: 'match', q: 'Match each bias circuit to its description.', pairs: [
        ['Base bias', 'Q-point is proportional to β'],
        ['Voltage-divider bias', 'Single supply, Q-point set by $R_1$, $R_2$ and $R_E$'],
        ['Emitter bias', 'Needs a negative supply; very stable'],
        ['Collector-feedback bias', '$R_B$ from the collector; can never saturate'],
      ], explain: 'Only base bias lacks any form of feedback, so its collector current follows β directly. The others use an emitter resistor or collector feedback to stabilize $I_C$.' },
      { type: 'numeric', q: 'An NPN switch must carry $I_{C(sat)}$ = 80 mA. The minimum β is 50 and the base is driven from 3.3 V. For an overdrive factor of 2, what base resistor is needed (before rounding)?', answer: 812, unit: 'Ω', tolerance: 0.03, calc: [{ expr: '80e-3/50', label: '$I_{B(min)}$' }, { expr: '2*Ans', label: '$I_B$ (overdrive 2)' }, { expr: '(3.3-0.7)/Ans', label: '$R_B$' }], explain: '$I_{B(min)} = 80\\text{ mA}/50 = 1.6$ mA; with an overdrive of 2, $I_B$ = 3.2 mA. $R_B = (3.3 - 0.7)/3.2\\text{ mA} = 812\\ \\Omega$, so choose 680 Ω (the next lower E12 value; 750 Ω if you stock E24) for a little extra margin. Note that 3.2 mA is more than some logic pins can supply.' },
      { type: 'order', q: 'Put the steps for designing a saturated transistor switch in order.', items: [
        'Work out $I_{C(sat)}$ from the supply and the load',
        'Divide by the minimum β to get $I_{B(min)}$',
        'Multiply by an overdrive factor of 2–10',
        'Calculate $R_B = (V_{in} - 0.7)/I_B$ and round down',
        'Add a flyback diode if the load is inductive',
      ], explain: 'Start from what the load needs, work back to the base current using worst-case β, add margin, then size the resistor. Protection comes last but must not be forgotten.' },
      { type: 'mcq', q: 'In a divider-biased NPN stage you measure $V_B$ = 2.1 V, $V_E$ = 0 V and $V_C$ = $V_{CC}$. Which fault fits best?', choices: [
        'The base–emitter junction is open',
        '$R_2$ is open',
        'The collector–emitter is shorted',
        '$R_C$ is shorted',
      ], answer: 0, explain: 'The divider gives its normal (unloaded) base voltage, but no emitter current flows ($V_E$ = 0) and no collector current flows ($V_C = V_{CC}$). An open base–emitter junction does exactly this. An open $R_2$ would saturate the transistor; a C–E short would make $V_C = V_E$.' },
      { type: 'gen', exercise: 'divider-bias-ic-vce' },
      { type: 'gen', exercise: 'switch-rb-saturation' },
    ],
  });
})();
