/* Breadboard lesson — the guided builds and the fix-it boards of the bench (EL.bb.PROJECTS, EL.bb.FAULTS).
 *
 * Build: {id, name, goal, schem, v, steps:[{md, add:[parts]} | {md, act(state) -> bool, tip}], done}
 *   A step with `add` is complete when each of its parts sits between the same strips (any hole of a strip will do).
 * Fault: {id, name, v, split, parts, symptom, hint, why, fix(parts) -> parts, ok(board) -> bool}
 */
(function () {
  'use strict';
  const BB = window.EL.bb;
  const W = (a, b, c = 'red') => ({ t: 'wire', p: [a, b], c }), R = (a, b, v) => ({ t: 'res', p: [a, b], v }), L = (a, b, c = 'red') => ({ t: 'led', p: [a, b], c });
  const C = (a, b, v) => ({ t: 'cap', p: [a, b], v }), at = (t, c, r) => ({ t, p: BB.TYPES[t].at(c, r) });
  const mA = (i) => i * 1000;
  const good = (i) => mA(i) > 3 && mA(i) < 30;
  BB.make = { W, R, L, C, at };

  /* ---------- schematics: a tiny kit on a grid, drawn in the text color ---------- */
  const S = (w, h, body, x0 = 0) => `<svg viewBox="${x0} 0 ${w} ${h}" role="img" aria-label="Schematic" class="bb-schem" style="max-width:${w}px"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
  const t = (x, y, s, a = 'middle', z = 13) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${z}" fill="currentColor" stroke="none" font-family="Inter,Arial,sans-serif" font-weight="600">${s}</text>`;
  const l = (d) => `<path d="${d}"/>`;
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3.6" fill="currentColor" stroke="none"/>`;
  const vcc = (x, y, s = '+5 V') => l(`M${x - 11} ${y}h22M${x} ${y}v12`) + t(x, y - 6, s);
  const gnd = (x, y) => l(`M${x} ${y - 10}V${y}M${x - 12} ${y}h24M${x - 7} ${y + 5}h14M${x - 3} ${y + 10}h6`);
  /** The course's resistor symbol, drawn downward: four peaks to the right, three to the left. */
  const zz = (x, y, len, amp) => { let d = ''; for (let k = 0; k < 7; k++) d += `L${x + (k % 2 ? -amp : amp)} ${(y + ((k + 0.5) * len) / 7).toFixed(1)}`; return d + `L${x} ${y + len}`; };
  const rv = (x, y, s, side = 1) => l(`M${x} ${y}v5` + zz(x, y + 5, 38, 8) + 'v5') + t(x + side * 14, y + 28, s, side > 0 ? 'start' : 'end');                              // 48 tall
  const ledv = (x, y, s) => l(`M${x} ${y}v14M${x - 10} ${y + 14}h20l-10 18zM${x - 10} ${y + 32}h20M${x} ${y + 32}v16M${x + 14} ${y + 16}l9-7m-5 0h5v5M${x + 14} ${y + 26}l9-7m-5 0h5v5`) + (s ? t(x - 16, y + 28, s, 'end') : ''); // 48 tall
  const swv = (x, y, s) => l(`M${x} ${y}v14M${x} ${y + 34}v14M${x - 12} ${y + 14}v20M${x - 12} ${y + 24}h-9`) + `<circle cx="${x}" cy="${y + 16}" r="3"/><circle cx="${x}" cy="${y + 32}" r="3"/>` + t(x + 12, y + 28, s, 'start');
  BB.sch = { S, t, l, dot, vcc, gnd, rv, ledv, swv };

  const sLed = S(150, 200, vcc(70, 24) + rv(70, 36, 'R1 330 Ω') + l('M70 84v14') + ledv(70, 98, 'LED1') + l('M70 146v14') + gnd(70, 170));
  const sPar = S(260, 200, l('M60 40H180') + vcc(120, 28) + dot(120, 40) + rv(60, 40, 'R1 330 Ω') + rv(180, 40, 'R2 330 Ω') + ledv(60, 90, 'LED1') + ledv(180, 90, 'LED2') + l('M60 88v4M180 88v4M60 138v14H180v-14M120 152v8') + dot(120, 152) + gnd(120, 170));
  const sDiv = S(230, 200, vcc(80, 24) + rv(80, 36, 'R1 10 kΩ') + l('M80 84v12M80 90h46') + dot(80, 90) + t(132, 95, 'Vout', 'start') + rv(80, 96, 'R2 10 kΩ') + l('M80 144v14') + gnd(80, 168));
  const sBtn = S(170, 256, vcc(80, 24) + swv(80, 36, 'S1') + rv(80, 86, 'R1 330 Ω') + l('M80 84v2M80 134v10') + ledv(80, 144, 'LED1') + l('M80 192v14') + gnd(80, 216));
  const sNight = S(290, 220, l('M60 40H190') + vcc(125, 28) + dot(125, 40) + rv(60, 40, 'R1 47 kΩ') + l('M60 88v24M60 100h80') + dot(60, 100) + l('M60 112v4') + rv(60, 114, 'LDR') + l('M40 124l8 8m-6 0h6v-6M34 134l8 8m-6 0h6v-6') + l('M60 162v18H190') + rv(190, 40, 'R2 330 Ω') +
    l('M190 88v0') + l('M190 88v3l-0 0') + l('M180 91h20l-10 14zM180 105h20M190 105v0') + t(214, 104, 'LED1', 'start') + l('M140 100h18M158 116v28M158 100v16M190 105v8L158 124M158 136l32 12v32') + `<path d="M190 148l-12-0.500 4-8z" fill="currentColor"/>` + t(204, 138, 'Q1 2N3904', 'start') + dot(125, 180) + gnd(125, 196));
  const box = (x, y, w, h, s) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>` + t(x + w / 2, y + h / 2 + 5, s, 'middle', 14);
  const sNand = S(330, 230, vcc(60, 24) + swv(60, 36, 'A') + l('M60 84v12M60 90H168') + dot(60, 90) + rv(60, 96, '10 kΩ', -1) + l('M60 144v10') + gnd(60, 164) + vcc(118, 88 + 20, '') + swv(118, 120 - 0, 'B') +
    l('M118 168v4M118 170H150V114H168') + dot(118, 170) + l('M118 170v6') + t(100, 194, '10 kΩ', 'end') + l('M118 176' + zz(118, 176, 27, 6) + 'v5') + gnd(118, 216) + l('M168 78h24a24 24 0 0 1 0 48h-24z') + `<circle cx="221" cy="102" r="5"/>` + l('M226 102h22') + t(192, 107, 'U1', 'middle', 12) + l('M248 102h24v6') + rv(272, 106, '330 Ω', -1) + ledv(272, 152, 'Y') + gnd(272, 212));
  const s555 = S(378, 250, l('M50 34H230') + vcc(140, 22) + dot(140, 34) + rv(50, 34, 'R1 10 kΩ', -1) + l('M50 82v6M50 86H110') + dot(50, 86) + rv(50, 88, 'R2 47 kΩ', -1) + l('M50 136v8M50 142H110M88 142v24H110') + dot(50, 142) + dot(88, 142) + l('M50 144v24M38 168h24M38 176q12-6 24 0M50 174v26') + t(32, 180, 'C1 10 µF', 'end') +
    `<rect x="110" y="62" width="90" height="126" rx="3"/>` + t(155, 122, 'NE555', 'middle', 14) + t(116, 91, '7', 'start', 11) + t(116, 147, '6', 'start', 11) + t(116, 171, '2', 'start', 11) + t(140, 76, '8', 'middle', 11) + t(178, 76, '4', 'middle', 11) + t(194, 119, '3', 'end', 11) + t(155, 183, '1', 'middle', 11) + l('M140 34v28M178 34v28M155 188v12') + dot(178, 34) + l('M200 114h50v0') + rv(250, 114, 'R3 330 Ω') + ledv(250, 162, '') + l('M50 200H250M250 210v-10') + dot(155, 200) + l('M155 200v12') + gnd(155, 222), -48);

  /* ---------- parts lists, shared with the fix-it boards ---------- */
  const LED = [W('rp3', 'a5'), R('c5', 'c9', 330), L('d9', 'd11'), W('b11', 'rn11', 'black')];
  const NIGHT = [at('npn', 13, 'e'), W('a13', 'rn13', 'black'), R('rp14', 'a14', 47000), { t: 'ldr', p: ['d14', 'd9'] }, W('a9', 'rn9', 'black'), L('c17', 'c15'), R('b17', 'b22', 330), W('rp22', 'a22')];
  const NAND = {
    chip: [at('nand', 10)], rails: [W('rp28', 'Rp28'), W('rn29', 'Rn29', 'black')], pwr: [W('rp10', 'a10'), W('j16', 'Rn16', 'black'), C('b10', 'rn8', 100e-9)],
    A: [at('btn', 3), W('rp3', 'a3'), W('h5', 'h10', 'yellow'), R('i5', 'Rn5', 10000)], B: [at('btn', 20), W('rp20', 'a20'), W('g22', 'g11', 'green'), R('i22', 'Rn22', 10000)],
    out: [R('h12', 'h18', 330), L('i18', 'i19'), W('j19', 'Rn19', 'black')],
  };
  const TIMER = {
    chip: [at('ne555', 10)], rails: NAND.rails, pwr: [W('rp10', 'a10'), W('j10', 'Rn10', 'black'), W('j13', 'Rp13'), C('b10', 'rn8', 100e-9)],
    rc: [R('rp11', 'b11', 10000), R('c11', 'c12', 47000), W('g11', 'd12', 'yellow'), C('h11', 'Rn11', 10e-6)], out: [R('h12', 'h17', 330), L('g17', 'g19'), W('j19', 'Rn19', 'black')],
  };
  const flat = (o) => Object.values(o).reduce((a, b) => a.concat(b), []);
  BB.boards = { led: LED, night: NIGHT, nand: flat(NAND), timer: flat(TIMER), par: [W('rp3', 'a5'), R('b5', 'b9', 330), L('c9', 'c11'), W('b11', 'rn11', 'black'), W('rp15', 'a17'), R('b17', 'b21', 330), L('c21', 'c23', 'green'), W('b23', 'rn23', 'black')], div: [R('rp10', 'c10', 10000), R('d10', 'd14', 10000), W('a14', 'rn14', 'black')], btn: [at('btn', 8), W('rp8', 'a8'), R('c10', 'c14', 330), L('d14', 'd16'), W('b16', 'rn16', 'black')] };
  const ON = 'Everything is in place. Check it against the schematic one more time, then **switch the power on**.';
  const lit = (s) => s.on && s.nLit >= 1;

  BB.PROJECTS = [
    { id: 'led', name: 'Build 1: light an LED', schem: sLed, goal: 'Send about 9 mA through a red LED from 5 V.', steps: [
      { md: 'Bring **+5 V** to the main area: a red jumper from the **top + rail** to **strip 5**. Every free hole of rows a–e in column 5 is now +5 V.', add: [LED[0]] },
      { md: 'Put the **330 Ω resistor** between **strip 5** and **strip 9**. A resistor has no polarity: either way around is fine.', add: [LED[1]] },
      { md: 'Add the **LED**: long leg (anode, +) in **strip 9**, short leg (cathode) in **strip 11**. The strip joins it to the resistor; no extra wire is needed.', add: [LED[2]] },
      { md: 'Close the loop: a black jumper from **strip 11** to the **top − rail**.', add: [LED[3]] },
      { md: ON, act: lit }],
      done: 'The current goes + rail → jumper → strip 5 → resistor → strip 9 → LED → strip 11 → jumper → − rail. Click the LED or the resistor to read its current: (5 V − 1.95 V) / 330 Ω ≈ 9.2 mA.' },
    { id: 'div', name: 'Build 2: a voltage divider to measure', schem: sDiv, goal: 'Make 2.5 V from 5 V and measure it.', steps: [
      { md: 'Put a **10 kΩ** resistor straight from the **top + rail** to **strip 10**. A part’s own lead can do the job of a jumper.', add: [BB.boards.div[0]] },
      { md: 'Put the second **10 kΩ** resistor from **strip 10** to **strip 14**. Strip 10 is now the output node.', add: [BB.boards.div[1]] },
      { md: 'Ground **strip 14** with a black jumper to the **top − rail**.', add: [BB.boards.div[2]] },
      { md: ON, act: (s) => s.on && !s.trip },
      { md: 'Set the meter to **V**. Drag the **red probe** into any free hole of **strip 10** and the **black probe** into the **− rail**. Read the voltage.', act: (s) => s.on && s.meter === 'V' && s.V != null && Math.abs(Math.abs(s.V) - 2.5) < 0.05 && s.onOut, tip: { r: 'e10', b: 'rn8' } }],
      done: '$V_{out} = 5 \\times 10/(10+10)$ = 2.5 V. Now move the probes across R1: also 2.5 V, because equal resistors share the voltage equally.' },
    { id: 'par', name: 'Build 3: two LEDs in parallel', schem: sPar, goal: 'Give each LED its own resistor and its own branch.', steps: [
      { md: 'Build the first branch: jumper **+ rail → strip 5**, **330 Ω** from **strip 5 to 9**, red **LED** from **9 (+) to 11**, black jumper **strip 11 → − rail**.', add: BB.boards.par.slice(0, 4) },
      { md: 'Build the same branch again further right, with a **green** LED: **+ rail → strip 17**, **330 Ω** from **17 to 21**, **LED** from **21 (+) to 23**, **strip 23 → − rail**.', add: BB.boards.par.slice(4) },
      { md: ON, act: (s) => s.on && s.nLit >= 2 }],
      done: 'Both branches hang between the same two rails, so both get the full 5 V. Remove one LED and the other stays lit. In series, both would go dark.' },
    { id: 'btn', name: 'Build 4: a push button', schem: sBtn, goal: 'Light the LED only while the button is pressed.', steps: [
      { md: 'Set the **push button** across the center channel, with its legs in columns **8 and 10**. The legs facing each other **across** the channel are always joined; pressing joins column 8 to column 10.', add: [BB.boards.btn[0]] },
      { md: 'Feed one side: a red jumper from the **top + rail** to **strip 8**, rows a–e.', add: [BB.boards.btn[1]] },
      { md: 'From the other side, **strip 10**, put **330 Ω** to **strip 14**, the **LED** from **14 (+) to 16**, and a black jumper from **strip 16** to the **− rail**.', add: BB.boards.btn.slice(2) },
      { md: 'Switch the power on. The LED should stay **dark**. Now **press and hold** the round cap of the button.', act: (s) => s.on && s.nLit >= 1 && s.pressed > 0 }],
      done: 'The button simply closes a gap between two strips. If your LED is always on, the button is a quarter turn out: its joined legs are bridging the gap.' },
    { id: 'night', name: 'Build 5: an automatic night light', schem: sNight, goal: 'A transistor switches the LED on when it gets dark.', steps: [
      { md: 'Put the **2N3904** in with its flat face toward you: **E, B, C** in strips **13, 14, 15**. Ground the emitter: **strip 13 → − rail**.', add: NIGHT.slice(0, 2) },
      { md: 'Make the light sensor divider: **47 kΩ** from the **+ rail** to the base, **strip 14**; the **light-dependent resistor** from **strip 14 to 9**; then **strip 9 → − rail**.', add: NIGHT.slice(2, 5) },
      { md: 'Add the load: **LED** with its anode in **strip 17** and its **cathode in strip 15** (the collector), **330 Ω** from **strip 17 to 22**, and a red jumper from the **+ rail** to **strip 22**.', add: NIGHT.slice(5) },
      { md: 'Switch the power on, then move the **Light on the board** slider down to make it dark.', act: (s) => s.on && s.nLit >= 1 && s.light < 0.6 }],
      done: 'In the dark the LDR is over 100 kΩ, so the current through R1 goes into the base and the transistor turns on. In light the LDR pulls the base below 0.6 V and the transistor turns off.' },
    { id: 'nand', name: 'Build 6: a logic chip and two buttons', schem: sNand, goal: 'Drive one NAND gate of a 74HC00 with buttons A and B.', steps: [
      { md: 'Place the **74HC00** across the channel, **notch to the left**, pin 1 (bottom left, beside the dot) in column **10**. It fills columns 10–16.', add: NAND.chip },
      { md: 'Join the rails, so that both edges carry the supply: **top + → bottom +** and **top − → bottom −**.', add: NAND.rails },
      { md: 'Power the chip: **pin 14** (strip 10, top) to **+**, **pin 7** (strip 16, bottom) to **−**, and a **100 nF** capacitor from pin 14’s strip to the **− rail**.', add: NAND.pwr },
      { md: 'Button **A** in columns **3 and 5**, fed from the **+ rail** at strip 3. A yellow jumper takes **strip 5 (bottom)** to **pin 1, strip 10 (bottom)**. A **10 kΩ pull-down** goes from strip 5 (bottom) to the **bottom − rail**.', add: NAND.A },
      { md: 'Button **B** in columns **20 and 22** the same way: + rail to strip 20, green jumper from **strip 22 (bottom)** to **pin 2, strip 11 (bottom)**, and its own **10 kΩ pull-down**.', add: NAND.B },
      { md: 'The output is **pin 3**, strip 12 (bottom): **330 Ω** to **strip 18**, **LED** from **18 (+) to 19**, and **strip 19** to the **bottom − rail**.', add: NAND.out },
      { md: 'Switch on: the LED is **lit** with no button pressed. Now hold **both** buttons (use the *Hold* switches under the board). The LED must go **dark**.', act: (s) => s.on && !s.trip && s.pressed === 2 && s.nLit === 0 && s.nParts >= 15 }],
      done: 'A NAND output is low only when both inputs are high. The pull-downs give each input a definite 0 while its button is open.' },
    { id: 'timer', name: 'Build 7: a 555 blinker', schem: s555, goal: 'Blink an LED about 1.4 times a second.', steps: [
      { md: 'Place the **NE555** across the channel, notch to the left, pin 1 in column **10**.', add: TIMER.chip },
      { md: 'Join the top and bottom rails: **+ to +**, **− to −**.', add: TIMER.rails },
      { md: 'Power: **pin 8** (strip 10, top) to **+**, **pin 1** (strip 10, bottom) to **−**, **pin 4** RESET (strip 13, bottom) to **+**, and **100 nF** from pin 8’s strip to the − rail.', add: TIMER.pwr },
      { md: 'Timing parts: **10 kΩ** from **+** to **pin 7** (strip 11, top); **47 kΩ** between **pin 7 and pin 6** (strips 11 and 12, top); a yellow jumper over the chip from **pin 2** (strip 11, bottom) to **pin 6**; and **10 µF**, + side on **pin 2’s strip**, − side in the **bottom − rail**.', add: TIMER.rc },
      { md: 'Output, **pin 3** (strip 12, bottom): **330 Ω** to **strip 17**, **LED** from **17 (+) to 19**, **strip 19** to the **bottom − rail**.', add: TIMER.out },
      { md: 'Switch the power on and watch it blink.', act: (s) => s.on && s.blinks >= 2 }],
      done: '$f \\approx 1.44/((R_1 + 2R_2)C_1)$ = 1.44 / (104 kΩ × 10 µF) ≈ 1.4 Hz. Click C1 and change it to 1 µF: ten times faster, and your eye sees a steady glow.' },
  ];

  /* ---------- fix-it boards ---------- */
  const swap = (ps, i, q) => ps.map((z, k) => (k === i ? q : z));
  const oneLed = (o, press, light) => { const r = BB.test(o, press, light); return !r.trip && !r.floating && r.leds.length === 1 && good(r.leds[0]) && !r.burnt; };
  const dark = (o, press, light) => { const r = BB.test(o, press, light); return !r.trip && !r.floating && r.leds.length === 1 && mA(r.leds[0]) < 0.2; };
  const nandMinus = (bad) => flat(NAND).filter((q) => !bad(q));
  BB.FAULTS = [
    { id: 'reversed', name: '1. The LED stays dark', v: 5, parts: swap(LED, 2, L('d11', 'd9')), symptom: 'The power is on and nothing is hot, but the LED is dark.', ok: (o) => oneLed(o),
      hint: 'Which leg of the LED faces the resistor? Look for the + mark.', why: 'The LED was in backward. A diode blocks current from cathode to anode, so nothing flowed. No harm done at 5 V: turn it around.', fix: () => LED },
    { id: 'column', name: '2. Off by one', v: 5, parts: swap(LED, 3, W('b12', 'rn13', 'black')), symptom: 'Every part looks right, but the LED is dark.', ok: (o) => oneLed(o),
      hint: 'Follow the current from the LED’s cathode. Which column is it in, and which column does the black jumper leave from?', why: 'The black jumper was in strip 12, but the LED’s cathode is in strip 11. Being one column out is the most common breadboard mistake of all.', fix: () => LED },
    { id: 'channel', name: '3. The other side', v: 5, parts: [W('rp3', 'a5'), R('c5', 'c9', 330), L('g9', 'g11'), W('j11', 'Rn11', 'black'), W('rn29', 'Rn29', 'black')], symptom: 'The LED lines up with the resistor, column 9 to column 9, yet it is dark.', ok: (o) => oneLed(o),
      hint: 'Turn on X-ray and look at column 9.', why: 'Column 9 is two strips: rows a–e and rows f–j. The center channel cuts them apart. A jumper from e9 to f9 bridges it, or move the LED to the resistor’s side.', fix: (p) => p.concat([W('e9', 'f9', 'yellow')]) },
    { id: 'split', name: '4. Half the board is dead', v: 5, split: true, parts: [W('rp20', 'a20'), R('c20', 'c24', 330), L('d24', 'd26'), W('b26', 'rn26', 'black')], symptom: 'This circuit worked on another board. On this one nothing happens.', ok: (o) => oneLed(o),
      hint: 'Look at the colored lines beside the rails. Do they run the whole length?', why: 'This board’s rails are split in the middle, and the supply feeds only the left half. A gap in the printed line usually marks the split. Bridge both rails with short jumpers.', fix: (p) => p.concat([W('rp15', 'rp16'), W('rn15', 'rn16', 'black')]) },
    { id: 'value', name: '5. Barely a glimmer', v: 5, parts: swap(LED, 1, R('c5', 'c9', 330000)), symptom: 'The LED seems dead. In a dark room you can just see it glow.', ok: (o) => oneLed(o),
      hint: 'Read the resistor’s color bands, or click it.', why: 'Orange, orange, **yellow** is 330 kΩ. The right one is orange, orange, **brown**: 330 Ω. The current was a thousand times too small.', fix: () => LED },
    { id: 'burnt', name: '6. It flashed once', v: 5, parts: [W('rp5', 'a9'), R('c9', 'e9', 330), Object.assign(L('d9', 'd12'), { burnt: true }), W('b12', 'rn13', 'black')].map((q) => (q.p[1] === 'rn13' ? W('b12', 'rn14', 'black') : q)), symptom: 'The LED gave one bright flash and died. A new one will die too, unless you find out why.', ok: (o) => oneLed(o),
      hint: 'Where are the two ends of the resistor? Fix that first, then replace the LED (click it, then *Fit a new one*).', why: 'Both leads of the resistor were in strip 9, so the strip shorted it out and the LED sat directly across 5 V.', fix: () => [W('rp5', 'a5'), R('c5', 'c9', 330), L('d9', 'd12'), W('b12', 'rn14', 'black')] },
    { id: 'short', name: '7. The supply shuts off', v: 5, parts: LED.concat([W('rp15', 'e11')]), symptom: 'As soon as you switch on, the supply trips.', ok: (o) => oneLed(o),
      hint: 'Set the meter to Ω with the power off and measure from the + rail to the − rail. Then remove jumpers one at a time.', why: 'The extra red jumper tied the + rail to strip 11, which is ground: a dead short. Measuring from + to − with the power **off** finds this before it costs you anything.', fix: () => LED },
    { id: 'button', name: '8. The button does nothing', v: 5, parts: swap(BB.boards.btn, 0, { t: 'btn', p: ['b7', 'b10', 'd7', 'd10'] }).concat([W('e8', 'e7', 'red')]), symptom: 'The LED is on all the time, pressed or not.', ok: (o) => oneLed(o, true) && dark(o, false),
      hint: 'Two legs of a button are always joined. Which two strips are they bridging here?', why: 'The button was a quarter turn out, so a pair of permanently joined legs bridged strips 7 and 10. Set it across the center channel, legs in columns 8 and 10.', fix: () => BB.boards.btn },
    { id: 'transistor', name: '9. A very dim night light', v: 5, light: 0.1, parts: swap(NIGHT, 0, { t: 'npn', p: ['e15', 'e14', 'e13'] }), symptom: 'It is dark, but the LED only just glows.', ok: (o) => oneLed(o, false, 0.05) && dark(o, false, 1),
      hint: 'Read the E, B, C marks under the transistor. Which one is grounded?', why: 'The transistor was in backward. With emitter and collector swapped it still conducts, but with a gain of about 2 in place of 150. Check the pin order in the data sheet: other types differ.', fix: () => NIGHT },
    { id: 'noground', name: '10. A dead chip', v: 5, parts: nandMinus((q) => q.t === 'wire' && q.p[0] === 'j16'), symptom: 'The LED should be lit when no button is pressed. It stays dark.', ok: (o) => oneLed(o, false) && dark(o, true),
      hint: 'Measure right at the chip: pin 14 to pin 7.', why: 'Pin 7 had no connection to ground. On schematics the power pins are often left out, so it is easy to forget them. Wire power and ground first, every time.', fix: () => BB.boards.nand },
    { id: 'floating', name: '11. It flickers when you wave at it', v: 5, parts: nandMinus((q) => q.t === 'res' && q.v === 10000 && q.p[0] === 'i5'), symptom: 'Hold button B: the LED flickers at random, and changes when your hand comes near.', ok: (o) => oneLed(o, false) && dark(o, true),
      hint: 'With button A open, what is pin 1 connected to?', why: 'Input A had no pull-down. With its button open, pin 1 was connected to nothing. A CMOS input picks up stray fields and reads random 1s and 0s. A 10 kΩ resistor to ground fixes it.', fix: () => BB.boards.nand },
  ];
})();
