/* Labs for logic families, gate outputs and troubleshooting (Stage 8). */
(function () {
  'use strict';
  const EL = window.EL;

  /* ------------------------------------------------------------ pull-up sizing */
  const offAll = { d1: false, d2: false, d3: false };
  EL.lab({
    id: 'pullup-sizing-lab',
    subcategory: 'logic-families',
    lesson: 'gate-outputs-interfacing',
    title: 'Sizing the pull-up on an open-collector line',
    level: 'intermediate',
    minutes: 30,
    intro:
      'Three 74LS01 open-collector gates share an interrupt line with four 74LS inputs. You will work out the window of allowed pull-up values from the datasheet, then check each limit on the bench: too small and one output cannot pull the line LOW enough; too large and the line rises too slowly. Finally the line gets longer and the window closes in.',
    objectives: [
      'Calculate the smallest pull-up from $I_{OL}$, $V_{OL}$ and the inputs’ $I_{IL}$',
      'Calculate the largest pull-up from the HIGH-level budget and from the rise time',
      'Measure the sink current, LOW level and rise time for several resistor values',
      'Show that the rise time is proportional to $R_P$',
      'Choose a standard resistor value that meets all three conditions',
    ],
    equipment: ['Open-collector line: three 74LS01 outputs, 1–20 74LS inputs, adjustable line capacitance', 'Pull-up resistor from the E12 series, 100 Ω to 100 kΩ', 'Scope view of the rising edge and a pull-up window chart'],
    sim: { id: 'open-drain-bus', params: { tech: 'ttl', R: 10000, n: 4, C: 100, trMax: 1, d1: false, d2: false, d3: false } },
    steps: [
      {
        title: 'Set up the line',
        md: 'Choose **TTL** (74LS01 outputs, 74LS inputs), **4 inputs** on the line, **100 pF** of line capacitance and an allowed rise time of **1 µs**. Leave all three outputs off for now. The data: $V_{OL}$ = 0.5 V at $I_{OL}$ = 8 mA, off-state leakage 100 µA per output, and $I_{IL}$ = 0.4 mA, $I_{IH}$ = 20 µA, $V_{IH}$ = 2.0 V per input.',
        check: { all: [{ key: 'tech', op: 'eq', value: 'ttl' }, { key: 'n', op: 'eq', value: 4 }, { key: 'C', op: 'eq', value: 100 }, { key: 'trMax', op: 'eq', value: 1 }] },
        apply: { tech: 'ttl', n: 4, C: 100, trMax: 1 },
        hint: 'The technology, inputs, capacitance and rise-time controls are under the drawing.',
      },
      {
        title: 'The lower limit on paper',
        md: 'In the worst case **one** output pulls the line LOW by itself. It must sink the pull-up current plus the current that flows out of all four inputs, and stay at or below 0.5 V — which the datasheet guarantees only up to 8 mA.',
        question: {
          type: 'numeric',
          q: 'What is the smallest pull-up resistor, $R_{min} = (V_{CC} - V_{OL}) / (I_{OL} - N I_{IL})$?',
          answer: 703.1,
          unit: 'Ω',
          tolerance: 0.01,
          calc: '(5-0.5)/(8e-3-4*0.4e-3)',
          explain: '$R_{min} = (5 - 0.5)\\text{ V} / (8 - 4 \\times 0.4)\\text{ mA} = 4.5\\text{ V} / 6.4\\text{ mA} = 703\\text{ Ω}$.',
        },
      },
      {
        title: 'Too small: 680 Ω',
        md: 'Set $R_P$ to **680 Ω**, just below the limit, and turn on **U1 only**. Read the current U1 has to sink and the LOW level of the line.',
        check: { all: [{ key: 'R', op: 'eq', value: 680 }, { key: 'd1', op: 'truthy' }, { key: 'on', op: 'eq', value: 1 }] },
        apply: { R: 680, d1: true, d2: false, d3: false },
        hint: 'Click U1’s transistor to turn it on; U2 and U3 must be off.',
        record: [
          { key: 'I680', label: 'Sink current at 680 Ω', unit: 'mA', expect: 'Isink', tolerance: 0.03 },
          { key: 'V680', label: 'LOW level at 680 Ω', unit: 'V', expect: 'VOL', tolerance: 0.05 },
        ],
      },
      {
        title: 'Just inside: 1 kΩ',
        md: 'Keep U1 on and change $R_P$ to **1 kΩ**.',
        check: { all: [{ key: 'R', op: 'eq', value: 1000 }, { key: 'on', op: 'eq', value: 1 }] },
        apply: { R: 1000, d1: true, d2: false, d3: false },
        record: [
          { key: 'I1k', label: 'Sink current at 1 kΩ', unit: 'mA', expect: 'Isink', tolerance: 0.03 },
          { key: 'V1k', label: 'LOW level at 1 kΩ', unit: 'V', expect: 'VOL', tolerance: 0.05 },
        ],
        question: {
          type: 'mcq',
          q: 'At 680 Ω the sink current is just over 8 mA and the LOW level just over 0.5 V. Why is that a problem, when the receivers’ $V_{IL}$ is 0.8 V?',
          choices: [
            'Beyond $I_{OL}$ the datasheet guarantees nothing: a worst-case part, a hot chip or ground noise could take the line past 0.8 V, and the LOW-state noise margin is already eaten into',
            'It is not a problem: 0.5 V is below 0.8 V',
            'The pull-up resistor would overheat',
            'The line would then be HIGH',
          ],
          answer: 0,
          explain: 'Datasheet limits are guarantees only within the stated conditions. Above 8 mA, $V_{OL}$ can rise further on a worst-case part, and every millivolt above 0.5 V comes off the 0.3 V LOW-state noise margin (0.8 V − 0.5 V) that designers rely on.',
        },
      },
      {
        title: 'The upper limits on paper',
        md: 'Now all outputs are off. The resistor must supply the leakage of the three off outputs **and** the $I_{IH}$ of the four inputs while keeping the line at least 0.4 V above $V_{IH}$, i.e. at 2.4 V or more. It must also charge 100 pF within 1 µs.',
        question: {
          type: 'numeric',
          q: 'What is the largest pull-up allowed by the **rise time**, $R_{max} = t_r / (2.2\\,C)$?',
          answer: 4.545,
          unit: 'kΩ',
          tolerance: 0.01,
          calc: '1e-6/(2.2*100e-12)',
          explain: '$R_{max} = 1\\text{ µs} / (2.2 \\times 100\\text{ pF}) = 4.55\\text{ kΩ}$. The DC limit, $(5 - 2.4) / (3 \\times 100 + 4 \\times 20)\\text{ µA} = 6.84\\text{ kΩ}$, is looser, so the rise time decides.',
        },
      },
      {
        title: 'Rise time at 2.2 kΩ',
        md: 'Turn **all outputs off** and set $R_P$ = **2.2 kΩ**. The scope shows the rising edge after the last output lets go. Record the resistor (in kΩ) and the 10–90 % rise time.',
        check: { all: [{ key: 'R', op: 'eq', value: 2200 }, { key: 'on', op: 'eq', value: 0 }] },
        apply: Object.assign({ R: 2200 }, offAll),
        record: [
          { key: 'Ra', label: '$R_P$', unit: 'kΩ', expect: 'R/1000', tolerance: 0.001 },
          { key: 'ta', label: 'Rise time', unit: 'µs', expect: 'tr', tolerance: 0.03 },
        ],
      },
      {
        title: 'Rise time at 3.9 kΩ',
        md: 'Set $R_P$ = **3.9 kΩ** with all outputs off.',
        check: { all: [{ key: 'R', op: 'eq', value: 3900 }, { key: 'on', op: 'eq', value: 0 }] },
        apply: Object.assign({ R: 3900 }, offAll),
        record: [
          { key: 'Rb', label: '$R_P$', unit: 'kΩ', expect: 'R/1000', tolerance: 0.001 },
          { key: 'tb', label: 'Rise time', unit: 'µs', expect: 'tr', tolerance: 0.03 },
        ],
      },
      {
        title: 'Too large: 4.7 kΩ',
        md: 'Set $R_P$ = **4.7 kΩ**, the next E12 value above the limit. Watch the rise-time check on the right.',
        check: { all: [{ key: 'R', op: 'eq', value: 4700 }, { key: 'on', op: 'eq', value: 0 }] },
        apply: Object.assign({ R: 4700 }, offAll),
        record: [
          { key: 'Rc', label: '$R_P$', unit: 'kΩ', expect: 'R/1000', tolerance: 0.001 },
          { key: 'tc', label: 'Rise time', unit: 'µs', expect: 'tr', tolerance: 0.03 },
        ],
      },
      {
        title: 'Rise time against resistance',
        md: 'Plot your three rise times against $R_P$. An RC edge has $t_r = 2.2\\,R_P\\,C$, so the points should lie on a straight line through the origin.',
        plot: { x: ['Ra', 'Rb', 'Rc'], y: ['ta', 'tb', 'tc'], xLabel: 'R_P (kΩ)', yLabel: 't_r (µs)' },
        question: {
          type: 'numeric',
          q: 'What slope (rise time per kΩ) should the line have with 100 pF?',
          answer: 0.22,
          unit: 'µs',
          tolerance: 0.02,
          calc: '2.2*1000*100e-12',
          explain: '$t_r / R_P = 2.2\\,C = 2.2 \\times 100\\text{ pF} = 220\\text{ ns}$ per kΩ, i.e. **0.22 µs per kΩ** — so 4.55 kΩ gives exactly 1 µs.',
        },
      },
      {
        title: 'A longer line',
        md: 'The line is extended to another board and now has **300 pF**. Set $C$ = 300 pF and find the largest E12 value of $R_P$ that still passes all three checks (all outputs off).',
        check: { all: [{ key: 'C', op: 'eq', value: 300 }, { key: 'ok', op: 'truthy' }, { key: 'R', op: 'gte', value: 1500 }] },
        apply: Object.assign({ C: 300, R: 1500 }, offAll),
        hint: 'The new rise-time limit is 1 µs / (2.2 × 300 pF) ≈ 1.5 kΩ.',
        record: [
          { key: 'R300', label: 'Largest working $R_P$', unit: 'kΩ', expect: 'R/1000', tolerance: 0.001 },
          { key: 't300', label: 'Rise time', unit: 'µs', expect: 'tr', tolerance: 0.03 },
        ],
      },
      {
        title: 'Check the wired-AND still works',
        md: 'With $R_P$ = 1.5 kΩ, turn on **U2 alone**, then **U1 and U3 together**. The line is LOW in both cases: any output can pull it down.',
        check: { all: [{ key: 'line', op: 'eq', value: 0 }, { key: 'on', op: 'gte', value: 1 }] },
        apply: { d1: true, d2: false, d3: true },
        question: {
          type: 'mcq',
          q: 'The window is now 703 Ω to 1.5 kΩ. What happens if the line grows to 800 pF?',
          choices: [
            'The rise-time limit (about 570 Ω) falls below $R_{min}$: no resistor works, and you need fewer inputs, a slower specification, an active pull-up or a buffer',
            'Any value between 703 Ω and 1.5 kΩ still works',
            'A larger resistor fixes it',
            'The leakage limit takes over',
          ],
          answer: 0,
          explain: '$1\\text{ µs} / (2.2 \\times 800\\text{ pF}) = 568\\text{ Ω}$, below the 703 Ω that one output can pull down. The window has closed: split the line, buffer it, relax the rise time, or use an active pull-up (as I²C’s fast modes allow).',
        },
      },
    ],
    conclusion:
      'One open-collector output must sink the pull-up current plus the inputs’ $I_{IL}$, which set $R_{min}$ = 703 Ω; leakage and $I_{IH}$ allowed up to 6.84 kΩ, but the 1 µs rise time on 100 pF limited $R_P$ to 4.55 kΩ, and your measurements showed $t_r$ rising in proportion to $R_P$ at 0.22 µs per kΩ. Tripling the capacitance cut the upper limit to 1.5 kΩ. Long or heavily loaded open-drain lines run out of room quickly — which is why fast buses use push-pull or tri-state outputs, and I²C limits its bus capacitance.',
  });

  /* ------------------------------------------------------------ troubleshooting with probe, pulser and tracer */
  EL.lab({
    id: 'logic-probe-fault-lab',
    subcategory: 'logic-families',
    lesson: 'digital-troubleshooting',
    title: 'Finding a stuck node with probe, pulser and tracer',
    level: 'intermediate',
    minutes: 25,
    intro:
      'A 2-to-1 multiplexer on a small board gives the wrong output. It is built from a 74LS00 quad NAND (U1) and a 74LS04 inverter (U2): $F = S\\,?\\,B : A$. You will follow the method from the lesson — power first, then the truth table, then the probe, the pulser and the current tracer — until you can name the faulty pin.',
    objectives: [
      'Check the supply at the chip pins before anything else',
      'Use truth-table tests to find which input combinations fail',
      'Recognize a node stuck LOW with the logic probe and confirm it with the pulser',
      'Use the current tracer to find which pin on a shorted node takes the current',
      'Name the fault and record the evidence in a table',
    ],
    equipment: ['Multiplexer board: U1 74LS00 (gates a, b, c), U2 74LS04, switches A, B and S', 'Logic probe with HIGH, LOW and PULSE lamps and a voltage readout', 'Logic pulser and current tracer'],
    sim: { id: 'logic-fault-bench', params: { fault: 'u1-9-gnd', A: 0, B: 0, S: 0 } },
    steps: [
      {
        title: 'Power first: U1',
        md: 'Choose the **probe** and touch it on **U1 pin 14** ($V_{CC}$). Record the voltage.',
        check: { key: 'probe', op: 'eq', value: 'U1-14' },
        apply: { tool: 'probe', probe: 'U1-14' },
        hint: 'Pick “Logic probe” in the tool buttons, then click the pad labeled U1·14 in the “Supply pins” block.',
        record: [{ key: 'vcc1', label: 'U1 pin 14', unit: 'V', expect: 'probeV', tolerance: 0.02 }],
      },
      {
        title: 'Power first: U2',
        md: 'Now probe **U2 pin 14**.',
        check: { key: 'probe', op: 'eq', value: 'U2-14' },
        apply: { tool: 'probe', probe: 'U2-14' },
        record: [{ key: 'vcc2', label: 'U2 pin 14', unit: 'V', expect: 'probeV', tolerance: 0.02 }],
      },
      {
        title: 'Truth table: S = 0, A = 1',
        md: 'With **S = 0** the multiplexer should copy **A**. Set S = 0, B = 0 and **A = 1**, and read F.',
        check: { all: [{ key: 'S', op: 'eq', value: 0 }, { key: 'B', op: 'eq', value: 0 }, { key: 'A', op: 'eq', value: 1 }] },
        apply: { S: 0, B: 0, A: 1 },
        record: [{ key: 'F1', label: 'F with S = 0, A = 1', unit: '', expect: 'F', tolerance: 0, tolAbs: 0.01 }],
      },
      {
        title: 'Truth table: S = 0, A = 0',
        md: 'Now set **A = 0** and read F again.',
        check: { all: [{ key: 'S', op: 'eq', value: 0 }, { key: 'A', op: 'eq', value: 0 }] },
        apply: { S: 0, B: 0, A: 0 },
        record: [{ key: 'F0', label: 'F with S = 0, A = 0', unit: '', expect: 'F', tolerance: 0, tolAbs: 0.01 }],
        question: {
          type: 'mcq',
          q: 'What do the two tests show?',
          choices: ['With S = 0, F stays 1 instead of following A', 'F follows A correctly', 'F is stuck at 0', 'The multiplexer is selecting B'],
          answer: 0,
          explain: 'F should be 1 then 0; it is 1 both times. Somewhere on the A path (gate a, the node P, or gate c) a signal is stuck. With S = 0 gate b’s output Q is HIGH, so F = NOT P: F stuck at 1 means P is stuck LOW.',
        },
      },
      {
        title: 'Probe node P',
        md: 'Keep A = 0 and S = 0. Gate a computes $P = \\overline{A \\cdot \\overline{S}}$, which should now be **HIGH**. Probe **U1 pin 3**.',
        check: { all: [{ key: 'probe', op: 'eq', value: 'U1-3' }, { key: 'A', op: 'eq', value: 0 }, { key: 'S', op: 'eq', value: 0 }] },
        apply: { tool: 'probe', probe: 'U1-3', A: 0, S: 0 },
        record: [{ key: 'vP', label: 'U1 pin 3 (P)', unit: 'V', expect: 'probeV', tolerance: 0.02, tolAbs: 0.05 }],
      },
      {
        title: 'Probe node Q for comparison',
        md: 'Probe **U1 pin 6** (node Q, gate b’s output), which should be HIGH with S = 0.',
        check: { key: 'probe', op: 'eq', value: 'U1-6' },
        apply: { tool: 'probe', probe: 'U1-6' },
        record: [{ key: 'vQ', label: 'U1 pin 6 (Q)', unit: 'V', expect: 'probeV', tolerance: 0.02, tolAbs: 0.05 }],
      },
      {
        title: 'Try to move P with the pulser',
        md: 'Choose the **pulser** and put it on **U1 pin 3**, then put the probe on **U1 pin 9**, the other end of node P. A healthy node would flash PULSE.',
        check: { all: [{ key: 'pulser', op: 'eq', value: 'U1-3' }, { key: 'probe', op: 'eq', value: 'U1-9' }] },
        apply: [{ tool: 'pulser', pulser: 'U1-3' }, { probe: 'U1-9' }],
        hint: 'Select the pulser and click U1 pin 3; then select the probe and click U1 pin 9.',
        record: [{ key: 'vP9', label: 'U1 pin 9 with the pulser on', unit: 'V', expect: 'probeV', tolerance: 0.02, tolAbs: 0.05 }],
        question: {
          type: 'mcq',
          q: 'P reads 0 V and the pulser cannot make it pulse. What does that tell you?',
          choices: [
            'Node P is shorted to ground — at U1 pin 3, at U1 pin 9 or on the trace between',
            'U1 pin 3 is open inside the chip',
            'The pulser is broken',
            'Gate c is faulty, because F is wrong',
          ],
          answer: 0,
          explain: 'An open output would leave P floating at a bad level, not at 0 V. A node that even the pulser cannot lift is tied to ground. But the short could be in **any** pin on the node: the driver (pin 3) or the input that it feeds (pin 9).',
        },
      },
      {
        title: 'Trace the current: pin 3',
        md: 'Keep the pulser on U1 pin 3. Choose the **current tracer** and hold it on **U1 pin 3**. The tracer shows how strongly the pulse current flows there. Record it as a number: 0 = no pulses, 1 = weak pulses, 2 = strong pulses.',
        check: { all: [{ key: 'tracer', op: 'eq', value: 'U1-3' }, { key: 'pulser', op: 'eq', value: 'U1-3' }] },
        apply: { tool: 'tracer', pulser: 'U1-3', tracer: 'U1-3' },
        record: [{ key: 'tr3', label: 'Tracer at U1 pin 3', unit: '', expect: 'tracerN', tolerance: 0, tolAbs: 0.01 }],
      },
      {
        title: 'Trace the current: pin 9',
        md: 'Move the tracer to **U1 pin 9**.',
        check: { all: [{ key: 'tracer', op: 'eq', value: 'U1-9' }, { key: 'pulser', op: 'eq', value: 'U1-3' }] },
        apply: { tool: 'tracer', pulser: 'U1-3', tracer: 'U1-9' },
        record: [{ key: 'tr9', label: 'Tracer at U1 pin 9', unit: '', expect: 'tracerN', tolerance: 0, tolAbs: 0.01 }],
      },
      {
        title: 'Name the fault',
        md: 'The pulse current goes into the pin that is shorted. Choose your diagnosis in the menu and press **Check**.',
        check: { key: 'correct', op: 'truthy' },
        apply: { answer: 'u1-9-gnd', check: true },
        hint: 'The tracer was strong at one pin only.',
      },
      {
        title: 'The evidence',
        md: 'Your readings:',
        table: {
          rows: [
            ['U1 pin 14', 'vcc1', 'V'], ['U2 pin 14', 'vcc2', 'V'], ['F, S = 0, A = 1', 'F1', ''], ['F, S = 0, A = 0', 'F0', ''],
            ['P at U1 pin 3', 'vP', 'V'], ['Q at U1 pin 6', 'vQ', 'V'], ['P at pin 9, pulsed', 'vP9', 'V'], ['Tracer, pin 3', 'tr3', ''], ['Tracer, pin 9', 'tr9', ''],
          ],
        },
        question: {
          type: 'mcq',
          q: 'Suppose instead that the tracer had been strong at U1 pin 3 and dark at pin 9. What would the fault have been?',
          choices: ['U1 pin 3 (gate a’s output) shorted to ground inside the chip', 'U1 pin 9 shorted to ground inside the chip', 'U1 pin 3 open inside the chip', 'An open trace between pin 3 and pin 9'],
          answer: 0,
          explain: 'The pulser drives current into whatever holds the node down. Strong at pin 3 and nothing at pin 9 would mean the short is in gate a’s output stage. The probe readings alone could never tell these two apart.',
        },
      },
    ],
    conclusion:
      'Power was fine (5.0 V at both chips), so you moved on to the truth table: with S = 0 the output stuck at 1 instead of following A. The probe found node P at 0 V when it should have been HIGH, and the pulser could not move it, which proved a short to ground somewhere on the node. The current tracer then showed the pulse current entering **U1 pin 9** — an input of gate c — not the output of gate a that looked guilty. On a real board you would replace U1; the same method (power, truth table, probe, pulser, tracer) works on any logic circuit. Press “New fault” in the bench to practice on the other hidden faults.',
  });
})();
