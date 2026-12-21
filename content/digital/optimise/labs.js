/* Guided labs: finding equivalent states with an implication chart, hunting static hazards
 * on a logic analyzer, and comparing two-level and multilevel circuits. */
(function () {
  'use strict';
  const EL = window.EL;

  const near = (key, value, tol) => ({ key, op: 'approx', value, tol: tol == null ? 0.05 : tol });
  const is = (key, value) => ({ key, op: 'eq', value });

  /* ================================================================ state minimization */
  EL.lab({
    id: 'state-minimisation-lab',
    subcategory: 'state-machines',
    lesson: 'state-minimisation',
    title: 'Merging states with an implication chart',
    level: 'intermediate',
    minutes: 25,
    intro:
      'Machine M has seven states and one output. Some of its states behave identically, but which ones is not obvious from the diagram. You will fill in an implication chart pass by pass, read off the classes of equivalent states and count what the merge saves; then you will try two smaller machines that detect two equal inputs in a row.',
    objectives: [
      'Cross out the pairs of states with different outputs and explain why they can never be merged',
      'Run the later passes of the implication chart and say when the procedure stops',
      'Read the classes of equivalent states from the cells left open and count the states and flip-flops saved',
      'Compare a Moore and a Mealy machine for the same task after minimization',
    ],
    equipment: ['Implication chart with three example machines', 'Pencil and paper'],
    sim: { id: 'implication-chart', params: { preset: 'm7' } },
    steps: [
      {
        title: 'Meet the chart',
        md: 'Choose **Machine M (7 states)** and press **Clear** if any cells are crossed. Every cell of the triangular chart is one pair of states: the cell in row D, column A is the pair A–D. A cell that lists pairs such as *C–F, A–D* says: “this pair can only be equivalent if those pairs are”. Count the cells.',
        check: { all: [is('preset', 'm7'), is('crossed', 0)] },
        apply: { preset: 'm7', reset: true },
        hint: 'The **Machine** menu is under the chart; **Clear** is in the *Chart* group.',
        record: [{ key: 'cells', label: 'Number of cells (pairs of states)', expect: 21, tolerance: 0, tolAbs: 0.1 }],
        question: {
          type: 'numeric',
          q: 'How many cells would the chart have for a machine with 10 states?',
          answer: 45,
          tolerance: 0,
          calc: '10*9/2',
          explain: 'One cell per pair: $10 \\cdot 9 / 2 = 45$. For 7 states, $7 \\cdot 6 / 2 = 21$.',
        },
      },
      {
        title: 'First pass: different outputs',
        md: 'States with different outputs can never be equivalent: the output itself tells them apart, before any input arrives. Cross every such cell — click them, or press **Next pass** once. Machine M has four states with output 0 and three with output 1.',
        check: { all: [is('preset', 'm7'), is('outCrossed', 12)] },
        apply: { preset: 'm7', crossOutputs: true },
        hint: 'Turn on **Mark cells that can be crossed** if you are unsure which cells qualify.',
        record: [{ key: 'out', label: 'Cells crossed in the first pass', expect: 12, tolerance: 0, tolAbs: 0.1 }],
        question: {
          type: 'mcq',
          q: 'Why is the answer 12?',
          choices: [
            'Every pair made of one output-0 state and one output-1 state is crossed: 4 × 3 = 12',
            'Twelve is the number of arrows in the state diagram',
            'Half of the 21 cells are always crossed in the first pass, rounded up',
            'Each state has two next states, so 7 + 5 = 12',
          ],
          answer: 0,
          explain: 'A pair has different outputs exactly when one state comes from the output-0 group (A, C, D, F) and the other from the output-1 group (B, E, G): $4 \\times 3 = 12$ pairs.',
        },
      },
      {
        title: 'Second pass',
        md: 'Now cross every open cell that **lists a pair you have already crossed**: if the next states of a pair can be told apart, so can the pair itself. Only use crosses that existed at the start of this pass. Press **Next pass** once, or click the cells.',
        check: { all: [is('preset', 'm7'), is('outCrossed', 12), { key: 'crossed', op: 'gte', value: 16 }] },
        apply: { preset: 'm7', passes: 1 },
        latch: true,
        record: [{ key: 'p1', label: 'Cells crossed in total after the second pass', expect: 16, tolerance: 0, tolAbs: 0.1 }],
      },
      {
        title: 'Third pass — and stop',
        md: 'Do one more pass. Then look at the open cells: does any of them list a crossed pair? When a pass crosses nothing, the procedure is over — the readouts *Equivalent pairs* and *Minimal states* appear.',
        check: { all: [is('preset', 'm7'), is('done', true)] },
        apply: { preset: 'm7', finish: true },
        latch: true,
        record: [
          { key: 'p2', label: 'Cells crossed in total at the end', expect: 18, tolerance: 0, tolAbs: 0.1 },
          { key: 'eq', label: 'Equivalent pairs (cells left open)', expect: 3, tolerance: 0, tolAbs: 0.1 },
        ],
        question: {
          type: 'mcq',
          q: 'The open cells are A–D, C–F and E–G. Which partition of the states into classes do they give?',
          choices: ['(AD)(B)(CF)(EG)', '(ADCF)(BEG)', '(AD)(CF)(BEG)', '(A)(B)(C)(D)(E)(F)(G)'],
          answer: 0,
          explain: 'Each open cell joins two states; B is in no open cell, so it stays on its own. Four classes, so the minimal machine has **4 states**. Note that B and E were split although both have output 1: B–E implies a crossed pair.',
        },
      },
      {
        title: 'A pair that justifies itself',
        md: 'Tap the open cell **A–D** and then **C–F** to see what each depends on.',
        check: { all: [is('preset', 'm7'), is('done', true)] },
        apply: { preset: 'm7', finish: true },
        latch: true,
        record: [{ key: 'min', label: 'States in the minimal machine', expect: 4, tolerance: 0, tolAbs: 0.1 }],
        question: {
          type: 'mcq',
          q: 'A–D is equivalent only if C–F is, and C–F only if A–D is. Why may we still merge both pairs?',
          choices: [
            'Nothing ever crossed either cell: no input sequence leads from them to states with different outputs, so the two pairs really are equivalent',
            'Circular dependencies are always resolved by merging the pair that comes first in the alphabet',
            'We may not; the chart is inconclusive and the pairs must be tested by simulation',
            'Because A and D have the same output, which is enough on its own',
          ],
          answer: 0,
          explain: 'A cell is crossed only when an input sequence separates the pair. A cycle of pairs that only point at each other can never be reached by a cross, so all pairs in it are equivalent.',
        },
      },
      {
        title: 'What did the merge save?',
        md: 'Machine M had 7 states; the minimal machine has 4. Work out the flip-flops each needs with a binary state code.',
        record: [
          { key: 'ff7', label: 'Flip-flops for 7 states', expect: 3, tolerance: 0, tolAbs: 0.1 },
          { key: 'ff4', label: 'Flip-flops for 4 states', expect: 2, tolerance: 0, tolAbs: 0.1 },
        ],
        question: {
          type: 'tf',
          q: 'Merging states always reduces the number of flip-flops.',
          answer: false,
          explain: 'Only when the count drops past a power of two: $\\lceil \\log_2 n \\rceil$ is 3 for 5 to 8 states. Going from 7 to 5 states keeps 3 flip-flops — but the next-state logic usually still gets simpler, because there are fewer states to decode and more unused codes to use as don’t-cares.',
        },
      },
      {
        title: 'Equal-pair detector (Moore)',
        md: 'Choose **Equal-pair detector (7 states)**. Its output is 1 after two equal inputs in a row; the states remember the last two inputs. Run the chart to the end (**Finish**) and record the result.',
        check: { all: [is('preset', 'pairs'), is('done', true)] },
        apply: { preset: 'pairs', finish: true },
        latch: true,
        record: [
          { key: 'pairsEq', label: 'Equivalent pairs', expect: 2, tolerance: 0, tolAbs: 0.1 },
          { key: 'pairsMin', label: 'States in the minimal machine', expect: 5, tolerance: 0, tolAbs: 0.1 },
        ],
        question: {
          type: 'mcq',
          q: 'The chart merges B (“saw 0”) with F (“saw 10”), and C (“saw 1”) with E (“saw 01”). What do the states in each pair have in common?',
          choices: [
            'The same last input, and output 0 — that is all the machine needs to remember',
            'They were reached by the same number of inputs',
            'They have the same state code',
            'Nothing; the merge is a coincidence of this chart',
          ],
          answer: 0,
          explain: 'What the machine does from now on depends only on the most recent input, and a Moore state also fixes the present output. “Saw 0” and “saw 10” both end in 0 and both have output 0, so the present and the future look the same from both.',
        },
      },
      {
        title: 'The same task as a Mealy machine',
        md: 'Choose **Mealy equal-pair detector (5 states)**, where the output belongs to the arrows and depends on the input. Run the chart to the end.',
        check: { all: [is('preset', 'mealy'), is('done', true)] },
        apply: { preset: 'mealy', finish: true },
        latch: true,
        record: [{ key: 'mealyMin', label: 'States in the minimal Mealy machine', expect: 3, tolerance: 0, tolAbs: 0.1 }],
        question: {
          type: 'mcq',
          q: 'The minimal Moore machine needs 5 states, the minimal Mealy machine 3. Why?',
          choices: [
            'A Mealy output can use the present input, so the machine only has to remember the last input; a Moore machine also needs states that say “the output is now 1”',
            'Mealy machines need no flip-flops',
            'The implication chart works better for Mealy machines',
            'The Mealy machine detects a different pattern',
          ],
          answer: 0,
          explain: 'In the Mealy machine the output is 1 on the arrow where the new input equals the remembered one. Start, “last input 0” and “last input 1” are enough. The Moore version needs extra states D and G whose output is 1.',
        },
      },
      {
        title: 'Your results',
        md: 'Your measurements:',
        table: {
          rows: [
            ['Cells in a 7-state chart', 'cells', ''],
            ['Crossed in the first pass (machine M)', 'out', ''],
            ['Crossed after the second pass', 'p1', ''],
            ['Crossed at the end', 'p2', ''],
            ['Minimal states, machine M', 'min', ''],
            ['Minimal states, Moore detector', 'pairsMin', ''],
            ['Minimal states, Mealy detector', 'mealyMin', ''],
          ],
        },
      },
    ],
    conclusion:
      'An implication chart finds every pair of equivalent states: cross the pairs with different outputs, then keep crossing pairs that lead to crossed pairs until a pass changes nothing. The open cells join states into classes; each class becomes one state. Machine M shrank from 7 to 4 states and from 3 to 2 flip-flops. Pairs that only depend on each other are equivalent — nothing can ever separate them. The same task can also need different numbers of states as a Moore or a Mealy machine.',
  });

  /* ================================================================ hazards */
  const SOP = { scene: 'sop', auto: false, A: 1, B: 1, D: 1, consensus: false, tInv: 1, t1: 1.5, t2: 1.5, tOut: 1.5 };
  const sopReady = [is('scene', 'sop'), is('A', 1), is('B', 1), is('D', 1)];

  EL.lab({
    id: 'hazard-lab',
    subcategory: 'state-machines',
    lesson: 'asynchronous-circuits',
    title: 'Catching static hazards on a logic analyzer',
    level: 'advanced',
    minutes: 30,
    intro:
      'The circuit $F = A\\overline{C} + B\\,C\\,D$ should keep F = 1 when A = B = D = 1, whatever C does. A logic analyzer triggered on every change of C shows that it does not always. You will measure the false pulse, predict its width from the gate delays, watch it move to the other edge, and remove it — first fragilely, by matching delays, then properly, with the consensus term. Finally you will find the matching static-0 hazard in a product of sums.',
    objectives: [
      'Produce a static-1 hazard and measure the width of the glitch',
      'Predict the glitch width from the delays of the two paths from C to F',
      'Explain why matching delays is not a dependable cure',
      'Remove static-1 and static-0 hazards with the consensus term',
    ],
    equipment: ['Gate-level circuit with adjustable gate delays', 'Karnaugh map of the function', 'Logic analyzer triggered on input changes'],
    sim: { id: 'hazard-scope', params: { scene: 'sop', auto: false } },
    steps: [
      {
        title: 'Catch the glitch',
        md: 'Choose the **SOP** circuit, set **A = B = D = 1** and switch off **Toggle C every 12 ns**. Keep the delays at their starting values (NOT 1 ns, P₁ 1.5 ns, P₂ 1.5 ns, output 1.5 ns) and the consensus term off. Press **Toggle C** until C has gone from 1 to 0 at least once. The analyzer shows the moment of the change.',
        check: { all: sopReady.concat([is('consensus', false), near('tInv', 1), near('t1', 1.5), near('t2', 1.5), { key: 'glitches', op: 'gte', value: 1 }, is('lastKind', 'static-1')]) },
        apply: Object.assign({}, SOP, { C: 1, toggle: 1 }),
        latch: true,
        hint: 'If no glitch appears, check that A, B and D are all 1 — the K-map shows the current cell with a ring. The glitch comes when C **falls**.',
        record: [{ key: 'w1', label: 'Glitch width', unit: 'ns', expect: 1, tolerance: 0, tolAbs: 0.1 }],
        question: {
          type: 'mcq',
          q: 'When C falls with A = B = D = 1, which product term holds F = 1 before the change and which after?',
          choices: ['Before: B·C·D; after: A·C̄', 'Before: A·C̄; after: B·C·D', 'A·C̄ holds F all the time', 'Neither: F really is 0 for a moment in the truth table'],
          answer: 0,
          explain: 'With C = 1 only BCD is 1; with C = 0 only AC̄ is 1. In the K-map these are two adjacent 1-cells covered by **different** groups — the signature of a static-1 hazard. BCD switches off after P₂ (1.5 ns), but AC̄ only switches on after the NOT and P₁ (1 + 1.5 = 2.5 ns): for 1 ns both terms are 0.',
        },
      },
      {
        title: 'Slow the inverter',
        md: 'Set the **NOT delay to 2 ns** and make C fall again. The two paths from C to the OR gate now differ by more.',
        check: { all: sopReady.concat([is('consensus', false), near('tInv', 2), near('t1', 1.5), near('t2', 1.5), { key: 'glitches', op: 'gte', value: 1 }, is('lastEdge', 'falling')]) },
        apply: Object.assign({}, SOP, { tInv: 2, C: 1, toggle: 1 }),
        latch: true,
        record: [{ key: 'w2', label: 'Glitch width', unit: 'ns', expect: 2, tolerance: 0, tolAbs: 0.1 }],
        question: {
          type: 'numeric',
          q: 'Predict the width of the glitch when C falls for a NOT delay of 1 ns, P₁ delay 2 ns and P₂ delay 1 ns.',
          answer: 2,
          unit: 'ns',
          tolerance: 0,
          calc: [{ expr: '1+2', label: 'A·C̄ turns on after the NOT and P₁', unit: 'ns' }, { expr: 'Ans-1', label: 'Minus the time B·C·D needs to turn off (P₂)' }],
          explain: 'AC̄ turns on after $t_{NOT} + t_1 = 1 + 2 = 3$ ns, BCD turns off after $t_2 = 1$ ns, so F is 0 for $3 - 1 = $ **2 ns**. The output gate delays the glitch but does not change its width.',
        },
      },
      {
        title: 'Move the glitch to the other edge',
        md: 'Set the NOT delay back to **1 ns** and make **P₂ slow: 3 ns**. Toggle C several times, in both directions, and look at which edge produces the glitch now. (*Trigger on glitches only* keeps the last glitch on the screen.)',
        check: { all: sopReady.concat([is('consensus', false), near('tInv', 1), near('t1', 1.5), near('t2', 3), { key: 'glitches', op: 'gte', value: 1 }, is('lastEdge', 'rising')]) },
        apply: Object.assign({}, SOP, { t2: 3, C: 0, toggle: 2 }),
        latch: true,
        record: [{ key: 'w3', label: 'Glitch width', unit: 'ns', expect: 0.5, tolerance: 0, tolAbs: 0.1 }],
        question: {
          type: 'mcq',
          q: 'Why does the glitch now appear when C **rises**?',
          choices: [
            'When C rises, AC̄ turns off after 1 + 1.5 = 2.5 ns but BCD only turns on after 3 ns, so for 0.5 ns no term holds F',
            'The NOT gate inverts the glitch',
            'A slow gate always produces glitches on rising edges',
            'The function itself has changed',
          ],
          answer: 0,
          explain: 'A static hazard needs one term to let go before the other takes over. Which edge suffers depends on which path is slower: here the BCD path is slower, so the hand-over from AC̄ to BCD (C rising) has the gap.',
        },
      },
      {
        title: 'Match the delays',
        md: 'Set **P₂ = 2.5 ns**, exactly the delay of the NOT gate plus P₁. Toggle C at least twice so that it rises and falls.',
        check: { all: sopReady.concat([is('consensus', false), near('tInv', 1), near('t1', 1.5), near('t2', 2.5), { key: 'cChanges', op: 'gte', value: 2 }, is('glitches', 0)]) },
        apply: Object.assign({}, SOP, { t2: 2.5, C: 1, toggle: 2 }),
        hint: 'The glitch counter restarts whenever you change the circuit or a delay, so after setting P₂ toggle C twice more.',
        question: {
          type: 'tf',
          q: 'Matching the two path delays is a dependable way to remove a static hazard in a real chip.',
          answer: false,
          explain: 'Try P₂ = 2.4 ns: a 0.1 ns glitch is back. Real gate delays vary with the chip, the supply voltage, the temperature and the load, so the paths will never stay exactly equal. A tiny glitch can still clock a flip-flop or flip an asynchronous circuit into the wrong state.',
        },
      },
      {
        title: 'Add the consensus term',
        md: 'Put P₂ back to **1.5 ns** and switch on **Add the consensus term**: a third gate computes $A\\,B\\,D$, the consensus of $A\\overline{C}$ and $B\\,C\\,D$. Toggle C at least twice. Then try any delays you like.',
        check: { all: sopReady.concat([is('consensus', true), near('tInv', 1), near('t1', 1.5), near('t2', 1.5), { key: 'cChanges', op: 'gte', value: 2 }, is('glitches', 0)]) },
        apply: Object.assign({}, SOP, { consensus: true, C: 1, toggle: 2 }),
        question: {
          type: 'mcq',
          q: 'Why does the term A·B·D cure the hazard for every choice of delays?',
          choices: [
            'It does not contain C, so it stays 1 while C changes and holds F = 1 during the hand-over',
            'It makes the OR gate faster',
            'It changes the function so that F no longer depends on C',
            'It delays C so that both paths match',
          ],
          answer: 0,
          explain: 'A·B·D is redundant in the truth table (it adds no new 1s), but in the K-map it bridges the two adjacent cells. With A = B = D = 1 it is 1 before, during and after the change of C, so the timing of the other two terms no longer matters.',
        },
      },
      {
        title: 'A static-0 hazard in a product of sums',
        md: 'Switch to the **POS** circuit $F = (A + C)(B + \\overline{C} + D)$ with **A = B = D = 0** and the consensus term **off**. Now F should stay **0** while C changes. Toggle C both ways.',
        check: { all: [is('scene', 'pos'), is('A', 0), is('B', 0), is('D', 0), is('consensus', false), { key: 'glitches', op: 'gte', value: 1 }, is('lastKind', 'static-0')] },
        apply: { scene: 'pos', auto: false, A: 0, B: 0, D: 0, consensus: false, tInv: 1, t1: 1.5, t2: 1.5, tOut: 1.5, C: 0, toggle: 2 },
        latch: true,
        hint: 'Choosing the POS circuit sets A, B and D to 0 for you; check that the consensus term is off.',
        record: [{ key: 'w4', label: 'Width of the 0 → 1 → 0 glitch', unit: 'ns', expect: 1, tolerance: 0, tolAbs: 0.1 }],
        question: {
          type: 'mcq',
          q: 'Which sum term is the consensus of (A + C) and (B + C̄ + D)?',
          choices: ['(A + B + D)', '(A + C + D)', '(B + D)', '(A + B + C)'],
          answer: 0,
          explain: 'The dual consensus theorem: $(X + Y)(\\overline{X} + Z)$ has consensus $(Y + Z)$. With $X = C$, $Y = A$ and $Z = B + D$ it is $(A + B + D)$, which is 0 while A = B = D = 0 and so holds F at 0.',
        },
      },
      {
        title: 'Cure the static-0 hazard',
        md: 'Switch the consensus term **on** and toggle C at least twice.',
        check: { all: [is('scene', 'pos'), is('A', 0), is('B', 0), is('D', 0), is('consensus', true), { key: 'cChanges', op: 'gte', value: 2 }, is('glitches', 0)] },
        apply: { scene: 'pos', auto: false, A: 0, B: 0, D: 0, consensus: true, C: 1, toggle: 2 },
        question: {
          type: 'tf',
          q: 'A two-level sum of products that contains every prime implicant has no static-1 hazards.',
          answer: true,
          explain: 'Any two adjacent 1-cells then lie inside one prime implicant, which holds the output while the one changing variable moves (the rule is for one input changing at a time). This is the classic recipe for hazard-free two-level logic — it costs extra gates, which is why only asynchronous circuits and clock or reset paths usually need it.',
        },
      },
      {
        title: 'Your results',
        md: 'Your glitch widths:',
        table: {
          rows: [
            ['SOP, default delays (C falls)', 'w1', 'ns'],
            ['SOP, NOT delay 2 ns', 'w2', 'ns'],
            ['SOP, P₂ = 3 ns (C rises)', 'w3', 'ns'],
            ['POS, static-0', 'w4', 'ns'],
          ],
        },
      },
    ],
    conclusion:
      'A static hazard appears where two adjacent K-map cells are covered by different terms: while one input changes, one term lets go before the other takes over, and the output glitches for roughly the difference of the two path delays. Which edge glitches depends on which path is slower. Matching delays only hides the glitch until the delays drift; the consensus term holds the output during the hand-over and cures the hazard for every delay. In a product of sums the same mechanism gives static-0 hazards, cured by the dual consensus sum.',
  });

  /* ================================================================ multilevel synthesis */
  EL.lab({
    id: 'multilevel-lab',
    subcategory: 'logic',
    lesson: 'multilevel-synthesis',
    title: 'Two levels or many? Measuring cost and delay',
    level: 'intermediate',
    minutes: 25,
    intro:
      'The same function can be built as a flat sum of products or as a deeper multilevel circuit. You will measure gates, literals, levels and delay for several forms of four functions, impose a fan-in limit, and see when depth helps and when it hurts. In this model a gate with n inputs takes 0.4 + 0.3n ns, a NOT takes 0.5 ns and an XOR 1.6 ns.',
    objectives: [
      'Compare the cost and delay of a flat sum of products and a factored form',
      'Measure the effect of a fan-in limit on gate count, levels and delay',
      'Explain the trade-off between literals and levels for factoring and decomposition',
      'Show that a balanced tree beats a chain of gates on delay',
    ],
    equipment: ['Gate-level drawings of several forms of the same function', 'Cost and delay table'],
    sim: { id: 'factoring-explorer', params: { preset: 'shared' } },
    steps: [
      {
        title: 'The flat sum of products',
        md: 'Choose the function **Common factors**, $F = A\\,C\\,E + A\\,D\\,E + B\\,C\\,E + B\\,D\\,E$, the **Flat SOP** form and fan-in limit **none**. Read the readouts.',
        check: { all: [is('preset', 'shared'), is('form', 'flat'), is('fanin', 0)] },
        apply: { preset: 'shared', form: 'flat', fanin: 0 },
        hint: 'The **Function** menu, the **Form** buttons and the **Fan-in limit** buttons are under the drawing.',
        record: [
          { key: 'fg', label: 'Gates', expect: 5, tolerance: 0, tolAbs: 0.1 },
          { key: 'fl', label: 'Literals', expect: 12, tolerance: 0, tolAbs: 0.1 },
          { key: 'fd', label: 'Delay', unit: 'ns', expect: 2.9, tolerance: 0, tolAbs: 0.05 },
        ],
      },
      {
        title: 'Factor it',
        md: 'Switch to the **Factored** form $F = (A + B)(C + D)\\,E$.',
        check: { all: [is('preset', 'shared'), is('form', 'factored'), is('fanin', 0)] },
        apply: { preset: 'shared', form: 'factored', fanin: 0 },
        record: [
          { key: 'ag', label: 'Gates', expect: 3, tolerance: 0, tolAbs: 0.1 },
          { key: 'al', label: 'Literals', expect: 5, tolerance: 0, tolAbs: 0.1 },
          { key: 'ad', label: 'Delay', unit: 'ns', expect: 2.3, tolerance: 0, tolAbs: 0.05 },
        ],
        question: {
          type: 'mcq',
          q: 'Both forms have two levels of gates, yet the factored form is faster here. Why?',
          choices: [
            'Its gates have fewer inputs (at most 3 instead of 4), and a gate’s delay grows with its number of inputs',
            'It has fewer literals, and every literal adds a fixed delay',
            'OR gates are always faster than AND gates',
            'It is not faster; the readout is rounded',
          ],
          answer: 0,
          explain: 'Flat: AND3 (1.3 ns) then OR4 (1.6 ns) = 2.9 ns. Factored: OR2 (1.0 ns) then AND3 (1.3 ns) = 2.3 ns. Narrow gates are faster — in CMOS because fewer transistors sit in series.',
        },
      },
      {
        title: 'Impose a fan-in limit of 2',
        md: 'Many cells and LUT structures only offer small gates. Choose fan-in limit **2** and look at the **Flat SOP** form: every wide gate becomes a tree of 2-input gates.',
        check: { all: [is('preset', 'shared'), is('form', 'flat'), is('fanin', 2)] },
        apply: { preset: 'shared', form: 'flat', fanin: 2 },
        record: [
          { key: 'f2g', label: 'Gates', expect: 11, tolerance: 0, tolAbs: 0.1 },
          { key: 'f2v', label: 'Levels', expect: 4, tolerance: 0, tolAbs: 0.1 },
        ],
        question: {
          type: 'numeric',
          q: 'How many 2-input gates replace one 8-input AND gate?',
          answer: 7,
          tolerance: 0,
          calc: '(8-1)/(2-1)',
          explain: 'Each 2-input gate combines two signals into one, reducing the count by one: from 8 signals to 1 takes **7** gates, whatever their arrangement.',
        },
      },
      {
        title: 'The factored form under the same limit',
        md: 'Keep fan-in limit **2** and switch to the **Factored** form.',
        check: { all: [is('preset', 'shared'), is('form', 'factored'), is('fanin', 2)] },
        apply: { preset: 'shared', form: 'factored', fanin: 2 },
        record: [
          { key: 'a2g', label: 'Gates', expect: 4, tolerance: 0, tolAbs: 0.1 },
          { key: 'a2v', label: 'Levels', expect: 3, tolerance: 0, tolAbs: 0.1 },
          { key: 'a2d', label: 'Delay', unit: 'ns', expect: 3, tolerance: 0, tolAbs: 0.05 },
        ],
        question: {
          type: 'tf',
          q: 'Under a fan-in limit of 2 the factored form wins on gates, levels and delay.',
          answer: true,
          explain: 'The flat form needs 11 gates in 4 levels (4.0 ns); the factored form 4 gates in 3 levels (3.0 ns). Once wide gates have to be split anyway, “two levels” is no longer two levels, and factoring is the better starting point.',
        },
      },
      {
        title: 'A multiplexer-like function, factored',
        md: 'Choose the function **Decomposition**, $F = A\\,B\\,D + C\\,D + \\overline{A}\\,\\overline{C}\\,E + \\overline{B}\\,\\overline{C}\\,E$ with fan-in limit **none**. First note the **Flat SOP** numbers in the table at the side, then switch to the **Factored** form.',
        check: { all: [is('preset', 'mux'), is('form', 'factored'), is('fanin', 0)] },
        apply: { preset: 'mux', form: 'factored', fanin: 0 },
        record: [
          { key: 'mfl', label: 'Literals, factored', expect: 8, tolerance: 0, tolAbs: 0.1 },
          { key: 'mfv', label: 'Levels, factored', expect: 4, tolerance: 0, tolAbs: 0.1 },
          { key: 'mfd', label: 'Delay, factored', unit: 'ns', expect: 4, tolerance: 0, tolAbs: 0.05 },
        ],
      },
      {
        title: 'Decompose it',
        md: 'Switch to the **Decomposed** form: $g = A\\,B + C$ and $F = g\\,D + \\overline{g}\\,E$. Each block now has only three inputs — a perfect fit for a 3-input look-up table.',
        check: { all: [is('preset', 'mux'), is('form', 'decomposed'), is('fanin', 0)] },
        apply: { preset: 'mux', form: 'decomposed', fanin: 0 },
        record: [
          { key: 'mdl', label: 'Literals, decomposed', expect: 5, tolerance: 0, tolAbs: 0.1 },
          { key: 'mdv', label: 'Levels, decomposed', expect: 5, tolerance: 0, tolAbs: 0.1 },
          { key: 'mdd', label: 'Delay, decomposed', unit: 'ns', expect: 4.5, tolerance: 0, tolAbs: 0.05 },
        ],
        question: {
          type: 'mcq',
          q: 'The flat SOP had 11 literals and 2.9 ns; decomposition gives 5 literals and 4.5 ns. Which statement sums up the trade-off?',
          choices: [
            'Multilevel forms usually save area (literals, gate inputs) at the price of more levels and delay',
            'Multilevel forms are always smaller and faster',
            'Fewer literals always means less delay',
            'Decomposition changes the function, so the numbers cannot be compared',
          ],
          answer: 0,
          explain: 'This is the central trade-off of multilevel synthesis. Synthesis tools therefore factor and decompose aggressively off the critical path, and flatten logic on it when speed matters.',
        },
      },
      {
        title: 'Parity: where two levels explode',
        md: 'Choose **4-bit parity** with fan-in limit **none**. Compare the **Flat SOP** form (one product per odd-weight minterm) with the **XOR tree**, then set the fan-in limit to **2** with the flat form selected.',
        check: { all: [is('preset', 'parity'), is('form', 'flat'), is('fanin', 2)] },
        apply: { preset: 'parity', form: 'flat', fanin: 2 },
        record: [
          { key: 'pg', label: 'Gates, flat SOP, fan-in 2', expect: 31, tolerance: 0, tolAbs: 0.1 },
          { key: 'pv', label: 'Levels, flat SOP, fan-in 2', expect: 5, tolerance: 0, tolAbs: 0.1 },
        ],
        question: {
          type: 'numeric',
          q: 'A flat SOP for the parity of n inputs needs one product for each minterm with an odd number of 1s. How many products does it need for n = 8?',
          answer: 128,
          tolerance: 0,
          calc: '2^8/2',
          explain: 'Half of the $2^8 = 256$ minterms have odd weight: **128** products of 8 literals each. No two of them can be combined in a K-map. The XOR tree needs only 7 two-input XOR gates.',
        },
      },
      {
        title: 'Tree or chain?',
        md: 'Choose **Wide AND (8 inputs)** with fan-in limit **2**. Compare the **Balanced tree** with the **Chain**, and leave the chain selected.',
        check: { all: [is('preset', 'wide'), is('form', 'chain'), is('fanin', 2)] },
        apply: { preset: 'wide', form: 'chain', fanin: 2 },
        record: [
          { key: 'cg', label: 'Gates, chain', expect: 7, tolerance: 0, tolAbs: 0.1 },
          { key: 'cv', label: 'Levels, chain', expect: 7, tolerance: 0, tolAbs: 0.1 },
        ],
        question: {
          type: 'numeric',
          q: 'The balanced tree also uses 7 gates but has only 3 levels. How many levels does a balanced tree of 2-input gates need for a 64-input AND?',
          answer: 6,
          tolerance: 0,
          calc: { expr: 'log(64)/log(2)', label: 'Levels: log₂ 64, rounded up', round: 'up' },
          explain: '$\\lceil \\log_2 64 \\rceil = 6$ levels, against 63 levels for a chain. Both use 63 gates: the shape, not the gate count, sets the delay.',
        },
      },
      {
        title: 'Your results',
        md: 'Your measurements:',
        table: {
          rows: [
            ['Flat SOP: gates', 'fg', ''],
            ['Flat SOP: literals', 'fl', ''],
            ['Flat SOP: delay', 'fd', 'ns'],
            ['Factored: gates', 'ag', ''],
            ['Factored: literals', 'al', ''],
            ['Factored: delay', 'ad', 'ns'],
            ['Flat SOP, fan-in 2: gates', 'f2g', ''],
            ['Factored, fan-in 2: gates', 'a2g', ''],
            ['Multiplexer, decomposed: literals', 'mdl', ''],
            ['Multiplexer, decomposed: delay', 'mdd', 'ns'],
            ['Parity, flat SOP, fan-in 2: gates', 'pg', ''],
            ['8-input AND chain: levels', 'cv', ''],
          ],
        },
      },
    ],
    conclusion:
      'Flat two-level logic is fast only while its gates stay narrow. Factoring shares literals and can be both smaller and faster; once a fan-in limit splits wide gates, the flat form loses its two-level advantage altogether. Decomposition cuts a function into small blocks that suit look-up tables, usually at the price of more levels. For associative operations such as AND and XOR, a balanced tree keeps the depth logarithmic, while a chain makes it linear.',
  });
})();
