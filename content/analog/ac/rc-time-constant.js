/* AC & Reactive Circuits — lesson: The RC time constant */
(function () {
  'use strict';
  const FIG = EL.acFigs;

  /* Universal time-constant curves (charge and discharge) with the landmark percentages. */
  function universalSvg() {
    const x0 = 50;
    const x1 = 466;
    const y0 = 30;
    const y1 = 206;
    const X = (n) => x0 + (n / 5) * (x1 - x0);
    const Y = (p) => y1 - (p / 100) * (y1 - y0);
    const t = (x, y, s, col, anchor, w) =>
      '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" style="font:' + (w || 600) + ' 13px var(--font-body);fill:' + col + '">' + s + '</text>';
    const sub = (a, b, rest) => a + '<tspan dy="3" style="font-size:10px">' + b + '</tspan><tspan dy="-3">' + rest + '</tspan>';
    let grid = '';
    for (let n = 1; n <= 5; n++) grid += '<line x1="' + X(n) + '" y1="' + y0 + '" x2="' + X(n) + '" y2="' + y1 + '" style="stroke:var(--c-grid);stroke-width:1"/>';
    [25, 50, 75, 100].forEach((p) => (grid += '<line x1="' + x0 + '" y1="' + Y(p) + '" x2="' + x1 + '" y2="' + Y(p) + '" style="stroke:var(--c-grid);stroke-width:1"/>'));
    let up = '';
    let down = '';
    for (let i = 0; i <= 200; i++) {
      const n = (i / 200) * 5;
      up += (i ? 'L' : 'M') + X(n).toFixed(1) + ' ' + Y(100 * (1 - Math.exp(-n))).toFixed(1);
      down += (i ? 'L' : 'M') + X(n).toFixed(1) + ' ' + Y(100 * Math.exp(-n)).toFixed(1);
    }
    const CH = ['63.2 %', '86.5 %', '95.0 %', '98.2 %', '99.3 %'];
    const DI = ['36.8 %', '13.5 %', '5.0 %', '1.8 %', '0.7 %'];
    let marks = '';
    for (let n = 1; n <= 5; n++) {
      const pu = 100 * (1 - Math.exp(-n));
      const pd = 100 * Math.exp(-n);
      marks += '<circle cx="' + X(n) + '" cy="' + Y(pu) + '" r="4" style="fill:var(--c-analog)"/>';
      marks += '<circle cx="' + X(n) + '" cy="' + Y(pd) + '" r="4" style="fill:var(--c-accent)"/>';
      if (n === 1) marks += t(X(n) + 8, Y(pu) + 17, CH[0], 'var(--c-analog)', 'start');
      else marks += t(X(n) - 6, Y(pu) - 9, CH[n - 1], 'var(--c-analog)', 'end');
      if (n === 1) marks += t(X(n) + 8, Y(pd) - 8, DI[0], 'var(--c-accent)', 'start');
      else if (n === 5) marks += t(X(n) - 6, Y(pd) - 26, DI[4], 'var(--c-accent)', 'end');
      else marks += t(X(n) + 6, Y(pd) - 9, DI[n - 1], 'var(--c-accent)', 'start');
      marks += t(X(n), y1 + 18, n + 'τ', 'var(--c-ink)');
    }
    return (
      '<svg viewBox="0 0 480 244" width="560" role="img" aria-label="The universal time-constant curves against time in time constants. The rising curve passes 63.2 percent after one time constant, 86.5 after two, 95.0 after three, 98.2 after four and 99.3 after five; the falling curve passes 36.8, 13.5, 5.0, 1.8 and 0.7 percent">' +
      grid +
      '<line x1="' + x0 + '" y1="' + y1 + '" x2="' + x1 + '" y2="' + y1 + '" style="stroke:var(--c-ink);stroke-width:1.2"/>' +
      '<line x1="' + x0 + '" y1="' + y0 + '" x2="' + x0 + '" y2="' + y1 + '" style="stroke:var(--c-ink);stroke-width:1.2"/>' +
      t(x0 - 6, Y(100) + 4, '100 %', 'var(--c-muted)', 'end', 500) +
      t(x0 - 6, Y(50) + 4, '50 %', 'var(--c-muted)', 'end', 500) +
      t(x0 - 6, Y(0) + 4, '0', 'var(--c-muted)', 'end', 500) +
      t(x0, y1 + 18, '0', 'var(--c-ink)') +
      t(x1, y1 + 34, 'time →', 'var(--c-muted)', 'end', 500) +
      '<path d="' + up + '" style="fill:none;stroke:var(--c-analog);stroke-width:3"/>' +
      '<path d="' + down + '" style="fill:none;stroke:var(--c-accent);stroke-width:3"/>' +
      marks +
      t(X(1.95), Y(64), sub('rising: v', 'C', ' while charging'), 'var(--c-analog)', 'start') +
      t(X(1.95), Y(51), sub('falling: v', 'C', ' while discharging,'), 'var(--c-accent)', 'start') +
      t(X(1.95), Y(42), sub('and i and v', 'R', ' in either case'), 'var(--c-accent)', 'start') +
      '</svg>'
    );
  }

  EL.lesson({
    id: 'rc-time-constant',
    subcategory: 'ac-circuits',
    title: 'The RC time constant',
    summary: 'How fast a capacitor charges and discharges through a resistor: τ = RC, the universal exponential curves, and what happens when an RC circuit is driven by a square wave.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Explain why a capacitor charges quickly at first and then ever more slowly',
      'Calculate the time constant $\\tau = {R}{C}$ and use the 63 % / 37 % rule',
      'Read the universal time-constant curves at 1τ to 5τ',
      'Find $v_C$, $v_R$ and $i$ at any time with the exponential equations, and the time to reach a given voltage',
      'Predict how an RC circuit reshapes a square wave when τ is long or short compared with the pulse width',
    ],
    references: [
      { book: 'grob', where: 'Chapter 22, RC and L/R Time Constants (sections 22-4 to 22-10)' },
      { book: 'floyd', where: 'Chapter 9, section 9-5 (Capacitors in DC circuits) and Chapter 15, Time Response of Reactive Circuits' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.23.8 RC Time Constant, 2.34 Transient Circuits); Chapter 3, Basic Electronic Circuit Components (3.6.4 RC Time Constant)' },
    ],
    tags: ['time constant', 'rc', 'exponential', 'charging', 'discharging', 'square wave', 'transient'],
    blocks: [
      {
        type: 'text',
        md:
          'In [the last lesson](#lesson-capacitors) the capacitor charged fast at first and then crept up on the supply voltage. This lesson answers the obvious question: **how long does it take?** The answer depends on just two numbers — the resistance the charge must flow through, and the capacitance it is filling.',
      },
      { type: 'text', md: '## Why the curve bends over' },
      {
        type: 'text',
        md:
          'Follow the charging circuit one moment at a time:\n\n' +
          '1. At the instant the switch closes the capacitor is empty, so $v_C = 0$. The whole supply voltage is across the resistor, and the current is as large as it will ever be: $I_0 = V_S/R$. An empty capacitor behaves, for that instant, like a **short circuit**.\n' +
          '2. That current piles charge onto the plates, so $v_C$ rises. The voltage left across the resistor, $V_S - v_C$, gets smaller — and so does the current.\n' +
          '3. Smaller current means the capacitor fills more slowly. The closer it gets to $V_S$, the slower it goes.\n\n' +
          'The rate of charging is always proportional to **how far there is still to go**. That rule produces an exponential curve: in every equal slice of time, the remaining gap shrinks by the same fraction. A full capacitor passes no current at all — to DC it is an **open circuit**.',
      },
      {
        type: 'figure',
        svg: FIG.chargeStages(),
        caption: 'The same circuit at three moments. The supply voltage is always shared between the resistor and the capacitor: as the capacitor’s share grows, the resistor’s share shrinks, and the current shrinks with it.',
      },
      {
        type: 'formula',
        tex: '\\tau = R\\,C',
        caption: 'The time constant of a resistor–capacitor circuit',
        where: [
          ['\\tau', '[[time constant]], in seconds (s) — the Greek letter tau'],
          ['R', 'resistance the capacitor charges or discharges through (Ω)'],
          ['C', 'capacitance (F)'],
        ],
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'What one time constant means',
        md: 'In one time constant a charging capacitor covers **63.2 %** of the gap that remained; a discharging one loses 63.2 % of what it had, leaving **36.8 %**. After about **5τ** it is within 1 % of the end and we treat it as finished. Handy unit pairs: 1 kΩ × 1 µF = 1 ms, 1 MΩ × 1 µF = 1 s.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 4.7 kΩ resistor charges a 100 µF capacitor. What is the time constant?',
          answer: 0.47,
          unit: 's',
          calc: '4.7e3*100e-6',
          explain: '$\\tau = {R}{C} = 4700 \\times 100 \\times 10^{-6} = 0.47$ s. The capacitor is practically full after $5\\tau \\approx 2.35$ s.',
        },
      },
      { type: 'text', md: '## The universal curves' },
      { type: 'figure', svg: universalSvg(), caption: 'These two curves fit every RC circuit (and every L/R circuit). Only the time scale changes.' },
      {
        type: 'table',
        head: ['Time', 'Charging: $v_C$ as % of $V_S$', 'Discharging: $v_C$ as % of $V_0$', 'Current (either way), % of starting value'],
        rows: [
          ['1τ', '63.2 %', '36.8 %', '36.8 %'],
          ['2τ', '86.5 %', '13.5 %', '13.5 %'],
          ['3τ', '95.0 %', '5.0 %', '5.0 %'],
          ['4τ', '98.2 %', '1.8 %', '1.8 %'],
          ['5τ', '99.3 %', '0.7 %', '0.7 %'],
        ],
        caption: 'Universal time-constant values. Each step multiplies the remaining gap by 0.368.',
      },
      {
        type: 'sim',
        id: 'rc-scope',
        params: { mode: 'step', R: 10000, C: 10e-6 },
        caption: 'Flip the switch to **A (charge)** and watch both traces: CH1 is the capacitor voltage, CH2 the resistor voltage (proportional to the current). Drag the cursor to 1τ and read off 63 %. Try a different R or C and see the whole curve stretch or shrink.',
      },
      { type: 'text', md: '## The equations' },
      {
        type: 'text',
        md:
          'The table only gives whole numbers of τ. For any time $t$ we use the exponential function $e^{-t/\\tau}$ — the fraction of the gap that is *still left* after time $t$. Scientific calculators have an $e^x$ function, usually as the SHIFT function of the ln key.',
      },
      {
        type: 'keys',
        title: 'On the calculator: $e^{-1}$, the fraction left after one time constant',
        caption: 'The result, 0.368, is the 36.8 % in the table, and $1 - 0.368 = 0.632$ is the 63.2 %. Key the minus sign of the power with (−).',
        calc: 'exp(-1)',
      },
      {
        type: 'formula',
        tex: 'v_C = V_S\\left(1 - e^{-t/\\tau}\\right) \\quad\\quad i = \\frac{V_S}{R}\\,e^{-t/\\tau} \\quad\\quad v_R = V_S\\,e^{-t/\\tau}',
        caption: 'Charging an empty capacitor from a DC source $V_S$',
        where: [
          ['v_C', 'capacitor voltage at time $t$'],
          ['i', 'charging current; it starts at $V_S/R$ and decays'],
          ['v_R', 'resistor voltage, ${i}{R}$; note $v_R + v_C = V_S$ at every instant'],
          ['e', 'the number 2.718…, base of natural logarithms'],
        ],
      },
      {
        type: 'formula',
        tex: 'v_C = V_0\\,e^{-t/\\tau} \\quad\\quad t = \\tau\\,\\text{ln}\\frac{V_0}{v_C}',
        caption: 'Discharging from a starting voltage $V_0$, and the time needed to fall to $v_C$',
        where: [
          ['V_0', 'capacitor voltage when the discharge starts'],
          ['\\text{ln}', 'natural logarithm (the inverse of $e^x$)'],
        ],
      },
      {
        type: 'formula',
        tex: 't = \\tau\\,\\text{ln}\\frac{V_S}{V_S - v_C}',
        caption: 'Time for a charging capacitor to reach $v_C$ (starting from empty)',
        where: [['V_S - v_C', 'the gap still remaining when $v_C$ is reached']],
      },
      {
        type: 'example',
        title: 'A slow charge',
        problem: 'A 47 µF capacitor charges from 12 V through 22 kΩ. Find (a) τ, (b) $v_C$ and the current 2 s after switch-on, (c) the time at which $v_C$ reaches 9 V.',
        figure: { svg: FIG.slowCharge(false), caption: 'The charging circuit of the example.' },
        solved: { svg: FIG.slowCharge(true), caption: 'The three answers on the charging curve. 9 V and 10.26 V both lie between the 63 % reached after one time constant and the 86 % reached after two.' },
        steps: [
          '(a) $\\tau = {R}{C} = 22,000 \\times 47 \\times 10^{-6} = 1.034$ s.',
          '(b) $t/\\tau = 2/1.034 = 1.934$, and $e^{-1.934} = 0.1446$. So $v_C = 12(1 - 0.1446) = 10.26$ V.',
          'The starting current is $12/22,000 = 545$ µA, so after 2 s $i = 545 \\times 0.1446 = 78.8$ µA.',
          '(c) $t = \\tau\\,\\text{ln}\\frac{12}{12 - 9} = 1.034 \\times \\text{ln}\\,4 = 1.034 \\times 1.386 = 1.43$ s.',
          'Sanity check: 9 V is 75 % of 12 V, which should take a little more than 1τ (63 %) and less than 2τ (86 %). 1.43 s fits.',
        ],
        answer: 'τ ≈ 1.03 s; $v_C \\approx 10.3$ V and $i \\approx 79$ µA at 2 s; 9 V is reached at about 1.43 s',
      },
      {
        type: 'keys',
        title: 'On the calculator: part (c), the time to reach 9 V',
        unit: 's',
        caption: 'The fraction goes inside the parentheses of ln. [Logs, exponentials and angles](#lesson-calc-logs-angles) has more practice with $e^x$ and ln.',
        calc: [
          { expr: '22e3*47e-6', label: '$\\tau = RC$ (s)', unit: 's' },
          { expr: 'Ans*ln(12/(12-9))', label: '$t = \\tau\\,\\text{ln}\\frac{V_S}{V_S - v_C}$' },
        ],
      },
      {
        type: 'example',
        title: 'Discharge',
        problem: 'A 100 µF capacitor charged to 50 V is discharged through 10 kΩ. What is its voltage after 3 s, and how long until it is down to 10 V?',
        figure: { svg: FIG.discharge(false), caption: 'The discharge circuit: when the switch closes, the charged capacitor is the only source.' },
        solved: { svg: FIG.discharge(true), caption: 'The discharge curve. Every second, one time constant, the voltage falls to 37 % of what it was a second before.' },
        steps: [
          '$\\tau = 10,000 \\times 100 \\times 10^{-6} = 1$ s, so 3 s is exactly 3τ.',
          '$v_C = 50\\,e^{-3} = 50 \\times 0.0498 = 2.49$ V — 5 % of the start, as the table says.',
          'Time to 10 V: $t = \\tau\\,\\text{ln}(50/10) = 1 \\times \\text{ln}\\,5 = 1.61$ s.',
        ],
        answer: '2.49 V after 3 s; 10 V after about 1.61 s',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Which R? Which C?',
        md: 'τ uses the resistance **the capacitor sees** while it charges or discharges. If it charges through 10 kΩ but discharges through 1 kΩ, the two time constants are different — that is how many timer and flasher circuits get unequal on and off times.',
      },
      {
        type: 'figure',
        svg: FIG.unequalPaths(),
        caption: 'One capacitor, two paths. Charging through 10 kΩ takes about 50 ms; discharging through 1 kΩ is over in about 5 ms. Each curve is the universal one, stretched to its own time constant.',
      },
      { type: 'text', md: '## RC circuits and square waves' },
      {
        type: 'text',
        md:
          'Replace the switch with a square-wave generator and the capacitor is charged and discharged over and over. What you see depends on how the time constant compares with the **pulse width** — the duration of each half-cycle, $T/2$. A good rule of thumb: τ is **long** when it is at least five times the pulse width, and **short** when it is a fifth of the pulse width or less.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Short time constant (τ ≪ T/2)',
            md: 'The capacitor charges fully and discharges fully every half-cycle.\n\n- $v_C$ is a square wave with rounded edges.\n- $v_R$ is a train of sharp **spikes**, positive at each rising edge and negative at each falling edge — the resistor only sees the *changes*. This is a **differentiator**, used to turn edges into trigger pulses.',
          },
          {
            title: 'Long time constant (τ ≫ T/2)',
            md: 'The capacitor hardly has time to change before the input reverses.\n\n- $v_C$ is a small triangle wave sitting at the *average* of the input — an **integrator**.\n- $v_R$ looks almost like the input square wave with its average removed: the signal passes, the DC level is blocked. This is how a **coupling capacitor** works.',
          },
        ],
      },
      {
        type: 'figure',
        svg: FIG.squareResponse(),
        caption: 'The same square wave into two RC circuits, after the first few cycles have settled. At every instant $v_C$ and $v_R$ add up to the input, so whatever the capacitor does not take appears across the resistor.',
      },
      {
        type: 'sim',
        id: 'rc-scope',
        title: 'Square wave into an RC circuit',
        params: { mode: 'square', R: 1000, C: 1e-6, f: 50 },
        caption: 'Here τ = 1 ms and each half-cycle lasts 10 ms: a short time constant. Raise the generator frequency to 5 kHz (half-cycle 0.1 ms) and the same circuit behaves as a long-τ integrator. Give it several sweeps to settle (about five time constants), or raise the speed beside the play button.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'An RC circuit with τ = 0.1 ms is driven by a 100 Hz square wave. What does the voltage across the **resistor** look like?',
          choices: ['Almost the same as the input square wave', 'A triangle wave', 'Narrow spikes at each edge of the input', 'A steady DC voltage'],
          answer: 2,
          explain: 'The half-cycle is 5 ms, fifty times τ — a very short time constant. The capacitor follows the input almost at once, so the resistor only sees a brief spike each time the input jumps.',
        },
      },
      {
        type: 'reveal',
        title: 'Where RC timing turns up',
        md:
          '- **Timers and oscillators** — the 555 timer and many relaxation oscillators compare $v_C$ with a threshold; the time to reach it is a fixed number of time constants.\n' +
          '- **Power-on reset** — an RC holds a microcontroller’s reset pin low for a few milliseconds while the supply settles.\n' +
          '- **Switch debouncing** — a long τ smooths out the rapid bouncing of a mechanical contact.\n' +
          '- **Smoothing and filtering** — the same charging behavior, seen at a single frequency, is the low-pass filter of [Passive filters and decibels](#lesson-passive-filters).\n' +
          '- **Inductors** — a resistor and inductor follow exactly the same curves with $\\tau = L/R$, as [Inductors and inductance](#lesson-inductors) shows.',
      },
      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'rc-charge', height: 400 }, title: 'Charge and discharge at your own pace',
        caption: 'Click the changeover switch to charge the capacitor, and again to discharge it, while the oscilloscope draws the curve. Halve the resistor and the curve reaches its final value twice as fast.' },
      {
        type: 'keypoints',
        items: [
          '$\\tau = {R}{C}$ (ohms × farads = seconds). Charging current is largest at the start, $V_S/R$, and decays to zero.',
          'After 1τ: 63.2 % charged (36.8 % left when discharging); after 5τ it is considered complete.',
          'Charging: $v_C = V_S(1 - e^{-t/\\tau})$. Discharging: $v_C = V_0 e^{-t/\\tau}$. Current and $v_R$ always decay as $e^{-t/\\tau}$.',
          'Time to reach a voltage: $t = \\tau\\,\\text{ln}(\\text{starting gap} / \\text{remaining gap})$.',
          'Capacitor voltage cannot jump instantly; its current can. An empty capacitor first acts as a short, a full one as an open circuit to DC.',
          'With a square wave: short τ gives spikes across R (differentiator); long τ gives a triangle across C (integrator) and passes the waveform across R (coupling).',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'A capacitor charges through a resistor from 10 V. What is $v_C$ after exactly one time constant?',
        choices: ['3.7 V', '5.0 V', '6.3 V', '10 V'],
        answer: 2,
        calc: '0.632*10',
        explain: 'After 1τ the capacitor has covered 63.2 % of the gap: $0.632 \\times 10 = 6.3$ V.',
      },
      {
        type: 'numeric',
        q: 'What is the time constant of 220 kΩ and 0.47 µF?',
        answer: 0.1034,
        unit: 's',
        calc: '220e3*0.47e-6',
        explain: '$\\tau = 220 \\times 10^3 \\times 0.47 \\times 10^{-6} = 0.1034$ s ≈ 103 ms.',
      },
      {
        type: 'tf',
        q: 'The voltage across a capacitor can jump instantly from 0 V to the supply voltage when the switch closes.',
        answer: false,
        explain: 'Changing $v_C$ means moving charge, which takes time through a resistor. The **current** jumps instantly (to $V_S/R$); the capacitor voltage rises smoothly from zero.',
      },
      {
        type: 'match',
        q: 'A capacitor **discharges** from 100 V. Match each time with the voltage remaining.',
        pairs: [
          ['1τ', '36.8 V'],
          ['2τ', '13.5 V'],
          ['3τ', '5.0 V'],
          ['5τ', '0.7 V'],
        ],
        explain: 'Each time constant multiplies what is left by $e^{-1} = 0.368$.',
      },
      {
        type: 'multi',
        q: 'Which changes make an RC circuit charge **more slowly**? Select all that apply.',
        choices: ['Increase R', 'Increase C', 'Increase the supply voltage', 'Replace C with two equal capacitors in series'],
        answer: [0, 1],
        explain: 'Slower means a larger τ = RC, so a bigger R or C. The supply voltage does not change τ (it changes the final value, not how long it takes to get there). Two capacitors in series give *less* capacitance, so charging is faster.',
      },
      {
        type: 'order',
        q: 'Put the events of charging a capacitor in order.',
        items: [
          'Switch closes; current jumps to $V_S/R$',
          'Charge builds up and $v_C$ starts to rise',
          'Voltage across R falls, so the current falls',
          '$v_C$ reaches 63 % of $V_S$ at t = τ',
          'Current is practically zero after about 5τ',
        ],
        explain: 'The current starts at its maximum and decays while the capacitor voltage climbs along the universal curve.',
      },
      {
        type: 'mcq',
        q: 'A coupling capacitor should pass a square wave with little change in shape. Compared with the half-period of the wave, its RC time constant should be…',
        choices: ['much shorter', 'about the same', 'much longer', 'it does not matter'],
        answer: 2,
        explain: 'With a **long** time constant the capacitor’s voltage barely changes during each half-cycle, so nearly all of the signal appears across the resistor (the next stage).',
      },
      {
        type: 'numeric',
        q: 'A 1000 µF capacitor at 20 V discharges through 2.2 kΩ. How long until it falls to 5 V?',
        answer: 3.05,
        unit: 's',
        tolerance: 0.03,
        calc: [{ expr: '2.2e3*1000e-6', label: 'Time constant $\\tau = RC$' }, { expr: 'Ans*ln(20/5)', label: '$t = \\tau\\,\\text{ln}(20/5)$' }],
        explain: '$\\tau = 2200 \\times 0.001 = 2.2$ s. $t = \\tau\\,\\text{ln}(20/5) = 2.2 \\times 1.386 = 3.05$ s.',
      },
      { type: 'gen', exercise: 'rc-tau' },
      { type: 'gen', exercise: 'rc-vc-at-time' },
    ],
  });
})();
