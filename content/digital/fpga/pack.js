/* Pack: content/digital/fpga — inside an FPGA, synthesis and timing, crossing clock domains (Stage 5). */
EL.include([
  'kit.js',                    // EL.fpgaKit: PLL / BRAM / LUT / MTBF models, SVG helpers
  'sim-pll-lock.js',           // pll-lock
  'sim-static-timing.js',      // static-timing
  'sim-lut-mapping.js',        // lut-mapping
  'sim-block-ram.js',          // block-ram-port
  'sim-cdc.js',                // cdc-synchronizer
  'sim-async-fifo.js',         // async-fifo
  'lesson-fpga-architecture.js',
  'lesson-synthesis-timing.js',
  'lesson-clock-domains.js',
  'labs.js',                   // pll-lab, timing-closure-lab, cdc-lab
  'exercises.js',              // 8 practice generators
  'glossary.js',
], 'content/digital/fpga/');
