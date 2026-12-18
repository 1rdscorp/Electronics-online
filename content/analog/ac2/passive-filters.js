/* AC networks — lesson: Passive filters and decibels */
(function () {
  'use strict';
  const S = EL.ac2Svg;
  const C = S.c;

  /**
   * Small filter schematics. Each entry: {title, series:[kinds], shunt:[kinds], note}
   * kinds: 'R', 'C', 'L'. Series parts sit in the top line; shunt parts go from the output node to ground.
   */
  function filtersSvg(list, nw, label) {
    const cw = 160, ch = 164;
    const cols = nw ? 2 : list.length;
    const rows = Math.ceil(list.length / cols);
    const part = (k, x1, y1, x2, y2) => (k === 'R' ? S.res(x1, y1, x2, y2, C.analog) : k === 'L' ? S.ind(x1, y1, x2, y2, C.field) : S.cap(x1, y1, x2, y2, C.good));
    let b = '';
    list.forEach((it, n) => {
      const dx = (n % cols) * cw + 4, dy = Math.floor(n / cols) * ch;
      const yt = dy + 44, yb = dy + 118, xn = dx + 112;
      b += S.t(dx + cw / 2 - 4, dy + 16, it.title, C.ink, 'middle', 12.5, 700);
      b += S.circle(dx + 12, yt, 3.5, C.wire, 1.6, 'var(--c-sim-bg)') + S.circle(dx + 12, yb, 3.5, C.wire, 1.6, 'var(--c-sim-bg)');
      b += S.circle(dx + 146, yt, 3.5, C.wire, 1.6, 'var(--c-sim-bg)') + S.circle(dx + 146, yb, 3.5, C.wire, 1.6, 'var(--c-sim-bg)');
      b += S.t(dx + 12, yb + 20, 'in', C.muted, 'middle', 11, 600) + S.t(dx + 146, yb + 20, 'out', C.muted, 'middle', 11, 600);
      // series chain from x = dx+16 to xn
      const sx0 = dx + 16, sx1 = xn;
      const seg = (sx1 - sx0) / it.series.length;
      it.series.forEach((k, i) => (b += part(k, sx0 + i * seg, yt, sx0 + (i + 1) * seg, yt)));
      b += S.line(xn, yt, dx + 142, yt);
      // shunt chain from the node down to ground
      const hy0 = yt, hy1 = yb;
      const hs = (hy1 - hy0) / it.shunt.length;
      it.shunt.forEach((k, i) => (b += part(k, xn, hy0 + i * hs, xn, hy0 + (i + 1) * hs)));
      b += S.line(dx + 16, yb, dx + 142, yb);
      b += S.dot(xn, yt) + S.dot(xn, yb);
      it.series.forEach((k, i) => (b += S.t(sx0 + (i + 0.5) * seg, yt - 14, k, k === 'R' ? C.analog : k === 'L' ? C.field : C.good, 'middle', 12, 700)));
      it.shunt.forEach((k, i) => (b += S.t(xn + 16, hy0 + (i + 0.5) * hs + 4, k, k === 'R' ? C.analog : k === 'L' ? C.field : C.good, 'start', 12, 700)));
      if (it.note) b += S.t(dx + cw / 2 - 4, yb + 38, it.note, C.muted, 'middle', 10.5, 600);
    });
    return S.svg(cols * cw + 8, rows * ch, label, b);
  }
  const FIRST = [
    { title: 'RC low-pass', series: ['R'], shunt: ['C'], note: 'C shorts high f' },
    { title: 'RC high-pass', series: ['C'], shunt: ['R'], note: 'C blocks low f' },
    { title: 'RL low-pass', series: ['L'], shunt: ['R'], note: 'L blocks high f' },
    { title: 'RL high-pass', series: ['R'], shunt: ['L'], note: 'L shorts low f' },
  ];
  const SECOND = [
    { title: 'Band-pass', series: ['L', 'C'], shunt: ['R'], note: 'LC is a short at f₀' },
    { title: 'Band-stop (notch)', series: ['R'], shunt: ['L', 'C'], note: 'LC shorts the output at f₀' },
  ];

  /* T, π and L attenuator pads between a source and a load (drawn once, theme colors). */
  function padsSvg() {
    const term = (x, y) => S.circle(x, y, 3.4, S.c.wire, 1.6, 'var(--c-sim-bg)');
    const yT = 52, yB = 140;
    const lab = (x, y, a, b, anchor) => S.t(x, y, S.sub(a, b), S.c.ink, anchor || 'middle', 13);
    let b = '';
    // (a) T pad
    b += term(20, yT) + term(20, yB) + term(200, yT) + term(200, yB);
    b += S.res(24, yT, 104, yT) + S.res(116, yT, 196, yT) + S.line(104, yT, 116, yT) + S.dot(110, yT) + S.res(110, yT, 110, yB) + S.line(24, yB, 196, yB) + S.dot(110, yB);
    b += lab(64, yT - 16, 'R', '1') + lab(156, yT - 16, 'R', '1') + lab(124, 100, 'R', '2', 'start');
    b += S.t(110, 178, '(a) T pad', S.c.muted, 'middle', 12.5, 500);
    // (b) π pad
    b += term(240, yT) + term(240, yB) + term(420, yT) + term(420, yB);
    b += S.line(244, yT, 270, yT) + S.res(270, yT, 390, yT) + S.line(390, yT, 416, yT) + S.dot(270, yT) + S.dot(390, yT);
    b += S.res(270, yT, 270, yB) + S.res(390, yT, 390, yB) + S.line(244, yB, 416, yB) + S.dot(270, yB) + S.dot(390, yB);
    b += lab(330, yT - 16, 'R', 's') + lab(284, 100, 'R', 'p', 'start') + lab(376, 100, 'R', 'p', 'end');
    b += S.t(330, 178, '(b) π pad', S.c.muted, 'middle', 12.5, 500);
    // (c) L pad
    b += term(460, yT) + term(460, yB) + term(640, yT) + term(640, yB);
    b += S.res(464, yT, 570, yT) + S.line(570, yT, 636, yT) + S.dot(596, yT) + S.res(596, yT, 596, yB) + S.line(464, yB, 636, yB) + S.dot(596, yB);
    b += lab(517, yT - 16, 'R', 's') + lab(610, 100, 'R', 'p', 'start');
    b += S.t(550, 178, '(c) L pad', S.c.muted, 'middle', 12.5, 500);
    [20, 240, 460].forEach((x) => (b += S.t(x + 2, 32, 'in', S.c.muted, 'start', 11.5, 500)));
    [200, 420, 640].forEach((x) => (b += S.t(x - 2, 32, 'out', S.c.muted, 'end', 11.5, 500)));
    return S.svg(660, 190, 'Three resistive attenuator pads. (a) A T pad: two equal series resistors R1 with a shunt resistor R2 from their junction to the common line. (b) A pi pad: a series resistor Rs with equal shunt resistors Rp at each end. (c) An L pad: one series resistor Rs and one shunt resistor Rp across the output', b);
  }

  EL.lesson({
    id: 'passive-filters',
    subcategory: 'ac-circuits',
    title: 'Passive filters and decibels',
    summary: 'Measure gains and losses in decibels, then build filters from R, C and L: low-pass and high-pass sections with their cutoff frequency and 20 dB-per-decade roll-off, Bode plots of magnitude and phase, resonant band-pass and notch filters, and the everyday coupling, bypass and anti-hum circuits that use them.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Express power and voltage ratios in decibels, and use dBm',
      'Identify RC and RL low-pass and high-pass filters and calculate their cutoff frequency',
      'Calculate a first-order filter’s output and phase shift at any frequency',
      'Read and sketch a Bode plot, including the −3 dB point and the 20 dB/decade roll-off',
      'Explain how series LC circuits make band-pass and band-stop filters, and where filters are used',
    ],
    references: [
      { book: 'grob', where: 'Chapter 26, Filters: 26-4 coupling capacitors, 26-5 bypass capacitors, 26-7 low-pass filters, 26-8 high-pass filters, 26-10 decibels and frequency response curves, 26-11 resonant filters, 26-12 interference filters' },
      { book: 'floyd', where: 'Chapter 10, section 10-8 (the RC circuit as a filter); Chapter 12, section 12-8 (RL applications); Chapter 13, sections 13-4 and 13-7 (resonant filters, with the decibel)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.31 Lecture on Decibels; 2.32 Input and Output Impedance; 2.33 Two-Port Networks and Filters, including 2.33.1 Filters and 2.33.2 Attenuators)' },
    ],
    tags: ['filter', 'decibel', 'cutoff frequency', 'bode plot', 'roll-off', 'band-pass', 'notch'],
    blocks: [
      {
        type: 'text',
        md:
          'A capacitor’s reactance falls as frequency rises and a coil’s rises. Put either one in a voltage divider with a resistor and the division ratio depends on frequency: some frequencies get through, others are held back. That is a **filter**, and it is one of the most common jobs in electronics — separating bass from treble in a loudspeaker, removing power-line hum from audio, keeping radio interference out of a power supply, letting a signal through from one stage to the next while stopping its DC.\n\n' +
          'Filters squeeze signals across huge ranges of size and frequency, so we first need a scale that can cope with that: the decibel.',
      },
      { type: 'text', md: '## Decibels' },
      {
        type: 'text',
        md:
          'A filter might pass a signal at full strength and cut another to a ten-thousandth. Ratios like that are awkward to write and to combine, so we take their logarithm. The [[decibel]] turns ×10 into +10 dB of power, ×100 into +20 dB, and turns **multiplying** gains of stages in a chain into **adding** their decibels.',
      },
      {
        type: 'formula',
        tex: 'G_{dB} = 10 \\log_{10}\\frac{P_2}{P_1} \\qquad G_{dB} = 20 \\log_{10}\\frac{V_2}{V_1}',
        caption: 'Gain (or loss, when negative) in decibels',
        where: [
          ['P_2/P_1', 'ratio of output to input power'],
          ['V_2/V_1', 'ratio of output to input voltage (both across the same resistance)'],
        ],
      },
      {
        type: 'reveal',
        title: 'Why 20 for voltages?',
        md: 'Power in a resistance is $V^2/R$, so a power ratio is the square of the voltage ratio: $10\\log(V_2^2/V_1^2) = 20\\log(V_2/V_1)$. The two formulas give the same number of decibels for the same change, as long as both voltages are measured across the same resistance. In filter work we usually use the voltage form for convenience even when that is only roughly true.',
      },
      {
        type: 'table',
        head: ['Voltage ratio', 'Power ratio', 'Decibels'],
        rows: [
          ['10', '100', '+20 dB'],
          ['2', '4', '+6 dB'],
          ['1.414', '2', '+3 dB'],
          ['1', '1', '0 dB'],
          ['0.707', '0.5', '−3 dB'],
          ['0.5', '0.25', '−6 dB'],
          ['0.1', '0.01', '−20 dB'],
          ['0.01', '0.0001', '−40 dB'],
        ],
        caption: 'Worth memorizing: −3 dB is half power (0.707 of the voltage), −6 dB is half the voltage, −20 dB is a tenth of the voltage.',
      },
      {
        type: 'text',
        md:
          'Decibels describe ratios, but adding a reference turns them into absolute levels. The most common is [[dBm]]: decibels relative to one milliwatt. 0 dBm = 1 mW, +30 dBm = 1 W, −30 dBm = 1 µW. In a 600 Ω audio line 0 dBm is 0.775 V; in a 50 Ω radio system it is 0.224 V.',
      },
      {
        type: 'example',
        title: 'Adding decibels along a chain',
        problem: 'A filter passes 0.5 V of a 5 V signal, and the amplifier after it has a voltage gain of 20. What are the two gains in dB, and the overall gain?',
        steps: [
          'Filter: $20\\log(0.5/5) = 20\\log(0.1) = -20$ dB.',
          'Amplifier: $20\\log(20) = +26.0$ dB.',
          'Overall: $-20 + 26 = +6$ dB, a voltage gain of 2. Check by multiplying: $0.1 \\times 20 = 2$. ✓',
        ],
        answer: '−20 dB, +26 dB, overall +6 dB',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'The output of an attenuator is one quarter of its input voltage. What is its gain in dB?',
          answer: -12.04,
          unit: 'dB',
          tolerance: 0.02,
          calc: '20*log(0.25)',
          explain: '$20\\log_{10}(0.25) = -12.0$ dB — two halvings of the voltage, −6 dB each.',
        },
      },
      { type: 'text', md: '## First-order low-pass and high-pass filters' },
      { type: 'figure', svg: filtersSvg(FIRST, false, 'Four first-order filters: RC and RL low-pass and high-pass'), svgNarrow: filtersSvg(FIRST, true, 'Four first-order filters: RC and RL low-pass and high-pass'), caption: 'The four first-order filters. Each is a voltage divider in which one part’s reactance changes with frequency.' },
      {
        type: 'text',
        md:
          'Take the **RC [[low-pass filter]]**: a resistor in series, with the output taken across a capacitor. At low frequencies $X_C$ is huge, the capacitor barely loads the output and almost all of the input appears there. At high frequencies $X_C$ is small and the capacitor shorts the output to ground. Swap the parts round — capacitor in series, output across the resistor — and you get a **[[high-pass filter]]**: the capacitor blocks low frequencies and lets high ones through. Coils do the opposite job to capacitors, so in the RL versions L sits in series for low-pass and across the output for high-pass.\n\n' +
          'The boundary is the [[cutoff frequency]]: where the reactance equals the resistance, the output is 0.707 of the input (−3 dB), the same half-power point you met in resonance.',
      },
      {
        type: 'formula',
        tex: 'f_c = \\frac{1}{2\\pi R C} \\qquad f_c = \\frac{R}{2\\pi L}',
        caption: 'Cutoff frequency of an RC section and of an RL section',
        where: [
          ['f_c', 'cutoff (−3 dB, corner) frequency in hertz'],
          ['R, C, L', 'resistance in ohms, capacitance in farads, inductance in henrys'],
        ],
      },
      {
        type: 'formula',
        tex: '\\text{low-pass: } \\frac{V_{out}}{V_{in}} = \\frac{1}{\\sqrt{1 + (f/f_c)^2}} \\qquad \\phi = -\\arctan\\frac{f}{f_c} \\qquad \\text{high-pass: } \\frac{V_{out}}{V_{in}} = \\frac{f/f_c}{\\sqrt{1 + (f/f_c)^2}} \\qquad \\phi = 90° - \\arctan\\frac{f}{f_c}',
        caption: 'Output and phase of any first-order section (RC or RL)',
        where: [
          ['f/f_c', 'how far the frequency is from cutoff'],
          ['\\phi', 'phase of the output relative to the input; negative means the output lags'],
        ],
      },
      {
        type: 'sim',
        id: 'filter-bode',
        params: { type: 'lp', build: 'RC', R: 1000, C: 100e-9, f: 1000 },
        caption: 'An RC low-pass filter with its [[Bode plot]]. Drag the frequency through cutoff: the output shrinks and slips behind the input on the two screens. Switch to RL or high-pass and compare.',
      },
      {
        type: 'example',
        title: 'Output of a low-pass filter above cutoff',
        problem: 'An RC low-pass filter has R = 1 kΩ and C = 100 nF. Find its cutoff frequency, and its output (as a ratio and in dB) and phase shift at 10 kHz.',
        steps: [
          '$f_c = 1/(2\\pi \\times 1000 \\times 100 \\times 10^{-9}) = 1592$ Hz.',
          '$f/f_c = 10\\,000/1592 = 6.28$.',
          '$V_{out}/V_{in} = 1/\\sqrt{1 + 6.28^2} = 1/6.36 = 0.157$, or $20\\log(0.157) = -16.1$ dB.',
          '$\\phi = -\\arctan(6.28) = -81°$: the output lags the input by 81°.',
        ],
        answer: '$f_c$ = 1.59 kHz; at 10 kHz the output is 0.157 of the input (−16.1 dB), lagging by 81°',
      },
      { type: 'text', md: '## Bode plots and roll-off' },
      {
        type: 'text',
        md:
          'A [[Bode plot]] draws the gain in dB and the phase against frequency on a logarithmic axis. On those scales a first-order filter becomes almost two straight lines: flat at 0 dB in the [[passband]], then falling steadily at **20 dB per [[decade]]** — every tenfold step in frequency cuts the output by a further factor of ten. The two lines meet at $f_c$, where the true curve is 3 dB below the corner. That steady slope is the filter’s [[roll-off]].',
      },
      {
        type: 'table',
        head: ['$f / f_c$', 'Low-pass $V_{out}/V_{in}$', 'Gain', 'Phase'],
        rows: [
          ['0.1', '0.995', '−0.04 dB', '−5.7°'],
          ['0.5', '0.894', '−1.0 dB', '−26.6°'],
          ['1', '0.707', '**−3.0 dB**', '**−45°**'],
          ['2', '0.447', '−7.0 dB', '−63.4°'],
          ['10', '0.0995', '−20.0 dB', '−84.3°'],
          ['100', '0.0100', '−40.0 dB', '−89.4°'],
        ],
        caption: 'A first-order low-pass filter at a few frequencies. Beyond about $2f_c$ each decade costs 20 dB. A high-pass filter is the mirror image: swap $f/f_c$ for $f_c/f$ and the phase runs from +90° down to 0°.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A first-order RC low-pass filter has its cutoff at 2 kHz. Roughly what is its gain at 200 kHz?',
          choices: ['−3 dB', '−20 dB', '−40 dB', '−100 dB'],
          answer: 2,
          calc: { expr: '-20*log(200e3/2e3)', label: '−20 dB for each decade above cutoff' },
          explain: '200 kHz is two decades above cutoff. At 20 dB per decade the response is about −40 dB, a voltage ratio of 0.01.',
        },
      },
      {
        type: 'reveal',
        title: '6 dB per octave, and steeper filters',
        md: 'Twenty decibels per decade is the same slope as about 6 dB per [[octave]] (each doubling of frequency halves the output). One RC or RL section can do no better. Two sections in a row — for example an L in series and a C across the output — give a **second-order** filter that rolls off at 40 dB per decade; three give 60 dB per decade. Steep filters for audio and radio are built this way, or with op-amps (active filters), which you will meet later.',
      },
      { type: 'text', md: '## Band-pass and band-stop filters' },
      {
        type: 'text',
        md:
          'A series LC circuit has almost zero impedance at its resonant frequency and a large impedance either side of it. (The resonance lesson called that frequency $f_r$; as the center of a filter’s band it is usually written $f_0$.) Put it in series with the signal, feeding a resistor, and only frequencies near $f_0$ get through: a **[[band-pass filter]]**. Put it across the output, after a series resistor, and it shorts out frequencies near $f_0$ while the rest pass: a **[[band-stop filter]]**, or notch. The width of the band is set by the resistance, exactly as in resonance: $BW = f_0/Q = R/(2\\pi L)$.',
      },
      { type: 'figure', svg: filtersSvg(SECOND, false, 'Band-pass and band-stop filters built from a series LC circuit and a resistor'), caption: 'Second-order filters built from a series LC circuit: pass a band, or notch one out.' },
      {
        type: 'sim',
        id: 'filter-bode',
        params: { type: 'bs', R: 100, C: 100e-9, L: 0.01, f: 3000 },
        caption: 'A notch filter tuned to 5.03 kHz. Sweep through the notch and watch the output almost vanish. Switch to band-pass and change R to make the band wider or narrower.',
      },
      { type: 'text', md: '## Filters at work' },
      {
        type: 'table',
        head: ['Circuit', 'Filter type', 'Design rule'],
        rows: [
          ['[[Coupling capacitor]] between stages', 'High-pass (the capacitor and the next stage’s input resistance)', 'Put $f_c$ well below the lowest signal frequency'],
          ['[[Bypass capacitor]] across an emitter resistor or supply rail', 'Low-pass for the DC, short for the AC', '$X_C$ at least ten times smaller than the resistance it bypasses'],
          ['Hum filter in audio', 'Band-stop (notch) at 60 Hz (50 Hz where the line is 50 Hz)', 'Narrow notch so nearby music is untouched'],
          ['Loudspeaker crossover', 'Low-pass to the woofer, high-pass to the tweeter', 'Both cutoffs at the crossover frequency'],
          ['Power-line interference filter', 'Low-pass (series chokes, capacitors across the line)', 'Pass 60 Hz, block radio frequencies'],
        ],
      },
      {
        type: 'example',
        title: 'Choosing a coupling capacitor',
        problem: 'A coupling capacitor feeds an amplifier whose input resistance is 10 kΩ. The lowest signal frequency is 20 Hz. What capacitance puts the cutoff at 20 Hz, and what would you fit?',
        steps: [
          'The capacitor and the 10 kΩ input form a high-pass filter: $C = 1/(2\\pi f_c R) = 1/(2\\pi \\times 20 \\times 10\\,000) = 796$ nF.',
          'At 20 Hz itself that would already lose 3 dB, so choose a larger standard value. With 1 µF, $f_c = 15.9$ Hz; with 10 µF, $f_c = 1.6$ Hz — then 20 Hz passes essentially untouched.',
        ],
        answer: 'About 0.8 µF gives $f_c$ = 20 Hz; in practice fit 1 µF or (better) 10 µF',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Keep the cutoff a decade away',
        md: 'A first-order filter is gentle: at its cutoff it already costs 3 dB and 45° of phase. If a signal band must pass cleanly, place $f_c$ about ten times beyond the edge of the band; if something must be removed, remember that one section only attenuates it by 20 dB per decade.',
      },
      { type: 'text', md: '## Input and output impedance, and attenuators' },
      {
        type: 'text',
        md:
          'Every stage in a signal chain has an **[[input impedance]]** — what the previous stage sees when it looks in — and an **[[output impedance]]** — the [Thévenin](#lesson-thevenin-norton) resistance in series with the stage’s own signal. Joining two stages makes a voltage divider: only part of the open-circuit signal arrives.\n\n' +
          'For **voltage** signals (audio, sensors, logic) the rule is *low out, high in*: make the input impedance at least ten times the output impedance driving it, and less than 1 dB is lost. This is called **bridging**. For **power** transfer, and for fast signals on cables (50 Ω in radio and test gear, 75 Ω for video), the impedances are **matched** instead — equal — which delivers the most power and stops reflections, at the cost of half the voltage. A function generator with a 50 Ω output is a classic trap: its display usually assumes a 50 Ω load, so a high-impedance scope input sees twice the amplitude you set.',
      },
      {
        type: 'formula',
        tex: 'V_{in} = V_S\\,\\frac{Z_{in}}{Z_{out} + Z_{in}}',
        where: [
          ['V_S', 'open-circuit signal of the driving stage'],
          ['Z_{out}', 'output impedance of the driving stage'],
          ['Z_{in}', 'input impedance of the stage it drives'],
          ['V_{in}', 'the signal that actually arrives'],
        ],
      },
      {
        type: 'text',
        md:
          'Sometimes a signal must be made *smaller* by an exact amount: to protect an input, to set levels in a mixer, to quieten a tweeter. An **[[attenuator]]** (a *pad*) is a resistor network that does it. The simplest is a divider, the **L pad**. Used in a matched system it can be designed to look like the right impedance from one side only. The symmetrical **T** and **π pads** give the wanted loss *and* keep both the input and the output impedance equal to the system impedance $Z_0$, so they can be dropped into a 50 Ω or 600 Ω line without upsetting anything. With $K$ the voltage ratio ($K = 10^{\\text{dB}/20}$):',
      },
      { type: 'figure', svg: padsSvg(), caption: 'Attenuator pads. The T and π pads are symmetrical and match $Z_0$ at both ends; the L pad matches at its input only.' },
      {
        type: 'formula',
        tex: '\\text{T:}\\ R_1 = Z_0\\frac{K-1}{K+1},\\ R_2 = \\frac{2Z_0K}{K^2-1} \\qquad \\pi\\text{:}\\ R_p = Z_0\\frac{K+1}{K-1},\\ R_s = Z_0\\frac{K^2-1}{2K} \\qquad \\text{L:}\\ R_s = Z_0\\frac{K-1}{K},\\ R_p = \\frac{Z_0}{K-1}',
        where: [
          ['K', 'voltage ratio, input to output: $10^{\\text{loss in dB}/20}$'],
          ['Z_0', 'system impedance (source and load)'],
          ['R_1, R_2', 'T pad: each series arm, and the shunt arm'],
          ['R_s, R_p', 'π and L pads: series and shunt resistors'],
        ],
      },
      {
        type: 'example',
        title: 'A 10 dB pad for 50 Ω test gear',
        problem: 'Design a 10 dB π pad for a 50 Ω system, then check that it presents 50 Ω when the far end is terminated in 50 Ω.',
        steps: [
          '$K = 10^{10/20} = 3.162$.',
          'Shunt arms: $R_p = 50 \\times (3.162 + 1)/(3.162 - 1) = 96.2\\ \\Omega$. Series arm: $R_s = 50 \\times (3.162^2 - 1)/(2 \\times 3.162) = 71.2\\ \\Omega$.',
          'Check: $96.2 \\parallel 50 = 32.9\\ \\Omega$; add 71.2 to get 104.1 Ω; $96.2 \\parallel 104.1 = 50.0\\ \\Omega$. And the output is $32.9/104.1 = 0.316$ of the input: exactly −10 dB.',
        ],
        answer: '$R_p$ = 96.2 Ω (two of them) and $R_s$ = 71.2 Ω; in practice 100 Ω and 68 Ω come within a fraction of a dB.',
      },
      { type: 'check', question: { type: 'numeric', q: 'A sensor with an output impedance of 2 kΩ drives an amplifier whose input impedance is 20 kΩ. What is the change in level, in dB, compared with the sensor’s open-circuit signal? (A loss is negative.)', answer: -0.8279, unit: 'dB', tolerance: 0.02, calc: '20*log(20e3/(2e3+20e3))', hint: 'Use the divider $Z_{in}/(Z_{out} + Z_{in})$, then $20\\log$.', explain: '$20\\log(20/22) = -0.83$ dB: the ten-to-one bridging rule keeps the loss under 1 dB.' } },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Grob’s Chapter 26 covers coupling and bypass capacitors (26-4, 26-5), low-pass and high-pass filters (26-7, 26-8), decibels and response curves (26-10), resonant filters (26-11) and interference filters (26-12). Floyd treats the RC circuit as a filter in section 10-8 and resonant band-pass and band-stop filters, with the decibel, in sections 13-4 and 13-7.',
      },
      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'rc-low-pass', height: 400 }, title: 'A low-pass filter with a scope and a Bode plot',
        caption: 'Select the generator and change its frequency: below the cut-off the two traces match, above it the output shrinks and lags. The Bode plot tab shows the whole response at once.' },
      {
        type: 'keypoints',
        items: [
          'Decibels: $10\\log(P_2/P_1)$ or $20\\log(V_2/V_1)$. −3 dB = half power, −6 dB = half voltage, −20 dB = a tenth of the voltage. dBm is relative to 1 mW.',
          'Low-pass passes low frequencies (R then C across the output, or L then R); high-pass passes high frequencies (C then R, or R then L).',
          'Cutoff: $f_c = 1/(2\\pi RC)$ or $R/(2\\pi L)$, where the output is 0.707 of the input (−3 dB) and shifted 45°.',
          'Beyond cutoff a first-order section rolls off at 20 dB per decade (6 dB per octave); the phase heads toward ±90°.',
          'A Bode plot shows gain in dB and phase against log frequency; straight-line asymptotes meet at $f_c$.',
          'A series LC makes a band-pass filter (in series with the signal) or a notch (across the output); $BW = R/(2\\pi L)$.',
        ],
      },
    ],
    quiz: [
      { type: 'numeric', q: 'A power ratio of 1000 is how many decibels?', answer: 30, unit: 'dB', tolerance: 0.01, calc: '10*log(1000)', explain: '$10\\log_{10}(1000) = 10 \\times 3 = 30$ dB.' },
      { type: 'numeric', q: 'An amplifier turns 20 mV into 1 V. What is its voltage gain in dB?', answer: 33.98, unit: 'dB', tolerance: 0.01, calc: [{ expr: '1/20e-3', label: 'Voltage ratio' }, { expr: '20*log(Ans)', label: 'Gain in dB' }], explain: 'The ratio is 50; $20\\log_{10}(50) = 34.0$ dB.' },
      { type: 'tf', q: 'At the cutoff frequency of a first-order filter the output voltage is 70.7 % of its passband value.', answer: true, explain: 'That is the definition of the −3 dB (half-power) point: $1/\\sqrt{2} = 0.707$.' },
      { type: 'numeric', q: 'An RC filter uses 4.7 kΩ and 10 nF. What is its cutoff frequency?', answer: 3386, unit: 'Hz', tolerance: 0.02, calc: '1/(2*pi*4.7e3*10e-9)', explain: '$f_c = 1/(2\\pi \\times 4700 \\times 10 \\times 10^{-9}) = 3.39$ kHz.' },
      {
        type: 'mcq',
        q: 'In an RC **high-pass** filter, where is the output taken?',
        choices: ['Across the capacitor', 'Across the resistor', 'Across the input', 'Between the capacitor and the source'],
        answer: 1,
        explain: 'The capacitor is in series and blocks low frequencies; the output is taken across the resistor, which sees the high frequencies the capacitor lets through.',
      },
      {
        type: 'multi',
        q: 'At the cutoff frequency of a first-order RC low-pass filter, which are true?',
        choices: ['$X_C = R$', 'The gain is −3 dB', 'The output lags the input by 45°', 'The output power is a quarter of the input power'],
        answer: [0, 1, 2],
        explain: 'At $f_c$ the reactance equals the resistance, the output is 0.707 of the input (−3 dB, half power — not a quarter) and the phase is −45°.',
      },
      {
        type: 'match',
        q: 'Match each job with the filter that does it.',
        pairs: [
          ['Remove 60 Hz hum from an audio signal', 'Band-stop (notch)'],
          ['Pick one station from many', 'Band-pass'],
          ['Pass an AC signal but block the DC level', 'High-pass'],
          ['Smooth the output of a rectifier', 'Low-pass'],
        ],
        explain: 'A notch removes a single frequency; a band-pass picks one out; a coupling capacitor is a high-pass; smoothing keeps the DC and removes the ripple — a low-pass.',
      },
      { type: 'numeric', q: 'Express 100 mW in dBm.', answer: 20, unit: 'dBm', tolerance: 0.01, calc: '10*log(100e-3/1e-3)', explain: '$10\\log_{10}(100\\text{ mW}/1\\text{ mW}) = 10\\log_{10}(100) = 20$ dBm.' },
      { type: 'gen', exercise: 'db-voltage-ratio' },
      { type: 'gen', exercise: 'rc-filter-output' },
      { type: 'numeric', q: 'An 8 Ω tweeter is 6 dB too loud for its woofer. An L pad will cut it while the amplifier still sees 8 Ω. With $K = 10^{6/20} = 1.995$, what series resistor is needed?', answer: 3.991, unit: 'Ω', tolerance: 0.02, calc: [{ expr: '10^(6/20)', label: 'K' }, { expr: '8*(Ans-1)/Ans', label: '$R_s$' }], explain: '$R_s = Z(K-1)/K = 8 \\times 0.995/1.995 = 3.99\\ \\Omega$, with $R_p = Z/(K-1) = 8.04\\ \\Omega$ across the tweeter. The pair looks like 8 Ω to the amplifier and gives the tweeter half the voltage.' },
    ],
  });
})();
