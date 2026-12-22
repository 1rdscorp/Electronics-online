/* Digital → Microcontrollers — lesson: Microcontrollers: a computer on one chip */
(function () {
  'use strict';
  const R = String.raw;
  const MK = EL.mcuKit;
  const F = MK.fig;

  /* What sits inside a microcontroller. */
  function mcuFig() {
    const b = F(680, 320, 'Block diagram of a microcontroller: one chip holds a CPU core, flash program memory, SRAM data memory and EEPROM, joined by internal buses to six peripheral blocks: general-purpose I/O ports, timers with PWM, an analog-to-digital converter, serial interfaces (UART, SPI, I2C), an interrupt controller, and the watchdog, clock and reset circuits. Pins line the edges of the chip.');
    const C = b.C;
    for (let i = 0; i < 18; i++) {
      const x = 56 + i * 33.4;
      b.line(x, 9, x, 24, { c: C.metal, w: 4.5, cap: 'butt' });
      b.line(x, 296, x, 311, { c: C.metal, w: 4.5, cap: 'butt' });
    }
    b.rect(30, 24, 620, 272, { fill: C.panel, c: C.ink, w: 2, r: 12 });
    const box = (x, y, w, h, a, sub, col) => b.block(x, y, w, h, a, sub, { c: col, fill: C.page });
    b.line(54, 146, 626, 146, { c: C.digital, w: 4.5 });
    b.text(150, 136, 'internal buses', { a: 'l', sz: 12, c: C.digital });
    [[54, 160, 'CPU core', 'ALU, registers, PC', C.ink], [232, 124, 'flash', 'the program', C.good], [374, 124, 'SRAM', 'variables, stack', C.digital], [516, 110, 'EEPROM', 'settings', C.field]].forEach(([x, w, a, sub, col]) => {
      b.line(x + w / 2, 112, x + w / 2, 146, { c: C.digital, w: 2.4 });
      box(x, 44, w, 68, a, sub, col);
    });
    const per = [['GPIO', 'ports', C.analog], ['timers', 'and PWM', C.analog], ['ADC', 'analog in', C.analog], ['UART', 'SPI, I²C', C.analog], ['interrupt', 'controller', C.warn], ['watchdog', 'clock, reset', C.bad]];
    per.forEach(([a, sub, col], i) => {
      const x = 54 + i * 97.6;
      b.line(x + 42, 146, x + 42, 180, { c: C.digital, w: 2.4 });
      if (i < 4) b.line(x + 42, 246, x + 42, 296, { c: C.muted, w: 1.6, dash: '4 4' });
      box(x, 180, 84, 66, a, sub, col);
    });
    return b.svg();
  }

  /* Harvard and von Neumann side by side. */
  function harvardFig() {
    const b = F(740, 250, 'Left: a Harvard machine. The CPU sits between two memories, each on its own bus: flash holding the program on one side, SRAM holding the data on the other, so an instruction can be fetched while data is read or written. Right: a von Neumann machine. The CPU has one bus to one memory whose address space holds both the program and the data, so fetches and data accesses take turns.');
    const C = b.C;
    b.panel(10, 10, 355, 230, 'Harvard: two memories, two buses');
    b.block(26, 68, 84, 84, 'flash', 'program', { c: C.good });
    b.block(146, 68, 84, 84, 'CPU', null, { sz: 15 });
    b.block(266, 68, 84, 84, 'SRAM', 'data', { c: C.digital });
    b.arrow(110, 110, 146, 110, { c: C.good, w: 4, head: 11 });
    b.arrow(230, 110, 266, 110, { c: C.digital, w: 4, head: 11, both: true });
    b.text(128, 174, 'program bus', { sz: 12, c: C.good });
    b.text(248, 174, 'data bus', { sz: 12, c: C.digital });
    b.text(24, 207, 'The next instruction is fetched while the', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(24, 224, 'current one reads or writes data.', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.panel(375, 10, 355, 230, 'Von Neumann: one memory, one bus');
    b.block(399, 68, 84, 84, 'CPU', null, { sz: 15 });
    b.rect(563, 56, 140, 54, { fill: C.good, fop: 0.16, c: C.good, w: 1.8 });
    b.rect(563, 110, 140, 54, { fill: C.digital, fop: 0.16, c: C.digital, w: 1.8 });
    b.text(633, 88, 'program', { sz: 13, b: 2, c: C.good });
    b.text(633, 142, 'data', { sz: 13, b: 2, c: C.digital });
    b.arrow(483, 110, 563, 110, { c: C.ink, w: 4, head: 11, both: true });
    b.text(523, 96, 'one bus', { sz: 12 });
    b.text(633, 184, 'one address space', { sz: 12, b: 0, c: C.muted });
    b.text(389, 207, 'Instruction fetches and data accesses', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(389, 224, 'take turns on the bus.', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* Setting, clearing and testing one bit of a register with a mask. */
  function bitOpsFig() {
    const b = F(760, 252, 'Three bit operations on a register that holds 0100 0110. Set: OR with the mask 0010 0000 gives 0110 0110, bit 5 becomes 1 and the other bits stay. Clear: AND with the inverted mask 1101 1111 gives 0100 0110 again, bit 5 becomes 0 and the other bits stay. Test: AND with the mask 0000 0100 gives 0000 0100, which is not zero, so bit 2 is 1.');
    const C = b.C;
    const ops = [
      { code: 'PORTB |= (1 << 5);', sub: 'sets bit 5, keeps the rest', reg: 'PORTB', a: 0x46, m: 0x20, op: 'OR', res: 0x46 | 0x20, bit: 5, note: 'bit 5 is now 1' },
      { code: 'PORTB &= ~(1 << 5);', sub: 'clears bit 5, keeps the rest', reg: 'PORTB', a: 0x66, m: ~0x20 & 0xff, op: 'AND', res: 0x66 & ~0x20, bit: 5, note: 'bit 5 is now 0' },
      { code: 'PINB & (1 << 2)', sub: 'tests bit 2', reg: 'PINB', a: 0x46, m: 0x04, op: 'AND', res: 0x46 & 0x04, bit: 2, note: 'not zero, so bit 2 is 1' },
    ];
    ops.forEach((o, k) => {
      const x = 10 + k * 250;
      b.panel(x, 10, 240, 232);
      b.text(x + 14, 33, o.code, { a: 'l', sz: 13, mono: 1 });
      b.text(x + 14, 51, o.sub, { a: 'l', sz: 12, b: 0, c: C.muted });
      const idx = 7 - o.bit;
      const row = (y, v, label, strong) => {
        const r = b.cells(x + 76, y, MK.bin(v, 8).split(''), { w: 19, h: 28, group: 4, gap: 4, size: 15, fill: () => 'none', stroke: (i) => (i === idx ? C.accent : C.line), color: (i) => (i === idx ? C.accent : strong ? C.ink : C.muted) });
        b.text(x + 69, y + 19, label, { a: 'r', sz: 12, b: strong ? 1 : 0, c: strong ? C.ink : C.muted });
        return r;
      };
      const r = row(82, o.a, o.reg, true);
      r.cx.forEach((cx, i) => b.text(cx, 76, String(7 - i), { sz: 11.5, mono: 1, b: 0, c: i === idx ? C.accent : C.muted }));
      b.rect(r.cx[idx] - 11.5, 62, 23, 142, { fill: C.accent, fop: 0.1, c: 'none', w: 0, r: 6 });
      row(118, o.m, o.op + ' mask', false);
      b.line(x + 14, 154, x + 228, 154, { c: C.ink, w: 1.5 });
      row(164, o.res, 'result', true);
      b.text(x + 154, 226, o.note, { sz: 12.5, c: C.accent });
    });
    return b.svg();
  }

  /* One GPIO pin: direction, output latch, pull-up and Schmitt input. */
  function pinFig() {
    const b = F(720, 304, 'One general-purpose I/O pin. A DDR bit enables a tri-state output driver that copies the PORT bit to the pin. When the pin is an input and the PORT bit is 1, a switch connects a pull-up resistor from VCC to the pin. The pin also feeds a Schmitt-trigger input buffer whose output is read through the PIN register. Two clamp diodes protect the pin against voltages above VCC or below ground.');
    const C = b.C;
    const reg = (y, name, note) => {
      b.rect(16, y, 122, 44, { fill: C.page, c: C.digital, w: 1.8, r: 5 });
      b.text(77, y + 19, name, { sz: 13, b: 2, mono: 1, c: C.digital });
      b.text(77, y + 35, note, { sz: 11.5, b: 0, c: C.muted });
    };
    const yP = 150, yI = 246;
    reg(40, 'DDR bit', '1 = output');
    reg(yP - 22, 'PORT bit', 'output value');
    reg(yI - 22, 'PIN bit', 'read the pin');
    // output driver
    b.line(138, yP, 286, yP);
    const d = b.buf(286, yP, { w: 52, h: 27, c: C.analog });
    b.wire([[138, 62], [312, 62], [312, yP - 14]]);
    b.text(320, 84, 'enable', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.text(312, yP + 46, 'output driver', { sz: 12, c: C.analog });
    b.line(d.out[0], yP, 612, yP);
    // pin pad
    b.rect(612, yP - 16, 36, 32, { fill: C.metal, c: C.ink, w: 1.6, r: 3 });
    b.line(648, yP, 706, yP, { w: 2.6 });
    b.text(630, yP - 25, 'pin', { sz: 13, b: 2 });
    // supply rail
    b.line(440, 30, 590, 30, { c: C.pos, w: 2.6 });
    b.text(515, 21, 'VCC', { sz: 12.5, c: C.pos });
    // pull-up and its switch
    b.res(474, 30, 474, 88, { len: 36 });
    b.sw(474, 88, 474, yP, { open: true });
    b.text(460, 62, 'pull-up', { a: 'r', sz: 11.5, b: 0, c: C.muted });
    b.text(452, 112, 'on when the pin is an', { a: 'r', sz: 11.5, b: 0, c: C.muted });
    b.text(452, 127, 'input and PORT = 1', { a: 'r', sz: 11.5, b: 0, c: C.muted });
    // clamp diodes
    b.diode(548, yP, 548, 30, { s: 8 });
    b.diode(548, yP + 68, 548, yP, { s: 8 });
    b.gnd(548, yP + 68);
    b.text(563, yP + 44, 'clamp', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.text(563, yP + 59, 'diodes', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.dot(474, yP);
    b.dot(548, yP);
    // input path
    b.wire([[474, yP], [474, yI], [384, yI]]);
    const s = b.buf(384, yI, { left: true, w: 48, h: 24, c: C.digital });
    b.path('M356,' + (yI + 6) + ' h9 v-12 h9 M361,' + (yI + 6) + ' h9 v-12 h-9', { c: C.digital, w: 1.4 });
    b.line(s.out[0], yI, 138, yI);
    b.text(360, yI + 46, 'Schmitt-trigger input', { sz: 12, c: C.digital });
    return b.svg();
  }

  /* The circuit that the C listing assumes: an LED on PB5, a button on PB2 with the internal pull-up. */
  function ledButtonFig() {
    const b = F(740, 300, 'The circuit for the program, drawn twice. An LED with a 330 ohm resistor goes from pin PB5 to ground, and a push-button goes from pin PB2 to ground; inside the microcontroller a pull-up resistor connects PB2 to VCC. Left, button released: the pull-up holds PB2 high, the program reads 1 and drives PB5 low, so the LED is off. Right, button pressed: PB2 is connected to ground, the program reads 0 and drives PB5 high, so the LED lights.');
    const C = b.C;
    const half = (x0, pressed) => {
      b.panel(x0, 10, 355, 280, pressed ? 'Button pressed' : 'Button released');
      b.rect(x0 + 18, 50, 124, 196, { fill: C.panel, c: C.digital, w: 1.8, r: 6 });
      b.text(x0 + 30, 72, 'MCU', { a: 'l', sz: 13, b: 2, c: C.digital });
      const xp = x0 + 142, y5 = 96, y2 = 196, xl = x0 + 262;
      b.text(xp - 8, y5 - 8, 'PB5', { a: 'r', sz: 12, mono: 1 });
      b.text(xp - 8, y2 - 8, 'PB2', { a: 'r', sz: 12, mono: 1 });
      // internal pull-up
      b.rail(x0 + 62, 124, 'VCC', { w: 14 });
      b.res(x0 + 62, 124, x0 + 62, y2, { len: 36 });
      b.wire([[x0 + 62, y2], [xp, y2]]);
      b.text(x0 + 76, 164, 'pull-up', { a: 'l', sz: 11.5, b: 0, c: C.muted });
      // LED branch
      b.res(xp, y5, x0 + 232, y5, { len: 44 });
      b.text(x0 + 187, y5 - 14, '330 Ω', { sz: 12, b: 0, c: C.muted });
      b.wire([[x0 + 232, y5], [xl, y5]]);
      b.led(xl, y5, xl, y5 + 56, { on: pressed, side: -1 });
      b.gnd(xl, y5 + 56);
      b.text(x0 + 187, y5 + 22, pressed ? 'PB5 = 1' : 'PB5 = 0', { sz: 12, mono: 1, c: pressed ? C.good : C.muted });
      b.text(xl + 34, y5 + 62, pressed ? 'LED on' : 'LED off', { a: 'l', sz: 12.5, c: pressed ? C.bad : C.muted });
      if (pressed) b.flow(x0 + 248, y5, 1, 0);
      // button branch
      b.wire([[xp, y2], [xl, y2]]);
      b.btn(xl, y2, xl, y2 + 54, { pressed, side: -1 });
      b.gnd(xl, y2 + 54);
      b.text(x0 + 200, y2 - 9, pressed ? 'reads 0' : 'reads 1', { sz: 12, mono: 1, c: pressed ? C.muted : C.good });
      b.text(xl + 34, y2 + 31, pressed ? 'closed' : 'open', { a: 'l', sz: 12.5, c: C.muted, b: 0 });
    };
    half(10, false);
    half(375, true);
    return b.svg();
  }

  /* Three ways to set a timer's period: overflow, clear on compare, preload (8-bit, 4 µs per tick). */
  function timerModesFig() {
    const tick = 64 / 16e6 * 1e3; // ms per tick: 16 MHz, prescaler 64
    const b = F(760, 290, 'Three ways to set the period of an 8-bit timer that ticks every 4 microseconds, each drawn as the count against time. Overflow: the count climbs from 0 to 255 and wraps, every 256 ticks, 1.024 milliseconds. Clear on compare with OCR equal to 99: the count restarts at 0 after reaching 99, every 100 ticks, 0.4 milliseconds. Preload with 156: the count starts at 156 after each overflow and climbs to 255, also every 100 ticks, 0.4 milliseconds.');
    const C = b.C;
    const modes = [
      { title: 'Overflow', sub: 'counts 0 to 255, then wraps', lo: 0, hi: 255, note: '256 ticks' },
      { title: 'Clear on compare', sub: 'restarts at 0 after reaching OCR', lo: 0, hi: 99, mark: [99, 'OCR = 99'], note: 'OCR + 1 = 100 ticks' },
      { title: 'Preload', sub: 'reloaded with 156 at each overflow', lo: 156, hi: 255, mark: [156, 'preload 156'], note: '256 − 156 = 100 ticks' },
    ];
    modes.forEach((m, k) => {
      const px = 10 + k * 250;
      b.panel(px, 10, 240, 270, m.title, { sub: m.sub });
      const tMax = 2.2;
      const X = (t) => px + 44 + (t / tMax) * 182;
      const Y = (c) => 226 - (c / 255) * 126;
      [0, 255].forEach((c) => {
        b.line(X(0), Y(c), X(tMax), Y(c), { c: C.grid, w: 1 });
        b.text(X(0) - 7, Y(c) + 4, String(c), { a: 'r', sz: 11.5, mono: 1, b: 0, c: C.muted });
      });
      b.line(X(0), Y(0), X(tMax), Y(0), { c: C.muted, w: 1.5 });
      b.line(X(0), Y(0), X(0), Y(255) - 8, { c: C.muted, w: 1.5 });
      [0, 1, 2].forEach((t) => {
        b.line(X(t), Y(0), X(t), Y(0) + 4, { c: C.muted, w: 1.5 });
        b.text(X(t), Y(0) + 18, t ? t + ' ms' : '0', { sz: 11.5, mono: 1, b: 0, c: C.muted });
      });
      if (m.mark) {
        b.line(X(0), Y(m.mark[0]), X(tMax), Y(m.mark[0]), { c: C.analog, w: 1.5, dash: '5 4' });
        b.text(X(tMax), Y(m.mark[0]) + (m.lo ? 16 : -7), m.mark[1], { a: 'r', sz: 11.5, c: C.analog });
      }
      const period = (m.hi - m.lo + 1) * tick;
      const pts = [];
      for (let t0 = 0; t0 < tMax; t0 += period) {
        const t1 = Math.min(t0 + period, tMax);
        pts.push([X(t0), Y(m.lo)], [X(t1), Y(m.lo + ((t1 - t0) / period) * (m.hi - m.lo + 1))]);
      }
      b.wire(pts, { c: C.accent, w: 2.2 });
      b.dim(X(0), X(period), 88, null, { c: C.ink });
      b.text(k ? X(period) + 8 : X(period / 2), k ? 92 : 80, (Math.round(period * 1000) / 1000) + ' ms', { a: k ? 'l' : undefined, sz: 12, c: C.ink });
      b.text(px + 120, 268, m.note, { sz: 12, b: 0, c: C.muted });
    });
    return b.svg();
  }

  /* An ADC reading against the input voltage: the whole range and a zoom on the first steps (10 bits, 5 V). */
  function adcFig() {
    const n = 10, vref = 5, lsb = vref / Math.pow(2, n);
    const b = F(740, 300, 'Transfer curve of a 10-bit analog-to-digital converter with a 5 volt reference. Left, the whole range: the code rises in a straight line from 0 at 0 volts to 1023 just below 5 volts; 2.5 volts gives the code 512. Right, a zoom on the first 25 millivolts: the code is a staircase that goes up by one every 4.88 millivolts, so any voltage inside one step gives the same code.');
    const C = b.C;
    b.panel(10, 10, 345, 280, 'The whole range', { sub: '10 bits, 5 V reference: 1024 steps' });
    const P = b.axes({ x: 76, y: 78, w: 250, h: 160 }, { x0: 0, x1: 5, y0: 0, y1: 1100, xt: [0, 1, 2, 3, 4, 5], yt: [0, 256, 512, 768, 1023], xl: 'input voltage, V', yl: 'code' });
    b.curve((v) => Math.min(Math.pow(2, n) - 1, Math.floor(v / lsb)), P, 0, 5, { c: C.accent, n: 400 });
    b.wire([[P.X(2.5), P.Y(0)], [P.X(2.5), P.Y(512)], [P.X(0), P.Y(512)]], { c: C.analog, w: 1.5, dash: '4 4' });
    b.dot(P.X(2.5), P.Y(512), { c: C.analog, r: 4 });
    b.text(P.X(2.5) + 9, P.Y(512) + 16, '2.5 V reads 512', { a: 'l', sz: 12, c: C.analog });
    b.text(P.X(5) - 4, P.Y(1023) - 9, '1023 at 4.995 V', { a: 'r', sz: 12, c: C.accent });
    b.panel(365, 10, 365, 280, 'Zoom on the first steps', { sub: '1 step = 5 V / 1024 = 4.88 mV' });
    const Q = b.axes({ x: 416, y: 78, w: 290, h: 160 }, { x0: 0, x1: 25, y0: 0, y1: 5.5, xt: [0, 5, 10, 15, 20, 25], yt: [0, 1, 2, 3, 4, 5], xl: 'input voltage, mV', yl: 'code' });
    const pts = [];
    for (let k = 0; k * lsb * 1000 < 25; k++) pts.push([Q.X(k * lsb * 1000), Q.Y(k)], [Q.X(Math.min(25, (k + 1) * lsb * 1000)), Q.Y(k)]);
    b.wire([[Q.X(0), Q.Y(0)], [Q.X(25), Q.Y(25 / (lsb * 1000))]], { c: C.muted, w: 1.4, dash: '4 4' });
    b.wire(pts, { c: C.accent, w: 2.4 });
    b.dim(Q.X(2 * lsb * 1000), Q.X(3 * lsb * 1000), Q.Y(2) + 14, '4.88 mV', { c: C.analog, below: true, b: 1 });
    b.text(Q.X(12.4), Q.Y(4.6), 'every voltage on one', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.text(Q.X(12.4), Q.Y(4.6) + 16, 'step reads the same', { a: 'r', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* Timeline of an interrupt. */
  function irqFig() {
    const b = F(720, 200, 'Timeline of an interrupt: the main program runs until a timer sets its flag; the CPU finishes the current instruction, saves the return address on the stack and jumps through the vector table to the interrupt service routine, which runs and ends with a return-from-interrupt instruction; the main program then carries on where it stopped.');
    const C = b.C;
    const yM = 66, yI = 144;
    b.text(14, yM + 5, 'main', { a: 'l', sz: 13, b: 2, c: C.digital });
    b.text(14, yI + 5, 'ISR', { a: 'l', sz: 13, b: 2, c: C.warn });
    b.line(84, yM, 296, yM, { c: C.digital, w: 7 });
    b.line(296, yM, 336, yI, { c: C.muted, w: 1.8, dash: '5 4' });
    b.line(336, yI, 520, yI, { c: C.warn, w: 7 });
    b.line(520, yI, 556, yM, { c: C.muted, w: 1.8, dash: '5 4' });
    b.line(556, yM, 706, yM, { c: C.digital, w: 7 });
    b.arrow(296, 24, 296, yM - 10, { c: C.bad, w: 2 });
    b.text(296, 17, 'flag set', { sz: 12.5, c: C.bad });
    b.text(184, yM - 14, 'program running', { sz: 12, c: C.digital });
    b.text(634, yM - 14, 'carries on where it stopped', { sz: 12, c: C.digital });
    ['finish the instruction,', 'push the return address,', 'jump through the vector'].forEach((t, i) => b.text(300, yM + 28 + i * 15, t, { a: 'r', sz: 11.5, b: 0, c: C.muted }));
    b.text(552, yM + 42, 'return from interrupt:', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.text(552, yM + 57, 'pop the return address', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.text(428, yI + 26, 'service routine: short and quick', { sz: 12, c: C.warn });
    return b.svg();
  }

  /* The watchdog counter: kicked regularly, then the program hangs and the counter reaches the timeout. */
  function watchdogFig() {
    const timeout = 2, kick = 0.5, hang = 3.2, tEnd = 8;
    const b = F(720, 270, 'The count of a watchdog timer with a 2 second timeout against time. While the program runs it kicks the watchdog every half second, so the count keeps falling back to zero and never gets near the timeout. At 3.2 seconds the program hangs and the kicks stop; the count climbs until it reaches the timeout at 5 seconds, the watchdog resets the chip, and the restarted program kicks it regularly again.');
    const C = b.C;
    const X = (t) => 84 + t * 76;
    const Y = (c) => 204 - (c / timeout) * 130;
    const last = Math.floor(hang / kick) * kick;
    const reset = last + timeout;
    b.rect(X(hang), Y(timeout) - 14, X(reset) - X(hang), 204 - Y(timeout) + 14, { fill: C.bad, fop: 0.1, c: 'none', w: 0 });
    b.line(X(0), Y(timeout), X(tEnd), Y(timeout), { c: C.bad, w: 1.6, dash: '6 4' });
    b.text(X(0) + 6, Y(timeout) - 7, 'timeout: 2 s', { a: 'l', sz: 12, c: C.bad });
    b.line(X(0), 204, X(tEnd), 204, { c: C.muted, w: 1.5 });
    b.line(X(0), 204, X(0), Y(timeout) - 22, { c: C.muted, w: 1.5 });
    for (let t = 0; t <= tEnd; t++) {
      b.line(X(t), 204, X(t), 209, { c: C.muted, w: 1.5 });
      b.text(X(t), 224, t + ' s', { sz: 11.5, mono: 1, b: 0, c: C.muted });
    }
    b.text(X(0) - 10, Y(0) + 4, '0', { a: 'r', sz: 11.5, mono: 1, b: 0, c: C.muted });
    b.text(14, 30, 'watchdog', { a: 'l', sz: 12 });
    b.text(14, 46, 'count', { a: 'l', sz: 12 });
    // the count: back to zero at every kick, and at the reset
    const pts = [[X(0), Y(0)]];
    const kicks = [];
    for (let t = kick; t <= last + 1e-9; t += kick) kicks.push(t);
    for (let t = reset + kick; t <= tEnd + 1e-9; t += kick) kicks.push(t);
    let t0 = 0;
    kicks.concat([reset]).sort((p, q) => p - q).forEach((t) => {
      pts.push([X(t), Y(t - t0)], [X(t), Y(0)]);
      t0 = t;
    });
    pts.push([X(tEnd), Y(tEnd - t0)]);
    b.wire(pts, { c: C.accent, w: 2.2 });
    kicks.forEach((t) => b.poly([[X(t), 198], [X(t) - 4, 190], [X(t) + 4, 190]], { fill: C.good, c: 'none', w: 0 }));
    b.text(X(1.75), 252, 'the main loop kicks the watchdog', { sz: 12, c: C.good });
    b.text((X(hang) + X(reset)) / 2 + 6, 252, 'program hung: no kicks', { sz: 12, c: C.bad });
    b.arrow(X(reset), Y(timeout) - 30, X(reset), Y(timeout) - 5, { c: C.bad, w: 2 });
    b.text(X(reset), Y(timeout) - 36, 'the watchdog resets the chip', { sz: 12.5, c: C.bad });
    b.text(X(6.75), 252, 'running again', { sz: 12, c: C.good });
    return b.svg();
  }

  /* The coin-cell example: where the average current comes from. */
  function powerFig() {
    const iAct = 2000, iSleep = 5; // µA
    const b = F(720, 262, 'The coin-cell example to scale. In each second the sensor is awake for 10 milliseconds at 2 milliamps, a sliver one hundredth of the bar wide, and asleep for 990 milliseconds at 5 microamps. Yet the awake sliver contributes 20 microamps to the average and the long sleep only 4.95, about 25 microamps in all. With the awake time halved to 5 milliseconds the shares are 10 and 4.975 microamps, about 15 in all.');
    const C = b.C;
    const x0 = 128, x1 = 700;
    // one second, to scale
    b.text(14, 62, 'one second', { a: 'l', sz: 12.5 });
    b.rect(x0, 44, x1 - x0, 28, { fill: C.digital, fop: 0.12, c: C.digital, w: 1.6 });
    b.rect(x0, 44, (x1 - x0) * 0.01, 28, { fill: C.analog, c: C.analog, w: 1.6 });
    b.text((x0 + x1) / 2, 63, 'asleep 990 ms at 5 µA', { sz: 12.5, c: C.digital });
    b.line(x0 + 3, 40, x0 + 3, 28, { c: C.analog, w: 1.6 });
    b.text(x0, 22, 'awake 10 ms at 2 mA', { a: 'l', sz: 12.5, c: C.analog });
    // average current: the two shares
    const X = (uA) => x0 + (uA / 30) * (x1 - x0);
    const bar = (y, d, label) => {
      const a = iAct * d, s = iSleep * (1 - d);
      b.text(14, y + 19, label, { a: 'l', sz: 12.5 });
      b.rect(X(0), y, X(a) - X(0), 28, { fill: C.analog, fop: 0.22, c: C.analog, w: 1.6 });
      b.rect(X(a), y, X(a + s) - X(a), 28, { fill: C.digital, fop: 0.12, c: C.digital, w: 1.6 });
      b.text((X(0) + X(a)) / 2, y + 19, '2 mA × ' + d * 100 + ' % = ' + a + ' µA', { sz: 12.5, c: C.analog });
      b.text((X(a) + X(a + s)) / 2, y + 19, String(Math.round(s * 1000) / 1000), { sz: 12, c: C.digital });
      b.text(X(a + s) + 8, y + 19, '≈ ' + Math.round(a + s) + ' µA', { a: 'l', sz: 12.5 });
    };
    b.text(14, 112, 'average current', { a: 'l', sz: 12, b: 0, c: C.muted });
    bar(124, 0.01, 'awake 10 ms');
    bar(166, 0.005, 'awake 5 ms');
    b.line(X(0), 208, X(25), 208, { c: C.muted, w: 1.5 });
    [0, 5, 10, 15, 20, 25].forEach((v) => {
      b.line(X(v), 208, X(v), 213, { c: C.muted, w: 1.5 });
      b.text(X(v), 228, v + ' µA', { sz: 11.5, mono: 1, b: 0, c: C.muted });
    });
    b.text(X(0), 250, 'left part: share of the awake time  ·  right part: share of the sleep, 5 µA × 99 % or 99.5 %', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* The circuit of the night-light sketch. */
  function nightLightFig() {
    const b = F(700, 290, 'Circuit of the night-light sketch. A light-dependent resistor from 5 volts and a 10 kilohm resistor to ground form a voltage divider whose middle point goes to the analog input A0: more light means less resistance and a higher voltage. An LED with a 330 ohm resistor goes from PWM pin 9 to ground.');
    const C = b.C;
    b.rect(250, 44, 140, 200, { fill: C.panel, c: C.digital, w: 1.8, r: 6 });
    b.text(320, 70, 'Arduino board', { sz: 13, b: 2, c: C.digital });
    b.text(260, 154, 'A0', { a: 'l', sz: 12.5, mono: 1 });
    b.text(260, 170, 'analog in', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.text(380, 114, '9', { a: 'r', sz: 12.5, mono: 1 });
    b.text(380, 130, 'PWM out', { a: 'r', sz: 11.5, b: 0, c: C.muted });
    // sensor divider
    b.rail(130, 44, '+5 V');
    b.res(130, 44, 130, 150, { len: 44, c: C.analog });
    b.arrow(84, 74, 108, 90, { c: C.analog, w: 1.8, head: 7 });
    b.arrow(84, 90, 108, 106, { c: C.analog, w: 1.8, head: 7 });
    b.text(76, 78, 'LDR', { a: 'r', sz: 12.5, c: C.analog });
    b.text(76, 94, 'bright: low', { a: 'r', sz: 11.5, b: 0, c: C.muted });
    b.text(76, 109, 'resistance', { a: 'r', sz: 11.5, b: 0, c: C.muted });
    b.res(130, 150, 130, 230, { len: 44 });
    b.text(116, 196, '10 kΩ', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.gnd(130, 230);
    b.wire([[130, 150], [250, 150]]);
    b.dot(130, 150);
    b.text(190, 140, 'rises with light', { sz: 11.5, b: 0, c: C.muted });
    // lamp
    b.res(390, 110, 480, 110, { len: 44 });
    b.text(435, 96, '330 Ω', { sz: 12, b: 0, c: C.muted });
    b.wire([[480, 110], [520, 110]]);
    b.led(520, 110, 520, 176, { on: true, side: -1 });
    b.gnd(520, 176);
    b.text(554, 150, 'lamp LED', { a: 'l', sz: 12.5, c: C.bad });
    b.text(554, 166, 'dimmed by PWM', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    return b.svg();
  }

  EL.lesson({
    id: 'microcontrollers',
    subcategory: 'microcontrollers',
    title: 'Microcontrollers: a computer on one chip',
    summary: 'What is inside a microcontroller and how a program uses it: Harvard and von Neumann memory, special-function registers, GPIO pins with direction bits and pull-ups, timers with prescalers, compare registers and PWM, the on-chip ADC, interrupts, the watchdog, clock sources and sleep modes, the main families, and how a program gets from a PC into the flash.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'List the blocks inside a microcontroller and explain how special-function registers control them',
      'Configure a GPIO pin as an output or as an input with a pull-up by setting register bits',
      'Calculate timer tick, overflow period, PWM frequency and duty cycle from the clock, prescaler and compare value',
      'Describe how an interrupt reaches its service routine and why a watchdog and sleep modes matter',
      'Compare the main microcontroller families and outline how a program is compiled and loaded into flash',
    ],
    references: [
      { book: 'kleitz', where: 'Chapter 18, The 8051 Microcontroller (18-1 to 18-6)' },
      { book: 'maini', where: 'Chapter 14, Microcontrollers (14.1–14.5: inside the microcontroller, special-function registers, architecture, power-saving modes, 8-, 16- and 32-bit families)' },
      { book: 'scherz', where: 'Chapter 13, Microcontrollers (13.1 Basic Structure, 13.2 Example Microcontrollers, 13.3 Evaluation/Development Boards, 13.4 Arduino)' },
      { book: 'mano', where: 'Chapter 11, Input–Output and Communication (11-5 Modes of Transfer, 11-6 Priority Interrupt)' },
    ],
    tags: ['microcontroller', 'MCU', 'Harvard', 'special-function register', 'SFR', 'GPIO', 'pull-up', 'timer', 'prescaler', 'compare', 'PWM', 'ADC', 'interrupt', 'watchdog', 'sleep', 'AVR', 'PIC', '8051', 'ARM Cortex-M', 'Arduino', 'bootloader', 'firmware'],
    blocks: [
      {
        type: 'text',
        md:
          'The [microprocessor system](#lesson-microprocessor-systems) of the last lesson filled a circuit board: a CPU, a ROM, a RAM or two, a decoder, a parallel-port chip, a timer chip and a serial chip, all wired together with buses. Now shrink that board until it fits on one piece of silicon a few millimeters across, add a converter that can measure voltages, and sell it for less than a cup of coffee. That is a **[[Microcontroller|microcontroller]]** (MCU).\n\n' +
          'You own dozens of them. There is one in the washing machine’s dial, the microwave’s keypad, each key fob, the computer mouse, every phone charger with a “smart” protocol and the thermostat on the wall; a modern car carries a hundred. Each runs one program, forever, from the moment power arrives. This lesson opens one up and shows how a program reaches the outside world.',
      },
      { type: 'text', md: '## What is on the chip' },
      {
        type: 'figure',
        svg: mcuFig(),
        caption: 'Inside a microcontroller: a CPU core, three kinds of memory and a set of peripherals, joined by internal buses. Nearly every pin is shared between a GPIO port and one or more peripherals.',
      },
      {
        type: 'text',
        md:
          '* **CPU core** — 8, 16 or 32 bits, usually a [[RISC]] design that runs most instructions in one or two clock cycles.\n' +
          '* **[[Flash memory|Flash]]** holds the program — the **[[Firmware|firmware]]** — and keeps it with the power off. A few KB on the smallest parts, megabytes on the largest.\n' +
          '* **[[SRAM]]** holds variables and the stack; it is lost at power-down and is often tiny (128 bytes to a few hundred KB).\n' +
          '* **[[EEPROM]]** (or a reserved corner of flash) keeps settings such as a calibration value or the last volume level.\n' +
          '* **Peripherals** do the jobs that would take the CPU too long or need exact timing: I/O ports, timers, the analog-to-digital converter, serial interfaces, an interrupt controller, the [[Watchdog timer|watchdog]] and the clock and reset circuits.',
      },
      {
        type: 'compare',
        items: [
          {
            title: '[[Harvard architecture|Harvard]]',
            md: 'Program and data have **separate memories on separate buses**, so the CPU can fetch the next instruction while the current one reads or writes data. The two can even have different widths: a classic PIC has 14-bit instruction words and 8-bit data, an AVR 16-bit words. Most 8-bit microcontrollers (8051, AVR, PIC) are built this way; reading a constant table that lives in flash then needs special instructions.',
          },
          {
            title: '[[Von Neumann architecture|Von Neumann]]',
            md: 'One address space holds program and data, as in the [EO-8](#lesson-simple-processor) and a PC. Simpler to program — a pointer can point anywhere — but instruction fetches and data accesses take turns on the bus. ARM Cortex-M parts mix the two: separate instruction and data buses inside, one shared 4 GB address map for the programmer.',
          },
        ],
      },
      {
        type: 'figure',
        svg: harvardFig(),
        caption: 'The two layouts. A Harvard chip has a separate bus to each memory and can use both in the same clock cycle; a von Neumann machine sends everything over one bus, one access at a time.',
      },
      { type: 'text', md: '## Special-function registers' },
      {
        type: 'text',
        md:
          'How does a program tell the timer to start or a pin to become an output? Every peripheral has a handful of **[[Special-function register|special-function registers]]** (SFRs) at fixed addresses in the data space — [[Memory-mapped I/O|memory-mapped I/O]] on the chip itself. Writing a register configures the peripheral; reading one returns its status or its data. On the 8051 the SFRs occupy addresses 80h–FFh; on an ARM Cortex-M they fill blocks of the 4 GB map, thousands of them.\n\n' +
          'The datasheet lists every register and every bit in it. Most of the work of programming a microcontroller “bare-metal” is setting and clearing the right bits, which in C uses the bit operators: `|=` with a mask sets bits, `&= ~mask` clears them, `& mask` tests them.',
      },
      {
        type: 'figure',
        svg: bitOpsFig(),
        caption: 'The three bit operations on a register that holds 0100 0110. The mask has a 1 only at the bit you mean: OR with it sets that bit, AND with its inverse clears it, AND with it leaves that bit alone and zeroes the rest, so the result is nonzero only if the bit was 1.',
      },
      { type: 'text', md: '## General-purpose I/O pins' },
      {
        type: 'text',
        md:
          'A **[[GPIO]]** pin can be an input or an output, chosen by the program. Pins are grouped in ports of 8 (or 16, or 32), and each port has three registers. In the AVR family, which the Arduino Uno uses, they are called:',
      },
      {
        type: 'table',
        caption: 'The three registers of an AVR-style GPIO port (one bit per pin)',
        head: ['Register', 'DDR bit = 1 (output)', 'DDR bit = 0 (input)'],
        rows: [
          ['**DDR**x — data direction', 'the output driver is on', 'the output driver is off (high impedance)'],
          ['**PORT**x — output latch', 'the pin is driven to this level', '1 turns the internal pull-up on, 0 leaves the pin floating'],
          ['**PIN**x — input', 'reads the pin (= the level being driven)', 'reads the level that the outside world applies'],
        ],
      },
      {
        type: 'figure',
        svg: pinFig(),
        caption: 'One GPIO pin. The DDR bit enables the output driver; with the driver off, the PORT bit switches the pull-up. The Schmitt-trigger input cleans up slow edges, and clamp diodes protect against small overvoltages.',
      },
      {
        type: 'text',
        md:
          'Other families use other names and sometimes the opposite sense — a PIC’s TRIS register uses **1 for input** — so always check the datasheet. The internal **[[Pull-up resistor|pull-up]]** (typically 20–50 kΩ) saves an external resistor when you read a switch; the [interfacing lesson](#lesson-mcu-interfacing) shows why a pin must never be left floating. Here is the bit work in C for an LED on bit 5 of port B and a push-button on bit 2, wired as in the figure:',
      },
      {
        type: 'figure',
        svg: ledButtonFig(),
        caption: 'The circuit the program below assumes. The button needs no resistor of its own: the internal pull-up holds PB2 at 1 until the button connects it to ground, so pressed reads 0 and the program then drives PB5 high.',
      },
      {
        type: 'code',
        lang: 'c',
        caption: 'Bare-metal GPIO in C (AVR register names). The LED follows the button; the button pulls the pin low when pressed.',
        mark: [4, 5, 6],
        code:
          '#include <avr/io.h>\n\n' +
          'int main(void) {\n' +
          '    DDRB  |=  (1 << 5);        /* bit 5: output (the LED)            */\n' +
          '    DDRB  &= ~(1 << 2);        /* bit 2: input (the button) ...      */\n' +
          '    PORTB |=  (1 << 2);        /* ... with its pull-up switched on   */\n\n' +
          '    for (;;) {\n' +
          '        if (PINB & (1 << 2))   /* reads 1: button released           */\n' +
          '            PORTB &= ~(1 << 5);    /* LED off */\n' +
          '        else                   /* reads 0: button pressed            */\n' +
          '            PORTB |=  (1 << 5);    /* LED on  */\n' +
          '    }\n' +
          '}',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A pin’s DDR bit is 0 and its PORT bit is 1. Nothing is connected to the pin. What does the program read from its PIN bit?',
          choices: ['1, because the internal pull-up holds the pin high', '0, because an input with no signal reads low', 'Random values, because the pin floats', 'The pin drives itself high, so 1, but it would be 0 if anything were connected'],
          answer: 0,
          explain: 'With DDR = 0 the pin is an input, and PORT = 1 on an input turns on the pull-up resistor, which holds the pin at VCC. Without the pull-up (PORT = 0) it would float and read randomly.',
        },
      },
      { type: 'text', md: '## Timers, prescalers and PWM' },
      {
        type: 'text',
        md:
          'A **timer** is a binary counter clocked from the system clock, or from a pin (then it is a *counter* of outside events). An 8-bit timer counts 0, 1, … 255, wraps to 0 and sets its **overflow flag**. To slow it down, the clock first passes through a **[[Prescaler|prescaler]]** — a divider with a few fixed ratios (1, 8, 64, 256 or 1024 on the 8-bit AVR timers used for the examples here; other families offer other sets). A **compare register** (called OCR, the *output compare register*, on an AVR; a capture/compare or period register in other families) holds a number; when the count equals it, the timer can set another flag, toggle a pin or restart. Those few parts give the program delays, exact periods, frequency measurement and **[[Pulse-width modulation|PWM]]**: in fast-PWM mode the output pin is high while the count is below OCR and low after it, so OCR sets the [[Duty cycle|duty cycle]] without the CPU doing anything.',
      },
      {
        type: 'formula',
        tex: R`t_{tick} = \frac{N}{f_{clk}} \qquad T_{ov} = \frac{256\,N}{f_{clk}} \qquad f_{PWM} = \frac{f_{clk}}{256\,N} \qquad D = \frac{OCR}{256}`,
        caption: 'An 8-bit timer in fast-PWM mode',
        where: [
          ['t_{tick}', 'time for one count'],
          ['N', 'prescaler ratio (1, 8, 64, 256 or 1024 on an AVR)'],
          ['f_{clk}', 'system clock frequency'],
          ['T_{ov}', 'time from one overflow to the next (256 counts)'],
          ['f_{PWM}', 'PWM frequency, one cycle per overflow'],
          ['D', 'duty cycle: fraction of each cycle that the pin is high'],
          ['OCR', 'value in the compare register (0–255)'],
        ],
      },
      {
        type: 'text',
        md:
          R`The 256 is $2^8$, the number of counts of an 8-bit timer. For an $n$-bit timer put $2^n$ in its place: a 16-bit timer overflows only every 65,536 ticks, and its compare value can be set in steps 256 times as fine. A program can also shorten the period by **preloading** the counter: started from the value $P$ instead of 0, the timer overflows after $2^n - P$ ticks, so $T = (2^n - P)\,N/f_{clk}$. For example a 16-bit timer on 16 MHz with a ÷256 prescaler ticks every 16 µs; preloaded with 3036 it overflows after 62,500 ticks — exactly 1 s.`,
      },
      {
        type: 'sim',
        id: 'mcu-timer-pwm',
        caption: 'Inside the timer. The prescaler divides the clock, the counter climbs to 255 and wraps, the compare register sets the PWM duty, and each overflow fires an interrupt that sends the CPU to its handler. Move OCR and the prescaler and watch the waveform and the numbers.',
      },
      {
        type: 'example',
        title: 'Timer settings for a 16 MHz microcontroller',
        problem: 'An 8-bit timer runs from a 16 MHz clock through a ÷64 prescaler in fast-PWM mode with OCR = 64. Find the tick time, the overflow period, the PWM frequency and the duty cycle. Then, in “clear on compare” mode, the timer restarts at 0 after reaching OCR: what OCR gives one compare interrupt every millisecond?',
        steps: [
          R`Tick: $t_{tick} = 64 / 16\text{ MHz} = 4\ \mu\text{s}$.`,
          R`Overflow period: $256 \times 4\ \mu\text{s} = 1.024$ ms, so $f_{PWM} = 1/1.024\text{ ms} \approx 976.6$ Hz.`,
          R`Duty: $D = 64/256 = 0.25$, the pin is high for 25 % of each cycle (256 µs of 1.024 ms).`,
          R`1 ms holds $1\text{ ms} / 4\ \mu\text{s} = 250$ ticks. The timer counts 0 to OCR, which is $OCR + 1$ ticks, so $OCR = 249$.`,
        ],
        answer: '4 µs per tick, 1.024 ms between overflows, a 976.6 Hz PWM at 25 % duty; OCR = 249 gives a 1 ms interrupt.',
      },
      {
        type: 'keys',
        title: 'Compare value for a 1 ms interrupt (16 MHz, ÷64)',
        calc: [{ expr: '16e6/(64*1000)', label: 'Ticks in 1 ms' }, { expr: 'Ans-1', label: 'Compare value OCR' }],
      },
      {
        type: 'figure',
        svg: timerModesFig(),
        caption: 'Three ways to set a period, on the timer of the example (4 µs per tick). Overflow gives only the fixed 256 ticks; a compare value or a preload shortens the ramp to any number of ticks, here 100 ticks (0.4 ms) both ways.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Off by one',
        md: 'Real timers differ in detail. An AVR in fast-PWM mode holds the pin high for OCR + 1 counts, so OCR = 255 gives 100 % and there is no exact 0 % (the pin is simply switched off instead). The simple model here, $D = OCR/256$, is within 0.4 % of that and is the one used in the simulation. Always check the mode table in the datasheet.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'An 8-bit timer runs from an 8 MHz clock with a ÷8 prescaler. How long is it between overflows?',
          answer: 256,
          unit: 'µs',
          tolerance: 0.01,
          calc: { expr: '256*8/8e6', unit: 's' },
          explain: R`Each tick lasts $8/8\text{ MHz} = 1\ \mu$s, and an overflow takes 256 ticks: **256 µs** (a PWM frequency of 3.9 kHz).`,
        },
      },
      { type: 'text', md: '## The on-chip ADC' },
      {
        type: 'text',
        md:
          'Most microcontrollers include a 10- or 12-bit [[Successive-approximation ADC|successive-approximation ADC]] with an analog [[Multiplexer|multiplexer]] in front, so one converter can measure any of several pins in turn. The program picks a channel and a [[Reference voltage|reference]] (the supply, an internal reference such as 1.1 V, or an external pin), starts a conversion, waits for the done flag — about 0.1 ms on an 8-bit AVR, a few microseconds or less on many 32-bit parts — or lets it raise an interrupt, and reads the result. The [ADC lesson](#lesson-adc) explains how the converter works inside.',
      },
      {
        type: 'formula',
        tex: R`V_{in} = \frac{\text{code} \times V_{ref}}{2^{n}}`,
        caption: 'Converting an ADC reading back to volts (as most datasheets define it)',
        where: [
          ['V_{in}', 'voltage at the selected pin'],
          ['\\text{code}', 'number read from the ADC (0 to 2ⁿ − 1)'],
          ['V_{ref}', 'reference voltage'],
          ['n', 'resolution in bits'],
        ],
      },
      {
        type: 'text',
        md:
          R`One step of the code (1 LSB) stands for $V_{ref}/2^n$. A 10-bit converter has 1024 steps: 5 V/1024 ≈ **4.88 mV** each on a 5 V reference and 3.3 V/1024 ≈ **3.22 mV** on 3.3 V; 12 bits on 3.3 V give 4096 steps of about 0.81 mV. The largest code, $2^n - 1$, therefore stands for one step less than $V_{ref}$, and nothing smaller than a step can be told apart, however many decimals the program prints.`,
      },
      {
        type: 'figure',
        svg: adcFig(),
        caption: 'Code against input voltage for a 10-bit ADC on a 5 V reference. Over the whole range it looks like a straight line; close up it is a staircase with 4.88 mV treads, and that tread is the smallest change the reading can show.',
      },
      { type: 'text', md: '## Interrupts' },
      {
        type: 'text',
        md:
          'Polling — checking every flag in turn in the main loop — wastes time and can miss short events. Instead, each peripheral can request an **[[Interrupt|interrupt]]**. When a flag is set, its own enable bit is 1 and interrupts are enabled globally, the CPU finishes its current instruction, pushes the return address on the [[Stack|stack]], and jumps to the address held for that source in the **vector table**: the [[Interrupt service routine|interrupt service routine]] (ISR). The ISR ends with a *return from interrupt*, which restores the program counter, and the main program carries on as if nothing had happened.',
      },
      {
        type: 'figure',
        svg: irqFig(),
        caption: 'An interrupt borrows the CPU for a moment. A good ISR is short: it records the event, perhaps updates a counter, and leaves the slow work to the main loop.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Sharing a variable with an ISR',
        md: 'A variable that an ISR changes must be declared `volatile` in C, or the compiler may keep an old copy in a register and the main loop will never see the change. If the variable is wider than the CPU (a 16-bit count on an 8-bit chip), switch interrupts off for the two or three instructions that read it, or the ISR may change one half between the reads. The [EO-8 interrupt lesson](#lesson-io-interrupts) shows the same mechanism one instruction at a time.',
      },
      { type: 'text', md: '## The watchdog' },
      {
        type: 'text',
        md:
          'Firmware can hang — a bug, an electrical spike, a sensor that never answers. A **[[Watchdog timer|watchdog timer]]** is an independent counter with its own oscillator that resets the whole chip if it ever times out. The program restarts the watchdog (“kicks” or “feeds” it) at one point in its main loop, more often than the timeout of perhaps 16 ms to 8 s. While the program runs normally the watchdog never fires; if it gets stuck, the chip restarts within the timeout. Kick it only where the program has proved it is healthy — not from a timer interrupt that keeps running when the main loop has hung.',
      },
      {
        type: 'figure',
        svg: watchdogFig(),
        caption: 'A watchdog with a 2 s timeout, kicked every 0.5 s. Each kick sends the count back to zero; when the program hangs, the count runs on to the timeout and the chip is reset.',
      },
      { type: 'text', md: '## Clock sources and power' },
      {
        type: 'text',
        md:
          'Every microcontroller needs a clock, and most offer a choice:\n\n' +
          '* an **internal RC oscillator** — free and starts fast, but only accurate to about ±1–10 %, which can upset a fast serial link;\n' +
          '* an external **[[Crystal oscillator|crystal]]** or ceramic resonator on two pins — accurate to ±50 ppm or better (see [clock oscillators](#lesson-monostables-clocks));\n' +
          '* a **32.768 kHz watch crystal** that keeps a real-time clock ticking while the rest of the chip sleeps;\n' +
          '* a **PLL** that multiplies a slow clock up to tens or hundreds of MHz.\n\n' +
          'A [[CMOS]] chip draws current mainly when it switches, so its supply current rises roughly in proportion to the clock frequency and the supply voltage. Battery-powered designs therefore run fast for a moment and then **[[Sleep mode|sleep]]**: they stop the CPU clock and most peripherals, and wake on an interrupt — a timer, a pin change, a byte arriving. A deep sleep can draw under a microamp.',
      },
      {
        type: 'formula',
        tex: R`I_{avg} = I_{act}\,D + I_{sleep}\,(1 - D) \qquad t_{battery} = \frac{C}{I_{avg}}`,
        caption: 'Average current of a device that wakes for a fraction D of the time',
        where: [
          ['I_{avg}', 'average supply current'],
          ['I_{act}', 'current while awake'],
          ['D', 'fraction of the time spent awake'],
          ['I_{sleep}', 'current while asleep'],
          ['t_{battery}', 'battery life'],
          ['C', 'battery capacity in mAh (or µAh)'],
        ],
      },
      {
        type: 'example',
        title: 'A year on a coin cell',
        problem: 'A garden sensor wakes once a second, measures and sends for 10 ms at 2 mA, then sleeps at 5 µA. How long will a 225 mAh CR2032 coin cell last?',
        steps: [
          R`Awake fraction: $D = 10\text{ ms}/1\text{ s} = 0.01$.`,
          R`$I_{avg} = 2\text{ mA} \times 0.01 + 5\ \mu\text{A} \times 0.99 = 20\ \mu\text{A} + 4.95\ \mu\text{A} \approx 25\ \mu\text{A}$.`,
          R`$t = 225\text{ mAh} / 0.02495\text{ mA} \approx 9000$ h, about 375 days.`,
          'Halving the awake time to 5 ms cuts the average to about 15 µA and stretches the life to about 15,000 h (some 625 days, two-thirds longer): the awake current is the larger part, so that is the first place to save.',
        ],
        answer: 'About 25 µA on average, so roughly 9000 hours — a year.',
      },
      {
        type: 'keys',
        title: 'Battery life of the sensor',
        calc: [{ expr: '2e-3*0.01+5e-6*0.99', label: 'Average current', unit: 'A' }, { expr: '0.225/Ans', label: 'Battery life', unit: 'h', eng: false }],
        caption: 'Capacity in ampere-hours divided by current in amperes gives hours.',
      },
      {
        type: 'figure',
        svg: powerFig(),
        caption: 'The example to scale. The sensor is awake for only a hundredth of each second, yet that sliver supplies four fifths of the average current, which is why halving the awake time helps far more than a better sleep mode would.',
      },
      { type: 'text', md: '## Families' },
      {
        type: 'table',
        caption: 'Some well-known microcontroller families',
        head: ['Family', 'Width', 'Typical parts', 'Notes'],
        rows: [
          ['8051 (MCS-51)', '8-bit', 'many makers, still sold as cores', 'Intel’s 1980 design: Harvard, four 8-bit ports, two 16-bit timers, bit-addressable SFRs'],
          ['AVR', '8-bit', 'ATtiny85 (8 pins), ATmega328P (Arduino Uno)', 'RISC with 32 working registers; most instructions in one clock; easy to program over a 6-pin ISP header'],
          ['PIC', '8, 16 and 32-bit', 'PIC10, PIC16, PIC18, PIC24, PIC32', 'huge range from 6-pin parts upward; the 8-bit cores have 12-, 14- or 16-bit instruction words'],
          ['ARM Cortex-M', '32-bit', 'STM32, RP2040, nRF52, SAM, LPC…', 'one core design licensed to many makers; M0+ for low power up to M7 at hundreds of MHz'],
          ['Others', '32-bit', 'ESP32, RISC-V parts', 'Wi-Fi or Bluetooth radios on chip; RISC-V is an open instruction set'],
        ],
      },
      { type: 'text', md: '## From source code to a running chip' },
      {
        type: 'steps',
        title: 'Building and loading firmware',
        items: [
          { title: 'Write', md: 'On a PC, in C or C++ (sometimes assembly, MicroPython or Rust), using the maker’s header files that name every SFR and bit.' },
          { title: 'Compile and link', md: 'A **cross-compiler** — it runs on the PC but makes code for the target — turns the source into [[Machine code|machine code]] and places it at the right flash addresses, producing a binary or Intel HEX file.' },
          { title: 'Load', md: 'A **programmer** connected to the chip’s programming pins (ISP, ICSP, SWD or JTAG) writes the flash. Or a small **[[Bootloader|bootloader]]**, already in the chip, receives the new program over USB or a serial port and writes the flash itself — that is how an Arduino is programmed with only a USB cable.' },
          { title: 'Run and debug', md: 'After reset the chip runs the new firmware. Many parts have an on-chip debugger: through the same programming pins the PC can stop the CPU, set breakpoints and read registers.' },
        ],
      },
      {
        type: 'text',
        md:
          'The Arduino environment hides the registers behind functions: `pinMode()` writes the DDR bit, `digitalWrite()` the PORT bit, `analogRead()` runs the ADC and `analogWrite()` sets up a timer’s PWM. Every Arduino program (“sketch”) has two functions: `setup()` runs once after reset, then `loop()` runs over and over. Here is a night-light that dims an LED as the room gets brighter:',
      },
      {
        type: 'figure',
        svg: nightLightFig(),
        caption: 'The night-light circuit. The light sensor and the 10 kΩ resistor form a divider, so the voltage at A0, and with it the reading, rises with the light; pin 9 dims the LED with PWM.',
      },
      {
        type: 'code',
        lang: 'c',
        caption: 'An Arduino-style sketch (C++ with the Arduino library). A light sensor divider on A0, an LED on PWM pin 9.',
        mark: [10, 14],
        code:
          'const int SENSOR = A0;     // light-dependent resistor divider\n' +
          'const int LAMP   = 9;      // a pin with timer PWM\n\n' +
          'void setup() {\n' +
          '    pinMode(LAMP, OUTPUT);\n' +
          '    Serial.begin(9600);    // to watch the readings on the PC\n' +
          '}\n\n' +
          'void loop() {\n' +
          '    int light = analogRead(SENSOR);              // 0..1023\n' +
          '    int level = 0;\n' +
          '    if (light < 400)                             // getting dark\n' +
          '        level = map(light, 0, 400, 255, 0);      // darker -> brighter\n' +
          '    analogWrite(LAMP, level);                    // duty = level / 255\n' +
          '    Serial.println(light);\n' +
          '    delay(100);                                  // ten times a second\n' +
          '}',
      },
      {
        type: 'reveal',
        title: 'Why a microcontroller rather than logic chips?',
        md: 'The night-light above could be built from a comparator, a 555 and a transistor. The microcontroller version has one chip and changes behavior by editing two numbers; it can add a timer that switches off at midnight, remember a setting in EEPROM and report over a serial link, all without changing the board. The price is software that must be written and tested — and a few microseconds of delay where pure logic responds in nanoseconds. For very fast or massively parallel jobs, an FPGA or plain logic still wins.',
      },
      {
        type: 'keypoints',
        items: [
          'A microcontroller is a whole computer on one chip: CPU core, flash for the program, SRAM for data, EEPROM, and peripherals.',
          'Most 8-bit MCUs are Harvard machines (separate program and data memories); Cortex-M parts have separate buses but one address map.',
          'Peripherals are controlled through special-function registers; bit operations (`|=`, `&= ~`, `&`) set, clear and test their bits.',
          'A GPIO pin has a direction bit, an output latch bit (which turns on the pull-up when the pin is an input) and an input bit read through a Schmitt trigger.',
          R`A timer counts prescaled clock ticks: $t_{tick} = N/f_{clk}$, an 8-bit overflow every $256N/f_{clk}$; a compare register gives PWM with duty $OCR/256$.`,
          'Interrupts send the CPU through the vector table to a short ISR; the watchdog resets a hung program; sleep modes cut the average current to microamps.',
          'Firmware is cross-compiled on a PC and written to flash by a programmer or a bootloader.',
        ],
      },
    ],
    quiz: [
      {
        type: 'multi',
        q: 'Which of these are normally found on a microcontroller chip? (Choose all that apply.)',
        choices: ['Flash program memory', 'SRAM', 'Timers', 'An analog-to-digital converter', 'A 64-bit floating-point graphics unit'],
        answer: [0, 1, 2, 3],
        explain: 'Program memory, data memory, timers and an ADC are standard. A graphics unit belongs to big application processors, not microcontrollers.',
      },
      {
        type: 'mcq',
        q: 'What is the main advantage of a Harvard architecture?',
        choices: ['The CPU can fetch an instruction and access data at the same time', 'Programs and data can share one pointer type', 'The program can modify itself easily', 'It needs fewer pins'],
        answer: 0,
        explain: 'Separate program and data memories on separate buses let both work in the same clock cycle.',
      },
      {
        type: 'mcq',
        q: 'In C, which statement sets bit 3 of PORTD to 1 without changing its other bits?',
        choices: ['PORTD |= (1 << 3);', 'PORTD = (1 << 3);', 'PORTD &= (1 << 3);', 'PORTD &= ~(1 << 3);'],
        answer: 0,
        explain: 'OR with the mask 00001000 sets that bit and leaves the rest. Plain `=` clears the other bits; `&=` with the mask clears the others; `&= ~mask` clears bit 3.',
      },
      {
        type: 'numeric',
        q: 'An 8-bit timer is clocked from 16 MHz through a ÷256 prescaler in fast-PWM mode. What is the PWM frequency?',
        answer: 244.1,
        unit: 'Hz',
        tolerance: 0.01,
        calc: '16e6/(256*256)',
        explain: R`$f_{PWM} = 16\text{ MHz}/(256 \times 256) \approx$ **244 Hz**.`,
      },
      {
        type: 'numeric',
        q: 'An 8-bit timer in fast-PWM mode should give a 40 % duty cycle. What compare value OCR is closest (using D = OCR/256)?',
        answer: 102,
        tolerance: 0,
        calc: { expr: '0.4*256', round: 'nearest' },
        explain: R`$OCR = 0.4 \times 256 = 102.4$, so **102** (39.8 %).`,
      },
      {
        type: 'numeric',
        q: 'A 10-bit ADC with a 5.0 V reference returns the code 300. What is the input voltage?',
        answer: 1.465,
        unit: 'V',
        tolerance: 0.01,
        calc: '300*5/2^10',
        explain: R`$V = 300 \times 5/1024 \approx$ **1.46 V**.`,
      },
      {
        type: 'order',
        q: 'Put the steps of servicing an interrupt in order.',
        items: ['A peripheral sets its interrupt flag', 'The CPU finishes the current instruction', 'The return address is pushed on the stack', 'The CPU jumps to the address in the vector table', 'The ISR runs and ends with return-from-interrupt'],
        explain: 'The CPU never abandons an instruction half-way; it saves where it was, then follows the vector to the service routine, which returns to the saved address.',
      },
      {
        type: 'tf',
        q: 'The program should kick the watchdog from a fast timer interrupt, so that a long calculation in the main loop can never cause a reset.',
        answer: false,
        explain: 'A timer interrupt keeps running even when the main loop has hung, so the watchdog would never catch the fault. Kick it from the main loop, at a point that proves the program is working.',
      },
      {
        type: 'match',
        q: 'Match each term with its meaning.',
        pairs: [
          ['Prescaler', 'divides the clock before it reaches a timer'],
          ['Bootloader', 'a small program in the chip that loads new firmware'],
          ['SFR', 'a register that controls a peripheral'],
          ['Watchdog', 'resets the chip if the program stops responding'],
        ],
        explain: 'These four words turn up in every microcontroller datasheet.',
      },
      { type: 'gen', exercise: 'mcu-timer-period' },
      {
        type: 'numeric',
        q: 'A 16-bit timer is clocked from 8 MHz through a ÷64 prescaler. With what value must the program preload the counter so that it overflows exactly 100 ms later?',
        answer: 53036,
        tolerance: 0,
        calc: [{ expr: '0.1*8e6/64', label: 'Ticks in 100 ms' }, { expr: '2^16-Ans', label: 'Preload value' }],
        hint: 'Find how many ticks 100 ms holds, then count that many up to the overflow at 65,536.',
        explain: R`One tick is $64/8\text{ MHz} = 8$ µs, so 100 ms holds 12,500 ticks. The timer overflows when it passes 65,535, so start it at $65,536 - 12,500 =$ **53,036**.`,
      },
    ],
  });
})();
