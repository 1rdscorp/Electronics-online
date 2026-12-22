/* Timing circuits — lesson: Multivibrators and the 555 timer */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.timingKit.svg;
  const C = S.c;
  const lab = (x, y, s, col, anchor, size) => S.t(x, y, s, { color: col || C.ink, anchor: anchor || 'middle', size: size || 12.5, weight: 700 });
  const small = (x, y, s, anchor, col) => S.t(x, y, s, { color: col || C.muted, anchor: anchor || 'middle', size: 11, weight: 600 });

  /** The three multivibrators answering the same trigger pulses. */
  function threeSvg() {
    const W = 560, x0 = 120, x1 = 540;
    const X = (u) => x0 + (u / 12) * (x1 - x0);
    const rows = [
      ['trigger', C.muted, [[0, 0], [1.5, 1], [1.8, 0], [6, 1], [6.3, 0], [8.2, 1], [8.5, 0]]],
      ['bistable', C.digital, [[0, 0], [1.5, 1], [6, 0], [8.2, 1]]],
      ['monostable', C.accent, [[0, 0], [1.5, 1], [4.3, 0], [6, 1], [8.8, 0], [8.8, 0]]],
      ['astable', C.good, [[0, 1], [1.2, 0], [2.2, 1], [3.4, 0], [4.4, 1], [5.6, 0], [6.6, 1], [7.8, 0], [8.8, 1], [10, 0], [11, 1]]],
    ];
    const rh = 44;
    let b = '';
    rows.forEach(([name, col, ev], r) => {
      const top = 18 + r * rh, bot = top + 24;
      let d = 'M' + X(0) + ' ' + (ev[0][1] ? top : bot);
      for (let i = 1; i < ev.length; i++) {
        const y0 = ev[i - 1][1] ? top : bot, y1 = ev[i][1] ? top : bot;
        d += ' L' + X(ev[i][0]) + ' ' + y0 + ' L' + X(ev[i][0]) + ' ' + y1;
      }
      d += ' L' + X(12) + ' ' + (ev[ev.length - 1][1] ? top : bot);
      b += S.path(d, { color: col, w: 2.2 });
      b += lab(x0 - 14, (top + bot) / 2 + 4, name, col, 'end', 12.5);
    });
    // trigger guides
    [1.5, 6, 8.2].forEach((u) => (b += S.L(X(u), 12, X(u), 18 + 3 * rh + 30, { color: C.muted, w: 1, dash: '3 4' })));
    b += small(X(2.9), 18 + 2 * rh - 6, 'fixed time', 'middle', C.accent) + small(X(7.4), 18 + 2 * rh - 6, 'same time', 'middle', C.accent);
    b += small(X(10.4), 18 + rh - 6, 'stays until', 'middle', C.digital) + small(X(10.4), 18 + rh + 34, 'the next trigger', 'middle', C.digital);
    return S.svg(W, 18 + 4 * rh + 8, b, 'Timing diagram: the same three trigger pulses applied to a bistable, a monostable and an astable. The bistable changes state at each trigger and stays there; the monostable gives one pulse of fixed length per trigger; the astable keeps switching on its own.');
  }

  /** 8-pin package with the 555 pin names. */
  function pinoutSvg() {
    const x = 170, y = 26, w = 120, h = 168;
    let b = S.rect(x, y, w, h, { r: 8, color: C.ink, w: 2.2, fill: 'var(--c-panel)' });
    b += S.path('M' + (x + w / 2 - 12) + ' ' + y + ' A12 12 0 0 0 ' + (x + w / 2 + 12) + ' ' + y, { color: C.ink, w: 2 });
    b += lab(x + w / 2, y + h / 2 + 6, '555', C.ink, 'middle', 22);
    const left = [['1', 'GND', 'ground'], ['2', 'TRIG', 'trigger: < ⅓V_{CC} starts'], ['3', 'OUT', 'output'], ['4', 'RESET', 'low = force output low']];
    const right = [['8', 'V_{CC}', 'supply'], ['7', 'DISCH', 'discharge (open collector)'], ['6', 'THRES', 'threshold: > ⅔V_{CC} ends'], ['5', 'CONT', 'control voltage (⅔V_{CC} node)']];
    left.forEach(([n, nm, what], i) => {
      const yy = y + 28 + i * 38;
      b += S.L(x - 22, yy, x, yy, { w: 3, color: C.muted }) + small(x + 10, yy + 4, n, 'start', C.ink) + lab(x - 28, yy + 4, nm, C.accent, 'end', 12) + small(x - 28, yy + 18, what, 'end');
    });
    right.forEach(([n, nm, what], i) => {
      const yy = y + 28 + i * 38;
      b += S.L(x + w, yy, x + w + 22, yy, { w: 3, color: C.muted }) + small(x + w - 10, yy + 4, n, 'end', C.ink) + lab(x + w + 28, yy + 4, nm, C.accent, 'start', 12) + small(x + w + 28, yy + 18, what, 'start');
    });
    return S.svg(470, 214, b, 'Pinout of the 555 in an 8-pin package: 1 ground, 2 trigger, 3 output, 4 reset on the left; 8 supply, 7 discharge, 6 threshold, 5 control voltage on the right.');
  }

  /** The 555 astable with the optional diode. */
  function astableSvg() {
    const xr = 90, xc = 170, rail = 24;
    let b = S.L(40, rail, 300, rail, { w: 2.2 }) + small(40, rail - 8, '+V_{CC}', 'start', C.pos);
    b += S.res(xr, rail, xr, 96, { color: C.analog, len: 34 }) + lab(xr - 12, 64, 'R_{A}', C.analog, 'end');
    b += S.res(xr, 96, xr, 166, { color: C.analog, len: 34 }) + lab(xr - 12, 135, 'R_{B}', C.analog, 'end');
    b += S.diode(122, 96, 122, 166, { color: C.warn }) + small(132, 184, 'optional', 'middle', C.warn) + small(132, 197, 'diode', 'middle', C.warn);
    b += S.W([[xr, 96], [xc, 96]]) + S.W([[xr, 166], [xc, 166]]) + S.W([[xr, 166], [xr, 206], [xc, 206]]);
    b += S.cap(xr, 206, xr, 250, { color: C.good }) + S.gnd(xr, 258) + lab(xr - 14, 232, 'C', C.good, 'end');
    b += S.dot(xr, 96) + S.dot(xr, 166) + S.dot(xr, 206) + S.dot(122, 96) + S.dot(122, 166) + S.dot(xr, rail);
    b += S.rect(xc, 70, 96, 160, { r: 6, color: C.ink, w: 2, fill: 'var(--c-panel)' }) + lab(xc + 48, 128, '555', C.ink, 'middle', 18);
    b += small(xc + 6, 100, '7 DIS', 'start') + small(xc + 6, 170, '6 THR', 'start') + small(xc + 6, 210, '2 TRIG', 'start') + small(xc + 90, 150, 'OUT 3', 'end');
    b += S.W([[194, rail], [194, 70]]) + S.W([[246, rail], [246, 70]]) + small(194, 84, '8') + small(246, 84, '4') + S.dot(194, rail) + S.dot(246, rail);
    b += S.L(xc + 96, 146, 330, 146) + S.term(333, 146) + small(333, 134, 'out');
    b += S.L(240, 230, 240, 246) + S.cap(240, 246, 240, 276, { color: C.good }) + S.gnd(240, 284) + small(256, 264, '10 nF', 'start') + small(234, 242, '5', 'end');
    b += S.L(196, 230, 196, 262) + S.gnd(196, 269) + small(190, 242, '1', 'end');
    return S.svg(350, 296, b, 'The 555 astable: R_A from the supply to pin 7, R_B from pin 7 to pins 6 and 2, C from there to ground, pins 4 and 8 to the supply, a 10 nF capacitor from pin 5 to ground, and an optional diode across R_B pointing toward the capacitor.');
  }

  EL.lesson({
    id: 'multivibrators-555',
    subcategory: 'sequential',
    title: 'Multivibrators and the 555 timer',
    summary: 'Bistable, monostable and astable multivibrators; timing with a capacitor charging to a threshold; what is inside the 555 and how it makes clocks, flashers and one-shot pulses; the diode trick, the control pin, bipolar and CMOS versions, and classic applications.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Tell bistable, monostable and astable multivibrators apart by how many stable states they have',
      'Work out how long an RC network takes to charge or discharge between two threshold voltages',
      'Explain how the divider, the two comparators, the flip-flop and the discharge transistor inside a 555 work together',
      'Calculate the high time, low time, frequency and duty cycle of a 555 astable and the pulse width of a 555 monostable',
      'Choose parts for a given frequency or pulse width, and know when to use the diode trick, the control pin or a CMOS 555',
    ],
    references: [
      { book: 'kleitz', where: 'Chapter 14, Multivibrators and the 555 Timer (14-1 Multivibrators, 14-2 Capacitor Charge and Discharge Rates, 14-3 Astable Multivibrators, 14-7 Astable Operation of the 555 IC Timer, 14-8 Monostable Operation of the 555 IC Timer)' },
      { book: 'scherz', where: 'Chapter 10, Oscillators and Timers (10.1 RC Relaxation Oscillators; 10.2 The 555 Timer IC, 10.2.1 How a 555 Works (Astable Operation) to 10.2.6 Simple 555 Applications)' },
      { book: 'maini', where: 'Chapter 10, Flip-Flops and Related Devices (10.1 Multivibrator, 10.2 Integrated Circuit (IC) Multivibrators)' },
      { book: 'sarkar', where: 'Chapter 4, Timing Circuit (4.2 Multivibrators, 4.3 555 Timer: 4.3.1 Astable Mode Operation, 4.3.2 Monostable Mode Operation)' },
    ],
    tags: ['555 timer', 'multivibrator', 'astable', 'monostable', 'bistable', 'duty cycle', 'oscillator', 'timer', 'one-shot', 'VCO', 'PWM'],
    blocks: [
      {
        type: 'text',
        md:
          'A light switch has two resting positions: up or down. It stays wherever you put it. The dome light in a car is different: shut the door and the light stays on, but after half a minute it goes out again by itself, because "on" is not a place it can rest. A turn signal rests nowhere at all: it flashes on, off, on, off for as long as it is enabled.\n\n' +
          'Digital electronics has the same three kinds of circuit, called **multivibrators**. A [[Bistable multivibrator|bistable]] has two stable states — it is the flip-flop you already know. A [[Monostable multivibrator|monostable]] (or **one-shot**) has one stable state: a trigger flips it into the other state, and a built-in timer brings it back. An [[Astable multivibrator|astable]] has no stable state at all, so it keeps switching on its own and makes a clock.\n\n' +
          'The timer inside a monostable or an astable is nearly always a capacitor filling or emptying through a resistor until its voltage crosses a threshold. One small chip, the [[555 timer]], packages everything except that resistor and capacitor, and it has been doing this job in clocks, flashers, alarms and toys since 1972.',
      },
      { type: 'figure', svg: threeSvg(), caption: 'The same three trigger pulses applied to the three multivibrators. The bistable changes state and stays there; the monostable answers each trigger with a pulse of fixed length; the astable ignores the triggers and runs by itself.' },
      {
        type: 'compare',
        items: [
          { title: 'Bistable', md: '* **Two** stable states\n* Changes state only when triggered\n* Remembers: a latch or flip-flop\n* Use: storing a bit, debouncing a switch' },
          { title: 'Monostable (one-shot)', md: '* **One** stable state\n* A trigger starts one pulse of fixed width\n* The RC network sets the width\n* Use: stretching or delaying pulses, timeouts' },
          { title: 'Astable', md: '* **No** stable state\n* Switches back and forth by itself\n* The RC network sets both half-cycles\n* Use: clocks, flashers, tone generators' },
        ],
      },
      { type: 'text', md: '## Timing with a capacitor' },
      {
        type: 'text',
        md:
          R`A capacitor charging through a resistor toward a final voltage $V_F$ follows an exponential curve with [[Time constant|time constant]] $\tau = RC$ (see [The RC time constant](#lesson-rc-time-constant)). A timing circuit does not wait for the curve to finish; it watches the voltage with a [[Comparator|comparator]] and acts the moment it crosses a threshold. The time taken depends only on where the voltage starts, where it is heading and where the threshold is:`,
      },
      {
        type: 'formula',
        tex: R`t = RC\,\ln\frac{V_F - V_{start}}{V_F - V_{end}}`,
        caption: 'Time for an RC network to move from one voltage to another',
        where: [
          ['V_F', 'the voltage the capacitor is heading for (the supply when charging, 0 V when discharging)'],
          ['V_{start}', 'the capacitor voltage when the timing begins'],
          ['V_{end}', 'the threshold voltage that ends it'],
          ['RC', 'the time constant of the charging or discharging path'],
        ],
      },
      {
        type: 'text',
        md:
          R`The 555 uses thresholds at one third and two thirds of its supply $V_{CC}$, which gives three tidy cases:` + '\n\n' +
          R`* Charging from ⅓$V_{CC}$ to ⅔$V_{CC}$: the ratio is (⅔)/(⅓) = 2, so $t = RC\ln 2 \approx 0.693RC$.` + '\n' +
          R`* Discharging from ⅔$V_{CC}$ to ⅓$V_{CC}$ (heading for 0 V): the ratio is again 2, so $t \approx 0.693RC$.` + '\n' +
          R`* Charging from 0 V to ⅔$V_{CC}$: the ratio is 1/(⅓) = 3, so $t = RC\ln 3 \approx 1.1RC$.` + '\n\n' +
          R`Notice that $V_{CC}$ itself has canceled out. If the supply rises, the capacitor charges faster, but the thresholds rise with it by the same factor. That is why a 555 keeps its frequency when its battery runs down.`,
      },
      { type: 'text', md: '## Inside the 555' },
      {
        type: 'text',
        md:
          R`The 555 contains five building blocks. Three equal resistors from $V_{CC}$ to ground form a **divider** that sets the two reference voltages, ⅔$V_{CC}$ and ⅓$V_{CC}$ (in the original bipolar chip they are about 5 kΩ each, which is often given as the reason for the name). Two **comparators** watch the outside world: the *threshold* comparator fires when pin 6 rises above ⅔$V_{CC}$, the *trigger* comparator fires when pin 2 falls below ⅓$V_{CC}$. Their outputs drive the reset and set inputs of an **SR flip-flop**, which remembers which of the two happened last.` + '\n\n' +
          R`The flip-flop drives two things. A **discharge transistor** with its collector on pin 7 is switched on whenever the flip-flop is reset, shorting pin 7 to ground so that it can empty the timing capacitor. An inverting **output stage** drives pin 3 high while the flip-flop is set and low while it is reset; it can source or sink around 200 mA, enough for a relay or a small loudspeaker. Two more pins adjust the works: **RESET** (pin 4) forces the flip-flop reset whatever the comparators say when it is taken low, and **CONTROL** (pin 5) is the ⅔$V_{CC}$ node of the divider, brought out so that you can move the thresholds.`,
      },
      { type: 'figure', svg: pinoutSvg(), caption: 'The 555 pinout. In most circuits RESET is tied to $V_{CC}$ and CONTROL goes to ground through a 10 nF capacitor, which keeps supply noise off the threshold.' },
      {
        type: 'table',
        caption: 'What decides the state of the flip-flop',
        head: ['RESET (pin 4)', 'TRIG (pin 2)', 'THRES (pin 6)', 'Flip-flop', 'OUT (pin 3)', 'DISCH (pin 7)'],
        rows: [
          ['low', 'any', 'any', 'reset', 'low', 'on (to 0 V)'],
          ['high', 'below ⅓$V_{CC}$', 'any', 'set', 'high', 'off'],
          ['high', 'above ⅓$V_{CC}$', 'above ⅔$V_{CC}$', 'reset', 'low', 'on (to 0 V)'],
          ['high', 'above ⅓$V_{CC}$', 'below ⅔$V_{CC}$', 'unchanged', 'as before', 'as before'],
        ],
      },
      {
        type: 'text',
        md: 'The second row hides a detail worth remembering: when both comparators fire at once, the **trigger wins** and the output stays high. You will see why that matters in the monostable.',
      },
      {
        type: 'sim',
        id: 'timer555-inside',
        params: { mode: 'astable', vcc: 9 },
        caption: 'A 555 astable with $R_A$ = 10 kΩ, $R_B$ = 47 kΩ and C = 10 µF, slowed to one fifth of real time. Follow one cycle in the status table: C climbs to ⅔$V_{CC}$, the threshold comparator resets the flip-flop, the discharge transistor turns on and empties C through $R_B$ until the trigger comparator sets the flip-flop again. Press Restart to see the long first cycle from switch-on, and hold RESET low to stop the clock.',
      },
      { type: 'text', md: '## The astable' },
      {
        type: 'figure',
        svg: astableSvg(),
        caption: 'The 555 astable. TRIG and THRES are joined, so both comparators watch the capacitor. The diode across $R_B$ is optional; it is explained below.',
      },
      {
        type: 'text',
        md:
          R`Connect the trigger and threshold pins together across the capacitor, put $R_A$ from the supply to the discharge pin and $R_B$ from the discharge pin to the capacitor. While the output is high, the discharge transistor is off and C charges from ⅓$V_{CC}$ to ⅔$V_{CC}$ through **both** resistors in series. Then the flip-flop resets, pin 7 goes to 0 V, and C discharges back to ⅓$V_{CC}$ through $R_B$ **only** (current also flows from $V_{CC}$ through $R_A$ into pin 7, but it never reaches the capacitor). The trigger comparator then sets the flip-flop and the cycle repeats.`,
      },
      {
        type: 'formula',
        tex: R`t_H = 0.693\,(R_A + R_B)\,C \qquad t_L = 0.693\,R_B\,C \qquad f = \frac{1}{t_H + t_L} = \frac{1.44}{(R_A + 2R_B)\,C} \qquad D = \frac{t_H}{t_H + t_L} = \frac{R_A + R_B}{R_A + 2R_B}`,
        caption: '555 astable: high time, low time, frequency and duty cycle',
        where: [
          ['t_H, t_L', 'time the output spends high and low'],
          ['f', 'frequency of the output; 1.44 is 1/0.693'],
          ['D', 'the [[Duty cycle|duty cycle]]: the fraction of each period the output is high'],
        ],
      },
      {
        type: 'example',
        title: 'A 2 kHz clock',
        problem: 'A 555 astable has $R_A$ = 2.2 kΩ, $R_B$ = 6.8 kΩ and C = 47 nF. Find $t_H$, $t_L$, the frequency and the duty cycle.',
        steps: [
          '$t_H$ = 0.693 × (2.2 kΩ + 6.8 kΩ) × 47 nF = 0.693 × 9 kΩ × 47 nF = **293 µs**.',
          '$t_L$ = 0.693 × 6.8 kΩ × 47 nF = **222 µs**.',
          'T = 293 µs + 222 µs = 515 µs, so f = 1/515 µs = **1.94 kHz**. (The shortcut 1.44/(($R_A$ + 2$R_B$)C) = 1.44/(15.8 kΩ × 47 nF) gives the same 1.94 kHz.)',
          'D = 293/515 = **57 %**, or directly (2.2 + 6.8)/(2.2 + 13.6) = 9/15.8 = 0.57.',
        ],
        answer: 'About 293 µs high and 222 µs low: 1.94 kHz at a 57 % duty cycle. Real parts with 5 % tolerance will put the frequency anywhere within roughly ±10 %.',
      },
      {
        type: 'keys',
        title: 'On the calculator: the frequency of the example in one line',
        unit: 'Hz',
        calc: '1/(ln(2)*(2.2e3+2*6.8e3)*47e-9)',
        caption: 'Using $\\ln 2$ instead of 0.693 keeps every digit; $R_A + 2R_B$ in parentheses gives the whole period in one go.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 555 astable has $R_A$ = 1 kΩ, $R_B$ = 10 kΩ and C = 100 nF. What is its frequency?',
          answer: 687, unit: 'Hz', tolerance: 0.02,
          calc: '1/(ln(2)*(1e3+2*10e3)*100e-9)',
          explain: '$T = 0.693 × (R_A + 2R_B) × C$ = 0.693 × 21 kΩ × 100 nF = 1.456 ms, so f = **687 Hz**. With $R_B$ ten times $R_A$ the duty cycle is close to 50 % (11/21 = 52 %).',
        },
      },
      {
        type: 'text',
        md:
          R`Two things follow from the formulas. First, the duty cycle is **always above 50 %**, because the capacitor charges through $R_A + R_B$ but discharges through $R_B$ alone. Making $R_B$ much larger than $R_A$ brings it close to 50 %, but never quite there. ($R_A$ cannot be zero: when the discharge transistor turns on it would short the supply to ground.) Second, the very first high time after switch-on is longer than the rest — about $1.1(R_A + R_B)C$ — because the capacitor starts from 0 V instead of from ⅓$V_{CC}$.`,
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Sensible values for the timing parts',
        md:
          '* Keep $R_A$ at **1 kΩ or more**. Whenever the output is low, the discharge transistor connects the bottom of $R_A$ to ground, so $V_{CC}/R_A$ flows through it and is wasted.\n' +
          '* Keep $R_A + R_B$ below **a few megohms** with a bipolar 555. The threshold input needs a small current, and a very large resistance cannot supply it and still charge the capacitor on time. CMOS versions accept tens of megohms.\n' +
          '* Keep C above about **1 nF**. Smaller values are no longer large compared with the stray capacitance of the pins and the wiring.\n' +
          '* For long times, remember that large electrolytic capacitors leak and have wide tolerances. Their leakage current acts like a resistor across C and stretches the timing, or stops it altogether if the charging current is too small.',
      },
      { type: 'text', md: '## Getting below 50 %' },
      {
        type: 'text',
        md:
          R`Put a diode across $R_B$, pointing toward the capacitor. While C charges, the diode conducts and bypasses $R_B$, so C charges through $R_A$ alone; while C discharges, the diode is reverse-biased and the current takes the $R_B$ path as before. Now $t_H \approx 0.693R_AC$ and $t_L = 0.693R_BC$ are set independently, and $R_A < R_B$ gives a duty cycle below 50 %. Equal resistors give roughly a square wave.` + '\n\n' +
          R`The diode’s forward drop of about 0.65 V spoils the arithmetic a little: the capacitor now heads for $V_{CC} - 0.65$ V instead of $V_{CC}$, so it charges more slowly than the formula says. At 15 V the high time comes out about 10 % longer than $0.693R_AC$; at 5 V it is closer to 40 % longer, and the frequency starts to depend on the supply again. For an exact 50 % square wave a simpler trick is to follow the 555 with a toggle flip-flop: it divides the frequency by two and its output is high for exactly one 555 period and low for the next.`,
      },
      {
        type: 'sim',
        id: 'timer555-bench',
        params: { RA: 3300, RB: 10000, C: 22e-9, diode: true, vcc: 9 },
        caption: 'The diode trick: $R_A$ = 3.3 kΩ, $R_B$ = 10 kΩ, C = 22 nF. The formula predicts 25 % duty; the counter measures a little more because of the diode drop. Turn the diode off and the duty cycle jumps above 50 %; lower $V_{CC}$ to 5 V with the diode on and watch the error grow.',
      },
      { type: 'text', md: '## The monostable' },
      {
        type: 'text',
        md:
          R`For a one-shot, the capacitor sits between ground and the joined threshold and discharge pins, a single resistor R feeds it from $V_{CC}$, and the trigger pin is held high (by a pull-up or the circuit driving it). At rest the flip-flop is reset, so the discharge transistor holds the capacitor at 0 V and the output is low. A brief **negative-going** pulse on pin 2 — taking it below ⅓$V_{CC}$ — sets the flip-flop: the output goes high, the discharge transistor lets go, and C charges from 0 V. When it reaches ⅔$V_{CC}$ the threshold comparator resets the flip-flop, the transistor dumps the charge, and the circuit waits for the next trigger.`,
      },
      {
        type: 'formula',
        tex: R`t_w = R\,C\,\ln 3 \approx 1.1\,R\,C`,
        caption: 'Pulse width of a 555 monostable: C charges from 0 V to ⅔$V_{CC}$',
        where: [
          ['t_w', 'width of the output pulse'],
          ['R, C', 'the timing resistor (from $V_{CC}$) and capacitor'],
        ],
      },
      {
        type: 'sim',
        id: 'timer555-inside',
        params: { mode: 'mono', vcc: 9, auto: true },
        caption: 'The 555 as a monostable with R = 47 kΩ and C = 10 µF: $t_w = 1.1RC$ = 0.52 s. Turn auto-trigger off and press Trigger yourself; press it again while the pulse is running and notice that nothing changes.',
      },
      {
        type: 'text',
        md:
          '* **The trigger must be shorter than the pulse.** Because the trigger wins over the threshold, a trigger held low past the end of the timing keeps the output high until it is released. If the input pulses are long, couple them in through a small capacitor (with a pull-up resistor to $V_{CC}$) so that only the falling edge reaches pin 2.\n' +
          '* **The 555 is not retriggerable.** A second trigger during the pulse finds the flip-flop already set and is ignored; the pulse ends on time, measured from the first trigger. [One-shots, clock oscillators and power-on reset](#lesson-monostables-clocks) shows one-shots that do restart their timing.\n' +
          '* **RESET cuts a pulse short.** Taking pin 4 low ends the pulse at once and discharges C, ready for the next trigger.',
      },
      {
        type: 'example',
        title: 'A five-second timeout',
        problem: 'A 555 monostable should hold a relay on for about 5 s after a button press. You have a 47 µF capacitor. Choose R and find the pulse width you get with the nearest standard value.',
        steps: [
          '$R = t_w/(1.1C)$ = 5 s / (1.1 × 47 µF) = 96.7 kΩ (with $\\ln 3$ = 1.0986 instead of 1.1: 96.8 kΩ).',
          'The nearest E12 value is 100 kΩ.',
          '$t_w$ = 1.0986 × 100 kΩ × 47 µF = **5.16 s**.',
          'Large electrolytic capacitors have wide tolerances (often −20 %…+50 %) and some leakage current, which adds to the error. For long, accurate delays, use a smaller film capacitor with a larger resistor, or a counter clocked by a crystal.',
        ],
        answer: 'R = 100 kΩ gives about 5.2 s, give or take the capacitor’s tolerance.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 555 monostable produces 0.5 s pulses. A second trigger pulse arrives 0.2 s after the first. What does the output do?',
          choices: [
            'It goes low 0.5 s after the first trigger, as if the second had not happened',
            'It stays high until 0.5 s after the second trigger (0.7 s in all)',
            'It goes low immediately and starts a new pulse',
            'It goes low at 0.2 s',
          ],
          answer: 0,
          explain: 'The second trigger tries to set a flip-flop that is already set, so nothing changes and C keeps charging. The 555 is a non-retriggerable one-shot. (A short trigger is assumed: one still held low at 0.5 s would hold the output high until it is released.)',
        },
      },
      { type: 'text', md: '## The control pin' },
      {
        type: 'text',
        md:
          R`Pin 5 is the top of the divider, normally sitting at ⅔$V_{CC}$. Drive it from a voltage source $V_{CV}$ and the upper threshold becomes $V_{CV}$ and the lower one $V_{CV}/2$ (the bottom two resistors halve it). In the astable, the discharge from $V_{CV}$ to $V_{CV}/2$ still takes $0.693R_BC$, but the charging time changes: a lower control voltage means a shorter climb and a higher frequency. For example, at $V_{CC}$ = 9 V and $V_{CV}$ = 4.5 V the charge runs from 2.25 V to 4.5 V toward 9 V, so $t_H = (R_A + R_B)C\ln\frac{9 - 2.25}{9 - 4.5} = 0.405(R_A + R_B)C$ instead of $0.693(R_A + R_B)C$.` + '\n\n' +
          'A voltage on the [[Control voltage (555)|CONTROL pin]] therefore turns the astable into a simple [[Voltage-controlled oscillator|voltage-controlled oscillator]] (sirens, tone sweeps) and the monostable into a pulse-width modulator: the pulse width follows the control voltage. When you do not use pin 5, decouple it with about 10 nF to ground so that noise on the supply cannot jitter the thresholds.',
      },
      {
        type: 'reveal',
        title: 'Why not just use a fixed resistor divider on pin 5?',
        md: 'You can: a resistor from pin 5 to ground pulls the upper threshold down, one to $V_{CC}$ pulls it up. The internal divider is part of the circuit, though, so the result depends on the chip’s internal resistors, which vary from chip to chip and between bipolar and CMOS versions. A low-impedance source such as an op-amp output sets the threshold exactly, whatever the chip.',
      },
      { type: 'text', md: '## Bipolar or CMOS?' },
      {
        type: 'compare',
        items: [
          { title: 'Bipolar: NE555, LM555', md: '* Supply 4.5 V to 16 V (18 V maximum)\n* Draws a few milliamps doing nothing, and a current spike of 100 mA or more at every output edge\n* Output sources or sinks about 200 mA; high level about 1.7 V below $V_{CC}$\n* Up to a few hundred kilohertz\n* Its threshold input current limits the total timing resistance to a few megohms' },
          { title: 'CMOS: TLC555, ICM7555, LMC555', md: '* Supply from about 2 V\n* Draws well under a milliamp; much smaller switching spikes\n* Output goes almost rail to rail but drives less current, especially when sourcing\n* Up to 1 MHz or more\n* Tiny input currents allow very large timing resistors and small capacitors' },
        ],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Decouple the bipolar 555',
        md: 'The current spike at every output edge of a bipolar 555 can upset logic on the same supply and even retrigger the 555 itself. Put a 100 nF ceramic capacitor right across pins 8 and 1, plus a larger electrolytic nearby if the output drives a heavy load. Dual (556) and quad (558) versions put several timers in one package.',
      },
      { type: 'text', md: '## Classic applications' },
      {
        type: 'steps',
        title: 'Four jobs for one chip',
        items: [
          { title: 'LED flasher', md: 'An astable at about 1 Hz with an LED and series resistor on pin 3. With C = 10 µF, $R_A$ = 10 kΩ and $R_B$ = 47 kΩ it blinks about 1.4 times per second — the circuit in the first simulator above.' },
          { title: 'Tone generator', md: 'An astable in the audio range (say $R_A$ = 1 kΩ, $R_B$ = 10 kΩ, C = 100 nF for about 690 Hz) drives a small loudspeaker through a series capacitor of 10 to 100 µF, which blocks the DC level. A second, slow 555 driving pin 5 of the first makes a warbling siren.' },
          { title: 'Missing-pulse detector', md: 'A monostable whose capacitor is discharged by a transistor on every incoming pulse. As long as pulses keep arriving faster than the timing period, C never reaches ⅔$V_{CC}$ and the output stays high; when one pulse is missing, the timing completes and the output drops — an alarm for a stopped fan or conveyor.' },
          { title: 'Pulse-width modulation', md: 'A fixed-frequency astable triggers a monostable whose pulse width follows the voltage on its CONTROL pin. The result is a [[Pulse-width modulation|PWM]] signal for dimming lamps or setting motor speed (see [Motor drivers](#lesson-motor-drivers)).' },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Relays and motors on pin 3',
        md: 'A relay coil or small motor stores energy in its inductance and kicks back with a high voltage when pin 3 switches it off. Always fit a diode across the coil (cathode to the positive side), and drive anything heavier than about 100 mA through a transistor or MOSFET rather than straight from the 555. [Protection and transients](#lesson-protection-transients) explains why.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the course books',
        md: 'Kleitz (Chapter 14) builds up from capacitor charging rates to the 555 astable and monostable with many worked designs. Scherz (sections 10.1 and 10.2) is the practical companion: the diode trick, CMOS versions, the control pin and a page of ready-made applications. Maini (10.1–10.2) and Sarkar (4.2–4.3) cover the three multivibrators and the 555 in both modes more briefly; Sarkar also shows the toggle flip-flop route to a 50 % duty cycle.',
      },
      {
        type: 'keypoints',
        items: [
          'Bistable: two stable states (a flip-flop). Monostable: one stable state, a trigger gives one timed pulse. Astable: none, it oscillates.',
          'An RC network takes $t = RC\\ln\\frac{V_F - V_{start}}{V_F - V_{end}}$ to move between two voltages; between ⅓ and ⅔ of the supply that is 0.693RC, from 0 to ⅔ it is 1.1RC.',
          'The 555 is a divider, two comparators, an SR flip-flop, a discharge transistor and an output stage. RESET overrides everything; CONTROL moves the thresholds.',
          'Astable: $t_H = 0.693(R_A + R_B)C$, $t_L = 0.693R_BC$, $f = 1.44/((R_A + 2R_B)C)$, duty cycle above 50 % unless a diode bypasses $R_B$.',
          'Monostable: $t_w = 1.1RC$, triggered by a short low-going pulse, not retriggerable.',
          'The frequency hardly depends on $V_{CC}$, because the thresholds scale with it. CMOS 555s run from lower supplies with far less current.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which multivibrator has **no** stable state?',
        choices: ['The astable', 'The monostable', 'The bistable', 'All of them have at least one'],
        answer: 0,
        explain: 'An astable never rests: each state ends by itself after a time set by the RC network, so it oscillates. A monostable has one stable state, a bistable (flip-flop) two.',
      },
      {
        type: 'numeric',
        q: 'A 555 astable has $R_A$ = 4.7 kΩ, $R_B$ = 22 kΩ and C = 1 µF. How long is the output high in each cycle (after the first)?',
        answer: 0.0185, unit: 's', tolerance: 0.02,
        calc: 'ln(2)*(4.7e3+22e3)*1e-6',
        explain: '$t_H = 0.693(R_A + R_B)C$ = 0.693 × 26.7 kΩ × 1 µF = **18.5 ms**. The low time is $0.693 × 22 kΩ × 1 µF$ = 15.2 ms.',
      },
      {
        type: 'numeric',
        q: 'A 555 astable without a diode has $R_A$ = 1 kΩ and $R_B$ = 47 kΩ. What is its duty cycle, in percent?',
        answer: 50.5, unit: '%', tolerance: 0.01,
        calc: '(1e3+47e3)/(1e3+2*47e3)*100',
        explain: '$D = (R_A + R_B)/(R_A + 2R_B)$ = 48/95 = **50.5 %**. A large $R_B$ brings the duty cycle close to 50 %, always from above.',
      },
      {
        type: 'tf',
        q: 'The frequency of a 555 astable (without the diode) changes a lot when its supply voltage drops from 12 V to 9 V.',
        answer: false,
        explain: 'The thresholds are fixed fractions (⅓ and ⅔) of the supply, so a lower supply means a slower charge toward lower thresholds, and the two effects cancel. The frequency stays almost the same.',
      },
      {
        type: 'order',
        q: 'Put one cycle of a running 555 astable in order, starting just after the output has gone high.',
        items: [
          'C charges through $R_A$ and $R_B$ toward $V_{CC}$',
          'The capacitor voltage passes ⅔$V_{CC}$ and the threshold comparator resets the flip-flop',
          'The output goes low and the discharge transistor turns on',
          'C discharges through $R_B$ into pin 7',
          'The capacitor voltage falls below ⅓$V_{CC}$ and the trigger comparator sets the flip-flop',
          'The output goes high and the discharge transistor turns off',
        ],
        explain: 'Charge through both resistors, reset at ⅔$V_{CC}$, discharge through $R_B$, set at ⅓$V_{CC}$, and round again.',
      },
      {
        type: 'match',
        q: 'Match each 555 pin with what it does.',
        pairs: [
          ['TRIG (2)', 'sets the flip-flop when it falls below ⅓$V_{CC}$'],
          ['THRES (6)', 'resets the flip-flop when it rises above ⅔$V_{CC}$'],
          ['DISCH (7)', 'shorts to ground to empty the timing capacitor'],
          ['CONT (5)', 'moves the thresholds when driven'],
          ['RESET (4)', 'forces the output low when taken low'],
        ],
        explain: 'Two comparators (pins 2 and 6) decide when the flip-flop changes, pin 7 is the discharge transistor’s collector, pin 5 is the top of the divider and pin 4 overrides everything.',
      },
      {
        type: 'multi',
        q: 'Which of these give a 555-based clock a duty cycle **below** 50 %? Select all that apply.',
        choices: [
          'A diode across $R_B$, with $R_A$ smaller than $R_B$',
          'An inverter after pin 3',
          'Making $R_B$ much larger than $R_A$',
          'Following the 555 with a toggle flip-flop',
        ],
        answer: [0, 1],
        explain: 'The diode lets C charge through $R_A$ alone, so a small $R_A$ gives a short high time. An inverter swaps high and low, turning 60 % into 40 %. A large $R_B$ only approaches 50 % from above, and a toggle flip-flop gives exactly 50 %.',
      },
      {
        type: 'numeric',
        q: 'A 555 monostable uses a 100 µF capacitor. What timing resistor gives a 10 s pulse?',
        answer: 91000, unit: 'Ω', tolerance: 0.02,
        calc: '10/(ln(3)*100e-6)',
        explain: '$R = t_w/(1.1C)$ = 10 s/(1.1 × 100 µF) = **91 kΩ** (91 kΩ is also an E24 value).',
      },
      {
        type: 'mcq',
        q: 'Why is the first high time of a 555 astable after switch-on longer than the others?',
        choices: [
          'The capacitor starts from 0 V instead of from ⅓$V_{CC}$',
          'The discharge transistor needs time to warm up',
          'The flip-flop starts in the reset state',
          'The control pin capacitor has to charge first',
        ],
        answer: 0,
        explain: 'Every later cycle starts at ⅓$V_{CC}$. The first one has to climb from 0 V to ⅔$V_{CC}$, which takes $1.1(R_A + R_B)C$ instead of $0.693(R_A + R_B)C$.',
      },
      { type: 'gen', exercise: 'timer555-astable' },
    ],
  });
})();
