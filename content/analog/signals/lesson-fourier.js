/* Lesson: Harmonics and Fourier series (Analog → AC circuits, Stage 8). */
(function () {
  'use strict';
  const K = EL.signalsKit;
  const S = K.svg;
  const C = S.c;

  // Square, triangle and sawtooth with their spectra (harmonics 1–9, heights relative to the fundamental).
  function spectraSvg() {
    let b = '';
    const cols = [
      { kind: 'square', wave: 'square', title: 'Square', sub: 'odd harmonics, 1/n' },
      { kind: 'triangle', wave: 'triangle', title: 'Triangle', sub: 'odd harmonics, 1/n²' },
      { kind: 'saw', wave: 'sawtooth', title: 'Sawtooth', sub: 'every harmonic, 1/n' },
    ];
    cols.forEach((c, i) => {
      const x0 = 22 + i * 212;
      const a1 = K.harmAmp(c.wave, 1);
      const amps = [];
      for (let n = 1; n <= 9; n++) amps.push(K.harmAmp(c.wave, n) / a1);
      b += S.t(x0 + 90, 22, c.title, { size: 13, weight: 700 });
      b += S.L(x0, 66, x0 + 180, 66, { color: C.muted, w: 1, dash: '3 4' });
      b += S.wave(x0, 66, 180, 26, c.kind, { periods: 2, color: C.analog });
      b += S.spectrum(x0, 196, 180, 82, amps, { color: C.accent });
      b += S.t(x0 + 90, 228, c.sub, { size: 11.5, color: C.muted, weight: 500 });
    });
    b += S.t(22, 106, 'amplitude', { anchor: 'start', size: 10.5, color: C.muted, weight: 500 });
    b += S.t(658, 222, 'harmonic n', { anchor: 'end', size: 10.5, color: C.muted, weight: 500 });
    return S.svg(660, 238, b, 'Three waves and their spectra. Square: only odd harmonics, falling as one over n. Triangle: only odd harmonics, falling as one over n squared, so it is very close to a sine. Sawtooth: every harmonic, falling as one over n');
  }

  // Current drawn by a rectifier with a smoothing capacitor: short pulses at the voltage peaks, and their odd-harmonic spectrum.
  function lineCurrentSvg() {
    let b = '';
    const x0 = 30, w = 300, yc = 96, A = 52;
    // the current pulse: cos² shape, 0.15 of a cycle wide (2.5 ms of the 16.7 ms cycle at 60 Hz), centered on each peak, alternating sign
    const pulse = (ph) => {
      const d = 0.15;
      const k = ph < 0.5 ? 1 : -1;
      const c = ph < 0.5 ? 0.25 : 0.75;
      const u = (ph - c) / d;
      return Math.abs(u) < 0.5 ? k * Math.cos(Math.PI * u) ** 2 : 0;
    };
    let dv = '', di = '';
    for (let i = 0; i <= 300; i++) {
      const ph = (i / 300) * 2;
      const x = x0 + (i / 300) * w;
      dv += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + (yc - Math.sin(2 * Math.PI * ph) * A * 0.62).toFixed(1);
      di += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + (yc - pulse(ph - Math.floor(ph)) * A).toFixed(1);
    }
    b += S.L(x0, yc, x0 + w, yc, { color: C.muted, w: 1, dash: '3 4' });
    b += S.path(dv, { color: C.muted, w: 1.8, dash: '6 4' }) + S.path(di, { color: C.analog, w: 2.4 });
    b += S.t(x0 + 4, 30, 'line voltage (dashed) and the current drawn', { anchor: 'start', size: 11.5, color: C.muted, weight: 500 });
    b += S.t(x0 + w / 2, 176, 'two cycles, 33.3 ms', { size: 11, color: C.muted, weight: 500 });
    // its spectrum, computed numerically
    const N = 2000, amps = [];
    for (let n = 1; n <= 13; n++) {
      let sa = 0, sb = 0;
      for (let k = 0; k < N; k++) {
        const ph = k / N, v = pulse(ph);
        sa += v * Math.cos(2 * Math.PI * n * ph);
        sb += v * Math.sin(2 * Math.PI * n * ph);
      }
      amps.push(Math.hypot(sa, sb));
    }
    const a1 = amps[0];
    const sx = 380, sw = 260, sy = 150;
    b += S.spectrum(sx, sy, sw, 110, amps.map((a) => a / a1), { color: C.analog });
    b += S.t(sx + sw / 2, 30, 'its harmonics (60 Hz fundamental)', { size: 11.5, color: C.muted, weight: 500 });
    b += S.t(sx + sw / 2, 182, 'harmonic n: 3 = 180 Hz, 5 = 300 Hz, …', { size: 11, color: C.muted, weight: 500 });
    return S.svg(660, 192, b, 'Left: the current drawn by a rectifier with a smoothing capacitor flows only in short pulses near the peaks of the line voltage. Right: its spectrum contains only odd harmonics, and the third, fifth and seventh are nearly as large as the fundamental');
  }

  EL.lesson({
    id: 'fourier-harmonics',
    subcategory: 'ac-circuits',
    title: 'Harmonics and Fourier series',
    summary: 'Every repeating wave is a sum of sines at whole-number multiples of its frequency. Build square, triangle, sawtooth and pulse waves from their harmonics, find RMS values and THD, see why filters round corners and what rectifiers do to the AC power line.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Describe a periodic wave as a fundamental plus harmonics, and read and sketch its spectrum',
      'Give the harmonic amplitudes of square, triangle, sawtooth and pulse waves, and predict which harmonics are missing',
      'Work out the RMS value and the total harmonic distortion of a wave from its harmonics',
      'Explain how a low-pass filter rounds a square wave, and use rise time ≈ 0.35/bandwidth',
      'Explain where power-line harmonics come from and what the spectrum of a single pulse looks like',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 2, Theory (2.35 Circuits with Periodic Nonsinusoidal Sources, 2.35.1 Fourier Series; 2.36 Nonperiodic Sources)' },
      { book: 'floyd', where: 'Chapter 8, Introduction to Alternating Current and Voltage (section 8-8 Nonsinusoidal Waveforms)' },
      { book: 'grob', where: 'Chapter 15, Alternating Voltage and Current (15-12 Nonsinusoidal AC Waveforms, 15-13 Harmonic Frequencies)' },
    ],
    tags: ['harmonics', 'Fourier series', 'spectrum', 'square wave', 'THD', 'rise time', 'Gibbs phenomenon'],
    blocks: [
      { type: 'text', md:
        'Play the same note on a flute and on a violin. Both repeat at the same rate — the same pitch — yet nobody would mistake one for the other. The difference is in the **shape** of the wave, and a shape can be described another way: as a set of pure sine waves at 1, 2, 3, 4… times the note’s frequency, each with its own size. The flute’s set is mostly the first one; the violin’s has strong higher members. Your ear is, in effect, listening to that list.\n\n' +
        'The French mathematician Joseph Fourier showed that **every** repeating wave can be built this way. That idea runs through electronics: it explains why square waves ring and radiate, why filters round them off, why a scope needs more bandwidth than the signal’s frequency, and why the line voltage in an office full of computers is no longer a clean sine.' },

      { type: 'text', md:
        '## Fundamental and harmonics\n\n' +
        'A wave that repeats every $T$ seconds has a [[fundamental]] frequency $f_0 = 1/T$. Its [[harmonic|harmonics]] are sine waves at whole-number multiples: the 2nd harmonic at $2f_0$, the 3rd at $3f_0$, and so on (the fundamental is the 1st). A [[Fourier series]] lists how much of each the wave contains:' },
      { type: 'formula', tex: 'v(t) = V_0 + \\sum_{n=1}^{\\infty} V_n \\sin(n\\omega_0 t + \\phi_n) \\qquad \\omega_0 = 2\\pi f_0 = \\frac{2\\pi}{T}', where: [
        ['V_0', 'DC component: the average value of the wave'],
        ['V_n', 'peak amplitude of the $n$th harmonic'],
        ['\\phi_n', 'phase of the $n$th harmonic'],
        ['f_0', 'fundamental frequency, the wave’s own repetition rate'],
      ] },
      { type: 'callout', kind: 'note', title: 'Harmonics and overtones', md: 'Musicians count **overtones** from the first note *above* the fundamental, so the first overtone is the 2nd harmonic. Some books mix the two counts. In electronics the fundamental is always the 1st harmonic, and the 3rd harmonic of 1 kHz is 3 kHz.' },
      { type: 'text', md:
        'Plotting the amplitudes $V_n$ against frequency gives the wave’s [[spectrum]] — a row of lines at $f_0$, $2f_0$, $3f_0$, …. An oscilloscope shows a signal in the *time domain*; its spectrum is the same signal in the *frequency domain*. The common waves have simple spectra worth knowing by heart:' },
      { type: 'table', head: ['Wave (peak $A$)', 'Harmonics present', 'Amplitude of harmonic $n$', 'Fundamental’s share of the power'], rows: [
        ['Sine', 'only the 1st', '$A$', '100 %'],
        ['Square, ±A', 'odd only', '$\\dfrac{4A}{n\\pi}$', '81 %'],
        ['Triangle, ±A', 'odd only, alternating in sign', '$\\dfrac{8A}{\\pi^2 n^2}$', '98.6 %'],
        ['Sawtooth, ±A', 'all', '$\\dfrac{2A}{n\\pi}$', '61 %'],
        ['Pulse train, 0 to A, duty $D$', 'all, except where $nD$ is a whole number; DC $= AD$', '$\\dfrac{2A}{n\\pi}\\,|\\sin(n\\pi D)|$', 'depends on $D$'],
      ] },
      { type: 'figure', svg: spectraSvg(), caption: 'Waves and their spectra (harmonics 1 to 9, heights relative to the fundamental). The triangle’s harmonics shrink as $1/n^2$, so it is almost a sine; the corners and jumps of the square and the sawtooth need harmonics that shrink only as $1/n$.' },
      { type: 'text', md:
        'Two rules of thumb fall out of the table. **Symmetry decides which harmonics appear**: a wave whose second half is an upside-down copy of its first half (square, triangle, sine) has no even harmonics. And **sharpness decides how fast they fade**: a jump needs harmonics falling as $1/n$; a corner without a jump (the triangle) only $1/n^2$; a smooth wave, faster still. Try building them below.' },
      { type: 'sim', id: 'fourier-synthesis', params: { wave: 'square', N: 5, duty: 0.25 }, caption: 'Adding harmonics. The phasors spin at $f_0$, $3f_0$, $5f_0$… and add tip to tail; their sum traces the wave. Raise N: the square gets squarer, but the overshoot at each jump does not shrink — it only gets narrower.' },
      { type: 'example', title: 'The harmonics of a clock signal', problem: 'A 1 kHz square wave swings between +10 V and −10 V. Find the frequencies and amplitudes of its first three harmonics that are not zero.', steps: [
        'A square wave has only odd harmonics, so they are at **1 kHz, 3 kHz and 5 kHz**.',
        'Fundamental: $V_1 = 4A/\\pi = 4 \\times 10/\\pi =$ **12.73 V** peak — larger than the square wave itself, which the other harmonics trim back.',
        '3rd: $V_3 = V_1/3 =$ **4.24 V**; 5th: $V_5 = V_1/5 =$ **2.55 V**.',
      ] },
      { type: 'keys', title: 'Amplitude of the 3rd harmonic of a ±10 V square wave', calc: '4*10/(3*pi)', unit: 'V', caption: 'The same keys with 5 or 7 in place of 3 give the 5th and 7th harmonics.' },
      { type: 'check', question: { type: 'numeric', q: 'A square wave switches between +5 V and −5 V. What is the peak amplitude of its 5th harmonic?', answer: 1.273, unit: 'V', tolerance: 0.02, calc: '4*5/(5*pi)', hint: '$V_n = 4A/(n\\pi)$ for odd $n$.', explain: '$V_5 = 4 \\times 5/(5\\pi) = 4/\\pi = 1.27$ V.' } },

      { type: 'text', md:
        '### Pulse trains: the duty cycle decides\n\n' +
        'A pulse train that is high for a fraction $D$ of each period has a DC level $AD$, and a harmonic $n$ vanishes whenever $nD$ is a whole number — when a whole number of that harmonic’s cycles fits exactly in the pulse. At 50 % duty that removes every even harmonic (it is a square wave sitting on DC). At 25 % it removes the 4th, 8th, 12th…; at 10 % the 10th, 20th…. Narrow pulses spread their energy over many harmonics of nearly equal size, which is why short pulses are hard to filter and good at causing interference.' },
      { type: 'text', md:
        '### The Gibbs overshoot\n\n' +
        'Cut a square wave’s series off after any number of harmonics and the sum overshoots each jump by about **9 % of the jump** (18 % of $A$ for a ±$A$ square), then rings. Adding more harmonics squeezes the ringing closer to the edge but never makes it smaller. This is the [[Gibbs phenomenon]], and you will see it on real circuits: any system that passes a square wave’s harmonics evenly up to a sharp cut-off — a steep filter, a band-limited channel — rings at its edges in the same way.' },

      { type: 'text', md:
        '## RMS and total harmonic distortion\n\n' +
        'Harmonics at different frequencies do not interfere with each other’s heating, so their **powers add**. The RMS value of a wave is the root of the sum of the squares of its parts:' },
      { type: 'formula', tex: 'V_{\\text{rms}} = \\sqrt{V_0^2 + V_{1,\\text{rms}}^2 + V_{2,\\text{rms}}^2 + \\cdots} \\qquad \\text{THD} = \\frac{\\sqrt{V_2^2 + V_3^2 + V_4^2 + \\cdots}}{V_1}', where: [
        ['V_0', 'DC component'],
        ['V_{n,\\text{rms}}', 'RMS value of harmonic $n$, $V_n/\\sqrt 2$ for a sine of peak $V_n$'],
        ['\\text{THD}', 'total harmonic distortion: the harmonics’ combined size as a fraction of the fundamental (use all RMS or all peak values)'],
      ] },
      { type: 'text', md:
        'A ±$A$ square wave has an RMS value of exactly $A$ (it is always at $\\pm A$). Its fundamental alone has an RMS value of $4A/(\\pi\\sqrt2) = 0.900A$, so the fundamental carries $0.900^2 = 81\\,\\%$ of the power and the infinite tail of harmonics carries the other 19 %.\n\n' +
        '[[total harmonic distortion|Total harmonic distortion]] measures how far a wave is from a pure sine. It is how amplifier and power-supply quality is quoted: a good audio amplifier has a THD below 0.1 %, a clipped one several percent, and a square wave 48 %. It is often given in decibels as well: 1 % is −40 dB. The [power amplifier lesson](#lesson-power-amplifiers) shows where it comes from.' },
      { type: 'example', title: 'THD from a spectrum analyzer', problem: 'An amplifier is driven with a pure 1 kHz sine. A spectrum analyzer shows 2.00 V rms at 1 kHz, 12 mV at 2 kHz, 40 mV at 3 kHz and 15 mV at 5 kHz. Find the THD and the total RMS output.', steps: [
        'Harmonics combined: $\\sqrt{0.012^2 + 0.040^2 + 0.015^2} = \\sqrt{0.001969} = 44.4$ mV.',
        '$\\text{THD} = 44.4\\ \\text{mV}/2.00\\ \\text{V} =$ **2.2 %**, or $20\\log(0.0222) = -33$ dB.',
        'Total RMS: $\\sqrt{2.00^2 + 0.001969} = 2.0005$ V. The harmonics are clearly audible yet change a meter reading by only 0.02 % — THD needs a spectrum analyzer or a distortion meter, not a voltmeter.',
      ] },

      { type: 'text', md:
        '## Filters round the corners\n\n' +
        'Pass a square wave through a filter and each harmonic is treated separately: it comes out multiplied by the filter’s gain at **its** frequency, and shifted by the filter’s phase there. A [[low-pass filter]] ([the RC filter](#lesson-passive-filters)) passes the fundamental and cuts the high harmonics that make the sharp edges, so the corners come out rounded. When the cut-off is well above $f_0$ the wave keeps its shape with softened edges. When it is near $f_0$ the edges turn into slow exponential curves that only just reach the top and bottom. When it is well below $f_0$ the harmonics are cut far more than the fundamental, and the output shrinks to a small triangle that is close to a sine. Watch both views together below.' },
      { type: 'sim', id: 'square-rc-spectrum', params: { f0: 2000, R: 1000, C: 10e-9 }, caption: 'A square wave through an RC low-pass filter, in time and in frequency. Each harmonic is scaled by the filter’s curve. Here $f_c$ is 15.9 kHz, eight times $f_0$, so only the edges soften. Switch C to 1 µF ($f_c$ = 159 Hz, far below $f_0$) and the output shrinks to a small triangle: the filter now acts as an integrator, and the fundamental dominates what is left.' },
      { type: 'text', md:
        'The edge speed and the bandwidth are two views of the same thing. An RC filter’s output rises from 10 % to 90 % in $2.2RC$, and its cut-off frequency is $f_c = 1/(2\\pi RC)$; eliminating $RC$ gives a rule used across electronics:' },
      { type: 'formula', tex: 't_r \\approx \\frac{0.35}{f_{\\text{BW}}}', where: [
        ['t_r', '10–90 % rise time of a step through the system'],
        ['f_{\\text{BW}}', 'the system’s −3 dB bandwidth (exact for a first-order low-pass, close for most scopes and amplifiers)'],
      ] },
      { type: 'example', title: 'Can this scope see that edge?', problem: 'A 1 MHz logic signal has edges that rise in 5 ns. (a) What bandwidth does its spectrum extend to? (b) A 100 MHz oscilloscope has its own rise time; what rise time will it display?', steps: [
        '(a) $f_{\\text{BW}} \\approx 0.35/5\\ \\text{ns} =$ **70 MHz** — seventy times the clock frequency. It is the edges, not the clock rate, that set the bandwidth needed.',
        '(b) The scope’s rise time is $0.35/100\\ \\text{MHz} = 3.5$ ns. Rise times through a chain combine roughly as the root of the sum of squares: $\\sqrt{5^2 + 3.5^2} =$ **6.1 ns**, so the scope makes the edge look about 20 % slower than it is. The [oscilloscope lesson](#lesson-oscilloscope) covers choosing a scope; a common rule is a bandwidth three to five times the signal’s.',
      ] },
      { type: 'check', question: { type: 'numeric', q: 'A square wave is passed through an RC low-pass filter with a cut-off frequency of 10 kHz. What is the 10–90 % rise time of the output edges?', answer: 35, unit: 'µs', tolerance: 0.03, calc: [{ expr: '0.35/10e3', label: '$t_r = 0.35/f_c$', unit: 's' }], hint: 'Use $t_r \\approx 0.35/f_{BW}$.', explain: '$t_r = 0.35/10\\ \\text{kHz} = 35\\ \\mu\\text{s}$ (the same as $2.2RC$ with $RC = 15.9\\ \\mu\\text{s}$).' } },

      { type: 'text', md:
        '## Harmonics on the power line\n\n' +
        'The line voltage from a wall outlet starts as a good sine, but many loads do not draw a sinusoidal current. A [[rectifier]] with a smoothing capacitor — the input of most electronic equipment ([rectifiers](#lesson-rectifiers)) — only conducts when the line voltage rises above the capacitor’s voltage, near each peak. The current arrives in short, tall pulses, which are rich in odd harmonics: 180 Hz, 300 Hz, 420 Hz… on a 60 Hz supply.' },
      { type: 'figure', svg: lineCurrentSvg(), caption: 'A capacitor-input rectifier draws current in pulses about 2.5 ms wide (of a 16.7 ms cycle) at the voltage peaks. The pulses are half-wave symmetric, so only odd harmonics appear — and here the 3rd is nearly 90 % of the fundamental, the 5th 70 % and the 7th almost half.' },
      { type: 'text', md:
        'These harmonic currents do no useful work but still heat cables and transformers, and they distort the voltage for everyone else on the circuit (the flattened tops of the line-voltage wave in an office are their signature). In a three-phase building the 3rd harmonics of the three phases are **in step**, so instead of canceling in the shared neutral wire they add: the neutral can carry more current than any phase. That is why standards limit the harmonic currents equipment may draw, and why larger power supplies include **power-factor correction**, a switch-mode stage that makes the input current follow the voltage as a sine.' },
      { type: 'callout', kind: 'safety', title: 'Harmonics are a design matter, not a DIY one', md: 'Overheated neutral conductors and transformers in buildings with many electronic loads are a real fire hazard. Measuring or curing them means working on energized electrical panels with special instruments: that is for qualified electricians and engineers. On the bench, look at power-line harmonics only through an isolated, purpose-made adapter or a current clamp, never by connecting a scope to the AC line.' },

      { type: 'text', md:
        '## Signals that do not repeat\n\n' +
        'A single pulse has no period, so it has no fundamental and no separate harmonics. Its spectrum is **continuous**: a smooth spread of frequencies instead of a row of lines (it is the limit of a pulse train whose period grows without end, so the lines crowd together). The rule of thumb is that a pulse of width $\\tau$ spreads its energy up to about $1/\\tau$, and the sharper its edges the further its spectrum reaches. A switch closing in a nanosecond splashes energy across hundreds of megahertz — the source of a lot of radio interference.\n\n' +
        'A **spectrum analyzer** displays a signal’s spectrum directly: amplitude, usually in dB, against frequency. Most digital oscilloscopes can do the same with an **FFT** (fast Fourier transform) of the samples they capture, which makes harmonics, hum and interference easy to spot even when they are invisible on the time trace.' },
      { type: 'text', md: '## Build it yourself\n\nThe RC low-pass filter is ready in the **analog circuit builder**. It starts with a sine from the generator; a sine has only one harmonic, so the filter can only shrink and delay it. Give it a square wave and the filter has a whole row of harmonics to treat differently.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'rc-low-pass', height: 400 }, title: 'Round off a square wave',
        caption: 'Select the generator V1 and change its waveform to **square**. With 1 kΩ and 100 nF the cut-off is 1.59 kHz, so at 1 kHz the output is a row of exponential curves that only just reach the top and bottom (1.97 V peak to peak). Raise the frequency to 5 kHz and it shrinks to a triangle-like wave of about 0.93 V peak to peak; lower it to 200 Hz and only the corners are rounded.' },
      { type: 'keypoints', items: [
        'Any periodic wave is a DC level plus a fundamental at $f_0 = 1/T$ plus harmonics at $nf_0$; the list of their sizes is the spectrum.',
        'Square: odd harmonics, $4A/(n\\pi)$. Triangle: odd, $8A/(\\pi^2n^2)$. Sawtooth: all, $2A/(n\\pi)$. Pulse train: harmonic $n$ vanishes when $nD$ is a whole number.',
        'Jumps need harmonics falling as $1/n$; a truncated series overshoots each jump by about 9 % (Gibbs), however many terms are used.',
        'Powers add: $V_{\\text{rms}} = \\sqrt{V_0^2 + \\sum V_{n,\\text{rms}}^2}$. THD $= \\sqrt{V_2^2 + V_3^2 + \\cdots}/V_1$.',
        'A filter scales each harmonic by its gain at that frequency; low-pass filters round edges. Rise time $t_r \\approx 0.35/f_{\\text{BW}}$.',
        'Rectifier loads draw pulses of current, rich in odd harmonics of the line frequency; a single pulse has a continuous spectrum about $1/\\tau$ wide.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'A 2 kHz square wave is fed into a narrow band-pass filter tuned to 4 kHz. What comes out?', choices: [
        'Almost nothing: a square wave has no 2nd harmonic',
        'A 4 kHz sine half the size of the fundamental',
        'A 4 kHz square wave',
        'A 2 kHz sine',
      ], answer: 0, explain: 'A square wave has only odd harmonics: 2, 6, 10 kHz… There is nothing at 4 kHz for the filter to pass. Tune it to 6 kHz and a sine one third the size of the fundamental appears.' },
      { type: 'numeric', q: 'A square wave switching between +3 V and −3 V runs at 500 Hz. What is the peak amplitude of its component at 1.5 kHz?', answer: 1.273, unit: 'V', tolerance: 0.02, calc: '4*3/(3*pi)', explain: '1.5 kHz is the 3rd harmonic: $V_3 = 4A/(3\\pi) = 4 \\times 3/(3\\pi) = 1.27$ V.' },
      { type: 'multi', q: 'A pulse train has a duty cycle of 20 %. Which harmonics are missing from its spectrum? (Select all.)', choices: ['2nd', '4th', '5th', '10th', '15th'], answer: [2, 3, 4], explain: 'Harmonic $n$ vanishes when $nD$ is a whole number: $n \\times 0.2$ is whole for $n$ = 5, 10, 15, …. The 2nd and 4th are present.' },
      { type: 'numeric', q: 'A wave contains a 6 V rms fundamental and harmonics of 1.2 V, 0.9 V and 0.4 V rms. What is its total harmonic distortion?', answer: 25.87, unit: '%', tolerance: 0.02, calc: [{ expr: 'sqrt(1.2^2+0.9^2+0.4^2)', label: 'harmonics combined', unit: 'V' }, { expr: 'Ans/6*100', label: 'THD' }], explain: 'Harmonics: $\\sqrt{1.2^2 + 0.9^2 + 0.4^2} = \\sqrt{2.41} = 1.552$ V. THD $= 1.552/6 = 0.259$, or **25.9 %** — a badly distorted wave.' },
      { type: 'numeric', q: 'A signal has a DC level of 2 V and an AC part that is a 3 V rms sine. What is its total RMS value?', answer: 3.606, unit: 'V', tolerance: 0.02, calc: 'sqrt(2^2+3^2)', explain: 'DC and AC powers add: $\\sqrt{2^2 + 3^2} = \\sqrt{13} = 3.61$ V rms.' },
      { type: 'tf', q: 'Adding more harmonics to a truncated square-wave series makes the overshoot at each jump smaller and smaller, until it disappears.', answer: false, explain: 'The overshoot stays at about 9 % of the jump (the Gibbs phenomenon); more harmonics only make it narrower and push it closer to the edge.' },
      { type: 'numeric', q: 'An amplifier has a −3 dB bandwidth of 2 MHz. Roughly what is the 10–90 % rise time of its output for a fast input step?', answer: 175, unit: 'ns', tolerance: 0.03, calc: [{ expr: '0.35/2e6', unit: 's' }], explain: '$t_r \\approx 0.35/f_{BW} = 0.35/2\\ \\text{MHz} = 175$ ns.' },
      { type: 'mcq', q: 'Why does a triangle wave look and sound much closer to a sine than a square wave does?', choices: [
        'Its harmonics fall as 1/n², so they are tiny compared with the fundamental',
        'It has no harmonics at all',
        'It has only even harmonics, which the ear ignores',
        'Its fundamental is twice as large as a square wave’s',
      ], answer: 0, explain: 'The triangle has no jumps, only corners, so its harmonics fall as $1/n^2$: the 3rd is 1/9 of the fundamental, the 5th 1/25. Its fundamental carries 98.6 % of the power, against 81 % for a square wave.' },
      { type: 'order', q: 'A square wave passes through an RC low-pass filter whose cut-off is lowered step by step. Put the output shapes in order, starting with the highest cut-off.', items: [
        'A square wave with slightly softened edges',
        'Exponential rises and falls that just reach the top and bottom',
        'A triangle-like wave that never reaches the top or bottom',
        'A very small triangle, a few percent of the input, dominated by its fundamental',
      ], explain: 'Lowering the cut-off removes harmonics from the top down. With most harmonics passed, only the edges soften; then the edges become visible exponentials; then the output never settles and looks like a triangle; finally, with the cut-off far below $f_0$, the filter acts as an integrator: every harmonic is cut in proportion to its frequency, so the square wave’s $1/n$ harmonics become a small triangle’s $1/n^2$ harmonics, and the fundamental dominates.' },
      { type: 'gen', exercise: 'harmonic-amplitude' },
    ],
  });
})();
