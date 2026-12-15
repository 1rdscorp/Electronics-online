/* Electronics Online — the curriculum map.
 *
 * Categories → subcategories → topics. A topic becomes a real lesson as soon as a lesson
 * with the same id is registered (EL.lesson({ id: ... })). Topics without a lesson are shown
 * as "planned" with the stage they are scheduled for. To add a brand-new topic, either add it
 * here or simply register a lesson with a new id and an existing subcategory.
 */
EL.curriculum({
  categories: [
    {
      id: 'analog',
      title: 'Analog Electronics',
      kicker: 'Continuous signals',
      blurb: 'From charge and Ohm’s law to capacitors, AC, diodes, transistors and op-amps — signals that can take any value.',
      subcategories: [
        {
          id: 'basics',
          title: 'Electricity Fundamentals',
          blurb: 'Units, charge, voltage, current, resistance, Ohm’s law and power.',
          topics: [
            { id: 'units-and-notation', title: 'Units, prefixes and engineering notation', stage: 1 },
            { id: 'charge-voltage-current', title: 'Charge, voltage and current', stage: 1 },
            { id: 'resistance-and-resistors', title: 'Resistance and resistors', stage: 1 },
            { id: 'ohms-law', title: 'Ohm’s law', stage: 1 },
            { id: 'power-and-energy', title: 'Electric power and energy', stage: 1 },
            { id: 'conductors-and-insulators', title: 'Conductors, insulators, switches and fuses', stage: 2 },
            { id: 'batteries-and-sources', title: 'Batteries, cells and internal resistance', stage: 2 },
          ],
        },
        {
          id: 'dc-circuits',
          title: 'DC Circuits',
          blurb: 'Series, parallel and series-parallel circuits, dividers, Kirchhoff’s laws and network theorems.',
          topics: [
            { id: 'series-circuits', title: 'Series circuits', stage: 1 },
            { id: 'parallel-circuits', title: 'Parallel circuits', stage: 1 },
            { id: 'voltage-dividers', title: 'Voltage and current dividers', stage: 1 },
            { id: 'kirchhoffs-laws', title: 'Kirchhoff’s laws', stage: 1 },
            { id: 'series-parallel', title: 'Series-parallel circuits', stage: 2 },
            { id: 'thevenin-norton', title: 'Thevenin’s and Norton’s theorems', stage: 2 },
            { id: 'superposition', title: 'Superposition and Millman’s theorem', stage: 2 },
            { id: 'wheatstone-bridge', title: 'The Wheatstone bridge', stage: 2 },
            { id: 'multimeters', title: 'Analog and digital multimeters', stage: 2 },
          ],
        },
        {
          id: 'magnetism',
          title: 'Magnetism & Electromagnetism',
          blurb: 'Magnetic fields, electromagnets, induction, relays and motors.',
          topics: [
            { id: 'magnetic-fields', title: 'Magnetic fields and flux', stage: 2 },
            { id: 'electromagnetism', title: 'Electromagnetism and the B-H curve', stage: 2 },
            { id: 'electromagnetic-induction', title: 'Electromagnetic induction', stage: 2 },
            { id: 'relays-and-motors', title: 'Relays, motors and generators', stage: 2 },
          ],
        },
        {
          id: 'ac-circuits',
          title: 'AC & Reactive Circuits',
          blurb: 'Sine waves, capacitors, inductors, time constants, reactance, impedance, resonance and filters.',
          topics: [
            { id: 'sine-wave', title: 'Alternating current and the sine wave', stage: 1 },
            { id: 'capacitors', title: 'Capacitors', stage: 1 },
            { id: 'rc-time-constant', title: 'RC time constant: charging and discharging', stage: 1 },
            { id: 'capacitive-reactance', title: 'Capacitive reactance and RC circuits', stage: 1 },
            { id: 'inductors', title: 'Inductors and the RL time constant', stage: 1 },
            { id: 'inductive-reactance', title: 'Inductive reactance and RL circuits', stage: 2 },
            { id: 'phasors-impedance', title: 'Phasors, complex numbers and impedance', stage: 2 },
            { id: 'resonance', title: 'RLC circuits and resonance', stage: 2 },
            { id: 'passive-filters', title: 'Passive filters and decibels', stage: 2 },
            { id: 'transformers', title: 'Transformers', stage: 2 },
            { id: 'oscilloscope', title: 'Using the oscilloscope', stage: 2 },
          ],
        },
        {
          id: 'semiconductors',
          title: 'Semiconductor Devices',
          blurb: 'Doping, PN junctions, diodes, rectifiers, BJTs, FETs and thyristors.',
          topics: [
            { id: 'semiconductor-basics', title: 'Semiconductors, doping and holes', stage: 1 },
            { id: 'pn-junction-diode', title: 'The PN-junction diode', stage: 1 },
            { id: 'rectifiers', title: 'Rectifiers and DC power supplies', stage: 1 },
            { id: 'bjt', title: 'Bipolar junction transistors', stage: 1 },
            { id: 'mosfet', title: 'MOSFETs', stage: 1 },
            { id: 'special-diodes', title: 'Zener, LED and special-purpose diodes', stage: 2 },
            { id: 'bjt-biasing', title: 'Transistor biasing', stage: 2 },
            { id: 'jfet', title: 'JFETs', stage: 2 },
            { id: 'thyristors', title: 'SCRs, triacs and diacs', stage: 2 },
          ],
        },
        {
          id: 'amplifiers',
          title: 'Transistor Amplifiers',
          blurb: 'Small-signal amplifiers, emitter followers, power amplifier classes and the differential pair.',
          topics: [
            { id: 'common-emitter-amp', title: 'The common-emitter amplifier', stage: 2 },
            { id: 'emitter-follower', title: 'Common-collector and common-base amplifiers', stage: 2 },
            { id: 'fet-amplifiers', title: 'FET amplifiers', stage: 2 },
            { id: 'power-amplifiers', title: 'Power amplifiers: classes A, B, AB and C', stage: 2 },
            { id: 'differential-amplifier', title: 'The differential amplifier', stage: 3 },
          ],
        },
        {
          id: 'op-amps',
          title: 'Operational Amplifiers',
          blurb: 'The ideal op-amp, feedback, amplifiers, comparators, filters, oscillators and regulators.',
          topics: [
            { id: 'op-amp-basics', title: 'The operational amplifier', stage: 1 },
            { id: 'inverting-noninverting', title: 'Inverting and non-inverting amplifiers', stage: 1 },
            { id: 'summing-difference', title: 'Summing, difference and follower circuits', stage: 3 },
            { id: 'comparators', title: 'Comparators and Schmitt triggers', stage: 3 },
            { id: 'integrator-differentiator', title: 'Integrators and differentiators', stage: 3 },
            { id: 'active-filters', title: 'Active filters', stage: 3 },
            { id: 'oscillators', title: 'Oscillators', stage: 3 },
            { id: 'voltage-regulators', title: 'Voltage regulators and power-supply circuits', stage: 3 },
            { id: 'nonideal-op-amps', title: 'Non-ideal op-amp behaviour', stage: 3 },
            { id: 'instrumentation-amps', title: 'Instrumentation, log and special amplifiers', stage: 3 },
          ],
        },
        {
          id: 'conversion',
          title: 'Data Conversion & Measurement',
          blurb: 'Where analog meets digital: DACs, ADCs, sensors and measurement.',
          topics: [
            { id: 'dac', title: 'Digital-to-analog converters', stage: 3 },
            { id: 'adc', title: 'Analog-to-digital converters', stage: 3 },
            { id: 'sensors-and-measurement', title: 'Sensors, transducers and measurement', stage: 3 },
          ],
        },
      ],
    },
    {
      id: 'digital',
      title: 'Digital Electronics',
      kicker: 'Discrete signals',
      blurb: 'Binary numbers, logic gates, Boolean algebra, combinational and sequential circuits, up to processors and FPGAs.',
      subcategories: [
        {
          id: 'numbers',
          title: 'Number Systems & Codes',
          blurb: 'Binary, hexadecimal, binary arithmetic, signed numbers and codes.',
          topics: [
            { id: 'binary-numbers', title: 'Binary, octal and hexadecimal', stage: 1 },
            { id: 'signed-numbers', title: 'Binary arithmetic and two’s complement', stage: 1 },
            { id: 'digital-codes', title: 'BCD, Gray code and ASCII', stage: 2 },
            { id: 'fixed-floating-point', title: 'Fixed-point and floating-point numbers', stage: 4 },
          ],
        },
        {
          id: 'logic',
          title: 'Logic Gates & Boolean Algebra',
          blurb: 'Gates and truth tables, Boolean algebra, canonical forms and Karnaugh maps.',
          topics: [
            { id: 'logic-gates', title: 'Logic gates and truth tables', stage: 1 },
            { id: 'boolean-algebra', title: 'Boolean algebra and De Morgan’s theorems', stage: 1 },
            { id: 'karnaugh-maps', title: 'Karnaugh maps and minimisation', stage: 1 },
            { id: 'universal-gates', title: 'NAND/NOR logic and XOR circuits', stage: 2 },
            { id: 'multilevel-synthesis', title: 'Multilevel synthesis and optimisation', stage: 4 },
          ],
        },
        {
          id: 'logic-families',
          title: 'Implementation Technology',
          blurb: 'How gates are built from transistors, timing, and programmable logic.',
          topics: [
            { id: 'cmos-logic', title: 'Transistor switches and CMOS gates', stage: 1 },
            { id: 'gate-timing', title: 'Propagation delay, fan-out and noise margins', stage: 2 },
            { id: 'programmable-logic', title: 'PLAs, CPLDs and FPGAs', stage: 2 },
          ],
        },
        {
          id: 'combinational',
          title: 'Combinational Building Blocks',
          blurb: 'Multiplexers, decoders, encoders, adders, subtractors and comparators.',
          topics: [
            { id: 'multiplexers', title: 'Multiplexers and demultiplexers', stage: 1 },
            { id: 'decoders-encoders', title: 'Decoders, encoders and seven-segment displays', stage: 1 },
            { id: 'adders', title: 'Adders and subtractors', stage: 1 },
            { id: 'comparators-digital', title: 'Magnitude comparators and code converters', stage: 2 },
            { id: 'fast-adders', title: 'Carry-lookahead adders and multipliers', stage: 4 },
          ],
        },
        {
          id: 'sequential',
          title: 'Sequential Logic',
          blurb: 'Latches, flip-flops, registers, counters and timing.',
          topics: [
            { id: 'latches', title: 'Latches: storing a bit', stage: 1 },
            { id: 'flip-flops', title: 'Edge-triggered flip-flops', stage: 1 },
            { id: 'counters', title: 'Counters', stage: 1 },
            { id: 'shift-registers', title: 'Registers and shift registers', stage: 2 },
            { id: 'sequential-timing', title: 'Setup, hold and metastability', stage: 2 },
          ],
        },
        {
          id: 'state-machines',
          title: 'Finite State Machines',
          blurb: 'Moore and Mealy machines, state diagrams, state assignment and ASM charts.',
          topics: [
            { id: 'fsm-intro', title: 'State machines: Moore and Mealy', stage: 4 },
            { id: 'fsm-design', title: 'Designing a state machine step by step', stage: 4 },
            { id: 'state-minimisation', title: 'State minimisation and assignment', stage: 4 },
            { id: 'asm-charts', title: 'ASM charts', stage: 4 },
            { id: 'asynchronous-circuits', title: 'Asynchronous circuits and hazards', stage: 4 },
          ],
        },
        {
          id: 'memory',
          title: 'Memory',
          blurb: 'ROM, SRAM and DRAM cells, memory arrays, caches and virtual memory.',
          topics: [
            { id: 'memory-basics', title: 'Memory basics: ROM and RAM', stage: 4 },
            { id: 'sram-dram', title: 'Inside SRAM and DRAM cells', stage: 4 },
            { id: 'memory-hierarchy', title: 'Cache and virtual memory', stage: 5 },
          ],
        },
        {
          id: 'computer',
          title: 'Computer Design',
          blurb: 'Register transfers, datapaths, ALUs, control units and a simple processor.',
          topics: [
            { id: 'register-transfers', title: 'Register transfers and microoperations', stage: 5 },
            { id: 'datapath-alu', title: 'Datapaths, ALUs and shifters', stage: 5 },
            { id: 'control-unit', title: 'Control units', stage: 5 },
            { id: 'simple-processor', title: 'Building a simple processor', stage: 5 },
            { id: 'instruction-sets', title: 'Instruction sets and addressing modes', stage: 5 },
            { id: 'pipelining', title: 'Pipelining, RISC and CISC', stage: 5 },
            { id: 'io-interrupts', title: 'Input/output and interrupts', stage: 5 },
          ],
        },
        {
          id: 'hdl-fpga',
          title: 'HDL & FPGA Design',
          blurb: 'VHDL and Verilog, simulation and testbenches, FPGA architecture and the build flow.',
          topics: [
            { id: 'hdl-intro', title: 'Hardware description languages', stage: 5 },
            { id: 'vhdl-basics', title: 'VHDL basics', stage: 5 },
            { id: 'verilog-basics', title: 'Verilog basics', stage: 5 },
            { id: 'testbenches', title: 'Simulation and testbenches', stage: 5 },
            { id: 'fpga-architecture', title: 'Inside an FPGA: LUTs, flip-flops, block RAM, DSP, PLL', stage: 5 },
            { id: 'synthesis-timing', title: 'Synthesis, place & route and timing', stage: 5 },
            { id: 'clock-domains', title: 'Crossing clock domains', stage: 5 },
          ],
        },
      ],
    },
    {
      // Extra Materials (titled Calculator Skills until the Ohm's law wheel joined it; the id stays 'calculator')
      id: 'calculator',
      title: 'Extra Materials',
      kicker: 'Reference tools & calculator skills',
      blurb: 'Material that supports the whole course: the Ohm’s law wheel and a resistor colour code chart, and keying electronics calculations into the Casio fx-115MS and fx-991EX — notation and prefixes, memory and formulas, decibels and time constants, complex impedance, simultaneous equations and number bases.',
      subcategories: [
        {
          id: 'reference-tools',
          title: 'Reference Tools',
          blurb: 'Interactive charts to keep open while you work: the Ohm’s law wheel and the resistor colour code chart.',
          topics: [
            { id: 'ohms-law-wheel', title: 'The Ohm’s law wheel', stage: 7 },
            { id: 'resistor-colour-chart', title: 'The resistor colour code chart', stage: 7 },
          ],
        },
        {
          id: 'calc-basics',
          title: 'Calculator Basics',
          blurb: 'The keys, modes and setup of both calculators, entering calculations correctly, scientific and engineering notation, memory and formulas.',
          topics: [
            { id: 'calc-getting-started', title: 'Meet the fx-115MS and fx-991EX', stage: 7 },
            { id: 'calc-entering', title: 'Entering calculations correctly', stage: 7 },
            { id: 'calc-notation', title: 'Scientific and engineering notation', stage: 7 },
            { id: 'calc-memory', title: 'Memory, variables and formulas', stage: 7 },
          ],
        },
        {
          id: 'calc-circuits',
          title: 'Calculator for Circuits',
          blurb: 'Logs, decibels and time constants, angles and phasors, complex impedance, simultaneous equations, number bases and statistics.',
          topics: [
            { id: 'calc-logs-angles', title: 'Logs, exponentials and angles', stage: 7 },
            { id: 'calc-complex', title: 'Complex numbers for AC circuits', stage: 7 },
            { id: 'calc-equations', title: 'Solving equations', stage: 7 },
            { id: 'calc-base-n', title: 'Number bases and logic', stage: 7 },
            { id: 'calc-stats-tables', title: 'Statistics, tables and calculus', stage: 7 },
          ],
        },
      ],
    },
  ],
});
