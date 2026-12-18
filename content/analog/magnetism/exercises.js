/* Magnetism & Electromagnetism — practice generators (plus the transformer sets for AC circuits).
 * Every generator returns a numeric question with the answer in base units and a worked solution. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'magnetism';
  const AC = 'ac-circuits';

  /** Engineering-notation formatting regardless of the learner's notation setting. */
  const E = (v, unit, digits) => U.fmt(v, unit || '', { notation: 'engineering', digits: digits || 3 });
  const S = (v, n) => U.sig(v, n || 4);
  /** A value with its unit for use inside a $formula$. */
  const TX = (v, unit, digits) => {
    const s = E(v, unit, digits || 4);
    const i = s.indexOf(' ');
    return i < 0 ? s : s.slice(0, i) + '\\text{ ' + s.slice(i + 1) + '}';
  };
  /** Plain number with thousands kept readable (no exponent). */
  const N = (v) => (Math.abs(v) >= 10000 ? Math.round(v).toLocaleString('en-US') : S(v, 4));
  /** “a” or “an” before a value as it is spoken: an 8-pole machine, an 800-turn coil, an 18 V motor, an 11 kΩ coil. */
  const an = (x) => (/^(8|11(?!\d)|18(?!\d))/.test(String(x)) ? 'an' : 'a');
  const An = (x) => (an(x) === 'an' ? 'An' : 'A');
  const MU0 = 4 * Math.PI * 1e-7;
  /** An area in m² written in powers of ten (prefixes do not work on squared units). */
  const AREA = (v) => {
    const e = Math.floor(Math.log10(Math.abs(v)) + 1e-9);
    const m = v / Math.pow(10, e);
    return (Math.abs(m - 1) < 1e-9 ? '' : S(m, 3) + ' \\times ') + '10^{' + e + '}\\text{ m²}';
  };

  /** Calculator keys (q.calc): EL.calc.expr writes the numbers the way the learner keys them. */
  const K = (s, ...v) => EL.calc.expr(s, ...v);
  /** A value rounded as the question shows it (3 significant figures), so the keys use what the learner reads. */
  const R3 = (v) => Number(v.toPrecision(3));
  /** Counts (turns, rpm, relative permeability) are typed as they stand, not as 2.5e3. */
  const PL = (v) => String(v);

  /* 1 ─ flux from flux density -------------------------------------------------- */
  EL.exercise({
    id: 'flux-from-density',
    subcategory: SUB,
    lesson: 'magnetic-fields',
    title: 'Flux from flux density (Φ = B·A)',
    description: 'Given the flux density and the area it passes through, find the total flux.',
    difficulty: 1,
    generate(rng) {
      const B = rng.pick([0.02, 0.05, 0.08, 0.12, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.4, 1.5]);
      const rect = rng.bool(0.5);
      let A;
      let areaText;
      let areaStep;
      let areaKeys; // the area in m² as calculation text
      if (rect) {
        const a = rng.pick([1, 1.5, 2, 2.5, 3, 4, 5]);
        const b = rng.pick([1, 2, 3, 4, 6, 8]);
        A = a * b * 1e-4;
        areaText = a + ' cm × ' + b + ' cm';
        areaStep = '$A = ' + a / 100 + ' \\times ' + b / 100 + ' = ' + AREA(A) + '$';
        areaKeys = K`${a / 100}*${b / 100}`;
      } else {
        const cm2 = rng.pick([0.5, 1, 2, 2.5, 4, 5, 6, 8, 10, 12, 16, 20, 25]);
        A = cm2 * 1e-4;
        areaText = cm2 + ' cm²';
        areaStep = '$A = ' + cm2 + '\\text{ cm²} = ' + AREA(A) + '$ (1 cm² = $10^{-4}$ m²)';
        areaKeys = cm2 + 'e-4';
      }
      const phi = B * A;
      return {
        type: 'numeric',
        q: 'A uniform field of flux density **' + E(B, 'T') + '** passes at right angles through an area of **' + areaText + '**. How much flux passes through the area?',
        answer: phi,
        unit: 'Wb',
        calc: { expr: K`${B}*` + areaKeys, label: '$\\Phi = B \\cdot A$, with A in m²' },
        hint: '$\\Phi = B \\cdot A$, with the area in square meters.',
        solution: [areaStep, '$\\Phi = B \\cdot A = ' + TX(B, 'T') + ' \\times ' + AREA(A) + '$', '$\\Phi$ = **' + E(phi, 'Wb') + '**'],
      };
    },
  });

  /* 2 ─ flux density from flux -------------------------------------------------- */
  EL.exercise({
    id: 'flux-density-from-flux',
    subcategory: SUB,
    lesson: 'magnetic-fields',
    title: 'Flux density (B = Φ/A)',
    description: 'Find the flux density from the flux and the area, or the area needed to carry a flux at a given flux density.',
    difficulty: 1,
    generate(rng) {
      const cm2 = rng.pick([1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20]);
      const A = cm2 * 1e-4;
      const B = rng.pick([0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.8, 0.9, 1, 1.1, 1.2, 1.25, 1.4, 1.5]);
      const phi = B * A;
      if (rng.bool(0.7)) {
        return {
          type: 'numeric',
          q: 'A flux of **' + E(phi, 'Wb') + '** passes at right angles through a core with a cross-section of **' + cm2 + ' cm²**. What is the flux density?',
          answer: B,
          unit: 'T',
          calc: { expr: K`${R3(phi)}/` + cm2 + 'e-4', label: '$B = \\Phi / A$, with A in m²' },
          hint: '$B = \\Phi / A$. Convert cm² to m² first (× $10^{-4}$).',
          solution: ['$A = ' + cm2 + ' \\text{ cm²} = ' + AREA(A) + '$', '$B = \\Phi / A = ' + TX(phi, 'Wb') + ' / ' + AREA(A) + '$', '$B$ = **' + E(B, 'T') + '**'],
        };
      }
      return {
        type: 'numeric',
        q: 'A core must carry **' + E(phi, 'Wb') + '** of flux without the flux density exceeding **' + E(B, 'T') + '**. What is the smallest cross-section area it can have? Give the answer in cm².',
        answer: cm2,
        unit: 'cm²',
        calc: [{ expr: K`${R3(phi)}/${B}`, label: '$A = \\Phi/B$ in m²' }, { expr: 'Ans*1e4', label: 'In cm²: × $10^4$' }],
        hint: 'Rearrange $B = \\Phi/A$ to $A = \\Phi/B$, then convert m² to cm² (× $10^4$).',
        solution: ['$A = \\Phi / B = ' + TX(phi, 'Wb') + ' / ' + TX(B, 'T') + ' = ' + AREA(A) + '$', '$A$ = **' + S(cm2, 3) + ' cm²**'],
      };
    },
  });

  /* 3 ─ magnetomotive force ----------------------------------------------------- */
  EL.exercise({
    id: 'mmf-ampere-turns',
    subcategory: SUB,
    lesson: 'electromagnetism',
    title: 'Magnetomotive force (F = N·I)',
    description: 'Ampere-turns from turns and current — or the current or turns needed for a given mmf.',
    difficulty: 1,
    generate(rng) {
      const Nt = rng.pick([50, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000, 2500, 3000, 5000]);
      const I = rng.pick([0.005, 0.01, 0.015, 0.02, 0.025, 0.03, 0.04, 0.05, 0.08, 0.1, 0.12, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5]);
      const F = Nt * I;
      const kind = rng.pick(['F', 'F', 'I', 'N']);
      if (kind === 'F') {
        return {
          type: 'numeric',
          q: 'A coil of **' + Nt + ' turns** carries **' + E(I, 'A') + '**. What is its magnetomotive force?',
          answer: F,
          unit: 'At',
          calc: K`${PL(Nt)}*${I}`,
          hint: 'Multiply turns by amperes: $F = N \\cdot I$.',
          solution: ['$F = N \\cdot I = ' + Nt + ' \\times ' + TX(I, 'A') + '$', '$F$ = **' + S(F, 4) + ' At** (ampere-turns)'],
        };
      }
      if (kind === 'I') {
        return {
          type: 'numeric',
          q: 'An electromagnet needs **' + S(F, 4) + ' ampere-turns**. Its coil has **' + Nt + ' turns**. What current must flow?',
          answer: I,
          unit: 'A',
          calc: K`${Number(S(F, 4))}/${PL(Nt)}`,
          hint: '$I = F / N$.',
          solution: ['$I = F/N = ' + S(F, 4) + ' / ' + Nt + '$', '$I$ = **' + E(I, 'A') + '**'],
        };
      }
      return {
        type: 'numeric',
        q: 'A coil must produce **' + S(F, 4) + ' At** with a current of **' + E(I, 'A') + '**. How many turns does it need?',
        answer: Nt,
        unit: 'turns',
        tolerance: 0.01,
        calc: K`${Number(S(F, 4))}/${I}`,
        hint: '$N = F / I$.',
        solution: ['$N = F/I = ' + S(F, 4) + ' / ' + TX(I, 'A') + '$', '$N$ = **' + Nt + ' turns**'],
      };
    },
  });

  /* 4 ─ field intensity H ------------------------------------------------------- */
  EL.exercise({
    id: 'field-intensity-h',
    subcategory: SUB,
    lesson: 'electromagnetism',
    title: 'Field intensity (H = N·I / l)',
    description: 'Find the field intensity in a coil or core from the turns, the current and the length of the magnetic path.',
    difficulty: 2,
    generate(rng) {
      const Nt = rng.pick([100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 2000]);
      const I = rng.pick([0.05, 0.1, 0.12, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.5, 2]);
      const lcm = rng.pick([4, 5, 8, 10, 12, 15, 16, 20, 24, 25, 30, 40, 50]);
      const l = lcm / 100;
      const H = (Nt * I) / l;
      const withB = rng.bool(0.35);
      if (!withB) {
        return {
          type: 'numeric',
          q: 'A coil of **' + Nt + ' turns** carrying **' + E(I, 'A') + '** is wound on a core whose magnetic path is **' + lcm + ' cm** long. What is the field intensity H?',
          answer: H,
          unit: 'At/m',
          calc: [{ expr: K`${PL(Nt)}*${I}`, label: 'mmf $F = N I$ (At)', unit: 'At' }, { expr: K`Ans/${l}`, label: '$H = F/l$, with l in meters' }],
          hint: 'First the mmf $F = N I$, then divide by the path length in meters.',
          solution: ['$F = N I = ' + Nt + ' \\times ' + TX(I, 'A') + ' = ' + S(Nt * I, 4) + '$ At', '$H = F/l = ' + S(Nt * I, 4) + ' / ' + l + '$', '$H$ = **' + N(H) + ' At/m**'],
        };
      }
      const B = MU0 * H;
      return {
        type: 'numeric',
        q: 'An **air-cored** solenoid **' + lcm + ' cm** long has **' + Nt + ' turns** and carries **' + E(I, 'A') + '**. What is the flux density inside it? (µ0 = 4π × 10⁻⁷ H/m)',
        answer: B,
        unit: 'T',
        calc: [{ expr: K`${PL(Nt)}*${I}/${l}`, label: '$H = N I / l$ (At/m)', unit: 'At/m' }, { expr: '4*pi*1e-7*Ans', label: '$B = \\mu_0 H$' }],
        hint: 'Find $H = N I / l$, then $B = \\mu_0 H$ for air.',
        solution: ['$H = N I / l = ' + Nt + ' \\times ' + TX(I, 'A') + ' / ' + l + ' = ' + N(H) + '$ At/m', '$B = \\mu_0 H = 4\\pi \\times 10^{-7} \\times ' + N(H) + '$', '$B$ = **' + E(B, 'T') + '**'],
      };
    },
  });

  /* 5 ─ reluctance and flux ----------------------------------------------------- */
  EL.exercise({
    id: 'reluctance-flux',
    subcategory: SUB,
    lesson: 'electromagnetism',
    title: 'Reluctance and the magnetic Ohm’s law',
    description: 'Work out the reluctance of a core from its size and permeability, and the flux a coil drives through it.',
    difficulty: 3,
    generate(rng) {
      const lcm = rng.pick([10, 12, 15, 16, 20, 24, 25, 30]);
      const Acm2 = rng.pick([1, 2, 2.5, 4, 5, 6, 8, 10]);
      const mur = rng.pick([500, 800, 1000, 1500, 2000, 2500, 4000, 5000]);
      const l = lcm / 100;
      const A = Acm2 * 1e-4;
      const R = l / (mur * MU0 * A);
      if (rng.bool(0.4)) {
        return {
          type: 'numeric',
          q: 'An iron core has a mean magnetic path length of **' + lcm + ' cm**, a cross-section of **' + Acm2 + ' cm²** and a relative permeability of **' + mur + '**. What is its reluctance? (µ0 = 4π × 10⁻⁷ H/m)',
          answer: R,
          unit: 'At/Wb',
          calc: K`${l}/(${PL(mur)}*4*pi*1e-7*` + Acm2 + 'e-4)',
          hint: '$ℛ = l / (\\mu_r \\mu_0 A)$ with $l$ in meters and $A$ in m².',
          solution: ['$ℛ = \\frac{l}{\\mu_r \\mu_0 A} = \\frac{' + l + '}{' + mur + ' \\times 4\\pi \\times 10^{-7} \\times ' + AREA(A) + '}$', '$ℛ$ = **' + N(R) + ' At/Wb**'],
        };
      }
      // choose the mmf so the flux density stays below about 1.3 T
      const Bt = rng.pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2]);
      const Nt = rng.pick([100, 200, 250, 400, 500, 800, 1000]);
      let I = (Bt * A * R) / Nt;
      I = Number(I.toPrecision(2));
      const F = Nt * I;
      const phi = F / R;
      return {
        type: 'numeric',
        q: 'A coil of **' + Nt + ' turns** carrying **' + E(I, 'A') + '** is wound on an iron ring with a mean path length of **' + lcm + ' cm**, a cross-section of **' + Acm2 + ' cm²** and µr = **' + mur + '**. Assuming the iron is not saturated, what flux does it produce? (µ0 = 4π × 10⁻⁷ H/m)',
        answer: phi,
        unit: 'Wb',
        calc: [
          { expr: K`${PL(Nt)}*${I}`, label: 'mmf $F = N I$ (At)', unit: 'At', store: 'A' },
          { expr: K`${l}/(${PL(mur)}*4*pi*1e-7*` + Acm2 + 'e-4)', label: '$ℛ = l/(\\mu_r \\mu_0 A)$ (At/Wb)', unit: 'At/Wb' },
          { expr: 'A/Ans', label: '$\\Phi = F/ℛ$' },
        ],
        hint: 'Find the mmf $F = N I$ and the reluctance $ℛ = l/(\\mu_r \\mu_0 A)$, then $\\Phi = F/ℛ$.',
        solution: [
          '$F = N I = ' + Nt + ' \\times ' + TX(I, 'A') + ' = ' + S(F, 4) + '$ At',
          '$ℛ = \\frac{' + l + '}{' + mur + ' \\times 4\\pi \\times 10^{-7} \\times ' + AREA(A) + '} = ' + N(R) + '$ At/Wb',
          '$\\Phi = F/ℛ$ = **' + E(phi, 'Wb') + '** (that is $B = \\Phi/A \\approx$ ' + E(phi / A, 'T') + ')',
        ],
      };
    },
  });

  /* 6 ─ Faraday's law ------------------------------------------------------------ */
  EL.exercise({
    id: 'faraday-induced-voltage',
    subcategory: SUB,
    lesson: 'electromagnetic-induction',
    title: 'Faraday’s law (e = N ΔΦ/Δt)',
    description: 'Find the voltage induced in a coil by a changing flux, or the time or number of turns needed for a given voltage.',
    difficulty: 2,
    generate(rng) {
      const Nt = rng.pick([10, 20, 50, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 2000]);
      const phi1 = rng.pick([0, 0, 0.1e-3, 0.2e-3, 0.5e-3, 1e-3]);
      const dphi = rng.pick([0.05e-3, 0.1e-3, 0.2e-3, 0.25e-3, 0.4e-3, 0.5e-3, 0.8e-3, 1e-3, 1.2e-3, 1.5e-3, 2e-3, 2.5e-3, 3e-3, 4e-3, 5e-3]);
      const dt = rng.pick([1e-3, 2e-3, 2.5e-3, 4e-3, 5e-3, 8e-3, 10e-3, 20e-3, 25e-3, 40e-3, 50e-3, 0.1, 0.2, 0.25, 0.5]);
      const e = (Nt * dphi) / dt;
      const rising = rng.bool(0.5);
      const a = rising ? phi1 : phi1 + dphi;
      const b = rising ? phi1 + dphi : phi1;
      const kind = rng.pick(['e', 'e', 'e', 't', 'N']);
      const change = 'from **' + E(a, 'Wb') + '** to **' + E(b, 'Wb') + '**';
      if (kind === 'e') {
        return {
          type: 'numeric',
          q: 'The flux through ' + an(Nt) + ' **' + Nt + '-turn** coil changes steadily ' + change + ' in **' + E(dt, 's') + '**. What voltage is induced? (Give its size.)',
          answer: e,
          unit: 'V',
          calc: K`${PL(Nt)}*${dphi}/${dt}`,
          hint: 'Use the size of the change, $\\Delta\\Phi$, then $e = N\\,\\Delta\\Phi/\\Delta t$.',
          solution: ['$\\Delta\\Phi = ' + TX(dphi, 'Wb') + '$', '$e = N\\,\\frac{\\Delta\\Phi}{\\Delta t} = ' + Nt + ' \\times \\frac{' + TX(dphi, 'Wb') + '}{' + TX(dt, 's') + '}$', '$e$ = **' + E(e, 'V') + '**'],
        };
      }
      if (kind === 't') {
        return {
          type: 'numeric',
          q: An(Nt) + ' **' + Nt + '-turn** coil must produce **' + E(e, 'V') + '** while the flux through it changes by **' + E(dphi, 'Wb') + '**. Over what time must the change happen?',
          answer: dt,
          unit: 's',
          calc: K`${PL(Nt)}*${dphi}/${R3(e)}`,
          hint: 'Rearrange: $\\Delta t = N\\,\\Delta\\Phi / e$.',
          solution: ['$\\Delta t = \\frac{N\\,\\Delta\\Phi}{e} = \\frac{' + Nt + ' \\times ' + TX(dphi, 'Wb') + '}{' + TX(e, 'V') + '}$', '$\\Delta t$ = **' + E(dt, 's') + '**'],
        };
      }
      return {
        type: 'numeric',
        q: 'A flux change of **' + E(dphi, 'Wb') + '** in **' + E(dt, 's') + '** must induce **' + E(e, 'V') + '** in a pick-up coil. How many turns does the coil need?',
        answer: Nt,
        unit: 'turns',
        tolerance: 0.01,
        calc: K`${R3(e)}*${dt}/${dphi}`,
        hint: '$N = e\\,\\Delta t / \\Delta\\Phi$.',
        solution: ['$N = \\frac{e\\,\\Delta t}{\\Delta\\Phi} = \\frac{' + TX(e, 'V') + ' \\times ' + TX(dt, 's') + '}{' + TX(dphi, 'Wb') + '}$', '$N$ = **' + Nt + ' turns**'],
      };
    },
  });

  /* 7 ─ alternator frequency ----------------------------------------------------- */
  EL.exercise({
    id: 'generator-frequency',
    subcategory: SUB,
    lesson: 'electromagnetic-induction',
    title: 'Alternator frequency (f = p·n / 120)',
    description: 'Relate an alternator’s output frequency to its number of poles and its speed in rpm.',
    difficulty: 1,
    generate(rng) {
      const kind = rng.pick(['f', 'n', 'n', 'p']);
      if (kind === 'f') {
        const p = rng.pick([2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40]);
        // keep the output at a sensible power frequency (25 Hz to 400 Hz)
        const n = rng.pick([300, 360, 450, 500, 600, 720, 750, 900, 1000, 1200, 1500, 1800, 2400, 3000, 3600].filter((x) => p * x >= 3000 && p * x <= 48000));
        const f = (p * n) / 120;
        return {
          type: 'numeric',
          q: An(p) + ' **' + p + '-pole** alternator turns at **' + n + ' rpm**. What frequency does it generate?',
          answer: f,
          unit: 'Hz',
          calc: K`${p}*${PL(n)}/120`,
          hint: '$f = p\\,n/120$ (two poles give one cycle per turn).',
          solution: ['$f = \\frac{p\\,n}{120} = \\frac{' + p + ' \\times ' + n + '}{120}$', '$f$ = **' + S(f, 4) + ' Hz**'],
        };
      }
      if (kind === 'n') {
        // 60 Hz (50 Hz elsewhere in the world): anything from a 2-pole turbo-alternator to a slow 40-pole hydro set; 400 Hz: aircraft machines
        const f = rng.pick([60, 60, 60, 50, 400]);
        const p = f === 400 ? rng.pick([4, 6, 8, 12]) : rng.pick([2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40]);
        const n = (120 * f) / p;
        return {
          type: 'numeric',
          q: 'At what speed must ' + an(p) + ' **' + p + '-pole** alternator turn to generate **' + f + ' Hz**?',
          answer: n,
          unit: 'rpm',
          calc: K`120*${f}/${p}`,
          hint: '$n = 120 f / p$.',
          solution: ['$n = \\frac{120 f}{p} = \\frac{120 \\times ' + f + '}{' + p + '}$', '$n$ = **' + S(n, 4) + ' rpm**'],
        };
      }
      const f = rng.pick([60, 60, 50]);
      const p = rng.pick([12, 16, 20, 24, 32, 40]);
      const n = (120 * f) / p;
      return {
        type: 'numeric',
        q: 'A water turbine turns at **' + S(n, 4) + ' rpm** and must drive an alternator that generates **' + f + ' Hz**. How many poles must the alternator have?',
        answer: p,
        unit: 'poles',
        tolerance: 0,
        calc: K`120*${f}/${PL(Number(S(n, 4)))}`,
        hint: '$p = 120 f / n$.',
        solution: ['$p = \\frac{120 f}{n} = \\frac{120 \\times ' + f + '}{' + S(n, 4) + '}$', '$p$ = **' + p + ' poles**'],
      };
    },
  });

  /* 8 ─ voltage in a moving conductor -------------------------------------------- */
  EL.exercise({
    id: 'moving-conductor-emf',
    subcategory: SUB,
    lesson: 'electromagnetic-induction',
    title: 'Voltage in a moving conductor (e = B·l·v)',
    description: 'A straight conductor moves across a magnetic field. Find the induced voltage, or the speed needed.',
    difficulty: 2,
    generate(rng) {
      const B = rng.pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2]);
      const lcm = rng.pick([5, 10, 12, 15, 20, 25, 30, 40, 50, 80, 100]);
      const l = lcm / 100;
      const v = rng.pick([0.5, 1, 2, 2.5, 4, 5, 8, 10, 12, 15, 20, 25, 30]);
      const e = B * l * v;
      if (rng.bool(0.7)) {
        return {
          type: 'numeric',
          q: 'A conductor **' + lcm + ' cm** long moves at **' + v + ' m/s** at right angles to a field of **' + E(B, 'T') + '**. What voltage is induced across its ends?',
          answer: e,
          unit: 'V',
          calc: K`${B}*${l}*${v}`,
          hint: '$e = B l v$ with the length in meters.',
          solution: ['$e = B\\,l\\,v = ' + TX(B, 'T') + ' \\times ' + l + ' \\times ' + v + '$', '$e$ = **' + E(e, 'V') + '**'],
        };
      }
      return {
        type: 'numeric',
        q: 'How fast must ' + an(lcm) + ' **' + lcm + ' cm** conductor move at right angles through ' + an(E(B, 'T')) + ' **' + E(B, 'T') + '** field to have **' + E(e, 'V') + '** induced in it?',
        answer: v,
        unit: 'm/s',
        calc: K`${R3(e)}/(${B}*${l})`,
        hint: '$v = e / (B l)$.',
        solution: ['$v = \\frac{e}{B\\,l} = \\frac{' + TX(e, 'V') + '}{' + TX(B, 'T') + ' \\times ' + l + '}$', '$v$ = **' + S(v, 3) + ' m/s**'],
      };
    },
  });

  /* 9 ─ relay coil ----------------------------------------------------------------- */
  EL.exercise({
    id: 'relay-coil-current',
    subcategory: SUB,
    lesson: 'relays-and-motors',
    title: 'Relay coil current and power',
    description: 'From a relay’s coil voltage and resistance find its current and power — or check whether a supply is enough to pull it in.',
    difficulty: 1,
    generate(rng) {
      const relays = [[5, 70], [5, 125], [5, 55.6], [6, 100], [9, 225], [12, 160], [12, 400], [12, 270], [12, 720], [24, 1440], [24, 960], [24, 650], [48, 2500]];
      const [V, R] = rng.pick(relays);
      const I = V / R;
      const kind = rng.pick(['I', 'I', 'P', 'R', 'pull']);
      if (kind === 'I') {
        return {
          type: 'numeric',
          q: An(V) + ' **' + V + ' V** relay has a coil resistance of **' + E(R, 'Ω') + '**. What current does the coil draw at its rated voltage?',
          answer: I,
          unit: 'A',
          calc: K`${V}/${R}`,
          hint: 'The coil is just a resistance as far as DC is concerned: $I = V/R$.',
          solution: ['$I = V/R = ' + V + ' / ' + TX(R, 'Ω') + '$', '$I$ = **' + E(I, 'A') + '**'],
        };
      }
      if (kind === 'P') {
        const P = (V * V) / R;
        return {
          type: 'numeric',
          q: 'How much power does ' + an(V) + ' **' + V + ' V** relay coil of **' + E(R, 'Ω') + '** dissipate while it is energized?',
          answer: P,
          unit: 'W',
          calc: K`${V}^2/${R}`,
          hint: '$P = V^2/R$.',
          solution: ['$P = \\frac{V^2}{R} = \\frac{' + V + '^2}{' + TX(R, 'Ω') + '}$', '$P$ = **' + E(P, 'W') + '**'],
        };
      }
      if (kind === 'R') {
        return {
          type: 'numeric',
          q: An(V) + ' **' + V + ' V** relay draws **' + E(I, 'A') + '** from its supply. What is its coil resistance?',
          answer: R,
          unit: 'Ω',
          calc: K`${V}/${R3(I)}`,
          hint: '$R = V/I$.',
          solution: ['$R = V/I = ' + V + ' / ' + TX(I, 'A') + '$', '$R$ = **' + E(R, 'Ω') + '**'],
        };
      }
      const pct = rng.pick([65, 70, 75, 80]);
      const Vp = (V * pct) / 100;
      return {
        type: 'numeric',
        q: An(V) + ' **' + V + ' V**, **' + E(R, 'Ω') + '** relay has a must-operate voltage of **' + pct + ' %** of its rated voltage. What is the smallest coil current that is guaranteed to pull it in?',
        answer: Vp / R,
        unit: 'A',
        calc: [{ expr: K`${pct}/100*${V}`, label: 'Pull-in voltage (V)', unit: 'V' }, { expr: K`Ans/${R}`, label: '$I = V/R$' }],
        hint: 'First the pull-in voltage, then $I = V/R$.',
        solution: ['Pull-in voltage = ' + pct + ' % × ' + V + ' V = ' + S(Vp, 3) + ' V', '$I = ' + S(Vp, 3) + ' / ' + TX(R, 'Ω') + '$ = **' + E(Vp / R, 'A') + '**'],
      };
    },
  });

  /* 10 ─ DC motor back-emf -------------------------------------------------------- */
  EL.exercise({
    id: 'motor-back-emf',
    subcategory: SUB,
    lesson: 'relays-and-motors',
    title: 'DC motor: back-emf and current',
    description: 'Use $I = (V - E_b)/R_a$ to find the back-emf, the running current or the starting current of a DC motor.',
    difficulty: 2,
    generate(rng) {
      const V = rng.pick([6, 12, 12, 24, 24, 36, 48, 90, 110, 220]);
      const Ra = Number((V * rng.pick([0.02, 0.04, 0.05, 0.08, 0.1, 0.125, 0.15, 0.2])).toPrecision(2));
      const frac = rng.pick([0.75, 0.8, 0.85, 0.875, 0.9, 0.92, 0.95]);
      const Eb = Number((V * frac).toPrecision(3));
      const I = (V - Eb) / Ra;
      const kind = rng.pick(['E', 'I', 'start']);
      if (kind === 'E') {
        return {
          type: 'numeric',
          q: An(V) + ' **' + V + ' V** DC motor with an armature resistance of **' + E(Ra, 'Ω') + '** draws **' + E(I, 'A') + '** while running. What is its back-emf?',
          answer: Eb,
          unit: 'V',
          calc: K`${V}-${R3(I)}*${Ra}`,
          hint: 'The supply voltage is shared between the back-emf and the drop across the armature: $E_b = V - I R_a$.',
          solution: ['$E_b = V - I R_a = ' + V + ' - ' + TX(I, 'A') + ' \\times ' + TX(Ra, 'Ω') + '$', '$E_b$ = **' + E(Eb, 'V') + '**'],
        };
      }
      if (kind === 'I') {
        return {
          type: 'numeric',
          q: An(V) + ' **' + V + ' V** motor has an armature resistance of **' + E(Ra, 'Ω') + '**. At its running speed it generates a back-emf of **' + E(Eb, 'V') + '**. What current does it draw?',
          answer: I,
          unit: 'A',
          calc: K`(${V}-${Eb})/${Ra}`,
          hint: '$I = (V - E_b)/R_a$.',
          solution: ['$I = \\frac{V - E_b}{R_a} = \\frac{' + V + ' - ' + S(Eb, 4) + '}{' + TX(Ra, 'Ω') + '}$', '$I$ = **' + E(I, 'A') + '**'],
        };
      }
      return {
        type: 'numeric',
        q: An(V) + ' **' + V + ' V** motor has an armature resistance of **' + E(Ra, 'Ω') + '**. What current does it draw at the instant it is switched on, before it starts to turn?',
        answer: V / Ra,
        unit: 'A',
        calc: K`${V}/${Ra}`,
        hint: 'A motor that is not turning generates no back-emf.',
        solution: ['At standstill $E_b = 0$, so $I = V/R_a = ' + V + ' / ' + TX(Ra, 'Ω') + '$', '$I$ = **' + E(V / Ra, 'A') + '** — many times the running current.'],
      };
    },
  });

  /* 11 ─ force on a conductor ------------------------------------------------------ */
  EL.exercise({
    id: 'conductor-force',
    subcategory: SUB,
    lesson: 'relays-and-motors',
    title: 'Force on a conductor (F = B·I·l)',
    description: 'Find the force on a current-carrying conductor in a magnetic field, or the current needed for a given force.',
    difficulty: 1,
    generate(rng) {
      const B = rng.pick([0.05, 0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2]);
      const I = rng.pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20]);
      const lcm = rng.pick([2, 5, 8, 10, 12, 15, 20, 25, 30, 40, 50]);
      const l = lcm / 100;
      const F = B * I * l;
      if (rng.bool(0.7)) {
        return {
          type: 'numeric',
          q: 'A conductor **' + lcm + ' cm** long carries **' + E(I, 'A') + '** at right angles to a field of **' + E(B, 'T') + '**. What force acts on it?',
          answer: F,
          unit: 'N',
          calc: K`${B}*${I}*${l}`,
          hint: '$F = B I l$, length in meters.',
          solution: ['$F = B\\,I\\,l = ' + TX(B, 'T') + ' \\times ' + TX(I, 'A') + ' \\times ' + l + '$', '$F$ = **' + E(F, 'N') + '**'],
        };
      }
      return {
        type: 'numeric',
        q: 'What current must flow in ' + an(lcm) + ' **' + lcm + ' cm** conductor, at right angles to ' + an(E(B, 'T')) + ' **' + E(B, 'T') + '** field, for it to feel a force of **' + E(F, 'N') + '**?',
        answer: I,
        unit: 'A',
        calc: K`${R3(F)}/(${B}*${l})`,
        hint: '$I = F / (B l)$.',
        solution: ['$I = \\frac{F}{B\\,l} = \\frac{' + TX(F, 'N') + '}{' + TX(B, 'T') + ' \\times ' + l + '}$', '$I$ = **' + E(I, 'A') + '**'],
      };
    },
  });

  /* 12 ─ transformer secondary voltage ------------------------------------------- */
  const SUPPLIES = [12, 24, 120, 120, 120, 240, 480]; // US line voltages: 120 V outlets, 240 V appliances, 480 V industrial
  EL.exercise({
    id: 'transformer-secondary-voltage',
    subcategory: AC,
    lesson: 'transformers',
    title: 'Transformer secondary voltage',
    description: 'Use the turns ratio to find the secondary voltage of a step-down or step-up transformer.',
    difficulty: 1,
    generate(rng) {
      const Vp = rng.pick(SUPPLIES);
      const Np = rng.pick([100, 200, 250, 400, 500, 600, 800, 1000, 1200, 1500, 1600, 2000, 2400]);
      const ratio = rng.pick([0.025, 0.04, 0.05, 0.0625, 0.08, 0.1, 0.125, 0.2, 0.25, 0.5, 2, 2.5, 4, 5]);
      const Ns = Math.max(2, Math.round(Np * ratio));
      const Vs = (Vp * Ns) / Np;
      return {
        type: 'numeric',
        q: 'A transformer has **' + Np + '** primary turns and **' + Ns + '** secondary turns. Its primary is connected to **' + Vp + ' V** AC. What is the secondary voltage?',
        answer: Vs,
        unit: 'V',
        calc: K`${Vp}*${PL(Ns)}/${PL(Np)}`,
        hint: '$V_s = V_p \\cdot N_s/N_p$.',
        solution: ['$V_s = V_p \\cdot \\frac{N_s}{N_p} = ' + Vp + ' \\times \\frac{' + Ns + '}{' + Np + '}$', '$V_s$ = **' + E(Vs, 'V') + '** (' + (Ns < Np ? 'step-down' : 'step-up') + ')'],
      };
    },
  });

  /* 13 ─ turns ratio needed --------------------------------------------------------- */
  EL.exercise({
    id: 'transformer-turns-ratio',
    subcategory: AC,
    lesson: 'transformers',
    title: 'Turns ratio for a required voltage',
    description: 'Find the turns ratio — or the number of secondary turns — needed to get a given secondary voltage.',
    difficulty: 1,
    generate(rng) {
      const Vp = rng.pick([120, 120, 120, 240, 480]);
      const Vs = rng.pick([3, 5, 6, 9, 12, 15, 18, 24, 30, 36, 48]);
      const ratio = Vp / Vs;
      if (rng.bool(0.5)) {
        return {
          type: 'numeric',
          q: 'What turns ratio $N_p/N_s$ does a transformer need to give **' + Vs + ' V** from a **' + Vp + ' V** supply?',
          answer: ratio,
          tolerance: 0.01,
          calc: K`${Vp}/${Vs}`,
          hint: 'The turns ratio equals the voltage ratio: $N_p/N_s = V_p/V_s$.',
          solution: ['$\\frac{N_p}{N_s} = \\frac{V_p}{V_s} = \\frac{' + Vp + '}{' + Vs + '}$', '$N_p/N_s$ = **' + S(ratio, 4) + '** (' + an(S(ratio, 3)) + ' ' + S(ratio, 3) + ' : 1 step-down)'],
        };
      }
      const Np = rng.pick([480, 600, 720, 960, 1000, 1200, 1440, 1920, 2400]);
      const Ns = (Np * Vs) / Vp;
      return {
        type: 'numeric',
        q: 'A transformer’s **' + Vp + ' V** primary has **' + Np + ' turns**. How many secondary turns are needed for **' + Vs + ' V**? (Give the exact value; in practice you would round it.)',
        answer: Ns,
        unit: 'turns',
        tolerance: 0.01,
        calc: K`${PL(Np)}*${Vs}/${Vp}`,
        hint: '$N_s = N_p \\cdot V_s/V_p$.',
        solution: ['$N_s = N_p \\cdot \\frac{V_s}{V_p} = ' + Np + ' \\times \\frac{' + Vs + '}{' + Vp + '}$', '$N_s$ = **' + S(Ns, 4) + ' turns**'],
      };
    },
  });

  /* 14 ─ primary current ------------------------------------------------------------ */
  EL.exercise({
    id: 'transformer-primary-current',
    subcategory: AC,
    lesson: 'transformers',
    title: 'Transformer currents and power',
    description: 'For an ideal transformer, find the primary current from the load current, or the secondary current from the primary.',
    difficulty: 2,
    generate(rng) {
      const Vp = rng.pick([120, 120, 120, 240, 480]);
      const Vs = rng.pick([5, 6, 9, 12, 15, 18, 24, 28, 36, 48]);
      const Is = rng.pick([0.1, 0.2, 0.25, 0.5, 0.8, 1, 1.5, 2, 2.5, 3, 4, 5, 8, 10]);
      const P = Vs * Is;
      const Ip = P / Vp;
      if (rng.bool(0.6)) {
        return {
          type: 'numeric',
          q: 'An ideal **' + Vp + ' V to ' + Vs + ' V** transformer supplies **' + E(Is, 'A') + '** to its load. What current does the primary draw?',
          answer: Ip,
          unit: 'A',
          calc: [{ expr: K`${Vs}*${Is}`, label: '$P = V_s I_s$ (W)', unit: 'W' }, { expr: K`Ans/${Vp}`, label: '$I_p = P/V_p$' }],
          hint: 'Power in = power out: $V_p I_p = V_s I_s$.',
          solution: ['$P = V_s I_s = ' + Vs + ' \\times ' + TX(Is, 'A') + ' = ' + TX(P, 'W') + '$', '$I_p = P/V_p = ' + TX(P, 'W') + ' / ' + Vp + '$', '$I_p$ = **' + E(Ip, 'A') + '**'],
        };
      }
      const ratio = rng.pick([2, 4, 5, 8, 10, 12, 15, 20]);
      const Ip2 = rng.pick([0.05, 0.1, 0.12, 0.15, 0.2, 0.25, 0.4, 0.5]);
      const Is2 = Ip2 * ratio;
      return {
        type: 'numeric',
        q: 'An ideal step-down transformer with a turns ratio of **' + ratio + ' : 1** draws **' + E(Ip2, 'A') + '** from its primary supply. What current does its load draw?',
        answer: Is2,
        unit: 'A',
        calc: K`${Ip2}*${ratio}`,
        hint: 'The currents are in the inverse ratio of the turns: $I_s = I_p \\cdot N_p/N_s$.',
        solution: ['$I_s = I_p \\cdot \\frac{N_p}{N_s} = ' + TX(Ip2, 'A') + ' \\times ' + ratio + '$', '$I_s$ = **' + E(Is2, 'A') + '**'],
      };
    },
  });

  /* 15 ─ reflected impedance ---------------------------------------------------------- */
  EL.exercise({
    id: 'reflected-impedance',
    subcategory: AC,
    lesson: 'transformers',
    title: 'Reflected impedance and matching',
    description: 'Find the impedance a load presents through a transformer, or the turns ratio needed to match a load to a source.',
    difficulty: 2,
    generate(rng) {
      const ZL = rng.pick([2, 4, 8, 8, 16, 50, 75, 300, 600]);
      if (rng.bool(0.55)) {
        const a = rng.pick([1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25]);
        const Zp = a * a * ZL;
        return {
          type: 'numeric',
          q: An(E(ZL, 'Ω')) + ' **' + E(ZL, 'Ω') + '** load is connected to the secondary of a transformer with a turns ratio $N_p : N_s$ of **' + S(a, 3) + ' : 1**. What impedance does the source see at the primary?',
          answer: Zp,
          unit: 'Ω',
          calc: K`${a}^2*${ZL}`,
          hint: '$Z_p = (N_p/N_s)^2 Z_L$ — the ratio is squared.',
          solution: ['$Z_p = \\left(\\frac{N_p}{N_s}\\right)^2 Z_L = ' + S(a, 3) + '^2 \\times ' + TX(ZL, 'Ω') + '$', '$Z_p$ = **' + E(Zp, 'Ω') + '**'],
        };
      }
      const Zs = rng.pick([200, 500, 800, 1000, 1200, 2000, 3200, 5000, 8000]);
      const a = Math.sqrt(Zs / ZL);
      return {
        type: 'numeric',
        q: 'A source works best into **' + E(Zs, 'Ω') + '**. What turns ratio $N_p/N_s$ will make ' + an(E(ZL, 'Ω')) + ' **' + E(ZL, 'Ω') + '** load look like that?',
        answer: a,
        tolerance: 0.02,
        calc: K`sqrt(${Zs}/${ZL})`,
        hint: '$N_p/N_s = \\sqrt{Z_p/Z_L}$.',
        solution: ['$\\frac{N_p}{N_s} = \\sqrt{\\frac{Z_p}{Z_L}} = \\sqrt{\\frac{' + Zs + '}{' + ZL + '}} = \\sqrt{' + S(Zs / ZL, 4) + '}$', '$N_p/N_s$ = **' + S(a, 3) + '**'],
      };
    },
  });

  /* 16 ─ efficiency ------------------------------------------------------------------- */
  EL.exercise({
    id: 'transformer-efficiency',
    subcategory: AC,
    lesson: 'transformers',
    title: 'Transformer efficiency',
    description: 'Find the efficiency of a transformer from its output power and its losses, or the input power from the efficiency.',
    difficulty: 2,
    generate(rng) {
      const Pout = rng.pick([5, 10, 12, 20, 24, 36, 48, 50, 60, 75, 100, 120, 150, 200, 250, 500, 1000]);
      const core = Number((Pout * rng.pick([0.01, 0.015, 0.02, 0.03, 0.04, 0.05])).toPrecision(2));
      const cu = Number((Pout * rng.pick([0.01, 0.02, 0.025, 0.03, 0.05, 0.06, 0.08])).toPrecision(2));
      const Pin = Pout + core + cu;
      const eta = (100 * Pout) / Pin;
      if (rng.bool(0.6)) {
        return {
          type: 'numeric',
          q: 'A transformer delivers **' + E(Pout, 'W') + '** to its load. Its core loss is **' + E(core, 'W') + '** and its copper loss is **' + E(cu, 'W') + '**. What is its efficiency?',
          answer: eta,
          unit: '%',
          tolerance: 0.005,
          calc: [{ expr: K`${Pout}+${core}+${cu}`, label: '$P_{in} = P_{out}$ + losses (W)', unit: 'W' }, { expr: K`${Pout}/Ans*100`, label: '$\\eta = P_{out}/P_{in} \\times 100$ %' }],
          hint: '$P_{in} = P_{out} + $ losses, then $\\eta = P_{out}/P_{in} \\times 100$ %.',
          solution: ['$P_{in} = ' + S(Pout, 4) + ' + ' + S(core, 3) + ' + ' + S(cu, 3) + ' = ' + S(Pin, 4) + '$ W', '$\\eta = \\frac{' + S(Pout, 4) + '}{' + S(Pin, 4) + '} \\times 100$ = **' + S(eta, 4) + ' %**'],
        };
      }
      const e2 = rng.pick([80, 85, 88, 90, 92, 94, 95, 96, 97, 98]);
      const Pin2 = Pout / (e2 / 100);
      return {
        type: 'numeric',
        q: 'A transformer with an efficiency of **' + e2 + ' %** supplies **' + E(Pout, 'W') + '** to its load. How much power does it take from the supply?',
        answer: Pin2,
        unit: 'W',
        calc: K`${Pout}/${e2 / 100}`,
        hint: '$P_{in} = P_{out} / \\eta$ (with $\\eta$ as a fraction).',
        solution: ['$P_{in} = \\frac{P_{out}}{\\eta} = \\frac{' + S(Pout, 4) + '}{' + e2 / 100 + '}$', '$P_{in}$ = **' + E(Pin2, 'W') + '** (so ' + E(Pin2 - Pout, 'W') + ' is lost as heat)'],
      };
    },
  });
})();
