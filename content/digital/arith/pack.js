/* Pack: content/digital/arith — fast adders and multipliers; fixed-point and floating-point numbers. Stage 4. */
EL.include([
  'kit.js',                       // EL.arithKit: unit-delay gate nets, IEEE 754 and fixed-point helpers
  'sim-carry-race.js',            // carry-race (lab bench)
  'sim-cla-inside.js',            // carry-lookahead-inside
  'sim-array-multiplier.js',      // array-multiplier
  'sim-shift-add.js',             // shift-add-multiplier (lab bench)
  'sim-fixed-point.js',           // fixed-point-explorer
  'sim-float-explorer.js',        // float-explorer (lab bench)
  'lesson-fast-adders.js',
  'lesson-fixed-floating-point.js',
  'labs.js',
  'exercises.js',
  'glossary.js',
], 'content/digital/arith/');
