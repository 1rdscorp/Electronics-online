/* Magnetism & Electromagnetism — lesson: Relays, motors and generators */
(function () {
  'use strict';
  const S = EL.magKit.svg;

  /** The motor effect: a current-carrying conductor in a field. */
  function forceSvg() {
    let s = S.open(560, 250, 'A current-carrying conductor in a magnetic field: its own field strengthens the main field on one side and weakens it on the other, so it is pushed toward the weak side');
    s += S.rect(24, 40, 44, 170, { fill: 'pos', col: 'pos', rx: 4 });
    s += S.rect(272, 40, 44, 170, { fill: 'neg', col: 'neg', rx: 4 });
    s += S.t(46, 132, 'N', { col: '#ffffff', size: 18, weight: 700 });
    s += S.t(294, 132, 'S', { col: '#ffffff', size: 18, weight: 700 });
    const cx = 170;
    const cy = 136;
    // weakened field above: lines spread and bow upward
    [[64, -6], [96, -14]].forEach(([y, b]) => {
      s += S.path('M72 ' + y + ' Q' + cx + ' ' + (y + b) + ' 268 ' + y, { col: 'field', w: 1.6 });
      s += S.head(240, y + b * 0.35, 0.05, 'field', 8);
    });
    // strengthened field below: lines crowded and wrapped under the conductor
    [[118, 42], [132, 36], [150, 30], [172, 22], [196, 10]].forEach(([y, b]) => {
      s += S.path('M72 ' + y + ' Q' + cx + ' ' + (y + b) + ' 268 ' + y, { col: 'field', w: 1.8 });
      s += S.head(248, y + b * 0.22, -0.08, 'field', 8);
    });
    s += S.dot(cx, cy - 10, 13, 'analog');
    s += S.arrow(cx, cy - 30, cx, cy - 92, { col: 'warn', w: 3.5, head: 13 });
    s += S.t(cx + 14, cy - 70, 'F', { col: 'warn', size: 17, weight: 700, anchor: 'start' });
    s += S.t(cx, 26, 'weaker field above', { col: 'muted', size: 12.5, weight: 500 });
    s += S.t(cx, 232, 'stronger field below', { col: 'muted', size: 12.5, weight: 500 });
    s += S.t(cx, 248, 'current out of the page ⊙', { col: 'analog', size: 12.5 });
    s += S.t(445, 60, 'Left hand (motors):', { col: 'ink', size: 14, weight: 700 });
    s += S.t(445, 88, 'first finger → field', { col: 'field', size: 13.5 });
    s += S.t(445, 112, 'second finger → current', { col: 'analog', size: 13.5 });
    s += S.t(445, 136, 'thumb → force (motion)', { col: 'warn', size: 13.5 });
    s += S.t(445, 176, 'F = B · I · l', { col: 'ink', size: 17, weight: 700 });
    s += S.t(445, 198, '(current at right angles', { col: 'muted', size: 12, weight: 500 });
    s += S.t(445, 214, 'to the field)', { col: 'muted', size: 12, weight: 500 });
    return s + S.close();
  }

  /** Transistor relay driver with a flyback diode. */
  function driverSvg() {
    let s = S.open(560, 260, 'A relay driven by an NPN transistor from a logic output, with a flyback diode across the coil; the contacts switch a separate load circuit');
    s += S.line(110, 26, 250, 26);
    s += S.t(116, 18, '+12 V', { col: 'pos', size: 13, anchor: 'start' });
    // coil
    s += S.line(200, 26, 200, 52);
    s += S.coil(200, 52, 200, 112, 4, { side: 1, col: 'copper', w: 3 });
    s += S.line(200, 112, 200, 140);
    s += S.t(232, 78, 'relay coil', { col: 'copper', size: 12.5, anchor: 'start' });
    s += S.t(232, 94, '12 V, 400 Ω', { col: 'muted', size: 12, anchor: 'start', weight: 500 });
    // flyback diode (cathode up, to +12 V)
    s += S.line(200, 40, 140, 40);
    s += S.line(140, 40, 140, 68);
    s += S.path('M128 96 L152 96 L140 72 Z', { col: 'wire', w: 2.2, fill: 'none' });
    s += S.line(128, 70, 152, 70, { w: 2.6 });
    s += S.line(140, 96, 140, 124);
    s += S.line(140, 124, 200, 124);
    s += '<circle cx="200" cy="40" r="3" style="fill:var(--c-wire)"/><circle cx="200" cy="124" r="3" style="fill:var(--c-wire)"/>';
    s += S.t(120, 80, 'D1', { col: 'ink', size: 13, anchor: 'end' });
    s += S.t(120, 96, 'flyback', { col: 'muted', size: 12, anchor: 'end', weight: 500 });
    // NPN transistor
    s += S.line(184, 150, 184, 192, { w: 3 });
    s += S.line(184, 160, 200, 146);
    s += S.line(200, 146, 200, 140);
    s += S.line(184, 182, 200, 196);
    s += S.head(199, 195, Math.atan2(14, 16), 'wire', 8);
    s += S.line(200, 196, 200, 222);
    s += S.line(188, 222, 212, 222);
    s += S.line(193, 228, 207, 228);
    s += S.line(198, 234, 202, 234);
    s += S.t(214, 176, 'Q1 (NPN)', { col: 'ink', size: 12.5, anchor: 'start' });
    // base resistor and input
    s += S.line(184, 171, 160, 171);
    s += S.resistor(84, 171, 160, 171, { len: 40 });
    s += S.line(40, 171, 84, 171);
    s += S.circle(40, 171, 4, { fill: 'simBg' });
    s += S.t(122, 194, '1 kΩ', { col: 'muted', size: 12, weight: 500 });
    s += S.t(40, 200, 'logic', { col: 'ink', size: 12.5 });
    s += S.t(40, 215, 'output', { col: 'ink', size: 12.5 });
    // contacts
    s += S.circle(372, 130, 4, { fill: 'simBg' });
    s += S.circle(458, 98, 4, { fill: 'simBg' });
    s += S.circle(458, 150, 4, { fill: 'simBg' });
    s += S.line(372, 130, 452, 147, { w: 2.6 });
    s += S.t(362, 135, 'COM', { col: 'ink', size: 12.5, anchor: 'end' });
    s += S.t(470, 103, 'NO', { col: 'ink', size: 12.5, anchor: 'start' });
    s += S.t(470, 155, 'NC', { col: 'ink', size: 12.5, anchor: 'start' });
    s += S.path('M214 104 H412 V136', { col: 'muted', w: 1.5, dash: '5 4' }); // mechanical link: coil to armature
    s += S.t(420, 200, 'contacts switch the load:', { col: 'muted', size: 12, weight: 500 });
    s += S.t(420, 216, 'a separate circuit', { col: 'muted', size: 12, weight: 500 });
    return s + S.close();
  }

  /** Cross-section of a moving-coil loudspeaker (upper half mirrored). */
  function speakerSvg() {
    let s = S.open(520, 240, 'Cross-section of a moving-coil loudspeaker: a voice coil sits in the gap of a magnet and drives the cone');
    // magnet assembly
    s += S.rect(40, 50, 20, 140, { fill: 'metal', col: 'line' });
    s += S.rect(60, 108, 96, 24, { fill: 'metal', col: 'line' });
    s += S.rect(60, 50, 48, 36, { fill: 'pos', col: 'line', op: 0.85 });
    s += S.rect(60, 154, 48, 36, { fill: 'pos', col: 'line', op: 0.85 });
    s += S.rect(108, 50, 40, 46, { fill: 'metal', col: 'line' });
    s += S.rect(108, 144, 40, 46, { fill: 'metal', col: 'line' });
    // field across the gaps, either side of the coil
    [116, 140].forEach((x) => {
      s += S.arrow(x, 96, x, 107, { col: 'field', w: 1.5, head: 5 });
      s += S.arrow(x, 144, x, 133, { col: 'field', w: 1.5, head: 5 });
    });
    // voice coil and former
    s += S.dot(128, 102, 5, 'analog');
    s += S.cross(128, 138, 5, 'analog');
    s += S.line(134, 102, 176, 102, { col: 'copper', w: 2 });
    s += S.line(134, 138, 176, 138, { col: 'copper', w: 2 });
    // cone, dust cap and surround
    s += S.path('M176 102 L330 28', { col: 'ink', w: 2.5 });
    s += S.path('M176 138 L330 212', { col: 'ink', w: 2.5 });
    s += S.path('M176 102 Q196 120 176 138', { col: 'ink', w: 2 });
    s += S.path('M330 28 q10 -10 18 2', { col: 'muted', w: 2.5 });
    s += S.path('M330 212 q10 10 18 -2', { col: 'muted', w: 2.5 });
    s += S.arrow(200, 120, 250, 120, { col: 'warn', w: 3, head: 11 });
    s += S.t(262, 125, 'F = B·I·l pushes the cone', { col: 'warn', size: 13, anchor: 'start' });
    s += S.t(84, 72, 'magnet', { col: '#ffffff', size: 11.5 });
    s += S.t(108, 224, 'iron pole pieces', { col: 'muted', size: 12, weight: 500 });
    s += S.t(128, 32, 'voice coil in the gap', { col: 'analog', size: 12.5 });
    s += S.line(128, 38, 128, 95, { col: 'analog', w: 1, dash: '3 3' });
    s += S.t(300, 86, 'cone', { col: 'ink', size: 13 });
    return s + S.close();
  }

  EL.lesson({
    id: 'relays-and-motors',
    subcategory: 'magnetism',
    title: 'Relays, motors and generators',
    summary: 'Putting magnetism to work: the force on a current in a field, relays and their ratings, flyback diodes, solenoid actuators, the DC motor with its commutator and back-emf, DC generators and alternators, steppers and loudspeakers.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Calculate the force on a current-carrying conductor in a magnetic field and find its direction',
      'Describe how a relay works and read its coil, pull-in, drop-out and contact ratings',
      'Explain why a relay coil needs a flyback diode, and drive one from a transistor',
      'Explain how a DC motor produces torque, what the commutator does and how back-emf limits the current',
      'Compare DC generators and alternators, and outline how stepper motors and loudspeakers work',
    ],
    references: [
      { book: 'grob', where: 'Chapter 14, Electromagnetism (sections 14-7, Motor Action, and 14-10, Relays); Chapter 15, section 15-15 (Motors and Generators)' },
      { book: 'floyd', where: 'Chapter 7, Magnetism and Electromagnetism (sections 7-3, Electromagnetic Devices; 7-6, DC Generators; 7-7, DC Motors)' },
      { book: 'scherz', where: 'Chapter 3, Basic Electronic Circuit Components (3.4 Relays: 3.4.1 Specific Kinds of Relays, 3.4.2 A Few Notes about Relays, 3.4.3 Some Simple Relay Circuits); Chapter 15, Motors (15.1 DC Continuous Motors, 15.2 Speed Control of DC Motors, 15.3 Directional Control of DC Motors, 15.4 RC Servos, 15.5 Stepper Motors)' },
    ],
    tags: ['relay', 'motor', 'dc motor', 'commutator', 'back emf', 'generator', 'alternator', 'solenoid', 'stepper', 'loudspeaker', 'flyback diode'],
    blocks: [
      {
        type: 'text',
        md:
          'Put a wire carrying a current between the poles of a magnet and it jumps sideways. The wire’s own circular field adds to the magnet’s field on one side and subtracts from it on the other; the field lines, crowded on one side and thinned on the other, behave like stretched rubber bands and push the wire toward the weak side. This **motor effect** is the reverse of the generator effect: there, motion made a current; here, a current makes motion.',
      },
      { type: 'figure', svg: forceSvg(), caption: 'The motor effect. With current out of the page and the field running from N to S, the conductor is pushed upward. Fleming’s left-hand rule gives the same answer: first finger along the field, second finger along the current, and the thumb points the way the conductor moves.' },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Left hand for motors, right hand for generators',
        md: 'Both of Fleming’s rules use the same three fingers for field, current and motion, and both are for conventional current. Use the **left** hand when a current causes the motion (a motor), and the **right** hand when the motion causes the current (a generator, in [Electromagnetic induction](#lesson-electromagnetic-induction)). Mixing them up reverses the answer.',
      },
      {
        type: 'formula',
        tex: 'F = B \\cdot I \\cdot l \\,(\\sin\\theta)',
        caption: 'Force on a straight conductor in a uniform field',
        where: [
          ['F', 'force on the conductor (N)'],
          ['B', 'flux density (T)'],
          ['I', 'current (A)'],
          ['l', 'length of conductor in the field (m)'],
          ['\\theta', 'angle between the conductor and the field: maximum force at 90°, none when the current runs along the field'],
        ],
      },
      {
        type: 'example',
        title: 'Force on a conductor',
        problem: 'A 15 cm length of wire carrying 4 A lies at right angles to a field of 0.5 T. What force acts on it?',
        steps: ['$F = B I l = 0.5 \\times 4 \\times 0.15 = 0.3$ N.', 'Reverse either the current or the field and the force reverses; reverse both and it stays the same.'],
        answer: '0.3 N',
      },
      { type: 'text', md: '## Relays' },
      {
        type: 'text',
        md:
          'A [[relay]] is a switch worked by an electromagnet. A small current in its coil magnetizes an iron core, which pulls a hinged iron [[armature]] toward it against a spring. The armature carries a set of contacts with it, so a few tens of milliamps from a battery or a transistor can switch amps at line voltage — and the two circuits are electrically **isolated** from each other.\n\n' +
          'The contacts are described by what they do when the coil is **not** energized: a **normally open** (NO) contact is open and closes when the relay operates; a **normally closed** (NC) contact opens. A changeover set has a common (COM) contact that moves from NC to NO.',
      },
      {
        type: 'sim',
        id: 'relay-inside',
        caption: 'Raise the coil supply slowly to find the pull-in voltage, then lower it to find the drop-out voltage. Then open S1 with and without the flyback diode and look at the voltage across it.',
      },
      {
        type: 'text',
        md:
          'Notice that the relay pulls in at one voltage but lets go at a much lower one. With the armature away from the core there is a large air gap and a high reluctance, so it takes plenty of ampere-turns to start it moving. Once it has closed, the gap is almost gone and far less current holds it. The [[pull-in voltage]] is therefore always higher than the [[drop-out voltage]] — a useful hysteresis that stops the relay chattering on a slowly changing supply.',
      },
      {
        type: 'table',
        head: ['Datasheet item', 'Example value', 'Meaning'],
        rows: [
          ['Nominal coil voltage', '12 V DC', 'The voltage the coil is designed to run from continuously'],
          ['Coil resistance', '400 Ω', 'Sets the coil current: $I = V/R = 30$ mA'],
          ['Must-operate (pull-in) voltage', '≤ 8.4 V (70 %)', 'Below this the relay may not operate'],
          ['Must-release (drop-out) voltage', '≥ 1.2 V (10 %)', 'The coil voltage must fall below this to be sure it releases'],
          ['Contact rating', '10 A at 250 V AC; 10 A at 30 V DC', 'The most the contacts may switch; DC ratings are much lower in voltage'],
          ['Contact form', 'SPDT (form C)', 'One changeover set: COM, NO and NC'],
          ['Operate / release time', '10 ms / 5 ms', 'How long the contacts take to move'],
        ],
        caption: 'Reading a relay datasheet (typical small power relay)',
      },
      {
        type: 'example',
        title: 'Coil current and power',
        problem: 'A 24 V relay has a coil resistance of 1.44 kΩ. What current does it draw, and how much power does it dissipate while energized?',
        steps: [
          '$I = V/R = 24 / 1440 = 16.7$ mA.',
          '$P = V \\cdot I = 24 \\times 0.0167 = 0.4$ W.',
          'A logic pin cannot supply 16.7 mA at 24 V, so a transistor does the switching.',
        ],
        answer: '16.7 mA, 0.4 W',
      },
      { type: 'figure', svg: driverSvg(), caption: 'A typical relay driver. The transistor switches the coil; the diode gives the coil current somewhere to go when the transistor turns off.' },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Always fit the flyback diode',
        md: 'When the transistor turns off, the coil’s inductance tries to keep its current flowing. Without a path the voltage at the collector leaps to hundreds of volts — the [[inductive kick]] — and destroys the transistor. A [[flyback diode]] across the coil (cathode to the positive supply) is reverse-biased in normal use, but catches the current at switch-off and lets it die away around the coil. The price is a slightly slower release; where speed matters a Zener diode in series with it releases faster.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Diode, Zener, TVS or snubber?',
        md: 'The plain diode is the cheapest clamp but the slowest release. [Protecting circuits from transients and faults](#lesson-protection-transients) compares it with a diode-plus-Zener, a TVS and an RC snubber on the same coil, works out how much energy each has to swallow, and shows which to use when the coil is driven from AC.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Relays switching line voltage',
        md: 'The coil side may be a harmless 5 V, but the contact side can be at line voltage (120 V). Keep a wide gap between the low-voltage and line-voltage wiring, use a relay rated for the job (a DC load is harder to break than an AC one because the arc never meets a current zero), and never work on the contact wiring while it is plugged in or connected to the power line.',
      },
      {
        type: 'text',
        md:
          '**Solenoid actuators** use the same principle to make straight-line motion: a coil pulls an iron plunger into itself. Door locks, water valves, pinball flippers and the starter solenoid on a car engine all work this way. Like a relay, the pull grows sharply as the plunger closes the air gap.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'A relay normally needs less coil voltage to stay operated than it needed to pull in.',
          answer: true,
          explain: 'Once the armature has closed onto the core the magnetic path has hardly any air gap, so its reluctance is low and fewer ampere-turns hold it. That is why the drop-out voltage is well below the pull-in voltage.',
        },
      },
      { type: 'text', md: '## The DC motor' },
      {
        type: 'text',
        md:
          'Put a rectangular loop between two poles and pass a current around it. The two long sides carry current in opposite directions, so the forces on them point in opposite directions — a turning effect, or **torque**. The loop turns until it is upright, where the forces pull straight along it and the torque has fallen to zero. On its own it would stop there, then rock back.\n\n' +
          'A DC motor keeps going because of the [[commutator]]: a split ring on the shaft, touched by two fixed carbon [[brush|brushes]]. Every half-turn, just as the loop passes upright, the commutator swaps the loop’s connections and reverses the current in it, so the torque keeps acting in the same direction.',
      },
      {
        type: 'sim',
        id: 'dc-motor',
        caption: 'Watch the forces, the turning effect and the commutator. Add load and see the speed fall and the current rise; switch to slip rings to see why the commutator is needed.',
      },
      {
        type: 'text',
        md:
          'A spinning motor is also a generator. Its turning coils cut through the field and generate a voltage — the [[back-emf]] — that opposes the supply. At standstill there is no back-emf, so the only thing limiting the current is the small resistance of the windings: the starting (or stall) current is large. As the motor speeds up, the back-emf rises and the current falls, until the motor settles at the speed where the current supplies just enough torque for the load.',
      },
      {
        type: 'formula',
        tex: 'I = \\frac{V - E_b}{R_a} \\qquad E_b = k\\,\\omega \\qquad T = k\\,I',
        caption: 'The DC motor in three equations',
        where: [
          ['I', 'armature current (A)'],
          ['V', 'supply voltage (V)'],
          ['E_b', 'back-emf (V), proportional to speed'],
          ['R_a', 'armature (winding) resistance (Ω)'],
          ['\\omega', 'speed (rad/s)'],
          ['k', 'motor constant: volts per rad/s, which is also newton-meters per ampere'],
          ['T', 'torque (N·m)'],
        ],
      },
      {
        type: 'example',
        title: 'Back-emf limits the current',
        problem: 'A 12 V motor has an armature resistance of 1.5 Ω. Running at full speed it generates a back-emf of 10.5 V. Find the running current and the current at the moment of starting.',
        steps: [
          'Running: $I = (V - E_b)/R_a = (12 - 10.5)/1.5 = 1$ A.',
          'Starting: the motor is not yet turning, so $E_b = 0$ and $I = 12/1.5 = 8$ A.',
          'Eight times the running current — why a stalled motor overheats and why big motors need soft starters.',
        ],
        answer: '1 A running, 8 A at start',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A DC motor is loaded more heavily. What happens?',
          choices: [
            'It slows down, its back-emf falls, and the current rises to give more torque',
            'It speeds up and the current falls',
            'The speed stays the same and the back-emf rises',
            'The current falls because the motor is working harder',
          ],
          answer: 0,
          explain: 'Extra load slows the motor. Less speed means less back-emf, which leaves more of the supply voltage across the armature resistance — so the current, and therefore the torque, rises to match the load.',
        },
      },
      { type: 'text', md: '## Generators and alternators' },
      {
        type: 'compare',
        items: [
          {
            title: 'DC generator (dynamo)',
            md: 'Exactly a DC motor driven backward: the coil turns, and the commutator flips the connections every half-turn so the output never reverses — pulsating DC, smoothed by using many coils. Brushes and commutator wear and spark, so dynamos have largely disappeared.',
          },
          {
            title: 'Alternator',
            md: 'Uses [[slip ring|slip rings]] (or no sliding contacts at all) and delivers AC. Large alternators spin the magnet — an electromagnet fed through slip rings — inside stationary windings, so the heavy output current needs no sliding contacts. A car alternator produces three-phase AC and [rectifies](#lesson-rectifiers) it to DC with built-in diodes.',
          },
        ],
      },
      { type: 'text', md: '## Stepper motors and loudspeakers' },
      {
        type: 'text',
        md:
          'A [[stepper motor]] has no commutator. Its rotor is a toothed magnet, and the controller energizes its stator coils one after another; each pulse pulls the rotor around by one step — commonly 1.8°, 200 steps per turn. Counting pulses gives a known position without any sensor, which is why steppers drive 3D printers, plotters and camera lenses. **Brushless DC motors** (computer fans, drones) are similar: electronics switch the coils in turn, often timed by Hall-effect sensors that detect the rotor’s magnets.\n\n' +
          'A **moving-coil loudspeaker** is a linear motor. A light coil sits in the narrow gap of a permanent magnet; the audio current in the coil makes a force $F = B I l$ that pushes the cone in and out in step with the signal. Run backward, the same construction is a dynamic microphone; [Audio electronics](#lesson-audio-electronics) takes both further.',
      },
      { type: 'figure', svg: speakerSvg(), caption: 'A loudspeaker: the voice coil sits in the radial field of the magnet’s gap and drives the cone.' },
      { type: 'text', md: '## From relay to motor driver' },
      {
        type: 'text',
        md:
          'The relay driver above can start and stop a small DC motor, and the same flyback diode protects the transistor, because the motor’s windings are an inductance too. But one transistor or one relay gives only *on* and *off*, in one direction. Real machines need more:\n\n' +
          '* **Speed.** Switch the motor on and off thousands of times a second and vary the fraction of time it is on ([[pulse-width modulation]]). The winding inductance smooths the current, so the motor runs at a speed set by the average voltage, and the transistor stays cool because it is always fully on or fully off.\n' +
          '* **Direction.** Four switches arranged as an [[H-bridge]] can connect the motor either way around, and can also brake it by shorting its terminals. A double-pole changeover relay does the same job slowly.\n' +
          '* **Position.** A hobby [[RC servo]] holds an angle set by the width of a control pulse; a stepper needs a driver that sequences its coils.\n\n' +
          'Each of these is built up, with simulators, in [Driving motors: H-bridges, PWM, servos and steppers](#lesson-motor-drivers).',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A single transistor with a flyback diode drives a 12 V DC motor. Which of these can it *not* do on its own?',
          choices: [
            'Switch the motor on and off',
            'Vary the speed by PWM',
            'Reverse the direction of rotation',
            'Survive the switch-off spike from the windings',
          ],
          answer: 2,
          explain: 'Reversing needs the current to flow the other way through the motor, which takes an H-bridge (four switches) or a changeover relay. One transistor can switch it, and with PWM vary its speed, and the diode takes care of the spike.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'A current across a magnetic field feels a force $F = B I l$; Fleming’s left-hand rule gives its direction.',
          'A relay is a switch worked by an electromagnet; contacts are named for their un-energized state (NO, NC, COM). It isolates the control circuit from the load.',
          'Pull-in voltage is higher than drop-out voltage because the closed armature leaves almost no air gap.',
          'Always put a flyback diode across a DC relay or solenoid coil (cathode to +) to absorb the switch-off spike.',
          'In a DC motor the commutator reverses the loop current every half-turn so the torque always acts one way.',
          'A running motor generates a back-emf proportional to speed: $I = (V - E_b)/R_a$. At start or stall the current is $V/R_a$ — large.',
          'Dynamos use a commutator and give DC; alternators use slip rings and give AC. Steppers move in fixed steps; loudspeakers are linear motors.',
          'One transistor switches a motor on and off (and with PWM sets its speed); reversing needs an H-bridge or a changeover relay.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A conductor 0.2 m long carries 5 A at right angles to a field of 0.3 T. What force acts on it?',
        answer: 0.3,
        unit: 'N',
        calc: '0.3*5*0.2',
        explain: '$F = B I l = 0.3 \\times 5 \\times 0.2 = 0.3$ N.',
      },
      {
        type: 'mcq',
        q: 'In a relay, a “normally closed” (NC) contact is…',
        choices: ['closed when the coil is not energized', 'closed when the coil is energized', 'always closed', 'closed only while the armature is moving'],
        answer: 0,
        explain: '“Normal” means the un-energized state. The NC contact opens when the relay operates; the NO contact closes.',
      },
      {
        type: 'numeric',
        q: 'A 5 V relay coil has a resistance of 70 Ω. What current does it draw?',
        answer: 0.0714,
        unit: 'A',
        tolerance: 0.02,
        calc: '5/70',
        explain: '$I = V/R = 5/70 = 71.4$ mA — far more than most logic outputs can supply directly, so a transistor driver is needed.',
      },
      {
        type: 'mcq',
        q: 'What is the purpose of a diode connected across a relay coil?',
        choices: [
          'To give the coil current a path when it is switched off, preventing a high voltage spike',
          'To make the relay pull in faster',
          'To rectify the AC coil supply',
          'To protect the coil against reverse polarity by conducting in normal operation',
        ],
        answer: 0,
        explain: 'The diode is reverse-biased while the coil is on. At switch-off the collapsing field drives the current around through the diode instead of producing a destructive inductive kick.',
      },
      {
        type: 'tf',
        q: 'A relay’s drop-out voltage is higher than its pull-in voltage.',
        answer: false,
        explain: 'It is the other way around. With the armature closed the magnetic path has little air gap, so the relay holds in at a much lower voltage than it needs to pull in.',
      },
      {
        type: 'mcq',
        q: 'What does the commutator in a DC motor do?',
        choices: [
          'Reverses the current in the armature coil every half-turn so the torque keeps the same direction',
          'Converts the DC supply into a sine wave',
          'Keeps the magnetic field constant',
          'Limits the starting current',
        ],
        answer: 0,
        explain: 'Without it the torque would reverse each half-turn and the loop would just rock to a standstill, as the slip-ring setting in the simulation shows.',
      },
      {
        type: 'numeric',
        q: 'A 24 V motor with an armature resistance of 0.8 Ω draws 2.5 A while running. What is its back-emf?',
        answer: 22,
        unit: 'V',
        calc: '24-2.5*0.8',
        explain: '$E_b = V - I R_a = 24 - 2.5 \\times 0.8 = 22$ V.',
      },
      {
        type: 'order',
        q: 'Put these in order as a DC motor is switched on and speeds up.',
        items: [
          'The rotor is still: no back-emf, so the current is large (V/R)',
          'The large torque accelerates the rotor',
          'As the speed rises the back-emf grows and the current falls',
          'The motor settles where the current gives just the torque the load needs',
        ],
        explain: 'Back-emf is proportional to speed, so it starts at zero and rises until it nearly balances the supply.',
      },
      {
        type: 'match',
        q: 'Match each machine with its key feature.',
        pairs: [
          ['Alternator', 'Slip rings, AC output'],
          ['Dynamo', 'Commutator, pulsating DC output'],
          ['Stepper motor', 'Moves a fixed angle per pulse'],
          ['Loudspeaker', 'Voice coil in a magnet’s gap'],
        ],
        explain: 'All four rest on the same two effects: a current in a field feels a force, and a conductor moving in a field has a voltage induced in it.',
      },
      { type: 'gen', exercise: 'relay-coil-current' },
      { type: 'gen', exercise: 'motor-back-emf' },
      { type: 'gen', exercise: 'conductor-force' },
    ],
  });
})();
