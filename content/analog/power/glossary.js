/* Glossary terms for protection, thermal design, IGBTs and UJTs, and motor drivers (Stage 8).
 * Existing terms (Snubber, Junction temperature, Thermal resistance, Heat sink, Back EMF, Pulse-width modulation,
 * Flyback diode, Inductive kick, Crowbar circuit, Fuse, TVS diode, Stepper motor, …) are linked, not redefined. */
(function () {
  const terms = [
    // protection
    { term: 'Transient', see: 'protection-transients', aliases: ['transients', 'voltage transient', 'transient voltage'],
      def: 'A brief, unwanted spike or surge of voltage or current — from switching a coil, electrostatic discharge, lightning, a load dump or hot-plugging. It lasts nanoseconds to milliseconds but can carry enough energy to destroy parts.' },
    { term: 'Surge', see: 'protection-transients', aliases: ['surges', 'surge voltage', 'voltage surge'],
      def: 'A large transient on a power or signal line, typically from lightning or switching of heavy loads: up to several kilovolts and, from a low-impedance source, thousands of amps, lasting microseconds to tens of microseconds. Tested with standard pulse shapes such as 1.2/50 µs.' },
    { term: 'Metal-oxide varistor', see: 'protection-transients', aliases: ['MOV', 'MOVs', 'varistor', 'varistors', 'metal oxide varistor'],
      def: 'A voltage-dependent resistor made of zinc-oxide grains. Above its threshold its resistance collapses and it absorbs large surge energies, which makes it the usual clamp across AC line inputs. It clamps loosely, has high capacitance and wears with each big surge, so it is paired with a thermal fuse.' },
    { term: 'Gas discharge tube', see: 'protection-transients', aliases: ['GDT', 'GDTs', 'gas tube', 'gas discharge tubes'],
      def: 'Two electrodes in a sealed gas that ionizes into a low-voltage arc when the voltage across it exceeds its spark-over voltage. It carries thousands of amps with tiny capacitance but strikes slowly, so it is the first stage of telecom and surge protectors. On a DC line the arc may not go out by itself (follow current).' },
    { term: 'PTC resettable fuse', see: 'protection-transients', aliases: ['polyfuse', 'polyswitch', 'resettable fuse', 'PTC fuse', 'PPTC'],
      def: 'A polymer filled with conductive particles that heats and jumps to a high resistance when the current exceeds its trip current, limiting the fault current to a trickle. When the fault and power are removed it cools and resets. Slower and more resistive than a fuse, but never needs replacing.' },
    { term: 'I²t', see: 'protection-transients', aliases: ['I2t', 'I^2t', 'I squared t', 'melting I²t', 'let-through energy'],
      def: 'The integral of current squared over time (A²s) of a current pulse. A fuse melts when a pulse delivers more than its melting I²t, so comparing a switch-on inrush’s I²t (for a capacitor, $I_{pk}^2\\tau/2$) with the fuse’s rating shows whether the fuse will survive it.' },
    { term: 'Reverse-polarity protection', see: 'protection-transients', aliases: ['reverse polarity protection', 'reverse-battery protection', 'polarity protection'],
      def: 'A circuit that stops damage when a supply is connected the wrong way around: a series diode (simple, but drops 0.3–0.8 V), a shunt diode that blows a fuse, or a P-channel MOSFET in the positive line that drops only $IR_{DS(on)}$.' },
    { term: 'Clamping voltage', see: 'protection-transients', aliases: ['clamp voltage', 'V_C', 'clamping voltages'],
      def: 'The voltage across a TVS diode or varistor while it conducts a stated surge current. It is what the protected circuit actually sees during the surge, so it must be below the circuit’s damage level.' },
    { term: 'Standoff voltage', see: 'protection-transients', aliases: ['reverse standoff voltage', 'V_WM', 'stand-off voltage'],
      def: 'The highest voltage a TVS diode can have across it continuously while leaking only microamps. It must be at or above the highest normal voltage on the line, or the TVS conducts in normal operation.' },
    // thermal
    { term: 'Thermal interface material', see: 'thermal-design', aliases: ['TIM', 'thermal paste', 'thermal grease', 'thermal compound', 'heat sink compound', 'thermal pad'],
      def: 'Grease, paste, a silicone pad or a phase-change film placed between a component and its heat sink to fill the microscopic air gaps, lowering the case-to-sink thermal resistance $\\theta_{CS}$. A thin layer works best.' },
    { term: 'Derating', see: 'thermal-design', aliases: ['derating curve', 'derating factor', 'derated', 'power derating'],
      def: 'Reducing a part’s allowed power (or current, or voltage) below its headline rating as its temperature rises. A transistor’s power rating at 25 °C case falls by $1/\\theta_{JC}$ watts per °C; designers also derate deliberately, using parts well below their limits for reliability.' },
    { term: 'Thermal time constant', see: 'thermal-design', aliases: ['thermal time constants', 'thermal capacitance'],
      def: 'The time $\\tau = \\theta C_{th}$ a heated body takes to reach 63 % of its final temperature rise, where $C_{th}$ is its heat capacity (J/°C) and θ the thermal resistance it loses heat through. Seconds to minutes for heat sinks, milliseconds for a silicon die.' },
    // IGBT and UJT family
    { term: 'Insulated-gate bipolar transistor', see: 'igbt-ujt', aliases: ['IGBT', 'IGBTs', 'insulated gate bipolar transistor'],
      def: 'A power switch with a MOSFET’s insulated, voltage-driven gate and a bipolar-like output: an extra p layer injects carriers that lower the on-voltage to a knee of about 0.7–1 V plus a small resistance, even in 600–1200 V parts. Slower to turn off than a MOSFET (tail current), it dominates high-voltage motor drives and inverters.' },
    { term: 'Unijunction transistor', see: 'igbt-ujt', aliases: ['UJT', 'UJTs', 'unijunction transistors'],
      def: 'A bar of n-type silicon with base contacts B1 and B2 and one p-type emitter. The emitter fires at $V_P = \\eta V_{BB} + V_D$ and then shows negative resistance down to its valley point, which makes a one-transistor relaxation oscillator for triggering SCRs.' },
    { term: 'Intrinsic standoff ratio', see: 'igbt-ujt', aliases: ['intrinsic stand-off ratio', 'standoff ratio'],
      def: 'For a UJT, η = $R_{B1}/(R_{B1} + R_{B2})$: the fraction of the interbase voltage at the emitter’s tap point, typically 0.5–0.8. It sets the firing voltage and, with $R_TC_T$, the period of a relaxation oscillator.' },
    { term: 'Programmable unijunction transistor', see: 'igbt-ujt', aliases: ['PUT', 'PUTs', 'programmable UJT'],
      def: 'A four-layer (PNPN) device with an anode gate. It fires when its anode rises about 0.6 V above the gate, whose voltage is set by an external resistor divider, so it behaves like a UJT whose η, peak current and valley current you choose with two resistors.' },
    { term: 'Silicon-controlled switch', see: 'igbt-ujt', aliases: ['SCS', 'silicon controlled switch'],
      def: 'A low-current four-layer (PNPN) device with both an anode gate and a cathode gate. A pulse on either gate turns it on, and it can be turned off through a gate as well as by removing its current.' },
    { term: 'Shockley diode', see: 'igbt-ujt', aliases: ['four-layer diode', 'Shockley diodes', 'PNPN diode', 'four layer diode'],
      def: 'A two-terminal PNPN device that stays off until its forward voltage exceeds the breakover voltage, then latches on until its current falls below the holding current. Used to make trigger pulses for SCRs; a one-way relative of the diac.' },
    // motors
    { term: 'H-bridge', see: 'motor-drivers', aliases: ['H bridge', 'H-bridges', 'full bridge', 'full-bridge driver'],
      def: 'Four switches arranged like the letter H with a load (usually a motor) as the cross-bar. Closing diagonal pairs drives current through the load one way or the other; closing both lower (or upper) switches brakes the motor; all off lets it coast.' },
    { term: 'Shoot-through', see: 'motor-drivers', aliases: ['shoot through', 'cross-conduction', 'shootthrough'],
      def: 'The fault in a bridge or half-bridge when both switches of one leg conduct at once, shorting the supply through them. Even a few tens of nanoseconds of overlap can destroy the switches; dead time prevents it.' },
    { term: 'Dead time', see: 'motor-drivers', aliases: ['deadtime', 'dead-time', 'blanking time'],
      def: 'A short interval (typically 100 ns to a few µs) inserted by a bridge driver between turning one switch of a leg off and the other on, so that they never conduct together. During it the load current flows through a diode.' },
    { term: 'RC servo', see: 'motor-drivers', aliases: ['servo', 'servos', 'RC servos', 'servomotor', 'hobby servo'],
      def: 'A small motor, gearbox, position potentiometer and control circuit in one case, with three wires (supply, ground, signal). A pulse of about 1–2 ms, repeated about every 20 ms, sets the output angle; the internal circuit drives the motor until the position matches.' },
    { term: 'Microstepping', see: 'motor-drivers', aliases: ['microstep', 'microsteps', 'micro-stepping'],
      def: 'Driving a stepper motor’s two coils with sine- and cosine-shaped currents so the field, and the rotor, move in fractions of a full step (1/2 to 1/256). It gives smooth, quiet motion; the intermediate positions are less precise than full steps.' },
    { term: 'Step angle', see: 'motor-drivers', aliases: ['step angles', 'stepping angle', 'steps per revolution'],
      def: 'The angle a stepper motor’s shaft turns for one step: commonly 1.8° (200 steps per revolution) for hybrid steppers and 7.5° or 15° for permanent-magnet types. Half-stepping halves it; microstepping divides it further.' },
    // supplies
    { term: 'Ferrite bead', see: 'voltage-regulators', aliases: ['ferrite beads', 'ferrite choke', 'ferrite sleeve'],
      def: 'A small sleeve or chip of ferrite around a wire or trace. It has almost no effect at DC and low frequencies but becomes lossy at high frequencies, so it soaks up fast spikes and radio-frequency noise on supply lines and cables, usually together with a capacitor to ground.' },
  ];
  const G = (EL.registry && EL.registry.glossary) || {};
  EL.glossary(terms.filter((t) => { const g = G[t.term.toLowerCase()]; return !g || g.alias; }).map((t) => Object.assign({ category: 'analog' }, t)));
})();
