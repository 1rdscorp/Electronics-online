/* Glossary terms for optoelectronics, harmonics, audio and sensors (content/analog/signals, Stage 8).
 * Terms already defined elsewhere (Photodiode, Optocoupler, Laser diode, LED, Harmonic, Distortion/THD, Decibel,
 * Transimpedance amplifier, Summing amplifier, Class D amplifier, Voice coil, Load cell, Strain gauge, Hall effect,
 * Thermistor, Transducer, Rise time, Duty cycle …) are linked from the lessons, not redefined. A term or alternative
 * name that an earlier file registered is skipped. */
(function () {
  const terms = [
    // optoelectronics
    { term: 'Photon', see: 'optoelectronics', aliases: ['photons', 'photon energy', 'quantum of light'],
      def: 'The smallest packet in which light (or any electromagnetic radiation) is emitted or absorbed. Its energy depends only on its frequency: $E = hf = hc/\\lambda$, about $1240/\\lambda$ electronvolts with λ in nanometers — 1.9 eV for red light, 2.6 eV for blue.' },
    { term: 'Photoresistor', see: 'optoelectronics', aliases: ['photoresistors', 'LDR', 'LDRs', 'light-dependent resistor', 'light dependent resistor', 'photocell', 'CdS cell', 'photoconductive cell'],
      def: 'A resistor made of a light-sensitive semiconductor film (usually cadmium sulfide) whose resistance falls as light frees more carriers: from megohms in the dark to hundreds of ohms in sunlight. Simple and sensitive but slow (tens of milliseconds); used in a divider for dusk switches and light meters.' },
    { term: 'Phototransistor', see: 'optoelectronics', aliases: ['phototransistors', 'photo-transistor', 'photo-Darlington', 'photodarlington'],
      def: 'A bipolar transistor whose large base–collector junction is exposed to light and acts as a photodiode; the transistor multiplies the photocurrent by its gain. More output than a photodiode for the same light, but slower (microseconds), because the junction capacitance is multiplied too.' },
    { term: 'Solar cell', see: 'optoelectronics', aliases: ['solar cells', 'photovoltaic cell', 'photovoltaic cells', 'PV cell', 'solar panel', 'solar panels', 'photovoltaic panel'],
      def: 'A large-area PN junction that turns light into electrical power. Its short-circuit current is proportional to the light; its open-circuit voltage is about 0.6 V per silicon cell and falls about 2 mV per °C as it warms. Cells are wired in series for voltage and in parallel for current to make a panel.' },
    { term: 'Maximum power point', see: 'optoelectronics', aliases: ['MPP', 'maximum power point tracking', 'MPPT', 'MPP tracker'],
      def: 'The point on a solar cell’s I–V curve, at the knee, where the product of voltage and current is largest. A maximum power point tracker is a converter that keeps adjusting its input to stay there as the light and temperature change.' },
    { term: 'Fill factor', see: 'optoelectronics', aliases: ['fill-factor'],
      def: 'How square a solar cell’s I–V curve is: the maximum power divided by the product of open-circuit voltage and short-circuit current, $\\text{FF} = V_{mp}I_{mp}/(V_{oc}I_{sc})$. About 0.7–0.8 for good silicon cells; series and shunt resistance lower it.' },
    { term: 'Current transfer ratio', see: 'optoelectronics', aliases: ['CTR', 'current-transfer ratio'],
      def: 'For an optocoupler, the output (collector) current divided by the LED current, usually in percent: $\\text{CTR} = I_C/I_F \\times 100\\,\\%$. It varies widely between parts and falls with temperature and age, so designs use the minimum value and saturate the output with margin.' },
    { term: 'Light-activated SCR', see: 'optoelectronics', aliases: ['LASCR', 'light activated SCR', 'photo-SCR', 'photothyristor', 'light-triggered thyristor'],
      def: 'A silicon controlled rectifier triggered by light falling on its gate region instead of by a gate current. Used in optocouplers and, on a large scale, to switch thyristors at very high voltages through optical fibers.' },
    { term: 'Optical fiber', see: 'optoelectronics', aliases: ['optical fibre', 'optical fibres', 'optical fibers', 'fibre optic', 'fiber optic', 'fibre optics', 'fiber optics', 'single-mode fiber', 'single-mode fibre', 'multi-mode fiber', 'multi-mode fibre', 'multimode fiber', 'multimode fibre'],
      def: 'A thin strand of glass or plastic that guides light by total internal reflection: a core surrounded by cladding of slightly lower refractive index. Single-mode fiber (core about 9 µm) carries laser light for tens of kilometers; multi-mode fiber (50 or 62.5 µm) is used over shorter runs.' },
    { term: 'Total internal reflection', see: 'optoelectronics', aliases: ['critical angle', 'TIR'],
      def: 'Complete reflection of light at a boundary with a material of lower refractive index, when the light meets it at more than the critical angle $\\theta_c = \\arcsin(n_2/n_1)$ from the normal. It keeps light inside an optical fiber.' },
    // harmonics
    { term: 'Fourier series', see: 'fourier-harmonics', aliases: ['Fourier analysis', 'Fourier synthesis', 'Fourier components'],
      def: 'The description of a periodic wave as a sum of a DC level and sine waves at whole-number multiples of its frequency, each with its own amplitude and phase. A square wave, for example, is $\\frac{4A}{\\pi}(\\sin\\omega t + \\frac13\\sin 3\\omega t + \\frac15\\sin 5\\omega t + \\cdots)$.' },
    { term: 'Fundamental', see: 'fourier-harmonics', aliases: ['fundamental frequency', 'first harmonic'],
      def: 'The lowest-frequency sine component of a periodic wave, at the wave’s own repetition rate $f_0 = 1/T$. It is the 1st harmonic; the others are at $2f_0$, $3f_0$, ….' },
    { term: 'Spectrum', see: 'fourier-harmonics', aliases: ['spectra', 'frequency spectrum', 'frequency domain', 'line spectrum', 'spectrum analyser', 'spectrum analyzer'],
      def: 'The amplitudes (and phases) of the frequencies that make up a signal, plotted against frequency. A periodic wave has a line spectrum at its harmonics; a single pulse has a continuous one. A spectrum analyzer, or a scope’s FFT, displays it.' },
    { term: 'Gibbs phenomenon', see: 'fourier-harmonics', aliases: ['Gibbs effect', 'Gibbs overshoot', 'Gibbs ringing'],
      def: 'The overshoot and ringing at a jump when a wave is built from a limited number of harmonics: about 9 % of the jump however many terms are used. Adding harmonics only makes the ringing narrower.' },
    // audio
    { term: 'Sound pressure level', see: 'audio-electronics', aliases: ['SPL', 'dB SPL', 'sound level', 'sound pressure levels'],
      def: 'The loudness of a sound as a pressure ratio in decibels: $L_p = 20\\log(p/20\\ \\mu\\text{Pa})$, where 20 µPa is about the threshold of hearing. 94 dB SPL is 1 Pa; the threshold of pain is about 120–130 dB SPL.' },
    { term: 'Dynamic microphone', see: 'audio-electronics', aliases: ['dynamic microphones', 'moving-coil microphone', 'dynamic mic'],
      def: 'A microphone with a coil fixed to its diaphragm, moving in a magnet’s field — a loudspeaker run backward. It needs no power and handles loud sounds, but its output is low (a few millivolts per pascal).' },
    { term: 'Condenser microphone', see: 'audio-electronics', aliases: ['condenser microphones', 'capacitor microphone', 'condenser mic', 'phantom power'],
      def: 'A microphone whose diaphragm is one plate of a capacitor held at a fixed charge; sound moves the plate and changes the voltage. Sensitive and smooth, it needs power for its polarizing voltage and built-in amplifier, usually 48 V phantom power along the cable.' },
    { term: 'Electret microphone', see: 'audio-electronics', aliases: ['electret microphones', 'electret', 'electret mic', 'electret condenser microphone'],
      def: 'A condenser microphone whose plate carries a permanent electric charge, so it needs no polarizing voltage. A built-in JFET buffers it and must be powered through a resistor (typically 2.2 kΩ from a few volts). Small and cheap.' },
    { term: 'Microphone sensitivity', see: 'audio-electronics', aliases: ['mic sensitivity', 'dBV/Pa'],
      def: 'A microphone’s output voltage for a sound pressure of 1 Pa (94 dB SPL), in mV/Pa or in dB relative to 1 V/Pa (dBV): $S_{dBV} = 20\\log(S/1\\ \\text{V/Pa})$. −40 dBV is 10 mV/Pa.' },
    { term: 'Loudspeaker', see: 'audio-electronics', aliases: ['loudspeakers', 'speaker', 'speakers', 'woofer', 'tweeter', 'speaker sensitivity'],
      def: 'A transducer that turns an electrical signal into sound. In the moving-coil type a coil in a magnet’s gap drives a cone. Rated by nominal impedance (4 or 8 Ω), power handling and sensitivity (dB SPL at 1 m for 1 W); less than 1 % of the power becomes sound.' },
    { term: 'Crossover network', see: 'audio-electronics', aliases: ['crossover networks', 'speaker crossover', 'loudspeaker crossover', 'crossover filter'],
      def: 'Filters that split an audio signal between loudspeaker drivers: low frequencies to the woofer, high to the tweeter. A first-order passive crossover uses a series inductor $L = R/(2\\pi f_c)$ for the woofer and a series capacitor $C = 1/(2\\pi f_c R)$ for the tweeter.' },
    { term: 'Preamplifier', see: 'audio-electronics', aliases: ['preamplifiers', 'preamp', 'preamps', 'microphone preamplifier', 'mic preamp'],
      def: 'An amplifier that raises a weak signal, such as a microphone’s millivolts, to line level before further processing. Its noise matters most, because every later stage amplifies it.' },
    // sensors
    { term: 'Calibration', see: 'more-sensors', aliases: ['calibrate', 'calibrating', 'two-point calibration', 'calibrated'],
      def: 'Comparing an instrument or sensor with known references and correcting its errors. A two-point calibration fixes the offset and the gain of a linear sensor: $x = x_1 + (x_2 - x_1)(r - r_1)/(r_2 - r_1)$. It improves accuracy, not resolution.' },
    { term: 'Time of flight', see: 'more-sensors', aliases: ['time-of-flight', 'ToF', 'echo ranging'],
      def: 'Measuring distance by timing how long a pulse of sound, light or radio takes to reach a target and come back: $d = ct/2$. Ultrasonic rangers, lidar, radar and (one way) GPS all work this way.' },
    { term: 'Ultrasonic transducer', see: 'more-sensors', aliases: ['ultrasonic transducers', 'ultrasonic sensor', 'ultrasonic ranger', 'ultrasonic rangefinder'],
      def: 'A piezoelectric element tuned to a frequency above hearing (often 40 kHz) that sends and receives sound bursts. Used in pairs, or one switching between roles, to measure distance by the echo’s time of flight.' },
    { term: 'Passive infrared sensor', see: 'more-sensors', aliases: ['PIR', 'PIR sensor', 'PIR sensors', 'passive infrared', 'pyroelectric sensor', 'Fresnel lens'],
      def: 'A motion detector that watches for changes in the far-infrared glow of warm bodies. Two opposed pyroelectric elements behind a Fresnel lens see alternate zones, so a person crossing them gives an alternating signal while uniform changes cancel. It cannot see a person who keeps still.' },
    { term: 'MEMS', see: 'more-sensors', aliases: ['micro-electro-mechanical systems', 'microelectromechanical systems', 'MEMS sensor', 'MEMS microphone'],
      def: 'Micro-electro-mechanical systems: tiny moving structures such as springs, masses, combs and membranes etched in silicon alongside their electronics. The basis of the accelerometers, gyroscopes, microphones and pressure sensors in phones.' },
    { term: 'Accelerometer', see: 'more-sensors', aliases: ['accelerometers', 'MEMS accelerometer', 'proof mass'],
      def: 'A sensor of acceleration. In the MEMS type a proof mass on silicon springs shifts between capacitor plates when the chip accelerates. Gravity acts on it too, so at rest it reads 1 g upward and the share along each axis gives the tilt.' },
    { term: 'Gyroscope', see: 'more-sensors', aliases: ['gyroscopes', 'gyro', 'MEMS gyroscope', 'rate gyro'],
      def: 'A sensor of rotation. A MEMS gyroscope keeps a small mass vibrating; when the chip turns, the Coriolis force pushes the mass sideways in proportion to the rate of rotation (°/s). Integrating the rate gives an angle, which slowly drifts.' },
    { term: 'Capacitive sensing', see: 'more-sensors', aliases: ['capacitive touch', 'capacitive sensor', 'capacitive sensors', 'touch sensor', 'capacitive proximity sensor', 'projected capacitance'],
      def: 'Detecting a finger or object by the capacitance it adds to (or removes from) an electrode, often measured by timing how long an RC network takes to charge. Used for touch buttons, sliders, touch screens and proximity sensing.' },
    { term: 'Force-sensitive resistor', see: 'more-sensors', aliases: ['force-sensitive resistors', 'force sensing resistor', 'force-sensing resistor', 'force sensitive resistor'],
      def: 'A thin polymer sandwich whose resistance falls as it is pressed, from megohms to a few hundred ohms. Cheap and flat but imprecise (10 % or more between parts, and it creeps): fine for detecting a press, not for weighing.' },
    // passive-filters enrichment
    { term: 'Attenuator', see: 'passive-filters', aliases: ['attenuators', 'attenuator pad', 'resistive attenuator', 'L-pad', 'L pad', 'T-pad', 'T pad', 'pi-pad', 'π pad'],
      def: 'A resistor network that reduces a signal by a set number of decibels. An L pad is a simple divider; T and π pads also keep the input and output impedances equal to the system impedance (such as 50 or 600 Ω), so they can be inserted without upsetting matching.' },
  ];
  const G = (EL.registry && EL.registry.glossary) || {};
  const fresh = (t) => {
    const k = t.term.toLowerCase();
    if (G[k] && !G[k].alias) return null;
    return Object.assign({ category: 'analog' }, t, { aliases: (t.aliases || []).filter((a) => !G[a.toLowerCase()]) });
  };
  EL.glossary(terms.map(fresh).filter(Boolean));
})();
