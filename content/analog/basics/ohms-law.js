/* Lesson: Ohm’s law */
(function () {
  'use strict';

  const F = EL.basicsFigs;

  const oneR = F.oneR;

  /* The two rules of thumb before the formula: twice the voltage, twice the resistance. */
  function pushSvg() {
    const b = F.start(720, 232, 'Three circuits of a battery and a resistor. 6 volts across 3 ohms drives 2 amperes. Twice the voltage, 12 volts across 3 ohms, drives 4 amperes. Twice the resistance, 6 volts across 6 ohms, drives 1 ampere');
    const C = b.C;
    [['To start with', '6 V', '3 Ω', '2 A', '', null, null], ['Twice the voltage', '12 V', '3 Ω', '4 A', 'the current doubles', C.accent, null], ['Twice the resistance', '6 V', '6 Ω', '1 A', 'the current halves', null, C.accent]].forEach(([title, v, r, i, note, vc, rc], k) => {
      const x0 = 10 + k * 237;
      b.panel(x0, 10, 226, 212, title);
      oneR(b, x0 + 72, 72, { v, r, i, vc, rc });
      if (note) b.text(x0 + 113, 204, note, { b: 1, sz: 13, c: C.analog });
    });
    return b.svg();
  }

  /* The "Ohm’s law triangle" memory aid: the triangle, and the three ways of covering one letter. */
  function triangleSvg() {
    const b = F.start(720, 226, 'The Ohm’s law triangle: V in the top part, I and R side by side in the bottom part. Covering V leaves I beside R: V equals I times R. Covering I leaves V over R: I equals V divided by R. Covering R leaves V over I: R equals V divided by I');
    const C = b.C;
    const tri = (cx, yTop, h, hw, sz, cover) => {
      const yb = yTop + h, ymid = yTop + h * 0.56, hm = hw * 0.56;
      const cells = {
        V: [[cx, yTop], [cx + hm, ymid], [cx - hm, ymid]],
        I: [[cx - hm, ymid], [cx, ymid], [cx, yb], [cx - hw, yb]],
        R: [[cx, ymid], [cx + hm, ymid], [cx + hw, yb], [cx, yb]],
      };
      if (cover) b.path('M' + cells[cover].map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' L') + 'Z', { fill: C.line, c: 'none' });
      b.path('M' + cx + ',' + yTop + ' L' + (cx + hw) + ',' + yb + ' L' + (cx - hw) + ',' + yb + 'Z', { c: C.ink, w: 2.2 });
      b.line(cx - hm, ymid, cx + hm, ymid, { w: 2 });
      b.line(cx, ymid, cx, yb, { w: 2 });
      const col = { V: C.accent, I: C.analog, R: C.ink };
      const at = { V: [cx, ymid - h * 0.1], I: [cx - hw * 0.36, yb - h * 0.11], R: [cx + hw * 0.36, yb - h * 0.11] };
      ['V', 'I', 'R'].forEach((q) => b.text(at[q][0], at[q][1], q, { b: 1, it: 1, sz, c: q === cover ? C.muted : col[q] }));
    };
    tri(118, 26, 164, 98, 30, null);
    b.text(118, 214, 'V on top, I and R below', { sz: 12.5, c: C.muted });
    [['V', 'V = I × R', 'I beside R: multiply'], ['I', 'I = V / R', 'V over R: divide'], ['R', 'R = V / I', 'V over I: divide']].forEach(([q, formula, how], k) => {
      const cx = 326 + k * 148;
      b.text(cx, 34, 'cover ' + q, { sz: 13, c: C.muted });
      tri(cx, 46, 96, 58, 18, q);
      b.text(cx, 176, formula, { b: 1, sz: 17 });
      b.text(cx, 198, how, { sz: 12.5, c: C.muted });
    });
    return b.svg();
  }

  /* V–I graphs computed from the formulas: two resistors (straight lines of slope 1/R) and the bench's 12 V lamp
   * (I = 0.25 A × (V / 12 V)^0.6, the same rule as the lamp of the DC bench) against a 48 Ω resistor. */
  function viSvg() {
    const b = F.start(720, 318, 'Left: current against voltage for a 1 kilohm and a 2 kilohm resistor, two straight lines through the origin; on the 1 kilohm line 4 more volts give 4 more milliamperes, a slope of 1 milliampere per volt, and the 2 kilohm line is half as steep. Right: the curve of a 12 volt lamp bends over; it meets the straight line of a 48 ohm resistor at 12 volts and 250 milliamperes, but at 3 volts the lamp carries 109 milliamperes, a resistance of only 28 ohms');
    const C = b.C;
    b.panel(10, 10, 345, 298, 'Resistors: straight lines');
    let P = b.plot({ x: 70, y: 70, w: 262, h: 182, x0: 0, x1: 10, y0: 0, y1: 10 });
    P.xticks([0, 2, 4, 6, 8, 10], (v) => v + ' V');
    P.yticks([0, 2, 4, 6, 8, 10], (v) => v + ' mA');
    P.axes();
    P.curve((v) => v / 2, 0, 10, { c: C.field, w: 2.4, n: 2 });
    P.curve((v) => v / 1, 0, 10, { c: C.accent, w: 2.6, n: 2 });
    // slope triangle on the 1 kΩ line, between 4 V and 8 V
    P.path([[4, 4], [8, 4], [8, 8]], { c: C.analog, w: 1.8, dash: '5 4' });
    b.text(P.X(6.45), P.Y(4) - 7, 'ΔV = 4 V', { sz: 12.5, b: 1, c: C.analog });
    b.text(P.X(8) + 6, P.Y(7.7) + 4, 'ΔI =', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(P.X(8) + 6, P.Y(7.7) + 20, '4 mA', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(P.X(4.6), P.Y(8.3), '1 kΩ', { b: 1, sz: 14, c: C.accent });
    b.text(P.X(4.6), P.Y(8.3) + 17, '1 mA per volt', { sz: 12.5, c: C.muted });
    b.text(P.X(7.4), P.Y(1.3), '2 kΩ: half the slope', { b: 1, sz: 13, c: C.field });
    b.text(201, 296, 'voltage across the resistor', { sz: 12.5, c: C.muted });
    b.text(70, 58, 'current', { sz: 12.5, c: C.muted });
    b.panel(365, 10, 345, 298, 'A lamp: the line bends over');
    P = b.plot({ x: 425, y: 70, w: 262, h: 182, x0: 0, x1: 12, y0: 0, y1: 300 });
    P.xticks([0, 3, 6, 9, 12], (v) => v + ' V');
    P.yticks([0, 100, 200, 300], (v) => v + ' mA');
    P.axes();
    const lamp = (v) => 250 * Math.pow(v / 12, 0.6);
    P.curve((v) => (v / 48) * 1000, 0, 12, { c: C.muted, w: 1.8, dash: '6 4', n: 2 });
    P.curve(lamp, 0, 12, { c: C.accent, w: 2.6, n: 200 });
    [3, 12].forEach((v) => b.dot(P.X(v), P.Y(lamp(v)), { c: C.accent, r: 4.5 }));
    b.text(P.X(0.5), P.Y(232), '3 V, ' + Math.round(lamp(3)) + ' mA:', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(0.5), P.Y(232) + 17, 'R = ' + Math.round(3 / (lamp(3) / 1000)) + ' Ω', { a: 'l', b: 1, sz: 13, c: C.accent });
    b.line(P.X(1.6), P.Y(232) + 24, P.X(2.9), P.Y(lamp(3)) - 6, { c: C.muted, w: 1.2 });
    b.text(P.X(12) - 8, P.Y(250) - 26, '12 V, 250 mA:', { a: 'r', sz: 12.5, c: C.muted });
    b.text(P.X(12) - 8, P.Y(250) - 10, 'R = 48 Ω', { a: 'r', b: 1, sz: 13, c: C.accent });
    b.text(P.X(8.4), P.Y(92), '48 Ω resistor', { sz: 12.5, c: C.muted });
    b.text(P.X(7.4), P.Y(212), 'lamp', { b: 1, sz: 14, c: C.accent });
    b.text(556, 296, 'voltage across the part', { sz: 12.5, c: C.muted });
    b.text(425, 58, 'current', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* The worked example: the circuit as given, and its three parts solved. */
  function exGivenSvg() {
    const b = F.start(420, 176, 'A 9 volt battery connected across a 1.8 kilohm resistor; the current is to be found');
    const C = b.C;
    oneR(b, 130, 44, { v: '9 V', r: '1.8 kΩ', i: 'I = ?', ic: C.accent, w: 120 });
    return b.svg();
  }
  function exSolvedSvg() {
    const b = F.start(720, 232, 'The example solved in three circuits. (a) 9 volts across 1.8 kilohms: 5 milliamperes. (b) 9 volts and 2 milliamperes: the resistance is 4.5 kilohms. (c) 7.5 volts across 4.5 kilohms: 1.67 milliamperes');
    const C = b.C;
    [['(a) find the current', '9 V', '1.8 kΩ', '5 mA', '9 V ÷ 1.8 kΩ', 'i'], ['(b) find the resistance', '9 V', '4.5 kΩ', '2 mA', '9 V ÷ 2 mA', 'r'], ['(c) the battery sags', '7.5 V', '4.5 kΩ', '1.67 mA', '7.5 V ÷ 4.5 kΩ', 'i']].forEach(([title, v, r, i, how, found], k) => {
      const x0 = 10 + k * 237;
      b.panel(x0, 10, 226, 212, title);
      oneR(b, x0 + 68, 72, { v, r, i, w: 92, ic: found === 'i' ? C.accent : C.analog, rc: found === 'r' ? C.accent : null });
      b.text(x0 + 113, 204, how + ' = ' + (found === 'i' ? i : r), { sz: 13, b: 1, c: C.accent });
    });
    return b.svg();
  }

  /* The two faults: a working circuit, the same circuit with a break, and with a wire across the load. */
  function faultsSvg() {
    const b = F.start(720, 262, 'Three versions of a 9 volt battery and a 1 kilohm resistor. Working: 9 milliamperes flow. Open: a break in the wire stops the current everywhere, and the full 9 volts appear across the break. Short: a wire across the resistor carries a very large current, and the voltage across the resistor falls to almost zero');
    const C = b.C;
    // working
    b.panel(10, 10, 226, 242, 'Working');
    oneR(b, 78, 72, { v: '9 V', r: '1 kΩ', i: '9 mA' });
    b.text(123, 206, '9 V across the resistor', { sz: 12.5, c: C.muted });
    b.text(123, 224, 'I = 9 V ÷ 1 kΩ = 9 mA', { b: 1, sz: 13 });
    // open
    b.panel(247, 10, 226, 242, 'Open: a break in the path');
    let xL = 315, xR = 419, yT = 72, yB = 172, ym = 122;
    b.wire([[xL, ym - 22], [xL, yT], [352, yT]]);
    b.wire([[382, yT], [xR, yT]]);
    b.wire([[xR, yB], [xL, yB], [xL, ym + 22]]);
    b.res(xR, yT, xR, yB, { len: 48 });
    b.bat(xL, ym - 22, xL, ym + 22);
    b.text(xL - 22, ym + 5, '9 V', { a: 'r', b: 1, sz: 14.5 });
    b.text(xR + 16, ym + 5, '0 V', { a: 'l', b: 1, sz: 14.5, c: C.muted });
    [352, 382].forEach((x) => b.line(x, yT - 6, x, yT + 6, { c: C.bad, w: 2.4 }));
    b.text(367, yT - 14, '9 V', { b: 1, sz: 14, c: C.accent });
    b.text(367, yT + 24, 'break', { sz: 12.5, c: C.bad, b: 1 });
    b.text(360, 206, 'no current anywhere; the full', { sz: 12.5, c: C.muted });
    b.text(360, 224, '9 V appears across the break', { b: 1, sz: 13 });
    // short
    b.panel(484, 10, 226, 242, 'Short: a wire across the load');
    xL = 532;
    xR = 652;
    const xS = 598;
    b.wire([[xL, ym - 22], [xL, yT], [xR, yT]]);
    b.wire([[xR, yB], [xL, yB], [xL, ym + 22]]);
    b.res(xR, yT, xR, yB, { len: 48, c: C.muted });
    b.bat(xL, ym - 22, xL, ym + 22);
    b.text(xL - 22, ym + 5, '9 V', { a: 'r', b: 1, sz: 14.5 });
    b.line(xS, yT, xS, yB, { c: C.bad, w: 3 });
    b.dot(xS, yT, { c: C.bad });
    b.dot(xS, yB, { c: C.bad });
    b.flow(565, yT, 1, 0);
    b.flow(xS, ym + 26, 0, 1);
    b.flow(565, yB, -1, 0);
    b.text(xS - 10, ym - 4, 'short', { a: 'r', b: 1, sz: 12.5, c: C.bad });
    b.text(xR + 13, ym + 5, '≈ 0 V', { a: 'l', b: 1, sz: 13, c: C.muted });
    b.text(597, 206, 'almost no resistance in the loop:', { sz: 12.5, c: C.muted });
    b.text(597, 224, 'a very large current', { b: 1, sz: 13 });
    return b.svg();
  }

  EL.lesson({
    id: 'ohms-law',
    subcategory: 'basics',
    title: 'Ohm’s law',
    summary: 'The rule that ties voltage, current and resistance together — and the straight-line graph that proves it.',
    level: 'beginner',
    minutes: 30,
    sims: ['ohms-law-wheel'],
    objectives: [
      'State Ohm’s law and use it in all three forms: $I = V/R$, $V = I \\cdot R$, $R = V/I$',
      'Calculate with practical units (V, mA, kΩ) without converting to base units',
      'Read a V–I graph and relate its slope to resistance',
      'Predict what happens to current and voltages when a circuit develops an open or a short',
    ],
    references: [
      { book: 'grob', where: 'Chapter 3, Ohm’s Law (3–1 to 3–6 and 3–12 open-circuit and short-circuit troubles)' },
      { book: 'floyd', where: 'Chapter 3, Ohm’s Law, Energy, and Power (3–1 Ohm’s law, 3–2 application of Ohm’s law, 3–8 troubleshooting)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.12 Ohm’s Law and Resistors, 2.16 Open and Short Circuits)' },
    ],
    tags: ['Ohm’s law', 'V-I graph', 'linear', 'open circuit', 'short circuit'],
    blocks: [
      {
        type: 'text',
        md:
          'You now know the three main characters: **voltage** pushes, **resistance** opposes, and **current** is the result. ' +
          'Ohm’s law says exactly how they are related — and it is so simple that you will use it in your head for the rest of your electronics life.\n\n' +
          'Think of it intuitively first:\n\n' +
          '* **Double the push, double the flow.** With the same resistor, twice the voltage drives twice the current.\n' +
          '* **Double the opposition, half the flow.** With the same voltage, twice the resistance lets only half the current through.',
      },
      { type: 'figure', svg: pushSvg(), caption: 'The same battery-and-resistor circuit three times. Only one thing changes in each step, and the current follows: in proportion to the voltage, and in inverse proportion to the resistance.' },
      {
        type: 'formula',
        tex: 'I = \\frac{V}{R}',
        caption: 'Ohm’s law: the current through a resistance equals the voltage across it divided by the resistance.',
        where: [
          ['I', 'current through the resistance, in amperes (A)'],
          ['V', 'voltage across the resistance, in volts (V)'],
          ['R', 'resistance, in ohms (Ω)'],
        ],
      },
      {
        type: 'text',
        md:
          'The same relationship can be turned around to find whichever quantity is unknown:\n\n' +
          '* $V = I \\times R$ — the voltage across a resistor carrying a known current (often called the **voltage drop** across it).\n' +
          '* $R = V / I$ — the resistance that lets a given voltage drive a given current.',
      },
      { type: 'figure', svg: triangleSvg(), caption: 'A memory aid: cover the quantity you want; the other two show how to combine them. Side by side means multiply, one above the other means divide.' },
      {
        type: 'sim',
        id: 'ohm-explorer',
        title: 'Explore: the V–I graph',
        caption: 'Drag the dot to change the voltage, or drag anywhere else to tilt the line (change R). Switch on **Compare a second resistor** to see how a bigger resistance gives a flatter line.',
      },
      {
        type: 'text',
        md:
          '## The V–I graph\n\n' +
          'Plot current against voltage for a resistor and you get a **straight line through the origin**: zero volts, zero current; double the voltage, double the current. ' +
          'A component that behaves like this is called **linear** or **ohmic**.\n\n' +
          'The steepness of the line tells you the resistance. The slope is "how much more current for each extra volt":',
      },
      {
        type: 'formula',
        tex: '\\text{slope} = \\frac{\\Delta I}{\\Delta V} = \\frac{1}{R} = G',
        caption: 'A steep line means little resistance; a flat line means a lot.',
        where: [
          ['\\Delta I', 'change in current between two points on the line'],
          ['\\Delta V', 'the matching change in voltage'],
          ['G', '[[conductance]], in siemens (S)'],
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Not everything is ohmic',
        md:
          'A lamp filament heats up as the current rises, so its resistance grows and its V–I graph **bends over**. Diodes and transistors are even less linear. ' +
          'Ohm’s law still tells you the resistance *at that moment* ($R = V/I$), but that resistance is not constant. Try the **12 V lamp** load on the DC bench below to see it.',
      },
      { type: 'figure', svg: viSvg(), caption: 'Left: for a resistor, equal steps of voltage always give equal steps of current, so the line is straight and its slope is 1/R. Right: the bench’s 12 V lamp against a 48 Ω resistor. The two agree only at 12 V; at lower voltages the cooler filament has less resistance and takes more current than the resistor would.' },
      {
        type: 'text',
        md:
          '## Practical units\n\n' +
          'Circuits are full of kilohms and milliamperes. Instead of converting everything to amperes and ohms, use pairs of units that cancel:',
      },
      {
        type: 'table',
        head: ['If you know…', '…and…', 'Ohm’s law gives', 'Example'],
        rows: [
          ['V in volts', 'R in kΩ', 'I in **mA**', '12 V / 4 kΩ = 3 mA'],
          ['I in mA', 'R in kΩ', 'V in **volts**', '1.5 mA × 2.2 kΩ = 3.3 V'],
          ['V in volts', 'I in mA', 'R in **kΩ**', '9 V / 3 mA = 3 kΩ'],
          ['V in volts', 'R in MΩ', 'I in **µA**', '10 V / 1 MΩ = 10 µA'],
          ['I in µA', 'R in kΩ', 'V in **mV**', '50 µA × 2 kΩ = 100 mV'],
        ],
      },
      {
        type: 'example',
        title: 'A battery and one resistor',
        problem: 'A 9 V battery is connected across a 1.8 kΩ resistor. (a) What current flows? (b) Which resistance would reduce the current to 2 mA? (c) With that new resistor, what current flows if the battery sags to 7.5 V?',
        steps: [
          '(a) $I = V / R$ = 9 V / 1.8 kΩ = **5 mA** (volts over kilohms gives milliamperes).',
          '(b) $R = V / I$ = 9 V / 2 mA = **4.5 kΩ**.',
          '(c) $I = V / R$ = 7.5 V / 4.5 kΩ ≈ **1.67 mA** — the current falls in proportion to the voltage.',
        ],
        answer: '5 mA; 4.5 kΩ; about 1.67 mA.',
        figure: { svg: exGivenSvg(), caption: 'The circuit of part (a): the whole battery voltage is across the one resistor.' },
        solved: { svg: exSolvedSvg(), caption: 'The same loop three times. The quantity found in each part is in blue; the other two are the ones you divide.' },
      },
      {
        type: 'keys',
        calc: '7.5/4.5e3',
        unit: 'A',
        title: 'On the calculator: part (c), 7.5 V ÷ 4.5 kΩ',
        caption: 'Key the kilohms with the power-of-ten key and the answer comes out in amperes: 1.667 × 10⁻³ A, which is 1.667 mA.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Three slips that catch beginners',
        md:
          '* **The wrong voltage.** The $V$ in Ohm’s law is the voltage *across that one resistor*. In the one-resistor circuits of this lesson that is the whole supply voltage; once a circuit has more parts, it usually is not.\n' +
          '* **Mixed units.** 9 V ÷ 1.8 kΩ is 5 mA, not 5 A. Either put everything in volts, amperes and ohms, or use one of the pairs in the table above. Never half and half.\n' +
          '* **Dividing the wrong way around.** 1800 ÷ 9 = 200, and a small battery does not push 200 A through a resistor. If an answer looks absurd, check which number went on top: more resistance must always mean *less* current.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A current of 3 mA flows through a 4.7 kΩ resistor. What is the voltage across it?',
          answer: 14.1,
          unit: 'V',
          calc: '3e-3*4.7e3',
          explain: '$V = I \\cdot R$ = 3 mA × 4.7 kΩ = **14.1 V** (mA × kΩ gives volts).',
        },
      },
      {
        type: 'sim',
        id: 'dc-bench',
        params: { V: 5, R: 1000, rating: 0.5 },
        title: 'On the bench: measure it',
        caption: 'A real-looking bench: power supply, resistor, an ammeter in series and a voltmeter across the resistor. Turn the supply knob (or use the slider) and check that the ammeter always reads V ÷ R. Then choose another resistor with **Load** and check again, or fit the **12 V lamp** to meet a part whose resistance does not stay fixed.',
      },
      {
        type: 'text',
        md:
          '## Open and short circuits\n\n' +
          'Most faults in a simple circuit are one of two kinds, and Ohm’s law predicts exactly what you will measure:',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Open circuit: R → ∞',
            md:
              'A break in the path — a burned-out resistor, a cracked track, a loose wire. ' +
              '**Current is zero** everywhere in the loop ($I = V/\\infty = 0$). With no current, no voltage is lost across the good parts, so the **full supply voltage appears across the break**. ' +
              'Nothing gets hot; the circuit simply stops working.',
          },
          {
            title: 'Short circuit: R → 0',
            md:
              'A path of almost zero resistance bypasses the load — a solder bridge, touching wires. ' +
              'Ohm’s law gives a **very large current** ($I = V/R$ with tiny R), limited only by the wiring and the source. The voltage across the short is close to zero. ' +
              'Wires overheat and batteries can be damaged; fuses and current limits exist for this reason.',
          },
        ],
      },
      { type: 'figure', svg: faultsSvg(), caption: 'An open stops the current and takes the whole source voltage across itself. A short does the opposite: it carries a huge current with almost no voltage across it, and the load it bypasses gets nothing.' },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Try the faults',
        md: 'Scroll back to the V–I explorer and use its **Fault** buttons. *Open* flattens the line to zero current at every voltage; *Short* sends it shooting off the top of the graph.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In a circuit with a 12 V supply and a single resistor, the ammeter reads 0 mA and a voltmeter across the resistor reads 12 V. What is wrong?',
          choices: ['The resistor is shorted', 'The resistor is open', 'The supply is dead', 'Nothing — this is normal'],
          answer: 1,
          explain: 'Zero current with the full supply voltage across the resistor means the path is broken inside the resistor: it has gone **open**. A dead supply would show 0 V; a short would show a large current and about 0 V.',
        },
      },
      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'ohms-law', height: 400 }, title: 'Ohm’s law on the workbench',
        caption: 'Select the battery or the resistor and type a new value: the ammeter follows $I = V / R$. Try 9 V across 470 Ω and predict the reading first.' },
      {
        type: 'keypoints',
        items: [
          'Ohm’s law: $I = V/R$, so also $V = I \\cdot R$ and $R = V/I$.',
          'More voltage → proportionally more current; more resistance → proportionally less.',
          'For a resistor the V–I graph is a straight line through the origin with slope $1/R$: steeper means smaller R.',
          'Unit pairs save work: V ÷ kΩ = mA, mA × kΩ = V, V ÷ mA = kΩ.',
          'Lamps and semiconductors are not ohmic — their resistance changes with current.',
          'Open circuit: no current, full source voltage across the break. Short circuit: very large current, almost no voltage across the short.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'The voltage across a resistor is doubled. What happens to the current through it?',
        choices: ['It doubles', 'It halves', 'It stays the same', 'It becomes four times larger'],
        answer: 0,
        explain: 'With R fixed, $I = V/R$ is proportional to V: double the voltage, double the current.',
      },
      {
        type: 'numeric',
        q: 'What current flows when 24 V is applied across 8 kΩ?',
        answer: 0.003,
        unit: 'A',
        calc: '24/8e3',
        explain: '$I = V/R$ = 24 V / 8 kΩ = **3 mA**.',
      },
      {
        type: 'numeric',
        q: 'A resistor drops 6.6 V while carrying 2 mA. What is its resistance?',
        answer: 3300,
        unit: 'Ω',
        calc: '6.6/2e-3',
        explain: '$R = V/I$ = 6.6 V / 2 mA = **3.3 kΩ**.',
      },
      {
        type: 'tf',
        q: 'On a graph of current (vertical) against voltage (horizontal), a 100 Ω resistor gives a steeper line than a 1 kΩ resistor.',
        answer: true,
        explain: 'The slope is $1/R$. 1/100 Ω is ten times larger than 1/1 kΩ, so the 100 Ω line is ten times steeper.',
      },
      {
        type: 'mcq',
        q: 'Two points on a resistor’s V–I line are (2 V, 4 mA) and (6 V, 12 mA). What is the resistance?',
        choices: ['500 Ω', '2 kΩ', '8 kΩ', '0.5 Ω'],
        answer: 0,
        calc: '(6-2)/(12e-3-4e-3)',
        explain: 'Slope = ΔI/ΔV = 8 mA / 4 V = 2 mA/V, so R = ΔV/ΔI = 4 V / 8 mA = **500 Ω**. Any single point gives the same: 2 V / 4 mA = 500 Ω.',
      },
      {
        type: 'match',
        q: 'Match each calculation with the unit of its result.',
        pairs: [['volts ÷ kilohms', 'milliamperes'], ['milliamperes × kilohms', 'volts'], ['volts ÷ milliamperes', 'kilohms'], ['volts ÷ megohms', 'microamperes']],
        explain: 'The prefixes cancel: 1/k = m, m × k = 1, 1/m = k, 1/M = µ.',
      },
      {
        type: 'multi',
        q: 'A load resistor develops a **short circuit**. Which of these will you observe? (choose all that apply)',
        choices: ['The current rises sharply', 'The voltage across the shorted part falls to almost zero', 'The current drops to zero', 'Wires or the source may overheat, or a fuse may blow'],
        answer: [0, 1, 3],
        explain: 'A short means R ≈ 0, so I = V/R becomes very large, the voltage across the short is close to zero, and the excess current heats wiring — which is what fuses protect against. Zero current is the sign of an open, not a short.',
      },
      {
        type: 'order',
        q: 'A 9 V battery is connected across each of these resistors in turn. Order them from the **largest** current to the **smallest**.',
        items: ['100 Ω', '470 Ω', '2.2 kΩ', '10 kΩ', '1 MΩ'],
        explain: 'With the same voltage, current is inversely proportional to resistance: 90 mA, 19 mA, 4.1 mA, 0.9 mA, 9 µA.',
      },
      { type: 'gen', exercise: 'ohms-law-current' },
      { type: 'gen', exercise: 'ohms-law-voltage' },
    ],
  });
})();
