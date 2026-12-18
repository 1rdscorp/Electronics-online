/* Lesson: Sensors, transducers and measurement (Analog → Data conversion & measurement). */
(function () {
  'use strict';
  const EL = window.EL;
  const S = EL.ac2Svg;
  const X = EL.convKit.svg;
  const c = S.c;

  /* A 4–20 mA loop: two-wire transmitter, long cable, 24 V supply, 250 Ω receiver resistor. */
  function loopSvg(narrow) {
    let s = '';
    const xr = narrow ? 250 : 380, k = xr - 380; // right-hand end of the cable; k shifts the receiver
    const mid = (140 + xr) / 2;
    // transmitter
    s += S.rect(20, 40, 120, 110, c.ink, 'var(--c-panel)', 8, 1.6);
    s += S.t(80, 62, 'transmitter', c.ink, 'middle', 12.5, 700);
    s += S.circle(52, 108, 16, c.analog, 2, 'var(--c-sim-bg)') + S.t(52, 113, 'T', c.analog, 'middle', 13, 700);
    s += S.t(52, 140, 'sensor', c.muted, 'middle', 10.5, 600);
    s += S.circle(104, 108, 16, c.wire, 2, 'var(--c-sim-bg)') + S.arrow(104, 120, 104, 97, c.ink, 1.8, 7);
    s += S.t(104, 140, '4–20 mA', c.muted, 'middle', 10.5, 600);
    // cable
    s += S.line(140, 60, xr, 60, c.wire, 2.4) + S.line(140, 130, xr, 130, c.wire, 2.4);
    const sq = narrow ? [236, 160] : [255, 240], up = narrow ? [152, 192] : [170, 220], dn = narrow ? [240, 200] : [330, 280];
    s += S.path('M' + sq[0] + ' 52 q8 8 0 16' + (narrow ? '' : ' q-8 8 0 16'), c.muted, 1.2) + S.path('M' + sq[1] + ' 122 q8 8 0 16', c.muted, 1.2);
    if (narrow) s += S.t(mid, 92, 'two wires,', c.muted, 'middle', 10.5, 600) + S.t(mid, 106, '1,000 ft or more', c.muted, 'middle', 10.5, 600);
    else s += S.t(mid, 96, 'two wires, 1,000 ft or more', c.muted, 'middle', 11.5, 600);
    s += S.arrow(up[0], 50, up[1], 50, c.accent, 2, 8) + S.t((up[0] + up[1]) / 2, 42, 'I', c.accent, 'middle', 12, 700);
    s += S.arrow(dn[0], 140, dn[1], 140, c.accent, 2, 8);
    // supply and receiver
    const X1 = 420 + k;
    s += S.line(xr, 60, X1, 60) + S.line(X1, 60, X1, 74);
    s += S.line(X1 - 12, 74, X1 + 12, 74, c.wire, 2.6) + S.line(X1 - 7, 82, X1 + 7, 82, c.wire, 4) + S.t(X1 + 22, 82, '24 V', c.pos || 'var(--c-pos)', 'start', 12, 700);
    s += S.line(X1, 82, X1, 96);
    s += S.res(X1, 96, X1, 150, c.analog) + S.t(X1 + 16, 126, '250 Ω', c.ink, 'start', 12, 700);
    s += S.line(X1, 150, X1, 160) + S.line(xr, 160, X1, 160) + S.line(xr, 130, xr, 160);
    s += S.dot(X1, 96, c.wire, 3.2) + S.dot(X1, 150, c.wire, 3.2);
    s += S.line(X1, 96, X1 + 80, 96, c.analog, 1.8) + S.line(X1, 150, X1 + 80, 150, c.analog, 1.8);
    s += S.t(X1 + 86, 118, '1–5 V', c.analog, 'start', 12.5, 700) + S.t(X1 + 86, 134, 'to ADC', c.muted, 'start', 11, 600);
    const alt = 'Four to twenty milliamp current loop: a two-wire transmitter, a long cable, a 24 volt supply and a 250 ohm receiver resistor that turns the current into 1 to 5 volts';
    return narrow ? S.svg(430, 175, alt, s, 430) : S.svg(570, 175, alt, s);
  }

  /* Photodiode with a transimpedance amplifier. */
  function tiaSvg() {
    let s = '';
    const oa = X.opamp(170, 95, 70, 64);
    s += oa.svg;
    // photodiode from the − input to ground, cathode up: the photocurrent flows cathode → anode inside the
    // diode, so it leaves the − node and is supplied through R_f, which makes V_out = +I_p·R_f
    const px = 120, y1 = oa.inM[1];
    s += S.line(px, y1, 170, y1) + S.dot(px, y1, c.wire, 3.2);
    s += S.line(px, y1, px, 100);
    s += S.path('M' + (px - 11) + ' 122 L' + (px + 11) + ' 122 L' + px + ' 104 Z', c.ink, 1.8, 'var(--c-panel)');
    s += S.line(px - 11, 104, px + 11, 104, c.ink, 2.2);
    s += S.line(px, 122, px, 140) + X.ground(px, 140);
    s += S.arrow(76, 92, 100, 106, c.warn, 1.8, 7) + S.arrow(70, 106, 94, 120, c.warn, 1.8, 7);
    s += S.t(62, 86, 'light', c.warn, 'end', 11.5, 700);
    s += S.arrow(px - 10, 38, px - 10, 68, c.accent, 1.6, 7) + S.t(px - 16, 58, S.sub('I', 'p'), c.accent, 'end', 12, 700);
    // + input to ground
    s += S.line(170, oa.inP[1], 156, oa.inP[1]) + S.line(156, oa.inP[1], 156, oa.inP[1] + 12) + X.ground(156, oa.inP[1] + 12);
    // feedback
    s += S.line(px, y1, px, 30) + S.line(px, 30, 180, 30) + S.res(180, 30, 240, 30, c.analog) + S.line(240, 30, 262, 30) + S.line(262, 30, 262, oa.out[1]);
    s += S.t(210, 20, S.sub('R', 'f'), c.ink, 'middle', 12.5, 700);
    s += S.line(oa.out[0], oa.out[1], 300, oa.out[1]) + S.dot(262, oa.out[1], c.wire, 3.2) + X.term(304, oa.out[1]);
    s += S.t(310, oa.out[1] + 5, S.sub('V', 'out') + ' = I', c.analog, 'start', 13, 700).replace('= I</text>', '= I<tspan dy="3" style="font-size:0.78em">p</tspan><tspan dy="-3"> × R</tspan><tspan dy="3" style="font-size:0.78em">f</tspan></text>');
    s += S.t(178, 152, 'virtual ground: the diode sees 0 V', c.muted, 'start', 11, 600);
    return S.svg(460, 170, 'Photodiode connected between the inverting input and ground, with feedback resistor R-f: a transimpedance amplifier whose output is the photocurrent times R-f', s);
  }

  /* LVDT: one primary, two secondaries in series opposition, a movable core. */
  function lvdtSvg() {
    let s = '';
    const y = 60;
    s += S.ind(60, y, 140, y, c.field) + S.ind(170, y, 250, y, c.field) + S.ind(280, y, 360, y, c.field);
    s += S.t(100, y - 26, 'secondary 1', c.muted, 'middle', 11, 600) + S.t(210, y - 26, 'primary (AC)', c.field, 'middle', 11, 700) + S.t(320, y - 26, 'secondary 2', c.muted, 'middle', 11, 600);
    s += S.rect(150, y + 18, 120, 14, c.ink, 'var(--c-accent)', 3, 1.4).replace('fill:var(--c-accent)', 'fill:var(--c-accent);fill-opacity:0.35');
    s += S.line(270, y + 25, 330, y + 25, c.ink, 2.4) + S.arrow(300, y + 44, 340, y + 44, c.accent, 1.8, 7) + S.arrow(300, y + 44, 260, y + 44, c.accent, 1.8, 7);
    s += S.t(300, y + 62, 'core moves with the object', c.accent, 'middle', 11, 700);
    s += S.t(210, y + 9, 'iron core', c.ink, 'middle', 10.5, 700).replace('y="' + (y + 9) + '"', 'y="' + (y + 29) + '"');
    s += S.t(210, 136, 'V', c.ink, 'middle', 12.5, 700).replace('V</text>', 'V<tspan dy="3" style="font-size:0.78em">out</tspan><tspan dy="-3"> = V₁ − V₂: zero at the center, phase shows the side</tspan></text>');
    return S.svg(420, 150, 'LVDT: a primary coil between two secondary coils connected in opposition, with a movable iron core; the output is zero at the center and grows with displacement', s);
  }

  EL.lesson({
    id: 'sensors-and-measurement',
    subcategory: 'conversion',
    title: 'Sensors, transducers and measurement',
    summary: 'Turning temperature, strain, position, light and flow into voltages an ADC can read — and getting those voltages safely and accurately to the converter.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Describe the measurement chain from transducer through signal conditioning to the converter',
      'Compare thermocouples, RTDs, thermistors and IC sensors, and apply cold-junction compensation',
      'Calculate the output of a strain-gauge bridge and explain why half and full bridges reject temperature',
      'Explain how potentiometers, LVDTs, optical encoders, Hall sensors and photodiodes measure position, motion and light',
      'Scale a 4–20 mA loop signal and outline how sensors close a power-control loop',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 21, sections 21-1 Temperature Measurement, 21-2 Strain, Pressure, and Flow Rate Measurements, 21-3 Motion Measurement and 21-6 Power-Control Circuits' },
      { book: 'grob', where: 'Chapter 2, section 2-1 (thermistors among resistor types); Chapter 13, section 13-9 The Hall Effect' },
      { book: 'terrell', where: 'Chapter 8 (the converter that ends the chain)' },
      { book: 'scherz', where: 'Chapter 6, Sensors (6.2 Temperature: 6.2.1 thermistors, 6.2.2 thermocouples, 6.2.3 RTDs, 6.2.4 analog output thermometer ICs, 6.2.5 digital thermometer ICs)' },
      { book: 'kleitz', where: 'Chapter 15, Interfacing to the Analog World (15-12 Transducers and Signal Conditioning)' },
    ],
    tags: ['sensor', 'transducer', 'thermocouple', 'RTD', 'thermistor', 'strain gauge', 'bridge', 'LVDT', 'encoder', 'Hall effect', 'photodiode', '4–20 mA'],
    blocks: [
      { type: 'text', md:
        'A [[transducer]] turns one form of energy into another; a **sensor** is a transducer whose job is to report a quantity — temperature, force, position, light. Most sensors give you something awkward: a few microvolts, a resistance that changes by a fraction of a percent, a current of nanoamps. Before an [ADC](#lesson-adc) can read it, it needs [[signal conditioning]]: a bridge to turn resistance into voltage, an amplifier to raise it to volts, a filter to remove noise, and often a correction for the sensor\'s curve.\n\n' +
        '**Sensor → conditioning → converter → display or controller.** This lesson walks through the common sensors and the conditioning each one needs. As you go, notice how often the [Wheatstone bridge](#lesson-wheatstone-bridge) and the op-amp reappear.' },

      { type: 'text', md:
        '## Temperature: four sensors, four personalities\n\n' +
        '**Thermocouple.** Join two different metals at one end and a small voltage appears between the free ends, growing with temperature: the [[Seebeck effect]]. A [[thermocouple]] is just that junction, welded into a bead. It is cheap, tough, tiny and works from cryogenic temperatures to over 1000 °C (about 1800 °F) — but its output is small (a type K gives about **41 µV/°C**) and, crucially, it measures a **difference**. Where the thermocouple wires meet the copper of your instrument, a second junction forms. The voltage you read is the hot junction\'s EMF **minus** that of this cold junction.\n\n' +
        'So the instrument must know its own terminal temperature and add the missing piece back. That is [[cold-junction compensation]] (CJC): a second sensor — often a thermistor or IC sensor — measures the terminal block, and the electronics add the EMF a thermocouple would make at that temperature.' },
      { type: 'example', title: 'Why the cold junction matters',
        problem: 'A type K thermocouple sits in a 300 °C oven; its terminals are at 25 °C. Type K tables give 12.21 mV at 300 °C and 1.00 mV at 25 °C (both relative to 0 °C). What does the meter measure, and what would it display without compensation?',
        steps: [
          'Measured: $12.21 - 1.00 = 11.21$ mV — the difference between the two junctions.',
          'With CJC: the meter adds the 1.00 mV for its 25 °C terminals: 12.21 mV → **300 °C**.',
          'Without: it looks up 11.21 mV as if the reference were at 0 °C. The table gives about **276 °C** — 24 °C low, roughly the terminal temperature.',
        ],
        answer: '11.21 mV at the terminals; 300 °C with compensation, about 276 °C without.' },
      { type: 'text', md:
        '**RTD.** A [[resistance temperature detector]] is a fine platinum wire or film whose resistance rises steadily with temperature. The standard **Pt100** is 100 Ω at 0 °C and rises by about 0.385 Ω per °C. Platinum is stable, repeatable and almost linear, which makes RTDs the choice for accurate work from −200 to about 600 °C. Two details matter: the lead wires add their own resistance, so precise RTDs are measured with **three or four wires**; and the measuring current heats the sensor, so it is kept to about 1 mA.\n\n' +
        '**Thermistor.** A [[thermistor]] is a bead of metal-oxide ceramic. The common **NTC** type falls in resistance as it warms — by about 4 % per °C near room temperature, ten times the RTD\'s relative change. Very sensitive and cheap, but strongly non-linear and limited to roughly −40 to 150 °C. It usually sits in a voltage divider, with software turning the voltage into temperature with the β equation or a table.\n\n' +
        '**IC sensor.** A [[temperature sensor IC]] uses the fact that the difference between the base-emitter voltages of two transistors run at different current densities is proportional to absolute temperature. The chip amplifies and calibrates it into a tidy output such as 10 mV/°C or 1 µA/K — linear and ready to use, but only from about −55 to 150 °C, and it needs a supply.' },
      { type: 'formula', tex: 'R_T \\approx R_0 (1 + \\alpha T) \\quad R_T = R_{25} \\cdot \\text{exp} \\left( \\frac{\\beta}{T_K} - \\frac{\\beta}{298.15} \\right)', caption: 'Left: RTD (good to a fraction of a degree near 0–100 °C). Right: NTC thermistor β model, with $T_K$ in kelvin.',
        where: [['R_0', 'RTD resistance at 0 °C (100 Ω for a Pt100)'], ['\\alpha', 'temperature coefficient, 0.00385 per °C for standard platinum'], ['T', 'temperature in °C'], ['R_{25}', 'thermistor resistance at 25 °C'], ['\\beta', 'thermistor constant, typically 3000–4500 K'], ['T_K', 'temperature in kelvin (°C + 273.15)']] },
      { type: 'sim', id: 'temp-sensors', caption: 'Pick a sensor and move the temperature. Compare each curve with the straight dashed line; for the thermocouple, move the cold junction and switch compensation off.' },
      { type: 'table', head: ['Sensor', 'Output', 'Range', 'Linearity', 'Best for'],
        rows: [
          ['Thermocouple (type K)', '≈ 41 µV/°C', '−200 to 1250 °C', 'Fair; tables or polynomials', 'High temperatures, rugged and fast'],
          ['RTD (Pt100)', '+0.385 Ω/°C', '−200 to 600 °C', 'Very good', 'Accuracy and stability'],
          ['NTC thermistor', 'About −4 %/°C', '−40 to 150 °C', 'Poor (exponential)', 'Cheap, very sensitive, narrow range'],
          ['IC sensor', '10 mV/°C, 1 µA/K…', '−55 to 150 °C', 'Excellent', 'Board temperature, simple circuits'],
        ], caption: 'Typical figures; individual parts vary.' },
      { type: 'callout', kind: 'safety', title: 'Thermocouples on live equipment', md:
        'A thermocouple bead is bare metal, and its wires lead straight back to your instrument. Taped to a line-powered heater, a power transistor\'s tab or a motor winding, it can bring **line voltage to the meter and to you**. Use insulated or grounded-sheath probes, an instrument with isolated inputs rated for the job, and never attach or move a sensor on a circuit that is powered.' },
      { type: 'check', question: { type: 'numeric', q: 'Using $R_T \\approx R_0(1 + \\alpha T)$ with α = 0.00385 /°C, what is the resistance of a Pt100 at 80 °C?', answer: 130.8, unit: 'Ω', tolerance: 0.01, calc: '100*(1+3.85e-3*80)',
        explain: '$100 \\times (1 + 0.00385 \\times 80) = 100 \\times 1.308 = 130.8$ Ω. (The full platinum equation gives 130.9 Ω.)' } },

      { type: 'text', md:
        '### IC temperature sensors and fitting the signal to the converter\n\n' +
        'IC sensors come in three flavors. **Voltage-output** parts give a fixed number of millivolts per degree — commonly 10 mV/°C, and often with an offset (for example 500 mV at 0 °C) so that a single-supply part can still report temperatures below zero. **Current-output** parts (1 µA/K) suit long wires, because a current is not changed by the cable’s resistance. **Digital** parts contain their own converter and send the temperature over a serial bus (1-Wire, I²C or SPI), typically to ±0.5 °C, and several can share one pair of wires. Whatever the type, the chip measures *its own* temperature: glue or clamp it to what you care about, and keep its supply current low so it does not warm itself.\n\n' +
        'An analog sensor still has to be matched to the [[analog-to-digital converter|ADC]] that reads it. Two choices make life easy. Pick the converter’s reference so that **one step is a round number of degrees**: with a 10 mV/°C sensor and an 8-bit converter, a 2.56 V full scale gives exactly 10 mV, or 1 °C, per count. Or **amplify and shift** the signal so the range you care about fills the converter’s input: an op-amp stage that subtracts the voltage at the bottom of the range and multiplies the rest spreads, say, 20–40 °C across all the counts instead of a small corner of them. That is signal conditioning in its simplest form.' },
      { type: 'formula', tex: 'T = \\frac{V_{out} - V_0}{S} \\qquad \\text{resolution} = \\frac{V_{ref}}{2^n \\, S}', caption: 'Reading a linear voltage-output sensor, and the temperature step that one ADC count represents.',
        where: [['V_{out}', 'sensor output voltage'], ['V_0', 'output at 0 °C (0 V for a plain 10 mV/°C part, 0.5 V for an offset part)'], ['S', 'sensitivity, V/°C (0.01 V/°C for 10 mV/°C)'], ['V_{ref}', 'ADC full-scale (reference) voltage'], ['n', 'number of ADC bits']] },
      { type: 'example', title: 'An offset sensor on a 10-bit converter',
        problem: 'A temperature sensor gives 500 mV at 0 °C and 10 mV/°C. It is read by a 10-bit ADC whose full scale is 3.3 V. The ADC reads 223. What is the temperature, and how big is one count in degrees?',
        steps: [
          'Voltage: $223 \\times 3.3/1024 = 0.719$ V.',
          'Temperature: $(0.719 - 0.500)/0.010 = 21.9$ °C.',
          'One count is $3.3/1024 = 3.22$ mV, which is $0.32$ °C. A 2.048 V reference would make it 0.2 °C, at the cost of a lower top temperature ($(2.048 - 0.5)/0.01 = 155$ °C, still beyond the sensor’s range).',
        ],
        answer: '**About 21.9 °C**, in steps of 0.32 °C.' },

      { type: 'text', md:
        '## Strain, force and pressure\n\n' +
        'A [[strain gauge]] is a zig-zag of thin foil glued to a part. When the part stretches, the foil gets longer and thinner and its resistance rises; when it is squeezed, the resistance falls. The fractional change is the [[gauge factor]] (about 2 for metal foil) times the strain $\\varepsilon$ — the fractional change in length, usually quoted in microstrain (µε, parts per million).\n\n' +
        'The changes are tiny: 500 µε on a 350 Ω gauge is 0.35 Ω. So gauges always sit in a [Wheatstone bridge](#lesson-wheatstone-bridge), which outputs only the **change**, followed by an [instrumentation amplifier](#lesson-instrumentation-amps) that amplifies the small difference and ignores the half-supply common-mode voltage on both bridge outputs.\n\n' +
        'More active gauges give more signal. On a bending beam, a gauge on top is stretched while one underneath is squeezed. Put them in **adjacent arms** of the bridge (a half bridge) and their effects add — while a temperature change, which moves both the same way, **cancels**. Four gauges (a full bridge) double the output again. A [[load cell]] is exactly that: a full bridge on a shaped metal block. Many pressure sensors are the same idea on a thin diaphragm.' },
      { type: 'formula', tex: '\\frac{\\Delta R}{R} = GF \\cdot \\varepsilon \\quad V_{quarter} \\approx \\frac{V_{ex} \\cdot GF \\cdot \\varepsilon}{4} \\quad V_{half} \\approx \\frac{V_{ex} \\cdot GF \\cdot \\varepsilon}{2} \\quad V_{full} \\approx V_{ex} \\cdot GF \\cdot \\varepsilon', caption: 'Gauge resistance change, and the output of a quarter, half and full bridge (small strains).',
        where: [['GF', 'gauge factor (about 2 for foil gauges)'], ['\\varepsilon', 'strain: ΔL/L, e.g. 500 µε = 0.0005'], ['V_{ex}', 'bridge excitation voltage']] },
      { type: 'example', title: 'A quarter bridge and an in-amp',
        problem: 'A 350 Ω gauge with GF = 2.1 is in a quarter bridge excited at 10 V. The part sees 600 µε. Find ΔR, the bridge output and the in-amp gain needed for 1.5 V.',
        steps: [
          '$\\Delta R = GF \\cdot \\varepsilon \\cdot R = 2.1 \\times 0.0006 \\times 350 = 0.441$ Ω.',
          '$V_{out} \\approx 10 \\times 2.1 \\times 0.0006 / 4 = 3.15$ mV.',
          'Gain: $1.5\\text{ V} / 3.15\\text{ mV} \\approx 476$ — an instrumentation amplifier set to about 500.',
        ],
        answer: 'ΔR = 0.44 Ω, bridge output ≈ **3.15 mV**, gain ≈ 480–500.' },
      { type: 'sim', id: 'strain-bridge', caption: 'Bend the beam and read the bridge. Switch from quarter to half to full and watch the output double; then raise the temperature change and compare.' },
      { type: 'check', question: { type: 'mcq', q: 'Why does a half bridge with one gauge on top of a beam and one underneath ignore a temperature change?', choices: ['Both gauges change by the same amount, and in adjacent arms equal changes cancel', 'The bridge excitation drops when it gets warm', 'The instrumentation amplifier filters out slow changes', 'Strain gauges do not change with temperature'], answer: 0,
        explain: 'Bending stretches one and squeezes the other, so their changes are opposite and the bridge output adds them. Warming changes both the same way; in adjacent arms the divider ratio stays the same, so the output does not move.' } },
      { type: 'text', md:
        '**Flow.** Squeeze a pipe into a narrow throat and the fluid must speed up there; by conservation of energy its **pressure drops** in the throat. A differential-pressure sensor across a Venturi tube or an orifice plate measures that drop. Since the drop grows with the **square** of the speed, the flow is proportional to the square root of the pressure difference — doubling the flow quadruples $\\Delta p$. Other flowmeters count the turns of a small turbine (a pulse per revolution) or measure how much a heated wire is cooled.' },

      { type: 'text', md:
        '## Position and motion\n\n' +
        '**Potentiometer.** The simplest position sensor: the moving part drives the wiper of a [potentiometer](#lesson-voltage-dividers), and the wiper voltage is proportional to position. Cheap and direct, but the wiper wears and gets noisy.\n\n' +
        '**LVDT.** A [[linear variable differential transformer]] has an AC-driven primary coil between two secondaries wound in opposition, and an iron core that moves with the object. Centered, the core couples equally into both secondaries and the output is zero. Moved one way, one secondary wins; the other way, the other wins with the opposite phase. A phase-sensitive detector turns that into a signed DC voltage. Nothing touches, so nothing wears — LVDTs measure micrometers for decades.' },
      { type: 'figure', svg: lvdtSvg(), caption: 'LVDT: the output amplitude grows with the core\'s distance from the center, and its phase (in step or inverted with the primary) tells which side.' },
      { type: 'text', md:
        '**Optical encoders.** A disk with slots turns between an LED and light sensors. An [[incremental encoder]] has one track of evenly spaced slots and **two** sensors a quarter of a slot apart, giving two square waves 90° apart — [[quadrature]] signals A and B. Which one leads tells the direction; counting every edge of both gives four counts per slot. Its weakness: after a power failure the count is lost.\n\n' +
        'An [[absolute encoder]] has one track per bit, so the position is read directly at any time. Its tracks use the [Gray code](#lesson-digital-codes): between neighboring positions only **one** bit changes. With ordinary binary, the step from 0111 to 1000 changes all four bits; sensors a hair out of line would switch at slightly different moments and the reading could jump anywhere. With Gray code the worst a misaligned sensor can do is be one step late.' },
      { type: 'sim', id: 'shaft-encoder', caption: 'Incremental mode: watch A and B and reverse the speed. Absolute mode: turn on misaligned sensors, park on the 7 → 8 boundary, and compare binary with Gray.' },
      { type: 'text', md:
        '**Hall sensors.** Pass a current through a thin slab of semiconductor in a magnetic field and the charge carriers are pushed to one side: a small voltage appears across the slab, proportional to the field and the current — the [[Hall effect]]. Hall sensors measure magnetic field directly. With a magnet on a moving part they sense position or speed (a gear tooth passing, a brushless motor\'s rotor angle), and around a conductor they measure current without touching it. Many include a comparator and give a clean on/off output.' },

      { type: 'text', md:
        '## Light\n\n' +
        'A [[photodiode]] makes a current in proportion to the light falling on it — nanoamps to microamps. The neat way to read it is with a **[[transimpedance amplifier]]**: connect the photodiode to the − input of an op-amp, with a resistor $R_f$ from the output back to that input. It is the [summing amplifier](#lesson-summing-difference) with the input resistor replaced by a current source. The virtual ground holds the diode at 0 V, so its current is linear with light and does not depend on any load, and all of it flows through $R_f$.' },
      { type: 'figure', svg: tiaSvg(), caption: 'Transimpedance amplifier: the photocurrent flows through $R_f$, so the output is $I_p \\times R_f$. With 2 µA of photocurrent and $R_f$ = 1 MΩ you get 2 V.' },
      { type: 'text', md:
        'A **phototransistor** is a photodiode built into a transistor\'s base: the transistor amplifies the photocurrent by its gain, so it is much more sensitive — but slower and less linear. It suits on/off detection (slot sensors, optocouplers) rather than measurement.' },

      { type: 'text', md:
        '## Getting the signal home: the 4–20 mA loop\n\n' +
        'In a factory the sensor may be a thousand feet or more from the control room. A voltage sent that far loses some of itself in the cable and picks up interference. Industry sends a **current** instead: the [[4–20 mA current loop]]. A transmitter at the sensor sets the loop current between 4 mA (0 % of range) and 20 mA (100 %). Because the same current flows everywhere in a series loop, cable resistance does not change it; a 250 Ω resistor at the far end turns it back into 1–5 V for an ADC.\n\n' +
        'Why 4 mA and not 0? The "live zero" lets the receiver spot a fault — a broken wire reads 0 mA, clearly not a valid 0 % — and the transmitter can run its own electronics from the 4 mA that always flows. That is why most transmitters need only two wires.' },
      { type: 'figure', svg: loopSvg(false), svgNarrow: loopSvg(true), caption: 'A two-wire 4–20 mA loop. The 24 V supply, the cable and the 250 Ω receiver are all in series, so they all carry the same current.' },
      { type: 'formula', tex: 'I = 4 \\text{ mA} + 16 \\text{ mA} \\times \\frac{x - x_{min}}{x_{max} - x_{min}}', caption: 'Loop current for a measured value x on a transmitter ranged from $x_{min}$ to $x_{max}$.',
        where: [['x', 'measured value (e.g. temperature or pressure)'], ['x_{min}, x_{max}', 'the transmitter\'s range: 4 mA and 20 mA points']] },
      { type: 'example', title: 'Reading a loop',
        problem: 'A pressure transmitter is ranged 0–100 psi. The receiver measures 2.80 V across its 250 Ω resistor. What is the pressure?',
        steps: [
          'Loop current: $I = 2.80\\text{ V} / 250\\text{ Ω} = 11.2$ mA.',
          'Fraction of range: $(11.2 - 4) / 16 = 0.45$.',
          'Pressure: $0.45 \\times 100 = 45$ psi.',
        ],
        answer: '**45 psi**.' },

      { type: 'text', md:
        '## Closing the loop: power control\n\n' +
        'Measurement is often the first half of control. A temperature controller reads its sensor, compares it with the set-point and adjusts the heater power — usually through a [thyristor or triac](#lesson-thyristors). **Phase control** switches the triac on part-way through each half-cycle, giving smooth control but chopped waveforms that cause interference. Resistive heaters with slow thermal response are better served by **[[zero-voltage switching]]**: the triac is switched only as the line voltage passes through zero, and power is set by how many whole half-cycles are on out of a group (burst firing). There is no sudden switching of current, so almost no interference.' },
      { type: 'callout', kind: 'safety', title: 'Line-voltage power control', md:
        'Triac and SCR circuits run at line voltage (120 V or 240 V), and so may the heat sink, the gate drive and the sensor wiring. Build and test them only with proper isolation (optocouplers between the controller and the power side), enclosures and fuses, and work on them unplugged. A sensor that touches a line-powered load must be insulated for that voltage.' },

      { type: 'text', md:
        '## More sensors\n\n' +
        'Sensors for motion, distance, touch and presence — ultrasonic rangers, capacitive pads, PIR detectors, MEMS accelerometers and gyroscopes — and for pressure, humidity, gas and smoke, together with how to **calibrate** any sensor for offset and gain, are in [Sensors for motion, distance and the environment](#lesson-more-sensors).' },

      { type: 'text', md: '## Build it yourself\n\nA strain-gauge bridge is a [Wheatstone bridge](#lesson-wheatstone-bridge) with four nearly equal arms. The **analog circuit builder** has a bridge ready to turn into one.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'wheatstone', height: 400 }, title: 'From a Wheatstone bridge to a gauge bridge',
        caption: 'As loaded this is an unbalanced 9 V bridge that reads −0.38 V. Turn it into the quarter bridge of the worked example above: select each part and type 10 V for V1 and 350 Ω for all four resistors, and the meter reads 0. Now give R2 the stretched gauge\'s value, 350.441 Ω (the box shows it rounded to 350.4 Ω): the meter reads 3.15 mV, as calculated. Then make R1 349.559 Ω, a second gauge in compression, and the reading doubles to 6.30 mV: a half bridge.' },

      { type: 'keypoints', items: [
        'Sensors give small, awkward signals; signal conditioning (bridge, amplifier, filter, linearization) turns them into volts an ADC can use.',
        'Thermocouples measure a hot-minus-cold junction difference and need cold-junction compensation; RTDs are accurate and near-linear (+0.385 Ω/°C for a Pt100); NTC thermistors are sensitive but non-linear; IC sensors are linear but limited to about 150 °C.',
        'Strain gauges change by $GF \\cdot \\varepsilon$; bridges convert that to millivolts, and half or full bridges both multiply the output and cancel temperature.',
        'LVDTs, incremental (quadrature) and absolute (Gray-code) encoders, Hall sensors and photodiodes with transimpedance amplifiers cover position, motion, field and light.',
        'A 4–20 mA loop carries a measurement over long cables immune to wire resistance, with a live zero that reveals broken wires.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'A thermocouple measures…', choices: ['the difference between the hot junction and the junction at the instrument terminals', 'the absolute temperature of the hot junction', 'the resistance of the junction', 'the temperature of the instrument only'], answer: 0,
        explain: 'The voltage comes from both junctions in opposition, so it depends on the temperature difference. Cold-junction compensation adds back the terminal temperature\'s contribution.' },
      { type: 'gen', exercise: 'thermocouple-cjc' },
      { type: 'gen', exercise: 'rtd-resistance' },
      { type: 'tf', q: 'An NTC thermistor\'s resistance rises as it warms up.', answer: false,
        explain: 'NTC means negative temperature coefficient: its resistance falls, steeply and non-linearly, as temperature rises. Platinum RTDs and PTC thermistors rise.' },
      { type: 'gen', exercise: 'strain-bridge-output' },
      { type: 'mcq', q: 'An incremental encoder\'s A signal rises a quarter-cycle before B. What happens if the shaft reverses?', choices: ['B rises a quarter-cycle before A', 'A and B rise together', 'Both signals stop', 'The frequency doubles'], answer: 0,
        explain: 'The sensors are a quarter of a slot apart. Reversing the motion reverses the order in which each edge reaches them, so B now leads: that is how the decoder detects direction.' },
      { type: 'mcq', q: 'Why are absolute encoder disks coded in Gray code?', choices: ['Only one bit changes between neighboring positions, so misaligned sensors cannot produce a wild reading', 'Gray code needs fewer tracks than binary', 'Gray code gives a higher resolution', 'It makes the disk cheaper to print'], answer: 0,
        explain: 'Same number of tracks, same resolution — but with a single bit changing at each boundary, a sensor that switches a little early or late can only make the reading one step out.' },
      { type: 'gen', exercise: 'current-loop-value' },
      { type: 'numeric', q: 'A photodiode delivers 3 µA into a transimpedance amplifier with $R_f$ = 470 kΩ. What is the size of the output voltage?', answer: 1.41, unit: 'V', tolerance: 0.01, calc: '3e-6*470e3',
        explain: '$V = I_p \\times R_f = 3\\text{ µA} \\times 470\\text{ kΩ} = 1.41$ V. (Its sign depends on which way around the diode is connected.)' },
      { type: 'mcq', q: 'What is the main advantage of zero-voltage switching for a heater controlled by a triac?', choices: ['The triac switches only at zero crossings, so there are no sudden current steps and almost no interference', 'It allows finer control within each half-cycle', 'It removes the need for a sensor', 'It converts AC to DC'], answer: 0,
        explain: 'Burst firing switches whole half-cycles at the zero crossing. A heater\'s slow thermal response averages the bursts, and the interference that phase control creates is avoided.' },
      { type: 'numeric', q: 'A temperature sensor IC gives 500 mV at 0 °C and 10 mV/°C. Its output reads 0.82 V. What is the temperature?', answer: 32, unit: '°C', tolerance: 0.01, calc: '(0.82-0.5)/0.01',
        explain: '$T = (V_{out} - V_0)/S = (0.82 - 0.50)/0.010 = 32$ °C.' },
    ],
  });
})();
