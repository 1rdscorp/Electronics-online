/* Digital → State machines — lesson: state minimization and state assignment */
(function () {
  'use strict';
  const R = String.raw;
  const O = EL.optKit;
  const S = EL.logic2Kit.svg;

  /* ------------------------------------------------------------------ figures */
  const inner = (svg) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');

  /** State diagram of a one-input Moore machine as an SVG string. */
  function machineSvg(M, W, H, o = {}) {
    const pos = o.pos || M.pos;
    const hints = o.hints || M.hints || {};
    const mx = o.mx || 34;
    const my = o.my || 30;
    const states = {};
    M.states.forEach((s) => {
      const [px, py] = pos[s];
      states[s] = { x: mx + px * (W - 2 * mx), y: my + py * (H - 2 * my), label: (o.names && o.names[s]) || s, sub: o.subs ? o.subs[s] : undefined, double: M.out[s] === '1', initial: s === M.states[0] ? Math.PI : undefined };
    });
    const edges = [];
    const seen = {};
    M.states.forEach((a) =>
      M.next[a].forEach((b, w) => {
        const k = a + '>' + b;
        if (seen[k]) {
          seen[k].label += ',' + w;
          return;
        }
        const e = { from: a, to: b, label: String(w) };
        seen[k] = e;
        edges.push(e);
      })
    );
    edges.forEach((e) => {
      if (e.from === e.to) {
        const A = states[e.from];
        e.loop = o.loops && o.loops[e.from] != null ? o.loops[e.from] : Math.atan2(A.y - H / 2, A.x - W / 2);
        return;
      }
      if (seen[e.to + '>' + e.from]) e.bend = 0.14;
      const hh = hints[e.from + '>' + e.to];
      if (hh && hh.bend != null) e.bend = hh.bend;
      if (hh && hh.side) e.side = hh.side;
    });
    return O.fsmSvg(W, H, { states, edges }, { r: o.r || 19, label: o.label });
  }

  /** Several SVG panels side by side (wide) or stacked (narrow), each with a title. */
  function panels(list, nar, label) {
    const gap = 14;
    const th = 22;
    const W = nar ? Math.max(...list.map((p) => p.w)) : list.reduce((s, p) => s + p.w, 0) + gap * (list.length - 1);
    const H = nar ? list.reduce((s, p) => s + p.h + th, 0) + gap * (list.length - 1) : Math.max(...list.map((p) => p.h)) + th;
    let s = S.open(W, H, label);
    let x = 0;
    let y = 0;
    list.forEach((p) => {
      s += S.text(x + 4, y + 15, p.title, { size: 12.5, weight: 700, color: p.color || 'var(--c-ink)' });
      s += '<g transform="translate(' + x + ',' + (y + th) + ')">' + inner(p.svg) + '</g>';
      if (nar) y += p.h + th + gap;
      else x += p.w + gap;
    });
    return s + S.close();
  }

  const PAIRS = O.MACHINES.pairs;
  const pairsSteps = O.partition(PAIRS);
  const pairsMin = O.merge(PAIRS, pairsSteps[pairsSteps.length - 1].blocks);
  function pairsFig(nar) {
    const subs = { A: 'start', B: 'saw 0', C: 'saw 1', D: '00', E: '01', F: '10', G: '11' };
    const a = machineSvg(PAIRS, 430, 260, { r: 23, mx: 50, subs, loops: { D: -Math.PI / 2, G: 0 }, label: 'Seven-state detector' });
    const b = machineSvg(pairsMin, 370, 260, { r: 23, mx: 40, pos: PAIRS.minPos, hints: PAIRS.minHints, names: { B: 'BF', C: 'CE' }, subs: { A: 'start', B: 'last 0', C: 'last 1', D: '00', G: '11' }, loops: { D: 0, G: 0 }, label: 'Five-state detector' });
    return panels(
      [
        { svg: a, w: 430, h: 260, title: 'Written straight from the specification: 7 states' },
        { svg: b, w: 370, h: 260, title: 'After minimization: 5 states', color: 'var(--c-accent)' },
      ],
      nar,
      'Two state diagrams of a detector whose output is 1 when the last two input bits were equal. The first has seven states, one for every history of up to two bits; the second has five, because the states that saw 0 and 10 were merged, and so were the states that saw 1 and 01.'
    );
  }

  /** The finished implication chart of machine M. */
  const M7 = O.MACHINES.m7;
  const IMP = O.implication(M7);
  function chartFig(nar) {
    const S7 = M7.states;
    const cw = 62;
    const ch = 46;
    const x0 = 30;
    const y0 = 8;
    const gw = cw * (S7.length - 1);
    const gh = ch * (S7.length - 1);
    const W = nar ? x0 + gw + 8 : x0 + gw + 236;
    const H = y0 + gh + 26 + (nar ? 112 : 0);
    const passOf = {};
    IMP.passes.forEach((ks, p) => ks.forEach((k) => (passOf[k] = p)));
    const col = ['var(--c-muted)', 'var(--c-warn)', 'var(--c-bad)'];
    let s = S.open(W, H, 'Implication chart of machine M: a triangle of cells, one for each pair of states. Twelve cells are crossed in the first pass because the outputs differ, four more in the second pass and two in the third. Cells A-D, C-F and E-G stay open: those pairs are equivalent.');
    for (let i = 1; i < S7.length; i++) {
      s += S.text(x0 - 8, y0 + (i - 1) * ch + ch / 2 + 4, S7[i], { anchor: 'end', size: 13, weight: 700 });
      for (let j = 0; j < i; j++) {
        const k = O.pairKey(S7[i], S7[j]);
        const c = IMP.cell[k];
        const x = x0 + j * cw;
        const y = y0 + (i - 1) * ch;
        const eq = !IMP.crossed.has(k);
        s += S.rect(x, y, cw, ch, { rx: 0, fill: eq ? 'var(--c-good);fill-opacity:0.16' : 'var(--c-panel)', color: 'var(--c-line)', width: 1 });
        if (!eq) {
          const p = passOf[k];
          const st = { color: col[p], width: p ? 2.2 : 1.4 };
          s += '<g style="opacity:' + (c.out ? 0.7 : 0.9) + '">' + S.line(x + 6, y + 5, x + cw - 6, y + ch - 5, st) + S.line(x + cw - 6, y + 5, x + 6, y + ch - 5, st) + '</g>';
        }
        if (!c.out) {
          // implied pairs on top of the cross, with a halo in the cell color so they stay readable
          const lines = c.implied.length ? c.implied.map((q) => q[0] + '–' + q[1]) : ['✓'];
          const halo = ';paint-order:stroke;stroke:var(--c-panel);stroke-width:4px;stroke-linejoin:round';
          lines.forEach((txt, n) => {
            const ty = y + ch / 2 + 4 + (n - (lines.length - 1) / 2) * 13;
            s += S.text(x + cw / 2, ty, txt, { anchor: 'middle', size: 11, mono: true, weight: 700, color: (eq ? 'var(--c-good)' : 'var(--c-ink)') + (eq ? '' : halo) });
          });
        }
      }
    }
    for (let j = 0; j < S7.length - 1; j++) s += S.text(x0 + j * cw + cw / 2, y0 + gh + 18, S7[j], { anchor: 'middle', size: 13, weight: 700 });
    const lx = nar ? x0 + 4 : x0 + gw + 24;
    const ly = nar ? y0 + gh + 36 : y0 + 20;
    [['first pass: outputs differ', col[0]], ['crossed in the second pass', col[1]], ['crossed in the third pass', col[2]]].forEach(([t, c], i) => {
      const yy = ly + i * 24;
      s += S.line(lx, yy - 6, lx + 12, yy + 6, { color: c, width: 2.2 }) + S.line(lx + 12, yy - 6, lx, yy + 6, { color: c, width: 2.2 });
      s += S.text(lx + 20, yy + 4, t, { size: 12 });
    });
    s += S.rect(lx, ly + 66, 12, 12, { rx: 2, fill: 'var(--c-good);fill-opacity:0.3', color: 'var(--c-good)', width: 1 });
    s += S.text(lx + 20, ly + 76, 'never crossed: equivalent', { size: 12 });
    return s + S.close();
  }

  const M7rows = M7.states.map((q) => [q, M7.next[q][0], M7.next[q][1], M7.out[q]]);

  /* ------------------------------------------------------------------ lesson */
  EL.lesson({
    id: 'state-minimisation',
    subcategory: 'state-machines',
    title: 'State minimization and assignment',
    summary: 'How to find and merge equivalent states with the partitioning method or an implication chart, and how the codes you give the states — binary, Gray, one-hot or a clever custom choice — change the cost and speed of the logic.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain when two states of a state machine are equivalent and why merging them is safe',
      'Minimize a completely specified state table with the partitioning method and with an implication chart',
      'Recognize why incompletely specified machines need more care (compatible states are not always mergeable together)',
      'Compare binary, Gray and one-hot state assignments by flip-flops, gates and literals, and use adjacency rules to choose better codes',
    ],
    references: [
      { book: 'brown', where: 'Chapter 6, section 6.2 State-Assignment Problem (6.2.1 One-Hot Encoding) and section 6.6 State Minimization (6.6.1 Partitioning Minimization Procedure, 6.6.2 Incompletely Specified FSMs)' },
      { book: 'mano', where: 'Chapter 4, section 4-5 Sequential Circuit Design (State Assignment)' },
    ],
    tags: ['state minimization', 'state reduction', 'equivalent states', 'partitioning', 'implication chart', 'state assignment', 'one-hot', 'Gray code'],
    blocks: [
      {
        type: 'text',
        md:
          'When you write a [[Finite state machine|state machine]] straight from a specification (see the [introduction](#lesson-fsm-intro) and the [design procedure](#lesson-fsm-design)), it is easy to give it more states than it needs. Take a detector whose output $z$ is 1 when the last two input bits were equal. The obvious design remembers the whole history of up to two bits: start, saw 0, saw 1, saw 00, saw 01, saw 10, saw 11 — seven states.\n\n' +
          'But look at what the machine must really know to do its job: only the **last bit**, and whether the bit before it was the same. "Saw 0" and "saw 10" both mean *the last bit was 0 and nothing matched yet*; from either one, a 0 gives a match and a 1 does not. No experiment at the input can ever tell them apart. They are **[[Equivalent states|equivalent states]]**, and so are "saw 1" and "saw 01".',
      },
      { type: 'figure', svg: pairsFig(false), svgNarrow: pairsFig(true), caption: 'The same detector before and after [[State minimization|state minimization]]. Double circles are states with $z = 1$. Merging B with F and C with E changes nothing that can be observed at the output.' },
      {
        type: 'text',
        md:
          'Why bother? Fewer states can mean **fewer flip-flops** ($n$ states need $\\lceil \\log_2 n \\rceil$ of them in a binary code — 7 states need 3, but so do 5), and almost always **simpler next-state logic**: fewer rows, more unused codes to treat as [[Don’t-care|don’t-cares]], fewer transitions to test. A smaller machine is also easier to read and to verify.\n\n' +
          'Minimization is the first half of this lesson. The second half asks the next question: once you know the states, **which binary code** should each get? That choice can change the amount of logic by a factor of three or more.',
      },

      { type: 'text', md: '## Equivalent states' },
      {
        type: 'text',
        md:
          'Two states are equivalent when the machine produces **the same output sequence** from either of them, for **every** possible input sequence. Checking every sequence sounds impossible, but it reduces to a test you can apply one step at a time:',
      },
      {
        type: 'formula',
        tex: R`S_i \equiv S_j \iff z(S_i) = z(S_j) \\ \quad\text{and}\; N(S_i, w) \equiv N(S_j, w) \;\text{for every}\; w`,
        caption: 'The outputs must agree now, and the next states must again be equivalent — for each value of the input. (For a Mealy machine, $z$ must agree for every input value too.)',
        where: [
          ['S_i, S_j', 'two states of the machine'],
          ['z(S)', 'the output in state $S$'],
          ['N(S, w)', 'the next state from $S$ when the input is $w$'],
          ['\\equiv', 'is equivalent to'],
        ],
      },
      {
        type: 'text',
        md:
          'The definition refers to itself — the next states must be equivalent too — so you cannot decide a pair in one look. Both methods below start from the easy part (states with **different outputs** are certainly *not* equivalent) and then keep separating states whose successors have been separated, until nothing changes. Equivalence is transitive: if $A \\equiv B$ and $B \\equiv C$ then $A \\equiv C$, so the equivalent states fall into neat groups, and each group becomes one state.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'In a Moore machine, states P and Q both have output 1. P goes to R on $w = 0$ and to S on $w = 1$; Q goes to S on $w = 0$ and to R on $w = 1$. R has output 0 and S has output 1. True or false: P and Q are equivalent.',
          answer: false,
          explain: 'Same output now, but not the same successors: on $w = 0$, P goes to R (output 0) and Q goes to S (output 1). The input sequence 0 tells them apart one step later.',
        },
      },

      { type: 'text', md: '## The partitioning method' },
      {
        type: 'steps',
        title: 'Partitioning, step by step',
        items: [
          { title: 'Start with one block', md: '$P_1$ = all states in one block: so far nothing has been told apart.' },
          { title: 'Split by output', md: '$P_2$: put states with the same output (for a Mealy machine: the same output row) in the same block. States in different blocks are certainly not equivalent.' },
          { title: 'Split by successors', md: 'For each state, write down **which block** each of its next states is in (one block number per input value). Inside every block, states with the same list stay together; the others split off. This gives $P_3$.' },
          { title: 'Repeat', md: 'Number the blocks of the new partition and do the previous step again, giving $P_4$, $P_5$, …' },
          { title: 'Stop when nothing splits', md: 'When $P_{k+1} = P_k$, the blocks are the classes of equivalent states. Replace each block by one state and redirect the transitions.' },
        ],
      },
      {
        type: 'text',
        md: 'Here is a seven-state Moore machine with one input $w$. It has no obvious meaning — which is typical of a table produced by a careless design or by a tool — so the method has to do all the work.',
      },
      {
        type: 'table',
        caption: 'State table of machine M (Moore output $z$)',
        head: ['Present state', 'Next state, $w = 0$', 'Next state, $w = 1$', 'Output $z$'],
        rows: M7rows,
      },
      {
        type: 'example',
        title: 'Minimizing machine M by partitioning',
        problem: 'Find the equivalent states of machine M and the minimal state table.',
        steps: [
          '$P_1 = \\mathrm{(ABCDEFG)}$.',
          'Split by output: $z = 0$ in A, C, D, F and $z = 1$ in B, E, G. So $P_2 = \\mathrm{(ACDF)(BEG)}$. Call the blocks 1 and 2.',
          'Successor blocks under $P_2$, as (block for $w = 0$, block for $w = 1$): A → D, F = (1, 1); C → B, D = (2, 1); D → A, C = (1, 1); F → B, A = (2, 1). In the other block B → E, F = (2, 1); E → G, A = (2, 1); G → E, A = (2, 1). Block 1 splits into (AD) and (CF); block 2 stays. $P_3 = \\mathrm{(AD)(CF)(BEG)}$.',
          'Renumber: 1 = (AD), 2 = (CF), 3 = (BEG). A → (1, 2) and D → (1, 2); C → (3, 1) and F → (3, 1); but B → E, F = (3, 2) while E → G, A = (3, 1) and G → E, A = (3, 1). B splits off: $P_4 = \\mathrm{(AD)(CF)(B)(EG)}$.',
          'Renumber again and repeat: A and D still agree, C and F still agree, E → G, A and G → E, A both give (EG-block, AD-block). Nothing splits, so $P_5 = P_4$ and we stop.',
          'Merge each block into one state, named after its first member: A (= A, D), B, C (= C, F), E (= E, G). From the original rows: A: $w = 0$ → D = A, $w = 1$ → F = C. B: → E, → F = C. C: → B, → D = A. E: → G = E, → A.',
        ],
        answer: '4 states instead of 7. Minimal table — A: 0 → A, 1 → C, z = 0; B: 0 → E, 1 → C, z = 1; C: 0 → B, 1 → A, z = 0; E: 0 → E, 1 → A, z = 1.',
      },
      {
        type: 'sim',
        id: 'state-partition',
        caption: 'The partitioning method animated on machine M: each step colors the blocks, then tints every next-state entry with the color of the block it lands in. Rows whose color pattern differs from the rest of their block split off. Switch to the seven-state equal-pair detector or to a Mealy machine to see it again.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Why it always stops',
        md: 'Every step either splits at least one block or changes nothing. A machine with $n$ states cannot have more than $n$ blocks, so after at most $n - 1$ splitting steps the partition must repeat. When a step changes nothing, the next one cannot change anything either: the lists it compares are exactly the same.',
      },

      { type: 'text', md: '## The implication chart' },
      {
        type: 'text',
        md:
          'The [[Implication chart|implication chart]] reaches the same answer pair by pair. Draw a triangle of cells, one for every pair of states (B–A, C–A, C–B, …). Then:\n\n' +
          '1. **Cross** every cell whose two states have different outputs.\n' +
          '2. In each remaining cell, write the pairs of next states that must be equivalent for this pair to be equivalent — the **implied pairs**. A cell whose next states are identical (or just swap the pair itself) gets a ✓: nothing more is required.\n' +
          '3. Make a pass over the chart: cross every cell that lists an implied pair whose own cell is already crossed.\n' +
          '4. Repeat passes until one adds no new cross. Every cell still open is an equivalent pair.',
      },
      { type: 'figure', svg: chartFig(false), svgNarrow: chartFig(true), caption: 'The finished chart of machine M. Each open cell shows its implied pairs. The second pass crosses A–C, A–F, C–D and D–F because each needs a pair with different outputs (such as B–D); the third pass crosses B–E and B–G because they need A–F. The open cells A–D, C–F and E–G give the same classes as partitioning: (AD)(CF)(EG)(B).' },
      {
        type: 'text',
        md:
          'Notice cells A–D and C–F: A–D needs C–F, and C–F needs A–D. The two conditions only refer to each other, so no pass can ever cross them — and that is exactly what equivalence means: whatever input you apply, the two copies keep stepping in lock-step without ever producing different outputs.\n\n' +
          'Partitioning is quicker by hand for big tables; the chart shows *why* each pair was separated, and it adapts more easily to machines with unspecified entries.',
      },
      {
        type: 'sim',
        id: 'implication-chart',
        caption: 'Do the chart yourself: click a cell to cross it. The sim refuses a cross you cannot justify yet. **Next pass** does one pass for you; the hint toggle marks every cell that can be crossed now.',
      },
      {
        type: 'reveal',
        title: 'Incompletely specified machines',
        md:
          'Real specifications often leave entries open: an input combination that cannot occur in some state, or an output nobody looks at. Such a table has **don’t-care** entries, and pairs of states are now called **compatible** when they agree wherever both are specified.\n\n' +
          'Compatibility is *not* transitive. Suppose P has output 0, Q has output "–" (don’t care) and R has output 1, with the same next states. P is compatible with Q (choose 0 for Q) and Q with R (choose 1 for Q), but P and R can never be merged. So you cannot simply take the open cells of the chart and lump everything together; you must choose a set of **compatible classes** that covers every state, where each class is compatible pairwise and its implied classes are also in the set. Different choices of the don’t-cares can give different, and differently sized, results — finding the smallest one is a much harder problem than for completely specified machines, and tools use heuristics.',
      },

      { type: 'text', md: '## State assignment' },
      {
        type: 'text',
        md:
          'Once the states are fixed, each needs a binary code: this is [[State assignment|state assignment]]. Below, the minimized equal-pair detector is renamed A (start), B (last input 0), C (last input 1), D (two 0s in a row, $z = 1$) and E (two 1s in a row, $z = 1$). Five states need at least three flip-flops, and there are many ways to give them codes:',
      },
      {
        type: 'formula',
        tex: R`k = \lceil \log_2 n \rceil \qquad N_{\text{assign}} = \frac{(2^k)!}{(2^k - n)!}`,
        caption: 'Minimum number of flip-flops, and the number of ways to give $n$ states different $k$-bit codes. For $n = 5$, $k = 3$: $8 \\cdot 7 \\cdot 6 \\cdot 5 \\cdot 4 = 6720$ assignments.',
        where: [
          ['n', 'number of states'],
          ['k', 'number of state flip-flops (binary or Gray code)'],
          ['N_{\\text{assign}}', 'number of different assignments of $k$-bit codes'],
        ],
      },
      {
        type: 'text',
        md:
          'Many of those assignments are just relabelings of each other (swapping two bits, or inverting one), but the rest really differ in cost. The usual families are:\n\n' +
          '* **Binary** — states numbered 000, 001, 010, … in the order you happened to write them. Fewest flip-flops, but the logic is a matter of luck.\n' +
          '* **Gray** — consecutive states get codes that differ in one bit. Good for machines that run around a ring of states, like a counter or the crosswalk controller of the [design lesson](#lesson-fsm-design).\n' +
          '* **[[One-hot encoding|One-hot]]** — one flip-flop per state, exactly one of them 1. More flip-flops, but every next-state equation can be written by inspection and is a small two-level function.\n' +
          '* **Custom** — codes chosen so that related states are **adjacent** (differ in one bit), which lets K-map groups grow.',
      },
      {
        type: 'table',
        caption: 'The five-state detector with D flip-flops, unused codes as don’t-cares, complemented inputs available. AND = product terms of two or more literals.',
        head: ['Assignment (A, B, C, D, E)', 'Flip-flops', 'AND + OR gates', 'Literals'],
        rows: [
          ['Binary: 000, 001, 010, 011, 100', '3', '4 + 3', '13'],
          ['Gray: 000, 001, 011, 010, 110', '3', '10 + 3', '25'],
          ['One-hot: 10000, 01000, …, 00001', '5', '10 + 5', '22'],
          ['Best of all 6720: 000, 001, 010, 101, 110', '3', '2 + 1', '7'],
        ],
      },
      {
        type: 'text',
        md:
          'Gray codes are *worse* here than plain binary: this machine does not walk around a ring, so making A–B–C–D–E adjacent in that order helps nothing. The best assignment gives',
      },
      {
        type: 'formula',
        tex: R`Y_2 = y_0\,\overline{w} + y_1\,w \qquad Y_1 = w \qquad Y_0 = \overline{w} \qquad z = y_2`,
        caption: 'With A = 000, B = 001, C = 010, D = 101, E = 110: $y_1$ simply stores the last input, $y_0$ is 1 when the last input was 0, and $y_2$ says "the last two inputs were equal". The codes match the meaning of the states.',
        where: [
          ['y_2 y_1 y_0', 'present-state bits (flip-flop outputs)'],
          ['Y_2 Y_1 Y_0', 'next-state bits (flip-flop D inputs)'],
          ['w, z', 'input and output of the detector'],
        ],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Rules of thumb for good codes',
        md:
          'Try to give **adjacent codes** (one bit apart) to:\n\n' +
          '1. states that go to the **same next state** for the same input — here B and D both go to C on $w = 1$ (001, 101), and C and E both go to B on $w = 0$ (010, 110);\n' +
          '2. the next states of **one** state (the two successors of A);\n' +
          '3. states with the **same output**.\n\n' +
          'Rule 1 matters most. The rules can conflict, so they guide a search rather than replace it; tools try many assignments and keep the cheapest.',
      },
      {
        type: 'sim',
        id: 'state-assignment-explorer',
        caption: 'Choose an encoding and compare the equations and costs. With **Custom**, give each state a code and try to beat binary; **Search all assignments** tries all 6720.',
      },
      {
        type: 'example',
        title: 'One-hot equations by inspection',
        problem: 'Give the one-hot next-state equations of the five-state detector (flip-flops $y_A \\dots y_E$).',
        steps: [
          'In a one-hot machine the flip-flop of state X must be 1 after the clock exactly when the machine moves into X. So $Y_X$ is an OR with one term per arrow into X: (present state) · (input condition of the arrow).',
          'Arrows into B (input 0) come from A, C and E: $Y_B = y_A\\overline{w} + y_C\\overline{w} + y_E\\overline{w}$. Into C (input 1) from A, B and D: $Y_C = y_A w + y_B w + y_D w$.',
          'Into D: from B and D on 0, $Y_D = y_B\\overline{w} + y_D\\overline{w}$. Into E: from C and E on 1, $Y_E = y_C w + y_E w$.',
          'No arrow enters A, so $Y_A = 0$: A is only ever entered by **reset**, which must set $y_A = 1$ and clear the others. The output is the OR of the states where $z = 1$: $z = y_D + y_E$.',
        ],
        answer: '$Y_A = 0$, $Y_B = (y_A + y_C + y_E)\\,\\overline{w}$, $Y_C = (y_A + y_B + y_D)\\,w$, $Y_D = (y_B + y_D)\\,\\overline{w}$, $Y_E = (y_C + y_E)\\,w$, $z = y_D + y_E$.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Binary or custom codes', md: 'Fewest flip-flops — matters in an ASIC or a small CPLD. The next-state logic depends heavily on the codes and can be deep and wide; every next-state bit may depend on every state bit.' },
          { title: 'One-hot', md: 'One flip-flop per state, which an [[FPGA]] has in abundance. Each next-state function only looks at the states with arrows into it, so the logic is shallow and fast, easy to write and easy to change. Unused codes are illegal, so the machine needs a proper reset (or a variant where the start state is all zeros).' },
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Cost and speed go together',
        md: 'Fewer literals mean fewer and narrower gates, which usually also means fewer [[gate delay|gate delays]] between the state register and its own inputs. That path sets the shortest possible clock period, so a good assignment can make a machine both smaller and faster. See [multilevel synthesis](#lesson-multilevel-synthesis) for how tools trade the two.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A controller has 11 states. How many flip-flops does a binary (or Gray) assignment need, and how many does one-hot need? Enter the **difference** (one-hot minus binary).',
          answer: 7,
          tolerance: 0,
          calc: [{ expr: 'log(11)/log(2)', label: 'Binary: log₂ 11, rounded up', round: 'up' }, { expr: '11-4', label: 'One-hot (11) minus binary (4)' }],
          explain: 'Binary: $\\lceil \\log_2 11 \\rceil = 4$ flip-flops (8 < 11 ≤ 16). One-hot: 11 flip-flops. Difference 11 − 4 = 7.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'Two states are **equivalent** if no input sequence can make them give different outputs: same outputs now, and equivalent next states for every input.',
          '**Partitioning**: split by output, then repeatedly split blocks whose states lead into different blocks; stop when a step changes nothing. Each final block becomes one state.',
          'The **implication chart** does the same per pair: cross pairs with different outputs, then pairs that imply a crossed pair, until a pass adds nothing. Open cells are equivalent pairs.',
          'With don’t-cares, states are only **compatible**, and compatibility is not transitive — merging needs a careful choice of classes.',
          'A machine with $n$ states needs $\\lceil \\log_2 n \\rceil$ flip-flops in binary or Gray code and $n$ in **one-hot**; one-hot logic is written by inspection and is shallow.',
          'The **state assignment** can change the logic cost several times over. Give adjacent codes to states with common next states, common predecessors and equal outputs.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which statement defines **equivalent states** of a completely specified state machine?',
        choices: [
          'Starting from either state, every input sequence produces the same output sequence',
          'The two states have the same output',
          'The two states have the same next states',
          'The two states have codes that differ in one bit',
        ],
        answer: 0,
        explain: 'Equivalence is about observable behavior from that state on, for every input sequence. Equal outputs alone are not enough, and identical next states are sufficient (with equal outputs) but not necessary.',
      },
      {
        type: 'tf',
        q: 'In the partitioning method you may stop as soon as one step produces the same partition as the step before.',
        answer: true,
        explain: 'The next step compares exactly the same block lists, so it cannot split anything either. The partition is final.',
      },
      {
        type: 'order',
        q: 'Put the steps of the partitioning method in order.',
        items: [
          'Put all states in one block',
          'Split the states by their outputs',
          'Split each block by the blocks its states’ successors lie in',
          'Repeat the successor test until nothing splits',
          'Replace each block by a single state',
        ],
        explain: 'Outputs first (states with different outputs can never be equivalent), then successor tests until the partition stops changing, then merge.',
      },
      {
        type: 'text',
        q: 'In an implication chart, what do you do to the cell of a pair whose implied pair is already crossed? (one word)',
        answer: ['cross', 'cross it', 'cross out', 'mark', 'x'],
        explain: 'If the next states for some input are known not to be equivalent, the pair cannot be equivalent either, so its cell is crossed too. Passes continue until no new cell is crossed.',
      },
      {
        type: 'mcq',
        q: 'In an implication chart, cell P–Q lists only the implied pair R–S, and cell R–S lists only P–Q. Neither is crossed by the outputs. What can you conclude after all passes?',
        choices: [
          'Both pairs are equivalent',
          'Both pairs must be crossed',
          'Nothing: the chart cannot decide',
          'Only one of the two pairs is equivalent',
        ],
        answer: 0,
        explain: 'Each pair only depends on the other, and no output difference can ever reach them, so neither cell gets crossed. Open cells are equivalent pairs — just like A–D and C–F in machine M.',
      },
      {
        type: 'numeric',
        q: 'A minimized machine has 9 states. How many flip-flops does a binary state assignment need?',
        answer: 4,
        tolerance: 0,
        calc: { expr: 'log(9)/log(2)', label: 'log₂ 9, rounded up', round: 'up' },
        explain: '$\\lceil \\log_2 9 \\rceil = 4$: three flip-flops give only 8 codes.',
      },
      {
        type: 'multi',
        q: 'Which statements about **one-hot** encoding are true?',
        choices: [
          'It uses one flip-flop per state',
          'Each next-state equation can be written by inspection of the arrows into the state',
          'It always needs fewer gates than a binary encoding',
          'It is popular in FPGAs, which have many flip-flops',
          'It needs only $\\lceil \\log_2 n \\rceil$ flip-flops',
        ],
        answer: [0, 1, 3],
        explain: 'One-hot spends flip-flops ($n$ of them) to get simple, shallow logic: $Y_X$ is an OR over the arrows into X. It is not always cheaper in gates — for the five-state detector a good 3-bit assignment needs fewer.',
      },
      {
        type: 'match',
        q: 'Match each term with its meaning.',
        pairs: [
          ['Partitioning', 'repeatedly splitting groups of states until they stop changing'],
          ['Implication chart', 'a triangle of state pairs, crossed when they cannot be equivalent'],
          ['State assignment', 'choosing a binary code for every state'],
          ['Compatible states', 'states that agree wherever both are specified'],
        ],
        explain: 'Partitioning and the implication chart both find equivalent states; state assignment comes after minimization; compatibility replaces equivalence when the table has don’t-cares.',
      },
      {
        type: 'mcq',
        q: 'For an incompletely specified machine, P is compatible with Q and Q is compatible with R. Which is right?',
        choices: [
          'P and R may still be incompatible, so the three cannot necessarily be merged into one state',
          'P, Q and R can always be merged into one state',
          'P and R are always compatible as well',
          'Q must be removed from the machine',
        ],
        answer: 0,
        explain: 'Compatibility is not transitive: Q’s don’t-cares may be filled one way to match P and another way to match R. You must pick classes that are compatible pairwise.',
      },
      { type: 'gen', exercise: 'state-min-count' },
    ],
  });
})();
