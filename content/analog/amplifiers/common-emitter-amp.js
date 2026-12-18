/* Lesson: The common-emitter amplifier (Stage 2, transistor amplifiers). */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.ampKit;
  const F = A.svg;
  const gl = A.gl;

  /* -------------------------------------------------------------- figures */
  function ceSvg() {
    let b = '';
    const yR = 34, yG = 236, yB = 124, xb = 150;
    const q = F.bjt(222, yB, 18);
    const xc = q.c[0];
    const yC = 82, yE = 166;
    // rail and ground
    b += F.wire([[xb, yR], [xc, yR]]) + F.dot(xb, yR) + F.dot(xc, yR);
    b += F.t(xb - 10, yR + 4, '+V_{CC}', { anchor: 'end', size: 13, color: 'var(--c-pos)' });
    b += F.wire([[40, yG], [350, yG]]) + F.gnd(212, yG);
    // input
    b += F.wire([[40, yB], [40, 166]]) + F.src(40, 180, 14) + F.wire([[40, 194], [40, yG]]);
    b += F.t(18, 184, 'v_{in}', { anchor: 'end', size: 13 });
    b += F.wire([[40, yB], [84, yB]]) + F.cap(84, yB, 104, yB) + F.wire([[104, yB], [xb, yB]]);
    b += F.t(94, yB - 18, 'C_1', { size: 13 });
    // divider
    b += F.res(xb, yR, xb, yB) + F.res(xb, yB, xb, yG) + F.dot(xb, yB) + F.dot(xb, yG);
    b += F.t(xb - 12, (yR + yB) / 2 + 4, 'R_1', { anchor: 'end' }) + F.t(xb - 12, (yB + yG) / 2 + 4, 'R_2', { anchor: 'end' });
    b += F.wire([[xb, yB], q.b]);
    b += q.s;
    // collector
    b += F.res(xc, yR, xc, yC) + F.wire([[xc, yC], q.c]) + F.dot(xc, yC);
    b += F.t(xc - 12, (yR + yC) / 2 + 4, 'R_C', { anchor: 'end' });
    b += F.wire([[xc, yC], [290, yC]]) + F.cap(290, yC, 310, yC) + F.wire([[310, yC], [350, yC]]) + F.dot(350, yC);
    b += F.t(300, yC - 18, 'C_2');
    b += F.res(350, yC, 350, yG) + F.dot(350, yG);
    b += F.t(362, (yC + yG) / 2 + 4, 'R_L', { anchor: 'start' });
    // emitter
    b += F.wire([q.e, [xc, yE]]) + F.dot(xc, yE) + F.res(xc, yE, xc, yG);
    b += F.t(xc - 12, (yE + yG) / 2 + 4, 'R_E', { anchor: 'end' });
    b += F.wire([[xc, yE], [266, yE]]) + F.cap(266, yE, 266, yG) + F.dot(266, yG);
    b += F.t(280, (yE + yG) / 2 + 4, 'C_E', { anchor: 'start' });
    // waveforms
    const sine = (x0, y0, w, a, inv) => {
      let d = 'M' + x0 + ' ' + y0;
      for (let k = 1; k <= 40; k++) d += ' L' + (x0 + (k / 40) * w).toFixed(1) + ' ' + (y0 - (inv ? -1 : 1) * a * Math.sin((k / 40) * Math.PI * 2)).toFixed(1);
      return F.path(d, F.analog, 2.2);
    };
    b += sine(20, 82, 46, 6, false) + F.t(43, 66, 'small', { size: 11, color: F.muted, weight: 500 });
    b += sine(370, 46, 52, 16, true) + F.t(396, 78, 'large,', { size: 11, color: F.muted, weight: 500 }) + F.t(396, 91, 'inverted', { size: 11, color: F.muted, weight: 500 });
    b += F.t(386, 116, 'v_{out}', { anchor: 'start', size: 13 });
    return F.svg(440, 256, b, 'Common-emitter amplifier: voltage-divider bias R1 and R2, collector resistor RC, emitter resistor RE bypassed by CE, input coupled through C1 and output through C2 to the load RL. A small input sine becomes a larger, inverted output sine.');
  }

  function acEqSvg() {
    let b = '';
    const yT = 46, yG = 186;
    // source and base resistors
    b += F.wire([[40, 106], [40, 120]]) + F.src(40, 134, 14) + F.wire([[40, 148], [40, yG]]);
    b += F.t(18, 138, 'v_{in}', { anchor: 'end' });
    b += F.wire([[40, 106], [196, 106]]) + F.dot(110, 106) + F.res(110, 106, 110, yG) + F.dot(110, yG);
    b += F.t(98, 150, 'R_1 ∥ R_2', { anchor: 'end', size: 12 });
    // transistor T-model inside a dashed box
    b += '<rect x="168" y="20" width="118" height="198" rx="10" style="fill:none;stroke:var(--c-line);stroke-width:1.5;stroke-dasharray:5 4"/>';
    b += F.t(176, 210, 'transistor', { anchor: 'start', size: 11, color: F.muted, weight: 500 });
    const xT = 230;
    b += F.wire([[196, 106], [xT, 106]]) + F.dot(xT, 106);
    b += F.t(190, 98, 'B', { size: 12, color: F.muted });
    // current source from collector down to the internal node
    b += F.wire([[xT, yT], [xT, 60]]) + '<circle cx="' + xT + '" cy="76" r="15" style="fill:none;stroke:var(--c-wire);stroke-width:2"/>' + F.arrow(xT, 66, xT, 88, F.ink, 2) + F.wire([[xT, 91], [xT, 106]]);
    b += F.t(xT + 20, 80, 'i_c ≈ i_e', { anchor: 'start', size: 12 });
    b += F.res(xT, 106, xT, yG, { color: F.analog });
    b += F.t(xT + 14, 152, "r'_e", { anchor: 'start', size: 14, color: F.analog });
    b += F.dot(xT, yG);
    b += F.t(xT + 8, 200, 'E', { anchor: 'start', size: 12, color: F.muted });
    // collector to output
    b += F.wire([[xT, yT], [360, yT]]) + F.dot(xT, yT) + F.t(xT - 8, yT - 6, 'C', { anchor: 'end', size: 12, color: F.muted });
    b += F.dot(360, yT) + F.res(360, yT, 360, yG) + F.dot(360, yG);
    b += F.t(374, 112, 'r_c', { anchor: 'start', size: 14 }) + F.t(374, 130, '= R_C ∥ R_L', { anchor: 'start', size: 12 });
    b += F.t(360, yT - 10, 'v_{out}', { size: 13 });
    b += F.wire([[40, yG], [360, yG]]);
    return F.svg(460, 226, b, 'AC equivalent circuit of the common-emitter amplifier: the input drives the base node, which is shunted by R1 parallel R2. Inside the transistor the base node connects to the grounded emitter through the small resistance r prime e, and a current source equal to the emitter current flows from the collector. The collector sees rc, equal to RC parallel RL.');
  }

  function loadLineSvg() {
    let b = '';
    const X = (v) => 60 + v * 30, Y = (i) => 224 - i * 48; // V, mA
    b += F.line(X(0), Y(0), X(11.2), Y(0), F.muted, 1.6) + F.line(X(0), Y(0), X(0), Y(4.3), F.muted, 1.6);
    b += F.t(X(11.2), Y(0) + 32, 'V_{CE} (V)', { anchor: 'end', size: 12, color: F.muted, weight: 500 });
    b += F.t(X(0) - 6, Y(4.3) + 4, 'I_C (mA)', { anchor: 'end', size: 12, color: F.muted, weight: 500 });
    [0, 2, 4, 6, 10].forEach((v) => (b += F.t(X(v), Y(0) + 15, String(v), { size: 11, color: F.muted, weight: 500 })));
    b += F.t(X(8.14), Y(0) + 15, '8.14', { size: 11, color: F.accent });
    [1, 2, 3, 4].forEach((i) => (b += F.t(X(0) - 6, Y(i) + 4, String(i), { anchor: 'end', size: 11, color: F.muted, weight: 500 })));
    // DC load line: 10 V, 2.96 mA
    b += F.line(X(0), Y(2.96), X(10), Y(0), F.muted, 2, '6 4');
    b += F.t(X(7.3) + 4, Y(0.8) - 6, 'DC load line', { anchor: 'start', size: 12, color: F.muted });
    // AC load line through Q (4.99 V, 1.48 mA), rc = 2.13 k
    b += F.line(X(0), Y(3.83), X(8.14), Y(0), F.accent, 2.4);
    b += F.t(X(1.0) + 8, Y(3.36) - 4, 'AC load line', { anchor: 'start', size: 12, color: F.accent });
    b += F.t(X(0) + 6, Y(3.83) - 6, '3.83 mA', { anchor: 'start', size: 11, color: F.accent });
    // Q
    b += F.line(X(4.99), Y(1.48), X(4.99), Y(0), F.muted, 1, '3 3') + F.dot(X(4.99), Y(1.48), 5, 'var(--c-warn)');
    b += F.t(X(4.99) + 10, Y(1.48) - 8, 'Q', { anchor: 'start', size: 14, color: 'var(--c-warn)' });
    // swing limits along V_CE
    const yb = Y(0) - 16;
    b += F.arrow(X(4.99), yb, X(8.14), yb, F.analog, 1.8) + F.arrow(X(4.99), yb, X(1.84), yb, F.analog, 1.8);
    b += F.t(X(6.56), yb - 7, '+3.15 V', { size: 11, color: F.analog });
    b += F.t(X(3.4), yb - 7, '−3.15 V', { size: 11, color: F.analog });
    return F.svg(420, 262, b, 'Collector current against collector-emitter voltage. The dashed DC load line runs from 2.96 milliamps to 10 volts. The steeper AC load line passes through the Q-point at 4.99 volts and 1.48 milliamps and ends at 8.14 volts and 3.83 milliamps. The output can swing 3.15 volts either side of the Q-point before cutoff.');
  }

  /* -------------------------------------------------------------- lesson */
  EL.lesson({
    id: 'common-emitter-amp',
    subcategory: 'amplifiers',
    title: 'The common-emitter amplifier',
    summary: 'How a biased transistor turns a small AC input into a larger, inverted output: the AC equivalent circuit, r′e, voltage gain, input and output impedance, loading and clipping.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Explain how a small AC signal rides on the DC bias of a common-emitter stage, and the job of the coupling and bypass capacitors',
      "Calculate $r'_e$ from the emitter current and the voltage gain of a bypassed and a swamped stage",
      'Find the input and output impedance of a stage and the effect of a source resistance or a load',
      'Draw the AC load line and work out the largest undistorted output swing',
    ],
    references: [
      { book: 'grob', where: 'Chapter 29, sections 29-1 AC Resistance of a Diode to 29-5 Calculating the Input and Output Impedances in a CE Amplifier; Chapter 31, section 31-2 Class A Amplifiers (ac load line)' },
      { book: 'floyd', where: 'Chapter 17, section 17-2 BJT Class A Amplifiers (the common-emitter amplifier, coupling and bypass capacitors)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.2 Bipolar Transistors: the common-emitter amplifier)' },
    ],
    tags: ['common emitter', 'small signal', 'voltage gain', "r'e", 'bypass capacitor', 'swamping', 'input impedance', 'ac load line', 'clipping'],
    blocks: [
      {
        type: 'text',
        md:
          'A microphone gives a few millivolts; a loudspeaker needs volts. Somewhere in between, a transistor has to make the signal bigger — it has to **amplify**. An [[amplifier]] does not create energy: it uses a small signal to *control* a much larger flow of energy from the DC supply, the way a small turn of a faucet handle controls a big flow of water.\n\n' +
          'In ' + A.lessonLink('bjt-biasing', 'transistor biasing') + ' you set up a transistor with DC voltages so that it sits quietly at its ' + gl('Q-point') + ', in the middle of the [[active region]]. This lesson adds the signal. The idea is simple: the input wiggles the base voltage a little, the collector current follows, and the collector resistor turns that changing current into a large changing voltage.',
      },
      { type: 'text', md: '## A small signal riding on the bias' },
      { type: 'figure', svg: ceSvg(), caption: 'The common-emitter amplifier. $R_1$ and $R_2$ bias the base, $R_E$ stabilizes the Q-point and $C_E$ bypasses it for AC. $C_1$ and $C_2$ couple the signal in and out without disturbing the DC voltages.' },
      {
        type: 'text',
        md:
          'The [[common-emitter amplifier]] gets its name because the emitter is **common** to the input and the output: the signal goes in at the base and comes out at the collector, and as far as AC is concerned the emitter is tied to ground.\n\n' +
          'Every voltage in the circuit is a DC value with a small AC wiggle on top. Engineers keep them apart with a naming rule: capital letters with capital subscripts ($V_{CE}$, $I_C$) for DC, small letters with small subscripts ($v_{ce}$, $i_c$) for the AC part alone, and small letters with capital subscripts ($v_{CE}$) for the total. So $v_{CE} = V_{CE} + v_{ce}$.\n\n' +
          'Three capacitors make the trick work. Each one is chosen so that its reactance is tiny at the signal frequency — a short circuit to AC — while it remains an open circuit to DC:\n\n' +
          '- The input [[coupling capacitor]] $C_1$ lets the signal reach the base without the source upsetting the base bias.\n' +
          '- The output coupling capacitor $C_2$ passes the amplified signal to the load but blocks the collector’s DC voltage.\n' +
          '- The emitter [[bypass capacitor]] $C_E$ shorts $R_E$ for AC, so the emitter stays at a fixed voltage while the signal flows. $R_E$ still does its DC job of stabilizing the bias.',
      },
      {
        type: 'sim',
        id: 'small-signal-inside',
        caption: 'Watch the operating point slide along the **AC load line** as the base current swings around $I_{BQ}$. A ±12 µA input becomes a ±1.2 mA collector swing and a few volts of $v_{CE}$ — moving the *opposite* way. Then move the Q-point toward either end and push the input until the output clips.',
      },
      { type: 'text', md: "## The emitter's AC resistance $r'_e$" },
      {
        type: 'text',
        md:
          'The base–emitter junction is a forward-biased diode, and the signal drives it directly. A diode does not have a fixed resistance: its current grows exponentially with voltage, so a small *change* in voltage gives a change in current that depends on how much current is already flowing. That ratio — a small voltage change divided by the current change it causes — is the junction’s [[AC emitter resistance]], written $r\'_e$.\n\n' +
          'At room temperature it comes out to a delightfully simple rule:',
      },
      {
        type: 'formula',
        tex: "r'_e = \\frac{25\\text{ mV}}{I_E}",
        caption: 'AC resistance of the base–emitter junction',
        where: [
          ["r'_e", 'AC emitter resistance (Ω), read “r-prime-e”'],
          ['25\\text{ mV}', 'the thermal voltage $kT/q$ at about 25 °C (some books use 26 mV)'],
          ['I_E', 'DC emitter current at the Q-point (A)'],
        ],
      },
      {
        type: 'text',
        md: "At $I_E$ = 1 mA, $r'_e$ = 25 Ω; at 2.5 mA it is 10 Ω. It is small, and it depends only on the bias current — not on which transistor you use. That is why the first step in any amplifier calculation is the DC analysis: you cannot know $r'_e$ until you know $I_E$.",
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: "A transistor is biased at $I_E$ = 2 mA. What is its AC emitter resistance $r'_e$?",
          answer: 12.5,
          calc: '25e-3/2e-3',
          unit: 'Ω',
          explain: "$r'_e = 25\\text{ mV} / 2\\text{ mA} = 12.5$ Ω.",
        },
      },
      { type: 'text', md: '## The AC equivalent circuit' },
      {
        type: 'text',
        md:
          'To find what happens to the signal alone, redraw the circuit as the signal sees it:\n\n' +
          '1. **Short every coupling and bypass capacitor** — at the signal frequency their reactance is negligible.\n' +
          '2. **Short the DC supply to ground.** An ideal supply holds its voltage fixed, so it has no AC voltage on it: $+V_{CC}$ is an AC ground.\n\n' +
          'Now $R_1$ and $R_2$ both run from the base to ground, so they appear **in parallel**. $R_C$ runs from the collector to (AC) ground, and so does the load $R_L$ through $C_2$ — they too are in parallel. Their combination is the **AC collector resistance** $r_c = R_C \\parallel R_L$. The bypassed emitter is grounded.',
      },
      { type: 'figure', svg: acEqSvg(), caption: "AC equivalent circuit. The transistor is modeled as $r'_e$ between base and emitter plus a current source $i_c \\approx i_e$ at the collector. The whole input voltage appears across $r'_e$." },
      { type: 'text', md: '## Voltage gain' },
      {
        type: 'text',
        md:
          'With the emitter at AC ground, the input voltage sits straight across $r\'_e$, so the emitter current changes by $i_e = v_{in}/r\'_e$. Almost all of it reaches the collector ($i_c \\approx i_e$) and flows through $r_c$, producing $v_{out} = -i_c r_c$. Divide one by the other and the transistor’s own properties drop out — only two resistances remain:',
      },
      {
        type: 'formula',
        tex: "A_v = \\frac{v_{out}}{v_{in}} = -\\frac{r_c}{r'_e} \\qquad r_c = R_C \\parallel R_L",
        caption: '[[Voltage gain]] of a common-emitter stage with the emitter fully bypassed',
        where: [
          ['A_v', 'voltage gain (no unit); the minus sign means the output is inverted'],
          ['r_c', 'AC collector resistance: $R_C$ in parallel with the load (just $R_C$ with no load) (Ω)'],
          ["r'_e", 'AC emitter resistance, 25 mV / $I_E$ (Ω)'],
        ],
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Why the output is upside down',
        md: 'When the input goes positive, more collector current flows, more voltage is dropped across $R_C$, and the collector voltage **falls**. The output is a magnified copy of the input turned upside down — a 180° [[phase inversion]]. That is what the minus sign in $A_v$ records.',
      },
      {
        type: 'example',
        title: 'A complete common-emitter stage',
        problem: 'A stage like the figure has $V_{CC}$ = 10 V, $R_1$ = 33 kΩ, $R_2$ = 6.8 kΩ, $R_C$ = 2.7 kΩ, $R_E$ = 680 Ω (bypassed) and β = 150. Find $I_E$, $r\'_e$ and the voltage gain (a) with no load and (b) with a 10 kΩ load.',
        steps: [
          'DC first. The divider gives $V_B \\approx 10 \\times \\frac{6.8}{33 + 6.8} = 1.71$ V (the base current is small enough to ignore here), so $V_E = 1.71 - 0.7 = 1.01$ V and $I_E = 1.01\\text{ V}/680\\text{ Ω} = 1.48$ mA.',
          "$r'_e = 25\\text{ mV}/1.48\\text{ mA} = 16.9$ Ω.",
          'The collector sits at $V_C = 10 - 1.48\\text{ mA} \\times 2.7\\text{ kΩ} = 6.0$ V, so $V_{CE} = 6.0 - 1.01 \\approx 5.0$ V: comfortably in the active region.',
          "(a) No load: $r_c = R_C = 2.7$ kΩ, so $A_v = -2700/16.9 = -160$.",
          '(b) With $R_L$ = 10 kΩ: $r_c = 2.7\\text{ k} \\parallel 10\\text{ k} = 2.13$ kΩ, so $A_v = -2130/16.9 = -126$.',
        ],
        answer: "$I_E$ ≈ 1.48 mA, $r'_e$ ≈ 16.9 Ω; gain −160 unloaded and −126 with the 10 kΩ load",
      },
      { type: 'text', md: '## Swamping: trading gain for stability' },
      {
        type: 'text',
        md:
          'A gain of 160 sounds wonderful, but it rests on $r\'_e$, and $r\'_e$ is not a reliable number. It shifts with temperature and with the bias current — and, worse, it changes *during* the signal: on the positive peak $I_E$ is larger and $r\'_e$ smaller, so the gain is higher on one half-cycle than on the other. Large inputs come out distorted. Try it on the bench below with the bypass capacitor in place and 20 mV in.\n\n' +
          'The cure is to leave a little emitter resistance **unbypassed**: split $R_E$ into $R_{E1}$, which stays in the AC path, and $R_{E2}$, which $C_E$ bypasses. $R_{E1}$ is a [[swamping resistor]]. Once it is several times larger than $r\'_e$, it “swamps” it and sets the gain on its own:',
      },
      {
        type: 'formula',
        tex: "A_v = -\\frac{r_c}{r'_e + R_{E1}} \\approx -\\frac{r_c}{R_{E1}}",
        caption: 'Gain of a swamped (partly bypassed) common-emitter stage',
        where: [
          ['R_{E1}', 'unbypassed part of the emitter resistance (Ω); with no bypass capacitor at all, the whole of $R_E$'],
          ['r_c', '$R_C \\parallel R_L$ (Ω)'],
        ],
      },
      {
        type: 'compare',
        items: [
          { title: 'Fully bypassed', md: "- Gain $r_c/r'_e$: high (often 100–300)\n- Changes with temperature and from part to part\n- Distorts as soon as the input is more than a few millivolts\n- Low input impedance ($\\beta r'_e$ at the base)" },
          { title: 'Swamped with $R_{E1}$', md: "- Gain $\\approx r_c/R_{E1}$: lower (typically 5–20)\n- Set by two resistors, so stable and predictable\n- Handles inputs of hundreds of millivolts cleanly\n- Much higher input impedance, $\\beta(r'_e + R_{E1})$" },
        ],
      },
      {
        type: 'sim',
        id: 'ce-amplifier',
        caption: 'A real-looking bench: generator, voltmeter readouts and a two-channel scope. Measure the gain as $V_{out(pp)}/V_{in(pp)}$ with $C_E$ in, then remove it, then add a swamping resistor, and compare each with the formulas. Switch CH2 to DC coupling to see the output riding on the collector’s DC voltage.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: "A stage has $r_c$ = 3.3 kΩ and $r'_e$ = 20 Ω. A 180 Ω swamping resistor is added (the rest of $R_E$ stays bypassed). What happens to the voltage gain?",
          choices: ['It stays at about 165', 'It falls from about 165 to about 16.5', 'It falls only a little, from about 165 to about 147', 'It rises, because the emitter resistance is larger'],
          answer: 1,
          explain: "Before: $3300/20 = 165$. After: $3300/(20 + 180) = 16.5$. Ten times less gain — but now the gain depends mostly on two resistors, so it hardly changes when $r'_e$ does. (The shortcut $r_c/R_{E1} = 3300/180 = 18.3$ is about 10 % high here, because $r'_e$ is not yet negligible beside 180 Ω; keep $r'_e$ in the sum unless $R_{E1}$ is at least ten times larger.)",
        },
      },
      { type: 'text', md: '## Input impedance, source resistance and loading' },
      {
        type: 'text',
        md:
          'A signal source must push current into the amplifier, so it sees a resistance — the stage’s [[input impedance]]. Looking into the base, the AC emitter resistance appears **β times larger**, because only $1/\\beta$ of the emitter current comes from the base. The divider resistors are in parallel with that:',
      },
      {
        type: 'formula',
        tex: "Z_{in(base)} = \\beta\\,(r'_e + R_{E1}) \\qquad Z_{in} = R_1 \\parallel R_2 \\parallel Z_{in(base)} \\qquad Z_{out} \\approx R_C",
        caption: 'Input and output impedance of a common-emitter stage',
        where: [
          ['Z_{in(base)}', 'AC resistance looking into the base (Ω); $R_{E1}$ = 0 when fully bypassed'],
          ['Z_{in}', 'input impedance of the whole stage, as the source sees it (Ω)'],
          ['Z_{out}', '[[output impedance]]: the collector resistor, since the collector behaves like a current source (Ω)'],
          ['\\beta', 'AC current gain of the transistor'],
        ],
      },
      {
        type: 'text',
        md:
          'Both impedances matter because real stages are connected to other things:\n\n' +
          '- **At the input**, the source’s own resistance $R_s$ and $Z_{in}$ form a voltage divider. Only $v_s \\cdot Z_{in}/(Z_{in} + R_s)$ actually reaches the base.\n' +
          '- **At the output**, the load appears in parallel with $R_C$ and lowers $r_c$ — the [[loading effect]] you met with dividers. When one stage drives another, the second stage’s $Z_{in}$ *is* the first stage’s load.',
      },
      {
        type: 'example',
        title: 'Input impedance and overall gain',
        problem: 'For the stage in the first example (β = 150, $r\'_e$ = 16.9 Ω, $R_1 \\parallel R_2$ = 5.64 kΩ, loaded gain −126), find $Z_{in}$. The stage is driven by a source with $v_s$ = 5 mV peak and $R_s$ = 1 kΩ. What output voltage appears across the 10 kΩ load?',
        steps: [
          "$Z_{in(base)} = 150 \\times 16.9 = 2.54$ kΩ.",
          '$Z_{in} = 5.64\\text{ k} \\parallel 2.54\\text{ k} = 1.75$ kΩ.',
          'The source divider: $v_{in} = 5\\text{ mV} \\times \\frac{1.75}{1.75 + 1} = 3.18$ mV reaches the base.',
          '$v_{out} = 126 \\times 3.18\\text{ mV} = 0.40$ V peak (inverted).',
          'Overall, from source to load, the gain is $0.40/0.005 = 80$ — a third of the stage gain was lost at the input.',
        ],
        answer: '$Z_{in}$ ≈ 1.75 kΩ; about 0.40 V peak at the load (overall gain ≈ 80)',
      },
      {
        type: 'steps',
        title: 'Analyzing a common-emitter stage',
        items: [
          { title: 'DC analysis', md: 'Open all capacitors. Find $V_B$, $V_E$, $I_E$, $V_C$ and check that $V_{CE}$ leaves the transistor in the active region.' },
          { title: "Find $r'_e$", md: "$r'_e = 25\\text{ mV}/I_E$." },
          { title: 'Draw the AC equivalent', md: 'Short the capacitors and the supply. Combine $R_1 \\parallel R_2$ and $r_c = R_C \\parallel R_L$; note which part of $R_E$ is left unbypassed.' },
          { title: 'Gain', md: "$A_v = -r_c/(r'_e + R_{E1})$." },
          { title: 'Impedances and loading', md: "$Z_{in} = R_1 \\parallel R_2 \\parallel \\beta(r'_e + R_{E1})$; scale by $Z_{in}/(Z_{in} + R_s)$ for the source. $Z_{out} \\approx R_C$." },
        ],
      },
      { type: 'text', md: '## The AC load line and clipping' },
      {
        type: 'text',
        md:
          'The ' + gl('DC load line') + ' shows the Q-points the circuit allows; its slope is set by $R_C + R_E$. The signal, though, sees a *different* resistance in the collector circuit: $r_c = R_C \\parallel R_L$, with the bypassed $R_E$ gone. So during the signal the operating point moves along a steeper line through Q — the [[AC load line]]. Its two ends are where the transistor reaches saturation and cutoff on the signal’s peaks:',
      },
      {
        type: 'formula',
        tex: 'i_{c(sat)} = I_{CQ} + \\frac{V_{CEQ}}{r_c} \\qquad v_{ce(off)} = V_{CEQ} + I_{CQ}\\, r_c',
        caption: 'End points of the AC load line',
        where: [
          ['I_{CQ}, V_{CEQ}', 'collector current and collector–emitter voltage at the Q-point'],
          ['r_c', 'AC collector resistance (Ω)'],
        ],
      },
      { type: 'figure', svg: loadLineSvg(), caption: 'Load lines for the example stage with its 10 kΩ load. The AC load line is steeper than the DC one. From Q the output can fall 4.99 V before saturation but rise only $I_{CQ} r_c$ = 3.15 V before cutoff, so the largest clean swing is ±3.15 V.' },
      {
        type: 'text',
        md:
          'The output can swing down by about $V_{CEQ}$ before the transistor saturates, and up by $I_{CQ} r_c$ before it cuts off. Whichever is **smaller** limits the clean output; beyond it the waveform is flattened — [[clipping]]. Twice the smaller value is the maximum peak-to-peak output, often called the MPP:',
      },
      {
        type: 'formula',
        tex: 'MPP = 2 \\times \\text{smaller of } \\left(V_{CEQ},\\; I_{CQ}\\, r_c\\right)',
        caption: 'Maximum undistorted peak-to-peak output (ignoring the few tenths of a volt of $V_{CE(sat)}$)',
        where: [['MPP', 'largest unclipped output, peak to peak (V)']],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Reading the clipped side',
        md: 'Because the output is inverted, **cutoff** (transistor off, collector up at its highest) flattens the **top** of $v_{out}$, and **saturation** flattens the **bottom**. A Q-point exactly in the middle of the AC load line — $V_{CEQ} = I_{CQ} r_c$ — clips both sides at once and gives the biggest possible swing.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Polarized coupling capacitors',
        md: 'Coupling and bypass capacitors are often electrolytics. Fit them the right way around: the **+** lead goes to the more positive DC voltage (for $C_2$, the collector side; for $C_E$, the emitter). A reversed electrolytic leaks, heats up and can burst.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistakes',
        md:
          "- **Skipping the DC analysis.** $r'_e$ comes from $I_E$; guess the bias and every AC figure after it is wrong.\n" +
          "- **Mixing up $R_E$ and $r'_e$.** $R_E$ is a real resistor of hundreds of ohms that sets the bias; $r'_e$ is the junction’s own few ohms. Only the *unbypassed* part of $R_E$ joins $r'_e$ in the gain formula.\n" +
          '- **Forgetting the load.** The gain uses $r_c = R_C \\parallel R_L$, not $R_C$ alone, as soon as anything is connected to the output.\n' +
          '- **Expecting the bypass capacitor to move the Q-point.** It changes only what the signal sees; the DC voltages stay put.\n' +
          '- **Mixing peak and peak-to-peak.** Compare like with like: a scope reads peak-to-peak, the MPP is peak-to-peak, the limits $V_{CEQ}$ and $I_{CQ} r_c$ are peak values.',
      },
      {
        type: 'reveal',
        title: 'Why not just use one enormous gain stage?',
        md: 'Practical amplifiers chain several modest stages instead. Each stage’s gain is limited by its own collector resistor and by the loading of the next stage; very high gain from one stage also means very low input impedance and lots of distortion. Two swamped stages of gain 15 give 225 with far better linearity than a single bypassed stage of gain 225. The overall gain of cascaded stages is the **product** of the loaded gains. Later, feedback (as in op-amps) is used to make the gain precise.',
      },
      { type: 'text', md: '## Build it yourself\n\nA common-emitter stage is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'ce-amplifier', height: 400 }, title: 'A common-emitter amplifier on the scope',
        caption: "These are not the values of the worked example: here $V_{CC}$ = 12 V, $R_1$ = 47 kΩ, $R_2$ = 10 kΩ, $R_C$ (R3) = 3.3 kΩ, the load (R5) is 10 kΩ and the 1 kΩ emitter resistor (R4) has **no bypass capacitor**. Hover over the transistor: about 1.3 mA and $V_{CE}$ ≈ 6.2 V, with the base at 2.0 V and the collector near 7.6 V. The gain is $r_c/(r'_e + R_E)$ = 2.48 kΩ / 1.02 kΩ ≈ 2.4: 0.2 V pp in, about 0.48 V pp out, upside down. Change R5 to 1 kΩ and the gain falls to about 0.75. Then set V1 to 2 mV and connect a 100 µF capacitor across R4: the gain jumps to about 125." },
      {
        type: 'keypoints',
        items: [
          'An amplifier uses a small AC signal to control power from the DC supply. The signal rides on the DC bias; coupling capacitors pass it in and out, and the bypass capacitor grounds the emitter for AC.',
          "$r'_e = 25\\text{ mV}/I_E$ — set by the bias current, not by the transistor type.",
          "AC equivalent: short the capacitors and the supply. Gain $A_v = -r_c/(r'_e + R_{E1})$, with $r_c = R_C \\parallel R_L$; the minus sign is the 180° phase inversion.",
          'A swamping resistor $R_{E1}$ lowers the gain but makes it stable and linear.',
          "$Z_{in} = R_1 \\parallel R_2 \\parallel \\beta(r'_e + R_{E1})$ and $Z_{out} \\approx R_C$. A source resistance and a load both reduce the overall gain.",
          'The AC load line is steeper than the DC one. Cutoff clips the top of $v_{out}$, saturation the bottom; MPP = 2 × smaller of $V_{CEQ}$ and $I_{CQ} r_c$.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: "A common-emitter stage is biased at $I_E$ = 1.25 mA with its emitter fully bypassed, and $R_C$ = 4.7 kΩ. What is the magnitude of its voltage gain with no load?",
        answer: 235,
        calc: [{ expr: '25e-3/1.25e-3', label: "$r'_e$" }, { expr: '4.7e3/Ans', label: "$|A_v| = R_C/r'_e$" }],
        tolerance: 0.02,
        explain: "$r'_e = 25\\text{ mV}/1.25\\text{ mA} = 20$ Ω, so $|A_v| = 4700/20 = 235$.",
      },
      {
        type: 'tf',
        q: 'Removing the emitter bypass capacitor from a common-emitter stage changes its DC Q-point.',
        answer: false,
        explain: 'A capacitor is an open circuit to DC, so the bias is the same with or without it. Only the AC gain changes — it drops to about $r_c/(r\'_e + R_E)$.',
      },
      {
        type: 'multi',
        q: 'Which of these **lower** the voltage gain of a bypassed common-emitter stage? Select all that apply.',
        choices: ['Connecting a smaller load resistor', 'Adding an unbypassed swamping resistor', 'Increasing the bias current $I_E$', 'Using a smaller collector resistor'],
        answer: [0, 1, 3],
        explain: "A smaller load or a smaller $R_C$ reduces $r_c$; a swamping resistor adds to $r'_e$ in the denominator. A larger $I_E$ makes $r'_e$ smaller, which **raises** the gain.",
      },
      {
        type: 'numeric',
        q: "A stage has $R_1 \\parallel R_2$ = 8 kΩ, β = 120, $r'_e$ = 15 Ω and a 100 Ω swamping resistor (the rest of $R_E$ bypassed). What is the input impedance of the stage?",
        answer: 5064,
        calc: [{ expr: '120*(15+100)', label: '$Z_{in(base)}$' }, { expr: 'par(8e3,Ans)', label: '$Z_{in}$ = 8 kΩ ∥ $Z_{in(base)}$' }],
        unit: 'Ω',
        tolerance: 0.02,
        explain: "$Z_{in(base)} = 120 \\times (15 + 100) = 13.8$ kΩ. Then $Z_{in} = 8\\text{ k} \\parallel 13.8\\text{ k} = \\frac{8 \\times 13.8}{8 + 13.8} = 5.06$ kΩ. The divider, not the transistor, now limits the input impedance.",
      },
      {
        type: 'match',
        q: 'Match each part of the common-emitter stage with its job.',
        pairs: [
          ['$C_1$', 'Passes the signal to the base without upsetting the bias'],
          ['$C_E$', 'Makes the emitter an AC ground'],
          ['$R_{E1}$', 'Swamps $r\'_e$ to stabilize the gain'],
          ['$R_1$ and $R_2$', 'Set the DC base voltage'],
        ],
        explain: 'The capacitors steer the AC signal; the resistors set the DC conditions — except $R_{E1}$, which is deliberately left in the AC path.',
      },
      {
        type: 'order',
        q: 'Put the steps for finding the loaded gain of a common-emitter stage in order.',
        items: ['Find the DC emitter current $I_E$', "Calculate $r'_e = 25\\text{ mV}/I_E$", 'Draw the AC equivalent circuit', 'Combine $R_C$ and $R_L$ into $r_c$', "Divide $r_c$ by $r'_e + R_{E1}$"],
        explain: "Everything AC depends on the DC bias, because $r'_e$ is set by $I_E$.",
      },
      {
        type: 'mcq',
        q: 'At the Q-point $V_{CEQ}$ = 6 V and $I_{CQ}$ = 2 mA, and the AC collector resistance is $r_c$ = 1.5 kΩ. What is the largest undistorted output swing, and which limit is reached first?',
        choices: ['12 V pp, saturation first', '6 V pp, cutoff first', '6 V pp, saturation first', '3 V pp, cutoff first'],
        answer: 1,
        explain: '$I_{CQ} r_c = 3$ V and $V_{CEQ} = 6$ V. The smaller, 3 V, sets the limit: MPP = 6 V pp, and the transistor reaches **cutoff** first (the top of the output flattens).',
      },
      {
        type: 'text',
        q: 'What is the name of the resistor left unbypassed in the emitter circuit to stabilize the gain and reduce distortion? (one or two words)',
        answer: ['swamping resistor', 'swamping', 'swamping resistance', 'RE1'],
        explain: "A **swamping resistor** ($R_{E1}$) is made several times larger than $r'_e$, so the gain becomes about $r_c/R_{E1}$ — independent of the transistor.",
      },
      { type: 'gen', exercise: 'amp-ce-gain' },
      { type: 'gen', exercise: 'amp-ce-loaded' },
    ],
  });
})();
