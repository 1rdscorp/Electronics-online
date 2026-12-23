/* Lesson: The operational amplifier (Analog → Operational amplifiers). */
(function () {
  'use strict';
  const EL = window.EL;
  const F = EL.dcFigs;

  /* Op-amp schematic symbol with its five pins and what it amplifies. */
  function symbolSvg() {
    const b = F.start(640, 286, 'Op-amp symbol: a triangle with the inverting and non-inverting inputs on the left, the output at the tip, and the two supply pins above and below');
    const C = b.C;
    const a = b.opamp(250, 143, { h: 156 });
    b.line(70, a.inv[1], 250, a.inv[1]);
    b.line(70, a.non[1], 250, a.non[1]);
    b.line(a.out[0], a.out[1], 540, a.out[1]);
    b.term(70, a.inv[1]); b.term(70, a.non[1]); b.term(540, a.out[1]);
    b.text(82, a.inv[1] - 12, 'inverting input', { a: 'l', sz: 13.5 });
    b.text(60, a.inv[1] + 5, 'V_−', { a: 'r', b: 1, sz: 15 });
    b.text(82, a.non[1] + 23, 'non-inverting input', { a: 'l', sz: 13.5 });
    b.text(60, a.non[1] + 5, 'V_+', { a: 'r', b: 1, sz: 15 });
    b.arrow(206, a.inv[1] + 9, 206, a.non[1] - 9, { c: C.analog, w: 2, head: 8, both: 1 });
    b.text(196, 139, 'V_d', { a: 'r', b: 1, sz: 15, c: C.analog });
    b.text(196, 157, '= V_+ − V_−', { a: 'r', sz: 13, c: C.analog });
    b.text(540, a.out[1] - 13, 'output', { a: 'r', sz: 13.5 });
    b.text(552, a.out[1] + 5, 'V_{out}', { a: 'l', b: 1, sz: 15, c: C.accent });
    b.text(540, a.out[1] + 24, '= A_{OL} × V_d', { a: 'r', sz: 13, c: C.accent });
    b.line(a.top[0], a.top[1], a.top[0], 36, { c: C.muted });
    b.line(a.bot[0], a.bot[1], a.bot[0], 250, { c: C.muted });
    b.term(a.top[0], 36, { c: C.muted }); b.term(a.bot[0], 250, { c: C.muted });
    b.text(a.top[0] + 14, 41, '+V supply (for example +15 V)', { a: 'l', sz: 13, c: C.muted });
    b.text(a.bot[0] + 14, 255, '−V supply (for example −15 V)', { a: 'l', sz: 13, c: C.muted });
    return b.svg();
  }

  /* Open-loop transfer curve for the example op-amp: A_OL = 200,000, saturating at ±13.5 V on ±15 V rails. */
  function transferSvg() {
    const b = F.start(660, 356, 'Plot of output voltage against differential input for an open-loop gain of 200,000: a steep straight line between minus and plus 67.5 microvolts, flat at minus 13.5 volts to the left and plus 13.5 volts to the right');
    const C = b.C;
    const A = 200000, Vsat = 13.5;
    const vout = (ud) => Math.max(-Vsat, Math.min(Vsat, A * ud * 1e-6));
    const edge = (Vsat / A) * 1e6; // 67.5 µV
    const P = b.plot({ x: 76, y: 30, w: 540, h: 262, x0: -200, x1: 200, y0: -18, y1: 18 });
    b.raw('<rect x="' + P.X(-edge).toFixed(1) + '" y="30" width="' + (P.X(edge) - P.X(-edge)).toFixed(1) + '" height="262" style="fill:' + C.analog + ';opacity:0.13"/>');
    P.yticks([-15, -10, -5, 0, 5, 10, 15], (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' V');
    P.xticks([-200, -100, 0, 100, 200], (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' µV');
    P.axes();
    b.line(P.X(-200), P.Y(0), P.X(200), P.Y(0), { c: C.muted, w: 1.2 });
    b.line(P.X(0), P.Y(-18), P.X(0), P.Y(18), { c: C.muted, w: 1.2 });
    [15, -15].forEach((v) => b.line(P.X(-200), P.Y(v), P.X(200), P.Y(v), { c: C.muted, w: 1.6, dash: '6 5' }));
    P.path([[-200, vout(-200)], [-edge, -Vsat], [edge, Vsat], [200, vout(200)]], { c: C.accent, w: 3 });
    b.text(P.X(-134), P.Y(15) - 7, 'supply rail +15 V', { sz: 13, c: C.muted });
    b.text(P.X(134), P.Y(-15) + 18, 'supply rail −15 V', { sz: 13, c: C.muted });
    b.text(P.X(134), P.Y(Vsat) + 20, 'saturated: +13.5 V', { sz: 13, b: 1, c: C.accent });
    b.text(P.X(-134), P.Y(-Vsat) - 10, 'saturated: −13.5 V', { sz: 13, b: 1, c: C.accent });
    b.text(P.X(-6), P.Y(9.4), 'slope', { a: 'r', sz: 13, c: C.accent });
    b.text(P.X(-6), P.Y(9.4) + 17, '= A_{OL}', { a: 'r', sz: 13, c: C.accent });
    b.text(P.X(8), P.Y(-6.4), 'linear only', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(P.X(8), P.Y(-6.4) + 17, 'within', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(P.X(8), P.Y(-6.4) + 34, '±67.5 µV', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.dot(P.X(25), P.Y(vout(25)), { c: C.accent, r: 5 });
    b.text(P.X(25) + 12, P.Y(5) + 5, '25 µV in, 5 V out', { a: 'l', sz: 13, c: C.ink });
    b.text(76, 18, 'V_{out}', { a: 'l', b: 1, sz: 13.5 });
    b.text(P.X(0), 340, 'differential input V_d = V_+ − V_−', { sz: 13 });
    return b.svg();
  }

  /* The threshold detector of the example: its circuit, and the sensor voltage with the output it produces.
     given: the circuit only, as the problem states it. */
  function comparatorSvg(given) {
    const b = given
      ? F.start(400, 330, 'Comparator circuit: a divider holds the inverting input of an op-amp at 2.5 volts and a sensor drives the non-inverting input')
      : F.start(744, 330, 'Comparator: a divider holds the inverting input at 2.5 volts and a sensor drives the non-inverting input. In the plot the output jumps from minus 13.5 to plus 13.5 volts when the sensor voltage rises through 2.5 volts and back when it falls through it');
    const C = b.C;
    // circuit
    const a = b.opamp(190, 158, { h: 112 });
    const xD = 110;
    b.term(xD, 48);
    b.text(xD + 12, 53, '+15 V', { a: 'l', sz: 13, c: C.muted });
    b.res(xD, 52, xD, a.inv[1], { len: 44 });
    b.res(xD, a.inv[1], xD, 214, { len: 44 });
    b.gnd(xD, 214);
    b.line(xD, a.inv[1], 190, a.inv[1]);
    b.dot(xD, a.inv[1]);
    b.text(xD - 16, 94, '10 kΩ', { a: 'r', sz: 13, c: C.muted });
    b.text(xD - 16, 176, '2 kΩ', { a: 'r', sz: 13, c: C.muted });
    b.text(150, a.inv[1] - 10, '2.5 V', { b: 1, sz: 13.5, c: C.muted });
    b.wire([[190, a.non[1]], [156, a.non[1]], [156, 268], [60, 268]], { c: C.analog });
    b.term(60, 268, { c: C.analog });
    b.text(60, 292, 'sensor', { b: 1, sz: 13.5, c: C.analog });
    b.line(a.out[0], a.out[1], 344, a.out[1], { c: C.accent });
    b.term(344, a.out[1], { c: C.accent });
    b.text(330, a.out[1] - 14, 'V_{out}', { b: 1, sz: 15, c: C.accent });
    b.line(a.top[0], a.top[1], a.top[0], 92, { c: C.muted });
    b.line(a.bot[0], a.bot[1], a.bot[0], 224, { c: C.muted });
    b.text(a.top[0] + 8, 96, '+15 V', { a: 'l', sz: 12.5, c: C.muted });
    b.text(a.bot[0] + 8, 230, '−15 V', { a: 'l', sz: 12.5, c: C.muted });
    if (given) return b.svg();
    // waveforms, computed: the output is at +Vsat whenever the sensor is above the 2.5 V reference
    const sensor = (t) => 2.5 - 0.3 * Math.cos(2 * Math.PI * t);
    const P1 = b.plot({ x: 452, y: 40, w: 262, h: 100, x0: 0, x1: 1, y0: 2.1, y1: 2.9 });
    const P2 = b.plot({ x: 452, y: 176, w: 262, h: 110, x0: 0, x1: 1, y0: -18, y1: 18 });
    P1.yticks([2.2, 2.5, 2.8], (v) => v.toFixed(1) + ' V');
    P2.yticks([-13.5, 0, 13.5], (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' V');
    P1.axes(); P2.axes();
    [0.25, 0.75].forEach((t) => b.line(P1.X(t), 40, P1.X(t), 286, { c: C.muted, w: 1.2, dash: '3 4' }));
    b.line(P1.X(0), P1.Y(2.5), P1.X(1), P1.Y(2.5), { c: C.muted, w: 1.6, dash: '6 5' });
    P1.curve(sensor, 0, 1, { c: C.analog, w: 2.6 });
    P2.path([[0, -13.5], [0.25, -13.5], [0.25, 13.5], [0.75, 13.5], [0.75, -13.5], [1, -13.5]], { c: C.accent, w: 2.6 });
    b.text(452, 28, 'sensor voltage (+ input)', { a: 'l', b: 1, sz: 13, c: C.analog });
    b.text(P1.X(1), P1.Y(2.5) - 7, 'reference', { a: 'r', sz: 12.5, c: C.muted });
    b.text(452, 166, 'output', { a: 'l', b: 1, sz: 13, c: C.accent });
    b.arrow(560, 308, 610, 308, { c: C.muted, w: 1.6, head: 7 });
    b.text(552, 312, 'time', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* What a real op-amp looks like from outside: input resistance, a controlled source, output resistance. */
  function modelSvg() {
    const b = F.start(640, 326, 'Model of an op-amp inside its triangle: an input resistance of about 2 megohms between the two inputs, and a source of A O L times V d that drives the output through an output resistance of about 75 ohms');
    const C = b.C;
    const x = 150, y = 163, h = 284, w = 340;
    b.raw('<polygon points="' + x + ',' + (y - h / 2) + ' ' + x + ',' + (y + h / 2) + ' ' + (x + w) + ',' + y + '" style="fill:' + C.panel + ';stroke:' + C.ink + ';stroke-width:2.2;stroke-linejoin:round"/>');
    const yi = y - 76, yn = y + 76, xr = 216;
    b.text(x + 14, yi - 12, '−', { b: 1, sz: 19 });
    b.text(x + 14, yn + 26, '+', { b: 1, sz: 17 });
    b.wire([[56, yi], [xr, yi]]);
    b.wire([[56, yn], [xr, yn]]);
    b.res(xr, yi, xr, yn, { len: 54, c: C.analog, w: 2.4 });
    b.term(56, yi); b.term(56, yn);
    b.text(46, yi + 5, 'V_−', { a: 'r', b: 1, sz: 15 });
    b.text(46, yn + 5, 'V_+', { a: 'r', b: 1, sz: 15 });
    b.arrow(100, yi + 10, 100, yn - 10, { c: C.analog, w: 2, head: 8, both: 1 });
    b.text(110, y + 5, 'V_d', { a: 'l', b: 1, sz: 15, c: C.analog });
    b.text(xr - 14, y - 3, 'R_{in}', { a: 'r', b: 1, sz: 15, c: C.analog });
    b.text(xr - 14, y + 15, '2 MΩ', { a: 'r', sz: 13, c: C.muted });
    // controlled source: a diamond, + toward the output
    const cx = 298, d = 23;
    b.raw('<polygon points="' + (cx - d) + ',' + y + ' ' + cx + ',' + (y - d) + ' ' + (cx + d) + ',' + y + ' ' + cx + ',' + (y + d) + '" style="fill:' + C.bg + ';stroke:' + C.accent + ';stroke-width:2.2;stroke-linejoin:round"/>');
    b.text(cx + 10, y + 5, '+', { b: 1, sz: 14, c: C.accent });
    b.text(cx - 10, y + 5, '−', { b: 1, sz: 14, c: C.accent });
    b.wire([[cx - d, y], [cx - d - 16, y], [cx - d - 16, y + 22]]);
    b.gnd(cx - d - 16, y + 22);
    b.text(cx + 6, y - d - 12, 'A_{OL} × V_d', { b: 1, sz: 14, c: C.accent });
    const xo = cx + d + 48;
    b.res(cx + d, y, xo + 40, y, { len: 48, c: C.field, w: 2.4 });
    b.line(xo + 40, y, x + w, y);
    b.text(xo, y - 16, 'R_{out}', { b: 1, sz: 15, c: C.field });
    b.text(xo, y + 27, '75 Ω', { sz: 13, c: C.muted });
    b.line(x + w, y, 566, y);
    b.term(566, y);
    b.text(566, y - 14, 'V_{out}', { b: 1, sz: 15 });
    return b.svg();
  }

  /* The feedback loop of the example as a block diagram, with the voltages it settles at.
     given: the same loop without those voltages. */
  function feedbackSvg(given) {
    const b = F.start(724, 262, given
      ? 'Block diagram of negative feedback: the fed-back voltage is subtracted from the input, the op-amp multiplies the difference V d by 200,000, and the feedback block returns half of the output'
      : 'Block diagram of negative feedback: the input of 3.00003 volts minus the fed-back 3.00000 volts leaves 30 microvolts, the amplifier multiplies it by 200,000 to give 6 volts, and the feedback block returns half of the output');
    const C = b.C;
    const y = 96, yf = 196, xs = 206, xb = 320, xn = 592;
    b.term(36, y);
    b.arrow(41, y, xs - 18, y, { head: 9 });
    b.raw('<circle cx="' + xs + '" cy="' + y + '" r="17" style="fill:' + C.bg + ';stroke:' + C.ink + ';stroke-width:2.2"/>');
    b.text(xs - 26, y - 8, '+', { b: 1, sz: 15, c: C.pos });
    b.text(xs + 14, y + 36, '−', { b: 1, sz: 16, c: C.neg });
    b.arrow(xs + 17, y, xb - 1, y, { head: 9 });
    b.box(xb, y - 34, 150, 68, { c: C.ink, w: 2.2, fill: C.panel, r: 8 });
    b.text(xb + 75, y - 4, 'op-amp', { sz: 13, c: C.muted });
    b.text(xb + 75, y + 16, 'A_{OL} = 200,000', { b: 1, sz: 14 });
    b.arrow(xb + 150, y, 682, y, { head: 9 });
    b.term(690, y);
    b.dot(xn, y);
    b.wire([[xn, y], [xn, yf]], { c: C.accent });
    b.arrow(xn, yf, xb + 151, yf, { c: C.accent, head: 9 });
    b.box(xb, yf - 26, 150, 52, { c: C.accent, w: 2.2, fill: C.bg, r: 8 });
    b.text(xb + 75, yf - 3, 'feedback', { sz: 13, c: C.muted });
    b.text(xb + 75, yf + 15, 'β = 0.5', { b: 1, sz: 14, c: C.accent });
    b.wire([[xb, yf], [xs, yf]], { c: C.accent });
    b.arrow(xs, yf, xs, y + 18, { c: C.accent, head: 9 });
    b.text(112, y - 30, 'V_{in}', { b: 1, sz: 15 });
    if (!given) b.text(112, y - 12, '3.00003 V', { sz: 13.5, c: C.muted });
    b.text((xs + xb) / 2 + 8, y - 30, 'V_d', { b: 1, sz: 15, c: C.analog });
    if (!given) b.text((xs + xb) / 2 + 8, y - 12, '30 µV', { sz: 13.5, b: 1, c: C.analog });
    b.text(640, y - 30, 'V_{out}', { b: 1, sz: 15 });
    if (!given) b.text(640, y - 12, '6 V', { sz: 13.5, c: C.muted });
    b.text((xs + xb) / 2 + 4, yf - 12, 'β × V_{out}', { b: 1, sz: 14, c: C.accent });
    if (!given) b.text((xs + xb) / 2 + 4, yf + 22, '3.00000 V', { sz: 13.5, c: C.muted });
    b.text(xs - 26, y + 62, 'to the', { a: 'r', sz: 12.5, c: C.muted });
    b.text(xs - 26, y + 78, '− input', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  }

  EL.lesson({
    id: 'op-amp-basics',
    subcategory: 'op-amps',
    title: 'The operational amplifier',
    summary: 'A chip that amplifies the difference between two voltages by about a hundred thousand — and how feedback tames it.',
    level: 'beginner',
    minutes: 35,
    objectives: [
      'Identify the pins of the op-amp symbol and describe what the device amplifies',
      'Calculate the open-loop output and recognize when it saturates at the rails',
      'Use an op-amp without feedback as a comparator',
      'List the ideal op-amp assumptions and compare them with a real general-purpose op-amp',
      'Explain why negative feedback is used and what the virtual short means',
    ],
    references: [
      { book: 'grob', where: 'Chapter 33, Operational Amplifiers (sections 33-1 to 33-3)' },
      { book: 'floyd', where: 'Chapter 18, The Operational Amplifier (sections 18-1 to 18-4); Chapter 19, section 19-1 Comparators' },
      { book: 'terrell', where: 'Chapter 1, Overview, ideal and practical op amps (1.1–1.4); Chapter 3, Voltage Comparators (3.1–3.2)' },
      { book: 'scherz', where: 'Chapter 8, Operational Amplifiers (8.1 Operational Amplifier Water Analogy to 8.4 Negative Feedback)' },
    ],
    tags: ['op-amp', 'open-loop gain', 'comparator', 'negative feedback', 'virtual short'],
    blocks: [
      { type: 'text', md:
        'An [[operational amplifier]] (op-amp) is a complete amplifier — a few dozen transistors — packed into one small chip. It does one job: it looks at **two** input voltages and amplifies the **difference** between them, enormously.\n\n' +
        'Picture an extremely eager assistant watching two needles. If the “+” needle is higher than the “−” needle by even a few millionths of a volt, the assistant shoves the output up as hard as possible. If the “−” needle is higher, the output gets shoved down. On its own, that is almost too sensitive to be useful. With a little **feedback**, it becomes the most versatile building block in analog electronics.' },
      { type: 'figure', svg: symbolSvg(),
        caption: 'The op-amp symbol. The supply pins are often left off schematics, but they are always there — and they limit how far the output can swing.' },
      { type: 'text', md:
        '## Pins and what it amplifies\n\n' +
        '* **Inverting input (−)** — a rise here pushes the output **down**.\n' +
        '* **Non-inverting input (+)** — a rise here pushes the output **up**.\n' +
        '* **Output** — measured from ground (the midpoint of a split supply such as ±15 V).\n' +
        '* **Supply pins** +V and −V — the [[supply rails]]. Many op-amps have no ground pin at all.\n\n' +
        'The input stage is a differential amplifier, so the op-amp responds only to the [[differential input voltage]] $V_d$. The multiplication factor with nothing connected around it is the [[open-loop gain]] $A_{OL}$.' },
      { type: 'formula', tex: 'V_{out} = A_{OL} \\, (V_+ - V_-) = A_{OL} \\, V_d', caption: 'The op-amp equation (valid while the output is inside the rails).',
        where: [['V_{out}', 'output voltage relative to ground, V'], ['A_{OL}', 'open-loop voltage gain, typically $10^5$ to $10^6$ (no unit)'], ['V_+, V_-', 'voltages at the non-inverting and inverting inputs, V'], ['V_d', 'differential input voltage, V']] },

      { type: 'text', md:
        '## Huge gain, limited swing\n\n' +
        'A general-purpose op-amp of the classic 741 type has an open-loop gain of around **200,000**. Newer parts often exceed a million. But the output is made by transistors running from the supply, so it can never go beyond the rails. A typical op-amp gets to within about 1–2 V of each rail; “rail-to-rail” types get within a few tens of millivolts. Push further and the output stops at $\\pm V_{sat}$ — it [[op-amp saturation|saturates]].' },
      { type: 'example', title: 'How big a difference is “too big”?',
        problem: 'An op-amp with $A_{OL}$ = 200,000 runs from ±15 V and saturates at ±13.5 V. (a) What is $V_{out}$ for $V_d$ = 25 µV? (b) What is the largest $V_d$ it can amplify without saturating?',
        steps: [
          '(a) $V_{out}$ = 200,000 × 25 µV = **5 V** — inside the rails, so this is the real output.',
          '(b) Saturation starts when $A_{OL}V_d$ = 13.5 V: $V_d$ = 13.5 V / 200,000 = **67.5 µV**.',
          'So the whole linear range of the input is about ±70 µV. Any difference bigger than that — less than the noise on a typical wire — slams the output into a rail.',
        ],
        answer: '(a) 5 V; (b) about 67.5 µV.',
        solved: { svg: transferSvg(),
          caption: 'The op-amp of the example as a graph: output against input difference. Inside the narrow shaded window the output is 200,000 times $V_d$. Outside it the output is stuck about 1.5 V inside a supply rail, however large the difference becomes.' } },
      { type: 'sim', id: 'op-amp-inside', params: { mode: 'open', amp: 1 }, title: 'An op-amp with no feedback',
        caption: 'A slow ±1 mV wave on the + input, the − input held at 0 V. The top trace zooms into the input difference; the shaded band is the tiny linear window. The output spends almost all its time stuck at a rail.' },
      { type: 'check', question: { type: 'numeric',
        q: 'An op-amp with $A_{OL}$ = 100,000 and ±12 V supplies has $V_+$ = 2.00004 V and $V_-$ = 2.00000 V. What is the output voltage?',
        answer: 4, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '2.00004-2', label: '$V_d$', unit: 'V' }, { expr: '100e3*Ans', label: '$V_{out}$' }],
        explain: '$V_d$ = 40 µV, so $V_{out}$ = 100,000 × 40 µV = **4 V**, which is inside the rails. Notice that the 2 V common to both inputs does not matter — only the difference is amplified.' } },

      { type: 'text', md:
        '## Using it with no feedback: the comparator\n\n' +
        'Because any real difference saturates the output, an op-amp with no feedback is effectively a **switch** that tells you which input is higher. That is a [[comparator]]:\n\n' +
        '* $V_+ > V_-$ → output at $+V_{sat}$\n' +
        '* $V_+ < V_-$ → output at $-V_{sat}$\n\n' +
        'Ground the − input and you get a **zero-crossing detector**: a sine wave on the + input becomes a square wave at the output. Put a reference voltage (from a [[voltage divider]], say) on the − input and the output tells you whether a sensor voltage is above or below the threshold. (Purpose-built comparator chips, and the hysteresis that stops a noisy input from making the output chatter, are the subject of [Comparators and Schmitt triggers](#lesson-comparators).)' },
      { type: 'example', title: 'A threshold detector',
        problem: 'A divider puts 2.5 V on the − input of an op-amp powered from ±15 V ($V_{sat}$ ≈ ±13.5 V). A temperature sensor drives the + input. What is the output when the sensor gives 2.6 V? And 2.4 V?',
        steps: [
          'At 2.6 V: $V_d$ = +0.1 V. Times 200,000 that would be 20,000 V, so the output saturates **high: about +13.5 V**.',
          'At 2.4 V: $V_d$ = −0.1 V, so the output saturates **low: about −13.5 V**.',
          'The output flips as the sensor crosses 2.5 V — a two-state signal you could use to switch on a fan.',
        ],
        answer: '+13.5 V at 2.6 V; −13.5 V at 2.4 V.',
        figure: { svg: comparatorSvg(true), caption: 'The threshold detector: the divider holds the − input at 2.5 V and the sensor drives the + input.' },
        solved: { svg: comparatorSvg(),
          caption: 'The threshold detector at work. The divider holds the − input at 2.5 V. While the sensor voltage is below that, the output sits at the negative limit; the moment it rises above, the output jumps to the positive limit, and it jumps back when the sensor falls below 2.5 V again.' } },

      { type: 'text', md:
        '## The ideal op-amp\n\n' +
        'Real op-amps are so good that, for designing circuits, we can pretend they are perfect. The ideal model keeps the math simple and is usually accurate to well under 1 %.' },
      { type: 'table', caption: 'Ideal assumptions compared with a classic general-purpose op-amp (741 type). Modern parts are often much better.',
        head: ['Property', 'Ideal op-amp', 'Typical real op-amp'],
        rows: [
          ['Open-loop gain $A_{OL}$', 'infinite', '≈ 200,000'],
          ['Input resistance', 'infinite (no input current)', '≈ 2 MΩ (FET-input types: 10¹² Ω)'],
          ['Output resistance', 'zero', '≈ 75 Ω (much lower with feedback)'],
          ['Bandwidth', 'infinite', 'gain falls with frequency; ≈ 1 MHz at gain 1'],
          ['Output with $V_+ = V_-$', '0 V', 'a few mV × gain (input offset)'],
          ['Output swing', 'up to the rails', 'about 1–2 V inside the rails'],
        ] },
      { type: 'figure', svg: modelSvg(),
        caption: 'Where the numbers in the table sit. The source sees $R_{in}$ between the two inputs; the load is driven by a source of $A_{OL}V_d$ through $R_{out}$. The ideal op-amp is this picture with $R_{in}$ infinite (no input current), $R_{out}$ zero and $A_{OL}$ infinite.' },

      { type: 'text', md:
        '## Why negative feedback?\n\n' +
        'A gain of 200,000 sounds great, but it is useless as it stands: the linear range is microvolts wide, and $A_{OL}$ itself varies widely from one chip to the next and with temperature. Nobody can build a reliable “×10” amplifier out of that directly.\n\n' +
        'The fix is [[negative feedback]]: connect a fraction $\\beta$ of the output back to the **inverting** input. Now the circuit corrects itself. If the output is too high, the − input rises, $V_d$ shrinks and the output comes down; if it is too low, the opposite happens. It settles where the output is just right to make $V_d$ tiny. The result is a **closed-loop gain** that depends almost only on $\\beta$ — that is, on resistors.' },
      { type: 'formula', tex: 'A_{CL} = \\frac{A_{OL}}{1 + A_{OL}\\,\\beta} \\approx \\frac{1}{\\beta}', caption: 'Closed-loop gain with negative feedback; the approximation holds because $A_{OL}\\beta$ ≫ 1.',
        where: [['A_{CL}', 'closed-loop gain of the whole circuit'], ['A_{OL}', 'open-loop gain of the op-amp'], ['\\beta', 'fraction of the output fed back to the − input']] },
      { type: 'example', title: 'Feedback makes the gain dependable',
        problem: 'Half the output is fed back ($\\beta$ = 0.5). Find the closed-loop gain for $A_{OL}$ = 200,000 and for a weaker chip with $A_{OL}$ = 100,000. What is $V_d$ when the output is 6 V?',
        steps: [
          '$A_{OL}$ = 200,000: $A_{CL}$ = 200,000 / (1 + 100,000) = **1.99998**.',
          '$A_{OL}$ = 100,000: $A_{CL}$ = 100,000 / (1 + 50,000) = **1.99996**.',
          'The op-amp’s gain halved, yet the circuit’s gain changed by 0.001 %. Both are “2” for any practical purpose — set by the feedback fraction alone.',
          'With $V_{out}$ = 6 V: $V_d = V_{out}/A_{OL}$ = 6 / 200,000 = **30 µV**. The two inputs are within 30 millionths of a volt of each other.',
        ],
        answer: '$A_{CL}$ ≈ 2 in both cases; $V_d$ = 30 µV.',
        figure: { svg: feedbackSvg(true), caption: 'The loop of the example: the op-amp amplifies only the difference between the input and the half of the output that comes back.' },
        solved: { svg: feedbackSvg(),
          caption: 'The loop of the example at rest. Half of the 6 V output comes back and is subtracted from the input; only 30 µV is left over, and 30 µV × 200,000 is exactly the 6 V that keeps it so. The input and the fed-back voltage differ only in the fifth decimal place: that is the virtual short.' } },
      { type: 'sim', id: 'op-amp-inside', params: { mode: 'feedback', gain: 2 }, title: 'Closing the loop',
        caption: 'Now the output is fed back to the − input. Watch the error being corrected after each input step: the output settles at gain × input and the input difference shrinks to microvolts.' },
      { type: 'callout', kind: 'key', title: 'The two golden rules (ideal op-amp with negative feedback)', md:
        '1. **No current flows into either input.**\n' +
        '2. **The output does whatever it takes to make $V_-$ equal to $V_+$.**\n\n' +
        'Rule 2 is the [[virtual short]]: the inputs sit at the same voltage *as if* shorted, yet no current flows between them. It holds only while the output is **not saturated** — once the output hits a rail, it can do no more and the inputs can differ.' },
      { type: 'check', question: { type: 'mcq',
        q: 'To get **negative** feedback, the fraction of the output must be returned to which input?',
        choices: ['The non-inverting (+) input', 'The inverting (−) input', 'Either input — it makes no difference', 'Neither; it goes to the supply pin'], answer: 1,
        explain: 'Feeding back to the − input opposes the change that caused it, so errors are corrected. Feeding back to the + input reinforces the change — positive feedback — which drives the output to a rail (useful for Schmitt triggers and oscillators, not amplifiers).' } },

      { type: 'keypoints', items: [
        'An op-amp amplifies the difference $V_d = V_+ - V_-$ by its open-loop gain $A_{OL}$, typically 10⁵ or more.',
        'The output cannot pass the rails: it saturates at about $\\pm V_{sat}$, 1–2 V inside the supply.',
        'Without feedback the linear input range is only tens of microvolts, so it acts as a comparator.',
        'Ideal model: infinite gain and input resistance, zero output resistance, no input current.',
        'Negative feedback (output to the − input) gives a stable gain $\\approx 1/\\beta$ set by resistors.',
        'Virtual short: with negative feedback and no saturation, $V_- \\approx V_+$ and no input current flows.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'What does an op-amp amplify?',
        choices: ['The voltage on its + input', 'The voltage on its − input', 'The difference between its + and − inputs', 'The sum of its two inputs'], answer: 2,
        explain: '$V_{out} = A_{OL}(V_+ - V_-)$. Any voltage common to both inputs is (ideally) ignored.' },
      { type: 'numeric', q: 'An op-amp has $A_{OL}$ = 150,000 and the output is not saturated. If $V_{out}$ = 9 V, what is $V_d$?',
        answer: 0.00006, unit: 'V', tolerance: 0.02,
        calc: '9/150e3',
        explain: '$V_d = V_{out}/A_{OL}$ = 9 / 150,000 = **60 µV**.' },
      { type: 'numeric', q: 'An op-amp with no feedback, $A_{OL}$ = 200,000, ±9 V supplies ($V_{sat}$ ≈ ±7.5 V), has 1 mV more on its − input than on its + input. What is the output voltage?',
        answer: -7.5, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '200e3*-1e-3', label: 'Ideal output $A_{OL}V_d$', unit: 'V' }, { run: 'max(Ans, -7.5)', label: 'It cannot pass the −7.5 V rail: the larger of the two' }],
        explain: 'Ideal output = 200,000 × (−1 mV) = −200 V, far beyond the rail. The output saturates at **−7.5 V**.' },
      { type: 'tf', q: 'An op-amp used as a comparator has negative feedback from its output to its − input.',
        answer: false, explain: 'A basic comparator uses **no** feedback (open loop): the huge gain drives the output to one rail or the other.' },
      { type: 'multi', q: 'Which of these are assumptions of the **ideal** op-amp? (Select all that apply.)',
        choices: ['Infinite open-loop gain', 'Zero current into the inputs', 'Zero output resistance', 'Output can exceed the supply voltage', 'Infinite bandwidth'],
        answer: [0, 1, 2, 4], explain: 'Even an ideal op-amp cannot produce more voltage than its supply provides — it has no energy source beyond the rails.' },
      { type: 'match', q: 'Match each term with its meaning.',
        pairs: [['Open-loop gain', 'gain with no feedback connected'], ['Saturation', 'output stuck near a supply rail'], ['Virtual short', 'feedback holds both inputs at the same voltage'], ['Comparator', 'output shows which input is higher']],
        explain: 'These four ideas describe almost everything an op-amp does in simple circuits.' },
      { type: 'order', q: 'The output of an op-amp with negative feedback is momentarily too high. Put the self-correction in order.',
        items: ['The output is above its correct value', 'More voltage is fed back, so the − input rises', 'The difference V₊ − V₋ becomes smaller (or negative)', 'The output is driven back down', 'The circuit settles where V₊ ≈ V₋'],
        explain: 'Negative feedback always opposes the change, so the loop settles at the balance point — the virtual short.' },
      { type: 'numeric', q: 'An op-amp with $A_{OL}$ = 100,000 has a feedback fraction $\\beta$ = 0.1. What is the closed-loop gain (to 3 significant figures)?',
        answer: 9.999, tolerance: 0.005,
        calc: '100e3/(1+100e3*0.1)',
        explain: '$A_{CL}$ = 100,000 / (1 + 10,000) = 9.999, which is **10.0** to three significant figures — just what 1/β = 10 predicts.' },
      { type: 'gen', exercise: 'open-loop-output' },
    ],
  });
})();
