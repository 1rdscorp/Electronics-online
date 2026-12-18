/* Practice generators for protection, thermal design, IGBTs and UJTs, and motor drivers (content/analog/power). */
(function () {
  'use strict';
  const X = (...a) => EL.calc.expr(...a);
  const s3 = (v) => String(Number(v.toPrecision(3)));
  const s4 = (v) => String(Number(v.toPrecision(4)));
  const deg = (v) => s3(v) + ' °C';
  const cw = (v) => s3(v) + ' °C/W';
  /** "a 12 V" but "an 8.2 kΩ", "an 18 V": the article that fits how the number is read. */
  const an = (t) => (/^(8|11(?!\d)|18(?!\d))/.test(String(t)) ? 'an ' : 'a ') + t;
  /** Draw until ok() accepts, so every problem has a sensible answer. */
  function draw(make, ok) {
    let p;
    for (let i = 0; i < 100; i++) {
      p = make();
      if (ok(p)) return p;
    }
    return p;
  }
  const CAPS = [10e-9, 15e-9, 22e-9, 33e-9, 47e-9, 68e-9, 100e-9, 150e-9, 220e-9, 330e-9, 470e-9, 680e-9, 1e-6];

  /* ======================================================== protection */
  EL.exercise({
    id: 'inductive-kick-energy', subcategory: 'practical', lesson: 'protection-transients',
    title: 'Energy in an inductive kick',
    description: 'A switched coil stores $\\frac{1}{2}LI^2$: find the energy the protection absorbs at each switch-off, or the average power when it switches repeatedly.',
    difficulty: 1,
    generate(rng, U) {
      const { fmt, ohm } = U;
      const p = draw(() => {
        const L = rng.pick([10e-3, 22e-3, 33e-3, 47e-3, 68e-3, 100e-3, 150e-3, 220e-3, 330e-3, 470e-3]);
        const V = rng.pick([5, 12, 24]);
        const R = rng.resistor(10, 1000, 'E12');
        const I = V / R;
        return { L, V, R, I, E: 0.5 * L * I * I };
      }, (p) => p.I >= 0.01 && p.I <= 1.2 && p.E >= 2e-6 && p.E <= 0.05);
      const askP = rng.bool(0.4);
      const f = rng.pick([1, 2, 5, 10, 20, 50]);
      const coil = 'A coil of ' + fmt(p.L, 'H', { notation: 'engineering' }) + ' with a winding resistance of ' + ohm(p.R) + ' is switched from a ' + p.V + ' V supply by a transistor with a clamp across it. ';
      const steps = [
        'Coil current when on: $I = V/R$ = ' + p.V + ' V / ' + ohm(p.R) + ' = ' + fmt(p.I, 'A') + '.',
        'Stored energy: $E = \\frac{1}{2}LI^2$ = 0.5 × ' + fmt(p.L, 'H') + ' × (' + fmt(p.I, 'A') + ')² = **' + fmt(p.E, 'J') + '**. All of it ends up in the clamp (and the coil’s own resistance) at every switch-off.',
      ];
      if (askP) {
        const P = p.E * f;
        return {
          type: 'numeric', q: coil + 'It switches off ' + f + ' times per second. What average power does the protection have to absorb?',
          answer: P, unit: 'W', tolerance: 0.02,
          calc: [{ expr: X`${p.V}/${p.R}`, label: 'Current', unit: 'A' }, { expr: X`0.5*${p.L}*Ans^2`, label: 'Energy per switch-off', unit: 'J' }, { expr: X`Ans*${f}`, label: 'Average power' }],
          hint: 'Find the current, then the energy $\\frac{1}{2}LI^2$, then multiply by the number of switch-offs per second.',
          solution: steps.concat(['Average power: ' + fmt(p.E, 'J') + ' × ' + f + ' per second = **' + fmt(P, 'W') + '**.']),
        };
      }
      return {
        type: 'numeric', q: coil + 'How much energy does the protection have to absorb each time the coil is switched off?',
        answer: p.E, unit: 'J', tolerance: 0.02,
        calc: [{ expr: X`${p.V}/${p.R}`, label: 'Current', unit: 'A' }, { expr: X`0.5*${p.L}*Ans^2`, label: 'Energy' }],
        hint: 'Find the coil current from Ohm’s law, then use $E = \\frac{1}{2}LI^2$.',
        solution: steps,
      };
    },
  });

  EL.exercise({
    id: 'snubber-capacitor', subcategory: 'practical', lesson: 'protection-transients',
    title: 'Sizing an RC snubber',
    description: 'Find the smallest snubber capacitor (or the largest snubber resistor) that keeps a switch’s voltage rise within its rating when an inductive load is switched off.',
    difficulty: 2,
    generate(rng, U) {
      const { fmt, ohm } = U;
      const p = draw(() => {
        const L = rng.pick([0.47e-3, 1e-3, 2.2e-3, 4.7e-3, 10e-3, 22e-3]);
        const I = rng.pick([0.2, 0.3, 0.5, 0.8, 1, 1.5, 2, 3]);
        const Vs = rng.pick([12, 24, 48]);
        const Vr = rng.pick([40, 60, 100, 150]);
        const dV = Vr - Vs;
        return { L, I, Vs, Vr, dV, C: (L * I * I) / (dV * dV), R: dV / I };
      }, (p) => p.dV >= 15 && p.C >= 5e-9 && p.C <= 50e-6);
      const q0 = 'A switch carries ' + fmt(p.I, 'A') + ' through a ' + fmt(p.L, 'H', { notation: 'engineering' }) + ' inductive load from a ' + p.Vs + ' V supply. The switch is rated ' + p.Vr + ' V, so its voltage may rise at most ' + p.dV + ' V above the supply at turn-off. ';
      const askR = rng.bool(0.3);
      if (askR) {
        return {
          type: 'numeric', q: q0 + 'An RC snubber across the switch must not produce more than that rise by itself the moment the current is diverted into it. What is the largest snubber resistance?',
          answer: p.R, unit: 'Ω', tolerance: 0.02, calc: X`${p.dV}/${p.I}`,
          hint: 'At the first instant the whole load current flows into the snubber, so the resistor alone develops $IR$.',
          solution: ['At turn-off the full ' + fmt(p.I, 'A') + ' flows into the snubber; the capacitor starts empty, so the step is $IR$.', '$R \\le \\Delta V/I$ = ' + p.dV + ' V / ' + fmt(p.I, 'A') + ' = **' + ohm(p.R) + '**.'],
        };
      }
      return {
        type: 'numeric', q: q0 + 'Ignoring the snubber resistor, what is the smallest snubber capacitance that can absorb the stored energy within that rise?',
        answer: p.C, unit: 'F', tolerance: 0.02,
        calc: X`${p.L}*${p.I}^2/${p.dV}^2`,
        hint: 'The energy $\\frac{1}{2}LI^2$ must fit into $\\frac{1}{2}C\\Delta V^2$.',
        solution: [
          'Energy in the inductance: $\\frac{1}{2}LI^2$ = ' + fmt(0.5 * p.L * p.I * p.I, 'J') + '.',
          'Set $\\frac{1}{2}C\\Delta V^2 \\ge \\frac{1}{2}LI^2$: $C \\ge LI^2/\\Delta V^2$ = ' + fmt(p.L, 'H') + ' × (' + fmt(p.I, 'A') + ')² / (' + p.dV + ' V)² = **' + fmt(p.C, 'F', { notation: 'engineering' }) + '**.',
          'Choose the next larger standard value, rated for pulses and for at least the switch voltage.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'input-clamp-resistor', subcategory: 'practical', lesson: 'protection-transients',
    title: 'Series resistor for a clamped input',
    description: 'Size the series resistor that keeps an input’s clamp-diode current within its limit, or find the clamp current a given resistor allows.',
    difficulty: 1,
    generate(rng, U) {
      const { fmt, ohm } = U;
      const Vin = rng.pick([12, 15, 24, 30, 36, 48]);
      const Vdd = rng.pick([3.3, 5]);
      const Vc = Vdd + 0.3;
      const Imax = rng.pick([0.5e-3, 1e-3, 2e-3, 5e-3]);
      const Rmin = (Vin - Vc) / Imax;
      const askI = rng.bool(0.35);
      const intro = 'A signal that can reach ' + Vin + ' V is wired to a ' + Vdd + ' V logic input. Its clamp diode to the supply starts conducting at ' + s3(Vc) + ' V. ';
      if (askI) {
        const R = rng.resistor(Math.max(1000, Rmin * 0.6), Rmin * 4, 'E12');
        const I = (Vin - Vc) / R;
        return {
          type: 'numeric', q: intro + 'With ' + an(ohm(R)) + ' series resistor, how much current flows into the clamp diode when the signal is at ' + Vin + ' V?',
          answer: I, unit: 'A', tolerance: 0.02, calc: X`(${Vin}-${Vc})/${R}`,
          hint: 'The resistor has the input voltage minus the clamp voltage across it.',
          solution: ['Voltage across the resistor: ' + Vin + ' − ' + s3(Vc) + ' = ' + s3(Vin - Vc) + ' V.', 'Clamp current: ' + s3(Vin - Vc) + ' V / ' + ohm(R) + ' = **' + fmt(I, 'A') + '**. That current flows into the ' + Vdd + ' V rail whenever the input is high.'],
        };
      }
      return {
        type: 'numeric', q: intro + 'The datasheet allows ' + fmt(Imax, 'A') + ' through the clamp. What is the smallest series resistance you may use?',
        answer: Rmin, unit: 'Ω', tolerance: 0.02, calc: X`(${Vin}-${Vc})/${Imax}`,
        hint: '$R_S \\ge (V_{in(max)} - V_{clamp})/I_{clamp(max)}$.',
        solution: ['Excess voltage: ' + Vin + ' − ' + s3(Vc) + ' = ' + s3(Vin - Vc) + ' V, which the resistor must drop.', '$R_S \\ge$ ' + s3(Vin - Vc) + ' V / ' + fmt(Imax, 'A') + ' = **' + ohm(Rmin) + '**; round up to the next standard value.'],
      };
    },
  });

  /* ======================================================== thermal design */
  const SINKS = [1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20];
  const TIMS = [['thermal grease', 0.4], ['a silicone pad', 1.2], ['a mica washer with grease', 0.8], ['grease', 0.5]];

  EL.exercise({
    id: 'junction-temperature', subcategory: 'practical', lesson: 'thermal-design',
    title: 'Junction temperature from thermal resistances',
    description: 'Add up the thermal resistances from junction to air and find how hot the junction runs, with or without a heat sink.',
    difficulty: 1,
    generate(rng) {
      const Ta = rng.pick([25, 30, 35, 40, 45, 50]);
      const reg = rng.bool(0.5);
      let P, pText, pStep;
      if (reg) {
        const Vout = rng.pick([3.3, 5, 9, 12]);
        const Vin = Vout + rng.pick([2, 3, 4, 5, 7, 9]);
        const I = rng.pick([0.1, 0.2, 0.25, 0.3, 0.5, 0.8, 1, 1.5]);
        P = (Vin - Vout) * I;
        pText = 'A linear regulator makes ' + Vout + ' V at ' + I + ' A from ' + an(Vin) + ' V input (ignore its own small supply current). ';
        pStep = 'Power: $P = (V_{in} - V_{out})I$ = (' + Vin + ' − ' + Vout + ') × ' + I + ' = ' + s3(P) + ' W.';
      } else {
        P = rng.pick([0.5, 0.8, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15]);
        pText = 'A power transistor dissipates ' + P + ' W. ';
        pStep = 'Power: ' + P + ' W.';
      }
      const noSink = P <= 1.6 && rng.bool(0.6);
      if (noSink) {
        const tja = rng.pick([50, 62.5, 65, 70]);
        const Tj = Ta + P * tja;
        return {
          type: 'numeric', q: pText + 'It is in a TO-220 package with no heat sink, $\\theta_{JA}$ = ' + cw(tja) + ', and the air around it is at ' + deg(Ta) + '. What is its junction temperature?',
          answer: Tj, unit: '°C', tolerance: 0.01,
          calc: reg ? X`${Ta}+(${P})*${tja}` : X`${Ta}+${P}*${tja}`,
          hint: '$T_J = T_A + P\\theta_{JA}$.',
          solution: [pStep, '$T_J = T_A + P\\theta_{JA}$ = ' + Ta + ' + ' + s3(P) + ' × ' + tja + ' = **' + deg(Tj) + '**' + (Tj > 125 ? ' — too hot for most parts: it needs a heat sink.' : '.')],
        };
      }
      const h = draw(() => ({ tjc: rng.pick([0.5, 0.8, 1, 1.5, 2, 2.5, 3, 4, 5]), tim: rng.pick(TIMS), tsa: rng.pick(SINKS) }),
        (h) => Ta + P * (h.tjc + h.tim[1] + h.tsa) < 170);
      const { tjc, tsa } = h;
      const [timName, tcs] = h.tim;
      const sum = tjc + tcs + tsa;
      const Tj = Ta + P * sum;
      return {
        type: 'numeric', q: pText + 'It has $\\theta_{JC}$ = ' + cw(tjc) + ' and is mounted with ' + timName + ' ($\\theta_{CS}$ = ' + cw(tcs) + ') on a heat sink of $\\theta_{SA}$ = ' + cw(tsa) + '. The air is at ' + deg(Ta) + '. What is the junction temperature?',
        answer: Tj, unit: '°C', tolerance: 0.01,
        calc: X`${Ta}+${P}*(${tjc}+${tcs}+${tsa})`,
        hint: 'Add the three thermal resistances, multiply by the power and add the air temperature.',
        solution: [pStep, '$\\theta_{JA}$ = ' + tjc + ' + ' + tcs + ' + ' + tsa + ' = ' + cw(sum) + '.', '$T_J$ = ' + Ta + ' + ' + s3(P) + ' × ' + s3(sum) + ' = **' + deg(Tj) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'heatsink-theta', subcategory: 'practical', lesson: 'thermal-design',
    title: 'Choosing a heat sink',
    description: 'Work back from the allowed junction temperature to the largest heat-sink thermal resistance $\\theta_{SA}$ you can use.',
    difficulty: 2,
    generate(rng) {
      const p = draw(() => {
        const Ta = rng.pick([30, 35, 40, 45, 50, 55]);
        const Tj = rng.pick([100, 110, 115, 120, 125]);
        const tjc = rng.pick([0.5, 1, 1.5, 2, 3, 4, 5]);
        const [timName, tcs] = rng.pick(TIMS);
        const reg = rng.bool(0.5);
        let P, pText, pStep;
        if (reg) {
          const Vout = rng.pick([3.3, 5, 12, 15]);
          const Vin = Vout + rng.pick([3, 4, 5, 7, 10]);
          const I = rng.pick([0.5, 0.75, 1, 1.5, 2]);
          P = (Vin - Vout) * I;
          pText = 'A linear regulator makes ' + Vout + ' V at ' + I + ' A from ' + Vin + ' V (ignore its small supply current). ';
          pStep = '$P = (V_{in} - V_{out})I$ = (' + Vin + ' − ' + Vout + ') × ' + I + ' = ' + s3(P) + ' W.';
        } else {
          P = rng.pick([5, 8, 10, 12, 15, 20, 25, 30, 40]);
          pText = 'A power device dissipates ' + P + ' W. ';
          pStep = 'P = ' + P + ' W.';
        }
        const tsa = (Tj - Ta) / P - tjc - tcs;
        return { Ta, Tj, tjc, timName, tcs, P, pText, pStep, tsa };
      }, (p) => p.tsa >= 0.4 && p.tsa <= 25);
      return {
        type: 'numeric', q: p.pText + 'Its $\\theta_{JC}$ is ' + cw(p.tjc) + ', it is mounted with ' + p.timName + ' ($\\theta_{CS}$ = ' + cw(p.tcs) + '), the air can reach ' + deg(p.Ta) + ' and you want the junction no hotter than ' + deg(p.Tj) + '. What is the largest heat-sink $\\theta_{SA}$ you can use?',
        answer: p.tsa, unit: '°C/W', tolerance: 0.02,
        calc: X`(${p.Tj}-${p.Ta})/${p.P}-${p.tjc}-${p.tcs}`,
        hint: '$\\theta_{SA} \\le (T_J - T_A)/P - \\theta_{JC} - \\theta_{CS}$.',
        solution: [p.pStep, 'Total allowed: (' + p.Tj + ' − ' + p.Ta + ') / ' + s3(p.P) + ' = ' + cw((p.Tj - p.Ta) / p.P) + '.', 'Subtract ' + p.tjc + ' and ' + p.tcs + ': $\\theta_{SA} \\le$ **' + cw(p.tsa) + '**. Choose a heat sink rated below this.'],
      };
    },
  });

  EL.exercise({
    id: 'max-power-ambient', subcategory: 'practical', lesson: 'thermal-design',
    title: 'Allowed power and derating',
    description: 'Find the most power a part may dissipate at a given air or case temperature, from its thermal resistance and maximum junction temperature.',
    difficulty: 1,
    generate(rng) {
      if (rng.bool(0.5)) {
        // free air
        const pkg = rng.pick([['a TO-92 transistor', [150, 160, 200]], ['a SOT-23 transistor on a small pad', [250, 300, 350]], ['a TO-220 regulator without a heat sink', [50, 62.5, 65]], ['a DPAK MOSFET on a small copper area', [50, 60, 80]]]);
        const tja = rng.pick(pkg[1]);
        const Tjm = rng.pick([125, 150]);
        const Ta = rng.pick([25, 35, 40, 50, 60, 70]);
        const P = (Tjm - Ta) / tja;
        return {
          type: 'numeric', q: 'In ' + pkg[0] + ', $\\theta_{JA}$ = ' + cw(tja) + ' and the junction must not exceed ' + deg(Tjm) + '. What is the most power it may dissipate in air at ' + deg(Ta) + '?',
          answer: P, unit: 'W', tolerance: 0.02, calc: X`(${Tjm}-${Ta})/${tja}`,
          hint: '$P_{max} = (T_{J(max)} - T_A)/\\theta_{JA}$.',
          solution: ['Allowed rise: ' + Tjm + ' − ' + Ta + ' = ' + (Tjm - Ta) + ' °C.', '$P_{max}$ = ' + (Tjm - Ta) + ' / ' + tja + ' = **' + s3(P) + ' W** (an absolute limit; design for less).'],
        };
      }
      // derating from the case temperature
      const Prated = rng.pick([25, 40, 50, 60, 75, 100, 125, 150, 200]);
      const Tjm = rng.pick([150, 175]);
      const tjc = (Tjm - 25) / Prated;
      const Tc = rng.pick([50, 60, 70, 75, 80, 90, 100, 110, 120]);
      const P = (Tjm - Tc) / tjc;
      return {
        type: 'numeric', q: 'A transistor is rated ' + Prated + ' W at a case temperature of 25 °C, with $T_{J(max)}$ = ' + deg(Tjm) + '. What is the most it may dissipate when its case is at ' + deg(Tc) + '?',
        answer: P, unit: 'W', tolerance: 0.02,
        calc: [{ expr: X`(${Tjm}-25)/${Prated}`, label: '$\\theta_{JC}$', unit: '°C/W', eng: false }, { expr: X`(${Tjm}-${Tc})/Ans`, label: 'Allowed power' }],
        hint: 'First find $\\theta_{JC}$ from the rating at 25 °C, then $P = (T_{J(max)} - T_C)/\\theta_{JC}$.',
        solution: ['$\\theta_{JC}$ = (' + Tjm + ' − 25) / ' + Prated + ' = ' + cw(tjc) + ' (derating factor ' + s3(1 / tjc) + ' W/°C).', '$P$ = (' + Tjm + ' − ' + Tc + ') / ' + s3(tjc) + ' = **' + s3(P) + ' W**.'],
      };
    },
  });

  /* ======================================================== IGBTs and UJTs */
  EL.exercise({
    id: 'ujt-frequency', subcategory: 'semiconductors', lesson: 'igbt-ujt',
    title: 'Frequency of a UJT relaxation oscillator',
    description: 'Use $T \\approx R_TC_T\\ln(1/(1-\\eta))$ to find the period or frequency of a UJT oscillator, or the timing resistor for a wanted frequency.',
    difficulty: 2,
    generate(rng, U) {
      const { fmt, ohm } = U;
      const p = draw(() => {
        const R = rng.resistor(4700, 470000, 'E12');
        const C = rng.pick(CAPS);
        const eta = rng.int(52, 80) / 100;
        const k = Math.log(1 / (1 - eta));
        const T = R * C * k;
        return { R, C, eta, k, T, f: 1 / T };
      }, (p) => p.f >= 2 && p.f <= 5000);
      const mode = rng.pick(['f', 'f', 'T', 'R']);
      const capF = fmt(p.C, 'F', { notation: 'engineering' });
      if (mode === 'R') {
        const fw = Number(p.f.toPrecision(2));
        const R = 1 / (fw * p.C * p.k);
        return {
          type: 'numeric', q: 'A UJT oscillator with η = ' + p.eta + ' uses $C_T$ = ' + capF + '. What timing resistor $R_T$ gives ' + fmt(fw, 'Hz') + '?',
          answer: R, unit: 'Ω', tolerance: 0.02,
          calc: [{ expr: X`ln(1/(1-${p.eta}))`, label: '$\\ln(1/(1-\\eta))$', eng: false }, { expr: X`1/(${fw}*${p.C}*Ans)`, label: '$R_T$' }],
          hint: 'Rearrange $f = 1/(R_TC_T\\ln(1/(1-\\eta)))$ for $R_T$.',
          solution: ['$\\ln(1/(1 - ' + p.eta + '))$ = ' + s4(p.k) + '.', '$R_T = 1/(f C_T \\ln(1/(1-\\eta)))$ = 1 / (' + fmt(fw, 'Hz') + ' × ' + capF + ' × ' + s4(p.k) + ') = **' + ohm(R) + '**.'],
        };
      }
      const q = 'A UJT relaxation oscillator has $R_T$ = ' + ohm(p.R) + ', $C_T$ = ' + capF + ' and η = ' + p.eta + '. ';
      const steps = ['$\\ln(1/(1 - ' + p.eta + '))$ = ' + s4(p.k) + '.', '$T = R_TC_T \\times$ ' + s4(p.k) + ' = ' + ohm(p.R) + ' × ' + capF + ' × ' + s4(p.k) + ' = ' + fmt(p.T, 's') + '.'];
      if (mode === 'T') {
        return {
          type: 'numeric', q: q + 'Estimate its period.', answer: p.T, unit: 's', tolerance: 0.02,
          calc: X`${p.R}*${p.C}*ln(1/(1-${p.eta}))`,
          hint: '$T \\approx R_TC_T\\ln(1/(1-\\eta))$.',
          solution: steps.slice(0, 1).concat(['$T$ = ' + ohm(p.R) + ' × ' + capF + ' × ' + s4(p.k) + ' = **' + fmt(p.T, 's') + '**.']),
        };
      }
      return {
        type: 'numeric', q: q + 'Estimate its frequency.', answer: p.f, unit: 'Hz', tolerance: 0.02,
        calc: X`1/(${p.R}*${p.C}*ln(1/(1-${p.eta})))`,
        hint: 'Find the period $T \\approx R_TC_T\\ln(1/(1-\\eta))$, then $f = 1/T$.',
        solution: steps.concat(['$f = 1/T$ = **' + fmt(p.f, 'Hz') + '**.']),
      };
    },
  });

  EL.exercise({
    id: 'ujt-peak-voltage', subcategory: 'semiconductors', lesson: 'igbt-ujt',
    title: 'UJT peak voltage and timing-resistor limits',
    description: 'Find a UJT’s peak-point voltage from η and $V_{BB}$, or the largest and smallest timing resistors that let a relaxation oscillator run.',
    difficulty: 2,
    generate(rng, U) {
      const { ohm } = U;
      const eta = rng.int(50, 82) / 100;
      const Vbb = rng.pick([9, 10, 12, 15, 18, 20, 24, 30]);
      const Vd = rng.pick([0.5, 0.6, 0.7]);
      const Vp = eta * Vbb + Vd;
      const mode = rng.pick(['vp', 'vp', 'rmax', 'rmin']);
      if (mode === 'vp') {
        return {
          type: 'numeric', q: 'A UJT has an intrinsic standoff ratio η = ' + eta + ' and runs with $V_{BB}$ = ' + Vbb + ' V. Taking the emitter diode drop as ' + Vd + ' V, at what emitter voltage does it fire?',
          answer: Vp, unit: 'V', tolerance: 0.01, calc: X`${eta}*${Vbb}+${Vd}`,
          hint: '$V_P = \\eta V_{BB} + V_D$.',
          solution: ['$V_P = \\eta V_{BB} + V_D$ = ' + eta + ' × ' + Vbb + ' + ' + Vd + ' = **' + s3(Vp) + ' V**.'],
        };
      }
      if (mode === 'rmax') {
        const Ip = rng.pick([2e-6, 5e-6, 10e-6]);
        const R = (Vbb - Vp) / Ip;
        return {
          type: 'numeric', q: 'A UJT with η = ' + eta + ' runs from $V_{BB}$ = ' + Vbb + ' V (diode drop ' + Vd + ' V). Its peak-point current is ' + U.fmt(Ip, 'A') + '. What is the largest timing resistor $R_T$ that can still fire it?',
          answer: R, unit: 'Ω', tolerance: 0.02,
          calc: [{ expr: X`${eta}*${Vbb}+${Vd}`, label: '$V_P$', unit: 'V' }, { expr: X`(${Vbb}-Ans)/${Ip}`, label: '$R_{T(max)}$' }],
          hint: 'At the peak point $R_T$ must still supply $I_P$ with $V_{BB} - V_P$ across it.',
          solution: ['$V_P$ = ' + eta + ' × ' + Vbb + ' + ' + Vd + ' = ' + s3(Vp) + ' V.', '$R_{T(max)} = (V_{BB} - V_P)/I_P$ = ' + s3(Vbb - Vp) + ' V / ' + U.fmt(Ip, 'A') + ' = **' + ohm(R) + '**.'],
        };
      }
      const Iv = rng.pick([2e-3, 3e-3, 4e-3, 5e-3, 6e-3, 8e-3]);
      const Vv = rng.pick([1.5, 2, 2.5, 3]);
      const R = (Vbb - Vv) / Iv;
      return {
        type: 'numeric', q: 'A UJT oscillator runs from $V_{BB}$ = ' + Vbb + ' V. The UJT’s valley point is $V_V$ = ' + Vv + ' V at $I_V$ = ' + U.fmt(Iv, 'A') + '. What is the smallest timing resistor $R_T$ that lets the UJT switch off after firing?',
        answer: R, unit: 'Ω', tolerance: 0.02, calc: X`(${Vbb}-${Vv})/${Iv}`,
        hint: 'After firing, $R_T$ must supply less than the valley current with $V_{BB} - V_V$ across it.',
        solution: ['If $R_T$ supplies more than $I_V$ at the valley voltage, the UJT stays on (latches).', '$R_{T(min)} = (V_{BB} - V_V)/I_V$ = ' + s3(Vbb - Vv) + ' V / ' + U.fmt(Iv, 'A') + ' = **' + ohm(R) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'igbt-conduction-loss', subcategory: 'semiconductors', lesson: 'igbt-ujt',
    title: 'IGBT and MOSFET conduction loss',
    description: 'Compare the conduction loss of an IGBT ($V_0 + I r$) and a MOSFET ($I^2R_{DS(on)}$), or find the current where their on-voltages are equal.',
    difficulty: 2,
    generate(rng, U) {
      const { fmt } = U;
      const V0 = rng.pick([0.6, 0.7, 0.8, 0.9, 1.0]);
      const r = rng.pick([0.01, 0.015, 0.02, 0.025, 0.03, 0.04]);
      const Rds = rng.pick([0.06, 0.08, 0.1, 0.12, 0.15, 0.2, 0.25]);
      const I = rng.pick([10, 15, 20, 25, 30, 40, 50]);
      const D = rng.pick([0.25, 0.4, 0.5, 0.6, 0.75, 1]);
      const mode = rng.pick(['igbt', 'mos', 'cross']);
      const dText = D === 1 ? 'continuously' : 'for ' + Math.round(D * 100) + ' % of the time';
      if (mode === 'cross') {
        const Ix = V0 / (Rds - r);
        return {
          type: 'numeric', q: 'An IGBT has a knee voltage $V_0$ = ' + V0 + ' V and a slope resistance $r$ = ' + fmt(r, 'Ω') + '. A MOSFET for the same job has $R_{DS(on)}$ = ' + fmt(Rds, 'Ω') + '. Above what current does the IGBT drop less voltage?',
          answer: Ix, unit: 'A', tolerance: 0.02, calc: X`${V0}/(${Rds}-${r})`,
          hint: 'Set $V_0 + I r = I R_{DS(on)}$ and solve for $I$.',
          solution: ['$V_0 + I r = I R_{DS(on)}$ gives $I = V_0/(R_{DS(on)} - r)$.', '$I$ = ' + V0 + ' / (' + Rds + ' − ' + r + ') = **' + fmt(Ix, 'A') + '**. Above this the IGBT wins.'],
        };
      }
      if (mode === 'mos') {
        const P = D * I * I * Rds;
        return {
          type: 'numeric', q: 'A MOSFET with $R_{DS(on)}$ = ' + fmt(Rds, 'Ω') + ' (hot) carries ' + I + ' A ' + dText + '. What is its average conduction loss?',
          answer: P, unit: 'W', tolerance: 0.02, calc: X`${D}*${I}^2*${Rds}`,
          hint: 'Loss while on is $I^2R_{DS(on)}$; multiply by the fraction of time it is on.',
          solution: ['While on: ' + I + '² × ' + Rds + ' = ' + s3(I * I * Rds) + ' W.', 'Average: ' + D + ' × ' + s3(I * I * Rds) + ' = **' + s3(P) + ' W**.'],
        };
      }
      const Vce = V0 + I * r;
      const P = D * I * Vce;
      return {
        type: 'numeric', q: 'An IGBT with $V_0$ = ' + V0 + ' V and $r$ = ' + fmt(r, 'Ω') + ' carries ' + I + ' A ' + dText + '. What is its average conduction loss?',
        answer: P, unit: 'W', tolerance: 0.02, calc: X`${D}*${I}*(${V0}+${I}*${r})`,
        hint: 'On-voltage $V_{CE} = V_0 + I r$; loss while on is $I V_{CE}$; multiply by the duty cycle.',
        solution: ['$V_{CE}$ = ' + V0 + ' + ' + I + ' × ' + r + ' = ' + s3(Vce) + ' V.', 'While on: ' + I + ' × ' + s3(Vce) + ' = ' + s3(I * Vce) + ' W; average over the duty cycle: **' + s3(P) + ' W**.'],
      };
    },
  });

  /* ======================================================== motor drivers */
  EL.exercise({
    id: 'pwm-motor-speed', subcategory: 'magnetism', lesson: 'motor-drivers',
    title: 'PWM and DC motor speed',
    description: 'Average voltage from the duty cycle, the motor’s speed from $V = IR + k\\omega$, and the current ripple at the PWM frequency.',
    difficulty: 2,
    generate(rng, U) {
      const { fmt } = U;
      const Vs = rng.pick([6, 9, 12, 18, 24]);
      const D = rng.pick([0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.9]);
      const mode = rng.pick(['speed', 'speed', 'ripple', 'stall']);
      if (mode === 'stall') {
        const R = rng.pick([0.5, 0.8, 1, 1.2, 1.5, 2, 3, 4, 5]);
        const I = (D * Vs) / R;
        return {
          type: 'numeric', q: 'A motor with a winding resistance of ' + fmt(R, 'Ω') + ' is driven by PWM from ' + Vs + ' V at ' + Math.round(D * 100) + ' % duty. Its shaft is held still. Roughly what average current does it draw?',
          answer: I, unit: 'A', tolerance: 0.02,
          calc: [{ expr: X`${D}*${Vs}`, label: 'Average voltage', unit: 'V' }, { expr: X`Ans/${R}`, label: 'Stall current' }],
          hint: 'Held still there is no back EMF; the average voltage drives current through the resistance.',
          solution: ['Average voltage: ' + D + ' × ' + Vs + ' = ' + s3(D * Vs) + ' V.', 'No back EMF at standstill: $I = V/R$ = ' + s3(D * Vs) + ' / ' + R + ' = **' + fmt(I, 'A') + '**.'],
        };
      }
      if (mode === 'ripple') {
        // keep the ripple to a size a small motor could really carry (the estimate assumes continuous current)
        const { L, f } = draw(() => ({ L: rng.pick([0.5e-3, 1e-3, 2e-3, 3.3e-3, 5e-3]), f: rng.pick([1000, 2000, 5000, 10000, 20000, 25000]) }), (c) => (Vs * D * (1 - D)) / (c.L * c.f) <= 3);
        const dI = (Vs * D * (1 - D)) / (L * f);
        return {
          type: 'numeric', q: 'A motor with ' + fmt(L, 'H', { notation: 'engineering' }) + ' of winding inductance is driven from ' + Vs + ' V by PWM at ' + fmt(f, 'Hz') + ' and ' + Math.round(D * 100) + ' % duty. Estimate the peak-to-peak current ripple.',
          answer: dI, unit: 'A', tolerance: 0.02, calc: X`${Vs}*${D}*(1-${D})/(${L}*${f})`,
          hint: '$\\Delta I \\approx V_S D(1-D)/(L f)$.',
          solution: ['$\\Delta I \\approx V_S D(1-D)/(L f)$ = ' + Vs + ' × ' + D + ' × ' + s3(1 - D) + ' / (' + fmt(L, 'H') + ' × ' + fmt(f, 'Hz') + ') = **' + fmt(dI, 'A') + '**.'],
        };
      }
      const p = draw(() => {
        const R = rng.pick([0.5, 1, 1.5, 2, 2.5, 3]);
        const k = rng.pick([0.01, 0.015, 0.02, 0.025, 0.03, 0.05]);
        const I = rng.pick([0.2, 0.3, 0.5, 0.8, 1, 1.5, 2]);
        const w = (D * Vs - I * R) / k;
        return { R, k, I, w, rpm: (w * 60) / (2 * Math.PI) };
      }, (p) => p.w > 20);
      return {
        type: 'numeric', q: 'A DC motor with $R$ = ' + fmt(p.R, 'Ω') + ' and $k$ = ' + p.k + ' V·s/rad is driven by PWM from ' + Vs + ' V at ' + Math.round(D * 100) + ' % duty, and draws an average of ' + p.I + ' A. Treating it as fed by the average voltage, what is its speed in rpm?',
        answer: p.rpm, unit: 'rpm', tolerance: 0.02,
        calc: [{ expr: X`(${D}*${Vs}-${p.I}*${p.R})/${p.k}`, label: 'Speed in rad/s', unit: 'rad/s', eng: false }, { expr: 'Ans*60/(2*pi)', label: 'Speed in rpm', eng: false }],
        hint: '$V_{avg} = D V_S$, then $\\omega = (V_{avg} - IR)/k$; multiply by $60/(2\\pi)$ for rpm.',
        solution: ['$V_{avg}$ = ' + D + ' × ' + Vs + ' = ' + s3(D * Vs) + ' V.', '$\\omega = (V_{avg} - IR)/k$ = (' + s3(D * Vs) + ' − ' + p.I + ' × ' + p.R + ') / ' + p.k + ' = ' + s3(p.w) + ' rad/s.', 'In rpm: ' + s3(p.w) + ' × 60/(2π) = **' + EL.util.group(Math.round(p.rpm)) + ' rpm**.'],
      };
    },
  });

  EL.exercise({
    id: 'stepper-speed', subcategory: 'magnetism', lesson: 'motor-drivers',
    title: 'Stepper motor steps and speed',
    description: 'Steps per revolution, step rate and shaft speed of a stepper motor in full-step, half-step and microstep modes.',
    difficulty: 1,
    generate(rng) {
      const ang = rng.pick([1.8, 1.8, 0.9, 7.5, 15]);
      const modes = ang >= 7.5 ? [['full-step', 1], ['half-step', 2]] : [['full-step', 1], ['half-step', 2], ['1/8 microstep', 8], ['1/16 microstep', 16]];
      const [mName, div] = rng.pick(modes);
      const step = ang / div;
      const spr = 360 / step;
      const mode = rng.pick(['rate', 'rpm', 'spr']);
      const intro = 'A stepper motor with a ' + ang + '° step angle is driven in ' + mName + ' mode. ';
      if (mode === 'spr') {
        return {
          type: 'numeric', q: intro + 'How many steps (pulses) make one full revolution?',
          answer: spr, unit: '', tolerance: 0.005, calc: X`360/(${ang}/${div})`,
          hint: 'Step angle in this mode = ' + ang + '° / ' + div + '; steps per revolution = 360° / step angle.',
          solution: ['Step angle in ' + mName + ' mode: ' + ang + '° / ' + div + ' = ' + s4(step) + '°.', 'Steps per revolution: 360 / ' + s4(step) + ' = **' + Math.round(spr) + '**.'],
        };
      }
      const rpmList = ang >= 7.5 ? [30, 60, 100, 120, 200] : [30, 60, 90, 120, 150, 200, 300];
      if (mode === 'rate') {
        const rpm = rng.pick(rpmList);
        const fstep = (rpm / 60) * spr;
        return {
          type: 'numeric', q: intro + 'What step rate (pulses per second) turns it at ' + rpm + ' rpm?',
          answer: fstep, unit: 'Hz', tolerance: 0.01, calc: X`${rpm}/60*360/(${ang}/${div})`,
          hint: 'Revolutions per second × steps per revolution.',
          solution: ['Steps per revolution: 360 / (' + ang + '/' + div + ') = ' + Math.round(spr) + '.', rpm + ' rpm = ' + s4(rpm / 60) + ' rev/s, so the step rate is ' + s4(rpm / 60) + ' × ' + Math.round(spr) + ' = **' + EL.util.group(s4(fstep)) + ' steps per second**.'],
        };
      }
      // keep the speed believable for a stepper (a few hundred rpm at most)
      const fstep = rng.pick([100, 200, 250, 400, 500, 800, 1000, 1600, 2000, 3200, 4000, 6400].filter((f) => (f * step) / 6 <= 600));
      const rpm = (fstep * step) / 6;
      return {
        type: 'numeric', q: intro + 'It receives ' + fstep + ' step pulses per second. What is its speed?',
        answer: rpm, unit: 'rpm', tolerance: 0.01, calc: X`${fstep}*(${ang}/${div})/6`,
        hint: '$n = f_{step}\\theta_{step}/6$ rpm, with the step angle of the mode used.',
        solution: ['Step angle in this mode: ' + s4(step) + '°.', '$n = f_{step}\\theta_{step}/6$ = ' + fstep + ' × ' + s4(step) + ' / 6 = **' + s4(rpm) + ' rpm**.'],
      };
    },
  });

  EL.exercise({
    id: 'servo-pulse-width', subcategory: 'magnetism', lesson: 'motor-drivers',
    title: 'RC servo pulse width',
    description: 'Convert between an RC servo’s angle and its control pulse width for a given pulse range.',
    difficulty: 1,
    generate(rng) {
      const [t0, t1, span] = rng.pick([[1, 2, 180], [1, 2, 90], [1, 2, 120], [0.5, 2.5, 180], [0.6, 2.4, 180]]);
      const toAngle = rng.bool(0.4);
      const range = 'A servo moves from 0° at ' + t0 + ' ms to ' + span + '° at ' + t1 + ' ms, with pulses repeated every 20 ms. ';
      if (toAngle) {
        const t = Number((t0 + (rng.int(1, 9) / 10) * (t1 - t0)).toFixed(2));
        const a = ((t - t0) / (t1 - t0)) * span;
        return {
          type: 'numeric', q: range + 'What angle does a ' + t + ' ms pulse give?',
          answer: a, unit: '°', tolerance: 0.01, calc: X`(${t}-${t0})/(${t1}-${t0})*${span}`,
          hint: 'Find how far the pulse is through the range, as a fraction, and multiply by the angle span.',
          solution: ['Fraction of the range: (' + t + ' − ' + t0 + ') / (' + t1 + ' − ' + t0 + ') = ' + s3((t - t0) / (t1 - t0)) + '.', 'Angle: ' + s3((t - t0) / (t1 - t0)) + ' × ' + span + '° = **' + s3(a) + '°**.'],
        };
      }
      const a = rng.pick([10, 15, 20, 30, 45, 60, 75, 90, 120, 135, 150, 160]).valueOf();
      const ang = Math.min(a, span - 5);
      const t = t0 + (ang / span) * (t1 - t0);
      return {
        type: 'numeric', q: range + 'What pulse width sets it to ' + ang + '°?',
        answer: t, unit: 'ms', tolerance: 0.01, calc: X`${t0}+${ang}/${span}*(${t1}-${t0})`,
        hint: 'Pulse = start of the range + (angle / span) × (width of the range).',
        solution: ['Fraction of the span: ' + ang + ' / ' + span + ' = ' + s3(ang / span) + '.', 'Pulse: ' + t0 + ' + ' + s3(ang / span) + ' × ' + s3(t1 - t0) + ' ms = **' + s3(t) + ' ms**.'],
      };
    },
  });
})();
