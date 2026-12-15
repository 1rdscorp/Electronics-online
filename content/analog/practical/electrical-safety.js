/* Lesson: Electrical safety, grounding and ESD (analog / practical). */
(function () {
  'use strict';
  const S = EL.practicalKit.svg;
  const INK = 'var(--c-ink)', MUTED = 'var(--c-muted)', BAD = 'var(--c-bad)', GOOD = 'var(--c-good)', ACC = 'var(--c-accent)';

  /** Supply transformer → live, neutral and protective earth → an appliance with a metal case, and a fault path. */
  function wiringSvg() {
    let b = '';
    // transformer secondary (coil) with its star point earthed
    b += S.rect(30, 46, 120, 150, { r: 10, color: 'var(--c-line)', fill: 'var(--c-panel)' });
    b += S.t(90, 36, 'supply transformer', { size: 12, color: MUTED });
    let d = 'M110 70';
    for (let k = 0; k < 4; k++) d += ' a10 10 0 0 1 0 20';
    b += S.path(d, { color: 'var(--c-copper)', w: 2.4 });
    b += S.L(110, 70, 110, 62) + S.L(110, 62, 170, 62);
    b += S.L(110, 150, 110, 172) + S.L(110, 172, 170, 172);
    b += S.L(110, 172, 110, 214) + S.earth(110, 226, { stem: 12 });
    b += S.t(150, 244, 'star point earthed', { size: 11.5, color: MUTED, anchor: 'start' });
    // conductors
    b += S.L(170, 62, 470, 62, { color: 'var(--c-wire)' });
    b += S.fuse(230, 62, 290, 62, { len: 30 });
    b += S.t(260, 48, 'fuse / breaker', { size: 11.5, color: MUTED });
    b += S.L(170, 172, 470, 172);
    b += S.L(110, 214, 170, 214, { color: GOOD });
    b += S.L(170, 214, 560, 214, { color: GOOD });
    b += S.t(196, 56, 'L', { size: 13, color: BAD, anchor: 'start' });
    b += S.t(196, 166, 'N', { size: 13, color: ACC, anchor: 'start' });
    b += S.t(196, 230, 'PE', { size: 13, color: GOOD, anchor: 'start' });
    b += S.t(380, 82, 'live: about 230 V to earth', { size: 11.5, color: MUTED });
    b += S.t(380, 192, 'neutral: near earth, carries the load current', { size: 11.5, color: MUTED });
    b += S.t(380, 234, 'protective earth: no current unless there is a fault', { size: 11.5, color: MUTED });
    // appliance with a metal case
    b += S.rect(470, 30, 170, 166, { r: 12, color: 'var(--c-metal)', w: 5, fill: 'none' });
    b += S.t(555, 24, 'metal case', { size: 12, color: MUTED });
    b += S.L(470, 62, 590, 62) + S.L(590, 62, 590, 82);
    b += S.res(590, 82, 590, 152, { len: 40 });
    b += S.L(590, 152, 590, 172) + S.L(590, 172, 470, 172);
    b += S.t(614, 122, 'heater', { size: 12, color: INK, anchor: 'start' });
    b += S.L(560, 214, 560, 196, { color: GOOD });
    b += S.dot(560, 196, 4, GOOD);
    // a fault: live touches the case
    b += S.path('M520 62 L520 110 L470 120', { color: BAD, w: 2.6, dash: '6 4' });
    b += S.t(522, 104, '✕ fault', { size: 12, color: BAD, anchor: 'start' });
    b += S.path('M548 196 L548 206 L150 206 L150 180 L120 180', { color: BAD, w: 2, dash: '3 4' });
    b += S.t(330, 274, 'fault current: case → PE → star point → back to live. It is large, so the fuse or breaker opens fast.', { size: 12, color: BAD });
    return S.svg(680, 290, b, 'Live, neutral and protective earth from the supply transformer to an appliance with a metal case, and the path of a fault current');
  }

  /** Isolation transformer: one secondary lead touched, no return path to earth. */
  function isolationSvg() {
    let b = '';
    b += S.t(70, 28, 'mains', { size: 12, color: MUTED });
    b += S.L(40, 50, 150, 50, { color: 'var(--c-wire)' }) + S.L(40, 170, 150, 170);
    b += S.t(36, 54, 'L', { size: 12, color: BAD, anchor: 'end' }) + S.t(36, 174, 'N', { size: 12, color: ACC, anchor: 'end' });
    b += S.L(40, 170, 40, 200) + S.earth(40, 212, { stem: 12 });
    // the two windings
    let p = 'M150 60', q = 'M230 60';
    for (let k = 0; k < 5; k++) { p += ' a10 10 0 0 1 0 20'; q += ' a10 10 0 0 0 0 20'; }
    b += S.L(150, 50, 150, 60) + S.path(p, { color: 'var(--c-copper)', w: 2.4 }) + S.L(150, 160, 150, 170);
    b += S.L(230, 50, 230, 60) + S.path(q, { color: 'var(--c-copper)', w: 2.4 }) + S.L(230, 160, 230, 170);
    b += S.L(184, 54, 184, 166, { color: INK, w: 2 }) + S.L(196, 54, 196, 166, { color: INK, w: 2 });
    b += S.t(190, 196, '1 : 1', { size: 12, color: MUTED });
    b += S.L(230, 50, 380, 50) + S.L(230, 170, 380, 170);
    b += S.t(300, 28, 'isolated secondary: not tied to earth', { size: 12, color: MUTED });
    b += S.rect(380, 30, 110, 160, { r: 10, color: 'var(--c-line)', fill: 'var(--c-panel)' });
    b += S.t(435, 114, 'equipment', { size: 12.5 });
    // person touching one lead, feet on earth
    b += S.circ(330, 92, 10, { color: MUTED, fill: 'var(--c-panel)' });
    b += S.L(330, 102, 330, 150, { color: MUTED, w: 6 }) + S.L(330, 112, 318, 50, { color: MUTED, w: 5 }) + S.L(330, 150, 320, 200, { color: MUTED, w: 5 }) + S.L(330, 150, 340, 200, { color: MUTED, w: 5 });
    b += S.dot(318, 50, 4, BAD);
    b += S.L(300, 206, 360, 206, { color: MUTED }) + S.earth(330, 218, { stem: 12 });
    b += S.path('M342 196 Q300 236 52 214', { color: GOOD, w: 1.8, dash: '4 4' });
    b += S.t(196, 246, '✕ no path back to the secondary through earth: almost no current', { size: 12, color: GOOD });
    return S.svg(510, 260, b, 'An isolation transformer: touching one secondary lead while standing on earth gives no return path');
  }

  /** The ground symbols. */
  function groundSvg() {
    let b = '';
    const items = [
      [70, 'earth', 'earth ground', S.earth],
      [210, 'pe', 'protective earth', S.pe],
      [350, 'chassis', 'chassis (frame)', S.chassis],
      [490, 'signal', 'signal ground', S.signal],
    ];
    items.forEach(([x, , name, fn]) => {
      b += S.L(x, 24, x, 48, { color: 'var(--c-wire)' });
      b += fn(x, 58, { stem: 10 });
      b += S.t(x, 104, name, { size: 12.5 });
    });
    return S.svg(560, 116, b, 'Symbols for earth ground, protective earth, chassis ground and signal ground');
  }

  EL.lesson({
    id: 'electrical-safety',
    subcategory: 'practical',
    title: 'Electrical safety, grounding and ESD',
    summary: 'How current harms the body and why voltage, skin and path matter; live, neutral and protective earth; what fuses, RCDs, double insulation and isolation transformers do; earth, chassis and signal ground; stored charge, battery short circuits and electrostatic discharge; and the rules of a safe bench.',
    level: 'beginner',
    minutes: 50,
    objectives: [
      'Explain how current harms the body and estimate a shock current from the touch voltage and the body’s resistance',
      'Describe live, neutral and protective earth, and what fuses, circuit breakers, RCDs (GFCIs) and double insulation each protect against',
      'Explain what an isolation transformer does and does not do, and why a scope’s earth must never be disconnected',
      'Tell earth, chassis and signal ground apart and recognise a ground loop',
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
    tags: ['safety', 'electric shock', 'let-go current', 'fibrillation', 'earth', 'ground', 'protective earth', 'rcd', 'gfci', 'fuse', 'isolation transformer', 'double insulation', 'esd', 'wrist strap', 'bleeder resistor', 'ground loop'],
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
        title: 'This course never asks you to work on live mains',
        md: 'Mains wiring is explained here so that you understand the protection around you, not so that you can work on it. Leave mains installations and the inside of mains-powered equipment to qualified people, and build your own circuits from low-voltage supplies and batteries.',
      },
      { type: 'text', md: '## How current harms the body' },
      {
        type: 'text',
        md:
          'Current through the body does three kinds of damage:\n\n' +
          '* **It stimulates nerves and muscles.** Small currents tingle; larger ones make muscles contract hard. The muscles that close your hand are stronger than those that open it, so a person gripping a live conductor may be unable to let go. The highest current at which most people can still release their grip is the **[[let-go current]]**.\n' +
          '* **It upsets the heart.** A current through the chest can throw the heart into **[[ventricular fibrillation]]**: its muscle twitches out of step and stops pumping blood. Without a defibrillator this is usually fatal within minutes.\n' +
          '* **It heats tissue.** Large currents burn the skin where they enter and leave, and can cook tissue deep inside, often far worse than the marks on the skin suggest.\n\n' +
          'How much harm a current does depends on its **size**, its **path** (across the chest is the worst), how **long** it lasts and its **frequency**. Mains frequency, 50 or 60 Hz, is unfortunately close to the worst case for the heart. Direct current needs roughly two to four times as much current to cause fibrillation, but it still burns and still kills.',
      },
      {
        type: 'table',
        head: ['Current (50/60 Hz, hand to feet, adult)', 'Typical effect'],
        rows: [
          ['below about 0.5 mA', 'not felt'],
          ['0.5–5 mA', 'a tingle, rising to a painful shock; you can still let go'],
          ['about 5–20 mA', 'muscles clamp; many people can no longer let go; breathing becomes hard'],
          ['about 50 mA and up, for a second or more', 'ventricular fibrillation becomes possible'],
          ['several hundred mA, even briefly', 'fibrillation likely; for a shock of 0.1 s the threshold is roughly 500 mA'],
          ['above about 1 A', 'the heart may stop outright; deep burns'],
        ],
        caption: 'Rough thresholds for adults. They vary from person to person, so treat them as order-of-magnitude guides, never as a safe limit.',
      },
      { type: 'text', md: '## Your body as a resistor' },
      {
        type: 'text',
        md:
          'To a current, your body is three resistances in series: the **skin** where the current enters, the **inside** of the body, and the skin (or shoes and floor) where it leaves. The inside, full of salty fluid, is a fairly good conductor: a few hundred ohms from hand to hand. The skin is what normally protects you.\n\n' +
          '* **Dry, thick skin** with a light touch can be tens or hundreds of kilohms.\n' +
          '* **Wet or sweaty skin** loses most of that: water fills the pores.\n' +
          '* **A firm grip** on a large conductor gives a big contact area and a low resistance.\n' +
          '* **Higher voltages break the skin down**: above roughly 100 V its resistance collapses, so the body as a whole drops to around a kilohm.\n\n' +
          'That is why a 9 V battery on dry fingers is harmless, while the same skin offers little protection against mains voltage.',
      },
      {
        type: 'formula',
        tex: 'I = \\frac{V}{R_{skin,1} + R_{inside} + R_{skin,2}}',
        caption: 'The current through the body is Ohm’s law with the body’s three resistances in series.',
        where: [['I', 'current through the body, in amperes'], ['V', 'the touch voltage: the difference in potential between the two points you touch'], ['R_{skin,1}, R_{skin,2}', 'resistance of the skin (or shoes and floor) at each contact'], ['R_{inside}', 'resistance of the inside of the body along the path, a few hundred ohms']],
      },
      { type: 'sim', id: 'body-current', caption: 'Change the voltage, the skin and the path. The numbers come from a rough, cautious model: real people vary by a factor of two or more.' },
      {
        type: 'example',
        title: 'A wet hand on a live conductor',
        problem: 'Someone with wet hands grips a conductor at 230 V AC in one hand and an earthed metal pipe in the other. At this voltage take each wet hand contact as about 400 Ω and the inside of the body, hand to hand, as 650 Ω. Estimate the current and judge it.',
        steps: [
          'Add the resistances in series: $Z$ = 400 + 650 + 400 = 1450 Ω.',
          'Ohm’s law: $I = V/Z$ = 230 V / 1450 Ω = **0.159 A**, about 160 mA.',
          'That is three times the 50 mA at which fibrillation becomes possible for a shock lasting a second, and the path runs straight across the chest.',
          'The current returns through earth, not through the neutral, so an RCD would see it and open the circuit in a few tens of milliseconds. Without one, a shock this size is very likely to kill.',
        ],
        answer: 'About 160 mA: a potentially lethal shock. Only a fast RCD makes survival likely.',
      },
      { type: 'keys', calc: '230/(400+650+400)', unit: 'A', title: 'On the calculator: $I = 230/(400 + 650 + 400)$', caption: 'Key the whole sum in one line; the brackets add the resistances first.' },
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
        title: 'Low voltage is the first line of defence',
        md: 'Wiring rules call a supply **extra-low voltage** when it stays at or below 50 V AC or 120 V DC; in wet places such as bathrooms and pools the limit drops to about 12 V AC or 30 V DC. A bench of circuits running from 5–24 V supplies is safe to touch for that reason. The danger comes back with mains-powered equipment, large capacitors and big batteries.',
      },
      { type: 'text', md: '## Mains wiring: live, neutral and earth' },
      {
        type: 'text',
        md:
          'The mains reaches you from a transformer in the street. One end of its secondary, the **star point**, is connected to the ground at the transformer. The conductor from that end is the **neutral**; the other is the **live** (or *line*, *phase*, *hot*). ' +
          'Because the neutral is tied to the earth, the live sits about 230 V (120 V in North America) above everything earthed around you: water pipes, damp floors, metal cases. Touch the live and earth together and you complete the circuit.\n\n' +
          'A third conductor, the **[[protective earth]]** (PE; green and yellow in Europe, green or bare in North America), connects the exposed metal parts of an appliance to the [[earth ground]]. In normal use it carries no current at all. Its job is to make a fault harmless: if the live touches the case, a large current flows down the earth wire instead of through someone touching the case, and the fuse or breaker opens.\n\n' +
          '* **Live** (brown in Europe, black in North America): at full mains voltage.\n' +
          '* **Neutral** (blue; white in North America): close to earth potential, but it carries the whole load current and may not be at 0 V. Never treat it as safe.\n' +
          '* **Protective earth**: the safety conductor. Never cut it, never remove the earth pin from a plug.',
      },
      { type: 'figure', svg: wiringSvg(), caption: 'Live, neutral and protective earth. A fault from live to the metal case sends a large current back through the earth wire, which opens the fuse or breaker quickly.' },
      { type: 'text', md: '## What each protective device does' },
      {
        type: 'table',
        head: ['Protection', 'What it does', 'What it does not do'],
        rows: [
          ['Fuse or circuit breaker', 'Opens when the current exceeds its rating for long enough: protects the **wiring** from overheating and fire.', 'It needs amperes to act, so it does nothing for a person carrying 100 mA.'],
          ['Protective earth', 'Holds exposed metal near earth potential; a live-to-case fault becomes a big current that opens the fuse.', 'It cannot help if the earth wire is broken or the fault does not touch earthed metal.'],
          ['[[Residual-current device]] (RCD, RCCB, GFCI)', 'Compares the live and neutral currents and opens within tens of milliseconds when they differ by more than its rating, typically 30 mA (a North American GFCI trips at about 5 mA).', 'It cannot see a current that flows from live to neutral through a person: that current goes out and comes back like any load.'],
          ['[[Double insulation]] (class II, ▣)', 'Two separate layers of insulation, so no single failure can make an exposed part live. No earth wire is needed.', 'It relies on the insulation staying intact: a cracked case or a pinched cord defeats it.'],
        ],
        caption: 'The layers of mains protection. Fuses protect wiring; RCDs and earthing protect people.',
      },
      {
        type: 'formula',
        tex: 'I_{\\Delta} = I_L - I_N',
        caption: 'An RCD measures the residual current: whatever goes out on the live and does not come back on the neutral must be returning another way, perhaps through someone.',
        where: [['I_{\\Delta}', 'the residual (earth-leakage) current'], ['I_L', 'current in the live conductor'], ['I_N', 'current in the neutral conductor']],
      },
      { type: 'sim', id: 'rcd-trip', caption: 'Inside an RCD, slowed 25 times. Try the person touching live and neutral: the RCD cannot help.' },
      {
        type: 'text',
        md:
          'An RCD does not make a shock smaller; it makes it **shorter**. A 30 mA RCD must trip within 300 ms at its rated current and within 40 ms at five times that, and real ones are usually quicker. A current that would cause fibrillation in a second is very unlikely to do so in 30 ms. ' +
          'Every RCD has a **TEST** button that sends a small current around the core; pressing it every few months checks that the mechanism has not seized.',
      },
      { type: 'text', md: '## Isolation transformers' },
      {
        type: 'text',
        md:
          'An **[[isolation transformer]]** has a 1:1 ratio and two separately insulated windings. Its output has the same voltage as the mains, but neither output wire is connected to earth. ' +
          'If you touch **one** output wire while standing on an earthed floor, there is no path back to the other end of the secondary through earth, so almost no current flows. That is a real protection against the most common kind of shock.\n\n' +
          'It is not magic, though:\n\n' +
          '* Touch **both** output wires and you get the full voltage across you, exactly as from the mains.\n' +
          '* An RCD upstream can no longer see faults on the isolated side, because current there never returns through earth.\n' +
          '* Leakage through the transformer’s own capacitance and through connected equipment slowly erodes the isolation.\n' +
          '* A **variable autotransformer** (variac) is not isolating at all: its output shares a winding with the mains.',
      },
      { type: 'figure', svg: isolationSvg(), caption: 'With an isolation transformer, a single touch on one output lead finds no return path through earth. A touch across both leads is as dangerous as ever.' },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Never “float” an oscilloscope',
        md: 'An ordinary bench scope’s ground clips and BNC shells are joined to its protective earth. Clipping that ground lead onto a point that is not at earth potential (anything inside mains-connected equipment) is a short circuit through the probe lead. The tempting cure, removing the scope’s earth so that it floats, is deadly: the whole metal case and every connector then sit at whatever voltage the ground clip touches. Use a **differential probe**, an instrument with isolated inputs, or (for those trained to) power the circuit under test from an isolation transformer, and keep the scope earthed. See [using the oscilloscope](#lesson-oscilloscope).',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A circuit is powered from an isolation transformer. You touch one of its output wires while standing barefoot on a concrete floor. What happens?',
          choices: [
            'Very little current flows, because there is no return path to the other end of the secondary through earth',
            'The full shock current flows through you to earth, as it would from the mains',
            'The RCD in the building trips at once',
            'The transformer’s fuse blows',
          ],
          answer: 0,
          explain: 'The secondary is not connected to earth, so the earth is not part of any circuit with it. Touch both output wires, though, and the full voltage is across you, and the building’s RCD cannot see it.',
        },
      },
      { type: 'text', md: '## Earth, chassis and signal ground' },
      {
        type: 'text',
        md:
          'The word *ground* means three different things, and schematics use different symbols for them:\n\n' +
          '* **[[Earth ground]]**: a real connection to the earth, normally through the mains protective earth. The [[protective earth]] symbol adds a circle to show the safety connection.\n' +
          '* **[[Chassis ground]]**: the metal frame or case of the equipment. It is often connected to earth, but in battery equipment or a car it is simply the common metal.\n' +
          '* **[[Signal ground]]**: the 0 V reference from which a circuit’s voltages are measured and to which its currents return. In a battery-powered gadget it has nothing to do with the earth at all.\n\n' +
          'Inside one instrument these may all be joined at a single point; drawing them with their own symbols tells you which connection is for safety, which is for shielding and which is the circuit’s reference.',
      },
      { type: 'figure', svg: groundSvg(), caption: 'Ground symbols. Many schematics use the earth symbol for any 0 V point; careful ones keep them apart.' },
      {
        type: 'text',
        md:
          '**Ground loops.** Connect two earthed instruments with a screened cable and the screen, the two mains earth wires and the building wiring form a closed loop. Stray magnetic fields induce a current in it, and the earth wires carry small leakage currents that leave their ends a few millivolts apart. Both appear in the signal as **hum** at 50 or 60 Hz and its harmonics. ' +
          'The cures are to earth the system at one point, use differential inputs, keep cables together so the loop has little area, or break the loop in the *signal* path with a transformer or an optocoupler. Cutting a protective earth to cure hum trades a nuisance for a hazard.',
      },
      { type: 'text', md: '## Stored energy: capacitors and batteries' },
      {
        type: 'text',
        md:
          'Switching off does not make a circuit safe at once. The filter capacitors of a mains power supply charge to the **peak** of the mains, about 325 V for 230 V, and can hold that charge for minutes after the plug is pulled. Photoflash units, microwave ovens and old television sets hold enough charge to kill.\n\n' +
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
        problem: 'A 470 µF reservoir capacitor sits at 325 V when the equipment is unplugged. A 100 kΩ bleeder is fitted across it. How much energy is stored, how much power does the bleeder waste in normal use, and how long does the voltage take to fall below 50 V?',
        steps: [
          'Energy: $E = \\tfrac12 CV^2$ = 0.5 × 470 µF × (325 V)² = **24.8 J**. Discharged through a hand, that is far more than enough to hurt badly.',
          'Bleeder power while running: $V^2/R$ = 325² / 100 kΩ = **1.06 W**, so it needs at least a 2 W resistor. This is the designer’s trade-off: a smaller bleeder discharges faster but wastes more power.',
          'Time constant: $RC$ = 100 kΩ × 470 µF = **47 s**.',
          'Time to reach 50 V: $t = RC\\ln(V_0/v)$ = 47 s × ln(325/50) = 47 × 1.87 = **88 s**.',
        ],
        answer: 'About 25 J stored, about 1 W in the bleeder, and roughly a minute and a half before the voltage falls below 50 V. Always measure before touching: bleeders fail open.',
      },
      { type: 'keys', calc: '100e3*470e-6*ln(325/50)', unit: 's', title: 'On the calculator: $t = RC\\ln(V_0/v)$', caption: 'Engineering notation keeps the powers of ten out of the way: 100e3 for 100 kΩ, 470e-6 for 470 µF.' },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Discharging a capacitor',
        md: 'Discharge a large capacitor through a resistor of a few kilohms with a power rating of several watts, held on insulated leads, never with a screwdriver: the spark can weld the tip, spray molten metal and destroy the capacitor. Then **measure** across it to prove it is discharged. Big capacitors can recover a few volts by themselves after being discharged, so store them with their terminals shorted by a wire.',
      },
      {
        type: 'text',
        md:
          '**Batteries.** A 12 V car battery cannot drive a dangerous current through dry skin, but it can push several hundred amperes through a short circuit. A ring, a watch strap or a spanner across its terminals turns red hot in seconds and causes deep burns. Lithium-ion cells shorted, crushed or overcharged can vent burning electrolyte. Remove rings and watches, insulate tools, and put a fuse close to the battery in any lead that leaves it. More in [batteries and sources](#lesson-batteries-and-sources).',
      },
      { type: 'text', md: '## Electrostatic discharge: protecting the parts' },
      {
        type: 'text',
        md:
          'Walking across a carpet or sliding off a chair charges you to several kilovolts. You feel the spark only above about 3 kV, so you can carry a charge without knowing it. When you touch a pin, that charge rushes through the part in a few nanoseconds. ' +
          'The insulating gate oxide of a [MOSFET](#lesson-mosfet) is only nanometres thick and can be punctured by a few tens of volts. **[[Electrostatic discharge]]** (ESD) may kill a part outright or, worse, weaken it so that it fails weeks later.',
      },
      {
        type: 'steps',
        title: 'Handling static-sensitive parts',
        items: [
          { title: 'Ground yourself', md: 'Wear a **wrist strap** connected to the bench’s earth point. It has a resistor of about 1 MΩ in its cord, so charge drains away slowly while a fault current from anything you touch stays tiny.' },
          { title: 'Work on a dissipative mat', md: 'A static-dissipative bench mat, connected to the same earth point, drains charge from tools, boards and parts laid on it.' },
          { title: 'Keep parts in their packaging until needed', md: 'Metallised **shielding bags** (silver-grey) keep fields out; pink **antistatic** bags only avoid making charge. Chips ship in conductive foam or tubes that hold all their pins at the same potential.' },
          { title: 'Handle boards by their edges', md: 'Avoid touching pins and tracks. Do not slide boards across clothing or plastic.' },
          { title: 'Mind CMOS inputs', md: 'Never leave unused CMOS inputs floating; tie them high or low. Do not insert or remove chips with the power on, or apply signals to a chip whose supply is off.' },
        ],
      },
      { type: 'text', md: '## The safe bench' },
      {
        type: 'steps',
        title: 'Habits that keep you safe',
        items: [
          { title: 'Switch off before you change wiring', md: 'Make changes with the power off, then switch on and observe. Set a bench supply’s [current limit](#lesson-bench-instruments) low, so a mistake makes a reading, not a fire.' },
          { title: 'Know where the off switch is', md: 'Have a single switch that kills the whole bench, within reach.' },
          { title: 'Test before you touch', md: 'Check your meter on a known source, measure the circuit, then check the meter again: a dead meter reads exactly like a dead circuit.' },
          { title: 'Keep one hand away', md: 'When you must probe a circuit that could hold a dangerous voltage, keep the other hand in your pocket, so no path crosses your chest.' },
          { title: 'Dress for it', md: 'No rings, watches or dangling sleeves near circuits; safety glasses when soldering or cutting leads, which fly.' },
          { title: 'Respect the meter’s ratings', md: 'Use leads and a meter rated for the [measurement category](#lesson-multimeters), and never measure voltage with the leads in the current jacks.' },
        ],
      },
      {
        type: 'keypoints',
        items: [
          'Current through the body does the harm; your body is a resistor in the circuit, so $I = V/R$.',
          'Roughly: 0.5 mA is felt, 5–20 mA can stop you letting go, and about 50 mA for a second can cause ventricular fibrillation. Path, time and wet skin make it worse.',
          'The live is at full voltage to earth because the neutral is earthed at the transformer. The neutral carries load current; the protective earth carries current only in a fault.',
          'Fuses and breakers protect wiring; earthing, RCDs and double insulation protect people. An RCD compares $I_L$ and $I_N$ and cannot see a current through a person from live to neutral.',
          'An isolation transformer removes the path through earth but not the danger across its two output wires. Never float a scope: use a differential probe.',
          'Earth, chassis and signal ground are different things with different symbols. Ground loops cause hum; never cure them by cutting a safety earth.',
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
        explain: '$I = V/R$ = 120 V / 1500 Ω = 0.08 A = 80 mA, across the chest: well into the range where fibrillation is possible.',
      },
      {
        type: 'mcq',
        q: 'Which device protects a person who touches a live conductor while standing on an earthed floor?',
        choices: ['A residual-current device (RCD or GFCI)', 'The fuse in the plug', 'The circuit breaker for the socket circuit', 'The appliance’s on/off switch'],
        answer: 0,
        explain: 'The current through the person returns through earth, not the neutral, so the RCD sees a difference between live and neutral and trips in milliseconds. A fuse or breaker needs amperes to act and protects only the wiring.',
      },
      {
        type: 'tf',
        q: 'An RCD protects you if you touch the live and the neutral conductors at the same time.',
        answer: false,
        explain: 'Current that flows from live to neutral through you goes out and comes back through the RCD’s core like any load, so there is no residual current to detect.',
      },
      {
        type: 'numeric',
        q: 'How much energy is stored in a 1000 µF capacitor charged to 400 V?',
        answer: 80,
        unit: 'J',
        tolerance: 0.02,
        calc: '0.5*1000e-6*400^2',
        explain: '$E = \\tfrac12 CV^2$ = 0.5 × 0.001 F × 160 000 V² = 80 J: easily enough to injure.',
      },
      {
        type: 'mcq',
        q: 'Why must you never remove the earth connection of a mains-powered oscilloscope to “float” it?',
        choices: [
          'Its metal case and every BNC shell would then sit at the voltage of whatever the ground clip touches',
          'The scope would lose its calibration',
          'The trigger would no longer work',
          'It would make the probe’s ×10 attenuation wrong',
        ],
        answer: 0,
        explain: 'The ground clips are joined to the case and the earth pin. Floated, the case becomes live whenever the clip is on a point that is not at earth potential. Use a differential probe or an isolated instrument instead.',
      },
      {
        type: 'multi',
        q: 'Which of these reduce the risk of damaging chips by electrostatic discharge? (Choose all that apply.)',
        choices: [
          'A wrist strap connected through about 1 MΩ to the bench earth point',
          'Keeping parts in shielding bags or conductive foam until they are fitted',
          'Holding boards by their edges',
          'Wearing a nylon jumper while working',
          'Storing chips loose in a plastic tray',
        ],
        answer: [0, 1, 2],
        explain: 'Grounding yourself, conductive or shielding packaging and not touching pins all help. Nylon and loose plastic generate charge.',
      },
      {
        type: 'match',
        q: 'Match each kind of ground to what it means.',
        pairs: [
          ['Earth ground', 'A connection to the earth, usually through the mains protective earth'],
          ['Chassis ground', 'The metal frame or case of the equipment'],
          ['Signal ground', 'The 0 V reference a circuit’s voltages are measured from'],
          ['Protective earth', 'The safety conductor that bonds exposed metal parts'],
        ],
        explain: 'They may all be joined somewhere, but each has its own job and its own symbol.',
      },
      {
        type: 'order',
        q: 'Put these steps for making a mains-powered unit safe to work inside in order.',
        items: ['Switch it off and unplug it', 'Discharge the large capacitors through a suitable resistor', 'Measure across them to prove they are discharged', 'Start work'],
        explain: 'Unplug first so nothing recharges them, discharge, and then prove it with a meter you trust before touching anything.',
      },
      { type: 'gen', exercise: 'shock-current' },
      { type: 'gen', exercise: 'bleeder-discharge' },
    ],
  });
})();
