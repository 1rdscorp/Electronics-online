/* Lesson: Heat, thermal resistance and heat sinks (Analog → Practical electronics, Stage 8). */
(function () {
  'use strict';
  const S = EL.powerKit.svg;
  const MUTED = 'var(--c-muted)';
  const ACC = 'var(--c-analog)';
  const HOT = 'var(--c-bad)';
  const BG = 'var(--c-sim-bg)';

  // A TO-220 part on a finned heat sink, seen from the side, with the temperatures along the way.
  function stackSvg() {
    let b = '';
    // fins and base
    for (let x = 104; x <= 364; x += 26) b += S.rect(x, 116, 12, 92, { fill: 'var(--c-metal)', color: 'var(--c-wire)', w: 1.2 });
    b += S.rect(96, 98, 290, 20, { fill: 'var(--c-metal)', color: 'var(--c-wire)', w: 1.4 });
    // interface layer, tab, body and die
    b += S.rect(132, 93, 218, 5, { fill: ACC, opacity: 0.55 });
    b += S.rect(132, 80, 218, 13, { fill: 'var(--c-copper)', color: 'var(--c-wire)', w: 1.2 });
    b += S.rect(152, 40, 178, 40, { fill: 'var(--c-ink)', opacity: 0.82, r: 3 });
    b += S.rect(216, 68, 50, 12, { fill: HOT });
    b += S.circ(155, 86, 3, { w: 1.2 });
    // leads
    [190, 241, 292].forEach((x) => (b += S.L(x, 40, x, 14, { w: 2.4 })));
    // heat leaving the fins
    [118, 196, 274, 352].forEach((x) => (b += S.heat(x + 6, 214, x + 6, 244, { w: 1.8 })));
    // labels with leader lines
    const lab = (x, y, tx, ty, txt, sub) => S.L(x, y, tx - 6, ty - 4, { color: MUTED, w: 1.2 }) + S.t(tx, ty, txt, { size: 12.5, anchor: 'start' }) + (sub ? S.t(tx, ty + 15, sub, { size: 11, anchor: 'start', color: MUTED, weight: 500 }) : '');
    b += lab(266, 74, 420, 34, 'junction (the silicon die)', 'temperature T_{J}');
    b += lab(350, 86, 420, 82, 'case (metal tab)', 'temperature T_{C}');
    b += lab(350, 95, 420, 124, 'interface: grease, pad or washer', '');
    b += lab(386, 108, 420, 158, 'heat sink', 'temperature T_{S}');
    b += S.t(420, 226, 'ambient air', { size: 12.5, anchor: 'start' }) + S.t(420, 241, 'temperature T_{A}', { size: 11, anchor: 'start', color: MUTED, weight: 500 });
    return S.svg(620, 256, b, 'Side view of a TO-220 power device bolted to a finned heat sink: the silicon die inside the plastic body, the metal tab (case), a thin layer of interface material, the heat sink base and fins, and heat flowing from the fins into the ambient air');
  }

  // The thermal circuit: a heat "current" P through three thermal resistances to ambient.
  function circuitSvg() {
    let b = '';
    const y = 62, yR = 168;
    const xs = 64, xJ = 132, xC = 262, xS = 392, xA = 522;
    // heat source: a current source pushing P up into the junction node
    b += S.circ(xs, 116, 19, { fill: BG }) + S.arrow(xs, 128, xs, 102, { color: 'var(--c-ink)', w: 2, head: 7 });
    b += S.t(xs - 28, 121, 'P', { size: 15, anchor: 'end', color: HOT });
    b += S.W([[xs, 97], [xs, y], [xJ, y]]) + S.W([[xs, 135], [xs, yR]]);
    b += S.res(xJ, y, xC, y, { color: ACC }) + S.res(xC, y, xS, y, { color: ACC }) + S.res(xS, y, xA, y, { color: ACC });
    b += S.W([[xA, y], [xA, yR]]);
    b += S.L(xs - 14, yR, xA + 26, yR, { w: 3 });
    [[xJ, 'T_{J}'], [xC, 'T_{C}'], [xS, 'T_{S}']].forEach(([x, t]) => (b += S.dot(x, y, 4.2) + S.t(x, y - 14, t, { size: 13.5 })));
    [[xJ, xC, 'θ_{JC}', 'junction → case'], [xC, xS, 'θ_{CS}', 'case → sink'], [xS, xA, 'θ_{SA}', 'sink → air']].forEach(([a, c, t, s]) => {
      b += S.t((a + c) / 2, y + 30, t, { size: 13.5, color: ACC }) + S.t((a + c) / 2, y + 47, s, { size: 11, color: MUTED, weight: 500 });
    });
    b += S.arrow(150, 22, 500, 22, { color: HOT, w: 2 }) + S.t(325, 15, 'heat flow P (W)', { size: 12, color: HOT });
    b += S.t(xA + 26, yR + 20, 'ambient air at T_{A}', { size: 12.5, anchor: 'end' });
    return S.svg(580, 200, b, 'Thermal circuit: the dissipated power P drawn as a current source feeding the junction node; three thermal resistances θJC, θCS and θSA in series carry it to the ambient rail at temperature TA, with node temperatures TJ, TC and TS');
  }

  // Power derating curve of a 50 W transistor (rated at a case temperature of 25 °C, T_J(max) = 150 °C).
  function deratingSvg() {
    const x0 = 70, x1 = 520, y0 = 196, y1 = 30;
    const X = (t) => x0 + (t / 175) * (x1 - x0);
    const Y = (p) => y0 - (p / 60) * (y0 - y1);
    let b = '';
    for (let t = 0; t <= 175; t += 25) b += S.L(X(t), y0, X(t), y1, { color: 'var(--c-grid)', w: 1 }) + S.t(X(t), y0 + 18, String(t), { size: 11.5, weight: 500, color: MUTED });
    for (let p = 0; p <= 60; p += 10) b += S.L(x0, Y(p), x1, Y(p), { color: 'var(--c-grid)', w: 1 }) + S.t(x0 - 8, Y(p) + 4, String(p), { size: 11.5, anchor: 'end', weight: 500, color: MUTED });
    b += S.L(x0, y0, x1, y0, { color: 'var(--c-ink)', w: 1.6 }) + S.L(x0, y0, x0, y1, { color: 'var(--c-ink)', w: 1.6 });
    b += S.t((x0 + x1) / 2, y0 + 38, 'case temperature T_{C} (°C)', { size: 12.5 });
    b += '<g transform="translate(22 ' + (y0 + y1) / 2 + ') rotate(-90)">' + S.t(0, 0, 'allowed dissipation (W)', { size: 12.5 }) + '</g>';
    b += S.W([[X(0), Y(50)], [X(25), Y(50)], [X(150), Y(0)]], { color: ACC, w: 3 });
    b += S.L(X(100), y0, X(100), Y(20), { color: MUTED, w: 1.4, dash: '4 4' }) + S.L(x0, Y(20), X(100), Y(20), { color: MUTED, w: 1.4, dash: '4 4' }) + S.dot(X(100), Y(20), 4.5, HOT);
    b += S.t(X(100) + 10, Y(20) - 8, '20 W at 100 °C', { size: 12, anchor: 'start', color: HOT });
    b += S.t(X(92), Y(44), 'slope = −1/θ_{JC} = −0.4 W/°C', { size: 12, anchor: 'start', color: ACC });
    b += S.t(X(150) + 4, Y(0) - 10, 'T_{J(max)}', { size: 11.5, anchor: 'start', color: MUTED });
    return S.svg(560, 250, b, 'Power derating curve: a transistor rated 50 W keeps that rating up to a case temperature of 25 °C, then the allowed power falls in a straight line to zero at 150 °C; at 100 °C only 20 W is allowed');
  }

  EL.lesson({
    id: 'thermal-design',
    subcategory: 'practical',
    title: 'Heat, thermal resistance and heat sinks',
    summary: 'Treat heat like current and temperature like voltage: thermal resistances in series give the junction temperature, which tells you whether a part needs a heat sink, which one, and when it is time to switch to a more efficient circuit.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Draw the thermal circuit of a power device and calculate its junction temperature from the power and the thermal resistances',
      'Choose a heat sink by working back from the maximum junction temperature to the largest allowed $\\theta_{SA}$',
      'Read a power derating curve and explain thermal time constants',
      'Use PCB copper, interface materials and airflow sensibly, and recognize when a linear design wastes too much power',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 2, Theory (2.7 Heat and Power, 2.8 Thermal Heat Conduction and Thermal Resistance, 2.8.1 Importance of Heat Production)' },
      { book: 'scherz', where: 'Chapter 7, Hands-on Electronics (7.2.6 Special Pieces of Hardware Used in Circuit Construction, 7.2.9 Enclosing the Circuit)' },
      { book: 'scherz', where: 'Chapter 11, Voltage Regulators and Power Supplies (11.1.3 Regulator Specifications)' },
      { book: 'terrell', where: 'Appendix 10, Thermal Calculations for Transistors' },
      { book: 'floyd', where: 'Chapter 15, Diodes and Applications (15–5 Power Supplies: IC regulators and heat sinking)' },
    ],
    tags: ['heat sink', 'thermal resistance', 'junction temperature', 'derating', 'thermal interface material', 'thermal time constant', 'linear regulator', 'power dissipation'],
    blocks: [
      { type: 'text', md:
        'Every part that carries current and drops voltage turns power into heat: $P = VI$ watts, every second, for as long as it runs. A [[linear regulator]] dropping 7 V at 1 A makes 7 W of heat — as much as a night-light bulb, which is too hot to hold. That heat has to get out of a speck of silicon a few millimeters across, and on its way it meets resistance. If it cannot escape fast enough, the silicon gets hotter until it fails.\n\n' +
        'The good news is that heat flow behaves almost exactly like current in a circuit. Power is the current, temperature difference is the voltage, and every layer the heat crosses has a **thermal resistance** in degrees per watt. Once you see it that way, choosing a [[heat sink]] is an Ohm’s-law problem.' },
      { type: 'figure', svg: stackSvg(), caption: 'Where the heat goes. It is made in the silicon die (the junction), crosses into the metal tab (the case), through a thin interface layer into the heat sink, and finally from the fins into the air. Each crossing needs a temperature difference to push the heat along.' },

      { type: 'text', md: '## The thermal circuit' },
      { type: 'text', md:
        'A [[thermal resistance]] θ (theta) says how many degrees of temperature difference it takes to push one watt through a layer: 2 °C/W means a 10 W flow needs a 20 °C difference. Layers in series add, just like resistors. The hottest point is the junction, and its temperature is what the datasheet limits — typically $T_{J(max)}$ = 150 °C for silicon power parts, 125 °C for many ICs.' },
      { type: 'figure', svg: circuitSvg(), caption: 'The same path as a circuit. The heat source is a current source of P watts; the bottom rail sits at the air temperature. Every node temperature is the rail temperature plus P times the thermal resistance between it and the rail.' },
      { type: 'formula', tex: 'T_J = T_A + P\\,(\\theta_{JC} + \\theta_{CS} + \\theta_{SA}) = T_A + P\\,\\theta_{JA}', caption: 'Junction temperature: thermal “Ohm’s law”', where: [
        ['T_J', 'junction temperature (°C)'],
        ['T_A', 'ambient temperature: the air around the heat sink, inside the box if it is enclosed (°C)'],
        ['P', 'power dissipated in the part (W)'],
        ['\\theta_{JC}', 'junction-to-case thermal resistance, fixed by the part and its package (°C/W)'],
        ['\\theta_{CS}', 'case-to-sink thermal resistance of the interface: grease, pad or washer (°C/W)'],
        ['\\theta_{SA}', 'sink-to-ambient thermal resistance of the heat sink (°C/W)'],
        ['\\theta_{JA}', 'total junction-to-ambient thermal resistance (°C/W)'],
      ] },
      { type: 'table', head: ['Electrical circuit', 'Thermal circuit'], rows: [
        ['Current $I$ (A)', 'Heat flow $P$ (W)'],
        ['Voltage difference $V$ (V)', 'Temperature difference $\\Delta T$ (°C)'],
        ['Resistance $R = V/I$ (Ω)', 'Thermal resistance $\\theta = \\Delta T/P$ (°C/W)'],
        ['Resistors in series add', 'Layers in series add: $\\theta_{JA} = \\theta_{JC} + \\theta_{CS} + \\theta_{SA}$'],
        ['Ground (0 V)', 'Ambient air at $T_A$'],
        ['Capacitance $C$ (F), time constant $RC$', 'Heat capacity $C_{th}$ (J/°C), time constant $\\theta C_{th}$'],
      ], caption: 'The analogy that makes thermal design easy.' },
      { type: 'sim', id: 'thermal-circuit', caption: 'The thermal circuit of a power transistor dissipating P watts. Choose the heat sink, the interface material and the air temperature, and add a fan. The bars show each temperature climbing toward its steady value; the junction must stay below 150 °C. The default 15 W with a small heat sink is too hot: find two different fixes.' },
      { type: 'text', md:
        'Where do the numbers come from? $\\theta_{JC}$ is on the part’s datasheet; you cannot change it. Datasheets also give $\\theta_{JA}$ for the part alone in still air (or on a stated area of PCB copper); use it when there is no heat sink. $\\theta_{CS}$ depends on how the part is mounted, and $\\theta_{SA}$ comes from the heat-sink maker’s catalog — usually quoted for natural convection with the fins vertical. The values below are typical; always use the real datasheet figures for a design.' },
      { type: 'table', head: ['Item', 'Typical thermal resistance'], rows: [
        ['Small plastic part (TO-92, SOT-23), no heat sink', '$\\theta_{JA}$ ≈ 150–350 °C/W'],
        ['TO-220 part, no heat sink, still air', '$\\theta_{JA}$ ≈ 50–70 °C/W'],
        ['TO-220 or TO-247 power part, junction to case', '$\\theta_{JC}$ ≈ 0.5–5 °C/W'],
        ['Bare metal-to-metal contact, no grease', '$\\theta_{CS}$ ≈ 1–1.5 °C/W'],
        ['Thin layer of thermal grease', '$\\theta_{CS}$ ≈ 0.2–0.5 °C/W'],
        ['Insulating pad or mica washer (with grease)', '$\\theta_{CS}$ ≈ 0.4–2 °C/W'],
        ['Clip-on or small stamped heat sink', '$\\theta_{SA}$ ≈ 15–30 °C/W'],
        ['Medium finned extrusion (palm-sized)', '$\\theta_{SA}$ ≈ 3–10 °C/W'],
        ['Large finned extrusion', '$\\theta_{SA}$ ≈ 0.5–3 °C/W; a fan can halve it'],
      ], caption: 'Rough sizes, to build intuition. Real values depend on the exact product, its orientation and the airflow.' },

      { type: 'example', title: 'Does a regulator need a heat sink?', problem: 'A regulator in a TO-220 package has $\\theta_{JA}$ = 62.5 °C/W with no heat sink and must keep its junction below 125 °C. The air inside the box can reach 40 °C. (a) What is the most power it can dissipate without a heat sink? (b) Is a 9 V → 5 V regulator safe at 0.25 A? At 0.5 A?', steps: [
        'Allowed temperature rise: $125 - 40 = 85$ °C.',
        'Largest power: $P_{max} = 85/62.5$ = **1.36 W**.',
        'At 0.25 A: $P = (9 - 5) \\times 0.25 = 1.0$ W, so $T_J = 40 + 1.0 \\times 62.5 = 102.5$ °C. Below the limit, but only 22 °C of margin.',
        'At 0.5 A: $P$ = 2.0 W and $T_J = 40 + 2.0 \\times 62.5 = 165$ °C. Far too hot: the regulator would go into thermal shutdown (or fail, for a part without it). A heat sink is needed.',
      ], answer: '1.36 W without a heat sink: fine at 0.25 A (about 103 °C), too hot at 0.5 A (about 165 °C)' },

      { type: 'text', md: '## Choosing a heat sink' },
      { type: 'text', md:
        'Work backward. Decide the highest junction temperature you will accept — leave a margin below $T_{J(max)}$, because parts that run cooler last longer — and the highest ambient temperature the equipment will see. The difference divided by the power is the total thermal resistance you can afford. Subtract the parts you cannot change ($\\theta_{JC}$) and the interface ($\\theta_{CS}$); what is left is the largest $\\theta_{SA}$ the heat sink may have. Pick a heat sink with a **smaller** value.' },
      { type: 'formula', tex: '\\theta_{SA} \\le \\frac{T_{J} - T_{A(max)}}{P} - \\theta_{JC} - \\theta_{CS}', caption: 'The largest heat-sink thermal resistance you can use', where: [
        ['T_{J}', 'the highest junction temperature you will accept, below $T_{J(max)}$ (°C)'],
        ['T_{A(max)}', 'the hottest the surrounding air will get (°C)'],
        ['P', 'worst-case power dissipation (W)'],
        ['\\theta_{JC}, \\theta_{CS}', 'junction-to-case and case-to-sink thermal resistances (°C/W)'],
      ] },
      { type: 'example', title: 'A heat sink for a 1 A linear regulator', problem: 'A linear regulator makes 5 V at 1 A from a 12 V input, and its own quiescent current is 5 mA. The datasheet gives $\\theta_{JC}$ = 5 °C/W. It is mounted with thermal grease ($\\theta_{CS}$ ≈ 0.5 °C/W), the air can reach 45 °C, and you want the junction no hotter than 110 °C. What heat sink do you need?', steps: [
        'Power: $P = (V_{in} - V_{out})I_{out} + V_{in}I_Q = (12 - 5) \\times 1 + 12 \\times 0.005 = 7.06$ W. The quiescent part is small but free to include.',
        'Total allowed: $(110 - 45)/7.06 = 9.21$ °C/W.',
        'Subtract the fixed parts: $\\theta_{SA} \\le 9.21 - 5 - 0.5 = 3.71$ °C/W.',
        'Choose a heat sink rated **3 °C/W or less**. Check: $T_J = 45 + 7.06 \\times (5 + 0.5 + 3) = 105$ °C. ✓',
      ], answer: 'A heat sink with $\\theta_{SA}$ below about 3.7 °C/W; a 3 °C/W part gives $T_J$ ≈ 105 °C' },
      { type: 'keys', calc: [{ expr: '(12-5)*1+12*0.005', label: 'Power $P$', store: 'A', unit: 'W' }, { expr: '(110-45)/A-5-0.5', label: 'Largest $\\theta_{SA}$' }], unit: '°C/W', title: 'Largest heat-sink rating for the 1 A regulator', caption: 'Store the power in memory A, then work back from the temperature budget.' },
      { type: 'check', question: { type: 'numeric', q: 'A MOSFET dissipates 3 W. It has $\\theta_{JC}$ = 1.2 °C/W, sits on a 6 °C/W heat sink through a pad of 0.5 °C/W, and the air is at 35 °C. What is its junction temperature?', answer: 58.1, unit: '°C', tolerance: 0.01, calc: '35+3*(1.2+0.5+6)', hint: 'Add the three thermal resistances, multiply by the power, add the ambient temperature.', explain: '$\\theta_{JA} = 1.2 + 0.5 + 6 = 7.7$ °C/W, so $T_J = 35 + 3 \\times 7.7 = 58.1$ °C — a comfortable margin.' } },
      { type: 'sim', id: 'regulator-heatsink-bench', caption: 'A 5 V linear regulator on the bench. Set the input voltage, the load current and the air temperature, then pick a heat sink and interface. The readouts give the power, the steady junction temperature and the largest $\\theta_{SA}$ that keeps the junction at or below 125 °C. Starve it of cooling and it hits its 160 °C thermal shutdown and cycles on and off.' },
      { type: 'callout', kind: 'safety', title: 'Hot and possibly energized', md:
        '- Heat sinks and the tabs of power parts often run at 60–100 °C, hot enough to burn. Let them cool before touching.\n- The metal tab of most power devices is connected to one of its terminals (the drain, collector or output). A heat sink bolted straight onto it is at that voltage. Use an insulating pad or washer and an insulating shoulder washer under the screw when the sink is shared or touchable, and check the isolation with a meter before power-up.\n- In line-powered equipment a heat sink can be at a dangerous voltage. Do not work on line-powered equipment unless you are trained and it is isolated from the AC line.' },

      { type: 'text', md: '## Interface materials and mounting' },
      { type: 'text', md:
        'Two flat metal faces pressed together touch only at their high points; the gaps hold air, which conducts heat poorly. A [[thermal interface material]] fills those gaps. A thin smear of thermal grease (just enough to cover, squeezed out to a film) cuts $\\theta_{CS}$ by a factor of two or three. Where the tab must be insulated, use a silicone pad, or a mica or polyimide washer with grease on both sides. More grease is not better: a thick layer adds resistance instead of removing it.\n\n' +
        'The heat sink only reaches its catalog rating if air can move past it. Mount it with the fins vertical so warm air rises out between them, leave space above and below, and keep it away from other hot parts. In a closed box the “ambient” is the air inside, which may be 15–25 °C warmer than the room — this trips up many designs. Above roughly 10 W in a small box, plan for ventilation slots or a fan.' },
      { type: 'steps', title: 'Mounting a TO-220 part on a heat sink', items: [
        { title: 'Prepare', md: 'Check the hole positions, remove burrs from the heat-sink hole, and wipe both faces clean.' },
        { title: 'Interface', md: 'Spread a very thin film of grease, or place the insulating pad (with grease if it is mica).' },
        { title: 'Fix', md: 'Use the screw, an insulating shoulder washer if the tab must be isolated, and a flat washer. Tighten firmly but not so hard that the tab bends.' },
        { title: 'Check', md: 'Measure the resistance between tab and heat sink if they should be insulated, then run the circuit at full load and check the temperature with a thermometer or thermocouple after it has settled.' },
      ] },

      { type: 'text', md: '## Derating and reliability' },
      { type: 'text', md:
        'A power transistor sold as “50 W” can only dissipate that much if its case is held at 25 °C — which would need an infinite heat sink. Datasheets show this with a **[[derating]] curve**: full power up to 25 °C, then a straight line down to zero at $T_{J(max)}$. The slope is $1/\\theta_{JC}$, the “derating factor” in W/°C. Resistors, capacitors and fuses have derating curves too: a resistor’s power rating typically holds only up to about 70 °C of ambient.' },
      { type: 'figure', svg: deratingSvg(), caption: 'Derating curve of a 50 W transistor with $T_{J(max)}$ = 150 °C. Its $\\theta_{JC}$ is $(150 - 25)/50 = 2.5$ °C/W. With the case at 100 °C it may dissipate only $(150 - 100)/2.5 = 20$ W.' },
      { type: 'formula', tex: 'P_{max}(T_C) = \\frac{T_{J(max)} - T_C}{\\theta_{JC}}', caption: 'Allowed power at a given case temperature (above 25 °C)', where: [
        ['P_{max}', 'largest allowed dissipation (W)'],
        ['T_{J(max)}', 'maximum junction temperature from the datasheet (°C)'],
        ['T_C', 'case temperature (°C)'],
        ['\\theta_{JC}', 'junction-to-case thermal resistance (°C/W)'],
      ] },
      { type: 'callout', kind: 'tip', title: 'Leave margin', md: 'Heat ages parts. A common rule of thumb for electrolytic capacitors — and roughly for many semiconductors — is that life halves for every 10 °C rise. Designers therefore rate parts for two or three times the power they expect, and aim for junctions well below the absolute maximum.' },

      { type: 'text', md: '## Heat takes time: thermal capacitance' },
      { type: 'text', md:
        'A heat sink does not reach its final temperature at once. Its mass has a **heat capacity** $C_{th}$ (joules per °C) that must be filled first, just as a capacitor must charge through a resistor. The temperature rises along the familiar exponential with a [[thermal time constant]] $\\tau = \\theta C_{th}$, and settles after about five time constants.' },
      { type: 'formula', tex: '\\tau = \\theta\\,C_{th} \\qquad C_{th} = m\\,c', caption: 'Thermal time constant', where: [
        ['\\tau', 'thermal time constant (s)'],
        ['\\theta', 'thermal resistance the heat must cross to escape (°C/W)'],
        ['C_{th}', 'heat capacity of the mass being warmed (J/°C)'],
        ['m', 'mass (g)'],
        ['c', 'specific heat: about 0.9 J/(g·°C) for aluminum, 0.39 for copper'],
      ] },
      { type: 'text', md:
        'A 100 g aluminum heat sink holds $100 \\times 0.9 = 90$ J/°C. On a 2.5 °C/W rating its time constant is $2.5 \\times 90 = 225$ s, so it takes nearly 20 minutes to settle. Two lessons follow. First, **measure temperatures only after things have settled** — a heat sink that feels fine after one minute may be far too hot after twenty. Second, short bursts of power are much easier than steady power: the sink’s mass soaks them up. The junction itself has very little mass, though (a time constant of milliseconds), so a single long pulse can still overheat the die before any heat reaches the sink. Datasheets give a *transient thermal impedance* curve for exactly this case.' },
      { type: 'check', question: { type: 'mcq', q: 'A heat sink has $\\theta_{SA}$ = 4 °C/W and a heat capacity of 150 J/°C. You switch on a steady 10 W load. Roughly when is it sensible to read its final temperature?', choices: ['After about 50 minutes (five time constants of 10 minutes)', 'After about 1 minute', 'Immediately: thermal resistance sets the temperature at once', 'After about 4 seconds'], answer: 0, explain: '$\\tau = 4 \\times 150 = 600$ s = 10 minutes, and the rise is complete after about 5τ ≈ 50 minutes. After one time constant it has reached only 63 % of its final 40 °C rise.' } },

      { type: 'text', md: '## PCB copper as a heat sink' },
      { type: 'text', md:
        'Surface-mount power parts (SOT-223, DPAK, D²PAK, QFN with an exposed pad) are designed to dump their heat into the board. Their datasheets quote $\\theta_{JA}$ “on a minimum pad” and “on 1 square inch (6.5 cm²) of copper”, and the difference is large — often a factor of two. Practical habits: make the copper area under and around the tab as large as the layout allows, use thick (2 oz, 70 µm) copper for high currents, add a grid of **thermal vias** under the pad to carry heat to copper on the other layers, and keep heat-sensitive parts (references, electrolytic capacitors, sensors) away from the hot spot.' },
      { type: 'example', title: 'Conduction loss of a MOSFET switch', problem: 'A MOSFET switch carries a steady 10 A. Its datasheet gives $R_{DS(on)}$ = 8 mΩ at 25 °C, rising to about 1.6 times that when hot. On its PCB copper, $\\theta_{JA}$ ≈ 40 °C/W and the air is at 40 °C. Estimate its power and junction temperature.', steps: [
        'Use the hot resistance: $R_{DS(on)} \\approx 1.6 \\times 8 = 12.8$ mΩ.',
        'Conduction loss: $P = I^2 R_{DS(on)} = 10^2 \\times 0.0128 = 1.28$ W.',
        '$T_J = 40 + 1.28 \\times 40 = 91$ °C. Acceptable for a 150 °C part, with margin.',
        'Note the trap: using the 25 °C resistance would give 0.8 W and 72 °C — an optimistic answer. Always use the value at the temperature you expect.',
      ], answer: 'About 1.3 W, giving $T_J$ ≈ 91 °C' },

      { type: 'text', md: '## When to stop fighting the heat' },
      { type: 'text', md:
        'A linear regulator always burns $(V_{in} - V_{out}) \\times I$. When that number grows, the heat sink grows with it — and at some point the right answer is not a bigger heat sink but a [[switching regulator]], which wastes only 5–15 % of the power it handles.' },
      { type: 'compare', items: [
        { title: 'Linear: 12 V → 3.3 V at 0.8 A', md: 'Loss $= (12 - 3.3) \\times 0.8 = 6.96$ W. Efficiency $= 3.3/12$ = 27.5 %. Needs a heat sink of a few °C/W and warms the whole box. Quiet and simple, with clean output.' },
        { title: 'Buck converter, 90 % efficient', md: 'Output 2.64 W, input 2.93 W, loss **0.29 W** — about 24 times less heat. Runs on PCB copper with no heat sink. Costs an inductor, more layout care and some switching noise.' },
      ] },
      { type: 'text', md: 'A practical guide: if a linear regulator would dissipate more than a watt or two, or its input is more than a few volts above its output at more than a few hundred milliamps, look at a switcher (see [voltage regulators](#lesson-voltage-regulators)). The same thinking applies to motor drives and amplifiers: switching designs (class D, PWM) run cool because their transistors are either fully on or fully off.' },
      { type: 'reveal', title: 'Dig deeper: why do thermal resistances add like resistors?', md: 'Heat conduction through a slab obeys the same law as current through a resistor: heat flow is proportional to temperature difference and to area, and inversely proportional to thickness. So a layer has $\\theta = L/(k A)$, where $L$ is the thickness, $A$ the area and $k$ the thermal conductivity (about 400 W/(m·°C) for copper, 200 for aluminum, 0.03 for still air). The same total heat crosses every layer in turn — the series circuit — so the temperature drops add. Convection from fins to air is messier (it depends on airflow and on the temperature itself), which is why heat-sink makers simply measure $\\theta_{SA}$ and publish it, sometimes as a graph against power or air speed.' },
      { type: 'keypoints', items: [
        'Heat flow is like current, temperature difference like voltage: $T_J = T_A + P\\,\\theta_{JA}$, with $\\theta_{JA} = \\theta_{JC} + \\theta_{CS} + \\theta_{SA}$.',
        'Size a heat sink backward: $\\theta_{SA} \\le (T_J - T_{A(max)})/P - \\theta_{JC} - \\theta_{CS}$, using the worst-case power and the hottest air inside the box.',
        'Use a thin layer of thermal interface material, fins vertical, and remember the tab is usually connected to a terminal, so a bare heat sink may be energized.',
        'Power ratings are derated above 25 °C case temperature by $1/\\theta_{JC}$ W/°C; leave a generous margin for long life.',
        'Thermal time constants ($\\tau = \\theta C_{th}$) are seconds to minutes for heat sinks, milliseconds for dies: measure after things settle.',
        'When a linear design dissipates more than a watt or two, a switching design is usually the better fix than a bigger heat sink.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'In the thermal–electrical analogy, which thermal quantity plays the part of electric current?', choices: ['The heat flow (power) in watts', 'The temperature in °C', 'The thermal resistance in °C/W', 'The heat capacity in J/°C'], answer: 0, explain: 'Power flows through the thermal resistances as current flows through resistors; temperature difference plays the voltage, °C/W the ohms, and heat capacity the capacitance.' },
      { type: 'numeric', q: 'A transistor dissipates 4 W. $\\theta_{JC}$ = 2 °C/W, $\\theta_{CS}$ = 0.5 °C/W, $\\theta_{SA}$ = 10 °C/W and the air is at 30 °C. What is the junction temperature?', answer: 80, unit: '°C', tolerance: 0.01, calc: '30+4*(2+0.5+10)', explain: '$\\theta_{JA} = 12.5$ °C/W, so $T_J = 30 + 4 \\times 12.5 = 80$ °C.' },
      { type: 'numeric', q: 'A part dissipates 6 W, has $\\theta_{JC}$ = 3 °C/W and is mounted with grease ($\\theta_{CS}$ = 0.5 °C/W). The air reaches 40 °C and the junction must stay at or below 100 °C. What is the largest heat-sink $\\theta_{SA}$ you can use?', answer: 6.5, unit: '°C/W', tolerance: 0.01, calc: '(100-40)/6-3-0.5', explain: 'Total allowed: $(100 - 40)/6 = 10$ °C/W. Subtract 3 and 0.5: $\\theta_{SA} \\le 6.5$ °C/W. Choose a sink rated lower than that.' },
      { type: 'tf', q: 'Fitting a bigger heat sink lowers a transistor’s junction-to-case thermal resistance $\\theta_{JC}$.', answer: false, explain: '$\\theta_{JC}$ is fixed by the die and the package. A bigger heat sink lowers $\\theta_{SA}$ — the last link in the chain — and so lowers every temperature, but the case will always be $P\\theta_{JC}$ cooler than the junction.' },
      { type: 'multi', q: 'For the same power, which of these lower the junction temperature of a part on a heat sink? Select all that apply.', choices: ['Replacing a dry joint with a thin layer of thermal grease', 'Turning the heat sink so its fins run vertically', 'Adding a small fan blowing across the fins', 'Using a thicker insulating washer', 'Closing the ventilation slots of the enclosure'], answer: [0, 1, 2], explain: 'Grease lowers $\\theta_{CS}$; vertical fins and a fan lower $\\theta_{SA}$. A thicker washer raises $\\theta_{CS}$, and closing the vents raises the air temperature inside the box.' },
      { type: 'order', q: 'Put the steps of choosing a heat sink in order.', items: ['Work out the worst-case power dissipation', 'Decide the highest junction temperature you will accept and the hottest ambient', 'Divide the temperature budget by the power to get the total allowed thermal resistance', 'Subtract $\\theta_{JC}$ and $\\theta_{CS}$ to find the largest allowed $\\theta_{SA}$', 'Pick a heat sink with a lower $\\theta_{SA}$ and check $T_J$ again'], explain: 'Power and temperature budget first, then the total thermal resistance, then subtract what you cannot change, and finally choose and check.' },
      { type: 'match', q: 'Match each thermal resistance to what sets it.', pairs: [['θ_JC', 'The die and the package'], ['θ_CS', 'The grease, pad or washer and how tightly it is clamped'], ['θ_SA', 'The heat sink’s size, fins and airflow'], ['θ_JA (no heat sink)', 'The bare package in still air, or on PCB copper']], explain: 'Only the last two are in the designer’s hands once a part is chosen: the interface and the heat sink (or the board copper).' },
      { type: 'numeric', q: 'An aluminum heat sink has a heat capacity of 120 J/°C and $\\theta_{SA}$ = 3 °C/W. What is its thermal time constant?', answer: 360, unit: 's', tolerance: 0.01, calc: '120*3', explain: '$\\tau = \\theta C_{th} = 3 \\times 120 = 360$ s — six minutes, so it needs about half an hour to settle.' },
      { type: 'text', q: 'What general name is given to the grease, pad or compound placed between a part’s case and its heat sink to fill the air gaps? (Three words.)', answer: ['thermal interface material', 'thermal interface materials', 'TIM'], explain: 'A **thermal interface material** (TIM) — grease, paste, silicone pad or phase-change film — replaces the air in the microscopic gaps between the two surfaces and lowers $\\theta_{CS}$.' },
      { type: 'gen', exercise: 'heatsink-theta' },
    ],
  });
})();
