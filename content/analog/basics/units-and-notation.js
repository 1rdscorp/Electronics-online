/* Lesson: Units, prefixes and engineering notation */
(function () {
  'use strict';
  const F = EL.basicsFigs;

  /* The simplest circuit, with four of the quantities of the table marked where they belong. */
  function quantitiesSvg() {
    const b = F.start(680, 240, 'A battery connected to a resistor, with four quantities marked: the voltage of the battery, 9 volts; the current in the wire, 3 milliamperes; the resistance of the resistor, 3 kilohms; and the power the resistor turns into heat, 27 milliwatts');
    const C = b.C;
    const p = F.oneR(b, 262, 76, { w: 150, h: 96 });
    b.flow(337, p.yT, 1, 0);
    b.text(337, 38, 'Current  I = 3 mA', { b: 1, sz: 14.5, c: C.analog });
    b.text(337, 57, 'in amperes (A)', { sz: 12.5, c: C.muted });
    b.text(p.xL - 26, p.ym - 10, 'Voltage  V = 9 V', { a: 'r', b: 1, sz: 14.5, c: C.accent });
    b.text(p.xL - 26, p.ym + 9, 'in volts (V)', { a: 'r', sz: 12.5, c: C.muted });
    b.text(p.xR + 20, p.ym - 10, 'Resistance  R = 3 kΩ', { a: 'l', b: 1, sz: 14.5 });
    b.text(p.xR + 20, p.ym + 9, 'in ohms (Ω)', { a: 'l', sz: 12.5, c: C.muted });
    b.text(337, 204, 'Power  P = 27 mW', { b: 1, sz: 14.5, c: C.warn });
    b.text(337, 223, 'in watts (W): the heat the resistor gives off', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* A number written digit by digit, with its decimal point hopping from one gap between digits to another.
   * Digit k is centered at x + k·dw; gap g lies just before digit g (gap n is after the last digit).
   * o: {group: places per hop (1 or 3), dim: [indexes of digits drawn in gray], add: [indexes of zeros that were
   * written in to fill empty places], c: color of the hops}. Returns the x of the two ends of the row. */
  function hopRow(b, x, y, digits, from, to, o) {
    o = o || {};
    const C = b.C;
    const dw = o.dw || 24;
    const c = o.c || C.accent;
    const gx = (g) => x + (g - 0.5) * dw;
    digits.split('').forEach((d, k) => {
      const col = (o.add || []).indexOf(k) >= 0 ? c : (o.dim || []).indexOf(k) >= 0 ? C.muted : C.ink;
      b.text(x + k * dw, y, d, { mono: 1, b: 1, sz: 26, c: col });
    });
    const step = (to > from ? 1 : -1) * (o.group || 1);
    const y0 = y + 9;
    const depth = (o.group || 1) === 3 ? 20 : 15;
    for (let g = from; g !== to; g += step) {
      const x1 = gx(g);
      const x2 = gx(g + step);
      const xm = (x1 + x2) / 2;
      const big = (o.group || 1) === 3;
      b.path('M' + x1.toFixed(1) + ',' + y0 + ' Q' + xm.toFixed(1) + ',' + (y0 + depth * 2) + ' ' + (x2 + (x1 - x2) * 0.1).toFixed(1) + ',' + (y0 + depth * 0.36).toFixed(1), { c, w: big ? 2 : 1.7 });
      const L = Math.hypot(x2 - xm, depth * 2);
      b.head(x2, y0, (x2 - xm) / L, (-depth * 2) / L, big ? 7.5 : 6, c);
    }
    // where the point was (a ring) and where it is now (a filled dot)
    b.disc(gx(from), y - 1, 3.4, { fill: C.bg, c: C.muted, w: 1.6 });
    b.disc(gx(to), y - 1, 4, { fill: c });
    return { x0: x - dw / 2, x1: x + (digits.length - 0.5) * dw, yb: y0 + depth };
  }

  /* Scientific notation: the point moves until one digit is left in front of it. */
  function sciSvg() {
    const b = F.start(720, 196, 'Scientific notation. In 52000 the decimal point moves 4 places to the left, giving 5.2 times ten to the power 4. In 0.00039 it moves 4 places to the right, giving 3.9 times ten to the power minus 4');
    const C = b.C;
    b.panel(10, 10, 345, 176, 'A big number: the point moves left');
    hopRow(b, 52, 98, '52000', 5, 1, { dim: [2, 3, 4] });
    b.text(100, 150, '4 places to the left', { sz: 13, b: 1, c: C.accent });
    b.arrow(186, 90, 222, 90, { c: C.muted, head: 8 });
    b.text(288, 98, '5.2 × 10^4', { b: 1, sz: 23 });
    b.text(288, 124, 'positive power', { sz: 12.5, c: C.muted });
    b.panel(365, 10, 345, 176, 'A small number: the point moves right');
    hopRow(b, 400, 98, '000039', 1, 5, { dim: [0, 1, 2, 3] });
    b.text(472, 150, '4 places to the right', { sz: 13, b: 1, c: C.accent });
    b.arrow(550, 90, 582, 90, { c: C.muted, head: 8 });
    b.text(646, 98, '3.9 × 10^{−4}', { b: 1, sz: 23 });
    b.text(646, 124, 'negative power', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* Engineering notation: the point moves three places at a time, and every such power has a prefix. */
  function engSvg() {
    const b = F.start(720, 212, 'Engineering notation. In 52000 ohms the decimal point moves one group of three places to the left: 52 times ten to the power 3, which is 52 kilohms. In 0.00039 amperes it moves two groups of three places to the right: 390 times ten to the power minus 6, which is 390 microamperes');
    const C = b.C;
    b.panel(10, 10, 345, 192, '52,000 Ω: one hop of three places');
    hopRow(b, 46, 98, '52000', 5, 2, { group: 3, dim: [2, 3, 4] });
    b.text(118, 160, '3 places: × 10^3', { sz: 13, b: 1, c: C.accent });
    b.arrow(176, 90, 206, 90, { c: C.muted, head: 8 });
    b.text(276, 86, '52 × 10^3 Ω', { b: 1, sz: 20 });
    b.text(276, 116, '= 52 kΩ', { b: 1, sz: 20, c: C.accent });
    b.text(276, 140, '10^3 is kilo (k)', { sz: 12.5, c: C.muted });
    b.panel(365, 10, 345, 192, '0.000 39 A: two hops of three places');
    hopRow(b, 396, 98, '0000390', 1, 7, { group: 3, dim: [0, 1, 2, 3], add: [6] });
    b.text(468, 160, '3 + 3 places: × 10^{−6}', { sz: 13, b: 1, c: C.accent });
    b.text(540, 54, 'a zero fills', { sz: 12, c: C.muted });
    b.text(540, 68, 'the empty place', { sz: 12, c: C.muted });
    b.arrow(566, 90, 590, 90, { c: C.muted, head: 8 });
    b.text(648, 86, '390 × 10^{−6} A', { b: 1, sz: 17 });
    b.text(648, 116, '= 390 µA', { b: 1, sz: 20, c: C.accent });
    b.text(648, 140, '10^{−6} is micro (µ)', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* The prefixes on a scale of powers of ten, with everyday values of electronics at their true places. */
  function prefixScaleSvg() {
    const b = F.start(720, 232, 'A scale of powers of ten from ten to the minus 12 to ten to the 12, with the prefixes pico, nano, micro, milli, kilo, mega, giga and tera at every third power, and everyday values placed on it: 22 picofarads, 3 nanoamperes, 4.7 microfarads, 20 milliamperes, 12 amperes, 100 kilohms, 100 megahertz and 2.4 gigahertz');
    const C = b.C;
    const X = (e) => 48 + (e + 12) * 26;
    const ya = 92;
    const pre = [['p', 'pico', -12], ['n', 'nano', -9], ['µ', 'micro', -6], ['m', 'milli', -3], ['', 'unit', 0], ['k', 'kilo', 3], ['M', 'mega', 6], ['G', 'giga', 9], ['T', 'tera', 12]];
    b.line(X(-12) - 16, ya, X(12) + 16, ya, { c: C.ink, w: 1.8 });
    for (let e = -12; e <= 12; e++) if (e % 3) b.line(X(e), ya - 3, X(e), ya + 3, { c: C.muted, w: 1.2 });
    pre.forEach(([sym, name, e]) => {
      b.line(X(e), ya - 8, X(e), ya + 8, { c: C.ink, w: 2 });
      if (sym) b.text(X(e), 32, sym, { b: 1, sz: 18, c: C.accent });
      b.text(X(e), sym ? 50 : 42, name, { sz: 12.5, c: sym ? C.ink : C.muted });
      b.text(X(e), 73, '10^{' + String(e).replace('-', '−') + '}', { sz: 13, c: C.muted });
    });
    // everyday values: [value in the plain unit, label, what it is, row]
    const ex = [
      [22e-12, '22 pF', 'small capacitor', 0], [3e-9, '3 nA', 'meter input', 1], [4.7e-6, '4.7 µF', 'capacitor', 0],
      [20e-3, '20 mA', 'LED', 1], [12, '12 A', 'space heater', 0], [100e3, '100 kΩ', 'resistor', 1],
      [100e6, '100 MHz', 'FM radio', 0], [2.4e9, '2.4 GHz', 'Wi-Fi', 1],
    ];
    ex.forEach(([v, label, what, row]) => {
      const x = X(Math.log(v) / Math.LN10);
      const y = row ? 190 : 136;
      b.line(x, ya, x, y - 16, { c: C.analog, w: 1.4 });
      b.dot(x, ya, { c: C.analog, r: 4.2 });
      b.text(x, y, label, { b: 1, sz: 14, c: C.analog });
      b.text(x, y + 17, what, { sz: 12.5, c: C.muted });
    });
    return b.svg();
  }

  /* Multiplying and dividing with prefixes: each calculation of the table as steps along the row of powers of ten. */
  function pairsSvg() {
    const b = F.start(720, 286, 'Five calculations as moves along a row of powers of ten. 9 volts divided by 3 kilohms moves three places down from the unit to milli: 3 milliamperes. 2 milliamperes times 4.7 kilohms moves from milli up to the unit: 9.4 volts. 5 volts divided by 2 milliamperes moves up to kilo: 2.5 kilohms. 12 volts times 20 milliamperes moves down to milli: 240 milliwatts. 10 volts divided by 2 megohms moves six places down to micro: 5 microamperes');
    const C = b.C;
    const X = (e) => 300 + (e + 6) * 31;
    const pre = [['µ', -6], ['m', -3], ['unit', 0], ['k', 3], ['M', 6]];
    const yTop = 78;
    const rows = [
      ['9 V ÷ 3 kΩ', 0, -3, '÷ 10^3', '3 mA'],
      ['2 mA × 4.7 kΩ', -3, 0, '× 10^3', '9.4 V'],
      ['5 V ÷ 2 mA', 0, 3, '÷ 10^{−3}', '2.5 kΩ'],
      ['12 V × 20 mA', 0, -3, '× 10^{−3}', '240 mW'],
      ['10 V ÷ 2 MΩ', 0, -6, '÷ 10^6', '5 µA'],
    ];
    const yRow = (k) => 116 + k * 36;
    pre.forEach(([sym, e]) => {
      b.line(X(e), yTop, X(e), yRow(rows.length - 1) + 16, { c: C.grid, w: 1.2 });
      b.text(X(e), 34, sym, { b: 1, sz: sym === 'unit' ? 13.5 : 18, c: sym === 'unit' ? C.muted : C.accent });
      b.text(X(e), 58, '10^{' + String(e).replace('-', '−') + '}', { sz: 13, c: C.muted });
      b.line(X(e), yTop - 7, X(e), yTop + 7, { c: C.ink, w: 2 });
    });
    b.line(X(-6) - 22, yTop, X(6) + 22, yTop, { c: C.ink, w: 1.8 });
    b.text(24, 34, 'the calculation', { a: 'l', sz: 12.5, c: C.muted });
    b.text(24, 58, 'and where its power of ten goes', { a: 'l', sz: 12.5, c: C.muted });
    rows.forEach(([calc, e0, e1, op, res], k) => {
      const y = yRow(k);
      const right = e1 > e0;
      b.text(24, y + 5, calc, { a: 'l', b: 1, sz: 14.5 });
      b.dot(X(e0), y, { c: C.analog, r: 4.5 });
      b.arrow(X(e0), y, X(e1), y, { c: C.analog, w: 2.4, head: 9 });
      b.text((X(e0) + X(e1)) / 2, y - 8, op, { sz: 12.5, c: C.muted });
      b.text(X(e1) + (right ? 12 : -12), y + 5, '= ' + res, { a: right ? 'l' : 'r', b: 1, sz: 14.5, c: C.analog });
    });
    return b.svg();
  }

  /* The capacitor example, solved: the same digits, with the point moved 5, 6 and 9 places. */
  function capSolvedSvg() {
    const b = F.start(720, 268, 'The value 0.000022 farads three ways. Moving the point 5 places right gives 2.2 times ten to the minus 5 farads. Moving it 6 places, two groups of three, gives 22 times ten to the minus 6 farads, 22 microfarads. Moving it 9 places, three groups of three, gives 22000 times ten to the minus 9 farads, 22000 nanofarads');
    const C = b.C;
    const x = 44;
    hopRow(b, x, 50, '0000022', 1, 6, { dim: [0, 1, 2, 3, 4] });
    b.text(360, 40, '2.2 × 10^{−5} F', { a: 'l', b: 1, sz: 19 });
    b.text(360, 62, 'scientific: 5 places, one digit in front', { a: 'l', sz: 12.5, c: C.muted });
    hopRow(b, x, 132, '0000022', 1, 7, { group: 3, dim: [0, 1, 2, 3, 4] });
    b.text(360, 122, '22 × 10^{−6} F  =  22 µF', { a: 'l', b: 1, sz: 19 });
    b.text(360, 144, 'engineering: 6 places, two hops of three (micro)', { a: 'l', sz: 12.5, c: C.muted });
    hopRow(b, x, 214, '0000022000', 1, 10, { group: 3, dim: [0, 1, 2, 3, 4], add: [7, 8, 9] });
    b.text(360, 204, '22,000 × 10^{−9} F  =  22,000 nF', { a: 'l', b: 1, sz: 19 });
    b.text(360, 226, 'one more hop of three (nano): zeros fill the places', { a: 'l', sz: 12.5, c: C.muted });
    [1, 2].forEach((k) => b.line(24, 4 + k * 82, 696, 4 + k * 82, { c: C.line, w: 1 }));
    return b.svg();
  }

  EL.lesson({
    id: 'units-and-notation',
    subcategory: 'basics',
    title: 'Units, prefixes and engineering notation',
    summary: 'The units of electricity, powers of ten, and the metric prefixes that turn 0.0047 A into 4.7 mA.',
    level: 'beginner',
    minutes: 25,
    objectives: [
      'Name the unit and symbol of the main electrical quantities',
      'Write any number in scientific notation and in engineering notation',
      'Use the metric prefixes from pico to tera and convert between them',
      'Multiply and divide quantities with prefixes without a calculator slip',
    ],
    references: [
      { book: 'grob', where: 'Introduction to Powers of 10 (I–1 to I–5: scientific and engineering notation, metric prefixes, converting between prefixes, arithmetic with powers of 10)' },
      { book: 'floyd', where: 'Chapter 1, Quantities and Units (1–1 to 1–4)' },
      { book: 'scherz', where: 'Appendix C, Useful Facts and Formulas (C.2 Powers of 10 Unit Prefixes)' },
    ],
    tags: ['units', 'SI', 'prefixes', 'scientific notation', 'engineering notation'],
    blocks: [
      {
        type: 'text',
        md:
          'Electronics deals with numbers that are wildly different in size. A space heater draws about **12 amperes**; the input of a measuring instrument may draw a few **billionths** of an ampere. ' +
          'A radio receiver works at **a hundred million** cycles per second, while a resistor in the same radio might be **a hundred thousand** ohms.\n\n' +
          'Writing all those zeros is slow and error-prone. Engineers solve it with two tools you will use in every lesson that follows: **powers of ten** and **[[metric prefix|metric prefixes]]**. ' +
          'Before that, we need the units themselves.',
      },
      {
        type: 'table',
        head: ['Quantity', 'Symbol', 'Unit', 'Unit symbol'],
        rows: [
          ['[[Charge]]', '*Q*', '[[coulomb]]', 'C'],
          ['[[Voltage]] (potential difference)', '*V*', '[[volt]]', 'V'],
          ['[[Current]]', '*I*', '[[ampere]]', 'A'],
          ['[[Resistance]]', '*R*', '[[ohm]]', 'Ω'],
          ['[[Conductance]]', '*G*', 'siemens', 'S'],
          ['[[Power]]', '*P*', '[[watt]]', 'W'],
          ['[[Energy]] (work)', '*W*', '[[joule]]', 'J'],
          ['Time', '*t*', 'second', 's'],
          ['Frequency', '*f*', 'hertz', 'Hz'],
          ['Capacitance', '*C*', 'farad', 'F'],
          ['Inductance', '*L*', 'henry', 'H'],
        ],
        caption: 'The units of electricity are part of the SI (International System of Units).',
      },
      { type: 'figure', svg: quantitiesSvg(), caption: 'Four of these quantities in the simplest circuit there is, a battery and a resistor. The battery supplies the voltage, the voltage drives a current around the loop, the resistor limits it, and the power is the rate at which the resistor turns electrical energy into heat. The next lessons take them one at a time.' },
      {
        type: 'callout',
        kind: 'note',
        title: 'Quantity symbol or unit symbol?',
        md:
          'The letter for a *quantity* is written in italics (*V*, *I*, *R*); the letter for a *unit* is upright (V, A, Ω). So "$V = 9\\text{ V}$" reads "the voltage is nine volts". ' +
          'Watch out for the double meanings: *W* is energy but W is the watt; *C* is capacitance but C is the coulomb. Context — and the italics — tell you which is meant.',
      },
      {
        type: 'text',
        md:
          '## Scientific notation\n\n' +
          'Any number can be written as a value between 1 and 10 multiplied by a power of ten. The power counts how many places the decimal point was moved: ' +
          'to the **left** gives a positive power, to the **right** gives a negative one.\n\n' +
          '* 52,000 = $5.2 \\times 10^{4}$ (point moved 4 places left)\n' +
          '* 0.000 39 = $3.9 \\times 10^{-4}$ (point moved 4 places right)\n' +
          '* 7 = $7 \\times 10^{0}$ (point not moved; $10^{0} = 1$)',
      },
      { type: 'figure', svg: sciSvg(), caption: 'Count the hops of the decimal point: the ring is where it was, the dot where it ends up, with one digit in front of it. Hops to the left give a positive power of ten, hops to the right a negative one.' },
      {
        type: 'formula',
        tex: 'x = M \\times 10^{n} \\quad\\quad 1 \\le |M| < 10',
        caption: 'Scientific notation',
        where: [
          ['M', 'the mantissa: one non-zero digit before the decimal point'],
          ['n', 'a whole number: the power of ten (how many places the point moved)'],
        ],
      },
      {
        type: 'text',
        md:
          '## Engineering notation\n\n' +
          '[[Engineering notation]] is a small change with a big payoff: the power of ten must be a **multiple of 3** (…, −6, −3, 0, 3, 6, …), and the number in front is allowed to be anything from **1 to 999**. ' +
          'So 52,000 becomes $52 \\times 10^{3}$ rather than $5.2 \\times 10^{4}$, and 0.000 39 becomes $390 \\times 10^{-6}$.\n\n' +
          'Why multiples of 3? Because each of them has a **name** — a metric prefix — so $52 \\times 10^{3}\\ \\Omega$ can simply be written **52 kΩ**.',
      },
      { type: 'figure', svg: engSvg(), caption: 'The same two numbers in engineering notation. The point now moves three places at a time, so the power of ten is always one that has a name, and the number in front may have one, two or three digits.' },
      {
        type: 'table',
        head: ['Prefix', 'Symbol', 'Power of ten', 'Meaning', 'Typical use'],
        rows: [
          ['tera', 'T', '$10^{12}$', 'million million', 'insulation resistance (TΩ)'],
          ['giga', 'G', '$10^{9}$', 'thousand million', 'Wi-Fi and processor clocks (GHz)'],
          ['mega', 'M', '$10^{6}$', 'million', 'large resistors (MΩ), FM radio (MHz)'],
          ['kilo', 'k', '$10^{3}$', 'thousand', 'resistors (kΩ), power (kW)'],
          ['—', '—', '$10^{0}$', 'one', 'the plain unit'],
          ['milli', 'm', '$10^{-3}$', 'thousandth', 'LED currents (mA), small voltages (mV)'],
          ['micro', 'µ', '$10^{-6}$', 'millionth', 'capacitors (µF), sensor currents (µA)'],
          ['nano', 'n', '$10^{-9}$', 'thousand-millionth', 'capacitors (nF), gate delays (ns)'],
          ['pico', 'p', '$10^{-12}$', 'million-millionth', 'tiny capacitors (pF)'],
        ],
        caption: 'Metric prefixes used in electronics. Capital M is mega, small m is milli — a factor of a thousand million apart!',
      },
      { type: 'figure', svg: prefixScaleSvg(), caption: 'The prefixes sit three powers of ten apart. The everyday values below the scale span more than twenty powers of ten, from a 22 pF capacitor to a 2.4 GHz Wi-Fi signal, yet each is written with a number between 1 and 999.' },
      {
        type: 'sim',
        id: 'prefix-ladder',
        title: 'Try it: one quantity, every prefix',
        caption: 'Every rung shows the same current. Click rungs (or use the buttons) and watch the digits stay where they are while the decimal point slides three places per step. Type your own values — `33k`, `0.00056`, `2.2e-9` — and change the unit.',
      },
      {
        type: 'text',
        md:
          '## Converting between prefixes\n\n' +
          'The quantity never changes — only the way it is written. That gives one rule that never fails:\n\n' +
          '* Move to a **bigger** prefix (m → none → k → M) and the **number gets smaller**: divide by 1000 per step, point moves 3 places **left**.\n' +
          '* Move to a **smaller** prefix (k → none → m → µ) and the **number gets bigger**: multiply by 1000 per step, point moves 3 places **right**.\n\n' +
          'A quick sanity check: kilohms are big "pieces", so you need *fewer* of them; microamperes are tiny pieces, so you need *more* of them.',
      },
      {
        type: 'steps',
        title: 'Converting 0.068 MΩ to kΩ',
        items: [
          { title: 'Compare the prefixes', md: 'M is $10^{6}$, k is $10^{3}$. Going from M to k is one step **down** the ladder (a smaller prefix).' },
          { title: 'Decide the direction', md: 'Smaller prefix → bigger number → multiply by 1000 (point 3 places right).' },
          { title: 'Move the point', md: '0.068 → 068. → **68 kΩ**. Check: 68 kΩ = 68,000 Ω = 0.068 MΩ ✓' },
        ],
      },
      {
        type: 'example',
        title: 'A capacitor in three notations',
        problem: 'A datasheet lists a capacitor as 0.000022 F. Write it in scientific notation, in engineering notation, with a prefix, and finally in nanofarads.',
        steps: [
          'Scientific: move the point 5 places right to get a number between 1 and 10: $2.2 \\times 10^{-5}$ F.',
          'Engineering: the exponent must be a multiple of 3. Lower −5 to −6 by moving the point one more place right: $22 \\times 10^{-6}$ F.',
          'With a prefix: $10^{-6}$ is micro, so this is **22 µF**.',
          'In nanofarads: n is one step smaller than µ, so the number gets 1000 times bigger: 22 µF = **22,000 nF**.',
        ],
        answer: '$2.2 \\times 10^{-5}$ F = $22 \\times 10^{-6}$ F = 22 µF = 22,000 nF',
        solved: { svg: capSolvedSvg(), caption: 'The digits 2 and 2 never change. Only the point moves: 5 places for scientific notation, 6 for micro, 9 for nano.' },
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Which of these is **not** in engineering notation?',
          choices: ['$470 \\times 10^{3}$', '$4.7 \\times 10^{-6}$', '$47 \\times 10^{4}$', '$1 \\times 10^{0}$'],
          answer: 2,
          explain: 'In engineering notation the exponent must be a multiple of 3. $47 \\times 10^{4}$ has exponent 4; written properly it is $470 \\times 10^{3}$ (470 k).',
        },
      },
      {
        type: 'text',
        md:
          '## Calculating with powers of ten\n\n' +
          'When you **multiply**, multiply the numbers and **add** the exponents. When you **divide**, divide the numbers and **subtract** the exponents.\n\n' +
          '* $(3 \\times 10^{-3}) \\times (2 \\times 10^{3}) = 6 \\times 10^{0} = 6$\n' +
          '* $\\frac{12}{4 \\times 10^{3}} = 3 \\times 10^{-3}$\n\n' +
          'Because the prefixes cancel so neatly, a few combinations come up again and again in circuit work. Learn them and you can do most beginner calculations in your head:',
      },
      {
        type: 'table',
        head: ['Calculation', 'Units', 'Result unit', 'Example'],
        rows: [
          ['voltage ÷ resistance', 'V ÷ kΩ', 'mA', '9 V ÷ 3 kΩ = 3 mA'],
          ['current × resistance', 'mA × kΩ', 'V', '2 mA × 4.7 kΩ = 9.4 V'],
          ['voltage ÷ current', 'V ÷ mA', 'kΩ', '5 V ÷ 2 mA = 2.5 kΩ'],
          ['voltage × current', 'V × mA', 'mW', '12 V × 20 mA = 240 mW'],
          ['voltage ÷ resistance', 'V ÷ MΩ', 'µA', '10 V ÷ 2 MΩ = 5 µA'],
        ],
        caption: 'Prefix pairs that cancel: the "k" below the line becomes an "m" above it.',
      },
      { type: 'figure', svg: pairsSvg(), caption: 'Why the pairs work. Multiplying by a power of ten moves the result that many places to the right along the row, and dividing moves it to the left, so volts divided by kilohms land on milli. Dividing by milli (10⁻³) moves three places to the *right*, to kilo.' },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Use the calculator’s prefix keys',
        md: 'The site’s [engineering calculator](#sim-eng-calculator) takes a prefix as it is written. To enter 4.7 µ type `4.7`, press **SHIFT**, then the key with µ printed above it (the 6 key). On a keyboard, type `4.7u`. ' +
          'For a power of ten that is not a prefix, use the **EXP** key, which means “times ten to the power of”: $6.02 \\times 10^{23}$ is `6.02` **EXP** `23`. Do **not** type `× 10` in front of it as well: that multiplies by ten once too often and gives an answer ten times too big. On other calculators this key is marked EXP, EE or ×10ˣ. ' +
          'Results come back with a prefix too, so 0.0000047 reads 4.7 µ. The calculator lesson [Scientific and engineering notation](#lesson-calc-notation) goes through these keys one at a time.',
      },
      {
        type: 'keys',
        calc: '10/2e6',
        unit: 'A',
        title: 'On the calculator: 10 V ÷ 2 MΩ',
        caption: 'One press of the power-of-ten key enters “× 10⁶”. The exponent of the answer, −6, is a multiple of 3, so 5 × 10⁻⁶ A reads straight off as 5 µA.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'An LED current of 0.0185 A is easier to read in milliamperes. How many milliamperes is it? (type the number only)',
          answer: 18.5,
          unit: 'mA',
          tolerance: 0.001,
          placeholder: 'number of mA',
          calc: '0.0185*1000',
          explain: 'milli is one step smaller than the plain unit, so multiply by 1000 (point 3 places right): 0.0185 A = **18.5 mA**.',
        },
      },
      {
        type: 'reveal',
        title: 'Dig deeper: how many digits should I keep?',
        md:
          'A measured value can only be as precise as the instrument. A meter that shows **4.73 V** has three **significant figures**; writing the answer of a calculation as 4.729836 V pretends to a precision you do not have. ' +
          'A sensible habit for circuit work is to keep **three significant figures** in final answers (4.73 V, 2.13 mA, 18.0 kΩ) and to round only at the end of a calculation.\n\n' +
          'Leading zeros are never significant (0.004 7 has two significant figures, 4 and 7); trailing zeros after a decimal point are (2.50 V says "to the nearest hundredth").',
      },
      {
        type: 'keypoints',
        items: [
          'Each electrical quantity has a unit: charge in coulombs (C), voltage in volts (V), current in amperes (A), resistance in ohms (Ω), power in watts (W), energy in joules (J).',
          'Scientific notation: one digit before the point, times a power of ten.',
          'Engineering notation: a number from 1 to 999 times a power of ten that is a multiple of 3 — which maps straight onto a prefix.',
          'T G M k — m µ n p: each step is a factor of 1000.',
          'Bigger prefix → smaller number; smaller prefix → bigger number. The digits never change, only the decimal point moves.',
          'Handy pairs: V ÷ kΩ = mA, mA × kΩ = V, V × mA = mW.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which prefix means $10^{-6}$?',
        choices: ['milli (m)', 'micro (µ)', 'nano (n)', 'mega (M)'],
        answer: 1,
        explain: 'micro (µ) is one millionth, $10^{-6}$. milli is $10^{-3}$, nano is $10^{-9}$ and mega is $10^{6}$.',
      },
      {
        type: 'tf',
        q: 'In engineering notation the power of ten is always a multiple of 3.',
        answer: true,
        explain: 'That is the defining rule — it is what lets every engineering-notation value be written with a metric prefix.',
      },
      {
        type: 'numeric',
        q: 'A resistor is marked 470,000 Ω. How many **kilohms** is that? (type the number only)',
        answer: 470,
        unit: 'kΩ',
        tolerance: 0.001,
        placeholder: 'number of kΩ',
        calc: '470000/1000',
        explain: 'kilo is a bigger "piece" than the plain ohm, so the number gets smaller: divide by 1000. 470,000 Ω = **470 kΩ**.',
      },
      {
        type: 'match',
        q: 'Match each prefix symbol with its power of ten.',
        pairs: [['k', '10³'], ['M', '10⁶'], ['m', '10⁻³'], ['n', '10⁻⁹'], ['p', '10⁻¹²']],
        explain: 'k = kilo ($10^{3}$), M = mega ($10^{6}$), m = milli ($10^{-3}$), n = nano ($10^{-9}$), p = pico ($10^{-12}$). Capital M and small m are a factor of $10^{9}$ apart.',
      },
      {
        type: 'order',
        q: 'Put these quantities in order from **smallest** to **largest**.',
        items: ['950 nA', '0.0012 mA', '2000 µA', '0.04 A', '1.2 A'],
        explain: 'Put them all in the same unit: 950 nA = 0.95 µA; 0.0012 mA = 1.2 µA; 2000 µA = 2 mA; 0.04 A = 40 mA; 1.2 A = 1200 mA.',
      },
      {
        type: 'multi',
        q: 'Which of these are equal to **2.2 kΩ**? (choose all that apply)',
        choices: ['2200 Ω', '$2.2 \\times 10^{3}$ Ω', '0.0022 MΩ', '22,000 Ω', '$220 \\times 10^{3}$ Ω'],
        answer: [0, 1, 2],
        explain: '2.2 kΩ = 2200 Ω = $2.2 \\times 10^{3}$ Ω = 0.0022 MΩ. 22,000 Ω is 22 kΩ and $220 \\times 10^{3}$ Ω is 220 kΩ.',
      },
      {
        type: 'numeric',
        q: 'Using powers of ten: what current flows when 6 V is applied across 1.5 kΩ? ($I = V/R$)',
        answer: 0.004,
        unit: 'A',
        tolerance: 0.01,
        calc: '6/1.5e3',
        explain: '$6 / (1.5 \\times 10^{3}) = 4 \\times 10^{-3}$ A = **4 mA**. The shortcut "V ÷ kΩ = mA" gives the same answer directly.',
      },
      {
        type: 'mcq',
        q: 'A student types `5.6 × 10 EE 3` into a calculator to enter 5.6 kΩ. What value has she actually entered?',
        choices: ['5.6 kΩ', '56 kΩ', '560 Ω', '5.6 MΩ'],
        answer: 1,
        explain: 'The EE key already means "× 10 to the power". Typing an extra × 10 makes it $5.6 \\times 10 \\times 10^{3} = 56 \\times 10^{3}$ — ten times too big.',
      },
      { type: 'gen', exercise: 'prefix-conversion' },
      { type: 'gen', exercise: 'sci-to-eng-notation' },
    ],
  });
})();
