/* Lesson: Kirchhoff’s laws (Analog → DC circuits). */
(function () {
  /* The two-source circuit used in the worked examples, drawn as theme-aware inline SVG.
     kind: 'branch' (branch-current arrows) or 'mesh' (mesh-current loops). */
  function circuitSvg(kind) {
    const ink = 'var(--c-ink)', mut = 'var(--c-muted)', an = 'var(--c-analog)', ac = 'var(--c-accent)';
    const xL = 70, xM = 220, xR = 370, yT = 60, yB = 200, yMid = 130;
    const o = [];
    const ln = (x1, y1, x2, y2, c, w) => o.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" style="stroke:' + (c || ink) + ';stroke-width:' + (w || 2) + ';stroke-linecap:round"/>');
    const tx = (x, y, s, opt) => {
      opt = opt || {};
      o.push('<text x="' + x + '" y="' + y + '" text-anchor="' + (opt.a || 'middle') + '" style="font:' + (opt.b ? '600 ' : '') + (opt.sz || 14) + 'px system-ui,sans-serif;fill:' + (opt.c || ink) + '">' + s + '</text>');
    };
    const zig = (pts) => o.push('<polyline points="' + pts.map((p) => p.join(',')).join(' ') + '" style="fill:none;stroke:' + ink + ';stroke-width:2;stroke-linejoin:round"/>');
    const tri = (x, y, dx, dy, c) => {
      const nx = -dy, ny = dx;
      const p = [[x + dx * 7, y + dy * 7], [x - dx * 5 + nx * 5, y - dy * 5 + ny * 5], [x - dx * 5 - nx * 5, y - dy * 5 - ny * 5]];
      o.push('<polygon points="' + p.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ') + '" style="fill:' + c + '"/>');
    };
    const hRes = (x1, x2, y) => {
      const pts = [[x1, y]];
      const n = 6, step = (x2 - x1) / n;
      for (let k = 0; k < n; k++) pts.push([x1 + step * (k + 0.5), y + (k % 2 ? 7 : -7)]);
      pts.push([x2, y]);
      zig(pts);
    };
    const vRes = (x, y1, y2) => {
      const pts = [[x, y1]];
      const n = 6, step = (y2 - y1) / n;
      for (let k = 0; k < n; k++) pts.push([x + (k % 2 ? 7 : -7), y1 + step * (k + 0.5)]);
      pts.push([x, y2]);
      zig(pts);
    };
    const battery = (x) => {
      ln(x, yT, x, yMid - 6); ln(x, yMid + 6, x, yB);
      ln(x - 15, yMid - 6, x + 15, yMid - 6, ink, 2.5);
      ln(x - 8, yMid + 6, x + 8, yMid + 6, ink, 4);
    };
    // wires and parts
    battery(xL); battery(xR);
    ln(xL, yT, 115, yT); hRes(115, 175, yT); ln(175, yT, 265, yT); hRes(265, 325, yT); ln(325, yT, xR, yT);
    ln(xL, yB, xR, yB);
    ln(xM, yT, xM, 100); vRes(xM, 100, 160); ln(xM, 160, xM, yB);
    o.push('<circle cx="' + xM + '" cy="' + yT + '" r="4.5" style="fill:' + ink + '"/>');
    o.push('<circle cx="' + xM + '" cy="' + yB + '" r="4.5" style="fill:' + ink + '"/>');
    ln(xM, yB, xM, yB + 10); ln(xM - 12, yB + 10, xM + 12, yB + 10); ln(xM - 7, yB + 15, xM + 7, yB + 15); ln(xM - 2.5, yB + 20, xM + 2.5, yB + 20);
    // labels
    tx(xL - 22, yMid - 2, 'V₁', { a: 'end', b: 1 }); tx(xL - 22, yMid + 15, '10 V', { a: 'end', sz: 12, c: mut });
    tx(xR + 22, yMid - 2, 'V₂', { a: 'start', b: 1 }); tx(xR + 22, yMid + 15, '5 V', { a: 'start', sz: 12, c: mut });
    tx(xL + 18, yMid - 10, '+', { a: 'start', sz: 13, c: mut }); tx(xR - 18, yMid - 10, '+', { a: 'end', sz: 13, c: mut });
    tx(145, yT - 16, 'R₁', { b: 1 }); tx(145, yT + 26, '1 kΩ', { sz: 12, c: mut });
    tx(295, yT - 16, 'R₃', { b: 1 }); tx(295, yT + 26, '1 kΩ', { sz: 12, c: mut });
    tx(xM + 16, yMid - 2, 'R₂', { a: 'start', b: 1 }); tx(xM + 16, yMid + 14, '2 kΩ', { a: 'start', sz: 12, c: mut });
    tx(xM, yT - 14, 'A', { b: 1 });
    tx(xM + 18, yB + 20, 'B (0 V)', { a: 'start', sz: 12, c: mut });
    if (kind === 'branch') {
      tri(196, yT, 1, 0, an); tx(196, yT - 12, 'I₁', { b: 1, c: an });
      tri(244, yT, -1, 0, an); tx(244, yT - 12, 'I₃', { b: 1, c: an });
      tri(xM, 84, 0, 1, an); tx(xM - 12, 90, 'I₂', { a: 'end', b: 1, c: an });
    } else {
      [[145, 'a'], [295, 'b']].forEach(([cx, nm]) => {
        const cy = 140, r = 27, a0 = -120 * Math.PI / 180, a1 = 150 * Math.PI / 180;
        const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
        o.push('<path d="M' + p0[0].toFixed(1) + ',' + p0[1].toFixed(1) + ' A' + r + ',' + r + ' 0 1 1 ' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + '" style="fill:none;stroke:' + ac + ';stroke-width:2"/>');
        tri(p1[0], p1[1], -Math.sin(a1), Math.cos(a1), ac);
        o.push('<text x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle" style="font:600 15px system-ui,sans-serif;fill:' + ac + '">I<tspan dy="4" style="font-size:11px">' + nm + '</tspan></text>');
      });
    }
    return '<svg viewBox="0 0 440 236" width="440" height="236" role="img" aria-label="Two-source circuit: V1 and R1 on the left, R2 in the middle, R3 and V2 on the right">' + o.join('') + '</svg>';
  }

  EL.lesson({
    id: 'kirchhoffs-laws',
    subcategory: 'dc-circuits',
    title: 'Kirchhoff’s laws',
    summary: 'Two conservation laws that solve any circuit: currents at a node, voltages around a loop.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'State Kirchhoff’s current law and Kirchhoff’s voltage law and explain where they come from',
      'Identify the nodes, branches and loops of a circuit',
      'Walk a loop with a consistent sign convention',
      'Solve a two-source circuit with the branch-current method',
      'Solve the same circuit faster with the node-voltage method',
      'Set up and solve mesh-current equations for a two-loop circuit',
    ],
    references: [
      { book: 'grob', where: 'Chapter 9, Kirchhoff’s Laws (sections 9-1 to 9-5)' },
      { book: 'floyd', where: 'Chapter 4, section 4-6 Kirchhoff’s Voltage Law; Chapter 5, section 5-5 Kirchhoff’s Current Law' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.17 Kirchhoff’s Laws)' },
    ],
    tags: ['KCL', 'KVL', 'node voltage', 'mesh current', 'branch current', 'network analysis'],
    blocks: [
      { type: 'text', md:
        'Series and parallel rules only work when parts are neatly in series or in parallel. Put two batteries in a circuit, or cross-link a few resistors, and they run out. Two simple laws, found by Gustav Kirchhoff in 1845, still work — on **every** circuit.\n\n' +
        '* **Current law (KCL):** think of water pipes meeting at a joint. Whatever flows in must flow out; water does not appear or disappear inside the joint. Charge behaves the same at a circuit [[node]].\n' +
        '* **Voltage law (KVL):** think of a circular hiking trail. However much you climb and descend on the way, when you are back at the parking lot you are at the same height you started from. Voltage is electrical “height”, so the rises and drops around any [[loop]] cancel out.' },
      { type: 'table', caption: 'The vocabulary you need for circuit analysis.',
        head: ['Term', 'Meaning', 'In the circuit below'],
        rows: [
          ['[[Node]]', 'A connection point; everything joined by plain wire is one node', 'A, B (and the tops of the two sources)'],
          ['[[Branch]]', 'A path between two nodes carrying one current', 'V₁–R₁, R₂, R₃–V₂'],
          ['[[Loop]]', 'Any closed path', 'left, right and outer loop'],
          ['[[Mesh current|Mesh]]', 'A loop with no other loop inside it (a “window”)', 'left window, right window'],
        ] },

      { type: 'text', md: '## The two laws' },
      { type: 'formula', tex: '\\Sigma I_{in} = \\Sigma I_{out} \\quad\\quad \\text{or} \\quad\\quad \\Sigma I = 0', caption: 'Kirchhoff’s current law (KCL) — at any node.',
        where: [['\\Sigma I_{in}', 'sum of currents flowing into the node, A'], ['\\Sigma I_{out}', 'sum of currents flowing out of it, A'], ['\\Sigma I = 0', 'same law, counting currents in as + and out as −']] },
      { type: 'formula', tex: '\\Sigma V = 0', caption: 'Kirchhoff’s voltage law (KVL) — around any closed loop.',
        where: [['\\Sigma V', 'sum of all voltage rises (+) and drops (−) met while walking once around the loop, V']] },
      { type: 'text', md:
        'KCL is conservation of **charge**; KVL is conservation of **energy** (a coulomb that goes around a loop and comes back to its start has gained and lost the same energy). Neither depends on what the parts are — they hold for resistors, sources, diodes, anything.' },
      { type: 'steps', title: 'Walking a loop: the sign rules', items: [
        { title: 'Pick a direction', md: 'Clockwise or counterclockwise — it does not matter, but stick to it for the whole loop.' },
        { title: 'Sources', md: 'Crossing a source from − to + is a **rise**: write $+V$. From + to − is a drop: $-V$.' },
        { title: 'Resistors', md: 'Walking **with** the (assumed) current through a resistor is a **drop**: $-IR$. Walking against it is a rise: $+IR$.' },
        { title: 'Back at the start', md: 'Set the sum to zero. That is one equation.' },
      ] },
      { type: 'sim', id: 'kvl-loop', params: { focus: 'tour' }, title: 'Walk the loops',
        caption: 'The marker walks each loop while the elevator tracks its potential: up across a source, down across each resistor, and always back to the start. Then the node view checks KCL at A.' },
      { type: 'callout', kind: 'tip', title: 'Make a current go backward', md:
        'In the animation, lower $V_2$ to less than two-thirds of $V_1$ (below 8 V while $V_1$ is 12 V). $V_2$ is now lower than the voltage at node A, so $I_3$ turns negative: current really flows *into* $V_2$’s + terminal, as if $V_1$ were charging it, and the walk’s signs flip on their own. KVL and KCL still balance exactly. Raise $V_2$ above 1.5 × $V_1$ instead and it is $I_1$ that reverses.' },

      { type: 'text', md:
        '## Method 1: branch currents\n\n' +
        'The most direct method is the [[branch-current method]]. Give every branch its own unknown current with a **guessed** direction, then write as many independent equations as there are unknowns: KCL at all nodes but one, and KVL around enough loops to cover every branch.\n\n' +
        'We will solve the circuit below with all three methods. It is the same circuit as in the animation, with $V_1$ = 10 V and $V_2$ = 5 V.' },
      { type: 'figure', svg: circuitSvg('branch'),
        caption: 'Branch currents with guessed directions: $I_1$ and $I_3$ flow into node A, $I_2$ flows down through $R_2$.' },
      { type: 'example', title: 'Branch-current method',
        problem: 'Find $I_1$, $I_2$ and $I_3$ in the circuit above ($V_1$ = 10 V, $V_2$ = 5 V, $R_1$ = 1 kΩ, $R_2$ = 2 kΩ, $R_3$ = 1 kΩ).',
        steps: [
          'KCL at node A (in = out): $I_1 + I_3 = I_2$.',
          'KVL, left loop, clockwise from B: up through $V_1$ (+10), with $I_1$ through $R_1$, down with $I_2$ through $R_2$: $10 - 1I_1 - 2I_2 = 0$. (Resistances in kΩ give currents in mA.)',
          'KVL, right loop, counterclockwise from B: up through $V_2$ (+5), with $I_3$ through $R_3$, down through $R_2$: $5 - 1I_3 - 2I_2 = 0$.',
          'From the loops: $I_1 = 10 - 2I_2$ and $I_3 = 5 - 2I_2$. Put them into KCL: $15 - 4I_2 = I_2$, so $I_2$ = **3 mA**.',
          'Then $I_1$ = 10 − 6 = **4 mA** and $I_3$ = 5 − 6 = **−1 mA**.',
          'The minus sign is not an error: the real $I_3$ is 1 mA flowing the **other way** — out of node A and into $V_2$’s + terminal. (The larger source is charging the smaller one.)',
        ],
        answer: '$I_1$ = 4 mA, $I_2$ = 3 mA, $I_3$ = −1 mA (i.e. 1 mA from A toward $V_2$).' },
      { type: 'callout', kind: 'tip', title: 'Guess freely', md:
        'You never need to know the real directions in advance. Guess, solve, and let the signs tell you: a negative current just flows opposite to your arrow. Keep the guessed direction in every equation that uses that current.' },

      { type: 'text', md:
        '## Method 2: node voltages\n\n' +
        'Three unknowns for a circuit with one interesting node is a lot of algebra. The [[node-voltage method]] uses the node voltages as the unknowns instead. Choose a reference node (ground, here B), name each other unknown node voltage, write every branch current with Ohm’s law in terms of those voltages, and apply KCL. Here there is only **one** unknown, $V_A$:' },
      { type: 'formula', tex: '\\frac{V_1 - V_A}{R_1} + \\frac{V_2 - V_A}{R_3} = \\frac{V_A}{R_2}', caption: 'KCL at node A with every current written using Ohm’s law (currents in = current out).',
        where: [['V_A', 'voltage of node A relative to ground (B), V'], ['(V_1 - V_A)/R_1', 'current arriving through $R_1$, A'], ['V_A/R_2', 'current leaving down through $R_2$, A']] },
      { type: 'example', title: 'Node-voltage method',
        problem: 'Solve the same circuit for $V_A$, then find the branch currents.',
        steps: [
          'In kΩ and mA: $(10 - V_A)/1 + (5 - V_A)/1 = V_A/2$.',
          'Multiply by 2: $20 - 2V_A + 10 - 2V_A = V_A$, so $30 = 5V_A$ and $V_A$ = **6 V**.',
          'Currents follow at once: $I_1$ = (10 − 6)/1 kΩ = 4 mA, $I_3$ = (5 − 6)/1 kΩ = −1 mA, $I_2$ = 6 V/2 kΩ = 3 mA — the same answers as before.',
        ],
        answer: '$V_A$ = 6 V; currents 4 mA, 3 mA and −1 mA as before.' },
      { type: 'check', question: { type: 'numeric',
        q: 'Use the node-voltage equation for the circuit above with $V_1$ = 12 V and $V_2$ = 9 V (resistors unchanged). What is $V_A$? (You can check your answer in the animation — these are its starting values.)',
        answer: 8.4, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '1+1+1/2', label: 'Collect the $V_A$ terms' }, { expr: '(12+9)/Ans', label: '$V_A$' }],
        explain: '$(12 - V_A) + (9 - V_A) = V_A/2$ → $21 = 2.5V_A$ → $V_A$ = **8.4 V**. Then $I_1$ = 3.6 mA, $I_2$ = 4.2 mA and $I_3$ = 0.6 mA (now flowing *into* A).' } },

      { type: 'text', md:
        '## Method 3: mesh currents\n\n' +
        'The [[mesh current|mesh-current]] idea flips things around: imagine a current circulating around each **window** of the circuit, all drawn clockwise. A resistor on the outside edge carries just one mesh current; a resistor shared by two windows ($R_2$ here) carries the **difference** of the two. Write KVL once per mesh and you have exactly as many equations as unknowns — and KCL is satisfied automatically.' },
      { type: 'figure', svg: circuitSvg('mesh'),
        caption: 'Two clockwise mesh currents. $R_2$ carries $I_a - I_b$ downward.' },
      { type: 'example', title: 'Mesh-current method (two loops)',
        problem: 'Find the mesh currents $I_a$ and $I_b$, and from them the current through each resistor.',
        steps: [
          'Mesh a, clockwise from B: $+10 - 1I_a - 2(I_a - I_b) = 0$, which simplifies to $3I_a - 2I_b = 10$.',
          'Mesh b, clockwise from A: through $R_3$ ($-1I_b$), down through $V_2$ from + to − ($-5$), up through $R_2$ where this mesh’s current is $I_b - I_a$: $-1I_b - 5 - 2(I_b - I_a) = 0$, which simplifies to $2I_a - 3I_b = 5$.',
          'Solve: multiply the first by 3 and the second by 2 and subtract: $9I_a - 4I_a = 30 - 10$, so $I_a$ = **4 mA**. Then $3(4) - 2I_b = 10$ gives $I_b$ = **1 mA**.',
          'Resistor currents: $R_1$ carries $I_a$ = 4 mA; $R_3$ carries $I_b$ = 1 mA from A toward $V_2$; $R_2$ carries $I_a - I_b$ = 3 mA downward. Same answers, third time.',
        ],
        answer: '$I_a$ = 4 mA, $I_b$ = 1 mA; $R_2$ current = 3 mA.' },
      { type: 'compare', items: [
        { title: 'Node voltages are best when…', md: 'there are few nodes but many loops — e.g. lots of branches in parallel between the same nodes. One equation per unknown node.' },
        { title: 'Mesh currents are best when…', md: 'there are few windows but many nodes — e.g. long series chains. One equation per mesh (for flat circuits that can be drawn without crossings).' },
      ] },
      { type: 'check', question: { type: 'mcq',
        q: 'A circuit has 4 nodes (one of them chosen as ground). How many node-voltage equations do you need?',
        choices: ['1', '2', '3', '4'], answer: 2,
        explain: 'One KCL equation for each node except the reference: 4 − 1 = **3**.' } },
      { type: 'callout', kind: 'tip', title: 'Let the calculator do the algebra, and where this leads', md:
        'Two or three equations with as many unknowns are routine work for a scientific calculator’s equation mode: see [Solving equations](#lesson-calc-equations), which works through mesh and node equations like the ones above.\n\n' +
        'Kirchhoff’s laws always work, but they are not always the quickest way. [Superposition](#lesson-superposition) handles circuits with several sources one source at a time, and [Thevenin’s theorem](#lesson-thevenin-norton) replaces a whole network by one source and one resistor.' },

      { type: 'keypoints', items: [
        'KCL: currents into a node = currents out (charge is conserved).',
        'KVL: the rises and drops around any closed loop add to zero (energy is conserved).',
        'Sign rules: source − to + is $+V$; through a resistor with the current is $-IR$.',
        'Branch currents: one unknown per branch; KCL at (nodes − 1) nodes plus KVL for the rest.',
        'Node voltages: one unknown per non-ground node; write KCL with Ohm’s-law currents.',
        'Mesh currents: one clockwise current per window; shared resistors carry the difference.',
        'A negative answer simply means the real current flows opposite to the arrow you drew.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'Three currents enter a node: 2 mA, 5 mA and 1.5 mA. One wire leaves it. How much current does it carry?',
        answer: 0.0085, unit: 'A', tolerance: 0.01,
        calc: '2e-3+5e-3+1.5e-3',
        explain: 'KCL: out = in = 2 + 5 + 1.5 = **8.5 mA**.' },
      { type: 'numeric', q: 'Walking once around a loop you meet: a source rise of 15 V, a drop of 4 V, a drop of 6 V and one unknown resistor. What is the drop across the unknown resistor?',
        answer: 5, unit: 'V', tolerance: 0.01,
        calc: '15-4-6',
        explain: 'KVL: 15 − 4 − 6 − $V_x$ = 0, so $V_x$ = **5 V**.' },
      { type: 'mcq', q: 'Kirchhoff’s voltage law is a consequence of which principle?',
        choices: ['Conservation of charge', 'Conservation of energy', 'Ohm’s law', 'Conservation of momentum'], answer: 1,
        explain: 'A charge that goes around a closed loop returns to the same potential, so the energy gained in sources equals the energy given up in the loads. KCL is the one that comes from conservation of charge.' },
      { type: 'tf', q: 'If you solve for a branch current and get −2 mA, you have made a mistake and must start again.',
        answer: false, explain: 'A negative result means the actual current is 2 mA in the opposite direction to the one you assumed. Keep the sign and carry on.' },
      { type: 'match', q: 'Match each term with its meaning.',
        pairs: [['Node', 'a connection point between components'], ['Branch', 'a path carrying a single current'], ['Loop', 'any closed path'], ['Mesh', 'a loop with no other loop inside it']],
        explain: 'Nodes are where KCL is applied; loops (and meshes) are where KVL is applied.' },
      { type: 'order', q: 'Put the steps of the node-voltage method in order.',
        items: ['Choose a reference (ground) node', 'Name the unknown node voltages', 'Write each branch current with Ohm’s law in terms of node voltages', 'Apply KCL at each unknown node', 'Solve, then find the branch currents'],
        explain: 'Pick ground first; the node voltages are measured from it. KCL gives one equation per unknown node.' },
      { type: 'multi', q: 'In the two-mesh circuit of this lesson, which statements are true? (Select all that apply.)',
        choices: ['R₂ carries the difference of the two mesh currents', 'R₁ carries only mesh current a', 'KCL must be written separately at node A', 'You need two KVL equations'],
        answer: [0, 1, 3], explain: 'Outside resistors carry one mesh current; the shared resistor carries the difference. Mesh currents satisfy KCL automatically, so only the two KVL equations are needed.' },
      { type: 'numeric', q: 'In the node-voltage example, suppose $V_1$ = 10 V and $V_2$ = 0 V (the right source replaced by a wire). What is $V_A$?',
        answer: 4, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '1+1+1/2', label: 'Collect the $V_A$ terms' }, { expr: '10/Ans', label: '$V_A$' }],
        explain: '$(10 - V_A)/1 + (0 - V_A)/1 = V_A/2$ → $10 = 2.5V_A$ → $V_A$ = **4 V**. ($R_2 \\parallel R_3$ = 667 Ω in a divider with $R_1$ gives the same answer.)' },
      { type: 'gen', exercise: 'kvl-missing-voltage' },
      { type: 'gen', exercise: 'kcl-missing-current' },
    ],
  });
})();
