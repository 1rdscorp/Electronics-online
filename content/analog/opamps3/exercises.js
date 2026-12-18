/* Practice generators for active filters, oscillators and voltage regulators (content/analog/opamps3). */
(function () {
  'use strict';
  const CAPS = [1e-9, 1.5e-9, 2.2e-9, 3.3e-9, 4.7e-9, 6.8e-9, 10e-9, 15e-9, 22e-9, 33e-9, 47e-9, 68e-9, 100e-9, 150e-9, 220e-9, 330e-9, 470e-9];
  const capF = (U, c) => U.fmt(c, 'F', { notation: 'engineering' });
  const TAU = 2 * Math.PI;
  const s3 = (v) => String(Number(v.toPrecision(3)));
  const s4 = (v) => String(Number(v.toPrecision(4)));
  /** Draw until ok() accepts, so every problem has a sensible answer. */
  function draw(rng, make, ok) {
    let p;
    for (let i = 0; i < 80; i++) {
      p = make();
      if (ok(p)) return p;
    }
    return p;
  }

  /* ================================================================ active filters */
  EL.exercise({
    id: 'sallen-key-cutoff', subcategory: 'op-amps', lesson: 'active-filters',
    title: 'Corner frequency and Q of a Sallen-Key stage',
    description: 'Unity-gain Sallen-Key low-pass and high-pass stages: find the corner frequency or the Q from the parts.',
    difficulty: 2,
    generate(rng, U) {
      const { fmt, ohm } = U;
      const lp = rng.bool();
      const p = draw(rng, () => {
        if (lp) {
          const R = rng.resistor(1000, 100000, 'E12');
          const i = rng.int(0, CAPS.length - 3);
          const C2 = CAPS[i], C1 = CAPS[i + rng.int(1, 2)];
          return { R, C1, C2, fc: 1 / (TAU * R * Math.sqrt(C1 * C2)), Q: 0.5 * Math.sqrt(C1 / C2) };
        }
        const C = rng.pick(CAPS);
        const R1 = rng.resistor(1000, 47000, 'E12');
        const R2 = rng.resistor(R1 * 1.4, R1 * 4.5, 'E12');
        return { C, R1, R2, fc: 1 / (TAU * C * Math.sqrt(R1 * R2)), Q: 0.5 * Math.sqrt(R2 / R1) };
      }, (p) => p.fc >= 20 && p.fc <= 50000 && p.Q > 0.5 && p.Q < 1.3);
      const askQ = rng.bool(0.3);
      const parts = lp
        ? '$R_1 = R_2$ = ' + ohm(p.R) + ', $C_1$ = ' + capF(U, p.C1) + ' (to the output) and $C_2$ = ' + capF(U, p.C2) + ' (to ground)'
        : '$C_1 = C_2$ = ' + capF(U, p.C) + ', $R_1$ = ' + ohm(p.R1) + ' (to the output) and $R_2$ = ' + ohm(p.R2) + ' (to ground)';
      const kind = lp ? 'low-pass' : 'high-pass';
      const q = 'A unity-gain Sallen-Key ' + kind + ' filter has ' + parts + '. ' + (askQ ? 'What is the Q of the stage?' : 'What is its corner frequency $f_c$?');
      const fcStep = lp
        ? '$f_c = 1/(2\\pi R\\sqrt{C_1C_2})$ = 1/(2π × ' + ohm(p.R) + ' × ' + capF(U, Math.sqrt(p.C1 * p.C2)) + ') = **' + fmt(p.fc, 'Hz') + '**.'
        : '$f_c = 1/(2\\pi C\\sqrt{R_1R_2})$ = 1/(2π × ' + capF(U, p.C) + ' × ' + ohm(Math.sqrt(p.R1 * p.R2)) + ') = **' + fmt(p.fc, 'Hz') + '**.';
      const qStep = lp
        ? '$Q = \\frac{1}{2}\\sqrt{C_1/C_2}$ = 0.5 × √' + s3(p.C1 / p.C2) + ' = **' + p.Q.toFixed(3) + '**.'
        : '$Q = \\frac{1}{2}\\sqrt{R_2/R_1}$ = 0.5 × √' + s3(p.R2 / p.R1) + ' = **' + p.Q.toFixed(3) + '**.';
      const verdict = p.Q < 0.64 ? 'close to a Bessel response' : p.Q < 0.78 ? 'close to Butterworth' : 'more peaked than Butterworth (Chebyshev-like)';
      const X = EL.calc.expr;
      return askQ
        ? {
            type: 'numeric', q, answer: p.Q, tolerance: 0.02,
            calc: lp ? X`0.5*sqrt(${p.C1}/${p.C2})` : X`0.5*sqrt(${p.R2}/${p.R1})`,
            hint: lp ? 'For the low-pass stage the capacitor ratio sets Q.' : 'For the high-pass stage the resistor ratio sets Q.',
            solution: [qStep, 'That is ' + verdict + '. (The corner frequency is ' + fmt(p.fc, 'Hz') + '.)'],
          }
        : {
            type: 'numeric', q, answer: p.fc, unit: 'Hz', tolerance: 0.02,
            calc: lp
              ? [{ expr: X`sqrt(${p.C1}*${p.C2})`, label: '√(C1C2)', eng: false }, { expr: X`1/(2*pi*${p.R}*Ans)`, label: 'fc' }]
              : [{ expr: X`sqrt(${p.R1}*${p.R2})`, label: '√(R1R2)', eng: false }, { expr: X`1/(2*pi*${p.C}*Ans)`, label: 'fc' }],
            hint: 'Use the geometric mean of the two ' + (lp ? 'capacitors' : 'resistors') + ' in $f = 1/(2\\pi RC)$.',
            solution: [
              (lp ? '$\\sqrt{C_1C_2}$ = ' + capF(U, Math.sqrt(p.C1 * p.C2)) : '$\\sqrt{R_1R_2}$ = ' + ohm(Math.sqrt(p.R1 * p.R2))) + '.',
              fcStep,
              'Its Q is ' + p.Q.toFixed(2) + ', ' + verdict + '.',
            ],
          };
    },
  });

  EL.exercise({
    id: 'active-filter-rolloff', subcategory: 'op-amps', lesson: 'active-filters',
    title: 'Roll-off and filter order',
    description: 'Use 20 dB per decade per pole to find the attenuation well beyond the corner, or the order a job needs.',
    difficulty: 2,
    generate(rng, { fmt }) {
      const fc = rng.pick([100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000]);
      const lp = rng.bool();
      const k = rng.pick([5, 8, 10, 20, 30, 50, 100]);
      const f = lp ? fc * k : fc / k;
      const dec = Math.log10(k);
      if (rng.bool()) {
        const n = Math.min(rng.int(1, 6), Math.max(1, Math.floor(120 / (20 * dec))));
        const A = 20 * n * dec;
        return {
          type: 'numeric',
          q: 'A Butterworth ' + (lp ? 'low-pass' : 'high-pass') + ' filter of order ' + n + ' has its −3 dB corner at ' + fmt(fc, 'Hz') + '. About how many decibels below the passband is its output at ' + fmt(f, 'Hz') + '?',
          answer: A, unit: 'dB', tolerance: 0.03,
          calc: EL.calc.expr`20*${n}*log(${k})`,
          hint: 'Far beyond the corner the response falls at 20n dB per decade. How many decades is ' + fmt(f, 'Hz') + ' from the corner?',
          solution: [
            'Roll-off: 20 × ' + n + ' = ' + 20 * n + ' dB per decade.',
            'Distance from the corner: log₁₀(' + k + ') = ' + dec.toFixed(3) + ' decades.',
            'Attenuation ≈ ' + 20 * n + ' × ' + dec.toFixed(3) + ' = **' + A.toFixed(1) + ' dB**. (The exact Butterworth value is ' + (10 * Math.log10(1 + Math.pow(k, 2 * n))).toFixed(1) + ' dB; the straight-line estimate is very close this far out.)',
          ],
        };
      }
      const A = draw(rng, () => rng.pick([20, 30, 40, 45, 50, 60, 70, 80, 90, 100]), (a) => a / (20 * dec) <= 8);
      const n = Math.ceil(A / (20 * dec) - 1e-9);
      return {
        type: 'numeric',
        q: 'A ' + (lp ? 'low-pass' : 'high-pass') + ' filter with its corner at ' + fmt(fc, 'Hz') + ' must attenuate ' + fmt(f, 'Hz') + ' by at least ' + A + ' dB. Using 20 dB per decade per pole, what is the lowest filter order that does it?',
        answer: n, tolerance: 0, calc: { expr: EL.calc.expr`${A}/(20*log(${k}))`, round: 'up', label: 'Poles needed' },
        hint: 'Find how many decades separate the two frequencies, then how many 20 dB-per-decade poles are needed.',
        solution: [
          'Separation: log₁₀(' + k + ') = ' + dec.toFixed(3) + ' decades.',
          'Each pole gives about 20 × ' + dec.toFixed(3) + ' = ' + (20 * dec).toFixed(1) + ' dB at that frequency.',
          A + ' / ' + (20 * dec).toFixed(1) + ' = ' + (A / (20 * dec)).toFixed(2) + ', rounded up: **order ' + n + '** (' + (20 * n * dec).toFixed(1) + ' dB).',
        ],
      };
    },
  });

  EL.exercise({
    id: 'mfb-bandpass-design', subcategory: 'op-amps', lesson: 'active-filters',
    title: 'Multiple-feedback band-pass design',
    description: 'Equal-capacitor MFB band-pass stage: find a resistor or the bandwidth from f₀, Q and the gain.',
    difficulty: 3,
    generate(rng, U) {
      const { fmt, ohm } = U;
      const p = draw(rng, () => {
        const f0 = rng.pick([200, 300, 400, 500, 750, 1000, 1500, 2000, 2500, 3000, 5000, 8000, 10000]);
        const Q = rng.pick([2, 3, 4, 5, 6, 8, 10, 12, 15]);
        const A0 = rng.pick([1, 1, 2, 3, 5, 10]);
        const C = rng.pick(CAPS.slice(4));
        const R3 = Q / (Math.PI * f0 * C), R1 = R3 / (2 * A0), R2 = Q / (TAU * f0 * C * (2 * Q * Q - A0));
        return { f0, Q, A0, C, R3, R1, R2, BW: f0 / Q };
      }, (p) => 2 * p.Q * p.Q > p.A0 * 1.5 && p.R3 <= 1e6 && p.R2 >= 100 && p.R1 >= 470);
      const which = rng.pick(['R3', 'R1', 'R2', 'BW']);
      const q = 'An equal-capacitor multiple-feedback band-pass filter is to have $f_0$ = ' + fmt(p.f0, 'Hz') + ', Q = ' + p.Q + ' and a center gain of ' + p.A0 + ', with $C_1 = C_2$ = ' + capF(U, p.C) + '. ';
      const steps = {
        R3: '$R_3 = Q/(\\pi f_0 C)$ = ' + p.Q + '/(π × ' + fmt(p.f0, 'Hz') + ' × ' + capF(U, p.C) + ') = **' + ohm(p.R3) + '**.',
        R1: '$R_1 = R_3/(2A_0)$ = ' + ohm(p.R3) + '/(2 × ' + p.A0 + ') = **' + ohm(p.R1) + '**.',
        R2: '$R_2 = Q/(2\\pi f_0 C(2Q^2 - A_0))$ = ' + p.Q + '/(2π × ' + fmt(p.f0, 'Hz') + ' × ' + capF(U, p.C) + ' × ' + (2 * p.Q * p.Q - p.A0) + ') = **' + ohm(p.R2) + '**.',
        BW: '$BW = f_0/Q$ = ' + fmt(p.f0, 'Hz') + '/' + p.Q + ' = **' + fmt(p.BW, 'Hz') + '**.',
      };
      const X = EL.calc.expr;
      const r3 = X`${p.Q}/(pi*${p.f0}*${p.C})`;
      if (which === 'BW') {
        return {
          type: 'numeric', q: q + 'What is its −3 dB bandwidth?', answer: p.BW, unit: 'Hz', tolerance: 0.02,
          calc: X`${p.f0}/${p.Q}`,
          hint: 'Q is the center frequency divided by the bandwidth.',
          solution: [steps.BW, 'The band runs from about ' + fmt(p.f0 * (Math.sqrt(1 + 1 / (4 * p.Q * p.Q)) - 1 / (2 * p.Q)), 'Hz') + ' to ' + fmt(p.f0 * (Math.sqrt(1 + 1 / (4 * p.Q * p.Q)) + 1 / (2 * p.Q)), 'Hz') + '.'],
        };
      }
      const label = { R3: '$R_3$ (the feedback resistor)', R1: '$R_1$ (the input resistor)', R2: '$R_2$ (the resistor to ground)' }[which];
      return {
        type: 'numeric', q: q + 'What value is needed for ' + label + '?', answer: p[which], unit: 'Ω', tolerance: 0.02,
        calc: which === 'R3' ? r3
          : which === 'R1' ? [{ expr: r3, label: 'R3 = Q/(πf0C)' }, { expr: X`Ans/(2*${p.A0})`, label: 'R1 = R3/(2A0)' }]
          : X`${p.Q}/(2*pi*${p.f0}*${p.C}*(2*${p.Q}^2-${p.A0}))`,
        hint: which === 'R3' ? 'Start from $R_3 = Q/(\\pi f_0 C)$.' : 'Find $R_3 = Q/(\\pi f_0 C)$ first if you need it.',
        solution: which === 'R3' ? [steps.R3] : which === 'R1' ? [steps.R3, steps.R1] : [steps.R2, 'Check: $2Q^2$ = ' + 2 * p.Q * p.Q + ' is larger than $A_0$ = ' + p.A0 + ', so the design is possible.'],
      };
    },
  });

  /* ================================================================ oscillators */
  EL.exercise({
    id: 'wien-bridge-frequency', subcategory: 'op-amps', lesson: 'oscillators',
    title: 'Wien-bridge oscillator: frequency, parts and gain',
    description: 'Use $f_r = 1/(2\\pi RC)$ and the gain of 3 that the lead-lag network demands.',
    difficulty: 2,
    generate(rng, U) {
      const { fmt, ohm } = U;
      const mode = rng.pick(['f', 'f', 'R', 'Rf']);
      if (mode === 'Rf') {
        const Ri = rng.resistor(1000, 47000, 'E12');
        return {
          type: 'numeric',
          q: 'A Wien-bridge oscillator’s non-inverting amplifier has $R_i$ = ' + ohm(Ri) + ' from the − input to ground. What value of the feedback resistor $R_f$ makes the loop gain exactly 1?',
          answer: 2 * Ri, unit: 'Ω', tolerance: 0.02, calc: EL.calc.expr`2*${Ri}`,
          hint: 'At $f_r$ the lead-lag network passes 1/3 of the output, so the amplifier needs a gain of 3.',
          solution: [
            'Required gain: $1 + R_f/R_i = 3$, so $R_f = 2R_i$.',
            '$R_f$ = 2 × ' + ohm(Ri) + ' = **' + ohm(2 * Ri) + '**. In practice $R_f$ is made slightly larger so the oscillation starts, and an amplitude-control element brings the gain back to exactly 3.',
          ],
        };
      }
      const p = draw(rng, () => {
        const R = rng.resistor(1000, 100000, 'E12');
        const C = rng.pick(CAPS);
        return { R, C, f: 1 / (TAU * R * C) };
      }, (p) => p.f >= 20 && p.f <= 100000);
      if (mode === 'f') {
        return {
          type: 'numeric',
          q: 'A Wien-bridge oscillator has R = ' + ohm(p.R) + ' and C = ' + capF(U, p.C) + ' in both arms of its lead-lag network. At what frequency does it oscillate?',
          answer: p.f, unit: 'Hz', tolerance: 0.02, calc: EL.calc.expr`1/(2*pi*${p.R}*${p.C})`,
          hint: 'At the oscillation frequency the network has zero phase shift: $f_r = 1/(2\\pi RC)$.',
          solution: ['$f_r = 1/(2\\pi RC)$ = 1/(2π × ' + ohm(p.R) + ' × ' + capF(U, p.C) + ') = **' + fmt(p.f, 'Hz') + '**.'],
        };
      }
      const f = Number(p.f.toPrecision(2));
      const R = 1 / (TAU * f * p.C);
      return {
        type: 'numeric',
        q: 'You want a Wien-bridge oscillator at ' + fmt(f, 'Hz') + ' using C = ' + capF(U, p.C) + ' in both arms. What resistance R is needed (in both arms)?',
        answer: R, unit: 'Ω', tolerance: 0.02, calc: EL.calc.expr`1/(2*pi*${f}*${p.C})`,
        hint: 'Rearrange $f_r = 1/(2\\pi RC)$ for R.',
        solution: ['$R = 1/(2\\pi f_r C)$ = 1/(2π × ' + fmt(f, 'Hz') + ' × ' + capF(U, p.C) + ') = **' + ohm(R) + '**. Use the nearest standard value, or a dual potentiometer to tune.'],
      };
    },
  });

  EL.exercise({
    id: 'astable-period', subcategory: 'op-amps', lesson: 'oscillators',
    title: 'Period of an op-amp astable',
    description: 'Thresholds from the feedback fraction, then $T = 2RC\\ln\\frac{1+\\beta}{1-\\beta}$.',
    difficulty: 2,
    generate(rng, U) {
      const { fmt, ohm } = U;
      const p = draw(rng, () => {
        const R = rng.resistor(1000, 220000, 'E12');
        const C = rng.pick(CAPS.slice(3));
        const R1 = rng.resistor(4700, 100000, 'E12');
        const R2 = rng.bool(0.35) ? R1 : rng.resistor(R1 * 0.2, R1 * 2, 'E12');
        const b = R2 / (R1 + R2);
        const T = 2 * R * C * Math.log((1 + b) / (1 - b));
        return { R, C, R1, R2, b, T, f: 1 / T, Vsat: rng.pick([10, 12, 13, 13.5]) };
      }, (p) => p.f >= 1 && p.f <= 20000);
      const askF = rng.bool();
      const L = Math.log((1 + p.b) / (1 - p.b));
      return {
        type: 'numeric',
        q: 'An op-amp astable has R = ' + ohm(p.R) + ', C = ' + capF(U, p.C) + ', $R_1$ = ' + ohm(p.R1) + ' and $R_2$ = ' + ohm(p.R2) + ' (feedback fraction $\\beta = R_2/(R_1 + R_2)$). Its output swings to ±' + p.Vsat + ' V. ' + (askF ? 'What is its frequency?' : 'What is its period?'),
        answer: askF ? p.f : p.T, unit: askF ? 'Hz' : 's', tolerance: 0.02,
        calc: [
          { expr: EL.calc.expr`${p.R2}/(${p.R1}+${p.R2})`, label: 'β', store: 'B', eng: false },
          { expr: 'ln((1+B)/(1-B))', label: 'ln((1 + β)/(1 − β))', eng: false },
          { expr: EL.calc.expr`2*${p.R}*${p.C}*Ans`, label: 'T', eng: askF ? false : undefined },
        ].concat(askF ? [{ expr: '1/Ans', label: 'f = 1/T' }] : []),
        hint: 'Find β first; then $T = 2RC\\ln((1 + \\beta)/(1 - \\beta))$. The supply voltage does not matter.',
        solution: [
          '$\\beta$ = ' + ohm(p.R2) + '/(' + ohm(p.R1) + ' + ' + ohm(p.R2) + ') = ' + p.b.toFixed(3) + ', so the thresholds are ±' + (p.b * p.Vsat).toFixed(2) + ' V.',
          '$\\ln((1 + \\beta)/(1 - \\beta))$ = ln(' + ((1 + p.b) / (1 - p.b)).toFixed(3) + ') = ' + L.toFixed(3) + '.',
          '$T$ = 2 × ' + ohm(p.R) + ' × ' + capF(U, p.C) + ' × ' + L.toFixed(3) + ' = ' + (askF ? fmt(p.T, 's') : '**' + fmt(p.T, 's') + '**') + '.',
          askF ? '$f = 1/T$ = **' + fmt(p.f, 'Hz') + '**.' : '(That is a frequency of ' + fmt(p.f, 'Hz') + '.)',
        ],
      };
    },
  });

  EL.exercise({
    id: 'triangle-generator-frequency', subcategory: 'op-amps', lesson: 'oscillators',
    title: 'Triangle and square-wave generator',
    description: 'A Schmitt trigger and an integrator in a loop: frequency $R_1/(4RCR_2)$ and triangle amplitude.',
    difficulty: 2,
    generate(rng, U) {
      const { fmt, ohm } = U;
      const p = draw(rng, () => {
        const R = rng.resistor(1000, 100000, 'E12');
        const C = rng.pick(CAPS.slice(2));
        const R1 = rng.resistor(10000, 100000, 'E12');
        const R2 = rng.resistor(R1 * 0.15, R1 * 0.9, 'E12');
        const Vsat = rng.pick([10, 12, 13, 13.5, 14]);
        return { R, C, R1, R2, Vsat, f: R1 / (4 * R * C * R2), Vp: (Vsat * R2) / R1 };
      }, (p) => p.f >= 2 && p.f <= 20000 && p.R2 < p.R1);
      const askAmp = rng.bool(0.35);
      const q = 'A function generator loops a Schmitt trigger and an integrator. The integrator has R = ' + ohm(p.R) + ' and C = ' + capF(U, p.C) + '; the trigger’s feedback resistor from its own output is $R_1$ = ' + ohm(p.R1) + ' and the resistor from the triangle output is $R_2$ = ' + ohm(p.R2) + '. The square wave swings to ±' + p.Vsat + ' V. ';
      return askAmp
        ? {
            type: 'numeric', q: q + 'What is the peak value of the triangle wave?', answer: p.Vp, unit: 'V', tolerance: 0.02,
            calc: EL.calc.expr`${p.Vsat}*${p.R2}/${p.R1}`,
            hint: 'The triangle turns around when it reaches the trigger’s thresholds, $\\pm V_{sat}R_2/R_1$.',
            solution: ['$V_{tri(p)} = V_{sat}R_2/R_1$ = ' + p.Vsat + ' × ' + ohm(p.R2) + '/' + ohm(p.R1) + ' = **' + fmt(p.Vp, 'V') + '** (' + fmt(2 * p.Vp, 'V') + ' peak-to-peak).'],
          }
        : {
            type: 'numeric', q: q + 'What is the frequency?', answer: p.f, unit: 'Hz', tolerance: 0.02,
            calc: EL.calc.expr`${p.R1}/(4*${p.R}*${p.C}*${p.R2})`,
            hint: '$f = R_1/(4RCR_2)$.',
            solution: [
              'The ramp rate is $V_{sat}/(RC)$ and each half-cycle the triangle travels $2V_{sat}R_2/R_1$, which gives $f = R_1/(4RCR_2)$.',
              '$f$ = ' + ohm(p.R1) + '/(4 × ' + ohm(p.R) + ' × ' + capF(U, p.C) + ' × ' + ohm(p.R2) + ') = **' + fmt(p.f, 'Hz') + '**. The supply voltage cancels out.',
            ],
          };
    },
  });

  /* ================================================================ regulators */
  EL.exercise({
    id: 'lm317-resistor', subcategory: 'op-amps', lesson: 'voltage-regulators',
    title: 'Setting an LM317',
    description: 'Use $V_{out} = 1.25\\text{ V}(1 + R_2/R_1)$ to find the output or the resistor for a wanted output.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const R1 = rng.pick([120, 150, 220, 240, 240, 270, 330]);
      if (rng.bool(0.55)) {
        const V = rng.pick([1.8, 2.5, 3.3, 3.6, 4.2, 5, 6, 7.5, 9, 10, 12, 13.8, 15, 18, 20, 24]);
        const R2 = R1 * (V / 1.25 - 1);
        return {
          type: 'numeric',
          q: 'An LM317 has $R_1$ = ' + ohm(R1) + ' between OUT and ADJ. What value of $R_2$ (ADJ to ground) gives an output of ' + V + ' V? Ignore the adjust-pin current.',
          answer: R2, unit: 'Ω', tolerance: 0.02, calc: EL.calc.expr`${R1}*(${V}/1.25-1)`,
          hint: 'Rearrange: $R_2 = R_1(V_{out}/1.25\\text{ V} - 1)$.',
          solution: [
            '$V_{out}/1.25$ = ' + s4(V / 1.25) + ', so $R_2 = R_1(V_{out}/1.25 - 1)$ = ' + ohm(R1) + ' × ' + s4(V / 1.25 - 1) + ' = **' + ohm(R2) + '**.',
            'The chip keeps 1.25 V across $R_1$, so ' + fmt(1.25 / R1, 'A') + ' flows down through both resistors.',
          ],
        };
      }
      const R2 = rng.resistor(R1 * 0.5, Math.min(R1 * 28, 6800), 'E12');
      const V = 1.25 * (1 + R2 / R1);
      return {
        type: 'numeric',
        q: 'An LM317 regulator has $R_1$ = ' + ohm(R1) + ' (OUT to ADJ) and $R_2$ = ' + ohm(R2) + ' (ADJ to ground). What is its output voltage? Ignore the adjust-pin current.',
        answer: V, unit: 'V', tolerance: 0.015, calc: EL.calc.expr`1.25*(1+${R2}/${R1})`,
        hint: '$V_{out} = 1.25\\text{ V}(1 + R_2/R_1)$.',
        solution: ['$V_{out}$ = 1.25 × (1 + ' + ohm(R2) + '/' + ohm(R1) + ') = 1.25 × ' + s4(1 + R2 / R1) + ' = **' + fmt(V, 'V') + '**. The input must be about 3 V higher than that.'],
      };
    },
  });

  EL.exercise({
    id: 'pass-transistor-power', subcategory: 'op-amps', lesson: 'voltage-regulators',
    title: 'Heat in a linear regulator',
    description: 'Output of an op-amp series regulator, the power its pass transistor dissipates, and the efficiency.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      if (rng.bool(0.4)) {
        const parts = [['7805', 5], ['7809', 9], ['7812', 12], ['7815', 15]];
        const [name, Vo] = rng.pick(parts);
        const Vin = Vo + rng.pick([2.5, 3, 4, 5, 6, 7, 8, 10]);
        const I = rng.pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.8, 1]);
        const P = (Vin - Vo) * I;
        const askEff = rng.bool(0.3);
        return {
          type: 'numeric',
          q: 'A ' + name + ' regulator runs from ' + Vin + ' V DC and supplies ' + fmt(I, 'A') + ' to its load. ' + (askEff ? 'What is its efficiency (ignore its small ground-pin current)?' : 'How much power does the regulator dissipate?'),
          answer: askEff ? (100 * Vo) / Vin : P, unit: askEff ? '%' : 'W', tolerance: 0.02,
          calc: askEff ? EL.calc.expr`${Vo}/${Vin}*100` : EL.calc.expr`(${Vin}-${Vo})*${I}`,
          hint: askEff ? 'Input current ≈ output current, so the efficiency is $V_{out}/V_{in}$.' : '$P = (V_{in} - V_{out})I_L$.',
          solution: askEff
            ? ['Efficiency = $P_{out}/P_{in} ≈ V_{out}/V_{in}$ = ' + Vo + '/' + Vin + ' = **' + ((100 * Vo) / Vin).toFixed(1) + ' %**.', 'The other ' + fmt(P, 'W') + ' heats the regulator.']
            : ['The ' + name + ' gives ' + Vo + ' V, so it drops ' + (Vin - Vo) + ' V.', '$P$ = ' + (Vin - Vo) + ' V × ' + fmt(I, 'A') + ' = **' + fmt(P, 'W') + '**.' + (P > 1.5 ? ' That needs a heat sink.' : '')],
        };
      }
      const p = draw(rng, () => {
        const Vz = rng.pick([3.3, 3.9, 4.7, 5.1, 5.6, 6.2]);
        const R3 = rng.pick([4700, 10000, 10000, 22000]);
        const R2 = rng.resistor(R3 * 0.3, R3 * 3, 'E12');
        const Vout = Vz * (1 + R2 / R3);
        const Vin = Math.round(Vout + rng.range(3, 12));
        const RL = rng.resistor(6.8, 100, 'E12');
        const IL = Vout / RL;
        return { Vz, R3, R2, Vout, Vin, RL, IL, P: (Vin - Vout) * IL };
      }, (p) => p.IL >= 0.05 && p.IL <= 2 && p.P >= 0.2 && p.P <= 25);
      return {
        type: 'numeric',
        q: 'An op-amp series regulator has a ' + p.Vz + ' V Zener reference, $R_2$ = ' + ohm(p.R2) + ' and $R_3$ = ' + ohm(p.R3) + '. Its input is ' + p.Vin + ' V and it feeds a ' + ohm(p.RL) + ' load. How much power does the pass transistor dissipate?',
        answer: p.P, unit: 'W', tolerance: 0.02,
        calc: [
          { expr: EL.calc.expr`${p.Vz}*(1+${p.R2}/${p.R3})`, label: 'Vout', store: 'A', eng: false },
          { expr: EL.calc.expr`A/${p.RL}`, label: 'IL', eng: false },
          { expr: EL.calc.expr`(${p.Vin}-A)*Ans`, label: 'P = (Vin − Vout)IL' },
        ],
        hint: 'First $V_{out} = V_Z(1 + R_2/R_3)$, then the load current, then $P = (V_{in} - V_{out})I_L$.',
        solution: [
          '$V_{out}$ = ' + p.Vz + ' × (1 + ' + ohm(p.R2) + '/' + ohm(p.R3) + ') = ' + fmt(p.Vout, 'V') + '.',
          '$I_L$ = ' + fmt(p.Vout, 'V') + '/' + ohm(p.RL) + ' = ' + fmt(p.IL, 'A') + '.',
          '$P$ = (' + p.Vin + ' − ' + s3(p.Vout) + ') V × ' + fmt(p.IL, 'A') + ' = **' + fmt(p.P, 'W') + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'buck-duty-cycle', subcategory: 'op-amps', lesson: 'voltage-regulators',
    title: 'Duty cycle of a switching converter',
    description: 'Ideal buck, boost and inverting converters: find the duty cycle for a wanted output, or the output for a given duty cycle.',
    difficulty: 2,
    generate(rng, { fmt }) {
      const topo = rng.pick(['buck', 'buck', 'boost', 'inverting']);
      const name = { buck: 'buck (step-down)', boost: 'boost (step-up)', inverting: 'inverting (buck-boost)' }[topo];
      const p = draw(rng, () => {
        const Vin = rng.pick([3.3, 3.7, 5, 9, 12, 15, 18, 24, 28, 36, 48]);
        let Vout;
        if (topo === 'buck') Vout = rng.pick([0.9, 1.2, 1.8, 2.5, 3.3, 5, 9, 12, 15, 24]);
        else if (topo === 'boost') Vout = rng.pick([5, 9, 12, 15, 24, 36, 48]);
        else Vout = -rng.pick([3.3, 5, 9, 12, 15, 24]);
        const m = Math.abs(Vout);
        const D = topo === 'buck' ? m / Vin : topo === 'boost' ? 1 - Vin / m : m / (m + Vin);
        return { Vin, Vout, D };
      }, (p) => p.D >= 0.08 && p.D <= 0.85);
      const fwd = rng.bool(0.35);
      const rel = { buck: '$V_{out} = D\\,V_{in}$', boost: '$V_{out} = V_{in}/(1 - D)$', inverting: '$V_{out} = -V_{in}D/(1 - D)$' }[topo];
      if (fwd) {
        const D = Math.round(p.D * 100) / 100;
        const V = topo === 'buck' ? D * p.Vin : topo === 'boost' ? p.Vin / (1 - D) : (-p.Vin * D) / (1 - D);
        return {
          type: 'numeric',
          q: 'An ideal ' + name + ' converter runs from ' + p.Vin + ' V with a duty cycle of ' + Math.round(D * 100) + ' %. What is its output voltage (include the sign)?',
          answer: V, unit: 'V', tolerance: 0.02,
          calc: topo === 'buck' ? EL.calc.expr`${D}*${p.Vin}` : topo === 'boost' ? EL.calc.expr`${p.Vin}/(1-${D})` : EL.calc.expr`-${p.Vin}*${D}/(1-${D})`,
          hint: 'For this converter ' + rel + '.',
          solution: [rel + ' with D = ' + D.toFixed(2) + ':', '$V_{out}$ = **' + fmt(V, 'V') + '**' + (topo === 'inverting' ? ' (negative: the inverting converter reverses the polarity).' : '.')],
        };
      }
      const steps = {
        buck: ['$D = V_{out}/V_{in}$ = ' + p.Vout + '/' + p.Vin + ' = ' + p.D.toFixed(4) + '.'],
        boost: ['$1 - D = V_{in}/V_{out}$ = ' + p.Vin + '/' + p.Vout + ' = ' + (1 - p.D).toFixed(4) + '.', 'So $D$ = ' + p.D.toFixed(4) + '.'],
        inverting: ['$D/(1 - D) = |V_{out}|/V_{in}$ = ' + Math.abs(p.Vout) + '/' + p.Vin + '.', 'Solving, $D = |V_{out}|/(|V_{out}| + V_{in})$ = ' + Math.abs(p.Vout) + '/' + (Math.abs(p.Vout) + p.Vin) + ' = ' + p.D.toFixed(4) + '.'],
      }[topo];
      return {
        type: 'numeric',
        q: 'An ideal ' + name + ' converter must make ' + (p.Vout < 0 ? '−' + Math.abs(p.Vout) : p.Vout) + ' V from ' + (p.Vin === 18 ? 'an ' : 'a ') + p.Vin + ' V supply. What duty cycle does it need, as a percentage?',
        answer: 100 * p.D, unit: '%', tolerance: 0.02,
        calc: topo === 'buck' ? EL.calc.expr`${p.Vout}/${p.Vin}*100`
          : topo === 'boost' ? [{ expr: EL.calc.expr`${p.Vin}/${p.Vout}`, label: '1 − D', eng: false }, { expr: '(1-Ans)*100', label: 'D, %' }]
          : EL.calc.expr`${Math.abs(p.Vout)}/(${Math.abs(p.Vout)}+${p.Vin})*100`,
        hint: 'For this converter ' + rel + '.',
        solution: steps.concat(['Duty cycle = **' + (100 * p.D).toFixed(1) + ' %**. A real converter needs a little more to make up for its losses.']),
      };
    },
  });

  EL.exercise({
    id: 'line-load-regulation', subcategory: 'op-amps', lesson: 'voltage-regulators',
    title: 'Line and load regulation',
    description: 'Turn bench measurements into line regulation and load regulation percentages.',
    difficulty: 1,
    generate(rng, { fmt }) {
      const Vo = rng.pick([3.3, 5, 9, 12, 15, 24]);
      if (rng.bool()) {
        const Vin1 = Math.round(Vo + rng.range(2, 6));
        const Vin2 = Vin1 + rng.pick([2, 3, 4, 5, 6, 8, 10]);
        const dV = rng.pick([2, 3, 5, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60]) / 1000;
        const V1 = Math.round(Vo * 1000 + rng.int(-30, 30)) / 1000;
        const reg = (100 * dV) / (Vin2 - Vin1);
        return {
          type: 'numeric',
          q: 'When the input of a ' + Vo + ' V regulator is raised from ' + Vin1 + ' V to ' + Vin2 + ' V, its output rises from ' + V1.toFixed(3) + ' V to ' + (V1 + dV).toFixed(3) + ' V. What is its line regulation (in percent)?',
          answer: reg, unit: '%', tolerance: 0.03, calc: { steps: [{ expr: EL.calc.expr`${dV}/(${Vin2}-${Vin1})*100`, eng: false }] },
          hint: 'Line regulation = $\\Delta V_{out}/\\Delta V_{in} \\times 100\\%$.',
          solution: [
            '$\\Delta V_{out}$ = ' + fmt(dV, 'V') + '; $\\Delta V_{in}$ = ' + (Vin2 - Vin1) + ' V.',
            'Line regulation = ' + fmt(dV, 'V') + '/' + (Vin2 - Vin1) + ' V × 100 % = **' + s3(reg) + ' %**.',
          ],
        };
      }
      const VNL = Math.round(Vo * (1 + rng.range(0, 8) / 1000) * 1000) / 1000;
      const drop = rng.pick([4, 6, 8, 10, 15, 20, 25, 30, 40, 50, 80, 100, 150]) / 1000;
      const VFL = Math.round((VNL - drop) * 1000) / 1000;
      const reg = (100 * (VNL - VFL)) / VFL;
      const I = rng.pick([0.1, 0.25, 0.5, 1, 1.5, 2]);
      return {
        type: 'numeric',
        q: 'A regulator gives ' + VNL.toFixed(3) + ' V with no load and ' + VFL.toFixed(3) + ' V at its full load of ' + fmt(I, 'A') + '. What is its load regulation (in percent)?',
        answer: reg, unit: '%', tolerance: 0.03, calc: { steps: [{ expr: EL.calc.expr`(${VNL}-${VFL})/${VFL}*100`, eng: false }] },
        hint: 'Load regulation = $(V_{NL} - V_{FL})/V_{FL} \\times 100\\%$.',
        solution: [
          '$V_{NL} - V_{FL}$ = ' + fmt(VNL - VFL, 'V') + '.',
          'Load regulation = ' + fmt(VNL - VFL, 'V') + '/' + VFL.toFixed(3) + ' V × 100 % = **' + s3(reg) + ' %**.',
          'Equivalently, its output resistance is about ' + fmt((VNL - VFL) / I, 'Ω') + '.',
        ],
      };
    },
  });
})();
