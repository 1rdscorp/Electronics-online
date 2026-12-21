/* Digital → Logic gates & Boolean algebra — lesson: multilevel synthesis and optimization */
(function () {
  'use strict';
  const R = String.raw;
  const O = EL.optKit;
  const S = EL.logic2Kit.svg;
  const P = O.FACTOR_PRESETS;

  /* ------------------------------------------------------------------ figures */
  const inner = (svg) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const sizeOf = (svg) => {
    const m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
    return [Number(m[1]), Number(m[2])];
  };
  /** Panels side by side (wide) or stacked (narrow), each with a title. */
  function panels(list, nar, label) {
    const gap = 18;
    const th = 22;
    list.forEach((p) => ([p.w, p.h] = sizeOf(p.svg)));
    const W = nar ? Math.max(...list.map((p) => p.w)) : list.reduce((s, p) => s + p.w, 0) + gap * (list.length - 1);
    const H = nar ? list.reduce((s, p) => s + p.h + th, 0) + gap * (list.length - 1) : Math.max(...list.map((p) => p.h)) + th;
    let s = S.open(W, H, label);
    let x = 0;
    let y = 0;
    list.forEach((p) => {
      s += S.text(x + 4, y + 15, p.title, { size: 12.5, weight: 700, color: p.color || 'var(--c-ink)' });
      s += '<g transform="translate(' + x + ',' + (y + th + (nar ? 0 : (H - th - p.h) / 2)) + ')">' + inner(p.svg) + '</g>';
      if (nar) y += p.h + th + gap;
      else x += p.w + gap;
    });
    return s + S.close();
  }
  const LO = { colW: 96, stubW: 40, gateW: 42, pinGap: 16, vGap: 14 };

  function sharedFig(nar) {
    const flat = O.netSvg(P.shared.forms[0].net, Object.assign({ label: 'Flat SOP' }, LO));
    const fac = O.netSvg(P.shared.forms[1].net, Object.assign({ label: 'Factored' }, LO));
    return panels(
      [
        { svg: flat, title: 'Two-level: 5 gates, 12 literals' },
        { svg: fac, title: 'Factored: 3 gates, 5 literals', color: 'var(--c-accent)' },
      ],
      nar,
      'Two circuits for the same function. Left: four 3-input AND gates for ACE, ADE, BCE and BDE feeding a 4-input OR gate. Right: an OR of A and B, an OR of C and D, and a 3-input AND of the two OR outputs and E.'
    );
  }

  /** Decomposition: two small blocks, each a 3-input function. */
  function decompFig() {
    const W = 430;
    const H = 162;
    let s = S.open(W, H, 'Functional decomposition: a block g computes AB + C from inputs A, B and C; a second block computes F = gD + g-bar E from g, D and E. Each block has three inputs.');
    const box = (x, y, w, h, title, sub) => S.rect(x, y, w, h, { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1.8, rx: 8 }) + S.text(x + w / 2, y + h / 2 - 2, title, { anchor: 'middle', size: 13, weight: 700 }) + S.text(x + w / 2, y + h / 2 + 15, sub, { anchor: 'middle', size: 11, color: 'var(--c-muted)' });
    s += box(90, 26, 110, 84, 'g = AB + C', '3 inputs');
    s += box(270, 26, 110, 84, 'F = gD + ḡE', '3 inputs');
    [['A', 44], ['B', 68], ['C', 92]].forEach(([n, y]) => {
      s += S.arrow(46, y, 90, y);
      s += S.text(40, y + 4, n, { anchor: 'end', size: 12.5, weight: 700 });
    });
    s += S.arrow(200, 68, 270, 68, { color: 'var(--c-accent)' });
    s += S.text(235, 61, 'g', { anchor: 'middle', size: 13, weight: 700, color: 'var(--c-accent)' });
    [['D', 44], ['E', 92]].forEach(([n, y]) => {
      const yy = y < 68 ? 12 : 126;
      s += S.poly([[226, yy], [252, yy], [252, y], [262, y]]);
      s += S.arrow(252, y, 270, y);
      s += S.text(220, yy + 4.5, n, { anchor: 'end', size: 12.5, weight: 700 });
    });
    s += S.arrow(380, 68, 414, 68);
    s += S.text(418, 72, 'F', { size: 13, weight: 700 });
    s += S.text(W / 2, H - 4, 'each block fits a 3-input look-up table', { anchor: 'middle', size: 11, color: 'var(--c-muted)', weight: 600 });
    return s + S.close();
  }

  /** NAND circuit to analyze. */
  const NAND_NET = { out: 'G4', gates: { G1: { type: 'NAND', ins: ['A', 'B'], tag: 'P₁' }, G2: { type: 'NAND', ins: ['C', 'D'], tag: 'P₂' }, G3: { type: 'NAND', ins: ['G1', 'E'], tag: 'P₃' }, G4: { type: 'NAND', ins: ['G3', 'G2'], tag: 'F' } } };
  function analysisFig() {
    return O.netSvg(NAND_NET, Object.assign({ label: 'A NAND circuit: P1 = NAND(A, B), P2 = NAND(C, D), P3 = NAND(P1, E), F = NAND(P3, P2)', gateLabels: true }, LO, { colW: 104 }));
  }
  /** The factored function as NOR–NOR. */
  const NOR_NET = { out: 'G3', gates: { G1: { type: 'NOR', ins: ['A', 'B'] }, G2: { type: 'NOR', ins: ['C', 'D'] }, G3: { type: 'NOR', ins: ['G1', 'G2', '~E'] } } };
  function norFig() {
    return O.netSvg(NOR_NET, Object.assign({ label: 'NOR–NOR circuit: NOR of A and B, NOR of C and D, and a 3-input NOR of those two outputs and E-bar' }, LO));
  }

  /* ------------------------------------------------------------------ lesson */
  EL.lesson({
    id: 'multilevel-synthesis',
    subcategory: 'logic',
    title: 'Multilevel synthesis and optimization',
    summary: 'Why the minimal two-level sum of products is not always the best circuit, and how factoring, functional decomposition and NAND/NOR conversion produce smaller multilevel circuits — trading literals and gates against levels of delay, the way synthesis tools do.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Explain why fan-in limits, look-up-table sizes and area make two-level circuits impractical for many functions',
      'Factor an expression and decompose a function into smaller sub-functions, and count the cost before and after',
      'Compare circuits by gates, literals, gate inputs and levels, and relate levels to delay',
      'Convert a multilevel AND/OR circuit to NAND or NOR gates and analyze a multilevel circuit back to an expression',
      'Describe the main steps a synthesis tool performs: netlist generation, gate optimization and technology mapping',
    ],
    references: [
      { book: 'brown', where: 'Chapter 8, sections 8.1 Multilevel Synthesis (factoring, functional decomposition, NAND and NOR networks) and 8.2 Analysis of Multilevel Circuits; Chapter 10, section 10.1 Synthesis' },
      { book: 'mano', where: 'Chapter 3, section 3-2 Technology Mapping' },
    ],
    tags: ['multilevel synthesis', 'factoring', 'functional decomposition', 'fan-in', 'literal count', 'gate input cost', 'technology mapping', 'NAND', 'NOR', 'synthesis'],
    blocks: [
      {
        type: 'text',
        md:
          'A [[Karnaugh map]] gives the cheapest **two-level** circuit: one level of AND gates feeding one OR gate (or the dual). Two levels are fast — every signal passes through just two gates — and for small functions they are hard to beat. But they have limits:\n\n' +
          '* **[[Fan-in]]**. A gate with many inputs is slow and large. In CMOS, an $n$-input NAND has $n$ transistors in series; beyond about four inputs it is better to build a tree of smaller gates. A sum of eight 4-literal products cannot be built as drawn.\n' +
          '* **[[Look-up table|Look-up tables]]**. An FPGA implements logic in LUTs with a fixed number of inputs, typically 4 to 6. A function of seven variables does not fit in one LUT, however few products it has.\n' +
          '* **Repetition**. Two-level forms often repeat the same sub-expression in many products, and each repeat costs gates and wires.\n\n' +
          '**Multilevel synthesis** builds circuits with more than two levels of gates to save area and to fit the available building blocks. The price is usually extra delay — and choosing the right balance is the art.',
      },

      { type: 'text', md: '## Factoring' },
      {
        type: 'text',
        md: 'Take $F = A\\,C\\,E + A\\,D\\,E + B\\,C\\,E + B\\,D\\,E$. It is already a minimal sum of products: no K-map group can be made larger. Yet every product contains $E$, and the rest is a product of two sums in disguise. The distributive law, applied in reverse, pulls the common parts out — that is [[Factoring|factoring]]:',
      },
      {
        type: 'formula',
        tex: R`F = E\,(A\,C + A\,D + B\,C + B\,D) \\ \quad = E\,(A\,(C + D) + B\,(C + D)) \\ \quad = (A + B)(C + D)\,E`,
        caption: 'Twelve literals in four products shrink to five literals in three gates.',
        where: [
          ['A \\dots E', 'input variables'],
          ['F', 'the output; every form has the same truth table'],
        ],
      },
      { type: 'figure', svg: sharedFig(false), svgNarrow: sharedFig(true), caption: 'The same function before and after factoring. Both have two levels here, so factoring saved area without costing speed — the narrower gates are even a little faster.' },
      {
        type: 'text',
        md:
          'To compare circuits we need **cost measures**. The usual ones are counted on the circuit, not the expression:\n\n' +
          '* **gates** — every gate counts once (inverters on inputs are often ignored when both polarities of each input are available);\n' +
          '* **[[Literal|literals]]** — appearances of input variables, i.e. connections from the inputs into the logic;\n' +
          '* **gate inputs** — all input pins together, including those fed by other gates; a good estimate of wiring and transistor count;\n' +
          '* **levels** — the largest number of gates on any path from an input to the output, a rough measure of delay.',
      },
      {
        type: 'table',
        caption: 'The function $F$ above in both forms, and the 4-input parity function as a sum of minterms and as a tree of XOR gates. Widest = most inputs on one gate; delay of the slowest path in the model used in this lesson: a gate takes 0.4 ns + 0.3 ns per input, an XOR 1.6 ns, a NOT 0.5 ns.',
        head: ['Circuit', 'Gates', 'Literals', 'Gate inputs', 'Widest', 'Levels', 'Delay'],
        rows: [
          ['$F$ as flat SOP', '5', '12', '16', '4', '2', '2.9 ns'],
          ['$F$ factored', '3', '5', '7', '3', '2', '2.3 ns'],
          ['Parity, 8 minterms', '9', '32', '40', '8', '2', '4.4 ns'],
          ['Parity, XOR tree', '3', '4', '6', '2', '2', '3.2 ns'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Factor $G = P\\,Q\\,R + P\\,Q\\,S + P\\,T$ as far as you can. How many literals does the factored form have?',
          answer: 5,
          tolerance: 0,
          explain: '$G = P\\,(Q\\,R + Q\\,S + T) = P\\,(Q\\,(R + S) + T)$: the literals are $P, Q, R, S, T$ — five, against eight in the sum of products.',
        },
      },

      { type: 'text', md: '## Fan-in limits and gate trees' },
      {
        type: 'text',
        md: 'When a gate needs more inputs than the technology allows, it is split into a tree of smaller gates of the same kind (AND, OR and XOR are associative, so the grouping does not matter). A **balanced** tree keeps the levels low; a **chain**, where each gate adds one more input, is just as cheap but much slower.',
      },
      {
        type: 'formula',
        tex: R`N_{gates} = \lceil \frac{n - 1}{k - 1} \rceil \qquad L_{tree} = \lceil \log_k n \rceil`,
        caption: 'An $n$-input AND, OR or XOR from $k$-input gates. Each $k$-input gate reduces the number of signals by $k - 1$. For $n = 8$, $k = 2$: 7 gates in 3 levels (a chain would need 7 levels).',
        where: [
          ['n', 'number of inputs of the wide gate'],
          ['k', 'largest fan-in allowed'],
          ['N_{gates}', 'number of $k$-input gates needed'],
          ['L_{tree}', 'number of levels of a balanced tree'],
        ],
      },
      {
        type: 'sim',
        id: 'factoring-explorer',
        caption: 'Switch between the forms of each function and watch the table. Then set a fan-in limit: the flat sum of products grows the most, because its wide gates turn into trees. The colored path is the slowest one.',
      },

      { type: 'text', md: '## Functional decomposition' },
      {
        type: 'text',
        md:
          'Factoring rearranges an expression. [[Functional decomposition|Functional decomposition]] goes further: it looks for a **new signal** that captures part of the function, so that the rest can be written in terms of that signal. Consider',
      },
      {
        type: 'formula',
        tex: R`F = A\,B\,D + C\,D + \overline{A}\,\overline{C}\,E + \overline{B}\,\overline{C}\,E`,
        caption: 'A minimal sum of products of five variables: 4 products, 11 literals. As a whole it needs a 5-input LUT.',
        where: [['A \\dots E', 'input variables']],
      },
      {
        type: 'text',
        md:
          'Write the truth table with $A, B, C$ choosing a column and $D, E$ choosing a row. Each of the eight columns is one of only **two** patterns: either $F = D$ (columns $A\\,B\\,C$ = 001, 011, 101, 110, 111) or $F = E$ (columns 000, 010, 100). So $A$, $B$ and $C$ matter only through *which* pattern they select — one bit of information. Call that bit $g$: it is 1 exactly in the first group of columns, which is $g = A\\,B + C$. Then',
      },
      {
        type: 'formula',
        tex: R`g = A\,B + C \qquad F = g\,D + \overline{g}\,E`,
        caption: 'The decomposed form: two 3-input functions in series. In a 4-input-LUT FPGA it takes two LUTs instead of a function that does not fit in one. As gates: 5 literals instead of 11 — but more levels.',
        where: [
          ['g', 'the new intermediate signal, a function of $A, B, C$ only'],
          ['F', 'now a function of $g$, $D$ and $E$ — a 2-to-1 multiplexer with select $g$'],
        ],
      },
      { type: 'figure', svg: decompFig(), caption: 'The decomposition as two blocks. Finding such a split by hand is guesswork; synthesis tools search for them systematically.' },
      {
        type: 'callout',
        kind: 'note',
        title: 'Factoring versus decomposition',
        md: 'Both produce multilevel circuits. **Factoring** uses the algebra of the expression you have (common literals and sub-expressions). **Decomposition** finds new intermediate functions, possibly ones that never appear as a sub-expression of the original, like $g$ above whose complement is hidden in two different products. In this example the factored form $(A\\,B + C)\\,D + (\\overline{A} + \\overline{B})\\,\\overline{C}\\,E$ needs 8 literals; the decomposition reuses $g$ for both halves and needs 5.',
      },

      { type: 'text', md: '## Multilevel NAND and NOR circuits' },
      {
        type: 'text',
        md:
          'Real libraries prefer NAND and NOR gates ([universal gates lesson](#lesson-universal-gates)). A two-level AND–OR circuit becomes NAND–NAND, and OR–AND becomes NOR–NOR, by [[Bubble pushing|bubble pushing]]. The same works for any number of levels: if the levels **alternate** AND, OR, AND, OR…, add a bubble pair on every wire between levels and every gate becomes a NAND (or NOR). Where two gates of the same kind follow each other, or an input enters at an odd level, the bubble pair cannot be absorbed and you need an inverter — or the complemented input.\n\n' +
          'The factored $F = (A + B)(C + D)\\,E$ is a product of sums, so it maps straight to NOR–NOR. The single literal $E$ enters the output NOR complemented:',
      },
      { type: 'figure', svg: norFig(), caption: '$F = \\overline{\\overline{A + B} + \\overline{C + D} + \\overline{E}} = (A + B)(C + D)\\,E$ by De Morgan: three NOR gates, two levels.' },
      {
        type: 'text',
        md: 'For the decomposed multiplexer, $g = A\\,B + C$ becomes $g = \\text{NAND}(\\text{NAND}(A, B), \\overline{C})$ and $F = \\text{NAND}(\\text{NAND}(g, D), \\text{NAND}(\\overline{g}, E))$, with one inverter to make $\\overline{g}$: five NANDs and a NOT.',
      },

      { type: 'text', md: '## Analyzing a multilevel circuit' },
      {
        type: 'text',
        md: 'Going the other way — from a circuit back to its function — is a matter of bookkeeping: label every gate output, write each label as an expression of its inputs, working from the inputs toward the output, and simplify at the end.',
      },
      { type: 'figure', svg: analysisFig(), caption: 'A three-level NAND circuit with its internal signals labeled.' },
      {
        type: 'example',
        title: 'What does this NAND circuit compute?',
        problem: 'Find $F$ as a sum of products.',
        steps: [
          'First level: $P_1 = \\overline{A\\,B}$ and $P_2 = \\overline{C\\,D}$.',
          'Second level: $P_3 = \\overline{P_1\\,E} = \\overline{P_1} + \\overline{E} = A\\,B + \\overline{E}$ (De Morgan, then $\\overline{\\overline{A\\,B}} = A\\,B$).',
          'Output: $F = \\overline{P_3\\,P_2} = \\overline{P_3} + \\overline{P_2} = \\overline{A\\,B + \\overline{E}} + C\\,D$.',
          'Simplify the first part with De Morgan: $\\overline{A\\,B + \\overline{E}} = \\overline{A\\,B}\\cdot E = (\\overline{A} + \\overline{B})\\,E$.',
        ],
        answer: '$F = \\overline{A}\\,E + \\overline{B}\\,E + C\\,D$ — 4 NAND gates and 3 levels for a function whose two-level form needs 4 gates and 2 levels.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'A shortcut for NAND circuits',
        md: 'Count the levels from the output: a NAND at an **odd** level (1, 3, …) acts as an OR of its complemented inputs, a NAND at an **even** level as an AND. Inputs that enter at an odd level appear complemented in the result — here $E$ enters at level 2, so it appears true; $A$ and $B$ enter at level 3 and appear complemented.',
      },

      { type: 'text', md: '## Cost against speed' },
      {
        type: 'text',
        md:
          'Every transformation above saved literals; several cost levels. The decomposed multiplexer has 5 literals but 5 levels (counting the inverter), against 11 literals and 2 levels for the flat form, and in the delay model of the explorer its slowest path is 4.5 ns against 2.9 ns. Which is better depends on the goal:\n\n' +
          '* when the path is not [[Critical path|critical]], take the smallest circuit;\n' +
          '* on the critical path, keep few levels and narrow gates — sometimes by *duplicating* logic or flattening it back toward two levels;\n' +
          '* in an FPGA, count LUTs and LUT levels rather than gates: a sub-function with up to $k$ inputs costs one LUT whatever its gate count.',
      },
      {
        type: 'steps',
        title: 'What a synthesis tool does',
        items: [
          { title: 'Netlist generation', md: 'The HDL code is translated into a network of generic logic: Boolean equations, adders, multiplexers and flip-flops, without regard to the target.' },
          { title: 'Gate optimization', md: 'Technology-independent clean-up and restructuring: remove redundant logic, find common sub-expressions shared by several outputs, factor, decompose, flatten where speed matters. The cost functions are literals or gate inputs, under delay constraints.' },
          { title: 'Technology mapping', md: 'The optimized network is covered with the cells that really exist: gates of a standard-cell library for an ASIC (NAND, NOR, AOI cells…), or LUTs of a given size for an FPGA. Each cover has an area and a delay.' },
          { title: 'Timing-driven iteration', md: 'After placement and routing the real delays are known; paths that miss the clock target are restructured, sped up with larger cells, or duplicated.' },
        ],
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'Why you still learn this by hand',
        md: 'Nobody factors a 32-bit adder by hand today; the [[Synthesis|synthesis]] tool does. But the tool optimizes what you describe, under the constraints you give it. Knowing how factoring, decomposition and mapping trade area for speed lets you write HDL that synthesizes well, read the timing reports, and recognize when a different architecture would help more than any optimization could.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A design meets its area budget but one path is too slow. Which change is most likely to help that path?',
          choices: [
            'Flatten the logic on that path toward fewer levels, even if it costs more gates',
            'Factor the logic on that path to save more literals',
            'Replace the balanced gate trees on that path with chains',
            'Decompose the logic on that path into more, smaller blocks',
          ],
          answer: 0,
          explain: 'Delay grows with the number of levels (and gate width). Factoring and decomposition usually add levels; chains are the slowest tree shape. Spending area to cut levels is the usual fix for a critical path.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'Two-level SOP is fast but can need impossible **fan-in**, overflow a **LUT**, and repeat sub-expressions.',
          '**Factoring** pulls common literals out: $A\\,C\\,E + A\\,D\\,E + B\\,C\\,E + B\\,D\\,E$ becomes $(A + B)(C + D)\\,E$ — 12 literals become 5.',
          '**Functional decomposition** introduces a new signal: $F = g\\,D + \\overline{g}E$ with $g = A\\,B + C$ splits a 5-input function into two 3-input ones.',
          'An $n$-input gate from $k$-input gates needs $\\lceil (n - 1)/(k - 1) \\rceil$ gates in $\\lceil \\log_k n \\rceil$ levels as a balanced tree.',
          'Measure **cost** in gates, literals and gate inputs; measure **speed** in levels and path delay. Multilevel circuits usually trade one for the other.',
          'Alternating AND/OR levels convert to NAND or NOR by **bubble pushing**; to analyze a circuit, label every gate output and work from the inputs to the output.',
          'Synthesis tools generate a netlist, optimize it independently of technology, then **map** it onto the cells or LUTs of the target.',
        ],
      },
    ],
    quiz: [
      {
        type: 'multi',
        q: 'Why might a designer (or tool) prefer a multilevel circuit to the minimal two-level sum of products?',
        choices: [
          'The SOP needs gates with more inputs than the technology allows',
          'The function has more inputs than one look-up table',
          'Common sub-expressions can be shared, saving area',
          'Multilevel circuits always have fewer levels of delay',
        ],
        answer: [0, 1, 2],
        explain: 'Multilevel circuits save area and fit fan-in and LUT limits, but they usually have **more** levels, not fewer.',
      },
      {
        type: 'numeric',
        q: 'How many literals does $F = W\\,X\\,Y + W\\,X\\,Z + W\\,V$ have, and how many after factoring it as $W\\,(X\\,(Y + Z) + V)$? Enter the **saving** (literals before minus literals after).',
        answer: 3,
        tolerance: 0,
        calc: [{ expr: '3+3+2', label: 'Literals before: one per letter in each product' }, { expr: 'Ans-5', label: 'Minus the 5 literals of the factored form' }],
        explain: 'Before: 3 + 3 + 2 = 8 literals. After: $W, X, Y, Z, V$ = 5 literals. Saving: 3.',
      },
      {
        type: 'numeric',
        q: 'A 16-input AND function must be built from gates with at most 4 inputs. How many gates does a balanced tree need?',
        answer: 5,
        tolerance: 0,
        calc: '(16-1)/(4-1)',
        explain: '$\\lceil (16 - 1)/(4 - 1) \\rceil = 5$: four 4-input ANDs, then one more combining their outputs, in $\\log_4 16 = 2$ levels.',
      },
      {
        type: 'tf',
        q: 'Factoring an expression never changes its truth table.',
        answer: true,
        explain: 'Factoring applies the distributive law and other identities: the circuit changes, the function does not.',
      },
      {
        type: 'text',
        q: 'Factor $X\\,Y + X\\,Z$ into a product with as few literals as possible. (Write it like `A(B+C)`.)',
        answer: ['X(Y+Z)', 'X(Z+Y)', '(Y+Z)X', '(Z+Y)X', 'X (Y + Z)', 'X(Y + Z)', 'X·(Y+Z)', 'X*(Y+Z)', 'X.(Y+Z)', 'X (Y+Z)'],
        explain: 'Pull out the common literal: $X\\,(Y + Z)$ — three literals instead of four.',
      },
      {
        type: 'mcq',
        q: 'In functional decomposition of $F(A, B, C, D, E)$ with $A, B, C$ choosing the columns of the truth table, all eight columns turn out to be one of just two patterns. What does that tell you?',
        choices: [
          'F can be written as a function of D, E and one new signal g(A, B, C)',
          'F does not depend on A, B or C',
          'F is a two-level function',
          'F needs at least eight look-up tables',
        ],
        answer: 0,
        explain: 'Two different patterns means that $A, B, C$ only decide *which* pattern applies — one bit, the new signal $g$. Then $F = h(g, D, E)$.',
      },
      {
        type: 'match',
        q: 'Match each cost measure with what it counts.',
        pairs: [
          ['Literals', 'appearances of input variables'],
          ['Gate inputs', 'all gate input pins, including internal ones'],
          ['Levels', 'gates on the longest input-to-output path'],
          ['Fan-in', 'inputs of a single gate'],
        ],
        explain: 'Literals and gate inputs measure size; levels measure speed; fan-in is the width of a single gate, limited by the technology.',
      },
      {
        type: 'order',
        q: 'Put the phases of logic synthesis in order.',
        items: ['Generate a netlist from the HDL', 'Optimize the logic independently of the technology', 'Map the logic onto library cells or LUTs', 'Restructure the paths that miss timing'],
        explain: 'Translate, optimize in generic form, cover with the real building blocks, then fix what timing analysis reports.',
      },
      {
        type: 'mcq',
        q: 'A circuit has a NAND gate at the output whose inputs are NAND gates fed directly by inputs. Which function does it compute?',
        choices: ['A sum of products (AND–OR)', 'A product of sums (OR–AND)', 'An XOR of the inputs', 'The complement of a sum of products'],
        answer: 0,
        explain: 'NAND–NAND is AND–OR with a bubble pair on each internal wire: the output NAND acts as an OR of complemented inputs, canceling the bubbles of the first-level NANDs.',
      },
      { type: 'gen', exercise: 'fanin-tree' },
    ],
  });
})();
