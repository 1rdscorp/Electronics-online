/* Pack: content/digital/computer — computer design: register transfers and microoperations,
 * datapaths, ALUs and shifters, control units (Stage 5). */
EL.include([
  'kit.js',                       // EL.rtlKit: ALU, shifters, control word, square-root processor, drawing helpers
  'sim-bus-transfer.js',          // register-bus-transfer
  'sim-rtl-stepper.js',           // rtl-stepper
  'sim-alu-explorer.js',          // alu-explorer
  'sim-barrel-shifter.js',        // barrel-shifter
  'sim-datapath-cw.js',           // datapath-control-word
  'sim-sqrt-processor.js',        // sqrt-processor
  'sim-microprogram.js',          // microprogram-sequencer
  'lesson-register-transfers.js', // register-transfers
  'lesson-datapath-alu.js',       // datapath-alu
  'lesson-control-unit.js',       // control-unit
  'labs.js',                      // bus-transfer-lab, datapath-program-lab, microprogram-lab
  'exercises.js',                 // practice generators
  'glossary.js',                  // glossary terms
], 'content/digital/computer/');
