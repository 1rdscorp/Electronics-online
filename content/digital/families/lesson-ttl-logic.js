/* Digital → Implementation technology — lesson: TTL, ECL and the logic families (Stage 8) */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.famKit;
  const S = F.svg;
  const W = 'var(--c-wire)', INK = 'var(--c-ink)', MUT = 'var(--c-muted)', ACC = 'var(--c-accent)', AN = 'var(--c-analog)';

  /* RTL NOR and DTL NAND side by side: the two ancestors of TTL. */
  function ancestorsFig() {
    let s = S.open(640, 290, 'Two early bipolar logic gates. Left, a resistor–transistor logic NOR gate: each input drives the base of its own transistor through a resistor, and the collectors share one load resistor. Right, a diode–transistor logic NAND gate: input diodes pull a node low, two series diodes and a resistor set the base of one output transistor.');
    // ---------------- RTL NOR
    s += S.text(150, 18, 'RTL NOR', { anchor: 'middle', size: 13, w: 700, col: ACC });
    s += S.line(60, 40, 300, 40) + S.text(300, 34, '+V_{CC}', { anchor: 'end', size: 11.5 });
    const qa = S.npn(120, 170, 17), qb = S.npn(250, 170, 17);
    s += qa.svg + qb.svg;
    s += S.res(qb.c[0], 40, qb.c[0], 120, { label: 'R_C', lx: qb.c[0] + 10, ly: 84 });
    s += S.poly([qa.c, [qa.c[0], 120], [qb.c[0], 120], qb.c]) + S.dot(qb.c[0], 120);
    s += S.poly([[qb.c[0], 120], [296, 120]]) + S.term(300, 120) + S.text(300, 108, 'Y', { size: 12.5, w: 700, anchor: 'middle' });
    s += S.poly([qa.e[0], [qa.e[0][0], 210]]) + S.ground(qa.e[0][0], 210);
    s += S.poly([qb.e[0], [qb.e[0][0], 210]]) + S.ground(qb.e[0][0], 210);
    s += S.res(34, 170, qa.b[0], 170, { label: 'R_B', lx: 52, ly: 160, len: 30 });
    s += S.term(30, 170) + S.text(20, 174, 'A', { size: 12.5, w: 700, anchor: 'end' });
    s += S.poly([[34, 240], [170, 240], [170, 170]]);
    s += S.res(170, 170, qb.b[0], 170, { label: 'R_B', lx: 176, ly: 160, len: 30 });
    s += S.term(30, 240) + S.text(20, 244, 'B', { size: 12.5, w: 700, anchor: 'end' });
    s += S.text(160, 278, 'any input HIGH: its transistor pulls Y LOW', { anchor: 'middle', size: 11, col: MUT, w: 500 });
    // ---------------- DTL NAND
    const o = 330;
    s += S.text(o + 150, 18, 'DTL NAND', { anchor: 'middle', size: 13, w: 700, col: ACC });
    s += S.line(o + 40, 40, o + 300, 40) + S.text(o + 300, 34, '+V_{CC}', { anchor: 'end', size: 11.5 });
    s += S.res(o + 110, 40, o + 110, 104, { label: 'R_1', lx: o + 120, ly: 72 });
    s += S.diode(o + 110, 104, o + 44, 104) + S.term(o + 40, 104) + S.text(o + 30, 108, 'A', { size: 12.5, w: 700, anchor: 'end' });
    s += S.poly([[o + 100, 104], [o + 100, 140]]) + S.dot(o + 100, 104);
    s += S.diode(o + 100, 140, o + 44, 140) + S.term(o + 40, 140) + S.text(o + 30, 144, 'B', { size: 12.5, w: 700, anchor: 'end' });
    s += S.dot(o + 110, 104);
    s += S.diode(o + 110, 104, o + 110, 150) + S.diode(o + 110, 150, o + 110, 196);
    const q = S.npn(o + 210, 196, 17);
    s += q.svg + S.poly([[o + 110, 196], q.b]);
    s += S.res(o + 150, 196, o + 150, 240, { label: 'R_2', lx: o + 160, ly: 224, len: 28 }) + S.dot(o + 150, 196) + S.ground(o + 150, 240);
    s += S.res(q.c[0], 40, q.c[0], 140, { label: 'R_C', lx: q.c[0] + 10, ly: 92 }) + S.poly([[q.c[0], 140], q.c]);
    s += S.poly([[q.c[0], 150], [o + 286, 150]]) + S.dot(q.c[0], 150) + S.term(o + 290, 150) + S.text(o + 290, 138, 'Y', { size: 12.5, w: 700, anchor: 'middle' });
    s += S.poly([q.e[0], [q.e[0][0], 240]]) + S.ground(q.e[0][0], 240);
    s += S.text(o + 160, 278, 'any input LOW: base current diverted, Y HIGH', { anchor: 'middle', size: 11, col: MUT, w: 500 });
    return s + S.close();
  }

  /* The standard TTL NAND gate (one gate of a 7400). */
  function nandFig() {
    let s = S.open(600, 330, 'The standard TTL NAND gate: a two-emitter input transistor Q1 with R1 to the supply, the phase splitter Q2 with R2 in its collector and R4 in its emitter, and the totem-pole output made of Q3, the diode D3 and Q4, with R3 limiting the current from the supply.');
    s += S.line(70, 30, 470, 30) + S.text(64, 34, '+5 V', { anchor: 'end', size: 12, w: 700, col: 'var(--c-pos)' });
    s += S.line(170, 304, 470, 304) + S.ground(380, 304);
    const q1 = S.npn(150, 140, 18, { rot: 90, emitters: 2 });
    s += q1.svg;
    s += S.res(q1.b[0], 30, q1.b[0], 104, { label: 'R_1 4 kΩ', lx: q1.b[0] + 10, ly: 70 }) + S.poly([[q1.b[0], 104], q1.b]);
    // inputs
    s += S.poly([q1.e[1], [104, q1.e[1][1]], [104, 112], [70, 112]]) + S.term(66, 112) + S.text(54, 116, 'A', { size: 13, w: 700, anchor: 'end' });
    s += S.poly([q1.e[0], [92, q1.e[0][1]], [92, 176], [70, 176]]) + S.term(66, 176) + S.text(54, 180, 'B', { size: 13, w: 700, anchor: 'end' });
    s += S.text(118, 98, 'Q_1', { size: 12, w: 700 });
    // Q2
    const q2 = S.npn(250, 170, 18);
    s += q2.svg + S.poly([q1.c, [204, q1.c[1]], [204, 170], q2.b]);
    s += S.res(q2.c[0], 30, q2.c[0], 100, { label: 'R_2 1.6 kΩ', lx: q2.c[0] + 10, ly: 64 });
    s += S.poly([[q2.c[0], 100], q2.c]);
    s += S.res(q2.e[0][0], 240, q2.e[0][0], 304, { label: 'R_4 1 kΩ', lx: q2.e[0][0] + 10, ly: 276 });
    s += S.poly([q2.e[0], [q2.e[0][0], 240]]);
    s += S.text(232, 214, 'Q_2', { size: 12, w: 700, anchor: 'end' });
    // totem pole
    const q3 = S.npn(380, 118, 18), q4 = S.npn(380, 246, 18);
    s += q3.svg + q4.svg;
    s += S.poly([[q2.c[0], 118], q3.b]) + S.dot(q2.c[0], 118);
    s += S.poly([[q2.e[0][0], 246], q4.b]) + S.dot(q2.e[0][0], 246);
    s += S.res(q3.c[0], 30, q3.c[0], 86, { label: 'R_3 130 Ω', lx: q3.c[0] + 10, ly: 62, len: 30 }) + S.poly([[q3.c[0], 86], q3.c]);
    s += S.diode(q3.e[0][0], q3.e[0][1], q3.e[0][0], 196) + S.text(q3.e[0][0] + 14, 180, 'D_3', { size: 12, w: 700 });
    s += S.poly([[q3.e[0][0], 196], q4.c]);
    s += S.poly([q4.e[0], [q4.e[0][0], 304]]);
    s += S.text(360, 104, 'Q_3', { size: 12, w: 700, anchor: 'end' });
    s += S.text(360, 232, 'Q_4', { size: 12, w: 700, anchor: 'end' });
    s += S.poly([[q3.e[0][0], 204], [520, 204]]) + S.dot(q3.e[0][0], 204) + S.term(524, 204) + S.text(536, 208, 'Y', { size: 13, w: 700 });
    s += S.rect(340, 70, 120, 214, { fill: 'none', col: MUT, dash: '4 4', r: 8 });
    s += S.text(470, 282, 'totem-pole', { size: 11, col: MUT, w: 500 }) + S.text(470, 296, 'output', { size: 11, col: MUT, w: 500 });
    return s + S.close();
  }

  /* Which way the current flows between a TTL output and the inputs it drives. */
  function sinkSourceFig() {
    let s = S.open(620, 214, 'Current directions. With the output LOW, each driven TTL input pushes up to 1.6 milliamps into the driving output, which sinks the sum to ground. With the output HIGH, the output sources a small current, up to 40 microamps per input, into the inputs.');
    const panel = (x, title, low) => {
      let t = S.rect(x, 6, 296, 200, { fill: 'var(--c-panel)', col: 'var(--c-line)', r: 10 });
      t += S.text(x + 148, 28, title, { anchor: 'middle', size: 12.5, w: 700, col: low ? INK : INK });
      const gd = S.gate('nand', x + 26, 110, 46, 40);
      t += gd.svg;
      t += S.text(x + 50, 150, 'driver', { anchor: 'middle', size: 11, col: MUT, w: 500 });
      t += S.poly([gd.out, [x + 140, gd.out[1]]]) + S.dot(x + 140, gd.out[1]);
      t += S.poly([[x + 140, 61.6], [x + 140, 161.6]]);
      [70, 120, 170].forEach((yy, i) => {
        const lg = S.gate('nand', x + 200, yy, 36, 30);
        t += lg.svg + S.poly([[x + 140, lg.ins[0][1]], lg.ins[0]]) + S.dot(x + 140, lg.ins[0][1]);
        t += S.text(x + 252, yy + 4, i === 2 ? '…' : '', { size: 12, col: MUT });
      });
      if (low) {
        [70, 120, 170].forEach((yy) => (t += S.arrow(x + 188, yy - 10, x + 152, yy - 2, { col: AN, w: 1.8, head: 6 })));
        t += S.arrow(x + 132, gd.out[1] - 10, x + 92, gd.out[1] - 10, { col: AN, w: 2.4, head: 7 });
        t += S.text(x + 112, gd.out[1] - 18, 'N·I_{IL}', { anchor: 'middle', size: 11.5, col: AN, w: 700 });
        t += S.text(x + 170, 196, 'output sinks: up to I_{OL}', { anchor: 'middle', size: 11, col: MUT, w: 500 });
      } else {
        [70, 120, 170].forEach((yy) => (t += S.arrow(x + 152, yy - 2, x + 188, yy - 10, { col: AN, w: 1.8, head: 6 })));
        t += S.arrow(x + 92, gd.out[1] - 10, x + 132, gd.out[1] - 10, { col: AN, w: 2.4, head: 7 });
        t += S.text(x + 112, gd.out[1] - 18, 'N·I_{IH}', { anchor: 'middle', size: 11.5, col: AN, w: 700 });
        t += S.text(x + 170, 196, 'output sources: up to I_{OH}', { anchor: 'middle', size: 11, col: MUT, w: 500 });
      }
      return t;
    };
    s += panel(6, 'Output LOW', true) + panel(318, 'Output HIGH', false);
    return s + S.close();
  }

  /* A Schottky diode from base to collector keeps a transistor out of saturation. */
  function schottkyFig() {
    let s = S.open(470, 150, 'Left, an NPN transistor with a Schottky diode connected from base to collector. Right, the same thing drawn as a single Schottky transistor symbol, with the base bar bent into an S-shaped hook.');
    const q = S.npn(110, 82, 22);
    s += q.svg;
    s += S.poly([q.b, [40, 82]]) + S.text(34, 86, 'B', { size: 12, w: 700, anchor: 'end' });
    s += S.poly([q.c, [q.c[0], 22]]) + S.text(q.c[0] + 8, 26, 'C', { size: 12, w: 700 });
    s += S.poly([q.e[0], [q.e[0][0], 138]]) + S.text(q.e[0][0] + 8, 136, 'E', { size: 12, w: 700 });
    s += S.poly([[62, 82], [62, 34]]) + S.dot(62, 82);
    s += S.diode(62, 34, q.c[0], 34, { schottky: true });
    s += S.dot(q.c[0], 34);
    s += S.text(118, 20, 'Schottky diode', { anchor: 'end', size: 10.5, col: MUT, w: 500 });
    s += S.text(232, 86, '=', { anchor: 'middle', size: 22, w: 700, col: MUT });
    const q2 = S.npn(350, 82, 22);
    s += q2.svg;
    // the hooked base bar of the Schottky symbol
    s += S.poly([[343.4, 70.6], [343.4, 66], [348, 66], [348, 70]], { w: 2.2 }) + S.poly([[343.4, 93.4], [343.4, 98], [338.8, 98], [338.8, 94]], { w: 2.2 });
    s += S.poly([q2.b, [290, 82]]) + S.poly([q2.c, [q2.c[0], 22]]) + S.poly([q2.e[0], [q2.e[0][0], 138]]);
    s += S.text(420, 86, 'Schottky', { size: 11, col: MUT, w: 500 }) + S.text(420, 100, 'transistor', { size: 11, col: MUT, w: 500 });
    return s + S.close();
  }

  /* ECL OR/NOR gate: a differential pair against a reference, emitter-follower outputs. */
  function eclFig() {
    let s = S.open(600, 300, 'An emitter-coupled logic OR/NOR gate. Input transistors QA and QB in parallel form a differential pair with the reference transistor QR, whose base sits at minus 1.3 volts. A shared emitter resistor to minus 5.2 volts sets a constant current that is steered to one side or the other. Two emitter followers deliver the NOR output from the input side and the OR output from the reference side.');
    s += S.line(70, 30, 540, 30) + S.text(64, 34, '0 V (V_{CC})', { anchor: 'end', size: 11.5, w: 700 });
    s += S.line(70, 280, 540, 280) + S.text(64, 284, '−5.2 V (V_{EE})', { anchor: 'end', size: 11.5, w: 700 });
    const qa = S.npn(150, 160, 17), qb = S.npn(220, 160, 17), qr = S.npn(370, 160, 17);
    s += qa.svg + qb.svg + qr.svg;
    s += S.text(150, 136, 'Q_A', { size: 11, w: 700, anchor: 'end', col: MUT }) + S.text(213, 136, 'Q_B', { size: 11, w: 700, anchor: 'end', col: MUT }) + S.text(395, 168, 'Q_R', { size: 11, w: 700, col: MUT });
    // collectors and their resistors
    s += S.poly([qa.c, [qa.c[0], 110], [qb.c[0], 110], qb.c]) + S.dot(qb.c[0], 110);
    s += S.res(qb.c[0], 30, qb.c[0], 110, { label: 'R_{C1}', lx: qb.c[0] + 10, ly: 66, len: 30 });
    s += S.res(qr.c[0], 30, qr.c[0], 110, { label: 'R_{C2}', lx: qr.c[0] + 10, ly: 66, len: 30 }) + S.poly([[qr.c[0], 110], qr.c]);
    // shared emitter resistor
    s += S.poly([qa.e[0], [qa.e[0][0], 210], [qr.e[0][0], 210], qr.e[0]]) + S.poly([qb.e[0], [qb.e[0][0], 210]]) + S.dot(qb.e[0][0], 210) + S.dot(290, 210);
    s += S.res(290, 210, 290, 280, { label: 'R_E', lx: 300, ly: 250, len: 30 });
    s += S.text(300, 232, 'constant current', { size: 10.5, col: MUT, w: 500 });
    // inputs and reference
    s += S.poly([qa.b, [104, 160]]) + S.term(100, 160) + S.text(90, 164, 'A', { size: 12.5, w: 700, anchor: 'end' });
    s += S.poly([qb.b, [qb.b[0], 190], [104, 190]]) + S.term(100, 190) + S.text(90, 194, 'B', { size: 12.5, w: 700, anchor: 'end' });
    s += S.poly([qr.b, [qr.b[0] - 6, 160]]) + S.text(qr.b[0] - 10, 164, 'V_{BB} = −1.3 V', { anchor: 'end', size: 11, col: ACC, w: 700 });
    // emitter followers (open-emitter outputs: the pull-down or 50 Ω termination is outside the chip)
    const f1 = S.npn(290, 80, 15), f2 = S.npn(450, 80, 15);
    s += f1.svg + f2.svg;
    s += S.poly([[qb.c[0], 96], [252, 96], [252, 80], f1.b]) + S.dot(qb.c[0], 96);
    s += S.poly([[qr.c[0], 96], [412, 96], [412, 80], f2.b]) + S.dot(qr.c[0], 96);
    s += S.poly([f1.c, [f1.c[0], 30]]) + S.poly([f2.c, [f2.c[0], 30]]);
    s += S.poly([f1.e[0], [f1.e[0][0], 126]]) + S.term(f1.e[0][0], 130) + S.text(f1.e[0][0] + 10, 134, 'NOR', { size: 12, w: 700, col: ACC });
    s += S.poly([f2.e[0], [f2.e[0][0], 126]]) + S.term(f2.e[0][0], 130) + S.text(f2.e[0][0] + 10, 134, 'OR', { size: 12, w: 700, col: ACC });
    s += S.text(185, 262, 'differential pair: never saturates', { anchor: 'middle', size: 10.5, col: MUT, w: 500 });
    return s + S.close();
  }

  /* ----- the comparison table, computed from the family data in the kit */
  const fmt = (v, d) => (Math.round(v * 10 ** d) / 10 ** d).toString();
  const famRows = F.FAM_ORDER.map((id) => {
    const f = F.FAM[id];
    const P = F.power(f);
    return [
      '**' + f.short + '**',
      f.vcc > 4 ? '5 V' : '3.3 V',
      fmt(f.tpd * 1e9, 1) + ' ns',
      fmt(P * 1e3, 2) + ' mW',
      fmt(F.pdp(f) * 1e12, 1) + ' pJ',
      fmt(f.VOH - f.VIH, 2) + ' / ' + fmt(f.VIL - f.VOL, 2) + ' V',
      fmt(f.IOL * 1e3, 1) + ' mA',
    ];
  });
  famRows.push(['**ECL 10K**', '−5.2 V', '2 ns', '25 mW', '50 pJ', '0.13 / 0.16 V', '(50 Ω line driver)']);
  famRows.push(['**ECL 100K**', '−4.5 V', '0.75 ns', '40 mW', '30 pJ', '0.14 / 0.14 V', '(50 Ω line driver)']);

  EL.lesson({
    id: 'ttl-logic',
    subcategory: 'logic-families',
    title: 'TTL, ECL and the logic families',
    summary: 'How bipolar logic grew from RTL and DTL into TTL, what happens inside a TTL NAND gate, how to read the levels and currents on a datasheet and turn them into noise margins and fan-out, and how the TTL subfamilies, their CMOS replacements, ECL, BiCMOS and I²L compare on speed and power.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Explain how a TTL NAND gate works, why current flows out of a LOW input and why an open TTL input acts HIGH',
      'Read $V_{IL}$, $V_{IH}$, $V_{OL}$, $V_{OH}$ and the four input and output currents from a datasheet, and work out noise margins, unit loads and fan-out for any driver and load',
      'Compare the 74-series subfamilies (standard, S, LS, ALS, F) and their CMOS replacements (HC, HCT, AC, ACT, LVC) using delay, power and the speed–power product',
      'Describe how ECL reaches high speed without saturating, and what BiCMOS and I²L were designed for',
    ],
    references: [
      { book: 'kleitz', where: 'Chapter 9, Logic Families and Their Characteristics (9-1 The TTL Family, 9-2 TTL Voltage and Current Ratings, 9-3 Other TTL Considerations, 9-4 Improved TTL Series, 9-5 The CMOS Family, 9-6 Emitter-Coupled Logic, 9-7 Comparing Logic Families, 9-9 FPGA Electrical Characteristics)' },
      { book: 'maini', where: 'Chapter 5, Logic Families (5.1 Significance and Types, 5.2 Characteristic Parameters, 5.3 Transistor Transistor Logic incl. 5.3.10 Floating and Unused Inputs, 5.4 Emitter Coupled Logic, 5.5 CMOS Logic Family, 5.6 BiCMOS Logic, 5.7 NMOS and PMOS Logic, 5.8 Integrated Injection Logic, 5.9 Comparison of Different Logic Families, 5.13 Classification of Digital ICs)' },
      { book: 'sarkar', where: 'Chapter 5, Logic Family (5.2 Logic Parameters, 5.3 Resistor Transistor Logic, 5.4 Diode Transistor Logic, 5.6 Transistor Transistor Logic, 5.7 Totem Pole, 5.12 Integrated Injection Logic, 5.13 Emitter Coupled Logic, 5.16 Complementary MOS Logic incl. 5.16.6 BiCMOS, 5.17 and 5.18 Comparison of Logic Families)' },
      { book: 'scherz', where: 'Chapter 12, section 12.4 Logic Families (12.4.1 CMOS Family of ICs, 12.4.2 I/O Voltages and Noise Margins, 12.4.3 Current Ratings, Fanout, and Propagation Delays)' },
      { book: 'brown', where: 'Appendix B, sections B.8.3 Voltage Levels in Logic Gates, B.8.4 Noise Margin and B.8.9 Fan-in and Fan-out in Logic Gates' },
    ],
    tags: ['TTL', '7400', 'totem pole', 'multi-emitter transistor', 'fan-out', 'unit load', 'noise margin', 'current sinking', 'current sourcing', '74LS', '74HC', '74HCT', '74LVC', 'ECL', 'BiCMOS', 'I2L', 'RTL', 'DTL', 'Schottky', 'speed-power product', 'logic family'],
    blocks: [
      {
        type: 'text',
        md:
          'Picture a row of faucets on one water pipe. Opening a faucet is easy; the question is how many faucets one pipe can feed before the pressure drops. A logic output is that pipe and every input it drives is a faucet. For CMOS inputs the faucets are almost closed — they take next to no current — but the gates that built the first generations of digital equipment were **bipolar**, and their inputs really do draw current. An output can only feed so many of them before its voltage sags out of the guaranteed range.\n\n' +
          'This lesson is about those bipolar families — above all **[[TTL]]**, transistor–transistor logic, whose 7400-series pinouts and voltage levels are still the reference that CMOS parts copy — and about the datasheet arithmetic that tells you whether one chip can safely drive another. You met the CMOS gate in [Transistor switches and CMOS gates](#lesson-cmos-logic) and the timing side of the story in [Propagation delay, fan-out and noise margins](#lesson-gate-timing); here we look inside the bipolar gate and compare all the families side by side.',
      },
      { type: 'text', md: '## From RTL to TTL' },
      {
        type: 'text',
        md:
          'Each early family fixed the worst weakness of the one before it:\n\n' +
          '* **[[Resistor–transistor logic|RTL]]** (early 1960s) gives every input its own transistor and base resistor, with the collectors joined to one load resistor: a NOR gate. It is simple, but the HIGH output comes only through the collector resistor, so it is weak and slow, and the noise margin is small.\n' +
          '* **[[Diode–transistor logic|DTL]]** does the logic with **diodes** (any LOW input pulls a node down through its diode) and uses the transistor only to invert and amplify: a NAND gate with better noise margin and fan-in. It is slow to switch off, because the charge stored in the saturated transistor can only drain through a resistor.\n' +
          '* **TTL** (1964 onward) replaces the input diodes with the emitters of one **multi-emitter transistor**, which actively pulls the stored charge out of the next stage, and adds a **totem-pole** output that drives hard both ways. The result was the 7400 series: fast, cheap and robust, the workhorse of digital design for twenty years.',
      },
      { type: 'figure', svg: ancestorsFig(), caption: 'The two ancestors of TTL. RTL (left) builds a NOR from transistors and resistors; DTL (right) builds a NAND from diodes and uses the transistor only as an inverting amplifier.' },
      { type: 'text', md: '## Inside a TTL NAND gate' },
      {
        type: 'text',
        md:
          'The standard TTL NAND gate has three stages:\n\n' +
          '* **Q1, the input transistor**, has one emitter per input. Its base is tied to $V_{CC}$ through $R_1$ (4 kΩ), so the base–emitter junctions behave like the input diodes of DTL.\n' +
          '* **Q2, the phase splitter**, delivers two opposite signals: its collector goes LOW and its emitter goes HIGH when it turns on.\n' +
          '* **Q3, D3 and Q4, the [[Totem-pole output|totem-pole output]]**: Q3 pulls the output up, Q4 pulls it down, and only one of them is meant to conduct at a time.',
      },
      { type: 'figure', svg: nandFig(), caption: 'One gate of a 7400. The resistor values are the classic ones; later subfamilies changed them, and added Schottky diodes, but kept the same three stages.' },
      {
        type: 'steps',
        title: 'How the gate decides',
        items: [
          { title: 'Any input LOW', md: 'The base–emitter junction of Q1 on that input conducts. About $(5 - 0.7)\\text{ V} / 4\\text{ kΩ} \\approx 1.1\\text{ mA}$ flows from $V_{CC}$ through $R_1$ and **out of the input pin** into whatever holds it LOW. Q1’s base sits at about 0.7 V — too low to turn on Q2 and Q4.' },
          { title: 'Q2 and Q4 off, Q3 on', md: 'With Q2 off, $R_2$ lifts Q3’s base toward $V_{CC}$. Q3 works as an emitter follower and the output sits two junction drops below the supply, about 3.4–3.6 V with a light load: a HIGH.' },
          { title: 'All inputs HIGH (or open)', md: 'No emitter can take $R_1$’s current, so it flows the other way, through Q1’s base–collector junction into Q2’s base. Q2 saturates, its emitter current turns on Q4, and the output is pulled down to about 0.1–0.3 V: a LOW.' },
          { title: 'Why D3 is there', md: 'With Q2 and Q4 on, Q3’s base is at about 0.9 V and the output at about 0.2 V. Without D3, Q3 would still be on; the extra diode drop makes sure Q3 is off while Q4 conducts.' },
        ],
      },
      {
        type: 'sim',
        id: 'ttl-nand-inside',
        params: { a: '1', b: '1', loads: 3 },
        caption: 'Set each input to 0 V, +5 V or open and watch which transistors conduct. Note the current that flows *out of* a LOW input, that an open input gives the same result as a HIGH one, and the spike through the totem pole each time the output changes.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'An open TTL input is not a safe HIGH',
        md: 'A disconnected TTL input acts as HIGH because no current can leave through it — but it is a [[Floating input|floating input]] that measures about 1.4–1.8 V, right in the forbidden zone, and it picks up noise like an antenna. Tie unused inputs to $V_{CC}$ through a resistor (about 1 kΩ) or to a used input of the same gate; the next lesson, [Open-collector, tri-state and interfacing logic](#lesson-gate-outputs-interfacing), has the rules.',
      },
      {
        type: 'text',
        md:
          'The totem pole has a price. For a few nanoseconds while the output changes, Q3 and Q4 are both on, and a current spike of tens of milliamps flows from $V_{CC}$ to ground through $R_3$, whose job is to limit it. A chip with many switching outputs draws a train of these spikes, which is why every TTL chip needs a **[[Decoupling capacitor|decoupling capacitor]]** (typically 0.1 µF) right at its supply pins. And two totem-pole outputs must **never** be connected together: if one drives HIGH while the other drives LOW, the same path carries a continuous current that can destroy both.',
      },
      { type: 'text', md: '## Reading the datasheet: levels and currents' },
      {
        type: 'text',
        md:
          'Every logic datasheet guarantees eight numbers, valid over the whole supply and temperature range. Four are voltages, four are currents (magnitudes here; datasheets give the direction with a sign, current **into** a pin counted positive).',
      },
      {
        type: 'table',
        caption: 'The guaranteed DC figures of a standard 74-series TTL gate ($V_{CC}$ = 4.75–5.25 V).',
        head: ['Symbol', 'Meaning', 'Standard 74'],
        rows: [
          ['$V_{IH(min)}$', 'lowest input voltage that is surely read as HIGH', '2.0 V'],
          ['$V_{IL(max)}$', 'highest input voltage that is surely read as LOW', '0.8 V'],
          ['$V_{OH(min)}$', 'worst HIGH output at full rated load', '2.4 V'],
          ['$V_{OL(max)}$', 'worst LOW output at full rated load', '0.4 V'],
          ['$I_{IH}$', 'current **into** an input held HIGH (leakage)', '40 µA'],
          ['$I_{IL}$', 'current **out of** an input held LOW', '1.6 mA'],
          ['$I_{OH}$', 'current the output can **source** while HIGH', '0.4 mA'],
          ['$I_{OL}$', 'current the output can **sink** while LOW', '16 mA'],
        ],
      },
      { type: 'figure', svg: sinkSourceFig(), caption: 'With the output LOW the driver is **[[Current sinking|sinking]]** current: every driven input pushes its $I_{IL}$ into it. With the output HIGH it is **[[Current sourcing|sourcing]]**: only the small $I_{IH}$ of each input flows outward.' },
      {
        type: 'text',
        md:
          'Note the lopsidedness: a TTL output sinks 16 mA but sources only 0.4 mA, and a TTL input takes 1.6 mA when LOW but only 40 µA when HIGH. TTL is strong pulling down and weak pulling up — which is why LEDs and relays on TTL outputs are usually connected so that the output sinks their current.\n\n' +
          'Two quick results come straight from these numbers. The **noise margins** say how much noise a signal can pick up between two gates and still be read correctly; the **fan-out** says how many inputs one output can drive.',
      },
      {
        type: 'formula',
        tex: R`NM_H = V_{OH(min)} - V_{IH(min)} \qquad NM_L = V_{IL(max)} - V_{OL(max)}`,
        caption: 'Noise margins: the driver’s worst output against the receiver’s threshold',
        where: [
          ['NM_H', 'HIGH-state [[Noise margin|noise margin]]: how far a HIGH may be pulled down by noise'],
          ['NM_L', 'LOW-state noise margin: how far a LOW may be pushed up'],
          ['V_{OH(min)}, V_{OL(max)}', 'the driver’s guaranteed output levels'],
          ['V_{IH(min)}, V_{IL(max)}', 'the receiver’s input thresholds'],
        ],
      },
      {
        type: 'formula',
        tex: R`N = \min\left( \frac{I_{OH}}{I_{IH}},\; \frac{I_{OL}}{I_{IL}} \right)`,
        caption: 'DC fan-out: the smaller of the two ratios, rounded down to whole inputs',
        where: [
          ['N', 'the [[Fan-out|fan-out]]: how many inputs one output may drive'],
          ['I_{OH}, I_{OL}', 'what the driver can source (HIGH) and sink (LOW)'],
          ['I_{IH}, I_{IL}', 'what one load input draws when HIGH and supplies when LOW'],
        ],
      },
      {
        type: 'text',
        md:
          'For standard TTL driving standard TTL both ratios are 10, so the fan-out is **10**. Older datasheets express loading in **[[Unit load|unit loads]]**: one unit load is one standard 74 input, 40 µA HIGH and 1.6 mA LOW. A 74LS input is 20 µA / 0.4 mA, so it counts as 0.5 UL HIGH and 0.25 UL LOW; a 74LS output (0.4 mA / 8 mA) can drive 10 UL HIGH and 5 UL LOW. Adding up unit loads is the quickest way to check a node that drives inputs of several families.',
      },
      {
        type: 'example',
        title: 'A 74LS output driving mixed loads',
        problem: 'A 74LS00 output already drives two standard 74 inputs. How many 74LS inputs can be added to the same output? Use $I_{OH}$ = 0.4 mA, $I_{OL}$ = 8 mA for the 74LS output; 40 µA / 1.6 mA for a 74 input and 20 µA / 0.4 mA for a 74LS input.',
        steps: [
          'LOW state: the two standard inputs push $2 \\times 1.6 = 3.2\\text{ mA}$ into the output. That leaves $8 - 3.2 = 4.8\\text{ mA}$, enough for $4.8 / 0.4 = 12$ more 74LS inputs.',
          'HIGH state: the two standard inputs draw $2 \\times 40 = 80\\text{ µA}$, leaving $400 - 80 = 320\\text{ µA}$, enough for $320 / 20 = 16$ more 74LS inputs.',
          'The LOW state is the tighter limit: **12** more 74LS inputs.',
          'In unit loads: the output offers 5 UL in the LOW state; the standard inputs use 2 UL and each 74LS input 0.25 UL, so $(5 - 2) / 0.25 = 12$ — the same answer.',
        ],
        answer: '12 more 74LS inputs (limited by the LOW state).',
      },
      {
        type: 'keys',
        calc: ['8-2*1.6', 'Ans/0.4'],
        title: 'LOW-state budget on the calculator',
        caption: 'Subtract the current of the inputs already connected from $I_{OL}$, then divide by the $I_{IL}$ of one 74LS input (all in mA).',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 74S output ($I_{OH}$ = 1 mA, $I_{OL}$ = 20 mA) drives standard 74 inputs ($I_{IH}$ = 40 µA, $I_{IL}$ = 1.6 mA). What is its DC fan-out?',
          answer: 12,
          tolerance: 0,
          calc: [{ expr: '1e-3/40e-6', label: 'HIGH state' }, { expr: '20/1.6', label: 'LOW state', round: 'down' }],
          explain: 'HIGH: 1 mA / 40 µA = 25. LOW: 20 mA / 1.6 mA = 12.5, so only 12 whole inputs. The smaller number wins: **12**.',
        },
      },
      {
        type: 'sim',
        id: 'logic-fanout-calc',
        params: { driver: 'ls', load: 'std', n: 4 },
        caption: 'Pick any driver and load family. Try 74LS driving 74 (the LOW state limits it to 5), 74HC driving 74LS, and standard TTL driving 74HC — where the HIGH noise margin is negative and no number of loads is safe.',
      },
      { type: 'text', md: '## The 74-series subfamilies' },
      {
        type: 'text',
        md:
          'Standard TTL is slowed down by **saturation**: a saturated transistor is flooded with stored charge that must be removed before it can turn off. The fix was a **[[Schottky diode|Schottky diode]]** from base to collector. It conducts at about 0.3 V, before the collector–base junction can become forward biased, and so diverts the excess base current and keeps the transistor just short of saturation. All the fast TTL subfamilies use these **Schottky transistors**.',
      },
      { type: 'figure', svg: schottkyFig(), caption: 'A Schottky clamp (left) and its symbol (right). The clamp limits $V_{CE}$ to about 0.4 V, so the transistor never saturates deeply and switches off quickly.' },
      {
        type: 'text',
        md:
          'With the clamp in place, designers could trade speed for power by choosing resistor values:\n\n' +
          '* **74S** (Schottky): small resistors, very fast, very power-hungry.\n' +
          '* **74LS** (low-power Schottky): resistors about five times larger. About as fast as standard TTL at a fifth of the power — for many years the most-used family.\n' +
          '* **74ALS** and **74AS** (advanced): better processes, faster and lower power than LS and S.\n' +
          '* **74F** (fast): between AS and ALS, popular for bus interfaces.\n\n' +
          'A single figure of merit compares them: the **[[Speed–power product|speed–power product]]**.',
      },
      {
        type: 'formula',
        tex: R`SPP = t_{pd} \cdot P_D`,
        caption: 'Speed–power product (the same quantity as the power–delay product), in joules — usually picojoules',
        where: [
          ['t_{pd}', 'propagation delay of one gate'],
          ['P_D', 'average power of one gate: for TTL, $V_{CC}$ times the average of the HIGH and LOW supply currents, divided by the number of gates in the package'],
          ['SPP', 'energy per switching event: the smaller, the better the family'],
        ],
      },
      {
        type: 'example',
        title: 'Speed–power product of a 74LS00',
        problem: 'A 74LS00 (four NAND gates) draws a typical 0.8 mA from 5 V with all outputs HIGH and 2.4 mA with all outputs LOW. Its typical delay is 9.5 ns. Find the power per gate and the speed–power product.',
        steps: [
          'Average supply current: $(0.8 + 2.4) / 2 = 1.6\\text{ mA}$.',
          'Power of the package: $5\\text{ V} \\times 1.6\\text{ mA} = 8\\text{ mW}$; per gate $8 / 4 = 2\\text{ mW}$.',
          '$SPP = 9.5\\text{ ns} \\times 2\\text{ mW} = 19\\text{ pJ}$.',
        ],
        answer: '2 mW per gate, 19 pJ.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 74S gate switches in 3 ns and dissipates 19 mW. What is its speed–power product?',
          answer: 57,
          unit: 'pJ',
          tolerance: 0.01,
          calc: '3e-9*19e-3',
          explain: '$3\\text{ ns} \\times 19\\text{ mW} = 57\\text{ pJ}$ — better than standard TTL’s 100 pJ (over three times the speed for about twice the power), but LS (19 pJ) and ALS (under 5 pJ) are better still.',
        },
      },
      { type: 'text', md: '## The CMOS replacements' },
      {
        type: 'text',
        md:
          'By the late 1980s CMOS caught up with TTL in speed and left it far behind in power, and today new designs use CMOS almost exclusively. The CMOS families kept the 74-series part numbers and pinouts, so a 74HC00 is a quad NAND with the same pins as a 7400:\n\n' +
          '* **74HC / 74AC** — CMOS levels (thresholds at about 30 % and 70 % of $V_{CC}$), 2–6 V supply. AC has stronger outputs (24 mA) and is faster.\n' +
          '* **74HCT / 74ACT** — the same chips with input thresholds moved to the TTL values (0.8 V and 2.0 V), so they can be dropped into a TTL design and read a TTL HIGH of 2.4 V correctly. They run from 5 V only.\n' +
          '* **74LVC** — 3.3 V CMOS with **5 V-tolerant inputs** and 24 mA outputs: the usual bridge between 5 V and 3.3 V logic.\n\n' +
          'A CMOS gate draws almost no current while it is idle; its power grows with frequency, $P = (C_{pd} + C_L) V_{CC}^2 f$ (see [Propagation delay, fan-out and noise margins](#lesson-gate-timing)). The table below therefore quotes CMOS power at 1 MHz with a 15 pF load; at 50 MHz the same gate takes 50 times as much.',
      },
      { type: 'text', md: '## ECL: speed without saturation' },
      {
        type: 'text',
        md:
          '**[[Emitter-coupled logic|Emitter-coupled logic]]** attacks the saturation problem at the root: its transistors never saturate. The heart of the gate is a **differential pair** (as in [the long-tailed pair](#lesson-differential-amplifier)): the input transistors and a reference transistor share one emitter resistor that carries an almost constant current. If any input rises above the reference voltage $V_{BB}$ (about −1.3 V), the current switches to the input side; otherwise it flows through the reference transistor. Two emitter followers give **both** the OR and the NOR output.',
      },
      { type: 'figure', svg: eclFig(), caption: 'An ECL OR/NOR gate (10K style). The logic swing is only about 0.8 V (−0.9 V for HIGH, −1.75 V for LOW) and the supply is −5.2 V with $V_{CC}$ at ground, which keeps supply noise out of the signals.' },
      {
        type: 'compare',
        items: [
          { title: 'ECL strengths', md: '* Fastest bipolar logic: delays of 1–2 ns (10K) and under 1 ns (100K)\n* Constant supply current: no switching spikes\n* Complementary outputs; emitter followers drive 50 Ω transmission lines\n* Outputs may be wired together (wired-OR)' },
          { title: 'ECL weaknesses', md: '* High power: the current flows all the time, 25–40 mW per gate\n* Small swing and small noise margins (about 0.15 V)\n* Negative supply and special levels: interface chips needed to talk to TTL or CMOS\n* Lines must be terminated' },
        ],
      },
      {
        type: 'text',
        md:
          'ECL ran the fastest mainframes and supercomputers of the 1970s and 1980s. Its descendants live on in high-speed interfaces: **PECL** and **LVPECL** are ECL shifted to positive supplies, used for clock distribution and fiber-optic links.\n\n' +
          'Two more bipolar ideas complete the family tree:\n\n' +
          '* **[[BiCMOS]]** combines CMOS logic inside with bipolar transistors at the outputs, for low idle power plus strong, fast drive. It was used for bus drivers (the 74BCT and 74ABT families) and in fast processors and memories.\n' +
          '* **[[Integrated injection logic|Integrated injection logic (I²L)]]** merges the transistors of a gate into a single tiny structure fed by a current “injector”. It packs very densely and runs on tiny currents, so it was used for logic inside analog bipolar chips and early digital watches — but it is slow and cannot drive outside loads.',
      },
      { type: 'text', md: '## Comparing the families' },
      {
        type: 'table',
        caption: 'Typical delay and power per gate, with worst-case noise margins (driving the same family) and output sink current. TTL power is the average of the HIGH and LOW states; CMOS power is at 1 MHz with a 15 pF load (5 V; LVC at 3.3 V). Noise margins are at full rated output current — with light CMOS loads the outputs reach almost to the rails and the margins grow.',
        head: ['Family', 'Supply', '$t_{pd}$', 'Power', 'Speed–power', '$NM_H$ / $NM_L$', '$I_{OL}$'],
        rows: famRows,
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Choosing a family today',
        md: 'For new work, choose CMOS: **HC** or **AC** for general 5 V logic, **HCT/ACT** where the inputs must accept TTL levels, **LVC** (or single-gate “little logic” parts) for 3.3 V systems and 5 V-to-3.3 V bridges. Bipolar TTL survives in repairs of old equipment, and ECL’s descendants in multi-gigahertz clock and data links. The numbers in this lesson still matter whenever old and new parts meet on one board.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'An old board uses 74LS chips. You must replace one 74LS04 with a CMOS part that reads the 74LS outputs correctly and drives the remaining 74LS inputs. Which family?',
          choices: ['74HC04', '74HCT04', '4069UB (4000-series)', '74LVC04 at 3.3 V'],
          answer: 1,
          explain: 'A 74LS HIGH is only guaranteed to reach 2.7 V, below the 3.15 V a 74HC input needs, so **74HCT**, whose thresholds match TTL (0.8 V / 2.0 V), is the safe choice. Its outputs sink 4 mA — enough for ten 74LS inputs. The 4000-series is far slower and has CMOS thresholds; the LVC part would need its own 3.3 V supply.',
        },
      },
      {
        type: 'reveal',
        title: 'Dig deeper: where the 1.6 mA comes from',
        md:
          'With an input at 0.4 V (the worst LOW a TTL output may deliver), Q1’s base is one junction drop higher, about 1.1 V. The current through $R_1$ is then $(5.25 - 1.1)\\text{ V} / 4\\text{ kΩ} \\approx 1.04\\text{ mA}$ at the highest supply. The datasheet’s 1.6 mA adds margin for the resistor’s tolerance (it may be as low as about 2.8 kΩ in the worst case), the supply range and temperature. The 74LS input uses a much larger resistor, which is why its $I_{IL}$ is only 0.4 mA — and why it is easier to drive.',
      },
      {
        type: 'keypoints',
        items: [
          'RTL → DTL → TTL: each step fixed the previous family’s weakness; TTL’s multi-emitter input and totem-pole output made it fast and robust.',
          'A LOW TTL input pushes current (1.6 mA for standard, 0.4 mA for LS) **out** into the driver, which must sink it; an open TTL input acts HIGH but floats at a bad level and picks up noise.',
          'Noise margins: $NM_H = V_{OH(min)} - V_{IH(min)}$ and $NM_L = V_{IL(max)} - V_{OL(max)}$; fan-out is the smaller of $I_{OH}/I_{IH}$ and $I_{OL}/I_{IL}$, in whole inputs.',
          'One unit load is a standard 74 input (40 µA HIGH, 1.6 mA LOW); add unit loads to check outputs driving several families.',
          'Schottky clamps stop saturation: S, LS, ALS, AS and F trade speed and power; the speed–power product $t_{pd} \\cdot P_D$ ranks them.',
          'CMOS replaced TTL: HC/AC (CMOS levels), HCT/ACT (TTL thresholds), LVC (3.3 V, 5 V-tolerant).',
          'ECL never saturates: fastest bipolar logic, constant current, small swing on a negative supply, high power. BiCMOS adds bipolar output drivers to CMOS; I²L is dense, low-power and slow.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Input A of a 7400 NAND gate is left unconnected and input B is held at +5 V. What does the output do?',
        choices: ['It goes LOW, because the open input acts as a HIGH', 'It goes HIGH, because the open input acts as a LOW', 'It oscillates', 'It floats at about 1.5 V'],
        answer: 0,
        explain: 'No current can leave Q1 through an open emitter, so $R_1$’s current turns on Q2 and Q4 exactly as for a HIGH input: the output goes LOW. Relying on this is bad practice — the open pin floats at a bad level and picks up noise.',
      },
      {
        type: 'tf',
        q: 'When a standard TTL input is held LOW, current flows out of the input pin and into the output that drives it.',
        answer: true,
        explain: 'True. $R_1$’s current flows through Q1’s base–emitter junction and out of the pin; the driving output must sink it (up to 1.6 mA per standard input).',
      },
      {
        type: 'numeric',
        q: 'A 74ALS output guarantees $V_{OH(min)}$ = 2.5 V and $V_{OL(max)}$ = 0.5 V. It drives a 74HCT input ($V_{IH(min)}$ = 2.0 V, $V_{IL(max)}$ = 0.8 V). What is the LOW-state noise margin?',
        answer: 0.3,
        unit: 'V',
        tolerance: 0.01,
        calc: '0.8-0.5',
        explain: '$NM_L = V_{IL(max)} - V_{OL(max)} = 0.8 - 0.5 = 0.3\\text{ V}$. (The HIGH margin is $2.5 - 2.0 = 0.5\\text{ V}$.)',
      },
      {
        type: 'numeric',
        q: 'A 74LS output ($I_{OH}$ = 0.4 mA, $I_{OL}$ = 8 mA) drives 74ALS inputs ($I_{IH}$ = 20 µA, $I_{IL}$ = 0.1 mA). What is its DC fan-out?',
        answer: 20,
        tolerance: 0,
        calc: [{ expr: '8/0.1', label: 'LOW state' }, { expr: '0.4e-3/20e-6', label: 'HIGH state', round: 'down' }],
        explain: 'LOW: 8 / 0.1 = 80. HIGH: 0.4 mA / 20 µA = 20. The HIGH state limits it: **20** inputs.',
      },
      {
        type: 'multi',
        q: 'Which statements about ECL are true? (Select all that apply.)',
        choices: [
          'Its transistors never saturate, which is why it is fast',
          'It draws an almost constant supply current',
          'Its logic swing is about 5 V, giving large noise margins',
          'A gate provides both OR and NOR outputs',
          'It uses less power per gate than 74LS',
        ],
        answer: [0, 1, 3],
        explain: 'ECL steers a constant current through a differential pair that never saturates, and its emitter followers deliver OR and NOR. Its swing is only about 0.8 V (noise margins near 0.15 V), and at 25 mW or more per gate it uses far more power than 74LS (2 mW).',
      },
      {
        type: 'order',
        q: 'Put these TTL subfamilies in order of speed–power product, best (smallest) first. Use: 74 — 10 ns, 10 mW; 74S — 3 ns, 19 mW; 74LS — 9.5 ns, 2 mW; 74ALS — 4 ns, 1.2 mW; 74F — 3.5 ns, 4 mW.',
        items: ['74ALS (4.8 pJ)', '74F (14 pJ)', '74LS (19 pJ)', '74S (57 pJ)', '74 standard (100 pJ)'],
        explain: 'Multiply delay by power: ALS 4.8 pJ, F 14 pJ, LS 19 pJ, S 57 pJ, standard 100 pJ.',
      },
      {
        type: 'match',
        q: 'Match each family with its description.',
        pairs: [
          ['74HCT', 'CMOS with TTL input thresholds'],
          ['74LVC', '3.3 V CMOS with 5 V-tolerant inputs'],
          ['74LS', 'Low-power Schottky TTL'],
          ['I²L', 'Dense, low-power, slow bipolar logic fed by an injector'],
        ],
        explain: 'HCT keeps CMOS outputs but reads TTL levels; LVC bridges 3.3 V and 5 V; LS was the classic low-power Schottky TTL; I²L merges the transistors of a gate into one compact structure.',
      },
      {
        type: 'mcq',
        q: 'Why does a TTL totem-pole output need a decoupling capacitor near the chip?',
        choices: [
          'Q3 and Q4 conduct together for a few nanoseconds at every output change, drawing a current spike from the supply',
          'The capacitor sets the gate’s propagation delay',
          'It stops the inputs from floating',
          'TTL outputs oscillate without it',
        ],
        answer: 0,
        explain: 'During each transition both totem-pole transistors are briefly on and a spike of tens of milliamps flows from $V_{CC}$ to ground (limited by $R_3$). A capacitor next to the supply pins delivers it locally, so the spike does not travel along the supply wiring and disturb other chips.',
      },
      { type: 'gen', exercise: 'mixed-load-budget' },
      { type: 'gen', exercise: 'ttl-power-spp' },
    ],
  });
})();
