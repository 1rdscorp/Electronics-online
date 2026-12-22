/* Digital → Implementation technology — lesson: Troubleshooting digital circuits (Stage 8) */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.famKit;
  const S = F.svg;
  const MUT = 'var(--c-muted)', ACC = 'var(--c-accent)', GOOD = 'var(--c-good)', BAD = 'var(--c-bad)', WARN = 'var(--c-warn)';

  /* What a logic probe shows for four kinds of node. */
  function probeFig() {
    let s = S.open(640, 196, 'Four kinds of node and what a logic probe shows on each. A steady valid HIGH lights the HIGH lamp. A steady valid LOW lights the LOW lamp. A pulsing signal flashes the PULSE lamp, along with whichever level lamps the pulses reach. A voltage between the thresholds, or an open node, lights nothing.');
    const cases = [
      { t: 'valid HIGH', wave: (x) => 0.85, lamps: [1, 0, 0], note: '≥ 2.0 V' },
      { t: 'valid LOW', wave: (x) => 0.08, lamps: [0, 1, 0], note: '≤ 0.8 V' },
      { t: 'pulsing', wave: (x) => (Math.floor(x / 14) % 2 ? 0.85 : 0.08), lamps: [1, 1, 1], note: 'PULSE flashes' },
      { t: 'bad level / open', wave: (x) => 0.3, lamps: [0, 0, 0], note: '0.8–2.0 V: no lamp' },
    ];
    const names = ['HI', 'LO', 'PULSE'];
    const cols = [BAD, GOOD, WARN];
    cases.forEach((c, i) => {
      const x0 = 10 + i * 158;
      s += S.rect(x0, 10, 146, 176, { r: 8 });
      s += S.text(x0 + 73, 30, c.t, { anchor: 'middle', size: 12, w: 700, col: ACC });
      // the waveform at the node, with the thresholds
      const Y = (v) => 108 - v * 64;
      s += S.line(x0 + 12, Y(0.4), x0 + 134, Y(0.4), { col: MUT, w: 1, dash: '3 3' }) + S.line(x0 + 12, Y(0.16), x0 + 134, Y(0.16), { col: MUT, w: 1, dash: '3 3' });
      const pts = [];
      for (let x = 0; x <= 122; x += 1) pts.push([x0 + 12 + x, Y(c.wave(x))]);
      const st = [pts[0]];
      for (let k = 1; k < pts.length; k++) {
        if (pts[k][1] !== pts[k - 1][1]) st.push([pts[k][0], pts[k - 1][1]]);
        st.push(pts[k]);
      }
      s += S.poly(st, { col: 'var(--c-analog)', w: 2 });
      // the probe's three lamps
      c.lamps.forEach((on, k) => {
        const lx = x0 + 30 + k * 43;
        s += '<circle cx="' + lx + '" cy="140" r="8" style="fill:' + (on ? cols[k] : 'var(--c-panel)') + ';stroke:' + (on ? cols[k] : MUT) + ';stroke-width:1.6' + (on ? '' : ';stroke-dasharray:2 2') + '"/>';
        s += S.text(lx, 162, names[k], { anchor: 'middle', size: 9.5, col: on ? 'var(--c-ink)' : MUT, w: 700 });
      });
      s += S.text(x0 + 73, 180, c.note, { anchor: 'middle', size: 10.5, col: MUT, w: 500 });
    });
    return s + S.close();
  }

  /* Half-splitting along a chain of eight stages. */
  function splitFig() {
    let s = S.open(640, 178, 'A chain of eight stages, with a fault in stage 6. Test 1 at the output of stage 4 is good, so the fault is in stages 5 to 8. Test 2 at the output of stage 6 is bad, so it is in stage 5 or 6. Test 3 at the output of stage 5 is good, so stage 6 is faulty: three tests for eight stages.');
    const bx = (i) => 18 + i * 76;
    for (let i = 0; i < 8; i++) {
      const bad = i === 5;
      s += S.rect(bx(i), 64, 50, 36, { r: 5, col: bad ? BAD : 'var(--c-line)', w: bad ? 2 : 1.4 });
      s += S.text(bx(i) + 25, 87, String(i + 1), { anchor: 'middle', size: 13, w: 700, col: bad ? BAD : 'var(--c-ink)' });
      if (i < 7) s += S.arrow(bx(i) + 50, 82, bx(i + 1), 82, { col: 'var(--c-wire)', head: 6 });
    }
    s += S.text(18, 50, 'signal in →', { size: 11, col: MUT, w: 500 });
    const test = (n, after, ok) => {
      const x = bx(after) + 63;
      let t = S.line(x, 100, x, 122 + (n - 1) * 0, { col: ok ? GOOD : BAD, w: 1.6, dash: '3 2' });
      t += '<circle cx="' + x + '" cy="134" r="11" style="fill:' + (ok ? GOOD : BAD) + ';stroke:none"/>';
      t += S.text(x, 138, String(n), { anchor: 'middle', size: 12, w: 700, col: 'var(--c-panel)' });
      t += S.text(x, 162, ok ? 'good' : 'bad', { anchor: 'middle', size: 11, w: 700, col: ok ? GOOD : BAD });
      return t;
    };
    s += test(1, 3, true) + test(2, 5, false) + test(3, 4, true);
    s += S.text(bx(5) + 25, 50, 'fault', { anchor: 'middle', size: 11, w: 700, col: BAD });
    s += S.text(bx(7) + 50, 24, 'tests: 1 → 2 → 3', { anchor: 'end', size: 11, col: MUT, w: 600 });
    return s + S.close();
  }

  /* Timing mode against state mode on a logic analyzer. */
  function analyserFig() {
    let s = S.open(640, 250, 'Four channels on a logic analyzer. In timing mode the analyzer samples every channel at its own fast rate, shown by the tick marks, so it can show where edges fall and catch a narrow glitch on Y. In state mode it samples only on the rising edges of the circuit’s clock, shown by the dots, and lists one word per clock. A dashed line marks the trigger point, where the pattern A = 1, B = 0 first appears.');
    const x0 = 70, x1 = 610, rows = [['CLK', 40], ['A', 80], ['B', 120], ['Y', 160]];
    const hi = 12;
    const per = 60;
    const clk = (x) => (Math.floor((x - x0) / (per / 2)) % 2 === 0 ? 1 : 0);
    const A = (x) => (x > x0 + 2 * per + 8 && x < x0 + 6 * per + 8 ? 1 : 0);
    const B = (x) => (x > x0 + 4 * per + 8 && x < x0 + 8 * per + 8 ? 1 : 0);
    const Y = (x) => (A(x) && !B(x) ? 1 : 0) || (x > x0 + 8 * per + 8 && x < x0 + 8 * per + 14 ? 1 : 0);
    const fns = [clk, A, B, Y];
    rows.forEach(([name, y], i) => {
      s += S.text(x0 - 12, y + 4, name, { anchor: 'end', size: 12, w: 700 });
      let pts = [];
      let prev = null;
      for (let x = x0; x <= x1; x += 1) {
        const v = fns[i](x);
        const yy = y + (v ? -hi : hi);
        if (prev != null && prev !== yy) pts.push([x, prev]);
        pts.push([x, yy]);
        prev = yy;
      }
      s += S.poly(pts, { col: i === 0 ? 'var(--c-trace1)' : i === 3 ? 'var(--c-trace3)' : 'var(--c-trace2)', w: 1.8 });
    });
    // glitch highlight
    const gx = x0 + 8 * per + 11;
    s += '<ellipse cx="' + gx + '" cy="160" rx="13" ry="20" style="fill:none;stroke:' + BAD + ';stroke-width:1.6"/>';
    s += S.text(gx - 18, 192, 'glitch', { anchor: 'end', size: 11, w: 700, col: BAD });
    // trigger
    const tx = x0 + 2 * per + 8;
    s += S.line(tx, 18, tx, 182, { col: ACC, w: 1.4, dash: '5 4' }) + S.text(tx + 4, 14, 'trigger: A = 1, B = 0', { size: 11, w: 700, col: ACC });
    // timing-mode sample ticks
    for (let x = x0; x <= x1; x += 6) s += S.line(x, 204, x, 210, { col: MUT, w: 1 });
    s += S.text(x0 - 12, 211, 'timing', { anchor: 'end', size: 10.5, w: 600, col: MUT });
    // state-mode samples on rising clock edges
    for (let k = 1; k * per + x0 <= x1; k++) s += S.dot(x0 + k * per, 230, { r: 3.6, col: 'var(--c-trace1)' });
    s += S.text(x0 - 12, 234, 'state', { anchor: 'end', size: 10.5, w: 600, col: MUT });
    return s + S.close();
  }

  EL.lesson({
    id: 'digital-troubleshooting',
    subcategory: 'logic-families',
    title: 'Troubleshooting digital circuits',
    summary: 'A systematic way to find faults in logic circuits: check power and clock first, compare with the truth table, and half-split. What faults inside and outside ICs look like, how to read a logic probe, pulser and current tracer, when to use a logic analyzer, and how to test sequential, arithmetic and memory circuits.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Follow a systematic troubleshooting method: observe, check power, ground and clock, compare with the expected behavior, and half-split',
      'Recognize the symptoms of open and shorted pins inside ICs and of open traces, bridges, missing supplies and floating inputs outside them',
      'Interpret the readings of a logic probe, logic pulser and current tracer',
      'Choose between timing and state mode on a logic analyzer and set a useful trigger',
      'Plan tests for counters, adders and memories, including walking-ones and checkerboard RAM tests',
    ],
    references: [
      { book: 'maini', where: 'Chapter 16, sections 16.1 General Troubleshooting Guidelines (16.1.1 Faults Internal to Digital Integrated Circuits, 16.1.2 Faults External to Digital Integrated Circuits), 16.2 Troubleshooting Sequential Logic Circuits, 16.3 Troubleshooting Arithmetic Circuits, 16.4 Troubleshooting Memory Devices, 16.16 Logic Probe and 16.17 Logic Analyser' },
      { book: 'kleitz', where: 'Chapter 3, section 3-6 Introduction to Troubleshooting Techniques, and the Troubleshooting Exercises at the end of later chapters' },
      { book: 'scherz', where: 'Chapter 12, section 12.5.3 Logic Probes and Logic Pulsers; Chapter 7, section 7.2.11 Troubleshooting the Circuits You Build' },
    ],
    tags: ['troubleshooting', 'fault finding', 'logic probe', 'logic pulser', 'current tracer', 'logic analyzer', 'half-splitting', 'stuck-at fault', 'open input', 'solder bridge', 'walking ones', 'checkerboard', 'memory test'],
    blocks: [
      {
        type: 'text',
        md:
          'When a car will not start, a good mechanic does not begin by taking the transmission apart. First: is there fuel, is the battery charged, does the starter turn? Most faults are simple, and checking the simple things first is quick. A doctor works the same way — pulse, temperature, blood pressure — before ordering a scan.\n\n' +
          'Digital circuits reward the same habit. A large share of faults on a board are a missing supply, a missing clock, a floating input, a bad solder joint or a short between traces; only a minority are failed chips. This lesson gives you a **method**, shows what the common faults **look like** on your instruments, and practices it on a bench where the fault is hidden from you.',
      },
      { type: 'text', md: '## A systematic method' },
      {
        type: 'steps',
        title: 'Finding a fault',
        items: [
          { title: 'Observe and define the symptom', md: 'What exactly is wrong, and what still works? Does it fail always, or only when warm, at one input combination, or after a while? Write it down. A good description often points straight at a block of the circuit.' },
          { title: 'Look and feel', md: 'With the power off: chips inserted backward or in the wrong socket, bent pins, solder bridges, cracked traces, burned parts. With the power on, carefully: a chip that is too hot to touch is a strong clue.' },
          { title: 'Check power, ground and clock first', md: 'Measure $V_{CC}$ and ground **at the pins of each chip**, not just at the supply. Check that the clock is present with the right level and frequency, and that reset lines are not stuck active.' },
          { title: 'Compare with the expected behavior', md: 'Apply known inputs and compare each output with the truth table or timing diagram. Note which input combinations fail — the pattern of failures is a fingerprint of the fault.' },
          { title: 'Half-split', md: 'Test in the middle of the suspect signal path. If the signal is good there, the fault is after that point; if it is bad, before. Repeat on the half that is wrong.' },
          { title: 'Repair, then verify', md: 'Fix the fault, then test the whole circuit again under the conditions in which it failed. Note what you found: the same fault often comes back on other boards.' },
        ],
      },
      { type: 'figure', svg: splitFig(), caption: '[[Half-splitting]] along a chain of eight stages. Each test halves the suspect region, so three tests find the faulty stage among eight.' },
      {
        type: 'formula',
        tex: R`m = \lceil \log_2 N \rceil`,
        caption: 'Number of measurements half-splitting needs to locate one faulty stage',
        where: [
          ['N', 'the number of stages (or test points) in the suspect path'],
          ['m', 'the number of measurements, rounded up to a whole number'],
          ['\\lceil\\;\\rceil', 'round up: 9 stages need 4 tests, not 3.17'],
        ],
      },
      {
        type: 'example',
        title: 'Testing stage by stage or half-splitting',
        problem: 'A signal passes through 20 stages of logic and arrives wrong at the end. How many measurements does it take, in the worst case, to find the bad stage by testing from the input onward, and by half-splitting?',
        steps: [
          'Stage by stage: in the worst case the fault is in the last stage, so you test the output of 19 stages (the 20th is already known to be bad): **19** measurements.',
          'Half-splitting: $\\log_2 20 = 4.32$, rounded up gives **5** measurements (20 → 10 → 5 → 3 → 2 → 1 suspects).',
        ],
        answer: '19 measurements stage by stage; 5 by half-splitting.',
      },
      { type: 'keys', calc: 'log(20)/log(2)', title: 'log₂ 20 on the calculator', caption: 'Then round up to the next whole number.' },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A shift-register chain has 40 stages. What is the largest number of measurements half-splitting can need to find a single faulty stage?',
          answer: 6,
          tolerance: 0,
          calc: [{ expr: 'log(40)/log(2)', label: 'log₂ 40' }, { expr: 'Ans', round: 'up', label: 'round up' }],
          explain: '$\\log_2 40 = 5.32$, so 6 measurements: 40 → 20 → 10 → 5 → 3 → 2 → 1. Five would only cover 32 stages.',
        },
      },
      { type: 'text', md: '## Logic probe, pulser and current tracer' },
      {
        type: 'text',
        md:
          'A **[[Logic probe|logic probe]]** clips to the circuit’s own supply and has a tip you touch on a node. It lights one lamp for a valid HIGH, another for a valid LOW and a third that flashes for pulses — even single pulses only nanoseconds wide, which it stretches so you can see them. Crucially, it lights **nothing** for a voltage between the thresholds: a floating TTL input, two outputs fighting, or a node with no driver at all. A meter would show you a number there; the probe tells you directly that the level is not a valid logic level.',
      },
      { type: 'figure', svg: probeFig(), caption: 'What a logic probe shows. The dashed lines are the TTL thresholds 0.8 V and 2.0 V; many probes have a switch to use CMOS thresholds instead.' },
      {
        type: 'compare',
        items: [
          { title: 'Logic pulser', md: 'A **[[Logic pulser|logic pulser]]** forces short pulses into a node, briefly overpowering whatever drives it. Probe the next stage: if the pulses come through, that path works. A node that **will not move** under the pulser is shorted to $V_{CC}$ or ground.' },
          { title: 'Current tracer', md: 'A **[[Current tracer|current tracer]]** senses the magnetic field of current pulses through a trace or pin, without contact. With the pulser driving a shorted node, the tracer lights strongly along the path to the short and goes dark past it — it finds **which** pin or trace on a node takes the current.' },
        ],
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Low-voltage logic only',
        md: 'These techniques are for low-voltage logic boards. Switch off before you remove chips, solder or cut traces. Equipment that plugs into a 120 V AC wall outlet has dangerous voltages in its power supply: leave troubleshooting there to qualified people, and never probe live line-voltage wiring.',
      },
      { type: 'text', md: '## Faults inside ICs' },
      {
        type: 'table',
        caption: 'Internal IC faults and their symptoms (TTL; with CMOS an open input floats unpredictably instead of acting HIGH).',
        head: ['Fault', 'What you see on the node', 'With pulser and tracer'],
        rows: [
          ['Input open inside the chip', 'The node outside follows its driver normally, but the gate acts as if that input were HIGH', 'Pulses on the input pin do not reach the output'],
          ['Output open inside the chip', 'The node has no driver: the inputs it feeds float — the probe shows a bad level (about 1.5 V with TTL loads)', 'Tracer shows no current at the output pin'],
          ['Input or output shorted to ground', 'The whole node is stuck LOW, whatever drives it ([[Stuck-at fault|stuck-at-0]])', 'The pulser cannot move it; the tracer leads to the shorted pin'],
          ['Input or output shorted to $V_{CC}$', 'The whole node is stuck HIGH (stuck-at-1)', 'As above'],
          ['Short between two pins', 'Correct when the two signals agree, a bad level (a fight) when they differ', 'Tracer follows the current between the two pins'],
        ],
      },
      {
        type: 'text',
        md:
          'Two points are easy to miss. First, a **short on a node affects every pin on it**: when an input of U4 is shorted to ground, the output of U3 that drives it reads LOW too, and U3 looks guilty. Only the tracer (or lifting pins one at a time) tells the two apart. Second, an **open input does not show on the node at all** — the signal is there on the pin; it just never gets into the chip. You find it by noticing that the output ignores that input.',
      },
      { type: 'text', md: '## Faults outside ICs' },
      {
        type: 'text',
        md:
          'Most faults on a new board are outside the chips:\n\n' +
          '* **Open traces, cracked solder joints, broken wires** — the signal is good at the source pin and missing at the far end; the far inputs float.\n' +
          '* **Shorts between traces**, often solder bridges between neighboring pins — two signals fight whenever they differ.\n' +
          '* **Missing supply or ground** on one chip — every gate on it misbehaves; inputs may even back-feed a little voltage onto the supply pin.\n' +
          '* **[[Floating input|Floating inputs]]** — unused inputs left open, or a pull-up forgotten on an open-collector line.\n' +
          '* **Poor [[Decoupling capacitor|decoupling]]** — random, timing-dependent errors that change when you touch the board or move the probe.\n' +
          '* **[[Bus contention]]** — two tri-state drivers enabled together: hot chips and bad levels on the bus (see [Gate outputs and interfacing](#lesson-gate-outputs-interfacing)).\n' +
          '* **Too slow or too heavily loaded signals** — fan-out exceeded, long lines, clock edges too slow.',
      },
      {
        type: 'sim',
        id: 'logic-fault-bench',
        params: {},
        caption: 'A 2-to-1 multiplexer built from a 74LS00 (U1) and a 74LS04 (U2) has one hidden fault. Set A, B and S and compare F with the truth table, then use the probe, pulser and tracer on the pads. When you know the fault, name it and press Check. “New fault” hides another one.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A node joining the output of gate U5 to inputs of U6 and U7 stays LOW whatever U5’s inputs are. The logic pulser on the node cannot make it pulse. With the pulser still on the node, the current tracer is bright at U6’s input pin and dark at U5’s output pin and at U7. What is the most likely fault?',
          choices: [
            'U6’s input is shorted to ground inside U6',
            'U5’s output is shorted to ground inside U5',
            'U5’s output is open inside U5',
            'The trace to U7 is open',
          ],
          answer: 0,
          explain: 'A node the pulser cannot move is shorted to a rail. The pulse current flows to where the short is — here into U6’s input pin — so U6 must be replaced, even though U5’s output looked faulty.',
        },
      },
      { type: 'text', md: '## The logic analyzer' },
      {
        type: 'text',
        md:
          'A logic probe looks at one node at a time and cannot show *when* things happen. A **[[Logic analyzer|logic analyzer]]** records 8 to hundreds of channels at once into memory and displays them afterward. It has two ways of sampling:\n\n' +
          '* **Timing mode** (asynchronous): it samples every channel on its own fast internal clock and draws timing diagrams. Use it to see the order of edges, delays, missing pulses and glitches. Sample at least four times faster than the fastest signal — better ten — or narrow pulses fall between samples. Many analyzers have a **glitch-capture** mode that marks any extra transition between two samples.\n' +
          '* **State mode** (synchronous): it samples on the edges of a clock taken *from the circuit under test* and lists one word per clock, like a table of what the circuit saw. Use it to follow a counter, a state machine or the data on a processor bus.\n\n' +
          'Because memory is limited, the **trigger** decides what is recorded: a word on several channels, an edge, a sequence of events, or a glitch. The analyzer can also keep data from *before* the trigger, so you can see what led up to a fault. It shows only logic levels, though: for slow edges, ringing or a bad level, use an oscilloscope (see [Using the oscilloscope](#lesson-oscilloscope)).',
      },
      { type: 'figure', svg: analyserFig(), caption: 'Timing mode samples continuously (ticks) and can catch the short glitch on Y; state mode samples only on the circuit’s rising clock edges (dots) and would miss it. The dashed line is the trigger.' },
      { type: 'text', md: '## Sequential, arithmetic and memory circuits' },
      {
        type: 'text',
        md:
          '**Sequential circuits** add the clock and memory to everything above. Check the clock *at each flip-flop* — level, frequency and clean edges — and check that asynchronous clear and preset inputs are inactive. Then step through the sequence (single-step the clock, or use a state-mode analyzer) and compare with the [state diagram](#lesson-state-machines). The pattern of wrong states tells you which bit is at fault. Faults that come and go with temperature or supply voltage often point to timing: setup and hold violations, clock skew or a slow edge (see [Sequential timing](#lesson-sequential-timing)).\n\n' +
          '**Arithmetic circuits** are tested with patterns chosen to exercise each part: all zeros, all ones, a single 1 walked through every bit of each operand, and sums that make a carry ripple the whole length (0111 + 0001). A wrong bit that appears only when a carry ripples points at the carry path of that stage.',
      },
      {
        type: 'example',
        title: 'A counter that skips',
        problem: 'A synchronous 4-bit counter drives four LEDs. They show 0, 1, 2, 3, 0, 1, 2, 3, 8, 9, 10, 11, 8, 9, 10, 11, then 0 again. What does this tell you, and what do you measure next?',
        steps: [
          'The pattern is the correct count with the weight-4 bit ($Q_2$) always 0: 4–7 appear as 0–3 and 12–15 as 8–11.',
          'The counter still reaches 8 after 7, and the counter’s own logic needs $Q_2$ to get there, so the count inside the chip is right. The fault is between the chip’s internal $Q_2$ and the LED.',
          'Probe the $Q_2$ pin: if it pulses (at one eighth of the clock rate), the fault is after it — the LED, its resistor or the trace. If it is a steady LOW, the output stage or something on that node is shorted to ground; use the pulser and tracer to find which.',
        ],
        answer: 'Bit $Q_2$ never reaches the display; probe the $Q_2$ pin to tell a chip fault from a display-path fault.',
      },
      {
        type: 'text',
        md:
          '**Memories** have too many cells to check one by one, so test programs write patterns and read them back:\n\n' +
          '* **Walking ones** — write a word with a single 1 and move it through every bit position (and the same with a single 0). A data line stuck at 0 or 1, or two data lines shorted, shows up at once.\n' +
          '* **Checkerboard** — fill the memory with alternating 0s and 1s (01010101 then 10101010 in neighboring cells) and read it back; then the inverse. Shorts between neighboring cells or lines show up as a broken pattern.\n' +
          '* **Address test** — write a different value to every address, then read them all. If two addresses return the same value, an address line is stuck or open: the two addresses differ only in that line, so they reach the same cell.\n' +
          '* **ROMs** are checked by reading every location and comparing a checksum (or the whole contents) with the known-good data.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A test program writes 0x11 to address 0x0000 and then 0x22 to address 0x0040 of a RAM. Reading address 0x0000 gives back 0x22. Which line is most likely faulty?',
          choices: ['Address line A6', 'Address line A4', 'Data line D1', 'Data line D5'],
          answer: 0,
          explain: '0x0000 and 0x0040 differ only in bit 6 (0x40 = 0100 0000). If A6 is stuck LOW (or open), both addresses select the same cell, so the second write overwrites the first. The data itself came back intact, so the data lines are not the problem.',
        },
      },
      {
        type: 'reveal',
        title: 'Why “check power first” is not a cliché',
        md: 'An unpowered chip is still connected to signals from its powered neighbors. Current flows from their HIGH outputs into its inputs and on through the protection structures to its supply pin, which can then sit at a volt or two. The chip may half-work, its outputs may sit at odd levels, and it can be damaged. Every symptom looks like a logic fault — until you measure $V_{CC}$ on the chip’s own pin.',
      },
      {
        type: 'keypoints',
        items: [
          'Work systematically: define the symptom, look for obvious damage, check power, ground and clock at the chip pins, compare with the truth table or timing diagram, then half-split.',
          'Half-splitting needs only $\\lceil \\log_2 N \\rceil$ measurements to find one bad stage among $N$.',
          'A logic probe shows valid HIGH, valid LOW and pulses — and no lamp for a bad level or an open node. A pulser injects pulses; a current tracer follows the current to a short.',
          'A node stuck at a level that the pulser cannot move is shorted to a rail; the short may be in the driver or in any input on that node.',
          'An open output leaves its inputs floating (bad level); an open input leaves the node normal but the gate ignores that input (a TTL input acts HIGH).',
          'Timing mode on a logic analyzer samples on its own fast clock and catches glitches; state mode samples on the circuit’s clock and lists words. The trigger chooses what is recorded.',
          'Test memories with walking ones, checkerboard and address patterns; two addresses that return the same data point to the address line in which they differ.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'A board that worked yesterday is completely dead today: no output changes at all. What should you check first?',
        choices: ['The supply voltage at the chips’ $V_{CC}$ and ground pins, and the clock', 'Replace the most complex chip', 'The truth table of each gate', 'The logic analyzer’s trigger settings'],
        answer: 0,
        explain: 'When nothing works, the cause is almost always something everything shares: power, ground, clock or reset. Check those at the chip pins before anything else.',
      },
      {
        type: 'tf',
        q: 'A logic probe that lights neither its HIGH nor its LOW lamp on a TTL node shows that the node is at a voltage between the valid levels or not connected to any output.',
        answer: true,
        explain: 'True. The probe lights a level lamp only for a valid HIGH or LOW. Between the thresholds — a floating input, an open output, two outputs fighting — it lights nothing.',
      },
      {
        type: 'numeric',
        q: 'A signal path has 100 test points. How many measurements does half-splitting need in the worst case to locate one faulty stage?',
        answer: 7,
        tolerance: 0,
        calc: [{ expr: 'log(100)/log(2)', label: 'log₂ 100' }, { expr: 'Ans', round: 'up', label: 'round up' }],
        explain: '$\\log_2 100 = 6.64$, rounded up to 7. Six measurements cover only 64 points.',
      },
      {
        type: 'multi',
        q: 'Which of these would make a logic probe show a bad level (no lamp) on a TTL node? (Select all that apply.)',
        choices: ['The output driving the node is open inside its chip', 'Two outputs on the node fight, one HIGH and one LOW', 'The node is shorted to ground', 'A trace break separates the node from its driver', 'The node carries a 1 kHz square wave'],
        answer: [0, 1, 3],
        explain: 'An open output or a broken trace leaves TTL inputs floating at about 1.5 V, and two fighting outputs settle between the levels: no lamp. A short to ground gives a valid LOW; a square wave gives PULSE.',
      },
      {
        type: 'order',
        q: 'Put these troubleshooting steps in a sensible order.',
        items: ['Define the symptom and what still works', 'Inspect for damage, bridges and wrongly installed chips', 'Check power, ground and clock at the chip pins', 'Compare outputs with the truth table or timing diagram', 'Half-split to locate the faulty stage', 'Repair and re-test the whole circuit'],
        explain: 'Start with the cheapest, most likely causes and narrow down; finish by checking that the repair really cured the original symptom.',
      },
      {
        type: 'match',
        q: 'Match each tool with the job it does best.',
        pairs: [
          ['Logic probe', 'Shows whether one node is HIGH, LOW, pulsing or at a bad level'],
          ['Logic pulser', 'Injects pulses into a node to test the path that follows it'],
          ['Current tracer', 'Follows the current along a shorted node to the pin that takes it'],
          ['Logic analyzer', 'Records many channels at once around a trigger event'],
        ],
        explain: 'Probe and pulser work together on one node; the tracer finds where a short is; the analyzer shows timing and sequences across many signals.',
      },
      {
        type: 'mcq',
        q: 'You need to see a 15 ns glitch on a control line that sometimes resets a counter. Which logic-analyzer setting is right?',
        choices: ['Timing mode with a fast sample rate (or glitch capture), triggered on the glitch or the reset', 'State mode clocked by the counter’s clock', 'State mode clocked by the glitch', 'Any mode: every sample shows every edge'],
        answer: 0,
        explain: 'State mode samples only once per circuit clock and would miss a short glitch between clock edges. Timing mode sampling much faster than 15 ns — or a glitch-capture mode — records it, and triggering on it shows what happened just before.',
      },
      {
        type: 'mcq',
        q: 'A NAND gate’s output stays LOW. Its input pin 1 shows PULSE on the probe and pin 2 shows a steady HIGH. When the pulser drives the output pin, the probe on the next stage shows PULSE. What is the most likely fault?',
        choices: ['Input pin 1 is open inside the chip', 'The output is shorted to ground', 'The output is open inside the chip', 'The gate has no supply'],
        answer: 0,
        explain: 'The output can be pulsed, so it is not shorted; the next stage follows it, so the path is fine. The gate behaves as if pin 1 were stuck HIGH, which with pin 2 HIGH holds the NAND output LOW — the classic sign of a TTL input open inside the chip.',
      },
      { type: 'gen', exercise: 'probe-fault-diagnosis' },
      { type: 'gen', exercise: 'half-split-steps' },
    ],
  });
})();
