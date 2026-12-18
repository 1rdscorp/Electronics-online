/* Lesson: Building circuits: breadboards, soldering and PCBs (analog / practical). */
(function () {
  'use strict';
  const S = EL.practicalKit.svg;
  const MUTED = 'var(--c-muted)', BAD = 'var(--c-bad)', GOOD = 'var(--c-good)', ACC = 'var(--c-accent)';

  /** Schematic conventions: rails, designators, net labels and junctions. */
  function conventionsSvg() {
    let b = '';
    // left: a small LED driver drawn the conventional way
    b += S.rail(70, 34, '+5V');
    b += S.L(70, 34, 70, 56) + S.res(70, 56, 70, 118, { len: 40 });
    b += S.t(92, 84, 'R1', { size: 12.5, anchor: 'start' }) + S.t(92, 100, '330 Ω', { size: 11.5, weight: 500, color: MUTED, anchor: 'start' });
    b += S.L(70, 118, 70, 136) + S.diode(70, 136, 70, 176, { kind: 'led' });
    b += S.t(92, 160, 'D1', { size: 12.5, anchor: 'start' });
    b += S.L(70, 176, 70, 196);
    const q = S.npn(86, 216, 18);
    b += q.svg;
    b += S.L(q.c[0], q.c[1], 70, 196) + S.L(q.e[0], q.e[1], q.e[0], 262) + S.gnd(q.e[0], 270);
    b += S.t(112, 222, 'Q1', { size: 12.5, anchor: 'start' });
    b += S.res(q.b[0], q.b[1], q.b[0] - 62, q.b[1], { len: 30 });
    b += S.t(q.b[0] - 31, q.b[1] - 14, 'R2 4.7k', { size: 11.5 });
    b += S.L(q.b[0] - 62, q.b[1], q.b[0] - 78, q.b[1]);
    b += S.poly([[q.b[0] - 78, q.b[1]], [q.b[0] - 70, q.b[1] - 8], [q.b[0] - 116, q.b[1] - 8], [q.b[0] - 116, q.b[1] + 8], [q.b[0] - 70, q.b[1] + 8]], { fill: 'none', color: ACC, w: 1.6 });
    b += S.t(q.b[0] - 95, q.b[1] + 4.5, 'LED_ON', { size: 10.5, color: ACC });
    b += S.t(150, 296, 'reference designators, values, rails, a net label', { size: 11.5, color: MUTED });
    // right: junctions
    const jx = 380;
    b += S.L(jx - 30, 70, jx + 30, 70) + S.L(jx, 70, jx, 110) + S.dot(jx, 70, 4.2);
    b += S.t(jx + 50, 76, 'joined: a dot', { size: 12, color: GOOD, anchor: 'start' });
    b += S.L(jx - 30, 160, jx + 30, 160) + S.L(jx, 130, jx, 190);
    b += S.t(jx + 50, 166, 'crossing, no dot: not joined', { size: 12, color: MUTED, anchor: 'start' });
    b += S.L(jx - 30, 250, jx + 30, 250) + S.L(jx, 220, jx, 280) + S.dot(jx, 250, 4.2);
    b += S.t(jx + 50, 248, 'four-way with a dot: avoid', { size: 12, color: BAD, anchor: 'start' });
    b += S.t(jx + 50, 264, '(a missing dot is easy to misread)', { size: 11, weight: 500, color: MUTED, anchor: 'start' });
    return S.svg(640, 306, b, 'Schematic conventions: a +5V rail, reference designators and values, a net label, and the meaning of junction dots');
  }

  /** A through-hole joint: good fillet against cold and starved joints (cross-sections). */
  function jointsSvg() {
    let b = '';
    const joint = (x, kind, title, col) => {
      const top = 96;
      b += S.rect(x - 60, top, 120, 18, { fill: 'var(--c-good)', opacity: 0.35 });
      b += S.rect(x - 42, top - 4, 84, 4, { fill: 'var(--c-copper)' });
      b += S.rect(x - 4, top - 54, 8, 92, { fill: 'var(--c-metal)' });
      if (kind === 'good') b += S.path('M' + (x - 40) + ' ' + (top - 4) + ' Q' + (x - 6) + ' ' + (top - 6) + ' ' + (x - 4) + ' ' + (top - 40) + ' L' + (x + 4) + ' ' + (top - 40) + ' Q' + (x + 6) + ' ' + (top - 6) + ' ' + (x + 40) + ' ' + (top - 4) + ' Z', { fill: '#c9ced6', color: '#7b828c', w: 1.2 });
      if (kind === 'cold') b += '<circle cx="' + x + '" cy="' + (top - 26) + '" r="17" style="fill:#aab0b8;stroke:#6f757e;stroke-width:1.2"/>';
      if (kind === 'blob') b += S.path('M' + (x - 44) + ' ' + (top - 4) + ' C' + (x - 52) + ' ' + (top - 50) + ' ' + (x + 52) + ' ' + (top - 50) + ' ' + (x + 44) + ' ' + (top - 4) + ' Z', { fill: '#c9ced6', color: '#7b828c', w: 1.2 });
      b += S.t(x, top + 42, title, { size: 12.5, color: col });
    };
    joint(80, 'good', 'good: concave, wetted', GOOD);
    joint(240, 'cold', 'cold: ball, pad not wetted', BAD);
    joint(400, 'blob', 'too much: convex blob', BAD);
    return S.svg(480, 150, b, 'Cross-sections of a good solder joint with a concave fillet, a cold joint that has balled up, and a joint with too much solder');
  }

  EL.lesson({
    id: 'building-circuits',
    subcategory: 'practical',
    title: 'Building circuits: breadboards, soldering and PCBs',
    summary: 'From a schematic to a working circuit: drawing and reading schematics, simulating first, the solderless breadboard and its limits, stripboard and perfboard, component packages, soldering and desoldering, printed circuit boards and trace widths, and a method for testing and debugging what you build.',
    level: 'beginner',
    minutes: 55,
    objectives: [
      'Read and draw schematics with junction dots, net labels, reference designators and power symbols',
      'Explain how a solderless breadboard is connected inside, use it well and know its limits',
      'Choose between breadboard, stripboard, perfboard and a printed circuit board, and recognize common through-hole and surface-mount packages',
      'Make and inspect a good solder joint, and desolder a part',
      'Describe the steps from schematic capture to Gerber files, size a PCB trace for its current, and test a new circuit step by step',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 7, Hands-on Electronics (7.2 Constructing Circuits: 7.2.1 Drawing a Circuit Schematic to 7.2.11 Troubleshooting the Circuits You Build; 7.5.16 Soldering Equipment, 7.5.17 Prototyping Boards, 7.5.18 Hand Tools, 7.5.19 Wires, Cables, Hardware, and Chemicals, 7.5.22 Electronic CAD Programs)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.6.1 IC Packages); Chapter 2, Theory (2.37 SPICE: how it works and its limitations)' },
    ],
    tags: ['breadboard', 'protoboard', 'stripboard', 'perfboard', 'soldering', 'solder', 'flux', 'desoldering', 'pcb', 'gerber', 'trace width', 'smd', 'through-hole', 'packages', 'schematic', 'spice', 'debugging'],
    blocks: [
      {
        type: 'text',
        md:
          'A schematic tells you **what connects to what**. It says nothing about where the parts sit, how long the wires are or which way around a chip goes on the board. Turning it into a working circuit is a craft of its own, and most beginners’ circuits fail not because the design is wrong but because a wire is in the wrong hole or a joint never wetted.\n\n' +
          'The usual path is: draw the schematic, try it in a simulator, build it on a breadboard and test it, then make it permanent on stripboard or a printed circuit board. Each step catches a different kind of mistake.',
      },
      { type: 'text', md: '## Reading and drawing schematics' },
      {
        type: 'text',
        md:
          'A few conventions make schematics readable:\n\n' +
          '* **Reference designators** name each part: R for resistors, C capacitors, L inductors, D diodes, Q transistors, U integrated circuits, J connectors, SW switches, F fuses, Y crystals. They are numbered (R1, R2…) and the value goes beside them.\n' +
          '* **Power symbols** replace long supply wires: a bar labeled +5V or VCC for a rail, and a ground symbol for 0 V. Every symbol with the same name is the same node.\n' +
          '* **Net labels** do the same for signals: two wires labeled LED_ON are connected even if no line joins them.\n' +
          '* **Junction dots** mark where wires join. Two lines crossing without a dot are *not* connected. Draw T-junctions rather than four-way crossings, so a missing or smudged dot cannot change the meaning.\n' +
          '* Signals usually flow **left to right**, with higher voltages toward the top.',
      },
      { type: 'figure', svg: conventionsSvg(), caption: 'A small LED driver drawn with rails, designators, values and a net label, and what junction dots mean.' },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Simulate first, but trust the bench',
        md: 'A circuit simulator such as SPICE turns the schematic into a netlist and solves it: bias points, frequency response, waveforms. It is quick to try ideas and to catch outright design errors. But it only knows what the models and the schematic tell it. Breadboard capacitance, wiring inductance, the resistance of contacts, heat, noise picked up from the room and a part that behaves differently from its model are all missing. A simulation that works is a good start, not a proof.',
      },
      { type: 'text', md: '## The solderless breadboard' },
      {
        type: 'text',
        md:
          'A **[[breadboard]]** (or *protoboard*) is a plastic block full of holes on a 0.1 inch (2.54 mm) grid. Under the holes sit spring-metal clips:\n\n' +
          '* In the main area, each **half-column of five holes** (rows a–e, or f–j) is one strip. Anything pushed into the same five holes is connected.\n' +
          '* A **channel** down the middle separates the two halves. A chip in a DIP package straddles it, so each of its pins gets its own strip with four free holes for connections.\n' +
          '* Long **rails** along the edges carry the supply and ground. On some boards each rail is split in the middle: check with a meter, or bridge the gap with a jumper.\n\n' +
          'Use solid wire of about 22 AWG (0.64 mm in diameter); stranded wire frays and thicker leads spread the clips so they no longer grip thin ones.',
      },
      { type: 'sim', id: 'breadboard-explorer', caption: 'Click a hole to see what it is joined to. Each of circuits 1–4 hides one classic mistake.' },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'You push a resistor into a breadboard with one lead in hole c7 and the other in hole e7. What happens?',
          choices: [
            'Nothing useful: both leads are in the same strip, so the resistor is shorted out',
            'The resistor connects strip c to strip e',
            'It works if the rails are not split',
            'The resistor joins the top half of the board to the bottom half',
          ],
          answer: 0,
          explain: 'Holes a7 to e7 are one strip. A part needs its leads in two different strips, for example c7 and c10.',
        },
      },
      {
        type: 'text',
        md:
          '**What a breadboard is not good at.** Neighboring strips are long parallel metal plates, a few picofarads apart; the jumper wires add inductance and the clips add tens of milliohms each, more when worn. That is fine for audio, logic at a few megahertz and microcontroller projects, but not for radio frequencies, fast edges or anything carrying more than a few hundred milliamps. And **never put line voltage (120 V) on one**: the contacts are exposed and the spacing is tiny.\n\n' +
          'Good habits help: keep wires short and flat, use red for the supply and black or blue for ground, put a 100 nF decoupling capacitor across the supply pins of every chip, and build and test one stage at a time.',
      },
      { type: 'text', md: '## Making it permanent' },
      {
        type: 'compare',
        items: [
          { title: 'Stripboard', md: 'A **[[stripboard]]** (Veroboard) has parallel copper strips on the back running under rows of holes: a soldered breadboard. Cut the strip between holes with a spot-face cutter or a drill bit wherever a connection must stop. Quick and neat for small analog circuits; plan the layout on paper first, and check for whiskers of copper bridging strips.' },
          { title: 'Perfboard and point-to-point', md: 'Perfboard has a separate pad around each hole and no strips. Parts are joined by their own bent leads or by wire on the back. Slower to build but flexible, and good for odd layouts. For radio-frequency work, *dead-bug* building on a plain copper sheet that serves as a ground plane keeps leads short.' },
        ],
      },
      {
        type: 'text',
        md:
          'For anything you will build more than once, or that must work at high frequency, a **[[printed circuit board]]** is the answer (below).\n\n' +
          '## Component packages\n\n' +
          '**[[Through-hole]]** parts have leads that pass through holes in the board and are soldered on the far side. They are easy to handle and breadboard. **[[Surface-mount device|Surface-mount]]** parts (SMD) sit on pads on the surface: smaller, cheaper to assemble by machine, and better at high frequency because their leads are short. Most new chips come only in surface-mount packages; small adapter (breakout) boards bring them out to a 0.1 inch header for a breadboard.',
      },
      {
        type: 'table',
        head: ['Package', 'Mounting', 'Lead pitch', 'Notes'],
        rows: [
          ['DIP (dual in-line)', 'through-hole', '2.54 mm', 'two rows; fits a breadboard across the channel'],
          ['TO-92, TO-220', 'through-hole', '2.54 mm', 'small transistors and regulators; TO-220 has a tab for a heat sink'],
          ['SOIC', 'surface', '1.27 mm', 'gull-wing leads on two sides; easy to hand-solder'],
          ['SSOP, TSSOP, MSOP', 'surface', '0.5–0.65 mm', 'shrunk SOIC; needs a fine tip and flux'],
          ['SOT-23', 'surface', '0.95 mm', '3 to 6 leads: small transistors, regulators, logic gates'],
          ['QFP / TQFP', 'surface', '0.4–0.8 mm', 'leads on four sides; microcontrollers'],
          ['QFN, BGA', 'surface', '0.4–1 mm', 'pads or balls *under* the body; hot air or reflow oven'],
          ['0805, 0603, 0402', 'surface', '—', 'resistors and capacitors; the code is the size in hundredths of an inch (0805 = 0.08 × 0.05 in)'],
        ],
        caption: 'Common packages. Hand soldering is comfortable down to SOIC and 0603 parts.',
      },
      { type: 'text', md: '## Soldering' },
      {
        type: 'text',
        md:
          '**[[Solder]]** is a low-melting alloy that wets two metals and freezes into a joint that conducts and holds. The classic 63/37 tin–lead alloy melts at a single temperature, 183 °C; lead-free alloys such as SAC305 (tin with a little silver and copper) melt at about 217–220 °C, flow less readily and look duller when set. ' +
          'The wire carries a core of **[[soldering flux|flux]]**, which strips the thin oxide film from the hot metal so that the molten solder can wet it. Without flux solder just balls up.\n\n' +
          'Set the iron to about 320–350 °C for leaded solder and 350–380 °C for lead-free. Hotter is not better: it burns the flux before it can work and lifts pads off the board. A clean, **tinned** tip (coated with a film of fresh solder) passes heat many times better than a dry, oxidized one.',
      },
      {
        type: 'steps',
        title: 'A through-hole joint in four seconds',
        items: [
          { title: 'Heat both', md: 'Touch the tip to the pad *and* the lead together, so both heat up. One or two seconds.' },
          { title: 'Feed solder into the joint', md: 'Touch the solder wire to the pad and lead on the side away from the tip, not to the iron. It melts, the flux cleans, and the solder flows around the lead and down into the hole.' },
          { title: 'Solder off, then iron off', md: 'Take the solder away first, then the iron. Too much solder makes a blob; enough makes a small cone.' },
          { title: 'Keep still', md: 'Do not move the lead for a few seconds while the joint freezes, or it sets grainy and cracked.' },
        ],
      },
      { type: 'sim', id: 'solder-joint', caption: 'Watch the pad and the lead heat up, then compare a good joint with a cold joint and with too much or too little solder.' },
      { type: 'figure', svg: jointsSvg(), caption: 'A good joint is a smooth, concave fillet that has wetted the pad and the lead. A cold joint balls up on a pad that never got hot enough.' },
      {
        type: 'text',
        md:
          'A **[[cold joint]]** forms when the pad or the lead was too cool for the solder to wet it, often because the solder was melted on the iron and carried across, so its flux burned off on the way. It looks dull, grainy or balled, may work for a while, and then fails as it cracks. Re-make it: add a little fresh solder (for the flux), heat properly, and let it flow. ' +
          'Parts that dislike heat, such as some diodes and sensors, can be protected by clipping pliers or an alligator clip on the lead between the joint and the body as a heat sink.',
      },
      {
        type: 'text',
        md:
          '**Desoldering.** **[[Desoldering braid]]** (solder wick) is fine copper braid soaked in flux: lay it on the joint, press the iron on top, and capillary action pulls the molten solder into the braid. A spring-loaded **solder sucker** pulls it into a tube instead. For surface-mount parts, a hot-air tool or two irons at once heat all the pins together. Adding fresh solder to an old joint first often makes it come away more easily.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'At the soldering station',
        md: 'The iron is at 350 °C: keep it in its stand and never catch a falling one. Flux smoke irritates the lungs: use a fume extractor or a fan that draws it away. Wear safety glasses, because clipped leads and spitting flux fly. Wash your hands after handling leaded solder, and do not eat at the bench.',
      },
      { type: 'text', md: '## Printed circuit boards' },
      {
        type: 'steps',
        title: 'From schematic to board',
        items: [
          { title: 'Schematic capture', md: 'Draw the schematic in an electronics CAD program. It keeps the netlist: the list of which pins belong to which net.' },
          { title: 'Footprints', md: 'Give every part a footprint: the pattern of pads and holes it needs on the board, matched to its exact package.' },
          { title: 'Placement and routing', md: 'Place the parts, then route copper traces between the pads the netlist joins, on one or more layers linked by plated holes (vias). Put decoupling capacitors right beside the chip pins and give the board a solid ground plane.' },
          { title: 'Check', md: 'The design-rule check finds traces too close or too thin; the electrical rule check finds pins left unconnected.' },
          { title: 'Gerber files', md: 'Export one **[[Gerber file]]** per layer (each copper layer, solder mask, silkscreen and the board outline) and a drill file, and send them to a board maker.' },
        ],
      },
      {
        type: 'text',
        md:
          'Board copper is specified by weight: **1 oz** copper (one ounce spread over a square foot) is 35 µm thick. A trace is a long, flat resistor, so it drops voltage and warms up. How wide it must be depends on the current and on how much temperature rise you accept. The widely used IPC-2221 chart is fitted by:',
      },
      {
        type: 'formula',
        tex: 'I = k\\,\\Delta T^{0.44}A^{0.725} \\qquad A = \\left(\\frac{I}{k\\,\\Delta T^{0.44}}\\right)^{1/0.725} \\qquad w = \\frac{A}{1.378\\,t_{oz}}',
        caption: 'Empirical trace sizing. A is the cross-section in square mils (1 mil = 0.0254 mm); the width comes out in mils.',
        where: [['I', 'current in amperes'], ['k', '0.048 for outer layers, 0.024 for inner layers (less cooling)'], ['\\Delta T', 'accepted temperature rise above ambient, in °C'], ['A', 'cross-section of the trace in mil²'], ['w', 'trace width in mils'], ['t_{oz}', 'copper weight in ounces (1 oz is 1.378 mil thick)']],
      },
      {
        type: 'example',
        title: 'How wide for 2 A?',
        problem: 'An outer-layer trace of 1 oz copper must carry 2 A with no more than a 10 °C rise. How wide should it be, and what is the resistance of 100 mm of it?',
        steps: [
          '$k\\,\\Delta T^{0.44}$ = 0.048 × 10^0.44 = 0.048 × 2.754 = 0.132.',
          'Cross-section: $A$ = (2 / 0.132)^(1/0.725) = 15.1^1.379 = **42.4 mil²**.',
          'Width: $w$ = 42.4 / 1.378 = 30.8 mil = **0.78 mm**. Round up to 0.8 mm or more.',
          'Resistance: $R = \\rho L/(w t)$ = 1.72 × 10⁻⁸ Ω m × 0.1 m / (0.78 mm × 35 µm) = **63 mΩ**, so 2 A drops 0.13 V along it and heats it by 0.25 W.',
        ],
        answer: 'About 0.8 mm wide; 100 mm of it has about 63 mΩ.',
      },
      { type: 'keys', calc: '(2/(0.048*10^0.44))^(1/0.725)/1.378*0.0254', unit: 'mm', title: 'On the calculator: the trace width in millimeters', caption: 'The last two steps divide by 1.378 mil per ounce and convert mils to millimeters (× 0.0254).' },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 0.25 mm wide, 200 mm long trace of 35 µm copper (ρ = 1.72 × 10⁻⁸ Ω m) carries 0.5 A. What voltage does it drop?',
          answer: 0.197,
          unit: 'V',
          tolerance: 0.02,
          calc: [{ expr: '1.72e-8*0.2/(0.25e-3*35e-6)', label: 'R', unit: 'Ω' }, { expr: '0.5*Ans', label: 'V', unit: 'V' }],
          explain: '$R = \\rho L/(wt)$ = 1.72 × 10⁻⁸ × 0.2 / (0.25 × 10⁻³ × 35 × 10⁻⁶) = 0.393 Ω, and $V = IR$ = 0.5 × 0.393 = 0.197 V. On a 3.3 V supply that is 6 %: thin traces are not ideal wires.',
        },
      },
      {
        type: 'text',
        md:
          '**Wires and hardware.** Beyond the board you need hook-up wire (solid for breadboards, stranded for anything that flexes), heat-shrink sleeving, pin headers and connectors, terminal blocks, spacers to stand the board off its case, and an enclosure. [Conductors and insulators](#lesson-conductors-and-insulators) covers wires, cables and connectors in more detail.',
      },
      { type: 'text', md: '## Build, test, debug' },
      {
        type: 'steps',
        title: 'Bringing a new circuit to life',
        items: [
          { title: 'Inspect before power', md: 'Check every part’s value and orientation against the schematic: diodes, electrolytics, chip pin 1. Look for solder bridges and unsoldered joints under a magnifier. Measure the resistance between the supply rails: a few ohms means a short.' },
          { title: 'Power up gently', md: 'Use a bench supply with its current limit set a little above what the circuit should draw. If it goes into current limit at once, something is wrong.' },
          { title: 'Check the rails', md: 'Measure the supply voltage at the pins of every chip, not just at the connector. Feel carefully near (not on) parts for unexpected heat.' },
          { title: 'Follow the signal', md: 'Inject a known signal at the input and follow it stage by stage with a scope or a meter until it stops looking right. The fault lies between the last good point and the first bad one.' },
          { title: 'Divide and conquer', md: 'Split the circuit in half and test each half; repeat. Change one thing at a time and write down what you did.' },
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'The usual suspects',
        md: 'A missing ground wire, a chip in backward or one pin over, a split rail, an electrolytic capacitor reversed, a cold joint, a solder bridge between neighboring pads, a wrong resistor value read from faded bands, and missing decoupling capacitors that make logic misbehave. Most faults are in the building, not the design. Digital circuits have their own tools: see [troubleshooting digital circuits](#lesson-digital-troubleshooting).',
      },
      {
        type: 'keypoints',
        items: [
          'Schematics show connections, not positions: designators, values, rails, net labels, and dots for junctions (no dot, no connection).',
          'Simulation catches design errors early but knows nothing of stray capacitance, contacts, heat or noise.',
          'A breadboard joins each half-column of five holes; the channel separates the halves; rails may be split. Keep it to low currents, low voltages and modest frequencies.',
          'Stripboard and perfboard make prototypes permanent; a PCB is best for repeat builds and high frequencies.',
          'Through-hole parts are easy to handle; surface-mount parts are smaller and faster. Hand soldering is comfortable down to SOIC and 0603.',
          'A good joint: heat pad and lead together, feed solder into the joint, solder off then iron off, keep still. It is a smooth concave fillet; a cold joint is a dull ball.',
          'PCBs go from schematic capture through footprints and layout to Gerber files; trace width depends on current and allowed temperature rise, and every trace has resistance.',
          'Test methodically: inspect, power up with a current limit, check rails at each chip, follow the signal, divide and conquer.',
        ],
      },
    ],
    quiz: [
      {
        type: 'tf',
        q: 'On a schematic, two wires that cross without a dot are connected.',
        answer: false,
        explain: 'A crossing without a dot is not a connection. Junctions are shown with a dot, and are best drawn as T-junctions.',
      },
      {
        type: 'mcq',
        q: 'On a standard breadboard, which holes are connected to hole b14?',
        choices: ['a14, c14, d14 and e14', 'f14 to j14', 'every hole in row b', 'b13 and b15'],
        answer: 0,
        explain: 'Each half-column of five holes (rows a–e or f–j) is one strip. The center channel separates b14 from f14–j14.',
      },
      {
        type: 'mcq',
        q: 'A joint looks dull, grainy and balled up on the lead, and the pad around it is still bare copper. What is it?',
        choices: ['A cold joint: the pad never got hot enough for the solder to wet it', 'A good lead-free joint', 'A joint with too much flux', 'A solder bridge'],
        answer: 0,
        explain: 'Solder only wets metal above its melting point. Re-make the joint with fresh solder, heating the pad and lead together.',
      },
      {
        type: 'order',
        q: 'Put the steps of making a through-hole joint in order.',
        items: ['Touch the tip to the pad and the lead together', 'Feed solder into the joint, away from the tip', 'Take the solder away', 'Take the iron away', 'Keep the joint still while it sets'],
        explain: 'Heat both metals first; feed solder to the work, not the iron; remove solder before the iron; do not disturb it as it freezes.',
      },
      {
        type: 'match',
        q: 'Match each package to its description.',
        pairs: [
          ['DIP', 'Through-hole, two rows of leads 2.54 mm apart'],
          ['SOIC', 'Surface-mount, gull-wing leads 1.27 mm apart on two sides'],
          ['SOT-23', 'Tiny surface-mount package with three to six leads'],
          ['QFN', 'Surface-mount with pads under the edges of the body and no leads'],
        ],
        explain: 'DIP fits a breadboard; SOIC is the easiest surface-mount package to hand-solder; QFN needs hot air or reflow.',
      },
      {
        type: 'multi',
        q: 'Which of these does a board maker need from you to make a bare PCB? (Choose all that apply.)',
        choices: ['A Gerber file for each copper layer', 'Gerber files for the solder mask and silkscreen', 'A drill file', 'The SPICE models of the parts', 'The simulation results'],
        answer: [0, 1, 2],
        explain: 'Gerber files describe each layer and the drill file the holes. Simulation models and results stay with the designer.',
      },
      {
        type: 'numeric',
        q: 'What is the resistance of a 50 mm long, 0.5 mm wide trace of 35 µm copper? Take ρ = 1.72 × 10⁻⁸ Ω m.',
        answer: 0.0491,
        unit: 'Ω',
        tolerance: 0.02,
        calc: '1.72e-8*0.05/(0.5e-3*35e-6)',
        explain: '$R = \\rho L/(wt)$ = 1.72 × 10⁻⁸ × 0.05 / (0.5 × 10⁻³ × 35 × 10⁻⁶) = 0.049 Ω, about 49 mΩ.',
      },
      {
        type: 'mcq',
        q: 'A filter works in the simulator but its response on the breadboard is wrong above a few megahertz. What is the most likely reason?',
        choices: [
          'Stray capacitance between strips and the inductance of the jumper wires, which the simulation did not include',
          'Breadboards only work with DC',
          'The simulator always uses the wrong resistor values',
          'Solder is needed for any frequency above 1 kHz',
        ],
        answer: 0,
        explain: 'A breadboard adds picofarads between strips and nanohenries in each wire. At low frequencies they do not matter; at megahertz they shift the response.',
      },
      { type: 'gen', exercise: 'pcb-trace-width' },
      { type: 'gen', exercise: 'trace-resistance' },
    ],
  });
})();
