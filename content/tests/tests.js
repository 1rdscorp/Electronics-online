/* Electronics Online — tests. Each test draws a random set of questions from the quizzes of the
 * lessons in its sources, plus generated problems from the practice generators of those areas.
 * New lessons added to a subcategory automatically join its test pool. */
EL.test({
  id: 'electricity-fundamentals',
  title: 'Electricity fundamentals',
  category: 'analog',
  subcategory: 'basics',
  description: 'Units and prefixes, charge, voltage, current, resistance, Ohm’s law and power.',
  count: 15, minutes: 20, pass: 70,
  sources: { subcategories: ['basics'], perExercise: 1 },
});
EL.test({
  id: 'dc-circuits-test',
  title: 'DC circuits',
  category: 'analog',
  subcategory: 'dc-circuits',
  description: 'Series and parallel circuits, dividers and Kirchhoff’s laws.',
  count: 15, minutes: 25, pass: 70,
  sources: { subcategories: ['dc-circuits'], perExercise: 1 },
});
EL.test({
  id: 'ac-reactive-test',
  title: 'AC and reactive components',
  category: 'analog',
  subcategory: 'ac-circuits',
  description: 'Sine waves, capacitors, inductors, time constants and reactance.',
  count: 15, minutes: 25, pass: 70,
  sources: { subcategories: ['ac-circuits'], perExercise: 1 },
});
EL.test({
  id: 'semiconductors-test',
  title: 'Semiconductor devices',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'Doping, PN junctions, diodes, rectifiers, BJTs and MOSFETs.',
  count: 15, minutes: 25, pass: 70,
  sources: { subcategories: ['semiconductors'], perExercise: 1 },
});
EL.test({
  id: 'op-amps-test',
  title: 'Operational amplifiers',
  category: 'analog',
  subcategory: 'op-amps',
  description: 'The ideal op-amp, negative feedback and amplifier gain.',
  count: 10, minutes: 15, pass: 70,
  sources: { subcategories: ['op-amps'], perExercise: 2 },
});
EL.test({
  id: 'analog-final',
  title: 'Analog track — comprehensive exam',
  category: 'analog',
  description: 'A long mixed exam across every analog lesson written so far.',
  count: 40, minutes: 60, pass: 70,
  sources: { categories: ['analog'], subcategories: ['basics', 'dc-circuits', 'ac-circuits', 'semiconductors', 'op-amps'], perExercise: 1 },
});
EL.test({
  id: 'numbers-logic-test',
  title: 'Numbers, gates and Boolean algebra',
  category: 'digital',
  subcategory: 'logic',
  description: 'Binary and hex, two’s complement, gates, Boolean algebra, Karnaugh maps and CMOS.',
  count: 20, minutes: 25, pass: 70,
  sources: { subcategories: ['numbers', 'logic', 'logic-families'], perExercise: 1 },
});
EL.test({
  id: 'digital-blocks-test',
  title: 'Combinational and sequential circuits',
  category: 'digital',
  subcategory: 'sequential',
  description: 'Multiplexers, decoders, adders, latches, flip-flops and counters.',
  count: 20, minutes: 25, pass: 70,
  sources: { subcategories: ['combinational', 'sequential'], perExercise: 1 },
});
EL.test({
  id: 'digital-final',
  title: 'Digital track — comprehensive exam',
  category: 'digital',
  description: 'A long mixed exam across every digital lesson written so far.',
  count: 40, minutes: 60, pass: 70,
  sources: { categories: ['digital'], subcategories: ['numbers', 'logic', 'logic-families', 'combinational', 'sequential'], perExercise: 1 },
});
