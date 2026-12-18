/* Lesson: Sensors for motion, distance and the environment (Analog → Conversion, Stage 8). */
(function () {
  'use strict';
  const S = EL.signalsKit.svg;
  const C = S.c;

  // Two-point calibration: the ideal line, a real sensor with offset and gain errors, and the two reference points.
  function calibrationSvg() {
    let b = '';
    const x0 = 64, y0 = 214, w = 300, h = 180;
    const X = (v) => x0 + (v / 100) * w, Y = (v) => y0 - (v / 110) * h;
    for (let v = 0; v <= 100; v += 25) {
      b += S.L(X(v), y0, X(v), y0 + 4, { color: C.muted, w: 1.2 }) + S.t(X(v), y0 + 18, String(v), { size: 11, color: C.muted, weight: 500 });
      b += S.L(x0 - 4, Y(v), x0, Y(v), { color: C.muted, w: 1.2 }) + S.t(x0 - 8, Y(v) + 4, String(v), { anchor: 'end', size: 11, color: C.muted, weight: 500 });
    }
    b += S.L(x0, y0, x0 + w + 10, y0, { color: C.ink, w: 1.4 }) + S.L(x0, y0, x0, y0 - h - 10, { color: C.ink, w: 1.4 });
    b += S.t(x0 + w / 2, y0 + 36, 'true value (°C)', { size: 11.5 });
    b += S.t(x0 - 46, y0 - h - 14, 'sensor reading', { anchor: 'start', size: 11.5 });
    // ideal and actual lines: reading = 0.969 × true + 1.2
    b += S.L(X(0), Y(0), X(100), Y(100), { color: C.muted, w: 1.6, dash: '6 5' });
    b += S.t(X(70), Y(70) + 16, 'ideal', { anchor: 'start', size: 11, color: C.muted, weight: 500 });
    b += S.L(X(0), Y(1.2), X(100), Y(98.1), { color: C.analog, w: 2.4 });
    b += S.t(X(62), Y(61.3) - 12, 'this sensor', { anchor: 'end', size: 11.5, color: C.analog });
    [[0, 1.2, 'ice water: reads 1.2'], [100, 98.1, 'boiling water: reads 98.1']].forEach(([t, r, lab], i) => {
      b += S.circ(X(t), Y(r), 5, { color: C.accent, w: 2, fill: 'var(--c-sim-bg)' });
      // the lower label sits under the line, clear of it, just above the axis
      b += S.t(X(t) + (i ? -10 : 40), i ? Y(r) - 12 : y0 - 7, lab, { anchor: i ? 'end' : 'start', size: 11, color: C.accent });
    });
    // panel on the right: the two errors
    const px = 400;
    b += S.t(px, 60, 'offset error', { anchor: 'start', size: 12.5, weight: 700 });
    b += S.t(px, 78, 'the reading at zero: +1.2', { anchor: 'start', size: 11.5, color: C.muted, weight: 500 });
    b += S.t(px, 112, 'gain (slope) error', { anchor: 'start', size: 12.5, weight: 700 });
    b += S.t(px, 130, 'slope 96.9/100 = 0.969', { anchor: 'start', size: 11.5, color: C.muted, weight: 500 });
    b += S.t(px, 164, 'correction', { anchor: 'start', size: 12.5, weight: 700 });
    b += S.t(px, 182, 'true = (reading − 1.2) / 0.969', { anchor: 'start', size: 11.5, color: C.accent, weight: 600 });
    return S.svg(620, 262, b, 'A graph of sensor reading against true temperature. The ideal line passes through the origin with slope one. This sensor reads 1.2 in ice water and 98.1 in boiling water: an offset error of 1.2 and a slope of 0.969. The correction is true value equals reading minus 1.2, divided by 0.969');
  }

  // PIR: a Fresnel lens divides the view into zones seen alternately by the two opposed elements.
  function pirSvg() {
    let b = '';
    const sx = 70, sy = 120;
    // fan of zones
    const zones = 7, a0 = -0.62, a1 = 0.62, R = 330;
    for (let k = 0; k < zones; k++) {
      const aa = a0 + ((a1 - a0) * k) / zones + 0.02, ab = a0 + ((a1 - a0) * (k + 1)) / zones - 0.02;
      const col = k % 2 ? 'var(--c-neg)' : 'var(--c-pos)';
      const d = 'M' + (sx + 20) + ' ' + sy + ' L' + (sx + 20 + R * Math.cos(aa)).toFixed(1) + ' ' + (sy + R * Math.sin(aa)).toFixed(1) + ' L' + (sx + 20 + R * Math.cos(ab)).toFixed(1) + ' ' + (sy + R * Math.sin(ab)).toFixed(1) + ' Z';
      b += '<path d="' + d + '" style="fill:' + col + ';opacity:0.13;stroke:' + col + ';stroke-width:1"/>';
    }
    // sensor body and dome lens
    b += S.rect(sx - 46, sy - 26, 46, 52, { r: 5, color: C.ink, fill: 'var(--c-panel)', w: 1.8 });
    b += S.path('M' + sx + ' ' + (sy - 22) + ' A24 24 0 0 1 ' + sx + ' ' + (sy + 22), { color: C.ink, w: 1.8, fill: 'var(--c-panel)' });
    b += S.rect(sx - 30, sy - 12, 8, 10, { fill: 'var(--c-pos)', color: 'none' }) + S.rect(sx - 30, sy + 2, 8, 10, { fill: 'var(--c-neg)', color: 'none' });
    b += S.t(sx - 50, sy + 46, 'two opposed elements', { anchor: 'start', size: 11, color: C.muted, weight: 500 });
    b += S.t(sx - 50, sy + 60, 'behind a Fresnel lens', { anchor: 'start', size: 11, color: C.muted, weight: 500 });
    // a walking person
    const px = 330, py = 92;
    b += S.circ(px, py - 22, 7, { color: C.ink, w: 2, fill: 'var(--c-sim-bg)' });
    b += S.W([[px, py - 15], [px, py + 12]], { color: C.ink }) + S.W([[px - 10, py - 2], [px, py - 8], [px + 10, py]], { color: C.ink }) + S.W([[px - 9, py + 30], [px, py + 12], [px + 8, py + 30]], { color: C.ink });
    b += S.arrow(px - 4, py + 46, px - 4, py + 86, { color: C.accent, w: 2, head: 8 });
    b += S.t(px + 8, py + 72, 'walks across the zones', { anchor: 'start', size: 11, color: C.accent });
    // output: alternating pulses
    const ox = 470, oy = 120;
    b += S.L(ox, oy, ox + 150, oy, { color: C.muted, w: 1, dash: '3 4' });
    let d = '';
    for (let i = 0; i <= 150; i++) {
      const t = i / 150;
      const v = Math.sin(t * Math.PI * 5) * Math.exp(-Math.pow((t - 0.5) / 0.3, 2));
      d += (i ? 'L' : 'M') + (ox + i) + ' ' + (oy - v * 34).toFixed(1);
    }
    b += S.path(d, { color: C.analog, w: 2.2 });
    b += S.t(ox + 75, oy - 50, 'element output', { size: 11.5 });
    b += S.t(ox + 75, oy + 60, 'warm body crossing zones:', { size: 11, color: C.muted, weight: 500 });
    b += S.t(ox + 75, oy + 74, '+ and − in turn', { size: 11, color: C.muted, weight: 500 });
    return S.svg(640, 230, b, 'A passive infrared sensor: two opposed pyroelectric elements behind a Fresnel lens, which divides the view into a fan of zones seen alternately by the plus and the minus element. A person walking across the zones heats the elements in turn, giving an alternating output, while a uniform change affects both equally and cancels');
  }

  // Smoke detectors: ionization chamber and photoelectric (light-scattering) chamber.
  function smokeSvg() {
    let b = '';
    // (a) ionization
    const ax = 40, ay = 40;
    b += S.rect(ax, ay, 230, 130, { r: 8, color: C.muted, w: 1.4, dash: '5 4' });
    b += S.L(ax + 40, ay + 30, ax + 40, ay + 104, { color: C.ink, w: 4 }) + S.L(ax + 190, ay + 30, ax + 190, ay + 104, { color: C.ink, w: 4 });
    b += S.t(ax + 40, ay + 22, '+', { size: 14, color: C.pos, weight: 700 }) + S.t(ax + 190, ay + 22, '−', { size: 14, color: C.neg, weight: 700 });
    b += S.rect(ax + 48, ay + 58, 14, 18, { r: 2, color: C.warn, w: 1.6, fill: 'var(--c-panel)' });
    b += S.t(ax + 48, ay + 92, 'source', { anchor: 'start', size: 10, color: C.warn, weight: 500 });
    [[ax + 92, ay + 46, '+'], [ax + 128, ay + 70, '−'], [ax + 104, ay + 96, '+'], [ax + 150, ay + 44, '−'], [ax + 160, ay + 90, '+'], [ax + 80, ay + 72, '−']].forEach(([x, y, s]) => (b += S.circ(x, y, 6.5, { color: s === '+' ? C.pos : C.neg, w: 1.4, fill: 'var(--c-sim-bg)' }) + S.t(x, y + 4, s, { size: 10.5, color: s === '+' ? C.pos : C.neg, weight: 700 })));
    [[ax + 120, ay + 54], [ax + 142, ay + 104]].forEach(([x, y]) => (b += S.circ(x, y, 8, { color: C.muted, w: 0, fill: 'var(--c-muted)' })));
    b += S.t(ax + 115, ay + 154, 'smoke sticks to ions: current falls', { size: 11, color: C.muted, weight: 500 });
    b += S.t(ax + 115, ay - 10, '(a) ionization chamber', { size: 12, weight: 700 });
    // (b) photoelectric: LED beam straight across, photodiode off-axis; smoke scatters light onto it
    const bx = 350, by = 40;
    b += S.rect(bx, by, 250, 130, { r: 8, color: C.muted, w: 1.4, fill: 'var(--c-panel)' });
    b += S.diode(bx + 6, by + 50, bx + 40, by + 50, { kind: 'led', len: 20 });
    b += S.t(bx + 22, by + 78, 'IR LED', { size: 10.5, color: C.muted, weight: 500 });
    b += S.L(bx + 44, by + 50, bx + 236, by + 50, { color: C.warn, w: 3, dash: '2 0' });
    b += S.rect(bx + 236, by + 40, 10, 20, { fill: 'var(--c-ink)', color: 'none' });
    b += S.t(bx + 228, by + 32, 'light trap', { anchor: 'end', size: 10.5, color: C.muted, weight: 500 });
    b += S.diode(bx + 150, by + 122, bx + 150, by + 98, { kind: 'photo', len: 20 });
    b += S.t(bx + 168, by + 116, 'photodiode', { anchor: 'start', size: 10.5, color: C.muted, weight: 500 });
    [[bx + 120, by + 52], [bx + 160, by + 48]].forEach(([x, y]) => (b += S.circ(x, y, 7, { color: C.muted, w: 0, fill: 'var(--c-muted)' })));
    b += S.arrow(bx + 124, by + 58, bx + 144, by + 92, { color: C.warn, w: 1.8, head: 7 }) + S.arrow(bx + 158, by + 56, bx + 152, by + 90, { color: C.warn, w: 1.8, head: 7 });
    b += S.t(bx + 125, by + 154, 'smoke scatters light onto the photodiode', { size: 11, color: C.muted, weight: 500 });
    b += S.t(bx + 125, by - 10, '(b) photoelectric chamber', { size: 12, weight: 700 });
    return S.svg(640, 204, b, 'Two smoke detectors. (a) An ionization chamber: a tiny radioactive source ionizes the air between two plates so a small current flows; smoke particles attach to the ions and the current falls. (b) A photoelectric chamber: an infrared LED shines across a dark chamber into a light trap, and a photodiode off to the side sees nothing until smoke particles scatter light onto it');
  }

  EL.lesson({
    id: 'more-sensors',
    subcategory: 'conversion',
    title: 'Sensors for motion, distance and the environment',
    summary: 'Calibrating a sensor with two reference points; measuring distance with ultrasound and light; capacitive touch and passive infrared detection; MEMS accelerometers, gyroscopes and magnetometers; force, pressure, humidity, gas and smoke sensors; and GPS.',
    level: 'intermediate',
    minutes: 65,
    objectives: [
      'Calibrate a sensor for offset and gain with a two-point calibration',
      'Measure distance by ultrasonic time of flight, correcting for the speed of sound, and compare optical methods',
      'Explain how capacitive touch sensors and passive infrared motion detectors work and how a microcontroller reads them',
      'Explain how a MEMS accelerometer measures acceleration and tilt, and what gyroscopes and magnetometers add',
      'Choose force, pressure, humidity, gas and smoke sensors, knowing what each actually measures',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 6, Sensors (6.1 general principles including 6.1.3 calibration; 6.3 proximity and touch: 6.3.2 ultrasonic, 6.3.3 optical distance, 6.3.4 capacitive; 6.4 movement, force and pressure: 6.4.1 PIR, 6.4.2 acceleration, 6.4.3 rotation, 6.4.5 force, 6.4.6 tilt, 6.4.8 pressure; 6.5 chemical: smoke, gas, humidity; 6.6 magnetism; 6.7 GPS)' },
      { book: 'kleitz', where: 'Chapter 15, Interfacing to the Analog World (15-12 Transducers and Signal Conditioning)' },
      { book: 'floyd', where: 'Chapter 21, Measurement, Conversion, and Control (21-2 Strain, Pressure, and Flow Rate Measurements: pressure transducers; 21-3 Motion Measurement: displacement, velocity and acceleration transducers)' },
    ],
    tags: ['sensors', 'calibration', 'ultrasonic', 'time of flight', 'capacitive sensing', 'PIR', 'accelerometer', 'MEMS', 'pressure sensor', 'humidity', 'smoke detector', 'GPS'],
    blocks: [
      { type: 'text', md:
        'A phone in your pocket carries a dozen sensors: an accelerometer and a gyroscope that know which way up it is, a magnetometer for the compass, a barometer that can tell which floor you are on, a proximity sensor that turns the screen off at your ear, a touch screen, microphones, light sensors and a GPS receiver. A car, a burglar alarm and a weather station carry more.\n\n' +
        'Behind the variety, nearly all of them turn a physical quantity into one of a few electrical changes — a **resistance**, a **capacitance**, a **charge** or a **time** — which a circuit then turns into a voltage or a count. The temperature, strain, magnetic and position sensors of [sensors and measurement](#lesson-sensors-and-measurement) work the same way; this lesson covers the rest of a designer’s toolbox, starting with how to make any of them read true.' },

      { type: 'text', md:
        '## Calibration\n\n' +
        'No sensor matches its datasheet exactly. Most errors of a *linear* sensor come in two kinds: an **offset** (it reads something when it should read zero) and a **gain error** (its slope is slightly wrong, so the error grows with the reading). [[calibration|Calibration]] measures both against known references and corrects them. It improves **accuracy** — how close the reading is to the truth; it cannot improve **resolution** or **precision** (the smallest step and the scatter between repeated readings), which the [multimeter lesson](#lesson-multimeters) explains.' },
      { type: 'figure', svg: calibrationSvg(), caption: 'Two-point calibration. Readings at two known points fix the sensor’s real line; inverting it turns any later reading into the true value.' },
      { type: 'formula', tex: 'x = x_1 + (x_2 - x_1)\\,\\frac{r - r_1}{r_2 - r_1}', where: [
        ['x', 'corrected (true) value'],
        ['r', 'raw reading from the sensor'],
        ['x_1, x_2', 'true values of the two references'],
        ['r_1, r_2', 'the sensor’s readings at those references'],
      ] },
      { type: 'steps', items: [
        { title: 'Choose two references', md: 'Pick them near the ends of the range you care about, and known more accurately than the sensor needs to be: ice water and boiling water, no weight and a test weight, a reference voltage.' },
        { title: 'Read the sensor at each', md: 'Let it settle and average several readings, so noise does not end up in the calibration.' },
        { title: 'Work out gain and offset', md: 'The gain is $(r_2 - r_1)/(x_2 - x_1)$. Store both, in a microcontroller’s non-volatile memory or as trimmer settings.' },
        { title: 'Check a third point', md: 'Try one in the middle: if it is still out, the sensor is not linear and needs more points or a lookup table.' },
        { title: 'Record and repeat', md: 'Note the date and recalibrate at intervals: sensors drift with age and temperature.' },
      ] },
      { type: 'callout', kind: 'tip', title: 'One point is often enough', md: 'If only the offset matters, one reference will do: the **tare** button on a kitchen scale zeroes the offset with the bowl on, and an accelerometer can be zeroed by laying it flat. Gain needs a second point.' },
      { type: 'check', question: { type: 'numeric', q: 'A pressure sensor reads 0.12 bar when open to a 0 bar (gauge) reference and 2.07 bar on a 2.00 bar reference. Assuming it is linear, what is the true pressure when it reads 1.50 bar?', answer: 1.415, unit: 'bar', tolerance: 0.02, calc: '2*(1.5-0.12)/(2.07-0.12)', hint: 'Use $x = x_1 + (x_2 - x_1)(r - r_1)/(r_2 - r_1)$ with $x_1 = 0$.', explain: '$x = 0 + 2.00 \\times (1.50 - 0.12)/(2.07 - 0.12) = 2.00 \\times 1.38/1.95 = 1.42$ bar. The raw reading was 6 % high.' } },

      { type: 'text', md:
        '## Distance: sound and light\n\n' +
        '### Ultrasonic ranging\n\n' +
        'Bats and parking sensors use the same trick: send a short burst of sound and time its echo. An [[ultrasonic transducer]] — a piezo element tuned to about 40 kHz, far above hearing — sends eight or so cycles; the same or a second transducer listens for the echo. The [[time of flight|time of flight]] covers the distance twice:' },
      { type: 'formula', tex: 'd = \\frac{c\\,t}{2} \\qquad c \\approx 331.3 + 0.606\\,T\\ \\ \\text{m/s}', where: [
        ['d', 'distance to the target, m'],
        ['t', 'time from the burst to the echo, s'],
        ['c', 'speed of sound in air, m/s'],
        ['T', 'air temperature, °C (343 m/s at 20 °C)'],
      ] },
      { type: 'text', md:
        'Common modules take a trigger pulse from a microcontroller and return an **echo pulse** whose width equals the round-trip time, about 5.8 µs per millimeter. The speed of sound changes by about 0.18 % per °C, so a ranger that assumes 343 m/s reads a few percent long on a cold day — a temperature sensor fixes it. Beams are 15–30° wide; very close targets (inside 2–3 cm, while the transducer is still ringing), soft surfaces that absorb sound and surfaces at a steep angle that reflect it away all return no echo.' },
      { type: 'sim', id: 'ultrasonic-ranger', params: { d: 1, T: -10, compensate: false }, caption: 'An ultrasonic ranger at −10 °C that assumes 343 m/s. Ping it: the echo returns later than the microcontroller expects, so it reads about 5 % long. Turn on temperature correction, then move the wall.' },
      { type: 'example', title: 'Reading an echo', problem: 'An ultrasonic module returns an echo pulse 11.66 ms wide. The air is at 25 °C. How far away is the target, and what would a program that assumes 343 m/s report?', steps: [
        '$c = 331.3 + 0.606 \\times 25 = 346.5$ m/s.',
        '$d = c t/2 = 346.5 \\times 0.01166/2 =$ **2.020 m**.',
        'Assuming 343 m/s: $343 \\times 0.01166/2 = 2.000$ m — 2 cm (1 %) short, because the warm air carried the sound faster than assumed.',
      ] },
      { type: 'keys', title: 'Distance from an 11.66 ms echo at 25 °C', calc: '(331.3+0.606*25)*11.66e-3/2', unit: 'm' },
      { type: 'text', md:
        '### Light\n\n' +
        'Light is a million times faster, so timing it needs nanoseconds: it covers 30 cm per nanosecond, or 6.7 ns per meter there and back. **Infrared triangulation** sensors avoid the timing: an IR LED projects a spot, and a lens images the spot onto a position-sensitive detector a short distance away. As the target moves, the angle — and the spot’s position on the detector — changes. Their output voltage falls roughly as 1/distance over perhaps 10–80 cm, so it needs linearizing. **Optical time-of-flight** chips do time the light, with very fast single-photon detectors, and measure to a few meters with millimeter resolution; the same principle, scanned, is lidar.' },

      { type: 'text', md:
        '## Touch and presence\n\n' +
        '### Capacitive sensing\n\n' +
        'A metal pad under a plastic cover has a few picofarads of capacitance to its surroundings. A finger is a conductor connected (loosely) to ground, so bringing it near adds a few more. [[capacitive sensing|Capacitive sensing]] measures that change. The simplest way for a microcontroller: charge the pad through a large resistor and count clock cycles until its voltage crosses the input’s threshold. More capacitance, longer count.' },
      { type: 'formula', tex: 't = RC\\,\\ln\\frac{V_{DD}}{V_{DD} - V_{th}} \\quad (= RC\\ln 2 \\text{ for } V_{th} = V_{DD}/2)', where: [
        ['t', 'time for the pad voltage to reach the threshold'],
        ['R', 'charging resistor, typically 1–10 MΩ'],
        ['C', 'pad capacitance plus the finger’s'],
        ['V_{th}', 'the input pin’s switching threshold'],
      ] },
      { type: 'sim', id: 'capacitive-touch', params: { dist: 10, R: 1e6 }, caption: 'A touch pad read by timing. Move the finger toward the pad: its extra capacitance slows the charging, and past the threshold count the microcontroller registers a touch.' },
      { type: 'text', md:
        'With 1 MΩ and 10 pF, $t = 1\\ \\text{M}\\Omega \\times 10\\ \\text{pF} \\times 0.693 = 6.9\\ \\mu\\text{s}$; a finger adding 5 pF stretches it to 10.4 µs, a 50 % change that is easy to detect. Real sensors keep tracking the untouched **baseline**, because it drifts with temperature, humidity and nearby objects. Dedicated controllers measure charge transfer instead and handle dozens of pads, sliders and wheels. A phone’s **projected-capacitance** screen is a grid of transparent row and column electrodes whose mutual capacitance a finger reduces, which is how it finds several fingers at once; older **resistive** screens were two conductive films pressed together.' },
      { type: 'text', md:
        '### Passive infrared motion sensors\n\n' +
        'Everything warm glows in the far infrared, people at a wavelength of about 10 µm. A [[passive infrared sensor]] (PIR) does not send anything out: it watches for changes in that glow. Its element is a **pyroelectric** crystal, which produces a charge when its *temperature changes* — so it responds to change only, never to a steady scene. Two elements are wired in opposition: a change that reaches both (the sun coming out, the furnace turning on) cancels. A **Fresnel lens**, a molded plastic window with many small facets, splits the view into a fan of zones seen alternately by one element and the other. A person walking across the zones heats them in turn, giving an alternating signal, which a built-in JFET buffers and an amplifier and comparator turn into a logic output held high for a set time.' },
      { type: 'figure', svg: pirSvg(), caption: 'A PIR sensor sees movement, not presence. Someone sitting still produces no change and is not detected — which is why motion-sensing lights go off in quiet meetings.' },

      { type: 'text', md:
        '## Motion: accelerometers, gyroscopes and magnetometers\n\n' +
        '[[MEMS]] (micro-electro-mechanical systems) are tiny machines etched in silicon alongside their electronics. In a MEMS [[accelerometer]] a **proof mass**, a few tenths of a millimeter across, hangs on thin silicon springs. Fingers on the mass interleave with fixed fingers, forming two capacitors. When the chip accelerates, the springs must push the mass along with it, so it lags by a few nanometers; one capacitor grows and the other shrinks, and the chip converts the difference into a voltage or a digital reading.\n\n' +
        'Gravity pulls the proof mass just as acceleration does, so an accelerometer at rest reads **1 g** straight up. That makes it a tilt sensor: the share of gravity along each axis gives the angle.' },
      { type: 'formula', tex: 'x = \\frac{m a}{k} \\qquad \\theta = \\arcsin\\frac{a_x}{g} = \\arctan\\frac{a_x}{a_z}', where: [
        ['x', 'displacement of the proof mass'],
        ['m, k', 'proof mass and spring stiffness'],
        ['a', 'acceleration along the sensing axis'],
        ['\\theta', 'tilt from level (at rest)'],
        ['a_x, a_z', 'readings on the x and z axes, in g'],
      ] },
      { type: 'sim', id: 'mems-accelerometer', params: { tilt: 20, accel: 0, vib: false }, caption: 'Inside a MEMS accelerometer. Tilt the chip: gravity’s share along x moves the proof mass and unbalances the two capacitors. Then push it sideways — the reading cannot tell a push from a tilt.' },
      { type: 'example', title: 'Tilt from an analog accelerometer', problem: 'An analog accelerometer on a 3.3 V supply gives 1.650 V at 0 g with a sensitivity of 330 mV/g. At rest, its x output reads 1.815 V and its z output 1.936 V. Find the tilt.', steps: [
        '$a_x = (1.815 - 1.650)/0.330 = 0.500$ g; $a_z = (1.936 - 1.650)/0.330 = 0.867$ g.',
        'From x alone: $\\theta = \\arcsin 0.500 =$ **30.0°**.',
        'Using both: $\\theta = \\arctan(0.500/0.867) = 30.0°$. The two-axis form is better near 90°, where arcsin changes very little per degree, and it does not need the sensitivity to be exactly right.',
      ] },
      { type: 'compare', items: [
        { title: 'Accelerometer', md: '* Measures acceleration, including gravity (g)\n* Gives tilt when still\n* Confused by movement and vibration' },
        { title: '[[gyroscope|Gyroscope]]', md: '* A vibrating MEMS mass feels a Coriolis force when the chip turns\n* Measures rate of rotation (°/s)\n* Angle needs integrating, so it slowly drifts' },
        { title: 'Magnetometer', md: '* Hall or magnetoresistive sensors on three axes\n* Measures the Earth’s field (25–65 µT): a compass\n* Upset by nearby iron, magnets and currents' },
      ] },
      { type: 'text', md:
        'An **inertial measurement unit** puts all three in one package, and software fuses them: the gyroscope follows quick turns, the accelerometer corrects its slow drift in tilt, the magnetometer corrects its drift in heading. That is how drones fly level and phones know which way they face.' },
      { type: 'check', question: { type: 'numeric', q: 'An accelerometer lying still reads $a_x$ = 0.26 g along an axis that is level when the board is level. What angle is the board tilted by?', answer: 15.07, unit: '°', tolerance: 0.02, calc: 'asin(0.26)', hint: 'At rest, $\\sin\\theta = a_x/g$.', explain: '$\\theta = \\arcsin(0.26) = 15.1°$.' } },

      { type: 'text', md:
        '## Force and pressure\n\n' +
        'A [[force-sensitive resistor]] (FSR) is a thin sandwich of polymer films whose resistance falls as it is pressed: from megohms untouched to a few kilohms under a finger and a few hundred ohms under a firm press. Wire it in a divider. It is cheap and flat, but it varies by 10 % or more between parts and creeps under a steady load: good for “is it pressed, and roughly how hard”, not for weighing (use a [[load cell]] for that).\n\n' +
        'Most **pressure sensors** are a thin silicon diaphragm with four piezoresistors diffused into it, connected as a [Wheatstone bridge](#lesson-wheatstone-bridge): pressure bends the diaphragm, two resistors stretch and two compress, and the bridge gives a few tens of millivolts. Amplified and temperature-compensated versions give a ready-made voltage or a digital reading. Three references are used:\n\n' +
        '* **Absolute**: against a vacuum sealed behind the diaphragm — barometers and altimeters. Near sea level the air pressure falls by about 12 Pa per meter of height, so a good barometer chip can tell one stair from the next.\n' +
        '* **Gauge**: against the surrounding atmosphere — tire pressure, water depth.\n' +
        '* **Differential**: between two ports — air flow across a filter or an orifice.' },

      { type: 'text', md:
        '## The environment: humidity, gas and smoke\n\n' +
        '**Humidity** sensors are capacitors with a polymer dielectric that absorbs water vapor: as the relative humidity rises, the dielectric constant and the capacitance rise. Digital chips combine one with a temperature sensor and report both, typically to ±2–3 % RH.\n\n' +
        '**Gas** sensors of the common hobby kind are a film of tin dioxide kept at a few hundred degrees by a heater that draws a few hundred milliwatts. Reducing gases — carbon monoxide, methane, alcohol, smoke — react with oxygen on its surface and lower its resistance. They need minutes to warm up, respond to many gases at once and drift with humidity, so they indicate “something is there” rather than measuring a concentration. Carbon monoxide alarms use **electrochemical** cells, which are selective and draw almost no power.\n\n' +
        '**Smoke** detectors come in two kinds. **Ionization** detectors use a tiny sealed radioactive source to make the air in a chamber conduct a minute current; smoke particles attach to the ions and the current drops. They respond fastest to flaming fires with small particles. **Photoelectric** detectors shine an infrared LED across a dark chamber; the photodiode is off to the side and sees nothing until smoke scatters light onto it. They respond best to smoldering fires with large particles, and give fewer false alarms from cooking — one reason they are preferred near kitchens.' },
      { type: 'figure', svg: smokeSvg(), caption: 'The two kinds of smoke detector. Smoke lowers the current in an ionization chamber, and raises the light on the photodiode in a photoelectric one.' },
      { type: 'callout', kind: 'safety', title: 'Life-safety sensors are not projects', md: 'Use certified smoke, heat and carbon monoxide alarms, fitted and tested as their instructions say; a home-made detector built from a hobby gas sensor is no substitute. Do not open the chamber of an ionization smoke detector, which holds a sealed radioactive source; dispose of old ones as local rules require.' },

      { type: 'text', md:
        '## Position: GPS\n\n' +
        'A **GPS** receiver is a time-of-flight sensor on a planetary scale. Each satellite, about 20,000 km up, broadcasts its position and the exact time from its atomic clock. The receiver measures when each signal arrives; multiplied by the speed of light, the delays give distances to the satellites, and four satellites fix the receiver’s three coordinates *and* the error of its own cheap clock. A timing error of 1 µs would be 300 m, so the whole system lives on nanoseconds. A simple module gives a position to within a few meters and talks to a microcontroller over a serial port, sending lines of text (NMEA sentences) once a second. It needs a view of the sky, and from cold may take half a minute or more to get its first fix. Other systems (Galileo, GLONASS, BeiDou) work the same way, and modern receivers use them all.' },
      { type: 'keypoints', items: [
        'Two-point calibration corrects offset and gain: $x = x_1 + (x_2 - x_1)(r - r_1)/(r_2 - r_1)$. It improves accuracy, not resolution or precision.',
        'Ultrasonic rangers time a 40 kHz echo: $d = ct/2$, with $c \\approx 331.3 + 0.606T$ m/s. Optical sensors use triangulation or nanosecond timing.',
        'Capacitive sensing measures the few picofarads a finger adds, often by timing an RC charge ($t = RC\\ln 2$ to half-supply).',
        'PIR sensors respond to changes in infrared from warm bodies moving across the Fresnel-lens zones; still people are invisible to them.',
        'A MEMS accelerometer’s proof mass shifts between capacitor plates; at rest it measures gravity, so $\\theta = \\arcsin(a_x/g)$. Gyroscopes measure rotation rate; magnetometers the Earth’s field.',
        'FSRs are rough force indicators; pressure sensors are piezoresistive bridges, absolute, gauge or differential. Humidity: capacitive; gas: heated metal oxide; smoke: ionization or light scattering. GPS times signals from four or more satellites.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'A thermometer reads 0.8 °C in melting ice and 99.2 °C in boiling water (taken as 100.0 °C). What is the true temperature when it reads 50.0 °C?', answer: 50, unit: '°C', tolerance: 0.01, calc: '100*(50-0.8)/(99.2-0.8)', explain: '$x = 100 \\times (50.0 - 0.8)/(99.2 - 0.8) = 100 \\times 49.2/98.4 = 50.0$ °C. Offset and gain errors happen to cancel exactly at mid-scale here.' },
      { type: 'mcq', q: 'Which of these can calibration improve?', choices: [
        'Accuracy: how close the readings are to the true value',
        'Resolution: the smallest change the sensor can show',
        'Precision: the scatter between repeated readings of the same thing',
        'All three equally',
      ], answer: 0, explain: 'Calibration removes systematic errors such as offset and gain, so it improves accuracy. Resolution is set by the converter and the display, and scatter by noise; averaging can help the scatter, calibration cannot.' },
      { type: 'numeric', q: 'An ultrasonic module at 20 °C (343 m/s) returns an echo 4.2 ms after the burst. How far away is the target?', answer: 0.7203, unit: 'm', tolerance: 0.01, calc: '343*4.2e-3/2', explain: '$d = ct/2 = 343 \\times 0.0042/2 = 0.720$ m. The sound travels there and back, hence the 2.' },
      { type: 'numeric', q: 'What is the speed of sound in air at 35 °C?', answer: 352.5, unit: 'm/s', tolerance: 0.005, calc: '331.3+0.606*35', explain: '$c = 331.3 + 0.606 \\times 35 = 352.5$ m/s, about 2.6 % faster than at 20 °C.' },
      { type: 'numeric', q: 'A touch pad of 12 pF is charged through 2.2 MΩ to a threshold of half the supply. How long does it take?', answer: 18.3, unit: 'µs', tolerance: 0.02, calc: [{ expr: '2.2e6*12e-12*ln(2)', unit: 's' }], explain: '$t = RC\\ln 2 = 2.2\\ \\text{M}\\Omega \\times 12\\ \\text{pF} \\times 0.693 = 18.3\\ \\mu\\text{s}$. A finger adding a few picofarads lengthens it noticeably.' },
      { type: 'tf', q: 'A PIR sensor will detect a person who walks into a room and then sits completely still.', answer: false, explain: 'A pyroelectric element responds only to *changes* in the infrared it receives. A still person causes no change after the first moment, so the sensor stops responding — motion lights time out on people who sit still.' },
      { type: 'mcq', q: 'Why does a MEMS accelerometer read about 1 g along its vertical axis while it sits still on a desk?', choices: [
        'The desk pushes the chip up against gravity, so the proof mass sags on its springs exactly as if the chip were accelerating upward at 1 g',
        'It is a fault: a still accelerometer should read zero on every axis',
        'It measures the Earth’s magnetic field as well',
        'The proof mass is charged and attracted by the Earth',
      ], answer: 0, explain: 'An accelerometer cannot tell gravity from acceleration. On the desk the chip is held up against gravity, and its proof mass sags just as it would if the chip were accelerating upward at 1 g in free space. That is what makes it a tilt sensor.' },
      { type: 'match', q: 'Match each sensor to what it actually responds to.', pairs: [
        ['Gyroscope', 'Rate of rotation'],
        ['Capacitive humidity sensor', 'Water absorbed into a polymer dielectric'],
        ['Metal-oxide gas sensor', 'Reducing gases lowering a heated film’s resistance'],
        ['Photoelectric smoke detector', 'Light scattered by particles onto a photodiode'],
        ['Absolute pressure sensor', 'Pressure against a sealed vacuum'],
      ], explain: 'Each turns its quantity into a change of capacitance, resistance, light or bridge voltage; knowing which tells you what can fool it.' },
      { type: 'numeric', q: 'An analog accelerometer has 1.65 V at 0 g and 0.33 V/g. At rest its x output reads 1.40 V. What is the tilt about the y axis (its magnitude, in degrees)?', answer: 49.25, unit: '°', tolerance: 0.02, calc: [{ expr: '(1.65-1.40)/0.33', label: '$|a_x|$ in g' }, { expr: 'asin(Ans)', label: 'tilt' }], explain: '$|a_x| = (1.65 - 1.40)/0.33 = 0.758$ g, so $\\theta = \\arcsin 0.758 = 49.3°$ (the sign shows which way it tilts).' },
      { type: 'gen', exercise: 'ultrasonic-distance' },
    ],
  });
})();
