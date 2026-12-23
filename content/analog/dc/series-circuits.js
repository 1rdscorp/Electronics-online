/* Lesson: Series circuits (Analog → DC circuits). */
(function () {
  'use strict';
  const EL = window.EL;

  const F = EL.dcFigs;

  /* The series loop with the current direction and the polarity of every IR drop. */
  function polaritySvg() {
    const b = F.start(600, 252, 'Series loop: a source and three resistors, with the current direction and the plus and minus end of each voltage drop');
    const C = b.C;
    const xS = 76, xR = 548, yT = 84, yB = 204, ym = (yT + yB) / 2;
    b.wire([[xS, ym - 22], [xS, yT], [140, yT]]);
    b.wire([[530, yT], [xR, yT], [xR, yB], [xS, yB], [xS, ym + 22]]);
    b.bat(xS, ym - 22, xS, ym + 22);
    b.text(xS - 24, ym + 5, 'V_S', { a: 'r', b: 1, sz: 15 });
    [205, 335, 465].forEach((x, k) => {
      b.res(x - 65, yT, x + 65, yT, { len: 52 });
      b.text(x, yT - 22, 'R_' + (k + 1), { b: 1, sz: 15 });
      b.text(x - 40, yT + 27, '+', { b: 1, sz: 17, c: C.pos });
      b.text(x + 40, yT + 27, '−', { b: 1, sz: 17, c: C.neg });
      b.text(x, yT + 27, 'V_' + (k + 1), { b: 1, sz: 15, c: C.accent });
      b.text(x, yT + 50, '= I R_' + (k + 1), { sz: 13, c: C.muted });
    });
    b.flow(116, yT, 1, 0);
    b.text(116, yT - 14, 'I', { b: 1, it: 1, sz: 15, c: C.analog });
    b.flow(xR, ym + 14, 0, 1);
    b.text(xR + 16, ym + 19, 'I', { b: 1, it: 1, sz: 15, c: C.analog, a: 'l' });
    b.flow(312, yB, -1, 0);
    b.text(312, yB + 24, 'I', { b: 1, it: 1, sz: 15, c: C.analog });
    b.text(312, yB - 16, 'one path: the same current I in every part', { sz: 13, c: C.muted });
    return b.svg();
  }

  /* The worked example solved: node potentials on the circuit and the same numbers as a staircase.
     given: only the circuit as the problem states it, without the results. */
  function staircaseSvg(given) {
    const b = given
      ? F.start(300, 312, 'The circuit of the example: a 15 volt source and resistors of 1, 2.2 and 6.8 kilohms in series')
      : F.start(720, 312, 'The 15 volt example: potentials of 15, 13.5, 10.2 and 0 volts along the resistor string, and a staircase plot of the rise in the source and the three drops');
    const C = b.C;
    // circuit: the string drawn top to bottom
    const xS = 70, xR = 196, yT = 58, yB = 268;
    const ys = [yT, yT + 70, yT + 140, yB];
    b.wire([[xS, 141], [xS, yT], [xR, yT]]);
    b.wire([[xR, yB], [xS, yB], [xS, 185]]);
    b.bat(xS, 141, xS, 185);
    b.text(xS - 24, 160, 'V_S', { a: 'r', b: 1, sz: 15 });
    b.text(xS - 24, 178, '15 V', { a: 'r', sz: 13, c: C.muted });
    const names = ['R_1', 'R_2', 'R_3'], vals = ['1 kΩ', '2.2 kΩ', '6.8 kΩ'], pot = ['15 V', '13.5 V', '10.2 V', '0 V'];
    for (let k = 0; k < 3; k++) {
      b.res(xR, ys[k], xR, ys[k + 1], { len: 44 });
      const y = (ys[k] + ys[k + 1]) / 2;
      b.text(xR - 18, y - 2, names[k], { a: 'r', b: 1, sz: 15 });
      b.text(xR - 18, y + 15, vals[k], { a: 'r', sz: 13, c: C.muted });
    }
    if (given) return b.svg();
    ys.forEach((y, k) => {
      b.dot(xR, y, { c: C.accent, r: 4.5 });
      b.text(xR + 14, y + 5, pot[k], { a: 'l', b: 1, sz: 14, c: C.accent });
    });
    b.flow(132, yT, 1, 0);
    b.text(132, yT - 13, '1.5 mA', { b: 1, sz: 13, c: C.analog });
    // staircase of potential, from the same numbers
    const P = b.plot({ x: 356, y: 42, w: 330, h: 226, x0: 0, x1: 4, y0: 0, y1: 16 });
    P.yticks([0, 5, 10, 15], (v) => v + ' V');
    P.axes();
    const lv = [0, 15, 13.5, 10.2, 0];
    const dv = ['+15 V', '−1.5 V', '−3.3 V', '−10.2 V'];
    const lab = ['V_S', 'R_1', 'R_2', 'R_3'];
    for (let k = 0; k < 4; k++) {
      const x = 0.5 + k;
      const c = k === 0 ? C.pos : C.analog;
      // flat run to this part, then the step in it
      b.line(P.X(k === 0 ? 0.08 : x - 1), P.Y(lv[k]), P.X(x), P.Y(lv[k]), { c: C.ink, w: 2.2 });
      b.arrow(P.X(x), P.Y(lv[k]), P.X(x), P.Y(lv[k + 1]), { c, w: 2.6, head: 9 });
      b.text(P.X(x), 268 + 19, lab[k], { b: 1, sz: 14 });
      const yt = k === 0 ? 0.42 * P.Y(15) + 0.58 * P.Y(0) : k === 1 ? P.Y(13.5) - 7 : (P.Y(lv[k]) + P.Y(lv[k + 1])) / 2 + 5;
      b.text(P.X(x) + 9, yt, dv[k], { a: 'l', b: 1, sz: 13, c });
    }
    b.line(P.X(3.5), P.Y(0), P.X(3.92), P.Y(0), { c: C.ink, w: 2.2 });
    b.text(356 + 165, 30, 'potential along the loop', { sz: 13, c: C.muted });
    return b.svg();
  }

  /* The same two sources connected series-aiding and series-opposing. */
  function sourcesSvg() {
    const b = F.start(660, 276, 'Two loops with a 9 volt and a 6 volt source and a 3 kilohm resistor: series-aiding gives 15 volts and 5 milliamps, series-opposing gives 3 volts and 1 milliamp');
    const C = b.C;
    const draw = (x0, opposing) => {
      const xS = x0 + 96, xR = x0 + 236, yT = 66, yB = 246, y1 = 110, y2 = 202;
      b.panel(x0, 8, 320, 260, opposing ? 'Series-opposing: + joined to +' : 'Series-aiding: + joined to −');
      b.wire([[xS, y1 - 22], [xS, yT], [xR, yT]]);
      b.wire([[xR, yB], [xS, yB], [xS, y2 + 22]]);
      b.line(xS, y1 + 22, xS, y2 - 22);
      if (opposing) b.bat(xS, y1 + 22, xS, y1 - 22, { plusSide: 1 }); else b.bat(xS, y1 - 22, xS, y1 + 22);
      b.bat(xS, y2 - 22, xS, y2 + 22);
      // what each source pushes (from its − plate to its + plate)
      const push = (y, up, label) => {
        b.arrow(xS - 30, y + (up ? 15 : -15), xS - 30, y + (up ? -15 : 15), { c: C.pos, w: 2.2, head: 8 });
        b.text(xS - 42, y + 5, label, { a: 'r', b: 1, sz: 14 });
      };
      push(y1, !opposing, '6 V');
      push(y2, true, '9 V');
      b.res(xR, yT, xR, yB, { len: 52 });
      b.text(xR + 16, (yT + yB) / 2 + 5, '3 kΩ', { a: 'l', sz: 13.5, b: 1 });
      b.flow((xS + xR) / 2, yT, 1, 0);
      b.text((xS + xR) / 2, yT - 13, opposing ? '1 mA' : '5 mA', { b: 1, sz: 13.5, c: C.analog });
      const xm = (xS + xR) / 2 + 6, ymid = (yT + yB) / 2;
      b.text(xm, ymid - 8, opposing ? '9 V − 6 V' : '9 V + 6 V', { sz: 13.5, c: C.muted });
      b.text(xm, ymid + 13, opposing ? '= 3 V' : '= 15 V', { sz: 15, b: 1, c: C.accent });
    };
    draw(4, false);
    draw(336, true);
    return b.svg();
  }

  /* The example circuit healthy, with R2 open and with R2 shorted: what a voltmeter reads across each part. */
  function faultsSvg() {
    const b = F.start(744, 318, 'The 15 volt example three times: healthy with drops of 1.5, 3.3 and 10.2 volts; with R2 open, no current and all 15 volts across the break; with R2 shorted, 1.92 milliamps and drops of 1.92, 0 and 13.08 volts');
    const C = b.C;
    const draw = (x0, kind, title, cur, volts) => {
      const xS = x0 + 62, xR = x0 + 152, yT = 84, yB = 294;
      const ys = [yT, yT + 70, yT + 140, yB];
      b.panel(x0, 8, 240, 302, title, kind ? { c: C.bad } : null);
      b.wire([[xS, 167], [xS, yT], [xR, yT]]);
      b.wire([[xR, yB], [xS, yB], [xS, 211]]);
      b.bat(xS, 167, xS, 211);
      b.text(xS - 22, 194, '15 V', { a: 'r', sz: 13, b: 1 });
      for (let k = 0; k < 3; k++) {
        const y = (ys[k] + ys[k + 1]) / 2;
        const hit = k === 1 && kind;
        if (hit && kind === 'open') {
          b.line(xR, ys[k], xR, y - 13);
          b.line(xR, y + 13, xR, ys[k + 1]);
          b.term(xR, y - 13, { c: C.bad });
          b.term(xR, y + 13, { c: C.bad });
        } else {
          b.res(xR, ys[k], xR, ys[k + 1], { len: 44, c: hit ? C.muted : C.ink });
        }
        if (hit && kind === 'short') b.wire([[xR, y - 28], [xR - 24, y - 28], [xR - 24, y + 28], [xR, y + 28]], { c: C.bad, w: 2.6 });
        b.text(xR - (hit && kind === 'short' ? 34 : 16), y + 5, 'R_' + (k + 1), { a: 'r', b: 1, sz: 14, c: hit ? C.bad : C.ink });
        b.text(xR + 18, y + 5, volts[k], { a: 'l', b: 1, sz: 14, c: hit ? C.bad : C.accent });
      }
      if (kind !== 'open') b.flow((xS + xR) / 2 + 2, yT, 1, 0);
      b.text((xS + xR) / 2 + 2, yT - 13, cur, { b: 1, sz: 13.5, c: kind === 'open' ? C.bad : C.analog });
    };
    draw(4, '', 'Healthy', '1.5 mA', ['1.5 V', '3.3 V', '10.2 V']);
    draw(252, 'open', 'R_2 open', 'no current', ['0 V', '15 V', '0 V']);
    draw(500, 'short', 'R_2 shorted', '1.92 mA', ['1.92 V', '0 V', '13.08 V']);
    return b.svg();
  }

  EL.lesson({
    id: 'series-circuits',
    subcategory: 'dc-circuits',
    title: 'Series circuits',
    summary: 'One path, one current: how resistors in a chain share the supply voltage.',
    level: 'beginner',
    minutes: 30,
    objectives: [
      'Recognize a series connection and explain why the current is the same everywhere in it',
      'Find the total resistance and the current of a series string',
      'Calculate each IR drop and mark which end of the resistor is positive',
      'Use Kirchhoff’s voltage law to check that the drops add up to the supply',
      'Calculate the power in each resistor and in the whole circuit',
      'Combine series-aiding and series-opposing sources into one net voltage',
      'Predict what an open or a shorted resistor does to a series circuit',
    ],
    references: [
      { book: 'grob', where: 'Chapter 4, Series Circuits (sections 4-1 to 4-7 and 4-10 on opens and shorts)' },
      { book: 'floyd', where: 'Chapter 4, Series Circuits (sections 4-1 to 4-6, 4-8 power, 4-10 troubleshooting)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.12.3 Resistors in Series)' },
    ],
    tags: ['series', 'resistance', 'KVL', 'voltage drop', 'troubleshooting'],
    blocks: [
      { type: 'text', md:
        'Picture a single-lane road that leaves a parking lot, passes three toll gates and comes back. Every car that leaves must pass **all three gates** — there is no way around — and cars cannot vanish or pile up on the road. Count the cars per minute anywhere on the road and you get the same number.\n\n' +
        'A [[series circuit]] is that road. The parts are joined end to end, so there is **exactly one path** for the charge. Whatever current leaves the source flows through every resistor, every wire and back into the source. Measure it with an ammeter anywhere in the loop and you read the same value.' },
      { type: 'callout', kind: 'key', title: 'The one rule that makes series circuits easy', md:
        'In a series circuit the **current is the same** in every part. The voltages are what differ.' },
      { type: 'sim', id: 'series-parallel-explorer', params: { mode: 'series', n: 3, resistorShape: 'peaks' }, title: 'A series string, live',
        caption: 'Watch the charges: they move at the same rate through every resistor. Drag the sliders — the bars on the right show how the supply voltage is shared out.' },

      { type: 'text', md:
        '## Total resistance\n\n' +
        'Each resistor in the chain makes it harder for current to flow, and the charge has to get through all of them. So their resistances simply **add up**. The sum is the circuit’s [[equivalent resistance]] $R_T$: the single resistor that would draw the same current from the source.' },
      { type: 'formula', tex: 'R_T = R_1 + R_2 + R_3 + \\cdots + R_n', caption: 'Series resistances add.',
        where: [['R_T', 'total (equivalent) resistance, Ω'], ['R_1 \\cdots R_n', 'the individual resistors, Ω']] },
      { type: 'text', md:
        'Once you know $R_T$, [[Ohm’s law]] for the whole circuit gives the one current that flows everywhere:' },
      { type: 'formula', tex: 'I = \\frac{V_S}{R_T}', caption: 'The series current.',
        where: [['I', 'the current through every part, A'], ['V_S', 'supply voltage, V'], ['R_T', 'total resistance, Ω']] },
      { type: 'callout', kind: 'tip', title: 'Quick sanity check', md:
        'Adding a resistor in series can only make $R_T$ **bigger** and the current **smaller**. $R_T$ is always larger than the largest single resistor.' },

      { type: 'text', md:
        '## IR drops: sharing the supply voltage\n\n' +
        'Pushing current through a resistor uses up some of the source’s voltage. The voltage that appears across each resistor is its [[voltage drop|IR drop]] — current times resistance. Because the current is the same for all of them, the drops are in **the same proportions as the resistances**: a resistor twice as large takes twice as much of the supply.' },
      { type: 'formula', tex: 'V_n = I \\times R_n', caption: 'The drop across one series resistor.',
        where: [['V_n', 'voltage across resistor n, V'], ['I', 'series current, A'], ['R_n', 'that resistor, Ω']] },
      { type: 'text', md:
        '**Polarity.** Each drop has a + end and a − end. The end where *conventional* current enters the resistor is the more positive end — current flows “downhill” from high to low potential through a resistor. (If you think in electron flow, the electrons enter at the − end; it is the same marking.) Mark the drops this way and you will never get the signs wrong in the next step.' },
      { type: 'figure', svg: polaritySvg(),
        caption: 'Conventional current leaves the + terminal of the source and enters each resistor at its + end. Going around with the current, every resistor is a step down from + to −.' },

      { type: 'text', md:
        '## Kirchhoff’s voltage law (first look)\n\n' +
        'Follow the loop once around. The source *lifts* the charge up by $V_S$; each resistor lets it *down* by its drop; and you end up back where you started, at the same potential. So the drops must use up exactly what the source gave. This is [[Kirchhoff’s voltage law]] (KVL), and it is the best way to check your arithmetic.' },
      { type: 'formula', tex: 'V_S = V_1 + V_2 + V_3 + \\cdots + V_n', caption: 'KVL for a series loop: the drops add up to the supply.',
        where: [['V_S', 'supply voltage, V'], ['V_1 \\cdots V_n', 'the IR drops, V']] },

      { type: 'example', title: 'Three resistors on a 15 V supply',
        problem: 'A 15 V supply drives $R_1$ = 1 kΩ, $R_2$ = 2.2 kΩ and $R_3$ = 6.8 kΩ in series. Find the current, each drop, and check with KVL.',
        steps: [
          'Total resistance: $R_T$ = 1 kΩ + 2.2 kΩ + 6.8 kΩ = **10 kΩ**.',
          'Current: $I$ = 15 V / 10 kΩ = **1.5 mA** — the same in all three resistors.',
          'Drops: $V_1$ = 1.5 mA × 1 kΩ = **1.5 V**, $V_2$ = 1.5 mA × 2.2 kΩ = **3.3 V**, $V_3$ = 1.5 mA × 6.8 kΩ = **10.2 V**.',
          'KVL check: 1.5 + 3.3 + 10.2 = 15 V ✓. The largest resistor took the largest share (68 % of the supply, because it is 68 % of $R_T$).',
        ],
        answer: '$I$ = 1.5 mA; drops 1.5 V, 3.3 V and 10.2 V, adding up to 15 V.',
        figure: { svg: staircaseSvg(true), caption: 'The circuit as given: one loop, so one current.' },
        solved: { svg: staircaseSvg(),
          caption: 'The example, solved. Left: the potential at each point of the string, measured from the − terminal. Right: the same numbers as a staircase. The source lifts the charge 15 V and the three resistors bring it back down to 0 V, the biggest step in the biggest resistor.' } },
      { type: 'check', question: { type: 'numeric',
        q: 'A 330 Ω and a 470 Ω resistor are in series across 8 V. What current flows?',
        answer: 0.01, unit: 'A', tolerance: 0.02,
        calc: [{ expr: '330+470', label: 'Total resistance', unit: 'Ω' }, { expr: '8/Ans', label: 'Current' }],
        explain: '$R_T$ = 330 + 470 = 800 Ω, so $I$ = 8 V / 800 Ω = 0.01 A = **10 mA**.' } },

      { type: 'text', md:
        '## More than one source in the loop\n\n' +
        'A loop can hold more than one source: the cells in a flashlight, or a charger working against the battery it charges. KVL needs no new rule for this. Walk around the loop and add the source voltages **with their signs**.\n\n' +
        '* [[Series-aiding sources|Series-aiding]]: the + of one source joins the − of the next, so both push current the same way around. Their voltages **add**: two 1.5 V cells make 3 V.\n' +
        '* [[Series-opposing sources|Series-opposing]]: the sources are joined + to + (or − to −), so they push against each other. The net voltage is the **difference**, and the larger source decides which way the current flows.\n\n' +
        'Use the net voltage as $V_S$ and everything else in this lesson stays the same.' },
      { type: 'figure', svg: sourcesSvg(),
        caption: 'The same two sources and the same resistor, connected both ways. The red arrows show which way each source pushes. Aiding, the pushes add to 15 V. Opposing, only 3 V is left, and the 9 V source decides the direction of the current.' },
      { type: 'check', question: { type: 'numeric',
        q: 'A 12 V source and a 9 V source are connected series-opposing in a loop with one 1.5 kΩ resistor. What current flows?',
        answer: 0.002, unit: 'A', tolerance: 0.02,
        calc: [{ expr: '12-9', label: 'Net voltage', unit: 'V' }, { expr: 'Ans/1.5e3', label: 'Current' }],
        explain: 'Opposing sources subtract: 12 − 9 = 3 V. $I$ = 3 V / 1.5 kΩ = **2 mA**, in the direction the 12 V source pushes. That current enters the + terminal of the 9 V source, which is how a rechargeable battery is charged. (Never force current backward through an ordinary, non-rechargeable cell: it can leak or burst.)' } },

      { type: 'text', md:
        '## Power\n\n' +
        'Every resistor turns electrical energy into heat at the rate $P = I^2R$ (or $V_n I$). With the same current in all of them, **the largest resistor dissipates the most power**. The source has to supply the total, which is simply the sum of the parts — or, quicker, the supply voltage times the current.' },
      { type: 'formula', tex: 'P_T = P_1 + P_2 + \\cdots + P_n = V_S \\, I', caption: 'Total power in a series circuit.',
        where: [['P_T', 'total power delivered by the source, W'], ['P_n', 'power in resistor n = $I^2R_n$, W'], ['V_S', 'supply voltage, V'], ['I', 'series current, A']] },
      { type: 'callout', kind: 'note', title: 'In the example above', md:
        '$P_1$ = 1.5 V × 1.5 mA = 2.25 mW, $P_2$ = 4.95 mW, $P_3$ = 15.3 mW. Total 22.5 mW — and 15 V × 1.5 mA is also 22.5 mW.' },

      { type: 'text', md:
        '## Troubleshooting: opens and shorts\n\n' +
        'A series circuit has only one path, so one fault affects **everything**.' },
      { type: 'compare', items: [
        { title: 'One resistor goes open', md:
          'The path is broken, so the current is **zero everywhere**. With no current there are no IR drops — every good resistor reads 0 V. The **whole supply voltage appears across the open** (a voltmeter across the break reads $V_S$). That is how you find it.' },
        { title: 'One resistor is shorted', md:
          'The shorted part has 0 V across it. $R_T$ falls, so the **current rises**, and the remaining resistors get **more voltage and more power** than before — they may overheat. A short across the whole string would put the full supply across nothing but wire: the current is limited only by the source, and wires and source overheat unless a fuse opens the circuit first.' },
      ] },
      { type: 'figure', svg: faultsSvg(),
        caption: 'The 15 V example with a fault in $R_2$, as a voltmeter across each part would read it. Open: the good resistors read 0 V and the break reads the whole supply. Shorted: the current rises from 1.5 mA to 1.92 mA, so $R_1$ and $R_3$ each get more voltage than before.' },
      { type: 'callout', kind: 'tip', title: 'Try it', md:
        'In the simulator above, use **Fault** to open or short one resistor and watch the bars: with an open, one bar takes the whole supply; with a short, one bar disappears and the others grow.' },
      { type: 'check', question: { type: 'mcq',
        q: 'Three lamps are in series on a 12 V supply. One lamp’s filament breaks. What does a voltmeter read across the **broken** lamp?',
        choices: ['0 V', '4 V', '12 V', 'It depends on the other two lamps'], answer: 2,
        explain: 'With the filament open, no current flows, so the good lamps drop 0 V. KVL still holds around the loop, so the full **12 V** appears across the gap.' } },

      { type: 'keypoints', items: [
        'Series = one path. The **current is the same** everywhere in the loop.',
        '$R_T = R_1 + R_2 + \\cdots$ and $I = V_S/R_T$. Adding resistors always lowers the current.',
        'Each drop is $V_n = IR_n$, shared in proportion to the resistances; conventional current enters at the + end.',
        'KVL: the drops add up to the supply voltage. Use it to check every answer.',
        'Power: largest resistor gets the most; $P_T = V_S I$ = sum of the parts.',
        'Several sources in one loop: aiding voltages add, opposing voltages subtract.',
        'An open stops all current and takes the full supply voltage; a short raises the current and the voltage on the others.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'In a series circuit with a 1 kΩ and a 10 kΩ resistor, which statement is true?',
        choices: ['More current flows in the 1 kΩ resistor', 'More current flows in the 10 kΩ resistor', 'The same current flows in both', 'The current depends on which resistor is nearer the + terminal'],
        answer: 2, explain: 'There is only one path, so the same current passes through both. The **voltages** differ: the 10 kΩ resistor drops ten times more.' },
      { type: 'numeric', q: 'What is the total resistance of 220 Ω, 680 Ω and 1.5 kΩ in series?',
        answer: 2400, unit: 'Ω', tolerance: 0.01,
        calc: '220+680+1.5e3',
        explain: 'Series resistances add: 220 + 680 + 1500 = **2400 Ω** (2.4 kΩ).' },
      { type: 'numeric', q: 'A 9 V battery drives 2 kΩ and 1 kΩ in series. What is the voltage across the 2 kΩ resistor?',
        answer: 6, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '2e3+1e3', label: 'Total resistance', unit: 'Ω' }, { expr: '9/Ans', label: 'Current', unit: 'A' }, { expr: 'Ans*2e3', label: 'Drop across 2 kΩ' }],
        explain: '$R_T$ = 3 kΩ, $I$ = 9/3 kΩ = 3 mA, $V$ = 3 mA × 2 kΩ = **6 V**. (It is 2/3 of the supply because it is 2/3 of the total resistance.)' },
      { type: 'tf', q: 'In a series circuit the largest resistor has the largest voltage drop and dissipates the most power.',
        answer: true, explain: 'With the same current in all resistors, both $V = IR$ and $P = I^2R$ grow with $R$.' },
      { type: 'numeric', q: 'A 24 V source feeds three series resistors. Two of the drops are 5 V and 11 V. What is the third drop?',
        answer: 8, unit: 'V', tolerance: 0.01,
        calc: '24-5-11',
        explain: 'KVL: the drops add up to the supply, so $V_3$ = 24 − 5 − 11 = **8 V**.' },
      { type: 'multi', q: 'One of four series resistors becomes **shorted**. Which of these happen? (Select all that apply.)',
        choices: ['The total resistance decreases', 'The current increases', 'The voltage across each remaining resistor increases', 'The current becomes zero', 'The shorted resistor has 0 V across it'],
        answer: [0, 1, 2, 4], explain: 'Removing one resistor from the sum lowers $R_T$, so $I$ rises and each remaining $IR$ drop grows. The short itself has (almost) no resistance, so 0 V. Zero current is what an **open** does, not a short.' },
      { type: 'match', q: 'Match each series-circuit quantity with how you find it.',
        pairs: [['Total resistance', 'Add the resistances'], ['Current', 'Supply voltage ÷ total resistance'], ['Drop across one resistor', 'Current × that resistance'], ['Total power', 'Supply voltage × current']],
        explain: 'These four steps solve any series circuit: $R_T$, then $I$, then each $IR$, then power.' },
      { type: 'order', q: 'Put the steps for solving a series circuit in a sensible order.',
        items: ['Add the resistances to get $R_T$', 'Divide $V_S$ by $R_T$ to get the current', 'Multiply the current by each resistor to get its drop', 'Check that the drops add up to $V_S$ (KVL)'],
        explain: 'You need $R_T$ before the current, the current before the drops, and KVL is the final check.' },
      { type: 'gen', exercise: 'series-total-current' },
      { type: 'gen', exercise: 'series-voltage-drop' },
      { type: 'mcq', q: 'A holder takes four 1.5 V cells in series. One cell is put in backward. What voltage does the holder give?',
        choices: ['6 V', '4.5 V', '3 V', '1.5 V'], answer: 2,
        explain: 'Three cells aid each other: 4.5 V. The reversed cell opposes them, so its 1.5 V is **subtracted**, not just missing: 4.5 − 1.5 = **3 V**.' },
    ],
  });
})();
