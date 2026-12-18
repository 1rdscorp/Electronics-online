/* Lesson: Common-collector and common-base amplifiers (Stage 2, transistor amplifiers). */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.ampKit;
  const F = A.svg;

  /* -------------------------------------------------------------- figures */
  function followerSvg() {
    let b = '';
    const yR = 30, yG = 222, yB = 104, xb = 140;
    const q = F.bjt(214, yB, 18);
    const xc = q.c[0];
    const yE = 150;
    b += F.wire([[xb, yR], [xc, yR]]) + F.dot(xb, yR) + F.dot(xc, yR);
    b += F.t(xb - 10, yR + 4, '+V_{CC}', { anchor: 'end', color: 'var(--c-pos)' });
    b += F.wire([[40, yG], [370, yG]]) + F.gnd(206, yG);
    b += F.wire([[40, yB], [40, 150]]) + F.src(40, 164, 14) + F.wire([[40, 178], [40, yG]]);
    b += F.t(18, 168, 'v_{in}', { anchor: 'end' });
    b += F.wire([[40, yB], [78, yB]]) + F.cap(78, yB, 98, yB) + F.wire([[98, yB], [xb, yB]]) + F.t(88, yB - 18, 'C_1');
    b += F.res(xb, yR, xb, yB) + F.res(xb, yB, xb, yG) + F.dot(xb, yB) + F.dot(xb, yG);
    b += F.t(xb - 12, (yR + yB) / 2 + 4, 'R_1', { anchor: 'end' }) + F.t(xb - 12, (yB + yG) / 2 + 4, 'R_2', { anchor: 'end' });
    b += F.wire([[xb, yB], q.b]) + q.s;
    // collector straight to the rail (AC ground)
    b += F.wire([[xc, yR], q.c], F.accent, 2.4);
    b += F.t(xc + 10, 58, 'collector to V_{CC}:', { anchor: 'start', size: 11, color: F.accent, weight: 500 }) + F.t(xc + 10, 72, 'AC ground', { anchor: 'start', size: 11, color: F.accent, weight: 500 });
    // emitter output
    b += F.wire([q.e, [xc, yE]]) + F.dot(xc, yE) + F.res(xc, yE, xc, yG) + F.dot(xc, yG);
    b += F.t(xc - 12, (yE + yG) / 2 + 8, 'R_E', { anchor: 'end' });
    b += F.wire([[xc, yE], [284, yE]]) + F.cap(284, yE, 304, yE) + F.wire([[304, yE], [340, yE]]) + F.dot(340, yE) + F.t(294, yE - 18, 'C_2');
    b += F.res(340, yE, 340, yG) + F.dot(340, yG) + F.t(352, (yE + yG) / 2 + 4, 'R_L', { anchor: 'start' });
    b += F.t(340, yE - 18, 'v_{out}', { anchor: 'middle' });
    return F.svg(400, 244, b, 'Emitter follower: the base is biased by R1 and R2 and driven through C1; the collector goes straight to the supply; the output is taken from the emitter, across RE, through C2 to the load RL.');
  }

  function darlingtonSvg() {
    let b = '';
    const q1 = F.bjt(120, 86, 17);
    const q2 = F.bjt(196, 150, 19);
    b += q1.s + q2.s;
    b += F.wire([[40, 86], q1.b]) + F.t(36, 90, 'B', { anchor: 'end', size: 14 });
    b += F.wire([q1.c, [q1.c[0], 30], [q2.c[0], 30], q2.c]) + F.dot(q1.c[0], 30);
    b += F.wire([[q2.c[0], 30], [q2.c[0], 20]]) + F.t(q2.c[0] + 10, 24, 'C', { anchor: 'start', size: 14 });
    b += F.wire([q1.e, [q1.e[0], 150], q2.b]);
    b += F.wire([q2.e, [q2.e[0], 212]]) + F.t(q2.e[0] + 10, 210, 'E', { anchor: 'start', size: 14 });
    b += F.t(q1.e[0] - 30, 74, 'Q_1', { anchor: 'end', size: 12 }) + F.t(q2.c[0] + 26, 146, 'Q_2', { anchor: 'start', size: 12 });
    b += F.t(q1.e[0] - 6, 134, 'i_{E1} = i_{B2}', { anchor: 'end', size: 11, color: F.analog });
    b += '<rect x="76" y="40" width="168" height="152" rx="10" style="fill:none;stroke:var(--c-line);stroke-width:1.5;stroke-dasharray:5 4"/>';
    b += F.t(300, 92, 'β_{D} ≈ β_{1} β_{2}', { anchor: 'start', size: 14, color: F.accent });
    b += F.t(300, 116, 'V_{BE} ≈ 2 × 0.7 V', { anchor: 'start', size: 13 });
    b += F.t(300, 138, '= 1.4 V', { anchor: 'start', size: 13 });
    return F.svg(440, 226, b, 'Darlington pair: the emitter of Q1 drives the base of Q2 and both collectors are joined, so the pair acts as one transistor with base B, collector C and emitter E. Its current gain is about beta one times beta two and its base-emitter voltage about 1.4 volts.');
  }

  function cbSvg() {
    let b = '';
    const yR = 30, yG = 214;
    // transistor on its side: emitter left, collector right, base down
    const x = 200, y = 92, r = 18;
    b += '<g transform="rotate(90 ' + x + ' ' + y + ')">' + F.bjt(x, y, r, { mirror: true }).s + '</g>';
    const cx = 0.42 * r;
    const yL = y - cx;
    const pe = [x - r - 8, yL], pc = [x + r + 8, yL], pb = [x, y + r + 8];
    // input side
    b += F.wire([[40, yL], [40, 140]]) + F.src(40, 154, 14) + F.wire([[40, 168], [40, yG]]) + F.t(18, 158, 'v_{in}', { anchor: 'end' });
    b += F.wire([[40, yL], [76, yL]]) + F.cap(76, yL, 96, yL) + F.wire([[96, yL], pe]) + F.t(86, yL - 18, 'C_1');
    b += F.dot(130, yL) + F.res(130, yL, 130, yG) + F.dot(130, yG) + F.t(118, 150, 'R_E', { anchor: 'end' });
    // base to AC ground through C_B
    b += F.wire([pb, [x, 150]], F.accent, 2.4) + F.cap(x, 150, x, 172, { color: F.accent }) + F.wire([[x, 172], [x, yG]], F.accent, 2.4) + F.dot(x, yG);
    b += F.t(x + 14, 165, 'C_B', { anchor: 'start' }) + F.t(x + 14, 182, 'base: AC ground', { anchor: 'start', size: 11, color: F.accent, weight: 500 });
    // collector side
    b += F.wire([pc, [300, yL]]) + F.dot(262, yL) + F.res(262, yR, 262, yL) + F.t(274, 54, 'R_C', { anchor: 'start' });
    b += F.wire([[240, yR], [262, yR]]) + F.t(236, yR + 4, '+V_{CC}', { anchor: 'end', color: 'var(--c-pos)' });
    b += F.cap(300, yL, 320, yL) + F.wire([[320, yL], [356, yL]]) + F.dot(356, yL) + F.t(310, yL - 18, 'C_2');
    b += F.res(356, yL, 356, yG) + F.dot(356, yG) + F.t(368, 150, 'R_L', { anchor: 'start' }) + F.t(356, yL - 18, 'v_{out}', { anchor: 'start', size: 13 });
    b += F.wire([[40, yG], [356, yG]]);
    b += F.t(x - r - 3, yL - 9, 'E', { anchor: 'end', size: 12, color: F.muted, weight: 600 }) + F.t(x + r + 3, yL - 9, 'C', { anchor: 'start', size: 12, color: F.muted, weight: 600 });
    return F.svg(410, 236, b, 'Common-base amplifier: the signal enters the emitter through C1, with RE to ground; the base is held at AC ground by CB; the output is taken from the collector, with RC to the supply, through C2 to the load RL.');
  }

  /* -------------------------------------------------------------- lesson */
  EL.lesson({
    id: 'emitter-follower',
    subcategory: 'amplifiers',
    title: 'Common-collector and common-base amplifiers',
    summary: 'The two other ways to wire a transistor amplifier: the emitter follower, a unity-gain buffer with high input and low output impedance (and its Darlington cousin), and the common-base stage with its very low input impedance.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain why an emitter follower has a voltage gain just under 1, a high input impedance and a low output impedance',
      'Calculate the gain, input impedance, output impedance and current gain of an emitter follower and use it as a buffer',
      'Find the current gain and base-emitter voltage of a Darlington pair',
      'Analyze a common-base stage and compare the CE, CC and CB configurations',
    ],
    references: [
      { book: 'grob', where: 'Chapter 29, sections 29-6 Common-Collector Amplifier, 29-7 AC Analysis of an Emitter Follower, 29-8 Emitter Follower Applications, 29-9 Common-Base Amplifier and 29-10 AC Analysis of a Common-Base Amplifier' },
      { book: 'floyd', where: 'Chapter 17, section 17-2 BJT Class A Amplifiers (the common-collector amplifier)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.2 Bipolar Transistors: the emitter follower and the Darlington pair)' },
    ],
    tags: ['emitter follower', 'common collector', 'buffer', 'darlington', 'common base', 'output impedance', 'current gain'],
    blocks: [
      {
        type: 'text',
        md:
          'The [[common-emitter amplifier|common-emitter stage]] of ' + A.lessonLink('common-emitter-amp', 'the previous lesson') + ' has plenty of voltage gain, but look at its output: the signal comes from the collector, through $R_C$ — a few kilohms. Connect an 8 Ω loudspeaker or a 100 Ω cable and $r_c = R_C \\parallel R_L$ collapses, taking the gain with it. The stage cannot *drive* a heavy load.\n\n' +
          'What is needed is a circuit that leaves the voltage alone but can supply current: high impedance at the input (so it does not load the stage before it) and low impedance at the output (so the load does not drag it down). Wiring the same transistor a different way gives exactly that.',
      },
      { type: 'text', md: '## The emitter follower' },
      { type: 'figure', svg: followerSvg(), caption: 'A common-collector amplifier, better known as an emitter follower. The output is taken from the emitter; the collector is tied straight to the supply, which is AC ground.' },
      {
        type: 'text',
        md:
          'In the [[emitter follower]] the collector goes straight to $V_{CC}$ and the output is taken from the **emitter**. Because the supply is an AC ground, the *collector* is the terminal common to input and output — hence its formal name, the **common-collector** amplifier.\n\n' +
          'Its behavior follows from one fact: a conducting base–emitter junction holds the emitter about 0.7 V below the base. Raise the base by 1 V and the emitter rises by (almost exactly) 1 V. The emitter *follows* the base — same size, same phase. The signal is not amplified in voltage at all; the gain is a little under 1.',
      },
      {
        type: 'formula',
        tex: "A_v = \\frac{r_e}{r'_e + r_e} \\approx 1 \\qquad r_e = R_E \\parallel R_L",
        caption: 'Voltage gain of an emitter follower',
        where: [
          ['A_v', 'voltage gain: slightly less than 1, no phase inversion'],
          ['r_e', 'AC emitter resistance of the circuit: $R_E$ in parallel with the load (Ω)'],
          ["r'_e", 'the junction’s own AC resistance, 25 mV / $I_E$ (Ω)'],
        ],
      },
      {
        type: 'text',
        md:
          'So what is it good for? Its **impedances**. Looking into the base, the whole emitter resistance appears β times larger, because the base supplies only $1/\\beta$ of the emitter current. Looking back into the emitter from the load, everything on the base side appears β times *smaller*, for the same reason in reverse:',
      },
      {
        type: 'formula',
        tex: "Z_{in(base)} = \\beta\\,(r'_e + r_e) \\qquad Z_{out} = R_E \\parallel \\left(r'_e + \\frac{R_s \\parallel R_1 \\parallel R_2}{\\beta}\\right)",
        caption: 'Input and output impedance of an emitter follower',
        where: [
          ['Z_{in(base)}', 'resistance looking into the base; the stage’s input impedance is $R_1 \\parallel R_2 \\parallel Z_{in(base)}$ (Ω)'],
          ['Z_{out}', 'output impedance seen by the load, looking back into the emitter (Ω)'],
          ['R_s', 'resistance of the source driving the base (Ω)'],
        ],
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Impedance transformation by β',
        md: 'The emitter follower is an **impedance converter**: resistance in the emitter looks β times larger from the base; resistance on the base side looks β times smaller from the emitter. A gain of 1 in voltage but β in current — that is why it can take a signal from a high-impedance source and deliver it to a low-impedance load. Op-amps do the same job as a [[voltage follower]]; the emitter follower is the one-transistor version.',
      },
      {
        type: 'example',
        title: 'An emitter follower driving 470 Ω',
        problem: 'An emitter follower has $V_{CC}$ = 12 V, $R_1$ = 10 kΩ, $R_2$ = 12 kΩ, $R_E$ = 1 kΩ, β = 100 and a 470 Ω load. A source with $R_s$ = 600 Ω puts a 1 V peak signal on its base. Find $I_E$, $A_v$, $Z_{in}$, $Z_{out}$ and the current gain, and check that the output is not clipped.',
        steps: [
          'DC: $V_B = 12 \\times \\frac{12}{10 + 12} = 6.55$ V, so $V_E = 5.85$ V and $I_E = 5.85\\text{ V}/1\\text{ kΩ} = 5.85$ mA. The emitter sits near half the supply — room to swing both ways.',
          "$r'_e = 25\\text{ mV}/5.85\\text{ mA} = 4.3$ Ω; $r_e = 1\\text{ k} \\parallel 470 = 320$ Ω.",
          '$A_v = 320/(4.3 + 320) = 0.987$: the output is 0.987 × 1 V ≈ 0.99 V peak, in phase.',
          '$Z_{in(base)} = 100 \\times 324 = 32.4$ kΩ, but $R_1 \\parallel R_2$ = 5.45 kΩ is in parallel: $Z_{in}$ = 4.67 kΩ. (The bias resistors, not the transistor, limit it.)',
          '$Z_{out}$: $R_s \\parallel R_1 \\parallel R_2 = 600 \\parallel 5450 = 540$ Ω; divided by β, 5.4 Ω; plus $r\'_e$ gives 9.7 Ω; in parallel with $R_E$, still about **9.6 Ω**.',
          'Current gain: $i_{out} = 0.987/470 = 2.10$ mA peak, $i_{in} = 1/4670 = 0.214$ mA peak, so $A_i \\approx 9.8$ — and the power gain is about the same.',
          'Room to swing: on the way down the transistor can only reduce its current to zero, and then $R_E$ alone pulls the load down. The output can therefore fall by at most $I_E r_e = 5.85\\text{ mA} \\times 320\\text{ Ω} \\approx 1.9$ V. A 0.99 V peak fits easily; a 2 V peak would have its negative half clipped.',
        ],
        answer: '$I_E$ ≈ 5.85 mA, $A_v$ ≈ 0.99, $Z_{in}$ ≈ 4.7 kΩ, $Z_{out}$ ≈ 9.6 Ω, $A_i$ ≈ 9.8; the 0.99 V peak output is well inside the 1.9 V limit',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: "An emitter follower runs at $I_E$ = 2.5 mA with $R_E$ = 2.2 kΩ and drives a 220 Ω load. What is its voltage gain? (three significant figures)",
          answer: 0.952,
          calc: [{ expr: '25e-3/2.5e-3', label: "$r'_e$", store: 'A' }, { expr: 'par(2.2e3,220)', label: '$r_e$ = 2.2 kΩ ∥ 220 Ω' }, { expr: 'Ans/(A+Ans)', label: '$A_v$' }],
          tolerance: 0.004,
          explain: "$r'_e = 25/2.5 = 10$ Ω; $r_e = 2200 \\parallel 220 = 200$ Ω; $A_v = 200/(10 + 200) = 0.952$.",
        },
      },
      { type: 'text', md: '## Buffers' },
      {
        type: 'text',
        md:
          'Put an emitter follower between a common-emitter stage and a heavy load and each part does what it is good at. The CE stage provides voltage gain and sees the follower’s *high* input impedance as its load, so its gain hardly drops. The follower provides current and presents a *low* output impedance to the load. A stage used this way is called a **buffer**.\n\n' +
          'Emitter followers turn up wherever a signal must be passed on without being loaded: output stages of audio amplifiers (as complementary pairs — see ' + A.lessonLink('power-amplifiers', 'power amplifiers') + '), the outputs of voltage regulators, and drivers for cables and LEDs.',
      },
      {
        type: 'sim',
        id: 'amp-configurations',
        params: { config: 'cc', RL: 100 },
        caption: 'Here the load is only 100 Ω. The common-emitter stage’s gain collapses, while the emitter follower still delivers most of its input with a large current gain. Now pick **CB** and $R_s$ = 600 Ω — then 50 Ω — to see what a low input impedance does.',
      },
      { type: 'text', md: '## The Darlington pair' },
      {
        type: 'text',
        md:
          'Sometimes one β is not enough — a power transistor driving a loudspeaker may need an amp of emitter current, and with β = 50 that is 20 mA of base current, too much for a small driver stage. The fix is to let a second transistor supply that base current. In a [[Darlington pair]] the emitter of $Q_1$ feeds the base of $Q_2$ and the two collectors are joined:',
      },
      { type: 'figure', svg: darlingtonSvg(), caption: 'A Darlington pair behaves like a single transistor with an enormous current gain — and a base–emitter voltage of two junctions.' },
      {
        type: 'formula',
        tex: '\\beta_D = \\beta_1 \\beta_2 \\qquad V_{BE(D)} \\approx 1.4\\text{ V}',
        caption: 'Current gain and base–emitter voltage of a Darlington pair (the exact gain is $\\beta_1\\beta_2 + \\beta_1 + \\beta_2$, which is practically the same)',
        where: [
          ['\\beta_D', 'overall current gain'],
          ['\\beta_1, \\beta_2', 'current gains of the two transistors'],
          ['V_{BE(D)}', 'base–emitter voltage of the pair: two junction drops'],
        ],
      },
      {
        type: 'example',
        title: 'A Darlington follower for a loudspeaker',
        problem: 'A Darlington pair with $\\beta_1$ = 100 and $\\beta_2$ = 40 is wired as an emitter follower and delivers 0.8 A peak into an 8 Ω loudspeaker. How much base current does the driver have to supply, and what input impedance does the pair present?',
        steps: [
          '$\\beta_D = 100 \\times 40 = 4000$.',
          'Base current at the peak: $0.8\\text{ A}/4000 = 0.2$ mA — easy for a small-signal stage.',
          '$Z_{in(base)} \\approx \\beta_D \\times R_L = 4000 \\times 8 = 32$ kΩ. The 8 Ω speaker looks like 32 kΩ to the driver.',
        ],
        answer: 'About 0.2 mA of base current; the speaker looks like about 32 kΩ',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'The price of a Darlington',
        md: 'Two junctions in series mean $V_{BE}$ ≈ 1.4 V, and the pair can never saturate below about 0.7–1 V, so it wastes a little more voltage and power than a single transistor. It also switches off more slowly. Darlingtons are sold as single packages with three leads, both for small signals and for power.',
      },
      { type: 'text', md: '## The common-base amplifier' },
      { type: 'figure', svg: cbSvg(), caption: 'Common-base amplifier. The signal goes in at the emitter and out at the collector; $C_B$ holds the base at AC ground (its bias resistors are not shown).' },
      {
        type: 'text',
        md:
          'The third arrangement grounds the **base** for AC and feeds the signal into the **emitter**. In the [[common-base amplifier]] the input voltage appears across $r\'_e$ just as in the CE stage, so the collector current change — and the voltage gain — are the same size. But now raising the emitter voltage *reduces* $V_{BE}$, so the collector current falls and the collector voltage rises: the output is **in phase**.\n\n' +
          'The catch is the input. The source must supply the whole emitter current, not a base current, so it sees $r\'_e$ directly — a few ohms to a few tens of ohms.',
      },
      {
        type: 'formula',
        tex: "A_v = \\frac{r_c}{r'_e} \\qquad Z_{in} = R_E \\parallel r'_e \\approx r'_e \\qquad Z_{out} \\approx R_C \\qquad A_i \\approx \\alpha < 1",
        caption: 'Common-base stage (base at AC ground)',
        where: [
          ['r_c', '$R_C \\parallel R_L$ (Ω)'],
          ['Z_{in}', 'very low input impedance (Ω)'],
          ['\\alpha', 'fraction of emitter current that reaches the collector, just under 1'],
        ],
      },
      {
        type: 'text',
        md:
          'A gain of $r_c/r\'_e$ with an input impedance of $r\'_e$ is a poor match for most sources: with a 600 Ω source and a 25 Ω input, 96 % of the signal is lost before it arrives. Common-base stages are used where the source is itself low-impedance — a 50 Ω antenna or cable, or a current output — and at **high frequencies**, where the grounded base acts as a shield between output and input. You will meet it again in RF amplifiers and in the *cascode*, a CE stage stacked under a CB stage.',
      },
      {
        type: 'table',
        head: ['', 'Common emitter (CE)', 'Common collector (CC)', 'Common base (CB)'],
        rows: [
          ['Input → output', 'base → collector', 'base → emitter', 'emitter → collector'],
          ['Voltage gain', "high, $-r_c/r'_e$", 'just under 1', "high, $r_c/r'_e$"],
          ['Phase', '180° (inverted)', '0°', '0°'],
          ['Current gain', 'high (≈ β)', 'high (≈ β)', 'just under 1 (α)'],
          ['Power gain', 'highest', 'moderate', 'moderate'],
          ['Input impedance', 'medium (kΩ)', 'high (tens–hundreds of kΩ)', "very low (≈ $r'_e$)"],
          ['Output impedance', 'medium–high ($R_C$)', 'very low (ohms)', 'medium–high ($R_C$)'],
          ['Typical use', 'general voltage gain', 'buffer, output stage', 'RF, low-impedance sources'],
        ],
        caption: 'The three transistor amplifier configurations',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 50 Ω antenna must be connected to an amplifier with gain, matched as closely as possible to its impedance. Which configuration suits best?',
          choices: ['Common emitter', 'Common collector', 'Common base', 'Darlington follower'],
          answer: 2,
          explain: 'The common-base stage has an input impedance of only a few tens of ohms — close to 50 Ω — and still provides voltage gain. The follower has a high input impedance and no voltage gain.',
        },
      },
      {
        type: 'reveal',
        title: 'Why is the follower’s gain not exactly 1?',
        md: "The output is taken across $r_e$, but the input also has to drive the small junction resistance $r'_e$ in series with it. The two form a divider: $r_e/(r'_e + r_e)$. With a light load and a decent bias current $r'_e$ is a few ohms against hundreds, and the gain is 0.98–0.99. Heavy loads (small $r_e$) or tiny bias currents (large $r'_e$) pull it lower.",
      },
      { type: 'text', md: '## Build it yourself\n\nAn emitter follower is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'emitter-follower', height: 380 }, title: 'An emitter follower on the scope',
        caption: 'These are not the values of the worked example: here $V_{CC}$ = 12 V, $R_1$ = $R_2$ = 47 kΩ, $R_E$ (R3) = 4.7 kΩ and the load (R4) is 1 kΩ, so $I_E$ ≈ 1.1 mA and $r_e$ = 4.7 kΩ ∥ 1 kΩ = 825 Ω. The small-signal gain is 825/(23 + 825) ≈ 0.97, in phase. With the 0.5 V peak input the two traces match. Now set V1 to 1 V: the output reaches about +0.96 V but stops near −0.9 V, because $I_E r_e$ = 1.1 mA × 825 Ω ≈ 0.9 V. At 2 V the flat bottom is unmistakable; make R4 100 kΩ and the full swing passes again.' },
      {
        type: 'keypoints',
        items: [
          'Common collector = emitter follower: output from the emitter, $A_v = r_e/(r\'_e + r_e)$ ≈ 1, no phase inversion.',
          "$Z_{in(base)} = \\beta(r'_e + r_e)$ — high; $Z_{out} = R_E \\parallel \\left(r'_e + (R_s \\parallel R_1 \\parallel R_2)/\\beta\\right)$ — low. Current gain is large.",
          'A follower clips too: with an AC-coupled load its output can fall by no more than $I_E r_e$ before the transistor cuts off.',
          'Used as a buffer between a high-impedance stage and a low-impedance load.',
          'Darlington pair: $\\beta_D \\approx \\beta_1\\beta_2$, $V_{BE}$ ≈ 1.4 V; a tiny base current controls a large load current.',
          "Common base: input at the emitter, $A_v = r_c/r'_e$ in phase, $Z_{in} \\approx r'_e$ (very low), current gain ≈ α < 1; used for low-impedance sources and high frequencies.",
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why is the emitter follower also called a common-collector amplifier?',
        choices: [
          'Because the collector is connected to ground through a capacitor',
          'Because the collector is tied to the supply, which is an AC ground common to input and output',
          'Because the output is taken from the collector',
          'Because both transistors share one collector',
        ],
        answer: 1,
        explain: 'The collector goes straight to $V_{CC}$. An ideal supply has no AC voltage on it, so for the signal the collector is grounded — common to input and output.',
      },
      {
        type: 'tf',
        q: 'The output of an emitter follower is inverted relative to its input.',
        answer: false,
        explain: 'The emitter follows the base, 0.7 V lower: same phase, almost the same amplitude.',
      },
      {
        type: 'numeric',
        q: 'A Darlington pair is made from transistors with β = 120 and β = 25. What is its overall current gain (use $\\beta_1\\beta_2$)?',
        answer: 3000,
        calc: '120*25',
        tolerance: 0.01,
        explain: '$\\beta_D = 120 \\times 25 = 3000$.',
      },
      {
        type: 'numeric',
        q: "An emitter follower has $R_E$ = 1.5 kΩ, $I_E$ = 5 mA and β = 80, and is driven from a source whose resistance in parallel with the bias resistors is 2.4 kΩ. What is its output impedance?",
        answer: 34.2,
        calc: [{ expr: '25e-3/5e-3', label: "$r'_e$" }, { expr: 'Ans+2.4e3/80', label: "$r'_e$ + 2.4 kΩ/β" }, { expr: 'par(Ans,1.5e3)', label: '$Z_{out}$, in parallel with $R_E$' }],
        unit: 'Ω',
        tolerance: 0.02,
        explain: "$r'_e = 25/5 = 5$ Ω. $2400/80 = 30$ Ω, so $r'_e + 30 = 35$ Ω. In parallel with 1.5 kΩ: $35 \\times 1500/1535 = 34.2$ Ω.",
      },
      {
        type: 'multi',
        q: 'Which statements about the common-base amplifier are true? Select all that apply.',
        choices: ['Its input impedance is very low', 'Its current gain is slightly less than 1', 'It inverts the signal', 'Its voltage gain can be as large as a common-emitter stage’s'],
        answer: [0, 1, 3],
        explain: "Input impedance ≈ $r'_e$, current gain ≈ α, voltage gain $r_c/r'_e$ — but the output is **in phase**, not inverted.",
      },
      {
        type: 'match',
        q: 'Match each configuration with the property it is best known for.',
        pairs: [
          ['Common emitter', 'Voltage gain with phase inversion'],
          ['Common collector', 'Low output impedance, gain ≈ 1'],
          ['Common base', 'Very low input impedance'],
          ['Darlington pair', 'Current gain of $\\beta_1\\beta_2$'],
        ],
        explain: 'Compare the table in the lesson: each arrangement trades the same transistor’s properties differently.',
      },
      {
        type: 'mcq',
        q: 'A common-emitter stage with $R_C$ = 4.7 kΩ must drive a 50 Ω load. What is the best way to keep most of its gain?',
        choices: ['Add a swamping resistor', 'Remove the emitter bypass capacitor', 'Put an emitter follower between the stage and the load', 'Use a common-base stage as the load'],
        answer: 2,
        explain: 'The follower’s high input impedance barely loads the CE stage, and its low output impedance can drive the 50 Ω load.',
      },
      {
        type: 'order',
        q: 'Order these configurations from the **lowest** to the **highest** typical input impedance.',
        items: ['Common base', 'Common emitter (bypassed)', 'Emitter follower', 'Darlington emitter follower'],
        explain: "CB ≈ $r'_e$ (ohms); bypassed CE ≈ $\\beta r'_e$ (kΩ); follower ≈ $\\beta(r'_e + r_e)$; Darlington follower ≈ $\\beta_1\\beta_2 r_e$ — limited in practice by the bias resistors.",
      },
      { type: 'gen', exercise: 'amp-follower-zout' },
      { type: 'gen', exercise: 'amp-darlington' },
    ],
  });
})();
