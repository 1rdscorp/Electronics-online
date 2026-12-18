/* Lesson: Driving motors: H-bridges, PWM, servos and steppers (Analog → Magnetism and electromagnetism, Stage 8). */
(function () {
  'use strict';
  const S = EL.powerKit.svg;
  const MUTED = 'var(--c-muted)';
  const ACC = 'var(--c-analog)';
  const BG = 'var(--c-sim-bg)';
  const term = (x, y) => S.circ(x, y, 3.6, { w: 1.6, fill: BG });

  // DC motor model and its speed–torque line.
  function motorSvg() {
    let b = '';
    const yT = 44, yB = 196;
    b += term(36, yT) + term(36, yB) + S.t(36, yT - 12, '+', { size: 14, color: 'var(--c-pos)' }) + S.t(36, yB + 22, '−', { size: 14 });
    b += S.t(24, 125, 'V', { size: 14, anchor: 'end' }) + S.L(36, yT + 14, 36, yB - 14, { color: MUTED, w: 1.2, dash: '3 3' });
    b += S.W([[40, yT], [80, yT]]) + S.res(80, yT, 150, yT) + S.t(115, yT - 16, 'R', { size: 13 });
    b += S.W([[150, yT], [168, yT]]) + S.ind(168, yT, 232, yT, { turns: 4 }) + S.t(200, yT - 18, 'L', { size: 13 });
    b += S.W([[232, yT], [270, yT], [270, 100]]);
    b += S.circ(270, 120, 20, { fill: BG }) + S.t(270, 112, '+', { size: 13, color: 'var(--c-pos)' }) + S.t(270, 136, '−', { size: 13 });
    b += S.t(298, 116, 'E_{b} = kω', { size: 13, anchor: 'start', color: ACC }) + S.t(298, 133, 'back EMF', { size: 11, anchor: 'start', color: MUTED, weight: 500 });
    b += S.W([[270, 140], [270, yB], [40, yB]]);
    b += S.arrow(96, yT + 20, 140, yT + 20, { color: ACC, w: 2, head: 7 }) + S.t(118, yT + 38, 'I', { size: 13, color: ACC });
    b += S.rect(60, 18, 316, 196, { color: MUTED, w: 1.2, dash: '5 4', r: 8 });
    b += S.t(218, 232, 'inside the motor', { size: 11.5, color: MUTED, weight: 500 });
    // speed–torque line
    const x0 = 420, x1 = 610, y0 = 196, y1 = 40;
    b += S.L(x0, y0, x1, y0, { color: 'var(--c-ink)', w: 1.6 }) + S.L(x0, y0, x0, y1, { color: 'var(--c-ink)', w: 1.6 });
    b += S.W([[x0, y1 + 10], [x1 - 14, y0]], { color: ACC, w: 3 });
    b += S.W([[x0, y0 - 14], [x1 - 14, y1 + 10]], { color: 'var(--c-digital)', w: 2.4, dash: '6 4' });
    b += S.t(x0 + 8, y1 + 4, 'speed', { size: 12, anchor: 'start', color: ACC });
    b += S.t(x1 - 20, y1 + 4, 'current', { size: 12, anchor: 'end', color: 'var(--c-digital)' });
    b += S.t(x0 - 6, y1 + 14, 'V/k', { size: 11.5, anchor: 'end' });
    b += S.t(x1 - 14, y0 + 18, 'stall', { size: 11.5 });
    b += S.t((x0 + x1) / 2, y0 + 36, 'load torque', { size: 12.5 });
    return S.svg(640, 240, b, 'DC motor model: the supply V drives current I through the winding resistance R and inductance L against a back EMF Eb = kω. Beside it, speed falls in a straight line from V/k with no load to zero at stall as load torque rises, while current rises to its stall value');
  }

  // H-bridge with the forward current path.
  function bridgeSvg() {
    let b = '';
    const yR = 30, yG = 236, yM = 134, xL = 150, xR = 420;
    b += S.L(xL - 30, yR, xR + 30, yR, { w: 2.6 }) + S.t(xL - 36, yR + 5, '+V_{S}', { size: 12.5, anchor: 'end', color: 'var(--c-pos)' });
    b += S.L(xL - 30, yG, xR + 30, yG, { w: 2.6 }) + S.gnd((xL + xR) / 2, yG + 8);
    const leg = (x, top, bot, nTop, nBot) => {
      let o = S.W([[x, yR], [x, 52]]) + S.sw(x, 52, x, 104, { closed: top }) + S.W([[x, 104], [x, yM]]);
      o += S.W([[x, yM], [x, 164]]) + S.sw(x, 164, x, 216, { closed: bot }) + S.W([[x, 216], [x, yG]]);
      o += S.W([[x, 46], [x + 30, 46]]) + S.W([[x, 110], [x + 30, 110]]) + S.diode(x + 30, 110, x + 30, 46, { len: 18 });
      o += S.W([[x, 158], [x + 30, 158]]) + S.W([[x, 222], [x + 30, 222]]) + S.diode(x + 30, 222, x + 30, 158, { len: 18 });
      o += S.t(x - 24, 82, nTop, { size: 13, anchor: 'end', color: top ? 'var(--c-good)' : MUTED }) + S.t(x - 24, 194, nBot, { size: 13, anchor: 'end', color: bot ? 'var(--c-good)' : MUTED });
      return o + S.dot(x, yM);
    };
    b += leg(xL, true, false, 'Q1', 'Q2') + leg(xR, false, true, 'Q3', 'Q4');
    b += S.W([[xL, yM], [xL + 90, yM]]) + S.motor((xL + xR) / 2, yM, 22) + S.W([[xR - 90, yM], [xR, yM]]);
    b += S.L((xL + xR) / 2 - 22, yM, xL + 90, yM) + S.L((xL + xR) / 2 + 22, yM, xR - 90, yM);
    b += S.t(xL + 12, yM - 10, 'A', { size: 12.5, anchor: 'start' }) + S.t(xR - 12, yM - 10, 'B', { size: 12.5, anchor: 'end' });
    // forward path
    const P = [[xL - 10, yR + 10], [xL - 10, yM + 10], [xR - 10, yM + 10], [xR - 10, yG - 10]];
    b += S.W(P, { color: ACC, w: 2.2, dash: '7 5' }) + S.head(xR - 10, yG - 10, Math.PI / 2, ACC, 9);
    b += S.t((xL + xR) / 2, yM + 46, 'forward: Q1 and Q4 on', { size: 12.5, color: ACC });
    return S.svg(560, 262, b, 'H-bridge: two legs of two switches each between the supply and ground, with a diode across every switch and the motor connected between the leg midpoints A and B. Q1 and Q4 are closed, so current flows from the supply through Q1, through the motor from A to B, and through Q4 to ground');
  }

  // PWM at three duty cycles with the average marked.
  function pwmSvg() {
    let b = '';
    const rows = [0.25, 0.5, 0.75];
    const x0 = 90, per = 110, n = 4;
    rows.forEach((D, k) => {
      const yTop = 26 + k * 62, yBot = yTop + 40;
      let d = 'M' + x0 + ' ' + yBot;
      for (let i = 0; i < n; i++) {
        const xs = x0 + i * per;
        d += ' L' + xs + ' ' + yTop + ' L' + (xs + D * per) + ' ' + yTop + ' L' + (xs + D * per) + ' ' + yBot + ' L' + (xs + per) + ' ' + yBot;
      }
      b += S.path(d, { color: 'var(--c-wire)', w: 2 });
      const ya = yBot - D * 40;
      b += S.L(x0, ya, x0 + n * per, ya, { color: ACC, w: 2.2, dash: '6 4' });
      b += S.t(x0 - 12, yTop + 25, Math.round(D * 100) + ' %', { size: 13, anchor: 'end' });
      b += S.t(x0 + n * per + 10, ya + 4, 'average ' + (D * 12).toFixed(0) + ' V', { size: 12, anchor: 'start', color: ACC });
    });
    b += S.t(x0 + 2 * per, 214, 'a 12 V supply switched at a fixed frequency; only the on-time changes', { size: 11.5, color: MUTED, weight: 500 });
    return S.svg(640, 224, b, 'PWM waveforms from a 12 V supply at duty cycles of 25, 50 and 75 percent, with dashed lines at their averages of 3, 6 and 9 volts');
  }

  // RC servo pulse timing and horn positions.
  function servoSvg() {
    let b = '';
    const yTop = 40, yBot = 92, x0 = 40;
    // pulse train: a 1.5 ms pulse every 20 ms (time axis compressed after the pulse)
    const W = 12; // px per ms within the pulse region
    let d = 'M' + x0 + ' ' + yBot;
    [0, 1].forEach((k) => {
      const xs = x0 + 10 + k * 250;
      d += ' L' + xs + ' ' + yBot + ' L' + xs + ' ' + yTop + ' L' + (xs + 1.5 * W) + ' ' + yTop + ' L' + (xs + 1.5 * W) + ' ' + yBot;
    });
    d += ' L' + (x0 + 300) + ' ' + yBot;
    b += S.path(d, { color: 'var(--c-wire)', w: 2 });
    b += S.L(x0 + 10, yBot + 16, x0 + 260, yBot + 16, { color: MUTED, w: 1.2 }) + S.L(x0 + 10, yBot + 10, x0 + 10, yBot + 22, { color: MUTED, w: 1.2 }) + S.L(x0 + 260, yBot + 10, x0 + 260, yBot + 22, { color: MUTED, w: 1.2 });
    b += S.t(x0 + 135, yBot + 34, 'repeats about every 20 ms', { size: 11.5, color: MUTED, weight: 500 });
    b += S.t(x0 + 19, yTop - 10, '1–2 ms', { size: 12, color: ACC });
    // horns
    const horn = (cx, cy, ang, lab) => {
      const a = (ang * Math.PI) / 180;
      let o = S.rect(cx - 26, cy - 14, 52, 34, { fill: 'var(--c-line)', color: 'var(--c-wire)', w: 1.4, r: 4 });
      o += S.circ(cx, cy, 6, { fill: BG, w: 1.6 });
      o += S.L(cx, cy, cx - 34 * Math.cos(a), cy - 34 * Math.sin(a), { color: ACC, w: 6 });
      o += S.t(cx, cy + 44, lab, { size: 12 });
      return o;
    };
    b += horn(420, 64, 0, '1.0 ms → 0°') + horn(510, 64, 90, '1.5 ms → 90°') + horn(600, 64, 180, '2.0 ms → 180°');
    b += S.t(510, 140, 'typical; check the servo’s own range', { size: 11, color: MUTED, weight: 500 });
    return S.svg(650, 150, b, 'RC servo control signal: a pulse 1 to 2 milliseconds long repeated about every 20 milliseconds; a 1.0 ms pulse puts the output arm at one end, 1.5 ms in the middle and 2.0 ms at the other end');
  }

  EL.lesson({
    id: 'motor-drivers',
    subcategory: 'magnetism',
    title: 'Driving motors: H-bridges, PWM, servos and steppers',
    summary: 'How a DC motor behaves as a load, how PWM controls its speed and an H-bridge its direction, and how RC servos and stepper motors are positioned with pulses.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Model a DC motor as resistance, inductance and back EMF, and predict its stall current and speed',
      'Control speed with PWM, choose a PWM frequency and explain the freewheel path',
      'Drive a motor both ways with an H-bridge and avoid shoot-through with dead time',
      'Position an RC servo with the right pulse width',
      'Compare stepper motor types and drive modes, and calculate step angles and speeds',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 15, Motors (15.1 DC Continuous Motors, 15.2 Speed Control of DC Motors, 15.3 Directional Control of DC Motors, 15.4 RC Servos, 15.5 Stepper Motors, 15.6 Kinds of Stepper Motors, 15.7 Driving Stepper Motors, 15.8 Controlling the Driver with a Translator, 15.9 A Final Word on Identifying Stepper Motors)' },
      { book: 'kleitz', where: 'Chapter 13, Shift Registers (13-9 Driving a Stepper Motor with a Shift Register)' },
      { book: 'grob', where: 'Chapter 15, section 15-15 Motors and Generators' },
    ],
    tags: ['DC motor', 'back EMF', 'PWM', 'H-bridge', 'shoot-through', 'dead time', 'RC servo', 'stepper motor', 'microstepping', 'motor driver'],
    blocks: [
      { type: 'text', md:
        'A microcontroller pin can supply a few milliamps; a small motor wants an amp or more, sometimes ten times that at start-up, and it fights back with voltage spikes and electrical noise. A **motor driver** is the interface: transistors that switch the motor’s current, arranged so that the speed, the direction or the exact position can be set by logic signals.\n\n' +
        'This lesson takes the three motors you will meet most: the brushed DC motor (speed and direction), the RC servo (an angle) and the stepper motor (a count of steps). The relay and motor basics are in [relays and motors](#lesson-relays-and-motors).' },

      { type: 'text', md: '## The DC motor as a load' },
      { type: 'text', md:
        'Electrically, a brushed DC motor is a winding with resistance $R$ and inductance $L$ — plus a generator. As soon as it turns, its spinning coils generate a voltage that opposes the supply, the [[back EMF]], proportional to speed. Mechanically, its torque is proportional to its current. The same constant $k$ links both, which gives two very simple equations.' },
      { type: 'figure', svg: motorSvg(), caption: 'Left: the motor’s electrical model. Right: at a fixed supply, speed falls in a straight line as the load torque rises, and the current rises in step, up to the stall point.' },
      { type: 'formula', tex: 'V = I R + k\\omega \\qquad \\tau = k I', caption: 'The two motor equations (steady state)', where: [
        ['V', 'voltage applied to the motor (V)'],
        ['I', 'motor current (A)'],
        ['R', 'winding resistance, including the brushes (Ω)'],
        ['k', 'motor constant: back EMF per rad/s, and torque per amp (V·s/rad = N·m/A)'],
        ['\\omega', 'speed (rad/s); multiply by $60/(2\\pi)$ for rpm'],
        ['\\tau', 'torque (N·m)'],
      ] },
      { type: 'text', md:
        'Two extreme cases follow at once. With no load the motor speeds up until the back EMF almost equals the supply: $\\omega_0 \\approx V/k$, and it draws only a small current. **Stalled** — held still, or at the instant of starting — there is no back EMF, so only the winding resistance limits the current: $I_{stall} = V/R$. That stall current is often five to ten times the running current, and the driver, the supply and the fuse must cope with it at every start.' },
      { type: 'example', title: 'Stall current and speed of a small motor', problem: 'A 12 V motor has $R$ = 2 Ω and $k$ = 0.02 V·s/rad. Find its stall current and stall torque, its no-load speed, and its speed when it draws 1 A.', steps: [
        'Stall: $I_{stall} = 12/2$ = **6 A**, torque $\\tau = 0.02 \\times 6$ = 0.12 N·m.',
        'No load: $\\omega_0 = 12/0.02 = 600$ rad/s, which is $600 \\times 60/(2\\pi)$ ≈ **5730 rpm**.',
        'At 1 A: $\\omega = (12 - 1 \\times 2)/0.02 = 500$ rad/s ≈ **4770 rpm**, delivering $0.02 \\times 1 = 0.02$ N·m.',
        'So a driver for this “1 A motor” must survive 6 A every time it starts.',
      ], answer: 'Stall 6 A (0.12 N·m); no load about 5730 rpm; at 1 A about 4770 rpm' },

      { type: 'text', md: '## Speed control with PWM' },
      { type: 'text', md:
        'Speed follows the average voltage. A resistor or a linear transistor could lower it, but would burn the difference as heat. Instead, the driver switches the full supply on and off rapidly: [[pulse-width modulation]] (PWM). The fraction of each period that the switch is on, the [[duty cycle]] $D$, sets the average.' },
      { type: 'figure', svg: pwmSvg(), caption: 'The same 12 V supply at three duty cycles. The motor’s inductance and inertia smooth the pulses: it responds to the average.' },
      { type: 'formula', tex: 'V_{avg} = D\\,V_S \\qquad \\Delta I \\approx \\frac{V_S\\,D(1 - D)}{L\\,f}', caption: 'Average voltage, and the peak-to-peak current ripple at PWM frequency f', where: [
        ['V_{avg}', 'average voltage across the motor (V)'],
        ['D', 'duty cycle, from 0 to 1'],
        ['V_S', 'supply voltage (V)'],
        ['\\Delta I', 'peak-to-peak ripple of the motor current (A), largest at D = 0.5'],
        ['L', 'motor inductance (H)'],
        ['f', 'PWM frequency (Hz)'],
      ] },
      { type: 'text', md:
        'When the switch opens, the winding’s inductance keeps the current flowing, so it needs a **freewheel path**: a diode across the motor (or, in a bridge, the opposite transistor switched on). Without it the switch is hit by the inductive kick every cycle — see [protecting circuits](#lesson-protection-transients).\n\n' +
        'Choosing the frequency is a compromise. At a few hundred hertz the current ripples heavily, the motor runs rough and whines audibly. Above about 20 kHz the ripple is small and the switching is above human hearing — but every transition costs some switching loss in the transistors, so going much higher only wastes power. Most small motor drivers run at 15–30 kHz.' },
      { type: 'example', title: 'Ripple at 20 kHz and at 1 kHz', problem: 'A 12 V motor with 2 mH of inductance is driven at 50 % duty. Estimate the current ripple at 20 kHz and at 1 kHz.', steps: [
        'At 20 kHz: $\\Delta I \\approx 12 \\times 0.5 \\times 0.5/(0.002 \\times 20,000) = 3/40 = 0.075$ A.',
        'At 1 kHz: twenty times larger, $\\Delta I \\approx 1.5$ A — comparable to the average current, which makes extra heating and noise.',
      ], answer: 'About 0.075 A at 20 kHz, 1.5 A at 1 kHz' },
      { type: 'sim', id: 'pwm-motor', caption: 'A DC motor driven by a MOSFET with PWM. Change the duty cycle and watch the average voltage and the speed follow it; change the PWM frequency and watch the current ripple. Then remove the freewheel diode and look at the drain voltage at every turn-off.' },
      { type: 'check', question: { type: 'numeric', q: 'A 24 V supply drives a motor through a PWM switch at 35 % duty. Ignoring the freewheel diode’s drop, what average voltage does the motor see?', answer: 8.4, unit: 'V', tolerance: 0.01, calc: '0.35*24', hint: '$V_{avg} = D V_S$.', explain: '$V_{avg} = 0.35 \\times 24 = 8.4$ V. (During the off-time the diode holds the motor terminal about 0.7 V below its supply end, so the real average is a little lower.)' } },

      { type: 'text', md: '## Both directions: the H-bridge' },
      { type: 'text', md:
        'To reverse a DC motor you reverse its voltage. An [[H-bridge]] does this with four switches — usually MOSFETs — arranged like the letter H with the motor as the cross-bar. Close one top switch and the opposite bottom switch and current flows one way; close the other pair and it flows the other way. Each switch has a diode across it (the MOSFET’s body diode) to carry the motor’s current when the switches open.' },
      { type: 'figure', svg: bridgeSvg(), caption: 'An H-bridge running forward: Q1 and Q4 closed, current flows through the motor from A to B. Closing Q2 and Q3 instead reverses it. The diodes across the switches give the motor current a path whenever the switches change.' },
      { type: 'table', head: ['Switches on', 'Motor terminals', 'Result'], rows: [
        ['Q1 + Q4', 'A to +V, B to 0 V', '**forward**'],
        ['Q2 + Q3', 'A to 0 V, B to +V', '**reverse**'],
        ['Q2 + Q4 (or Q1 + Q3)', 'both terminals joined', '**brake**: the back EMF drives current through the short, which stops the motor quickly'],
        ['none', 'terminals floating', '**coast**: the current dies away through the diodes, then the motor spins down freely'],
        ['Q1 + Q2 (or Q3 + Q4)', 'supply shorted through one leg', '[[shoot-through]]: huge current, destroyed switches — never allowed'],
      ], caption: 'The five states of an H-bridge. Speed control: apply PWM to the bridge, switching between “forward” and “brake” (or “coast”).' },
      { type: 'text', md:
        'Shoot-through is the H-bridge’s great danger. Transistors take time to turn off; if the controller switches Q1 off and Q2 on at the same instant, both conduct together for a few tens of nanoseconds and the supply is shorted through them. Driver circuits therefore insert a short [[dead time]] — typically 100 ns to a few microseconds — in which both switches of a leg are off and the diode carries the motor current.\n\n' +
        'In practice you rarely build a bridge from loose transistors. Integrated H-bridge ICs contain the four switches, the dead-time logic, current limiting and thermal shutdown, and take just a direction input and a PWM input. For larger motors, gate-driver ICs drive discrete N-channel MOSFETs; their high-side switches need a gate voltage above the supply, which the driver makes with a small *bootstrap* capacitor. Older bipolar bridge ICs lose 2–4 V across their transistors and run hot; modern MOSFET bridges lose a fraction of a volt.' },
      { type: 'sim', id: 'h-bridge', caption: 'An H-bridge driving a DC motor. Click the switches or use the buttons for forward, reverse, brake and coast, and follow the current paths. Close both switches of one leg to see shoot-through; then turn dead time off and change direction to see the brief short that dead time prevents.' },
      { type: 'check', question: { type: 'mcq', q: 'In the H-bridge above, which pair of switches must never be on at the same time?', choices: ['Q1 and Q2', 'Q1 and Q4', 'Q2 and Q4', 'Q2 and Q3'], answer: 0, explain: 'Q1 and Q2 form one leg from +V to 0 V: together they short the supply (shoot-through). Q1 + Q4 is forward, Q2 + Q3 reverse, and Q2 + Q4 brake.' } },

      { type: 'text', md: '## RC servos: an angle from a pulse' },
      { type: 'text', md:
        'A hobby [[RC servo]] is a small DC motor, a gearbox, a potentiometer on the output shaft and a control circuit, all in one box with three wires: positive supply (usually red, 4.8–6 V), ground (black or brown) and signal (orange, yellow or white). The control circuit compares the pulse it receives with the potentiometer’s position and drives the motor until they match — a closed-loop position control.\n\n' +
        'The signal is a pulse repeated about every 20 ms (50 Hz). Its **width**, not its repetition rate, sets the angle: about 1 ms for one end, 1.5 ms for the center, 2 ms for the other end. Many servos cover about 180° over that range, others only 90–120°, and the exact limits vary, so check the servo before driving it hard against its end stops. A *continuous-rotation* servo uses the same signal for speed and direction instead: 1.5 ms is stop.' },
      { type: 'figure', svg: servoSvg(), caption: 'The servo signal (time not to scale). Only the pulse width matters; the 20 ms gap may vary a little.' },
      { type: 'formula', tex: 't_{pulse} \\approx 1\\ \\text{ms} + \\frac{\\theta}{180^{\\circ}} \\times 1\\ \\text{ms}', caption: 'Pulse width for an angle θ on a typical 180° servo', where: [
        ['t_{pulse}', 'pulse width (ms)'],
        ['\\theta', 'required angle from one end (°)'],
      ] },
      { type: 'callout', kind: 'tip', title: 'Power servos separately', md: 'A servo can draw an amp or more when it starts or is pushed against a load, enough to reset a microcontroller sharing its supply. Feed servos from their own supply (or a separate regulator), join the grounds, and put a large electrolytic capacitor across the servo supply.' },

      { type: 'text', md: '## Stepper motors: position by counting' },
      { type: 'text', md:
        'A [[stepper motor]] moves its shaft by a fixed [[step angle]] each time its coils are energized in the next pattern. Count the steps and you know the position without any sensor — which is why steppers drive 3D printers, scanners and camera sliders. A common hybrid stepper has a step angle of 1.8°: 200 steps per revolution.\n\n' +
        'There are three kinds. **Permanent-magnet** steppers have a magnetized rotor and large steps (7.5–15°); they are cheap and common in small mechanisms. **Variable-reluctance** steppers have a toothed soft-iron rotor that lines up with whichever stator poles are energized; they have no detent torque when unpowered. **Hybrid** steppers combine both — a magnetized rotor with fine teeth — and give small steps (1.8° or 0.9°) with good torque.' },
      { type: 'compare', items: [
        { title: 'Unipolar (5 or 6 wires)', md: 'Each coil has a center tap connected to the supply. Four simple low-side transistors (or a Darlington array) ground one end or the other, so current only ever flows one way in each half-coil. Easy to drive, but only half of each winding works at a time.' },
        { title: 'Bipolar (4 wires)', md: 'Two coils, each driven by its own H-bridge, so current flows both ways through the whole coil. About 40 % more torque from the same motor, at the cost of two bridges — which a single driver IC now provides. A 6-wire unipolar motor can run as bipolar by ignoring the center taps.' },
      ] },
      { type: 'table', head: ['Drive mode', 'Coil pattern (two-phase motor)', 'Steps per revolution (1.8° motor)', 'Notes'], rows: [
        ['Wave drive', 'one coil at a time: A, B, A̅, B̅', '200', 'simplest, least torque'],
        ['Full step', 'two coils at a time: AB, BA̅, A̅B̅, B̅A', '200', 'about 40 % more torque than wave drive; the usual mode'],
        ['Half step', 'alternate one and two coils', '400', 'half the step angle, smoother'],
        ['[[Microstepping]]', 'sine and cosine currents in the two coils', '200 × 2…256 (e.g. 3200 at 1/16)', 'smooth and quiet; positions between full steps are less precise'],
      ], caption: 'Drive modes. A̅ means coil A with the current reversed (or the other half of a unipolar coil).' },
      { type: 'formula', tex: '\\text{steps per rev} = \\frac{360^{\\circ}}{\\theta_{step}} \\qquad n = \\frac{f_{step}\\,\\theta_{step}}{6}', caption: 'Steps per revolution and shaft speed', where: [
        ['\\theta_{step}', 'step angle in the mode used (°): 1.8° full step, 0.9° half step, 1.8°/16 at 1/16 microstepping'],
        ['n', 'shaft speed (rpm)'],
        ['f_{step}', 'step rate (steps per second); $f_{step} \\times \\theta_{step}/360$ is revolutions per second, × 60 gives rpm'],
      ] },
      { type: 'sim', id: 'stepper-motor', caption: 'A two-phase stepper motor. Step it by hand or run it, and compare wave, full-step, half-step and microstep drive: watch the coil currents, the rotor angle and how smooth the motion is.' },
      { type: 'text', md:
        'Modern stepper drivers are **translators**: you give them a STEP pulse for each step and a DIR level for the direction, and they generate the coil sequence and microstep currents themselves. They also *chop* the current: they apply a supply voltage several times the coil’s rated voltage and switch it on and off to hold the rated current. The higher voltage pushes current into the coil inductance quickly, so torque holds up to higher step rates. Even so, stepper torque falls with speed; ask for too much speed or acceleration and the rotor slips — **missed steps** — and the controller no longer knows where it is.' },
      { type: 'example', title: 'Step rate for a printer axis', problem: 'A 1.8° stepper is driven at 1/16 microstepping. (a) How many microsteps make one revolution? (b) What STEP rate turns it at 120 rpm? (c) How many full steps per second is that?', steps: [
        'Full steps per revolution: $360/1.8 = 200$. Microsteps: $200 \\times 16$ = **3200**.',
        '120 rpm = 2 revolutions per second, so the STEP rate is $2 \\times 3200$ = **6400 pulses per second**.',
        'In full steps that is $2 \\times 200 = 400$ steps/s. Check with the formula: $n = 400 \\times 1.8/6 = 120$ rpm. ✓',
      ], answer: '3200 microsteps per revolution; 6400 STEP pulses per second (400 full steps per second)' },
      { type: 'keys', calc: [{ expr: '360/1.8*16', label: 'Microsteps per revolution', store: 'A', eng: false }, { expr: '120/60*A', label: 'STEP rate at 120 rpm' }], unit: 'Hz', title: 'STEP rate for 120 rpm at 1/16 microstepping' },
      { type: 'reveal', title: 'Identifying an unknown stepper’s wires', md: 'With an ohmmeter: on a 4-wire motor you find two pairs, each a coil of a few ohms, and no connection between the pairs. On a 6-wire motor you find two groups of three; in each, the center tap reads half the end-to-end resistance. A 5-wire motor has both center taps joined to one common wire. If you swap the two wires of one coil, the motor simply turns the other way — a safe experiment — but connecting a center tap as a coil end gives weak, erratic motion.' },
      { type: 'callout', kind: 'safety', title: 'Motors bite', md: '- Stall and start-up currents can be many amps: use a fuse sized for the wiring, and never short a lithium battery pack — it can deliver hundreds of amps and catch fire.\n- Keep fingers, hair and loose clothing away from moving shafts, gears and propellers, and remove the propeller or load while testing software.\n- Motors and their drivers get hot; a stalled motor overheats quickly.\n- Disconnecting a running motor’s supply can cause large voltage spikes: always provide the freewheel path.' },
      { type: 'keypoints', items: [
        'A DC motor is $R$ + $L$ + a back EMF $k\\omega$; torque is $k I$. Stall current $V/R$ flows at every start; no-load speed is about $V/k$.',
        'PWM sets the average voltage $D V_S$ with little loss; the motor’s inductance smooths the current, ripple $\\approx V_S D(1 - D)/(L f)$; about 20 kHz is silent and efficient. A freewheel path is essential.',
        'An H-bridge gives forward (Q1 + Q4), reverse (Q2 + Q3), brake and coast; never close both switches of one leg (shoot-through) — dead time prevents it.',
        'An RC servo takes a 1–2 ms pulse about every 20 ms; the pulse width sets the angle.',
        'Steppers move by a fixed step angle per pulse ($360°/\\theta_{step}$ steps per revolution); wave, full, half and microstep modes trade simplicity for torque and smoothness; translator drivers take STEP and DIR.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'Why does a DC motor draw its largest current at the moment it starts?', choices: ['It is not yet turning, so there is no back EMF and only the winding resistance limits the current', 'The brushes have not yet warmed up', 'The inductance is largest at standstill', 'The supply voltage is higher at switch-on'], answer: 0, explain: 'The back EMF is proportional to speed. At standstill it is zero, so $I = V/R$ — the stall current, often several times the running current.' },
      { type: 'numeric', q: 'A 12 V motor has $R$ = 1.5 Ω and $k$ = 0.025 V·s/rad. At what speed does it run when it draws 2 A? Give the answer in rpm.', answer: 3438, unit: 'rpm', tolerance: 0.01, calc: [{ expr: '(12-2*1.5)/0.025', label: 'Speed in rad/s', unit: 'rad/s', eng: false }, { expr: 'Ans*60/(2*pi)', label: 'Speed in rpm', eng: false }], explain: '$\\omega = (12 - 2 \\times 1.5)/0.025 = 360$ rad/s, and $360 \\times 60/(2\\pi) \\approx 3438$ rpm.' },
      { type: 'tf', q: 'In an H-bridge, closing the top and bottom switches of the same leg brakes the motor.', answer: false, explain: 'That shorts the supply through the leg: shoot-through. Braking closes both bottom switches (or both top switches), which joins the motor’s two terminals together.' },
      { type: 'match', q: 'Match each H-bridge state to the switches that are on (Q1, Q2 left leg top and bottom; Q3, Q4 right leg).', pairs: [['Forward', 'Q1 and Q4'], ['Reverse', 'Q2 and Q3'], ['Brake', 'Q2 and Q4'], ['Coast', 'None']], explain: 'Diagonal pairs drive the motor; both bottom switches short its terminals for braking; all off lets it coast.' },
      { type: 'numeric', q: 'A 1.8° stepper motor is driven in half-step mode at 800 steps per second. What is its speed?', answer: 120, unit: 'rpm', tolerance: 0.01, calc: '0.9*800/6', explain: 'Half-step angle 0.9°: $n = 800 \\times 0.9/6 = 120$ rpm (800 × 0.9° = 720° per second = 2 revolutions per second).' },
      { type: 'numeric', q: 'A servo moves through 180° as its pulse goes from 1.0 ms to 2.0 ms. What pulse width puts it at 45°?', answer: 1.25, unit: 'ms', tolerance: 0.01, calc: '1+45/180', explain: '$1 + (45/180) \\times 1 = 1.25$ ms, repeated about every 20 ms.' },
      { type: 'multi', q: 'Which statements about choosing the PWM frequency for a small DC motor are true? Select all that apply.', choices: ['Above about 20 kHz the switching cannot be heard', 'A higher frequency gives less current ripple for the same inductance', 'Each switching transition costs some energy, so very high frequencies waste power', 'The motor speed depends mainly on the frequency, not the duty cycle'], answer: [0, 1, 2], explain: 'Ripple falls as $1/f$ and 20 kHz is above hearing, but switching losses rise with $f$. The duty cycle, not the frequency, sets the average voltage and so the speed.' },
      { type: 'order', q: 'Put the four full-step states of a bipolar stepper in order for one direction of rotation, starting from AB.', items: ['A and B on', 'B and reversed A on', 'Reversed A and reversed B on', 'Reversed B and A on'], explain: 'Each step swaps one coil’s current, so the field turns by one step each time: AB → BA̅ → A̅B̅ → B̅A → AB…' },
      { type: 'mcq', q: 'What is the main purpose of microstepping?', choices: ['Smoother, quieter motion with finer positions between full steps', 'More holding torque than full-step drive', 'Higher top speed for the same supply', 'Removing the need for a driver IC'], answer: 0, explain: 'Sine and cosine coil currents move the field in small increments, so the rotor moves smoothly and quietly. Torque per microstep is small, and the in-between positions are less precise than full steps.' },
      { type: 'gen', exercise: 'stepper-speed' },
    ],
  });
})();
