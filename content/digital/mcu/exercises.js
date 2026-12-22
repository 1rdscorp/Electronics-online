/* Practice generators for microprocessor systems, microcontrollers, interfacing and displays. */
(function () {
  'use strict';
  const EL = window.EL;
  const MK = EL.mcuKit;
  const M = EL.memKit;
  const U = EL.util;
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const pow2 = (k) => '2' + String(k).split('').map((d) => SUP[d]).join('');
  /** Round to 4 significant figures and print without exponent noise. */
  const s4 = (v) => String(+v.toPrecision(4));
  const s3 = (v) => String(+v.toPrecision(3));
  const kHz = (f) => (f >= 1e6 ? s4(f / 1e6) + ' MHz' : f >= 1e3 ? s4(f / 1e3) + ' kHz' : s4(f) + ' Hz');
  /** Next lower E12 value. */
  const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
  const e12Down = (r) => {
    const dec = Math.pow(10, Math.floor(Math.log10(r)));
    let best = dec;
    E12.forEach((m) => { if (m * dec <= r * 1.0001) best = m * dec; });
    return best;
  };
  const e12Near = (r) => {
    const dec = Math.pow(10, Math.floor(Math.log10(r)));
    let best = dec, d = Infinity;
    E12.concat([10]).forEach((m) => { const v = m * dec; const e = Math.abs(Math.log(v / r)); if (e < d) { d = e; best = v; } });
    return best;
  };
  const ohms = (r) => (r >= 1000 ? s3(r / 1000) + ' kΩ' : s3(r) + ' Ω');
  const lineList = (hi, lo) => { const a = []; for (let i = hi; i >= lo; i--) a.push('A' + i); return a; };

  /* ======================================================= microprocessor systems */
  EL.exercise({
    id: 'mpsys-chip-range',
    subcategory: 'microcontrollers',
    lesson: 'microprocessor-systems',
    title: 'Address range from a 3-to-8 decoder',
    description: 'A 74HC138-type decoder selects a chip in a 64K address space. From the wiring of its select and enable inputs, find the chip’s address range.',
    difficulty: 2,
    generate(rng) {
      const k = rng.pick([13, 12, 12, 11, 11]);          // lowest select line
      const block = 2 ** k;
      const y = rng.int(0, 7);
      // address lines above the select lines go to enables
      const high = [];
      for (let i = 15; i > k + 2; i--) high.push(i);
      const need = {};
      const en = [];
      const free = ['g2a', 'g2b'];
      high.forEach((ln) => {
        const v = rng.bool(0.5) ? 1 : 0;
        need[ln] = v;
        if (v === 1 && !en.some((e) => e.pin === 'g1')) en.push({ pin: 'g1', line: ln });
        else if (v === 0 && free.length) en.push({ pin: free.shift(), line: ln });
        else { need[ln] = 0; en.push({ pin: free.length ? free.shift() : 'g2b', line: ln }); }
      });
      let base = 0;
      high.forEach((ln) => { if (need[ln]) base += 2 ** ln; });
      const start = base + y * block;
      const end = start + block - 1;
      const sel = 'A' + (k + 2) + ', A' + (k + 1) + ', A' + k;
      const used = new Set(en.map((e) => e.pin));
      const tieTxt = [];
      if (!used.has('g1')) tieTxt.push('G1 is tied high');
      const grounded = ['g2a', 'g2b'].filter((p) => !used.has(p)).map((p) => (p === 'g2a' ? '$\\overline{G2A}$' : '$\\overline{G2B}$'));
      if (grounded.length) tieTxt.push(grounded.join(' and ') + (grounded.length > 1 ? ' are' : ' is') + ' grounded');
      const enTxt = en.map((e) => (e.pin === 'g1' ? 'G1' : e.pin === 'g2a' ? '$\\overline{G2A}$' : '$\\overline{G2B}$') + ' to A' + e.line);
      const wiring = 'C, B, A to ' + sel + (enTxt.length ? '; ' + enTxt.join(', ') : '') + (tieTxt.length ? '; ' + tieTxt.join(', ') : '') + '.';
      const bits = (n) => MK.bin(n, 3);
      const highTxt = high.length ? high.map((ln) => 'A' + ln + ' = ' + need[ln]).join(', ') : '';
      return {
        type: 'text',
        q: 'A 74HC138-type decoder selects the chips of a system with a 16-bit address bus. Wiring: ' + wiring + ' A **' + MK.size(block) + '** chip uses the lines below A' + k + ' and is selected by output $\\overline{Y' + y + '}$. Give its address range in hexadecimal, like 0000-1FFF.',
        answer: M.rangeAnswers(start, end, 4),
        placeholder: 'e.g. 2000-3FFF',
        hint: 'Write down the value every address line above the chip’s own lines must have: the enables fix some, the output number fixes C B A.',
        solution: [
          (high.length ? 'The enables work only when ' + highTxt + ' (G1 needs a 1, the barred enables a 0). ' : '') + '$\\overline{Y' + y + '}$ means C B A = ' + bits(y) + ', so ' + sel + ' = ' + bits(y) + '.',
          'The chip’s own lines A' + (k - 1) + '–A0 run from all 0s to all 1s, a block of ' + MK.size(block) + ' = ' + M.hex(block, 4) + 'h bytes.',
          'Lowest address: ' + MK.bin4(start, 16) + ' = ' + M.hex(start, 4) + 'h; highest: ' + M.hex(start, 4) + 'h + ' + M.hex(block - 1, 4) + 'h = ' + M.hex(end, 4) + 'h.',
          'Range: **' + MK.range(start, end) + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'mpsys-alias-count',
    subcategory: 'microcontrollers',
    lesson: 'microprocessor-systems',
    title: 'Counting aliases in partial decoding',
    description: 'Find how many addresses each byte of a chip answers at when some address lines are ignored.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['138top', '138low', '2to4', 'single']);
      let d, decTxt;
      if (kind === '138top') { d = 3; decTxt = 'a 3-to-8 decoder whose C, B, A inputs come from A15, A14, A13 (enables tied active)'; }
      else if (kind === '138low') { d = 3; decTxt = 'a 3-to-8 decoder whose C, B, A inputs come from A14, A13, A12; A15 is not connected anywhere'; }
      else if (kind === '2to4') { d = 2; decTxt = 'a 2-to-4 decoder on A15 and A14'; }
      else { d = 1; decTxt = 'a single address line, A15, used directly as the (active-low) chip select'; }
      const sizes = [256, 512, 1024, 2048, 4096, 8192, 16384].filter((n) => Math.log2(n) <= 16 - d);
      const size = rng.pick(sizes);
      const c = Math.round(Math.log2(size));
      const u = 16 - d - c;
      const used = kind === '138low' ? 'A14, A13 and A12' : kind === '138top' ? 'A15, A14 and A13' : kind === '2to4' ? 'A15 and A14' : 'A15';
      return {
        type: 'numeric',
        q: 'A system has a 16-bit address bus. A **' + MK.size(size) + '** memory chip is selected by ' + decTxt + '. At how many different addresses does each byte of the chip answer?',
        answer: 2 ** u,
        tolerance: 0,
        calc: '2^(16-' + d + '-' + c + ')',
        hint: 'Count the lines the chip itself uses and the lines the decoder uses. Every remaining line is ignored and doubles the copies.',
        solution: [
          'The chip has ' + MK.size(size) + ' = ' + pow2(c) + ' bytes, so it uses ' + c + ' address lines (A' + (c - 1) + '–A0).',
          'The decoder uses ' + d + ' line' + (d > 1 ? 's' : '') + ' (' + used + ').',
          'Ignored lines: $u = 16 - ' + d + ' - ' + c + ' = ' + u + '$, so each byte appears $2^{' + u + '}$ = **' + 2 ** u + '** time' + (2 ** u > 1 ? 's' : '') + (u === 0 ? ' — the chip is fully decoded.' : '.'),
        ],
      };
    },
  });

  EL.exercise({
    id: 'mpsys-wait-states',
    subcategory: 'microcontrollers',
    lesson: 'microprocessor-systems',
    title: 'Wait states for a slow memory',
    description: 'From the clock, the bus-cycle overheads and a chip’s access time, find how many wait states the chip needs.',
    difficulty: 2,
    generate(rng) {
      for (let tries = 0; tries < 200; tries++) {
        const f = rng.pick([4, 5, 8, 10, 16, 20]);
        const T = 1000 / f;
        const over = rng.pick([40, 50, 60, 70, 80]);
        const tacc = rng.pick([70, 90, 100, 120, 150, 200, 250, 300, 350, 450, 550]);
        const q = (tacc - (3 * T - over)) / T;
        if (q <= 0 || Math.abs(q - Math.round(q)) < 0.02) continue;
        const w = Math.ceil(q);
        if (w > 4) continue;
        const avail = 3 * T - over;
        return {
          type: 'numeric',
          q: 'A processor runs at **' + f + ' MHz** with three-clock bus cycles. The address delay, decoder delay and the processor’s data setup time together take **' + over + ' ns** of each cycle. How many wait states does a memory with a **' + tacc + ' ns** access time need?',
          answer: w,
          tolerance: 0,
          calc: [{ expr: '1000/' + f, label: 'Clock period T in ns' }, { expr: '(' + tacc + '-(3*Ans-' + over + '))/Ans', label: 'Wait states', round: 'up' }],
          hint: 'The chip gets 3T minus the overheads; every wait state adds one more T.',
          solution: [
            '$T = 1/' + f + '\\text{ MHz} = ' + s4(T) + '$ ns. Without waiting the chip gets $3 \\times ' + s4(T) + ' - ' + over + ' = ' + s4(avail) + '$ ns.',
            'It needs ' + tacc + ' ns: ' + s4(tacc - avail) + ' ns short, which is ' + s3(q) + ' clock periods.',
            'Round up: **' + w + '** wait state' + (w > 1 ? 's' : '') + ', giving $' + s4(avail + w * T) + '$ ns.',
          ],
        };
      }
      return { type: 'numeric', q: 'A processor runs at 8 MHz with three-clock bus cycles and 70 ns of overheads. How many wait states does a 350 ns memory need?', answer: 1, tolerance: 0, calc: [{ expr: '1000/8' }, { expr: '(350-(3*Ans-70))/Ans', round: 'up' }], solution: ['305 ns available, 350 ns needed: **1** wait state.'] };
    },
  });

  /* ======================================================= microcontrollers */
  EL.exercise({
    id: 'mcu-timer-period',
    subcategory: 'microcontrollers',
    lesson: 'microcontrollers',
    title: 'Timer ticks, overflows and PWM frequency',
    description: 'From the clock, the prescaler and the timer width, find the tick time, the overflow period or the PWM frequency.',
    difficulty: 2,
    generate(rng) {
      const f = rng.pick([1, 4, 8, 12, 16, 20]) * 1e6;
      const N = rng.pick([1, 8, 64, 256, 1024]);
      const bits = rng.pick([8, 8, 16]);
      const top = 2 ** bits;
      const kind = rng.pick(['tick', 'overflow', 'overflow', 'pwm']);
      const fTxt = s4(f / 1e6) + ' MHz';
      const fM = s4(f / 1e6) + '\\text{ MHz}';
      const tick = N / f;
      if (kind === 'tick') {
        const us = tick * 1e6;
        return {
          type: 'numeric',
          q: 'A timer is clocked from a **' + fTxt + '** system clock through a **÷' + N + '** prescaler. How long does one count (tick) take?',
          answer: us, unit: 'µs', tolerance: 0.01,
          calc: { expr: N + '/' + EL.calc.n(f), unit: 's' },
          hint: '$t_{tick} = N/f_{clk}$.',
          solution: ['$t_{tick} = N/f_{clk} = ' + N + '/' + fM + '$ = **' + s4(us) + ' µs**.'],
        };
      }
      if (kind === 'overflow') {
        const T = top * tick;
        const inMs = T >= 1e-3;
        const ans = inMs ? T * 1e3 : T * 1e6;
        return {
          type: 'numeric',
          q: 'A **' + bits + '-bit** timer counts from 0 to ' + (top - 1) + ' and wraps. It is clocked from **' + fTxt + '** through a **÷' + N + '** prescaler. How long is it from one overflow to the next?',
          answer: ans, unit: inMs ? 'ms' : 'µs', tolerance: 0.01,
          calc: { expr: top + '*' + N + '/' + EL.calc.n(f), unit: 's' },
          hint: 'One overflow takes ' + top + ' ticks of N/f each.',
          solution: [
            'Tick: $' + N + '/' + fM + ' = ' + s4(tick * 1e6) + '\\ \\mu$s.',
            'Overflow period: $' + top + ' \\times ' + s4(tick * 1e6) + '\\ \\mu\\text{s}$ = **' + s4(ans) + (inMs ? ' ms' : ' µs') + '**.',
          ],
        };
      }
      const fp = f / (256 * N);
      return {
        type: 'numeric',
        q: 'An **8-bit** timer in fast-PWM mode is clocked from **' + fTxt + '** through a **÷' + N + '** prescaler. What is the PWM frequency?',
        answer: fp, unit: 'Hz', tolerance: 0.01,
        calc: EL.calc.n(f) + '/(256*' + N + ')',
        hint: 'One PWM cycle is one full count of 256 ticks.',
        solution: ['$f_{PWM} = f_{clk}/(256\\,N) = ' + fM + '/(256 \\times ' + N + ')$ = **' + kHz(fp) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'mcu-pwm-duty',
    subcategory: 'microcontrollers',
    lesson: 'microcontrollers',
    title: 'PWM duty cycle and compare value',
    description: 'Convert between an 8-bit timer’s compare value and the PWM duty cycle (D = OCR/256).',
    difficulty: 1,
    generate(rng) {
      if (rng.bool(0.5)) {
        const ocr = rng.int(5, 250);
        const d = (ocr / 256) * 100;
        return {
          type: 'numeric',
          q: 'An 8-bit timer in fast-PWM mode holds its pin high while the count is below the compare value. The compare register holds **' + ocr + '**. What is the duty cycle (use $D = OCR/256$)?',
          answer: d, unit: '%', tolerance: 0.005,
          calc: ocr + '/256*100',
          solution: ['$D = ' + ocr + '/256 = ' + (ocr / 256).toFixed(4) + '$ = **' + s3(d) + ' %**.'],
        };
      }
      const dp = rng.int(3, 97);
      const ocr = Math.round(dp * 2.56);
      return {
        type: 'numeric',
        q: 'An 8-bit timer in fast-PWM mode should give a duty cycle of **' + dp + ' %**. Which whole-number compare value comes closest (use $D = OCR/256$)?',
        answer: ocr, tolerance: 0,
        calc: { expr: dp / 100 + '*256', round: 'nearest' },
        solution: ['$OCR = D \\times 256 = ' + dp / 100 + ' \\times 256 = ' + s4(dp * 2.56) + '$.', 'Nearest whole number: **' + ocr + '** (' + s3((ocr / 256) * 100) + ' %).'],
      };
    },
  });

  EL.exercise({
    id: 'mcu-adc-voltage',
    subcategory: 'microcontrollers',
    lesson: 'microcontrollers',
    title: 'Reading the on-chip ADC',
    description: 'Turn an ADC code into volts, or find the voltage of one step, from the resolution and the reference.',
    difficulty: 1,
    generate(rng) {
      const n = rng.pick([8, 10, 10, 12]);
      const vref = rng.pick([1.1, 2.048, 2.5, 3.3, 5]);
      if (rng.bool(0.3)) {
        const lsb = vref / 2 ** n;
        return {
          type: 'numeric',
          q: 'A **' + n + '-bit** ADC uses a **' + vref + ' V** reference. How many millivolts is one step (1 LSB)?',
          answer: lsb * 1e3, unit: 'mV', tolerance: 0.01,
          calc: { expr: vref + '/2^' + n, unit: 'V' },
          solution: ['1 LSB $= V_{ref}/2^{' + n + '} = ' + vref + '/' + 2 ** n + '$ = **' + s4(lsb * 1e3) + ' mV**.'],
        };
      }
      const code = rng.int(Math.round(2 ** n * 0.05), 2 ** n - 1);
      const v = (code * vref) / 2 ** n;
      return {
        type: 'numeric',
        q: 'A **' + n + '-bit** ADC with a **' + vref + ' V** reference returns the code **' + code + '**. What is the input voltage (use $V = \\text{code} \\times V_{ref}/2^n$)?',
        answer: v, unit: 'V', tolerance: 0.01,
        calc: code + '*' + vref + '/2^' + n,
        solution: ['$V = ' + code + ' \\times ' + vref + '/' + 2 ** n + '$ = **' + s4(v) + ' V**.'],
      };
    },
  });

  /* ======================================================= interfacing */
  EL.exercise({
    id: 'uart-frame-time',
    subcategory: 'microcontrollers',
    lesson: 'mcu-interfacing',
    title: 'UART frames and baud rates',
    description: 'Count the bits in a UART frame and find the frame time, the bytes per second or the time to send a message.',
    difficulty: 1,
    generate(rng) {
      const baud = rng.pick([1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200]);
      const d = rng.pick([7, 8, 8, 8]);
      const par = rng.pick(['none', 'none', 'even', 'odd']);
      const stop = rng.pick([1, 1, 2]);
      const p = par === 'none' ? 0 : 1;
      const n = 1 + d + p + stop;
      const fmtTxt = d + ' data bits, ' + (p ? par + ' parity' : 'no parity') + ', ' + stop + ' stop bit' + (stop > 1 ? 's' : '');
      const baudTxt = baud >= 10000 ? baud.toLocaleString('en-US') : String(baud);   // 9600, but 19,200 and 115,200
      const nTxt = '$n = 1 + ' + d + ' + ' + p + ' + ' + stop + ' = ' + n + '$ bits';
      const kind = rng.pick(['frame', 'rate', 'message']);
      if (kind === 'frame') {
        const t = n / baud;
        const inMs = t >= 1e-3;
        return {
          type: 'numeric',
          q: 'A UART sends frames with ' + fmtTxt + ' at **' + baudTxt + ' baud**. How long does one frame take?',
          answer: inMs ? t * 1e3 : t * 1e6, unit: inMs ? 'ms' : 'µs', tolerance: 0.01,
          calc: { expr: '(1+' + d + '+' + p + '+' + stop + ')/' + baud, unit: 's' },
          hint: 'Count the start bit, the data bits, the parity bit if any, and the stop bits.',
          solution: [nTxt + '.', '$t = ' + n + '/' + baud + '$ = **' + s4(inMs ? t * 1e3 : t * 1e6) + (inMs ? ' ms' : ' µs') + '**.'],
        };
      }
      if (kind === 'rate') {
        const r = baud / n;
        return {
          type: 'numeric',
          q: 'A UART sends frames with ' + fmtTxt + ' at **' + baudTxt + ' baud**, back to back with no idle time. How many bytes per second does it carry?',
          answer: r, tolerance: 0.01,
          calc: baud + '/(1+' + d + '+' + p + '+' + stop + ')',
          solution: [nTxt + ' per byte.', '$' + baud + '/' + n + '$ = **' + s4(r) + '** bytes per second.'],
        };
      }
      const bytes = rng.pick([16, 20, 32, 50, 64, 100, 128]);
      const t = (bytes * n) / baud;
      return {
        type: 'numeric',
        q: 'A microcontroller sends a **' + bytes + '-byte** message over a UART set to ' + fmtTxt + ' at **' + baudTxt + ' baud**, with no gaps. How long does the message take?',
        answer: t * 1e3, unit: 'ms', tolerance: 0.01,
        calc: { expr: bytes + '*(1+' + d + '+' + p + '+' + stop + ')/' + baud, unit: 's' },
        solution: [nTxt + ' per byte, so ' + bytes + ' bytes are ' + bytes * n + ' bits.', '$t = ' + bytes * n + '/' + baud + '$ = **' + s4(t * 1e3) + ' ms**.'],
      };
    },
  });

  EL.exercise({
    id: 'i2c-address-byte',
    subcategory: 'microcontrollers',
    lesson: 'mcu-interfacing',
    title: 'I²C address bytes',
    description: 'Build the byte sent after START from a 7-bit I²C address and the read/write bit, or take one apart.',
    difficulty: 1,
    generate(rng) {
      const a = rng.int(0x08, 0x77);
      const rw = rng.bool(0.5) ? 1 : 0;
      const byte = MK.i2cAddrByte(a, rw);
      const dir = rw ? 'read from' : 'write to';
      if (rng.bool(0.7)) {
        return {
          type: 'text',
          q: 'A device has the 7-bit I²C address **' + M.hex(a, 2) + 'h**. What byte (in hexadecimal) does the controller send after START to **' + dir + '** it?',
          answer: M.hexAnswers(byte, 2).concat([MK.bin(byte, 8)]),
          placeholder: 'e.g. A0',
          calc: { hex: M.hex(a, 2) + '+' + M.hex(a, 2) + (rw ? '+1' : ''), label: rw ? 'Address doubled (shifted left), plus 1 for read' : 'Address doubled (shifted left)' },
          hint: 'The address takes the top seven bits; the last bit is 1 for read, 0 for write.',
          solution: [
            M.hex(a, 2) + 'h = ' + MK.bin(a, 7) + '. Shift it left one place: ' + MK.bin(a << 1, 8) + ' = ' + M.hex(a << 1, 2) + 'h.',
            'Add the R/W bit (' + rw + ' to ' + (rw ? 'read' : 'write') + '): ' + MK.bin4(byte, 8) + ' = **' + M.hex(byte, 2) + 'h**.',
          ],
        };
      }
      return {
        type: 'text',
        q: 'A logic analyzer shows the byte **' + M.hex(byte, 2) + 'h** straight after an I²C START. What is the 7-bit address of the device (in hexadecimal)? (The transfer is a ' + (rw ? 'read' : 'write') + '.)',
        answer: M.hexAnswers(a, 2),
        placeholder: 'e.g. 3C',
        hint: 'Drop the last bit (R/W) and read the top seven bits as a number.',
        solution: [
          M.hex(byte, 2) + 'h = ' + MK.bin4(byte, 8) + '. The last bit, ' + rw + ', is R/W (' + (rw ? 'read' : 'write') + ').',
          'The top seven bits ' + MK.bin(a, 7) + ' = **' + M.hex(a, 2) + 'h** (the byte divided by 2, rounded down).',
        ],
      };
    },
  });

  EL.exercise({
    id: 'mcu-base-resistor',
    subcategory: 'microcontrollers',
    lesson: 'mcu-interfacing',
    title: 'Base resistor for a transistor driver',
    description: 'Choose the base resistor that saturates an NPN transistor switching a relay coil or a lamp from a microcontroller pin.',
    difficulty: 2,
    generate(rng) {
      for (let tries = 0; tries < 100; tries++) {
        const voh = rng.pick([3.3, 5, 5]);
        const beta = rng.pick([10, 15, 20]);
        const coil = rng.bool(0.6);
        let ic, loadTxt, icCalc, icTxt;
        if (coil) {
          const vc = rng.pick([5, 12, 24]);
          const rc = rng.pick({ 5: [55, 70, 100, 125], 12: [120, 160, 240, 400], 24: [320, 480, 640, 1200] }[vc]);
          ic = vc / rc;
          loadTxt = 'a ' + vc + ' V relay whose coil measures ' + rc + ' Ω';
          icCalc = vc + '/' + rc;
          icTxt = '$I_C = ' + vc + '\\text{ V}/' + rc + '\\ \\Omega$ = ';
        } else {
          const ma = rng.pick([50, 80, 100, 120, 150, 200, 250]);
          ic = ma / 1000;
          loadTxt = 'a lamp that draws ' + ma + ' mA';
          icCalc = EL.calc.n(ic);
          icTxt = '$I_C$ = ';
        }
        const ib = ic / beta;
        if (ib > (voh > 4 ? 0.015 : 0.008) || ib < 0.002) continue;
        const rb = (voh - 0.7) / ib;
        return {
          type: 'numeric',
          q: 'A **' + voh + ' V** microcontroller pin switches ' + loadTxt + ' through an NPN transistor. For a hard switch you choose a forced β of **' + beta + '**; take $V_{BE}$ = 0.7 V. What base resistor is needed?',
          answer: rb, unit: 'Ω', tolerance: 0.02,
          calc: [{ expr: icCalc, label: 'Load current', unit: 'A' }, { expr: 'Ans/' + beta, label: 'Base current', unit: 'A' }, { expr: '(' + voh + '-0.7)/Ans', label: 'Base resistor', unit: 'Ω' }],
          hint: '$I_B = I_C/\\beta_{forced}$, then $R_B = (V_{OH} - V_{BE})/I_B$.',
          solution: [
            icTxt + s3(ic * 1e3) + ' mA.',
            '$I_B = ' + s3(ic * 1e3) + '/' + beta + ' = ' + s3(ib * 1e3) + '$ mA — within the pin’s rating.',
            '$R_B = (' + voh + ' - 0.7)/' + s3(ib * 1e3) + '\\text{ mA}$ = **' + ohms(rb) + '**. In practice take the next lower E12 value, ' + ohms(e12Down(rb)) + ', for a little extra base current.',
          ],
        };
      }
      return { type: 'numeric', q: 'A 5 V pin switches a 75 mA relay coil through an NPN transistor with a forced β of 15 and $V_{BE}$ = 0.7 V. What base resistor is needed?', answer: 860, unit: 'Ω', tolerance: 0.02, calc: [{ expr: '0.075/15' }, { expr: '(5-0.7)/Ans' }], solution: ['$I_B$ = 5 mA; $R_B = 4.3/0.005$ = **860 Ω**.'] };
    },
  });

  /* ======================================================= displays */
  const COLOURS = [['red', 2.0], ['red', 1.9], ['orange', 2.1], ['yellow', 2.1], ['yellow-green', 2.2], ['blue', 3.1], ['white', 3.2], ['true-green', 3.0]];

  EL.exercise({
    id: 'display-segment-resistor',
    subcategory: 'combinational',
    lesson: 'displays',
    title: 'LED and segment resistors',
    description: 'Find the series resistor for an LED indicator or a display segment, including any transistor drop.',
    difficulty: 1,
    generate(rng) {
      for (let tries = 0; tries < 100; tries++) {
        const [col, vf] = rng.pick(COLOURS);
        const vs = rng.pick([3.3, 5, 5, 5]);
        const ma = rng.pick([2, 4, 5, 8, 10, 15, 20]);
        const seg = rng.bool(0.5);
        const vd = seg ? rng.pick([0.1, 0.2]) : 0;
        if (vs - vf - vd < 0.5) continue;
        const r = (vs - vf - vd) / (ma / 1000);
        const q = seg
          ? 'A segment of a **' + col + '** seven-segment display ($V_F$ = ' + vf + ' V) is driven from a **' + vs + ' V** output, and its digit’s common pin is switched by a transistor that drops **' + vd + ' V**. What series resistor gives **' + ma + ' mA**?'
          : 'A **' + vs + ' V** logic output lights a **' + col + '** LED ($V_F$ = ' + vf + ' V). What series resistor gives **' + ma + ' mA**?';
        return {
          type: 'numeric',
          q,
          answer: r, unit: 'Ω', tolerance: 0.02,
          calc: '(' + vs + '-' + vf + (vd ? '-' + vd : '') + ')/' + EL.calc.n(ma / 1000),
          hint: 'The resistor takes whatever voltage is left after the LED' + (seg ? ' and the transistor' : '') + '.',
          solution: [
            'Voltage across the resistor: $' + vs + ' - ' + vf + (vd ? ' - ' + vd : '') + ' = ' + s3(vs - vf - vd) + '$ V.',
            '$R = ' + s3(vs - vf - vd) + '/' + ma + '\\text{ mA}$ = **' + ohms(r) + '**; the nearest E12 value is ' + ohms(e12Near(r)) + '.',
          ],
        };
      }
      return { type: 'numeric', q: 'A 5 V output lights a red LED ($V_F$ = 2.0 V). What series resistor gives 10 mA?', answer: 300, unit: 'Ω', tolerance: 0.02, calc: '(5-2.0)/10e-3', solution: ['$R = 3/0.01$ = **300 Ω**.'] };
    },
  });

  EL.exercise({
    id: 'display-multiplex-timing',
    subcategory: 'combinational',
    lesson: 'displays',
    title: 'Multiplexed display timing and currents',
    description: 'For N multiplexed digits find the time per digit, the duty cycle, the peak segment current or the current in a digit driver.',
    difficulty: 2,
    generate(rng) {
      const N = rng.int(2, 8);
      const f = rng.pick([50, 60, 80, 100, 120, 150, 200, 250]);
      const avg = rng.pick([1, 2, 2.5, 3, 4, 5]);
      const kind = rng.pick(['time', 'time', 'duty', 'peak', 'digit']);
      if (kind === 'time') {
        const t = 1 / (N * f);
        return {
          type: 'numeric',
          q: 'A display multiplexes **' + N + ' digits** with a refresh rate of **' + f + ' Hz** (complete cycles through all the digits per second). How long is each digit lit in each cycle?',
          answer: t * 1e3, unit: 'ms', tolerance: 0.01,
          calc: { expr: '1/(' + N + '*' + f + ')', unit: 's' },
          hint: '$t_{digit} = 1/(N f_{refresh})$.',
          solution: ['One cycle lasts $1/' + f + '$ s = ' + s4(1000 / f) + ' ms and is shared by ' + N + ' digits.', '$t_{digit} = 1/(' + N + ' \\times ' + f + ')$ = **' + s4(t * 1e3) + ' ms**.'],
        };
      }
      if (kind === 'duty') {
        return {
          type: 'numeric',
          q: 'A display multiplexes **' + N + ' digits** at ' + f + ' Hz. What is the duty cycle of each digit, in percent?',
          answer: 100 / N, unit: '%', tolerance: 0.01,
          calc: '100/' + N,
          solution: ['Each digit is on for one slot out of ' + N + ': $D = 1/' + N + '$ = **' + s3(100 / N) + ' %** (the refresh rate does not matter).'],
        };
      }
      if (kind === 'peak') {
        return {
          type: 'numeric',
          q: 'A **' + N + '-digit** multiplexed display should look as bright as a steady **' + avg + ' mA** per segment. What current must a segment carry while its digit is on?',
          answer: N * avg, unit: 'mA', tolerance: 0.01,
          calc: { expr: N + '*' + EL.calc.n(avg / 1000), unit: 'A' },
          hint: 'Each digit is lit 1/N of the time, so it needs N times the average current.',
          solution: ['$I_{peak} = N\\,I_{avg} = ' + N + ' \\times ' + avg + '$ mA = **' + s3(N * avg) + ' mA**.'],
        };
      }
      const segs = rng.pick([7, 8]);
      const pk = N * avg;
      return {
        type: 'numeric',
        q: 'A **' + N + '-digit** multiplexed display runs each segment at **' + pk + ' mA** peak. What is the most current a digit’s common-cathode transistor must carry, when the digit shows “8' + (segs === 8 ? '.”' : '”') + ' (' + segs + ' segments lit)?',
        answer: segs * pk, unit: 'mA', tolerance: 0.01,
        calc: { expr: segs + '*' + EL.calc.n(pk / 1000), unit: 'A' },
        solution: ['All ' + segs + ' segment currents return through the common pin: $' + segs + ' \\times ' + pk + '$ mA = **' + s3(segs * pk) + ' mA** — far too much for a microcontroller pin, so a transistor switches it.'],
      };
    },
  });

  EL.exercise({
    id: 'display-ca-pattern',
    subcategory: 'combinational',
    lesson: 'displays',
    title: 'Seven-segment patterns as bytes',
    description: 'Write the byte a microcontroller sends to a common-anode or common-cathode display for a digit (bit 0 = a … bit 6 = g, bit 7 = dp).',
    difficulty: 2,
    generate(rng) {
      const ch = String(rng.int(0, 9));
      const ca = rng.bool(0.5);
      const lit = MK.SEG7[ch];
      const v = MK.segByte(ch, ca);
      const ans = M.hexAnswers(v, 2).concat([MK.bin(v, 8)]);
      const segList = lit.split('').sort().join(', ');
      return {
        type: 'text',
        q: 'A microcontroller port drives a **' + (ca ? 'common-anode' : 'common-cathode') + '** seven-segment display directly: bit 0 → segment a, bit 1 → b, … bit 6 → g, bit 7 → dp (kept off). What byte, in hexadecimal, shows the digit **' + ch + '**? (6 and 9 are drawn with their tails.)',
        answer: ans,
        placeholder: 'e.g. 3F',
        calc: { base: 'bin', value: MK.bin(v, 8), to: 'hex' },
        hint: ca ? 'Common anode: a segment lights when its bit is 0, and the decimal point stays off with a 1.' : 'Common cathode: a segment lights when its bit is 1.',
        solution: [
          'The digit ' + ch + ' lights segments ' + segList + '.',
          'Active-high pattern (dp g f e d c b a): ' + MK.bin4(MK.segByte(ch, false), 8) + ' = ' + M.hex(MK.segByte(ch, false), 2) + 'h.',
          ca ? 'Common anode needs the opposite levels, so invert every bit (dp becomes 1 = off): ' + MK.bin4(v, 8) + ' = **' + M.hex(v, 2) + 'h**.' : 'Common cathode uses it as it is: **' + M.hex(v, 2) + 'h**.',
        ],
      };
    },
  });
})();
