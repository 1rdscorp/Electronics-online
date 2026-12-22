/* Digital → Combinational building blocks — lesson: LED, seven-segment and LCD displays */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.memKit.svg;
  const DIG = 'var(--c-digital)';
  const ANA = 'var(--c-analog)';
  const MUT = 'var(--c-muted)';
  const INK = 'var(--c-ink)';
  const LIT = 'var(--c-bad)';

  /* Vertical LED symbol, anode at (x, y1), cathode at (x, y2). */
  function ledV(x, y1, y2, col) {
    const m = (y1 + y2) / 2;
    let s = S.line(x, y1, x, m - 7, { width: 1.6 }) + S.line(x, m + 7, x, y2, { width: 1.6 });
    s += S.polygon([[x - 8, m - 7], [x + 8, m - 7], [x, m + 6]], { fill: col || LIT, color: col || LIT, width: 1.2 });
    s += S.line(x - 8, m + 7, x + 8, m + 7, { color: col || LIT, width: 2 });
    s += S.arrow(x + 9, m - 2, x + 17, m - 9, { color: col || LIT, width: 1.1, head: 4 }) + S.arrow(x + 11, m + 4, x + 19, m - 3, { color: col || LIT, width: 1.1, head: 4 });
    return s;
  }
  function resV(x, y1, y2) {
    const pts = [[x, y1], [x, y1 + 5]];
    const body = y2 - y1 - 10;
    for (let i = 0; i < 6; i++) pts.push([x + (i % 2 ? -5 : 5), y1 + 5 + (body * (i + 0.5)) / 6]);
    pts.push([x, y2 - 5], [x, y2]);
    return S.poly(pts, { width: 1.5 });
  }

  /* A seven-segment digit with its segment names, and the two ways the LEDs are joined. */
  function segFig() {
    const W = 600, H = 250;
    let s = S.open(W, H, 'Left: a seven-segment digit with its segments named a at the top, then b, c, d, e and f clockwise, g in the middle and dp the decimal point. Middle: in a common-cathode display all the LED cathodes join at one pin, which goes to ground, and each segment pin drives an anode through its own resistor, so a high level lights the segment. Right: in a common-anode display all the anodes join at one pin, which goes to the supply, and a low level on a segment pin lights the segment.');
    // digit
    const x0 = 40, y0 = 40, w = 70, h = 140, t = 12;
    const hseg = (x, y) => S.polygon([[x, y], [x + t / 2, y - t / 2], [x + w - t / 2, y - t / 2], [x + w, y], [x + w - t / 2, y + t / 2], [x + t / 2, y + t / 2]], { fill: LIT, color: LIT, width: 1 });
    const vseg = (x, y) => S.polygon([[x, y], [x + t / 2, y + t / 2], [x + t / 2, y + h / 2 - t / 2], [x, y + h / 2], [x - t / 2, y + h / 2 - t / 2], [x - t / 2, y + t / 2]], { fill: LIT, color: LIT, width: 1 });
    s += S.rect(x0 - 22, y0 - 26, w + 60, h + 52, { fill: 'var(--c-panel)', color: 'var(--c-line)', rx: 6 });
    s += hseg(x0, y0) + hseg(x0, y0 + h / 2) + hseg(x0, y0 + h);
    s += vseg(x0, y0) + vseg(x0 + w, y0) + vseg(x0, y0 + h / 2) + vseg(x0 + w, y0 + h / 2);
    s += S.circle(x0 + w + 16, y0 + h + 2, 5, { fill: LIT, color: LIT, width: 1 });
    const L = (x, y, n) => S.text(x, y, n, { anchor: 'middle', size: 13, weight: 700, color: 'var(--c-bg)' });
    s += L(x0 + w / 2, y0 + 5, 'a') + L(x0 + w, y0 + h / 4 + 5, 'b') + L(x0 + w, y0 + (3 * h) / 4 + 5, 'c') + L(x0 + w / 2, y0 + h + 5, 'd');
    s += L(x0, y0 + (3 * h) / 4 + 5, 'e') + L(x0, y0 + h / 4 + 5, 'f') + L(x0 + w / 2, y0 + h / 2 + 5, 'g');
    s += S.text(x0 + w + 16, y0 + h + 22, 'dp', { anchor: 'middle', size: 11, weight: 700, color: MUT });
    s += S.text(x0 + w / 2, 240, 'the digit 8.', { anchor: 'middle', size: 11, color: MUT });
    // common cathode
    const cc = (xa, ca) => {
      let o = S.text(xa, 18, ca ? 'common anode' : 'common cathode', { size: 12.5, weight: 700, color: ca ? ANA : DIG });
      const xs = [xa + 20, xa + 70, xa + 120];
      const names = ['a', 'b', 'g'];
      if (ca) {
        o += S.line(xa, 46, xa + 190, 46, { width: 1.8 }) + S.text(xa + 190, 40, '+5 V', { anchor: 'end', size: 10.5, weight: 700, mono: true });
        o += S.text(xa + 150, 80, '…', { size: 16, weight: 700 });
        xs.forEach((x, i) => {
          o += S.dot(x, 46) + ledV(x, 46, 104) + resV(x, 104, 150) + S.line(x, 150, x, 172, { width: 1.5 });
          o += S.circle(x, 176, 4, { fill: 'var(--c-panel)', color: INK, width: 1.4 });
          o += S.text(x, 198, names[i], { anchor: 'middle', size: 12, weight: 700, mono: true, color: ANA });
        });
        o += S.text(xa, 222, 'a segment lights when its pin is LOW', { size: 10.5, color: ANA });
        o += S.text(xa, 236, '(the pin sinks the current)', { size: 10.5, color: MUT });
      } else {
        xs.forEach((x, i) => {
          o += S.text(x, 40, names[i], { anchor: 'middle', size: 12, weight: 700, mono: true, color: DIG });
          o += S.circle(x, 50, 4, { fill: 'var(--c-panel)', color: INK, width: 1.4 }) + S.line(x, 54, x, 62, { width: 1.5 });
          o += resV(x, 62, 108) + ledV(x, 108, 166) + S.dot(x, 166);
        });
        o += S.text(xa + 150, 140, '…', { size: 16, weight: 700 });
        o += S.line(xa + 20, 166, xa + 190, 166, { width: 1.8 }) + S.line(xa + 160, 166, xa + 160, 180, { width: 1.8 }) + S.ground(xa + 160, 180);
        o += S.text(xa + 172, 160, 'COM', { size: 10, weight: 700, mono: true, color: MUT });
        o += S.text(xa, 222, 'a segment lights when its pin is HIGH', { size: 10.5, color: DIG });
        o += S.text(xa, 236, '(the pin sources the current)', { size: 10.5, color: MUT });
      }
      return o;
    };
    s += cc(180, false);
    s += cc(400, true);
    return s + S.close();
  }

  /* AC drive of an LCD segment with an XOR gate. */
  function lcdDriveFig() {
    const W = 600, H = 222;
    let s = S.open(W, H, 'Waveforms of an LCD driven with alternating current. The backplane BP is a square wave. An off segment gets the same square wave, so the voltage across it is always zero. An on segment gets the inverted square wave, produced by an XOR gate of the backplane with the segment data, so the voltage across it swings between plus and minus the supply and averages zero.');
    const x0 = 150, x1 = 580, per = (x1 - x0) / 4;
    const sq = (y, inv, col) => {
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const hi = (i % 2 === 0) !== inv;
        const yy = hi ? y - 12 : y + 12;
        pts.push([x0 + (i * per) / 2, yy], [x0 + ((i + 1) * per) / 2, yy]);
        if (i < 7) pts.push([x0 + ((i + 1) * per) / 2, ((i + 1) % 2 === 0) !== inv ? y - 12 : y + 12]);
      }
      return S.poly(pts, { color: col, width: 1.8 });
    };
    const lab = (y, a, b) => S.text(12, y + 4, a, { size: 12, weight: 700 }) + S.text(12, y + 18, b, { size: 10, color: MUT });
    s += lab(34, 'BP', 'backplane');
    s += sq(34, false, INK);
    s += lab(82, 'SEG off', 'same as BP');
    s += sq(82, false, MUT);
    s += lab(130, 'SEG on', 'BP XOR 1');
    s += sq(130, true, DIG);
    s += lab(184, 'on − BP', 'across the LC');
    // across the on segment: ±V
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const yy = i % 2 === 0 ? 184 + 16 : 184 - 16;
      pts.push([x0 + (i * per) / 2, yy], [x0 + ((i + 1) * per) / 2, yy]);
    }
    s += S.line(x0, 184, x1, 184, { color: MUT, width: 1, dash: '3 3' });
    s += S.poly(pts, { color: LIT, width: 1.8 });
    s += S.text(x1, 214, 'average 0 V: no DC, so the liquid crystal lasts', { anchor: 'end', size: 10.5, color: MUT });
    s += S.text(132, 172, '+V', { anchor: 'end', size: 10, mono: true, color: MUT }) + S.text(132, 204, '−V', { anchor: 'end', size: 10, mono: true, color: MUT });
    return s + S.close();
  }

  EL.lesson({
    id: 'displays',
    subcategory: 'combinational',
    title: 'LED, seven-segment and LCD displays',
    summary: 'How digital circuits show numbers and text: LED indicators and their resistors, common-anode and common-cathode seven-segment displays, decoder/driver chips, multiplexed displays and persistence of vision, LED matrices and Charlieplexing, twisted-nematic LCDs with their AC drive, HD44780 character modules, and a glance at OLED and e-paper.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Choose the series resistor for an LED and for each segment of a seven-segment display',
      'Tell common-anode from common-cathode displays and pick a matching decoder/driver',
      'Calculate digit time, duty cycle and peak current for a multiplexed display',
      'Explain how a twisted-nematic LCD cell blocks light and why it must be driven with AC',
      'Send commands and characters to an HD44780-type character LCD, and compare LCD, OLED and e-paper',
    ],
    references: [
      { book: 'kleitz', where: 'Chapter 12, section 12-6 Seven-Segment LED Display Decoders: The 7447 IC and VHDL Description' },
      { book: 'maini', where: 'Chapter 2, section 2.5 Seven-segment Display Code' },
      { book: 'sarkar', where: 'Chapter 1, sections 1.32 Seven Segment LED Display and 1.33 Decoder Driver IC and Its Application' },
      { book: 'sarkar', where: 'Chapter 4, section 4.12 Display Devices' },
      { book: 'scherz', where: 'Chapter 12, section 12.10 Displays (12.10.1 LED Displays, 12.10.2 Liquid-Crystal Displays); Chapter 13, section 13.5.7 LED Display Interfaces' },
      { book: 'maini', where: 'Chapter 14, sections 14.6.4 Interfacing Seven-Segment Displays and 14.6.5 Interfacing LCD Displays' },
      { book: 'brown', where: 'Chapter 4, section 4.4 Code Converters (BCD-to-7-segment decoder)' },
      { book: 'merrick', where: 'Chapter 8, Using the Seven-Segment Display' },
    ],
    tags: ['display', 'LED', 'seven-segment', 'common anode', 'common cathode', '7447', '4511', 'decoder/driver', 'multiplexing', 'persistence of vision', 'LED matrix', 'Charlieplexing', 'LCD', 'twisted nematic', 'polarizer', 'HD44780', 'OLED', 'e-paper'],
    blocks: [
      {
        type: 'text',
        md:
          'Every number you read from a gadget is made by switching tiny areas on and off. A clock radio lights seven bars to make each digit; a calculator darkens seven patches of liquid crystal; a scoreboard flashes its digits one after another so fast that you see them all at once. This lesson covers the three ideas behind almost every simple display: **decoding** a number into bars, **sharing wires** by multiplexing (and letting the slowness of the eye hide it), and the **liquid crystal**, which makes no light at all but decides whether light gets through.',
      },
      { type: 'text', md: '## LED indicators' },
      {
        type: 'text',
        md:
          R`A [[Light-emitting diode|light-emitting diode]] lights when a forward current flows, and its forward voltage $V_F$ depends on the color: the shorter the wavelength, the higher the voltage. Like any diode it must not be connected straight across a supply: once it conducts, the current rises steeply with voltage, so a **series resistor** sets the current.`,
      },
      {
        type: 'formula',
        tex: R`R = \frac{V_S - V_F}{I_F}`,
        caption: 'Series resistor for an LED',
        where: [
          ['R', 'series resistor'],
          ['V_S', 'supply or logic-high voltage driving the LED (minus any transistor drop)'],
          ['V_F', 'LED forward voltage at the chosen current'],
          ['I_F', 'chosen forward current'],
        ],
      },
      {
        type: 'table',
        caption: 'Typical forward voltages at about 10–20 mA (check the datasheet)',
        head: ['Color', '$V_F$', 'Material'],
        rows: [
          ['infrared', '1.2–1.5 V', 'GaAs'],
          ['red', '1.8–2.2 V', 'GaAsP, AlGaInP'],
          ['orange, yellow', '2.0–2.2 V', 'GaAsP, AlGaInP'],
          ['green (yellow-green)', '2.0–2.4 V', 'GaP'],
          ['green (true green), blue, white', '2.8–3.4 V', 'InGaN (white: blue plus a phosphor)'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 5 V logic output lights a yellow LED ($V_F$ = 2.1 V) at 15 mA. What series resistor is needed?',
          answer: 193.3,
          unit: 'Ω',
          tolerance: 0.02,
          calc: '(5-2.1)/0.015',
          explain: R`$R = (5 - 2.1)/0.015 \approx$ **193 Ω**; a standard 200 Ω gives 14.5 mA.`,
        },
      },
      { type: 'text', md: '## Seven-segment displays' },
      {
        type: 'text',
        md:
          'A [[Seven-segment display|seven-segment display]] is eight LEDs in one package: seven bars named **a** to **g** clockwise from the top, with **g** in the middle, plus a decimal point **dp**. To save pins, one end of every LED is joined inside: either all the cathodes (**[[Common cathode|common cathode]]**, CC) or all the anodes (**[[Common anode|common anode]]**, CA). Which segments make each digit is worked out in [decoders and encoders](#lesson-decoders-encoders).',
      },
      {
        type: 'figure',
        svg: segFig(),
        caption: 'Segment names, and the two ways the LEDs are joined. Each segment has its own resistor; one resistor in the common line would make a 1 (two segments) brighter than an 8 (seven segments).',
      },
      {
        type: 'compare',
        items: [
          { title: 'Common cathode', md: 'COM goes to ground (or to a transistor that switches it to ground). A segment pin driven **high** lights its segment: the driver **sources** current. Needs **active-high** driver outputs.' },
          { title: 'Common anode', md: 'COM goes to the positive supply. A segment pin pulled **low** lights its segment: the driver **sinks** current. Needs **active-low** outputs — the natural fit for TTL and open-collector drivers, which sink current better than they source it.' },
        ],
      },
      { type: 'text', md: '## Decoder/driver chips' },
      {
        type: 'text',
        md:
          'A logic gate output cannot always supply 10–20 mA per segment, so displays are often driven by a **[[Decoder/driver|decoder/driver]]**: a BCD-to-seven-segment decoder with strong outputs. Two classic families show the two styles:',
      },
      {
        type: 'table',
        caption: 'Two classic BCD-to-seven-segment decoder/drivers',
        head: ['', '7447 / 74LS47 style', '4511 style (CMOS)'],
        rows: [
          ['Display', 'common anode', 'common cathode'],
          ['Outputs', 'active-low, open-collector: sink up to about 24–40 mA', 'active-high: source up to about 25 mA'],
          ['Inputs above 9', 'odd symbols', 'blank display'],
          ['Extra pins', 'lamp test; ripple-blanking in/out to suppress leading zeros', 'lamp test; blanking; a **latch** that holds the digit'],
          ['Digits 6 and 9', 'without the “tails” (6 without segment a, 9 without segment d)', 'also without tails'],
          ['Supply', '5 V', '3–15 V'],
        ],
      },
      {
        type: 'text',
        md:
          'Ripple blanking chains the digits of a multi-digit display so that leading zeros go dark: a digit that holds 0 and whose ripple-blanking input is active blanks itself and passes the signal on to the next digit down. Related chips drive LCDs (the 4543 has a phase input for the AC drive described below), and modern display drivers such as the MAX7219 take data over a serial bus and handle eight multiplexed digits by themselves. With a microcontroller you can drop the decoder altogether: a lookup table in the program holds the segment pattern of every digit — and there you are free to draw the 6 and the 9 with their tails (segments a and d lit), as the simulations and exercises in this lesson do. (The 74LS247 and 74LS248 are versions of the classic decoders that add the tails.)',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A design uses a common-cathode display. Which decoder/driver style suits it?',
          choices: ['A 4511-style driver with active-high outputs', 'A 7447-style driver with active-low open-collector outputs', 'Either, as long as a resistor is placed in the common line', 'Neither: common-cathode displays need a microcontroller'],
          answer: 0,
          explain: 'With the cathodes at ground a segment needs a high level and a sourced current, which the 4511’s active-high outputs give. The 7447 sinks current and suits common anode.',
        },
      },
      { type: 'text', md: '## Multiplexed displays' },
      {
        type: 'text',
        md:
          'Four digits with eight segments each would need 32 driver pins. A **[[Multiplexed display|multiplexed display]]** joins the same segment of every digit — all the a’s together, all the b’s together — so eight segment lines serve all the digits, and each digit’s common pin is switched by its own transistor. The controller then shows the digits **one at a time**: it puts digit 0’s pattern on the segment lines and turns digit 0 on, a few milliseconds later digit 1, and so on around again. Above about 60–100 complete cycles per second the eye cannot follow — it averages light over a few tens of milliseconds, the **[[Persistence of vision|persistence of vision]]** — and all the digits seem lit at once. Four digits then need 8 + 4 = 12 pins instead of 32.\n\n' +
          'The price is brightness. Each digit is lit only 1/N of the time, so to look as bright as a steadily lit digit it needs N times the current while it is on. The digit transistor carries the current of up to eight segments at once, far more than a microcontroller pin can give.',
      },
      {
        type: 'formula',
        tex: R`t_{digit} = \frac{1}{N\,f_{refresh}} \qquad D = \frac{1}{N} \qquad I_{peak} = N\,I_{avg}`,
        caption: 'A display of N multiplexed digits',
        where: [
          ['t_{digit}', 'time each digit stays on per cycle'],
          ['N', 'number of digits'],
          ['f_{refresh}', 'complete cycles through all digits per second'],
          ['D', 'duty cycle of each digit'],
          ['I_{peak}', 'segment current while its digit is on'],
          ['I_{avg}', 'average segment current, which sets the brightness'],
        ],
      },
      {
        type: 'example',
        title: 'A four-digit clock display',
        problem: 'A clock multiplexes four common-cathode digits at 100 Hz. Each segment should look as bright as a steady 5 mA. Find the time per digit, the duty cycle, the peak segment current, and the worst-case current in one digit’s transistor. With 5 V segment drive, 2.0 V LEDs and 0.1 V across the digit transistor, what segment resistor gives that peak current?',
        steps: [
          R`$t_{digit} = 1/(4 \times 100\text{ Hz}) = 2.5$ ms; $D = 1/4 = 25\ \%$.`,
          R`$I_{peak} = 4 \times 5\text{ mA} = 20$ mA per lit segment.`,
          R`An “8.” lights all eight segments: the digit transistor carries $8 \times 20 = 160$ mA. A pin cannot supply that; an NPN transistor (or a driver chip) can.`,
          R`$R = (5 - 2.0 - 0.1)/0.020 = 145\ \Omega$; use 150 Ω (19.3 mA).`,
        ],
        answer: '2.5 ms per digit at 25 % duty, 20 mA peak per segment, up to 160 mA through each digit transistor; 150 Ω segment resistors.',
      },
      {
        type: 'keys',
        title: 'Peak current and segment resistor',
        calc: [{ expr: '4*5e-3', label: 'Peak segment current', unit: 'A' }, { expr: '(5-2.0-0.1)/Ans', label: 'Segment resistor', unit: 'Ω' }],
      },
      {
        type: 'sim',
        id: 'display-multiplex',
        caption: 'A four-digit multiplexed display. It starts slowly enough to see one digit at a time, then speeds up until persistence of vision fuses the digits. Change the refresh rate and the segment resistor and read the peak and average currents in the inset circuit.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Ghosting',
        md: 'If the program changes the segment lines while the previous digit is still on, that digit briefly shows the next digit’s pattern, and faint “ghost” segments appear. Switch the old digit off, change the segment pattern, then switch the new digit on.',
      },
      { type: 'text', md: '## LED matrices and Charlieplexing' },
      {
        type: 'text',
        md:
          'An **LED matrix** extends the same trick to two dimensions: an 8 × 8 matrix has its LEDs at the crossings of 8 row and 8 column wires and is scanned one row at a time — exactly like the [keypad](#lesson-mcu-interfacing), but driving instead of reading. Sixteen pins control 64 LEDs at 1/8 duty. Shift registers or dedicated drivers often take over the scanning.\n\n' +
          R`**[[Charlieplexing]]** goes further by using the third state of a microcontroller pin: high, low or input (off). Between every pair of pins sit two LEDs, one facing each way. Drive one pin high, another low and leave the rest as inputs, and exactly one LED lights. With $n$ pins there are $n(n-1)$ ordered pairs, so 5 pins drive 20 LEDs — one at a time, so the duty cycle is low and the scanning must be fast. Strips of “smart” LEDs go the other way: each LED contains its own driver chip and they are daisy-chained on a single data wire.`,
      },
      {
        type: 'formula',
        tex: R`\text{LEDs} = n\,(n - 1)`,
        caption: 'Charlieplexing: LEDs that n tri-state pins can address',
        where: [['n', 'number of pins']],
      },
      { type: 'text', md: '## Liquid-crystal displays' },
      {
        type: 'text',
        md:
          'A [[Liquid-crystal display|liquid-crystal display]] makes no light. It is a shutter. A **twisted-nematic** (TN) cell holds a layer of liquid crystal a few micrometers thick between two glass plates. The inner faces carry transparent electrodes (indium tin oxide) shaped like the segments, and alignment layers rubbed at right angles, so the rod-shaped molecules twist through 90° from one plate to the other. Polarizing filters sit outside the glass, also at 90° to each other.\n\n' +
          '* **No voltage:** light passing the first polarizer follows the twist of the molecules and arrives at the second polarizer already turned through 90°, so it passes. The segment looks like the background — invisible.\n' +
          '* **A few volts across the cell:** the molecules turn to line up with the electric field, the twist disappears, the light is no longer rotated, and the crossed polarizer blocks it. The segment looks **dark**.\n\n' +
          'A **reflective** LCD has a mirror behind it and uses daylight — a calculator runs for years on a button cell because the cell is a tiny capacitor that draws almost no current. A **transmissive** LCD has a backlight, today usually LEDs, which uses far more power than the LCD itself. LCDs are slow — tens to hundreds of milliseconds to change, worse in the cold — and are seen best from straight ahead.',
      },
      {
        type: 'sim',
        id: 'lcd-cell',
        caption: 'Cross-section of a twisted-nematic cell. Switch the segment on and off, change the drive voltage, and watch the molecules untwist and the light get blocked. Try DC drive to see why LCDs are always driven with AC.',
      },
      {
        type: 'text',
        md:
          R`**LCDs must be driven with AC.** A steady DC voltage — even a few tens of millivolts on average — slowly moves ions in the liquid crystal and electrochemically damages it. So the common electrode, the **backplane** (BP), gets a square wave of about 30–100 Hz, and each segment gets either the same wave (no voltage across it: clear) or the inverted wave (the full voltage, alternating in sign: dark). One XOR gate per segment does it: $SEG = BP \oplus \text{on}$.`,
      },
      {
        type: 'figure',
        svg: lcdDriveFig(),
        caption: 'AC drive. An off segment moves with the backplane, so it never has a voltage across it; an on segment moves against it, so it sees ±V with no DC part.',
      },
      {
        type: 'text',
        md:
          'Larger LCDs share electrodes in a grid (several backplanes, scanned like a matrix), and the screens of laptops and phones are **active-matrix** (TFT) LCDs, with a thin-film transistor at every pixel holding its voltage between scans and color filters over the subpixels.',
      },
      { type: 'text', md: '## Character LCD modules' },
      {
        type: 'text',
        md:
          'The familiar 16 × 2 and 20 × 4 text displays carry their own controller, compatible with the Hitachi **HD44780**. It has a character generator ROM that holds each character as a 5 × 8 dot pattern, display RAM for the text, room for eight user-designed characters, and generates the AC drive and the multiplexing itself. The microcontroller only sends bytes over a parallel bus:',
      },
      {
        type: 'table',
        caption: 'The interface of an HD44780-type character LCD',
        head: ['Pin', 'Meaning'],
        rows: [
          ['RS', 'register select: 0 = the byte is a **command**, 1 = the byte is a **character** to show'],
          ['R/W', '0 = write to the module (often simply tied to ground), 1 = read its status'],
          ['E', 'enable: the module takes the byte on the falling edge of a short high pulse'],
          ['D7–D0', 'data; in **4-bit mode** only D7–D4 are used and each byte is sent as two halves, high half first'],
          ['V0', 'contrast voltage, from a potentiometer'],
          ['A, K', 'backlight LED anode and cathode (needs a series resistor unless the module has one)'],
        ],
      },
      {
        type: 'steps',
        title: 'Writing “Hi” on the second line (4-bit mode, after initialization)',
        items: [
          { title: 'Move the cursor', md: 'RS = 0, send the command **C0h**: “set display-RAM address” is 80h plus the position, and the second line starts at address 40h.' },
          { title: 'Send the first character', md: 'RS = 1, send 48h (“H” in ASCII): first the high half 4 on D7–D4 with an E pulse, then the low half 8 with another E pulse.' },
          { title: 'Send the second character', md: 'RS = 1, send 69h (“i”). The cursor moves on by itself.' },
          { title: 'Wait between bytes', md: 'Most commands take about 40 µs; clearing the display takes about 1.5 ms. Either wait that long or read the busy flag.' },
        ],
      },
      {
        type: 'text',
        md: 'Many modules come with an I²C “backpack”: an I/O-expander chip that turns two [serial-bus](#lesson-mcu-interfacing) wires into the RS, E, D7–D4 and backlight lines, at the cost of speed.',
      },
      { type: 'text', md: '## OLED and e-paper' },
      {
        type: 'table',
        caption: 'Display technologies compared',
        head: ['', 'LED (7-segment, matrix)', 'LCD', 'OLED', 'E-paper'],
        rows: [
          ['Makes its own light?', 'yes', 'no: backlight or reflector', 'yes, each pixel', 'no: reflects like paper'],
          ['Power', 'mA per segment', 'µW without backlight', 'depends on how much is lit', 'only while changing the image'],
          ['Speed', 'instant', 'slow (tens of ms)', 'fast', 'very slow (around a second)'],
          ['Strengths', 'bright, robust, wide temperature range', 'cheap, low power, sharp text', 'deep black, high contrast, thin', 'keeps the image with no power, readable in sunlight'],
          ['Weak points', 'power, few pixels', 'viewing angle, cold', 'pixels age; burn-in', 'refresh rate'],
        ],
      },
      {
        type: 'text',
        md: 'Small monochrome [[OLED]] modules (128 × 64 pixels) driven over I²C or SPI are now as common in hobby projects as character LCDs. [[E-paper]] holds charged black and white particles in tiny capsules; a voltage pulls one color to the front, and the particles stay put when the power goes, which suits shelf labels and e-book readers.',
      },
      {
        type: 'keypoints',
        items: [
          R`An LED needs a series resistor: $R = (V_S - V_F)/I_F$. $V_F$ rises from about 1.8 V for red to about 3 V for blue and white.`,
          'A seven-segment display joins all cathodes (CC: segment lit by a high) or all anodes (CA: lit by a low). Use one resistor per segment.',
          'A 7447-style decoder/driver has active-low open-collector outputs for common anode; a 4511-style has active-high outputs and a latch for common cathode.',
          R`A multiplexed display lights one digit at a time: $t_{digit} = 1/(N f_{refresh})$, duty $1/N$, so the peak current is $N$ times the average. Refresh above about 60–100 Hz to hide the flicker.`,
          R`Matrices scan rows like a keypad; Charlieplexing uses tri-state pins to drive $n(n-1)$ LEDs from $n$ pins.`,
          'A TN LCD cell twists light through 90° between crossed polarizers; a voltage untwists it and the segment goes dark. LCDs must be driven with AC: segment = backplane XOR on.',
          'HD44780-type character modules take commands (RS = 0) and characters (RS = 1) on an 8- or 4-bit bus latched by the E pulse.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A 3.3 V microcontroller pin drives a red LED ($V_F$ = 1.9 V) through a resistor. What resistor gives 4 mA?',
        answer: 350,
        unit: 'Ω',
        tolerance: 0.02,
        calc: '(3.3-1.9)/4e-3',
        explain: R`$R = (3.3 - 1.9)/0.004 =$ **350 Ω**; 330 Ω (4.2 mA) or 390 Ω (3.6 mA) are the nearest E12 values.`,
      },
      {
        type: 'mcq',
        q: 'In a common-anode seven-segment display, what level on a segment pin lights that segment?',
        choices: ['Low', 'High', 'Either, depending on the decoder', 'A square wave'],
        answer: 0,
        explain: 'The anodes are tied to the supply, so current flows only when the segment pin is pulled low.',
      },
      {
        type: 'mcq',
        q: 'Why does each segment get its own resistor instead of one resistor in the common line?',
        choices: ['With one shared resistor the current per segment, and so the brightness, would change with the number of lit segments', 'One resistor would burn out', 'The decoder needs a resistor on each output to work at all', 'It reduces the number of pins'],
        answer: 0,
        explain: 'A shared resistor sets the total current. A “1” would split it two ways and an “8” seven ways, so a 1 would be much brighter.',
      },
      {
        type: 'numeric',
        q: 'Six digits are multiplexed with a refresh rate of 80 Hz. How long is each digit on in each cycle?',
        answer: 2.083,
        unit: 'ms',
        tolerance: 0.01,
        calc: { expr: '1/(6*80)', unit: 's' },
        explain: R`$t_{digit} = 1/(6 \times 80) \approx$ **2.08 ms**, a duty cycle of 1/6.`,
      },
      {
        type: 'numeric',
        q: 'An 8-digit multiplexed display should look as bright as a steady 3 mA per segment. What peak segment current is needed?',
        answer: 24,
        unit: 'mA',
        tolerance: 0.01,
        calc: { expr: '8*3e-3', unit: 'A' },
        explain: R`$I_{peak} = N\,I_{avg} = 8 \times 3$ mA = **24 mA**, which must stay within the LED’s pulse rating and the driver’s limit.`,
      },
      {
        type: 'numeric',
        q: 'How many LEDs can be Charlieplexed with 6 tri-state pins?',
        answer: 30,
        tolerance: 0,
        calc: '6*(6-1)',
        explain: R`$n(n-1) = 6 \times 5 =$ **30** LEDs.`,
      },
      {
        type: 'mcq',
        q: 'A twisted-nematic LCD segment sits between crossed polarizers. What happens when a voltage is applied across it?',
        choices: ['The molecules line up with the field, the twist disappears and the segment goes dark', 'The liquid crystal glows', 'The molecules twist further and the segment becomes clear', 'The polarizers rotate'],
        answer: 0,
        explain: 'Without the twist the light is not rotated, so the second, crossed polarizer blocks it.',
      },
      {
        type: 'tf',
        q: 'An LCD segment can safely be driven with a steady DC voltage, provided it is no more than 5 V.',
        answer: false,
        explain: 'Any lasting DC component, even tens of millivolts, slowly damages the liquid crystal. LCDs are driven with AC whose average is zero.',
      },
      {
        type: 'text',
        q: 'An HD44780-type LCD is told where to write with the command 80h + address. The second line starts at address 40h. What command (in hexadecimal) moves the cursor to the 6th character of the second line (position 5, counting from 0)?',
        answer: EL.memKit.hexAnswers(0xc5, 2),
        placeholder: 'e.g. 8A',
        explain: '80h + 40h + 5 = **C5h**.',
      },
      { type: 'gen', exercise: 'display-multiplex-timing' },
    ],
  });
})();
