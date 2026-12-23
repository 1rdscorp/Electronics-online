/* Op-amp circuits III — lesson: Voltage regulators and power-supply circuits */
(function () {
  'use strict';
  const F = EL.oa3Figs; // the figures: figs-regulators.js

  EL.lesson({
    id: 'voltage-regulators',
    subcategory: 'op-amps',
    title: 'Voltage regulators and power-supply circuits',
    summary: 'How a supply holds its output steady: line and load regulation, the op-amp series regulator and the shunt regulator, current limiting, foldback and crowbar protection, three-terminal and adjustable regulator chips, the heat in a linear regulator, and buck, boost and inverting switching regulators.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Define and calculate line regulation and load regulation as percentages',
      'Explain how an op-amp series regulator holds its output and calculate $V_{out} = V_Z(1 + R_2/R_3)$',
      'Describe current limiting, foldback and crowbar protection and calculate the current limit set by a sense resistor',
      'Use 78xx/79xx and LM317 regulators, calculate the dissipation $(V_{in} - V_{out})I_L$ and decide when a heat sink is needed',
      'Explain how buck, boost and inverting switching regulators work, relate their output to the duty cycle, and compare them with linear regulators',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 19, section 19-6 Voltage Regulators (series and shunt regulators, switching regulators, IC regulators)' },
      { book: 'terrell', where: 'Chapter 6, Voltage Regulators: 6.1 fundamentals, 6.2–6.3 series and shunt regulators, 6.4 current limiting and foldback, 6.5 IC regulators, 6.6 switching regulators, 6.7 power-supply protection' },
      { book: 'scherz', where: 'Chapter 11, Voltage Regulators and Power Supplies (11.1 Voltage-Regulator ICs, 11.6 Technical Points about Ripple Reduction, 11.7 Loose Ends, 11.8 Switching Regulator Supplies (Switchers), 11.9 Switch-Mode Power Supplies (SMPS), 11.10 Kinds of Commercial Power Supply Packages, 11.11 Power Supply Construction)' },
    ],
    tags: ['voltage regulator', 'line regulation', 'load regulation', 'series regulator', 'shunt regulator', 'foldback', 'crowbar', '7805', 'lm317', 'buck', 'boost', 'switching regulator', 'power supply'],
    blocks: [
      {
        type: 'text',
        md:
          'The [rectifier and capacitor supply](#lesson-rectifiers) turns AC line voltage into DC, but not into a *steady* DC. Load it harder and the output sags; the line voltage rises by 10 % and so does the output; and on top of the DC sits a sawtooth of [[ripple]] at twice the line frequency (120 Hz on the 60 Hz line). A digital circuit that wants 5.00 V, or an amplifier that should not hum, needs something better.\n\n' +
          'A [[voltage regulator]] is that something. It is a feedback loop whose only job is to hold one number — the output voltage — constant whatever the input and the load do. Everything in this lesson is a variation on that loop.',
      },
      { type: 'figure', svg: F.regBlocks(), caption: 'Every feedback regulator has the same four parts. The sampling circuit measures the output, the error amplifier compares it with a stable reference, and the control element is driven until the two agree.' },
      { type: 'text', md: '## How good is a regulator?' },
      {
        type: 'text',
        md:
          'Two numbers describe it, the same two you met for the [Zener regulator](#lesson-special-diodes). [[Line regulation]] says how much the output moves when the *input* changes; [[load regulation]] says how much it moves between no load and full load. Both are small percentages — the smaller the better.',
      },
      {
        type: 'formula',
        tex: '\\text{line regulation} = \\frac{\\Delta V_{out}}{\\Delta V_{in}} \\times 100\\% \\qquad \\text{load regulation} = \\frac{V_{NL} - V_{FL}}{V_{FL}} \\times 100\\%',
        caption: 'Line and load regulation',
        where: [
          ['\\Delta V_{out}', 'change in output voltage (V)'],
          ['\\Delta V_{in}', 'the change in input voltage that caused it (V)'],
          ['V_{NL}', 'output voltage with no load (V)'],
          ['V_{FL}', 'output voltage at full rated load (V)'],
        ],
      },
      { type: 'figure', svg: F.lineLoad(), caption: 'The two tests. Left: change the input and watch the output; below the dropout point the regulator cannot regulate at all. Right: change the load from nothing to the rated maximum. Both slopes are drawn far steeper than those of a real regulator, whose output moves by millivolts.' },
      {
        type: 'example',
        title: 'Measuring a 12 V regulator',
        problem: 'A 12 V regulator is tested on the bench. Raising its input from 16 V to 20 V moves the output from 12.012 V to 12.030 V. With the input fixed, the output is 12.05 V with no load and 11.98 V at its full load of 1 A. Find the line and load regulation.',
        solved: { svg: F.lineLoadSolved(), caption: 'The same two tests with the measured values, on scales fine enough to show them: the whole height of the left plot is 40 mV.' },
        steps: [
          'Line: $\\Delta V_{out}$ = 12.030 − 12.012 = 0.018 V for $\\Delta V_{in}$ = 4 V, so line regulation = 0.018/4 × 100 % = **0.45 %**.',
          'Load: (12.05 − 11.98)/11.98 × 100 % = 0.07/11.98 × 100 % = **0.58 %**.',
          'The same load test says the regulator behaves like a source with an output resistance of 0.07 V / 1 A = 70 mΩ.',
        ],
        answer: 'Line regulation 0.45 %, load regulation 0.58 %',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Datasheets often use “per volt”',
        md: 'Many datasheets quote line regulation as a percentage of the output per volt of input change: $(\\Delta V_{out}/V_{out})/\\Delta V_{in} \\times 100\\%$. For the example that is (0.018/12)/4 × 100 % = 0.0375 %/V. Always check which definition a figure uses before comparing two parts.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'From the Zener regulator to a real regulator',
        md: 'The [Zener shunt regulator](#lesson-special-diodes) is a resistor and a [[Zener diode]]: simple, but the Zener must swallow all the current the load does not take, its voltage shifts with that current, and it collapses when the load wants more than the resistor can supply. The circuits below keep the Zener — it makes an excellent [[voltage reference]] when it carries a small, steady current — and hand the heavy work to a transistor controlled by an op-amp.',
      },
      { type: 'text', md: '## The op-amp series regulator' },
      {
        type: 'text',
        md:
          'In a [[series regulator]] a transistor sits *in series* between the input and the load, like a valve whose opening is adjusted continuously. That transistor is the [[pass transistor]]; it is wired as an [[emitter follower]], so its emitter — the output — sits about 0.7 V below whatever voltage the op-amp puts on its base.\n\n' +
          'The op-amp is the [[error amplifier]]. Its + input gets the Zener reference $V_Z$; its − input gets a fraction of the output from the divider $R_2$, $R_3$. Negative feedback runs around the loop op-amp → pass transistor → divider → − input, so by the [golden rules](#lesson-op-amp-basics) the op-amp drives the base to whatever voltage makes the divider output equal $V_Z$. The circuit is simply a non-inverting amplifier with a gain of $1 + R_2/R_3$, amplifying a DC reference, with a power transistor inside the loop to supply the current.',
      },
      { type: 'figure', svg: F.seriesReg(), caption: 'Op-amp series regulator. The op-amp compares $V_{FB}$ with $V_Z$ and drives the base of $Q_1$ until they are equal. The 0.7 V base–emitter drop of $Q_1$ is inside the loop, so it does not appear in the output.' },
      {
        type: 'formula',
        tex: 'V_{out} = V_Z\\left(1 + \\frac{R_2}{R_3}\\right) \\qquad P_{Q1} = (V_{in} - V_{out})\\,I_L',
        caption: 'Output of the series regulator, and the power the pass transistor has to get rid of',
        where: [
          ['V_Z', 'reference (Zener) voltage on the + input (V)'],
          ['R_2, R_3', 'upper and lower resistors of the output divider'],
          ['P_{Q1}', 'power dissipated in the pass transistor (W)'],
          ['I_L', 'load current (A); the divider and Zener currents are much smaller'],
        ],
      },
      {
        type: 'steps',
        title: 'What happens when the load suddenly takes more current',
        items: [
          { title: 'The output dips', md: 'The extra current has to come through $Q_1$, whose emitter drops a few millivolts before anything reacts.' },
          { title: 'The divider reports it', md: '$V_{FB}$ falls slightly below $V_Z$, so the op-amp sees a positive difference voltage between + and −.' },
          { title: 'The error amplifier pushes', md: 'Multiplied by its huge open-loop gain, that tiny difference raises the op-amp output, and with it the base of $Q_1$.' },
          { title: 'The pass transistor opens up', md: '$Q_1$ conducts more, the output climbs back, and the loop settles with $V_{FB}$ once again equal to $V_Z$ — the output is back to its set value, within millivolts.' },
        ],
      },
      {
        type: 'example',
        title: 'Setting a 12 V output',
        problem: 'A series regulator uses a 5.1 V Zener reference and $R_3$ = 10 kΩ. Choose $R_2$ for an output close to 12 V. With an 18 V input and a 0.8 A load, how much power does the pass transistor dissipate?',
        figure: { svg: F.seriesGiven(), caption: 'The regulator of the example with what is known.' },
        solved: { svg: F.seriesSolved(), caption: 'With the standard 13 kΩ the output settles at 11.73 V. Everything between the 18 V input and that output is dropped across $Q_1$, at the full load current.' },
        steps: [
          'Rearrange: $R_2 = R_3(V_{out}/V_Z - 1) = 10\\text{ k}\\Omega \\times (12/5.1 - 1) = 13.5$ kΩ.',
          'The nearest E24 value is 13 kΩ: $V_{out} = 5.1 \\times (1 + 13/10) = 11.73$ V. For exactly 12 V, make part of $R_2$ a trimmer (for example 12 kΩ fixed plus a 2 kΩ trimmer).',
          'Pass transistor: $P = (18 - 11.73) \\times 0.8 = 5.0$ W. That needs a heat sink.',
        ],
        answer: '$R_2$ ≈ 13.5 kΩ (13 kΩ gives 11.73 V); about 5 W in $Q_1$',
      },
      {
        type: 'sim',
        id: 'series-regulator',
        params: { Vnl: 20, RL: 47, R2: 13000, prot: 'limit' },
        caption: 'The series regulator on the bench. Step the load from open circuit to a short and watch the output characteristic; lower the input until the regulator drops out and the ripple gets through; compare simple current limiting with foldback during a short. The Zener here carries about 15 mA, so it sits a little above 5.1 V and the output is about 11.9 V.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A series regulator has a 6.2 V Zener reference, $R_2$ = 15 kΩ and $R_3$ = 10 kΩ. What is its output voltage?',
          answer: 15.5,
          unit: 'V',
          tolerance: 0.01,
          calc: '6.2*(1+15e3/10e3)',
          explain: '$V_{out} = V_Z(1 + R_2/R_3) = 6.2 \\times (1 + 1.5) = 15.5$ V. The base–emitter drop of the pass transistor does not appear: it is inside the feedback loop.',
        },
      },
      {
        type: 'text',
        md:
          '### Headroom and dropout\n\n' +
          'The pass transistor can only *drop* voltage, never add it, and the op-amp driving its base cannot swing right up to its own supply. So the input must stay a couple of volts above the output — including at the bottom of every ripple trough. The smallest input-to-output difference at which a regulator still regulates is its [[dropout voltage]]. Below it the pass transistor is fully on, the loop has lost control, and the input ripple passes straight to the output. Regulators made for small headroom, using a PNP or MOSFET pass device, are called [[low-dropout regulator|low-dropout regulators]] (LDOs) and need only a few hundred millivolts.',
      },
      { type: 'figure', svg: F.dropout(), caption: 'Left: a standard 5 V regulator needs about 7 V before it regulates; a low-dropout type manages with 5.3 V. Right: a standard regulator fed from a rectifier whose ripple troughs dip below 7 V. In every trough the output follows the input down, 2 V below it, and the ripple the regulator was meant to remove appears at the output.' },
      {
        type: 'reveal',
        title: 'Why is the line regulation of this simple circuit only about 1 %?',
        md: 'In the figure the Zener is fed from the unregulated input through $R_Z$, so when the input rises the Zener current rises and its voltage creeps up with it (through its dynamic resistance). The loop faithfully amplifies that creep by $1 + R_2/R_3$. Feeding $R_Z$ from the *regulated output* instead — or replacing the Zener with a precision reference fed from a current source — removes most of it. In the simulator, a 6 V change of input moves the output by roughly 70 mV, about 1.1 % line regulation, while the load regulation is better than 0.2 %.',
      },
      { type: 'text', md: '## The shunt regulator' },
      {
        type: 'text',
        md:
          'A [[shunt regulator]] turns the idea around. A resistor $R_S$ sits in series and the control transistor goes *in parallel* with the load. The error amplifier makes the transistor draw whatever current is needed so that the drop across $R_S$ leaves exactly the right output: if the output tries to rise, the transistor conducts harder and pulls it back down. It is the Zener regulator again, with an op-amp and a transistor making the “Zener” far stiffer.',
      },
      { type: 'figure', svg: F.shuntReg(), caption: 'Op-amp shunt regulator. Here the divider goes to the + input: when the output rises, $Q_1$ must conduct *more*. The output is again $V_Z(1 + R_2/R_3)$.' },
      {
        type: 'compare',
        items: [
          { title: 'Series regulator', md: 'The pass transistor carries the load current only, so with a light load almost no power is wasted. Efficiency is roughly $V_{out}/V_{in}$. It needs protection against short circuits, because a short puts the whole input voltage across the pass transistor at full current.' },
          { title: 'Shunt regulator', md: 'Input current is roughly constant, so the series resistor and shunt transistor waste the most power when the load is *light*. Less efficient — but a short circuit at the output is harmless, because $R_S$ limits the current by itself.' },
        ],
      },
      { type: 'text', md: '## Protection: current limiting, foldback and crowbar' },
      {
        type: 'text',
        md:
          'Short the output of the plain series regulator and the loop does its best to keep the voltage up: it drives the pass transistor as hard as it can. The transistor now has the full input voltage across it *and* a large current through it, and it dies within seconds. Three classic additions prevent that and protect the load as well.\n\n' +
          '**Constant current limiting.** A small [[current-sense resistor]] $R_{SC}$ goes in series with the output, and a second transistor $Q_2$ watches the voltage across it. When $I_L R_{SC}$ reaches about 0.6–0.7 V, $Q_2$ turns on and steals base current from $Q_1$, so the output current cannot rise further: the regulator becomes a constant-current source and the output voltage falls instead.',
      },
      { type: 'figure', svg: F.currentLimit(), caption: 'Current limiting. Below the limit $Q_2$ is off and does nothing. At the limit it diverts the error amplifier’s drive away from the base of $Q_1$, and the output voltage falls instead of the current rising (orange line). Foldback limiting, explained below, also cuts the current back as the output collapses (blue line).' },
      {
        type: 'formula',
        tex: 'I_{L(max)} \\approx \\frac{V_{BE}}{R_{SC}} \\approx \\frac{0.7\\text{ V}}{R_{SC}}',
        caption: 'Current limit set by the sense resistor',
        where: [
          ['I_{L(max)}', 'maximum (limited) load current (A)'],
          ['V_{BE}', 'base–emitter voltage at which $Q_2$ starts to conduct, about 0.6–0.7 V'],
          ['R_{SC}', 'current-sense resistor (Ω)'],
        ],
      },
      {
        type: 'text',
        md:
          'With $R_{SC}$ = 0.68 Ω the limit is about 0.9–1 A. But during a short the pass transistor still dissipates roughly $V_{in} \\times I_{L(max)}$ — about 16 W from an 18 V input — which is why a second idea exists.\n\n' +
          '**[[Foldback current limiting]].** Add a divider so that $Q_2$’s base also depends on the output voltage. At full output the limit is high; as an overload drags the output down, the limit “folds back” to a much smaller short-circuit current. The pass transistor survives a dead short indefinitely, and the load gets less energy dumped into its fault. Foldback designs use a larger sense resistor: in the simulator, switching to **foldback** selects 2.2 Ω, which still allows about 1 A at 12 V but only about 0.3 A into a short — compare the heat in $Q_1$ (about 6 W instead of 16 W).\n\n' +
          '**[[Crowbar circuit|Crowbar]].** Current limiting protects the regulator from the load. A crowbar protects the load from the regulator: if the pass transistor fails short-circuit, the full unregulated input appears at the output and can destroy every chip on a 5 V rail. A crowbar watches the output and, if it rises above a threshold, fires an [[SCR]] that short-circuits the output — like dropping a steel bar across the rails. The large current then blows the input fuse.',
      },
      { type: 'figure', svg: F.crowbar(), caption: 'SCR crowbar. Normally the Zener does not conduct and the SCR is off. If $V_{out}$ exceeds $V_Z$ plus the gate trigger voltage, current through $R_G$ fires the SCR, which latches on until the fuse blows. See [Thyristors](#lesson-thyristors) for how an SCR latches.' },
      { type: 'text', md: '## Three-terminal regulators' },
      {
        type: 'text',
        md:
          'You rarely build a series regulator from parts today. A [[three-terminal regulator]] puts the reference, error amplifier, pass transistor, current limiting and thermal shutdown (it turns itself off if the chip gets too hot) into one package with three pins: input, output and ground. The **78xx** series gives fixed positive outputs (7805 = +5 V, 7812 = +12 V); the **79xx** series gives the matching negative outputs (7912 = −12 V). They want about 2 V of headroom and a small capacitor close to each pin (typically about 0.33 µF on the input and 0.1 µF on the output) to keep the internal loop stable.',
      },
      { type: 'figure', svg: F.threeTerminal(), caption: 'Left: a complete 5 V supply is one chip and two small capacitors. Right: the three families do **not** share a pin-out, and the metal tab is connected to the middle pin, so check the datasheet before wiring and before bolting two regulators to one heat sink.' },
      {
        type: 'table',
        head: ['Part', 'Output', 'Typical use', 'Minimum input (about)'],
        rows: [
          ['7805', '+5 V, up to about 1 A', 'Logic and microcontroller rails', '7–7.5 V'],
          ['7812', '+12 V, up to about 1 A', 'Analog circuits, relays, fans', '14–14.5 V'],
          ['7912', '−12 V, up to about 1 A', 'Negative rail for a ±12 V op-amp supply', '−14 to −14.5 V'],
          ['LM317', '+1.25 V to about +37 V, set by two resistors', 'Bench supplies and odd voltages', '$V_{out}$ + about 3 V'],
          ['LDO (many types)', 'Fixed or adjustable', 'Battery equipment, 3.3 V from 5 V', '$V_{out}$ + 0.1 to 0.5 V'],
        ],
        caption: 'Common linear regulators. Values are typical; always check the datasheet of the actual part.',
      },
      {
        type: 'text',
        md:
          'The **LM317** is the [[adjustable regulator]]. Its internal loop holds exactly 1.25 V between the OUT and ADJ pins. Put $R_1$ across those pins and a fixed current of 1.25 V / $R_1$ flows down through $R_1$ and $R_2$ to ground, so the output sits at the 1.25 V across $R_1$ plus the drop across $R_2$.',
      },
      { type: 'figure', svg: F.lm317(), caption: 'LM317. The chip regulates the 1.25 V across $R_1$; $R_2$ multiplies it up. $R_1$ = 240 Ω is the usual choice: the 5 mA it draws covers the chip’s typical minimum load current. (The worst-case figure is 10 mA; use 120 Ω if nothing else loads the output.)' },
      {
        type: 'formula',
        tex: 'V_{out} = 1.25\\text{ V}\\left(1 + \\frac{R_2}{R_1}\\right) \\qquad R_2 = R_1\\left(\\frac{V_{out}}{1.25\\text{ V}} - 1\\right)',
        caption: 'LM317 output voltage (ignoring the small adjust-pin current of about 50 µA)',
        where: [
          ['R_1', 'resistor from OUT to ADJ, typically 240 Ω'],
          ['R_2', 'resistor from ADJ to ground'],
        ],
      },
      {
        type: 'example',
        title: 'A 9 V rail and its heat',
        problem: 'Choose $R_2$ for a 9 V output from an LM317 with $R_1$ = 240 Ω. Then: a 7805 runs from 12 V and supplies 0.5 A. How much heat does it make, and how hot does its junction get on a heat sink? Take $\\theta_{JC}$ = 5 °C/W, 0.5 °C/W for the insulating pad and a 10 °C/W heat sink, in 25 °C air.',
        figure: { svg: F.lm317Given(), caption: 'The two parts of the problem. The heat of the 7805 has to pass through three thermal resistances in series on its way to the air.' },
        solved: { svg: F.lm317Solved(), caption: 'Thermal resistances add like resistors in series, and each one raises the temperature by the heat flow times its value: 35 °C across the heat sink, 1.75 °C across the pad and 17.5 °C from case to junction.' },
        steps: [
          '$R_2 = 240 \\times (9/1.25 - 1) = 240 \\times 6.2 = 1488$ Ω. Use 1.5 kΩ: $V_{out} = 1.25 \\times (1 + 1500/240) = 9.06$ V. (The 50 µA from the ADJ pin adds about 75 mV through $R_2$.)',
          '7805: $P = (V_{in} - V_{out})I_L = (12 - 5) \\times 0.5 = 3.5$ W. It also delivers 2.5 W to the load, so the efficiency is only 5/12 ≈ 42 %.',
          'Without a heat sink a TO-220 package has about 50 °C/W to the air: a rise of 175 °C. The chip would shut itself down.',
          'With the heat sink the [[thermal resistance|thermal resistances]] add: 5 + 0.5 + 10 = 15.5 °C/W, so the rise is 3.5 × 15.5 = 54 °C and $T_J$ ≈ 25 + 54 = 79 °C — comfortable.',
        ],
        answer: '$R_2$ = 1.5 kΩ (9.06 V); the 7805 dissipates 3.5 W and needs a [[heat sink]], which keeps it at about 79 °C',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Pass transistors and regulators get hot',
        md: 'A regulator dissipating a few watts sits at 70–100 °C, enough to burn a finger, and the metal tab is often connected to a circuit node (on a 7805 it is ground, on an LM317 it is the *output*, on a 7912 it is the *input*). Let parts cool before touching, insulate tabs from a shared heat sink with a pad and washer, and never run a power regulator without the heat sink it was designed for. See [Power amplifiers](#lesson-power-amplifiers) for a first look at thermal resistance, and [Heat, thermal resistance and heat sinks](#lesson-thermal-design) for choosing a heat sink.',
      },
      { type: 'text', md: '## Switching regulators' },
      {
        type: 'text',
        md:
          'A linear regulator throws away $(V_{in} - V_{out})I_L$ as heat — 58 % of the input power when it makes 5 V from 12 V. A [[switching regulator]] avoids that by never letting its transistor sit half-on. The transistor is either fully on (large current, almost no voltage across it) or fully off (voltage across it, no current); in both states it dissipates almost nothing. An inductor and capacitor then smooth the chopped waveform into DC, and the output is set by the [[duty cycle]] $D = t_{on}/T$ — the fraction of each period for which the switch is closed. A control loop compares the output with a reference, just like the error amplifier of a linear regulator, and adjusts $D$ (this is [[pulse-width modulation]]).',
      },
      { type: 'figure', svg: F.efficiency(), caption: 'Why switching regulators exist. A linear regulator making 5 V can never be more efficient than 5 V divided by its input voltage, and everything else becomes heat: 3.5 W at 12 V in and 0.5 A. A switching regulator loses only a few tenths of a watt whatever the input.' },
      { type: 'figure', svg: F.converters(), caption: 'The three basic converters use the same four parts arranged differently. In each, the inductor stores energy while the switch is on and the diode gives its current somewhere to go when the switch opens.' },
      {
        type: 'text',
        md:
          '* **[[Buck converter]] (step-down).** With the switch on, the input drives current through $L$ into the load and the inductor current ramps up. With it off, the inductor keeps the current flowing through the diode and it ramps down. The output is the *average* of the chopped voltage: $V_{out} = D\\,V_{in}$.\n' +
          '* **[[Boost converter]] (step-up).** With the switch on, the inductor is connected straight across the input and stores energy. When the switch opens, the inductor’s voltage adds to the input and pushes current through the diode into the capacitor, so $V_{out} = V_{in}/(1 - D)$ — always more than $V_{in}$.\n' +
          '* **[[Inverting converter]] (buck-boost).** The inductor charges from the input, then dumps its energy through the diode *upward* out of the capacitor, so the output is negative: $V_{out} = -V_{in}\\,D/(1 - D)$, smaller or larger in size than $V_{in}$ depending on whether $D$ is below or above 0.5.',
      },
      { type: 'figure', svg: F.buck(), caption: 'The buck converter in its two states. While the switch is closed the inductor has $V_{in} - V_{out}$ across it and its current rises; while it is open the diode takes over, the inductor has $-V_{out}$ across it and its current falls. The inductor current never stops, so the load sees a steady current and the average of the chopped voltage.' },
      {
        type: 'formula',
        tex: '\\text{buck: } V_{out} = D\\,V_{in} \\qquad \\text{boost: } V_{out} = \\frac{V_{in}}{1 - D} \\qquad \\text{inverting: } V_{out} = -\\frac{D}{1 - D}\\,V_{in}',
        caption: 'Ideal converters in continuous conduction (the inductor current never falls to zero)',
        where: [
          ['D', 'duty cycle $t_{on}/T$, between 0 and 1'],
          ['V_{in}, V_{out}', 'input and output voltages (V)'],
        ],
      },
      {
        type: 'formula',
        tex: '\\Delta I_L = \\frac{(V_{in} - V_{out})\\,D}{f\\,L} \\qquad \\Delta V_{out} \\approx \\frac{\\Delta I_L}{8\\,f\\,C}',
        caption: 'Buck converter: peak-to-peak inductor ripple current, and output ripple from an ideal capacitor',
        where: [
          ['\\Delta I_L', 'peak-to-peak ripple of the inductor current (A)'],
          ['f', 'switching frequency (Hz)'],
          ['L, C', 'inductance (H) and output capacitance (F)'],
          ['\\Delta V_{out}', 'peak-to-peak output ripple (V); the capacitor’s series resistance usually adds more'],
        ],
      },
      {
        type: 'example',
        title: 'Duty cycles for three converters',
        problem: 'Find the ideal duty cycle for (a) a buck converter making 5 V from 12 V, (b) a boost converter making 12 V from a 5 V USB supply, (c) an inverting converter making −5 V from 12 V. For (a), with $f$ = 100 kHz, $L$ = 100 µH and $C$ = 100 µF, estimate the ripple.',
        figure: { svg: F.buckGiven(), caption: 'Three converters, three duty cycles to find.' },
        solved: { svg: F.buckSolved(), caption: 'The buck converter of part (a). The switch node sits at 12 V for 4.17 µs of every 10 µs, which averages 5 V, and the inductor current swings 0.29 A peak to peak around the load current.' },
        steps: [
          '(a) $D = V_{out}/V_{in} = 5/12 = 0.417$, i.e. 41.7 %.',
          '(b) $1 - D = V_{in}/V_{out} = 5/12$, so $D = 0.583$ (58.3 %).',
          '(c) $D/(1 - D) = 5/12$, so $12D = 5 - 5D$ and $D = 5/17 = 0.294$ (29.4 %).',
          'Ripple for (a): $\\Delta I_L = (12 - 5) \\times 0.417/(10^5 \\times 10^{-4}) = 0.29$ A peak-to-peak; $\\Delta V_{out} \\approx 0.29/(8 \\times 10^5 \\times 10^{-4}) = 3.6$ mV. A capacitor with 30 mΩ of series resistance adds about 0.29 × 0.03 ≈ 9 mV.',
        ],
        answer: '(a) 41.7 %, (b) 58.3 %, (c) 29.4 %; ripple current ≈ 0.29 A and output ripple about 4–13 mV',
      },
      {
        type: 'sim',
        id: 'switching-regulator',
        params: { topo: 'buck', D: 0.42, Vin: 12, RL: 10 },
        caption: 'A switching converter in slow motion. Watch the inductor current ramp up while the switch is closed and down while the diode carries it. Real converters lose a little in the switch, the diode and the inductor’s resistance, so the output is slightly below the ideal value. Make the load very light and the current falls to zero for part of each cycle (discontinuous mode) — the output then rises above $D\\,V_{in}$.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A gadget running from a 3.7 V lithium cell needs a 5 V rail at 1 A, and battery life matters. Which regulator suits it best?',
          choices: ['A boost converter', 'A 7805 linear regulator', 'A buck converter', 'A Zener shunt regulator'],
          answer: 0,
          explain: 'The output is higher than the input, so only a step-up converter can make it, and a switching converter does it with roughly 90 % efficiency. A linear regulator or a buck converter can only lower the voltage.',
        },
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Inductive kick',
        md: 'Every switching converter depends on the [[inductive kick]] — the voltage an inductor produces when its current is interrupted. If the diode is missing, reversed or open, that kick has nowhere to go and can reach hundreds of volts in a microsecond, destroying the switch and anything nearby. The same applies to relay coils and motors: always give an inductor’s current a path, such as a [[flyback diode]].',
      },
      {
        type: 'table',
        head: ['', 'Linear regulator', 'Switching regulator'],
        rows: [
          ['Efficiency', 'About $V_{out}/V_{in}$: poor when the drop is large', 'Typically 80–95 %, almost independent of the drop'],
          ['Output voltage', 'Always below the input', 'Below, above or inverted (buck, boost, inverting)'],
          ['Heat', 'All of $(V_{in} - V_{out})I_L$; often needs a heat sink', 'Small; often no heat sink'],
          ['Output noise', 'Very low; also removes input ripple', 'Ripple and spikes at the switching frequency'],
          ['Interference (EMI)', 'None', 'Fast edges radiate; layout and filtering matter'],
          ['Parts and cost', 'One chip and two capacitors', 'Controller, inductor, diode or second switch, careful layout'],
          ['Typical use', 'Small currents, audio, analog and sensor rails, post-regulation', 'Battery equipment, computers, chargers, anything above a few watts'],
        ],
        caption: 'Linear and switching regulators compared. A common compromise is a switching regulator followed by a low-dropout linear regulator that cleans up the ripple.',
      },
      { type: 'text', md: '## Buying a ready-made supply' },
      {
        type: 'text',
        md: 'Most projects never need a home-built supply. A bought [[switch-mode power supply]] is cheap, light, efficient and already safety-tested, and it comes in a handful of standard forms.',
      },
      {
        type: 'table',
        head: ['Form', 'What it is', 'Typical use'],
        rows: [
          ['Plug-in adapter', 'A sealed, double-insulated box that plugs straight into the wall outlet, with a low-voltage cable out. USB chargers give 5 V, and 9, 15 or 20 V when the device asks for it (USB Power Delivery).', 'Bench experiments, gadgets, anything a learner builds'],
          ['Desktop adapter (“brick”)', 'The same idea with a separate line cord; often 12–24 V and 30–150 W', 'Laptops, LED strips, small motors'],
          ['Enclosed', 'A perforated metal box with one screw-terminal strip for AC line in and DC out', 'Built into equipment and LED lighting'],
          ['Open-frame', 'A bare circuit board', 'Mounted inside the closed, grounded case of a finished product'],
          ['DIN-rail', 'Clips onto the standard rail of a control cabinet; usually 24 V, with a small trimmer to adjust it', 'Industrial control and automation'],
          ['Board-mounted module', 'An encapsulated AC–DC module, or a DC–DC converter soldered onto the board; some DC–DC modules copy the 78xx pin-out as a drop-in replacement', 'Making 3.3 V or 5 V from a 12 V or 24 V rail without the heat of a linear regulator'],
        ],
        caption: 'The common forms of bought power supply',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Line-voltage terminals are not for beginners',
        md: 'Enclosed, open-frame and DIN-rail supplies have screw terminals or bare parts at line voltage (120 V AC), which can kill. Wiring them is a job for someone qualified, and they must end up inside a closed, grounded enclosure. For learning and bench work use a sealed plug-in or desktop adapter, which keeps every line-voltage part inside its own case.',
      },
      {
        type: 'text',
        md:
          '### Reading the label\n\n' +
          '* **Voltage and current.** The current is a *maximum*: the load draws only what it needs. Allow 20–30 % headroom, and more for motors, which draw several times their running current as they start.\n' +
          '* **[[Derating]].** Full power is usually promised only up to about 40–50 °C with free air around the supply; above that the allowed output falls. A supply shut in a small box runs hotter than you might expect.\n' +
          '* **Regulation and ripple.** A typical switcher holds its output within ±2 % with perhaps 50–150 mV peak-to-peak of ripple and noise. Heavy, old-style transformer adapters are often unregulated: the label voltage is at full load, and with no load they can read 30–50 % higher.\n' +
          '* **Input.** “100–240 V AC, 50/60 Hz” works anywhere in the world, on 120 V, 60 Hz outlets and on 230 V, 50 Hz ones alike.\n' +
          '* **Protection.** On overload most switchers cut out and retry (“hiccup”). A load with a large input capacitance can look like a short at switch-on, so datasheets give a maximum capacitive load.\n' +
          '* **Connector.** The usual barrel plug is 5.5 mm across with a 2.1 mm or 2.5 mm hole. Most are center-positive, but not all, so check the polarity symbol on the label first. A 2.5 mm plug on a 2.1 mm pin fits loosely and makes intermittent contact. [Protecting circuits from transients and faults](#lesson-protection-transients) shows how to survive a reversed plug.',
      },
      { type: 'figure', svg: F.barrelPlug(), caption: 'The polarity symbol shows which contact of the barrel plug is positive: the dot in the middle is the center pin, the arc around it is the sleeve. Most adapters are center-positive (left), but check before you plug in. The plug itself is usually 5.5 mm across; its hole is 2.1 mm or 2.5 mm, and the two look almost the same.' },
      {
        type: 'text',
        md:
          '### Keeping ripple and noise down\n\n' +
          '* **Linear supplies.** The reservoir capacitor sets the ripple, $V_r \\approx I_L/(f_r C)$, where $f_r$ is 120 Hz for a full-wave rectifier on the 60 Hz line (see [Rectifiers](#lesson-rectifiers)), and the regulator must stay above its dropout at the *bottom* of each ripple trough. The regulator removes most of what is left; a 10 µF capacitor from the LM317’s adjust pin to ground improves its ripple rejection by roughly 15 dB.\n' +
          '* **Switching supplies.** Their output carries ripple at the switching frequency plus narrow spikes at every switching edge. Use low-ESR capacitors (ceramics beside a polymer or electrolytic) right at the output; add a second filter stage, a small inductor or [[ferrite bead]] followed by a capacitor, to knock down the spikes; and for very quiet analog rails follow the switcher with an [[LDO]], filtering first because an LDO rejects high frequencies poorly.\n' +
          '* **Layout.** Keep the loop that carries the switched current small and tight, give every IC its own 100 nF [[decoupling capacitor]], and bring grounds back to one point.\n' +
          '* **Measuring.** A scope probe’s long ground lead picks up spikes that are not really on the rail. Use the short ground spring on the probe tip and the scope’s 20 MHz bandwidth limit when comparing with a datasheet figure.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'A 12 V adapter rated at 5 A will push 5 A through a project that needs only 0.5 A, so it is unsafe to use.',
          answer: false,
          explain: 'A voltage source sets the voltage; the load decides the current. At 12 V the project still draws 0.5 A. The 5 A rating is only the most the adapter can deliver, and the spare capacity does no harm.',
        },
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Working on power supplies',
        md:
          '* **Line voltage.** The primary side of a supply transformer, the fuse holder, the switch and the wiring to them are at line voltage (120 V AC) and can kill. Work on them only unplugged, keep the primary fully enclosed, fuse it, and keep metal cases grounded.\n' +
          '* **Stored charge.** Reservoir capacitors hold their charge after the supply is switched off — large ones for minutes. Measure before touching, and fit a bleeder resistor across them. Switching supplies that run straight from the AC line have input capacitors charged to about 170 V on a 120 V line, and to 300–400 V in supplies with power-factor correction or on a 230 V line.\n' +
          '* **Heat.** Pass transistors, regulators, rectifiers and power resistors run hot; see the callout above.\n' +
          '* **Inductive kick.** Interrupting an inductor’s current makes a high-voltage spike, even from a low-voltage supply.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Floyd’s section 19-6 builds the op-amp series and shunt regulators, adds current limiting and introduces the switching regulator and IC regulators. Terrell’s chapter 6 goes further on every topic: regulation figures, foldback limiting, the three-terminal and adjustable regulators, switching regulator design and power-supply protection, including the crowbar. Scherz’s chapter 11 is the practical companion: regulator ICs, ripple reduction, switch-mode supplies and the kinds of commercial supply you can buy.',
      },
      { type: 'text', md: '## Build it yourself\n\nEvery regulator in this lesson gets its accuracy from a reference, and the simplest reference is a Zener diode fed through a resistor. The circuit builder has that circuit, used by itself as a small shunt regulator, so you can measure how good it is before an op-amp is wrapped around it.' },
      {
        type: 'sim',
        id: 'analog-builder',
        params: { preset: 'zener-regulator', height: 400 },
        title: 'Zener regulator in the circuit builder',
        caption: 'Here a 5.1 V Zener is fed from 12 V through 220 Ω and carries about 26 mA, so the meter reads 5.23 V. (The reference in the series regulator above is fed from 20 V through 1 kΩ, carries 15 mA and sits at 5.17 V.) **Line regulation:** change $V_1$ to 9 V and then to 15 V; the output moves from 5.16 V to 5.27 V, about 0.11 V for a 6 V change. **Load regulation:** change the load $R_2$ from 1 kΩ to 220 Ω and the output falls to 5.13 V; with 100 Ω the Zener gets no current at all and the output collapses to 3.75 V, the plain divider value. The op-amp series regulator above moves by only about 0.1 % between no load and 0.54 A.',
      },
      {
        type: 'keypoints',
        items: [
          'A regulator is a feedback loop: reference, error amplifier, control element and sampling divider.',
          'Line regulation = $\\Delta V_{out}/\\Delta V_{in} \\times 100\\%$; load regulation = $(V_{NL} - V_{FL})/V_{FL} \\times 100\\%$.',
          'Op-amp series regulator: $V_{out} = V_Z(1 + R_2/R_3)$; the pass transistor dissipates $(V_{in} - V_{out})I_L$ and needs headroom above the dropout voltage.',
          'Shunt regulators waste most power at light load but survive short circuits; series regulators need current limiting ($I_{max} \\approx 0.7\\text{ V}/R_{SC}$), preferably foldback.',
          'A crowbar SCR protects the load from over-voltage by shorting the output and blowing the fuse.',
          '78xx/79xx give fixed outputs; the LM317 gives $1.25\\text{ V}(1 + R_2/R_1)$. Check the heat and the heat sink.',
          'Switching regulators set the output with the duty cycle: buck $D\\,V_{in}$, boost $V_{in}/(1 - D)$, inverting $-V_{in}D/(1 - D)$, at 80–95 % efficiency but with switching ripple.',
          'When buying a supply, check voltage, maximum current (with headroom), derating, ripple, protection and plug polarity; reduce ripple with low-ESR capacitors, an extra LC or ferrite stage, or an LDO after the switcher.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'When the input of a regulator changes from 22 V to 26 V, its output changes by 24 mV. What is its line regulation?',
        answer: 0.6,
        unit: '%',
        tolerance: 0.02,
        calc: { steps: [{ expr: '24e-3/(26-22)*100', eng: false }] },
        explain: 'Line regulation = $\\Delta V_{out}/\\Delta V_{in} \\times 100\\%$ = 0.024/4 × 100 % = 0.6 %.',
      },
      {
        type: 'text',
        q: 'What is the name of the transistor that carries the load current between the input and the output of a series regulator?',
        answer: ['pass transistor', 'series pass transistor', 'pass element', 'series pass element', 'pass device', 'control element'],
        explain: 'It is the pass transistor (series pass element). Wired as an emitter follower and driven by the error amplifier, it drops the difference between input and output.',
      },
      {
        type: 'numeric',
        q: 'An LM317 has $R_1$ = 220 Ω and $R_2$ = 1.8 kΩ. What is its output voltage (ignore the adjust-pin current)?',
        answer: 11.48,
        unit: 'V',
        tolerance: 0.015,
        calc: '1.25*(1+1.8e3/220)',
        explain: '$V_{out} = 1.25 \\times (1 + 1800/220) = 1.25 \\times 9.18 = 11.48$ V.',
      },
      {
        type: 'tf',
        q: 'A shunt regulator dissipates the most power when its load is disconnected.',
        answer: true,
        explain: 'The input current through $R_S$ is roughly constant. With no load, all of it flows through the shunt transistor, which then dissipates the most.',
      },
      {
        type: 'multi',
        q: 'Which changes reduce the power dissipated in the pass transistor of a linear regulator (at the same output voltage)?',
        choices: ['Lowering the input voltage, while staying above dropout', 'Reducing the load current', 'Fitting a larger heat sink', 'Using a smaller current-sense resistor'],
        answer: [0, 1],
        explain: '$P = (V_{in} - V_{out})I_L$, so only a smaller voltage drop or a smaller current reduces it. A heat sink keeps the transistor cooler but does not change the power it makes; a smaller sense resistor only raises the current limit.',
      },
      {
        type: 'match',
        q: 'Match each circuit with its output voltage.',
        pairs: [
          ['Buck converter', '$D\\,V_{in}$'],
          ['Boost converter', '$V_{in}/(1 - D)$'],
          ['Inverting converter', '$-V_{in}D/(1 - D)$'],
          ['LM317', '$1.25\\text{ V}(1 + R_2/R_1)$'],
        ],
        explain: 'The buck averages the chopped input; the boost adds the inductor’s kick to the input; the inverting converter dumps the inductor’s energy into a negative output; the LM317 multiplies its 1.25 V reference.',
      },
      {
        type: 'order',
        q: 'The load on a series regulator suddenly increases. Put the events in order.',
        items: [
          'The output voltage dips slightly',
          'The divider voltage falls below the reference',
          'The error amplifier’s output rises',
          'The pass transistor conducts more',
          'The output returns to its set value',
        ],
        explain: 'The loop senses the dip through the divider, the op-amp amplifies the difference, and the pass transistor supplies the extra current until the divider voltage again equals the reference.',
      },
      {
        type: 'mcq',
        q: 'What is the purpose of a crowbar circuit?',
        choices: [
          'To protect the load from over-voltage by short-circuiting the output and blowing the fuse',
          'To limit the current through the pass transistor during a short circuit',
          'To reduce the ripple at the output',
          'To start the regulator when power is first applied',
        ],
        answer: 0,
        explain: 'If the output rises above a set threshold (for example because the pass transistor has failed short), the crowbar fires an SCR across the output. The large current blows the fuse and the load is saved.',
      },
      { type: 'gen', exercise: 'lm317-resistor' },
      { type: 'gen', exercise: 'buck-duty-cycle' },
      {
        type: 'numeric',
        q: 'A bridge rectifier on the 60 Hz AC line charges a 2200 µF reservoir capacitor feeding a 7812 regulator, which draws 0.5 A and needs 2 V of headroom. Estimate the lowest *peak* capacitor voltage that keeps the regulator working at the bottom of each ripple trough.',
        answer: 15.89,
        unit: 'V',
        tolerance: 0.02,
        calc: { steps: [{ expr: '0.5/(120*2200e-6)', eng: false, label: 'Ripple' }, { expr: '12+2+Ans', eng: false, label: 'Peak needed' }] },
        explain: 'Full-wave ripple on a 60 Hz line is at 120 Hz: $V_r \\approx 0.5/(120 \\times 2200\\text{ µF}) = 1.89$ V. The trough must stay at least 12 + 2 = 14 V, so the peak must be about 14 + 1.89 = 15.9 V.',
      },
      {
        type: 'mcq',
        q: 'A switch-mode adapter’s output looks clean at low frequency but has sharp spikes at every switching edge, which upset an audio circuit. Which addition removes them most directly?',
        choices: [
          'A larger heat sink on the adapter',
          'A small inductor or ferrite bead followed by a low-ESR capacitor at the circuit’s supply input',
          'A bigger fuse',
          'A diode in series with the supply',
        ],
        answer: 1,
        explain: 'The spikes are very high-frequency, so a small LC stage (a few microhenries or a ferrite bead, then a ceramic capacitor) attenuates them strongly. A heat sink, fuse or series diode does nothing to filter them.',
      },
    ],
  });
})();
