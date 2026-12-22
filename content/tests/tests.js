/* Electronics Online — tests. Each test draws a random set of questions from the quizzes of the
 * lessons in its sources, plus generated problems from the practice generators of those areas.
 * New lessons added to a subcategory automatically join its test pool. Every subcategory with lessons
 * is in the sources of one test; a new subcategory needs adding to a test here (and to its track’s
 * comprehensive exam). Test ids never change: saved attempts and certificates use them. */
EL.test({
  id: 'electricity-fundamentals',
  title: 'Electricity fundamentals',
  category: 'analog',
  subcategory: 'basics',
  description: 'Units, prefixes and engineering notation, charge, voltage and current, resistance and resistors, Ohm’s law, power and energy, conductors, insulators, switches and fuses, and batteries with their internal resistance.',
  count: 15, minutes: 20, pass: 70,
  sources: { subcategories: ['basics'], perExercise: 1 },
});
EL.test({
  id: 'dc-circuits-test',
  title: 'DC circuits',
  category: 'analog',
  subcategory: 'dc-circuits',
  description: 'Series, parallel and series-parallel circuits, voltage and current dividers, Kirchhoff’s laws, Thevenin’s and Norton’s theorems, superposition and Millman’s theorem, the Wheatstone bridge, and analog and digital multimeters.',
  count: 20, minutes: 30, pass: 70,
  sources: { subcategories: ['dc-circuits'], perExercise: 1 },
});
EL.test({
  id: 'magnetism-test',
  title: 'Magnetism and electromagnetism',
  category: 'analog',
  subcategory: 'magnetism',
  description: 'Magnetic fields and flux, electromagnets and the B-H curve, induction, relays, motors and generators, and driving DC, stepper and servo motors.',
  count: 15, minutes: 25, pass: 70,
  sources: { subcategories: ['magnetism'], perExercise: 1 },
});
EL.test({
  id: 'ac-reactive-test',
  title: 'AC and reactive circuits',
  category: 'analog',
  subcategory: 'ac-circuits',
  description: 'Sine waves, capacitors and inductors, RC and RL time constants, reactance, phasors and impedance, resonance, passive filters and decibels, harmonics and Fourier series, transformers and the oscilloscope.',
  count: 20, minutes: 30, pass: 70,
  sources: { subcategories: ['ac-circuits'], perExercise: 1 },
});
EL.test({
  id: 'semiconductors-test',
  title: 'Semiconductor devices',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'Doping, PN junctions, diodes and rectifiers, special diodes, optoelectronics, BJTs and their biasing, MOSFETs, JFETs, thyristors, IGBTs and UJTs.',
  count: 20, minutes: 30, pass: 70,
  sources: { subcategories: ['semiconductors'], perExercise: 1 },
});
EL.test({
  id: 'amplifiers-test',
  title: 'Transistor amplifiers',
  category: 'analog',
  subcategory: 'amplifiers',
  description: 'Common-emitter, common-collector and common-base stages, FET amplifiers, power amplifier classes, the differential pair, and audio: decibels, microphones, loudspeakers and crossovers.',
  count: 15, minutes: 25, pass: 70,
  sources: { subcategories: ['amplifiers'], perExercise: 1 },
});
EL.test({
  id: 'op-amps-test',
  title: 'Operational amplifiers',
  category: 'analog',
  subcategory: 'op-amps',
  description: 'The ideal op-amp and negative feedback, inverting, non-inverting, summing and difference amplifiers, comparators and Schmitt triggers, integrators and differentiators, active filters, oscillators, voltage regulators, real op-amp limits and instrumentation amplifiers.',
  count: 25, minutes: 40, pass: 70,
  sources: { subcategories: ['op-amps'], perExercise: 1 },
});
EL.test({
  id: 'conversion-test',
  title: 'Data conversion and measurement',
  category: 'analog',
  subcategory: 'conversion',
  description: 'DAC resolution and accuracy, the R-2R ladder and bipolar DACs, sampling and aliasing, quantization, flash, dual-slope and successive-approximation ADCs, sensors for temperature, strain, position, motion, distance and the environment, signal conditioning and calibration.',
  count: 15, minutes: 25, pass: 70,
  sources: { subcategories: ['conversion'], perExercise: 1 },
});
EL.test({
  id: 'practical-test',
  title: 'Practical electronics',
  category: 'analog',
  subcategory: 'practical',
  description: 'Electrical safety, grounding and ESD, breadboards, soldering and PCB traces, bench supplies, function generators and counters, protecting circuits from transients and faults, and thermal resistance and heat sinks.',
  count: 15, minutes: 25, pass: 70,
  sources: { subcategories: ['practical'], perExercise: 1 },
});
EL.test({
  id: 'analog-final',
  title: 'Analog track — comprehensive exam',
  category: 'analog',
  description: 'A long mixed exam across every lesson of the analog track, from electricity fundamentals to practical electronics.',
  count: 60, minutes: 90, pass: 70,
  sources: { categories: ['analog'], subcategories: ['basics', 'dc-circuits', 'magnetism', 'ac-circuits', 'semiconductors', 'amplifiers', 'op-amps', 'conversion', 'practical'], perExercise: 1 },
});
EL.test({
  id: 'numbers-logic-test',
  title: 'Numbers, gates and Boolean algebra',
  category: 'digital',
  subcategory: 'logic',
  description: 'Binary, hex and codes, two’s complement, binary multiplication and division, error-correcting codes, fixed and floating point, gates and NAND/NOR logic, Boolean algebra, Karnaugh maps and Quine–McCluskey, multilevel synthesis, CMOS and TTL, gate outputs and interfacing, gate timing, troubleshooting and programmable logic.',
  count: 30, minutes: 40, pass: 70,
  sources: { subcategories: ['numbers', 'logic', 'logic-families'], perExercise: 1 },
});
EL.test({
  id: 'digital-blocks-test',
  title: 'Combinational and sequential circuits',
  category: 'digital',
  subcategory: 'sequential',
  description: 'Multiplexers, decoders and displays, adders, carry-lookahead adders and multipliers, comparators, latches, flip-flops, counters and counter ICs, shift registers, timing, the 555 timer, one-shots and clocks.',
  count: 30, minutes: 40, pass: 70,
  sources: { subcategories: ['combinational', 'sequential'], perExercise: 1 },
});
EL.test({
  id: 'state-machines-test',
  title: 'Finite state machines',
  category: 'digital',
  subcategory: 'state-machines',
  description: 'Moore and Mealy machines, state diagrams and tables, the design procedure, state minimization and assignment, ASM charts, asynchronous circuits, races and hazards.',
  count: 20, minutes: 30, pass: 70,
  sources: { subcategories: ['state-machines'], perExercise: 1 },
});
EL.test({
  id: 'memory-test',
  title: 'Memory',
  category: 'digital',
  subcategory: 'memory',
  description: 'Memory organization and capacity, ROM types, read and write cycles, building larger memories, memory maps, SRAM and DRAM cells, sense amplifiers and refresh, the memory hierarchy, caches and virtual memory.',
  count: 20, minutes: 30, pass: 70,
  sources: { subcategories: ['memory'], perExercise: 1 },
});
EL.test({
  id: 'computer-design-test',
  title: 'Computer design',
  category: 'digital',
  subcategory: 'computer',
  description: 'Register transfers and buses, the datapath and ALU, control units, a simple processor and its instruction cycle, instruction sets and addressing modes, pipelining, input/output and interrupts.',
  count: 25, minutes: 35, pass: 70,
  sources: { subcategories: ['computer'], perExercise: 1 },
});
EL.test({
  id: 'microcontrollers-test',
  title: 'Microprocessors and microcontrollers',
  category: 'digital',
  subcategory: 'microcontrollers',
  description: 'Buses and bus cycles, address decoding and memory maps, microcontroller peripherals, timers and PWM, ADC readings, UART, I²C and SPI, and driving LEDs, keypads, relays and motors from port pins.',
  count: 15, minutes: 25, pass: 70,
  sources: { subcategories: ['microcontrollers'], perExercise: 1 },
});
EL.test({
  id: 'hdl-fpga-test',
  title: 'HDL and FPGAs',
  category: 'digital',
  subcategory: 'hdl-fpga',
  description: 'VHDL and Verilog, concurrent and sequential code, testbenches, FPGA architecture, synthesis and timing, and clock domain crossing.',
  count: 25, minutes: 35, pass: 70,
  sources: { subcategories: ['hdl-fpga'], perExercise: 1 },
});
EL.test({
  id: 'digital-final',
  title: 'Digital track — comprehensive exam',
  category: 'digital',
  description: 'A long mixed exam across every lesson of the digital track, from number systems to HDL and FPGAs.',
  count: 70, minutes: 100, pass: 70,
  sources: { categories: ['digital'], subcategories: ['numbers', 'logic', 'logic-families', 'combinational', 'sequential', 'state-machines', 'memory', 'computer', 'microcontrollers', 'hdl-fpga'], perExercise: 1 },
});
EL.test({
  id: 'calculator-skills-test',
  title: 'Calculator skills',
  category: 'calculator',
  subcategory: 'calc-basics',
  description: 'Using the engineering calculator for electronics: the screen and keys, entering calculations, notation and prefixes, memory and formulas, logs, exponentials and angles, complex numbers, equations, number bases, statistics and calculus. It also draws on the reference tools: the Ohm’s law wheel and the resistor color code chart.',
  count: 20, minutes: 30, pass: 70,
  sources: { subcategories: ['reference-tools', 'calc-basics', 'calc-circuits'], perExercise: 1 },
});
