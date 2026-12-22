/* Glossary terms for transistor amplifiers (Stage 2).
 * Existing terms (Efficiency, Current gain, Input impedance, Coupling capacitor, Bypass capacitor,
 * Voltage follower, Q-point, DC load line, Conduction angle, …) are linked, not redefined.
 * A term another area registers first is skipped, so the two lists can never collide. */
(function () {
  const terms = [
    // general
    { term: 'Amplifier', see: 'common-emitter-amp', aliases: ['amplifiers', 'amplifier stage'],
      def: 'A circuit that makes a signal bigger. A small input controls a transistor, which steers power from the DC supply into the load, so the output follows the input but with more voltage, current or power.' },
    { term: 'Voltage gain', see: 'common-emitter-amp', aliases: ['A_v', 'voltage amplification'],
      def: 'Output signal voltage divided by input signal voltage, $A_v = v_{out}/v_{in}$. A minus sign means the output is inverted. Gain has no unit, but it is often quoted in decibels: $20\\log_{10}|A_v|$.' },
    { term: 'Power gain', see: 'emitter-follower', aliases: ['A_p'],
      def: 'Signal power delivered to the load divided by signal power taken from the source: $A_p = A_v A_i$. An emitter follower has a voltage gain just below 1 but a large power gain.' },
    { term: 'Small-signal', see: 'common-emitter-amp', aliases: ['small signal', 'small-signal analysis', 'small-signal model'],
      def: 'A signal small enough that the transistor’s curves look straight over its swing. The transistor can then be replaced by simple resistances such as $r\'_e$ or $1/g_m$, and the gain worked out with ordinary circuit laws.' },
    { term: 'AC emitter resistance', see: 'common-emitter-amp', aliases: ["r'e", 'r’e', "r'_e", 'dynamic emitter resistance'],
      def: 'The small-signal resistance of the base–emitter junction, $r\'_e \\approx 25\\text{ mV}/I_E$ at room temperature: 25 Ω at 1 mA, 2.5 Ω at 10 mA. It sets the gain of a bypassed common-emitter stage, $R_C/r\'_e$.' },
    { term: 'Swamping resistor', see: 'common-emitter-amp', aliases: ['swamping', 'swamped amplifier', 'emitter degeneration', 'R_E1'],
      def: 'A small unbypassed resistor left in the emitter of a common-emitter stage. Being much larger than $r\'_e$, it “swamps” it, so the gain $r_c/(r\'_e + R_{E1})$ hardly depends on temperature or the transistor, distortion falls and input impedance rises — at the cost of less gain.' },
    { term: 'Output impedance', see: 'common-emitter-amp', aliases: ['output resistance', 'Z_out'],
      def: 'The internal resistance a load “sees” looking back into an amplifier’s output, $Z_{out}$. The output behaves like an ideal source behind $Z_{out}$; a low output impedance can drive heavy loads with little drop. About $R_C$ for a common-emitter stage, a few ohms for an emitter follower.' },
    { term: 'AC load line', see: 'common-emitter-amp', aliases: ['AC loadline', 'ac load line'],
      def: 'The line through the Q-point along which the operating point moves when a signal is applied. Its slope is set by the AC collector resistance $r_c = R_C \\parallel R_L$, so with a load it is steeper than the DC load line. Its ends give the largest unclipped swing.' },
    { term: 'Clipping', see: 'common-emitter-amp', aliases: ['clipped', 'clipping distortion'],
      def: 'Flattening of the output peaks when the signal tries to swing past what the stage can give: the transistor reaches saturation on one side or cutoff on the other. A clipped sine is no longer a sine; it contains harmonics you can hear.' },
    { term: 'Phase inversion', see: 'common-emitter-amp', aliases: ['inverting amplifier stage', '180° phase shift', 'phase reversal'],
      def: 'An output that is upside down compared with the input: a 180° phase shift. In a common-emitter (or common-source) stage, more input current means more voltage drop across $R_C$, so the collector voltage falls as the input rises.' },
    { term: 'Distortion', see: 'power-amplifiers', aliases: ['harmonic distortion', 'THD', 'total harmonic distortion'],
      def: 'Any change in the shape of a signal as it passes through an amplifier. Distortion adds harmonics that were not in the input; total harmonic distortion (THD) gives their size as a percentage of the output.' },

    // configurations
    { term: 'Common-emitter amplifier', see: 'common-emitter-amp', aliases: ['common emitter', 'CE amplifier', 'common-emitter stage', 'CE stage', 'common-emitter'],
      def: 'A BJT amplifier with the input on the base, the output on the collector and the emitter at AC ground. It gives large voltage and current gain with an inverted output; medium input impedance, output impedance about $R_C$.' },
    { term: 'Emitter follower', see: 'emitter-follower', aliases: ['common-collector amplifier', 'common collector', 'CC amplifier', 'emitter followers', 'common-collector'],
      def: 'A BJT amplifier with the input on the base and the output on the emitter (the collector is at AC ground). The emitter follows the base with a gain just below 1 and no inversion; it has a high input impedance and a low output impedance, so it is used as a buffer.' },
    { term: 'Common-base amplifier', see: 'emitter-follower', aliases: ['common base', 'CB amplifier', 'common-base stage', 'common-base'],
      def: 'A BJT amplifier with the input on the emitter, the output on the collector and the base at AC ground. Voltage gain about $r_c/r\'_e$, not inverted, but a very low input impedance (about $r\'_e$) and a current gain just under 1. Useful at high frequencies and with low-impedance sources.' },
    { term: 'Darlington pair', see: 'emitter-follower', aliases: ['Darlington', 'Darlington transistor', 'Darlington connection', 'Darlington pairs'],
      def: 'Two BJTs connected so the emitter current of the first is the base current of the second. They act as one transistor with $\\beta \\approx \\beta_1\\beta_2$ (thousands) and $V_{BE} \\approx 1.4$ V. Used to drive heavy loads from weak signals.' },
    { term: 'Transconductance', see: 'fet-amplifiers', aliases: ['g_m', 'gm', 'mutual conductance'],
      def: 'How strongly the input voltage controls the output current: $g_m = \\Delta I_D/\\Delta V_{GS}$, in siemens (usually mS). It is the slope of a FET’s transfer curve at the Q-point and grows with drain current. For a BJT, $g_m = 1/r\'_e$.' },
    { term: 'Common-source amplifier', see: 'fet-amplifiers', aliases: ['common source', 'CS amplifier', 'common-source stage', 'common-source'],
      def: 'The FET counterpart of the common-emitter stage: input on the gate, output on the drain, source at AC ground. Voltage gain $-g_m r_d$ (inverted), and a very high input impedance because the gate draws almost no current.' },
    { term: 'Source follower', see: 'fet-amplifiers', aliases: ['common-drain amplifier', 'common drain', 'CD amplifier', 'source followers'],
      def: 'The FET counterpart of the emitter follower: input on the gate, output on the source. Gain $g_m r_s/(1 + g_m r_s)$, a little below 1, with a very high input impedance and an output impedance of about $1/g_m$.' },

    // power amplifiers
    { term: 'Class A amplifier', see: 'power-amplifiers', aliases: ['class A', 'class-A', 'class A operation'],
      def: 'An amplifier whose transistor conducts for the whole cycle (360°), biased so the signal never reaches cutoff or saturation. Lowest distortion, but it draws full current even with no signal: at most 25 % efficiency with a resistive load, 50 % with a transformer or inductor.' },
    { term: 'Class B amplifier', see: 'power-amplifiers', aliases: ['class B', 'class-B', 'class B operation'],
      def: 'An amplifier in which each transistor conducts for half the cycle (180°), biased right at cutoff. Two transistors in push-pull share the work. Almost no idle current and up to 78.5 % efficiency, but crossover distortion where the signal passes through zero.' },
    { term: 'Class AB amplifier', see: 'power-amplifiers', aliases: ['class AB', 'class-AB', 'class AB operation'],
      def: 'A push-pull amplifier biased so each transistor conducts for slightly more than half a cycle. A small quiescent current (set by two diodes or a $V_{BE}$ multiplier) removes crossover distortion while keeping nearly class B efficiency. Used in most linear audio amplifiers.' },
    { term: 'Class C amplifier', see: 'power-amplifiers', aliases: ['class C', 'class-C'],
      def: 'An amplifier biased beyond cutoff so the transistor conducts for well under half a cycle, in short pulses. A tuned LC tank in the collector restores a sine at the tuned frequency. Very efficient but only usable for a single radio frequency.' },
    { term: 'Class D amplifier', see: 'power-amplifiers', aliases: ['class D', 'class-D', 'switching amplifier', 'switch-mode amplifier'],
      def: 'An amplifier whose output transistors act as fast switches, either fully on or fully off. The audio is coded as pulse width (PWM) at a high frequency and an LC filter recovers it. Efficiency is often above 90 %, so little heat sinking is needed.' },
    { term: 'Push-pull amplifier', see: 'power-amplifiers', aliases: ['push-pull', 'push pull', 'complementary push-pull', 'push-pull stage', 'complementary symmetry'],
      def: 'An output stage with two transistors that take turns: an NPN “pushes” current into the load on positive half-cycles and a PNP “pulls” it out on negative ones. Their outputs join to rebuild the whole wave. Used in class B and class AB.' },
    { term: 'Crossover distortion', see: 'power-amplifiers', aliases: ['crossover distortions'],
      def: 'The flat step where the output of a class B push-pull stage passes through zero: neither transistor conducts until the input exceeds about ±0.7 V. Removed by class AB biasing, which keeps both transistors just on.' },
    { term: 'Heat sink', see: 'thermal-design', aliases: ['heatsink', 'heat sinks', 'heatsinks'],
      def: 'A finned block of metal (usually aluminum) bolted to a power device to carry heat away into the air. It is rated by its thermal resistance in °C/W: the lower the number, the bigger and better the sink.' },
    { term: 'Thermal resistance', see: 'thermal-design', aliases: ['θJA', 'θJC', 'θSA', 'thermal resistances'],
      def: 'How many degrees a part heats up per watt flowing through it, in °C/W. The path from a transistor junction to the air is a chain — junction to case, case to sink, sink to air — whose resistances add: $T_J = T_A + P_D(\\theta_{JC} + \\theta_{CS} + \\theta_{SA})$.' },
    { term: 'Junction temperature', see: 'thermal-design', aliases: ['T_J', 'maximum junction temperature'],
      def: 'The temperature of the silicon inside a semiconductor device. Data sheets give a maximum, typically 150 °C for silicon power transistors (125 °C for some); above it the device fails or its life drops sharply.' },
    { term: 'Thermal runaway', see: 'power-amplifiers', aliases: ['runaway'],
      def: 'A vicious circle in a BJT: as it heats up, $V_{BE}$ falls (about 2 mV per °C), so at a fixed bias voltage its current rises, it heats up more, and so on until it is destroyed. Prevented by emitter resistors and by bias diodes mounted on the heat sink.' },
  ];
  const G = EL.registry.glossary;
  // Skip any term (or alias) that another area has already registered.
  const fresh = terms.filter((t) => { const g = G[t.term.toLowerCase()]; return !g || g.alias; }).map((t) => Object.assign({ category: 'analog' }, t, {
    aliases: (t.aliases || []).filter((a) => !G[a.toLowerCase()]),
  }));
  EL.glossary(fresh);
})();
