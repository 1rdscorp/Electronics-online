/* AC & Reactive Circuits — practice generators.
 * Every generator returns a numeric question with the answer in base units and a worked solution. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'ac-circuits';

  /** Engineering-notation formatting regardless of the learner's notation setting. */
  const E = (v, unit, digits) => U.fmt(v, unit || '', { notation: 'engineering', digits: digits || 3 });
  const S = (v, n) => U.sig(v, n || 4);
  /** A value with its unit for use inside a $formula$: 4.7\text{ µF}. */
  const TX = (v, unit) => {
    const s = E(v, unit, 4);
    const i = s.indexOf(' ');
    return i < 0 ? s : s.slice(0, i) + '\\text{ ' + s.slice(i + 1) + '}';
  };
  const E6 = [1, 1.5, 2.2, 3.3, 4.7, 6.8];
  const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
  /** A value from a decade series between two powers of ten (inclusive of lo decade, exclusive of hi). */
  const pickSeries = (rng, series, loExp, hiExp) => {
    const e = rng.int(loExp, hiExp - 1);
    return Number((rng.pick(series) * Math.pow(10, e)).toPrecision(3));
  };
  const deg = (d) => (d * Math.PI) / 180;
  /** A sine value for a worked product, with a negative one in parentheses: 170 × (−0.423). */
  const SN = (x) => (x < 0 ? '(' + S(x, 3) + ')' : S(x, 3));
  /** Calculator keys (q.calc): EL.calc.expr writes the numbers the way the learner keys them. */
  const K = (s, ...v) => EL.calc.expr(s, ...v);
  /** A value rounded as the question shows it (3 or 4 significant figures), so the keys use what the learner reads. */
  const R3 = (v) => Number(v.toPrecision(3));
  const R4 = (v) => Number(v.toPrecision(4));

  /* 1 ─ period and frequency ------------------------------------------- */
  EL.exercise({
    id: 'ac-period-frequency',
    subcategory: SUB,
    lesson: 'sine-wave',
    title: 'Period and frequency',
    description: 'Convert between the period of a wave and its frequency, including reading a period off a scope screen.',
    difficulty: 1,
    generate(rng) {
      const kind = rng.pick(['fToT', 'TToF', 'scope']);
      if (kind === 'fToT') {
        const f = rng.pick([60, 100, 120, 400, 800, 1000, 2500, 4000, 12500, 20000, 50000, 100000, 455000, 2e6]);
        const T = 1 / f;
        return {
          type: 'numeric',
          q: 'A sine wave has a frequency of **' + E(f, 'Hz') + '**. What is its period?',
          answer: T,
          unit: 's',
          calc: K`1/${f}`,
          hint: 'Period and frequency are reciprocals: $T = 1/f$.',
          solution: ['$T = \\frac{1}{f} = \\frac{1}{' + TX(f, 'Hz') + '}$', '$T$ = **' + E(T, 's') + '**'],
        };
      }
      if (kind === 'TToF') {
        const T = rng.pick([40e-3, 16.67e-3, 10e-3, 2.5e-3, 1e-3, 400e-6, 250e-6, 125e-6, 50e-6, 20e-6, 8e-6, 1e-6, 0.5e-6]);
        const f = 1 / T;
        return {
          type: 'numeric',
          q: 'One cycle of a waveform lasts **' + E(T, 's') + '**. What is its frequency?',
          answer: f,
          unit: 'Hz',
          calc: K`1/${R3(T)}`,
          hint: '$f = 1/T$. Convert the period to seconds first.',
          solution: ['$f = \\frac{1}{T} = \\frac{1}{' + TX(T, 's') + '}$', '$f$ = **' + E(f, 'Hz') + '**'],
        };
      }
      const div = rng.pick([2, 2.5, 4, 5, 6, 8]);
      const tdiv = rng.pick([10e-6, 20e-6, 50e-6, 0.1e-3, 0.2e-3, 0.5e-3, 1e-3, 2e-3, 5e-3]);
      const T = div * tdiv;
      return {
        type: 'numeric',
        q: 'On an oscilloscope set to **' + E(tdiv, 's') + '/div**, one complete cycle of a sine wave spans **' + div + ' divisions**. What is the frequency?',
        answer: 1 / T,
        unit: 'Hz',
        calc: [{ expr: K`${div}*${tdiv}`, label: 'Period $T$ = divisions × time/div (s)', unit: 's' }, { expr: '1/Ans', label: '$f = 1/T$' }],
        hint: 'Period = divisions × time per division; then $f = 1/T$.',
        solution: [
          '$T = ' + div + '\\text{ div} \\times ' + TX(tdiv, 's/div') + '$ = ' + E(T, 's'),
          '$f = 1/T$ = **' + E(1 / T, 'Hz') + '**',
        ],
      };
    },
  });

  /* 2 ─ peak, peak-to-peak, rms, average ------------------------------- */
  const SINE_VALUES = {
    Vp: { name: 'peak value $V_p$', k: 1 },
    Vpp: { name: 'peak-to-peak value $V_{pp}$', k: 2 },
    Vrms: { name: 'rms value $V_{rms}$', k: Math.SQRT1_2 },
    Vavg: { name: 'half-cycle average value', k: 2 / Math.PI },
  };
  const SINE_RULE = { Vp: '$V_p$', Vpp: '$V_{pp} = 2V_p$', Vrms: '$V_{rms} = 0.707\\,V_p$', Vavg: '$V_{avg} = 0.637\\,V_p$' };
  EL.exercise({
    id: 'ac-peak-rms',
    subcategory: SUB,
    lesson: 'sine-wave',
    title: 'Peak, peak-to-peak, rms and average',
    description: 'Convert between the different ways of stating the size of a sine wave.',
    difficulty: 1,
    generate(rng) {
      const keys = Object.keys(SINE_VALUES);
      const from = rng.pick(['Vp', 'Vpp', 'Vrms', 'Vrms', 'Vp']);
      let to;
      do to = rng.pick(keys);
      while (to === from);
      const given = rng.pick([1.5, 2.5, 3.3, 5, 6, 8.5, 10, 12, 15, 24, 30, 48, 100, 120, 170, 240, 340]);
      const Vp = given / SINE_VALUES[from].k;
      const ans = Vp * SINE_VALUES[to].k;
      const steps = [];
      if (from !== 'Vp') steps.push('First find the peak: ' + SINE_RULE[from] + ', so $V_p$ = ' + S(given) + ' V ÷ ' + S(SINE_VALUES[from].k, 4) + ' = ' + E(Vp, 'V', 4));
      if (to !== 'Vp') steps.push((from === 'Vp' ? '' : 'Then ') + SINE_RULE[to] + ' = **' + E(ans, 'V', 3) + '**');
      else steps.push('$V_p$ = **' + E(ans, 'V', 3) + '**');
      // keys follow the solution: divide by the factor to reach the peak, then multiply by the rule's factor
      const KF = { Vpp: 2, Vrms: 0.707, Vavg: 0.637 };
      const calc = [];
      if (from !== 'Vp') calc.push({ expr: K`${given}/${Number(S(SINE_VALUES[from].k, 4))}`, label: 'Peak $V_p$' });
      if (to !== 'Vp') calc.push({ expr: from === 'Vp' ? K`${KF[to]}*${given}` : K`${KF[to]}*Ans`, label: SINE_RULE[to] });
      return {
        type: 'numeric',
        q: 'A sine wave has ' + (from === 'Vrms' ? 'an ' : 'a ') + SINE_VALUES[from].name + ' of **' + S(given) + ' V**. What is its ' + SINE_VALUES[to].name + '?',
        answer: ans,
        unit: 'V',
        calc,
        hint: 'Go through the peak value: $V_{pp} = 2V_p$, $V_{rms} = 0.707V_p$, half-cycle average $= 0.637V_p$.',
        solution: steps,
      };
    },
  });

  /* 3 ─ instantaneous value -------------------------------------------- */
  EL.exercise({
    id: 'ac-instantaneous',
    subcategory: SUB,
    lesson: 'sine-wave',
    title: 'Instantaneous value of a sine wave',
    description: 'Use v = Vp sin θ to find the voltage at a given angle (or a given time).',
    difficulty: 2,
    generate(rng) {
      let th;
      do th = rng.int(1, 71) * 5;
      while (Math.abs(Math.sin(deg(th))) < 0.25);
      const useRms = rng.bool(0.35);
      const useTime = !useRms && rng.bool(0.35);
      const Vp = rng.pick([5, 10, 12, 15, 20, 40, 50, 100, 170, 340]);
      const v = Vp * Math.sin(deg(th));
      if (useTime) {
        const f = rng.pick([60, 100, 400, 1000]);
        const t = th / 360 / f;
        return {
          type: 'numeric',
          q: 'A ' + f + ' Hz sine wave with a peak of **' + Vp + ' V** starts at zero going positive at $t = 0$. What is its voltage at $t$ = **' + E(t, 's', 4) + '**?',
          answer: v,
          unit: 'V',
          tolerance: 0.03,
          calc: [
            { expr: K`1/${f}`, label: 'Period $T = 1/f$ (s)', unit: 's' },
            { expr: K`360*${R4(t)}/Ans`, label: 'Angle θ = 360° × t/T (degrees)' },
            { expr: K`${Vp}*sin(Ans)`, label: '$v = V_p\\,\\text{sin}\\,\\theta$' },
          ],
          hint: 'Find the angle first: θ = 360° × t / T, with T = 1/f.',
          solution: [
            '$T = 1/f$ = ' + E(1 / f, 's', 4) + ', so θ = 360° × ' + E(t, 's', 4) + ' / ' + E(1 / f, 's', 4) + ' = ' + th + '°',
            '$v = V_p\\,\\text{sin}\\,\\theta = ' + Vp + ' \\times \\text{sin}\\,' + th + '° = ' + Vp + ' \\times ' + SN(Math.sin(deg(th))) + '$ = **' + E(v, 'V') + '**',
          ],
        };
      }
      if (useRms) {
        const Vrms = rng.pick([6, 10, 12, 24, 120, 240]);
        const Vp2 = Vrms * Math.SQRT2;
        const v2 = Vp2 * Math.sin(deg(th));
        return {
          type: 'numeric',
          q: 'A sine-wave supply is rated **' + Vrms + ' V rms**. What is its instantaneous voltage at θ = **' + th + '°**?',
          answer: v2,
          unit: 'V',
          tolerance: 0.03,
          calc: [{ expr: K`1.414*${Vrms}`, label: 'Peak $V_p = 1.414\\,V_{rms}$' }, { expr: K`Ans*sin(${th})`, label: '$v = V_p\\,\\text{sin}\\,\\theta$' }],
          hint: 'Convert to peak first ($V_p = 1.414\\,V_{rms}$), then use $v = V_p\\,\\text{sin}\\,\\theta$.',
          solution: [
            '$V_p = 1.414 \\times ' + Vrms + '$ = ' + S(Vp2, 4) + ' V',
            '$v = ' + S(Vp2, 4) + ' \\times \\text{sin}\\,' + th + '° = ' + S(Vp2, 4) + ' \\times ' + SN(Math.sin(deg(th))) + '$ = **' + E(v2, 'V') + '**',
          ],
        };
      }
      return {
        type: 'numeric',
        q: 'A sine wave has a peak value of **' + Vp + ' V**. What is the instantaneous voltage at θ = **' + th + '°**?',
        answer: v,
        unit: 'V',
        tolerance: 0.03,
        calc: K`${Vp}*sin(${th})`,
        hint: '$v = V_p\\,\\text{sin}\\,\\theta$. Between 180° and 360° the answer is negative.',
        solution: ['$v = V_p\\,\\text{sin}\\,\\theta = ' + Vp + ' \\times \\text{sin}\\,' + th + '°$', '$= ' + Vp + ' \\times ' + SN(Math.sin(deg(th))) + '$ = **' + E(v, 'V') + '**'],
      };
    },
  });

  /* 4 ─ Q = CV ---------------------------------------------------------- */
  EL.exercise({
    id: 'cap-charge-q',
    subcategory: SUB,
    lesson: 'capacitors',
    title: 'Charge, capacitance and voltage (Q = CV)',
    description: 'Find the charge stored, the capacitance or the voltage using Q = CV.',
    difficulty: 1,
    generate(rng) {
      const C = pickSeries(rng, E6, -9, -3); // 1 nF … 680 µF
      const V = rng.pick([3.3, 5, 6, 9, 12, 15, 24, 50, 100, 250]);
      const Q = C * V;
      const kind = rng.pick(['Q', 'Q', 'C', 'V']);
      if (kind === 'Q') {
        return {
          type: 'numeric',
          q: 'A **' + E(C, 'F') + '** capacitor is charged to **' + V + ' V**. How much charge is on each plate?',
          answer: Q,
          unit: 'C',
          calc: K`${C}*${V}`,
          hint: '$Q = {C}{V}$, with C in farads.',
          solution: ['$Q = {C}{V} = ' + TX(C, 'F') + ' \\times ' + V + '\\text{ V}$', '$Q$ = **' + E(Q, 'C') + '**'],
        };
      }
      if (kind === 'C') {
        return {
          type: 'numeric',
          q: 'A capacitor holds **' + E(Q, 'C') + '** of charge when **' + V + ' V** is across it. What is its capacitance?',
          answer: C,
          unit: 'F',
          calc: K`${R3(Q)}/${V}`,
          hint: '$C = Q/V$.',
          solution: ['$C = Q/V = ' + TX(Q, 'C') + ' / ' + V + '\\text{ V}$', '$C$ = **' + E(C, 'F') + '**'],
        };
      }
      return {
        type: 'numeric',
        q: 'A **' + E(C, 'F') + '** capacitor holds **' + E(Q, 'C') + '** of charge. What is the voltage across it?',
        answer: V,
        unit: 'V',
        calc: K`${R3(Q)}/${C}`,
        hint: '$V = Q/C$.',
        solution: ['$V = Q/C = ' + TX(Q, 'C') + ' / ' + TX(C, 'F') + '$', '$V$ = **' + S(V) + ' V**'],
      };
    },
  });

  /* 5 ─ energy ½CV² ----------------------------------------------------- */
  EL.exercise({
    id: 'cap-energy',
    subcategory: SUB,
    lesson: 'capacitors',
    title: 'Energy stored in a capacitor',
    description: 'Use W = ½CV² to find stored energy, or the voltage needed to store a given energy.',
    difficulty: 2,
    generate(rng) {
      let C, V, W;
      do {
        C = pickSeries(rng, E6, -6, -1); // 1 µF … 68 mF
        V = rng.pick([5, 9, 12, 16, 25, 35, 50, 63, 100, 200, 400]);
        W = 0.5 * C * V * V;
      } while (W < 1e-4 || W > 300 || (C > 2e-3 && V > 63));
      if (rng.bool(0.7)) {
        return {
          type: 'numeric',
          q: 'How much energy is stored in a **' + E(C, 'F') + '** capacitor charged to **' + V + ' V**?',
          answer: W,
          unit: 'J',
          calc: K`0.5*${C}*${V}^2`,
          hint: '$W = \\frac{1}{2}{C}{V}^2$ — square the voltage.',
          solution: ['$W = \\frac{1}{2}{C}{V}^2 = 0.5 \\times ' + TX(C, 'F') + ' \\times (' + V + '\\text{ V})^2$', '$W$ = **' + E(W, 'J') + '**'],
        };
      }
      return {
        type: 'numeric',
        q: 'To what voltage must a **' + E(C, 'F') + '** capacitor be charged to store **' + E(W, 'J', 4) + '**?',
        answer: V,
        unit: 'V',
        calc: K`sqrt(2*${R4(W)}/${C})`,
        hint: 'Rearrange: $V = \\sqrt{2W/C}$.',
        solution: ['$V = \\sqrt{\\frac{2W}{C}} = \\sqrt{\\frac{2 \\times ' + TX(W, 'J') + '}{' + TX(C, 'F') + '}}$', '$V$ = **' + S(V, 3) + ' V**'],
      };
    },
  });

  /* 6 ─ series and parallel capacitors ---------------------------------- */
  EL.exercise({
    id: 'cap-series-parallel',
    subcategory: SUB,
    lesson: 'capacitors',
    title: 'Capacitors in series and parallel',
    description: 'Find the total capacitance of two or three capacitors in series or in parallel.',
    difficulty: 2,
    generate(rng) {
      const n = rng.pick([2, 2, 3]);
      const e = rng.pick([-9, -6, -6]);
      const caps = [];
      for (let i = 0; i < n; i++) caps.push(Number((rng.pick(E12) * Math.pow(10, e + rng.int(0, 1))).toPrecision(3)));
      const series = rng.bool(0.55);
      const list = caps.map((c) => E(c, 'F')).join(', ');
      if (series) {
        const CT = 1 / caps.reduce((s, c) => s + 1 / c, 0);
        const sol =
          n === 2
            ? ['Two in series: $C_T = \\frac{C_1 C_2}{C_1 + C_2}$', '$C_T = \\frac{' + TX(caps[0], 'F') + ' \\times ' + TX(caps[1], 'F') + '}{' + TX(caps[0], 'F') + ' + ' + TX(caps[1], 'F') + '}$ = **' + E(CT, 'F') + '**']
            : ['In series the reciprocals add: $\\frac{1}{C_T} = \\frac{1}{C_1} + \\frac{1}{C_2} + \\frac{1}{C_3}$', '$\\frac{1}{C_T}$ = ' + caps.map((c) => '1/' + E(c, 'F')).join(' + ') + ', so $C_T$ = **' + E(CT, 'F') + '**'];
        sol.push('Check: the total is smaller than the smallest capacitor.');
        return {
          type: 'numeric',
          q: 'Capacitors of ' + list + ' are connected **in series**. What is the total capacitance?',
          answer: CT,
          unit: 'F',
          calc: n === 2 ? K`${caps[0]}*${caps[1]}/(${caps[0]}+${caps[1]})` : K`par(${caps[0]},${caps[1]},${caps[2]})`,
          hint: 'Series capacitors combine like parallel resistors.',
          solution: sol,
        };
      }
      const CT = caps.reduce((s, c) => s + c, 0);
      return {
        type: 'numeric',
        q: 'Capacitors of ' + list + ' are connected **in parallel**. What is the total capacitance?',
        answer: CT,
        unit: 'F',
        calc: caps.map((c) => EL.calc.n(c)).join('+'),
        hint: 'Parallel capacitances simply add (convert to the same prefix first).',
        solution: ['In parallel: $C_T = C_1 + C_2' + (n === 3 ? ' + C_3' : '') + '$', '$C_T$ = ' + caps.map((c) => E(c, 'F')).join(' + ') + ' = **' + E(CT, 'F') + '**'],
      };
    },
  });

  /* 7 ─ τ = RC ----------------------------------------------------------- */
  EL.exercise({
    id: 'rc-tau',
    subcategory: SUB,
    lesson: 'rc-time-constant',
    title: 'RC time constant',
    description: 'Calculate τ = RC, the time to charge fully (5τ), or the resistance needed for a given τ.',
    difficulty: 1,
    generate(rng) {
      let R, C, tau;
      do {
        R = pickSeries(rng, E12, 2, 6); // 100 Ω … 820 kΩ
        C = pickSeries(rng, E6, -9, -3);
        tau = R * C;
      } while (tau < 10e-6 || tau > 100);
      const kind = rng.pick(['tau', 'tau', 'five', 'R']);
      if (kind === 'tau') {
        return {
          type: 'numeric',
          q: 'A **' + E(R, 'Ω') + '** resistor is in series with a **' + E(C, 'F') + '** capacitor. What is the time constant?',
          answer: tau,
          unit: 's',
          calc: K`${R}*${C}`,
          hint: '$\\tau = {R}{C}$ with R in ohms and C in farads gives seconds.',
          solution: ['$\\tau = {R}{C} = ' + TX(R, 'Ω') + ' \\times ' + TX(C, 'F') + '$', '$\\tau$ = **' + E(tau, 's') + '**'],
        };
      }
      if (kind === 'five') {
        return {
          type: 'numeric',
          q: 'A **' + E(C, 'F') + '** capacitor charges through **' + E(R, 'Ω') + '**. About how long does it take to charge fully (to within 1 %)?',
          answer: 5 * tau,
          unit: 's',
          calc: [{ expr: K`${R}*${C}`, label: '$\\tau = RC$' }, { expr: '5*Ans', label: 'Full charge after about $5\\tau$' }],
          hint: 'A capacitor is considered fully charged after five time constants.',
          solution: ['$\\tau = {R}{C}$ = ' + E(tau, 's'), 'Full charge takes about $5\\tau$ = **' + E(5 * tau, 's') + '**'],
        };
      }
      return {
        type: 'numeric',
        q: 'What resistance gives a time constant of **' + E(tau, 's') + '** with a **' + E(C, 'F') + '** capacitor?',
        answer: R,
        unit: 'Ω',
        calc: K`${R3(tau)}/${C}`,
        hint: '$R = \\tau / C$.',
        solution: ['$R = \\tau/C = ' + TX(tau, 's') + ' / ' + TX(C, 'F') + '$', '$R$ = **' + E(R, 'Ω') + '**'],
      };
    },
  });

  /* 8 ─ vC at a given time ------------------------------------------------ */
  EL.exercise({
    id: 'rc-vc-at-time',
    subcategory: SUB,
    lesson: 'rc-time-constant',
    title: 'Capacitor voltage while charging or discharging',
    description: 'Find the capacitor voltage after a number of time constants or at a given time, using the exponential equations.',
    difficulty: 2,
    generate(rng) {
      const R = pickSeries(rng, E12, 3, 6);
      const C = rng.pick([1e-6, 2.2e-6, 4.7e-6, 10e-6, 22e-6, 47e-6, 100e-6, 220e-6]);
      const tau = R * C;
      const V = rng.pick([5, 9, 10, 12, 15, 20, 24, 50]);
      const charging = rng.bool(0.55);
      const byTau = rng.bool(0.4);
      const n = byTau ? rng.pick([1, 2, 3, 4, 5]) : rng.pick([0.3, 0.5, 0.7, 1.2, 1.5, 2.5]);
      const t = n * tau;
      const ex = Math.exp(-n);
      const ans = charging ? V * (1 - ex) : V * ex;
      const what = charging
        ? 'An empty **' + E(C, 'F') + '** capacitor is charged from **' + V + ' V** through **' + E(R, 'Ω') + '**.'
        : 'A **' + E(C, 'F') + '** capacitor charged to **' + V + ' V** is discharged through **' + E(R, 'Ω') + '**.';
      const when = byTau ? 'after **' + n + ' time constant' + (n > 1 ? 's' : '') + '**' : '**' + E(t, 's') + '** after the switch is closed';
      const sol = ['$\\tau = {R}{C}$ = ' + E(tau, 's', 4) + (byTau ? '' : ', so $t/\\tau$ = ' + E(t, 's') + ' / ' + E(tau, 's', 4) + ' = ' + S(n, 3)), '$e^{-' + S(n, 3) + '}$ = ' + S(ex, 4)];
      if (charging) sol.push('$v_C = V_S(1 - e^{-t/\\tau}) = ' + V + '(1 - ' + S(ex, 4) + ')$ = **' + S(ans, 3) + ' V**');
      else sol.push('$v_C = V_0\\,e^{-t/\\tau} = ' + V + ' \\times ' + S(ex, 4) + '$ = **' + S(ans, 3) + ' V**');
      const vKeys = charging ? K`${V}*(1-exp(-Ans))` : K`${V}*exp(-Ans)`;
      const vLabel = charging ? '$v_C = V_S(1 - e^{-t/\\tau})$' : '$v_C = V_0\\,e^{-t/\\tau}$';
      const calc = byTau
        ? { expr: charging ? K`${V}*(1-exp(-${n}))` : K`${V}*exp(-${n})`, label: vLabel + ' with $t/\\tau$ = ' + n }
        : [
            { expr: K`${R}*${C}`, label: '$\\tau = RC$ (s)', unit: 's' },
            { expr: K`${R3(t)}/Ans`, label: '$t/\\tau$' },
            { expr: vKeys, label: vLabel },
          ];
      return {
        type: 'numeric',
        q: what + ' What is the capacitor voltage ' + when + '?',
        answer: ans,
        unit: 'V',
        tolerance: 0.03,
        calc,
        hint: charging ? 'Charging: $v_C = V_S(1 - e^{-t/\\tau})$.' : 'Discharging: $v_C = V_0\\,e^{-t/\\tau}$.',
        solution: sol,
      };
    },
  });

  /* 9 ─ capacitive reactance --------------------------------------------- */
  EL.exercise({
    id: 'cap-reactance',
    subcategory: SUB,
    lesson: 'capacitive-reactance',
    title: 'Capacitive reactance',
    description: 'Calculate XC = 1/(2πfC), the resulting current, or the capacitance for a given reactance.',
    difficulty: 2,
    generate(rng) {
      let f, C, Xc;
      do {
        f = rng.pick([60, 100, 120, 400, 1000, 2000, 5000, 10000, 50000, 100000, 1e6]);
        C = pickSeries(rng, E6, -10, -5);
        Xc = 1 / (2 * Math.PI * f * C);
      } while (Xc < 10 || Xc > 1e6);
      const kind = rng.pick(['X', 'X', 'I', 'C']);
      if (kind === 'X') {
        return {
          type: 'numeric',
          q: 'What is the reactance of a **' + E(C, 'F') + '** capacitor at **' + E(f, 'Hz') + '**?',
          answer: Xc,
          unit: 'Ω',
          calc: K`1/(2*pi*${f}*${C})`,
          hint: '$X_C = \\frac{1}{2\\pi f C}$',
          solution: ['$X_C = \\frac{1}{2\\pi \\times ' + TX(f, 'Hz') + ' \\times ' + TX(C, 'F') + '}$', '$X_C$ = **' + E(Xc, 'Ω') + '**'],
        };
      }
      if (kind === 'I') {
        const V = rng.pick([1, 2, 5, 10, 12, 24]);
        return {
          type: 'numeric',
          q: 'A **' + E(C, 'F') + '** capacitor is connected to a **' + V + ' V rms, ' + E(f, 'Hz') + '** source. What rms current flows?',
          answer: V / Xc,
          unit: 'A',
          calc: [{ expr: K`1/(2*pi*${f}*${C})`, label: '$X_C = \\frac{1}{2\\pi f C}$ (Ω)', unit: 'Ω' }, { expr: K`${V}/Ans`, label: '$I = V/X_C$' }],
          hint: 'Find $X_C$ first, then $I = V/X_C$.',
          solution: ['$X_C = \\frac{1}{2\\pi f C}$ = ' + E(Xc, 'Ω', 4), '$I = V/X_C = ' + V + '\\text{ V} / ' + TX(Xc, 'Ω') + '$ = **' + E(V / Xc, 'A') + '**'],
        };
      }
      return {
        type: 'numeric',
        q: 'What capacitance has a reactance of **' + E(Xc, 'Ω') + '** at **' + E(f, 'Hz') + '**?',
        answer: C,
        unit: 'F',
        calc: K`1/(2*pi*${f}*${R3(Xc)})`,
        hint: 'Rearrange: $C = \\frac{1}{2\\pi f X_C}$.',
        solution: ['$C = \\frac{1}{2\\pi f X_C} = \\frac{1}{2\\pi \\times ' + TX(f, 'Hz') + ' \\times ' + TX(R3(Xc), 'Ω') + '}$', '$C$ = **' + E(C, 'F') + '**'],
      };
    },
  });

  /* 10 ─ inductive reactance --------------------------------------------- */
  EL.exercise({
    id: 'ind-reactance',
    subcategory: SUB,
    lesson: 'inductors',
    title: 'Inductive reactance',
    description: 'Calculate XL = 2πfL, the resulting current, or the inductance for a given reactance.',
    difficulty: 2,
    generate(rng) {
      let f, L, XL;
      do {
        f = rng.pick([60, 120, 400, 1000, 2000, 5000, 10000, 100000, 1e6]);
        L = pickSeries(rng, E6, -5, 0); // 10 µH … 680 mH
        XL = 2 * Math.PI * f * L;
      } while (XL < 5 || XL > 500e3);
      const kind = rng.pick(['X', 'X', 'I', 'L']);
      if (kind === 'X') {
        return {
          type: 'numeric',
          q: 'What is the reactance of a **' + E(L, 'H') + '** inductor at **' + E(f, 'Hz') + '**?',
          answer: XL,
          unit: 'Ω',
          calc: K`2*pi*${f}*${L}`,
          hint: '$X_L = 2\\pi f L$',
          solution: ['$X_L = 2\\pi \\times ' + TX(f, 'Hz') + ' \\times ' + TX(L, 'H') + '$', '$X_L$ = **' + E(XL, 'Ω') + '**'],
        };
      }
      if (kind === 'I') {
        const V = rng.pick([1, 2, 5, 10, 12, 24]);
        return {
          type: 'numeric',
          q: 'A **' + E(L, 'H') + '** inductor (negligible resistance) is connected to a **' + V + ' V rms, ' + E(f, 'Hz') + '** source. What rms current flows?',
          answer: V / XL,
          unit: 'A',
          calc: [{ expr: K`2*pi*${f}*${L}`, label: '$X_L = 2\\pi f L$ (Ω)', unit: 'Ω' }, { expr: K`${V}/Ans`, label: '$I = V/X_L$' }],
          hint: 'Find $X_L$ first, then $I = V/X_L$.',
          solution: ['$X_L = 2\\pi f L$ = ' + E(XL, 'Ω', 4), '$I = V/X_L = ' + V + '\\text{ V} / ' + TX(XL, 'Ω') + '$ = **' + E(V / XL, 'A') + '**'],
        };
      }
      return {
        type: 'numeric',
        q: 'What inductance has a reactance of **' + E(XL, 'Ω') + '** at **' + E(f, 'Hz') + '**?',
        answer: L,
        unit: 'H',
        calc: K`${R3(XL)}/(2*pi*${f})`,
        hint: 'Rearrange: $L = \\frac{X_L}{2\\pi f}$.',
        solution: ['$L = \\frac{X_L}{2\\pi f} = \\frac{' + TX(R3(XL), 'Ω') + '}{2\\pi \\times ' + TX(f, 'Hz') + '}$', '$L$ = **' + E(L, 'H') + '**'],
      };
    },
  });

  /* 11 ─ L/R time constant ------------------------------------------------ */
  EL.exercise({
    id: 'rl-tau',
    subcategory: SUB,
    lesson: 'inductors',
    title: 'L/R time constant',
    description: 'Find τ = L/R for a coil, or the current a given time after switch-on.',
    difficulty: 2,
    generate(rng) {
      const L = rng.pick([10e-3, 22e-3, 47e-3, 0.1, 0.22, 0.47, 1, 2.2, 5]);
      const R = rng.pick([4.7, 10, 22, 33, 47, 100, 220, 470, 1000]);
      const tau = L / R;
      if (rng.bool(0.5)) {
        return {
          type: 'numeric',
          q: 'A **' + E(L, 'H') + '** inductor is in a circuit with a total resistance of **' + E(R, 'Ω') + '**. What is the time constant?',
          answer: tau,
          unit: 's',
          calc: K`${L}/${R}`,
          hint: '$\\tau = L/R$ — henrys divided by ohms gives seconds.',
          solution: ['$\\tau = L/R = ' + TX(L, 'H') + ' / ' + TX(R, 'Ω') + '$', '$\\tau$ = **' + E(tau, 's') + '**'],
        };
      }
      const V = rng.pick([5, 6, 9, 12, 24]);
      const n = rng.pick([0.5, 1, 1.5, 2, 3]);
      const t = n * tau;
      const I = V / R;
      const i = I * (1 - Math.exp(-n));
      return {
        type: 'numeric',
        q: 'A **' + E(L, 'H') + '** coil with **' + E(R, 'Ω') + '** total resistance is switched onto **' + V + ' V** DC. What is the current **' + E(t, 's') + '** later?',
        answer: i,
        unit: 'A',
        tolerance: 0.03,
        calc: [
          { expr: K`${L}/${R}`, label: '$\\tau = L/R$ (s)', unit: 's' },
          { expr: K`${R3(t)}/Ans`, label: '$t/\\tau$' },
          { expr: K`${V}/${R}*(1-exp(-Ans))`, label: '$i = \\frac{V}{R}(1 - e^{-t/\\tau})$' },
        ],
        hint: '$i = \\frac{V}{R}(1 - e^{-t/\\tau})$ with $\\tau = L/R$.',
        solution: [
          '$\\tau = L/R$ = ' + E(tau, 's') + ', so $t/\\tau$ = ' + S(n, 3),
          'Final current $V/R$ = ' + E(I, 'A', 4),
          '$i = ' + TX(I, 'A') + ' \\times (1 - e^{-' + S(n, 3) + '})$ = **' + E(i, 'A') + '**',
        ],
      };
    },
  });

  /* 12 ─ induced voltage v = L di/dt -------------------------------------- */
  EL.exercise({
    id: 'ind-induced-voltage',
    subcategory: SUB,
    lesson: 'inductors',
    title: 'Induced voltage in an inductor',
    description: 'Use v = L Δi/Δt to find the back-emf (or inductive kick) when the current changes.',
    difficulty: 2,
    generate(rng) {
      const L = rng.pick([1e-3, 4.7e-3, 10e-3, 47e-3, 0.1, 0.2, 0.5, 1]);
      const off = rng.bool(0.4);
      let di, dt, v;
      do {
        di = rng.pick([0.05, 0.1, 0.2, 0.25, 0.5, 1, 2]);
        dt = off ? rng.pick([1e-6, 5e-6, 10e-6, 50e-6, 100e-6]) : rng.pick([100e-6, 1e-3, 2e-3, 5e-3, 20e-3]);
        v = (L * di) / dt;
      } while (v < 0.5 || v > (off ? 20000 : 500));
      const rate = U.group(S(di / dt, 4)) + ' A/s'; // plain amperes per second, as the lesson writes it
      return {
        type: 'numeric',
        q: off
          ? 'A **' + E(L, 'H') + '** coil carrying **' + E(di, 'A') + '** is switched off, and the current falls to zero in **' + E(dt, 's') + '**. What voltage is induced?'
          : 'The current in a **' + E(L, 'H') + '** inductor rises steadily by **' + E(di, 'A') + '** in **' + E(dt, 's') + '**. What voltage is induced across it?',
        answer: v,
        unit: 'V',
        calc: [{ expr: K`${di}/${dt}`, label: '$\\Delta i/\\Delta t$ (A/s)', unit: 'A/s' }, { expr: K`${L}*Ans`, label: '$v_L = L\\,\\Delta i/\\Delta t$' }],
        hint: '$v_L = L\\,\\Delta i/\\Delta t$.',
        solution: ['$\\Delta i/\\Delta t = ' + TX(di, 'A') + ' / ' + TX(dt, 's') + '$ = ' + rate, '$v_L = L\\,\\Delta i/\\Delta t$ = ' + E(L, 'H') + ' × ' + rate + ' = **' + E(v, 'V') + '**'],
      };
    },
  });
})();
