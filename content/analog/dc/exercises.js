/* Practice generators for DC circuits and op-amps (content/analog/dc). */
(function () {
  const SUPPLIES = [5, 6, 9, 10, 12, 15, 18, 20, 24];
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const par = (a, b) => (a * b) / (a + b);
  const names = (n, p) => Array.from({ length: n }, (_, k) => '$' + p + '_' + (k + 1) + '$');
  /** Distinct E12 resistors. */
  function resistors(rng, n, min, max) {
    const out = [];
    let guard = 0;
    while (out.length < n && guard++ < 200) {
      const r = rng.resistor(min, max, 'E12');
      if (out.indexOf(r) < 0) out.push(r);
    }
    return out;
  }
  const listR = (R, ohm) => R.map((r, k) => '$R_' + (k + 1) + '$ = ' + ohm(r)).join(', ');
  const dec = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
  /** Calculator text for a list of numbers joined by an operator: cj([1000, 2200], '+') -> '1e3+2.2e3'. */
  const cj = (a, op) => a.map((x) => EL.calc.n(x)).join(op);

  /* ------------------------------------------------------------ DC circuits */
  EL.exercise({
    id: 'series-total-resistance', subcategory: 'dc-circuits', lesson: 'series-circuits',
    title: 'Total resistance of a series string',
    description: 'Add two to four series resistors.',
    difficulty: 1,
    generate(rng, { ohm }) {
      const n = rng.int(2, 4);
      const R = resistors(rng, n, 100, 10000);
      const RT = sum(R);
      return {
        type: 'numeric',
        q: 'These resistors are connected in series: ' + listR(R, ohm) + '. What is the total resistance $R_T$?',
        answer: RT, unit: 'Ω', tolerance: 0.01,
        hint: 'In series, resistances simply add.',
        calc: cj(R, '+'),
        solution: ['Series resistances add: $R_T = ' + R.map((r, k) => 'R_' + (k + 1)).join(' + ') + '$.', '$R_T$ = ' + R.map(ohm).join(' + ') + ' = **' + ohm(RT) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'series-total-current', subcategory: 'dc-circuits', lesson: 'series-circuits',
    title: 'Current in a series circuit',
    description: 'Find the total resistance, then the current that flows through every part.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const n = rng.int(2, 3);
      const R = resistors(rng, n, 220, 8200);
      const Vs = rng.pick(SUPPLIES);
      const RT = sum(R), I = Vs / RT;
      return {
        type: 'numeric',
        q: 'A ' + Vs + ' V supply drives ' + listR(R, ohm) + ' in series. What current flows?',
        answer: I, unit: 'A', tolerance: 0.02,
        hint: 'First add the resistances, then use $I = V_S/R_T$.',
        calc: [{ expr: cj(R, '+'), label: '$R_T$', unit: 'Ω' }, { expr: EL.calc.expr`${Vs}/Ans`, label: 'Current' }],
        solution: ['$R_T$ = ' + R.map(ohm).join(' + ') + ' = ' + ohm(RT) + '.', '$I = V_S/R_T$ = ' + Vs + ' V / ' + ohm(RT) + ' = **' + fmt(I, 'A') + '** — the same in every resistor.'],
      };
    },
  });

  EL.exercise({
    id: 'series-voltage-drop', subcategory: 'dc-circuits', lesson: 'series-circuits',
    title: 'Voltage drop on one series resistor',
    description: 'Find the IR drop across one resistor in a series string.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const R = resistors(rng, 3, 100, 10000);
      const Vs = rng.pick(SUPPLIES);
      const k = rng.int(0, 2);
      const RT = sum(R), I = Vs / RT, Vk = I * R[k];
      return {
        type: 'numeric',
        q: 'Three resistors are in series across ' + Vs + ' V: ' + listR(R, ohm) + '. What is the voltage across $R_' + (k + 1) + '$?',
        answer: Vk, unit: 'V', tolerance: 0.02,
        hint: 'Find the current first, or use the divider rule $V_x = V_S R_x/R_T$.',
        calc: [
          { expr: cj(R, '+'), label: '$R_T$', unit: 'Ω' },
          { expr: EL.calc.expr`${Vs}/Ans`, label: 'Current $I$', unit: 'A' },
          { expr: EL.calc.expr`Ans*${R[k]}`, label: '$V_' + (k + 1) + '$' },
        ],
        solution: [
          '$R_T$ = ' + ohm(RT) + ', so $I$ = ' + Vs + ' V / ' + ohm(RT) + ' = ' + fmt(I, 'A') + '.',
          '$V_' + (k + 1) + ' = IR_' + (k + 1) + '$ = ' + fmt(I, 'A') + ' × ' + ohm(R[k]) + ' = **' + fmt(Vk, 'V') + '**.',
          'Shortcut (divider rule): ' + Vs + ' V × ' + ohm(R[k]) + ' / ' + ohm(RT) + ' gives the same.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'parallel-two-resistors', subcategory: 'dc-circuits', lesson: 'parallel-circuits',
    title: 'Two resistors in parallel',
    description: 'Product over sum.',
    difficulty: 1,
    generate(rng, { ohm }) {
      const [R1, R2] = resistors(rng, 2, 100, 100000);
      const RT = par(R1, R2);
      return {
        type: 'numeric',
        q: 'What is the equivalent resistance of ' + ohm(R1) + ' in parallel with ' + ohm(R2) + '?',
        answer: RT, unit: 'Ω', tolerance: 0.02,
        hint: 'For two branches: product over sum. The answer must be below the smaller resistor.',
        calc: EL.calc.expr`${R1}*${R2}/(${R1}+${R2})`,
        solution: ['$R_T = R_1R_2/(R_1 + R_2)$.', '$R_T$ = (' + ohm(R1) + ' × ' + ohm(R2) + ') / (' + ohm(R1) + ' + ' + ohm(R2) + ') = **' + ohm(RT) + '**.', 'Check: ' + ohm(RT) + ' is smaller than ' + ohm(Math.min(R1, R2)) + ' ✓.'],
      };
    },
  });

  EL.exercise({
    id: 'parallel-three-resistors', subcategory: 'dc-circuits', lesson: 'parallel-circuits',
    title: 'Three resistors in parallel',
    description: 'Add the conductances (reciprocals).',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const R = resistors(rng, 3, 100, 47000);
      const G = R.map((r) => 1 / r), GT = sum(G), RT = 1 / GT;
      return {
        type: 'numeric',
        q: 'Find the equivalent resistance of three parallel branches: ' + listR(R, ohm) + '.',
        answer: RT, unit: 'Ω', tolerance: 0.02,
        hint: 'Add $1/R$ for each branch, then take the reciprocal of the total.',
        calc: 'par(' + cj(R, ',') + ')',
        solution: [
          'Conductances: ' + G.map((g) => fmt(g, 'S')).join(' + ') + ' = ' + fmt(GT, 'S') + '.',
          '$R_T = 1/G_T$ = 1 / ' + fmt(GT, 'S') + ' = **' + ohm(RT) + '** (below the smallest branch, ' + ohm(Math.min.apply(null, R)) + ' ✓).',
        ],
      };
    },
  });

  EL.exercise({
    id: 'parallel-branch-current', subcategory: 'dc-circuits', lesson: 'parallel-circuits',
    title: 'Branch and total currents',
    description: 'Every branch has the supply voltage; KCL adds the branch currents.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const n = rng.int(2, 3);
      const R = resistors(rng, n, 220, 22000);
      const Vs = rng.pick(SUPPLIES);
      const I = R.map((r) => Vs / r), IT = sum(I);
      const askTotal = rng.bool(0.5);
      const k = rng.int(0, n - 1);
      if (askTotal) {
        return {
          type: 'numeric',
          q: 'Branches of ' + listR(R, ohm) + ' are connected in parallel across ' + Vs + ' V. What is the **total** current from the supply?',
          answer: IT, unit: 'A', tolerance: 0.02,
          hint: 'Find each branch current with $V_S/R$, then add them (KCL).',
          calc: R.map((r) => EL.calc.expr`${Vs}/${r}`).join('+'),
          solution: ['Each branch has ' + Vs + ' V across it: ' + I.map((x, j) => '$I_' + (j + 1) + '$ = ' + fmt(x, 'A')).join(', ') + '.', 'KCL: $I_T$ = ' + I.map((x) => fmt(x, 'A')).join(' + ') + ' = **' + fmt(IT, 'A') + '**.'],
        };
      }
      return {
        type: 'numeric',
        q: 'Branches of ' + listR(R, ohm) + ' are connected in parallel across ' + Vs + ' V. What current flows through $R_' + (k + 1) + '$?',
        answer: I[k], unit: 'A', tolerance: 0.02,
        hint: 'Each branch has the full supply voltage across it.',
        calc: EL.calc.expr`${Vs}/${R[k]}`,
        solution: ['$I_' + (k + 1) + ' = V_S/R_' + (k + 1) + '$ = ' + Vs + ' V / ' + ohm(R[k]) + ' = **' + fmt(I[k], 'A') + '**. The other branches do not affect it.'],
      };
    },
  });

  EL.exercise({
    id: 'voltage-divider-output', subcategory: 'dc-circuits', lesson: 'voltage-dividers',
    title: 'Voltage-divider output',
    description: 'Unloaded two-resistor divider.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const [R1, R2] = resistors(rng, 2, 1000, 100000);
      const Vin = rng.pick(SUPPLIES);
      const Vout = (Vin * R2) / (R1 + R2);
      return {
        type: 'numeric',
        q: 'A voltage divider has $R_1$ = ' + ohm(R1) + ' (top) and $R_2$ = ' + ohm(R2) + ' (bottom), fed from ' + Vin + ' V. Nothing is connected to the output. What is $V_{out}$ (across $R_2$)?',
        answer: Vout, unit: 'V', tolerance: 0.02,
        hint: '$V_{out} = V_{in} R_2/(R_1 + R_2)$.',
        calc: EL.calc.expr`${Vin}*${R2}/(${R1}+${R2})`,
        solution: ['$V_{out} = V_{in} \\times R_2/(R_1 + R_2)$.', '= ' + Vin + ' V × ' + ohm(R2) + ' / ' + ohm(R1 + R2) + ' = **' + fmt(Vout, 'V') + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'current-divider', subcategory: 'dc-circuits', lesson: 'voltage-dividers',
    title: 'Two-branch current divider',
    description: 'Split a total current between two parallel resistors.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const [R1, R2] = resistors(rng, 2, 100, 47000);
      // a total current that puts a believable voltage (1 V to 24 V) across the pair: tens of milliamps
      // into kilohms would need hundreds of volts
      const Rp = par(R1, R2);
      const nice = [0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60].map((m) => m / 1000);
      const fits = nice.filter((i) => i * Rp >= 1 && i * Rp <= 24);
      const IT = rng.pick(fits.length ? fits : nice.filter((i) => i * Rp <= 24));
      const k = rng.int(1, 2);
      const Ik = k === 1 ? (IT * R2) / (R1 + R2) : (IT * R1) / (R1 + R2);
      const other = k === 1 ? R2 : R1;
      return {
        type: 'numeric',
        q: 'A total current of ' + fmt(IT, 'A') + ' divides between $R_1$ = ' + ohm(R1) + ' and $R_2$ = ' + ohm(R2) + ' in parallel. How much current flows through $R_' + k + '$?',
        answer: Ik, unit: 'A', tolerance: 0.02,
        hint: 'Each branch gets the total times the **other** resistor over the sum.',
        calc: EL.calc.expr`${IT}*${other}/(${R1}+${R2})`,
        solution: [
          '$I_' + k + ' = I_T \\times R_' + (3 - k) + '/(R_1 + R_2)$ — the opposite resistor goes on top.',
          '= ' + fmt(IT, 'A') + ' × ' + ohm(other) + ' / ' + ohm(R1 + R2) + ' = **' + fmt(Ik, 'A') + '**.',
          'The other branch carries ' + fmt(IT - Ik, 'A') + '; together they make ' + fmt(IT, 'A') + ' (KCL) ✓.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'loaded-divider-output', subcategory: 'dc-circuits', lesson: 'voltage-dividers',
    title: 'Loaded voltage divider',
    description: 'A load in parallel with R2 pulls the output down.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const R1 = rng.resistor(1000, 47000, 'E12');
      const R2 = rng.resistor(1000, 47000, 'E12');
      const RL = rng.resistor(Math.max(1000, R2 / 2), R2 * 20, 'E12');
      const Vin = rng.pick(SUPPLIES);
      const Rp = par(R2, RL);
      const Vout = (Vin * Rp) / (R1 + Rp);
      const Vun = (Vin * R2) / (R1 + R2);
      return {
        type: 'numeric',
        q: 'A divider with $R_1$ = ' + ohm(R1) + ' (top) and $R_2$ = ' + ohm(R2) + ' (bottom) is fed from ' + Vin + ' V. A load $R_L$ = ' + ohm(RL) + ' is connected across the output. What is $V_{out}$ now?',
        answer: Vout, unit: 'V', tolerance: 0.02,
        hint: 'The load is in parallel with $R_2$. Combine them first, then use the divider rule.',
        calc: [
          { expr: EL.calc.expr`par(${R2},${RL})`, label: '$R_2 \\parallel R_L$', store: 'A', unit: 'Ω' },
          { expr: EL.calc.expr`${Vin}*A/(${R1}+A)`, label: '$V_{out}$' },
        ],
        solution: [
          '$R_2 \\parallel R_L$ = (' + ohm(R2) + ' × ' + ohm(RL) + ') / (' + ohm(R2) + ' + ' + ohm(RL) + ') = ' + ohm(Rp) + '.',
          '$V_{out}$ = ' + Vin + ' V × ' + ohm(Rp) + ' / (' + ohm(R1) + ' + ' + ohm(Rp) + ') = **' + fmt(Vout, 'V') + '**.',
          'Unloaded it would be ' + fmt(Vun, 'V') + ', so the load pulls it down by ' + U_pct(Vout, Vun) + '.',
        ],
      };
    },
  });
  function U_pct(v, ref) { return (Math.abs((v - ref) / ref) * 100).toFixed(1) + ' %'; }

  EL.exercise({
    id: 'kvl-missing-voltage', subcategory: 'dc-circuits', lesson: 'kirchhoffs-laws',
    title: 'KVL: the missing voltage',
    description: 'Use the loop rule to find one unknown drop.',
    difficulty: 1,
    generate(rng, { fmt }) {
      const two = rng.bool(0.4);
      const V1 = rng.pick([6, 9, 12, 15, 18, 24]);
      const V2 = two ? rng.pick([3, 5, 6, 9]) : 0;
      const total = V1 + V2;
      const n = rng.int(2, 3); // known drops
      const drops = [];
      let left = total;
      for (let k = 0; k < n; k++) {
        const d = dec(rng.range(5, Math.max(6, Math.floor((left * 0.6) * 10)), 1) / 10, 1);
        drops.push(d);
        left = dec(left - d, 1);
      }
      if (left <= 0.2) return this.generate(rng, { fmt });
      const src = two ? 'two sources connected to aid each other, ' + V1 + ' V and ' + V2 + ' V,' : (V1 === 18 ? 'an ' : 'a ') + V1 + ' V source';
      return {
        type: 'numeric',
        q: 'A single loop contains ' + src + ' and ' + (n + 1) + ' resistors. The drops across ' + n + ' of the resistors are ' + drops.map((d) => d + ' V').join(', ') + '. What is the drop across the last resistor?',
        answer: left, unit: 'V', tolerance: 0.01,
        hint: 'KVL: the source voltages equal the sum of all the drops.',
        calc: EL.calc.n(total) + '-' + cj(drops, '-'),
        solution: [
          'KVL: ' + (two ? V1 + ' V + ' + V2 + ' V' : V1 + ' V') + ' = ' + drops.map((d) => d + ' V').join(' + ') + ' + $V_x$.',
          '$V_x$ = ' + total + ' − ' + drops.join(' − ') + ' = **' + fmt(left, 'V') + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'kcl-missing-current', subcategory: 'dc-circuits', lesson: 'kirchhoffs-laws',
    title: 'KCL: the missing current',
    description: 'Currents in = currents out at a node.',
    difficulty: 1,
    generate(rng, { fmt }) {
      const nin = rng.int(1, 3), nout = rng.int(1, 2);
      const ins = Array.from({ length: nin }, () => rng.range(1, 40, 1));
      const outs = Array.from({ length: nout }, () => rng.range(1, 25, 1));
      const x = sum(ins) - sum(outs);
      if (x <= 0) return this.generate(rng, { fmt });
      const mA = (v) => v + ' mA';
      const wires = (a) => (a.length === 1 ? 'one wire carrying ' + mA(a[0]) : ['', '', 'two', 'three'][a.length] + ' wires carrying ' + a.map(mA).join(', ').replace(/, ([^,]*)$/, ' and $1'));
      return {
        type: 'numeric',
        q: 'At a node, current flows **in** through ' + wires(ins) + '. Current flows **out** through ' + wires(outs) + ', and through one more wire. How much current leaves through that last wire?',
        answer: x / 1000, unit: 'A', tolerance: 0.01,
        hint: 'KCL: the total in equals the total out.',
        calc: cj(ins.map((v) => v / 1000), '+') + '-' + cj(outs.map((v) => v / 1000), '-'),
        solution: ['In: ' + ins.join(' + ') + ' = ' + sum(ins) + ' mA. Known out: ' + outs.join(' + ') + ' = ' + sum(outs) + ' mA.', 'Missing current = ' + sum(ins) + ' − ' + sum(outs) + ' = **' + fmt(x / 1000, 'A') + '**.'],
      };
    },
  });

  /* ------------------------------------------------------------ op-amps */
  // Calculator step for an output that stops at a rail: min( ) for the positive rail, max( ) for the negative one.
  const railStep = (rail) => ({
    run: (rail > 0 ? 'min' : 'max') + '(Ans, ' + rail + ')',
    label: 'It cannot pass the ' + (rail > 0 ? '+' : '−') + Math.abs(rail) + ' V rail: the ' + (rail > 0 ? 'smaller' : 'larger') + ' of the two',
  });
  EL.exercise({
    id: 'open-loop-output', subcategory: 'op-amps', lesson: 'op-amp-basics',
    title: 'Open-loop output (or saturation)',
    description: 'Multiply the input difference by the open-loop gain — and remember the rails.',
    difficulty: 1,
    generate(rng, { fmt }) {
      const A = rng.pick([100000, 150000, 200000, 250000, 500000]);
      const Vcc = rng.pick([9, 12, 15]);
      const Vsat = Vcc - 1.5;
      const linear = rng.bool(0.5);
      const sign = rng.bool(0.5) ? 1 : -1;
      let Vd;
      if (linear) {
        const maxUV = Math.floor((Vsat / A) * 1e6 * 0.9);
        Vd = sign * rng.range(2, Math.max(3, maxUV), 1) * 1e-6;
      } else Vd = sign * rng.pick([0.1, 0.2, 0.5, 1, 2, 5]) * 1e-3;
      const ideal = A * Vd;
      const out = Math.max(-Vsat, Math.min(Vsat, ideal));
      const inside = Math.abs(ideal) <= Vsat; // a 0.1 mV input with the lowest gain stays inside the larger rails
      const Atxt = A.toLocaleString('en-US');
      return {
        type: 'numeric',
        q: 'An op-amp with no feedback has $A_{OL}$ = ' + Atxt + ' and runs from ±' + Vcc + ' V, saturating at ±' + Vsat + ' V. The differential input $V_d = V_+ - V_-$ is ' + fmt(Vd, 'V') + '. What is the output voltage?',
        answer: out, unit: 'V', tolerance: 0.02,
        hint: '$V_{out} = A_{OL}V_d$ — but it can never go beyond $\\pm V_{sat}$.',
        // a saturated answer takes a second step: the product, then the rail it cannot pass
        calc: inside ? EL.calc.expr`${A}*${Vd}` : [{ expr: EL.calc.expr`${A}*${Vd}`, label: 'Ideal output $A_{OL}V_d$', unit: 'V' }, railStep(out)],
        solution: inside
          ? ['$V_{out} = A_{OL}V_d$ = ' + Atxt + ' × ' + fmt(Vd, 'V') + ' = **' + fmt(out, 'V') + '**.', 'That is inside ±' + Vsat + ' V, so the op-amp can deliver it.']
          : ['Ideal: ' + Atxt + ' × ' + fmt(Vd, 'V') + ' = ' + fmt(ideal, 'V') + (Math.abs(ideal) > 3 * Vsat ? ' — far beyond the rails.' : ' — beyond the ' + fmt(out, 'V') + ' rail.'), 'The output saturates at **' + fmt(out, 'V') + '** (' + (out > 0 ? '+' : '−') + ' because ' + (out > 0 ? 'V₊ > V₋' : 'V₋ > V₊') + ').'],
      };
    },
  });

  EL.exercise({
    id: 'inverting-amp-output', subcategory: 'op-amps', lesson: 'inverting-noninverting',
    title: 'Inverting amplifier output',
    description: 'Gain −Rf/Ri, with the rails in mind.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const Ri = rng.resistor(1000, 22000, 'E12');
      const Rf = rng.resistor(Ri * 1.2, Ri * 30, 'E12') || Ri * 10;
      const Vcc = rng.pick([12, 15]);
      const Vsat = Vcc - 1.5;
      const G = -Rf / Ri;
      const sgn = rng.bool(0.5) ? 1 : -1;
      let Vin = sgn * rng.range(5, 100, 5) / 100;
      // a clipped case: an input that asks for 1.2 to 1.6 times the output swing, as a round number. With a
      // low gain that would take an input of many volts, so those cases stay linear.
      const big = Number(((Vsat / Math.abs(G)) * rng.pick([1.2, 1.3, 1.4, 1.5, 1.6])).toPrecision(2));
      const clip = rng.bool(0.25) && big <= 5;
      if (clip) Vin = sgn * big;
      else { let g = 0; while (Math.abs(G * Vin) > Vsat * 0.95 && g++ < 30) Vin = dec(Vin / 2, 3); }
      const ideal = G * Vin;
      const out = Math.max(-Vsat, Math.min(Vsat, ideal));
      return {
        type: 'numeric',
        q: 'An inverting amplifier has $R_i$ = ' + ohm(Ri) + ' and $R_f$ = ' + ohm(Rf) + '. It runs from ±' + Vcc + ' V (output saturates at ±' + Vsat + ' V). The input is a steady ' + fmt(Vin, 'V') + '. What is the output voltage?',
        answer: out, unit: 'V', tolerance: 0.02,
        hint: '$A_v = -R_f/R_i$. Watch the sign, and check against the rails.',
        // a clipped answer takes a third step: the rail the output cannot pass
        calc: Math.abs(ideal) > Vsat
          ? [{ expr: EL.calc.expr`-${Rf}/${Ri}`, label: 'Gain $A_v$' }, { expr: EL.calc.expr`Ans*${Vin}`, label: 'Ideal $v_{out}$', unit: 'V' }, railStep(out)]
          : [{ expr: EL.calc.expr`-${Rf}/${Ri}`, label: 'Gain $A_v$' }, { expr: EL.calc.expr`Ans*${Vin}`, label: '$v_{out}$' }],
        solution: [
          '$A_v = -R_f/R_i$ = −' + ohm(Rf) + ' / ' + ohm(Ri) + ' = ' + fmt(G, '').trim() + '.',
          '$v_{out}$ = ' + fmt(G, '').trim() + ' × ' + fmt(Vin, 'V') + ' = ' + fmt(ideal, 'V') + '.',
          Math.abs(ideal) > Vsat ? 'That exceeds the rails, so the output clips at **' + fmt(out, 'V') + '**.' : 'That is inside ±' + Vsat + ' V, so the answer is **' + fmt(out, 'V') + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'noninverting-amp', subcategory: 'op-amps', lesson: 'inverting-noninverting',
    title: 'Non-inverting amplifier: gain and output',
    description: 'Gain 1 + Rf/Ri, in phase.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const Ri = rng.resistor(1000, 47000, 'E12');
      const Rf = rng.resistor(Ri, Ri * 20, 'E12');
      const G = 1 + Rf / Ri;
      if (rng.bool(0.4)) {
        return {
          type: 'numeric',
          q: 'A non-inverting amplifier has $R_f$ = ' + ohm(Rf) + ' and $R_i$ = ' + ohm(Ri) + '. What is its voltage gain?',
          answer: G, tolerance: 0.02,
          hint: '$A_v = 1 + R_f/R_i$.',
          calc: EL.calc.expr`1+${Rf}/${Ri}`,
          solution: ['$A_v = 1 + R_f/R_i$ = 1 + ' + ohm(Rf) + ' / ' + ohm(Ri) + ' = **' + fmt(G, '') + '**.'],
        };
      }
      const Vsat = 13.5;
      let Vin = rng.range(1, 20, 1) / 20;
      let g = 0;
      while (G * Vin > Vsat * 0.95 && g++ < 30) Vin = dec(Vin / 2, 3);
      const out = G * Vin;
      return {
        type: 'numeric',
        q: 'A non-inverting amplifier with $R_f$ = ' + ohm(Rf) + ' and $R_i$ = ' + ohm(Ri) + ' runs from ±15 V. The input is ' + fmt(Vin, 'V') + '. What is the output voltage?',
        answer: out, unit: 'V', tolerance: 0.02,
        hint: 'Find the gain $1 + R_f/R_i$, then multiply. The output has the same sign as the input.',
        calc: [{ expr: EL.calc.expr`1+${Rf}/${Ri}`, label: 'Gain $A_v$' }, { expr: EL.calc.expr`Ans*${Vin}`, label: '$v_{out}$' }],
        solution: ['$A_v$ = 1 + ' + ohm(Rf) + ' / ' + ohm(Ri) + ' = ' + fmt(G, '') + '.', '$v_{out}$ = ' + fmt(G, '') + ' × ' + fmt(Vin, 'V') + ' = **' + fmt(out, 'V') + '** (inside the ±13.5 V swing).'],
      };
    },
  });

  EL.exercise({
    id: 'choose-rf-for-gain', subcategory: 'op-amps', lesson: 'inverting-noninverting',
    title: 'Choose Rf for a required gain',
    description: 'Design step: given Ri and the gain, find the feedback resistor.',
    difficulty: 2,
    generate(rng, { ohm }) {
      const Ri = rng.resistor(1000, 22000, 'E12');
      const inv = rng.bool(0.5);
      const A = rng.pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 33, 47, 50]);
      const Rf = inv ? A * Ri : (A - 1) * Ri;
      return {
        type: 'numeric',
        q: inv
          ? 'You need an **inverting** amplifier with a gain of −' + A + '. The input resistor is $R_i$ = ' + ohm(Ri) + '. What value of $R_f$ is required?'
          : 'You need a **non-inverting** amplifier with a gain of ' + A + '. The resistor from the − input to ground is $R_i$ = ' + ohm(Ri) + '. What value of $R_f$ is required?',
        answer: Rf, unit: 'Ω', tolerance: 0.02,
        hint: inv ? '$|A_v| = R_f/R_i$.' : '$A_v = 1 + R_f/R_i$, so $R_f = (A_v - 1)R_i$.',
        calc: inv ? EL.calc.expr`${A}*${Ri}` : EL.calc.expr`(${A}-1)*${Ri}`,
        solution: inv
          ? ['$|A_v| = R_f/R_i$, so $R_f = |A_v| \\times R_i$.', '$R_f$ = ' + A + ' × ' + ohm(Ri) + ' = **' + ohm(Rf) + '**.']
          : ['$A_v = 1 + R_f/R_i$, so $R_f = (A_v - 1) R_i$.', '$R_f$ = (' + A + ' − 1) × ' + ohm(Ri) + ' = **' + ohm(Rf) + '**.'],
      };
    },
  });
})();
