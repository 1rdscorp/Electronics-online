/* Lesson: FET amplifiers (Stage 2, transistor amplifiers). */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.ampKit;
  const F = A.svg;

  /* -------------------------------------------------------------- figures */
  function csSvg() {
    let b = '';
    const yR = 30, yG = 222;
    const f = F.fet(214, 112, 20, 'jfet');
    const xd = f.d[0];
    const yD = 70, yS = 160;
    b += f.s;
    b += F.wire([[xd - 40, yR], [xd, yR]]) + F.dot(xd, yR) + F.t(xd - 46, yR + 4, '+V_{DD}', { anchor: 'end', color: 'var(--c-pos)' });
    b += F.wire([[40, yG], [370, yG]]) + F.gnd(186, yG);
    // input and gate resistor
    const yg = f.g[1];
    b += F.wire([[40, yg], [40, 150]]) + F.src(40, 164, 14) + F.wire([[40, 178], [40, yG]]) + F.t(18, 168, 'v_{in}', { anchor: 'end' });
    b += F.wire([[40, yg], [82, yg]]) + F.cap(82, yg, 102, yg) + F.wire([[102, yg], f.g]) + F.t(92, yg - 18, 'C_1');
    b += F.dot(140, yg) + F.res(140, yg, 140, yG) + F.dot(140, yG) + F.t(128, 186, 'R_G', { anchor: 'end' }) + F.t(128, 202, '1 MΩ', { anchor: 'end', size: 11, color: F.muted, weight: 500 });
    // drain
    b += F.res(xd, yR, xd, yD) + F.wire([[xd, yD], f.d]) + F.dot(xd, yD) + F.t(xd - 12, 54, 'R_D', { anchor: 'end' });
    b += F.wire([[xd, yD], [284, yD]]) + F.cap(284, yD, 304, yD) + F.wire([[304, yD], [340, yD]]) + F.dot(340, yD) + F.t(294, yD - 18, 'C_2');
    b += F.res(340, yD, 340, yG) + F.dot(340, yG) + F.t(352, 150, 'R_L', { anchor: 'start' }) + F.t(340, yD - 18, 'v_{out}', { anchor: 'start', size: 13 });
    // source with self-bias resistor and bypass
    b += F.wire([f.src, [xd, yS]]) + F.dot(xd, yS) + F.res(xd, yS, xd, yG) + F.dot(xd, yG) + F.t(xd - 12, 196, 'R_S', { anchor: 'end' });
    b += F.wire([[xd, yS], [xd + 34, yS]]) + F.cap(xd + 34, yS, xd + 34, yG) + F.dot(xd + 34, yG) + F.t(xd + 48, 196, 'C_S', { anchor: 'start' });
    return F.svg(400, 244, b, 'Common-source JFET amplifier with self-bias: the gate is held at 0 volts by RG, the source resistor RS sets the gate-source voltage and is bypassed by CS, the drain resistor RD develops the output, and C1 and C2 couple the signal in and out.');
  }

  function transferSvg() {
    let b = '';
    // JFET: IDSS = 12 mA, VGS(off) = -4 V
    const X = (v) => 330 + v * 66, Y = (i) => 214 - i * 15; // V, mA
    const I = (v) => (v <= -4 ? 0 : 12 * (1 + v / 4) ** 2);
    b += F.line(X(-4.6), Y(0), X(0.4), Y(0), F.muted, 1.6) + F.line(X(0), Y(0), X(0), Y(13.4), F.muted, 1.6);
    [-4, -3, -2, -1].forEach((v) => (b += F.t(X(v), Y(0) + 16, String(v), { size: 11, color: F.muted, weight: 500 })));
    b += F.t(X(0) + 6, Y(0) + 16, '0', { anchor: 'start', size: 11, color: F.muted, weight: 500 });
    b += F.t(X(-4.6), Y(0) + 32, 'V_{GS} (V)', { anchor: 'start', size: 12, color: F.muted, weight: 500 });
    b += F.t(X(0) + 8, Y(13.4) + 8, 'I_D (mA)', { anchor: 'start', size: 12, color: F.muted, weight: 500 });
    [4, 8, 12].forEach((i) => (b += F.t(X(0) + 6, Y(i) + 4, String(i), { anchor: 'start', size: 11, color: F.muted, weight: 500 })));
    let d = '';
    for (let k = 0; k <= 60; k++) {
      const v = -4 + (k / 60) * 4;
      d += (k ? ' L' : 'M') + X(v).toFixed(1) + ' ' + Y(I(v)).toFixed(1);
    }
    b += F.path(d, F.analog, 2.6);
    b += F.dot(X(0), Y(12), 3.5, F.muted) + F.t(X(0) - 8, Y(12) - 6, 'I_{DSS}', { anchor: 'end', size: 12, color: F.muted });
    b += F.t(X(-4), Y(0) - 10, 'V_{GS(off)}', { size: 12, color: F.muted });
    // Q at -1.5 V: 4.69 mA, gm = 3.75 mS
    const vq = -1.5, iq = I(vq), gm = 3.75;
    b += F.line(X(vq - 1.1), Y(iq - gm * 1.1), X(vq + 1.1), Y(iq + gm * 1.1), F.accent, 2, '6 4');
    b += F.dot(X(vq), Y(iq), 5, 'var(--c-warn)') + F.t(X(vq) - 10, Y(iq) - 6, 'Q', { anchor: 'end', size: 14, color: 'var(--c-warn)' });
    // left of the curve, above the tangent (clear of the I_D axis and its tick labels)
    b += F.t(X(-1.1), Y(7.6) - 2, 'slope = g_m', { anchor: 'end', size: 12, color: F.accent });
    // swing brackets
    b += F.line(X(vq - 0.5), Y(0) + 0, X(vq - 0.5), Y(I(vq - 0.5)), F.muted, 1, '3 3') + F.line(X(vq + 0.5), Y(0), X(vq + 0.5), Y(I(vq + 0.5)), F.muted, 1, '3 3');
    b += F.arrow(X(vq), Y(0) - 10, X(vq + 0.5), Y(0) - 10, F.analog, 1.6) + F.arrow(X(vq), Y(0) - 10, X(vq - 0.5), Y(0) - 10, F.analog, 1.6);
    b += F.t(X(vq), Y(0) - 16, 'v_{gs}', { size: 12, color: F.analog });
    return F.svg(380, 252, b, 'JFET transfer curve, drain current against gate-source voltage, rising from zero at V GS off equals minus 4 volts to I DSS equals 12 milliamps at zero volts. At the Q-point, minus 1.5 volts and 4.7 milliamps, a dashed tangent shows the slope g m. A small gate swing either side of Q produces a drain current swing.');
  }

  /* -------------------------------------------------------------- lesson */
  EL.lesson({
    id: 'fet-amplifiers',
    subcategory: 'amplifiers',
    title: 'FET amplifiers',
    summary: 'Amplifying with field-effect transistors: transconductance, the common-source stage and its gain $-g_m R_D$, the source follower and common-gate stage, MOSFET amplifiers, and when to choose a FET instead of a BJT.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain transconductance $g_m$ and find it from a JFET’s or MOSFET’s transfer characteristic',
      'Calculate the voltage gain and input impedance of a common-source amplifier, with and without a bypassed source resistor',
      'Analyze a source follower and recognize the common-gate configuration',
      'Bias an enhancement MOSFET amplifier and compare FET and BJT amplifiers',
    ],
    references: [
      { book: 'grob', where: 'Chapter 30, sections 30-3 JFET Amplifiers, 30-5 MOSFET Biasing Techniques and 30-6 Handling MOSFETs' },
      { book: 'floyd', where: 'Chapter 17, sections 17-5 DC Operation of FETs and 17-6 FET Amplifiers' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.3 and 4.3.4: JFET and MOSFET amplifiers)' },
    ],
    tags: ['fet', 'jfet', 'mosfet', 'transconductance', 'common source', 'source follower', 'common gate'],
    blocks: [
      {
        type: 'text',
        md:
          'A bipolar transistor is controlled by a base *current*. A [[field-effect transistor]] is controlled by a gate *voltage*: the gate is insulated (MOSFET) or reverse-biased (JFET), so practically no gate current flows. An amplifier built from one draws almost nothing from its source — its input impedance can be megohms or more.\n\n' +
          'You met the devices in the ' + A.lessonLink('mosfet', 'MOSFET') + ' and ' + A.lessonLink('jfet', 'JFET') + ' lessons, along with their DC biasing. This lesson adds the signal. The three FET configurations mirror the three BJT ones exactly: **common source** (like common emitter), **common drain** or source follower (like the emitter follower) and **common gate** (like common base).',
      },
      { type: 'text', md: '## Transconductance' },
      {
        type: 'text',
        md:
          'For a BJT the key small-signal number was $r\'_e$. For a FET it is the [[transconductance]] $g_m$: how much the drain current changes for a small change in gate–source voltage. It is a current divided by a voltage, so its unit is the siemens (S); values are usually given in millisiemens (mS) — or, in older data sheets, in mhos or µmhos.',
      },
      {
        type: 'formula',
        tex: 'g_m = \\frac{\\Delta I_D}{\\Delta V_{GS}} = \\frac{i_d}{v_{gs}}',
        caption: 'Transconductance: the slope of the transfer curve at the Q-point',
        where: [
          ['g_m', 'transconductance (S)'],
          ['i_d', 'AC drain current (A)'],
          ['v_{gs}', 'AC gate–source voltage (V)'],
        ],
      },
      { type: 'figure', svg: transferSvg(), caption: 'Transfer curve of a JFET with $I_{DSS}$ = 12 mA and $V_{GS(off)}$ = −4 V. The steeper the curve at Q, the more drain current a given gate swing produces: $g_m$ is the slope of the tangent.' },
      {
        type: 'text',
        md:
          'The transfer curve is a parabola (the square law), so its slope — and $g_m$ — grows as the Q-point moves up toward larger currents. For the two device types the slope works out as:',
      },
      {
        type: 'formula',
        tex: 'g_m = g_{m0}\\left(1 - \\frac{V_{GS}}{V_{GS(off)}}\\right),\\quad g_{m0} = \\frac{2 I_{DSS}}{|V_{GS(off)}|} \\qquad\\qquad g_m = 2k\\,(V_{GS} - V_T) = 2\\sqrt{k\\,I_D}',
        caption: 'Transconductance of a JFET (left) and of an enhancement MOSFET with $I_D = k(V_{GS} - V_T)^2$ (right)',
        where: [
          ['g_{m0}', 'JFET transconductance at $V_{GS} = 0$, the largest it can be (S)'],
          ['I_{DSS}, V_{GS(off)}', 'JFET drain current at $V_{GS}$ = 0, and gate cutoff voltage'],
          ['k, V_T', 'MOSFET constant (A/V²) and threshold voltage (V)'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A JFET has $I_{DSS}$ = 10 mA and $V_{GS(off)}$ = −5 V. What is its transconductance at $V_{GS}$ = −2 V, in mS?',
          answer: 2.4,
          calc: [{ expr: '2*10e-3/5', label: '$g_{m0}$' }, { expr: 'Ans*(1-2/5)', label: '$g_m$' }],
          unit: 'mS',
          tolerance: 0.02,
          explain: '$g_{m0} = 2 \\times 10\\text{ mA}/5\\text{ V} = 4$ mS. $g_m = 4(1 - 2/5) = 2.4$ mS.',
        },
      },
      { type: 'text', md: '## The common-source amplifier' },
      { type: 'figure', svg: csSvg(), caption: 'Common-source JFET amplifier with self-bias. $R_G$ holds the gate at 0 V DC; the drain current through $R_S$ makes the source positive, so $V_{GS}$ is negative. $C_S$ bypasses $R_S$ for the signal.' },
      {
        type: 'text',
        md:
          'In the [[common-source amplifier]] the signal drives the gate and the output is taken from the drain. With the source bypassed, the whole input appears as $v_{gs}$. The drain current changes by $i_d = g_m v_{gs}$, and that current flows through $r_d = R_D \\parallel R_L$, giving $v_{out} = -i_d r_d$. As in the common-emitter stage, more current means a lower drain voltage, so the output is **inverted**.',
      },
      {
        type: 'formula',
        tex: 'A_v = -g_m\\, r_d \\qquad r_d = R_D \\parallel R_L \\qquad\\qquad A_v = -\\frac{g_m\\, r_d}{1 + g_m R_S}\\ \\ (R_S \\text{ unbypassed})',
        caption: 'Voltage gain of a common-source amplifier',
        where: [
          ['r_d', 'AC drain resistance: $R_D$ in parallel with the load (Ω)'],
          ['R_S', 'source resistance left in the AC path (Ω)'],
        ],
      },
      {
        type: 'formula',
        tex: 'Z_{in} \\approx R_G \\quad (\\text{or } R_1 \\parallel R_2) \\qquad Z_{out} \\approx R_D',
        caption: 'Input and output impedance of a common-source stage. The gate itself draws practically no current, so the bias resistors set $Z_{in}$ — and they can be megohms.',
        where: [['R_G', 'gate resistor (Ω)']],
      },
      {
        type: 'example',
        title: 'A self-biased JFET stage',
        problem: 'The JFET of the figure ($I_{DSS}$ = 12 mA, $V_{GS(off)}$ = −4 V) is self-biased at $V_{GS}$ = −1.5 V with $V_{DD}$ = 20 V, $R_D$ = 1.8 kΩ, $R_G$ = 1 MΩ and a 10 kΩ load. Find $I_D$, $R_S$, $V_D$, $g_m$ and the voltage gain with $R_S$ bypassed.',
        steps: [
          '$I_D = 12\\text{ mA}\\,(1 - 1.5/4)^2 = 12 \\times 0.391 = 4.69$ mA.',
          'The gate is at 0 V, so the source must sit at +1.5 V: $R_S = 1.5\\text{ V}/4.69\\text{ mA} = 320$ Ω (330 Ω would do).',
          '$V_D = 20 - 4.69\\text{ mA} \\times 1.8\\text{ kΩ} = 11.6$ V, well above $V_S$, so the JFET is in its saturation (constant-current) region.',
          '$g_{m0} = 2 \\times 12/4 = 6$ mS; $g_m = 6(1 - 1.5/4) = 3.75$ mS.',
          '$r_d = 1.8\\text{ k} \\parallel 10\\text{ k} = 1.53$ kΩ; $A_v = -3.75\\text{ mS} \\times 1.53\\text{ kΩ} = -5.7$.',
        ],
        answer: '$I_D$ ≈ 4.69 mA, $R_S$ ≈ 320 Ω, $V_D$ ≈ 11.6 V, $g_m$ = 3.75 mS, $A_v$ ≈ −5.7 with $Z_{in}$ = 1 MΩ',
      },
      {
        type: 'sim',
        id: 'cs-amplifier',
        caption: 'The graphical view of a common-source stage. Read $g_m$ from the dashed tangent and compare $g_m R_D$ with the measured gain. Then raise $v_{gs}$ until the square law makes the output lopsided, and switch to the **E-MOSFET**, whose Q-point must sit *above* the threshold.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Why FET gains are modest',
        md: 'A BJT’s transconductance is $I_C/25\\text{ mV}$ — at 3 mA that is 120 mS. A small-signal FET at the same current typically manages 2–10 mS. With the same load resistor, a common-source stage therefore has far less gain than a common-emitter one; gains of 5–20 per stage are usual. What the FET gives in exchange is an input that draws no current.',
      },
      { type: 'text', md: '## MOSFET amplifiers' },
      {
        type: 'text',
        md:
          'An enhancement MOSFET is off at $V_{GS}$ = 0, so self-bias cannot work: the gate must be held **above the threshold** $V_T$. The usual circuits are a voltage divider from $V_{DD}$ to the gate (no gate current, so the divider is unloaded and its resistors can be large) or **drain-feedback bias**, a single large resistor from drain to gate that makes $V_{GS} = V_{DS}$. A depletion MOSFET, which conducts at $V_{GS}$ = 0, can simply be biased with its gate at 0 V. Once biased, every formula above applies with the MOSFET’s $g_m = 2k(V_{GS} - V_T)$.',
      },
      {
        type: 'example',
        title: 'An E-MOSFET stage and its follower',
        problem: 'An enhancement MOSFET with $k$ = 0.8 mA/V² and $V_T$ = 2 V is biased at $V_{GS}$ = 4 V. (a) With $R_D$ = 2.7 kΩ (no load, source grounded), what is the voltage gain? (b) Used instead as a source follower with $R_S$ = 1 kΩ, what are its gain and output impedance?',
        steps: [
          '$I_D = 0.8 \\times (4 - 2)^2 = 3.2$ mA and $g_m = 2 \\times 0.8 \\times (4 - 2) = 3.2$ mS.',
          '(a) $A_v = -3.2\\text{ mS} \\times 2.7\\text{ kΩ} = -8.6$.',
          '(b) Source follower: $A_v = \\frac{g_m R_S}{1 + g_m R_S} = \\frac{3.2}{1 + 3.2} = 0.76$.',
          '$Z_{out} = R_S \\parallel \\frac{1}{g_m} = 1000 \\parallel 312.5 = 238$ Ω.',
        ],
        answer: '(a) −8.6; (b) gain 0.76, output impedance about 240 Ω',
      },
      { type: 'text', md: '## Source follower and common gate' },
      {
        type: 'text',
        md:
          'The [[source follower]] (common-drain amplifier) takes its output from the source. Like the emitter follower, its output follows the input in phase with a gain below 1, and it serves as a buffer. Its gain is noticeably *further* below 1 than an emitter follower’s, and its output impedance — about $1/g_m$ — is hundreds of ohms rather than a few ohms, because $g_m$ is so much smaller. Its strength is the input: a source follower can buffer a source of megohms, such as a crystal microphone, a piezo sensor or a pH electrode, without loading it.',
      },
      {
        type: 'formula',
        tex: 'A_v = \\frac{g_m r_s}{1 + g_m r_s} \\qquad Z_{out} = R_S \\parallel \\frac{1}{g_m} \\qquad r_s = R_S \\parallel R_L',
        caption: 'Source follower (common drain)',
        where: [['r_s', 'AC source resistance: $R_S$ in parallel with the load (Ω)']],
      },
      {
        type: 'text',
        md: 'The **common-gate** stage grounds the gate and feeds the source. As with the common-base BJT stage, its gain is $g_m r_d$ without inversion and its input impedance is low, about $1/g_m$. It is used mainly at radio frequencies.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A sensor with an internal resistance of 10 MΩ must drive a 1 kΩ load. Which single-transistor stage is the best buffer?',
          choices: ['Common-emitter BJT', 'Emitter follower with 10 kΩ bias resistors', 'MOSFET source follower', 'Common-base BJT'],
          answer: 2,
          explain: 'Only the FET stage can present an input impedance much larger than 10 MΩ. An emitter follower’s bias resistors (10 kΩ) would load the sensor to almost nothing; common-base input impedance is a few ohms.',
        },
      },
      {
        type: 'table',
        head: ['', 'BJT amplifier', 'FET amplifier'],
        rows: [
          ['Controlled by', 'base current', 'gate voltage'],
          ['Input impedance', 'kΩ (set by $\\beta r\'_e$ and bias)', 'MΩ and more'],
          ['Transconductance at a few mA', 'high (≈ $I_C/25$ mV)', 'low (a few mS)'],
          ['Voltage gain per stage', 'high', 'moderate'],
          ['Linearity of the device', 'exponential — distorts quickly unless swamped', 'square law — milder'],
          ['Noise with high-impedance sources', 'higher', 'lower'],
          ['Static-sensitive?', 'little', 'MOSFETs very much'],
        ],
        caption: 'BJT or FET?',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Handle MOSFETs with care',
        md: 'A MOSFET’s gate oxide is only nanometers thick; a static charge from your fingers ([[electrostatic discharge]]) can punch through it. Keep MOSFETs in their conductive packaging until fitted, ground yourself with a wrist strap, and never leave a gate floating — always give it a resistor path to its bias voltage.',
      },
      {
        type: 'reveal',
        title: 'Where FET amplifiers are used',
        md: '- **Input stages** of oscilloscopes, multimeters and many op-amps (JFET or MOSFET inputs) — the reason a scope probe barely loads a circuit.\n- **Microphone and sensor preamplifiers** — an electret microphone capsule has a JFET built in to buffer its tiny capacitive element, which no ordinary cable could drive.\n- **RF front ends**, where low-noise JFETs and GaAs FETs amplify faint antenna signals.\n- **Power amplifiers and switching amplifiers**, where power MOSFETs replace bipolar output transistors.\n- **CMOS integrated circuits**, which build entire amplifiers out of MOSFETs.',
      },
      {
        type: 'keypoints',
        items: [
          'A FET is voltage-controlled: almost no gate current, so very high input impedance.',
          'Transconductance $g_m = i_d/v_{gs}$ is the slope of the transfer curve. JFET: $g_m = g_{m0}(1 - V_{GS}/V_{GS(off)})$; MOSFET: $g_m = 2k(V_{GS} - V_T)$.',
          'Common source: $A_v = -g_m r_d$ (bypassed) or $-g_m r_d/(1 + g_m R_S)$; $Z_{in}$ ≈ the gate bias resistors, $Z_{out}$ ≈ $R_D$.',
          'Source follower: gain $g_m r_s/(1 + g_m r_s)$ < 1, in phase, $Z_{out}$ ≈ $1/g_m$. Common gate: gain $g_m r_d$, low $Z_{in}$.',
          'Enhancement MOSFETs need $V_{GS} > V_T$: divider or drain-feedback bias.',
          'FETs give lower gain than BJTs at the same current but far higher input impedance; MOSFETs need static precautions.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What is the unit of transconductance?',
        choices: ['ohm', 'siemens', 'volt per ampere', 'it has no unit'],
        answer: 1,
        explain: '$g_m$ is a current divided by a voltage — the siemens (S), the same unit as conductance. Values are usually quoted in mS.',
      },
      {
        type: 'numeric',
        q: 'A common-source stage has $g_m$ = 4 mS, $R_D$ = 3.3 kΩ and a 6.8 kΩ load, with the source bypassed. What is the magnitude of its voltage gain?',
        answer: 8.89,
        calc: [{ expr: 'par(3.3e3,6.8e3)', label: '$r_d$' }, { expr: '4e-3*Ans', label: '$|A_v| = g_m r_d$' }],
        tolerance: 0.02,
        explain: '$r_d = 3.3\\text{ k} \\parallel 6.8\\text{ k} = 2.22$ kΩ, so $|A_v| = 4\\text{ mS} \\times 2.22\\text{ kΩ} = 8.89$.',
      },
      {
        type: 'tf',
        q: 'Doubling the drain current of a MOSFET amplifier doubles its transconductance.',
        answer: false,
        explain: '$g_m = 2\\sqrt{kI_D}$, so doubling $I_D$ raises $g_m$ by only $\\sqrt{2}$ ≈ 1.41 times. (For a BJT, $g_m = I_C/25$ mV really is proportional to current.)',
      },
      {
        type: 'numeric',
        q: 'An enhancement MOSFET has $k$ = 0.5 mA/V² and $V_T$ = 1.5 V. What is $g_m$ at $V_{GS}$ = 3.5 V, in mS?',
        answer: 2,
        calc: '2*0.5e-3*(3.5-1.5)',
        unit: 'mS',
        tolerance: 0.02,
        explain: '$g_m = 2k(V_{GS} - V_T) = 2 \\times 0.5 \\times 2 = 2$ mS.',
      },
      {
        type: 'multi',
        q: 'Which statements about the source follower are true? Select all that apply.',
        choices: ['Its voltage gain is less than 1', 'Its output is inverted', 'Its output impedance is roughly $1/g_m$ in parallel with $R_S$', 'Its input impedance is very high'],
        answer: [0, 2, 3],
        explain: 'Like the emitter follower it is non-inverting with gain below 1. Its output impedance is about $1/g_m$ — hundreds of ohms for a small FET — and its input impedance is set by the gate resistor.',
      },
      {
        type: 'match',
        q: 'Match each FET configuration with its BJT counterpart.',
        pairs: [
          ['Common source', 'Common emitter'],
          ['Common drain (source follower)', 'Common collector (emitter follower)'],
          ['Common gate', 'Common base'],
        ],
        explain: 'Gate ↔ base, drain ↔ collector, source ↔ emitter: the configurations correspond one-to-one.',
      },
      {
        type: 'mcq',
        q: 'Why can an enhancement MOSFET **not** use self-bias (gate at 0 V, resistor in the source)?',
        choices: [
          'Because the gate would draw too much current',
          'Because self-bias makes $V_{GS}$ zero or negative, and an enhancement MOSFET needs $V_{GS}$ above its positive threshold',
          'Because the source resistor would short the drain',
          'Because MOSFETs have no source terminal',
        ],
        answer: 1,
        explain: 'With the gate at 0 V and the source above ground, $V_{GS}$ is negative — the enhancement MOSFET would stay off. It needs a divider or drain-feedback bias to lift the gate above $V_T$.',
      },
      {
        type: 'text',
        q: 'Which type of transistor (BJT or FET) gives the higher input impedance in a simple amplifier stage?',
        answer: ['FET', 'fet', 'a FET', 'MOSFET', 'JFET', 'field-effect transistor'],
        explain: 'The **FET**: its gate draws practically no current, so the stage’s input impedance is set by the gate resistor — easily megohms.',
      },
      { type: 'gen', exercise: 'amp-cs-gain' },
      { type: 'gen', exercise: 'amp-fet-gm' },
    ],
  });
})();
