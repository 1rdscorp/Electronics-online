/* Electricity Fundamentals — practice generators (template and code styles). */
(function () {
  'use strict';
  const K = EL.basicsKit;
  const U = EL.util;
  const SUB = 'basics';

  /* small helpers ------------------------------------------------------ */
  const nice = (v, n = 4) => Number(Number(v).toPrecision(n));
  const pref = (exp) => K.PREFIXES.find((p) => p.exp === exp);
  /** Plain decimal text with SI digit grouping, e.g. 4700000 -> "4 700 000". */
  const dec = (v) => {
    const d = K.digitsOf(v, 6);
    return (d.neg ? '−' : '') + K.decimalText(d.digits, d.e);
  };
  /** "4.7 × 10⁻⁶" with Unicode superscripts (safe inside choices). */
  const pow = (m, e) => U.group(U.sig(m, 4)) + ' × 10' + K.sup(e);
  const unitWord = { A: 'amperes', V: 'volts', 'Ω': 'ohms', W: 'watts', F: 'farads', Hz: 'hertz' };
  const prefixedWord = (p, unit) => {
    if (unit === 'Ω' && p.p === 'k') return 'kilohms';
    if (unit === 'Ω' && p.p === 'M') return 'megohms';
    return (p.exp === 0 ? '' : p.name) + unitWord[unit];
  };

  /* 1 ─ prefix conversion ---------------------------------------------- */
  EL.exercise({
    id: 'prefix-conversion',
    subcategory: SUB,
    lesson: 'units-and-notation',
    title: 'Convert between metric prefixes',
    description: 'Rewrite a quantity with a different prefix — the digits stay, the decimal point moves.',
    difficulty: 1,
    generate(rng) {
      const allowed = { A: [0, -3, -6, -9], V: [3, 0, -3, -6], 'Ω': [6, 3, 0], W: [6, 3, 0, -3, -6], F: [-3, -6, -9, -12], Hz: [9, 6, 3, 0] };
      const unit = rng.pick(Object.keys(allowed));
      let tE, sE;
      do {
        tE = rng.pick(allowed[unit]);
        sE = rng.pick(allowed[unit]);
        // a jump of two rungs only from the plain unit (4 700 000 Ω → MΩ); from a prefix it gives silly numbers (470 000 000 mV → kV)
      } while (sE === tE || Math.abs(sE - tE) > 6 || (Math.abs(sE - tE) === 6 && sE !== 0));
      const r = rng.pick([1.5, 2.2, 3.3, 4.7, 6.8, 8.2, 12, 15, 22, 25, 33, 47, 50, 68, 100, 120, 150, 220, 250, 330, 470, 500, 680, 820]);
      const src = nice(r * Math.pow(10, tE - sE), 6);
      const sp = pref(sE), tp = pref(tE);
      const d = tE - sE;
      const bigger = d > 0;
      return {
        type: 'numeric',
        q: 'Write **' + dec(src) + ' ' + sp.p + unit + '** ' + (tp.exp ? 'using the prefix **' + tp.p + '** (' + tp.name + ')' : 'with **no prefix** (plain ' + unitWord[unit] + ')') +
          '. Type the number of ' + prefixedWord(tp, unit) + '.',
        answer: r,
        unit: tp.p + unit,
        tolerance: 0.001,
        hint: 'One step on the prefix ladder is a factor of 1000 — three decimal places.',
        calc: bigger ? EL.calc.expr`${src}/${Math.pow(10, d)}` : EL.calc.expr`${src}*${Math.pow(10, -d)}`,
        solution: [
          '**' + (sp.p || 'no prefix') + '** means $\\times 10^{' + sE + '}$ and **' + (tp.p || 'no prefix') + '** means $\\times 10^{' + tE + '}$.',
          bigger
            ? 'The new prefix is **bigger** by $10^{' + d + '}$, so the number must get **smaller**: divide by ' + dec(Math.pow(10, d)) + ' (move the point ' + d + ' places left).'
            : 'The new prefix is **smaller** by $10^{' + -d + '}$, so the number must get **bigger**: multiply by ' + dec(Math.pow(10, -d)) + ' (move the point ' + -d + ' places right).',
          dec(src) + ' ' + sp.p + unit + ' = **' + dec(r) + ' ' + tp.p + unit + '**',
        ],
      };
    },
  });

  /* 2 ─ scientific → engineering notation (mcq) ----------------------- */
  EL.exercise({
    id: 'sci-to-eng-notation',
    subcategory: SUB,
    lesson: 'units-and-notation',
    title: 'Scientific to engineering notation',
    description: 'Pick the engineering-notation form (power of ten a multiple of 3, number from 1 to 999).',
    difficulty: 1,
    generate(rng) {
      const m = rng.int(11, 99) / 10; // 1.1 … 9.9
      // exponents that make physical sense for each unit (no gigafarads!)
      const span = { A: [-10, 1], V: [-7, 5], 'Ω': [-1, 7], W: [-7, 5], Hz: [1, 10], F: [-13, -2] };
      const unit = rng.pick(Object.keys(span));
      let e;
      do e = rng.int(span[unit][0], span[unit][1]); while (((e % 3) + 3) % 3 === 0); // make the conversion non-trivial
      const e3 = Math.floor(e / 3) * 3;
      const n = nice(m * Math.pow(10, e - e3));
      const p = pref(e3);
      const right = pow(n, e3);
      const cand = [
        pow(m, e3),                       // kept the mantissa, changed the exponent
        pow(nice(n * 10), e3),            // point moved one place too far
        pow(nice(n / 10), e3 + 3),        // shifted the wrong way
        pow(nice(n * 1000), e3 - 3),      // equal, but the number is 1000 or more
        pow(nice(n / 1000), e3 + 3),      // equal, but the number is below 1
      ].filter((c, i, a) => c !== right && a.indexOf(c) === i);
      const wrong = rng.shuffle(cand).slice(0, 3);
      const choices = rng.shuffle([right].concat(wrong));
      return {
        type: 'mcq',
        q: 'Which is **' + pow(m, e) + ' ' + unit + '** written in engineering notation?',
        choices: choices.map((c) => c + ' ' + unit),
        answer: choices.indexOf(right),
        solution: [
          'Engineering notation needs a power of ten that is a **multiple of 3** and a number from **1 to 999**.',
          'The multiple of 3 at or below ' + String(e).replace('-', '−') + ' is ' + String(e3).replace('-', '−') + ', so move the decimal point ' + (e - e3) + ' place' + (e - e3 === 1 ? '' : 's') + ' right: ' + U.sig(m, 4) + ' → ' + U.sig(n, 4) + '.',
          '**' + right + ' ' + unit + '**' + (p && p.exp ? ' = ' + U.sig(n, 4) + ' ' + p.p + unit : '') + '. Some other choices have the same value but a number outside 1–999.',
        ],
      };
    },
  });

  /* 3 ─ Q = I·t -------------------------------------------------------- */
  EL.exercise({
    id: 'charge-current-time',
    subcategory: SUB,
    lesson: 'charge-voltage-current',
    title: 'Charge, current and time (Q = I·t)',
    description: 'Find the charge moved, the current or the time from the other two.',
    difficulty: 1,
    generate(rng) {
      const times = [[10, '10 s'], [30, '30 s'], [90, '90 s'], [120, '2 minutes'], [300, '5 minutes'], [900, '15 minutes'], [1800, 'half an hour'], [3600, '1 hour'], [7200, '2 hours']];
      const currents = [[0.02, '20 mA'], [0.05, '50 mA'], [0.15, '150 mA'], [0.25, '250 mA'], [0.5, '0.5 A'], [1.5, '1.5 A'], [2, '2 A'], [3, '3 A']];
      const kind = rng.pick(['Q', 'I', 't']);
      const [I, It] = rng.pick(currents);
      const [t, tt] = rng.pick(times);
      const Q = nice(I * t);
      if (kind === 'Q') {
        return {
          type: 'numeric',
          q: 'A steady current of **' + It + '** flows for **' + tt + '**. How much charge passes any point of the circuit? (answer in coulombs)',
          answer: Q, unit: 'C', tolerance: 0.02,
          hint: 'Use seconds and amperes: $Q = I \\cdot t$.',
          calc: EL.calc.expr`${I}*${t}`,
          solution: ['$Q = I \\cdot t$ with I in amperes and t in seconds.', 'I = ' + U.sig(I, 4) + ' A, t = ' + t + ' s', 'Q = ' + U.sig(I, 4) + ' × ' + t + ' = **' + U.sig(Q, 4) + ' C**'],
        };
      }
      if (kind === 'I') {
        return {
          type: 'numeric',
          q: '**' + U.sig(Q, 4) + ' C** of charge flows through a wire in **' + tt + '**. What is the current?',
          answer: I, unit: 'A', tolerance: 0.02,
          hint: 'Current is charge per second: $I = Q/t$.',
          calc: EL.calc.expr`${Q}/${t}`,
          solution: ['$I = Q / t$ (coulombs per second = amperes)', 't = ' + t + ' s', 'I = ' + U.sig(Q, 4) + ' / ' + t + ' = **' + U.fmt(I, 'A') + '**'],
        };
      }
      return {
        type: 'numeric',
        q: 'How long does a current of **' + It + '** take to move **' + U.sig(Q, 4) + ' C** of charge? (answer in seconds)',
        answer: t, unit: 's', tolerance: 0.02,
        hint: 'Rearrange $Q = I \\cdot t$ for t.',
        calc: EL.calc.expr`${Q}/${I}`,
        solution: ['$t = Q / I$', 'I = ' + U.sig(I, 4) + ' A', 't = ' + U.sig(Q, 4) + ' / ' + U.sig(I, 4) + ' = **' + t + ' s**' + (t >= 120 ? ' (' + tt + ')' : '')],
      };
    },
  });

  /* 4 ─ V = W/Q ------------------------------------------------------- */
  EL.exercise({
    id: 'voltage-energy-charge',
    subcategory: SUB,
    lesson: 'charge-voltage-current',
    title: 'Voltage as energy per charge (V = W/Q)',
    description: 'Work out the voltage from the energy given to a known amount of charge.',
    difficulty: 1,
    // Written as code rather than a template so the keys show the energy as the number in the question
    // (a template's calc would spell the derived W out as V × Q and give the answer away).
    generate(rng) {
      const Q = rng.pick([0.5, 2, 4, 5, 10, 20, 50]);
      const V = rng.pick([1.5, 3, 5, 9, 12, 24, 48]);
      const W = V * Q;
      return {
        type: 'numeric',
        q: 'Moving **' + U.sig(Q, 4) + ' C** of charge from one terminal of a source to the other gives it **' + U.sig(W, 4) + ' J** of energy. What voltage does the source provide?',
        answer: W / Q,
        unit: 'V',
        tolerance: 0.02,
        hint: 'Divide the energy (joules) by the charge (coulombs).',
        calc: EL.calc.expr`${W}/${Q}`,
        solution: ['Voltage is energy per unit charge: $V = W / Q$ (1 V = 1 J/C).', 'V = ' + U.sig(W, 4) + ' J / ' + U.sig(Q, 4) + ' C = **' + U.sig(V, 4) + ' V**'],
      };
    },
  });

  /* 5 ─ wire resistance R = ρL/A (template) --------------------------- */
  EL.exercise({
    id: 'wire-resistance',
    subcategory: SUB,
    lesson: 'resistance-and-resistors',
    title: 'Resistance of a copper wire (R = ρL/A)',
    description: 'Use the resistivity of copper to find the resistance of a length of wire.',
    difficulty: 2,
    template: {
      vars: { L: [2, 5, 10, 20, 25, 50, 100], A: [0.5, 0.75, 1, 1.5, 2.5, 4] },
      derived: { R: '0.0172*L/A' },
      q: 'A copper wire is **{L} m** long with a cross-section of **{A} mm²**. Copper’s resistivity is $1.72 \\times 10^{-8}\\ \\Omega \\cdot \\text{m}$. What is its resistance?',
      answer: '0.0172*L/A',
      calc: '1.72e-8*L/(A*1e-6)',
      unit: 'Ω',
      tolerance: 0.03,
      solution: [
        '$R = \\rho L / A$, with A in square metres: {A} mm² = {A} × 10⁻⁶ m².',
        'R = 1.72 × 10⁻⁸ × {L} / ({A} × 10⁻⁶)',
        'The two powers of ten leave 10⁻², so with L in metres and A in mm² this is simply 0.0172 × {L} / {A}.',
        'R = **{R|fmt:Ω}**',
      ],
      hint: '1 mm² = 10⁻⁶ m². Longer wire → more resistance; thicker wire → less.',
    },
  });

  /* 6 ─ colour-code decode (mcq) -------------------------------------- */
  EL.exercise({
    id: 'color-code-decode',
    subcategory: SUB,
    lesson: 'resistance-and-resistors',
    title: 'Read a resistor colour code',
    description: 'Decode a 4- or 5-band resistor: digits, multiplier and tolerance.',
    difficulty: 1,
    generate(rng) {
      const five = rng.bool(0.3);
      const n = five ? 5 : 4;
      let R, enc;
      do {
        if (five) {
          const m = rng.pick(K.SERIES.E96);
          R = nice(m * Math.pow(10, rng.int(1, 5)), 3);
        } else {
          const m = rng.pick(U.E.E24);
          R = nice(m * Math.pow(10, rng.int(0, 5)), 2);
        }
        const tolName = five ? rng.pick(['brown', 'brown', 'red', 'green', 'blue']) : rng.pick(['gold', 'gold', 'gold', 'silver', 'brown']);
        enc = K.encode(R, n, tolName);
      } while (enc.error);
      const dcd = K.decode(enc.bands);
      const txt = (r) => K.ohm(r) + ' ±' + dcd.tol + ' %';
      const right = txt(dcd.R);
      const ds = String(dcd.digits);
      const swapped = ds.split('').reverse().join('');
      const cand = [dcd.R * 10, dcd.R / 10, dcd.R * 100, dcd.R / 100];
      if (swapped[0] !== '0' && swapped !== ds) cand.unshift(Number(swapped) * Math.pow(10, dcd.multExp));
      const wrong = [];
      cand.map((r) => txt(nice(r, 6))).forEach((s) => { if (s !== right && wrong.indexOf(s) < 0 && wrong.length < 3) wrong.push(s); });
      const choices = rng.shuffle([right].concat(wrong));
      const mul = K.color(enc.bands[n - 2]);
      const multTxt = mul.mult < 0 ? '× ' + Math.pow(10, mul.mult) : '× ' + dec(Math.pow(10, mul.mult));
      return {
        type: 'mcq',
        q: 'Read this ' + n + '-band resistor from the left (the tolerance band, set apart, is on the right): **' + enc.bands.join(' – ') + '**. What are its value and tolerance?',
        figure: K.resistorSvg(enc.bands, { max: 320 }),
        choices,
        answer: choices.indexOf(right),
        solution: [
          'Digit bands: ' + enc.bands.slice(0, n - 2).join(', ') + ' → **' + ds + '**.',
          'Multiplier band ' + mul.name + ' → ' + multTxt + ', so the value is ' + ds + ' ' + multTxt + ' = **' + K.ohm(dcd.R) + '**.',
          'Tolerance band ' + enc.bands[n - 1] + ' → **±' + dcd.tol + ' %**.',
        ],
      };
    },
  });

  /* 7–9 ─ Ohm’s law (templates) --------------------------------------- */
  EL.exercise({
    id: 'ohms-law-current',
    subcategory: SUB,
    lesson: 'ohms-law',
    title: 'Find the current (I = V/R)',
    description: 'Given the voltage across a resistor and its resistance, find the current.',
    difficulty: 1,
    template: {
      vars: { V: [1.5, 3, 5, 6, 9, 12, 15, 24], R: { eseries: 'E12', min: 100, max: 100000 } },
      derived: { I: 'V/R' },
      q: 'A **{V} V** source is connected across a **{R|fmt:Ω}** resistor. What current flows?',
      answer: 'V/R',
      unit: 'A',
      tolerance: 0.02,
      solution: ['$I = V / R$', 'I = {V} V / {R|fmt:Ω} = **{I|fmt:A}**', 'Shortcut: volts ÷ kilohms gives milliamperes.'],
      hint: 'Divide the voltage by the resistance. You can answer in mA, e.g. `2.5 mA`.',
    },
  });

  EL.exercise({
    id: 'ohms-law-voltage',
    subcategory: SUB,
    lesson: 'ohms-law',
    title: 'Find the voltage (V = I·R)',
    description: 'Given the current through a resistor and its resistance, find the voltage across it.',
    difficulty: 1,
    template: {
      vars: { Im: [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 8, 10], R: { eseries: 'E12', min: 100, max: 4700 } },
      derived: { I: 'Im/1000', V: 'Im/1000*R' },
      q: 'A current of **{Im} mA** flows through a **{R|fmt:Ω}** resistor. What is the voltage across the resistor?',
      answer: 'Im/1000*R',
      unit: 'V',
      tolerance: 0.02,
      solution: ['$V = I \\cdot R$', 'V = {Im} mA × {R|fmt:Ω} = **{V|fmt:V}**', 'Shortcut: milliamperes × kilohms gives volts.'],
      hint: 'Multiply current by resistance (convert mA to A first, or use mA × kΩ = V).',
    },
  });

  EL.exercise({
    id: 'ohms-law-resistance',
    subcategory: SUB,
    lesson: 'ohms-law',
    title: 'Find the resistance (R = V/I)',
    description: 'Given a voltage and the current it drives, find the resistance.',
    difficulty: 1,
    template: {
      vars: { V: [3, 5, 6, 9, 10, 12, 15, 24], Im: [0.5, 1, 2, 2.5, 3, 4, 5, 6, 8, 10, 20, 25] },
      derived: { R: 'V/(Im/1000)' },
      q: 'With **{V} V** across it, a resistor carries **{Im} mA**. What is its resistance?',
      answer: 'V/(Im/1000)',
      unit: 'Ω',
      tolerance: 0.02,
      solution: ['$R = V / I$', 'R = {V} V / {Im} mA = **{R|fmt:Ω}**', 'Shortcut: volts ÷ milliamperes gives kilohms.'],
      hint: 'Divide the voltage by the current. You can answer in kΩ, e.g. `2.2k`.',
    },
  });

  /* 10 ─ power, three forms ------------------------------------------- */
  EL.exercise({
    id: 'power-three-forms',
    subcategory: SUB,
    lesson: 'power-and-energy',
    title: 'Power: P = VI, I²R or V²/R',
    description: 'Pick the right power formula for the two quantities you know.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['VI', 'I2R', 'V2R']);
      if (kind === 'VI') {
        const V = rng.pick([3, 5, 9, 12, 24, 48]);
        const I = rng.pick([0.02, 0.05, 0.1, 0.25, 0.5, 1.5, 2]);
        const P = nice(V * I);
        return {
          type: 'numeric',
          q: 'A device connected to **' + V + ' V** draws **' + U.fmt(I, 'A') + '**. How much power does it take?',
          answer: P, unit: 'W', tolerance: 0.02,
          hint: 'You know V and I.',
          calc: EL.calc.expr`${V}*${I}`,
          solution: ['You know V and I, so use $P = V \\cdot I$.', 'P = ' + V + ' V × ' + U.sig(I, 4) + ' A = **' + U.fmt(P, 'W') + '**'],
        };
      }
      if (kind === 'I2R') {
        let I, R;
        do {
          I = rng.pick([0.01, 0.02, 0.03, 0.05, 0.1, 0.2]);
          R = rng.resistor(10, 2200, 'E12');
        } while (I * I * R > 5 || I * I * R < 0.005); // keep it to sizes a real resistor could take
        const P = nice(I * I * R);
        return {
          type: 'numeric',
          q: 'A current of **' + U.fmt(I, 'A') + '** flows through a **' + K.ohm(R) + '** resistor. How much power does the resistor turn into heat?',
          answer: P, unit: 'W', tolerance: 0.02,
          hint: 'You know I and R — no need to find V first.',
          calc: EL.calc.expr`${I}^2*${R}`,
          solution: ['You know I and R, so use $P = I^{2} R$.', 'P = (' + U.sig(I, 4) + ' A)² × ' + U.sig(R, 4) + ' Ω = **' + U.fmt(P, 'W') + '**', 'Doubling the current would make it four times as much.'],
        };
      }
      let V, R;
      do {
        V = rng.pick([5, 9, 12, 15, 24]);
        R = rng.resistor(47, 10000, 'E12');
      } while ((V * V) / R > 5);
      const P = nice((V * V) / R);
      return {
        type: 'numeric',
        q: 'A **' + K.ohm(R) + '** resistor is connected straight across a **' + V + ' V** supply. What power does it dissipate?',
        answer: P, unit: 'W', tolerance: 0.02,
        hint: 'You know V and R.',
        calc: EL.calc.expr`${V}^2/${R}`,
        solution: ['You know V and R, so use $P = V^{2} / R$.', 'P = (' + V + ' V)² / ' + U.sig(R, 4) + ' Ω = ' + V * V + ' / ' + U.sig(R, 4) + ' = **' + U.fmt(P, 'W') + '**'],
      };
    },
  });

  /* 11 ─ energy and cost in kWh --------------------------------------- */
  EL.exercise({
    id: 'energy-cost-kwh',
    subcategory: SUB,
    lesson: 'power-and-energy',
    title: 'Energy in kilowatt-hours and its cost',
    description: 'Turn power × time into kWh, then into a running cost.',
    difficulty: 2,
    generate(rng) {
      // [name, watts, believable hours of use in a day] — nobody runs a kettle or a hair dryer for eight hours
      const things = [['an LED lamp', 9, [3, 4, 5, 6, 8]], ['a laptop', 60, [2, 3, 4, 5, 6, 8]], ['a television', 120, [1, 2, 3, 4, 5, 6]], ['a desktop computer', 200, [2, 3, 4, 5, 6, 8]],
        ['a fan heater', 1500, [0.5, 1, 2, 3, 4]], ['an electric kettle', 2000, [0.25, 0.5]], ['a hair dryer', 1800, [0.25, 0.5]], ['a games console', 150, [1, 2, 3, 4]]];
      let item, P, opts, hrs, days, kWh;
      do {
        [item, P, opts] = rng.pick(things);
        hrs = rng.pick(opts);
        days = rng.pick([1, 7, 10, 30]);
        kWh = nice((P / 1000) * hrs * days);
      } while (kWh < 1 || kWh >= 1000);
      const price = rng.pick([12, 15, 18, 20, 25, 30]);
      const per = days === 1 ? '' : ' every day for **' + days + ' days**';
      const head = 'Using **' + item + '** rated **' + U.fmt(P, 'W') + '** for **' + hrs + ' h**' + per;
      const keys1 = [{ expr: EL.calc.expr`${P}/1000`, label: 'Power in kW', store: 'A' }]
        .concat(days > 1 ? [{ expr: EL.calc.expr`${hrs}*${days}`, label: 'Total time in hours' }, { expr: 'A*Ans', label: 'Energy in kWh' }] : [{ expr: EL.calc.expr`Ans*${hrs}`, label: 'Energy in kWh' }]);
      const step1 = ['Convert power to kilowatts: ' + P + ' W = ' + U.sig(P / 1000, 4) + ' kW.', 'Total time: ' + hrs + ' h' + (days > 1 ? ' × ' + days + ' = ' + U.sig(hrs * days, 4) + ' h' : '') + '.', 'Energy = ' + U.sig(P / 1000, 4) + ' kW × ' + U.sig(hrs * days, 4) + ' h = **' + U.sig(kWh, 4) + ' kWh**'];
      if (rng.bool()) {
        return {
          type: 'numeric',
          q: head + ' — how much energy is used, in kilowatt-hours? (type the number of kWh)',
          answer: kWh, unit: 'kWh', tolerance: 0.02,
          hint: 'kWh = kilowatts × hours.',
          calc: keys1,
          solution: step1,
        };
      }
      const cost = nice(kWh * price);
      return {
        type: 'numeric',
        q: head + ' — what does the energy cost at **' + price + ' cents per kWh**? (answer in cents)',
        answer: cost, unit: '', tolerance: 0.02,
        hint: 'First find the kWh, then multiply by the price of one kWh.',
        calc: keys1.concat([{ expr: EL.calc.expr`Ans*${price}`, label: 'Cost in cents' }]),
        solution: step1.concat(['Cost = ' + U.sig(kWh, 4) + ' kWh × ' + price + ' cents = **' + U.sig(cost, 4) + ' cents**']),
      };
    },
  });

  /* 12 ─ choose a resistor wattage (mcq) ------------------------------ */
  EL.exercise({
    id: 'resistor-wattage-choice',
    subcategory: SUB,
    lesson: 'power-and-energy',
    title: 'Choose a resistor power rating',
    description: 'Work out the dissipation and pick a rating with a safety margin of about two.',
    difficulty: 2,
    generate(rng) {
      const ratings = [0.125, 0.25, 0.5, 1, 2, 5];
      let V, R, P;
      do {
        V = rng.pick([5, 9, 12, 15, 24]);
        R = rng.resistor(22, 4700, 'E12');
        P = (V * V) / R;
      } while (P < 0.02 || P > 2.4);
      const k = ratings.findIndex((w) => w >= 2 * P);
      const start = Math.max(0, Math.min(ratings.length - 4, k - rng.int(1, 2)));
      const shown = ratings.slice(start, start + 4);
      return {
        type: 'mcq',
        fixedOrder: true,
        q: 'A **' + K.ohm(R) + '** resistor will sit across a **' + V + ' V** supply. Which is the smallest standard power rating that gives a safety margin of at least **2×**?',
        choices: shown.map(K.watts),
        answer: shown.indexOf(ratings[k]),
        hint: 'Find P = V²/R, double it, then round up to a standard rating.',
        solution: ['$P = V^{2} / R$ = ' + V * V + ' / ' + U.sig(R, 4) + ' = **' + U.fmt(P, 'W') + '**.', 'With a 2× margin you need at least ' + U.fmt(2 * P, 'W') + '.', 'The smallest standard rating at or above that is **' + K.watts(ratings[k]) + '**.'],
      };
    },
  });
})();
