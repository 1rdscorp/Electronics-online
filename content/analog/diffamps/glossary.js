/* Glossary terms for differential, non-ideal and instrumentation amplifiers (Stage 3).
 * Existing terms (Differential input voltage, Open-loop gain, Closed-loop gain, Negative feedback,
 * Op-amp saturation, Supply rails, Virtual short, Ideal current source, AC emitter resistance,
 * Bandwidth, Wheatstone bridge, Strain gauge, …) are linked, not redefined.
 * Every term is registered only if no other area has defined it already (other Stage 3 folders
 * load first), and alternative names already in use are dropped, so the lists never collide. */
(function () {
  const terms = [
    // differential amplifier
    { term: 'Differential amplifier', see: 'differential-amplifier', aliases: ['differential amplifiers', 'diff-amp', 'diff amp', 'long-tailed pair', 'long tailed pair', 'differential pair', 'emitter-coupled pair'],
      def: 'An amplifier that responds to the difference between two inputs and rejects what they have in common. The classic form is the **long-tailed pair**: two matched transistors whose joined emitters share one tail current.' },
    { term: 'Tail current', see: 'differential-amplifier', aliases: ['tail resistor', 'current-source tail'],
      def: 'The fixed total current drawn from the joined emitters of a long-tailed pair by its tail (a resistor $R_E$ or a current source). The inputs can only change how it is shared between the two transistors.' },
    { term: 'Differential gain', see: 'differential-amplifier', aliases: ['differential-mode gain', 'differential voltage gain'],
      def: 'Output voltage divided by the differential input $V_1 - V_2$. For a long-tailed pair $A_d = R_C/(2r\'_e)$ from one collector, $R_C/r\'_e$ between the collectors.' },
    { term: 'Common-mode gain', see: 'differential-amplifier', aliases: ['common mode gain'],
      def: 'Output voltage divided by a voltage applied equally to both inputs. Ideally zero; for a pair with a resistor tail (single-ended output) about $R_C/(2R_E)$.' },
    { term: 'Current mirror', see: 'differential-amplifier', aliases: ['current mirrors'],
      def: 'Two matched transistors with the same base–emitter (or gate–source) voltage: a reference current forced through the first, diode-connected one is copied by the second. Used in ICs as tail current sources and active loads.' },
    // non-ideal op-amps
    { term: 'Input offset voltage', see: 'nonideal-op-amps', aliases: ['offset voltage', 'input offset'],
      def: 'The small DC voltage that must be applied between an op-amp’s inputs to make its output zero — caused by mismatch in the input pair. Typically 1–5 mV for general-purpose parts, tens of microvolts for precision ones. It appears at the output multiplied by the noise gain.' },
    { term: 'Input bias current', see: 'nonideal-op-amps', aliases: ['bias current', 'bias currents', 'input bias currents'],
      def: 'The average of the small DC currents flowing into an op-amp’s two inputs — the base currents of a bipolar input pair (nanoamps) or the gate leakage of a FET input (picoamps). Flowing through the feedback resistor it causes an output error $I_B R_f$.' },
    { term: 'Input offset current', see: 'nonideal-op-amps', aliases: ['offset current'],
      def: 'The difference between the two input bias currents of an op-amp, $I_{OS} = |I_{B+} - I_{B-}|$. With a bias-compensation resistor, the output error falls from $I_B R_f$ to about $I_{OS} R_f$.' },
    { term: 'Bias-compensation resistor', see: 'nonideal-op-amps', aliases: ['compensation resistor', 'bias compensation resistor', 'bias current compensation'],
      def: 'A resistor equal to $R_i \\parallel R_f$ placed in series with the non-inverting input, so that both inputs see the same resistance and the voltage errors of the two bias currents cancel.' },
    { term: 'Offset nulling', see: 'nonideal-op-amps', aliases: ['offset null', 'offset adjustment', 'offset trim', 'null pins'],
      def: 'Trimming an op-amp circuit (usually with a potentiometer on the op-amp’s null pins) so that its output is exactly zero with zero input. It works at the temperature where it was set; drift brings the error back.' },
    { term: 'Offset drift', see: 'nonideal-op-amps', aliases: ['offset voltage drift', 'temperature drift', 'temperature coefficient of offset'],
      def: 'The change of input offset voltage (and bias current) with temperature, quoted in µV/°C. It cannot be nulled once and for all; precision and chopper (auto-zero) op-amps keep it tiny.' },
    { term: 'Noise gain', see: 'nonideal-op-amps', aliases: ['noise-gain'],
      def: 'The gain from a source at the op-amp’s input to its output, $1 + R_f/R_i$ — the non-inverting gain, whatever the configuration. Offset, noise and the bandwidth limit are all set by the noise gain, not the signal gain.' },
    { term: 'Gain–bandwidth product', see: 'nonideal-op-amps', aliases: ['gain-bandwidth product', 'gain bandwidth product', 'GBW', 'GBP', 'GBWP'],
      def: 'For an op-amp whose open-loop gain falls at 20 dB per decade, gain × frequency is constant along that slope. The closed-loop bandwidth is therefore $f_c = GBW/G_n$: ten times the gain, a tenth of the bandwidth.' },
    { term: 'Unity-gain frequency', see: 'nonideal-op-amps', aliases: ['unity-gain bandwidth', 'unity gain frequency', 'transition frequency'],
      def: 'The frequency at which an op-amp’s open-loop gain has fallen to 1 (0 dB). For an internally compensated op-amp it equals the gain–bandwidth product.' },
    { term: 'Frequency compensation', see: 'nonideal-op-amps', aliases: ['compensation capacitor', 'internal compensation', 'dominant pole'],
      def: 'A small capacitor inside the op-amp that makes its open-loop gain roll off at 20 dB per decade from a few hertz, so that it stays stable with any amount of negative feedback. It also sets the slew rate.' },
    { term: 'Slew rate', see: 'nonideal-op-amps', aliases: ['slew-rate', 'slewing', 'slew-rate limiting', 'slew limited'],
      def: 'The fastest an op-amp’s output can change, in V/µs, set by how quickly internal currents can charge the compensation capacitor. A square-wave input gives ramped edges; a large fast sine turns into a triangle.' },
    { term: 'Full-power bandwidth', see: 'nonideal-op-amps', aliases: ['power bandwidth', 'FPBW', 'large-signal bandwidth'],
      def: 'The highest frequency at which an op-amp can deliver an undistorted sine of a given peak amplitude: $f_{max} = SR/(2\\pi V_p)$. Above it the output is slew-limited.' },
    { term: 'Rail-to-rail', see: 'nonideal-op-amps', aliases: ['rail-to-rail output', 'rail-to-rail input', 'RRIO', 'rail to rail'],
      def: 'An op-amp whose output (and sometimes input) range reaches to within a few tens of millivolts of the supply rails, instead of the 1–2 V headroom of a classic design. Essential on low single supplies such as 3.3 V or 5 V.' },
    { term: 'Power-supply rejection ratio', see: 'nonideal-op-amps', aliases: ['PSRR', 'supply rejection', 'power supply rejection ratio'],
      def: 'How well an op-amp ignores changes in its supply voltage: the change in supply divided by the input-referred error it causes, usually in dB (80–120 dB). Ripple on a supply appears at the input divided by the PSRR.' },
    { term: 'Output current limit', see: 'nonideal-op-amps', aliases: ['output short-circuit current', 'short-circuit current limit', 'current limiting'],
      def: 'The largest current an op-amp output will deliver (typically 20–40 mA) before internal protection holds it back. A low-resistance load is driven to at most $I_{lim}R_L$.' },
    // instrumentation and special amplifiers
    { term: 'Instrumentation amplifier', see: 'instrumentation-amps', aliases: ['in-amp', 'in-amps', 'instrumentation amplifiers', 'three-op-amp instrumentation amplifier'],
      def: 'A precision differential amplifier with very high, equal input impedances, a gain set by one resistor $R_G$ and a very high CMRR. The classic form is two buffering op-amps followed by a difference amplifier: $G = 1 + 2R/R_G$.' },
    { term: 'Gain-setting resistor', see: 'instrumentation-amps', aliases: ['gain resistor'],
      def: 'The single resistor $R_G$ between the two input op-amps of an instrumentation amplifier. The differential signal appears across it, and it alone sets the gain: $G = 1 + 2R/R_G$.' },
    { term: 'Log amplifier', see: 'instrumentation-amps', aliases: ['logarithmic amplifier', 'log amp', 'log amps', 'log amplifiers'],
      def: 'An op-amp with a diode or transistor junction in its feedback path. Because the junction voltage grows with the logarithm of its current, $V_{out} = -V_T\\ln(V_{in}/(RI_S))$: about 60 mV more for every tenfold rise in input. Used to compress wide-range signals.' },
    { term: 'Antilog amplifier', see: 'instrumentation-amps', aliases: ['antilogarithmic amplifier', 'antilog amp', 'exponential amplifier'],
      def: 'The inverse of a log amplifier: the junction is at the input and the resistor in the feedback, so the output grows exponentially with the input, $V_{out} = -RI_S e^{V_{in}/V_T}$.' },
    { term: 'Analog multiplier', see: 'instrumentation-amps', aliases: ['four-quadrant multiplier', 'Gilbert cell', 'analog multipliers'],
      def: 'A circuit whose output is proportional to the product of two input voltages, typically $V_{out} = V_xV_y/(10\\text{ V})$. Built from log/antilog stages or, in ICs, from differential pairs whose tail current is set by the second input.' },
    { term: 'Precision rectifier', see: 'instrumentation-amps', aliases: ['ideal diode', 'superdiode', 'super diode', 'precision half-wave rectifier', 'absolute-value circuit', 'absolute value circuit', 'precision full-wave rectifier'],
      def: 'A rectifier with the diode inside an op-amp’s feedback loop, so the 0.6 V diode drop is divided by the open-loop gain: millivolt signals are rectified exactly. Two stages make an absolute-value (full-wave) circuit.' },
    { term: 'Single-supply operation', see: 'instrumentation-amps', aliases: ['single supply', 'single-supply', 'mid-supply bias', 'half-supply bias', 'single-supply amplifier'],
      def: 'Running an op-amp from one supply (such as +5 V) and ground. The input is biased to about mid-supply so the signal can swing both ways, coupling capacitors keep the DC bias out of the source and load, and rail-to-rail parts make the most of the small range.' },
    // shared with the difference-amplifier and comparator topics
    { term: 'Common-mode voltage', see: 'differential-amplifier', aliases: ['common-mode signal', 'common mode voltage', 'common-mode input'],
      def: 'The part of two input voltages that they have in common, their average $V_{cm} = (V_1 + V_2)/2$ — for example 60 Hz power-line hum picked up equally by both wires of a cable. A differential amplifier should ignore it.' },
    { term: 'Common-mode rejection ratio', see: 'differential-amplifier', aliases: ['CMRR', 'common-mode rejection', 'common mode rejection ratio'],
      def: 'Differential gain divided by common-mode gain, $CMRR = A_d/A_{cm}$, usually quoted in decibels: $20\\log_{10}(A_d/A_{cm})$. 80–120 dB is typical for op-amps and instrumentation amplifiers.' },
  ];
  const G = (EL.registry && EL.registry.glossary) || {};
  const fresh = (t) => {
    const k = t.term.toLowerCase();
    if (G[k] && !G[k].alias) return null;
    return Object.assign({ category: 'analog' }, t, { aliases: (t.aliases || []).filter((a) => !G[a.toLowerCase()]) });
  };
  EL.glossary(terms.map(fresh).filter(Boolean));
})();
