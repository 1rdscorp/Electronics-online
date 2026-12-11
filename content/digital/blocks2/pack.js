/* Pack: content/digital/blocks2 — comparators and code converters, registers and shift registers,
 * sequential timing (setup, hold, metastability). Stage 2. */
EL.include([
  'kit.js',                       // EL.regKit: flip-flop boxes, rotated gates, chips, brackets (uses EL.blocksKit)
  'sims-comparator.js',           // magnitude-comparator
  'sims-shift.js',                // shift-register (lab bench)
  'sims-registers.js',            // serial-link, ring-johnson, lfsr
  'sims-timing.js',               // timing-budget (lab bench), metastability
  'lesson-comparators.js',        // comparators-digital
  'lesson-shift-registers.js',    // shift-registers
  'lesson-sequential-timing.js',  // sequential-timing
  'labs.js',                      // shift-register-lab, timing-budget-lab
  'exercises.js',                 // practice generators
  'glossary.js',                  // new glossary terms
], 'content/digital/blocks2/');
