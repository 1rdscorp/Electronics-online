/* AC networks — lesson: Using the oscilloscope */
(function () {
  'use strict';
  const FIG = EL.ac2Figs;

  EL.lesson({
    id: 'oscilloscope',
    subcategory: 'ac-circuits',
    title: 'Using the oscilloscope',
    summary: 'What an oscilloscope screen shows and how to drive one: volts/div, position and coupling; time/div; the trigger and why an untriggered trace rolls; ×1 and ×10 probes and compensation; measuring amplitude, period, frequency, duty cycle and phase with the graticule, cursors and automatic measurements — and the ground-clip rule that keeps you and the scope safe.',
    level: 'beginner',
    minutes: 45,
    objectives: [
      'Explain what the screen shows and read voltage and time from the graticule',
      'Set volts/div, position, coupling and time/div to display a signal well',
      'Use the trigger source, level, slope and mode to get a stable trace, and explain why an untriggered trace rolls',
      'Choose and compensate a ×10 probe and set the matching channel factor',
      'Measure amplitude, period, frequency, duty cycle and the phase between two channels, and use the scope safely',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 8, section 8-9, The Oscilloscope' },
      { book: 'grob', where: 'Appendix E, Using the Oscilloscope' },
      { book: 'maini', where: 'Chapter 16, 16.7 Oscilloscope; 16.10 Digital Oscilloscopes; 16.11 Analogue Versus Digital; 16.12 Oscilloscope Specifications; 16.13 Oscilloscope Probes (16.13.1 Probe Compensation)' },
      { book: 'scherz', where: 'Chapter 7, 7.4 Oscilloscopes; 7.5.5 Oscilloscope; 7.5.6 Oscilloscope Probes' },
    ],
    tags: ['oscilloscope', 'trigger', 'probe', 'volts per division', 'time base', 'measurement'],
    blocks: [
      {
        type: 'text',
        md:
          'A multimeter boils a signal down to one number. An [[oscilloscope]] draws the whole thing: voltage up the screen, time across it. With it you can see a waveform’s shape, measure its size and timing, compare two signals, and spot the glitch that a meter would average away. It is the instrument you will use most at the bench, and every one — old analog or modern digital — has the same core controls.',
      },
      { type: 'figure', svg: FIG.frontPanel(), caption: 'The parts of a typical two-channel scope: the screen with its graticule, the vertical controls for each channel, the horizontal (time base) controls, the trigger, the inputs and the probe-adjust terminal.' },
      { type: 'text', md: '## The screen and the graticule' },
      {
        type: 'text',
        md:
          'The screen is ruled into a grid, the [[graticule]]: usually **10 divisions across and 8 up**, with small ticks every fifth of a division along the center lines. You never read voltages straight off the screen; you count divisions and multiply by the scale factor that the controls have set. The scales are shown along the bottom edge of the screen.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Vertical (each channel)', md: '* **VOLTS/DIV** — the [[volts per division]] scale: how many volts one division up the screen represents\n* **POSITION** — moves the trace up or down; a marker shows where 0 V sits\n* **Coupling** — DC (everything), AC (blocks the DC part), GND (shows the 0 V line)\n* **Probe setting** — ×1 or ×10, to match the probe' },
          { title: 'Horizontal (time base)', md: '* **TIME/DIV** — the [[time base]]: how much time one division across represents\n* **POSITION** — slides the picture left or right, moving the trigger point\n* A smaller time/div zooms in on fewer cycles; a larger one shows more cycles, smaller' },
        ],
      },
      {
        type: 'formula',
        tex: 'V = n_{div} \\times \\text{VOLTS/DIV} \\qquad T = n_{div} \\times \\text{TIME/DIV} \\qquad f = \\frac{1}{T}',
        caption: 'Reading the screen',
        where: [
          ['n_{div}', 'number of divisions measured on the graticule (use the minor ticks for tenths)'],
          ['V', 'the voltage difference covered, e.g. peak-to-peak'],
          ['T', 'the time covered, e.g. one period'],
        ],
      },
      { type: 'figure', svg: FIG.reading(false), caption: 'Count divisions, then multiply. Measure peak to peak (the clearest edges) and measure the period between two matching points, such as rising zero crossings.' },
      {
        type: 'example',
        title: 'Reading a sine wave',
        problem: 'On the screen above the trace is 4.4 divisions from top to bottom at 2 V/div, and one cycle spans 5 divisions at 0.2 ms/div. Find the peak-to-peak, peak and rms voltages, the period and the frequency.',
        steps: [
          '$V_{pp} = 4.4 \\times 2 = 8.8$ V, so $V_p = 4.4$ V and $V_{rms} = 4.4/\\sqrt{2} = 3.11$ V.',
          '$T = 5 \\times 0.2 \\text{ ms} = 1.0$ ms.',
          '$f = 1/T = 1/0.001 = 1000$ Hz = 1 kHz.',
        ],
        answer: '8.8 V p-p (3.11 V rms), T = 1 ms, f = 1 kHz',
        solved: { svg: FIG.reading(true), caption: 'The same screen with its readings: each count of divisions multiplied by the scale it was measured against.' },
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Make the trace big',
        md: 'Choose the smallest VOLTS/DIV that keeps the whole trace on the screen — ideally 4 to 8 divisions tall — and a TIME/DIV that shows one to three cycles. A trace two divisions tall read to a tenth of a division is only 5 % accurate; one seven divisions tall is better than 2 %.',
      },
      {
        type: 'sim',
        id: 'scope-trainer',
        caption: 'A two-channel scope with a function generator. CH1 watches the generator, CH2 the output of a small RC filter. Try every control: change VOLTS/DIV and TIME/DIV, move the trace, switch the coupling, and turn the trigger level above the trace to see what happens.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'One complete cycle of a waveform spans 4 divisions with the time base at 50 µs/div. What is its frequency?',
          answer: 5000,
          unit: 'Hz',
          tolerance: 0.01,
          calc: [{ expr: '4*50e-6', label: 'Period $T$ (s)', unit: 's' }, { expr: '1/Ans', label: 'Frequency $f = 1/T$' }],
          explain: '$T = 4 \\times 50$ µs $= 200$ µs, so $f = 1/200\\text{ µs} = 5$ kHz.',
        },
      },
      { type: 'text', md: '## The trigger: getting a stable picture' },
      {
        type: 'text',
        md:
          'The scope draws the signal sweep after sweep, many times a second, on top of each other. If every sweep started at a random point on the wave, the copies would not line up and the picture would slide sideways and blur: the trace **rolls**. The [[trigger]] prevents that. It watches one signal (the **source**) and starts each sweep only when that signal crosses a chosen **level** in a chosen direction (the **slope**: rising or falling). Every sweep then begins at the same point of the wave, and the copies sit exactly on top of each other.',
      },
      {
        type: 'figure',
        svg: FIG.trigger(),
        caption: 'Top: the signal as it arrives, with the sweeps the scope makes of it. Every sweep starts where the wave rises through the trigger level, so each one shows the same piece of the wave. Bottom: what that looks like on the screen with rising slope and with falling slope, and what happens when the scope is not triggered and each sweep starts somewhere else.',
      },
      {
        type: 'table',
        head: ['Trigger setting', 'What it does', 'Typical choice'],
        rows: [
          ['Source', 'which signal the trigger watches', 'the channel with the cleanest, largest signal'],
          ['Level', 'the voltage that must be crossed', 'somewhere inside the trace, often near its middle'],
          ['Slope', 'rising (↑) or falling (↓) crossing', 'rising'],
          ['Mode: AUTO', 'sweeps even without a trigger, so a trace always appears (it rolls if untriggered)', 'for finding a signal'],
          ['Mode: NORMAL', 'sweeps only when triggered; otherwise holds the last trace', 'for rare or irregular events'],
          ['Mode: SINGLE', 'captures one sweep at the next trigger and stops', 'for one-time events (digital scopes)'],
        ],
      },
      {
        type: 'steps',
        title: 'From nothing to a stable trace',
        items: [
          { title: 'Find zero', md: 'Set the channel to GND coupling and use POSITION to put the flat line on a graticule line (often the center). Switch back to DC.' },
          { title: 'Set the vertical scale', md: 'Adjust VOLTS/DIV until the trace fills 4–8 divisions without going off the screen.' },
          { title: 'Set the time base', md: 'Adjust TIME/DIV for one to three cycles across the screen.' },
          { title: 'Trigger', md: 'Select the source channel and rising slope, and bring the trigger LEVEL inside the trace. The trigger indicator lights and the picture stops moving.' },
          { title: 'Measure', md: 'Count divisions, or use the cursors or automatic measurements.' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In AUTO mode the trace keeps drifting sideways across the screen. What should you adjust first?',
          choices: ['VOLTS/DIV', 'The trigger level, so that it lies within the trace', 'The probe compensation', 'The vertical POSITION'],
          answer: 1,
          explain: 'A rolling trace means the scope is not triggering. In AUTO it sweeps anyway, starting at random points. Bring the level inside the trigger source’s trace (and check the source is the right channel).',
        },
      },
      { type: 'text', md: '## Coupling: DC, AC and GND' },
      {
        type: 'text',
        md:
          '[[Input coupling|DC coupling]] shows the true voltage, steady part and all. **AC coupling** puts a capacitor in series with the input so only the changing part is shown, centered on the screen. That matters when a small AC signal rides on a large DC level — the classic case being the ripple on a power supply. At 5 V/div the ripple on a 15 V supply is a slightly thickened line; at 0.1 V/div with DC coupling the trace would sit 150 divisions above the ground line, far off the top of the screen. With AC coupling you can use 0.1 V/div and see the ripple clearly. The price: AC coupling is a high-pass filter (cutoff a few hertz), so it hides DC levels and distorts very slow signals.',
      },
      {
        type: 'figure',
        svg: FIG.coupling(),
        caption: 'The supply of the text on both settings. With DC coupling the scale has to be coarse enough to keep 15 V on the screen, and 0.3 V of ripple disappears into the thickness of the trace. With AC coupling the steady 15 V is gone, the trace sits on the 0 V marker, and the scale can be fifty times finer.',
      },
      { type: 'text', md: '## Probes: ×1, ×10 and compensation' },
      {
        type: 'text',
        md:
          'A scope input looks like about 1 MΩ in parallel with 15–20 pF, and a probe cable adds more capacitance. Connected directly (a **×1** probe), that load can disturb the circuit, especially at high frequencies. A **×10** [[attenuator probe]] has a 9 MΩ resistor in its tip, so the circuit sees 10 MΩ and far less capacitance — at the cost of dividing the signal by ten. The scope must be told: set the channel’s probe factor to ×10 and it multiplies its readings back up. If the probe and the channel setting disagree, **every reading is wrong by a factor of ten**.',
      },
      {
        type: 'figure',
        svg: FIG.probe(),
        caption: 'A ×10 probe and the scope input form a voltage divider. For slow signals the two resistors set the ratio; for fast edges the two capacitances do. The small trimmer in the probe is there to make both ratios the same.',
      },
      {
        type: 'text',
        md:
          'To keep the ×10 divider accurate at all frequencies, the probe has a small trimmer capacitor that must match the scope input. This is [[probe compensation]]. Clip the probe to the scope’s probe-adjust terminal, which gives a square wave (often 1 kHz), and turn the trimmer until the tops are flat.',
      },
      { type: 'figure', svg: FIG.compensation(), caption: 'The probe-adjust square wave with the trimmer set too low, right and too high (computed for the divider above). An over-compensated probe exaggerates sharp edges (overshoot); an under-compensated one rounds them off. Both give wrong amplitudes on fast signals. Compensate each probe on the channel you will use it with.' },
      { type: 'text', md: '## Measuring with two channels' },
      {
        type: 'text',
        md:
          'With two signals of the same frequency on the screen — for example the input and output of a filter — the time between matching points gives the phase difference. Trigger on one channel, measure the time Δt between the two rising zero crossings and the period T, and scale to 360°:',
      },
      {
        type: 'formula',
        tex: '\\phi = \\frac{\\Delta t}{T} \\times 360° \\qquad \\text{duty cycle} = \\frac{t_{high}}{T} \\times 100\\,\\%',
        caption: 'Phase difference between two channels, and the duty cycle of a pulse wave',
        where: [
          ['\\Delta t', 'time from a point on one wave to the matching point on the other'],
          ['T', 'period of either wave'],
          ['t_{high}', 'time for which a pulse wave is high in each period'],
        ],
      },
      { type: 'figure', svg: FIG.phase(), caption: 'CH2 crosses zero (rising) one division after CH1, and a period is eight divisions. Since CH2 is later, it lags.' },
      {
        type: 'example',
        title: 'Phase and duty cycle',
        problem: '(a) On the screen above the time base is 125 µs/div. Find the frequency and the phase difference. (b) A pulse wave is high for 2 divisions of a 5-division period. What is its duty cycle?',
        steps: [
          '(a) $T = 8 \\times 125$ µs $= 1$ ms, so $f = 1$ kHz. $\\Delta t = 1 \\times 125$ µs $= 125$ µs.',
          '$\\phi = (125/1000) \\times 360° = 45°$; CH2 lags CH1 by 45°.',
          '(b) Duty cycle $= 2/5 \\times 100\\,\\% = 40\\,\\%$ — the time base setting does not matter for a ratio.',
        ],
        answer: '(a) 1 kHz, CH2 lags by 45°; (b) 40 %',
        figure: { svg: FIG.phaseExample(false), caption: 'The pulse wave of part (b). Part (a) uses the two-channel screen above.' },
        solved: { svg: FIG.phaseExample(true), caption: 'Both answers are ratios of two counts of divisions: a delay to a period, and a high time to a period.' },
      },
      {
        type: 'figure',
        svg: FIG.lissajous(),
        caption: 'A second way to see a phase difference, without a time axis. In XY mode CH1 moves the spot sideways and CH2 moves it up and down, and two sine waves of the same frequency draw an ellipse, a Lissajous figure. The height at which it crosses the vertical center line, divided by its full height, is $\\sin\\phi$: a straight line means 0° (or 180°), a circle 90°.',
      },
      {
        type: 'text',
        md:
          '### Cursors and automatic measurements\n\nDigital scopes add two helpers. **Cursors** are two lines you drag onto the trace — vertical ones read the time between them (ΔT, and 1/ΔT as a frequency), horizontal ones read a voltage difference (ΔV). **Automatic measurements** compute peak-to-peak, rms, frequency, period, duty cycle, rise time and phase from the captured record. They are quick and precise, but they trust the trace: if the signal is clipped off the screen, too small, noisy or shows less than one cycle, the numbers will be wrong or missing. Always look at the picture first.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'The ground clip is connected to earth ground',
        md:
          'On an ordinary bench scope the probe’s ground clip is joined, through the scope’s power cord, to the safety ground of the wall outlet (earth ground). Clipping it to any point that is not at earth-ground potential — anywhere in a line-powered circuit without an isolation transformer, for instance — creates a short circuit through the probe and scope. It can vaporize the clip lead, destroy the circuit or the scope, and expose you to line voltage.\n\n' +
          '* Connect the ground clip only to the circuit’s ground, and only when that ground is (or may safely be) at earth-ground potential.\n' +
          '* **Never** remove or defeat the scope’s ground connection (the third prong of its plug) to “float” it.\n' +
          '* To measure across a component that is not at ground, use two channels and subtract them (A − B) or a differential probe.\n' +
          '* Check that probe and scope voltage and category (CAT) ratings suit the circuit. Line-voltage work needs suitable training and equipment.',
      },
      {
        type: 'figure',
        svg: FIG.groundClip(),
        caption: 'The fault the rule prevents. The scope’s chassis and its ground clip are tied to the safety ground, which is joined to the neutral at the service panel. Clip the lead to a point at line voltage and the red loop closes: the line is shorted through the clip lead and the scope, with nothing but the wiring to limit the current.',
      },
      {
        type: 'text',
        md:
          '## Digital scopes: bandwidth, sample rate and record length\n\n' +
          'Almost every scope sold today is a **digital storage oscilloscope** (DSO). Behind the vertical controls sits a fast ADC, usually 8 bits (256 levels over the screen height), that fills a memory with samples; the scope draws the trace from them. Three specifications describe how faithfully it does that.\n\n' +
          '* **Bandwidth** — the frequency at which a sine wave is shown 3 dB (about 30 %) too small. Choose 3 to 5 times the highest frequency you care about. For square waves the scope’s own **rise time** matters, and it is set by the bandwidth.\n' +
          '* **Sample rate** — samples per second. It must be comfortably more than twice the bandwidth, typically 2.5 to 5 times, for the trace between samples to be reconstructed.\n' +
          '* **Record length** — samples stored per capture. The screen spans ten divisions, so the sample rate actually used is the record length divided by $10 \\times$ time/div. At slow time bases a short memory forces the sample rate down.',
      },
      {
        type: 'figure',
        svg: FIG.blocks(),
        caption: 'Inside a digital scope. The signal path runs along the top, from the input to the display; the trigger and the time base decide when the samples are taken. Every front-panel control belongs to one of these blocks.',
      },
      {
        type: 'formula',
        tex: 't_r \\approx \\frac{0.35}{BW} \\qquad t_{shown} \\approx \\sqrt{t_{sig}^2 + t_r^2}',
        caption: 'The rise time of a scope (and probe) from its bandwidth, and the rise time it displays for a real edge',
        where: [
          ['t_r', '10–90 % rise time of the scope itself'],
          ['BW', '−3 dB bandwidth of the scope and probe'],
          ['t_{sig}', 'true rise time of the signal'],
        ],
      },
      {
        type: 'example',
        title: 'Is the scope fast enough?',
        problem: 'An edge really rises in 5 ns. What rise time does a 100 MHz scope show, and a 500 MHz one?',
        steps: [
          '100 MHz: $t_r$ = 0.35/100 MHz = 3.5 ns, so it shows $\\sqrt{5^2 + 3.5^2}$ = 6.1 ns, 22 % too slow.',
          '500 MHz: $t_r$ = 0.7 ns, so it shows $\\sqrt{5^2 + 0.7^2}$ = 5.05 ns, within 1 %.',
        ],
        answer: 'About 6.1 ns and 5.05 ns. For rise-time work, the scope should be three to five times faster than the edge.',
        figure: { svg: FIG.riseExample(false), caption: 'The edge as it really is. Rise time is measured between the 10 % and 90 % levels.' },
        solved: { svg: FIG.riseExample(true), caption: 'The same edge as the two scopes draw it. The 500 MHz scope’s trace lies almost on top of the real edge; the 100 MHz scope, with a 3.5 ns rise time of its own, leans the edge over.' },
      },
      {
        type: 'text',
        md: 'If the sample rate falls below twice the signal frequency, the samples can trace out a slow wave that does not exist: [[aliasing]]. Suspect it whenever a trace looks oddly slow or will not trigger steadily. Change the time/div: a real waveform rescales, an alias jumps to a different frequency.',
      },
      { type: 'figure', svg: FIG.alias(), caption: 'A signal of 4.2 cycles per division sampled 4 times per division. The samples are perfectly real, but the line joining them is an alias at 0.2 cycles per division.' },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A DSO stores 10,000 samples per capture and is set to 1 ms/div. What is the time between samples?',
          answer: 1e-6,
          unit: 's',
          tolerance: 0.01,
          calc: [{ expr: '10*1e-3', label: 'Time on screen', unit: 's' }, { expr: 'Ans/10000', label: 'Time between samples', unit: 's' }],
          explain: 'The screen shows 10 × 1 ms = 10 ms, and 10,000 samples share it: **1 µs** apart, a sample rate of only 1 MS/s, whatever the scope’s maximum.',
        },
      },
      {
        type: 'text',
        md: '### Beyond the passive probe\n\nThe ×10 passive probe covers most work. Other probes solve particular problems; the differential probe is the safe way to look at signals that are not referred to ground (see [electrical safety](#lesson-electrical-safety)).',
      },
      {
        type: 'table',
        head: ['Probe', 'Use it for', 'Watch out for'],
        rows: [
          ['Passive ×10', 'general work to a few hundred MHz; about 10 MΩ ∥ 10–15 pF', 'a long ground lead rings on fast edges: use the short spring ground'],
          ['Active (FET)', 'fast signals in high-impedance circuits; under 1 pF', 'small input range (a few volts); easily damaged'],
          ['Differential', 'the voltage between two points, neither of them at ground', 'stay within its common-mode voltage rating'],
          ['High-voltage', 'hundreds to thousands of volts referred to ground (×100, ×1000)', 'its ground lead is still tied to earth ground'],
          ['Current', 'clamps around a wire, no need to break the circuit; Hall types read DC too', 'zero (degauss) it before use; mind the current rating'],
          ['50 Ω (low-impedance)', 'very fast signals in 50 Ω circuits, into a 50 Ω input', 'loads ordinary circuits heavily (typically 500 Ω)'],
        ],
        caption: 'Common oscilloscope probe types. Check the voltage and category ratings of every probe as well as the scope.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Floyd introduces the oscilloscope, its controls, triggering and probe compensation in section 8-9, alongside the sine wave. Grob’s Appendix E is a practical guide to using the oscilloscope for voltage, time and phase measurements.',
      },
      {
        type: 'keypoints',
        items: [
          'The screen plots voltage (up) against time (across) on a 10 × 8 division graticule: voltage = divisions × V/div, time = divisions × time/div, f = 1/T.',
          'Make the trace 4–8 divisions tall and show one to three cycles for the best accuracy.',
          'The trigger starts every sweep at the same level and slope on the source signal. If the level is outside the trace, AUTO mode rolls and NORMAL mode waits.',
          'DC coupling shows everything; AC coupling removes the DC so you can zoom in on ripple; GND shows the 0 V line.',
          'A ×10 probe loads the circuit less; set the channel to ×10 too, and compensate it on the probe-adjust square wave.',
          'Phase = Δt/T × 360°; duty cycle = high time / period. Cursors and automatic measurements help, but only on a good trace.',
          'The ground clip is tied to earth ground through the power cord: connect it only to ground.',
          'A digital scope is described by bandwidth (rise time ≈ 0.35/BW), sample rate and record length. At slow time bases the sample rate falls, and too few samples per cycle can draw an alias.',
        ],
      },
    ],
    quiz: [
      { type: 'numeric', q: 'A trace is 5.6 divisions from top to bottom with VOLTS/DIV at 0.5 V. What is its peak-to-peak voltage?', answer: 2.8, unit: 'V', tolerance: 0.01, calc: '5.6*0.5', explain: '$5.6 \\times 0.5 = 2.8$ V peak to peak.' },
      { type: 'numeric', q: 'One cycle spans 4 divisions at 0.5 ms/div. What is the frequency?', answer: 500, unit: 'Hz', tolerance: 0.01, calc: [{ expr: '4*0.5e-3', label: 'Period $T$ (s)', unit: 's' }, { expr: '1/Ans', label: 'Frequency $f = 1/T$' }], explain: '$T = 4 \\times 0.5$ ms $= 2$ ms, so $f = 1/0.002 = 500$ Hz.' },
      {
        type: 'mcq',
        q: 'Which control decides the point on the waveform at which each sweep starts?',
        choices: ['VOLTS/DIV', 'TIME/DIV', 'The trigger level and slope', 'The vertical position'],
        answer: 2,
        explain: 'The trigger starts the sweep when the source signal crosses the level in the chosen direction (slope).',
      },
      { type: 'tf', q: 'If a ×10 probe is used with the channel set to ×1, the scope reports voltages ten times too small.', answer: true, explain: 'The probe divides the signal by ten but the scope does not multiply it back, so every reading is a tenth of the true value.' },
      {
        type: 'multi',
        q: 'Which statements about AC coupling are true?',
        choices: ['It blocks the DC part of the signal', 'It lets you use a sensitive V/div to see ripple on a DC supply', 'It can distort very low-frequency signals', 'It shows the true DC level of the signal'],
        answer: [0, 1, 2],
        explain: 'AC coupling is a series capacitor — a high-pass filter. It removes the DC (so it cannot show the DC level) and attenuates and distorts signals of only a few hertz.',
      },
      { type: 'numeric', q: 'Two waves of the same frequency are on the screen. A period is 8 divisions, and CH2 crosses zero 0.8 divisions after CH1. What is the phase difference in degrees?', answer: 36, unit: '°', tolerance: 0.01, calc: '0.8/8*360', explain: '$\\phi = (0.8/8) \\times 360° = 36°$, with CH2 lagging.' },
      { type: 'numeric', q: 'A pulse wave is high for 2 divisions and its period is 5 divisions. What is its duty cycle in percent?', answer: 40, unit: '%', tolerance: 0.01, calc: '2/5*100', explain: '$2/5 \\times 100\\,\\% = 40\\,\\%$.' },
      {
        type: 'order',
        q: 'Put the steps for getting a stable, readable trace in order.',
        items: ['Set GND coupling and position the zero line', 'Switch to DC coupling and set VOLTS/DIV for a 4–8 division trace', 'Set TIME/DIV for one to three cycles', 'Choose the trigger source and slope and bring the level inside the trace', 'Read the divisions, or use the cursors'],
        explain: 'Zero first, then the two scales, then the trigger to freeze the picture, then measure.',
      },
      {
        type: 'match',
        q: 'Match each control with what it sets.',
        pairs: [
          ['VOLTS/DIV', 'vertical scale'],
          ['TIME/DIV', 'horizontal scale'],
          ['Trigger level', 'where on the wave each sweep starts'],
          ['Probe trimmer', 'flat tops on the calibration square wave'],
        ],
        explain: 'Two scales, one trigger, and the probe’s compensation adjustment.',
      },
      { type: 'gen', exercise: 'scope-reading' },
    ],
  });
})();
