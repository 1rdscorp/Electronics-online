/* Lesson: Protecting circuits from transients and faults (Analog → Practical electronics, Stage 8). */
(function () {
  'use strict';
  const S = EL.powerKit.svg;
  const MUTED = 'var(--c-muted)';
  const ACC = 'var(--c-analog)';
  const BG = 'var(--c-sim-bg)';

  const term = (x, y) => S.circ(x, y, 3.6, { w: 1.6, fill: BG });

  // Three ways to survive a reversed supply.
  function reverseSvg() {
    let b = '';
    const yT = 56, yB = 150;
    const panel = (ox, title, note) => {
      let p = S.t(ox + 100, 20, title, { size: 13 });
      p += S.W([[ox + 14, yB], [ox + 186, yB]]);
      p += term(ox + 14, yT) + term(ox + 14, yB) + term(ox + 186, yT) + term(ox + 186, yB);
      p += S.t(ox + 14, yT - 12, 'in', { size: 11.5, color: MUTED, weight: 500 }) + S.t(ox + 186, yT - 12, 'load', { size: 11.5, color: MUTED, weight: 500 });
      p += S.t(ox + 100, 182, note, { size: 11.5, color: ACC, weight: 600 });
      return p;
    };
    // (a) series diode
    let ox = 0;
    b += panel(ox, '(a) series diode', 'drop 0.3–0.8 V, always');
    b += S.W([[ox + 18, yT], [ox + 72, yT]]) + S.diode(ox + 72, yT, ox + 128, yT, { kind: 'schottky' }) + S.W([[ox + 128, yT], [ox + 182, yT]]);
    // (b) fuse and shunt diode
    ox = 212;
    b += panel(ox, '(b) fuse + shunt diode', 'no drop; reversed → fuse blows');
    b += S.W([[ox + 18, yT], [ox + 36, yT]]) + S.fuse(ox + 36, yT, ox + 100, yT) + S.W([[ox + 100, yT], [ox + 182, yT]]);
    b += S.dot(ox + 140, yT) + S.dot(ox + 140, yB) + S.diode(ox + 140, yB, ox + 140, yT);
    // (c) P-channel MOSFET in the positive line (drain to the input, source to the load, gate to 0 V)
    ox = 424;
    b += panel(ox, '(c) P-channel MOSFET', 'drop only I × R_{DS(on)}');
    const cx = ox + 100, cy = yT + 10;
    const m = S.mos(0, 0, { p: true, body: true });
    b += '<g transform="translate(' + cx + ' ' + cy + ') scale(-1 1) rotate(-90)">' + m.svg + '</g>';
    b += S.W([[ox + 18, yT], [cx - 28, yT]]) + S.W([[cx + 28, yT], [ox + 182, yT]]);
    b += S.res(cx + 8, cy + 30, cx + 8, yB) + S.dot(cx + 8, yB);
    b += S.t(cx - 4, cy + 66, 'R_{G}', { size: 11.5, anchor: 'end' });
    b += S.t(cx - 32, yT + 22, 'D', { size: 11, color: MUTED }) + S.t(cx + 34, yT + 22, 'S', { size: 11, color: MUTED });
    return S.svg(636, 196, b, 'Three reverse-polarity protections: a series Schottky diode in the positive line; a fuse followed by a diode across the supply that blows the fuse if the supply is reversed; and a P-channel MOSFET in the positive line with its drain toward the input, its source toward the load and its gate pulled to 0 V through a resistor');
  }

  // Four ways to tame the kick from a switched coil.
  function kickSvg() {
    let b = '';
    const yR = 34, yN = 122, yG = 194;
    const panel = (i, ox, title, sub) => {
      const cx = ox + 54;
      let p = S.rail(cx, yR, '+12 V') + S.L(cx, yR, cx, 44);
      p += S.ind(cx, 44, cx, yN - 6, { turns: 4, len: 54 }) + S.L(cx, yN - 6, cx, yN);
      p += S.dot(cx, yN);
      const m = S.mos(cx - 10, yN + 36, {});
      p += m.svg + S.L(m.g[0] - 8, m.g[1], m.g[0], m.g[1]) + S.gnd(cx, yG);
      p += S.L(m.s[0], m.s[1], cx, yG - 7);
      p += S.t(ox + 76, 232, title, { size: 12 }) + S.t(ox + 76, 248, sub, { size: 11, color: MUTED, weight: 500 });
      return { p, cx };
    };
    let r = panel(0, 0, 'diode', 'lowest spike, slow release');
    b += r.p + S.W([[r.cx, 44], [r.cx + 40, 44]]) + S.W([[r.cx, yN], [r.cx + 40, yN]]) + S.diode(r.cx + 40, yN, r.cx + 40, 44, { color: ACC });
    r = panel(1, 158, 'diode + Zener', 'clamps higher, releases fast');
    b += r.p + S.W([[r.cx, 44], [r.cx + 40, 44]]) + S.W([[r.cx, yN], [r.cx + 40, yN]]);
    b += S.diode(r.cx + 40, yN, r.cx + 40, 84, { color: ACC, len: 20 }) + S.diode(r.cx + 40, 44, r.cx + 40, 84, { kind: 'zener', color: ACC, len: 20 });
    r = panel(2, 316, 'RC snubber', 'across the switch');
    b += r.p + S.W([[r.cx, yN], [r.cx + 40, yN], [r.cx + 40, 126]]) + S.res(r.cx + 40, 126, r.cx + 40, 156, { color: ACC, len: 26 }) + S.cap(r.cx + 40, 160, r.cx + 40, 182, { color: ACC }) + S.W([[r.cx + 40, 156], [r.cx + 40, 160]], { color: ACC }) + S.W([[r.cx + 40, 182], [r.cx + 40, yG - 7], [r.cx, yG - 7]]);
    r = panel(3, 474, 'TVS diode', 'across the switch');
    b += r.p + S.W([[r.cx, yN], [r.cx + 40, yN]]) + S.diode(r.cx + 40, yN, r.cx + 40, yG - 7, { kind: 'tvs', color: ACC }) + S.W([[r.cx + 40, yG - 7], [r.cx, yG - 7]]);
    return S.svg(632, 256, b, 'Four circuits in which a MOSFET switches a coil from a 12 V supply, each with a different protection: a diode across the coil; a diode in series with a Zener across the coil; a resistor and capacitor in series across the switch; and a TVS diode across the switch');
  }

  // TVS characteristic: standoff, breakdown and clamping voltages.
  function tvsSvg() {
    const x0 = 60, x1 = 470, y0 = 214, y1 = 30;
    const X = (v) => x0 + (v / 50) * (x1 - x0);
    const Y = (i) => y0 - (i / 20) * (y0 - y1);
    let b = '';
    b += S.rect(x0, y1, X(26) - x0, y0 - y1, { fill: 'var(--c-good)', opacity: 0.08 });
    b += S.t((x0 + X(26)) / 2, y1 + 18, 'normal working range', { size: 11.5, color: 'var(--c-good)' });
    b += S.L(x0, y0, x1, y0, { color: 'var(--c-ink)', w: 1.6 }) + S.L(x0, y0, x0, y1, { color: 'var(--c-ink)', w: 1.6 });
    b += S.t((x0 + x1) / 2, y0 + 36, 'voltage across the TVS', { size: 12.5 });
    b += '<g transform="translate(24 ' + (y0 + y1) / 2 + ') rotate(-90)">' + S.t(0, 0, 'current', { size: 12.5 }) + '</g>';
    // curve: tiny leakage, knee at V_BR, then the dynamic resistance up to the rated pulse current
    const pts = [];
    for (let v = 0; v <= 30; v += 1) pts.push([X(v), Y(0.0004 * Math.exp((v - 22) / 1.6) > 0.4 ? 0.4 : 0.0004 * Math.exp((v - 22) / 1.6))]);
    pts.push([X(30.5), Y(1)], [X(42), Y(15)], [X(44.5), Y(18)]);
    b += S.W(pts, { color: ACC, w: 3 });
    const vline = (v, top, lab) => S.L(X(v), y0, X(v), top, { color: MUTED, w: 1.3, dash: '4 4' }) + S.t(X(v), y0 + 17, lab, { size: 12 });
    b += vline(26, y1 + 26, 'V_{WM}') + vline(30, Y(4), 'V_{BR}') + vline(42, Y(15), 'V_{C}');
    b += S.L(x0, Y(15), X(42), Y(15), { color: MUTED, w: 1.3, dash: '4 4' }) + S.t(x0 - 6, Y(15) + 4, 'I_{PP}', { size: 12, anchor: 'end' });
    b += S.dot(X(42), Y(15), 4.5, 'var(--c-bad)');
    b += S.t(X(42) - 10, Y(15) - 10, 'clamping point', { size: 11.5, anchor: 'end', color: 'var(--c-bad)' });
    b += S.t(X(13), Y(1.8), 'leakage only µA', { size: 11.5, color: MUTED, weight: 500 });
    return S.svg(500, 262, b, 'Current–voltage curve of a TVS diode: below the standoff voltage VWM only microamps of leakage flow; at the breakdown voltage VBR it starts to conduct; at the rated peak pulse current IPP the voltage has risen to the clamping voltage VC');
  }

  // Series resistor and clamp diodes on a logic input.
  function clampSvg() {
    let b = '';
    const y = 104, xn = 250;
    b += term(30, y) + S.t(30, y - 14, 'field input', { size: 11.5, color: MUTED, weight: 500 });
    b += S.W([[34, y], [80, y]]) + S.res(80, y, 180, y, { color: ACC }) + S.t(130, y - 16, 'R_{S}', { size: 13, color: ACC }) + S.W([[180, y], [xn, y]]);
    b += S.dot(xn, y) + S.diode(xn, y, xn, 44) + S.rail(xn, 40, 'V_{DD}');
    b += S.diode(xn, 166, xn, y) + S.gnd(xn, 172);
    b += S.t(xn + 16, 76, 'D1', { size: 11.5, anchor: 'start', color: MUTED }) + S.t(xn + 16, 140, 'D2', { size: 11.5, anchor: 'start', color: MUTED });
    b += S.W([[xn, y], [340, y]]);
    b += S.rect(340, 70, 110, 68, { color: 'var(--c-wire)', w: 2, fill: BG, r: 6 }) + S.t(395, 100, 'logic IC', { size: 12.5 }) + S.t(395, 117, 'input pin', { size: 11, color: MUTED, weight: 500 });
    b += S.rect(222, 52, 70, 136, { color: MUTED, w: 1.2, dash: '5 4' });
    b += S.t(xn, 206, 'clamp diodes, often inside the IC', { size: 11, color: MUTED, weight: 500 });
    return S.svg(470, 216, b, 'Input protection: a series resistor RS from the field input to a node clamped by diode D1 to the positive supply VDD and diode D2 to ground, feeding a logic IC input pin');
  }

  EL.lesson({
    id: 'protection-transients',
    subcategory: 'practical',
    title: 'Protecting circuits from transients and faults',
    summary: 'Where voltage spikes and faults come from, and the parts that stop them: fuses and resettable fuses, reverse-polarity protection, flyback diodes and snubbers, TVS diodes, varistors and gas discharge tubes, and input clamps.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Name the common sources of transients and faults and estimate the energy in an inductive kick',
      'Choose a fuse or resettable fuse using its current rating, its speed and the $I^2t$ of the inrush',
      'Protect a supply input against reversed polarity and a switched coil against its kick',
      'Compare TVS diodes, metal-oxide varistors and gas discharge tubes, and choose a TVS by its standoff and clamping voltages',
      'Protect logic inputs with a series resistor and clamp diodes, and apply basic EMC habits',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 2, Theory (2.24.12 Voltage Spikes Due to Switching, 2.24.15 Unwanted Coupling: Spikes, Lightning, and Other Pulses)' },
      { book: 'scherz', where: 'Chapter 3, Basic Electronic Circuit Components (3.6.12 Arc Suppression, 3.7.11 EMI/EMC Design Tips, 3.9 Fuses and Circuit Breakers, 3.9.1 Types of Fuses and Circuit Breakers)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.2.5 Diode/Rectifier Applications, 4.5 Transient Voltage Suppressors, 4.5.1 Lecture on Transients, 4.5.2 Devices Used to Suppress Transients)' },
      { book: 'grob', where: 'Chapter 11, section 11-7 Fuses' },
      { book: 'floyd', where: 'Chapter 2, Voltage, Current, and Resistance (2–6 The Electric Circuit: protective devices)' },
    ],
    tags: ['transient', 'surge', 'fuse', 'PTC', 'reverse polarity', 'flyback diode', 'snubber', 'TVS', 'MOV', 'GDT', 'ESD', 'EMC'],
    blocks: [
      { type: 'text', md:
        'Most electronic parts do not die from the job they were designed for. They die in a few microseconds: a spike when a relay lets go, a spark from a finger, a surge on the AC line during a thunderstorm, a battery connected backward, a short circuit in a cable. These brief events are called [[transient|transients]] and faults, and a few cheap parts in the right places stop almost all of them.\n\n' +
        'Every protection does one of three things. It **disconnects** the circuit when the current is wrong (fuses), it **blocks** a wrong voltage (reverse-polarity protection), or it **diverts** the energy of a spike around the circuit and turns it into heat (clamps such as TVS diodes and varistors). Knowing how much energy is involved, and how fast it arrives, tells you which to use.' },

      { type: 'text', md: '## Where transients come from' },
      { type: 'table', head: ['Source', 'Typical size', 'How fast / how long', 'Usual protection'], rows: [
        ['Switching off a coil (relay, solenoid, motor)', 'tens to hundreds of volts; in theory unlimited', 'rises in microseconds; lasts until the stored energy is gone', 'flyback diode, Zener or TVS, RC snubber'],
        ['[[Electrostatic discharge]] from a person', '2–15 kV, amps to tens of amps', 'rises in about a nanosecond; over in ~100 ns', 'TVS diode at the connector, series resistor, careful handling'],
        ['Lightning and switching [[surge|surges]] on the AC line or long cables', 'up to several kV and kA', 'microseconds to tens of µs', 'MOV, gas discharge tube, TVS, often in stages'],
        ['Load dump in a vehicle (battery disconnected while charging)', 'tens of volts above the battery', 'hundreds of milliseconds', 'large TVS, or a regulator or switch that tolerates it'],
        ['Hot-plugging a supply into ceramic capacitors', 'up to about twice the supply voltage', 'ringing for tens of µs', 'TVS, an electrolytic capacitor to damp the ringing, soft-start'],
        ['Short circuit or overload', 'many times the normal current', 'until something gives', 'fuse, resettable fuse, current limit'],
      ], caption: 'The usual suspects. Numbers are typical orders of magnitude, not limits.' },

      { type: 'text', md: '## Fuses: the last line of defense' },
      { type: 'text', md:
        'A [[fuse]] is a deliberately weak link: a short wire or strip that melts when the current is too high for too long, opening the circuit before wiring catches fire or a fault spreads. It protects against **faults**, not spikes — it is far too slow to stop a microsecond transient, and it does not save the part that failed; it stops the failure from becoming a fire.\n\n' +
        'Four numbers matter: the **current rating** (the current it carries indefinitely), the **voltage rating** (the highest voltage it can safely interrupt), the **breaking capacity** (the largest fault current it can clear without exploding) and its **speed**. *Fast-acting* fuses protect sensitive parts; *time-lag* (slow-blow) fuses ride through the inrush of motors, transformers and capacitors that would blow a fast fuse at every switch-on.' },
      { type: 'text', md:
        'The speed is captured by [[I²t]] (“I squared t”), the energy-like quantity a current pulse delivers to the fuse wire. A fuse has a *melting* $I^2t$: any pulse with a smaller $I^2t$ will not blow it. For an inrush pulse you can estimate the pulse’s $I^2t$ and choose a fuse whose melting $I^2t$ is comfortably larger. As a starting point, run a fuse at no more than about 75 % of its rating in normal use, since its rating falls as it warms.' },
      { type: 'formula', tex: 'I^2t = \\int i^2\\,dt \\qquad I^2t_{RC} = \\frac{I_{pk}^2\\,\\tau}{2} \\quad (I_{pk} = V/R,\\ \\tau = RC)', caption: 'The $I^2t$ of a pulse, and of the exponential inrush into a capacitor', where: [
        ['I^2t', 'the pulse’s “let-through” (A²s)'],
        ['I_{pk}', 'peak inrush current (A)'],
        ['V', 'supply voltage (V)'],
        ['R', 'total resistance in the charging path: source, wiring, capacitor ESR (Ω)'],
        ['\\tau', 'time constant of the inrush (s)'],
      ] },
      { type: 'example', title: 'Will the inrush blow the fuse?', problem: 'A 24 V supply charges a 1000 µF input capacitor at switch-on. The total resistance of the source, wiring and capacitor is about 0.5 Ω. Estimate the peak inrush current and its $I^2t$.', steps: [
        'Peak current: $I_{pk} = 24/0.5$ = 48 A — for a moment, many times the normal current.',
        'Time constant: $\\tau = RC = 0.5 \\times 1000\\ \\mu F$ = 0.5 ms.',
        '$I^2t = I_{pk}^2\\tau/2 = 48^2 \\times 0.0005/2$ = **0.576 A²s**.',
        'A small fast-acting fuse may have a melting $I^2t$ well below 1 A²s and would blow at every switch-on (or slowly age until it does). Choose a time-lag fuse whose melting $I^2t$ is several times 0.58 A²s, or add an inrush limiter (an NTC thermistor or a soft-start circuit).',
      ], answer: 'About 48 A peak and 0.58 A²s' },
      { type: 'keys', calc: [{ expr: '24/0.5', label: 'Peak current', store: 'A', unit: 'A' }, { expr: 'A^2*0.5*1000e-6/2', label: '$I^2t$' }], unit: 'A²s', title: 'Inrush $I^2t$ into the 1000 µF capacitor' },
      { type: 'text', md:
        'A [[PTC resettable fuse]] (often sold as a *polyfuse*) is a polymer filled with carbon. Above its **trip current** it heats, swells and its resistance jumps from a fraction of an ohm to many kilohms, cutting the current to a trickle that keeps it hot. Remove the fault (and usually the power) and it cools and resets. It is ideal where faults are likely and a replaceable fuse would be a nuisance — USB ports, battery packs, sensor outputs — but it is slow (seconds at modest overloads), its resistance drops some voltage, and it never quite opens. A [[circuit breaker]] does the same job mechanically for wiring and large currents: in a US home a 15 A breaker protects 14 AWG branch wiring and a 20 A breaker protects 12 AWG. Like a fuse, it is sized to protect the *wire*, not the appliance at the end of it.' },

      { type: 'text', md: '## Reverse polarity' },
      { type: 'text', md:
        'Batteries get inserted backward and bench supplies get wired the wrong way around. Most ICs survive a reversed supply for no more than a moment: the internal diodes conduct and something melts. [[Reverse-polarity protection]] blocks or diverts the wrong-way current.' },
      { type: 'figure', svg: reverseSvg(), caption: '(a) A series diode is simple but drops its forward voltage all the time. (b) A diode across the supply after the fuse does nothing normally; reversed, it conducts heavily and blows the fuse. (c) A P-channel MOSFET in the positive line: the body diode conducts first, the gate is then pulled below the source and the channel turns fully on. Reversed, the gate is at the same voltage as the source and the MOSFET stays off.' },
      { type: 'compare', items: [
        { title: 'Series diode', md: 'One part, nothing to go wrong. But it wastes $V_F \\times I$ and lowers the supply: 2 A through a silicon diode (0.7 V) is 1.4 W; a [[Schottky diode]] (≈ 0.45 V) still wastes 0.9 W. Fine for small currents and batteries with headroom.' },
        { title: 'P-channel MOSFET', md: 'Loses only $I^2R_{DS(on)}$: 2 A through 20 mΩ is just 0.08 W, with a 40 mV drop. Add a Zener (10–15 V) from gate to source if the supply can exceed the gate’s ±20 V rating. The usual choice for anything above a few hundred milliamps.' },
      ] },
      { type: 'check', question: { type: 'numeric', q: 'A 3 A load is protected against reverse polarity by a P-channel MOSFET with $R_{DS(on)}$ = 15 mΩ. How much power does the MOSFET dissipate?', answer: 0.135, unit: 'W', tolerance: 0.02, calc: '3^2*15e-3', hint: 'When it is on, the MOSFET is just a small resistor: $P = I^2R$.', explain: '$P = 3^2 \\times 0.015 = 0.135$ W. A series silicon diode at 0.7 V would waste $0.7 \\times 3 = 2.1$ W — over fifteen times more.' } },

      { type: 'text', md: '## Taming the inductive kick' },
      { type: 'text', md:
        'An inductor stores energy in its magnetic field, ½$LI^2$, and its current cannot stop instantly. Open the switch and the coil drives its voltage as high as it must — $v = L\\,di/dt$ — to keep the current flowing somewhere: through the switch’s breakdown, through an arc across relay contacts, or through whatever protection you provide. This is the [[inductive kick]]. A relay coil of 0.2 H carrying 30 mA, switched off in 1 µs, would in theory reach 6000 V; in practice the transistor breaks down or the contacts arc first, and repeated punishment kills them.' },
      { type: 'formula', tex: 'v = L\\frac{di}{dt} \\qquad E = \\tfrac{1}{2}LI^2', caption: 'Why coils kick, and how much energy the protection must absorb at each switch-off', where: [
        ['v', 'voltage the coil develops (V)'],
        ['L', 'inductance (H)'],
        ['di/dt', 'rate of change of current (A/s)'],
        ['E', 'stored energy that must go somewhere (J)'],
        ['I', 'coil current at the moment of switch-off (A)'],
      ] },
      { type: 'figure', svg: kickSvg(), caption: 'Four protections for a switched coil. The diode and the diode + Zener sit across the coil; the snubber and the TVS sit across the switch. In every case the coil’s current gets a safe path when the switch opens.' },
      { type: 'sim', id: 'inductive-spike-bench', params: { coil: 'relay', prot: 'none' }, caption: 'A MOSFET switching a relay coil or a solenoid from 12 V. With no protection the drain flies up until the MOSFET avalanches at about 50 V — above its 40 V rating. Try each protection and compare the peak voltage, how long the current takes to die away (which sets how fast a relay releases), and where the energy goes.' },
      { type: 'text', md:
        'The sim shows the trade-off. A plain [[flyback diode]] gives the lowest spike (one diode drop above the supply), but the current then circulates slowly through the coil’s own resistance — a relay releases several times later, and a solenoid drags. A **diode plus Zener** lets the voltage rise to the supply plus the Zener voltage, which kills the current much faster: the energy is removed at a higher voltage. A **TVS** across the switch does the same in one part. Pick the clamp voltage above the supply but safely below the switch’s rating: the higher the clamp, the faster the release.\n\n' +
        'An RC [[snubber]] across the switch soaks up the energy in its capacitor. It works well for small inductances, for damping ringing, and across relay contacts switching AC (where a diode cannot be used), but for a big coil the capacitor gets large: the energy ½$LI^2$ must fit into ½$C\\,\\Delta V^2$.' },
      { type: 'formula', tex: 'C \\ge \\frac{L I^2}{\\Delta V^2} \\qquad R \\approx \\frac{\\Delta V}{I}', caption: 'Rough size of an RC snubber that limits the rise of the switch voltage to ΔV', where: [
        ['C', 'snubber capacitance (F)'],
        ['L', 'coil inductance (H)'],
        ['I', 'current at switch-off (A)'],
        ['\\Delta V', 'how far the switch voltage may rise above the supply (V)'],
        ['R', 'snubber resistance: no larger than this, or the step $IR$ alone exceeds ΔV (Ω)'],
      ] },
      { type: 'example', title: 'A snubber for a solenoid?', problem: 'A 50 mH solenoid carries 0.5 A from 12 V through a MOSFET rated 40 V. You would like an RC snubber across the MOSFET. Estimate the parts, and compare with a diode + Zener.', steps: [
        'Allowed rise: $\\Delta V = 40 - 12 = 28$ V (better to aim lower and keep a margin).',
        'Capacitor: $C \\ge 0.05 \\times 0.5^2/28^2 = 15.9\\ \\mu F$ — and it must be a non-polarized part rated for the pulses.',
        'Resistor: $R \\le 28/0.5 = 56\\ \\Omega$. Each switch-off dumps ½$LI^2$ = 6.25 mJ, and each switch-on discharges the capacitor through the MOSFET as well.',
        'That is bulky. A diode in series with an 18–24 V Zener (or a TVS across the MOSFET) clamps the drain to roughly 30–37 V and does the same job with two small parts. Snubbers earn their place across contacts and on small, fast-switching inductances.',
      ], answer: 'About 16 µF and ≤ 56 Ω — practical, but a diode + Zener or a TVS is simpler here' },
      { type: 'callout', kind: 'safety', title: 'Snubbers across line-voltage contacts', md: 'An RC snubber across a switch or relay contact on the AC line passes a small current even when the contact is open, so the load is **not** dead when “off”. Only use capacitors and resistors specifically rated for across-the-line use (X-class), and leave line-voltage wiring to people trained for it. Never measure or modify a circuit while it is connected to the AC line.' },

      { type: 'text', md: '## Clamping surges: TVS diodes, varistors and gas tubes' },
      { type: 'text', md:
        'A clamp sits in parallel with the circuit it protects. Normally it does nothing; when the voltage exceeds its threshold it conducts heavily, and the surge current flows through it instead of through the circuit. The voltage the circuit sees is then the clamp’s voltage, not the surge’s. Three families do this job, and real designs often combine them.' },
      { type: 'figure', svg: tvsSvg(), caption: 'A [[TVS diode]] on one side of its characteristic (bidirectional types are mirror images). Below the standoff voltage $V_{WM}$ it leaks only microamps; it starts to conduct at the breakdown voltage $V_{BR}$; at the rated peak pulse current $I_{PP}$ the voltage has climbed to the [[clamping voltage]] $V_C$.' },
      { type: 'steps', title: 'Choosing a TVS diode', items: [
        { title: 'Standoff above the working voltage', md: 'Choose a [[standoff voltage]] $V_{WM}$ at or above the highest *normal* voltage on the line, including tolerance: for a 24 V supply that may reach 26.4 V, a 28 V standoff.' },
        { title: 'Clamp below the damage level', md: 'Check that the clamping voltage at the expected surge current stays below what the protected circuit survives. A 28 V-standoff part clamps at roughly 45 V at its rated current — fine for an input rated 60 V, useless for one rated 36 V.' },
        { title: 'Enough pulse power', md: 'Peak pulse power ratings (400 W, 600 W, 1.5 kW…) are quoted for a standard pulse shape. The larger the expected surge, the bigger the part, or add a stage in front.' },
        { title: 'Low capacitance for fast signals', md: 'Large TVS diodes have hundreds of picofarads. On USB, Ethernet or HDMI lines use special low-capacitance ESD arrays.' },
      ] },
      { type: 'table', head: ['', 'TVS diode', '[[Metal-oxide varistor]] (MOV)', '[[Gas discharge tube]] (GDT)'], rows: [
        ['How it works', 'silicon avalanche junction', 'zinc-oxide grains that conduct above a threshold', 'gas between electrodes that ionizes into an arc'],
        ['Speed', 'fastest (sub-nanosecond)', 'fast (nanoseconds)', 'slow: microseconds to strike'],
        ['Clamping', 'tight: $V_C$ ≈ 1.3–1.6 × $V_{BR}$', 'loose: often 2–3 × its rated voltage at high current', 'strikes at hundreds of volts on a fast edge, then drops to an arc of 10–20 V'],
        ['Surge current', 'amps to tens of amps', 'hundreds to thousands of amps', 'thousands of amps'],
        ['Aging', 'stable', 'wears with each big surge; can fail short and overheat', 'stable; on a DC line the arc may not go out (follow current)'],
        ['Typical place', 'signal lines, DC supplies, ESD', 'AC line inputs (parts rated 130–150 V RMS on a 120 V line), with a thermal fuse', 'telecom lines, the first stage of a surge protector'],
      ], caption: 'The three clamp families. Combining a GDT or MOV (big current, rough clamp) with a series resistor and a TVS (small current, tight clamp) gives both.' },
      { type: 'sim', id: 'surge-clamp-compare', params: { dev: 'tvs', Vp: 1000, Zs: 42 }, caption: 'A standard 1.2/50 µs surge hits a 24 V line whose circuit survives 60 V. Compare a TVS, a varistor, a gas tube and a two-stage protector, change the surge voltage and the source impedance, and watch the varistor’s threshold drift after repeated hits.' },
      { type: 'check', question: { type: 'mcq', q: 'A 12 V line can reach 13.8 V in normal use, and the circuit on it survives 30 V. Which TVS is the best choice?', choices: ['Standoff 15 V, clamping about 24 V at the expected surge current', 'Standoff 10 V, clamping about 17 V', 'Standoff 24 V, clamping about 39 V', 'Standoff 33 V, clamping about 53 V'], answer: 0, explain: 'The standoff must exceed 13.8 V, or the TVS conducts in normal use (the 10 V part would get hot and drag the line down). The clamping voltage must stay below 30 V, which rules out the 24 V and 33 V parts. Only the 15 V part meets both.' } },
      { type: 'text', md: 'Clamps protect against brief spikes. For a *sustained* overvoltage — a regulator that fails short and puts its full input on the output — a [[crowbar circuit]] shorts the rail deliberately with a thyristor and blows the fuse (see [voltage regulators](#lesson-voltage-regulators)).' },

      { type: 'text', md: '## Protecting inputs' },
      { type: 'text', md:
        'Logic and analog inputs have small clamp diodes from the pin to each supply rail, mainly to survive [[electrostatic discharge|ESD]] during handling. They can also absorb a modest overvoltage — but only if a series resistor limits the current to what the datasheet allows (often 1 mA or a few mA).' },
      { type: 'figure', svg: clampSvg(), caption: 'A series resistor and two clamp diodes. When the input goes above $V_{DD}$, D1 conducts and the resistor drops the excess; below ground, D2 conducts. The resistor sets the current.' },
      { type: 'formula', tex: 'R_S \\ge \\frac{V_{in(max)} - (V_{DD} + V_F)}{I_{clamp(max)}}', caption: 'Series resistor for an input that may see more than its supply', where: [
        ['R_S', 'series resistor (Ω)'],
        ['V_{in(max)}', 'highest voltage the input can see (V)'],
        ['V_{DD}', 'supply of the IC (V)'],
        ['V_F', 'clamp diode forward voltage, about 0.3–0.6 V'],
        ['I_{clamp(max)}', 'largest current the clamp diode may carry (A)'],
      ] },
      { type: 'example', title: 'A 24 V signal into a 3.3 V input', problem: 'A 24 V on/off signal from a machine is to be read by a 3.3 V logic input. The datasheet allows 1 mA through the clamp diodes. Choose the series resistor, and say what to watch out for.', steps: [
        '$R_S \\ge (24 - 3.3 - 0.3)/1\\ \\text{mA} = 20.4$ kΩ, so choose **22 kΩ**, giving about 0.93 mA.',
        'That current flows *into the 3.3 V rail* whenever the input is high. If the rest of the circuit draws less than that (say, a microcontroller asleep), the rail is pushed upward. Make sure the regulator can sink it.',
        'Better still, use a divider: 22 kΩ on top and 3.3 kΩ to ground give 24 × 3.3/25.3 ≈ 3.1 V at the pin, a clear logic high that stays below the 3.3 V rail. Then the clamp diodes conduct only during faults. Add a TVS at the connector for spikes.',
      ], answer: 'At least 20.4 kΩ: 22 kΩ, ideally as part of a divider' },

      { type: 'text', md: '## Habits that keep interference out' },
      { type: 'text', md:
        'Many “mystery” resets and glitches are transients that did not destroy anything but arrived where they should not. Electromagnetic compatibility (EMC) means your circuit neither suffers from nor causes interference. A few habits go a long way:\n\n' +
        '- **Kill spikes at the source.** A diode on the relay coil or a snubber across the contacts is cheaper than filtering everything else.\n' +
        '- **Keep current loops small.** Route the return path right beside the supply (or over a ground plane); a large loop is an antenna.\n' +
        '- **Decouple every IC** with a 100 nF [[decoupling capacitor]] close to its pins, plus bulk capacitance where the supply enters the board.\n' +
        '- **Separate noisy and quiet currents.** Motor and relay currents should not share a thin ground track with an analog sensor.\n' +
        '- **Filter cables at the connector**: a ferrite bead, a small RC or LC filter, a TVS. Twist the pair of wires to a motor or a sensor.\n' +
        '- **Mind edges**: very fast switching edges radiate; a small gate resistor that slows them slightly often fixes an emissions problem.' },
      { type: 'callout', kind: 'safety', title: 'AC line surge protection is specialist work', md: 'Surge protection on the line-voltage side (MOVs across the line, GDTs to ground) must use parts rated and certified for it, with thermal and over-current protection in case they fail. A varistor that wears out can fail short and catch fire. Design and test such circuits only with proper training, isolation and test equipment — never by experimenting on an energized line-voltage circuit.' },
      { type: 'text', md: '## Build it yourself\n\nA close relative of the input clamp is ready in the **analog circuit builder**: a series resistor and two clamp diodes. Here both diodes go to ground, one each way, so the output is held within about one diode drop of 0 V instead of between two supply rails. Change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'clipper', height: 400 }, title: 'A series resistor and two clamp diodes',
        caption: 'The input swings ±5 V, but the output stays within about ±0.7 V: whichever way the input goes, one diode conducts and R1 drops the rest, with about 4 mA through the diode at each peak. Make R1 ten times larger and the diode current falls ten times while the clamp level barely moves — the job $R_S$ does in front of a logic input.' },
      { type: 'keypoints', items: [
        'Transients come from switched coils, ESD, lightning and switching surges, load dump and hot-plugging; faults (shorts, overloads, reversed supplies) last longer.',
        'Fuses open on sustained overcurrent; pick the rating, speed and melting $I^2t$ so inrush ($I_{pk}^2\\tau/2$ for a capacitor) does not blow them. PTC fuses reset themselves.',
        'Reverse polarity: a series diode is simple but lossy; a P-channel MOSFET drops only $I R_{DS(on)}$.',
        'A coil stores ½$LI^2$ and kicks when switched off: a diode gives the lowest spike but slow release; a diode + Zener or a TVS clamps higher and releases faster; an RC snubber needs $C \\ge LI^2/\\Delta V^2$.',
        'Clamps divert surges: TVS diodes are fast and tight, MOVs absorb big energy but wear out, GDTs carry huge currents but strike slowly. Choose a TVS with $V_{WM}$ above the working voltage and $V_C$ below the damage level.',
        'Protect inputs with a series resistor sized for the clamp-diode current, and keep loops small and ICs decoupled.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'A plain diode across a relay coil protects the driving transistor perfectly. What is its main drawback?', choices: ['The relay releases more slowly, because the coil current decays slowly through the diode', 'The relay pulls in more slowly', 'The diode conducts all the time and wastes power', 'It lets the coil voltage reach several hundred volts'], answer: 0, explain: 'At switch-off the coil current circulates through the diode at only about 0.7 V, so it decays slowly (time constant L/R). Adding a Zener in series, or using a TVS, removes the energy faster at a higher voltage.' },
      { type: 'numeric', q: 'A solenoid of 0.12 H carries 80 mA when it is switched off. How much energy must the protection absorb?', answer: 384, unit: 'µJ', tolerance: 0.01, calc: '0.5*0.12*0.08^2', explain: '$E = \\frac{1}{2}LI^2 = 0.5 \\times 0.12 \\times 0.08^2 = 3.84 \\times 10^{-4}$ J = 384 µJ at every switch-off.' },
      { type: 'multi', q: 'Which of these can produce damaging transients? Select all that apply.', choices: ['Switching off a relay coil', 'A person touching a connector after walking across a carpet', 'A lightning strike near an overhead power line', 'Disconnecting a car battery while the alternator is charging', 'A resistor carrying a steady 10 mA'], answer: [0, 1, 2, 3], explain: 'Inductive kick, ESD, lightning surges and load dump are all classic transient sources. A steady current in a resistor stores no energy and produces no spike.' },
      { type: 'tf', q: 'A metal-oxide varistor can absorb any number of large surges without its characteristics changing.', answer: false, explain: 'Each large surge damages some of the zinc-oxide grain boundaries, so the threshold drifts (usually downward) and the leakage rises. Eventually it can fail short and overheat, which is why AC line varistors are paired with a thermal fuse.' },
      { type: 'match', q: 'Match each protective device to its description.', pairs: [['TVS diode', 'Fastest, tightest clamp, modest energy'], ['Metal-oxide varistor', 'Large energy on AC power lines, but wears out'], ['Gas discharge tube', 'Huge current, slow to strike, may keep arcing on DC'], ['Fuse', 'Opens the circuit on a sustained overcurrent'], ['PTC resettable fuse', 'Trips to high resistance when hot, resets when cooled']], explain: 'Clamps (TVS, MOV, GDT) divert spikes in parallel with the circuit; fuses and PTCs sit in series and disconnect on faults.' },
      { type: 'numeric', q: 'A 48 V signal must be connected to a 3.3 V logic input whose clamp diode may carry 0.5 mA. Taking the clamp point as 3.6 V, what is the smallest series resistance?', answer: 88.8, unit: 'kΩ', tolerance: 0.01, calc: '(48-3.6)/0.5e-3', explain: '$R_S \\ge (48 - 3.6)/0.5\\ \\text{mA} = 88.8$ kΩ; choose 100 kΩ.' },
      { type: 'order', q: 'Put these protective devices in order of how quickly they respond, fastest first.', items: ['TVS diode', 'Metal-oxide varistor', 'Gas discharge tube', 'Fuse'], explain: 'TVS diodes respond in well under a nanosecond, varistors in nanoseconds, gas tubes need around a microsecond to strike, and a fuse needs milliseconds or longer to melt.' },
      { type: 'mcq', q: 'Why is a P-channel MOSFET usually preferred to a series diode for reverse-polarity protection of a 5 A load?', choices: ['It drops only $I R_{DS(on)}$ — tens of millivolts — instead of a diode’s 0.4–0.8 V', 'It also limits the current during a short circuit', 'It needs no gate connection', 'It blocks surges as well as reversed supplies'], answer: 0, explain: 'At 5 A a diode would waste 2–4 W; a 10 mΩ MOSFET wastes 0.25 W. It is not a current limiter or a surge clamp — those need their own parts.' },
      { type: 'numeric', q: 'A 12 V supply charges a 2200 µF capacitor through a total resistance of 0.3 Ω at switch-on. What is the $I^2t$ of the inrush pulse?', answer: 0.528, unit: 'A²s', tolerance: 0.01, calc: [{ expr: '12/0.3', label: 'Peak current', unit: 'A' }, { expr: 'Ans^2*0.3*2200e-6/2', label: '$I^2t$' }], explain: '$I_{pk} = 12/0.3 = 40$ A, $\\tau = 0.3 \\times 2200\\ \\mu F = 0.66$ ms, so $I^2t = 40^2 \\times 0.00066/2 = 0.528$ A²s.' },
      { type: 'gen', exercise: 'inductive-kick-energy' },
    ],
  });
})();
