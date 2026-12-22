/* Timing circuits — lesson: One-shots, clock oscillators and power-on reset */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.timingKit.svg;
  const C = S.c;
  const lab = (x, y, s, col, anchor, size) => S.t(x, y, s, { color: col || C.ink, anchor: anchor || 'middle', size: size || 12.5, weight: 700 });
  const small = (x, y, s, anchor, col) => S.t(x, y, s, { color: col || C.muted, anchor: anchor || 'middle', size: 11, weight: 600 });
  const PANEL = 'var(--c-panel)';

  /** Inverter body (input at x, output tip of the bubble returned). */
  function inv(x, y, o = {}) {
    const w = o.w || 34, h = o.h || 30;
    let b = S.poly([[x, y - h / 2], [x + w, y], [x, y + h / 2]], { fill: PANEL, color: C.ink, w: 2 });
    b += S.circ(x + w + 4.5, y, 4.5, { color: C.ink, w: 2 });
    if (o.schmitt) b += S.path('M' + (x + 6) + ' ' + (y + 5) + ' h7 v-10 h5 M' + (x + 10) + ' ' + (y + 5) + ' h5 v-10 h6', { color: C.ink, w: 1.3 });
    return { svg: b, out: x + w + 9 };
  }

  /** Two-input NOR body: inputs at (x, y ± 12), output after the bubble. */
  function nor(x, y) {
    const w = 52, h = 40, t = y - h / 2, bt = y + h / 2;
    let b = S.path('M' + x + ' ' + t + ' Q' + (x + 14) + ' ' + y + ' ' + x + ' ' + bt + ' Q' + (x + w * 0.62) + ' ' + bt + ' ' + (x + w) + ' ' + y + ' Q' + (x + w * 0.62) + ' ' + t + ' ' + x + ' ' + t + ' Z', { color: C.ink, w: 2, fill: PANEL });
    b += S.circ(x + w + 4.5, y, 4.5, { color: C.ink, w: 2 });
    return { svg: b, out: x + w + 9, in1: [x + 6, y - 12], in2: [x + 6, y + 12] };
  }

  /** NOR + inverter one-shot with its waveforms. */
  function gateMonoSvg() {
    const W = 560;
    let b = '';
    const yg = 92, rail = 26;
    // trigger in
    b += S.term(24, 80) + small(24, 68, 'trigger', 'start') + S.L(27, 80, 76, 80);
    const g1 = nor(70, yg);
    b += g1.svg + small(96, yg + 36, 'gate 1');
    // gate 1 out → C → node X
    b += S.L(g1.out, yg, 170, yg) + S.cap(170, yg, 214, yg, { color: C.good }) + lab(192, yg - 22, 'C', C.good);
    b += S.L(214, yg, 262, yg) + S.dot(240, yg);
    b += S.res(240, rail, 240, yg, { color: C.analog, len: 34 }) + lab(254, 62, 'R', C.analog, 'start');
    b += S.L(200, rail, 290, rail, { w: 2.2 }) + small(296, rail + 4, '+V_{DD}', 'start', C.pos);
    b += small(232, yg + 20, 'X', 'end', C.accent);
    const g2 = inv(262, yg);
    b += g2.svg + small(279, yg + 36, 'gate 2');
    b += S.L(g2.out, yg, 386, yg) + S.term(389, yg) + lab(398, yg + 4, 'Q', C.digital, 'start');
    // feedback Q → gate 1 input 2
    b += S.dot(352, yg) + S.W([[352, yg], [352, 150], [50, 150], [50, yg + 12], [76, yg + 12]]);
    b += small(200, 164, 'Q holds gate 1 low until the timing ends');
    // waveforms on the right
    const x0 = 440, x1 = 548, X = (u) => x0 + u * (x1 - x0);
    const row = (y, name, col, pts) => {
      let d = 'M' + X(pts[0][0]) + ' ' + (y - pts[0][1] * 18);
      for (let i = 1; i < pts.length; i++) d += ' L' + X(pts[i][0]) + ' ' + (y - pts[i][1] * 18);
      return S.path(d, { color: col, w: 2 }) + small(x0 - 6, y - 4, name, 'end', col);
    };
    b += row(52, 'trig', C.muted, [[0, 0], [0.12, 0], [0.12, 1], [0.22, 1], [0.22, 0], [1, 0]]);
    // V_X: jumps to 0 at the trigger and climbs back toward V_DD
    let d = 'M' + X(0) + ' ' + (112 - 18) + ' L' + X(0.12) + ' ' + (112 - 18) + ' L' + X(0.12) + ' 112';
    for (let k = 1; k <= 30; k++) {
      const u = 0.12 + (k / 30) * 0.62;
      const v = 1 - Math.exp(-(u - 0.12) / 0.32);
      d += ' L' + X(u).toFixed(1) + ' ' + (112 - v * 18).toFixed(1);
    }
    d += ' L' + X(1) + ' ' + (112 - 18);
    b += S.path(d, { color: C.accent, w: 2 }) + small(x0 - 6, 108, 'V_{X}', 'end', C.accent);
    b += S.L(x0, 103, x1, 103, { color: C.warn, w: 1, dash: '3 3' }) + small(x1, 116, 'V_{T}', 'end', C.warn);
    b += row(160, 'Q', C.digital, [[0, 0], [0.12, 0], [0.12, 1], [0.38, 1], [0.38, 0], [1, 0]]);
    b += S.L(X(0.12), 172, X(0.38), 172, { color: C.ink, w: 1.2 }) + small(X(0.25), 186, 't_{w}');
    return S.svg(W, 196, b, 'A one-shot made from a NOR gate and an inverter. The trigger drives one NOR input; the NOR output drives capacitor C, whose other end, node X, has resistor R to the supply and feeds the inverter. The inverter output Q goes back to the second NOR input. Small waveforms show a trigger pulse, node X jumping to zero and charging back up past the threshold, and Q high for the time tw.');
  }

  /** Pierce crystal oscillator with an unbuffered inverter and a buffer. */
  function pierceSvg() {
    const W = 540, y = 100, yx = 178;
    const xa = 110, xo = 262, xb = 350;
    let b = '';
    // amplifier
    b += S.L(xa, y, 196, y);
    const u1 = inv(196, y, { w: 40, h: 34 });
    b += u1.svg + small(216, y + 34, '74HCU04');
    b += S.L(u1.out, y, xo, y) + S.dot(xo, y);
    // feedback resistor
    b += S.W([[xa, y], [xa, 46], [180, 46]]) + S.res(180, 46, 230, 46, { color: C.analog, len: 34 }) + S.W([[230, 46], [xo, 46], [xo, y]]);
    b += lab(205, 30, 'R_{F} 1 MΩ', C.analog);
    // series resistor to node B
    b += S.res(xo, y, xb, y, { color: C.analog, len: 32 }) + lab(306, y - 16, 'R_{S}', C.analog);
    b += S.dot(xa, y) + S.dot(xb, y);
    // crystal between A and B (lower branch)
    b += S.W([[xa, y], [xa, yx], [212, yx]]) + S.W([[240, yx], [xb, yx], [xb, y]]);
    b += S.L(212, yx - 14, 212, yx + 14, { w: 2.4, color: C.ink }) + S.L(240, yx - 14, 240, yx + 14, { w: 2.4, color: C.ink });
    b += S.rect(217, yx - 16, 18, 32, { color: C.accent, w: 2, fill: PANEL });
    b += lab(226, yx + 34, 'crystal', C.accent);
    // load capacitors
    b += S.dot(xa, yx) + S.dot(xb, yx);
    b += S.cap(xa, yx, xa, yx + 44, { color: C.good }) + S.gnd(xa, yx + 54) + lab(xa - 14, yx + 27, 'C_{1}', C.good, 'end');
    b += S.cap(xb, yx, xb, yx + 44, { color: C.good }) + S.gnd(xb, yx + 54) + lab(xb + 14, yx + 27, 'C_{2}', C.good, 'start');
    // buffer
    b += S.L(xb, y, 400, y);
    const u2 = inv(400, y, { schmitt: true });
    b += u2.svg + small(417, y + 32, 'buffer');
    b += S.L(u2.out, y, 500, y) + S.term(503, y) + small(503, y - 12, 'clock');
    b += small(xa - 8, y - 8, 'A', 'end', C.accent) + small(xb + 8, y - 8, 'B', 'start', C.accent);
    return S.svg(W, 252, b, 'Pierce crystal oscillator: an unbuffered inverter with a 1 megohm resistor from its output back to its input; the output feeds a series resistor RS to node B; the crystal connects node A (the inverter input) to node B; capacitors C1 and C2 go from A and B to ground; node B also drives a Schmitt buffer that delivers the clock.');
  }

  /** RC + Schmitt power-on reset with the optional diode and a supervisor alternative. */
  function porSvg() {
    const rail = 26, xr = 80, xc = 80;
    let b = S.L(40, rail, 330, rail, { w: 2.2 }) + small(40, rail - 9, '+V_{DD}', 'start', C.pos);
    b += S.res(xr, rail, xr, 96, { color: C.analog, len: 34 }) + lab(xr - 12, 66, 'R', C.analog, 'end');
    b += S.W([[xr, rail], [126, rail], [126, 44]]) + S.diode(126, 96, 126, 44, { color: C.warn }) + S.W([[126, 96], [126, 112], [xr, 112]]);
    b += small(140, 66, 'optional', 'start', C.warn) + small(140, 79, 'diode', 'start', C.warn);
    b += S.L(xr, 96, xr, 112) + S.dot(xr, 112) + S.dot(xr, rail) + S.dot(126, rail);
    b += S.cap(xc, 112, xc, 162, { color: C.good }) + S.gnd(xc, 172) + lab(xc - 14, 142, 'C', C.good, 'end');
    b += S.W([[xr, 112], [190, 112]]);
    const g = inv(190, 112, { schmitt: true });
    const g2 = inv(254, 112, { schmitt: true, w: 30, h: 26 });
    b += g.svg + S.L(g.out, 112, 254, 112) + g2.svg + S.L(g2.out, 112, 330, 112) + S.term(333, 112);
    b += small(240, 146, '74HC14 ×2') + lab(340, 116, 'RESET', C.digital, 'start');
    b += S.L(340, 101, 384, 101, { color: C.digital, w: 1.4 });
    b += small(340, 134, 'active low: use one', 'start') + small(340, 147, 'inverter for active high', 'start');
    return S.svg(480, 190, b, 'Power-on reset: resistor R from the supply charges capacitor C; an optional diode across R, pointing toward the supply, empties C when the supply is switched off; two Schmitt inverters in series square up the capacitor voltage into an active-low RESET signal.');
  }

  EL.lesson({
    id: 'monostables-clocks',
    subcategory: 'sequential',
    title: 'One-shots, clock oscillators and power-on reset',
    summary: 'The timing helpers every digital system needs: one-shots built from gates and integrated (74121, 74123), retriggerable and not; Schmitt-trigger RC oscillators and crystal oscillators with their load capacitors and clock buffers; single-pulse generators; and power-on reset with an RC network, a diode or a supervisor IC.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Explain how a gate one-shot and an integrated one-shot set their pulse width, and calculate it from R and C',
      'Tell retriggerable and non-retriggerable one-shots apart and choose the right one for a pulse stretcher, a delay or a missing-pulse detector',
      'Derive the frequency of a Schmitt-trigger RC oscillator from its two thresholds',
      'Describe a Pierce crystal oscillator and choose its load capacitors',
      'Design an RC power-on reset, recognize where it fails, and say when a supervisor IC is needed',
    ],
    references: [
      { book: 'kleitz', where: 'Chapter 11, Practical Considerations for Digital Design (11-2 Automatic Reset, 11-3 Schmitt Trigger ICs); Chapter 14, Multivibrators and the 555 Timer (14-4 Monostable Multivibrators, 14-5 Integrated-Circuit Monostable Multivibrators, 14-6 Retriggerable Monostable Multivibrators, 14-9 Crystal Oscillators)' },
      { book: 'scherz', where: 'Chapter 10, Oscillators and Timers (10.6 Crystal Oscillators, 10.7 Microcontroller Oscillators); Chapter 12, Digital Electronics (12.6.7 Digital Clock Generators and Single-Pulse Generators, 12.6.8 Automatic Power-Up Clear (Reset) Circuits)' },
      { book: 'maini', where: 'Chapter 10, Flip-Flops and Related Devices (10.2 Integrated Circuit (IC) Multivibrators)' },
      { book: 'sarkar', where: 'Chapter 4, Timing Circuit (4.4 Monostable Multivibrator Using Logic Gate)' },
    ],
    tags: ['one-shot', 'monostable', 'retriggerable', '74121', '74123', 'schmitt trigger', 'oscillator', 'crystal', 'pierce', 'clock', 'power-on reset', 'brown-out', 'supervisor'],
    blocks: [
      {
        type: 'text',
        md:
          'Flip-flops and counters do their work on clock edges, but three jobs come before any of that. Something has to **make the clock**. Something has to **hold everything in reset** while the power comes up, because flip-flops wake up in random states. And now and then something has to turn a brief event into a pulse of a **known length**: a button press into a 50 ms beep, a stray glitch into a flash long enough to see.\n\n' +
          'All three are timing circuits of the kind met in [Multivibrators and the 555 timer](#lesson-multivibrators-555): a capacitor fills through a resistor until its voltage crosses a threshold. The difference here is that the threshold is usually a logic gate’s own input — often a [[Schmitt trigger]] — so a few gates, one resistor and one capacitor are enough. When the timing must be precise, a quartz crystal takes over from the RC network; when the reset must be reliable, a small supervisor chip takes over from the capacitor.',
      },
      { type: 'text', md: '## A one-shot from two gates' },
      {
        type: 'text',
        md:
          R`A [[Monostable multivibrator|one-shot]] needs a state it can leave for a while and a timer to bring it back. Two CMOS gates and an RC pair do it. At rest, R holds node X at $V_{DD}$, so gate 2’s output Q is low; with the trigger also low, the NOR’s output is high and the capacitor has $V_{DD}$ on both plates — no voltage across it.` + '\n\n' +
          R`A short high pulse on the trigger drives the NOR output low. A capacitor’s voltage cannot change instantly, so node X is dragged down to 0 V with it, gate 2 sees a low input and Q goes high. Q is fed back to the NOR, so gate 1 now stays low even after the trigger has gone. Meanwhile R charges C and X climbs back toward $V_{DD}$; when it crosses the inverter’s switching threshold $V_T$, Q falls, gate 1 goes high again, and the circuit is back at rest.`,
      },
      { type: 'figure', svg: gateMonoSvg(), caption: 'A one-shot from a NOR gate and an inverter. The trigger pulls node X to 0 V through C; Q stays high while R charges X back up to the inverter’s threshold.' },
      {
        type: 'formula',
        tex: R`t_w = RC\,\ln\frac{V_{DD}}{V_{DD} - V_T} \;\approx\; 0.69\,RC \quad\text{for } V_T = V_{DD}/2`,
        caption: 'Pulse width of the gate one-shot: X charges from 0 V toward $V_{DD}$ until it reaches $V_T$',
        where: [
          ['t_w', 'width of the output pulse'],
          ['R, C', 'the timing resistor and capacitor'],
          ['V_T', 'the switching threshold of gate 2 (about half the supply for CMOS)'],
        ],
      },
      {
        type: 'text',
        md:
          R`The weak point is $V_T$. An ordinary CMOS gate may switch anywhere from about 30 % to 70 % of the supply, and with R = 47 kΩ and C = 10 nF that moves the width from 0.17 ms to 0.57 ms — the typical 0.33 ms is only a guess for the chip in your hand. The circuit also needs time to **recover**: after the pulse, X overshoots above $V_{DD}$ (the input protection diodes catch it) and C must settle before the next trigger gives a full-length pulse. Gate one-shots are fine for rough delays and for stretching glitches; for anything better, use a chip designed for the job.`,
      },
      { type: 'text', md: '## Integrated one-shots: the 74121 and the 74123' },
      {
        type: 'text',
        md:
          R`An IC one-shot keeps its threshold inside the chip, where it is trimmed and compensated, so the width depends almost only on the external R and C. Two classic families show the two kinds:` + '\n\n' +
          R`* The **74121** is **non-retriggerable**. Its width is $t_w = RC\ln 2 \approx 0.7RC$, with R either the internal 2 kΩ resistor or an external one of roughly 1.4 kΩ to 40 kΩ, and C anything from a few picofarads to hundreds of microfarads. It fires on a falling edge at an A input or a rising edge at the B input, which has a Schmitt trigger so slow edges work too. A trigger that arrives while the pulse is running is ignored.` + '\n' +
          R`* The **74123** (two in a package) is [[Retriggerable monostable|retriggerable]] and has a **clear** input that ends the pulse at once. Every new trigger during the pulse restarts the timing, so a train of $n$ triggers spaced $T$ apart (with $T < t_w$) gives one long pulse of $(n - 1)T + t_w$. The datasheet of the standard TTL part gives $t_w \approx 0.28\,R\,C\,(1 + 700/R)$ for C above 1 nF, R in ohms. The LS and HC versions of the same chip use other constants (about 0.45 for a typical 74HC123 at 5 V), and manufacturers differ, so always take the formula from the datasheet of the exact part.`,
      },
      {
        type: 'sim',
        id: 'oneshot-retrigger',
        params: { pattern: 'fast', tw: 1.2 },
        caption: 'The same trigger train drives a non-retriggerable and a retriggerable one-shot, both set to $t_w$ = 1.2 ms. Try **Missing pulse**: the retriggerable one stays high while the pulses keep coming and drops out when one is missing.',
      },
      {
        type: 'table',
        caption: 'What each kind is good for',
        head: ['Job', 'Kind', 'How'],
        rows: [
          ['Pulse stretcher', 'either', 'A 50 ns glitch becomes a 100 ms flash on an LED, long enough to see'],
          ['Delay', 'non-retriggerable', 'The falling edge of a first one-shot triggers a second: the second pulse starts $t_{w1}$ after the event'],
          ['Pulse of fixed width', 'non-retriggerable', 'Every trigger gives exactly one pulse of $t_w$, however long or short the trigger was'],
          ['Missing-pulse detector', 'retriggerable', '$t_w$ a little longer than the expected spacing: Q stays high while pulses keep arriving and falls when one is missing'],
          ['Activity timeout', 'retriggerable', 'A backlight that stays on until nobody has pressed a key for 10 s'],
        ],
      },
      {
        type: 'example',
        title: 'A stalled-fan alarm',
        problem: 'A fan’s tachometer gives one pulse every 2 ms at full speed. A 74123 should hold its Q output high while the fan turns and let it fall if a pulse is missing. With C = 1 µF, choose R for $t_w$ of about 3 ms.',
        steps: [
          'The width must be longer than the normal spacing (2 ms) but shorter than two spacings (4 ms), so 3 ms is a sensible middle.',
          R`From $t_w = 0.28RC(1 + 700/R) = 0.28C(R + 700)$: $R + 700$ = 3 ms / (0.28 × 1 µF) = 10,714 Ω, so R ≈ 10.0 kΩ.`,
          R`Check with R = 10 kΩ: $t_w$ = 0.28 × 10 kΩ × 1 µF × (1 + 0.07) = **3.0 ms**.`,
          'Each tacho pulse retriggers the one-shot 2 ms into its 3 ms timing, so Q never falls while the fan runs. One missing pulse lets the timing finish 3 ms after the last one.',
        ],
        answer: 'R = 10 kΩ with C = 1 µF gives about 3 ms; Q falls about 1 ms after the moment the next pulse should have come.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 74121 uses an external R = 22 kΩ and C = 47 nF. How wide is its output pulse, in µs?',
          answer: 717, unit: 'µs', tolerance: 0.02,
          calc: 'ln(2)*22e3*47e-9',
          explain: '$t_w = RC\\ln 2$ = 0.693 × 22 kΩ × 47 nF = **717 µs**. The 74121 is non-retriggerable, so a second trigger within those 717 µs is ignored.',
        },
      },
      { type: 'text', md: '## A clock from one Schmitt inverter' },
      {
        type: 'text',
        md:
          R`A Schmitt-trigger inverter such as the 74HC14 has two input thresholds: the output goes low when the input rises past $V_{T+}$ and high again only when it falls below $V_{T-}$. Put a resistor from its output back to its input and a capacitor from the input to ground and it oscillates on its own — a [[Relaxation oscillator|relaxation oscillator]] made from one gate.` + '\n\n' +
          R`While the output is high (at $V_{DD}$), R charges C upward from $V_{T-}$ toward $V_{DD}$; at $V_{T+}$ the output snaps low. Now R discharges C from $V_{T+}$ toward 0 V; at $V_{T-}$ the output snaps high and the cycle repeats. Each half is the RC formula from the 555 lesson with its own start, end and final voltage:`,
      },
      {
        type: 'formula',
        tex: R`t_H = R\,C\,\ln\frac{V_{DD} - V_{T-}}{V_{DD} - V_{T+}}, \qquad t_L = R\,C\,\ln\frac{V_{T+}}{V_{T-}}, \qquad f = \frac{1}{t_H + t_L}`,
        caption: 'Schmitt-trigger RC oscillator (output swinging rail to rail)',
        where: [
          ['V_{T+}, V_{T-}', 'the upper and lower input thresholds of the Schmitt inverter'],
          ['t_H, t_L', 'time with the output high (C charging) and low (C discharging)'],
          ['R, C', 'feedback resistor and timing capacitor'],
        ],
      },
      {
        type: 'example',
        title: 'A 74HC14 clock at 5 V',
        problem: 'A 74HC14 at 5 V has typical thresholds $V_{T+}$ = 2.6 V and $V_{T-}$ = 1.6 V. With R = 10 kΩ and C = 100 nF, find the frequency and duty cycle.',
        steps: [
          'RC = 10 kΩ × 100 nF = 1 ms.',
          R`$t_H$ = 1 ms × ln((5 − 1.6)/(5 − 2.6)) = 1 ms × ln(1.417) = **348 µs**.`,
          R`$t_L$ = 1 ms × ln(2.6/1.6) = 1 ms × ln(1.625) = **486 µs**.`,
          'T = 834 µs, so f = **1.20 kHz** and the duty cycle is 348/834 = **42 %**.',
        ],
        answer: 'About 1.2 kHz at 42 % duty. The thresholds vary from chip to chip and with supply voltage, so expect the frequency to be off by 20 % or more; trim R if it matters.',
      },
      {
        type: 'keys',
        title: 'On the calculator: the frequency in one line',
        unit: 'Hz',
        calc: '1/(10e3*100e-9*(ln((5-1.6)/(5-2.6))+ln(2.6/1.6)))',
        caption: 'Add the two logarithms first, multiply by RC to get the period, then take the reciprocal.',
      },
      {
        type: 'sim',
        id: 'schmitt-clock',
        params: { R: 10000, C: 100e-9, vdd: 5, spread: 'typ' },
        caption: 'The example circuit. Watch $V_C$ bounce between the two thresholds while the dot runs around the hysteresis loop. Switch the thresholds to the low or high end of the datasheet range to see how far the frequency can wander.',
      },
      {
        type: 'text',
        md:
          'Two ordinary inverters with an RC network make the other classic CMOS astable (with a series resistor into the first input, about $f \\approx 1/(2.2RC)$), and the 555 is the tool of choice when the frequency must not depend on the gate. All of them are good to a few percent at best. Anything that keeps time — a serial link, a real-time clock, a frequency counter — needs a crystal.',
      },
      { type: 'text', md: '## Crystal oscillators' },
      {
        type: 'text',
        md:
          R`A thin slice of quartz — the [[Crystal oscillator|crystal]] — vibrates mechanically at a frequency set by its size and cut, and because quartz is piezoelectric the vibration appears as a voltage across its electrodes. Electrically it behaves like a series LC circuit with a quality factor in the tens of thousands, so in an oscillator it pins the frequency to within a few tens of parts per million (ppm). A 20 ppm error is about 1.7 s a day — compared with an RC oscillator that may be several percent out.` + '\n\n' +
          R`Almost every digital clock uses the [[Pierce oscillator]]. An **unbuffered** inverter (a single stage, like the 74HCU04) is biased into its linear region by a large feedback resistor $R_F$ of about 1 MΩ, so it acts as an inverting amplifier. The crystal and the two capacitors $C_1$ and $C_2$ form a π network that adds the other 180° of phase shift at exactly one frequency, the crystal’s. A small series resistor $R_S$ limits the power driven into the crystal, and a second gate — preferably a Schmitt type — squares up the sine-like wave at node B into a clean logic clock.`,
      },
      { type: 'figure', svg: pierceSvg(), caption: 'Pierce crystal oscillator. $R_F$ biases the unbuffered inverter as an amplifier; the crystal with $C_1$ and $C_2$ sets the frequency; the buffer delivers a square clock and keeps the load off the crystal.' },
      {
        type: 'text',
        md:
          R`A crystal is cut to give its marked frequency when it sees a particular **load capacitance** $C_L$ — typically 8 to 20 pF, printed on its datasheet. The load it sees is $C_1$ and $C_2$ in series plus the stray capacitance of the pins and tracks, usually 3 to 5 pF:`,
      },
      {
        type: 'formula',
        tex: R`C_L = \frac{C_1C_2}{C_1 + C_2} + C_{stray} \quad\Rightarrow\quad C_1 = C_2 = 2\,(C_L - C_{stray})`,
        caption: 'Load capacitance seen by the crystal; with equal capacitors each is twice the part not supplied by strays',
        where: [
          ['C_L', 'load capacitance specified for the crystal'],
          ['C_1, C_2', 'the two capacitors from the crystal’s ends to ground'],
          ['C_{stray}', 'pin, trace and amplifier capacitance, about 3 to 5 pF'],
        ],
      },
      {
        type: 'text',
        md:
          R`For an 18 pF crystal on a board with about 4 pF of strays, $C_1 = C_2 = 2 × (18 - 4)$ = 28 pF, so 27 pF parts are fitted. The wrong values still oscillate but pull the frequency by some tens of ppm. Microcontrollers contain the inverter and $R_F$, so only the crystal and the two capacitors go on the board, as close to the pins as possible. Cheaper options are a ceramic resonator (about ±0.5 %) or the chip’s internal RC oscillator (often ±1 to 2 %); the luxury option is a complete **oscillator module** in a metal can that delivers a ready-made logic clock. A 32.768 kHz watch crystal divides by $2^{15}$ to give exactly 1 Hz, which is why real-time clocks use it.` + '\n\n' +
          'One oscillator usually drives many loads. Never hang them on the crystal node itself; feed them from the buffer, and when the fan-out is large or the traces are long use a dedicated **clock buffer**, a chip with one input and several identical, low-skew outputs.',
      },
      { type: 'text', md: '## One pulse per press' },
      {
        type: 'text',
        md:
          'To step a circuit through its states by hand you need a **single-pulse generator**: one clean clock pulse each time a button is pressed. A bare button will not do, because its contacts bounce and deliver a burst of edges (see [Latches](#lesson-latches) for the SR debouncer). Two standard answers:\n\n' +
          '* **Debounce, then one-shot.** An SR latch or an RC filter with a Schmitt gate cleans up the switch; its edge triggers a non-retriggerable one-shot that gives one pulse of fixed width.\n' +
          '* **Synchronize to the system clock.** Two D flip-flops in a row sample the debounced button on the running clock. Their outputs Q1 and Q2 differ for exactly one clock period after the press, so Q1 AND NOT Q2 is a pulse exactly one clock wide, lined up with the clock — the safest way to feed a synchronous circuit (see [Clock domains](#lesson-clock-domains)).',
      },
      { type: 'text', md: '## Power-on reset' },
      {
        type: 'text',
        md:
          R`When the supply comes up, every flip-flop and every processor register starts in whatever state it happens to fall into. A [[Power-on reset|power-on reset]] holds the reset inputs active until the supply is steady and the clock oscillator has started, then lets go. The simplest one is an RC network: C starts empty, so the reset line starts low, and it rises as C charges through R. A Schmitt buffer turns the slow ramp into one clean edge, so the circuit leaves reset once rather than chattering.`,
      },
      { type: 'figure', svg: porSvg(), caption: 'RC power-on reset. The two Schmitt inverters give an active-low RESET with a sharp edge; the diode empties C quickly when the supply is switched off.' },
      {
        type: 'text',
        md:
          R`With a fast switch-on, RESET is released when $V_C$ reaches the upper threshold: $t = RC\ln\frac{V_{DD}}{V_{DD} - V_{T+}}$, about 0.73RC for a typical 74HC14 ($V_{T+} \approx 0.52V_{DD}$). That is the easy case. Three things go wrong in practice:` + '\n\n' +
          R`1. **A slow supply ramp.** If the supply takes longer to rise than RC, $V_C$ simply follows it and crosses the threshold while $V_{DD}$ is still too low for the processor. RC must be several times longer than the slowest ramp.` + '\n' +
          R`2. **A quick off-on.** When the supply is switched off for a moment, C can only discharge through R, which takes several RC. Switch on again too soon and there is no reset at all. A **diode across R** (cathode to $V_{DD}$) empties C into the dead supply rail almost instantly.` + '\n' +
          R`3. **A [[Brown-out|brown-out]].** The supply sags below the processor’s minimum and recovers without ever reaching zero. C stays charged, RESET stays high, and the processor carries on running out of specification — the classic cause of corrupted memory and hung systems.`,
      },
      {
        type: 'sim',
        id: 'power-on-reset',
        params: { circuit: 'rc', event: 'on', ramp: 2, R: 47000, C: 220e-9 },
        caption: 'R = 47 kΩ and C = 220 nF (RC = 10.3 ms) with a processor that needs at least 4.0 V. Try each supply event with each circuit: the RC version fails the quick off-on, the diode fixes that, and only the supervisor catches the brown-out. A 50 ms ramp defeats both RC versions.',
      },
      {
        type: 'text',
        md:
          R`A **voltage supervisor** (reset IC) solves all three. It compares $V_{DD}$ with an accurate built-in threshold — 4.4 V or so for a 5 V system, 2.9 V for 3.3 V — and holds RESET active whenever the supply is below it, plus a fixed timeout after it comes back (common choices are about 1, 20, 140 or 1100 ms). It costs little more than the resistor and capacitor it replaces. Most modern microcontrollers have both a power-on reset and a **brown-out detector** built in; an external supervisor is still used where the threshold must be exact or several chips must be reset together.`,
      },
      {
        type: 'example',
        title: 'An RC reset for the worst case',
        problem: 'A 5 V logic board needs RESET held low for at least 20 ms after a fast switch-on. The 74HC14’s upper threshold may be as low as 0.42$V_{DD}$. With C = 1 µF, choose R.',
        steps: [
          'The shortest delay comes from the lowest threshold, so design for 0.42$V_{DD}$.',
          R`$t = RC\ln\frac{1}{1 - 0.42}$ = 0.545RC, so RC ≥ 20 ms / 0.545 = 36.7 ms.`,
          'R ≥ 36.7 ms / 1 µF = 36.7 kΩ: choose **39 kΩ**.',
          'With a typical chip (threshold 0.52$V_{DD}$) the delay is then 0.734 × 39 ms ≈ 29 ms — longer, which does no harm.',
          'That leaves a margin of only 6 %, and a real capacitor may be 10 % or 20 % below its marked value. If the 20 ms is a hard limit, go up to 47 kΩ: at least 25.6 ms with a nominal capacitor and still 20.5 ms with one that is 20 % low.',
        ],
        answer: 'R = 39 kΩ with 1 µF gives at least 21 ms, about 29 ms typically. Add the diode across R if the supply may be switched off and on quickly.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A product with an RC power-on reset sometimes hangs when its power switch is flicked off and straight back on. What is the cheapest reliable fix?',
          choices: [
            'A diode across R, cathode to the supply, so C empties when the power goes off',
            'A larger capacitor',
            'A smaller resistor',
            'An extra Schmitt inverter',
          ],
          answer: 0,
          explain: 'C cannot discharge through R quickly enough, so the second switch-on finds it still charged and RESET comes straight back high. The diode empties C into the dead supply rail. A larger C or a smaller R changes the delay but not the problem; a supervisor IC would also fix it, and catch brown-outs too.',
        },
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the course books',
        md: 'Kleitz covers gate-built and integrated one-shots in 14-4 to 14-6 (with the 74121 and 74123 and their datasheet formulas), crystal oscillators in 14-9, and the RC automatic reset and Schmitt ICs in 11-2 and 11-3. Scherz is the practical guide to crystal and microcontroller oscillators (10.6, 10.7), single-pulse generators (12.6.7) and power-up clear circuits (12.6.8). Maini 10.2 surveys IC multivibrators, and Sarkar 4.4 analyzes the gate one-shot.',
      },
      {
        type: 'keypoints',
        items: [
          'A one-shot answers each trigger with one pulse of fixed width. Gate one-shots give $t_w \\approx 0.69RC$ but depend on the gate threshold; IC one-shots are far more predictable.',
          'Non-retriggerable (74121, 555): triggers during the pulse are ignored. Retriggerable (74123): each trigger restarts the timing, so $n$ close triggers give $(n - 1)T + t_w$ — the basis of the missing-pulse detector.',
          'A Schmitt inverter with R and C oscillates: $t_H = RC\\ln\\frac{V_{DD} - V_{T-}}{V_{DD} - V_{T+}}$, $t_L = RC\\ln\\frac{V_{T+}}{V_{T-}}$, good to tens of percent.',
          'A Pierce crystal oscillator — unbuffered inverter, 1 MΩ bias resistor, crystal and two load capacitors — is accurate to tens of ppm. With equal capacitors, $C_1 = C_2 = 2(C_L - C_{stray})$.',
          'Drive clock loads from a buffer, never from the crystal node.',
          'An RC + Schmitt power-on reset handles a clean switch-on; a diode across R adds quick off-on cycles; only a supervisor or brown-out detector catches a sagging supply.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A retriggerable one-shot set to $t_w$ = 1 ms receives five triggers 0.4 ms apart. How long is its output pulse, in ms?',
        answer: 2.6, unit: 'ms', tolerance: 0.01,
        calc: '(5-1)*0.4e-3+1e-3',
        explain: 'Every trigger restarts the timing, so the pulse ends $t_w$ after the **last** trigger: (5 − 1) × 0.4 ms + 1 ms = **2.6 ms**. A non-retriggerable one-shot would give a 1 ms pulse, then a second from the fourth trigger (at 1.2 ms), ending at 2.2 ms.',
      },
      {
        type: 'numeric',
        q: 'A 74121 has an external 33 kΩ resistor and a 10 nF capacitor. What is its pulse width, in µs?',
        answer: 229, unit: 'µs', tolerance: 0.02,
        calc: 'ln(2)*33e3*10e-9',
        explain: '$t_w = RC\\ln 2$ = 0.693 × 33 kΩ × 10 nF = **229 µs**.',
      },
      {
        type: 'numeric',
        q: 'A Schmitt inverter at 5 V with $V_{T+}$ = 3.0 V and $V_{T-}$ = 2.0 V is wired as an RC oscillator with R = 22 kΩ and C = 10 nF. What is its frequency, in kHz?',
        answer: 5.61, unit: 'kHz', tolerance: 0.02,
        calc: '1/(22e3*10e-9*(ln((5-2)/(5-3))+ln(3/2)))',
        explain: '$t_H = RC\\ln\\frac{5 - 2}{5 - 3}$ = 220 µs × 0.405 = 89.2 µs and $t_L = RC\\ln\\frac{3}{2}$ = 89.2 µs, so T = 178 µs and f = **5.61 kHz**. Thresholds placed symmetrically about $V_{DD}/2$ give a 50 % duty cycle.',
      },
      {
        type: 'tf',
        q: 'The 1 MΩ resistor across the inverter in a Pierce oscillator sets the oscillation frequency.',
        answer: false,
        explain: 'The resistor only biases the inverter into its linear region so it acts as an amplifier. The crystal, with its load capacitors, sets the frequency.',
      },
      {
        type: 'multi',
        q: 'Which of these can make a plain RC + Schmitt power-on reset (no diode) fail? Select all that apply.',
        choices: [
          'The supply sags to 3.5 V for a few milliseconds and recovers',
          'The supply is switched off for 10 ms and back on',
          'The supply takes far longer than RC to rise',
          'The supply jumps cleanly from 0 V to 5 V in 1 ms',
        ],
        answer: [0, 1, 2],
        explain: 'A brown-out leaves C charged, a quick off-on leaves C charged, and a slow ramp lets $V_C$ follow the supply past the threshold too early. A fast clean switch-on is the one case the RC circuit was designed for.',
      },
      {
        type: 'order',
        q: 'Put the events of an RC power-on reset in order.',
        items: [
          'The supply is switched on and $V_{DD}$ rises',
          'C is still empty, so the Schmitt buffer holds RESET low',
          'C charges through R and $V_C$ climbs',
          '$V_C$ passes the upper threshold $V_{T+}$',
          'RESET goes high with one clean edge',
          'The processor starts running from its reset address',
        ],
        explain: 'The capacitor starts empty, holds the reset line low while it charges, and the Schmitt buffer turns the threshold crossing into a single clean release.',
      },
      {
        type: 'match',
        q: 'Match each part with its usual job.',
        pairs: [
          ['74121', 'non-retriggerable one-shot with a Schmitt trigger input'],
          ['74LS123', 'dual retriggerable one-shot with clear'],
          ['74HC14', 'Schmitt inverters for RC oscillators and slow edges'],
          ['74HCU04', 'unbuffered inverter for crystal oscillators'],
          ['Voltage supervisor', 'holds reset while the supply is low, plus a timeout'],
        ],
        explain: 'The 74121 ignores retriggers, the 74123 restarts on each one. The 74HC14’s hysteresis makes RC oscillators and cleans slow edges; the single-stage 74HCU04 is the right amplifier for a Pierce oscillator; a supervisor watches the supply.',
      },
      {
        type: 'numeric',
        q: 'A crystal is specified for a 20 pF load. The board adds about 5 pF of stray capacitance. What value should each of two equal load capacitors have, in pF (before rounding to a standard value)?',
        answer: 30, unit: 'pF', tolerance: 0.02,
        calc: '2*(20e-12-5e-12)',
        explain: '$C_1 = C_2 = 2(C_L - C_{stray})$ = 2 × (20 − 5) pF = **30 pF**. Two 30 pF capacitors in series make 15 pF, plus 5 pF stray gives the 20 pF the crystal wants. In practice 27 pF or 33 pF would be fitted.',
      },
      {
        type: 'mcq',
        q: 'A machine must raise an alarm if the once-per-second pulses from a conveyor sensor stop. Which circuit does this most simply?',
        choices: [
          'A retriggerable one-shot with $t_w$ of about 1.5 s',
          'A non-retriggerable one-shot with $t_w$ of about 1.5 s',
          'A Schmitt-trigger oscillator at 1 Hz',
          'A power-on reset with RC = 1.5 s',
        ],
        answer: 0,
        explain: 'Each pulse restarts the retriggerable one-shot before it times out, so its output stays high; when a pulse is missing it completes its 1.5 s and falls. A non-retriggerable one would time out between pulses and fire again on the next one, so its output would keep dropping.',
      },
      { type: 'gen', exercise: 'schmitt-osc' },
    ],
  });
})();
