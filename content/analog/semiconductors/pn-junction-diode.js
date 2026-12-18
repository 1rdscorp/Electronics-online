/* Lesson: The PN junction and the diode (Analog → Semiconductor devices). */
(function () {
  'use strict';

  // Diode symbol and a typical package, colored from the theme variables.
  function diodeSvg() {
    const t = (x, y, s, col, anchor, size, weight) =>
      '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" style="font:' + (weight || 600) + ' ' + (size || 13) + 'px var(--font-body);fill:' + col + '">' + s + '</text>';
    const symbol =
      '<line x1="40" y1="80" x2="130" y2="80" style="stroke:var(--c-wire);stroke-width:2.5"/>' +
      '<polygon points="130,56 130,104 172,80" style="fill:var(--c-ink);stroke:var(--c-ink);stroke-width:2;stroke-linejoin:round"/>' +
      '<line x1="174" y1="54" x2="174" y2="106" style="stroke:var(--c-ink);stroke-width:3.5"/>' +
      '<line x1="174" y1="80" x2="262" y2="80" style="stroke:var(--c-wire);stroke-width:2.5"/>' +
      t(70, 62, 'anode (A)', 'var(--c-pos)') +
      t(232, 62, 'cathode (K)', 'var(--c-electron)') +
      t(70, 104, 'P side', 'var(--c-muted)', 'middle', 12, 500) +
      t(232, 104, 'N side', 'var(--c-muted)', 'middle', 12, 500) +
      '<line x1="96" y1="140" x2="210" y2="140" style="stroke:var(--c-analog);stroke-width:2.5"/>' +
      '<polygon points="210,133 224,140 210,147" style="fill:var(--c-analog)"/>' +
      t(160, 165, 'forward (conventional) current', 'var(--c-analog)', 'middle', 12);
    const pack =
      '<line x1="340" y1="80" x2="400" y2="80" style="stroke:var(--c-metal);stroke-width:4"/>' +
      '<rect x="400" y="58" width="130" height="44" rx="10" style="fill:var(--c-dark-pack, #2b2f36);stroke:var(--c-line);stroke-width:1.5"/>' +
      '<rect x="500" y="58" width="16" height="44" style="fill:#d9dde3"/>' +
      '<line x1="530" y1="80" x2="590" y2="80" style="stroke:var(--c-metal);stroke-width:4"/>' +
      t(465, 130, 'the band marks the cathode', 'var(--c-ink)', 'middle', 12) +
      '<line x1="508" y1="104" x2="508" y2="116" style="stroke:var(--c-muted);stroke-width:1.5"/>' +
      t(360, 62, 'A', 'var(--c-pos)', 'middle', 14, 700) +
      t(572, 62, 'K', 'var(--c-electron)', 'middle', 14, 700);
    const label = 'role="img" aria-label="Diode symbol with anode and cathode, and a diode package with a cathode band"';
    return EL.semiKit.figPair(
      '<svg viewBox="0 0 620 190" width="620" ' + label + '>' + symbol + pack + '</svg>',
      '<svg viewBox="0 0 320 320" width="320" ' + label + '><g transform="translate(18,0)">' + symbol + '</g><g transform="translate(-318,178)">' + pack + '</g></svg>'
    );
  }

  EL.lesson({
    id: 'pn-junction-diode',
    subcategory: 'semiconductors',
    title: 'The PN junction and the diode',
    summary: 'Join P-type to N-type silicon and you get a one-way valve for current. See the depletion region form, bias it both ways and trace its I–V curve.',
    level: 'beginner',
    minutes: 45,
    objectives: [
      'Explain how the depletion region and barrier potential form when P and N material meet',
      'Describe forward and reverse bias and what each does to the depletion region',
      'Sketch and read a diode I–V characteristic: knee, leakage and breakdown',
      'Use the ideal, 0.7 V and bulk-resistance approximations to solve a series diode circuit',
      'Choose a current-limiting resistor for an LED',
      'Read the main diode ratings and test a diode with a multimeter',
    ],
    references: [
      { book: 'grob', where: 'Chapter 27, sections 27-2 The p-n Junction Diode, 27-3 Volt-Ampere Characteristic Curve, 27-4 Diode Approximations, 27-5 Diode Ratings' },
      { book: 'floyd', where: 'Chapter 16, sections 16-2 The Diode and 16-3 Diode Characteristics' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.2.1 How p-n Junction Diodes Work to 4.2.4 Practical Considerations)' },
    ],
    tags: ['diode', 'pn junction', 'depletion region', 'barrier potential', 'forward bias', 'reverse bias', 'LED'],
    blocks: [
      { type: 'text', md:
        'A resistor treats current the same in both directions. A **diode** does not: it lets current through easily one way and almost blocks it the other way, like a check valve in a water pipe. That single property is behind battery chargers, radio detectors, logic circuits and every line-powered power supply.\n\n' +
        'A diode is nothing more than one crystal of silicon that is P-type on one side and N-type on the other. All of its behavior comes from what happens at the boundary — the **PN junction**.' },

      { type: 'text', md:
        '## How the junction forms\n\n' +
        'Imagine the P and N regions meeting for the first time. The N side is crowded with free electrons; the P side is crowded with holes. Carriers spread from where they are crowded — **diffusion** — so electrons wander into the P side and holes into the N side. Near the boundary they meet and **recombine**, canceling each other.\n\n' +
        'Each electron that leaves the N side leaves behind a donor ion that is no longer balanced: a fixed **positive** charge. Each hole that leaves the P side leaves an unbalanced acceptor ion: a fixed **negative** charge. So a thin slice on each side of the boundary ends up with no free carriers at all, only fixed ions. This slice is the [[depletion region]].\n\n' +
        'The two layers of ions set up an electric field pointing from the N side to the P side. That field pushes back on any more electrons trying to cross into the P side (and holes trying to cross into the N side). Very quickly the push-back balances the diffusion and the junction reaches equilibrium. The field is equivalent to a small built-in voltage called the [[barrier potential]]: carriers must be given about this much energy to get over the “hill”.' },
      { type: 'sim', id: 'pn-junction', params: { bias: 0 }, title: 'Inside a PN junction',
        caption: 'Press **Restart** (the circular arrow) to watch the junction form: carriers diffuse across and recombine (flashes), leaving bare ions behind, − on the P side and + on the N side. The curve underneath shows the potential hill growing. Then try the Forward and Reverse presets: check which battery terminal faces the P side each time, and watch the depletion width and barrier height change.' },
      { type: 'formula', tex: 'V_B \\approx 0.7\\text{ V (silicon)} \\quad V_B \\approx 0.3\\text{ V (germanium)}', caption: 'Typical barrier potentials at 25 °C. They fall by roughly 2 mV for every °C of warming.',
        where: [['V_B', 'barrier potential across the depletion region, V']] },
      { type: 'callout', kind: 'note', title: 'You cannot measure it with a voltmeter', md:
        'Connect a meter across an unbiased diode and it reads 0 V. The barrier is real, but the contacts where the meter leads touch the silicon have their own built-in voltages that exactly cancel it. The barrier shows up only indirectly — as the voltage you must apply before much current flows.' },

      { type: 'text', md:
        '## Forward and reverse bias\n\n' +
        '**Forward bias**: connect the positive terminal to the P side (the **anode**) and the negative terminal to the N side (the **cathode**). The applied voltage opposes the built-in field, so the hill gets lower and the depletion region narrower. Below about 0.5 V almost nothing happens. As the applied voltage approaches the barrier potential, majority carriers pour across in huge numbers: electrons from the N side, holes from the P side. The current rises very steeply, so a forward-biased diode **must have something in series to limit the current**, usually a resistor.\n\n' +
        '**Reverse bias**: connect the positive terminal to the cathode. Now the applied voltage *adds* to the built-in field. The battery pulls the majority carriers away from the junction, the depletion region widens and the hill gets higher. No majority carriers can cross. The only current is a tiny [[leakage current]] carried by the few minority carriers that are swept across by the field — nanoamps for a small silicon diode at room temperature, roughly doubling for every 10 °C rise.' },
      { type: 'figure', svg: diodeSvg(), caption: 'The diode symbol points in the direction of conventional forward current: from anode (P) to cathode (N). On the component, a painted band marks the cathode.' },
      { type: 'check', question: { type: 'mcq',
        q: 'A diode is **reverse-biased**. What happens to the depletion region?',
        choices: ['It widens', 'It narrows', 'It disappears', 'It stays exactly the same'], answer: 0,
        explain: 'The applied voltage adds to the barrier and pulls majority carriers away from the junction, uncovering more ions. The depletion region gets **wider** and only a tiny leakage current flows.' } },

      { type: 'text', md:
        '## The I–V characteristic\n\n' +
        'The best summary of a diode is a graph of current against the voltage across it. Use the curve tracer below: set a supply voltage, and the circuit measures the diode voltage and current and plots a point. Step the supply up from 0 V in small amounts, then try negative values.' },
      { type: 'sim', id: 'diode-iv-tracer', params: { type: 'si', R: 1000 }, title: 'Trace the curve yourself',
        caption: 'Silicon, germanium, a red LED and a 5.1 V Zener are available. Notice the break marks on the voltage axis: the forward half spans about a volt, the reverse half 10 V. The current scale is the same on both sides, which is why the reverse leakage of a silicon diode looks like exactly zero. The [diode I–V lab](#lab-diode-iv-lab) takes you through the same bench step by step.' },
      { type: 'text', md:
        'Three regions stand out:\n\n' +
        '* **Forward, below the knee.** Until about 0.6 V (silicon) the current is tiny. Around the [[knee voltage]] it suddenly takes off, and above it the voltage hardly changes however much current flows — about 0.6–0.8 V for silicon, 0.2–0.3 V for germanium.\n' +
        '* **Reverse, before breakdown.** Only the leakage current flows — microamps at most. The diode behaves almost like an open switch.\n' +
        '* **Breakdown.** At the [[breakdown voltage]] the field in the depletion region is strong enough for carriers to knock more electrons out of bonds, which knock out more (an avalanche). The reverse current shoots up. An ordinary rectifier diode is usually destroyed by the heat; a **Zener diode** is built to work here safely, and its nearly constant breakdown voltage makes it a simple voltage reference (see [Zener, LED and special-purpose diodes](#lesson-special-diodes)).' },
      { type: 'reveal', title: 'Dig deeper: the diode equation', md:
        'The forward curve follows an exponential law (the Shockley equation):\n\n' +
        '$$I_D = I_S \\left( e^{V_D / (n V_T)} - 1 \\right)$$\n\n' +
        'Here $I_S$ is the reverse saturation current (around 10⁻¹² A or less for a small silicon diode), $V_T = kT/q$ ≈ 25.9 mV at room temperature, and $n$ is between 1 and 2. Because of the exponential, every extra ~60 mV across a silicon junction multiplies the current by about ten. That is why the curve looks like a knee: going from 1 mA to 10 mA to 100 mA only moves the voltage from about 0.62 V to 0.68 V to 0.74 V. In reverse, the exponential term vanishes and $I_D \\approx -I_S$: the tiny leakage current.' },

      { type: 'text', md:
        '## Approximations: how much detail do you need?\n\n' +
        'You rarely need the exact curve. Engineers pick the simplest model that gives a good enough answer:' },
      { type: 'table', caption: 'Three diode models. Most hand calculations use the second one.',
        head: ['Model', 'Forward biased', 'Reverse biased', 'Good for'],
        rows: [
          ['1st — ideal', 'a closed switch: 0 V drop', 'an open switch: 0 A', 'quick checks; supplies much bigger than 0.7 V'],
          ['2nd — constant drop', 'a 0.7 V battery (0.3 V for Ge) in series with a closed switch', 'open switch', 'most circuit calculations'],
          ['3rd — with bulk resistance', '0.7 V plus a small resistance $r_B$ (a few ohms or less)', 'open switch (or a very high resistance)', 'large currents, low-voltage circuits'],
        ] },
      { type: 'formula', tex: 'I_D = \\frac{V_S - V_K}{R}', caption: 'Diode in series with a resistor (2nd approximation; use $V_K = 0$ for an ideal diode).',
        where: [['I_D', 'diode (and loop) current, A'], ['V_S', 'supply voltage, V'], ['V_K', 'diode drop: 0.7 V silicon, 0.3 V germanium, ≈2 V red LED'], ['R', 'series resistance, Ω']] },
      { type: 'formula', tex: 'V_D = V_K + I_D \\, r_B', caption: '3rd approximation: the drop grows a little with current.',
        where: [['V_D', 'voltage across the diode, V'], ['r_B', 'bulk resistance of the P and N material, Ω']] },
      { type: 'example', title: 'Does the 0.7 V matter?',
        problem: 'A silicon diode is in series with a resistor across a DC supply. Find the current with the ideal and with the 0.7 V model for (a) 12 V and 2.2 kΩ, (b) 1.5 V and 100 Ω.',
        steps: [
          '(a) Ideal: $I = 12 / 2200$ = 5.45 mA. 0.7 V model: $I = (12 - 0.7) / 2200$ = **5.14 mA**. The ideal answer is only about 6 % too high.',
          '(b) Ideal: $I = 1.5 / 100$ = 15 mA. 0.7 V model: $I = (1.5 - 0.7) / 100$ = **8 mA**. Now the ideal model is almost 90 % too high!',
          'Rule of thumb: when the supply is more than about ten times the diode drop, the ideal model is fine. With low supplies, always include the 0.7 V.',
          'Check the result is sensible: the diode drop must be smaller than the supply, and the current must flow from anode to cathode. If the supply were reversed, $I \\approx 0$.',
        ],
        answer: '(a) 5.14 mA (ideal: 5.45 mA). (b) 8 mA (ideal: 15 mA).' },
      { type: 'check', question: { type: 'mcq',
        q: 'The same silicon diode and a 1 kΩ resistor are in series across 9 V, but the diode is now **reverse-biased**. About what voltage appears across the diode?',
        choices: ['0 V', '0.7 V', '8.3 V', 'About 9 V'], answer: 3, fixedOrder: true,
        explain: 'A reverse-biased diode passes almost no current, so the resistor drops almost nothing ($V = IR \\approx 0$) and by Kirchhoff’s voltage law the diode has to take the **whole supply, about 9 V**. The 0.7 V figure belongs only to a diode that is forward-biased and conducting. This is why a diode’s reverse-voltage rating matters.' } },

      { type: 'text', md:
        '## LEDs: diodes that glow\n\n' +
        'In a silicon diode, the energy released when electrons recombine with holes becomes heat. In compounds such as gallium arsenide phosphide or indium gallium nitride, much of it comes out as light — a [[light-emitting diode]]. The color depends on the material, and so does the forward voltage: roughly 1.8–2.2 V for red, orange and yellow, 2–3.5 V for green and about 3 V or more for blue and white. A typical indicator LED is happy with 5–20 mA and can withstand only about 5 V in reverse. (LED types, colors and Zener circuits get a lesson of their own: [Zener, LED and special-purpose diodes](#lesson-special-diodes).)\n\n' +
        'Like any diode, an LED connected straight across a supply will draw far too much current. Always add a series resistor:' },
      { type: 'formula', tex: 'R = \\frac{V_S - V_F}{I_F}', caption: 'Current-limiting resistor for an LED.',
        where: [['R', 'series resistor, Ω (pick the next larger standard value)'], ['V_S', 'supply voltage, V'], ['V_F', 'LED forward voltage at the chosen current, V'], ['I_F', 'wanted LED current, A']] },
      { type: 'example', title: 'An indicator LED on a 5 V rail',
        problem: 'A red LED with $V_F$ = 2.0 V should run at about 15 mA from 5 V. Choose the resistor and find the power it dissipates.',
        steps: [
          'Voltage left for the resistor: 5 − 2.0 = 3.0 V.',
          '$R = 3.0 / 0.015$ = 200 Ω. The nearest E12 value above is **220 Ω**.',
          'Actual current: $I = 3.0 / 220$ = 13.6 mA — close enough, and slightly on the safe side.',
          'Resistor power: $P = I^2 R = (0.0136)^2 × 220$ ≈ 41 mW, so a ¼ W resistor is plenty.',
        ],
        answer: '220 Ω, giving 13.6 mA and about 41 mW in the resistor.' },
      { type: 'keys', calc: '(5-2)/15e-3', unit: 'Ω', title: 'On the calculator: $R = (V_S - V_F)/I_F$',
        caption: 'The parentheses make the calculator subtract before it divides. Without them it works out 5 − (2 ÷ 0.015), which is not a resistance at all.' },
      { type: 'check', question: { type: 'numeric',
        q: 'A green LED with $V_F$ = 2.2 V must run at 10 mA from a 9 V battery. What series resistance is needed (before rounding to a standard value)?',
        answer: 680, unit: 'Ω', tolerance: 0.02,
        calc: '(9-2.2)/10e-3',
        explain: '$R = (9 - 2.2) / 0.010 = 6.8 / 0.010$ = **680 Ω** — which happens to be a standard E12 value.' } },

      { type: 'text', md:
        '## Ratings\n\n' +
        'Datasheets list the limits that must not be exceeded. The important ones are:\n\n' +
        '* **Maximum forward current** ($I_F$ or $I_O$ for average rectified current) — e.g. 1 A for the common 1N4001–1N4007 family, about 0.2 A for a small-signal 1N4148.\n' +
        '* **Peak reverse voltage** — written $V_{RRM}$, PRV or [[peak inverse voltage|PIV]]: the largest reverse voltage before breakdown risk. The 1N4001 is rated 50 V and the 1N4007 1000 V; otherwise they are the same.\n' +
        '* **Surge current** ($I_{FSM}$) — a large but very short current the diode can survive, for example when a power supply first charges its capacitor.\n' +
        '* **Power dissipation** — roughly $P = V_F \\times I_F$; for 1 A at 0.9 V that is almost 1 W of heat.\n' +
        '* **Reverse leakage current** ($I_R$) at a stated voltage and temperature.\n\n' +
        'Leave a safety margin — 20 % or more on current and voltage is common practice.' },

      { type: 'text', md:
        '## Testing a diode with a multimeter\n\n' +
        'Most digital [multimeters](#lesson-multimeters) have a **diode test** position (a diode symbol on the dial). It pushes a small current from the red lead to the black lead and displays the voltage across the part:\n\n' +
        '* Red on the anode, black on the cathode: a good silicon diode reads about **0.5–0.7 V** (germanium about 0.2–0.3 V; an LED around 1.6–3 V and may glow faintly).\n' +
        '* Leads reversed: the display shows **OL** (over-range), because almost no current can flow.\n' +
        '* **Shorted** diode: close to 0 V in both directions. **Open** diode: OL in both directions.\n\n' +
        'On an analog ohmmeter or a resistance range the idea is the same: low resistance one way, very high the other way. The exact ohms reading means little because the diode is non-linear. Test diodes out of circuit, or at least with the power off, so other parts do not confuse the result.' },
      { type: 'check', question: { type: 'mcq',
        q: 'On diode test, a diode shows **OL** with the leads either way around. What is wrong?',
        choices: ['The diode is open', 'The diode is shorted', 'Nothing — that is normal', 'It is a germanium diode'], answer: 0,
        explain: 'A good diode conducts in one direction (≈0.6 V reading). OL in both directions means no current can flow at all — the diode is **open**. A shorted diode would read near 0 V both ways.' } },

      { type: 'callout', kind: 'warning', title: 'Common mistakes', md:
        '* **No series resistor.** Above the knee the current is set by the rest of the circuit, not by the diode. Straight across a supply, a diode or LED draws whatever the supply can give and burns out.\n' +
        '* **Expecting 0.7 V across a blocking diode.** 0.7 V is the drop of a *conducting* silicon diode. Reverse-biased, it takes whatever voltage the circuit puts across it — often the whole supply.\n' +
        '* **Leaving out the 0.7 V when the supply is small.** With a 12 V supply the error is a few percent; with 1.5 V it nearly doubles the answer.\n' +
        '* **Reading the symbol backward.** The arrowhead points the way conventional current flows, from anode to cathode; the bar, like the band on the package, is the cathode.' },
      { type: 'text', md:
        'The next lesson puts the one-way property to work: [rectifiers and power supplies](#lesson-rectifiers) turn AC into DC with one, two or four diodes.' },

      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'led-resistor', height: 380 }, title: 'An LED and its series resistor',
        caption: 'The resistor sets the LED current. Make it smaller and the current rises until the builder warns that the LED is over its limit; turn the LED around and no current flows at all.' },
      { type: 'keypoints', items: [
        'At a PN junction, diffusion and recombination leave a **depletion region** of fixed ions with no free carriers; its field is the **barrier potential** (≈0.7 V Si, ≈0.3 V Ge).',
        '**Forward bias** (+ to anode/P) lowers the barrier and narrows the depletion region; current rises steeply above the knee and must be limited by a resistor.',
        '**Reverse bias** widens the depletion region; only a tiny minority-carrier leakage current flows until **breakdown**.',
        'Models: ideal (switch), 2nd (0.7 V drop), 3rd (0.7 V + $r_B$). For a series circuit, $I = (V_S - V_K)/R$.',
        'LEDs have larger forward voltages (≈2 V red, ≈3 V blue/white); size the resistor with $R = (V_S - V_F)/I_F$.',
        'Key ratings: maximum forward current, peak reverse voltage (PIV), surge current, power.',
        'Diode test: ≈0.6 V one way and OL the other is good; 0 V both ways is shorted; OL both ways is open.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'What is the approximate barrier potential of a **silicon** PN junction at room temperature?',
        choices: ['0.3 V', '0.7 V', '1.4 V', '5.1 V'], answer: 1, fixedOrder: true,
        explain: 'Silicon: about **0.7 V**. Germanium is about 0.3 V; 1.4 V is two silicon diodes in series.' },
      { type: 'order', q: 'Put the steps of junction formation in order.',
        items: ['Electrons and holes diffuse across the boundary', 'They recombine near the junction', 'Uncovered fixed ions are left on both sides', 'The ions’ field stops further diffusion: equilibrium'],
        explain: 'Diffusion comes first; recombination removes the carriers; the uncovered ions form the depletion region, and their field builds up until it balances diffusion.' },
      { type: 'tf', q: 'Forward bias makes the depletion region narrower.',
        answer: true,
        explain: 'The applied voltage opposes the built-in field, pushing majority carriers toward the junction, so the depletion region shrinks and the barrier is lowered.' },
      { type: 'numeric', q: 'A silicon diode and a 1 kΩ resistor are in series across 9 V, with the diode forward-biased. Using the 0.7 V model, what current flows?',
        answer: 0.0083, unit: 'A', tolerance: 0.02,
        calc: '(9-0.7)/1e3',
        explain: '$I = (9 - 0.7)/1000$ = **8.3 mA**.' },
      { type: 'multi', q: 'Which of these statements about a **reverse-biased** silicon diode (below breakdown) are true? (Select all that apply.)',
        choices: ['Only a very small leakage current flows', 'The leakage is carried by minority carriers', 'The leakage current increases with temperature', 'The diode drops about 0.7 V'],
        answer: [0, 1, 2],
        explain: 'Reverse current is a tiny minority-carrier leakage that grows with temperature. The 0.7 V drop applies only when the diode is forward-biased and conducting.' },
      { type: 'match', q: 'Match each device with its typical forward voltage when conducting.',
        pairs: [['Germanium diode', '≈ 0.3 V'], ['Silicon diode', '≈ 0.7 V'], ['Red LED', '≈ 2 V'], ['Blue LED', '≈ 3.2 V']],
        explain: 'The forward voltage grows with the energy needed to cross the junction: germanium is lowest, then silicon; LEDs need more, and blue (higher-energy light) needs most.' },
      { type: 'numeric', q: 'A white LED ($V_F$ = 3.2 V) should run at 20 mA from a 12 V supply. What series resistance is needed?',
        answer: 440, unit: 'Ω', tolerance: 0.02,
        calc: '(12-3.2)/20e-3',
        explain: '$R = (12 - 3.2)/0.020 = 8.8/0.020$ = **440 Ω**. In practice you would choose 470 Ω, giving about 18.7 mA.' },
      { type: 'mcq', q: 'A diode reads about 0 V in **both** directions on a meter’s diode-test range. The diode is…',
        choices: ['shorted', 'open', 'good', 'a Zener'], answer: 0,
        explain: 'A good diode reads ≈0.6 V one way and OL the other. A reading near zero both ways means the junction has failed **short**.' },
      { type: 'gen', exercise: 'diode-series-current' },
      { type: 'gen', exercise: 'led-resistor' },
    ],
  });
})();
