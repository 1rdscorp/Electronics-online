/* AC & Reactive Circuits — lesson: Alternating current and the sine wave */
(function () {
  'use strict';
  const FIG = EL.acFigs;

  /* A square wave approximated by its first three odd harmonics (drawn once, uses theme colors). */
  function harmonicsSvg() {
    const W = 460;
    const H = 246;
    const x0 = 16;
    const x1 = W - 16;
    const mid = 92;
    const A = 66;
    const N = 360;
    const path = (fn) => {
      let d = '';
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * 2; // two cycles of the fundamental
        const x = x0 + (i / N) * (x1 - x0);
        const y = mid - fn(t) * A;
        d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      return d;
    };
    const s1 = (t) => Math.sin(2 * Math.PI * t);
    const s3 = (t) => Math.sin(6 * Math.PI * t) / 3;
    const s5 = (t) => Math.sin(10 * Math.PI * t) / 5;
    const sq = (t) => (Math.sin(2 * Math.PI * t) >= 0 ? 1 : -1) * (Math.PI / 4);
    /** Legend entry: a short line in the curve's style, then its name. */
    const key = (x, y, s, col, w, dash) =>
      '<line x1="' + x + '" y1="' + (y - 4.5) + '" x2="' + (x + 18) + '" y2="' + (y - 4.5) + '" style="stroke:' + col + ';stroke-width:' + w + (dash ? ';stroke-dasharray:4 3' : '') + '"/>' +
      '<text x="' + (x + 24) + '" y="' + y + '" style="font:600 13px var(--font-body);fill:' + col + '">' + s + '</text>';
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" width="560" role="img" aria-label="Two cycles of a fundamental sine wave, its third harmonic at a third of the size and its fifth harmonic at a fifth of the size; their sum already has steep sides and a nearly flat top, close to the ideal square wave drawn dashed">' +
      '<line x1="' + x0 + '" y1="' + mid + '" x2="' + x1 + '" y2="' + mid + '" style="stroke:var(--c-line);stroke-width:1"/>' +
      '<path d="' + path(sq) + '" style="fill:none;stroke:var(--c-muted);stroke-width:1.5;stroke-dasharray:5 4"/>' +
      '<path d="' + path(s1) + '" style="fill:none;stroke:var(--c-accent);stroke-width:1.6;opacity:.75"/>' +
      '<path d="' + path(s3) + '" style="fill:none;stroke:var(--c-field);stroke-width:1.6;opacity:.75"/>' +
      '<path d="' + path(s5) + '" style="fill:none;stroke:var(--c-good);stroke-width:1.6;opacity:.75"/>' +
      '<path d="' + path((t) => s1(t) + s3(t) + s5(t)) + '" style="fill:none;stroke:var(--c-analog);stroke-width:3"/>' +
      key(x0, 192, 'fundamental, f', 'var(--c-accent)', 2) +
      key(x0, 213, '3rd harmonic: 3f, ⅓ size', 'var(--c-field)', 2) +
      key(x0, 234, '5th harmonic: 5f, ⅕ size', 'var(--c-good)', 2) +
      key(238, 192, 'sum of the three', 'var(--c-analog)', 3) +
      key(238, 213, 'ideal square wave', 'var(--c-muted)', 1.5, true) +
      '</svg>'
    );
  }

  EL.lesson({
    id: 'sine-wave',
    subcategory: 'ac-circuits',
    title: 'Alternating current and the sine wave',
    summary: 'How a turning generator makes a sine wave, and how to describe one: peak, peak-to-peak, rms and average values, period, frequency and phase.',
    level: 'beginner',
    minutes: 35,
    objectives: [
      'Explain how a loop turning in a magnetic field produces a sinusoidal voltage',
      'Convert between peak, peak-to-peak, rms and average values of a sine wave',
      'Relate period, frequency and angular frequency: $T = 1/f$ and $\\omega = 2\\pi f$',
      'Find an instantaneous value with $v = V_p \\text{sin}\\,\\theta$',
      'Describe phase angle and the phase difference between two waves',
      'Recognize square, triangle and sawtooth waves and the idea of harmonics',
    ],
    references: [
      { book: 'grob', where: 'Chapter 15, Alternating Voltage and Current (sections 15-1 to 15-14)' },
      { book: 'floyd', where: 'Chapter 8, Introduction to Alternating Current and Voltage (sections 8-1 to 8-4 and 8-8)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.20 AC Circuits, 2.20.1 to 2.20.8; 2.21 AC and Resistors, RMS Voltage, and Current; 2.22 Mains Power)' },
    ],
    tags: ['ac', 'sine wave', 'rms', 'frequency', 'period', 'phase', 'harmonics'],
    blocks: [
      {
        type: 'text',
        md:
          'A battery pushes current one way only: that is [[direct current]]. The supply at your wall outlet is different. Its voltage swings positive, falls through zero, swings negative and comes back — dozens of times every second — so the current it drives keeps reversing. That is [[alternating current]] (AC).\n\n' +
          'AC is not just how power is delivered. A microphone, a radio antenna and a guitar pickup all produce alternating voltages, so the language of AC — peak, rms, frequency, phase — is the language of almost every signal in electronics. The basic shape behind all of it is the [[sine wave]].',
      },
      { type: 'text', md: '## Where the sine wave comes from' },
      {
        type: 'text',
        md:
          'Turn a loop of wire inside a magnetic field. A voltage is induced in a conductor whenever it **cuts across** field lines, and the faster it cuts them, the bigger the voltage. The two long sides of the loop move in a circle, so their motion across the field keeps changing:\n\n' +
          '- When a side is moving *along* the field lines it cuts none of them, so the voltage is zero.\n' +
          '- When it moves straight *across* the lines it cuts them at the greatest possible rate, so the voltage is at its peak.\n' +
          '- Half a turn later the side crosses the field in the opposite direction, so the voltage has the opposite polarity.\n\n' +
          'The part of the circular motion that cuts the field is proportional to the sine of the angle the loop has turned through. That is why a generator’s output is a sine wave.',
      },
      {
        type: 'sim',
        id: 'sine-generator',
        params: { view: 'generator' },
        caption: 'The coil is seen end-on. ⊙ means current coming out of the page, ⊗ going in. The orange arrow is the part of the conductor’s motion that cuts across the field — compare its length with the height of the wave.',
      },
      {
        type: 'steps',
        title: 'One revolution of the loop',
        items: [
          { title: '0°', md: 'The loop’s sides slide along the field: no cutting, $v = 0$.' },
          { title: '90°', md: 'The sides move straight across the field: maximum cutting, $v = +V_p$.' },
          { title: '180°', md: 'Sliding along the field again: $v = 0$. From now on each side crosses the field the other way.' },
          { title: '270°', md: 'Maximum cutting in the reverse direction: $v = -V_p$.' },
          { title: '360°', md: 'Back to the start. One complete **cycle** has been produced; the next turn repeats it exactly.' },
        ],
      },
      {
        type: 'formula',
        tex: 'v = V_p \\text{sin}\\,\\theta',
        caption: 'The instantaneous value of a sine wave at angle θ',
        where: [
          ['v', 'instantaneous voltage at that moment (V) — lower-case letters mean values that change with time'],
          ['V_p', '[[peak value]], the largest value reached (V)'],
          ['\\theta', 'angle through the cycle, in degrees (0–360°) or radians (0–2π)'],
        ],
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Angles measure “how far through the cycle”',
        md: 'One full cycle is 360°, which is the same as $2\\pi$ radians. Even when nothing is physically rotating — the output of an electronic oscillator, say — we still describe a point on the wave by its angle.',
      },
      {
        type: 'example',
        title: 'Reading the wave at a given angle',
        problem: 'A generator’s output has a peak value of 40 V. What is the instantaneous voltage at θ = 30°, 135° and 250°?',
        figure: { svg: FIG.angleExample(false), caption: 'One cycle of the 40 V wave, with the three angles marked.' },
        solved: { svg: FIG.angleExample(true), caption: 'The three readings on the wave. 30° and 135° are in the positive half-cycle; 250° is past 180°, so the value there is negative.' },
        steps: [
          'Use $v = V_p \\text{sin}\\,\\theta$ with $V_p = 40$ V.',
          '$\\theta = 30°$: $\\text{sin}\\, 30° = 0.5$, so $v = 40 \\times 0.5 = 20$ V.',
          '$\\theta = 135°$: $\\text{sin}\\, 135° = 0.707$, so $v = 28.3$ V — still positive, but on the falling side of the first half-cycle.',
          '$\\theta = 250°$: $\\text{sin}\\, 250° = -0.940$, so $v = -37.6$ V. Angles between 180° and 360° give negative values.',
        ],
        answer: '20 V, 28.3 V and −37.6 V',
      },
      { type: 'text', md: '## Describing the size of a sine wave' },
      {
        type: 'text',
        md:
          'A sine wave never sits still, so “how big is it?” has several useful answers:\n\n' +
          '- **[[Peak value]]** $V_p$ — from zero up to the top of the wave.\n' +
          '- **[[Peak-to-peak value]]** $V_{pp}$ — from the bottom to the top, which is what you see spanned on an [[oscilloscope]] screen. $V_{pp} = 2V_p$.\n' +
          '- **[[RMS value]]** $V_{rms}$ — the steady DC voltage that would heat a resistor by the same amount. This is the value that matters for power, and the one most meters and nameplates quote.\n' +
          '- **[[Average value]]** — over a whole cycle the positive and negative halves cancel, so the average is zero. Over *one half-cycle* it is $0.637\\,V_p$, which is useful for rectifier circuits.',
      },
      {
        type: 'figure',
        svg: FIG.sizes(),
        caption: 'The four measures on one cycle. The rms level sits a little above the half-cycle average, and both are well below the peak. The shaded rectangle has the same area as the half-cycle above it: that is what “average” means here.',
      },
      {
        type: 'formula',
        tex: 'V_{rms} = \\frac{V_p}{\\sqrt{2}} \\approx 0.707\\,V_p \\quad\\quad V_p = \\sqrt{2}\\,V_{rms} \\approx 1.414\\,V_{rms}',
        caption: 'RMS and peak values of a sine wave (the same factors apply to currents)',
        where: [
          ['V_{rms}', 'root-mean-square (effective) value'],
          ['V_p', 'peak value'],
        ],
      },
      {
        type: 'reveal',
        title: 'Why 0.707? Where “root mean square” comes from',
        md:
          'Heating in a resistor depends on $v^2/R$, not on $v$. So square the wave at every instant — the result is always positive — take its **mean** over a cycle, then the square **root** to get back to volts.\n\n' +
          'The average of $\\text{sin}^2\\,\\theta$ over a cycle is exactly one half, so the mean of $v^2$ is $V_p^2/2$ and its root is $V_p/\\sqrt{2}$. The 0.707 factor belongs to the *sine* shape: a square wave of the same peak has an rms value equal to its peak.',
      },
      {
        type: 'figure',
        svg: FIG.rmsHeating(),
        caption: 'Left: squaring the wave folds the negative half-cycle upward, and the squared wave swings evenly around half its peak. Right: what the rms value promises. A 170 V peak sine wave and a steady 120 V heat the same resistor equally.',
      },
      {
        type: 'table',
        head: ['To get…', 'from peak $V_p$', 'from rms $V_{rms}$'],
        rows: [
          ['Peak $V_p$', '—', '× 1.414'],
          ['Peak-to-peak $V_{pp}$', '× 2', '× 2.828'],
          ['RMS $V_{rms}$', '× 0.707', '—'],
          ['Average (half-cycle)', '× 0.637', '× 0.900'],
        ],
        caption: 'Conversion factors for a pure sine wave',
      },
      {
        type: 'formula',
        tex: 'V_{pp} = 2V_p \\quad\\quad V_{avg} = \\frac{2}{\\pi}V_p \\approx 0.637\\,V_p \\\,(\\text{half cycle})',
        caption: 'Peak-to-peak and half-cycle average values',
        where: [
          ['V_{pp}', 'peak-to-peak value'],
          ['V_{avg}', 'average over one half-cycle (zero over a full cycle)'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A sine-wave signal measures 10 V rms. What is its peak value?',
          choices: ['7.07 V', '10 V', '14.1 V', '28.3 V'],
          answer: 2,
          calc: '1.414*10',
          explain: '$V_p = 1.414 \\times V_{rms} = 1.414 \\times 10 = 14.1$ V. (28.3 V would be the peak-to-peak value.)',
        },
      },
      { type: 'text', md: '## Time: period, frequency and angular frequency' },
      {
        type: 'text',
        md:
          'The **[[period]]** $T$ is the time one cycle takes. The **[[frequency]]** $f$ is how many cycles happen each second, measured in hertz (1 Hz = one cycle per second). They are reciprocals: a 60 Hz wave repeats every $1/60$ s ≈ 16.7 ms.\n\n' +
          'Because one cycle is $2\\pi$ radians, a wave at $f$ cycles per second sweeps through $2\\pi f$ radians per second. That rate is the **[[angular frequency]]** $\\omega$, and it lets us write the wave as a function of time instead of angle.',
      },
      {
        type: 'formula',
        tex: 'f = \\frac{1}{T} \\quad\\quad T = \\frac{1}{f}',
        caption: 'Frequency and period are reciprocals',
        where: [
          ['f', 'frequency, in hertz (Hz)'],
          ['T', 'period, in seconds (s)'],
        ],
      },
      {
        type: 'figure',
        svg: FIG.periodFrequency(),
        caption: 'The same 50 ms of two waves. Doubling the frequency packs twice as many cycles into the time, so each cycle takes half as long.',
      },
      {
        type: 'formula',
        tex: '\\omega = 2\\pi f \\quad\\quad v = V_p \\text{sin}(\\omega t)',
        caption: 'Angular frequency, and the sine wave written against time',
        where: [
          ['\\omega', 'angular frequency, in radians per second (rad/s)'],
          ['t', 'time since the wave passed zero going positive (s)'],
        ],
      },
      {
        type: 'example',
        title: 'From a time to a voltage',
        problem: 'The 120 V line voltage at a US outlet is a 60 Hz sine wave with a peak of 170 V. Take $t = 0$ where it passes through zero, going positive. What is the voltage 2 ms later?',
        figure: { svg: FIG.timeExample(false), caption: 'One cycle of the line voltage against time. The question asks for the height of the wave at the dashed line.' },
        solved: { svg: FIG.timeExample(true), caption: '2 ms is 43.2° into the cycle: not quite half of the time to the first peak, yet the wave has already reached 116 V of its 170 V. A sine wave climbs fastest near zero.' },
        steps: [
          'Period: $T = 1/f = 1/60 = 16.67$ ms.',
          '2 ms is $2/16.67$ of a cycle, so the angle is $\\theta = 360° \\times 2/16.67 = 43.2°$.',
          '$v = V_p\\,\\text{sin}\\,\\theta = 170 \\times \\text{sin}\\,43.2° = 170 \\times 0.685 = 116$ V.',
          'The same thing with $\\omega$: $\\omega t = 2\\pi \\times 60 \\times 0.002 = 0.754$ rad, and the sine of 0.754 rad is 0.685 again. Degrees and radians are two scales for the same angle.',
        ],
        answer: 'About 116 V',
      },
      {
        type: 'keys',
        title: 'On the calculator: 170 V peak, 2 ms into a 60 Hz cycle',
        unit: 'V',
        caption: 'The calculator must be in **degree** mode for these keys (a small D or DEG in the display). In radian mode the same keys give −120 V, because 43.2 is then taken as 43.2 radians. [Logs, exponentials and angles](#lesson-calc-logs-angles) shows how to change the mode.',
        calc: [
          { expr: '360*2e-3*60', label: 'Angle $\\theta = 360° \\times t/T = 360° \\times t \\times f$ (degrees)' },
          { expr: '170*sin(Ans)', label: '$v = V_p\\,\\text{sin}\\,\\theta$' },
        ],
      },
      {
        type: 'example',
        title: 'Reading a sine wave off an oscilloscope',
        problem: 'On an oscilloscope set to **0.5 ms/div** and **2 V/div**, one cycle of a sine wave spans 4 horizontal divisions, and the wave reaches 3.2 divisions above and below the center line. Find $T$, $f$, $V_p$, $V_{pp}$ and $V_{rms}$.',
        figure: { svg: FIG.scopeExample(false), caption: 'The screen. Each square of the grid is one division; the small marks on the center lines are fifths of a division.' },
        solved: { svg: FIG.scopeExample(true), caption: 'Count divisions between two matching points for the period, and from the center line to a peak for the peak value; then multiply by the settings.' },
        steps: [
          'Period: $T = 4 \\text{ div} \\times 0.5 \\text{ ms/div} = 2$ ms.',
          'Frequency: $f = 1/T = 1/0.002 = 500$ Hz.',
          'Peak: $V_p = 3.2 \\text{ div} \\times 2 \\text{ V/div} = 6.4$ V, so $V_{pp} = 12.8$ V.',
          'RMS: $V_{rms} = 0.7071 \\times 6.4 = 4.53$ V — what a true-rms meter would read.',
        ],
        answer: 'T = 2 ms, f = 500 Hz, Vp = 6.4 V, Vpp = 12.8 V, Vrms ≈ 4.53 V',
      },
      { type: 'text', md: '## Phase: where a wave is in its cycle' },
      {
        type: 'text',
        md:
          'Two waves of the same frequency can be shifted in time relative to each other. The shift, measured as an angle, is their **[[phase angle|phase difference]]** $\\phi$. The wave that reaches its peak first **leads**; the other **lags**.\n\n' +
          'A **[[phasor]]** is a handy picture of this: an arrow as long as the peak value, rotating counterclockwise once per cycle. Its height at any moment is the instantaneous value. Two waves are two arrows turning together, and the angle between them never changes — that angle *is* the phase difference.',
      },
      {
        type: 'sim',
        id: 'sine-generator',
        title: 'Phasors and phase difference',
        params: { view: 'phasor', showB: true, phi: 90 },
        caption: 'Wave B is set 90° ahead of A. Change φ: at 0° the waves are in phase, at ±180° they are exactly opposite.',
      },
      {
        type: 'formula',
        tex: 'v = V_p \\text{sin}(\\omega t + \\phi) \\quad\\quad \\Delta t = \\frac{\\phi}{360°}\\,T',
        caption: 'A wave with phase angle φ, and the time shift that φ represents',
        where: [
          ['\\phi', 'phase angle; positive means the wave leads one that starts at zero'],
          ['\\Delta t', 'how much earlier (or later) the wave reaches each point'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'Wave B reaches its positive peak 90° *before* wave A. That means B **lags** A by 90°.',
          answer: false,
          explain: 'Reaching the peak earlier means B **leads** A by 90°. Equivalently, A lags B by 90°. A cosine wave leads a sine wave in exactly this way.',
        },
      },
      { type: 'text', md: '## Waves that are not sines' },
      {
        type: 'text',
        md:
          'Electronics is full of other repeating shapes: **square waves** (clocks, switching circuits), **rectangular pulses**, **triangle** waves and **sawtooth** ramps (timebases and sweeps). They still have a period, frequency and peak-to-peak value, but the 0.707 and 0.637 factors apply only to sines.',
      },
      {
        type: 'figure',
        svg: FIG.waveShapes(),
        caption: 'Four common shapes, each with one period $T$ marked. A square wave spends all its time at the peak, so its rms value is the peak itself; a triangle spends most of its time well below the peak, so its rms value is lower than a sine wave’s.',
      },
      {
        type: 'text',
        md:
          'Any repeating wave can be built by adding sine waves: a **fundamental** at the wave’s own frequency plus [[harmonic|harmonics]] at whole-number multiples of it. A square wave contains only the odd harmonics (3f, 5f, 7f, …), each smaller than the last. The sharper the corners, the more high harmonics are needed — which is why fast digital edges can cause radio interference. [Harmonics and Fourier series](#lesson-fourier-harmonics) shows how big each harmonic is, how they add up to the wave, and what filters and rectifiers do to them.',
      },
      { type: 'figure', svg: harmonicsSvg(), caption: 'Adding just the 3rd and 5th harmonics to a sine wave already starts to square it off.' },
      { type: 'text', md: '## Line voltage: the AC at the wall' },
      {
        type: 'text',
        md:
          'Power plants use huge three-phase generators, so the voltage at a wall outlet is a sine wave. In North America it is nominally **120 V rms at 60 Hz**: a peak of about 170 V, 340 V peak to peak, and a period of 16.7 ms. Large appliances such as dryers and ranges use 240 V. Most of the rest of the world uses about 230 V rms at 50 Hz. AC is used for distribution because transformers can step it up to very high voltages for efficient transmission and back down for use — something they cannot do with DC.',
      },
      {
        type: 'figure',
        svg: FIG.lineVoltage(),
        caption: 'The voltage at a US outlet. The “120 V” on the label is the rms value; the wave itself swings 340 V from bottom to top, 60 times each second.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Line voltage can kill',
        md: 'Never experiment with house wiring or with anything connected directly to a wall outlet. The peak voltage is higher than the rms figure on the label, and a current of only a few tens of milliamps through the chest can stop the heart. Use a low-voltage transformer or a signal generator for AC experiments.',
      },
      {
        type: 'keypoints',
        items: [
          'A loop turning in a magnetic field cuts the field at a rate that varies as $\\text{sin}\\,\\theta$, producing $v = V_p\\,\\text{sin}\\,\\theta$.',
          '$V_{pp} = 2V_p$, $V_{rms} = 0.707\\,V_p$, half-cycle average $= 0.637\\,V_p$; the full-cycle average is zero.',
          'RMS is the heating-equivalent DC value; meters and nameplates quote rms unless they say otherwise.',
          '$T = 1/f$; frequency is in hertz; $\\omega = 2\\pi f$ in rad/s; $v = V_p\\,\\text{sin}(\\omega t + \\phi)$.',
          'Phase difference is the angle between two waves of the same frequency; the one that peaks first leads.',
          'Non-sinusoidal waves are made of a fundamental plus harmonics at whole-number multiples of $f$.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'What is the period of a 400 Hz sine wave?',
        answer: 0.0025,
        unit: 's',
        calc: '1/400',
        explain: '$T = 1/f = 1/400 = 0.0025$ s = **2.5 ms**.',
      },
      {
        type: 'mcq',
        q: 'A North American outlet supplies 120 V rms. What is the peak voltage?',
        choices: ['85 V', '120 V', '170 V', '240 V'],
        answer: 2,
        calc: '1.414*120',
        explain: '$V_p = 1.414 \\times 120 \\approx 170$ V. Insulation and components must withstand the peak, not just the rms value.',
      },
      {
        type: 'numeric',
        q: 'A sine wave measures 7.07 V rms. What is its peak-to-peak value?',
        answer: 20,
        unit: 'V',
        calc: [{ expr: '1.414*7.07', label: 'Peak $V_p$' }, { expr: '2*Ans', label: 'Peak-to-peak $V_{pp} = 2V_p$' }],
        explain: '$V_p = 1.414 \\times 7.07 = 10$ V, and $V_{pp} = 2V_p = 20$ V.',
      },
      {
        type: 'tf',
        q: 'The average value of a sine wave taken over one complete cycle is zero.',
        answer: true,
        explain: 'The positive and negative half-cycles are identical in size and opposite in sign, so they cancel. The 0.637 $V_p$ average applies to one half-cycle only.',
      },
      {
        type: 'order',
        q: 'A generator has $V_p = 100$ V. Put these angles in order of their instantaneous voltage, from **most positive** to **most negative**.',
        items: ['90°', '45°', '180°', '225°', '270°'],
        explain: '$v = 100\\text{sin}\\,\\theta$ gives 100 V, 70.7 V, 0 V, −70.7 V and −100 V.',
      },
      {
        type: 'match',
        q: 'Match each quantity with what it describes.',
        pairs: [
          ['Period $T$', 'seconds per cycle'],
          ['Frequency $f$', 'cycles per second (Hz)'],
          ['Angular frequency $\\omega$', 'radians per second'],
          ['Peak-to-peak value', 'from the negative peak to the positive peak'],
        ],
        explain: '$T = 1/f$ and $\\omega = 2\\pi f$. The peak-to-peak value is twice the peak value for a sine wave.',
      },
      {
        type: 'mcq',
        q: 'Wave A is $v_A = 10\\text{sin}(\\omega t)$ and wave B is $v_B = 10\\text{sin}(\\omega t + 30°)$. Which statement is correct?',
        choices: ['B leads A by 30°', 'B lags A by 30°', 'They are in phase', 'B has a higher frequency'],
        answer: 0,
        explain: 'B is 30° further along its cycle at every instant, so it reaches each peak 30° earlier: **B leads A by 30°**. Both have the same $\\omega$, so the same frequency.',
      },
      {
        type: 'multi',
        q: 'Which statements about a square wave are true? Select all that apply.',
        choices: [
          'It contains odd harmonics of its fundamental frequency',
          'Its rms value equals 0.707 times its peak value',
          'Sharper edges need more high-frequency harmonics',
          'It has a period and a frequency, just like a sine wave',
        ],
        answer: [0, 2, 3],
        explain: 'A symmetrical square wave is a fundamental plus odd harmonics (3f, 5f, …); sharp corners need many of them. The 0.707 factor is only for sine waves — a square wave’s rms value equals its peak.',
      },
      { type: 'gen', exercise: 'ac-peak-rms' },
      { type: 'gen', exercise: 'ac-instantaneous' },
      {
        type: 'numeric',
        q: 'Two 1 kHz sine waves are 90° out of phase. How much earlier does the leading wave reach each peak?',
        answer: 0.00025,
        unit: 's',
        calc: [{ expr: '1/1e3', label: 'Period $T = 1/f$ (s)', unit: 's' }, { expr: '90/360*Ans', label: '$\\Delta t = \\frac{\\phi}{360°}\\,T$' }],
        explain: '$T = 1/1000 = 1$ ms, and 90° is a quarter of a cycle: $\\Delta t = \\frac{90°}{360°} \\times 1\\text{ ms} = 0.25$ ms = **250 µs**.',
      },
    ],
  });
})();
