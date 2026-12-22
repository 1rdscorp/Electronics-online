/* Guided labs: characterizing a 555 astable on the bench, and building divide-by-N chains from decade counters. */
(function () {
  'use strict';
  const EL = window.EL;
  const R = String.raw;
  const near = (a, b, rel = 1e-3) => Math.abs(a - b) <= rel * Math.abs(b);

  /* ================================================================== 555 astable */
  const bench = (s, RA, RB, C, o = {}) =>
    s.RA === RA && s.RB === RB && near(s.C, C) && s.diode === !!o.diode && s.vcc === (o.vcc || 9) && s.cvOn === !!o.cvOn && s.chip === (o.chip || 'ne555');

  EL.lab({
    id: 'timer555-astable-lab',
    subcategory: 'sequential',
    lesson: 'multivibrators-555',
    title: 'Characterizing a 555 astable',
    level: 'intermediate',
    minutes: 30,
    intro:
      R`A 555 astable is one of the first circuits most people build, and its formulas look simple: $t_H = 0.693(R_A + R_B)C$, $t_L = 0.693R_BC$. In this lab you will measure a real-looking one on the bench: check the formulas, find how the period scales with C, push the duty cycle toward 50 % and below it, test whether the supply voltage matters, bend the frequency with the control pin, and compare a bipolar and a CMOS chip.`,
    objectives: [
      R`Measure $t_H$, $t_L$, the frequency and the duty cycle, and compare them with $t_H = 0.693(R_A + R_B)C$ and $t_L = 0.693R_BC$`,
      'Show that the period is proportional to C',
      'Explain why the plain astable cannot go below 50 % duty and how the diode changes that',
      'Show that the frequency hardly depends on the supply, but does depend on the control voltage',
      'Compare the supply current of a bipolar and a CMOS 555',
    ],
    equipment: [R`555 astable with switchable $R_A$, $R_B$ and C`, R`Optional diode across $R_B$`, R`Adjustable supply $V_{CC}$ and a voltage source on the CONTROL pin`, R`Oscilloscope showing $V_C$ and the output, with a frequency and duty-cycle counter`],
    sim: { id: 'timer555-bench', params: { RA: 4700, RB: 10000, C: 10e-9, diode: false, vcc: 9, cvOn: false, chip: 'ne555' } },
    steps: [
      {
        title: 'The starting circuit',
        md: R`Set $R_A$ = 4.7 kΩ, $R_B$ = 10 kΩ, C = 10 nF, no diode, $V_{CC}$ = 9 V, CONTROL not driven and the NE555. Read the counter and the scope.`,
        check: (s) => bench(s, 4700, 10000, 10e-9),
        apply: { RA: 4700, RB: 10000, C: 10e-9, diode: false, vcc: 9, cvOn: false, chip: 'ne555' },
        record: [
          { key: 'f1', label: 'Frequency', unit: 'kHz', expect: (s) => s.f / 1000, tolerance: 0.02 },
          { key: 'tH1', label: R`High time $t_H$`, unit: 'µs', expect: (s) => s.tH * 1e6, tolerance: 0.02 },
          { key: 'tL1', label: R`Low time $t_L$`, unit: 'µs', expect: (s) => s.tL * 1e6, tolerance: 0.02 },
          { key: 'D1', label: 'Duty cycle', unit: '%', expect: (s) => s.duty, tolerance: 0.02 },
        ],
        question: {
          type: 'numeric',
          q: R`What frequency do the formulas predict for this circuit?`,
          answer: 5.84, unit: 'kHz', tolerance: 0.02,
          calc: '1/(ln(2)*(4.7e3+2*10e3)*10e-9)',
          explain: R`$T = 0.693(R_A + 2R_B)C$ = 0.693 × 24.7 kΩ × 10 nF = 171 µs, so f = **5.84 kHz**. The bench reads a fraction of a percent lower: each switching edge inside the chip takes about 0.1 µs, which the formula ignores.`,
        },
      },
      {
        title: 'Double the capacitor, and more',
        md: R`Leave the resistors alone and set C = **22 nF**. Read the period T.`,
        check: (s) => bench(s, 4700, 10000, 22e-9),
        apply: { C: 22e-9 },
        record: [
          { key: 'C2', label: 'C', unit: 'nF', expect: 22, tolerance: 0.001 },
          { key: 'T2', label: 'Period T', unit: 'µs', expect: (s) => s.T * 1e6, tolerance: 0.02 },
        ],
      },
      {
        title: 'C = 47 nF',
        md: 'Now C = **47 nF**.',
        check: (s) => bench(s, 4700, 10000, 47e-9),
        apply: { C: 47e-9 },
        record: [
          { key: 'C3', label: 'C', unit: 'nF', expect: 47, tolerance: 0.001 },
          { key: 'T3', label: 'Period T', unit: 'µs', expect: (s) => s.T * 1e6, tolerance: 0.02 },
        ],
      },
      {
        title: 'C = 100 nF',
        md: 'And C = **100 nF**.',
        check: (s) => bench(s, 4700, 10000, 100e-9),
        apply: { C: 100e-9 },
        record: [
          { key: 'C4', label: 'C', unit: 'nF', expect: 100, tolerance: 0.001 },
          { key: 'T4', label: 'Period T', unit: 'µs', expect: (s) => s.T * 1e6, tolerance: 0.02 },
        ],
      },
      {
        title: 'Period against capacitance',
        md: 'Your four periods against C (the first point is C = 10 nF from step 1, with T = 1/f).',
        record: [
          { key: 'C1', label: 'C in step 1', unit: 'nF', expect: 10, tolerance: 0.001 },
          { key: 'T1', label: 'Period in step 1', unit: 'µs', expect: (s, d) => 1000 / Number(d.f1), tolerance: 0.02 },
        ],
        plot: { x: ['C1', 'C2', 'C3', 'C4'], y: ['T1', 'T2', 'T3', 'T4'], xLabel: 'C (nF)', yLabel: 'T (µs)' },
        question: {
          type: 'numeric',
          q: R`The points lie on a straight line through the origin. What slope, in µs per nF, does the formula $T = 0.693(R_A + 2R_B)C$ predict?`,
          answer: 17.1, unit: 'µs/nF', tolerance: 0.02,
          calc: 'ln(2)*(4.7e3+2*10e3)*1e-9*1e6',
          explain: R`The slope is $0.693(R_A + 2R_B)$ = 0.693 × 24.7 kΩ = 17.1 kΩ, which is **17.1 µs per nF**. Doubling C doubles the period: the charging and discharging both scale with RC.`,
        },
      },
      {
        title: 'Toward 50 %',
        md: R`Back to C = 10 nF. Make $R_A$ small and $R_B$ large: $R_A$ = **1 kΩ**, $R_B$ = **100 kΩ**.`,
        check: (s) => bench(s, 1000, 100000, 10e-9),
        apply: { RA: 1000, RB: 100000, C: 10e-9 },
        record: [{ key: 'D2', label: 'Duty cycle', unit: '%', expect: (s) => s.duty, tolerance: 0.01 }],
        question: {
          type: 'mcq',
          q: R`Why can no choice of $R_A$ and $R_B$ give 50 % or less without the diode?`,
          choices: [
            R`C charges through $R_A + R_B$ but discharges through $R_B$ alone, so the high time is always the longer`,
            'The output stage needs part of every cycle to switch',
            'The trigger comparator is slower than the threshold comparator',
            R`$R_A$ would have to be negative, which only an inductor could provide`,
          ],
          answer: 0,
          explain: R`$D = (R_A + R_B)/(R_A + 2R_B)$ approaches 50 % as $R_A/R_B$ shrinks but never reaches it, and $R_A$ cannot be zero because pin 7 would short the supply when it discharges.`,
        },
      },
      {
        title: 'Add the diode',
        md: R`Switch the **diode across $R_B$** on and set $R_A$ = $R_B$ = **10 kΩ** (C still 10 nF, 9 V).`,
        check: (s) => bench(s, 10000, 10000, 10e-9, { diode: true }),
        apply: { RA: 10000, RB: 10000, C: 10e-9, diode: true },
        record: [
          { key: 'D3', label: 'Duty cycle', unit: '%', expect: (s) => s.duty, tolerance: 0.02 },
          { key: 'D3i', label: 'Duty cycle the ideal formula predicts', unit: '%', expect: (s) => s.dutyIdeal, tolerance: 0.01 },
        ],
        question: {
          type: 'mcq',
          q: 'With equal resistors the ideal formula says 50 %. Why does the bench read more?',
          choices: [
            R`The diode drops about 0.65 V, so C charges toward $V_{CC}$ − 0.65 V and takes longer to reach ⅔$V_{CC}$`,
            'The diode leaks while it is reverse-biased',
            R`$R_B$ is still in the charging path`,
            'The 10 nF capacitor on pin 5 adds to C',
          ],
          answer: 0,
          explain: R`Charging now heads for about 8.35 V instead of 9 V, so the climb from 3 V to 6 V is slower than $0.693R_AC$. The error shrinks at higher supplies and grows at lower ones.`,
        },
      },
      {
        title: 'Below 50 %',
        md: R`Keep the diode and make $R_A$ = **2.2 kΩ**.`,
        check: (s) => bench(s, 2200, 10000, 10e-9, { diode: true }),
        apply: { RA: 2200 },
        record: [{ key: 'D4', label: 'Duty cycle', unit: '%', expect: (s) => s.duty, tolerance: 0.02 }],
      },
      {
        title: 'Does the supply matter?',
        md: R`Switch the diode off, go back to $R_A$ = 4.7 kΩ, $R_B$ = 10 kΩ, C = 10 nF, and set $V_{CC}$ = **5 V**.`,
        check: (s) => bench(s, 4700, 10000, 10e-9, { vcc: 5 }),
        apply: { RA: 4700, RB: 10000, C: 10e-9, diode: false, vcc: 5 },
        record: [{ key: 'f5', label: R`Frequency at $V_{CC}$ = 5 V`, unit: 'kHz', expect: (s) => s.f / 1000, tolerance: 0.02 }],
      },
      {
        title: 'And at 15 V',
        md: R`Now $V_{CC}$ = **15 V**.`,
        check: (s) => bench(s, 4700, 10000, 10e-9, { vcc: 15 }),
        apply: { vcc: 15 },
        record: [{ key: 'f15', label: R`Frequency at $V_{CC}$ = 15 V`, unit: 'kHz', expect: (s) => s.f / 1000, tolerance: 0.02 }],
        question: {
          type: 'tf',
          q: R`Tripling $V_{CC}$ from 5 V to 15 V changed the frequency by less than 1 %.`,
          answer: true,
          explain: R`The thresholds are ⅓ and ⅔ of $V_{CC}$, so a higher supply charges C faster toward higher thresholds and the two effects cancel. That is what makes the 555 a good clock from an unregulated supply.`,
        },
      },
      {
        title: 'Bend it with the control pin',
        md: R`Back to $V_{CC}$ = 9 V. Turn on **Drive CONTROL** and set $V_{CV}$ = **3 V**.`,
        check: (s) => s.RA === 4700 && s.RB === 10000 && near(s.C, 10e-9) && !s.diode && s.vcc === 9 && s.cvOn && Math.abs(s.cv - 3) < 0.05,
        apply: { vcc: 9, cvOn: true, cv: 3 },
        record: [{ key: 'fcv3', label: R`Frequency with $V_{CV}$ = 3 V`, unit: 'kHz', expect: (s) => s.f / 1000, tolerance: 0.02 }],
        question: {
          type: 'mcq',
          q: R`Compared with step 1 (internal ⅔$V_{CC}$ = 6 V), the frequency went up. Why?`,
          choices: [
            R`The thresholds become 3 V and 1.5 V: C climbs a shorter distance, far from the 9 V it is heading for, so the high time shrinks`,
            'The control voltage adds current into the capacitor',
            'Driving CONTROL bypasses the discharge transistor',
            R`$R_B$ is shorted by the control source`,
          ],
          answer: 0,
          explain: R`The discharge from $V_{CV}$ to $V_{CV}/2$ still takes $0.693R_BC$, but the charge from 1.5 V to 3 V toward 9 V is much quicker than from 3 V to 6 V. That is how a voltage on pin 5 turns the 555 into a VCO.`,
        },
      },
      {
        title: 'Bipolar or CMOS?',
        md: R`Switch CONTROL off again (9 V, 4.7 kΩ, 10 kΩ, 10 nF). Read the **chip supply current** (the chip’s own consumption, without the LED) with the **NE555**, then select the **TLC555** and read it again.`,
        check: (s) => bench(s, 4700, 10000, 10e-9, { chip: 'tlc555' }),
        apply: [{ cvOn: false, chip: 'ne555' }, { chip: 'tlc555' }],
        record: [
          { key: 'iNE', label: 'Chip supply current, NE555', unit: 'mA', expect: 6.1, tolerance: 0.05 },
          { key: 'iTLC', label: 'Supply current, TLC555', unit: 'mA', expect: (s) => s.supplyCurrent * 1000, tolerance: 0.05 },
        ],
        question: {
          type: 'numeric',
          q: 'About how many times less current does the CMOS chip draw here?',
          answer: 22, tolerance: 0.1,
          calc: '6.1/0.28',
          explain: 'Roughly 6.1 mA against 0.28 mA: about **22 times** less. For a battery-powered timer that is the difference between days and months.',
        },
      },
      {
        title: 'Your results',
        md: 'The measurements you recorded:',
        table: {
          rows: [
            ['Frequency, 4.7 kΩ / 10 kΩ / 10 nF / 9 V', 'f1', 'kHz'],
            ['Duty cycle, same circuit', 'D1', '%'],
            ['Duty cycle, 1 kΩ / 100 kΩ', 'D2', '%'],
            ['Duty cycle with diode, 10 kΩ / 10 kΩ', 'D3', '%'],
            ['Duty cycle with diode, 2.2 kΩ / 10 kΩ', 'D4', '%'],
            ['Frequency at 5 V', 'f5', 'kHz'],
            ['Frequency at 15 V', 'f15', 'kHz'],
            [R`Frequency with $V_{CV}$ = 3 V`, 'fcv3', 'kHz'],
          ],
        },
      },
    ],
    conclusion:
      R`The 555 astable did what the formulas say to within a fraction of a percent: the period is proportional to C, the duty cycle is $(R_A + R_B)/(R_A + 2R_B)$ and stays above 50 %, and the supply voltage hardly matters because the thresholds move with it. A diode across $R_B$ breaks the 50 % barrier at the cost of a small, supply-dependent error, and the CONTROL pin is the one input that does move the frequency. The CMOS version behaves the same while drawing a small fraction of the current.`,
  });

  /* ================================================================== cascaded counters */
  const cas = (s, N, method) => s.N === N && s.method === method;

  EL.lab({
    id: 'cascade-counter-lab',
    subcategory: 'sequential',
    lesson: 'counter-ics',
    title: 'Divide-by-N chains from decade counters',
    level: 'intermediate',
    minutes: 25,
    intro:
      'Two synchronous decade counters, cascaded through the units counter’s terminal count, drive a two-digit display. In this lab you will watch the cascade carry, then make the pair divide by 60, 24, 12 and 6 — by a synchronous clear, by presetting, and by an asynchronous clear — and record what each method decodes, which numbers it shows and what it does wrong.',
    objectives: [
      'Explain how TC → CET makes the tens digit advance on the same clock edge as the units rollover',
      'Find the count to decode for a synchronous and an asynchronous clear, and the preset for a loading counter',
      'Predict the output frequency of a divide-by-N counter',
      'Recognize the glitch an asynchronous clear produces',
    ],
    equipment: ['Two 74HC160/162 decade counters with a two-digit display', 'Decoding gate (NAND) and an inverter for the load', 'Clock with adjustable rate and a single-step button', 'Logic-analyzer strip: clock, units TC, clear or load, count'],
    sim: { id: 'bcd-cascade', params: { N: 100, method: 'sync', fclk: 5 } },
    steps: [
      {
        title: 'Watch the carry',
        md: 'Select **÷100** (nothing decoded) and press **Clock once** until the display shows **12**. Watch the units TC row in the strip and the tens digit as the display goes from 09 to 10.',
        check: (s) => cas(s, 100, s.method) && s.count === 12 && s.edges === 12,
        apply: { N: 100, method: 'sync', reset: true, step: 12 },
        latch: true,
        record: [{ key: 'e12', label: 'Clock edges so far', expect: 12, tolerance: 0 }],
        question: {
          type: 'mcq',
          q: 'When did the tens digit change from 0 to 1?',
          choices: [
            'On the same clock edge that took the units from 9 to 0',
            'One clock period after the units went to 0',
            'Half a clock period after the units went to 0',
            'When the units TC went high',
          ],
          answer: 0,
          explain: 'The units TC is high during count 9 and enables the tens counter (CET). Both chips see the same clock, so on the next edge the units roll over and the tens counts, together.',
        },
      },
      {
        title: 'Divide by 60 with a synchronous clear',
        md: 'Select **÷60** and **Sync clear**. Read which count the NAND gate decodes, how many states the sequence has, and the output frequency at the 5 Hz clock.',
        check: (s) => cas(s, 60, 'sync') && s.fclk === 5,
        apply: { N: 60, method: 'sync', fclk: 5 },
        record: [
          { key: 'dec60', label: 'Count decoded', expect: 59, tolerance: 0 },
          { key: 'st60', label: 'States in one cycle', expect: (s) => s.states, tolerance: 0 },
          { key: 'fo60', label: 'Output frequency', unit: 'mHz', expect: (s) => s.fout * 1000, tolerance: 0.01 },
        ],
      },
      {
        title: 'Up to 59 and over',
        md: 'Press **Clock once** until the display reads **59**. Look at the $\\overline{\\text{CLR}}$ row, then press **Clock once** one more time.',
        check: (s) => cas(s, 60, 'sync') && s.count === 0 && s.cycles >= 1,
        apply: { reset: true, step: 60 },
        latch: true,
        question: {
          type: 'tf',
          q: 'In the sync-clear counter, CLR was low for the whole of count 59, yet the counter did not clear until the next clock edge.',
          answer: true,
          explain: 'The 74HC162’s clear is synchronous: a low on CLR is obeyed at the next rising clock edge, exactly like a load. That is what makes decoding the last state (59) give 60 clean states.',
        },
      },
      {
        title: 'Divide by 60 by presetting',
        md: 'Keep ÷60 and choose **Preset load**. Read the preset on the data inputs and the sequence on the display.',
        check: (s) => cas(s, 60, 'preset'),
        apply: { method: 'preset' },
        record: [
          { key: 'p60', label: 'Preset value', expect: 40, tolerance: 0 },
          { key: 'lo60', label: 'First count of the sequence', expect: (s) => s.lo, tolerance: 0 },
          { key: 'hi60', label: 'Last count of the sequence', expect: (s) => s.hi, tolerance: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'This counter divides by 60 just as well. Why would you still not use it for the seconds of a clock?',
          choices: ['Its display counts 40 to 99 instead of 00 to 59', 'It glitches at every rollover', 'It needs a faster clock', 'It divides by 61'],
          answer: 0,
          explain: 'Loading 100 − 60 = 40 at terminal count gives 60 states, but they are 40 … 99. For a frequency divider that does not matter; for a display it does.',
        },
      },
      {
        title: 'Divide by 24 by presetting',
        md: 'Set **÷24**, still with Preset load.',
        check: (s) => cas(s, 24, 'preset'),
        apply: { N: 24, method: 'preset' },
        record: [{ key: 'p24', label: 'Preset value', expect: 76, tolerance: 0 }],
        question: {
          type: 'numeric',
          q: 'What preset would make this pair divide by 45?',
          answer: 55, tolerance: 0,
          calc: '100-45',
          explain: '$P = M - N$ = 100 − 45 = **55**: the counter runs 55 … 99, which is 45 states.',
        },
      },
      {
        title: 'Divide by 60 with an asynchronous clear',
        md: 'Back to **÷60**, now with **Async clear**. Clock it up to **59**, then give it one more clock and look closely at the display, the tag beside it and the strip.',
        check: (s) => cas(s, 60, 'async') && s.glitch,
        apply: [{ N: 60, method: 'async' }, { step: 60 }],
        latch: true,
        record: [{ key: 'deca', label: 'Count decoded by the gate', expect: 60, tolerance: 0 }],
        question: {
          type: 'mcq',
          q: 'What happened on the clock edge after 59?',
          choices: [
            'The counter went to 60, the gate saw it and cleared the counter at once: 60 lasted a few nanoseconds',
            'The counter went straight from 59 to 00',
            'The counter stayed at 59 for an extra clock',
            'The counter went to 60 and stayed there until the next clock',
          ],
          answer: 0,
          explain: 'With an asynchronous clear the gate must decode N itself, so the counter has to enter 60 for the gate to see it. The clear then removes its own cause within nanoseconds — a glitch other logic can catch, and a clear pulse that may be too short for every flip-flop.',
        },
      },
      {
        title: 'Divide by 6 and by 12',
        md: 'Choose **Sync clear** and **÷6**. Note what is decoded. Then try **÷12**.',
        check: (s) => cas(s, 12, 'sync'),
        apply: [{ N: 6, method: 'sync' }, { N: 12 }],
        record: [{ key: 'dec12', label: 'Count decoded for ÷12', expect: 11, tolerance: 0 }],
        question: {
          type: 'mcq',
          q: 'For ÷6 the gate decoded 5 from the units counter only. Why does it not need any tens inputs?',
          choices: ['The count never gets past 5, so the tens counter stays at 0', 'The tens counter is disabled when N is below 10', 'Because 6 is even', 'The units TC does the job instead'],
          answer: 0,
          explain: 'A gate only has to tell the last state apart from every state the counter actually reaches. Counting 0 … 5, the tens digit is always 0, and only the 1-bits of 5 (U2, U0) are needed: no smaller count contains both.',
        },
      },
      {
        title: 'Output frequency',
        md: 'Set **÷60**, **Sync clear** and a clock of **10 Hz**.',
        check: (s) => cas(s, 60, 'sync') && s.fclk === 10,
        apply: { N: 60, method: 'sync', fclk: 10 },
        record: [{ key: 'fo10', label: 'Output frequency', unit: 'mHz', expect: (s) => s.fout * 1000, tolerance: 0.01 }],
        question: {
          type: 'numeric',
          q: 'Many plug-in clocks count the cycles of the 60 Hz power line. What frequency comes out if a 60 Hz pulse train goes through a ÷60 counter and then through this ÷60 counter?',
          answer: 16.7, unit: 'mHz', tolerance: 0.02,
          calc: '60/(60*60)',
          explain: '60 Hz / 60 = 1 Hz (one pulse per second), and 1 Hz / 60 = **16.7 mHz**: one pulse per minute. In a real clock the first ÷60 is a ÷10 counter followed by a ÷6 counter.',
        },
      },
      {
        title: 'Your results',
        md: 'What each method decoded or loaded:',
        table: {
          rows: [
            ['÷60, sync clear: decoded', 'dec60', ''],
            ['÷60, sync clear: output at 5 Hz', 'fo60', 'mHz'],
            ['÷60, preset: loaded', 'p60', ''],
            ['÷24, preset: loaded', 'p24', ''],
            ['÷60, async clear: decoded', 'deca', ''],
            ['÷12, sync clear: decoded', 'dec12', ''],
            ['÷60 at 10 Hz: output', 'fo10', 'mHz'],
          ],
        },
      },
    ],
    conclusion:
      'Cascading through TC → CET kept both digits on one clock, so the tens digit moved on the same edge as the units rollover. A synchronous clear decodes N − 1 and gives a clean 00 … N − 1; presetting loads M − N at terminal count and divides just as well but shows a shifted sequence; an asynchronous clear decodes N itself and pays for it with a glitch. In every case the output runs at $f_{CLK}/N$.',
  });
})();
