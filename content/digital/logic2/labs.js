/* Labs for Digital → universal gates and gate timing (Stage 2, logic2). */
(function () {
  'use strict';
  const EL = window.EL;

  const ok = (target, mode) => ({
    all: [
      { key: 'mode', op: 'eq', value: mode || 'NAND' },
      { key: 'target', op: 'eq', value: target },
      { key: 'correct', op: 'truthy' },
    ],
  });
  const build = (target, mode) => ({ mode: mode || 'NAND', target, solution: true });

  /* ------------------------------------------------------------ NAND-only lab */
  EL.lab({
    id: 'nand-only-lab',
    subcategory: 'logic',
    lesson: 'universal-gates',
    title: 'Building every gate from NANDs',
    level: 'beginner',
    minutes: 25,
    intro:
      'You get a tray of identical 2-input NAND gates and nothing else. Wire them into an inverter, an AND, an OR and an XOR, let the bench check each truth table for you, and count how many gates and how many levels each one costs. At the end you swap the tray for NOR gates and see the same game played in mirror image.',
    objectives: [
      'Wire NOT, AND, OR and XOR from 2-input NAND gates only',
      'Check each circuit against its truth table, row by row',
      'Count the gates and logic levels each function needs',
      'Use De Morgan’s theorem to explain why OR costs three NANDs',
      'Compare the NAND and NOR versions of the same functions',
    ],
    equipment: ['NAND builder: five 2-input gates, inputs A and B, a selectable output Y', 'Wire-by-wire truth table that updates as you wire, and a verdict'],
    sim: { id: 'nand-builder', params: { mode: 'NAND', target: 'NOT' } },
    steps: [
      {
        title: 'Look at the bench',
        md:
          'Each gate **G1 … G5** has two input menus: you can feed it from A, B or the output of an earlier gate. The **Output Y** menu picks which wire is the circuit output. The table on the right tests your wiring with every input combination and compares it with the target.\n\n' +
          'Make sure the gate type is **NAND** and the target is **NOT**.',
        check: { all: [{ key: 'mode', op: 'eq', value: 'NAND' }, { key: 'target', op: 'eq', value: 'NOT' }] },
        apply: { mode: 'NAND', target: 'NOT' },
        hint: 'Use the Gate type buttons and the Target menu under the drawing.',
      },
      {
        title: 'An inverter from one NAND',
        md:
          'Feed **both** inputs of G1 from A and take Y from G1. When the two inputs are always equal, only the rows 00 and 11 of the NAND table can happen, and they give 1 and 0. When the verdict turns green, count the gates in your circuit.',
        check: ok('NOT'),
        apply: build('NOT'),
        hint: 'G1 inputs: A and A. Output Y: G1.',
        record: [{ key: 'nNot', label: 'NAND gates used for NOT', expect: 'used', tolerance: 0 }],
      },
      {
        title: 'AND = NAND + inverter',
        md:
          'Change the target to **AND**. A NAND already computes $\\overline{A\\,B}$; all that is missing is an inverter after it. Build it, then count the gates and the **levels** (the most gates a signal passes through from an input to Y).',
        check: ok('AND'),
        apply: build('AND'),
        hint: 'G1 = NAND(A, B). G2 = NAND(G1, G1). Y from G2.',
        record: [
          { key: 'nAnd', label: 'NAND gates used for AND', expect: 'used', tolerance: 0 },
          { key: 'lAnd', label: 'Levels from input to Y', expect: 'levels', tolerance: 0 },
        ],
      },
      {
        title: 'OR from three NANDs',
        md:
          'Change the target to **OR**. Invert A and B first, each with a NAND whose inputs are tied, then NAND the two results together. Watch the truth table fill in.',
        check: ok('OR'),
        apply: build('OR'),
        hint: 'G1 = NAND(A, A), G2 = NAND(B, B), G3 = NAND(G1, G2). Y from G3.',
        record: [
          { key: 'nOr', label: 'NAND gates used for OR', expect: 'used', tolerance: 0 },
          { key: 'lOr', label: 'Levels from input to Y', expect: 'levels', tolerance: 0 },
        ],
      },
      {
        title: 'Why it works',
        md: 'Write the output of your OR circuit as an expression: G3 = NAND(Ā, B̄).',
        question: {
          type: 'mcq',
          q: 'Which law shows that $\\text{NAND}(\\overline{A}, \\overline{B})$, the complement of $\\overline{A}\\cdot\\overline{B}$, equals $A + B$?',
          choices: ['De Morgan’s theorem', 'The distributive law', 'The absorption law', 'The consensus theorem'],
          answer: 0,
          explain:
            'De Morgan: $\\overline{X\\cdot Y} = \\overline{X} + \\overline{Y}$. With $X = \\overline{A}$ and $Y = \\overline{B}$ the double bars cancel and you get $A + B$. A NAND is an OR with inverted inputs.',
        },
      },
      {
        title: 'XOR from four NANDs',
        md:
          'Now the classic: target **XOR**. The neat trick shares one gate: G1 = NAND(A, B) feeds both G2 = NAND(A, G1) and G3 = NAND(B, G1), and G4 = NAND(G2, G3) gives Y. Build it (or find your own way) and record the cost.',
        check: ok('XOR'),
        apply: build('XOR'),
        hint: 'Follow the wiring in the text exactly. G1 is used twice.',
        record: [
          { key: 'nXor', label: 'NAND gates used for XOR', expect: 'used', tolerance: 0 },
          { key: 'lXor', label: 'Levels from input to Y', expect: 'levels', tolerance: 0 },
        ],
      },
      {
        title: 'Read the XOR table',
        md: 'Toggle A and B (or read the table on the right) and look at the Y column.',
        question: {
          type: 'text',
          q: 'Type the Y column of your XOR for the inputs AB = 00, 01, 10, 11, as four bits (for example 1001).',
          answer: ['0110'],
          explain: 'XOR is 1 when the inputs **differ**: Y = 0, 1, 1, 0. The NAND version gives exactly the same column as an XOR gate.',
        },
      },
      {
        title: 'A half adder for less',
        md:
          'A half adder needs the sum $S = A \\oplus B$ and the carry $C = A\\,B$. Look at your XOR circuit: one of its gates already computes $\\overline{A\\,B}$.',
        question: {
          type: 'numeric',
          q: 'What is the smallest number of 2-input NAND gates for a complete half adder (S and C)?',
          answer: 5,
          tolerance: 0,
          calc: { expr: '4+1', label: 'The four-NAND XOR gives S; one more NAND inverts G1 to give the carry' },
          explain:
            'The 4-NAND XOR gives S, and its G1 is $\\overline{A\\,B}$. One more NAND used as an inverter turns it into the carry $A\\,B$: **5 gates**, not 4 + 2 = 6. Sharing gates between outputs is how real NAND designs save area.',
        },
      },
      {
        title: 'Swap the tray for NOR gates',
        md:
          'Set the gate type to **NOR** and the target to **OR**. A NOR followed by a NOR-inverter is an OR, just as NAND + inverter was an AND.',
        check: ok('OR', 'NOR'),
        apply: build('OR', 'NOR'),
        hint: 'G1 = NOR(A, B), G2 = NOR(G1, G1), Y from G2.',
        record: [{ key: 'nNorOr', label: 'NOR gates used for OR', expect: 'used', tolerance: 0 }],
      },
      {
        title: 'AND from NOR gates',
        md: 'Change the target to **AND**. Use what you learned with OR and NAND: invert both inputs first.',
        check: ok('AND', 'NOR'),
        apply: build('AND', 'NOR'),
        hint: 'G1 = NOR(A, A), G2 = NOR(B, B), G3 = NOR(G1, G2).',
        record: [{ key: 'nNorAnd', label: 'NOR gates used for AND', expect: 'used', tolerance: 0 }],
      },
      {
        title: 'Compare the two trays',
        md: 'Your gate counts:',
        table: {
          rows: [
            ['NAND: NOT', 'nNot', 'gates'], ['NAND: AND', 'nAnd', 'gates'], ['NAND: OR', 'nOr', 'gates'], ['NAND: XOR', 'nXor', 'gates'],
            ['NOR: OR', 'nNorOr', 'gates'], ['NOR: AND', 'nNorAnd', 'gates'],
          ],
        },
        question: {
          type: 'mcq',
          q: 'With NAND gates AND is cheap and OR costs three gates; with NOR gates it is the other way around. Why?',
          choices: [
            'NAND and NOR are duals: swapping AND ↔ OR and 0 ↔ 1 turns every NAND circuit into the matching NOR circuit',
            'NOR gates are slower, so they need more of them',
            'An OR gate always needs more transistors than an AND gate',
            'It is a coincidence of these two examples',
          ],
          answer: 0,
          explain:
            'Duality: take any NAND circuit, replace each NAND by a NOR and swap AND with OR in the description, and the counts carry over. NAND–AND (2) mirrors NOR–OR (2), NAND–OR (3) mirrors NOR–AND (3).',
        },
      },
      {
        title: 'Levels cost time',
        md: 'Every level a signal passes through adds one gate delay. Use your XOR level count.',
        question: {
          type: 'numeric',
          q: 'Each NAND in your XOR has a propagation delay of 1.5 ns. What is the worst-case delay from an input to Y?',
          answer: 4.5,
          unit: 'ns',
          tolerance: 0.01,
          calc: { expr: '3*1.5', label: 'Three levels (A → G1 → G2 → G4) of 1.5 ns each, in ns' },
          explain: 'The longest path is A → G1 → G2 → G4: **3 levels × 1.5 ns = 4.5 ns**. A single XOR gate on a chip is faster, which is why logic libraries include one even though NANDs could do the job.',
        },
      },
    ],
    conclusion:
      'With a single gate type you built every function: NOT (1 NAND), AND (2), OR (3) and XOR (4, in 3 levels), and the NOR tray mirrored the costs. That is what **universal** means — and why NAND-only and NOR-only designs, CMOS cell libraries and the first PLDs were practical. Fewer gates save area; fewer levels save delay. Next, the timing lab measures those delays.',
  });

  /* ------------------------------------------------------------ gate-delay lab */
  EL.lab({
    id: 'gate-delay-lab',
    subcategory: 'logic-families',
    lesson: 'gate-timing',
    title: 'Measuring propagation delay and the cost of fan-out',
    level: 'intermediate',
    minutes: 25,
    intro:
      'Put a chain of inverting gates on the bench, send edges into it and time them with the scope at the 50 % points. You will measure how the delay grows with the number of gates, plot it, and then load every gate with extra inputs to see what fan-out does to speed.',
    objectives: [
      'Measure $t_{PHL}$, $t_{PLH}$ and the average $t_{pd}$ of one gate at the 50 % points',
      'Show that the delay of a chain grows in proportion to the number of gates',
      'Read the delay per gate from the slope of a plot',
      'Measure how fan-out (load capacitance) slows every gate down',
      'Predict a delay from a straight-line model and check it',
    ],
    equipment: ['Chain of 1–6 inverting gates with a selectable fan-out', 'Two-channel scope view with 50 % markers', 'Delay readouts'],
    sim: { id: 'propagation-delay', params: { scene: 'chain', n: 1, fanout: 1, auto: true } },
    steps: [
      {
        title: 'One gate, no extra load',
        md:
          'Choose the **Gate chain** scene, **1** gate and a fan-out of **1**. Leave “A switches by itself” on: the input A toggles, and the scope shows A and the output Y. A gate is said to switch when a waveform crosses **50 %** of the supply.',
        check: { all: [{ key: 'scene', op: 'eq', value: 'chain' }, { key: 'n', op: 'eq', value: 1 }, { key: 'fanout', op: 'eq', value: 1 }] },
        apply: { scene: 'chain', n: 1, fanout: 1, auto: true },
        hint: 'Use the Scene buttons, the “Gates in the chain” buttons and the Fan-out slider.',
      },
      {
        title: 'Time both edges',
        md:
          'Wait until both delay readouts show a value (a rising and a falling edge must pass; that takes a few seconds). Record them.',
        record: [
          { key: 'r1', label: 'A↑ → Y delay (Y falls: $t_{PHL}$)', unit: 'ns', expect: 'tpdRise', tolerance: 0.05 },
          { key: 'f1', label: 'A↓ → Y delay (Y rises: $t_{PLH}$)', unit: 'ns', expect: 'tpdFall', tolerance: 0.05 },
          { key: 'd1', label: 'Average $t_{pd}$ of 1 gate', unit: 'ns', expect: 'tpd', tolerance: 0.05 },
          { key: 'g1', label: 'Gates in the chain', expect: 'n', tolerance: 0 },
        ],
        hint: 'The readouts sit under the drawing. The scope arrows show the same numbers.',
      },
      {
        title: 'Why are the edges different?',
        md: 'The output is pulled up through a p-channel transistor and pulled down through an n-channel one.',
        question: {
          type: 'mcq',
          q: 'Why is $t_{PLH}$ longer than $t_{PHL}$ here?',
          choices: [
            'The pull-up transistor has a higher on-resistance, so it charges the load capacitance more slowly',
            'A rising edge has further to travel along the wire',
            'The scope measures the rising edge at 90 % instead of 50 %',
            'The input capacitance is larger when the output is high',
          ],
          answer: 0,
          explain:
            'Both edges move the same load capacitance, but holes are less mobile than electrons, so a pMOS of the same size has more resistance. The time constant $RC$ is larger for the rising edge. That is why designers widen pMOS transistors, and why data sheets give $t_{PLH}$ and $t_{PHL}$ separately.',
        },
      },
      {
        title: 'Two gates',
        md: 'Set the chain to **2** gates and wait for both readouts. Record the average delay through the whole chain.',
        check: { all: [{ key: 'scene', op: 'eq', value: 'chain' }, { key: 'n', op: 'eq', value: 2 }, { key: 'fanout', op: 'eq', value: 1 }] },
        apply: { scene: 'chain', n: 2, fanout: 1 },
        record: [
          { key: 'd2', label: 'Average $t_{pd}$ through 2 gates', unit: 'ns', expect: 'tpd', tolerance: 0.05 },
          { key: 'g2', label: 'Gates in the chain', expect: 'n', tolerance: 0 },
        ],
      },
      {
        title: 'Four gates',
        md: 'Now **4** gates. Each edge ripples through the chain one stage after another; watch the nodes change in turn.',
        check: { all: [{ key: 'scene', op: 'eq', value: 'chain' }, { key: 'n', op: 'eq', value: 4 }, { key: 'fanout', op: 'eq', value: 1 }] },
        apply: { scene: 'chain', n: 4, fanout: 1 },
        record: [
          { key: 'd4', label: 'Average $t_{pd}$ through 4 gates', unit: 'ns', expect: 'tpd', tolerance: 0.05 },
          { key: 'g4', label: 'Gates in the chain', expect: 'n', tolerance: 0 },
        ],
      },
      {
        title: 'Plot delay against gates',
        md: 'The dashed line is the best straight line through the origin. Its slope is the delay per gate.',
        table: { rows: [['1 gate', 'd1', 'ns'], ['2 gates', 'd2', 'ns'], ['4 gates', 'd4', 'ns']] },
        plot: { x: ['g1', 'g2', 'g4'], y: ['d1', 'd2', 'd4'], xLabel: 'gates in the chain', yLabel: 'average t_{pd} (ns)' },
        question: {
          type: 'numeric',
          q: 'From the slope, what is the average delay of one gate with a fan-out of 1?',
          answer: 1.0,
          unit: 'ns',
          tolerance: 0.06,
          calc: { expr: '3.99/4', label: 'Slope of a line through the origin: the 4-gate delay divided by 4 gates (use your own reading), in ns' },
          explain:
            'The points lie on a line through the origin with a slope of about **1.0 ns per gate**: delays simply add up along a path. In the chain the rising and falling edges alternate from stage to stage, so a long chain averages $t_{PLH}$ and $t_{PHL}$.',
        },
      },
      {
        title: 'Load every gate: fan-out 4',
        md:
          'Keep **4** gates and raise the fan-out to **4**: every output now drives four gate inputs instead of one. Watch the edges become slower ramps, then record the delay.',
        check: { all: [{ key: 'scene', op: 'eq', value: 'chain' }, { key: 'n', op: 'eq', value: 4 }, { key: 'fanout', op: 'eq', value: 4 }] },
        apply: { scene: 'chain', n: 4, fanout: 4 },
        record: [{ key: 'd4F4', label: 'Average $t_{pd}$ through 4 gates, fan-out 4', unit: 'ns', expect: 'tpd', tolerance: 0.05 }],
      },
      {
        title: 'How much slower?',
        md: 'Compare this with your 4-gate reading at fan-out 1.',
        table: { rows: [['4 gates, fan-out 1', 'd4', 'ns'], ['4 gates, fan-out 4', 'd4F4', 'ns']] },
        question: {
          type: 'numeric',
          q: 'By what factor did the delay of the 4-gate chain grow when the fan-out went from 1 to 4? (One decimal is enough.)',
          answer: 2.875,
          tolerance: 0.05,
          calc: { expr: '11.48/3.99', label: 'The 4-gate delay at fan-out 4 divided by the 4-gate delay at fan-out 1 (your two readings)' },
          explain:
            'About **11.5 ns / 4.0 ns ≈ 2.9**. The load went from 0.8 pF to 2.3 pF per gate (0.3 pF of its own plus 0.5 pF per input it drives), and the delay of an RC stage is proportional to C. It is not 4×, because each gate’s own capacitance does not change.',
        },
      },
      {
        title: 'One gate with fan-out 4',
        md: 'Go back to **1** gate, keeping fan-out **4**, and record the delay of a single loaded gate.',
        check: { all: [{ key: 'scene', op: 'eq', value: 'chain' }, { key: 'n', op: 'eq', value: 1 }, { key: 'fanout', op: 'eq', value: 4 }] },
        apply: { scene: 'chain', n: 1, fanout: 4 },
        record: [{ key: 'd1F4', label: 'Average $t_{pd}$ of 1 gate, fan-out 4', unit: 'ns', expect: 'tpd', tolerance: 0.05 }],
      },
      {
        title: 'Predict fan-out 8',
        md:
          'The load capacitance grows by the same amount for every extra input, so the delay of one gate is a straight line in the fan-out $F$: $t_{pd} = a + b\\,F$. You have two points on that line: $F = 1$ and $F = 4$.',
        table: { rows: [['1 gate, fan-out 1', 'd1', 'ns'], ['1 gate, fan-out 4', 'd1F4', 'ns']] },
        question: {
          type: 'numeric',
          q: 'Extend the line: what delay do you predict for one gate with a fan-out of 8?',
          answer: 5.37,
          unit: 'ns',
          tolerance: 0.06,
          calc: [{ expr: '(2.87-1.00)/3', label: 'Slope $b$: the extra delay per extra load, in ns (your two readings, three loads apart)' }, { expr: '2.87+4*Ans', label: 'From $F = 4$ to $F = 8$ is four more loads, in ns' }],
          explain:
            'Slope $b = (2.87 - 1.00)/3 \\approx 0.62$ ns per load. From $F = 4$ to $F = 8$ add $4 \\times 0.62 \\approx 2.5$ ns: about **5.4 ns**. The intercept $a \\approx 0.37$ ns is the delay the gate would have driving only its own capacitance.',
        },
      },
      {
        title: 'Check your prediction',
        md: 'Set the fan-out to **8** (still 1 gate) and measure.',
        check: { all: [{ key: 'scene', op: 'eq', value: 'chain' }, { key: 'n', op: 'eq', value: 1 }, { key: 'fanout', op: 'eq', value: 8 }] },
        apply: { scene: 'chain', n: 1, fanout: 8 },
        record: [{ key: 'd1F8', label: 'Average $t_{pd}$ of 1 gate, fan-out 8', unit: 'ns', expect: 'tpd', tolerance: 0.05 }],
      },
      {
        title: 'Fixing a heavy load',
        md: 'Your gate is now more than five times slower than with a single load.',
        question: {
          type: 'mcq',
          q: 'A signal must reach 16 gate inputs and the path is too slow. What is the usual fix?',
          choices: [
            'Drive the loads through a small tree of buffers, so no gate sees a large fan-out',
            'Add more gates in series to spread the delay',
            'Lower the supply voltage to reduce the swing',
            'Connect all 16 inputs to the same output and wait longer',
          ],
          answer: 0,
          explain:
            'Splitting the load (for example one gate drives 4 buffers, each driving 4 inputs) keeps every edge fast. It adds a stage, but two lightly loaded stages are quicker than one stage driving 16 loads. Lowering the supply makes gates slower, not faster.',
        },
      },
    ],
    conclusion:
      'You measured about **1 ns per gate** at fan-out 1, and the chain delay grew in proportion to the number of gates — delays add along a path, which is why the **critical path** sets the clock speed. Fan-out added capacitance and stretched every edge: roughly 2.9 ns per gate at fan-out 4 and 5.4 ns at fan-out 8, a straight line in the number of loads. Real data sheets quote $t_{pd}$ at a stated load capacitance for exactly this reason.',
  });
})();
