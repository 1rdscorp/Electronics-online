/* Lesson: Instrumentation, log and special amplifiers (Stage 3, operational amplifiers). */
(function () {
  'use strict';
  const EL = window.EL;
  const K = EL.diffKit;
  const S = K.svg;
  const gl = K.gl;

  /* -------------------------------------------------------------- figures */
  /** The three-op-amp instrumentation amplifier. */
  function inampSvg(narrow) {
    const P = narrow
      ? { xin: 30, xA: 104, w: 58, h: 56, xN: 86, xF: 180, xR2a: 192, xR2b: 238, xJ: 250, xA3: 266, xO: 340, xEnd: 362, W: 372 }
      : { xin: 46, xA: 150, w: 70, h: 64, xN: 130, xF: 236, xR2a: 262, xR2b: 316, xJ: 330, xA3: 350, xO: 436, xEnd: 470, W: 500 };
    const y1 = 72, y2 = 222, yB = 147;
    let b = '';
    // stage boxes
    b += S.box(P.xN - 30, 18, P.xF - P.xN + 44, 270, narrow ? 'stage 1' : 'stage 1: gain 1 + 2R/R_G');
    b += S.box(P.xF + 18, 54, P.xEnd - P.xF - 14, 234, narrow ? 'stage 2' : 'stage 2: difference, gain 1');
    const A1 = S.opamp(P.xA, y1, { w: P.w, h: P.h, flip: true, label: 'A1' });
    const A2 = S.opamp(P.xA, y2, { w: P.w, h: P.h, label: 'A2' });
    const A3 = S.opamp(P.xA3, yB, { w: P.w, h: P.h, label: 'A3' });
    b += A1.s + A2.s + A3.s;
    // inputs
    b += S.wire([[P.xin, A1.inP[1]], A1.inP]) + S.dot(P.xin, A1.inP[1], 3.5, S.analog) + S.t(P.xin - 6, A1.inP[1] + 5, 'V₋', { anchor: 'end', color: S.analog });
    b += S.wire([[P.xin, A2.inP[1]], A2.inP]) + S.dot(P.xin, A2.inP[1], 3.5, S.analog) + S.t(P.xin - 6, A2.inP[1] + 5, 'V₊', { anchor: 'end', color: S.analog });
    // feedback resistors and R_G
    const yF1 = y1 + 46, yF2 = y2 - 46;
    b += S.wire([A1.inM, [P.xN, A1.inM[1]], [P.xN, yF1]]) + S.wire([A2.inM, [P.xN, A2.inM[1]], [P.xN, yF2]]);
    b += S.res(P.xN, yF1, P.xF, yF1) + S.res(P.xN, yF2, P.xF, yF2);
    b += S.wire([[P.xF, yF1], [P.xF, A1.out[1]], A1.out]) + S.wire([[P.xF, yF2], [P.xF, A2.out[1]], A2.out]);
    b += S.res(P.xN, yF1, P.xN, yF2, { color: S.accent }) + S.dot(P.xN, yF1) + S.dot(P.xN, yF2);
    b += S.t(P.xN - 10, yB + 5, 'R_G', { anchor: 'end', color: S.accent });
    b += S.t((P.xN + P.xF) / 2, yF1 - 11, 'R', { size: 12 }) + S.t((P.xN + P.xF) / 2, yF2 + 22, 'R', { size: 12 });
    b += S.dot(P.xF, A1.out[1]) + S.dot(P.xF, A2.out[1]);
    // difference stage
    const yTop = A3.inM[1] - 40;
    b += S.wire([[P.xF, A1.out[1]], [P.xR2a, A1.out[1]]]) + S.res(P.xR2a, A1.out[1], P.xR2b, A1.out[1], { len: 30 });
    b += S.wire([[P.xR2b, A1.out[1]], [P.xJ, A1.out[1]], [P.xJ, A3.inM[1]], A3.inM]);
    b += S.wire([[P.xF, A2.out[1]], [P.xR2a, A2.out[1]]]) + S.res(P.xR2a, A2.out[1], P.xR2b, A2.out[1], { len: 30 });
    b += S.wire([[P.xR2b, A2.out[1]], [P.xJ, A2.out[1]], [P.xJ, A3.inP[1]], A3.inP]);
    b += S.dot(P.xJ, yTop) + S.res(P.xJ, yTop, P.xO, yTop) + S.wire([[P.xO, yTop], [P.xO, yB]]);
    b += S.wire([A3.out, [P.xEnd, yB]]) + S.dot(P.xO, yB) + S.dot(P.xEnd, yB, 3.5, S.accent);
    b += S.t(P.xEnd, yB - 10, 'V_{out}', { anchor: 'end', size: 12, color: S.accent });
    b += S.dot(P.xJ, A2.out[1]) + S.wire([[P.xJ, A2.out[1]], [P.xJ + 14, A2.out[1]]]) + S.res(P.xJ + 14, A2.out[1], P.xJ + 14, 254, { len: 22 }) + S.gnd(P.xJ + 14, 254);
    b += S.t(P.xJ + 24, 252, 'REF', { anchor: 'start', size: 10.5, color: S.muted, weight: 500 });
    if (!narrow) {
      [[(P.xR2a + P.xR2b) / 2, A1.out[1] - 12], [(P.xR2a + P.xR2b) / 2, A2.out[1] + 22], [(P.xJ + P.xO) / 2, yTop - 12]].forEach(([x, y]) => (b += S.t(x, y, 'R_2', { size: 12 })));
      b += S.t(P.xJ + 4, 244, 'R_2', { anchor: 'end', size: 12 });
    }
    return S.svg(P.W, 296, b, 'Three-op-amp instrumentation amplifier. Op-amps A1 and A2 buffer the two inputs; the gain resistor R G connects their inverting inputs and two resistors R connect each inverting input to its own output. A3 with four equal resistors R2 is a unity-gain difference amplifier giving V out.');
  }

  /** Precision half-wave rectifier ("superdiode") and its waveforms. */
  function rectSvg(narrow) {
    let b = '';
    // schematic
    const A = S.opamp(78, 82, { w: 62, h: 58, flip: true });
    b += A.s;
    b += S.wire([[18, A.inP[1]], A.inP]) + S.dot(18, A.inP[1], 3.5, S.analog) + S.t(18, A.inP[1] - 10, 'V_{in}', { color: S.analog, size: 12 });
    b += S.diode(A.out[0], A.out[1], 196, A.out[1], { color: 'var(--c-analog)' }) + S.dot(196, A.out[1]);
    b += S.wire([[196, A.out[1]], [244, A.out[1]]]) + S.dot(244, A.out[1], 3.5, S.accent) + S.t(244, A.out[1] - 10, 'V_{out}', { color: S.accent, size: 12 });
    b += S.wire([[196, A.out[1]], [196, 140], [62, 140], [62, A.inM[1]], A.inM]);
    b += S.res(226, A.out[1], 226, 160, { len: 30 }) + S.gnd(226, 160) + S.t(236, 136, 'R_L', { anchor: 'start', size: 12 });
    b += S.t(167, A.out[1] - 14, 'D', { size: 12, color: S.analog });
    b += S.t(130, 160, 'the diode is inside the loop', { size: 10.5, color: S.muted, weight: 500 });
    // waveforms
    const ox = narrow ? 8 : 272, oy = narrow ? 186 : 12, pw = narrow ? 268 : 210, ph = 74;
    const plot = (y0, fn, col, dash, w) => {
      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const t = (i / 100) * 4 * Math.PI;
        pts.push([ox + 10 + (i / 100) * (pw - 20), y0 - fn(t) * ph * 0.33]);
      }
      return S.poly(pts, col, w || 2.2, dash);
    };
    b += S.rect(ox, oy, pw, 2 * ph + 26, 'var(--c-panel)', 'var(--c-line)');
    const m1 = oy + 16 + ph / 2, m2 = oy + 22 + ph * 1.5; // traces kept clear of the labels above them
    b += S.line(ox + 10, m1, ox + pw - 10, m1, 'var(--c-line)', 1) + S.line(ox + 10, m2, ox + pw - 10, m2, 'var(--c-line)', 1);
    b += plot(m1, (t) => Math.sin(t), 'var(--c-trace1)');
    b += S.t(ox + pw - 10, oy + 18, 'input, 0.3 V peak', { anchor: 'end', size: 10.5, color: S.muted, weight: 500 });
    b += plot(m2, () => 0, 'var(--c-muted)', '5 4', 1.8);
    b += plot(m2, (t) => Math.max(0, Math.sin(t)), S.accent);
    b += S.t(ox + pw - 10, oy + 26 + ph, 'precision output', { anchor: 'end', size: 10.5, color: S.accent, weight: 500 });
    b += S.t(ox + pw - 10, m2 + 20, 'plain diode: 0 V', { anchor: 'end', size: 10.5, color: S.muted, weight: 500 });
    const label = 'Precision half-wave rectifier: the op-amp drives a diode whose cathode is the output, and feedback is taken from the output, so the diode drop is hidden inside the loop. A 0.3 volt peak input gives a clean half-wave output, where a plain diode would give nothing.';
    return narrow ? S.svg(284, 362, b, label) : S.svg(490, 188, b, label);
  }

  /** An inverting AC amplifier on a single 5 V supply, biased at mid-supply. */
  function singleSvg() {
    let b = '';
    const A = S.opamp(220, 120, { w: 70, h: 64 });
    b += A.s;
    // input: source → C_in → R_i → − node
    b += S.dot(24, A.inM[1], 3.5, S.analog) + S.t(24, A.inM[1] - 12, 'v_{in}', { color: S.analog, size: 12 });
    b += S.cap(24, A.inM[1], 64, A.inM[1]) + S.res(64, A.inM[1], 158, A.inM[1]) + S.wire([[158, A.inM[1]], A.inM]);
    b += S.t(44, A.inM[1] + 28, 'C_{in}', { size: 11.5 }) + S.t(111, A.inM[1] - 12, 'R_i', { size: 12 });
    // feedback
    b += S.dot(170, A.inM[1]) + S.wire([[170, A.inM[1]], [170, 44], [196, 44]]) + S.res(196, 44, 284, 44) + S.wire([[284, 44], [306, 44], [306, A.out[1]]]);
    b += S.t(240, 32, 'R_f', { size: 12 });
    // mid-supply reference: divider + decoupling capacitor
    const yN = 180;
    b += S.wire([A.inP, [196, A.inP[1]], [196, yN]]) + S.dot(196, yN);
    b += S.wire([[196, yN], [140, yN]]) + S.dot(140, yN);
    b += S.res(140, 150, 140, yN, { len: 22 }) + S.t(140, 144, '+5 V', { size: 11, color: 'var(--c-pos)' });
    b += S.res(140, yN, 140, 212, { len: 22 }) + S.gnd(140, 212);
    b += S.cap(196, yN, 196, 212) + S.gnd(196, 212);
    b += S.t(128, 170, '100k', { anchor: 'end', size: 10.5, color: S.muted, weight: 500 }) + S.t(128, 202, '100k', { anchor: 'end', size: 10.5, color: S.muted, weight: 500 });
    b += S.t(206, yN + 4, 'V_{ref} = 2.5 V', { anchor: 'start', size: 11.5, color: 'var(--c-warn)' });
    // output: C_out to the load
    b += S.wire([A.out, [316, A.out[1]]]) + S.dot(306, A.out[1]) + S.cap(316, A.out[1], 352, A.out[1]) + S.wire([[352, A.out[1]], [380, A.out[1]]]);
    b += S.dot(380, A.out[1], 3.5, S.accent) + S.t(380, A.out[1] - 12, 'v_{out}', { color: S.accent, size: 12 }) + S.t(334, A.out[1] + 28, 'C_{out}', { size: 11.5 });
    // output waveform at the op-amp pin, around 2.5 V
    const wx = 318, wy = 160, ww = 100, wh = 40;
    b += S.rect(wx, wy, ww, wh + 30, 'var(--c-panel)', 'var(--c-line)');
    b += S.line(wx + 6, wy + 8, wx + ww - 6, wy + 8, 'var(--c-line)', 1, '3 3') + S.line(wx + 6, wy + 8 + wh, wx + ww - 6, wy + 8 + wh, 'var(--c-line)', 1, '3 3');
    const pts = [];
    for (let i = 0; i <= 60; i++) pts.push([wx + 6 + (i / 60) * (ww - 12), wy + 8 + wh / 2 - Math.sin((i / 60) * 4 * Math.PI) * wh * 0.36]);
    b += S.poly(pts, S.accent, 2);
    b += S.t(wx + ww / 2, wy + wh + 24, 'op-amp output', { size: 10, color: S.muted, weight: 500 });
    b += S.t(wx + ww + 4, wy + 12, '5 V', { anchor: 'start', size: 9.5, color: S.muted, weight: 500 }) + S.t(wx + ww + 4, wy + wh + 11, '0 V', { anchor: 'start', size: 9.5, color: S.muted, weight: 500 });
    b += S.t(24, 238, 'op-amp supply: +5 V and 0 V (ground)', { anchor: 'start', size: 11, color: S.muted, weight: 500 });
    return S.svg(446, 246, b, 'Single-supply inverting amplifier. The op-amp runs from +5 volts and ground. Two 100 kilohm resistors and a capacitor hold the non-inverting input at 2.5 volts. Coupling capacitors block the DC at the input and output, so the op-amp output swings about 2.5 volts.');
  }

  /* -------------------------------------------------------------- lesson */
  EL.lesson({
    id: 'instrumentation-amps',
    subcategory: 'op-amps',
    title: 'Instrumentation, log and special amplifiers',
    summary: 'The three-op-amp instrumentation amplifier for bridge sensors, log and antilog amplifiers built around a PN junction, analog multipliers, precision rectifiers, and how to run op-amps from a single supply.',
    level: 'advanced',
    minutes: 60,
    objectives: [
      'Explain why a sensor bridge needs an instrumentation amplifier rather than a simple difference amplifier',
      'Calculate the gain $1 + 2R/R_G$ of a three-op-amp in-amp, choose $R_G$, and explain why its CMRR rises with gain',
      'Use $V_{out} = -V_T\\ln(V_{in}/RI_S)$ to describe a log amplifier, its volts-per-decade scale and its temperature dependence',
      'Describe what antilog amplifiers, analog multipliers and precision rectifiers do and where they are used',
      'Bias an op-amp circuit for single-supply operation at mid-supply',
    ],
    references: [
      { book: 'terrell', where: 'Chapter 11, sections 11.2–11.6 (instrumentation amplifiers, log and antilog amplifiers, multipliers, single-supply operation)' },
      { book: 'terrell', where: 'Chapter 9, section 9.4, and chapter 7, sections 7.1–7.2 (ideal diode and precision rectifiers)' },
      { book: 'grob', where: 'Chapter 33, section 33-4 Popular Op-Amp Circuits (differential amplifier, op-amp instrumentation circuit, precision half-wave rectifier)' },
      { book: 'floyd', where: 'Chapter 20, Special-Purpose Op-Amp Circuits: sections 20-1 Instrumentation Amplifiers and 20-2 Isolation Amplifiers' },
      { book: 'scherz', where: 'Chapter 8, Operational Amplifiers (8.17 Instrumentation Amplifiers, 8.18 Applications)' },
    ],
    tags: ['instrumentation amplifier', 'in-amp', 'bridge', 'log amplifier', 'antilog', 'multiplier', 'precision rectifier', 'single supply'],
    blocks: [
      {
        type: 'text',
        md:
          'A strain gauge glued to a steel beam, a pressure sensor, a load cell in a kitchen scale: all are resistive sensors in a [[Wheatstone bridge]]. Their useful output is the tiny **difference** between the two sides of the bridge — often a millivolt or less. But both bridge outputs sit at half the excitation voltage, and if the sensor is at the end of a cable they also carry 60 Hz hum from the AC power wiring around it.\n\n' +
          'So the amplifier must do three things at once: amplify a millivolt difference by hundreds or thousands, ignore volts of [[common-mode voltage]], and draw almost no current from the bridge. That is the job of the [[instrumentation amplifier]] (in-amp).',
      },
      {
        type: 'formula',
        tex: 'V_d \\approx V_{EX}\\,\\frac{GF\\,\\varepsilon}{4} \\quad V_{cm} \\approx \\frac{V_{EX}}{2}',
        caption: 'Output of a quarter bridge (one active [[strain gauge]]) for small strain, and the common-mode voltage both outputs sit at',
        where: [['V_d', 'differential output of the bridge (V)'], ['V_{EX}', 'bridge excitation voltage (V)'], ['GF', gl('gauge factor') + ' of the gauge (about 2 for metal foil)'], ['\\varepsilon', 'strain: change in length ÷ length (1 µε = $10^{-6}$)'], ['V_{cm}', 'common-mode voltage of the two outputs (V)']],
      },
      {
        type: 'example',
        title: 'How small is the signal?',
        problem: 'A 350 Ω foil gauge (GF = 2) in a quarter bridge is excited from 5 V. The beam is strained by 500 µε. What are the differential and common-mode voltages? What gain gives 1 V at the output?',
        steps: [
          '$V_d \\approx 5 × 2 × 500×10^{-6} / 4$ = **1.25 mV**.',
          'Both outputs sit near $V_{EX}/2$ = **2.5 V** — two thousand times the signal.',
          'For 1 V out: gain ≈ 1 V / 1.25 mV = **800**. Even a CMRR of 80 dB (10,000) would let 2.5 V × 800 / 10,000 = 0.2 V of common-mode error through — a fifth of the signal. The amplifier needs well over 100 dB.',
        ],
        answer: '1.25 mV of signal on 2.5 V of common mode; a gain of about 800.',
      },
      {
        type: 'text',
        md:
          '## Why one op-amp is not enough\n\n' +
          'The single-op-amp ' + K.lessonLink('summing-difference', 'difference amplifier') + ' subtracts its two inputs, so why not use that? Three reasons:\n\n' +
          '* **Loading.** Its input resistance is only its input resistors, and the two inputs load the bridge differently. A 350 Ω bridge would be pulled off balance by tens-of-kilohm inputs.\n' +
          '* **Matching.** Its CMRR depends entirely on four resistors being in exact ratio. 1 % resistors give only about 40 dB.\n' +
          '* **Gain change.** To change the gain you must change two resistors and keep them matched.\n\n' +
          '## The three-op-amp instrumentation amplifier\n\n' +
          'The in-amp puts a non-inverting buffer in front of each input, and links the two buffers with a single [[gain-setting resistor]] $R_G$:',
      },
      { type: 'figure', svg: inampSvg(false), svgNarrow: inampSvg(true), caption: 'The three-op-amp instrumentation amplifier. Stage 1 (A1, A2, two resistors $R$ and the gain resistor $R_G$) amplifies the difference; stage 2 (A3 and four equal resistors $R_2$) is a unity-gain difference amplifier that removes the common mode. The REF terminal sets the output’s zero level.' },
      {
        type: 'steps',
        title: 'How stage 1 works',
        items: [
          { title: 'The inputs see only op-amp inputs', md: 'Each bridge output drives a non-inverting input: gigaohms, no loading, and both inputs identical.' },
          { title: 'The difference lands across the gain resistor', md: 'Each op-amp holds its − input at its + input (virtual short), so the full difference $V_+ - V_-$ appears across $R_G$, and a current $(V_+ - V_-)/R_G$ flows through it.' },
          { title: 'The same current flows through all three resistors', md: 'That current has nowhere else to go: it flows through $R$, $R_G$ and the other $R$ in series. The voltage between the two op-amp outputs is therefore $(V_+ - V_-)(R + R_G + R)/R_G$.' },
          { title: 'Common mode passes at gain 1', md: 'If both inputs move together, both ends of $R_G$ move together: no current flows, and each output simply follows its input. Stage 1 amplifies the difference by $1 + 2R/R_G$ but the common mode only by 1.' },
          { title: 'Stage 2 removes the common mode', md: 'A3 subtracts the two outputs. It now gets a large difference and the same common mode as before, so its imperfect rejection matters far less.' },
        ],
      },
      {
        type: 'formula',
        tex: 'G = 1 + \\frac{2R}{R_G} \\quad R_G = \\frac{2R}{G - 1}',
        caption: 'Gain of a three-op-amp in-amp with a unity-gain output stage; and the $R_G$ for a wanted gain',
        where: [['G', 'differential gain, $V_{out}/(V_+ - V_-)$'], ['R', 'each of the two stage-1 feedback resistors (Ω)'], ['R_G', 'gain-setting resistor (Ω)']],
      },
      {
        type: 'example',
        title: 'Choosing the gain resistor',
        problem: 'An integrated in-amp has $R$ = 25 kΩ inside. What $R_G$ gives a gain of 500? What gain do you get with no $R_G$ at all?',
        steps: [
          '$R_G = 2R/(G - 1) = 50\\text{ kΩ}/499$ ≈ **100.2 Ω** — a 100 Ω, 0.1 % resistor gives $G$ = 501.',
          'With $R_G$ left open no current flows, so each buffer is a follower: $G$ = **1**.',
        ],
        answer: 'About 100 Ω for a gain of 500; gain 1 with $R_G$ open.',
      },
      {
        type: 'text',
        md:
          '## Why the CMRR rises with gain\n\n' +
          'Stage 2 is still a difference amplifier with matched resistors; on its own it might only reach 66 dB with 0.1 % parts. But stage 1 has already multiplied the signal by $G$ without touching the common mode, so the ratio of signal to common mode arriving at stage 2 is $G$ times better. Overall, $CMRR \\approx G \\times CMRR_{stage\\,2}$: 20 dB more for every tenfold increase in gain.',
      },
      {
        type: 'table',
        caption: 'CMRR of a three-op-amp in-amp whose difference stage has one resistor 0.1 % off (stage-2 common-mode gain about 0.0005).',
        head: ['Gain $G$', '1', '10', '100', '1000'],
        rows: [['CMRR', '66 dB', '86 dB', '106 dB', '126 dB']],
      },
      {
        type: 'sim',
        id: 'inamp-bench',
        caption: 'CH1 shows one bridge output: 2.5 V of DC and a volt of hum hide the millivolt signal completely. CH2 shows the in-amp output. Open $R_G$ (gain 1), then make it smaller step by step: the signal grows, the hum does not. Compare 1 % and 0.01 % resistor matching.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'An in-amp follows $G = 1 + 2R/R_G$ with $R$ = 24.7 kΩ. What value of $R_G$ gives a gain of 100?',
          answer: 499,
          calc: '2*24.7e3/(100-1)',
          unit: 'Ω',
          tolerance: 0.02,
          explain: '$R_G = 2R/(G - 1) = 49.4\\text{ kΩ}/99$ = **499 Ω**.',
        },
      },
      {
        type: 'text',
        md:
          'Integrated in-amps contain all three op-amps and laser-trimmed resistors (matched to 0.01 % or better), and bring out only the inputs, the $R_G$ pins, the output and a **REF** pin. Two practical limits remain: the stage-1 outputs carry $V_{cm} \\pm G V_d/2$, which must stay within their swing; and the inputs need a DC path to ground (a floating thermocouple needs a resistor to REF, or the bias currents charge the inputs off to a rail).',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Sensors on people and on line-powered equipment',
        md: 'An in-amp rejects common mode only within its input range, typically a few volts inside the supplies. Sensors attached to line-powered machinery, and any electrode attached to a person (ECG, EEG), must use an **isolation amplifier** or an isolated data-acquisition module rated for the job, never a plain in-amp. Do not connect a grounded oscilloscope’s probe ground lead to a circuit referenced to the AC line.',
      },
      {
        type: 'text',
        md:
          '## Log amplifiers\n\n' +
          'A silicon junction is a natural logarithm machine. Its current grows exponentially with its voltage, $I = I_S e^{V/V_T}$, so its voltage grows with the *logarithm* of its current. Put the junction in an op-amp’s feedback path, with a resistor at the input: the input current $V_{in}/R$ is forced through the junction, and the output is the junction voltage. That is a [[log amplifier]]. (A transistor with its base grounded works better than a plain diode: it follows the exponential law over seven or more decades.)',
      },
      {
        type: 'formula',
        tex: 'V_{out} = -V_T \\ln\\frac{V_{in}}{R I_S} \\quad \\Delta V_{out} = 2.303\\,V_T \\text{ per decade}',
        caption: 'Log amplifier output, and its step for every tenfold change of input (about 59 mV at 25 °C)',
        where: [['V_T', 'thermal voltage $kT/q$, 25.7 mV at 25 °C'], ['R', 'input resistor (Ω)'], ['I_S', 'saturation current of the junction (A), about $10^{-14}$ A for a small transistor'], ['V_{in}', 'input voltage, positive (V)']],
      },
      {
        type: 'sim',
        id: 'log-amp-explorer',
        caption: 'On the logarithmic input axis, the log amp’s output is a straight line: every decade of input moves it by the same 59 mV. Sweep the input over four decades, then raise the temperature to see the whole line shift.',
      },
      {
        type: 'text',
        md:
          'Log amps compress signals that span a huge range: optical power over six decades in a fiber receiver, signal strength in a radio, sound level in decibels. Two log amps and a subtractor give the logarithm of a **ratio**, which is how absorbance and attenuation are measured.\n\n' +
          'The catch is temperature. Both $V_T$ and, much more strongly, $I_S$ change with temperature, so the output drifts by about 2 mV/°C. Practical log amps use a second, matched transistor carrying a reference current: subtracting the two junction voltages cancels $I_S$, and a temperature-dependent resistor corrects the remaining $V_T$ factor.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A log amplifier gives −0.40 V for an input of 10 mV. At the same temperature (about 59 mV per decade), roughly what does it give for 1 V?',
          choices: ['−0.28 V', '−0.46 V', '−0.52 V', '−40 V'],
          answer: 2,
          explain: '1 V is two decades above 10 mV, so the output magnitude grows by 2 × 59 ≈ 118 mV: −0.40 − 0.118 ≈ **−0.52 V**. A hundredfold change of input moves the output by only about a tenth of a volt.',
        },
      },
      {
        type: 'text',
        md:
          '## Antilog amplifiers and multipliers\n\n' +
          'Swap the parts — junction at the input, resistor in the feedback — and the input voltage sets the junction current exponentially: an [[antilog amplifier]] with $V_{out} = -RI_S e^{V_{in}/V_T}$. Every 59 mV more at the input multiplies the output by ten. Exponential converters like this set the pitch in analog music synthesizers (one volt per octave) and give decibel-linear gain controls.\n\n' +
          'Logs turn multiplication into addition: $\\ln x + \\ln y = \\ln xy$. Take the log of two inputs, add them, take the antilog, and you have an [[analog multiplier]]. Integrated multipliers usually work differently, with a **Gilbert cell**: ' + K.lessonLink('differential-amplifier', 'differential pairs') + ' whose tail currents are set by the second input — the gain of a pair is proportional to its tail current, so the output is proportional to the product. A typical multiplier gives $V_{out} = V_xV_y/10\\text{ V}$ and is used for modulators and mixers, power measurement ($V \\times I$), squaring for RMS measurement, and voltage-controlled gain.',
      },
      {
        type: 'text',
        md:
          '## Precision rectifiers\n\n' +
          'An ordinary ' + K.lessonLink('rectifiers', 'diode rectifier') + ' ignores everything below about 0.6 V — useless for a 100 mV audio signal or a sensor output. Put the diode **inside** an op-amp’s feedback loop and the op-amp drives its output as far as needed — 0.6 V higher — to make the output follow the input exactly. The diode drop is divided by the open-loop gain. This is the [[precision rectifier]] or “ideal diode”.',
      },
      { type: 'figure', svg: rectSvg(false), svgNarrow: rectSvg(true), caption: 'A precision half-wave rectifier. While $V_{in}$ is positive the op-amp turns the diode on and $V_{out}$ follows $V_{in}$ exactly; while it is negative the diode is off and $R_L$ holds the output at 0 V. A plain diode would pass nothing from a 0.3 V signal.' },
      {
        type: 'text',
        md:
          'Combining a precision half-wave rectifier with a summing stage that adds twice its output to the inverted input gives a full-wave **absolute-value circuit**: $V_{out} = |V_{in}|$, the heart of AC voltmeters and envelope detectors. One limit: while the diode is off, this simple circuit lets the op-amp output saturate, and recovering from saturation takes time, so it suits audio frequencies rather than megahertz (better circuits add a second diode to keep the loop closed).\n\n' +
          '## Single-supply operation\n\n' +
          'Battery and USB-powered equipment often has only one supply, say +5 V, and ground. An op-amp does not care — it only knows its two supply pins — but the signal must now swing around a point **between** them. The answer is [[single-supply operation]]: bias the non-inverting input at mid-supply, $V_{CC}/2$, and treat that as the circuit’s “ground”.',
      },
      { type: 'figure', svg: singleSvg(), caption: 'An inverting AC amplifier on +5 V. A divider and capacitor hold the + input at 2.5 V; feedback holds the − input there too, so the output rests at 2.5 V and swings about it. $C_{in}$ and $C_{out}$ keep the DC bias away from the source and the load.' },
      {
        type: 'steps',
        title: 'Designing for one supply',
        items: [
          { title: 'Make a mid-supply reference', md: 'Two equal resistors (tens to hundreds of kilohms) from the supply to ground, with a capacitor across the lower one to keep supply noise out. For several stages, buffer it with a spare op-amp.' },
          { title: 'Bias the + input there', md: 'With no signal, the output now rests at 2.5 V — the middle of its range — instead of 0 V.' },
          { title: 'Couple the signal in and out', md: '[[coupling capacitor|Coupling capacitors]] stop the source and the load from disturbing (or seeing) the 2.5 V bias. In the inverting amplifier above, $C_{in}$ also makes the DC gain 1, so offsets are not amplified.' },
          { title: 'Mind the headroom', md: 'A classic op-amp on 5 V might only swing from 1.5 V to 3.5 V. A [[rail-to-rail]] input and output op-amp uses almost the whole 0–5 V.' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'An op-amp audio amplifier on a single +9 V supply has its non-inverting input tied to ground (0 V) instead of to a mid-supply reference. What happens to a sine-wave input?',
          choices: [
            'Only one half of each cycle can appear at the output; the other half is cut off at the 0 V rail',
            'Nothing changes; the op-amp works the same',
            'The gain doubles',
            'The output becomes a square wave at 9 V',
          ],
          answer: 0,
          explain: 'The output can only swing between its rails, 0 V and 9 V. Resting at 0 V it can follow one half-cycle (upward) but not the other — half the signal is clipped. Biasing at 4.5 V lets it swing both ways.',
        },
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Terrell, chapter 11, covers the instrumentation amplifier (11.2), log and antilog amplifiers (11.3–11.4), analog multipliers (11.5) and single-supply design (11.6); the ideal diode and precision rectifiers are in chapter 7 (7.1–7.2) and section 9.4. Grob, section 33-4, shows a three-op-amp instrumentation circuit on a bridge and the precision half-wave rectifier. Floyd, chapter 20, covers instrumentation amplifiers (20-1) and isolation amplifiers (20-2).',
      },
      {
        type: 'keypoints',
        items: [
          'Bridge sensors give millivolts of difference on volts of common mode; an instrumentation amplifier amplifies one and rejects the other without loading the bridge.',
          'Three-op-amp in-amp: two buffers joined by $R_G$, then a unity-gain difference stage. $G = 1 + 2R/R_G$, set by one resistor.',
          'Stage 1 amplifies the difference by $G$ but the common mode by 1, so the in-amp’s CMRR rises about 20 dB per decade of gain.',
          'A log amp (junction in the feedback) gives $V_{out} = -V_T\\ln(V_{in}/RI_S)$: about 59 mV per decade at 25 °C, and strongly temperature-dependent. An antilog amp is the inverse.',
          'Analog multipliers give $V_xV_y/10$ V, from log–add–antilog or from differential pairs (Gilbert cell).',
          'A diode inside an op-amp’s feedback loop rectifies signals of millivolts: the precision rectifier and absolute-value circuit.',
          'On a single supply, bias the signal at mid-supply, couple in and out with capacitors, and prefer rail-to-rail op-amps.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What is the main advantage of a three-op-amp instrumentation amplifier over a single-op-amp difference amplifier for a bridge sensor?',
        choices: [
          'Very high, equal input impedances, gain set by one resistor, and much higher CMRR',
          'It needs no power supply',
          'It has a gain of exactly 1',
          'It converts the bridge output to a digital signal',
        ],
        answer: 0,
        explain: 'The input buffers load the bridge with only op-amp input currents, $R_G$ alone sets the gain, and amplifying before subtracting multiplies the CMRR by the gain.',
      },
      {
        type: 'numeric',
        q: 'An in-amp has $R$ = 20 kΩ and $R_G$ = 400 Ω. What is its gain?',
        answer: 101,
        calc: '1+2*20e3/400',
        tolerance: 0.01,
        explain: '$G = 1 + 2R/R_G = 1 + 40,000/400$ = **101**.',
      },
      {
        type: 'numeric',
        q: 'A quarter bridge with a gauge factor of 2 is excited from 10 V and strained by 200 µε. What is its differential output, in millivolts?',
        answer: 1,
        calc: '10*2*200e-6/4',
        unit: 'mV',
        tolerance: 0.02,
        explain: '$V_d \\approx V_{EX}\\,GF\\,\\varepsilon/4 = 10 × 2 × 200×10^{-6}/4$ = **1 mV**.',
      },
      {
        type: 'tf',
        q: 'In a three-op-amp in-amp, a common-mode input voltage is amplified by the same gain as the differential signal in the first stage.',
        answer: false,
        explain: 'With equal voltages on both inputs, both ends of $R_G$ are at the same voltage and no current flows through it, so each first-stage op-amp is a follower: the common mode passes with a gain of 1.',
      },
      {
        type: 'mcq',
        q: 'The difference stage of an in-amp gives 66 dB of CMRR on its own. Roughly what is the in-amp’s CMRR at a gain of 100?',
        choices: ['66 dB', '86 dB', '106 dB', '166 dB'],
        answer: 2,
        calc: '66+20*log(100)',
        explain: 'CMRR ≈ $G$ × CMRR(stage 2): ×100 adds 40 dB, so about **106 dB**.',
      },
      {
        type: 'numeric',
        q: 'At 25 °C ($V_T$ = 25.7 mV), by how many millivolts does a log amplifier’s output change when its input rises from 1 mV to 1 V?',
        answer: 177.5,
        calc: '25.7e-3*ln(1/1e-3)',
        unit: 'mV',
        tolerance: 0.02,
        explain: 'Three decades × 2.303 × 25.7 mV ≈ 3 × 59.2 = **178 mV** (more negative). Equivalently $V_T\\ln 1000$.',
      },
      {
        type: 'mcq',
        q: 'Why must a practical log amplifier be temperature-compensated?',
        choices: [
          'Both $V_T$ and the junction’s $I_S$ change with temperature, shifting the output',
          'The input resistor melts above 50 °C',
          'Op-amps do not work below 25 °C',
          'Logarithms are only defined at room temperature',
        ],
        answer: 0,
        explain: '$V_T = kT/q$ rises with temperature and $I_S$ roughly doubles every 5 °C, so the junction voltage for a given current falls by about 2 mV/°C. A matched reference transistor cancels $I_S$, and a temperature-sensitive resistor corrects $V_T$.',
      },
      {
        type: 'match',
        q: 'Match each circuit with a typical use.',
        pairs: [
          ['Instrumentation amplifier', 'strain-gauge bridge'],
          ['Log amplifier', 'signals spanning many decades'],
          ['Analog multiplier', 'measuring power, V × I'],
          ['Precision rectifier', 'rectifying a 100 mV signal'],
        ],
        explain: 'In-amps serve bridges, log amps compress huge ranges, multipliers form products such as power, and precision rectifiers handle signals smaller than a diode drop.',
      },
      {
        type: 'mcq',
        q: 'In a single-supply (0 V and +5 V) op-amp amplifier, where should the non-inverting input normally be biased?',
        choices: ['At 0 V', 'At about +2.5 V, mid-supply', 'At +5 V', 'It should be left unconnected'],
        answer: 1,
        explain: 'At mid-supply the output rests in the middle of its range and can swing equally up and down; coupling capacitors keep that DC level away from the source and load.',
      },
      { type: 'gen', exercise: 'inamp-gain' },
    ],
  });
})();
