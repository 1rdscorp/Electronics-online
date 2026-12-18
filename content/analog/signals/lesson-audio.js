/* Lesson: Audio electronics: microphones, speakers and amplifiers (Analog → Amplifiers, Stage 8). */
(function () {
  'use strict';
  const S = EL.signalsKit.svg;
  const C = S.c;

  // (a) Electret microphone with its bias resistor feeding a single-supply non-inverting preamp; (b) the mid-supply reference.
  function preampSvg() {
    let b = '';
    // electret capsule: its FET's drain is fed through the 2.2 kΩ bias resistor
    b += S.rail(70, 28, '+5 V') + S.L(70, 28, 70, 36);
    b += S.res(70, 36, 70, 92) + S.t(84, 68, '2.2 kΩ', { anchor: 'start', size: 11.5 });
    b += S.L(70, 92, 70, 118) + S.dot(70, 100);
    b += S.circ(70, 134, 15, { color: C.ink, fill: 'var(--c-panel)' }) + S.L(55, 119, 55, 149, { color: C.ink, w: 3 });
    b += S.t(47, 128, 'electret', { anchor: 'end', size: 11.5 }) + S.t(47, 142, 'mic', { anchor: 'end', size: 11.5 });
    b += S.L(70, 149, 70, 183) + S.gnd(70, 190);
    // coupling capacitor and bias resistor to the mid-supply V_M
    b += S.cap(70, 100, 136, 100) + S.t(103, 84, '1 µF', { size: 11.5 });
    b += S.dot(136, 100) + S.res(136, 100, 136, 168) + S.t(148, 138, '100 kΩ', { anchor: 'start', size: 11.5 }) + S.L(136, 168, 136, 176) + S.term(136, 179) + S.t(136, 198, 'to V_{M}', { size: 11.5, color: C.accent });
    // op-amp, + on top
    const oa = S.opamp(212, 115, { w: 64, h: 60, flip: true });
    b += oa.svg + S.L(136, 100, oa.inP[0], oa.inP[1]);
    b += S.W([[oa.inM[0], oa.inM[1]], [192, oa.inM[1]], [192, 176]]) + S.dot(192, 176);
    b += S.res(206, 176, 278, 176) + S.L(192, 176, 206, 176) + S.t(242, 162, 'R_{f} 100 kΩ', { size: 11.5 });
    b += S.W([[278, 176], [292, 176], [292, oa.out[1]]]) + S.L(oa.out[0], oa.out[1], 292, oa.out[1]) + S.dot(292, oa.out[1]);
    b += S.res(192, 176, 192, 222) + S.t(206, 203, 'R_{g} 1 kΩ', { anchor: 'start', size: 11.5 });
    b += S.cap(192, 222, 192, 246) + S.t(206, 238, 'C_{g} 47 µF', { anchor: 'start', size: 11.5 }) + S.gnd(192, 258);
    b += S.cap(292, oa.out[1], 352, oa.out[1]) + S.t(322, oa.out[1] - 16, '10 µF', { size: 11.5 }) + S.term(358, oa.out[1]);
    b += S.t(366, oa.out[1] + 4, 'out', { anchor: 'start', size: 12 });
    b += S.t(200, 286, '(a) electret microphone and preamplifier (op-amp on 0 V and +5 V)', { size: 11.5, color: C.muted, weight: 500 });
    // (b) mid-supply reference
    b += S.rail(500, 28, '+5 V') + S.L(500, 28, 500, 36);
    b += S.res(500, 36, 500, 96) + S.t(514, 70, '100 kΩ', { anchor: 'start', size: 11.5 });
    b += S.dot(500, 104) + S.L(500, 96, 500, 112) + S.res(500, 112, 500, 172) + S.t(514, 146, '100 kΩ', { anchor: 'start', size: 11.5 }) + S.L(500, 172, 500, 183) + S.gnd(500, 190);
    b += S.W([[500, 104], [580, 104]]) + S.dot(580, 104) + S.cap(580, 104, 580, 176) + S.t(594, 146, '10 µF', { anchor: 'start', size: 11.5 }) + S.L(580, 176, 580, 183) + S.gnd(580, 190);
    b += S.L(580, 104, 612, 104) + S.term(616, 104) + S.t(612, 90, 'V_{M} = 2.5 V', { anchor: 'end', size: 11.5, color: C.accent });
    b += S.t(540, 286, '(b) mid-supply reference', { size: 11.5, color: C.muted, weight: 500 });
    return S.svg(640, 296, b, 'An electret microphone fed from plus 5 volts through 2.2 kilohms; its signal passes through a 1 microfarad capacitor to the plus input of an op-amp, which is biased to the mid-supply voltage through 100 kilohms. The op-amp has a 100 kilohm feedback resistor and a 1 kilohm resistor in series with 47 microfarads to ground, for a gain of 101. A 10 microfarad capacitor couples the output. Beside it, two 100 kilohm resistors and a 10 microfarad capacitor make the 2.5 volt mid-supply reference');
  }

  // A ground loop: two boxes grounded through their power cords and joined by a shielded cable.
  function groundLoopSvg() {
    let b = '';
    b += S.block(40, 40, 140, 70, 'mixer', 'metal case, grounded', C.ink);
    b += S.block(420, 40, 140, 70, 'power amplifier', 'metal case, grounded', C.ink);
    // the shielded cable: core and shield
    b += S.rect(180, 52, 240, 16, { r: 6, color: C.muted, w: 1.6, fill: 'var(--c-panel)' });
    b += S.L(180, 60, 420, 60, { color: C.analog, w: 2 });
    b += S.t(300, 46, 'shielded cable: signal core + shield', { size: 11.5, color: C.muted, weight: 500 });
    // the ground wires of the power cords, down to the building wiring
    b += S.L(110, 110, 110, 182) + S.L(490, 110, 490, 182);
    b += S.L(110, 182, 490, 182, { w: 2.4 });
    b += S.t(128, 150, 'power cord', { anchor: 'start', size: 11 }) + S.t(472, 150, 'power cord', { anchor: 'end', size: 11 });
    b += S.t(300, 202, 'safety ground in the building wiring', { size: 11.5, color: C.muted, weight: 500 });
    // the loop
    b += S.path('M120 76 L480 76 L480 172 L120 172 Z', { color: C.accent, w: 2, dash: '7 5' });
    [[300, 76, 0], [480, 124, Math.PI / 2], [300, 172, Math.PI], [120, 124, -Math.PI / 2]].forEach(([x, y, a]) => (b += S.head(x + 6 * Math.cos(a), y + 6 * Math.sin(a), a, C.accent, 9)));
    // stray 60 Hz magnetic field threading the loop
    [[220, 112], [300, 112], [380, 112], [260, 144], [340, 144]].forEach(([x, y]) => (b += S.circ(x, y, 6, { color: C.field, w: 1.4 }) + S.L(x - 3.5, y - 3.5, x + 3.5, y + 3.5, { color: C.field, w: 1.4 }) + S.L(x + 3.5, y - 3.5, x - 3.5, y + 3.5, { color: C.field, w: 1.4 })));
    b += S.t(300, 132, 'ground loop', { size: 12.5, weight: 700, color: C.accent });
    return S.svg(600, 212, b, 'A ground loop: a mixer and a power amplifier, each grounded through its power cord, are joined by a shielded cable. The shield, the two cases, the power cords and the building ground wiring form a loop. Stray 60 hertz magnetic field threading the loop, and small currents in the ground wiring, drive hum current around it, and the shield carries part of it into the signal');
  }

  EL.lesson({
    id: 'audio-electronics',
    subcategory: 'amplifiers',
    title: 'Audio electronics: microphones, speakers and amplifiers',
    summary: 'Sound as pressure waves and its levels in dB SPL; how microphones turn it into millivolts and preamplifiers raise them; mixers, loudspeakers, crossovers and power amplifiers; and how to keep hum out.',
    level: 'intermediate',
    minutes: 65,
    objectives: [
      'Describe sound as a pressure wave and work with sound pressure levels, including the inverse-square law',
      'Compare dynamic, condenser, electret and MEMS microphones and use a sensitivity rating to find a microphone’s output',
      'Design a single-supply op-amp preamplifier with AC coupling and mid-supply bias',
      'Predict a loudspeaker’s sound level from its sensitivity, the amplifier power and the distance, and choose first-order crossover parts',
      'Explain where hum comes from, how ground loops form and how to avoid them',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 16, Audio Electronics (16.1 sound, 16.2 microphones, 16.3 microphone specifications, 16.4 audio amplifiers including 16.4.3 digital (class D) amplifiers and 16.4.4 reducing hum, 16.5 preamplifiers, 16.6 mixers, 16.7 impedance matching, 16.8 speakers, 16.9 crossover networks, 16.10 ICs to drive speakers, 16.11 audible-signal devices); Chapter 2, Theory (2.31 Lecture on Decibels)' },
      { book: 'floyd', where: 'Chapter 7, Magnetism and Electromagnetism (section 7-3 Electromagnetic Devices: the speaker)' },
      { book: 'grob', where: 'Chapter 13, Magnetism (13-6 Types of Magnets: the PM loudspeaker); Chapter 26, Filters (26-10 Decibels and Frequency Response Curves)' },
    ],
    tags: ['audio', 'sound pressure level', 'microphone', 'preamplifier', 'mixer', 'loudspeaker', 'crossover', 'hum', 'ground loop'],
    blocks: [
      { type: 'text', md:
        'Every sound system, from a phone call to a stadium concert, is the same chain: a **microphone** turns tiny movements of air into a few millivolts; a **preamplifier** raises them to a working level; **mixers** and **filters** combine and shape them; a **power amplifier** gives them the current to move a **loudspeaker**, which pushes the air again. Each link has its own electronics, and each has a classic way of going wrong — too quiet, too noisy, distorted or humming.' },
      { type: 'text', md:
        '## Sound\n\n' +
        'Sound is a pressure wave: a vibrating surface squeezes the air next to it (a **compression**), then pulls back and leaves it thinner (a **rarefaction**), and the pattern travels outward at about **343 m/s** in air at 20 °C. The wavelength $\\lambda = c/f$ spans a huge range across the audible band of about **20 Hz to 20 kHz**: 17 m at 20 Hz, 17 mm at 20 kHz. That is why one loudspeaker cannot do everything well.\n\n' +
        'The pressure changes are tiny. The quietest sound a young ear can hear at 1 kHz moves the pressure by about **20 µPa** — one part in five billion of atmospheric pressure — and the threshold of pain is over a million times more. A range that wide is measured in decibels, as the [[sound pressure level]]:' },
      { type: 'formula', tex: 'L_p = 20\\log_{10}\\frac{p}{p_0}\\ \\text{dB SPL}, \\qquad p_0 = 20\\ \\mu\\text{Pa}', where: [
        ['L_p', 'sound pressure level, dB SPL'],
        ['p', 'RMS sound pressure, Pa'],
        ['p_0', 'reference pressure, about the threshold of hearing'],
      ] },
      { type: 'table', head: ['Sound', 'Level, dB SPL', 'Pressure'], rows: [
        ['Threshold of hearing (1 kHz)', '0', '20 µPa'],
        ['Quiet bedroom at night', '25–30', '0.4–0.6 mPa'],
        ['Conversation at 1 m', '55–65', '10–35 mPa'],
        ['Busy street', '75–85', '0.1–0.4 Pa'],
        ['Reference level for microphones', '94', '1 Pa'],
        ['Rock concert near the stage', '105–115', '3.6–11 Pa'],
        ['Threshold of pain', '120–130', '20–63 Pa'],
      ] },
      { type: 'text', md:
        'Two rules make level calculations quick. Sound spreading freely from a small source shares its power over a sphere whose area grows as $r^2$, so the pressure falls as $1/r$: **each doubling of distance costs 6 dB**. And because level goes with pressure squared, which goes with power, **doubling the power gains only 3 dB**; ten times the power gains 10 dB, which listeners judge roughly “twice as loud”.' },
      { type: 'formula', tex: 'L_2 = L_1 - 20\\log_{10}\\frac{r_2}{r_1}', where: [
        ['L_1, L_2', 'sound pressure levels at distances $r_1$ and $r_2$ (free field: no reflections)'],
        ['r_1, r_2', 'distances from the source'],
      ] },
      { type: 'keys', title: 'A speaker gives 96 dB SPL at 1 m. What level reaches a listener at 8 m?', calc: '96-20*log(8)', unit: 'dB', caption: 'Three doublings of distance (1 → 2 → 4 → 8 m): 96 − 3 × 6 = 78 dB. Indoors, reflections from the walls make it a few dB louder.' },
      { type: 'callout', kind: 'safety', title: 'Protect your hearing', md: 'Hearing damage is permanent and builds up without pain. Long exposure above about 85 dB(A) — a loud bar, power tools, headphones turned up to cover a noisy train — damages the ear, and the safe time halves for every 3 dB more. Turn the volume down before connecting headphones or a speaker to a test circuit, never put a speaker or earphone driven by an untested amplifier near your ear, and wear protection near loud equipment.' },

      { type: 'text', md:
        '## Microphones\n\n' +
        'A microphone has a light **diaphragm** that the sound pressure pushes back and forth, and some way of turning its movement into a voltage. Four kinds cover almost everything:\n\n' +
        '* A [[dynamic microphone]] fixes a small coil to the diaphragm, inside a magnet’s gap: a loudspeaker run backward. Moving the coil induces a voltage. It is rugged, needs no power and shrugs off loud sounds, but its output is low.\n' +
        '* A [[condenser microphone]] makes the diaphragm one plate of a capacitor. With the capacitor held at a fixed charge by a polarizing voltage, moving the plate changes the voltage. A built-in amplifier is needed, powered with **phantom power** (48 V fed along the microphone cable). Very sensitive with a smooth response: the studio standard.\n' +
        '* An [[electret microphone]] is a condenser microphone whose plate carries a permanent charge, so no polarizing voltage is needed. It contains a JFET buffer that must be powered through a resistor, typically 2.2 kΩ from a 2–10 V supply. Cheap and tiny: the microphone in toys, intercoms and older phones.\n' +
        '* A **MEMS microphone** etches the capacitor into a silicon chip, with the amplifier — and often an analog-to-digital converter — beside it. It is soldered to the board like any chip, and is the microphone in today’s phones and laptops.' },
      { type: 'compare', items: [
        { title: 'Dynamic', md: '* Coil and magnet; no power\n* Typically 1–3 mV/Pa (−60 to −50 dBV)\n* 150–600 Ω\n* Stage vocals, loud instruments' },
        { title: 'Condenser / electret', md: '* Capacitor plate; needs power (phantom or bias resistor)\n* Typically 5–20 mV/Pa (−46 to −34 dBV)\n* Low output impedance after its buffer\n* Studio, measurement, small devices' },
        { title: 'MEMS', md: '* Silicon capacitor with built-in electronics\n* Analog (about −38 dBV) or digital output\n* Tiny, matched, survives reflow soldering\n* Phones, laptops, smart speakers' },
      ] },
      { type: 'text', md:
        'The key specification is the [[microphone sensitivity]]: the output for a pressure of 1 Pa (94 dB SPL), in mV/Pa or in dB relative to 1 V/Pa (dBV). Others are the impedance, the **self-noise** (the sound level that would give the same output as the microphone’s own hiss), the largest level it handles without distortion, and its **polar pattern**: omnidirectional (equal from all sides) or cardioid (mostly from the front, which helps keep loudspeakers from feeding back into it).' },
      { type: 'formula', tex: 'S_{\\text{dBV}} = 20\\log_{10}\\frac{S}{1\\ \\text{V/Pa}} \\qquad v_{out} = S \\times p', where: [
        ['S', 'sensitivity, V/Pa'],
        ['S_{\\text{dBV}}', 'the same sensitivity in dB relative to 1 V/Pa (negative)'],
        ['p', 'RMS sound pressure at the microphone, Pa'],
        ['v_{out}', 'RMS output voltage'],
      ] },
      { type: 'check', question: { type: 'numeric', q: 'A microphone is rated at −46 dBV/Pa. What RMS output does it give for a sound of 94 dB SPL?', answer: 5.012, unit: 'mV', tolerance: 0.02, calc: '10^(-46/20)', hint: '94 dB SPL is 1 Pa, so the output equals the sensitivity in V/Pa.', explain: '$S = 10^{-46/20} = 0.00501$ V/Pa, and 94 dB SPL is 1 Pa, so $v_{out} = 5.0$ mV rms.' } },

      { type: 'text', md:
        '## Preamplifiers and mixers\n\n' +
        'Microphones give millivolts, while mixers and power amplifiers expect a **line level** of a few hundred millivolts (consumer equipment uses about 0.32 V rms, professional about 1.2 V rms). A [[preamplifier]] makes up the difference — 40 to 60 dB of gain — and because everything after it amplifies its noise too, the first stage must be quiet: a low-noise op-amp or transistor, modest resistor values and a clean supply.\n\n' +
        'Battery and USB-powered gadgets have only one supply, so an op-amp cannot swing its output both ways about 0 V. The cure is to lift the signal to the middle: a [[coupling capacitor]] blocks the DC from the microphone, a large resistor biases the op-amp’s input at **mid-supply** $V_M$, and a capacitor in series with $R_g$ makes the gain $1 + R_f/R_g$ for the audio but 1 for DC, so the output also sits at mid-supply. The output capacitor removes that DC again. The gain calculations are those of the [non-inverting amplifier](#lesson-inverting-noninverting).' },
      { type: 'figure', svg: preampSvg(), caption: 'A single-supply microphone preamplifier. The 2.2 kΩ resistor powers the electret’s JFET; three coupling capacitors keep the DC levels apart; the op-amp’s input and output rest at $V_M$ = 2.5 V, so the signal can swing either way.' },
      { type: 'example', title: 'Checking the preamplifier', problem: 'For the circuit above, find (a) the mid-band gain, (b) the low-frequency cut-offs set by the 1 µF input capacitor and by $C_g$, and (c) the bandwidth if the op-amp has a gain–bandwidth product of 1 MHz. A speaker 1 m away produces 70 dB SPL at an electret rated −42 dBV/Pa: what comes out?', steps: [
        '(a) $A_v = 1 + 100\\ \\text{k}/1\\ \\text{k} = 101$, or 40 dB.',
        '(b) Input: $f = 1/(2\\pi \\times 100\\ \\text{k}\\Omega \\times 1\\ \\mu\\text{F}) = 1.6$ Hz. Feedback leg: $f = 1/(2\\pi \\times 1\\ \\text{k}\\Omega \\times 47\\ \\mu\\text{F}) = 3.4$ Hz. Both well below 20 Hz.',
        '(c) $1\\ \\text{MHz}/101 \\approx 10$ kHz: **not enough** for audio. Choose an op-amp of 10 MHz or more, or split the gain over two stages.',
        'Sound: $p = 20\\ \\mu\\text{Pa} \\times 10^{70/20} = 63$ mPa. Microphone: $S = 10^{-42/20} = 7.9$ mV/Pa, so $v = 7.9 \\times 0.063 = 0.50$ mV rms. Preamp output: $101 \\times 0.50 =$ **51 mV rms** — a second stage of about ×6 would reach consumer line level.',
      ] },
      { type: 'text', md:
        'A **mixer** adds several sources with their own volume controls. The classic circuit is the inverting [[summing amplifier]]: each input has its own resistor (and level control) into the op-amp’s virtual-ground input, so the inputs do not affect one another ([summing and difference amplifiers](#lesson-summing-difference)). Tone controls and equalizers are filters in the same feedback paths.' },

      { type: 'text', md:
        '## Loudspeakers\n\n' +
        'Most [[loudspeaker|loudspeakers]] are **moving-coil** drivers. The amplifier’s current flows through a light [[voice coil]] sitting in the radial field of a permanent magnet’s gap; the force $F = BIl$ pushes the coil and the cone glued to it back and forth, and the cone pushes the air. The **surround** and **spider** center the cone and pull it back. Explore one below.' },
      { type: 'sim', id: 'loudspeaker-inside', params: { V: 2.83, f: 200, d: 2 }, caption: 'Inside a moving-coil speaker. 2.83 V into this 8 Ω driver is 1 W, giving 88 dB SPL at 1 m. Move the listener back to hear the inverse-square law; lower the frequency below the 50 Hz resonance and the output falls away however far the cone moves.' },
      { type: 'text', md:
        'Speakers are rated by a **nominal impedance** (4 or 8 Ω; the DC resistance of an 8 Ω driver is about 6–7 Ω, and the impedance rises at the bass resonance and at high frequencies), a **power handling** (what the coil survives) and a **sensitivity**: the SPL at 1 m for 1 W of input. Typical drivers give 85–92 dB SPL/W/m, which means they turn **less than 1 %** of the electrical power into sound; the rest warms the coil. A driver also needs a box or baffle, or the wave from the back of the cone cancels the front at low frequencies.' },
      { type: 'formula', tex: 'L_p = S_{1\\text{W},1\\text{m}} + 10\\log_{10}\\frac{P}{1\\ \\text{W}} - 20\\log_{10}\\frac{r}{1\\ \\text{m}}', where: [
        ['L_p', 'sound pressure level at the listener, dB SPL'],
        ['S_{1\\text{W},1\\text{m}}', 'speaker sensitivity, dB SPL at 1 m for 1 W'],
        ['P', 'electrical power into the speaker, W'],
        ['r', 'distance to the listener, m (free field)'],
      ] },
      { type: 'example', title: 'How big an amplifier?', problem: 'A speaker of sensitivity 89 dB/W/m is driven with 40 W. How loud is it 6 m away? What power would 100 dB SPL at 6 m need?', steps: [
        '$L_p = 89 + 10\\log 40 - 20\\log 6 = 89 + 16.0 - 15.6 =$ **89.5 dB SPL**.',
        'For 100 dB at 6 m the speaker must give $100 + 15.6 = 115.6$ dB at 1 m, so $10\\log P = 115.6 - 89 = 26.6$ and $P = 10^{2.66} \\approx$ **450 W** — more than the speaker would survive. Every extra 3 dB doubles the power; it is far cheaper to buy a more sensitive speaker, add a second one or move closer.',
      ] },
      { type: 'check', question: { type: 'numeric', q: 'A speaker has a sensitivity of 90 dB/W/m. What amplifier power gives 100 dB SPL at 1 m?', answer: 10, unit: 'W', tolerance: 0.02, calc: '10^((100-90)/10)', hint: '$10\\log(P/1\\ \\text{W})$ must supply the extra 10 dB.', explain: '$10\\log P = 100 - 90 = 10$, so $P = 10$ W. Ten times the power for 10 dB.' } },

      { type: 'text', md:
        '### Crossovers\n\n' +
        'A cone large enough to move air at 40 Hz is too heavy to follow 15 kHz, and a small dome that handles 15 kHz would tear itself apart at 40 Hz. Speakers therefore split the band between a **woofer** and a **tweeter** with a [[crossover network]]. The simplest uses one part per driver: an inductor in series with the woofer (its reactance rises with frequency, starving the woofer of treble) and a capacitor in series with the tweeter (blocking bass, which also protects it). Each part’s reactance equals the driver’s resistance at the crossover frequency $f_c$:' },
      { type: 'formula', tex: 'L = \\frac{R}{2\\pi f_c} \\qquad C = \\frac{1}{2\\pi f_c R}', where: [
        ['L', 'series inductor for the woofer (first-order low-pass)'],
        ['C', 'series capacitor for the tweeter (first-order high-pass)'],
        ['R', 'driver resistance, taken as its nominal impedance (Ω)'],
        ['f_c', 'crossover frequency, where each driver is 3 dB down'],
      ] },
      { type: 'keys', title: 'Tweeter capacitor for an 8 Ω tweeter crossing over at 3 kHz', calc: '1/(2*pi*3e3*8)', unit: 'F', caption: '6.63 µF; the woofer’s inductor is $8/(2\\pi \\times 3000) = 0.42$ mH.' },
      { type: 'text', md:
        'A first-order network rolls off at 6 dB per octave, so each driver still receives a good deal of signal outside its band. **Second-order** networks add a shunt part to each side (an inductor across the tweeter, a capacitor across the woofer) for 12 dB per octave; their two outputs end up 180° apart at $f_c$, so the tweeter is usually wired with its polarity reversed. Real drivers are not resistors, so designers measure them and correct the impedance before trusting these formulas.' },
      { type: 'sim', id: 'speaker-crossover', params: { order: 1, fc: 3000, f: 1000, invert: true }, caption: 'A two-way crossover. Sweep the test frequency and watch the power move from woofer to tweeter. Switch to second order and try the tweeter wired normally: a deep notch appears at the crossover frequency.' },

      { type: 'text', md:
        '## Power amplifiers and speaker ICs\n\n' +
        'The power amplifier is the stage that must deliver amperes into a few ohms ([power amplifiers](#lesson-power-amplifiers)). Small systems use one-chip amplifiers that need only a few capacitors. Two tricks appear again and again:\n\n' +
        '* **Bridge-tied load (BTL)**: two amplifiers drive the two ends of the speaker in antiphase. The swing across the speaker doubles, so from the same supply the power is **four times** larger — about 12 W into 4 Ω from 12 V, against 3 W for one side alone — and no output capacitor is needed.\n' +
        '* **Class D**: the output transistors switch fully on and off at several hundred kilohertz, with the duty cycle following the audio ([[class D amplifier|class D]]); an LC filter, or the speaker’s own inductance, removes the switching frequency. Efficiency is over 90 %, against 50–70 % for class AB, so phones, laptops and powered speakers run cool.\n\n' +
        'A speaker is matched to an amplifier by keeping its impedance at or above the amplifier’s rated minimum: an amplifier rated for 8 Ω may overheat driving 4 Ω, because it must deliver twice the current.' },

      { type: 'text', md:
        '## Hum and ground loops\n\n' +
        '**Hum** — a low drone at the power-line frequency and its harmonics — is the commonest audio fault. In North America the line frequency is 60 Hz, so hum sits at 60 Hz with harmonics at 120 Hz and 180 Hz, and the rougher **buzz** of a full-wave rectifier’s ripple starts at 120 Hz (where the line is 50 Hz, the same faults appear at 50 and 100 Hz). Hum gets in three ways: by **magnetic coupling** from transformers and power wiring into input wiring loops; by **ripple** on a poorly smoothed supply; and through **ground loops**. When two units that are each grounded through their power cords are joined by a shielded cable, the shield, the two cases and the ground wiring form a closed loop. Stray 60 Hz field threading the loop, and small ground currents in the building wiring, drive a current around it; the voltage it develops along the shield adds to the signal.' },
      { type: 'figure', svg: groundLoopSvg(), caption: 'A ground loop. The cable shield and the safety ground wiring both join the two cases, closing a loop that collects hum.' },
      { type: 'steps', items: [
        { title: 'Keep input wiring short and twisted', md: 'Keep it away from transformers and power cords: a small loop area means little magnetic pick-up.' },
        { title: 'Ground each circuit at one point', md: 'Use a star ground, and bring the signal ground and the supply ground together there only.' },
        { title: 'Smooth and regulate the supply', md: 'The early, high-gain stages need the cleanest supply: ripple that reaches their input is amplified with the signal.' },
        { title: 'Use balanced connections between units', md: 'The signal travels on two antiphase wires inside a shield, and a [differential input](#lesson-differential-amplifier) cancels the hum, which is the same on both wires.' },
        { title: 'Break the loop in the signal path, not the safety ground', md: 'Fit an audio isolation transformer, or a ground-lift switch that disconnects the shield at one end.' },
      ] },
      { type: 'callout', kind: 'safety', title: 'Never remove the safety ground to cure hum', md: 'Disconnecting the safety ground of a metal-cased unit — by breaking off the plug’s ground pin, or with a two-prong “cheater” adapter — does stop the hum. It also leaves the case able to become energized at line voltage if a fault develops, with nothing to trip the breaker or blow the fuse. Cure ground loops in the signal wiring only.' },

      { type: 'text', md:
        '## Beepers: buzzers and piezo sounders\n\n' +
        'For alarms and beeps there are simpler sound makers. A **piezo transducer** is a brass disc with a layer of piezoelectric ceramic: a voltage makes it bend, so driving it with a square wave — from a microcontroller pin or a 555 — makes it click back and forth. It is loudest at its resonance, typically 2–4 kHz, and draws very little current. A **self-drive buzzer** has the oscillator built in and just needs DC. A **magnetic buzzer** works like a tiny speaker with a coil and an iron diaphragm; its coil needs a flyback diode across it when switched by a transistor, as any inductive load does.' },
      { type: 'text', md: '## Build it yourself\n\nThe mixer’s summing amplifier is ready in the **analog circuit builder**. Two generators stand in for two sound sources, each feeding the op-amp’s − input through its own 10 kΩ resistor.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'summing-amp', height: 430 }, title: 'A two-channel mixer',
        caption: 'The output is the two inputs added and turned upside down: a 1 V, 1 kHz sine with a 0.5 V, 3 kHz sine riding on it, about 2.15 V peak to peak. R1 and R2 are the two channels’ level controls: change R2 to 4.7 kΩ and channel b alone becomes about twice as loud in the mix (3.2 V peak to peak). R3 is the master gain: at 22 kΩ both channels are amplified 2.2 times (4.7 V peak to peak).' },
      { type: 'keypoints', items: [
        'Sound is a pressure wave at about 343 m/s; $L_p = 20\\log(p/20\\ \\mu\\text{Pa})$. 94 dB SPL is 1 Pa. Each doubling of distance costs 6 dB; doubling the power gains 3 dB.',
        'Dynamic microphones need no power and give about 2 mV/Pa; condenser, electret and MEMS microphones are more sensitive but need power. Output = sensitivity × pressure; $S_{\\text{dBV}} = 20\\log(S/1\\ \\text{V/Pa})$.',
        'A preamplifier adds 40–60 dB with as little noise as possible. On one supply: AC coupling, bias at mid-supply, and a capacitor in series with $R_g$ so DC gain is 1.',
        'Mixers are summing amplifiers. Speakers: $L_p = S + 10\\log P - 20\\log r$; less than 1 % of the power becomes sound.',
        'First-order crossover: $L = R/(2\\pi f_c)$ for the woofer, $C = 1/(2\\pi f_c R)$ for the tweeter. BTL quadruples power from the same supply; class D exceeds 90 % efficiency.',
        'Hum comes from magnetic pick-up, supply ripple and ground loops: short twisted wiring, a star ground, balanced lines, and breaking loops in the signal path — never the safety ground.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'A sound has an RMS pressure of 0.2 Pa. What is its sound pressure level?', answer: 80, unit: 'dB', tolerance: 0.01, calc: '20*log(0.2/20e-6)', explain: '$L_p = 20\\log(0.2/20\\ \\mu\\text{Pa}) = 20\\log(10,000) = 80$ dB SPL — a busy street.' },
      { type: 'numeric', q: 'A loudspeaker produces 92 dB SPL at 2 m. In free field, what level is there at 16 m?', answer: 73.94, unit: 'dB', tolerance: 0.01, calc: '92-20*log(16/2)', explain: '16 m is three doublings of 2 m: $92 - 20\\log 8 = 92 - 18.1 = 73.9$ dB SPL.' },
      { type: 'mcq', q: 'An electret microphone gives no output at all. Its capsule is good. What is the most likely fault?', choices: [
        'The bias resistor feeding its internal JFET is missing or open',
        'The phantom power is set to 48 V instead of 12 V',
        'Its magnet has lost its strength',
        'The coupling capacitor is too large',
      ], answer: 0, explain: 'An electret capsule contains a JFET buffer that has to be powered through a resistor from a supply. Without that bias it gives nothing. Electrets have no magnet (that is the dynamic type), and a larger coupling capacitor only extends the bass.' },
      { type: 'multi', q: 'Which statements about microphones are true? (Select all.)', choices: [
        'A dynamic microphone works like a loudspeaker in reverse',
        'A condenser microphone needs a power supply for its electronics',
        'A microphone rated −40 dBV/Pa gives 10 mV at 94 dB SPL',
        'A MEMS microphone cannot have a digital output',
        'A cardioid microphone picks up equally from all directions',
      ], answer: [0, 1, 2], explain: 'Dynamic microphones are coil-and-magnet generators; condensers need phantom power or a bias supply; $10^{-40/20} = 0.01$ V/Pa, and 94 dB SPL is 1 Pa. Many MEMS microphones *do* have a digital output, and a cardioid favors the front — it is the omnidirectional type that hears all around.' },
      { type: 'numeric', q: 'A single-supply non-inverting preamplifier has $R_f$ = 47 kΩ and $R_g$ = 1 kΩ (with a large capacitor in series with $R_g$). What is its mid-band gain in decibels?', answer: 33.62, unit: 'dB', tolerance: 0.01, calc: '20*log(1+47e3/1e3)', explain: '$A_v = 1 + 47/1 = 48$, and $20\\log 48 = 33.6$ dB. At DC the capacitor is open, so the gain there is 1 and the output stays at mid-supply.' },
      { type: 'numeric', q: 'A speaker of sensitivity 87 dB/W/m is driven with 25 W. What SPL reaches a listener 4 m away, in free field?', answer: 88.94, unit: 'dB', tolerance: 0.01, calc: '87+10*log(25)-20*log(4)', explain: '$87 + 10\\log 25 - 20\\log 4 = 87 + 13.98 - 12.04 = 88.9$ dB SPL.' },
      { type: 'numeric', q: 'A first-order crossover for an 8 Ω woofer is to cross over at 2 kHz. What series inductance is needed?', answer: 0.6366, unit: 'mH', tolerance: 0.02, calc: [{ expr: '8/(2*pi*2e3)', unit: 'H' }], explain: '$L = R/(2\\pi f_c) = 8/(2\\pi \\times 2000) = 0.637$ mH. At 2 kHz its reactance equals 8 Ω and the woofer is 3 dB down.' },
      { type: 'tf', q: 'Bridging two amplifiers across one speaker (BTL) doubles the voltage swing and so gives four times the power from the same supply.', answer: true, explain: 'Power goes with the square of voltage: twice the swing across the same resistance gives $2^2 = 4$ times the power.' },
      { type: 'mcq', q: 'A home studio hums only when the mixer is connected to the powered speakers by shielded cable; each unit is silent alone. What is the safe fix?', choices: [
        'Use balanced connections or an audio isolation transformer in the signal lead',
        'Break the ground pin off one unit’s power plug',
        'Turn up the speakers and turn down the mixer',
        'Use a longer shielded cable',
      ], answer: 0, explain: 'The cable has closed a ground loop through the two safety grounds. Balanced lines reject the hum, and an isolation transformer breaks the loop in the signal path. Removing a safety ground is dangerous, and a longer cable makes a bigger loop.' },
      { type: 'gen', exercise: 'spl-distance-power' },
    ],
  });
})();
