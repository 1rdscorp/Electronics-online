/* Lesson: Digital-to-analog converters (Analog → Data conversion & measurement). */
(function () {
  'use strict';
  const EL = window.EL;
  const S = EL.ac2Svg;
  const X = EL.convKit.svg;
  const c = S.c;

  /* Four-bit binary-weighted DAC: bit switches, weighted resistors, summing amplifier. */
  function weightedSvg() {
    let s = '';
    const rail = 50, bus = 300, ys = [56, 104, 152, 200];
    const names = [['b', '3'], ['b', '2'], ['b', '1'], ['b', '0']];
    const rs = ['R', '2R', '4R', '8R'];
    const cur = ['I', 'I/2', 'I/4', 'I/8'];
    s += S.line(rail, 30, rail, ys[3], c.warn, 2.4);
    s += X.term(rail, 26) + S.t(rail - 6, 18, S.sub('V', 'ref'), c.warn, 'middle', 13, 700);
    ys.forEach((y, i) => {
      s += S.dot(rail, y, c.wire, 3.2);
      s += S.line(rail, y, 82, y);
      s += S.rect(82, y - 13, 46, 26, c.ink, 'var(--c-panel)', 5, 1.6);
      s += S.t(105, y + 5, S.sub(names[i][0], names[i][1]), c.accent, 'middle', 13, 700);
      s += S.line(105, y + 13, 105, y + 18) + S.line(97, y + 18, 113, y + 18) + S.line(100, y + 21.5, 110, y + 21.5) + S.line(103, y + 25, 107, y + 25);
      s += S.line(128, y, 156, y);
      s += S.res(156, y, 246, y, c.analog);
      s += S.t(201, y - 12, rs[i], c.ink, 'middle', 12.5, 700);
      s += S.line(246, y, bus, y);
      s += S.dot(bus, y, c.wire, 3.2);
      s += S.arrow(256, y + 9, 286, y + 9, c.accent, 1.6, 7) + S.t(271, y + 22, cur[i], c.accent, 'middle', 10.5, 600);
    });
    s += S.line(bus, ys[0], bus, ys[3]);
    // op-amp: − input on the bus top
    const oa = X.opamp(340, ys[0] + 16, 70, 64);
    s += S.line(bus, ys[0], 340, ys[0]);
    s += oa.svg;
    s += S.line(340, oa.inP[1], 326, oa.inP[1]) + S.line(326, oa.inP[1], 326, oa.inP[1] + 10) + X.ground(326, oa.inP[1] + 10);
    // feedback
    const yf = 20;
    s += S.line(320, ys[0], 320, yf) + S.line(320, yf, 352, yf) + S.res(352, yf, 412, yf, c.analog) + S.line(412, yf, 432, yf) + S.line(432, yf, 432, oa.out[1]);
    s += S.t(382, yf - 9, S.sub('R', 'f'), c.ink, 'middle', 12.5, 700);
    s += S.dot(320, ys[0], c.wire, 3.2);
    s += S.line(oa.out[0], oa.out[1], 470, oa.out[1]) + S.dot(432, oa.out[1], c.wire, 3.2) + X.term(474, oa.out[1]);
    s += S.t(474, oa.out[1] + 24, S.sub('V', 'out'), c.analog, 'middle', 13, 700);
    s += S.t(bus + 8, ys[3] + 30, 'virtual ground: 0 V', c.muted, 'start', 11.5, 600);
    s += S.t(105, 236, 'switch: 1 → V', c.muted, 'middle', 11, 600).replace('V</text>', 'V<tspan dy="3" style="font-size:0.78em">ref</tspan><tspan dy="-3">, 0 → ground</tspan></text>');
    return S.svg(500, 250, 'Four-bit binary-weighted DAC: each bit switch connects V-ref or ground to a resistor of R, 2R, 4R or 8R; the resistors meet at the virtual ground of an inverting summing amplifier with feedback resistor R-f', s);
  }

  /* PWM as a DAC: a pulse train and the RC-filtered average with its ripple. */
  function pwmSvg() {
    let s = '';
    const x0 = 40, w = 440, yHi = 30, yLo = 120, D = 0.3, cycles = 5, P = w / cycles;
    let d = 'M' + x0 + ' ' + yLo;
    for (let k = 0; k < cycles; k++) {
      const xa = x0 + k * P;
      d += ' L' + xa + ' ' + yHi + ' L' + (xa + D * P) + ' ' + yHi + ' L' + (xa + D * P) + ' ' + yLo + ' L' + (xa + P) + ' ' + yLo;
    }
    s += S.line(x0, yLo, x0 + w, yLo, c.line, 1.2);
    s += S.path(d, c.accent, 2);
    // RC response: start from the average so it shows the steady ripple
    const tau = P * 1.6;
    const pts = [];
    let v = D;
    for (let i = 0; i <= 600; i++) {
      const x = (i / 600) * w;
      const ph = (x % P) / P;
      const target = ph < D ? 1 : 0;
      if (i > 0) v += (target - v) * (w / 600 / tau);
      pts.push([x0 + x, yLo - v * (yLo - yHi)]);
    }
    s += S.poly(pts, c.analog, 2.6);
    const yAvg = yLo - D * (yLo - yHi);
    s += S.line(x0, yAvg, x0 + w, yAvg, c.good, 1.4, '6 4');
    s += S.t(x0 - 6, yHi + 4, S.sub('V', 'H'), c.muted, 'end', 12, 700) + S.t(x0 - 6, yLo + 4, '0', c.muted, 'end', 12, 700);
    s += S.t(x0 + w, yAvg - 18, 'average = D × V', c.good, 'end', 12, 700).replace('V</text>', 'V<tspan dy="3" style="font-size:0.78em">H</tspan></text>');
    s += S.line(x0, 140, x0 + D * P, 140, c.muted, 1.2) + S.line(x0, 135, x0, 145, c.muted, 1.2) + S.line(x0 + D * P, 135, x0 + D * P, 145, c.muted, 1.2);
    s += S.t(x0 + (D * P) / 2, 158, 'on', c.muted, 'middle', 11, 600);
    s += S.line(x0, 166, x0 + P, 166, c.muted, 1.2) + S.line(x0 + P, 161, x0 + P, 171, c.muted, 1.2) + S.line(x0, 161, x0, 171, c.muted, 1.2);
    s += S.t(x0 + P / 2, 182, 'period T', c.muted, 'middle', 11, 600);
    s += S.t(x0 + P * 2.3, 158, 'PWM pulses (D = 30 %)', c.accent, 'start', 12, 700);
    s += S.t(x0 + P * 2.3, 178, 'after an RC low-pass filter', c.analog, 'start', 12, 700);
    return S.svg(500, 192, 'PWM waveform with 30 percent duty cycle and the RC-filtered output, a small ripple around the average D times V-high', s);
  }

  EL.lesson({
    id: 'dac',
    subcategory: 'conversion',
    title: 'Digital-to-analog converters',
    summary: 'How a binary number becomes a voltage: weighted currents, the R-2R ladder, the staircase it makes, and what spoils it.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Calculate the step size (LSB) and output voltage of an n-bit DAC for any code',
      'Explain how a binary-weighted DAC and an R-2R ladder DAC use a summing amplifier, and why the ladder wins',
      'Read offset, gain, INL and DNL errors, monotonicity, settling time and glitches from a transfer curve',
      'Describe how a smoothing filter reconstructs a waveform from the staircase, and when PWM is a good enough DAC',
    ],
    references: [
      { book: 'terrell', where: 'Chapter 8, Digital-to-analog and analog-to-digital conversion (sections 8.1–8.3)' },
      { book: 'floyd', where: 'Chapter 19, section 19-2 Summing Amplifiers (the scaling adder as a digital-to-analog converter)' },
      { book: 'maini', where: 'Chapter 12, sections 12.1 Digital-to-Analogue Converters (12.1.2 Binary Ladder Network), 12.2 D/A Converter Specifications, 12.3 Types of D/A Converter (12.3.1 Multiplying, 12.3.2 Bipolar-Output), 12.4 Modes of Operation (12.4.1 Current Steering, 12.4.2 Voltage Switching), 12.5 BCD-Input D/A Converter, 12.6 Integrated Circuit D/A Converters and 12.7 D/A Converter Applications' },
      { book: 'kleitz', where: 'Chapter 15, sections 15-3 Binary-Weighted D/A Converters, 15-4 R/2R Ladder D/A Converters, 15-5 Integrated-Circuit D/A Converters and 15-6 Integrated-Circuit Data Converter Specifications' },
      { book: 'sarkar', where: 'Chapter 6, sections 6.2 Digital to Analog Converter, 6.3 DAC 0808/1408 and 6.9 Specifications of D/A Converter' },
    ],
    tags: ['DAC', 'R-2R ladder', 'binary-weighted', 'LSB', 'resolution', 'INL', 'DNL', 'monotonic', 'settling time', 'PWM'],
    blocks: [
      { type: 'text', md:
        'The world you measure and control is **analog**: sound pressure, temperature, the speed of a motor. A processor only handles **numbers**. So every digital system that touches the real world needs two translators: an [[analog-to-digital converter]] that turns voltages into numbers (the next lesson, [ADCs](#lesson-adc)), and a [[digital-to-analog converter]] that turns numbers back into voltages.\n\n' +
        'A DAC is in your headphones (an audio stream of numbers becomes a wiggling voltage), in a bench signal generator, in the brightness control of a display, and — as you will see next lesson — inside many ADCs.\n\n' +
        'The idea is simple. A [binary number](#lesson-binary-numbers) is a sum of weights: $1011_2 = 8 + 2 + 1$. A DAC makes one **current or voltage per bit**, weighted 8 : 4 : 2 : 1, switches on the ones whose bit is 1, and adds them up. The rest of this lesson is about doing that precisely and quickly.' },

      { type: 'text', md:
        '## Steps, resolution and full scale\n\n' +
        'An $n$-bit DAC has $2^n$ codes, from 0 to $2^n - 1$. Each code gives one output voltage, so the output can only take $2^n$ values: it moves in a **staircase**. The height of one stair is the [[step size]], the voltage worth one [[Least significant bit|LSB]]. It is set by the [[reference voltage]] $V_{ref}$, the voltage that the converter divides into equal steps.' },
      { type: 'formula', tex: '\\text{LSB} = \\frac{V_{ref}}{2^n} \\quad V_{out} = \\text{code} \\times \\text{LSB}', caption: 'Step size and output of an ideal n-bit DAC (unipolar, straight binary).',
        where: [['V_{ref}', 'reference voltage, V'], ['n', 'number of bits'], ['\\text{code}', 'the input number, 0 to 2ⁿ − 1'], ['\\text{LSB}', 'step size: the change in output for a change of 1 in the code']] },
      { type: 'text', md:
        'Notice that the top code does **not** reach $V_{ref}$: with 4 bits and a 10 V reference the steps are 0.625 V and code 15 gives 9.375 V, one step short. That top value is the [[full-scale output]]. More bits mean smaller steps — finer [[resolution]] — but the same span.' },
      { type: 'table', head: ['Bits', 'Codes', 'LSB with a 10 V reference', 'LSB as % of full scale'],
        rows: [['4', '16', '625 mV', '6.25 %'], ['8', '256', '39.1 mV', '0.39 %'], ['10', '1,024', '9.77 mV', '0.098 %'], ['12', '4,096', '2.44 mV', '0.024 %'], ['16', '65,536', '153 µV', '0.0015 %']],
        caption: 'Every extra bit halves the step. Resolution is often quoted in bits, or as one LSB as a percentage of full scale.' },
      { type: 'callout', kind: 'note', title: '$2^n$ or $2^n - 1$?', md:
        'Some books quote the percentage resolution as $1/(2^n - 1)$: one step as a fraction of the **full-scale output** rather than of the reference. An $n$-bit converter has $2^n$ codes but only $2^n - 1$ steps between the lowest and the highest. For 8 bits that is 0.392 % against 0.391 %, so the two agree in practice; this course divides the reference by $2^n$ throughout.' },
      { type: 'example', title: 'Output of an 8-bit DAC',
        problem: 'An 8-bit DAC has a 5.00 V reference. What is its step size, and what does it output for the code 1011 0100?',
        steps: [
          'Step size: $\\text{LSB} = 5.00 / 2^8 = 5.00 / 256 = 19.53$ mV.',
          'The code in decimal: $1011\\,0100_2 = 128 + 32 + 16 + 4 = 180$.',
          '$V_{out} = 180 \\times 19.53\\text{ mV} = 3.516$ V.',
          'Check: 180 is about 70 % of 256, and 70 % of 5 V is 3.5 V.',
        ],
        answer: 'LSB = 19.5 mV, output ≈ **3.52 V**.' },
      { type: 'sim', id: 'dac-bench', params: { n: 4, code: 5 }, caption: 'The transfer curve of an ideal 4-bit DAC: one stair per code, on a straight line from zero. Change the number of bits and watch the stairs shrink.' },
      { type: 'check', question: { type: 'numeric', q: 'A 10-bit DAC has a 2.500 V reference. What is one LSB?', answer: 2.441, unit: 'mV', tolerance: 0.01, calc: '2.5/2^10',
        explain: '$2.500 / 2^{10} = 2.500 / 1024 = 2.441$ mV.' } },

      { type: 'text', md:
        '## The binary-weighted DAC: a summing amplifier\n\n' +
        'You have already met the circuit that adds currents: the [inverting summing amplifier](#lesson-summing-difference). Give it one input resistor per bit, with values $R$, $2R$, $4R$, $8R$ — a [[binary-weighted DAC]] — and connect each resistor either to $V_{ref}$ (bit = 1) or to ground (bit = 0).\n\n' +
        'Now apply the [op-amp golden rules](#lesson-op-amp-basics): with negative feedback the − input sits at a [[virtual ground]], 0 V. So each resistor carries a current that depends **only** on its own bit — $V_{ref}/R$ for the MSB, half that for the next bit, and so on — no matter what the other bits do. No current enters the op-amp, so the sum of the bit currents flows through $R_f$, and the output goes negative by $R_f$ times that sum.' },
      { type: 'figure', svg: weightedSvg(), caption: 'A 4-bit binary-weighted DAC. The − input is a virtual ground, so each bit current is fixed by its own resistor; R, 2R, 4R, 8R give the weights 8 : 4 : 2 : 1.' },
      { type: 'formula', tex: 'V_{out} = -\\frac{R_f}{R} V_{ref} \\left( b_3 + \\frac{b_2}{2} + \\frac{b_1}{4} + \\frac{b_0}{8} \\right)', caption: 'Each bit b is 0 or 1. With $R_f = R/2$ this is exactly $-\\text{code} \\times V_{ref}/16$.',
        where: [['b_3 \\dots b_0', 'the bits, MSB first (each 0 or 1)'], ['R', 'resistor of the MSB; each lower bit doubles it'], ['R_f', 'feedback resistor; sets the full-scale output']] },
      { type: 'callout', kind: 'warning', title: 'Why nobody builds a 12-bit weighted DAC', md:
        'The resistors span a ratio of $2^{n-1}$: for 12 bits, from $R$ to $2048R$. Worse, the MSB current is worth 2048 LSBs, so its resistor must be right to better than **half an LSB** in 2048 — 1 part in 4,096, about 0.024 % — or the step at half-scale goes wrong. Making very different values that precise, and keeping them matched as they warm up, is hard; the switch resistance also adds to the small resistors far more than to the large ones. The ladder below solves all of this.' },

      { type: 'text', md:
        '## The R-2R ladder\n\n' +
        'An [[R-2R DAC]] uses only **two** values, $R$ and $2R$ — easy to match, because on a chip they can be made from identical pieces. The trick is in the [[Ladder network|ladder]]: look into any node toward the far end and you see $2R$. So at every node the current meets two equal paths, $2R$ down the leg and $2R$ onward, and **splits in half**. The first leg carries $I/2$, the next $I/4$, then $I/8$… exactly the binary weights.\n\n' +
        'In the **current-steering** version each leg\'s switch sends its current either to ground or to the op-amp\'s virtual ground. Both are at 0 V, so the ladder never notices the switching: its currents stay constant and only their destination changes. That keeps it fast and free of big glitches. The op-amp turns the summed current into a voltage: $V_{out} = -I_{out} R_f$.' },
      { type: 'sim', id: 'r2r-ladder', caption: 'The current splits in half at every node of the ladder. Click the switches or the bit boxes; the legs that are steered to the op-amp add up to $I_{out}$. Turn on counting to step through all 16 codes.' },
      { type: 'formula', tex: 'I_{ref} = \\frac{V_{ref}}{R} \\quad I_{out} = I_{ref} \\cdot \\frac{\\text{code}}{2^n} \\quad V_{out} = -I_{out} \\cdot R_f', caption: 'Current-steering R-2R DAC: the ladder draws $I_{ref}$ from the reference; the bits pick which binary fractions of it reach the op-amp.',
        where: [['I_{ref}', 'total current drawn from the reference'], ['R', 'the ladder\'s unit resistor (legs and termination are 2R)'], ['R_f', 'op-amp feedback resistor']] },
      { type: 'example', title: 'A 4-bit ladder by hand',
        problem: 'A current-steering R-2R DAC has $V_{ref}$ = 10 V, R = 10 kΩ and $R_f$ = 10 kΩ. Find the output for the code 1011.',
        steps: [
          'Reference current: $I_{ref} = 10\\text{ V} / 10\\text{ kΩ} = 1$ mA.',
          'Leg currents, MSB first: 0.5 mA, 0.25 mA, 0.125 mA, 0.0625 mA.',
          'Bits 1, 0, 1, 1 steer the first, third and fourth to the op-amp: $I_{out} = 0.5 + 0.125 + 0.0625 = 0.6875$ mA. (Check: $11/16$ of 1 mA.)',
          '$V_{out} = -0.6875\\text{ mA} \\times 10\\text{ kΩ} = -6.875$ V.',
        ],
        answer: '**−6.875 V** — the minus sign comes from the inverting amplifier; a second inverting stage or a negative reference makes it positive.' },
      { type: 'check', question: { type: 'mcq', q: 'Why is the R-2R ladder used far more than the binary-weighted resistor DAC?', choices: ['It needs only two resistor values, which are easy to make and match', 'It does not need an op-amp', 'It has more output codes for the same number of bits', 'Its output is always positive'], answer: 0,
        explain: 'Both give $2^n$ codes and both normally use an op-amp. The ladder\'s advantage is that every resistor is R or 2R, so precision comes from matching identical parts instead of making a 2000 : 1 range of values.' } },

      { type: 'text', md:
        '## What a real DAC gets wrong\n\n' +
        'A real converter\'s stairs are never perfect. Data sheets describe the faults in a standard way — all of them measured in LSBs, so you can compare converters of any size:' },
      { type: 'table', head: ['Specification', 'What it means', 'How it looks on the staircase'],
        rows: [
          ['[[Offset error]]', 'Output when the code is 0 (should be 0 V)', 'The whole staircase shifted up or down'],
          ['[[Gain error]]', 'Full-scale output is too big or small after removing offset', 'The staircase is tilted: steps uniformly too tall or short'],
          ['[[Differential non-linearity]] (DNL)', 'How far each single step differs from 1 LSB', 'Some stairs tall, some short; DNL < −1 LSB means a step goes **down**'],
          ['[[Integral non-linearity]] (INL)', 'How far each output is from a straight line through the end points', 'The staircase bows away from the line'],
          ['[[Monotonicity|Monotonic]]', 'The output never falls when the code rises', 'Guaranteed if every DNL is better than −1 LSB'],
          ['[[Settling time]]', 'Time to reach and stay within ±½ LSB of the new value', 'A ring or slow approach after each step'],
          ['[[DAC glitch|Glitch]]', 'A spike at a code change where many bits switch', 'Worst at half-scale (0111… → 1000…)'],
        ], caption: 'Offset and gain errors can be trimmed out; non-linearity cannot.' },
      { type: 'text', md:
        'The half-scale step is the dangerous one. Going from $0111\\,1111$ to $1000\\,0000$ switches **every** bit: the MSB current has to equal all the others plus one LSB. If the MSB is a little weak, that step is too small — or even negative, and the converter is **non-monotonic**. In a control loop that is serious: an increase in the command makes the output fall, and the loop can oscillate around that point.\n\n' +
        'The same carry causes [[DAC glitch|glitches]]: if the MSB switches on a few nanoseconds after the other bits switch off, the output briefly visits code 0. A [[deglitcher]] (a sample-and-hold on the output) hides it.' },
      { type: 'sim', id: 'dac-bench', params: { n: 4, code: 8, offset: 0.25, msb: -1.5 }, caption: 'A 4-bit DAC with a little offset and an MSB that is 1.5 LSB too weak: the step into code 8 goes **down**, so the converter is non-monotonic. The error panel underneath shows DNL as bars and INL as a line. Bring the MSB weight error back to −1 LSB (the step vanishes: two codes give the same output) and then to −0.5 LSB (monotonic again).' },
      { type: 'check', question: { type: 'tf', q: 'A DAC whose differential non-linearity is ±0.5 LSB at every code is guaranteed to be monotonic.', answer: true,
        explain: 'Every step is at least 1 − 0.5 = 0.5 LSB, so it always goes up. Non-monotonic behavior needs a step smaller than zero, i.e. DNL worse than −1 LSB.' } },

      { type: 'text', md:
        '## From staircase to smooth signal\n\n' +
        'Feed a DAC a new code at a steady rate and its output holds each value until the next one arrives — a [[zero-order hold]]. A sine wave becomes a staircase that follows the sine. The stairs contain the wanted signal plus unwanted high-frequency copies around the update rate. A [[low-pass filter]] after the DAC — the [[reconstruction filter]] — removes them and leaves a smooth wave. Its cut-off goes between the highest signal frequency and the update rate; that is one reason audio DACs update far faster than the 20 kHz you can hear.' },
      { type: 'sim', id: 'dac-bench', params: { view: 'scope', n: 4, pattern: 'sine', filter: true, glitch: true }, caption: 'Scope view: a sine played through a 4-bit DAC, with glitches on the major carries and the reconstruction filter switched on. Turn the filter off to see the raw staircase.' },

      { type: 'text', md:
        '## PWM: a DAC from one digital pin\n\n' +
        'If you only need a slow, modest-precision voltage — a dimmer, a motor speed set-point, a bias — you can skip the converter. Switch a pin between 0 and $V_H$ with a fixed period, and vary the fraction of each period it is high, the [[duty cycle]] $D$. That is [[pulse-width modulation]]. A low-pass filter keeps only the average: $D \\times V_H$.\n\n' +
        'The catch is the ripple. A filter slow enough to smooth the pulses well is also slow to follow a change, so PWM DACs suit set-points, not audio. The resolution is the number of clock ticks in one period: a counter with 256 ticks per period gives 8 bits.' },
      { type: 'figure', svg: pwmSvg(), caption: 'PWM at 30 % duty cycle. The RC filter output ripples around the average, $0.3 \\times V_H$. A longer time constant gives less ripple but a slower response.' },
      { type: 'formula', tex: 'V_{avg} = D \\cdot V_H \\quad D = \\frac{t_{on}}{T}', caption: 'Average of a PWM signal after filtering.',
        where: [['D', 'duty cycle, 0 to 1'], ['V_H', 'high level of the pulses'], ['t_{on}', 'time high in each period'], ['T', 'PWM period']] },

      { type: 'text', md:
        '## Resolution is not accuracy\n\n' +
        'Two numbers on a DAC data sheet are easy to confuse. [[Resolution]] is the size of one step, $V_{ref}/2^n$: how finely you can **set** the output. **Accuracy** is how close the output actually comes to the ideal value: the worst-case sum of offset, gain error, INL and the error of the reference itself, quoted in LSBs or as a percentage of full scale.\n\n' +
        'A 16-bit converter has a step of 15 ppm of full scale, but if its reference is only within 0.1 %, its absolute output can be wrong by 65 LSBs. It still resolves tiny **changes** — useful for fine adjustment in a feedback loop — but you cannot trust its absolute value to more than about 10 bits. Conversely, a well-trimmed 8-bit DAC accurate to ±½ LSB is exactly as good as its 8 bits promise. When a data sheet says “12 bits”, look for the INL and the reference error before believing all twelve.' },
      { type: 'check', question: { type: 'numeric', q: 'A 12-bit DAC with a 2.5 V reference is specified as accurate to ±0.05 % of full scale. How many LSBs is that error?', answer: 2.048, unit: 'LSB', tolerance: 0.02,
        calc: [{ expr: '0.0005*2.5', label: 'Error in volts' }, { expr: 'Ans/(2.5/2^12)', label: 'Divided by one LSB' }],
        explain: 'Error: 0.05 % of 2.5 V = 1.25 mV. One LSB = 2.5 V / 4096 = 0.61 mV. So the output can be about **2 LSBs** wrong: 12-bit resolution, roughly 11-bit accuracy.' } },

      { type: 'text', md:
        '## Bipolar, multiplying and BCD DACs\n\n' +
        '**Bipolar output.** To produce negative as well as positive voltages, add a fixed current equal to half of full scale, of the opposite sign, to the summing node. Code 0 then gives $-V_{ref}$, the mid code $1000\\ldots0$ gives 0 V and the top code gives $+V_{ref}$ − 1 LSB (with the span doubled). This coding is called **[[Offset binary|offset binary]]**. Processors usually hold signed numbers in [two’s complement](#lesson-signed-numbers), which is offset binary with the MSB inverted — so one inverter on the MSB line connects them.\n\n' +
        '**[[Multiplying DAC|Multiplying DACs]].** The output of any DAC is $V_{ref}$ × code / $2^n$. If the reference input accepts a varying signal — even an AC one — the DAC multiplies that signal by a digital number: a digitally controlled volume control, attenuator or gain, or the tuning element of a programmable filter. Current-steering R-2R chips such as the AD7524 are made for this.\n\n' +
        '**BCD-input DACs.** Panel meters and decade counters work in [BCD](#lesson-digital-codes). A BCD DAC gives each decade its own 4-bit group of weights 8-4-2-1 and scales each decade one tenth of the one above, so the input 0100 0111 produces 47 units.\n\n' +
        '**Current steering or voltage switching.** In the current-steering ladder above, every leg current is constant and only its destination changes: fast, small glitches, but it needs an op-amp at a virtual ground and gives an inverted output. In the **voltage-switching** mode, each leg is switched between $V_{ref}$ and ground and the output is the voltage at the end of the ladder, buffered by a non-inverting amplifier. It works from a single supply and gives a positive output, but the reference sees a load that changes with the code, so it is slower.' },
      { type: 'table', head: ['Code', 'Offset binary', 'Two’s complement', 'Output (4 bits, ±8 V span, 1 V per LSB)'],
        rows: [['top', '1111', '0111', '+7 V'], ['mid + 1', '1001', '0001', '+1 V'], ['mid', '1000', '0000', '0 V'], ['mid − 1', '0111', '1111', '−1 V'], ['bottom', '0000', '1000', '−8 V']],
        caption: 'The two bipolar codings differ only in the MSB.' },

      { type: 'text', md: '## Build it yourself\n\nA binary-weighted DAC is a summing amplifier whose input resistors double from one bit to the next. The **analog circuit builder** has a two-input summing amplifier ready to turn into the two top bits of one.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'summing-amp', height: 430 }, title: 'Two inputs with different weights',
        caption: 'As loaded, R1, R2 and R3 are all 10 kΩ, so both inputs count equally: out = −(a + b), about 2.15 V peak to peak. Select R2 and make it 20 kΩ. Input b now counts half as much, out = −(a + b/2), and the output falls to about 1.78 V peak to peak. That 2:1 resistor ratio is the step between neighboring bits of a binary-weighted DAC; a third bit would need 40 kΩ. The lesson\'s converters switch a steady reference instead of sine waves, but the weighting is the same.' },

      { type: 'keypoints', items: [
        'An n-bit DAC has $2^n$ output levels; one step (1 LSB) is $V_{ref}/2^n$ and the top code gives $V_{ref}$ − 1 LSB.',
        'Binary-weighted DACs add bit currents into a summing amplifier\'s virtual ground, but need resistors spanning $2^{n-1}$ : 1 with MSB precision better than ½ LSB.',
        'The R-2R ladder halves the current at every node with only two resistor values; current steering keeps the ladder currents constant, so it is fast.',
        'Offset and gain errors shift and tilt the staircase; DNL and INL measure uneven steps and bowing; DNL worse than −1 LSB makes a DAC non-monotonic.',
        'A reconstruction low-pass filter smooths the held staircase; a filtered PWM pin is a cheap, slow DAC with output $D \\cdot V_H$.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'A 6-bit DAC has a 3.2 V reference. What is the output for code 40?', answer: 2.0, unit: 'V', tolerance: 0.01,
        calc: [{ expr: '3.2/2^6', label: 'LSB' }, { expr: '40*Ans', label: 'Output for code 40' }],
        explain: 'LSB = 3.2 / 64 = 0.05 V, and 40 × 0.05 V = 2.0 V.' },
      { type: 'gen', exercise: 'dac-code-output' },
      { type: 'mcq', q: 'What is the full-scale output of a 4-bit DAC with a 10 V reference (ideal, unipolar)?', choices: ['9.375 V', '10 V', '9.0 V', '10.625 V'], answer: 0,
        calc: [{ expr: '10/2^4', label: 'LSB' }, { expr: '15*Ans', label: 'Code 15 (full scale)' }],
        explain: 'Code 15 gives 15 × 0.625 V = 9.375 V — one LSB below the reference.' },
      { type: 'mcq', q: 'In a binary-weighted DAC the MSB uses a 10 kΩ input resistor. What resistor does bit 0 of an 8-bit version need?', choices: ['1.28 MΩ', '80 kΩ', '2.56 MΩ', '160 kΩ'], answer: 0, calc: '10e3*2^7',
        explain: 'Each lower bit doubles the resistor: 10 kΩ × 2⁷ = 1.28 MΩ for the LSB. That 128 : 1 range is why weighted DACs are rarely used beyond a few bits.' },
      { type: 'gen', exercise: 'r2r-dac-output' },
      { type: 'tf', q: 'In a current-steering R-2R DAC, the current drawn from the reference changes with the code.', answer: false,
        explain: 'Each leg\'s current goes either to ground or to the virtual ground — both 0 V — so the ladder\'s currents and the reference current stay the same for every code. Only where the currents go changes.' },
      { type: 'match', q: 'Match each DAC specification to what it describes.', pairs: [
        ['Offset error', 'Output when the code is zero'],
        ['Gain error', 'Wrong slope of the whole staircase'],
        ['DNL', 'Error in the size of one step'],
        ['INL', 'Distance from the straight line'],
        ['Settling time', 'Time to come within ½ LSB of the new value'],
      ], explain: 'Offset and gain errors are linear and can be trimmed; DNL and INL describe non-linearity; settling time is about speed.' },
      { type: 'mcq', q: 'At which code change is a DAC most likely to be non-monotonic or to glitch?', choices: ['From 0111…1 to 1000…0 (half-scale)', 'From 0000…0 to 0000…1', 'From 1111…0 to 1111…1', 'All code changes are equally risky'], answer: 0,
        explain: 'At half-scale every bit switches, and the MSB weight has to equal all the others plus one LSB. Any MSB error lands on that single step, and unequal switching times cause the largest glitch.' },
      { type: 'numeric', q: 'A PWM output switches between 0 and 3.3 V. What duty cycle gives a filtered output of 1.1 V?', answer: 33.3, unit: '%', tolerance: 0.02, calc: '1.1/3.3*100',
        explain: '$D = V_{avg} / V_H = 1.1 / 3.3 = 0.333$, i.e. 33.3 %.' },
      { type: 'mcq', q: 'A bipolar 8-bit DAC uses offset-binary coding with a ±5 V span. Which code gives 0 V?', choices: ['1000 0000', '0000 0000', '0111 1111', '1111 1111'], answer: 0,
        explain: 'In offset binary, code 0 gives the most negative output and the middle code 1000 0000 (128) gives zero. In two’s complement, 0000 0000 would be zero instead — the two differ only in the MSB.' },
      { type: 'mcq', q: 'What does the reconstruction (smoothing) filter after a DAC do?', choices: ['Removes the high-frequency content of the steps, leaving the smooth signal', 'Increases the number of bits', 'Corrects the gain error', 'Prevents aliasing in the input signal'], answer: 0,
        explain: 'The held staircase is the wanted signal plus copies near the update rate. A low-pass filter between the two removes the copies. (Anti-aliasing filters belong in front of an ADC.)' },
    ],
  });
})();
