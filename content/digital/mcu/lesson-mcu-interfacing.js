/* Digital → Microcontrollers — lesson: Interfacing a microcontroller */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.memKit.svg;
  const DIG = 'var(--c-digital)';
  const ANA = 'var(--c-analog)';
  const MUT = 'var(--c-muted)';
  const INK = 'var(--c-ink)';

  /* Zigzag resistor between two points on a vertical or horizontal line. */
  function res(x1, y1, x2, y2, o = {}) {
    const v = x1 === x2;
    const L = v ? y2 - y1 : x2 - x1;
    const body = Math.min(36, Math.abs(L) * 0.6);
    const sgn = Math.sign(L);
    const a = (Math.abs(L) - body) / 2;
    const pts = [[0, 0], [a, 0]];
    for (let i = 0; i < 6; i++) pts.push([a + (body * (i + 0.5)) / 6, i % 2 ? -6 : 6]);
    pts.push([a + body, 0], [Math.abs(L), 0]);
    const P = (u, w) => (v ? [x1 + w, y1 + sgn * u] : [x1 + sgn * u, y1 + w]);
    let s = S.poly(pts.map(([u, w]) => P(u, w)), { color: o.color || INK, width: 1.7 });
    if (o.label) {
      const [lx, ly] = P(Math.abs(L) / 2, v ? 12 : -12);
      s += S.text(lx, ly + (v ? 4 : 0), o.label, { anchor: v ? 'start' : 'middle', size: 10.5, color: o.lc || MUT });
    }
    return s;
  }
  /* Push-button between (x, y1) and (x, y2), vertical. */
  function button(x, y1, y2) {
    const m = (y1 + y2) / 2;
    return S.line(x, y1, x, m - 8, { width: 1.7 }) + S.line(x, m + 8, x, y2, { width: 1.7 }) +
      S.dot(x, m - 8, { r: 2.4 }) + S.dot(x, m + 8, { r: 2.4 }) +
      S.line(x + 10, m - 14, x + 10, m + 14, { width: 2.2 }) + S.line(x + 10, m, x + 22, m, { width: 1.7 }) + S.line(x + 22, m - 5, x + 22, m + 5, { width: 1.7 });
  }
  const mcuBox = (x, y, w, h, pin) =>
    S.rect(x, y, w, h, { fill: 'var(--c-panel)', color: DIG, width: 1.8, rx: 5 }) +
    S.text(x + w / 2, y + h / 2 + 4, 'MCU', { anchor: 'middle', size: 13, weight: 700, color: DIG }) +
    (pin ? S.text(x - 4, y + h / 2 - 8, pin, { anchor: 'end', size: 10, mono: true, color: MUT }) : '');

  /* A switch with a pull-up, and one with a pull-down. */
  function switchFig() {
    const W = 600, H = 210;
    let s = S.open(W, H, 'Left: a push-button with a pull-up resistor. The resistor connects the input pin to VCC; pressing the button connects the pin to ground, so the pin reads 1 when released and 0 when pressed. Right: the same with a pull-down resistor to ground and the button to VCC, reading 0 when released and 1 when pressed.');
    const half = (x0, up) => {
      let o = S.text(x0, 18, up ? 'pull-up: pressed reads 0' : 'pull-down: pressed reads 1', { size: 12, weight: 700 });
      o += S.line(x0 + 30, 40, x0 + 110, 40, { width: 1.8 }) + S.text(x0 + 30, 34, 'VCC', { size: 10.5, weight: 700, mono: true });
      const xr = up ? x0 + 70 : x0 + 70;
      // the element at the top (resistor for pull-up, button for pull-down)
      if (up) o += res(xr, 40, xr, 104, { label: '10 kΩ' });
      else o += button(xr, 40, 104);
      o += S.dot(xr, 104) + S.line(xr, 104, x0 + 196, 104, { width: 1.7 });
      o += mcuBox(x0 + 196, 80, 64, 48, 'input');
      if (up) o += button(xr, 104, 168);
      else o += res(xr, 104, xr, 168, { label: '10 kΩ' });
      o += S.ground(xr, 168);
      return o;
    };
    s += half(14, true);
    s += half(318, false);
    return s + S.close();
  }

  /* Transistor and MOSFET drivers. */
  function driverFig() {
    const W = 600, H = 258;
    let s = S.open(W, H, 'Left: an NPN transistor driving a 12 V relay. The MCU pin drives the base through a base resistor; the emitter goes to ground; the relay coil sits between +12 V and the collector, with a flyback diode across it, cathode to +12 V. Right: a logic-level N-channel MOSFET driving a load from +12 V; the pin drives the gate through a 100 ohm resistor and a 100 kilohm resistor holds the gate low while the pin is not driven.');
    // NPN relay driver
    s += S.text(14, 18, 'small loads: NPN + relay', { size: 12, weight: 700 });
    s += mcuBox(20, 130, 60, 48, null);
    s += res(80, 154, 150, 154, { label: 'RB' });
    // transistor body
    s += S.line(150, 154, 166, 154, { width: 1.7 }) + S.line(166, 136, 166, 172, { width: 3 });
    s += S.line(166, 146, 188, 128, { width: 1.7 }) + S.line(166, 162, 188, 180, { width: 1.7 });
    s += S.arrow(176, 171, 188, 180, { width: 1.4, head: 7 });
    s += S.circle(174, 154, 22, { fill: 'none', color: INK, width: 1.3 });
    s += S.line(188, 128, 188, 112, { width: 1.7 }) + S.line(188, 180, 188, 210, { width: 1.7 }) + S.ground(188, 210);
    // relay coil and flyback diode
    s += S.line(188, 40, 260, 40, { width: 1.8 }) + S.text(196, 34, '+12 V', { size: 10.5, weight: 700, mono: true });
    s += S.line(188, 40, 188, 56, { width: 1.7 });
    s += S.rect(176, 56, 24, 56, { fill: 'var(--c-panel)', color: 'var(--c-copper)', width: 1.8, rx: 2 });
    s += S.text(170, 88, 'coil', { anchor: 'end', size: 10.5, color: MUT });
    s += S.dot(188, 112) + S.dot(188, 40);
    s += S.poly([[188, 112], [236, 112], [236, 92]], { width: 1.5 }) + S.poly([[236, 76], [236, 40]], { width: 1.5 });
    s += S.polygon([[228, 92], [244, 92], [236, 78]], { fill: 'var(--c-bad)', color: 'var(--c-bad)', width: 1 }) + S.line(228, 77, 244, 77, { color: 'var(--c-bad)', width: 2 });
    s += S.text(248, 82, 'flyback', { size: 10.5, color: 'var(--c-bad)' }) + S.text(248, 95, 'diode', { size: 10.5, color: 'var(--c-bad)' });
    s += S.text(212, 150, 'contacts switch', { size: 10.5, color: MUT }) + S.text(212, 163, 'the big load,', { size: 10.5, color: MUT }) + S.text(212, 176, 'isolated', { size: 10.5, color: MUT });
    // MOSFET driver
    const x0 = 320;
    s += S.text(x0, 18, 'bigger loads: logic-level MOSFET', { size: 12, weight: 700 });
    s += mcuBox(x0 + 6, 130, 60, 48, null);
    s += res(x0 + 66, 154, x0 + 136, 154, { label: '100 Ω' });
    s += S.dot(x0 + 112, 154) + S.line(x0 + 112, 154, x0 + 112, 168, { width: 1.6 });
    s += res(x0 + 112, 168, x0 + 112, 204, { label: '100 kΩ' }) + S.ground(x0 + 112, 204);
    // MOSFET symbol
    const gx = x0 + 150;
    s += S.line(x0 + 136, 154, gx, 154, { width: 1.7 }) + S.line(gx, 136, gx, 172, { width: 2.2 });
    s += S.line(gx + 7, 134, gx + 7, 146, { width: 2.6 }) + S.line(gx + 7, 148, gx + 7, 160, { width: 2.6 }) + S.line(gx + 7, 162, gx + 7, 174, { width: 2.6 });
    s += S.poly([[gx + 7, 140], [gx + 30, 140], [gx + 30, 112]], { width: 1.7 });
    s += S.poly([[gx + 7, 168], [gx + 30, 168], [gx + 30, 210]], { width: 1.7 }) + S.line(gx + 7, 154, gx + 30, 154, { width: 1.4 }) + S.line(gx + 30, 154, gx + 30, 168, { width: 1.4 });
    s += S.polygon([[gx + 9, 154], [gx + 17, 149], [gx + 17, 159]], { fill: INK, color: INK, width: 1 });
    s += S.ground(gx + 30, 210);
    s += S.text(gx + 38, 192, 'logic-level', { size: 10.5, color: MUT }) + S.text(gx + 38, 205, 'N-MOSFET', { size: 10.5, color: MUT });
    // load
    s += S.line(gx + 30, 40, gx + 100, 40, { width: 1.8 }) + S.text(gx + 40, 34, '+12 V', { size: 10.5, weight: 700, mono: true });
    s += S.line(gx + 30, 40, gx + 30, 56, { width: 1.7 });
    s += S.rect(gx + 14, 56, 32, 56, { fill: 'var(--c-panel)', color: ANA, width: 1.8, rx: 3 });
    s += S.text(gx + 54, 80, 'load', { size: 10.5, weight: 700, color: ANA });
    s += S.text(gx + 54, 94, 'LEDs,', { size: 9.5, color: MUT }) + S.text(gx + 54, 106, 'heater', { size: 9.5, color: MUT });
    s += S.text(x0 + 6, 238, 'the 100 kΩ pull-down keeps the load off', { size: 10.5, color: MUT });
    s += S.text(x0 + 6, 251, 'while the pin is still an input after reset', { size: 10.5, color: MUT });
    return s + S.close();
  }

  EL.lesson({
    id: 'mcu-interfacing',
    subcategory: 'microcontrollers',
    title: 'Interfacing a microcontroller',
    summary: 'Connecting a microcontroller to the world: switches with pull-ups and software debouncing, keypad matrix scanning, analog sensors through dividers, pin current budgets, LEDs, transistor and MOSFET drivers for relays and loads, opto-isolation, the UART, I²C and SPI serial buses, and making sounds.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Connect switches and keypads with pull-ups and remove contact bounce in software',
      'Check a design against the pin and chip current limits and choose resistors for LEDs and transistor drivers',
      'Choose between a transistor, a MOSFET, a relay and an optocoupler for driving a load',
      'Describe UART, I²C and SPI frames and calculate frame times and I²C address bytes',
      'Make tones with a timer and connect a buzzer or speaker safely',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 13, section 13.5 Interfacing with Microcontrollers (13.5.1 Switches to 13.5.7 LED Display Interfaces)' },
      { book: 'maini', where: 'Chapter 14, section 14.6 Interfacing Peripheral Devices with a Microcontroller (14.6.1–14.6.3: LEDs, relays, keyboards)' },
      { book: 'kleitz', where: 'Chapter 18, section 18-6 Data Acquisition and Control System Application' },
      { book: 'kleitz', where: 'Chapter 10, section 10-9 Using an Octal D Flip-Flop in a Microcontroller Application' },
      { book: 'mano', where: 'Chapter 11, section 11-4 Serial Communication' },
    ],
    tags: ['interfacing', 'pull-up', 'debounce', 'keypad', 'matrix', 'ADC input', 'sink', 'source', 'LED', 'transistor', 'MOSFET', 'relay', 'flyback diode', 'optocoupler', 'UART', 'baud', 'I²C', 'SPI', 'buzzer', 'speaker'],
    blocks: [
      {
        type: 'text',
        md:
          'A microcontroller pin is a little like a messenger who can only shout “yes” or “no”, and whisper at that: it can report whether a wire is high or low, and it can drive a wire high or low with a few milliamps. Everything else — the bouncing contacts of a real switch, a sensor that gives a voltage instead of a logic level, a motor that wants amps, a 120 V lamp on the AC line that must stay far away from the logic, another chip that speaks a protocol — needs a little circuit or a little software in between. That in-between is **interfacing**, and the same handful of ideas cover almost every case.',
      },
      { type: 'text', md: '## Reading a switch' },
      {
        type: 'text',
        md:
          'A CMOS input draws almost no current, so an input connected to nothing — a **floating** input — drifts wherever stray charge and 60 Hz line hum push it, and reads 0s and 1s at random. A switch alone therefore is not enough: it must be paired with a resistor that holds the pin at a known level while the switch is open. With a **[[Pull-up resistor|pull-up]]** the pin reads 1 until the button connects it to ground; the logic is *active low*, which is the usual choice because most microcontrollers have pull-ups built in (see [GPIO pins](#lesson-microcontrollers)).',
      },
      {
        type: 'figure',
        svg: switchFig(),
        caption: 'A pull-up (left) or pull-down (right) gives the input a defined level while the switch is open. With 10 kΩ and 5 V, a pressed button passes only 0.5 mA.',
      },
      { type: 'text', md: '## Debouncing in software' },
      {
        type: 'text',
        md:
          'Metal contacts do not close cleanly: they bounce for anything from a few hundred microseconds to 10 ms or more, so one press can look like a dozen. Hardware can fix it (an RC filter and a Schmitt trigger, or a latch — see [[Debouncing|debouncing]] in [setup, hold and metastability](#lesson-sequential-timing)), but with a microcontroller it is cheaper in software: look at the pin at regular intervals and accept a new level only when it has stayed the same for several looks in a row.',
      },
      {
        type: 'code',
        lang: 'c',
        caption: 'Debouncing a button on bit 2 of port B. Call debounce_tick() every 5 ms, for example from a timer interrupt; a press is accepted after 20 ms of steady low.',
        mark: [10, 11],
        code:
          '#include <stdint.h>\n' +
          '#include <avr/io.h>\n\n' +
          'static uint8_t stable = 1;          /* accepted level: 1 = released */\n' +
          'static uint8_t count  = 0;          /* ticks the raw level has differed */\n' +
          'volatile uint8_t presses = 0;       /* read and cleared by the main loop */\n\n' +
          'void debounce_tick(void) {\n' +
          '    uint8_t raw = (PINB >> 2) & 1;\n' +
          '    if (raw == stable)  count = 0;            /* nothing new, or a bounce ended */\n' +
          '    else if (++count >= 4) {                  /* 4 ticks x 5 ms = 20 ms steady  */\n' +
          '        stable = raw;\n' +
          '        count  = 0;\n' +
          '        if (stable == 0) presses++;           /* a new press (active low)        */\n' +
          '    }\n' +
          '}',
      },
      { type: 'text', md: '## Keypads: scanning a matrix' },
      {
        type: 'text',
        md:
          'Sixteen buttons on sixteen pins would use up a small microcontroller. A **keypad matrix** puts the keys at the crossings of 4 row wires and 4 column wires, so 8 pins read 16 keys. The program **[[Keypad scanning|scans]]** it: it drives one row low and leaves the others floating (as inputs), then reads the columns, which have pull-ups. A column that reads 0 has a pressed key on the driven row. Four rows, four reads, and the whole keypad is known; repeating that every few milliseconds also debounces it, as above.\n\n' +
          'Press three keys on the corners of a rectangle, though, and the current finds a path backward through them: the fourth corner looks pressed too. This **ghost** key is why keyboards that must handle many keys at once put a diode in series with every key.',
      },
      {
        type: 'formula',
        tex: R`\text{pins} = r + c \qquad \text{keys} = r \times c`,
        caption: 'A matrix of r rows and c columns',
        where: [['r', 'number of row wires'], ['c', 'number of column wires']],
      },
      {
        type: 'sim',
        id: 'keypad-scan',
        caption: 'Click keys to hold them down and watch the scan: one row is driven low at a time, and the column inputs show which keys are pressed on that row. Hold 1, 2 and 5 together and see the ghost; then add the diodes.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A keyboard has 64 keys in an 8 × 8 matrix. How many microcontroller pins does it need?',
          answer: 16,
          tolerance: 0,
          calc: '8+8',
          explain: R`$r + c = 8 + 8 =$ **16** pins, against 64 for one pin per key.`,
        },
      },
      { type: 'text', md: '## Analog inputs' },
      {
        type: 'text',
        md:
          'Many sensors change resistance — a thermistor with temperature, a light-dependent resistor with light, a potentiometer with position. Put the sensor in a [[Voltage divider|voltage divider]] with a fixed resistor and feed the middle point to an ADC pin; the reading then follows the sensor. The same divider scales down a voltage that is too high for the pin, such as a 12 V battery for a 3.3 V microcontroller. Two cautions: the ADC charges a small sampling capacitor at each conversion, so keep the divider’s resistance below about 10 kΩ (or add a capacitor of 10–100 nF from the pin to ground); and never let the pin go above the supply or below ground, or the clamp diodes will conduct.',
      },
      {
        type: 'example',
        title: 'Watching a 12 V battery with a 3.3 V microcontroller',
        problem: 'A lead-acid battery can reach 14.4 V while charging. Design a divider so that 14.4 V gives no more than 3.0 V at the ADC pin, using a 10 kΩ bottom resistor, and find what a 12-bit ADC with a 3.3 V reference reads when the battery is at 12.0 V.',
        steps: [
          R`The divider must divide by at least $14.4/3.0 = 4.8$: $(R_1 + 10\text{ k})/10\text{ k} \ge 4.8$, so $R_1 \ge 38$ kΩ. Take the next E12 value up, **39 kΩ** (ratio 4.9).`,
          R`At 12.0 V the pin sees $12.0 \times 10/(39 + 10) = 2.449$ V.`,
          R`Code $= 2.449/3.3 \times 4096 \approx$ **3040**.`,
          R`The divider is $49$ kΩ in total, so it draws only 0.24 mA from the battery, but the source resistance seen by the pin is $39 \parallel 10 \approx 8$ kΩ — under the 10 kΩ limit.`,
        ],
        answer: 'R₁ = 39 kΩ with 10 kΩ at the bottom; at 12.0 V the ADC reads about 3040.',
      },
      {
        type: 'text',
        md:
          'Some sensors do the divider’s job themselves and give a voltage that follows the measured quantity in a straight line. Two common temperature sensors show how to read them. The **LM35** gives **10 mV per °C** starting from 0 V at 0 °C, so 25 °C reads 250 mV. The **TMP36** has the same 10 mV per °C slope on top of a **500 mV offset** — 750 mV at 25 °C — so it can report temperatures below freezing without a negative supply: temperature in °C = (V − 0.5 V) / 10 mV. The ADC’s step size sets what you can resolve: a 10-bit ADC on a 5 V reference has 4.88 mV steps, about half a degree; the same ADC on an internal 1.1 V reference has steps of about 1.07 mV, a tenth of a degree, as long as the sensor’s voltage stays below 1.1 V.',
      },
      { type: 'text', md: '## How much can a pin drive?' },
      {
        type: 'text',
        md:
          'A pin’s output stage is a pair of small MOSFETs. It can **source** current (pin high, current flows out to a load returned to ground) or **sink** it (pin low, current flows in from a load returned to the supply). The datasheet gives three limits that all apply at once, and the voltage sags as the current grows, so a pin loaded near its limit is no longer a clean logic level.',
      },
      {
        type: 'table',
        caption: 'Typical current limits (always check the datasheet of your part)',
        head: ['Limit', '5 V AVR (e.g. ATmega328P)', '3.3 V ARM Cortex-M (typical)'],
        rows: [
          ['Per pin, for good logic levels', 'about 20 mA', '4–8 mA'],
          ['Per pin, absolute maximum', '40 mA', '20–25 mA'],
          ['Whole chip (all pins plus the supply)', '200 mA', 'about 100–150 mA'],
        ],
      },
      {
        type: 'text',
        md:
          R`An indicator LED is well within these limits: with a 5 V pin, a red LED ($V_F \approx 2.0$ V) and 10 mA, $R = (5 - 2.0)/0.010 = 300\ \Omega$, so use 330 Ω. Modern high-efficiency LEDs are bright at 2–5 mA, which spares the budget. The [displays lesson](#lesson-displays) handles many LEDs at once. Anything that needs more current than an LED — a relay, a motor, a lamp, a strip of LEDs — needs a driver.`,
      },
      { type: 'text', md: '## Driving bigger loads' },
      {
        type: 'figure',
        svg: driverFig(),
        caption: 'Two common drivers. An NPN transistor switches a relay coil; the flyback diode catches the coil’s voltage spike at switch-off. A logic-level MOSFET switches amps with almost no gate current.',
      },
      {
        type: 'text',
        md:
          R`An NPN [[Transistor switch|transistor switch]] takes a few milliamps from the pin and switches tens to hundreds of milliamps. To be sure it is fully on ([[Saturation|saturated]]), give it a base current of about one tenth to one twentieth of the load current — far more than $I_C/\beta$ would suggest — and limit that current with a base resistor. For amps, use a **logic-level** N-channel [[MOSFET]]: one whose on-resistance is specified at a gate voltage of 4.5 V, or 2.5 V for a 3.3 V microcontroller. A small series resistor (about 100 Ω) tames the current spike that charges the gate, and a 100 kΩ pull-down holds the gate low after reset, when every pin is still an input. A relay, solenoid or motor is an inductor: it needs a [[Flyback diode|flyback diode]] across it, or the voltage spike at switch-off will destroy the transistor. Level shifting between logic families, and open-collector and tri-state outputs, are covered in [interfacing logic families](#lesson-gate-outputs-interfacing); motors in [driving motors](#lesson-motor-drivers).`,
      },
      {
        type: 'formula',
        tex: R`I_B = \frac{I_C}{\beta_{forced}} \qquad R_B = \frac{V_{OH} - V_{BE}}{I_B}`,
        caption: 'Base resistor for a saturated NPN switch',
        where: [
          ['I_B', 'base current'],
          ['I_C', 'load (collector) current'],
          ['\\beta_{forced}', 'chosen ratio $I_C/I_B$, typically 10–20 for a hard switch'],
          ['R_B', 'base resistor'],
          ['V_{OH}', 'high output voltage of the pin'],
          ['V_{BE}', 'base–emitter voltage, about 0.7 V'],
        ],
      },
      {
        type: 'example',
        title: 'Driving a 12 V relay from a 5 V pin',
        problem: 'A 12 V relay coil has a resistance of 160 Ω. It is switched by an NPN transistor from a 5 V microcontroller pin. Choose the base resistor for a forced β of 15, and check the pin current.',
        steps: [
          R`Coil current: $I_C = 12\text{ V}/160\ \Omega = 75$ mA (ignoring the transistor’s small saturation voltage). Far too much for the pin, fine for a small transistor.`,
          R`Base current: $I_B = 75/15 = 5$ mA.`,
          R`$R_B = (5 - 0.7)/5\text{ mA} = 860\ \Omega$. Take the next lower E12 value, **820 Ω**, which gives $4.3/820 = 5.2$ mA — a little more drive, which is the safe side.`,
          'The pin supplies 5.2 mA: well inside its 20 mA rating. Add a 1N4148 or 1N4001 diode across the coil, cathode to +12 V.',
        ],
        answer: '$R_B$ = 820 Ω, drawing about 5.2 mA from the pin, with a flyback diode across the coil.',
      },
      {
        type: 'keys',
        title: 'Base resistor for the relay driver',
        calc: [{ expr: '12/160', label: 'Coil current', unit: 'A' }, { expr: 'Ans/15', label: 'Base current', unit: 'A' }, { expr: '(5-0.7)/Ans', label: 'Base resistor', unit: 'Ω' }],
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Line-voltage loads (120 V)',
        md: 'A relay can switch an appliance on the 120 V, 60 Hz AC line, but the line-voltage side of the board is a shock and fire hazard: 120 V can kill. Do not build or probe line-voltage wiring yourself: use a ready-made, certified (UL- or ETL-listed) relay module or smart plug in a closed enclosure, or have a licensed electrician do the line-voltage work. Develop and test your circuit with a low-voltage load (a 12 V lamp) and never work on a board while it is connected to the AC line. Keep the low-voltage and line-voltage sides well apart, as the relay or an optocoupler is designed to allow.',
      },
      { type: 'text', md: '## Opto-isolation' },
      {
        type: 'text',
        md:
          'Sometimes the two sides must not share a ground at all: a noisy motor supply, a long cable to another building, an industrial 24 V input, or a circuit at a dangerous voltage. An **[[Optocoupler|optocoupler]]** carries the signal across as light: an LED on one side, a phototransistor on the other, sealed in one package that withstands thousands of volts between them. The microcontroller pin drives the LED through a resistor (5–10 mA); on the far side the phototransistor pulls a line low against a pull-up, so the logic is inverted. The output current is only a fraction of the LED current (the current-transfer ratio, often 50–200 %), and simple types switch in microseconds, too slowly for fast serial data. More in [optoelectronics](#lesson-optoelectronics).',
      },
      { type: 'text', md: '## Serial buses: UART, I²C and SPI' },
      {
        type: 'text',
        md:
          'Most sensors, displays, memories and radios connect to a microcontroller over a serial link — a few wires that carry data one bit at a time. Three kinds cover nearly everything, and most microcontrollers have hardware for all three.\n\n' +
          '**[[UART]]** (asynchronous serial). No clock wire: transmitter and receiver agree on a **[[Baud rate|baud rate]]** beforehand. The line idles high; a frame starts with a **start bit** (0), carries 5–9 data bits **least significant first**, an optional [[Parity bit|parity bit]], and ends with one or two **stop bits** (1). The receiver times the bits from the start bit’s falling edge and samples each in its middle, so both clocks must agree to within a few percent. The common format “8N1” — 8 data bits, no parity, 1 stop bit — sends 10 bits per byte. Two wires, TX and RX, cross over between the devices; a common ground is the third. ([[RS-232]] ports use the same frames at ±5 to ±12 V with the logic inverted, so they need a converter chip; USB–serial adapters do the conversion for a PC.)',
      },
      {
        type: 'formula',
        tex: R`t_{frame} = \frac{n}{\text{baud}} \qquad n = 1 + d + p + s`,
        caption: 'Time to send one UART frame',
        where: [
          ['t_{frame}', 'time for one character'],
          ['n', 'bits in the frame'],
          ['d', 'data bits (usually 8)'],
          ['p', 'parity bits (0 or 1)'],
          ['s', 'stop bits (1 or 2)'],
          ['\\text{baud}', 'bit rate in bits per second'],
        ],
      },
      {
        type: 'text',
        md:
          R`One bit lasts $1/\text{baud}$: 104 µs at 9600 baud and 8.68 µs at 115,200 baud. The UART makes its bit clock by dividing the system clock by a whole number, and most UARTs sample every bit 16 times, so the rates they can actually produce are $f_{clk}/(16 \times \text{divisor})$. (On an AVR the register UBRR holds the divisor minus 1; other families have their own baud-rate registers.) The receiver samples the last bit of a 10-bit frame 9.5 bit times after the start edge, so the two ends together may differ by no more than about 5 %; the usual rule is to keep each end within about **±2 %** of the nominal rate.`,
      },
      {
        type: 'example',
        title: 'Will 115,200 baud work from a 16 MHz clock?',
        problem: 'A UART that samples each bit 16 times runs from a 16 MHz system clock. Find the divisor and the error for 9600 baud and for 115,200 baud.',
        steps: [
          R`9600 baud: $16\text{ MHz}/(16 \times 9600) = 104.17$, so use the divisor 104. Actual rate: $16\text{ MHz}/(16 \times 104) = 9615$ baud, only 0.16 % fast.`,
          R`115,200 baud: $16\text{ MHz}/(16 \times 115,200) = 8.68$, so the nearest divisor is 9. Actual rate: $16\text{ MHz}/(16 \times 9) = 111,111$ baud.`,
          R`Error: $(111,111 - 115,200)/115,200 = -3.5$ % — outside ±2 %, so characters may be garbled.`,
          'The cure is a clock that divides exactly. This is why crystals such as 11.0592 MHz exist: 11,059,200/(16 × 115,200) = 6 with nothing left over. (Many UARTs can also sample 8 times per bit; with 16 MHz that gives the divisor 17 and 117,647 baud, 2.1 % fast — a borderline result.)',
        ],
        answer: '9600 baud: divisor 104, +0.16 %. 115,200 baud: divisor 9, −3.5 % — too far off; use a “baud-rate” crystal such as 11.0592 MHz.',
      },
      {
        type: 'keys',
        title: 'Baud-rate error at 115,200 baud from 16 MHz',
        calc: [{ expr: '16e6/(16*115200)', label: 'Ideal divisor' }, { expr: '16e6/(16*9)', label: 'Actual baud rate with divisor 9' }, { expr: '(Ans-115200)/115200*100', label: 'Error in percent' }],
        caption: 'Round the first result to a whole number before the second line.',
      },
      {
        type: 'text',
        md:
          '**[[I²C]]** (inter-integrated circuit, also called TWI). Two wires, SDA (data) and SCL (clock), shared by up to dozens of chips. Every device has [[Open-collector output|open-drain]] outputs: it can only pull a line low, and resistors (typically 2.2–10 kΩ) pull it up — so no two devices can ever fight. The controller starts a transfer with a **START** condition (SDA falls while SCL is high), sends a **7-bit address and a read/write bit**, and the device with that address answers by pulling SDA low on the ninth clock: the **acknowledge** (ACK). Each data byte is then acknowledged by whichever side received it, and a **STOP** (SDA rises while SCL is high) ends the transfer. Standard speed is 100 kHz, fast mode 400 kHz.\n\n' +
          '**[[SPI]]** (serial peripheral interface). Four wires: a clock SCLK, data out MOSI (controller out, peripheral in — also called COPI), data in MISO (CIPO), and an active-low **chip select** per device. It is a ring of two [[Shift register|shift registers]]: each clock moves one bit out and one bit in, so it is full duplex, needs no addresses and has no acknowledge. Four **modes** (0–3) set the clock’s idle level (CPOL) and the edge on which data is sampled (CPHA); both ends must use the same one. SPI runs at several MHz, even tens of MHz, which suits displays, SD cards and fast ADCs.',
      },
      {
        type: 'sim',
        id: 'serial-bus-explorer',
        caption: 'Send one byte on each bus and read the waveforms bit by bit: the UART’s start, data, parity and stop bits; the I²C address byte with its R/W bit and acknowledge; the SPI clock mode and its sampling edges.',
      },
      {
        type: 'table',
        caption: 'The three serial buses side by side',
        head: ['', 'UART', 'I²C', 'SPI'],
        rows: [
          ['Signal wires', '2 (TX, RX) + ground', '2 (SDA, SCL) + ground', '3 + one select per device, + ground'],
          ['Clock', 'none: agreed baud rate', 'from the controller', 'from the controller'],
          ['Typical speed', '9600 baud – 1 Mbaud', '100 kHz, 400 kHz', '1–50 MHz'],
          ['Choosing a device', 'point to point', '7-bit address in each transfer', 'a chip-select wire each'],
          ['Directions', 'both at once', 'one at a time', 'both at once'],
          ['Acknowledge', 'none', 'every byte', 'none'],
          ['Typical use', 'PC link, GPS, Bluetooth modules', 'sensors, real-time clocks, EEPROMs', 'displays, SD cards, fast ADCs, flash'],
        ],
      },
      {
        type: 'example',
        title: 'The I²C address byte',
        problem: 'A temperature sensor has the 7-bit I²C address 48h. What byte does the controller send after START to read from it, and what is it to write to it?',
        steps: [
          R`The address goes in the top seven bits, so shift it left one place: $48\text{h} \times 2 = 90\text{h}$ (1001 000**0**).`,
          'The last bit is R/W: 1 for read, 0 for write.',
          'Read: 90h + 1 = **91h** (1001 0001). Write: **90h**.',
          'Datasheets sometimes quote these 8-bit values as “the address”; if a device does not answer, check which form you were given.',
        ],
        answer: 'Read: 91h; write: 90h.',
      },
      {
        type: 'keys',
        title: 'The read address byte on the calculator',
        calc: { hex: '48+48+1', label: '48h doubled (shifted left one place), plus 1 for read' },
        caption: 'Type a hexadecimal number after 0x and read the answer on the HEX line under the result.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A UART sends 8N1 frames (8 data bits, no parity, 1 stop bit) at 9600 baud with no gaps. How many bytes per second does it carry?',
          answer: 960,
          tolerance: 0,
          calc: '9600/(1+8+0+1)',
          explain: R`Each byte costs $1 + 8 + 1 = 10$ bits, so $9600/10 =$ **960 bytes per second**.`,
        },
      },
      { type: 'text', md: '## Making sounds' },
      {
        type: 'text',
        md:
          'An **active** piezo buzzer has its own oscillator: switch it on with a pin (it draws a few milliamps) and it beeps at its fixed pitch. A **passive** buzzer or a small speaker needs the microcontroller to make the tone — a square wave from a timer that toggles a pin each time it reaches the compare value. A piezo disc can hang straight on the pin; a speaker cannot (an 8 Ω speaker on 5 V would want 625 mA), so drive it through a transistor with a series resistor, or through a small audio amplifier, and add a capacitor in series to block DC. Filtering a fast PWM output with an RC low-pass turns it into a crude DAC for simple sound. More in [audio electronics](#lesson-audio-electronics).',
      },
      {
        type: 'formula',
        tex: R`f = \frac{f_{clk}}{2\,N\,(OCR + 1)}`,
        caption: 'Tone from a timer that toggles a pin on every compare match',
        where: [
          ['f', 'tone frequency'],
          ['f_{clk}', 'system clock'],
          ['N', 'prescaler ratio'],
          ['OCR', 'compare value (the timer restarts after reaching it)'],
        ],
      },
      {
        type: 'example',
        title: 'Concert A from an 8-bit timer',
        problem: 'Make a 440 Hz tone from a 16 MHz clock with an 8-bit timer (OCR at most 255). Which prescaler works, and what is the exact frequency?',
        steps: [
          R`With $N = 64$: $OCR + 1 = 16\text{ MHz}/(2 \times 64 \times 440) = 284.1$ — too big for 8 bits.`,
          R`With $N = 256$: $OCR + 1 = 16\text{ MHz}/(2 \times 256 \times 440) = 71.02$, so $OCR = 70$.`,
          R`Check: $f = 16\text{ MHz}/(2 \times 256 \times 71) = 440.1$ Hz — 0.03 % sharp, far closer than any ear can tell.`,
        ],
        answer: 'Prescaler 256, OCR = 70, giving 440.1 Hz.',
      },
      {
        type: 'keypoints',
        items: [
          'Never leave an input floating: a pull-up (often built in) makes a switch read 1 released, 0 pressed. Debounce in software by accepting a level only after it has been steady for 10–20 ms.',
          R`A keypad matrix reads $r \times c$ keys with $r + c$ pins by driving one row low at a time and reading the columns; three pressed keys can create a ghost unless each key has a diode.`,
          'Sensors that change resistance go into a voltage divider to an ADC pin; keep the source resistance low and the voltage within the supply.',
          'A pin can give about 20 mA (less on 3.3 V parts) within a whole-chip limit. LEDs need a series resistor; anything larger needs a transistor or a logic-level MOSFET, and inductive loads a flyback diode.',
          R`For a saturated NPN switch choose $I_B \approx I_C/10$ to $I_C/20$ and $R_B = (V_{OH} - V_{BE})/I_B$.`,
          'Opto-isolators carry signals between circuits that must not share a ground. Line-voltage (120 V) wiring belongs in certified modules, not on a hobby board.',
          R`UART: no clock, start bit + LSB-first data + optional parity + stop, $t = n/\text{baud}$. I²C: two open-drain wires, 7-bit address + R/W, every byte acknowledged. SPI: clock, two data lines and a select per device, full duplex, four modes.`,
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why does a push-button input need a pull-up or pull-down resistor?',
        choices: ['So that the pin has a defined level while the switch is open', 'To limit the current through the switch when it is open', 'To debounce the contacts', 'To protect the pin from static electricity'],
        answer: 0,
        explain: 'An open switch leaves a high-impedance CMOS input floating, so it would read at random. The resistor sets the level; it does not remove bounce.',
      },
      {
        type: 'numeric',
        q: 'What is the largest number of keys a matrix can have if it may use 12 microcontroller pins?',
        answer: 36,
        tolerance: 0,
        calc: '6*6',
        explain: R`With $r + c = 12$ the product $r \times c$ is largest for $r = c = 6$: **36** keys.`,
      },
      {
        type: 'numeric',
        q: 'A 5 V microcontroller pin switches a 120 mA lamp through an NPN transistor. With a forced β of 10 and $V_{BE}$ = 0.7 V, what base resistor is needed?',
        answer: 358,
        unit: 'Ω',
        tolerance: 0.02,
        calc: [{ expr: '0.12/10', label: 'Base current', unit: 'A' }, { expr: '(5-0.7)/Ans', label: 'Base resistor', unit: 'Ω' }],
        explain: R`$I_B = 120/10 = 12$ mA; $R_B = 4.3/0.012 \approx$ **358 Ω** (use 330 Ω). The pin then supplies 12–13 mA, within its rating.`,
      },
      {
        type: 'mcq',
        q: 'What does a flyback diode across a relay coil do?',
        choices: ['It gives the coil current a path when the transistor turns off, so the voltage spike cannot damage the transistor', 'It stops the relay from chattering', 'It makes the relay switch faster', 'It protects the coil against reverse supply polarity'],
        answer: 0,
        explain: 'The coil’s current cannot stop instantly; without the diode it would force a spike of hundreds of volts across the transistor. With the diode the current circulates and dies away safely (the relay releases a little more slowly).',
      },
      {
        type: 'numeric',
        q: 'A UART sends a frame with 8 data bits, even parity and 1 stop bit at 19,200 baud. How long does one frame take?',
        answer: 0.573,
        unit: 'ms',
        tolerance: 0.01,
        calc: { expr: '(1+8+1+1)/19200', unit: 's' },
        explain: R`$n = 1 + 8 + 1 + 1 = 11$ bits; $t = 11/19,200 \approx$ **0.573 ms**.`,
      },
      {
        type: 'text',
        q: 'An I²C display has the 7-bit address 3Ch. What address byte does the controller send to **write** to it? Give it in hexadecimal.',
        answer: EL.memKit.hexAnswers(0x78, 2),
        placeholder: 'e.g. A0',
        explain: '3Ch shifted left one place is 78h, and the write bit is 0: **78h** (0111 1000).',
      },
      {
        type: 'multi',
        q: 'Which statements about I²C are true? (Choose all that apply.)',
        choices: ['Devices can only pull the lines low; resistors pull them high', 'Each byte is followed by an acknowledge bit', 'The controller chooses a device by sending its address', 'Data travels in both directions at the same time'],
        answer: [0, 1, 2],
        explain: 'I²C uses open-drain outputs with pull-ups, addresses and acknowledges every byte, but its single data line carries one direction at a time. SPI is the full-duplex one.',
      },
      {
        type: 'tf',
        q: 'In SPI, every byte is followed by an acknowledge bit from the peripheral.',
        answer: false,
        explain: 'SPI has no acknowledge and no addresses: the chip-select wire picks the device, and the controller cannot tell from the bus alone whether anyone listened.',
      },
      {
        type: 'match',
        q: 'Match each interface with its description.',
        pairs: [
          ['UART', 'no clock wire; start and stop bits frame each byte'],
          ['I²C', 'two open-drain wires shared by many addressed devices'],
          ['SPI', 'clock, two data wires and a select line per device'],
          ['Optocoupler', 'carries a signal across an insulating gap as light'],
        ],
        explain: 'These are the four ways the lesson connects a microcontroller to other circuits.',
      },
      { type: 'gen', exercise: 'mcu-base-resistor' },
      {
        type: 'numeric',
        q: 'A UART that samples each bit 16 times runs from an 8 MHz clock and is set to the divisor 4 to get as near as it can to 115,200 baud. By how many percent is the actual baud rate too fast?',
        answer: 8.507,
        unit: '%',
        tolerance: 0.01,
        calc: [{ expr: '8e6/(16*4)', label: 'Actual baud rate' }, { expr: '(Ans-115200)/115200*100', label: 'Error in percent' }],
        hint: 'The actual rate is the clock divided by 16 and by the divisor. Compare it with 115,200.',
        explain: R`Actual rate: $8\text{ MHz}/(16 \times 4) = 125,000$ baud. Error: $(125,000 - 115,200)/115,200 =$ **+8.5 %** — far outside the ±2 % that a UART link tolerates, so this clock cannot be used for 115,200 baud (the divisor 5 gives 100,000 baud, 13 % slow).`,
      },
    ],
  });
})();
