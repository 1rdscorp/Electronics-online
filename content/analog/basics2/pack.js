/* Pack: content/analog/basics2 — conductors, sources and meters (Stage 2). */
EL.include([
  // shared helpers, then animations / interactives, so lessons and labs can use them
  'kit.js',                        // EL.b2Kit: colors, meter face, DMM, wire-gauge data
  'figs.js',                       // EL.basics2Figs: the lesson figures (inline SVG, drawn with EL.dcFigs)
  'sim-fuse.js',                   // animation: fuse-blow
  'sim-switches.js',               // interactive: switch-explorer
  'sim-cell.js',                   // animation: cell-inside
  'sim-internal-resistance.js',    // bench: internal-resistance
  'sim-moving-coil.js',            // animation: moving-coil-meter
  'sim-meter-loading.js',          // interactive: meter-loading
  // practice generators (lesson quizzes use them as {type:'gen'})
  'exercises.js',
  // lessons, then labs, then glossary
  'conductors-and-insulators.js',
  'batteries-and-sources.js',
  'multimeters.js',
  'labs.js',
  'glossary.js',
], 'content/analog/basics2/');
