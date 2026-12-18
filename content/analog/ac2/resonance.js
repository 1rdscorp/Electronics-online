/* AC networks — lesson: RLC circuits and resonance */
(function () {
  'use strict';
  const S = EL.ac2Svg;
  const C = S.c;
  const TAU = Math.PI * 2;

  /** X_L, X_C and |Z| of a series RLC circuit against frequency (log–log). */
  function crossSvg(nw) {
    const W = nw ? 340 : 600, H = nw ? 312 : 300;
    const x0 = 56, x1 = W - (nw ? 18 : 120), y0 = 24, y1 = 250;
    const L = 0.01, Cc = 100e-9, R = 47;
    const lf0 = Math.log10(500), lf1 = Math.log10(50000), lz0 = 1, lz1 = 4;
    const X = (f) => x0 + ((Math.log10(f) - lf0) / (lf1 - lf0)) * (x1 - x0);
    const Y = (z) => y1 - ((Math.log10(Math.max(10, z)) - lz0) / (lz1 - lz0)) * (y1 - y0);
    let b = '';
    // grid
    [1e3, 1e4].forEach((f) => (b += S.line(X(f), y0, X(f), y1, C.line, 1)));
    [100, 1000].forEach((z) => (b += S.line(x0, Y(z), x1, Y(z), C.line, 1)));
    b += S.rect(x0, y0, x1 - x0, y1 - y0, C.line, 'none', 0, 1.2);
    [[500, '500'], [1e3, '1k'], [1e4, '10k'], [5e4, '50k']].forEach(([f, t]) => (b += S.t(X(f), y1 + 16, t, C.muted, 'middle', 11, 500)));
    [[10, '10'], [100, '100'], [1000, '1k'], [10000, '10k']].forEach(([z, t]) => (b += S.t(x0 - 6, Y(z) + 4, t, C.muted, 'end', 11, 500)));
    b += S.t((x0 + x1) / 2, y1 + 34, 'frequency (Hz, log scale)', C.muted, 'middle', 11.5, 600);
    b += S.t(x0 - 6, y0 - 8, 'Ω', C.muted, 'end', 12, 600);
    const curve = (fn) => {
      const pts = [];
      for (let i = 0; i <= 200; i++) {
        const f = Math.pow(10, lf0 + ((lf1 - lf0) * i) / 200);
        pts.push([X(f), Y(fn(f))]);
      }
      return pts;
    };
    const fr = 1 / (TAU * Math.sqrt(L * Cc));
    b += S.line(X(fr), y0, X(fr), y1, C.muted, 1.4, '5 4');
    b += S.poly(curve((f) => TAU * f * L), C.field, 2.6);
    b += S.poly(curve((f) => 1 / (TAU * f * Cc)), C.good, 2.6);
    b += S.poly(curve((f) => Math.hypot(R, TAU * f * L - 1 / (TAU * f * Cc))), C.accent, 3.2);
    b += S.dot(X(fr), Y(R), C.accent, 4.5) + S.dot(X(fr), Y(TAU * fr * L), C.ink, 4);
    b += S.t(X(fr) + 6, Y(R) + 18, 'Z = R', C.accent, 'start', 12.5, 700);
    b += S.t(X(fr) - 6, y0 + 14, S.sub('f', 'r'), C.ink, 'end', 13, 700);
    if (nw) {
      b += S.t(X(40000), Y(TAU * 40000 * L) + 22, S.sub('X', 'L'), C.field, 'middle', 13);
      b += S.t(X(700), Y(1 / (TAU * 700 * Cc)) + 22, S.sub('X', 'C'), C.good, 'start', 13);
      b += S.t(X(1500), Y(Math.hypot(R, TAU * 1500 * L - 1 / (TAU * 1500 * Cc))) - 10, '|Z|', C.accent, 'start', 13, 700);
    } else {
      b += S.t(x1 + 8, Y(TAU * 50000 * L) + 4, S.sub('X', 'L', ' = 2πfL'), C.field, 'start', 13);
      b += S.t(x1 + 8, Y(1 / (TAU * 50000 * Cc)) + 4, S.sub('X', 'C', ' = 1/(2πfC)'), C.good, 'start', 13);
      b += S.t(X(1500), Y(Math.hypot(R, TAU * 1500 * L - 1 / (TAU * 1500 * Cc))) - 12, '|Z|', C.accent, 'start', 13, 700);
    }
    b += nw ? S.t((x0 + x1) / 2, y1 + 52, 'L = 10 mH, C = 100 nF, R = 47 Ω', C.muted, 'middle', 11, 500) : S.t(x1 - 6, y1 - 9, 'L = 10 mH, C = 100 nF, R = 47 Ω', C.muted, 'end', 11, 500);
    return S.svg(W, H, 'Inductive reactance rises and capacitive reactance falls with frequency; they cross at the resonant frequency, where the series impedance falls to R', b);
  }

  /** Normalized current of a series resonant circuit for two values of Q. */
  function qSvg(nw) {
    const W = nw ? 340 : 560, H = 282;
    const x0 = 50, x1 = W - 16, y0 = 34, y1 = 234;
    const X = (r) => x0 + ((r - 0.6) / 0.8) * (x1 - x0);
    const Y = (v) => y1 - v * (y1 - y0);
    let b = '';
    b += S.rect(x0, y0, x1 - x0, y1 - y0, C.line, 'none', 0, 1.2);
    b += S.line(x0, Y(0.707), x1, Y(0.707), C.warn, 1.4, '6 4');
    // narrow: the long label would cross the Q = 3 curve, so it becomes a tick label on the axis
    b += nw ? S.t(x0 - 6, Y(0.707) + 4, '0.707', C.warn, 'end', 11, 600) : S.t(x0 + 4, Y(0.707) - 6, '0.707 (half power)', C.warn, 'start', 11, 600);
    [0.6, 0.8, 1, 1.2, 1.4].forEach((r) => (b += S.t(X(r), y1 + 16, r === 1 ? S.sub('f', 'r') : r + S.sub('f', 'r'), C.muted, 'middle', 11, 500)));
    [0, 0.5, 1].forEach((v) => (b += S.t(x0 - 6, Y(v) + 4, String(v), C.muted, 'end', 11, 500)));
    b += S.t(x0 - 6, y0 - 14, S.sub('I/I', 'max'), C.muted, 'start', 11.5, 600);
    const curve = (Q) => {
      const pts = [];
      for (let i = 0; i <= 240; i++) {
        const r = 0.6 + (0.8 * i) / 240;
        pts.push([X(r), Y(1 / Math.sqrt(1 + Q * Q * Math.pow(r - 1 / r, 2)))]);
      }
      return pts;
    };
    const band = (Q, col, yy) => {
      const k = Math.sqrt(1 + 1 / (4 * Q * Q));
      const a = k - 1 / (2 * Q), c = k + 1 / (2 * Q);
      return S.line(X(a), Y(0.707), X(a), yy, col, 1.2, '3 3') + S.line(X(c), Y(0.707), X(c), yy, col, 1.2, '3 3') + S.arrow(X(1), yy, X(c), yy, col, 1.6, 7) + S.arrow(X(1), yy, X(a), yy, col, 1.6, 7);
    };
    b += S.poly(curve(3), C.analog, 2.8);
    b += S.poly(curve(12), C.accent, 2.8);
    b += band(3, C.analog, y1 - 14);
    b += band(12, C.accent, y1 - 38);
    // legend in the free top-left corner, clear of both curves
    b += S.t(x0 + 8, Y(0.95), 'Q = 12: narrow', C.accent, 'start', 12, 700);
    b += S.t(x0 + 8, Y(0.86), 'Q = 3: broad', C.analog, 'start', 12, 700);
    b += S.t(X(1), y1 - 44, 'BW', C.accent, 'middle', 11, 700) + S.t(X(1), y1 - 20, 'BW', C.analog, 'middle', 11, 700);
    return S.svg(W, H, 'Resonance curves for Q = 3 and Q = 12: the higher Q gives a narrower bandwidth between the half-power points', b);
  }

  EL.lesson({
    id: 'resonance',
    subcategory: 'ac-circuits',
    title: 'RLC circuits and resonance',
    summary: 'When a coil’s and a capacitor’s reactances are equal they cancel. Find the resonant frequency, see why a series circuit passes a peak of current and magnifies voltage by Q, measure bandwidth between the half-power points, and meet the parallel tank circuit that tunes every radio.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Explain why $X_L$ and $X_C$ cancel at one frequency and calculate $f_r = 1/(2\\pi\\sqrt{LC})$',
      'Describe series resonance: minimum impedance, maximum current, zero phase angle',
      'Use Q to find the voltage magnification and the bandwidth $BW = f_r/Q$ between the half-power points',
      'Describe parallel (tank) resonance: maximum impedance, circulating current and energy swapping between L and C',
      'Apply resonance to tuning a radio',
    ],
    references: [
      { book: 'grob', where: 'Chapter 25, Resonance (25-1 to 25-11): 25-4 the resonant frequency, 25-5 Q magnification, 25-6 bandwidth, 25-7 tuning, 25-9 parallel resonant circuits' },
      { book: 'floyd', where: 'Chapter 13, RLC Circuits and Resonance: 13-1 and 13-2 series RLC, 13-3 series resonance, 13-5 and 13-6 parallel RLC and parallel resonance, 13-8 applications' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.30 Resonant Circuits, 2.30.1 to 2.30.7)' },
    ],
    tags: ['resonance', 'rlc', 'q factor', 'bandwidth', 'tank circuit', 'tuning'],
    blocks: [
      {
        type: 'text',
        md:
          'Push a child on a swing. Pushes at random do little, but small pushes timed to the swing’s own rhythm build up a large motion, because each push adds energy at just the right moment. The swing has a **natural frequency** and responds strongly to it and weakly to anything else.\n\n' +
          'A coil and a capacitor together behave the same way. The capacitor stores energy in its electric field, the coil in its magnetic field, and energy can swing back and forth between them at one particular frequency. Drive the circuit at that frequency and it responds dramatically. This is [[resonance]], and it is how a radio picks one station out of hundreds.',
      },
      { type: 'text', md: '## Series RLC: two reactances that cancel' },
      {
        type: 'text',
        md:
          'Put R, L and C in series. From the last lesson, $Z = R + j(X_L - X_C)$. The coil’s reactance rises with frequency and the capacitor’s falls, and since they point in opposite directions ($+j$ and $-j$) they subtract. At low frequencies $X_C$ wins and the circuit is capacitive; at high frequencies $X_L$ wins and it is inductive. At exactly one frequency they are equal, cancel completely, and leave only R.',
      },
      { type: 'figure', svg: crossSvg(false), svgNarrow: crossSvg(true), caption: 'On log scales $X_L$ and $X_C$ are straight lines. Where they cross the net reactance is zero, and the impedance dips to the resistance alone.' },
      {
        type: 'formula',
        tex: 'f_r = \\frac{1}{2\\pi\\sqrt{L C}}',
        caption: 'Resonant frequency (where $X_L = X_C$)',
        where: [
          ['f_r', '[[resonant frequency]] in hertz'],
          ['L', 'inductance in henrys'],
          ['C', 'capacitance in farads'],
        ],
      },
      {
        type: 'reveal',
        title: 'Where the formula comes from',
        md: 'Set the reactances equal: $2\\pi f L = \\frac{1}{2\\pi f C}$. Multiply both sides by $2\\pi f C$: $(2\\pi f)^2 L C = 1$, so $2\\pi f = 1/\\sqrt{LC}$ and $f = 1/(2\\pi\\sqrt{LC})$. Notice that R does not appear: resistance does not change **where** resonance happens, only how sharp it is. At resonance each reactance equals $\\sqrt{L/C}$.',
      },
      {
        type: 'example',
        title: 'Finding the resonant frequency',
        problem: 'A 10 mH coil and a 100 nF capacitor are in series with a resistor. At what frequency do they resonate, and what is each reactance there?',
        steps: [
          '$LC = 0.01 \\times 100 \\times 10^{-9} = 1 \\times 10^{-9}$, so $\\sqrt{LC} = 3.162 \\times 10^{-5}$.',
          '$f_r = 1/(2\\pi \\times 3.162 \\times 10^{-5}) = 5033$ Hz ≈ 5.03 kHz.',
          '$X_L = 2\\pi \\times 5033 \\times 0.01 = 316$ Ω, and $X_C = 1/(2\\pi \\times 5033 \\times 100 \\times 10^{-9}) = 316$ Ω — equal, as they must be ($\\sqrt{L/C} = \\sqrt{10^5} = 316$ Ω).',
        ],
        answer: '$f_r \\approx 5.03$ kHz, $X_L = X_C \\approx 316$ Ω',
      },
      {
        type: 'sim',
        id: 'rlc-resonance',
        params: { mode: 'series' },
        caption: 'A series RLC circuit driven by 1 V. Sweep the frequency through the peak (or drag along the curve) and watch the current, the capacitor voltage and the energy bars. At resonance the stored energy simply passes back and forth between L and C.',
      },
      {
        type: 'table',
        head: ['', 'Below $f_r$', 'At $f_r$', 'Above $f_r$'],
        rows: [
          ['Reactances', '$X_C > X_L$', '$X_L = X_C$', '$X_L > X_C$'],
          ['Circuit acts as', 'capacitive (current leads)', 'purely resistive', 'inductive (current lags)'],
          ['Impedance', 'higher', '**minimum**, $Z = R$', 'higher'],
          ['Current', 'smaller', '**maximum**, $I = V/R$', 'smaller'],
          ['Phase angle', 'negative', '0°', 'positive'],
        ],
        caption: 'Series resonance at a glance',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 25 mH coil and a 47 nF capacitor are connected in series. What is the resonant frequency?',
          answer: 4643,
          unit: 'Hz',
          tolerance: 0.02,
          calc: '1/(2*pi*sqrt(25e-3*47e-9))',
          explain: '$f_r = 1/(2\\pi\\sqrt{0.025 \\times 47 \\times 10^{-9}}) = 1/(2\\pi \\times 3.428 \\times 10^{-5}) = 4.64$ kHz.',
        },
      },
      { type: 'text', md: '## Q and voltage magnification' },
      {
        type: 'text',
        md:
          'At resonance the current is $V/R$ — limited only by the (usually small) resistance. That large current flows through $X_L$ and $X_C$, which can be much bigger than R, so the voltage across each of them can be far larger than the supply. They are equal and opposite, so they cancel as far as the source is concerned, but each one is really there and can be measured. The magnification is the circuit’s [[quality factor (Q)|Q]]:',
      },
      {
        type: 'formula',
        tex: 'Q = \\frac{X_L}{R} \\qquad V_C = V_L = Q \\cdot V \\quad\\text{(at } f_r\\text{)}',
        caption: 'Q of a series resonant circuit and the voltage across L or C at resonance',
        where: [
          ['Q', 'quality factor: reactance at resonance divided by the total series resistance (including the coil’s)'],
          ['V', 'the source voltage'],
        ],
      },
      {
        type: 'example',
        title: 'Voltage magnification',
        problem: 'The 10 mH / 100 nF circuit has a total series resistance of 10 Ω and is driven by 1 V rms at resonance. Find the current, Q and the capacitor voltage.',
        steps: [
          'At resonance $Z = R = 10$ Ω, so $I = 1/10 = 100$ mA.',
          '$Q = X_L/R = 316/10 = 31.6$.',
          '$V_C = I \\cdot X_C = 0.1 \\times 316 = 31.6$ V — the same as $Q \\cdot V$. The coil also has 31.6 V across it.',
        ],
        answer: 'I = 100 mA, Q = 31.6, $V_C$ = 31.6 V from a 1 V source',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Resonance can multiply a safe voltage into a dangerous one',
        md: 'A capacitor rated for the supply voltage can fail — or give a shock — when resonance raises its voltage Q times higher. Line-frequency resonance between cable capacitance and inductive loads, and the tuned circuits of radio transmitters, can develop very high voltages. Check component voltage ratings against $Q \\cdot V$, not against $V$.',
      },
      { type: 'text', md: '## Bandwidth and the half-power points' },
      {
        type: 'text',
        md:
          'How sharp is the peak? Measure it at the two frequencies where the current has fallen to $1/\\sqrt{2} = 0.707$ of its maximum. There the power in R is half its peak value, so these are the [[half-power point|half-power points]] $f_1$ and $f_2$ (also called the −3 dB points). The distance between them is the [[bandwidth]]:',
      },
      {
        type: 'formula',
        tex: 'BW = f_2 - f_1 = \\frac{f_r}{Q}',
        caption: 'Bandwidth of a resonant circuit',
        where: [
          ['f_1, f_2', 'lower and upper half-power frequencies, where $I = 0.707\\,I_{max}$'],
          ['BW', 'bandwidth in hertz; for Q above about 10, $f_1$ and $f_2$ sit almost symmetrically at $f_r \\mp BW/2$'],
        ],
      },
      { type: 'figure', svg: qSvg(false), svgNarrow: qSvg(true), caption: 'The same resonant frequency with two different Q values. The dashed line at 0.707 marks the half-power points; the bandwidth is the distance between them. High Q: tall, narrow peak — good [[selectivity]]. Low Q: broad and flat-topped.' },
      {
        type: 'example',
        title: 'Bandwidth from Q',
        problem: 'Find the bandwidth and the approximate half-power frequencies of the circuit above ($f_r$ = 5.03 kHz, Q = 31.6).',
        steps: [
          '$BW = f_r/Q = 5033/31.6 = 159$ Hz.',
          'The half-power points are about $f_r \\pm BW/2$: $f_1 \\approx 4954$ Hz and $f_2 \\approx 5113$ Hz.',
          'Raise R to 47 Ω and Q falls to 6.7: the bandwidth widens to about 750 Hz and the peak current falls to 21 mA.',
        ],
        answer: 'BW ≈ 159 Hz, between about 4.95 kHz and 5.11 kHz',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The resistance in a series resonant circuit is increased. What happens?',
          choices: ['$f_r$ rises and the bandwidth narrows', '$f_r$ is unchanged, the peak current falls and the bandwidth widens', '$f_r$ falls and the peak current rises', 'Nothing changes, because R does not appear in the $f_r$ formula'],
          answer: 1,
          explain: 'R does not affect $f_r$, but it limits the peak current ($V/R$) and lowers Q, so $BW = f_r/Q$ grows.',
        },
      },
      { type: 'text', md: '## Parallel resonance: the tank circuit' },
      {
        type: 'text',
        md:
          'Now put the coil and capacitor in **parallel** — a [[tank circuit]]. The same voltage is across both, so their currents are $V/X_L$ (lagging by 90°) and $V/X_C$ (leading by 90°). At resonance these are equal and exactly opposite: whatever current flows into the capacitor flows out of the coil. With ideal parts the source would supply **no** current at all, and the impedance would be infinite.\n\n' +
          'Real coils have resistance, so a little line current flows to make up the losses. The impedance at resonance is high but finite, and the current circulating around the loop is Q times the current from the source.',
      },
      {
        type: 'formula',
        tex: 'Z_{max} \\approx Q^2 \\cdot r = \\frac{L}{C \\cdot r} \\qquad I_{circ} \\approx Q \\cdot I_{line}',
        caption: 'Tank circuit at resonance (Q above about 10)',
        where: [
          ['r', 'series resistance of the coil'],
          ['Q', '$X_L/r$ at the resonant frequency'],
          ['I_{circ}', 'current swapping between L and C inside the tank'],
        ],
      },
      {
        type: 'sim',
        id: 'rlc-resonance',
        params: { mode: 'parallel', rs: 10, R: 47 },
        caption: 'The tank circuit. Now the line current has a **dip** at resonance while the current circulating between L and C is large. The energy bars show the same energy swapping as before.',
      },
      {
        type: 'steps',
        title: 'Energy swapping in a tank circuit',
        items: [
          { title: 'Capacitor charged', md: 'All the energy is in the capacitor’s electric field; no current flows yet.' },
          { title: 'Capacitor discharges through the coil', md: 'Current builds up, slowly at first because of the coil’s back-emf. The energy moves into the magnetic field.' },
          { title: 'Field at its maximum', md: 'The capacitor is empty and the current is at its peak; all the energy is now magnetic.' },
          { title: 'Field collapses', md: 'The coil keeps the current flowing and charges the capacitor the other way around.' },
          { title: 'Repeat, losing a little each time', md: 'The capacitor then discharges back through the coil in the opposite direction; the two swings together make one cycle. Resistance turns a little energy into heat on every swing; the source tops it up — or, if the source is removed, the oscillation dies away.' },
        ],
      },
      {
        type: 'compare',
        items: [
          { title: 'Series resonance', md: '* Impedance at $f_r$ is **minimum** ($= R$)\n* Line current is **maximum**\n* Voltages across L and C are Q times the supply\n* Used to **pass** one frequency (acceptor circuit)' },
          { title: 'Parallel (tank) resonance', md: '* Impedance at $f_r$ is **maximum** ($\\approx Q^2 r$)\n* Line current is **minimum**\n* Circulating current is Q times the line current\n* Used to **select** one frequency as a high-impedance load (rejector circuit)' },
        ],
      },
      {
        type: 'example',
        title: 'Impedance of a tank circuit',
        problem: 'A tank uses the 10 mH coil (resistance 10 Ω) and the 100 nF capacitor. What is its impedance at resonance?',
        steps: [
          'At 5.03 kHz, $Q = X_L/r = 316/10 = 31.6$.',
          '$Z_{max} \\approx Q^2 r = 31.6^2 \\times 10 = 10$ kΩ. Check: $L/(C r) = 0.01/(10^{-7} \\times 10) = 10$ kΩ.',
          'A source of 1 V supplies only 0.1 mA, while about 3.2 mA circulates between L and C.',
        ],
        answer: 'About 10 kΩ',
      },
      { type: 'text', md: '## Tuning a radio' },
      {
        type: 'text',
        md:
          'A radio antenna picks up every station at once. A tuned circuit in the receiver responds strongly at its resonant frequency and weakly elsewhere, so turning a variable capacitor (or, in modern sets, changing a varactor diode’s capacitance electronically) moves $f_r$ onto the wanted station. Its Q sets the selectivity: too low and neighboring stations bleed through; too high and the bandwidth becomes narrower than the signal itself.',
      },
      {
        type: 'example',
        title: 'The capacitor range for the medium-wave band',
        problem: 'A receiver uses a fixed 240 µH coil. What range of capacitance tunes it from 540 kHz to 1600 kHz?',
        steps: [
          'Rearrange: $C = \\frac{1}{(2\\pi f)^2 L}$.',
          'At 540 kHz: $C = 1/((2\\pi \\times 540\\,000)^2 \\times 240 \\times 10^{-6}) = 362$ pF.',
          'At 1600 kHz: $C = 41.2$ pF.',
          'The ratio is 8.8, which is $(1600/540)^2$: to cover a 3 : 1 frequency range the capacitor must vary about 9 : 1, because f depends on $1/\\sqrt{C}$.',
        ],
        answer: 'From about 41 pF to 362 pF',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Grob’s Chapter 25 covers both kinds of resonance, Q magnification (25-5), bandwidth (25-6), tuning (25-7) and the analysis of parallel resonant circuits (25-9). Floyd’s Chapter 13 works through series resonance (13-3), parallel resonance (13-6) and their applications in receivers (13-8).',
      },
      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'rlc-ringing', height: 400 }, title: 'A series RLC circuit ringing',
        caption: 'Each edge of the square wave sets the inductor and capacitor ringing at their resonant frequency. Make the resistor larger and the ringing dies out sooner; large enough and it disappears.' },
      {
        type: 'keypoints',
        items: [
          'At $f_r = 1/(2\\pi\\sqrt{LC})$ the reactances are equal, $X_L = X_C = \\sqrt{L/C}$, and cancel.',
          'Series resonance: minimum impedance ($Z = R$), maximum current ($V/R$), phase angle 0°.',
          '$Q = X_L/R$; at series resonance $V_L = V_C = Q \\cdot V$ — check component ratings.',
          'The half-power points are where the current is 0.707 of its peak; $BW = f_2 - f_1 = f_r/Q$.',
          'Parallel (tank) resonance: maximum impedance $\\approx Q^2 r$, minimum line current, a circulating current Q times larger, and energy swapping between L and C.',
          'Tuning a radio moves $f_r$ onto one station; Q sets the selectivity.',
        ],
      },
    ],
    quiz: [
      { type: 'numeric', q: 'A 100 µH coil resonates with a 1 nF capacitor. Find the resonant frequency in kHz.', answer: 503.3, unit: 'kHz', tolerance: 0.02, calc: '1/(2*pi*sqrt(100e-6*1e-9))', explain: '$f_r = 1/(2\\pi\\sqrt{100 \\times 10^{-6} \\times 10^{-9}}) = 1/(2\\pi \\times 3.162 \\times 10^{-7}) = 503$ kHz.' },
      {
        type: 'mcq',
        q: 'At the resonant frequency of a **series** RLC circuit…',
        choices: ['the impedance is at its maximum', 'the current is at its maximum and in phase with the voltage', 'the capacitor voltage is zero', 'the current leads the voltage by 90°'],
        answer: 1,
        explain: 'The reactances cancel, so only R remains: minimum impedance, maximum current, phase angle 0°.',
      },
      { type: 'tf', q: 'At resonance the line current drawn by a parallel tank circuit is at its maximum.', answer: false, explain: 'It is at its **minimum**. The coil and capacitor currents cancel, so the source only supplies the losses; the impedance is at its maximum.' },
      { type: 'numeric', q: 'A series resonant circuit has Q = 50 and is driven by 0.2 V at resonance. What is the voltage across the capacitor?', answer: 10, unit: 'V', tolerance: 0.01, calc: '50*0.2', explain: '$V_C = Q \\cdot V = 50 \\times 0.2 = 10$ V.' },
      { type: 'numeric', q: 'A tuned circuit resonates at 455 kHz with a Q of 50. What is its bandwidth in kHz?', answer: 9.1, unit: 'kHz', tolerance: 0.02, calc: '455e3/50', explain: '$BW = f_r/Q = 455/50 = 9.1$ kHz.' },
      {
        type: 'multi',
        q: 'The capacitance in a resonant circuit is made four times larger. Which statements are true?',
        choices: ['$f_r$ halves', '$f_r$ falls to a quarter', '$X_C$ at the old $f_r$ falls to a quarter', 'The resonant frequency does not depend on C'],
        answer: [0, 2],
        explain: '$f_r$ depends on $1/\\sqrt{C}$, so four times the capacitance halves it. At any fixed frequency $X_C = 1/(2\\pi f C)$ falls to a quarter.',
      },
      {
        type: 'match',
        q: 'Match each idea with its description.',
        pairs: [
          ['Series resonance', 'minimum impedance, maximum current'],
          ['Parallel resonance', 'maximum impedance, circulating current'],
          ['Bandwidth', '$f_r / Q$'],
          ['Half-power point', 'current at 0.707 of its peak'],
        ],
        explain: 'Series and parallel resonance are mirror images; bandwidth and the half-power points describe how sharp either peak is.',
      },
      {
        type: 'order',
        q: 'Starting with a charged capacitor in an LC tank, put the energy swap in order.',
        items: ['All the energy is in the capacitor’s electric field', 'The capacitor discharges through the coil and the current builds', 'The current peaks: all the energy is in the coil’s magnetic field', 'The field collapses and charges the capacitor the other way'],
        explain: 'Energy moves from the electric field to the magnetic field and back, twice per cycle in each direction.',
      },
      { type: 'gen', exercise: 'lc-resonant-frequency' },
      { type: 'gen', exercise: 'resonance-q-bandwidth' },
    ],
  });
})();
