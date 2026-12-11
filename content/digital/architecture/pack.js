/* Pack: content/digital/architecture — pipelining, I/O and interrupts, caches and virtual memory (Stage 5). */
EL.include([
  'kit.js',                       // EL.archKit: pipeline, cache and virtual-memory models, drawing helpers
  'sim-pipeline-diagram.js',      // pipeline-diagram
  'sim-pipeline-throughput.js',   // pipeline-throughput
  'sim-interrupt-sequence.js',    // interrupt-sequence
  'sim-priority-interrupt.js',    // priority-interrupt
  'sim-io-transfer-modes.js',     // io-transfer-modes
  'sim-cache.js',                 // cache-sim
  'sim-virtual-memory.js',        // virtual-memory
  'lesson-pipelining.js',         // lesson: pipelining
  'lesson-io-interrupts.js',      // lesson: io-interrupts
  'lesson-memory-hierarchy.js',   // lesson: memory-hierarchy
  'labs.js',                      // labs: pipeline-hazards-lab, interrupt-lab, cache-lab
  'exercises.js',                 // practice generators
  'glossary.js',                  // glossary terms
],'content/digital/architecture/');
