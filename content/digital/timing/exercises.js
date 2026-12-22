/* Practice generators for timing circuits: the 555 astable and monostable, one-shots, Schmitt-trigger clock
 * oscillators, power-on reset, and counter ICs (preset values, cascades, output frequencies). */
(function () {
  'use strict';
  const X = EL.calc.expr;
  const CAPS = [1e-9, 2.2e-9, 4.7e-9, 10e-9, 22e-9, 33e-9, 47e-9, 100e-9, 220e-9, 470e-9, 1e-6, 2.2e-6, 4.7e-6, 10e-6, 22e-6, 47e-6, 100e-6];
  const LN2 = Math.log(2), LN3 = Math.log(3);
  const capF = (U, c) => U.fmt(c, 'F', { notation: 'engineering' });
  const s3 = (v) => String(Number(v.toPrecision(3)));
  /** A frequency for a question text: below 1 Hz as a plain decimal ("0.5 Hz"), never in millihertz. */
  const hz = (U, f) => (f < 1 ? String(Number(f.toPrecision(3))) + ' Hz' : U.fmt(f, 'Hz'));
  /** A frequency written out in full (no rounding to three figures): 32768 → "32.768 kHz", 466850 → "466.85 kHz". */
  const hzx = (f) => {
    const t = (v) => String(Number(v.toPrecision(10)));
    return f >= 1e6 ? t(f / 1e6) + ' MHz' : f >= 1e3 ? t(f / 1e3) + ' kHz' : t(f) + ' Hz';
  };
  /** A whole number for prose: commas from five digits. */
  const grp = (n) => (Math.abs(n) >= 10000 ? n.toLocaleString('en-US') : String(n));
  /** The states a counter runs through from a to b, written out when there are only a few. */
  const run = (a, b) => (b - a <= 3 ? Array.from({ length: b - a + 1 }, (_, k) => a + k).join(', ') : a + ', ' + (a + 1) + ', … ' + b);
  /** Draw until ok() accepts, so every problem has a sensible answer. */
  function draw(make, ok) {
    let p;
    for (let i = 0; i < 200; i++) {
      p = make();
      if (ok(p)) return p;
    }
    return p;
  }

  /* ============================================================== 555 astable */
  EL.exercise({
    id: 'timer555-astable', subcategory: 'sequential', lesson: 'multivibrators-555',
    title: '555 astable: frequency, period, high and low times',
    description: 'From $R_A$, $R_B$ and C to $t_H = 0.693(R_A + R_B)C$, $t_L = 0.693R_BC$, the frequency and the duty cycle.',
    difficulty: 2,
    generate(rng, U) {
      const { fmt, ohm } = U;
      const p = draw(() => {
        const RA = rng.resistor(1000, 47000, 'E12');
        const RB = rng.resistor(1000, 220000, 'E12');
        const C = rng.pick(CAPS);
        const tH = LN2 * (RA + RB) * C, tL = LN2 * RB * C;
        return { RA, RB, C, tH, tL, T: tH + tL, f: 1 / (tH + tL), D: (100 * tH) / (tH + tL) };
      }, (p) => p.f >= 0.5 && p.f <= 50000);
      const ask = rng.pick(['f', 'f', 'T', 'tH', 'tL', 'D']);
      const parts = '$R_A$ = ' + ohm(p.RA) + ', $R_B$ = ' + ohm(p.RB) + ' and C = ' + capF(U, p.C);
      const qs = {
        f: 'What is its output frequency?', T: 'What is the period of its output?', tH: 'How long is the output high in each cycle (ignore the first cycle after switch-on)?',
        tL: 'How long is the output low in each cycle?', D: 'What is its duty cycle (the percentage of each period the output is high)?',
      };
      const stepH = '$t_H = 0.693(R_A + R_B)C$ = 0.693 × ' + ohm(p.RA + p.RB) + ' × ' + capF(U, p.C) + ' = ' + fmt(p.tH, 's') + '.';
      const stepL = '$t_L = 0.693R_BC$ = 0.693 × ' + ohm(p.RB) + ' × ' + capF(U, p.C) + ' = ' + fmt(p.tL, 's') + '.';
      const base = { type: 'numeric', q: 'A 555 astable (no diode) has ' + parts + '. ' + qs[ask], tolerance: 0.02 };
      if (ask === 'tH') return Object.assign(base, { answer: p.tH, unit: 's', calc: X`ln(2)*(${p.RA}+${p.RB})*${p.C}`, hint: 'While the output is high, C charges through both resistors.', solution: [stepH.replace(fmt(p.tH, 's') + '.', '**' + fmt(p.tH, 's') + '**.'), '(The low time is ' + fmt(p.tL, 's') + '.)'] });
      if (ask === 'tL') return Object.assign(base, { answer: p.tL, unit: 's', calc: X`ln(2)*${p.RB}*${p.C}`, hint: 'While the output is low, the discharge transistor empties C through $R_B$ only.', solution: [stepL.replace(fmt(p.tL, 's') + '.', '**' + fmt(p.tL, 's') + '**.'), '$R_A$ plays no part: its current goes straight into pin 7.'] });
      if (ask === 'D') return Object.assign(base, { answer: p.D, unit: '%', tolerance: 0.01, calc: X`(${p.RA}+${p.RB})/(${p.RA}+2*${p.RB})*100`, hint: '$D = (R_A + R_B)/(R_A + 2R_B)$; C does not matter.', solution: ['$D = (R_A + R_B)/(R_A + 2R_B)$ = ' + ohm(p.RA + p.RB) + ' / ' + ohm(p.RA + 2 * p.RB) + ' = **' + s3(p.D) + ' %**.', 'Without a diode across $R_B$ the duty cycle is always above 50 %.'] });
      const solution = [stepH, stepL, '$T = t_H + t_L$ = ' + fmt(p.T, 's') + (ask === 'T' ? ' → **' + fmt(p.T, 's') + '**.' : '.')];
      if (ask === 'f') solution.push('$f = 1/T$ = **' + fmt(p.f, 'Hz') + '** (the shortcut $1.44/((R_A + 2R_B)C)$ gives the same).');
      return Object.assign(base, {
        answer: ask === 'f' ? p.f : p.T, unit: ask === 'f' ? 'Hz' : 's',
        calc: ask === 'f' ? X`1/(ln(2)*(${p.RA}+2*${p.RB})*${p.C})` : X`ln(2)*(${p.RA}+2*${p.RB})*${p.C}`,
        hint: 'The period is $0.693(R_A + 2R_B)C$.', solution,
      });
    },
  });

  EL.exercise({
    id: 'timer555-design', subcategory: 'sequential', lesson: 'multivibrators-555',
    title: 'Choosing parts for a 555 astable',
    description: 'Work backward from a wanted frequency or duty cycle to $R_B$, C or $R_A$.',
    difficulty: 3,
    generate(rng, U) {
      const { fmt, ohm } = U;
      const kind = rng.pick(['RB', 'RB', 'C', 'RA']);
      if (kind === 'RB') {
        const p = draw(() => {
          const RA = rng.resistor(1000, 10000, 'E12');
          const C = rng.pick(CAPS.slice(2, 14));
          const f = rng.pick([1, 2, 5, 10, 20, 50, 100, 200, 440, 500, 1000, 2000, 5000, 10000]);
          const RB = (1 / (LN2 * f * C) - RA) / 2;
          return { RA, C, f, RB };
        }, (p) => p.RB >= 1000 && p.RB <= 1e6 && p.RB > p.RA);
        return {
          type: 'numeric', q: 'A 555 astable with $R_A$ = ' + ohm(p.RA) + ' and C = ' + capF(U, p.C) + ' should run at ' + fmt(p.f, 'Hz') + '. What value of $R_B$ is needed (before rounding to a standard value)?',
          answer: p.RB, unit: 'Ω', tolerance: 0.02,
          calc: [{ expr: X`1/(ln(2)*${p.f}*${p.C})`, label: '$R_A + 2R_B$', unit: 'Ω' }, { expr: X`(Ans-${p.RA})/2`, label: '$R_B$' }],
          hint: 'From $T = 0.693(R_A + 2R_B)C$: first find $R_A + 2R_B = 1/(0.693fC)$.',
          solution: ['$R_A + 2R_B = 1/(0.693 f C)$ = 1/(0.693 × ' + fmt(p.f, 'Hz') + ' × ' + capF(U, p.C) + ') = ' + ohm(p.RA + 2 * p.RB) + '.', '$R_B$ = (' + ohm(p.RA + 2 * p.RB) + ' − ' + ohm(p.RA) + ')/2 = **' + ohm(p.RB) + '**.', 'The nearest standard value will move the frequency by a few percent; trim with a potentiometer if it matters.'],
        };
      }
      if (kind === 'C') {
        const p = draw(() => {
          const RA = rng.resistor(1000, 22000, 'E12');
          const RB = rng.resistor(4700, 220000, 'E12');
          const f = rng.pick([0.5, 1, 2, 5, 10, 50, 100, 1000, 2000, 10000]);
          return { RA, RB, f, C: 1 / (LN2 * f * (RA + 2 * RB)) };
        }, (p) => p.C >= 470e-12 && p.C <= 470e-6);
        return {
          type: 'numeric', q: 'A 555 astable has $R_A$ = ' + ohm(p.RA) + ' and $R_B$ = ' + ohm(p.RB) + '. What capacitance makes it run at ' + hz(U, p.f) + '?',
          answer: p.C, unit: 'F', tolerance: 0.02,
          calc: X`1/(ln(2)*${p.f}*(${p.RA}+2*${p.RB}))`,
          hint: 'Rearrange $f = 1.44/((R_A + 2R_B)C)$ for C.',
          solution: ['$C = 1/(0.693 f (R_A + 2R_B))$ = 1/(0.693 × ' + hz(U, p.f) + ' × ' + ohm(p.RA + 2 * p.RB) + ') = **' + capF(U, p.C) + '**.'],
        };
      }
      const p = draw(() => {
        const RB = rng.resistor(4700, 100000, 'E12');
        const D = rng.pick([55, 60, 65, 70, 75, 80, 90]);
        const d = D / 100;
        return { RB, D, RA: (RB * (2 * d - 1)) / (1 - d) };
      }, (p) => p.RA >= 1000);
      return {
        type: 'numeric', q: 'A 555 astable (no diode) has $R_B$ = ' + ohm(p.RB) + '. What $R_A$ gives a duty cycle of ' + p.D + ' %?',
        answer: p.RA, unit: 'Ω', tolerance: 0.02,
        calc: X`${p.RB}*(2*${p.D / 100}-1)/(1-${p.D / 100})`,
        hint: 'Solve $D = (R_A + R_B)/(R_A + 2R_B)$ for $R_A$: $R_A = R_B(2D - 1)/(1 - D)$.',
        solution: ['$D(R_A + 2R_B) = R_A + R_B$ → $R_A(1 - D) = R_B(2D - 1)$.', '$R_A$ = ' + ohm(p.RB) + ' × (2 × ' + p.D / 100 + ' − 1)/(1 − ' + p.D / 100 + ') = **' + ohm(p.RA) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'timer555-monostable', subcategory: 'sequential', lesson: 'multivibrators-555',
    title: '555 monostable pulse width',
    description: 'The pulse width $t_w = RC\\ln 3 \\approx 1.1RC$, or the R or C for a wanted width.',
    difficulty: 1,
    generate(rng, U) {
      const { fmt, ohm } = U;
      const kind = rng.pick(['t', 't', 'R', 'C']);
      const p = draw(() => {
        const R = rng.resistor(1000, 1000000, 'E12');
        const C = rng.pick(CAPS.slice(3));
        return { R, C, t: LN3 * R * C };
      }, (p) => p.t >= 1e-4 && p.t <= 600);
      if (kind === 't') return {
        type: 'numeric', q: 'A 555 monostable has R = ' + ohm(p.R) + ' and C = ' + capF(U, p.C) + '. How long is its output pulse?',
        answer: p.t, unit: 's', tolerance: 0.02, calc: X`ln(3)*${p.R}*${p.C}`,
        hint: 'C charges from 0 V to ⅔$V_{CC}$: $t_w = RC\\ln 3$.',
        solution: ['$t_w = RC\\ln 3$ = 1.099 × ' + ohm(p.R) + ' × ' + capF(U, p.C) + ' = **' + fmt(p.t, 's') + '**.', 'The rounded constant 1.1 gives the same to within 0.2 %.'],
      };
      const tw = Number(p.t.toPrecision(2));
      if (kind === 'R') {
        const Rn = tw / (LN3 * p.C);
        return {
          type: 'numeric', q: 'A 555 monostable must give ' + fmt(tw, 's') + ' pulses using a ' + capF(U, p.C) + ' capacitor. What timing resistor is needed?',
          answer: Rn, unit: 'Ω', tolerance: 0.02, calc: X`${tw}/(ln(3)*${p.C})`,
          hint: '$R = t_w/(C\\ln 3) \\approx t_w/(1.1C)$.',
          solution: ['$R = t_w/(C\\ln 3)$ = ' + fmt(tw, 's') + ' / (1.099 × ' + capF(U, p.C) + ') = **' + ohm(Rn) + '**.', 'Choose the nearest standard value, or a fixed resistor plus a trimmer if the width matters.'],
        };
      }
      const Cn = tw / (LN3 * p.R);
      return {
        type: 'numeric', q: 'A 555 monostable has a ' + ohm(p.R) + ' timing resistor. What capacitance gives ' + fmt(tw, 's') + ' pulses?',
        answer: Cn, unit: 'F', tolerance: 0.02, calc: X`${tw}/(ln(3)*${p.R})`,
        hint: '$C = t_w/(R\\ln 3) \\approx t_w/(1.1R)$.',
        solution: ['$C = t_w/(R\\ln 3)$ = ' + fmt(tw, 's') + ' / (1.099 × ' + ohm(p.R) + ') = **' + capF(U, Cn) + '**.'],
      };
    },
  });

  /* ===================================================== Schmitt RC oscillator */
  EL.exercise({
    id: 'schmitt-osc', subcategory: 'sequential', lesson: 'monostables-clocks',
    title: 'Schmitt-trigger RC oscillator',
    description: 'High time, low time, frequency and duty cycle of a Schmitt inverter with R and C, from its two thresholds.',
    difficulty: 2,
    generate(rng, U) {
      const { fmt, ohm } = U;
      const p = draw(() => {
        const vdd = rng.pick([3.3, 5, 5, 5, 9, 12]);
        const fp = rng.pick([0.5, 0.52, 0.55, 0.6, 0.62]);
        const fm = rng.pick([0.25, 0.3, 0.32, 0.35, 0.4]);
        const vtp = Number((fp * vdd).toFixed(1)), vtm = Number((fm * vdd).toFixed(1));
        const R = rng.resistor(1000, 1000000, 'E12');
        const C = rng.pick([100e-12, 220e-12, 470e-12].concat(CAPS));
        const tH = R * C * Math.log((vdd - vtm) / (vdd - vtp)), tL = R * C * Math.log(vtp / vtm);
        return { vdd, vtp, vtm, R, C, tH, tL, T: tH + tL, f: 1 / (tH + tL), D: (100 * tH) / (tH + tL) };
      }, (p) => p.vtp > p.vtm + 0.3 && p.vtp < p.vdd && p.vtm > 0 && p.f >= 1 && p.f <= 2e6);
      const ask = rng.pick(['f', 'f', 'f', 'tH', 'tL', 'D']);
      const setup = 'A Schmitt-trigger inverter running from ' + p.vdd + ' V has thresholds $V_{T+}$ = ' + p.vtp + ' V and $V_{T-}$ = ' + p.vtm + ' V. It is wired as an RC oscillator with R = ' + ohm(p.R) + ' from output to input and C = ' + capF(U, p.C) + ' from input to ground. Assume the output swings from 0 V to ' + p.vdd + ' V. ';
      const rc = 'RC = ' + ohm(p.R) + ' × ' + capF(U, p.C) + ' = ' + fmt(p.R * p.C, 's') + '.';
      const sH = '$t_H = RC\\ln\\frac{V_{DD} - V_{T-}}{V_{DD} - V_{T+}}$ = ' + fmt(p.R * p.C, 's') + ' × ln(' + s3(p.vdd - p.vtm) + '/' + s3(p.vdd - p.vtp) + ') = ' + fmt(p.tH, 's') + '.';
      const sL = '$t_L = RC\\ln\\frac{V_{T+}}{V_{T-}}$ = ' + fmt(p.R * p.C, 's') + ' × ln(' + p.vtp + '/' + p.vtm + ') = ' + fmt(p.tL, 's') + '.';
      const lnH = X`ln((${p.vdd}-${p.vtm})/(${p.vdd}-${p.vtp}))`, lnL = X`ln(${p.vtp}/${p.vtm})`;
      if (ask === 'tH') return {
        type: 'numeric', q: setup + 'How long is the output high in each cycle?', answer: p.tH, unit: 's', tolerance: 0.02,
        calc: X`${p.R}*${p.C}*` + lnH,
        hint: 'While the output is high, C charges from $V_{T-}$ toward $V_{DD}$ and stops at $V_{T+}$.',
        solution: [rc, sH.replace(fmt(p.tH, 's') + '.', '**' + fmt(p.tH, 's') + '**.')],
      };
      if (ask === 'tL') return {
        type: 'numeric', q: setup + 'How long is the output low in each cycle?', answer: p.tL, unit: 's', tolerance: 0.02,
        calc: X`${p.R}*${p.C}*` + lnL,
        hint: 'While the output is low, C discharges from $V_{T+}$ toward 0 V and stops at $V_{T-}$.',
        solution: [rc, sL.replace(fmt(p.tL, 's') + '.', '**' + fmt(p.tL, 's') + '**.')],
      };
      if (ask === 'D') return {
        type: 'numeric', q: setup + 'What is its duty cycle (percentage of each period with the output high)?', answer: p.D, unit: '%', tolerance: 0.01,
        calc: '100*' + lnH + '/(' + lnH + '+' + lnL + ')',
        hint: 'RC cancels: $D = \\ln\\frac{V_{DD} - V_{T-}}{V_{DD} - V_{T+}} \\big/ \\left(\\ln\\frac{V_{DD} - V_{T-}}{V_{DD} - V_{T+}} + \\ln\\frac{V_{T+}}{V_{T-}}\\right)$.',
        solution: [sH, sL, 'D = ' + fmt(p.tH, 's') + ' / ' + fmt(p.T, 's') + ' = **' + s3(p.D) + ' %**. R and C cancel out: only the thresholds and the supply set the duty cycle.'],
      };
      return {
        type: 'numeric', q: setup + 'What is its frequency?', answer: p.f, unit: 'Hz', tolerance: 0.02,
        calc: X`1/(${p.R}*${p.C}*(` + lnH + '+' + lnL + '))',
        hint: 'Find the charging time ($V_{T-}$ up to $V_{T+}$ toward $V_{DD}$) and the discharging time ($V_{T+}$ down to $V_{T-}$ toward 0 V), add them and take the reciprocal.',
        solution: [rc, sH, sL, 'T = ' + fmt(p.T, 's') + ', so f = 1/T = **' + fmt(p.f, 'Hz') + '**.'],
      };
    },
  });

  /* ================================================= one-shots and reset timing */
  EL.exercise({
    id: 'oneshot-timing', subcategory: 'sequential', lesson: 'monostables-clocks',
    title: 'One-shot and reset timing',
    description: 'Pulse widths of the 74121 ($t_w = RC\\ln 2$), retriggered pulse trains, and the release time of an RC power-on reset.',
    difficulty: 2,
    generate(rng, U) {
      const { fmt, ohm } = U;
      const kind = rng.pick(['w121', 'w121', 'r121', 'retrig', 'retrig', 'por']);
      if (kind === 'w121' || kind === 'r121') {
        const p = draw(() => {
          const R = rng.resistor(1500, 39000, 'E12');
          const C = rng.pick([1e-9, 2.2e-9, 4.7e-9].concat(CAPS));
          return { R, C, t: LN2 * R * C };
        }, (p) => p.t >= 1e-6 && p.t <= 10);
        if (kind === 'w121') return {
          type: 'numeric', q: 'A 74121 one-shot has an external timing resistor of ' + ohm(p.R) + ' and a ' + capF(U, p.C) + ' capacitor. How wide is its output pulse?',
          answer: p.t, unit: 's', tolerance: 0.02, calc: X`ln(2)*${p.R}*${p.C}`,
          hint: 'For the 74121, $t_w = RC\\ln 2 \\approx 0.7RC$.',
          solution: ['$t_w = RC\\ln 2$ = 0.693 × ' + ohm(p.R) + ' × ' + capF(U, p.C) + ' = **' + fmt(p.t, 's') + '**.'],
        };
        const tw = Number(p.t.toPrecision(2));
        const Cn = tw / (LN2 * p.R);
        return {
          type: 'numeric', q: 'A 74121 with a ' + ohm(p.R) + ' external resistor must give ' + fmt(tw, 's') + ' pulses. What timing capacitance is needed?',
          answer: Cn, unit: 'F', tolerance: 0.02, calc: X`${tw}/(ln(2)*${p.R})`,
          hint: 'Rearrange $t_w = RC\\ln 2$ for C.',
          solution: ['$C = t_w/(R\\ln 2)$ = ' + fmt(tw, 's') + ' / (0.693 × ' + ohm(p.R) + ') = **' + capF(U, Cn) + '**.'],
        };
      }
      if (kind === 'retrig') {
        const tw = rng.pick([0.5, 1, 1.2, 2, 2.5, 5, 10]) * 1e-3;
        const T = Number((tw * rng.pick([0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.8])).toPrecision(2));
        const n = rng.int(3, 12);
        const total = (n - 1) * T + tw;
        return {
          type: 'numeric', q: 'A retriggerable one-shot with $t_w$ = ' + fmt(tw, 's') + ' receives a burst of ' + n + ' trigger pulses spaced ' + fmt(T, 's') + ' apart. How long is the output pulse, from the first trigger until Q falls?',
          answer: total, unit: 's', tolerance: 0.01, calc: X`(${n}-1)*${T}+${tw}`,
          hint: 'Each trigger arrives before the timing has finished, so it restarts it. Q falls $t_w$ after the last trigger.',
          solution: ['The spacing ' + fmt(T, 's') + ' is shorter than $t_w$, so every trigger restarts the timing.', 'The last trigger comes (' + n + ' − 1) × ' + fmt(T, 's') + ' = ' + fmt((n - 1) * T, 's') + ' after the first.', 'Q falls $t_w$ later: ' + fmt((n - 1) * T, 's') + ' + ' + fmt(tw, 's') + ' = **' + fmt(total, 's') + '**.'],
        };
      }
      const p = draw(() => {
        const R = rng.resistor(4700, 220000, 'E12');
        const C = rng.pick(CAPS.slice(6, 13));
        const fr = rng.pick([0.42, 0.45, 0.5, 0.52, 0.55, 0.6]);
        return { R, C, fr, t: R * C * Math.log(1 / (1 - fr)) };
      }, (p) => p.t >= 1e-3 && p.t <= 2);
      return {
        type: 'numeric', q: 'A power-on reset uses R = ' + ohm(p.R) + ' and C = ' + capF(U, p.C) + ' followed by a Schmitt buffer whose upper threshold is ' + p.fr + '$V_{DD}$. The supply switches on instantly. How long after switch-on is RESET released?',
        answer: p.t, unit: 's', tolerance: 0.02, calc: X`${p.R}*${p.C}*ln(1/(1-${p.fr}))`,
        hint: 'C charges from 0 V toward $V_{DD}$; RESET is released when $V_C$ reaches the threshold: $t = RC\\ln\\frac{V_{DD}}{V_{DD} - V_{T+}}$.',
        solution: ['RC = ' + ohm(p.R) + ' × ' + capF(U, p.C) + ' = ' + fmt(p.R * p.C, 's') + '.', '$t = RC\\ln\\frac{1}{1 - ' + p.fr + '}$ = ' + fmt(p.R * p.C, 's') + ' × ' + s3(Math.log(1 / (1 - p.fr))) + ' = **' + fmt(p.t, 's') + '**.', 'The supply voltage cancels out because the threshold is a fixed fraction of it.'],
      };
    },
  });

  /* ============================================================== counter ICs */
  const CHAINS = [
    { M: 16, what: 'a 4-bit binary counter (74HC161)', bcd: false, digits: 1 },
    { M: 256, what: 'two cascaded 4-bit binary counters (an 8-bit chain of 74HC161s)', bcd: false, digits: 2 },
    { M: 10, what: 'a decade counter (74HC160)', bcd: true, digits: 1 },
    { M: 100, what: 'two cascaded decade counters (74HC160s)', bcd: true, digits: 2 },
    { M: 1000, what: 'three cascaded decade counters (74HC160s)', bcd: true, digits: 3 },
  ];
  /** How a value goes on the data pins: binary nibbles or BCD digits. */
  function pins(v, ch) {
    if (ch.bcd) return String(v).padStart(ch.digits, '0').split('').map((d) => Number(d).toString(2).padStart(4, '0')).join(' ');
    const b = v.toString(2).padStart(4 * ch.digits, '0');
    return ch.digits === 2 ? b.slice(0, 4) + ' ' + b.slice(4) : b;
  }

  EL.exercise({
    id: 'counter-divide', subcategory: 'sequential', lesson: 'counter-ics',
    title: 'Divide-by-N counters: preset and decode values',
    description: 'The preset $P = M - N$ for a counter that loads at terminal count, the count to decode for a synchronous or an asynchronous clear, and the ratio a given preset produces.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['preset', 'preset', 'decode', 'ratio']);
      const ch = rng.pick(CHAINS);
      const N = rng.int(2, ch.M - 2);
      if (kind === 'preset') {
        const P = ch.M - N;
        return {
          type: 'numeric', q: 'You need to divide a clock by ' + N + ' using ' + ch.what + (ch.digits > 1 ? ', which load a preset value at their terminal count' : ', which loads a preset value at its terminal count') + '. What preset value (in decimal) goes on the data inputs?',
          answer: P, tolerance: 0, calc: X`${ch.M}-${N}`,
          hint: 'The chain counts from the preset up to its top state, ' + (ch.M - 1) + ', and then loads again. How many states is that?',
          solution: ['The natural modulus of this chain is M = ' + ch.M + ' (it counts 0 to ' + (ch.M - 1) + ').', 'P = M − N = ' + ch.M + ' − ' + N + ' = **' + P + '**, so it counts ' + run(P, ch.M - 1) + ': ' + N + ' states.', 'On the data pins (' + (ch.bcd ? 'BCD' : 'binary') + '): ' + pins(P, ch) + '.'],
        };
      }
      if (kind === 'decode') {
        const sync = rng.bool();
        const v = sync ? N - 1 : N;
        return {
          type: 'numeric', q: 'A counter built from ' + ch.what.replace('74HC160', sync ? '74HC162' : '74HC160').replace('74HC161', sync ? '74HC163' : '74HC161') + ' must divide by ' + N + ' using the ' + (sync ? '**synchronous**' : '**asynchronous**') + ' clear. Which count (in decimal) must the gate decode to pull the clear input low?',
          answer: v, tolerance: 0, calc: sync ? X`${N}-1` : X`${N - 1}+1`,
          hint: sync ? 'A synchronous clear acts on the next clock edge, so decode the last state you want to keep.' : 'An asynchronous clear acts at once, so decode the first state you do not want.',
          solution: sync
            ? ['A synchronous clear waits for the next clock edge, so the gate decodes the **last** wanted state: N − 1 = **' + v + '**.', 'The counter shows 0 … ' + v + ' and every state lasts a whole clock period.']
            : ['An asynchronous clear acts as soon as the gate output goes low, so the gate decodes the first unwanted state: the last wanted one, ' + (N - 1) + ', plus 1 = N = **' + v + '**.', 'The counter passes through ' + v + ' for a few nanoseconds before clearing — the glitch that makes this method second best.'],
        };
      }
      const P = rng.int(1, ch.M - 2);
      return {
        type: 'numeric', q: 'A counter made of ' + ch.what + ' loads the preset ' + P + ' (decimal) every time it reaches its terminal count, ' + (ch.M - 1) + '. By what number does it divide its clock?',
        answer: ch.M - P, tolerance: 0, calc: X`${ch.M}-${P}`,
        hint: 'Count the states from the preset up to the top state, inclusive.',
        solution: ['It counts ' + run(P, ch.M - 1) + ' and then loads ' + P + ' again.', 'That is ' + ch.M + ' − ' + P + ' = **' + (ch.M - P) + '** states, so it divides by ' + (ch.M - P) + '.'],
      };
    },
  });

  EL.exercise({
    id: 'counter-chain', subcategory: 'sequential', lesson: 'counter-ics',
    title: 'Counter chains and frequency counters',
    description: 'Output frequency of a chain of dividers, the number of decade stages needed, and readings of a gated frequency counter.',
    difficulty: 2,
    generate(rng, U) {
      const { fmt } = U;
      const kind = rng.pick(['fout', 'fout', 'stages', 'meter', 'meter']);
      if (kind === 'fout') {
        const fin = rng.pick([32768, 1e6, 2e6, 4e6, 4.194304e6, 6e6, 10e6, 12e6, 8e6, 60, 1000, 100e3]);
        const n = rng.int(2, 4);
        const divs = [];
        for (let k = 0; k < n; k++) divs.push(rng.pick([2, 6, 10, 10, 10, 12, 16]));
        const tot = divs.reduce((a, b) => a * b, 1);
        const fo = fin / tot;
        return {
          type: 'numeric', q: 'A ' + hzx(fin) + ' clock passes through a chain of counters dividing by ' + divs.join(', then ') + '. What frequency comes out of the last stage?',
          answer: fo, unit: 'Hz', tolerance: 0.01, calc: X`${fin}/(` + divs.join('*') + ')',
          hint: 'Dividers in a chain multiply: the total ratio is the product of the stages.',
          solution: ['Total division ratio: ' + divs.join(' × ') + ' = ' + grp(tot) + '.', '$f_{out}$ = ' + hzx(fin) + ' / ' + grp(tot) + ' = **' + hz(U, fo) + '**.'],
        };
      }
      if (kind === 'stages') {
        const e1 = rng.int(4, 8), e0 = rng.int(0, 2);
        const fin = Math.pow(10, e1), fo = Math.pow(10, e0);
        return {
          type: 'numeric', q: 'A ' + fmt(fin, 'Hz') + ' crystal oscillator is to give a ' + fmt(fo, 'Hz') + ' timebase using decade (÷10) counters only. How many decade counters are needed?',
          answer: e1 - e0, tolerance: 0, calc: X`log(${fin}/${fo})`,
          hint: 'Each decade counter divides by 10; how many factors of 10 separate the two frequencies?',
          solution: ['The ratio is ' + fmt(fin, 'Hz') + ' / ' + fmt(fo, 'Hz') + ' = $10^{' + (e1 - e0) + '}$.', 'Each stage divides by 10, so **' + (e1 - e0) + '** decade counters are needed (log₁₀ of the ratio).'],
        };
      }
      const gate = rng.pick([1, 0.1, 0.01, 10]);
      const f = Math.round(rng.range(1000, 900000) / 10) * 10;
      const count = Math.floor(f * gate);
      const ask = rng.pick(['f', 'count', 'res']);
      if (ask === 'res') return {
        type: 'numeric', q: 'A frequency counter uses a gate time of ' + fmt(gate, 's') + '. Its reading is uncertain by ±1 count. What is that uncertainty in hertz?',
        answer: 1 / gate, unit: 'Hz', tolerance: 0.01, calc: X`1/${gate}`,
        hint: 'One count in the gate time is one count divided by that time.',
        solution: ['One count in ' + fmt(gate, 's') + ' is 1 / ' + fmt(gate, 's') + ' = **' + hz(U, 1 / gate) + '**, so the reading is good to ±' + hz(U, 1 / gate) + '.', 'A longer gate gives finer resolution but slower readings.'],
      };
      if (ask === 'count') return {
        type: 'numeric', q: 'A signal of ' + hzx(f) + ' is measured by a frequency counter with a gate time of ' + fmt(gate, 's') + '. About what count will it latch?',
        answer: f * gate, tolerance: 0.01, calc: X`${f}*${gate}`,
        hint: 'The counter counts every input cycle while the gate is open.',
        solution: ['count = f × gate time = ' + hzx(f) + ' × ' + fmt(gate, 's') + ' = ' + grp(Number((f * gate).toPrecision(9))) + ', so the counter latches **' + grp(Math.floor(f * gate + 1e-9)) + '** (give or take one).'],
      };
      return {
        type: 'numeric', q: 'A frequency counter with a gate time of ' + fmt(gate, 's') + ' latches a count of ' + grp(count) + '. What is the input frequency?',
        answer: count / gate, unit: 'Hz', tolerance: 0.01, calc: X`${count}/${gate}`,
        hint: 'The count is the number of cycles in the gate time.',
        solution: ['f = count / gate time = ' + grp(count) + ' / ' + fmt(gate, 's') + ' = **' + grp(Number((count / gate).toPrecision(9))) + ' Hz** (' + fmt(count / gate, 'Hz') + '), uncertain by ±' + hz(U, 1 / gate) + '.'],
      };
    },
  });
})();
