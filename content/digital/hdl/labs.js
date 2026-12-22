/* Digital → HDL & FPGA design — guided labs: inferred latches (code-to-hardware), blocking against
 * non-blocking assignments (blocking-nonblocking), and std_logic resolution on a real wire
 * (std-logic-resolution). */
(function () {
  'use strict';
  const eq = (key, value) => ({ key, op: 'eq', value });
  const all = (...c) => ({ all: c });

  /* ------------------------------------------------------------------ inferred latches */
  EL.lab({
    id: 'latch-inference-lab',
    subcategory: 'hdl-fpga',
    lesson: 'hdl-intro',
    title: 'Hunting inferred latches',
    level: 'intermediate',
    minutes: 20,
    intro:
      'Combinational code must give every output a value on every path. When it does not, synthesis has to make the output remember — and builds a latch you never asked for. In this lab you make latches appear, watch them hold a value, remove them, and compare them with a flip-flop that is *meant* to hold. Use the VHDL or Verilog tab of the bench, whichever you prefer.',
    objectives: [
      'Recognize the code patterns that infer a latch: if without else, case without default',
      'See a latch hold its value while its enable is off',
      'Remove a latch with an else branch, a default branch or a default assignment',
      'Tell an inferred latch from an intended flip-flop',
    ],
    equipment: ['The code-to-hardware bench (VHDL or Verilog)'],
    sim: { id: 'code-to-hardware', params: { snippet: 'if' } },
    steps: [
      {
        title: 'An if without an else',
        md: 'Choose the snippet **“if without else”** and make sure *Add the missing else / default* is **off**. Read the code: what should q be when en = 0?',
        check: all(eq('snippet', 'if'), eq('fixed', false)),
        apply: { snippet: 'if', fixed: false },
        hint: 'Use the Snippet list and the toggle under it.',
      },
      {
        title: 'Open the latch',
        md: 'Set **en = 1** and **d = 1** (click the input pads or use the buttons). The latch is transparent: q follows d. Record q.',
        check: all(eq('snippet', 'if'), eq('fixed', false), eq('en', 1), eq('d', 1), eq('q', 1)),
        apply: [{ en: 1 }, { d: 1 }],
        record: [{ key: 'qOpen', label: 'q with en = 1, d = 1', unit: '', expect: (s) => s.q, tolerance: 0, tolAbs: 0.01 }],
      },
      {
        title: 'Close it, then change d',
        md: 'Now set **en = 0** first, and only then change **d to 0**. Watch q. Record it.',
        check: all(eq('snippet', 'if'), eq('fixed', false), eq('en', 0), eq('d', 0), eq('holding', true)),
        apply: [{ en: 1, d: 1 }, { en: 0 }, { d: 0 }],
        record: [{ key: 'qHeld', label: 'q with en = 0 after d fell to 0', unit: '', expect: (s) => s.q, tolerance: 0, tolAbs: 0.01 }],
        question: {
          type: 'mcq',
          q: 'Why does q stay 1 although d is now 0?',
          choices: [
            'No statement assigns q when en = 0, so q must keep its value — synthesis builds a latch that stores it',
            'The simulator is slow and has not updated q yet',
            'q is a flip-flop and waits for the next clock edge',
            'd = 0 is ignored because it is the default value',
          ],
          answer: 0,
          explain: 'The code only says what q is when en = 1. For en = 0 the only possible meaning is “keep the old value”, which needs storage — a level-sensitive D latch. There is no clock anywhere.',
        },
      },
      {
        title: 'Add the else',
        md: 'Switch on **Add the missing else / default**. The code now says q = 0 when en = 0. What hardware is left? Record q (en is still 0).',
        check: all(eq('snippet', 'if'), eq('fixed', true), eq('latch', false), eq('en', 0)),
        apply: { fixed: true, en: 0 },
        record: [{ key: 'qFixed', label: 'q with the else branch, en = 0', unit: '', expect: (s) => s.q, tolerance: 0, tolAbs: 0.01 }],
        question: {
          type: 'tf',
          q: 'With the else branch, q = en AND d, so it can never hold a value on its own.',
          answer: true,
          explain: 'Every path assigns q, so q is a pure function of the present inputs: one AND gate. No memory, no latch.',
        },
      },
      {
        title: 'A case without a default',
        md: 'Choose **“case with a missing branch”** and switch the fix **off** again. The selector sel has four values but only three branches.',
        check: all(eq('snippet', 'case'), eq('fixed', false), eq('latch', true)),
        apply: { snippet: 'case', fixed: false },
        question: {
          type: 'mcq',
          q: 'For which value of sel does no branch assign y?',
          choices: ['11', '00', '01', '10'],
          answer: 0,
          explain: 'Branches exist for 00, 01 and 10. For 11 nothing assigns y, so y has to keep its value: a latch, closed whenever sel = 11.',
        },
      },
      {
        title: 'Make the case latch hold',
        md: 'Set **d2 = 1** and **sel = 10**, so y = 1. Then step sel on to **11** and set **d2 back to 0**. Record y.',
        check: all(eq('snippet', 'case'), eq('fixed', false), eq('sel', 3), eq('d2', 0), eq('holding', true), eq('y', 1)),
        apply: [{ d2: 1, sel: 2 }, { sel: 3 }, { d2: 0 }],
        record: [{ key: 'yHeld', label: 'y with sel = 11, held', unit: '', expect: (s) => s.y, tolerance: 0, tolAbs: 0.01 }],
      },
      {
        title: 'Add the default',
        md: 'Switch the fix **on**: the code gains a default branch (`when others => y <= \'0\';` / `default: y = 1\'b0;`). Keep sel = 11 and record y.',
        check: all(eq('snippet', 'case'), eq('fixed', true), eq('latch', false), eq('sel', 3)),
        apply: { fixed: true, sel: 3 },
        record: [{ key: 'yDefault', label: 'y with sel = 11 and the default branch', unit: '', expect: (s) => s.y, tolerance: 0, tolAbs: 0.01 }],
      },
      {
        title: 'A clocked process without else',
        md: 'Choose **“Clocked process”**. This code has no else either — but it sits inside a clock-edge condition.',
        check: all(eq('snippet', 'clocked'), eq('ff', true)),
        apply: { snippet: 'clocked' },
        question: {
          type: 'mcq',
          q: 'What does synthesis build for q here?',
          choices: ['A D flip-flop: q changes only at the rising edge and holds in between', 'A latch, because there is no else', 'An AND gate of clk and d', 'Nothing: the code is incomplete'],
          answer: 0,
          explain: 'Inside a clock-edge condition, “keep the value otherwise” is exactly what a flip-flop does. A missing else is normal there; it only causes a latch in combinational code.',
        },
      },
      {
        title: 'Clock it',
        md: 'Set **d = 1** and give **one clock pulse**; q takes the 1. Then set **d = 0** without a clock pulse. Record q.',
        check: all(eq('snippet', 'clocked'), { key: 'edges', op: 'gte', value: 1 }, eq('d', 0), eq('q', 1)),
        apply: [{ d: 1 }, { clock: 1 }, { d: 0 }],
        record: [{ key: 'qFF', label: 'flip-flop q after d fell, no new edge', unit: '', expect: (s) => s.q, tolerance: 0, tolAbs: 0.01 }],
      },
      {
        title: 'Two drivers',
        md: 'Last pattern: choose **“Two assignments to one signal”** and set **a = 1, b = 0**. Two statements drive y with different values.',
        check: all(eq('snippet', 'twodrv'), eq('conflict', true)),
        apply: { snippet: 'twodrv', a: 1, b: 0 },
        question: {
          type: 'text',
          q: 'Which value does a VHDL or Verilog simulator show for y? (One character.)',
          answer: ['X', "'X'"],
          explain: 'A forcing 1 against a forcing 0 resolves to **X** (unknown). Synthesis refuses the design: an FPGA cannot connect two outputs to one wire.',
        },
      },
      {
        title: 'Your results',
        md: 'Your readings:',
        table: {
          rows: [
            ['if without else: en = 1, d = 1', 'qOpen', ''],
            ['if without else: en = 0, then d → 0', 'qHeld', ''],
            ['with else: en = 0', 'qFixed', ''],
            ['case without default: sel = 11', 'yHeld', ''],
            ['case with default: sel = 11', 'yDefault', ''],
            ['clocked: d → 0 between edges', 'qFF', ''],
          ],
        },
      },
    ],
    conclusion:
      'A latch is inferred whenever combinational code leaves an output unassigned on some path — you saw q and y hold a 1 that their inputs no longer asked for. Fix it with an else, a default branch, or a default assignment at the top of the block. In a clocked block the same “keep the value” is intended, and becomes an ordinary flip-flop. Two drivers on one signal are a different error: the simulator shows X, and synthesis rejects the design.',
  });

  /* ------------------------------------------------------------------ blocking against non-blocking */
  EL.lab({
    id: 'nonblocking-lab',
    subcategory: 'hdl-fpga',
    lesson: 'verilog-basics',
    title: 'Blocking against non-blocking assignments',
    level: 'intermediate',
    minutes: 20,
    intro:
      'The same three lines of Verilog can describe a shift register or a single flip-flop, depending on one character: `=` or `<=`. In this lab you clock a swap and a shift register both ways, record what the registers hold, and find out why registers are always written with non-blocking assignments.',
    objectives: [
      'Predict register values after a clock edge for blocking and non-blocking assignments',
      'Explain the non-blocking update queue (the NBA region)',
      'Show that blocking code depends on statement order and non-blocking code does not',
    ],
    equipment: ['The blocking / non-blocking bench'],
    sim: { id: 'blocking-nonblocking', params: { scenario: 'swap', mode: 'blocking' } },
    steps: [
      {
        title: 'A swap with blocking assignments',
        md: 'Choose the **swap a and b** example and **blocking** assignments, and press **Reset values**: a = 5, b = 9. The block is `a = b; b = a;`.',
        check: all(eq('scenario', 'swap'), eq('mode', 'blocking'), eq('edges', 0), eq('a', 5), eq('b', 9)),
        apply: { scenario: 'swap', mode: 'blocking', reset: true },
      },
      {
        title: 'One clock edge',
        md: 'Press **Clock edge ↑** once and let the animation finish. Record a and b.',
        check: all(eq('scenario', 'swap'), eq('mode', 'blocking'), eq('edges', 1), eq('busy', false)),
        apply: { edge: true },
        record: [
          { key: 'aB', label: 'a after one edge (blocking)', unit: '', expect: (s) => s.a, tolerance: 0, tolAbs: 0.01 },
          { key: 'bB', label: 'b after one edge (blocking)', unit: '', expect: (s) => s.b, tolerance: 0, tolAbs: 0.01 },
        ],
        question: {
          type: 'mcq',
          q: 'Why did the swap fail?',
          choices: [
            '`a = b` changed a at once, so `b = a` copied the new value 9',
            'The clock edge came too early',
            'Blocking assignments are ignored in clocked blocks',
            'b was never assigned',
          ],
          answer: 0,
          explain: 'A blocking assignment takes effect before the next statement runs, exactly like in C. To swap with `=` you would need a temporary variable.',
        },
      },
      {
        title: 'The same swap, non-blocking',
        md: 'Switch to **non-blocking** and press **Reset values**.',
        check: all(eq('scenario', 'swap'), eq('mode', 'nonblocking'), eq('edges', 0), eq('a', 5), eq('b', 9)),
        apply: { mode: 'nonblocking', reset: true },
      },
      {
        title: 'One clock edge again',
        md: 'Give **one clock edge** and watch the values go into the update queue first. Record a and b.',
        check: all(eq('scenario', 'swap'), eq('mode', 'nonblocking'), eq('edges', 1), eq('busy', false)),
        apply: { edge: true },
        record: [
          { key: 'aN', label: 'a after one edge (non-blocking)', unit: '', expect: (s) => s.a, tolerance: 0, tolAbs: 0.01 },
          { key: 'bN', label: 'b after one edge (non-blocking)', unit: '', expect: (s) => s.b, tolerance: 0, tolAbs: 0.01 },
        ],
      },
      {
        title: 'And once more',
        md: 'Give a **second edge**. Record a.',
        check: all(eq('scenario', 'swap'), eq('mode', 'nonblocking'), eq('edges', 2), eq('busy', false)),
        apply: { edge: true },
        record: [{ key: 'aN2', label: 'a after two edges (non-blocking)', unit: '', expect: (s) => s.a, tolerance: 0, tolAbs: 0.01 }],
        question: {
          type: 'mcq',
          q: 'What hardware does `a <= b; b <= a;` describe?',
          choices: ['Two registers wired crosswise: each loads the other’s old value on every edge', 'One register', 'A latch', 'Two registers that both load b'],
          answer: 0,
          explain: 'Both right-hand sides are read before either register changes — just as two real flip-flops sample their D inputs at the same edge. The values swap on every clock.',
        },
      },
      {
        title: 'A shift register, non-blocking',
        md: 'Choose the **three-register shift** example (`q1 <= d; q2 <= q1; q3 <= q2;` with d = 1) with **non-blocking** assignments, and reset.',
        check: all(eq('scenario', 'shift'), eq('mode', 'nonblocking'), eq('edges', 0), eq('d', 1)),
        apply: { scenario: 'shift', mode: 'nonblocking', reset: true },
      },
      {
        title: 'Clock it once',
        md: 'Give **one edge**. Record q3, the last stage.',
        check: all(eq('scenario', 'shift'), eq('mode', 'nonblocking'), eq('edges', 1), eq('busy', false)),
        apply: { edge: true },
        record: [{ key: 'n1', label: 'q3 after one edge (non-blocking)', unit: '', expect: (s) => s.q3, tolerance: 0, tolAbs: 0.01 }],
      },
      {
        title: 'Two more edges',
        md: 'Give **two more edges** (three in total) and record q3.',
        check: all(eq('scenario', 'shift'), eq('mode', 'nonblocking'), eq('edges', 3), eq('busy', false)),
        apply: { edge: 2 },
        record: [{ key: 'n3', label: 'q3 after three edges (non-blocking)', unit: '', expect: (s) => s.q3, tolerance: 0, tolAbs: 0.01 }],
      },
      {
        title: 'The shift register with blocking assignments',
        md: 'Switch to **blocking**, reset, and give **one edge**. Record q3.',
        check: all(eq('scenario', 'shift'), eq('mode', 'blocking'), eq('edges', 1), eq('busy', false)),
        apply: { mode: 'blocking', reset: true, edge: true },
        record: [{ key: 'b1', label: 'q3 after one edge (blocking)', unit: '', expect: (s) => s.q3, tolerance: 0, tolAbs: 0.01 }],
        question: {
          type: 'mcq',
          q: 'What hardware do the blocking lines `q1 = d; q2 = q1; q3 = q2;` describe?',
          choices: ['Three flip-flops all loading d (synthesis merges them into one)', 'A three-stage shift register', 'Three latches', 'A ring counter'],
          answer: 0,
          explain: 'Each line sees the value written by the line above, so every register gets d on the same edge — no shifting at all.',
        },
      },
      {
        title: 'Reverse the order',
        md: 'Choose **shift, written backward** (`q3 = q2; q2 = q1; q1 = d;`), keep **blocking**, reset and give **one edge**. Record q3.',
        check: all(eq('scenario', 'shiftrev'), eq('mode', 'blocking'), eq('edges', 1), eq('busy', false)),
        apply: { scenario: 'shiftrev', mode: 'blocking', reset: true, edge: true },
        record: [{ key: 'r1', label: 'q3 after one edge (blocking, reversed)', unit: '', expect: (s) => s.q3, tolerance: 0, tolAbs: 0.01 }],
        question: {
          type: 'mcq',
          q: 'Reversed, the blocking code shifts correctly. Why do designers still write registers with `<=`?',
          choices: [
            'With `<=` the result never depends on statement order, or on the order the simulator runs different always blocks',
            'Blocking assignments cannot be synthesized',
            'Non-blocking assignments make the circuit faster',
            '`<=` uses fewer flip-flops',
          ],
          answer: 0,
          explain: 'Blocking code only works if every line is in exactly the right order — and across several always blocks the order is not even defined, which causes races. Non-blocking assignments behave like real flip-flops whatever the order.',
        },
      },
      {
        title: 'Your results',
        md: 'Your readings:',
        table: {
          rows: [
            ['swap, blocking: a', 'aB', ''],
            ['swap, blocking: b', 'bB', ''],
            ['swap, non-blocking: a', 'aN', ''],
            ['swap, non-blocking: b', 'bN', ''],
            ['swap, non-blocking, 2 edges: a', 'aN2', ''],
            ['shift, non-blocking, 1 edge: q3', 'n1', ''],
            ['shift, non-blocking, 3 edges: q3', 'n3', ''],
            ['shift, blocking, 1 edge: q3', 'b1', ''],
            ['shift reversed, blocking, 1 edge: q3', 'r1', ''],
          ],
        },
      },
    ],
    conclusion:
      'Blocking assignments (`=`) act at once, so each line sees the lines above it: the swap gave a = b = 9, and the shift register put d into all three stages in one edge. Non-blocking assignments (`<=`) read every right-hand side first and update all registers together, like real flip-flops: the swap swapped, and d took three edges to reach q3. The rule follows: `<=` in clocked blocks, `=` in combinational ones, never both in one block.',
  });

  /* ------------------------------------------------------------------ std_logic on a wire */
  EL.lab({
    id: 'std-logic-lab',
    subcategory: 'hdl-fpga',
    lesson: 'vhdl-basics',
    title: 'std_logic on a real wire',
    level: 'intermediate',
    minutes: 20,
    intro:
      'VHDL’s nine std_logic values are not arbitrary: each describes something you could measure on a board. In this lab you put two and three drivers on one wire, read the resolved value from the IEEE 1164 table, and measure the voltage and current a 3.3 V board would show (strong outputs 25 Ω, pull resistors 4.7 kΩ).',
    objectives: [
      'Resolve two or three std_logic drivers with the IEEE 1164 table',
      'Relate Z, the weak values L and H, and X to tri-state outputs, pull resistors and bus conflicts',
      'Calculate the wire voltage and the current between drivers with Ohm’s law',
    ],
    equipment: ['The std_logic resolution bench (3.3 V supply, 25 Ω drivers, 4.7 kΩ pull resistors)'],
    sim: { id: 'std-logic-resolution', params: { n: 2, d1: '1', d2: 'Z' } },
    steps: [
      {
        title: 'One talker on a tri-state bus',
        md: 'Use **two drivers**: driver 1 = **\'1\'**, driver 2 = **\'Z\'** (its tri-state output is off). Record the wire voltage.',
        check: all(eq('n', 2), eq('d1', '1'), eq('d2', 'Z'), eq('resolved', '1')),
        apply: { n: 2, d1: '1', d2: 'Z' },
        record: [{ key: 'V1', label: 'Wire voltage, one driver at 1', unit: 'V', expect: (s) => s.volts, tolerance: 0.02 }],
      },
      {
        title: 'Nobody talks',
        md: 'Set driver 1 to **\'Z\'** as well.',
        check: all(eq('n', 2), eq('d1', 'Z'), eq('d2', 'Z')),
        apply: { d1: 'Z', d2: 'Z' },
        question: {
          type: 'mcq',
          q: 'The net resolves to Z. What does a CMOS input connected to this floating wire read on a real board?',
          choices: ['Anything — it may drift, pick up noise or even oscillate', 'Always 0', 'Always 1', 'Exactly half the supply, read as 0'],
          answer: 0,
          explain: 'A floating CMOS input has no defined level. That is why shared buses and open-drain lines get a pull-up or pull-down resistor.',
        },
      },
      {
        title: 'A bus conflict',
        md: 'Use the preset **Bus conflict** (or set driver 1 = \'0\', driver 2 = \'1\'). Record the wire voltage and the current between the drivers.',
        check: all(eq('d1', '0'), eq('d2', '1'), eq('resolved', 'X')),
        apply: { n: 2, d1: '0', d2: '1' },
        record: [
          { key: 'Vx', label: 'Wire voltage in a conflict', unit: 'V', expect: (s) => s.volts, tolerance: 0.02 },
          { key: 'Ix', label: 'Current between the drivers', unit: 'mA', expect: (s) => s.mA, tolerance: 0.02 },
        ],
        question: {
          type: 'numeric',
          q: 'How much power does **each** driver’s 25 Ω output resistance turn into heat at this current?',
          answer: 0.1089,
          unit: 'W',
          tolerance: 0.05,
          calc: { expr: '0.066^2*25', label: '$P = I^{2} R$ with I = 66 mA = 0.066 A' },
          explain: '$P = I^{2} R = (0.066\\text{ A})^{2} \\cdot 25\\ \\Omega \\approx 0.109\\text{ W}$ per driver — far more than a small logic output is built for. A lasting bus conflict can destroy the outputs.',
        },
      },
      {
        title: 'A pull-up with nobody pulling',
        md: 'Set driver 1 = **\'H\'** (a 4.7 kΩ pull-up resistor) and driver 2 = **\'Z\'**. Record the wire voltage.',
        check: all(eq('d1', 'H'), eq('d2', 'Z'), eq('resolved', 'H')),
        apply: { n: 2, d1: 'H', d2: 'Z' },
        record: [{ key: 'Vh', label: 'Wire voltage, pull-up only', unit: 'V', expect: (s) => s.volts, tolerance: 0.02 }],
      },
      {
        title: 'The pull-up loses',
        md: 'Now let driver 2 pull low: **\'0\'**. This is an open-drain line (I²C, an interrupt line) being pulled down. Record the voltage and the current.',
        check: all(eq('d1', 'H'), eq('d2', '0'), eq('resolved', '0')),
        apply: { n: 2, d1: 'H', d2: '0' },
        record: [
          { key: 'V0', label: 'Wire voltage, pull-up against a 0', unit: 'V', expect: (s) => s.volts, tolerance: 0.03 },
          { key: 'I0', label: 'Current through the pull-up', unit: 'mA', expect: (s) => s.mA, tolerance: 0.02 },
        ],
        question: {
          type: 'numeric',
          q: 'Check the current with Ohm’s law: 3.3 V across the 4.7 kΩ pull-up in series with the 25 Ω driver. What current flows?',
          answer: 0.6984,
          unit: 'mA',
          tolerance: 0.02,
          calc: { expr: '3.3/(4700+25)*1000', label: '$I = V / (R_{pull} + R_{driver})$, times 1,000 for mA' },
          explain: '$I = 3.3\\text{ V} / (4700 + 25)\\ \\Omega \\approx 0.698\\text{ mA}$. Tiny — which is why a strong 0 wins easily and the table says \'0\'.',
        },
      },
      {
        title: 'Two weak drivers disagree',
        md: 'Use the preset **Two weak drivers**: a pull-up (\'H\') against a pull-down (\'L\'). Record the wire voltage.',
        check: all(eq('resolved', 'W'), { any: [all(eq('d1', 'H'), eq('d2', 'L')), all(eq('d1', 'L'), eq('d2', 'H'))] }),
        apply: { n: 2, d1: 'H', d2: 'L' },
        record: [{ key: 'Vw', label: 'Wire voltage, H against L', unit: 'V', expect: (s) => s.volts, tolerance: 0.02 }],
        question: {
          type: 'mcq',
          q: 'The table gives \'W\' (weak unknown). Why “unknown”?',
          choices: ['Two equal resistors form a divider at half the supply, between the valid 0 and 1 levels', 'Weak values are never allowed', 'The wire floats', 'The drivers short-circuit the supply'],
          answer: 0,
          explain: 'The two 4.7 kΩ resistors divide 3.3 V to 1.65 V — above 0.8 V and below 2.0 V, so not a valid level. Only a third of a milliamp flows, so nothing is damaged.',
        },
      },
      {
        title: 'Three drivers',
        md: 'Switch to **three drivers**: driver 1 = **\'L\'**, driver 2 = **\'Z\'**, driver 3 = **\'1\'**. The table is used twice. Record the voltage.',
        check: all(eq('n', 3), eq('d1', 'L'), eq('d2', 'Z'), eq('d3', '1'), eq('resolved', '1')),
        apply: { n: 3, d1: 'L', d2: 'Z', d3: '1' },
        record: [{ key: 'V3', label: 'Wire voltage, L + Z + 1', unit: 'V', expect: (s) => s.volts, tolerance: 0.02 }],
        question: {
          type: 'text',
          q: "First step of the table: what do 'L' and 'Z' resolve to? (One character.)",
          answer: ['L', "'L'"],
          explain: "'Z' does not drive, so the weak 'L' remains; then 'L' with the forcing '1' gives **'1'**.",
        },
      },
      {
        title: 'An uninitialized driver',
        md: 'Use the preset **Uninitialized** (one driver \'U\').',
        check: { key: 'resolved', op: 'eq', value: 'U' },
        apply: { n: 2, d1: 'U', d2: '1' },
        question: {
          type: 'mcq',
          q: "Where does a 'U' usually come from in a simulation?",
          choices: ['A register or signal that has never been assigned — for example a flip-flop without reset before its first load', 'A short circuit', 'A pull-up resistor', 'A tri-state output'],
          answer: 0,
          explain: "'U' wins over every other value, so it spreads to everything the signal feeds. It is a reminder to reset or initialize the register.",
        },
      },
      {
        title: 'Your results',
        md: 'Your readings:',
        table: {
          rows: [
            ['one driver at 1', 'V1', 'V'],
            ['bus conflict: voltage', 'Vx', 'V'],
            ['bus conflict: current', 'Ix', 'mA'],
            ['pull-up only', 'Vh', 'V'],
            ['pull-up against a 0: voltage', 'V0', 'V'],
            ['pull-up against a 0: current', 'I0', 'mA'],
            ['H against L', 'Vw', 'V'],
            ['L + Z + 1', 'V3', 'V'],
          ],
        },
      },
    ],
    conclusion:
      'The resolution table is a summary of electronics: Z is an output that has let go, L and H are resistors that any real output overpowers (0.7 mA through a pull-up), W is two resistors fighting to half the supply, and X between two forcing values is a short circuit with tens of milliamps. In VHDL the same table tells you, in simulation, that two processes drive one signal.',
  });
})();
