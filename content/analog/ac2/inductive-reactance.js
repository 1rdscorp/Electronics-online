/* AC networks — lesson: Inductive reactance and RL circuits */
(function () {
  'use strict';
  const S = EL.ac2Svg;
  const C = S.c;

  /** Current through a coil and the voltage across it: the voltage peaks where the current is steepest. */
  function leadSvg(nw) {
    const W = nw ? 360 : 580;
    const X0 = nw ? 26 : 60;
    const SX = nw ? 262 : 400;
    const X = (t) => X0 + t * SX;
    const Y0 = 146;
    const A = nw ? 72 : 78;
    const pts = (fn) => {
      const out = [];
      for (let i = 0; i <= 250; i++) {
        const t = (i / 250) * 1.25;
        out.push([X(t), Y0 - A * fn(t)]);
      }
      return out;
    };
    const i = (t) => Math.sin(2 * Math.PI * t);
    const v = (t) => Math.cos(2 * Math.PI * t);
    let b = '';
    b += S.line(X0 - 10, Y0, W - 10, Y0, C.line, 1.2);
    b += S.line(X0, 50, X0, 245, C.line, 1.2);
    b += S.t(W - 12, Y0 + 18, 'time', C.muted, 'end', 12, 500);
    b += S.poly(pts(v), C.field, 3);
    b += S.poly(pts(i), C.analog, 3);
    // tangent at the zero crossing of i (t = 0.5, falling) and at its peak (t = 0.25)
    const tz = 0.5;
    const sl = (2 * Math.PI * A) / SX; // screen slope of i at its falling zero crossing (y grows downward)
    const tl = nw ? 24 : 34;
    b += S.line(X(tz) - tl, Y0 - sl * tl, X(tz) + tl, Y0 + sl * tl, C.ink, 1.6, '5 4');
    b += S.line(X(0.25) - 44, Y0 - A, X(0.25) + 44, Y0 - A, C.ink, 1.6, '5 4');
    b += S.dot(X(0.25), Y0 - A, C.analog, 4.5);
    b += S.dot(X(0.25), Y0, C.field, 4.5);
    b += S.dot(X(tz), Y0, C.analog, 4.5);
    b += S.dot(X(tz), Y0 + A, C.field, 4.5);
    b += S.t(X(0.25), Y0 - A - 14, 'i at its peak: not changing', C.ink, 'middle', 12, 600);
    b += S.t(X(0.25) - 8, Y0 + 22, S.sub('v', 'L', ' = 0'), C.field, 'end', 13);
    b += S.t(X(tz), Y0 + A + 24, S.sub('v', 'L', ' at its (negative) peak'), C.field, 'middle', 12.5);
    b += S.t(X(tz) + (nw ? 28 : 40), Y0 - 34, 'i changing fastest', C.ink, 'start', 12, 600);
    // the 90° lead bracket: v peaks at t = 1, i peaks a quarter cycle later at t = 1.25
    b += S.line(X(1), 34, X(1.25), 34, C.muted, 1.4);
    b += S.line(X(1), 29, X(1), 39, C.muted, 1.4) + S.line(X(1.25), 29, X(1.25), 39, C.muted, 1.4);
    b += S.t(nw ? X(1.25) : (X(1) + X(1.25)) / 2, 24, '¼ cycle = 90°', C.muted, nw ? 'end' : 'middle', 12, 600);
    b += S.t(X(1) - 10, Y0 - A - 6, S.sub('v', 'L'), C.field, 'end', 14);
    b += S.t(X(0.06), Y0 - A * 0.62, 'i', C.analog, 'start', 15, 700);
    const lx = nw ? 30 : 150;
    b += S.line(lx, 282, lx + 20, 282, C.analog, 3) + S.t(lx + 26, 286, 'current i', C.ink, 'start', 12, 500);
    b += S.line(lx + 150, 282, lx + 170, 282, C.field, 3) + S.t(lx + 176, 286, 'coil voltage ' + S.sub('v', 'L'), C.ink, 'start', 12, 500);
    return S.svg(W, 298, 'Current through an inductor and the voltage across it: the voltage peaks where the current changes fastest, a quarter cycle before the current peaks', b);
  }

  /** Series RL: voltage triangle and impedance triangle. */
  function trianglesSvg(narrow) {
    const tri = (ox, oy, w, h, labA, labB, labC, colA, colB, title) => {
      let b = '';
      b += S.path('M' + ox + ' ' + oy + ' L' + (ox + w) + ' ' + oy + ' L' + (ox + w) + ' ' + (oy - h) + ' Z', 'none', 0, 'var(--c-accent)').replace('fill:var(--c-accent)', 'fill:var(--c-accent);opacity:.08');
      b += S.arrow(ox, oy, ox + w, oy, colA, 3.2);
      b += S.arrow(ox + w, oy, ox + w, oy - h, colB, 3.2);
      b += S.arrow(ox, oy, ox + w, oy - h, C.accent, 3.2);
      b += S.path('M' + (ox + w - 13) + ' ' + oy + ' v-13 h13', C.muted, 1.2);
      const ang = Math.atan2(h, w);
      const r = 48;
      b += S.path('M' + (ox + r) + ' ' + oy + ' A' + r + ' ' + r + ' 0 0 0 ' + (ox + r * Math.cos(ang)).toFixed(1) + ' ' + (oy - r * Math.sin(ang)).toFixed(1), C.ink, 1.4);
      b += S.t(ox + r + 12, oy - 9, 'θ', C.ink, 'start', 15, 700);
      b += S.t(ox + w / 2, oy + 22, labA, colA, 'middle', 14);
      b += S.t(ox + w + 10, oy - h / 2 + 5, labB, colB, 'start', 14);
      b += S.t(ox + w / 2 - 14, oy - h / 2 - 12, labC, C.accent, 'end', 14);
      b += S.t(ox + w / 2, oy - h - 22, title, C.muted, 'middle', 12.5, 700);
      return b;
    };
    const one = (dx, dy) =>
      tri(dx + 30, dy + 190, 175, 157, S.sub('V', 'R', ' = I·R'), S.sub('V', 'L', ' = I·X') + '<tspan dy="4" style="font-size:0.78em">L</tspan>', 'V (source)', C.analog, C.field, 'VOLTAGE TRIANGLE');
    const two = (dx, dy) =>
      tri(dx + 30, dy + 190, 175, 157, 'R', S.sub('X', 'L'), 'Z', C.analog, C.field, 'IMPEDANCE TRIANGLE (÷ I)');
    if (narrow) return S.svg(330, 470, 'Voltage triangle and impedance triangle of a series RL circuit', one(20, 10) + two(20, 245));
    return S.svg(640, 245, 'Voltage triangle and impedance triangle of a series RL circuit', one(10, 10) + two(330, 10));
  }

  /** Parallel RL: branch currents and their phasor sum. */
  function currentsSvg(nw) {
    let b = '';
    // circuit
    b += S.ac(40, 110, 16);
    b += S.line(40, 40, 40, 94) + S.line(40, 126, 40, 180);
    b += S.line(40, 40, 200, 40) + S.line(40, 180, 200, 180);
    b += S.res(120, 40, 120, 180, C.analog);
    b += S.ind(200, 40, 200, 180, C.field);
    b += S.dot(120, 40) + S.dot(120, 180);
    b += S.t(135, 115, 'R', C.analog, 'start', 15, 700);
    b += S.t(214, 115, 'L', C.field, 'start', 15, 700);
    b += S.arrow(60, 32, 100, 32, C.accent, 2, 9);
    b += S.t(80, 24, S.sub('I', 'T'), C.accent, 'middle', 13);
    b += S.arrow(128, 58, 128, 84, C.analog, 2, 9) + S.t(150, 72, S.sub('I', 'R'), C.analog, 'start', 13);
    b += S.arrow(208, 58, 208, 84, C.field, 2, 9) + S.t(228, 72, S.sub('I', 'L'), C.field, 'start', 13);
    // phasors: V reference to the right, IR along it, IL straight down (lagging), IT the diagonal
    const ox = nw ? 50 : 330, oy = nw ? 250 : 60;
    b += S.arrow(ox, oy, ox + 200, oy, C.muted, 1.6, 9) + S.t(ox + 200, oy - 10, 'V (reference)', C.muted, 'end', 12, 600);
    b += S.arrow(ox, oy, ox + 130, oy, C.analog, 3.4);
    b += S.arrow(ox + 130, oy, ox + 130, oy + 120, C.field, 3.4);
    b += S.arrow(ox, oy, ox + 130, oy + 120, C.accent, 3.4);
    b += S.t(ox + 65, oy - 10, S.sub('I', 'R'), C.analog, 'middle', 14);
    b += S.t(ox + 140, oy + 64, S.sub('I', 'L'), C.field, 'start', 14) + S.t(ox + 140, oy + 82, 'lags V by 90°', C.field, 'start', 12, 500);
    b += S.t(ox + 48, oy + 92, S.sub('I', 'T'), C.accent, 'end', 14);
    const ang = Math.atan2(120, 130);
    b += S.path('M' + (ox + 40) + ' ' + oy + ' A40 40 0 0 1 ' + (ox + 40 * Math.cos(ang)).toFixed(1) + ' ' + (oy + 40 * Math.sin(ang)).toFixed(1), C.ink, 1.4);
    b += S.t(ox + 50, oy + 24, 'θ', C.ink, 'start', 14, 700);
    return S.svg(nw ? 320 : 580, nw ? 390 : 200, 'Parallel RL circuit and its current phasors: the resistor current is in phase with the voltage, the coil current lags by 90°, and the total is their phasor sum', b);
  }

  EL.lesson({
    id: 'inductive-reactance',
    subcategory: 'ac-circuits',
    title: 'Inductive reactance and RL circuits',
    summary: 'Why a coil’s opposition grows with frequency, why its voltage leads its current by 90°, and how to solve series and parallel RL circuits: impedance, phase angle, the voltage triangle, branch currents and the Q of a real coil.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain from the rate of change of current why $X_L = 2\\pi f L$ and why $v_L$ leads $i$ by 90°',
      'Solve a series RL circuit: $X_L$, $Z$, current, $V_R$, $V_L$ and the phase angle',
      'Solve a parallel RL circuit: branch currents, total current, impedance and phase angle',
      'Relate the RL time constant to the frequency at which $X_L = R$',
      'Describe a real coil as L plus winding resistance and calculate its Q',
    ],
    references: [
      { book: 'grob', where: 'Chapter 20, Inductive Reactance (20-1 to 20-4); Chapter 21, Inductive Circuits (21-1 to 21-6); Chapter 22, section 22-12' },
      { book: 'floyd', where: 'Chapter 11, section 11-5 (inductors in AC circuits); Chapter 12, RL Circuits (12-1 to 12-5)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.24.17 Alternating Current and Inductors to 2.24.20 Quality Factor)' },
    ],
    tags: ['inductive reactance', 'rl circuit', 'impedance', 'phase angle', 'q factor', 'choke'],
    blocks: [
      {
        type: 'text',
        md:
          'In the first look at [[inductor|inductors]] you met the coil’s opposition to AC, its [[inductive reactance]] $X_L$, and the rule that its current lags its voltage. This lesson takes both ideas apart properly and then puts a coil to work next to a resistor — which is what every real inductor is, because every coil is wound from wire with some resistance.\n\n' +
          'Start from the one fact that explains everything here: **the voltage across an inductor is proportional to how fast its current is changing**, $v_L = L\\,\\Delta i/\\Delta t$. Not to the current itself — to its rate of change.',
      },
      {
        type: 'figure',
        svg: leadSvg(false),
        svgNarrow: leadSvg(true),
        caption: 'Follow the current (orange). Where it crosses zero it is changing fastest, so the coil voltage (purple) is at a peak; where the current is at its peak it is momentarily flat, so the coil voltage is zero. The voltage curve is the current curve shifted a quarter cycle earlier.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Two consequences of “voltage follows the rate of change”',
        md:
          '* **The voltage leads the current by 90°.** The current’s steepest point (its zero crossing) comes a quarter cycle before its peak, so the voltage peak arrives a quarter cycle ahead of the current peak. The memory aid **ELI** says it: in an inductor (L), E comes before I.\n' +
          '* **The opposition grows with frequency.** Double the frequency and the same current swing happens in half the time — twice the rate of change, twice the voltage. Seen from the source, the coil passes half the current: its reactance has doubled.',
      },
      {
        type: 'formula',
        tex: 'X_L = 2\\pi f L = \\omega L',
        caption: 'Inductive reactance',
        where: [
          ['X_L', 'inductive reactance, in ohms (Ω)'],
          ['f', 'frequency, in hertz (Hz)'],
          ['L', 'inductance, in henrys (H)'],
          ['\\omega', 'angular frequency $2\\pi f$, in radians per second'],
        ],
      },
      {
        type: 'reveal',
        title: 'Where the 2π comes from',
        md:
          'Let the current be $i = I_p \\sin(\\omega t)$. Its steepest slope, at the zero crossing, is $\\omega I_p$ amperes per second (the slope of $\\sin$ at zero is 1, scaled by $\\omega$ and $I_p$). So the peak coil voltage is $V_p = L \\cdot \\omega I_p$, and the ratio of peak voltage to peak current — the reactance — is $\\omega L = 2\\pi f L$. The same ratio holds for rms values, so $X_L = V_L / I_L$ with both in rms.',
      },
      {
        type: 'table',
        head: ['Frequency', '$X_L$ of a 10 mH coil', 'What the coil looks like'],
        rows: [
          ['60 Hz (power line)', '3.77 Ω', 'Almost a short circuit'],
          ['1 kHz (audio)', '62.8 Ω', 'A modest opposition'],
          ['10 kHz', '628 Ω', 'Comparable to typical resistors'],
          ['100 kHz', '6.28 kΩ', 'A large opposition'],
          ['1 MHz (radio)', '62.8 kΩ', 'Nearly an open circuit'],
        ],
        caption: 'Reactance is directly proportional to frequency: each tenfold rise in f multiplies $X_L$ by ten.',
      },
      {
        type: 'text',
        md:
          'Reactances of coils that are not magnetically coupled combine exactly like resistances: in series they add, $X_{LT} = X_{L1} + X_{L2}$; in parallel the reciprocals add. That works because every one of them has its voltage at +90° to its current, so they all point the same way. (Mixing **different** kinds of opposition — R with $X_L$, or $X_L$ with $X_C$ — is where angles come in.)',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'What is the reactance of a 47 mH inductor at 400 Hz?',
          answer: 118.1,
          unit: 'Ω',
          tolerance: 0.02,
          calc: '2*pi*400*47e-3',
          explain: '$X_L = 2\\pi f L = 2\\pi \\times 400 \\times 0.047 = 118$ Ω.',
        },
      },
      { type: 'text', md: '## Series RL: one current, two voltages at right angles' },
      {
        type: 'text',
        md:
          'Put a resistor in series with the coil. The **current** is the one thing both share, so use it as the reference. The resistor voltage $V_R = I R$ is in phase with that current; the coil voltage $V_L = I X_L$ leads it by 90°. Because their peaks happen at different moments, the two voltages do **not** simply add up to the source voltage — they add as [[phasor|phasors]], at right angles, like the two sides of a right-angled triangle.',
      },
      {
        type: 'sim',
        id: 'rl-circuit',
        params: { mode: 'series' },
        caption: 'A series RL circuit on a 10 V rms source. Raise the frequency and watch $X_L$ grow, the current fall, and the source voltage swing round toward $V_L$. The phasors rotate; their projections are the waveforms.',
      },
      { type: 'figure', svg: trianglesSvg(false), svgNarrow: trianglesSvg(true), caption: 'Divide every side of the voltage triangle by the common current and you get the impedance triangle. θ is the angle by which the source voltage leads the current.' },
      {
        type: 'formula',
        tex: 'Z = \\sqrt{R^2 + X_L^2} \\qquad \\theta = \\arctan\\frac{X_L}{R} \\qquad V = \\sqrt{V_R^2 + V_L^2}',
        caption: 'Series RL circuit',
        where: [
          ['Z', '[[impedance]]: the total opposition, in ohms; $I = V/Z$'],
          ['\\theta', '[[phase angle]] by which the source voltage leads the current (0° to 90°)'],
          ['V_R, V_L', 'resistor and coil voltages, $I R$ and $I X_L$'],
        ],
      },
      {
        type: 'example',
        title: 'Solving a series RL circuit',
        problem: 'A 680 Ω resistor and a 100 mH coil (treat it as ideal) are in series across a 10 V rms, 1 kHz supply. Find $X_L$, Z, the current, both component voltages and the phase angle.',
        steps: [
          '$X_L = 2\\pi \\times 1000 \\times 0.1 = 628.3$ Ω.',
          '$Z = \\sqrt{680^2 + 628.3^2} = \\sqrt{462\\,400 + 394\\,800} = 925.8$ Ω.',
          '$I = V/Z = 10 / 925.8 = 10.80$ mA rms.',
          '$V_R = I R = 10.80 \\text{ mA} \\times 680 = 7.34$ V and $V_L = I X_L = 10.80 \\text{ mA} \\times 628.3 = 6.79$ V.',
          'Check: $7.34 + 6.79 = 14.1$ V is **more** than the supply — that is expected, because they are not in phase. $\\sqrt{7.34^2 + 6.79^2} = 10.0$ V. ✓',
          '$\\theta = \\arctan(628.3/680) = 42.7°$: the supply voltage leads the current by 42.7°.',
        ],
        answer: '$X_L = 628$ Ω, $Z = 926$ Ω, $I = 10.8$ mA, $V_R = 7.34$ V, $V_L = 6.79$ V, θ = 42.7°',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Read the triangle before you calculate',
        md: 'Whichever of R and $X_L$ is larger takes the larger share of the voltage, and the angle leans toward it: mostly R means θ near 0° (resistive), mostly $X_L$ means θ near 90° (inductive). Z is always bigger than either side but smaller than their sum.',
      },
      { type: 'text', md: '## Parallel RL: one voltage, two currents at right angles' },
      {
        type: 'text',
        md:
          'In parallel the **voltage** is shared, so it becomes the reference. The resistor current $I_R = V/R$ is in phase with it; the coil current $I_L = V/X_L$ lags it by 90°. The supply current is their phasor sum. The total current is always less than $I_R + I_L$, and the parallel combination always has a smaller impedance than either branch alone.',
      },
      { type: 'figure', svg: currentsSvg(false), svgNarrow: currentsSvg(true), caption: 'In a parallel RL circuit the current triangle replaces the voltage triangle. The total current lags the supply voltage by θ.' },
      {
        type: 'formula',
        tex: 'I_T = \\sqrt{I_R^2 + I_L^2} \\qquad \\theta = -\\arctan\\frac{I_L}{I_R} \\qquad Z = \\frac{V}{I_T}',
        caption: 'Parallel RL circuit (θ is negative: the total current lags the voltage)',
        where: [
          ['I_R, I_L', 'branch currents $V/R$ and $V/X_L$'],
          ['I_T', 'total current from the source'],
          ['Z', 'equivalent impedance of the parallel pair'],
        ],
      },
      {
        type: 'sim',
        id: 'rl-circuit',
        params: { mode: 'parallel', R: 1000, L: 0.05, f: 2000 },
        caption: 'The same parts in parallel. Now the voltage is the reference and the coil current lags it. Lower the frequency and the coil current grows until it swamps the resistor current.',
      },
      {
        type: 'example',
        title: 'Solving a parallel RL circuit',
        problem: 'A 1 kΩ resistor and a 50 mH coil are in parallel across 12 V rms at 2 kHz. Find the branch currents, the total current, the impedance and the phase angle.',
        steps: [
          '$X_L = 2\\pi \\times 2000 \\times 0.05 = 628.3$ Ω.',
          '$I_R = 12 / 1000 = 12.0$ mA (in phase with V) and $I_L = 12 / 628.3 = 19.1$ mA (lagging by 90°).',
          '$I_T = \\sqrt{12.0^2 + 19.1^2} = 22.6$ mA — less than the 31.1 mA you would get by simple addition.',
          '$Z = 12 \\text{ V} / 22.6 \\text{ mA} = 532$ Ω, smaller than either 1 kΩ or 628 Ω.',
          '$\\theta = -\\arctan(19.1/12.0) = -57.9°$: the total current lags the supply voltage by 57.9°.',
        ],
        answer: '$I_R = 12.0$ mA, $I_L = 19.1$ mA, $I_T = 22.6$ mA, $Z = 532$ Ω, θ = −57.9°',
      },
      {
        type: 'compare',
        items: [
          { title: 'Series RL', md: '* Same **current** everywhere — the reference phasor\n* Voltages add as phasors: $V^2 = V_R^2 + V_L^2$\n* $Z = \\sqrt{R^2 + X_L^2}$ — larger than either part\n* As f rises: $X_L$ grows, I falls, θ grows toward +90°' },
          { title: 'Parallel RL', md: '* Same **voltage** across both — the reference phasor\n* Currents add as phasors: $I_T^2 = I_R^2 + I_L^2$\n* $Z = V/I_T$ — smaller than either branch\n* As f rises: $I_L$ shrinks, $I_T$ falls toward $I_R$, θ moves toward 0°' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A resistor and a coil are in **parallel** across a fixed AC voltage. The frequency is raised. What happens?',
          choices: ['The total current rises and the circuit becomes more inductive', 'The total current falls and the circuit becomes more resistive', 'Nothing changes, because the resistor current is fixed', 'The coil current rises because $X_L$ grows'],
          answer: 1,
          explain: 'A higher frequency raises $X_L$, so the coil current $V/X_L$ shrinks. The resistor current stays the same, so the total falls toward $I_R$ and the angle moves toward 0° — more resistive.',
        },
      },
      { type: 'text', md: '## The time constant, seen in AC terms' },
      {
        type: 'text',
        md:
          'An RL circuit has a [[time constant]] $\\tau = L/R$ for switching transients. In AC terms the same two parts have a special frequency where $X_L$ equals R. There $V_R = V_L = 0.707\\,V$ in a series circuit and the phase angle is exactly 45°:',
      },
      {
        type: 'formula',
        tex: 'X_L = R \\quad\\text{when}\\quad f = \\frac{R}{2\\pi L} = \\frac{1}{2\\pi\\tau}',
        caption: 'The frequency at which reactance and resistance are equal',
        where: [
          ['\\tau', 'time constant $L/R$, in seconds'],
          ['f', 'the frequency where $X_L = R$ and θ = 45°'],
        ],
      },
      {
        type: 'text',
        md:
          'For the 680 Ω and 100 mH example, $\\tau = 147$ µs and this frequency is 1.08 kHz. Well below it the coil hardly matters and the circuit is nearly resistive; well above it the coil takes almost all the voltage. A slow circuit (long τ) changes over at a low frequency, a fast one at a high frequency. This frequency is the **cutoff** of an RL filter — the subject of the lesson on [[low-pass filter|passive filters]].',
      },
      { type: 'text', md: '## Real coils: winding resistance and Q' },
      {
        type: 'text',
        md:
          'A real inductor is wound from copper wire, so it always has some resistance $r_s$ in series with its inductance: a real coil **is** a small series RL circuit. A good coil has a reactance much larger than its resistance. The ratio is the coil’s [[quality factor (Q)|quality factor]], Q:',
      },
      {
        type: 'formula',
        tex: 'Q = \\frac{X_L}{r_s}',
        caption: 'Q of a coil at a given frequency',
        where: [
          ['Q', 'quality factor (no unit) — how close the coil is to an ideal inductor'],
          ['r_s', 'series resistance of the winding (and other losses), in ohms'],
        ],
      },
      {
        type: 'example',
        title: 'The Q of an audio coil',
        problem: 'A 50 mH coil has a winding resistance of 12 Ω. What is its Q at 1 kHz, and what phase angle does it show?',
        steps: [
          '$X_L = 2\\pi \\times 1000 \\times 0.05 = 314.2$ Ω.',
          '$Q = 314.2 / 12 = 26.2$.',
          'As a series RL circuit, $\\theta = \\arctan(314.2/12) = 87.8°$ — close to, but not quite, the ideal 90°.',
        ],
        answer: 'Q ≈ 26, θ ≈ 87.8°',
      },
      {
        type: 'text',
        md:
          'Q depends on frequency. At low frequencies $X_L$ is small, so Q is small. Q rises with frequency until other losses — the core, the skin effect, the capacitance between turns — grow faster than $X_L$, and then it falls again. Typical values run from about 10 for an iron-cored audio choke to a few hundred for a good radio coil. Q becomes the central number in the [[resonance]] lesson.',
      },
      {
        type: 'reveal',
        title: 'Chokes: inductors used to block AC',
        md:
          'A coil placed in series to let DC (or low frequencies) through while blocking a higher frequency is called a choke. A useful rule is to make its reactance at least ten times the resistance it works against: then almost all of the AC is dropped across the choke. An audio-frequency choke has an iron core and henrys of inductance; a radio-frequency choke may be a few microhenrys on a ferrite bead. The same rule — reactance ten times the resistance — reappears for coupling and bypass capacitors.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Large inductors bite when the current is interrupted',
        md: 'Power-line chokes, motor windings and transformer primaries store energy in their magnetic field. Breaking their current suddenly — pulling a plug under load, or opening a test lead — can produce a voltage spike far above the supply and a visible arc. Switch off before disconnecting, and treat any line-powered circuit with large inductors as hazardous even when the supply voltage looks modest.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Grob’s Chapter 20 develops $X_L$ from the rate of change of current; Chapter 21 covers series and parallel RL circuits, the impedance triangle and the Q of a coil (section 21-5). Floyd’s Chapter 12 works through series and parallel RL circuits step by step, with phasor diagrams.',
      },
      {
        type: 'keypoints',
        items: [
          'The voltage across an inductor follows the **rate of change** of its current, so it peaks a quarter cycle before the current: $v_L$ leads $i$ by 90° (ELI).',
          '$X_L = 2\\pi f L$: reactance is proportional to both frequency and inductance.',
          'Series RL: shared current; $Z = \\sqrt{R^2 + X_L^2}$, $\\theta = \\arctan(X_L/R)$; the voltages add as phasors, not arithmetically.',
          'Parallel RL: shared voltage; $I_T = \\sqrt{I_R^2 + I_L^2}$, $Z = V/I_T$; the total current lags by $\\arctan(I_L/I_R)$.',
          '$X_L = R$ at $f = R/(2\\pi L) = 1/(2\\pi\\tau)$, where θ = 45°.',
          'A real coil is L in series with its winding resistance; $Q = X_L / r_s$ measures how close it is to ideal.',
        ],
      },
    ],
    quiz: [
      { type: 'numeric', q: 'Find the reactance of a 220 mH inductor at 60 Hz.', answer: 82.9, unit: 'Ω', tolerance: 0.02, calc: '2*pi*60*220e-3', explain: '$X_L = 2\\pi \\times 60 \\times 0.22 = 82.9$ Ω.' },
      {
        type: 'mcq',
        q: 'The frequency applied to an inductor is tripled while the voltage stays the same. The current through it…',
        choices: ['triples', 'stays the same', 'falls to one third', 'falls to one ninth'],
        answer: 2,
        explain: '$X_L$ is proportional to f, so it triples; the current $V/X_L$ falls to one third.',
      },
      { type: 'tf', q: 'In an ideal inductor the current leads the voltage by 90°.', answer: false, explain: 'It is the other way around: the voltage leads the current by 90° (ELI). The current reaches its peak a quarter cycle after the voltage.' },
      { type: 'numeric', q: 'A series RL circuit has R = 300 Ω and $X_L$ = 400 Ω. What is its impedance?', answer: 500, unit: 'Ω', tolerance: 0.01, calc: 'sqrt(sq(300)+sq(400))', explain: '$Z = \\sqrt{300^2 + 400^2} = \\sqrt{250\\,000} = 500$ Ω — a 3-4-5 triangle.' },
      { type: 'numeric', q: 'For the same circuit (R = 300 Ω, $X_L$ = 400 Ω), by how many degrees does the source voltage lead the current?', answer: 53.13, unit: '°', tolerance: 0.01, calc: 'atan(400/300)', explain: '$\\theta = \\arctan(400/300) = 53.1°$.' },
      {
        type: 'multi',
        q: 'A resistor and an inductor are in **parallel** across an AC source. Which statements are true?',
        choices: ['The voltage across each branch is the same', 'The total current equals $I_R + I_L$', 'The coil current lags the resistor current by 90°', 'The impedance is smaller than the resistance alone'],
        answer: [0, 2, 3],
        explain: 'Parallel branches share the voltage. The branch currents are 90° apart, so the total is $\\sqrt{I_R^2 + I_L^2}$, not their sum — and since the total current is larger than $I_R$, the impedance $V/I_T$ is smaller than R.',
      },
      {
        type: 'match',
        q: 'Match each quantity with its formula.',
        pairs: [
          ['Inductive reactance', '$2\\pi f L$'],
          ['Series RL impedance', '$\\sqrt{R^2 + X_L^2}$'],
          ['Coil quality factor', '$X_L / r_s$'],
          ['Frequency where $X_L = R$', '$R/(2\\pi L)$'],
        ],
        explain: 'Each of these comes straight from the reactance $X_L = 2\\pi f L$ combined with resistance at right angles.',
      },
      {
        type: 'order',
        q: 'Put the steps for solving a series RL circuit (given V, f, R and L) in order.',
        items: ['Calculate $X_L = 2\\pi f L$', 'Combine R and $X_L$ into $Z = \\sqrt{R^2 + X_L^2}$', 'Find the current $I = V/Z$', 'Find $V_R = I R$ and $V_L = I X_L$', 'Find the angle $\\theta = \\arctan(X_L/R)$ and check $V = \\sqrt{V_R^2 + V_L^2}$'],
        explain: 'Reactance first, then impedance, then the shared current, then the individual voltages; the phasor sum of the voltages must come back to V.',
      },
      { type: 'text', q: 'What name is given to the ratio of a coil’s reactance to its winding resistance? (one letter or two words)', answer: ['Q', 'quality factor', 'Q factor', 'q-factor'], explain: 'It is the quality factor, Q = $X_L / r_s$. A high Q means the coil is nearly an ideal inductor.' },
      { type: 'gen', exercise: 'rl-series-impedance' },
    ],
  });
})();
