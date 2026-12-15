/* AC networks, resonance, filters and the oscilloscope — practice generators.
 * Every generator returns a numeric question with the answer in base units (or dB, degrees, %)
 * and a worked solution. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'ac-circuits';
  const TAU = 2 * Math.PI;
  const RAD = Math.PI / 180;

  /** Engineering-notation formatting regardless of the learner's notation setting. */
  const E = (v, unit, digits) => U.fmt(v, unit || '', { notation: 'engineering', digits: digits || 3 });
  /** A value with its unit for use inside a $formula$: 4.7\text{ µF}. */
  const TX = (v, unit, digits) => {
    const s = E(v, unit, digits || 4);
    const i = s.indexOf(' ');
    return i < 0 ? s : s.slice(0, i) + '\\text{ ' + s.slice(i + 1) + '}';
  };
  /** Plain number with n significant figures, real minus sign. */
  const N = (v, n) => {
    const s = String(Number(Number(v).toPrecision(n || 4)));
    return s.replace('-', '−');
  };
  /** A very small or very large number in powers of ten for a $formula$: 4.84 \\times 10^{-14}. */
  const P10 = (v) => {
    const e = Math.floor(Math.log10(Math.abs(v)));
    return N(v / Math.pow(10, e), 4) + ' \\times 10^{' + e + '}';
  };
  /** Fixed decimals with a real minus sign (dB, degrees). */
  const F = (v, d) => (Math.abs(v) < 0.5 * Math.pow(10, -(d == null ? 1 : d)) ? 0 : v).toFixed(d == null ? 1 : d).replace('-', '−');
  const E6 = [1, 1.5, 2.2, 3.3, 4.7, 6.8];
  const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
  const pickSeries = (rng, series, loExp, hiExp) => {
    const e = rng.int(loExp, hiExp - 1);
    return Number((rng.pick(series) * Math.pow(10, e)).toPrecision(3));
  };
  /** Round a frequency to two significant figures. */
  const round2 = (f) => Number(f.toPrecision(2));
  const atanDeg = (y, x) => Math.atan2(y, x) / RAD;
  /** Tolerances that accept an answer rounded to 0.1° or 0.01 dB, however small. */
  const degTol = (v) => Math.max(0.02, 0.06 / Math.max(1e-9, Math.abs(v)));
  const dbTol = (v) => Math.max(0.01, 0.006 / Math.max(1e-9, Math.abs(v)));
  /** Calculator keys (q.calc): EL.calc.expr writes the numbers the way the learner keys them. */
  const K = (s, ...v) => EL.calc.expr(s, ...v);
  /** A value rounded as the question shows it (3 significant figures), so the keys use what the learner reads. */
  const R3 = (v) => Number(v.toPrecision(3));
  /** a + bi as calculation text with the signs written out: 3-4i, -2.5+10i. */
  const CX = (a, b) => (a < 0 ? '-' : '') + EL.calc.n(Math.abs(a)) + (b < 0 ? '-' : '+') + EL.calc.n(Math.abs(b)) + 'i';

  /* 1 ─ inductive reactance and its scaling ------------------------------------ */
  EL.exercise({
    id: 'xl-scaling',
    subcategory: SUB,
    lesson: 'inductive-reactance',
    title: 'Inductive reactance',
    description: 'Use $X_L = 2\\pi f L$ forwards and backwards, and scale a known reactance to a new frequency.',
    difficulty: 1,
    generate(rng) {
      const kind = rng.pick(['XL', 'L', 'f', 'scale']);
      const L = pickSeries(rng, E6, -4, 0); // 100 µH … 680 mH
      if (kind === 'XL' || kind === 'scale') {
        let f = rng.pick([50, 60, 400, 1000, 2500, 5000, 10000, 25000, 100000]);
        for (let t = 0; t < 30 && (TAU * f * L < 2 || TAU * f * L > 2e5); t++) f = rng.pick([50, 60, 400, 1000, 2500, 5000, 10000, 25000, 100000]);
        const XL = TAU * f * L;
        if (kind === 'XL') {
          return {
            type: 'numeric',
            q: 'Find the reactance of a **' + E(L, 'H') + '** inductor at **' + E(f, 'Hz') + '**.',
            answer: XL,
            unit: 'Ω',
            calc: K`2*pi*${f}*${L}`,
            hint: '$X_L = 2\\pi f L$ with f in hertz and L in henrys.',
            solution: ['$X_L = 2\\pi f L = 2\\pi \\times ' + TX(f, 'Hz') + ' \\times ' + TX(L, 'H') + '$', '$X_L$ = **' + E(XL, 'Ω') + '**'],
          };
        }
        const k = rng.pick([0.1, 0.25, 0.5, 2, 3, 4, 5, 10]);
        const f2 = f * k;
        const X0 = R3(XL); // the reactance as the question gives it
        return {
          type: 'numeric',
          q: 'A coil has a reactance of **' + E(X0, 'Ω') + '** at **' + E(f, 'Hz') + '**. What is its reactance at **' + E(f2, 'Hz') + '**?',
          answer: X0 * k,
          unit: 'Ω',
          calc: K`${X0}*${k}`,
          hint: '$X_L$ is directly proportional to frequency.',
          solution: ['The frequency changes by a factor of ' + N(k) + ', so $X_L$ does too.', '$X_L = ' + TX(X0, 'Ω') + ' \\times ' + N(k) + '$ = **' + E(X0 * k, 'Ω') + '**'],
        };
      }
      let XL = Number((rng.pick(E12) * Math.pow(10, rng.int(1, 3))).toPrecision(3));
      for (let t = 0; t < 30 && kind === 'f' && (XL / (TAU * L) < 50 || XL / (TAU * L) > 1e6); t++) XL = Number((rng.pick(E12) * Math.pow(10, rng.int(0, 4))).toPrecision(3));
      if (kind === 'L') {
        const f = rng.pick([400, 1000, 2000, 5000, 10000, 50000]);
        const Lx = XL / (TAU * f);
        return {
          type: 'numeric',
          q: 'What inductance has a reactance of **' + E(XL, 'Ω') + '** at **' + E(f, 'Hz') + '**?',
          answer: Lx,
          unit: 'H',
          calc: K`${XL}/(2*pi*${f})`,
          hint: 'Rearrange: $L = X_L / (2\\pi f)$.',
          solution: ['$L = \\frac{X_L}{2\\pi f} = \\frac{' + TX(XL, 'Ω') + '}{2\\pi \\times ' + TX(f, 'Hz') + '}$', '$L$ = **' + E(Lx, 'H') + '**'],
        };
      }
      const fx = XL / (TAU * L);
      return {
        type: 'numeric',
        q: 'At what frequency does a **' + E(L, 'H') + '** coil have a reactance of **' + E(XL, 'Ω') + '**?',
        answer: fx,
        unit: 'Hz',
        calc: K`${XL}/(2*pi*${L})`,
        hint: 'Rearrange: $f = X_L / (2\\pi L)$.',
        solution: ['$f = \\frac{X_L}{2\\pi L} = \\frac{' + TX(XL, 'Ω') + '}{2\\pi \\times ' + TX(L, 'H') + '}$', '$f$ = **' + E(fx, 'Hz') + '**'],
      };
    },
  });

  /** Pick R and L, then a frequency that keeps X_L/R between about 0.3 and 3. */
  function rlParts(rng) {
    const R = pickSeries(rng, E12, 2, 4); // 100 Ω … 8.2 kΩ
    const L = pickSeries(rng, E6, -3, 0); // 1 mH … 680 mH
    const f = round2((R / (TAU * L)) * rng.pick([0.35, 0.5, 0.75, 1.5, 2, 3]));
    return { R, L, f, XL: TAU * f * L };
  }

  /* 2 ─ series RL ---------------------------------------------------------------- */
  EL.exercise({
    id: 'rl-series-impedance',
    subcategory: SUB,
    lesson: 'inductive-reactance',
    title: 'Series RL circuits',
    description: 'Impedance, current, component voltages and phase angle of a resistor and coil in series.',
    difficulty: 2,
    generate(rng) {
      const { R, L, f, XL } = rlParts(rng);
      const V = rng.pick([5, 6, 10, 12, 15, 20, 24]);
      const Z = Math.hypot(R, XL);
      const I = V / Z;
      const th = atanDeg(XL, R);
      const setup = 'A **' + E(R, 'Ω') + '** resistor and a **' + E(L, 'H') + '** coil (treat it as ideal) are in series across a **' + V + ' V rms, ' + E(f, 'Hz') + '** supply.';
      const s1 = '$X_L = 2\\pi f L = 2\\pi \\times ' + TX(f, 'Hz') + ' \\times ' + TX(L, 'H') + ' = ' + TX(XL, 'Ω') + '$';
      const s2 = '$Z = \\sqrt{R^2 + X_L^2} = \\sqrt{' + TX(R, 'Ω') + '^2 + ' + TX(XL, 'Ω') + '^2} = ' + TX(Z, 'Ω') + '$';
      const kind = rng.pick(['Z', 'I', 'theta', 'VL', 'VR']);
      const kXL = { expr: K`2*pi*${f}*${L}`, label: '$X_L = 2\\pi f L$ (Ω)', unit: 'Ω', store: 'A' };
      const kZ = { expr: K`sqrt(${R}^2+A^2)`, label: '$Z = \\sqrt{R^2 + X_L^2}$ (Ω)', unit: 'Ω' };
      const kI = { expr: K`${V}/Ans`, label: '$I = V/Z$ (A)', unit: 'A' };
      if (kind === 'Z') return { type: 'numeric', q: setup + ' What is the impedance?', answer: Z, unit: 'Ω', calc: [kXL, kZ], hint: 'Find $X_L$, then combine it with R at right angles.', solution: [s1, s2, 'Z = **' + E(Z, 'Ω') + '**'] };
      if (kind === 'I') return { type: 'numeric', q: setup + ' What current flows?', answer: I, unit: 'A', calc: [kXL, kZ, { expr: K`${V}/Ans`, label: '$I = V/Z$' }], hint: '$I = V/Z$ once you have Z.', solution: [s1, s2, '$I = V/Z = ' + V + '\\text{ V} / ' + TX(Z, 'Ω') + '$ = **' + E(I, 'A') + '**'] };
      if (kind === 'theta') return { type: 'numeric', q: setup + ' By how many degrees does the supply voltage lead the current?', answer: th, unit: '°', tolerance: degTol(th), calc: [kXL, { expr: K`atan(Ans/${R})`, label: '$\\theta = \\arctan(X_L/R)$' }], hint: '$\\theta = \\arctan(X_L/R)$.', solution: [s1, '$\\theta = \\arctan\\frac{X_L}{R} = \\arctan\\frac{' + TX(XL, 'Ω') + '}{' + TX(R, 'Ω') + '}$ = **' + F(th) + '°**'] };
      if (kind === 'VL') return { type: 'numeric', q: setup + ' What is the voltage across the coil?', answer: I * XL, unit: 'V', calc: [kXL, kZ, kI, { expr: 'Ans*A', label: '$V_L = I \\cdot X_L$' }], hint: 'Find the current, then $V_L = I \\cdot X_L$.', solution: [s1, s2, '$I = V/Z = ' + TX(I, 'A') + '$', '$V_L = I \\cdot X_L$ = **' + E(I * XL, 'V') + '**'] };
      return { type: 'numeric', q: setup + ' What is the voltage across the resistor?', answer: I * R, unit: 'V', calc: [kXL, kZ, kI, { expr: K`Ans*${R}`, label: '$V_R = I \\cdot R$' }], hint: 'Find the current, then $V_R = I \\cdot R$.', solution: [s1, s2, '$I = V/Z = ' + TX(I, 'A') + '$', '$V_R = I \\cdot R$ = **' + E(I * R, 'V') + '**'] };
    },
  });

  /* 3 ─ parallel RL -------------------------------------------------------------- */
  EL.exercise({
    id: 'rl-parallel-current',
    subcategory: SUB,
    lesson: 'inductive-reactance',
    title: 'Parallel RL circuits',
    description: 'Branch currents, total current, impedance and phase angle of a resistor and coil in parallel.',
    difficulty: 2,
    generate(rng) {
      const { R, L, f, XL } = rlParts(rng);
      const V = rng.pick([5, 6, 10, 12, 15, 20, 24]);
      const IR = V / R, IL = V / XL, IT = Math.hypot(IR, IL);
      const setup = 'A **' + E(R, 'Ω') + '** resistor and a **' + E(L, 'H') + '** coil are in parallel across **' + V + ' V rms at ' + E(f, 'Hz') + '**.';
      const s1 = '$X_L = 2\\pi f L = ' + TX(XL, 'Ω') + '$, so $I_R = V/R = ' + TX(IR, 'A') + '$ and $I_L = V/X_L = ' + TX(IL, 'A') + '$';
      const s2 = '$I_T = \\sqrt{I_R^2 + I_L^2} = ' + TX(IT, 'A') + '$';
      const kind = rng.pick(['IT', 'Z', 'theta', 'IL']);
      const pXL = { expr: K`2*pi*${f}*${L}`, label: '$X_L = 2\\pi f L$ (Ω)', unit: 'Ω', store: 'A' };
      const pIR = { expr: K`${V}/${R}`, label: '$I_R = V/R$ (A)', unit: 'A', store: 'B' };
      const pIL = { expr: K`${V}/A`, label: '$I_L = V/X_L$ (A)', unit: 'A', store: 'C' };
      const pIT = { expr: 'sqrt(B^2+C^2)', label: '$I_T = \\sqrt{I_R^2 + I_L^2}$' };
      if (kind === 'IT') return { type: 'numeric', q: setup + ' What is the total current from the supply?', answer: IT, unit: 'A', calc: [pXL, pIR, pIL, pIT], hint: 'The branch currents are 90° apart: add them as phasors.', solution: [s1, '$I_T = \\sqrt{I_R^2 + I_L^2}$ = **' + E(IT, 'A') + '**'] };
      if (kind === 'IL') return { type: 'numeric', q: setup + ' What current flows through the coil?', answer: IL, unit: 'A', calc: [pXL, { expr: K`${V}/Ans`, label: '$I_L = V/X_L$' }], hint: 'The coil has the full supply voltage across it: $I_L = V/X_L$.', solution: ['$X_L = 2\\pi f L = ' + TX(XL, 'Ω') + '$', '$I_L = V/X_L$ = **' + E(IL, 'A') + '**'] };
      if (kind === 'Z') return { type: 'numeric', q: setup + ' What is the impedance of the parallel combination?', answer: V / IT, unit: 'Ω', calc: [pXL, pIR, pIL, pIT, { expr: K`${V}/Ans`, label: '$Z = V/I_T$' }], hint: 'Find the total current, then $Z = V/I_T$.', solution: [s1, s2, '$Z = V/I_T$ = **' + E(V / IT, 'Ω') + '**'] };
      const th = atanDeg(IL, IR);
      return { type: 'numeric', q: setup + ' By how many degrees does the total current lag the supply voltage? (Give a positive number.)', answer: th, unit: '°', tolerance: degTol(th), calc: [pXL, pIR, pIL, { expr: 'atan(C/B)', label: '$\\theta = \\arctan(I_L/I_R)$' }], hint: 'The angle is $\\arctan(I_L/I_R)$.', solution: [s1, '$\\theta = \\arctan\\frac{I_L}{I_R}$ = **' + F(th) + '°** (lagging)'] };
    },
  });

  /* 4 ─ coil Q ------------------------------------------------------------------- */
  EL.exercise({
    id: 'coil-q-factor',
    subcategory: SUB,
    lesson: 'inductive-reactance',
    title: 'Q of a coil',
    description: 'Relate a coil’s reactance, its winding resistance and its quality factor.',
    difficulty: 1,
    generate(rng) {
      const L = pickSeries(rng, E6, -4, -1); // 100 µH … 68 mH
      const pickF = () => round2(rng.pick([1, 2, 5, 10, 20, 50, 100]) * 1e3 * (L < 1e-3 ? 10 : 1));
      const pickQ = () => rng.pick([8, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100]);
      let f = pickF();
      let Q = pickQ();
      // keep the reactance between 30 Ω and 2 kΩ and the winding resistance to what a real coil of this size
      // could have (about 3 Ω for 100 µH, 30 Ω for 10 mH) — not hundreds of ohms or kilohms
      const rMax = 30 * Math.sqrt(L / 0.01);
      for (let t = 0; t < 80 && (TAU * f * L < 30 || TAU * f * L > 2000 || (TAU * f * L) / Q > rMax); t++) {
        f = pickF();
        Q = pickQ();
      }
      const XL = TAU * f * L;
      const rs = Number((XL / Q).toPrecision(2));
      const kind = rng.pick(['Q', 'rs']);
      if (kind === 'Q') {
        const q = XL / rs;
        return {
          type: 'numeric',
          q: 'A **' + E(L, 'H') + '** coil has a winding resistance of **' + E(rs, 'Ω') + '**. What is its Q at **' + E(f, 'Hz') + '**?',
          answer: q,
          calc: [{ expr: K`2*pi*${f}*${L}`, label: '$X_L = 2\\pi f L$ (Ω)', unit: 'Ω' }, { expr: K`Ans/${rs}`, label: '$Q = X_L/r_s$' }],
          hint: '$Q = X_L / r_s$; find $X_L$ first.',
          solution: ['$X_L = 2\\pi f L = ' + TX(XL, 'Ω') + '$', '$Q = X_L / r_s = ' + TX(XL, 'Ω') + ' / ' + TX(rs, 'Ω') + '$ = **' + N(q, 3) + '**'],
        };
      }
      return {
        type: 'numeric',
        q: 'A **' + E(L, 'H') + '** coil has a Q of **' + Q + '** at **' + E(f, 'Hz') + '**. What is its series (winding) resistance?',
        answer: XL / Q,
        unit: 'Ω',
        calc: [{ expr: K`2*pi*${f}*${L}`, label: '$X_L = 2\\pi f L$' }, { expr: K`Ans/${Q}`, label: '$r_s = X_L/Q$' }],
        hint: '$r_s = X_L / Q$.',
        solution: ['$X_L = 2\\pi f L = ' + TX(XL, 'Ω') + '$', '$r_s = X_L / Q = ' + TX(XL, 'Ω') + ' / ' + Q + '$ = **' + E(XL / Q, 'Ω') + '**'],
      };
    },
  });

  /* 5 ─ rectangular and polar ---------------------------------------------------- */
  EL.exercise({
    id: 'rect-polar-convert',
    subcategory: SUB,
    lesson: 'phasors-impedance',
    title: 'Rectangular and polar form',
    description: 'Convert phasors and impedances between $a + jb$ and $M \\angle \\theta$, in all four quadrants.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['mag', 'ang', 'ang', 're', 'im']);
      const sgn = () => (rng.bool() ? 1 : -1);
      const term = (a, b) => N(a, 4) + (b < 0 ? ' - j' : ' + j') + N(Math.abs(b), 4);
      if (kind === 'mag' || kind === 'ang') {
        const a = rng.int(1, 40) * sgn() * rng.pick([1, 10, 0.5]);
        const b = rng.int(1, 40) * sgn() * rng.pick([1, 10, 0.5]);
        const M = Math.hypot(a, b);
        const th = atanDeg(b, a);
        const z = term(a, b);
        if (kind === 'mag') {
          return { type: 'numeric', q: 'Find the magnitude of $' + z + '$.', answer: M, calc: { expr: 'abs(' + CX(a, b) + ')', label: 'Enter $a + jb$ and convert to polar form: r is the magnitude' }, hint: '$M = \\sqrt{a^2 + b^2}$.', solution: ['$M = \\sqrt{' + (a < 0 ? '(' + N(a) + ')' : N(a)) + '^2 + ' + (b < 0 ? '(' + N(b) + ')' : N(b)) + '^2}$ = **' + N(M, 4) + '**'] };
        }
        const raw = Math.atan(b / a) / RAD;
        const steps = ['Sketch it: the real part is ' + (a > 0 ? 'positive' : 'negative') + ' and the j part ' + (b > 0 ? 'positive' : 'negative') + '.', '$\\arctan(' + N(b) + '/' + N(a) + ') = ' + F(raw) + '°$'];
        if (a < 0) steps.push('The real part is negative, so the phasor points to the left: ' + (b > 0 ? 'add' : 'subtract') + ' 180°.');
        steps.push('$\\theta$ = **' + F(th) + '°**');
        return { type: 'numeric', q: 'Find the angle of $' + z + '$ in degrees (between −180° and +180°).', answer: th, unit: '°', tolerance: degTol(th), calc: { expr: 'arg(' + CX(a, b) + ')', label: 'Convert to polar form: the calculator puts θ in the right quadrant for you' }, hint: 'Use $\\arctan(b/a)$, then check the quadrant with a sketch.', solution: steps };
      }
      const M = rng.int(2, 60) * rng.pick([1, 10, 0.5]);
      let th = rng.int(-17, 17) * 10 + rng.pick([0, 5]);
      if (th % 90 === 0) th += 15;
      const a = M * Math.cos(th * RAD), b = M * Math.sin(th * RAD);
      const toRect = { expr: 'polar(' + EL.calc.n(M) + ',' + th + ')', show: 'rect', label: 'Enter $M\\angle\\theta$ and convert to $a + jb$' };
      if (kind === 're') return { type: 'numeric', q: 'Convert $' + N(M) + ' \\angle ' + N(th) + '°$ to rectangular form. What is the real part?', answer: a, calc: toRect, hint: '$a = M\\cos\\theta$.', solution: ['$a = ' + N(M) + '\\cos(' + N(th) + '°)$ = **' + N(a, 4) + '**', 'The full result is $' + term(a, b) + '$.'] };
      return { type: 'numeric', q: 'Convert $' + N(M) + ' \\angle ' + N(th) + '°$ to rectangular form. What is the j part (with its sign)?', answer: b, calc: toRect, hint: '$b = M\\sin\\theta$.', solution: ['$b = ' + N(M) + '\\sin(' + N(th) + '°)$ = **' + N(b, 4) + '**', 'The full result is $' + term(a, b) + '$.'] };
    },
  });

  /* 6 ─ parallel impedance in complex form ---------------------------------------- */
  EL.exercise({
    id: 'parallel-impedance-complex',
    subcategory: SUB,
    lesson: 'phasors-impedance',
    title: 'Parallel impedance with complex numbers',
    description: 'Combine a resistor with a coil or a capacitor in parallel using product over sum or admittance, and give the result in polar or rectangular form.',
    difficulty: 3,
    generate(rng) {
      const R = rng.pick([22, 33, 47, 50, 68, 100, 150, 220, 330, 470, 680, 1000]);
      const X = Number((R * rng.pick([0.5, 0.75, 1, 1.5, 2, 3])).toPrecision(2));
      const cap = rng.bool();
      const Zx = { re: 0, im: cap ? -X : X };
      // Z = R·jX / (R + jX)
      const num = { re: 0, im: R * Zx.im };
      const den = { re: R, im: Zx.im };
      const d2 = den.re * den.re + den.im * den.im;
      const Z = { re: (num.re * den.re + num.im * den.im) / d2, im: (num.im * den.re - num.re * den.im) / d2 };
      const M = Math.hypot(Z.re, Z.im), th = atanDeg(Z.im, Z.re);
      const part = cap ? 'a capacitor with $X_C$ = ' + E(X, 'Ω') : 'a coil with $X_L$ = ' + E(X, 'Ω');
      const setup = 'A **' + E(R, 'Ω') + '** resistor is in parallel with ' + part + '.';
      const jx = (cap ? '-j' : 'j') + N(X);
      const steps = [
        'Product over sum: $Z = \\frac{' + N(R) + ' \\times (' + jx + ')}{' + N(R) + ' ' + (cap ? '- j' : '+ j') + N(X) + '}$',
        'Numerator $= ' + N(R * X, 4) + '\\angle ' + (cap ? '−90' : '90') + '°$; denominator $= ' + N(Math.hypot(R, X), 4) + '\\angle ' + F(atanDeg(Zx.im, R)) + '°$',
        '$Z = ' + N(M, 4) + '\\angle ' + F(th) + '°$ Ω $= ' + N(Z.re, 4) + (Z.im < 0 ? ' - j' : ' + j') + N(Math.abs(Z.im), 4) + '$ Ω',
      ];
      const kind = rng.pick(['mag', 'ang', 're']);
      // product over sum, typed in complex mode: R·(±jX)/(R ± jX)
      const zk = cap ? K`-${R}*${X}i/(${R}-${X}i)` : K`${R}*${X}i/(${R}+${X}i)`;
      const zLabel = 'Product over sum in complex mode: $Z = \\frac{R \\times (' + jx + ')}{R ' + (cap ? '- j' : '+ j') + N(X) + '}$';
      if (kind === 'mag') return { type: 'numeric', q: setup + ' What is the magnitude of the combined impedance?', answer: M, unit: 'Ω', calc: { expr: 'abs(' + zk + ')', label: zLabel }, hint: 'Use $Z = Z_1 Z_2/(Z_1 + Z_2)$ in polar form, or add the admittances $1/R$ and $1/(\\pm jX)$.', solution: steps.concat(['$|Z|$ = **' + E(M, 'Ω') + '**']) };
      if (kind === 'ang') return { type: 'numeric', q: setup + ' What is the angle of the combined impedance, in degrees? (Negative means capacitive.)', answer: th, unit: '°', tolerance: degTol(th), calc: { expr: 'arg(' + zk + ')', label: zLabel }, hint: 'Angles subtract when you divide in polar form.', solution: steps.concat(['Angle = **' + F(th) + '°**']) };
      return { type: 'numeric', q: setup + ' The combination behaves like a resistance in series with a reactance. What is that equivalent series resistance (the real part of Z)?', answer: Z.re, unit: 'Ω', calc: { expr: zk, show: 'rect', label: zLabel }, hint: 'Find Z in polar form, then convert to rectangular: real part $= M\\cos\\theta$.', solution: steps.concat(['Real part = **' + E(Z.re, 'Ω') + '**']) };
    },
  });

  /* 7 ─ AC power ------------------------------------------------------------------ */
  EL.exercise({
    id: 'ac-power-triangle',
    subcategory: SUB,
    lesson: 'phasors-impedance',
    title: 'True, reactive and apparent power',
    description: 'Use the power triangle: $P = VI\\cos\\theta$, $Q = VI\\sin\\theta$, $S = VI$, power factor and power-factor correction.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['P', 'Q', 'PF', 'S', 'C']);
      const V = rng.pick([115, 120, 230, 240]);
      const fl = V < 200 ? 60 : 50;
      const I = rng.pick([0.5, 1.2, 2, 2.5, 3.5, 4, 5, 6.5, 8, 10]);
      const pf = rng.pick([0.5, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95]);
      const S = V * I, P = S * pf, Q = Math.sqrt(S * S - P * P);
      const kS = { expr: K`${V}*${I}`, label: '$S = VI$ (VA)', unit: 'VA', store: 'A' };
      const kP = { expr: K`A*${pf}`, label: '$P = S \\cdot PF$ (W)', unit: 'W', store: 'B' };
      const kQ = { expr: 'sqrt(A^2-B^2)', label: '$Q = \\sqrt{S^2 - P^2}$ (VAR)', unit: 'VAR' };
      const setup = 'A load draws **' + I + ' A** from a **' + V + ' V, ' + fl + ' Hz** supply at a power factor of **' + pf + ' lagging**.';
      if (kind === 'P') return { type: 'numeric', q: setup + ' How much true power does it take?', answer: P, unit: 'W', calc: [{ expr: K`${V}*${I}`, label: '$S = VI$ (VA)', unit: 'VA' }, { expr: K`Ans*${pf}`, label: '$P = S \\cdot PF$' }], hint: '$P = V I \\cdot PF$.', solution: ['$S = V I = ' + N(S) + '$ VA', '$P = S \\cdot PF = ' + N(S) + ' \\times ' + pf + '$ = **' + E(P, 'W') + '**'] };
      if (kind === 'Q') return { type: 'numeric', q: setup + ' What is its reactive power?', answer: Q, unit: 'VAR', calc: [kS, kP, kQ], hint: 'Find S and P, then $Q = \\sqrt{S^2 - P^2}$.', solution: ['$S = V I = ' + N(S) + '$ VA, $P = S \\cdot PF = ' + N(P) + '$ W', '$Q = \\sqrt{S^2 - P^2}$ = **' + N(Q, 4) + ' VAR**'] };
      if (kind === 'S') {
        const Pw = Math.round(P / 10) * 10, Qv = Math.round(Q / 10) * 10;
        const Sx = Math.hypot(Pw, Qv);
        return { type: 'numeric', q: 'A load takes **' + Pw + ' W** of true power and **' + Qv + ' VAR** of reactive power. What is its apparent power?', answer: Sx, unit: 'VA', calc: K`sqrt(${Pw}^2+${Qv}^2)`, hint: 'S is the hypotenuse of the power triangle.', solution: ['$S = \\sqrt{P^2 + Q^2} = \\sqrt{' + Pw + '^2 + ' + Qv + '^2}$ = **' + N(Sx, 4) + ' VA**'] };
      }
      if (kind === 'PF') {
        const Pw = Math.round(P / 10) * 10;
        return { type: 'numeric', q: 'A load on a **' + V + ' V** supply draws **' + I + ' A** and takes **' + Pw + ' W** of true power. What is its power factor?', answer: Pw / S, calc: [{ expr: K`${V}*${I}`, label: '$S = VI$ (VA)', unit: 'VA' }, { expr: K`${Pw}/Ans`, label: '$PF = P/S$' }], hint: '$PF = P/S$ with $S = V I$.', solution: ['$S = V I = ' + N(S) + '$ VA', '$PF = P/S = ' + Pw + ' / ' + N(S) + '$ = **' + N(Pw / S, 3) + '**'] };
      }
      const Cc = Q / (TAU * fl * V * V);
      return { type: 'numeric', q: setup + ' What capacitance across the load would correct the power factor to 1?', answer: Cc, unit: 'F', calc: [kS, kP, kQ, { expr: K`${V}^2/Ans`, label: '$X_C = V^2/Q$ (Ω)', unit: 'Ω' }, { expr: K`1/(2*pi*${fl}*Ans)`, label: '$C = \\frac{1}{2\\pi f X_C}$' }], hint: 'The capacitor must supply Q VAR: $X_C = V^2/Q$, then $C = 1/(2\\pi f X_C)$.', solution: ['$S = ' + N(S) + '$ VA, $P = ' + N(P) + '$ W, $Q = \\sqrt{S^2 - P^2} = ' + N(Q, 4) + '$ VAR', '$X_C = V^2/Q = ' + TX(V * V / Q, 'Ω') + '$', '$C = \\frac{1}{2\\pi f X_C}$ = **' + E(Cc, 'F') + '**'] };
    },
  });

  /* 8 ─ series RLC impedance -------------------------------------------------------- */
  EL.exercise({
    id: 'rlc-series-impedance',
    subcategory: SUB,
    lesson: 'resonance',
    title: 'Series RLC circuits',
    description: 'Find the reactances, net reactance, impedance, current and phase of a series RLC circuit away from resonance.',
    difficulty: 2,
    generate(rng) {
      const L = pickSeries(rng, E6, -3, -1); // 1 mH … 68 mH
      const C = pickSeries(rng, E6, -9, -6); // 1 nF … 680 nF
      const fr = 1 / (TAU * Math.sqrt(L * C));
      const f = round2(fr * rng.pick([0.4, 0.5, 0.7, 1.4, 2, 2.5]));
      const XL = TAU * f * L, XC = 1 / (TAU * f * C);
      const R = Number((Math.abs(XL - XC) * rng.pick([0.3, 0.5, 1, 1.5, 2])).toPrecision(2));
      const X = XL - XC, Z = Math.hypot(R, X), V = rng.pick([1, 2, 5, 10]);
      const th = atanDeg(X, R);
      const setup = 'A **' + E(R, 'Ω') + '** resistor, a **' + E(L, 'H') + '** coil and a **' + E(C, 'F') + '** capacitor are in series across **' + V + ' V rms at ' + E(f, 'Hz') + '**.';
      const s1 = '$X_L = 2\\pi f L = ' + TX(XL, 'Ω') + '$ and $X_C = 1/(2\\pi f C) = ' + TX(XC, 'Ω') + '$';
      const s2 = 'Net reactance $X_L - X_C = ' + TX(X, 'Ω') + '$ (' + (X > 0 ? 'inductive' : 'capacitive') + '); $Z = \\sqrt{R^2 + (X_L - X_C)^2} = ' + TX(Z, 'Ω') + '$';
      const kind = rng.pick(['Z', 'I', 'theta', 'VC']);
      const rXL = { expr: K`2*pi*${f}*${L}`, label: '$X_L = 2\\pi f L$ (Ω)', unit: 'Ω', store: 'A' };
      const rXC = { expr: K`1/(2*pi*${f}*${C})`, label: '$X_C = 1/(2\\pi f C)$ (Ω)', unit: 'Ω', store: 'B' };
      const rZ = { expr: K`sqrt(${R}^2+(A-B)^2)`, label: '$Z = \\sqrt{R^2 + (X_L - X_C)^2}$ (Ω)', unit: 'Ω' };
      if (kind === 'Z') return { type: 'numeric', q: setup + ' What is the magnitude of the impedance?', answer: Z, unit: 'Ω', calc: [rXL, rXC, rZ], hint: 'Subtract the reactances, then combine with R at right angles.', solution: [s1, s2, '|Z| = **' + E(Z, 'Ω') + '**'] };
      if (kind === 'I') return { type: 'numeric', q: setup + ' What current flows?', answer: V / Z, unit: 'A', calc: [rXL, rXC, rZ, { expr: K`${V}/Ans`, label: '$I = V/Z$' }], hint: '$I = V/Z$.', solution: [s1, s2, '$I = V/Z$ = **' + E(V / Z, 'A') + '**'] };
      if (kind === 'VC') return { type: 'numeric', q: setup + ' What is the voltage across the capacitor?', answer: (V / Z) * XC, unit: 'V', calc: [rXL, rXC, rZ, { expr: K`${V}/Ans`, label: '$I = V/Z$ (A)', unit: 'A' }, { expr: 'Ans*B', label: '$V_C = I \\cdot X_C$' }], hint: 'Find the current, then $V_C = I \\cdot X_C$.', solution: [s1, s2, '$I = V/Z = ' + TX(V / Z, 'A') + '$', '$V_C = I \\cdot X_C$ = **' + E((V / Z) * XC, 'V') + '**'] };
      return { type: 'numeric', q: setup + ' What is the phase angle of the impedance in degrees? (Positive if the circuit is inductive, negative if capacitive.)', answer: th, unit: '°', tolerance: degTol(th), calc: [rXL, rXC, { expr: K`atan((A-B)/${R})`, label: '$\\theta = \\arctan\\frac{X_L - X_C}{R}$' }], hint: '$\\theta = \\arctan((X_L - X_C)/R)$.', solution: [s1, '$\\theta = \\arctan\\frac{' + TX(X, 'Ω') + '}{' + TX(R, 'Ω') + '}$ = **' + F(th) + '°**'] };
    },
  });

  /* 9 ─ resonant frequency ---------------------------------------------------------- */
  EL.exercise({
    id: 'lc-resonant-frequency',
    subcategory: SUB,
    lesson: 'resonance',
    title: 'Resonant frequency',
    description: 'Use $f_r = 1/(2\\pi\\sqrt{LC})$ to find the resonant frequency, or the L or C needed for a given frequency.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['f', 'f', 'C', 'L']);
      if (kind === 'f') {
        let L = pickSeries(rng, E6, -6, 0); // 1 µH … 680 mH
        let C = pickSeries(rng, E6, -11, -6); // 10 pF … 680 nF
        for (let t = 0; t < 40 && (1 / (TAU * Math.sqrt(L * C)) < 500 || 1 / (TAU * Math.sqrt(L * C)) > 3e7); t++) {
          L = pickSeries(rng, E6, -6, 0);
          C = pickSeries(rng, E6, -11, -6);
        }
        const fr = 1 / (TAU * Math.sqrt(L * C));
        return { type: 'numeric', q: 'A **' + E(L, 'H') + '** inductor and a **' + E(C, 'F') + '** capacitor form a resonant circuit. What is the resonant frequency?', answer: fr, unit: 'Hz', calc: [{ expr: K`${L}*${C}`, label: '$LC$' }, { expr: '1/(2*pi*sqrt(Ans))', label: '$f_r = \\frac{1}{2\\pi\\sqrt{LC}}$' }], hint: '$f_r = 1/(2\\pi\\sqrt{LC})$ with L in henrys and C in farads.', solution: ['$LC = ' + TX(L, 'H') + ' \\times ' + TX(C, 'F') + ' = ' + P10(L * C) + '$', '$f_r = \\frac{1}{2\\pi\\sqrt{' + P10(L * C) + '}}$ = **' + E(fr, 'Hz') + '**'] };
      }
      const f = rng.pick([1e3, 2e3, 5e3, 10e3, 50e3, 100e3, 455e3, 1e6, 3.5e6, 10.7e6]);
      if (kind === 'C') {
        let L = pickSeries(rng, E6, f > 2e5 ? -6 : -4, f > 2e5 ? -3 : -1);
        for (let t = 0; t < 40 && (1 / (Math.pow(TAU * f, 2) * L) < 5e-12 || 1 / (Math.pow(TAU * f, 2) * L) > 10e-6); t++) L = pickSeries(rng, E6, -6, 0);
        const C = 1 / (Math.pow(TAU * f, 2) * L);
        return { type: 'numeric', q: 'What capacitance resonates with a **' + E(L, 'H') + '** coil at **' + E(f, 'Hz') + '**?', answer: C, unit: 'F', calc: K`1/((2*pi*${f})^2*${L})`, hint: 'Rearrange: $C = 1/((2\\pi f)^2 L)$.', solution: ['$C = \\frac{1}{(2\\pi f)^2 L} = \\frac{1}{(2\\pi \\times ' + TX(f, 'Hz') + ')^2 \\times ' + TX(L, 'H') + '}$', '$C$ = **' + E(C, 'F') + '**'] };
      }
      let C = pickSeries(rng, E6, f > 2e5 ? -11 : -9, f > 2e5 ? -9 : -6);
      for (let t = 0; t < 40 && (1 / (Math.pow(TAU * f, 2) * C) < 1e-7 || 1 / (Math.pow(TAU * f, 2) * C) > 2); t++) C = pickSeries(rng, E6, -11, -6);
      const L = 1 / (Math.pow(TAU * f, 2) * C);
      return { type: 'numeric', q: 'What inductance resonates with a **' + E(C, 'F') + '** capacitor at **' + E(f, 'Hz') + '**?', answer: L, unit: 'H', calc: K`1/((2*pi*${f})^2*${C})`, hint: 'Rearrange: $L = 1/((2\\pi f)^2 C)$.', solution: ['$L = \\frac{1}{(2\\pi f)^2 C} = \\frac{1}{(2\\pi \\times ' + TX(f, 'Hz') + ')^2 \\times ' + TX(C, 'F') + '}$', '$L$ = **' + E(L, 'H') + '**'] };
    },
  });

  /* 10 ─ Q and bandwidth ---------------------------------------------------------- */
  EL.exercise({
    id: 'resonance-q-bandwidth',
    subcategory: SUB,
    lesson: 'resonance',
    title: 'Q and bandwidth',
    description: 'Relate a resonant circuit’s Q, resonant frequency, bandwidth and half-power frequencies.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['BW', 'Q', 'f2', 'Qcirc']);
      const fr = rng.pick([1e3, 2.5e3, 5e3, 10e3, 100e3, 455e3, 1e6, 10.7e6]);
      const Q = rng.pick([5, 8, 10, 12, 20, 25, 40, 50, 80, 100]);
      const BW = fr / Q;
      if (kind === 'BW') return { type: 'numeric', q: 'A tuned circuit resonates at **' + E(fr, 'Hz') + '** with a Q of **' + Q + '**. What is its bandwidth?', answer: BW, unit: 'Hz', calc: K`${fr}/${Q}`, hint: '$BW = f_r/Q$.', solution: ['$BW = f_r / Q = ' + TX(fr, 'Hz') + ' / ' + Q + '$ = **' + E(BW, 'Hz') + '**'] };
      if (kind === 'Q') return { type: 'numeric', q: 'A resonance curve peaks at **' + E(fr, 'Hz') + '** and its half-power points are **' + E(BW, 'Hz') + '** apart. What is the Q?', answer: Q, calc: K`${fr}/${R3(BW)}`, hint: '$Q = f_r / BW$.', solution: ['$Q = f_r / BW = ' + TX(fr, 'Hz') + ' / ' + TX(R3(BW), 'Hz') + '$ = **' + N(fr / R3(BW), 3) + '**'] };
      if (kind === 'f2') return { type: 'numeric', q: 'A circuit resonates at **' + E(fr, 'Hz') + '** with Q = **' + Q + '**. Estimate its upper half-power frequency $f_2$.', answer: fr + BW / 2, unit: 'Hz', tolerance: 0.01, calc: [{ expr: K`${fr}/${Q}`, label: '$BW = f_r/Q$' }, { expr: K`${fr}+Ans/2`, label: '$f_2 \\approx f_r + BW/2$' }], hint: 'For a reasonably high Q the half-power points sit at about $f_r \\pm BW/2$.', solution: ['$BW = f_r/Q = ' + TX(BW, 'Hz') + '$', '$f_2 \\approx f_r + BW/2$ = **' + E(fr + BW / 2, 'Hz', 4) + '**'] };
      const L = pickSeries(rng, E6, -4, -1);
      const C = pickSeries(rng, E6, -9, -6);
      const f0 = 1 / (TAU * Math.sqrt(L * C));
      const X = TAU * f0 * L;
      const R = Number((X / Q).toPrecision(2));
      const Qx = X / R;
      return { type: 'numeric', q: 'A series circuit has L = **' + E(L, 'H') + '**, C = **' + E(C, 'F') + '** and a total resistance of **' + E(R, 'Ω') + '**. What is its bandwidth?', answer: f0 / Qx, unit: 'Hz', calc: [{ expr: K`1/(2*pi*sqrt(${L}*${C}))`, label: '$f_r = 1/(2\\pi\\sqrt{LC})$', store: 'A' }, { expr: K`2*pi*A*${L}`, label: '$X_L = 2\\pi f_r L$ (Ω)', unit: 'Ω' }, { expr: K`Ans/${R}`, label: '$Q = X_L/R$' }, { expr: 'A/Ans', label: '$BW = f_r/Q$' }], hint: 'Find $f_r$ and $X_L$ there, then $Q = X_L/R$ and $BW = f_r/Q$ (or directly $BW = R/(2\\pi L)$).', solution: ['$f_r = 1/(2\\pi\\sqrt{LC}) = ' + TX(f0, 'Hz') + '$', '$X_L = 2\\pi f_r L = ' + TX(X, 'Ω') + '$, so $Q = X_L/R = ' + N(Qx, 3) + '$', '$BW = f_r/Q$ = **' + E(f0 / Qx, 'Hz') + '** (the same as $R/(2\\pi L)$)'] };
    },
  });

  /* 11 ─ voltage magnification ---------------------------------------------------- */
  EL.exercise({
    id: 'resonance-vc-rise',
    subcategory: SUB,
    lesson: 'resonance',
    title: 'Voltage across L and C at resonance',
    description: 'At series resonance the current is V/R and the voltages across L and C are Q times the supply.',
    difficulty: 2,
    generate(rng) {
      const L = pickSeries(rng, E6, -4, -1);
      const C = pickSeries(rng, E6, -9, -6);
      const f0 = 1 / (TAU * Math.sqrt(L * C));
      const X = TAU * f0 * L;
      const R = Number((X / rng.pick([5, 8, 10, 15, 20, 30, 50])).toPrecision(2));
      const Q = X / R;
      const Vs = [0.1, 0.2, 0.5, 1, 2, 5].filter((v) => v / R <= 0.5 && v * Q <= 120);
      const V = Vs.length ? rng.pick(Vs) : 0.1;
      const kind = rng.pick(['VC', 'I', 'Vsrc']);
      const kX = { expr: K`sqrt(${L}/${C})`, label: '$X_L = X_C = \\sqrt{L/C}$ (Ω)', unit: 'Ω' };
      const kQ = { expr: K`Ans/${R}`, label: '$Q = X/R$' };
      const setup = 'A series circuit with L = **' + E(L, 'H') + '**, C = **' + E(C, 'F') + '** and R = **' + E(R, 'Ω') + '**';
      if (kind === 'VC') return { type: 'numeric', q: setup + ' is driven at resonance by **' + E(V, 'V') + ' rms**. What is the voltage across the capacitor?', answer: Q * V, unit: 'V', calc: [kX, kQ, { expr: K`Ans*${V}`, label: '$V_C = Q \\cdot V$' }], hint: 'Find $X_L$ (= $X_C$) at resonance and Q = X/R; then $V_C = Q \\cdot V$.', solution: ['$f_r = 1/(2\\pi\\sqrt{LC}) = ' + TX(f0, 'Hz') + '$ and $X_C = X_L = \\sqrt{L/C} = ' + TX(X, 'Ω') + '$', '$Q = X/R = ' + N(Q, 3) + '$', '$V_C = Q \\cdot V$ = **' + E(Q * V, 'V') + '**'] };
      if (kind === 'I') return { type: 'numeric', q: setup + ' is driven at resonance by **' + E(V, 'V') + ' rms**. What current flows?', answer: V / R, unit: 'A', calc: K`${V}/${R}`, hint: 'At resonance the reactances cancel and Z = R.', solution: ['At resonance $Z = R = ' + TX(R, 'Ω') + '$', '$I = V/R$ = **' + E(V / R, 'A') + '**'] };
      const VC = Number((Q * V).toPrecision(3));
      return { type: 'numeric', q: setup + ' is at resonance and the capacitor voltage is **' + E(VC, 'V') + '**. What is the supply voltage?', answer: VC / Q, unit: 'V', calc: [kX, kQ, { expr: K`${VC}/Ans`, label: '$V = V_C/Q$' }], hint: '$V = V_C / Q$, with $Q = \\sqrt{L/C}/R$.', solution: ['$X = \\sqrt{L/C} = ' + TX(X, 'Ω') + '$, so $Q = X/R = ' + N(Q, 3) + '$', '$V = V_C/Q$ = **' + E(VC / Q, 'V') + '**'] };
    },
  });

  /* 12 ─ decibels ------------------------------------------------------------------ */
  EL.exercise({
    id: 'db-voltage-ratio',
    subcategory: SUB,
    lesson: 'passive-filters',
    title: 'Decibels',
    description: 'Convert voltage and power ratios to decibels and back, and work with dBm.',
    difficulty: 1,
    generate(rng) {
      const kind = rng.pick(['v2db', 'v2db', 'p2db', 'db2v', 'dbm']);
      if (kind === 'v2db') {
        const vin = rng.pick([0.1, 0.5, 1, 2, 5, 10]);
        const r = rng.pick([0.02, 0.05, 0.1, 0.2, 0.25, 0.3, 0.45, 0.6, 0.8, 1.5, 2.5, 4, 8, 15, 30, 50, 120]);
        const vout = vin * r;
        const db = 20 * Math.log10(r);
        return { type: 'numeric', q: 'A circuit turns **' + E(vin, 'V') + '** into **' + E(vout, 'V') + '**. What is its voltage gain in dB? (A loss is negative.)', answer: db, unit: 'dB', tolerance: dbTol(db), calc: [{ expr: K`${vout}/${vin}`, label: 'Ratio $V_{out}/V_{in}$' }, { expr: '20*log(Ans)', label: '$G = 20\\log_{10}$(ratio)' }], hint: '$G = 20\\log_{10}(V_{out}/V_{in})$.', solution: ['Ratio $= ' + TX(vout, 'V') + ' / ' + TX(vin, 'V') + ' = ' + N(r) + '$', '$G = 20\\log_{10}(' + N(r) + ')$ = **' + F(db, 2) + ' dB**'] };
      }
      if (kind === 'p2db') {
        const r = rng.pick([0.001, 0.005, 0.01, 0.05, 0.25, 0.5, 2, 4, 20, 50, 200, 1000]);
        const db = 10 * Math.log10(r);
        return { type: 'numeric', q: 'The output power of a stage is **' + N(r) + '** times its input power. Express the gain in dB.', answer: db, unit: 'dB', tolerance: dbTol(db), calc: K`10*log(${r})`, hint: 'For powers, $G = 10\\log_{10}(P_2/P_1)$.', solution: ['$G = 10\\log_{10}(' + N(r) + ')$ = **' + F(db, 2) + ' dB**'] };
      }
      if (kind === 'db2v') {
        const db = rng.pick([-40, -30, -26, -20, -12, -10, -6, -3, 3, 6, 10, 14, 20, 34, 40]);
        const r = Math.pow(10, db / 20);
        return { type: 'numeric', q: (db > 0 ? 'An amplifier’s voltage gain is **' + N(db) + ' dB**. How many times larger than the input voltage is the output voltage?' : 'A filter’s response is **' + N(db) + ' dB** at some frequency. What fraction of the input voltage appears at the output?'), answer: r, tolerance: 0.01, calc: 'pow10(' + db + '/20)', hint: 'Undo the log: $V_{out}/V_{in} = 10^{G/20}$.', solution: ['$V_{out}/V_{in} = 10^{' + N(db) + '/20}$ = **' + N(r, 3) + '**'] };
      }
      const toDbm = rng.bool();
      if (toDbm) {
        const P = rng.pick([1e-6, 10e-6, 0.1e-3, 0.5e-3, 2e-3, 10e-3, 50e-3, 0.1, 0.25, 1, 5, 20]);
        const dbm = 10 * Math.log10(P / 1e-3);
        return { type: 'numeric', q: 'Express **' + E(P, 'W') + '** in dBm.', answer: dbm, unit: 'dBm', tolerance: dbTol(dbm), calc: K`10*log(${P}/1e-3)`, hint: 'dBm is decibels relative to 1 mW: $10\\log_{10}(P / 1\\text{ mW})$.', solution: ['$10\\log_{10}(' + TX(P, 'W') + ' / 1\\text{ mW}) = 10\\log_{10}(' + N(P / 1e-3) + ')$', '= **' + F(dbm, 1) + ' dBm**'] };
      }
      const dbm = rng.pick([-30, -20, -10, -3, 0, 3, 10, 13, 20, 27, 30, 40]);
      const P = 1e-3 * Math.pow(10, dbm / 10);
      return { type: 'numeric', q: 'A transmitter delivers **' + N(dbm) + ' dBm**. What power is that?', answer: P, unit: 'W', tolerance: 0.01, calc: '1e-3*pow10(' + dbm + '/10)', hint: '$P = 1\\text{ mW} \\times 10^{\\text{dBm}/10}$.', solution: ['$P = 1\\text{ mW} \\times 10^{' + N(dbm) + '/10}$ = **' + E(P, 'W') + '**'] };
    },
  });

  /* 13 ─ cutoff frequency ---------------------------------------------------------- */
  EL.exercise({
    id: 'rc-filter-cutoff',
    subcategory: SUB,
    lesson: 'passive-filters',
    title: 'Cutoff frequency',
    description: 'Find the −3 dB frequency of RC and RL filters, or choose a component for a required cutoff.',
    difficulty: 1,
    generate(rng) {
      const kind = rng.pick(['rc', 'rc', 'rl', 'pickC']);
      if (kind === 'rc') {
        let R = pickSeries(rng, E12, 2, 5);
        let C = pickSeries(rng, E6, -9, -5);
        for (let t = 0; t < 40 && (1 / (TAU * R * C) < 10 || 1 / (TAU * R * C) > 1e6); t++) {
          R = pickSeries(rng, E12, 2, 5);
          C = pickSeries(rng, E6, -9, -5);
        }
        const fc = 1 / (TAU * R * C);
        const lp = rng.bool();
        return { type: 'numeric', q: 'An RC ' + (lp ? 'low-pass' : 'high-pass') + ' filter uses **' + E(R, 'Ω') + '** and **' + E(C, 'F') + '**. What is its cutoff frequency?', answer: fc, unit: 'Hz', calc: K`1/(2*pi*${R}*${C})`, hint: '$f_c = 1/(2\\pi R C)$ — the same for low-pass and high-pass.', solution: ['$f_c = \\frac{1}{2\\pi R C} = \\frac{1}{2\\pi \\times ' + TX(R, 'Ω') + ' \\times ' + TX(C, 'F') + '}$', '$f_c$ = **' + E(fc, 'Hz') + '**'] };
      }
      if (kind === 'rl') {
        let R = pickSeries(rng, E12, 1, 4);
        let L = pickSeries(rng, E6, -4, 0);
        for (let t = 0; t < 40 && (R / (TAU * L) < 10 || R / (TAU * L) > 1e6); t++) {
          R = pickSeries(rng, E12, 1, 4);
          L = pickSeries(rng, E6, -4, 0);
        }
        const fc = R / (TAU * L);
        return { type: 'numeric', q: 'An RL filter uses a **' + E(L, 'H') + '** coil and a **' + E(R, 'Ω') + '** resistor. What is its cutoff frequency?', answer: fc, unit: 'Hz', calc: K`${R}/(2*pi*${L})`, hint: 'For RL, $f_c = R/(2\\pi L)$.', solution: ['$f_c = \\frac{R}{2\\pi L} = \\frac{' + TX(R, 'Ω') + '}{2\\pi \\times ' + TX(L, 'H') + '}$', '$f_c$ = **' + E(fc, 'Hz') + '**'] };
      }
      const R = pickSeries(rng, E12, 3, 5);
      const fc = rng.pick([20, 50, 100, 300, 1000, 3000, 10000, 20000]);
      const C = 1 / (TAU * R * fc);
      return { type: 'numeric', q: 'A coupling capacitor feeds a **' + E(R, 'Ω') + '** input resistance. What capacitance puts the high-pass cutoff at **' + E(fc, 'Hz') + '**?', answer: C, unit: 'F', calc: K`1/(2*pi*${fc}*${R})`, hint: 'Rearrange: $C = 1/(2\\pi f_c R)$.', solution: ['$C = \\frac{1}{2\\pi f_c R} = \\frac{1}{2\\pi \\times ' + TX(fc, 'Hz') + ' \\times ' + TX(R, 'Ω') + '}$', '$C$ = **' + E(C, 'F') + '** (in practice choose the next larger standard value)'] };
    },
  });

  /* 14 ─ filter output at a frequency ---------------------------------------------- */
  EL.exercise({
    id: 'rc-filter-output',
    subcategory: SUB,
    lesson: 'passive-filters',
    title: 'Filter output at a given frequency',
    description: 'Find the output voltage, gain in dB or phase shift of a first-order RC filter at any frequency.',
    difficulty: 2,
    generate(rng) {
      const R = pickSeries(rng, E12, 2, 5);
      const C = pickSeries(rng, E6, -9, -6);
      const fc = 1 / (TAU * R * C);
      const lp = rng.bool();
      const kind = rng.pick(['vout', 'db', 'phase']);
      // a gain in dB is only worth asking where the filter is doing something: deep in the pass band it is 0.00 dB
      const f = round2(fc * rng.pick(kind !== 'db' ? [0.1, 0.2, 0.5, 2, 3, 5, 10, 20, 50] : lp ? [0.5, 2, 3, 5, 10, 20, 50] : [0.1, 0.2, 0.5, 2, 3]));
      const x = f / fc;
      const g = lp ? 1 / Math.sqrt(1 + x * x) : x / Math.sqrt(1 + x * x);
      const ph = lp ? -Math.atan(x) / RAD : 90 - Math.atan(x) / RAD;
      const vin = rng.pick([1, 2, 5, 10]);
      const name = lp ? 'low-pass' : 'high-pass';
      const setup = 'An RC ' + name + ' filter has R = **' + E(R, 'Ω') + '** and C = **' + E(C, 'F') + '**. The input is **' + vin + ' V rms at ' + E(f, 'Hz') + '**.';
      const s1 = '$f_c = 1/(2\\pi R C) = ' + TX(fc, 'Hz') + '$, so $f/f_c = ' + N(x, 4) + '$';
      const s2 = lp ? '$V_{out}/V_{in} = \\frac{1}{\\sqrt{1 + (f/f_c)^2}} = ' + N(g, 4) + '$' : '$V_{out}/V_{in} = \\frac{f/f_c}{\\sqrt{1 + (f/f_c)^2}} = ' + N(g, 4) + '$';
      const kfc = { expr: K`1/(2*pi*${R}*${C})`, label: '$f_c = 1/(2\\pi R C)$ (Hz)', unit: 'Hz' };
      const kx = { expr: K`${f}/Ans`, label: '$f/f_c$', store: 'A' };
      const kg = { expr: lp ? '1/sqrt(1+A^2)' : 'A/sqrt(1+A^2)', label: lp ? '$V_{out}/V_{in} = 1/\\sqrt{1 + (f/f_c)^2}$' : '$V_{out}/V_{in} = (f/f_c)/\\sqrt{1 + (f/f_c)^2}$' };
      if (kind === 'vout') return { type: 'numeric', q: setup + ' What is the output voltage?', answer: g * vin, unit: 'V', calc: [kfc, kx, kg, { expr: K`Ans*${vin}`, label: '$V_{out}$' }], hint: 'Find $f_c$, then use the first-order formula for the ratio.', solution: [s1, s2, '$V_{out} = ' + N(g, 4) + ' \\times ' + vin + '\\text{ V}$ = **' + E(g * vin, 'V') + '**'] };
      if (kind === 'db') return { type: 'numeric', q: setup + ' What is the gain in dB at this frequency?', answer: 20 * Math.log10(g), unit: 'dB', tolerance: dbTol(20 * Math.log10(g)), calc: [kfc, kx, kg, { expr: '20*log(Ans)', label: '$G = 20\\log_{10}(V_{out}/V_{in})$' }], hint: 'Find the voltage ratio, then $20\\log_{10}$ of it.', solution: [s1, s2, '$G = 20\\log_{10}(' + N(g, 4) + ')$ = **' + F(20 * Math.log10(g), 2) + ' dB**'] };
      return { type: 'numeric', q: setup + ' What is the phase of the output relative to the input, in degrees? (Negative = lagging.)', answer: ph, unit: '°', tolerance: degTol(ph), calc: [kfc, kx, { expr: lp ? '-atan(A)' : '90-atan(A)', label: lp ? '$\\phi = -\\arctan(f/f_c)$' : '$\\phi = 90° - \\arctan(f/f_c)$' }], hint: lp ? '$\\phi = -\\arctan(f/f_c)$.' : '$\\phi = 90° - \\arctan(f/f_c)$.', solution: [s1, (lp ? '$\\phi = -\\arctan(' + N(x, 4) + ')$' : '$\\phi = 90° - \\arctan(' + N(x, 4) + ')$') + ' = **' + F(ph) + '°**'] };
    },
  });

  /* 15 ─ reading the scope ------------------------------------------------------------ */
  EL.exercise({
    id: 'scope-reading',
    subcategory: SUB,
    lesson: 'oscilloscope',
    title: 'Reading an oscilloscope screen',
    description: 'Turn divisions, volts/div and time/div into peak-to-peak, peak and rms voltage, period and frequency.',
    difficulty: 1,
    generate(rng) {
      const kind = rng.pick(['vpp', 'vrms', 'f', 'probe']);
      const vdiv = rng.pick([0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5]);
      const div = rng.pick([2.4, 3, 3.6, 4, 4.4, 5, 5.2, 6, 6.8, 7.2]);
      if (kind === 'vpp') return { type: 'numeric', q: 'A sine wave on a scope set to **' + E(vdiv, 'V') + '/div** is **' + div + ' divisions** from its lowest to its highest point. What is its peak-to-peak voltage?', answer: div * vdiv, unit: 'V', calc: K`${div}*${vdiv}`, hint: 'Voltage = divisions × volts/div.', solution: ['$V_{pp} = ' + div + ' \\times ' + TX(vdiv, 'V') + '$ = **' + E(div * vdiv, 'V') + '**'] };
      if (kind === 'vrms') return { type: 'numeric', q: 'A sine wave on a scope set to **' + E(vdiv, 'V') + '/div** is **' + div + ' divisions** from peak to peak. What is its rms value?', answer: (div * vdiv) / 2 / Math.SQRT2, unit: 'V', calc: [{ expr: K`${div}*${vdiv}`, label: '$V_{pp}$ = divisions × volts/div' }, { expr: 'Ans/2', label: '$V_p = V_{pp}/2$' }, { expr: 'Ans/sqrt(2)', label: '$V_{rms} = V_p/\\sqrt{2}$' }], hint: 'Find $V_{pp}$, halve it for $V_p$, then divide by $\\sqrt{2}$.', solution: ['$V_{pp} = ' + div + ' \\times ' + TX(vdiv, 'V') + ' = ' + TX(div * vdiv, 'V') + '$', '$V_p = V_{pp}/2 = ' + TX((div * vdiv) / 2, 'V') + '$', '$V_{rms} = V_p/\\sqrt{2}$ = **' + E((div * vdiv) / 2 / Math.SQRT2, 'V') + '**'] };
      if (kind === 'f') {
        const tdiv = rng.pick([1e-6, 2e-6, 5e-6, 10e-6, 20e-6, 50e-6, 0.1e-3, 0.2e-3, 0.5e-3, 1e-3, 2e-3, 5e-3]);
        const nd = rng.pick([2, 2.5, 3.2, 4, 5, 6.4, 8]);
        const T = nd * tdiv;
        return { type: 'numeric', q: 'With the time base at **' + E(tdiv, 's') + '/div**, one cycle of a waveform spans **' + nd + ' divisions**. What is its frequency?', answer: 1 / T, unit: 'Hz', calc: [{ expr: K`${nd}*${tdiv}`, label: 'Period $T$ (s)', unit: 's' }, { expr: '1/Ans', label: '$f = 1/T$' }], hint: 'Period = divisions × time/div; f = 1/T.', solution: ['$T = ' + nd + ' \\times ' + TX(tdiv, 's') + ' = ' + TX(T, 's') + '$', '$f = 1/T$ = **' + E(1 / T, 'Hz') + '**'] };
      }
      // probe mismatch: a ×10 probe with the channel left at ×1
      const vd = Math.min(vdiv, 1);
      const shown = div * vd;
      return { type: 'numeric', q: 'A ×10 probe is used but the channel is still set to ×1. The trace is **' + div + ' divisions** peak to peak at an indicated **' + E(vd, 'V') + '/div**. What is the real peak-to-peak voltage at the probe tip?', answer: shown * 10, unit: 'V', calc: [{ expr: K`${div}*${vd}`, label: 'Indicated $V_{pp}$' }, { expr: 'Ans*10', label: 'The probe divided by ten: × 10' }], hint: 'The probe divides by ten and the scope has not been told to multiply back.', solution: ['Indicated: $' + div + ' \\times ' + TX(vd, 'V') + ' = ' + TX(shown, 'V') + '$', 'The probe divided the signal by ten, so the real value is **' + E(shown * 10, 'V') + '**'] };
    },
  });

  /* 16 ─ phase and duty cycle from the screen ----------------------------------------- */
  EL.exercise({
    id: 'scope-phase-duty',
    subcategory: SUB,
    lesson: 'oscilloscope',
    title: 'Phase and duty cycle on the scope',
    description: 'Measure the phase difference between two channels and the duty cycle of a pulse wave.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['phaseDiv', 'phaseTime', 'duty', 'width']);
      if (kind === 'phaseDiv') {
        const T = rng.pick([4, 5, 6, 8, 10]);
        const dt = Number((T * rng.pick([0.05, 0.1, 0.125, 0.15, 0.2, 0.25, 0.3])).toFixed(2));
        const ph = (dt / T) * 360;
        return { type: 'numeric', q: 'Two sine waves of the same frequency are on the screen. One period spans **' + T + ' divisions** and CH2 crosses zero (rising) **' + dt + ' divisions** after CH1. By how many degrees does CH2 lag?', answer: ph, unit: '°', tolerance: degTol(ph), calc: K`${dt}/${T}*360`, hint: '$\\phi = (\\Delta t / T) \\times 360°$; the units cancel, so divisions are fine.', solution: ['$\\phi = \\frac{' + dt + '}{' + T + '} \\times 360°$ = **' + F(ph) + '°**'] };
      }
      if (kind === 'phaseTime') {
        const f = rng.pick([50, 60, 100, 400, 1000, 2000, 5000, 10000]);
        const T = 1 / f;
        const frac = rng.pick([0.05, 0.08, 0.1, 0.125, 0.2, 0.25, 0.3, 0.35]);
        const dt = T * frac;
        return { type: 'numeric', q: 'The input and output of a filter are both **' + E(f, 'Hz') + '** sine waves. The output’s zero crossings come **' + E(dt, 's') + '** after the input’s. What is the phase shift in degrees (as a positive lag)?', answer: frac * 360, unit: '°', tolerance: degTol(frac * 360), calc: [{ expr: K`1/${f}`, label: 'Period $T = 1/f$ (s)', unit: 's' }, { expr: K`${R3(dt)}/Ans*360`, label: '$\\phi = (\\Delta t/T) \\times 360°$' }], hint: 'Find the period, then $\\phi = (\\Delta t/T) \\times 360°$.', solution: ['$T = 1/f = ' + TX(T, 's') + '$', '$\\phi = \\frac{' + TX(dt, 's') + '}{' + TX(T, 's') + '} \\times 360°$ = **' + F(frac * 360) + '°**'] };
      }
      const T = rng.pick([4, 5, 8, 10]);
      const hi = Number((T * rng.pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.6, 0.75, 0.8])).toFixed(2));
      if (kind === 'duty') return { type: 'numeric', q: 'A pulse wave is high for **' + hi + ' divisions** and one period spans **' + T + ' divisions**. What is its duty cycle in percent?', answer: (100 * hi) / T, unit: '%', tolerance: 0.01, calc: K`${hi}/${T}*100`, hint: 'Duty cycle = high time / period × 100 %.', solution: ['Duty cycle $= ' + hi + '/' + T + ' \\times 100\\,\\%$ = **' + N((100 * hi) / T, 3) + ' %**'] };
      const tdiv = rng.pick([1e-6, 10e-6, 50e-6, 0.1e-3, 0.5e-3, 1e-3]);
      return { type: 'numeric', q: 'At **' + E(tdiv, 's') + '/div**, a pulse wave is high for **' + hi + ' divisions** of a period that spans **' + T + ' divisions**. How long is each pulse?', answer: hi * tdiv, unit: 's', calc: K`${hi}*${tdiv}`, hint: 'Time = divisions × time/div.', solution: ['$t_{high} = ' + hi + ' \\times ' + TX(tdiv, 's') + '$ = **' + E(hi * tdiv, 's') + '**', 'The duty cycle is ' + N((100 * hi) / T, 3) + ' % and the frequency ' + E(1 / (T * tdiv), 'Hz') + '.'] };
    },
  });
})();
