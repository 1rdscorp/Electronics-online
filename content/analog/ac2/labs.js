/* AC networks, resonance, filters and the oscilloscope — guided labs:
 * using the oscilloscope, measuring a series resonance curve, and measuring an RC filter. */
(function () {
  'use strict';
  const SUB = 'ac-circuits';
  const near = (a, b, rel) => isFinite(a) && isFinite(b) && Math.abs(a - b) <= Math.abs(b) * rel;
  const between = (v, lo, hi) => isFinite(v) && v >= lo && v <= hi;

  /* ================================================================ oscilloscope */
  const onGen = (fn) => (s, d) => s.conn === 'gen' && fn(s, d);
  const stable1 = (s) => s.triggered && between(s.cyclesOnScreen, 1.5, 5) && between(s.ch1HeightDiv, 4, 8.1) && s.ch1OnScreen;

  EL.lab({
    id: 'oscilloscope-lab',
    subcategory: SUB,
    lesson: 'oscilloscope',
    title: 'Using the oscilloscope: amplitude, frequency, phase and ripple',
    level: 'beginner',
    minutes: 30,
    intro:
      'This lab is a first session at a real bench. You check the probe on the scope’s probe-adjust terminal, get a **stable picture** of a sine wave, read its **peak-to-peak voltage, period and frequency** from the grid, see what a wrong **probe setting** does to every reading, measure the **phase shift** between two channels with cursors, and finally use **AC coupling** to look at a few hundred millivolts of ripple sitting on a 15 V supply.\n\nThe scope was left in a mess by the last user — that is part of the exercise.',
    objectives: [
      'Compensate a ×10 probe with the square wave from the probe-adjust terminal',
      'Use VOLTS/DIV, TIME/DIV and the trigger level to get a stable, well-sized trace',
      'Read peak-to-peak voltage, period and frequency from the graticule and check them with the probe factor',
      'Measure the time shift between two channels with cursors and convert it to a phase angle',
      'Use AC coupling to measure small ripple on a large DC voltage',
    ],
    equipment: [
      'Two-channel oscilloscope with ×10 probes',
      'Function generator set to a 1 kHz, 6 V peak-to-peak sine',
      'RC low-pass network, 1 kΩ and 100 nF (probe 2 sits on its output)',
      'Low-voltage DC supply with a smoothing capacitor and a 5 V regulator',
    ],
    sim: {
      id: 'scope-trainer',
      params: { conn: 'cal', comp1: 3, vdiv1: 2, tdiv: 0.001, trigLevel: 4, on2: false, curs: 'off', measure: false },
    },
    steps: [
      {
        title: 'Compensate the probe',
        md: 'The channel 1 probe is clipped to the scope’s **probe-adjust** terminal (marked CAL on many scopes), a 1 kHz square wave from 0 to 5 V; channel 2 is switched off for now. At 1 ms/div the edges are too close together to judge, so turn **TIME/DIV** down to **0.1 ms** or **0.2 ms**. The corners of the square wave overshoot: the probe is **over-compensated**. Turn the **CH1 probe trimmer** until the tops are flat and the corners are square.',
        check: (s) => s.conn === 'cal' && s.comp1 === 0 && s.tdiv <= 0.0002 + 1e-12,
        apply: { conn: 'cal', comp1: 0, tdiv: 0.0001 },
        hint: 'The trimmer is in the **Channel 1** group under the bench. The flat position is in the middle of its range.',
        question: {
          type: 'mcq',
          q: 'You skip this step and measure a 20 kHz square wave with the over-compensated probe. What do you see?',
          choices: [
            'Spikes at every edge, so the peak-to-peak reading is too high',
            'Rounded corners, so the edges look slower than they are',
            'Exactly the right waveform: compensation only matters at DC',
            'A trace ten times too large',
          ],
          answer: 0,
          explain: 'Over-compensation lets too much of the fast edge through, so the scope shows overshoot spikes and reads the amplitude high. Under-compensation does the opposite and rounds the corners. Check the probe on the probe-adjust terminal every time you connect it to a different channel or scope.',
        },
      },
      {
        title: 'Connect to the generator and set VOLTS/DIV',
        md: 'Choose **Probes connected to: Generator** (or press **MOVE PROBES** on the panel). Channel 1 now shows the 1 kHz, 6 V p-p sine — but the picture is poor. First size it vertically: set **VOLTS/DIV** so the trace is between **4 and 8 divisions** tall and fully on the screen.',
        check: onGen((s) => between(s.ch1HeightDiv, 4, 8.1) && s.ch1OnScreen),
        apply: { conn: 'gen', vdiv1: 1, pos1: 0 },
        hint: '6 V p-p at 1 V/div is 6 divisions. Use **POSITION** to center the trace if it sits off-center.',
      },
      {
        title: 'Trigger and time base',
        md: 'The trace runs across the screen because the **trigger level** (4 V) is above the top of the signal (+3 V), so the scope never finds a trigger point and draws free-running sweeps. Bring the **trigger LEVEL** inside the signal — 0 V on a rising slope is the usual choice — and set **TIME/DIV** so **2 to 5 cycles** fill the screen. The status strip changes to **Trig’d** when the trace locks.',
        check: onGen(stable1),
        apply: { vdiv1: 1, pos1: 0, trigSrc: 'ch1', trigLevel: 0, trigSlope: 'rise', trigMode: 'auto', tdiv: 0.0002, hpos: 0 },
        question: {
          type: 'mcq',
          q: 'With the trigger mode on AUTO and the level above the signal, why does the trace roll instead of disappearing?',
          choices: [
            'AUTO starts a sweep by itself when no trigger arrives, so each sweep begins at a random point of the wave',
            'The trigger level is ignored in AUTO mode',
            'The probe is not compensated',
            'The generator frequency is drifting',
          ],
          answer: 0,
          explain: 'In AUTO the scope starts its own sweep after a short wait if no trigger event occurs, so you always see something — but each sweep starts at a different phase and the picture slides. In NORMAL mode the screen would simply freeze or stay blank until a valid trigger arrives.',
        },
      },
      {
        title: 'Read the amplitude',
        md: 'Count the divisions from the lowest to the highest point of the trace and multiply by the VOLTS/DIV setting. The channel already allows for the ×10 probe, so the setting shown is the voltage at the probe tip per division. Record $V_{pp}$, then work out the rms value of the sine.',
        record: [
          { key: 'vpp', label: 'Peak-to-peak voltage $V_{pp}$', unit: 'V', expect: (s) => s.ch1PP, tolerance: 0.05 },
          { key: 'vrms', label: 'RMS value $V_{pp}/(2\\sqrt{2})$', unit: 'V', expect: (s) => s.ch1PP / (2 * Math.SQRT2), tolerance: 0.05 },
        ],
        hint: 'For a sine, $V_{rms} = V_p/\\sqrt{2} = V_{pp}/(2\\sqrt{2})$. A digital multimeter on the AC range would read this rms value.',
      },
      {
        title: 'Read the period and frequency',
        md: 'Measure the horizontal distance of one full cycle — for example between two rising zero crossings — and multiply by TIME/DIV. Record the period in milliseconds and the frequency $f = 1/T$ in hertz.',
        record: [
          { key: 'T', label: 'Period $T$', unit: 'ms', expect: (s) => s.ch1Period * 1000, tolerance: 0.05 },
          { key: 'f', label: 'Frequency $f = 1/T$', unit: 'Hz', expect: (s) => s.ch1Freq, tolerance: 0.05 },
        ],
        hint: 'At 0.2 ms/div, a 1 kHz wave repeats every 5 divisions.',
      },
      {
        title: 'A wrong probe setting',
        md: 'A common bench mistake: the slide switch on the probe body is moved to **×1**, but the channel still assumes a ×10 probe. Set **Switch on the probe** to **×1** for channel 1, leave **Channel probe setting** at ×10, and turn VOLTS/DIV until the trace fits on the screen again. Record the peak-to-peak voltage the scope now **claims**.',
        check: onGen((s) => s.probe1 === 1 && s.pset1 === 10 && s.ch1OnScreen && between(s.ch1HeightDiv, 2, 8.1)),
        apply: { probe1: 1, pset1: 10, vdiv1: 10, pos1: 0 },
        record: [{ key: 'vppWrong', label: 'Indicated $V_{pp}$ with the mismatch', unit: 'V', expect: (s) => s.ch1PP, tolerance: 0.05 }],
        question: {
          type: 'mcq',
          q: 'The generator has not changed. Why does the scope now show about 60 V p-p?',
          choices: [
            'The probe no longer divides by 10, but the channel still multiplies its reading by 10',
            'A ×1 probe adds gain to the signal',
            'The generator output rises when the probe loading falls',
            'AC coupling was switched on',
          ],
          answer: 0,
          explain: 'A ×10 probe divides the signal by ten and the channel multiplies by ten to show the tip voltage. With the probe at ×1, the full 6 V reaches the input and the channel still multiplies by ten: every reading is ten times too large. Always check that the probe switch and the channel setting agree.',
        },
      },
      {
        title: 'Put the probe right',
        md: 'Set the probe switch back to **×10** (or set the channel to ×1 to match the probe), then return VOLTS/DIV so the trace is 4 to 8 divisions tall again. The reading should be back to the generator’s 6 V p-p.',
        check: onGen((s) => s.probe1 === s.pset1 && between(s.ch1HeightDiv, 4, 8.1) && s.ch1OnScreen && near(s.ch1PP, s.ch1Vpp, 0.05)),
        apply: { probe1: 10, pset1: 10, vdiv1: 1, pos1: 0 },
      },
      {
        title: 'Switch on channel 2',
        md: 'Probe 2 sits on the output of the 1 kΩ / 100 nF low-pass network fed by the generator. Turn **channel 2 on**, check that its probe switch and channel setting agree, and set its VOLTS/DIV so the trace is at least 3 divisions tall. Record its peak-to-peak voltage.',
        check: onGen((s) => s.on2 && s.ch2OnScreen && s.ch2HeightDiv >= 3 && s.probe2 === s.pset2),
        apply: { on2: true, probe2: 10, pset2: 10, vdiv2: 1, pos2: 0, coup2: 'dc' },
        record: [{ key: 'vpp2', label: 'Channel 2 peak-to-peak voltage', unit: 'V', expect: (s) => s.ch2PP, tolerance: 0.05 }],
        hint: 'The filter’s cutoff is 1.59 kHz, so at 1 kHz the output is a little smaller than the input.',
      },
      {
        title: 'Measure the time shift with cursors',
        md: 'Spread the picture out: set **TIME/DIV** to **50 µs** and move the trace left with **H POS** (about −4 div) so a rising zero crossing of both channels is on the screen. Switch **Cursors** to **time**, put cursor A on the rising zero crossing of channel 1 and cursor B on the next rising zero crossing of channel 2. Record the cursor reading $\\Delta T$, then convert it to a phase angle: $\\varphi = 360\\deg \\times \\Delta T / T$.',
        check: onGen((s) => s.on2 && s.curs === 'time' && s.lagTime > 0 && Math.abs(s.dT - s.lagTime) <= 0.15 * s.lagTime),
        apply: { on2: true, tdiv: 0.00005, hpos: -4, trigLevel: 0, trigSlope: 'rise', curs: 'time', cursAt: 'phase' },
        record: [
          { key: 'dt', label: 'Time shift $\\Delta T$', unit: 'µs', expect: (s) => s.lagTime * 1e6, tolerance: 0.1 },
          { key: 'phi', label: 'Phase lag of channel 2', unit: '°', expect: (s) => s.lagDeg, tolerance: 0.1 },
        ],
        hint: 'Drag the dashed cursor lines on the screen, or use the cursor sliders. The period is still 1 ms even though less than a cycle now fits on the screen.',
      },
      {
        title: 'Lead or lag?',
        md: 'Compare your measured phase with the theory for the RC low-pass network: $\\varphi = -\\arctan(f/f_c)$ with $f_c = 1/(2\\pi RC)$ = 1.59 kHz.',
        question: {
          type: 'mcq',
          q: 'Channel 2 crosses zero after channel 1. Which statement is right?',
          choices: [
            'The filter output lags the input by about 32°, as $\\arctan(1/1.59)$ predicts',
            'The filter output leads the input by about 32°',
            'The output lags by 90° because a capacitor is involved',
            'There is no real phase shift: the second probe is slower',
          ],
          answer: 0,
          explain: 'A later zero crossing means the output lags. $\\arctan(1000/1592) = 32.1\\deg$, matching the cursor measurement. The lag only approaches 90° far above the cutoff frequency.',
        },
      },
      {
        title: 'Look at a DC supply',
        md: 'Move the probes to the **power supply**: probe 1 on the smoothing capacitor, probe 2 on the 5 V regulator output. Turn channel 2 and the cursors off, keep channel 1 on **DC** coupling, choose a VOLTS/DIV setting of 2 V or more so the whole trace is on the screen, and set TIME/DIV to about 2 ms. Read the DC level from the ground marker on the left and record it.',
        check: (s) => s.conn === 'psu' && s.coup1 === 'dc' && s.vdiv1 >= 2 && s.ch1OnScreen,
        apply: { conn: 'psu', on2: false, curs: 'off', coup1: 'dc', vdiv1: 5, pos1: 0, tdiv: 0.002, hpos: 0, trigLevel: 15.4 },
        record: [{ key: 'vdc', label: 'DC level on the capacitor', unit: 'V', expect: (s) => s.ch1Mean, tolerance: 0.05 }],
        hint: 'The ripple is there, but at this sensitivity it is only a fraction of a division thick. On a real supply probe only the low-voltage side, never the line-voltage wiring.',
      },
      {
        title: 'AC coupling: measure the ripple',
        md: 'You cannot simply turn VOLTS/DIV down to 0.1 V: the 15 V level would sit 150 divisions above the ground line, far off the top of the screen. Switch channel 1 to **AC** coupling, which blocks the DC level, then set **0.1 V/div**, put the trigger level near 0 V and adjust TIME/DIV to see two or three ripple cycles. Record the ripple’s peak-to-peak value in millivolts and its frequency.',
        check: (s) => s.conn === 'psu' && s.coup1 === 'ac' && s.vdiv1 <= 0.2 + 1e-9 && s.ch1OnScreen && s.ch1HeightDiv >= 2 && s.triggered,
        apply: { conn: 'psu', coup1: 'ac', vdiv1: 0.1, pos1: 0, trigSrc: 'ch1', trigLevel: 0, trigSlope: 'rise', tdiv: 0.002, hpos: 0, curs: 'off' },
        record: [
          { key: 'ripple', label: 'Ripple peak-to-peak', unit: 'mV', expect: (s) => s.ch1PP * 1000, tolerance: 0.06 },
          { key: 'fr', label: 'Ripple frequency', unit: 'Hz', expect: (s) => s.ch1Freq, tolerance: 0.05 },
        ],
        hint: 'The ripple repeats every 8.33 ms: a full-wave rectifier on the 60 Hz power line charges the capacitor twice per line cycle, 120 times a second.',
      },
      {
        title: 'What did AC coupling do?',
        md: 'Look at where the ripple now sits on the screen and compare it with the DC level you recorded.',
        question: {
          type: 'mcq',
          q: 'Which statement about AC coupling is correct?',
          choices: [
            'A series capacitor in the input removes the DC level, so only the changes are shown, centered on the ground line',
            'AC coupling converts the signal to rms',
            'AC coupling makes the probe ten times more sensitive',
            'AC coupling is the right choice for measuring the 15 V level itself',
          ],
          answer: 0,
          explain: 'AC coupling puts a capacitor in series with the input (a high-pass filter of a few hertz). The DC level is blocked and the ripple is shown centered on 0 V, so you can use a sensitive VOLTS/DIV range. To read the DC level itself, switch back to DC coupling. Very slow signals are also distorted by AC coupling, because the high-pass filter starts to act on them.',
        },
      },
    ],
    conclusion:
      'A compensated ×10 probe, a VOLTS/DIV setting that gives 4–8 divisions, a TIME/DIV setting that gives two or three cycles, and a trigger level inside the signal: that sequence gives a stable, readable picture every time. From it you read the generator’s 6 V p-p (2.1 V rms), a 1 ms period and 1 kHz. A probe switch that disagrees with the channel setting makes every reading ten times wrong. With two channels and cursors you measured the RC network’s lag, about 89 µs or 32°, matching $\\arctan(f/f_c)$. Finally AC coupling stripped off the supply’s 15 V so that about 0.40 V p-p of 120 Hz ripple could be measured at 0.1 V/div.',
  });

  /* ================================================================ resonance */
  const series = (fn) => (s, d) => s.mode === 'series' && fn(s, d);
  const ckt = (s) => s.mode === 'series' && s.R === 47 && near(s.L, 0.01, 1e-6) && near(s.C, 100e-9, 1e-6);
  const pointStep = (fk, key, extra) => ({
    title: 'Current at ' + fk + ' kHz',
    md: 'Set the frequency to **' + fk + ' kHz** and record the frequency (in kilohertz) and the current (in milliamperes). ' + (extra || ''),
    check: (s) => ckt(s) && near(s.f, fk * 1000, 0.012),
    apply: { mode: 'series', R: 47, L: 0.01, C: 100e-9, f: fk * 1000 },
    record: [
      { key: 'f' + key, label: 'Frequency set for the ' + fk + ' kHz point', unit: 'kHz', expect: (s) => s.f / 1000, tolerance: 0.015 },
      { key: 'i' + key, label: 'Current $I$ at ' + fk + ' kHz', unit: 'mA', expect: (s) => s.I * 1000, tolerance: 0.03 },
    ],
  });

  EL.lab({
    id: 'resonance-lab',
    subcategory: SUB,
    lesson: 'resonance',
    title: 'Measuring a series resonance curve',
    level: 'intermediate',
    minutes: 25,
    intro:
      'A 1 V sine source drives a series circuit of $R$ = 47 Ω, $L$ = 10 mH and $C$ = 100 nF. You will **predict** the resonant frequency, find it by **sweeping** the generator, record the current at several frequencies and **plot** the resonance curve. Then you locate the two **half-power points**, work out the **bandwidth** and the **Q** from your own readings, and see what a smaller resistance does to the sharpness of the peak — and to the capacitor voltage.',
    objectives: [
      'Predict the resonant frequency from $f_r = 1/(2\\pi\\sqrt{LC})$ and find it by sweeping',
      'Record and plot current against frequency for a series RLC circuit',
      'Find the half-power frequencies and calculate bandwidth and $Q = f_r/BW$',
      'Show that a smaller series resistance raises Q and the voltage across L and C',
    ],
    equipment: [
      'Sine-wave generator, 1 V rms, adjustable frequency',
      'Resistor 47 Ω (later 10 Ω), inductor 10 mH, capacitor 100 nF',
      'AC ammeter in series, AC voltmeter',
    ],
    sim: { id: 'rlc-resonance', params: { mode: 'series', R: 47, L: 0.01, C: 100e-9, f: 2000, V: 1 } },
    steps: [
      {
        title: 'Predict the resonant frequency',
        md: 'Before touching the generator, calculate the frequency at which $X_L = X_C$ for $L$ = 10 mH and $C$ = 100 nF:\n\n$f_r = \\dfrac{1}{2\\pi\\sqrt{LC}}$',
        record: [{ key: 'frPred', label: 'Predicted $f_r$', unit: 'Hz', expect: (s) => s.fr, tolerance: 0.02 }],
        hint: '$LC = 10^{-9}$ s², so $\\sqrt{LC} = 31.6$ µs.',
      },
      {
        title: 'Sweep to the peak',
        md: 'Slowly raise the **Frequency** from 2 kHz and watch the **current**. Stop where it is largest — the slider moves in small steps, so use the arrow keys near the top. Record the frequency of the peak (in kilohertz) and the peak current.',
        check: (s) => ckt(s) && near(s.f, s.fr, 0.006),
        apply: { mode: 'series', R: 47, L: 0.01, C: 100e-9, f: 5033 },
        record: [
          { key: 'frk', label: 'Measured $f_r$', unit: 'kHz', expect: (s) => s.f / 1000, tolerance: 0.01 },
          { key: 'imax', label: 'Peak current $I_{max}$', unit: 'mA', expect: (s) => s.I * 1000, tolerance: 0.02 },
        ],
        hint: 'At resonance the circuit is purely resistive: $I = V/R$ = 1 V / 47 Ω.',
      },
      pointStep(3, '3'),
      pointStep(4, '4'),
      pointStep(6, '6'),
      pointStep(8, '8', 'Compare it with the 3 kHz reading. 8 kHz is about 3 kHz above $f_r$ and 3 kHz only 2 kHz below, yet the two currents are close: a resonance curve is symmetrical on a **logarithmic** frequency scale. What counts is the ratio to $f_r$ — about 1.59 above and 1.68 below.'),
      {
        title: 'Plot the resonance curve',
        md: 'Your five readings, current against frequency. The curve is a peak centered on $f_r$.',
        plot: { x: ['f3', 'f4', 'frk', 'f6', 'f8'], y: ['i3', 'i4', 'imax', 'i6', 'i8'], xLabel: 'f (kHz)', yLabel: 'I (mA)', fit: false },
        question: {
          type: 'mcq',
          q: 'Below $f_r$ the current is limited mainly by which component?',
          choices: ['The capacitor, because $X_C$ is large at low frequency', 'The inductor, because $X_L$ is large at low frequency', 'The resistor alone', 'The source resistance'],
          answer: 0,
          explain: 'At 3 kHz, $X_C$ = 531 Ω and $X_L$ = 188 Ω: the net reactance is capacitive and much larger than $R$. Above $f_r$ the roles swap and $X_L$ dominates.',
        },
      },
      {
        title: 'Upper half-power point',
        md: 'The half-power points are where the current has fallen to $0.707\\,I_{max}$ (power in $R$ halved, −3 dB). Calculate $0.707\\,I_{max}$ from your peak reading, then raise the frequency above $f_r$ until the current falls to that value. Record the frequency $f_2$ and the current.',
        check: (s) => ckt(s) && near(s.f, s.f2, 0.009),
        apply: { mode: 'series', R: 47, L: 0.01, C: 100e-9, f: 5420.8 },
        record: [
          { key: 'f2', label: 'Upper half-power frequency $f_2$', unit: 'kHz', expect: (s) => s.f / 1000, tolerance: 0.01 },
          { key: 'i2', label: 'Current at $f_2$', unit: 'mA', expect: (s) => s.I * 1000, tolerance: 0.03 },
        ],
        hint: '0.707 × 21.3 mA ≈ 15.0 mA. It lies a few hundred hertz above $f_r$.',
      },
      {
        title: 'Lower half-power point',
        md: 'Now lower the frequency below $f_r$ until the current again falls to $0.707\\,I_{max}$. Record $f_1$.',
        check: (s) => ckt(s) && near(s.f, s.f1, 0.009),
        apply: { mode: 'series', R: 47, L: 0.01, C: 100e-9, f: 4672.8 },
        record: [{ key: 'f1', label: 'Lower half-power frequency $f_1$', unit: 'kHz', expect: (s) => s.f / 1000, tolerance: 0.01 }],
      },
      {
        title: 'Bandwidth and Q from your readings',
        md: 'The bandwidth is the distance between the half-power points, $BW = f_2 - f_1$, and the quality factor is $Q = f_r / BW$. Use your own recorded values.',
        record: [
          { key: 'bw', label: 'Bandwidth $BW = f_2 - f_1$', unit: 'Hz', expect: (s, d) => (d.f2 - d.f1) * 1000, tolerance: 0.03 },
          { key: 'q', label: 'Quality factor $Q = f_r/BW$', unit: '', expect: (s, d) => d.frk / (d.f2 - d.f1), tolerance: 0.03 },
        ],
        question: {
          type: 'numeric',
          q: 'Now calculate Q from the components instead: $Q = X_L/R$ at resonance, with $X_L = 2\\pi f_r L$ and $R$ = 47 Ω.',
          answer: 6.728,
          tolerance: 0.03,
          calc: [{ expr: '2*pi*5033*10e-3', label: '$X_L = 2\\pi f_r L$ (Ω)', unit: 'Ω' }, { expr: 'Ans/47', label: '$Q = X_L/R$' }],
          explain: '$X_L = 2\\pi \\times 5033 \\times 0.01 = 316.2\\ \\Omega$, so $Q = 316.2/47 = 6.73$. Your swept value should agree within a few percent; the small difference comes from the frequency steps of the generator.',
        },
      },
      {
        title: 'Lower the resistance',
        md: 'Change **R** to **10 Ω** and return to the resonant frequency. Watch how the peak on the curve becomes taller and narrower. Record the current and the voltage across the capacitor.',
        check: (s) => s.mode === 'series' && s.R === 10 && near(s.L, 0.01, 1e-6) && near(s.C, 100e-9, 1e-6) && near(s.f, s.fr, 0.006),
        apply: { mode: 'series', R: 10, L: 0.01, C: 100e-9, f: 5033 },
        record: [
          { key: 'i10', label: 'Current at $f_r$ with 10 Ω', unit: 'mA', expect: (s) => s.I * 1000, tolerance: 0.03 },
          { key: 'vc10', label: 'Capacitor voltage $V_C$', unit: 'V', expect: (s) => s.VC, tolerance: 0.03 },
        ],
        question: {
          type: 'mcq',
          q: 'The source gives only 1 V, yet the capacitor has about 32 V across it. How?',
          choices: [
            '$V_C = I X_C = Q \\times V$: the large current flows through a 316 Ω reactance, and the equal, opposite $V_L$ cancels it around the loop',
            'The capacitor stores charge from earlier cycles and adds a DC voltage',
            'The meter is wrong: no voltage can exceed the source voltage',
            'The inductor acts as a transformer',
          ],
          answer: 0,
          explain: 'At resonance $I = V/R$ = 100 mA, and $V_C = I X_C$ = 0.1 × 316 = 31.6 V — Q times the source voltage. $V_L$ is equally large but opposite in phase, so the two cancel in the loop. In a real circuit L and C must be rated for this voltage, and a high-Q circuit fed from a stronger source can produce dangerous voltages.',
        },
      },
      {
        title: 'Bandwidth with 10 Ω',
        md: 'The bandwidth readout under the bench has shrunk. Check it with the formula $BW = R/(2\\pi L)$.',
        question: {
          type: 'numeric',
          q: 'What is the bandwidth with $R$ = 10 Ω and $L$ = 10 mH, in hertz?',
          answer: 159.2,
          unit: 'Hz',
          tolerance: 0.03,
          calc: '10/(2*pi*10e-3)',
          explain: '$BW = R/(2\\pi L) = 10/(2\\pi \\times 0.01) = 159$ Hz. The same result follows from $f_r/Q = 5033/31.6$. Lower resistance → higher Q → narrower band: a more selective tuned circuit.',
        },
      },
    ],
    conclusion:
      'The series circuit peaked at about 5.03 kHz, as $1/(2\\pi\\sqrt{LC})$ predicts, where the current reached $V/R$ ≈ 21 mA. Away from resonance the net reactance limits the current — capacitive below $f_r$, inductive above. The half-power points near 4.67 kHz and 5.42 kHz gave a bandwidth of about 750 Hz and $Q = f_r/BW$ ≈ 6.7, the same as $X_L/R$. With 10 Ω the Q rose to 31.6, the bandwidth fell to 159 Hz and the capacitor voltage rose to Q times the source voltage — the voltage magnification that makes tuned circuits selective and that L and C must be rated for.',
  });

  /* ================================================================ RC filter */
  const lpRC = (s) => s.type === 'lp' && s.build === 'RC' && near(s.R, 1000, 1e-6) && near(s.C, 100e-9, 1e-6);
  const fStep = (f, label, key, extra) => ({
    title: 'Output at ' + label,
    md: 'Set the frequency to **' + label + '** and record the frequency in kilohertz and the output voltage $V_{out}$ (the input is 1 V rms). ' + (extra || ''),
    check: (s) => lpRC(s) && near(s.f, f, 0.015),
    apply: { type: 'lp', build: 'RC', R: 1000, C: 100e-9, f },
    record: [
      { key: 'f' + key, label: 'Frequency set for the ' + label + ' point', unit: 'kHz', expect: (s) => s.f / 1000, tolerance: 0.02 },
      { key: 'v' + key, label: '$V_{out}$ at ' + label, unit: 'V', expect: (s) => s.vout, tolerance: 0.03 },
    ],
  });

  EL.lab({
    id: 'filter-lab',
    subcategory: SUB,
    lesson: 'passive-filters',
    title: 'Measuring an RC low-pass filter',
    level: 'intermediate',
    minutes: 25,
    intro:
      'An RC low-pass filter of $R$ = 1 kΩ and $C$ = 100 nF is fed with a 1 V rms sine. You will measure its output at several frequencies, plot the response, find the **−3 dB point** and compare it with $f_c = 1/(2\\pi RC)$, and then check that far above the cutoff the output falls by **20 dB per decade**. Finally you swap R and C to make a high-pass filter.',
    objectives: [
      'Calculate the cutoff frequency of an RC filter and find it by measurement',
      'Record and plot the output voltage of a low-pass filter against frequency',
      'Express gain in decibels and measure the roll-off per decade',
      'Compare the low-pass and high-pass responses at the cutoff frequency',
    ],
    equipment: [
      'Sine-wave generator, 1 V rms',
      'Resistor 1 kΩ, capacitor 100 nF',
      'Two-channel oscilloscope or AC voltmeter for $V_{in}$ and $V_{out}$',
    ],
    sim: { id: 'filter-bode', params: { type: 'lp', build: 'RC', R: 1000, C: 100e-9, f: 50 } },
    steps: [
      {
        title: 'Predict the cutoff frequency',
        md: 'Calculate the cutoff frequency of the filter before measuring:\n\n$f_c = \\dfrac{1}{2\\pi RC}$',
        record: [{ key: 'fcPred', label: 'Predicted $f_c$', unit: 'Hz', expect: (s) => s.fc, tolerance: 0.02 }],
        hint: '$RC$ = 1000 × 100 nF = 100 µs.',
      },
      fStep(100, '100 Hz', '01', 'Far below the cutoff the capacitor’s reactance is huge, so almost all of the input appears at the output.'),
      fStep(1000, '1 kHz', '1'),
      {
        title: 'Find the −3 dB point',
        md: 'Raise the frequency slowly until the gain reads **−3 dB** — the output is $1/\\sqrt{2}$ = 0.707 of the input and the phase shift is −45°. Record the frequency, the output voltage and the phase.',
        check: (s) => lpRC(s) && Math.abs(s.gainDb + 3.01) <= 0.12,
        apply: { type: 'lp', build: 'RC', R: 1000, C: 100e-9, f: 1591.5 },
        record: [
          { key: 'fc', label: 'Measured −3 dB frequency', unit: 'kHz', expect: (s) => s.f / 1000, tolerance: 0.02 },
          { key: 'vc', label: '$V_{out}$ at the −3 dB point', unit: 'V', expect: (s) => s.vout, tolerance: 0.02 },
          { key: 'phc', label: 'Phase shift (negative = lag)', unit: '°', expect: (s) => s.phase, tolerance: 0.05 },
        ],
        question: {
          type: 'mcq',
          q: 'How does your measured −3 dB frequency compare with $1/(2\\pi RC)$?',
          choices: [
            'They agree: at $f_c$, $X_C = R$, so the output is $1/\\sqrt{2}$ of the input',
            'The measured value is half the calculated one',
            'The measured value is twice the calculated one',
            'There is no relation between them',
          ],
          answer: 0,
          explain: 'At $f_c$ the capacitor’s reactance equals the resistance (1 kΩ at 1.59 kHz). The divider then gives $V_{out} = V_{in}/\\sqrt{2}$, −3.01 dB, with a 45° lag.',
        },
      },
      fStep(3000, '3 kHz', '3'),
      fStep(5000, '5 kHz', '5'),
      {
        title: 'Plot the response',
        md: 'Your readings: output voltage against frequency, with frequency on a logarithmic scale (each grid step is ten times the last), as on a Bode plot. The output is almost flat well below $f_c$, is down to 0.707 of the input at $f_c$, and keeps falling above it. The sim’s Bode plot also puts the voltage in decibels, which turns that fall into a straight line.',
        plot: { x: ['f01', 'f1', 'fc', 'f3', 'f5'], y: ['v01', 'v1', 'vc', 'v3', 'v5'], xLabel: 'f (kHz)', yLabel: 'V_{out} (V)', fit: false, xLog: true },
      },
      {
        title: 'Gain one decade up: 10 kHz',
        md: 'Set **10 kHz** — more than six times the cutoff — and record the gain in decibels.',
        check: (s) => lpRC(s) && near(s.f, 10000, 0.015),
        apply: { type: 'lp', build: 'RC', R: 1000, C: 100e-9, f: 10000 },
        record: [{ key: 'g10k', label: 'Gain at 10 kHz', unit: 'dB', expect: (s) => s.gainDb, tolerance: 0.02 }],
        hint: 'The gain is negative: the output is smaller than the input.',
      },
      {
        title: 'Two decades up: 100 kHz',
        md: 'Now set **100 kHz**, ten times higher, and record the gain again.',
        check: (s) => lpRC(s) && near(s.f, 100000, 0.015),
        apply: { type: 'lp', build: 'RC', R: 1000, C: 100e-9, f: 100000 },
        record: [{ key: 'g100k', label: 'Gain at 100 kHz', unit: 'dB', expect: (s) => s.gainDb, tolerance: 0.02 }],
      },
      {
        title: 'Roll-off per decade',
        md: 'Subtract your two readings to find how many decibels the output fell over that decade.',
        record: [{ key: 'roll', label: 'Fall in gain from 10 kHz to 100 kHz', unit: 'dB', expect: (s, d) => d.g10k - d.g100k, tolerance: 0.03 }],
        question: {
          type: 'mcq',
          q: 'Your result is close to 20 dB. What does that tell you?',
          choices: [
            'Well above $f_c$ the output is inversely proportional to frequency: ×10 in f gives ÷10 in voltage, which is −20 dB',
            'The filter is second order',
            'The output halves for every doubling of R',
            'The capacitor is faulty',
          ],
          answer: 0,
          explain: 'Far above $f_c$, $V_{out}/V_{in} \\approx f_c/f$. Ten times the frequency gives one tenth of the voltage: $20\\log(0.1) = -20$ dB. That is the −20 dB/decade (−6 dB/octave) roll-off of every first-order filter. One decade nearer the cutoff the slope is a little less steep, because the response is still bending.',
        },
      },
      {
        title: 'Swap R and C: a high-pass filter',
        md: 'Change the **Filter** to **High-pass** (RC) and set the frequency back to the cutoff, 1.59 kHz. Record the gain and the phase.',
        check: (s) => s.type === 'hp' && s.build === 'RC' && near(s.R, 1000, 1e-6) && near(s.C, 100e-9, 1e-6) && near(s.f, s.fc, 0.01),
        apply: { type: 'hp', build: 'RC', R: 1000, C: 100e-9, f: 1591.5 },
        record: [
          { key: 'ghp', label: 'High-pass gain at $f_c$', unit: 'dB', expect: (s) => s.gainDb, tolerance: 0.03 },
          { key: 'phhp', label: 'High-pass phase at $f_c$', unit: '°', expect: (s) => s.phase, tolerance: 0.05 },
        ],
        question: {
          type: 'mcq',
          q: 'What does the high-pass filter do at 100 Hz, where the low-pass passed almost everything?',
          choices: [
            'It blocks most of it: about −24 dB, with the output leading the input by nearly 90°',
            'It passes it unchanged',
            'It gives exactly −3 dB, the same as at $f_c$',
            'It amplifies it',
          ],
          answer: 0,
          explain: 'The same two components give the same $f_c$, but the output is now taken across R. Far below $f_c$ the capacitor blocks the signal: at 100 Hz the gain is $20\\log(100/1592) \\approx -24$ dB, and the output leads by $90\\deg - \\arctan(f/f_c) \\approx 86\\deg$. This is how a coupling capacitor blocks DC and low frequencies.',
        },
      },
    ],
    conclusion:
      'The 1 kΩ / 100 nF low-pass filter passed low frequencies almost unchanged and reached −3 dB at about 1.59 kHz, matching $1/(2\\pi RC)$, with a 45° lag. Above the cutoff the output kept falling: −16 dB at 10 kHz and −36 dB at 100 kHz, very nearly 20 dB per decade, the signature of a first-order filter. Taking the output across R instead turned it into a high-pass filter with the same −3 dB frequency and a 45° lead.',
  });
})();
