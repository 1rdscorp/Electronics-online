/* Glossary terms for summing/difference circuits, comparators and integrators (Stage 3).
 * Existing terms (Comparator, Voltage follower, Virtual ground, Negative feedback, Open-loop gain,
 * Photodiode, Thermistor, Zener diode, Bode plot, …) are linked, not redefined. A term is registered
 * only if no earlier area has defined it, and alternative names already in use are dropped. */
(function () {
  const terms = [
    // summing, difference, transimpedance
    { term: 'Summing amplifier', see: 'summing-difference', aliases: ['summing amplifiers', 'summing amp', 'summer', 'adder circuit', 'op-amp adder', 'inverting adder', 'inverting summing amplifier'],
      def: 'An op-amp circuit whose output is a weighted sum of several inputs. In the inverting form each input drives its own resistor into the virtual-ground node, the currents add, and $V_{out} = -R_f(V_1/R_1 + V_2/R_2 + \\dots)$.' },
    { term: 'Summing point', see: 'summing-difference', aliases: ['summing junction', 'summing node'],
      def: 'The inverting input of an op-amp stage with negative feedback, where the input currents and the feedback current meet. The feedback holds it at virtually 0 V, so currents arriving from several inputs add without disturbing one another.' },
    { term: 'Scaling amplifier', see: 'summing-difference', aliases: ['scaling adder', 'weighted summer', 'weighted summing amplifier', 'weighted adder'],
      def: 'A summing amplifier with different input resistors, so each input is multiplied by its own weight $-R_f/R_k$ before being added. Binary-weighted resistors turn it into a simple digital-to-analog converter.' },
    { term: 'Averaging amplifier', see: 'summing-difference', aliases: ['averager', 'averaging amp'],
      def: 'A summing amplifier with $n$ equal input resistors $R$ and a feedback resistor $R/n$. Its output is the average of the inputs, inverted.' },
    { term: 'Difference amplifier', see: 'summing-difference', aliases: ['difference amplifiers', 'difference amp', 'subtractor', 'subtracter', 'op-amp subtractor'],
      def: 'A one-op-amp, four-resistor circuit that amplifies the difference between two inputs: $V_{out} = (R_2/R_1)(V_2 - V_1)$ when $R_4/R_3 = R_2/R_1$. How well it rejects the voltage the inputs share depends on how closely the resistor ratios match.' },
    { term: 'Transimpedance amplifier', see: 'summing-difference', aliases: ['transimpedance amplifiers', 'TIA', 'current-to-voltage converter', 'I-to-V converter', 'current-to-voltage amplifier'],
      def: 'An op-amp that turns an input current into an output voltage, $V_{out} = -I_{in}R_f$. The current goes straight into the virtual-ground node, so the sensor supplying it (often a photodiode) is held at 0 V.' },

    // comparators
    { term: 'Positive feedback', see: 'comparators', aliases: ['regenerative feedback'],
      def: 'Feedback that returns part of the output in the same sense as the input, so it reinforces a change instead of opposing it. In a comparator it creates hysteresis and speeds up switching; with frequency-selective networks it makes oscillators.' },
    { term: 'Schmitt trigger', see: 'comparators', aliases: ['Schmitt triggers', 'Schmitt-trigger comparator', 'regenerative comparator', 'Schmitt-trigger input'],
      def: 'A comparator with positive feedback, giving it two thresholds: the input must rise past the upper trip point to switch one way and fall below the lower trip point to switch back. Noise smaller than the gap cannot make it chatter.' },
    { term: 'Trip point', see: 'comparators', aliases: ['trip points', 'upper trip point', 'lower trip point', 'UTP', 'LTP', 'trigger point', 'trigger points'],
      def: 'An input level at which a comparator or Schmitt trigger switches. A Schmitt trigger has an upper trip point (UTP), crossed on the way up, and a lower trip point (LTP), crossed on the way down.' },
    { term: 'Comparator hysteresis', see: 'comparators', aliases: ['hysteresis voltage', 'hysteresis width', 'input hysteresis', 'switching hysteresis'],
      def: 'The gap between a Schmitt trigger’s upper and lower trip points, $V_H = V_{UTP} - V_{LTP}$. The output depends on which way the input last crossed, so noise smaller than the gap is ignored.' },
    { term: 'Zero-crossing detector', see: 'comparators', aliases: ['zero-crossing detectors', 'zero crossing detector', 'zero-level detector'],
      def: 'A comparator with its reference at 0 V. Its output changes state each time the input crosses zero, turning a sine wave into a square wave of the same frequency.' },
    { term: 'Chatter', see: 'comparators', aliases: ['output chatter', 'comparator chatter'],
      def: 'A burst of rapid, unwanted output transitions from a comparator whose slowly changing input lingers near the threshold while noise carries it back and forth across. Hysteresis cures it.' },
    { term: 'Window comparator', see: 'comparators', aliases: ['window comparators', 'window detector'],
      def: 'Two comparators set to a lower and an upper limit, with their outputs combined, so that one output tells whether the input lies inside or outside the window between the limits.' },
    { term: 'Output limiting', see: 'comparators', aliases: ['output bounding', 'bounded output', 'bounded comparator', 'Zener limiting'],
      def: 'Clamping a comparator’s output to levels smaller than its saturation voltages, usually with Zener diodes, so that it can drive logic or another stage safely. Two back-to-back Zeners give about $\\pm(V_Z + 0.7)$ V.' },
    { term: 'Open-collector output', see: 'gate-outputs-interfacing', aliases: ['open collector', 'open-collector', 'open-drain output', 'open drain', 'open-drain'],
      def: 'An output that is just a transistor able to pull the line to ground or let go. It needs a pull-up resistor to make a high level, which can go to any convenient supply, and several such outputs can share one line.' },
    { term: 'Pull-up resistor', see: 'comparators', aliases: ['pull-up resistors', 'pull-up', 'pullup', 'pullup resistor'],
      def: 'A resistor from a signal line to a positive supply that makes the line high when nothing pulls it low. Open-collector and open-drain outputs need one.' },
    { term: 'Wired-AND', see: 'gate-outputs-interfacing', aliases: ['wired AND', 'wire-AND'],
      def: 'Several open-collector or open-drain outputs joined on one line with a single pull-up. The line is high only when every output lets go; any one of them can pull it low.' },

    // integrators and differentiators
    { term: 'Integrator', see: 'integrator-differentiator', aliases: ['integrators', 'op-amp integrator', 'integrating amplifier', 'Miller integrator'],
      def: 'An op-amp with a resistor at the input and a capacitor in the feedback. The input current $V_{in}/R$ charges the capacitor, so the output changes at $-V_{in}/(R C)$ volts per second: it is the running total (integral) of the input. A resistor across the capacitor stops it drifting into saturation.' },
    { term: 'Differentiator', see: 'integrator-differentiator', aliases: ['differentiators', 'op-amp differentiator', 'differentiating amplifier'],
      def: 'An op-amp with a capacitor at the input and a resistor in the feedback. Its output is $-R C$ times the rate of change of the input: a ramp gives a constant, a triangle wave a square wave. Its gain rises with frequency, so it amplifies noise unless a series resistor limits it.' },
    { term: 'Peak detector', see: 'integrator-differentiator', aliases: ['peak detectors', 'peak-hold circuit', 'peak hold'],
      def: 'A circuit that charges a capacitor to the highest voltage its input has reached and holds it there. An op-amp drives the capacitor through a diode inside its feedback loop, so the diode’s forward drop does not reduce the reading.' },
  ];
  const G = (EL.registry && EL.registry.glossary) || {};
  const fresh = (t) => {
    const k = t.term.toLowerCase();
    if (G[k] && !G[k].alias) return null;
    return Object.assign({ category: 'analog' }, t, { aliases: (t.aliases || []).filter((a) => !G[a.toLowerCase()]) });
  };
  EL.glossary(terms.map(fresh).filter(Boolean));
})();
