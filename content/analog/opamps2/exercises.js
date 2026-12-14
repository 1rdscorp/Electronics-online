/* Practice generators for summing/difference circuits, comparators and integrators (Stage 3). */
(function () {
  const VSATS = [10, 12, 13, 13.5, 14];
  const CAPS = [10e-9, 15e-9, 22e-9, 33e-9, 47e-9, 68e-9, 100e-9, 150e-9, 220e-9, 330e-9, 470e-9, 680e-9, 1e-6, 2.2e-6, 4.7e-6];
  const capF = (U, c) => U.fmt(c, 'F', { notation: 'engineering' });
  const v1 = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + ' V';
  /** Pick a value with one decimal, magnitude between lo and hi, random sign when signed. */
  const volts = (rng, lo, hi, signed) => {
    const v = Math.round(rng.range(lo, hi) * 10) / 10;
    return signed && rng.bool() ? -v : v;
  };
  /** Draw until ok() accepts, so every problem has a sensible answer. */
  function draw(rng, make, ok) {
    let p;
    for (let i = 0; i < 60; i++) {
      p = make();
      if (ok(p)) return p;
    }
    return p;
  }

  /* ------------------------------------------------------------ summing-difference */
  EL.exercise({
    id: 'summing-amp-output', subcategory: 'op-amps', lesson: 'summing-difference',
    title: 'Output of an inverting summing amplifier',
    description: 'Add the input currents at the summing point and find the output voltage.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const p = draw(rng, () => {
        const n = rng.int(2, 3);
        const R = Array.from({ length: n }, () => rng.resistor(4700, 47000, 'E12'));
        const V = Array.from({ length: n }, () => volts(rng, 0.2, 3, true));
        const Rf = rng.resistor(10000, 100000, 'E12');
        const I = V.map((v, k) => v / R[k]);
        const It = I.reduce((s, x) => s + x, 0);
        return { n, R, V, Rf, I, It, Vout: -It * Rf };
      }, (p) => Math.abs(p.Vout) >= 0.1 && Math.abs(p.Vout) <= 13);
      const { n, R, V, Rf, I, It, Vout } = p;
      const list = R.map((r, k) => '$V_' + (k + 1) + '$ = ' + v1(V[k]) + ' through $R_' + (k + 1) + '$ = ' + ohm(r)).join('; ');
      const sum = V.map((v, k) => EL.calc.expr`${v}/${R[k]}`).join('+');
      return {
        type: 'numeric',
        q: 'An inverting summing amplifier has ' + n + ' inputs: ' + list + '. The feedback resistor is $R_f$ = ' + ohm(Rf) + ' and the op-amp does not saturate. What is $V_{out}$?',
        answer: Vout, unit: 'V', tolerance: 0.02,
        calc: [{ expr: sum, label: 'If = sum of Vk/Rk', eng: false }, { expr: EL.calc.expr`-Ans*${Rf}`, label: 'Vout = −If Rf' }],
        hint: 'Each input current is $V_k/R_k$ into a node held at 0 V; the total flows through $R_f$, and $V_{out} = -I_f R_f$.',
        solution: [
          'Input currents: ' + I.map((x, k) => '$I_' + (k + 1) + '$ = ' + fmt(x, 'A')).join(', ') + '.',
          'They add at the summing point: $I_f$ = ' + fmt(It, 'A') + '.',
          '$V_{out} = -I_f R_f$ = −' + (It < 0 ? '(' + fmt(It, 'A') + ')' : fmt(It, 'A')) + ' × ' + ohm(Rf) + ' = **' + fmt(Vout, 'V') + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'difference-amp-output', subcategory: 'op-amps', lesson: 'summing-difference',
    title: 'Output of a difference amplifier',
    description: 'Matched resistor ratios: amplify the difference, ignore the common level.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const p = draw(rng, () => {
        const R1 = rng.resistor(1000, 22000, 'E12');
        const R2 = rng.resistor(R1 * 1.5, Math.min(R1 * 50, 470000), 'E12');
        const vcm = Math.round(rng.range(0, 5) * 10) / 10;
        const vd = Math.round(rng.range(0.02, 1.5) * 1000) / 1000 * (rng.bool() ? 1 : -1);
        const V1 = Math.round((vcm - vd / 2) * 1000) / 1000, V2 = Math.round((vcm + vd / 2) * 1000) / 1000;
        const G = R2 / R1;
        return { R1, R2, V1, V2, G, Vout: G * (V2 - V1) };
      }, (p) => Math.abs(p.Vout) >= 0.05 && Math.abs(p.Vout) <= 13 && p.R2 > p.R1);
      const { R1, R2, V1, V2, G, Vout } = p;
      return {
        type: 'numeric',
        q: 'A difference amplifier has $R_1 = R_3$ = ' + ohm(R1) + ' and $R_2 = R_4$ = ' + ohm(R2) + '. The inverting side ($R_1$) is at $V_1$ = ' + V1.toFixed(3) + ' V and the non-inverting side ($R_3$) at $V_2$ = ' + V2.toFixed(3) + ' V. What is $V_{out}$?',
        answer: Vout, unit: 'V', tolerance: 0.02,
        calc: [{ expr: EL.calc.expr`${R2}/${R1}`, label: 'Gain R2/R1', eng: false }, { expr: EL.calc.expr`Ans*(${V2}-${V1})`, label: 'Vout = gain × (V2 − V1)' }],
        hint: 'With matched ratios, $V_{out} = (R_2/R_1)(V_2 - V_1)$; the level the inputs share does not matter.',
        solution: [
          'Differential gain: $R_2/R_1$ = ' + ohm(R2) + ' / ' + ohm(R1) + ' = ' + G.toFixed(3).replace(/\.?0+$/, '') + '.',
          'Difference: $V_2 - V_1$ = ' + fmt(V2 - V1, 'V') + '.',
          '$V_{out}$ = ' + G.toFixed(3).replace(/\.?0+$/, '') + ' × ' + fmt(V2 - V1, 'V') + ' = **' + fmt(Vout, 'V') + '**. The common level of about ' + ((V1 + V2) / 2).toFixed(2) + ' V cancels.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'transimpedance-output', subcategory: 'op-amps', lesson: 'summing-difference',
    title: 'Transimpedance amplifier output',
    description: 'A sensor current into the summing point becomes $-I R_f$ at the output.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const p = draw(rng, () => {
        const I = Math.round(rng.range(0.5, 40) * 10) / 10 * 1e-6;
        const into = rng.bool();
        const Rf = rng.resistor(10000, 1000000, 'E12');
        const Iin = into ? I : -I;
        return { I, into, Rf, Iin, Vout: -Iin * Rf };
      }, (p) => Math.abs(p.Vout) >= 0.1 && Math.abs(p.Vout) <= 12);
      const { I, into, Rf, Vout } = p;
      return {
        type: 'numeric',
        q: 'A photodiode ' + (into ? 'pushes' : 'pulls') + ' ' + fmt(I, 'A') + ' ' + (into ? 'into' : 'out of') + ' the summing point of a transimpedance amplifier with $R_f$ = ' + ohm(Rf) + '. What is the output voltage? (Include the sign.)',
        answer: Vout, unit: 'V', tolerance: 0.02,
        calc: into ? EL.calc.expr`-${I}*${Rf}` : EL.calc.expr`${I}*${Rf}`,
        hint: '$V_{out} = -I_{in}R_f$, where $I_{in}$ is the current flowing *into* the node.',
        solution: [
          '$I_{in}$ = ' + fmt(into ? I : -I, 'A') + ' (' + (into ? 'into the node' : 'out of the node, so negative') + ').',
          '$V_{out} = -I_{in}R_f$ = ' + (into ? '−' : '') + fmt(I, 'A') + ' × ' + ohm(Rf) + ' = **' + fmt(Vout, 'V') + '**.',
        ],
      };
    },
  });

  /* ------------------------------------------------------------ comparators */
  EL.exercise({
    id: 'schmitt-trip-points', subcategory: 'op-amps', lesson: 'comparators',
    title: 'Schmitt trigger trip points',
    description: 'Find the upper or lower trip point, or the hysteresis, of an inverting or non-inverting Schmitt trigger.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const inv = rng.bool();
      const Vs = rng.pick(VSATS);
      const p = draw(rng, () => {
        const R1 = rng.resistor(1000, 22000, 'E12');
        const R2 = rng.resistor(R1 * 2.2, Math.min(R1 * 60, 680000), 'E12');
        const B = inv ? R1 / (R1 + R2) : R1 / R2;
        return { R1, R2, B, UTP: B * Vs, LTP: -B * Vs };
      }, (p) => p.R2 > p.R1 * 2 && p.UTP >= 0.1 && p.UTP <= Vs * 0.5);
      const { R1, R2, B, UTP, LTP } = p;
      const ask = rng.pick(['UTP', 'LTP', 'hyst']);
      const ans = ask === 'UTP' ? UTP : ask === 'LTP' ? LTP : UTP - LTP;
      const what = ask === 'UTP' ? 'upper trip point (UTP)' : ask === 'LTP' ? 'lower trip point (LTP)' : 'hysteresis (UTP − LTP)';
      const circuit = inv
        ? 'An inverting Schmitt trigger has the input on the − pin, $R_1$ = ' + ohm(R1) + ' from the + pin to ground and $R_2$ = ' + ohm(R2) + ' from the output to the + pin.'
        : 'A non-inverting Schmitt trigger has the input through $R_1$ = ' + ohm(R1) + ' to the + pin, $R_2$ = ' + ohm(R2) + ' from the output to the + pin, and the − pin grounded.';
      return {
        type: 'numeric',
        q: circuit + ' The output saturates at ±' + Vs + ' V. What is the ' + what + '?',
        answer: ans, unit: 'V', tolerance: 0.02,
        calc: [
          inv ? { expr: EL.calc.expr`${R1}/(${R1}+${R2})`, label: 'B = R1/(R1 + R2)', eng: false } : { expr: EL.calc.expr`${R1}/${R2}`, label: 'R1/R2', eng: false },
          ask === 'UTP' ? { expr: EL.calc.expr`Ans*${Vs}`, label: 'UTP' } : ask === 'LTP' ? { expr: EL.calc.expr`-Ans*${Vs}`, label: 'LTP' } : { expr: EL.calc.expr`2*Ans*${Vs}`, label: 'Hysteresis = UTP − LTP' },
        ],
        hint: inv ? 'The + input sees the fraction $B = R_1/(R_1 + R_2)$ of the output; the trip points are $\\pm B V_{sat}$.' : 'The output switches when $V_+$ passes 0 V; that happens at $V_{in} = \\mp V_{sat} R_1/R_2$.',
        solution: [
          inv ? '$B = R_1/(R_1 + R_2)$ = ' + ohm(R1) + ' / ' + ohm(R1 + R2) + ' = ' + B.toFixed(4) + '.' : 'The trip points are $\\pm V_{sat} R_1/R_2$; $R_1/R_2$ = ' + B.toFixed(4) + '.',
          'UTP = +' + B.toFixed(4) + ' × ' + Vs + ' V = ' + fmt(UTP, 'V') + '; LTP = ' + fmt(LTP, 'V') + '.',
          ask === 'hyst' ? 'Hysteresis = UTP − LTP = **' + fmt(UTP - LTP, 'V') + '**.' : 'So the ' + what + ' is **' + fmt(ans, 'V') + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'comparator-reference', subcategory: 'op-amps', lesson: 'comparators',
    title: 'Comparator with a divider reference',
    description: 'Find the switching level set by a divider, and whether the output is high or low.',
    difficulty: 1,
    generate(rng, { ohm }) {
      const Vs = rng.pick([5, 9, 12, 15]);
      const p = draw(rng, () => {
        const Ra = rng.resistor(1000, 47000, 'E12');
        const Rb = rng.resistor(1000, 47000, 'E12');
        return { Ra, Rb, Vref: (Vs * Rb) / (Ra + Rb) };
      }, (p) => p.Vref > 0.3 && p.Vref < Vs - 0.3);
      const { Ra, Rb, Vref } = p;
      return {
        type: 'numeric',
        q: 'A comparator’s − input is fed from a divider across ' + Vs + ' V: $R_A$ = ' + ohm(Ra) + ' on top and $R_B$ = ' + ohm(Rb) + ' to ground. The signal goes to the + input. Above what input voltage is the output high?',
        answer: Vref, unit: 'V', tolerance: 0.02, calc: EL.calc.expr`${Vs}*${Rb}/(${Ra}+${Rb})`,
        hint: 'The output is high when $V_+ > V_-$, and $V_-$ is the divider voltage $V_S R_B/(R_A + R_B)$.',
        solution: [
          '$V_{ref} = V_S R_B/(R_A + R_B)$ = ' + Vs + ' × ' + ohm(Rb) + ' / ' + ohm(Ra + Rb) + ' = **' + Vref.toFixed(3) + ' V**.',
          'The output goes high when the input rises above ' + Vref.toFixed(2) + ' V and low when it falls below.',
        ],
      };
    },
  });

  /* ------------------------------------------------------------ integrators and differentiators */
  EL.exercise({
    id: 'integrator-ramp-time', subcategory: 'op-amps', lesson: 'integrator-differentiator',
    title: 'Integrator: time to saturation',
    description: 'A steady input makes the output ramp at $V_{in}/(R C)$; find when it reaches the rail.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const Vs = rng.pick(VSATS);
      const p = draw(rng, () => {
        const R = rng.resistor(1000, 470000, 'E12');
        const C = rng.pick(CAPS);
        const Vin = volts(rng, 0.1, 2, true);
        const rate = -Vin / (R * C);
        return { R, C, Vin, rate, t: Vs / Math.abs(rate) };
      }, (p) => p.t >= 1e-3 && p.t <= 60 && Math.abs(p.Vin) >= 0.1);
      const { R, C, Vin, rate, t } = p;
      return {
        type: 'numeric',
        q: 'An integrator has $R$ = ' + ohm(R) + ' and $C$ = ' + capF(EL.util, C) + '. Its output starts at 0 V and saturates at ±' + Vs + ' V. A steady ' + v1(Vin) + ' is applied. How long does the output take to reach the rail?',
        answer: t, unit: 's', tolerance: 0.02,
        calc: [
          { expr: EL.calc.expr`${R}*${C}`, label: 'RC' },
          { expr: EL.calc.expr`${Math.abs(Vin)}/Ans`, label: 'Ramp rate (size), V/s', eng: false },
          { expr: EL.calc.expr`${Vs}/Ans`, label: 'Time to the rail' },
        ],
        hint: 'The output changes at $V_{in}/(R C)$ volts per second. Divide the distance to the rail by that rate.',
        solution: [
          '$R C$ = ' + ohm(R) + ' × ' + capF(EL.util, C) + ' = ' + fmt(R * C, 's') + '.',
          'Rate: $-V_{in}/(R C)$ = ' + fmt(rate, 'V/s') + ' (the output ramps ' + (rate < 0 ? 'down' : 'up') + ').',
          'Time to cover ' + Vs + ' V: ' + Vs + ' V / ' + fmt(Math.abs(rate), 'V/s') + ' = **' + fmt(t, 's') + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'integrator-triangle-pp', subcategory: 'op-amps', lesson: 'integrator-differentiator',
    title: 'Integrator: square in, triangle out',
    description: 'Find the peak-to-peak triangle an integrator makes from a square wave.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const p = draw(rng, () => {
        const R = rng.resistor(1000, 100000, 'E12');
        const C = rng.pick(CAPS);
        const Vp = rng.pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5]);
        const f = rng.pick([50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000]);
        return { R, C, Vp, f, pp: Vp / (2 * f * R * C) };
      }, (p) => p.pp >= 0.1 && p.pp <= 20);
      const { R, C, Vp, f, pp } = p;
      return {
        type: 'numeric',
        q: 'A square wave that switches between +' + Vp + ' V and −' + Vp + ' V at ' + fmt(f, 'Hz') + ' drives an integrator with $R$ = ' + ohm(R) + ' and $C$ = ' + capF(EL.util, C) + '. The output is a triangle that does not saturate. What is its peak-to-peak value?',
        answer: pp, unit: 'V', tolerance: 0.02,
        calc: [
          { expr: EL.calc.expr`${R}*${C}`, label: 'RC', eng: false },
          { expr: EL.calc.expr`${Vp}/Ans`, label: 'Ramp rate, V/s', eng: false },
          { expr: EL.calc.expr`Ans/(2*${f})`, label: 'p-p = rate × T/2' },
        ],
        hint: 'Each half of the square lasts $T/2$ and makes a straight ramp at $V_p/(R C)$.',
        solution: [
          '$R C$ = ' + fmt(R * C, 's') + '; ramp rate = ' + Vp + ' V / ' + fmt(R * C, 's') + ' = ' + fmt(Vp / (R * C), 'V/s') + '.',
          'Each ramp lasts $T/2$ = ' + fmt(1 / (2 * f), 's') + '.',
          '$V_{out(p-p)}$ = rate × $T/2$ = **' + fmt(pp, 'V') + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'differentiator-ramp-output', subcategory: 'op-amps', lesson: 'integrator-differentiator',
    title: 'Differentiator: output for a ramp',
    description: 'A steady slope in gives a steady level out: $V_{out} = -R C \\cdot \\Delta V_{in}/\\Delta t$.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const p = draw(rng, () => {
        const R = rng.resistor(1000, 100000, 'E12');
        const C = rng.pick(CAPS);
        const slope = rng.pick([0.1, 0.2, 0.5, 1, 2, 5, 10]) * (rng.bool() ? 1 : -1); // V per ms
        return { R, C, slope, Vout: -R * C * slope * 1000 };
      }, (p) => Math.abs(p.Vout) >= 0.05 && Math.abs(p.Vout) <= 13);
      const { R, C, slope, Vout } = p;
      return {
        type: 'numeric',
        q: 'A differentiator has $R$ = ' + ohm(R) + ' and $C$ = ' + capF(EL.util, C) + '. Its input ' + (slope > 0 ? 'rises' : 'falls') + ' steadily at ' + Math.abs(slope) + ' V per millisecond. What is the output voltage? (Include the sign.)',
        answer: Vout, unit: 'V', tolerance: 0.02,
        calc: [{ expr: EL.calc.expr`${R}*${C}`, label: 'RC', eng: false }, { expr: EL.calc.expr`-Ans*${slope * 1000}`, label: 'Vout = −RC × slope (V/s)' }],
        hint: 'Convert the slope to volts per second, then $V_{out} = -R C \\cdot \\Delta V_{in}/\\Delta t$.',
        solution: [
          '$R C$ = ' + ohm(R) + ' × ' + capF(EL.util, C) + ' = ' + fmt(R * C, 's') + '.',
          'Slope: ' + (slope < 0 ? '−' + -slope : '+' + slope) + ' V/ms = ' + fmt(slope * 1000, 'V/s') + '.',
          '$V_{out} = -R C \\, dV_{in}/dt$ = −' + fmt(R * C, 's') + ' × ' + (slope < 0 ? '(' + fmt(slope * 1000, 'V/s') + ')' : fmt(slope * 1000, 'V/s')) + ' = **' + fmt(Vout, 'V') + '**, steady while the ramp lasts.',
        ],
      };
    },
  });
})();
