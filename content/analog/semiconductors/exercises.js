/* Practice generators for Analog → Semiconductor devices. */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  const eng = (v, unit) => U.fmt(v, unit, { notation: 'engineering', digits: 3 });
  const sig = (v, n) => U.sig(v, n || 3);
  // a × 10^e written as a formula
  const sci = (v) => {
    const e = Math.floor(Math.log10(Math.abs(v)) + 1e-9);
    const m = Number((v / 10 ** e).toPrecision(3));
    return '$' + (m === 1 ? '' : m + ' \\times ') + '10^{' + e + '}$';
  };
  // calculator keys: a × 10^e as typed (2e15), and engineering form (4.7e3, 20e-3; plain from 1 to 999)
  const X = EL.calc.expr;
  const sciKey = (v) => {
    const e = Math.floor(Math.log10(Math.abs(v)) + 1e-9);
    return Number((v / 10 ** e).toPrecision(3)) + 'e' + e;
  };
  const en = (v) => {
    if (v < 0) return '(-' + en(-v) + ')';
    if (!(v > 0) || (v >= 1 && v < 1000)) return EL.calc.n(v);
    let e = Math.floor(Math.log10(v) / 3) * 3;
    let m = Number((v / 10 ** e).toPrecision(6));
    if (m >= 1000) { m = Number((m / 1000).toPrecision(6)); e += 3; }
    return m + 'e' + e;
  };

  /* ------------------------------------------------------------ materials */

  EL.exercise({
    id: 'minority-carriers',
    subcategory: 'semiconductors',
    lesson: 'semiconductor-basics',
    title: 'Majority and minority carriers',
    description: 'Use the mass-action law n·p = nᵢ² to find the minority-carrier density in doped silicon.',
    difficulty: 2,
    generate(rng) {
      const nType = rng.bool(0.5);
      const N = rng.pick([1, 2, 4, 5]) * 10 ** rng.int(14, 17);
      const ni = 1e10;
      const minority = (ni * ni) / N;
      const dop = nType ? rng.pick(['phosphorus', 'arsenic', 'antimony']) : rng.pick(['boron', 'gallium', 'indium']);
      return {
        type: 'numeric',
        q: 'Silicon is doped with ' + sci(N) + ' ' + dop + ' atoms per cm³. Taking $n_i = 10^{10}$ per cm³, what is the density of **' + (nType ? 'holes' : 'free electrons') + '** (per cm³)?',
        answer: minority,
        unit: '',
        tolerance: 0.03,
        calc: 'sq(1e10)/' + sciKey(N),
        hint: 'Decide whether the dopant is a donor or an acceptor; the majority density is about equal to the doping. Then use $n \\cdot p = n_i^2$.',
        solution: [
          dop[0].toUpperCase() + dop.slice(1) + ' is ' + (nType ? 'a **donor** (5 valence electrons), so the silicon is N-type: $n \\approx N_D$ = ' : 'an **acceptor** (3 valence electrons), so the silicon is P-type: $p \\approx N_A$ = ') + sci(N) + ' per cm³.',
          'Mass-action law: ' + (nType ? '$p = n_i^2 / n$' : '$n = n_i^2 / p$') + ' = $10^{20}$ / ' + sci(N) + ' = **' + sci(minority) + ' per cm³**.',
          'These ' + (nType ? 'holes' : 'electrons') + ' are the minority carriers — far fewer than in pure silicon.',
        ],
      };
    },
  });

  /* ---------------------------------------------------------------- diodes */

  EL.exercise({
    id: 'diode-series-current',
    subcategory: 'semiconductors',
    lesson: 'pn-junction-diode',
    title: 'Current through a diode and resistor',
    description: 'A forward-biased diode in series with a resistor: subtract the diode drop, then use Ohm’s law.',
    difficulty: 1,
    generate(rng) {
      const ge = rng.bool(0.25);
      const Vk = ge ? 0.3 : 0.7;
      const Vs = rng.pick([3, 5, 6, 9, 12, 15, 24]);
      const R = rng.resistor(220, 10000, 'E12');
      const I = (Vs - Vk) / R;
      return {
        type: 'numeric',
        q: 'A forward-biased **' + (ge ? 'germanium' : 'silicon') + '** diode is in series with a ' + U.ohm(R) + ' resistor across a ' + Vs + ' V supply. Using the constant-drop (2nd) approximation, what current flows?',
        answer: I,
        unit: 'A',
        tolerance: 0.02,
        calc: [{ expr: X`${Vs}-${Vk}`, label: '$V_R$' }, { expr: X`Ans/${en(R)}`, label: '$I$' }],
        hint: 'The diode takes about ' + Vk + ' V; the rest of the supply is across the resistor.',
        solution: [
          'Diode drop: ' + Vk + ' V (' + (ge ? 'germanium' : 'silicon') + ').',
          'Voltage across the resistor: ' + Vs + ' − ' + Vk + ' = ' + sig(Vs - Vk, 3) + ' V.',
          '$I = (V_S - V_K)/R$ = ' + sig(Vs - Vk, 3) + ' V / ' + U.ohm(R) + ' = **' + eng(I, 'A') + '**',
        ],
      };
    },
  });

  EL.exercise({
    id: 'led-resistor',
    subcategory: 'semiconductors',
    lesson: 'pn-junction-diode',
    title: 'LED current-limiting resistor',
    description: 'Find the series resistor that sets an LED’s current.',
    difficulty: 1,
    generate(rng) {
      const led = rng.pick([['red', 1.8], ['red', 2.0], ['yellow', 2.1], ['green', 2.2], ['blue', 3.2], ['white', 3.1]]);
      const Vs = rng.pick(led[1] > 3 ? [5, 9, 12] : [3.3, 5, 9, 12]);
      const If = rng.pick([5, 10, 15, 20]) / 1000;
      const R = (Vs - led[1]) / If;
      return {
        type: 'numeric',
        q: 'A ' + led[0] + ' LED has a forward voltage of ' + led[1] + ' V. It must run at ' + eng(If, 'A') + ' from a ' + Vs + ' V supply. What series resistance is needed (before rounding to a standard value)?',
        answer: R,
        unit: 'Ω',
        tolerance: 0.02,
        calc: [{ expr: X`${Vs}-${led[1]}`, label: '$V_R$' }, { expr: X`Ans/${en(If)}`, label: '$R$' }],
        hint: 'Subtract the LED voltage from the supply, then divide by the current.',
        solution: [
          'Voltage across the resistor: ' + Vs + ' − ' + led[1] + ' = ' + sig(Vs - led[1], 3) + ' V.',
          '$R = (V_S - V_F)/I_F$ = ' + sig(Vs - led[1], 3) + ' V / ' + eng(If, 'A') + ' = **' + U.ohm(R) + '**',
          'Pick the next larger standard value so the current stays at or below the target.',
        ],
      };
    },
  });

  /* ------------------------------------------------------------ rectifiers */

  const CIRC = {
    half: { name: 'half-wave', drops: 1 },
    ct: { name: 'center-tapped full-wave', drops: 1 },
    bridge: { name: 'bridge', drops: 2 },
  };

  EL.exercise({
    id: 'rectifier-peak-dc',
    subcategory: 'semiconductors',
    lesson: 'rectifiers',
    title: 'Rectifier peak and DC output',
    description: 'From a transformer’s rms rating, find the peak output and the average (DC) output of a rectifier.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['half', 'ct', 'bridge']);
      const Vrms = rng.pick([6, 7.5, 9, 12, 15, 18, 20, 24, 30]);
      const Vsec = Vrms * Math.SQRT2;
      const Vin = kind === 'ct' ? Vsec / 2 : Vsec;
      const Vpo = Vin - 0.7 * CIRC[kind].drops;
      const full = kind !== 'half';
      const Vdc = full ? (2 * Vpo) / Math.PI : Vpo / Math.PI;
      return {
        type: 'numeric',
        q: 'A ' + Vrms + ' V (rms) transformer secondary' + (kind === 'ct' ? ' with a center tap' : '') + ' feeds a **' + CIRC[kind].name + '** rectifier with silicon diodes and a resistive load (no filter). What DC (average) voltage does a voltmeter read across the load?',
        answer: Vdc,
        unit: 'V',
        tolerance: 0.03,
        calc: [{ expr: X`${Vrms}*sqrt(2)`, label: '$V_{p(sec)}$' }]
          .concat(kind === 'ct' ? [{ expr: 'Ans/2', label: 'Half the winding' }] : [])
          .concat([{ expr: CIRC[kind].drops === 2 ? 'Ans-1.4' : 'Ans-0.7', label: '$V_{p(out)}$' }, { expr: full ? '2*Ans/pi' : 'Ans/pi', label: '$V_{DC}$' }]),
        hint: 'Convert rms to peak (× √2), subtract the diode drops, then take the average: ' + (full ? '$2V_p/\\pi$' : '$V_p/\\pi$') + '.',
        solution: [
          'Secondary peak: ' + Vrms + ' × 1.414 = ' + sig(Vsec, 4) + ' V' + (kind === 'ct' ? '; each half of the winding gives ' + sig(Vin, 4) + ' V.' : '.'),
          'Peak output: ' + sig(Vin, 4) + ' − ' + (CIRC[kind].drops === 2 ? '1.4 (two diodes)' : '0.7') + ' = ' + sig(Vpo, 4) + ' V.',
          (full ? '$V_{DC} = 2V_{p(out)}/\\pi$' : '$V_{DC} = V_{p(out)}/\\pi$') + ' = **' + sig(Vdc, 3) + ' V**',
        ],
      };
    },
  });

  EL.exercise({
    id: 'ripple-voltage',
    subcategory: 'semiconductors',
    lesson: 'rectifiers',
    title: 'Ripple of a capacitor filter',
    description: 'Estimate peak-to-peak ripple with Vr ≈ I / (f_r C).',
    difficulty: 2,
    generate(rng) {
      const full = rng.bool(0.7);
      const f = 60; // US line frequency
      const C = rng.pick([470, 1000, 2200, 3300, 4700]) * 1e-6;
      const fr = full ? 2 * f : f;
      // only loads this capacitor can reasonably smooth: the formula assumes a ripple of a volt or two
      // at most (it used to offer 500 mA on 470 µF, a "ripple" of 21 V)
      const I = rng.pick([20, 30, 50, 80, 100, 150, 200, 250, 300, 500].filter((mA) => mA / 1000 / (fr * C) <= 2.5)) / 1000;
      const Vr = I / (fr * C);
      return {
        type: 'numeric',
        q: 'A **' + (full ? 'full-wave' : 'half-wave') + '** rectifier on the ' + f + ' Hz AC line has a ' + eng(C, 'F') + ' filter capacitor and supplies ' + eng(I, 'A') + ' to its load. Estimate the peak-to-peak ripple voltage.',
        answer: Vr,
        unit: 'V',
        tolerance: 0.03,
        calc: X`${en(I)}/(${fr}*${en(C)})`,
        hint: 'The ripple frequency is ' + (full ? 'twice' : 'equal to') + ' the line frequency.',
        solution: [
          'Ripple frequency: $f_r$ = ' + (full ? '2 × ' + f + ' = ' : '') + fr + ' Hz.',
          '$V_{r(pp)} \\approx I_L/(f_r C)$ = ' + eng(I, 'A') + ' / (' + fr + ' Hz × ' + eng(C, 'F') + ') = **' + eng(Vr, 'V') + '**',
          'The estimate holds while the ripple is a small part of the DC output. A result of many volts would mean the capacitor is too small for that load.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'rectifier-piv',
    subcategory: 'semiconductors',
    lesson: 'rectifiers',
    title: 'Peak inverse voltage',
    description: 'Find the reverse voltage each diode must withstand in a rectifier.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['half', 'ct', 'bridge']);
      const Vrms = rng.pick([6, 9, 12, 15, 18, 20, 24, 30]);
      const Vsec = Vrms * Math.SQRT2;
      let piv;
      let steps;
      const peak = { expr: X`${Vrms}*sqrt(2)`, label: '$V_{p(sec)}$' };
      const calc = kind === 'half' ? [peak]
        : kind === 'ct' ? [peak, { expr: 'Ans/2-0.7', label: '$V_{p(out)}$' }, { expr: '2*Ans+0.7', label: 'PIV' }]
        : [peak, { expr: 'Ans-1.4', label: '$V_{p(out)}$' }, { expr: 'Ans+0.7', label: 'PIV' }];
      if (kind === 'half') {
        piv = Vsec;
        steps = ['With no filter, the blocking diode sees the whole secondary on the negative peak.', 'PIV = $V_{p(sec)}$ = **' + sig(piv, 3) + ' V**'];
      } else if (kind === 'ct') {
        const Vpo = Vsec / 2 - 0.7;
        piv = 2 * Vpo + 0.7;
        steps = ['Each half of the winding gives ' + sig(Vsec / 2, 4) + ' V peak, so $V_{p(out)}$ = ' + sig(Vpo, 4) + ' V.', 'The blocking diode has the other half-winding on one side and the output on the other: PIV = $2V_{p(out)} + 0.7$ = **' + sig(piv, 3) + ' V** (≈ the whole secondary peak).'];
      } else {
        const Vpo = Vsec - 1.4;
        piv = Vpo + 0.7;
        steps = ['$V_{p(out)}$ = ' + sig(Vsec, 4) + ' − 1.4 = ' + sig(Vpo, 4) + ' V.', 'Each blocking diode sees the output plus one diode drop: PIV = $V_{p(out)} + 0.7$ = **' + sig(piv, 3) + ' V**.'];
      }
      return {
        type: 'numeric',
        q: 'A ' + Vrms + ' V (rms) secondary' + (kind === 'ct' ? ' (center-tapped; the rating is for the whole winding)' : '') + ' feeds a **' + CIRC[kind].name + '** rectifier with silicon diodes and a resistive load (no filter capacitor). What peak inverse voltage must each diode withstand?',
        answer: piv,
        unit: 'V',
        tolerance: 0.03,
        calc,
        hint: 'Find the secondary peak first (× √2). Then think about what is on each side of a diode while it is blocking.',
        solution: ['Secondary peak: ' + Vrms + ' × 1.414 = ' + sig(Vsec, 4) + ' V.'].concat(steps),
      };
    },
  });

  /* ------------------------------------------------------------------ BJTs */

  EL.exercise({
    id: 'bjt-ic-from-beta',
    subcategory: 'semiconductors',
    lesson: 'bjt',
    title: 'Collector current from β',
    description: 'In the active region, I_C = β I_B.',
    difficulty: 1,
    template: {
      vars: { beta: [50, 75, 80, 100, 120, 150, 180, 200, 250, 300], IBu: { min: 5, max: 80, step: 5 } },
      derived: { IB: 'IBu/1000000', IC: 'beta*IBu/1000000' },
      q: 'A transistor in the active region has β = {beta} and a base current of {IB|fmt:A}. What is its collector current?',
      answer: 'beta*IBu/1000000', unit: 'A', tolerance: 0.02,
      solution: ['$I_C = \\beta I_B$', '$I_C$ = {beta} × {IB|fmt:A} = **{IC|fmt:A}**'],
      hint: 'Multiply the base current by the current gain.',
    },
  });

  EL.exercise({
    id: 'bjt-ie-sum',
    subcategory: 'semiconductors',
    lesson: 'bjt',
    title: 'The three transistor currents',
    description: 'Use I_E = I_B + I_C to find the missing current.',
    difficulty: 1,
    generate(rng) {
      const IB = rng.pick([10, 15, 20, 25, 30, 40, 50, 60, 80, 100]) * 1e-6;
      const beta = rng.pick([80, 100, 120, 150, 200, 250]);
      const IC = beta * IB;
      const IE = IB + IC;
      const findIE = rng.bool(0.5);
      if (findIE) {
        return {
          type: 'numeric',
          q: 'A BJT has a base current of ' + eng(IB, 'A') + ' and a collector current of ' + eng(IC, 'A') + '. What is the emitter current?',
          answer: IE,
          unit: 'A',
          tolerance: 0.01,
          calc: X`${en(IB)}+${en(IC)}`,
          hint: 'All the current entering the transistor leaves by the emitter.',
          solution: ['$I_E = I_B + I_C$', '$I_E$ = ' + eng(IB, 'A') + ' + ' + eng(IC, 'A') + ' = **' + eng(IE, 'A') + '**'],
        };
      }
      return {
        type: 'numeric',
        q: 'A BJT has an emitter current of ' + U.fmt(IE, 'A', { notation: 'engineering', digits: 4 }) + ' and a base current of ' + eng(IB, 'A') + '. What is the collector current?',
        answer: IC,
        unit: 'A',
        tolerance: 0.01,
        calc: X`${en(IE)}-${en(IB)}`,
        hint: 'Rearrange $I_E = I_B + I_C$.',
        solution: ['$I_C = I_E - I_B$', '$I_C$ = ' + U.fmt(IE, 'A', { notation: 'engineering', digits: 4 }) + ' − ' + eng(IB, 'A') + ' = **' + eng(IC, 'A') + '** (β = ' + beta + ')'],
      };
    },
  });

  EL.exercise({
    id: 'alpha-beta',
    subcategory: 'semiconductors',
    lesson: 'bjt',
    title: 'Converting between α and β',
    description: 'α = β/(β+1) and β = α/(1−α).',
    difficulty: 2,
    generate(rng) {
      if (rng.bool(0.5)) {
        const beta = rng.pick([49, 50, 75, 99, 100, 120, 150, 199, 200, 250]);
        const alpha = beta / (beta + 1);
        return {
          type: 'numeric',
          q: 'A transistor has a DC current gain β = ' + beta + '. What is its α?',
          answer: alpha,
          unit: '',
          tolerance: 0.0005,
          calc: X`${beta}/(${beta}+1)`,
          hint: '$\\alpha = \\beta/(\\beta + 1)$ — the answer is just below 1. Give four or more significant figures.',
          solution: ['$\\alpha = \\beta/(\\beta + 1)$ = ' + beta + '/' + (beta + 1) + ' = **' + alpha.toFixed(4) + '**'],
        };
      }
      const alpha = rng.pick([0.95, 0.96, 0.975, 0.98, 0.985, 0.99, 0.992, 0.995]);
      const beta = alpha / (1 - alpha);
      return {
        type: 'numeric',
        q: 'A transistor has α = ' + alpha + '. What is its β?',
        answer: beta,
        unit: '',
        tolerance: 0.01,
        calc: X`${alpha}/(1-${alpha})`,
        hint: '$\\beta = \\alpha/(1 - \\alpha)$.',
        solution: ['$\\beta = \\alpha/(1 - \\alpha)$ = ' + alpha + '/' + sig(1 - alpha, 3) + ' = **' + sig(beta, 4) + '**'],
      };
    },
  });

  /* --------------------------------------------------------------- MOSFETs */

  EL.exercise({
    id: 'mosfet-region',
    subcategory: 'semiconductors',
    lesson: 'mosfet',
    title: 'Which region is the MOSFET in?',
    description: 'Compare V_GS with V_T, then V_DS with V_GS − V_T.',
    difficulty: 2,
    generate(rng) {
      const VT = rng.pick([1, 1.5, 2, 2.5, 3]);
      const want = rng.pick(['cutoff', 'ohmic', 'sat', 'ohmic', 'sat']);
      let VGS;
      let VDS;
      if (want === 'cutoff') {
        VGS = Math.max(0, VT - rng.pick([0.5, 1, 1.5]));
        VDS = rng.pick([1, 3, 5, 8, 10]);
      } else {
        VGS = VT + rng.pick([1, 1.5, 2, 3, 4, 5]);
        const ov = VGS - VT;
        VDS = want === 'ohmic' ? Number((ov * rng.pick([0.2, 0.3, 0.5, 0.7])).toFixed(1)) : Number((ov + rng.pick([0.5, 1, 2, 4])).toFixed(1));
        if (want === 'ohmic' && VDS <= 0) VDS = 0.1;
      }
      const ov = VGS - VT;
      const region = VGS <= VT ? 0 : VDS < ov ? 1 : 2;
      const sol = VGS <= VT
        ? ['$V_{GS}$ = ' + VGS + ' V is not above $V_T$ = ' + VT + ' V, so there is no channel: **cutoff**, $I_D \\approx 0$.']
        : ['$V_{GS}$ = ' + VGS + ' V > $V_T$ = ' + VT + ' V, so a channel exists.', 'Pinch-off at $V_{DS} = V_{GS} - V_T$ = ' + sig(ov, 3) + ' V.',
          region === 1 ? '$V_{DS}$ = ' + VDS + ' V is below that, so the channel is not pinched off: **ohmic (triode) region**.' : '$V_{DS}$ = ' + VDS + ' V is at or above that, so the channel is pinched off: **saturation region**.'];
      return {
        type: 'mcq',
        q: 'An n-channel enhancement MOSFET has $V_T$ = ' + VT + ' V. It operates at $V_{GS}$ = ' + VGS + ' V and $V_{DS}$ = ' + VDS + ' V. Which region is it in?',
        choices: ['Cutoff', 'Ohmic (triode)', 'Saturation'],
        answer: region,
        fixedOrder: true,
        hint: 'First check for a channel ($V_{GS} > V_T$?), then compare $V_{DS}$ with $V_{GS} - V_T$.',
        explain: sol.join(' '),
        solution: sol,
      };
    },
  });

  EL.exercise({
    id: 'mosfet-square-law',
    subcategory: 'semiconductors',
    lesson: 'mosfet',
    title: 'MOSFET drain current (square law)',
    description: 'In saturation, I_D = k (V_GS − V_T)².',
    difficulty: 2,
    generate(rng) {
      const k = rng.pick([0.1, 0.2, 0.25, 0.4, 0.5, 1, 2]) * 1e-3;
      const VT = rng.pick([0.8, 1, 1.5, 2, 2.5]);
      const ov = rng.pick([0.5, 1, 1.5, 2, 2.5, 3, 4]);
      const VGS = Number((VT + ov).toFixed(2));
      const ID = k * ov * ov;
      const VDS = Number((ov + rng.pick([1, 2, 3, 5])).toFixed(1));
      return {
        type: 'numeric',
        q: 'An n-channel MOSFET has $k$ = ' + sig(k * 1000, 3) + ' mA/V² and $V_T$ = ' + VT + ' V. With $V_{GS}$ = ' + VGS + ' V and $V_{DS}$ = ' + VDS + ' V, what is the drain current?',
        answer: ID,
        unit: 'A',
        tolerance: 0.02,
        calc: [{ expr: X`${VGS}-${VT}`, label: 'Overdrive $V_{GS} - V_T$', eng: false }, { expr: sig(k * 1000, 3) + 'e-3*Ans^2', label: '$I_D$' }],
        hint: 'Check the region first: is $V_{DS} \\ge V_{GS} - V_T$? Then use the square law.',
        solution: [
          'Overdrive: $V_{GS} - V_T$ = ' + VGS + ' − ' + VT + ' = ' + sig(ov, 3) + ' V. $V_{DS}$ = ' + VDS + ' V is larger, so the MOSFET is in **saturation**.',
          '$I_D = k(V_{GS} - V_T)^2$ = ' + sig(k * 1000, 3) + ' mA/V² × (' + sig(ov, 3) + ' V)² = **' + eng(ID, 'A') + '**',
        ],
      };
    },
  });

})();
