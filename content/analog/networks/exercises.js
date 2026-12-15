/* Network analysis (DC) — practice generators: series-parallel, ladders, Thevenin/Norton,
 * maximum power, superposition, Millman and the Wheatstone bridge. All numbers are generated;
 * resistors come from the E12 series. */
(function () {
  'use strict';
  const EL = window.EL;
  const SUPPLIES = [5, 6, 9, 10, 12, 15, 18, 20, 24];
  const par = (a, b) => (a * b) / (a + b);
  const U = EL.util;
  const v3 = (v) => U.sig(v, 4);
  /** Calculator keys (see js/engines/calc.js): numbers written for keying, e.g. ck`${V}/${R}`. */
  const ck = (strings, ...vals) => EL.calc.expr(strings, ...vals);

  function distinct(rng, n, min, max) {
    const out = [];
    let guard = 0;
    while (out.length < n && guard++ < 300) {
      const r = rng.resistor(min, max, 'E12');
      if (out.indexOf(r) < 0) out.push(r);
    }
    while (out.length < n) out.push(rng.resistor(min, max, 'E12'));
    return out;
  }

  /* ------------------------------------------------------------ figures */
  const S = () => EL.netSvg;
  const shortOhm = (r) => U.ohm(r).replace(/\s/g, '\u2009');

  /** R1 in series with R2 ∥ (R3 + R4), fed from Vs. */
  function spFig(Vs, R) {
    const b = S().start(400, 210, 'Series-parallel circuit');
    const C = b.C;
    const xS = 56;
    const xA = 196;
    const xB = 330;
    const yT = 46;
    const yB = 172;
    const ym = (yT + yB) / 2;
    b.wire([[xS, yB], [xB, yB]]);
    b.wire([[xS, yT], [xS, ym - 20]]);
    b.wire([[xS, ym + 20], [xS, yB]]);
    b.bat(xS, ym - 20, xS, ym + 20);
    b.res(xS, yT, xA, yT, { len: 46 });
    b.res(xA, yT, xB, yT, { len: 46 });
    b.res(xA, yT, xA, yB, { len: 46 });
    b.res(xB, yT, xB, yB, { len: 46 });
    b.dot(xA, yT);
    b.dot(xA, yB);
    b.text(xS - 20, ym + 4, Vs + ' V', { a: 'r', b: 1, sz: 13 });
    b.text((xS + xA) / 2, yT - 14, 'R_1 ' + shortOhm(R[0]), { sz: 12, b: 1 });
    b.text((xA + xB) / 2, yT - 14, 'R_3 ' + shortOhm(R[2]), { sz: 12, b: 1 });
    b.text(xA + 12, ym - 2, 'R_2', { a: 'l', sz: 12, b: 1 });
    b.text(xA + 12, ym + 13, shortOhm(R[1]), { a: 'l', sz: 11, c: C.muted });
    b.text(xB + 12, ym - 2, 'R_4', { a: 'l', sz: 12, b: 1 });
    b.text(xB + 12, ym + 13, shortOhm(R[3]), { a: 'l', sz: 11, c: C.muted });
    b.text(xA, yT - 30, 'A', { b: 1, sz: 12, c: C.field });
    b.text(xB, yT - 30, 'B', { b: 1, sz: 12, c: C.field });
    b.gnd(xA, yB);
    return b.svg(400);
  }

  /** Two-section ladder: rails S1, S2 and rungs P1, P2. */
  function ladderFig(Vs, S1, P1, S2, P2) {
    const b = S().start(380, 210, 'Two-section ladder network');
    const C = b.C;
    const x0 = 56;
    const x1 = 196;
    const x2 = 320;
    const yT = 46;
    const yB = 172;
    const ym = (yT + yB) / 2;
    b.wire([[x0, yB], [x2, yB]]);
    b.wire([[x0, yT], [x0, ym - 20]]);
    b.wire([[x0, ym + 20], [x0, yB]]);
    b.bat(x0, ym - 20, x0, ym + 20);
    b.res(x0, yT, x1, yT, { len: 46 });
    b.res(x1, yT, x2, yT, { len: 46 });
    b.res(x1, yT, x1, yB, { len: 46 });
    b.res(x2, yT, x2, yB, { len: 46 });
    b.dot(x1, yT);
    b.dot(x1, yB);
    b.text(x0 - 20, ym + 4, Vs + ' V', { a: 'r', b: 1, sz: 13 });
    b.text((x0 + x1) / 2, yT - 14, shortOhm(S1), { sz: 12, b: 1 });
    b.text((x1 + x2) / 2, yT - 14, shortOhm(S2), { sz: 12, b: 1 });
    b.text(x1 + 12, ym + 4, shortOhm(P1), { a: 'l', sz: 12, b: 1 });
    b.text(x2 + 12, ym + 4, shortOhm(P2), { a: 'l', sz: 12, b: 1 });
    b.text(x1, yT - 30, 'A', { b: 1, sz: 12, c: C.field });
    b.text(x2, yT - 30, 'B', { b: 1, sz: 12, c: C.field });
    b.gnd(x1, yB);
    return b.svg(380);
  }

  /** Thevenin problems: 'div' = Vs, R1 top, R2 bottom, R3 to A; 'isrc' = I ∥ R1, R2 to A. Optional load. */
  function thevFig(kind, a, load) {
    const b = S().start(load ? 420 : 360, 210, 'Network with output terminals A and B');
    const C = b.C;
    const xs = 56;
    const xm = 170;
    const xT = 290;
    const yT = 46;
    const yB = 172;
    const ym = (yT + yB) / 2;
    b.wire([[xs, yB], [xT, yB]]);
    if (kind === 'div') {
      b.wire([[xs, yT], [xs, ym - 20]]);
      b.wire([[xs, ym + 20], [xs, yB]]);
      b.bat(xs, ym - 20, xs, ym + 20);
      b.text(xs - 20, ym + 4, a.Vs + ' V', { a: 'r', b: 1, sz: 13 });
      b.res(xs, yT, xm, yT, { len: 46 });
      b.res(xm, yT, xm, yB, { len: 46 });
      b.res(xm, yT, xT, yT, { len: 46 });
      b.text((xs + xm) / 2, yT - 14, 'R_1 ' + shortOhm(a.R1), { sz: 12, b: 1 });
      b.text(xm + 12, ym - 2, 'R_2', { a: 'l', sz: 12, b: 1 });
      b.text(xm + 12, ym + 13, shortOhm(a.R2), { a: 'l', sz: 11, c: C.muted });
      b.text((xm + xT) / 2, yT - 14, 'R_3 ' + shortOhm(a.R3), { sz: 12, b: 1 });
    } else {
      b.wire([[xs, yT], [xm, yT]]);
      b.isrc(xs, yB, xs, yT, { r: 14 });
      b.text(xs - 20, ym + 4, U.fmt(a.I, 'A'), { a: 'r', b: 1, sz: 12 });
      b.res(xm, yT, xm, yB, { len: 46 });
      b.res(xm, yT, xT, yT, { len: 46 });
      b.text(xm + 12, ym - 2, 'R_1', { a: 'l', sz: 12, b: 1 });
      b.text(xm + 12, ym + 13, shortOhm(a.R1), { a: 'l', sz: 11, c: C.muted });
      b.text((xm + xT) / 2, yT - 14, 'R_2 ' + shortOhm(a.R2), { sz: 12, b: 1 });
    }
    b.dot(xm, yT);
    b.dot(xm, yB);
    b.term(xT, yT);
    b.term(xT, yB);
    b.text(xT + 2, yT - 12, 'A', { b: 1, sz: 13 });
    b.text(xT + 2, yB + 22, 'B', { b: 1, sz: 13 });
    if (load) {
      const xl = 370;
      b.wire([[xT, yT], [xl, yT], [xl, ym - 30]]);
      b.wire([[xT, yB], [xl, yB], [xl, ym + 30]]);
      b.res(xl, ym - 30, xl, ym + 30, { len: 46, c: C.analog });
      b.text(xl - 12, ym - 2, 'R_L', { a: 'r', sz: 12, b: 1, c: C.analog });
      b.text(xl - 12, ym + 13, shortOhm(load), { a: 'r', sz: 11, c: C.analog });
    }
    return b.svg(load ? 420 : 360);
  }

  /** Two voltage sources sharing R2: V1 –R1– A –R3– V2, R2 from A to ground. */
  function supFig(V1, R1, R2, R3, V2) {
    const b = S().start(400, 210, 'Two-source circuit');
    const C = b.C;
    const xL = 60;
    const xA = 200;
    const xR = 340;
    const yT = 50;
    const yB = 172;
    const ym = (yT + yB) / 2;
    b.wire([[xL, yB], [xR, yB]]);
    [[xL, V1, 'V_1', -1], [xR, V2, 'V_2', 1]].forEach(([x, v, n, side]) => {
      b.wire([[x, yT], [x, ym - 20]]);
      b.wire([[x, ym + 20], [x, yB]]);
      b.bat(x, ym - 20, x, ym + 20, { plusSide: -side });
      b.text(x - side * 20, ym - 2, n, { a: side > 0 ? 'r' : 'l', b: 1, sz: 12 });
      b.text(x - side * 20, ym + 13, v + ' V', { a: side > 0 ? 'r' : 'l', sz: 11, c: C.muted });
    });
    b.res(xL, yT, xA, yT, { len: 46 });
    b.res(xA, yT, xR, yT, { len: 46 });
    b.res(xA, yT, xA, yB, { len: 46 });
    b.dot(xA, yT);
    b.dot(xA, yB);
    b.text((xL + xA) / 2, yT - 14, 'R_1 ' + shortOhm(R1), { sz: 12, b: 1 });
    b.text((xA + xR) / 2, yT - 14, 'R_3 ' + shortOhm(R3), { sz: 12, b: 1 });
    b.text(xA - 12, ym - 2, 'R_2', { a: 'r', sz: 12, b: 1 });
    b.text(xA - 12, ym + 13, shortOhm(R2), { a: 'r', sz: 11, c: C.muted });
    b.arrow(xA + 14, ym - 14, xA + 14, ym + 12, { c: C.analog, head: 7 });
    b.text(xA + 22, ym + 4, 'I_2', { a: 'l', b: 1, sz: 12, c: C.analog });
    b.text(xA, yT - 30, 'A', { b: 1, sz: 12, c: C.field });
    return b.svg(400);
  }

  /** Bridge: R1 top-left, Rx bottom-left (A), R2 top-right, R3 bottom-right (B). */
  function bridgeFig(Vs, lab) {
    const b = S().start(380, 250, 'Wheatstone bridge');
    const C = b.C;
    const xs = 40;
    const xc = 216;
    const hw = 100;
    const yt = 40;
    const yb = 210;
    const ym = (yt + yb) / 2;
    const xl = xc - hw;
    const xr = xc + hw;
    b.wire([[xc, yt], [xc, yt - 16], [xs, yt - 16], [xs, ym - 20]]);
    b.bat(xs, ym - 20, xs, ym + 20, { plusSide: 1 });
    b.wire([[xs, ym + 20], [xs, yb + 16], [xc, yb + 16], [xc, yb]]);
    b.text(xs + 20, ym + 4, Vs + ' V', { a: 'l', b: 1, sz: 12 });
    b.res(xc, yt, xl, ym, { len: 40 });
    b.res(xl, ym, xc, yb, { len: 40, c: C.analog });
    b.res(xc, yt, xr, ym, { len: 40 });
    b.res(xr, ym, xc, yb, { len: 40 });
    const mxl = (xc + xl) / 2;
    const mxr = (xc + xr) / 2;
    b.text(mxl - 26, (yt + ym) / 2 - 4, lab[0], { a: 'r', b: 1, sz: 12 });
    b.text(mxl - 26, (ym + yb) / 2 + 8, lab[1], { a: 'r', b: 1, sz: 12, c: C.analog });
    b.text(mxr + 26, (yt + ym) / 2 - 4, lab[2], { a: 'l', b: 1, sz: 12 });
    b.text(mxr + 26, (ym + yb) / 2 + 8, lab[3], { a: 'l', b: 1, sz: 12 });
    b.wire([[xl, ym], [xc - 30, ym]]);
    b.wire([[xc + 30, ym], [xr, ym]]);
    b.term(xc - 30, ym);
    b.term(xc + 30, ym);
    b.text(xc, ym + 5, lab[4] || 'G', { b: 1, sz: 12, c: C.accent });
    [[xc, yt], [xc, yb], [xl, ym], [xr, ym]].forEach(([x, y]) => b.dot(x, y));
    b.text(xl - 6, ym - 10, 'A', { a: 'r', b: 1, sz: 12, c: C.field });
    b.text(xr + 6, ym - 10, 'B', { a: 'l', b: 1, sz: 12, c: C.field });
    return b.svg(380);
  }

  /* ------------------------------------------------------------ series-parallel */
  EL.exercise({
    id: 'sp-equivalent-resistance', subcategory: 'dc-circuits', lesson: 'series-parallel',
    title: 'Equivalent resistance of a series-parallel network',
    description: 'Reduce a four-resistor series-parallel network to one equivalent resistance.',
    difficulty: 1,
    generate(rng, { ohm }) {
      const R = distinct(rng, 4, 100, 10000);
      if (rng.bool()) {
        const R34 = R[2] + R[3];
        const Rp = par(R[1], R34);
        const RT = R[0] + Rp;
        return {
          type: 'numeric',
          q: 'What is the total resistance $R_T$ seen by the source? ($R_3$ and $R_4$ form one branch; $R_2$ is the other branch from node A to ground.)',
          figure: spFig(12, R),
          answer: RT, unit: 'Ω', tolerance: 0.01,
          hint: 'Start farthest from the source: $R_3 + R_4$, then in parallel with $R_2$, then add $R_1$.',
          calc: [
            { expr: ck`${R[2]}+${R[3]}`, label: '$R_{34}$', unit: 'Ω' },
            { expr: ck`par(${R[1]},Ans)`, label: '$R_2 \\parallel R_{34}$', unit: 'Ω' },
            { expr: ck`${R[0]}+Ans`, label: '$R_T$' },
          ],
          solution: [
            '$R_{34} = R_3 + R_4$ = ' + ohm(R[2]) + ' + ' + ohm(R[3]) + ' = ' + ohm(R34) + '.',
            '$R_{234} = R_2 \\parallel R_{34}$ = ' + ohm(R[1]) + ' × ' + ohm(R34) + ' / (' + ohm(R[1]) + ' + ' + ohm(R34) + ') = ' + ohm(Rp) + '.',
            '$R_T = R_1 + R_{234}$ = ' + ohm(R[0]) + ' + ' + ohm(Rp) + ' = **' + ohm(RT) + '**.',
          ],
        };
      }
      const A = par(R[0], R[1]);
      const B = par(R[2], R[3]);
      const RT = A + B;
      return {
        type: 'numeric',
        q: 'Two parallel pairs are connected in series: $R_1$ = ' + ohm(R[0]) + ' in parallel with $R_2$ = ' + ohm(R[1]) + ', followed by $R_3$ = ' + ohm(R[2]) + ' in parallel with $R_4$ = ' + ohm(R[3]) + '. What is the total resistance?',
        answer: RT, unit: 'Ω', tolerance: 0.01,
        hint: 'Work out each parallel pair (product over sum), then add the two results.',
        calc: [
          { expr: ck`par(${R[0]},${R[1]})`, label: '$R_1 \\parallel R_2$', store: 'A', unit: 'Ω' },
          { expr: ck`par(${R[2]},${R[3]})`, label: '$R_3 \\parallel R_4$', unit: 'Ω' },
          { expr: 'A+Ans', label: '$R_T$' },
        ],
        solution: [
          '$R_1 \\parallel R_2$ = ' + ohm(R[0]) + ' × ' + ohm(R[1]) + ' / (' + ohm(R[0]) + ' + ' + ohm(R[1]) + ') = ' + ohm(A) + '.',
          '$R_3 \\parallel R_4$ = ' + ohm(R[2]) + ' × ' + ohm(R[3]) + ' / (' + ohm(R[2]) + ' + ' + ohm(R[3]) + ') = ' + ohm(B) + '.',
          'In series: $R_T$ = ' + ohm(A) + ' + ' + ohm(B) + ' = **' + ohm(RT) + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'sp-branch-current', subcategory: 'dc-circuits', lesson: 'series-parallel',
    title: 'Branch current in a series-parallel circuit',
    description: 'Reduce the network, find the total current, then work back out to one branch.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const R = distinct(rng, 4, 220, 10000);
      const Vs = rng.pick(SUPPLIES);
      const R34 = R[2] + R[3];
      const Rp = par(R[1], R34);
      const RT = R[0] + Rp;
      const IT = Vs / RT;
      const VA = IT * Rp;
      const I2 = VA / R[1];
      const I34 = VA / R34;
      const which = rng.pick(['I2', 'I4', 'VB']);
      const ans = which === 'I2' ? I2 : which === 'I4' ? I34 : I34 * R[3];
      const ask = which === 'I2' ? 'the current through $R_2$' : which === 'I4' ? 'the current through $R_4$' : 'the voltage $V_B$ at node B, measured from ground';
      return {
        type: 'numeric',
        q: 'Find ' + ask + '.',
        figure: spFig(Vs, R),
        answer: ans, unit: which === 'VB' ? 'V' : 'A', tolerance: 0.02,
        hint: 'Reduce to $R_T$, find $I_T$, then find $V_A$ — both branches from A to ground share that voltage.',
        calc: [
          { expr: ck`${R[2]}+${R[3]}`, label: '$R_{34}$', store: 'B', unit: 'Ω' },
          { expr: ck`par(${R[1]},Ans)`, label: '$R_2 \\parallel R_{34}$', store: 'A', unit: 'Ω' },
          { expr: ck`${R[0]}+Ans`, label: '$R_T$', unit: 'Ω' },
          { expr: ck`${Vs}/Ans`, label: '$I_T$', unit: 'A' },
          { expr: 'Ans*A', label: '$V_A$', unit: 'V' },
        ].concat(which === 'I2' ? [{ expr: ck`Ans/${R[1]}`, label: '$I_2$' }]
          : which === 'I4' ? [{ expr: 'Ans/B', label: '$I_4$' }]
            : [{ expr: 'Ans/B', label: '$I_4$', unit: 'A' }, { expr: ck`Ans*${R[3]}`, label: '$V_B$' }]),
        solution: [
          '$R_{34}$ = ' + ohm(R34) + '; $R_2 \\parallel R_{34}$ = ' + ohm(Rp) + '; $R_T$ = ' + ohm(R[0]) + ' + ' + ohm(Rp) + ' = ' + ohm(RT) + '.',
          '$I_T$ = ' + Vs + ' V / ' + ohm(RT) + ' = ' + fmt(IT, 'A') + ', so $V_A = I_T \\cdot R_{234}$ = ' + fmt(VA, 'V') + '.',
          which === 'I2'
            ? '$I_2 = V_A / R_2$ = ' + fmt(VA, 'V') + ' / ' + ohm(R[1]) + ' = **' + fmt(I2, 'A') + '**.'
            : '$I_4 = V_A / (R_3 + R_4)$ = ' + fmt(VA, 'V') + ' / ' + ohm(R34) + ' = ' + (which === 'I4' ? '**' + fmt(I34, 'A') + '**.' : fmt(I34, 'A') + '.'),
          which === 'VB' ? '$V_B = I_4 \\cdot R_4$ = ' + fmt(I34, 'A') + ' × ' + ohm(R[3]) + ' = **' + fmt(ans, 'V') + '**.' : 'Check: $I_2 + I_4$ = ' + fmt(I2 + I34, 'A') + ' = $I_T$ ✓.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'ladder-voltage', subcategory: 'dc-circuits', lesson: 'series-parallel',
    title: 'Node voltage in a ladder network',
    description: 'Solve a two-section ladder from the far end, then work forwards to a node voltage.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const Vs = rng.pick(SUPPLIES);
      let S1, P1, S2, P2, Rend, Rp, RT, IT, VA, VB;
      let guard = 0;
      do {
        [S1, P1, S2, P2] = distinct(rng, 4, 220, 10000);
        Rend = S2 + P2;
        Rp = par(P1, Rend);
        RT = S1 + Rp;
        IT = Vs / RT;
        VA = IT * Rp;
        VB = (VA * P2) / Rend;
      } while (VB < 0.05 * Vs && guard++ < 40);
      const askB = rng.int(0, 2) > 0;
      return {
        type: 'numeric',
        q: 'In this two-section ladder, what is the voltage at node ' + (askB ? 'B' : 'A') + ', measured from ground?',
        figure: ladderFig(Vs, S1, P1, S2, P2),
        answer: askB ? VB : VA, unit: 'V', tolerance: 0.02,
        hint: 'Start at the far end: the last rail and rung are in series; that pair is in parallel with the first rung.',
        calc: [
          { expr: ck`${S2}+${P2}`, label: 'Far end: rail + rung', store: 'B', unit: 'Ω' },
          { expr: ck`par(${P1},Ans)`, label: 'In parallel with the first rung', store: 'A', unit: 'Ω' },
          { expr: ck`${S1}+Ans`, label: '$R_T$', unit: 'Ω' },
          { expr: ck`${Vs}/Ans`, label: '$I_T$', unit: 'A' },
          { expr: 'Ans*A', label: '$V_A$', unit: 'V' },
        ].concat(askB ? [{ expr: ck`Ans*${P2}/B`, label: '$V_B$ (divider)' }] : []),
        solution: [
          'Far end: ' + ohm(S2) + ' + ' + ohm(P2) + ' = ' + ohm(Rend) + '. In parallel with the ' + ohm(P1) + ' rung: ' + ohm(Rp) + '.',
          '$R_T$ = ' + ohm(S1) + ' + ' + ohm(Rp) + ' = ' + ohm(RT) + ', so $I_T$ = ' + Vs + ' V / ' + ohm(RT) + ' = ' + fmt(IT, 'A') + '.',
          '$V_A = I_T$ × ' + ohm(Rp) + ' = ' + (askB ? fmt(VA, 'V') + '.' : '**' + fmt(VA, 'V') + '**.'),
          askB ? 'The last section is a divider: $V_B$ = ' + fmt(VA, 'V') + ' × ' + ohm(P2) + ' / ' + ohm(Rend) + ' = **' + fmt(VB, 'V') + '**.' : 'Equivalently, the first rail drops ' + fmt(IT * S1, 'V') + ', and ' + Vs + ' V − ' + fmt(IT * S1, 'V') + ' = ' + fmt(VA, 'V') + '.',
        ],
      };
    },
  });

  /* ------------------------------------------------------------ Thevenin / Norton */
  function thevCircuit(rng) {
    if (rng.int(0, 2) > 0) {
      const [R1, R2, R3] = distinct(rng, 3, 470, 10000);
      const Vs = rng.pick(SUPPLIES);
      return { kind: 'div', Vs, R1, R2, R3, VTH: (Vs * R2) / (R1 + R2), RTH: R3 + par(R1, R2) };
    }
    const I = rng.pick([1, 1.5, 2, 2.5, 3, 4, 5]) * 1e-3;
    const R1 = rng.resistor(470, Math.min(10000, 20 / I), 'E12');
    let R2 = rng.resistor(470, 10000, 'E12');
    if (R2 === R1) R2 = rng.resistor(470, 10000, 'E12');
    return { kind: 'isrc', I, R1, R2, VTH: I * R1, RTH: R1 + R2 };
  }
  /** Calculator steps for V_TH and for R_TH of a thevCircuit. */
  function thevKeys(c) {
    if (c.kind === 'div') {
      return {
        V: { expr: ck`${c.Vs}*${c.R2}/(${c.R1}+${c.R2})`, label: '$V_{TH}$', unit: 'V' },
        R: [{ expr: ck`par(${c.R1},${c.R2})`, label: '$R_1 \\parallel R_2$', unit: 'Ω' }, { expr: ck`Ans+${c.R3}`, label: '$R_{TH}$', unit: 'Ω' }],
      };
    }
    return {
      V: { expr: ck`${c.I}*${c.R1}`, label: '$V_{TH}$', unit: 'V' },
      R: [{ expr: ck`${c.R1}+${c.R2}`, label: '$R_{TH}$', unit: 'Ω' }],
    };
  }
  function thevSteps(c, fmt, ohm, which) {
    const out = [];
    if (c.kind === 'div') {
      if (which !== 'R') out.push('With A–B open, $R_3$ carries no current, so $V_{TH}$ is the divider voltage across $R_2$: ' + c.Vs + ' V × ' + ohm(c.R2) + ' / (' + ohm(c.R1) + ' + ' + ohm(c.R2) + ') = ' + fmt(c.VTH, 'V') + '.');
      if (which !== 'V') out.push('Short the source: $R_1 \\parallel R_2$ = ' + ohm(par(c.R1, c.R2)) + ', plus $R_3$: $R_{TH}$ = ' + ohm(c.RTH) + '.');
    } else {
      if (which !== 'R') out.push('With A–B open, $R_2$ carries no current, so all of the source current flows through $R_1$: $V_{TH}$ = ' + U.fmt(c.I, 'A') + ' × ' + ohm(c.R1) + ' = ' + fmt(c.VTH, 'V') + '.');
      if (which !== 'V') out.push('Kill the current source by **opening** it: $R_{TH} = R_1 + R_2$ = ' + ohm(c.R1) + ' + ' + ohm(c.R2) + ' = ' + ohm(c.RTH) + '.');
    }
    return out;
  }

  EL.exercise({
    id: 'thevenin-voltage', subcategory: 'dc-circuits', lesson: 'thevenin-norton',
    title: 'Thevenin voltage',
    description: 'Find the open-circuit voltage at terminals A–B.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const c = thevCircuit(rng);
      const st = thevSteps(c, fmt, ohm, 'V');
      st[st.length - 1] = st[st.length - 1].replace(/= ([^=]*)\.$/, '= **$1**.');
      return {
        type: 'numeric',
        q: 'What is the Thevenin voltage $V_{TH}$ between terminals A and B?',
        figure: thevFig(c.kind, c),
        answer: c.VTH, unit: 'V', tolerance: 0.02,
        hint: 'Leave A–B open. Which resistor carries no current then?',
        calc: [thevKeys(c).V],
        solution: st,
      };
    },
  });

  EL.exercise({
    id: 'thevenin-resistance', subcategory: 'dc-circuits', lesson: 'thevenin-norton',
    title: 'Thevenin resistance',
    description: 'Kill the source and find the resistance looking back into terminals A–B.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const c = thevCircuit(rng);
      const st = thevSteps(c, fmt, ohm, 'R');
      st[st.length - 1] = st[st.length - 1].replace(/= ([^=]*)\.$/, '= **$1**.');
      return {
        type: 'numeric',
        q: 'What is the Thevenin resistance $R_{TH}$ seen from terminals A and B?',
        figure: thevFig(c.kind, c),
        answer: c.RTH, unit: 'Ω', tolerance: 0.01,
        hint: c.kind === 'div' ? 'Replace the voltage source by a short, then combine the resistors as seen from A–B.' : 'A killed current source is an open circuit.',
        calc: thevKeys(c).R,
        solution: st,
      };
    },
  });

  EL.exercise({
    id: 'thevenin-load-current', subcategory: 'dc-circuits', lesson: 'thevenin-norton',
    title: 'Load current from a Thevenin equivalent',
    description: 'Thevenize the network, then reconnect the load.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const c = thevCircuit(rng);
      const RL = rng.resistor(470, 22000, 'E12');
      const IL = c.VTH / (c.RTH + RL);
      return {
        type: 'numeric',
        q: 'What current flows through the load $R_L$?',
        figure: thevFig(c.kind, c, RL),
        answer: IL, unit: 'A', tolerance: 0.02,
        hint: 'Remove $R_L$, find $V_{TH}$ and $R_{TH}$, then $I_L = V_{TH}/(R_{TH} + R_L)$.',
        calc: [Object.assign(thevKeys(c).V, { store: 'A' })].concat(thevKeys(c).R, [{ expr: ck`A/(Ans+${RL})`, label: '$I_L$' }]),
        solution: thevSteps(c, fmt, ohm).concat([
          'Reconnect the load: $I_L$ = ' + fmt(c.VTH, 'V') + ' / (' + ohm(c.RTH) + ' + ' + ohm(RL) + ') = **' + fmt(IL, 'A') + '**.',
        ]),
      };
    },
  });

  EL.exercise({
    id: 'norton-conversion', subcategory: 'dc-circuits', lesson: 'thevenin-norton',
    title: 'Thevenin–Norton conversion',
    description: 'Convert a Thevenin equivalent to a Norton equivalent or back.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const R = rng.resistor(100, 22000, 'E12');
      if (rng.bool()) {
        const V = rng.pick([1.5, 3, 4.5, 5, 6, 9, 10, 12, 15, 24]);
        const I = V / R;
        return {
          type: 'numeric',
          q: 'A source has $V_{TH}$ = ' + V + ' V and $R_{TH}$ = ' + ohm(R) + '. What is the current $I_N$ of its Norton equivalent?',
          answer: I, unit: 'A', tolerance: 0.02,
          hint: '$I_N$ is the short-circuit current.',
          calc: ck`${V}/${R}`,
          solution: ['Short the terminals: only $R_{TH}$ limits the current. $I_N = V_{TH}/R_{TH}$ = ' + V + ' V / ' + ohm(R) + ' = **' + fmt(I, 'A') + '**, in parallel with $R_N$ = ' + ohm(R) + '.'],
        };
      }
      const I = rng.pick([0.5, 1, 1.2, 2, 2.5, 3, 4, 5, 8, 10]) * 1e-3;
      const Rn = rng.resistor(100, Math.min(22000, 24 / I), 'E12');
      const V = I * Rn;
      return {
        type: 'numeric',
        q: 'A Norton equivalent is a ' + U.fmt(I, 'A') + ' current source in parallel with ' + ohm(Rn) + '. What is its Thevenin voltage?',
        answer: V, unit: 'V', tolerance: 0.02,
        hint: 'With the terminals open, all of $I_N$ flows through $R_N$.',
        calc: ck`${I}*${Rn}`,
        solution: ['$V_{TH} = I_N R_N$ = ' + U.fmt(I, 'A') + ' × ' + ohm(Rn) + ' = **' + fmt(V, 'V') + '**, in series with $R_{TH}$ = ' + ohm(Rn) + '.'],
      };
    },
  });

  EL.exercise({
    id: 'max-power-load', subcategory: 'dc-circuits', lesson: 'thevenin-norton',
    title: 'Maximum power to a load',
    description: 'Find the best load for a network and the power it receives.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const c = thevCircuit(rng);
      const P = (c.VTH * c.VTH) / (4 * c.RTH);
      return {
        type: 'numeric',
        q: 'A load resistor is to be connected across A–B. What is the **largest** power it can receive (with the best choice of load)?',
        figure: thevFig(c.kind, c),
        answer: P, unit: 'W', tolerance: 0.02,
        hint: 'Find $V_{TH}$ and $R_{TH}$. The best load is $R_L = R_{TH}$.',
        calc: [Object.assign(thevKeys(c).V, { store: 'A' })].concat(thevKeys(c).R, [{ expr: 'A^2/(4*Ans)', label: '$P_{max}$' }]),
        solution: thevSteps(c, fmt, ohm).concat([
          'Maximum power transfer: $R_L = R_{TH}$ = ' + ohm(c.RTH) + '.',
          '$P_{max} = V_{TH}^2 / 4R_{TH}$ = (' + fmt(c.VTH, 'V') + ')² / (4 × ' + ohm(c.RTH) + ') = **' + fmt(P, 'W') + '**.',
        ]),
      };
    },
  });

  /* ------------------------------------------------------------ superposition and Millman */
  EL.exercise({
    id: 'superposition-current', subcategory: 'dc-circuits', lesson: 'superposition',
    title: 'Current by superposition',
    description: 'Two voltage sources share a resistor: add the current each causes on its own.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const [R1, R2, R3] = distinct(rng, 3, 470, 10000);
      const V1 = rng.pick(SUPPLIES);
      let V2 = rng.pick(SUPPLIES);
      if (V2 === V1) V2 = V1 === 24 ? 12 : V1 + 3;
      const pa = par(R2, R3);
      const VA1 = (V1 * pa) / (R1 + pa);
      const pb = par(R1, R2);
      const VA2 = (V2 * pb) / (R3 + pb);
      const I1 = VA1 / R2;
      const I2 = VA2 / R2;
      return {
        type: 'numeric',
        q: 'Use superposition to find the current $I_2$ through $R_2$ (downwards).',
        figure: supFig(V1, R1, R2, R3, V2),
        answer: I1 + I2, unit: 'A', tolerance: 0.02,
        hint: 'With $V_2$ shorted, $R_2$ and $R_3$ are in parallel. With $V_1$ shorted, $R_1$ and $R_2$ are in parallel.',
        calc: [
          { expr: ck`par(${R2},${R3})`, label: '$V_1$ alone: $R_2 \\parallel R_3$', unit: 'Ω' },
          { expr: ck`${V1}*Ans/(${R1}+Ans)`, label: '$V_A′$', unit: 'V' },
          { expr: ck`Ans/${R2}`, label: '$I_2′$', store: 'A', unit: 'A' },
          { expr: ck`par(${R1},${R2})`, label: '$V_2$ alone: $R_1 \\parallel R_2$', unit: 'Ω' },
          { expr: ck`${V2}*Ans/(${R3}+Ans)`, label: '$V_A″$', unit: 'V' },
          { expr: ck`Ans/${R2}`, label: '$I_2″$', unit: 'A' },
          { expr: 'A+Ans', label: '$I_2$' },
        ],
        solution: [
          '**$V_1$ alone** ($V_2$ shorted): $R_2 \\parallel R_3$ = ' + ohm(pa) + '. Divider: $V_A′$ = ' + V1 + ' V × ' + ohm(pa) + ' / (' + ohm(R1) + ' + ' + ohm(pa) + ') = ' + fmt(VA1, 'V') + ', so $I_2′$ = ' + fmt(I1, 'A') + '.',
          '**$V_2$ alone** ($V_1$ shorted): $R_1 \\parallel R_2$ = ' + ohm(pb) + '. Divider: $V_A″$ = ' + V2 + ' V × ' + ohm(pb) + ' / (' + ohm(R3) + ' + ' + ohm(pb) + ') = ' + fmt(VA2, 'V') + ', so $I_2″$ = ' + fmt(I2, 'A') + '.',
          'Both push current down through $R_2$, so they add: $I_2$ = ' + fmt(I1, 'A') + ' + ' + fmt(I2, 'A') + ' = **' + fmt(I1 + I2, 'A') + '** ($V_A$ = ' + fmt(VA1 + VA2, 'V') + ').',
        ],
      };
    },
  });

  EL.exercise({
    id: 'millman-voltage', subcategory: 'dc-circuits', lesson: 'superposition',
    title: 'Common voltage by Millman’s theorem',
    description: 'Parallel branches with sources: find the voltage of the common node.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const R = distinct(rng, 3, 100, 10000);
      const V1 = rng.pick(SUPPLIES);
      let V2 = rng.pick(SUPPLIES.concat([0]));
      if (V2 === V1) V2 = V1 > 6 ? V1 - 3 : V1 + 3;
      const loadOnly = rng.int(0, 2) > 0;
      const V3 = loadOnly ? 0 : rng.pick([1.5, 3, 4.5, 6]);
      const num = V1 / R[0] + V2 / R[1] + V3 / R[2];
      const den = 1 / R[0] + 1 / R[1] + 1 / R[2];
      const VM = num / den;
      const br = (V, r) => (V ? V + ' V in series with ' + ohm(r) : 'a ' + ohm(r) + ' resistor alone');
      return {
        type: 'numeric',
        q: 'Three branches are connected in parallel between the same two nodes: ' + br(V1, R[0]) + '; ' + br(V2, R[1]) + '; and ' + br(V3, R[2]) + '. All sources have their + terminal towards the top node. What is the voltage between the two nodes?',
        answer: VM, unit: 'V', tolerance: 0.02,
        hint: '$V_M = \\sum (V_k/R_k) / \\sum (1/R_k)$; a branch without a source contributes 0 to the top line.',
        calc: [
          { expr: [[V1, R[0]], [V2, R[1]], [V3, R[2]]].filter(([V]) => V).map(([V, r]) => ck`${V}/${r}`).join('+'), label: 'Top line', store: 'A', unit: 'A' },
          { expr: R.map((r) => ck`1/${r}`).join('+'), label: 'Bottom line', unit: 'S' },
          { expr: 'A/Ans', label: '$V_M$' },
        ],
        solution: [
          'Top line: ' + [[V1, R[0]], [V2, R[1]], [V3, R[2]]].map(([V, r]) => V + ' V / ' + ohm(r)).join(' + ') + ' = ' + fmt(num, 'A') + '.',
          'Bottom line: ' + R.map((r) => '1/' + ohm(r)).join(' + ') + ' = ' + fmt(den, 'S') + '.',
          '$V_M$ = ' + fmt(num, 'A') + ' / ' + fmt(den, 'S') + ' = **' + fmt(VM, 'V') + '**.',
        ],
      };
    },
  });

  /* ------------------------------------------------------------ Wheatstone bridge */
  EL.exercise({
    id: 'bridge-unknown', subcategory: 'dc-circuits', lesson: 'wheatstone-bridge',
    title: 'Unknown resistance from a balanced bridge',
    description: 'Use the balance condition with a ratio and a decade-box reading.',
    difficulty: 1,
    generate(rng, { ohm }) {
      const ratio = rng.pick([0.01, 0.1, 1, 10, 100]);
      const R2 = rng.pick([1000, 10000]);
      const R1 = ratio * R2;
      const R3 = rng.int(1000, 9999);
      const Rx = (R3 * R1) / R2;
      return {
        type: 'numeric',
        q: 'The bridge is balanced (the galvanometer reads zero) with $R_1$ = ' + ohm(R1) + ', $R_2$ = ' + ohm(R2) + ' and the decade box $R_3$ set to ' + R3 + ' Ω. What is $R_x$?',
        figure: bridgeFig(rng.pick([2, 5, 6, 10]), ['R_1', 'R_x', 'R_2', 'R_3']),
        answer: Rx, unit: 'Ω', tolerance: 0.002,
        hint: 'At balance $R_x/R_1 = R_3/R_2$.',
        calc: [{ expr: ck`${R1}/${R2}`, label: 'Ratio $R_1/R_2$' }, { expr: ck`${R3}*Ans`, label: '$R_x$' }],
        solution: [
          'Balance: $R_x = R_3 \\cdot R_1/R_2$.',
          'Ratio $R_1/R_2$ = ' + ohm(R1) + ' / ' + ohm(R2) + ' = ' + ratio + '.',
          '$R_x$ = ' + R3 + ' Ω × ' + ratio + ' = **' + U.fmt(Rx, 'Ω', { digits: 4 }) + '**. The supply voltage does not matter.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'bridge-output', subcategory: 'dc-circuits', lesson: 'wheatstone-bridge',
    title: 'Output of an unbalanced bridge',
    description: 'Two dividers: find $V_A - V_B$, or the output of a strain-gauge quarter bridge.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      if (rng.bool()) {
        const GF = rng.pick([2.0, 2.0, 2.05, 2.1]);
        const eps = rng.int(2, 30) * 50;
        const Vs = rng.pick([2.5, 3, 5, 6, 10]);
        const R0 = rng.pick([120, 350, 1000]);
        const V = (Vs * GF * eps * 1e-6) / 4;
        return {
          type: 'numeric',
          q: 'A ' + R0 + ' Ω strain gauge with a gauge factor of ' + GF.toFixed(2) + ' forms a quarter bridge with three ' + R0 + ' Ω resistors and a ' + Vs + ' V supply. The gauge is strained by ' + eps + ' µε. Using the quarter-bridge approximation, what is the output voltage?',
          answer: V, unit: 'V', tolerance: 0.02,
          hint: '$V_{out} \\approx V_S \\cdot GF \\cdot \\varepsilon / 4$, with ε in plain numbers (1 µε = 10⁻⁶).',
          calc: ck`${Vs}*${GF}*${eps}e-6/4`, // eps is a whole number of microstrain
          solution: [
            'The resistance change is $\\Delta R = R \\cdot GF \\cdot \\varepsilon$ = ' + R0 + ' × ' + GF + ' × ' + eps + ' × 10⁻⁶ = ' + v3(R0 * GF * eps * 1e-6) + ' Ω.',
            '$V_{out} \\approx V_S \\cdot GF \\cdot \\varepsilon/4$ = ' + Vs + ' × ' + GF + ' × ' + eps + ' × 10⁻⁶ / 4 = **' + fmt(V, 'V') + '**.',
          ],
        };
      }
      let R1;
      let R2;
      let R3;
      let Rx;
      let VA;
      let VB;
      let guard = 0;
      const Vs = rng.pick([5, 6, 9, 10, 12, 15]);
      do {
        [R1, R2, R3, Rx] = distinct(rng, 4, 470, 10000);
        VA = (Vs * Rx) / (R1 + Rx);
        VB = (Vs * R3) / (R2 + R3);
      } while (Math.abs(VA - VB) < 0.05 * Vs && guard++ < 50);
      const Vo = VA - VB;
      return {
        type: 'numeric',
        q: 'In this bridge $R_1$ = ' + ohm(R1) + ', $R_x$ = ' + ohm(Rx) + ', $R_2$ = ' + ohm(R2) + ' and $R_3$ = ' + ohm(R3) + '. Nothing is connected between A and B. What is $V_A - V_B$? (Give the sign.)',
        figure: bridgeFig(Vs, ['R_1', 'R_x', 'R_2', 'R_3', ' ']),
        answer: Vo, unit: 'V', tolerance: 0.02,
        hint: 'Each side is a voltage divider: $V_A = V_S R_x/(R_1 + R_x)$ and $V_B = V_S R_3/(R_2 + R_3)$.',
        calc: [
          { expr: ck`${Vs}*${Rx}/(${R1}+${Rx})`, label: '$V_A$', store: 'A', unit: 'V' },
          { expr: ck`${Vs}*${R3}/(${R2}+${R3})`, label: '$V_B$', unit: 'V' },
          { expr: 'A-Ans', label: '$V_A - V_B$' },
        ],
        solution: [
          '$V_A$ = ' + Vs + ' V × ' + ohm(Rx) + ' / (' + ohm(R1) + ' + ' + ohm(Rx) + ') = ' + fmt(VA, 'V') + '.',
          '$V_B$ = ' + Vs + ' V × ' + ohm(R3) + ' / (' + ohm(R2) + ' + ' + ohm(R3) + ') = ' + fmt(VB, 'V') + '.',
          '$V_A - V_B$ = **' + fmt(Vo, 'V') + '**' + (Vo < 0 ? ' — negative: node B is higher than node A.' : '.'),
        ],
      };
    },
  });
})();
