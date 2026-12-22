/* Electronics Online — staged delivery plan shown on the About page. Update `status` as stages ship. */
EL.roadmap = [
  {
    title: 'Stage 1 — Platform and core lessons',
    status: 'done',
    md:
      'The complete learning platform: course catalog with Analog and Digital categories and subcategories, lesson engine, animations and interactive simulators, guided labs, practice generators, quizzes, timed tests, glossary, progress tracking, settings menu and the Content Studio for adding material.\n\n' +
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
      '**State machines:** Moore and Mealy machines, state diagrams and tables, analyzing a clocked circuit, the step-by-step design procedure with D, JK and T flip-flops, state minimization (partitioning and implication charts), state assignment (binary, Gray, one-hot), and ASM and ASMD charts with a one-hot controller.\n\n' +
      '**Asynchronous circuits and optimization:** fundamental mode, flow tables, races and hazards (static, dynamic, essential) and how consensus terms remove them; multilevel synthesis by factoring and decomposition.\n\n' +
      '**Arithmetic and memory:** carry-lookahead and carry-select adders, array and shift-and-add multipliers, fixed-point (Q format) and IEEE 754 floating point; ROM types, RAM organization and timing, memory maps, and the SRAM and DRAM cells with sense amplifiers and refresh.\n\n' +
      '**The logic circuit builder** (on the *Tools* page): drag-and-drop gates, switches, clocks, flip-flops and displays, live simulation with gate delays, truth tables with the minimal SOP, a timing view, saving and JSON export. Lessons and labs can embed it with a ready-made circuit.\n\n' +
      '**New labs** include a Moore/Mealy sequence detector, designing a state machine, running an ASM chart, state minimization, hazards, multilevel logic, adder delays, a shift-and-add multiplier, IEEE 754, SRAM read/write, DRAM refresh, memory timing, and building an adder and a counter in the builder.',
  },
  {
    title: 'Stage 5 — Computers, HDL and FPGAs',
    status: 'done',
    md:
      '**Computer design:** register transfer notation and buses; the datapath with its register file, ALU, status flags and barrel shifter, driven by control words; hardwired and microprogrammed control units, built around a small square-root processor in VHDL and Verilog; pipelining with hazards, forwarding, stalls and branch prediction; I/O interfaces, handshaking, polling, interrupts with daisy-chain and encoder priority, and DMA; the memory hierarchy, caches and virtual memory.\n\n' +
      '**EO-8 and the CPU simulator** (on the *Tools* page): an original 8-bit teaching processor with 36 instructions. Write assembly, assemble it, and watch each clock cycle move through the datapath, with breakpoints, memory-mapped switches, LEDs and a display, interrupts and 11 example programs. Two lessons cover the processor, instruction sets, addressing modes and the stack.\n\n' +
      '**HDL and FPGAs:** what an HDL is; VHDL and Verilog side by side, where every listing comes in both languages with a switch that remembers your choice; testbenches; FPGA architecture (LUTs, carry chains, routing, block RAM, DSP slices, PLLs); synthesis, static timing analysis and timing closure; and clock-domain crossing with synchronizers, Gray code and asynchronous FIFOs.\n\n' +
      '**The HDL simulator** (on the *Tools* page): write a design and a testbench in VHDL or Verilog, run them in the browser and read the waveforms and the console. It comes with eleven examples in both languages, and its results match GHDL and Icarus Verilog.\n\n' +
      '**New labs** include bus transfers, programming a datapath with control words, a microprogrammed controller, the fetch–execute cycle, loop timing, subroutines and the stack, pipeline hazards, interrupts, a cache, latch inference, blocking and non-blocking assignments, std_logic resolution, writing and debugging testbenches, a PLL, timing closure and clock-domain crossing. There are new tests on computer design and on HDL and FPGAs.',
  },
  {
    title: 'Stage 6 — Polish and reach',
    status: 'done',
    md: 'Install the course as an app and use it offline (*Settings → Offline and install*, when the site is opened from its web address). Questions you miss come back in the [review deck](#review) after 1, 3, 7, 14 and 30 days. Each test you pass earns a certificate to print or save as an image. Small problems in the engines noted in earlier stages are fixed.\n\n**Your progress on every device:** opened at its claude.ai link, the course can save your progress privately to your Claude account and keep every device where you are signed in up to date (*Settings → Sync with your Claude account*). Anywhere else, a transfer code, or its QR code, moves progress to another device (*Settings → Move progress to another device*). Codes, backup files and sync all add to what a device already has: nothing is lost.',
  },
  {
    title: 'Stage 7 — Calculator skills',
    status: 'done',
    md: 'A new track, **Calculator Skills**, teaches the site’s own engineering calculator for electronics: the screen and keys, entering calculations correctly, scientific and engineering notation, memory and formulas, logs and decibels, exponentials and time constants, angles, complex impedance, simultaneous equations, number bases and statistics. The track is now part of **Extra Materials**, which also holds the [Ohm’s law wheel](#lesson-ohms-law-wheel) and the [resistor color code chart](#lesson-resistor-colour-chart).\n\n' +
      '**Calculator keys everywhere:** practice problems, quiz questions and tests across the course show how to key each calculation on the engineering calculator, with metric prefixes (*Settings → Calculator keystrokes* hides them), what the screen shows, and how to read it with a prefix. *Play the keys* steps through them one at a time.',
  },
  {
    title: 'Stage 8 — More from the books',
    status: 'done',
    md: 'Four more books were compared with the course: Kleitz’s *Digital Electronics: A Practical Approach with VHDL*, Maini’s *Digital Electronics: Principles, Devices and Applications*, Sarkar, De and Sarkar’s *Foundation of Digital Electronics and Logic Design*, and Scherz and Monk’s *Practical Electronics for Inventors*. This stage adds what they cover and the course did not, and points every lesson to the chapters to read in them.\n\n' +
      '**Digital:** binary multiplication and division, error-correcting codes, the Quine–McCluskey method, TTL, ECL and the other logic families, open-collector and tri-state outputs and interfacing, troubleshooting digital circuits, multivibrators and the 555 timer, one-shots and clock oscillators, counter ICs, LED and LCD displays, and a new subcategory on microprocessor systems and microcontrollers.\n\n' +
      '**Analog:** a new *Practical Electronics* subcategory (safety and grounding, building and soldering circuits, bench instruments, protecting circuits, heat and heat sinks), optoelectronics, IGBTs and UJTs, motor drivers, harmonics and Fourier series, audio electronics and more sensors.',
  },
  {
    title: 'Stage 9 — A full review and the analog circuit builder',
    status: 'done',
    md: 'Every lesson, guided lab, practice set, test, simulator and tool was read again from start to finish and checked in the browser: errors fixed, explanations made clearer, worked examples and checks added where they were thin, and simulators and labs polished. The course now uses US spelling and wording throughout, with 120 V, 60 Hz examples for household power.\n\n' +
      'The **analog circuit builder** joins the logic circuit builder on the [Tools](#tools) page: place resistors, capacitors, inductors, diodes, transistors, op-amps and sources on a grid, wire them up, and measure with voltmeters, ammeters, an oscilloscope and a Bode plot while the circuit runs. Many analog lessons open it with their circuit already built.\n\n' +
      'The engineering calculator, the CPU simulator and the HDL simulator were each compared with an independent reference over thousands of cases, and search now finds glossary terms by their older or British names.',
  },
];
