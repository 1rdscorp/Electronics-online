/* Pack: content/extra — Extra Materials: reference tools that support the whole course.
 * The category (id 'calculator', titled Extra Materials) also holds the calculator lessons in content/calculator/. */
EL.include([
  'figs.js',               // EL.extraFigs: builder for the lesson figures (uses EL.dcFigs)
  'sim-ohms-law-wheel.js', // the Ohm's law wheel tool (styles in css/extra.css)
  'ohms-law-wheel.js',     // its lesson and glossary term
  'sim-resistor-colour-chart.js', // the resistor color code chart tool (styles in css/extra.css)
  'resistor-colour-chart.js',     // its lesson and glossary term
  'sim-eng-calculator.js', // the programmable engineering calculator tool (styles in css/extra.css)
  'eng-calculator.js',     // its lesson
  'breadboard-bench.js',   // entry for the breadboard bench (the bench itself: content/analog/breadboard/)
], 'content/extra/');
