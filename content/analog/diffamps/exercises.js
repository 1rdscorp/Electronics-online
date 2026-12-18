/* Practice generators for differential, non-ideal and instrumentation amplifiers (Stage 3). */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  // numbers of five or more digits get US thousands separators (12,000); they still render inside $…$
  const sig = (v, n) => U.group(String(Number(Number(v).toPrecision(n || 3)))).replace('-', '−');
  const f = (v, u, d) => U.fmt(v, u, { notation: 'engineering', digits: d || 3 });
  const ohm = (v) => f(v, 'Ω');
  const par = (a, b) => (a * b) / (a + b);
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
  /** A slew rate in V/s as keyed from its V/µs rating: 13 V/µs -> 13e6. */
  const srKey = (SR) => Number((SR / 1e6).toPrecision(6)) + 'e6';
  /** The unit to ask a voltage in, so the answer is a comfortable number. */
  const M = (v) => (Math.abs(v) >= 1 ? { u: 'V', k: 1, w: 'volts' } : Math.abs(v) >= 1e-3 ? { u: 'mV', k: 1e-3, w: 'millivolts' } : { u: 'µV', k: 1e-6, w: 'microvolts' });
  const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
  /** A random E12 value in [lo, hi]. */
  function e12In(rng, lo, hi) {
    const out = [];
    for (let d = 1; d <= 1e7; d *= 10) E12.forEach((m) => { const v = Math.round(m * d * 100) / 100; if (v >= lo && v <= hi) out.push(v); });
    return out.length ? rng.pick(out) : lo;
  }

  /* ================================================== differential amplifier */
  EL.exercise({
    id: 'diffamp-gain', subcategory: 'amplifiers', lesson: 'differential-amplifier',
    title: 'Gain of a long-tailed pair',
    description: 'Find the tail current, r\'e and the differential gain of a BJT differential amplifier.',
    difficulty: 2,
    generate(rng) {
      const V = rng.pick([9, 10, 12, 15]);
      let IT, RE = null;
      if (rng.bool(0.6)) {
        RE = e12In(rng, (V - 0.7) / 4e-3, (V - 0.7) / 0.6e-3);
        IT = (V - 0.7) / RE;
      } else IT = rng.pick([0.5e-3, 1e-3, 1.2e-3, 1.5e-3, 2e-3, 2.5e-3, 3e-3, 4e-3]);
      const IE = IT / 2, re = 0.025 / IE;
      const RC = e12In(rng, (0.25 * V) / IE, (0.55 * V) / IE);
      const diff = rng.bool(0.35);
      const A = diff ? RC / re : RC / (2 * re);
      const tail = RE
        ? 'a ' + ohm(RE) + ' tail resistor from the joined emitters to −' + V + ' V'
        : 'a ' + f(IT, 'A') + ' current-source tail';
      const out = diff ? 'taken **differentially**, between the two collectors' : 'taken from **one collector** to ground';
      const sol = [];
      if (RE) sol.push('Bases at about 0 V put the emitters at −0.7 V, so $I_T = \\frac{' + V + ' - 0.7}{' + sig(RE, 4) + '}$ = ' + f(IT, 'A') + '.');
      sol.push('Each transistor carries half: $I_E = I_T/2$ = ' + f(IE, 'A') + ", so $r'_e = 25\\text{ mV}/I_E$ = " + ohm(re) + '.');
      sol.push(diff
        ? "Between the collectors: $A_d = R_C/r'_e = " + sig(RC, 4) + '/' + sig(re, 4) + '$ = **' + sig(A, 3) + '**.'
        : "From one collector: $A_d = \\frac{R_C}{2r'_e} = \\frac{" + sig(RC, 4) + '}{2 \\times ' + sig(re, 4) + '}$ = **' + sig(A, 3) + '**.');
      return {
        type: 'numeric',
        q: 'A long-tailed pair runs from ±' + V + ' V with ' + tail + ' and ' + ohm(RC) + ' collector resistors. Both bases are near 0 V. What is the differential voltage gain with the output ' + out + '?',
        answer: A, tolerance: 0.03,
        calc: (RE ? [{ expr: X`(${V}-0.7)/${en(RE)}`, label: '$I_T$' }, { expr: 'Ans/2', label: '$I_E = I_T/2$' }] : [{ expr: X`${en(IT)}/2`, label: '$I_E = I_T/2$' }])
          .concat([{ expr: '25e-3/Ans', label: "$r'_e$" }, { expr: diff ? X`${en(RC)}/Ans` : X`${en(RC)}/(2*Ans)`, label: '$A_d$' }]),
        hint: "Find the tail current, halve it, then $r'_e = 25\\text{ mV}/I_E$. One collector gives $R_C/(2r'_e)$; both give twice that.",
        solution: sol,
      };
    },
  });

  EL.exercise({
    id: 'diffamp-cmrr', subcategory: 'amplifiers', lesson: 'differential-amplifier',
    title: 'Common-mode rejection',
    description: 'Convert between differential gain, common-mode gain and CMRR in decibels, and predict how much hum gets through.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['ratio', 'ratio', 'pair', 'hum']);
      if (kind === 'ratio') {
        const Ad = rng.pick([40, 50, 65, 80, 100, 120, 150, 200, 250, 400, 500]);
        const Acm = rng.pick([0.5, 0.25, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001]) * rng.pick([1, 1.5, 2, 3]);
        const r = Ad / Acm, dB = 20 * Math.log10(r);
        return {
          type: 'numeric',
          q: 'An amplifier has a differential gain of ' + Ad + ' and a common-mode gain of ' + sig(Acm, 3) + '. What is its CMRR in decibels?',
          answer: dB, unit: 'dB', tolerance: 0.01,
          calc: [{ expr: X`${Ad}/${Acm}`, label: '$A_d/A_{cm}$', eng: false }, { expr: '20*log(Ans)', label: 'CMRR in dB' }],
          hint: 'CMRR $= A_d/A_{cm}$; in decibels $20\\log_{10}$ of that.',
          solution: ['$CMRR = \\frac{A_d}{A_{cm}} = \\frac{' + Ad + '}{' + sig(Acm, 3) + '}$ = ' + sig(r, 4) + '.', '$20\\log_{10}(' + sig(r, 4) + ')$ = **' + sig(dB, 4) + ' dB**.'],
        };
      }
      if (kind === 'pair') {
        const V = rng.pick([10, 12, 15]);
        const RE = e12In(rng, (V - 0.7) / 3e-3, (V - 0.7) / 0.8e-3);
        const IT = (V - 0.7) / RE, re = 0.025 / (IT / 2);
        const RC = e12In(rng, (0.25 * V) / (IT / 2), (0.55 * V) / (IT / 2));
        const Ad = RC / (2 * re), Acm = RC / (2 * RE), dB = 20 * Math.log10(Ad / Acm);
        return {
          type: 'numeric',
          q: 'A long-tailed pair on ±' + V + ' V has ' + ohm(RC) + ' collector resistors and a ' + ohm(RE) + ' tail resistor; the output is taken from one collector. Estimate its CMRR in decibels.',
          answer: dB, unit: 'dB', tolerance: 0.015,
          calc: [
            { expr: X`(${V}-0.7)/${en(RE)}`, label: '$I_T$' },
            { expr: 'Ans/2', label: 'Each side' },
            { expr: '25e-3/Ans', label: "$r'_e$" },
            { expr: X`${en(RE)}/Ans`, label: "CMRR $= R_E/r'_e$", eng: false },
            { expr: '20*log(Ans)', label: 'CMRR in dB' },
          ],
          hint: "$A_d = R_C/(2r'_e)$ and $A_{cm} \\approx R_C/(2R_E)$, so CMRR $\\approx R_E/r'_e$.",
          solution: [
            "$I_T = (" + V + ' - 0.7)/' + sig(RE, 4) + '$ = ' + f(IT, 'A') + ", each side " + f(IT / 2, 'A') + ", so $r'_e$ = " + ohm(re) + '.',
            '$A_d = ' + sig(RC, 4) + '/(2 \\times ' + sig(re, 4) + ')$ = ' + sig(Ad, 3) + ' and $A_{cm} = ' + sig(RC, 4) + '/(2 \\times ' + sig(RE, 4) + ')$ = ' + sig(Acm, 3) + '.',
            "CMRR $= R_E/r'_e$ = " + sig(Ad / Acm, 4) + ' → $20\\log_{10}$ = **' + sig(dB, 4) + ' dB**.',
          ],
        };
      }
      // hum through an amplifier with a given CMRR
      const Ad = rng.pick([10, 20, 50, 100, 200, 500, 1000]);
      const dB = rng.pick([60, 66, 70, 74, 80, 86, 90, 100, 110]);
      const Vcm = rng.pick([0.2, 0.5, 1, 1.5, 2, 3]);
      const Acm = Ad / Math.pow(10, dB / 20), out = Vcm * Acm;
      return {
        type: 'numeric',
        q: 'A sensor cable picks up ' + sig(Vcm, 3) + ' V peak of 60 Hz power-line hum equally on both wires. It feeds an amplifier with a differential gain of ' + Ad + ' and a CMRR of ' + dB + ' dB. What peak hum voltage appears at the output, in ' + M(out).w + '?',
        answer: out / M(out).k, unit: M(out).u, tolerance: 0.02,
        calc: [{ expr: X`pow10(${dB}/20)`, label: 'CMRR as a ratio', eng: false }, { expr: X`${Ad}/Ans`, label: '$A_{cm}$', eng: false }, { expr: X`${Vcm}*Ans`, label: 'Output hum' }],
        hint: 'Turn the CMRR into a plain ratio, divide $A_d$ by it to get $A_{cm}$, then multiply by the hum.',
        solution: [
          'CMRR $= 10^{' + dB + '/20}$ = ' + sig(Math.pow(10, dB / 20), 4) + '.',
          '$A_{cm} = A_d/\\text{CMRR}$ = ' + sig(Acm, 3) + '.',
          'Output hum $= ' + sig(Vcm, 3) + '\\text{ V} \\times ' + sig(Acm, 3) + '$ = **' + f(out, 'V') + '**.',
        ],
      };
    },
  });

  /* ======================================================= non-ideal op-amps */
  const RFS = [10e3, 22e3, 47e3, 100e3, 220e3, 470e3, 1e6];
  EL.exercise({
    id: 'opamp-output-offset', subcategory: 'op-amps', lesson: 'nonideal-op-amps',
    title: 'Output offset error',
    description: 'Find the DC error at an op-amp output caused by input offset voltage, bias current or drift.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['vos', 'vos', 'ib', 'ios', 'drift']);
      const inv = rng.bool();
      const Rf = rng.pick(RFS);
      const Ri = rng.pick([1e3, 2.2e3, 4.7e3, 10e3]);
      const Gn = 1 + Rf / Ri;
      const cfg = (inv ? 'an inverting amplifier' : 'a non-inverting amplifier') + ' with $R_i$ = ' + ohm(Ri) + ' and $R_f$ = ' + ohm(Rf);
      if (kind === 'vos') {
        const Vos = rng.pick([0.5, 1, 2, 3, 5]) * 1e-3;
        const out = Vos * Gn;
        return {
          type: 'numeric',
          q: 'An op-amp with an input offset voltage of ' + f(Vos, 'V') + ' is used in ' + cfg + '. The input is grounded. How large is the DC output error, in ' + M(out).w + '?',
          answer: out / M(out).k, unit: M(out).u, tolerance: 0.02,
          calc: [{ expr: X`1+${en(Rf)}/${en(Ri)}`, label: 'Noise gain $G_n$' }, { expr: X`${en(Vos)}*Ans`, label: '$V_{os}G_n$' }],
          hint: 'The offset is amplified by the noise gain $1 + R_f/R_i$, whichever input the signal uses.',
          solution: ['Noise gain $G_n = 1 + ' + sig(Rf, 4) + '/' + sig(Ri, 4) + '$ = ' + sig(Gn, 4) + (inv ? ' (not the signal gain of ' + sig(Rf / Ri, 4) + ').' : '.'), '$V_{out} = V_{os}G_n$ = ' + f(Vos, 'V') + ' × ' + sig(Gn, 4) + ' = **' + f(out, 'V') + '**.'],
        };
      }
      if (kind === 'ib') {
        const IB = rng.pick([20, 50, 80, 100, 200, 500]) * 1e-9;
        const out = IB * Rf;
        return {
          type: 'numeric',
          q: 'A bipolar op-amp with an input bias current of ' + f(IB, 'A') + ' (offset voltage negligible) is used in ' + cfg + ', with no compensation resistor. What DC output error does the bias current cause, in ' + M(out).w + '?',
          answer: out / M(out).k, unit: M(out).u, tolerance: 0.02,
          calc: X`${en(IB)}*${en(Rf)}`,
          hint: 'With the input grounded, the inverting input sits at 0 V and its bias current must flow through $R_f$.',
          solution: ['No current flows in $R_i$ (both ends at 0 V), so the inverting-input bias current goes through $R_f$.', '$V_{out} = I_B R_f$ = ' + f(IB, 'A') + ' × ' + ohm(Rf) + ' = **' + f(out, 'V') + '**.'],
        };
      }
      if (kind === 'ios') {
        const IB = rng.pick([50, 80, 100, 200, 400]) * 1e-9;
        const Ios = IB * rng.pick([0.1, 0.15, 0.2, 0.25]);
        const Rc = par(Ri, Rf), out = Ios * Rf;
        if (rng.bool()) {
          return {
            type: 'numeric',
            q: 'A bias-compensation resistor is to be added to ' + cfg + '. What value should it have?',
            answer: Rc, unit: 'Ω', tolerance: 0.02,
            calc: X`par(${en(Ri)},${en(Rf)})`,
            hint: 'Both inputs should see the same DC resistance: $R_i \\parallel R_f$.',
            solution: ['$R_{comp} = R_i \\parallel R_f = \\frac{' + sig(Ri, 4) + ' \\times ' + sig(Rf, 4) + '}{' + sig(Ri, 4) + ' + ' + sig(Rf, 4) + '}$ = **' + ohm(Rc) + '**.'],
          };
        }
        return {
          type: 'numeric',
          q: 'An op-amp has $I_B$ = ' + f(IB, 'A') + ' and $I_{OS}$ = ' + f(Ios, 'A') + '. It is used in ' + cfg + ', with a bias-compensation resistor $R_i \\parallel R_f$ in the non-inverting input. Ignoring offset voltage, what output error remains, in ' + M(out).w + '?',
          answer: out / M(out).k, unit: M(out).u, tolerance: 0.02,
          calc: X`${en(Ios)}*${en(Rf)}`,
          hint: 'With compensation the two bias currents cancel except for their difference, $I_{OS}$, which flows through $R_f$.',
          solution: ['Without compensation the error would be $I_B R_f$ = ' + f(IB * Rf, 'V') + '.', 'With it, only the offset current counts: $I_{OS}R_f$ = ' + f(Ios, 'A') + ' × ' + ohm(Rf) + ' = **' + f(out, 'V') + '**.'],
        };
      }
      const drift = rng.pick([0.5, 1, 2, 5, 10, 15]) * 1e-6;
      const dT = rng.pick([15, 20, 25, 30, 40, 50]);
      const out = drift * dT * Gn;
      return {
        type: 'numeric',
        q: 'An op-amp with an offset drift of ' + sig(drift * 1e6, 3) + ' µV/°C is used in ' + cfg + '. Its offset was nulled at 25 °C. How far does the output move, in ' + M(out).w + ', when the board warms to ' + (25 + dT) + ' °C?',
        answer: out / M(out).k, unit: M(out).u, tolerance: 0.02,
        calc: [{ expr: X`${en(drift)}*${dT}`, label: '$\\Delta V_{os}$' }, { expr: X`Ans*(1+${en(Rf)}/${en(Ri)})`, label: '$\\Delta V_{out}$' }],
        hint: 'Offset change = drift × temperature change; the output sees it times the noise gain.',
        solution: ['$\\Delta V_{os}$ = ' + sig(drift * 1e6, 3) + ' µV/°C × ' + dT + ' °C = ' + f(drift * dT, 'V') + '.', 'Noise gain $1 + R_f/R_i$ = ' + sig(Gn, 4) + ', so $\\Delta V_{out}$ = **' + f(out, 'V') + '**.'],
      };
    },
  });

  const GBWS = [0.5e6, 1e6, 1.5e6, 3e6, 4e6, 5e6, 8e6, 10e6, 20e6, 50e6, 100e6];
  EL.exercise({
    id: 'opamp-closed-loop-bw', subcategory: 'op-amps', lesson: 'nonideal-op-amps',
    title: 'Bandwidth from the gain–bandwidth product',
    description: 'Use GBW = noise gain × bandwidth to find the closed-loop bandwidth or the op-amp you need.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['non', 'non', 'inv', 'need']);
      const GBW = rng.pick(GBWS);
      if (kind === 'need') {
        const G = rng.pick([5, 10, 20, 25, 50, 100]);
        const B = rng.pick([10e3, 20e3, 25e3, 50e3, 100e3, 200e3]);
        const need = G * B;
        return {
          type: 'numeric',
          q: 'A non-inverting amplifier needs a gain of ' + G + ' and a −3 dB bandwidth of at least ' + f(B, 'Hz') + '. What is the smallest gain–bandwidth product the op-amp must have?',
          answer: need, unit: 'Hz', tolerance: 0.02,
          calc: X`${G}*${en(B)}`,
          hint: '$GBW = G_n \\times f_c$.',
          solution: ['$GBW = G_n f_c$ = ' + G + ' × ' + f(B, 'Hz') + ' = **' + f(need, 'Hz') + '** (in practice choose one with some margin).'],
        };
      }
      const G = rng.pick([2, 5, 10, 20, 33, 50, 100, 200, 1000]);
      const Gn = kind === 'inv' ? G + 1 : G;
      const fc = GBW / Gn;
      return {
        type: 'numeric',
        q: 'An op-amp with a gain–bandwidth product of ' + f(GBW, 'Hz') + ' is wired as ' + (kind === 'inv' ? 'an **inverting** amplifier with a gain of −' + G : 'a non-inverting amplifier with a gain of ' + G) + '. What is the closed-loop −3 dB bandwidth?',
        answer: fc, unit: 'Hz', tolerance: 0.02,
        calc: kind === 'inv' ? [{ expr: X`1+${G}`, label: 'Noise gain $G_n$' }, { expr: X`${en(GBW)}/Ans`, label: '$f_c$' }] : X`${en(GBW)}/${G}`,
        hint: kind === 'inv' ? 'Bandwidth depends on the noise gain $1 + R_f/R_i$, which for an inverting gain of −G is G + 1.' : '$f_c = GBW/G_n$.',
        solution: kind === 'inv'
          ? ['Noise gain $G_n = 1 + R_f/R_i$ = 1 + ' + G + ' = ' + Gn + '.', '$f_c = GBW/G_n$ = ' + f(GBW, 'Hz') + ' / ' + Gn + ' = **' + f(fc, 'Hz') + '**.']
          : ['$f_c = GBW/G_n$ = ' + f(GBW, 'Hz') + ' / ' + G + ' = **' + f(fc, 'Hz') + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'opamp-slew-rate', subcategory: 'op-amps', lesson: 'nonideal-op-amps',
    title: 'Slew rate and full-power bandwidth',
    description: 'Find the highest undistorted frequency, the slew rate needed, the largest clean amplitude or a slewing time.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['fmax', 'fmax', 'sr', 'vp', 'step']);
      const SR = rng.pick([0.3, 0.5, 1, 2, 5, 10, 13, 20, 50]) * 1e6;
      if (kind === 'fmax') {
        const Vp = rng.pick([1, 2, 3, 5, 8, 10, 12]);
        const fm = SR / (2 * Math.PI * Vp);
        return {
          type: 'numeric',
          q: 'An op-amp has a slew rate of ' + sig(SR / 1e6, 3) + ' V/µs. What is the highest frequency at which it can deliver an undistorted sine of ' + Vp + ' V peak?',
          answer: fm, unit: 'Hz', tolerance: 0.02,
          calc: srKey(SR) + X`/(2*pi*${Vp})`,
          hint: 'A sine $V_p\\sin(2\\pi ft)$ changes fastest at its zero crossings, at $2\\pi fV_p$.',
          solution: ['$f_{max} = \\frac{SR}{2\\pi V_p} = \\frac{' + sig(SR, 3) + '\\text{ V/s}}{2\\pi \\times ' + Vp + '}$ = **' + f(fm, 'Hz') + '**.'],
        };
      }
      if (kind === 'sr') {
        const Vp = rng.pick([2, 5, 10, 12]);
        const fr = rng.pick([10e3, 20e3, 50e3, 100e3, 200e3, 500e3]);
        const need = 2 * Math.PI * fr * Vp / 1e6;
        return {
          type: 'numeric',
          q: 'An amplifier must deliver a ' + Vp + ' V peak sine at ' + f(fr, 'Hz') + ' without slew distortion. What is the minimum slew rate the op-amp needs, in V/µs?',
          answer: need, unit: 'V/µs', tolerance: 0.02,
          calc: [{ expr: X`2*pi*${en(fr)}*${Vp}`, label: 'Slew rate in V/s' }, { expr: 'Ans/1e6', label: 'in V/µs' }],
          hint: 'The steepest slope of the sine is $2\\pi fV_p$; convert V/s to V/µs by dividing by $10^6$.',
          solution: ['$SR_{min} = 2\\pi fV_p = 2\\pi \\times ' + sig(fr, 3) + ' \\times ' + Vp + '$ = ' + sig(need * 1e6, 4) + ' V/s = **' + sig(need, 3) + ' V/µs**.'],
        };
      }
      if (kind === 'vp') {
        const fr = rng.pick([20e3, 50e3, 100e3, 200e3, 500e3, 1e6].filter((x) => SR / (2 * Math.PI * x) <= 13 && SR / (2 * Math.PI * x) >= 0.1));
        const Vp = SR / (2 * Math.PI * fr);
        return {
          type: 'numeric',
          q: 'An op-amp with a slew rate of ' + sig(SR / 1e6, 3) + ' V/µs amplifies a ' + f(fr, 'Hz') + ' sine. What is the largest peak output voltage it can produce without slew-rate distortion?',
          answer: Vp, unit: 'V', tolerance: 0.02,
          calc: srKey(SR) + X`/(2*pi*${en(fr)})`,
          hint: 'Rearrange $SR = 2\\pi fV_p$.',
          solution: ['$V_p = \\frac{SR}{2\\pi f} = \\frac{' + sig(SR, 3) + '}{2\\pi \\times ' + sig(fr, 3) + '}$ = **' + f(Vp, 'V') + '**.'],
        };
      }
      const dV = rng.pick([1, 2, 4, 5, 8, 10, 20]);
      const t = dV / SR;
      return {
        type: 'numeric',
        q: 'The output of an op-amp with a slew rate of ' + sig(SR / 1e6, 3) + ' V/µs must jump by ' + dV + ' V in response to a sudden step at its input. Ignoring small-signal settling, how long does the output take to make the change, in microseconds?',
        answer: t * 1e6, unit: 'µs', tolerance: 0.02,
        calc: X`${dV}/` + srKey(SR),
        hint: 'While slewing, the output ramps at a constant rate: time = change ÷ slew rate.',
        solution: ['$t = \\Delta V/SR$ = ' + dV + ' V ÷ ' + sig(SR / 1e6, 3) + ' V/µs = **' + sig(t * 1e6, 3) + ' µs**.'],
      };
    },
  });

  EL.exercise({
    id: 'opamp-gain-error', subcategory: 'op-amps', lesson: 'nonideal-op-amps',
    title: 'Gain error from finite open-loop gain',
    description: 'Find how far a real op-amp falls short of the ideal closed-loop gain.',
    difficulty: 3,
    generate(rng) {
      const A = rng.pick([2e3, 5e3, 1e4, 2e4, 5e4, 1e5, 2e5]);
      const Gn = rng.pick([10, 20, 50, 100, 200, 500, 1000]);
      const err = (100 * Gn) / (Gn + A);
      const Acl = A / (1 + A / Gn);
      const aTxt = sig(A, 4);
      return {
        type: 'numeric',
        q: 'At the signal frequency an op-amp’s open-loop gain is ' + aTxt + '. It is used as a non-inverting amplifier with an ideal gain of ' + Gn + '. By what percentage is the real closed-loop gain below the ideal value? (Answer in %.)',
        answer: err, tolerance: 0.02, // no unit: the engine would show small percentages as “m%”
        calc: [
          { expr: X`${en(A)}/${Gn}`, label: 'Loop gain $A\\beta$' },
          { expr: X`${en(A)}/(1+Ans)`, label: '$A_{CL}$' },
          { expr: X`100*${Gn}/(${Gn}+${en(A)})`, label: 'Error in %' },
        ],
        hint: '$A_{CL} = \\frac{A}{1 + A\\beta}$ with $\\beta = 1/G_n$; the fractional error is $\\frac{1}{1 + A\\beta} = \\frac{G_n}{G_n + A}$.',
        solution: [
          '$A\\beta$ = ' + aTxt + ' / ' + Gn + ' = ' + sig(A / Gn, 4) + ', the loop gain.',
          '$A_{CL} = \\frac{' + sig(A, 4) + '}{1 + ' + sig(A / Gn, 4) + '}$ = ' + sig(Acl, 5) + '.',
          'Error $= \\frac{G_n}{G_n + A}$ × 100 % = **' + sig(err, 3) + ' %**.',
        ],
      };
    },
  });

  /* ================================================ instrumentation amplifiers */
  EL.exercise({
    id: 'inamp-gain', subcategory: 'op-amps', lesson: 'instrumentation-amps',
    title: 'Instrumentation amplifier gain',
    description: 'Use G = 1 + 2R/R_G to find the gain, choose R_G, or predict the output from a strain-gauge bridge.',
    difficulty: 2,
    generate(rng) {
      const R = rng.pick([10e3, 20e3, 24.7e3, 25e3, 50e3]);
      const kind = rng.pick(['gain', 'rg', 'rg', 'bridge', 'cm']);
      if (kind === 'gain') {
        const RG = e12In(rng, 47, 22000);
        const G = 1 + (2 * R) / RG;
        return {
          type: 'numeric',
          q: 'A three-op-amp instrumentation amplifier has $R$ = ' + ohm(R) + ' around each input op-amp and a gain resistor $R_G$ = ' + ohm(RG) + '. Its output difference stage has unity gain. What is the overall differential gain?',
          answer: G, tolerance: 0.02,
          calc: X`1+2*${en(R)}/${en(RG)}`,
          hint: '$G = 1 + 2R/R_G$.',
          solution: ['$G = 1 + \\frac{2R}{R_G} = 1 + \\frac{2 \\times ' + sig(R, 4) + '}{' + sig(RG, 4) + '}$ = **' + sig(G, 4) + '**.'],
        };
      }
      if (kind === 'rg') {
        const G = rng.pick([2, 5, 10, 20, 50, 100, 200, 500, 1000]);
        const RG = (2 * R) / (G - 1);
        return {
          type: 'numeric',
          q: 'An instrumentation amplifier follows $G = 1 + 2R/R_G$ with $R$ = ' + ohm(R) + '. What value of $R_G$ gives a gain of ' + G + '?',
          answer: RG, unit: 'Ω', tolerance: 0.02,
          calc: X`2*${en(R)}/(${G}-1)`,
          hint: 'Rearrange: $R_G = 2R/(G - 1)$.',
          solution: ['$R_G = \\frac{2R}{G - 1} = \\frac{2 \\times ' + sig(R, 4) + '}{' + (G - 1) + '}$ = **' + ohm(RG) + '** (choose the nearest 0.1 % resistor).'],
        };
      }
      const VEX = rng.pick([2.5, 3.3, 5, 10]);
      const GF = rng.pick([2, 2.1]);
      const ue = rng.pick([100, 200, 250, 500, 800, 1000, 1500]);
      const vd = (VEX * GF * ue * 1e-6) / 4;
      if (kind === 'bridge') {
        const G = rng.pick([100, 200, 250, 500, 1000]);
        const out = G * vd;
        return {
          type: 'numeric',
          q: 'A quarter-bridge strain gauge (gauge factor ' + GF + ') is excited from ' + VEX + ' V. The part is strained by ' + ue + ' µε (' + sig(ue * 1e-6, 3) + '). The bridge output feeds an instrumentation amplifier set to a gain of ' + G + '. What is the amplifier output, in ' + M(out).w + '?',
          answer: out / M(out).k, unit: M(out).u, tolerance: 0.03,
          calc: [{ expr: X`${VEX}*${GF}*${ue + 'e-6'}/4`, label: '$V_d$' }, { expr: X`${G}*Ans`, label: '$V_{out} = G V_d$' }],
          hint: 'For small strain a quarter bridge gives $V_d \\approx V_{EX}\\,GF\\,\\varepsilon/4$.',
          solution: ['$V_d \\approx \\frac{' + VEX + ' \\times ' + GF + ' \\times ' + sig(ue * 1e-6, 3) + '}{4}$ = ' + f(vd, 'V') + '.', '$V_{out} = G V_d$ = ' + G + ' × ' + f(vd, 'V') + ' = **' + f(out, 'V') + '**.'],
        };
      }
      // common-mode error
      const G = rng.pick([10, 50, 100, 500, 1000]);
      const dB = rng.pick([80, 90, 100, 110, 120]);
      const Vcm = VEX / 2;
      const err = (Vcm * G) / Math.pow(10, dB / 20);
      return {
        type: 'numeric',
        q: 'A Wheatstone bridge excited from ' + VEX + ' V has both outputs sitting near ' + sig(Vcm, 3) + ' V. It feeds an instrumentation amplifier with a gain of ' + G + ' and a CMRR of ' + dB + ' dB at that gain. What output error does the common-mode voltage cause, in ' + M(err).w + '?',
        answer: err / M(err).k, unit: M(err).u, tolerance: 0.02,
        calc: [{ expr: X`pow10(${dB}/20)`, label: 'CMRR as a ratio', eng: false }, { expr: X`${Vcm}*${G}/Ans`, label: 'Output error' }],
        hint: '$A_{cm} = G/\\text{CMRR}$, so the error is $V_{cm}G/\\text{CMRR}$.',
        solution: [
          'CMRR $= 10^{' + dB + '/20}$ = ' + sig(Math.pow(10, dB / 20), 4) + '.',
          'Error $= V_{cm}\\frac{G}{\\text{CMRR}} = ' + sig(Vcm, 3) + ' \\times \\frac{' + G + '}{' + sig(Math.pow(10, dB / 20), 4) + '}$ = **' + f(err, 'V') + '**.',
          'Compare it with the wanted signal: a ' + ue + ' µε strain would give ' + f(vd * G, 'V') + '.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'log-amp-output', subcategory: 'op-amps', lesson: 'instrumentation-amps',
    title: 'Log amplifier output',
    description: 'Use V_out = −V_T ln(V_in/(R I_S)) to find a log amplifier’s output and its volts-per-decade scale.',
    difficulty: 3,
    generate(rng) {
      const kind = rng.pick(['out', 'out', 'ratio', 'decade']);
      if (kind === 'decade') {
        const T = rng.pick([0, 10, 25, 40, 50, 70, 85]);
        const VT = 8.617e-5 * (T + 273.15);
        const dec = VT * Math.LN10;
        return {
          type: 'numeric',
          q: 'A transistor log amplifier works at ' + T + ' °C, where the thermal voltage is $V_T = kT/q$. By how many millivolts does its output change for each tenfold (decade) change of input voltage?',
          answer: dec * 1e3, unit: 'mV', tolerance: 0.02,
          calc: [{ expr: X`86.17e-6*(${T}+273.15)`, label: '$V_T$' }, { expr: 'ln(10)*Ans', label: 'Per decade' }],
          hint: '$k/q = 86.17$ µV/K. One decade changes $\\ln$ by $\\ln 10 = 2.303$.',
          solution: ['$V_T = 86.17\\text{ µV/K} \\times ' + sig(T + 273.15, 5) + '\\text{ K}$ = ' + f(VT, 'V', 4) + '.', 'Per decade: $2.303\\,V_T$ = **' + f(dec, 'V') + '**.'],
        };
      }
      const VT = rng.pick([0.025, 0.026]);
      if (kind === 'ratio') {
        const k = rng.pick([2, 3, 4, 5, 20, 50, 100, 1000]);
        const d = VT * Math.log(k);
        return {
          type: 'numeric',
          q: 'The input of a log amplifier rises by a factor of ' + k + '. Taking $V_T$ = ' + sig(VT * 1e3, 3) + ' mV, by how many millivolts does the magnitude of its output increase?',
          answer: d * 1e3, unit: 'mV', tolerance: 0.02,
          calc: X`${en(VT)}*ln(${k})`,
          hint: '$\\ln(kx) = \\ln k + \\ln x$: a fixed ratio adds a fixed step.',
          solution: ['$\\Delta V_{out} = V_T\\ln(' + k + ')$ = ' + sig(VT * 1e3, 3) + ' mV × ' + sig(Math.log(k), 4) + ' = **' + f(d, 'V') + '**.', 'It does not matter where the input started.'],
        };
      }
      const R = rng.pick([10e3, 47e3, 100e3]);
      const IS = rng.pick([1e-14, 2e-14, 5e-14, 1e-13]);
      const Vin = rng.pick([0.01, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10]);
      const out = -VT * Math.log(Vin / (R * IS));
      return {
        type: 'numeric',
        q: 'A log amplifier has its input resistor $R$ = ' + ohm(R) + ' and a feedback transistor with $I_S$ = ' + sig(IS * 1e15, 3) + ' fA. Take $V_T$ = ' + sig(VT * 1e3, 3) + ' mV. What is the output voltage for an input of ' + f(Vin, 'V') + '?',
        answer: out, unit: 'V', tolerance: 0.02,
        calc: [
          { expr: X`${en(Vin)}/${en(R)}`, label: '$I_{in}$' },
          { expr: X`Ans/${en(IS)}`, label: '$I_{in}/I_S$', eng: false },
          { expr: X`-${en(VT)}*ln(Ans)`, label: '$V_{out}$' },
        ],
        hint: 'The input current $V_{in}/R$ flows through the junction: $V_{out} = -V_T\\ln\\frac{V_{in}}{RI_S}$.',
        solution: [
          '$I_{in} = V_{in}/R$ = ' + f(Vin / R, 'A') + ', which is ' + sig(Vin / (R * IS), 4) + ' times $I_S$.',
          '$V_{out} = -' + sig(VT, 3) + ' \\times \\ln(' + sig(Vin / (R * IS), 4) + ')$ = **' + f(out, 'V') + '**.',
        ],
      };
    },
  });
})();
