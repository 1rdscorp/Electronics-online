/* Lesson: Kirchhoff’s laws (Analog → DC circuits). */
(function () {
  'use strict';
  const EL = window.EL;
  const F = EL.dcFigs;

  /* A small arrowhead sitting on a wire, pointing along (dx, dy). */
  function onWire(b, x, y, dx, dy, c) {
    b.arrow(x - dx * 9, y - dy * 9, x + dx * 8, y + dy * 8, { c: c || b.C.analog, head: 9 });
  }

  /* The two-source circuit of the worked examples.
     kind: 'branch' (guessed branch currents), 'solved' (the real currents), 'node' (node voltages and the
     Ohm's-law currents) or 'mesh' (mesh currents). */
  function circuitSvg(kind) {
    const aria = {
      branch: 'Two-source circuit with guessed branch currents: I1 through R1 and I3 through R3 flow into node A, I2 flows down through R2',
      solved: 'The two-source circuit solved: 4 milliamps through R1 into node A, 3 milliamps down through R2, and 1 milliamp from node A through R3 into the plus terminal of V2',
      node: 'The two-source circuit with node voltages 10 volts, V A, 5 volts and 0 volts, and each resistor current written with Ohm’s law',
      mesh: 'The two-source circuit with two clockwise mesh currents, I a in the left window and I b in the right window',
    }[kind];
    const b = F.start(580, kind === 'solved' ? 306 : 282, aria);
    const C = b.C;
    const xL = 92, xM = 290, xR = 488, yT = 84, yB = 232, ym = (yT + yB) / 2;
    b.wire([[xL, ym - 22], [xL, yT], [xL + 60, yT]]);
    b.res(xL + 60, yT, xM - 60, yT, { len: 52 });
    b.line(xM - 60, yT, xM + 60, yT);
    b.res(xM + 60, yT, xR - 60, yT, { len: 52 });
    b.wire([[xR - 60, yT], [xR, yT], [xR, ym - 22]]);
    b.wire([[xL, ym + 22], [xL, yB], [xR, yB], [xR, ym + 22]]);
    b.bat(xL, ym - 22, xL, ym + 22);
    b.bat(xR, ym - 22, xR, ym + 22, { plusSide: 1 });
    b.res(xM, yT, xM, yB, { len: 52 });
    b.dot(xM, yT, { r: 4.5 });
    b.dot(xM, yB, { r: 4.5 });
    b.gnd(xM, yB);
    b.text(xL - 24, ym + 1, 'V_1', { a: 'r', b: 1, sz: 15 });
    b.text(xL - 24, ym + 19, '10 V', { a: 'r', sz: 13, c: C.muted });
    b.text(xR + 24, ym + 1, 'V_2', { a: 'l', b: 1, sz: 15 });
    b.text(xR + 24, ym + 19, '5 V', { a: 'l', sz: 13, c: C.muted });
    const x1 = (xL + xM) / 2, x3 = (xM + xR) / 2;
    b.text(x1, yT - 18, 'R_1', { b: 1, sz: 15 });
    b.text(x3, yT - 18, 'R_3', { b: 1, sz: 15 });
    if (kind === 'node') {
      b.text(xM - 17, ym + 5, 'R_2', { a: 'r', b: 1, sz: 15 });
      b.text(x1, yT + 31, '(10 V − V_A) / 1 kΩ', { sz: 13, b: 1, c: C.analog });
      b.text(x3, yT + 31, '(5 V − V_A) / 1 kΩ', { sz: 13, b: 1, c: C.analog });
      b.text(xM + 17, ym + 5, 'V_A / 2 kΩ', { a: 'l', sz: 13, b: 1, c: C.analog });
      b.dot(xL, yT, { c: C.accent, r: 4.5 });
      b.dot(xR, yT, { c: C.accent, r: 4.5 });
      b.dot(xM, yT, { c: C.accent, r: 5.5 });
      b.text(xL, yT - 14, '10 V', { b: 1, sz: 14, c: C.accent });
      b.text(xR, yT - 14, '5 V', { b: 1, sz: 14, c: C.accent });
      b.text(xM, yT - 15, 'V_A = ?', { b: 1, sz: 15, c: C.accent });
      b.text(xM + 20, yB + 23, 'B: 0 V (reference)', { a: 'l', sz: 13, b: 1, c: C.accent });
      onWire(b, xM - 42, yT, 1, 0);
      onWire(b, xM + 42, yT, -1, 0);
      onWire(b, xM, yT + 24, 0, 1);
      return b.svg();
    }
    b.text(x1, yT + 29, '1 kΩ', { sz: 13, c: C.muted });
    b.text(x3, yT + 29, '1 kΩ', { sz: 13, c: C.muted });
    b.text(xM + 17, ym + 1, 'R_2', { a: 'l', b: 1, sz: 15 });
    b.text(xM + 17, ym + 19, '2 kΩ', { a: 'l', sz: 13, c: C.muted });
    b.text(xM, yT - 15, 'A', { b: 1, sz: 15 });
    b.text(xM + 20, yB + 23, 'B (0 V)', { a: 'l', sz: 13, c: C.muted });
    if (kind === 'branch') {
      onWire(b, xM - 42, yT, 1, 0);
      b.text(xM - 42, yT - 14, 'I_1', { b: 1, sz: 15, c: C.analog });
      onWire(b, xM + 42, yT, -1, 0);
      b.text(xM + 42, yT - 14, 'I_3', { b: 1, sz: 15, c: C.analog });
      onWire(b, xM, yT + 24, 0, 1);
      b.text(xM - 14, yT + 30, 'I_2', { a: 'r', b: 1, sz: 15, c: C.analog });
    } else if (kind === 'solved') {
      onWire(b, xM - 42, yT, 1, 0);
      b.text(xM - 44, yT - 14, '4 mA', { b: 1, sz: 13.5, c: C.analog });
      onWire(b, xM, yT + 24, 0, 1);
      b.text(xM - 14, yT + 30, '3 mA', { a: 'r', b: 1, sz: 13.5, c: C.analog });
      onWire(b, xM + 42, yT, 1, 0, C.bad);
      b.text(xM + 46, yT - 14, '1 mA', { b: 1, sz: 13.5, c: C.bad });
      onWire(b, xR, yT + 26, 0, 1, C.bad);
      b.text(xM, yB + 62, 'I_3 = −1 mA: the real current runs against the guessed arrow, into the + of V_2', { sz: 13, c: C.bad });
    } else {
      [[x1, 'a'], [x3 + 14, 'b']].forEach((m) => {
        b.loop(m[0], ym + 12, 30, { c: C.accent, w: 2.2 });
        b.text(m[0], ym + 17, 'I_' + m[1], { b: 1, sz: 15, c: C.accent });
      });
    }
    return b.svg();
  }

  /* The same circuit three times, small: its nodes, its branches, its loops and meshes. */
  function termsSvg() {
    const b = F.start(744, 268, 'The two-source circuit three times: its four nodes marked, its three branches marked, and its three loops, two of which are meshes');
    const C = b.C;
    const mini = (x0, title, q) => {
      const xL = x0 + 56, xM = x0 + 122, xR = x0 + 188, yT = 86, yB = 196, ym = (yT + yB) / 2;
      b.panel(x0, 8, 240, 252, title);
      const n = (c) => ({ c: c || C.ink, w: c ? 4 : 2 });
      // parts
      b.bat(xL, ym - 18, xL, ym + 18, { c: q.e1, plus: false });
      b.res(xL + 14, yT, xM - 14, yT, { len: 34, c: q.e1, w: q.e1 ? 2.8 : 2 });
      b.res(xM, yT + 16, xM, yB - 16, { len: 40, c: q.e2, w: q.e2 ? 2.8 : 2 });
      b.res(xM + 14, yT, xR - 14, yT, { len: 34, c: q.e3, w: q.e3 ? 2.8 : 2 });
      b.bat(xR, ym - 18, xR, ym + 18, { c: q.e3, plus: false });
      // the four nodes: every piece of plain wire
      b.wire([[xL, ym - 18], [xL, yT], [xL + 14, yT]], n(q.nC));
      b.wire([[xR - 14, yT], [xR, yT], [xR, ym - 18]], n(q.nC));
      b.wire([[xM - 14, yT], [xM + 14, yT]], n(q.nA));
      b.line(xM, yT, xM, yT + 16, n(q.nA));
      b.wire([[xL, ym + 18], [xL, yB], [xR, yB], [xR, ym + 18]], n(q.nB));
      b.line(xM, yB - 16, xM, yB, n(q.nB));
      b.dot(xM, yT, { c: q.nA || C.ink, r: q.nA ? 5.5 : 4 });
      b.dot(xM, yB, { c: q.nB || C.ink, r: q.nB ? 5.5 : 4 });
      return { xL, xM, xR, yT, yB, ym };
    };
    {
      const g = mini(4, 'Nodes: 4', { nA: C.analog, nB: C.accent, nC: C.field });
      b.text(g.xM, g.yT - 14, 'A', { b: 1, sz: 15, c: C.analog });
      b.text(g.xM, g.yB + 24, 'B', { b: 1, sz: 15, c: C.accent });
      b.text(124, 240, 'each color is one node', { sz: 13, c: C.muted });
    }
    {
      const g = mini(252, 'Branches: 3', { e1: C.analog, e2: C.field, e3: C.accent });
      b.text(g.xL + 33, g.yT - 16, 'V_1, R_1', { b: 1, sz: 13.5, c: C.analog });
      b.text(g.xM + 13, g.ym + 5, 'R_2', { a: 'l', b: 1, sz: 13.5, c: C.field });
      b.text(g.xR - 28, g.yT - 16, 'R_3, V_2', { b: 1, sz: 13.5, c: C.accent });
      b.text(372, 240, 'one current in each branch', { sz: 13, c: C.muted });
    }
    {
      const g = mini(500, 'Loops: 3, meshes: 2', {});
      const loop = (x, y, w, h, c, r) => b.box(x, y, w, h, { c, dash: '6 5', r, w: 2 });
      loop(g.xL + 12, g.yT + 12, g.xM - g.xL - 24, g.yB - g.yT - 24, C.accent, 12);
      loop(g.xM + 12, g.yT + 12, g.xR - g.xM - 24, g.yB - g.yT - 24, C.accent, 12);
      loop(g.xL - 24, g.yT - 16, g.xR - g.xL + 48, g.yB - g.yT + 32, C.field, 18);
      b.text((g.xL + g.xM) / 2, g.ym + 5, 'mesh', { b: 1, sz: 12.5, c: C.accent });
      b.text((g.xM + g.xR) / 2, g.ym + 5, 'mesh', { b: 1, sz: 12.5, c: C.accent });
      b.text(620, 240, 'outer loop: not a mesh', { sz: 13, b: 1, c: C.field });
    }
    return b.svg();
  }

  /* KCL at one node and KVL around one loop, with numbers. */
  function lawsSvg() {
    const b = F.start(724, 282, 'Left: a node with 7 and 3 milliamps flowing in and 6 and 4 milliamps flowing out. Right: a loop with a 9 volt rise in the source and drops of 3 and 6 volts in two resistors');
    const C = b.C;
    b.panel(4, 8, 352, 266, 'KCL: currents at a node');
    {
      const x = 180, y = 138;
      b.line(56, y, 304, y);
      b.line(x, 60, x, 216);
      b.dot(x, y, { r: 5.5 });
      b.arrow(96, y, 128, y, { c: C.analog, w: 2.6, head: 10 });
      b.text(108, y - 14, '7 mA', { b: 1, sz: 14, c: C.analog });
      b.arrow(x, 76, x, 106, { c: C.analog, w: 2.6, head: 10 });
      b.text(x + 14, 96, '3 mA', { a: 'l', b: 1, sz: 14, c: C.analog });
      b.arrow(232, y, 264, y, { c: C.accent, w: 2.6, head: 10 });
      b.text(250, y - 14, '6 mA', { b: 1, sz: 14, c: C.accent });
      b.arrow(x, 170, x, 200, { c: C.accent, w: 2.6, head: 10 });
      b.text(x + 14, 190, '4 mA', { a: 'l', b: 1, sz: 14, c: C.accent });
      b.text(96, 196, 'in', { b: 1, sz: 13.5, c: C.analog });
      b.text(264, 96, 'out', { b: 1, sz: 13.5, c: C.accent });
      b.text(180, 252, 'in: 7 mA + 3 mA  =  out: 6 mA + 4 mA', { sz: 13.5, b: 1 });
    }
    b.panel(368, 8, 352, 266, 'KVL: voltages around a loop');
    {
      const xL = 452, xR = 620, yT = 78, yB = 208, ym = (yT + yB) / 2;
      b.wire([[xL, ym - 22], [xL, yT], [xR, yT], [xR, yT + 12]]);
      b.wire([[xL, ym + 22], [xL, yB], [xR, yB]]);
      b.bat(xL, ym - 22, xL, ym + 22);
      b.res(xL + 30, yT, xR - 30, yT, { len: 52 });
      b.res(xR, yT + 12, xR, yB, { len: 52 });
      b.arrow(xL - 24, ym + 16, xL - 24, ym - 16, { c: C.pos, w: 2.4, head: 9 });
      b.text(xL - 36, ym - 3, 'rise', { a: 'r', sz: 13, c: C.muted });
      b.text(xL - 36, ym + 15, '+9 V', { a: 'r', b: 1, sz: 14, c: C.pos });
      b.text((xL + xR) / 2 - 42, yT - 13, '+', { b: 1, sz: 16, c: C.pos });
      b.text((xL + xR) / 2 + 42, yT - 13, '−', { b: 1, sz: 16, c: C.neg });
      b.text((xL + xR) / 2, yT - 14, '−3 V', { b: 1, sz: 14, c: C.analog });
      b.text(xR + 16, ym - 28, '+', { a: 'l', b: 1, sz: 16, c: C.pos });
      b.text(xR + 16, ym + 46, '−', { a: 'l', b: 1, sz: 16, c: C.neg });
      b.text(xR + 16, ym + 5, 'drop', { a: 'l', sz: 13, c: C.muted });
      b.text(xR + 16, ym + 23, '−6 V', { a: 'l', b: 1, sz: 14, c: C.analog });
      b.loop((xL + xR) / 2, ym + 10, 30, { c: C.field, w: 2.2 });
      b.text((xL + xR) / 2, ym + 15, 'walk', { sz: 13, b: 1, c: C.field });
      b.text(544, 252, '+9 V − 3 V − 6 V = 0', { sz: 13.5, b: 1 });
    }
    return b.svg();
  }

  /* The four terms a loop walk can meet. */
  function signsSvg() {
    const b = F.start(744, 206, 'Sign rules for walking a loop: a source crossed from minus to plus counts plus V, from plus to minus counts minus V; a resistor crossed with the current counts minus I R, against the current counts plus I R');
    const C = b.C;
    const cell = (k, title, term, word, src, flip) => {
      const x0 = 4 + k * 186, xa = x0 + 34, xb = x0 + 146, y = 112;
      b.panel(x0, 8, 178, 190, title);
      b.arrow(xa, 56, xb, 56, { c: C.field, w: 2, head: 9, dash: '5 4' });
      b.text((xa + xb) / 2, 48, 'walk', { sz: 12.5, b: 1, c: C.field });
      // the left end is the first one met on the walk
      const plusLeft = src ? flip : !flip;
      if (src) {
        if (plusLeft) b.bat(xa, y, xb, y, { plus: false }); else b.bat(xb, y, xa, y, { plus: false });
      } else {
        b.res(xa, y, xb, y, { len: 52 });
        if (flip) b.arrow(xb - 18, y + 22, xa + 18, y + 22, { c: C.analog, w: 2.2, head: 9 });
        else b.arrow(xa + 18, y + 22, xb - 18, y + 22, { c: C.analog, w: 2.2, head: 9 });
        b.text((xa + xb) / 2, y + 41, 'I', { b: 1, it: 1, sz: 14, c: C.analog });
      }
      b.text(xa + 12, y - 15, plusLeft ? '+' : '−', { b: 1, sz: 16, c: plusLeft ? C.pos : C.neg });
      b.text(xb - 12, y - 15, plusLeft ? '−' : '+', { b: 1, sz: 16, c: plusLeft ? C.neg : C.pos });
      b.text(x0 + 89, 184, word + ':  ' + term, { b: 1, sz: 14.5, c: plusLeft ? C.analog : C.good });
    };
    cell(0, 'Source, − to +', '+V', 'rise', true, false);
    cell(1, 'Source, + to −', '−V', 'drop', true, true);
    cell(2, 'With the current', '−IR', 'drop', false, false);
    cell(3, 'Against the current', '+IR', 'rise', false, true);
    return b.svg();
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
      { type: 'figure', svg: termsSvg(),
        caption: 'The circuit of this lesson, three times. Plain wire is all one node, so the whole bottom wire is node B. Each branch runs from one node to the next and carries one current. The outer loop is a loop but not a mesh, because the two windows lie inside it.' },

      { type: 'text', md: '## The two laws' },
      { type: 'formula', tex: '\\Sigma I_{in} = \\Sigma I_{out} \\quad\\quad \\text{or} \\quad\\quad \\Sigma I = 0', caption: 'Kirchhoff’s current law (KCL) — at any node.',
        where: [['\\Sigma I_{in}', 'sum of currents flowing into the node, A'], ['\\Sigma I_{out}', 'sum of currents flowing out of it, A'], ['\\Sigma I = 0', 'same law, counting currents in as + and out as −']] },
      { type: 'formula', tex: '\\Sigma V = 0', caption: 'Kirchhoff’s voltage law (KVL) — around any closed loop.',
        where: [['\\Sigma V', 'sum of all voltage rises (+) and drops (−) met while walking once around the loop, V']] },
      { type: 'figure', svg: lawsSvg(),
        caption: 'Both laws with numbers. At the node, 10 mA arrives and 10 mA leaves. Around the loop, the 9 V the source gives is used up exactly by the two drops.' },
      { type: 'text', md:
        'KCL is conservation of **charge**; KVL is conservation of **energy** (a coulomb that goes around a loop and comes back to its start has gained and lost the same energy). Neither depends on what the parts are — they hold for resistors, sources, diodes, anything.' },
      { type: 'steps', title: 'Walking a loop: the sign rules', items: [
        { title: 'Pick a direction', md: 'Clockwise or counterclockwise — it does not matter, but stick to it for the whole loop.' },
        { title: 'Sources', md: 'Crossing a source from − to + is a **rise**: write $+V$. From + to − is a drop: $-V$.' },
        { title: 'Resistors', md: 'Walking **with** the (assumed) current through a resistor is a **drop**: $-IR$. Walking against it is a rise: $+IR$.' },
        { title: 'Back at the start', md: 'Set the sum to zero. That is one equation.' },
      ] },
      { type: 'figure', svg: signsSvg(),
        caption: 'The four terms you can meet, each walked from left to right. The end you reach first decides the sign: arriving at a − end and leaving at a + end is a rise, the other way around is a drop. A resistor’s + end is where its current enters.' },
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
      { type: 'figure', svg: circuitSvg('solved'),
        caption: 'What really flows. $I_1$ and $I_2$ run as guessed. The red arrows show the real 1 mA in the right branch: out of node A and into the + terminal of $V_2$. At node A, 4 mA in equals 3 mA + 1 mA out.' },
      { type: 'callout', kind: 'tip', title: 'Guess freely', md:
        'You never need to know the real directions in advance. Guess, solve, and let the signs tell you: a negative current just flows opposite to your arrow. Keep the guessed direction in every equation that uses that current.' },

      { type: 'text', md:
        '## Method 2: node voltages\n\n' +
        'Three unknowns for a circuit with one interesting node is a lot of algebra. The [[node-voltage method]] uses the node voltages as the unknowns instead. Choose a reference node (ground, here B), name each other unknown node voltage, write every branch current with Ohm’s law in terms of those voltages, and apply KCL. Here there is only **one** unknown, $V_A$:' },
      { type: 'figure', svg: circuitSvg('node'),
        caption: 'The same circuit, labeled for the node-voltage method. Three node voltages are already known (10 V, 5 V and 0 V); only $V_A$ is not. Each resistor current is the voltage across it divided by its resistance.' },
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
