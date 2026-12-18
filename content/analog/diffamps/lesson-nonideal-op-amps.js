/* Lesson: Non-ideal op-amp behavior (Stage 3, operational amplifiers). */
(function () {
  'use strict';
  const EL = window.EL;
  const K = EL.diffKit;
  const S = K.svg;
  const gl = K.gl;
  const n1 = (v) => Math.round(v * 10) / 10;

  /* -------------------------------------------------------------- figures */
  /** A real op-amp drawn as an ideal one plus its DC error sources and limits. */
  function modelSvg(narrow) {
    let b = '';
    const xIn = narrow ? 64 : 30, xOut = narrow ? 384 : 402;
    b += S.box(96, 18, 262, 190, 'real op-amp');
    const A = S.opamp(214, 108, { w: 86, h: 82, label: 'ideal' });
    b += A.s;
    // − input: I_B− into the pin
    b += S.wire([[xIn, A.inM[1]], A.inM]) + S.dot(xIn, A.inM[1], 3.5, S.analog);
    b += S.t(xIn - 6, A.inM[1] + 5, 'V₋', { anchor: 'end', color: S.analog });
    b += S.arrow(176, A.inM[1] - 30, 176, A.inM[1] - 6, 'var(--c-accent)') + S.t(170, A.inM[1] - 18, 'I_{B−}', { anchor: 'end', size: 12, color: 'var(--c-accent)' });
    // + input: V_os in series, I_B+ into the pin
    b += S.wire([[xIn, A.inP[1]], [120, A.inP[1]]]) + S.dot(xIn, A.inP[1], 3.5, S.analog);
    b += S.t(xIn - 6, A.inP[1] + 5, 'V₊', { anchor: 'end', color: S.analog });
    b += S.cell(120, A.inP[1], 150, A.inP[1]) + S.wire([[150, A.inP[1]], A.inP]);
    b += S.t(135, A.inP[1] + 26, 'V_{os}', { size: 12, color: 'var(--c-warn)' });
    b += S.arrow(184, A.inP[1] + 32, 184, A.inP[1] + 7, 'var(--c-accent)') + S.t(190, A.inP[1] + 26, 'I_{B+}', { anchor: 'start', size: 12, color: 'var(--c-accent)' });
    // output
    b += S.wire([A.out, [xOut, A.out[1]]]) + S.dot(xOut, A.out[1], 3.5, S.accent) + S.t(xOut + 4, A.out[1] + 5, 'out', { anchor: 'start', size: 12, color: S.accent });
    const label = 'A real op-amp modeled as an ideal op-amp with a small offset voltage source in series with the non-inverting input and two bias currents flowing into the inputs; its open-loop gain is finite and falls with frequency, and its output has slew-rate, swing and current limits.';
    if (narrow) {
      b += S.t(227, 230, 'also: A_{OL} finite and falling with f,', { size: 11, color: S.muted, weight: 500 });
      b += S.t(227, 245, 'slew rate, output swing and current', { size: 11, color: S.muted, weight: 500 });
      return S.svg(382, 254, '<g transform="translate(-36,0)">' + b + '</g>', label);
    }
    // limits written beside the triangle
    b += S.t(316, 52, 'A_{OL} finite,', { anchor: 'start', size: 11, color: S.muted, weight: 500 });
    b += S.t(316, 66, 'falls with f', { anchor: 'start', size: 11, color: S.muted, weight: 500 });
    b += S.t(316, 156, 'slew rate,', { anchor: 'start', size: 11, color: S.muted, weight: 500 });
    b += S.t(316, 170, 'swing, current', { anchor: 'start', size: 11, color: S.muted, weight: 500 });
    return S.svg(440, 222, b, label);
  }

  /** Bode plot: open-loop gain with three closed-loop gains (GBW = 1 MHz, A_OL = 200 000). */
  function bodeSvg(narrow) {
    const W = narrow ? 330 : 470, H = 274;
    const x0 = 46, y0 = 30, pw = W - x0 - 14, ph = H - 70;
    const X = (f) => x0 + (Math.log10(f) / 7) * pw; // 1 Hz … 10 MHz
    const Y = (db) => y0 + ((120 - db) / 140) * ph; // 120 dB … −20 dB
    let b = '';
    for (let e = 0; e <= 7; e++) {
      const x = X(Math.pow(10, e));
      b += S.line(x, y0, x, y0 + ph, 'var(--c-line)', 1);
      if (!narrow || e % 2 === 0) b += S.t(x, y0 + ph + 16, ['1', '10', '100', '1k', '10k', '100k', '1M', '10M'][e], { size: 10.5, color: S.muted, weight: 500 });
    }
    for (let d = -20; d <= 120; d += 20) {
      const y = Y(d);
      b += S.line(x0, y, x0 + pw, y, d === 0 ? 'var(--c-muted)' : 'var(--c-line)', 1);
      if (!narrow || d % 40 === 0) b += S.t(x0 - 6, y + 4, String(d), { anchor: 'end', size: 10.5, color: S.muted, weight: 500 });
    }
    b += S.t(x0 + pw, y0 + ph + 34, 'frequency (Hz)', { anchor: 'end', size: 11, color: S.muted, weight: 500 });
    b += S.t(x0 - 40, y0 - 14, 'gain (dB)', { anchor: 'start', size: 11, color: S.muted, weight: 500 });
    const GBW = 1e6, AOL = 2e5;
    const ol = (f) => 20 * Math.log10(AOL / Math.sqrt(1 + Math.pow(f / (GBW / AOL), 2)));
    const pts = (fn) => { const p = []; for (let i = 0; i <= 140; i++) { const f = Math.pow(10, (7 * i) / 140); p.push([X(f), Y(fn(f))]); } return p; };
    b += S.poly(pts(ol), 'var(--c-muted)', 2.4);
    b += S.t(X(30), Y(112), 'open-loop A_{OL}', { anchor: 'start', size: 11.5, color: S.muted });
    [[100, 'G = 100'], [10, 'G = 10'], [1, 'G = 1']].forEach(([G, lab], k) => {
      const fc = GBW / G;
      const cl = (f) => 20 * Math.log10(G / Math.sqrt(1 + Math.pow(f / fc, 2)));
      b += S.poly(pts(cl), S.accent, 2.4);
      b += S.dot(X(fc), Y(20 * Math.log10(G) - 3), 4, 'var(--c-warn)');
      if (!narrow || k !== 1) b += S.t(X(3), Y(20 * Math.log10(G)) - 6, lab, { anchor: 'start', size: 11, color: S.accent });
      b += S.t(X(fc) + 6, Y(20 * Math.log10(G)) - 8, 'f_c = ' + ['10k', '100k', '1M'][k], { anchor: 'start', size: 10.5, color: 'var(--c-warn)' });
    });
    b += S.t(X(2e3), Y(70) - 4, '−20 dB/decade', { anchor: 'start', size: 11, color: S.muted, weight: 500 });
    return S.svg(W, H, b, 'Bode plot of an op-amp with a gain-bandwidth product of 1 megahertz. The open-loop gain is about 106 decibels up to 5 hertz, then falls at 20 decibels per decade to 0 decibels at 1 megahertz. Closed-loop gains of 100, 10 and 1 are flat until they meet the open-loop line, at 10 kilohertz, 100 kilohertz and 1 megahertz.');
  }

  /** Slew-rate limiting: square input → ramps; fast sine → triangle-like output. */
  function slewSvg(narrow) {
    const pw = narrow ? 280 : 224, ph = 120;
    const panel = (ox, oy, title, draw) => {
      let s = S.rect(ox, oy, pw, ph + 34, 'var(--c-panel)', 'var(--c-line)');
      s += S.t(ox + 10, oy + 18, title, { anchor: 'start', size: 11.5, color: S.ink });
      s += S.line(ox + 10, oy + 26 + ph / 2, ox + pw - 10, oy + 26 + ph / 2, 'var(--c-line)', 1);
      return s + draw(ox + 10, oy + 26, pw - 20, ph);
    };
    // panel 1: square input, output ramps at SR
    const sq = (x, y, w, h) => {
      const A = h * 0.36, mid = y + h / 2;
      const T = w / 2, ramp = T * 0.32;
      const inp = [[x, mid + A], [x + T * 0.25, mid + A], [x + T * 0.25, mid - A], [x + T * 1.25, mid - A], [x + T * 1.25, mid + A], [x + w, mid + A]];
      const out = [[x, mid + A], [x + T * 0.25, mid + A], [x + T * 0.25 + ramp, mid - A], [x + T * 1.25, mid - A], [x + T * 1.25 + ramp, mid + A], [x + w, mid + A]];
      let s = S.poly(inp, 'var(--c-trace1)', 1.8, '5 4') + S.poly(out, 'var(--c-accent)', 2.6);
      s += S.t(x + T * 0.25 + ramp + 6, mid + 4, 'slope = SR', { anchor: 'start', size: 10.5, color: S.accent });
      return s;
    };
    // panel 2: sine whose ideal slope exceeds SR
    const sine = (x, y, w, h) => {
      const A = h * 0.38, mid = y + h / 2;
      const N = 400, cyc = 2, sr = 0.55; // slew limit as a fraction of the sine's peak slope
      const ideal = [], real = [];
      let v = 0;
      const dt = (2 * Math.PI * (cyc + 1)) / N;
      for (let i = 0; i <= N; i++) {
        const t = i * dt;
        const target = Math.sin(t);
        const dv = K.clamp(target - v, -sr * dt, sr * dt);
        v += dv;
        if (t >= 2 * Math.PI) {
          const xx = x + ((t - 2 * Math.PI) / (2 * Math.PI * cyc)) * w;
          ideal.push([xx, mid - target * A]);
          real.push([xx, mid - v * A]);
        }
      }
      return S.poly(ideal, 'var(--c-trace1)', 1.8, '5 4') + S.poly(real, 'var(--c-accent)', 2.6);
    };
    let b = '';
    if (!narrow) {
      b += panel(8, 8, 'Square wave', sq) + panel(248, 8, 'Large, fast sine', sine);
      b += S.line(10, 182, 30, 182, 'var(--c-trace1)', 1.8, '5 4') + S.t(36, 186, 'ideal output (gain × input)', { anchor: 'start', size: 11, color: S.muted, weight: 500 });
      b += S.line(250, 182, 270, 182, 'var(--c-accent)', 2.6) + S.t(276, 186, 'real output', { anchor: 'start', size: 11, color: S.muted, weight: 500 });
      return S.svg(480, 196, b, 'Slew-rate limiting. Left: for a square wave the output cannot jump, it ramps at the slew rate. Right: for a large fast sine whose steepest slope exceeds the slew rate, the output becomes a smaller, delayed, triangle-like wave.');
    }
    b += panel(8, 8, 'Square wave', sq) + panel(8, 174, 'Large, fast sine', sine);
    b += S.line(10, 348, 30, 348, 'var(--c-trace1)', 1.8, '5 4') + S.t(36, 352, 'ideal output', { anchor: 'start', size: 11, color: S.muted, weight: 500 });
    b += S.line(150, 348, 170, 348, 'var(--c-accent)', 2.6) + S.t(176, 352, 'real output', { anchor: 'start', size: 11, color: S.muted, weight: 500 });
    return S.svg(296, 362, b, 'Slew-rate limiting. Top: for a square wave the output ramps at the slew rate instead of jumping. Bottom: a large fast sine becomes a smaller, delayed, triangle-like wave.');
  }

  /* -------------------------------------------------------------- lesson */
  const OP = K.OPAMPS;
  const row = (label, fn) => [label].concat(K.OPAMP_LIST.map((k) => fn(OP[k])));
  const sr = (m) => K.sig(m.SR / 1e6, 2) + ' V/µs';

  EL.lesson({
    id: 'nonideal-op-amps',
    subcategory: 'op-amps',
    title: 'Non-ideal op-amp behavior',
    summary: 'Where the ideal op-amp rules stop working: offset voltage and bias currents, finite gain and the gain–bandwidth product, slew rate, output limits, CMRR, PSRR and noise — and how to choose an op-amp that is good enough.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Calculate the output error caused by input offset voltage, bias current and offset current, and choose a bias-compensation resistor',
      'Use the noise gain $1 + R_f/R_i$ to find DC errors and the closed-loop bandwidth $f_c = GBW/G_n$',
      'Calculate the full-power bandwidth $SR/(2\\pi V_p)$ and recognize slew-rate distortion on a scope',
      'Explain the output swing and current limits, and how feedback changes input and output impedance',
      'Compare general-purpose, precision, JFET-input and high-speed op-amps and pick one for a job',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 18, The Operational Amplifier: sections 18-3 Op-Amp Parameters (offset, bias current, CMRR, slew rate, frequency response) and 18-6 Op-Amp Resistances (input and output resistance with feedback)' },
      { book: 'grob', where: 'Chapter 33, section 33-2 Operational Amplifiers and Their Characteristics (open-loop gain, unity-gain frequency, slew rate and power bandwidth)' },
      { book: 'terrell', where: 'Chapter 10, sections 10.1 (DC limitations: offset and bias currents) and 10.2 (AC limitations: bandwidth and slew rate)' },
      { book: 'scherz', where: 'Chapter 8, Operational Amplifiers (8.6 Real Kinds of Op Amps to 8.11 Frequency Compensation)' },
    ],
    tags: ['offset voltage', 'bias current', 'noise gain', 'gain-bandwidth product', 'slew rate', 'full-power bandwidth', 'CMRR', 'PSRR', 'rail-to-rail'],
    blocks: [
      {
        type: 'text',
        md:
          'The ideal-op-amp rules — infinite gain, no input current, both inputs at the same voltage, unlimited speed — let you design ' + K.lessonLink('inverting-noninverting', 'inverting and non-inverting amplifiers') + ' in a few lines. Most of the time the answers are right to within a percent. This lesson is about the times they are not.\n\n' +
          'A useful picture: a **real op-amp is an ideal one with a few small gremlins attached**. A tiny battery sits in series with one input. Two tiny currents leak into the inputs. The gain, huge at DC, falls away as the frequency rises. The output can only move so fast, only so close to the supply rails, and only with so much current. Each gremlin is harmless on its own — until the circuit happens to magnify it.',
      },
      { type: 'figure', svg: modelSvg(false), svgNarrow: modelSvg(true), caption: 'A model of a real op-amp: an ideal op-amp plus an input offset voltage $V_{os}$, two input bias currents $I_{B+}$ and $I_{B-}$, a finite open-loop gain that falls with frequency, and limits on how fast, how far and how hard the output can drive.' },
      {
        type: 'text',
        md:
          '## Noise gain: what multiplies the errors\n\n' +
          'Most of the errors below behave like a small voltage at the op-amp’s **input**. The circuit does not care which input the signal uses — an error source in series with the + input sees the circuit as a non-inverting amplifier. Its gain is the [[noise gain]]:',
      },
      {
        type: 'formula',
        tex: 'G_n = 1 + \\frac{R_f}{R_i}',
        caption: 'Noise gain — the gain for anything appearing at the op-amp’s input. For a non-inverting amplifier it equals the signal gain; for an inverting amplifier with gain $-R_f/R_i$ it is one more than the size of the signal gain.',
        where: [['G_n', 'noise gain (no unit)'], ['R_f', 'feedback resistor (Ω)'], ['R_i', 'resistor from the inverting input to the signal or to ground (Ω)']],
      },
      {
        type: 'text',
        md:
          'Remember this number: the DC offset at the output, the noise at the output and the bandwidth all depend on $G_n$, not on the signal gain. An inverting amplifier with a gain of −1 has a noise gain of 2.\n\n' +
          '## DC errors: offset voltage\n\n' +
          'Ground the input of an amplifier and an ideal op-amp gives exactly 0 V out. A real one gives a few millivolts, or even hundreds. The cause is the input differential pair: its two transistors are never perfectly matched, so the op-amp behaves as if a small battery, the [[input offset voltage]] $V_{os}$, were in series with one input. General-purpose op-amps have 1–5 mV; precision types tens of microvolts.',
      },
      {
        type: 'formula',
        tex: 'V_{out(os)} = \\pm V_{os}\\left(1 + \\frac{R_f}{R_i}\\right)',
        caption: 'Output error caused by the input offset voltage (its sign is unknown — it can be either polarity)',
        where: [['V_{out(os)}', 'DC output error (V)'], ['V_{os}', 'input offset voltage (V)']],
      },
      {
        type: 'sim',
        id: 'offset-error-explorer',
        caption: 'The input is grounded, so every millivolt on the meter is error. Raise $R_f$ and watch the $V_{os}$ bar grow with the noise gain; then try the compensation resistor, the null, and a change of temperature.',
      },
      {
        type: 'text',
        md:
          '## DC errors: bias currents\n\n' +
          'The input transistors need base current — the [[input bias current]] $I_B$, from nanoamps for a bipolar op-amp down to picoamps for a JFET or CMOS one. With the input grounded, the inverting input is held at 0 V by feedback, so no current flows in $R_i$: the whole of $I_{B-}$ has to come through $R_f$, from the output. The output must therefore sit at $I_{B-}R_f$.\n\n' +
          'The two bias currents are almost equal, so there is a neat fix: put a resistor equal to $R_i \\parallel R_f$ in series with the + input. Its $I_{B+}$ drop shifts the + input down by $I_{B+}(R_i \\parallel R_f)$; amplified by $G_n$ that is $I_{B+}R_f$ — canceling the first error. What remains depends only on the *difference* between the currents, the [[input offset current]] $I_{OS}$.',
      },
      {
        type: 'formula',
        tex: 'V_{out(I_B)} = I_B R_f \\quad R_{comp} = R_i \\parallel R_f \\quad V_{out(I_{OS})} = I_{OS} R_f',
        caption: 'Output error from bias current; the [[bias-compensation resistor]]; the remaining error with it fitted',
        where: [['I_B', 'input bias current (A)'], ['I_{OS}', 'input offset current, $|I_{B+} - I_{B-}|$ (A)'], ['R_{comp}', 'resistor in series with the non-inverting input (Ω)']],
      },
      {
        type: 'example',
        title: 'Adding up the DC errors',
        problem: 'An inverting amplifier has $R_i$ = 10 kΩ and $R_f$ = 1 MΩ. The op-amp has $V_{os}$ = 1 mV, $I_B$ = 80 nA and $I_{OS}$ = 20 nA. Estimate the worst-case output error with the input grounded, without and with a compensation resistor.',
        steps: [
          'Noise gain: $G_n = 1 + 1\\text{ MΩ}/10\\text{ kΩ}$ = **101** (the signal gain is −100).',
          'Offset voltage: 1 mV × 101 = **101 mV**.',
          'Bias current, uncompensated: 80 nA × 1 MΩ = **80 mV**. Worst case, the two add: about **181 mV**.',
          '$R_{comp} = 10\\text{ kΩ} \\parallel 1\\text{ MΩ}$ ≈ **9.9 kΩ** (use 10 kΩ). The bias-current error falls to $I_{OS}R_f$ = 20 nA × 1 MΩ = **20 mV**.',
          'With compensation the worst case is about 101 + 20 ≈ **121 mV**. Now $V_{os}$ dominates — the next step is nulling, or a precision op-amp.',
        ],
        answer: 'About 181 mV uncompensated, about 121 mV with a 10 kΩ compensation resistor.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A non-inverting amplifier with $R_i$ = 2.2 kΩ and $R_f$ = 220 kΩ uses an op-amp with $V_{os}$ = 3 mV. Ignoring bias currents, how large can the DC output error be, in millivolts?',
          answer: 303,
          calc: [{ expr: '1+220e3/2.2e3', label: '$G_n$' }, { expr: '3e-3*Ans', label: 'Output error' }],
          unit: 'mV',
          tolerance: 0.02,
          explain: '$G_n = 1 + 220/2.2$ = 101, so the error is 3 mV × 101 = **303 mV**.',
        },
      },
      {
        type: 'text',
        md:
          '## Nulling and drift\n\n' +
          'Many single op-amps have two **null pins**: a small potentiometer between them, with its wiper to a supply, unbalances the input pair on purpose until the output reads zero. That is [[offset nulling]]. It works — at the temperature where you did it. $V_{os}$ changes with temperature by a few µV/°C, and bias currents change too (those of a JFET input double every 10 °C or so). This [[offset drift]] cannot be trimmed out once and for all. If drift matters, choose a precision op-amp, or a chopper-stabilized (auto-zero) type that measures and cancels its own offset many times a second.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Keep the resistors modest',
        md: 'Bias-current errors scale with the resistor values. A 10 kΩ / 1 MΩ amplifier and a 1 kΩ / 100 kΩ one have the same gain, but the second has a tenth of the bias-current error (and less noise) — at the cost of loading the source more. For megohm sources, use a JFET or CMOS input op-amp.',
      },
      {
        type: 'text',
        md:
          '## Finite open-loop gain\n\n' +
          'The ideal rules assume the [[open-loop gain]] $A$ is infinite. With a finite $A$ and the feedback fraction $\\beta = 1/G_n$, the [[closed-loop gain]] is slightly less than $G_n$. The fractional shortfall is about $G_n/A$, the reciprocal of the **loop gain** $A\\beta$:',
      },
      {
        type: 'formula',
        tex: 'A_{CL} = \\frac{A}{1 + A\\beta} \\quad \\text{error} \\approx \\frac{1}{A\\beta} = \\frac{G_n}{A}',
        caption: 'Closed-loop gain with a finite open-loop gain',
        where: [['A', 'open-loop gain at the signal frequency'], ['\\beta', 'feedback fraction, $R_i/(R_i + R_f) = 1/G_n$'], ['A\\beta', 'loop gain — how much spare gain the feedback has to work with']],
      },
      {
        type: 'text',
        md:
          'At DC, with $A$ = 200,000 and $G_n$ = 100, the error is 0.05 % — invisible. But $A$ is not 200,000 at every frequency.\n\n' +
          '## Gain falls with frequency: the gain–bandwidth product\n\n' +
          'Inside almost every op-amp is a small **compensation capacitor** (the $C_c$ of the ' + K.lessonLink('differential-amplifier', 'block diagram') + '). It deliberately makes the open-loop gain start to fall at a few hertz and keep falling at 20 dB per decade, so that the amplifier stays stable whatever feedback you apply. This is [[frequency compensation]].\n\n' +
          'Along that slope, every tenfold rise in frequency cuts the gain tenfold, so **gain × frequency stays constant**. That constant is the [[gain-bandwidth product]] (GBW). It is also the [[unity-gain frequency]], where the open-loop gain has fallen to 1. A closed-loop amplifier is flat until its gain line meets the open-loop line, and then it follows it down:',
      },
      { type: 'figure', svg: bodeSvg(false), svgNarrow: bodeSvg(true), caption: 'Bode plot of an op-amp with GBW = 1 MHz. Each closed-loop gain (blue) stays flat until it meets the falling open-loop line (gray); its −3 dB point (orange) is at $f_c = GBW/G_n$. Trade gain for bandwidth, decade for decade.' },
      {
        type: 'formula',
        tex: 'f_c = \\frac{GBW}{G_n} \\quad GBW = A_{OL} f_{OL} = f_{unity}',
        caption: 'Closed-loop [[bandwidth]] from the gain–bandwidth product',
        where: [['f_c', 'closed-loop −3 dB bandwidth (Hz)'], ['GBW', 'gain–bandwidth product (Hz)'], ['G_n', 'noise gain'], ['f_{OL}', 'open-loop corner frequency (a few Hz)'], ['f_{unity}', 'frequency at which the open-loop gain is 1']],
      },
      {
        type: 'example',
        title: 'Gain against bandwidth',
        problem: 'An audio preamplifier needs a gain of 100 (40 dB) flat to at least 20 kHz. A 1 MHz op-amp is available. Is one stage enough? If not, what about two stages of gain 10?',
        steps: [
          'One stage: $f_c$ = 1 MHz / 100 = **10 kHz** — not enough.',
          'Two stages of 10: each has $f_c$ = 1 MHz / 10 = 100 kHz. Two identical poles in cascade are each 3 dB down at 100 kHz, so together they reach −3 dB a little lower, at about 0.64 × 100 kHz ≈ **64 kHz**.',
          'Alternatively, a single stage with an op-amp of GBW ≥ 100 × 20 kHz = 2 MHz (better, 5–10 MHz for margin).',
        ],
        answer: 'One 1 MHz stage gives only 10 kHz; two gain-of-10 stages give about 64 kHz.',
      },
      {
        type: 'sim',
        id: 'real-opamp-bench',
        params: { gain: 100, f: 10000, vp: 0.01 },
        caption: 'A general-purpose op-amp (GBW 1 MHz) set to a gain of 100, driven at 10 kHz: the measured gain is 3 dB down. Step the gain down to 10 and the bandwidth moves up tenfold; try the other op-amp types.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'An op-amp with GBW = 4 MHz is wired as an **inverting** amplifier with a gain of −19. What is its closed-loop bandwidth, in kHz?',
          answer: 200,
          calc: [{ expr: '1+19', label: 'Noise gain $G_n$' }, { expr: '4e6/Ans', label: '$f_c$' }],
          unit: 'kHz',
          tolerance: 0.02,
          explain: 'The noise gain is $1 + R_f/R_i$ = 1 + 19 = 20, not 19. $f_c$ = 4 MHz / 20 = **200 kHz**.',
        },
      },
      {
        type: 'text',
        md:
          '## Slew rate: a speed limit for big signals\n\n' +
          'The compensation capacitor has a second effect. When a large, fast change arrives, the input stage switches fully to one side (the ±4$V_T$ limit of the ' + K.lessonLink('differential-amplifier', 'differential pair') + ') and can only push its tail current into $C_c$. A fixed current into a capacitor gives a fixed rate of voltage change: the output cannot move faster than the [[slew rate]] SR, typically 0.5 V/µs for an old general-purpose op-amp and hundreds or thousands of V/µs for fast ones.\n\n' +
          'A square wave comes out with sloping edges. A sine wave is harder to spot: its steepest slope, at the zero crossings, is $2\\pi fV_p$. When that exceeds SR the output cannot keep up and turns into a smaller, lagging, triangle-like wave. The highest frequency for an undistorted sine of a given amplitude is the [[full-power bandwidth]]:',
      },
      { type: 'figure', svg: slewSvg(false), svgNarrow: slewSvg(true), caption: 'Slew-rate limiting. Dashed: what the gain says the output should do. Solid: what an op-amp with a limited slew rate actually delivers.' },
      {
        type: 'formula',
        tex: 'f_{max} = \\frac{SR}{2\\pi V_p} \\quad t_{slew} = \\frac{\\Delta V}{SR}',
        caption: 'Full-power bandwidth, and the time to slew through a step',
        where: [['f_{max}', 'highest frequency for an undistorted sine (Hz)'], ['SR', 'slew rate (V/s; datasheets quote V/µs)'], ['V_p', 'peak output voltage (V)'], ['\\Delta V', 'size of an output step (V)']],
      },
      {
        type: 'example',
        title: 'Full-power bandwidth',
        problem: 'An op-amp with SR = 0.5 V/µs must deliver 10 V peak sine waves. What is the highest clean frequency? What slew rate is needed for 10 V peak at 20 kHz?',
        steps: [
          '$f_{max} = \\frac{0.5\\times10^6}{2\\pi \\times 10}$ ≈ **7.96 kHz** — even though its small-signal bandwidth at unity gain is 1 MHz.',
          'For 20 kHz: $SR = 2\\pi fV_p = 2\\pi \\times 20,000 \\times 10$ ≈ 1.26 × 10⁶ V/s = **1.26 V/µs**; in practice choose at least twice that.',
        ],
        answer: 'About 8 kHz; at least 1.26 V/µs for 20 kHz.',
      },
      {
        type: 'sim',
        id: 'real-opamp-bench',
        params: { gain: 1, f: 20000, vp: 5, wave: 'sine' },
        caption: 'A voltage follower asked for 5 V peak at 20 kHz: the full-power bandwidth is only about 16 kHz, so the sine is slewing. Lower the amplitude or the frequency until the warning goes away, then switch to a square wave and read the rise time.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Bandwidth or slew rate?',
        md: 'Both limit speed, but differently. **Bandwidth** ($GBW/G_n$) is a small-signal limit: the gain falls but the waveform stays a clean sine. **Slew rate** is a large-signal limit: it depends on the amplitude and *distorts* the waveform. A small signal can be within the bandwidth and still slew-limited if it is amplified to a large output.',
      },
      {
        type: 'text',
        md:
          '## Output limits\n\n' +
          '* **Swing.** A classic op-amp’s output stage cannot get closer than 1–2 V to its [[supply rails]]; drive it further and it [[op-amp saturation|saturates]]. On ±15 V that hardly matters; on a single 5 V supply it wastes much of the range. [[Rail-to-rail]] op-amps reach to within a few tens of millivolts (input range and output range are specified separately).\n' +
          '* **Current.** The output is protected by an [[output current limit]], typically 20–40 mA. Into a 100 Ω load, 25 mA allows only 2.5 V peak — the output clips at that level whatever the gain says. Use the load menu of the bench to see it.\n\n' +
          '## Input and output impedance\n\n' +
          'Negative feedback does more than set the gain. In a non-inverting amplifier the feedback keeps the voltage across the op-amp’s own input resistance almost zero, so the source sees it multiplied by the loop gain; and the output resistance is divided by the same factor. In an inverting amplifier the input impedance is simply $R_i$, because the inverting input is a virtual ground.',
      },
      {
        type: 'formula',
        tex: 'Z_{in(NI)} \\approx Z_{in}(1 + A\\beta) \\quad Z_{out(CL)} \\approx \\frac{Z_{out}}{1 + A\\beta} \\quad Z_{in(INV)} \\approx R_i',
        caption: '[[Input impedance]] and [[output impedance]] with negative feedback',
        where: [['Z_{in}, Z_{out}', 'the op-amp’s own open-loop input and output impedance (Ω)'], ['A\\beta', 'loop gain at the frequency of interest'], ['R_i', 'input resistor of an inverting amplifier (Ω)']],
      },
      {
        type: 'text',
        md:
          'With $Z_{in}$ = 2 MΩ, $A$ = 200,000 and a gain of 10 ($A\\beta$ = 20,000), the non-inverting input impedance is about 40 GΩ and a 75 Ω output becomes a few milliohms. Both advantages shrink as the frequency rises and $A\\beta$ falls.\n\n' +
          '## CMRR, PSRR and noise\n\n' +
          '* The op-amp’s [[common-mode rejection ratio|CMRR]] is that of its input pair, 80–120 dB at low frequencies and falling at high frequencies. It matters in non-inverting and difference circuits, where the inputs move with the signal.\n' +
          '* The [[power-supply rejection ratio|PSRR]] says how much supply ripple leaks in. With 90 dB, 10 mV of ripple acts like about 0.3 µV at the input — then, like any input error, it is multiplied by the noise gain.\n' +
          '* **Noise.** Every op-amp adds a little random voltage at its input, quoted as a density in nV/√Hz. Over a bandwidth $B$ the input noise is about $e_n\\sqrt{B}$: 20 nV/√Hz over 10 kHz is 2 µV rms, which a noise gain of 101 lifts to 0.2 mV rms at the output. Low-noise op-amps reach 1–5 nV/√Hz; resistor values and bandwidth matter as much as the part.',
      },
      {
        type: 'table',
        caption: 'Representative figures for four op-amp families (typical values chosen for this course, not those of any particular part).',
        head: ['', OP.gp.name, OP.prec.name, OP.fet.name, OP.fast.name],
        rows: [
          ['Offset $V_{os}$', K.fmt(OP.gp.Vos, 'V'), K.fmt(OP.prec.Vos, 'V'), K.fmt(OP.fet.Vos, 'V'), K.fmt(OP.fast.Vos, 'V')],
          ['Drift', K.fmt(OP.gp.drift, 'V') + '/°C', K.fmt(OP.prec.drift, 'V') + '/°C', K.fmt(OP.fet.drift, 'V') + '/°C', K.fmt(OP.fast.drift, 'V') + '/°C'],
          ['Bias current $I_B$', K.fmt(OP.gp.IB, 'A'), K.fmt(OP.prec.IB, 'A'), K.fmt(OP.fet.IB, 'A'), K.fmt(OP.fast.IB, 'A')],
          ['Open-loop gain', K.sig(K.db(OP.gp.Aol), 3) + ' dB', K.sig(K.db(OP.prec.Aol), 3) + ' dB', K.sig(K.db(OP.fet.Aol), 3) + ' dB', K.sig(K.db(OP.fast.Aol), 3) + ' dB'],
          ['GBW', K.fmt(OP.gp.GBW, 'Hz'), K.fmt(OP.prec.GBW, 'Hz'), K.fmt(OP.fet.GBW, 'Hz'), K.fmt(OP.fast.GBW, 'Hz')],
          ['Slew rate', sr(OP.gp), sr(OP.prec), sr(OP.fet), sr(OP.fast)],
          ['CMRR', OP.gp.CMRR + ' dB', OP.prec.CMRR + ' dB', OP.fet.CMRR + ' dB', OP.fast.CMRR + ' dB'],
          ['Noise $e_n$', K.sig(OP.gp.en * 1e9, 2) + ' nV/√Hz', K.sig(OP.prec.en * 1e9, 2) + ' nV/√Hz', K.sig(OP.fet.en * 1e9, 2) + ' nV/√Hz', K.sig(OP.fast.en * 1e9, 2) + ' nV/√Hz'],
          ['Good for', 'everyday audio, control, teaching', 'sensors, DC measurement', 'high-impedance sources, integrators', 'video, fast pulses, ADC drivers'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A pH probe has an internal resistance of about 100 MΩ and gives about 59 mV per pH unit. Which op-amp family from the table suits the input buffer best?',
          choices: ['General-purpose bipolar', 'Precision bipolar', 'JFET-input', 'High-speed'],
          answer: 2,
          explain: 'The bias current flows through the probe’s 100 MΩ. The precision bipolar type’s 1 nA drops 100 mV there, more than a whole pH unit, and the general-purpose type’s 80 nA would drop 8 V. Only the **JFET-input** type is close: 30 pA × 100 MΩ = 3 mV, about 0.05 pH, which is why real pH meters use JFET or CMOS inputs. Its own 3 mV offset is constant and is removed when the meter is calibrated. Speed does not matter here.',
        },
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistakes',
        md:
          '- **Using the signal gain for errors and bandwidth.** An inverting amplifier with a gain of −1 has a noise gain of 2: its offset is doubled and its bandwidth is $GBW/2$, not $GBW$.\n' +
          '- **Mixing V/µs and V/s.** 0.5 V/µs is 500,000 V/s. Put the slew rate in V/s before using $SR/(2\\pi V_p)$.\n' +
          '- **Using peak-to-peak where the formula wants peak.** $V_p$ is the peak output voltage: 20 V pp is 10 V peak.\n' +
          '- **Checking only one speed limit.** Bandwidth limits signals of any size (the gain falls but a sine stays a sine); slew rate limits large, fast signals (the sine turns into a triangle). A design has to pass both tests.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Floyd, section 18-3, walks through the data-sheet parameters (offset, bias and offset currents, CMRR, slew rate, frequency response), and section 18-6 shows how feedback changes the input and output resistance. Grob, section 33-2, covers the open-loop response, slew rate and power bandwidth. Terrell, chapter 10, treats the DC limitations (10.1, including bias-current compensation and nulling) and the AC limitations (10.2, gain–bandwidth and slew rate) in detail.',
      },
      {
        type: 'text',
        md: '## Build it yourself\n\nThe circuit builder’s general-purpose op-amp has the same 1 MHz gain–bandwidth product, 1 mV offset and ±13.5 V output swing on ±15 V supplies as this lesson’s general-purpose type, so three of the limits can be measured on a circuit you can rewire.',
      },
      {
        type: 'sim',
        id: 'analog-builder',
        params: { preset: 'non-inverting-amp', height: 400 },
        title: 'Gain against bandwidth on a real circuit',
        caption: 'A non-inverting amplifier with a gain of 1 + 22 kΩ/10 kΩ = 3.2. Open the Bode tab: the −3 dB point is about 310 kHz (1 MHz / 3.2). Click R2 and make it 1 MΩ (gain 101): the −3 dB point drops to about 9.9 kHz, and the 1 V input now drives the output into clipping at ±13.5 V. Reduce V1 to 50 mV and the output is a clean 10 V pp sine again, with a mean of about 0.1 V in the scope read-out: the 1 mV offset times the noise gain. One difference from the bench above: the builder’s op-amp has no slew-rate limit, so a large, fast sine stays a sine here.',
      },
      {
        type: 'keypoints',
        items: [
          'Input errors are multiplied by the **noise gain** $G_n = 1 + R_f/R_i$, whatever the configuration.',
          'Output offset ≈ $V_{os}G_n$ plus $I_B R_f$; a compensation resistor $R_i \\parallel R_f$ cuts the bias-current part to $I_{OS}R_f$. Nulling removes offset at one temperature; drift brings it back.',
          'A finite open-loop gain leaves a gain error of about $G_n/A$ — tiny at DC, larger as $A$ falls with frequency.',
          'The open-loop gain falls at 20 dB/decade, so gain × bandwidth is constant: $f_c = GBW/G_n$.',
          'Slew rate limits large, fast signals: an undistorted sine needs $2\\pi fV_p \\le SR$, so $f_{max} = SR/(2\\pi V_p)$.',
          'The output swing stops short of the rails (unless rail-to-rail) and the output current is limited, typically to 20–40 mA.',
          'Feedback multiplies a non-inverting input impedance and divides the output impedance by $1 + A\\beta$. CMRR, PSRR and noise complete the list of what to check on a datasheet.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'An inverting amplifier has $R_i$ = 4.7 kΩ and $R_f$ = 47 kΩ. What is its noise gain?',
        answer: 11,
        calc: '1+47e3/4.7e3',
        tolerance: 0.01,
        explain: '$G_n = 1 + R_f/R_i = 1 + 10$ = **11**. The signal gain is −10, but errors at the input see the non-inverting gain.',
      },
      {
        type: 'numeric',
        q: 'A bipolar op-amp with $I_B$ = 100 nA is used with $R_f$ = 470 kΩ and no compensation resistor. What output error does the bias current cause, in millivolts?',
        answer: 47,
        calc: '100e-9*470e3',
        unit: 'mV',
        tolerance: 0.02,
        explain: 'With the input grounded the inverting-input bias current flows through $R_f$: 100 nA × 470 kΩ = **47 mV**.',
      },
      {
        type: 'mcq',
        q: 'What value should the bias-compensation resistor have for an amplifier with $R_i$ = 10 kΩ and $R_f$ = 90 kΩ?',
        choices: ['100 kΩ', '90 kΩ', '10 kΩ', '9 kΩ'],
        answer: 3,
        calc: 'par(10e3,90e3)',
        explain: '$R_{comp} = R_i \\parallel R_f = (10 × 90)/(10 + 90)$ kΩ = **9 kΩ**, so that both inputs see the same DC resistance.',
      },
      {
        type: 'tf',
        q: 'Offset nulling at room temperature removes the output offset at all temperatures.',
        answer: false,
        explain: 'The null is set at one temperature. Offset voltage and bias currents drift with temperature (µV/°C), so the error comes back as the circuit warms or cools.',
      },
      {
        type: 'numeric',
        q: 'An op-amp has GBW = 3 MHz. What is the bandwidth of a non-inverting amplifier with a gain of 30, in kHz?',
        answer: 100,
        calc: '3e6/30',
        unit: 'kHz',
        tolerance: 0.02,
        explain: '$f_c = GBW/G_n$ = 3 MHz / 30 = **100 kHz**.',
      },
      {
        type: 'numeric',
        q: 'An op-amp with a slew rate of 13 V/µs must deliver 10 V peak sine waves. What is its full-power bandwidth, in kHz?',
        answer: 206.9,
        calc: '13e6/(2*pi*10)',
        unit: 'kHz',
        tolerance: 0.02,
        explain: '$f_{max} = SR/(2\\pi V_p) = 13 × 10^6 / (2\\pi × 10)$ ≈ **207 kHz**.',
      },
      {
        type: 'mcq',
        q: 'On the scope, a 100 kHz sine at the output of an op-amp amplifier looks like a triangle and is smaller than expected. Reducing the input amplitude makes it a clean sine again. What is the cause?',
        choices: ['Slew-rate limiting', 'Too little gain–bandwidth product', 'Input offset voltage', 'Output current limit into a light load'],
        answer: 0,
        explain: 'A triangle-shaped, amplitude-dependent distortion is the signature of **slew-rate limiting**: the required slope $2\\pi fV_p$ exceeds SR, and a smaller amplitude reduces the slope needed. A bandwidth limit would reduce the gain but keep a sine shape.',
      },
      {
        type: 'match',
        q: 'Match each datasheet parameter with what it limits.',
        pairs: [
          ['Input offset voltage', 'DC output error with the input grounded'],
          ['Gain–bandwidth product', 'small-signal bandwidth at a given gain'],
          ['Slew rate', 'how fast a large output can change'],
          ['PSRR', 'how much supply ripple reaches the output'],
        ],
        explain: 'Offset is a DC error, GBW a small-signal frequency limit, slew rate a large-signal speed limit, and PSRR a measure of supply rejection.',
      },
      {
        type: 'multi',
        q: 'A non-inverting amplifier with a gain of 10 uses an op-amp with $Z_{in}$ = 1 MΩ, $Z_{out}$ = 100 Ω and $A$ = 100,000 at the signal frequency. Which statements are true? (Select all that apply.)',
        choices: [
          'The loop gain $A\\beta$ is about 10,000',
          'The input impedance is about 10 GΩ',
          'The output impedance is about 10 mΩ',
          'The input impedance is exactly 1 MΩ, as for the bare op-amp',
        ],
        answer: [0, 1, 2],
        explain: '$\\beta$ = 1/10, so $A\\beta$ = 10,000. $Z_{in(NI)}$ ≈ 1 MΩ × 10,001 ≈ 10 GΩ and $Z_{out}$ ≈ 100 Ω / 10,001 ≈ 10 mΩ.',
      },
      { type: 'gen', exercise: 'opamp-slew-rate' },
    ],
  });
})();
