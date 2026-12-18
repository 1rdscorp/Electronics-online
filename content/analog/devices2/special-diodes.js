/* Lesson: Zener, LED and special-purpose diodes (Analog → Semiconductor devices, Stage 2). */
(function () {
  'use strict';
  const S = EL.dev2Kit.svg;
  const MUTED = 'var(--c-muted)';
  const ACC = 'var(--c-analog)';

  // The diode family: seven symbols with their names and typical jobs.
  function familySvg(narrow) {
    const items = [
      ['Rectifier', '', 'one-way valve'],
      ['Zener', 'zener', 'voltage reference'],
      ['Schottky', 'schottky', 'fast, low V_{F}'],
      ['LED', 'led', 'light source'],
      ['Photodiode', 'photo', 'light sensor'],
      ['Varactor', 'varactor', 'voltage-tuned C'],
      ['TVS', 'tvs', 'surge clamp'],
    ];
    const cols = narrow ? 3 : 7;
    const cw = narrow ? 118 : 104, ch = 118;
    let body = '';
    items.forEach(([name, kind, use], i) => {
      const cx = (i % cols) * cw + cw / 2;
      const y0 = Math.floor(i / cols) * ch;
      body += S.diode(cx - 34, y0 + 46, cx + 34, y0 + 46, { kind, len: 24, fill: kind === 'led' ? 'var(--c-glow)' : undefined });
      body += S.t(cx, y0 + 84, name, { size: 13.5, weight: 700 });
      body += S.t(cx, y0 + 102, use, { size: 11.5, color: MUTED, weight: 500 });
    });
    const rows = Math.ceil(items.length / cols);
    const w = cols * cw, h = rows * ch;
    return S.svg(w, h, body, 'Schematic symbols of seven kinds of diode: rectifier, Zener, Schottky, LED, photodiode, varactor and TVS, each with its typical use');
  }

  // Zener shunt regulator with the three currents.
  function regulatorSvg(narrow) {
    // x positions: source, series resistor ends, Zener, load, output terminals, V_out label, current arrows
    const P = narrow
      ? { xs: 30, r1: 76, r2: 140, xz: 196, xl: 292, xt: 330, xo: 350, is: [148, 180], il: [232, 268], w: 368 }
      : { xs: 40, r1: 110, r2: 190, xz: 260, xl: 380, xt: 430, xo: 452, is: [200, 244], il: [300, 344], w: 480 };
    const { xs, r1, r2, xz, xl, xt, xo } = P;
    let b = '';
    const yT = 44, yB = 176;
    b += S.circ(xs, 110, 18, { fill: 'var(--c-sim-bg)' }) + S.t(xs, 104, '+', { size: 14, color: 'var(--c-pos)' }) + S.t(xs, 124, '−', { size: 14 });
    b += S.t(xs + 26, 115, 'V_{in}', { size: 13, anchor: 'start' });
    b += S.W([[xs, 92], [xs, yT], [r1, yT]]) + S.W([[xs, 128], [xs, yB], [xl, yB]]);
    b += S.res(r1, yT, r2, yT) + S.t((r1 + r2) / 2, yT - 16, 'R_{S}', { size: 13 });
    b += S.W([[r2, yT], [xl, yT]]) + S.dot(xz, yT) + S.dot(xz, yB);
    b += S.diode(xz, yB, xz, yT, { kind: 'zener' });
    b += S.t(xz - 24, 116, 'D_{Z}', { size: 13, anchor: 'end' });
    b += S.res(xl, yT, xl, yB) + S.t(xl + 18, 114, 'R_{L}', { size: 13, anchor: 'start' });
    // currents
    b += S.arrow(P.is[0], yT - 13, P.is[1], yT - 13, { color: ACC, w: 2, head: 7 }) + S.t((P.is[0] + P.is[1]) / 2, yT - 22, 'I_{S}', { size: 13, color: ACC });
    b += S.arrow(xz + 22, 84, xz + 22, 132, { color: ACC, w: 2, head: 7 }) + S.t(xz + 32, 113, 'I_{Z}', { size: 13, color: ACC, anchor: 'start' });
    b += S.arrow(P.il[0], yT - 13, P.il[1], yT - 13, { color: ACC, w: 2, head: 7 }) + S.t((P.il[0] + P.il[1]) / 2, yT - 22, 'I_{L}', { size: 13, color: ACC });
    // output voltage
    b += S.t(xo, yT + 12, '+', { size: 14, color: 'var(--c-pos)' }) + S.t(xo, yB - 2, '−', { size: 14 });
    b += S.L(xo, yT + 22, xo, 96, { color: MUTED, w: 1.4, dash: '3 3' }) + S.L(xo, 128, xo, yB - 16, { color: MUTED, w: 1.4, dash: '3 3' });
    b += S.t(xo, 116, 'V_{out}', { size: 13 });
    b += S.W([[xl, yT], [xt, yT]]) + S.W([[xl, yB], [xt, yB]]) + S.dot(xt, yT, 3.4, 'var(--c-sim-bg)') + S.circ(xt, yT, 3.4, { w: 1.6 }) + S.circ(xt, yB, 3.4, { w: 1.6, fill: 'var(--c-sim-bg)' });
    return S.svg(P.w, 200, b, 'Zener shunt regulator: input source, series resistor R_S, Zener diode across the output and load resistor R_L, with currents I_S, I_Z and I_L marked');
  }

  // Optocoupler: LED and phototransistor in one package, separated by an insulating gap.
  function optoSvg() {
    let b = '';
    b += S.rect(96, 26, 232, 168, { r: 10, color: 'var(--c-line)', w: 2, fill: 'var(--c-panel)' });
    b += S.L(212, 34, 212, 186, { color: 'var(--c-warn)', w: 2, dash: '6 5' });
    b += S.t(212, 214, 'isolation barrier', { size: 12, color: 'var(--c-warn)' });
    // LED (anode top)
    b += S.diode(150, 62, 150, 158, { kind: 'led', fill: 'var(--c-glow)', arrowColor: 'var(--c-warn)' });
    b += S.W([[150, 62], [150, 50], [70, 50]]) + S.W([[150, 158], [150, 170], [70, 170]]);
    b += S.t(64, 54, '1', { size: 12, anchor: 'end', color: MUTED }) + S.t(64, 174, '2', { size: 12, anchor: 'end', color: MUTED });
    // light rays across the gap
    [92, 110, 128].forEach((y) => { b += S.arrow(176, y, 232, y, { color: 'var(--c-warn)', w: 1.6, head: 7 }); });
    // phototransistor (no base lead used)
    const q = S.npn(272, 110, 24);
    b += q.svg;
    b += S.W([[q.c[0], q.c[1]], [q.c[0], 50], [356, 50]]) + S.W([[q.e[0], q.e[1]], [q.e[0], 170], [356, 170]]);
    b += S.t(362, 54, '5  C', { size: 12, anchor: 'start', color: MUTED }) + S.t(362, 174, '4  E', { size: 12, anchor: 'start', color: MUTED });
    b += S.t(12, 104, 'input', { size: 12.5, anchor: 'start' }) + S.t(12, 121, '(logic side)', { size: 11, anchor: 'start', color: MUTED, weight: 500 });
    b += S.t(408, 104, 'output', { size: 12.5, anchor: 'end' }) + S.t(408, 121, '(other circuit)', { size: 11, anchor: 'end', color: MUTED, weight: 500 });
    return S.svg(410, 224, b, 'Optocoupler: an LED on the input side shines across an insulating gap onto a phototransistor on the output side');
  }

  EL.lesson({
    id: 'special-diodes',
    subcategory: 'semiconductors',
    title: 'Zener, LED and special-purpose diodes',
    summary: 'The same PN junction, tuned for a different job: holding a voltage steady, making or sensing light, switching fast, acting as a variable capacitor or soaking up a surge.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Design a Zener shunt regulator: choose the series resistor and check the Zener power for the worst case',
      'Calculate line and load regulation and explain why a Zener regulator stops working at high load current',
      'Explain why an LED emits light and how its color and forward voltage depend on the material, and size its series resistor',
      'Describe photodiodes, optocouplers, Schottky diodes, varactors, laser diodes and TVS diodes and pick the right one for a job',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 16, section 16-6 Special-Purpose Diodes (Zener, varactor, LED, photodiode) and section 16-5 Power Supplies (line and load regulation)' },
      { book: 'grob', where: 'Chapter 27, section 27-7 Special Diodes (Zener diodes and LEDs)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.2 Diodes, including 4.2.6 Zener diodes and 4.2.8 varactor diodes; 4.5 Transient Voltage Suppressors); Chapter 5, Optoelectronics (5.3 light-emitting diodes, 5.5 photodiodes, 5.9 optoisolators)' },
    ],
    tags: ['Zener', 'LED', 'photodiode', 'optocoupler', 'Schottky', 'varactor', 'TVS', 'regulator'],
    blocks: [
      { type: 'text', md:
        'In [the diode lesson](#lesson-pn-junction-diode) you met the ordinary rectifier diode: a one-way valve for current. But a PN junction can do much more than block. Push it into reverse breakdown and it holds its voltage almost constant. Choose a different semiconductor and the energy released when electrons and holes meet comes out as light. Shine light on it and it makes a current. Make the junction from metal and silicon and it switches faster. Even the [[depletion region]] is useful: it behaves like a capacitor whose size you can set with a voltage.\n\n' +
        'Each of these is a **special-purpose diode**: the same idea, tuned for one job. This lesson goes through the family, starting with the two you will meet most often, the [[Zener diode]] and the [[light-emitting diode|LED]].' },
      { type: 'figure', svg: familySvg(false), svgNarrow: familySvg(true), caption: 'The diode family. The triangle always points the way conventional current flows when the diode is forward-biased; the extra marks on the bar (or the arrows) tell you which special job it does.' },

      { type: 'text', md:
        '## Zener diodes: a junction built to break down\n\n' +
        'Every diode breaks down if the reverse voltage is high enough: the reverse current suddenly rises and the voltage stops climbing. In a rectifier that is a failure. A Zener diode is made with heavy doping so that breakdown happens at a low, accurately known voltage — the [[Zener voltage]] $V_Z$, anywhere from about 2.4 V to 200 V — and it is designed to work there all day without harm, as long as you keep within its [[power rating]].\n\n' +
        'Look at the reverse part of its I–V curve: once past the knee, the current can change from a few milliamps to tens of milliamps while the voltage changes by only a few tenths of a volt. That nearly vertical line is what makes the Zener a **voltage reference**. Its slope gives the **Zener impedance** $Z_Z = \\Delta V_Z / \\Delta I_Z$, typically a few ohms to a few tens of ohms.' },
      { type: 'sim', id: 'diode-iv-tracer', params: { type: 'zener', Vs: -8, R: 470 }, caption: 'The curve tracer from the diode lesson set to the 5.1 V Zener. Sweep the supply negative: in reverse the current stays tiny until about −5 V, then rises steeply while the voltage hardly moves.' },
      { type: 'table', head: ['Datasheet value', 'Symbol', 'Meaning'], rows: [
        ['Zener voltage', '$V_Z$', 'Breakdown voltage, measured at the test current $I_{ZT}$ (for example 5.1 V at 20 mA, tolerance ±5 %)'],
        ['Knee current', '$I_{ZK}$', 'Minimum reverse current for the diode to stay in regulation (often about 1 mA). Below it the voltage falls away.'],
        ['Maximum current', '$I_{ZM}$', 'Largest safe current, set by the power rating: $I_{ZM} = P_{Z(max)} / V_Z$'],
        ['Zener impedance', '$Z_Z$', 'Small-signal slope of the breakdown region; the smaller, the stiffer the voltage'],
        ['Power rating', '$P_{Z(max)}$', 'Common ratings are 0.5 W, 1 W and 5 W (derated at high temperature)'],
      ], caption: 'Zener diode ratings you will see on a datasheet.' },
      { type: 'reveal', title: 'Dig deeper: two ways to break down', md:
        'Below about 5 V the junction is so heavily doped that the depletion region is extremely thin and the electric field across it is enormous. Electrons can **tunnel** straight through from the valence band of the P side to the conduction band of the N side: the true *Zener effect*. Its breakdown voltage falls slightly as the diode warms up.\n\n' +
        'Above about 6 V the depletion region is wider and breakdown is by **avalanche**: carriers accelerated by the field knock more electrons free, which knock out more, and so on. Avalanche voltage rises with temperature.\n\n' +
        'Between 5 and 6 V the two effects are both present and their temperature changes nearly cancel, which is why 5.1 V to 6.2 V parts are the most stable. Both kinds are called “Zener diodes” in practice.' },

      { type: 'text', md:
        '## The Zener shunt regulator\n\n' +
        'The simplest voltage regulator is a resistor and a Zener. The resistor $R_S$ sits in series with the input; the Zener sits across the output, reverse-biased (cathode to +). Whatever the input does, the Zener sets the output to about $V_Z$, and $R_S$ drops the rest.\n\n' +
        'The trick is to think of the **current through $R_S$** as fixed by the input: it is $(V_{in} - V_Z)/R_S$. That current splits between the Zener and the load. If the load takes more, the Zener takes less; if the load is removed, the Zener takes all of it. As long as the Zener always gets at least its knee current, the output hardly moves.' },
      { type: 'figure', svg: regulatorSvg(), svgNarrow: regulatorSvg(true), caption: 'A Zener shunt regulator. The current through $R_S$ splits: $I_S = I_Z + I_L$. The Zener absorbs whatever the load does not use.' },
      { type: 'formula', tex: 'I_S = \\frac{V_{in} - V_Z}{R_S} \\qquad I_L = \\frac{V_Z}{R_L} \\qquad I_Z = I_S - I_L', caption: 'Currents in a working Zener regulator', where: [['I_S', 'current through the series resistor (A)'], ['V_{in}', 'unregulated input voltage (V)'], ['V_Z', 'Zener voltage = output voltage (V)'], ['R_S', 'series resistor (Ω)'], ['I_L', 'load current (A)'], ['I_Z', 'Zener current (A)']] },
      { type: 'sim', id: 'zener-regulator', caption: 'A Zener regulator on the bench. Change the input voltage and the load and watch where the current through $R_S$ goes. Make the load resistance small enough and the Zener current falls below its knee: the output collapses (“dropout”). Remove the load at high input and the Zener runs hot.' },
      { type: 'text', md:
        '### Designing one: two worst cases\n\n' +
        'Every Zener regulator design checks two opposite extremes:\n\n' +
        '1. **Lowest input, heaviest load** — the Zener gets the *least* current. $R_S$ must be small enough that even then the Zener still gets its minimum current $I_{Z(min)}$ (a little above $I_{ZK}$).\n' +
        '2. **Highest input, no load** — the Zener gets the *most* current, all of $I_S$. Its power $P_Z = V_Z I_Z$ must stay inside the rating.' },
      { type: 'formula', tex: 'R_{S(max)} = \\frac{V_{in(min)} - V_Z}{I_{L(max)} + I_{Z(min)}} \\qquad P_{Z(max)} = V_Z \\cdot \\frac{V_{in(max)} - V_Z}{R_S}', caption: 'The two design checks (second one with the load removed)', where: [['R_{S(max)}', 'largest series resistor that keeps the Zener in regulation (Ω); pick the next lower standard value'], ['V_{in(min)}, V_{in(max)}', 'lowest and highest input voltage (V)'], ['I_{L(max)}', 'largest load current (A)'], ['I_{Z(min)}', 'minimum Zener current, a little above the knee current (A)'], ['P_{Z(max)}', 'worst-case Zener dissipation (W)']] },
      { type: 'example', title: 'Design a 5.1 V regulator', problem: 'A 12 V supply that can vary ±10 % must give a steady 5.1 V to a circuit that draws anything from 0 to 25 mA. Use a 5.1 V Zener and allow at least 5 mA of Zener current. Choose $R_S$ and check the Zener and resistor power.', steps: [
        'Input range: $V_{in(min)} = 10.8$ V and $V_{in(max)} = 13.2$ V.',
        'Worst case 1 (low input, full load): $R_{S(max)} = \\frac{10.8 - 5.1}{25\\text{ mA} + 5\\text{ mA}} = \\frac{5.7\\text{ V}}{30\\text{ mA}} = 190\\ \\Omega$. Pick the next lower E12 value: **180 Ω**.',
        'Worst case 2 (high input, no load): $I_S = \\frac{13.2 - 5.1}{180} = 45$ mA, and all of it flows in the Zener.',
        'Zener power: $P_Z = 5.1 \\times 0.045 = 0.23$ W. A 0.5 W Zener has a comfortable margin; a 0.25 W part would be too close.',
        'Resistor power at high input: $P_R = (13.2 - 5.1)^2 / 180 = 0.36$ W, so use a 0.5 W (or 1 W) resistor, not a 0.25 W one.',
      ], answer: '$R_S$ = 180 Ω (0.5 W), 0.5 W Zener; worst-case Zener dissipation 0.23 W.' },
      { type: 'callout', kind: 'warning', title: 'The Zener runs hottest with no load', md: 'It is tempting to check the Zener only under normal load. But unplug the load and the Zener has to swallow the whole of $I_S$. That — at the highest input voltage — is the case that burns Zeners out.' },
      { type: 'check', question: { type: 'numeric', q: 'A 9.1 V Zener is fed from 15 V through 470 Ω and drives a 1 kΩ load. What is the Zener current?', answer: 3.45, unit: 'mA', tolerance: 0.03, calc: [{ expr: '(15-9.1)/470', label: '$I_S$', store: 'A' }, { expr: '9.1/1e3', label: '$I_L$' }, { expr: 'A-Ans', label: '$I_Z = I_S - I_L$' }], hint: 'Find $I_S$ from the voltage across $R_S$, then subtract the load current.', explain: '$I_S = (15 - 9.1)/470 = 12.55$ mA and $I_L = 9.1/1000 = 9.10$ mA, so $I_Z = 12.55 - 9.10 = 3.45$ mA — enough to stay above a typical 1 mA knee.' } },

      { type: 'text', md:
        '### How good is the regulation?\n\n' +
        'A real Zener has a little impedance, so the output does move slightly. Two numbers describe it:\n\n' +
        '* [[Line regulation]]: how much the output changes when the *input* changes.\n' +
        '* [[Load regulation]]: how much the output drops between no load and full load.' },
      { type: 'formula', tex: '\\text{line regulation} = \\frac{\\Delta V_{out}}{\\Delta V_{in}} \\times 100\\% \\qquad \\text{load regulation} = \\frac{V_{NL} - V_{FL}}{V_{FL}} \\times 100\\%', caption: 'Smaller is better for both', where: [['\\Delta V_{out}', 'change in output voltage (V)'], ['\\Delta V_{in}', 'change in input voltage that caused it (V)'], ['V_{NL}', 'output with no load (V)'], ['V_{FL}', 'output at full load (V)']] },
      { type: 'text', md:
        'For a quick estimate, the Zener and $R_S$ form a voltage divider for *changes*: $\\Delta V_{out} \\approx \\Delta V_{in} \\cdot Z_Z/(R_S + Z_Z)$. With $Z_Z = 7\\ \\Omega$ and $R_S = 220\\ \\Omega$, a 1 V change at the input moves the output only about 31 mV: a line regulation of about 3 %. Integrated regulator chips do much better, but the Zener circuit is cheap, simple and still used for references and low-current rails.' },
      { type: 'callout', kind: 'tip', title: 'Maximum load current', md: 'The Zener regulator can never deliver more than $I_S - I_{Z(min)}$ to the load. With 12 V in, 220 Ω and a 5.1 V Zener that is about $31 - 1 = 30$ mA. Ask for more and the output falls — try it in the bench sim by lowering $R_L$.' },

      { type: 'text', md:
        '## LEDs: recombination that makes light\n\n' +
        'In any forward-biased diode, electrons cross the junction and fall into holes: [[recombination]]. Each fall releases a fixed parcel of energy equal to the [[band gap]] $E_g$ of the material. In silicon the energy is shared out as vibrations of the crystal — heat. In *direct band gap* materials such as gallium arsenide, aluminum gallium indium phosphide and indium gallium nitride it comes out as a **photon** of light.\n\n' +
        'The color depends on the parcel size: a bigger band gap gives a more energetic photon, which means a shorter wavelength (toward blue). And because an electron has to be pushed up to that energy before it can fall, the [[knee voltage|forward voltage]] of an LED is roughly its band gap in volts: red LEDs drop about 2 V, blue and white ones about 3 V or more.' },
      { type: 'sim', id: 'led-inside', caption: 'Inside an LED. Electrons and holes are injected into the thin active layer where they recombine. Pick a material: in silicon the energy turns into heat; in the LED materials each recombination releases a photon whose color matches the band gap. Watch the forward voltage change with the material.' },
      { type: 'formula', tex: '\\lambda \\approx \\frac{1240}{E_g} \\qquad R = \\frac{V_S - n V_F}{I_F}', caption: 'Wavelength from band gap, and the series resistor for a string of n identical LEDs', where: [['\\lambda', 'wavelength of the light (nm)'], ['E_g', 'band gap of the LED material (eV)'], ['R', 'series resistor (Ω)'], ['V_S', 'supply voltage (V)'], ['n', 'number of LEDs in series'], ['V_F', 'forward voltage of one LED (V)'], ['I_F', 'chosen forward current (A)']] },
      { type: 'table', head: ['Color', 'Typical material', 'Wavelength', 'Typical $V_F$ at 20 mA'], rows: [
        ['Infrared', 'GaAs', '850–940 nm', '1.2–1.5 V'],
        ['Red', 'AlGaInP', '620–660 nm', '1.8–2.2 V'],
        ['Amber / yellow', 'AlGaInP', '585–600 nm', '2.0–2.2 V'],
        ['Green (bright)', 'InGaN', '515–530 nm', '2.8–3.4 V'],
        ['Blue', 'InGaN', '450–470 nm', '3.0–3.4 V'],
        ['White', 'blue InGaN + yellow phosphor', 'broad', '2.9–3.4 V'],
      ], caption: 'LED colors and forward voltages (typical figures; always check the datasheet).' },
      { type: 'example', title: 'Two LEDs in series from 9 V', problem: 'Two green LEDs ($V_F$ = 3.0 V each) are to run in series from a 9 V battery at about 15 mA. Find the series resistor and its power.', steps: [
        'Voltage left for the resistor: $9 - 2 \\times 3.0 = 3.0$ V.',
        '$R = 3.0\\text{ V} / 15\\text{ mA} = 200\\ \\Omega$. The nearest E12 values are 180 Ω and 220 Ω; choose **220 Ω** so the current is a little under the target.',
        'Actual current: $I = 3.0 / 220 = 13.6$ mA — barely dimmer, and kinder to a battery.',
        'Resistor power: $P = 3.0 \\times 0.0136 = 41$ mW, so a 0.25 W resistor is plenty.',
      ], answer: '220 Ω, about 13.6 mA, 41 mW in the resistor.' },
      { type: 'callout', kind: 'warning', title: 'LED rules', md: '* **Always limit the current.** An LED across a battery with no resistor will draw as much current as the battery can give, and fail.\n* **One resistor per parallel branch.** LEDs in parallel never share current evenly (tiny $V_F$ differences make a big current difference): give each its own resistor.\n* **Low reverse voltage.** Most LEDs are only rated for about 5 V in reverse. On AC, add a rectifier diode in series or a diode in inverse parallel.' },

      { type: 'text', md:
        '## Light in: photodiodes and optocouplers\n\n' +
        'Run the LED idea backward. A [[photodiode]] is a junction with a window, normally **reverse-biased**. Light absorbed in the depletion region creates electron–hole pairs, and the field there sweeps them apart at once: a reverse current flows that is proportional to the light falling on it. In the dark only a tiny *dark current* (the reverse [[leakage current]]) remains. Photodiodes are fast and linear, which is why they are used in light meters, optical fiber receivers and remote-control receivers. With no bias at all the same junction makes its own voltage: that is a solar cell.\n\n' +
        'Put an LED and a light sensor (usually a phototransistor) face to face inside one sealed package and you have an [[optocoupler]]. A signal goes across as light, but there is no electrical connection: the two sides can be thousands of volts apart. Optocouplers let a microcontroller switch a line-powered circuit safely, carry feedback across the isolation barrier in switch-mode power supplies, and break ground loops.\n\n' +
        '[Optoelectronics](#lesson-optoelectronics) takes light further: photon energies and LED colors, photoresistors and phototransistors, solar cells, the current transfer ratio of optocouplers, and optical fiber.' },
      { type: 'figure', svg: optoSvg(), caption: 'An optocoupler. The input current lights the LED; the light turns on the phototransistor. The output current is a fraction of the input current (the *current transfer ratio*, often 50–200 %), but nothing conducts across the barrier.' },

      { type: 'text', md:
        '## Schottky diodes: fast and low-drop\n\n' +
        'A [[Schottky diode]] replaces the P-type side with a **metal** contact on lightly doped N-type silicon. Current is carried by electrons only (majority carriers), so there is no stored charge of minority carriers to clear out when the diode turns off. Two useful results:\n\n' +
        '* **Low forward drop**, about 0.2–0.45 V instead of 0.7 V — less power wasted in a rectifier carrying amps.\n' +
        '* **Very fast switching**, nanoseconds or less, so it works in switch-mode power supplies at hundreds of kilohertz.\n\n' +
        'The price is a larger reverse leakage current and lower reverse voltage ratings (typically under 100 V). You will find Schottkys at the output of switching supplies, as reverse-polarity protection, and as bypass diodes in solar panels.' },
      { type: 'compare', items: [
        { title: 'Silicon PN rectifier (e.g. 1N4007)', md: '* $V_F$ ≈ 0.7–1.0 V\n* Slow to turn off (stored charge)\n* Very low leakage\n* Reverse ratings up to 1000 V and more\n* Best for: 60 Hz (or 50 Hz) power-line rectifiers' },
        { title: 'Schottky (e.g. 1N5819)', md: '* $V_F$ ≈ 0.2–0.45 V\n* Practically no turn-off delay\n* Higher leakage, rises fast with temperature\n* Reverse ratings usually 20–100 V\n* Best for: switching supplies, low-voltage power paths' },
      ] },
      { type: 'check', question: { type: 'mcq', q: 'A 5 V, 3 A switch-mode supply runs at 200 kHz. Why is a Schottky diode the usual choice for its output rectifier?', choices: [
        'Its low forward drop wastes less power and it turns off fast enough for 200 kHz',
        'It can block a much higher reverse voltage than a silicon diode',
        'It has lower leakage current than a silicon diode',
        'It regulates the output voltage like a Zener',
      ], answer: 0, explain: 'At 3 A, dropping 0.4 V instead of 0.8 V saves 1.2 W. And because a Schottky stores no minority charge, it switches off in nanoseconds, so it does not waste energy at every turn-off at 200 kHz. Its reverse rating and leakage are actually *worse* than a silicon diode’s.' } },

      { type: 'text', md:
        '## Varactors: a capacitor you tune with a voltage\n\n' +
        'The [[depletion region]] of a reverse-biased junction is an insulating layer between two conducting regions — a capacitor. Increase the reverse voltage and the depletion region widens, so the “plates” move apart and the capacitance **falls**. A [[varactor]] (varicap) diode is made to exaggerate this: a few picofarads to a few tens of picofarads, varying by a factor of 3–10 over its voltage range.\n\n' +
        'Put a varactor in an LC tuned circuit and the resonant frequency $f = 1/(2\\pi\\sqrt{LC})$ follows a control voltage. That is how radios and TVs tune electronically, and how voltage-controlled oscillators in phase-locked loops are steered. A varactor must always stay reverse-biased.' },
      { type: 'text', md:
        '## Laser diodes and TVS diodes\n\n' +
        '**Laser diodes** are LEDs with polished, mirror-like ends that form an optical cavity. Above a *threshold current*, photons trigger the release of more identical photons (stimulated emission) and the light comes out as a narrow, single-color, coherent beam. They read optical discs, drive fiber-optic links and sit in laser pointers and barcode scanners. They need tight current control: a little too much current destroys the facet.\n\n' +
        'A **[[TVS diode]]** (transient voltage suppressor) is an avalanche diode built with a large junction to absorb a big surge for a very short time — hundreds of watts to kilowatts for microseconds to milliseconds. It sits across a supply input or data line and does nothing until a spike (static discharge, a lightning-induced surge, an [[inductive kick]]) pushes the voltage past its breakdown, then clamps it. Bidirectional TVS diodes protect lines that swing both ways.' },
      { type: 'callout', kind: 'safety', title: 'Light can hurt', md: 'Never look into a laser diode, even a “low power” one: the beam is focused by your eye onto a tiny spot of the retina. Treat bright white, blue and ultraviolet LEDs with the same respect — do not stare into them at close range.' },
      { type: 'table', head: ['Diode', 'Operated in', 'Key property', 'Typical use'], rows: [
        ['Zener', 'reverse breakdown', 'nearly constant $V_Z$', 'voltage reference, simple regulator'],
        ['LED', 'forward', 'emits light, $V_F$ ≈ 1.8–3.4 V', 'indicators, lighting, displays'],
        ['Photodiode', 'reverse (or zero bias)', 'current ∝ light', 'light sensors, fiber receivers, solar cells'],
        ['Schottky', 'forward', 'low $V_F$, very fast', 'switching supplies, polarity protection'],
        ['Varactor', 'reverse', 'C falls as $V_R$ rises', 'electronic tuning, VCOs'],
        ['Laser diode', 'forward, above threshold', 'coherent narrow beam', 'optical drives, fiber links'],
        ['TVS', 'reverse (clamping)', 'absorbs short surges', 'protecting inputs and data lines'],
      ], caption: 'The special-purpose diodes at a glance.' },
      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'zener-regulator', height: 400 }, title: 'A Zener regulator to test',
        caption: 'Change the supply between 9 V and 15 V and the output hardly moves. Then make the load much smaller, such as 100 Ω, and watch regulation fail when the Zener runs out of current.' },
      { type: 'keypoints', items: [
        'A Zener diode works in reverse breakdown, where its voltage stays close to $V_Z$ over a wide range of current.',
        'In a shunt regulator, $I_S = (V_{in} - V_Z)/R_S$ splits into $I_Z + I_L$. Size $R_S$ at minimum input and maximum load; check Zener power at maximum input with no load.',
        'Line regulation = $\\Delta V_{out}/\\Delta V_{in}$; load regulation = $(V_{NL} - V_{FL})/V_{FL}$. The output collapses if the Zener current drops below the knee.',
        'An LED emits light because recombination energy (the band gap) leaves as a photon; $\\lambda \\approx 1240/E_g$. Its forward voltage rises with the band gap, from about 2 V (red) to 3 V+ (blue/white). Always limit its current with $R = (V_S - nV_F)/I_F$.',
        'Photodiodes (reverse-biased) turn light into current; optocouplers send a signal across an isolation barrier as light.',
        'Schottky diodes have low $V_F$ and switch very fast; varactors are voltage-controlled capacitors; laser diodes emit a coherent beam; TVS diodes clamp short surges.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'How is a Zener diode connected in a shunt regulator?', choices: [
        'Across the output, reverse-biased (cathode to the positive side)',
        'Across the output, forward-biased (anode to the positive side)',
        'In series with the load, reverse-biased',
        'In series with the load, forward-biased',
      ], answer: 0, explain: 'The Zener sits in parallel with the load and must be in reverse breakdown to hold $V_Z$, so its cathode goes to the positive output. Forward-biased it would only hold about 0.7 V.' },
      { type: 'numeric', q: 'A 6.2 V Zener regulator runs from 18 V through a 560 Ω resistor. With the load disconnected, how much power does the Zener dissipate?', answer: 0.131, unit: 'W', tolerance: 0.03, calc: [{ expr: '(18-6.2)/560', label: '$I_S$' }, { expr: '6.2*Ans', label: '$P_Z$' }], explain: 'With no load all of $I_S$ flows in the Zener: $I_S = (18 - 6.2)/560 = 21.1$ mA, so $P_Z = 6.2 \\times 0.0211 = 0.131$ W.' },
      { type: 'multi', q: 'Which changes **increase** the power dissipated in the Zener of a shunt regulator? (Select all.)', choices: [
        'Raising the input voltage',
        'Disconnecting the load',
        'Using a smaller series resistor',
        'Increasing the load current',
        'Using a larger series resistor',
      ], answer: [0, 1, 2], explain: 'A higher input or a smaller $R_S$ raises $I_S$; removing the load sends all of $I_S$ through the Zener. Increasing the load current or using a larger $R_S$ leaves *less* current for the Zener.' },
      { type: 'tf', q: 'A Schottky diode has a higher forward voltage than an ordinary silicon PN diode, but blocks higher reverse voltages.', answer: false, explain: 'It is the other way around: a Schottky drops only about 0.2–0.45 V forward, but its reverse voltage rating is usually lower (and its leakage higher) than a silicon PN diode’s.' },
      { type: 'mcq', q: 'Why does an ordinary silicon diode not glow when it conducts?', choices: [
        'Silicon has an indirect band gap, so the recombination energy mostly becomes heat',
        'Silicon diodes have no recombination',
        'Its forward current is too small',
        'Silicon emits only ultraviolet light',
      ], answer: 0, explain: 'Electrons and holes do recombine in silicon, but because its band gap is *indirect* the energy is given to the crystal as vibrations (heat) rather than as a photon. LEDs use direct-gap compounds such as GaAs and InGaN.' },
      { type: 'numeric', q: 'A red LED ($V_F$ = 2.0 V) is to be driven at 10 mA from a 5 V logic output. What series resistance is needed (before rounding to a standard value)?', answer: 300, unit: 'Ω', tolerance: 0.02, calc: '(5-2)/10e-3', explain: '$R = (5 - 2.0)/0.010 = 300\\ \\Omega$. In practice choose 330 Ω (about 9 mA) or 270 Ω (about 11 mA).' },
      { type: 'match', q: 'Match each diode to the job it is best at.', pairs: [
        ['Varactor', 'Tuning an oscillator with a voltage'],
        ['Photodiode', 'Measuring light level'],
        ['TVS diode', 'Clamping a static discharge spike'],
        ['Schottky diode', 'Low-loss rectifier in a 200 kHz supply'],
        ['Zener diode', 'Simple voltage reference'],
      ], explain: 'Each is a PN (or metal–semiconductor) junction optimized for one property: capacitance (varactor), light sensitivity (photodiode), surge energy (TVS), speed and low drop (Schottky), sharp breakdown (Zener).' },
      { type: 'order', q: 'Put the steps of designing a Zener shunt regulator in order.', items: [
        'Find the input range and the maximum load current',
        'Choose $V_Z$ and a minimum Zener current',
        'Calculate $R_S$ at minimum input and maximum load, and round down to a standard value',
        'Work out the worst-case Zener and resistor power at maximum input with no load',
        'Choose Zener and resistor power ratings comfortably above those figures',
      ], explain: 'You need the conditions first, then the Zener, then $R_S$ from the low-input/full-load case. Only once $R_S$ is fixed can you work out the worst-case dissipations, and only then pick the power ratings.' },
      { type: 'text', q: 'What is the name of the small reverse current that flows through a photodiode when no light falls on it? (two words)', answer: ['dark current', 'dark-current'], explain: 'The **dark current** is the photodiode’s reverse leakage current. It sets the smallest light level the diode can detect, and it roughly doubles for every 10 °C rise in temperature.' },
      { type: 'gen', exercise: 'zener-series-resistor' },
    ],
  });
})();
