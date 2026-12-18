/* Lesson: Bench instruments: supplies, generators and counters (analog / practical). */
(function () {
  'use strict';
  const S = EL.practicalKit.svg;
  const MUTED = 'var(--c-muted)', ACC = 'var(--c-accent)', AN = 'var(--c-analog)', DG = 'var(--c-digital)';

  /** CV/CC boundary on the V–I plane with three load lines. */
  function cvccSvg() {
    let b = '';
    const x0 = 60, y0 = 230, W = 300, H = 190;
    const X = (i) => x0 + (i / 1) * W, Y = (v) => y0 - (v / 16) * H;
    b += S.L(x0, y0, x0 + W + 14, y0, { color: MUTED, w: 1.4 }) + S.L(x0, y0, x0, y0 - H - 14, { color: MUTED, w: 1.4 });
    b += S.t(x0 + W + 8, y0 + 20, 'I', { size: 13, color: MUTED }) + S.t(x0 - 14, y0 - H - 8, 'V', { size: 13, color: MUTED });
    // boundary: 12 V, 0.5 A
    b += S.L(X(0), Y(12), X(0.5), Y(12), { color: 'var(--c-good)', w: 3.4 });
    b += S.L(X(0.5), Y(12), X(0.5), Y(0), { color: 'var(--c-bad)', w: 3.4 });
    b += S.t(X(0.25), Y(12) - 10, 'CV: V = V_{set}', { size: 12, color: 'var(--c-good)' });
    b += S.t(X(0.5) + 8, Y(5), 'CC: I = I_{lim}', { size: 12, color: 'var(--c-bad)', anchor: 'start' });
    b += S.t(X(0) - 6, Y(12) + 4, '12 V', { size: 11, color: MUTED, anchor: 'end' });
    b += S.t(X(0.5), y0 + 18, '0.5 A', { size: 11, color: MUTED });
    // load lines: 100 Ω, 24 Ω (crossover), 10 Ω
    [[100, 'R_L = 100 Ω', ACC], [24, 'R_c = 24 Ω', MUTED], [10, 'R_L = 10 Ω', AN]].forEach(([R, s, col], k) => {
      const iEnd = Math.min(1, 16 / R);
      b += S.L(X(0), Y(0), X(iEnd), Y(iEnd * R), { color: col, w: 1.8, dash: k === 1 ? '5 4' : null });
      const i = Math.min(12 / R, 0.5);
      b += S.dot(X(i), Y(i * R), 5, col);
      b += S.t(X(iEnd) + 4, Y(iEnd * R) + (k === 2 ? 2 : -4), s, { size: 11.5, color: col, anchor: 'start' });
    });
    return S.svg(520, 262, b, 'The CV/CC boundary of a supply set to 12 V and 0.5 A, with load lines for 100 Ω (CV), the 24 Ω crossover and 10 Ω (CC)');
  }

  /** Direct digital synthesis block diagram. */
  function ddsSvg() {
    let b = '';
    const box = (x, w, t1, t2, col) => S.box(x, 40, w, 58, t1, { sub: t2, color: col || 'var(--c-line)', size: 12.5 });
    b += box(10, 92, 'clock', 'f_clk');
    b += box(140, 128, 'phase', 'accumulator, N bits', DG);
    b += box(306, 104, 'sine', 'look-up table', DG);
    b += box(448, 76, 'DAC', '', AN);
    b += box(562, 104, 'low-pass', 'filter', AN);
    b += S.arrow(102, 69, 138, 69) + S.arrow(268, 69, 304, 69) + S.arrow(410, 69, 446, 69) + S.arrow(524, 69, 560, 69) + S.arrow(666, 69, 700, 69);
    b += S.arrow(204, 140, 204, 100, { color: DG });
    b += S.t(204, 156, 'tuning word M added every clock', { size: 11.5, color: MUTED });
    // a staircase sine and a smooth one
    let d = '', e = '';
    for (let k = 0; k <= 24; k++) {
      const x = 452 + k * 3, y = 136 - 14 * Math.sin((k / 24) * Math.PI * 2);
      d += (k ? ' L' + x + ' ' + y.toFixed(1) + ' L' + (x + 3) + ' ' + y.toFixed(1) : 'M' + x + ' ' + y.toFixed(1));
    }
    for (let k = 0; k <= 48; k++) e += (k ? ' L' : 'M') + (570 + k * 1.6).toFixed(1) + ' ' + (136 - 14 * Math.sin((k / 48) * Math.PI * 2)).toFixed(1);
    b += S.path(d, { color: AN, w: 1.6 }) + S.path(e, { color: AN, w: 2 });
    b += S.t(710, 74, 'out', { size: 12, anchor: 'start' });
    return S.svg(740, 170, b, 'Direct digital synthesis: a clock steps a phase accumulator, whose value addresses a sine table; a DAC and a low-pass filter make the output');
  }

  /** Counter block diagram. */
  function counterSvg() {
    let b = '';
    b += S.box(10, 30, 120, 52, 'input', { sub: 'amplifier + Schmitt' });
    b += S.box(190, 30, 92, 52, 'main gate', { color: 'var(--c-bad)' });
    b += S.box(340, 30, 120, 52, 'decade counter', { sub: 'and display', color: DG });
    b += S.box(10, 126, 120, 52, 'timebase', { sub: '10 MHz crystal' });
    b += S.box(190, 126, 92, 52, 'divider', { sub: 'gate time' });
    b += S.arrow(130, 56, 188, 56) + S.arrow(282, 56, 338, 56) + S.arrow(130, 152, 188, 152) + S.arrow(236, 126, 236, 84, { color: 'var(--c-bad)' });
    b += S.t(296, 110, 'opens for T_{gate}', { size: 11.5, color: 'var(--c-bad)', anchor: 'start' });
    return S.svg(480, 196, b, 'A conventional frequency counter: the input pulses pass the main gate for a time set by dividing the crystal timebase, and are counted');
  }

  EL.lesson({
    id: 'bench-instruments',
    subcategory: 'practical',
    title: 'Bench instruments: supplies, generators and counters',
    summary: 'The instruments that power and feed a circuit under test: the bench supply and its constant-voltage and constant-current modes, the function generator and its 50 Ω output, direct digital synthesis, the frequency counter with its gate, ±1 count and timebase, and the LCR meters, substitution boxes, PC instruments and cables that complete a bench.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Use a bench supply’s voltage setting and current limit, predict whether it runs in CV or CC mode and what it delivers into a load',
      'Connect dual supplies in series, parallel or tracking to make higher voltages, more current or ± rails',
      'Set up a function generator and predict the amplitude its 50 Ω output delivers into any load',
      'Explain direct digital synthesis and calculate its output frequency and resolution',
      'Explain how a frequency counter works, and calculate its resolution and accuracy from the gate time and the timebase',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 7, Hands-on Electronics (7.5 The Electronics Laboratory: 7.5.2 Test Equipment, 7.5.4 DC Power Supplies, 7.5.7 General-Purpose Function Generator, 7.5.8 Frequency Counter, 7.5.10 Miscellaneous Test Equipment, 7.5.11 Multifunction PC Instruments, 7.5.13 Variable Transformers, or Variacs, 7.5.14 Substitution Boxes, 7.5.15 Test Cables, Connectors, and Adapters)' },
      { book: 'scherz', where: 'Appendix B, Error Analysis' },
      { book: 'maini', where: 'Chapter 16, Troubleshooting Digital Circuits and Test Equipment (16.14 Frequency Counter, 16.15 Frequency Synthesizers and Synthesized Function/Signal Generators, 16.18 Computer–Instrument Interface Standards, 16.19 Virtual Instrumentation)' },
    ],
    tags: ['bench power supply', 'constant voltage', 'constant current', 'cv', 'cc', 'current limit', 'tracking', 'function generator', 'signal generator', '50 ohm', 'termination', 'dds', 'frequency counter', 'gate time', 'reciprocal counter', 'timebase', 'ppm', 'lcr meter', 'substitution box', 'bnc'],
    blocks: [
      {
        type: 'text',
        md:
          'A test bench has two kinds of instrument. Some **look** at a circuit: the [multimeter](#lesson-multimeters) and the [oscilloscope](#lesson-oscilloscope). Others **drive** it: a power supply to run it and a signal generator to give it something to work on. A frequency counter then measures the one quantity electronics can measure more precisely than any other: frequency.\n\n' +
          'Each of these instruments has a model behind it that is worth knowing, because it predicts what the instrument really does when it meets your circuit: a supply that stops being a voltage source, a generator whose amplitude doubles, a counter whose last digit cannot be trusted.',
      },
      { type: 'text', md: '## The bench power supply' },
      {
        type: 'text',
        md:
          'A **[[bench power supply]]** is a regulated, adjustable DC source, typically 0–30 V and 0–3 A, often with two or three outputs. It has two knobs, and the second matters as much as the first:\n\n' +
          '* **Voltage** sets $V_{set}$, the voltage it tries to hold.\n' +
          '* **Current limit** sets $I_{lim}$, the most current it will deliver.\n\n' +
          'As long as the load draws less than $I_{lim}$ at $V_{set}$, the supply works in **[[constant-voltage mode]]** (CV): the output stays at $V_{set}$ and the load takes whatever current it wants. Ask for more and it switches to **[[constant-current mode]]** (CC): the output current stays at $I_{lim}$ and the voltage falls to whatever that current makes across the load. A lamp on the front panel shows which mode it is in.',
      },
      {
        type: 'formula',
        tex: 'R_c = \\frac{V_{set}}{I_{lim}} \\qquad R_L > R_c:\\ V = V_{set},\\ I = \\frac{V_{set}}{R_L} \\qquad R_L < R_c:\\ I = I_{lim},\\ V = I_{lim}R_L',
        caption: 'The crossover resistance divides the two modes. Above it the supply is a voltage source; below it, a current source.',
        where: [['R_c', 'crossover resistance'], ['V_{set}', 'the voltage setting'], ['I_{lim}', 'the current limit'], ['R_L', 'the load resistance']],
      },
      { type: 'figure', svg: cvccSvg(), caption: 'On the V–I plane the supply’s output is an L-shaped boundary. The load line $V = IR_L$ meets it on the CV part for large loads and on the CC part for small ones.' },
      { type: 'sim', id: 'bench-supply', caption: 'Turn the load down past the crossover and watch the operating point slide down the CC side. Short the output to set the limit.' },
      {
        type: 'example',
        title: 'Which mode?',
        problem: 'A supply is set to 12 V with a 0.5 A limit. What does it deliver into 47 Ω and into 15 Ω?',
        steps: [
          'Crossover: $R_c$ = 12 V / 0.5 A = **24 Ω**.',
          '47 Ω is above 24 Ω, so CV: $V$ = 12 V and $I$ = 12 / 47 = **0.255 A**.',
          '15 Ω is below 24 Ω, so CC: $I$ = **0.5 A** and $V$ = 0.5 × 15 = **7.5 V**. The 15 Ω load would have drawn 0.8 A at 12 V; the supply will not give it.',
        ],
        answer: '47 Ω: CV, 12 V and 255 mA. 15 Ω: CC, 7.5 V and 500 mA.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A supply set to 9 V with its current limit at 0.2 A drives a 33 Ω resistor. What voltage appears across the resistor?',
          answer: 6.6,
          unit: 'V',
          tolerance: 0.02,
          calc: [{ expr: '9/0.2', label: 'R_c', unit: 'Ω' }, { expr: '0.2*33', label: 'V (CC, since 33 Ω < R_c)', unit: 'V' }],
          explain: '$R_c$ = 9 / 0.2 = 45 Ω. 33 Ω is below it, so the supply is in CC: $V = I_{lim}R_L$ = 0.2 × 33 = 6.6 V.',
        },
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Set the limit first',
        md: 'Before connecting a new circuit, switch the output on with the leads shorted together and turn the current limit to a little above what the circuit should draw; then set the voltage with the leads apart. A wiring mistake then makes the CC lamp light instead of making smoke. The current limit also turns the supply into a simple constant-current source, handy for testing an LED or charging a cell at a set current.',
      },
      {
        type: 'text',
        md:
          '**Two outputs.** A dual supply’s outputs are **floating**: neither terminal is tied to ground unless you link one of them to the green ground terminal yourself. That lets you combine them:\n\n' +
          '* **Independent**: two separate supplies.\n' +
          '* **Series**: the + of one to the − of the other doubles the voltage; take the middle as common and you have ± rails for an op-amp.\n' +
          '* **Parallel**: both outputs joined, set to the same voltage, add their currents.\n' +
          '* **Tracking**: the second output follows the first, so one knob sets +15 V and −15 V together.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Which bench grounds are already joined',
        md:
          'A bench supply’s outputs float, but most other line-powered instruments do not. The outer shell of a function generator’s BNC output and the ground clip of an oscilloscope probe are each joined, through the instrument’s power cord, to the safety ground of the wall outlet ([[earth ground]]). So the generator’s shell and the scope’s ground clip are already connected to each other before you touch the circuit.\n\n' +
          '* Connect every ground clip and every BNC shell to the **same** point: the circuit’s ground. A ground clip put anywhere else shorts that point to ground through the instruments.\n' +
          '* If one side of a floating supply is linked to the green terminal, that side is at earth ground too.\n' +
          '* **Never** remove or defeat an instrument’s ground connection (the third prong of its plug) to “float” it. To measure between two points that are not at ground, use two scope channels and subtract them (A − B) or a differential probe.\n' +
          '* The low-voltage circuits of this course are powered from the bench supply. Circuits connected to the 120 V power line are not bench exercises: see [electrical safety](#lesson-electrical-safety).',
      },
      { type: 'text', md: '## The function generator' },
      {
        type: 'text',
        md:
          'A **[[function generator]]** makes test signals: sine, square, triangle, ramp and pulse waves, set by frequency, amplitude (usually peak to peak), **DC offset** and, for squares and pulses, **duty cycle**. Most can also **sweep** the frequency over a range, which shows a filter’s frequency response on a scope in one go, and modulate or burst the output. A separate sync or TTL output gives a clean square wave at the same frequency to trigger a scope.\n\n' +
          'Its output has a source resistance of **50 Ω**, matched to 50 Ω coaxial cable. And here is the catch that trips up everyone once: the display normally assumes the output drives a **50 Ω load**. Into a matched load, half the internal EMF is lost in the 50 Ω, so to show 1 Vpp at the load the generator makes 2 Vpp inside. Connect it instead to a scope’s 1 MΩ input and you see **2 Vpp**.',
      },
      {
        type: 'formula',
        tex: 'V_{load} = V_{emf}\\,\\frac{R_L}{R_L + 50\\ \\Omega} \\qquad V_{emf} = 2\\,V_{display}\\ \\ \\text{(display set for a 50 Ω load)}',
        caption: 'The generator is a voltage divider: its 50 Ω output resistance and your load.',
        where: [['V_{load}', 'amplitude at the load'], ['V_{emf}', 'the open-circuit amplitude inside the generator'], ['R_L', 'the load resistance'], ['V_{display}', 'the amplitude shown on the generator']],
      },
      { type: 'sim', id: 'fgen-load', caption: 'Change the load from a 1 MΩ scope input to 50 Ω and lower. The dashed trace is what the display promises.' },
      {
        type: 'example',
        title: 'Same setting, three loads',
        problem: 'A generator in its default (50 Ω) mode is set to 1 Vpp. What amplitude appears across a 50 Ω load, a 600 Ω load and a scope’s 1 MΩ input?',
        steps: [
          'Inside, $V_{emf}$ = 2 × 1 Vpp = 2 Vpp.',
          '50 Ω: 2 × 50/100 = **1.00 Vpp**, as displayed.',
          '600 Ω: 2 × 600/650 = **1.85 Vpp**.',
          '1 MΩ: 2 × 10⁶/(10⁶ + 50) = **2.00 Vpp**, twice the display.',
        ],
        answer: '1.00, 1.85 and 2.00 Vpp. Either switch the generator to “High Z” when it drives a high-impedance input, or put a 50 Ω terminator at the far end of the cable.',
      },
      {
        type: 'text',
        md:
          '**Inside a modern generator: [[direct digital synthesis]].** Instead of an analog oscillator, a DDS generator keeps a number, the **phase**, in an $N$-bit register. On every tick of a fast, crystal-controlled clock it adds a **tuning word** $M$ to the phase. The top bits of the phase address a table of sine values, and a [DAC](#lesson-dac) and a low-pass filter turn the stream of samples into a smooth sine. ' +
          'A bigger $M$ steps around the table faster, so the frequency is set digitally, with crystal accuracy, and changes instantly without a glitch. Load other tables and the same machine is an arbitrary-waveform generator.',
      },
      { type: 'figure', svg: ddsSvg(), caption: 'Direct digital synthesis. The phase accumulator overflows $M f_{clk}/2^N$ times a second, and each overflow is one cycle of the output.' },
      {
        type: 'formula',
        tex: 'f_{out} = \\frac{M\\,f_{clk}}{2^N} \\qquad \\Delta f = \\frac{f_{clk}}{2^N}',
        caption: 'DDS output frequency and its smallest step.',
        where: [['f_{out}', 'output frequency'], ['M', 'the tuning word added each clock'], ['f_{clk}', 'clock frequency'], ['N', 'number of bits in the phase accumulator'], ['\\Delta f', 'frequency resolution (M = 1)']],
      },
      {
        type: 'text',
        md: 'With a 100 MHz clock and a 32-bit accumulator the step is 100 MHz / 2³² = 0.023 Hz, so a 1 kHz output needs $M$ = 1000 × 2³² / 10⁸ ≈ 42,950. The clock limits the top frequency: to rebuild a sine the DAC needs well over two samples per cycle, so practical outputs stop at about 40 % of $f_{clk}$.',
      },
      { type: 'text', md: '## The frequency counter' },
      {
        type: 'text',
        md:
          'A **[[frequency counter]]** measures frequency by counting. Its input stage amplifies the signal and squares it up with a Schmitt trigger. A crystal **[[counter timebase|timebase]]**, often 10 MHz, is divided down to open a **main gate** for an exact **[[gate time]]** $T_{gate}$. The pulses that pass the gate are counted, and the count divided by the gate time is the frequency.',
      },
      { type: 'figure', svg: counterSvg(), caption: 'A conventional counter. A gate time of 1 s counts hertz directly; 0.1 s counts tens of hertz.' },
      {
        type: 'text',
        md:
          'The gate opens at a moment unrelated to the input, so it may catch one edge more or one fewer: the **±1 count**. A conventional counter therefore resolves $1/T_{gate}$: 1 Hz with a 1 s gate, 0.1 Hz with 10 s. That is excellent at 10 MHz (0.1 ppm) and poor at 60 Hz (1.7 %). ' +
          'A **reciprocal counter** fixes this. It starts and stops its gate on input edges, so it always spans a whole number of input cycles, and counts its own fast clock in between. The ±1 count is now one clock tick out of $f_{clk}T_{gate}$, about seven digits in a second with a 10 MHz clock, whatever the input frequency. Most modern counters work this way.\n\n' +
          '**Accuracy** is a different matter. The gate is only as exact as the timebase. A crystal good to ±2 ppm makes every reading uncertain by ±2 ppm, however many digits are shown. Better counters use a temperature-compensated (TCXO) or oven-controlled (OCXO) crystal, or lock to GPS.',
      },
      {
        type: 'formula',
        tex: '\\text{resolution} = \\pm\\frac{1}{T_{gate}} \\qquad \\Delta f = \\pm\\left(\\frac{1}{T_{gate}} + \\varepsilon_{tb}\\,f\\right)',
        caption: 'A conventional counter’s resolution, and its total uncertainty with a timebase error.',
        where: [['T_{gate}', 'gate time in seconds'], ['\\varepsilon_{tb}', 'timebase error as a fraction (2 ppm = 2 × 10⁻⁶)'], ['f', 'the measured frequency']],
      },
      { type: 'sim', id: 'counter-gate', caption: 'Each run opens the gate at a random moment. Watch the last digit jump, then try longer gates, the reciprocal method and a timebase error.' },
      {
        type: 'example',
        title: 'How good is the reading?',
        problem: 'A conventional counter with a 1 s gate and a timebase accurate to ±2 ppm reads 10,000,004 Hz. How uncertain is the reading?',
        steps: [
          '±1 count with a 1 s gate: **±1 Hz**.',
          'Timebase: 2 × 10⁻⁶ × 10 MHz = **±20 Hz**.',
          'Worst case together: ±21 Hz, about ±2.1 ppm.',
        ],
        answer: '±21 Hz. The timebase, not the count, limits this measurement; a 10 s gate would add a digit but not accuracy.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'What gate time does a conventional counter need to resolve 0.1 Hz?',
          answer: 10,
          unit: 's',
          tolerance: 0.01,
          calc: '1/0.1',
          explain: 'Resolution is $1/T_{gate}$, so $T_{gate}$ = 1 / 0.1 Hz = 10 s. A reciprocal counter could do it much faster.',
        },
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Noisy inputs miscount',
        md: 'The counter counts whatever crosses its trigger level. Noise or ringing on a slow edge can cross it two or three times and add counts. Use the input attenuator, the low-pass filter and the trigger-level control so that each cycle crosses once, and check the signal on a scope if the reading wanders.',
      },
      { type: 'text', md: '## The rest of the bench' },
      {
        type: 'table',
        head: ['Instrument or accessory', 'What it is for'],
        rows: [
          ['LCR meter', 'Measures inductance, capacitance and resistance as an impedance at a chosen test frequency (often 100 Hz, 1 kHz or 10 kHz), with the losses: ESR, dissipation factor D and quality factor Q. Kelvin clips (four-wire) remove the lead resistance.'],
          ['Variable transformer (Variac)', 'An adjustable autotransformer that sets the AC voltage fed to equipment under test, from zero to a little above the line voltage. It has one winding, tapped by a sliding contact, so it gives **no isolation** from the power line: treat its output like the wall outlet at any setting, even a low one. Only an isolation transformer isolates.'],
          ['Substitution (decade) boxes', 'Switches that dial in a resistance or capacitance, so you can try values in a circuit before soldering the final part.'],
          ['PC and USB instruments', 'A scope, generator and logic analyzer in one small box, using the computer as the display. Cheap and capable, but check the bandwidth and the input ratings, and remember that the USB cable joins the circuit’s ground to the computer’s, and through a desktop computer’s power cord to earth ground.'],
          ['Test leads and clips', 'Banana leads for supplies and meters, alligator clips, hook probes and IC test clips. Check the rated voltage and current of anything you use.'],
          ['Coaxial cables, BNC and adapters', 'BNC is the bayonet connector of bench instruments. 50 Ω coax carries signals between them; a 50 Ω through-terminator at a high-impedance input matches a 50 Ω source and cable, so the generator’s display is right and fast edges do not reflect.'],
        ],
        caption: 'Supporting instruments. Logic probes, pulsers and logic analyzers belong to [troubleshooting digital circuits](#lesson-digital-troubleshooting).',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'Instruments talk to computers',
        md: 'Bench instruments can be controlled from a computer over USB, LAN or the older IEEE-488 (GPIB) bus, using text commands. A program can then step a supply, sweep a generator and log a meter, turning the bench into an automatic test system or a “virtual instrument” whose front panel lives on the screen.',
      },
      {
        type: 'keypoints',
        items: [
          'A bench supply holds $V_{set}$ (CV) until the load wants more than $I_{lim}$; then it holds $I_{lim}$ (CC) and the voltage falls to $I_{lim}R_L$. The crossover is $R_c = V_{set}/I_{lim}$.',
          'Set the current limit before connecting a circuit; it turns mistakes into a CC lamp instead of smoke.',
          'Floating dual outputs combine in series (more volts or ± rails), in parallel (more amps) or tracking.',
          'A generator’s BNC shell and a scope’s ground clip are both tied to earth ground through their power cords: connect them only to the circuit’s ground, and never defeat a ground prong.',
          'A function generator is an EMF behind 50 Ω. Its display usually assumes a 50 Ω load, so a high-impedance input sees twice the amplitude: $V_{load} = V_{emf}R_L/(R_L + 50)$.',
          'DDS adds a tuning word to a phase accumulator each clock: $f_{out} = Mf_{clk}/2^N$, with steps of $f_{clk}/2^N$.',
          'A conventional counter resolves $1/T_{gate}$ (±1 count); a reciprocal counter gives about $f_{clk}T_{gate}$ counts of resolution at any frequency.',
          'Accuracy is set by the timebase: a ±2 ppm crystal leaves every reading uncertain by ±2 ppm.',
          'LCR meters, decade boxes, PC instruments, good leads and 50 Ω coax with terminators complete the bench.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A supply is set to 15 V with a 0.3 A current limit. What voltage does it deliver into a 20 Ω load?',
        answer: 6,
        unit: 'V',
        tolerance: 0.01,
        calc: [{ expr: '15/0.3', label: 'R_c', unit: 'Ω' }, { expr: '0.3*20', label: 'V (CC)', unit: 'V' }],
        explain: '$R_c$ = 15 / 0.3 = 50 Ω, and 20 Ω is below it, so the supply runs in CC: $V$ = 0.3 A × 20 Ω = 6 V.',
      },
      {
        type: 'mcq',
        q: 'A supply is in constant-current mode. What happens if the load resistance is reduced further?',
        choices: ['The current stays at the limit and the output voltage falls', 'The current rises and the voltage stays at the setting', 'Both the current and the voltage rise', 'The supply switches off'],
        answer: 0,
        explain: 'In CC the supply holds $I_{lim}$; the voltage is whatever $I_{lim}R_L$ comes to, so it falls with $R_L$.',
      },
      {
        type: 'tf',
        q: 'A generator in its default 50 Ω mode, set to 3 Vpp, puts 3 Vpp across a scope’s 1 MΩ input.',
        answer: false,
        explain: 'The display assumes a 50 Ω load, so the EMF inside is 6 Vpp. Into 1 MΩ nearly all of it appears: about 6 Vpp.',
      },
      {
        type: 'numeric',
        q: 'A conventional counter uses a 0.1 s gate. What is its resolution?',
        answer: 10,
        unit: 'Hz',
        tolerance: 0.01,
        calc: '1/0.1',
        explain: 'Resolution is ±1 count over the gate time: 1 / 0.1 s = 10 Hz.',
      },
      {
        type: 'mcq',
        q: 'Why is a reciprocal counter better than a conventional one for measuring the 60 Hz power-line frequency?',
        choices: [
          'It times whole input cycles with a fast clock, so its resolution no longer depends on the input frequency',
          'It has a more accurate crystal',
          'It counts both rising and falling edges',
          'It uses a longer gate time',
        ],
        answer: 0,
        explain: 'A conventional counter resolves 1 Hz in 1 s, 1.7 % of 60 Hz. A reciprocal counter counts a 10 MHz clock over whole input cycles, about seven digits in a second at any frequency.',
      },
      {
        type: 'numeric',
        q: 'A DDS generator has a 50 MHz clock and a 32-bit phase accumulator. What frequency does a tuning word of M = 85,899 give?',
        answer: 1000,
        unit: 'Hz',
        tolerance: 0.01,
        calc: '85899*50e6/2^32',
        explain: '$f = Mf_{clk}/2^N$ = 85,899 × 50 MHz / 4,294,967,296 ≈ 1000.0 Hz.',
      },
      {
        type: 'match',
        q: 'Match each item to its use.',
        pairs: [
          ['LCR meter', 'Measures inductance, capacitance and losses at a test frequency'],
          ['Decade box', 'Dials in a resistance to try values in a circuit'],
          ['50 Ω terminator', 'Matches a coax line at a high-impedance input'],
          ['Frequency counter', 'Counts input cycles in a precise gate time'],
        ],
        explain: 'Each completes the bench in its own way.',
      },
      {
        type: 'mcq',
        q: 'A counter with a ±5 ppm timebase measures a 10 MHz signal with a 10 s gate. What limits the accuracy?',
        choices: ['The timebase: ±50 Hz, far more than the ±0.1 Hz count resolution', 'The ±1 count: ±0.1 Hz', 'The input amplifier', 'Nothing: the reading is exact to the last digit'],
        answer: 0,
        explain: '5 × 10⁻⁶ × 10 MHz = 50 Hz. Longer gates add digits but cannot remove a timebase error.',
      },
      { type: 'gen', exercise: 'supply-cvcc' },
      { type: 'gen', exercise: 'counter-resolution' },
      {
        type: 'mcq',
        q: 'A function generator and an oscilloscope are both plugged into grounded outlets. Before either is connected to the circuit, how are the generator’s BNC shell and the scope’s ground clip related?',
        choices: [
          'They are already joined, through the power cords and the building’s ground wiring',
          'They are isolated from each other until both touch the circuit',
          'The scope’s clip is at 120 V above the generator’s shell',
          'They are joined only while the generator’s output is switched on',
        ],
        answer: 0,
        explain: 'Each is tied to its plug’s ground prong, and so to earth ground. Clip the scope’s ground anywhere but the circuit’s ground and that point is shorted to ground through the instruments.',
      },
      {
        type: 'tf',
        q: 'A variable transformer (Variac) turned down to 20 V makes line-powered equipment safe to touch, because it isolates the equipment from the power line.',
        answer: false,
        explain: 'A Variac is an autotransformer: one winding, no isolation. One of its output terminals may be at the full 120 V from ground at any setting. Only an isolation transformer breaks the path to ground.',
      },
    ],
  });
})();
