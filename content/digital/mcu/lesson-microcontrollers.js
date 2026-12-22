/* Digital → Microcontrollers — lesson: Microcontrollers: a computer on one chip */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.memKit.svg;
  const DIG = 'var(--c-digital)';
  const ANA = 'var(--c-analog)';
  const MUT = 'var(--c-muted)';
  const GOOD = 'var(--c-good)';
  const WARN = 'var(--c-warn)';

  /* What sits inside a microcontroller. */
  function mcuFig() {
    const W = 600, H = 300;
    let s = S.open(W, H, 'Block diagram of a microcontroller: one chip holds a CPU core, flash program memory, SRAM data memory and EEPROM, joined by internal buses to six peripheral blocks: general-purpose I/O ports, timers with PWM, an analog-to-digital converter, serial interfaces (UART, SPI, I2C), an interrupt controller, and the watchdog, clock and reset circuits. Pins line the edges of the chip.');
    s += S.rect(40, 22, 520, 256, { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 2, rx: 10 });
    for (let i = 0; i < 16; i++) {
      const x = 64 + i * 31.5;
      s += S.line(x, 10, x, 22, { color: 'var(--c-metal)', width: 4 }) + S.line(x, 278, x, 290, { color: 'var(--c-metal)', width: 4 });
    }
    const box = (x, y, w, h, a, b, col) =>
      S.rect(x, y, w, h, { fill: 'var(--c-bg)', color: col, width: 1.6, rx: 5 }) +
      S.text(x + w / 2, y + h / 2 - 2, a, { anchor: 'middle', size: 12.5, weight: 700, color: col }) +
      S.text(x + w / 2, y + h / 2 + 14, b, { anchor: 'middle', size: 10.5, color: MUT });
    s += box(64, 40, 140, 66, 'CPU core', 'ALU, registers, PC', 'var(--c-ink)');
    s += box(222, 40, 100, 66, 'flash', 'the program', GOOD);
    s += box(340, 40, 100, 66, 'SRAM', 'variables, stack', DIG);
    s += box(458, 40, 80, 66, 'EEPROM', 'settings', 'var(--c-field)');
    s += S.line(64, 138, 538, 138, { color: DIG, width: 4 });
    s += S.text(490, 130, 'internal buses', { anchor: 'end', size: 10.5, weight: 700, color: DIG });
    [134, 272, 390, 498].forEach((x) => (s += S.line(x, 106, x, 138, { color: DIG, width: 2.2 })));
    const per = [['GPIO', 'ports'], ['timers', 'and PWM'], ['ADC', 'analog in'], ['UART', 'SPI, I²C'], ['interrupt', 'controller'], ['watchdog', 'clock, reset']];
    const cols = [ANA, ANA, ANA, ANA, WARN, 'var(--c-bad)'];
    per.forEach(([a, b], i) => {
      const x = 64 + i * 80;
      s += S.line(x + 36, 138, x + 36, 166, { color: DIG, width: 2.2 });
      s += box(x, 166, 72, 62, a, b, cols[i]);
      if (i < 4) s += S.line(x + 36, 228, x + 36, 278, { color: 'var(--c-metal)', width: 1.4, dash: '3 3' });
    });
    return s + S.close();
  }

  /* One GPIO pin: direction, output latch, pull-up and Schmitt input. */
  function pinFig() {
    const W = 600, H = 252;
    let s = S.open(W, H, 'One general-purpose I/O pin. A DDR bit enables a tri-state output driver that copies the PORT bit to the pin. When the pin is an input and the PORT bit is 1, a switch connects a pull-up resistor from VCC to the pin. The pin also feeds a Schmitt-trigger input buffer whose output is read through the PIN register. Two clamp diodes protect the pin against voltages above VCC or below ground.');
    const reg = (y, name, note) =>
      S.rect(16, y, 100, 34, { fill: 'var(--c-bg)', color: DIG, width: 1.6, rx: 4 }) +
      S.text(66, y + 15, name, { anchor: 'middle', size: 12, weight: 700, mono: true, color: DIG }) +
      S.text(66, y + 28, note, { anchor: 'middle', size: 9.5, color: MUT });
    s += reg(38, 'DDR bit', '1 = output');
    s += reg(108, 'PORT bit', 'output value');
    s += reg(188, 'PIN bit', 'read the pin');
    // output driver
    s += S.line(116, 125, 250, 125, { width: 1.8 });
    s += S.polygon([[250, 105], [250, 145], [292, 125]], { fill: 'var(--c-panel)', color: ANA, width: 1.8 });
    s += S.poly([[116, 55], [271, 55], [271, 112]], { width: 1.6 });
    s += S.text(278, 76, 'enable', { size: 10, color: MUT });
    s += S.text(271, 166, 'output driver', { anchor: 'middle', size: 10.5, color: ANA });
    s += S.line(292, 125, 512, 125, { width: 1.8 }) + S.dot(400, 125) + S.dot(462, 125);
    // pin pad
    s += S.rect(512, 111, 30, 28, { fill: 'var(--c-metal)', color: 'var(--c-ink)', width: 1.4, rx: 2 });
    s += S.line(542, 125, 586, 125, { width: 2.2 });
    s += S.text(527, 104, 'pin', { anchor: 'middle', size: 11.5, weight: 700 });
    // VCC rail
    s += S.line(372, 24, 492, 24, { width: 1.8 });
    s += S.text(432, 16, 'VCC', { anchor: 'middle', size: 11, weight: 700, mono: true });
    // pull-up resistor and switch
    s += S.line(400, 24, 400, 36, { width: 1.6 });
    s += S.rect(393, 36, 14, 32, { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1.5, rx: 1 });
    s += S.text(388, 56, 'pull-up', { anchor: 'end', size: 10, color: MUT });
    s += S.line(400, 68, 400, 80, { width: 1.6 }) + S.line(400, 80, 410, 98, { width: 1.8 }) + S.line(400, 100, 400, 125, { width: 1.6 });
    s += S.dot(400, 80, { r: 2.4 }) + S.dot(400, 100, { r: 2.4 });
    s += S.text(338, 96, 'on if input', { anchor: 'middle', size: 9.5, color: MUT });
    s += S.text(338, 108, 'and PORT = 1', { anchor: 'middle', size: 9.5, color: MUT });
    // clamp diodes
    s += S.line(462, 24, 462, 84, { width: 1.5 }) + S.polygon([[454, 98], [470, 98], [462, 86]], { fill: 'var(--c-ink)', color: 'var(--c-ink)', width: 1 }) + S.line(454, 85, 470, 85, { width: 1.6 }) + S.line(462, 98, 462, 125, { width: 1.5 });
    s += S.line(462, 125, 462, 150, { width: 1.5 }) + S.polygon([[454, 164], [470, 164], [462, 152]], { fill: 'var(--c-ink)', color: 'var(--c-ink)', width: 1 }) + S.line(454, 151, 470, 151, { width: 1.6 }) + S.line(462, 164, 462, 176, { width: 1.5 });
    s += S.ground(462, 176);
    s += S.text(476, 162, 'clamp', { size: 9.5, color: MUT }) + S.text(476, 174, 'diodes', { size: 9.5, color: MUT });
    // input path
    s += S.poly([[400, 125], [400, 205], [318, 205]], { width: 1.6 });
    s += S.polygon([[318, 189], [318, 221], [280, 205]], { fill: 'var(--c-panel)', color: DIG, width: 1.8 });
    s += S.poly([[296, 211], [302, 211], [302, 199], [310, 199]], { color: DIG, width: 1.1 });
    s += S.poly([[298, 211], [306, 211], [306, 199], [312, 199]], { color: DIG, width: 1.1 });
    s += S.line(280, 205, 116, 205, { width: 1.6 });
    s += S.text(300, 240, 'Schmitt-trigger input', { anchor: 'middle', size: 10.5, color: DIG });
    return s + S.close();
  }

  /* Timeline of an interrupt. */
  function irqFig() {
    const W = 600, H = 150;
    let s = S.open(W, H, 'Timeline of an interrupt: the main program runs until a timer sets its flag; the CPU finishes the current instruction, saves the return address on the stack and jumps through the vector table to the interrupt service routine, which runs and ends with a return-from-interrupt instruction; the main program then carries on where it stopped.');
    s += S.text(14, 52, 'main', { size: 12, weight: 700 });
    s += S.text(14, 112, 'ISR', { size: 12, weight: 700, color: WARN });
    s += S.line(70, 48, 250, 48, { color: DIG, width: 6 });
    s += S.line(250, 48, 286, 108, { color: MUT, width: 1.6, dash: '4 3' });
    s += S.line(286, 108, 440, 108, { color: WARN, width: 6 });
    s += S.line(440, 108, 470, 48, { color: MUT, width: 1.6, dash: '4 3' });
    s += S.line(470, 48, 586, 48, { color: DIG, width: 6 });
    s += S.arrow(250, 16, 250, 38, { color: 'var(--c-bad)', width: 1.8 });
    s += S.text(250, 12, 'flag set', { anchor: 'middle', size: 10.5, weight: 700, color: 'var(--c-bad)' });
    s += S.text(256, 78, 'save PC,', { anchor: 'end', size: 10, color: MUT }) + S.text(256, 91, 'jump via vector', { anchor: 'end', size: 10, color: MUT });
    s += S.text(363, 132, 'service routine: short and quick', { anchor: 'middle', size: 10.5, color: WARN });
    s += S.text(478, 76, 'return from', { size: 10, color: MUT }) + S.text(478, 88, 'interrupt', { size: 10, color: MUT });
    s += S.text(160, 36, 'program running', { anchor: 'middle', size: 10.5, color: DIG });
    s += S.text(528, 36, 'carries on', { anchor: 'middle', size: 10.5, color: DIG });
    return s + S.close();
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
      { type: 'text', md: '## Special-function registers' },
      {
        type: 'text',
        md:
          'How does a program tell the timer to start or a pin to become an output? Every peripheral has a handful of **[[Special-function register|special-function registers]]** (SFRs) at fixed addresses in the data space — [[Memory-mapped I/O|memory-mapped I/O]] on the chip itself. Writing a register configures the peripheral; reading one returns its status or its data. On the 8051 the SFRs occupy addresses 80h–FFh; on an ARM Cortex-M they fill blocks of the 4 GB map, thousands of them.\n\n' +
          'The datasheet lists every register and every bit in it. Most of the work of programming a microcontroller “bare-metal” is setting and clearing the right bits, which in C uses the bit operators: `|=` with a mask sets bits, `&= ~mask` clears them, `& mask` tests them.',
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
          'Other families use other names and sometimes the opposite sense — a PIC’s TRIS register uses **1 for input** — so always check the datasheet. The internal **[[Pull-up resistor|pull-up]]** (typically 20–50 kΩ) saves an external resistor when you read a switch; the [interfacing lesson](#lesson-mcu-interfacing) shows why a pin must never be left floating. Here is the bit work in C for an LED on bit 5 of port B and a push-button on bit 2:',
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
