/* Conductors, sources and meters — practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const K = EL.b2Kit;
  const sig = (v, n) => U.sig(v, n || 3);
  const fmt = (v, unit, d) => U.fmt(v, unit, { digits: d || 3, notation: 'engineering' });
  const num = (v, n) => Number(Number(v).toPrecision(n || 3));
  // "a" or "an" before a number: an 8 m cable, an 800 mAh battery, an 18 Ω load
  const art = (v) => (/^(8|11(\D|$)|18(\D|$))/.test(String(v)) ? 'an' : 'a');

  // Copper wire data, rounded the way a table would print it.
  const AWG = [10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30].map((n) => {
    const w = K.awg(n);
    return { n, d: num(w.d, 3), rpk: num(w.rpm * 1000, 3) }; // diameter (mm), Ω per km
  });
  const RATING = { 10: 30, 12: 20, 14: 15, 16: 10, 18: 7, 20: 5, 22: 3, 24: 2, 26: 1.3, 28: 0.8, 30: 0.5 };

  /* ===================================================== conductors-and-insulators */

  EL.exercise({
    id: 'awg-wire-resistance',
    subcategory: 'basics',
    lesson: 'conductors-and-insulators',
    title: 'Resistance of a length of copper wire',
    description: 'Use the AWG table (or the wire diameter) to find the resistance of a copper wire.',
    difficulty: 1,
    generate(rng) {
      const w = rng.pick(AWG);
      const L = rng.pick([0.5, 1.5, 2, 3, 5, 8, 12, 15, 20, 25, 40, 50, 75, 100]);
      if (rng.bool(0.6)) {
        const R = (w.rpk * L) / 1000;
        return {
          type: 'numeric',
          q: 'A copper wire of **' + w.n + ' AWG** has a resistance of **' + w.rpk + ' Ω per km**. What is the resistance of ' + art(L) + ' **' + L + ' m** length?',
          answer: R,
          unit: 'Ω',
          tolerance: 0.02,
          hint: 'Convert the length to kilometers, or the resistance to ohms per meter.',
          calc: [{ expr: EL.calc.expr`${L}/1000`, label: 'Length in km' }, { expr: EL.calc.expr`${w.rpk}*Ans`, label: 'Resistance' }],
          solution: [
            sig(L) + ' m = ' + sig(L / 1000, 4) + ' km.',
            '$R$ = ' + w.rpk + ' Ω/km × ' + sig(L / 1000, 4) + ' km = **' + fmt(R, 'Ω') + '**.',
          ],
        };
      }
      const A = (Math.PI / 4) * w.d * w.d; // mm²
      const R = (K.RHO_CU * L) / (A * 1e-6);
      return {
        type: 'numeric',
        q: 'A copper wire (ρ = 1.72 × 10⁻⁸ Ω·m) has a diameter of **' + w.d + ' mm** (' + w.n + ' AWG). Find the resistance of **' + L + ' m** of it.',
        answer: R,
        unit: 'Ω',
        tolerance: 0.02,
        hint: 'Area $A = \\pi d^2/4$; convert mm² to m² by multiplying by $10^{-6}$; then $R = \\rho L / A$.',
        calc: [{ expr: EL.calc.expr`pi*${w.d}^2/4`, label: 'Area in mm²' }, { expr: EL.calc.expr`1.72e-8*${L}/(Ans*1e-6)`, label: 'Resistance' }],
        solution: [
          '$A = \\pi d^2 / 4 = \\pi \\times ' + w.d + '^2 / 4$ = ' + sig(A, 3) + ' mm² = ' + sig(A, 3) + ' × 10⁻⁶ m².',
          '$R = \\rho L / A$ = (1.72 × 10⁻⁸ × ' + L + ') / (' + sig(A, 3) + ' × 10⁻⁶) = **' + fmt(R, 'Ω') + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'cable-voltage-drop',
    subcategory: 'basics',
    lesson: 'conductors-and-insulators',
    title: 'Voltage drop along a cable',
    description: 'A load at the end of a two-wire copper cable: find the voltage lost in the cable.',
    difficulty: 2,
    generate(rng) {
      const Vs = rng.pick([12, 12, 24, 48]);
      let w;
      let I;
      let L;
      let Rl;
      // Current within the wire's rating, and a loss of at most an eighth of the supply:
      // a load that lost more than that in its cable would not be drawing its rated current.
      do {
        w = rng.pick(AWG.filter((a) => a.n <= 22));
        I = rng.pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15]);
        L = rng.pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20]);
        Rl = (w.rpk * 2 * L) / 1000;
      } while (I > RATING[w.n] || I < RATING[w.n] / 6 || I * Rl > Vs / 8);
      const drop = I * Rl;
      const pct = (drop / Vs) * 100;
      const loads = { 12: ['LED light bar', 'water pump', 'fridge in a camper van', 'cooling fan'], 24: ['truck lamp', 'solenoid valve', 'small motor'], 48: ['PoE switch', 'e-bike controller', 'telecom shelf'] };
      return {
        type: 'numeric',
        q: 'A ' + Vs + ' V ' + rng.pick(loads[Vs]) + ' drawing **' + I + ' A** sits at the end of ' + art(L) + ' **' + L + ' m** two-wire cable of **' + w.n + ' AWG** copper (' + w.rpk + ' Ω per km). How many volts are lost in the cable?',
        answer: drop,
        unit: 'V',
        tolerance: 0.02,
        hint: 'The current flows out along one wire and back along the other: the loop is twice the cable length.',
        calc: [
          { expr: EL.calc.expr`2*${L}/1000`, label: 'Loop length in km' },
          { expr: EL.calc.expr`${w.rpk}*Ans`, label: 'Loop resistance', unit: 'Ω' },
          { expr: EL.calc.expr`${I}*Ans`, label: 'Voltage lost' },
        ],
        solution: [
          'Loop length = 2 × ' + L + ' m = ' + 2 * L + ' m = ' + sig((2 * L) / 1000, 3) + ' km.',
          'Loop resistance = ' + w.rpk + ' Ω/km × ' + sig((2 * L) / 1000, 3) + ' km = ' + fmt(Rl, 'Ω') + '.',
          'Drop = $I R$ = ' + I + ' A × ' + fmt(Rl, 'Ω') + ' = **' + fmt(drop, 'V') + '** (' + sig(pct, 2) + ' % of ' + Vs + ' V' + (pct > 5 ? ' — more than the usual 3 to 5 % limit, so a thicker wire would be wise' : '') + ').',
        ],
      };
    },
  });

  EL.exercise({
    id: 'fuse-rating-choice',
    subcategory: 'basics',
    lesson: 'conductors-and-insulators',
    title: 'Choose the right fuse',
    description: 'Pick the fuse rating and type that protect both the load and its wiring.',
    difficulty: 2,
    generate(rng) {
      const STD = [1, 2, 3, 4, 5, 7.5, 10, 15, 20, 25, 30];
      const gauges = [10, 12, 14, 16, 18, 20];
      let n;
      let Irun;
      let pick;
      do {
        n = rng.pick(gauges);
        Irun = rng.pick([0.8, 1.2, 1.5, 2, 2.4, 3, 3.5, 4, 5, 6, 8, 10, 12, 15, 18, 22]);
        pick = STD.find((f) => f >= Irun * 1.25 - 1e-9);
      } while (!pick || pick > RATING[n] || pick === STD[0]);
      const surge = rng.bool(0.5);
      const kind = surge ? 'time-delay' : 'fast-acting';
      const other = surge ? 'fast-acting' : 'time-delay';
      const right = pick + ' A ' + kind;
      const bigger = STD.find((f) => f > RATING[n]) || 40;
      const smaller = STD.filter((f) => f < Irun * 1.25 - 1e-9).pop() || 0.5;
      const cands = [pick + ' A ' + other, bigger + ' A ' + kind, smaller + ' A ' + kind].filter((c, i, a) => c !== right && a.indexOf(c) === i);
      const choices = rng.shuffle([right].concat(cands));
      const loads = surge ? ['a DC motor that draws a large current for a moment when it starts', 'a pump motor with a big start-up surge', 'a power supply whose input capacitors draw a surge at switch-on'] : ['an electronic controller with no start-up surge', 'a string of LED lamps with no surge', 'a measuring instrument with no start-up surge'];
      return {
        type: 'mcq',
        q: 'A 12 V circuit feeds ' + rng.pick(loads) + '. It draws **' + Irun + ' A** running and is wired with **' + n + ' AWG** wire, rated about **' + RATING[n] + ' A** here. Which fuse should protect it?',
        choices,
        answer: choices.indexOf(right),
        hint: 'About 125 % of the running current, no more than the wire’s rating, and the right speed for the load.',
        solution: [
          '125 % of ' + Irun + ' A = ' + sig(Irun * 1.25, 3) + ' A, so the smallest suitable standard rating is **' + pick + ' A**' + (smaller < Irun ? ' (' + smaller + ' A is below the running current and would blow in normal use)' : ' (' + smaller + ' A leaves too little margin: a fuse run that close to its rating ages and blows for no reason)') + '.',
          'It must not exceed the wire’s ' + RATING[n] + ' A rating: ' + bigger + ' A would let the wire overheat before the fuse opens.',
          surge ? 'The start-up surge would soon blow a fast fuse, so choose **time-delay**.' : 'With no surge to ride through, a **fast-acting** fuse gives the quickest protection.',
          'Answer: **' + right + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'insulation-breakdown',
    subcategory: 'basics',
    lesson: 'conductors-and-insulators',
    title: 'Insulation and dielectric strength',
    description: 'Breakdown voltage of a layer of insulation, or the thickness needed for a voltage.',
    difficulty: 1,
    generate(rng) {
      const mats = [['dry air', 3], ['PVC', 20], ['PVC', 30], ['rubber', 18], ['polyethylene', 40], ['PTFE (Teflon)', 60], ['transformer oil', 12], ['mica', 120]];
      const [mat, E] = rng.pick(mats);
      if (rng.bool(0.5)) {
        const t = mat === 'dry air' ? rng.pick([0.5, 1, 2, 3, 5, 10]) : rng.pick([0.05, 0.1, 0.2, 0.25, 0.4, 0.5, 0.8, 1, 1.5]);
        const V = E * 1000 * t;
        return {
          type: 'numeric',
          q: 'Roughly what voltage would break down a **' + t + ' mm** layer of **' + mat + '**, whose dielectric strength is about **' + E + ' kV/mm**?',
          answer: V,
          unit: 'V',
          tolerance: 0.02,
          hint: 'Multiply the strength in kV/mm by the thickness in mm; the answer comes out in kV.',
          calc: EL.calc.expr`${E}e3*${t}`, // E is a whole number of kV/mm
          solution: ['$V \\approx E_{max} \\times t$ = ' + E + ' kV/mm × ' + t + ' mm = **' + fmt(V, 'V') + '**.'],
        };
      }
      const V = rng.pick([1000, 2000, 3000, 5000, 10000, 15000, 20000]);
      const sf = rng.pick([2, 3, 4]);
      const t = (V * sf) / (E * 1000);
      return {
        type: 'numeric',
        q: 'A designer wants **' + mat + '** insulation (about **' + E + ' kV/mm**) to withstand **' + fmt(V, 'V') + '** with a safety factor of **' + sf + '** (so it must be able to stand ' + sf + ' × that voltage). What thickness is needed, in millimeters?',
        answer: t,
        unit: 'mm',
        tolerance: 0.02,
        hint: 'Multiply the working voltage by the safety factor first, then divide by the strength in kV/mm.',
        calc: [{ expr: EL.calc.expr`${sf}*${V}`, label: 'Design voltage', unit: 'V' }, { expr: EL.calc.expr`Ans/${E}e3`, label: 'Thickness in mm' }],
        solution: [
          'Design voltage: ' + sf + ' × ' + fmt(V, 'V') + ' = ' + fmt(V * sf, 'V') + '.',
          '$t = V / E_{max}$ = ' + sig((V * sf) / 1000, 3) + ' kV ÷ ' + E + ' kV/mm = **' + sig(t, 3) + ' mm**.',
        ],
      };
    },
  });

  /* ===================================================== batteries-and-sources */

  const CHEM = [
    { name: 'alkaline', V: 1.5, C: [1.2, 2.5, 2.8] },
    { name: 'NiMH', V: 1.2, C: [0.8, 2, 2.5] },
    { name: 'Li-ion', V: 3.6, C: [2.5, 3, 3.5] },
    { name: 'LiFePO₄', V: 3.2, C: [1.5, 6, 20] },
    { name: 'lead-acid', V: 2, C: [7, 12, 45] },
  ];

  EL.exercise({
    id: 'cells-series-parallel',
    subcategory: 'basics',
    lesson: 'batteries-and-sources',
    title: 'Cells in series and parallel',
    description: 'Voltage, capacity or energy of a battery pack built from identical cells.',
    difficulty: 1,
    generate(rng) {
      const c = rng.pick(CHEM);
      const C = rng.pick(c.C);
      const ns = c.name === 'lead-acid' ? rng.pick([3, 6, 12]) : rng.int(1, 6);
      const np = c.name === 'lead-acid' ? 1 : rng.int(ns === 1 ? 2 : 1, 4);
      const ask = rng.pick(['V', 'C', 'E']);
      const tag = ns + 'S' + np + 'P';
      const Vp = ns * c.V;
      const Cp = np * C;
      const Ep = Vp * Cp;
      const how = np === 1 ? 'all ' + ns + ' in series' : ns === 1 ? 'all ' + np + ' in parallel' : ns + ' groups in series, each of ' + np + ' cells in parallel';
      const desc = 'A pack is built from ' + ns * np + ' **' + c.name + '** cells, each **' + c.V + ' V, ' + fmt(C, 'Ah') + '**, wired as **' + tag + '** (' + how + '). ';
      const steps = ['Series adds voltage: ' + ns + ' × ' + c.V + ' V = ' + sig(Vp, 3) + ' V.', 'Parallel adds capacity: ' + np + ' × ' + fmt(C, 'Ah') + ' = ' + fmt(Cp, 'Ah') + '.'];
      if (ask === 'V') return { type: 'numeric', q: desc + 'What is the pack voltage?', answer: Vp, unit: 'V', tolerance: 0.01, hint: 'Only the cells in series add voltage.', calc: EL.calc.expr`${ns}*${c.V}`, solution: [steps[0], 'Pack voltage: **' + sig(Vp, 3) + ' V**' + (np > 1 ? ' (the parallel groups do not change it).' : '.')] };
      if (ask === 'C') return { type: 'numeric', q: desc + 'What is the pack capacity?', answer: Cp, unit: 'Ah', tolerance: 0.01, hint: 'Only the cells in parallel add capacity.', calc: EL.calc.expr`${np}*${C}`, solution: [steps[1], 'Pack capacity: **' + fmt(Cp, 'Ah') + '** (cells in series all carry the same current, so they do not add capacity).'] };
      return { type: 'numeric', q: desc + 'How much energy does the pack store?', answer: Ep, unit: 'Wh', tolerance: 0.01, hint: 'Energy (Wh) = voltage × capacity (Ah).', calc: [{ expr: EL.calc.expr`${ns}*${c.V}`, label: 'Pack voltage', store: 'A', unit: 'V' }, { expr: EL.calc.expr`${np}*${C}`, label: 'Pack capacity' }, { expr: 'A*Ans', label: 'Energy in Wh' }], solution: steps.concat(['Energy = ' + sig(Vp, 3) + ' V × ' + sig(Cp, 3) + ' Ah = **' + sig(Ep, 3) + ' Wh**.']) };
    },
  });

  EL.exercise({
    id: 'battery-run-time',
    subcategory: 'basics',
    lesson: 'batteries-and-sources',
    title: 'Battery run time',
    description: 'How long a battery lasts at a given current, or the capacity needed for a run time.',
    difficulty: 1,
    generate(rng) {
      const devs = [['a wireless sensor', [5, 8, 12, 20]], ['a flashlight', [150, 250, 400, 600]], ['a portable radio', [40, 60, 80, 120]], ['a GPS tracker', [25, 35, 50]], ['a toy robot', [300, 500, 800]], ['an emergency light', [200, 350, 500]]];
      const [dev, currents] = rng.pick(devs);
      const ImA = rng.pick(currents);
      if (rng.bool(0.6)) {
        const CmAh = rng.pick([800, 1000, 1200, 2000, 2400, 2500, 3000, 3500, 5000, 7000, 10000]);
        const t = CmAh / ImA;
        if (t < 1 || t >= 900) return this.generate(rng);
        return {
          type: 'numeric',
          q: (art(CmAh) === 'an' ? 'An' : 'A') + ' **' + CmAh + ' mAh** battery powers ' + dev + ' that draws an average of **' + ImA + ' mA**. Roughly how many hours will it run?',
          answer: t,
          unit: 'h',
          tolerance: 0.02,
          hint: 'Run time = capacity ÷ current. With both in milli-units (mAh and mA) the answer is in hours.',
          calc: EL.calc.expr`${CmAh}/${ImA}`,
          solution: ['$t = C / I$ = ' + CmAh + ' mAh ÷ ' + ImA + ' mA = **' + sig(t, 3) + ' h**' + (t > 48 ? ' (about ' + sig(t / 24, 2) + ' days)' : '') + '. Real batteries give a little less, especially at high currents.'],
        };
      }
      const hours = rng.pick([2, 4, 6, 8, 10, 12, 24, 48, 72]);
      const C = (ImA * hours) / 1000;
      if (C > 50) return this.generate(rng);
      return {
        type: 'numeric',
        q: rng.pick(['A designer wants', 'You want']) + ' ' + dev + ' drawing **' + ImA + ' mA** to run for **' + hours + ' hours**. What battery capacity is needed (before any safety margin)?',
        answer: C,
        unit: 'Ah',
        tolerance: 0.02,
        hint: 'Capacity = current × time. mA × h gives mAh; divide by 1000 for Ah.',
        calc: [{ expr: EL.calc.expr`${ImA}*${hours}`, label: 'Capacity in mAh' }, { expr: 'Ans/1000', label: 'In Ah' }],
        solution: ['$C = I \\times t$ = ' + ImA + ' mA × ' + hours + ' h = ' + sig(ImA * hours, 4) + ' mAh = **' + fmt(C, 'Ah') + '**. In practice choose a bigger one: capacity falls with age, cold and heavy loads.'],
      };
    },
  });

  EL.exercise({
    id: 'terminal-voltage',
    subcategory: 'basics',
    lesson: 'batteries-and-sources',
    title: 'Terminal voltage under load',
    description: 'A source with internal resistance drives a load: find the current or the terminal voltage.',
    difficulty: 2,
    generate(rng) {
      // name, EMF, internal resistances, and the largest current the source can sensibly give (A)
      const srcs = [['a 9 V battery', 9.4, [1.2, 1.5, 1.8, 2.2], 0.5], ['an alkaline AA cell', 1.58, [0.12, 0.15, 0.25, 0.5], 1], ['a Li-ion cell', 4.1, [0.04, 0.06, 0.1], 5], ['a 6 V lantern battery', 6.3, [0.3, 0.5, 0.8], 1.5], ['a bench supply with a series resistor', 12, [10, 22, 47], 1]];
      const [name, E, rs, Imax] = rng.pick(srcs);
      const r = rng.pick(rs);
      // Standard load values between 2 and 40 times r (so the drop is neither huge nor too small to
      // matter) that keep the current within what the source can give.
      const loads = [];
      [0.1, 1, 10, 100, 1000].forEach((d) => [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2].forEach((m) => {
        const R = num(m * d, 2);
        if (R >= 2 * r && R <= 40 * r && E / (R + r) <= Imax) loads.push(R);
      }));
      const RL = rng.pick(loads);
      const I = E / (RL + r);
      const V = I * RL;
      const askI = rng.bool(0.3);
      return {
        type: 'numeric',
        q: 'Model ' + name + ' as an EMF of **' + fmt(E, 'V') + '** with an internal resistance of **' + fmt(r, 'Ω') + '**. It drives a load of **' + fmt(RL, 'Ω') + '**. ' + (askI ? 'What current flows?' : 'What is the terminal voltage?'),
        answer: askI ? I : V,
        unit: askI ? 'A' : 'V',
        tolerance: 0.02,
        hint: 'The internal resistance is in series with the load.',
        calc: askI ? EL.calc.expr`${E}/(${RL}+${r})` : [{ expr: EL.calc.expr`${E}/(${RL}+${r})`, label: 'Current', unit: 'A' }, { expr: EL.calc.expr`Ans*${RL}`, label: 'Terminal voltage' }],
        solution: [
          '$I = E/(R_L + r)$ = ' + fmt(E, 'V') + ' ÷ (' + fmt(RL, 'Ω') + ' + ' + fmt(r, 'Ω') + ') = ' + (askI ? '**' + fmt(I, 'A') + '**' : fmt(I, 'A')) + '.',
          askI ? 'The terminal voltage would then be $I R_L$ = ' + fmt(V, 'V') + '.' : '$V = I R_L$ = ' + fmt(I, 'A') + ' × ' + fmt(RL, 'Ω') + ' = **' + fmt(V, 'V') + '** (the other ' + fmt(E - V, 'V') + ' is lost inside the source).',
        ],
      };
    },
  });

  EL.exercise({
    id: 'internal-resistance-calc',
    subcategory: 'basics',
    lesson: 'batteries-and-sources',
    title: 'Find the internal resistance',
    description: 'From an open-circuit reading and a loaded reading, work out a source’s internal resistance.',
    difficulty: 2,
    generate(rng) {
      const srcs = [['An AA cell', 1.6, [0.15, 0.3, 0.6, 1.2], [2.2, 3.3, 4.7, 10], 'resistor'], ['A 9 V battery', 9.5, [1.5, 2, 3, 5], [22, 33, 47, 100], 'resistor'], ['A 12 V lead-acid battery', 12.7, [0.02, 0.05], [0.5, 1, 2], 'test load'], ['A 6 V lantern battery', 6.2, [0.4, 0.6, 1, 1.5], [4.7, 10, 22, 47], 'resistor']];
      const [name, Ebase, rs, RLs, what] = rng.pick(srcs);
      const E = num(Ebase * rng.pick([0.97, 1, 1.02]), 3);
      const r = rng.pick(rs);
      const RL = rng.pick(RLs);
      const V = num((E * RL) / (RL + r), 4);
      const I = V / RL;
      const rr = (E - V) / I;
      return {
        type: 'numeric',
        q: name + ' reads **' + sig(E, 4) + ' V** with nothing connected and **' + sig(V, 4) + ' V** with a **' + fmt(RL, 'Ω') + '** ' + what + ' across it. What is its internal resistance?',
        answer: rr,
        unit: 'Ω',
        tolerance: 0.03,
        hint: 'Find the current from the loaded reading, then divide the missing voltage by it.',
        calc: [
          { expr: EL.calc.expr`${V}/${RL}`, label: 'Current', store: 'A', unit: 'A' },
          { expr: EL.calc.expr`${E}-${V}`, label: 'Voltage lost inside', unit: 'V' },
          { expr: 'Ans/A', label: 'Internal resistance' },
        ],
        solution: [
          'Open-circuit reading = EMF: $E$ = ' + sig(E, 4) + ' V.',
          '$I = V/R_L$ = ' + sig(V, 4) + ' V ÷ ' + fmt(RL, 'Ω') + ' = ' + fmt(I, 'A') + '.',
          'Lost inside: ' + sig(E, 4) + ' − ' + sig(V, 4) + ' = ' + fmt(E - V, 'V') + ', so $r = (E - V)/I$ = **' + fmt(rr, 'Ω') + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'max-power-transfer',
    subcategory: 'basics',
    lesson: 'batteries-and-sources',
    title: 'Maximum power transfer',
    description: 'Load power from a source with internal resistance, and the largest power it can deliver.',
    difficulty: 2,
    generate(rng) {
      const E = rng.pick([1.5, 2, 5, 6, 9, 10, 12, 24]);
      const r = rng.pick([0.5, 1, 2, 4, 8, 15, 50, 75, 600]);
      const kind = rng.pick(['pmax', 'pl', 'eff']);
      const Pmax = (E * E) / (4 * r);
      if (kind === 'pmax') {
        return {
          type: 'numeric',
          q: 'A source has an EMF of **' + fmt(E, 'V') + '** and an internal resistance of **' + fmt(r, 'Ω') + '**. What is the **most** power it can deliver to any load?',
          answer: Pmax,
          unit: 'W',
          tolerance: 0.02,
          hint: 'The best load equals the internal resistance.',
          calc: EL.calc.expr`${E}^2/(4*${r})`,
          solution: ['Maximum power transfer: $R_L = r$ = ' + fmt(r, 'Ω') + '.', '$P_{max} = E^2/4r$ = ' + E + '² ÷ (4 × ' + fmt(r, 'Ω') + ') = **' + fmt(Pmax, 'W') + '**.'],
        };
      }
      const RL = num(r * rng.pick([0.2, 0.33, 0.5, 2, 3, 5, 10]), 2);
      const I = E / (RL + r);
      const P = I * I * RL;
      if (kind === 'pl') {
        return {
          type: 'numeric',
          q: 'A **' + fmt(E, 'V') + '** source with **' + fmt(r, 'Ω') + '** internal resistance drives a load of **' + fmt(RL, 'Ω') + '**. How much power does the load receive?',
          answer: P,
          unit: 'W',
          tolerance: 0.02,
          hint: 'Find the current from the total resistance $R_L + r$, then use $P = I^2 R_L$.',
          calc: [{ expr: EL.calc.expr`${E}/(${RL}+${r})`, label: 'Current', unit: 'A' }, { expr: EL.calc.expr`Ans^2*${RL}`, label: 'Load power' }],
          solution: [
            '$I = E/(R_L + r)$ = ' + fmt(E, 'V') + ' ÷ ' + fmt(RL + r, 'Ω') + ' = ' + fmt(I, 'A') + '.',
            '$P_L = I^2 R_L$ = **' + fmt(P, 'W') + '** — ' + sig((P / Pmax) * 100, 2) + ' % of the ' + fmt(Pmax, 'W') + ' a matched load would get.',
          ],
        };
      }
      const eff = (RL / (RL + r)) * 100;
      return {
        type: 'numeric',
        q: 'A source with **' + fmt(r, 'Ω') + '** internal resistance drives a load of **' + fmt(RL, 'Ω') + '**. What percentage of the power produced reaches the load (the efficiency)?',
        answer: eff,
        unit: '%',
        tolerance: 0.02,
        hint: 'The same current flows through r and R_L, so the power splits in the ratio of the resistances.',
        calc: EL.calc.expr`${RL}/(${RL}+${r})*100`,
        solution: ['$\\eta = R_L/(R_L + r)$ = ' + fmt(RL, 'Ω') + ' ÷ ' + fmt(RL + r, 'Ω') + ' = **' + sig(eff, 3) + ' %**.', RL > r ? 'Above 50 %: the load is larger than r, so less power is wasted inside but less is delivered than at the peak.' : 'Below 50 %: most of the power heats the source itself.'],
      };
    },
  });

  /* ===================================================== multimeters */

  const MOVES = [[50e-6, 2000], [50e-6, 1000], [100e-6, 1000], [100e-6, 500], [1e-3, 100], [1e-3, 50], [200e-6, 500], [500e-6, 200]];

  EL.exercise({
    id: 'ammeter-shunt',
    subcategory: 'dc-circuits',
    lesson: 'multimeters',
    title: 'Design an ammeter shunt',
    description: 'Shunt resistance that extends a moving-coil movement to a larger current range.',
    difficulty: 2,
    generate(rng) {
      const [Ifs, Rm] = rng.pick(MOVES);
      const ranges = [1e-3, 5e-3, 10e-3, 50e-3, 100e-3, 500e-3, 1, 5, 10].filter((x) => x >= Ifs * 5);
      const Ir = rng.pick(ranges);
      const Rsh = (Ifs * Rm) / (Ir - Ifs);
      const Vfs = Ifs * Rm;
      return {
        type: 'numeric',
        q: 'A moving-coil movement has **$I_{fs}$ = ' + fmt(Ifs, 'A') + '** and **$R_m$ = ' + fmt(Rm, 'Ω') + '**. What shunt resistance makes it read **' + fmt(Ir, 'A') + '** at full scale?',
        answer: Rsh,
        unit: 'Ω',
        tolerance: 0.01,
        hint: 'At full scale the coil carries $I_{fs}$; the shunt carries the rest at the same voltage.',
        calc: [
          { expr: EL.calc.expr`${Ifs}*${Rm}`, label: 'Coil voltage', store: 'A', unit: 'V' },
          { expr: EL.calc.expr`${Ir}-${Ifs}`, label: 'Shunt current', unit: 'A' },
          { expr: 'A/Ans', label: 'Shunt resistance' },
        ],
        solution: [
          'Coil voltage at full scale: $I_{fs} R_m$ = ' + fmt(Ifs, 'A') + ' × ' + fmt(Rm, 'Ω') + ' = ' + fmt(Vfs, 'V') + '.',
          'Shunt current: ' + fmt(Ir, 'A') + ' − ' + fmt(Ifs, 'A') + ' = ' + fmt(Ir - Ifs, 'A', 6) + '.',
          '$R_{sh}$ = ' + fmt(Vfs, 'V') + ' ÷ ' + fmt(Ir - Ifs, 'A', 6) + ' = **' + fmt(Rsh, 'Ω', 4) + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'voltmeter-multiplier',
    subcategory: 'dc-circuits',
    lesson: 'multimeters',
    title: 'Design a voltmeter multiplier',
    description: 'Series resistance that turns a movement into a voltmeter of a given range.',
    difficulty: 2,
    generate(rng) {
      const [Ifs, Rm] = rng.pick(MOVES);
      const V = rng.pick([1, 2.5, 5, 10, 25, 50, 100, 250, 500]);
      const Rt = V / Ifs;
      if (Rt < Rm * 5) return this.generate(rng);
      const Rmult = Rt - Rm;
      return {
        type: 'numeric',
        q: 'Turn a **' + fmt(Ifs, 'A') + ', ' + fmt(Rm, 'Ω') + '** movement into a voltmeter that reads **' + fmt(V, 'V') + '** at full scale. What multiplier resistance is needed?',
        answer: Rmult,
        unit: 'Ω',
        tolerance: 0.005,
        hint: 'At full scale the whole range voltage drives $I_{fs}$ through the multiplier and the coil in series.',
        calc: [{ expr: EL.calc.expr`${V}/${Ifs}`, label: 'Total resistance', unit: 'Ω' }, { expr: EL.calc.expr`Ans-${Rm}`, label: 'Subtract the coil' }],
        solution: [
          'Total resistance for full scale: $V/I_{fs}$ = ' + fmt(V, 'V') + ' ÷ ' + fmt(Ifs, 'A') + ' = ' + fmt(Rt, 'Ω', 4) + '.',
          'Subtract the coil: $R_{mult}$ = ' + fmt(Rt, 'Ω', 4) + ' − ' + fmt(Rm, 'Ω') + ' = **' + fmt(Rmult, 'Ω', 6) + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'voltmeter-sensitivity',
    subcategory: 'dc-circuits',
    lesson: 'multimeters',
    title: 'Ohms-per-volt and voltmeter resistance',
    description: 'Find a meter’s sensitivity from its movement, or its resistance on a range.',
    difficulty: 1,
    generate(rng) {
      const Ifs = rng.pick([10e-6, 20e-6, 50e-6, 100e-6, 200e-6, 500e-6, 1e-3]);
      const S = 1 / Ifs;
      if (rng.bool(0.4)) {
        return {
          type: 'numeric',
          q: 'An analog voltmeter is built on a movement with a full-scale current of **' + fmt(Ifs, 'A') + '**. What is its sensitivity in ohms per volt?',
          answer: S,
          unit: 'Ω/V',
          tolerance: 0.01,
          hint: 'Sensitivity is the reciprocal of the full-scale current.',
          calc: EL.calc.expr`1/${Ifs}`,
          solution: ['$S = 1/I_{fs}$ = 1 ÷ ' + fmt(Ifs, 'A') + ' = **' + fmt(S, 'Ω/V') + '**.'],
        };
      }
      const range = rng.pick([1, 2.5, 3, 10, 12, 25, 30, 50, 100, 250]);
      const reading = num(range * rng.pick([0.3, 0.45, 0.6, 0.72, 0.85]), 2);
      const R = S * range;
      return {
        type: 'numeric',
        q: 'A **' + fmt(S, 'Ω/V') + '** analog meter is set to its **' + fmt(range, 'V') + '** range and reads ' + fmt(reading, 'V') + '. What resistance does it present to the circuit?',
        answer: R,
        unit: 'Ω',
        tolerance: 0.01,
        hint: 'The resistance depends on the range selected, not on the reading.',
        calc: EL.calc.expr`${S}*${range}`,
        solution: ['$R_V = S \\times V_{range}$ = ' + fmt(S, 'Ω/V') + ' × ' + fmt(range, 'V') + ' = **' + fmt(R, 'Ω') + '**. The reading of ' + fmt(reading, 'V') + ' does not matter.'],
      };
    },
  });

  EL.exercise({
    id: 'meter-loading-reading',
    subcategory: 'dc-circuits',
    lesson: 'multimeters',
    title: 'What will the voltmeter read?',
    description: 'Predict the reading of a real voltmeter across the lower resistor of a divider.',
    difficulty: 3,
    generate(rng) {
      let Vs, R1, R2, Vt, kind, RM, desc, range, Rp, Vr, err, ok;
      // Draw again until the case is worth solving: an analog meter that reads at least 3 % low but
      // still deflects a tenth of its scale or more; a DMM that reads at least 1 % low, plus a few
      // cases kept to show how little a 10 MΩ meter disturbs an ordinary circuit.
      do {
        Vs = rng.pick([5, 9, 10, 12, 15, 20, 24]);
        R1 = rng.pick([10e3, 22e3, 47e3, 100e3, 220e3, 470e3, 1e6]);
        R2 = rng.pick([10e3, 22e3, 47e3, 100e3, 220e3, 470e3, 1e6]);
        Vt = (Vs * R2) / (R1 + R2);
        kind = rng.pick(['a1', 'a20', 'dmm']);
        range = 0;
        if (kind === 'dmm') {
          RM = 10e6;
          desc = 'a DMM with **10 MΩ** input resistance';
        } else {
          const S = kind === 'a1' ? 1000 : 20000;
          range = [2.5, 10, 50, 250].find((r) => r >= Vt * 1.05);
          RM = S * range;
          desc = 'a **' + fmt(S, 'Ω/V') + '** analog meter on its **' + fmt(range, 'V') + '** range';
        }
        Rp = K.par(R2, RM);
        Vr = (Vs * Rp) / (R1 + Rp);
        err = ((Vr - Vt) / Vt) * 100;
        ok = Vt >= 0.5 && -err <= 60 && (kind === 'dmm' ? -err >= 1 || rng.bool(0.1) : -err >= 3 && Vr >= 0.1 * range);
      } while (!ok);
      return {
        type: 'numeric',
        q: 'A **' + fmt(Vs, 'V') + '** supply feeds **$R_1$ = ' + fmt(R1, 'Ω') + '** in series with **$R_2$ = ' + fmt(R2, 'Ω') + '**. The voltage across $R_2$ is measured with ' + desc + '. What does the meter read?',
        answer: Vr,
        unit: 'V',
        tolerance: 0.02,
        hint: 'The meter’s resistance goes in parallel with $R_2$; then use the divider rule.',
        calc: (kind === 'dmm' ? [{ expr: EL.calc.expr`par(${R2},${RM})`, label: '$R_2 \\parallel R_M$', store: 'A', unit: 'Ω' }]
          : [{ expr: EL.calc.expr`${RM / range}*${range}`, label: 'Meter resistance $R_M$', unit: 'Ω' }, { expr: EL.calc.expr`par(${R2},Ans)`, label: '$R_2 \\parallel R_M$', store: 'A', unit: 'Ω' }])
          .concat([{ expr: EL.calc.expr`${Vs}*A/(${R1}+A)`, label: 'Meter reading' }]),
        solution: [
          'True value (no meter): ' + fmt(Vs, 'V') + ' × ' + fmt(R2, 'Ω') + ' / ' + fmt(R1 + R2, 'Ω') + ' = ' + fmt(Vt, 'V') + '.',
          kind === 'dmm' ? 'Meter resistance: $R_M$ = 10 MΩ.' : 'Meter resistance: $R_M$ = sensitivity × range = ' + fmt(RM, 'Ω') + '.',
          '$R_2 \\parallel R_M$ = ' + fmt(Rp, 'Ω') + '.',
          'Reading: ' + fmt(Vs, 'V') + ' × ' + fmt(Rp, 'Ω') + ' / (' + fmt(R1, 'Ω') + ' + ' + fmt(Rp, 'Ω') + ') = **' + fmt(Vr, 'V') + '** (' + (Math.abs(err) < 0.1 ? 'less than 0.1 %' : sig(Math.abs(err), 2) + ' %') + ' low).',
        ],
      };
    },
  });

  EL.exercise({
    id: 'dmm-resolution',
    subcategory: 'dc-circuits',
    lesson: 'multimeters',
    title: 'DMM resolution and accuracy',
    description: 'Resolution from counts and range, or the uncertainty of a reading from the ±(% + digits) specification.',
    difficulty: 2,
    generate(rng) {
      const meters = [[2000, [0.2, 2, 20, 200]], [4000, [0.4, 4, 40, 400]], [6000, [0.6, 6, 60, 600]], [20000, [2, 20, 200]]];
      const [counts, ranges] = rng.pick(meters);
      const range = rng.pick(ranges);
      const res = range / counts;
      if (rng.bool(0.45)) {
        return {
          type: 'numeric',
          q: 'A **' + counts + '-count** DMM is on its **' + fmt(range, 'V') + '** range. What is its resolution (the smallest change it can show)?',
          answer: res,
          unit: 'V',
          tolerance: 0.001,
          hint: 'The display splits the range into as many steps as it has counts.',
          calc: EL.calc.expr`${range}/${counts}`,
          solution: ['Resolution = range ÷ counts = ' + fmt(range, 'V') + ' ÷ ' + counts + ' = **' + fmt(res, 'V') + '**.'],
        };
      }
      const p = rng.pick([0.05, 0.1, 0.3, 0.5, 0.8, 1]);
      const n = rng.pick([1, 2, 3, 5]);
      const reading = num(range * rng.pick([0.25, 0.4, 0.55, 0.7, 0.9]), 3);
      const err = (p / 100) * reading + n * res;
      return {
        type: 'numeric',
        q: 'A **' + counts + '-count** DMM on its **' + fmt(range, 'V') + '** range reads **' + fmt(reading, 'V', 4) + '**. Its accuracy is **±(' + p + ' % + ' + n + (n > 1 ? ' digits' : ' digit') + ')**. What is the largest possible error, in volts?',
        answer: err,
        unit: 'V',
        tolerance: 0.02,
        hint: 'One digit is one step of the resolution on this range.',
        calc: [
          { expr: EL.calc.expr`${range}/${counts}`, label: 'Resolution', unit: 'V' },
          { expr: EL.calc.expr`${n}*Ans`, label: n + (n > 1 ? ' digits' : ' digit'), store: 'A', unit: 'V' },
          { expr: EL.calc.expr`${p}/100*${reading}`, label: 'Percentage part', unit: 'V' },
          { expr: 'A+Ans', label: 'Largest error' },
        ],
        solution: [
          'Resolution: ' + fmt(range, 'V') + ' ÷ ' + counts + ' = ' + fmt(res, 'V') + ', so ' + n + ' digit' + (n > 1 ? 's' : '') + ' = ' + fmt(n * res, 'V') + '.',
          'Percentage part: ' + p + ' % × ' + fmt(reading, 'V', 4) + ' = ' + fmt((p / 100) * reading, 'V') + '.',
          'Total: **±' + fmt(err, 'V') + '**.',
        ],
      };
    },
  });
})();
