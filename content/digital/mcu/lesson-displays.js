/* Digital → Combinational building blocks — lesson: LED, seven-segment and LCD displays */
(function () {
  'use strict';
  const R = String.raw;
  const MK = EL.mcuKit;
  const F = MK.fig;

  /* An LED and its series resistor on 5 V, for a red and a blue LED at 10 mA. */
  function ledResFig() {
    const vs = 5, i = 0.01;
    const b = F(740, 270, 'Two LEDs on a 5 volt supply, each with a series resistor chosen for 10 milliamps. A red LED drops 2.0 volts, so the resistor must drop the other 3.0 volts: 300 ohms. A blue LED drops 3.2 volts and leaves only 1.8 volts for the resistor: 180 ohms. A bar beside each circuit shows how the 5 volts divide between the resistor and the LED.');
    const C = b.C;
    const half = (x0, name, vf, col) => {
      const vr = vs - vf, r = Math.round(vr / i);
      b.panel(x0, 10, 355, 250, name + ' LED: forward voltage ' + vf.toFixed(1) + ' V');
      const x = x0 + 70, yt = 68, yb = 214;
      const ym = yt + ((yb - yt) * vr) / vs; // the bar and the circuit share one voltage scale
      b.rail(x, yt, '+5 V');
      b.res(x, yt, x, ym, { len: Math.min(44, ym - yt - 8) });
      b.led(x, ym, x, yb, { on: true, c: col, side: -1 });
      b.gnd(x, yb);
      b.flow(x, ym + 8, 0, 1);
      b.text(x - 16, ym + 12, '10 mA', { a: 'r', sz: 12.5, c: C.analog });
      const xb = x0 + 150;
      b.rect(xb, yt, 30, ym - yt, { fill: C.analog, fop: 0.22, c: C.analog, w: 1.8 });
      b.rect(xb, ym, 30, yb - ym, { fill: col, fop: 0.22, c: col, w: 1.8 });
      b.text(xb + 42, (yt + ym) / 2 - 3, vr.toFixed(1) + ' V across the resistor', { a: 'l', sz: 12.5, c: C.analog });
      b.text(xb + 42, (yt + ym) / 2 + 14, 'R = ' + vr.toFixed(1) + ' V / 10 mA = ' + r + ' Ω', { a: 'l', sz: 12, b: 0, c: C.muted });
      b.text(xb + 42, (ym + yb) / 2 + 5, vf.toFixed(1) + ' V across the LED', { a: 'l', sz: 12.5, c: col });
    };
    half(10, 'Red', 2.0, C.bad);
    half(375, 'Blue', 3.2, C.accent);
    return b.svg();
  }

  /* A seven-segment digit with its segment names, and the two ways the LEDs are joined. */
  function segFig() {
    const b = F(740, 286, 'Left: a seven-segment digit with its segments named a at the top, then b, c, d, e and f clockwise, g in the middle and dp the decimal point. Middle: in a common-cathode display all the LED cathodes join at one pin, which goes to ground, and each segment pin drives an anode through its own resistor, so a high level lights the segment. Right: in a common-anode display all the anodes join at one pin, which goes to the supply, and a low level on a segment pin lights the segment.');
    const C = b.C;
    b.panel(10, 10, 176, 266, 'Segment names');
    b.rect(38, 48, 120, 190, { fill: C.panel, c: C.line, w: 1.4, r: 8 });
    b.seg7(62, 72, 'abcdefg', { w: 60, h: 130, t: 14, dp: 1, labels: 1 });
    b.text(140, 226, 'dp', { sz: 12, c: C.muted });
    b.text(98, 262, 'all lit: the digit 8.', { sz: 12, b: 0, c: C.muted });
    const names = ['a', 'b', 'g'];
    // common cathode
    let px = 196;
    b.panel(px, 10, 264, 266, 'Common cathode');
    names.forEach((n, i) => {
      const x = px + 40 + i * 58;
      b.text(x, 58, n, { sz: 13, b: 2, mono: 1, c: C.digital });
      b.term(x, 70);
      b.res(x, 75, x, 126, { len: 36 });
      b.led(x, 126, x, 188, { on: true, side: -1, s: 9 });
      b.dot(x, 188);
    });
    b.text(px + 204, 132, '…', { sz: 18 });
    b.wire([[px + 40, 188], [px + 236, 188]]);
    b.gnd(px + 236, 188);
    b.text(px + 214, 180, 'COM', { sz: 12, mono: 1, c: C.muted });
    b.text(px + 14, 244, 'A segment lights when its pin is HIGH:', { a: 'l', sz: 12, c: C.digital });
    b.text(px + 14, 261, 'the pin sources the current.', { a: 'l', sz: 12, b: 0, c: C.muted });
    // common anode
    px = 470;
    b.panel(px, 10, 260, 266, 'Common anode');
    b.line(px + 24, 66, px + 236, 66, { c: C.pos, w: 2.6 });
    b.text(px + 236, 58, '+5 V', { a: 'r', sz: 12.5, c: C.pos });
    b.text(px + 180, 58, 'COM', { a: 'r', sz: 12, mono: 1, c: C.muted });
    names.forEach((n, i) => {
      const x = px + 40 + i * 58;
      b.dot(x, 66);
      b.led(x, 66, x, 128, { on: true, side: -1, s: 9 });
      b.res(x, 128, x, 180, { len: 36 });
      b.term(x, 185);
      b.text(x, 208, n, { sz: 13, b: 2, mono: 1, c: C.analog });
    });
    b.text(px + 204, 132, '…', { sz: 18 });
    b.text(px + 14, 244, 'A segment lights when its pin is LOW:', { a: 'l', sz: 12, c: C.analog });
    b.text(px + 14, 261, 'the pin sinks the current.', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* The ten digits and the segments each one lights; 6 and 9 as the classic decoders draw them. */
  function digitsFig() {
    const b = F(740, 196, 'The digits 0 to 9 on a seven-segment display with the segments each one lights: 0 a b c d e f, 1 b c, 2 a b d e g, 3 a b c d g, 4 b c f g, 5 a c d f g, 6 a c d e f g, 7 a b c, 8 all seven, 9 a b c d f g. On the right, the 6 and the 9 as the classic decoder chips draw them, without their tails: the 6 without segment a and the 9 without segment d.');
    const C = b.C;
    const glyph = (x, segs, col) => {
      b.seg7(x - 15, 56, segs, { w: 30, h: 58, t: 7 });
      b.text(x, 146, segs, { sz: 11.5, mono: 1, b: 0, c: col || C.muted });
    };
    b.text(22, 30, 'From a lookup table in the program (6 and 9 with their tails)', { a: 'l', sz: 13 });
    for (let d = 0; d < 10; d++) glyph(46 + d * 60, MK.SEG7[d]);
    b.line(620, 20, 620, 176, { c: C.line, w: 1.4 });
    b.text(634, 30, '7447, 4511', { a: 'l', sz: 13 });
    glyph(654, 'cdefg', C.warn);
    glyph(710, 'abcfg', C.warn);
    b.text(682, 172, 'no tails', { sz: 12, c: C.warn });
    b.text(22, 172, 'segments that are lit', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* The two decoder/driver styles wired to their displays, showing the digit 5. */
  function decoderFig() {
    const b = F(740, 280, 'Two decoder and driver chips showing the digit 5 from the BCD input 0101. Left: a 7447 with a common-anode display. The common pin goes to +5 volts, and the seven open-collector outputs go low to light segments, sinking current through seven resistors. Right: a 4511 with a common-cathode display. The common pin goes to ground, and the seven outputs go high to light segments, sourcing current through seven resistors.');
    const C = b.C;
    const half = (x0, chip, ca) => {
      b.panel(x0, 10, 355, 260, chip + (ca ? ': sinks current, common anode' : ': sources current, common cathode'));
      b.block(x0 + 84, 80, 84, 112, chip, 'decoder', { c: C.digital, mono: 1, sz: 14 });
      [['D', 0], ['C', 1], ['B', 0], ['A', 1]].forEach(([n, v], k) => {
        const y = 98 + k * 25;
        b.line(x0 + 60, y, x0 + 84, y);
        b.text(x0 + 54, y + 4.5, n + ' = ' + v, { a: 'r', sz: 12.5, mono: 1, c: v ? C.accent : C.ink });
      });
      b.text(x0 + 38, 74, 'BCD 5', { sz: 12, c: C.muted });
      const y = 136, xr = x0 + 258;
      b.line(x0 + 168, y, x0 + 184, y, { c: ca ? C.analog : C.digital, w: 2.2 });
      b.res(x0 + 184, y, x0 + 244, y, { len: 40, c: ca ? C.analog : C.digital });
      b.line(x0 + 244, y, xr, y, { c: ca ? C.analog : C.digital, w: 2.2 });
      b.text(x0 + 213, y - 16, 'a–g', { sz: 12.5, mono: 1, c: ca ? C.analog : C.digital });
      b.text(x0 + 213, y + 26, '7 lines,', { sz: 11.5, b: 0, c: C.muted });
      b.text(x0 + 213, y + 41, '7 resistors', { sz: 11.5, b: 0, c: C.muted });
      b.rect(xr, 84, 76, 104, { fill: C.panel, c: C.line, w: 1.4, r: 6 });
      b.seg7(xr + 21, 103, MK.SEG7[5], { w: 34, h: 66, t: 8 });
      if (ca) {
        b.rail(xr + 38, 62, '+5 V', { w: 14 });
        b.line(xr + 38, 62, xr + 38, 84);
        b.text(xr + 48, 78, 'COM', { a: 'l', sz: 11.5, mono: 1, b: 0, c: C.muted });
      } else {
        b.line(xr + 38, 188, xr + 38, 200);
        b.gnd(xr + 38, 200);
        b.text(xr + 54, 206, 'COM', { a: 'l', sz: 11.5, mono: 1, b: 0, c: C.muted });
      }
      b.text(x0 + 16, 238, ca ? 'An output goes LOW to light its segment:' : 'An output goes HIGH to light its segment:', { a: 'l', sz: 12, c: ca ? C.analog : C.digital });
      b.text(x0 + 16, 255, ca ? 'current flows from +5 V into the chip.' : 'current flows out of the chip to ground.', { a: 'l', sz: 12, b: 0, c: C.muted });
    };
    half(10, '7447', true);
    half(375, '4511', false);
    return b.svg();
  }

  /* The four-digit clock display of the example: the wiring, and the current in one segment. */
  function muxFig() {
    const n = 4, f = 100, iAvg = 5; // digits, refresh rate in Hz, average segment current in mA
    const tDigit = 1000 / (n * f), iPeak = n * iAvg, on = 1;
    const shown = ['2', '0', '4', '8'];
    const b = F(740, 470, 'The four-digit multiplexed display of the example. Eight segment lines from the microcontroller, each with a 150 ohm resistor, run to all four common-cathode digits in parallel. Each digit has its own NPN transistor between its common cathode and ground, switched from a digit pin through a base resistor; here only the transistor of digit 1 is on, so only that digit lights. Below, the current in one segment of digit 1: pulses of 20 milliamps that last 2.5 milliseconds and repeat every 10 milliseconds, averaging 5 milliamps.');
    const C = b.C;
    b.rect(16, 36, 92, 314, { fill: C.panel, c: C.digital, w: 1.8, r: 6 });
    b.text(62, 60, 'MCU', { sz: 13, b: 2, c: C.digital });
    // segment lines
    const ySeg = 84, yTop = 116, yBot = 216, yQ = 256, yG = 298, yD = 334;
    b.text(100, ySeg - 9, 'a–g, dp', { a: 'r', sz: 11.5, mono: 1, b: 0 });
    b.line(108, ySeg, 124, ySeg, { c: C.accent, w: 4 });
    b.res(124, ySeg, 178, ySeg, { len: 40, c: C.accent });
    b.line(178, ySeg, 692, ySeg, { c: C.accent, w: 4 });
    b.text(151, ySeg - 14, '8 × 150 Ω', { sz: 12, b: 0, c: C.muted });
    b.text(440, ySeg - 12, '8 segment lines, shared by all the digits', { sz: 12.5, c: C.accent });
    b.line(108, yD, 596, yD, { c: C.good, w: 4 });
    b.text(100, yD - 9, 'D0–D3', { a: 'r', sz: 11.5, mono: 1, b: 0 });
    b.line(250, yG, 720, yG, { c: C.wire, w: 2.2 });
    b.gnd(720, yG);
    for (let d = 0; d < n; d++) {
      const x = 222 + d * 126, lit = d === on;
      b.line(x + 38, ySeg, x + 38, yTop, { c: C.accent, w: 4 });
      b.dot(x + 38, ySeg, { c: C.accent, r: 4.5 });
      b.rect(x, yTop, 76, yBot - yTop, { fill: C.panel, c: lit ? C.ink : C.line, w: lit ? 1.8 : 1.4, r: 6 });
      b.seg7(x + 21, yTop + 18, lit ? MK.SEG7[shown[d]] : '', { w: 34, h: 64, t: 8 });
      // digit transistor: collector to the common cathode, emitter to ground
      const q = b.bjt(x + 38 - 9.9, yQ, { s: 22, lead: 8, c: lit ? C.ink : C.muted });
      b.line(x + 38, yBot, x + 38, q.c[1]);
      b.line(q.e[0], q.e[1], q.e[0], yG);
      b.dot(q.e[0], yG, { r: 3.2 });
      b.res(x - 30, yQ, q.b[0], yQ, { len: 26 });
      b.line(x - 30, yQ, x - 30, yD, { c: lit ? C.good : C.muted, w: 2.2 });
      b.dot(x - 30, yD, { c: C.good, r: 4 });
      b.text(x - 23, yG + 17, 'D' + d + (lit ? ' = 1' : ' = 0'), { a: 'l', sz: 11.5, mono: 1, b: lit ? 1 : 0, c: lit ? C.good : C.muted });
      b.text(x + 84, yTop + 14, 'digit ' + d, { a: 'l', sz: 11.5, b: lit ? 1 : 0, c: lit ? C.ink : C.muted });
      if (lit) b.text(x + 84, yTop + 30, 'on', { a: 'l', sz: 11.5, c: C.good });
    }
    b.text(606, yD + 4, '4 digit lines', { a: 'l', sz: 12.5, c: C.good });
    // current in one segment
    const X = (t) => 150 + t * 21.6;
    const y0 = 440, yP = 384, Y = (i) => y0 - (i / iPeak) * (y0 - yP);
    b.text(16, 414, 'Current in one', { a: 'l', sz: 12.5 });
    b.text(16, 430, 'segment of digit ' + on, { a: 'l', sz: 12.5 });
    b.line(X(0), y0, X(25), y0, { c: C.muted, w: 1.5 });
    const pts = [[0, 0]];
    for (let t0 = on * tDigit; t0 < 25; t0 += n * tDigit) pts.push([t0, 1], [t0 + tDigit, 0]);
    b.steps(X, y0, yP, pts, 25, { c: C.analog, w: 2.4 });
    b.line(X(0), Y(iAvg), X(25), Y(iAvg), { c: C.ink, w: 1.5, dash: '5 4' });
    b.text(X(0) - 8, yP + 4, iPeak + ' mA', { a: 'r', sz: 11.5, mono: 1, b: 0, c: C.analog });
    b.text(X(0) - 8, y0 + 4, '0', { a: 'r', sz: 11.5, mono: 1, b: 0, c: C.muted });
    b.text(X(8.4), Y(iAvg) - 7, 'average ' + iAvg + ' mA', { sz: 12, c: C.ink });
    b.dim(X(on * tDigit), X((on + 1) * tDigit), yP - 12, tDigit + ' ms', { c: C.analog, b: 1 });
    b.dim(X((on + 1) * tDigit), X((on + 1 + n) * tDigit), yP + 20, 'refresh: ' + n * tDigit + ' ms', { c: C.muted });
    for (let t = 0; t <= 25; t += 5) {
      b.line(X(t), y0, X(t), y0 + 5, { c: C.muted, w: 1.5 });
      b.text(X(t), y0 + 20, t === 25 ? t + ' ms' : String(t), { sz: 11.5, mono: 1, b: 0, c: C.muted });
    }
    return b.svg();
  }

  /* An LED matrix scanned by rows, and three Charlieplexed pins. */
  function matrixFig() {
    const b = F(740, 336, 'Left: a 4 by 4 LED matrix. Each LED sits at the crossing of a row wire and a column wire, anode to the row and cathode to the column. Row 2 is driven high and columns 1 and 3 are driven low, so the two LEDs at those crossings light; the other rows are off. Right: Charlieplexing with three pins A, B and C, each with a resistor. Two LEDs, one facing each way, sit between every pair of pins, six in all. Pin A is high, pin B is low and pin C is an input, so only the LED from A to B lights.');
    const C = b.C;
    // matrix
    b.panel(10, 10, 355, 316, 'LED matrix: one row at a time');
    const rows = [0, 1, 0, 0], cols = [0, 1, 0, 1]; // row 2 driven high; columns 1 and 3 low
    const XR = (j) => 118 + j * 58, YR = (i) => 70 + i * 48;
    rows.forEach((r, i) => {
      b.line(62, YR(i), XR(3) + 14, YR(i), { c: r ? C.accent : C.wire, w: r ? 2.8 : 2 });
      b.text(54, YR(i) + 4.5, 'R' + (i + 1), { a: 'r', sz: 12.5, mono: 1, c: r ? C.accent : C.muted });
    });
    b.text(26, YR(1) - 14, 'high', { a: 'l', sz: 11.5, c: C.accent });
    cols.forEach((v, j) => {
      b.line(XR(j), 52, XR(j), YR(3) + 42, { c: v ? C.wire : C.analog, w: v ? 2 : 2.8 });
      b.text(XR(j), YR(3) + 59, 'C' + (j + 1), { sz: 12.5, mono: 1, c: v ? C.muted : C.analog });
      b.text(XR(j), YR(3) + 74, v ? 'high' : 'low', { sz: 11.5, b: v ? 0 : 1, c: v ? C.muted : C.analog });
    });
    rows.forEach((r, i) => cols.forEach((v, j) => {
      const lit = r && !v;
      b.led(XR(j) - 30, YR(i), XR(j), YR(i) + 30, { on: lit, rays: false, s: 7, off: C.muted });
      b.dot(XR(j) - 30, YR(i), { r: 3 });
      b.dot(XR(j), YR(i) + 30, { r: 3 });
    }));
    b.text(26, 312, '16 LEDs on 8 pins: row 2 is being shown', { a: 'l', sz: 12, b: 0, c: C.muted });
    // Charlieplexing
    const x0 = 375;
    b.panel(x0, 10, 355, 316, 'Charlieplexing: 3 pins, 6 LEDs');
    const yA = 84, yB = 164, yC = 244;
    [['A', 'high', yA, C.accent, x0 + 318], ['B', 'low', yB, C.analog, x0 + 216], ['C', 'input (off)', yC, C.muted, x0 + 318]].forEach(([n, st, y, col, xe]) => {
      b.term(x0 + 30, y);
      b.text(x0 + 22, y - 12, n + ': ' + st, { a: 'l', sz: 12, c: col });
      b.res(x0 + 35, y, x0 + 110, y, { len: 40 });
      b.line(x0 + 110, y, xe, y, { c: col === C.muted ? C.wire : col, w: col === C.muted ? 2 : 2.8 });
    });
    const led = (x, ya, yb, lit) => {
      b.led(x, ya, x, yb, { on: lit, rays: false, s: 8, off: C.muted });
      b.dot(x, ya, { r: 3 });
      b.dot(x, yb, { r: 3 });
    };
    led(x0 + 144, yA, yB, true);
    led(x0 + 196, yB, yA, false);
    led(x0 + 144, yB, yC, false);
    led(x0 + 196, yC, yB, false);
    led(x0 + 258, yA, yC, false);
    led(x0 + 310, yC, yA, false);
    b.text(x0 + 154, yA + 30, 'lit', { a: 'l', sz: 12, c: C.bad });
    b.text(x0 + 16, 290, 'One pin high, one low, the rest inputs:', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(x0 + 16, 307, 'one LED lights. n pins drive n × (n − 1) LEDs.', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* AC drive of an LCD segment with an XOR gate. */
  function lcdDriveFig() {
    const b = F(740, 316, 'Waveforms of an LCD driven with alternating current. The backplane BP is a square wave. An off segment gets the same square wave, so the voltage across it is always zero. An on segment gets the inverted square wave, produced by an XOR gate of the backplane with the segment data, so the voltage across it swings between plus and minus the supply and averages zero.');
    const C = b.C;
    const x0 = 214, per = 124, n = 4;
    const sq = (y, inv, col) => {
      const v = [];
      for (let i = 0; i < 2 * n; i++) v.push((i % 2 === 0) !== inv ? 1 : 0);
      b.wave(x0, per / 2, y + 13, y - 13, v, { c: col, w: 2.2 });
    };
    const lab = (y, a, sub, col) => {
      b.text(14, y + 1, a, { a: 'l', sz: 12.5, c: col || C.ink });
      b.text(14, y + 17, sub, { a: 'l', sz: 11.5, b: 0, c: C.muted });
    };
    for (let i = 0; i <= 2 * n; i++) b.line(x0 + (i * per) / 2, 22, x0 + (i * per) / 2, 290, { c: C.grid, w: 1 });
    lab(44, 'BP', 'the backplane');
    sq(44, false, C.ink);
    lab(98, 'SEG, segment off', 'on = 0: the same as BP', C.muted);
    sq(98, false, C.muted);
    lab(150, 'across an off segment', 'SEG − BP = 0 V, always', C.muted);
    b.line(x0, 150, x0 + n * per, 150, { c: C.muted, w: 2.2 });
    lab(204, 'SEG, segment on', 'on = 1: BP inverted', C.digital);
    sq(204, true, C.digital);
    lab(262, 'across an on segment', 'SEG − BP: +V, −V, +V …', C.bad);
    b.line(x0, 262, x0 + n * per, 262, { c: C.muted, w: 1.2, dash: '4 4' });
    const v = [];
    for (let i = 0; i < 2 * n; i++) v.push(i % 2);
    b.wave(x0, per / 2, 262 + 20, 262 - 20, v, { c: C.bad, w: 2.2 });
    b.text(x0 - 8, 262 - 16, '+V', { a: 'r', sz: 11.5, mono: 1, b: 0, c: C.muted });
    b.text(x0 - 8, 262 + 24, '−V', { a: 'r', sz: 11.5, mono: 1, b: 0, c: C.muted });
    b.text(x0 + n * per, 308, 'SEG = BP XOR on. The average is 0 V either way: no DC across the liquid crystal.', { a: 'r', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* Writing "Hi" on the second line of a 16 × 2 module in 4-bit mode: the display and the signals. */
  function lcdBusFig() {
    const bytes = [[0xc0, 0, 'command C0h: cursor to 40h'], [0x48, 1, 'character 48h: H'], [0x69, 1, 'character 69h: i']];
    const b = F(740, 356, 'Top: a 16 by 2 character display showing the letters H and i at the start of its second line. The first line has the display addresses 00 to 0F hexadecimal and the second line 40 to 4F. Bottom: the signals that put them there in 4-bit mode. Six half-bytes travel on D7 to D4, each taken by the module on the falling edge of a pulse on E. With RS low the first two, 1100 and 0000, form the command C0, which moves the cursor to address 40. With RS high the next four, 0100 1000 and 0110 1001, form the characters 48 and 69 hexadecimal, H and i.');
    const C = b.C;
    // the display
    const cx = 190, cw = 24, ch = 30;
    b.rect(cx - 12, 14, 16 * cw + 24, 2 * ch + 22, { fill: C.panel, c: C.ink, w: 1.8, r: 8 });
    for (let r = 0; r < 2; r++) {
      for (let k = 0; k < 16; k++) b.rect(cx + k * cw + 1, 24 + r * (ch + 3), cw - 2, ch, { fill: C.page, c: C.line, w: 1, r: 2 });
      b.text(cx - 22, 45 + r * (ch + 3), r ? '40h' : '00h', { a: 'r', sz: 12, mono: 1, c: r ? C.accent : C.muted, b: r ? 1 : 0 });
      b.text(cx + 16 * cw + 22, 45 + r * (ch + 3), r ? '4Fh' : '0Fh', { a: 'l', sz: 12, mono: 1, b: 0, c: C.muted });
    }
    b.text(cx + cw / 2, 24 + ch + 3 + 22, 'H', { sz: 18, mono: 1, b: 2 });
    b.text(cx + cw * 1.5, 24 + ch + 3 + 22, 'i', { sz: 18, mono: 1, b: 2 });
    b.line(cx + 2 * cw + 4, 24 + 2 * ch, cx + 3 * cw - 4, 24 + 2 * ch, { c: C.ink, w: 2 });
    b.text(cx - 64, 34, 'address of', { a: 'r', sz: 11.5, b: 0, c: C.muted });
    b.text(cx - 64, 49, 'the first cell', { a: 'r', sz: 11.5, b: 0, c: C.muted });
    // the signals
    const X = (t) => 150 + t * 95;
    const yRS = 148, yE = 200, yD = 252;
    b.text(14, yRS + 4, 'RS', { a: 'l', sz: 12.5, mono: 1 });
    b.text(14, yE + 4, 'E', { a: 'l', sz: 12.5, mono: 1 });
    b.text(14, yD + 4, 'D7–D4', { a: 'l', sz: 12.5, mono: 1, c: C.analog });
    for (let k = 0; k <= 6; k += 2) b.line(X(k), 122, X(k), 300, { c: C.grid, w: 1 });
    b.steps(X, yRS + 12, yRS - 12, [[0, 0], [2, 1]], 6, { c: C.ink, w: 2.2 });
    b.text(X(1), yRS + 1, 'RS = 0: a command', { sz: 11.5, b: 0, c: C.muted });
    b.text(X(4), yRS + 9, 'RS = 1: characters', { sz: 11.5, b: 0, c: C.accent });
    const e = [[0, 0]];
    bytes.forEach(([v, rs, note], i) => {
      [v >> 4, v & 15].forEach((nib, h) => {
        const k = 2 * i + h;
        b.bus(X(k + 0.05), X(k + 0.95), yD, MK.bin(nib, 4) + ' (' + MK.hex(nib, 1) + ')', { c: C.analog, mono: 1, sz: 12 });
        e.push([k + 0.3, 1], [k + 0.62, 0]);
        b.arrow(X(k + 0.62), yE + 20, X(k + 0.62), yD - 15, { c: C.good, w: 1.5, head: 6 });
      });
      b.path('M' + (X(2 * i) + 6) + ',274 V280 H' + (X(2 * i + 2) - 6) + ' V274', { c: rs ? C.accent : C.muted, w: 1.6 });
      b.text(X(2 * i + 1), 298, note, { sz: 12, c: rs ? C.accent : C.ink });
    });
    b.steps(X, yE + 12, yE - 12, e, 6, { c: C.ink, w: 2.2 });
    b.text(X(6), 336, 'Each half-byte is taken on the falling edge of E; the high half goes first.', { a: 'r', sz: 12, b: 0, c: C.good });
    return b.svg();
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
        type: 'figure',
        svg: ledResFig(),
        caption: 'The supply voltage divides between the resistor and the LED. The LED takes its forward voltage whatever the current, so the resistor gets the rest and that sets the current: the higher the forward voltage, the smaller the resistor for the same current.',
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
        type: 'figure',
        svg: decoderFig(),
        caption: 'The two styles side by side, both showing a 5. The 7447 pulls its outputs low and suits a display whose common pin is at +5 V; the 4511 drives its outputs high and suits one whose common pin is grounded.',
      },
      {
        type: 'figure',
        svg: digitsFig(),
        caption: 'The segments behind each digit. A program’s lookup table can light segment a for the 6 and segment d for the 9; the classic decoder chips leave those tails off.',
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
        type: 'figure',
        svg: muxFig(),
        caption: 'The display of the example. Every digit sees the same eight segment lines, but only the digit whose transistor is on can light. Each segment therefore gets a 20 mA pulse for a quarter of the time, which the eye reads as a steady 5 mA.',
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
          R`**[[Charlieplexing]]** goes further by using the third state of a microcontroller pin: high, low or input (off). Between every pair of pins sit two LEDs, one facing each way. Drive one pin high, another low and leave the rest as inputs, and exactly one LED lights. (Two other LEDs form a series path through a third pin; they stay dark as long as the supply is below twice the LEDs’ forward voltage.) With $n$ pins there are $n(n-1)$ ordered pairs, so 5 pins drive 20 LEDs — one at a time, so the duty cycle is low and the scanning must be fast. Strips of “smart” LEDs go the other way: each LED contains its own driver chip and they are daisy-chained on a single data wire.`,
      },
      {
        type: 'formula',
        tex: R`\text{LEDs} = n\,(n - 1)`,
        caption: 'Charlieplexing: LEDs that n tri-state pins can address',
        where: [['n', 'number of pins']],
      },
      {
        type: 'figure',
        svg: matrixFig(),
        caption: 'Two ways to share pins. In the matrix an LED lights where a driven row meets a low column, so the picture is built one row at a time. In Charlieplexing the direction of the current picks one LED of a pair, and the pins left as inputs keep the others dark.',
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
        type: 'figure',
        svg: lcdBusFig(),
        caption: 'The steps above as signals. RS says whether the byte is a command or a character, each E pulse hands over one half of it, and the module moves the cursor along by itself after each character.',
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
