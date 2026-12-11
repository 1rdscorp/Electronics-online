/* Pack: content/digital/blocks — combinational building blocks and sequential logic. */
EL.include([
  'sim-kit.js',                   // shared drawing + gate-level simulation kit (EL.blocksKit)
  'sims-combinational.js',        // mux-demux, decoder-7seg, full-adder
  'sims-sequential.js',           // sr-latch, d-flip-flop, counter-sim
  'lesson-multiplexers.js',
  'lesson-decoders-encoders.js',
  'lesson-adders.js',
  'lesson-latches.js',
  'lesson-flip-flops.js',
  'lesson-counters.js',
  'labs.js',                      // adder-lab, counter-lab
  'exercises.js',
  'glossary.js',
], 'content/digital/blocks/');
