/* AC networks — lesson: RLC circuits and resonance */
(function () {
  'use strict';
  const FIG = EL.ac2Figs;

  EL.lesson({
    id: 'resonance',
    subcategory: 'ac-circuits',
    title: 'RLC circuits and resonance',
    summary: 'When a coil’s and a capacitor’s reactances are equal they cancel. Find the resonant frequency, see why a series circuit passes a peak of current and magnifies voltage by Q, measure bandwidth between the half-power points, and meet the parallel tank circuit that tunes every radio.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Explain why $X_L$ and $X_C$ cancel at one frequency and calculate $f_r = 1/(2\\pi\\sqrt{LC})$',
      'Describe series resonance: minimum impedance, maximum current, zero phase angle',
      'Use Q to find the voltage magnification and the bandwidth $BW = f_r/Q$ between the half-power points',
      'Describe parallel (tank) resonance: maximum impedance, circulating current and energy swapping between L and C',
      'Apply resonance to tuning a radio',
    ],
    references: [
      { book: 'grob', where: 'Chapter 25, Resonance (25-1 to 25-11): 25-4 the resonant frequency, 25-5 Q magnification, 25-6 bandwidth, 25-7 tuning, 25-9 parallel resonant circuits' },
      { book: 'floyd', where: 'Chapter 13, RLC Circuits and Resonance: 13-1 and 13-2 series RLC, 13-3 series resonance, 13-5 and 13-6 parallel RLC and parallel resonance, 13-8 applications' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.30 Resonant Circuits, 2.30.1 to 2.30.7)' },
    ],
    tags: ['resonance', 'rlc', 'q factor', 'bandwidth', 'tank circuit', 'tuning'],
    blocks: [
      {
        type: 'text',
        md:
          'Push a child on a swing. Pushes at random do little, but small pushes timed to the swing’s own rhythm build up a large motion, because each push adds energy at just the right moment. The swing has a **natural frequency** and responds strongly to it and weakly to anything else.\n\n' +
          'A coil and a capacitor together behave the same way. The capacitor stores energy in its electric field, the coil in its magnetic field, and energy can swing back and forth between them at one particular frequency. Drive the circuit at that frequency and it responds dramatically. This is [[resonance]], and it is how a radio picks one station out of hundreds.',
      },
      { type: 'text', md: '## Series RLC: two reactances that cancel' },
      {
        type: 'text',
        md:
          'Put R, L and C in series. From the last lesson, $Z = R + j(X_L - X_C)$. The coil’s reactance rises with frequency and the capacitor’s falls, and since they point in opposite directions ($+j$ and $-j$) they subtract. At low frequencies $X_C$ wins and the circuit is capacitive; at high frequencies $X_L$ wins and it is inductive. At exactly one frequency they are equal, cancel completely, and leave only R.',
      },
      { type: 'figure', svg: FIG.cross(), caption: 'On log scales $X_L$ and $X_C$ are straight lines. Where they cross the net reactance is zero, and the impedance dips to the resistance alone. On either side the impedance follows whichever reactance is larger.' },
      {
        type: 'formula',
        tex: 'f_r = \\frac{1}{2\\pi\\sqrt{L C}}',
        caption: 'Resonant frequency (where $X_L = X_C$)',
        where: [
          ['f_r', '[[resonant frequency]] in hertz'],
          ['L', 'inductance in henrys'],
          ['C', 'capacitance in farads'],
        ],
      },
      {
        type: 'reveal',
        title: 'Where the formula comes from',
        md: 'Set the reactances equal: $2\\pi f L = \\frac{1}{2\\pi f C}$. Multiply both sides by $2\\pi f C$: $(2\\pi f)^2 L C = 1$, so $2\\pi f = 1/\\sqrt{LC}$ and $f = 1/(2\\pi\\sqrt{LC})$. Notice that R does not appear: resistance does not change **where** resonance happens, only how sharp it is. At resonance each reactance equals $\\sqrt{L/C}$.',
      },
      {
        type: 'example',
        title: 'Finding the resonant frequency',
        problem: 'A 10 mH coil and a 100 nF capacitor are in series with a resistor. At what frequency do they resonate, and what is each reactance there?',
        steps: [
          '$LC = 0.01 \\times 100 \\times 10^{-9} = 1 \\times 10^{-9}$, so $\\sqrt{LC} = 3.162 \\times 10^{-5}$.',
          '$f_r = 1/(2\\pi \\times 3.162 \\times 10^{-5}) = 5033$ Hz ≈ 5.03 kHz.',
          '$X_L = 2\\pi \\times 5033 \\times 0.01 = 316$ Ω, and $X_C = 1/(2\\pi \\times 5033 \\times 100 \\times 10^{-9}) = 316$ Ω — equal, as they must be ($\\sqrt{L/C} = \\sqrt{10^5} = 316$ Ω).',
        ],
        answer: '$f_r \\approx 5.03$ kHz, $X_L = X_C \\approx 316$ Ω',
        figure: { svg: FIG.frExample(false), caption: 'The series circuit of the example. The resistor’s value does not matter for this question.' },
        solved: { svg: FIG.frExample(true), caption: 'At 5.03 kHz the two reactances are the same size.' },
      },
      {
        type: 'sim',
        id: 'rlc-resonance',
        params: { mode: 'series' },
        caption: 'A series RLC circuit driven by 1 V. Sweep the frequency through the peak (or drag along the curve) and watch the current, the capacitor voltage and the energy bars. At resonance the stored energy simply passes back and forth between L and C.',
      },
      {
        type: 'table',
        head: ['', 'Below $f_r$', 'At $f_r$', 'Above $f_r$'],
        rows: [
          ['Reactances', '$X_C > X_L$', '$X_L = X_C$', '$X_L > X_C$'],
          ['Circuit acts as', 'capacitive (current leads)', 'purely resistive', 'inductive (current lags)'],
          ['Impedance', 'higher', '**minimum**, $Z = R$', 'higher'],
          ['Current', 'smaller', '**maximum**, $I = V/R$', 'smaller'],
          ['Phase angle', 'negative', '0°', 'positive'],
        ],
        caption: 'Series resonance at a glance',
      },
      {
        type: 'figure',
        svg: FIG.threeCases(),
        caption: 'The three columns of the table as impedances placed tip to tail, drawn to scale for the circuit of the simulator (10 mH, 100 nF, 47 Ω). The coil’s arrow goes up and the capacitor’s comes back down; what is left over decides which way Z leans. At $f_r$ nothing is left over and Z is the short arrow of the resistor alone.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 25 mH coil and a 47 nF capacitor are connected in series. What is the resonant frequency?',
          answer: 4643,
          unit: 'Hz',
          tolerance: 0.02,
          calc: '1/(2*pi*sqrt(25e-3*47e-9))',
          explain: '$f_r = 1/(2\\pi\\sqrt{0.025 \\times 47 \\times 10^{-9}}) = 1/(2\\pi \\times 3.428 \\times 10^{-5}) = 4.64$ kHz.',
        },
      },
      { type: 'text', md: '## Q and voltage magnification' },
      {
        type: 'text',
        md:
          'At resonance the current is $V/R$ — limited only by the (usually small) resistance. That large current flows through $X_L$ and $X_C$, which can be much bigger than R, so the voltage across each of them can be far larger than the supply. They are equal and opposite, so they cancel as far as the source is concerned, but each one is really there and can be measured. The magnification is the circuit’s [[quality factor (Q)|Q]]:',
      },
      {
        type: 'formula',
        tex: 'Q = \\frac{X_L}{R} \\qquad V_C = V_L = Q \\cdot V \\quad\\text{(at } f_r\\text{)}',
        caption: 'Q of a series resonant circuit and the voltage across L or C at resonance',
        where: [
          ['Q', 'quality factor: reactance at resonance divided by the total series resistance (including the coil’s)'],
          ['V', 'the source voltage'],
        ],
      },
      {
        type: 'figure',
        svg: FIG.magnification(),
        caption: 'The three voltages of the 47 Ω circuit as the frequency is swept, with 1 V from the source. The resistor never has more than the source voltage, but near resonance the coil and the capacitor each carry several times as much: Q times as much at $f_r$ itself.',
      },
      {
        type: 'example',
        title: 'Voltage magnification',
        problem: 'The 10 mH / 100 nF circuit has a total series resistance of 10 Ω and is driven by 1 V rms at resonance. Find the current, Q and the capacitor voltage.',
        steps: [
          'At resonance $Z = R = 10$ Ω, so $I = 1/10 = 100$ mA.',
          '$Q = X_L/R = 316/10 = 31.6$.',
          '$V_C = I \\cdot X_C = 0.1 \\times 316 = 31.6$ V — the same as $Q \\cdot V$. The coil also has 31.6 V across it.',
        ],
        answer: 'I = 100 mA, Q = 31.6, $V_C$ = 31.6 V from a 1 V source',
        figure: { svg: FIG.magExample(false), caption: 'The circuit of the example, driven at its resonant frequency.' },
        solved: { svg: FIG.magExample(true), caption: 'With only 10 Ω to limit it the current is large, and it develops 31.6 V across each 316 Ω reactance. The two voltages are real and opposite: together they add to nothing, which leaves the source’s 1 V across the resistor.' },
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Resonance can multiply a safe voltage into a dangerous one',
        md: 'A capacitor rated for the supply voltage can fail — or give a shock — when resonance raises its voltage Q times higher. Line-frequency resonance between cable capacitance and inductive loads, and the tuned circuits of radio transmitters, can develop very high voltages. Check component voltage ratings against $Q \\cdot V$, not against $V$.',
      },
      { type: 'text', md: '## Bandwidth and the half-power points' },
      {
        type: 'text',
        md:
          'How sharp is the peak? Measure it at the two frequencies where the current has fallen to $1/\\sqrt{2} = 0.707$ of its maximum. There the power in R is half its peak value, so these are the [[half-power point|half-power points]] $f_1$ and $f_2$ (also called the −3 dB points). The distance between them is the [[bandwidth]]:',
      },
      {
        type: 'formula',
        tex: 'BW = f_2 - f_1 = \\frac{f_r}{Q}',
        caption: 'Bandwidth of a resonant circuit',
        where: [
          ['f_1, f_2', 'lower and upper half-power frequencies, where $I = 0.707\\,I_{max}$'],
          ['BW', 'bandwidth in hertz; for Q above about 10, $f_1$ and $f_2$ sit almost symmetrically at $f_r \\mp BW/2$'],
        ],
      },
      { type: 'figure', svg: FIG.qCurves(), caption: 'The same resonant frequency with two different Q values. The dashed line at 0.707 marks the half-power points; the bandwidth is the distance between them. High Q: tall, narrow peak — good [[selectivity]]. Low Q: broad and flat-topped.' },
      {
        type: 'example',
        title: 'Bandwidth from Q',
        problem: 'Find the bandwidth and the approximate half-power frequencies of the circuit above ($f_r$ = 5.03 kHz, Q = 31.6).',
        steps: [
          '$BW = f_r/Q = 5033/31.6 = 159$ Hz.',
          'The half-power points are about $f_r \\pm BW/2$: $f_1 \\approx 4954$ Hz and $f_2 \\approx 5113$ Hz.',
          'Raise R to 47 Ω and Q falls to 6.7: the bandwidth widens to about 750 Hz and the peak current falls to 21 mA.',
        ],
        answer: 'BW ≈ 159 Hz, between about 4.95 kHz and 5.11 kHz',
        figure: { svg: FIG.bwExample(false), caption: 'The current of the 10 Ω circuit near resonance, on a stretched frequency scale. The bandwidth is the width of the peak at 0.707 of its height.' },
        solved: { svg: FIG.bwExample(true), caption: 'The half-power points of the 10 Ω circuit are only 159 Hz apart. With 47 Ω (orange) the same coil and capacitor give a peak a fifth as high and nearly five times as wide.' },
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The resistance in a series resonant circuit is increased. What happens?',
          choices: ['$f_r$ rises and the bandwidth narrows', '$f_r$ is unchanged, the peak current falls and the bandwidth widens', '$f_r$ falls and the peak current rises', 'Nothing changes, because R does not appear in the $f_r$ formula'],
          answer: 1,
          explain: 'R does not affect $f_r$, but it limits the peak current ($V/R$) and lowers Q, so $BW = f_r/Q$ grows.',
        },
      },
      { type: 'text', md: '## Parallel resonance: the tank circuit' },
      {
        type: 'text',
        md:
          'Now put the coil and capacitor in **parallel** — a [[tank circuit]]. The same voltage is across both, so their currents are $V/X_L$ (lagging by 90°) and $V/X_C$ (leading by 90°). At resonance these are equal and exactly opposite: whatever current flows into the capacitor flows out of the coil. With ideal parts the source would supply **no** current at all, and the impedance would be infinite.\n\n' +
          'Real coils have resistance, so a little line current flows to make up the losses. The impedance at resonance is high but finite, and the current circulating around the loop is Q times the current from the source.',
      },
      {
        type: 'figure',
        svg: FIG.tank(),
        caption: 'In a tank the large current stays inside the loop of coil and capacitor, and the source sees a high impedance. Plotted against frequency the impedance has the same shape as the current peak of the series circuit, with the same bandwidth $f_r/Q$.',
      },
      {
        type: 'formula',
        tex: 'Z_{max} \\approx Q^2 \\cdot r = \\frac{L}{C \\cdot r} \\qquad I_{circ} \\approx Q \\cdot I_{line}',
        caption: 'Tank circuit at resonance (Q above about 10)',
        where: [
          ['r', 'series resistance of the coil'],
          ['Q', '$X_L/r$ at the resonant frequency'],
          ['I_{circ}', 'current swapping between L and C inside the tank'],
        ],
      },
      {
        type: 'sim',
        id: 'rlc-resonance',
        params: { mode: 'parallel', rs: 10, R: 47 },
        caption: 'The tank circuit. Now the line current has a **dip** at resonance while the current circulating between L and C is large. The energy bars show the same energy swapping as before.',
      },
      {
        type: 'figure',
        svg: FIG.energySwap(),
        caption: 'One cycle of the swap. The energy is all electric when the capacitor voltage is at a peak and all magnetic a quarter cycle later, when the current is at its peak; the steps below describe what happens in between.',
      },
      {
        type: 'steps',
        title: 'Energy swapping in a tank circuit',
        items: [
          { title: 'Capacitor charged', md: 'All the energy is in the capacitor’s electric field; no current flows yet.' },
          { title: 'Capacitor discharges through the coil', md: 'Current builds up, slowly at first because of the coil’s back-emf. The energy moves into the magnetic field.' },
          { title: 'Field at its maximum', md: 'The capacitor is empty and the current is at its peak; all the energy is now magnetic.' },
          { title: 'Field collapses', md: 'The coil keeps the current flowing and charges the capacitor the other way around.' },
          { title: 'Repeat, losing a little each time', md: 'The capacitor then discharges back through the coil in the opposite direction; the two swings together make one cycle. Resistance turns a little energy into heat on every swing; the source tops it up — or, if the source is removed, the oscillation dies away.' },
        ],
      },
      {
        type: 'compare',
        items: [
          { title: 'Series resonance', md: '* Impedance at $f_r$ is **minimum** ($= R$)\n* Line current is **maximum**\n* Voltages across L and C are Q times the supply\n* Used to **pass** one frequency (acceptor circuit)' },
          { title: 'Parallel (tank) resonance', md: '* Impedance at $f_r$ is **maximum** ($\\approx Q^2 r$)\n* Line current is **minimum**\n* Circulating current is Q times the line current\n* Used to **select** one frequency as a high-impedance load (rejector circuit)' },
        ],
      },
      {
        type: 'example',
        title: 'Impedance of a tank circuit',
        problem: 'A tank uses the 10 mH coil (resistance 10 Ω) and the 100 nF capacitor. What is its impedance at resonance?',
        steps: [
          'At 5.03 kHz, $Q = X_L/r = 316/10 = 31.6$.',
          '$Z_{max} \\approx Q^2 r = 31.6^2 \\times 10 = 10$ kΩ. Check: $L/(C r) = 0.01/(10^{-7} \\times 10) = 10$ kΩ.',
          'A source of 1 V supplies only 0.1 mA, while about 3.2 mA circulates between L and C.',
        ],
        answer: 'About 10 kΩ',
        figure: { svg: FIG.tankExample(false), caption: 'The tank of the example, seen from its two terminals.' },
        solved: { svg: FIG.tankExample(true), caption: 'With 1 V across it the tank draws only 0.1 mA from the source, yet about 3.2 mA goes around the loop: the same parts that looked like 10 Ω in series look like 10 kΩ in parallel.' },
      },
      { type: 'text', md: '## Tuning a radio' },
      {
        type: 'text',
        md:
          'A radio antenna picks up every station at once. A tuned circuit in the receiver responds strongly at its resonant frequency and weakly elsewhere, so turning a variable capacitor (or, in modern sets, changing a varactor diode’s capacitance electronically) moves $f_r$ onto the wanted station. Its Q sets the selectivity: too low and neighboring stations bleed through; too high and the bandwidth becomes narrower than the signal itself.',
      },
      {
        type: 'figure',
        svg: FIG.selectivity(),
        caption: 'A tuned circuit set to a station at 1000 kHz, with its neighbors 10 kHz away on either side (the spacing used for AM broadcasting in the Americas). With too little Q the neighbors come through almost as strongly as the wanted station; with too much, the curve is narrower than the station’s own signal and clips its edges.',
      },
      {
        type: 'example',
        title: 'The capacitor range for the medium-wave band',
        problem: 'A receiver uses a fixed 240 µH coil. What range of capacitance tunes it from 540 kHz to 1600 kHz?',
        steps: [
          'Rearrange: $C = \\frac{1}{(2\\pi f)^2 L}$.',
          'At 540 kHz: $C = 1/((2\\pi \\times 540,000)^2 \\times 240 \\times 10^{-6}) = 362$ pF.',
          'At 1600 kHz: $C = 41.2$ pF.',
          'The ratio is 8.8, which is $(1600/540)^2$: to cover a 3 : 1 frequency range the capacitor must vary about 9 : 1, because f depends on $1/\\sqrt{C}$.',
        ],
        answer: 'From about 41 pF to 362 pF',
        figure: { svg: FIG.radioExample(false), caption: 'The tuned circuit: a fixed coil and a variable capacitor.' },
        solved: { svg: FIG.radioExample(true), caption: 'The resonant frequency against capacitance for the 240 µH coil. The curve flattens out at the high-capacitance end, which is why a 9 : 1 range of capacitance is needed for a 3 : 1 range of frequency.' },
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Grob’s Chapter 25 covers both kinds of resonance, Q magnification (25-5), bandwidth (25-6), tuning (25-7) and the analysis of parallel resonant circuits (25-9). Floyd’s Chapter 13 works through series resonance (13-3), parallel resonance (13-6) and their applications in receivers (13-8).',
      },
      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'rlc-ringing', height: 400 }, title: 'A series RLC circuit ringing',
        caption: 'Each edge of the square wave sets the inductor and capacitor ringing at their resonant frequency. Make the resistor larger and the ringing dies out sooner; large enough and it disappears.' },
      {
        type: 'keypoints',
        items: [
          'At $f_r = 1/(2\\pi\\sqrt{LC})$ the reactances are equal, $X_L = X_C = \\sqrt{L/C}$, and cancel.',
          'Series resonance: minimum impedance ($Z = R$), maximum current ($V/R$), phase angle 0°.',
          '$Q = X_L/R$; at series resonance $V_L = V_C = Q \\cdot V$ — check component ratings.',
          'The half-power points are where the current is 0.707 of its peak; $BW = f_2 - f_1 = f_r/Q$.',
          'Parallel (tank) resonance: maximum impedance $\\approx Q^2 r$, minimum line current, a circulating current Q times larger, and energy swapping between L and C.',
          'Tuning a radio moves $f_r$ onto one station; Q sets the selectivity.',
        ],
      },
    ],
    quiz: [
      { type: 'numeric', q: 'A 100 µH coil resonates with a 1 nF capacitor. Find the resonant frequency in kHz.', answer: 503.3, unit: 'kHz', tolerance: 0.02, calc: '1/(2*pi*sqrt(100e-6*1e-9))', explain: '$f_r = 1/(2\\pi\\sqrt{100 \\times 10^{-6} \\times 10^{-9}}) = 1/(2\\pi \\times 3.162 \\times 10^{-7}) = 503$ kHz.' },
      {
        type: 'mcq',
        q: 'At the resonant frequency of a **series** RLC circuit…',
        choices: ['the impedance is at its maximum', 'the current is at its maximum and in phase with the voltage', 'the capacitor voltage is zero', 'the current leads the voltage by 90°'],
        answer: 1,
        explain: 'The reactances cancel, so only R remains: minimum impedance, maximum current, phase angle 0°.',
      },
      { type: 'tf', q: 'At resonance the line current drawn by a parallel tank circuit is at its maximum.', answer: false, explain: 'It is at its **minimum**. The coil and capacitor currents cancel, so the source only supplies the losses; the impedance is at its maximum.' },
      { type: 'numeric', q: 'A series resonant circuit has Q = 50 and is driven by 0.2 V at resonance. What is the voltage across the capacitor?', answer: 10, unit: 'V', tolerance: 0.01, calc: '50*0.2', explain: '$V_C = Q \\cdot V = 50 \\times 0.2 = 10$ V.' },
      { type: 'numeric', q: 'A tuned circuit resonates at 455 kHz with a Q of 50. What is its bandwidth in kHz?', answer: 9.1, unit: 'kHz', tolerance: 0.02, calc: '455e3/50', explain: '$BW = f_r/Q = 455/50 = 9.1$ kHz.' },
      {
        type: 'multi',
        q: 'The capacitance in a resonant circuit is made four times larger. Which statements are true?',
        choices: ['$f_r$ halves', '$f_r$ falls to a quarter', '$X_C$ at the old $f_r$ falls to a quarter', 'The resonant frequency does not depend on C'],
        answer: [0, 2],
        explain: '$f_r$ depends on $1/\\sqrt{C}$, so four times the capacitance halves it. At any fixed frequency $X_C = 1/(2\\pi f C)$ falls to a quarter.',
      },
      {
        type: 'match',
        q: 'Match each idea with its description.',
        pairs: [
          ['Series resonance', 'minimum impedance, maximum current'],
          ['Parallel resonance', 'maximum impedance, circulating current'],
          ['Bandwidth', '$f_r / Q$'],
          ['Half-power point', 'current at 0.707 of its peak'],
        ],
        explain: 'Series and parallel resonance are mirror images; bandwidth and the half-power points describe how sharp either peak is.',
      },
      {
        type: 'order',
        q: 'Starting with a charged capacitor in an LC tank, put the energy swap in order.',
        items: ['All the energy is in the capacitor’s electric field', 'The capacitor discharges through the coil and the current builds', 'The current peaks: all the energy is in the coil’s magnetic field', 'The field collapses and charges the capacitor the other way'],
        explain: 'Energy moves from the electric field to the magnetic field and back, twice per cycle in each direction.',
      },
      { type: 'gen', exercise: 'lc-resonant-frequency' },
      { type: 'gen', exercise: 'resonance-q-bandwidth' },
    ],
  });
})();
