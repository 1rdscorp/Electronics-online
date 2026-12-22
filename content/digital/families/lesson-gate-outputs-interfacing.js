/* Digital → Implementation technology — lesson: Open-collector, tri-state and interfacing logic (Stage 8) */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.famKit;
  const S = F.svg;
  const MUT = 'var(--c-muted)', ACC = 'var(--c-accent)', AN = 'var(--c-analog)', POS = 'var(--c-pos)';

  /* Open-collector (TTL) and open-drain (CMOS) output stages with their external pull-up. */
  function ocFig() {
    let s = S.open(600, 250, 'Left, an open-collector TTL output: only the lower transistor of the totem pole is left, and an external pull-up resistor to the supply provides the HIGH. Right, the CMOS equivalent, an open-drain output: an N-channel MOSFET to ground with an external pull-up.');
    const panel = (x, title, mos) => {
      let t = S.text(x + 140, 20, title, { anchor: 'middle', size: 13, w: 700, col: ACC });
      t += S.rect(x + 20, 40, 150, 190, { fill: 'none', col: MUT, dash: '4 4', r: 8 });
      t += S.text(x + 30, 224, 'inside the chip', { size: 10.5, col: MUT, w: 500 });
      t += S.line(x + 196, 40, x + 280, 40) + S.text(x + 280, 34, '+V', { anchor: 'end', size: 12, w: 700, col: POS });
      t += S.res(x + 230, 40, x + 230, 108, { label: 'R_P', lx: x + 240, ly: 78 });
      t += S.text(x + 240, 94, 'external', { size: 10, col: MUT, w: 500 });
      let lead, base;
      if (mos) {
        const m = S.nmos(x + 120, 160);
        t += m.svg;
        lead = m.d;
        base = m.g;
        t += S.poly([m.s, [m.s[0], 214]]) + S.ground(m.s[0], 214);
      } else {
        const q = S.npn(x + 120, 160, 18);
        t += q.svg;
        lead = q.c;
        base = q.b;
        t += S.poly([q.e[0], [q.e[0][0], 214]]) + S.ground(q.e[0][0], 214);
      }
      t += S.poly([base, [x + 28, base[1]]]) + S.text(x + 30, base[1] - 20, 'from the', { size: 10, col: MUT, w: 500 }) + S.text(x + 30, base[1] - 8, 'logic', { size: 10, col: MUT, w: 500 });
      t += S.poly([lead, [lead[0], 120], [x + 230, 120], [x + 230, 108]]);
      t += S.dot(x + 230, 120) + S.poly([[x + 230, 120], [x + 270, 120]]) + S.term(x + 274, 120) + S.text(x + 274, 108, 'Y', { anchor: 'middle', size: 13, w: 700 });
      t += S.text(x + 270, 146, mos ? 'drain' : 'collector', { anchor: 'end', size: 10.5, col: MUT, w: 500 });
      t += S.text(x + 270, 158, 'is the pin', { anchor: 'end', size: 10.5, col: MUT, w: 500 });
      return t;
    };
    s += panel(6, 'Open collector (TTL)', false) + panel(306, 'Open drain (CMOS)', true);
    return s + S.close();
  }

  /* Three open-collector inverters sharing one line: wired-AND. */
  function wiredFig() {
    let s = S.open(560, 236, 'Three open-collector inverters with inputs A, B and C have their outputs joined on one line, which a single resistor pulls up to the supply. The line is HIGH only when every output is off, so it is the AND of the three outputs: the NOR of A, B and C.');
    s += S.line(250, 24, 360, 24) + S.text(360, 18, '+5 V', { anchor: 'end', size: 12, w: 700, col: POS });
    s += S.res(300, 24, 300, 70, { label: 'R_P', lx: 312, ly: 52, len: 32 });
    s += S.poly([[300, 70], [300, 200]]);
    [90, 145, 200].forEach((y, i) => {
      const gt = S.gate('not', 110, y, 54, 34);
      s += gt.svg;
      s += S.poly([[60, y], gt.ins[0]]) + S.term(56, y) + S.text(46, y + 4, 'ABC'[i], { anchor: 'end', size: 13, w: 700 });
      // open-collector mark: a diamond with a bar underneath
      s += S.path('M134,' + (y - 6) + ' l5,5 l-5,5 l-5,-5 z', { col: MUT, w: 1.4 }) + S.line(129, y + 7, 139, y + 7, { col: MUT, w: 1.4 });
      s += S.poly([gt.out, [300, y]]) + (i < 2 ? S.dot(300, y) : '');
      s += S.text(186, y - 6, 'Y_' + (i + 1), { size: 11, col: MUT, w: 600 });
    });
    s += S.dot(300, 70) ;
    s += S.poly([[300, 70], [360, 70]]) + S.term(364, 70);
    s += S.text(376, 66, 'line = Y_1 · Y_2 · Y_3', { size: 12.5, w: 700, col: ACC });
    s += S.text(376, 86, '= ~{A + B + C}', { size: 12.5, w: 700, col: ACC });
    s += S.text(376, 112, 'any output LOW pulls it LOW', { size: 11, col: MUT, w: 500 });
    return s + S.close();
  }

  /* One bit of a '245 bus transceiver. */
  function xcvrFig() {
    let s = S.open(520, 190, 'One bit of an octal bus transceiver. Two tri-state buffers face opposite ways between pin A and pin B. The upper one, from A to B, is enabled when output-enable is low and DIR is high; the lower one, from B to A, when output-enable is low and DIR is low. With output-enable high both are off and the chip is disconnected from both buses.');
    s += S.term(60, 95) + S.text(48, 99, 'A_n', { anchor: 'end', size: 13, w: 700 });
    s += S.term(460, 95) + S.text(472, 99, 'B_n', { size: 13, w: 700 });
    const up = S.tri(220, 60, 60, 44), dn = S.tri(280, 130, -60, 44);
    s += up.svg + dn.svg;
    s += S.poly([[64, 95], [140, 95], [140, 60], up.in]) + S.poly([up.out, [380, 60], [380, 95], [456, 95]]);
    s += S.poly([[140, 95], [140, 130], dn.out]) + S.poly([dn.in, [380, 130], [380, 95]]);
    s += S.dot(140, 95) + S.dot(380, 95);
    s += S.poly([up.en, [up.en[0], 26]]) + S.text(up.en[0] + 6, 24, 'enable when ~{OE} = 0 and DIR = 1', { size: 11, col: ACC, w: 600 });
    s += S.poly([[250, 141], [250, 168]]) + S.text(256, 178, 'enable when ~{OE} = 0 and DIR = 0', { size: 11, col: ACC, w: 600 });
    return s + S.close();
  }

  /* A slow, noisy edge into an ordinary input and into a Schmitt-trigger input. */
  function schmittFig() {
    let s = S.open(640, 270, 'A slow, noisy rising edge. An ordinary input with one threshold switches several times as the noise carries the signal back and forth across it. A Schmitt-trigger input switches up only at the upper threshold and back down only at the lower one, so it gives one clean edge.');
    const X = (t) => 80 + t * 4.6, Y = (v) => 124 - v * 20;
    const noise = (t) => 0.34 * Math.sin(t * 0.9) + 0.2 * Math.sin(t * 2.3 + 1);
    const vin = (t) => (t < 10 ? 0.3 : t > 90 ? 4.5 : 0.3 + ((t - 10) / 80) * 4.2) + noise(t);
    const pts = [];
    for (let t = 0; t <= 100; t += 0.5) pts.push([X(t), Y(vin(t))]);
    s += S.text(70, Y(2.3), 'input', { anchor: 'end', size: 12, w: 700 });
    s += S.poly(pts, { col: AN, w: 2 });
    const thr = 2.5, vtp = 2.9, vtm = 1.7;
    s += S.line(X(0), Y(thr), X(100), Y(thr), { col: MUT, w: 1.2, dash: '5 4' }) + S.text(X(100) + 6, Y(thr) + 4, 'single threshold', { size: 10.5, col: MUT, w: 600 });
    s += S.line(X(0), Y(vtp), X(100), Y(vtp), { col: 'var(--c-good)', w: 1.2, dash: '2 3' }) + S.text(X(100) + 6, Y(vtp) - 3, 'V_{T+}', { size: 11, col: 'var(--c-good)' });
    s += S.line(X(0), Y(vtm), X(100), Y(vtm), { col: 'var(--c-good)', w: 1.2, dash: '2 3' }) + S.text(X(100) + 6, Y(vtm) + 6, 'V_{T−}', { size: 11, col: 'var(--c-good)' });
    // outputs (inverting gates drawn as non-inverted for clarity)
    let o1 = [], o2 = [];
    let st1 = 0, st2 = 0;
    for (let t = 0; t <= 100; t += 0.25) {
      const v = vin(t);
      st1 = v > thr ? 1 : 0;
      if (st2 === 0 && v > vtp) st2 = 1;
      else if (st2 === 1 && v < vtm) st2 = 0;
      o1.push([X(t), 170 - st1 * 22]);
      o2.push([X(t), 236 - st2 * 22]);
    }
    const step = (arr) => {
      const out = [arr[0]];
      for (let i = 1; i < arr.length; i++) {
        if (arr[i][1] !== arr[i - 1][1]) out.push([arr[i][0], arr[i - 1][1]]);
        out.push(arr[i]);
      }
      return out;
    };
    s += S.poly(step(o1), { col: 'var(--c-bad)', w: 2 }) + S.text(70, 164, 'ordinary', { anchor: 'end', size: 12, w: 700 }) + S.text(70, 178, 'gate', { anchor: 'end', size: 12, w: 700 });
    s += S.poly(step(o2), { col: 'var(--c-good)', w: 2 }) + S.text(70, 230, 'Schmitt', { anchor: 'end', size: 12, w: 700 }) + S.text(70, 244, 'trigger', { anchor: 'end', size: 12, w: 700 });
    s += S.text(X(50), 262, 'time →', { anchor: 'middle', size: 11, col: MUT, w: 500 });
    return s + S.close();
  }

  /* Three ways from a 5 V output to a 3.3 V input, and the MOSFET shifter for open-drain buses. */
  function shiftFig() {
    let s = S.open(650, 250, 'Three level shifters. Left, a resistor divider brings a 5 volt signal down to about 3.2 volts. Middle, a series resistor limits the current into the 3.3 volt input clamp diode. Right, the bidirectional MOSFET shifter for open-drain lines: an N-channel MOSFET with its gate on 3.3 volts, a pull-up to 3.3 volts on its source side and a pull-up to 5 volts on its drain side.');
    // divider
    s += S.text(90, 18, 'Divider (one way)', { anchor: 'middle', size: 12, w: 700, col: ACC });
    s += S.term(30, 70) + S.text(26, 58, '5 V out', { size: 11, w: 600 });
    s += S.poly([[34, 70], [90, 70]]) + S.res(90, 70, 90, 140, { label: '1.8 kΩ', lx: 100, ly: 108 });
    s += S.res(90, 140, 90, 210, { label: '3.3 kΩ', lx: 100, ly: 178 }) + S.ground(90, 210);
    s += S.poly([[90, 140], [150, 140]]) + S.dot(90, 140) + S.term(154, 140) + S.text(150, 128, '≈ 3.2 V', { anchor: 'end', size: 11, w: 600, col: AN });
    // series resistor and clamp
    s += S.text(300, 18, 'Series resistor + clamp', { anchor: 'middle', size: 12, w: 700, col: ACC });
    s += S.term(226, 120) + S.text(226, 142, '5 V out', { anchor: 'middle', size: 11, w: 600 });
    s += S.res(230, 120, 300, 120, { label: '10 kΩ', lx: 265, ly: 106, anchor: 'middle', len: 34 });
    s += S.poly([[300, 120], [340, 120]]) + S.dot(320, 120);
    s += S.rect(340, 80, 52, 80, { fill: 'var(--c-panel)', col: MUT, r: 6 }) + S.text(366, 176, '3.3 V chip', { anchor: 'middle', size: 10.5, col: MUT, w: 500 });
    s += S.diode(320, 120, 320, 60) + S.line(300, 60, 340, 60) + S.text(320, 50, '3.3 V', { anchor: 'middle', size: 11, w: 700, col: POS });
    s += S.text(305, 84, 'clamp', { anchor: 'end', size: 10.5, col: MUT, w: 500 }) + S.text(305, 96, 'diode', { anchor: 'end', size: 10.5, col: MUT, w: 500 });
    s += S.text(300, 214, '(the clamp is often inside the chip)', { anchor: 'middle', size: 10.5, col: MUT, w: 500 });
    // MOSFET shifter
    s += S.text(530, 18, 'MOSFET shifter (both ways)', { anchor: 'middle', size: 12, w: 700, col: ACC });
    // NMOS lying on its side: gate on top, source on the left (3.3 V side), drain on the right (5 V side)
    const cx = 530, cy = 150;
    s += S.line(cx - 20, cy - 32, cx + 20, cy - 32, { w: 2.4 });
    [-16, 0, 16].forEach((dx) => (s += S.line(cx + dx - 6, cy - 24, cx + dx + 6, cy - 24, { w: 2.6 })));
    s += S.poly([[cx - 16, cy - 24], [cx - 16, cy], [cx - 60, cy]]) + S.poly([[cx + 16, cy - 24], [cx + 16, cy], [cx + 60, cy]]);
    s += S.poly([[cx, cy - 24], [cx, cy - 10], [cx - 16, cy - 10]], { w: 1.6 });
    s += '<polygon points="' + cx + ',' + (cy - 23) + ' ' + (cx - 4) + ',' + (cy - 15) + ' ' + (cx + 4) + ',' + (cy - 15) + '" style="fill:var(--c-wire)"/>';
    s += S.poly([[cx, cy - 32], [cx, cy - 58]]) + S.line(cx - 10, cy - 58, cx + 10, cy - 58, { w: 2.4 }) + S.text(cx, cy - 66, 'gate: 3.3 V', { anchor: 'middle', size: 11, w: 700, col: POS });
    s += S.res(cx - 60, cy, cx - 60, cy - 84, { len: 30 }) + S.line(cx - 70, cy - 84, cx - 50, cy - 84, { w: 2.4 }) + S.text(cx - 60, cy - 92, '3.3 V', { anchor: 'middle', size: 11, w: 700, col: POS });
    s += S.res(cx + 60, cy, cx + 60, cy - 84, { len: 30 }) + S.line(cx + 50, cy - 84, cx + 70, cy - 84, { w: 2.4 }) + S.text(cx + 60, cy - 92, '5 V', { anchor: 'middle', size: 11, w: 700, col: POS });
    s += S.poly([[cx - 60, cy], [cx - 86, cy]]) + S.term(cx - 90, cy) + S.text(cx - 90, cy + 24, '3.3 V side', { anchor: 'middle', size: 11, w: 600 });
    s += S.poly([[cx + 60, cy], [cx + 86, cy]]) + S.term(cx + 90, cy) + S.text(cx + 90, cy + 24, '5 V side', { anchor: 'middle', size: 11, w: 600 });
    s += S.dot(cx - 60, cy) + S.dot(cx + 60, cy);
    s += S.text(cx - 16, cy + 18, 'S', { anchor: 'middle', size: 10.5, col: MUT }) + S.text(cx + 16, cy + 18, 'D', { anchor: 'middle', size: 10.5, col: MUT });
    return s + S.close();
  }

  /* An LED that lights when the output sinks, one that lights when it sources, and a relay driver. */
  function loadFig() {
    let s = S.open(640, 250, 'Left, an LED and resistor from the supply to a logic output: it lights when the output goes LOW and sinks the current. Middle, an LED and resistor from the output to ground: it lights when the output is HIGH and sources the current. Right, a relay coil switched by an NPN transistor whose base is driven through a resistor from the logic output, with a flyback diode across the coil.');
    // sinking
    s += S.text(90, 18, 'Sinking (LOW = on)', { anchor: 'middle', size: 12, w: 700, col: ACC });
    s += S.line(70, 40, 130, 40) + S.text(100, 34, '+5 V', { anchor: 'middle', size: 11, w: 700, col: POS });
    s += S.res(100, 40, 100, 100, { label: 'R', lx: 110, ly: 74, len: 30 });
    s += S.diode(100, 100, 100, 160, { led: true });
    const g1 = S.gate('not', 40, 200, 40, 30);
    s += g1.svg + S.poly([g1.out, [100, 200], [100, 160]]) + S.poly([[26, 200], g1.ins[0]]) + S.term(22, 200);
    s += S.text(60, 236, 'output sinks I', { anchor: 'middle', size: 10.5, col: MUT, w: 500 });
    // sourcing
    s += S.text(290, 18, 'Sourcing (HIGH = on)', { anchor: 'middle', size: 12, w: 700, col: ACC });
    const g2 = S.gate('not', 200, 70, 40, 30);
    s += g2.svg + S.poly([g2.out, [300, 70]]) + S.poly([[186, 70], g2.ins[0]]) + S.term(182, 70);
    s += S.res(300, 70, 300, 130, { label: 'R', lx: 310, ly: 104, len: 30 });
    s += S.diode(300, 130, 300, 190, { led: true }) + S.ground(300, 190);
    s += S.text(232, 120, 'output sources I', { anchor: 'middle', size: 10.5, col: MUT, w: 500 });
    // relay driver
    s += S.text(520, 18, 'Relay driver', { anchor: 'middle', size: 12, w: 700, col: ACC });
    s += S.line(500, 40, 600, 40) + S.text(600, 34, '+12 V', { anchor: 'end', size: 11, w: 700, col: POS });
    const q = S.npn(540, 170, 17);
    s += q.svg;
    // coil drawn as a box
    s += S.poly([[q.c[0], 40], [q.c[0], 60]]) + S.rect(q.c[0] - 12, 60, 24, 44, { fill: 'var(--c-panel)', col: 'var(--c-wire)', r: 2 }) + S.text(q.c[0] + 18, 86, 'coil', { size: 10.5, col: MUT, w: 500 });
    s += S.poly([[q.c[0], 104], q.c]);
    s += S.poly([[q.c[0], 50], [600, 50], [600, 70]]) + S.diode(600, 120, 600, 70) + S.poly([[600, 120], [600, 130], [q.c[0], 130]]);
    s += S.dot(q.c[0], 50) + S.dot(q.c[0], 130) + S.text(614, 100, 'D', { size: 11, w: 700 });
    s += S.res(440, 170, q.b[0], 170, { label: 'R_B', lx: 470, ly: 160, len: 30 });
    s += S.term(436, 170) + S.text(436, 194, 'logic out', { anchor: 'middle', size: 10.5, col: MUT, w: 500 });
    s += S.poly([q.e[0], [q.e[0][0], 214]]) + S.ground(q.e[0][0], 214);
    return s + S.close();
  }

  EL.lesson({
    id: 'gate-outputs-interfacing',
    subcategory: 'logic-families',
    title: 'Open-collector, tri-state and interfacing logic',
    summary: 'The three kinds of logic output and when to use each: open-collector and open-drain outputs with a pull-up (wired-AND, and how to size the resistor), tri-state outputs and buses (and what happens when two drivers fight), Schmitt-trigger inputs, unused inputs and decoupling, connecting TTL, 5 V CMOS and 3.3 V logic, and driving LEDs and relays.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Explain how open-collector and open-drain outputs give a wired-AND, and size a pull-up resistor from the LOW-state current, the HIGH level and the rise time',
      'Describe tri-state outputs, bus transceivers and bus contention, and keep an idle bus at a defined level',
      'Apply the rules for Schmitt-trigger inputs, unused inputs and supply decoupling',
      'Choose a safe interface between TTL, 5 V CMOS and 3.3 V logic, including level shifters',
      'Drive an LED, a relay or another load from a logic output within its current rating',
    ],
    references: [
      { book: 'maini', where: 'Chapter 4, sections 4.5 Gates with Open Collector/Drain Outputs, 4.6 Tristate Logic Gates, 4.8 Schmitt Gates, 4.9 Special Output Gates, 4.10 Fan-Out of Logic Gates and 4.11 Buffers and Transceivers' },
      { book: 'maini', where: 'Chapter 5, sections 5.10 Guidelines to Using TTL Devices, 5.11 Guidelines to Handling and Using CMOS Devices and 5.12 Interfacing with Different Logic Families' },
      { book: 'kleitz', where: 'Chapter 9, section 9-8 Interfacing Logic Families; Chapter 11, sections 11-3 Schmitt Trigger ICs, 11-5 Sizing Pull-Up Resistors and 11-6 Practical Input and Output Considerations; Chapter 13, section 13-10 Three-State Buffers, Latches, and Transceivers' },
      { book: 'sarkar', where: 'Chapter 5, sections 5.8 Open Collector Output, 5.9 Wire and Logic for Open Collector TTL, 5.10 Tristate TTL Inverter and 5.11 QUAD D-Type F/F with Tristated Output (74LS373)' },
      { book: 'scherz', where: 'Chapter 12, sections 12.5 Powering and Testing Logic ICs (12.5.1 Power Supply Decoupling, 12.5.2 Unused Inputs), 12.6.9 Pullup and Pulldown Resistors, 12.9.1 Triggering Simple Logic Responses from Analog Signals and 12.9.2 Using Logic to Drive External Loads; Chapter 13, section 13.5.6 Level Conversion' },
      { book: 'mano', where: 'Chapter 6, section 6-8 Multiplexer and Bus-Based Transfers for Multiple Registers (High-Impedance Outputs, Three-State Bus); Chapter 5, section 5-1 The Design Space (Technology Parameters: fan-out, noise margin)' },
    ],
    tags: ['open collector', 'open drain', 'pull-up resistor', 'wired-AND', 'tri-state', 'high impedance', 'bus', 'bus contention', '74245', 'transceiver', 'Schmitt trigger', 'unused inputs', 'decoupling', 'level shifter', '5 V tolerant', 'LED driver', 'relay driver', 'flyback diode'],
    blocks: [
      {
        type: 'text',
        md:
          'Imagine a meeting where anyone may say “stop”. If every person had a microphone wired to the same loudspeaker and one shouted “go” while another shouted “stop”, the result would be noise. A better arrangement: the loudspeaker plays a steady “go” on its own, and anyone can press a button that silences it. One button is enough to stop the meeting, nobody fights, and any number of people can join.\n\n' +
          'Logic outputs face the same problem when several of them share a wire. The ordinary **push-pull** output (the totem pole of [TTL](#lesson-ttl-logic), or the CMOS pair of [Transistor switches and CMOS gates](#lesson-cmos-logic)) drives hard both ways, so two of them must never be connected. This lesson covers the two other kinds of output — **open-collector / open-drain**, which can only pull down (the button), and **tri-state**, which can also let go completely — and then the practical rules for joining chips: inputs, supplies, mixed families and real loads.',
      },
      { type: 'text', md: '## Open-collector and open-drain outputs' },
      {
        type: 'text',
        md:
          'An **[[Open-collector output|open-collector]]** TTL output keeps only the lower transistor of the totem pole: the output pin is the bare collector of Q4. The CMOS equivalent, the **[[Open-drain output|open-drain]]** output, keeps only the N-channel MOSFET. Either can pull the pin LOW, but neither can drive it HIGH: a **[[Pull-up resistor|pull-up resistor]]** to a supply does that. On a schematic the gate symbol carries a small diamond with a bar under it.\n\n' +
          'Open outputs are used for three reasons:\n\n' +
          '* **Sharing a line.** Any number of outputs may be joined; none of them can fight, because none drives HIGH. Interrupt request lines, reset lines and the I²C bus work this way.\n' +
          '* **Changing voltage.** The pull-up may go to a different supply from the chip’s own — even to a higher one if the output transistor is rated for it (the 7406 and 7407 buffers take up to 30 V on their outputs).\n' +
          '* **Driving loads.** Relays, lamps and LEDs connected between a supply and the output simply replace the pull-up.',
      },
      { type: 'figure', svg: ocFig(), caption: 'Open-collector and open-drain outputs. The chip only ever pulls down; the external resistor supplies the HIGH.' },
      { type: 'text', md: '## Wired-AND' },
      {
        type: 'text',
        md:
          'Join several open outputs to one pull-up and the line is HIGH only if **every** output is off (HIGH); any one output turning on pulls it LOW. In positive logic that is an AND of the outputs — a **[[Wired-AND|wired-AND]]** — made with nothing but a wire. Seen from the active-LOW side it is an OR: the line goes LOW if output 1 **or** output 2 **or** output 3 asks for it, which is why the same connection is often called a *wired-OR* of active-low signals.',
      },
      { type: 'figure', svg: wiredFig(), caption: 'Three open-collector inverters on one line. The wire ANDs the outputs, so the line is $\\overline{A + B + C}$ — a three-input NOR built from inverters and a resistor.' },
      {
        type: 'sim',
        id: 'open-drain-bus',
        params: { tech: 'ttl', R: 2200, n: 4, C: 100, trMax: 1, d1: false, d2: true, d3: false },
        caption: 'Click the transistors to turn outputs on: one is enough to pull the line LOW. Then slide $R_P$ through the E12 values and watch the three checks on the right: the LOW-state current, the HIGH level and the rise time.',
      },
      { type: 'text', md: '## Sizing the pull-up resistor' },
      {
        type: 'text',
        md:
          'The pull-up has to satisfy three conditions at once, and they pull in opposite directions:\n\n' +
          '1. **LOW state — not too small.** In the worst case a single output pulls the line down on its own. It must sink the resistor current *and* the $I_{IL}$ of every TTL input on the line, and still stay at or below $V_{OL(max)}$, which the datasheet only guarantees up to $I_{OL}$.\n' +
          '2. **HIGH state — not too large.** With every output off, each off output still leaks a little current ($I_{OH}$, the off-state leakage) and each input draws $I_{IH}$. All of it flows through $R_P$, and the line must stay comfortably above $V_{IH}$ — a 0.4 V margin is usual.\n' +
          '3. **Speed — not too large.** Only $R_P$ charges the capacitance of the line and the inputs on it, so the rising edge is an RC curve. A falling edge is fast, because the transistor discharges the line.',
      },
      {
        type: 'formula',
        tex: R`R_{min} = \frac{V_{CC} - V_{OL(max)}}{I_{OL} - N \cdot I_{IL}}`,
        caption: 'Smallest pull-up: one output sinks the resistor current plus the inputs’ LOW-state current',
        where: [
          ['V_{CC}', 'the supply the pull-up goes to'],
          ['V_{OL(max)}, I_{OL}', 'the output’s guaranteed LOW level and the current at which it is guaranteed'],
          ['N \\cdot I_{IL}', 'the current pushed out of the $N$ load inputs in the LOW state'],
        ],
      },
      {
        type: 'formula',
        tex: R`R_{max} = \frac{V_{CC} - V_{OH(min)}}{n \cdot I_{OH} + N \cdot I_{IH}} \qquad R_{max} = \frac{t_r}{2.2\,C}`,
        caption: 'Largest pull-up: from the HIGH level (left) and from the allowed rise time (right) — use the smaller',
        where: [
          ['V_{OH(min)}', 'the lowest HIGH level you will accept on the line, for example $V_{IH} + 0.4\\text{ V}$'],
          ['n \\cdot I_{OH}', 'leakage of the $n$ open outputs on the line while they are off'],
          ['N \\cdot I_{IH}', 'the HIGH-state current of the $N$ inputs'],
          ['t_r, C', 'the allowed 10–90 % rise time and the total line capacitance; $2.2\\,RC$ is the 10–90 % time of an RC edge'],
        ],
      },
      {
        type: 'example',
        title: 'Pull-up for three 74LS01 outputs and four 74LS inputs',
        problem: 'Three 74LS01 open-collector outputs ($V_{OL}$ = 0.5 V at $I_{OL}$ = 8 mA, off-state leakage 100 µA each) share a 5 V line with four 74LS inputs ($I_{IL}$ = 0.4 mA, $I_{IH}$ = 20 µA, $V_{IH}$ = 2.0 V). The line has 100 pF in total and must rise within 1 µs. Choose the pull-up.',
        steps: [
          '$R_{min} = (5 - 0.5) / (8\\text{ mA} - 4 \\times 0.4\\text{ mA}) = 4.5\\text{ V} / 6.4\\text{ mA} = 703\\text{ Ω}$.',
          'HIGH level, keeping 0.4 V margin (2.4 V): $R_{max} = (5 - 2.4) / (3 \\times 100\\text{ µA} + 4 \\times 20\\text{ µA}) = 2.6\\text{ V} / 380\\text{ µA} = 6.84\\text{ kΩ}$.',
          'Rise time: $R_{max} = 1\\text{ µs} / (2.2 \\times 100\\text{ pF}) = 4.55\\text{ kΩ}$ — the tighter of the two upper limits.',
          'Any standard value between 703 Ω and 4.55 kΩ works. **2.2 kΩ** sits comfortably inside: the LOW-state current is 2.0 mA + 1.6 mA = 3.6 mA, the rise time 0.48 µs.',
        ],
        answer: 'R between 703 Ω and 4.55 kΩ; 2.2 kΩ is a good choice.',
      },
      {
        type: 'keys',
        calc: '(5-0.5)/(8e-3-4*0.4e-3)',
        unit: 'Ω',
        title: '$R_{min}$ on the calculator',
        caption: 'Supply minus $V_{OL}$, divided by what is left of $I_{OL}$ after the inputs’ $I_{IL}$.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'An open-drain line has 250 pF of capacitance and must rise (10–90 %) within 1 µs. What is the largest pull-up resistor you can use?',
          answer: 1.818,
          unit: 'kΩ',
          tolerance: 0.01,
          calc: '1e-6/(2.2*250e-12)',
          explain: '$R_{max} = t_r / (2.2\\,C) = 1\\text{ µs} / (2.2 \\times 250\\text{ pF}) = 1.82\\text{ kΩ}$. Long buses with many inputs need small pull-ups — or an active pull-up — to stay fast.',
        },
      },
      { type: 'text', md: '## Tri-state outputs and buses' },
      {
        type: 'text',
        md:
          'A **[[Tri-state buffer|tri-state]]** output has a third state besides HIGH and LOW: **high impedance**, written **Z**, in which both output transistors are off and the pin is effectively disconnected. An **output enable** input (usually active LOW, $\\overline{OE}$) chooses between driving and letting go. Unlike an open-collector output, an enabled tri-state output drives hard in both directions, so the edges are fast and no pull-up current is wasted.\n\n' +
          'That makes tri-state outputs the standard way to build a **[[Bus|bus]]**: many devices on the same wires, and control logic that enables exactly one of them at a time — as in the memory and processor buses of [Memory basics](#lesson-memory-basics) and [Register transfers](#lesson-register-transfers). The rule has two halves:\n\n' +
          '* **Never more than one driver.** Two enabled outputs with different data short the supply through the upper transistor of one and the lower transistor of the other: **[[Bus contention|bus contention]]**. The bus sits at an undefined level, a large current flows, and the chips heat up. Brief overlaps at every handover (one driver enabled before the other has let go) add supply noise and stress.\n' +
          '* **Not less than one, either — or a defined idle level.** With no driver enabled the bus floats. Pull-up resistors or **[[Bus hold|bus-hold]]** cells (a weak latch built into many bus chips) keep it at a valid level.',
      },
      {
        type: 'sim',
        id: 'tristate-bus-fight',
        params: { da: 1, ea: true, db: 0, eb: false, hold: 'none', dead: 0 },
        caption: 'Enable driver B as well and watch the two output transistors fight. Then disable both and compare the floating bus with a pull-up and a bus hold. The strip at the bottom shows why controllers leave a little dead time between disabling one driver and enabling the next.',
      },
      {
        type: 'text',
        md:
          'For a bus that carries data both ways, a **[[Bus transceiver|bus transceiver]]** such as the 74HC245 puts two tri-state buffers back to back on every bit. A direction input (DIR) chooses A → B or B → A, and $\\overline{OE}$ disconnects the chip from both sides. Octal latches and flip-flops with tri-state outputs (the 74HC373 and 74HC374) hold data and place it on a bus when enabled.',
      },
      { type: 'figure', svg: xcvrFig(), caption: 'One of the eight bits of a ’245 transceiver. DIR picks which buffer is enabled; with $\\overline{OE}$ HIGH both are off and the chip disconnects from both buses.' },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Two 74HC244 buffers drive the same data bus. The address decoder that enables them has a glitch, so for 20 ns both are enabled while one drives 1 and the other drives 0. What happens on that bus line?',
          choices: [
            'A large current flows from the supply to ground through both outputs and the line sits at an undefined level',
            'The line goes LOW, because a LOW always wins',
            'Nothing: tri-state outputs cannot fight',
            'The line goes into the high-impedance state',
          ],
          answer: 0,
          explain: 'Both outputs are enabled, so the PMOS of one and the NMOS of the other form a path from $V_{CC}$ to ground. The current is limited only by their on-resistances (tens of milliamps), and the line settles somewhere in between — neither a valid 0 nor a valid 1. Short events add supply noise; long or repeated ones can damage the chips.',
        },
      },
      { type: 'text', md: '## Schmitt-trigger inputs' },
      {
        type: 'text',
        md:
          'An ordinary logic input has a single switching threshold. If the signal crosses it slowly — a long RC edge, a sensor, a signal at the end of a long cable — any noise on top makes it cross back and forth, and the output chatters. A **[[Schmitt trigger|Schmitt-trigger]]** input uses two thresholds: it switches up at the upper one, $V_{T+}$, and back down only at the lower one, $V_{T-}$. The difference, the **[[Comparator hysteresis|hysteresis]]**, must be overcome before the output changes again. (The [Comparators](#lesson-comparators) lesson builds the same idea from a comparator and positive feedback.)\n\n' +
          'Schmitt-trigger gates such as the 74LS14 or 74HC14 inverter (typically 1.6 V and 0.8 V for the LS14 at 5 V) clean up slow or noisy edges, square up sine waves, and — with a resistor and capacitor — debounce switches and build simple oscillators; see [Sequential timing](#lesson-sequential-timing) for switch bounce.',
      },
      { type: 'figure', svg: schmittFig(), caption: 'The same slow, noisy edge into an ordinary input (red: several false edges) and into a Schmitt-trigger input (green: one clean edge). The outputs are drawn non-inverted for comparison.' },
      { type: 'text', md: '## Unused inputs and supply decoupling' },
      {
        type: 'compare',
        items: [
          { title: 'TTL inputs', md: '* An open input acts HIGH but floats at about 1.5 V and picks up noise: tie it.\n* Unused AND/NAND inputs: to $V_{CC}$ through about 1 kΩ (one resistor can serve several inputs), or to a used input of the same gate — which adds to the driver’s HIGH-state load.\n* Unused OR/NOR inputs: to ground.\n* Unused gates: tie their inputs so the output sits in a fixed state.' },
          { title: 'CMOS inputs', md: '* Never leave one open. A floating CMOS input drifts to mid-supply, where **both** transistors conduct: extra current, heat, oscillation, even latch-up.\n* Tie unused inputs directly to $V_{DD}$ or ground (or through a resistor), and tie the inputs of unused gates too.\n* Inputs that a connector or switch may leave open need a **[[Pull-up resistor|pull-up]]** or **[[Pull-down resistor|pull-down]]** resistor (10–100 kΩ).' },
        ],
      },
      {
        type: 'text',
        md:
          'Every logic chip draws its supply current in short, sharp pulses — the totem-pole spike of TTL, the switching current of CMOS charging its loads. The inductance of the supply wiring turns these pulses into voltage spikes on $V_{CC}$ and ground ([[Ground bounce|ground bounce]]) that can flip other gates. The cure is a **[[Decoupling capacitor|decoupling capacitor]]**: a 0.1 µF (100 nF) ceramic capacitor across the supply pins of **every** chip, as close to the pins as possible, plus a larger electrolytic or tantalum capacitor (10–100 µF) where the supply enters the board.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Handling CMOS chips',
        md: 'CMOS inputs are tiny capacitors with thin gate oxide: static from a hand can destroy them. Keep chips in conductive foam until used, work on a grounded mat with a wrist strap, switch the supply off before inserting or removing chips, and never apply a signal to an input of an unpowered chip — current flows through the protection diodes into the supply and can trigger **[[Latch-up|latch-up]]**. The [CMOS lesson](#lesson-cmos-logic) has the details.',
      },
      { type: 'text', md: '## Connecting different families' },
      {
        type: 'text',
        md:
          'Two checks decide whether output A can drive input B (see [TTL, ECL and the logic families](#lesson-ttl-logic)): the **levels** — both noise margins positive — and the **currents** — fan-out at least the number of inputs. Most mismatches have a standard cure:',
      },
      {
        type: 'table',
        caption: 'Common interfaces at the board level.',
        head: ['From → to', 'Problem', 'Usual solution'],
        rows: [
          ['TTL → 5 V CMOS (HC/AC)', 'TTL HIGH (2.4–2.7 V min) is below the CMOS $V_{IH}$ (3.15–3.5 V)', 'Use an HCT/ACT receiver; or a pull-up (about 4.7 kΩ) to 5 V on the TTL output'],
          ['5 V CMOS → TTL', 'Levels fine; current may not be', 'Check $I_{OL}$: a 74HC output (4 mA) drives 2 standard or 10 LS inputs; 4000-series outputs can barely drive one LS input'],
          ['3.3 V → 5 V', '3.3 V HIGH (2.4 V min at load) is below a 5 V CMOS $V_{IH}$', 'Receiver with TTL thresholds (HCT, ACT, 5 V parts with TTL-level inputs); or an open-drain output with a pull-up to 5 V (output must tolerate 5 V)'],
          ['5 V → 3.3 V', 'A 5 V HIGH would overdrive a 3.3 V input', '5 V-tolerant input (LVC); or a resistor divider; or a series resistor so the input’s clamp diode current stays small; or a level-shifter chip'],
          ['Open-drain bus, 3.3 V ↔ 5 V (I²C)', 'Both sides drive, both directions', 'MOSFET bidirectional [[Level shifter|level shifter]] with a pull-up on each side'],
        ],
      },
      { type: 'figure', svg: shiftFig(), caption: 'Three level shifters. A divider is cheap but one-way and slows edges; a series resistor relies on the input clamp diode and must keep its current small (here under 0.2 mA); the MOSFET shifter passes open-drain signals both ways — when either side pulls LOW, the other side follows.' },
      {
        type: 'reveal',
        title: 'How the MOSFET shifter works both ways',
        md:
          'The gate sits at 3.3 V. **Nobody pulling:** the source rests at 3.3 V through its pull-up, so $V_{GS} = 0$ and the MOSFET is off; the 5 V side rests at 5 V. **3.3 V side pulls LOW:** $V_{GS}$ rises to 3.3 V, the MOSFET turns on and pulls the 5 V side LOW too. **5 V side pulls LOW:** the MOSFET’s body diode conducts and drags the source down to about 0.7 V; now $V_{GS}$ is large, the channel turns on and pulls the 3.3 V side the rest of the way down. Each side sees only its own supply, so neither is overdriven.',
      },
      { type: 'text', md: '## Driving LEDs, relays and other loads' },
      {
        type: 'text',
        md:
          'A logic output is a small power supply with a current limit. Connect an LED between the supply and the output and it lights when the output goes LOW (**sinking**); connect it from the output to ground and it lights when the output is HIGH (**sourcing**). TTL can sink far more than it sources, so with TTL the sinking connection is the rule; modern CMOS (AC, LVC) drives about equally both ways. Either way the resistor takes what is left of the supply:',
      },
      {
        type: 'formula',
        tex: R`R = \frac{V_{CC} - V_F - V_{OL}}{I_F} \quad\text{(sinking)} \qquad R = \frac{V_{OH} - V_F}{I_F} \quad\text{(sourcing)}`,
        caption: 'Series resistor for an LED on a logic output',
        where: [
          ['V_F, I_F', 'the LED’s forward voltage and the current you want (keep $I_F$ within the output’s rating)'],
          ['V_{OL}, V_{OH}', 'the output’s levels at that current (from the datasheet’s output curves)'],
        ],
      },
      {
        type: 'example',
        title: 'An LED on a 74HC04 output',
        problem: 'A red LED ($V_F$ = 1.8 V) is driven by a 74HC04 output from a 5 V supply in the sinking connection. At 5 mA the output’s LOW level is about 0.2 V. Choose the resistor. Could you run it at 20 mA?',
        steps: [
          '$R = (5 - 1.8 - 0.2)\\text{ V} / 5\\text{ mA} = 3.0\\text{ V} / 5\\text{ mA} = 600\\text{ Ω}$: use **620 Ω** (E24) or 680 Ω (E12).',
          'At 20 mA the 74HC04 is beyond its 4 mA logic rating and near its 25 mA absolute maximum per pin; its LOW level would rise toward a volt. Use a 74AC part (24 mA rating) or a transistor.',
        ],
        answer: '620 Ω (or 680 Ω); not at 20 mA from an HC output.',
      },
      {
        type: 'text',
        md:
          'Loads beyond the output’s rating — relays, motors, lamps, long LED strings — need a switch between the output and the load: a small NPN transistor or a **logic-level MOSFET** (one whose on-resistance is specified at a gate voltage your logic actually provides, such as 4.5 V or 2.5 V). For a transistor, size the base resistor for a base current of about a tenth of the collector current so that it saturates firmly. A relay coil is an inductor: when the transistor turns off, its current must go somewhere, so a **[[Flyback diode|flyback diode]]** across the coil gives it a path and protects the transistor from the voltage spike. The [Motor drivers](#lesson-motor-drivers) and [Interfacing a microcontroller](#lesson-mcu-interfacing) lessons take this further.',
      },
      { type: 'figure', svg: loadFig(), caption: 'Sinking and sourcing an LED, and a relay driven through an NPN transistor with a flyback diode across the coil.' },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Relays and line voltage',
        md: 'Keep these experiments to low-voltage loads. A relay can switch 120 V AC line voltage, but line-voltage wiring needs proper isolation, enclosures and a qualified person — never build or probe line-voltage circuits on a logic breadboard.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A green LED ($V_F$ = 2.1 V) is driven from a 3.3 V 74LVC output in the sourcing connection. At 8 mA the output’s HIGH level is 3.0 V. What resistor gives 8 mA?',
          answer: 112.5,
          unit: 'Ω',
          tolerance: 0.01,
          calc: '(3.0-2.1)/8e-3',
          explain: '$R = (V_{OH} - V_F) / I_F = (3.0 - 2.1)\\text{ V} / 8\\text{ mA} = 112.5\\text{ Ω}$ — use 120 Ω. With only 0.9 V across the resistor, small changes in $V_F$ or $V_{OH}$ change the current a lot: at 3.3 V, blue and white LEDs ($V_F \\approx$ 3 V) need a transistor or a higher supply.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'Push-pull (totem-pole) outputs must never be joined; open-collector/open-drain outputs can only pull down and need a pull-up; tri-state outputs add a high-impedance state.',
          'Open outputs on one pull-up form a wired-AND: the line is HIGH only when every output is off.',
          '$R_{min} = (V_{CC} - V_{OL}) / (I_{OL} - N I_{IL})$; $R_{max}$ is the smaller of $(V_{CC} - V_{OH(min)}) / (n I_{OH} + N I_{IH})$ and $t_r / 2.2C$.',
          'A bus allows exactly one enabled tri-state driver: two give bus contention, none leaves it floating unless pull-ups or bus-hold keep it defined. Transceivers (’245) pass data both ways under DIR and $\\overline{OE}$.',
          'Schmitt-trigger inputs use two thresholds (hysteresis) to turn slow or noisy edges into clean ones.',
          'Tie every unused input (never leave CMOS inputs open), decouple every chip with 0.1 µF at its pins, and handle CMOS with static precautions.',
          'TTL → HC needs HCT or a pull-up; 5 V → 3.3 V needs a 5 V-tolerant input, a divider, a series resistor or a shifter; open-drain buses use the MOSFET shifter.',
          'LED resistor $R = (V_{CC} - V_F - V_{OL}) / I_F$ when sinking; heavier loads need a transistor or logic-level MOSFET, and inductive loads a flyback diode.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Four open-drain outputs share one line with a pull-up resistor. Outputs 1, 2 and 4 are off; output 3 is on. What is the line?',
        choices: ['LOW', 'HIGH', 'Undefined: the outputs fight', 'High impedance'],
        answer: 0,
        explain: 'One conducting output is enough to pull the line LOW; the others are off and cannot fight it. That is the wired-AND: HIGH only when all outputs are off.',
      },
      {
        type: 'tf',
        q: 'Two ordinary totem-pole outputs may be connected together as long as they always carry the same logic value.',
        answer: false,
        explain: 'False. Even if the logic is meant to agree, the outputs switch at slightly different times and briefly fight on every edge, and any fault or glitch makes the fight continuous. Use open-collector or tri-state outputs for shared lines.',
      },
      {
        type: 'numeric',
        q: 'Two open-collector outputs ($V_{OL}$ = 0.4 V at $I_{OL}$ = 16 mA) and three standard TTL inputs ($I_{IL}$ = 1.6 mA) share a 5 V line. What is the smallest pull-up resistor?',
        answer: 410.7,
        unit: 'Ω',
        tolerance: 0.01,
        calc: '(5-0.4)/(16e-3-3*1.6e-3)',
        explain: 'In the worst case one output sinks everything: $R_{min} = (5 - 0.4) / (16 - 3 \\times 1.6)\\text{ mA} = 4.6\\text{ V} / 11.2\\text{ mA} = 411\\text{ Ω}$. (The number of outputs does not matter for $R_{min}$; it matters for $R_{max}$ through their leakage.)',
      },
      {
        type: 'multi',
        q: 'Which of these make a pull-up resistor’s maximum allowed value **smaller**? (Select all that apply.)',
        choices: ['More capacitance on the line', 'A shorter allowed rise time', 'More inputs on the line', 'A larger $I_{OL}$ rating of the outputs', 'Less leakage in the off outputs'],
        answer: [0, 1, 2],
        explain: 'More capacitance or a shorter rise time lowers $t_r / 2.2C$; more inputs add $I_{IH}$ through the resistor and lower the HIGH-level limit. A larger $I_{OL}$ lowers $R_{min}$, not $R_{max}$; less leakage raises $R_{max}$.',
      },
      {
        type: 'mcq',
        q: 'What does a 74HC245 do when its $\\overline{OE}$ input is HIGH?',
        choices: ['Both directions are disabled: all A and B pins are high impedance', 'It passes data from A to B', 'It passes data from B to A', 'It latches the last data'],
        answer: 0,
        explain: '$\\overline{OE}$ is active LOW. When it is HIGH both sets of tri-state buffers are off and the chip is disconnected from both buses, whatever DIR says.',
      },
      {
        type: 'mcq',
        q: 'A photodiode amplifier gives a slow, slightly noisy signal that must clock a counter. Which input should receive it?',
        choices: ['A Schmitt-trigger input such as a 74HC14', 'An ordinary 74HC04 inverter', 'An open-drain buffer', 'A tri-state buffer'],
        answer: 0,
        explain: 'Only a Schmitt-trigger input has hysteresis, so noise on a slow edge cannot make it switch several times — which would add false counts.',
      },
      {
        type: 'match',
        q: 'Match each interface with a suitable solution.',
        pairs: [
          ['74LS output → 74HC input', 'Use a 74HCT receiver or a pull-up to 5 V'],
          ['5 V CMOS output → 3.3 V input that is not 5 V tolerant', 'Resistor divider or level shifter'],
          ['3.3 V I²C bus ↔ 5 V I²C bus', 'MOSFET bidirectional shifter with a pull-up on each side'],
          ['Logic output → 12 V relay coil', 'NPN transistor or logic-level MOSFET with a flyback diode'],
        ],
        explain: 'Each mismatch has its usual cure: TTL HIGHs are too low for HC inputs; 5 V signals overdrive 3.3 V inputs; open-drain buses need a two-way shifter; and loads beyond an output’s rating need a switch, with a diode for inductive loads.',
      },
      {
        type: 'mcq',
        q: 'Why should an unused input of a CMOS gate never be left unconnected?',
        choices: [
          'It drifts to mid-supply, where both transistors conduct, wasting current and making the output unpredictable',
          'It acts as a permanent HIGH, exactly like TTL',
          'It shortens the gate’s propagation delay',
          'It makes the gate’s output high impedance',
        ],
        answer: 0,
        explain: 'A CMOS input is a tiny capacitor with no defined DC path. Left open it charges to some intermediate voltage, both the PMOS and NMOS turn partly on, supply current rises, the output may oscillate, and static can damage the gate.',
      },
      { type: 'gen', exercise: 'pullup-rmin' },
      { type: 'gen', exercise: 'led-sink-resistor' },
    ],
  });
})();
