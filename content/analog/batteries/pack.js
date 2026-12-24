/* Pack: content/analog/batteries — Connecting batteries: voltage between any two points of a chain, the
 * reference lead and ground, series and parallel connections, and wiring packs (styles: css/batteries.css). */
EL.include([
  'core.js',   // EL.batt: drawings, chains, verdicts and the pack solver
  'chain.js',  // sims battery-chain (measure a chain) and battery-table (fill in the readings)
  'pairs.js',  // sims battery-pair (two batteries, four ways) and battery-verdicts (allowed or not)
  'wiring.js', // sim battery-wiring (wire up packs between the terminals)
  'lesson.js', // the lesson, its figures, labs, exercises and glossary terms
], 'content/analog/batteries/');
