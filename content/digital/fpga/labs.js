/* Guided labs: setting up an FPGA PLL, closing timing with pipelining, and crossing clock domains safely. */
(function () {
  'use strict';
  const EL = window.EL;
  const R = String.raw;
  const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

  /* ================================================================== PLL */
  const pllIs = (s, fin, N, M, O) => s.fin === fin && s.N === N && s.M === M && s.O === O;

  EL.lab({
    id: 'pll-lab',
    subcategory: 'hdl-fpga',
    lesson: 'fpga-architecture',
    title: 'Setting up a PLL',
    level: 'intermediate',
    minutes: 20,
    intro:
      'An FPGA board usually has one crystal, yet the design inside needs clocks at several frequencies. A PLL makes them: it divides the reference by **N**, compares it with the VCO divided by **M**, and divides the VCO by **O** for the output. In this lab you will lock the PLL, time how long locking takes, pick dividers for a frequency you need, and see what happens when a setting breaks the limits of the phase detector (10–100 MHz) or the VCO (600–1200 MHz).',
    objectives: [
      R`Use $f_{out} = f_{in} \cdot M/(N \cdot O)$ to predict and choose PLL settings`,
      'Check a setting against the phase-detector and VCO ranges',
      'Measure the lock time and say why logic must wait for LOCKED',
      'Recognise what an out-of-range setting does to the loop',
    ],
    equipment: ['PLL with input divider N, feedback divider M and output divider O', 'Phase-detector view (UP / DN pulses)', 'Plot of the VCO frequency against time', R`Readouts for $f_{PFD}$, $f_{VCO}$, $f_{out}$ and lock time`],
    sim: { id: 'pll-lock', params: { preset: 'p125' } },
    steps: [
      {
        title: 'Lock at 125 MHz',
        md: 'Choose the preset **125 MHz from 25 MHz** (N = 1, M = 40, O = 8) and wait until the status reads **LOCKED**. Then read the three frequencies.',
        check: (s) => pllIs(s, 25, 1, 40, 8) && s.locked,
        apply: { preset: 'p125', restart: true, settle: true },
        latch: true,
        record: [
          { key: 'fpfd', label: R`Phase-detector frequency $f_{PFD}$`, unit: 'MHz', expect: 25, tolerance: 0.001 },
          { key: 'fvco', label: R`VCO frequency $f_{VCO}$`, unit: 'MHz', expect: 1000, tolerance: 0.001 },
          { key: 'f125', label: R`Output frequency $f_{out}$`, unit: 'MHz', expect: 125, tolerance: 0.001 },
        ],
      },
      {
        title: 'Time the lock',
        md: 'Press **Restart from power-up** and watch the VCO plot: the frequency overshoots, swings back and settles, and the UP/DN pulses in the phase detector shrink to nothing. Read the lock time when LOCKED appears.',
        check: (s) => pllIs(s, 25, 1, 40, 8) && s.locked && s.lockCycles != null,
        apply: { restart: true, settle: true },
        latch: true,
        record: [
          { key: 'lockCyc', label: 'Lock time in phase-detector cycles', expect: (s) => s.lockCycles, tolerance: 0.05 },
          { key: 'lockUs', label: 'Lock time', unit: 'µs', expect: (s) => s.lockTime, tolerance: 0.05 },
        ],
        question: {
          type: 'mcq',
          q: 'Why should the logic driven by this clock be held in reset until LOCKED is high?',
          choices: [
            'Until then the output frequency is still moving and may be faster than the timing analysis allowed',
            'The output divider O does not start counting until lock',
            'A PLL output is always zero before lock',
            'LOCKED resets the flip-flops by itself',
          ],
          answer: 0,
          explain: 'While the loop acquires, the VCO swings above and below its target — the plot showed the overshoot. Flip-flops clocked faster than the period that static timing checked can capture wrong data, so designs keep their reset asserted until LOCKED (and then release it through a reset synchronizer).',
        },
      },
      {
        title: 'Change only the output divider',
        md: 'Keep N = 1 and M = 40 and set **O = 10**. Watch the VCO plot while you do it.',
        check: (s) => pllIs(s, 25, 1, 40, 10) && s.locked,
        apply: { O: 10, settle: true },
        latch: true,
        record: [{ key: 'f100', label: R`New $f_{out}$`, unit: 'MHz', expect: 100, tolerance: 0.001 }],
        question: {
          type: 'mcq',
          q: 'What happened to the VCO frequency when you changed O?',
          choices: ['Nothing — it stayed at 1000 MHz, because O divides after the loop', 'It dropped to 800 MHz', 'It rose to 1250 MHz', 'It fell to 100 MHz'],
          answer: 0,
          explain: R`O sits outside the feedback loop. The VCO still runs at $f_{in} \cdot M/N$ = 1000 MHz and only the output is divided by 10 instead of 8.`,
        },
      },
      {
        title: 'A slow clock from the same VCO',
        md: 'Now set **O = 25**.',
        check: (s) => pllIs(s, 25, 1, 40, 25) && s.locked,
        apply: { O: 25, settle: true },
        latch: true,
        record: [{ key: 'f40', label: R`$f_{out}$ with O = 25`, unit: 'MHz', expect: 40, tolerance: 0.001 }],
      },
      {
        title: 'Design for 150 MHz',
        md: 'Keep $f_{in}$ = 25 MHz and N = 1, and choose **M** and **O** so that the PLL locks at **150 MHz**. Remember that the VCO must stay inside 600–1200 MHz.',
        check: (s) => s.fin === 25 && s.N === 1 && s.valid && near(s.foutTarget, 150) && s.locked,
        apply: { fin: 25, N: 1, M: 36, O: 6, settle: true },
        latch: true,
        hint: R`Pick O first: the VCO will run at 150 × O, which must be between 600 and 1200 MHz. Then M = 150 × O / 25.`,
        record: [
          { key: 'M150', label: 'Your M', expect: (s) => s.M, tolerance: 0 },
          { key: 'O150', label: 'Your O', expect: (s) => s.O, tolerance: 0 },
          { key: 'v150', label: R`Your $f_{VCO}$`, unit: 'MHz', expect: (s) => s.fvcoTarget, tolerance: 0.001 },
        ],
        question: {
          type: 'numeric',
          q: 'With N = 1, how many different (M, O) pairs give exactly 150 MHz from 25 MHz inside the VCO range?',
          answer: 5,
          tolerance: 0,
          explain: 'The VCO runs at 150 × O. O = 4, 5, 6, 7 and 8 give 600, 750, 900, 1050 and 1200 MHz, all in range, with M = 24, 30, 36, 42 and 48. O = 3 (450 MHz) and O = 9 (1350 MHz) are outside. **5** pairs; a lower VCO frequency uses less power, a higher one usually gives less jitter.',
        },
      },
      {
        title: 'Push the VCO too far',
        md: 'Choose the preset **VCO asked for 1400 MHz** (M = 56, O = 8) and let it run for a while. Watch the control voltage and the VCO plot.',
        check: (s) => pllIs(s, 25, 1, 56, 8) && !s.valid && s.vctrl >= 1.19,
        apply: { preset: 'fast', settle: true },
        latch: true,
        record: [{ key: 'vmax', label: 'VCO frequency it actually reaches', unit: 'MHz', expect: (s) => s.fvco, tolerance: 0.01 }],
        question: {
          type: 'mcq',
          q: 'What clock does the output deliver in this state?',
          choices: [
            'About 156 MHz (1250 / 8), with no fixed phase to the reference — the loop never locks',
            '175 MHz, as programmed',
            'Nothing: the output stops',
            '125 MHz, the last locked frequency',
          ],
          answer: 0,
          explain: 'The control voltage runs to its rail and the VCO stops at the most it can reach, about 1250 MHz — a little beyond the guaranteed 1200 MHz, but well short of 1400. The feedback edges keep slipping behind the reference, so LOCKED never rises; the output is about 1250 / 8 = 156 MHz, not the 175 MHz you asked for, and it would differ from chip to chip. Vendor tools refuse such a setting for exactly this reason.',
        },
      },
      {
        title: 'Too slow for the phase detector',
        md: 'Choose the preset **Phase detector at 6 MHz** ($f_{in}$ = 12 MHz, N = 2, M = 50, O = 6).',
        check: (s) => pllIs(s, 12, 2, 50, 6) && !s.valid,
        apply: { preset: 'slow' },
        latch: true,
        record: [{ key: 'pfd6', label: R`$f_{PFD}$`, unit: 'MHz', expect: 6, tolerance: 0.001 }],
        question: {
          type: 'mcq',
          q: 'The VCO would run at 12 × 50 / 2 = 300 MHz here. Which limits does this setting break?',
          choices: ['Both: the phase detector (6 < 10 MHz) and the VCO (300 < 600 MHz)', 'Only the VCO range', 'Only the phase-detector range', 'Neither; it only needs more time to lock'],
          answer: 0,
          explain: '$f_{PFD}$ = 12 / 2 = 6 MHz is below the 10 MHz minimum, and 300 MHz is below the VCO range too. The sim reports the first problem it finds, the phase detector, and the tools would reject the setting.',
        },
      },
      {
        title: 'Fix it',
        md: 'Keep $f_{in}$ = 12 MHz and find a legal setting that still gives **100 MHz**. Let it lock.',
        check: (s) => s.fin === 12 && s.valid && near(s.foutTarget, 100) && s.locked,
        apply: { preset: 'p100', settle: true },
        latch: true,
        hint: 'N = 2 makes the phase detector too slow, so use N = 1. The VCO must be a multiple of 100 MHz between 600 and 1200, and M = $f_{VCO}$ / 12 must be a whole number no larger than 64.',
        record: [
          { key: 'M100', label: 'M', expect: (s) => s.M, tolerance: 0 },
          { key: 'v100', label: R`$f_{VCO}$`, unit: 'MHz', expect: (s) => s.fvcoTarget, tolerance: 0.001 },
        ],
      },
      {
        title: 'A video clock',
        md: 'Choose the preset **148.5 MHz from 27 MHz (video)**. 27 MHz is the usual video crystal; 148.5 MHz is the pixel clock of 1080p at 60 frames per second.',
        check: (s) => pllIs(s, 27, 1, 44, 8) && s.locked,
        apply: { preset: 'p1485', settle: true },
        latch: true,
        record: [{ key: 'v1485', label: R`$f_{VCO}$`, unit: 'MHz', expect: 1188, tolerance: 0.001 }],
        question: {
          type: 'numeric',
          q: '720p video needs 74.25 MHz. Keeping this VCO frequency, which output divider O gives it?',
          answer: 16,
          tolerance: 0,
          explain: '1188 / 74.25 = **16**. Both pixel clocks come from the same VCO, so one PLL can serve both modes by changing only O.',
        },
      },
      {
        title: 'Your results',
        md: 'The settings you used:',
        table: {
          rows: [
            [R`$f_{out}$ with O = 8`, 'f125', 'MHz'],
            [R`$f_{out}$ with O = 10`, 'f100', 'MHz'],
            [R`$f_{out}$ with O = 25`, 'f40', 'MHz'],
            [R`$f_{VCO}$ for your 150 MHz`, 'v150', 'MHz'],
            ['Lock time', 'lockUs', 'µs'],
            [R`$f_{VCO}$ for 148.5 MHz`, 'v1485', 'MHz'],
          ],
        },
      },
    ],
    conclusion:
      R`A PLL multiplies the reference by M/N inside a feedback loop and divides the VCO by O outside it: $f_{out} = f_{in} \cdot M/(N \cdot O)$. A setting is only legal if $f_{in}/N$ suits the phase detector and $f_{in} \cdot M/N$ suits the VCO; outside those ranges the loop cannot lock, and the tools refuse it. Locking takes a few dozen phase-detector cycles — microseconds — and the design must stay in reset until LOCKED says the clock is right.`,
  });

  /* ================================================================== timing closure */
  const atT = (s, T) => near(s.T, T, 0.01);

  EL.lab({
    id: 'timing-closure-lab',
    subcategory: 'hdl-fpga',
    lesson: 'synthesis-timing',
    title: 'Closing timing by pipelining',
    level: 'intermediate',
    minutes: 25,
    intro:
      'After place and route, static timing analysis checks every register-to-register path against the clock. This design has five paths and a 200 MHz target, and one of them fails. You will read the timing report, find $F_{max}$, then insert pipeline registers one by one and record how $F_{max}$ and the latency change — until another path that you cannot pipeline sets the limit.',
    objectives: [
      'Read arrival, required time and slack in a timing report',
      R`Find $F_{max}$ from the worst negative slack`,
      'Pipeline the critical path and follow the new critical path',
      'Weigh the higher clock against the extra latency',
    ],
    equipment: ['Timing report of five register-to-register paths', 'Clock-period slider (2–8 ns)', 'Path time line (click a row)', '“Pipeline the worst path” button'],
    sim: { id: 'static-timing', params: { T: 5 } },
    steps: [
      {
        title: 'Read the report at 200 MHz',
        md: 'Set the clock period to **5.00 ns** (200 MHz) with no pipelining. Red rows fail.',
        check: (s) => atT(s, 5) && s.pipelined === 0,
        apply: { reset: true, T: 5 },
        record: [
          { key: 'wns0', label: 'Worst negative slack (WNS)', unit: 'ns', expect: -0.6, tolerance: 0.01, tolAbs: 0.01 },
          { key: 'fail0', label: 'Number of failing paths', expect: 1, tolerance: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'Which path fails?',
          choices: ['sample → acc, the multiply–accumulate', 'acc → flag, the comparison', 'count → count, the counter', 'din → shift, the shift register'],
          answer: 0,
          explain: 'Only the multiply–accumulate path is red: its data arrives at 5.40 ns but must be there by 4.80 ns.',
        },
      },
      {
        title: 'Look inside the worst path',
        md: 'Click the **sample → acc** row to see its time line. Read the arrival and required times.',
        check: (s) => atT(s, 5) && s.pipelined === 0,
        apply: { reset: true, T: 5, select: 1 },
        record: [
          { key: 'arr0', label: 'Arrival time', unit: 'ns', expect: 5.4, tolerance: 0.005 },
          { key: 'req0', label: 'Required time', unit: 'ns', expect: 4.8, tolerance: 0.005 },
        ],
        question: {
          type: 'mcq',
          q: 'The required time is 5.00 + skew − $t_{su}$ = 4.80 ns. What does that make the clock skew of this path?',
          choices: ['−0.10 ns: the capture clock arrives 0.1 ns early', '+0.10 ns', '0 ns', '−0.20 ns'],
          answer: 0,
          explain: R`With $t_{su}$ = 0.1 ns: 5.00 + skew − 0.10 = 4.80, so skew = −0.10 ns. Negative skew takes time away from the path.`,
        },
      },
      {
        title: 'Fmax',
        md: R`The slowest path decides the clock: $T_{min} = T - \text{WNS}$ and $F_{max} = 1/T_{min}$. Read $F_{max}$ from the readout.`,
        check: (s) => atT(s, 5) && s.pipelined === 0,
        apply: { reset: true, T: 5 },
        record: [
          { key: 'fmax0', label: R`$F_{max}$ without pipelining`, unit: 'MHz', expect: (s) => s.fmax, tolerance: 0.005 },
          { key: 'lat0', label: 'Extra latency', unit: 'cycles', expect: 0, tolerance: 0, tolAbs: 0 },
        ],
        question: {
          type: 'numeric',
          q: R`What is $T_{min}$ in ns?`,
          answer: 5.6,
          unit: 'ns',
          tolerance: 0.005,
          explain: '5.00 − (−0.60) = **5.60 ns**, so $F_{max}$ = 1000 / 5.6 = 178.6 MHz.',
        },
      },
      {
        title: 'Slow the clock to the minimum period',
        md: 'Move the period slider to **5.60 ns** and look at the slack column.',
        check: (s) => atT(s, 5.6) && s.pipelined === 0,
        apply: { reset: true, T: 5.6 },
        record: [{ key: 'wns56', label: 'WNS at 5.60 ns', unit: 'ns', expect: (s) => s.wns, tolerance: 0.01, tolAbs: 0.01 }],
        question: {
          type: 'tf',
          q: 'At 5.60 ns every path has zero slack.',
          answer: false,
          explain: 'Only the critical path sits at zero. The others gain the same 0.6 ns as the clock period, so their slack stays positive — slack is about each path, $F_{max}$ about the worst one.',
        },
      },
      {
        title: 'Insert a pipeline register',
        md: 'Go back to **5.00 ns** and press **Pipeline the worst path** once. A register now splits the multiply–accumulate where the two halves come out most even.',
        check: (s) => atT(s, 5) && s.pipelined === 1,
        apply: { reset: true, T: 5, pipeline: 1 },
        record: [
          { key: 'fmax1', label: R`$F_{max}$`, unit: 'MHz', expect: (s) => s.fmax, tolerance: 0.005 },
          { key: 'wns1', label: 'WNS at 5.00 ns', unit: 'ns', expect: (s) => s.wns, tolerance: 0.01, tolAbs: 0.01 },
          { key: 'lat1', label: 'Extra latency (all paths together)', unit: 'cycles', expect: (s) => s.extraLatency, tolerance: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'Which path is the worst one now?',
          choices: ['acc → flag, the comparison', 'The first half of the multiply–accumulate', 'state → load', 'count → count'],
          answer: 0,
          explain: R`The halves of the old path need 2.7 and 3.4 ns; acc → flag needs 0.4 + 3.0 + 0.1 = 3.5 ns and now sets $F_{max}$ = 285.7 MHz.`,
        },
      },
      {
        title: 'Pipeline again',
        md: 'Press **Pipeline the worst path** a second time.',
        check: (s) => atT(s, 5) && s.pipelined === 2,
        apply: { reset: true, T: 5, pipeline: 2 },
        record: [
          { key: 'fmax2', label: R`$F_{max}$`, unit: 'MHz', expect: (s) => s.fmax, tolerance: 0.005 },
          { key: 'lat2', label: 'Extra latency', unit: 'cycles', expect: (s) => s.extraLatency, tolerance: 0 },
        ],
        question: {
          type: 'mcq',
          q: R`Why did $F_{max}$ rise by only about 8 MHz this time?`,
          choices: [
            'The next-slowest path, the second half of the multiply–accumulate (3.4 ns), was almost as slow as the one just split',
            'Pipeline registers slow the clock down',
            'The register went in the wrong place',
            'The routing got longer',
          ],
          answer: 0,
          explain: R`Splitting acc → flag removed a 3.5 ns path, but a 3.4 ns path was right behind it: $F_{max}$ = 1000 / 3.4 = 294.1 MHz. $F_{max}$ always follows whichever path is now the slowest.`,
        },
      },
      {
        title: 'Third register',
        md: 'Press **Pipeline the worst path** again.',
        check: (s) => atT(s, 5) && s.pipelined === 3,
        apply: { reset: true, T: 5, pipeline: 3 },
        record: [
          { key: 'fmax3', label: R`$F_{max}$`, unit: 'MHz', expect: (s) => s.fmax, tolerance: 0.005 },
          { key: 'lat3', label: 'Extra latency', unit: 'cycles', expect: (s) => s.extraLatency, tolerance: 0 },
        ],
      },
      {
        title: 'Fourth register',
        md: 'Press it once more. The button stops after four registers: the remaining worst path, **state → load**, is state-machine decoding that you would have to restructure rather than pipeline.',
        check: (s) => atT(s, 5) && s.pipelined === 4,
        apply: { reset: true, T: 5, pipeline: 4 },
        record: [
          { key: 'fmax4', label: R`$F_{max}$`, unit: 'MHz', expect: (s) => s.fmax, tolerance: 0.005 },
          { key: 'lat4', label: 'Extra latency', unit: 'cycles', expect: (s) => s.extraLatency, tolerance: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'The multiply–accumulate now has three extra registers. What has it cost?',
          choices: [
            'Its result appears three clocks later, and the accumulator loop must be designed for that latency',
            'Nothing at all',
            'It now produces a result only every fourth clock',
            'It needs a slower clock',
          ],
          answer: 0,
          explain: 'A pipeline still accepts a new input every clock (throughput unchanged), but each result takes longer to come out. A feedback path such as an accumulator has to be rearranged to tolerate that latency.',
        },
      },
      {
        title: 'Fmax against latency',
        md: R`Your $F_{max}$ readings against the extra latency:`,
        plot: { x: ['lat0', 'lat1', 'lat2', 'lat3', 'lat4'], y: ['fmax0', 'fmax1', 'fmax2', 'fmax3', 'fmax4'], xLabel: 'extra latency (cycles)', yLabel: 'Fmax (MHz)', fit: false },
      },
      {
        title: 'Run above 350 MHz',
        md: 'With all four registers in place, set the clock period so the design runs at **350 MHz or more** with no failing path. Then look at the hold-slack column.',
        check: (s) => s.pipelined === 4 && s.fclk >= 350 && s.wns >= 0,
        apply: { reset: true, T: 2.85, pipeline: 4 },
        record: [{ key: 'hold', label: 'Smallest hold slack', unit: 'ns', expect: (s) => Math.min(...s.report.map((r) => r.hold)), tolerance: 0.01, tolAbs: 0.01 }],
        question: {
          type: 'tf',
          q: 'Making the clock faster also reduces the hold slack.',
          answer: false,
          explain: 'Hold compares the fastest data change with the same clock edge — the period does not appear in it. That is why a hold violation cannot be fixed by slowing the clock, only by adding delay (the router does this).',
        },
      },
    ],
    conclusion:
      R`Setup slack = required − arrival, and the worst one sets $F_{max} = 1/(T - \text{WNS})$. Pipelining the critical path raised $F_{max}$ from 179 to 385 MHz, but each register helped less than the one before, because $F_{max}$ always moves to the next-slowest path — and every register added a clock of latency. Real timing closure mixes this with better placement, retiming and rewriting the logic that cannot be pipelined.`,
  });

  /* ================================================================== clock domains */
  EL.lab({
    id: 'cdc-lab',
    subcategory: 'hdl-fpga',
    lesson: 'clock-domains',
    title: 'Crossing clock domains safely',
    level: 'advanced',
    minutes: 30,
    intro:
      'Signals that cross into another clock domain can arrive at any moment, including inside a flip-flop’s setup-and-hold window. In this lab you will count real synchronizer failures and compare them with the MTBF formula, see a binary bus fall apart where a Gray-coded one does not, and watch a plain synchronizer miss short pulses that a toggle synchronizer delivers. The flip-flops in the bench are deliberately poor (τ = $T_w$ = 1 ns, clock B = 100 MHz) so that failures happen often enough to count.',
    objectives: [
      'Measure a synchronizer’s MTBF and compare it with the formula',
      'See how each extra flip-flop multiplies the MTBF',
      'Show why a multi-bit value must cross in Gray code (or through a FIFO or handshake)',
      'Find the pulse spacing a toggle synchronizer needs',
    ],
    equipment: ['1-, 2- or 3-flip-flop synchronizer with a Monte Carlo failure counter', '3-bit counter crossing on three wires of different delay', 'Plain and toggle pulse synchronizers', 'Slow-motion waveform of the latest metastable event'],
    sim: { id: 'cdc-synchronizer', params: { mode: 'bit' } },
    steps: [
      {
        title: 'One flip-flop',
        md: 'In **One bit (MTBF)** mode, choose **1** flip-flop and keep $f_{data}$ at **5 MHz**. With a single flip-flop, the logic after it (6 ns) eats most of the clock period.',
        check: (s) => s.mode === 'bit' && s.stages === 1 && s.fdata === 5,
        apply: { mode: 'bit', stages: 1, fdata: 5 },
        record: [
          { key: 'tr1', label: R`Resolution time $t_r$`, unit: 'ns', expect: (s) => s.tr, tolerance: 0.01 },
          { key: 'mf1', label: 'MTBF from the formula', unit: 'µs', expect: (s) => s.mtbfFormula * 1e6, tolerance: 0.02 },
        ],
      },
      {
        title: 'Count failures',
        md: 'Let the Monte Carlo run until at least **1 000 000** clock-B cycles have passed (or press **Run 1 000 000 cycles**). Then read the measured MTBF.',
        check: (s) => s.mode === 'bit' && s.stages === 1 && s.cycles >= 1e6,
        apply: { mode: 'bit', stages: 1, fdata: 5, run: 1000000 },
        latch: true,
        record: [{ key: 'mm1', label: 'Measured MTBF', unit: 'µs', expect: (s) => s.mtbfMeasured * 1e6, tolerance: 0.08 }],
        question: {
          type: 'mcq',
          q: 'The measured MTBF is close to the formula but not equal to it. Why?',
          choices: [
            'Failures are random events; the count has a statistical spread that shrinks as the run gets longer',
            'The formula is only valid for two flip-flops',
            'The simulator rounds the clock period',
            'Metastability depends on the temperature, which changes during the run',
          ],
          answer: 0,
          explain: 'Each data change lands at a random point in the clock cycle. A few hundred failures give a spread of a few per cent around the average that the formula predicts.',
        },
      },
      {
        title: 'Add a second flip-flop',
        md: 'Choose **2** flip-flops. The first flip-flop now has a whole period, minus $t_{cq}$ and $t_{su}$, to settle before the second one samples it.',
        check: (s) => s.mode === 'bit' && s.stages === 2 && s.fdata === 5,
        apply: { mode: 'bit', stages: 2, fdata: 5 },
        record: [
          { key: 'tr2', label: R`$t_r$`, unit: 'ns', expect: (s) => s.tr, tolerance: 0.01 },
          { key: 'mf2', label: 'MTBF from the formula', unit: 'ms', expect: (s) => s.mtbfFormula * 1e3, tolerance: 0.02 },
        ],
        question: {
          type: 'numeric',
          q: R`By what factor did the MTBF grow? ($t_r$ rose by 6 ns and τ = 1 ns.)`,
          answer: Math.exp(6),
          tolerance: 0.02,
          explain: R`$e^{6/1}$ ≈ **403**. The MTBF grows exponentially with $t_r$: 40 µs became 16 ms.`,
        },
      },
      {
        title: 'Three flip-flops',
        md: 'Choose **3** flip-flops.',
        check: (s) => s.mode === 'bit' && s.stages === 3 && s.fdata === 5,
        apply: { mode: 'bit', stages: 3, fdata: 5 },
        record: [{ key: 'mf3', label: 'MTBF from the formula', unit: 's', expect: (s) => s.mtbfFormula, tolerance: 0.02 }],
        question: {
          type: 'mcq',
          q: 'The second flip-flop multiplied the MTBF by about 400, the third by about 8100. Why does the third gain more?',
          choices: [
            'It adds a full 9 ns of resolution time; the second only added 6 ns, because the one-flip-flop case already had 3 ns',
            'Three flip-flops cancel each other’s metastability',
            'The third flip-flop has a smaller τ',
            'The data rate falls when a stage is added',
          ],
          answer: 0,
          explain: R`$t_r$ went 3 → 9 → 18 ns. The steps are 6 ns ($e^{6}$ ≈ 403) and 9 ns ($e^{9}$ ≈ 8100). Real flip-flops have τ of tens of picoseconds, so one extra period multiplies the MTBF by an astronomical factor.`,
        },
      },
      {
        title: 'Faster data',
        md: 'Keep 3 flip-flops and raise $f_{data}$ to **20 MHz**.',
        check: (s) => s.mode === 'bit' && s.stages === 3 && s.fdata === 20,
        apply: { mode: 'bit', stages: 3, fdata: 20 },
        record: [{ key: 'mf3b', label: 'MTBF from the formula', unit: 's', expect: (s) => s.mtbfFormula, tolerance: 0.02 }],
        question: {
          type: 'mcq',
          q: 'Four times the data rate gave…',
          choices: ['a quarter of the MTBF', 'the same MTBF', 'an MTBF e⁴ times smaller', 'a sixteenth of the MTBF'],
          answer: 0,
          explain: R`$f_{data}$ is a plain factor in the denominator: more changes mean more chances to land in the window, proportionally. Only $t_r$ sits in the exponent.`,
        },
      },
      {
        title: 'A binary counter crossing',
        md: 'Switch to **Multi-bit bus**, choose **Binary**, and press **Run 10 000 samples**. Red samples are values the counter never held.',
        check: (s) => s.mode === 'bus' && s.encoding === 'binary' && s.samples >= 10000,
        apply: { mode: 'bus', encoding: 'binary', run: 10000 },
        latch: true,
        record: [{ key: 'badBin', label: 'Bad samples', unit: '%', expect: (s) => 100 * s.badFraction, tolerance: 0.1, tolAbs: 0.5 }],
        question: {
          type: 'mcq',
          q: 'The counter goes from 3 (011) to 4 (100). Which of these could the receiver see if it samples while the wires are changing?',
          choices: ['Any of the 8 values, for example 7 (111) or 0 (000)', 'Only 3 or 4', 'Only 3', 'Only 4'],
          answer: 0,
          explain: 'All three bits change and each wire has its own delay, so the sampling edge can catch any mix of old and new bits — 000, 111, 101 … none of which the counter ever held.',
        },
      },
      {
        title: 'The same counter in Gray code',
        md: 'Choose **Gray** and press **Run 10 000 samples** again.',
        check: (s) => s.mode === 'bus' && s.encoding === 'gray' && s.samples >= 10000,
        apply: { mode: 'bus', encoding: 'gray', run: 10000 },
        latch: true,
        record: [{ key: 'badGray', label: 'Bad samples', expect: (s) => s.badSamples, tolerance: 0, tolAbs: 0 }],
        question: {
          type: 'mcq',
          q: 'Why does the Gray-coded counter never give a wrong value?',
          choices: [
            'Only one bit changes per step, so a late sample gives the old value and an early one the new value — both real',
            'Gray code is faster on the wires',
            'Gray code has error correction',
            'The receiver re-samples until the value is stable',
          ],
          answer: 0,
          explain: 'With one changing bit, the worst a mistimed sample can do is report the previous count. That is why the pointers of an asynchronous FIFO cross in Gray code.',
        },
      },
      {
        title: 'Short pulses, plain synchronizer',
        md: 'Switch to **Pulses**, choose **Plain 2-FF**, set the spacing to **4**, and press **Run 10 000 clock-B cycles**. Each pulse lasts one clock-A period; clock B is 2.6 times slower.',
        check: (s) => s.mode === 'pulse' && s.method === 'direct' && s.gap === 4 && s.sent >= 4000,
        apply: { mode: 'pulse', method: 'direct', gap: 4, run: 10000 },
        latch: true,
        record: [{ key: 'recvDirect', label: 'Pulses received', unit: '%', expect: (s) => (100 * s.received) / s.sent, tolerance: 0.05, tolAbs: 1 }],
        question: {
          type: 'mcq',
          q: 'Why are most pulses lost?',
          choices: [
            'A one-period pulse of the fast clock is often over before the next slow clock edge samples it',
            'The synchronizer flip-flops go metastable on every pulse',
            'Clock B is faster than clock A',
            'The pulses are too far apart',
          ],
          answer: 0,
          explain: 'A plain synchronizer only samples the level. A pulse 1 unit wide is caught only if a clock-B edge (every 2.6 units) falls inside it: about 1 / 2.6 ≈ 38 % of the time.',
        },
      },
      {
        title: 'Toggle synchronizer',
        md: 'Choose **Toggle**, keep the spacing at **4** and run 10 000 clock-B cycles. Each pulse now flips a level in domain A; domain B synchronizes the level and makes a pulse on every change it sees.',
        check: (s) => s.mode === 'pulse' && s.method === 'toggle' && s.gap === 4 && s.sent >= 4000,
        apply: { mode: 'pulse', method: 'toggle', gap: 4, run: 10000 },
        latch: true,
        record: [{ key: 'lost4', label: 'Pulses lost', expect: (s) => s.lost, tolerance: 0, tolAbs: 0 }],
      },
      {
        title: 'Pulses too close together',
        md: 'Keep **Toggle** and move the spacing down to **2**. Run 10 000 clock-B cycles.',
        check: (s) => s.mode === 'pulse' && s.method === 'toggle' && s.gap === 2 && s.sent >= 4000,
        apply: { mode: 'pulse', method: 'toggle', gap: 2, run: 10000 },
        latch: true,
        record: [{ key: 'lost2', label: 'Pulses lost', unit: '%', expect: (s) => (100 * s.lost) / s.sent, tolerance: 0.1, tolAbs: 1 }],
        question: {
          type: 'mcq',
          q: 'What goes wrong at spacing 2?',
          choices: [
            'Two pulses can fall between the same pair of clock-B edges; the level flips twice and domain B sees no change',
            'The toggle flip-flop cannot run that fast',
            'The pulses overlap in domain A',
            'Metastability in the toggle flip-flop',
          ],
          answer: 0,
          explain: 'The toggle level must stay put for at least one clock-B period so that B can see each change. Pulses 2 units apart are closer than the 2.6-unit clock-B period.',
        },
      },
      {
        title: 'Find the rule',
        md: 'Try spacings 3 and 4 if you like.',
        question: {
          type: 'numeric',
          q: 'Clock B’s period is 2.6 clock-A periods. What is the smallest whole spacing (in clock-A periods) that the toggle synchronizer handles without losses?',
          answer: 3,
          tolerance: 0,
          explain: 'In the bench the pulses must be more than one clock-B period apart, so 3 is the smallest whole number above 2.6. The bench samples ideally; a real synchronizer may resolve a toggle one clock late, so designs keep a margin — the usual rule is about two destination periods. If pulses can come faster than that, use a handshake or an asynchronous FIFO, which pushes back on the sender.',
        },
      },
      {
        title: 'Summary',
        md: 'Your readings:',
        table: {
          rows: [
            ['MTBF, 1 flip-flop (formula)', 'mf1', 'µs'],
            ['MTBF, 1 flip-flop (measured)', 'mm1', 'µs'],
            ['MTBF, 2 flip-flops', 'mf2', 'ms'],
            ['MTBF, 3 flip-flops', 'mf3', 's'],
            ['Bad samples, binary bus', 'badBin', '%'],
            ['Bad samples, Gray bus', 'badGray', ''],
            ['Pulses received, plain synchronizer', 'recvDirect', '%'],
            ['Pulses lost, toggle, spacing 4', 'lost4', ''],
            ['Pulses lost, toggle, spacing 2', 'lost2', '%'],
          ],
        },
      },
    ],
    conclusion:
      R`A synchronizer never removes metastability; it buys time. MTBF = $e^{t_r/\tau}/(T_w f_{clk} f_{data})$ grows exponentially with the resolution time, so one more flip-flop turns microseconds into hours (and, with real flip-flops, into ages of the universe). One synchronizer per bit is only safe when one bit changes at a time — Gray code; anything wider needs a handshake or an asynchronous FIFO. Pulses must be stretched into levels (the toggle synchronizer), and even then they must not come faster than the receiving clock can see them.`,
  });
})();
