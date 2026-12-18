/* Lesson: The bipolar junction transistor (Analog → Semiconductor devices). */
(function () {
  'use strict';

  // NPN and PNP symbols with the three terminal currents (conventional direction).
  function symbolsSvg() {
    const t = (x, y, s, col, anchor, size, weight) =>
      '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" style="font:' + (weight || 600) + ' ' + (size || 13) + 'px var(--font-body);fill:' + col + '">' + s + '</text>';
    const L = (x1, y1, x2, y2, col, w) => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" style="stroke:' + (col || 'var(--c-ink)') + ';stroke-width:' + (w || 2.5) + ';stroke-linecap:round"/>';
    const tri = (x, y, ang, col) => {
      const p = (r, a) => (x + r * Math.cos(a)).toFixed(1) + ',' + (y + r * Math.sin(a)).toFixed(1);
      return '<polygon points="' + p(9, ang) + ' ' + p(7, ang + 2.5) + ' ' + p(7, ang - 2.5) + '" style="fill:' + (col || 'var(--c-ink)') + '"/>';
    };
    const sym = (ox, npn) => {
      const bx = ox + 70; // base bar x
      let s = '';
      s += '<circle cx="' + (bx + 18) + '" cy="95" r="38" style="fill:none;stroke:var(--c-line);stroke-width:1.5"/>';
      s += L(ox, 95, bx, 95, 'var(--c-wire)');
      s += L(bx, 72, bx, 118, 'var(--c-ink)', 4);
      s += L(bx, 84, bx + 30, 62) + L(bx + 30, 62, bx + 30, 30, 'var(--c-wire)');
      s += L(bx, 106, bx + 30, 128) + L(bx + 30, 128, bx + 30, 160, 'var(--c-wire)');
      const ang = Math.atan2(22, 30);
      if (npn) s += tri(bx + 24, 123.6, ang);
      else s += tri(bx + 8, 111.9, ang + Math.PI);
      s += t(ox - 4, 90, 'B', 'var(--c-ink)', 'end', 14, 700);
      s += t(bx + 22, 36, 'C', 'var(--c-ink)', 'end', 14, 700);
      s += t(bx + 22, 162, 'E', 'var(--c-ink)', 'end', 14, 700);
      // current arrows
      const a = 'var(--c-analog)';
      const down = npn;
      // IB on the base lead
      s += L(ox + 12, 82, ox + 46, 82, a, 2) + tri(down ? ox + 48 : ox + 10, 82, down ? 0 : Math.PI, a);
      s += t(ox + 29, 74, 'I<tspan dy="3" font-size="10">B</tspan>', a, 'middle', 13);
      // IC on the collector lead
      s += L(bx + 44, 50, bx + 44, 18, a, 2) + tri(bx + 44, down ? 52 : 16, down ? Math.PI / 2 : -Math.PI / 2, a);
      s += t(bx + 52, 30, 'I<tspan dy="3" font-size="10">C</tspan>', a, 'start', 13);
      // IE on the emitter lead
      s += L(bx + 44, 140, bx + 44, 172, a, 2) + tri(bx + 44, down ? 174 : 138, down ? Math.PI / 2 : -Math.PI / 2, a);
      s += t(bx + 52, 182, 'I<tspan dy="3" font-size="10">E</tspan>', a, 'start', 13);
      s += t(bx + 10, 205, npn ? 'NPN — arrow points out' : 'PNP — arrow points in', 'var(--c-ink)', 'middle', 13, 700);
      return s;
    };
    const label = 'role="img" aria-label="Schematic symbols of NPN and PNP transistors with base, collector and emitter currents"';
    return EL.semiKit.figPair(
      '<svg viewBox="0 0 520 215" width="520" ' + label + '>' + sym(40, true) + sym(300, false) + '</svg>',
      '<svg viewBox="0 0 260 430" width="260" ' + label + '>' + sym(50, true) + '<g transform="translate(0,215)">' + sym(50, false) + '</g></svg>'
    );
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
      { type: 'figure', svg: symbolsSvg(), caption: 'Schematic symbols. The arrow is always on the emitter and shows the direction of conventional current through the BE junction: out of an NPN, into a PNP. All three currents reverse for the PNP.' },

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
        answer: '$R_B$ ≈ 2.7 kΩ (base current ≈ 1.6 mA).' },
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
