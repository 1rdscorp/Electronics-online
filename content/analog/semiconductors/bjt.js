/* Lesson: The bipolar junction transistor (Analog → Semiconductor devices). */
(function () {
  'use strict';

  const K = EL.semiKit;

  // NPN and PNP: the three-layer structure beside the symbol, with the three terminal currents
  // (conventional direction).
  function symbolsSvg() {
    const aria = 'An NPN transistor as a stack of N collector, thin P base and heavily doped N emitter, beside its symbol with the base and collector currents flowing in and the emitter current flowing out; and a PNP transistor, with every layer and every current reversed';
    const unit = (b, ox, oy, npn) => {
      const C = b.C;
      const big = npn ? C.ntype : C.ptype, thin = npn ? C.ptype : C.ntype;
      // the layers
      b.line(ox + 79, oy + 34, ox + 79, oy + 14);
      b.line(ox + 79, oy + 150, ox + 79, oy + 172);
      b.line(ox + 34, oy + 95, ox + 12, oy + 95);
      b.rect(ox + 34, oy + 34, 90, 54, { fill: big, c: 'none', w: 0 });
      b.rect(ox + 34, oy + 88, 90, 14, { fill: thin, c: 'none', w: 0 });
      b.rect(ox + 34, oy + 102, 90, 48, { fill: big, c: 'none', w: 0 });
      b.rect(ox + 34, oy + 34, 90, 116, { c: C.ink, w: 1.6, r: 2 });
      b.line(ox + 34, oy + 88, ox + 124, oy + 88, { c: C.ink, w: 1.2 });
      b.line(ox + 34, oy + 102, ox + 124, oy + 102, { c: C.ink, w: 1.2 });
      b.text(ox + 79, oy + 59, npn ? 'N' : 'P', { sz: 15, b: 2 });
      b.text(ox + 79, oy + 76, 'collector', { sz: 12, c: C.muted, b: 0 });
      b.text(ox + 79, oy + 99.5, npn ? 'P' : 'N', { sz: 12, b: 2 });
      b.text(ox + 79, oy + 123, npn ? 'N⁺' : 'P⁺', { sz: 15, b: 2 });
      b.text(ox + 79, oy + 140, 'emitter', { sz: 12, c: C.muted, b: 0 });
      b.text(ox + 89, oy + 23, 'C', { a: 'l', sz: 14, b: 2 });
      b.text(ox + 89, oy + 171, 'E', { a: 'l', sz: 14, b: 2 });
      b.text(ox + 12, oy + 87, 'B', { a: 'l', sz: 14, b: 2 });
      b.line(ox + 126, oy + 95, ox + 138, oy + 95, { c: C.muted, w: 1.2 });
      b.text(ox + 142, oy + 92, 'thin', { a: 'l', sz: 12, c: C.muted, b: 0 });
      b.text(ox + 142, oy + 106, 'base', { a: 'l', sz: 12, c: C.muted, b: 0 });
      b.text(ox + 79, oy + 198, npn ? 'NPN layers' : 'PNP layers', { sz: 13 });
      // the symbol
      const p = b.bjt(ox + 262, oy + 95, { s: 34, pnp: !npn, lead: 26 });
      b.text(p.b[0] - 6, oy + 100, 'B', { a: 'r', sz: 14, b: 2 });
      b.text(p.c[0] - 9, oy + 44, 'C', { a: 'r', sz: 14, b: 2 });
      b.text(p.e[0] - 9, oy + 157, 'E', { a: 'r', sz: 14, b: 2 });
      const a = C.analog;
      const ar = (x1, y1, x2, y2) => (npn ? b.arrow(x1, y1, x2, y2, { c: a, w: 2, head: 8 }) : b.arrow(x2, y2, x1, y1, { c: a, w: 2, head: 8 }));
      ar(p.b[0] + 4, oy + 84, p.b[0] + 36, oy + 84);
      b.text(p.b[0] + 20, oy + 75, 'I_{B}', { c: a });
      ar(p.c[0] + 13, oy + 36, p.c[0] + 13, oy + 66);
      b.text(p.c[0] + 22, oy + 52, 'I_{C}', { c: a, a: 'l' });
      ar(p.e[0] + 13, oy + 124, p.e[0] + 13, oy + 154);
      b.text(p.e[0] + 22, oy + 146, 'I_{E}', { c: a, a: 'l' });
      b.text(ox + 258, oy + 198, npn ? 'NPN: arrow points out' : 'PNP: arrow points in', { sz: 13 });
    };
    const wide = K.fig(720, 210, aria);
    unit(wide, 14, 0, true);
    unit(wide, 376, 0, false);
    const narrow = K.fig(340, 424, aria);
    unit(narrow, 0, 0, true);
    unit(narrow, 0, 212, false);
    return K.figPair(wide.svg(), narrow.svg());
  }

  // The relay driver of the worked example "Switching a relay from a logic pin".
  // given: without the base resistor's value and the base current.
  function relaySvg(given) {
    const b = K.fig(640, 296, given
      ? 'A transistor switch: a 5 volt logic output drives the base of an NPN transistor through a base resistor R B. The relay coil, 80 milliamps, is between plus 12 volts and the collector, with a diode across it whose cathode is on the plus 12 volt side. The emitter is grounded'
      : 'A transistor switch: a 5 volt logic output drives the base of an NPN transistor through a 2.7 kilohm resistor. The relay coil, 80 milliamps, is between plus 12 volts and the collector, with a diode across it whose cathode is on the plus 12 volt side. The emitter is grounded');
    const C = b.C;
    const p = b.bjt(389, 206, { s: 24, lead: 14 }); // collector and emitter leads at x = 400
    const cx = p.c[0];
    // 12 V rail, coil and its diode
    b.line(cx, 45, cx, 64);
    b.coil(cx, 64, cx, 136, { n: 4, r: 9 });
    b.line(cx, 136, cx, p.c[1]);
    b.wire([[cx, 56], [326, 56], [326, 76]]);
    b.diode(326, 124, 326, 76, { s: 10 });
    b.wire([[326, 124], [326, 146], [cx, 146]]);
    b.dot(cx, 56);
    b.dot(cx, 146);
    b.term(cx, 40);
    b.text(cx, 24, '+12 V', { sz: 13, c: C.pos });
    b.text(cx + 26, 96, 'relay coil', { a: 'l', sz: 13 });
    b.text(cx + 26, 113, '80 mA when on', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(310, 88, 'diode across the coil,', { a: 'r', sz: 12, c: C.muted, b: 0 });
    b.text(310, 104, 'cathode to +12 V', { a: 'r', sz: 12, c: C.muted, b: 0 });
    // emitter to ground
    b.line(cx, p.e[1], cx, 258);
    b.gnd(cx, 258);
    // base drive
    b.line(101, 206, 150, 206);
    b.res(150, 206, 250, 206);
    b.line(250, 206, p.b[0], 206);
    b.term(96, 206);
    b.text(100, 184, '5 V logic output', { sz: 13 });
    b.text(200, 186, given ? 'R_{B}' : 'R_{B} = 2.7 kΩ', { sz: 13 });
    b.arrow(270, 222, 330, 222, { c: C.analog, w: 2, head: 8 });
    b.text(300, 243, given ? 'I_{B}' : 'I_{B} ≈ 1.6 mA', { sz: 13, c: C.analog });
    b.arrow(cx + 14, 150, cx + 14, 178, { c: C.analog, w: 2, head: 8 });
    b.text(cx + 26, 168, 'I_{C} = 80 mA', { a: 'l', sz: 13, c: C.analog });
    b.text(cx + 26, 211, 'saturated:', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(cx + 26, 227, 'V_{CE} ≈ 0.2 V', { a: 'l', sz: 13, c: C.accent });
    if (!given) b.text(200, 238, '(5 V − 0.7 V) / 1.6 mA', { sz: 12, c: C.muted, b: 0 });
    return b.svg();
  }

  // What a diode tester sees: two junctions that meet at the base.
  function twoDiodeSvg() {
    const b = K.fig(720, 248, 'For testing, an NPN transistor looks like two diodes with their anodes joined at the base, one pointing to the collector and one to the emitter. A PNP transistor looks like two diodes with their cathodes joined at the base');
    const C = b.C;
    const unit = (ox, npn) => {
      b.text(ox + 170, 22, npn ? 'NPN: anodes meet at the base' : 'PNP: cathodes meet at the base', { sz: 14 });
      const p = b.bjt(ox + 74, 118, { s: 30, pnp: !npn, lead: 22 });
      b.text(p.b[0] - 7, 123, 'B', { a: 'r', sz: 13, b: 2 });
      b.text(p.c[0] + 9, 76, 'C', { a: 'l', sz: 13, b: 2 });
      b.text(p.e[0] + 9, 168, 'E', { a: 'l', sz: 13, b: 2 });
      b.text(ox + 150, 114, 'tests', { sz: 12.5, c: C.muted, b: 0 });
      b.text(ox + 150, 130, 'like', { sz: 12.5, c: C.muted, b: 0 });
      // two diodes
      const x = ox + 244;
      b.line(ox + 196, 118, x, 118);
      if (npn) {
        b.diode(x, 118, x, 52, { s: 11 });
        b.diode(x, 118, x, 184, { s: 11 });
      } else {
        b.diode(x, 52, x, 118, { s: 11 });
        b.diode(x, 184, x, 118, { s: 11 });
      }
      b.dot(x, 118);
      b.term(ox + 192, 118);
      b.term(x, 48);
      b.term(x, 188);
      b.text(ox + 192, 105, 'B', { sz: 13, b: 2 });
      b.text(x + 12, 52, 'C', { a: 'l', sz: 13, b: 2 });
      b.text(x + 12, 193, 'E', { a: 'l', sz: 13, b: 2 });
      b.text(x + 22, 90, '≈ 0.65 V', { a: 'l', sz: 12.5, c: C.accent });
      b.text(x + 22, 158, '≈ 0.65 V', { a: 'l', sz: 12.5, c: C.accent });
      b.text(ox + 170, 226, (npn ? 'red' : 'black') + ' lead on the base: both junctions conduct', { sz: 12.5, c: C.muted, b: 0 });
      b.text(ox + 170, 242, 'leads swapped: both read OL', { sz: 12.5, c: C.muted, b: 0 });
    };
    unit(10, true);
    unit(370, false);
    return b.svg();
  }

  // A first look at amplification: the base current, the collector current and V_CE of the text's numbers.
  function ampSvg() {
    const b = K.fig(720, 250, 'Three graphs against time. The base current swings 10 microamps either side of 40 microamps. The collector current follows it 150 times bigger: 1.5 milliamps either side of 6 milliamps. The collector-emitter voltage swings 1.5 volts either side of 6 volts, falling when the currents rise');
    const C = b.C;
    const s = (t) => Math.sin(2 * Math.PI * t);
    const plot = (k, title, sub, y1, yt, unit, f, col, note) => {
      const r = { x: 62 + k * 232, y: 58, w: 150, h: 128 };
      b.text(r.x + 75 - 16, 22, title, { sz: 13.5 });
      b.text(r.x + 75 - 16, 40, sub, { sz: 12, c: C.muted, b: 0 });
      const P = b.axes(r, { x0: 0, x1: 2, y0: 0, y1, xt: [], yt, fy: (v) => v + ' ' + unit });
      b.line(r.x, P.Y(yt[1]), r.x + r.w, P.Y(yt[1]), { c: C.muted, w: 1.2, dash: '4 4' });
      b.curve(f, P, 0, 2, { c: col, w: 2.6 });
      b.text(r.x + r.w, r.y + r.h + 17, 'time', { a: 'r', sz: 12, c: C.muted, b: 0 });
      b.text(r.x + 75 - 16, 232, note, { sz: 12.5, c: C.muted, b: 0 });
    };
    plot(0, 'Base current', '40 µA ± 10 µA', 60, [30, 40, 50], 'µA', (t) => 40 + 10 * s(t), C.accent, 'the small input');
    plot(1, 'Collector current', '6 mA ± 1.5 mA', 9, [4.5, 6, 7.5], 'mA', (t) => 6 + 1.5 * s(t), C.analog, 'I_{C} = β I_{B}, with β = 150');
    plot(2, 'Collector–emitter voltage', '6 V ± 1.5 V, upside down', 9, [4.5, 6, 7.5], 'V', (t) => 12 - (6 + 1.5 * s(t)), C.analog, 'V_{CE} = 12 V − I_{C} × 1 kΩ');
    return b.svg();
  }

  EL.lesson({
    id: 'bjt',
    subcategory: 'semiconductors',
    title: 'The bipolar junction transistor (BJT)',
    summary: 'Two PN junctions back to back, with a very thin middle layer: a small base current controls a collector current a hundred times bigger.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Describe the construction of NPN and PNP transistors and why the base is thin and lightly doped',
      'Bias a transistor for the active region: base–emitter forward, collector–base reverse',
      'Use $I_E = I_B + I_C$, $\\beta = I_C/I_B$ and $\\alpha = I_C/I_E$, and convert between α and β',
      'Recognize cutoff, active and saturation from the currents and voltages',
      'Use a transistor as a switch and explain the idea behind amplification',
      'Check a transistor with a multimeter',
    ],
    references: [
      { book: 'grob', where: 'Chapter 28, sections 28-1 Transistor Construction to 28-5 Checking a Transistor with an Ohmmeter' },
      { book: 'floyd', where: 'Chapter 17, sections 17-1 DC Operation of Bipolar Junction Transistors and 17-4 The Bipolar Junction Transistor as a Switch' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.1 Introduction to Transistors, 4.3.2 Bipolar Transistors)' },
    ],
    tags: ['transistor', 'BJT', 'NPN', 'PNP', 'beta', 'saturation', 'cutoff', 'switch'],
    blocks: [
      { type: 'text', md:
        'A diode can only let current through or block it. A **transistor** goes one step further: a small current into one terminal *controls* a much larger current through the other two. That makes it both an electrically operated **switch** and an **amplifier** — the two jobs behind practically all of electronics.\n\n' +
        'The [[bipolar junction transistor]] (BJT) is the original type. “Bipolar” because both kinds of carrier, electrons and holes, take part; “junction” because it is built from two PN junctions.' },

      { type: 'text', md:
        '## Construction\n\n' +
        'A BJT is a sandwich of three doped regions. In an **NPN** transistor a thin P-type layer sits between two N-type regions; a **PNP** transistor is the opposite. The three regions have different jobs and are made deliberately different:\n\n' +
        '* The **emitter** is *heavily* doped. Its job is to emit (inject) carriers into the base.\n' +
        '* The **base** is *very thin* — often under a micrometer — and *lightly* doped. Carriers from the emitter pass straight through it.\n' +
        '* The **collector** is moderately doped and physically the largest region, because it collects the carriers and gets rid of most of the heat.\n\n' +
        'That makes two junctions: the base–emitter (BE) junction and the collector–base (CB) junction. Because emitter and collector are doped differently, you cannot swap them and expect the transistor to work properly.' },
      { type: 'figure', svg: symbolsSvg(), caption: 'The three layers of each type beside its schematic symbol. The arrow is always on the emitter and shows the direction of conventional current through the BE junction: out of an NPN, into a PNP. All three currents reverse for the PNP.' },

      { type: 'text', md:
        '## Biasing for the active region\n\n' +
        'To work as an amplifier a transistor needs two supply conditions at once:\n\n' +
        '1. The **base–emitter junction is forward-biased**. For a silicon NPN the base sits about 0.7 V above the emitter: $V_{BE}$ ≈ 0.7 V.\n' +
        '2. The **collector–base junction is reverse-biased**. For an NPN the collector is more positive than the base.\n\n' +
        'For a PNP everything is reversed: the base is about 0.7 V *below* the emitter and the collector is the most negative terminal. Now watch what the carriers do inside an NPN under these conditions.' },
      { type: 'sim', id: 'bjt-inside', params: { VBE: 0.68, VCE: 5, base: 'thin' }, title: 'Inside an NPN transistor',
        caption: 'The forward-biased BE junction injects electrons from the emitter into the base. Very few of them meet a hole there (each recombination is part of the base current). Most reach the CB depletion layer and its field sweeps them into the collector. Try the Thick base to see why the base must be thin, then lower $V_{CE}$ toward zero.' },
      { type: 'text', md:
        'The key point: once an electron reaches the collector–base junction, the field there pulls it across *whatever the exact value of* $V_{CE}$. So the collector current is set by how many electrons the emitter injects — and that is controlled by the small base–emitter voltage and base current. In a good transistor only around 1 electron in 100–300 recombines in the base. That ratio is the transistor’s **current gain**.' },

      { type: 'text', md:
        '## The three currents\n\n' +
        'Current flows into the transistor at two terminals and out at the third (for an NPN: in at base and collector, out at the emitter). By [Kirchhoff’s current law](#lesson-kirchhoffs-laws):' },
      { type: 'formula', tex: 'I_E = I_B + I_C', caption: 'The emitter current is the sum of the other two.',
        where: [['I_E', 'emitter current, A'], ['I_B', 'base current, A (small)'], ['I_C', 'collector current, A']] },
      { type: 'formula', tex: '\\beta_{DC} = \\frac{I_C}{I_B} \\quad\\quad \\alpha_{DC} = \\frac{I_C}{I_E}', caption: 'DC current gain β (also written $h_{FE}$ on datasheets) and the ratio α.',
        where: [['\\beta_{DC}', 'DC current gain, typically 50 to 300 for small transistors'], ['\\alpha_{DC}', 'fraction of the emitter current that reaches the collector, typically 0.98 to 0.997 (the same range as β = 50 to 300)']] },
      { type: 'formula', tex: '\\alpha = \\frac{\\beta}{\\beta + 1} \\quad\\quad \\beta = \\frac{\\alpha}{1 - \\alpha}', caption: 'Converting between α and β (follows from $I_E = I_B + I_C$).',
        where: [['\\alpha', 'common-base current ratio (no unit)'], ['\\beta', 'common-emitter current gain (no unit)']] },
      { type: 'callout', kind: 'tip', title: 'β is not a precise number', md:
        'The [[current gain]] of a transistor varies a lot: between two parts with the same type number (a datasheet may say “100 to 300”), with temperature (it rises as the transistor warms) and with collector current. Good circuit designs work for any β in the range — never rely on an exact value.' },
      { type: 'example', title: 'Finding the currents',
        problem: 'An NPN transistor has β = 150 and a base current of 40 µA, and is in the active region. Find $I_C$, $I_E$ and α.',
        steps: [
          '$I_C = \\beta I_B = 150 \\times 40\\text{ µA}$ = **6.0 mA**.',
          '$I_E = I_B + I_C$ = 0.04 mA + 6.0 mA = **6.04 mA**.',
          '$\\alpha = I_C/I_E = 6.0/6.04$ = **0.9934**. Check with the formula: $150/151$ = 0.9934 ✓.',
          'Notice how close $I_E$ and $I_C$ are: in most circuit calculations you can treat $I_C \\approx I_E$.',
        ],
        answer: '$I_C$ = 6.0 mA, $I_E$ = 6.04 mA, α ≈ 0.993.' },
      { type: 'check', question: { type: 'numeric',
        q: 'A transistor has a collector current of 4.95 mA and a base current of 50 µA. What is the emitter current?',
        answer: 0.005, unit: 'A', tolerance: 0.01,
        calc: '50e-6+4.95e-3',
        explain: '$I_E = I_B + I_C$ = 0.05 mA + 4.95 mA = **5.0 mA**. (β here is 4.95/0.05 = 99.)' } },

      { type: 'text', md:
        '## Cutoff, active and saturation\n\n' +
        'Depending on how its two junctions are biased, a transistor works in one of three regions:' },
      { type: 'table', caption: 'Operating regions of an NPN transistor.',
        head: ['Region', 'BE junction', 'CB junction', 'What you see', 'Used as'],
        rows: [
          ['[[Cutoff]]', 'not conducting ($V_{BE}$ < ≈0.6 V)', 'reverse', '$I_B \\approx 0$, $I_C \\approx 0$, $V_{CE} \\approx V_{CC}$', 'an open switch'],
          ['[[Active region|Active]]', 'forward', 'reverse', '$I_C = \\beta I_B$; $V_{CE}$ well above zero', 'an amplifier'],
          ['[[Saturation]]', 'forward', 'forward', '$V_{CE}$ ≈ 0.1–0.3 V; $I_C < \\beta I_B$, set by the external circuit', 'a closed switch'],
        ] },
      { type: 'text', md:
        'The bench below is the standard test circuit. A base supply $V_{BB}$ drives base current through $R_B$; the collector supply $V_{CC}$ feeds the collector through $R_C$. Raise $V_{BB}$ slowly and watch the meters.' },
      { type: 'sim', id: 'bjt-bench', params: { VBB: 0, RB: 100000, VCC: 12, RC: 1000 }, title: 'Transistor test bench',
        caption: 'Below about 0.6 V nothing happens (cutoff). Then $I_C$ rises in proportion to $I_B$ (active). Eventually $R_C$ has almost all of $V_{CC}$ across it, $V_{CE}$ collapses and $I_C$ stops rising (saturation) — the graph flattens at $V_{CC}/R_C$. Follow the moving arrows too: the base current and the collector current enter separately and leave together through the emitter. The lab [Measuring a transistor’s current gain](#lab-bjt-beta-lab) uses this bench.' },
      { type: 'formula', tex: 'I_B = \\frac{V_{BB} - V_{BE}}{R_B} \\quad\\quad V_{CE} = V_{CC} - I_C R_C \\quad\\quad I_{C(sat)} \\approx \\frac{V_{CC}}{R_C}', caption: 'The base circuit sets $I_B$; the collector circuit sets $V_{CE}$ and the largest possible $I_C$.',
        where: [['V_{BB}', 'base supply voltage, V'], ['V_{BE}', 'base–emitter drop, ≈ 0.7 V'], ['R_B', 'base resistor, Ω'], ['V_{CC}', 'collector supply voltage, V'], ['R_C', 'collector resistor, Ω'], ['I_{C(sat)}', 'collector current when the transistor is fully on, A']] },
      { type: 'example', title: 'Active or saturated?',
        problem: 'In the bench circuit $V_{CC}$ = 12 V, $R_C$ = 1 kΩ, $R_B$ = 100 kΩ and β = 150. Find $I_B$, $I_C$ and $V_{CE}$ for (a) $V_{BB}$ = 5 V and (b) $V_{BB}$ = 12 V.',
        steps: [
          '(a) $I_B = (5 - 0.7)/100\\text{ k}$ = 43 µA. If active, $I_C = 150 \\times 43\\text{ µA}$ = 6.45 mA and $V_{CE} = 12 - 6.45 \\times 1$ = **5.55 V**. That is well above zero, so the transistor really is **active**.',
          '(b) $I_B = (12 - 0.7)/100\\text{ k}$ = 113 µA. If active, $I_C$ would be $150 \\times 113\\text{ µA}$ = 17 mA, giving $V_{CE} = 12 - 17$ = −5 V. Impossible! A negative $V_{CE}$ tells you the assumption failed.',
          'The most $R_C$ can pass is $I_{C(sat)} \\approx 12/1\\text{ k}$ = 12 mA (11.8 mA allowing 0.2 V across the transistor). So in (b) the transistor is **saturated**: $I_C$ ≈ 11.8 mA, $V_{CE}$ ≈ 0.2 V, and $I_C/I_B$ is only about 104.',
        ],
        answer: '(a) 43 µA, 6.45 mA, 5.55 V — active. (b) 113 µA, ≈11.8 mA, ≈0.2 V — saturated.' },
      { type: 'keys', calc: [{ expr: '(5-0.7)/100e3', label: '$I_B$', unit: 'A' }, { expr: 'Ans*150', label: '$I_C$', unit: 'A' }, { expr: '12-Ans*1e3', label: '$V_{CE}$' }], unit: 'V', title: 'On the calculator: part (a), step by step',
        caption: 'Each line uses the answer before it (Ans). If the last line comes out negative, as it does with 12 V in place of 5 V, the transistor is saturated and the first two formulas no longer describe it.' },
      { type: 'text', md:
        'Set $V_{BB}$ to 5 V on the bench above and you will read about 6.7 mA and 5.3 V rather than 6.45 mA and 5.55 V. Nothing is wrong: at this operating point the bench transistor’s β is about 155, not the round 150 used in the sum. Real transistors are like that, which is why the method (assume active, then check $V_{CE}$) matters more than the last digit.' },
      { type: 'callout', kind: 'warning', title: 'Common mistakes', md:
        '* **Using $I_C = \\beta I_B$ without checking.** It holds only in the active region. Always work out $V_{CE}$ afterward; if it comes out below about 0.2 V (or negative), the transistor is saturated and $I_C$ is set by $V_{CC}$ and $R_C$ instead.\n' +
        '* **No base resistor.** The base–emitter junction is a diode. Connected straight to a supply or a logic pin it draws a destructive current, exactly like a diode with no series resistor.\n' +
        '* **Forgetting the 0.7 V at the base.** Below about 0.6 V no base current flows at all, and above it the first 0.7 V of $V_{BB}$ is always dropped across the junction: $I_B = (V_{BB} - 0.7)/R_B$, not $V_{BB}/R_B$.\n' +
        '* **Forgetting which current is biggest.** $I_E$ is the sum of the other two, so it is always the largest — in an NPN it flows *out* of the emitter, the way the arrow points.' },
      { type: 'check', question: { type: 'mcq',
        q: 'A working NPN transistor measures $V_{BE}$ = 0.75 V and $V_{CE}$ = 0.12 V. Which region is it in?',
        choices: ['Saturation', 'Active', 'Cutoff', 'Breakdown'], answer: 0,
        explain: 'The BE junction is conducting, and $V_{CE}$ is below $V_{BE}$, so the collector is *lower* than the base: the CB junction is forward-biased too. Both junctions forward → **saturation**.' } },

      { type: 'text', md:
        '## The transistor as a switch\n\n' +
        'In digital and control circuits a transistor is used only at the two ends: **cutoff** (switch open, load off) and **saturation** (switch closed, load on with only 0.1–0.3 V lost). A logic output or microcontroller pin can switch a relay, motor or bright LED that needs far more current than the pin can give.\n\n' +
        'To be sure the transistor saturates, supply *more* base current than the bare minimum $I_{C(sat)}/\\beta_{min}$ — designers commonly use 2 to 10 times as much (“overdrive”), so that a low-β part or a cold day still switches fully on.' },
      { type: 'example', title: 'Switching a relay from a logic pin',
        problem: 'A 5 V logic output must switch a 12 V relay coil that draws 80 mA. The transistor’s minimum β is 100. Choose $R_B$ for a 2× overdrive.',
        steps: [
          'Collector current when on: $I_{C(sat)}$ = 80 mA.',
          'Minimum base current: $80\\text{ mA}/100$ = 0.8 mA. With 2× overdrive use $I_B$ = 1.6 mA.',
          '$R_B = (5 - 0.7)/1.6\\text{ mA}$ = 2.69 kΩ → choose the standard **2.7 kΩ** (or 2.2 kΩ for extra margin).',
          'Remember the diode across the relay coil (cathode to +12 V): when the transistor switches off, the coil’s stored energy would otherwise produce a voltage spike large enough to break down the transistor (more in [protection and transients](#lesson-protection-transients)).',
        ],
        answer: '$R_B$ ≈ 2.7 kΩ (base current ≈ 1.6 mA).',
        figure: { svg: relaySvg(true), caption: 'The circuit as given: the coil current is known, and $R_B$ has to let enough base current through to keep the transistor saturated.' },
        solved: { svg: relaySvg(),
          caption: 'The circuit of the example. The load goes between the supply and the collector, the emitter goes to ground, and the logic pin only has to supply the small base current. The diode across the coil is reverse-biased while the relay is on; it conducts only for a moment at switch-off, to absorb the coil’s voltage spike.' } },
      { type: 'check', question: { type: 'numeric',
        q: 'A transistor switch must carry 150 mA when on. Its minimum β is 60 and you want 3× overdrive. What base current should you supply (in mA)?',
        answer: 7.5, unit: 'mA', tolerance: 0.02,
        calc: '150e-3/60*3',
        explain: 'The bare minimum is $I_{C(sat)}/\\beta_{min}$ = 150 mA / 60 = 2.5 mA. Three times that is **7.5 mA**. The extra base current is “wasted” on purpose: it guarantees saturation for the weakest transistor of that type.' } },
      { type: 'text', md:
        'You can build and test a switch like this in the [transistor switch lab](#lab-transistor-switch-lab).' },
      { type: 'text', md:
        '## A first look at amplification\n\n' +
        'In the active region, a small *change* in base current causes a β-times bigger change in collector current. Pass that collector current through $R_C$ and the change becomes a large change in voltage. For instance, wiggling $I_B$ by ±10 µA around 40 µA in the example above (β = 150, $R_C$ = 1 kΩ) wiggles $I_C$ by ±1.5 mA and $V_{CE}$ by ±1.5 V. If the base current is itself driven by a small input voltage, the output swing can be many times larger than the input. Biasing the transistor in the middle of the active region, so it can swing both ways, is the subject of [transistor biasing](#lesson-bjt-biasing); the amplifier itself is built in [the common-emitter amplifier](#lesson-common-emitter-amp).' },
      { type: 'figure', svg: ampSvg(), caption: 'The numbers of the paragraph above as waveforms. The collector current is a copy of the base current, 150 times larger. Notice that $V_{CE}$ moves the opposite way: when $I_C$ rises, more of the 12 V is dropped across $R_C$ and less is left across the transistor.' },

      { type: 'text', md:
        '## Ratings\n\n' +
        'Exceed any of these and the transistor may be destroyed: the largest collector–emitter voltage with the base open ($V_{CEO}$), the largest collector current ($I_{C(max)}$) and the power dissipation $P_D = V_{CE} \\times I_C$. A general-purpose 2N3904, for example, is rated about 40 V, 200 mA and 625 mW. A transistor used as a switch dissipates little power in either state — almost no current when off, almost no voltage when on — which is why switching is so efficient.' },
      { type: 'text', md:
        '## Checking a transistor with a meter\n\n' +
        'To an ohmmeter or diode tester, an NPN transistor looks like **two diodes with their anodes joined at the base**; a PNP like two diodes with their cathodes joined at the base. On the diode-test range:\n\n' +
        '* NPN: red lead on the base, black on the emitter, then on the collector — both read about **0.6–0.7 V**. Reverse the leads and both read **OL**.\n' +
        '* PNP: the same with the black lead on the base.\n' +
        '* Collector to emitter must read OL **both** ways.\n' +
        '* The BE reading is usually a few millivolts higher than the BC reading, which helps to tell emitter from collector.\n\n' +
        'A reading near 0 V on any pair means a shorted junction; OL in both directions on BE or BC means an open junction. The same test tells you whether an unknown part is NPN or PNP.' },
      { type: 'figure', svg: twoDiodeSvg(), caption: 'What the meter sees. This picture is only for testing: two separate diodes wired like this would not amplify, because transistor action needs the two junctions to share one thin base.' },
      { type: 'check', question: { type: 'mcq',
        q: 'On diode test, an NPN transistor reads 0.65 V base-to-emitter (red on base) but **OL** base-to-collector with the red lead on the base. What is wrong?',
        choices: ['The collector–base junction is open', 'The base–emitter junction is shorted', 'Nothing — that is normal', 'It is really a PNP transistor'], answer: 0,
        explain: 'A good NPN conducts from base to **both** emitter and collector. OL from base to collector means that junction is **open**. (A PNP would read OL from base to both, with the red lead on the base.)' } },

      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'bjt-switch', height: 400 }, title: 'A transistor switching an LED',
        caption: 'Click the switch: a base current of less than half a milliamp turns on about 12 mA in the collector. Hover over the transistor to see it go from cut off to saturated.' },
      { type: 'keypoints', items: [
        'A BJT is an NPN or PNP sandwich: heavily doped emitter, thin lightly doped base, larger collector.',
        'Active region: BE junction forward-biased (≈0.7 V), CB junction reverse-biased.',
        'Electrons injected by the emitter mostly cross the thin base and are swept into the collector; only a few recombine and form the base current.',
        '$I_E = I_B + I_C$; $\\beta = I_C/I_B$ (50–300, varies a lot); $\\alpha = I_C/I_E$ (just under 1); $\\alpha = \\beta/(\\beta+1)$.',
        'Cutoff: both currents ≈ 0 (open switch). Active: $I_C = \\beta I_B$ (amplifier). Saturation: $V_{CE}$ ≈ 0.2 V and $I_C \\approx V_{CC}/R_C$ (closed switch).',
        'As a switch, overdrive the base so the transistor saturates even with the lowest β.',
        'Meter check: two diode junctions from the base; collector–emitter open both ways.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'Which region of a BJT is the thinnest and most lightly doped?',
        choices: ['The base', 'The emitter', 'The collector', 'All three are the same'], answer: 0,
        explain: 'The **base** is very thin and lightly doped so that most carriers injected by the emitter cross it without recombining.' },
      { type: 'tf', q: 'For normal amplifier operation, both junctions of a BJT are forward-biased.',
        answer: false,
        explain: 'In the **active** region the BE junction is forward-biased and the CB junction is **reverse**-biased. Both forward means saturation.' },
      { type: 'numeric', q: 'A transistor with β = 200 has a base current of 25 µA and is in the active region. What is its collector current?',
        answer: 0.005, unit: 'A', tolerance: 0.02,
        calc: '200*25e-6',
        explain: '$I_C = \\beta I_B = 200 \\times 25\\text{ µA}$ = **5 mA**.' },
      { type: 'numeric', q: 'A transistor has β = 99. What is its α?',
        answer: 0.99, unit: '', tolerance: 0.002,
        calc: '99/(99+1)',
        explain: '$\\alpha = \\beta/(\\beta+1) = 99/100$ = **0.99**.' },
      { type: 'match', q: 'Match each operating region with what you would measure.',
        pairs: [
          ['Cutoff', '$I_C \\approx 0$ and $V_{CE} \\approx V_{CC}$'],
          ['Active', '$I_C = \\beta I_B$ and $V_{CE}$ several volts'],
          ['Saturation', '$V_{CE}$ ≈ 0.2 V and $I_C < \\beta I_B$'],
        ],
        explain: 'Cutoff is an open switch, saturation a closed switch; only in the active region does $I_C$ follow $\\beta I_B$.' },
      { type: 'multi', q: 'A transistor switch is **saturated**. Which statements are true? (Select all that apply.)',
        choices: ['Both junctions are forward-biased', '$I_C$ is set mainly by $V_{CC}$ and $R_C$', '$I_C = \\beta I_B$ exactly', 'The transistor dissipates little power'],
        answer: [0, 1, 3],
        explain: 'In saturation $V_{CE}$ is tiny, so $I_C \\approx V_{CC}/R_C$ and $P = V_{CE}I_C$ is small. Extra base current no longer raises $I_C$, so $I_C$ is **less** than $\\beta I_B$.' },
      { type: 'mcq', q: 'How must a **PNP** transistor be biased for the active region?',
        choices: ['Base about 0.7 V below the emitter; collector the most negative terminal', 'Base about 0.7 V above the emitter; collector the most positive terminal', 'Base and emitter at the same voltage', 'Collector more positive than the emitter'],
        answer: 0,
        explain: 'Everything is reversed compared with an NPN: the BE junction is forward-biased with the base **below** the emitter, and the collector is negative so the CB junction is reverse-biased.' },
      { type: 'order', q: 'Follow an electron through an NPN transistor in the active region. Put the steps in order.',
        items: ['It is injected from the emitter across the forward-biased BE junction', 'It diffuses through the thin base', 'It reaches the CB depletion layer', 'The field sweeps it into the collector'],
        explain: 'Injection, diffusion across the base, arrival at the CB junction, then collection by the field. A few electrons recombine in the base instead — that is the base current.' },
      { type: 'gen', exercise: 'bjt-ic-from-beta' },
      { type: 'gen', exercise: 'bjt-ie-sum' },
    ],
  });
})();
