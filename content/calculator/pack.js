/* Pack: content/calculator — Calculator Skills: the site's engineering calculator (stage 7).
 * Keys are drawn by js/engines/calc.js (lesson blocks of type 'keys', q.calc, [[keys:…]] in text). */
EL.include([
  'figs.js',            // SVG figure builder for the lessons (before them)
  // lessons in course order; each file also registers its practice generators
  'getting-started.js',
  'entering.js',
  'notation.js',
  'memory.js',
  'logs-angles.js',
  'complex.js',
  'equations.js',
  'base-n.js',
  'stats-tables.js',
  'glossary.js',
], 'content/calculator/');
