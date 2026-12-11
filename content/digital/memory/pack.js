/* Pack: content/digital/memory — ROM and RAM basics, inside SRAM and DRAM cells (Stage 4). */
EL.include([
  'kit.js',                    // EL.memKit: formatting, transistor and bus drawing, SVG helpers
  'sim-memory-array.js',       // memory-array
  'sim-rom-lookup.js',         // rom-lookup
  'sim-sram-cell.js',          // sram-cell-inside
  'sim-dram-cell.js',          // dram-cell-inside
  'sim-memory-timing.js',      // memory-timing
  'lesson-memory-basics.js',   // memory-basics
  'lesson-sram-dram.js',       // sram-dram
  'labs.js',                   // sram-read-write-lab, dram-refresh-lab, memory-timing-lab
  'exercises.js',              // practice generators
  'glossary.js',               // memory glossary terms
], 'content/digital/memory/');
