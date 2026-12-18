/* Lesson: Electrical safety, grounding and ESD (analog / practical). */
(function () {
  'use strict';
  const S = EL.practicalKit.svg;
  const INK = 'var(--c-ink)', MUTED = 'var(--c-muted)', BAD = 'var(--c-bad)', GOOD = 'var(--c-good)';

  /* Insulated wires in US colors. Each is an ink-colored outline with the insulation color inside, so the black,
   * white, red and green wires all read on the light, dark and sepia pages. */
  const INSUL = { hot: '#1c1c1e', hot2: '#d23b3b', neutral: '#ffffff', ground: '#22a356' };
  const wire = (pts, kind) => S.W(pts, { color: INK, w: 5.6 }) + S.W(pts, { color: INSUL[kind], w: 3.2 });

  /** US split-phase service: utility transformer → main panel → hot, neutral and ground → an appliance with a metal case, and a fault path. */
  function wiringSvg() {
    let b = '';
    // utility transformer: a 240 V secondary with a grounded center tap
    b += S.rect(14, 40, 122, 176, { r: 10, color: 'var(--c-line)', fill: 'var(--c-panel)' });
    b += S.t(75, 30, 'utility transformer', { size: 12, color: MUTED });
    let d = 'M100 62';
    for (let k = 0; k < 6; k++) d += ' a10 10 0 0 0 0 20';
    b += S.path(d, { color: 'var(--c-copper)', w: 2.6 });
    b += S.t(56, 96, '120 V', { size: 11.5, color: MUTED }) + S.t(56, 156, '120 V', { size: 11.5, color: MUTED });
    b += S.t(30, 126, '240 V', { size: 11.5, color: MUTED, anchor: 'start' });
    // main service panel
    b += S.rect(186, 40, 128, 196, { r: 10, color: 'var(--c-line)', fill: 'var(--c-panel)' });
    b += S.t(250, 30, 'main service panel', { size: 12, color: MUTED });
    // ground rod at the panel and the ground at the transformer
    b += S.L(160, 122, 160, 142, { color: GOOD }) + S.earth(160, 152, { stem: 10, color: GOOD });
    b += S.L(216, 214, 216, 246, { color: GOOD }) + S.earth(216, 256, { stem: 10, color: GOOD });
    b += S.t(232, 266, 'ground rod', { size: 11, color: MUTED, anchor: 'start' });
    // the conductors
    b += wire([[100, 182], [206, 182]], 'hot2');
    b += S.head(214, 182, 0, INK, 9);
    b += S.t(220, 178, 'to 240 V', { size: 10.5, color: MUTED, anchor: 'start' }) + S.t(220, 191, 'breakers', { size: 10.5, color: MUTED, anchor: 'start' });
    b += wire([[100, 122], [560, 122]], 'neutral');
    b += wire([[216, 214], [560, 214], [560, 204]], 'ground');
    b += wire([[284, 128], [284, 208]], 'ground');
    b += wire([[100, 62], [480, 62]], 'hot');
    // breaker, neutral bar and ground bar
    b += S.rect(208, 51, 58, 22, { r: 4, color: INK, w: 1.8, fill: 'var(--c-panel)' }) + S.t(237, 66.5, '15 A', { size: 11.5 });
    b += S.t(237, 88, 'breaker', { size: 10.5, color: MUTED });
    b += S.rect(266, 115, 36, 14, { r: 2, color: INK, w: 1.6, fill: 'var(--c-metal)' });
    b += S.rect(200, 207, 102, 14, { r: 2, color: INK, w: 1.6, fill: 'var(--c-metal)' });
    b += S.t(196, 112, 'neutral bar', { size: 10.5, color: MUTED, anchor: 'start' });
    b += S.t(226, 234, 'ground bar', { size: 10.5, color: MUTED, anchor: 'start' });
    b += S.t(278, 160, 'bond', { size: 10.5, color: MUTED, anchor: 'end' });
    // conductor names
    b += S.t(326, 50, 'hot (black), 120 V', { size: 11.5, color: INK, anchor: 'start' });
    b += S.t(326, 110, 'neutral (white), near 0 V', { size: 11.5, color: INK, anchor: 'start' });
    b += S.t(326, 234, 'ground (green or bare): no current unless there is a fault', { size: 11.5, color: GOOD, anchor: 'start' });
    b += S.t(142, 176, 'second hot', { size: 10.5, color: MUTED }) + S.t(142, 198, '(red)', { size: 10.5, color: MUTED });
    // appliance with a metal case
    b += S.rect(480, 30, 190, 174, { r: 12, color: 'var(--c-metal)', w: 5, fill: 'none' });
    b += S.t(575, 22, 'metal case', { size: 12, color: MUTED });
    b += wire([[480, 62], [610, 62]], 'hot');
    b += S.L(610, 62, 610, 72) + S.res(610, 72, 610, 112, { len: 34 }) + S.L(610, 112, 610, 122);
    b += wire([[560, 122], [610, 122]], 'neutral');
    b += S.t(626, 96, 'heater', { size: 12, color: INK, anchor: 'start' });
    b += S.dot(560, 204, 4.5, GOOD);
    // a fault: the hot wire touches the case
    b += S.path('M530 64 L530 150 L483 166', { color: BAD, w: 2.6, dash: '6 4' });
    b += S.t(536, 150, '✕ fault', { size: 12, color: BAD, anchor: 'start' });
    b += S.path('M548 198 L548 206 L292 206 L292 132 L112 132', { color: BAD, w: 2, dash: '3 4' });
    b += S.t(350, 290, 'fault current: case → ground wire → bond in the panel → neutral → transformer. It is large, so the breaker trips fast.', { size: 12, color: BAD });
    return S.svg(700, 304, b, 'A US split-phase service: a utility transformer with a grounded center tap, the main panel with its breaker, neutral bar, ground bar and bond, and hot, neutral and ground wires to an appliance with a metal case, with the path of a fault current');
  }

  /** A US 120 V grounded outlet (NEMA 5-15), a three-prong plug and a polarized two-prong plug. */
  function outletSvg() {
    let b = '';
    const PLASTIC = '#f1ece0', EDGE = '#8d8776', HOLE = '#2b2925', BRASS = '#c9a24a';
    // the receptacle face
    b += S.rect(40, 40, 120, 150, { r: 22, color: EDGE, w: 2, fill: PLASTIC });
    b += S.rect(72, 72, 9, 40, { r: 1.5, fill: HOLE });
    b += S.rect(120, 78, 9, 30, { r: 1.5, fill: HOLE });
    b += S.path('M90 158 L90 146 a10 10 0 0 1 20 0 L110 158 Z', { fill: HOLE, color: HOLE, w: 1 });
    b += S.t(100, 26, 'outlet (receptacle)', { size: 12.5 });
    b += S.L(72, 92, 22, 92, { color: MUTED, w: 1.2 }) + S.L(129, 92, 178, 92, { color: MUTED, w: 1.2 }) + S.L(110, 152, 178, 152, { color: MUTED, w: 1.2 });
    b += S.t(22, 210, 'neutral: the longer slot', { size: 11.5, anchor: 'start' }) + S.t(22, 225, 'white wire, silver screw', { size: 10.5, weight: 500, color: MUTED, anchor: 'start' });
    b += S.L(22, 92, 22, 198, { color: MUTED, w: 1.2 });
    b += S.t(184, 88, 'hot: the shorter slot', { size: 11.5, anchor: 'start' }) + S.t(184, 103, 'black wire, brass screw', { size: 10.5, weight: 500, color: MUTED, anchor: 'start' });
    b += S.t(184, 148, 'ground: the round hole', { size: 11.5, color: GOOD, anchor: 'start' }) + S.t(184, 163, 'green or bare wire, green screw', { size: 10.5, weight: 500, color: MUTED, anchor: 'start' });
    // three-prong plug, seen from the prong end (a mirror image of the outlet)
    const px = 440;
    b += S.rect(px - 46, 52, 92, 110, { r: 26, color: EDGE, w: 2, fill: '#3a3d44' });
    b += S.rect(px - 26, 78, 8, 28, { r: 1, fill: BRASS, color: '#7d6325', w: 1 });
    b += S.rect(px + 18, 78, 8, 28, { r: 1, fill: BRASS, color: '#7d6325', w: 1 });
    b += '<circle cx="' + px + '" cy="134" r="8" style="fill:' + BRASS + ';stroke:#7d6325;stroke-width:1"/>';
    b += S.t(px, 26, 'three-prong plug', { size: 12.5 });
    b += S.t(px, 184, 'the round pin grounds', { size: 11, weight: 500, color: MUTED }) + S.t(px, 198, 'the metal case', { size: 11, weight: 500, color: MUTED });
    // polarized two-prong plug
    const qx = 600;
    b += S.rect(qx - 42, 62, 84, 84, { r: 22, color: EDGE, w: 2, fill: '#3a3d44' });
    b += S.rect(qx - 26, 88, 8, 26, { r: 1, fill: BRASS, color: '#7d6325', w: 1 });
    b += S.rect(qx + 18, 82, 8, 38, { r: 1, fill: BRASS, color: '#7d6325', w: 1 });
    b += S.t(qx, 26, 'polarized plug', { size: 12.5 });
    b += S.t(qx, 184, 'the wide blade is neutral:', { size: 11, weight: 500, color: MUTED }) + S.t(qx, 198, 'it fits only one way', { size: 11, weight: 500, color: MUTED });
    return S.svg(700, 236, b, 'A US 120 volt grounded outlet with its longer neutral slot, shorter hot slot and round ground hole, beside a three-prong grounded plug and a polarized two-prong plug seen from the prong end');
  }

  /** Isolation transformer: one secondary lead touched, no return path through ground. */
  function isolationSvg() {
    let b = '';
    b += S.t(92, 24, '120 V line', { size: 12, color: MUTED });
    b += S.L(40, 50, 150, 50, { color: 'var(--c-wire)' }) + S.L(40, 170, 150, 170);
    b += S.t(92, 44, 'hot', { size: 12, color: BAD }) + S.t(92, 164, 'neutral', { size: 12, color: MUTED });
    b += S.L(40, 170, 40, 200) + S.earth(40, 212, { stem: 12 });
    // the two windings
    let p = 'M150 60', q = 'M230 60';
    for (let k = 0; k < 5; k++) { p += ' a10 10 0 0 1 0 20'; q += ' a10 10 0 0 0 0 20'; }
    b += S.L(150, 50, 150, 60) + S.path(p, { color: 'var(--c-copper)', w: 2.4 }) + S.L(150, 160, 150, 170);
    b += S.L(230, 50, 230, 60) + S.path(q, { color: 'var(--c-copper)', w: 2.4 }) + S.L(230, 160, 230, 170);
    b += S.L(184, 54, 184, 166, { color: INK, w: 2 }) + S.L(196, 54, 196, 166, { color: INK, w: 2 });
    b += S.t(190, 196, '1 : 1', { size: 12, color: MUTED });
    b += S.L(230, 50, 380, 50) + S.L(230, 170, 380, 170);
    b += S.t(318, 24, 'isolated secondary: not tied to ground', { size: 12, color: MUTED });
    b += S.rect(380, 30, 110, 160, { r: 10, color: 'var(--c-line)', fill: 'var(--c-panel)' });
    b += S.t(435, 114, 'equipment', { size: 12.5 });
    // person touching one lead, feet on a grounded floor
    b += S.circ(330, 92, 10, { color: MUTED, fill: 'var(--c-panel)' });
    b += S.L(330, 102, 330, 150, { color: MUTED, w: 6 }) + S.L(330, 112, 318, 50, { color: MUTED, w: 5 }) + S.L(330, 150, 320, 200, { color: MUTED, w: 5 }) + S.L(330, 150, 340, 200, { color: MUTED, w: 5 });
    b += S.dot(318, 50, 4, BAD);
    b += S.L(300, 206, 360, 206, { color: MUTED }) + S.earth(330, 218, { stem: 12 });
    b += S.path('M342 196 Q300 236 52 214', { color: GOOD, w: 1.8, dash: '4 4' });
    b += S.t(204, 248, '✕ no path back to the secondary through ground: almost no current', { size: 12, color: GOOD });
    return S.svg(510, 262, b, 'An isolation transformer: touching one secondary lead while standing on a grounded floor gives no return path');
  }

  /** The ground symbols. */
  function groundSvg() {
    let b = '';
    const items = [
      [70, 'earth ground', S.earth],
      [210, 'safety (equipment) ground', S.pe],
      [350, 'chassis ground', S.chassis],
      [490, 'signal ground', S.signal],
    ];
    items.forEach(([x, name, fn]) => {
      b += S.L(x, 24, x, 48, { color: 'var(--c-wire)' });
      b += fn(x, 58, { stem: 10 });
      b += S.t(x, 104, name, { size: 12.5 });
    });
    return S.svg(560, 116, b, 'Symbols for earth ground, safety or equipment ground, chassis ground and signal ground');
  }

  EL.lesson({
    id: 'electrical-safety',
    subcategory: 'practical',
    title: 'Electrical safety, grounding and ESD',
    summary: 'How current harms the body and why voltage, skin and path matter; hot, neutral and ground in a 120 V home; what breakers, GFCIs, double insulation and isolation transformers do; earth, chassis and signal ground; stored charge, battery short circuits and electrostatic discharge; and the rules of a safe bench.',
    level: 'beginner',
    minutes: 55,
    objectives: [
      'Explain how current harms the body and estimate a shock current from the touch voltage and the body’s resistance',
      'Describe hot, neutral and ground in a US 120/240 V home, and what circuit breakers, GFCIs, the ground wire and double insulation each protect against',
      'Explain what an isolation transformer does and does not do, and why a scope’s ground connection must never be defeated',
      'Tell earth, chassis and signal ground apart and recognize a ground loop',
      'Make stored charge and battery short circuits safe, and protect components from electrostatic discharge',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 7, Hands-on Electronics (7.1 Safety: 7.1.1 Lecture on Safety, 7.1.2 Damaging Components with Electrostatic Discharge, 7.1.3 Component Handling Precautions; 7.5.12 Isolation Transformers)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.10 Grounds: 2.10.1 Earth Ground, 2.10.2 Different Types of Ground Symbols, 2.10.3 Loose Ends on Grounding; 2.22 Mains Power)' },
      { book: 'scherz', where: 'Chapter 3, Basic Electronic Circuit Components (3.8.4 Circuit Isolation and the Isolation Transformer); Appendix A, Power Distribution and Home Wiring (A.1–A.4)' },
      { book: 'maini', where: 'Chapter 5, Logic Families (5.11 Guidelines to Handling and Using CMOS Devices)' },
      { book: 'floyd', where: 'Chapter 1, Quantities and Units (1–5 Electrical Safety); Chapter 2, Voltage, Current, and Resistance (2–6 The Electric Circuit: earth ground and reference ground)' },
      { book: 'grob', where: 'Chapter 3, Ohm’s Law (3–11 Electric Shock)' },
    ],
    tags: ['safety', 'electric shock', 'let-go current', 'fibrillation', 'ground', 'grounding', 'hot', 'neutral', 'outlet', 'receptacle', 'split-phase', '120 V', 'gfci', 'afci', 'circuit breaker', 'fuse', 'earth', 'rcd', 'isolation transformer', 'double insulation', 'esd', 'wrist strap', 'bleeder resistor', 'ground loop'],
    blocks: [
      {
        type: 'text',
        md:
          'Electricity does not reach out and grab people. What hurts is **current flowing through the body**, and current only flows when your body completes a circuit: one part of you touches a conductor at one potential and another part touches something at a different potential. ' +
          'Then you are simply a resistor in that circuit, and Ohm’s law decides how much current flows.\n\n' +
          'That single idea explains almost every safety rule on an electronics bench. Keep the voltage low, keep the resistance of any path through you high, make sure faults send their current somewhere other than through you, and switch off before you touch.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'This course never asks you to work on live household wiring',
        md: 'Household wiring is explained here so that you understand the protection around you, not so that you can work on it. An ordinary 120 V outlet can kill. Leave the wiring of a building to a licensed electrician and the inside of line-powered equipment to people trained for it, and build your own circuits from low-voltage supplies and batteries.',
      },
      { type: 'text', md: '## How current harms the body' },
      {
        type: 'text',
        md:
          'Current through the body does three kinds of damage:\n\n' +
          '* **It stimulates nerves and muscles.** Small currents tingle; larger ones make muscles contract hard. The muscles that close your hand are stronger than those that open it, so a person gripping an energized conductor may be unable to let go. The highest current at which a person can still release their grip is the **[[let-go current]]**.\n' +
          '* **It upsets the heart.** A current through the chest can throw the heart into **[[ventricular fibrillation]]**: its muscle twitches out of step and stops pumping blood. Without a defibrillator this is usually fatal within minutes.\n' +
          '* **It heats tissue.** Large currents burn the skin where they enter and leave, and can cook tissue deep inside, often far worse than the marks on the skin suggest.\n\n' +
          'How much harm a current does depends on its **size**, its **path** (across the chest is the worst), how **long** it lasts and its **frequency**. Power-line frequency, 60 Hz in North America, is unfortunately close to the worst case for the heart. Direct current needs roughly two to four times as much current to cause fibrillation, but it still burns and still kills.',
      },
      {
        type: 'table',
        head: ['Current (60 Hz AC, hand to feet, adult)', 'Typical effect'],
        rows: [
          ['below about 0.5 mA', 'not felt'],
          ['0.5–5 mA', 'a tingle, rising to a painful shock; you can still let go'],
          ['about 5–20 mA', 'muscles clamp: the most sensitive adults cannot let go at about 6 mA, the average adult at 10–16 mA; breathing becomes hard'],
          ['about 20–50 mA', 'severe pain and strong contractions; breathing may stop while the current flows'],
          ['about 50 mA and up, for a second or more', 'ventricular fibrillation becomes possible'],
          ['several hundred mA, even briefly', 'fibrillation likely; for a shock of 0.1 s the threshold is roughly 500 mA'],
          ['above about 1 A', 'the heart may stop outright; deep burns'],
        ],
        caption: 'Rough thresholds for adults. They vary from person to person, and textbooks quote different figures for the same effect (50 to 100 mA for fibrillation, for example), so treat them as order-of-magnitude guides, never as a safe limit.',
      },
      { type: 'text', md: '## Your body as a resistor' },
      {
        type: 'text',
        md:
          'To a current, your body is three resistances in series: the **skin** where the current enters, the **inside** of the body, and the skin (or shoes and floor) where it leaves. The inside, full of salty fluid, is a fairly good conductor: a few hundred ohms from hand to hand. The skin is what normally protects you.\n\n' +
          '* **Dry, thick skin** with a light touch can be tens or hundreds of kilohms.\n' +
          '* **Wet or sweaty skin** loses most of that: water fills the pores.\n' +
          '* **A firm grip** on a large conductor gives a big contact area and a low resistance.\n' +
          '* **Higher voltages break the skin down**: at roughly 100 V and above its resistance collapses, so the body as a whole drops to between one and two kilohms.\n\n' +
          'That is why a 9 V battery on dry fingers is harmless, while the same skin offers little protection against the 120 V of a wall outlet.',
      },
      {
        type: 'formula',
        tex: 'I = \\frac{V}{R_{skin,1} + R_{inside} + R_{skin,2}}',
        caption: 'The current through the body is Ohm’s law with the body’s three resistances in series.',
        where: [['I', 'current through the body, in amperes'], ['V', 'the touch voltage: the difference in potential between the two points you touch'], ['R_{skin,1}, R_{skin,2}', 'resistance of the skin (or shoes and floor) at each contact'], ['R_{inside}', 'resistance of the inside of the body along the path, a few hundred ohms']],
      },
      { type: 'sim', id: 'body-current', caption: 'It starts at the 120 V of a wall outlet. Change the voltage, the skin and the path. The numbers come from a rough, cautious model: real people vary by a factor of two or more.' },
      {
        type: 'example',
        title: 'A wet hand on a hot wire',
        problem: 'Someone with wet hands grips a hot conductor at 120 V AC in one hand and a grounded metal pipe in the other. Take each wet hand contact as about 400 Ω and the inside of the body, hand to hand, as 650 Ω. Estimate the current and judge it.',
        steps: [
          'Add the resistances in series: $Z$ = 400 + 650 + 400 = 1450 Ω.',
          'Ohm’s law: $I = V/Z$ = 120 V / 1450 Ω = **0.083 A**, or 83 mA.',
          'That is well above the 50 mA at which fibrillation becomes possible for a shock lasting a second, and far above the level at which the hand can let go. The path runs straight across the chest.',
          'The current returns through ground, not through the neutral, so a GFCI would see it and open the circuit within a few hundredths of a second. Without one, a shock this size can kill.',
        ],
        answer: 'About 83 mA from an ordinary 120 V outlet: a potentially lethal shock. Only a fast GFCI makes survival likely.',
      },
      { type: 'keys', calc: '120/(400+650+400)', unit: 'A', title: 'On the calculator: $I = 120/(400 + 650 + 400)$', caption: 'Key the whole sum in one line; the parentheses add the resistances first.' },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'With sweaty hands, the resistance from one hand to the other is about 2.5 kΩ at 50 V. What current flows if those hands touch the two terminals of a 50 V DC supply?',
          answer: 0.02,
          unit: 'A',
          tolerance: 0.02,
          calc: '50/2500',
          explain: '$I = V/R$ = 50 V / 2500 Ω = 0.02 A = 20 mA. That is well above the let-go level for AC, and enough to hurt with DC. This is why even “low” bench voltages deserve respect when the skin is wet.',
        },
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Low voltage is the first line of defense',
        md: 'Safety rules draw the line for a shock hazard at a few tens of volts. US workplace rules treat anything of 50 V or more as hazardous, and product standards allow touchable circuits only up to about 30 V AC or 60 V DC in dry conditions, and about half of that where it is wet. A bench of circuits running from 5–24 V supplies is safe to touch for that reason. The danger comes back with line-powered equipment, large capacitors and big batteries.',
      },
      { type: 'text', md: '## Household wiring: hot, neutral and ground' },
      {
        type: 'text',
        md:
          'Power reaches a US home from a utility transformer on a pole or a concrete pad. Its secondary winding gives 240 V from end to end and has a **center tap**, which is connected to the earth at the transformer. Three wires come into the house: the center tap is the **[[neutral]]**, and each end of the winding is a **[[hot wire|hot]]** leg. ' +
          'From either hot leg to the neutral there is **120 V** RMS at 60 Hz, a peak of about 170 V; between the two hot legs there is **240 V**. This is the **[[split-phase service]]**. Ordinary outlets and lights use one hot leg and the neutral; large appliances such as ranges, dryers and water heaters use both hot legs for 240 V.\n\n' +
          'At the main service panel the neutral is bonded to a ground rod, so it sits close to the potential of the soil and of everything connected to it. Every hot wire is therefore about 120 V above everything grounded around you: water pipes, faucets, damp concrete floors, the metal cases of grounded appliances. Touch a hot wire and any of those together and you complete a circuit.\n\n' +
          'A third conductor, the **[[equipment ground]]** (the *ground wire*), connects the exposed metal parts of an appliance back to the panel, where it joins the neutral. In normal use it carries no current at all. Its job is to make a fault harmless: if a hot wire touches the metal case, a large current flows down the ground wire instead of through someone touching the case, and the circuit breaker trips.\n\n' +
          '* **Hot** (black; red for the second leg): 120 V to neutral and to ground. Switches, fuses and breakers go in the hot wire.\n' +
          '* **Neutral** (white): close to ground potential, but it carries the whole load current, and a loose connection can leave it far from 0 V. Never treat it as safe.\n' +
          '* **Ground** (green or bare copper): the safety conductor. Never cut it, never break the round ground pin off a plug, and never use a three-to-two-prong adapter to get around a missing ground.\n\n' +
          'Most other countries supply 230 V at 50 Hz and use other names and colors: the hot conductor is called *live* or *line* (brown), the neutral is blue, and the ground is called *earth* (green and yellow).',
      },
      { type: 'figure', svg: wiringSvg(), caption: 'A US split-phase service. Each hot leg is 120 V from the grounded neutral. A fault from hot to the metal case sends a large current back through the ground wire and the bond in the panel, which trips the breaker quickly.' },
      {
        type: 'text',
        md:
          '**Branch circuits, outlets and plugs.** From the panel, each branch circuit has its own [[circuit breaker]]: **15 A** on 14 AWG copper wire, or **20 A** on 12 AWG, for ordinary outlets and lights. The breaker is sized to protect that wire in the wall, not whatever is plugged in. A US plug has no fuse in it, so a thin lamp cord or a light-duty extension cord relies on a 15 A or 20 A breaker that will let it overheat without tripping. ' +
          'A 1500 W space heater draws 1500 W / 120 V = 12.5 A, most of what a 15 A circuit can supply: plug it straight into the wall, never into a thin extension cord or a crowded power strip.\n\n' +
          'A grounded outlet (*receptacle*) has three openings. With the ground hole at the bottom, the **longer slot on the left is neutral**, the **shorter slot on the right is hot**, and the **round hole is ground**. A three-prong plug brings the ground wire to the appliance’s metal case. A **polarized** two-prong plug has one wide blade, so it fits only one way and the appliance’s switch ends up in the hot wire. Polarized plugs are used on lamps and on **[[double insulation|double-insulated]]** tools, which need no ground.',
      },
      { type: 'figure', svg: outletSvg(), caption: 'A US 120 V, 15 A grounded outlet, and the two plugs that fit it. The plugs are drawn from the prong end, so they are mirror images of the outlet.' },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 1500 W space heater and a 600 W microwave oven are plugged into outlets on the same 120 V, 15 A branch circuit. What total current would they draw together?',
          answer: 17.5,
          unit: 'A',
          tolerance: 0.02,
          calc: '(1500+600)/120',
          explain: '$I = P/V$ = 2100 W / 120 V = 17.5 A. That is more than the 15 A the wire is protected for, so the breaker trips after a short while. It is doing its job: move one of the loads to another circuit instead of resetting it again and again.',
        },
      },
      { type: 'text', md: '## What each protective device does' },
      {
        type: 'table',
        head: ['Protection', 'What it does', 'What it does not do'],
        rows: [
          ['Circuit breaker (or fuse)', 'Opens when the current exceeds its rating for long enough (15 A or 20 A on a household branch circuit): protects the **wiring** from overheating and fire.', 'It needs amperes to act, so it does nothing for a person carrying 100 mA.'],
          ['Equipment ground (the third prong)', 'Holds exposed metal near ground potential; a hot-to-case fault becomes a big current that trips the breaker.', 'It cannot help if the ground wire is broken or missing, or if the fault does not touch grounded metal.'],
          ['[[GFCI]] (ground-fault circuit interrupter)', 'Compares the hot and neutral currents and opens the circuit when they differ by about 5 mA (it must trip at 6 mA and must not trip below 4 mA). It is built into outlets with TEST and RESET buttons, or into a breaker.', 'It cannot see a current that flows from hot to neutral through a person: that current goes out and comes back like any load.'],
          ['[[Double insulation]] (the ▣ mark)', 'Two separate layers of insulation, so no single failure can make an exposed part hot. No ground wire is needed, so the tool has a two-prong plug.', 'It relies on the insulation staying intact: a cracked case or a pinched cord defeats it.'],
        ],
        caption: 'The layers of protection on the power line. Breakers and fuses protect wiring; grounding, GFCIs and double insulation protect people.',
      },
      {
        type: 'formula',
        tex: 'I_{\\Delta} = I_{hot} - I_N',
        caption: 'A GFCI measures the ground-fault (or residual) current: whatever goes out on the hot wire and does not come back on the neutral must be returning another way, perhaps through someone.',
        where: [['I_{\\Delta}', 'the ground-fault current, also called the residual or leakage current'], ['I_{hot}', 'current in the hot conductor'], ['I_N', 'current in the neutral conductor']],
      },
      { type: 'sim', id: 'rcd-trip', caption: 'Inside a GFCI, slowed 25 times. Try the person touching hot and neutral: the GFCI cannot help.' },
      {
        type: 'text',
        md:
          'A GFCI does not make a shock smaller; it makes it **shorter**. Its trip level of about 5 mA sits at the let-go threshold of the most sensitive adults, far below the current that causes fibrillation. The bigger the imbalance, the faster it must open: within about a second at 20 mA and within a few hundredths of a second for a heavy fault, and in practice most open that fast for any fault above their threshold. A current that would cause fibrillation in a second is very unlikely to do so in 25 ms.\n\n' +
          'Building codes call for GFCI protection where people are likely to be wet or well grounded: bathrooms, kitchens, garages, basements and outdoor outlets. Every GFCI has a **TEST** button that makes a small imbalance on purpose; press it once a month, as its maker asks, to check that the mechanism still trips. Outside North America the same device is called a residual-current device (RCD) and is usually set to 30 mA.\n\n' +
          'An **[[AFCI]]** (arc-fault circuit interrupter) is a different device. It watches for the electrical signature of arcing in damaged wiring and trips to prevent a fire; it is not shock protection.',
      },
      { type: 'text', md: '## Isolation transformers' },
      {
        type: 'text',
        md:
          'An **[[isolation transformer]]** has a 1:1 ratio and two separately insulated windings. Its output has the same 120 V as the line, but neither output wire is connected to ground. ' +
          'If you touch **one** output wire while standing on a grounded floor, there is no path back to the other end of the secondary through ground, so almost no current flows. That is a real protection against the most common kind of shock.\n\n' +
          'It is not magic, though:\n\n' +
          '* Touch **both** output wires and you get the full voltage across you, exactly as from a wall outlet.\n' +
          '* A GFCI upstream can no longer see faults on the isolated side, because current there never returns through ground.\n' +
          '* Leakage through the transformer’s own capacitance and through connected equipment slowly erodes the isolation.\n' +
          '* A **variable autotransformer** (variac) is not isolating at all: its output shares a winding with the line.',
      },
      { type: 'figure', svg: isolationSvg(), caption: 'With an isolation transformer, a single touch on one output lead finds no return path through ground. A touch across both leads is as dangerous as ever.' },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Never “float” an oscilloscope',
        md: 'On an ordinary bench scope the probe ground clips and the BNC shells are joined, through the scope’s power cord, to the safety ground of the wall outlet (earth ground). Clipping a ground lead onto a point that is not at earth-ground potential (almost anything inside line-connected equipment) is a short circuit through the probe lead. The tempting cure, defeating the scope’s ground with a two-prong adapter or by breaking off the ground pin so that it floats, is deadly: the whole metal case and every connector then sit at whatever voltage the ground clip touches. Keep the scope grounded and use a **differential probe**, or two channels subtracted (A − B), or an instrument with isolated inputs; those trained for line-voltage work power the circuit under test from an isolation transformer. See [using the oscilloscope](#lesson-oscilloscope).',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A circuit is powered from an isolation transformer. You touch one of its output wires while standing barefoot on a concrete floor. What happens?',
          choices: [
            'Very little current flows, because there is no return path to the other end of the secondary through ground',
            'The full shock current flows through you to ground, as it would from a wall outlet',
            'The GFCI on the circuit trips at once',
            'The circuit breaker trips',
          ],
          answer: 0,
          explain: 'The secondary is not connected to ground, so the ground is not part of any circuit with it. Touch both output wires, though, and the full voltage is across you, and no GFCI can see it. Isolation is a backup for mistakes, never a reason to touch an energized wire.',
        },
      },
      { type: 'text', md: '## Earth ground, chassis ground and signal ground' },
      {
        type: 'text',
        md:
          'The word *ground* means three different things, and schematics use different symbols for them:\n\n' +
          '* **[[Earth ground]]**: a real connection to the soil, normally reached through the ground wire of the power cord. The safety-ground symbol adds a circle to show the [[equipment ground]] connection.\n' +
          '* **[[Chassis ground]]**: the metal frame or case of the equipment. It is often connected to earth ground, but in battery equipment or a car it is simply the common metal.\n' +
          '* **[[Signal ground]]**: the 0 V reference from which a circuit’s voltages are measured and to which its currents return. In a battery-powered gadget it has nothing to do with the earth at all.\n\n' +
          'Inside one instrument these may all be joined at a single point; drawing them with their own symbols tells you which connection is for safety, which is for shielding and which is the circuit’s reference.',
      },
      { type: 'figure', svg: groundSvg(), caption: 'Ground symbols. Many schematics use the earth-ground symbol for any 0 V point; careful ones keep them apart.' },
      {
        type: 'text',
        md:
          '**[[Ground loop|Ground loops]].** Connect two grounded instruments with a shielded cable and the shield, the two power-cord ground wires and the building wiring form a closed loop. Stray magnetic fields induce a current in it, and the ground wires carry small leakage currents that leave their ends a few millivolts apart. Both appear in the signal as **hum** at 60 Hz and its harmonics. ' +
          'The cures are to ground the system at one point, use differential inputs, keep cables together so the loop has little area, or break the loop in the *signal* path with a transformer or an optocoupler. Cutting a safety ground to cure hum trades a nuisance for a hazard.',
      },
      { type: 'text', md: '## Stored energy: capacitors and batteries' },
      {
        type: 'text',
        md:
          'Switching off does not make a circuit safe at once. The filter capacitors of a line-powered supply charge to the **peak** of the line, about 170 V for 120 V, and can hold that charge for minutes after the plug is pulled. Many supplies hold more: a voltage doubler gives about 340 V, and the power-factor stage of a modern switching supply about 400 V. Photoflash units, microwave ovens and old television sets hold enough charge to kill.\n\n' +
          'Designers fit a **[[bleeder resistor]]** across such capacitors so that the charge drains away after switch-off. With a bleeder $R$ across a capacitor $C$ the voltage falls exponentially with the time constant $RC$:',
      },
      {
        type: 'formula',
        tex: 'E = \\tfrac{1}{2}CV^2 \\qquad v(t) = V_0\\,e^{-t/RC} \\qquad t = RC\\,\\ln\\frac{V_0}{v}',
        caption: 'The energy stored in a capacitor, and how long a bleeder takes to bring it down to a voltage $v$.',
        where: [['E', 'stored energy, in joules'], ['C', 'capacitance, in farads'], ['V_0', 'the voltage at switch-off'], ['R', 'the bleeder resistance'], ['t', 'time after switch-off']],
      },
      {
        type: 'example',
        title: 'How long until it is safe to touch?',
        problem: 'A 470 µF filter capacitor sits at 170 V, the peak of the 120 V line, when the equipment is unplugged. A 100 kΩ bleeder is fitted across it. How much energy is stored, how much power does the bleeder waste in normal use, and how long does the voltage take to fall below 50 V?',
        steps: [
          'Energy: $E = \\tfrac12 CV^2$ = 0.5 × 470 µF × (170 V)² = **6.8 J**. Discharged through a hand, that is more than enough for a dangerous shock and a burn.',
          'Bleeder power while running: $V^2/R$ = 170² / 100 kΩ = **0.29 W**, so it needs at least a 0.5 W resistor that is also rated for the voltage. This is the designer’s trade-off: a smaller bleeder discharges faster but wastes more power.',
          'Time constant: $RC$ = 100 kΩ × 470 µF = **47 s**.',
          'Time to reach 50 V: $t = RC\\ln(V_0/v)$ = 47 s × ln(170/50) = 47 × 1.224 = **57.5 s**.',
        ],
        answer: 'About 6.8 J stored, about 0.3 W in the bleeder, and roughly a minute before the voltage falls below 50 V. Always measure before touching: bleeders fail open.',
      },
      { type: 'keys', calc: '100e3*470e-6*ln(170/50)', unit: 's', title: 'On the calculator: $t = RC\\ln(V_0/v)$', caption: 'Engineering notation keeps the powers of ten out of the way: 100e3 for 100 kΩ, 470e-6 for 470 µF.' },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Discharging a capacitor',
        md: 'Discharge a large capacitor through a resistor of a few kilohms with a power rating of several watts, held on insulated leads, never with a screwdriver: the spark can weld the tip, spray molten metal and destroy the capacitor. Then **measure** across it to prove it is discharged. Big capacitors can recover a few volts by themselves after being discharged, so store them with their terminals shorted by a wire.',
      },
      {
        type: 'text',
        md:
          '**Batteries.** A 12 V car battery cannot drive a dangerous current through dry skin, but it can push several hundred amperes through a short circuit. A ring, a watch strap or a wrench across its terminals turns red hot in seconds and causes deep burns. Lithium-ion cells shorted, crushed or overcharged can vent burning electrolyte. Remove rings and watches, insulate tools, and put a fuse close to the battery in any lead that leaves it. More in [batteries and sources](#lesson-batteries-and-sources).',
      },
      { type: 'text', md: '## Electrostatic discharge: protecting the parts' },
      {
        type: 'text',
        md:
          'Walking across a carpet or sliding off a chair charges you to several kilovolts. You feel the spark only above about 3 kV, so you can carry a charge without knowing it. When you touch a pin, that charge rushes through the part in a few nanoseconds. ' +
          'The insulating gate oxide of a [MOSFET](#lesson-mosfet) is only nanometers thick and can be punctured by a few tens of volts. **[[Electrostatic discharge]]** (ESD) may kill a part outright or, worse, weaken it so that it fails weeks later.',
      },
      {
        type: 'steps',
        title: 'Handling static-sensitive parts',
        items: [
          { title: 'Ground yourself', md: 'Wear a **wrist strap** connected to the bench’s ground point. It has a resistor of about 1 MΩ in its cord, so charge drains away slowly while a fault current from anything you touch stays tiny.' },
          { title: 'Work on a dissipative mat', md: 'A static-dissipative bench mat, connected to the same ground point, drains charge from tools, boards and parts laid on it.' },
          { title: 'Keep parts in their packaging until needed', md: 'Metallized **shielding bags** (silver-gray) keep fields out; pink **antistatic** bags only avoid making charge. Chips ship in conductive foam or tubes that hold all their pins at the same potential.' },
          { title: 'Handle boards by their edges', md: 'Avoid touching pins and traces. Do not slide boards across clothing or plastic.' },
          { title: 'Mind CMOS inputs', md: 'Never leave unused CMOS inputs floating; tie them high or low. Do not insert or remove chips with the power on, or apply signals to a chip whose supply is off.' },
        ],
      },
      { type: 'text', md: '## The safe bench' },
      {
        type: 'steps',
        title: 'Habits that keep you safe',
        items: [
          { title: 'Switch off before you change wiring', md: 'Make changes with the power off, then switch on and observe. Set a bench supply’s [current limit](#lesson-bench-instruments) low, so a mistake makes a reading, not a fire.' },
          { title: 'Know where the off switch is', md: 'Have a single switch that kills the whole bench, within reach: a power strip with a switch does it. Plug the bench into a grounded, GFCI-protected outlet.' },
          { title: 'Unplug line-powered equipment before you open it', md: 'Pull the plug: a switch may break only one wire. Then discharge the large capacitors and measure. Probing inside equipment while it is plugged in is work for people trained to do it, with an isolation transformer on the bench.' },
          { title: 'Test before you touch', md: 'Check your meter on a known source, measure the circuit, then check the meter again: a dead meter reads exactly like a dead circuit.' },
          { title: 'Keep one hand away', md: 'When you must probe a circuit that could hold a dangerous voltage, keep the other hand in your pocket, so no path crosses your chest. This is the *one-hand rule*.' },
          { title: 'Dress for it', md: 'No rings, watches or dangling sleeves near circuits; safety glasses when soldering or cutting leads, which fly.' },
          { title: 'Respect the meter’s ratings', md: 'Use leads and a meter rated for the [measurement category](#lesson-multimeters), and never measure voltage with the leads in the current jacks.' },
          { title: 'Know when to call an electrician', md: 'A breaker or GFCI that keeps tripping, a warm or scorched outlet, a tingle from an appliance, or anything inside a wall, an outlet box or the service panel is not a bench project. Unplug what you can and call a licensed electrician.' },
        ],
      },
      {
        type: 'keypoints',
        items: [
          'Current through the body does the harm; your body is a resistor in the circuit, so $I = V/R$.',
          'Roughly: 0.5 mA is felt, 5–20 mA can stop you letting go, and about 50 mA for a second can cause ventricular fibrillation. Path, time and wet skin make it worse. A 120 V outlet can drive far more than that through you.',
          'A US home has a split-phase service: two hot legs, each 120 V from the neutral and 240 V from each other. The neutral is grounded at the transformer and the panel, so a hot wire is at 120 V to everything grounded. The neutral carries load current; the ground wire carries current only in a fault.',
          'Breakers and fuses protect wiring (15 A on 14 AWG, 20 A on 12 AWG); grounding, GFCIs and double insulation protect people. A GFCI trips when $I_{hot}$ and $I_N$ differ by about 5 mA and cannot see a current through a person from hot to neutral.',
          'An isolation transformer removes the path through ground but not the danger across its two output wires. Never float a scope: use a differential probe.',
          'Earth, chassis and signal ground are different things with different symbols. Ground loops cause hum; never cure them by cutting a safety ground.',
          'Capacitors keep their charge after switch-off: $E = \\tfrac12 CV^2$, discharge with a resistor and measure. Batteries can deliver hundreds of amps into a short.',
          'Static charge on you can destroy chips: wrist strap, dissipative mat, shielding bags, and handle boards by the edges.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A person’s hand-to-hand resistance is 1.5 kΩ. What current flows if their hands touch two conductors 120 V AC apart?',
        answer: 0.08,
        unit: 'A',
        tolerance: 0.02,
        calc: '120/1500',
        explain: '$I = V/R$ = 120 V / 1500 Ω = 0.08 A = 80 mA, across the chest: well into the range where fibrillation is possible. Ordinary outlet voltage is enough to kill.',
      },
      {
        type: 'mcq',
        q: 'Which device protects a person who touches a hot conductor while standing on a grounded floor?',
        choices: ['A ground-fault circuit interrupter (GFCI)', 'The 15 A circuit breaker in the panel', 'A fuse inside the appliance', 'The appliance’s on/off switch'],
        answer: 0,
        explain: 'The current through the person returns through ground, not the neutral, so the GFCI sees a difference between hot and neutral and trips within a few hundredths of a second. A breaker or fuse needs amperes to act and protects only the wiring.',
      },
      {
        type: 'tf',
        q: 'A GFCI protects you if you touch the hot and the neutral conductors at the same time.',
        answer: false,
        explain: 'Current that flows from hot to neutral through you goes out and comes back through the GFCI’s core like any load, so there is no difference for it to detect.',
      },
      {
        type: 'numeric',
        q: 'How much energy is stored in a 1000 µF capacitor charged to 400 V?',
        answer: 80,
        unit: 'J',
        tolerance: 0.02,
        calc: '0.5*1000e-6*400^2',
        explain: '$E = \\tfrac12 CV^2$ = 0.5 × 0.001 F × 160,000 V² = 80 J: easily enough to injure.',
      },
      {
        type: 'mcq',
        q: 'Why must you never defeat the ground connection of a line-powered oscilloscope to “float” it?',
        choices: [
          'Its metal case and every BNC shell would then sit at the voltage of whatever the ground clip touches',
          'The scope would lose its calibration',
          'The trigger would no longer work',
          'It would make the probe’s ×10 attenuation wrong',
        ],
        answer: 0,
        explain: 'The ground clips are joined to the case and to the ground pin of the plug. Floated, the case becomes hot whenever the clip is on a point that is not at earth-ground potential. Use a differential probe or an isolated instrument instead.',
      },
      {
        type: 'multi',
        q: 'Which of these reduce the risk of damaging chips by electrostatic discharge? (Choose all that apply.)',
        choices: [
          'A wrist strap connected through about 1 MΩ to the bench ground point',
          'Keeping parts in shielding bags or conductive foam until they are installed',
          'Holding boards by their edges',
          'Wearing a nylon sweater while working',
          'Storing chips loose in a plastic tray',
        ],
        answer: [0, 1, 2],
        explain: 'Grounding yourself, conductive or shielding packaging and not touching pins all help. Nylon and loose plastic generate charge.',
      },
      {
        type: 'match',
        q: 'Match each kind of ground to what it means.',
        pairs: [
          ['Earth ground', 'A connection to the soil, usually reached through the power cord’s ground wire'],
          ['Chassis ground', 'The metal frame or case of the equipment'],
          ['Signal ground', 'The 0 V reference a circuit’s voltages are measured from'],
          ['Equipment ground', 'The safety conductor that bonds exposed metal parts'],
        ],
        explain: 'They may all be joined somewhere, but each has its own job and its own symbol.',
      },
      {
        type: 'order',
        q: 'Put these steps for making a line-powered unit safe to work inside in order.',
        items: ['Switch it off and unplug it', 'Discharge the large capacitors through a suitable resistor', 'Measure across them to prove they are discharged', 'Start work'],
        explain: 'Unplug first so nothing recharges them, discharge, and then prove it with a meter you trust before touching anything.',
      },
      { type: 'gen', exercise: 'shock-current' },
      { type: 'gen', exercise: 'bleeder-discharge' },
      {
        type: 'numeric',
        q: 'A 1500 W space heater is plugged into a 120 V outlet. What current does it draw?',
        answer: 12.5,
        unit: 'A',
        tolerance: 0.02,
        calc: '1500/120',
        explain: '$I = P/V$ = 1500 W / 120 V = 12.5 A. That is most of a 15 A branch circuit, so little else can share it, and it is too much for a thin extension cord.',
      },
      {
        type: 'mcq',
        q: 'On a standard US 120 V grounded outlet with the ground hole at the bottom, which opening is hot?',
        choices: ['The shorter slot, on the right', 'The longer slot, on the left', 'The round hole', 'Both slots: each is 60 V to ground'],
        answer: 0,
        explain: 'The shorter slot is hot (black wire, brass screw), the longer slot is neutral (white wire, silver screw) and the round hole is ground (green or bare wire). The hot slot is at 120 V to ground; the neutral is close to 0 V.',
      },
      {
        type: 'mcq',
        q: 'In a US home with a split-phase service, what is the voltage between the two hot legs?',
        choices: ['240 V', '120 V', '170 V', '0 V'],
        answer: 0,
        explain: 'Each hot leg is 120 V from the center-tapped neutral, and the two are on opposite ends of the transformer winding, so 240 V lies between them. Ranges, dryers and water heaters use it. About 170 V is the peak of the 120 V line.',
      },
      {
        type: 'tf',
        q: 'A shock from a 120 V outlet is painful but cannot kill, because the voltage is too low.',
        answer: false,
        explain: 'At 120 V the skin’s resistance breaks down and the body is only one to two kilohms from hand to hand, so 60–100 mA can flow: enough to cause ventricular fibrillation within a second. 120 V kills people every year.',
      },
    ],
  });
})();
