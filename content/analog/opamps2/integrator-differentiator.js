/* Lesson: Integrators and differentiators (Analog → Operational amplifiers). */
(function () {
  const K = EL.oa2Kit;
  const S = K.svg;
  const c = S.c;

  /** Small waveform sketch: kind square | triangle; (x, y) = left end of the zero line. */
  function wave(kind, x, y, w, a, col) {
    const n = 2;
    const p = w / n;
    let d = '';
    for (let k = 0; k < n; k++) {
      const x0 = x + k * p;
      if (kind === 'square') d += (k ? 'L' : 'M') + x0 + ' ' + (y - a) + ' L' + (x0 + p / 2) + ' ' + (y - a) + ' L' + (x0 + p / 2) + ' ' + (y + a) + ' L' + (x0 + p) + ' ' + (y + a) + (k < n - 1 ? ' L' + (x0 + p) + ' ' + (y - a) : '');
      else d += (k ? 'L' : 'M') + x0 + ' ' + (y - a) + ' L' + (x0 + p / 2) + ' ' + (y + a) + ' L' + (x0 + p) + ' ' + (y - a);
    }
    return S.L(x, y, x + w, y, { color: c.muted, w: 1, dash: '3 3' }) + S.path(d, { color: col, w: 2.2 });
  }

  /** Integrator (diff = false) or differentiator (diff = true), about 270 × 250, origin (ox, oy). */
  function circuitBody(ox, oy, diff) {
    let b = '';
    const amp = S.opamp(ox + 126, oy + 108, { w: 70, h: 70 });
    const yM = amp.inM[1], yP = amp.inP[1];
    const xn = ox + 108, xo = ox + 220, yF = oy + 54, yF2 = oy + 18;
    b += S.term(ox + 18, yM, c.analog) + S.t(diff ? ox + 12 : ox + 18, diff ? yM - 17 : yM - 12, 'V_{in}', { size: 12.5, color: c.analog });
    if (!diff) {
      b += S.L(ox + 22, yM, ox + 44, yM) + S.res(ox + 44, yM, ox + 92, yM, { len: 38 }) + S.L(ox + 92, yM, ox + 126, yM);
      b += S.t(ox + 68, yM + 22, 'R', { size: 12.5 });
    } else {
      b += S.L(ox + 22, yM, ox + 30, yM) + S.res(ox + 30, yM, ox + 62, yM, { len: 26, color: c.muted }) + S.rect(ox + 28, yM - 12, 36, 24, { color: c.muted, w: 1, dash: '3 3' });
      b += S.t(ox + 46, yM + 26, 'R_{s}', { size: 11.5, color: c.muted });
      b += S.L(ox + 62, yM, ox + 80, yM) + S.cap(ox + 80, yM, ox + 92, yM) + S.L(ox + 92, yM, ox + 126, yM);
      b += S.t(ox + 86, yM - 16, 'C', { size: 12.5, color: c.field });
    }
    b += S.dot(xn, yM, 3.2);
    b += S.W([[ox + 126, yP], [ox + 112, yP], [ox + 112, oy + 150]]) + S.gnd(ox + 112, oy + 157);
    // feedback element
    const xa = diff ? ox + 140 : ox + 152, xb = diff ? ox + 188 : ox + 176;
    b += S.W([[xn, yM], [xn, yF], [xa, yF]]) + S.W([[xb, yF], [xo, yF], [xo, oy + 108]]);
    if (!diff) {
      b += S.cap(ox + 152, yF, ox + 176, yF) + S.t(ox + 164, yF + 22, 'C', { size: 12.5, color: c.field });
      b += S.W([[xn, yF], [xn, yF2], [ox + 140, yF2]], { dash: '4 4', color: c.muted }) + S.res(ox + 140, yF2, ox + 188, yF2, { len: 36, color: c.muted }) + S.W([[ox + 188, yF2], [xo, yF2], [xo, yF]], { dash: '4 4', color: c.muted });
      b += S.t(ox + 164, yF2 - 11, 'R_{f} (leak, optional)', { size: 10.5, color: c.muted });
      b += S.dot(xn, yF, 3) + S.dot(xo, yF, 3);
    } else {
      b += S.res(ox + 140, yF, ox + 188, yF, { len: 38 }) + S.t(ox + 164, yF - 13, 'R', { size: 12.5 });
    }
    b += amp.svg;
    b += S.L(ox + 196, oy + 108, ox + 244, oy + 108) + S.dot(xo, oy + 108, 3.2) + S.term(ox + 248, oy + 108, c.accent);
    b += S.t(ox + 248, oy + 130, 'V_{out}', { size: 12.5, color: c.accent, anchor: 'end' });
    // waveforms
    b += S.t(ox + 18, oy + 196, 'in', { size: 11, color: c.muted, anchor: 'start' });
    b += wave(diff ? 'triangle' : 'square', ox + 38, oy + 214, 84, 13, c.warn);
    b += S.arrow(ox + 128, oy + 214, ox + 148, oy + 214, { color: c.muted, w: 1.6, head: 7 });
    b += S.t(ox + 156, oy + 196, 'out', { size: 11, color: c.muted, anchor: 'start' });
    b += wave(diff ? 'square' : 'triangle', ox + 160, oy + 214, 84, 13, c.accent);
    b += S.t(ox + 134, oy + 246, diff ? 'Differentiator' : 'Integrator', { size: 13, weight: 700 });
    return b;
  }
  const pairSvg = () => S.svg(560, 262, circuitBody(4, 6, false) + circuitBody(290, 6, true), 'Op-amp integrator (capacitor in the feedback path) and differentiator (capacitor at the input), with their responses to a square and a triangle wave', 560);
  const pairSvgNarrow = () => S.svg(280, 522, circuitBody(4, 6, false) + circuitBody(4, 268, true), 'Op-amp integrator and differentiator with their responses', 280);

  EL.lesson({
    id: 'integrator-differentiator',
    subcategory: 'op-amps',
    title: 'Integrators and differentiators',
    summary: 'Put a capacitor in the feedback path and the output ramps at a rate set by the input; put it at the input and the output follows the input’s slope.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain how a constant input current $V_{in}/R$ charging the feedback capacitor makes the output ramp at $-V_{in}/(R C)$',
      'Predict the triangle wave an integrator makes from a square wave, and the time it takes to saturate',
      'Explain integrator drift and how a resistor across the capacitor cures it, at the cost of a low-frequency limit',
      'Find the output of a differentiator for ramps and triangle waves, and explain why it amplifies noise',
      'Describe both circuits in the frequency domain: −20 dB/decade and +20 dB/decade',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 19, section 3 (Integrators and differentiators: the ideal and practical integrator, rate of change of the output, the differentiator)' },
      { book: 'terrell', where: 'Chapter 7 (7.6 integrator, 7.7 differentiator); 7.1–7.5 for precision rectifiers and peak detectors' },
      { book: 'scherz', where: 'Chapter 8, Operational Amplifiers (8.4 Negative Feedback: the integrator and the differentiator)' },
    ],
    tags: ['integrator', 'differentiator', 'ramp', 'triangle wave', 'drift', 'op-amp', 'capacitor', 'Bode plot'],
    blocks: [
      { type: 'text', md:
        'Picture a bucket under a faucet. Open the faucet a fixed amount and the water level rises at a steady rate; open it twice as far and it rises twice as fast; close it and the level stays where it is. The level is the **running total** of everything that has flowed in. An [[integrator]] does the same with charge.\n\n' +
        'Take the [inverting amplifier](#lesson-inverting-noninverting) and replace the feedback resistor with a [[capacitor]]. That single change turns an amplifier into a circuit whose output is the running total, the integral, of its input. Swap the resistor and capacitor and you get the opposite operation: a [[differentiator]], whose output follows how *fast* the input is changing.' },

      { type: 'text', md: '## A constant current into a capacitor' },
      { type: 'steps', title: 'Why the output ramps', items: [
        { title: 'Virtual ground', md: 'The + input is grounded, so the feedback holds the − input at 0 V (as long as the output is not saturated).' },
        { title: 'A fixed current', md: 'A steady $V_{in}$ across $R$ gives a steady current $I = V_{in}/R$, independent of what the output is doing.' },
        { title: 'Into the capacitor', md: 'No current enters the op-amp, so all of $I$ flows onto the capacitor. A constant current charges a capacitor at a constant rate: its voltage changes by $I/C$ volts every second.' },
        { title: 'The output follows', md: 'One plate of $C$ is held at 0 V, so the output is the capacitor voltage, with a minus sign: it ramps at $-I/C = -V_{in}/(R C)$.' },
      ] },
      { type: 'formula', tex: '\\frac{\\Delta V_{out}}{\\Delta t} = -\\frac{V_{in}}{R C}', caption: 'Rate of change of an integrator’s output for a steady input.',
        where: [['\\Delta V_{out}/\\Delta t', 'how fast the output changes, V/s'], ['V_{in}', 'input voltage, V'], ['R', 'input resistor, Ω'], ['C', 'feedback capacitor, F (the product $R C$ is in seconds)']] },
      { type: 'text', md:
        'Compare this with the [RC time constant](#lesson-rc-time-constant). A capacitor charged through a resistor from a fixed voltage slows down as it fills, because its rising voltage leaves less across the resistor. Here the op-amp keeps the resistor’s far end at 0 V whatever the capacitor holds, so the current never falls off and the ramp is a straight line until the output reaches the rail.' },
      { type: 'figure', svg: pairSvg(), svgNarrow: pairSvgNarrow(),
        caption: 'Left: the integrator, with an optional leak resistor $R_f$ across $C$. Right: the differentiator, with an optional series resistor $R_s$. Below each: what a square and a triangle wave become.' },
      { type: 'sim', id: 'integrator-inside', params: { Vin: 1, R: 10000, C: 1e-6, rf: 'none' }, title: 'Inside the integrator',
        caption: 'A steady 1 V input pushes 100 µA into the node. Watch the charge build on $C$ and the output ramp down at 100 V/s (the chart is slowed down so you can follow it). When the output hits the rail, the pink node trace shows the virtual ground giving way. Press **Reset**, then try the leak resistor.' },
      { type: 'example', title: 'How long until it saturates?',
        problem: 'An integrator has $R$ = 47 kΩ and $C$ = 0.22 µF, and its output saturates at ±13.5 V. The output starts at 0 V and a steady +0.5 V is applied. How fast does the output change, and when does it reach the rail?',
        steps: [
          '$R C$ = 47 kΩ × 0.22 µF = 10.34 ms.',
          'Rate: $-V_{in}/(R C)$ = −0.5 V / 10.34 ms = **−48.4 V/s**. The output ramps *down*, because the input is positive and goes to the inverting side.',
          'To fall from 0 V to −13.5 V takes 13.5 V / 48.4 V/s = **0.279 s**.',
          'After that the output stays at −13.5 V until the input reverses or the capacitor is discharged.',
        ],
        answer: '−48.4 V/s; saturates after about 0.28 s.' },
      { type: 'check', question: { type: 'numeric',
        q: 'An integrator has $R$ = 10 kΩ and $C$ = 1 µF. A steady input of −2 V is applied. At what rate does the output change? (Give the sign; V/s.)',
        answer: 200, unit: 'V/s', tolerance: 0.02, calc: '-(-2)/(10e3*1e-6)',
        explain: '$\\Delta V_{out}/\\Delta t = -V_{in}/(R C)$ = −(−2 V)/(10 ms) = **+200 V/s**: a negative input makes the output ramp up.' } },

      { type: 'text', md:
        '## Square in, triangle out\n\n' +
        'Feed the integrator a square wave of peak $V_p$. For half of each period the input is $+V_p$ and the output ramps down at $V_p/(R C)$; for the other half it ramps up at the same rate. Straight lines down, then up: a **triangle wave**. Each ramp lasts half a period, $T/2 = 1/(2f)$, so the peak-to-peak output is the rate times that time.' },
      { type: 'formula', tex: 'V_{out(p-p)} = \\frac{V_p}{R C} \\cdot \\frac{T}{2} = \\frac{V_p}{2 f R C}', caption: 'Peak-to-peak triangle from a square wave of peak $V_p$ (no DC offset, no saturation).',
        where: [['V_p', 'peak of the square wave (it swings from $+V_p$ to $-V_p$), V'], ['f', 'frequency, Hz'], ['T', 'period, s']] },
      { type: 'example', title: 'Designing a triangle generator',
        problem: 'A ±2 V square wave at 500 Hz drives an integrator with $R$ = 22 kΩ and $C$ = 47 nF. Find the ramp rate and the peak-to-peak output. What happens if the frequency is halved?',
        steps: [
          '$R C$ = 22 kΩ × 47 nF = 1.034 ms; rate = 2 V / 1.034 ms = **1934 V/s** (1.93 V per millisecond).',
          'Each ramp lasts $T/2$ = 1 ms, so $V_{out(p-p)}$ = 1934 V/s × 1 ms = **1.93 V**.',
          'At 250 Hz each ramp lasts twice as long, so the output doubles to 3.87 V p-p. The integrator’s output is inversely proportional to frequency.',
        ],
        answer: '1934 V/s; 1.93 V peak-to-peak (3.87 V at 250 Hz).' },
      { type: 'sim', id: 'integrator-differentiator-scope', params: { mode: 'int', wave: 'square', amp: 1, f: 1000, R: 10000, C: 1e-7, rf: 'none', offset: 0 }, title: 'Integrator on the scope',
        caption: 'A 1 V square wave at 1 kHz with $R C$ = 1 ms gives a 0.5 V p-p triangle. Compare the measured ramp rate with the formula. Try the triangle and sine inputs too, and change the frequency.' },

      { type: 'text', md:
        '## Drift, and the leak resistor\n\n' +
        'An integrator adds up *everything*, including what you do not want. Real op-amps have a small [[input offset voltage]], a few millivolts, which acts like a tiny DC input that never goes away. With $R C$ = 1 ms, a 2 mV offset makes the output drift at 2 V/s: within seven seconds it is stuck at the rail, even with no signal at all. A DC offset riding on the signal does the same.\n\n' +
        'The usual cure is a large resistor $R_f$ across the capacitor. At DC the capacitor is an open circuit, so the circuit becomes an inverting amplifier with gain $-R_f/R$: the offset is multiplied by a modest number instead of being added up forever. At higher frequencies the capacitor’s reactance is much smaller than $R_f$ and the circuit integrates as before.' },
      { type: 'formula', tex: 'f_L = \\frac{1}{2 \\pi R_f C} \\quad A_{DC} = -\\frac{R_f}{R}', caption: 'Integrator with a leak resistor: it integrates well above $f_L$ and is an inverting amplifier of gain $R_f/R$ well below it.',
        where: [['f_L', 'lower corner frequency, Hz'], ['R_f', 'resistor across the capacitor, Ω'], ['A_{DC}', 'gain at DC (and at very low frequencies)']] },
      { type: 'text', md:
        'Choose $R_f$ so that $f_L$ is at least ten times below the lowest frequency you need to integrate. A common starting point is $R_f$ about ten times $R$, then check $f_L$. For single timing runs, such as the ramp in a [dual-slope converter](#lesson-adc), a switch across the capacitor resets it before each measurement instead.' },
      { type: 'callout', kind: 'tip', title: 'Try the drift on the bench', md:
        'In the scope bench above, set the frequency to 100 Hz and CH2 to *5 V/div fixed*, then add +0.05 V of offset. The triangle walks off the screen and flattens at the rail. Now choose $R_f$ = 100 kΩ: it settles back, shifted by only $-(R_f/R)$ × 0.05 V = −0.5 V.' },
      { type: 'text', md:
        '## In the frequency domain\n\n' +
        'For a sine wave the capacitor has reactance $X_C = 1/(2\\pi f C)$, so the integrator is an inverting amplifier with gain $X_C/R$. That gain halves every time the frequency doubles: on a [[Bode plot]] it is a straight line falling at **20 dB per decade**, the same slope as a first-order [[low-pass filter]], but without the flat part. The gain is exactly 1 at the **unity-gain frequency** $f_u$.' },
      { type: 'formula', tex: '|A_v| = \\frac{1}{2 \\pi f R C} \\quad f_u = \\frac{1}{2 \\pi R C}', caption: 'Gain of an ideal integrator for a sine wave, and the frequency where it equals 1.',
        where: [['|A_v|', 'size of the voltage gain'], ['f_u', 'unity-gain frequency of the integrator, Hz']] },

      { type: 'text', md:
        '## The differentiator\n\n' +
        'Now swap the parts: the capacitor at the input, the resistor in the feedback. The current into a capacitor depends on how fast the voltage across it changes, $I = C \\cdot \\Delta V/\\Delta t$. The − input is held at 0 V, so the capacitor sees the whole input: the current is $C$ times the input’s rate of change. That current flows through $R$ and makes the output.' },
      { type: 'formula', tex: 'V_{out} = -R C \\cdot \\frac{\\Delta V_{in}}{\\Delta t}', caption: 'Output of a differentiator: proportional to the slope of the input.',
        where: [['\\Delta V_{in}/\\Delta t', 'rate of change of the input, V/s'], ['R C', 'time constant, s']] },
      { type: 'text', md:
        'A **ramp** has a constant slope, so the output is a constant voltage. A **triangle** wave is two slopes, up and down, so the output is a square wave. A **square** wave is flat (zero output) except at its edges, where the slope is enormous: the output is a spike at every edge. A steady input gives no output at all.' },
      { type: 'example', title: 'A ramp into a differentiator',
        problem: 'A differentiator has $R$ = 10 kΩ and $C$ = 47 nF. Its input is a ramp rising at 2 V per millisecond. What is the output? What if the input is a ±1 V triangle wave at 500 Hz?',
        steps: [
          '$R C$ = 10 kΩ × 47 nF = 0.47 ms; the slope is 2 V/ms = 2000 V/s.',
          '$V_{out}$ = −0.47 ms × 2000 V/s = **−0.94 V**, steady for as long as the ramp lasts.',
          'The triangle rises 2 V in half a period (1 ms): slope +2000 V/s, then −2000 V/s. The output is a square wave between **−0.94 V and +0.94 V**.',
        ],
        answer: '−0.94 V during the ramp; a ±0.94 V square wave for the triangle.' },
      { type: 'sim', id: 'integrator-differentiator-scope', params: { mode: 'diff', wave: 'triangle', amp: 1, f: 1000, R: 10000, C: 1e-8, rs: 'none', noise: false }, title: 'Differentiator on the scope',
        caption: 'A triangle in, a square out: with $R C$ = 0.1 ms and a slope of ±4 V/ms the levels are ∓0.4 V. Switch to a square input to see the spikes, then add noise and compare *Series resistor* None with 4.7 kΩ.' },
      { type: 'text', md:
        '### Why differentiators are noisy\n\n' +
        'A differentiator’s gain is $2\\pi f R C$: it **rises** 20 dB per decade, the mirror image of the integrator. Noise is usually fast, so it is amplified far more than the signal. Noise at a hundred times the signal frequency gets a hundred times more gain than the signal does, so a few millivolts of it can swamp the output.\n\n' +
        'The fix is a resistor $R_s$ in series with the input capacitor. At low frequencies $C$ dominates and the circuit differentiates; above $f_H = 1/(2\\pi R_s C)$ the input looks like $R_s$ and the gain levels off at $R/R_s$. A small capacitor across $R$ does a similar job. Choose $f_H$ a few times above the highest signal frequency.' },
      { type: 'check', question: { type: 'mcq',
        q: 'A differentiator works well on a clean triangle wave, but its output is buried in fuzz when the input carries a little high-frequency noise. What is the usual fix?',
        choices: ['Add a resistor in series with the input capacitor', 'Remove the feedback resistor', 'Raise the supply voltage', 'Make $R C$ larger'], answer: 0,
        explain: 'The series resistor caps the gain at $R/R_s$ above $f_H = 1/(2\\pi R_s C)$, so fast noise is no longer amplified more and more. A larger $R C$ would raise the gain for the noise as well as the signal.' } },

      { type: 'compare', items: [
        { title: 'Integrator', md: '* Capacitor in the feedback path\n* Output: running total of the input, rate $-V_{in}/(R C)$\n* Square → triangle; DC → ramp\n* Gain falls 20 dB/decade: smooths noise\n* Problem: drift into saturation; cure: $R_f$ across $C$ or a reset switch' },
        { title: 'Differentiator', md: '* Capacitor at the input\n* Output: $-R C$ × slope of the input\n* Triangle → square; square → spikes\n* Gain rises 20 dB/decade: amplifies noise\n* Problem: noise and instability; cure: $R_s$ in series with $C$' },
      ] },
      { type: 'callout', kind: 'tip', title: 'Choosing the capacitor', md:
        'For an integrator use a film capacitor (polyester or polypropylene). Its leakage is tiny, so it holds charge like the ideal one in the formula. An electrolytic leaks, drifts with temperature, and must not see a reverse voltage, which an integrator’s output delivers every other half-cycle.' },
      { type: 'reveal', title: 'Diodes inside the loop: precision rectifiers and peak detectors', md:
        'The same trick of hiding a component inside the feedback loop works with diodes. An ordinary diode needs about 0.6 V before it conducts, so it cannot rectify a 0.2 V signal. Put it between the op-amp output and the feedback point and the op-amp’s huge gain drives its own output up by whatever the diode needs: the result behaves like a perfect diode that conducts at the first millivolt, a [[precision rectifier]].\n\n' +
        'Follow that diode with a capacitor and a follower and the capacitor charges to the highest voltage the input has reached and stays there: a [[peak detector]]. It is a cousin of the integrator: the op-amp delivers whatever current the capacitor needs, but only in one direction.' },

      { type: 'sim', id: 'analog-builder', params: { preset: 'integrator', height: 360 }, title: 'Build it: an integrator with a leak resistor',
        caption: 'The builder’s integrator uses the values of the scope bench above: a 1 V square wave at 1 kHz, R1 = 10 kΩ and C1 = 100 nF, so the triangle is again about 0.5 V peak to peak. Across the capacitor sits a leak resistor R2 = 220 kΩ ($f_L$ ≈ 7 Hz, DC gain −22). The triangle starts off-center and R2 slowly pulls it back around 0 V. Click V1 and halve the frequency to 500 Hz: each ramp lasts twice as long and the output doubles to about 1 V peak to peak. Then change C1 to 220 nF: the ramps are slower and the triangle shrinks to less than half. The *Bode plot* tab shows the gain flat at low frequencies, then falling 20 dB per decade above $f_L$.' },

      { type: 'keypoints', items: [
        'Integrator: $R$ in, $C$ in the feedback. The virtual ground makes the input current $V_{in}/R$ constant; it all charges $C$.',
        'The output ramps at $-V_{in}/(R C)$ volts per second until it saturates.',
        'Square in → triangle out, $V_{out(p-p)} = V_p/(2 f R C)$; the output halves when the frequency doubles (−20 dB/decade).',
        'Offsets make an integrator drift into saturation. A resistor $R_f$ across $C$ stops it, but below $f_L = 1/(2\\pi R_f C)$ the circuit no longer integrates.',
        'Differentiator: $C$ in, $R$ in the feedback; $V_{out} = -R C \\cdot \\Delta V_{in}/\\Delta t$. Ramp → constant, triangle → square, square → spikes.',
        'Its gain rises 20 dB/decade, so it amplifies noise; a series resistor $R_s$ limits the high-frequency gain to $R/R_s$.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'An integrator has $R$ = 22 kΩ and $C$ = 0.1 µF. A steady +1 V is applied. At what rate does the output change? (Give the sign; V/s.)',
        answer: -454.5, unit: 'V/s', tolerance: 0.02,
        calc: [{ expr: '22e3*0.1e-6', label: 'RC' }, { expr: '-1/Ans', label: 'Rate = −Vin/RC' }],
        explain: '$R C$ = 2.2 ms, so the rate is −1 V / 2.2 ms = **−455 V/s**: the output ramps down.' },
      { type: 'mcq', q: 'A square wave drives an op-amp integrator that is not saturating. What does the output look like?',
        choices: ['A square wave, inverted', 'A triangle wave', 'Spikes at each edge', 'A steady DC level'], answer: 1,
        explain: 'Each half of the square is a constant input, which produces a straight ramp. Alternating ramps down and up make a triangle wave.' },
      { type: 'tf', q: 'Without a resistor across the capacitor, even a tiny DC offset at an integrator’s input will eventually drive the output into saturation.',
        answer: true, explain: 'The integrator adds the offset up over time. With $R C$ = 1 ms, 2 mV of offset makes the output move 2 V every second.' },
      { type: 'numeric', q: 'A differentiator has $R C$ = 1 ms. Its input rises steadily at 0.5 V per millisecond. What is the output voltage? (Give the sign.)',
        answer: -0.5, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '0.5/1e-3', label: 'Input slope, V/s' }, { expr: '-1e-3*Ans', label: 'Vout = −RC × slope' }],
        explain: '$V_{out} = -R C \\cdot \\Delta V_{in}/\\Delta t$ = −1 ms × 500 V/s = **−0.5 V**.' },
      { type: 'multi', q: 'Which changes make an integrator’s output ramp *faster* for the same input voltage? (Select all that apply.)',
        choices: ['A smaller input resistor $R$', 'A smaller capacitor $C$', 'A larger input resistor $R$', 'A larger capacitor $C$'], answer: [0, 1],
        explain: 'The rate is $V_{in}/(R C)$: a smaller $R$ gives more current, and a smaller $C$ changes voltage faster for the same current.' },
      { type: 'match', q: 'Match each input and circuit with the output.',
        pairs: [['Square wave into an integrator', 'Triangle wave'], ['Triangle wave into a differentiator', 'Square wave'], ['Steady DC into an integrator', 'Ramp'], ['Square wave into a differentiator', 'Spikes at the edges']],
        explain: 'An integrator turns levels into slopes; a differentiator turns slopes into levels.' },
      { type: 'numeric', q: 'What is the unity-gain frequency of an integrator with $R$ = 10 kΩ and $C$ = 15 nF?',
        answer: 1061, unit: 'Hz', tolerance: 0.02, calc: '1/(2*pi*10e3*15e-9)',
        explain: '$f_u = 1/(2\\pi R C)$ = 1/(2π × 10 kΩ × 15 nF) = **1.06 kHz**. Below it the gain is more than 1; above it, less.' },
      { type: 'order', q: 'Put the integrator’s operation in order, for a steady positive input.',
        items: ['The feedback holds the − input at 0 V', 'A constant current $V_{in}/R$ flows through $R$', 'All of it flows onto the capacitor', 'The capacitor voltage rises at $I/C$', 'The output ramps down at the same rate'],
        explain: 'Virtual ground, Ohm’s law, no current into the op-amp, the capacitor equation, and the minus sign from the inverting connection.' },
      { type: 'text', q: 'What is the name of an op-amp circuit whose output is proportional to the rate of change of its input?',
        answer: ['differentiator', 'differentiating amplifier', 'op-amp differentiator', 'a differentiator'],
        explain: 'A **differentiator**: capacitor at the input, resistor in the feedback.' },
      { type: 'gen', exercise: 'integrator-ramp-time' },
    ],
  });
})();
