/* Network analysis (DC) — lesson: Thevenin’s and Norton’s theorems */
(function () {
  'use strict';
  const EL = window.EL;

  /* Any network = Thevenin equivalent = Norton equivalent. */
  function ideaSvg(narrow) {
    const W = narrow ? 340 : 640;
    const H = narrow ? 400 : 200;
    const b = EL.netSvg.start(W, H, 'Any linear two-terminal network can be replaced by a Thevenin or a Norton equivalent');
    const C = b.C;
    const panel = (x0, y0, kind) => {
      // terminals at the right edge of each panel
      const xT = x0 + 150;
      const yA = y0 + 40;
      const yB = y0 + 140;
      if (kind === 'box') {
        b.box(x0 + 6, y0 + 22, 112, 136, { c: C.muted, fill: 'var(--c-panel)' });
        b.text(x0 + 62, y0 + 82, 'any linear', { sz: 13, c: C.muted });
        b.text(x0 + 62, y0 + 99, 'network of', { sz: 13, c: C.muted });
        b.text(x0 + 62, y0 + 116, 'R, V and I', { sz: 13, c: C.muted });
        b.wire([[x0 + 118, yA], [xT, yA]]);
        b.wire([[x0 + 118, yB], [xT, yB]]);
      } else if (kind === 'th') {
        const xs = x0 + 22;
        b.wire([[xs, yA], [xs, y0 + 72]]);
        b.bat(xs, y0 + 72, xs, y0 + 108, { plusSide: 1 });
        b.wire([[xs, y0 + 108], [xs, yB], [xT, yB]]);
        b.res(xs, yA, xT, yA, { len: 46, c: C.accent });
        b.text(xs + 18, y0 + 86, 'V_{TH}', { a: 'l', b: 1, sz: 13, c: C.accent });
        b.text((xs + xT) / 2, yA - 14, 'R_{TH}', { b: 1, sz: 13, c: C.accent });
        b.text(x0 + 86, y0 + 176, 'Thevenin', { b: 1, sz: 13 });
      } else {
        const xs = x0 + 22;
        const xr = x0 + 96;
        b.wire([[xs, yA], [xT, yA]]);
        b.wire([[xs, yB], [xT, yB]]);
        b.isrc(xs, yB, xs, yA, { r: 14 });
        b.res(xr, yA, xr, yB, { len: 46, c: C.accent });
        b.dot(xr, yA, { r: 3.5 });
        b.dot(xr, yB, { r: 3.5 });
        b.text(xs + 18, y0 + 94, 'I_N', { a: 'l', b: 1, sz: 13, c: C.accent });
        b.text(xr + 12, y0 + 94, 'R_N', { a: 'l', b: 1, sz: 13, c: C.accent });
        b.text(x0 + 86, y0 + 176, 'Norton', { b: 1, sz: 13 });
      }
      b.term(xT, yA);
      b.term(xT, yB);
      b.text(xT + 10, yA + 5, 'A', { a: 'l', b: 1, sz: 13 });
      b.text(xT + 10, yB + 5, 'B', { a: 'l', b: 1, sz: 13 });
    };
    if (!narrow) {
      panel(10, 0, 'box');
      b.text(205, 96, '=', { sz: 30, b: 1, c: C.muted });
      panel(230, 0, 'th');
      b.text(425, 96, '=', { sz: 30, b: 1, c: C.muted });
      panel(450, 0, 'nt');
      return b.svg(640);
    }
    panel(90, 0, 'box');
    b.text(170, 196, '=', { sz: 26, b: 1, c: C.muted });
    panel(0, 206, 'th');
    panel(172, 206, 'nt');
    return b.svg();
  }

  /* The worked example: (a) open terminals for V_TH, (b) source replaced by a short for R_TH. */
  function exampleSvg(narrow) {
    const W = narrow ? 340 : 660;
    const H = narrow ? 430 : 214;
    const b = EL.netSvg.start(W, H, 'Finding the Thevenin voltage with the terminals open, and the Thevenin resistance with the source shorted');
    const C = b.C;
    const draw = (x0, y0, mode) => {
      const xs = x0 + 36;
      const xm = x0 + 140;
      const xT = x0 + 262;
      const yT = y0 + 56;
      const yB = y0 + 180;
      const ym = (yT + yB) / 2;
      if (mode === 'voc') {
        b.wire([[xs, yT], [xs, ym - 22]]);
        b.bat(xs, ym - 22, xs, ym + 22);
        b.wire([[xs, ym + 22], [xs, yB]]);
        b.text(xs - 22, ym + 4, '15 V', { a: 'r', b: 1, sz: 12 });
      } else {
        b.wire([[xs, yT], [xs, yB]], { c: C.warn, w: 3 });
        b.text(xs - 8, ym - 4, 'short', { a: 'r', b: 1, sz: 12, c: C.warn });
        b.text(xs - 8, ym + 12, '(V_S killed)', { a: 'r', sz: 11, c: C.warn });
      }
      b.wire([[xs, yB], [xT, yB]]);
      b.res(xs, yT, xm, yT, { len: 44 });
      b.res(xm, yT, xT, yT, { len: 44 });
      b.res(xm, yT, xm, yB, { len: 44 });
      b.dot(xm, yT);
      b.dot(xm, yB);
      b.term(xT, yT);
      b.term(xT, yB);
      b.text((xs + xm) / 2, yT - 14, 'R_1 2 kΩ', { b: 1, sz: 12 });
      b.text((xm + xT) / 2, yT - 14, 'R_3 2.2 kΩ', { b: 1, sz: 12 });
      b.text(xm + 12, ym + 4, 'R_2 2 kΩ', { a: 'l', b: 1, sz: 12 });
      b.text(xT + 9, yT + 5, 'A', { a: 'l', b: 1, sz: 13 });
      b.text(xT + 9, yB + 5, 'B', { a: 'l', b: 1, sz: 13 });
      if (mode === 'voc') {
        b.arrow(xT + 30, yB - 8, xT + 30, yT + 10, { c: C.field, head: 7 });
        b.text(xT - 6, ym + 2, 'V_{oc}', { a: 'r', b: 1, sz: 13, c: C.field });
        b.text(xT - 6, ym + 18, '= 7.5 V', { a: 'r', sz: 12, c: C.field });
        b.text(x0 + 150, y0 + 18, '(a) open terminals → V_{TH}', { b: 1, sz: 13 });
      } else {
        b.arrow(xT + 30, ym, xT + 8, ym, { c: C.accent, head: 7 });
        b.text(xT - 6, ym + 2, 'R_{TH}', { a: 'r', b: 1, sz: 13, c: C.accent });
        b.text(xT - 6, ym + 18, '= 3.2 kΩ', { a: 'r', sz: 12, c: C.accent });
        b.text(x0 + 150, y0 + 18, '(b) source shorted → R_{TH}', { b: 1, sz: 13 });
      }
    };
    if (!narrow) {
      draw(10, 10, 'voc');
      draw(340, 10, 'rth');
      return b.svg(660);
    }
    draw(30, 0, 'voc');
    draw(30, 216, 'rth');
    return b.svg();
  }

  /* Terminal line: V_AB against I for the example, with three loads. */
  function lineSvg() {
    const W = 460;
    const H = 250;
    const b = EL.netSvg.start(W, H, 'The terminal voltage falls in a straight line from the open-circuit voltage to zero at the short-circuit current');
    const C = b.C;
    const x0 = 64;
    const y0 = 196;
    const xw = 300;
    const yh = 160;
    const X = (mA) => x0 + (mA / 2.5) * xw;
    const Y = (v) => y0 - (v / 10) * yh;
    for (let v = 0; v <= 10; v += 2) {
      b.line(x0, Y(v), x0 + xw, Y(v), { c: C.grid, w: 1 });
      b.text(x0 - 8, Y(v) + 4, String(v), { a: 'r', sz: 11, c: C.muted, mono: 1 });
    }
    for (let i = 0; i <= 2.5; i += 0.5) {
      b.line(X(i), y0, X(i), y0 - yh, { c: C.grid, w: 1 });
      b.text(X(i), y0 + 16, String(i), { sz: 11, c: C.muted, mono: 1 });
    }
    b.line(x0, y0, x0 + xw, y0, { c: C.ink, w: 1.4 });
    b.line(x0, y0, x0, y0 - yh, { c: C.ink, w: 1.4 });
    b.text(x0 + xw, y0 + 34, 'I (mA)', { a: 'r', sz: 12, c: C.muted });
    b.text(x0 - 8, y0 - yh - 12, 'V_{AB} (V)', { a: 'l', sz: 12, c: C.muted });
    b.line(X(0), Y(7.5), X(2.344), Y(0), { c: C.accent, w: 2.6 });
    b.dot(X(0), Y(7.5), { r: 5, c: C.field });
    b.dot(X(2.344), Y(0), { r: 5, c: C.analog });
    b.text(X(0) + 10, Y(7.5) - 8, 'V_{oc} = 7.5 V (open)', { a: 'l', sz: 12, b: 1, c: C.field });
    b.text(X(2.344) + 6, Y(0) - 12, 'I_{sc} = 2.34 mA', { a: 'l', sz: 12, b: 1, c: C.analog });
    [[1.5, 2.7, '1.8 kΩ'], [0.75, 5.1, '6.8 kΩ'], [0.4934, 5.921, '12 kΩ']].forEach(([i, v, r]) => {
      b.dot(X(i), Y(v), { r: 4, c: C.ink });
      b.text(X(i) + 8, Y(v) - 7, r, { a: 'l', sz: 11, c: C.ink });
    });
    b.text(X(1.45), Y(4.4), 'slope = −R_{TH}', { a: 'l', sz: 12, b: 1, c: C.accent });
    return b.svg(460);
  }

  EL.lesson({
    id: 'thevenin-norton',
    subcategory: 'dc-circuits',
    title: 'Thevenin’s and Norton’s theorems',
    summary: 'Any linear network seen from two terminals behaves like one source and one resistor. Find the Thevenin and Norton equivalents, use them to handle changing loads in one line, and see when a load gets the most power.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain what a Thevenin equivalent is and why every linear two-terminal network has one',
      'Find $V_{TH}$ as the open-circuit voltage and $R_{TH}$ by killing the sources or from $V_{oc}/I_{sc}$',
      'Convert between Thevenin and Norton equivalents',
      'Use an equivalent circuit to find the load current and voltage for any load',
      'State the maximum power transfer theorem and explain why matching wastes half the power',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 6, sections 6–6 (Thevenin’s theorem) and 6–7 (Maximum power transfer theorem); Appendix C (Norton’s theorem)' },
      { book: 'grob', where: 'Chapter 10, Network Theorems, sections 10–2 (Thevenin’s theorem), 10–5 (Norton’s theorem), 10–6 and 10–7 (conversions)' },
      { book: 'grob', where: 'Chapter 12, section 12–10 (Matching a load resistance to the generator)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.19 Thevenin’s and Norton’s Theorems, 2.29 Thevenin’s Theorem in AC Form)' },
    ],
    tags: ['thevenin', 'norton', 'equivalent circuit', 'open-circuit voltage', 'short-circuit current', 'maximum power transfer', 'source conversion'],
    blocks: [
      {
        type: 'text',
        md:
          'Picture a sensor amplifier feeding a meter, or a battery pack feeding a motor, or the output of one circuit feeding the input of the next. In every case there is a **load** connected to two terminals of something more complicated. Often the load changes — a different meter, a different motor speed — and you want to know what happens to it, not to every resistor inside the source.\n\n' +
          '**[[Thevenin’s theorem]]** makes this easy. It says that, seen from two terminals, any [[linear circuit]] of resistors and sources behaves exactly like **one voltage source in series with one resistor**. Find those two numbers once, and every load becomes a simple series circuit.',
      },
      {
        type: 'figure',
        svg: ideaSvg(false),
        svgNarrow: ideaSvg(true),
        caption: 'Seen from terminals A and B, the three are indistinguishable: any load gets the same voltage and current from each. The Thevenin form is a voltage source with series resistance; the Norton form is a current source with parallel resistance.',
      },
      {
        type: 'text',
        md:
          'Why should this be true? In a linear network, the terminal voltage can only fall **in proportion** to the current you draw. So its terminal voltage–current graph is a **straight line**. A straight line is fixed by two numbers: where it starts (the voltage with no current drawn) and how steeply it falls (volts lost per ampere — a resistance). A source $V_{TH}$ with a series resistor $R_{TH}$ has exactly that line, so it is indistinguishable from the original network.',
      },
      {
        type: 'formula',
        tex: 'V_{TH} = V_{oc} \\\\ R_{TH} = \\frac{V_{oc}}{I_{sc}} \\\\ V_{AB} = V_{TH} - I \\cdot R_{TH}',
        caption: 'The Thevenin equivalent and the straight terminal line it describes',
        where: [
          ['V_{TH}', 'Thevenin voltage: the [[open-circuit voltage]] $V_{oc}$ between A and B with no load'],
          ['R_{TH}', 'Thevenin resistance: the resistance looking back into A–B with all sources killed'],
          ['I_{sc}', '[[short-circuit current]]: the current that would flow in a wire joining A and B'],
          ['I', 'current drawn by the load, out of terminal A'],
        ],
      },
      { type: 'text', md: '## Finding $V_{TH}$ and $R_{TH}$' },
      {
        type: 'steps',
        title: 'Thevenizing a circuit',
        items: [
          { title: 'Mark the terminals and remove the load', md: 'Decide which part is the load; take it out and label the terminals A and B.' },
          { title: 'Find $V_{TH}$', md: 'Calculate (or measure) the voltage between A and B with nothing connected. No current flows out of the terminals, which usually makes this a simple divider problem.' },
          { title: 'Kill the sources', md: 'Replace every ideal **voltage source by a short** (it keeps zero volts) and every ideal **current source by an open** (it keeps zero amperes). Keep any internal resistances.' },
          { title: 'Find $R_{TH}$', md: 'Work out the resistance looking back into A–B. Alternatively, calculate the short-circuit current and use $R_{TH} = V_{oc}/I_{sc}$ — both must agree.' },
          { title: 'Reconnect the load', md: 'Put the load across $V_{TH}$ and $R_{TH}$: $I_L = V_{TH}/(R_{TH} + R_L)$.' },
        ],
      },
      {
        type: 'figure',
        svg: exampleSvg(false),
        svgNarrow: exampleSvg(true),
        caption: 'The worked example. (a) With A–B open no current flows in $R_3$, so $V_{oc}$ is the voltage across $R_2$. (b) With the source replaced by a short, $R_1$ and $R_2$ are in parallel, in series with $R_3$.',
      },
      {
        type: 'example',
        title: 'Thevenizing a divider and trying three loads',
        problem: 'A 15 V source feeds $R_1$ = 2 kΩ and $R_2$ = 2 kΩ as a divider; $R_3$ = 2.2 kΩ connects the middle of the divider to terminal A (B is the bottom rail). Find the Thevenin equivalent, then the load current for loads of 1.8 kΩ, 6.8 kΩ and 12 kΩ.',
        steps: [
          '**$V_{TH}$:** with A–B open, no current flows in $R_3$, so it drops nothing. $V_{TH}$ is the divider voltage: 15 V × 2 k / (2 k + 2 k) = **7.5 V**.',
          '**$R_{TH}$:** short the 15 V source. Looking in from A: $R_3$ in series with $R_1 \\parallel R_2$ = 2.2 k + 1 k = **3.2 kΩ**.',
          '**Cross-check with $I_{sc}$:** shorting A–B puts $R_3 \\parallel R_2$ = 1.048 kΩ under $R_1$. The source current is 15 V / 3.048 kΩ = 4.92 mA, the middle node sits at 4.92 mA × 1.048 kΩ = 5.16 V, and $I_{sc}$ = 5.16 V / 2.2 kΩ = 2.34 mA. Then $V_{oc}/I_{sc}$ = 7.5 / 2.34 mA = 3.2 kΩ ✓.',
          '**Loads:** $I_L = 7.5\\text{ V}/(3.2\\text{ k} + R_L)$. For 1.8 kΩ: 7.5/5.0 k = **1.5 mA** (2.7 V across the load). For 6.8 kΩ: 7.5/10 k = **0.75 mA** (5.1 V). For 12 kΩ: 7.5/15.2 k = **0.493 mA** (5.92 V).',
          'Without the theorem, each load would have needed a fresh series-parallel analysis of the whole circuit.',
        ],
        answer: '$V_{TH}$ = 7.5 V, $R_{TH}$ = 3.2 kΩ; load currents 1.5 mA, 0.75 mA and 0.493 mA',
      },
      {
        type: 'figure',
        svg: lineSvg(),
        caption: 'The example’s terminal line. Every load is a point on it; the open circuit and the short circuit are its two ends. Its slope is $-R_{TH}$.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 4 mA current source is connected across a 2.2 kΩ resistor. A 1 kΩ resistor joins the top of that resistor to terminal A; terminal B is the bottom. What is $R_{TH}$ between A and B?',
          answer: 3200,
          unit: 'Ω',
          tolerance: 0.01,
          calc: '1e3+2.2e3',
          explain: 'Kill the current source by **opening** it. Looking in from A you see 1 kΩ in series with 2.2 kΩ = 3.2 kΩ. (Shorting it instead would be wrong — an ideal current source has infinite internal resistance.) For the record, $V_{TH}$ = 4 mA × 2.2 kΩ = 8.8 V.',
        },
      },
      {
        type: 'sim',
        id: 'thevenin-box',
        params: { box: '1', hidden: false, meter: 'volt' },
        caption: 'Treat the network as a black box: read $V_{oc}$ with the voltmeter, $I_{sc}$ with the ammeter, try a few loads and watch the points fall on a straight line. Set your own $V_{TH}$ and $R_{TH}$ until the equivalent gives the same readings. Untick **Show inside** for a real black-box challenge, or try the mystery box.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Measuring $R_{TH}$ on the bench',
        md: 'On paper $I_{sc}$ is harmless; on the bench, shorting a battery, a bench supply or a mains adapter can deliver a large current, melt wires and damage the source. Measure $V_{oc}$ with a voltmeter, then connect a **variable load** and turn it until the load voltage is exactly $V_{oc}/2$. At that point $R_L = R_{TH}$ — measure the load (power off) and you have $R_{TH}$ without ever shorting anything.',
      },
      { type: 'text', md: '## Norton’s theorem' },
      {
        type: 'text',
        md:
          '**[[Norton’s theorem]]** describes the same straight line from its other end. Instead of a voltage source with a series resistor, it uses a **[[ideal current source|current source]] $I_N$ in parallel with a resistor $R_N$**. With the terminals shorted, all of $I_N$ flows through the short, so $I_N$ is the short-circuit current; with them open, all of $I_N$ flows through $R_N$, giving $I_N R_N$ — which must be $V_{oc}$. The resistance is the same one you found for Thevenin.\n\n' +
          'Converting between the two forms — a **[[source conversion]]** — needs only Ohm’s law:',
      },
      {
        type: 'formula',
        tex: 'I_N = \\frac{V_{TH}}{R_{TH}} \\\\ R_N = R_{TH} \\\\ V_{TH} = I_N \\cdot R_N',
        caption: 'Thevenin ↔ Norton conversion',
        where: [
          ['I_N', 'Norton current = short-circuit current $I_{sc}$'],
          ['R_N', 'Norton resistance, in parallel with the current source; equal to $R_{TH}$'],
        ],
      },
      {
        type: 'example',
        title: 'Converting a source',
        problem: 'A 9 V source with 1.5 kΩ of internal resistance drives a 3.3 kΩ load. Convert it to a Norton equivalent and find the load current both ways.',
        steps: [
          '$I_N$ = 9 V / 1.5 kΩ = 6 mA, with $R_N$ = 1.5 kΩ in parallel.',
          'Norton: the 6 mA divides between $R_N$ and the load. Current divider: $I_L$ = 6 mA × 1.5 k / (1.5 k + 3.3 k) = **1.875 mA**.',
          'Thevenin: $I_L$ = 9 V / (1.5 k + 3.3 k) = 9 / 4.8 k = **1.875 mA** ✓. The load voltage is 1.875 mA × 3.3 kΩ = 6.19 V either way.',
          'Inside the two equivalents things differ — the Norton resistor dissipates power even with no load, the Thevenin one does not — but at the terminals they are identical. The theorems only promise equivalence **at the terminals**.',
        ],
        answer: '$I_N$ = 6 mA ∥ 1.5 kΩ; the load current is 1.875 mA',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A Norton equivalent is 2.5 mA in parallel with 4.7 kΩ. What is its Thevenin voltage?',
          answer: 11.75,
          unit: 'V',
          tolerance: 0.01,
          calc: '2.5e-3*4.7e3',
          explain: '$V_{TH} = I_N R_N$ = 2.5 mA × 4.7 kΩ = 11.75 V, with $R_{TH}$ = 4.7 kΩ in series.',
        },
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Thevenin form',
            md: '- Voltage source + series resistance.\n- Natural when $R_{TH}$ is **small** compared with the loads: the output is nearly a constant voltage, like a battery or a regulated supply.\n- Easy for series loads and voltage dividers.',
          },
          {
            title: 'Norton form',
            md: '- Current source + parallel resistance.\n- Natural when $R_N$ is **large** compared with the loads: the output is nearly a constant current, like a transistor’s collector or a photodiode.\n- Easy when several loads or sources are in **parallel**: currents simply add.',
          },
        ],
      },
      { type: 'text', md: '## Maximum power transfer' },
      {
        type: 'text',
        md:
          'How much power can a source deliver to a load? With $R_L$ = 0 the current is large but the load voltage is zero; with $R_L$ = ∞ the voltage is full but there is no current. Both give zero power, so there is a best load in between. The **[[maximum power transfer|maximum power transfer theorem]]** says it is the load that equals the source’s own resistance:',
      },
      {
        type: 'formula',
        tex: 'P_L = \\frac{V_{TH}^2 \\cdot R_L}{(R_{TH} + R_L)^2} \\\\ P_{max} = \\frac{V_{TH}^2}{4 R_{TH}} \\quad \\text{when } R_L = R_{TH}',
        caption: 'Load power, and its maximum',
        where: [
          ['P_L', 'power delivered to the load, W'],
          ['P_{max}', 'the largest possible load power, reached with a matched load'],
        ],
      },
      {
        type: 'sim',
        id: 'max-power-transfer',
        params: { VTH: 7.5, RTH: 3200, RL: 1800 },
        caption: 'The source is the Thevenin equivalent found earlier (7.5 V, 3.2 kΩ), starting with the 1.8 kΩ load. Sweep $R_L$ and watch the operating point climb to the peak at $R_L = R_{TH}$ and fall again. The glows show where the heat goes: at the peak, the source’s own resistance gets exactly as much as the load.',
      },
      {
        type: 'example',
        title: 'Matching the example circuit',
        problem: 'For the Thevenin equivalent found earlier (7.5 V, 3.2 kΩ), find the maximum load power and compare it with the 1.8 kΩ and 6.8 kΩ loads.',
        steps: [
          'Matched load: $R_L$ = 3.2 kΩ, $P_{max}$ = 7.5² / (4 × 3.2 k) = 56.25 / 12.8 k = **4.39 mW**.',
          '1.8 kΩ: $I_L$ = 1.5 mA, so $P_L$ = (1.5 mA)² × 1.8 kΩ = **4.05 mW**.',
          '6.8 kΩ: $I_L$ = 0.75 mA, so $P_L$ = (0.75 mA)² × 6.8 kΩ = **3.83 mW**.',
          'The peak is broad: any load from half to twice $R_{TH}$ still gets at least 89 % of the maximum (exactly 8/9 at either end).',
        ],
        answer: '$P_{max}$ ≈ 4.39 mW at 3.2 kΩ; 4.05 mW at 1.8 kΩ and 3.83 mW at 6.8 kΩ',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Maximum power is not maximum efficiency',
        md: 'At the matched point the load and $R_{TH}$ carry the same current and have the same resistance, so they dissipate **equal** power: the efficiency is only 50 %. Matching is used where the signal is weak and every microwatt counts — antennas, RF links, some sensors and transducers. Where energy matters, the rule is the opposite: a power station, a battery or a bench supply is designed with $R_{TH}$ **much smaller** than the load, so nearly all the power reaches the load.',
      },
      {
        type: 'reveal',
        title: 'Dig deeper: why the theorems hold, and where they stop',
        md:
          'Thevenin’s theorem rests on [[superposition theorem|superposition]]: in a linear network, the terminal voltage is the sum of a part caused by the internal sources (that is $V_{oc}$) and a part caused by the current you draw (that is $-I R_{TH}$, the voltage the dead network develops when you push current into it). Neither part depends on the load. The same idea works for AC networks with impedances, which you will use for amplifiers and filters.\n\n' +
          'It stops working when the network is **not linear**. A diode, a lamp whose filament resistance rises with temperature, or a supply that goes into current limiting has a terminal line that is not straight, so no single $V_{TH}$ and $R_{TH}$ fit all loads. You can still use a Thevenin model **around one operating point** — that is exactly what small-signal transistor models do.',
      },
      {
        type: 'keypoints',
        items: [
          'Seen from two terminals, a linear network is equivalent to $V_{TH}$ in series with $R_{TH}$ (Thevenin) or $I_N$ in parallel with $R_N$ (Norton).',
          '$V_{TH}$ is the open-circuit voltage. $R_{TH}$ is the resistance looking in with sources killed: voltage sources shorted, current sources opened. Or $R_{TH} = V_{oc}/I_{sc}$.',
          '$I_N = I_{sc} = V_{TH}/R_{TH}$ and $R_N = R_{TH}$. The equivalents match only at the terminals.',
          'For any load: $I_L = V_{TH}/(R_{TH} + R_L)$ and $V_L = V_{TH} R_L/(R_{TH} + R_L)$.',
          'Bench method: measure $V_{oc}$, then adjust a load until $V_L = V_{oc}/2$; then $R_L = R_{TH}$. Do not short real sources.',
          'Load power peaks at $R_L = R_{TH}$ with $P_{max} = V_{TH}^2/4R_{TH}$ — at 50 % efficiency. Power systems avoid matching; signal systems use it.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'When finding $R_{TH}$ by “killing” the sources, what do you do with an ideal current source?',
        choices: ['Replace it with a short circuit', 'Replace it with an open circuit', 'Replace it with its Thevenin resistance', 'Leave it in place'],
        answer: 1,
        explain: 'A killed source must deliver zero of whatever it controls. A current source set to zero amperes passes no current at all — an open circuit. A killed voltage source holds zero volts — a short.',
      },
      {
        type: 'numeric',
        q: 'A 24 V source feeds a divider of 10 kΩ (top) and 5.6 kΩ (bottom). The output terminals are across the 5.6 kΩ resistor. What is $V_{TH}$?',
        answer: 8.615,
        unit: 'V',
        tolerance: 0.01,
        calc: '24*5.6/(10+5.6)',
        explain: 'With the terminals open it is a plain divider: 24 V × 5.6 / 15.6 = 8.62 V.',
      },
      {
        type: 'numeric',
        q: 'For the same divider (10 kΩ top, 5.6 kΩ bottom), what is $R_{TH}$?',
        answer: 3590,
        unit: 'Ω',
        tolerance: 0.01,
        calc: 'par(10e3,5.6e3)',
        explain: 'Short the source: the two resistors are now in parallel as seen from the output. 10 k ∥ 5.6 k = 56 / 15.6 kΩ ≈ 3.59 kΩ.',
      },
      {
        type: 'numeric',
        q: 'A circuit has $V_{TH}$ = 6 V and $R_{TH}$ = 1.2 kΩ. What current flows in a 3.3 kΩ load?',
        answer: 0.0013333,
        unit: 'A',
        tolerance: 0.01,
        calc: '6/(1.2e3+3.3e3)',
        explain: '$I_L$ = 6 V / (1.2 k + 3.3 k) = 6 / 4.5 k = 1.33 mA.',
      },
      {
        type: 'tf',
        q: 'The Norton resistance of a network is equal to its Thevenin resistance.',
        answer: true,
        explain: 'Both are the resistance looking into the terminals with the sources killed, or $V_{oc}/I_{sc}$. Only the source and its connection differ.',
      },
      {
        type: 'match',
        q: 'Match each quantity with the way to find it.',
        pairs: [
          ['$V_{TH}$', 'voltage across the open terminals'],
          ['$I_N$', 'current through a short across the terminals'],
          ['$R_{TH}$', 'resistance looking in with the sources killed'],
          ['The load for maximum power', '$R_L = R_{TH}$'],
        ],
        explain: 'Open-circuit voltage, short-circuit current, and their ratio $R_{TH}$ describe the whole straight terminal line.',
      },
      {
        type: 'multi',
        q: 'A source with $R_{TH}$ = 50 Ω drives a load. Which statements are true? Select all that apply.',
        choices: [
          'A 50 Ω load receives the most power',
          'With a 50 Ω load the efficiency is 50 %',
          'A 500 Ω load gives higher efficiency than a 50 Ω load',
          'A 5 Ω load receives more power than a 50 Ω load',
        ],
        answer: [0, 1, 2],
        explain: 'Matching (50 Ω) gives maximum load power at 50 % efficiency. A larger load raises the efficiency ($R_L/(R_L + R_{TH})$ = 91 % at 500 Ω) but gets less power. A 5 Ω load gets much less power: most of the voltage is lost inside the source.',
      },
      {
        type: 'mcq',
        q: 'On the bench, a circuit reads 9.0 V with no load. You adjust a variable resistor across its output until the output reads 4.5 V, then measure the resistor: 680 Ω. What is $R_{TH}$?',
        choices: ['340 Ω', '680 Ω', '1.36 kΩ', 'It cannot be found without the short-circuit current'],
        answer: 1,
        explain: 'Half of $V_{oc}$ appears across the load when the load equals $R_{TH}$: the two resistances form an equal divider. So $R_{TH}$ = 680 Ω — no short circuit needed.',
      },
      { type: 'gen', exercise: 'thevenin-resistance' },
      { type: 'gen', exercise: 'norton-conversion' },
    ],
  });
})();
