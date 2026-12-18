/* Lesson: Analog-to-digital converters (Analog → Data conversion & measurement). */
(function () {
  'use strict';
  const EL = window.EL;
  const S = EL.ac2Svg;
  const X = EL.convKit.svg;
  const c = S.c;

  /* A data acquisition system: conditioned channels, analog multiplexer, sample-and-hold, ADC and processor with its control lines. */
  function dasSvg() {
    let s = '';
    const chY = [34, 78, 122, 166];
    chY.forEach((y, i) => {
      s += X.block(10, y - 15, 120, 30, 'sensor ' + i + ' + amp', c.analog);
      s += S.arrow(130, y, 176, y, c.analog, 2, 8);
    });
    s += S.path('M176 18 L226 42 L226 182 L176 206 Z', c.ink, 1.6, 'var(--c-panel)');
    s += S.t(201, 108, 'mux', c.ink, 'middle', 12.5, 600) + S.t(201, 124, 'analog', c.muted, 'middle', 10, 600);
    s += S.arrow(226, 112, 254, 112, c.analog, 2, 8);
    s += X.block(254, 92, 86, 40, 'sample\n& hold', c.accent);
    s += S.arrow(340, 112, 368, 112, c.analog, 2, 8);
    s += X.block(368, 92, 70, 40, 'ADC', c.accent);
    s += S.arrow(438, 112, 492, 112, 'var(--c-digital)', 3, 9) + S.t(465, 104, 'data', c.muted, 'middle', 10.5, 600);
    s += X.block(492, 72, 120, 80, 'processor', 'var(--c-digital)');
    // control lines from the processor
    const cy = 234;
    s += S.line(552, 152, 552, cy, 'var(--c-digital)', 1.6, '5 4') + S.line(201, cy, 552, cy, 'var(--c-digital)', 1.6, '5 4');
    s += S.arrow(201, cy, 201, 210, 'var(--c-digital)', 1.6, 7) + S.t(207, 226, 'channel address', c.muted, 'start', 10.5, 600);
    s += S.arrow(297, cy, 297, 136, 'var(--c-digital)', 1.6, 7) + S.t(303, 150, 'hold', c.muted, 'start', 10.5, 600);
    s += S.arrow(392, cy, 392, 136, 'var(--c-digital)', 1.6, 7) + S.t(386, 150, 'SOC, OE', c.muted, 'end', 10.5, 600);
    s += S.arrow(418, 136, 418, 190, 'var(--c-digital)', 1.6, 7) + S.line(418, 190, 520, 190, 'var(--c-digital)', 1.6) + S.arrow(520, 190, 520, 156, 'var(--c-digital)', 1.6, 7);
    s += S.t(470, 184, 'EOC', c.muted, 'middle', 10.5, 600);
    return S.svg(640, 250, 'A data acquisition system. Four sensors with amplifiers feed an analog multiplexer, which passes one channel at a time to a sample-and-hold and then to the ADC. The ADC sends its result to the processor over a data bus. The processor sends the channel address to the multiplexer, the hold command to the sample-and-hold and the start-of-conversion and output-enable signals to the ADC, and receives the end-of-conversion signal back.', s);
  }

  /* The conversion chain: sensor, amplifier, anti-aliasing filter, sample-and-hold, ADC, number out. */
  function chainSvg(narrow) {
    const blocks = [['sensor', c.analog], ['amplifier', c.analog], ['anti-alias\nfilter', c.analog], ['sample\n& hold', c.accent], ['ADC', c.accent], ['processor', 'var(--c-digital)']];
    let s = '';
    if (!narrow) {
      const bw = 78, gap = 22, y = 40, h = 50;
      blocks.forEach(([t, col], i) => {
        const x = 8 + i * (bw + gap);
        s += X.block(x, y, bw, h, t, col);
        if (i < blocks.length - 1) s += S.arrow(x + bw + 2, y + h / 2, x + bw + gap - 2, y + h / 2, i < 4 ? c.analog : 'var(--c-digital)', 2, 8);
      });
      s += X.sine(16, 120, 60, 10, c.analog) + S.t(46, 148, 'tiny signal', c.muted, 'middle', 11, 600);
      s += X.sine(116, 120, 60, 18, c.analog) + S.t(146, 148, 'volts', c.muted, 'middle', 11, 600);
      s += X.sine(216, 120, 60, 18, c.analog) + S.t(246, 148, 'below ' + S.sub('f', 's', '/2'), c.muted, 'middle', 11, 600);
      s += X.stairs(316, 128, 60, 14, c.accent) + S.t(346, 148, 'held steps', c.muted, 'middle', 11, 600);
      s += X.bits(446, 126, '1011 0110') + S.t(446, 148, 'numbers', c.muted, 'middle', 11, 600);
      s += S.t(446, 26, 'clock: f', c.muted, 'middle', 11, 600).replace('f</text>', 'f<tspan dy="3" style="font-size:0.78em">s</tspan></text>');
      s += S.line(446, 31, 446, 40, c.muted, 1.4);
      return S.svg(600, 160, 'Measurement chain: sensor, amplifier, anti-aliasing filter, sample and hold, ADC, processor', s);
    }
    const bw = 130, h = 34, gap = 14;
    blocks.forEach(([t, col], i) => {
      const y = 6 + i * (h + gap);
      s += X.block(10, y, bw, h, t.replace('\n', ' '), col);
      if (i < blocks.length - 1) s += S.arrow(75, y + h + 1, 75, y + h + gap - 1, i < 4 ? c.analog : 'var(--c-digital)', 2, 7);
    });
    const notes = ['tiny signal', 'volts', 'nothing above ' + S.sub('f', 's', '/2'), 'held steady', 'n-bit number', 'numbers'];
    notes.forEach((t, i) => (s += S.t(152, 6 + i * (h + gap) + h / 2 + 4, t, c.muted, 'start', 11.5, 600)));
    return S.svg(300, 6 * (h + gap), 'Measurement chain: sensor, amplifier, anti-aliasing filter, sample and hold, ADC, processor', s, 300);
  }

  /* Sample-and-hold: switch, hold capacitor, voltage follower; with the track/hold waveform. */
  function shSvg(narrow) {
    let s = '';
    const y = 60;
    s += X.term(24, y) + S.t(24, y - 14, S.sub('V', 'in'), c.analog, 'middle', 13, 700);
    s += S.line(28, y, 80, y);
    // switch
    s += S.circle(84, y, 3, c.wire, 1.6, 'var(--c-sim-bg)') + S.circle(124, y, 3, c.wire, 1.6, 'var(--c-sim-bg)');
    s += S.line(86, y - 1, 120, y - 14, c.wire, 2.4);
    s += S.t(104, y - 26, 'switch', c.muted, 'middle', 11, 600);
    s += S.line(104, y + 24, 104, y - 6, c.accent, 1.4, '3 3') + S.t(104, y + 38, 'track / hold', c.accent, 'middle', 11, 700);
    s += S.line(127, y, 170, y);
    s += S.dot(160, y, c.wire, 3.2) + S.cap(160, y, 160, y + 50, c.good) + X.ground(160, y + 50);
    s += S.t(167, y + 47, S.sub('C', 'H'), c.good, 'start', 12.5, 700);
    const oa = X.opamp(200, y + 15, 60, 60, true);
    s += oa.svg + S.line(170, y, 200, y);
    // follower feedback
    s += S.line(200, oa.inM[1], 190, oa.inM[1]) + S.line(190, oa.inM[1], 190, y + 60) + S.line(190, y + 60, 276, y + 60) + S.line(276, y + 60, 276, oa.out[1]);
    s += S.line(oa.out[0], oa.out[1], 300, oa.out[1]) + S.dot(276, oa.out[1], c.wire, 3.2) + X.term(304, oa.out[1]);
    s += S.t(304, oa.out[1] - 14, 'to ADC', c.accent, 'middle', 12, 700);
    // waveform (below the circuit on narrow screens)
    const circuit = s;
    s = '';
    const x0 = 340, w = 240, yc = 70, a = 34;
    s += S.line(x0, yc + a + 10, x0 + w, yc + a + 10, c.line, 1.2);
    const pts = [];
    for (let i = 0; i <= 120; i++) pts.push([x0 + (i / 120) * w, yc - a * Math.sin((i / 120) * Math.PI * 2.2)]);
    s += S.poly(pts, c.analog, 1.6, '4 3');
    const holds = [[0.18, 0.36], [0.56, 0.74]];
    let d = 'M' + x0 + ' ' + yc;
    let prevEnd = 0;
    holds.forEach(([t0, t1]) => {
      for (let i = Math.round(prevEnd * 120); i <= Math.round(t0 * 120); i++) d += ' L' + (x0 + (i / 120) * w).toFixed(1) + ' ' + (yc - a * Math.sin((i / 120) * Math.PI * 2.2)).toFixed(1);
      const yh = yc - a * Math.sin(t0 * Math.PI * 2.2);
      d += ' L' + (x0 + t1 * w).toFixed(1) + ' ' + (yh + 2.5).toFixed(1); // a little droop
      d += ' L' + (x0 + t1 * w).toFixed(1) + ' ' + (yc - a * Math.sin(t1 * Math.PI * 2.2)).toFixed(1);
      prevEnd = t1;
      s += S.rect(x0 + t0 * w, yc - a - 12, (t1 - t0) * w, 2 * a + 22, null, 'var(--c-accent)', 0).replace('fill:var(--c-accent)', 'fill:var(--c-accent);fill-opacity:0.08');
      s += S.t(x0 + ((t0 + t1) / 2) * w, yc + a + 26, 'hold', c.accent, 'middle', 11, 700);
    });
    for (let i = Math.round(prevEnd * 120); i <= 120; i++) d += ' L' + (x0 + (i / 120) * w).toFixed(1) + ' ' + (yc - a * Math.sin((i / 120) * Math.PI * 2.2)).toFixed(1);
    s += S.path(d, c.accent, 2.4);
    s += S.t(x0 + 0.08 * w, yc + a + 26, 'track', c.muted, 'middle', 11, 600);
    const alt = 'Sample-and-hold circuit: input switch, hold capacitor to ground and a voltage follower; waveform shows the output tracking the input, then holding steady while the ADC converts';
    if (narrow) return S.svg(330, 290, alt, circuit + '<g transform="translate(-290,150)">' + s + '</g>', 330);
    return S.svg(600, 150, alt, circuit + s);
  }

  EL.lesson({
    id: 'adc',
    subcategory: 'conversion',
    title: 'Analog-to-digital converters',
    summary: 'Sampling, aliasing and quantization, and the four ways converters turn a voltage into a number: flash, counting, integrating and successive approximation.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Choose a sampling rate with the Nyquist criterion and predict the alias of a signal sampled too slowly',
      'Explain what a sample-and-hold and an anti-aliasing filter do and where they sit',
      'Calculate quantization error and the ideal SNR of an n-bit converter',
      'Trace a successive-approximation conversion bit by bit and compute its conversion time',
      'Compare flash, tracking, dual-slope, SAR and sigma-delta converters for speed, resolution and noise rejection',
    ],
    references: [
      { book: 'terrell', where: 'Chapter 8, sections 8.1 and 8.4–8.7 (sampling, ADC types, specifications)' },
      { book: 'floyd', where: 'Chapter 21, sections 21-4 Sample-and-Hold Circuits and 21-5 Analog-to-Digital Conversion' },
      { book: 'maini', where: 'Chapter 12, sections 12.8 A/D Converters, 12.9 A/D Converter Specifications (12.9.8 Differential Nonlinearity, 12.9.9 Conversion Time), 12.10 A/D Converter Terminology (12.10.7 Control Lines), 12.11 Types of A/D Converter (12.11.2 Half-Flash), 12.12 Integrated Circuit A/D Converters and 12.13 A/D Converter Applications (12.13.1 Data Acquisition)' },
      { book: 'kleitz', where: 'Chapter 15, sections 15-7 Parallel-Encoded A/D Converters, 15-8 Counter-Ramp A/D Converters, 15-9 Successive-Approximation A/D Conversion, 15-10 Integrated-Circuit A/D Converters and 15-11 Data Acquisition System Application' },
      { book: 'sarkar', where: 'Chapter 6, sections 6.6 Analog to Digital Converter (6.6.1 Sample and Hold), 6.7 A/D Converter Types, 6.8 Microprocessor Compatible A/D Converter 0809 and 6.10 Specification of A/D Converter' },
    ],
    tags: ['ADC', 'sampling', 'Nyquist', 'aliasing', 'quantization', 'SNR', 'flash', 'SAR', 'dual-slope', 'sigma-delta', 'sample-and-hold'],
    blocks: [
      { type: 'text', md:
        'An [[analog-to-digital converter]] does two separate jobs. It **samples** — it looks at the signal at regular instants and ignores everything in between. And it **quantizes** — it rounds each sample to the nearest of $2^n$ levels and reports that level as a number. Each job throws information away in its own way, and most of this lesson is about making sure you only lose what you can afford to.\n\n' +
        'In a real system the converter sits at the end of a chain. The sensor\'s small signal is amplified to fill the converter\'s range, filtered, held still, and converted:' },
      { type: 'figure', svg: chainSvg(false), svgNarrow: chainSvg(true), caption: 'A typical acquisition chain. The amplifier makes the signal fill the input range, the filter removes anything the sampler would misread, and the sample-and-hold freezes the input while the ADC works.' },

      { type: 'text', md:
        '## Sampling and the Nyquist rate\n\n' +
        'How often must you look? Think of filming a spinning wheel. At a high frame rate it turns smoothly on screen. Lower the frame rate and at some point the wheel seems to crawl, stop or even turn backward: between frames it turned almost a whole revolution, and the camera cannot tell that from a small turn the other way.\n\n' +
        'Sampled signals behave the same way. The [[sampling theorem]] says that a signal can be captured completely if you sample at more than **twice its highest frequency**. That minimum, $2 f_{max}$, is the [[Nyquist rate]]; half the sampling rate, $f_s/2$, is the [[Nyquist frequency]] — the highest frequency a given sampler can handle.' },
      { type: 'formula', tex: 'f_s > 2 f_{max} \\quad f_{alias} = \\left| f_{in} - k \\cdot f_s \\right|', caption: 'Nyquist criterion, and the frequency a too-fast input appears at (k is the whole number that puts the result between 0 and $f_s/2$).',
        where: [['f_s', 'sampling rate, samples per second'], ['f_{max}', 'highest frequency in the signal'], ['f_{in}', 'input frequency'], ['k', 'nearest whole number to $f_{in}/f_s$']] },
      { type: 'text', md:
        'Sample a 900 Hz sine at 1 kHz and the samples land on a perfectly good **100 Hz** sine. That is [[aliasing]]: a frequency above $f_s/2$ folds back into the band and becomes indistinguishable from a real low-frequency signal. Nothing after the sampler can undo it — the samples are identical.' },
      { type: 'sim', id: 'sampling-scope', params: { fin: 900, fs: 1000, bits: 4 }, caption: 'A 900 Hz input sampled at 1 kHz. The green samples also fit the cyan 100 Hz sine — the alias. Slide the input frequency and watch the alias move on the frequency strip; turn on the anti-aliasing filter.' },
      { type: 'example', title: 'Where does the alias land?',
        problem: 'A converter samples at 8 kHz. What frequencies appear in the samples for inputs of 3 kHz, 5 kHz and 9.5 kHz?',
        steps: [
          'Nyquist frequency: $f_s/2 = 4$ kHz. Anything below it is captured correctly, so 3 kHz appears as **3 kHz**.',
          '5 kHz: nearest multiple of 8 kHz is 8 kHz ($k$ = 1): $|5 - 8| = 3$ kHz. It lands **exactly on top of** a genuine 3 kHz signal.',
          '9.5 kHz: $k = 1$ again: $|9.5 - 8| = 1.5$ kHz.',
        ],
        answer: '3 kHz, **3 kHz** (alias) and **1.5 kHz** (alias).' },
      { type: 'text', md:
        '## The anti-aliasing filter\n\n' +
        'Because an alias cannot be removed afterward, it must be prevented **before** sampling. An [[anti-aliasing filter]] — a [low-pass filter](#lesson-passive-filters), often an [active one](#lesson-active-filters) — removes everything above $f_s/2$ that could fold back. Real filters do not cut off like a cliff, so the sampling rate is chosen with a margin: audio up to 20 kHz is sampled at 44.1 or 48 kHz rather than at exactly 40 kHz, leaving room for the filter to roll off.' },
      { type: 'check', question: { type: 'numeric', q: 'A sensor signal contains frequencies up to 2.5 kHz. What is the lowest sampling rate that satisfies the Nyquist criterion?', answer: 5, unit: 'kHz', tolerance: 0.01, calc: '2*2.5e3',
        explain: 'The Nyquist rate is twice the highest frequency: 2 × 2.5 kHz = 5 kHz. In practice you would sample faster still, to give the anti-aliasing filter room.' } },

      { type: 'text', md:
        '## Holding the input still\n\n' +
        'Many converters need a few microseconds to decide. If the input moves by more than half an LSB in that time, the result is a mixture of different instants. A [[sample-and-hold]] (S/H) fixes this: a switch lets a small capacitor follow the input (**track** mode), then opens and the capacitor keeps the voltage (**hold** mode) while the ADC converts. A [voltage follower](#lesson-inverting-noninverting) reads the capacitor without draining it.' },
      { type: 'figure', svg: shSvg(false), svgNarrow: shSvg(true), caption: 'Sample-and-hold: the output follows the input, then holds a steady value (shaded) while the ADC converts. During the hold it droops slowly as leakage drains the capacitor.' },
      { type: 'table', head: ['Specification', 'Meaning'],
        rows: [
          ['[[Acquisition time]]', 'How long the switch must stay closed for the capacitor to charge to within the stated accuracy'],
          ['[[Aperture time]]', 'The short delay between the hold command and the switch really opening; its jitter blurs fast signals'],
          ['[[Droop]]', 'How fast the held voltage leaks away: $\\Delta V / \\Delta t = I_{leak} / C_H$'],
        ], caption: 'A bigger hold capacitor droops less but takes longer to acquire — the usual trade-off.' },

      { type: 'text', md:
        '## Quantization: rounding to the nearest step\n\n' +
        'The second loss happens in amplitude. Each sample is rounded to one of $2^n$ levels, one LSB apart. The difference between the true value and the level is the [[quantization error]]. For a converter that rounds to the nearest level it is never more than **½ LSB**, and for a busy signal it behaves like a small random noise added to the input.\n\n' +
        'That noise sets the best possible [[signal-to-noise ratio]] of an ideal converter driven by a full-scale sine: about **6 dB per bit**.' },
      { type: 'formula', tex: '\\text{error} \\le \\pm \\tfrac{1}{2} \\text{ LSB} \\quad \\text{SNR} \\approx 6.02\\,n + 1.76 \\text{ dB}', caption: 'Quantization error of a rounding converter, and the ideal SNR for a full-scale sine wave.',
        where: [['n', 'number of bits'], ['\\text{SNR}', 'ratio of signal power to quantization-noise power, in decibels']] },
      { type: 'example', title: 'How many bits for 80 dB?',
        problem: 'A data-logging system needs at least 80 dB of signal-to-noise ratio from its converter. How many bits does an ideal ADC need, and what is its LSB on a 0–4.096 V range?',
        steps: [
          '$6.02\\,n + 1.76 \\ge 80 \\Rightarrow n \\ge (80 - 1.76)/6.02 = 13.0$.',
          'So 13 bits just make it; real converters lose a little to other noise, so you would pick a **14-bit** (or 16-bit) part.',
          'LSB of a 14-bit converter: $4.096 / 2^{14} = 4.096 / 16384 = 0.25$ mV.',
        ],
        answer: '**14 bits** (13 is the bare minimum); LSB = 0.25 mV.' },
      { type: 'check', question: { type: 'numeric', q: 'What is the ideal SNR of a 10-bit converter for a full-scale sine wave?', answer: 61.96, unit: 'dB', tolerance: 0.01, calc: '6.02*10+1.76',
        explain: '$6.02 \\times 10 + 1.76 = 61.96$ dB — about 62 dB.' } },

      { type: 'text', md:
        '## Flash: all at once\n\n' +
        'The most direct converter compares the input with **every** threshold at the same moment. A chain of equal resistors divides $V_{ref}$ into $2^n$ steps; a [comparator](#lesson-comparators) at each tap goes high if the input is above its threshold. The comparators that are high form a [[thermometer code]] — all ones from the bottom up to the input level, zeros above — and a [[Priority encoder|priority encoder]] reports the highest one as a binary number.\n\n' +
        'A [[flash ADC]] is as fast as one comparator plus some logic: nanoseconds. The price is size: it needs $2^n - 1$ comparators. Eight bits takes 255 of them, which is why flash converters rarely go beyond 8 bits and are used where speed matters most — digital oscilloscopes, radar, video.' },
      { type: 'sim', id: 'flash-adc', caption: 'A 3-bit flash converter: seven comparators watch seven thresholds. Drag the input and watch the thermometer code fill up; switch to 2 bits and count the comparators.' },

      { type: 'text', md:
        '## Counting converters: ramp and tracking\n\n' +
        'If you have a DAC and a [counter](#lesson-counters), you can make an ADC by **guessing**. The simplest scheme counts up from zero, feeding the count to a DAC, until the DAC voltage passes the input; a comparator then stops the count. That [[counter-ramp ADC]] is simple but slow, and its conversion time depends on the input: an n-bit conversion can take up to $2^n$ clock cycles.\n\n' +
        'Swap the counter for an up/down counter and let the comparator choose the direction, and you have a [[tracking ADC]]: it counts up while the DAC is below the input and down while it is above, so it follows the input continuously. It is quick for slowly changing signals and settles into toggling by one LSB, but takes long to catch up after a big jump.' },

      { type: 'text', md:
        '## Successive approximation: a binary search\n\n' +
        'Guessing one step at a time is wasteful. Play the number game instead: "is it in the top half?" — then the top half of what remains — and so on. Each answer halves the range, so $n$ questions find one of $2^n$ values. That is a [[successive-approximation ADC]] (SAR ADC).\n\n' +
        'The SAR logic sets the MSB to 1, the DAC turns that trial code into a voltage (half of full scale), and the comparator says whether the input is above or below. Above: keep the bit. Below: clear it. Then try the next bit — half the previous step — and so on down to the LSB. An $n$-bit result always takes $n$ clocks.' },
      { type: 'formula', tex: 't_{conv} = n \\cdot T_{clk} = \\frac{n}{f_{clk}}', caption: 'Conversion time of a SAR ADC (plus a little overhead for sampling and loading in real parts).',
        where: [['n', 'number of bits'], ['f_{clk}', 'SAR clock frequency']] },
      { type: 'sim', id: 'sar-adc', caption: 'Step a SAR conversion with Clock. The yellow bit is the one being tried; the shaded band on the plot is where the answer can still be — it halves every clock.' },
      { type: 'example', title: 'A 4-bit SAR conversion by hand',
        problem: 'A 4-bit SAR ADC has $V_{ref}$ = 10 V (LSB 0.625 V) and keeps a bit when $V_{in} \\ge V_{DAC}$. Convert $V_{in}$ = 6.3 V.',
        steps: [
          'Try 1000 → 5.000 V. 6.3 ≥ 5.0: **keep** $b_3$.',
          'Try 1100 → 7.500 V. 6.3 < 7.5: **clear** $b_2$.',
          'Try 1010 → 6.250 V. 6.3 ≥ 6.25: **keep** $b_1$.',
          'Try 1011 → 6.875 V. 6.3 < 6.875: **clear** $b_0$.',
        ],
        answer: 'Result **1010** = 10, i.e. 6.25 V, the step just below the input — after exactly 4 clocks.' },
      { type: 'check', question: { type: 'numeric', q: 'A 12-bit SAR ADC is clocked at 2 MHz. Ignoring overhead, how long does one conversion take?', answer: 6, unit: 'µs', tolerance: 0.01, calc: '12/2e6',
        explain: '$t = n / f_{clk} = 12 / 2\\text{ MHz} = 6$ µs.' } },

      { type: 'text', md:
        '## Integrating converters: dual slope\n\n' +
        'Your multimeter does not need speed; it needs accuracy and steady readings next to AC power wiring. Most bench meters use a [[dual-slope ADC]] built around an [integrator](#lesson-integrator-differentiator).\n\n' +
        '1. **Run-up:** the integrator integrates the input for a fixed number of clocks, $N_1$. Its output ramps at a slope proportional to $V_{in}$.\n' +
        '2. **Run-down:** the input is replaced by a reference of opposite polarity, which ramps the integrator back to zero at a fixed slope. A counter counts the clocks, $N_2$, until the comparator sees zero.\n\n' +
        'The end point depends on $V_{in}$; the return slope does not, so $N_2$ is proportional to $V_{in}$. The resistor, the capacitor and the clock frequency affect both slopes equally and **cancel out**.' },
      { type: 'formula', tex: 'V_{in} = V_{ref} \\cdot \\frac{N_2}{N_1}', caption: 'Dual-slope conversion: only the reference and two counts matter.',
        where: [['N_1', 'fixed run-up count'], ['N_2', 'run-down count'], ['V_{ref}', 'reference voltage']] },
      { type: 'text', md:
        'Because the run-up **averages** the input, any noise that completes a whole number of cycles during it integrates to zero. Make the run-up last exactly one cycle of the power line — 16.67 ms on 60 Hz power, 20 ms where the line is 50 Hz, or 100 ms to cover both (6 cycles of one, 5 of the other) — and power-line hum simply disappears from the reading. The cost is speed: a few conversions per second.' },
      { type: 'sim', id: 'dual-slope-adc', params: { hum: true, t1: 0.015 }, caption: 'A dual-slope converter with 300 mV of 60 Hz hum and a 15 ms run-up: the readings scatter by up to ±33 mV. Change the run-up to 16.7 ms, one whole line cycle, and they settle on 1.234 V. Then move R·C drift and watch the ramps change but not the count.' },

      { type: 'example', title: 'A dual-slope meter for 60 Hz power',
        problem: 'A dual-slope ADC has a 1.000 V reference and a run-up of $N_1$ = 1000 clocks that must last exactly one cycle of the 60 Hz line. What clock frequency does it need? The run-down then takes 1234 clocks: what is the input, and how long did the whole conversion take?',
        steps: [
          'One line cycle: $T_1 = 1/60\\text{ Hz} = 16.67$ ms.',
          'Clock: $f_{clk} = N_1 / T_1 = 1000 \\times 60 = 60$ kHz.',
          'Input: $V_{in} = V_{ref} \\cdot N_2/N_1 = 1.000 \\times 1234/1000 = 1.234$ V. With 1000 run-up clocks and a 1 V reference, the count **is** the reading in millivolts.',
          'Time: $(N_1 + N_2)/f_{clk} = 2234 / 60\\text{ kHz} = 37.2$ ms. A full-scale input (1999 counts) takes 50 ms.',
        ],
        answer: '**60 kHz**, **1.234 V**, about **37 ms**. Set the simulator above to a 16.7 ms run-up and it shows exactly this conversion.' },

      { type: 'reveal', title: 'Dig deeper: sigma-delta converters', md:
        'A [[sigma-delta ADC]] turns the problem inside out. It uses a **1-bit** quantizer — a single comparator — inside a feedback loop with an integrator, running at a rate many times the signal bandwidth (oversampling). The output is a fast stream of ones and zeros whose average follows the input, a little like PWM. A digital filter then averages that stream down to, say, 24-bit samples at the wanted rate.\n\n' +
        'Oversampling spreads the quantization noise over a wide band, and the loop pushes most of it to high frequencies (noise shaping), where the digital filter throws it away. Result: very high resolution and linearity from very simple analog parts — the standard choice for audio and precision measurement. Its weakness is delay and speed: the digital filter needs many input samples for each output.' },
      { type: 'table', head: ['Type', 'Typical resolution', 'Speed', 'Strengths', 'Weaknesses'],
        rows: [
          ['Flash', '4–8 bits', 'Fastest: GS/s', 'One step; no S/H needed for many uses', '$2^n - 1$ comparators: power, size'],
          ['Tracking / counter', '8–12 bits', 'Slow to moderate', 'Very simple', 'Time depends on input; slow on steps'],
          ['Dual slope', '12–20 bits', 'Slowest: a few per second', 'Rejects power-line hum; R, C, clock cancel', 'Far too slow for signals'],
          ['SAR', '8–18 bits', 'Moderate: kS/s to MS/s', 'Fixed n-clock time; low power; the all-rounder', 'Needs an S/H and a precise DAC'],
          ['Sigma-delta', '16–24 bits', 'Moderate output rate', 'Highest resolution and linearity', 'Latency; poor for multiplexed or single-shot use'],
        ], caption: 'Rough ranges — each family keeps pushing into the others\' territory.' },
      { type: 'callout', kind: 'tip', title: 'Choosing a converter', md:
        'Start from what you measure. A thermocouple or weigh scale changes slowly and needs many bits: **sigma-delta** or **dual slope**. A microcontroller reading sensors and audio-band signals: **SAR**. Capturing nanosecond pulses: **flash** (or a pipeline of small flash stages). In every case put an **anti-aliasing filter** in front and make the signal fill the input range — a 12-bit converter used on a tenth of its range is a 9-bit converter.' },

      { type: 'text', md:
        '## Half-flash converters, DNL and missing codes\n\n' +
        'Between the flash and the SAR sits the [[Half-flash ADC|half-flash]] (subranging) converter. A small flash converter finds the upper half of the bits; a DAC turns them back into a voltage that is subtracted from the input; a second small flash converts the remainder into the lower bits. Two conversions instead of one, but an 8-bit half-flash needs only $2 \\times 15 = 30$ comparators instead of 255. Pipelined converters chain more such stages to reach 12–16 bits at tens of megasamples per second.\n\n' +
        'An ADC’s staircase is judged like a DAC’s, but from the other side. Each output code covers a range of input voltages — its **code width**, ideally exactly 1 LSB. The [[Differential non-linearity|differential non-linearity]] is how far each width differs from 1 LSB. A code whose width shrinks to zero (DNL = −1 LSB) is never produced for any input: a **[[Missing code|missing code]]**. A SAR converter whose internal DAC is not monotonic misses codes in just this way, so data sheets often promise “no missing codes” to a stated number of bits — which may be fewer than the converter’s nominal resolution.\n\n' +
        'The **conversion time** is the time from the start command to a valid result. The highest sample rate is set by the conversion time plus the sample-and-hold’s acquisition time: $f_{s(max)} = 1 / (t_{acq} + t_{conv})$.' },
      { type: 'check', question: { type: 'numeric', q: 'How many comparators does a 10-bit half-flash converter need if each of its two flash stages resolves 5 bits?', answer: 62, tolerance: 0,
        calc: '2*(2^5-1)',
        explain: 'Each 5-bit flash needs $2^5 - 1 = 31$ comparators; two of them need **62** — against 1023 for a 10-bit full flash.' } },

      { type: 'text', md:
        '## Connecting an ADC to a processor\n\n' +
        'A converter on a processor’s bus works through a short **handshake** on three control lines:\n\n' +
        '1. The processor pulses **start of conversion** (SOC, also called START or CONVST). The sample-and-hold freezes the input and conversion begins.\n' +
        '2. The ADC signals that it is busy, then raises **[[End of conversion|end of conversion]]** (EOC) when the result is ready. The processor either waits for it as an interrupt or polls it.\n' +
        '3. The processor asserts **output enable** (OE). The ADC’s [[Tri-state buffer|tri-state]] outputs drive the data bus while the processor reads the number, then let go again — exactly the bus rules of [Gate outputs and interfacing](#lesson-gate-outputs-interfacing).\n\n' +
        'Measuring many signals with one converter gives a **[[Data acquisition system|data acquisition system]]**: each sensor has its own amplifier and anti-aliasing filter, an **analog multiplexer** chooses one channel at a time, and the sample-and-hold and ADC convert it. The processor sets the channel address, runs the handshake, stores the result and moves on. Classic converters such as the ADC0809 put the multiplexer, the SAR converter and the tri-state outputs on one chip; most microcontrollers now contain the whole system.\n\n' +
        'The catch is that the channels **share** the converter’s speed. Eight channels on a converter that manages 40,000 conversions per second get 5,000 samples per second each — and by Nyquist, each channel’s filter must remove everything above 2.5 kHz.' },
      { type: 'figure', svg: dasSvg(), caption: 'A data acquisition system. One sample-and-hold and one ADC serve every channel; the processor chooses the channel, starts each conversion, waits for EOC and enables the ADC’s outputs onto the data bus.' },

      { type: 'text', md: '## Build it yourself\n\nOne comparator with one threshold is a 1-bit converter: a single rung of the flash ADC. The **analog circuit builder** has one ready, with a pot to set the threshold.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'comparator', height: 400 }, title: 'One rung of a flash converter',
        caption: 'The input is a 1 kHz sine that swings from 0.5 V to 4.5 V, and the pot starts at mid-travel: a 2.5 V threshold, so the output is high for half of each cycle. Select the pot and drag its slider until the wire to the − input reads 3.75 V (hover over it): the output is now high for only about 28 % of each cycle, so the LED is lit for that much less of the time. The 3-bit flash converter in this lesson is seven of these comparators, with thresholds one step apart, followed by a priority encoder.' },

      { type: 'keypoints', items: [
        'Sample faster than twice the highest signal frequency; anything above $f_s/2$ aliases to $|f_{in} - k f_s|$ and cannot be removed afterward — filter it out first.',
        'A sample-and-hold freezes the input during conversion; acquisition time, aperture time and droop describe it.',
        'Quantization error is within ±½ LSB; the ideal SNR is $6.02n + 1.76$ dB, about 6 dB per bit.',
        'Flash: $2^n - 1$ comparators and a priority encoder, fastest. SAR: binary search, $n$ clocks. Dual slope: $V_{in} = V_{ref} N_2/N_1$, slow but immune to drift and power-line hum. Sigma-delta: oversampling and noise shaping for the most bits.',
      ] },
    ],
    quiz: [
      { type: 'gen', exercise: 'alias-frequency' },
      { type: 'mcq', q: 'An audio system must capture signals up to 20 kHz. Why is 44.1 kHz used rather than exactly 40 kHz?', choices: ['To leave room for a real anti-aliasing filter to roll off between 20 kHz and $f_s/2$', 'Because the Nyquist rate is $2.2 \\times f_{max}$', 'To make the quantization error smaller', 'Because a SAR converter needs 10 % extra clocks'], answer: 0,
        explain: 'No filter can pass 20 kHz and block 20.001 kHz. Sampling a bit faster moves $f_s/2$ up to 22.05 kHz, giving the filter a band in which to fall.' },
      { type: 'tf', q: 'An alias can be removed by a digital filter after the ADC, because it has a different frequency from the real signal.', answer: false,
        explain: 'After sampling, the alias **is** a signal at the lower frequency — the samples are identical to those of a real one. It must be removed by an analog filter before sampling.' },
      { type: 'gen', exercise: 'quantization-snr' },
      { type: 'numeric', q: 'How many comparators does a 6-bit flash ADC need?', answer: 63, unit: '', tolerance: 0, calc: '2^6-1',
        explain: '$2^6 - 1 = 63$: one per threshold between the 64 codes.' },
      { type: 'gen', exercise: 'sar-conversion' },
      { type: 'order', q: 'Put the steps of one successive-approximation conversion in order.', items: ['Sample and hold the input', 'Set the MSB to 1 and clear the other bits', 'Compare the DAC output with the held input', 'Keep or clear the bit just tried', 'Try the next lower bit, until the LSB is done'],
        explain: 'Each bit is tried, compared and decided before moving down one bit; the held input must stay put for all n clocks.' },
      { type: 'gen', exercise: 'dual-slope-reading' },
      { type: 'mcq', q: 'Why does a dual-slope ADC with a 100 ms run-up reject both 50 Hz and 60 Hz hum?', choices: ['100 ms is a whole number of cycles of both (5 and 6), so the hum integrates to zero', 'The integrator capacitor blocks AC', 'The reference voltage cancels the hum', 'The comparator ignores frequencies below 100 Hz'], answer: 0,
        explain: 'The run-up averages the input. Any sine that completes a whole number of cycles in that time averages to zero: 100 ms holds exactly 5 cycles of 50 Hz and 6 of 60 Hz.' },
      { type: 'numeric', q: 'A 16-channel data acquisition system uses one ADC that needs 20 µs per channel, including acquisition and conversion. What is the highest sample rate for each channel?', answer: 3125, unit: 'S/s', tolerance: 0.01,
        calc: [{ expr: '1/20e-6', label: 'Conversions per second' }, { expr: 'Ans/16', label: 'Per channel' }],
        explain: 'The ADC manages $1 / 20\\text{ µs} = 50,000$ conversions per second, shared by 16 channels: **3125 samples per second** each. Each channel’s anti-aliasing filter must therefore cut off well below 1.56 kHz.' },
      { type: 'match', q: 'Match each converter type to its best-known feature.', pairs: [
        ['Flash', 'Fastest, needs 2ⁿ − 1 comparators'],
        ['SAR', 'Binary search, one bit per clock'],
        ['Dual slope', 'Integrates; R, C and clock cancel'],
        ['Sigma-delta', 'Oversampling 1-bit loop, very high resolution'],
      ], explain: 'Speed, all-round efficiency, drift and hum immunity, and resolution: one strength each.' },
      { type: 'numeric', q: 'A bench meter for 60 Hz power uses a dual-slope ADC whose run-up lasts exactly one line cycle, with $N_1$ = 2000 clocks. What clock frequency does it need?', answer: 120, unit: 'kHz', tolerance: 0.01, calc: '2000*60',
        explain: 'One 60 Hz cycle lasts $1/60$ s = 16.67 ms, so 2000 clocks must fit into it: $f_{clk} = N_1 / T_1 = 2000 \\times 60 = 120$ kHz. Any hum at 60 Hz (or its harmonics) then completes whole cycles during the run-up and averages to zero.' },
    ],
  });
})();
