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
    status: 'done',
    md:
      '**Op-amp circuits:** summing, averaging and difference amplifiers, transimpedance amplifiers, comparators, Schmitt triggers and window comparators, integrators and differentiators, active filters (Sallen-Key, Butterworth, Bessel and Chebyshev, band-pass and notch), oscillators (Wien bridge, phase shift, LC and crystal, relaxation and function generators), and linear and switching voltage regulators.\n\n' +
      '**Real devices:** the differential pair and CMRR, offset and bias currents, gain–bandwidth, slew rate and full-power bandwidth, instrumentation, log and antilog amplifiers, precision rectifiers.\n\n' +
      '**Data conversion & measurement:** DACs (binary-weighted and R-2R), sampling, aliasing and quantization, flash, tracking, dual-slope and successive-approximation ADCs, sensors (thermocouples, RTDs, thermistors, strain gauges, encoders) and the 4–20 mA loop.\n\n' +
      '**New labs** include the difference amplifier, Schmitt trigger, integrator, active-filter Bode plot, relaxation oscillator, series regulator, differential pair, gain–bandwidth, slew rate, instrumentation amplifier, DAC testing, a successive-approximation ADC, aliasing and the thermocouple.',
  },
  {
    title: 'Stage 4 — Advanced digital design',
    status: 'done',
    md:
      '**State machines:** Moore and Mealy machines, state diagrams and tables, analysing a clocked circuit, the step-by-step design procedure with D, JK and T flip-flops, state minimisation (partitioning and implication charts), state assignment (binary, Gray, one-hot), and ASM and ASMD charts with a one-hot controller.\n\n' +
      '**Asynchronous circuits and optimisation:** fundamental mode, flow tables, races and hazards (static, dynamic, essential) and how consensus terms remove them; multilevel synthesis by factoring and decomposition.\n\n' +
      '**Arithmetic and memory:** carry-lookahead and carry-select adders, array and shift-and-add multipliers, fixed-point (Q format) and IEEE 754 floating point; ROM types, RAM organisation and timing, memory maps, and the SRAM and DRAM cells with sense amplifiers and refresh.\n\n' +
      '**The logic circuit builder** (*Builder* in the menu): drag-and-drop gates, switches, clocks, flip-flops and displays, live simulation with gate delays, truth tables with the minimal SOP, a timing view, saving and JSON export. Lessons and labs can embed it with a ready-made circuit.\n\n' +
      '**New labs** include a Moore/Mealy sequence detector, designing a state machine, running an ASM chart, state minimisation, hazards, multilevel logic, adder delays, a shift-and-add multiplier, IEEE 754, SRAM read/write, DRAM refresh, memory timing, and building an adder and a counter in the builder.',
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
