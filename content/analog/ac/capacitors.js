/* AC & Reactive Circuits — lesson: Capacitors and capacitance */
(function () {
  'use strict';
  const FIG = EL.acFigs;

  /* Cross-section of a parallel-plate capacitor with the three factors that set C. */
  function platesSvg() {
    const t = (x, y, s, col, anchor, size) =>
      '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" style="font:600 ' + (size || 13.5) + 'px var(--font-body);fill:' + col + '">' + s + '</text>';
    const pA = 112; // left edge of plate A
    const pB = 356; // left edge of plate B
    let dip = '';
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 5; c++) {
        const x = pA + 37 + c * 46; // five columns, centered between the plates and clear of both
        const y = 78 + r * 34;
        dip +=
          '<ellipse cx="' + x + '" cy="' + y + '" rx="15" ry="7" style="fill:var(--c-panel);stroke:var(--c-muted);stroke-width:1"/>' +
          '<text x="' + (x - 7) + '" y="' + (y + 4) + '" text-anchor="middle" style="font:700 10px var(--font-body);fill:var(--c-electron)">−</text>' +
          '<text x="' + (x + 7) + '" y="' + (y + 4) + '" text-anchor="middle" style="font:700 10px var(--font-body);fill:var(--c-pos)">+</text>';
      }
    }
    let plus = '';
    let minus = '';
    for (let i = 0; i < 6; i++) {
      const y = 70 + i * 17;
      plus += t(pA - 8, y + 5, '+', 'var(--c-pos)', 'middle', 15);
      minus += t(pB + 20, y + 5, '−', 'var(--c-electron)', 'middle', 15);
    }
    return (
      '<svg viewBox="0 0 480 240" width="560" role="img" aria-label="Cross-section of a parallel-plate capacitor: plate A with positive charge, plate B with negative charge, and between them a dielectric whose molecules are polarized; the plate area A and the spacing d are marked">' +
      '<rect x="' + (pA + 14) + '" y="54" width="' + (pB - pA - 16) + '" height="122" style="fill:var(--c-oxide);opacity:.18"/>' +
      dip +
      '<rect x="' + pA + '" y="50" width="12" height="130" rx="2" style="fill:var(--c-metal);stroke:var(--c-line)"/>' +
      '<rect x="' + pB + '" y="50" width="12" height="130" rx="2" style="fill:var(--c-metal);stroke:var(--c-line)"/>' +
      plus + minus +
      '<line x1="14" y1="115" x2="' + pA + '" y2="115" style="stroke:var(--c-wire);stroke-width:2.5"/>' +
      '<line x1="' + (pB + 12) + '" y1="115" x2="466" y2="115" style="stroke:var(--c-wire);stroke-width:2.5"/>' +
      t(52, 104, 'plate A', 'var(--c-ink)') +
      t(52, 138, '(+ charge)', 'var(--c-muted)', 'middle', 12.5) +
      t(424, 104, 'plate B', 'var(--c-ink)') +
      t(424, 138, '(− charge)', 'var(--c-muted)', 'middle', 12.5) +
      t(424, 30, 'plate area A', 'var(--c-ink)', 'middle', 13) +
      t(424, 46, 'bigger A → more C', 'var(--c-muted)', 'middle', 12) +
      t((pA + pB + 12) / 2, 38, 'dielectric: polarized molecules', 'var(--c-field)', 'middle', 13) +
      '<line x1="' + (pA + 12) + '" y1="198" x2="' + pB + '" y2="198" style="stroke:var(--c-accent);stroke-width:1.5"/>' +
      '<path d="M' + (pA + 12) + ' 198 l8 -5 v10 z M' + pB + ' 198 l-8 -5 v10 z" style="fill:var(--c-accent)"/>' +
      t((pA + pB + 12) / 2, 222, 'd: spacing (smaller d → more C)', 'var(--c-accent)') +
      '</svg>'
    );
  }

  EL.lesson({
    id: 'capacitors',
    subcategory: 'ac-circuits',
    title: 'Capacitors and capacitance',
    summary: 'What a capacitor is, how it stores charge and energy, what sets its capacitance, the main types, and how capacitors combine in series and parallel.',
    level: 'beginner',
    minutes: 40,
    objectives: [
      'Describe what happens inside a capacitor while it charges and discharges',
      'Use $Q = {C}{V}$ and the unit of capacitance, the farad',
      'Explain how plate area, spacing and the dielectric set the capacitance',
      'Recognize the main capacitor types and connect polarized capacitors the right way around',
      'Combine capacitors in series and in parallel',
      'Calculate the energy stored, $W = \\frac{1}{2}{C}{V}^2$, and handle charged capacitors safely',
    ],
    references: [
      { book: 'grob', where: 'Chapter 16, Capacitance' },
      { book: 'floyd', where: 'Chapter 9, Capacitors (sections 9-1 to 9-5)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.23 Capacitors: 2.23.1 to 2.23.3, 2.23.7, 2.23.9 to 2.23.11); Chapter 3, Basic Electronic Circuit Components (3.6.6 Real Capacitors to 3.6.8 Types of Capacitors)' },
    ],
    tags: ['capacitor', 'capacitance', 'farad', 'dielectric', 'electrolytic', 'energy'],
    blocks: [
      {
        type: 'text',
        md:
          'A [[capacitor]] is about the simplest component there is: two conducting plates with an insulator — the [[dielectric]] — between them. No current can pass *through* it, yet capacitors appear in almost every circuit: smoothing power supplies, blocking DC while passing signals, setting the timing of oscillators, storing energy for a camera flash.\n\n' +
          'The secret is that a capacitor stores **separated charge**. Push electrons onto one plate and the same number leave the other plate. The plates end up with equal and opposite charges, and an electric field stretches across the dielectric between them. That field is where the energy is stored.',
      },
      { type: 'text', md: '## Watching a capacitor charge' },
      {
        type: 'sim',
        id: 'capacitor-inside',
        caption: 'Flip the switch to **Charge**, then **Open**, then **Discharge**. Watch where the electrons go — and notice that none of them ever cross the dielectric.',
      },
      {
        type: 'steps',
        title: 'What happens during charging',
        items: [
          { title: 'Switch closes', md: 'The source pulls electrons off plate A and pushes the same number onto plate B. Current flows in the wires — but only in the wires.' },
          { title: 'Voltage builds', md: 'Every electron moved makes the plates more strongly charged, so the capacitor’s voltage $v_C$ grows and opposes the source.' },
          { title: 'Current tapers', md: 'The difference between source and capacitor shrinks, so the current falls. Charging is fast at first and slows down.' },
          { title: 'Fully charged', md: 'When $v_C$ equals the source voltage, the current stops. Disconnect the source and the charge stays put — an ideal capacitor would hold it forever.' },
          { title: 'Discharge', md: 'Connect a path between the plates and the extra electrons on plate B flow around to plate A. The current is now in the opposite direction, and $v_C$ falls toward zero.' },
        ],
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Current “through” a capacitor',
        md: 'Charge goes *onto* one plate and *off* the other, so equal currents flow in the two leads and from outside it looks as if current went through. Inside, nothing crosses the dielectric. A capacitor only carries current while its voltage is **changing**.',
      },
      { type: 'text', md: '## Capacitance and the farad' },
      {
        type: 'text',
        md:
          'Double the voltage across a capacitor and it holds twice the charge. The ratio of charge to voltage is fixed for a given capacitor and is called its [[capacitance]] $C$. A capacitor of one farad (F) holds one coulomb of charge for every volt across it.\n\n' +
          'One farad is enormous. Real circuits use microfarads (µF, $10^{-6}$ F), nanofarads (nF, $10^{-9}$ F) and picofarads (pF, $10^{-12}$ F). Only special supercapacitors reach whole farads.',
      },
      {
        type: 'formula',
        tex: 'Q = C\\,V \\quad\\quad C = \\frac{Q}{V} \\quad\\quad V = \\frac{Q}{C}',
        caption: 'Charge, capacitance and voltage',
        where: [
          ['Q', '[[charge]] on either plate, in coulombs (C)'],
          ['C', 'capacitance, in farads (F)'],
          ['V', 'voltage across the capacitor, in volts (V)'],
        ],
      },
      {
        type: 'figure',
        svg: FIG.chargeLine(),
        caption: 'Charge against voltage is a straight line through zero, and the capacitance is its slope. At every voltage the 22 µF capacitor holds 2.2 times the charge of the 10 µF one.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 47 µF capacitor is charged to 12 V. How much charge is stored on each plate?',
          answer: 0.000564,
          unit: 'C',
          calc: '47e-6*12',
          explain: '$Q = {C}{V} = 47 \\times 10^{-6} \\times 12 = 564 \\times 10^{-6}$ C = **564 µC**.',
        },
      },
      { type: 'text', md: '## What sets the capacitance' },
      { type: 'figure', svg: platesSvg(), caption: 'Three things decide how much charge the plates can hold per volt: the area of the plates, the spacing between them, and the material that fills the gap.' },
      {
        type: 'text',
        md:
          '- **Plate area $A$.** Bigger plates have room for more charge: capacitance is proportional to area.\n' +
          '- **Spacing $d$.** Closer plates attract each other’s charge more strongly, so more charge gathers for the same voltage: capacitance is inversely proportional to spacing.\n' +
          '- **The dielectric.** In an insulating material the electrons cannot leave their atoms, but the field pulls them slightly to one side. Each molecule becomes a tiny dipole whose own field partly cancels the plates’ field. The voltage for a given charge drops, which means more capacitance. How strongly a material does this is its [[dielectric constant]] $\\varepsilon_r$: 1 for vacuum (and almost exactly 1 for air), a few for plastics, hundreds to thousands for some ceramics.',
      },
      {
        type: 'formula',
        tex: 'C = \\frac{\\varepsilon_r\\,\\varepsilon_0\\,A}{d}',
        caption: 'Capacitance of a parallel-plate capacitor',
        where: [
          ['\\varepsilon_r', 'dielectric constant (relative permittivity) of the insulator — no unit'],
          ['\\varepsilon_0', 'permittivity of free space, $8.85 \\times 10^{-12}$ F/m'],
          ['A', 'area of one plate facing the other (m²)'],
          ['d', 'distance between the plates (m)'],
        ],
      },
      {
        type: 'example',
        title: 'A home-made capacitor',
        problem: 'Two metal sheets of 10 cm × 10 cm are separated by a 0.1 mm plastic film with $\\varepsilon_r = 3$. Find the capacitance, and the charge stored at 50 V.',
        figure: { svg: FIG.homeMade(), caption: 'The two sheets and the film between them. The area in the formula is the area where the sheets face each other; the spacing is the thickness of the film.' },
        steps: [
          'Area: $A = 0.1 \\times 0.1 = 0.01$ m². Spacing: $d = 0.1$ mm $= 1 \\times 10^{-4}$ m.',
          '$C = \\frac{\\varepsilon_r \\varepsilon_0 A}{d} = \\frac{3 \\times 8.85 \\times 10^{-12} \\times 0.01}{1 \\times 10^{-4}} = 2.66 \\times 10^{-9}$ F.',
          'So $C \\approx 2.66$ nF — tiny, even with plates the size of a beer mat. That is why real capacitors roll long, thin strips of foil and film into a tube.',
          'Charge at 50 V: $Q = {C}{V} = 2.66 \\times 10^{-9} \\times 50 = 133 \\times 10^{-9}$ C = 133 nC.',
        ],
        answer: 'C ≈ 2.66 nF, Q ≈ 133 nC',
      },
      {
        type: 'keys',
        title: 'On the calculator: $C = \\varepsilon_r\\,\\varepsilon_0\\,A/d$ for the home-made capacitor',
        unit: 'F',
        caption: 'A power of ten that is a metric prefix goes in with SHIFT: $8.85 \\times 10^{-12}$ is 8.85 SHIFT p. One that is not a prefix, such as $10^{-4}$, goes in with the EXP key rather than × 10 ^, so that it stays attached to its number.',
        calc: '3*8.85e-12*0.01/1e-4',
      },
      {
        type: 'text',
        md:
          'A thinner dielectric gives more capacitance, but it can only stand a certain field before it breaks down and sparks through. Every capacitor therefore has a [[working voltage]] (often printed as “WV” or just “V”). Stay comfortably below it — a punctured dielectric usually means a short-circuited capacitor.',
      },
      {
        type: 'figure',
        svg: FIG.construction(),
        caption: 'Three ways to pack a large plate area and a thin dielectric into a small part. Film capacitors roll the plates up, ceramic chips stack them, and an electrolytic grows its dielectric as an oxide film directly on the foil.',
      },
      { type: 'text', md: '## Types of capacitor' },
      {
        type: 'table',
        head: ['Type', 'Typical range', 'Good for', 'Notes'],
        rows: [
          ['Ceramic (disc or multilayer)', '1 pF – 100 µF', 'Decoupling, high frequency, general use', 'Small and cheap; high-value types change with voltage and temperature'],
          ['Plastic film (polyester, polypropylene)', '1 nF – 10 µF', 'Audio, timing, filters, line-voltage-rated uses', 'Stable and low loss; larger for their value'],
          ['Aluminum [[electrolytic capacitor|electrolytic]]', '1 µF – 100,000 µF', 'Power-supply smoothing, bulk storage', '**Polarized**; dielectric is a very thin oxide layer'],
          ['Tantalum', '0.1 µF – 1000 µF', 'Compact bulk capacitance', '**Polarized**; fails short if reversed or over-stressed'],
          ['Mica / silver mica', '1 pF – 10 nF', 'Precise RF circuits', 'Very stable, expensive'],
          ['Supercapacitor', '0.1 F – 3000 F', 'Memory back-up, energy buffering', 'Low working voltage (around 2.7 V per cell)'],
          ['Variable (tuning, trimmer)', 'a few pF – 500 pF', 'Radio tuning, adjustment', 'Changes the plate overlap or spacing'],
        ],
        caption: 'Common capacitor families (values are typical, not limits)',
      },
      {
        type: 'figure',
        svg: FIG.typesAndSymbols(),
        caption: 'How the common types look and how they are marked, with the three symbols used in circuit diagrams. On a polarized capacitor, find out which lead is marked before you fit it: an aluminum electrolytic marks its negative side, a tantalum its positive.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Electrolytics have a + and a −',
        md: 'An electrolytic capacitor’s dielectric is an oxide film that only survives one polarity. The negative lead is marked with a stripe of “−” signs and is usually the shorter lead. Fit it backward, or apply AC, and it can heat, vent or even burst. Tantalum capacitors are marked the other way around: their stripe or “+” is on the **positive** lead, so check which type you are holding.',
      },
      {
        type: 'reveal',
        title: 'Reading capacitor markings',
        md:
          'Large capacitors print their value in full (for example “470 µF 25 V”). Small ceramics use a three-digit code in **picofarads**: two significant figures and then the number of zeros.\n\n' +
          '- **104** → 10 followed by 4 zeros = 100,000 pF = 100 nF = 0.1 µF\n' +
          '- **472** → 4700 pF = 4.7 nF\n' +
          '- **220** → 22 pF (no zeros added)\n\n' +
          'A letter after the code gives the tolerance, for example J = ±5 %, K = ±10 %, M = ±20 %. Writing “4n7” means 4.7 nF — the letter replaces the decimal point so it can’t be lost when printed small.',
      },
      { type: 'text', md: '## Capacitors in parallel and in series' },
      {
        type: 'figure',
        svg: FIG.seriesParallel(),
        caption: 'The same two capacitors connected both ways. In parallel they behave like one capacitor with bigger plates; in series like one with a wider gap, which is why the total is smaller than either of them.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Parallel: capacitances add',
            md: 'Parallel capacitors share the same voltage, and their plates act like one big plate. Total charge is the sum of each one’s charge, so\n\n$C_T = C_1 + C_2 + C_3 + \\ldots$\n\nThe working voltage of the group is the **lowest** of the individual ratings.',
          },
          {
            title: 'Series: reciprocals add',
            md: 'In series every capacitor carries the **same charge** (whatever leaves one plate arrives at the next). It is like one capacitor with a thicker dielectric, so the total is *less* than the smallest:\n\n$\\frac{1}{C_T} = \\frac{1}{C_1} + \\frac{1}{C_2} + \\ldots$\n\nThe applied voltage divides, with the **smallest** capacitor taking the **largest** share ($V = Q/C$).',
          },
        ],
      },
      {
        type: 'formula',
        tex: 'C_T = \\frac{C_1\\,C_2}{C_1 + C_2}',
        caption: 'Two capacitors in series (product over sum) — the same form as two resistors in parallel',
        where: [
          ['C_T', 'total (equivalent) capacitance'],
          ['C_1, C_2', 'the two capacitances'],
        ],
      },
      {
        type: 'example',
        title: 'Two capacitors in series',
        problem: 'A 10 µF and a 40 µF capacitor are connected in series across 100 V. Find the total capacitance, the charge, and the voltage across each.',
        figure: { svg: FIG.seriesExample(false), caption: 'The circuit: the two capacitors share the 100 V between them.' },
        solved: { svg: FIG.seriesExample(true), caption: 'The same charge sits on both capacitors, so the smaller one needs the larger voltage to hold it: 80 V against 20 V.' },
        steps: [
          '$C_T = \\frac{10 \\times 40}{10 + 40} = \\frac{400}{50} = 8$ µF — less than the smaller one, as expected.',
          'Charge (the same on both): $Q = C_T V = 8 \\times 10^{-6} \\times 100 = 800$ µC.',
          '$V_1 = Q/C_1 = 800\\text{ µC} / 10\\text{ µF} = 80$ V and $V_2 = 800\\text{ µC} / 40\\text{ µF} = 20$ V.',
          'Check: $80 + 20 = 100$ V. The small capacitor takes four times the voltage of the big one — it must be rated for it.',
        ],
        answer: '$C_T = 8$ µF, $Q = 800$ µC, $V_1 = 80$ V, $V_2 = 20$ V',
      },
      { type: 'text', md: '## Energy stored' },
      {
        type: 'text',
        md:
          'Charging a capacitor takes work: the first bit of charge moves against no opposing voltage, the last bit against the full voltage $V$. On average the charge is moved through $V/2$, so the energy stored is $\\frac{1}{2}{Q}{V}$. Substituting $Q = {C}{V}$ gives the usual form below. Notice the square: doubling the voltage stores **four times** the energy.',
      },
      {
        type: 'figure',
        svg: FIG.energyTriangle(),
        caption: 'The energy is the area of the triangle under the line, half of charge times voltage. Charging to twice the voltage doubles both sides of the triangle, so the area, and the energy, is four times as large.',
      },
      {
        type: 'formula',
        tex: 'W = \\frac{1}{2}C\\,V^2 = \\frac{1}{2}Q\\,V',
        caption: 'Energy stored in the electric field of a capacitor',
        where: [
          ['W', '[[energy]] stored, in joules (J)'],
          ['C', 'capacitance (F)'],
          ['V', 'voltage across the capacitor (V)'],
        ],
      },
      {
        type: 'example',
        title: 'Energy in a smoothing capacitor',
        problem: 'A power supply uses a 2200 µF capacitor charged to 35 V. How much energy does it store?',
        steps: [
          '$W = \\frac{1}{2}{C}{V}^2 = 0.5 \\times 2200 \\times 10^{-6} \\times 35^2$',
          '$= 0.5 \\times 0.0022 \\times 1225 = 1.35$ J.',
          'That is enough to give a nasty spark and weld a screwdriver tip if the terminals are shorted.',
        ],
        answer: 'W ≈ 1.35 J',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Capacitors stay charged',
        md: 'A capacitor can hold its charge long after the power is switched off. Before touching a power supply or a camera-flash circuit, discharge large capacitors through a resistor (a few hundred ohms to a few kilohms, suitably rated) and check with a meter — never short them with a screwdriver. Capacitors in line-powered and high-voltage equipment (switch-mode supplies, flash units, microwave ovens) can hold hundreds or thousands of volts long after it is unplugged, enough to kill: leave that equipment to trained people and keep your own experiments to low voltages.',
      },
      { type: 'text', md: '## Faults and testing' },
      {
        type: 'text',
        md:
          '- **Short circuit** — the dielectric has broken down; the meter reads close to 0 Ω.\n' +
          '- **Open circuit** — a lead or internal connection has failed; the capacitor does nothing.\n' +
          '- **Leaky** — the dielectric lets a little current through, so the capacitor cannot hold a charge.\n' +
          '- **Dried-out electrolytic** — common in old equipment: the capacitance drops and its internal resistance (ESR) rises. A bulging top is a giveaway.\n\n' +
          'A capacitance meter (many multimeters have one) gives the value directly. On the resistance range, a good capacitor first reads low while the meter’s small current charges it, then the reading climbs toward infinity. A reading that stays low means a short; one that never moves on a large capacitor means it is open.',
      },
      {
        type: 'figure',
        svg: FIG.ohmmeterTest(),
        caption: 'What the resistance range shows over the first seconds. OL is the meter’s over-range display: more resistance than it can measure. Only the good capacitor both starts low and ends off the scale.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'Connecting two 10 µF capacitors in series gives 20 µF.',
          answer: false,
          explain: 'In series the total is **less** than either one: $C_T = \\frac{10 \\times 10}{10 + 10} = 5$ µF. It is in **parallel** that they add to 20 µF.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'A capacitor is two conductors separated by a dielectric; it stores equal and opposite charges, and energy in the electric field between them.',
          'Current flows in the leads only while the capacitor’s voltage is changing; no charge crosses the dielectric.',
          '$Q = {C}{V}$; one farad holds one coulomb per volt. Practical values are in µF, nF and pF.',
          '$C = \\varepsilon_r\\varepsilon_0 A/d$: more area, less spacing or a higher dielectric constant gives more capacitance.',
          'Parallel capacitances add; in series reciprocals add and the smallest capacitor takes the largest voltage.',
          '$W = \\frac{1}{2}{C}{V}^2$. Electrolytics are polarized. Respect the working voltage and discharge large capacitors before handling.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Where is the energy of a charged capacitor stored?',
        choices: ['In the metal of the plates', 'In the electric field in the dielectric', 'In the magnetic field around the leads', 'In the current flowing through it'],
        answer: 1,
        explain: 'The separated charges create an electric field across the dielectric, and the energy is stored in that field. (Inductors store energy in a magnetic field.)',
      },
      {
        type: 'tf',
        q: 'While a capacitor is charging, electrons flow through the dielectric from one plate to the other.',
        answer: false,
        explain: 'The dielectric is an insulator. Electrons leave one plate and arrive at the other **by way of the external circuit**; none cross the gap.',
      },
      {
        type: 'multi',
        q: 'Which changes would **increase** the capacitance of a parallel-plate capacitor? Select all that apply.',
        choices: ['Larger plates', 'Moving the plates further apart', 'A dielectric with a higher dielectric constant', 'A higher applied voltage'],
        answer: [0, 2],
        explain: '$C = \\varepsilon_r\\varepsilon_0 A/d$. More area and a larger $\\varepsilon_r$ increase C; more spacing reduces it. The applied voltage changes the charge stored, not the capacitance.',
      },
      {
        type: 'order',
        q: 'Put these capacitances in order from **smallest** to **largest**.',
        items: ['47 pF', '10 nF', '0.22 µF', '100 µF', '1 F'],
        explain: 'In farads: $47 \\times 10^{-12}$, $10 \\times 10^{-9}$, $0.22 \\times 10^{-6}$, $100 \\times 10^{-6}$ and 1. Each prefix step is a factor of 1000.',
      },
      {
        type: 'match',
        q: 'Match each capacitor type with the description that fits it best.',
        pairs: [
          ['Aluminum electrolytic', 'Large polarized values for smoothing'],
          ['Multilayer ceramic', 'Small, cheap, good at high frequency'],
          ['Polypropylene film', 'Stable and low-loss for audio and timing'],
          ['Supercapacitor', 'Farads of capacitance at a few volts'],
        ],
        explain: 'Electrolytics give the most capacitance for the size but are polarized; ceramics are the everyday small-value choice; film types are stable; supercapacitors trade voltage rating for huge capacitance.',
      },
      {
        type: 'numeric',
        q: 'Three capacitors of 2.2 µF, 4.7 µF and 3.3 µF are connected in parallel. What is the total capacitance?',
        answer: 10.2e-6,
        unit: 'F',
        calc: '2.2e-6+4.7e-6+3.3e-6',
        explain: 'In parallel they simply add: $2.2 + 4.7 + 3.3 = 10.2$ µF.',
      },
      {
        type: 'mcq',
        q: 'A ceramic capacitor is marked **103**. What is its value?',
        choices: ['103 pF', '1 nF', '10 nF', '100 nF'],
        answer: 2,
        explain: '10 followed by 3 zeros = 10,000 pF = **10 nF** (0.01 µF).',
      },
      { type: 'gen', exercise: 'cap-charge-q' },
      { type: 'gen', exercise: 'cap-energy' },
      { type: 'gen', exercise: 'cap-series-parallel' },
    ],
  });
})();
