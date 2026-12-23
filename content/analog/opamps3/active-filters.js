/* Op-amp circuits III — lesson: Active filters */
(function () {
  'use strict';
  const F = EL.oa3Figs; // the figures: figs-filters.js

  EL.lesson({
    id: 'active-filters',
    subcategory: 'op-amps',
    title: 'Active filters',
    summary: 'Add an op-amp to R and C and you get filters that buffer, give gain and cascade without loading: first-order sections, Sallen-Key second-order low-pass and high-pass stages, Butterworth, Bessel and Chebyshev responses, steeper filters built from stages, multiple-feedback band-pass filters and hum notches.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Explain why an op-amp improves an RC filter: buffering, gain, no inductors and stages that cascade without loading',
      'Calculate the cutoff frequency, Q and passband gain of first-order and Sallen-Key second-order low-pass and high-pass filters',
      'Compare Bessel, Butterworth and Chebyshev responses and relate the roll-off to the filter order',
      'Design a multiple-feedback band-pass filter for a given center frequency, Q and bandwidth',
      'Describe band-reject (notch) filters and choose components for a 60 Hz hum notch',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 19, section 19-5 Active Filters (low-pass, high-pass and band-pass responses)' },
      { book: 'terrell', where: 'Chapter 5, Active Filters: 5.1 fundamentals, 5.2 low-pass, 5.3 high-pass, 5.4 band-pass, 5.5 band-reject' },
      { book: 'grob', where: 'Chapter 26, Filters (passive filter types, decibels and response curves, the background for this lesson)' },
      { book: 'scherz', where: 'Chapter 9, Filters (9.8 Active Filter Design, 9.9 Integrated Filter Circuits)' },
    ],
    tags: ['active filter', 'sallen-key', 'butterworth', 'chebyshev', 'bessel', 'band-pass', 'notch', 'roll-off', 'op-amp'],
    blocks: [
      {
        type: 'text',
        md:
          'In [Passive filters and decibels](#lesson-passive-filters) a resistor and a capacitor made a frequency-dependent voltage divider. That works, but it has three weaknesses. The output sags as soon as you connect a load, because the load becomes part of the divider. The output can never be bigger than the input. And to get a steep, sharp filter from passive parts you need inductors — heavy, expensive, and at audio frequencies enormous.\n\n' +
          'Put an [[operational amplifier|op-amp]] after (or around) the RC network and all three problems go away. That is an [[active filter]]: resistors and capacitors decide the frequencies, the op-amp provides isolation, gain and — with feedback — the sharp corner that used to need a coil.',
      },
      { type: 'figure', svg: F.filterTypes(), caption: 'The four jobs a filter can do, as gain against frequency. The edge of a passband is the **cutoff frequency**, where the gain is 3 dB below its passband value. Beyond it the gain falls by 20 dB per decade for every pole of the filter. This lesson builds all four from resistors, capacitors and op-amps.' },
      {
        type: 'compare',
        items: [
          { title: 'Passive RC filter', md: 'No power supply needed and works up to very high frequencies. But the load changes the response, the gain is at most 1, two RC sections in a row load each other, and a sharp corner (high Q) needs an inductor.' },
          { title: 'Active RC filter', md: 'The op-amp’s high input resistance does not load the network, and its near-zero output resistance drives any load. The gain can be set above 1, stages chain together without interacting, and feedback gives high Q without inductors. Limits: it needs a supply, and the op-amp’s bandwidth and [[slew rate]] cap the usable frequency.' },
        ],
      },
      { type: 'figure', svg: F.loading(), caption: 'Hang a 10 kΩ load on a passive RC filter and it becomes part of the divider: the whole response drops by 6 dB and the corner moves from 1 kHz to 2 kHz. With a follower between the filter and the load, the load cannot change anything.' },
      {
        type: 'callout',
        kind: 'key',
        title: 'The golden rules still apply',
        md: 'Every circuit in this lesson is analyzed with the two rules from [The operational amplifier](#lesson-op-amp-basics): with negative feedback the two inputs sit at the same voltage, and no current flows into them. A follower copies the voltage on its + input to its output; a [non-inverting amplifier](#lesson-inverting-noninverting) multiplies it by $1 + R_f/R_i$.',
      },
      { type: 'text', md: '## First-order active filters' },
      {
        type: 'text',
        md:
          'The simplest active filter is a passive RC section followed by a non-inverting amplifier. The RC section sets the shape exactly as before; the amplifier buffers it (so a load cannot change the corner) and adds gain. One capacitor means one [[pole]]: the response falls at 20 dB per [[decade]] beyond the [[cutoff frequency]], no faster than the passive version.',
      },
      { type: 'figure', svg: F.firstOrder(), caption: 'First-order active filters. The RC section (blue) sets $f_c$; the non-inverting amplifier isolates it and sets the passband gain. Swap R and C to turn low-pass into high-pass.' },
      {
        type: 'formula',
        tex: 'f_c = \\frac{1}{2\\pi RC} \\qquad A_v = 1 + \\frac{R_f}{R_i}',
        caption: 'First-order active filter: cutoff frequency and passband gain',
        where: [
          ['f_c', 'cutoff (−3 dB) frequency in hertz'],
          ['R, C', 'the filter resistor and capacitor'],
          ['A_v', 'voltage gain in the passband'],
          ['R_f, R_i', 'feedback and input (to ground) resistors of the non-inverting amplifier'],
        ],
      },
      { type: 'text', md: '## Second-order filters: the Sallen-Key circuit' },
      {
        type: 'text',
        md:
          'To roll off faster you need a second reactive part. Two RC sections in a row would give 40 dB per decade, but their corner is soft and droopy (even with a buffer between them the response is already 6 dB down at the corner; without one the second section loads the first and it is 9.5 dB down). The [[Sallen-Key filter]] fixes that with a clever piece of [[positive feedback]]: one of the two capacitors (or resistors, in the high-pass version) is returned not to ground but to the op-amp output.\n\n' +
          'Near the cutoff frequency the output, which follows the input, pushes the middle node up through that feedback part and props up the response just where it would otherwise sag. How much it props it up is measured by the stage’s [[quality factor|Q]]. A low Q gives a gentle, rounded corner; a high Q gives a peak.',
      },
      { type: 'figure', svg: F.orders(), caption: 'Left: one pole falls 20 dB per decade, two poles 40 dB per decade. Right: the corner of four circuits. Two RC sections in a row are already 6 dB down at $f_c$ (9.5 dB without a buffer between them). The Sallen-Key stage holds the response up to −3 dB at $f_c$, as sharp a corner as two poles can give without a peak.' },
      { type: 'figure', svg: F.sallenKey(), caption: 'Unity-gain Sallen-Key stages. The op-amp is a voltage follower; the part numbered 1 (blue) is returned to the output and the part numbered 2 goes to ground. The high-pass is the low-pass with every R and C swapped.' },
      {
        type: 'formula',
        tex: 'f_c = \\frac{1}{2\\pi\\sqrt{R_1 R_2 C_1 C_2}} \\qquad Q_{LP} = \\frac{1}{2}\\sqrt{\\frac{C_1}{C_2}} \\qquad Q_{HP} = \\frac{1}{2}\\sqrt{\\frac{R_2}{R_1}}',
        caption: 'Unity-gain Sallen-Key: natural frequency, and Q with equal resistors (low-pass) or equal capacitors (high-pass)',
        where: [
          ['f_c', 'natural (corner) frequency; for a Butterworth stage it is also the −3 dB frequency'],
          ['C_1, R_1', 'the part fed back to the output'],
          ['C_2, R_2', 'the part from the + input to ground'],
          ['Q', 'quality factor of the stage; 0.707 gives the Butterworth response'],
        ],
      },
      {
        type: 'text',
        md:
          'So a unity-gain low-pass stage with equal resistors needs $C_1 = 2C_2$ for $Q = 0.707$, and the high-pass version with equal capacitors needs $R_2 = 2R_1$. Engineers sometimes quote the **damping factor** instead, which is simply $1/Q$: a Butterworth stage has a damping factor of 1.414.',
      },
      { type: 'figure', svg: F.qFamily(), caption: 'What Q does to a second-order low-pass stage. At the natural frequency $f_0$ the gain is simply Q, so a low Q rounds the corner off and a high Q lifts it into a peak. Q = 0.707 is the highest value with no peak at all.' },
      {
        type: 'example',
        title: 'Designing a 1 kHz Sallen-Key low-pass filter',
        problem: 'Design a unity-gain Sallen-Key low-pass filter with a Butterworth response and a 1 kHz cutoff, using two 10 kΩ resistors. Then choose standard capacitors and find what you actually get.',
        figure: { svg: F.sallenKeyGiven(), caption: 'The stage to design: the resistors are given, the two capacitors are not.' },
        solved: { svg: F.sallenKeySolved(), caption: 'With standard capacitors the corner lands 7 % high and the response (solid) is 3 dB down at 1.12 kHz instead of 1 kHz: close enough to the ideal curve (dashed) for most jobs.' },
        steps: [
          'Butterworth means $Q = 0.707$, so $\\frac{1}{2}\\sqrt{C_1/C_2} = 0.707$, which gives $C_1 = 2C_2$.',
          'With $C_1 = 2C_2$: $\\sqrt{C_1C_2} = \\sqrt{2}\\,C_2$, so $f_c = 1/(2\\pi R\\sqrt{2}\\,C_2)$.',
          '$C_2 = 1/(2\\pi \\times 1000 \\times 10,000 \\times 1.414) = 11.3$ nF and $C_1 = 22.5$ nF.',
          'Nearest standard values: $C_1 = 22$ nF, $C_2 = 10$ nF. Then $f_c = 1/(2\\pi \\times 10^4 \\sqrt{22 \\times 10 \\times 10^{-18}}) = 1.07$ kHz and $Q = \\frac{1}{2}\\sqrt{2.2} = 0.74$ — a hair above Butterworth.',
        ],
        answer: 'Ideal: $C_1$ = 22.5 nF, $C_2$ = 11.3 nF. With 22 nF and 10 nF: $f_c$ ≈ 1.07 kHz, Q ≈ 0.74',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A unity-gain Sallen-Key low-pass filter has $R_1 = R_2 = 22$ kΩ, $C_1 = 6.8$ nF and $C_2 = 3.3$ nF. What is its corner frequency?',
          answer: 1527,
          unit: 'Hz',
          tolerance: 0.02,
          calc: [{ expr: 'sqrt(6.8e-9*3.3e-9)', label: '√(C1C2)', eng: false }, { expr: '1/(2*pi*22e3*Ans)', label: 'fc' }],
          explain: '$\\sqrt{C_1C_2} = \\sqrt{6.8 \\times 3.3}$ nF = 4.74 nF, so $f_c = 1/(2\\pi \\times 22,000 \\times 4.74 \\times 10^{-9}) = 1.53$ kHz. (Its Q is $\\frac{1}{2}\\sqrt{6.8/3.3} = 0.72$, so this is very nearly a Butterworth filter.)',
        },
      },
      {
        type: 'reveal',
        title: 'The equal-component Sallen-Key: set Q with the gain',
        md:
          'Another way to build the stage is to make both resistors equal ($R$) and both capacitors equal ($C$), and replace the follower with a non-inverting amplifier of gain $K = 1 + R_f/R_i$. Then $f_0 = 1/(2\\pi RC)$ and $Q = 1/(3 - K)$, so the gain alone sets the Q. A Butterworth response needs $K = 3 - \\sqrt{2} = 1.586$, i.e. $R_f = 0.586\\,R_i$. With $K = 3$ the Q becomes infinite and the circuit oscillates — a first glimpse of the [oscillators](#lesson-oscillators) lesson. The price of this convenient design is a passband gain of 1.586 (4 dB) that you cannot choose freely.',
      },
      {
        type: 'sim',
        id: 'active-filter-bench',
        params: { type: 'lp', order: 2, resp: 'butter', form: 'unity', fc: 1000, f: 1000 },
        caption: 'A second-order Sallen-Key low-pass filter with its Bode plot and a scope. Try the three responses, switch to the equal-component form, then select **4th** order and compare the slopes. A square-wave input shows the overshoot of each response.',
      },
      { type: 'text', md: '## Butterworth, Bessel and Chebyshev' },
      {
        type: 'text',
        md:
          'For a given order you cannot have everything: a flat passband, a sharp corner and a clean step response pull against each other. Choosing the Q of each stage chooses the compromise. Three standard choices have names:',
      },
      {
        type: 'table',
        head: ['Response', 'Second-order Q', 'Passband', 'Near the corner', 'Square-wave (step) response'],
        rows: [
          ['[[Bessel response|Bessel]]', '0.58', 'Droops gently well before $f_c$', 'Slowest transition', 'Almost no overshoot (about 0.4 %); all frequencies delayed by nearly the same time'],
          ['[[Butterworth response|Butterworth]]', '0.707', '**Maximally flat**, no ripple', 'Moderate', 'About 4 % overshoot'],
          ['[[Chebyshev response|Chebyshev]] (1 dB)', '0.96', 'Ripples by 1 dB', 'Sharpest', 'About 15 % overshoot and ringing'],
        ],
        caption: 'All three roll off at the same final slope for a given order. What differs is how they get there. Audio and general-purpose filters usually use Butterworth; Bessel suits pulses and data; Chebyshev buys sharpness at the cost of ripple.',
      },
      { type: 'figure', svg: F.responses(), caption: 'The three second-order responses, drawn for the same −3 dB frequency. Left: the Chebyshev stage rises 1 dB before the corner and then falls fastest; the Bessel stage starts to droop earliest. Right: the price is paid in the step response, where the Chebyshev stage overshoots by 15 % and rings while the Bessel stage hardly overshoots at all.' },
      {
        type: 'formula',
        tex: '\\text{roll-off} = 20n \\text{ dB/decade} = 6n \\text{ dB/octave}',
        caption: 'Final slope of an n-th order filter',
        where: [
          ['n', 'the order: the number of poles, i.e. the number of capacitors that shape the response'],
        ],
      },
      {
        type: 'text',
        md:
          'For a steeper [[roll-off]] you cascade stages: two second-order stages make a fourth-order filter (−80 dB per decade), a second-order and a first-order stage make a third-order filter (−60 dB per decade). Because each op-amp output is a near-perfect voltage source, the stages do not load each other and the overall gain is simply the product of the stage gains — or the sum of their decibels.',
      },
      { type: 'figure', svg: F.cascade(), caption: 'A fourth-order Butterworth filter. The two stages share the same corner frequency but **not** the same Q. At $f_c$ the first is 5.3 dB down and the second is 2.3 dB up, and the two add to exactly −3 dB with a flat passband. Two identical Butterworth stages (dashed) would be 6 dB down there.' },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Two Butterworth stages do not make a Butterworth filter',
        md: 'Cascading two identical second-order Butterworth stages gives a fourth-order slope, but at the old corner frequency the response is −6 dB (two lots of −3 dB) and the corner is rounded. A true fourth-order Butterworth uses stage Qs of 0.54 and 1.31; a fourth-order Chebyshev or Bessel uses its own pair. Tables of these values are in every filter handbook; the simulation above uses them when you choose 4th order.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A low-pass filter must reduce a signal one decade above its cutoff frequency by at least 55 dB. What is the lowest order that can do it?',
          choices: ['1', '2', '3', '4'],
          answer: 2,
          explain: 'Each order adds 20 dB per decade: second order gives about 40 dB one decade out, third order about 60 dB. So a **third-order** filter (for example a second-order stage followed by a first-order stage) is needed.',
        },
      },
      { type: 'text', md: '## Band-pass filters' },
      {
        type: 'text',
        md:
          'A [[band-pass filter]] keeps a range of frequencies around a center frequency $f_0$. There are two ways to make one.\n\n' +
          '* **Wide band:** cascade a high-pass filter (lower corner $f_{c1}$) and a low-pass filter (upper corner $f_{c2}$). The center is the geometric mean $f_0 = \\sqrt{f_{c1}f_{c2}}$, and the [[bandwidth]] is roughly $f_{c2} - f_{c1}$. This suits a speech band of 300 Hz to 3.4 kHz.\n' +
          '* **Narrow band:** use a single second-order band-pass stage whose Q sets the sharpness, with $BW = f_0/Q$. The usual circuit is the [[multiple-feedback filter]] (MFB): an inverting op-amp with two feedback paths, one through a capacitor and one through a resistor.',
      },
      { type: 'figure', svg: F.bandpass(), caption: 'Left: the speech band, made by a 300 Hz high-pass followed by a 3.4 kHz low-pass. Right: single band-pass stages centered on 1 kHz. Raising Q from 2 to 10 narrows the band from 500 Hz to 100 Hz without moving its center.' },
      { type: 'figure', svg: F.mfb(), caption: 'Multiple-feedback band-pass filter. $C_1$ and $R_3$ are the two feedback paths; with $C_1 = C_2 = C$ the design equations below give $R_1$, $R_2$ and $R_3$.' },
      {
        type: 'formula',
        tex: 'R_3 = \\frac{Q}{\\pi f_0 C} \\qquad R_1 = \\frac{R_3}{2A_0} \\qquad R_2 = \\frac{Q}{2\\pi f_0 C\\,(2Q^2 - A_0)} \\qquad BW = \\frac{f_0}{Q}',
        caption: 'Multiple-feedback band-pass design with equal capacitors',
        where: [
          ['f_0', 'center frequency'],
          ['Q', 'quality factor; higher Q, narrower band'],
          ['A_0', 'magnitude of the (inverting) gain at $f_0$; it must be less than $2Q^2$'],
          ['BW', 'bandwidth between the two −3 dB frequencies'],
        ],
      },
      {
        type: 'example',
        title: 'A 1 kHz band-pass filter with Q = 5',
        problem: 'Design an MFB band-pass filter centered on 1 kHz with Q = 5 and a gain of 1 at the center, using two 10 nF capacitors. What is its bandwidth?',
        figure: { svg: F.mfbGiven(), caption: 'The capacitors are chosen first; the three resistors follow from $f_0$, Q and the gain.' },
        solved: { svg: F.mfbSolved(), caption: 'The finished filter and its response. The band is 200 Hz wide but not quite symmetrical: 95 Hz below 1 kHz and 105 Hz above. Note how small $R_2$ is beside the other two: it is what makes a Q of 5 possible with a gain of only 1.' },
        steps: [
          '$R_3 = Q/(\\pi f_0 C) = 5/(\\pi \\times 1000 \\times 10^{-8}) = 159$ kΩ.',
          '$R_1 = R_3/(2A_0) = 159/2 = 79.6$ kΩ.',
          '$R_2 = 5/(2\\pi \\times 1000 \\times 10^{-8} \\times (2 \\times 25 - 1)) = 5/(3.08 \\times 10^{-3}) = 1.62$ kΩ.',
          '$BW = f_0/Q = 1000/5 = 200$ Hz, so the band runs from about 905 Hz to 1105 Hz. (The two edges are not quite symmetrical about 1 kHz: $f_0$ is their geometric mean.)',
        ],
        answer: '$R_3$ ≈ 159 kΩ, $R_1$ ≈ 79.6 kΩ, $R_2$ ≈ 1.62 kΩ; bandwidth 200 Hz',
      },
      {
        type: 'sim',
        id: 'active-filter-bench',
        params: { type: 'bp', order: 2, fc: 1000, Q: 5, f: 1000 },
        caption: 'The multiple-feedback band-pass filter. Change Q and watch the band narrow while the center stays put; the readout gives the bandwidth. Switch to **Notch** for the band-reject version.',
      },
      { type: 'text', md: '## Band-reject (notch) filters' },
      {
        type: 'text',
        md:
          'A [[band-stop filter|band-reject filter]] does the opposite: it removes a narrow band and passes everything else. Its best-known job is killing power-line **hum** (60 Hz in North America, 50 Hz in most other countries), picked up by long cables, sensors and guitar pickups, without disturbing the signal on either side.\n\n' +
          'One way is to subtract a band-pass output from the input: at $f_0$ the two cancel, elsewhere the band-pass output is small and the input passes through. Another is the passive [[twin-T network|twin-T]] network: a high-pass T (two capacitors, a resistor to ground) and a low-pass T (two resistors, a capacitor to ground) in parallel. At $f_0 = 1/(2\\pi RC)$ their outputs are equal and opposite and cancel. On its own the twin-T has a broad notch (Q of only 1/4), so it is usually combined with an op-amp; feeding back part of the output to the network’s ground point sharpens the notch a great deal.',
      },
      { type: 'figure', svg: F.twinT(), caption: 'A twin-T notch network with a follower to buffer it. The two T networks cancel at $f_0 = 1/(2\\pi RC)$; real notches reach 40 to 60 dB, limited by how well the parts match.' },
      { type: 'figure', svg: F.notch(), caption: 'A 60 Hz notch, computed. The plain twin-T removes the hum but also takes more than 3 dB off everything between 14 Hz and 254 Hz. Feeding most of the output back to the foot of the network leaves the depth alone and narrows the notch to a few hertz either side of 60 Hz.' },
      {
        type: 'example',
        title: 'A 60 Hz hum notch',
        problem: 'A twin-T notch is to remove 60 Hz power-line hum. Using 100 nF capacitors (and 200 nF for the 2C position), what resistor values are needed? What would you change where the line frequency is 50 Hz?',
        figure: { svg: F.twinTGiven(), caption: 'The capacitors are fixed; the two resistor values set the notch frequency.' },
        solved: { svg: F.twinTSolved(), caption: 'The notch with its values. Only the resistors change with the line frequency.' },
        steps: [
          '$R = 1/(2\\pi f_0 C) = 1/(2\\pi \\times 60 \\times 100 \\times 10^{-9}) = 26.5$ kΩ, and $R/2 = 13.3$ kΩ.',
          '26.5 kΩ is not a standard value. Use 1 % parts close to these (26.7 kΩ and 13.3 kΩ, which put the notch at 59.6 Hz) or trim one resistor. The plain twin-T notch is broad, so a fraction of a hertz does not matter; its depth depends on how well the parts match.',
          'For 50 Hz: $R = 1/(2\\pi \\times 50 \\times 100 \\times 10^{-9}) = 31.8$ kΩ, $R/2 = 15.9$ kΩ.',
        ],
        answer: 'R ≈ 26.5 kΩ and R/2 ≈ 13.3 kΩ for 60 Hz; 31.8 kΩ and 15.9 kΩ for 50 Hz',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Real op-amps limit active filters',
        md: 'An op-amp’s gain falls with frequency (its [[gain-bandwidth product]]), so every active filter stops working somewhere. A high-pass filter becomes, in practice, a wide band-pass filter whose upper edge is set by the op-amp. Rules of thumb: choose an op-amp whose gain-bandwidth is at least 100 × the filter’s gain × Q × $f_c$, and check the [[slew rate]] if the filter handles large signals near its top frequency. Choose the capacitors first (they come in fewer values), then calculate the resistors, and keep the resistors between about 1 kΩ and 100 kΩ.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Floyd, section 19-5, introduces the low-pass, high-pass and band-pass responses and the Sallen-Key circuit with its damping factor. Terrell’s Chapter 5 goes further: Butterworth low-pass and high-pass designs (5.2, 5.3), multiple-feedback band-pass filters (5.4) and twin-T band-reject filters (5.5). Grob’s Chapter 26 is the passive background.',
      },
      { type: 'text', md: '## Build it yourself\n\nThe circuit builder has the Sallen-Key low-pass filter of the worked example above, wired and running. It is a full circuit simulation, so you can change any part, move the probes and read the Bode plot.' },
      {
        type: 'sim',
        id: 'analog-builder',
        params: { preset: 'sallen-key', height: 400 },
        title: 'Sallen-Key low-pass filter in the circuit builder',
        caption: 'The values are those of the worked example: $R_1 = R_2$ = 10 kΩ, $C_1$ = 22 nF and $C_2$ = 10 nF, so $f_0$ = 1.07 kHz and Q = 0.74. Open the **Bode plot**: the −3 dB point reads about 1.12 kHz, a little above $f_0$ because Q is slightly more than 0.707, and beyond it the gain falls 40 dB per decade. Select the generator $V_1$ and set it to 1.07 kHz: the output is 0.74 of the input, because the gain at $f_0$ equals Q. Then change $C_1$ to 47 nF and $C_2$ to 4.7 nF (Q = 1.58) and the curve grows a peak of about 4.4 dB just below 1 kHz. Above roughly 50 kHz the curve turns up again: the op-amp is running out of gain and some signal leaks through $C_1$, a real weakness of this circuit.',
      },
      {
        type: 'keypoints',
        items: [
          'An active filter combines R and C with an op-amp: no inductors, gain above 1, no loading, and stages that cascade cleanly.',
          'First order: $f_c = 1/(2\\pi RC)$, −20 dB per decade, gain set by $1 + R_f/R_i$.',
          'Sallen-Key second order: $f_c = 1/(2\\pi\\sqrt{R_1R_2C_1C_2})$; Q set by the component ratio (unity gain) or by the gain, $Q = 1/(3-K)$ (equal components).',
          'Q chooses the response: Bessel 0.58 (best step response), Butterworth 0.707 (flattest passband), Chebyshev higher (sharpest corner, passband ripple).',
          'Roll-off is 20 dB per decade per pole; cascade stages with the right individual Qs for higher orders.',
          'Band-pass: $BW = f_0/Q$; wide bands by cascading high-pass and low-pass, narrow bands with a multiple-feedback stage.',
          'Notch filters (band-subtract or twin-T, $f_0 = 1/(2\\pi RC)$) remove one frequency, typically 60 Hz power-line hum (50 Hz where that is the line frequency).',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why are audio-frequency filters with a sharp corner usually built as active filters rather than passive ones?',
        choices: [
          'They avoid large inductors and the op-amp prevents the stages and the load from interacting',
          'Op-amps make the cutoff frequency independent of R and C',
          'Active filters do not need a power supply',
          'Passive filters cannot attenuate high frequencies',
        ],
        answer: 0,
        explain: 'A sharp passive filter at audio frequencies needs big inductors, and each section loads the one before. An op-amp gives high Q from R and C alone and isolates each stage. It does need a supply, and R and C still set the frequency.',
      },
      {
        type: 'numeric',
        q: 'An equal-component Sallen-Key low-pass filter uses R = 4.7 kΩ and C = 22 nF. What is its natural frequency $f_0$?',
        answer: 1539,
        unit: 'Hz',
        tolerance: 0.02,
        calc: '1/(2*pi*4.7e3*22e-9)',
        explain: '$f_0 = 1/(2\\pi RC) = 1/(2\\pi \\times 4700 \\times 22 \\times 10^{-9}) = 1.54$ kHz.',
      },
      {
        type: 'numeric',
        q: 'In an equal-component Sallen-Key stage, what amplifier gain K gives a Butterworth response (Q = 0.707)?',
        answer: 1.586,
        tolerance: 0.01,
        calc: '3-1/0.707',
        explain: '$Q = 1/(3 - K)$, so $K = 3 - 1/Q = 3 - 1.414 = 1.586$ (for example $R_i$ = 10 kΩ and $R_f$ = 5.86 kΩ).',
      },
      {
        type: 'tf',
        q: 'Two identical second-order Butterworth stages in cascade make a fourth-order Butterworth filter with the same cutoff frequency.',
        answer: false,
        explain: 'The slope becomes −80 dB per decade, but each stage is −3 dB at the corner, so the cascade is −6 dB there and the knee is rounded. A real fourth-order Butterworth needs stage Qs of 0.54 and 1.31.',
      },
      {
        type: 'multi',
        q: 'Compared with a Butterworth filter of the same order, which statements about a Chebyshev filter are true?',
        choices: ['It falls off more sharply just beyond the corner', 'Its passband has ripple', 'It overshoots more on a square wave', 'Its final roll-off is steeper by 20 dB per decade'],
        answer: [0, 1, 2],
        explain: 'Chebyshev trades a ripple in the passband and more overshoot for a sharper transition. Far from the corner every response of the same order rolls off at the same 20n dB per decade.',
      },
      {
        type: 'order',
        q: 'Put these second-order responses in order of increasing Q.',
        items: ['Bessel', 'Butterworth', 'Chebyshev (1 dB ripple)'],
        explain: 'Bessel (about 0.58) is the most damped, Butterworth is 0.707, and the 1 dB Chebyshev has a Q near 0.96 — which is why it overshoots most.',
      },
      {
        type: 'match',
        q: 'Match each job with the filter that does it.',
        pairs: [
          ['Remove 60 Hz hum picked up by a sensor cable', 'Notch (band-reject)'],
          ['Stop frequencies above half the sampling rate before an ADC', 'Low-pass'],
          ['Pick out one tone from a mixture', 'Narrow band-pass'],
          ['Remove DC and very slow drift from an audio signal', 'High-pass'],
        ],
        explain: 'Hum is a single frequency, so it is notched out. An anti-aliasing filter is a low-pass placed before the converter. A narrow band-pass selects one tone; a high-pass removes DC and rumble.',
      },
      {
        type: 'text',
        q: 'What is the name of the second-order active filter in which one capacitor (or resistor) is fed back to the op-amp output and the op-amp is often just a voltage follower?',
        answer: ['Sallen-Key', 'Sallen Key', 'Sallen-Key filter', 'sallenkey', 'VCVS'],
        explain: 'The Sallen-Key (voltage-controlled voltage-source) filter. Its feedback part props up the response near the corner and sets the Q.',
      },
      { type: 'gen', exercise: 'sallen-key-cutoff' },
      { type: 'gen', exercise: 'active-filter-rolloff' },
      {
        type: 'numeric',
        q: 'A twin-T notch must remove 60 Hz power-line hum. With C = 47 nF (and 94 nF, two 47 nF in parallel, for the 2C position), what value of R is needed?',
        answer: 56400,
        unit: 'Ω',
        tolerance: 0.02,
        calc: '1/(2*pi*60*47e-9)',
        explain: '$R = 1/(2\\pi f_0 C) = 1/(2\\pi \\times 60 \\times 47 \\times 10^{-9}) = 56.4$ kΩ, with 28.2 kΩ for the R/2 position. The nearest 1 % values are 56.2 kΩ and 28.0 kΩ.',
      },
    ],
  });
})();
