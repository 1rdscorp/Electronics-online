/* AC & Reactive Circuits — lesson: Transformers (written in the magnetism pack, which owns the transformer sim) */
(function () {
  'use strict';
  const S = EL.magKit.svg;

  /** Vertical winding with n loops between y1 and y2. side −1 bulges right, +1 bulges left. */
  const wind = (x, y1, y2, n, side) => S.coil(x, y1, x, y2, n, { side, col: 'copper', w: 2.6 });
  const core = (x, y1, y2) => S.line(x, y1, x, y2, { col: 'ink', w: 2.2 }) + S.line(x + 6, y1, x + 6, y2, { col: 'ink', w: 2.2 });
  const dot = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="3.2" style="fill:var(--c-ink)"/>';

  /** Schematic symbols for four kinds of transformer. */
  function symbolsSvg() {
    let s = S.open(600, 210, 'Schematic symbols: iron-core transformer, center-tapped secondary, two secondaries, and an autotransformer');
    // 1: step-down
    let a = 40;
    s += S.line(a - 26, 40, a, 40) + wind(a, 40, 136, 6, -1) + S.line(a - 26, 136, a, 136);
    s += core(a + 26, 34, 142);
    s += S.line(a + 58, 64, a + 84, 64) + wind(a + 58, 64, 112, 3, 1) + S.line(a + 58, 112, a + 84, 112);
    s += dot(a + 8, 34) + dot(a + 50, 58);
    s += S.t(a + 30, 172, 'iron core,', { size: 12.5 }) + S.t(a + 30, 188, 'step-down', { size: 12.5 });
    // 2: center-tapped
    a = 190;
    s += S.line(a - 26, 40, a, 40) + wind(a, 40, 136, 6, -1) + S.line(a - 26, 136, a, 136);
    s += core(a + 26, 34, 142);
    s += S.line(a + 58, 40, a + 84, 40) + wind(a + 58, 40, 136, 6, 1) + S.line(a + 58, 136, a + 84, 136);
    s += S.line(a + 58, 88, a + 84, 88, { col: 'accent' }) + S.t(a + 88, 92, 'CT', { col: 'accent', size: 12, anchor: 'start' });
    s += S.t(a + 30, 172, 'center-tapped', { size: 12.5 }) + S.t(a + 30, 188, 'secondary', { size: 12.5 });
    // 3: two secondaries
    a = 345;
    s += S.line(a - 26, 40, a, 40) + wind(a, 40, 136, 6, -1) + S.line(a - 26, 136, a, 136);
    s += core(a + 26, 34, 142);
    s += S.line(a + 58, 34, a + 84, 34) + wind(a + 58, 34, 82, 3, 1) + S.line(a + 58, 82, a + 84, 82);
    s += S.line(a + 58, 94, a + 84, 94) + wind(a + 58, 94, 142, 3, 1) + S.line(a + 58, 142, a + 84, 142);
    s += S.t(a + 30, 172, 'two separate', { size: 12.5 }) + S.t(a + 30, 188, 'secondaries', { size: 12.5 });
    // 4: autotransformer
    a = 520;
    s += wind(a, 34, 142, 7, -1);
    s += S.line(a - 30, 34, a, 34) + S.line(a - 30, 142, a + 40, 142);
    s += S.line(a + 14, 80, a + 40, 80, { col: 'accent' });
    s += S.head(a + 15, 80, Math.PI, 'accent', 8);
    s += S.t(a + 6, 172, 'autotransformer', { size: 12.5 }) + S.t(a + 6, 188, '(one tapped winding)', { size: 12, col: 'muted', weight: 500 });
    return s + S.close();
  }

  /** Matching a loudspeaker to an amplifier with a transformer. */
  function matchSvg() {
    let s = S.open(580, 200, 'An output transformer makes an 8 ohm loudspeaker look like 800 ohms to the amplifier');
    s += S.rect(20, 50, 130, 90, { fill: 'panel', col: 'line', rx: 8, w: 1.5 });
    s += S.t(85, 84, 'amplifier', { size: 14 });
    s += S.t(85, 104, 'wants an', { size: 12.5, col: 'muted', weight: 500 });
    s += S.t(85, 120, '800 Ω load', { size: 12.5, col: 'muted', weight: 500 });
    s += S.line(150, 70, 230, 70) + S.line(150, 120, 230, 120);
    s += wind(230, 60, 130, 7, -1);
    s += core(254, 52, 138);
    s += wind(284, 78, 112, 2, 1);
    s += S.line(284, 78, 380, 78) + S.line(284, 112, 380, 112);
    // loudspeaker symbol
    s += S.rect(380, 72, 14, 46, { fill: 'panel', col: 'ink', w: 2 });
    s += S.path('M394 72 L420 50 L420 140 L394 118', { col: 'ink', w: 2, fill: 'none' });
    s += S.t(450, 100, '8 Ω', { size: 14, anchor: 'start' });
    s += S.t(257, 30, 'Np : Ns = 10 : 1', { size: 13.5, col: 'accent' });
    s += S.t(190, 170, 'looking in: 8 Ω × 10² = 800 Ω', { size: 13.5 });
    s += S.t(190, 188, '(matched)', { size: 12, col: 'good', weight: 500 });
    return s + S.close();
  }

  EL.lesson({
    id: 'transformers',
    subcategory: 'ac-circuits',
    title: 'Transformers',
    summary: 'Two windings sharing one magnetic core: mutual inductance, the turns ratio and what it does to voltage, current and impedance, losses and efficiency, isolation, center-tapped and multi-winding transformers, and working safely with line voltage.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain how mutual induction lets a transformer pass energy between windings that are not connected',
      'Use the turns ratio to find secondary voltage and current, and apply power in = power out',
      'Calculate the impedance a load presents through a transformer and use it for matching',
      'Identify transformer losses and calculate efficiency',
      'Describe isolation, center-tapped, multi-winding and autotransformers and use line-voltage transformers safely',
    ],
    references: [
      { book: 'grob', where: 'Chapter 19, Inductance (sections 19-5 to 19-10: mutual inductance, transformers, transformer ratings, impedance transformation, core losses, types of cores)' },
      { book: 'scherz', where: 'Chapter 3, Basic Electronic Circuit Components (3.8 Transformers, 3.8.1 to 3.8.6)' },
    ],
    tags: ['transformer', 'turns ratio', 'mutual inductance', 'step-up', 'step-down', 'impedance matching', 'isolation', 'center tap', 'efficiency'],
    blocks: [
      {
        type: 'text',
        md:
          'Wind two separate coils on the same iron core and feed an alternating current into one of them. The alternating flux it creates runs around the core and passes through the second coil too, so — by [Faraday’s law](#lesson-electromagnetic-induction) — a voltage is induced in the second coil. Energy crosses from one circuit to the other with **no electrical connection** between them, only shared flux. That is a [[transformer]].\n\n' +
          'The coil connected to the source is the **primary**; the one connected to the load is the **secondary**. Because the coupling relies on the flux *changing*, a transformer only works on AC (or on varying, pulsed currents). On steady DC the flux is constant, nothing is induced, and the primary is just a coil of wire with a low resistance across the supply.',
      },
      {
        type: 'sim',
        id: 'transformer-inside',
        caption: 'Change the turns on each winding and watch V2, then add a load and watch both currents. Compare the ideal and real models, and see what happens with too few primary turns.',
      },
      { type: 'text', md: '## Mutual inductance' },
      {
        type: 'text',
        md:
          'When a changing current in one coil induces a voltage in another, the two coils have [[mutual inductance]] $M$. Like self-inductance it is measured in henrys: two coils have 1 H of mutual inductance if a current changing at 1 A/s in one induces 1 V in the other. How much of one coil’s flux actually reaches the other is given by the [[coefficient of coupling]] $k$, from 0 (no shared flux) to 1 (all of it).',
      },
      {
        type: 'formula',
        tex: 'M = k\\sqrt{L_1 L_2}',
        caption: 'Mutual inductance of two coupled coils',
        where: [
          ['M', 'mutual inductance (H)'],
          ['k', 'coefficient of coupling, 0 to 1 — above 0.99 for windings on a closed iron core, much less for air-cored RF coils'],
          ['L_1, L_2', 'self-inductances of the two coils (H)'],
        ],
      },
      {
        type: 'example',
        title: 'Mutual inductance',
        problem: 'Two coils of 0.4 H and 0.1 H are wound so that 90 % of the flux of each links the other. What is their mutual inductance?',
        steps: ['$\\sqrt{L_1 L_2} = \\sqrt{0.4 \\times 0.1} = \\sqrt{0.04} = 0.2$ H.', '$M = k\\sqrt{L_1 L_2} = 0.9 \\times 0.2 = 0.18$ H.'],
        answer: '0.18 H',
      },
      { type: 'text', md: '## Voltage and the turns ratio' },
      {
        type: 'text',
        md:
          'In a well-made transformer practically all the flux links both windings, so **every turn of either winding has the same voltage induced in it**. The winding voltages are therefore in proportion to their numbers of turns. Fewer turns on the secondary give a lower voltage — a **step-down** transformer; more turns give a higher voltage — **step-up**.',
      },
      {
        type: 'formula',
        tex: '\\frac{V_s}{V_p} = \\frac{N_s}{N_p} \\qquad V_s = V_p \\cdot \\frac{N_s}{N_p}',
        caption: 'The voltage ratio equals the turns ratio',
        where: [
          ['V_p, V_s', 'primary and secondary voltages (both rms, or both peak)'],
          ['N_p, N_s', 'numbers of turns on the primary and secondary'],
        ],
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'Which way up is the turns ratio?',
        md: 'Books differ. Grob writes the [[turns ratio]] as $N_p : N_s$ (so a 10 : 1 transformer steps 120 V down to 12 V). Floyd defines it as $n = N_s/N_p$ (so the same transformer has $n = 0.1$, and a step-up transformer has $n > 1$). Neither is wrong — always check which one a datasheet or textbook means. In this course we say “$N_p : N_s$” and write the fraction out in full.',
      },
      {
        type: 'example',
        title: 'Secondary voltage',
        problem: 'A power transformer has 1000 turns on its 120 V primary and 200 turns on its secondary. What is the secondary voltage?',
        steps: ['$V_s = V_p \\cdot N_s/N_p = 120 \\times 200 / 1000$.', '$V_s = 24$ V. The turns ratio is 1000 : 200, or 5 : 1, step-down. Set the simulation above to 200 secondary turns and V2 reads the same.'],
        answer: '24 V',
      },
      {
        type: 'example',
        title: 'Choosing a turns ratio',
        problem: 'You need 9 V rms from a 120 V supply. What turns ratio is needed, and how many secondary turns if the primary has 800?',
        steps: ['$N_p/N_s = V_p/V_s = 120/9 = 13.3$, a 13.3 : 1 step-down.', '$N_s = N_p \\cdot V_s/V_p = 800 \\times 9/120 = 60$ turns.'],
        answer: '13.3 : 1; 60 turns',
      },
      { type: 'text', md: '## Current and power' },
      {
        type: 'text',
        md:
          'A transformer cannot create energy. If it steps the voltage down it must step the current **up** in the same proportion, so that (ideally) the power taken from the primary equals the power delivered by the secondary. The currents are in the **inverse** ratio of the turns.\n\n' +
          'This also explains how the primary “knows” about the load. With nothing connected, an ideal transformer draws no primary current at all. Connect a load and the secondary current sets up its own flux, which by Lenz’s law opposes the core flux; the primary immediately draws extra current to restore it. The primary current follows the load.',
      },
      {
        type: 'formula',
        tex: '\\frac{I_p}{I_s} = \\frac{N_s}{N_p} \\qquad V_p I_p = V_s I_s',
        caption: 'Current ratio of an ideal transformer: power in = power out',
        where: [
          ['I_p, I_s', 'primary and secondary currents (A)'],
          ['V_p I_p', 'power (or volt-amperes) into the primary'],
          ['V_s I_s', 'power (or volt-amperes) out of the secondary'],
        ],
      },
      {
        type: 'example',
        title: 'Primary current',
        problem: 'A 120 V to 12 V transformer supplies 2 A to a load. Ignoring losses, what current does the primary draw, and what power is transferred?',
        steps: [
          'Power out: $P = V_s I_s = 12 \\times 2 = 24$ W.',
          'Power in is the same: $I_p = 24 / 120 = 0.2$ A.',
          'Check with the ratio: $I_p = I_s \\cdot N_s/N_p = 2 \\times 12/120 = 0.2$ A = 200 mA.',
        ],
        answer: '200 mA; 24 W',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'A step-up transformer delivers more power from its secondary than it takes in at its primary.',
          answer: false,
          explain: 'It steps the voltage up but the current down by the same ratio. At best (an ideal transformer) power out equals power in; real transformers lose a little as heat.',
        },
      },
      { type: 'text', md: '## Impedance transformation and matching' },
      {
        type: 'text',
        md:
          'Seen from the primary, a load on the secondary looks like a different resistance. The voltage is multiplied by $N_p/N_s$ and the current divided by it, so the ratio $V/I$ — the resistance the source sees — is multiplied by $(N_p/N_s)^2$. This [[reflected impedance]] lets a transformer **match** a load to a source: maximum power transfer needs the load the source sees to equal the source’s own internal resistance.',
      },
      {
        type: 'formula',
        tex: 'Z_p = \\left(\\frac{N_p}{N_s}\\right)^2 Z_L \\qquad \\frac{N_p}{N_s} = \\sqrt{\\frac{Z_p}{Z_L}}',
        caption: 'Impedance seen at the primary, and the turns ratio needed to match',
        where: [
          ['Z_p', 'impedance seen looking into the primary (Ω)'],
          ['Z_L', 'load impedance connected to the secondary (Ω)'],
        ],
      },
      { type: 'figure', svg: matchSvg(), caption: 'Impedance matching: a 10 : 1 transformer makes an 8 Ω speaker look like 800 Ω.' },
      {
        type: 'example',
        title: 'Matching a loudspeaker',
        problem: 'An amplifier delivers its maximum power into 2 kΩ. What turns ratio is needed to drive an 8 Ω loudspeaker from it?',
        steps: ['$N_p/N_s = \\sqrt{Z_p/Z_L} = \\sqrt{2000/8} = \\sqrt{250}$.', '$N_p/N_s \\approx 15.8$, so a 15.8 : 1 step-down.', 'Check: $8 \\times 15.8^2 \\approx 2000$ Ω.'],
        answer: 'about 15.8 : 1',
      },
      {
        type: 'keys',
        calc: 'sqrt(2000/8)',
        title: 'On the calculator: the matching ratio, $N_p/N_s = \\sqrt{Z_p/Z_L}$',
        caption: 'Close the parenthesis after the 8, so the square root covers the whole fraction.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistake: forgetting the square',
        md: 'Voltage goes with the turns ratio, current goes against it, and impedance goes with its **square**. A 10 : 1 transformer turns 120 V into 12 V, and makes an 8 Ω load look like 800 Ω, not 80 Ω. Check which way you are looking, too: seen from the high-voltage side a load always looks **larger**; seen from the low-voltage side it looks smaller.',
      },
      { type: 'text', md: '## Losses and efficiency' },
      {
        type: 'table',
        head: ['Loss', 'Cause', 'Grows with', 'Reduced by'],
        rows: [
          ['[[Copper loss]]', 'Resistance of the windings: $I^2 R$', 'The square of the load current', 'Thicker wire'],
          ['Hysteresis loss', 'Taking the core around its B-H loop every cycle', 'Frequency, and the loop area', 'Soft steel or ferrite with a narrow loop'],
          ['Eddy-current loss', 'Currents induced in the core itself', 'The square of frequency and of lamination thickness', 'Thin insulated laminations, ferrite cores'],
          ['Leakage flux (costs voltage, not energy)', 'Flux that links only one winding acts as a small reactance in series, so the output voltage sags under load', 'Poor coupling', 'Winding the coils over each other on a closed core'],
        ],
        caption: 'Where the energy goes. Hysteresis and eddy-current losses together are the [[core loss]], present even with no load. Leakage flux turns nothing into heat, but it is one more reason a real transformer falls short of the ideal one.',
      },
      {
        type: 'formula',
        tex: '\\eta = \\frac{P_{out}}{P_{in}} \\times 100\\,\\% = \\frac{P_{out}}{P_{out} + P_{losses}} \\times 100\\,\\%',
        caption: 'Efficiency',
        where: [
          ['\\eta', 'efficiency (%)'],
          ['P_{out}', 'power delivered to the load (W)'],
          ['P_{losses}', 'copper loss + core loss (W)'],
        ],
      },
      {
        type: 'example',
        title: 'Efficiency',
        problem: 'A transformer delivers 48 W to its load. Its core loss is 1.5 W and its copper loss at this load is 2.5 W. What is its efficiency, and what power does it draw?',
        steps: ['$P_{in} = 48 + 1.5 + 2.5 = 52$ W.', '$\\eta = 48/52 \\times 100 = 92.3$ %.'],
        answer: '92.3 %; 52 W',
      },
      {
        type: 'text',
        md:
          'Large power transformers reach 99 % or better; small ones are typically 80–95 % efficient. Transformers are rated in **volt-amperes** (VA) rather than watts, because the heating of the windings depends on the current whatever the power factor of the load. A 50 VA, 12 V transformer can supply up to $50/12 \\approx 4.2$ A.',
      },
      {
        type: 'check',
        question: {
          type: 'multi',
          q: 'Which losses are present in a transformer even when **no load** is connected? Select all that apply.',
          choices: ['Hysteresis loss in the core', 'Eddy-current loss in the core', 'Copper loss due to the load current', 'Power dissipated in the load'],
          answer: [0, 1],
          explain: 'The core is magnetized back and forth whenever the primary is connected, so the core losses are always there. Copper loss due to the load current only appears when a load draws current (a tiny amount flows from the magnetizing current alone).',
        },
      },
      { type: 'text', md: '## Kinds of transformer' },
      { type: 'figure', svg: symbolsSvg(), caption: 'Circuit symbols. The two straight lines mean an iron core; the dots mark winding ends that go positive at the same moment.' },
      {
        type: 'text',
        md:
          '- **Isolation transformer** — usually 1 : 1. Its secondary has no connection to the power line’s ground or neutral, so touching one side of its output does not complete a path to ground. Service benches use one when working on line-powered equipment; [Electrical safety, grounding and ESD](#lesson-electrical-safety) explains what it does and does not protect you from.\n' +
          '- **Center-tapped** — the secondary has a connection halfway along it, giving two equal voltages in antiphase. Used in [full-wave rectifiers](#lesson-rectifiers) and for ± (split) supplies.\n' +
          '- **Multi-winding** — several separate secondaries on one core, for example 5 V and ±15 V from one power transformer.\n' +
          '- **Autotransformer** — a single winding with a tap. Part of the winding is shared by input and output, so it is smaller and cheaper, and an adjustable version (a variac) gives a variable AC supply — but it provides **no isolation**.\n' +
          '- **Cores**: laminated silicon steel at line frequency (60 Hz); ferrite in switch-mode supplies at tens or hundreds of kilohertz, where a much smaller transformer can pass the same power; air cores for radio frequencies.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Transformers and line voltage',
        md:
          '- The primary of a power transformer is at line voltage, 120 V: insulate and fuse it properly, keep fingers off its terminals, and unplug it before touching the wiring.\n' +
          '- A transformer works backward too. Feed 12 V into the secondary of a 120 V : 12 V transformer and the primary produces 120 V — never back-feed an unknown transformer.\n' +
          '- An **autotransformer** (variac) gives **no** isolation: its output is connected directly to the power line.\n' +
          '- An isolation transformer removes the ground path through you from one side, but touching **both** output terminals is still lethal.\n' +
          '- A current transformer (used to measure large currents) must never have its secondary open-circuited while current flows — it can generate a dangerously high voltage.',
      },
      {
        type: 'keypoints',
        items: [
          'A transformer couples two windings through a shared, changing flux: it works on AC, not on steady DC.',
          'Mutual inductance $M = k\\sqrt{L_1 L_2}$; iron-cored windings have $k$ close to 1.',
          'Voltage ratio = turns ratio: $V_s/V_p = N_s/N_p$. Step-down if $N_s < N_p$, step-up if $N_s > N_p$.',
          'Current ratio is the inverse: $I_p/I_s = N_s/N_p$; ideally power in = power out. The primary current follows the load.',
          'A load $Z_L$ seen through the transformer looks like $(N_p/N_s)^2 Z_L$ — used for impedance matching.',
          'Losses: copper ($I^2R$) and core (hysteresis and eddy currents); leakage flux costs output voltage, not energy. $\\eta = P_{out}/P_{in}$; ratings are in VA.',
          'Isolation, center-tapped, multi-winding and autotransformers serve different jobs; only a separate-winding transformer isolates.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why will a transformer not work on a steady DC supply?',
        choices: [
          'A steady current gives a steady flux, and an unchanging flux induces no voltage in the secondary',
          'DC cannot flow through a coil of wire',
          'The core would block the DC',
          'DC would make the turns ratio zero',
        ],
        answer: 0,
        explain: 'Induction needs a changing flux. On DC the primary is just a low resistance across the supply and may overheat.',
      },
      {
        type: 'numeric',
        q: 'A transformer has 500 primary turns and 2000 secondary turns. The primary is connected to 24 V AC. What is the secondary voltage?',
        answer: 96,
        unit: 'V',
        calc: '24*2000/500',
        explain: '$V_s = V_p \\cdot N_s/N_p = 24 \\times 2000/500 = 96$ V — a 1 : 4 step-up.',
      },
      {
        type: 'numeric',
        q: 'What turns ratio $N_p/N_s$ is needed to obtain 6 V from a 120 V supply?',
        answer: 20,
        tolerance: 0.01,
        calc: '120/6',
        explain: '$N_p/N_s = V_p/V_s = 120/6 = 20$, a 20 : 1 step-down.',
      },
      {
        type: 'numeric',
        q: 'An ideal 10 : 1 step-down transformer supplies 3 A to its load. What current flows in the primary?',
        answer: 0.3,
        unit: 'A',
        calc: '3*1/10',
        explain: '$I_p = I_s \\cdot N_s/N_p = 3 \\times 1/10 = 0.3$ A. The current goes down as the voltage goes up on the primary side.',
      },
      {
        type: 'numeric',
        q: 'A 4 Ω loudspeaker is connected to the secondary of a 12 : 1 transformer. What resistance does the amplifier see at the primary?',
        answer: 576,
        unit: 'Ω',
        calc: '12^2*4',
        explain: '$Z_p = (N_p/N_s)^2 Z_L = 12^2 \\times 4 = 576$ Ω.',
      },
      {
        type: 'tf',
        q: 'An ideal transformer with no load connected to its secondary draws no primary current.',
        answer: true,
        explain: 'With no secondary current there is nothing to supply, so an ideal transformer draws nothing. A real one draws a small magnetizing current and supplies its core losses.',
      },
      {
        type: 'numeric',
        q: 'A transformer takes 120 W from the power line and delivers 111 W to its load. What is its efficiency?',
        answer: 92.5,
        unit: '%',
        calc: '111/120*100',
        explain: '$\\eta = 111/120 \\times 100 = 92.5$ %. The missing 9 W heats the windings and the core.',
      },
      {
        type: 'match',
        q: 'Match each transformer with what it is used for.',
        pairs: [
          ['Isolation transformer', 'Separating equipment from the power line’s ground reference'],
          ['Center-tapped transformer', 'Full-wave rectifier or split ± supply'],
          ['Autotransformer (variac)', 'Adjustable AC voltage, with no isolation'],
          ['Ferrite-cored transformer', 'High-frequency switch-mode power supply'],
        ],
        explain: 'Only transformers with separate windings isolate; the autotransformer shares one winding between input and output.',
      },
      {
        type: 'mcq',
        q: 'Laminating the iron core of a transformer mainly reduces…',
        choices: ['eddy-current loss', 'copper loss', 'leakage inductance', 'the turns ratio'],
        answer: 0,
        explain: 'Thin insulated sheets confine the eddy currents to small loops. Copper loss depends on the winding resistance; hysteresis loss on the core material.',
      },
      { type: 'gen', exercise: 'transformer-secondary-voltage' },
      { type: 'gen', exercise: 'transformer-primary-current' },
      { type: 'gen', exercise: 'reflected-impedance' },
    ],
  });
})();
