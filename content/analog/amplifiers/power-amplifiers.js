/* Lesson: Power amplifiers — classes A, B, AB and C (Stage 2, transistor amplifiers). */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.ampKit;
  const F = A.svg;

  /* -------------------------------------------------------------- figures */
  function pushPullSvg() {
    let b = '';
    const xT = 236, yTop = 26, yBot = 250, yo = 138;
    const q1 = F.bjt(xT, 92, 18);
    const q2 = F.bjt(xT, 184, 18, { pnp: true, flipV: true });
    const xc = q1.c[0];
    b += q1.s + q2.s;
    b += F.wire([[xc - 40, yTop], [xc, yTop], q1.c]) + F.t(xc + 8, yTop + 5, '+V_{CC}', { anchor: 'start', color: 'var(--c-pos)' });
    b += F.wire([q2.c, [xc, yBot], [xc - 40, yBot]]) + F.t(xc + 8, yBot + 5, '−V_{CC}', { anchor: 'start', color: 'var(--c-neg)' });
    b += F.wire([q1.e, q2.e]) + F.dot(xc, yo);
    // load
    b += F.wire([[xc, yo], [330, yo]]) + F.dot(330, yo) + F.res(330, yo, 330, 214) + F.gnd(330, 214);
    b += F.t(344, 180, 'R_L', { anchor: 'start' }) + F.t(330, yo - 12, 'v_{out}', { size: 13 });
    // bias string: R from +VCC, two diodes, R to -VCC
    const xb = 150;
    b += F.wire([[xb, yTop], [xc - 40, yTop]]) + F.dot(xb, yTop);
    b += F.res(xb, yTop, xb, 92, { len: 30 }) + F.t(xb - 12, 60, 'R_1', { anchor: 'end' });
    b += F.wire([[xb, 92], q1.b]) + F.dot(xb, 92);
    b += F.diode(xb, 92, xb, 130, { color: F.analog }) + F.diode(xb, 146, xb, 184, { color: F.analog });
    b += F.wire([[xb, 130], [xb, 146]]) + F.t(xb + 14, 116, 'D_1', { anchor: 'start', size: 12, color: F.analog }) + F.t(xb + 14, 170, 'D_2', { anchor: 'start', size: 12, color: F.analog });
    b += F.wire([[xb, 184], q2.b]) + F.dot(xb, 184);
    b += F.res(xb, 184, xb, yBot, { len: 30 }) + F.t(xb - 12, 222, 'R_2', { anchor: 'end' });
    b += F.wire([[xb, yBot], [xc - 40, yBot]]) + F.dot(xb, yBot);
    // input at the middle of the diodes via a coupling capacitor
    b += F.dot(xb, 138) + F.wire([[xb, 138], [100, 138]]) + F.cap(80, 138, 100, 138) + F.wire([[80, 138], [44, 138], [44, 166]]);
    b += F.src(44, 180, 14) + F.wire([[44, 194], [44, 214]]) + F.gnd(44, 214) + F.t(22, 184, 'v_{in}', { anchor: 'end' });
    b += F.t(xc + 26, 88, 'Q_1 (NPN)', { anchor: 'start', size: 12 }) + F.t(xc + 26, 190, 'Q_2 (PNP)', { anchor: 'start', size: 12 });
    return F.svg(400, 270, b, 'Class AB complementary push-pull output stage: an NPN transistor Q1 from the positive supply and a PNP transistor Q2 from the negative supply, with joined emitters driving the load RL. Two diodes between the bases, fed by R1 and R2, hold the bases about 1.4 volts apart; the input is applied to the middle of the diode string.');
  }

  function classDSvg(narrow) {
    let b = '';
    const box = (x, y, w, h, t1, t2) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" style="fill:none;stroke:var(--c-wire);stroke-width:2"/>' + F.t(x + w / 2, y + (t2 ? h / 2 - 3 : h / 2 + 5), t1, { size: 12 }) + (t2 ? F.t(x + w / 2, y + h / 2 + 13, t2, { size: 11, color: F.muted, weight: 500 }) : '');
    const label = 'Class D amplifier block diagram: the audio signal and a fast triangle wave go into a comparator, producing a pulse-width-modulated square wave; output switches turn fully on or off; an LC low-pass filter removes the switching frequency before the loudspeaker.';
    // inputs and comparator (same in both layouts)
    b += F.t(36, 40, 'audio', { size: 11, color: F.muted, weight: 500 });
    b += F.path('M14 62 Q 24 44 36 62 T 58 62', F.analog, 2);
    b += F.t(36, 112, 'triangle', { size: 11, color: F.muted, weight: 500 });
    b += F.path('M14 132 L 22 120 L 30 144 L 38 120 L 46 144 L 54 120 L 58 126', F.muted, 1.6);
    b += F.arrow(62, 62, 96, 82) + F.arrow(62, 128, 96, 106);
    b += box(98, 70, 78, 50, 'comparator', '');
    if (narrow) {
      // second row: switches, filter, speaker
      b += F.wire([[176, 95], [196, 95], [196, 166], [20, 166], [20, 206]]) + F.arrow(20, 206, 32, 206);
      b += F.path('M204,108 L 210,108 L 210,96 L 216,96 L 216,108 L 224,108 L 224,96 L 226,96', F.accent, 1.6);
      b += F.t(204, 130, 'PWM', { anchor: 'start', size: 11, color: F.accent, weight: 600 });
      b += box(34, 176, 82, 60, 'switches', 'on or off');
      b += F.arrow(116, 206, 142, 206);
      b += box(144, 181, 70, 50, 'LC filter', '');
      b += F.arrow(214, 206, 236, 206) + F.speaker(238, 206);
      b += F.t(150, 262, 'pulse width follows the audio', { size: 11, color: F.accent, weight: 500 });
      return F.svg(290, 276, b, label);
    }
    b += F.arrow(176, 95, 206, 95);
    b += F.path('M178 78 L 184 78 L 184 66 L 190 66 L 190 78 L 198 78 L 198 66 L 200 66', F.accent, 1.6);
    b += box(208, 62, 82, 66, 'switches', 'on or off');
    b += F.arrow(290, 95, 318, 95);
    b += box(320, 70, 70, 50, 'LC filter', '');
    b += F.arrow(390, 95, 410, 95) + F.speaker(412, 95);
    b += F.t(250, 152, 'PWM: pulse width follows the audio', { size: 11, color: F.accent, weight: 500 });
    return F.svg(450, 166, b, label);
  }

  function thermalSvg() {
    let b = '';
    const y = 70;
    const nodes = [[40, 'T_J', 'junction'], [150, 'T_C', 'case'], [260, 'T_S', 'heat sink'], [370, 'T_A', 'air']];
    b += F.wire([[40, y], [370, y]]);
    b += F.res(40, y, 150, y, { len: 40, color: F.analog }) + F.res(150, y, 260, y, { len: 40, color: F.analog }) + F.res(260, y, 370, y, { len: 40, color: F.analog });
    nodes.forEach(([x, t, s]) => (b += F.dot(x, y, 4.5) + F.t(x, y - 16, t, { size: 13 }) + F.t(x, y + 30, s, { size: 11, color: F.muted, weight: 500 })));
    b += F.t(95, y + 52, 'θ_{JC}', { size: 12, color: F.analog }) + F.t(205, y + 52, 'θ_{CS}', { size: 12, color: F.analog }) + F.t(315, y + 52, 'θ_{SA}', { size: 12, color: F.analog });
    b += F.arrow(60, 22, 350, 22, 'var(--c-warn)', 2) + F.t(205, 16, 'heat flow P_D (W)', { size: 12, color: 'var(--c-warn)' });
    return F.svg(410, 140, b, 'Thermal path from the transistor junction to the case, through the insulating washer to the heat sink, and from the heat sink to the air, drawn as three thermal resistances in series carrying the dissipated power.');
  }

  /* -------------------------------------------------------------- lesson */
  EL.lesson({
    id: 'power-amplifiers',
    subcategory: 'amplifiers',
    title: 'Power amplifiers: classes A, B, AB and C',
    summary: 'Amplifiers that deliver watts rather than millivolts: the classes of operation and their conduction angles, class A and push-pull class B and AB stages, crossover distortion, efficiency and transistor dissipation, heat sinks and thermal runaway, tuned class C and switching class D.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Classify amplifiers as class A, B, AB, C or D by conduction angle and explain the trade-off between linearity and efficiency',
      'Calculate output power, supply power, efficiency and transistor dissipation for class A and class B stages',
      'Explain crossover distortion in a class B push-pull stage and how diode biasing (class AB) removes it',
      'Size a heat sink from thermal resistances and explain thermal runaway and how to prevent it',
    ],
    references: [
      { book: 'grob', where: 'Chapter 31, sections 31-1 Classes of Operation, 31-2 Class A Amplifiers, 31-3 Class B Push-Pull Amplifiers and 31-4 Class C Amplifiers' },
      { book: 'floyd', where: 'Chapter 17, sections 17-2 BJT Class A Amplifiers and 17-3 BJT Class B Amplifiers' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.2 Bipolar Transistors: the push-pull follower); Chapter 16, Audio Electronics (16.4 Audio Amplifiers, 16.4.3 Digital Amplifiers)' },
    ],
    tags: ['power amplifier', 'class a', 'class b', 'class ab', 'class c', 'class d', 'push-pull', 'crossover distortion', 'efficiency', 'heat sink', 'thermal runaway'],
    blocks: [
      {
        type: 'text',
        md:
          'The amplifiers in the earlier lessons handled small signals — millivolts and milliamps, where the transistor barely moves from its Q-point and heat is no concern. A **power amplifier** is the last stage, the one that drives the loudspeaker, motor or antenna. It swings across most of its load line, handles amperes, and turns a good fraction of its supply power into heat. Two new questions take center stage: how much of the supply power reaches the load — the [[efficiency]] — and how to get rid of the rest.\n\n' +
          'Power amplifiers are classified by how long each transistor conducts during a cycle of the signal, measured as an angle out of 360°: the **[[conduction angle]]**.',
      },
      {
        type: 'table',
        head: ['Class', 'Bias point', 'Conduction angle', 'Best-case efficiency', 'Typical use'],
        rows: [
          ['A', 'middle of the load line', '360°', '25 % (resistive load), 50 % (transformer)', 'small-signal stages, some hi-fi'],
          ['B', 'at cutoff', '180° (two transistors in push-pull)', '78.5 %', 'output stages (with crossover problems)'],
          ['AB', 'just above cutoff', 'a little over 180°', '50–78.5 %', 'almost all linear audio power amplifiers'],
          ['C', 'below cutoff', 'less than 180°', 'up to 90 % and more', 'RF transmitters (tuned load)'],
          ['D', 'switch: fully on or off', 'not a linear amplifier', '90 % and more', 'portable and high-power audio, motor drives'],
        ],
        caption: 'Classes of amplifier operation',
      },
      {
        type: 'sim',
        id: 'amp-classes',
        caption: 'One transistor, four bias points. Watch the conducting part of each cycle shrink from class A to class C, and the best-case efficiency climb as it does. In class C a tuned circuit turns the current pulses back into a sine.',
      },
      { type: 'text', md: '## Class A' },
      {
        type: 'text',
        md:
          'A [[class A amplifier]] is biased so that the transistor conducts all the time, with the Q-point in the middle of the AC load line so the output can swing equally both ways. It is the most linear arrangement — every stage in the previous lessons ran in class A — but it is wasteful. The quiescent current flows whether there is a signal or not, so the supply delivers the same power all the time, and with no signal *all* of it becomes heat.\n\n' +
          'Take the simplest case: the load itself is the collector resistor, the Q-point is centered ($V_{CEQ} = V_{CC}/2$, $I_{CQ} = V_{CC}/2R_L$) and the output swings to the very limits:',
      },
      {
        type: 'formula',
        tex: 'P_{DC} = V_{CC}\\, I_{CQ} \\qquad P_{out(max)} = \\frac{V_{CC}^2}{8 R_L} \\qquad \\eta_{max} = \\frac{P_{out(max)}}{P_{DC}} = 25\\,\\%',
        caption: 'Class A with a resistive load and a centered Q-point',
        where: [
          ['P_{DC}', 'average power drawn from the supply (W)'],
          ['P_{out}', 'signal power delivered to the load, $V_p^2/2R_L$ for a sine of peak $V_p$ (W)'],
          ['\\eta', 'efficiency, $P_{out}/P_{DC}$'],
        ],
      },
      {
        type: 'text',
        md:
          'With a transformer or a choke instead of a resistor carrying the DC, the collector can swing from almost 0 to $2V_{CC}$, and the limit rises to **50 %**. A capacitor-coupled load in parallel with a separate collector resistor does worse — only about 8 % at best. The transistor itself dissipates most when there is *no* signal: $P_{DQ} = V_{CEQ}\\,I_{CQ}$.',
      },
      {
        type: 'example',
        title: 'A class A stage driving 8 Ω',
        problem: 'A class A stage runs from 12 V with an 8 Ω load as its collector resistor, Q-point centered. Find the quiescent current, the supply power, the largest output power, the efficiency at full output and the transistor’s dissipation with no signal.',
        steps: [
          '$I_{CQ} = \\frac{12}{2 \\times 8} = 0.75$ A, $V_{CEQ}$ = 6 V.',
          '$P_{DC} = 12 \\times 0.75 = 9$ W, all the time.',
          'Largest sine: 6 V peak across 8 Ω: $P_{out} = \\frac{6^2}{2 \\times 8} = 2.25$ W.',
          '$\\eta = 2.25/9 = 25$ %.',
          'No signal: the transistor dissipates $6 \\times 0.75 = 4.5$ W (and the load another 4.5 W, as DC — which a loudspeaker must never be given).',
        ],
        answer: '0.75 A, 9 W, 2.25 W, 25 %, 4.5 W in the transistor at idle',
      },
      { type: 'text', md: '## Class B push-pull' },
      {
        type: 'text',
        md:
          'A [[class B amplifier]] biases its transistor exactly at cutoff, so it conducts for one half of the cycle only — and uses **two** transistors, one for each half. The classic form is the **complementary push-pull** stage: an NPN emitter follower from $+V_{CC}$ “pushes” current into the load on positive half-cycles, and a PNP emitter follower from $-V_{CC}$ “pulls” it on negative ones. With no signal, neither conducts and no power is wasted. Being emitter followers, the pair has a voltage gain of about 1 and a low output impedance — just what a loudspeaker needs.',
      },
      { type: 'figure', svg: pushPullSvg(), caption: 'Complementary [[push-pull amplifier|push-pull]] output stage. Without $D_1$ and $D_2$ (bases joined) it runs in class B; the two diodes add about 1.4 V between the bases, making it class AB.' },
      {
        type: 'text',
        md: 'For a sine of peak $V_p$ across $R_L$ from split supplies of $\\pm V_{CC}$, each supply provides half-wave current pulses. Averaging them gives:',
      },
      {
        type: 'formula',
        tex: 'P_{out} = \\frac{V_p^2}{2R_L} \\qquad P_{DC} = \\frac{2\\,V_{CC}\\,V_p}{\\pi R_L} \\qquad \\eta = \\frac{\\pi}{4}\\,\\frac{V_p}{V_{CC}} \\le 78.5\\,\\%',
        caption: 'Class B push-pull stage with supplies $\\pm V_{CC}$ (for a single supply and output capacitor, use $V_{CC}/2$ in place of $V_{CC}$)',
        where: [
          ['V_p', 'peak output voltage (V); at most about $V_{CC}$'],
          ['P_{DC}', 'total power from both supplies (W)'],
          ['\\eta', 'efficiency; 78.5 % when $V_p = V_{CC}$'],
        ],
      },
      {
        type: 'formula',
        tex: 'P_D = \\frac{P_{DC} - P_{out}}{2} \\quad\\text{(each transistor)} \\qquad P_{D(max)} = \\frac{V_{CC}^2}{\\pi^2 R_L} \\quad\\text{at } V_p = \\frac{2V_{CC}}{\\pi}',
        caption: 'Dissipation per transistor in a class B stage. It is zero with no signal and largest when the output swing is about 64 % of its maximum (only about 40 % of full power) — not at full output.',
        where: [['P_D', 'power turned into heat in one output transistor (W)']],
      },
      {
        type: 'example',
        title: 'A ±15 V push-pull stage',
        problem: 'A class B push-pull stage runs from ±15 V into an 8 Ω loudspeaker. At an output of 12 V peak, find $P_{out}$, $P_{DC}$, η and the dissipation in each transistor. What is the worst-case dissipation per transistor, and the largest output power?',
        steps: [
          '$P_{out} = \\frac{12^2}{2 \\times 8} = 9$ W.',
          '$P_{DC} = \\frac{2 \\times 15 \\times 12}{\\pi \\times 8} = 14.3$ W.',
          '$\\eta = 9/14.3 = 62.8$ % (check: $\\frac{\\pi}{4} \\times \\frac{12}{15} = 0.628$).',
          'Heat: $14.3 - 9 = 5.3$ W shared by two transistors, **2.65 W each**.',
          'Worst case: $P_{D(max)} = \\frac{15^2}{\\pi^2 \\times 8} = 2.85$ W each, at $V_p = 2 \\times 15/\\pi = 9.5$ V.',
          'Largest output (swinging nearly to the rails, $V_p ≈ 15$ V): $\\frac{15^2}{16} = 14$ W. In practice about a volt is lost in each transistor, so a little less.',
        ],
        answer: '9 W out, 14.3 W in, 62.8 %, 2.65 W per transistor; worst case 2.85 W each; about 14 W maximum',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A class B push-pull stage on ±12 V supplies delivers 6 V peak into 8 Ω. What is its efficiency, in percent?',
          answer: 39.3,
          calc: 'pi/4*6/12*100',
          unit: '%',
          tolerance: 0.02,
          explain: '$\\eta = \\frac{\\pi}{4}\\frac{V_p}{V_{CC}} = 0.785 \\times \\frac{6}{12} = 39.3$ %. Class B is only efficient near full output.',
        },
      },
      { type: 'text', md: '## Crossover distortion and class AB' },
      {
        type: 'text',
        md:
          'Class B has a flaw. A silicon transistor does not conduct until its base–emitter voltage reaches about 0.6–0.7 V. With the bases joined, the input must rise 0.7 V before $Q_1$ wakes up, and fall 0.7 V before $Q_2$ does. Around every zero crossing there is a dead band where *neither* transistor conducts, and the output stalls — a notch called [[crossover distortion]]. It is worst on quiet passages, where the whole signal is only a volt or two, and it sounds harsh.\n\n' +
          'The cure is to bias both transistors **just** into conduction, so the hand-over is seamless: class AB. Two diodes between the bases (as in the figure), carrying a small current from $R_1$ and $R_2$, hold the bases two junction drops — about 1.4 V — apart. Each transistor then has its $V_{BE}$ already at the edge of conduction, and a small **idle current** $I_Q$, typically a few to a few tens of milliamps, flows through both with no signal. That is the [[class AB amplifier]] used in almost every linear audio power amplifier.',
      },
      {
        type: 'sim',
        id: 'push-pull',
        caption: 'Start in class B (bias 0 V) at 2 V peak and look at the scope and the transfer curve — the dead zone is obvious. Raise the bias to about 1.24 V and it vanishes. Then turn the input up and compare the measured efficiency with $\\frac{\\pi}{4}V_p/V_{CC}$.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Why diodes, and why on the heat sink?',
        md: 'A diode’s forward voltage and a transistor’s $V_{BE}$ both fall by about 2 mV for every degree of warming. If the bias diodes are mounted on the output transistors’ heat sink, the bias voltage falls as the transistors warm up, and the idle current stays steady. A fixed bias voltage would not track — and that invites thermal runaway (below).',
      },
      { type: 'text', md: '## Heat, heat sinks and thermal runaway' },
      {
        type: 'text',
        md:
          'Every watt that does not reach the load is dissipated in the transistors, and it must flow out of the tiny silicon junction, through the case, into a [[heat sink]] and finally into the air. Each step resists the flow of heat. A **thermal resistance** θ, in °C per watt, says how many degrees of temperature difference it takes to push one watt across that step. In series, they simply add — exactly like resistors carrying a current.',
      },
      { type: 'figure', svg: thermalSvg(), caption: 'Thermal path of a power transistor. The dissipated power flows like a current through three thermal resistances in series: junction-to-case (fixed by the transistor), case-to-sink (the insulating washer and thermal compound) and sink-to-ambient (the heat sink’s size and air flow).' },
      {
        type: 'formula',
        tex: 'T_J = T_A + P_D\\,(\\theta_{JC} + \\theta_{CS} + \\theta_{SA})',
        caption: 'Junction temperature of a transistor on a heat sink',
        where: [
          ['T_J, T_A', 'junction and ambient (air) temperature (°C)'],
          ['P_D', 'power dissipated in the transistor (W)'],
          ['\\theta_{JC}, \\theta_{CS}, \\theta_{SA}', 'thermal resistances junction-to-case, case-to-sink, sink-to-air (°C/W)'],
        ],
      },
      {
        type: 'example',
        title: 'Does it need a heat sink?',
        problem: 'Each output transistor of the ±15 V stage above may dissipate 2.85 W. The transistor has $\\theta_{JC}$ = 1.5 °C/W and, with no heat sink, $\\theta_{JA}$ = 60 °C/W; its junction must stay below 150 °C. Inside the case the air is 40 °C. Find $T_J$ without a heat sink, and with one of $\\theta_{SA}$ = 8 °C/W mounted through a washer of $\\theta_{CS}$ = 0.5 °C/W.',
        steps: [
          'No heat sink: $T_J = 40 + 2.85 \\times 60 = 211$ °C — far too hot. The transistor would fail.',
          'With the heat sink: $\\theta_{total} = 1.5 + 0.5 + 8 = 10$ °C/W, so $T_J = 40 + 2.85 \\times 10 = 68.5$ °C.',
          'That leaves a big margin below 150 °C, which also keeps the transistor reliable for years.',
        ],
        answer: 'About 211 °C without a heat sink (fails); about 69 °C with it',
      },
      {
        type: 'text',
        md:
          '[[Thermal runaway]] is the danger lurking in every bipolar power stage. A warmer transistor needs less $V_{BE}$ for the same current, so at a fixed bias voltage its current *rises* as it heats. More current means more dissipation, more heat, still more current — a loop that can end only in destruction. The defenses are the ones used above: small **emitter resistors** (often 0.22–0.47 Ω) in series with each output emitter, which provide negative feedback against rising current; bias diodes or a “$V_{BE}$ multiplier” transistor **thermally coupled** to the output devices; and a generous heat sink.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Choosing the heat sink properly',
        md: 'The example used a single number for each thermal resistance. Real designs also need the worst-case ambient inside the box, the grease or insulating pad between case and sink, derating of the transistor’s power rating with temperature, and how long a burst of loud music lasts compared with the heat sink’s thermal time constant. The lesson on [heat, thermal resistance and heat sinks](#lesson-thermal-design) works through all of these, with a simulator for picking a heat sink.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Power amplifiers bite',
        md: '- Heat sinks on a working amplifier can reach 70–100 °C — hot enough to burn. Touch them only after switching off and letting them cool.\n- Never run an output stage without its heat sink, even “just for a test”: a transistor can overheat in seconds.\n- Larger amplifiers run from supplies of ±40 V or more and contain a power transformer fed from the 120 V AC line and large filter capacitors that stay charged after switch-off. Unplug the amplifier, wait, and check the capacitors with a meter before working inside; never open one that is still plugged in.\n- A fault that puts DC on the output can burn out a loudspeaker; good amplifiers include output protection.',
      },
      { type: 'text', md: '## Class C: tuned power for radio' },
      {
        type: 'text',
        md:
          'A [[class C amplifier]] biases its transistor *below* cutoff, so it conducts only in short pulses near the input peaks — less than half a cycle. The current is nothing like a sine wave, so class C is useless for audio. But in a radio transmitter the collector load is a **tuned LC circuit** resonant at the signal frequency. Each pulse kicks the tank, which rings like a struck bell and produces a clean sine at its resonant frequency, $f_r = 1/(2\\pi\\sqrt{LC})$. Because the transistor is either off or conducting with little voltage across it, efficiency can exceed 90 %. Class C stages also make good frequency multipliers: tune the tank to a harmonic of the input.',
      },
      { type: 'text', md: '## Class D: amplifying by switching' },
      { type: 'figure', svg: classDSvg(), svgNarrow: classDSvg(true), caption: 'A [[class D amplifier]]: the audio is turned into a fast stream of pulses whose width follows the signal, the output transistors simply switch, and a low-pass filter recovers the audio.' },
      {
        type: 'text',
        md:
          'A transistor wastes almost nothing when it is fully off (no current) or fully on (almost no voltage). It is the in-between states that create heat — and linear amplifiers live in between. A **class D** amplifier never does. It compares the audio with a fast triangle wave (hundreds of kilohertz) to produce **pulse-width modulation** (PWM): a square wave whose duty cycle follows the audio. Power MOSFETs switch the supply to the load according to those pulses, and an LC low-pass filter averages them back into a smooth audio signal. Efficiencies of 90 % or more are normal, which is why phones, smart speakers, car audio and most modern high-power amplifiers use class D — they need small heat sinks or none at all.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Why does a class D amplifier waste so little power in its output transistors?',
          choices: [
            'Because it runs at a low supply voltage',
            'Because each transistor is either fully off (no current) or fully on (almost no voltage), so $V \\times I$ is always small',
            'Because it has no load resistance',
            'Because the triangle wave cancels the losses',
          ],
          answer: 1,
          explain: 'Dissipation is $v_{CE} \\times i_C$ (or $v_{DS} \\times i_D$). In a switch one of the two is always nearly zero. The filter, not the transistor, turns the pulses back into audio.',
        },
      },
      {
        type: 'reveal',
        title: 'Why not use class D for everything?',
        md: 'Switching at hundreds of kilohertz creates electromagnetic interference that must be filtered and shielded. The output filter adds cost and its components affect the sound, and the pulse timing must be very precise for low distortion. Class AB is still used where the simplest, quietest design matters more than efficiency, and class A survives in small-signal stages and some specialist audio gear.',
      },
      {
        type: 'keypoints',
        items: [
          'Classes by conduction angle: A 360°, AB just over 180°, B 180°, C under 180°; class D switches.',
          'Class A: linear but wasteful — at most 25 % (resistive load) or 50 % (transformer); the transistor runs hottest with no signal.',
          'Class B push-pull: $P_{out} = V_p^2/2R_L$, $P_{DC} = 2V_{CC}V_p/\\pi R_L$, $\\eta = \\frac{\\pi}{4}V_p/V_{CC}$ ≤ 78.5 %; each transistor dissipates at most $V_{CC}^2/\\pi^2 R_L$.',
          'Crossover distortion comes from the 0.7 V dead zone of class B; a small bias from two diodes (class AB) removes it.',
          '$T_J = T_A + P_D\\sum\\theta$. Heat sinks keep junctions cool; thermal runaway is prevented by emitter resistors and thermally coupled bias.',
          'Class C uses a tuned tank (RF, > 90 %); class D uses PWM switching and an LC filter (≥ 90 %).',
        ],
      },
    ],
    quiz: [
      {
        type: 'match',
        q: 'Match each amplifier class with its conduction angle.',
        pairs: [
          ['Class A', '360°'],
          ['Class AB', 'between 180° and 360°'],
          ['Class B', '180°'],
          ['Class C', 'less than 180°'],
        ],
        explain: 'The less of the cycle the transistor conducts, the more efficient — and the less linear — a single device is.',
      },
      {
        type: 'numeric',
        q: 'A class B push-pull stage on ±20 V supplies delivers 16 V peak into a 4 Ω load. What output power does it deliver?',
        answer: 32,
        calc: '16^2/(2*4)',
        unit: 'W',
        tolerance: 0.01,
        explain: '$P_{out} = V_p^2/2R_L = 16^2/8 = 32$ W.',
      },
      {
        type: 'numeric',
        q: 'What is the worst-case dissipation **per transistor** in a class B push-pull stage on ±20 V driving 4 Ω?',
        answer: 10.13,
        calc: '20^2/(pi^2*4)',
        unit: 'W',
        tolerance: 0.02,
        explain: '$P_{D(max)} = V_{CC}^2/(\\pi^2 R_L) = 400/(9.87 \\times 4) = 10.1$ W, reached at $V_p = 2 \\times 20/\\pi = 12.7$ V.',
      },
      {
        type: 'tf',
        q: 'In a class B push-pull stage, each transistor dissipates the most power when the amplifier delivers its full output.',
        answer: false,
        explain: 'The dissipation peaks at about $V_p = 2V_{CC}/\\pi$ (64 % of full swing). At full output more of the supply power goes to the load.',
      },
      {
        type: 'mcq',
        q: 'What causes crossover distortion?',
        choices: [
          'The coupling capacitor is too small',
          'Neither transistor conducts while the input is within about ±0.7 V of zero',
          'Both transistors conduct at once',
          'The load resistance is too high',
        ],
        answer: 1,
        explain: 'With the bases joined (class B), each transistor needs about 0.7 V of $V_{BE}$ before it conducts, so a small band around each zero crossing is lost.',
      },
      {
        type: 'multi',
        q: 'Which measures help prevent thermal runaway in a bipolar push-pull stage? Select all that apply.',
        choices: ['Small resistors in series with the output emitters', 'Bias diodes mounted on the output transistors’ heat sink', 'A larger heat sink', 'Increasing the bias voltage between the bases'],
        answer: [0, 1, 2],
        explain: 'Emitter resistors give negative feedback against rising current, thermally coupled diodes reduce the bias as the transistors warm, and a better heat sink keeps them cooler. More bias raises the idle current — and the heat.',
      },
      {
        type: 'numeric',
        q: 'A transistor dissipates 15 W. Its thermal resistances are $\\theta_{JC}$ = 1.2 °C/W, $\\theta_{CS}$ = 0.4 °C/W and $\\theta_{SA}$ = 3 °C/W, and the air is at 35 °C. What is the junction temperature?',
        answer: 104,
        calc: '35+15*(1.2+0.4+3)',
        unit: '°C',
        tolerance: 0.02,
        explain: '$T_J = 35 + 15 \\times (1.2 + 0.4 + 3) = 35 + 69 = 104$ °C.',
      },
      {
        type: 'order',
        q: 'Order these amplifier classes from the **lowest** to the **highest** best-case efficiency.',
        items: ['Class A (resistive load)', 'Class A (transformer-coupled)', 'Class B', 'Class D'],
        explain: '25 %, 50 %, 78.5 % and over 90 %. (Class C is also above 90 % but is used only with tuned loads.)',
      },
      { type: 'gen', exercise: 'amp-class-b-power' },
      { type: 'gen', exercise: 'amp-class-a-eff' },
    ],
  });
})();
