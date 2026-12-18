/* Practice generators for practical electronics (content/analog/practical): shock current, GFCI residual current,
 * bleeder resistors, PCB traces, bench supplies, counters, function generators and measurement uncertainty. */
(function () {
  'use strict';
  const X = EL.calc.expr;
  const K = EL.practicalKit;
  const s3 = (v) => String(Number(v.toPrecision(3)));
  const s4 = (v) => String(Number(v.toPrecision(4)));
  /** A whole number or one decimal, with US thousands separators: 327,680 or 3,276.8. */
  const grp = (v) => Number(v.toFixed(1)).toLocaleString('en-US', { maximumFractionDigits: 1 });
  /** Draw until ok() accepts, so every problem is clear-cut. */
  function draw(make, ok) {
    let p;
    for (let i = 0; i < 80; i++) {
      p = make();
      if (ok(p)) return p;
    }
    return p;
  }

  /* ================================================================ electrical safety */
  EL.exercise({
    id: 'shock-current', subcategory: 'practical', lesson: 'electrical-safety',
    title: 'Current through the body',
    description: 'Add the skin and body resistances in series and use Ohm’s law to find the shock current or the touch voltage.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const SCEN = [
        { s: 'dry hands gripping firmly', lo: 1000, hi: 3000 },
        { s: 'sweaty hands', lo: 500, hi: 1200 },
        { s: 'wet hands', lo: 250, hi: 600 },
      ];
      const sc = rng.pick(SCEN);
      const Rc = Math.round(rng.range(sc.lo, sc.hi, 50));
      const Rin = rng.pick([500, 550, 600, 650, 700, 750]);
      const feet = rng.bool(0.4);
      const R2 = feet ? rng.pick([500, 800, 1000, 1500, 2000]) : Rc;
      const Z = Rc + Rin + R2;
      const path = feet ? 'from one hand to both feet (bare feet on a damp floor, about ' + ohm(R2) + ' through the feet and floor)' : 'from one hand to the other';
      if (rng.bool(0.7)) {
        const V = rng.pick([24, 48, 50, 120, 120, 120, 208, 240, 277]);
        const I = V / Z;
        const eff = K.body.effect(I, true, 1);
        return {
          type: 'numeric',
          q: 'With ' + sc.s + ', each hand contact is about ' + ohm(Rc) + ' and the inside of the body about ' + ohm(Rin) + '. What current flows ' + path + ' when the person touches ' + V + ' V AC?',
          answer: I, unit: 'A', tolerance: 0.02,
          calc: X`${V}/(${Rc}+${Rin}+${R2})`,
          hint: 'The contacts and the inside of the body are in series. Add them, then use Ohm’s law.',
          solution: [
            'Total resistance: $Z$ = ' + ohm(Rc) + ' + ' + ohm(Rin) + ' + ' + ohm(R2) + ' = ' + ohm(Z) + '.',
            '$I = V/Z$ = ' + V + ' V / ' + ohm(Z) + ' = **' + fmt(I, 'A') + '**.',
            'For a 60 Hz shock lasting a second or more that is in the “' + eff.name.toLowerCase() + '” range: ' + eff.text + '.',
            (V === 120 ? '120 V is ordinary US outlet voltage, and it can kill. ' : '') + 'The resistances are rough figures: with wetter skin, a cut or a firmer grip the current is several times larger, so no result here makes a voltage safe to touch.',
          ],
        };
      }
      const I = rng.pick([0.005, 0.01, 0.03, 0.05, 0.1]);
      const V = I * Z;
      return {
        type: 'numeric',
        q: 'With ' + sc.s + ', each hand contact is about ' + ohm(Rc) + ' and the inside of the body about ' + ohm(Rin) + '. What touch voltage would drive ' + fmt(I, 'A') + ' ' + path + '?',
        answer: V, unit: 'V', tolerance: 0.02,
        calc: X`${I}*(${Rc}+${Rin}+${R2})`,
        hint: 'Find the total series resistance, then $V = IZ$.',
        solution: [
          'Total resistance: $Z$ = ' + ohm(Rc) + ' + ' + ohm(Rin) + ' + ' + ohm(R2) + ' = ' + ohm(Z) + '.',
          '$V = IZ$ = ' + fmt(I, 'A') + ' × ' + ohm(Z) + ' = **' + fmt(V, 'V') + '**.',
          'Real body resistance falls as the voltage rises, so treat this as a rough guide, not a safe limit.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'rcd-residual', subcategory: 'practical', lesson: 'electrical-safety',
    title: 'Residual current and the GFCI',
    description: 'Find the residual current a GFCI sees from the hot and neutral currents, or how much leakage to ground a circuit can carry before nuisance trips. A GFCI trips at about 5 mA: it must trip by 6 mA and must not trip below 4 mA.',
    difficulty: 2,
    generate(rng, { fmt }) {
      const v = rng.int(0, 2);
      if (v === 0) {
        const load = rng.range(0.5, 12, 0.01);
        const leakmA = rng.pick([1, 2, 3, 5, 7, 9, 12, 20, 35, 60, 90]);
        const IN = Number(load.toFixed(2)), IL = Number((IN + leakmA / 1000).toFixed(3));
        const res = IL - IN;
        const verdict = leakmA >= 6 ? 'At or above 6 mA a GFCI must trip.' : leakmA >= 4 ? 'Between 4 and 6 mA a GFCI may or may not trip: its trip level is about 5 mA.' : 'Below 4 mA a GFCI must stay closed.';
        return {
          type: 'numeric',
          q: 'A sensitive clamp meter around each conductor of a 120 V circuit reads ' + IL.toFixed(3) + ' A in the hot wire and ' + IN.toFixed(3) + ' A in the neutral. What residual current does the circuit’s GFCI see?',
          answer: res, unit: 'A', tolerance: 0.02,
          calc: X`${IL}-${IN}`,
          hint: 'A GFCI responds to the difference between the hot and neutral currents.',
          solution: ['$I_{\\Delta} = I_{hot} - I_N$ = ' + IL.toFixed(3) + ' − ' + IN.toFixed(3) + ' = **' + fmt(res, 'A') + '**. This much is returning by another path, such as the ground wire or a person.', verdict],
        };
      }
      if (v === 1) {
        // none of these divides 4 mA exactly, so the answer never sits on the limit
        const leak = rng.pick([0.3, 0.35, 0.45, 0.6, 0.7, 0.75, 0.9, 1.1, 1.2, 1.5, 1.8]);
        const limit = 4;
        const n = Math.floor(limit / leak + 1e-9);
        return {
          type: 'numeric',
          q: 'Each computer on an office circuit leaks ' + leak + ' mA to the ground wire through its power-line filter. The circuit is protected by a GFCI, which must not trip below 4 mA but may trip at anything above that. To avoid nuisance trips, how many computers at most should share it?',
          answer: n, tolerance: 0,
          calc: { expr: X`${limit}/${leak}`, round: 'down', label: 'Computers' },
          hint: 'Keep the total leakage below the 4 mA at which a GFCI is first allowed to trip.',
          solution: ['The leakage currents add, and the total must stay below 4 mA.', '4 / ' + leak + ' = ' + s3(limit / leak) + ', rounded down: **' + n + ' computer' + (n === 1 ? '' : 's') + '**.', 'This small, normal leakage flows in the ground wire, which is one reason that wire must never be cut or left off.'],
        };
      }
      const V = 120; // hot to ground, on a 120 V circuit and on each leg of a 240 V circuit
      const two = rng.bool(0.25);
      const Z = rng.pick([900, 1000, 1200, 1500, 2000, 3000, 5000, 10000, 25000, 40000]);
      const load = rng.range(1, 10, 0.5);
      const Ib = V / Z;
      const circuit = two ? 'a 240 V circuit, whose two hot wires are each 120 V from ground' : 'a 120 V circuit';
      const after = Ib >= 0.006 ? 'A GFCI must trip at this current, and most open within a few hundredths of a second. The person still feels the shock: the GFCI shortens it, it does not prevent it.' : Ib >= 0.004 ? 'Between 4 and 6 mA a GFCI may or may not trip.' : 'That is below 4 mA, so the GFCI stays closed and the current flows for as long as the person stays in contact.';
      return {
        type: 'numeric',
        q: 'A heater draws ' + load + ' A from ' + circuit + '. A person standing on a grounded floor touches ' + (two ? 'one hot terminal' : 'the hot terminal') + '; the path through them to ground is ' + fmt(Z, 'Ω') + '. What residual current does the GFCI see?',
        answer: Ib, unit: 'A', tolerance: 0.02,
        calc: X`${V}/${Z}`,
        hint: 'The heater current goes out and comes back through the GFCI. Only the current through the person, driven by 120 V to ground, is missing from the return.',
        solution: ['The person’s current: $V/Z$ = ' + V + ' V / ' + fmt(Z, 'Ω') + ' = ' + fmt(Ib, 'A') + '.', 'The heater’s ' + load + ' A cancels in the core, so the residual is just the person’s current: **' + fmt(Ib, 'A') + '**. ' + after],
      };
    },
  });

  EL.exercise({
    id: 'bleeder-discharge', subcategory: 'practical', lesson: 'electrical-safety',
    title: 'Stored charge and bleeder resistors',
    description: 'Energy stored in a capacitor, the power a bleeder wastes, and how long it takes to discharge the capacitor to a safe voltage.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const C = rng.pick([100, 220, 330, 470, 680, 1000, 2200]) * 1e-6;
      const V0 = rng.pick([160, 170, 200, 300, 340, 400, 450]);
      const R = rng.pick([10e3, 22e3, 33e3, 47e3, 68e3, 100e3, 150e3, 220e3]);
      const cap = fmt(C, 'F');
      const v = rng.int(0, 2);
      if (v === 0) {
        const E = 0.5 * C * V0 * V0;
        return {
          type: 'numeric',
          q: 'How much energy does a ' + cap + ' capacitor hold when it is charged to ' + V0 + ' V?',
          answer: E, unit: 'J', tolerance: 0.02,
          calc: X`0.5*${C}*${V0}^2`,
          hint: '$E = \\tfrac12 CV^2$.',
          solution: ['$E = \\tfrac12 CV^2$ = 0.5 × ' + cap + ' × (' + V0 + ' V)² = **' + fmt(E, 'J') + '**.', E > 1 ? 'More than a joule: this can give a dangerous shock and a nasty burn.' : 'Even this can give a painful shock.'],
        };
      }
      if (v === 1) {
        const P = (V0 * V0) / R;
        return {
          type: 'numeric',
          q: 'A ' + ohm(R) + ' bleeder resistor sits across a capacitor that runs at ' + V0 + ' V. How much power does it dissipate in normal use?',
          answer: P, unit: 'W', tolerance: 0.02,
          calc: X`${V0}^2/${R}`,
          hint: 'The full capacitor voltage is across the bleeder: $P = V^2/R$.',
          solution: ['$P = V^2/R$ = ' + V0 + '² / ' + ohm(R) + ' = **' + fmt(P, 'W') + '**.', 'Choose a resistor rated for at least twice that, and one rated for the voltage too.'],
        };
      }
      const Vt = rng.pick([50, 36, 30, 25, 12]);
      const t = R * C * Math.log(V0 / Vt);
      return {
        type: 'numeric',
        q: 'A ' + cap + ' capacitor is at ' + V0 + ' V when the equipment is switched off, and a ' + ohm(R) + ' bleeder is fitted across it. How long until the voltage falls to ' + Vt + ' V?',
        answer: t, unit: 's', tolerance: 0.02,
        calc: [{ expr: X`${R}*${C}`, label: 'τ = RC', unit: 's' }, { expr: X`Ans*ln(${V0}/${Vt})`, label: 't', unit: 's' }],
        hint: '$v = V_0e^{-t/RC}$, so $t = RC\\ln(V_0/v)$.',
        solution: ['Time constant: $RC$ = ' + ohm(R) + ' × ' + cap + ' = ' + fmt(R * C, 's') + '.', '$t = RC\\ln(V_0/v)$ = ' + fmt(R * C, 's') + ' × ln(' + V0 + '/' + Vt + ') = ' + fmt(R * C, 's') + ' × ' + s3(Math.log(V0 / Vt)) + ' = **' + fmt(t, 's') + '**.', 'Even then, measure before touching: bleeders can fail open.'],
      };
    },
  });

  /* ================================================================ building circuits */
  const MIL = 0.0254; // mm per mil
  EL.exercise({
    id: 'pcb-trace-width', subcategory: 'practical', lesson: 'building-circuits',
    title: 'PCB trace width for a current',
    description: 'Use the IPC-2221 fit I = kΔT^0.44 A^0.725 to size a trace for a current, or find the current a trace can carry.',
    difficulty: 3,
    generate(rng, { fmt }) {
      const p = draw(() => {
        const outer = rng.bool(0.7);
        const k = outer ? 0.048 : 0.024;
        const oz = rng.pick([1, 1, 2]);
        const dT = rng.pick([10, 10, 20, 30]);
        const I = rng.pick([0.5, 1, 1.5, 2, 3, 4, 5]);
        const A = Math.pow(I / (k * Math.pow(dT, 0.44)), 1 / 0.725);
        return { outer, k, oz, dT, I, A, wmil: A / (1.378 * oz) };
      }, (p) => p.wmil * MIL >= 0.15 && p.wmil * MIL <= 6);
      const { outer, k, oz, dT } = p;
      const layer = (outer ? 'an outer' : 'an inner') + ' layer of ' + oz + ' oz copper';
      if (rng.bool(0.65)) {
        const { I, A, wmil } = p;
        const w = wmil * MIL;
        return {
          type: 'numeric',
          q: 'A trace on ' + layer + ' must carry ' + I + ' A with a temperature rise of no more than ' + dT + ' °C. Using $I = k\\,\\Delta T^{0.44}A^{0.725}$ (k = ' + k + ', A in mil²; 1 oz copper is 1.378 mil thick), how wide must it be, in millimeters?',
          answer: w, unit: 'mm', tolerance: 0.03,
          calc: [
            { expr: X`(${I}/(${k}*${dT}^0.44))^(1/0.725)`, label: 'A', unit: 'mil²', eng: false },
            { expr: X`Ans/(1.378*${oz})`, label: 'w', unit: 'mil', eng: false },
            { expr: 'Ans*0.0254', label: 'w', unit: 'mm', eng: false },
          ],
          hint: 'Solve for the cross-section $A$ first, then divide by the copper thickness to get the width in mils.',
          solution: [
            '$k\\,\\Delta T^{0.44}$ = ' + k + ' × ' + dT + '^0.44 = ' + s3(k * Math.pow(dT, 0.44)) + '.',
            '$A = (I/(k\\Delta T^{0.44}))^{1/0.725}$ = (' + I + ' / ' + s3(k * Math.pow(dT, 0.44)) + ')^1.379 = ' + s3(A) + ' mil².',
            'Width: ' + s3(A) + ' / (1.378 × ' + oz + ') = ' + s3(wmil) + ' mil = **' + s3(w) + ' mm**.',
          ],
        };
      }
      const w = rng.pick([0.2, 0.25, 0.3, 0.4, 0.5, 0.8, 1, 1.5, 2]);
      const A = (w / MIL) * 1.378 * oz;
      const I = k * Math.pow(dT, 0.44) * Math.pow(A, 0.725);
      return {
        type: 'numeric',
        q: 'A ' + w + ' mm wide trace is on ' + layer + '. Using $I = k\\,\\Delta T^{0.44}A^{0.725}$ (k = ' + k + ', A in mil²; 1 oz copper is 1.378 mil thick; 1 mil = 0.0254 mm), what current can it carry for a ' + dT + ' °C rise?',
        answer: I, unit: 'A', tolerance: 0.03,
        calc: [
          { expr: X`${w}/0.0254*1.378*${oz}`, label: 'A', unit: 'mil²', eng: false },
          { expr: X`${k}*${dT}^0.44*Ans^0.725`, label: 'I', unit: 'A' },
        ],
        hint: 'Convert the width to mils and multiply by the thickness to get the cross-section in mil².',
        solution: [
          'Width: ' + w + ' / 0.0254 = ' + s3(w / MIL) + ' mil. Cross-section: ' + s3(w / MIL) + ' × 1.378 × ' + oz + ' = ' + s3(A) + ' mil².',
          '$I$ = ' + k + ' × ' + dT + '^0.44 × ' + s3(A) + '^0.725 = **' + fmt(I, 'A') + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'trace-resistance', subcategory: 'practical', lesson: 'building-circuits',
    title: 'Resistance and voltage drop of a PCB trace',
    description: 'A trace is a thin copper strip: R = ρL/(wt). Find its resistance, the voltage it drops or the power it wastes.',
    difficulty: 2,
    generate(rng, { fmt }) {
      const rho = 1.72e-8;
      const oz = rng.pick([1, 1, 2, 0.5]);
      const t = 35e-6 * oz;
      const L = rng.pick([20, 30, 50, 80, 100, 150, 200, 300]) * 1e-3;
      const w = rng.pick([0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 1, 2, 3]) * 1e-3;
      const R = (rho * L) / (w * t);
      const I = rng.pick([0.1, 0.2, 0.5, 1, 2, 3]);
      const desc = 'A PCB trace is ' + s3(w * 1e3) + ' mm wide and ' + s3(L * 1e3) + ' mm long, in ' + oz + ' oz copper (' + s3(t * 1e6) + ' µm thick; ρ = 1.72 × 10⁻⁸ Ω m).';
      const v = rng.int(0, 2);
      const stepR = '$R = \\rho L/(wt)$ = 1.72 × 10⁻⁸ Ω m × ' + s3(L) + ' m / (' + s3(w * 1e3) + ' × 10⁻³ m × ' + s3(t * 1e6) + ' × 10⁻⁶ m) = ' + fmt(R, 'Ω') + '.';
      const cR = { expr: X`1.72e-8*${L}/(${w}*${t})`, label: 'R', unit: 'Ω' };
      if (v === 0) return { type: 'numeric', q: desc + ' What is its resistance?', answer: R, unit: 'Ω', tolerance: 0.02, calc: X`1.72e-8*${L}/(${w}*${t})`, hint: 'Cross-section = width × thickness, all in meters.', solution: [stepR.replace(fmt(R, 'Ω') + '.', '**' + fmt(R, 'Ω') + '**.')] };
      if (v === 1) return { type: 'numeric', q: desc + ' It carries ' + I + ' A. What voltage does it drop?', answer: I * R, unit: 'V', tolerance: 0.02, calc: [cR, { expr: X`${I}*Ans`, label: 'V', unit: 'V' }], hint: 'Find R first, then V = IR.', solution: [stepR, '$V = IR$ = ' + I + ' × ' + fmt(R, 'Ω') + ' = **' + fmt(I * R, 'V') + '**.'] };
      return { type: 'numeric', q: desc + ' It carries ' + I + ' A. How much power does it turn into heat?', answer: I * I * R, unit: 'W', tolerance: 0.02, calc: [cR, { expr: X`${I}^2*Ans`, label: 'P', unit: 'W' }], hint: 'Find R first, then P = I²R.', solution: [stepR, '$P = I^2R$ = ' + I + '² × ' + fmt(R, 'Ω') + ' = **' + fmt(I * I * R, 'W') + '**.'] };
    },
  });

  /* ================================================================ bench instruments */
  EL.exercise({
    id: 'supply-cvcc', subcategory: 'practical', lesson: 'bench-instruments',
    title: 'Bench supply: CV or CC?',
    description: 'Given the voltage setting, the current limit and the load, decide the supply’s mode and find what it delivers.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const p = draw(() => {
        const Vset = rng.pick([3.3, 5, 9, 12, 15, 18, 24]);
        const Ilim = rng.pick([0.05, 0.1, 0.2, 0.25, 0.5, 1, 1.5, 2]);
        const RL = rng.resistor(4.7, 2200, 'E12');
        return { Vset, Ilim, RL, Rc: Vset / Ilim };
      }, (p) => Math.abs(Math.log(p.RL / p.Rc)) > 0.15);
      const cv = p.RL > p.Rc;
      const V = cv ? p.Vset : p.Ilim * p.RL;
      const I = cv ? p.Vset / p.RL : p.Ilim;
      const askV = rng.bool();
      const q = 'A bench supply is set to ' + fmt(p.Vset, 'V') + ' with its current limit at ' + fmt(p.Ilim, 'A') + '. Its load is a resistor of ' + ohm(p.RL) + '. What ' + (askV ? 'voltage appears across the resistor' : 'current flows') + '?';
      const sol = [
        'Crossover: $R_c = V_{set}/I_{lim}$ = ' + fmt(p.Vset, 'V') + ' / ' + fmt(p.Ilim, 'A') + ' = ' + ohm(p.Rc) + '.',
        cv
          ? ohm(p.RL) + ' is above $R_c$, so the supply is in **CV**: $V$ = ' + fmt(p.Vset, 'V') + ' and $I = V/R_L$ = ' + fmt(I, 'A') + '.'
          : ohm(p.RL) + ' is below $R_c$, so the supply is in **CC**: $I$ = ' + fmt(p.Ilim, 'A') + ' and $V = I_{lim}R_L$ = ' + fmt(V, 'V') + '.',
        'Answer: **' + (askV ? fmt(V, 'V') : fmt(I, 'A')) + '**.',
      ];
      return {
        type: 'numeric', q,
        answer: askV ? V : I, unit: askV ? 'V' : 'A', tolerance: 0.02,
        calc: askV ? (cv ? X`${p.Vset}` : X`${p.Ilim}*${p.RL}`) : cv ? X`${p.Vset}/${p.RL}` : X`${p.Ilim}`,
        hint: 'Compare the load with the crossover resistance $V_{set}/I_{lim}$.',
        solution: sol,
      };
    },
  });

  EL.exercise({
    id: 'counter-resolution', subcategory: 'practical', lesson: 'bench-instruments',
    title: 'Counter resolution, gate time and accuracy',
    description: 'The ±1 count of a gated counter, the gate time a resolution needs, and the total uncertainty with a timebase error.',
    difficulty: 2,
    generate(rng, { fmt }) {
      const v = rng.int(0, 3);
      const gates = [0.01, 0.1, 1, 10];
      const gname = (T) => (T >= 1 ? T + ' s' : T * 1000 + ' ms');
      if (v === 0) {
        const T = rng.pick(gates);
        return {
          type: 'numeric',
          q: 'A conventional (gated) frequency counter is set to a ' + gname(T) + ' gate time. What is its resolution, the ±1 count, in hertz?',
          answer: 1 / T, unit: 'Hz', tolerance: 0.01,
          calc: X`1/${T}`,
          hint: 'One count in the gate time.',
          solution: ['Resolution = $1/T_{gate}$ = 1 / ' + gname(T) + ' = **' + fmt(1 / T, 'Hz') + '**.'],
        };
      }
      if (v === 1) {
        const r = rng.pick([0.01, 0.1, 0.5, 1, 10, 100]);
        return {
          type: 'numeric',
          q: 'What gate time does a conventional counter need to resolve ' + fmt(r, 'Hz') + '?',
          answer: 1 / r, unit: 's', tolerance: 0.01,
          calc: X`1/${r}`,
          hint: 'Resolution = 1/T_gate.',
          solution: ['$T_{gate} = 1/\\text{resolution}$ = 1 / ' + fmt(r, 'Hz') + ' = **' + fmt(1 / r, 's') + '**.'],
        };
      }
      if (v === 2) {
        const f = rng.pick([60, 120, 440, 1000, 32768, 1e5, 1e6]);
        const T = rng.pick([0.1, 1, 10]);
        const pct = 100 / (f * T);
        return {
          type: 'numeric',
          q: 'A conventional counter with a ' + gname(T) + ' gate measures a ' + fmt(f, 'Hz') + ' signal. What is the ±1 count as a percentage of the reading?',
          answer: pct, unit: '%', tolerance: 0.02,
          calc: X`100/(${f}*${T})`,
          hint: 'The count is about f × T; one count out of that.',
          solution: ['The gate counts about $fT$ = ' + grp(f * T) + ' cycles.', 'One count in that is 100 / ' + grp(f * T) + ' = **' + s3(pct) + ' %**. ' + (pct > 0.1 ? 'A reciprocal counter would do far better here.' : '')],
        };
      }
      const f = rng.pick([1e6, 4e6, 10e6, 16e6, 25e6, 50e6]);
      const T = rng.pick([0.1, 1, 10]);
      const ppm = rng.pick([0.5, 1, 2, 5, 10, 20]);
      const d = 1 / T + ppm * 1e-6 * f;
      return {
        type: 'numeric',
        q: 'A conventional counter with a ' + gname(T) + ' gate and a timebase accurate to ±' + ppm + ' ppm measures a signal near ' + fmt(f, 'Hz') + '. What is the worst-case uncertainty of the reading, in hertz?',
        answer: d, unit: 'Hz', tolerance: 0.02,
        calc: X`1/${T}+${ppm}e-6*${f}`,
        hint: 'Add the ±1 count (1/T) and the timebase error (ppm × f).',
        solution: ['±1 count: 1 / ' + gname(T) + ' = ' + fmt(1 / T, 'Hz') + '.', 'Timebase: ' + ppm + ' × 10⁻⁶ × ' + fmt(f, 'Hz') + ' = ' + fmt(ppm * 1e-6 * f, 'Hz') + '.', 'Worst case: **±' + fmt(d, 'Hz') + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'fgen-load-amplitude', subcategory: 'practical', lesson: 'bench-instruments',
    title: 'Function generator into a load',
    description: 'A generator is an EMF behind 50 Ω whose display assumes a 50 Ω load: find the amplitude at a load, or the setting that gives a wanted amplitude.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const v = rng.int(0, 2);
      const Vd = rng.pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5]);
      if (v === 0) {
        const RL = rng.pick([10, 25, 75, 100, 150, 300, 600, 1000, 1e6]);
        const Vl = (2 * Vd * RL) / (RL + 50);
        return {
          type: 'numeric',
          q: 'A function generator with a 50 Ω output is in its default mode (display assumes a 50 Ω load) and is set to ' + Vd + ' Vpp. What peak-to-peak amplitude appears across a ' + (RL >= 1e6 ? '1 MΩ scope input' : ohm(RL) + ' load') + '?',
          answer: Vl, unit: 'V', tolerance: 0.02,
          calc: X`2*${Vd}*${RL}/(${RL}+50)`,
          hint: 'Inside, the EMF is twice the display. Then divide between 50 Ω and the load.',
          solution: ['EMF = 2 × ' + Vd + ' = ' + 2 * Vd + ' Vpp.', '$V_{load}$ = ' + 2 * Vd + ' × ' + (RL >= 1e6 ? '1 MΩ' : ohm(RL)) + ' / (' + (RL >= 1e6 ? '1 MΩ' : ohm(RL)) + ' + 50 Ω) = **' + s3(Vl) + ' Vpp**.'],
        };
      }
      if (v === 1) {
        const want = rng.pick([0.2, 0.5, 1, 2, 3, 5]);
        const set = want / 2;
        return {
          type: 'numeric',
          q: 'You need ' + want + ' Vpp at a scope’s 1 MΩ input. The generator (50 Ω output) is in its default mode, where the display assumes a 50 Ω load. What amplitude should you set on its display?',
          answer: set, unit: 'V', tolerance: 0.02,
          calc: X`${want}*(1e6+50)/(2*1e6)`,
          hint: 'Into a high impedance the output is twice what the display says.',
          solution: ['Into 1 MΩ almost the whole EMF appears, and the EMF is twice the display.', 'Set ' + want + ' / 2 = **' + s3(set) + ' Vpp** (or switch the generator’s load setting to High Z and set ' + want + ' Vpp).'],
        };
      }
      const RL = rng.pick([50, 75, 100, 600]);
      const Vl = (Vd * RL) / (RL + 50);
      return {
        type: 'numeric',
        q: 'A generator with a 50 Ω output has its load setting on “High Z”, so its display shows the open-circuit amplitude: ' + Vd + ' Vpp. What amplitude appears across a ' + ohm(RL) + ' load?',
        answer: Vl, unit: 'V', tolerance: 0.02,
        calc: X`${Vd}*${RL}/(${RL}+50)`,
        hint: 'With the High Z setting the display equals the EMF.',
        solution: ['EMF = ' + Vd + ' Vpp.', '$V_{load}$ = ' + Vd + ' × ' + RL + ' / (' + RL + ' + 50) = **' + s3(Vl) + ' Vpp**.'],
      };
    },
  });

  /* ================================================================ multimeters: errors */
  EL.exercise({
    id: 'measurement-uncertainty', subcategory: 'dc-circuits', lesson: 'multimeters',
    title: 'Percent error and combined uncertainty',
    description: 'Percent error of a reading against a known value, and the worst-case uncertainty of a result calculated from several readings.',
    difficulty: 2,
    generate(rng, { fmt }) {
      const v = rng.int(0, 3);
      if (v === 0) {
        const tru = rng.pick([1.5, 2.5, 5, 9, 10, 12, 15]);
        const meas = Number((tru * (1 + rng.pick([-1, 1]) * rng.pick([0.004, 0.008, 0.012, 0.02, 0.03]))).toFixed(3));
        const pe = (100 * (meas - tru)) / tru;
        return {
          type: 'numeric',
          q: 'A meter reads ' + meas + ' V across a reference source known to be ' + tru + ' V. What is the percent error of the reading? (Give its sign.)',
          answer: pe, unit: '%', tolerance: 0.02,
          calc: X`100*(${meas}-${tru})/${tru}`,
          hint: 'Percent error = 100 × (measured − true) / true.',
          solution: ['Absolute error: ' + meas + ' − ' + tru + ' = ' + s3(meas - tru) + ' V.', 'Percent error: 100 × ' + s3(meas - tru) + ' / ' + tru + ' = **' + s3(pe) + ' %**.'],
        };
      }
      if (v === 1) {
        const a = rng.pick([0.5, 0.8, 1, 1.5, 2]);
        const b = rng.pick([1, 2, 5]);
        return {
          type: 'numeric',
          q: 'You find a current from $I = V/R$, measuring V with a meter good to ±' + a + ' % and using a resistor of ±' + b + ' % tolerance. What is the worst-case relative uncertainty of I?',
          answer: a + b, unit: '%', tolerance: 0.01,
          calc: X`${a}+${b}`,
          hint: 'For a product or a quotient, the relative uncertainties add.',
          solution: ['$I = V/R$ is a quotient, so in the worst case the relative uncertainties add: ' + a + ' % + ' + b + ' % = **' + (a + b) + ' %**.', 'If the two errors are independent, the likely uncertainty is smaller: √(' + a + '² + ' + b + '²) = ' + s3(Math.hypot(a, b)) + ' %.'],
        };
      }
      if (v === 2) {
        const a = rng.pick([0.5, 0.8, 1, 1.5, 2]);
        const b = rng.pick([0.1, 0.5, 1, 2]);
        return {
          type: 'numeric',
          q: 'A resistor’s power is found from $P = V^2/R$. V is measured to ±' + a + ' % and R is known to ±' + b + ' %. What is the worst-case relative uncertainty of P?',
          answer: 2 * a + b, unit: '%', tolerance: 0.01,
          calc: X`2*${a}+${b}`,
          hint: 'A squared quantity doubles its relative uncertainty.',
          solution: ['$V^2$ carries twice the relative uncertainty of $V$: 2 × ' + a + ' % = ' + 2 * a + ' %.', 'Dividing by R adds its ' + b + ' %: **' + (2 * a + b) + ' %** in the worst case.'],
        };
      }
      const V1 = rng.pick([4.82, 5.03, 7.46, 9.12, 11.9]);
      const V2 = rng.pick([1.27, 2.35, 3.31, 3.96]);
      const d1 = rng.pick([0.02, 0.03, 0.05]);
      const d2 = rng.pick([0.01, 0.02, 0.03]);
      return {
        type: 'numeric',
        q: 'Two voltages are measured as ' + V1 + ' ± ' + d1 + ' V and ' + V2 + ' ± ' + d2 + ' V. Their difference is ' + s4(V1 - V2) + ' V. What is the worst-case absolute uncertainty of that difference?',
        answer: d1 + d2, unit: 'V', tolerance: 0.01,
        calc: X`${d1}+${d2}`,
        hint: 'For sums and differences, the absolute uncertainties add, whatever the sign.',
        solution: ['Absolute uncertainties add for a difference too: ' + d1 + ' + ' + d2 + ' = **±' + fmt(d1 + d2, 'V') + '**.', 'As a fraction of the small difference (' + s4(V1 - V2) + ' V) that is ' + s3((100 * (d1 + d2)) / (V1 - V2)) + ' %: subtracting readings makes the relative error grow, and badly so when the two readings are close.'],
      };
    },
  });
})();
