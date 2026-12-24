/* Lesson: Connecting batteries: polarity, ground and packs — with its figures, two labs, five exercises and
 * glossary terms. The circuits follow two classroom worksheets, "Multiple DC Voltage" and "Connecting Batteries". */
(function () {
  'use strict';
  const EL = window.EL, BT = EL.batt;
  const T = BT.text, L = BT.path, MUT = 'var(--c-muted)';

  /* ====================================================================== figures */
  /* One cell measured both ways */
  function leadsFig() {
    const one = (x, rev) => {
      const lead = (a, b, red) => BT.lead(`M${a} 146C${a} 176 ${b} 176 ${b} 216V240`, red);
      return T(x, 24, rev ? 'Leads swapped' : 'Red on +, black on −', { sz: 16, w: 700 }) + BT.meter(x, 92, (rev ? '−' : '+') + '1.5 V', { w: 170, h: 92, sz: 28 }) +
        `<circle cx="${x - 40}" cy="146" r="8" fill="#1c1f26" stroke="#e8ecf4" stroke-width="2"/><circle cx="${x + 40}" cy="146" r="8" fill="#d03a2b" stroke="#e8ecf4" stroke-width="2"/>` +
        T(x - 56, 158, 'COM', { a: 'end', sz: 13, c: MUT }) + T(x + 56, 158, 'V Ω', { a: 'start', sz: 13, c: MUT }) +
        lead(x - 40, x - 92, false) + lead(x + 40, x + 92, true) + BT.cell(x, 252, { v: 1.5, dir: rev ? 'l' : 'r', len: 150, th: 48 });
    };
    return BT.wrap(720, 292, 'A meter on a 1.5 volt cell. With red on plus it reads plus 1.5 volts; with the cell turned around it reads minus 1.5 volts', one(180, false) + one(540, true));
  }
  /* Walking through a battery */
  function walkFig() {
    const one = (x, rev) => {
      const up = !rev, c = up ? 'var(--c-pos)' : 'var(--c-neg)', y = 74;
      return L(`M${x - 150} ${y}H${x + 150}`) + BT.cell(x, y, { v: 9, dir: rev ? 'l' : 'r', len: 124 }) + L(`M${x - 128} 28H${x + 116}`, 'var(--c-warn)', 4) + `<path d="M${x + 116} 18l20 10 -20 10z" style="fill:var(--c-warn)"/>` +
        T(x - 134, 18, 'you walk this way', { a: 'start', sz: 13.5, c: MUT }) + T(x - 118, 122, up ? 'in at −' : 'in at +', { sz: 15 }) + T(x + 118, 122, up ? 'out at +' : 'out at −', { sz: 15 }) +
        L(up ? `M${x - 120} 196H${x - 40}L${x + 40} 150H${x + 120}` : `M${x - 120} 150H${x - 40}L${x + 40} 196H${x + 120}`, c, 4) + T(x, up ? 222 : 222, up ? 'up: +9 V' : 'down: −9 V', { sz: 18, w: 700, c });
    };
    return BT.wrap(720, 236, 'Going through a battery from minus to plus raises the voltage by 9 volts; from plus to minus lowers it by 9 volts', one(180, false) + one(540, true));
  }
  /* The four connections with their symbols */
  function fourFig() {
    const P = [
      [{ t: 's', c: [{ v: 1.5 }, { v: 1.5 }] }, 'Series-aiding', '1.5 + 1.5 = 3 V', 'good'],
      [{ t: 's', c: [{ v: 1.5 }, { v: 1.5, rev: 1 }] }, 'Series-opposing', '1.5 − 1.5 = 0 V', 'warn'],
      [{ t: 'p', b: [[{ v: 1.5 }], [{ v: 1.5 }]] }, 'Parallel, + to +', '1.5 V, twice the current', 'good'],
      [{ t: 'p', b: [[{ v: 1.5 }], [{ v: 1.5, dn: 1 }]] }, 'Parallel, + to −', 'short circuit!', 'bad'],
    ];
    const inner = (sp, sym) => BT.pairSvg(sp, { sym }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
    const s = P.map(([sp, a, b, k], i) => { const x = i * 236; return `<g transform="translate(${x} 34)">${inner(sp, false)}</g><g transform="translate(${x} 206)">${inner(sp, true)}</g>` + T(x + 115, 24, a, { sz: 17, w: 700 }) + T(x + 115, 416, b, { sz: 16, w: 700, c: `var(--c-${k})` }) + (i ? L(`M${x - 3} 40V400`, 'var(--c-line)', 1.5) : ''); }).join('');
    return BT.wrap(940, 432, 'Four ways to connect two 1.5 volt cells, as real cells and as symbols: series-aiding 3 volts, series-opposing 0 volts, parallel plus to plus 1.5 volts, parallel plus to minus a short circuit', s);
  }
  /* Why a parallel pair is a loop */
  function loopFig() {
    const one = (x, rev, title, sum, k) => {
      const l = x - 74, r = x + 74, s = L(`M${l} 60H${r}V232H${l}Z`), arr = (px, up) => `<path d="M${px} ${up ? 178 : 114}V${up ? 122 : 170}" style="stroke:var(--c-pos);stroke-width:4;fill:none"/><path d="M${px - 8} ${up ? 124 : 168}h16l-8 ${up ? -14 : 14}z" style="fill:var(--c-pos)"/>`;
      return s + BT.cell(l, 146, { v: 3, dir: 'u', len: 112, th: 46, hot: rev ? 0.5 : 0 }) + BT.cell(r, 146, { v: 3, dir: rev ? 'd' : 'u', len: 112, th: 46, hot: rev ? 0.5 : 0 }) + arr(l - 42, true) + arr(r + 42, !rev) +
        T(x, 28, title, { sz: 16.5, w: 700 }) + T(x, 136, rev ? '3 + 3' : '3 − 3', { sz: 17 }) + T(x, 160, sum, { sz: 18, w: 700, c: k }) + T(x, 266, rev ? 'both push the same way around' : 'they push against each other', { sz: 14.5, c: MUT });
    };
    return BT.wrap(720, 284, 'Two 3 volt batteries in parallel seen as a loop: plus to plus they cancel to 0 volts, plus to minus they add to 6 volts around the loop', one(180, false, 'Good: + to +', '= 0 V', 'var(--c-good)') + one(540, true, 'Never: + to −', '= 6 V', 'var(--c-bad)'));
  }
  /* 3 V packs of the worksheet, as a schematic */
  function packFig() {
    const n = 6, x0 = 70, st = 118, yt = 44, yb = 250;
    let s = L(`M${x0 - 34} ${yt}H${x0 + st * (n - 1) + 34}M${x0 - 34} ${yb}H${x0 + st * (n - 1) + 34}`);
    for (let i = 0; i < n; i++) {
      const x = x0 + st * i, two = i > 3;
      s += L(`M${x} ${yt}V${yb}`);
      (two ? [[100, 1.5], [194, 1.5]] : [[147, 3]]).forEach(([y, v]) => { s += `<rect x="${x - 4}" y="${y - 6}" width="8" height="12" style="fill:var(--c-sim-bg)"/>` + BT.cell(x, y, { v, dir: 'u', len: 60, th: 40, sym: true }); });
      s += [yt, yb].map((y) => `<circle cx="${x}" cy="${y}" r="4.5" style="fill:var(--c-ink)"/>`).join('') + T(x, 282, 'I / 6', { sz: 14, c: 'var(--c-analog)', w: 700 });
    }
    s += T(14, yt + 8, '+', { a: 'start', sz: 24, w: 700, c: 'var(--c-pos)' }) + T(14, yb + 8, '−', { a: 'start', sz: 24, w: 700 });
    return BT.wrap(744, 296, 'Six branches of 3 volts in parallel: four single 3 volt batteries and two branches with two 1.5 volt cells in series', s);
  }
  /* One pair of batteries, three places for the ground */
  function groundFig() {
    const one = (y, g, labs, name) => { const xs = [250, 440, 630]; return L(`M250 ${y}H630`) + [345, 535].map((x) => BT.cell(x, y, { v: 9, len: 112, th: 38 })).join('') + BT.ground(xs[g], y) + xs.map((x, i) => `<circle cx="${x}" cy="${y}" r="6" style="fill:var(--c-sim-bg);stroke:var(--c-ink);stroke-width:3"/>` + T(x, y - 18, labs[i], { sz: 17, w: 700, c: i === g ? 'var(--c-good)' : 'var(--c-ink)' })).join('') + T(14, y - 4, name[0], { a: 'start', sz: 16.5, w: 700 }) + T(14, y + 17, name[1], { a: 'start', sz: 14, c: MUT }); };
    return BT.wrap(680, 326, 'Two 9 volt batteries in series with ground at the left end, in the middle and at the right end', one(48, 0, ['0 V', '+9 V', '+18 V'], ['Positive supply', 'ground at the − end']) + one(154, 1, ['−9 V', '0 V', '+9 V'], ['Split supply', 'ground in the middle']) + one(260, 2, ['−18 V', '−9 V', '0 V'], ['Negative supply', 'ground at the + end']));
  }
  BT.figs = { leadsFig, walkFig, fourFig, loopFig, packFig, groundFig };
  const W1 = BT.chains.w1.cells, W2 = BT.chains.w2, W3 = BT.chains.w3.cells;

  /* ====================================================================== lesson */
  EL.lesson({
    id: 'connecting-batteries',
    subcategory: 'basics',
    title: 'Connecting batteries: polarity, ground and packs',
    summary: 'Measure between any two points of a chain of batteries and get the sign right, see what ground really does, and learn which ways of connecting batteries work, which are useless and which are dangerous.',
    level: 'beginner',
    minutes: 75,
    objectives: [
      'Explain what the red lead and the black (reference) lead do, and what a minus sign on the meter means',
      'Find the voltage between any two points of a chain of batteries, including batteries that are turned around',
      'Give the voltage at a point compared with ground, and say what changes when the ground moves',
      'Recognize series-aiding, series-opposing and parallel connections, and calculate their voltage',
      'Decide whether a connection is allowed, and estimate the current when it is not',
      'Combine batteries for the most voltage, the most current, or both',
    ],
    references: [
      { book: 'grob', where: 'Chapter 4, Series Circuits; Chapter 12, Batteries (12–6 Series and Parallel Cells)' },
      { book: 'floyd', where: 'Chapter 2, 2–6 The Electric Circuit (reference ground); Chapter 4, 4–5 Voltage Sources in Series' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.10 Grounds; 2.17 Kirchhoff’s Laws); Chapter 3, 3.2 Batteries' },
    ],
    tags: ['battery', 'polarity', 'reference', 'ground', 'series-aiding', 'series-opposing', 'parallel batteries', 'multimeter', 'split supply', 'battery pack', 'worksheet'],
    blocks: [
      { type: 'text', md:
        'Put four AA cells in a toy and turn one of them around by mistake. The toy doesn’t get three quarters of its voltage. It gets **half**. Put the same mistake into a pack with cells side by side, and something gets hot.\n\n' +
        'Both results follow from one habit: **follow the path and watch the signs**. This lesson trains that habit. The first half is about measuring, the second about connecting. It covers two classroom worksheets, *Worksheet 2: Multiple DC Voltage* and *Worksheet 3: Connecting Batteries*, with every table and task made interactive.\n\n' +
        'You should know what [voltage](#lesson-charge-voltage-current) is. How a cell works inside, and why its voltage sags under load, is in [Batteries, cells and internal resistance](#lesson-batteries-and-sources).' },

      { type: 'text', md:
        '## Two leads, one question\n\n' +
        'A voltmeter always answers the same question: **how much higher is the red lead than the black lead?**\n\n' +
        '* The **black** lead goes in the **COM** jack. It is the **[[reference lead]]**: the point you compare *with*.\n' +
        '* The **red** lead goes in the **V Ω** jack. It is the point you *ask about*.\n' +
        '* A **plus** reading, or no sign at all, means the red point is higher. A **minus** means it is lower.' },
      { type: 'figure', svg: leadsFig(), caption: 'The same cell, measured twice. The battery is fine both times. Only the question was turned around.' },
      { type: 'formula', tex: 'V_{XY} = V_X - V_Y', caption: 'The voltage at X compared with Y: red lead on X, black lead on Y. Swap the letters and only the sign changes: $V_{YX} = -V_{XY}$.', where: [['V_{XY}', 'the reading with red on X and black on Y'], ['V_X, V_Y', 'the voltages at the two points, both counted from the same zero']] },
      { type: 'callout', kind: 'note', title: 'A minus sign is information', md: 'With a digital meter, −1.5 V harms nothing. It tells you which side is positive, which is handy with an unmarked wall adapter. An old **needle** meter is different: a reversed voltage pushes the needle against its stop, so check the polarity first.' },
      { type: 'check', question: { type: 'mcq', q: 'The red lead is on point P, the black lead on point Q. The meter shows **−4 V**. What do you know?', choices: ['P is 4 V lower than Q', 'P is 4 V higher than Q', 'The battery is empty', 'The meter is connected wrongly and the reading is useless'], answer: 0, explain: 'The meter compares red with black. Minus means that red (P) is lower, by 4 V. Swap the leads and it shows +4 V.' } },

      { type: 'text', md:
        '## Walk through a battery\n\n' +
        'A battery is a step in height. Its + end is always higher than its − end, by its voltage. So when you go through one, only the **side you come in by** matters.' },
      { type: 'figure', svg: walkFig(), caption: 'In at −, out at +: up. In at +, out at −: down. It makes no difference whether the battery lies to the left or to the right on the page.' },
      { type: 'text', md: 'For several batteries in a row, take one step after the other and add them up:' },
      { type: 'steps', title: 'The path method', items: [
        { title: 'Start at the black lead', md: 'That is your zero.' },
        { title: 'Walk to the red lead', md: 'Follow the wire. If you go from right to left, that is fine too.' },
        { title: 'Write down each battery', md: 'In at −: write **+** its voltage. In at +: write **−** its voltage.' },
        { title: 'Add', md: 'The sum, with its sign, is what the meter shows.' },
      ] },
      { type: 'example', title: 'Three readings in one chain', problem: 'In this chain the 4 V battery is turned around. Find the readings with (a) red on B, black on A; (b) red on D, black on B; (c) red on C, black on E.', figure: { svg: BT.chainFig(W3), caption: 'Look for the + of the 4 V battery: it points to C, while the other three point to the right.' }, steps: [
        '(a) From A to B: in at − of the 6 V battery. **+6 V**.',
        '(b) From B to D: in at − of the 12 V battery, +12. Then in at **+** of the 4 V battery, −4. Together 12 − 4 = **+8 V**.',
        '(c) From E to C, right to left: in at + of the 7 V battery, −7. Then in at − of the 4 V battery, +4. Together −7 + 4 = **−3 V**.',
      ], answer: '+6 V, +8 V and −3 V.' },
      { type: 'sim', id: 'battery-chain', params: { chain: 'w1', red: 'E', black: 'A' }, title: 'Measure a chain of batteries', caption: 'Drag the two leads. The staircase under the chain is the path method as a picture: every battery is one step, up in red or down in blue. Press **Walk the path** to see it happen, then turn a battery around and watch every point behind it move.' },
      { type: 'callout', kind: 'key', title: 'Three things the staircase shows', md:
        '* The reading is the **difference between two landings**. The way there doesn’t matter, only where you start and end.\n' +
        '* A battery that is turned around costs you **twice** its voltage: you lose its step up and get a step down instead. That is why one reversed AA of four leaves 3 V of 6 V.\n' +
        '* When you move the **black** lead, all the numbers change but the shape stays. Nothing in the circuit has changed.' },

      { type: 'text', md: '## Worksheet 2: the first table\n\nNow without the staircase. The batteries are 10 V, 8 V, 5 V and 12 V, and the 5 V one is turned around. The first six rows have the reference lead on the right-hand point. The last six measure the **same pairs** with the leads swapped, so you can check yourself.' },
      { type: 'sim', id: 'battery-table', params: { chain: 'w1' }, title: 'Fill in the readings: circuit 1', caption: 'Type each reading with its sign and press **Check**. **Show** puts the leads on the drawing and lists the steps. When all twelve are right, press **New circuit** for a fresh one.' },
      { type: 'reveal', title: 'All answers for circuit 1', md:
        'Counting from A = 0 V, the landings are B = 10, C = 18, D = 13 and E = 25 V. Every reading is red minus black.\n\n' +
        '* Reference lead on the right-hand point: A–B **−10 V**, A–C **−18 V**, A–D **−13 V**, A–E **−25 V**, B–D **−3 V**, C–E **−7 V**.\n' +
        '* Reference lead on the left-hand point: A–B **+10 V**, A–C **+18 V**, A–D **+13 V**, A–E **+25 V**, B–D **+3 V**, C–E **+7 V**.\n\n' +
        'Notice A–D: 13 V is less than A–C, although one more battery is included.' },
      { type: 'check', question: { type: 'numeric', q: 'You turn the 5 V battery of circuit 1 the right way. What does the meter show now, with red on E and black on A?', figure: BT.chainFig(W1.map((c) => ({ v: c.v }))), answer: 35, unit: 'V', tolerance: 0.001, calc: '10+8+5+12', explain: 'All four steps go up now: 10 + 8 + 5 + 12 = **35 V**. Before it was 25 V. The difference is 10 V, twice the voltage of the battery you turned.' } },

      { type: 'text', md:
        '## Ground: one reference for everybody\n\n' +
        'Saying “13 V at D” only means something if everyone knows what it is compared with. So a circuit gets one agreed zero point: **[[ground]]**, marked with a symbol of three shrinking lines. From then on, “the voltage at D” is short for “red lead on D, black lead on ground”.\n\n' +
        'Three facts about ground surprise most beginners:\n\n' +
        '* **Ground is a choice.** You may put it at any point of an isolated circuit, and no battery notices.\n' +
        '* **Ground is not “the minus side”.** It often is, but points *below* ground have a negative voltage, and that is normal.\n' +
        '* **One ground connection carries no current.** A current needs a way out *and* a way back.' },
      { type: 'figure', svg: groundFig(), caption: 'The same two 9 V batteries three times. Only the ground moved. Across both batteries you always measure 18 V.' },
      { type: 'callout', kind: 'note', title: 'Three meanings of one word', md: 'In a battery-powered circuit, ground is just the **reference point**. In a metal case it may be the **chassis**. In a wall outlet it is a real connection to the **earth**, for safety. They are often joined, but not always: see [electrical safety](#lesson-electrical-safety).' },
      { type: 'sim', id: 'battery-chain', params: { chain: 'w2', red: 'E', black: 'C' }, title: 'Move the ground', caption: 'Circuit 2 has its ground at C. The staircase now counts from there. Change **Ground at** and watch the numbers at all points change together, while the reading between the two leads stays the same.' },
      { type: 'text', md: '## Worksheet 2: the table with ground\n\nThe batteries are 2 V, 4 V, 6 V and 8 V. The 6 V one is turned around and **C is ground**. Watch out for the rows where GND is on the *red* lead: there you ask how much higher **ground** is than the other point.' },
      { type: 'sim', id: 'battery-table', params: { chain: 'w2' }, title: 'Fill in the readings: circuit 2', caption: 'Three kinds of rows: a point against ground, ground against a point, and two points where ground plays no part.' },
      { type: 'reveal', title: 'All answers for circuit 2', md:
        'Counting from ground (C = 0 V): B = −4, A = −6, D = −6 and E = +2 V.\n\n' +
        '* A to GND **−6 V**, D to GND **−6 V**, B to GND **−4 V**, E to GND **+2 V**.\n' +
        '* GND measured with the reference on E: 0 − 2 = **−2 V**. With the reference on B: 0 − (−4) = **+4 V**.\n' +
        '* A–D, reference on D: −6 − (−6) = **0 V**. There are three batteries between them, but 2 + 4 − 6 = 0.\n' +
        '* B–D, reference on B: −6 − (−4) = **−2 V**.' },
      { type: 'check', question: { type: 'mcq', q: 'Points A and D of circuit 2 are both at −6 V. You join them with a wire. What happens?', choices: ['Nothing: there is no voltage between them, so no current flows', 'A short circuit: three batteries push current through the wire', 'The 6 V battery is charged by the 2 V and 4 V ones', 'Point C is no longer ground'], answer: 0, explain: 'A wire carries current only if there is a voltage between its ends, and A–D is 0 V. This is exactly the test for connecting batteries in parallel: **measure first, and join only points that differ by 0 V.**' } },

      { type: 'text', md:
        '## Four ways to connect two batteries\n\n' +
        'Now the wires become your choice. With two batteries there are only four possibilities. Here they are as real cells, and below as the symbols of a circuit diagram. In the symbol, the **long thin line is +** and the short thick one is −.' },
      { type: 'figure', svg: fourFig(), caption: 'Two of these are useful, one is useless, and one is a short circuit.' },
      { type: 'compare', items: [
        { title: 'Series: the voltages count', md: 'One path through all batteries. **Aiding** (+ meets −): $V = V_1 + V_2$. **Opposing** (+ meets +): $V = V_1 - V_2$, with the polarity of the larger one. The current is the same everywhere, so the pack can’t give more current than one battery.' },
        { title: 'Parallel: the currents count', md: 'Two paths side by side. + to + and − to −, **equal voltages only**. The voltage stays that of one battery, $V = V_1 = V_2$, and the currents add: $I = I_1 + I_2$. Two batteries last twice as long as one.' },
      ] },
      { type: 'sim', id: 'battery-pair', title: 'Two batteries, connected every way', caption: 'Go through the ready-made connections from top to bottom. In the last two, switch the load **off**: the current keeps flowing. That is how you recognize a forbidden connection.' },

      { type: 'text', md:
        '## Why parallel needs equal voltages\n\n' +
        'Here is the idea that explains every “not allowed” on the worksheet. Two batteries in parallel form a **closed loop**, even before you connect anything to them. Walk around that loop with the path method and add up:' },
      { type: 'figure', svg: loopFig(), caption: 'The arrows show which way each battery pushes. Left, they push against each other around the loop and cancel. Right, both push the same way around.' },
      { type: 'formula', tex: 'I_{circ} = \\frac{V_{loop}}{r_1 + r_2}', caption: 'The **[[circulating current]]** in a loop of batteries. The internal resistances are tiny, so even a small leftover voltage gives a large current.', where: [['V_{loop}', 'sum of the battery voltages around the loop, with signs'], ['r_1, r_2', 'internal resistances of the batteries, about 0.15 Ω for a fresh AA cell']] },
      { type: 'example', title: 'An 8 V and a 2 V battery side by side', problem: 'Someone connects an 8 V and a 2 V battery in parallel, + to + and − to −. Each has 0.15 Ω inside. What current flows, and what does a voltmeter across them show?', figure: { svg: BT.pairSvg({ t: 'p', b: [[{ v: 8 }], [{ v: 2 }]] }), caption: 'The polarity is right. Is that enough?' }, steps: [
        'Around the loop: up 8 V through the first, down 2 V through the second. $V_{loop}$ = 8 − 2 = 6 V.',
        'Resistance of the loop: 0.15 + 0.15 = 0.30 Ω.',
        '$I_{circ}$ = 6 / 0.30 = **20 A**, with nothing connected.',
        'The meter: 8 V minus the loss inside the first battery, 8 − 20 × 0.15 = **5 V**. The same from the other side: 2 + 20 × 0.15 = 5 V.',
        'Heat: 20² × 0.30 = 120 W, inside two small batteries.',
      ], answer: 'About 20 A goes around and around, and the meter shows 5 V. Not allowed.' },
      { type: 'callout', kind: 'note', title: 'The words on the worksheet', md: 'The worksheet calls the good connection *parallel opposing* and the bad one *parallel aiding*. That sounds upside down until you look at the loop: in a good parallel pair the two batteries **oppose** each other around the loop, so nothing circulates. In the bad one they **aid** each other, straight into a short circuit. Many books avoid these names and just say “+ to +”.' },
      { type: 'callout', kind: 'safety', title: 'What a short circuit does to a battery', md:
        '* An **alkaline** cell gets hot, leaks or bursts. A **9 V** battery in a pocket with keys has started fires: cover its terminals.\n' +
        '* A **lithium-ion** cell can push out tens of amperes and catch fire within seconds. Never build lithium packs without matched cells and a protection circuit.\n' +
        '* A **car battery** can deliver hundreds of amperes. A wrench across the terminals glows and welds itself on. Take off rings and watches.\n' +
        '* If something gets hot or smells, disconnect it if you can do so safely, and keep your distance.' },
      { type: 'check', question: { type: 'numeric', q: 'Two 12 V batteries with 0.02 Ω inside each are joined in parallel, but one is reversed. How large is the current?', answer: 600, unit: 'A', tolerance: 0.01, calc: '(12+12)/(0.02+0.02)', explain: 'Reversed, they add around the loop: 24 V. 24 / 0.04 = **600 A**. This is what happens when jumper cables are clipped on the wrong way around.' } },

      { type: 'text', md: '## Worksheet 3: allowed or not?\n\nThe first round has the six connections from the worksheet. The second round is harder. For each card, ask two questions:\n\n1. Is there a **closed loop** without a load in it?\n2. If so, do the voltages around it add up to **zero**?\n\nNo loop, or zero: allowed. Anything else: not allowed.' },
      { type: 'sim', id: 'battery-verdicts', title: 'Allowed or not?', caption: 'Decide before you press. Every card then shows the output voltage, or the current that would flow.' },
      { type: 'text', md: '“Allowed” doesn’t mean “useful”. Two equal batteries that oppose each other in series are harmless and give nothing. Two unequal ones give the difference, but as soon as a load draws current, it runs **backward** through the smaller one. For a rechargeable battery that is charging. An ordinary one can leak.' },

      { type: 'text', md:
        '## Worksheet 3: build it yourself\n\n' +
        'Every pack is planned in the same order:\n\n' +
        '1. **Voltage first.** Put batteries in series until one string has the voltage you want.\n' +
        '2. **Then current.** Put more strings with the *same* voltage in parallel.\n' +
        '3. **Check the loops.** Between any two strings there must be 0 V before you join them.' },
      { type: 'sim', id: 'battery-wiring', params: { task: 'max3', tasks: ['max3', 'maxV', 'free'] }, title: 'Battery wiring bench', caption: 'Task 1: **3 V with as much current as possible**. Task 2: **as much voltage as possible**. Draw wires from terminal to terminal, or drag from a terminal to one of the output bars. Each battery here can give 1 A.' },
      { type: 'example', title: 'Task 1 step by step: 3 V, most current', problem: 'You have four 3 V batteries and four 1.5 V cells. Connect all of them for 3 V and as much current as possible. How much current is that if every battery can give 1 A?', steps: [
        'The four 3 V batteries already have the right voltage. They can go straight in parallel.',
        'A 1.5 V cell next to a 3 V battery would be an unequal pair. So put two of them in series: 1.5 + 1.5 = 3 V. Four cells make **two** such strings.',
        'Now there are 4 + 2 = **6 branches**, all 3 V. Join all + ends and all − ends.',
        'Each branch gives 1 A, also the strings: in series the current doesn’t grow. Total 6 × 1 A = **6 A**.',
      ], answer: 'Six 3 V branches in parallel, 6 A in total.', solved: { svg: packFig(), caption: 'The finished pack. Each branch carries one sixth of the load current.' } },
      { type: 'reveal', title: 'Task 2 step by step: the highest voltage', md: 'All four in series, each + to the next −. The 10 V battery lies the other way around, so turn it: 6 + 8 + 10 + 3 = **27 V**. If you overlook it, you get 6 + 8 − 10 + 3 = **7 V**, which is 20 V less: twice the 10 V.\n\nThe chain can give only as much current as its **weakest** battery, because the same current runs through all of them.' },
      { type: 'check', question: { type: 'multi', q: 'You have four 1.5 V cells and need 3 V. Which connections use all four cells safely?', choices: ['Two pairs in series, then the two pairs in parallel', 'Two pairs in parallel, then the two pairs in series', 'All four in parallel', 'All four in series', 'Three in series, one in parallel with them'], answer: [0, 1], explain: 'Both of the first two give 3 V and twice the current of one cell. All in parallel gives 1.5 V, all in series 6 V. The last one puts 1.5 V beside 4.5 V: a circulating current.' } },

      { type: 'text', md:
        '## Where you meet this\n\n' +
        '**A split supply.** Many [op-amp circuits](#lesson-op-amp-basics) need a voltage above *and* below zero. Two 9 V batteries in series with ground in the middle give +9 V and −9 V. There is no special “negative battery”: only the reference point moved.\n\n' +
        '**A 12 V battery bank.** Campers and off-grid cabins often use four 6 V deep-cycle batteries: two in series make 12 V, and two such strings in parallel double the ampere-hours.\n\n' +
        '**Jump-starting a car.** That is a parallel connection of two 12 V batteries, so + goes to + and − to −. The last clamp goes on bare metal of the engine, away from the battery, because the final contact can spark and a battery gives off hydrogen. Follow the order in the car’s manual.\n\n' +
        '**The battery holder.** Look into a holder for four AA cells: the cells lie in alternating directions. That isn’t opposing! The metal strips at the ends lead from each + to the next −, so the chain is still series-aiding. Follow the metal, not the direction of the cells.' },
      { type: 'sim', id: 'battery-wiring', params: { task: 'split', tasks: ['split', 'bank', 's2p2', 's4p2'] }, title: 'Four real packs', caption: 'A split supply for an op-amp, a 12 V bank from 6 V batteries, a longer-lasting flashlight and a 6 V pack from eight AA cells.' },
      { type: 'table', head: ['You want', 'Connect', 'Voltage', 'Current and capacity'], rows: [
        ['More voltage', '$n$ in series, + to −', '$n \\times V$', 'like one battery'],
        ['More current, longer life', '$n$ in parallel, + to +', '$V$', '$n$ times one battery'],
        ['Both', 'strings of $s$, then $p$ strings in parallel', '$s \\times V$', '$p$ times one battery'],
        ['+ and − around zero', 'two equal ones in series, ground in the middle', '$+V$ and $-V$', 'like one battery'],
      ], caption: 'The four recipes. All of them need batteries of the same type, age and charge.' },
      { type: 'callout', kind: 'warning', title: 'Equal means equal in real life, too', md: 'Two batteries both labeled 12 V are not equal if one is full (12.7 V) and the other empty (11.8 V). With 0.02 Ω in each, 0.9 V drives over 20 A. **Measure between the two + terminals before you join them**, with the − terminals already connected. Near 0 V is fine. In series, an old cell among new ones runs empty first, and the others then force current backward through it.' },

      { type: 'text', md: '## When a reading looks wrong' },
      { type: 'table', head: ['What you see', 'What it usually means', 'What to do'], rows: [
        ['A minus sign you did not expect', 'the leads are swapped, or a battery is turned around', 'check which lead is in COM, then each battery on its own'],
        ['Less than expected, by **twice** one battery', 'one battery is turned around', '6 V pack shows 3 V: look for one reversed 1.5 V cell'],
        ['Less than expected, by about **one** battery', 'one cell is empty, or two terminals are bridged', 'measure every cell separately'],
        ['0 V across the whole chain', 'an open connection, or the batteries cancel', 'walk along the chain with the red lead, black lead fixed'],
        ['The batteries are warm with nothing connected', 'a circulating current: reversed or unequal in parallel', 'take one wire off at once, then measure'],
      ], caption: 'Fix the black lead at one end and move only the red one. The first landing that is wrong shows you the bad battery.' },

      { type: 'keypoints', items: [
        'The meter shows red minus black. The black lead is the reference.',
        'Walk from black to red: in at − counts plus, in at + counts minus. Add up.',
        'Swapped leads change only the sign. A battery that is turned around changes the total by twice its voltage.',
        'Ground is the agreed zero. Moving it changes the voltage “at” every point, but never the voltage between two points.',
        'Series: voltages add or subtract, the current stays that of one battery.',
        'Parallel: only equal voltages, + to + and − to −. The voltage stays, the currents add.',
        'Every loop of batteries without a load must add up to zero. If not, the leftover voltage divided by the internal resistance is the short-circuit current.',
        'Plan packs in this order: series strings for the voltage, then equal strings in parallel for the current.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'What does a voltmeter show?', choices: ['The voltage of the red lead compared with the black lead', 'The voltage of the black lead compared with the red lead', 'The voltage of the red lead compared with the earth', 'The larger of the two voltages'], answer: 0, explain: 'The reading is red minus black. The meter knows nothing about earth or ground unless you put the black lead there.' },
      { type: 'numeric', q: 'What does the meter show with the red lead on **A** and the black lead on **D**?', figure: BT.chainFig([{ v: 3 }, { v: 9 }, { v: 5, rev: true }, { v: 6 }]), answer: -7, unit: 'V', tolerance: 0.001, calc: '5-9-3', hint: 'Start at D and walk to the left. The 5 V battery is turned around.', explain: 'From D to A: in at − of the 5 V battery, +5. In at + of the 9 V battery, −9. In at + of the 3 V battery, −3. Sum: 5 − 9 − 3 = **−7 V**.' },
      { type: 'numeric', q: 'Point **B** is ground. What is the voltage at **D**?', figure: BT.chainFig([{ v: 4 }, { v: 6, rev: true }, { v: 1.5 }], { gnd: 1 }), answer: -4.5, unit: 'V', tolerance: 0.001, calc: '-6+1.5', explain: 'Start at ground. From B to C: in at +, −6 V. From C to D: in at −, +1.5 V. Together **−4.5 V**.' },
      { type: 'tf', q: 'If you move the ground from one end of a battery chain to the other, the voltage between two test points changes.', answer: false, explain: 'Only the voltages *compared with ground* change, all by the same amount. The difference between two points stays the same.' },
      { type: 'numeric', q: 'A game controller takes four 1.5 V cells in series. One of them is put in backward. What voltage does the controller get?', answer: 3, unit: 'V', tolerance: 0.001, calc: '1.5+1.5+1.5-1.5', explain: '1.5 + 1.5 + 1.5 − 1.5 = **3 V**. The reversed cell cancels one of the others, so you lose two cells’ worth.' },
      { type: 'mcq', q: 'Which of these is **not allowed**?', choices: ['8 V and 2 V in parallel, + to +', '2 V and 6 V in series, opposing', '5 V and 5 V in series, opposing', '3 V and 3 V in parallel, + to +'], answer: 0, explain: 'In parallel, unequal voltages leave 6 V in a loop with almost no resistance. Series connections have no closed loop, so no current flows without a load.' },
      { type: 'numeric', q: 'A 9 V and a 6 V battery are joined in parallel, + to +. Each has 0.5 Ω inside. How large is the circulating current?', answer: 3, unit: 'A', tolerance: 0.01, calc: '(9-6)/(0.5+0.5)', explain: '(9 − 6) / (0.5 + 0.5) = 3 / 1 = **3 A**, from the 9 V battery backward into the 6 V one.' },
      { type: 'mcq', q: 'Two 1.5 V cells lie in parallel, one of them reversed. A voltmeter across them shows about 0 V. Why is this dangerous?', choices: ['A large current circulates between the cells, although the meter shows nothing', 'It isn’t: 0 V means nothing happens', 'The cells charge each other to 3 V', 'The meter is damaged by it'], answer: 0, explain: 'Around the loop the two cells add to 3 V, with only the internal resistance to stop the current. Each cell loses all its voltage inside itself, so outside you see 0 V, and the cells get hot.' },
      { type: 'match', q: 'What does each pack give, if one cell has 1.5 V and can supply 1 A?', pairs: [['4 cells in series', '6 V, 1 A'], ['4 cells in parallel', '1.5 V, 4 A'], ['2 in series, 2 strings in parallel', '3 V, 2 A'], ['3 one way and 1 reversed, in series', '3 V, 1 A']], explain: 'Series counts for the voltage, parallel for the current. The reversed cell takes away 1.5 V and also cancels another one.' },
      { type: 'order', q: 'Put the steps for reading a chain of batteries in order.', items: ['Find the point with the black lead: that is zero', 'Walk along the chain toward the red lead', 'For each battery, note + if you enter at −, and − if you enter at +', 'Add up the numbers with their signs'], explain: 'Always start at the reference. If you start at the red lead, you get the right number with the wrong sign.' },
      { type: 'mcq', q: 'You want +9 V and −9 V from two 9 V batteries. Where does the ground (0 V) go?', choices: ['Between the two batteries, which are in series', 'At the − end of both, which are in parallel', 'At the + end of the chain', 'You need a special negative battery'], answer: 0, explain: 'In series they span 18 V. From the middle, one end is 9 V higher and the other 9 V lower.' },
      { type: 'numeric', q: 'You have twelve 1.5 V cells and need 4.5 V. You use all of them. How many strings do you connect in parallel?', answer: 4, tolerance: 0.001, calc: '12/(4.5/1.5)', explain: 'One string needs 4.5 / 1.5 = 3 cells. 12 / 3 = **4 strings** in parallel (3S4P), so the pack can give four times the current of one cell.' },
    ],
  });

  /* ====================================================================== labs */
  const is = (key, value) => ({ key, value }), near = (key, value, tol = 0.03) => ({ key, op: 'approx', value, tol });
  const V = (key, label) => [{ key, label, unit: 'V', expect: (s) => s.V, tolerance: 0.02 }];
  EL.lab({
    id: 'battery-chain-lab', subcategory: 'basics', lesson: 'connecting-batteries', title: 'Measure along a chain of batteries', level: 'beginner', minutes: 25,
    intro: 'You move two meter leads along a chain of four batteries, one of them turned around. You write down each reading **with its sign**, and then find out what ground changes and what it doesn’t.',
    objectives: ['Read size and sign of a voltage', 'Predict a reading with the path method', 'See what a reversed battery costs', 'Tell “voltage at a point” from “voltage between two points”'],
    equipment: ['Four batteries: 10 V, 8 V, 5 V and 12 V', 'Four batteries: 2 V, 4 V, 6 V and 8 V', 'Digital multimeter with a red and a black lead'],
    sim: { id: 'battery-chain', params: { chain: 'w1', red: 'C', black: 'A' } },
    steps: [
      { title: 'One battery', md: 'Put the **red** lead on **B** and the **black** lead on **A**.', check: { all: [is('red', 'B'), is('black', 'A'), near('V', 10)] }, apply: { circuit: 'w1', red: 'B', black: 'A' }, record: V('v1', 'Red on B, black on A'),
        question: { type: 'mcq', q: 'What will the meter show when you swap the two leads?', choices: ['−10 V', '+10 V', '0 V', '20 V'], answer: 0, explain: 'The same difference, seen from the other side: only the sign changes.' } },
      { title: 'Swap the leads', md: 'Press **Swap leads**, or drag red to **A** and black to **B**.', check: { all: [is('red', 'A'), is('black', 'B'), near('V', -10)] }, apply: { circuit: 'w1', red: 'A', black: 'B' }, record: V('v2', 'Red on A, black on B') },
      { title: 'Across the battery that is turned around', md: 'The 5 V battery lies the other way. Put **red** on **D** and **black** on **C**.', check: { all: [is('red', 'D'), is('black', 'C'), near('V', -5)] }, apply: { circuit: 'w1', red: 'D', black: 'C' }, record: V('v3', 'Red on D, black on C'),
        question: { type: 'numeric', q: 'Predict the reading with red on **D** and black on **B**, before you try it.', answer: 3, unit: 'V', tolerance: 0.001, calc: '8-5', explain: 'From B: +8 V, then −5 V. That is **+3 V**.' } },
      { title: 'The whole chain', md: 'Now **red** on **E** and **black** on **A**.', check: { all: [is('red', 'E'), is('black', 'A'), near('V', 25)] }, apply: { circuit: 'w1', red: 'E', black: 'A' }, record: V('v4', 'Red on E, black on A'),
        question: { type: 'mcq', q: 'The labels add up to 35 V. Why is the reading 10 V lower?', choices: ['The 5 V battery counts −5 instead of +5, a difference of 10', 'The 10 V battery is empty', 'The meter uses up 10 V', 'Batteries in series always lose some voltage'], answer: 0, explain: 'A reversed battery takes away twice its voltage: 35 − 2 × 5 = 25 V.' } },
      { title: 'Turn it the right way', md: 'Click the **5 V battery** and press **Turn battery around**. Leave the leads on E and A.', check: { all: [is('turned', '0000'), near('V', 35)] }, apply: { cells: W1.map((c) => ({ v: c.v, rev: false })), red: 'E', black: 'A' }, record: V('v5', 'All four the same way') },
      { title: 'A chain with ground', md: 'Choose **Circuit 2, ground at C**. Put the **black** lead on ground (**C**) and the **red** lead on **A**.', check: { all: [is('circuit', 'w2'), is('ground', 'C'), is('red', 'A'), is('black', 'C')] }, apply: { circuit: 'w2', red: 'A', black: 'C' }, record: V('v6', 'Voltage at A, ground at C'),
        question: { type: 'mcq', q: 'The voltage at A is negative. Is something wrong?', choices: ['No: A is simply lower than the point we chose as zero', 'Yes: a voltage can’t be negative', 'Yes: the 2 V battery is turned around', 'Yes: the leads are swapped'], answer: 0, explain: 'From C to A you go through both batteries from + to −, so A lies 6 V below ground.' } },
      { title: 'Move the ground', md: 'Leave the leads where they are, but set **Ground at** to **A**. Look at the meter, and at the numbers on the staircase.', check: { all: [is('circuit', 'w2'), is('ground', 'A'), near('VE', 8), is('red', 'A'), is('black', 'C')] }, apply: { circuit: 'w2', ground: 'A', red: 'A', black: 'C' }, record: V('v7', 'Red on A, black on C, ground at A'),
        question: { type: 'mcq', q: 'What changed when you moved the ground?', choices: ['The voltages “at” the points, but not the reading between the leads', 'The reading between the leads', 'The voltage of every battery', 'Nothing at all'], answer: 0, explain: 'The staircase counts from another landing now, so every label shifted by 6 V. The two leads are on the same points as before, and so is the difference between them.' } },
    ],
    conclusion: 'The meter showed +10 V and −10 V for the same battery, depending only on which lead was the reference. The reversed 5 V battery cost 10 V of the chain. Moving the ground renamed every point by the same amount and left all differences alone.',
  });

  const sl = (k, n) => { const w = BT.solution(k).wires; return n ? w.slice(0, n) : w; };
  EL.lab({
    id: 'battery-pack-lab', subcategory: 'basics', lesson: 'connecting-batteries', title: 'Wire up battery packs', level: 'beginner', minutes: 35,
    intro: 'You wire batteries terminal by terminal: first a string, then two strings side by side. You make the classic mistake once on purpose, where it costs nothing, and then solve the tasks of the worksheet and build two packs that people really use.',
    objectives: ['Build series strings and parallel strings', 'Recognize a circulating current', 'Get the most voltage or the most current from a set of batteries', 'Make a split supply'],
    equipment: ['1.5 V, 3 V, 6 V, 8 V, 9 V and 10 V batteries', 'Two output bars, − and +', 'Wires', 'Voltmeter across the output (built in)'],
    sim: { id: 'battery-wiring', params: { task: 's2p2' } },
    steps: [
      { title: 'One string', md: 'Choose the task **3 V that lasts twice as long**. Connect only the **upper two cells** in series: − bar to the first −, its + to the next −, and the last + to the + bar.', check: { all: [is('task', 's2p2'), near('V', 3), is('used', 2)] }, apply: { task: 's2p2', wires: sl('s2p2', 3) }, record: [{ key: 'a', label: 'Output of one string', unit: 'V', expect: (s) => s.V, tolerance: 0.02 }],
        question: { type: 'mcq', q: 'Each cell can give 1 A. How much can this string give?', choices: ['1 A: the same current runs through both cells', '2 A: one from each cell', '0.5 A', '3 A'], answer: 0, explain: 'In series there is only one path, so the current isn’t added.' } },
      { title: 'A second string', md: 'Connect the **lower two cells** in the same way, between the same two bars.', check: { all: [is('task', 's2p2'), near('V', 3), near('Imax', 2)] }, apply: { task: 's2p2', solve: true }, record: [{ key: 'b', label: 'Current the pack can give', unit: 'A', expect: (s) => s.Imax, tolerance: 0.02 }] },
      { title: 'The mistake', md: '**Double-click one cell** to turn it around. The wires stay where they are, as they would in a battery holder.', latch: true, check: { all: [is('task', 's2p2'), { key: 'idle', op: 'gte', value: 1 }] }, apply: { task: 's2p2', solve: true, turn: 2 }, record: [{ key: 'c', label: 'Current with nothing connected', unit: 'A', expect: (s) => s.idle, tolerance: 0.05 }],
        question: { type: 'numeric', q: 'Check it: one string now gives 0 V, the other 3 V. Four cells with 0.15 Ω each lie in the loop. What current is that?', answer: 5, unit: 'A', tolerance: 0.01, calc: '3/(4*0.15)', explain: '3 V / 0.60 Ω = **5 A**, day and night, until the cells are dead or leaking.' } },
      { title: 'Worksheet task 1: 3 V, most current', md: 'Choose **3 V, as much current as possible**. Use **all eight** batteries. The goal is 6 A.', check: { all: [is('task', 'max3'), near('V', 3), near('Imax', 6, 0.05)] }, apply: { task: 'max3', solve: true }, record: [{ key: 'd', label: 'Current the pack can give', unit: 'A', expect: (s) => s.Imax, tolerance: 0.02 }],
        question: { type: 'mcq', q: 'Why may a single 1.5 V cell not lie directly beside a 3 V battery?', choices: ['1.5 V would be left over in the loop and drive a current backward through the cell', 'It would raise the output to 4.5 V', 'It would do nothing at all', 'The cells have different sizes'], answer: 0, explain: '3 − 1.5 = 1.5 V remains around the loop, with only the internal resistance to limit the current.' } },
      { title: 'Worksheet task 2: most voltage', md: 'Choose **As much voltage as possible** and get everything out of the four batteries.', check: { all: [is('task', 'maxV'), near('V', 27)] }, apply: { task: 'maxV', solve: true }, record: [{ key: 'e', label: 'Highest voltage', unit: 'V', expect: (s) => s.V, tolerance: 0.02 }] },
      { title: 'A split supply', md: 'Choose **+9 V and −9 V from two batteries**. Put them in series and connect the middle to the green **0 V post**.', check: { all: [is('task', 'split'), near('Vp', 9), near('Vn', -9)] }, apply: { task: 'split', solve: true }, record: [{ key: 'f', label: '− bar, measured from the 0 V post', unit: 'V', expect: (s) => s.Vn, tolerance: 0.02 }],
        question: { type: 'mcq', q: 'What do you measure from the − bar to the + bar?', choices: ['18 V', '0 V', '9 V', '−9 V'], answer: 0, explain: '+9 − (−9) = 18 V. The 0 V post only gave the middle a name.' } },
      { title: 'A 12 V bank', md: 'Choose **12 V bank from four 6 V batteries**. One battery lies the wrong way around: watch your signs.', check: { all: [is('task', 'bank'), near('V', 12), near('Imax', 200, 2)] }, apply: { task: 'bank', solve: true }, record: [{ key: 'g', label: 'Bank voltage', unit: 'V', expect: (s) => s.V, tolerance: 0.02 }] },
    ],
    conclusion: 'Series strings set the voltage, equal strings side by side set the current. One cell turned around in a finished pack sent 5 A in circles with nothing connected. The worksheet’s answers are 3 V from six branches, and 27 V from a chain of four.',
  });

  /* ====================================================================== exercises */
  const ex = (o) => EL.exercise(Object.assign({ subcategory: 'basics', lesson: 'connecting-batteries' }, o));
 
  ex({
    id: 'battery-chain-reading', title: 'Read a chain of batteries', description: 'Find what a meter shows between two points of a chain in which some batteries are turned around.', difficulty: 1,
    generate(rng) {
      const cells = BT.randomChain(rng), a = rng.int(0, 4); let b = rng.int(0, 4); if (Math.abs(a - b) < 2) b = a < 2 ? a + rng.int(2, 4 - a) : a - rng.int(2, a);
      const v = BT.reading(cells, a, b);
      return { type: 'numeric', q: 'The **red** lead is on **' + BT.LET[a] + '**, the **black** lead on **' + BT.LET[b] + '**. What does the meter show? Give the sign.', figure: BT.chainFig(cells), answer: v, unit: 'V', tolerance: 0.001,
        hint: 'Start at ' + BT.LET[b] + ' (black) and walk to ' + BT.LET[a] + '. In at − counts +, in at + counts −.', solution: BT.walkText(cells, b, a).concat('Together: ' + BT.sumText(cells, b, a) + ' V.') };
    },
  });
  ex({
    id: 'battery-chain-ground', title: 'Voltage compared with ground', description: 'One point of a battery chain is ground. Find the voltage at another point.', difficulty: 2,
    generate(rng) {
      const cells = BT.randomChain(rng), g = rng.int(1, 3); let p = rng.int(0, 4); if (p === g) p = g > 2 ? 0 : 4;
      return { type: 'numeric', q: 'Point **' + BT.LET[g] + '** is ground. What is the voltage at **' + BT.LET[p] + '**?', figure: BT.chainFig(cells, { gnd: g }), answer: BT.reading(cells, p, g), unit: 'V', tolerance: 0.001,
        hint: 'Ground is the black lead. Start there.', solution: BT.walkText(cells, g, p).concat('Together: ' + BT.sumText(cells, g, p) + ' V.') };
    },
  });
  ex({
    id: 'battery-net-voltage', title: 'Aiding or opposing?', description: 'Find the size of the voltage across a series string in which the batteries may help or oppose each other.', difficulty: 1,
    generate(rng) {
      const n = rng.int(2, 3), P = [1.5, 3, 4.5, 6, 9, 12]; let c = Array.from({ length: n }, () => ({ v: rng.pick(P), rev: rng.bool() }));
      if (n === 3 && c.every((q) => q.rev === c[0].rev)) c[1].rev = !c[1].rev;
      const sp = { t: 's', c }, j = BT.judge(sp);
      return { type: 'numeric', q: 'How many volts are there between the two open ends? Give the size, without a sign.', figure: BT.pairSvg(sp), answer: j.V, unit: 'V', tolerance: 0.001,
        hint: 'Which batteries point to the right, and which to the left?', solution: ['Add the ones that point the same way, and subtract the others: ' + BT.sumSpec(c) + ' = **' + BT.volt(j.V) + '**.', n === 2 ? (c[0].rev === c[1].rev ? 'Both point the same way: series-aiding.' : 'They point against each other: series-opposing.') : 'One battery opposes the other two.'] };
    },
  });
  ex({
    id: 'battery-allowed', title: 'Is this connection allowed?', description: 'Look at how batteries are connected and decide whether a current would flow with no load.', difficulty: 2,
    generate(rng) {
      const S = BT.spec, v = rng.pick([1.5, 3, 6, 9, 12]), w = rng.pick([1.5, 3, 6, 9, 12].filter((x) => x !== v)), k = rng.int(0, 6);
      const sp = [() => S.p(v, v), () => S.p(v, w), () => (rng.bool() ? S.p(v, -v) : S.p(-v, v)), () => S.s(v, rng.bool() ? w : -w), () => S.s(v, -v), () => S.p([v, v], 2 * v), () => S.p([v, v], v)][k](), j = BT.judge(sp);
      return { type: 'mcq', q: 'May you connect these batteries like this?', figure: BT.pairSvg(sp), choices: ['Yes, allowed', 'No, a current would flow with nothing connected'], answer: j.ok ? 0 : 1, hint: 'Is there a closed loop? If so, add up the voltages around it.', solution: ['**' + j.name + '.** ' + j.why] };
    },
  });
  ex({
    id: 'battery-pack-plan', title: 'Plan a battery pack', description: 'Work out how many cells go in series and how many strings go in parallel.', difficulty: 2,
    generate(rng) {
      const v = rng.pick([1.2, 1.5, 3.2, 6]), s = rng.int(2, 6), p = rng.int(2, 4), n = s * p, a = rng.pick([1, 2, 3, 5]), k = rng.int(0, 2), Vp = Math.round(v * s * 10) / 10;
      const base = 'You have **' + n + '** identical cells of **' + v + ' V**. One cell can give **' + a + ' A**. You build a pack for **' + Vp + ' V** and use all the cells. ';
      const S = [Vp + ' V / ' + v + ' V = **' + s + '** cells in series make one string.', n + ' / ' + s + ' = **' + p + '** strings in parallel.', p + ' × ' + a + ' A = **' + p * a + ' A**.'];
      return Object.assign({ type: 'numeric', tolerance: 0.001, hint: 'First the voltage: how many cells make one string?' }, k === 0 ? { q: base + 'How many cells are in series in each string?', answer: s, solution: S.slice(0, 1) } : k === 1 ? { q: base + 'How many strings are in parallel?', answer: p, solution: S.slice(0, 2) } : { q: base + 'How much current can the pack give?', answer: p * a, unit: 'A', solution: S });
    },
  });

  /* ====================================================================== glossary */
  const terms = [
    { term: 'Reference lead', aliases: ['black lead', 'common lead', 'COM lead'], def: 'The black lead of a voltmeter, in the COM jack. The meter shows how much higher the red lead is than this one; a minus sign means that red is lower.' },
    { term: 'Polarity', aliases: ['polarities'], def: 'Which of two points is positive (higher) and which is negative (lower). Batteries, LEDs and electrolytic capacitors must be connected with the right polarity.' },
    { term: 'Circulating current', aliases: ['circulating currents'], def: 'A current that flows around a loop of batteries with no load connected. It appears when batteries in parallel are unequal or reversed, and only their internal resistance limits it.' },
    { term: 'Split supply', aliases: ['dual supply', 'bipolar supply'], def: 'A supply with a positive and a negative output around a common 0 V point, such as +9 V and −9 V from two batteries in series with ground in the middle.' },
    { term: 'Battery bank', aliases: ['battery banks'], def: 'Several batteries wired together to act as one: in series for more voltage, in parallel for more ampere-hours.' },
  ];
  const G = EL.registry.glossary;
  EL.glossary(terms.filter((t) => { const g = G[t.term.toLowerCase()]; return !g || g.alias; }).map((t) => Object.assign({ category: 'analog', see: 'connecting-batteries' }, t, { aliases: t.aliases.filter((a) => !G[a.toLowerCase()]) })));
})();
