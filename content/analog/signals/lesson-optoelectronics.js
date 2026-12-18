/* Lesson: Optoelectronics: light in, light out (Analog → Semiconductor devices, Stage 8). */
(function () {
  'use strict';
  const S = EL.signalsKit.svg;
  const C = S.c;

  // Three ways to turn light into a voltage: an LDR divider, a photodiode into a transimpedance amplifier,
  // a phototransistor with a collector resistor.
  function detectorsSvg() {
    let b = '';
    // (a) LDR divider
    b += S.rail(70, 30, '+5 V') + S.L(70, 30, 70, 46);
    b += S.ldr(70, 46, 70, 118);
    b += S.t(112, 84, 'LDR', { anchor: 'start', size: 12.5 });
    b += S.res(70, 118, 70, 188) + S.t(88, 158, '10 kΩ', { anchor: 'start', size: 12 });
    b += S.gnd(70, 200) + S.L(70, 188, 70, 193);
    b += S.dot(70, 118) + S.L(70, 118, 150, 118) + S.term(150, 118) + S.t(150, 106, 'V_{out}', { size: 12.5 });
    b += S.t(90, 244, '(a) photoresistor divider', { size: 12, color: C.muted, weight: 500 });
    // (b) photodiode into a transimpedance amplifier
    const oa = S.opamp(286, 120, { w: 64, h: 60 });
    b += oa.svg;
    const nx = 258;
    b += S.W([[oa.inM[0], oa.inM[1]], [nx, oa.inM[1]]]) + S.dot(nx, oa.inM[1]);
    b += S.W([[nx, oa.inM[1]], [nx, 52], [306, 52]]) + S.res(306, 52, 366, 52) + S.t(336, 38, 'R_{f}', { size: 12.5 });
    b += S.W([[366, 52], [372, 52], [372, oa.out[1]]]) + S.L(oa.out[0], oa.out[1], 396, oa.out[1]) + S.dot(372, oa.out[1]) + S.term(396, oa.out[1]);
    b += S.t(396, oa.out[1] - 14, 'V_{out}', { size: 12.5 });
    // anode at −5 V (bottom), cathode at the summing node: reverse-biased, the photocurrent flows down through it
    b += S.diode(nx, 196, nx, oa.inM[1] + 8, { kind: 'photo', len: 24 }) + S.L(nx, oa.inM[1] + 8, nx, oa.inM[1]);
    b += S.L(nx, 196, nx, 206) + S.t(nx, 222, '−5 V', { size: 11.5 });
    b += S.W([[oa.inP[0], oa.inP[1]], [276, oa.inP[1]], [276, 170]]) + S.gnd(276, 177);
    b += S.arrow(244, 62, 244, 96, { color: C.analog, w: 1.8, head: 7 }) + S.t(238, 84, 'I_{p}', { anchor: 'end', size: 12.5, color: C.analog });
    b += S.t(324, 244, '(b) photodiode and TIA', { size: 12, color: C.muted, weight: 500 });
    // (c) phototransistor
    b += S.rail(530, 30, '+5 V') + S.L(530, 30, 530, 44);
    b += S.res(530, 44, 530, 102) + S.t(548, 76, 'R_{L}', { anchor: 'start', size: 12.5 });
    const pt = S.phototransistor(521, 140, 22);
    b += pt.svg + S.L(530, 102, pt.c[0], pt.c[1]) + S.L(pt.e[0], pt.e[1], pt.e[0], 193) + S.gnd(pt.e[0], 200);
    b += S.dot(530, 106) + S.L(530, 106, 598, 106) + S.term(598, 106) + S.t(598, 94, 'V_{out}', { size: 12.5 });
    b += S.t(540, 244, '(c) phototransistor', { size: 12, color: C.muted, weight: 500 });
    return S.svg(640, 254, b, 'Three light sensors: (a) a photoresistor at the top of a divider with a 10 kilohm resistor to ground, output at the middle; (b) a photodiode from a minus 5 volt supply to the inverting input of an op-amp with feedback resistor Rf, so the output is the photocurrent times Rf; (c) a phototransistor with a load resistor from plus 5 volts, output at the collector');
  }

  // Opto-triac driving a power triac: the microcontroller side and the AC-line side share no wire.
  function optoTriacSvg() {
    let b = '';
    // low-voltage side: MCU pin → 270 Ω → LED → ground
    b += S.t(22, 60, 'MCU pin', { anchor: 'start', size: 12 });
    b += S.term(48, 74) + S.L(48, 74, 70, 74) + S.res(70, 74, 140, 74) + S.t(105, 60, '270 Ω', { size: 11.5 });
    b += S.W([[140, 74], [190, 74], [190, 92]]);
    b += S.diode(190, 92, 190, 134, { kind: 'led', len: 22, arrowColor: 'none' });
    b += S.W([[190, 134], [190, 192]]) + S.gnd(190, 199);
    // the package and its isolation barrier
    b += S.rect(160, 56, 130, 114, { r: 8, color: C.muted, w: 1.4, dash: '5 4' });
    b += S.t(225, 48, 'opto-triac', { size: 12, weight: 700 });
    b += S.L(226, 80, 226, 162, { color: C.accent, w: 1.6, dash: '4 4' });
    b += S.t(226, 72, 'isolation', { size: 10.5, color: C.accent });
    const dia = S.triac(262, 86, 150, { diac: true });
    b += dia.svg;
    [0, 10].forEach((d) => (b += S.arrow(198, 104 + d, 240, 112 + d, { color: C.warn, w: 1.6, head: 6 })));
    // AC-line side (120 V): hot → load → triac (MT2 at the top) → neutral; the opto-diac feeds the gate from MT2 through 180 Ω
    // (170 V peak / 180 Ω = 0.94 A, inside the 1 A peak rating of common opto-triac drivers)
    b += S.t(612, 54, 'L (hot)', { anchor: 'end', size: 12, color: C.bad });
    b += S.t(612, 222, 'N', { anchor: 'end', size: 12 });
    b += S.W([[620, 62], [620, 40], [430, 40], [430, 75]]);
    b += S.lamp(430, 88, 13) + S.t(452, 92, 'load', { anchor: 'start', size: 12 });
    b += S.L(430, 101, 430, 118);
    const tr = S.triac(430, 118, 186);
    b += tr.svg + S.t(452, 156, 'triac', { anchor: 'start', size: 12 });
    b += S.W([[430, 186], [430, 206], [620, 206], [620, 198]]);
    b += S.W([[262, 86], [262, 74], [336, 74]]) + S.res(336, 74, 396, 74) + S.t(366, 62, '180 Ω', { size: 11.5 });
    b += S.W([[396, 74], [404, 74], [404, 110], [430, 110]]) + S.dot(430, 110);
    b += S.W([[262, 150], [262, 186], [tr.gate[0], 186], [tr.gate[0], tr.gate[1]]]);
    b += S.term(620, 62) + S.term(620, 198);
    return S.svg(640, 230, b, 'An opto-triac driver: a microcontroller pin drives the infrared LED through 270 ohms. Across the isolation barrier a light-sensitive diac, fed from the AC line side through 180 ohms, triggers the gate of a power triac that switches the load between hot and neutral');
  }

  // Light trapped in a fiber by total internal reflection; single-mode and multi-mode cross-sections.
  function fibreSvg() {
    let b = '';
    const y0 = 50, y1 = 120;
    b += S.rect(30, y0 - 22, 420, 22, { fill: 'var(--c-panel)', color: C.muted, w: 1.2 });
    b += S.rect(30, y1, 420, 22, { fill: 'var(--c-panel)', color: C.muted, w: 1.2 });
    b += S.rect(30, y0, 420, y1 - y0, { fill: 'var(--c-glow)', color: C.muted, w: 1.2, opacity: 0.35 });
    b += S.t(458, y0 - 7, 'cladding, n₂ = 1.46', { anchor: 'start', size: 11.5, color: C.muted });
    b += S.t(458, (y0 + y1) / 2 + 4, 'core, n₁ = 1.48', { anchor: 'start', size: 11.5 });
    b += S.t(458, y1 + 15, 'cladding', { anchor: 'start', size: 11.5, color: C.muted });
    // a ray zig-zagging along, stopped at x = 440
    const pts = [[30, 100]];
    let x = 30, y = 100, up = true;
    for (;;) {
      const ny = up ? y0 : y1;
      const nx = x + Math.abs(ny - y) * 2.2;
      if (nx > 440) { pts.push([440, y + (ny - y) * (440 - x) / (nx - x)]); break; }
      pts.push([nx, ny]);
      x = nx; y = ny; up = !up;
    }
    b += S.W(pts, { color: C.analog, w: 2.4 });
    const pe = pts[pts.length - 1], pb = pts[pts.length - 2];
    b += S.head(pe[0], pe[1], Math.atan2(pe[1] - pb[1], pe[0] - pb[0]), C.analog, 10);
    // the angle at the reflection on the lower wall, measured from the normal (drawn up into the core)
    const rx = pts[2][0], ry = pts[2][1];
    const ux = pts[1][0] - rx, uy = pts[1][1] - ry, un = Math.hypot(ux, uy);
    b += S.L(rx, ry, rx, ry - 44, { color: C.ink, w: 1.2, dash: '3 3' });
    b += S.t(rx + 6, ry - 30, 'normal', { anchor: 'start', size: 10.5, color: C.muted });
    b += S.path('M' + rx + ' ' + (ry - 24) + ' A24 24 0 0 0 ' + (rx + (24 * ux) / un).toFixed(1) + ' ' + (ry + (24 * uy) / un).toFixed(1), { color: C.accent, w: 1.6 });
    b += S.t(rx - 13, ry - 30, 'θ', { size: 12.5, color: C.accent });
    // cross-sections
    const cs = (cx, rCore, label, sub) =>
      S.circ(cx, 210, 34, { color: C.muted, w: 1.4, fill: 'var(--c-panel)' }) + S.circ(cx, 210, rCore, { color: C.analog, w: 1.4, fill: 'var(--c-glow)' }) +
      S.t(cx, 262, label, { size: 12, weight: 700 }) + S.t(cx, 278, sub, { size: 11, color: C.muted, weight: 500 });
    b += cs(130, 4, 'single-mode', 'core ≈ 9 µm, laser');
    b += cs(330, 16, 'multi-mode', 'core 50 or 62.5 µm');
    b += S.t(230, 214, 'cladding 125 µm', { size: 11, color: C.muted, weight: 500 });
    return S.svg(600, 290, b, 'An optical fiber: a ray of light zig-zags along a glass core of refractive index 1.48, reflecting totally at the boundary with the cladding of index 1.46 because it meets it beyond the critical angle. Below, cross-sections: single-mode fiber has a 9 micrometer core, multi-mode a 50 or 62.5 micrometer core, both in 125 micrometer cladding');
  }

  EL.lesson({
    id: 'optoelectronics',
    subcategory: 'semiconductors',
    title: 'Optoelectronics: light in, light out',
    summary: 'Photons and why an LED’s color sets its voltage; lamps and LED drivers; photoresistors, photodiodes and phototransistors; solar cells and their maximum power point; optocouplers and optical fiber.',
    level: 'intermediate',
    minutes: 65,
    objectives: [
      'Work out a photon’s energy and frequency from its wavelength, and relate it to an LED’s forward voltage',
      'Drive LEDs with a series resistor, a constant-current source or PWM, and compare them with lamps',
      'Choose between a photoresistor, a photodiode and a phototransistor for a light-sensing job and turn their output into a voltage',
      'Read a solar cell’s I–V curve: short-circuit current, open-circuit voltage, maximum power point and fill factor',
      'Use the current transfer ratio to design an optocoupler interface, and explain how optical fiber guides light',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 5, Optoelectronics (5.1 a little lecture on photons, 5.2 lamps, 5.3 light-emitting diodes, 5.4 photoresistors, 5.5 photodiodes, 5.6 solar cells, 5.7 phototransistors, 5.8 photothyristors, 5.9 optoisolators, 5.10 optical fiber)' },
      { book: 'kleitz', where: 'Chapter 11, Practical Considerations for Digital Design (11-6 Practical Input and Output Considerations: optocouplers)' },
      { book: 'floyd', where: 'Chapter 16, section 16-6 Special-Purpose Diodes (LEDs and photodiodes); Chapter 2, section 2-3 Voltage (solar cells)' },
      { book: 'grob', where: 'Chapter 27, section 27-7 Special Diodes (LEDs); Chapter 12, section 12-5 Additional Types of Secondary Cells (solar cells)' },
    ],
    tags: ['photon', 'LED', 'photoresistor', 'photodiode', 'phototransistor', 'solar cell', 'optocoupler', 'optical fiber'],
    blocks: [
      { type: 'text', md:
        'Point a TV remote at your phone’s camera and press a button: the camera sees a flickering light your eyes cannot. Inside the remote an infrared LED turns pulses of current into pulses of light; in the TV a photodiode turns them back into current. That round trip — **electricity to light and light to electricity** — is what optoelectronics is about.\n\n' +
        'Light comes in packets called [[photon|photons]], and nearly everything in this lesson comes down to one question: *does a photon have enough energy to move an electron across a band gap?* In an LED an electron falling across the gap gives out a photon; in a light sensor a photon arriving lifts an electron across it and makes a current. The devices differ in what they do with that electron.' },
      { type: 'table', head: ['Direction', 'Devices', 'Typical jobs'], rows: [
        ['Electricity → light', 'Lamps, LEDs, laser diodes', 'Lighting, indicators, displays, remote controls, fiber transmitters'],
        ['Light → electricity', 'Photoresistors, photodiodes, phototransistors, solar cells', 'Light meters, dusk switches, fiber receivers, power from the sun'],
        ['Both, in one package or link', 'Optocouplers, optical fiber links', 'Isolating circuits, switching AC line loads from logic, long-distance data'],
      ] },

      { type: 'text', md:
        '## Photons: energy, frequency and color\n\n' +
        'Light is an electromagnetic wave, but it is absorbed and emitted in whole packets. Each photon carries an energy set only by its frequency — or, since $c = f\\lambda$, by its wavelength. Blue light has short waves and energetic photons; red has longer waves and weaker photons; infrared weaker still.' },
      { type: 'formula', tex: 'E = hf = \\frac{hc}{\\lambda} \\qquad E\\,(\\text{eV}) \\approx \\frac{1240}{\\lambda\\,(\\text{nm})}', where: [
        ['E', 'energy of one photon (J, or electronvolts: 1 eV = 1.602 × 10⁻¹⁹ J)'],
        ['h', 'Planck’s constant, 6.626 × 10⁻³⁴ J·s'],
        ['f', 'frequency of the light (Hz)'],
        ['c', 'speed of light, 3.00 × 10⁸ m/s'],
        ['\\lambda', 'wavelength (m; the shortcut uses nanometers)'],
      ] },
      { type: 'text', md:
        'An electronvolt is the energy one electron gains crossing one volt — which is why it links photons to circuits so neatly. To make a 2 eV photon, an electron has to lose 2 eV across the LED’s [[band gap]], so it must first be pushed up by roughly 2 V. **The color of an LED sets its forward voltage**: about 1.2–1.5 V for infrared, 1.8–2.2 V for red to yellow, and 3 V or more for blue, white and violet. Infrared and red LEDs run close to $E/q$ — infrared ones even a little below it, the warmth of the crystal making up the difference — while blue and green ones need noticeably more because of extra voltage drops in the material.\n\n' +
        'Explore it below: pick a wavelength and see the photon energy, the band gap that produces it and the resistor an LED of that color needs.' },
      { type: 'sim', id: 'led-colour-explorer', params: { nm: 470, Vs: 5, IF: 0.02 }, caption: 'Wavelength, photon energy and forward voltage. Drag along the spectrum: the band gap and the typical forward voltage follow the photon energy. Try a blue LED on a 3 V supply — and then on 5 V.' },
      { type: 'keys', title: 'Photon energy of 470 nm blue light, from first principles', calc: [{ expr: '6.626e-34*3e8/470e-9', label: 'E = hc/λ (joules)', unit: 'J' }, { expr: 'Ans/1.602e-19', label: 'in electronvolts', eng: false }], unit: 'eV', caption: 'The shortcut 1240/470 gives the same 2.64 eV in one step.' },
      { type: 'check', question: { type: 'numeric', q: 'An infrared LED in a remote control emits at 940 nm. What is the energy of one of its photons, in electronvolts?', answer: 1.319, unit: 'eV', tolerance: 0.02, calc: '1240/940', hint: 'Use $E \\approx 1240/\\lambda$ with λ in nanometers.', explain: '$E = 1240/940 = 1.32$ eV. That is why infrared LEDs work from about 1.2–1.3 V, much less than a red or blue one.' } },

      { type: 'text', md:
        '## Making light: lamps and LEDs\n\n' +
        'A filament **lamp** makes light the brute-force way: a tungsten wire is heated to around 2500 °C and glows. Most of what it radiates is infrared — heat — so only around 10–15 lumens come out per watt. The filament’s resistance rises roughly tenfold as it heats up, so a lamp draws a large **inrush current** at switch-on, which is why lamps usually fail at the moment they are turned on. An LED makes light directly from recombination in a thin layer of a compound semiconductor, and a good LED lamp gives 100–150 lumens per watt: the same light for about a tenth of the power.' },
      { type: 'compare', items: [
        { title: 'Filament lamp', md: '* Light from heat: a broad spectrum, mostly infrared\n* About 10–15 lm/W\n* Works on AC or DC, either polarity\n* Cold resistance about a tenth of hot: big inrush current\n* Life about 1000 hours' },
        { title: 'LED', md: '* Light from recombination: a narrow band of color (white = blue + phosphor)\n* About 100–150 lm/W as a lamp\n* Polarized; must have its current limited\n* Reacts in nanoseconds: easy to dim with PWM or to send data\n* Life tens of thousands of hours if kept cool' },
      ] },
      { type: 'text', md:
        '### Driving LEDs\n\n' +
        'An LED’s current rises steeply with voltage, and its forward voltage drifts with temperature and from one LED to the next, so you **set its current, not its voltage**. Three ways (the series resistor is covered in [the diode lessons](#lesson-special-diodes)):\n\n' +
        '* **Series resistor**: $R = (V_S - nV_F)/I_F$ for $n$ LEDs in series. Simple and cheap; the resistor wastes the voltage it drops, and the current changes if the supply does.\n' +
        '* **Constant current**: a transistor or IC current source (or, for power LEDs, a switch-mode driver) holds $I_F$ whatever the supply and $V_F$. This is how lighting LEDs are driven.\n' +
        '* **PWM dimming**: switch the LED fully on and off quickly; the eye sees the average. Brightness follows the duty cycle, so 25 % duty at 20 mA looks like 5 mA. Use a few hundred hertz at least — higher (kilohertz) if a camera may film it — so nobody sees flicker. Logic outputs that drive LEDs and the [[pulse-width modulation|PWM]] itself are covered with gates and microcontrollers.' },
      { type: 'example', title: 'Three white LEDs from 12 V', problem: 'Three white LEDs ($V_F$ = 3.1 V each) are wired in series and run at about 20 mA from a 12 V supply. Choose the resistor, then find the current with a standard value and how much of the power reaches the LEDs.', steps: [
        'The LEDs drop $3 \\times 3.1 = 9.3$ V, leaving $12 - 9.3 = 2.7$ V for the resistor.',
        '$R = 2.7/0.020 = 135\\ \\Omega$. The next E12 value up is **150 Ω**, giving $I_F = 2.7/150 = 18$ mA.',
        'Power: LEDs $9.3 \\times 0.018 = 167$ mW, resistor $2.7 \\times 0.018 = 49$ mW. So $167/216 \\approx$ **77 %** of the power makes light — and if the 12 V supply rises to 13 V, the current jumps by more than a third. A constant-current driver avoids both problems.',
      ] },
      { type: 'callout', kind: 'safety', title: 'Bright light and lasers', md: 'A **laser diode** is an LED with mirrored ends that make the light coherent and narrow; even a few milliwatts focused by the eye can burn the retina. Never look into a laser beam or its reflection from a shiny surface, and treat high-power white, blue and ultraviolet LEDs with the same care: do not stare into them at close range.' },

      { type: 'text', md:
        '## Sensing light\n\n' +
        '### Photoresistors (LDRs)\n\n' +
        'A [[photoresistor]] or light-dependent resistor is a film of cadmium sulfide between two interleaved contacts. Light frees carriers in the film and its resistance falls: from a megohm or more in the dark to a few kilohms in a lit room and a few hundred ohms in sunlight. Its color response is close to the eye’s, which suits dusk switches and exposure meters. Its weaknesses are **speed** — tens of milliseconds to respond to light and up to a second to recover in the dark — and the cadmium, which is now restricted in many countries. Put it in a divider with a fixed resistor to get a voltage, as in (a) below.\n\n' +
        '### Photodiodes\n\n' +
        'A [[photodiode]] is a junction with a window. Each absorbed photon frees an electron–hole pair; the field in the depletion region sweeps them apart and a **photocurrent** flows, proportional to the light power. A silicon photodiode gives roughly 0.5 A per watt of near-infrared light (its *responsivity*). There are two ways to use it:\n\n' +
        '* **Photoconductive** mode: reverse-biased. The wide depletion region has little capacitance, so it is fast (nanoseconds) and very linear. Fiber receivers and remote-control receivers work this way.\n' +
        '* **Photovoltaic** mode: no bias, like a tiny solar cell. Slower, but with almost no dark current, so it is the quiet choice for precise light meters.\n\n' +
        'Either way the current is small, so it is fed into a [[transimpedance amplifier]] — an op-amp with a feedback resistor ([the summing-node idea](#lesson-summing-difference)) — that gives $V_{out} = I_p R_f$ while holding the diode at a fixed voltage, as in (b).\n\n' +
        '### Phototransistors\n\n' +
        'A [[phototransistor]] lets the light fall on a large base–collector junction, which acts as a built-in photodiode. Its photocurrent becomes the base current, and the transistor multiplies it by its gain: a hundred times or more output, from the same light. The cost is **speed**: the large junction capacitance is multiplied too, so a phototransistor takes microseconds to tens of microseconds to switch, and a photo-Darlington ten times longer. A resistor from the supply to the collector turns its current into a voltage that falls as the light rises, as in (c).' },
      { type: 'figure', svg: detectorsSvg(), caption: 'Three ways to turn light into a voltage. (a) The LDR’s resistance falls in light, so $V_{out}$ rises. (b) The op-amp holds the photodiode’s cathode at 0 V and passes its current through $R_f$: $V_{out} = I_p R_f$. (c) Light turns the phototransistor on, so $V_{out}$ falls from 5 V toward 0.' },
      { type: 'example', title: 'A photodiode light meter', problem: 'A silicon photodiode with a responsivity of 0.5 A/W receives 40 µW of light. It feeds a transimpedance amplifier with $R_f$ = 100 kΩ. What is the output voltage, and what $R_f$ would give 1 V per 10 µW?', steps: [
        'Photocurrent: $I_p = 0.5 \\times 40\\ \\mu\\text{W} = 20\\ \\mu\\text{A}$.',
        'Output: $V_{out} = I_p R_f = 20\\ \\mu\\text{A} \\times 100\\ \\text{k}\\Omega =$ **2.0 V**.',
        '10 µW gives 5 µA, so 1 V needs $R_f = 1/5\\ \\mu\\text{A} =$ **200 kΩ**. A larger $R_f$ gives more volts per microwatt but, with the diode’s capacitance, a lower bandwidth.',
      ] },
      { type: 'compare', items: [
        { title: 'Photoresistor', md: '* Big resistance change, very simple to use\n* Slow: tens to hundreds of ms\n* Not precise; contains cadmium\n* Dusk switches, toys' },
        { title: 'Photodiode', md: '* Linear and fast (ns)\n* Tiny current: needs an amplifier\n* Precise light measurement, fiber and IR receivers' },
        { title: 'Phototransistor', md: '* Gain built in: mA from modest light\n* Microseconds to switch\n* Slot sensors, object detectors, optocouplers' },
      ] },

      { type: 'text', md:
        '## Solar cells\n\n' +
        'A [[solar cell]] is a large photodiode used in the photovoltaic mode, built to collect as much light as possible. In the dark it is just a diode. In light, the photocurrent flows out of its P side, so it can push current through a load and deliver power. Its I–V curve has three landmarks:\n\n' +
        '* the **short-circuit current** $I_{sc}$ (load of 0 Ω), proportional to the light — roughly 30–40 mA per cm² of silicon in full sun;\n' +
        '* the **open-circuit voltage** $V_{oc}$ (no load), about 0.6 V per silicon cell, rising only slowly with light and falling about 2 mV per °C as the cell warms;\n' +
        '* the **[[maximum power point]]** at the knee of the curve, where $V \\times I$ is largest.\n\n' +
        'Between them the cell acts like a current source on one side of the knee and a voltage source on the other. How square the knee is shows in the [[fill factor]].' },
      { type: 'formula', tex: '\\text{FF} = \\frac{V_{mp} I_{mp}}{V_{oc} I_{sc}} \\qquad \\eta = \\frac{P_{mp}}{G A}', where: [
        ['\\text{FF}', 'fill factor, about 0.7–0.8 for good silicon cells'],
        ['V_{mp}, I_{mp}', 'voltage and current at the maximum power point'],
        ['V_{oc}, I_{sc}', 'open-circuit voltage and short-circuit current'],
        ['\\eta', 'efficiency'],
        ['G', 'irradiance, W/m² (about 1000 W/m² is full sun)'],
        ['A', 'area of the cell or panel, m²'],
      ] },
      { type: 'sim', id: 'solar-cell-iv', params: { G: 1000, T: 25, ns: 36, np: 1, RL: 8 }, caption: 'A 36-cell panel driving a resistor. Raise $R_L$ and the operating point climbs over the knee; press **Go to MPP**. Then halve the light (the current halves, the voltage hardly moves) and heat the cells to 60 °C (the voltage falls).' },
      { type: 'text', md:
        'Cells are wired **in series** for voltage and **in parallel** for current, just like batteries. A “12 V” panel has 36 cells in series: about 21 V open-circuit and 17–18 V at its maximum power point, enough to charge a 12 V battery even when hot. Real panels also carry **bypass diodes** across groups of cells so that one shaded cell cannot block the whole string, and a charger needs a **blocking diode** (or a switch) so the battery cannot discharge back through the panel at night.\n\n' +
        'Connect a panel straight to a 12 V battery and the battery fixes the voltage at 12–14 V, below $V_{mp}$: you get nearly $I_{sc}$ but not the maximum power. A **maximum power point tracker** (MPPT) is a switch-mode converter that keeps adjusting its input to sit at the knee, and passes that power to the battery at whatever voltage it needs.' },
      { type: 'example', title: 'Reading a panel’s datasheet', problem: 'A panel is rated at $V_{oc}$ = 22.0 V, $I_{sc}$ = 6.0 A, $V_{mp}$ = 18.0 V and $I_{mp}$ = 5.6 A, and measures 0.65 m². Find its maximum power, its fill factor and its efficiency in full sun (1000 W/m²). How much power would two of them in parallel give, and at what voltage?', steps: [
        '$P_{mp} = 18.0 \\times 5.6 =$ **100.8 W**.',
        '$\\text{FF} = 100.8 / (22.0 \\times 6.0) = 100.8/132 =$ **0.76**.',
        '$\\eta = 100.8 / (1000 \\times 0.65) =$ **15.5 %**.',
        'In parallel the currents add and the voltage stays the same: about **202 W at 18 V** (11.2 A). In series it would be 202 W at 36 V.',
      ] },
      { type: 'callout', kind: 'safety', title: 'A panel in daylight is always live', md: 'You cannot switch a solar panel off: in daylight it is generating. A single panel gives a safe voltage, but a string of panels on a roof can reach several hundred volts DC, enough to kill and to hold a damaging arc that does not go out by itself like an AC arc. Installing and maintaining such systems is work for trained installers; cover panels or work only on the low-voltage side of a properly isolated system.' },
      { type: 'check', question: { type: 'mcq', q: 'A solar panel on a sunny day suddenly has its output current halve, while its open-circuit voltage stays almost the same. What most likely happened?', choices: [
        'A cloud halved the light falling on it',
        'The panel heated up by about 30 °C',
        'Half of its cells failed open-circuit',
        'Its bypass diodes failed short-circuit',
      ], answer: 0, explain: 'The current of a solar cell is proportional to the light, while its voltage depends on the logarithm of the light and changes very little. Heating would lower the **voltage**, not the current, and a failed cell in a series string would drop the current to almost nothing or lower the voltage.' } },

      { type: 'text', md:
        '## Optocouplers: a signal across a gap\n\n' +
        'An [[optocoupler]] (or optoisolator) puts an infrared LED and a light sensor face to face in one sealed package, separated by clear insulation. The signal crosses as light; no current can. The two sides can sit hundreds or thousands of volts apart — common packages are rated to withstand 3.75–5 kV rms for a minute — so optocouplers keep a microcontroller safe from a line-voltage circuit, carry the feedback signal across the isolation barrier of most phone chargers, and break ground loops between instruments. In industrial systems they let 24 V sensor signals into 3.3 V logic.\n\n' +
        'The figure of merit is the [[current transfer ratio]]: how much collector current you get for the LED current you put in.' },
      { type: 'formula', tex: '\\text{CTR} = \\frac{I_C}{I_F} \\times 100\\,\\%', where: [
        ['\\text{CTR}', 'current transfer ratio (often 20–300 % for a phototransistor type; more for a photo-Darlington)'],
        ['I_C', 'output (collector) current'],
        ['I_F', 'LED forward current'],
      ] },
      { type: 'sim', id: 'optocoupler-inside', params: { mode: 'steady', IF: 0.004, CTR: 1, RL: 470 }, caption: 'Inside an optocoupler. At 4 mA and 470 Ω the transistor is in its linear region; raise $I_F$ until it saturates. Then switch to **pulsed** and compare the edges with $R_L$ = 470 Ω and 10 kΩ.' },
      { type: 'text', md:
        'The CTR is not a precise number: it varies three- or four-fold between parts of the same type, falls at high temperature and drops as the LED ages. Designs therefore drive the output transistor **into saturation with plenty to spare**, and treat the coupler as an on/off device. Output stages come in several kinds:\n\n' +
        '* **Phototransistor** or **photo-Darlington**: general purpose, up to some tens of kilohertz.\n' +
        '* **Logic output** (a photodiode, an amplifier and a logic gate): megabits per second for data.\n' +
        '* **Opto-triac** (photo-[[triac]] driver): switches AC; zero-crossing versions only turn on near 0 V to reduce interference. It drives the gate of a bigger triac that carries the load current.\n' +
        '* **Photo-SCR**: the light triggers a [[light-activated SCR]], a thyristor whose gate is replaced by a window — also used on its own to switch very high voltages by light.' },
      { type: 'example', title: 'Reading a 24 V signal into a 3.3 V microcontroller', problem: 'A 24 V proximity switch must signal a 3.3 V microcontroller through an optocoupler with $V_F$ = 1.2 V and a CTR of at least 50 %. Run the LED at about 5 mA, and choose a pull-up resistor at the transistor so the input is pulled hard low.', steps: [
        'Input resistor: $R_1 = (24 - 1.2)/0.005 = 4.56$ kΩ → **4.7 kΩ**, giving $I_F = 22.8/4700 = 4.85$ mA. It dissipates $22.8 \\times 4.85\\ \\text{mA} = 0.11$ W: use a 0.25 W part.',
        'Worst-case output current: $I_C = 0.5 \\times 4.85 = 2.4$ mA.',
        'To saturate, $I_C R_L$ must exceed about $3.3 - 0.2 = 3.1$ V: $R_L \\ge 3.1/2.4\\ \\text{mA} = 1.3$ kΩ.',
        'Choose **4.7 kΩ**: then only 0.66 mA is needed, a margin of more than three for CTR spread and aging. The output is low when the switch is on.',
      ] },
      { type: 'figure', svg: optoTriacSvg(), caption: 'Switching a 120 V AC load from a microcontroller. The pin lights the LED of an opto-triac; across the isolation barrier the light-triggered diac fires the gate of a power triac. The 180 Ω resistor keeps the gate pulse below 1 A even at the 170 V peak of the line. Nothing on the left is connected to the AC line.' },
      { type: 'callout', kind: 'safety', title: 'The AC line side stays dangerous', md: 'The optocoupler isolates your logic, not you: everything on the triac side is at line voltage, including the heat sink of the triac on many packages. Such circuits must be built on a properly laid-out board with the isolation gap kept clear, in an enclosure, and tested by a competent person. Never work on them while they are connected.' },

      { type: 'text', md:
        '## Optical fiber\n\n' +
        'An [[optical fiber]] carries light around corners and for kilometers. It is a thin glass **core** surrounded by **cladding** with a slightly *lower* refractive index. Light traveling along the core meets the boundary at a grazing angle; beyond a certain angle — the critical angle, measured from the normal — none of it escapes, and the boundary reflects it all. This [[total internal reflection]] traps the light in the core however the fiber bends (within reason).' },
      { type: 'formula', tex: '\\sin\\theta_c = \\frac{n_2}{n_1}', where: [
        ['\\theta_c', 'critical angle, from the normal to the boundary'],
        ['n_1', 'refractive index of the core (must be the larger)'],
        ['n_2', 'refractive index of the cladding'],
      ] },
      { type: 'figure', svg: fibreSvg(), caption: 'Total internal reflection keeps the light in the core (angles exaggerated). With $n_1$ = 1.48 and $n_2$ = 1.46 the critical angle is $\\arcsin(1.46/1.48) \\approx 80.6°$: a ray whose angle θ to the normal is larger than this — one traveling nearly parallel to the wall — is reflected completely.' },
      { type: 'text', md:
        '**Multi-mode** fiber has a wide core (50 or 62.5 µm) that LEDs and cheap lasers can fill easily, but rays taking different paths arrive at slightly different times, which smears fast pulses: it is used inside buildings, up to a few hundred meters at high data rates. **Single-mode** fiber has a core of about 9 µm, so narrow that only one path survives; with a laser at 1310 or 1550 nm it carries data for tens of kilometers, losing only about 0.2–0.4 dB per kilometer. Plastic fiber with a 1 mm core does short hops, such as the optical audio link on a TV. Fiber is immune to electrical interference, does not conduct, and cannot easily be tapped.' },
      { type: 'keypoints', items: [
        'A photon’s energy is $E = hf = hc/\\lambda$, or $E\\,(\\text{eV}) \\approx 1240/\\lambda\\,(\\text{nm})$. An LED’s forward voltage tracks the photon energy: about 1.3 V for infrared, 2 V for red, 3 V+ for blue.',
        'LEDs give about ten times the light per watt of filament lamps. Set their current with a series resistor, a constant-current driver or PWM at a few hundred hertz or more.',
        'Photoresistors are simple but slow; photodiodes are fast and linear and feed a transimpedance amplifier ($V_{out} = I_p R_f$); phototransistors add gain but are slower.',
        'A solar cell’s current is proportional to the light; its voltage (about 0.6 V per cell) hardly changes with light but falls as it warms. Maximum power is at the knee; $\\text{FF} = P_{mp}/(V_{oc}I_{sc})$.',
        'An optocoupler sends a signal across an insulating gap as light. Design with the minimum CTR, $I_C = \\text{CTR} \\times I_F$, and saturate the output with margin.',
        'Optical fiber guides light by total internal reflection because the core’s refractive index is higher than the cladding’s; single-mode fiber goes furthest.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'What is the energy of a photon of green light at 525 nm, in electronvolts?', answer: 2.362, unit: 'eV', tolerance: 0.02, calc: '1240/525', explain: '$E = 1240/525 = 2.36$ eV. A green LED needs at least about this many volts; InGaN green LEDs actually need about 3 V.' },
      { type: 'mcq', q: 'Why does a blue LED need a higher forward voltage than a red one?', choices: [
        'Each blue photon carries more energy, so each electron must be raised across a wider band gap',
        'Blue LEDs have a larger series resistor built in',
        'Blue light is brighter, so it needs more current',
        'Blue LEDs are made of silicon, which has a higher threshold',
      ], answer: 0, explain: 'Blue light has a shorter wavelength, so each photon has more energy ($E = hc/\\lambda$, about 2.6 eV against 1.9 eV for red). The electron that makes it must cross a wider band gap, which takes a higher voltage.' },
      { type: 'numeric', q: 'An optocoupler with a CTR of 60 % has 8 mA through its LED. Its phototransistor has a 470 Ω resistor from a 5 V supply to its collector and is not saturated. What is the collector voltage?', answer: 2.744, unit: 'V', tolerance: 0.02, calc: [{ expr: '0.6*8e-3', label: '$I_C = \\text{CTR} \\times I_F$', unit: 'A' }, { expr: '5-Ans*470', label: '$V_C = V_{CC} - I_C R_L$' }], explain: '$I_C = 0.6 \\times 8 = 4.8$ mA, so the resistor drops $4.8\\ \\text{mA} \\times 470\\ \\Omega = 2.26$ V and the collector sits at $5 - 2.26 = 2.74$ V.' },
      { type: 'tf', q: 'A cadmium-sulfide photoresistor is a good choice for receiving a 38 kHz infrared remote-control signal.', answer: false, explain: 'Photoresistors take tens of milliseconds to respond, far too slow for a 38 kHz carrier. Remote-control receivers use a photodiode, which responds in nanoseconds, followed by an amplifier and a filter.' },
      { type: 'multi', q: 'Which statements about a silicon solar cell are true? (Select all.)', choices: [
        'Its short-circuit current is roughly proportional to the light falling on it',
        'Its open-circuit voltage falls as it gets hotter',
        'Cells in series add their currents',
        'It delivers most power at the knee of its I–V curve',
        'Its fill factor is normally greater than 1',
      ], answer: [0, 1, 3], explain: 'Current follows the light; voltage falls about 2 mV/°C as the cell warms; maximum power is at the knee. Series cells add **voltage** (parallel cells add current), and the fill factor is always below 1 — about 0.75 for a good cell.' },
      { type: 'numeric', q: 'A panel has $V_{oc}$ = 21.6 V, $I_{sc}$ = 5.2 A and a fill factor of 0.74. What is its maximum power?', answer: 83.12, unit: 'W', tolerance: 0.02, calc: '0.74*21.6*5.2', explain: '$P_{mp} = \\text{FF} \\times V_{oc} \\times I_{sc} = 0.74 \\times 21.6 \\times 5.2 = 83.1$ W.' },
      { type: 'mcq', q: 'Compared with a photodiode of the same size, a phototransistor gives…', choices: [
        'more output current for the same light, but switches more slowly',
        'less output current, but switches faster',
        'the same current and the same speed, at a lower cost',
        'a voltage instead of a current, with no need for a load',
      ], answer: 0, explain: 'The transistor multiplies the photocurrent of its base–collector junction by its gain — but that junction’s capacitance is multiplied too (the Miller effect), so it takes microseconds rather than nanoseconds to switch.' },
      { type: 'match', q: 'Match each device to the job it suits best.', pairs: [
        ['Photoresistor', 'Turning on a porch light at dusk'],
        ['Photodiode with a transimpedance amplifier', 'Receiving data from an optical fiber'],
        ['Opto-triac', 'Switching a 120 V heater from a microcontroller'],
        ['Solar cell', 'Charging a battery in a garden light'],
      ], explain: 'The LDR is slow but simple — fine for dusk. Fiber data needs the photodiode’s speed and linearity. The opto-triac isolates the logic from the AC line while firing the triac. The solar cell is the one that delivers power.' },
      { type: 'text', q: 'Light stays inside an optical fiber because the core has a higher refractive index than the cladding. What is the name of the effect? (three words)', answer: ['total internal reflection', 'total-internal reflection'], explain: '**Total internal reflection**: light meeting the boundary beyond the critical angle $\\theta_c = \\arcsin(n_2/n_1)$ is reflected back into the core completely. It only works because the core’s index is the higher one.' },
      { type: 'gen', exercise: 'photon-energy' },
    ],
  });
})();
