/* Lesson: Batteries, cells and internal resistance */
(function () {
  'use strict';

  const FONT = 'font-family="system-ui,sans-serif"';
  const txt = (x, y, s, o) => {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" font-size="' + (o.size || 13) + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') + (o.bold ? ' font-weight="600"' : '') + ' fill="' + (o.color || 'var(--c-ink)') + '" ' + FONT + '>' + s + '</text>';
  };
  const line = (x1, y1, x2, y2, o) => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + ((o && o.color) || 'var(--c-wire)') + '" stroke-width="' + ((o && o.w) || 2.2) + '" stroke-linecap="round"/>';
  /* horizontal cell, + plate on the left, occupying x .. x+40 */
  const cell = (x, y) => line(x, y, x + 15, y) + line(x + 15, y - 16, x + 15, y + 16, { w: 2.4 }) + line(x + 24, y - 8, x + 24, y + 8, { w: 5 }) + line(x + 24, y, x + 40, y) + txt(x + 9, y - 14, '+', { anchor: 'middle', size: 13, bold: true, color: 'var(--c-pos)' });
  const term = (x, y, col) => '<circle cx="' + x + '" cy="' + y + '" r="5" fill="' + col + '"/>';

  /* Cells in series and in parallel. */
  function packsSvg(narrow) {
    const W = narrow ? 340 : 640;
    const H = narrow ? 380 : 200;
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="max-width:' + W + 'px" role="img" aria-label="Three 1.5 V cells in series give 4.5 V; two cells in parallel give 1.5 V with twice the capacity">';
    // series
    const sx = narrow ? 50 : 40;
    const sy = narrow ? 80 : 96;
    s += txt(sx + 120, sy - 56, 'Series: voltages add', { anchor: 'middle', bold: true, size: 14 });
    s += term(sx - 10, sy, 'var(--c-pos)');
    s += line(sx - 10, sy, sx, sy);
    for (let k = 0; k < 3; k++) {
      s += cell(sx + k * 80, sy);
      if (k < 2) s += line(sx + k * 80 + 40, sy, sx + (k + 1) * 80, sy);
      s += txt(sx + k * 80 + 20, sy + 34, '1.5 V', { anchor: 'middle', size: 12, color: 'var(--c-muted)' });
    }
    s += line(sx + 200, sy, sx + 250, sy);
    s += term(sx + 250, sy, 'var(--c-neg)');
    s += txt(sx + 120, sy + 62, '4.5 V, same capacity (Ah)', { anchor: 'middle', size: 13, color: 'var(--c-accent)', bold: true });
    // parallel
    const px = narrow ? 80 : 400;
    const py = narrow ? 260 : 96;
    s += txt(px + 90, py - 56, 'Parallel: capacities add', { anchor: 'middle', bold: true, size: 14 });
    s += line(px, py - 26, px, py + 26) + line(px + 180, py - 26, px + 180, py + 26);
    [py - 26, py + 26].forEach((y) => {
      s += line(px, y, px + 70, y) + cell(px + 70, y) + line(px + 110, y, px + 180, y);
    });
    s += txt(px + 90, py + 2, '1.5 V each', { anchor: 'middle', size: 12, color: 'var(--c-muted)' });
    s += line(px - 24, py, px, py) + term(px - 24, py, 'var(--c-pos)');
    s += line(px + 180, py, px + 204, py) + term(px + 204, py, 'var(--c-neg)');
    s += txt(px + 90, py + 62, '1.5 V, twice the capacity', { anchor: 'middle', size: 13, color: 'var(--c-accent)', bold: true });
    s += '</svg>';
    return s;
  }

  /* A real source: ideal EMF plus internal resistance, with the load. */
  function modelSvg() {
    let s = '<svg viewBox="0 0 520 220" width="100%" style="max-width:520px" role="img" aria-label="A battery drawn as an ideal EMF E in series with an internal resistance r, connected to a load resistance R_L">';
    s += '<rect x="30" y="22" width="190" height="176" rx="10" fill="none" stroke="var(--c-muted)" stroke-width="1.5" stroke-dasharray="6 4"/>';
    s += txt(36, 16, 'the battery', { size: 12, color: 'var(--c-muted)' });
    // EMF circle
    s += '<circle cx="90" cy="140" r="24" fill="var(--c-bg)" stroke="var(--c-wire)" stroke-width="2.4"/>';
    s += txt(90, 132, '+', { anchor: 'middle', bold: true, color: 'var(--c-pos)', size: 15 }) + txt(90, 156, '−', { anchor: 'middle', bold: true, color: 'var(--c-neg)', size: 15 });
    s += txt(124, 136, 'E', { bold: true, size: 15 }) + txt(124, 154, 'ideal EMF', { size: 11, color: 'var(--c-muted)' });
    // r (zigzag)
    s += line(90, 116, 90, 96) + '<polyline points="90,96 82,90 98,82 82,74 98,66 82,58 90,52" fill="none" stroke="var(--c-wire)" stroke-width="2.4" stroke-linejoin="round"/>';
    s += txt(108, 78, 'r', { bold: true, size: 15 }) + txt(108, 95, 'internal', { size: 11, color: 'var(--c-muted)' });
    // wiring to terminals
    s += line(90, 52, 90, 40) + line(90, 40, 220, 40) + line(90, 164, 90, 184) + line(90, 184, 220, 184);
    s += term(220, 40, 'var(--c-pos)') + term(220, 184, 'var(--c-neg)');
    // load
    s += line(220, 40, 420, 40) + line(420, 40, 420, 82) + '<polyline points="420,82 410,88 430,96 410,104 430,112 410,120 420,126" fill="none" stroke="var(--c-wire)" stroke-width="2.4" stroke-linejoin="round"/>' + line(420, 126, 420, 184) + line(420, 184, 220, 184);
    s += txt(440, 100, 'R', { bold: true, size: 15 }) + txt(451, 104, 'L', { size: 11, bold: true }) + txt(440, 120, 'load', { size: 11, color: 'var(--c-muted)' });
    // terminal voltage arrow
    s += '<line x1="300" y1="170" x2="300" y2="56" stroke="var(--c-accent)" stroke-width="1.6"/><path d="M295 64 L300 54 L305 64" fill="none" stroke="var(--c-accent)" stroke-width="1.6"/>';
    s += txt(310, 108, 'V = E − I r', { size: 13, bold: true, color: 'var(--c-accent)' }) + txt(310, 126, 'terminal voltage', { size: 11, color: 'var(--c-muted)' });
    s += txt(320, 32, 'I →', { size: 13, bold: true, color: 'var(--c-analog)' });
    s += '</svg>';
    return s;
  }

  EL.lesson({
    id: 'batteries-and-sources',
    subcategory: 'basics',
    title: 'Batteries, cells and internal resistance',
    summary: 'How a chemical cell makes a voltage, how cells are combined and rated, why a real battery sags under load, and when a load gets the most power.',
    level: 'beginner',
    minutes: 45,
    objectives: [
      'Describe how a cell produces an EMF: oxidation and reduction at two electrodes, ions inside, electrons through the external circuit',
      'Tell primary from secondary cells and recall the voltages of alkaline, NiMH, lead-acid and Li-ion cells',
      'Combine cells in series and parallel, and use ampere-hours to estimate run time and stored energy',
      'Model a real source as an EMF with internal resistance, find r from two measurements and predict the terminal voltage',
      'Apply maximum power transfer ($R_L = r$) and compare ideal voltage and current sources',
    ],
    references: [
      { book: 'grob', where: 'Chapter 12, Batteries (12–2 The Voltaic Cell, 12–3 Primary Cells, 12–4 Lead-Acid Wet Cell, 12–5 Additional Secondary Cells, 12–6 Series and Parallel Cells, 12–8 Internal Resistance of a Generator, 12–9 Constant-Voltage and Constant-Current Sources, 12–10 Matching a Load Resistance to the Generator r_i)' },
      { book: 'floyd', where: 'Chapter 2, 2–3 Voltage (DC voltage sources and batteries); Chapter 3, 3–7 Power Supplies and Batteries (ampere-hour ratings); Chapter 4, 4–5 Voltage Sources in Series; Chapter 6, 6–7 The Maximum Power Transfer Theorem' },
      { book: 'scherz', where: 'Chapter 3, 3.2 Batteries (3.2.1 How a Cell Works; 3.2.5 Battery Capacity; 3.2.6 Note on Internal Voltage Drop)' },
    ],
    tags: ['battery', 'cell', 'EMF', 'electrolyte', 'primary cell', 'secondary cell', 'lithium-ion', 'lead-acid', 'ampere-hour', 'internal resistance', 'terminal voltage', 'maximum power transfer', 'current source'],
    blocks: [
      {
        type: 'text',
        md:
          'A battery is a pump for charge that runs on chemistry. Inside it, two different materials want to trade electrons, and the only route the battery allows them is through **your** circuit. ' +
          'That is why a battery has a voltage before anything is connected, why it slowly runs down, and why it heats up when you short it.\n\n' +
          'Real batteries are not the perfect constant-voltage sources drawn in circuit diagrams. Their voltage sags as the current rises, they hold a limited amount of charge, and some of them can be dangerous. This lesson builds a simple, accurate model of a real source that you can use for any battery or power supply.',
      },
      {
        type: 'text',
        md:
          '## How a cell makes a voltage\n\n' +
          'Dip two different metals into a conducting solution, the **[[electrolyte]]**, and you have a **[[cell]]**. Take zinc and copper:\n\n' +
          '* Zinc gives up electrons easily. Zinc atoms leave the electrode as **Zn²⁺ ions** and go into the solution, leaving two electrons each behind. The zinc becomes the **negative** terminal. Losing electrons is called **oxidation**.\n' +
          '* At the copper electrode, **Cu²⁺ ions** from the solution take electrons from the metal and settle on it as copper atoms. Gaining electrons is **reduction**, and this electrode becomes the **positive** terminal.\n' +
          '* The electrons can only get from the zinc to the copper through the **external circuit** — that is the current you use. Inside the cell the charge is carried by **ions** drifting through the electrolyte, so the circuit is complete.',
      },
      {
        type: 'formula',
        tex: '\\text{Zn} + \\text{Cu}^{2+} \\to \\text{Zn}^{2+} + \\text{Cu}',
        caption: 'The overall reaction of a zinc–copper cell, worth about 1.10 V. It is two half-reactions: $\\text{Zn} \\to \\text{Zn}^{2+} + 2e^-$ at the zinc (oxidation, the negative electrode) and $\\text{Cu}^{2+} + 2e^- \\to \\text{Cu}$ at the copper (reduction, the positive electrode).',
        where: [
          ['\\text{Zn}^{2+}, \\text{Cu}^{2+}', 'zinc and copper ions in the solution, each missing two electrons'],
          ['e^-', 'an electron, which travels through the external wire'],
        ],
      },
      {
        type: 'sim',
        id: 'cell-inside',
        title: 'Inside a zinc–copper cell',
        caption: 'Switch the load on and off. With the switch open the reaction stalls and the meter shows the full EMF; with a load, ions move inside and electrons move outside. Speed up the chemistry to run the cell down.',
      },
      {
        type: 'text',
        md:
          'The voltage a cell produces with no current flowing is its **[[electromotive force]]** (EMF), the energy the chemistry gives each coulomb. It is set by **which two materials** react, not by the size of the cell: a tiny AAA and a big D alkaline cell both give about 1.5 V. Size decides how **much** charge it can deliver.\n\n' +
          'Strictly a **[[battery]]** is several cells connected together; a 9 V battery holds six cells and a car battery six. In everyday speech a single AA cell is called a battery too.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Which end is the anode?',
        md: 'The **anode** is where oxidation happens. While a cell is discharging that is the negative terminal (the zinc above), and the cathode is the positive one. Battery makers keep these names for the two electrodes even while a rechargeable cell is being charged and the reactions run backwards — so when you read a datasheet, “anode” almost always means the negative electrode.',
      },
      {
        type: 'text',
        md:
          '## Primary and secondary cells\n\nSome cells are made to be used once, others to be recharged hundreds or thousands of times.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Primary cells',
            md: 'Used once. The reaction cannot be reversed safely, so the cell is discarded (and recycled) when flat. **Never try to recharge one**: it can leak or burst. Examples: zinc-carbon, alkaline, lithium coin cells, silver-oxide watch cells.',
          },
          {
            title: 'Secondary cells',
            md: 'Rechargeable. A charger drives current **into** the positive terminal and pushes the reaction backwards, restoring the chemicals. Examples: lead-acid, nickel-metal hydride (NiMH), lithium-ion (Li-ion).',
          },
        ],
      },
      {
        type: 'table',
        head: ['Chemistry', 'Type', 'Nominal cell voltage', 'Full / empty (approx.)', 'Typical use'],
        rows: [
          ['Zinc-carbon', 'primary', '1.5 V', '1.6 V / 0.9 V', 'cheap, low-drain: clocks, remotes'],
          ['Alkaline', 'primary', '1.5 V', '1.6 V / 0.9 V', 'AA, AAA, C, D, 9 V (six cells)'],
          ['Lithium coin (Li-MnO₂)', 'primary', '3.0 V', '3.2 V / 2.0 V', 'CR2032: watches, real-time clocks'],
          ['Silver oxide', 'primary', '1.55 V', 'very flat curve', 'watches, calculators, small instruments'],
          ['Nickel-metal hydride', 'secondary', '1.2 V', '1.4 V / 1.0 V', 'rechargeable AA and AAA'],
          ['Lead-acid', 'secondary', '2.0 V', '2.12 V / 1.75 V', '12 V (six cells): cars, UPS, alarms'],
          ['Lithium-ion', 'secondary', '3.6 to 3.7 V', '4.2 V / 3.0 V', 'phones, laptops, tools, electric cars'],
          ['Lithium iron phosphate', 'secondary', '3.2 V', '3.6 V / 2.5 V', 'solar storage, long-life packs'],
        ],
        caption: 'Voltages per cell. The nominal voltage is a typical value during discharge; a fresh cell starts a little higher and falls as it runs down.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Batteries store a lot of energy',
        md:
          '* **Lithium-ion** cells can catch fire or vent violently if they are shorted, crushed, punctured, over-charged, over-discharged or charged when very cold. A swollen or damaged cell must not be charged or used. Always use the right charger and a protection circuit.\n' +
          '* **Lead-acid** batteries contain sulfuric acid and give off **hydrogen** while charging: ventilate, and keep sparks and flames away. Their internal resistance is so low that a spanner across the terminals can draw hundreds of amperes, weld itself in place and burn you — take off rings and watches.\n' +
          '* Never throw any battery into a fire, and recycle old ones.',
      },
      {
        type: 'text',
        md:
          '## Cells in series and in parallel\n\n' +
          'One cell rarely gives the voltage or the capacity a device needs, so cells are combined:\n\n' +
          '* **Series** (+ of one to − of the next): the **voltages add**. The same current flows through every cell, so the capacity in ampere-hours stays that of one cell. The internal resistances add too.\n' +
          '* **Parallel** (all + together, all − together): the voltage stays that of one cell but the **capacities add**, and the pack can supply more current because the internal resistances are in parallel.\n\n' +
          'Large packs do both. A pack labelled **3S2P** has three groups in series, each made of two cells in parallel.',
      },
      { type: 'figure', svg: packsSvg(false), svgNarrow: packsSvg(true), caption: 'Series connection raises the voltage; parallel connection raises the capacity and the current the pack can give.' },
      {
        type: 'formula',
        tex: 'V_{pack} = n_s V_{cell}, \\quad C_{pack} = n_p C_{cell}',
        caption: 'A pack of identical cells, $n_s$ in series and $n_p$ in parallel. Its internal resistance is $r_{pack} = (n_s / n_p)\\, r_{cell}$.',
        where: [
          ['n_s, n_p', 'number of cells (or groups) in series, and in parallel'],
          ['C', 'capacity in ampere-hours (Ah)'],
          ['r', 'internal resistance'],
        ],
      },
      {
        type: 'example',
        title: 'A 3S2P lithium-ion pack',
        problem: 'Six 18650 Li-ion cells, each 3.6 V, 3.0 Ah and 0.05 Ω, are built into a 3S2P pack. Find the pack voltage, capacity, internal resistance and stored energy.',
        steps: [
          'Voltage: three in series, $3 \\times 3.6$ = **10.8 V**.',
          'Capacity: two in parallel, $2 \\times 3.0$ = **6.0 Ah**.',
          'Internal resistance: $r_{pack} = (3/2) \\times 0.05$ = **0.075 Ω**.',
          'Energy: $10.8 \\text{ V} \\times 6.0 \\text{ Ah}$ = **64.8 Wh** — the same as 6 × 3.6 V × 3.0 Ah, as it must be.',
        ],
        answer: '10.8 V, 6.0 Ah, 0.075 Ω, about 65 Wh.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Match the cells',
        md: 'Only combine cells of the same type, capacity, age and state of charge. In a series string the weakest cell empties first and is then driven **backwards** by the others; in parallel a full cell dumps current into an empty one. Both can damage cells, and with lithium cells both are dangerous.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'How many 1.2 V NiMH cells must be connected in series to make a 9.6 V pack?',
          answer: 8,
          tolerance: 0.001,
          calc: '9.6/1.2',
          explain: '9.6 V ÷ 1.2 V per cell = **8 cells** in series.',
        },
      },
      {
        type: 'text',
        md:
          '## Capacity and run time\n\n' +
          'A battery’s **[[ampere-hour|capacity]]** is the charge it can deliver, measured in ampere-hours (Ah) or milliampere-hours (mAh). 1 Ah is one ampere for one hour — or 0.1 A for ten hours, or 3600 coulombs. Multiply by the voltage to get the stored **energy** in watt-hours.',
      },
      {
        type: 'formula',
        tex: 't \\approx \\frac{C}{I}, \\qquad E_{stored} = V_{nom} \\times C',
        caption: 'Estimated run time and stored energy.',
        where: [
          ['t', 'run time, in hours (h)'],
          ['C', 'capacity, in ampere-hours (Ah); 2500 mAh = 2.5 Ah'],
          ['I', 'average current drawn, in amperes (A)'],
          ['E_{stored}', 'stored energy, in watt-hours (Wh)'],
          ['V_{nom}', 'nominal voltage of the battery'],
        ],
      },
      {
        type: 'example',
        title: 'How many phone charges in a power bank?',
        problem: 'A power bank is marked 10 000 mAh at 3.7 V. A phone battery holds 4000 mAh at 3.85 V. The bank’s step-up converter and the phone’s charger together are about 85 % efficient. Roughly how many full charges can the bank give?',
        steps: [
          'Compare energies, not mAh, because the voltages differ. Bank: $3.7 \\times 10 = 37$ Wh.',
          'Phone: $3.85 \\times 4.0 = 15.4$ Wh.',
          'Energy actually delivered: $37 \\times 0.85 = 31.5$ Wh.',
          'Charges: $31.5 / 15.4 \\approx$ **2.0**.',
        ],
        answer: 'About two full charges — not the 2.5 that comparing mAh would suggest.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Capacity depends on how hard you work the battery',
        md: 'The rated capacity is measured at a gentle current (often the 20-hour rate for lead-acid, 0.2C for Li-ion). Draw current faster, or use the battery in the cold, and you get noticeably less: the internal losses rise and the voltage reaches its cut-off sooner. Treat $t = C/I$ as an upper estimate for heavy loads.',
      },
      {
        type: 'text',
        md:
          '## C-rate, Peukert’s law and choosing a chemistry\n\n' +
          'Battery currents are often quoted as a **C-rate**: the current divided by the capacity in ampere-hours. On a 2 Ah cell, 1C is 2 A (flat in about an hour), 0.5C is 1 A and 2C is 4 A. Datasheets give the largest safe charge and discharge currents this way.\n\n' +
          'The faster you discharge, the less capacity you get. For lead-acid batteries an empirical rule, **Peukert’s law**, puts a number on it. Lithium-ion cells are much less affected, with an exponent close to 1.',
      },
      {
        type: 'formula',
        tex: 't = H\\left(\\frac{C}{I\\,H}\\right)^{k}',
        caption: 'Peukert’s law: run time at a current other than the rated one. With $k = 1$ it reduces to $t = C/I$.',
        where: [
          ['t', 'run time at current $I$, in hours'],
          ['H', 'discharge time at which the capacity is rated, in hours (often 20 h for lead-acid)'],
          ['C', 'rated capacity, in Ah'],
          ['I', 'actual discharge current, in A'],
          ['k', 'Peukert exponent: about 1.1–1.3 for lead-acid'],
        ],
      },
      {
        type: 'example',
        title: 'A leisure battery under a heavy load',
        problem: 'A 12 V, 100 Ah lead-acid battery is rated at the 20-hour rate (5 A) and has $k$ = 1.2. How long does it run an inverter drawing 25 A?',
        steps: [
          'Naive estimate: 100 Ah / 25 A = 4 h.',
          'Peukert: $C/(IH)$ = 100/(25 × 20) = 0.2, and $0.2^{1.2}$ = 0.145.',
          '$t$ = 20 h × 0.145 = **2.9 h**, so the battery delivers only about 72 Ah at this rate.',
        ],
        answer: 'About 2.9 hours, not 4.',
      },
      {
        type: 'table',
        head: ['Chemistry', 'Energy per kg', 'Self-discharge', 'Charging'],
        rows: [
          ['Alkaline (primary)', '100–150 Wh/kg', 'about 2–3 % per year', 'never recharge'],
          ['Lithium primary (coin, AA)', '250–300 Wh/kg', 'about 1 % per year', 'never recharge'],
          ['NiMH', '60–120 Wh/kg', '15–30 % per month (low self-discharge types: 15–25 % per year)', 'constant current; the charger stops on a small voltage dip, a temperature rise or a timer'],
          ['Lead-acid', '30–40 Wh/kg', '3–5 % per month', 'constant voltage (about 2.40–2.45 V per cell), then float at 2.25–2.30 V per cell; store charged'],
          ['Lithium-ion', '150–260 Wh/kg', '2–3 % per month', 'constant current, then constant voltage at 4.20 V per cell (typical) until the current falls to about C/10–C/20; no trickle charge'],
          ['Lithium iron phosphate', '90–160 Wh/kg', '1–3 % per month', 'constant current, then constant voltage at about 3.6 V per cell'],
        ],
        caption: 'Typical figures; individual products differ, so the cell maker’s datasheet always wins. Self-discharge rises with temperature.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Charge with the right charger',
        md: 'The constant-current-then-constant-voltage charge of a lithium-ion cell looks just like a [bench supply](#lesson-bench-instruments) with its current limit set, but a proper charger also watches temperature, stops at the right moment and refuses damaged or very cold cells. Use a charger made for the chemistry and the pack, with a protection circuit on every lithium cell, and never leave a charging lithium pack where a fire could spread. Large batteries can also deliver enormous fault currents: see [electrical safety](#lesson-electrical-safety).',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 60 Ah lead-acid battery is rated at the 20-hour rate and has a Peukert exponent of 1.25. How long does it last at 12 A?',
          answer: 3.54,
          unit: 'h',
          tolerance: 0.02,
          calc: '20*(60/(12*20))^1.25',
          explain: '$C/(IH)$ = 60/(12 × 20) = 0.25 and $0.25^{1.25}$ = 0.177, so $t$ = 20 × 0.177 = **3.5 h**, against 5 h from $C/I$.',
        },
      },
      {
        type: 'text',
        md:
          '## Internal resistance and terminal voltage\n\n' +
          'Connect a load and the voltage at the terminals drops a little. Increase the current and it drops more. Every real source behaves as if an ideal EMF $E$ were hidden in series with a small **[[internal resistance]]** $r$ — the resistance of the electrolyte, the electrodes and the connections, plus the sluggishness of the chemistry.',
      },
      { type: 'figure', svg: modelSvg(), caption: 'The model of a real source: an ideal EMF in series with its internal resistance. Only the terminals can be reached.' },
      {
        type: 'formula',
        tex: 'I = \\frac{E}{R_L + r}, \\qquad V = E - I r = I R_L',
        caption: 'Current and **[[terminal voltage]]** of a source with internal resistance.',
        where: [
          ['E', 'EMF: the open-circuit voltage, in volts'],
          ['r', 'internal resistance, in ohms'],
          ['R_L', 'load resistance, in ohms'],
          ['V', 'terminal voltage, what a voltmeter across the battery reads'],
          ['I r', 'the voltage lost inside the battery'],
        ],
      },
      {
        type: 'text',
        md:
          'Two consequences follow at once:\n\n' +
          '* With **no load** ($I = 0$) there is no drop inside, so a voltmeter reads the full EMF. A worn-out battery can read almost normal open-circuit and still collapse as soon as it has to deliver current. **Test batteries under load.**\n' +
          '* With a **short circuit** ($R_L = 0$) only $r$ limits the current: $I_{sc} = E/r$. For a car battery with $r$ = 0.02 Ω that is over 600 A.\n\n' +
          'Internal resistance differs hugely between batteries: about 0.15 Ω for a fresh alkaline AA, 1.5 to 2 Ω for a 9 V battery, a few hundredths of an ohm for a Li-ion cell and about 0.01 to 0.02 Ω for a car battery. It rises as a battery ages, runs down or gets cold.',
      },
      {
        type: 'sim',
        id: 'internal-resistance',
        title: 'Battery under load',
        caption: 'Switch the load off to read $E$, then on to see the terminal voltage sag. Lower $R_L$ and watch the current rise and the voltage fall. Try the **12 V lead-acid** with a very small load — and the **mystery box**, whose $E$ and $r$ you must measure.',
      },
      {
        type: 'example',
        title: 'Measuring internal resistance',
        problem: 'A 9 V battery reads 9.40 V with nothing connected. With a 47 Ω resistor across it, the meter reads 9.07 V. Find the internal resistance, and the terminal voltage you would expect with a 10 Ω load.',
        steps: [
          'Open-circuit reading = EMF: $E$ = 9.40 V.',
          'Load current: $I = V/R_L = 9.07 / 47$ = 0.193 A.',
          'Voltage lost inside: $9.40 - 9.07$ = 0.33 V, so $r = 0.33 / 0.193$ = **1.71 Ω**.',
          'With 10 Ω: $I = 9.40 / (10 + 1.71)$ = 0.803 A, and $V = 0.803 \\times 10$ = **8.03 V**.',
        ],
        answer: 'r ≈ 1.7 Ω; about 8.0 V across a 10 Ω load.',
      },
      {
        type: 'keys',
        calc: [{ expr: '9.07/47', label: 'Load current', store: 'A', unit: 'A' }, { expr: '(9.40-9.07)/A', label: 'Internal resistance' }],
        unit: 'Ω',
        title: 'On the calculator: internal resistance from the two readings',
        caption: 'Memory A keeps the unrounded current for the second step, so nothing is lost by rounding it to 0.193 on the way.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'An old remote-control battery reads 1.45 V on a meter but the remote does not work. What is the most likely explanation?',
          choices: [
            'The meter is faulty: 1.45 V is plenty',
            'The battery’s internal resistance has risen, so its voltage collapses when current is drawn',
            'The battery has too much capacity',
            'The battery’s EMF has risen above normal',
          ],
          answer: 1,
          explain: 'A voltmeter draws almost no current, so it reads nearly the EMF however high $r$ is. Under load the drop $I r$ across the large internal resistance pulls the terminal voltage down. Test batteries under load.',
        },
      },
      {
        type: 'text',
        md:
          '## Maximum power transfer\n\n' +
          'Which load gets the **most power** from a source? A large $R_L$ takes little current; a small one takes lots of current but has little voltage across it. The best compromise comes when the load matches the source:',
      },
      {
        type: 'formula',
        tex: 'P_L = \\frac{E^2 R_L}{(R_L + r)^2}, \\quad P_{max} = \\frac{E^2}{4r}',
        caption: 'Load power, and its maximum, reached when $R_L = r$ — the **[[maximum power transfer]]** condition.',
        where: [
          ['P_L', 'power delivered to the load, in watts'],
          ['P_{max}', 'the largest power the source can deliver to any load'],
          ['E, r', 'EMF and internal resistance of the source'],
        ],
      },
      {
        type: 'formula',
        tex: '\\eta = \\frac{P_L}{P_L + P_r} = \\frac{R_L}{R_L + r}',
        caption: 'Efficiency: the fraction of the power that reaches the load. At $R_L = r$ it is only 50 %.',
        where: [
          ['\\eta', 'efficiency, a number between 0 and 1 (often given as %)'],
          ['P_r', 'power turned into heat inside the source, $I^2 r$'],
        ],
      },
      {
        type: 'example',
        title: 'Matching a signal source',
        problem: 'A signal generator has an open-circuit output of 2.0 V and an internal (output) resistance of 50 Ω. Find the power delivered to loads of 10 Ω, 50 Ω and 250 Ω.',
        steps: [
          '10 Ω: $I = 2.0/60$ = 33.3 mA, $P = I^2 R_L = 0.0333^2 \\times 10$ = **11.1 mW**.',
          '50 Ω (matched): $I = 2.0/100$ = 20 mA, $P = 0.020^2 \\times 50$ = **20 mW** $= E^2/4r$.',
          '250 Ω: $I = 2.0/300$ = 6.67 mA, $P = 0.00667^2 \\times 250$ = **11.1 mW**.',
          'The matched load gets the most. Curiously 10 Ω and 250 Ω get the same power: $10 \\times 250 = 50^2$, they sit symmetrically either side of the peak on a log scale.',
        ],
        answer: '11.1 mW, 20 mW (maximum), 11.1 mW.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Match for power, not for efficiency',
        md: 'Matching suits **weak signal sources** — an antenna, a sensor, an RF stage — where getting the most power matters and the waste does not. Batteries, power supplies and the mains grid do the opposite: they keep $R_L$ much larger than $r$ so that almost all the energy reaches the load. The same rule holds for any linear circuit seen from two terminals, with $r$ replaced by its Thevenin resistance — see [Thevenin’s and Norton’s theorems](#lesson-thevenin-norton).',
      },
      {
        type: 'text',
        md:
          '## Ideal voltage and current sources\n\n' +
          'Circuit diagrams use two idealised sources. Real ones approach them when the load suits them:',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Ideal voltage source',
            md: 'Keeps the **same voltage** whatever current the load takes: its internal resistance is zero. Drawn as a battery or a circle marked + and −. A real source behaves like one when $R_L \\gg r$ — a bench supply, a car battery with a lamp. Never short-circuit one: the ideal current would be infinite.',
          },
          {
            title: 'Ideal current source',
            md: 'Pushes the **same current** whatever the load resistance: its internal resistance is infinite, so the voltage across it is whatever $I R_L$ requires. Drawn as a circle with an arrow. A high voltage in series with a large resistance behaves like one for small loads, and transistors make good ones. Never leave one open-circuit: the ideal voltage would be infinite.',
          },
        ],
      },
      {
        type: 'example',
        title: 'A near-constant current',
        problem: 'A 100 V supply feeds loads through a 100 kΩ series resistor. Find the current into a short circuit and into a 1 kΩ load.',
        steps: [
          'Short circuit: $I = 100 / 100\\,000$ = **1.000 mA**.',
          '1 kΩ load: $I = 100 / 101\\,000$ = **0.990 mA** — only 1 % less.',
          'For any load small compared with 100 kΩ, the current is almost fixed at 1 mA: this source acts as a current source.',
        ],
        answer: '1.000 mA and 0.990 mA.',
      },
      {
        type: 'keypoints',
        items: [
          'A cell turns chemical energy into electrical energy: oxidation at the negative electrode, reduction at the positive one, ions inside, electrons outside.',
          'EMF depends on the chemistry (alkaline 1.5 V, NiMH 1.2 V, lead-acid 2 V, Li-ion 3.6–3.7 V per cell); size sets the capacity.',
          'Primary cells are used once; secondary cells are recharged by driving the reaction backwards.',
          'Series: voltages add, capacity stays. Parallel: capacity adds, voltage stays. Only combine matched cells.',
          'Capacity in Ah: run time ≈ C/I. Energy in Wh = V × Ah; compare batteries by Wh when their voltages differ.',
          'C-rate = current ÷ capacity. At high rates the capacity falls (Peukert’s law for lead-acid). Charge each chemistry its own way: CC then CV for Li-ion and lead-acid, CC with end-of-charge detection for NiMH, and never recharge primary cells.',
          'A real source = EMF E in series with internal resistance r: V = E − Ir. Open-circuit reads E; short-circuit current is E/r.',
          'Load power is greatest when R_L = r, giving E²/4r at 50 % efficiency. Power systems keep R_L ≫ r instead.',
          'An ideal voltage source has r = 0; an ideal current source has r = ∞.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'In a zinc–copper cell, why is the zinc electrode the negative terminal?',
        choices: [
          'Zinc atoms leave as positive ions, leaving their electrons behind on the zinc',
          'Copper ions carry electrons to the zinc through the solution',
          'Zinc is a better conductor than copper',
          'Protons flow out of the zinc into the wire',
        ],
        answer: 0,
        explain: 'Each zinc atom that dissolves becomes Zn²⁺ and leaves two electrons on the electrode, so the zinc builds up a negative charge (oxidation). The electrons can only leave through the external circuit.',
      },
      {
        type: 'match',
        q: 'Match each chemistry with its nominal voltage per cell.',
        pairs: [
          ['Alkaline', '1.5 V'],
          ['Nickel-metal hydride', '1.2 V'],
          ['Lead-acid', '2.0 V'],
          ['Lithium-ion', '3.6–3.7 V'],
          ['Lithium coin cell (CR2032)', '3.0 V'],
        ],
        explain: 'These values are worth memorising. A 12 V car battery is six 2 V lead-acid cells; a 9 V alkaline battery is six 1.5 V cells.',
      },
      {
        type: 'multi',
        q: 'Which of these are **secondary** (rechargeable) cells? (choose all that apply)',
        choices: ['Lead-acid', 'Alkaline', 'Lithium-ion', 'Nickel-metal hydride', 'Zinc-carbon'],
        answer: [0, 2, 3],
        explain: 'Lead-acid, Li-ion and NiMH can be recharged. Alkaline and zinc-carbon cells are primary cells: trying to charge them can make them leak or burst.',
      },
      {
        type: 'mcq',
        q: 'Six identical cells, each 3.6 V and 2.5 Ah, are wired as a 2S3P pack. What does the pack provide?',
        choices: ['21.6 V, 2.5 Ah', '7.2 V, 7.5 Ah', '10.8 V, 5.0 Ah', '3.6 V, 15 Ah'],
        answer: 1,
        explain: 'Two in series: $2 \\times 3.6$ = 7.2 V. Three in parallel: $3 \\times 2.5$ = 7.5 Ah. Check: 7.2 V × 7.5 Ah = 54 Wh = 6 × 3.6 V × 2.5 Ah.',
      },
      {
        type: 'numeric',
        q: 'A 2400 mAh battery powers a device that draws an average of 150 mA. Roughly how long will it run?',
        answer: 16,
        unit: 'h',
        tolerance: 0.02,
        calc: '2400/150',
        explain: '$t = C/I$ = 2400 mAh ÷ 150 mA = **16 h** (a little less in practice at higher currents).',
      },
      {
        type: 'numeric',
        q: 'A car battery has an EMF of 12.6 V and an internal resistance of 0.020 Ω. What is its terminal voltage while the starter motor draws 150 A?',
        answer: 9.6,
        unit: 'V',
        tolerance: 0.01,
        calc: '12.6-150*0.02',
        explain: '$V = E - I r$ = 12.6 − 150 × 0.020 = 12.6 − 3.0 = **9.6 V**. That is why the headlights dim while the engine is cranking.',
      },
      {
        type: 'numeric',
        q: 'An AA cell reads 1.58 V with no load and 1.43 V with a 4.7 Ω resistor connected. What is its internal resistance?',
        answer: 0.493,
        unit: 'Ω',
        tolerance: 0.03,
        calc: [{ expr: '1.43/4.7', label: 'Current', store: 'A', unit: 'A' }, { expr: '1.58-1.43', label: 'Drop inside the cell', unit: 'V' }, { expr: 'Ans/A', label: 'Internal resistance' }],
        explain: '$I = 1.43 / 4.7$ = 0.304 A. Drop inside = 1.58 − 1.43 = 0.15 V. $r = 0.15 / 0.304$ = **0.49 Ω** — a fairly worn cell.',
      },
      {
        type: 'mcq',
        q: 'A source has an internal resistance of 8 Ω. Which load receives the most power, and what is the efficiency then?',
        choices: ['0 Ω, 100 %', '8 Ω, 50 %', '8 Ω, 100 %', '80 Ω, 91 %'],
        answer: 1,
        explain: 'Maximum power transfer happens at $R_L = r$ = 8 Ω. The same current flows through $r$ and $R_L$, so they dissipate equal power: the efficiency is **50 %**. An 80 Ω load is more efficient but receives less power.',
      },
      {
        type: 'mcq',
        q: 'An ideal current source drives a resistor. If the resistance is doubled, the voltage across it…',
        choices: ['halves', 'stays the same', 'doubles', 'drops to zero'],
        answer: 2,
        explain: 'An ideal current source keeps $I$ fixed, so $V = I R$ doubles when R doubles. (An ideal voltage source would keep V fixed and halve the current instead.)',
      },
      { type: 'gen', exercise: 'cells-series-parallel' },
      { type: 'numeric', q: 'A 3000 mAh lithium-ion cell is discharged at 2C. What current is that?', answer: 6, unit: 'A', tolerance: 0.01, calc: '2*3', explain: '1C for a 3 Ah cell is 3 A, so 2C is **6 A**, enough to empty it in about half an hour.' },
    ],
  });
})();
