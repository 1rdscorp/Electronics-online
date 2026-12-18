/* Practice generators for Stage 2 semiconductor devices: Zener and LED circuits, BJT biasing and
 * switches, JFETs, thyristor phase control. All use realistic E12 values and give worked solutions. */
(function () {
  'use strict';
  const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
  /** All E12 values between lo and hi (ohms). */
  const e12Range = (lo, hi) => {
    const out = [];
    for (let d = 1; d <= 1e7; d *= 10) E12.forEach((m) => { const v = Math.round(m * d * 100) / 100; if (v >= lo && v <= hi) out.push(v); });
    return out;
  };
  const ALL = e12Range(1, 1e7);
  const nearest = (v) => ALL.reduce((b, x) => (Math.abs(Math.log(x / v)) < Math.abs(Math.log(b / v)) ? x : b), ALL[0]);
  const below = (v) => ALL.filter((x) => x <= v * 1.0001).pop() || ALL[0];
  const above = (v) => ALL.find((x) => x >= v * 0.9999) || ALL[ALL.length - 1];
  const r3 = (v) => Number(v.toPrecision(3));
  const deg = (a) => (a * Math.PI) / 180;
  /** A value to 3 s.f. with a true minus sign; rounding dust such as cos 90° = 6e-17 is shown as 0. */
  const sg = (v) => { const r = Math.abs(v) < 1e-9 ? 0 : r3(v); return r < 0 ? '−' + -r : String(r); };
  /** " + 0.138" or " − 0.138": a signed term inside a sum. */
  const term = (v) => { const r = Math.abs(v) < 1e-9 ? 0 : r3(v); return r < 0 ? ' - ' + -r : ' + ' + r; };
  const VBE = 0.7;
  // calculator keys: numbers in engineering form (4.7e3, 20e-3; plain from 1 to 999)
  const X = EL.calc.expr;
  const en = (v) => {
    if (v < 0) return '(-' + en(-v) + ')';
    if (!(v > 0) || (v >= 1 && v < 1000)) return EL.calc.n(v);
    let e = Math.floor(Math.log10(v) / 3) * 3;
    let m = Number((v / 10 ** e).toPrecision(6));
    if (m >= 1000) { m = Number((m / 1000).toPrecision(6)); e += 3; }
    return m + 'e' + e;
  };

  /* ======================================================== special diodes */
  EL.exercise({
    id: 'zener-series-resistor', subcategory: 'semiconductors', lesson: 'special-diodes',
    title: 'Zener regulator: choose the series resistor',
    description: 'Find the largest series resistor that keeps a Zener regulator working at minimum input and maximum load.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      let Vz, Vnom, drop, IL, IZ, Vmin;
      do {
        Vz = rng.pick([3.3, 4.7, 5.1, 6.2, 9.1, 12]);
        Vnom = rng.pick([9, 12, 15, 18, 24]);
        drop = rng.pick([0, 10, 10, 20]);
        Vmin = Vnom * (1 - drop / 100);
      } while (Vmin - Vz < 2.5 || Vmin - Vz > 14);
      IL = rng.pick([10, 15, 20, 25, 30, 40, 50]) / 1000;
      IZ = rng.pick([2, 3, 5, 5, 10]) / 1000;
      const R = (Vmin - Vz) / (IL + IZ);
      const pick = below(R);
      return {
        type: 'numeric',
        q: 'A ' + Vz + ' V Zener regulator is fed from ' + (Vnom === 18 ? 'an ' : 'a ') + Vnom + ' V supply' + (drop ? ' that can sag by ' + drop + ' %' : '') + '. The load draws up to ' + fmt(IL, 'A') + ' and the Zener needs at least ' + fmt(IZ, 'A') + ' to stay in regulation. What is the largest series resistance $R_S$ that still works? (Give the calculated value, before rounding.)',
        answer: R, unit: 'Ω', tolerance: 0.02,
        calc: drop
          ? [{ expr: X`${Vnom}*${1 - drop / 100}`, label: '$V_{in(min)}$' }, { expr: X`(Ans-${Vz})/(${en(IL)}+${en(IZ)})`, label: '$R_{S(max)}$' }]
          : X`(${Vnom}-${Vz})/(${en(IL)}+${en(IZ)})`,
        hint: 'Use the worst case: lowest input and heaviest load. $R_{S(max)} = (V_{in(min)} - V_Z)/(I_{L(max)} + I_{Z(min)})$.',
        solution: [
          drop ? 'Lowest input: $V_{in(min)} = ' + Vnom + ' \\times ' + (1 - drop / 100).toFixed(2) + ' = ' + r3(Vmin) + '$ V.' : 'The input is fixed at ' + Vnom + ' V.',
          '$R_{S(max)} = \\frac{' + r3(Vmin) + ' - ' + Vz + '}{' + fmt(IL, 'A') + ' + ' + fmt(IZ, 'A') + '} = \\frac{' + r3(Vmin - Vz) + '\\text{ V}}{' + fmt(IL + IZ, 'A') + '}$ = **' + ohm(r3(R)) + '**.',
          'Round *down* to a standard value, e.g. ' + ohm(pick) + ', so the Zener gets a little more than its minimum current.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'zener-current-power', subcategory: 'semiconductors', lesson: 'special-diodes',
    title: 'Zener regulator: Zener current and power',
    description: 'Split the series-resistor current between the load and the Zener, or find the worst-case Zener dissipation.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      for (;;) {
        const Vz = rng.pick([3.3, 4.7, 5.1, 6.2, 9.1, 12]);
        const Vin = rng.pick([9, 12, 15, 18, 24]);
        if (Vin - Vz < 3) continue;
        const RS = nearest((Vin - Vz) / (rng.range(15, 60, 5) / 1000));
        const IS = (Vin - Vz) / RS;
        if (IS < 0.008 || IS > 0.12) continue;
        if (rng.bool(0.5)) {
          const RL = nearest(Vz / (IS * rng.range(0.3, 0.8, 0.05)));
          const IL = Vz / RL;
          const IZ = IS - IL;
          if (IZ < 0.002) continue;
          return {
            type: 'numeric',
            q: 'A ' + Vz + ' V Zener regulator runs from ' + Vin + ' V through $R_S$ = ' + ohm(RS) + ' and feeds a ' + ohm(RL) + ' load. What current flows in the Zener?',
            answer: IZ * 1000, unit: 'mA', tolerance: 0.02,
            calc: [
              { expr: X`(${Vin}-${Vz})/${en(RS)}`, label: '$I_S$', store: 'A' },
              { expr: X`${Vz}/${en(RL)}`, label: '$I_L$' },
              { expr: 'A-Ans', label: '$I_Z = I_S - I_L$' },
            ],
            hint: 'Find the current through $R_S$, subtract the load current.',
            solution: [
              '$I_S = (V_{in} - V_Z)/R_S = (' + Vin + ' - ' + Vz + ')/' + ohm(RS) + ' = ' + fmt(IS, 'A') + '$.',
              '$I_L = V_Z/R_L = ' + Vz + '/' + ohm(RL) + ' = ' + fmt(IL, 'A') + '$.',
              '$I_Z = I_S - I_L$ = **' + fmt(IZ, 'A') + '**.',
            ],
          };
        }
        const PZ = Vz * IS;
        return {
          type: 'numeric',
          q: 'A ' + Vz + ' V Zener is fed from ' + Vin + ' V through a ' + ohm(RS) + ' resistor. With the load **disconnected**, how much power does the Zener dissipate?',
          answer: PZ * 1000, unit: 'mW', tolerance: 0.02,
          calc: [{ expr: X`(${Vin}-${Vz})/${en(RS)}`, label: '$I_S$' }, { expr: X`${Vz}*Ans`, label: '$P_Z$' }],
          hint: 'With no load, the whole current through $R_S$ flows in the Zener: $P_Z = V_Z I_S$.',
          solution: [
            '$I_S = (' + Vin + ' - ' + Vz + ')/' + ohm(RS) + ' = ' + fmt(IS, 'A') + '$, all of it in the Zener.',
            '$P_Z = V_Z I_Z = ' + Vz + ' \\times ' + fmt(IS, 'A') + '$ = **' + fmt(PZ, 'W') + '**' + (PZ > 0.5 ? ' — too much for a 0.5 W Zener!' : PZ > 0.25 ? ' — a 0.5 W Zener is needed.' : ' — fine for a 0.5 W Zener.'),
          ],
        };
      }
    },
  });

  EL.exercise({
    id: 'regulator-regulation', subcategory: 'semiconductors', lesson: 'special-diodes',
    title: 'Line and load regulation',
    description: 'Work out a regulator’s line or load regulation in percent from two output readings.',
    difficulty: 1,
    generate(rng) {
      const Vnom = rng.pick([3.3, 5.1, 6.2, 9.1, 12]);
      if (rng.bool(0.5)) {
        const VNL = r3(Vnom * (1 + rng.range(0, 30) / 1000));
        const dv = rng.range(10, 150, 5) / 1000;
        const VFL = Number((VNL - dv).toFixed(3));
        const reg = ((VNL - VFL) / VFL) * 100;
        return {
          type: 'numeric',
          q: 'A Zener regulator gives ' + VNL.toFixed(3) + ' V with no load and ' + VFL.toFixed(3) + ' V at full load. What is its load regulation in percent?',
          answer: reg, unit: '%', tolerance: 0.02,
          calc: X`(${VNL}-${VFL})/${VFL}*100`,
          hint: 'Load regulation = $(V_{NL} - V_{FL})/V_{FL} \\times 100\\%$.',
          solution: ['$\\frac{' + VNL.toFixed(3) + ' - ' + VFL.toFixed(3) + '}{' + VFL.toFixed(3) + '} \\times 100\\%$ = **' + r3(reg) + ' %**.'],
        };
      }
      const V1 = rng.pick([10, 12, 14, 15]);
      const dVin = rng.pick([1, 2, 3, 4]);
      const dVout = rng.range(10, 120, 5) / 1000;
      const reg = (dVout / dVin) * 100;
      return {
        type: 'numeric',
        q: 'When the input of a ' + Vnom + ' V regulator rises from ' + V1 + ' V to ' + (V1 + dVin) + ' V, its output rises by ' + Math.round(dVout * 1000) + ' mV. What is the line regulation in percent?',
        answer: reg, unit: '%', tolerance: 0.02,
        calc: X`${en(dVout)}/${dVin}*100`,
        hint: 'Line regulation = $(\\Delta V_{out}/\\Delta V_{in}) \\times 100\\%$.',
        solution: ['$\\frac{' + dVout.toFixed(3) + '\\text{ V}}{' + dVin + '\\text{ V}} \\times 100\\%$ = **' + r3(reg) + ' %**.'],
      };
    },
  });

  EL.exercise({
    id: 'led-string-resistor', subcategory: 'semiconductors', lesson: 'special-diodes',
    title: 'Series resistor for an LED string',
    description: 'Find the current-limiting resistor for one or more LEDs in series.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const LEDS = [['red', 2.0], ['yellow', 2.1], ['green', 3.0], ['blue', 3.2], ['white', 3.2], ['infrared', 1.3]];
      for (;;) {
        const [col, VF] = rng.pick(LEDS);
        const n = rng.int(1, 4);
        const Vs = rng.pick([5, 9, 12, 24]);
        const IF = rng.pick([5, 10, 15, 20]) / 1000;
        const VR = Vs - n * VF;
        if (VR < 1 || VR > 20) continue;
        const R = VR / IF;
        const Rstd = above(R);
        return {
          type: 'numeric',
          q: (n === 1 ? 'One ' + col + ' LED' : n + ' ' + col + ' LEDs in series') + ' ($V_F$ = ' + VF.toFixed(1) + (n === 1 ? ' V' : ' V each') + ') must run at ' + fmt(IF, 'A') + ' from a ' + Vs + ' V supply. What series resistance is needed (before rounding)?',
          answer: R, unit: 'Ω', tolerance: 0.02,
          calc: [{ expr: n === 1 ? X`${Vs}-${VF}` : X`${Vs}-${n}*${VF}`, label: '$V_R$' }, { expr: X`Ans/${en(IF)}`, label: '$R$' }],
          hint: 'The resistor drops whatever the LEDs do not: $R = (V_S - nV_F)/I_F$.',
          solution: [
            'Voltage across the resistor: $' + Vs + ' - ' + (n === 1 ? '' : n + ' \\times ') + VF.toFixed(1) + ' = ' + r3(VR) + '$ V.',
            '$R = ' + r3(VR) + '\\text{ V} / ' + fmt(IF, 'A') + '$ = **' + ohm(r3(R)) + '**.',
            'Choose the next higher standard value, ' + ohm(Rstd) + ' (current ' + fmt(VR / Rstd, 'A') + '), and check its power: ' + fmt(VR * VR / Rstd, 'W') + '.',
          ],
        };
      }
    },
  });

  /* ============================================================== biasing */
  EL.exercise({
    id: 'base-bias-qpoint', subcategory: 'semiconductors', lesson: 'bjt-biasing',
    title: 'Base bias: find the Q-point',
    description: 'Find $I_C$ or $V_{CE}$ for a base-biased transistor.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      for (;;) {
        const VCC = rng.pick([9, 12, 15]);
        const beta = rng.range(80, 300, 10);
        const RC = rng.resistor(1000, 4700, 'E12');
        const target = (VCC * rng.range(0.3, 0.65, 0.05)) / RC;
        const RB = nearest((VCC - VBE) / (target / beta));
        const IB = (VCC - VBE) / RB;
        const IC = beta * IB;
        const VCE = VCC - IC * RC;
        if (VCE < 1.5 || VCE > VCC - 1.5 || RB < 47000) continue;
        const askV = rng.bool(0.55);
        return {
          type: 'numeric',
          q: 'A base-biased NPN stage has $V_{CC}$ = ' + VCC + ' V, $R_B$ = ' + ohm(RB) + ', $R_C$ = ' + ohm(RC) + ' and β = ' + beta + '. Take $V_{BE}$ = 0.7 V. What is ' + (askV ? '$V_{CE}$?' : 'the collector current $I_C$?'),
          answer: askV ? VCE : IC * 1000, unit: askV ? 'V' : 'mA', tolerance: 0.02,
          calc: [{ expr: X`(${VCC}-0.7)/${en(RB)}`, label: '$I_B$' }, { expr: X`${beta}*Ans`, label: '$I_C$' }]
            .concat(askV ? [{ expr: X`${VCC}-Ans*${en(RC)}`, label: '$V_{CE}$' }] : []),
          hint: '$I_B = (V_{CC} - 0.7)/R_B$, $I_C = \\beta I_B$, $V_{CE} = V_{CC} - I_C R_C$.',
          solution: [
            '$I_B = (V_{CC} - 0.7)/R_B$ = (' + VCC + ' − 0.7) V / ' + ohm(RB) + ' = ' + fmt(IB, 'A') + '.',
            '$I_C = \\beta I_B$ = ' + beta + ' × ' + fmt(IB, 'A') + ' = ' + (askV ? fmt(IC, 'A') : '**' + fmt(IC, 'A') + '**') + '.',
            askV ? '$V_{CE} = V_{CC} - I_C R_C$ = ' + VCC + ' V − ' + fmt(IC, 'A') + ' × ' + ohm(RC) + ' = **' + r3(VCE) + ' V** (well above 0.2 V, so the transistor is in the active region).' : 'Check: $V_{CE} = V_{CC} - I_C R_C$ = ' + r3(VCE) + ' V, so the transistor is in the active region.',
          ],
        };
      }
    },
  });

  EL.exercise({
    id: 'divider-bias-ic-vce', subcategory: 'semiconductors', lesson: 'bjt-biasing',
    title: 'Voltage-divider bias: collector current and voltage',
    description: 'Use the stiff-divider approximation to find the collector current or the collector–emitter voltage.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      for (;;) {
        const VCC = rng.pick([9, 12, 15, 18]);
        const RE = rng.resistor(470, 2200, 'E12');
        const VEt = rng.range(1, 2.5, 0.1);
        const R2 = below((100 * RE) / 10 * rng.range(0.4, 1, 0.1));
        const VBt = VEt + VBE;
        const R1 = nearest((R2 * (VCC - VBt)) / VBt);
        const VB = (VCC * R2) / (R1 + R2);
        const IE = (VB - VBE) / RE;
        if (IE <= 0.0002) continue;
        const RC = nearest((VCC * rng.range(0.3, 0.5, 0.05)) / IE);
        const VC = VCC - IE * RC;
        const VCE = VC - IE * RE;
        if (VCE < 2 || VCE > VCC - 2 || R2 > (100 * RE) / 10) continue;
        const askV = rng.bool(0.5);
        return {
          type: 'numeric',
          q: 'A voltage-divider-biased NPN stage has $V_{CC}$ = ' + VCC + ' V, $R_1$ = ' + ohm(R1) + ', $R_2$ = ' + ohm(R2) + ', $R_C$ = ' + ohm(RC) + ' and $R_E$ = ' + ohm(RE) + '. β is at least 100, so treat the divider as stiff and take $V_{BE}$ = 0.7 V. What is ' + (askV ? '$V_{CE}$?' : 'the collector current $I_C$?'),
          answer: askV ? VCE : IE * 1000, unit: askV ? 'V' : 'mA', tolerance: 0.02,
          calc: [
            { expr: X`${VCC}*${en(R2)}/(${en(R1)}+${en(R2)})`, label: '$V_B$' },
            { expr: 'Ans-0.7', label: '$V_E$' },
            { expr: X`Ans/${en(RE)}`, label: '$I_C \\approx I_E$' },
          ].concat(askV ? [{ expr: X`${VCC}-Ans*(${en(RC)}+${en(RE)})`, label: '$V_{CE}$' }] : []),
          hint: '$V_B = V_{CC} R_2/(R_1 + R_2)$, $V_E = V_B - 0.7$, $I_C \\approx I_E = V_E/R_E$, $V_{CE} = V_{CC} - I_C(R_C + R_E)$.',
          solution: [
            '$V_B = ' + VCC + ' \\times \\frac{' + ohm(R2) + '}{' + ohm(R1) + ' + ' + ohm(R2) + '} = ' + r3(VB) + '$ V, so $V_E = ' + r3(VB - VBE) + '$ V.',
            '$I_C \\approx I_E = ' + r3(VB - VBE) + '\\text{ V}/' + ohm(RE) + '$ = ' + (askV ? fmt(IE, 'A') : '**' + fmt(IE, 'A') + '**') + '.',
            askV ? '$V_{CE} = ' + VCC + ' - ' + fmt(IE, 'A') + ' \\times (' + ohm(RC) + ' + ' + ohm(RE) + ')$ = **' + r3(VCE) + ' V**.' : 'Check: $V_{CE} = ' + VCC + ' - I_C(R_C + R_E) = ' + r3(VCE) + '$ V — active region.',
          ],
        };
      }
    },
  });

  EL.exercise({
    id: 'load-line-endpoints', subcategory: 'semiconductors', lesson: 'bjt-biasing',
    title: 'DC load line',
    description: 'Find where the DC load line meets the current axis, or the $V_{CE}$ for a given collector current.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const VCC = rng.pick([5, 9, 12, 15, 20, 24]);
      const RC = rng.resistor(470, 10000, 'E12');
      const RE = rng.bool(0.5) ? 0 : rng.resistor(100, Math.min(2200, RC), 'E12');
      const Rt = RC + RE;
      const ICsat = VCC / Rt;
      const ckt = '$V_{CC}$ = ' + VCC + ' V, $R_C$ = ' + ohm(RC) + (RE ? ' and $R_E$ = ' + ohm(RE) : ' and no emitter resistor');
      if (rng.bool(0.5)) {
        return {
          type: 'numeric',
          q: 'A transistor stage has ' + ckt + '. At what collector current does the DC load line meet the $I_C$ axis ($I_{C(sat)}$)?',
          answer: ICsat * 1000, unit: 'mA', tolerance: 0.02,
          calc: RE ? X`${VCC}/(${en(RC)}+${en(RE)})` : X`${VCC}/${en(RC)}`,
          hint: 'At the saturation end $V_{CE}$ ≈ 0, so the whole supply is across ' + (RE ? '$R_C + R_E$' : '$R_C$') + '.',
          solution: ['$I_{C(sat)} = \\frac{V_{CC}}{' + (RE ? 'R_C + R_E' : 'R_C') + '} = \\frac{' + VCC + '}{' + ohm(Rt) + '}$ = **' + fmt(ICsat, 'A') + '**.', 'The other end is $V_{CE(off)} = V_{CC}$ = ' + VCC + ' V.'],
        };
      }
      const IC = ICsat * rng.range(0.25, 0.75, 0.05);
      const ICr = Number((IC * 1000).toPrecision(2)) / 1000;
      const VCE = VCC - ICr * Rt;
      return {
        type: 'numeric',
        q: 'A transistor stage has ' + ckt + '. The collector current is ' + fmt(ICr, 'A') + '. Where on the load line is the Q-point — what is $V_{CE}$?',
        answer: VCE, unit: 'V', tolerance: 0.02,
        calc: RE ? X`${VCC}-${en(ICr)}*(${en(RC)}+${en(RE)})` : X`${VCC}-${en(ICr)}*${en(RC)}`,
        hint: 'Use the load line: $V_{CE} = V_{CC} - I_C(R_C + R_E)$.',
        solution: ['$V_{CE} = ' + VCC + ' - ' + fmt(ICr, 'A') + ' \\times ' + ohm(Rt) + '$ = **' + r3(VCE) + ' V**.'],
      };
    },
  });

  EL.exercise({
    id: 'switch-rb-saturation', subcategory: 'semiconductors', lesson: 'bjt-biasing',
    title: 'Base resistor for a saturated switch',
    description: 'Choose $R_B$ so an NPN switch saturates with a given overdrive for the worst-case β.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      for (;;) {
        const kind = rng.pick(['led', 'relay', 'lamp']);
        let VCC, ICsat, desc;
        if (kind === 'led') {
          VCC = rng.pick([5, 9, 12]);
          const VF = rng.pick([2.0, 3.2]);
          const R = rng.resistor(150, 1000, 'E12');
          ICsat = (VCC - VF - 0.2) / R;
          desc = 'an LED ($V_F$ = ' + VF + ' V) with a ' + ohm(R) + ' resistor from ' + VCC + ' V';
          if (ICsat < 0.004) continue;
          ICsat = { v: ICsat, how: '$(' + VCC + ' - ' + VF + ' - 0.2)/' + ohm(R) + '$', calc: X`(${VCC}-${VF}-0.2)/${en(R)}` };
        } else if (kind === 'relay') {
          VCC = rng.pick([5, 12, 24]);
          const R = VCC === 5 ? rng.pick([56, 68, 82]) : VCC === 12 ? rng.pick([180, 270, 400]) : rng.pick([680, 1000, 1600]);
          ICsat = { v: (VCC - 0.2) / R, how: '$(' + VCC + ' - 0.2)/' + R + '\\ \\Omega$', calc: X`(${VCC}-0.2)/${en(R)}` };
          desc = 'a ' + VCC + ' V relay coil of ' + R + ' Ω (with a flyback diode)';
        } else {
          VCC = 12;
          const R = rng.pick([24, 36, 48, 72]);
          ICsat = { v: (VCC - 0.2) / R, how: '$(12 - 0.2)/' + R + '\\ \\Omega$', calc: X`(12-0.2)/${en(R)}` };
          desc = 'a 12 V lamp whose hot resistance is ' + R + ' Ω';
        }
        const bmin = rng.pick([40, 50, 75, 100, 150]);
        const k = rng.pick([2, 3, 4, 5]);
        const Vin = rng.pick([3.3, 5]);
        const IBmin = ICsat.v / bmin;
        const IB = k * IBmin;
        if (IB > 0.01 || IB < 5e-5) continue;
        const RB = (Vin - VBE) / IB;
        if (RB < 220) continue;
        return {
          type: 'numeric',
          q: 'An NPN transistor switches ' + desc + '. Its minimum β is ' + bmin + ' and the base is driven from a ' + Vin + ' V logic output. For an overdrive factor of ' + k + ', what base resistor is needed? Take $V_{CE(sat)}$ = 0.2 V and $V_{BE}$ = 0.7 V; give the value before rounding.',
          answer: RB / 1000, unit: 'kΩ', tolerance: 0.02,
          calc: [
            { expr: ICsat.calc, label: '$I_{C(sat)}$' },
            { expr: X`Ans/${bmin}`, label: '$I_{B(min)}$' },
            { expr: X`${k}*Ans`, label: '$I_B$ with overdrive' },
            { expr: X`(${Vin}-0.7)/Ans`, label: '$R_B$' },
          ],
          hint: '$I_{C(sat)}$ from the load, then $I_B = k \\cdot I_{C(sat)}/\\beta_{min}$, then $R_B = (V_{in} - 0.7)/I_B$.',
          solution: [
            '$I_{C(sat)} = $ ' + ICsat.how + ' = ' + fmt(ICsat.v, 'A') + '.',
            '$I_{B(min)} = ' + fmt(ICsat.v, 'A') + '/' + bmin + ' = ' + fmt(IBmin, 'A') + '$; with overdrive ' + k + ': $I_B$ = ' + fmt(IB, 'A') + '.',
            '$R_B = (' + Vin + ' - 0.7)/' + fmt(IB, 'A') + '$ = **' + ohm(r3(RB)) + '** → use ' + ohm(below(RB)) + '.' + (IB > 0.008 ? ' (That is a lot of current for a logic pin — a Darlington or MOSFET may be better.)' : ''),
          ],
        };
      }
    },
  });

  /* ================================================================= JFETs */
  EL.exercise({
    id: 'jfet-square-law', subcategory: 'semiconductors', lesson: 'jfet',
    title: 'JFET square law',
    description: 'Use $I_D = I_{DSS}(1 - V_{GS}/V_{GS(off)})^2$ to find the drain current or the gate voltage.',
    difficulty: 2,
    generate(rng, { fmt }) {
      const IDSS = rng.pick([2, 4, 5, 6, 8, 10, 12, 15]) / 1000;
      const Voff = -rng.pick([1.5, 2, 2.5, 3, 4, 5, 6]);
      const head = 'An n-channel JFET has $I_{DSS}$ = ' + fmt(IDSS, 'A') + ' and $V_{GS(off)}$ = −' + Math.abs(Voff) + ' V.';
      if (rng.bool(0.55)) {
        const VGS = -Math.round(Math.abs(Voff) * rng.range(0.1, 0.8, 0.05) * 10) / 10;
        const ID = IDSS * Math.pow(1 - VGS / Voff, 2);
        return {
          type: 'numeric',
          q: head + ' What drain current flows at $V_{GS}$ = −' + Math.abs(VGS).toFixed(1) + ' V (constant-current region)?',
          answer: ID * 1000, unit: 'mA', tolerance: 0.02,
          calc: [{ expr: X`${-VGS}/${-Voff}`, label: '$V_{GS}/V_{GS(off)}$', eng: false }, { expr: X`${en(IDSS)}*(1-Ans)^2`, label: '$I_D$' }],
          hint: 'Square law: $I_D = I_{DSS}(1 - V_{GS}/V_{GS(off)})^2$.',
          solution: [
            '$V_{GS}/V_{GS(off)} = ' + Math.abs(VGS).toFixed(1) + '/' + Math.abs(Voff) + ' = ' + r3(VGS / Voff) + '$.',
            '$I_D = ' + fmt(IDSS, 'A') + ' \\times (1 - ' + r3(VGS / Voff) + ')^2 = ' + fmt(IDSS, 'A') + ' \\times ' + r3(Math.pow(1 - VGS / Voff, 2)) + '$ = **' + fmt(ID, 'A') + '**.',
          ],
        };
      }
      const frac = rng.range(0.1, 0.8, 0.05);
      const ID = Number((IDSS * frac).toPrecision(2));
      const VGS = Voff * (1 - Math.sqrt(ID / IDSS));
      return {
        type: 'numeric',
        q: head + ' What gate–source voltage gives a drain current of ' + fmt(ID, 'A') + '? (Give a negative value.)',
        answer: VGS, unit: 'V', tolerance: 0.02,
        calc: [{ expr: X`sqrt(${en(ID)}/${en(IDSS)})`, label: '$\\sqrt{I_D/I_{DSS}}$', eng: false }, { expr: X`${Voff}*(1-Ans)`, label: '$V_{GS}$' }],
        hint: 'Rearrange the square law: $V_{GS} = V_{GS(off)}(1 - \\sqrt{I_D/I_{DSS}})$.',
        solution: [
          '$\\sqrt{I_D/I_{DSS}} = \\sqrt{' + fmt(ID, 'A') + '/' + fmt(IDSS, 'A') + '} = ' + r3(Math.sqrt(ID / IDSS)) + '$.',
          '$V_{GS} = −' + Math.abs(Voff) + ' \\times (1 - ' + r3(Math.sqrt(ID / IDSS)) + ')$ = **−' + r3(Math.abs(VGS)) + ' V**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'jfet-self-bias', subcategory: 'semiconductors', lesson: 'jfet',
    title: 'JFET self-bias Q-point',
    description: 'Find the drain current and $V_{GS}$ of a self-biased JFET by solving the square law with $V_{GS} = -I_D R_S$.',
    difficulty: 3,
    generate(rng, { fmt, ohm }) {
      for (;;) {
        const I = rng.pick([4, 5, 6, 8, 10, 12, 15]); // mA
        const P = rng.pick([2, 2.5, 3, 4, 5, 6]); // |V_GS(off)|
        const R = rng.resistor(100, 2200, 'E12') / 1000; // kΩ
        const a = R / P;
        const A = I * a * a, B = -(2 * I * a + 1), C = I;
        const disc = B * B - 4 * A * C;
        if (disc <= 0) continue;
        const x = (-B - Math.sqrt(disc)) / (2 * A); // mA, smaller root
        const VGS = -x * R;
        if (x < 0.15 * I || x > 0.85 * I) continue;
        const askV = rng.bool(0.4);
        const Ar = r3(A), Br = -r3(-B); // the coefficients as the solution shows them
        const xr = (-Br - Math.sqrt(Br * Br - 4 * Ar * C)) / (2 * Ar);
        return {
          type: 'numeric',
          q: 'A self-biased n-channel JFET ($I_{DSS}$ = ' + I + ' mA, $V_{GS(off)}$ = −' + P + ' V) has its gate returned to ground through 1 MΩ and $R_S$ = ' + ohm(R * 1000) + ' in the source. ' + (askV ? 'What is $V_{GS}$ at the Q-point? (negative)' : 'What is the drain current at the Q-point?'),
          answer: askV ? VGS : x, unit: askV ? 'V' : 'mA', tolerance: 0.02,
          // V_GS: back in normal calculations, type the root as read off the display (EQN results are not in Ans)
          calc: [{ poly: [r3(A), -r3(-B), C], root: 2, label: '$I_D$ in mA (the smaller root)' }].concat(askV ? [
            { keys: { ms: '[MODE] 1', ex: '[MENU] {Calculate}' }, label: 'Back to normal calculations' },
            { expr: X`-${Number(xr.toPrecision(4))}*${R}`, label: '$V_{GS} = -I_D R_S$, typing the root $x_2$' },
          ] : []),
          hint: 'Substitute $V_{GS} = -I_D R_S$ into the square law and solve the quadratic. Take the smaller root: the larger one would put $V_{GS}$ beyond $V_{GS(off)}$, where no current flows. Working in mA and kΩ keeps the numbers simple.',
          solution: [
            'With $I_D$ in mA and $R_S$ = ' + R + ' kΩ: $I_D = ' + I + '(1 - ' + r3(a) + ' I_D)^2$.',
            'Expanded: $' + r3(A) + ' I_D^2 - ' + r3(-B) + ' I_D + ' + I + ' = 0$.',
            'Quadratic formula, smaller root: $I_D$ = ' + (askV ? r3(x) + ' mA' : '**' + r3(x) + ' mA**') + ' (the other root, ' + r3((-B + Math.sqrt(disc)) / (2 * A)) + ' mA, would put $V_{GS}$ beyond $V_{GS(off)}$, where the JFET is cut off).',
            '$V_{GS} = -I_D R_S$ = ' + (askV ? '**−' + r3(Math.abs(VGS)) + ' V**' : '−' + r3(Math.abs(VGS)) + ' V') + '.',
          ],
        };
      }
    },
  });

  /* ============================================================ thyristors */
  EL.exercise({
    id: 'scr-average-voltage', subcategory: 'semiconductors', lesson: 'thyristors',
    title: 'SCR phase control: average voltage',
    description: 'Find the average load voltage of a half-wave SCR controller from the firing angle.',
    difficulty: 2,
    generate(rng) {
      const Vrms = rng.pick([9, 12, 18, 24, 48, 120]);
      const a = rng.pick([0, 30, 45, 60, 75, 90, 105, 120, 135, 150]);
      const Vm = Math.SQRT2 * Vrms;
      const Vavg = (Vm / (2 * Math.PI)) * (1 + Math.cos(deg(a)));
      return {
        type: 'numeric',
        q: 'A half-wave SCR phase controller runs from ' + Vrms + ' V RMS into a resistive load. The SCR is fired at α = ' + a + '°. What is the average (DC) load voltage?',
        answer: Vavg, unit: 'V', tolerance: 0.02,
        calc: [{ expr: X`sqrt(2)*${Vrms}`, label: '$V_m$' }, { expr: X`Ans/(2*pi)*(1+cos(${a}))`, label: '$V_{avg}$' }],
        hint: '$V_{avg} = \\frac{V_m}{2\\pi}(1 + \\cos\\alpha)$ with $V_m = \\sqrt{2}\\,V_{rms}$.',
        solution: [
          '$V_m = \\sqrt{2} \\times ' + Vrms + ' = ' + r3(Vm) + '$ V.',
          '$\\cos ' + a + '° = ' + sg(Math.cos(deg(a))) + '$.',
          '$V_{avg} = \\frac{' + r3(Vm) + '}{2\\pi}(1' + term(Math.cos(deg(a))) + ')$ = **' + r3(Vavg) + ' V** (conduction angle ' + (180 - a) + '°).',
        ],
      };
    },
  });

  EL.exercise({
    id: 'triac-power-fraction', subcategory: 'semiconductors', lesson: 'thyristors',
    title: 'Triac phase control: load power',
    description: 'Find the power a triac controller delivers to a resistive load at a given firing angle.',
    difficulty: 2,
    generate(rng) {
      const P = rng.pick([40, 60, 75, 100, 500, 1000, 1500]);
      const a = rng.pick([30, 45, 60, 72, 90, 108, 120, 135]);
      const ar = deg(a);
      const f = 1 - ar / Math.PI + Math.sin(2 * ar) / (2 * Math.PI);
      const what = P <= 100 ? 'a ' + P + ' W lamp' : 'a ' + P + ' W heater';
      return {
        type: 'numeric',
        q: 'A triac controls ' + what + ' (rated at the line voltage; assume its resistance is constant). The firing angle is ' + a + '°. What power does it take?',
        answer: P * f, unit: 'W', tolerance: 0.02,
        calc: [{ expr: X`1-${a}/180+sin(2*${a})/(2*pi)`, label: 'Power fraction (α/π = α°/180)', eng: false }, { expr: X`${P}*Ans`, label: '$P$' }],
        hint: '$P = P_{full}(1 - \\alpha/\\pi + \\sin 2\\alpha / 2\\pi)$ with α in radians.',
        solution: [
          'α = ' + a + '° = ' + r3(ar) + ' rad, so $\\alpha/\\pi = ' + r3(ar / Math.PI) + '$ and $\\sin 2\\alpha/2\\pi = ' + sg(Math.sin(2 * ar)) + '/6.283 = ' + sg(Math.sin(2 * ar) / (2 * Math.PI)) + '$.',
          'Fraction $= 1 - ' + r3(ar / Math.PI) + term(Math.sin(2 * ar) / (2 * Math.PI)) + ' = ' + r3(f) + '$.',
          '$P = ' + r3(f) + ' \\times ' + P + '$ = **' + r3(P * f) + ' W**.',
        ],
      };
    },
  });
})();
