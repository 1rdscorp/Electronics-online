/* AC & Reactive Circuits — lesson: Inductors and inductance */
(function () {
  'use strict';
  const FIG = EL.acFigs;

  EL.lesson({
    id: 'inductors',
    subcategory: 'ac-circuits',
    title: 'Inductors and inductance',
    summary: 'How a coil’s magnetic field opposes changes in current: self-inductance and Lenz’s law, v = L di/dt, stored energy, the L/R time constant, the inductive kick, and a first look at inductive reactance.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Explain self-inductance and why a coil opposes any change in its current',
      'Use $v = L\\,\\Delta i/\\Delta t$ and the unit of inductance, the henry',
      'Describe what sets the inductance of a coil and name common inductor types',
      'Find the total inductance of separate inductors in series and in parallel',
      'Calculate the energy stored, $W = \\frac{1}{2}{L}{I}^2$, and the time constant $\\tau = L/R$',
      'Explain the inductive kick and how a flyback diode tames it',
      'Calculate inductive reactance $X_L = 2\\pi f L$ and state that current lags voltage by 90°',
    ],
    references: [
      { book: 'grob', where: 'Chapter 19, Inductance; Chapter 20, Inductive Reactance; Chapter 22, sections 22-2 and 22-3 (L/R time constant, high voltage when an RL circuit is opened)' },
      { book: 'floyd', where: 'Chapter 11, Inductors (sections 11-1 to 11-5)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.24.3 Self-Inductance to 2.24.12 Voltage Spikes Due to Switching, 2.24.16 Inductors in Series and Parallel); Chapter 3, Basic Electronic Circuit Components (3.7 Inductors)' },
    ],
    tags: ['inductor', 'inductance', 'henry', 'lenz', 'back emf', 'time constant', 'reactance', 'flyback'],
    blocks: [
      {
        type: 'text',
        md:
          'Wind a wire into a coil and you have an [[inductor]]. Pass a current through it and a magnetic field fills the coil, concentrated down its middle. That much is just electromagnetism. The interesting part is what happens when the current **changes**.\n\n' +
          'A changing magnetic field induces a voltage in any wire it passes through — and the first wire it passes through is the coil’s own. So a coil reacts to changes in its own current by generating a voltage, the [[back-emf]], and that voltage always pushes **against** the change. This is called self-inductance, and the rule about its direction is [[Lenz’s law]].',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'An inductor is electrical inertia',
        md: 'A heavy flywheel resists being spun up and, once spinning, resists being stopped. An inductor does the same to current: it resists a rise, and once current flows it tries to keep it flowing. A capacitor resists changes in **voltage**; an inductor resists changes in **current**.',
      },
      {
        type: 'sim',
        id: 'inductor-field',
        caption: 'Close the switch and watch the field grow while the back-emf holds the current back. Then open it — with and without the flyback diode — and watch the coil voltage.',
      },
      {
        type: 'steps',
        title: 'Switching an inductor on and off',
        items: [
          { title: 'Switch closes', md: 'The current tries to start. Its growing field induces a back-emf that opposes the source, so the current can only rise gradually.' },
          { title: 'Current builds', md: 'As the current approaches its final value $V/R$, it changes more slowly, the field changes more slowly and the back-emf shrinks.' },
          { title: 'Steady current', md: 'Constant current means a constant field: nothing is induced. An ideal coil is then just a piece of wire — only its resistance matters.' },
          { title: 'Switch opens', md: 'The current is suddenly forced toward zero. The collapsing field induces a large voltage that tries to keep the current going — enough to spark across the switch contacts.' },
        ],
      },
      {
        type: 'figure',
        svg: FIG.lenzPolarity(),
        caption: 'Lenz’s law as you would measure it at the coil’s terminals. While the current rises, the coil’s voltage opposes it, as a resistor’s would. While the current falls, the polarity flips: the coil now acts as a source and tries to keep the current going.',
      },
      { type: 'text', md: '## Inductance and the henry' },
      {
        type: 'text',
        md:
          'How much voltage a coil develops for a given rate of change of current is its [[inductance]] $L$, measured in henrys (H). A coil has an inductance of one henry if a current changing at one ampere per second induces one volt across it. Real inductors range from nanohenrys (a few turns for radio work) to several henrys (iron-cored chokes).',
      },
      {
        type: 'formula',
        tex: 'v_L = L\\,\\frac{\\Delta i}{\\Delta t}',
        caption: 'The voltage across an inductor is set by how fast its current changes',
        where: [
          ['v_L', 'induced voltage across the coil (V)'],
          ['L', 'inductance, in henrys (H)'],
          ['\\Delta i / \\Delta t', 'rate of change of current (A/s)'],
        ],
      },
      {
        type: 'example',
        title: 'Induced voltage',
        problem: 'The current in a 200 mH coil rises steadily from 0 to 300 mA in 15 ms. What voltage is induced?',
        figure: { svg: FIG.inducedExample(false), caption: 'The current against time: a steady climb for 15 ms, then level.' },
        solved: { svg: FIG.inducedExample(true), caption: 'The voltage follows the slope of the current, not its size: 4 V all the while the current climbs at 20 A/s, and nothing once it stops changing, even though 300 mA is still flowing.' },
        steps: [
          'Rate of change: $\\Delta i/\\Delta t = 0.3 / 0.015 = 20$ A/s.',
          '$v_L = L\\,\\Delta i/\\Delta t = 0.2 \\times 20 = 4$ V.',
          'Make the same change in 15 µs instead — a thousand times faster — and the coil produces 4000 V.',
        ],
        answer: '4 V',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'A steady (unchanging) DC current through an ideal inductor produces no voltage across it.',
          answer: true,
          explain: 'With $\\Delta i = 0$ there is no change of field and nothing is induced: $v_L = 0$. A real coil still has a small voltage across its wire resistance.',
        },
      },
      { type: 'text', md: '## What sets the inductance' },
      {
        type: 'text',
        md:
          '- **Number of turns $N$.** More turns make a stronger field *and* each turn links with more of it, so inductance grows with $N^2$: double the turns, four times the inductance.\n' +
          '- **Cross-section area $A$.** A fatter coil holds more field.\n' +
          '- **Length $l$.** Spreading the same turns over a longer coil weakens the field, reducing $L$.\n' +
          '- **Core material.** Iron or ferrite concentrates the field hundreds or thousands of times better than air. The catch: magnetic cores **saturate** — above a certain current they can take no more field and the inductance collapses.',
      },
      {
        type: 'figure',
        svg: FIG.coilFactors(),
        caption: 'The four things that set a coil’s inductance. Turns count twice over, which is why they appear squared in the formula below.',
      },
      {
        type: 'formula',
        tex: 'L = \\frac{\\mu\\,N^2 A}{l}',
        caption: 'Inductance of a long, straight coil (a solenoid)',
        where: [
          ['\\mu', 'permeability of the core: $\\mu_r \\times 4\\pi \\times 10^{-7}$ H/m, where $\\mu_r$ is 1 for air'],
          ['N', 'number of turns'],
          ['A', 'cross-section area of the coil (m²)'],
          ['l', 'length of the coil (m)'],
        ],
      },
      {
        type: 'example',
        title: 'An air-cored coil',
        problem: 'A coil of 100 turns is wound in a single layer on a plastic tube 1 cm in diameter. The winding is 2 cm long. Estimate its inductance.',
        figure: { svg: FIG.airCoil(), caption: 'The coil of the example (only some of its 100 turns are drawn). The formula needs the area of the tube’s cross-section and the length of the winding.' },
        steps: [
          'Area: $A = \\pi r^2 = \\pi \\times 0.005^2 = 7.85 \\times 10^{-5}$ m². Length: $l = 0.02$ m. Plastic and air are not magnetic, so $\\mu = 4\\pi \\times 10^{-7}$ H/m.',
          '$L = \\frac{\\mu N^2 A}{l} = \\frac{4\\pi \\times 10^{-7} \\times 100^2 \\times 7.85 \\times 10^{-5}}{0.02} = 4.93 \\times 10^{-5}$ H, about 49 µH.',
          'The formula assumes a coil much longer than it is wide. This one is only twice as long as its diameter, so some of the field escapes through the sides and the real figure is about a fifth lower, near 40 µH.',
          'With 200 turns in the same length the estimate is $2^2 = 4$ times larger: about 197 µH.',
        ],
        answer: 'About 49 µH from the formula (nearer 40 µH in practice)',
      },
      {
        type: 'table',
        head: ['Type', 'Typical range', 'Where you find it'],
        rows: [
          ['Air core', 'nH – tens of µH', 'Radio-frequency tuned circuits; no core losses or saturation'],
          ['Ferrite core (rod, pot, toroid)', 'µH – tens of mH', 'Switch-mode power supplies, filters, EMI chokes'],
          ['Laminated iron core', '0.1 H – 10 H', 'Line-frequency (60 Hz) chokes and filters'],
          ['Chip (surface mount)', 'nH – hundreds of µH', 'Phones, computers, compact converters'],
          ['Variable (slug-tuned)', 'small adjustable ranges', 'Tuning; a ferrite slug screws in or out of the coil'],
        ],
        caption: 'Common inductor types',
      },
      {
        type: 'figure',
        svg: FIG.inductorTypes(),
        caption: 'Four of the types in the table, and how a circuit diagram shows the core: nothing beside the coil for air, solid lines for iron, dashed lines for ferrite.',
      },
      { type: 'text', md: '## Inductors in series and in parallel' },
      {
        type: 'text',
        md:
          'Inductors combine in the same way as resistors, provided the field of one coil does not pass through another: keep them apart, set them at right angles, or use screened or toroidal types. In **series** the same changing current flows through every coil and their back-emfs add, so the inductances add. In **parallel** the current divides between the coils, and the total is smaller than the smallest of them.',
      },
      {
        type: 'formula',
        tex: 'L_T = L_1 + L_2 + \\dots \\quad\\quad \\frac{1}{L_T} = \\frac{1}{L_1} + \\frac{1}{L_2} + \\dots',
        caption: 'Inductors in series (left) and in parallel (right), with no field shared between them',
      },
      {
        type: 'text',
        md:
          'A 10 mH and a 40 mH inductor give $10 + 40 = 50$ mH in series and $\\frac{10 \\times 40}{10 + 40} = 8$ mH in parallel. When two coils do share some of their field, the total comes out larger or smaller than these figures, depending on which way around each winding is connected. That sharing is called mutual inductance, and the [transformer](#lesson-transformers) is built on it.',
      },
      {
        type: 'figure',
        svg: FIG.seriesParallelL(),
        caption: 'The 10 mH and 40 mH inductors of the text, connected both ways. The rules are the ones for resistors, and the opposite of the ones for capacitors.',
      },
      { type: 'text', md: '## Energy in the magnetic field' },
      {
        type: 'text',
        md:
          'Building up the current takes work against the back-emf, and that energy is stored in the magnetic field. It comes back out when the current falls — which is exactly what drives the spark when the switch opens.',
      },
      {
        type: 'formula',
        tex: 'W = \\frac{1}{2}L\\,I^2',
        caption: 'Energy stored in an inductor carrying current I',
        where: [
          ['W', 'energy (J)'],
          ['L', 'inductance (H)'],
          ['I', 'current through the coil (A)'],
        ],
      },
      {
        type: 'figure',
        svg: FIG.energyParabola(),
        caption: 'The stored energy grows with the square of the current. Whatever is stored has to go somewhere when the current is interrupted, which is why a large coil carrying a large current is hard to switch off.',
      },
      { type: 'text', md: '## The L/R time constant' },
      {
        type: 'text',
        md:
          'When a DC source is connected to a coil and resistor, the current follows exactly the same universal curve as a charging capacitor’s voltage: 63 % of its final value $V/R$ after one time constant, practically all of it after five. A bigger inductance means more opposition to change (slower); a bigger resistance means a smaller final current that is reached sooner (faster).',
      },
      {
        type: 'formula',
        tex: '\\tau = \\frac{L}{R} \\quad\\quad i = \\frac{V}{R}\\left(1 - e^{-t/\\tau}\\right)',
        caption: 'Time constant of an RL circuit, and the rising current',
        where: [
          ['\\tau', 'time constant (s)'],
          ['R', 'total resistance in the current path, including the coil’s own wire (Ω)'],
          ['V/R', 'final, steady current'],
        ],
      },
      {
        type: 'example',
        title: 'Switching on an RL circuit',
        problem: 'A 0.5 H coil and 25 Ω of total resistance are connected to 10 V. Find τ, the final current, the current after one time constant and after 100 ms, and the energy stored at the end.',
        figure: { svg: FIG.rlExample(false), caption: 'The circuit: the 25 Ω stands for all the resistance in the loop, the coil’s own wire included.' },
        solved: { svg: FIG.rlExample(true), caption: 'The current climbs along the universal curve toward $V/R$: 63 % after one time constant, and within 1 % after five.' },
        steps: [
          '$\\tau = L/R = 0.5/25 = 0.02$ s = 20 ms.',
          'Final current: $I = V/R = 10/25 = 0.4$ A.',
          'After 1τ: $i = 0.632 \\times 0.4 = 0.253$ A.',
          '100 ms is 5τ: $i = 0.4(1 - e^{-5}) = 0.397$ A — essentially there.',
          'Stored energy: $W = \\frac{1}{2} \\times 0.5 \\times 0.4^2 = 0.04$ J.',
        ],
        answer: 'τ = 20 ms; 0.4 A final; 0.253 A at 20 ms; 0.397 A at 100 ms; 40 mJ',
      },
      {
        type: 'text',
        md:
          'When the supply is removed but the current still has a path to flow in (through the flyback diode described below, for instance), it dies away on the mirror-image curve, $i = I_0\\,e^{-t/\\tau}$: down to 37 % of its starting value $I_0$ after one time constant and practically zero after five. Here $R$ is the resistance of the path the decaying current takes. A real diode’s forward drop of about 0.7 V brings the current to zero a little sooner still.',
      },
      { type: 'text', md: '## The inductive kick' },
      {
        type: 'text',
        md:
          'Opening the switch tries to stop the current in an instant. The coil cannot allow that: the collapsing field induces whatever voltage it takes to keep the current flowing, and with $\\Delta t$ almost zero, $L\\,\\Delta i/\\Delta t$ is enormous. The voltage rises until something breaks down — usually the air between the switch contacts, which sparks. This [[inductive kick]] is put to good use in a car’s ignition coil and in boost converters. Elsewhere it is a menace: it pits relay contacts and destroys the transistors that switch coils.',
      },
      {
        type: 'example',
        title: 'How big is the kick?',
        problem: 'A 0.5 H coil carries 0.2 A. A transistor switches it off, and the current collapses in 50 µs. Estimate the voltage across the coil.',
        steps: [
          '$\\Delta i/\\Delta t = 0.2 / (50 \\times 10^{-6}) = 4000$ A/s.',
          '$v_L = 0.5 \\times 4000 = 2000$ V.',
          'A transistor rated for 40 V would be destroyed — from a circuit running on 12 V.',
        ],
        answer: 'About 2000 V',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Always fit a flyback diode',
        md: 'Put a diode across every relay coil, solenoid or motor winding driven from DC, connected so it is reverse-biased in normal operation (cathode to the positive side). When the switch opens, the coil’s current simply carries on around through the diode and dies away gently, and the voltage is clamped to under a volt above the supply. This [[flyback diode]] costs a few cents and saves a lot of dead transistors.',
      },
      {
        type: 'figure',
        svg: FIG.kick(),
        caption: 'Left: with no other path, the collapsing field drives the coil’s lower end far above the supply until the switch arcs. Middle and right: a diode across the coil, cathode to the positive side, does nothing while the switch is closed and gives the current a path the moment it opens.',
      },
      { type: 'text', md: '## Inductors and AC: inductive reactance' },
      {
        type: 'text',
        md:
          'With AC the current is changing all the time, so the coil is generating back-emf all the time. The faster the current changes — the higher the frequency — the stronger the opposition. This opposition is [[inductive reactance]], $X_L$, and it **rises** with frequency, the opposite of a capacitor.\n\n' +
          'The back-emf is largest when the current is changing fastest, at its zero crossings. So the voltage across the coil peaks a quarter-cycle before the current: in an inductor **voltage leads current by 90°**, or equivalently the current **lags** by 90° — the ELI in “ELI the ICE man”.',
      },
      {
        type: 'formula',
        tex: 'X_L = 2\\pi f L \\quad\\quad I = \\frac{V}{X_L}',
        caption: 'Inductive reactance and Ohm’s law',
        where: [
          ['X_L', 'inductive reactance, in ohms (Ω)'],
          ['f', 'frequency (Hz)'],
          ['L', 'inductance (H)'],
        ],
      },
      {
        type: 'sim',
        id: 'reactance-explorer',
        title: 'Reactance of an inductor',
        params: { comp: 'L', L: 0.1, f: 1000, range: 2000 },
        caption: 'Now the curve climbs: double the frequency and $X_L$ doubles. The dashed curve is the reactance of a 1 µF capacitor, falling the other way (switch **Compare C and L** off to hide it). On the scope the current now arrives *after* the voltage.',
      },
      {
        type: 'example',
        title: 'Reactance of a choke',
        problem: 'A 30 mH inductor is connected to a 5 V rms, 2 kHz source. Find $X_L$ and the current.',
        figure: { svg: FIG.sourceAndPart('L', false), caption: 'The circuit: the source and the inductor alone.' },
        solved: { svg: FIG.sourceAndPart('L', true), caption: 'Ohm’s law with the reactance in place of a resistance gives the current.' },
        steps: [
          '$X_L = 2\\pi f L = 2\\pi \\times 2000 \\times 0.03 = 377$ Ω.',
          '$I = V/X_L = 5/377 = 13.3$ mA rms.',
          'At 20 kHz the reactance would be 3.77 kΩ and the current only 1.33 mA: the inductor “chokes off” high frequencies.',
        ],
        answer: '$X_L \\approx 377$ Ω, $I \\approx 13.3$ mA',
      },
      {
        type: 'table',
        head: ['', 'Capacitor', 'Inductor'],
        rows: [
          ['Opposes changes in', 'voltage', 'current'],
          ['Stores energy in', 'electric field, $\\frac{1}{2}{C}{V}^2$', 'magnetic field, $\\frac{1}{2}{L}{I}^2$'],
          ['To steady DC (after settling)', 'open circuit', 'short circuit (just its wire resistance)'],
          ['Time constant', '$\\tau = {R}{C}$', '$\\tau = L/R$'],
          ['Reactance', '$X_C = 1/(2\\pi f C)$, falls with f', '$X_L = 2\\pi f L$, rises with f'],
          ['Phase', 'current leads voltage by 90° (ICE)', 'current lags voltage by 90° (ELI)'],
        ],
        caption: 'Capacitors and inductors are mirror images of each other',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Coming up: transformers',
        md: 'Wind a second coil on the same core and the changing field of the first induces a voltage in the second — mutual inductance. That is a transformer, and the ratio of the turns sets the ratio of the voltages. It is why AC rules power distribution, and [Transformers](#lesson-transformers) is the lesson on it. Before that, [Inductive reactance and RL circuits](#lesson-inductive-reactance) takes $X_L$ further, with a resistor in the circuit as well.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'What happens to the current through an inductor when the frequency of the applied AC voltage is increased (same voltage)?',
          choices: ['It increases', 'It decreases', 'It stays the same', 'It becomes DC'],
          answer: 1,
          explain: '$X_L = 2\\pi f L$ rises with frequency, so $I = V/X_L$ falls.',
        },
      },
      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'rl-rise', height: 400 }, title: 'Current building up in an inductor',
        caption: 'Click the switch and watch the current climb toward its final value with the time constant $L / R$. Open the switch and it dies away at the same rate.' },
      {
        type: 'keypoints',
        items: [
          'A changing current in a coil changes its own magnetic field, inducing a back-emf that opposes the change (Lenz’s law).',
          '$v_L = L\\,\\Delta i/\\Delta t$; one henry gives one volt for a change of one ampere per second.',
          'Inductance rises with $N^2$, coil area and core permeability, and falls with coil length; iron and ferrite cores can saturate.',
          'Inductors that do not share their fields add in series and combine by reciprocals in parallel, like resistors.',
          '$W = \\frac{1}{2}{L}{I}^2$ is stored in the magnetic field. RL current rises with $\\tau = L/R$, on the same universal curve as RC.',
          'Interrupting an inductor’s current produces a large voltage spike; protect switches with a flyback diode.',
          '$X_L = 2\\pi {f}{L}$ rises with frequency; in an inductor the current lags the voltage by 90°.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'According to Lenz’s law, the voltage induced in a coil by a change in its own current…',
        choices: ['helps the change along', 'opposes the change', 'is always zero', 'depends only on the steady current'],
        answer: 1,
        explain: 'The induced back-emf always acts against the change that produced it: it holds back a rising current and props up a falling one.',
      },
      {
        type: 'numeric',
        q: 'The current in a 50 mH coil changes at a rate of 400 A/s. What voltage is induced?',
        answer: 20,
        unit: 'V',
        calc: '50e-3*400',
        explain: '$v_L = L\\,\\Delta i/\\Delta t = 0.05 \\times 400 = 20$ V.',
      },
      {
        type: 'multi',
        q: 'Which changes **increase** the inductance of a coil? Select all that apply.',
        choices: ['More turns of wire', 'Inserting a ferrite core', 'Stretching the same turns over a longer length', 'Passing a larger steady current'],
        answer: [0, 1],
        explain: 'Inductance grows with $N^2$ and with core permeability. A longer coil has *less* inductance, and more current does not raise L (in a cored coil it can even reduce it by saturating the core).',
      },
      {
        type: 'tf',
        q: 'When the switch feeding an inductor is opened, the voltage across the coil can become many times the supply voltage.',
        answer: true,
        explain: 'The current is forced to change very quickly, so $L\\,\\Delta i/\\Delta t$ becomes large — the inductive kick. A flyback diode limits it.',
      },
      {
        type: 'numeric',
        q: 'A 2 H coil with a total circuit resistance of 40 Ω is switched onto a DC supply. What is the time constant?',
        answer: 0.05,
        unit: 's',
        calc: '2/40',
        explain: '$\\tau = L/R = 2/40 = 0.05$ s = 50 ms. The current reaches its final value after about 250 ms.',
      },
      {
        type: 'match',
        q: 'Match each description of a capacitor or an inductor with what it does.',
        pairs: [
          ['The reactance of a capacitor, as the frequency rises', 'falls'],
          ['The reactance of an inductor, as the frequency rises', 'rises'],
          ['The current in an inductor, compared with its voltage', 'lags by 90° (ELI)'],
          ['The current in a capacitor, compared with its voltage', 'leads by 90° (ICE)'],
        ],
        explain: 'Capacitors and inductors are duals: $X_C = 1/(2\\pi {f}{C})$ and $X_L = 2\\pi {f}{L}$, with opposite 90° phase shifts.',
      },
      {
        type: 'order',
        q: 'Put the events in order when a relay coil **with no diode** is switched off.',
        items: [
          'The switch opens and the current starts to fall',
          'The magnetic field collapses',
          'A large back-emf is induced, trying to keep the current flowing',
          'The voltage rises until the switch gap sparks over',
          'The stored energy is spent in the spark and the current stops',
        ],
        explain: 'The collapsing field induces whatever voltage it takes to keep current moving; without a diode, that path is a spark.',
      },
      {
        type: 'numeric',
        q: 'How much energy is stored in a 10 mH inductor carrying 3 A?',
        answer: 0.045,
        unit: 'J',
        calc: '0.5*10e-3*3^2',
        explain: '$W = \\frac{1}{2}{L}{I}^2 = 0.5 \\times 0.01 \\times 9 = 0.045$ J = 45 mJ.',
      },
      { type: 'gen', exercise: 'ind-reactance' },
      { type: 'gen', exercise: 'rl-tau' },
      {
        type: 'numeric',
        q: 'A 30 mH and a 60 mH inductor are connected in parallel, far enough apart that their fields do not interact. What is the total inductance?',
        answer: 0.02,
        unit: 'H',
        calc: '1/(1/30e-3+1/60e-3)',
        explain: '$L_T = \\frac{30 \\times 60}{30 + 60} = 20$ mH: less than the smaller of the two, as with resistors in parallel. In series they would give $30 + 60 = 90$ mH.',
      },
      {
        type: 'mcq',
        q: 'A coil is rewound on the same former with twice as many turns in the same length. Roughly what happens to its inductance?',
        choices: ['It halves', 'It stays the same', 'It doubles', 'It becomes four times as large'],
        answer: 3,
        explain: 'Inductance grows with $N^2$: twice the turns make twice the field for the same current, and that field links twice as many turns, so $L$ is $2^2 = 4$ times larger.',
      },
    ],
  });
})();
