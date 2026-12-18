/* Practice generators for transistor amplifiers (content/analog/amplifiers). */
(function () {
  'use strict';
  const EL = window.EL;
  const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
  /** Nearest E12 value (log scale). */
  function e12(v) {
    const d = Math.pow(10, Math.floor(Math.log10(v)));
    let best = E12[0] * d, err = Infinity;
    [d / 10, d, d * 10].forEach((dd) => E12.forEach((m) => {
      const c = Math.round(m * dd * 1000) / 1000;
      const e = Math.abs(Math.log(c / v));
      if (e < err) { err = e; best = c; }
    }));
    return best;
  }
  const par = (a, b) => (a * b) / (a + b);
  const sig = (v, n) => String(Number(v.toPrecision(n || 3)));
  const mA = (i) => sig(i * 1e3, 3) + ' mA';
  /** A number for display, with a true minus sign. */
  const neg = (v) => String(v).replace('-', '−');
  /** Ohms, but plain decimals below 1 Ω ("0.5 Ω" reads better than "500 mΩ" for r'e). */
  const oh = (v) => (Math.abs(v) < 1 ? sig(v, 3) + ' Ω' : EL.util.ohm(v));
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
  const RE_KEY = "$r'_e$";
  const IES = [0.5e-3, 0.8e-3, 1e-3, 1.2e-3, 1.5e-3, 2e-3, 2.5e-3, 3e-3, 4e-3, 5e-3];
  /** An E12 collector resistor that drops between lo and hi volts at current I (keeps the bias believable). */
  const rcFor = (rng, I, lo = 2.5, hi = 8) => rng.resistor(lo / I, hi / I, 'E12') || e12(((lo + hi) / 2) / I);

  /** A voltage-divider-biased stage with sensible values (stiff divider, base current ignored). */
  function biasedStage(rng) {
    for (let guard = 0; guard < 50; guard++) {
      const VCC = rng.pick([9, 10, 12, 15, 18]);
      const R2 = rng.resistor(3300, 22000, 'E12');
      const VBt = 1.5 + rng.next() * (0.24 * VCC - 1.5);
      const R1 = e12(R2 * (VCC / VBt - 1));
      const VB = (VCC * R2) / (R1 + R2);
      const VE = VB - 0.7;
      const RE = e12(VE / rng.pick([0.8e-3, 1e-3, 1.5e-3, 2e-3, 3e-3]));
      const IE = VE / RE;
      const RC = e12((VCC - VE) / 2 / IE);
      const VC = VCC - IE * RC;
      if (VC - VE > 1.5 && VE > 0.6 && IE > 0.3e-3 && IE < 6e-3 && R1 > R2) return { VCC, R1, R2, VB, VE, RE, IE, RC, VC };
    }
    return { VCC: 12, R1: 47000, R2: 10000, VB: 2.105, VE: 1.405, RE: 1000, IE: 1.405e-3, RC: 3900, VC: 6.52 };
  }

  /* ======================================================= common emitter */
  EL.exercise({
    id: 'amp-re', subcategory: 'amplifiers', lesson: 'common-emitter-amp',
    title: "AC emitter resistance r'e",
    description: "Find $r'_e = 25\\text{ mV}/I_E$ from the bias current or from the emitter voltage and resistor.",
    difficulty: 1,
    generate(rng, { ohm }) {
      if (rng.bool()) {
        const IE = rng.pick(IES.concat([0.6e-3, 1.8e-3, 3.5e-3, 6e-3, 8e-3, 10e-3]));
        const re = 0.025 / IE;
        return {
          type: 'numeric',
          q: "A transistor amplifier is biased at an emitter current of " + mA(IE) + ". What is its AC emitter resistance $r'_e$?",
          answer: re, unit: 'Ω', tolerance: 0.02,
          calc: X`25e-3/${en(IE)}`,
          hint: "$r'_e = 25\\text{ mV}/I_E$.",
          solution: ["$r'_e = \\frac{25\\text{ mV}}{I_E} = \\frac{0.025}{" + sig(IE, 3) + '}$ = **' + oh(re) + '**.'],
        };
      }
      const RE = rng.resistor(330, 4700, 'E12');
      const VE = Math.round((0.8 + rng.next() * 3.2) * 100) / 100;
      const IE = VE / RE;
      const re = 0.025 / IE;
      return {
        type: 'numeric',
        q: 'In a common-emitter stage the DC voltage across the emitter resistor $R_E$ = ' + ohm(RE) + " is " + VE + " V. What is $r'_e$?",
        answer: re, unit: 'Ω', tolerance: 0.02,
        calc: [{ expr: X`${VE}/${en(RE)}`, label: '$I_E$' }, { expr: '25e-3/Ans', label: RE_KEY }],
        hint: "First find $I_E = V_E/R_E$, then $r'_e = 25\\text{ mV}/I_E$.",
        solution: ['$I_E = V_E/R_E = ' + VE + '/' + RE + '$ = ' + mA(IE) + '.', "$r'_e = 25\\text{ mV}/" + sig(IE * 1e3, 3) + '\\text{ mA}$ = **' + oh(re) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'amp-ce-gain', subcategory: 'amplifiers', lesson: 'common-emitter-amp',
    title: 'Gain of a bypassed common-emitter stage',
    description: "Work through the DC bias to $r'_e$, then find the unloaded voltage gain $R_C/r'_e$.",
    difficulty: 2,
    generate(rng, { ohm }) {
      const s = biasedStage(rng);
      const re = 0.025 / s.IE;
      const Av = s.RC / re;
      return {
        type: 'numeric',
        q: 'A voltage-divider-biased common-emitter stage has $V_{CC}$ = ' + s.VCC + ' V, $R_1$ = ' + ohm(s.R1) + ', $R_2$ = ' + ohm(s.R2) + ', $R_C$ = ' + ohm(s.RC) + ' and $R_E$ = ' + ohm(s.RE) + ', fully bypassed. There is no load. Taking $V_{BE}$ = 0.7 V and ignoring the base current, what is the magnitude of the voltage gain?',
        answer: Av, tolerance: 0.03,
        calc: [
          { expr: X`${s.VCC}*${en(s.R2)}/(${en(s.R1)}+${en(s.R2)})`, label: '$V_B$' },
          { expr: 'Ans-0.7', label: '$V_E$' },
          { expr: X`Ans/${en(s.RE)}`, label: '$I_E$' },
          { expr: '25e-3/Ans', label: RE_KEY },
          { expr: X`${en(s.RC)}/Ans`, label: "$|A_v| = R_C/r'_e$" },
        ],
        hint: "DC first: $V_B$ from the divider, $V_E = V_B - 0.7$, $I_E = V_E/R_E$. Then $r'_e$ and $A_v = R_C/r'_e$.",
        solution: [
          '$V_B = ' + s.VCC + ' \\times \\frac{R_2}{R_1 + R_2}$ = ' + sig(s.VB, 3) + ' V, so $V_E$ = ' + sig(s.VE, 3) + ' V.',
          '$I_E = V_E/R_E$ = ' + mA(s.IE) + "; $r'_e = 25\\text{ mV}/I_E$ = " + oh(re) + '.',
          "$|A_v| = R_C/r'_e$ = " + ohm(s.RC) + ' / ' + oh(re) + ' = **' + sig(Av, 3) + '** (inverted).',
        ],
      };
    },
  });

  EL.exercise({
    id: 'amp-ce-swamped', subcategory: 'amplifiers', lesson: 'common-emitter-amp',
    title: 'Gain of a swamped stage',
    description: "Voltage gain $r_c/(r'_e + R_{E1})$ with a load and a swamping resistor.",
    difficulty: 2,
    generate(rng, { ohm }) {
      const IE = rng.pick(IES);
      const re = 0.025 / IE;
      const RC = rcFor(rng, IE);
      const RL = rng.pick([0, rng.resistor(2200, 47000, 'E12')]);
      const RE1 = rng.pick([47, 68, 100, 150, 220, 330, 470]);
      const rc = RL ? par(RC, RL) : RC;
      const Av = rc / (re + RE1);
      return {
        type: 'numeric',
        q: 'A common-emitter stage runs at $I_E$ = ' + mA(IE) + ' with $R_C$ = ' + ohm(RC) + (RL ? ' and a load of ' + ohm(RL) : ' and no load') + '. Its emitter has a ' + ohm(RE1) + ' swamping resistor $R_{E1}$; the rest of the emitter resistance is bypassed. What is the magnitude of the voltage gain?',
        answer: Av, tolerance: 0.02,
        calc: RL
          ? [{ expr: X`25e-3/${en(IE)}`, label: RE_KEY, store: 'A' }, { expr: X`par(${en(RC)},${en(RL)})`, label: '$r_c = R_C \\parallel R_L$' }, { expr: X`Ans/(A+${RE1})`, label: '$|A_v|$' }]
          : [{ expr: X`25e-3/${en(IE)}`, label: RE_KEY }, { expr: X`${en(RC)}/(Ans+${RE1})`, label: '$|A_v|$' }],
        hint: "$A_v = r_c/(r'_e + R_{E1})$ with $r_c = R_C \\parallel R_L$.",
        solution: [
          "$r'_e = 25\\text{ mV}/I_E$ = " + oh(re) + '.',
          RL ? '$r_c = R_C \\parallel R_L$ = ' + ohm(rc) + '.' : '$r_c = R_C$ = ' + ohm(rc) + '.',
          "$|A_v| = r_c/(r'_e + R_{E1})$ = " + ohm(rc) + ' / ' + ohm(re + RE1) + ' = **' + sig(Av, 3) + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'amp-ce-zin', subcategory: 'amplifiers', lesson: 'common-emitter-amp',
    title: 'Input impedance of a common-emitter stage',
    description: "$Z_{in} = R_1 \\parallel R_2 \\parallel \\beta(r'_e + R_{E1})$.",
    difficulty: 2,
    generate(rng, { ohm }) {
      const IE = rng.pick(IES);
      const re = 0.025 / IE;
      const beta = rng.pick([80, 100, 120, 150, 200, 250]);
      const R1 = rng.resistor(15000, 100000, 'E12');
      const R2 = rng.resistor(3300, Math.min(22000, R1 / 2), 'E12');
      const RE1 = rng.pick([0, 0, 47, 100, 220]);
      const zb = beta * (re + RE1);
      const zin = 1 / (1 / R1 + 1 / R2 + 1 / zb);
      return {
        type: 'numeric',
        q: 'A common-emitter stage has $R_1$ = ' + ohm(R1) + ', $R_2$ = ' + ohm(R2) + ', β = ' + beta + ' and $I_E$ = ' + mA(IE) + '. ' + (RE1 ? 'A ' + ohm(RE1) + ' swamping resistor is left unbypassed.' : 'The emitter is fully bypassed.') + ' What is the input impedance of the stage?',
        answer: zin, unit: 'Ω', tolerance: 0.03,
        calc: [
          { expr: X`25e-3/${en(IE)}`, label: RE_KEY },
          { expr: RE1 ? X`${beta}*(Ans+${RE1})` : X`${beta}*Ans`, label: '$Z_{in(base)}$' },
          { expr: X`par(${en(R1)},${en(R2)},Ans)`, label: '$Z_{in}$' },
        ],
        hint: "Find $Z_{in(base)} = \\beta(r'_e + R_{E1})$, then put it in parallel with $R_1$ and $R_2$.",
        solution: [
          "$r'_e$ = " + oh(re) + '; $Z_{in(base)}$ = ' + beta + ' × ' + ohm(re + RE1) + ' = ' + ohm(zb) + '.',
          '$Z_{in} = R_1 \\parallel R_2 \\parallel Z_{in(base)}$ = **' + ohm(zin) + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'amp-ce-loaded', subcategory: 'amplifiers', lesson: 'common-emitter-amp',
    title: 'Output voltage with source and load',
    description: 'Include the source resistance divider and the load to find the output voltage.',
    difficulty: 3,
    generate(rng, { ohm }) {
      // Resample until the stage stays small-signal and well inside its output swing.
      let IE, re, beta, RB, RE1, RC, RL, Rs, vs, zin, vin, Av, vout;
      for (let guard = 0; guard < 60; guard++) {
        IE = rng.pick(IES);
        re = 0.025 / IE;
        beta = rng.pick([100, 120, 150, 200]);
        RB = rng.resistor(4700, 22000, 'E12');
        RE1 = rng.pick([47, 100, 150, 220]);
        RC = rcFor(rng, IE);
        RL = rng.resistor(2200, 47000, 'E12');
        Rs = rng.pick([50, 600, 1000, 2200]);
        vs = rng.pick([5, 10, 20, 50]) * 1e-3;
        zin = par(RB, beta * (re + RE1));
        vin = (vs * zin) / (zin + Rs);
        Av = par(RC, RL) / (re + RE1);
        vout = vin * Av;
        if (vout <= 0.7 * IE * par(RC, RL) && (vin * re) / (re + RE1) <= 0.01) break;
      }
      return {
        type: 'numeric',
        q: 'A source of ' + sig(vs * 1e3, 3) + ' mV peak with an internal resistance of ' + ohm(Rs) + ' drives a common-emitter stage: $R_1 \\parallel R_2$ = ' + ohm(RB) + ', β = ' + beta + ', $I_E$ = ' + mA(IE) + ', swamping resistor $R_{E1}$ = ' + ohm(RE1) + ', $R_C$ = ' + ohm(RC) + ', load $R_L$ = ' + ohm(RL) + '. What is the peak output voltage across the load?',
        answer: vout, unit: 'V', tolerance: 0.03,
        calc: [
          { expr: X`25e-3/${en(IE)}`, label: RE_KEY, store: 'A' },
          { expr: X`par(${en(RB)},${beta}*(A+${RE1}))`, label: '$Z_{in}$' },
          { expr: X`${en(vs)}*Ans/(Ans+${en(Rs)})`, label: '$v_{in}$', store: 'B' },
          { expr: X`par(${en(RC)},${en(RL)})/(A+${RE1})`, label: '$|A_v|$' },
          { expr: 'Ans*B', label: '$v_{out}$' },
        ],
        hint: "$Z_{in} = R_B \\parallel \\beta(r'_e + R_{E1})$; $v_{in} = v_s Z_{in}/(Z_{in} + R_s)$; $A_v = (R_C \\parallel R_L)/(r'_e + R_{E1})$.",
        solution: [
          "$r'_e$ = " + oh(re) + '; $Z_{in}$ = ' + ohm(RB) + ' ∥ ' + ohm(beta * (re + RE1)) + ' = ' + ohm(zin) + '.',
          '$v_{in}$ = ' + sig(vs * 1e3, 3) + ' mV × ' + ohm(zin) + ' / (' + ohm(zin) + ' + ' + ohm(Rs) + ') = ' + sig(vin * 1e3, 3) + ' mV.',
          '$r_c$ = ' + ohm(par(RC, RL)) + '; $|A_v|$ = ' + sig(Av, 3) + '.',
          '$v_{out}$ = ' + sig(Av, 3) + ' × ' + sig(vin * 1e3, 3) + ' mV = **' + sig(vout, 3) + ' V** peak (inverted).',
        ],
      };
    },
  });

  EL.exercise({
    id: 'amp-ce-mpp', subcategory: 'amplifiers', lesson: 'common-emitter-amp',
    title: 'Largest undistorted output swing',
    description: 'Use the AC load line: MPP = 2 × smaller of $V_{CEQ}$ and $I_{CQ} r_c$.',
    difficulty: 2,
    generate(rng, { ohm }) {
      const VCEQ = Math.round((2 + rng.next() * 8) * 10) / 10;
      const ICQ = rng.pick([1, 1.5, 2, 2.5, 3, 4, 5]) * 1e-3;
      const RC = rcFor(rng, ICQ, 2, 9);
      const RL = rng.resistor(1000, 22000, 'E12');
      const rc = par(RC, RL);
      const lim = Math.min(VCEQ, ICQ * rc);
      const mpp = 2 * lim;
      const first = ICQ * rc < VCEQ ? 'cutoff (the top of the output flattens first)' : 'saturation (the bottom of the output flattens first)';
      return {
        type: 'numeric',
        q: 'A common-emitter stage has its Q-point at $V_{CEQ}$ = ' + VCEQ + ' V, $I_{CQ}$ = ' + mA(ICQ) + '. $R_C$ = ' + ohm(RC) + ' and the load is ' + ohm(RL) + '; the emitter is fully bypassed. Ignoring $V_{CE(sat)}$, what is the largest undistorted output voltage, peak to peak?',
        answer: mpp, unit: 'V', tolerance: 0.02,
        calc: [
          { expr: X`par(${en(RC)},${en(RL)})`, label: '$r_c$' },
          { expr: X`${en(ICQ)}*Ans`, label: '$I_{CQ} r_c$' },
          { expr: ICQ * rc < VCEQ ? '2*Ans' : X`2*${VCEQ}`, label: 'MPP = 2 × the smaller' },
        ],
        hint: 'Compare $V_{CEQ}$ (room before saturation) with $I_{CQ} r_c$ (room before cutoff); MPP is twice the smaller.',
        solution: [
          '$r_c = R_C \\parallel R_L$ = ' + ohm(rc) + ', so $I_{CQ} r_c$ = ' + sig(ICQ * rc, 3) + ' V; $V_{CEQ}$ = ' + VCEQ + ' V.',
          'The smaller is ' + sig(lim, 3) + ' V, so MPP = 2 × ' + sig(lim, 3) + ' = **' + sig(mpp, 3) + ' V pp**. The stage reaches ' + first + '.',
        ],
      };
    },
  });

  /* ======================================================= followers, Darlington, CB */
  EL.exercise({
    id: 'amp-follower-vout', subcategory: 'amplifiers', lesson: 'emitter-follower',
    title: 'Emitter-follower output voltage',
    description: "Gain $r_e/(r'_e + r_e)$ with a load, then the output voltage.",
    difficulty: 2,
    generate(rng, { ohm }) {
      // The AC emitter current (v_out / r_e) must stay below the bias current, or the follower clips.
      let IE, re, RE, RL, rE, Av, vin, vout;
      for (let guard = 0; guard < 60; guard++) {
        IE = rng.pick([2e-3, 5e-3, 10e-3, 20e-3, 25e-3, 50e-3]);
        re = 0.025 / IE;
        RE = e12(rng.pick([4, 5, 6, 8]) / IE);
        RL = rng.pick([47, 68, 100, 150, 220, 330, 470, 1000]);
        rE = par(RE, RL);
        Av = rE / (rE + re);
        vin = rng.pick([0.2, 0.5, 1, 1.5, 2, 3]);
        vout = vin * Av;
        if (vout / rE <= 0.8 * IE) break;
      }
      return {
        type: 'numeric',
        q: 'An emitter follower is biased at $I_E$ = ' + mA(IE) + ' with $R_E$ = ' + ohm(RE) + ' and drives a ' + ohm(RL) + ' load. The input at the base is ' + vin + ' V peak. What is the peak output voltage? (three significant figures)',
        answer: vout, unit: 'V', tolerance: 0.006,
        calc: [
          { expr: X`25e-3/${en(IE)}`, label: RE_KEY, store: 'A' },
          { expr: X`par(${en(RE)},${en(RL)})`, label: '$r_e = R_E \\parallel R_L$' },
          { expr: 'Ans/(Ans+A)', label: '$A_v$' },
          { expr: X`Ans*${vin}`, label: '$v_{out}$' },
        ],
        hint: "$r_e = R_E \\parallel R_L$; $A_v = r_e/(r'_e + r_e)$.",
        solution: [
          "$r'_e$ = " + oh(re) + '; $r_e$ = ' + ohm(RE) + ' ∥ ' + ohm(RL) + ' = ' + sig(rE, 4) + ' Ω.',
          '$A_v$ = ' + sig(rE, 4) + ' Ω / (' + oh(re) + ' + ' + sig(rE, 4) + ' Ω) = ' + sig(Av, 4) + '.',
          '$v_{out}$ = ' + sig(Av, 4) + ' × ' + vin + ' V = **' + sig(vout, 3) + ' V** peak, in phase.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'amp-follower-zout', subcategory: 'amplifiers', lesson: 'emitter-follower',
    title: 'Emitter-follower output impedance',
    description: "$Z_{out} = R_E \\parallel \\left(r'_e + (R_s \\parallel R_1 \\parallel R_2)/\\beta\\right)$.",
    difficulty: 2,
    generate(rng, { ohm }) {
      const IE = rng.pick([1e-3, 2e-3, 2.5e-3, 5e-3, 10e-3]);
      const re = 0.025 / IE;
      const beta = rng.pick([50, 80, 100, 150, 200]);
      const RE = e12(rng.pick([3, 4, 5, 6, 8]) / IE);
      const Rsp = rng.pick([600, 1000, 2200, 4700, 10000]);
      const z = par(RE, re + Rsp / beta);
      return {
        type: 'numeric',
        q: 'An emitter follower runs at $I_E$ = ' + mA(IE) + ' with $R_E$ = ' + ohm(RE) + ' and β = ' + beta + '. The source resistance in parallel with the bias resistors is ' + ohm(Rsp) + '. What output impedance does the load see?',
        answer: z, unit: 'Ω', tolerance: 0.02,
        calc: [
          { expr: X`25e-3/${en(IE)}`, label: RE_KEY },
          { expr: X`Ans+${en(Rsp)}/${beta}`, label: "$r'_e + (R_s \\parallel R_1 \\parallel R_2)/\\beta$" },
          { expr: X`par(${en(RE)},Ans)`, label: '$Z_{out}$' },
        ],
        hint: "Resistance on the base side is divided by β; add $r'_e$; then put $R_E$ in parallel.",
        solution: [
          "$r'_e$ = " + oh(re) + '; the base-side resistance seen from the emitter is ' + ohm(Rsp) + ' / ' + beta + ' = ' + ohm(Rsp / beta) + '.',
          "$r'_e$ + " + ohm(Rsp / beta) + ' = ' + ohm(re + Rsp / beta) + '; in parallel with ' + ohm(RE) + ': $Z_{out}$ = **' + ohm(z) + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'amp-darlington', subcategory: 'amplifiers', lesson: 'emitter-follower',
    title: 'Darlington pair',
    description: 'Overall β and the base current needed for a given load current.',
    difficulty: 1,
    generate(rng, { fmt }) {
      const b1 = rng.pick([80, 100, 120, 150, 200, 250]);
      const b2 = rng.pick([20, 25, 30, 40, 50, 60]);
      const bD = b1 * b2;
      if (rng.bool()) {
        return {
          type: 'numeric',
          q: 'A Darlington pair is made from a driver transistor with β = ' + b1 + ' and an output transistor with β = ' + b2 + '. What is the overall current gain (use $\\beta_1\\beta_2$)?',
          answer: bD, tolerance: 0.01,
          calc: X`${b1}*${b2}`,
          hint: 'The gains multiply.',
          solution: ['$\\beta_D = \\beta_1\\beta_2$ = ' + b1 + ' × ' + b2 + ' = **' + bD + '**.'],
        };
      }
      const IL = rng.pick([0.5, 0.8, 1, 1.5, 2, 3]);
      const IB = IL / bD;
      return {
        type: 'numeric',
        q: 'A Darlington emitter follower ($\\beta_1$ = ' + b1 + ', $\\beta_2$ = ' + b2 + ') must deliver ' + IL + ' A peak into a loudspeaker. What peak base current must the driver stage supply, in µA?',
        answer: IB * 1e6, unit: 'µA', tolerance: 0.02,
        calc: [{ expr: X`${b1}*${b2}`, label: '$\\beta_D$' }, { expr: X`${IL}/Ans`, label: '$I_B$' }],
        hint: 'Divide the load (emitter) current by $\\beta_1\\beta_2$.',
        solution: ['$\\beta_D$ = ' + bD + '.', '$I_B$ = ' + IL + ' A / ' + bD + ' = **' + sig(IB * 1e6, 3) + ' µA**.'],
      };
    },
  });

  EL.exercise({
    id: 'amp-cb-stage', subcategory: 'amplifiers', lesson: 'emitter-follower',
    title: 'Common-base stage with a source resistance',
    description: "$Z_{in} \\approx R_E \\parallel r'_e$ and the overall gain from the source.",
    difficulty: 3,
    generate(rng, { ohm }) {
      const IE = rng.pick([0.5e-3, 1e-3, 2e-3, 2.5e-3, 5e-3]);
      const re = 0.025 / IE;
      const RE = rng.resistor(1000, 10000, 'E12');
      const RC = rcFor(rng, IE);
      const Rs = rng.pick([0, 10, 25, 50, 75, 600]);
      const zin = par(RE, re);
      const Av = RC / re;
      const Avs = (Av * zin) / (zin + Rs);
      return {
        type: 'numeric',
        q: 'A common-base stage is biased at $I_E$ = ' + mA(IE) + ' with $R_E$ = ' + ohm(RE) + ' and $R_C$ = ' + ohm(RC) + ' (no load). It is driven by a source with ' + (Rs ? 'an internal resistance of ' + ohm(Rs) : 'negligible internal resistance') + '. What is the overall voltage gain $v_{out}/v_s$?',
        answer: Avs, tolerance: 0.02,
        calc: [
          { expr: X`25e-3/${en(IE)}`, label: RE_KEY, store: 'A' },
          { expr: X`par(${en(RE)},A)`, label: '$Z_{in}$', store: 'B' },
          { expr: X`${en(RC)}/A`, label: "$A_v = R_C/r'_e$" },
        ].concat(Rs ? [{ expr: X`Ans*B/(B+${Rs})`, label: '$v_{out}/v_s$' }] : []),
        hint: "$Z_{in} = R_E \\parallel r'_e$, $A_v = R_C/r'_e$, then multiply by $Z_{in}/(Z_{in} + R_s)$.",
        solution: [
          "$r'_e$ = " + oh(re) + '; $Z_{in}$ = ' + ohm(RE) + ' ∥ ' + oh(re) + ' = ' + ohm(zin) + '.',
          "$A_v = R_C/r'_e$ = " + sig(Av, 3) + ' (not inverted).',
          Rs
            ? 'Overall: ' + sig(Av, 3) + ' × ' + ohm(zin) + ' / (' + ohm(zin) + ' + ' + ohm(Rs) + ') = **' + sig(Avs, 3) + '**.'
            : 'With no source resistance nothing is lost at the input, so $v_{out}/v_s = A_v$ = **' + sig(Avs, 3) + '**.',
        ],
      };
    },
  });

  /* ======================================================= FETs */
  EL.exercise({
    id: 'amp-fet-gm', subcategory: 'amplifiers', lesson: 'fet-amplifiers',
    title: 'FET transconductance',
    description: '$g_m$ of a JFET from $I_{DSS}$ and $V_{GS(off)}$, or of an E-MOSFET from $k$ and $V_T$.',
    difficulty: 2,
    generate(rng) {
      if (rng.bool()) {
        const IDSS = rng.pick([4, 6, 8, 10, 12, 15, 20]) * 1e-3;
        const Voff = -rng.pick([2, 2.5, 3, 4, 5, 6]);
        const VGS = -Math.round(rng.next() * 0.75 * Math.abs(Voff) * 10) / 10;
        const gm0 = (2 * IDSS) / Math.abs(Voff);
        const gm = gm0 * (1 - VGS / Voff);
        return {
          type: 'numeric',
          q: 'An n-channel JFET has $I_{DSS}$ = ' + sig(IDSS * 1e3, 3) + ' mA and $V_{GS(off)}$ = ' + neg(Voff) + ' V. What is its transconductance at $V_{GS}$ = ' + (VGS === 0 ? '0' : neg(VGS)) + ' V, in mS?',
          answer: gm * 1e3, unit: 'mS', tolerance: 0.02,
          calc: [{ expr: X`2*${en(IDSS)}/${-Voff}`, label: '$g_{m0}$' }, { expr: X`Ans*(1-${-VGS}/${-Voff})`, label: '$g_m$' }],
          hint: '$g_{m0} = 2I_{DSS}/|V_{GS(off)}|$ and $g_m = g_{m0}(1 - V_{GS}/V_{GS(off)})$.',
          solution: ['$g_{m0}$ = 2 × ' + sig(IDSS * 1e3, 3) + ' mA / ' + Math.abs(Voff) + ' V = ' + sig(gm0 * 1e3, 3) + ' mS.', '$g_m$ = ' + sig(gm0 * 1e3, 3) + ' × (1 − ' + sig(VGS / Voff, 3) + ') = **' + sig(gm * 1e3, 3) + ' mS**.'],
        };
      }
      const k = rng.pick([0.2, 0.25, 0.4, 0.5, 0.8, 1, 1.5, 2]) * 1e-3;
      const VT = rng.pick([1, 1.5, 2, 2.5, 3]);
      const VGS = VT + rng.pick([0.5, 1, 1.5, 2, 2.5, 3]);
      const gm = 2 * k * (VGS - VT);
      return {
        type: 'numeric',
        q: 'An enhancement MOSFET obeys $I_D = k(V_{GS} - V_T)^2$ with $k$ = ' + sig(k * 1e3, 3) + ' mA/V² and $V_T$ = ' + VT + ' V. What is its transconductance at $V_{GS}$ = ' + VGS + ' V, in mS?',
        answer: gm * 1e3, unit: 'mS', tolerance: 0.02,
        calc: '2*' + sig(k * 1e3, 3) + 'e-3' + X`*(${VGS}-${VT})`,
        hint: '$g_m = 2k(V_{GS} - V_T)$.',
        solution: ['$g_m = 2k(V_{GS} - V_T)$ = 2 × ' + sig(k * 1e3, 3) + ' mA/V² × ' + sig(VGS - VT, 3) + ' V = **' + sig(gm * 1e3, 3) + ' mS**.'],
      };
    },
  });

  EL.exercise({
    id: 'amp-cs-gain', subcategory: 'amplifiers', lesson: 'fet-amplifiers',
    title: 'Common-source voltage gain',
    description: '$A_v = -g_m r_d$, or $-g_m r_d/(1 + g_m R_S)$ with an unbypassed source resistor.',
    difficulty: 2,
    generate(rng, { ohm }) {
      const gm = rng.pick([1.5, 2, 2.5, 3, 4, 5, 6, 8]) * 1e-3;
      const RD = rng.resistor(1000, Math.min(10000, 22 / gm), 'E12');
      const RL = rng.pick([0, rng.resistor(4700, 100000, 'E12')]);
      const RS = rng.pick([0, 0, 100, 220, 330, 470]);
      const rd = RL ? par(RD, RL) : RD;
      const Av = (gm * rd) / (1 + gm * RS);
      return {
        type: 'numeric',
        q: 'A common-source amplifier has $g_m$ = ' + sig(gm * 1e3, 3) + ' mS, $R_D$ = ' + ohm(RD) + (RL ? ' and a ' + ohm(RL) + ' load' : ' and no load') + '. ' + (RS ? 'Its ' + ohm(RS) + ' source resistor is **not** bypassed.' : 'Its source resistor is fully bypassed.') + ' What is the magnitude of the voltage gain?',
        answer: Av, tolerance: 0.02,
        calc: (() => {
          const fin = (r) => (RS ? X`${en(gm)}*${r}/(1+${en(gm)}*${RS})` : X`${en(gm)}*${r}`);
          return RL ? [{ expr: X`par(${en(RD)},${en(RL)})`, label: '$r_d$' }, { expr: fin('Ans'), label: '$|A_v|$' }] : fin(en(RD));
        })(),
        hint: RS ? '$A_v = -g_m r_d/(1 + g_m R_S)$.' : '$A_v = -g_m r_d$.',
        solution: [
          RL ? '$r_d = R_D \\parallel R_L$ = ' + ohm(rd) + '.' : '$r_d = R_D$ = ' + ohm(rd) + '.',
          RS ? '$|A_v|$ = ' + sig(gm * 1e3, 3) + ' mS × ' + ohm(rd) + ' / (1 + ' + sig(gm * RS, 3) + ') = **' + sig(Av, 3) + '**.' : '$|A_v| = g_m r_d$ = ' + sig(gm * 1e3, 3) + ' mS × ' + ohm(rd) + ' = **' + sig(Av, 3) + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'amp-source-follower', subcategory: 'amplifiers', lesson: 'fet-amplifiers',
    title: 'Source follower',
    description: 'Gain $g_m r_s/(1 + g_m r_s)$ and output impedance $R_S \\parallel 1/g_m$.',
    difficulty: 2,
    generate(rng, { ohm }) {
      const gm = rng.pick([1, 2, 2.5, 3, 4, 5, 8, 10]) * 1e-3;
      const RS = rng.resistor(470, 4700, 'E12');
      if (rng.bool()) {
        const z = par(RS, 1 / gm);
        return {
          type: 'numeric',
          q: 'A source follower uses a FET with $g_m$ = ' + sig(gm * 1e3, 3) + ' mS and a source resistor $R_S$ = ' + ohm(RS) + '. What is its output impedance?',
          answer: z, unit: 'Ω', tolerance: 0.02,
          calc: [{ expr: X`1/${en(gm)}`, label: '$1/g_m$' }, { expr: X`par(${en(RS)},Ans)`, label: '$Z_{out}$' }],
          hint: '$Z_{out} = R_S \\parallel 1/g_m$.',
          solution: ['$1/g_m$ = ' + ohm(1 / gm) + '.', '$Z_{out}$ = ' + ohm(RS) + ' ∥ ' + ohm(1 / gm) + ' = **' + ohm(z) + '**.'],
        };
      }
      const RL = rng.pick([0, rng.resistor(1000, 22000, 'E12')]);
      const rs = RL ? par(RS, RL) : RS;
      const Av = (gm * rs) / (1 + gm * rs);
      return {
        type: 'numeric',
        q: 'A source follower uses a FET with $g_m$ = ' + sig(gm * 1e3, 3) + ' mS, a source resistor of ' + ohm(RS) + (RL ? ' and a ' + ohm(RL) + ' load' : ' and no load') + '. What is its voltage gain? (three significant figures)',
        answer: Av, tolerance: 0.006,
        calc: (RL ? [{ expr: X`par(${en(RS)},${en(RL)})`, label: '$r_s$' }, { expr: X`${en(gm)}*Ans`, label: '$g_m r_s$' }] : [{ expr: X`${en(gm)}*${en(RS)}`, label: '$g_m r_s$' }])
          .concat([{ expr: 'Ans/(1+Ans)', label: '$A_v$' }]),
        hint: '$A_v = g_m r_s/(1 + g_m r_s)$ with $r_s = R_S \\parallel R_L$.',
        solution: [
          (RL ? '$r_s$ = ' + ohm(RS) + ' ∥ ' + ohm(RL) + ' = ' + ohm(rs) : '$r_s = R_S$ = ' + ohm(rs)) + '; $g_m r_s$ = ' + sig(gm * rs, 3) + '.',
          '$A_v$ = ' + sig(gm * rs, 3) + ' / (1 + ' + sig(gm * rs, 3) + ') = **' + sig(Av, 3) + '**.',
        ],
      };
    },
  });

  /* ======================================================= power amplifiers */
  EL.exercise({
    id: 'amp-class-a-eff', subcategory: 'amplifiers', lesson: 'power-amplifiers',
    title: 'Class A power and efficiency',
    description: 'A class A stage with a resistive load and a centered Q-point.',
    difficulty: 2,
    generate(rng, { ohm }) {
      const VCC = rng.pick([6, 9, 12, 15, 18, 24]);
      const RL = rng.pick([8, 16, 33, 47, 100]);
      const ICQ = VCC / (2 * RL);
      const Pdc = VCC * ICQ;
      const frac = rng.pick([0.4, 0.5, 0.6, 0.75, 0.8, 1]);
      const Vp = (VCC / 2) * frac;
      const Pout = (Vp * Vp) / (2 * RL);
      const eff = (Pout / Pdc) * 100;
      return {
        type: 'numeric',
        q: 'A class A stage runs from ' + VCC + ' V with a ' + ohm(RL) + ' load as its collector resistor and its Q-point centered ($V_{CEQ} = V_{CC}/2$). The output is a sine of ' + sig(Vp, 3) + ' V peak. What is the efficiency, in percent?',
        answer: eff, unit: '%', tolerance: 0.02,
        calc: [
          { expr: X`${VCC}/(2*${RL})`, label: '$I_{CQ}$' },
          { expr: X`${VCC}*Ans`, label: '$P_{DC}$', store: 'A' },
          { expr: X`${Vp}^2/(2*${RL})`, label: '$P_{out}$' },
          { expr: 'Ans/A*100', label: 'η in %' },
        ],
        hint: '$I_{CQ} = V_{CC}/2R_L$, $P_{DC} = V_{CC} I_{CQ}$, $P_{out} = V_p^2/2R_L$.',
        solution: [
          '$I_{CQ}$ = ' + VCC + ' / (2 × ' + RL + ') = ' + sig(ICQ, 3) + ' A; $P_{DC}$ = ' + VCC + ' × ' + sig(ICQ, 3) + ' = ' + sig(Pdc, 3) + ' W (constant).',
          '$P_{out}$ = ' + sig(Vp, 3) + '² / (2 × ' + RL + ') = ' + sig(Pout, 3) + ' W.',
          'η = ' + sig(Pout, 3) + ' / ' + sig(Pdc, 3) + ' = **' + sig(eff, 3) + ' %**' + (frac === 1 ? ' — the 25 % maximum.' : ' (25 % only at full swing).'),
        ],
      };
    },
  });

  EL.exercise({
    id: 'amp-class-b-power', subcategory: 'amplifiers', lesson: 'power-amplifiers',
    title: 'Class B push-pull: output, supply power and efficiency',
    description: '$P_{out} = V_p^2/(2R_L)$, $P_{DC} = 2V_{CC}V_p/(\\pi R_L)$ and $\\eta = (\\pi/4)\\,V_p/V_{CC}$.',
    difficulty: 2,
    generate(rng) {
      const VCC = rng.pick([9, 12, 15, 18, 20, 24, 30, 35]);
      const RL = rng.pick([4, 8, 16]);
      const Vp = Math.round(VCC * rng.pick([0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) * 10) / 10;
      const Pout = (Vp * Vp) / (2 * RL);
      const Pdc = (2 * VCC * Vp) / (Math.PI * RL);
      const eff = (Pout / Pdc) * 100;
      const ask = rng.pick(['Pout', 'Pdc', 'eff']);
      const q0 = 'A complementary class B push-pull stage runs from ±' + VCC + ' V supplies and delivers a ' + Vp + ' V peak sine into ' + (RL === 8 ? 'an ' : 'a ') + RL + ' Ω loudspeaker. ';
      const sol = ['$P_{out} = V_p^2/2R_L$ = ' + Vp + '² / ' + 2 * RL + ' = ' + sig(Pout, 3) + ' W.', '$P_{DC} = 2V_{CC}V_p/\\pi R_L$ = 2 × ' + VCC + ' × ' + Vp + ' / (π × ' + RL + ') = ' + sig(Pdc, 3) + ' W.', 'η = ' + sig(Pout, 3) + ' / ' + sig(Pdc, 3) + ' = ' + sig(eff, 3) + ' % (check: π/4 × ' + Vp + '/' + VCC + ').'];
      const cPout = X`${Vp}^2/(2*${RL})`, cPdc = X`2*${VCC}*${Vp}/(pi*${RL})`;
      if (ask === 'Pout') return { type: 'numeric', q: q0 + 'What output power does it deliver?', answer: Pout, unit: 'W', tolerance: 0.02, calc: cPout, hint: '$P_{out} = V_p^2/2R_L$.', solution: [sol[0].replace(sig(Pout, 3) + ' W', '**' + sig(Pout, 3) + ' W**')] };
      if (ask === 'Pdc') return { type: 'numeric', q: q0 + 'How much power do the two supplies provide in total?', answer: Pdc, unit: 'W', tolerance: 0.02, calc: cPdc, hint: '$P_{DC} = 2V_{CC}V_p/\\pi R_L$.', solution: [sol[1].replace(sig(Pdc, 3) + ' W', '**' + sig(Pdc, 3) + ' W**')] };
      return { type: 'numeric', q: q0 + 'What is its efficiency, in percent?', answer: eff, unit: '%', tolerance: 0.02,
        calc: [{ expr: cPout, label: '$P_{out}$', store: 'A' }, { expr: cPdc, label: '$P_{DC}$' }, { expr: 'A/Ans*100', label: 'η in %' }], hint: '$\\eta = \\frac{\\pi}{4}\\frac{V_p}{V_{CC}}$.', solution: [sol[0], sol[1], sol[2].replace(sig(eff, 3) + ' %', '**' + sig(eff, 3) + ' %**')] };
    },
  });

  EL.exercise({
    id: 'amp-class-b-dissipation', subcategory: 'amplifiers', lesson: 'power-amplifiers',
    title: 'Class B: transistor dissipation',
    description: 'Dissipation per transistor at a given output, or the worst case $V_{CC}^2/(\\pi^2 R_L)$.',
    difficulty: 3,
    generate(rng) {
      const VCC = rng.pick([12, 15, 18, 20, 24, 30]);
      const RL = rng.pick([4, 8]);
      if (rng.bool()) {
        const pmax = (VCC * VCC) / (Math.PI * Math.PI * RL);
        return {
          type: 'numeric',
          q: 'What is the largest power each output transistor can have to dissipate in a class B push-pull stage on ±' + VCC + ' V supplies driving ' + RL + ' Ω?',
          answer: pmax, unit: 'W', tolerance: 0.02,
          calc: X`${VCC}^2/(pi^2*${RL})`,
          hint: '$P_{D(max)} = V_{CC}^2/(\\pi^2 R_L)$ per transistor.',
          solution: ['$P_{D(max)}$ = ' + VCC + '² / (π² × ' + RL + ') = **' + sig(pmax, 3) + ' W** per transistor, reached at $V_p = 2V_{CC}/\\pi$ = ' + sig((2 * VCC) / Math.PI, 3) + ' V.'],
        };
      }
      const Vp = Math.round(VCC * rng.pick([0.3, 0.5, 0.64, 0.8, 0.9]) * 10) / 10;
      const Pout = (Vp * Vp) / (2 * RL);
      const Pdc = (2 * VCC * Vp) / (Math.PI * RL);
      const pd = (Pdc - Pout) / 2;
      return {
        type: 'numeric',
        q: 'A class B push-pull stage on ±' + VCC + ' V supplies delivers ' + Vp + ' V peak into ' + RL + ' Ω. How much power does **each** output transistor dissipate?',
        answer: pd, unit: 'W', tolerance: 0.02,
        calc: [
          { expr: X`${Vp}^2/(2*${RL})`, label: '$P_{out}$', store: 'A' },
          { expr: X`2*${VCC}*${Vp}/(pi*${RL})`, label: '$P_{DC}$' },
          { expr: '(Ans-A)/2', label: 'Each transistor' },
        ],
        hint: 'Find $P_{DC}$ and $P_{out}$; the difference is shared by the two transistors.',
        solution: ['$P_{out}$ = ' + sig(Pout, 3) + ' W; $P_{DC}$ = ' + sig(Pdc, 3) + ' W.', 'Each transistor: (' + sig(Pdc, 3) + ' − ' + sig(Pout, 3) + ') / 2 = **' + sig(pd, 3) + ' W**.'],
      };
    },
  });

  EL.exercise({
    id: 'amp-heatsink', subcategory: 'amplifiers', lesson: 'power-amplifiers',
    title: 'Junction temperature and heat sinks',
    description: '$T_J = T_A + P_D(\\theta_{JC} + \\theta_{CS} + \\theta_{SA})$, or the largest $\\theta_{SA}$ allowed.',
    difficulty: 2,
    generate(rng) {
      const tJC = rng.pick([0.8, 1, 1.25, 1.5, 2, 2.5]);
      const tCS = rng.pick([0.2, 0.3, 0.5, 0.8]);
      const TA = rng.pick([25, 30, 35, 40, 45, 50]);
      if (rng.bool()) {
        const tSA = rng.pick([1, 1.5, 2, 2.5, 3, 4, 5]);
        const sum = tJC + tCS + tSA;
        // keep the answer a believable design (junction at or below about 150 °C)
        const PD = rng.pick([2, 3, 5, 8, 10, 15, 20, 25].filter((p) => TA + p * sum <= 150).concat([2]));
        const TJ = TA + PD * sum;
        return {
          type: 'numeric',
          q: 'A power transistor dissipates ' + PD + ' W. Its junction-to-case thermal resistance is ' + tJC + ' °C/W, the insulating washer adds ' + tCS + ' °C/W and the heat sink is rated ' + tSA + ' °C/W. The air is at ' + TA + ' °C. What is the junction temperature?',
          answer: TJ, unit: '°C', tolerance: 0.02,
          calc: [{ expr: X`${tJC}+${tCS}+${tSA}`, label: 'Σθ' }, { expr: X`${TA}+${PD}*Ans`, label: '$T_J$' }],
          hint: 'The thermal resistances add in series: $T_J = T_A + P_D\\sum\\theta$.',
          solution: ['Σθ = ' + tJC + ' + ' + tCS + ' + ' + tSA + ' = ' + sig(sum, 3) + ' °C/W.', '$T_J$ = ' + TA + ' + ' + PD + ' × ' + sig(sum, 3) + ' = **' + sig(TJ, 3) + ' °C**.'],
        };
      }
      const TJmax = rng.pick([125, 150]);
      // only dissipations that leave room for a real heat sink (θSA of at least 1 °C/W)
      const PD = rng.pick([2, 3, 5, 8, 10, 15, 20, 25].filter((p) => (TJmax - TA) / p - tJC - tCS >= 1).concat([2]));
      const tSA = (TJmax - TA) / PD - tJC - tCS;
      return {
        type: 'numeric',
        q: 'A transistor must dissipate ' + PD + ' W with its junction no hotter than ' + TJmax + ' °C, in air at ' + TA + ' °C. $\\theta_{JC}$ = ' + tJC + ' °C/W and the mounting washer adds ' + tCS + ' °C/W. What is the largest thermal resistance $\\theta_{SA}$ the heat sink may have, in °C/W?',
        answer: tSA, unit: '°C/W', tolerance: 0.02,
        calc: [{ expr: X`(${TJmax}-${TA})/${PD}`, label: 'Allowed total' }, { expr: X`Ans-${tJC}-${tCS}`, label: '$\\theta_{SA}$' }],
        hint: 'The total allowed is $(T_{J(max)} - T_A)/P_D$; subtract the parts you cannot change.',
        solution: ['Allowed total: (' + TJmax + ' − ' + TA + ') / ' + PD + ' = ' + sig((TJmax - TA) / PD, 3) + ' °C/W.', '$\\theta_{SA}$ ≤ ' + sig((TJmax - TA) / PD, 3) + ' − ' + tJC + ' − ' + tCS + ' = **' + sig(tSA, 3) + ' °C/W** (choose a heat sink with a lower rating than this).'],
      };
    },
  });
})();
