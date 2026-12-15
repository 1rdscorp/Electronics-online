/* Glossary terms for logic families, gate outputs and interfacing, digital troubleshooting and data converters (Stage 8). */
(function () {
  'use strict';
  const terms = [
    /* ---------- logic families (ttl-logic) */
    { term: 'Totem-pole output', see: 'ttl-logic', aliases: ['totem pole', 'totem-pole', 'totem-pole outputs', 'totem pole output'],
      def: 'The standard TTL output stage: one transistor above the other between the supply and ground, with the output taken from between them. Only one conducts at a time, so the output is driven hard both HIGH and LOW — and two such outputs must never be joined.' },
    { term: 'Current sinking', see: 'ttl-logic', aliases: ['sinking', 'sink current', 'sinking current', 'current sink'],
      def: 'A gate output in the LOW state taking current in from the load and passing it to ground. TTL outputs sink far more current than they can source, so loads such as LEDs are usually wired between the supply and the output.' },
    { term: 'Current sourcing', see: 'ttl-logic', aliases: ['sourcing', 'source current', 'sourcing current', 'current source output'],
      def: 'A gate output in the HIGH state pushing current out into the load, which returns it to ground. The data-sheet limit is I_OH.' },
    { term: 'Unit load', see: 'ttl-logic', aliases: ['unit loads'],
      def: 'A unit for input and output currents: one standard TTL input, 40 µA HIGH and 1.6 mA LOW. A 74LS input is 0.5 UL HIGH and 0.25 UL LOW; dividing an output’s current ratings by those of the inputs gives its fan-out.' },
    { term: 'Speed–power product', see: 'ttl-logic', aliases: ['speed-power product', 'speed power product', 'SPP'],
      def: 'Propagation delay multiplied by power per gate, in picojoules — another name for the power–delay product. It measures the energy of one switching event; families with a smaller product give more speed for the same power.' },
    { term: 'Emitter-coupled logic', see: 'ttl-logic', aliases: ['ECL', 'emitter coupled logic', 'current-mode logic', 'ECL 10K', 'ECL 100K'],
      def: 'A very fast bipolar logic family built from differential pairs whose transistors never saturate. It runs on a negative supply with a logic swing of under a volt, gives complementary (OR and NOR) outputs, and uses a lot of power.' },
    { term: 'BiCMOS', aliases: ['BiCMOS logic', 'Bi-CMOS'], see: 'ttl-logic',
      def: 'Logic that combines CMOS input and logic stages with bipolar output transistors, giving low static power and strong, fast output drive. Used mainly for bus drivers and transceivers (74ABT, 74BCT, 74LVT).' },
    { term: 'Integrated injection logic', see: 'ttl-logic', aliases: ['I²L', 'I2L', 'integrated-injection logic', 'merged transistor logic'],
      def: 'A compact bipolar logic in which each gate is a multi-collector NPN transistor fed by a PNP current source. It needs no resistors and packs densely, so it was used inside LSI chips, but it is slow and has small logic swings.' },
    { term: 'Resistor–transistor logic', see: 'ttl-logic', aliases: ['resistor-transistor logic', 'resistor transistor logic'],
      def: 'RTL: the earliest integrated logic family, in which each input drives the base of a transistor through a resistor and the transistors share a collector resistor, making a NOR gate. Slow and with poor noise margins.' },
    { term: 'Diode–transistor logic', see: 'ttl-logic', aliases: ['diode-transistor logic', 'DTL', 'diode transistor logic'],
      def: 'DTL: a logic family that forms the AND of its inputs with diodes and inverts it with one transistor, giving a NAND gate. TTL replaced the input diodes with a multi-emitter transistor to make it faster.' },

    /* ---------- gate outputs and interfacing (gate-outputs-interfacing) */
    { term: 'Bus transceiver', see: 'gate-outputs-interfacing', aliases: ['bus transceivers', 'octal transceiver', '74HC245', '74LS245', '’245', '245 transceiver'],
      def: 'A chip with two tri-state buffers back to back on each line, so data can pass between two buses in either direction. A direction input chooses A → B or B → A, and an output-enable input disconnects it from both buses.' },
    { term: 'Floating input', see: 'gate-outputs-interfacing', aliases: ['floating inputs', 'open input', 'unconnected input', 'floating pin'],
      def: 'An input connected to nothing. A TTL input left open behaves as HIGH but picks up noise; a CMOS input drifts to an undefined voltage where both transistors conduct. Unused inputs should always be tied to a defined level.' },
    { term: 'Pull-down resistor', see: 'gate-outputs-interfacing', aliases: ['pull-down resistors', 'pull-down', 'pulldown', 'pulldown resistor'],
      def: 'A resistor from a signal line to ground that holds the line LOW whenever nothing drives it — for example an input fed by a switch to the supply, or a line that a connector may leave open.' },
    { term: 'Bus hold', see: 'gate-outputs-interfacing', aliases: ['bus-hold', 'bus keeper', 'bus-keeper', 'bus holder'],
      def: 'A weak latch built into the inputs of many bus chips. It holds an undriven bus line at the last level that was driven, so the line never floats, while being easy for any real driver to overpower.' },
    { term: 'Ground bounce', see: 'gate-outputs-interfacing', aliases: ['ground-bounce', 'supply bounce', 'simultaneous switching noise'],
      def: 'A brief jump in a chip’s internal ground (or supply) voltage when many outputs switch at once: the sudden current through the inductance of the package pins and wiring produces a voltage spike that other gates may read as a logic change.' },

    /* ---------- troubleshooting (digital-troubleshooting) */
    { term: 'Logic probe', see: 'digital-troubleshooting', aliases: ['logic probes'],
      def: 'A hand-held tester for digital circuits. Touched on a node, it lights one lamp for a valid HIGH, another for a valid LOW, flashes for a pulsing signal and shows nothing (or a separate lamp) for a level between the thresholds or an open node.' },
    { term: 'Logic pulser', see: 'digital-troubleshooting', aliases: ['pulser', 'logic pulsers'],
      def: 'A hand-held tool that injects short pulses into a node, briefly overriding whatever drives it, so you can see with a logic probe whether the pulses reach the next stage. A node that will not follow the pulser is shorted to the supply or ground.' },
    { term: 'Current tracer', see: 'digital-troubleshooting', aliases: ['current tracers'],
      def: 'A hand-held probe that senses the magnetic field of the current pulses along a track, without contact. Following the brightest indication along a node driven by a pulser leads to the point where a short draws the current.' },
    { term: 'Logic analyser', see: 'digital-troubleshooting', aliases: ['logic analyzer', 'logic analysers', 'logic analyzers'],
      def: 'An instrument that records many digital signals at once and displays them as timing diagrams (timing mode, sampled by its own fast clock) or as a list of words (state mode, sampled by the circuit’s clock), starting from a chosen trigger word or event.' },
    { term: 'Half-splitting', see: 'digital-troubleshooting', aliases: ['half-split', 'half splitting', 'split-half method', 'half-split method'],
      def: 'A fault-finding method: test the signal at the middle of the suspect chain, then continue in the half that is wrong. Each measurement halves the search, so N stages need only about log₂ N tests.' },
    { term: 'Stuck-at fault', see: 'digital-troubleshooting', aliases: ['stuck-at faults', 'stuck-at-0', 'stuck-at-1', 'stuck at 0', 'stuck at 1', 'stuck-at'],
      def: 'A fault model in which a node stays permanently LOW (stuck-at-0) or HIGH (stuck-at-1) whatever its driver does — for example a pin shorted to ground or to the supply.' },

    /* ---------- data converters (dac, adc) */
    { term: 'Multiplying DAC', see: 'dac', category: 'analog', aliases: ['multiplying DACs', 'MDAC', 'multiplying D/A converter'],
      def: 'A DAC whose reference input accepts a varying (even AC) signal. Its output is the product of the reference and the digital code, so it works as a digitally controlled attenuator or gain.' },
    { term: 'Missing code', see: 'adc', category: 'analog', aliases: ['missing codes', 'no missing codes'],
      def: 'An output code that an ADC never produces for any input voltage, because a differential non-linearity of −1 LSB or worse makes its code width zero. “No missing codes” is a common data-sheet guarantee.' },
    { term: 'Data acquisition system', see: 'adc', category: 'analog', aliases: ['data acquisition systems', 'DAS', 'data acquisition', 'DAQ'],
      def: 'A system that measures several analogue signals: sensors and signal conditioning, an analogue multiplexer to pick one channel at a time, a sample-and-hold, an ADC and a processor that controls the sequence and stores the results.' },
    { term: 'End of conversion', see: 'adc', category: 'analog', aliases: ['EOC', 'end-of-conversion', 'start of conversion', 'conversion complete'],
      def: 'The status output of an ADC that signals that a conversion started by the start-of-conversion input has finished and the result is ready to read, typically by enabling the ADC’s tri-state outputs.' },
    { term: 'Half-flash ADC', see: 'adc', category: 'analog', aliases: ['half-flash', 'subranging ADC', 'two-step flash ADC', 'half-flash converter'],
      def: 'An ADC that converts in two steps: a small flash converter finds the upper bits, a DAC subtracts their value, and a second flash finds the lower bits from the remainder. Far fewer comparators than a full flash, and still fast.' },
    { term: 'Offset binary', see: 'dac', category: 'analog', aliases: ['offset-binary', 'offset binary code', 'bipolar offset binary'],
      def: 'A code for signed values in which all zeros stands for the most negative value, the middle code 1000…0 for zero and all ones for the most positive. It is two’s complement with the MSB inverted, and is the natural code of a bipolar DAC or ADC.' },
    { term: 'Latch-up', see: 'cmos-logic', aliases: ['latchup', 'latch up', 'CMOS latch-up'],
      def: 'A failure in which the parasitic thyristor formed by the layers of a CMOS chip turns on — usually because a pin was driven beyond the supply rails — and holds a low-resistance path from the supply to ground until the power is removed, often destroying the chip.' },
  ];
  const G = (EL.registry && EL.registry.glossary) || {};
  const fresh = (t) => {
    const k = t.term.toLowerCase();
    if (G[k] && !G[k].alias) return null;
    return Object.assign({ category: 'digital' }, t, { aliases: (t.aliases || []).filter((a) => !G[a.toLowerCase()]) });
  };
  EL.glossary(terms.map(fresh).filter(Boolean));
})();
