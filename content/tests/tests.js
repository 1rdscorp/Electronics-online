/* Electronics Online — tests. Each test draws a random set of questions from the quizzes of the
 * lessons in its sources, plus generated problems from the practice generators of those areas.
 * New lessons added to a subcategory automatically join its test pool. */
EL.test({
  id: 'electricity-fundamentals',
  title: 'Electricity fundamentals',
  category: 'analog',
  subcategory: 'basics',
  description: 'Units and prefixes, charge, voltage, current, resistance, Ohm’s law and power, conductors, switches and fuses, and batteries.',
  count: 15, minutes: 20, pass: 70,
  sources: { subcategories: ['basics'], perExercise: 1 },
});
EL.test({
  id: 'dc-circuits-test',
  title: 'DC circuits',
  category: 'analog',
  subcategory: 'dc-circuits',
  description: 'Series, parallel and series-parallel circuits, dividers, Kirchhoff’s laws, network theorems, bridges and meters.',
  count: 20, minutes: 30, pass: 70,
  sources: { subcategories: ['dc-circuits'], perExercise: 1 },
});
EL.test({
  id: 'magnetism-test',
  title: 'Magnetism and electromagnetism',
  category: 'analog',
  subcategory: 'magnetism',
  description: 'Magnetic fields and flux, electromagnets and the B-H curve, induction, relays, motors and generators.',
  count: 15, minutes: 25, pass: 70,
  sources: { subcategories: ['magnetism'], perExercise: 1 },
});
EL.test({
  id: 'ac-reactive-test',
  title: 'AC and reactive components',
  category: 'analog',
  subcategory: 'ac-circuits',
  description: 'Sine waves, capacitors, inductors, reactance, phasors and impedance, resonance, filters, transformers and the oscilloscope.',
  count: 20, minutes: 30, pass: 70,
  sources: { subcategories: ['ac-circuits'], perExercise: 1 },
});
EL.test({
  id: 'semiconductors-test',
  title: 'Semiconductor devices',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'Doping, PN junctions, diodes and rectifiers, special diodes, BJTs and their biasing, MOSFETs, JFETs and thyristors.',
  count: 20, minutes: 30, pass: 70,
  sources: { subcategories: ['semiconductors'], perExercise: 1 },
});
EL.test({
  id: 'amplifiers-test',
  title: 'Transistor amplifiers',
  category: 'analog',
  subcategory: 'amplifiers',
  description: 'Common-emitter, common-collector and common-base stages, FET amplifiers, power amplifier classes and the differential pair.',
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
  description: 'DAC resolution and the R-2R ladder, sampling and aliasing, quantization, flash, dual-slope and successive-approximation ADCs, sensors and signal conditioning.',
  count: 15, minutes: 25, pass: 70,
  sources: { subcategories: ['conversion'], perExercise: 1 },
});
EL.test({
  id: 'analog-final',
  title: 'Analog track — comprehensive exam',
  category: 'analog',
  description: 'A long mixed exam across every analog lesson written so far.',
  count: 60, minutes: 90, pass: 70,
  sources: { categories: ['analog'], subcategories: ['basics', 'dc-circuits', 'magnetism', 'ac-circuits', 'semiconductors', 'amplifiers', 'op-amps', 'conversion'], perExercise: 1 },
});
EL.test({
  id: 'numbers-logic-test',
  title: 'Numbers, gates and Boolean algebra',
  category: 'digital',
  subcategory: 'logic',
  description: 'Binary, hex and codes, two’s complement, fixed and floating point, gates and NAND/NOR logic, Boolean algebra, Karnaugh maps, multilevel synthesis, CMOS, gate timing and programmable logic.',
  count: 25, minutes: 30, pass: 70,
  sources: { subcategories: ['numbers', 'logic', 'logic-families'], perExercise: 1 },
});
EL.test({
  id: 'digital-blocks-test',
  title: 'Combinational and sequential circuits',
  category: 'digital',
  subcategory: 'sequential',
  description: 'Multiplexers, decoders, adders, carry-lookahead adders and multipliers, comparators, latches, flip-flops, counters, shift registers and timing.',
  count: 25, minutes: 30, pass: 70,
  sources: { subcategories: ['combinational', 'sequential'], perExercise: 1 },
});
EL.test({
  id: 'state-machines-test',
  title: 'Finite state machines',
  category: 'digital',
  subcategory: 'state-machines',
  description: 'Moore and Mealy machines, state diagrams and tables, the design procedure, state minimisation and assignment, ASM charts, asynchronous circuits, races and hazards.',
  count: 20, minutes: 30, pass: 70,
  sources: { subcategories: ['state-machines'], perExercise: 1 },
});
EL.test({
  id: 'memory-test',
  title: 'Memory',
  category: 'digital',
  subcategory: 'memory',
  description: 'Memory organisation and capacity, ROM types, read and write cycles, building larger memories, memory maps, SRAM and DRAM cells, sense amplifiers and refresh, the memory hierarchy, caches and virtual memory.',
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
  description: 'A long mixed exam across every digital lesson written so far.',
  count: 70, minutes: 100, pass: 70,
  sources: { categories: ['digital'], subcategories: ['numbers', 'logic', 'logic-families', 'combinational', 'sequential', 'state-machines', 'memory', 'computer', 'hdl-fpga'], perExercise: 1 },
});
EL.test({
  id: 'calculator-skills-test',
  title: 'Calculator skills (fx-115MS and fx-991EX)',
  category: 'calculator',
  subcategory: 'calc-basics',
  description: 'Using the Casio fx-115MS and fx-991EX for electronics: modes and setup, entering calculations, notation and prefixes, memory and formulas, logs and angles, complex numbers, equations and number bases.',
  count: 20, minutes: 30, pass: 70,
  sources: { subcategories: ['calc-basics', 'calc-circuits'], perExercise: 1 },
});
