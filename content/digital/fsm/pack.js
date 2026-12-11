/* Pack: content/digital/fsm — finite state machines: Moore and Mealy machines, the design
 * procedure, ASM charts. Stage 4. */
EL.include([
  'kit.js',                       // EL.fsmKit: machines, synthesis, state-diagram and ASM drawing helpers
  'sims-fsm.js',                  // fsm-inside, moore-mealy-detector
  'sim-synthesis.js',             // fsm-synthesis
  'sim-asm.js',                   // asm-chart-runner
  'lesson-fsm-intro.js',          // fsm-intro
  'lesson-fsm-design.js',         // fsm-design
  'lesson-asm-charts.js',         // asm-charts
  'labs.js',                      // sequence-detector-lab, fsm-design-lab, asm-chart-lab
  'exercises.js',                 // practice generators
  'glossary.js',                  // 17 terms
], 'content/digital/fsm/');
