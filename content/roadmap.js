/* Electronics Online — staged delivery plan shown on the About page. Update `status` as stages ship. */
EL.roadmap = [
  {
    title: 'Stage 1 — Platform and core lessons',
    status: 'done',
    md:
      'The complete learning platform: course catalogue with Analog and Digital categories and subcategories, lesson engine, animations and interactive simulators, guided labs, practice generators, quizzes, timed tests, glossary, progress tracking, settings menu and the Content Studio for adding material.\n\n' +
      '**Analog:** electricity fundamentals, DC circuits, capacitors, the RC time constant, inductors, AC sine waves, semiconductors, diodes and rectifiers, BJTs, MOSFETs and the first op-amp lessons.\n\n' +
      '**Digital:** number systems, logic gates, Boolean algebra, Karnaugh maps, CMOS gates, multiplexers, decoders, adders, latches, flip-flops and counters.',
  },
  {
    title: 'Stage 2 — The rest of the analog foundation and digital basics',
    status: 'done',
    md:
      '**Analog:** conductors, switches and fuses, batteries and internal resistance, multimeters, series-parallel networks, Thevenin/Norton, superposition and the Wheatstone bridge, magnetism, electromagnetism and induction, relays, motors and generators, transformers, inductive reactance, phasors and impedance, resonance, passive filters and decibels, the oscilloscope, Zener/LED/special diodes, transistor biasing, JFETs, thyristors, and transistor amplifiers (common-emitter, followers, FET amplifiers, power amplifier classes).\n\n' +
      '**Digital:** BCD, Gray code, ASCII and parity, NAND/NOR logic, propagation delay, noise margins and power, PLAs, CPLDs and FPGAs, magnitude comparators, registers and shift registers, setup/hold timing and metastability.\n\n' +
      '**New labs** include the oscilloscope, resonance, filters, Thevenin equivalents, the Wheatstone bridge, internal resistance and meter loading, induction and the transformer, the Zener regulator, transistor switch and rectifier filter, the CE amplifier and push-pull stage, NAND-only logic, gate delay, shift registers and the timing budget.',
  },
  {
    title: 'Stage 3 — Operational amplifiers and data conversion',
    status: 'planned',
    md: 'Summing and difference amplifiers, comparators and Schmitt triggers, integrators and differentiators, active filters, oscillators, voltage regulators, non-ideal op-amp behaviour, instrumentation and log amplifiers, the differential amplifier, DACs and ADCs (weighted, R-2R, flash, tracking, dual-slope, successive approximation).',
  },
  {
    title: 'Stage 4 — Advanced digital design',
    status: 'planned',
    md: 'Finite state machines (Moore and Mealy, state assignment, minimisation, ASM charts), asynchronous circuits and hazards, multilevel synthesis, fast adders and multipliers, fixed and floating point, memory cells and arrays. A drag-and-drop logic circuit builder with simulation.',
  },
  {
    title: 'Stage 5 — Computers, HDL and FPGAs',
    status: 'planned',
    md: 'Register transfers, datapaths and ALUs, control units, a simple processor you can step through, instruction sets, pipelining, I/O and interrupts, caches and virtual memory. VHDL and Verilog side by side, testbenches with a waveform viewer, FPGA architecture, synthesis, timing and clock-domain crossing.',
  },
  {
    title: 'Stage 6 — Polish and reach',
    status: 'planned',
    md: 'Offline install (PWA), spaced-repetition review of missed questions, printable certificates for passed tests, more languages, and optional accounts so progress follows you between devices.',
  },
];
