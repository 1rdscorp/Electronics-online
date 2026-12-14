/* Calculator Skills — Solving equations: simultaneous equations (EQN / Equation/Func), quadratics and cubics,
 * SOLVE, and checking a solution. Practice: two-loop mesh currents, three node voltages, a quadratic. */
(function () {
  'use strict';
  const SUB = 'calc-circuits';
  const LESSON = 'calc-equations';

  /* ------------------------------------------------------------ drawings */
  function kit() {
    const ink = 'var(--c-ink)', mut = 'var(--c-muted)', ac = 'var(--c-accent)';
    const o = [];
    const ln = (x1, y1, x2, y2, c, w) => o.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" style="stroke:' + (c || ink) + ';stroke-width:' + (w || 2) + ';stroke-linecap:round"/>');
    const tx = (x, y, s, opt) => {
      opt = opt || {};
      o.push('<text x="' + x + '" y="' + y + '" text-anchor="' + (opt.a || 'middle') + '" style="font:' + (opt.b ? '600 ' : '') + (opt.sz || 14) + 'px system-ui,sans-serif;fill:' + (opt.c || ink) + '">' + s + '</text>');
    };
    const zig = (pts) => o.push('<polyline points="' + pts.map((p) => p.join(',')).join(' ') + '" style="fill:none;stroke:' + ink + ';stroke-width:2;stroke-linejoin:round"/>');
    const hRes = (x1, x2, y) => {
      const pts = [[x1, y]], n = 6, st = (x2 - x1) / n;
      for (let k = 0; k < n; k++) pts.push([x1 + st * (k + 0.5), y + (k % 2 ? 7 : -7)]);
      pts.push([x2, y]);
      zig(pts);
    };
    const vRes = (x, y1, y2) => {
      const pts = [[x, y1]], n = 6, st = (y2 - y1) / n;
      for (let k = 0; k < n; k++) pts.push([x + (k % 2 ? 7 : -7), y1 + st * (k + 0.5)]);
      pts.push([x, y2]);
      zig(pts);
    };
    const battery = (x, yT, yB) => {
      const ym = (yT + yB) / 2;
      ln(x, yT, x, ym - 6); ln(x, ym + 6, x, yB);
      ln(x - 15, ym - 6, x + 15, ym - 6, ink, 2.5);
      ln(x - 8, ym + 6, x + 8, ym + 6, ink, 4);
    };
    const dot = (x, y) => o.push('<circle cx="' + x + '" cy="' + y + '" r="4.5" style="fill:' + ink + '"/>');
    const tri = (x, y, dx, dy, c) => {
      const nx = -dy, ny = dx;
      const p = [[x + dx * 7, y + dy * 7], [x - dx * 5 + nx * 5, y - dy * 5 + ny * 5], [x - dx * 5 - nx * 5, y - dy * 5 - ny * 5]];
      o.push('<polygon points="' + p.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ') + '" style="fill:' + c + '"/>');
    };
    const loop = (cx, cy, name) => {
      const r = 27, a0 = (-120 * Math.PI) / 180, a1 = (150 * Math.PI) / 180;
      const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
      o.push('<path d="M' + p0[0].toFixed(1) + ',' + p0[1].toFixed(1) + ' A' + r + ',' + r + ' 0 1 1 ' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + '" style="fill:none;stroke:' + ac + ';stroke-width:2"/>');
      tri(p1[0], p1[1], -Math.sin(a1), Math.cos(a1), ac);
      tx(cx, cy + 5, name, { b: 1, c: ac, sz: 15 });
    };
    return { o, ln, tx, hRes, vRes, battery, dot, loop, ink, mut };
  }

  /** Two-loop circuit: V1 and R1 on the left, R3 shared in the middle, R2 and V2 on the right (+ at the top). */
  function meshSvg(p) {
    const K = kit();
    const xL = 70, xM = 220, xR = 370, yT = 60, yB = 200, yMid = 130;
    K.battery(xL, yT, yB); K.battery(xR, yT, yB);
    K.ln(xL, yT, 115, yT); K.hRes(115, 175, yT); K.ln(175, yT, 265, yT); K.hRes(265, 325, yT); K.ln(325, yT, xR, yT);
    K.ln(xL, yB, xR, yB);
    K.ln(xM, yT, xM, 100); K.vRes(xM, 100, 160); K.ln(xM, 160, xM, yB);
    K.dot(xM, yT); K.dot(xM, yB);
    K.tx(xL - 22, yMid - 2, 'V₁', { a: 'end', b: 1 }); K.tx(xL - 22, yMid + 15, p.V1, { a: 'end', sz: 12, c: K.mut });
    K.tx(xR + 22, yMid - 2, 'V₂', { a: 'start', b: 1 }); K.tx(xR + 22, yMid + 15, p.V2, { a: 'start', sz: 12, c: K.mut });
    K.tx(xL + 18, yMid - 10, '+', { a: 'start', sz: 13, c: K.mut }); K.tx(xR - 18, yMid - 10, '+', { a: 'end', sz: 13, c: K.mut });
    K.tx(145, yT - 16, 'R₁', { b: 1 }); K.tx(145, yT + 26, p.R1, { sz: 12, c: K.mut });
    K.tx(295, yT - 16, 'R₂', { b: 1 }); K.tx(295, yT + 26, p.R2, { sz: 12, c: K.mut });
    K.tx(xM + 16, yMid - 2, 'R₃', { a: 'start', b: 1 }); K.tx(xM + 16, yMid + 14, p.R3, { a: 'start', sz: 12, c: K.mut });
    K.loop(145, 140, 'I₁'); K.loop(295, 140, 'I₂');
    return '<svg viewBox="0 0 450 230" width="450" height="230" role="img" aria-label="Two-loop circuit: V1 and R1 on the left, R3 shared in the middle, R2 and V2 on the right, with clockwise mesh currents I1 and I2">' + K.o.join('') + '</svg>';
  }

  /** Three-node ladder: Vs - Ra - A - Rc - B - Re - C, with Rb, Rd, Rf from A, B, C to ground. */
  function ladderSvg(p) {
    const K = kit();
    const yT = 50, yB = 190, xS = 50, xA = 200, xB = 340, xC = 480;
    K.battery(xS, yT, yB);
    K.ln(xS, yT, 90, yT); K.hRes(90, 160, yT); K.ln(160, yT, xA, yT);
    K.ln(xA, yT, 230, yT); K.hRes(230, 300, yT); K.ln(300, yT, xB, yT);
    K.ln(xB, yT, 370, yT); K.hRes(370, 440, yT); K.ln(440, yT, xC, yT);
    [xA, xB, xC].forEach((x) => { K.ln(x, yT, x, 90); K.vRes(x, 90, 150); K.ln(x, 150, x, yB); K.dot(x, yT); });
    K.ln(xS, yB, xC, yB);
    K.ln(xS, yB, xS, yB + 10); K.ln(xS - 12, yB + 10, xS + 12, yB + 10); K.ln(xS - 7, yB + 15, xS + 7, yB + 15); K.ln(xS - 2.5, yB + 20, xS + 2.5, yB + 20);
    K.tx(xS - 22, 118, 'Vs', { a: 'end', b: 1 }); K.tx(xS - 22, 134, p.Vs, { a: 'end', sz: 12, c: K.mut });
    K.tx(xS + 18, 110, '+', { a: 'start', sz: 13, c: K.mut });
    [[125, 'Ra', p.Ra], [265, 'Rc', p.Rc], [405, 'Re', p.Re]].forEach(([x, n, v]) => { K.tx(x, yT - 16, n, { b: 1 }); K.tx(x, yT + 26, v, { sz: 12, c: K.mut }); });
    [[xA, 'Rb', p.Rb], [xB, 'Rd', p.Rd], [xC, 'Rf', p.Rf]].forEach(([x, n, v]) => { K.tx(x + 14, 118, n, { a: 'start', b: 1 }); K.tx(x + 14, 134, v, { a: 'start', sz: 12, c: K.mut }); });
    [[xA, 'A'], [xB, 'B'], [xC, 'C']].forEach(([x, n]) => K.tx(x, yT - 14, n, { b: 1, c: 'var(--c-accent)' }));
    K.tx(xS + 18, yB + 20, '0 V', { a: 'start', sz: 12, c: K.mut });
    return '<svg viewBox="0 0 560 225" width="560" height="225" role="img" aria-label="Ladder network: source Vs through Ra to node A, Rc to node B, Re to node C, with Rb, Rd and Rf from the nodes to ground">' + K.o.join('') + '</svg>';
  }

  const kohm = (v) => v + ' kΩ';
  const r3 = (x) => Number(x.toFixed(4));
  function solveLinear(rows) {
    const n = rows.length;
    const A = rows.map((r) => r.slice());
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]];
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = A[r][c] / A[c][c];
        for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k];
      }
    }
    return A.map((r, k) => r[n] / r[k]);
  }
  const sg = (v) => (v < 0 ? '−' : '') + String(Math.abs(v));
  const fmt = (v, n = 4) => EL.util.sig(v, n).replace('-', '−');

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Solving equations',
    summary: 'Let the fx-115MS and fx-991EX solve mesh and node equations, quadratics and cubics, and any formula for one unknown — then check the answers.',
    level: 'intermediate',
    minutes: 35,
    objectives: [
      'Rewrite mesh and node equations in the form $a x + b y = c$, with every term on the correct side and with the correct sign',
      'Solve two and three simultaneous equations in EQN mode (fx-115MS) and the Equation/Func app (fx-991EX)',
      'Solve quadratic and cubic equations and read complex roots on both calculators',
      'Find one unknown in a formula with SOLVE, starting from a sensible guess',
      'Check a solution by putting it back into the original equations',
    ],
    references: [
      { book: 'casio-ms', where: 'Equation Calculations (Quadratic and Cubic Equations; Simultaneous Equations)' },
      { book: 'casio-ex', where: 'Equation/Func: simultaneous and polynomial equations; SOLVE' },
    ],
    tags: ['EQN mode', 'Equation/Func', 'simultaneous equations', 'mesh current', 'node voltage', 'quadratic', 'cubic', 'complex roots', 'SOLVE'],
    blocks: [
      {
        type: 'text',
        md:
          'Mesh and node analysis turn a circuit into a set of equations, one per unknown. Solving three of them by hand takes a page of algebra and one slipped sign ruins it. ' +
          'Both calculators have a solver that does the algebra for you: [[EQN mode]] on the fx-115MS, the Equation/Func app on the fx-991EX. Your part of the job is the part that needs thinking:\n\n' +
          '* write the equations in the **form the solver expects**,\n' +
          '* type the coefficients in the **right order** with the **right signs**,\n' +
          '* read the answers and **check** them.\n\n' +
          'The same solvers handle quadratics and cubics, and a separate tool, **[[SOLVE]]**, finds one unknown in almost any formula.',
      },
      {
        type: 'table',
        caption: 'Where the solvers live. The fx-115MS details are from its guide; on the fx-991EX the menu items are named here, so find them by name on your unit.',
        head: ['Job', 'fx-115MS', 'fx-991EX'],
        rows: [
          ['2 or 3 unknowns', '[[keys:MODE MODE MODE 1]] (EQN), then *Unknowns?* 2 or 3', '[[key:MENU]] Equation/Func → Simul Equation → number of unknowns (up to 4)'],
          ['Quadratic or cubic', 'EQN, then [[key:▶]] to *Degree?* 2 or 3', 'Equation/Func → Polynomial → degree (up to 4)'],
          ['One unknown in any formula', 'SOLVE ([[keys:SHIFT SOLVE]]) in COMP mode', 'SOLVE ([[keys:SHIFT SOLVE]]) in the Calculate app'],
          ['Back to ordinary sums', '[[keys:MODE 1]] (COMP)', '[[key:MENU]] Calculate'],
        ],
      },
      {
        type: 'text',
        md:
          '## The form the solver wants\n\n' +
          'For two unknowns the calculators solve\n\n' +
          '$a_1 x + b_1 y = c_1$\n\n' +
          '$a_2 x + b_2 y = c_2$\n\n' +
          'and for three unknowns the same with a $z$ column and a $d$ on the right. The solver never sees your symbols — only the numbers $a$, $b$, $c$… — so every equation must have:\n\n' +
          '* the unknowns on the **left**, always in the **same order** ($I_1$ first, then $I_2$);\n' +
          '* the constant on the **right**;\n' +
          '* a **0** typed for any unknown that does not appear in that equation.\n\n' +
          'Here is the circuit we will solve. Both mesh currents are drawn clockwise; working in **kΩ and mA** keeps the numbers small, because kΩ × mA = V.',
      },
      {
        type: 'figure',
        svg: meshSvg({ V1: '12 V', V2: '9 V', R1: '2.2 kΩ', R2: '3.3 kΩ', R3: '4.7 kΩ' }),
        caption: 'Two sources sharing a load. $R_3$ carries $I_1$ downwards and $I_2$ upwards.',
      },
      {
        type: 'steps',
        title: 'From the circuit to the coefficients',
        items: [
          { title: 'Walk loop 1 clockwise', md: 'Up through $V_1$ (+12), right through $R_1$ (−2.2 $I_1$), down through $R_3$, which carries $I_1 - I_2$: $\\;12 - 2.2I_1 - 4.7(I_1 - I_2) = 0$' },
          { title: 'Open the brackets', md: '$12 - 2.2I_1 - 4.7I_1 + 4.7I_2 = 0$. The minus in front of the bracket flips the sign of $I_2$.' },
          { title: 'Collect each unknown', md: '$12 - 6.9I_1 + 4.7I_2 = 0$' },
          { title: 'Constant to the right, unknowns to the left', md: 'Every term that crosses the = changes sign: $\\;6.9I_1 - 4.7I_2 = 12$. So $a_1$ = 6.9, $b_1$ = −4.7, $c_1$ = 12.' },
          { title: 'Loop 2 the same way', md: 'Up through $R_3$ (it carries $I_2 - I_1$ upwards), right through $R_2$, down through $V_2$ from + to −: $\\;-4.7(I_2 - I_1) - 3.3I_2 - 9 = 0$, which tidies to $4.7I_1 - 8I_2 = 9$.' },
        ],
      },
      {
        type: 'table',
        caption: 'The six numbers you type, row by row.',
        head: ['Equation', '$a$ (with $I_1$)', '$b$ (with $I_2$)', '$c$ (right side)'],
        rows: [
          ['Loop 1', '6.9', '−4.7', '12'],
          ['Loop 2', '4.7', '−8', '9'],
        ],
      },
      {
        type: 'keys',
        title: 'Solve the two mesh equations',
        caption: 'Type the coefficients row by row: $a_1$, $b_1$, $c_1$, then $a_2$, $b_2$, $c_2$. A negative coefficient starts with [[key:(−)]], not the minus key. The answers are in mA because the coefficients are in kΩ.',
        calc: { eqn: [[6.9, -4.7, 12], [4.7, -8, 9]], find: 'x', label: '$x = I_1$, $y = I_2$ (mA)' },
      },
      {
        type: 'text',
        md:
          'So $I_1$ ≈ **1.622 mA** and $I_2$ ≈ **−0.172 mA**. The minus sign is not a mistake: the real current in the right-hand loop flows **anticlockwise**, so $V_1$ is pushing current backwards into $V_2$. ' +
          'The current down through the shared resistor is $I_1 - I_2$ = 1.622 − (−0.172) ≈ 1.794 mA.\n\n' +
          'The solvers do **not** put their results into [[key:Ans]]. To use a solution in a further calculation, read it off the display, go back to COMP ([[keys:MODE 1]]) or Calculate ([[key:MENU]] Calculate) and type it in.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'fx-115MS (EQN mode)',
            md:
              '* [[keys:MODE MODE MODE 1]], then **2** at *Unknowns?*\n' +
              '* The screen asks *a1?*, *b1?*, *c1?*, *a2?*… one at a time; press [[key:=]] after each.\n' +
              '* The answer appears as soon as the last coefficient is in: *x=*, then [[key:▼]] for *y=*.\n' +
              '* [[key:AC]] goes back to the coefficients, so you can change one and solve again.',
          },
          {
            title: 'fx-991EX (Equation/Func app)',
            md:
              '* [[key:MENU]] Equation/Func, Simul Equation, then the number of unknowns.\n' +
              '* The coefficients go into a **table** with one row per equation; press [[key:=]] after each and move with the cursor keys.\n' +
              '* Press [[key:=]] once more to solve; [[key:=]] or [[key:▼]] steps from *x=* to *y=*.\n' +
              '* [[key:AC]] takes you back to the table with the numbers still in it.',
          },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Use the two results above to find the current down through $R_3$, $I_1 - I_2$. (Key it in COMP / Calculate with the numbers the solver showed.)',
          answer: 1.794,
          unit: 'mA',
          calc: [
            { eqn: [[6.9, -4.7, 12], [4.7, -8, 9]], find: 'x', label: 'Solve: $x = I_1$, $y = I_2$' },
            { expr: '1.621867-(-0.172153)', label: 'Back in COMP / Calculate: $I_1 - I_2$', eng: false },
          ],
          explain: '$I_1 - I_2$ = 1.6219 − (−0.1722) = **1.794 mA**. Subtracting a negative number adds it — type the bracket and [[key:(−)]] so the calculator sees it too.',
        },
      },
      {
        type: 'text',
        md:
          '## Three unknowns: node voltages\n\n' +
          'Node analysis works the same way with conductances. Below is an R–2R ladder, the heart of many DACs. Its unknowns are the node voltages $V_A$, $V_B$ and $V_C$. ' +
          'With resistances in kΩ, $1/R$ is in mS, and mS × V = mA, so each equation says “current leaving the node = 0” in mA.',
      },
      {
        type: 'figure',
        svg: ladderSvg({ Vs: '12 V', Ra: '1 kΩ', Rb: '2 kΩ', Rc: '1 kΩ', Rd: '2 kΩ', Re: '1 kΩ', Rf: '1 kΩ' }),
        caption: 'Ra, Rc and Re are 1 kΩ, Rb and Rd are 2 kΩ, Rf is 1 kΩ (2 kΩ ∥ 2 kΩ at the end of an R–2R ladder).',
      },
      {
        type: 'formula',
        tex: '2.5V_A - V_B + 0V_C = 12 \\\\ -V_A + 2.5V_B - V_C = 0 \\\\ 0V_A - V_B + 2V_C = 0',
        caption: 'KCL at A, B and C, written as current leaving each node (1/1 kΩ = 1 mS, 1/2 kΩ = 0.5 mS). The 12 comes from $V_s/R_a$, moved to the right.',
        where: [
          ['V_A, V_B, V_C', 'node voltages measured from 0 V, in volts'],
          ['2.5', 'the sum of the conductances at A: 1 + 0.5 + 1 mS'],
        ],
      },
      {
        type: 'keys',
        title: 'Three unknowns: the ladder’s node voltages',
        caption: 'Choose **3** unknowns. Each row now has four numbers ($a$, $b$, $c$, $d$). The 0s must be typed — skipping one shifts every number after it into the wrong box.',
        calc: { eqn: [[2.5, -1, 0, 12], [-1, 2.5, -1, 0], [0, -1, 2, 0]], find: 'z', label: '$x = V_A$, $y = V_B$, $z = V_C$ (volts)' },
      },
      {
        type: 'text',
        md: 'The ladder halves the voltage at every step: 6 V, 3 V, 1.5 V. That neat pattern is why the R–2R ladder makes a good DAC.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Where equation-solving goes wrong',
        md:
          '* **Minus key instead of [[key:(−)]]** for a negative coefficient: use [[key:(−)]], the key the guide uses for negative coefficients.\n' +
          '* **A missing 0.** Every row needs a number in every column.\n' +
          '* **Column by column instead of row by row.** The order is $a_1, b_1, c_1$, then $a_2, b_2, c_2$.\n' +
          '* **The constant left on the wrong side.** $12 - 6.9I_1 + 4.7I_2 = 0$ must become $6.9I_1 - 4.7I_2 = 12$, not $= -12$.\n' +
          '* **Units.** Coefficients in kΩ give currents in mA; in mS they give volts. Say which in your answer.\n' +
          '* **The same equation twice** (for example, the same loop walked twice): there is no single solution, and the calculator shows an error instead of numbers.',
      },
      {
        type: 'text',
        md:
          '## Check by putting the answers back\n\n' +
          'A solver is only as good as the equations you typed. The quickest check is to put the answers back into the **original** equations in COMP mode (fx-115MS) or Calculate (fx-991EX). ' +
          'Use the numbers as the display showed them:',
      },
      {
        type: 'keys',
        title: 'Check loop 1: 6.9 I₁ − 4.7 I₂ should give 12',
        caption: 'The tiny difference from 12 comes from rounding $I_1$ and $I_2$ to seven digits. A wrong equation would miss by far more.',
        calc: { expr: '6.9*1.621867-4.7*(-0.172153)', label: 'Left-hand side of loop 1' },
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Now check loop 2: what does $4.7I_1 - 8I_2$ give with $I_1$ = 1.621867 and $I_2$ = −0.172153?',
          answer: 9,
          tolerance: 0.001,
          calc: '4.7*1.621867-8*(-0.172153)',
          explain: '4.7 × 1.621867 − 8 × (−0.172153) = 7.6228 + 1.3772 ≈ **9.000**, the right-hand side of loop 2. Both equations balance, so the solution is right.',
        },
      },
      {
        type: 'text',
        md:
          '## Quadratics and cubics\n\n' +
          'Some circuit questions lead to a squared unknown. A 12 V source with 4 Ω of internal resistance feeds a load $R$. Which load takes exactly **5 W**?\n\n' +
          'The load power is $P = \\dfrac{V^2 R}{(R + r)^2}$, so $5(R + 4)^2 = 144R$. Multiply out and gather everything on one side:\n\n' +
          '$5R^2 + 40R + 80 - 144R = 0 \\quad\\Rightarrow\\quad 5R^2 - 104R + 80 = 0$\n\n' +
          'That is $aR^2 + bR + c = 0$ with $a$ = 5, $b$ = −104, $c$ = 80. The right side must be **0** before you type anything.',
      },
      {
        type: 'keys',
        title: 'Which loads take 5 W?',
        caption: 'On the fx-115MS press [[key:▶]] at *Unknowns?* to reach *Degree?*, then 2. On the fx-991EX choose Polynomial, then the $ax^2+bx+c$ form.',
        unit: 'Ω',
        calc: { poly: [5, -104, 80], label: 'Roots of $5R^2 - 104R + 80 = 0$ (ohms)' },
      },
      {
        type: 'text',
        md:
          'Both roots are real loads: **20 Ω** (small current, most of the voltage across the load) and **0.8 Ω** (large current, most of the voltage lost inside the source). ' +
          'The maximum, 9 W, is at $R = r$ = 4 Ω, so 5 W is reached once on each side. Always ask whether each root makes physical sense — a negative resistance or a negative time is thrown away.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Extra screens on the fx-991EX',
        md: 'After the roots of a quadratic, the fx-991EX usually goes on to show the **turning point** of the curve (the $x$ and $y$ of its minimum or maximum). Press [[key:AC]] when you have what you need. The order in which the roots appear can differ between the two models: read them all.',
      },
      {
        type: 'text',
        md:
          '### Complex roots\n\n' +
          'A series RLC circuit rings after a step when its characteristic equation $s^2 + \\frac{R}{L}s + \\frac{1}{LC} = 0$ has complex roots. ' +
          'With $R$ = 100 Ω, $L$ = 10 mH and $C$ = 1 µF the coefficients are 1, 10 000 and 100 × 10⁶.',
      },
      {
        type: 'keys',
        title: 'Complex roots: an RLC circuit that rings',
        caption: 'The fx-115MS shows the **real part** first, with the **R⇔I** indicator lit; [[keys:SHIFT Re⇔Im]] shows the imaginary part. The fx-991EX shows the whole root, $a + b\\,i$, on one line.',
        calc: { poly: [1, 1e4, 1e8], label: 'Roots of $s^2 + 10^4 s + 10^8 = 0$' },
      },
      {
        type: 'text',
        md:
          'The roots are $s = -5000 \\pm 8660\\,i$. The real part says how fast the ringing **dies away** (5000 per second); the imaginary part is the **ringing frequency** in rad/s. ' +
          'The coefficients themselves can never be complex: both calculators take only real coefficients.\n\n' +
          'A **cubic** works the same way with degree 3 and four coefficients. A third-order Butterworth filter, for example, has its poles at the roots of $s^3 + 2s^2 + 2s + 1 = 0$:',
      },
      {
        type: 'keys',
        title: 'A cubic: third-order Butterworth poles',
        caption: 'One real root and a complex pair. On the fx-115MS watch for the R⇔I indicator on the complex ones.',
        calc: { poly: [1, 2, 2, 1], label: 'Roots of $s^3 + 2s^2 + 2s + 1 = 0$' },
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'The RLC circuit above rings at 8660 rad/s. What is that in hertz? Use the imaginary part the solver showed.',
          answer: 1378,
          unit: 'Hz',
          calc: [
            { poly: [1, 1e4, 1e8], label: 'Roots: the imaginary part is $\\omega$' },
            { expr: '8660.254/(2*pi)', label: 'Back in COMP / Calculate: $f = \\omega / 2\\pi$' },
          ],
          explain: '$f = \\omega / 2\\pi$ = 8660.254 / 2π ≈ **1378 Hz**.',
        },
      },
      {
        type: 'text',
        md:
          '## SOLVE: one unknown in any formula\n\n' +
          'Some formulas cannot be rearranged neatly. A silicon diode in series with 1 kΩ across 5 V obeys both Ohm’s law and the diode law:\n\n' +
          '$\\dfrac{5 - V}{1000} = I_S\\left(e^{V/0.026} - 1\\right), \\qquad I_S = 10^{-14}\\ \\text{A}$\n\n' +
          '$V$ sits both outside and inside the exponential, so no amount of algebra isolates it. SOLVE finds it numerically: you type the equation with $X$ as the unknown, give a **starting guess**, and the calculator homes in on a root.',
      },
      {
        type: 'steps',
        title: 'Using SOLVE',
        items: [
          { title: 'Type the equation', md: 'In COMP (fx-115MS) or Calculate (fx-991EX). The unknown is the variable X: [[keys:ALPHA X]] on the fx-115MS; on the fx-991EX use the key labelled **x**. The = sign of an equation is [[keys:ALPHA =]] — the red = printed by the CALC key, not the big [[key:=]] key.' },
          { title: 'Start SOLVE', md: 'Press [[keys:SHIFT SOLVE]] (SOLVE is printed above CALC). The calculator asks for a value for X: this is your starting guess.' },
          { title: 'Give a sensible guess', md: 'For a silicon diode, 0.7 V. On the fx-115MS type it, press [[key:=]], then press [[keys:SHIFT SOLVE]] again. On the fx-991EX type it and press [[key:=]].' },
          { title: 'Read and judge the answer', md: 'X is shown. The fx-991EX also shows **L−R**, the left side minus the right side: it should be 0. Then ask whether the value is sensible.' },
        ],
      },
      {
        type: 'keys',
        title: 'SOLVE the diode circuit',
        caption: 'The last step checks the answer: the diode law solved for $V$, using the current that the answer gives. It returns the same voltage, so SOLVE found a true solution.',
        unit: 'V',
        calc: [
          {
            keys: {
              ms: '[(] 5 [−] [ALPHA][X] [)] [÷] 1000 [ALPHA][=] 1 [EXP] [(−)] 14 [×] [(] [SHIFT][eˣ] [(] [ALPHA][X] [÷] 0.026 [)] [−] 1 [)]',
              ex: '[(] 5 [−] [x] [)] [÷] 1000 [ALPHA][=] 1 [×10ˣ] [(−)] 14 [×] [(] [SHIFT][e■] [x] [÷] 0.026 [▶] [−] 1 [)]',
            },
            shows: { ms: '(5−X)÷1000=1ᴇ−14×(e^(X÷0.026)−1)', ex: '$(5-x)÷1000=1\\times10^{-14}\\times(e^{x÷0.026}-1)$' },
            label: 'Type the equation (ALPHA = is the equals sign of an equation)',
          },
          {
            keys: { ms: '[SHIFT][SOLVE] 0.7 [=] [SHIFT][SOLVE]', ex: '[SHIFT][SOLVE] 0.7 [=]' },
            shows: { ms: 'X= 0.6964845746', ex: ['x=0.6964845746', 'L−R=0'] },
            label: 'SOLVE from a starting guess of 0.7',
            note: { ms: 'The first SHIFT SOLVE asks for X: type the guess, press =, then SHIFT SOLVE again to start solving.', ex: 'The screen asks for x (the starting guess); = starts the search.' },
          },
          { expr: '0.026*ln((5-0.6964846)/1000/1e-14+1)', label: 'Check: $V = 0.026\\ln(I/I_S + 1)$ with $I = (5 - V)/1000$' },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'SOLVE needs a good guess',
        md:
          '* SOLVE finds **one** root, usually the one nearest the guess. A quadratic has two: solve again from another guess, or use the polynomial solver.\n' +
          '* A silly guess can fail. Starting the diode at 5 V asks for $e^{5/0.026}$, a number far too large for the calculator, and SOLVE stops with an error message instead of an answer.\n' +
          '* Solving takes a moment; if it seems stuck, press [[key:AC]] and start from a better guess.\n' +
          '* Formulas with sin or cos in them need the angle unit you meant (radians for $\\omega t$).',
      },
      {
        type: 'example',
        title: 'How long until a capacitor reaches a logic threshold?',
        problem: 'A 10 µF capacitor charges through 47 kΩ from 5 V. A logic input switches at 3.3 V. How long after the start does it switch?',
        steps: [
          'The time constant is $\\tau = RC$ = 47 kΩ × 10 µF = 0.47 s, and $v(t) = 5(1 - e^{-t/0.47})$.',
          'SOLVE route: type `3.3 = 5(1 − e^(−X÷0.47))` with [[keys:ALPHA =]] as the equals sign, press [[keys:SHIFT SOLVE]] and start from a guess of 0.5. It finds X ≈ 0.5070.',
          'Check route (rearranged by hand): $t = -\\tau\\ln(1 - 3.3/5)$ = −0.47 × ln 0.34 ≈ 0.5070 s. Both routes agree.',
        ],
        answer: 'About **0.507 s**.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 1 µF capacitor charges through 100 kΩ from 3.3 V. How long does it take to reach 2 V? Use SOLVE (guess 0.1), or rearrange.',
          answer: 0.09316,
          unit: 's',
          calc: [
            {
              keys: {
                ms: '2 [ALPHA][=] 3.3 [(] 1 [−] [SHIFT][eˣ] [(] [(−)] [ALPHA][X] [÷] 0.1 [)] [)] [SHIFT][SOLVE] 0.1 [=] [SHIFT][SOLVE]',
                ex: '2 [ALPHA][=] 3.3 [(] 1 [−] [SHIFT][e■] [(−)] [x] [÷] 0.1 [▶] [)] [SHIFT][SOLVE] 0.1 [=]',
              },
              shows: { ms: 'X= 0.0931558204', ex: 'x=0.0931558204' },
              label: 'SOLVE $2 = 3.3(1 - e^{-X/0.1})$ from a guess of 0.1 ($\\tau$ = 100 kΩ × 1 µF = 0.1 s)',
            },
            { expr: '-0.1*ln(1-2/3.3)', label: 'Check by the rearranged formula $t = -\\tau\\ln(1 - V/V_s)$' },
          ],
          explain: '$\\tau$ = 0.1 s and $t = -0.1\\ln(1 - 2/3.3)$ ≈ **0.0932 s** (93 ms).',
        },
      },
      {
        type: 'keypoints',
        items: [
          'The solvers take $a x + b y = c$: unknowns on the left in a fixed order, the constant on the right, 0 for a missing unknown.',
          'Type coefficients row by row; negative ones start with (−).',
          'fx-115MS: MODE MODE MODE 1 → Unknowns? 2 or 3, or ▶ Degree? 2 or 3. fx-991EX: MENU → Equation/Func → Simul Equation or Polynomial.',
          'Work in kΩ and mA (or mS and V) to keep the coefficients small, and say which units the answers are in.',
          'A negative mesh current flows the other way round; a negative or impossible root is thrown away.',
          'Complex roots: R⇔I on the fx-115MS (SHIFT Re⇔Im shows the imaginary part); $a + b\\,i$ on one line on the fx-991EX.',
          'SOLVE (SHIFT CALC) finds one unknown in any equation typed with ALPHA = ; give it a sensible starting guess.',
          'Check every solution by putting it back into the original equations.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Walking a loop gives $12 - 2.2I_1 - 4.7(I_1 - I_2) = 0$. Which row of coefficients ($a$, $b$, $c$) do you type into the solver?',
        choices: ['6.9, −4.7, 12', '2.2, 4.7, 12', '6.9, 4.7, −12', '−6.9, 4.7, 12'],
        answer: 0,
        explain: 'Open the bracket: $12 - 6.9I_1 + 4.7I_2 = 0$. Move the 12 across (it becomes positive on the right) and the unknowns stay on the left with flipped signs: $6.9I_1 - 4.7I_2 = 12$.',
      },
      {
        type: 'numeric',
        q: 'A 10 V source and $R_1$ = 2.2 kΩ form loop 1; $R_3$ = 3.3 kΩ is shared; loop 2 has only $R_2$ = 4.7 kΩ besides $R_3$. The mesh equations are $5.5I_1 - 3.3I_2 = 10$ and $-3.3I_1 + 8I_2 = 0$. What is $I_2$?',
        answer: 0.9967,
        unit: 'mA',
        calc: { eqn: [[5.5, -3.3, 10], [-3.3, 8, 0]], find: 'y' },
        explain: 'Solve the pair: $I_1$ ≈ 2.416 mA and $I_2$ ≈ **0.997 mA** (kΩ coefficients give mA). The second row needs its 0 typed as $c_2$.',
      },
      {
        type: 'numeric',
        q: 'Three node equations (conductances in mS, currents in mA): $1.5V_A - 0.5V_B = 6$, $-0.5V_A + 1.25V_B - 0.25V_C = 0$, $-0.25V_B + 0.45V_C = 0$. What is $V_B$?',
        answer: 2.118,
        unit: 'V',
        tolerance: 0.02,
        calc: { eqn: [[1.5, -0.5, 0, 6], [-0.5, 1.25, -0.25, 0], [0, -0.25, 0.45, 0]], find: 'y' },
        explain: 'Three unknowns, rows typed in order with their 0s: $V_A$ ≈ 4.706 V, $V_B$ ≈ **2.118 V**, $V_C$ ≈ 1.176 V.',
      },
      {
        type: 'tf',
        q: 'On the fx-115MS a negative coefficient such as −4.7 is typed with the minus key, [[key:−]], followed by 4.7.',
        answer: false,
        explain: 'Use [[key:(−)]], the negative-sign key, as the guide does for negative coefficients. The minus key is for subtraction.',
      },
      {
        type: 'multi',
        q: 'Which of these can the fx-115MS’s EQN mode solve? (choose all that apply)',
        choices: ['Two linear equations in two unknowns', 'Three linear equations in three unknowns', 'A cubic equation', 'Four linear equations in four unknowns', 'A quadratic with a complex coefficient'],
        answer: [0, 1, 2],
        explain: 'EQN on the fx-115MS handles up to three unknowns and up to degree 3, with real coefficients only. It can still **give** complex roots. Four unknowns needs the fx-991EX.',
      },
      {
        type: 'numeric',
        q: 'A 10 V source with 5 Ω internal resistance must deliver 2 W to a load. The power equation becomes $2R^2 - 80R + 50 = 0$. What is the **larger** load resistance that works?',
        answer: 39.36,
        unit: 'Ω',
        calc: { poly: [2, -80, 50], root: 1 },
        explain: 'The roots are about **39.36 Ω** and 0.635 Ω. Both are real loads; the larger one draws less current.',
      },
      {
        type: 'mcq',
        q: 'Solving a quadratic on the fx-115MS shows *x1=* −2500 with the **R⇔I** indicator lit. What does that mean?',
        choices: [
          'The root is complex: −2500 is its real part, and SHIFT Re⇔Im shows the imaginary part',
          'The calculator is in radians',
          'The equation has no solution',
          'The coefficients were typed in the wrong order',
        ],
        answer: 0,
        explain: 'R⇔I marks a complex result. The display starts with the real part; [[keys:SHIFT Re⇔Im]] switches to the imaginary part.',
      },
      {
        type: 'order',
        q: 'Put the fx-115MS keystrokes for solving two simultaneous equations in order.',
        items: [
          'MODE MODE MODE 1 (EQN)',
          '2 at Unknowns?',
          'a1 = b1 = c1 =',
          'a2 = b2 = c2 =',
          'Read x=, then ▼ for y=',
        ],
        explain: 'Choose EQN and the number of unknowns, type the first row then the second row, and the solution appears after the last coefficient.',
      },
      {
        type: 'match',
        q: 'Match each problem with the calculator tool that suits it best.',
        pairs: [
          ['Two mesh currents', 'Simultaneous equations (EQN / Simul Equation)'],
          ['A load resistance from a power equation', 'Polynomial, degree 2'],
          ['The diode voltage in a diode–resistor circuit', 'SOLVE'],
          ['Checking an answer', 'Substituting back in COMP / Calculate'],
        ],
        explain: 'Linear sets go to the simultaneous-equation solver, squared unknowns to the polynomial solver, anything that cannot be rearranged to SOLVE — and every answer gets checked by substitution.',
      },
      {
        type: 'numeric',
        q: 'SOLVE gives $t$ for $4 = 9(1 - e^{-t/0.22})$ (a 9 V source charging through $\\tau$ = 0.22 s). Check it with the rearranged formula: what is $t$?',
        answer: 0.1293,
        unit: 's',
        calc: [
          {
            keys: {
              ms: '4 [ALPHA][=] 9 [(] 1 [−] [SHIFT][eˣ] [(] [(−)] [ALPHA][X] [÷] 0.22 [)] [)] [SHIFT][SOLVE] 0.2 [=] [SHIFT][SOLVE]',
              ex: '4 [ALPHA][=] 9 [(] 1 [−] [SHIFT][e■] [(−)] [x] [÷] 0.22 [▶] [)] [SHIFT][SOLVE] 0.2 [=]',
            },
            shows: { ms: 'X= 0.1293154014', ex: 'x=0.1293154014' },
            label: 'SOLVE from a guess of 0.2',
          },
          { expr: '-0.22*ln(1-4/9)', label: 'Check: $t = -\\tau\\ln(1 - V/V_s)$' },
        ],
        explain: '$t = -0.22\\ln(1 - 4/9)$ = 0.22 × ln 1.8 ≈ **0.129 s**.',
      },
      { type: 'gen', exercise: 'calc-mesh-two-loop' },
      { type: 'gen', exercise: 'calc-node-three' },
      { type: 'gen', exercise: 'calc-quadratic-load' },
    ],
  });

  /* ------------------------------------------------------------ practice */
  const KOHM = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2, 10];
  const MS_EQN = 'fx-115MS: [[keys:MODE MODE MODE 1]]';
  const EX_EQN = 'fx-991EX: [[key:MENU]] Equation/Func → Simul Equation';

  EL.exercise({
    id: 'calc-mesh-two-loop',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Two mesh currents on the calculator',
    description: 'Write the two loop equations of a two-source circuit and let EQN / Equation/Func solve them.',
    difficulty: 2,
    generate(rng) {
      let V1, V2, R1, R2, R3, sol, find;
      for (let k = 0; k < 40; k++) {
        V1 = rng.pick([5, 6, 9, 10, 12, 15, 18, 24]);
        V2 = rng.pick([3, 5, 6, 9, 12]);
        R1 = rng.pick(KOHM); R2 = rng.pick(KOHM); R3 = rng.pick(KOHM);
        sol = solveLinear([[R1 + R3, -R3, V1], [R3, -(R2 + R3), V2]]);
        find = rng.pick(['x', 'y']);
        const v = find === 'x' ? sol[0] : sol[1];
        if (Math.abs(v) > 0.05) break;
      }
      const a1 = r3(R1 + R3), b2 = r3(-(R2 + R3));
      const rows = [[a1, -R3, V1], [R3, b2, V2]];
      const ans = find === 'x' ? sol[0] : sol[1];
      const name = find === 'x' ? '$I_1$' : '$I_2$';
      return {
        type: 'numeric',
        q: 'In the circuit, $V_1$ = ' + V1 + ' V, $V_2$ = ' + V2 + ' V (+ at the top), $R_1$ = ' + kohm(R1) + ', $R_2$ = ' + kohm(R2) + ' and the shared $R_3$ = ' + kohm(R3) + '. ' +
          'Both mesh currents are clockwise. Find ' + name + ' in mA (a negative answer means it really flows anticlockwise).',
        figure: meshSvg({ V1: V1 + ' V', V2: V2 + ' V', R1: kohm(R1), R2: kohm(R2), R3: kohm(R3) }),
        answer: Number(ans.toPrecision(6)),
        unit: 'mA',
        tolerance: 0.02,
        calc: { eqn: rows, find, label: '$x = I_1$, $y = I_2$ (mA)' },
        hint: 'Loop 1: $(R_1 + R_3)I_1 - R_3I_2 = V_1$. Loop 2 (down through $V_2$ is a drop): $R_3I_1 - (R_2 + R_3)I_2 = V_2$. Work in kΩ so the answers come out in mA.',
        solution: [
          'Loop 1: $' + a1 + 'I_1 - ' + R3 + 'I_2 = ' + V1 + '$',
          'Loop 2: $' + R3 + 'I_1 - ' + Math.abs(b2) + 'I_2 = ' + V2 + '$',
          MS_EQN + ', 2 at *Unknowns?*, then ' + rows.map((r) => r.map(sg).join(' [[key:=]] ')).join(' [[key:=]] ') + ' [[key:=]]. ' + EX_EQN + ', 2 unknowns, the same six numbers, then [[key:=]] to solve.',
          'Negative coefficients start with [[key:(−)]]. Read *x=* for $I_1$ and [[key:▼]] *y=* for $I_2$.',
          '$I_1$ ≈ ' + fmt(sol[0]) + ' mA, $I_2$ ≈ ' + fmt(sol[1]) + ' mA, so ' + name + ' ≈ **' + fmt(ans) + ' mA**.',
        ],
      };
    },
  });

  const LAD = [1, 2, 2.5, 4, 5, 10];
  EL.exercise({
    id: 'calc-node-three',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Three node voltages on the calculator',
    description: 'Write KCL at the three nodes of a ladder with conductances, and solve the 3 × 3 set.',
    difficulty: 3,
    generate(rng) {
      const Vs = rng.pick([5, 6, 9, 10, 12, 15]);
      const R = {};
      ['Ra', 'Rb', 'Rc', 'Rd', 'Re', 'Rf'].forEach((n) => (R[n] = rng.pick(LAD)));
      const G = {};
      Object.keys(R).forEach((n) => (G[n] = 1 / R[n]));
      const rows = [
        [r3(G.Ra + G.Rb + G.Rc), r3(-G.Rc), 0, r3(G.Ra * Vs)],
        [r3(-G.Rc), r3(G.Rc + G.Rd + G.Re), r3(-G.Re), 0],
        [0, r3(-G.Re), r3(G.Re + G.Rf), 0],
      ];
      const sol = solveLinear(rows);
      const find = rng.pick(['x', 'y', 'z']);
      const k = { x: 0, y: 1, z: 2 }[find];
      const node = ['A', 'B', 'C'][k];
      const lbl = {};
      Object.keys(R).forEach((n) => (lbl[n] = kohm(R[n])));
      lbl.Vs = Vs + ' V';
      return {
        type: 'numeric',
        q: 'In the ladder, $V_s$ = ' + Vs + ' V, $R_a$ = ' + kohm(R.Ra) + ', $R_b$ = ' + kohm(R.Rb) + ', $R_c$ = ' + kohm(R.Rc) + ', $R_d$ = ' + kohm(R.Rd) + ', $R_e$ = ' + kohm(R.Re) + ' and $R_f$ = ' + kohm(R.Rf) + '. ' +
          'Write KCL at A, B and C (conductances in mS) and solve. What is $V_' + node + '$?',
        figure: ladderSvg(lbl),
        answer: Number(sol[k].toPrecision(6)),
        unit: 'V',
        tolerance: 0.02,
        calc: { eqn: rows, find, label: '$x = V_A$, $y = V_B$, $z = V_C$ (volts)' },
        hint: 'At A: $(G_a + G_b + G_c)V_A - G_cV_B = G_aV_s$. At B: $-G_cV_A + (G_c + G_d + G_e)V_B - G_eV_C = 0$. At C: $-G_eV_B + (G_e + G_f)V_C = 0$, with $G = 1/R$ in mS.',
        solution: [
          'Conductances (mS): ' + ['Ra', 'Rb', 'Rc', 'Rd', 'Re', 'Rf'].map((n) => '$G_' + n[1] + '$ = ' + r3(G[n])).join(', ') + '.',
          'Rows: (' + rows[0].map(sg).join(', ') + '), (' + rows[1].map(sg).join(', ') + '), (' + rows[2].map(sg).join(', ') + ').',
          MS_EQN + ', 3 at *Unknowns?*, then the twelve numbers row by row, each followed by [[key:=]]. ' + EX_EQN + ', 3 unknowns, fill the table, [[key:=]].',
          'Type the 0s, and start negative numbers with [[key:(−)]]. Read *x=*, [[key:▼]] *y=*, [[key:▼]] *z=*.',
          '$V_A$ ≈ ' + fmt(sol[0]) + ' V, $V_B$ ≈ ' + fmt(sol[1]) + ' V, $V_C$ ≈ ' + fmt(sol[2]) + ' V, so $V_' + node + '$ ≈ **' + fmt(sol[k]) + ' V**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'calc-quadratic-load',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Load resistance from a power equation',
    description: 'Turn $P = V^2R/(R + r)^2$ into a quadratic and solve it with the polynomial solver.',
    difficulty: 2,
    generate(rng) {
      const V = rng.pick([5, 6, 9, 10, 12, 15, 24]);
      const r = rng.pick([0.5, 1, 2, 4, 5, 8, 10]);
      const Pmax = (V * V) / (4 * r);
      const P = Number((rng.pick([0.3, 0.4, 0.5, 0.6, 0.75, 0.8, 0.9]) * Pmax).toPrecision(2));
      const a = P, b = Number((2 * P * r - V * V).toPrecision(8)), c = Number((P * r * r).toPrecision(8));
      const D = b * b - 4 * a * c;
      const big = (-b + Math.sqrt(D)) / (2 * a), small = (-b - Math.sqrt(D)) / (2 * a);
      const want = rng.pick(['larger', 'smaller']);
      const ans = want === 'larger' ? big : small;
      return {
        type: 'numeric',
        q: 'A ' + V + ' V source has an internal resistance of ' + r + ' Ω. Which **' + want + '** load resistance takes exactly ' + P + ' W? ' +
          '(Start from $P = V^2R/(R + r)^2$ and gather everything on one side.)',
        answer: Number(ans.toPrecision(6)),
        unit: 'Ω',
        tolerance: 0.02,
        calc: { poly: [a, b, c], root: want === 'larger' ? 1 : 2, label: 'Roots of $' + a + 'R^2 ' + (b < 0 ? '- ' : '+ ') + Math.abs(b) + 'R + ' + c + ' = 0$' },
        hint: 'Multiply out $P(R + r)^2 = V^2R$: $PR^2 + (2Pr - V^2)R + Pr^2 = 0$. Then $a = P$, $b = 2Pr - V^2$, $c = Pr^2$.',
        solution: [
          '$' + P + '(R + ' + r + ')^2 = ' + V * V + 'R$ → $' + a + 'R^2 ' + (b < 0 ? '- ' : '+ ') + Math.abs(b) + 'R + ' + c + ' = 0$.',
          'fx-115MS: [[keys:MODE MODE MODE 1]], [[key:▶]], 2 at *Degree?*, then ' + [a, b, c].map(sg).join(' [[key:=]] ') + ' [[key:=]] (a negative $b$ starts with [[key:(−)]]). fx-991EX: [[key:MENU]] Equation/Func → Polynomial → $ax^2+bx+c$, the same three numbers, [[key:=]].',
          'Roots: $x_1$ ≈ ' + fmt(big) + ' Ω and $x_2$ ≈ ' + fmt(small) + ' Ω. Both are real loads, one on each side of the ' + r + ' Ω maximum-power point.',
          'The ' + want + ' one is **' + fmt(ans) + ' Ω**.',
        ],
      };
    },
  });
})();
