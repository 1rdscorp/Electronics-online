/* Pack: content/analog/networks — network analysis (DC): series-parallel circuits, Thevenin and
 * Norton, superposition and Millman, the Wheatstone bridge. */
EL.include([
  'kit.js',                    // EL.netKit: helpers and a nodal-analysis solver (first)
  'svg.js',                    // EL.netSvg: theme-aware SVG builder for lesson and practice figures
  'sim-network-reducer.js',    // animation: reduce a ladder, then work back out
  'sim-thevenin-box.js',       // interactive: black box, V_oc / I_sc, build the equivalent
  'sim-max-power.js',          // interactive: load power and efficiency against R_L
  'sim-superposition.js',      // interactive: one source at a time
  'sim-wheatstone.js',         // bench: bridge with decade box, galvanometer, strain gauge, thermistor
  'series-parallel.js',        // lesson
  'thevenin-norton.js',        // lesson
  'superposition.js',          // lesson
  'wheatstone-bridge.js',      // lesson
  'labs.js',                   // thevenin-lab, bridge-lab
  'exercises.js',              // 12 practice generators
  'glossary.js',               // new glossary terms
], 'content/analog/networks/');
