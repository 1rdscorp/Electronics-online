/* Practice generators for data conversion and measurement (content/analog/conversion). */
(function () {
  'use strict';
  const EL = window.EL;
  const bin = (v, n) => v.toString(2).padStart(n, '0');
  const grp = (s) => (s.length === 8 ? s.slice(0, 4) + ' ' + s.slice(4) : s);
  const r3 = (v) => Number(v.toPrecision(4));
  const minus = (s) => String(s).replace('-', '−');

  /* ------------------------------------------------------------ DACs */
  EL.exercise({
    id: 'dac-code-output', subcategory: 'conversion', lesson: 'dac',
    title: 'DAC step size and output',
    description: 'Find the LSB of an n-bit DAC, its output for a code, or the code for an output.',
    difficulty: 1,
    generate(rng, { fmt }) {
      const n = rng.pick([4, 6, 8, 10, 12]);
      const vref = rng.pick([2.5, 3.3, 4.096, 5, 10]);
      const N = Math.pow(2, n);
      const lsb = vref / N;
      const kind = rng.pick(['out', 'out', 'lsb', 'code']);
      const code = rng.int(1, N - 1);
      const codeTxt = n <= 8 ? '`' + grp(bin(code, n)) + '`' : String(code);
      if (kind === 'lsb') {
        return {
          type: 'numeric',
          q: 'An ideal ' + n + '-bit DAC has a ' + vref + ' V reference. What is one LSB (the step size)?',
          answer: lsb, unit: 'V', tolerance: 0.01, calc: EL.calc.expr`${vref}/2^${n}`,
          hint: 'Divide the reference by the number of codes, $2^n$.',
          solution: ['$\\text{LSB} = V_{ref}/2^n = ' + vref + ' / ' + N + '$', '= **' + fmt(lsb, 'V') + '**'],
        };
      }
      if (kind === 'code') {
        return {
          type: 'numeric',
          q: 'An ideal ' + n + '-bit DAC with a ' + vref + ' V reference outputs ' + fmt(code * lsb, 'V', { digits: 5 }) + '. Which code (in decimal) is applied?',
          answer: code, unit: '', tolerance: 0,
          calc: { expr: EL.calc.expr`${Number((code * lsb).toPrecision(5))}/(${vref}/2^${n})`, round: 'nearest', label: 'Code = output ÷ LSB' },
          hint: 'Find the step size, then divide the output by it.',
          solution: ['LSB = ' + vref + ' / ' + N + ' = ' + fmt(lsb, 'V', { digits: 4 }) + '.', 'Code = ' + fmt(code * lsb, 'V', { digits: 5 }) + ' / ' + fmt(lsb, 'V', { digits: 4 }) + ' = **' + code + '**.'],
        };
      }
      return {
        type: 'numeric',
        q: 'An ideal ' + n + '-bit DAC has a ' + vref + ' V reference. What is its output for the code ' + codeTxt + (n <= 8 ? '' : ' (decimal)') + '?',
        answer: code * lsb, unit: 'V', tolerance: 0.01,
        calc: [{ expr: EL.calc.expr`${vref}/2^${n}`, label: 'LSB' }, { expr: EL.calc.expr`${code}*Ans`, label: 'Output = code × LSB' }],
        hint: 'Output = code × LSB, with LSB = $V_{ref}/2^n$.',
        solution: [(n <= 8 ? 'Code in decimal: ' + codeTxt + ' = ' + code + '. ' : '') + 'LSB = ' + vref + ' / ' + N + ' = ' + fmt(lsb, 'V', { digits: 4 }) + '.', '$V_{out}$ = ' + code + ' × ' + fmt(lsb, 'V', { digits: 4 }) + ' = **' + fmt(code * lsb, 'V', { digits: 4 }) + '**'],
      };
    },
  });

  EL.exercise({
    id: 'r2r-dac-output', subcategory: 'conversion', lesson: 'dac',
    title: 'R-2R ladder DAC',
    description: 'Work out the reference current, the output current or the output voltage of a current-steering R-2R DAC.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const n = rng.pick([4, 4, 6, 8]);
      const N = Math.pow(2, n);
      const vref = rng.pick([2.5, 5, 10]);
      const R = rng.pick([5000, 10000, 20000]);
      const Rf = rng.pick([R / 2, R, R, 2 * R]);
      const code = rng.int(1, N - 1);
      const iref = vref / R, iout = (iref * code) / N, vout = -iout * Rf;
      const askI = rng.bool(0.35);
      const setup = 'A current-steering ' + n + '-bit R-2R DAC has $V_{ref}$ = ' + vref + ' V, R = ' + ohm(R) + ' (legs 2R) and an inverting op-amp with $R_f$ = ' + ohm(Rf) + '. The code is `' + grp(bin(code, n)) + '`.';
      const steps = [
        '$I_{ref} = V_{ref}/R$ = ' + vref + ' V / ' + ohm(R) + ' = ' + fmt(iref, 'A') + '.',
        'Code = ' + code + ', so $I_{out} = I_{ref} \\times ' + code + '/' + N + '$ = ' + fmt(iout, 'A', { digits: 4 }) + '.',
      ];
      const calc = [{ expr: EL.calc.expr`${vref}/${R}`, label: 'Iref = Vref/R', eng: askI ? undefined : false }, { expr: EL.calc.expr`Ans*${code}/2^${n}`, label: 'Iout = Iref × code/2ⁿ', eng: askI ? undefined : false }];
      if (askI) return { type: 'numeric', q: setup + ' What current reaches the op-amp, $I_{out}$?', answer: iout, unit: 'A', tolerance: 0.02, calc, hint: 'The ladder draws $V_{ref}/R$; each bit passes on its binary fraction of it.', solution: steps.concat(['**' + fmt(iout, 'A', { digits: 4 }) + '**']) };
      return {
        type: 'numeric',
        q: setup + ' What is the output voltage (include its sign)?',
        answer: vout, unit: 'V', tolerance: 0.02,
        calc: calc.concat([{ expr: EL.calc.expr`-Ans*${Rf}`, label: 'Vout = −Iout Rf' }]),
        hint: 'Find $I_{out}$, then $V_{out} = -I_{out} R_f$ — the amplifier inverts.',
        solution: steps.concat(['$V_{out} = -I_{out} R_f$ = −' + fmt(iout, 'A', { digits: 4 }) + ' × ' + ohm(Rf) + ' = **' + minus(fmt(vout, 'V', { digits: 4 })) + '**']),
      };
    },
  });

  EL.exercise({
    id: 'pwm-dac-duty', subcategory: 'conversion', lesson: 'dac',
    title: 'PWM as a DAC',
    description: 'Relate duty cycle, high level and filtered average; or find the resolution of a PWM counter.',
    difficulty: 1,
    generate(rng, { fmt }) {
      const vh = rng.pick([3.3, 5, 12]);
      const kind = rng.pick(['avg', 'duty', 'bits']);
      if (kind === 'bits') {
        const bits = rng.pick([6, 8, 10]);
        const fpwm = rng.pick([1000, 2000, 5000, 10000, 20000]);
        const fclk = fpwm * Math.pow(2, bits);
        return {
          type: 'numeric',
          q: 'A microcontroller makes PWM by counting clock ticks: each period is one full count of the counter. To get a PWM frequency of ' + fmt(fpwm, 'Hz') + ' with ' + bits + '-bit resolution (' + Math.pow(2, bits) + ' steps), what counter clock frequency is needed?',
          answer: fclk, unit: 'Hz', tolerance: 0.01, calc: EL.calc.expr`2^${bits}*${fpwm}`,
          hint: 'Each period must contain $2^n$ ticks.',
          solution: ['$f_{clk} = 2^n \\times f_{PWM}$ = ' + Math.pow(2, bits) + ' × ' + fmt(fpwm, 'Hz') + ' = **' + fmt(fclk, 'Hz') + '**'],
        };
      }
      const D = rng.int(1, 19) * 5;
      const vavg = (vh * D) / 100;
      if (kind === 'avg') {
        return {
          type: 'numeric',
          q: 'A PWM signal switches between 0 and ' + vh + ' V with a duty cycle of ' + D + ' %. What is its average after a low-pass filter?',
          answer: vavg, unit: 'V', tolerance: 0.01, calc: EL.calc.expr`${D / 100}*${vh}`,
          hint: '$V_{avg} = D \\cdot V_H$.',
          solution: ['$V_{avg} = D \\cdot V_H$ = ' + D / 100 + ' × ' + vh + ' V = **' + fmt(vavg, 'V', { digits: 4 }) + '**'],
        };
      }
      return {
        type: 'numeric',
        q: 'A PWM output switches between 0 and ' + vh + ' V. What duty cycle gives a filtered output of ' + r3(vavg) + ' V?',
        answer: D, unit: '%', tolerance: 0.01, calc: EL.calc.expr`${r3(vavg)}/${vh}*100`,
        hint: '$D = V_{avg}/V_H$.',
        solution: ['$D = V_{avg}/V_H$ = ' + r3(vavg) + ' / ' + vh + ' = ' + D / 100 + ' = **' + D + ' %**'],
      };
    },
  });

  /* ------------------------------------------------------------ ADCs */
  EL.exercise({
    id: 'alias-frequency', subcategory: 'conversion', lesson: 'adc',
    title: 'Where does the alias land?',
    description: 'Given a sampling rate and an input frequency, find the frequency that appears in the samples.',
    difficulty: 2,
    generate(rng, { fmt }) {
      const fs = rng.pick([1000, 2000, 8000, 10000, 20000, 48000]);
      let fin, fa, k;
      for (let guard = 0; guard < 50; guard++) {
        fin = rng.bool(0.15) ? Math.round((fs * rng.int(10, 45)) / 100) : Math.round((fs * rng.int(55, 240)) / 100);
        k = Math.round(fin / fs);
        fa = Math.abs(fin - k * fs);
        if (fa > 0.04 * fs && Math.abs(fa - fs / 2) > 0.02 * fs) break;
      }
      const below = fin < fs / 2;
      return {
        type: 'numeric',
        q: 'A ' + fmt(fin, 'Hz', { digits: 4 }) + ' sine is sampled at ' + fmt(fs, 'Hz') + ' with no anti-aliasing filter. What frequency do the samples show?',
        answer: fa, unit: 'Hz', tolerance: 0.01,
        calc: [
          { expr: EL.calc.expr`${k}*${fs}`, label: below ? 'Nearest multiple of fs (none: below fs/2)' : 'Nearest multiple of fs' },
          { expr: fin >= k * fs ? EL.calc.expr`${fin}-Ans` : EL.calc.expr`Ans-${fin}`, label: 'Alias = difference' },
        ],
        hint: 'Compare with $f_s/2$. Above it, subtract the nearest whole multiple of $f_s$ and take the size.',
        solution: below
          ? ['$f_s/2$ = ' + fmt(fs / 2, 'Hz') + '. The input is below it, so it is sampled correctly: **' + fmt(fa, 'Hz', { digits: 4 }) + '**.']
          : ['$f_s/2$ = ' + fmt(fs / 2, 'Hz') + ': the input is above it, so it aliases.', 'Nearest multiple of $f_s$: ' + k + ' × ' + fmt(fs, 'Hz') + ' = ' + fmt(k * fs, 'Hz', { digits: 4 }) + '.', '$f_{alias}$ = |' + fmt(fin, 'Hz', { digits: 4 }) + ' − ' + fmt(k * fs, 'Hz', { digits: 4 }) + '| = **' + fmt(fa, 'Hz', { digits: 4 }) + '**'],
      };
    },
  });

  EL.exercise({
    id: 'quantization-snr', subcategory: 'conversion', lesson: 'adc',
    title: 'Quantization error and SNR',
    description: 'Ideal SNR from the number of bits, bits needed for an SNR, or the largest quantization error.',
    difficulty: 1,
    generate(rng, { fmt }) {
      const kind = rng.pick(['snr', 'bits', 'err']);
      if (kind === 'snr') {
        const n = rng.int(6, 20);
        const snr = 6.02 * n + 1.76;
        return {
          type: 'numeric', q: 'What is the ideal signal-to-noise ratio of a ' + n + '-bit ADC for a full-scale sine wave?',
          answer: snr, unit: 'dB', tolerance: 0.01, calc: EL.calc.expr`6.02*${n}+1.76`, hint: 'SNR ≈ 6.02 n + 1.76 dB.',
          solution: ['SNR = 6.02 × ' + n + ' + 1.76 = **' + snr.toFixed(2) + ' dB**'],
        };
      }
      if (kind === 'bits') {
        const target = rng.int(8, 22) * 5;
        const n = Math.ceil((target - 1.76) / 6.02);
        return {
          type: 'numeric', q: 'An ideal ADC must reach at least ' + target + ' dB SNR for a full-scale sine. What is the smallest number of bits that does it?',
          answer: n, unit: 'bits', tolerance: 0, calc: { expr: EL.calc.expr`(${target}-1.76)/6.02`, round: 'up' }, hint: 'Solve $6.02n + 1.76 \\ge$ SNR and round **up**.',
          solution: ['$n \\ge (' + target + ' - 1.76)/6.02 = ' + ((target - 1.76) / 6.02).toFixed(2) + '$', 'Round up: **' + n + ' bits** (' + (6.02 * n + 1.76).toFixed(1) + ' dB).'],
        };
      }
      const n = rng.pick([8, 10, 12, 14, 16]);
      const span = rng.pick([2.048, 3.3, 4.096, 5, 10]);
      const lsb = span / Math.pow(2, n);
      return {
        type: 'numeric', q: 'A ' + n + '-bit ADC rounds to the nearest level over a ' + span + ' V range. What is the largest quantization error?',
        answer: lsb / 2, unit: 'V', tolerance: 0.01,
        calc: [{ expr: EL.calc.expr`${span}/2^${n}`, label: 'LSB' }, { expr: 'Ans/2', label: 'Max error = ½ LSB' }], hint: 'The error of a rounding converter is at most half an LSB.',
        solution: ['LSB = ' + span + ' / ' + Math.pow(2, n) + ' = ' + fmt(lsb, 'V', { digits: 4 }) + '.', 'Maximum error = ½ LSB = **' + fmt(lsb / 2, 'V', { digits: 4 }) + '**'],
      };
    },
  });

  EL.exercise({
    id: 'sar-conversion', subcategory: 'conversion', lesson: 'adc',
    title: 'Successive-approximation ADC',
    description: 'Conversion time from the clock, or the code a SAR converter settles on.',
    difficulty: 2,
    generate(rng, { fmt }) {
      if (rng.bool(0.45)) {
        const n = rng.pick([8, 10, 12, 14, 16]);
        const fclk = rng.pick([500e3, 1e6, 2e6, 4e6, 5e6, 10e6, 20e6]);
        const t = n / fclk;
        return {
          type: 'numeric', q: 'A ' + n + '-bit SAR ADC is clocked at ' + fmt(fclk, 'Hz') + '. Ignoring overhead, how long does one conversion take?',
          answer: t, unit: 's', tolerance: 0.01, calc: EL.calc.expr`${n}/${fclk}`, hint: 'One bit is decided per clock.',
          solution: ['$t_{conv} = n/f_{clk}$ = ' + n + ' / ' + fmt(fclk, 'Hz') + ' = **' + fmt(t, 's') + '**'],
        };
      }
      const n = rng.pick([4, 5, 6, 8]);
      const N = Math.pow(2, n);
      const vref = rng.pick([5, 8, 10]);
      const lsb = vref / N;
      const code = rng.int(1, N - 2);
      const vin = Number(((code + rng.int(15, 85) / 100) * lsb).toFixed(3));
      const real = Math.floor(vin / lsb + 1e-9);
      return {
        type: 'numeric', q: 'A ' + n + '-bit SAR ADC with a ' + vref + ' V reference keeps each trial bit when $V_{in} \\ge V_{DAC}$. What code (decimal) does it produce for $V_{in}$ = ' + vin + ' V?',
        answer: real, unit: '', tolerance: 0, calc: { expr: EL.calc.expr`${vin}/(${vref}/2^${n})`, round: 'down', label: 'Vin ÷ LSB' },
        hint: 'The result is the largest code whose DAC voltage does not exceed the input: $\\lfloor V_{in}/\\text{LSB} \\rfloor$.',
        solution: ['LSB = ' + vref + ' / ' + N + ' = ' + fmt(lsb, 'V', { digits: 4 }) + '.', '$V_{in}/\\text{LSB}$ = ' + (vin / lsb).toFixed(3) + ', rounded down: **' + real + '** = `' + bin(real, n) + '`.', 'The bit-by-bit search reaches the same answer: each kept bit adds its weight while the total stays at or below the input.'],
      };
    },
  });

  EL.exercise({
    id: 'flash-comparators', subcategory: 'conversion', lesson: 'adc',
    title: 'Flash ADC comparators',
    description: 'Count the comparators of a flash converter, find a threshold, or how many comparators are high.',
    difficulty: 1,
    generate(rng, { fmt }) {
      const kind = rng.pick(['count', 'thr', 'high']);
      if (kind === 'count') {
        const n = rng.int(2, 10);
        return {
          type: 'numeric', q: 'How many comparators does a ' + n + '-bit flash ADC need?',
          answer: Math.pow(2, n) - 1, unit: '', tolerance: 0, calc: EL.calc.expr`2^${n}-1`, hint: 'One comparator per threshold between the $2^n$ codes.',
          solution: ['$2^n - 1 = 2^{' + n + '} - 1$ = **' + (Math.pow(2, n) - 1) + '**'],
        };
      }
      const n = rng.pick([2, 3, 4]);
      const N = Math.pow(2, n);
      const vref = rng.pick([4, 5, 8, 10]);
      const lsb = vref / N;
      if (kind === 'thr') {
        const k = rng.int(1, N - 1);
        return {
          type: 'numeric', q: 'A ' + n + '-bit flash ADC divides ' + vref + ' V with ' + N + ' equal resistors; comparator 1 watches the lowest tap. What is the threshold of comparator ' + k + '?',
          answer: k * lsb, unit: 'V', tolerance: 0.01,
          calc: [{ expr: EL.calc.expr`${vref}/2^${n}`, label: 'Step' }, { expr: EL.calc.expr`${k}*Ans`, label: 'Threshold ' + k }], hint: 'Each resistor drops $V_{ref}/2^n$.',
          solution: ['Each step is ' + vref + ' / ' + N + ' = ' + fmt(lsb, 'V', { digits: 4 }) + '.', 'Comparator ' + k + ': ' + k + ' × ' + fmt(lsb, 'V', { digits: 4 }) + ' = **' + fmt(k * lsb, 'V', { digits: 4 }) + '**'],
        };
      }
      const code = rng.int(1, N - 1);
      const vin = Number(((code + rng.int(15, 85) / 100) * lsb).toFixed(2));
      const high = Math.min(N - 1, Math.floor(vin / lsb + 1e-9));
      return {
        type: 'numeric', q: 'A ' + n + '-bit flash ADC has thresholds every ' + fmt(lsb, 'V', { digits: 4 }) + ' (equal resistors on ' + vref + ' V). For $V_{in}$ = ' + vin + ' V, how many comparators are high?',
        answer: high, unit: '', tolerance: 0, calc: { expr: EL.calc.expr`${vin}/(${vref}/2^${n})`, round: 'down', label: 'Vin ÷ step' }, hint: 'Count the thresholds below the input.',
        solution: ['Thresholds: ' + Array.from({ length: N - 1 }, (_, i) => fmt((i + 1) * lsb, 'V', { digits: 3 })).join(', ') + '.', vin + ' V is above **' + high + '** of them; the thermometer code is ' + '0'.repeat(N - 1 - high) + '1'.repeat(high) + ' and the output is `' + bin(high, n) + '`.'],
      };
    },
  });

  EL.exercise({
    id: 'dual-slope-reading', subcategory: 'conversion', lesson: 'adc',
    title: 'Dual-slope converter counts',
    description: 'Use Vin = Vref × N₂ / N₁ to find the input or the run-down time, and lock the run-up to the 60 Hz line.',
    difficulty: 2,
    generate(rng, { fmt }) {
      const N1 = rng.pick([1000, 2000, 4000, 10000]);
      const vref = rng.pick([1, 1.2, 2, 2.5]);
      const N2 = rng.int(Math.round(N1 * 0.05), Math.round(N1 * 1.9));
      const vin = (vref * N2) / N1;
      const kind = rng.pick(['vin', 't2', 'line']);
      if (kind === 'line') {
        // run-up locked to whole cycles of the 60 Hz power line, so that hum averages to zero
        const cyc = rng.pick([1, 2, 6]);
        const f = (N1 * 60) / cyc;
        return {
          type: 'numeric', q: 'A dual-slope meter for 60 Hz power makes its run-up last exactly ' + (cyc === 1 ? 'one line cycle' : cyc + ' line cycles') + ', so that power-line hum averages to zero. The run-up is $N_1$ = ' + N1 + ' clocks. What clock frequency does it need?',
          answer: f, unit: 'Hz', tolerance: 0.01,
          calc: [{ expr: EL.calc.expr`${cyc}/60`, label: 'T1 = cycles / 60 Hz' }, { expr: EL.calc.expr`${N1}/Ans`, label: 'fclk = N1/T1' }], hint: 'One 60 Hz cycle lasts 1/60 s = 16.67 ms. The clock must tick $N_1$ times in the run-up.',
          solution: ['$T_1$ = ' + cyc + ' / 60 Hz = ' + fmt(cyc / 60, 's', { digits: 4 }) + '.', '$f_{clk} = N_1/T_1$ = ' + N1 + ' / ' + fmt(cyc / 60, 's', { digits: 4 }) + ' = **' + fmt(f, 'Hz', { digits: 4 }) + '**'],
        };
      }
      if (kind === 'vin') {
        return {
          type: 'numeric', q: 'A dual-slope ADC runs up for $N_1$ = ' + N1 + ' clocks and runs down against a ' + vref + ' V reference. The run-down takes $N_2$ = ' + N2 + ' clocks. What is the input voltage?',
          answer: vin, unit: 'V', tolerance: 0.005, calc: EL.calc.expr`${vref}*${N2}/${N1}`, hint: '$V_{in} = V_{ref} \\cdot N_2 / N_1$.',
          solution: ['$V_{in}$ = ' + vref + ' × ' + N2 + ' / ' + N1 + ' = **' + fmt(vin, 'V', { digits: 4 }) + '**'],
        };
      }
      const fclk = rng.pick([50e3, 100e3, 200e3, 1e6]);
      return {
        type: 'numeric', q: 'A dual-slope ADC with $N_1$ = ' + N1 + ' run-up clocks and a ' + vref + ' V reference measures ' + fmt(vin, 'V', { digits: 5 }) + '. Its clock is ' + fmt(fclk, 'Hz') + '. How long does the run-down phase last?',
        answer: N2 / fclk, unit: 's', tolerance: 0.01,
        calc: [{ expr: EL.calc.expr`${N1}*${Number(vin.toPrecision(5))}/${vref}`, label: 'N2 (whole clocks)', eng: false }, { expr: EL.calc.expr`Ans/${fclk}`, label: 'T2 = N2/fclk' }], hint: 'First find $N_2 = N_1 V_{in}/V_{ref}$, then divide by the clock frequency.',
        solution: ['$N_2 = N_1 \\cdot V_{in}/V_{ref}$ = ' + N1 + ' × ' + r3(vin) + ' / ' + vref + ' = ' + N2 + ' clocks.', '$T_2 = N_2/f_{clk}$ = ' + N2 + ' / ' + fmt(fclk, 'Hz') + ' = **' + fmt(N2 / fclk, 's') + '**'],
      };
    },
  });

  /* ------------------------------------------------------------ sensors */
  EL.exercise({
    id: 'thermocouple-cjc', subcategory: 'conversion', lesson: 'sensors-and-measurement',
    title: 'Thermocouple and cold junction',
    description: 'Use an average sensitivity of 41 µV/°C to find the measured EMF, the hot-junction temperature, or the error without compensation.',
    difficulty: 2,
    generate(rng, { fmt }) {
      const S = 0.041; // mV/°C, type K near room to a few hundred °C
      const th = rng.int(16, 160) * 5;
      const tc = rng.int(15, 35);
      const emf = S * (th - tc);
      const kind = rng.pick(['emf', 'hot', 'uncomp']);
      const intro = 'Treat a type K thermocouple as making 41 µV/°C. ';
      if (kind === 'emf') {
        return {
          type: 'numeric', q: intro + 'Its hot junction is at ' + th + ' °C and the instrument terminals (the cold junction) are at ' + tc + ' °C. What EMF does the instrument measure?',
          answer: emf, unit: 'mV', tolerance: 0.01, calc: EL.calc.expr`41e-6*(${th}-${tc})`, hint: 'The EMF depends on the temperature difference.',
          solution: ['EMF = 0.041 mV/°C × (' + th + ' − ' + tc + ') °C = **' + emf.toFixed(3) + ' mV**'],
        };
      }
      if (kind === 'hot') {
        const mv = Number(emf.toFixed(3));
        const t = mv / S + tc;
        return {
          type: 'numeric', q: intro + 'The instrument measures ' + mv + ' mV and its terminals are at ' + tc + ' °C. What is the hot-junction temperature?',
          answer: t, unit: '°C', tolerance: 0.01,
          calc: [{ expr: EL.calc.expr`${mv}/0.041`, label: 'Difference, °C' }, { expr: EL.calc.expr`Ans+${tc}`, label: 'Add the cold junction' }], hint: 'Turn the EMF into a temperature difference, then add the cold-junction temperature back (that is cold-junction compensation).',
          solution: ['Difference: ' + mv + ' / 0.041 = ' + (mv / S).toFixed(1) + ' °C.', 'Add the cold junction: ' + (mv / S).toFixed(1) + ' + ' + tc + ' = **' + t.toFixed(1) + ' °C**'],
        };
      }
      return {
        type: 'numeric', q: intro + 'The hot junction is at ' + th + ' °C and the terminals at ' + tc + ' °C, but the meter has **no** cold-junction compensation: it assumes the cold junction is at 0 °C. What temperature does it display?',
        answer: th - tc, unit: '°C', tolerance: 0.01, calc: EL.calc.expr`${th}-${tc}`, hint: 'The meter sees only the difference and treats it as a temperature above 0 °C.',
        solution: ['Measured EMF corresponds to ' + th + ' − ' + tc + ' = ' + (th - tc) + ' °C of difference.', 'Assuming 0 °C at the terminals, it shows **' + (th - tc) + ' °C** — low by the terminal temperature.'],
      };
    },
  });

  EL.exercise({
    id: 'rtd-resistance', subcategory: 'conversion', lesson: 'sensors-and-measurement',
    title: 'Platinum RTD',
    description: 'Use R = R₀(1 + αT) with α = 0.00385 /°C for Pt100 and Pt1000 sensors.',
    difficulty: 1,
    generate(rng, { fmt, ohm }) {
      const R0 = rng.pick([100, 100, 1000]);
      const name = R0 === 100 ? 'Pt100' : 'Pt1000';
      const a = 0.00385;
      let T = rng.int(-10, 60) * 5;
      if (T === 0) T = 25;
      const R = R0 * (1 + a * T);
      const kind = rng.pick(['R', 'T', 'V']);
      if (kind === 'R') {
        return {
          type: 'numeric', q: 'Using $R = R_0(1 + \\alpha T)$ with α = 0.00385 /°C, what is the resistance of a ' + name + ' at ' + minus(T) + ' °C?',
          answer: R, unit: 'Ω', tolerance: 0.005, calc: EL.calc.expr`${R0}*(1+3.85e-3*${T})`, hint: name + ' means $R_0$ = ' + R0 + ' Ω at 0 °C.',
          solution: ['$R$ = ' + R0 + ' × (1 + 0.00385 × ' + minus(T) + ') = **' + fmt(R, 'Ω', { digits: 4 }) + '**'],
        };
      }
      if (kind === 'T') {
        const Rr = Number(R.toFixed(2));
        const t = (Rr / R0 - 1) / a;
        return {
          type: 'numeric', q: 'A ' + name + ' (α = 0.00385 /°C) measures ' + Rr + ' Ω. What is its temperature?',
          answer: t, unit: '°C', tolerance: 0.01, calc: EL.calc.expr`(${Rr}/${R0}-1)/3.85e-3`, hint: 'Rearrange: $T = (R/R_0 - 1)/\\alpha$.',
          solution: ['$T = (R/R_0 - 1)/\\alpha$ = (' + Rr + '/' + R0 + ' − 1) / 0.00385 = **' + minus(t.toFixed(1)) + ' °C**'],
        };
      }
      const I = R0 === 100 ? 1e-3 : 0.1e-3;
      return {
        type: 'numeric', q: 'A ' + name + ' (α = 0.00385 /°C) at ' + minus(T) + ' °C is fed with a constant ' + fmt(I, 'A') + '. What voltage appears across it?',
        answer: R * I, unit: 'V', tolerance: 0.005,
        calc: [{ expr: EL.calc.expr`${R0}*(1+3.85e-3*${T})`, label: 'R', eng: false }, { expr: EL.calc.expr`${I}*Ans`, label: 'V = IR' }], hint: 'Find R first, then $V = I R$.',
        solution: ['$R$ = ' + R0 + ' × (1 + 0.00385 × ' + minus(T) + ') = ' + fmt(R, 'Ω', { digits: 4 }) + '.', '$V = I R$ = ' + fmt(I, 'A') + ' × ' + fmt(R, 'Ω', { digits: 4 }) + ' = **' + fmt(R * I, 'V', { digits: 4 }) + '**'],
      };
    },
  });

  EL.exercise({
    id: 'thermistor-resistance', subcategory: 'conversion', lesson: 'sensors-and-measurement',
    title: 'NTC thermistor (β model)',
    description: 'Find a thermistor\'s resistance at a temperature, or the voltage it gives in a divider.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const R25 = rng.pick([4700, 10000, 47000, 100000]);
      const beta = rng.pick([3435, 3950, 4250]);
      let T = rng.int(-4, 20) * 5;
      if (T === 25) T = 30;
      const TK = T + 273.15;
      const R = R25 * Math.exp(beta * (1 / TK - 1 / 298.15));
      const intro = 'An NTC thermistor is ' + ohm(R25) + ' at 25 °C with β = ' + beta + ' K. ';
      const s1 = '$R = R_{25} \\cdot \\text{exp}(\\beta/T_K - \\beta/298.15)$ with $T_K$ = ' + minus(T) + ' + 273.15 = ' + TK.toFixed(2) + ' K.';
      if (rng.bool(0.6)) {
        return {
          type: 'numeric', q: intro + 'What is its resistance at ' + minus(T) + ' °C?',
          answer: R, unit: 'Ω', tolerance: 0.02,
          calc: [{ expr: EL.calc.expr`${beta}*(1/${TK}-1/298.15)`, label: 'Exponent', eng: false }, { expr: EL.calc.expr`${R25}*exp(Ans)`, label: 'R' }], hint: 'Use kelvin in the β equation.',
          solution: [s1, 'Exponent: ' + beta + ' × (1/' + TK.toFixed(2) + ' − 1/298.15) = ' + (beta * (1 / TK - 1 / 298.15)).toFixed(4) + '.', '$R$ = ' + ohm(R25) + ' × ' + Math.exp(beta * (1 / TK - 1 / 298.15)).toFixed(4) + ' = **' + ohm(r3(R)) + '**'],
        };
      }
      const vs = rng.pick([3.3, 5]);
      const v = (vs * R) / (R + R25);
      return {
        type: 'numeric', q: intro + 'It is the lower resistor of a divider with a fixed ' + ohm(R25) + ' resistor on a ' + vs + ' V supply. What voltage does the divider give at ' + minus(T) + ' °C?',
        answer: v, unit: 'V', tolerance: 0.02,
        calc: [
          { expr: EL.calc.expr`${beta}*(1/${TK}-1/298.15)`, label: 'Exponent', eng: false },
          { expr: EL.calc.expr`${R25}*exp(Ans)`, label: 'Thermistor R', eng: false },
          { expr: EL.calc.expr`${vs}*Ans/(Ans+${R25})`, label: 'Divider output' },
        ], hint: 'Find the thermistor resistance, then use the divider rule.',
        solution: [s1, 'Thermistor: ' + ohm(r3(R)) + '.', '$V = V_S \\cdot R_{th}/(R_{th} + R_{fixed})$ = ' + vs + ' × ' + ohm(r3(R)) + ' / (' + ohm(r3(R)) + ' + ' + ohm(R25) + ') = **' + fmt(v, 'V', { digits: 4 }) + '**'],
      };
    },
  });

  EL.exercise({
    id: 'strain-bridge-output', subcategory: 'conversion', lesson: 'sensors-and-measurement',
    title: 'Strain gauge bridge output',
    description: 'Gauge resistance change or bridge output for quarter, half and full bridges.',
    difficulty: 2,
    generate(rng, { fmt, ohm }) {
      const R = rng.pick([120, 350, 1000]);
      const gf = rng.pick([2, 2.05, 2.1, 2.12]);
      const ue = rng.int(2, 30) * 50;
      const e = ue * 1e-6;
      if (rng.bool(0.3)) {
        const dR = gf * e * R;
        return {
          type: 'numeric', q: 'A ' + ohm(R) + ' strain gauge with gauge factor ' + gf + ' is stretched by ' + ue + ' µε. By how much does its resistance change?',
          answer: dR, unit: 'Ω', tolerance: 0.01, calc: EL.calc.expr`${gf}*${ue}e-6*${R}`, hint: '$\\Delta R = GF \\cdot \\varepsilon \\cdot R$, with µε meaning millionths.',
          solution: ['$\\Delta R$ = ' + gf + ' × ' + ue + '×10⁻⁶ × ' + R + ' Ω = **' + fmt(dR, 'Ω', { digits: 3 }) + '**'],
        };
      }
      const cfg = rng.pick([['quarter', 4], ['half', 2], ['full', 1]]);
      const vex = rng.pick([2.5, 5, 10]);
      const v = (vex * gf * e) / cfg[1];
      return {
        type: 'numeric', q: 'A ' + cfg[0] + ' bridge of ' + ohm(R) + ' gauges (GF = ' + gf + ') is excited at ' + vex + ' V. The strain is ' + ue + ' µε. About how large is the bridge output?',
        answer: v, unit: 'V', tolerance: 0.02,
        calc: EL.calc.expr`${vex}*${gf}*${ue}e-6` + (cfg[1] > 1 ? '/' + cfg[1] : ''), hint: 'Quarter: $V_{ex} GF \\varepsilon/4$; half: /2; full: ×1.',
        solution: ['$V_{out} \\approx V_{ex} \\cdot GF \\cdot \\varepsilon' + (cfg[1] > 1 ? ' / ' + cfg[1] : '') + '$', '= ' + vex + ' × ' + gf + ' × ' + ue + '×10⁻⁶' + (cfg[1] > 1 ? ' / ' + cfg[1] : '') + ' = **' + fmt(v, 'V', { digits: 3 }) + '**'],
      };
    },
  });

  EL.exercise({
    id: 'current-loop-value', subcategory: 'conversion', lesson: 'sensors-and-measurement',
    title: '4–20 mA loop scaling',
    description: 'Turn a loop current or receiver voltage into a reading, or a reading into a current.',
    difficulty: 1,
    generate(rng, { fmt }) {
      const ranges = [[0, 100, '°C', 'temperature transmitter'], [0, 150, '°C', 'temperature transmitter'], [-50, 150, '°C', 'temperature transmitter'], [0, 100, 'psi', 'pressure transmitter'], [0, 250, 'psi', 'pressure transmitter'], [0, 100, 'gal/min', 'flow transmitter'], [0, 20, 'ft', 'level transmitter']];
      const [lo, hi, u, name] = rng.pick(ranges);
      let frac, x;
      for (let g = 0; g < 30; g++) {
        frac = rng.int(3, 97) / 100;
        x = lo + frac * (hi - lo);
        if (Math.abs(x) > 0.02 * (hi - lo)) break;
      }
      const I = 4 + 16 * frac; // mA
      // calculator text: x − x_min, and the reading x_min + fraction × span
      const off = (x) => (lo === 0 ? EL.calc.n(x) : lo < 0 ? EL.calc.expr`(${x}+${-lo})` : EL.calc.expr`(${x}-${lo})`);
      const reading = (fr) => fr + '*' + EL.calc.n(hi - lo) + (lo === 0 ? '' : lo < 0 ? '-' + EL.calc.n(-lo) : '+' + EL.calc.n(lo));
      const kind = rng.pick(['fromI', 'fromV', 'toI']);
      const intro = 'A ' + name + ' is ranged ' + minus(lo) + '–' + hi + ' ' + u + ' (4 mA at ' + minus(lo) + ' ' + u + ', 20 mA at ' + hi + ' ' + u + '). ';
      if (kind === 'toI') {
        const xr = r3(x);
        const Ir = 4 + (16 * (xr - lo)) / (hi - lo);
        return {
          type: 'numeric', q: intro + 'What loop current does it send for ' + minus(xr) + ' ' + u + '?',
          answer: Ir, unit: 'mA', tolerance: 0.01, calc: EL.calc.expr`4e-3+16e-3*${off(xr)}/${hi - lo}`, hint: '$I = 4 + 16 \\times (x - x_{min})/(x_{max} - x_{min})$ mA.',
          solution: ['Fraction of range: (' + minus(xr) + ' − ' + minus(lo) + ') / ' + (hi - lo) + ' = ' + ((xr - lo) / (hi - lo)).toFixed(4) + '.', '$I$ = 4 + 16 × ' + ((xr - lo) / (hi - lo)).toFixed(4) + ' = **' + Ir.toFixed(2) + ' mA**'],
        };
      }
      const Ir = Number(I.toFixed(2));
      const xr = lo + ((Ir - 4) / 16) * (hi - lo);
      const sol = ['Fraction of range: (' + Ir + ' − 4) / 16 = ' + ((Ir - 4) / 16).toFixed(4) + '.', 'Reading: ' + minus(lo) + ' + ' + ((Ir - 4) / 16).toFixed(4) + ' × ' + (hi - lo) + ' = **' + minus(r3(xr)) + ' ' + u + '**'];
      if (kind === 'fromV') {
        const V = Number((Ir * 0.25).toFixed(3));
        const Iv = V / 0.25;
        const xv = lo + ((Iv - 4) / 16) * (hi - lo);
        return {
          type: 'numeric', q: intro + 'The receiver reads ' + V + ' V across its 250 Ω resistor. What is the measured value, in ' + u + '?',
          answer: xv, unit: u, tolerance: 0.01,
          calc: [{ expr: EL.calc.expr`${V}/250`, label: 'I = V/250 Ω', eng: false }, { expr: reading('(Ans-4e-3)/16e-3'), label: 'Reading' }], hint: 'Find the current first: $I = V/250$ Ω.',
          solution: ['$I$ = ' + V + ' V / 250 Ω = ' + Iv.toFixed(2) + ' mA.', 'Fraction of range: (' + Iv.toFixed(2) + ' − 4) / 16 = ' + ((Iv - 4) / 16).toFixed(4) + '.', 'Reading: **' + minus(r3(xv)) + ' ' + u + '**'],
        };
      }
      return {
        type: 'numeric', q: intro + 'The loop current is ' + Ir + ' mA. What is the measured value, in ' + u + '?',
        answer: xr, unit: u, tolerance: 0.01, calc: reading(EL.calc.expr`(${Ir}-4)/16`), hint: 'Subtract the 4 mA live zero, then scale 16 mA to the full range.',
        solution: sol,
      };
    },
  });

  EL.exercise({
    id: 'encoder-resolution', subcategory: 'conversion', lesson: 'sensors-and-measurement',
    title: 'Incremental encoder counts',
    description: 'Counts per turn with ×4 decoding, angle per count, angle after a count, or speed from the pulse rate.',
    difficulty: 1,
    generate(rng, { fmt }) {
      const N = rng.pick([100, 200, 250, 360, 500, 1000, 1024, 2048]);
      const kind = rng.pick(['cpr', 'deg', 'angle', 'rpm']);
      if (kind === 'cpr') {
        return {
          type: 'numeric', q: 'An incremental encoder has ' + N + ' slots per revolution. With ×4 quadrature decoding, how many counts does one revolution give?',
          answer: 4 * N, unit: '', tolerance: 0, calc: EL.calc.expr`4*${N}`, hint: 'Every rising and falling edge of both A and B is counted.',
          solution: ['4 edges per slot × ' + N + ' slots = **' + 4 * N + ' counts**'],
        };
      }
      if (kind === 'deg') {
        return {
          type: 'numeric', q: 'An incremental encoder has ' + N + ' slots per revolution and ×4 decoding. What angle does one count represent?',
          answer: 360 / (4 * N), unit: '°', tolerance: 0.01, calc: EL.calc.expr`360/(4*${N})`, hint: '360° divided by the counts per revolution.',
          solution: ['Counts per turn: 4 × ' + N + ' = ' + 4 * N + '.', '360° / ' + 4 * N + ' = **' + r3(360 / (4 * N)) + '°**'],
        };
      }
      if (kind === 'angle') {
        const cnt = rng.int(10, 4 * N - 1);
        return {
          type: 'numeric', q: 'A ' + N + '-slot incremental encoder with ×4 decoding has counted ' + cnt + ' since its index mark. Through what angle has the shaft turned?',
          answer: (cnt * 360) / (4 * N), unit: '°', tolerance: 0.01,
          calc: [{ expr: EL.calc.expr`360/(4*${N})`, label: 'Degrees per count' }, { expr: EL.calc.expr`${cnt}*Ans`, label: 'Angle' }], hint: 'Angle = count × (360° / counts per turn).',
          solution: ['Each count is 360° / ' + 4 * N + ' = ' + r3(360 / (4 * N)) + '°.', cnt + ' × ' + r3(360 / (4 * N)) + '° = **' + r3((cnt * 360) / (4 * N)) + '°**'],
        };
      }
      const rpm = rng.int(6, 120) * 25;
      const fA = (N * rpm) / 60;
      return {
        type: 'numeric', q: 'Channel A of a ' + N + '-slot encoder produces a ' + fmt(fA, 'Hz', { digits: 4 }) + ' square wave. How fast is the shaft turning, in rpm?',
        answer: rpm, unit: 'rpm', tolerance: 0.01,
        calc: [{ expr: EL.calc.expr`${Number(fA.toPrecision(4))}/${N}`, label: 'Revolutions per second' }, { expr: 'Ans*60', label: 'rpm' }], hint: 'A gives one cycle per slot: revolutions per second = $f_A$ / slots.',
        solution: ['Revolutions per second: ' + fmt(fA, 'Hz', { digits: 4 }) + ' / ' + N + ' = ' + r3(fA / N) + '.', '× 60 = **' + rpm + ' rpm**'],
      };
    },
  });
})();
