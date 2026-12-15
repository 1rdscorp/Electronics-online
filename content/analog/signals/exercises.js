/* Practice generators for optoelectronics, harmonics, audio and sensors (content/analog/signals, Stage 8). */
(function () {
  'use strict';
  const TAU = 2 * Math.PI;
  const s3 = (v) => String(Number(v.toPrecision(3)));
  const s4 = (v) => String(Number(v.toPrecision(4)));
  const r2 = (v) => Math.round(v * 100) / 100;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const deg = (r) => (r * 180) / Math.PI;
  /** A number with a proper minus sign, for text outside formulas. */
  const num = (v) => String(v).replace(/^-/, '−');
  /** 'a' or 'an' before a word or a number as it is read aloud ('an 8 Ω', 'an orange', 'an 80 %'). */
  const an = (w) => (/^(8|11|18|8\d)\b|^[aeiou]/i.test(String(w)) ? 'an ' : 'a ') + w;
  /** Draw until ok() accepts, so every problem has a sensible answer. */
  function draw(rng, make, ok) {
    let p;
    for (let i = 0; i < 80; i++) {
      p = make();
      if (ok(p)) return p;
    }
    return p;
  }
  const colourOf = (nm) => (nm < 400 ? 'ultraviolet' : nm < 450 ? 'violet' : nm < 490 ? 'blue' : nm < 560 ? 'green' : nm < 580 ? 'yellow-green' : nm < 600 ? 'amber' : nm < 620 ? 'orange' : nm < 700 ? 'red' : 'infrared');

  /* ================================================================ optoelectronics */
  const LEDS = [[365, 'ultraviolet'], [405, 'violet'], [450, 'royal blue'], [470, 'blue'], [525, 'green'], [570, 'yellow-green'], [590, 'amber'], [605, 'orange'], [630, 'red'], [660, 'deep red'], [850, 'infrared'], [880, 'infrared'], [940, 'infrared']];

  EL.exercise({
    id: 'photon-energy', subcategory: 'semiconductors', lesson: 'optoelectronics',
    title: 'Photon energy, frequency and wavelength',
    description: 'Use E = hf = hc/λ (or E in eV ≈ 1240/λ in nm) to go between an LED’s wavelength, its photon energy and its frequency.',
    difficulty: 1,
    generate(rng, U) {
      const X = EL.calc.expr;
      const kind = rng.pick(['E', 'E', 'f', 'lambda']);
      if (kind === 'E') {
        const [nm, name] = rng.pick(LEDS);
        const E = 1240 / nm;
        return {
          type: 'numeric', q: an(name).replace(/^a/, 'A') + ' LED emits at ' + nm + ' nm. What is the energy of one of its photons, in electronvolts?',
          answer: E, unit: 'eV', tolerance: 0.02, calc: X`1240/${nm}`,
          hint: 'With λ in nanometres, $E\\,(\\text{eV}) \\approx 1240/\\lambda$.',
          solution: [
            '$E = hc/\\lambda$; with λ in nanometres and E in electronvolts this is $E \\approx 1240/\\lambda$.',
            '$E = 1240/' + nm + ' =$ **' + s3(E) + ' eV**.',
            'The LED’s forward voltage will be roughly ' + s3(E) + ' V — a little less for infrared, noticeably more for blue and green parts.',
          ],
        };
      }
      if (kind === 'f') {
        const [nm, name] = rng.pick(LEDS);
        const f = 3e8 / (nm * 1e-9);
        return {
          type: 'numeric', q: 'What is the frequency of the ' + name + ' light from an LED that emits at ' + nm + ' nm?',
          answer: f, unit: 'Hz', tolerance: 0.02, calc: X`3e8/${nm}e-9`,
          hint: '$f = c/\\lambda$, with λ in metres.',
          solution: [
            '$f = c/\\lambda = 3.00 \\times 10^8 / (' + nm + ' \\times 10^{-9})$.',
            '$f =$ **' + U.fmt(f, 'Hz') + '**.',
            'Each photon carries $hf = 6.63 \\times 10^{-34} \\times ' + s3(f / 1e14) + ' \\times 10^{14} = ' + s3((6.626e-34 * f) / 1e-19) + ' \\times 10^{-19}$ J, or ' + s3(1240 / nm) + ' eV.',
          ],
        };
      }
      const E = rng.range(1.3, 3.2, 0.05);
      const Er = r2(E);
      const nm = 1240 / Er;
      return {
        type: 'numeric', q: 'An LED’s photons each carry ' + Er.toFixed(2) + ' eV. At what wavelength does it emit?',
        answer: nm, unit: 'nm', tolerance: 0.02, calc: X`1240/${Er}`,
        hint: 'Turn $E\\,(\\text{eV}) \\approx 1240/\\lambda$ round: $\\lambda \\approx 1240/E$.',
        solution: [
          '$\\lambda\\,(\\text{nm}) \\approx 1240/E\\,(\\text{eV}) = 1240/' + Er.toFixed(2) + '$.',
          '$\\lambda =$ **' + s3(nm) + ' nm**: ' + colourOf(nm) + (nm >= 700 ? ', invisible to the eye.' : ' light.'),
        ],
      };
    },
  });

  EL.exercise({
    id: 'opto-ctr-output', subcategory: 'semiconductors', lesson: 'optoelectronics',
    title: 'Optocoupler output and current transfer ratio',
    description: 'Use the CTR to find a phototransistor optocoupler’s output voltage, the load resistor that saturates it, or the LED current it needs.',
    difficulty: 2,
    generate(rng, U) {
      const X = EL.calc.expr;
      const { ohm, fmt } = U;
      const kind = rng.pick(['vout', 'vout', 'rl', 'if']);
      const VF = 1.2;
      if (kind === 'vout') {
        const p = draw(rng, () => {
          const Vin = rng.pick([5, 12, 24]);
          const VCC = rng.pick([5, 12]);
          const R1 = rng.resistor((Vin - VF) / 0.015, (Vin - VF) / 0.002, 'E12');
          const IF = (Vin - VF) / R1;
          const CTR = rng.pick([0.2, 0.3, 0.5, 0.8, 1, 1.5]);
          const RL = rng.resistor(100, 4700, 'E12');
          const IC = CTR * IF;
          return { Vin, VCC, R1, IF, CTR, RL, IC, Vout: VCC - IC * RL };
        }, (p) => p.Vout > 0.15 * p.VCC && p.Vout < p.VCC - 0.4);
        return {
          type: 'numeric',
          q: 'An optocoupler’s LED ($V_F$ = 1.2 V) is fed from ' + p.Vin + ' V through ' + ohm(p.R1) + '. Its phototransistor has a CTR of ' + Math.round(p.CTR * 100) + ' % and a ' + ohm(p.RL) + ' resistor from a ' + p.VCC + ' V supply to its collector; the emitter is grounded. What is the collector voltage?',
          answer: p.Vout, unit: 'V', tolerance: 0.02,
          calc: [{ expr: X`(${p.Vin}-1.2)/${p.R1}`, label: '$I_F$', unit: 'A' }, { expr: X`Ans*${p.CTR}`, label: '$I_C$', unit: 'A' }, { expr: X`${p.VCC}-Ans*${p.RL}`, label: '$V_C$' }],
          hint: 'Find $I_F$, then $I_C = \\text{CTR} \\times I_F$, then the drop across the collector resistor.',
          solution: [
            '$I_F = (' + p.Vin + ' - 1.2)/' + ohm(p.R1) + ' = ' + fmt(p.IF, 'A') + '$.',
            '$I_C = ' + p.CTR + ' \\times ' + fmt(p.IF, 'A') + ' = ' + fmt(p.IC, 'A') + '$.',
            '$V_C = ' + p.VCC + ' - ' + fmt(p.IC, 'A') + ' \\times ' + ohm(p.RL) + ' =$ **' + s3(p.Vout) + ' V**. That is above about 0.2 V, so the transistor is not saturated and the answer stands.',
          ],
        };
      }
      if (kind === 'rl') {
        const VCC = rng.pick([3.3, 5, 12]);
        const IF = rng.pick([2, 3, 5, 8, 10, 16]) * 1e-3;
        const CTR = rng.pick([0.2, 0.25, 0.5, 0.63, 1]);
        const RL = (VCC - 0.2) / (CTR * IF);
        return {
          type: 'numeric',
          q: 'An optocoupler with a minimum CTR of ' + Math.round(CTR * 100) + ' % has ' + fmt(IF, 'A') + ' through its LED. Its phototransistor pulls a collector resistor down from ' + VCC + ' V. What is the smallest resistor that still lets it saturate (to about 0.2 V) in the worst case?',
          answer: RL, unit: 'Ω', tolerance: 0.02,
          calc: X`(${VCC}-0.2)/(${CTR}*${IF})`,
          hint: 'Saturation needs $I_C R_L \\ge V_{CC} - V_{CE(sat)}$, with the smallest $I_C$.',
          solution: [
            'Worst-case collector current: $I_C = ' + CTR + ' \\times ' + fmt(IF, 'A') + ' = ' + fmt(CTR * IF, 'A') + '$.',
            '$R_L \\ge (' + VCC + ' - 0.2)/' + fmt(CTR * IF, 'A') + ' =$ **' + ohm(RL) + '**.',
            'In practice choose two or three times this, to allow for the CTR falling with age and temperature.',
          ],
        };
      }
      const VCC = rng.pick([3.3, 5, 12]);
      const RL = rng.resistor(1000, 22000, 'E12');
      const CTR = rng.pick([0.2, 0.25, 0.5, 0.63, 1]);
      const IF = (VCC - 0.2) / (CTR * RL);
      return {
        type: 'numeric',
        q: 'An optocoupler’s phototransistor has a ' + ohm(RL) + ' resistor from ' + VCC + ' V to its collector. The minimum CTR is ' + Math.round(CTR * 100) + ' %. What LED current is just enough to saturate it (to about 0.2 V)?',
        answer: IF * 1000, unit: 'mA', tolerance: 0.02,
        calc: X`(${VCC}-0.2)/(${CTR}*${RL})`,
        hint: 'Find the collector current that drops $V_{CC} - 0.2$ V across $R_L$, then divide by the CTR.',
        solution: [
          '$I_C = (' + VCC + ' - 0.2)/' + ohm(RL) + ' = ' + fmt((VCC - 0.2) / RL, 'A') + '$.',
          '$I_F = I_C/\\text{CTR} = ' + fmt((VCC - 0.2) / RL, 'A') + '/' + CTR + ' =$ **' + s3(IF * 1000) + ' mA**.',
          'Design for more — say twice — so it still saturates when the CTR drops.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'solar-panel-power', subcategory: 'semiconductors', lesson: 'optoelectronics',
    title: 'Solar panels: power, fill factor and efficiency',
    description: 'Maximum power from the fill factor, efficiency from the area, panels in series and parallel, and the effect of temperature on the voltage.',
    difficulty: 2,
    generate(rng) {
      const X = EL.calc.expr;
      const kind = rng.pick(['ff', 'eff', 'array', 'temp']);
      if (kind === 'ff') {
        const Voc = r2(rng.range(19.8, 22.8, 0.1));
        const Isc = r2(rng.range(2, 9, 0.1));
        const FF = r2(rng.range(0.7, 0.8, 0.01));
        const P = FF * Voc * Isc;
        return {
          type: 'numeric', q: 'A solar panel has an open-circuit voltage of ' + Voc + ' V, a short-circuit current of ' + Isc + ' A and a fill factor of ' + FF + '. What is its maximum power?',
          answer: P, unit: 'W', tolerance: 0.02, calc: X`${FF}*${Voc}*${Isc}`,
          hint: '$P_{mp} = \\text{FF} \\times V_{oc} \\times I_{sc}$.',
          solution: ['$P_{mp} = \\text{FF} \\times V_{oc} \\times I_{sc} = ' + FF + ' \\times ' + Voc + ' \\times ' + Isc + ' =$ **' + s3(P) + ' W**.', 'The panel never delivers $V_{oc}$ and $I_{sc}$ together: one needs an open circuit, the other a short.'],
        };
      }
      if (kind === 'eff') {
        const Vmp = r2(rng.range(17, 19, 0.1));
        const Imp = r2(rng.range(3, 9, 0.1));
        const P = Vmp * Imp;
        const area = r2(P / (1000 * rng.range(0.14, 0.22, 0.005)));
        const eta = P / (1000 * area);
        return {
          type: 'numeric', q: 'At its maximum power point in full sun (1000 W/m²) a panel gives ' + Imp + ' A at ' + Vmp + ' V. It measures ' + area + ' m². What is its efficiency?',
          answer: eta * 100, unit: '%', tolerance: 0.02,
          calc: [{ expr: X`${Vmp}*${Imp}`, label: '$P_{mp}$', unit: 'W' }, { expr: X`Ans/(1000*${area})*100`, label: 'η' }],
          hint: 'Efficiency = electrical power out / (irradiance × area).',
          solution: ['$P_{mp} = ' + Vmp + ' \\times ' + Imp + ' = ' + s3(P) + '$ W.', 'Sunlight in: $1000 \\times ' + area + ' = ' + s3(1000 * area) + '$ W.', '$\\eta = ' + s3(P) + '/' + s3(1000 * area) + ' =$ **' + s3(eta * 100) + ' %**.'],
        };
      }
      if (kind === 'array') {
        const Vmp = r2(rng.range(17, 19, 0.5));
        const Imp = r2(rng.range(4, 9, 0.5));
        let ser = 1, par = 1;
        while (ser * par === 1) { ser = rng.int(1, 3); par = rng.int(1, 3); }
        const ask = rng.pick(['V', 'I', 'P']);
        const ans = ask === 'V' ? ser * Vmp : ask === 'I' ? par * Imp : ser * par * Vmp * Imp;
        const unit = ask === 'P' ? 'W' : ask === 'I' ? 'A' : 'V';
        const layout = par === 1 ? ser + ' panels in series' : ser === 1 ? par + ' panels in parallel' : par + ' parallel strings, each of ' + ser + ' panels in series';
        const what = ask === 'V' ? 'voltage' : ask === 'I' ? 'current' : 'total power';
        return {
          type: 'numeric', q: 'Identical panels each give ' + Imp + ' A at ' + Vmp + ' V at their maximum power point. They are wired as ' + layout + '. What ' + what + ' does the array deliver at its maximum power point?',
          answer: ans, unit, tolerance: 0.02,
          calc: ask === 'V' ? X`${ser}*${Vmp}` : ask === 'I' ? X`${par}*${Imp}` : X`${ser}*${par}*${Vmp}*${Imp}`,
          hint: 'Series panels add voltage; parallel strings add current.',
          solution: [
            'Voltage: ' + ser + ' in series → $' + ser + ' \\times ' + Vmp + ' = ' + s3(ser * Vmp) + '$ V. Current: ' + par + ' string(s) → $' + par + ' \\times ' + Imp + ' = ' + s3(par * Imp) + '$ A.',
            'So the ' + what + ' is **' + s3(ans) + ' ' + unit + '**' + (ask === 'P' ? ' — simply ' + ser * par + ' times one panel’s power.' : '.'),
          ],
        };
      }
      const cells = rng.pick([36, 60, 72]);
      const Voc25 = r2(cells * rng.range(0.6, 0.63, 0.005));
      const T = rng.pick([-10, 0, 45, 55, 65, 75]);
      const Voc = Voc25 - cells * 0.0022 * (T - 25);
      return {
        type: 'numeric', q: 'A panel of ' + cells + ' silicon cells in series has $V_{oc}$ = ' + Voc25 + ' V at 25 °C. Each cell’s voltage changes by −2.2 mV/°C. What is the panel’s open-circuit voltage at ' + num(T) + ' °C?',
        answer: Voc, unit: 'V', tolerance: 0.02,
        calc: X`${Voc25}-${cells}*2.2e-3*(${T}-25)`,
        hint: 'The panel’s coefficient is the number of cells times −2.2 mV/°C.',
        solution: [
          'Panel coefficient: $' + cells + ' \\times (-2.2\\ \\text{mV/°C}) = ' + s3(-cells * 2.2) + '$ mV/°C.',
          'Change: $' + s3(-cells * 0.0022) + ' \\times (' + T + ' - 25) = ' + s3(-cells * 0.0022 * (T - 25)) + '$ V.',
          '$V_{oc} =$ **' + s3(Voc) + ' V**. ' + (T < 25 ? 'Cold panels give more voltage — the string must be designed so its coldest $V_{oc}$ stays within the inverter’s limit.' : 'Hot panels give less voltage, and so less power.'),
        ],
      };
    },
  });

  /* ================================================================ harmonics */
  EL.exercise({
    id: 'harmonic-amplitude', subcategory: 'ac-circuits', lesson: 'fourier-harmonics',
    title: 'Harmonics of square, triangle, sawtooth and pulse waves',
    description: 'Find the amplitude of a given harmonic (or the DC level) of a standard wave from its Fourier series.',
    difficulty: 2,
    generate(rng, U) {
      const X = EL.calc.expr;
      const wave = rng.pick(['square', 'square', 'triangle', 'sawtooth', 'pulse']);
      const A = rng.pick([1, 2, 2.5, 3, 5, 6, 10, 12, 15]);
      const f0 = rng.pick([50, 100, 250, 500, 1000, 2000, 5000, 10000]);
      const F = (f) => U.fmt(f, 'Hz');
      if (wave === 'square' || wave === 'triangle') {
        const n = rng.pick(wave === 'square' ? [1, 3, 5, 7, 9] : [1, 3, 5, 7]);
        const V = wave === 'square' ? (4 * A) / (n * Math.PI) : (8 * A) / (Math.PI * Math.PI * n * n);
        return {
          type: 'numeric',
          q: 'A ' + F(f0) + ' ' + wave + ' wave swings between +' + A + ' V and −' + A + ' V. What is the peak amplitude of its component at ' + F(n * f0) + '?',
          answer: V, unit: 'V', tolerance: 0.02,
          calc: wave === 'square' ? X`4*${A}/(${n}*pi)` : X`8*${A}/(pi^2*${n}^2)`,
          hint: wave === 'square' ? 'Odd harmonics only, $V_n = 4A/(n\\pi)$.' : 'Odd harmonics only, $V_n = 8A/(\\pi^2 n^2)$.',
          solution: [
            F(n * f0) + ' is ' + (n === 1 ? 'the fundamental' : n + ' × ' + F(f0) + ', the ' + n + (n === 3 ? 'rd' : 'th') + ' harmonic') + '.',
            wave === 'square' ? '$V_' + n + ' = 4A/(n\\pi) = 4 \\times ' + A + '/' + (n === 1 ? '\\pi' : '(' + n + '\\pi)') + ' =$ **' + s3(V) + ' V**.' : '$V_' + n + ' = 8A/(\\pi^2 n^2) = 8 \\times ' + A + '/(\\pi^2 \\times ' + n * n + ') =$ **' + s3(V) + ' V**.',
            wave === 'square' ? 'Square-wave harmonics shrink only as $1/n$ — that is what makes its sharp edges.' : 'Triangle harmonics shrink as $1/n^2$, so the wave is close to a sine.',
          ],
        };
      }
      if (wave === 'sawtooth') {
        const n = rng.int(1, 6);
        const V = (2 * A) / (n * Math.PI);
        return {
          type: 'numeric',
          q: 'A ' + F(f0) + ' sawtooth ramps from −' + A + ' V to +' + A + ' V and drops back. What is the peak amplitude of its component at ' + F(n * f0) + '?',
          answer: V, unit: 'V', tolerance: 0.02, calc: X`2*${A}/(${n}*pi)`,
          hint: 'A sawtooth has every harmonic, $V_n = 2A/(n\\pi)$.',
          solution: [F(n * f0) + ' is harmonic ' + n + '.', '$V_' + n + ' = 2A/(n\\pi) = 2 \\times ' + A + '/(' + n + '\\pi) =$ **' + s3(V) + ' V**.'],
        };
      }
      const D = rng.pick([0.1, 0.2, 0.25, 0.4]);
      if (rng.bool(0.3)) {
        return {
          type: 'numeric', q: 'A pulse train switches between 0 and ' + A + ' V with a duty cycle of ' + Math.round(D * 100) + ' %. What is its DC component?',
          answer: A * D, unit: 'V', tolerance: 0.02, calc: X`${A}*${D}`,
          hint: 'The DC component is the average value.',
          solution: ['The average of a pulse train is its height times the fraction of the time it is high.', '$V_0 = A D = ' + A + ' \\times ' + D + ' =$ **' + s3(A * D) + ' V**.'],
        };
      }
      const ns = [];
      for (let n = 1; n * D < 0.999; n++) ns.push(n);
      const n = rng.pick(ns);
      const ang = Math.round(n * 180 * D * 1000) / 1000;
      const V = (2 * A * Math.sin((ang * Math.PI) / 180)) / (n * Math.PI);
      let missing = 1;
      while (Math.abs(missing * D - Math.round(missing * D)) > 1e-9) missing++;
      return {
        type: 'numeric',
        q: 'A ' + F(f0) + ' pulse train switches between 0 and ' + A + ' V with a duty cycle of ' + Math.round(D * 100) + ' %. What is the peak amplitude of its component at ' + F(n * f0) + '?',
        answer: V, unit: 'V', tolerance: 0.02, calc: X`2*${A}*sin(${ang})/(${n}*pi)`,
        hint: '$V_n = \\dfrac{2A}{n\\pi}\\,|\\sin(n\\pi D)|$; in degrees, $n\\pi D$ is $n \\times 180° \\times D$.',
        solution: [
          F(n * f0) + ' is harmonic ' + n + '. $n\\pi D$ in degrees: $' + n + ' \\times 180° \\times ' + D + ' = ' + ang + '°$.',
          '$V_' + n + ' = 2 \\times ' + A + ' \\times \\sin ' + ang + '°/(' + n + '\\pi) =$ **' + s3(V) + ' V**.',
          'Harmonics where $nD$ is a whole number vanish: here the ' + missing + 'th, ' + 2 * missing + 'th and so on.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'thd-from-harmonics', subcategory: 'ac-circuits', lesson: 'fourier-harmonics',
    title: 'Total harmonic distortion and RMS from harmonics',
    description: 'Combine harmonics as the root of the sum of squares: total harmonic distortion in per cent or dB, and the RMS value of a wave with DC and harmonics.',
    difficulty: 2,
    generate(rng) {
      const X = EL.calc.expr;
      const kind = rng.pick(['thd', 'thd', 'db', 'rms']);
      if (kind === 'rms') {
        const V0 = rng.pick([0.5, 1, 1.5, 2, 3, 5]);
        const V1 = rng.pick([1, 2, 3, 4, 5, 6]);
        const V3 = r2(V1 * rng.range(0.1, 0.4, 0.02));
        const Vr = Math.sqrt(V0 * V0 + V1 * V1 + V3 * V3);
        return {
          type: 'numeric', q: 'A waveform has a DC level of ' + V0 + ' V, a fundamental of ' + V1 + ' V rms and a 3rd harmonic of ' + V3 + ' V rms. What is its total RMS value?',
          answer: Vr, unit: 'V', tolerance: 0.02, calc: X`sqrt(${V0}^2+${V1}^2+${V3}^2)`,
          hint: 'Components at different frequencies add as powers: root of the sum of squares.',
          solution: ['$V_{rms} = \\sqrt{V_0^2 + V_1^2 + V_3^2} = \\sqrt{' + V0 + '^2 + ' + V1 + '^2 + ' + V3 + '^2}$.', '$V_{rms} =$ **' + s3(Vr) + ' V**. A true-RMS meter would read this; an average-responding meter would not.'],
        };
      }
      const V1 = rng.pick([1, 2, 2.5, 5, 10, 20]);
      const ks = rng.pick([[2, 3], [3, 5], [2, 3, 5], [3, 5, 7]]);
      const frac = rng.pick([0.003, 0.01, 0.02, 0.05, 0.1]);
      const hs = ks.map(() => r3(V1 * frac * rng.range(0.3, 1.2, 0.05)));
      const sum = Math.sqrt(hs.reduce((a, h) => a + h * h, 0));
      const thd = sum / V1;
      const list = ks.map((k, i) => (hs[i] < 1 ? s3(hs[i] * 1000) + ' mV' : s3(hs[i]) + ' V') + ' at harmonic ' + k).join(', ');
      const sq = hs.map((h) => h + '^2').join('+');
      if (kind === 'db') {
        return {
          type: 'numeric', q: 'An amplifier’s output has a ' + V1 + ' V rms fundamental and harmonics of ' + list + ' (all rms). What is its THD in decibels?',
          answer: 20 * Math.log10(thd), unit: 'dB', tolerance: 0.02,
          calc: [{ expr: 'sqrt(' + sq + ')', label: 'harmonics combined', unit: 'V' }, { expr: X`20*log(Ans/${V1})`, label: 'THD in dB' }],
          hint: 'THD as a ratio is $\\sqrt{V_2^2 + V_3^2 + \\cdots}/V_1$; in dB take $20\\log$ of it.',
          solution: ['Harmonics combined: $\\sqrt{' + hs.map((h) => h).join('^2 + ') + '^2} = ' + s3(sum) + '$ V.', 'Ratio: $' + s3(sum) + '/' + V1 + ' = ' + s3(thd) + '$ (' + s3(thd * 100) + ' %).', 'In decibels: $20\\log(' + s3(thd) + ') =$ **' + num(s3(20 * Math.log10(thd))) + ' dB**.'],
        };
      }
      return {
        type: 'numeric', q: 'A spectrum analyser shows an amplifier’s output as ' + V1 + ' V rms at the fundamental, with harmonics of ' + list + ' (all rms). What is the total harmonic distortion, in per cent?',
        answer: thd * 100, unit: '%', tolerance: 0.02,
        calc: [{ expr: 'sqrt(' + sq + ')', label: 'harmonics combined', unit: 'V' }, { expr: X`Ans/${V1}*100`, label: 'THD' }],
        hint: '$\\text{THD} = \\sqrt{V_2^2 + V_3^2 + \\cdots}/V_1$.',
        solution: ['Harmonics combined: $\\sqrt{' + hs.map((h) => h).join('^2 + ') + '^2} = ' + s3(sum) + '$ V.', '$\\text{THD} = ' + s3(sum) + '/' + V1 + ' =$ **' + s3(thd * 100) + ' %**.'],
      };
    },
  });

  EL.exercise({
    id: 'rise-time-bandwidth', subcategory: 'ac-circuits', lesson: 'fourier-harmonics',
    title: 'Rise time and bandwidth',
    description: 'Use t_r ≈ 0.35/BW (and t_r = 2.2RC for an RC low-pass) to go between edge speed and bandwidth, including a scope’s own rise time.',
    difficulty: 2,
    generate(rng, U) {
      const X = EL.calc.expr;
      const kind = rng.pick(['tr', 'bw', 'rc', 'scope']);
      const tUnit = (t) => (t < 1e-6 ? ['ns', 1e9] : t < 1e-3 ? ['µs', 1e6] : ['ms', 1e3]);
      if (kind === 'tr') {
        const BW = rng.pick([20e3, 100e3, 1e6, 10e6, 20e6, 50e6, 100e6, 200e6, 350e6]);
        const tr = 0.35 / BW;
        const [u, k] = tUnit(tr);
        return {
          type: 'numeric', q: 'A system has a −3 dB bandwidth of ' + U.fmt(BW, 'Hz') + '. Roughly what is the 10–90 % rise time of its response to a fast step?',
          answer: tr * k, unit: u, tolerance: 0.02, calc: X`0.35/${BW}`,
          hint: '$t_r \\approx 0.35/f_{BW}$.',
          solution: ['$t_r \\approx 0.35/' + U.fmt(BW, 'Hz') + '$ = **' + U.fmt(tr, 's') + '**.'],
        };
      }
      if (kind === 'bw') {
        const tr = rng.pick([0.5, 1, 2, 3.5, 5, 10, 20, 50]) * 1e-9 * rng.pick([1, 1000]);
        const BW = 0.35 / tr;
        const [u, k] = BW >= 1e6 ? ['MHz', 1e-6] : ['kHz', 1e-3];
        return {
          type: 'numeric', q: 'A digital signal has edges that rise from 10 % to 90 % in ' + U.fmt(tr, 's') + '. Up to roughly what frequency does its spectrum carry significant energy?',
          answer: BW * k, unit: u, tolerance: 0.02, calc: X`0.35/${tr}`,
          hint: 'Turn $t_r \\approx 0.35/f_{BW}$ round.',
          solution: ['$f_{BW} \\approx 0.35/t_r = 0.35/' + U.fmt(tr, 's') + '$ = **' + U.fmt(BW, 'Hz') + '**.', 'It is the edge speed, not the repetition rate, that sets the bandwidth a scope or a cable must handle.'],
        };
      }
      if (kind === 'rc') {
        const R = rng.resistor(100, 100000, 'E12');
        const C = rng.pick([100e-12, 220e-12, 470e-12, 1e-9, 2.2e-9, 4.7e-9, 10e-9, 22e-9, 47e-9, 100e-9]);
        const tr = 2.2 * R * C;
        const [u, k] = tUnit(tr);
        return {
          type: 'numeric', q: 'A square wave passes through an RC low-pass filter with R = ' + U.ohm(R) + ' and C = ' + U.fmt(C, 'F') + '. What is the 10–90 % rise time of the output edges (assuming the input edges are much faster)?',
          answer: tr * k, unit: u, tolerance: 0.02, calc: X`2.2*${R}*${C}`,
          hint: 'For one RC stage, $t_r = 2.2RC$ — the same as $0.35/f_c$.',
          solution: ['$t_r = 2.2RC = 2.2 \\times ' + U.ohm(R) + ' \\times ' + U.fmt(C, 'F') + '$ = **' + U.fmt(tr, 's') + '**.', 'Check: $f_c = 1/(2\\pi RC) = ' + U.fmt(1 / (TAU * R * C), 'Hz') + '$, and $0.35/f_c$ gives the same rise time.'],
        };
      }
      const BWs = rng.pick([50e6, 100e6, 200e6, 500e6]);
      const trs = 0.35 / BWs;
      const trx = rng.pick([1, 2, 3, 5, 8, 10]) * 1e-9;
      const tr = Math.sqrt(trs * trs + trx * trx);
      return {
        type: 'numeric', q: 'A signal with 10–90 % edges of ' + U.fmt(trx, 's') + ' is viewed on a ' + U.fmt(BWs, 'Hz') + ' oscilloscope. Roughly what rise time will the scope display?',
        answer: tr * 1e9, unit: 'ns', tolerance: 0.03,
        calc: [{ expr: X`0.35/${BWs}`, label: 'scope rise time', unit: 's' }, { expr: X`sqrt(Ans^2+${trx}^2)`, label: 'displayed' }],
        hint: 'Rise times in a chain combine as the root of the sum of the squares; the scope’s own is $0.35/f_{BW}$.',
        solution: ['Scope rise time: $0.35/' + U.fmt(BWs, 'Hz') + ' = ' + U.fmt(trs, 's') + '$.', 'Displayed: $\\sqrt{' + s3(trs * 1e9) + '^2 + ' + s3(trx * 1e9) + '^2}$ ns = **' + s3(tr * 1e9) + ' ns**, ' + s3((tr / trx - 1) * 100) + ' % slower than the real edge.'],
      };
    },
  });

  /* ================================================================ audio */
  EL.exercise({
    id: 'spl-distance-power', subcategory: 'amplifiers', lesson: 'audio-electronics',
    title: 'Sound levels, distance and amplifier power',
    description: 'Sound pressure level from pressure, the inverse-square law, and loudspeaker sensitivity: the level at a listener or the power needed.',
    difficulty: 2,
    generate(rng) {
      const X = EL.calc.expr;
      const kind = rng.pick(['pressure', 'distance', 'speaker', 'power']);
      if (kind === 'pressure') {
        const p = rng.pick([0.002, 0.005, 0.02, 0.05, 0.1, 0.2, 0.5, 2, 5, 10]);
        const L = 20 * Math.log10(p / 20e-6);
        return {
          type: 'numeric', q: 'A sound has an RMS pressure of ' + p + ' Pa. What is its sound pressure level?',
          answer: L, unit: 'dB', tolerance: 0.01, calc: X`20*log(${p}/20e-6)`,
          hint: '$L_p = 20\\log(p/20\\ \\mu\\text{Pa})$.',
          solution: ['$L_p = 20\\log(' + p + '/20 \\times 10^{-6}) = 20\\log(' + s4(p / 20e-6) + ')$.', '$L_p =$ **' + L.toFixed(1) + ' dB SPL**.'],
        };
      }
      if (kind === 'distance') {
        const L1 = rng.int(70, 110);
        const r1 = rng.pick([1, 2, 3, 5]);
        const r2v = r1 * rng.pick([2, 3, 4, 5, 8, 10]);
        const L2 = L1 - 20 * Math.log10(r2v / r1);
        return {
          type: 'numeric', q: 'A source gives ' + L1 + ' dB SPL at ' + r1 + ' m. In free field (no reflections), what level is there at ' + r2v + ' m?',
          answer: L2, unit: 'dB', tolerance: 0.01, calc: X`${L1}-20*log(${r2v}/${r1})`,
          hint: 'Pressure falls as $1/r$: $L_2 = L_1 - 20\\log(r_2/r_1)$.',
          solution: ['$L_2 = ' + L1 + ' - 20\\log(' + r2v + '/' + r1 + ') = ' + L1 + ' - ' + (20 * Math.log10(r2v / r1)).toFixed(2) + '$.', '$L_2 =$ **' + L2.toFixed(1) + ' dB SPL** (6 dB less for each doubling of distance).'],
        };
      }
      const S = rng.int(84, 94);
      const r = rng.pick([1, 2, 3, 4, 5, 8, 10]);
      if (kind === 'speaker') {
        const P = rng.pick([1, 2, 5, 10, 20, 25, 50, 100]);
        const L = S + 10 * Math.log10(P) - 20 * Math.log10(r);
        return {
          type: 'numeric', q: 'A loudspeaker has a sensitivity of ' + S + ' dB SPL (1 W, 1 m). It is driven with ' + P + ' W. What level reaches a listener ' + r + ' m away, in free field?',
          answer: L, unit: 'dB', tolerance: 0.01, calc: X`${S}+10*log(${P})-20*log(${r})`,
          hint: '$L_p = S + 10\\log P - 20\\log r$.',
          solution: ['$L_p = ' + S + ' + 10\\log ' + P + ' - 20\\log ' + r + ' = ' + S + ' + ' + (10 * Math.log10(P)).toFixed(2) + ' - ' + (20 * Math.log10(r)).toFixed(2) + '$.', '$L_p =$ **' + L.toFixed(1) + ' dB SPL**.'],
        };
      }
      const L = draw(rng, () => rng.int(85, 105), (v) => v - S + 20 * Math.log10(r) > -3 && v - S + 20 * Math.log10(r) < 25);
      const P = Math.pow(10, (L - S + 20 * Math.log10(r)) / 10);
      return {
        type: 'numeric', q: 'A loudspeaker has a sensitivity of ' + S + ' dB SPL (1 W, 1 m). What amplifier power gives ' + L + ' dB SPL at ' + r + ' m, in free field?',
        answer: P, unit: 'W', tolerance: 0.02,
        calc: [{ expr: X`${L}-${S}+20*log(${r})`, label: 'dB above 1 W', eng: false }, { expr: '10^(Ans/10)', label: 'power' }],
        hint: 'Find how many dB above the 1 W, 1 m level you need, then $P = 10^{\\text{dB}/10}$ W.',
        solution: ['Needed above the 1 W, 1 m level: $' + L + ' - ' + S + ' + 20\\log ' + r + ' = ' + s3(L - S + 20 * Math.log10(r)) + '$ dB.', '$P = 10^{' + s3(L - S + 20 * Math.log10(r)) + '/10} =$ **' + s3(P) + ' W**.'],
      };
    },
  });

  EL.exercise({
    id: 'crossover-values', subcategory: 'amplifiers', lesson: 'audio-electronics',
    title: 'First-order crossover parts',
    description: 'Choose the woofer’s series inductor or the tweeter’s series capacitor for a crossover frequency, or find the crossover frequency from a part.',
    difficulty: 2,
    generate(rng, U) {
      const X = EL.calc.expr;
      const R = rng.pick([4, 8, 8, 6]);
      const fc = rng.pick([800, 1000, 1200, 1500, 2000, 2500, 3000, 3500, 4000, 5000]);
      const kind = rng.pick(['L', 'C', 'fcC']);
      if (kind === 'L') {
        const L = R / (TAU * fc);
        return {
          type: 'numeric', q: 'A first-order crossover is to roll off ' + an(R) + ' Ω woofer above ' + U.fmt(fc, 'Hz') + '. What series inductance is needed?',
          answer: L * 1000, unit: 'mH', tolerance: 0.02, calc: X`${R}/(2*pi*${fc})`,
          hint: 'At $f_c$ the inductor’s reactance equals the driver’s resistance: $L = R/(2\\pi f_c)$.',
          solution: ['$L = R/(2\\pi f_c) = ' + R + '/(2\\pi \\times ' + fc + ')$.', '$L =$ **' + s3(L * 1000) + ' mH**. Use an air-cored coil with low resistance so it does not waste the woofer’s power.'],
        };
      }
      if (kind === 'C') {
        const C = 1 / (TAU * fc * R);
        return {
          type: 'numeric', q: 'A first-order crossover feeds ' + an(R) + ' Ω tweeter above ' + U.fmt(fc, 'Hz') + '. What series capacitance is needed?',
          answer: C * 1e6, unit: 'µF', tolerance: 0.02, calc: X`1/(2*pi*${fc}*${R})`,
          hint: 'At $f_c$ the capacitor’s reactance equals the driver’s resistance: $C = 1/(2\\pi f_c R)$.',
          solution: ['$C = 1/(2\\pi f_c R) = 1/(2\\pi \\times ' + fc + ' \\times ' + R + ')$.', '$C =$ **' + s3(C * 1e6) + ' µF** — a non-polarised part, since the audio swings both ways.'],
        };
      }
      const Cs = rng.pick([2.2, 3.3, 4.7, 6.8, 8.2, 10, 15]) * 1e-6;
      const f = 1 / (TAU * Cs * R);
      return {
        type: 'numeric', q: 'A ' + U.fmt(Cs, 'F') + ' capacitor is in series with ' + an(R) + ' Ω tweeter. At what frequency is the tweeter 3 dB down?',
        answer: f, unit: 'Hz', tolerance: 0.02, calc: X`1/(2*pi*${Cs}*${R})`,
        hint: 'The −3 dB point is where $X_C = R$.',
        solution: ['$f_c = 1/(2\\pi C R) = 1/(2\\pi \\times ' + U.fmt(Cs, 'F') + ' \\times ' + R + ')$.', '$f_c =$ **' + U.fmt(f, 'Hz') + '**. Below this the tweeter’s power falls by 6 dB per octave.'],
      };
    },
  });

  EL.exercise({
    id: 'mic-output-level', subcategory: 'amplifiers', lesson: 'audio-electronics',
    title: 'Microphone sensitivity and preamplifier gain',
    description: 'Convert a microphone’s sensitivity between dBV and mV/Pa, find its output for a sound level, and the gain needed to reach line level.',
    difficulty: 2,
    generate(rng) {
      const X = EL.calc.expr;
      const kind = rng.pick(['out', 'out', 'dbv', 'gain']);
      if (kind === 'dbv') {
        const S = rng.pick([1.5, 2, 2.5, 4, 6, 8, 10, 12.6, 15, 20]);
        const dB = 20 * Math.log10(S / 1000);
        return {
          type: 'numeric', q: 'A microphone’s sensitivity is ' + S + ' mV/Pa. What is it in dBV (dB relative to 1 V/Pa)?',
          answer: dB, unit: 'dB', tolerance: 0.01, calc: X`20*log(${S}e-3)`,
          hint: '$S_{dBV} = 20\\log(S/1\\ \\text{V/Pa})$, with S in volts per pascal.',
          solution: ['$S = ' + S + '$ mV/Pa $= ' + S / 1000 + '$ V/Pa.', '$20\\log(' + S / 1000 + ') =$ **' + num(s3(dB)) + ' dBV**.'],
        };
      }
      const dBV = -rng.int(36, 56);
      const L = kind === 'gain' ? rng.pick([70, 74, 80, 85, 94]) : rng.pick([60, 65, 70, 74, 80, 85, 94, 100]);
      const S = Math.pow(10, dBV / 20);
      const p = 20e-6 * Math.pow(10, L / 20);
      const v = S * p;
      if (kind === 'out') {
        return {
          type: 'numeric', q: 'A microphone rated ' + num(dBV) + ' dBV/Pa picks up a sound of ' + L + ' dB SPL. What RMS voltage does it produce?',
          answer: v * 1000, unit: 'mV', tolerance: 0.02,
          calc: [{ expr: X`10^(${dBV}/20)`, label: 'sensitivity, V/Pa', eng: false }, { expr: X`Ans*20e-6*10^(${L}/20)`, label: 'output' }],
          hint: 'Sensitivity in V/Pa is $10^{S_{dBV}/20}$; the pressure is $20\\ \\mu\\text{Pa} \\times 10^{L/20}$.',
          solution: [
            'Sensitivity: $10^{' + dBV + '/20} = ' + s3(S * 1000) + '$ mV/Pa.',
            'Pressure: $20\\ \\mu\\text{Pa} \\times 10^{' + L + '/20} = ' + s3(p) + '$ Pa.',
            'Output: $' + s3(S * 1000) + ' \\times ' + s3(p) + ' =$ **' + s3(v * 1000) + ' mV** rms.',
          ],
        };
      }
      const line = rng.pick([[0.316, 'a consumer line level of 0.316 V rms'], [1.228, 'a professional line level of 1.23 V rms']]);
      const G = 20 * Math.log10(line[0] / v);
      return {
        type: 'numeric', q: 'A microphone rated ' + num(dBV) + ' dBV/Pa picks up speech at ' + L + ' dB SPL. How much gain, in dB, must the preamplifier give to bring it to ' + line[1] + '?',
        answer: G, unit: 'dB', tolerance: 0.01,
        calc: [{ expr: X`10^(${dBV}/20)*20e-6*10^(${L}/20)`, label: 'microphone output', unit: 'V' }, { expr: X`20*log(${line[0]}/Ans)`, label: 'gain' }],
        hint: 'Find the microphone’s output voltage first, then $20\\log(V_{line}/V_{mic})$.',
        solution: [
          'Microphone output: $10^{' + dBV + '/20} \\times 20\\ \\mu\\text{Pa} \\times 10^{' + L + '/20} = ' + s3(v * 1000) + '$ mV.',
          'Gain: $20\\log(' + line[0] + '/' + s3(v) + ') =$ **' + s3(G) + ' dB** (×' + s3(line[0] / v) + ')' + (G > 46 ? ' — split over two stages to keep the bandwidth.' : '.'),
        ],
      };
    },
  });

  /* ================================================================ sensors */
  EL.exercise({
    id: 'ultrasonic-distance', subcategory: 'conversion', lesson: 'more-sensors',
    title: 'Ultrasonic ranging and the speed of sound',
    description: 'Distance from an echo time, echo time from a distance, the speed of sound at a temperature, and the error from assuming 343 m/s.',
    difficulty: 1,
    generate(rng, U) {
      const X = EL.calc.expr;
      const kind = rng.pick(['d', 'd', 't', 'c', 'err']);
      const T = rng.pick([-10, -5, 0, 5, 10, 15, 20, 25, 30, 35, 40]);
      const c = 331.3 + 0.606 * T;
      if (kind === 'c') {
        return {
          type: 'numeric', q: 'What is the speed of sound in air at ' + num(T) + ' °C?',
          answer: c, unit: 'm/s', tolerance: 0.005, calc: X`331.3+0.606*${T}`,
          hint: '$c \\approx 331.3 + 0.606\\,T$ m/s, with T in °C.',
          solution: ['$c = 331.3 + 0.606 \\times ' + T + ' =$ **' + s4(c) + ' m/s**.'],
        };
      }
      if (kind === 't') {
        const d = r2(rng.range(0.1, 4, 0.05));
        const t = (2 * d) / c;
        return {
          type: 'numeric', q: 'An ultrasonic ranger faces a wall ' + d + ' m away. The air is at ' + num(T) + ' °C. How long after the burst does the echo return?',
          answer: t * 1000, unit: 'ms', tolerance: 0.02,
          calc: [{ expr: X`331.3+0.606*${T}`, label: 'c', eng: false }, { expr: X`2*${d}/Ans`, label: 't' }],
          hint: 'The sound travels there and back: $t = 2d/c$.',
          solution: ['$c = 331.3 + 0.606 \\times ' + T + ' = ' + s4(c) + '$ m/s.', '$t = 2d/c = 2 \\times ' + d + '/' + s4(c) + ' =$ **' + U.fmt(t, 's') + '**.'],
        };
      }
      const tMs = r2(rng.range(1, 23, 0.05));
      const t = tMs / 1000;
      if (kind === 'd') {
        const d = (c * t) / 2;
        return {
          type: 'numeric', q: 'An ultrasonic module returns an echo pulse ' + tMs + ' ms wide. The air is at ' + num(T) + ' °C. How far away is the target?',
          answer: d, unit: 'm', tolerance: 0.02,
          calc: X`(331.3+0.606*${T})*${tMs}e-3/2`,
          hint: 'Find c for the temperature, then $d = ct/2$.',
          solution: ['$c = 331.3 + 0.606 \\times ' + T + ' = ' + s4(c) + '$ m/s.', '$d = ct/2 = ' + s4(c) + ' \\times ' + tMs + ' \\times 10^{-3}/2 =$ **' + s3(d) + ' m**.'],
        };
      }
      const Tc = rng.pick([-20, -10, 0, 35, 40]);
      const cc = 331.3 + 0.606 * Tc;
      const d = r2(rng.range(0.5, 4, 0.1));
      const tt = (2 * d) / cc;
      const dm = (343 * tt) / 2;
      return {
        type: 'numeric', q: 'A ranger’s program assumes sound travels at 343 m/s. The air is actually at ' + num(Tc) + ' °C and the target is ' + d + ' m away. What distance does the ranger report?',
        answer: dm, unit: 'm', tolerance: 0.01,
        calc: [{ expr: X`2*${d}/(331.3+0.606*${Tc})`, label: 'true echo time', unit: 's' }, { expr: '343*Ans/2', label: 'reported distance' }],
        hint: 'Find the real echo time at the true speed of sound, then turn it back into a distance with 343 m/s.',
        solution: [
          'True speed: $c = 331.3 + 0.606 \\times ' + Tc + ' = ' + s4(cc) + '$ m/s, so the echo takes $2 \\times ' + d + '/' + s4(cc) + ' = ' + U.fmt(tt, 's') + '$.',
          'Reported: $343 \\times ' + U.fmt(tt, 's') + '/2 =$ **' + s4(dm) + ' m**, ' + (dm > d ? 'long' : 'short') + ' by ' + s3(Math.abs(dm - d) * 100) + ' cm (' + s3(Math.abs(dm / d - 1) * 100) + ' %).',
        ],
      };
    },
  });

  EL.exercise({
    id: 'accelerometer-tilt', subcategory: 'conversion', lesson: 'more-sensors',
    title: 'Tilt from an accelerometer',
    description: 'Turn an accelerometer’s analogue voltage or digital count into acceleration and tilt, using arcsin of one axis or arctan of two.',
    difficulty: 2,
    generate(rng, U) {
      const X = EL.calc.expr;
      const kind = rng.pick(['analog', 'digital', 'two', 'volts']);
      const th = rng.int(5, 70);
      const sinT = Math.sin((th * Math.PI) / 180);
      if (kind === 'analog' || kind === 'volts') {
        const [V0, sens] = rng.pick([[1.65, 0.33], [1.65, 0.3], [1.5, 0.3], [2.5, 0.4], [1.65, 0.8]]);
        const V = r3(V0 + sens * sinT);
        const a = (V - V0) / sens;
        if (kind === 'volts') {
          const Vt = V0 + sens * sinT;
          return {
            type: 'numeric', q: 'An analogue accelerometer gives ' + V0 + ' V at 0 g and ' + sens * 1000 + ' mV/g. Its x axis is level when the board is level. What does the x output read, at rest, with the board tilted by ' + th + '° about the y axis (x end up)?',
            answer: Vt, unit: 'V', tolerance: 0.005, calc: X`${V0}+${sens}*sin(${th})`,
            hint: 'At rest the x axis sees $g\\sin\\theta$.',
            solution: ['$a_x = \\sin ' + th + '° = ' + s3(sinT) + '$ g.', '$V = ' + V0 + ' + ' + sens + ' \\times ' + s3(sinT) + ' =$ **' + s4(Vt) + ' V**.'],
          };
        }
        return {
          type: 'numeric', q: 'An analogue accelerometer gives ' + V0 + ' V at 0 g and ' + sens * 1000 + ' mV/g. Lying still, its x output reads ' + V + ' V. By what angle is the x axis tilted from level?',
          answer: deg(Math.asin(a)), unit: '°', tolerance: 0.02,
          calc: [{ expr: X`(${V}-${V0})/${sens}`, label: '$a_x$ in g', eng: false }, { expr: 'asin(Ans)', label: 'tilt' }],
          hint: 'Find $a_x$ in g, then $\\theta = \\arcsin(a_x/g)$.',
          solution: ['$a_x = (' + V + ' - ' + V0 + ')/' + sens + ' = ' + s3(a) + '$ g.', '$\\theta = \\arcsin ' + s3(a) + ' =$ **' + s3(deg(Math.asin(a))) + '°**.'],
        };
      }
      if (kind === 'digital') {
        const [cpg, range] = rng.pick([[16384, '±2 g'], [8192, '±4 g'], [4096, '±8 g'], [1024, '±2 g, 12-bit'], [256, '±2 g, 10-bit']]);
        const n = Math.round(cpg * sinT);
        const a = n / cpg;
        return {
          type: 'numeric', q: 'A digital accelerometer set to ' + range + ' gives ' + cpg + ' counts per g. Lying still, its x axis reads ' + n + '. What is the tilt of the x axis from level?',
          answer: deg(Math.asin(a)), unit: '°', tolerance: 0.02,
          calc: [{ expr: X`${n}/${cpg}`, label: '$a_x$ in g', eng: false }, { expr: 'asin(Ans)', label: 'tilt' }],
          hint: 'Counts ÷ counts per g gives $a_x$ in g; then take arcsin.',
          solution: ['$a_x = ' + n + '/' + cpg + ' = ' + s4(a) + '$ g.', '$\\theta = \\arcsin ' + s4(a) + ' =$ **' + s3(deg(Math.asin(a))) + '°**.'],
        };
      }
      const ax = r3(sinT * rng.range(0.97, 1.03, 0.01));
      const az = r3(Math.cos((th * Math.PI) / 180) * rng.range(0.97, 1.03, 0.01));
      const t2 = deg(Math.atan(ax / az));
      return {
        type: 'numeric', q: 'A board at rest has an accelerometer reading $a_x$ = ' + ax + ' g and $a_z$ = ' + az + ' g (its sensitivity is slightly off, so they do not quite make 1 g). Using both axes, what is the tilt?',
        answer: t2, unit: '°', tolerance: 0.02, calc: X`atan(${ax}/${az})`,
        hint: '$\\theta = \\arctan(a_x/a_z)$; a common gain error cancels in the ratio.',
        solution: ['$\\theta = \\arctan(' + ax + '/' + az + ') =$ **' + s3(t2) + '°**.', 'The magnitude $\\sqrt{a_x^2 + a_z^2} = ' + s4(Math.hypot(ax, az)) + '$ g is not exactly 1, but the ratio is unaffected by a gain error common to both axes.'],
      };
    },
  });

  EL.exercise({
    id: 'two-point-calibration', subcategory: 'conversion', lesson: 'more-sensors',
    title: 'Two-point calibration',
    description: 'Correct a sensor’s offset and gain from its readings at two reference points, then convert a raw reading to the true value.',
    difficulty: 2,
    generate(rng) {
      const X = EL.calc.expr;
      const kind = rng.pick(['temp', 'mass', 'adc']);
      let x1, x2, r1, r2v, r, unit, what, refs;
      const p = draw(rng, () => {
        if (kind === 'temp') {
          x1 = 0; x2 = 100;
          r1 = r2(rng.range(-2.5, 2.5, 0.1)); r2v = r2(100 + rng.range(-4, 4, 0.1));
          r = r2(rng.range(10, 90, 0.1));
          unit = '°C'; what = 'A thermometer'; refs = ['in melting ice (0 °C)', 'in boiling water (taken as 100 °C)'];
        } else if (kind === 'mass') {
          x1 = 0; x2 = rng.pick([500, 1000, 2000]);
          r1 = rng.int(-15, 15); r2v = Math.round(x2 * rng.range(0.95, 1.05, 0.005)) + r1;
          r = Math.round(x2 * rng.range(0.15, 0.95, 0.01));
          unit = 'g'; what = 'A home-made scale'; refs = ['with its pan empty (0 g)', 'with a ' + x2 + ' g test weight'];
        } else {
          x1 = rng.pick([0, 10, 20]); x2 = rng.pick([80, 90, 100]);
          r1 = rng.int(150, 900); r2v = r1 + rng.int(2400, 3100);
          r = rng.int(r1 + 200, r2v - 200);
          unit = '%'; what = 'A humidity sensor read by a 12-bit ADC'; refs = ['in a salt-solution reference of ' + x1 + ' % RH', 'in one of ' + x2 + ' % RH'];
        }
        return { x1, x2, r1, r2v, r, unit, what, refs };
      }, (q) => Math.abs((q.r2v - q.r1) / (q.x2 - q.x1) - 1) > 0.008 || kind === 'adc');
      const x = p.x1 + ((p.x2 - p.x1) * (p.r - p.r1)) / (p.r2v - p.r1);
      const num = (v) => (v < 0 ? '−' + Math.abs(v) : String(v));
      const minus = (v) => (v < 0 ? ' + ' + Math.abs(v) : ' - ' + v);
      const shown = (v) => (kind === 'adc' ? v + ' counts' : num(v) + ' ' + p.unit);
      return {
        type: 'numeric',
        q: p.what + ' reads ' + shown(p.r1) + ' ' + p.refs[0] + ' and ' + shown(p.r2v) + ' ' + p.refs[1] + '. Assuming it is linear, what is the true value when it reads ' + shown(p.r) + '?',
        answer: x, unit: kind === 'adc' ? '%' : p.unit, tolerance: 0.01,
        calc: X`${p.x1}+(${p.x2}-${p.x1})*(${p.r}-${p.r1})/(${p.r2v}-${p.r1})`,
        hint: '$x = x_1 + (x_2 - x_1)(r - r_1)/(r_2 - r_1)$.',
        solution: [
          'Span of the references: $' + (p.x2 - p.x1) + '$; span of the readings: $' + s4(p.r2v - p.r1) + '$.',
          '$x = ' + p.x1 + ' + ' + (p.x2 - p.x1) + ' \\times (' + p.r + minus(p.r1) + ')/' + s4(p.r2v - p.r1) + ' =$ **' + s4(x) + (kind === 'adc' ? ' % RH' : ' ' + p.unit) + '**.',
          kind === 'adc' ? 'The ADC counts are just the raw reading; the two references turn them into % RH.' : 'The raw reading was ' + s3(Math.abs(p.r - x)) + ' ' + p.unit + ' ' + (p.r > x ? 'high' : 'low') + '.',
        ],
      };
    },
  });
})();
