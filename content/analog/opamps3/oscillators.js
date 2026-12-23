/* Op-amp circuits III — lesson: Oscillators */
(function () {
  'use strict';
  const F = EL.oa3Figs; // the figures: figs-oscillators.js

  EL.lesson({
    id: 'oscillators',
    subcategory: 'op-amps',
    title: 'Oscillators',
    summary: 'How an amplifier with positive feedback makes its own signal: the Barkhausen criterion, starting from noise and limiting the amplitude, Wien-bridge and RC phase-shift sine-wave oscillators, LC and crystal oscillators, and relaxation oscillators that make square and triangle waves.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'State the Barkhausen criterion and explain how an oscillator starts from noise and how its amplitude is limited',
      'Calculate the frequency and the required gain of Wien-bridge and RC phase-shift oscillators',
      'Recognize Colpitts, Hartley and crystal oscillators and calculate an LC oscillator’s frequency',
      'Explain and calculate the period of an op-amp astable and of a Schmitt-trigger-and-integrator function generator',
      'Describe how a voltage-controlled oscillator and an adjustable duty cycle are obtained',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 19, section 19-4 Oscillators (Wien-bridge, triangular-wave and square-wave relaxation oscillators)' },
      { book: 'terrell', where: 'Chapter 4, Oscillators: 4.1 fundamentals, 4.2 Wien-bridge, 4.3 voltage-controlled oscillators, 4.4 variable duty cycle, 4.5 triangle-wave oscillators' },
      { book: 'kleitz', where: 'Chapter 14, Multivibrators and the 555 Timer (14-3 Astable Multivibrators, 14-7 Astable Operation of the 555 IC Timer, 14-9 Crystal Oscillators)' },
      { book: 'scherz', where: 'Chapter 10, Oscillators and Timers (10.1 RC Relaxation Oscillators, 10.2 The 555 Timer IC, 10.6 Crystal Oscillators)' },
      { book: 'maini', where: 'Chapter 10, Flip-Flops and Related Devices (10.1 Multivibrator, 10.2 Integrated Circuit (IC) Multivibrators)' },
      { book: 'sarkar', where: 'Chapter 4, Timing Circuit (4.2 Multivibrators; 4.3, the 555 Timer)' },
    ],
    tags: ['oscillator', 'positive feedback', 'barkhausen', 'wien bridge', 'phase shift', 'crystal', 'astable', 'relaxation', 'function generator', 'vco'],
    blocks: [
      {
        type: 'text',
        md:
          'Point a microphone at the loudspeaker it feeds and the system howls. Nobody supplied that tone: a little noise went around the loop, came back louder and in step with itself, went around again, and kept growing until the amplifier could give no more. The pitch is whatever frequency the room, microphone and speaker favor.\n\n' +
          'An [[oscillator]] is that accident done on purpose. Take an amplifier, feed part of its output back to its input **in phase** — [[positive feedback]] — through a network that favors one frequency, and it produces a steady signal with no input at all. Every clock, radio transmitter, function generator and switching power supply starts with one.',
      },
      { type: 'figure', svg: F.oscLoop(), caption: 'The oscillator loop. The amplifier multiplies the signal by A, the network by β (usually a loss, β < 1). Around the loop the signal is multiplied by the [[loop gain]] Aβ.' },
      { type: 'text', md: '## The Barkhausen criterion' },
      {
        type: 'text',
        md:
          'Follow a sine wave once around the loop. If it comes back exactly as big as it started and exactly in step, it will go around forever unchanged. That gives two conditions — the [[Barkhausen criterion]]:',
      },
      {
        type: 'formula',
        tex: '|A\\beta| = 1 \\qquad \\phi_{A} + \\phi_{\\beta} = 0 \\text{ or 360°}',
        caption: 'Barkhausen criterion for steady oscillation at one frequency',
        where: [
          ['A\\beta', 'loop gain: amplifier gain times feedback-network gain'],
          ['\\phi_{A}, \\phi_{\\beta}', 'phase shifts of the amplifier and of the network'],
        ],
      },
      {
        type: 'text',
        md:
          'The network is chosen so that the phase condition is met at only **one** frequency; that sets the frequency of oscillation. The gain condition then decides whether anything happens. In practice the loop gain is made **slightly more than 1** at switch-on, so that the tiny random noise present in every circuit grows, cycle by cycle, into a full-size signal. Something must then reduce the loop gain to exactly 1, or the signal would grow until it clips.',
      },
      { type: 'figure', svg: F.loopGain(), caption: 'What the gain condition decides. Below 1 every trip around the loop returns a little less and the oscillation dies; at exactly 1 it neither grows nor shrinks; above 1 it grows from the smallest disturbance until something holds the amplitude, which brings the average loop gain back to 1.' },
      {
        type: 'steps',
        title: 'How an oscillator starts',
        items: [
          { title: 'Switch on', md: 'There is no signal, only noise: tiny random voltages at every frequency.' },
          { title: 'Selection', md: 'Only the noise component at the frequency where the loop phase is 0° comes back in step with itself; everything else is attenuated or cancels.' },
          { title: 'Growth', md: 'With $A\\beta$ a little above 1, that component grows by the same factor each cycle — exponential growth, a straight line on a decibel scale.' },
          { title: 'Limiting', md: 'As the amplitude grows, something lowers the gain: the output hits the supply rails, diodes start to conduct, or an automatic gain control turns the gain down.' },
          { title: 'Steady state', md: 'The average loop gain settles at exactly 1 and the amplitude stays constant.' },
        ],
      },
      {
        type: 'sim',
        id: 'oscillator-startup',
        params: { loopGain: 1.05, limit: 'diodes' },
        caption: 'A Wien-bridge oscillator switched on from noise. Try loop gains of 0.95, 1.00 and 1.10 and watch the lower plot: a falling line, a flat line or a rising line. Then compare clipping, diode limiting and AGC, and invert the feedback to break the phase condition.',
      },
      {
        type: 'table',
        head: ['Amplitude control', 'How it works', 'Result'],
        rows: [
          ['Supply rails (no control)', 'The output clips when it reaches the rails; the average gain drops', 'Works, but the sine wave is badly distorted'],
          ['Back-to-back diodes across part of $R_f$', 'As the output grows the diodes conduct and reduce the amplifier gain', 'Simple; slight distortion; amplitude set by the diode voltage'],
          ['Small lamp or thermistor in the gain network', 'Its resistance changes as it warms with the signal, lowering the gain', 'Very low distortion; the classic audio-oscillator method'],
          ['JFET as a [[voltage-controlled resistor]] (AGC)', 'A rectifier measures the amplitude and the JFET adjusts the gain to hold it', 'Low distortion and a well-defined amplitude'],
        ],
        caption: 'Keeping the loop gain at exactly 1 once the oscillation has started.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'An oscillator’s loop gain drifts down to 0.97 (for example as a component warms up). What happens?',
          choices: ['The frequency rises by 3 %', 'The amplitude falls by 3 % and then stays constant', 'The oscillation dies away', 'Nothing, as long as the phase is still 0°'],
          answer: 2,
          explain: 'Each trip around the loop multiplies the signal by 0.97, so it shrinks steadily to zero. Without automatic amplitude control nothing brings the gain back — this is why oscillators are designed with a little extra gain plus a limiter.',
        },
      },
      { type: 'text', md: '## The Wien-bridge oscillator' },
      {
        type: 'text',
        md:
          'The [[Wien-bridge oscillator]] is the standard op-amp sine-wave oscillator for audio frequencies. Its feedback network is a series RC followed by a parallel RC — a **lead-lag network**. At low frequencies the series capacitor blocks the signal and the output leads; at high frequencies the parallel capacitor shorts it and the output lags. In between, at one frequency, the phase shift is exactly zero and the network passes one third of its input.',
      },
      { type: 'figure', svg: F.wien(), caption: 'Wien-bridge oscillator. The lead-lag network (blue, positive feedback to the + input) sets the frequency; $R_f$ and $R_i$ (negative feedback) set the amplifier gain to 3.' },
      { type: 'figure', svg: F.leadLag(), caption: 'The lead-lag network by itself, computed for equal resistors and equal capacitors. Only at $f_r$ does its output come back in step with its input, and there it passes exactly one third. So the amplifier needs a gain of 3, and the circuit can oscillate at this one frequency only.' },
      {
        type: 'formula',
        tex: 'f_r = \\frac{1}{2\\pi RC} \\qquad \\beta = \\frac{1}{3} \\qquad A_v = 1 + \\frac{R_f}{R_i} = 3',
        caption: 'Wien-bridge oscillator (equal R and equal C in the network)',
        where: [
          ['f_r', 'frequency of oscillation'],
          ['\\beta', 'gain of the lead-lag network at $f_r$ (phase 0°)'],
          ['A_v', 'gain the non-inverting amplifier must supply, so $R_f = 2R_i$'],
        ],
      },
      {
        type: 'example',
        title: 'A 1.6 kHz Wien-bridge oscillator',
        problem: 'A Wien-bridge oscillator uses R = 10 kΩ and C = 10 nF in its network and $R_i$ = 10 kΩ. Find the frequency, the minimum $R_f$, and suggest a practical feedback arrangement.',
        figure: { svg: F.wienGiven(), caption: 'The network and $R_i$ are given; $R_f$ decides whether the circuit oscillates.' },
        solved: { svg: F.wienSolved(), caption: 'A practical version: 22 kΩ of feedback resistance in two parts, with a pair of diodes across one part. Small signals see the full 22 kΩ; large ones turn the diodes on, which lowers the gain until the amplitude holds steady.' },
        steps: [
          '$f_r = 1/(2\\pi \\times 10,000 \\times 10 \\times 10^{-9}) = 1.59$ kHz.',
          'The gain must be 3, so $R_f = 2R_i = 20$ kΩ exactly — but then the oscillation would only just sustain itself and would never grow out of the noise.',
          'Use, say, $R_f$ = 22 kΩ (gain 3.2) so it starts reliably, and put two back-to-back diodes across part of $R_f$. Once the output is a few volts the diodes conduct, the gain falls to 3, and the amplitude settles without hard clipping.',
        ],
        answer: '$f_r$ ≈ 1.59 kHz; $R_f$ at least 20 kΩ — in practice a little more, with diodes (or a lamp or JFET) to limit the amplitude',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A Wien-bridge oscillator has R = 6.8 kΩ and C = 22 nF in both arms of its network. At what frequency does it oscillate?',
          answer: 1064,
          unit: 'Hz',
          tolerance: 0.02,
          calc: '1/(2*pi*6.8e3*22e-9)',
          explain: '$f_r = 1/(2\\pi RC) = 1/(2\\pi \\times 6800 \\times 22 \\times 10^{-9}) = 1.06$ kHz.',
        },
      },
      {
        type: 'reveal',
        title: 'Why exactly one third at zero phase?',
        md: 'Let $Z_s = R + 1/(j\\omega C)$ (series arm) and $Z_p = R \\parallel 1/(j\\omega C)$ (parallel arm). The network gain is $Z_p/(Z_s + Z_p)$. Working it through gives $\\beta = 1/\\left(3 + j(\\omega RC - 1/(\\omega RC))\\right)$. The imaginary part vanishes when $\\omega RC = 1$, i.e. $f = 1/(2\\pi RC)$, and then $\\beta = 1/3$ with no phase shift. On either side the imaginary part grows and the gain falls, which is what makes the network frequency-selective.',
      },
      { type: 'text', md: '## The RC phase-shift oscillator' },
      {
        type: 'text',
        md:
          'An inverting amplifier already shifts the phase by 180°. If a network adds another 180°, the loop phase is 360° and the circuit can oscillate. One RC section can shift the phase by at most 90° (and only at infinite frequency), so the [[phase-shift oscillator]] uses **three** sections, which together give 180° at one frequency. They attenuate heavily there — to 1/29 — so the amplifier needs a gain of 29.',
      },
      { type: 'figure', svg: F.phaseShift(), caption: 'RC phase-shift oscillator. The last resistor of the ladder is also the inverting amplifier’s input resistor, whose end sits at virtual ground. Right: the phase lead of the three sections falls from 270° toward 0° as the frequency rises, and passes through 180° at one frequency only.' },
      {
        type: 'formula',
        tex: 'f_r = \\frac{1}{2\\pi\\sqrt{6}\\,RC} \\qquad \\beta = \\frac{1}{29} \\qquad A_v = \\frac{R_f}{R} = 29',
        caption: 'RC phase-shift oscillator with three equal sections',
        where: [
          ['f_r', 'frequency at which the three sections give exactly 180°'],
          ['A_v', 'magnitude of the inverting amplifier’s gain, so $R_f = 29R$'],
        ],
      },
      {
        type: 'sim',
        id: 'rc-oscillator-bench',
        params: { circuit: 'wien', R: 10000, C: 10e-9, Rf: 22000, diodes: true },
        caption: 'Build either oscillator. Compare the measured frequency with the formula, find the smallest $R_f$ that still oscillates, and switch the diodes off to see the rails take over.',
      },
      { type: 'text', md: '## LC and crystal oscillators' },
      {
        type: 'text',
        md:
          'Above a few hundred kilohertz RC oscillators become awkward, and radio-frequency oscillators use an inductor and capacitor — a [[tank circuit]] that resonates at $f_r = 1/(2\\pi\\sqrt{LC})$. The amplifier (often a single transistor) only has to top up the energy the tank loses each cycle. The circuits differ in how they tap off the feedback:',
      },
      {
        type: 'table',
        head: ['Oscillator', 'Feedback taken from', 'Frequency'],
        rows: [
          ['[[Colpitts oscillator|Colpitts]]', 'A capacitive divider $C_1$, $C_2$ across the coil', '$f_r = \\frac{1}{2\\pi\\sqrt{LC_T}}$, with $C_T = \\frac{C_1C_2}{C_1 + C_2}$'],
          ['[[Hartley oscillator|Hartley]]', 'A tapped coil ($L_1$, $L_2$) with one capacitor', '$f_r = \\frac{1}{2\\pi\\sqrt{L_TC}}$, with $L_T = L_1 + L_2$ (plus mutual inductance)'],
          ['[[Crystal oscillator|Crystal]]', 'A quartz crystal used as the resonant element', 'Fixed by the crystal’s cut: from 32.768 kHz (watches) to tens of MHz'],
        ],
        caption: 'LC oscillators. A quartz crystal behaves like an LC circuit with a Q of tens of thousands or more, so its frequency hardly moves with temperature, supply or load — every microcontroller and radio relies on one.',
      },
      { type: 'figure', svg: F.lcOscillators(), caption: 'The three circuits drawn the same way: an inverting amplifier with a resonant network (blue) from its output back to its input. Colpitts taps the feedback between two capacitors, Hartley between two coils, and the crystal oscillator is a Colpitts whose coil has been replaced by a quartz crystal.' },
      {
        type: 'example',
        title: 'Frequency of a Colpitts oscillator',
        problem: 'A Colpitts oscillator has L = 47 µH, $C_1$ = 1 nF and $C_2$ = 10 nF. Estimate its frequency.',
        figure: { svg: F.colpitts(false), caption: 'The resonant network of the example.' },
        solved: { svg: F.colpitts(true), caption: 'Going around the tank, the current passes through $C_1$ and $C_2$ one after the other, so they count as two capacitors in series: less than the smaller one.' },
        steps: [
          'The two capacitors are in series across the coil: $C_T = (1 \\times 10)/(1 + 10)$ nF = 0.909 nF.',
          '$f_r = 1/(2\\pi\\sqrt{47 \\times 10^{-6} \\times 0.909 \\times 10^{-9}}) = 1/(2\\pi \\times 2.07 \\times 10^{-7}) = 770$ kHz.',
        ],
        answer: 'About 770 kHz',
      },
      { type: 'text', md: '## Relaxation oscillators' },
      {
        type: 'text',
        md:
          'A [[relaxation oscillator]] works quite differently. Instead of a gently selected sine wave, a capacitor charges until a voltage reaches a threshold, a switch flips, and the capacitor heads back the other way — **charge, snap, discharge, snap**. The output is a square wave (and the capacitor voltage a ramp or an exponential). The frequency is set by an RC time and two thresholds, not by a resonance.\n\n' +
          'The op-amp version is an [[astable multivibrator]]: an op-amp [[comparator]] with positive feedback through $R_1$ and $R_2$ (a [Schmitt trigger](#lesson-comparators)) plus an RC network from its output to its − input. The output sits at $+V_{sat}$ while C charges up to the upper threshold $+\\beta V_{sat}$, then snaps to $-V_{sat}$ while C charges down to $-\\beta V_{sat}$, and so on.',
      },
      { type: 'figure', svg: F.astable(), caption: 'Op-amp astable. $R_1$ and $R_2$ set the switching thresholds at $\\pm\\beta V_{sat}$; R and C (blue) set how fast the capacitor gets there.' },
      {
        type: 'formula',
        tex: 'T = 2RC\\ln\\frac{1 + \\beta}{1 - \\beta} \\qquad \\beta = \\frac{R_2}{R_1 + R_2}',
        caption: 'Period of the op-amp astable (symmetrical supply, equal output swings)',
        where: [
          ['T', 'period of the square wave; $f = 1/T$'],
          ['R, C', 'timing resistor and capacitor'],
          ['\\beta', 'feedback fraction that sets the thresholds $\\pm\\beta V_{sat}$'],
        ],
      },
      {
        type: 'text',
        md:
          'Two handy cases: with $R_1 = R_2$ ($\\beta = 0.5$), $T = 2RC\\ln 3 = 2.2RC$; with $R_2 = 0.86R_1$ ($\\beta = 0.462$) the logarithm is almost exactly 1 and $T \\approx 2RC$. The period does not depend on the supply voltage, because both the thresholds and the charging target scale with $V_{sat}$.',
      },
      {
        type: 'example',
        title: 'Period of an astable',
        problem: 'An op-amp astable has R = 10 kΩ, C = 100 nF and $R_1 = R_2$ = 10 kΩ. The output swings to ±13 V. Find the thresholds, the period and the frequency.',
        figure: { svg: F.astableGiven(), caption: 'The astable with the values of the example.' },
        solved: { svg: F.astableSolved(), caption: 'The capacitor voltage heads for the output voltage along an exponential curve, but never arrives: at ±6.5 V the output flips and the capacitor turns around. Each half-period takes 1.10 ms.' },
        steps: [
          '$\\beta = R_2/(R_1 + R_2) = 0.5$, so the thresholds are $\\pm 0.5 \\times 13 = \\pm 6.5$ V.',
          '$T = 2 \\times 10,000 \\times 100 \\times 10^{-9} \\times \\ln 3 = 2 \\times 10^{-3} \\times 1.099 = 2.20$ ms.',
          '$f = 1/T = 455$ Hz.',
        ],
        answer: 'Thresholds ±6.5 V, T ≈ 2.20 ms, f ≈ 455 Hz',
      },
      {
        type: 'text',
        md:
          '**Triangle and square: the function generator.** Replace the RC network with an [integrator](#lesson-integrator-differentiator). The Schmitt trigger’s output is a constant ±$V_{sat}$, so the integrator ramps at a constant rate — a straight line — until the triangle reaches a threshold, the trigger flips and the ramp reverses. With the trigger’s feedback resistor $R_1$ from its own output and $R_2$ from the triangle output, the triangle peaks at $\\pm V_{sat}R_2/R_1$ and:',
      },
      { type: 'figure', svg: F.functionGenerator(), caption: 'The function generator. The square wave from the Schmitt trigger makes the integrator ramp in a straight line; when the triangle reaches $\\pm V_{sat}R_2/R_1$ the trigger flips and the ramp reverses. Two outputs for the price of one loop: a square wave and a triangle wave.' },
      {
        type: 'formula',
        tex: 'f = \\frac{R_1}{4RCR_2} \\qquad V_{tri(p)} = V_{sat}\\frac{R_2}{R_1}',
        caption: 'Schmitt trigger + integrator (triangle and square-wave generator)',
        where: [
          ['R, C', 'integrator resistor and capacitor'],
          ['R_1, R_2', 'Schmitt trigger feedback resistors (from its output, and from the triangle); $R_2 < R_1$'],
          ['V_{tri(p)}', 'peak of the triangle wave'],
        ],
      },
      {
        type: 'sim',
        id: 'relaxation-oscillator',
        params: { mode: 'astable', R: 10000, C: 100e-9, R1: 10000, R2: 10000 },
        caption: 'The capacitor voltage (cyan) bounces between the two thresholds while the output (yellow) flips. Change R, C and the thresholds, then try the function generator and the adjustable-duty version. Make R and C very small and see the op-amp’s slew rate stretch the period.',
      },
      {
        type: 'text',
        md:
          '**Duty cycle and voltage control.** In the astable the capacitor charges and discharges through the same R, so the output is high for half the time. Steer the two currents through two diodes into the two halves of a potentiometer and the charge and discharge times can differ: the [[duty cycle]] (the fraction of the period the output is high) becomes adjustable while the period stays nearly constant. In the function generator, replace the fixed ±$V_{sat}$ drive to the integrator by a current set by a control voltage, and the ramp rate — and with it the frequency — becomes proportional to that voltage. That is a [[voltage-controlled oscillator]] (VCO), the heart of synthesizers, FM transmitters and phase-locked loops.',
      },
      { type: 'figure', svg: F.dutyCycle(), caption: 'Adjustable duty cycle. When the output is high the capacitor charges through $R_a$; when it is low it discharges through $R_b$. Moving the wiper of the potentiometer makes one part larger and the other smaller, so the high and low times change in opposite directions and the period stays the same.' },
      {
        type: 'reveal',
        title: 'The 555 timer',
        md: 'The 555 timer IC packages a relaxation oscillator: two comparators with thresholds at one third and two thirds of the supply, a flip-flop that remembers which way the capacitor is heading, and a transistor that discharges the capacitor. With two resistors $R_A$, $R_B$ and a capacitor it runs as an astable at about $f = 1.44/((R_A + 2R_B)C)$, and with one resistor and a trigger it makes single timed pulses. It works on exactly the charge-to-a-threshold principle of this section. [Multivibrators and the 555 timer](#lesson-multivibrators-555) takes it apart, with a simulator of its insides, the diode trick for duty cycles below 50 % and the control pin that turns it into a VCO.',
      },
      { type: 'figure', svg: F.timer555(), caption: 'The 555 timer as an astable is the same charge-to-a-threshold idea in one chip. The capacitor runs between one third and two thirds of the supply; the output is high while it charges through $R_A + R_B$ and low while it discharges through $R_B$, so the high time is always the longer of the two.' },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Oscillators you did not ask for',
        md: 'Any amplifier with gain can oscillate if some of its output leaks back in phase — through long input and output wires that run side by side, a shared supply line without decoupling, or a capacitive load on an op-amp output. The symptom is a fuzzy trace, a hot amplifier or an output that is never quiet. Keep inputs and outputs apart, decouple every supply pin with 100 nF close to the chip, and isolate capacitive loads with a small series resistor.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Floyd’s section 19-4 covers the Wien-bridge oscillator (including the JFET-stabilized version) and op-amp relaxation oscillators that make triangular and square waves. Terrell’s Chapter 4 adds the voltage-controlled oscillator (4.3), the variable-duty-cycle oscillator (4.4) and triangle-wave generators (4.5).',
      },
      { type: 'text', md: '## Build it yourself\n\nThe circuit builder has the Wien-bridge oscillator of the worked example (R = 10 kΩ, C = 10 nF), with a gain of 1 + 22 kΩ/10 kΩ = 3.2 and, on purpose, no amplitude control.' },
      {
        type: 'sim',
        id: 'analog-builder',
        params: { preset: 'wien-bridge', height: 400 },
        title: 'Wien-bridge oscillator in the circuit builder',
        caption: 'Press **Reset** and watch the sine wave grow from nothing until it clips at about ±13.4 V (27 V peak to peak): the loop gain is 3.2/3, and with nothing to rein it in only the supply limits stop it. The scope reads about 1.55 kHz, a little below the 1.59 kHz of the formula, because the flattened peaks stretch each cycle. Change $R_3$ to 20 kΩ (gain exactly 3) and reset: the start-up disturbance stays a few millivolts high and never grows. With 19 kΩ it dies away. Put $R_3$ back to 22 kΩ and change $R_1$ and $R_2$ to 4.7 kΩ: the frequency roughly doubles, to about 3.3 kHz.',
      },
      {
        type: 'keypoints',
        items: [
          'An oscillator is an amplifier with positive feedback through a frequency-selective network; it needs no input.',
          'Barkhausen: loop gain $|A\\beta| = 1$ and loop phase 0° (360°). Start with $A\\beta$ slightly above 1 so noise grows, then limit the amplitude (rails, diodes, lamp or JFET AGC).',
          'Wien bridge: $f_r = 1/(2\\pi RC)$, network gain 1/3, so the amplifier gain is 3 ($R_f = 2R_i$).',
          'RC phase shift: three sections give 180° at $f_r = 1/(2\\pi\\sqrt{6}RC)$; the inverting amplifier needs a gain of 29.',
          'LC oscillators (Colpitts, Hartley) resonate at $1/(2\\pi\\sqrt{LC})$; crystal oscillators are far more stable.',
          'Relaxation oscillators switch a capacitor between two thresholds: astable $T = 2RC\\ln\\frac{1+\\beta}{1-\\beta}$; Schmitt + integrator gives triangle and square waves at $f = R_1/(4RCR_2)$.',
          'Separate charge and discharge paths give an adjustable duty cycle; a control voltage setting the ramp rate gives a VCO.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which pair of conditions must hold for a circuit to keep oscillating at a steady amplitude?',
        choices: ['Loop gain of 1 and loop phase of 0°', 'Loop gain of 0 and loop phase of 180°', 'Amplifier gain of 1 and network phase of 90°', 'Loop gain much greater than 1 and any phase'],
        answer: 0,
        explain: 'The Barkhausen criterion: the signal must come back the same size ($|A\\beta| = 1$) and in step (total phase 0° or 360°).',
      },
      {
        type: 'numeric',
        q: 'In a Wien-bridge oscillator the gain-setting resistor to ground is $R_i$ = 4.7 kΩ. What is the minimum feedback resistor $R_f$ for oscillation?',
        answer: 9400,
        unit: 'Ω',
        tolerance: 0.02,
        calc: '2*4.7e3',
        explain: 'The amplifier gain must be at least 3: $1 + R_f/R_i = 3$, so $R_f = 2R_i = 9.4$ kΩ. In practice a little more is used, with amplitude limiting.',
      },
      {
        type: 'tf',
        q: 'A three-section RC phase-shift oscillator needs an amplifier gain of about 29 because the network attenuates the signal to 1/29 at the frequency where it shifts the phase by 180°.',
        answer: true,
        explain: 'At $f_r = 1/(2\\pi\\sqrt{6}RC)$ the three equal sections give 180° and a gain of 1/29, so the inverting amplifier must supply 29 to make the loop gain 1.',
      },
      {
        type: 'multi',
        q: 'Which of these are used to hold an oscillator’s loop gain at exactly 1 once it is running?',
        choices: ['Back-to-back diodes across part of the feedback resistor', 'A small lamp or thermistor in the gain network', 'A JFET used as a voltage-controlled resistor', 'Choosing resistors so the gain is exactly 3.000 at switch-on'],
        answer: [0, 1, 2],
        explain: 'Diodes, lamps or thermistors, and JFET gain control all reduce the gain as the amplitude grows. Fixing the gain at exactly 3 from the start does not work: the oscillation would never grow out of the noise, and any drift would kill it or make it clip.',
      },
      {
        type: 'order',
        q: 'Put the stages of an oscillator starting up in order.',
        items: [
          'Power is applied and only random noise is present',
          'The component at the frequency where the loop phase is 0° comes back in step',
          'With loop gain above 1 it grows exponentially, cycle by cycle',
          'A limiter lowers the gain as the amplitude grows',
          'The average loop gain settles at 1 and the amplitude stays constant',
        ],
        explain: 'Noise supplies the seed, the network selects the frequency, the extra loop gain makes it grow, and the limiter brings the loop gain back to exactly 1.',
      },
      {
        type: 'match',
        q: 'Match each oscillator with what sets its frequency.',
        pairs: [
          ['Wien bridge', 'A series RC and a parallel RC network'],
          ['Colpitts', 'A coil with a capacitive divider'],
          ['Hartley', 'A tapped coil and one capacitor'],
          ['Crystal', 'A quartz resonator'],
          ['Op-amp astable', 'An RC time and two Schmitt thresholds'],
        ],
        explain: 'Sine-wave oscillators use a frequency-selective network (RC or LC, or a crystal); a relaxation oscillator’s frequency comes from how long the capacitor takes to travel between the two thresholds.',
      },
      {
        type: 'numeric',
        q: 'An op-amp astable has R = 22 kΩ, C = 47 nF and $R_1 = R_2$. What is its frequency?',
        answer: 440,
        unit: 'Hz',
        tolerance: 0.02,
        calc: [{ expr: '2*22e3*47e-9*ln(3)', label: 'T = 2RC ln 3', eng: false }, { expr: '1/Ans', label: 'f = 1/T' }],
        explain: 'With $\\beta = 0.5$, $T = 2RC\\ln 3 = 2 \\times 22,000 \\times 47 \\times 10^{-9} \\times 1.099 = 2.27$ ms, so $f = 440$ Hz.',
      },
      {
        type: 'text',
        q: 'What general name is given to oscillators that charge a capacitor toward a threshold and then switch, producing square, ramp or triangle waves rather than sine waves?',
        answer: ['relaxation oscillator', 'relaxation oscillators', 'relaxation', 'astable', 'astable multivibrator'],
        explain: 'Relaxation oscillators. The op-amp astable and the Schmitt-plus-integrator function generator are both examples.',
      },
      { type: 'gen', exercise: 'wien-bridge-frequency' },
      { type: 'gen', exercise: 'astable-period' },
    ],
  });
})();
