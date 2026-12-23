/* Lesson: Sensors, transducers and measurement (Analog → Data conversion & measurement). */
(function () {
  'use strict';
  const EL = window.EL;
  const K = EL.convKit;
  const F = K.fig;
  const MINUS = '−';

  /* The measurement chain: physical quantity, sensor, signal conditioning, converter, display or controller. */
  function chainSvg() {
    const b = F(760, 168, 'Measurement chain. A physical quantity such as temperature, force or light reaches a sensor. The sensor gives a small, awkward signal: microvolts, a fraction of an ohm, nanoamps. Signal conditioning, made of a bridge, an amplifier, a filter and linearization, turns it into volts. An ADC turns the volts into numbers for a display or a controller');
    const C = b.C;
    const y = 30, h = 60;
    b.text(52, y + 26, 'temperature,', { sz: 12.5, c: C.muted });
    b.text(52, y + 42, 'force, light…', { sz: 12.5, c: C.muted });
    b.arrow(100, y + h / 2, 128, y + h / 2, { c: C.muted });
    b.block(130, y, 104, h, 'sensor', null, { c: C.analog });
    b.arrow(234, y + h / 2, 290, y + h / 2, { c: C.analog });
    b.block(292, y, 150, h, 'signal conditioning', 'bridge, amplifier, filter', { c: C.analog });
    b.arrow(442, y + h / 2, 498, y + h / 2, { c: C.analog });
    b.block(500, y, 84, h, 'ADC', null, { c: C.accent });
    b.arrow(584, y + h / 2, 628, y + h / 2, { c: C.accent, w: 3.4, head: 10 });
    b.block(630, y, 120, h, 'display or\ncontroller', null, { c: C.accent });
    b.text(262, 116, 'small and awkward:', { sz: 12.5, b: 1, c: C.analog });
    b.text(262, 133, 'microvolts, a fraction', { sz: 12.5, c: C.muted });
    b.text(262, 149, 'of an ohm, nanoamps', { sz: 12.5, c: C.muted });
    b.line(262, y + h / 2 + 6, 262, 102, { c: C.muted, w: 1.2, dash: '3 3' });
    b.text(470, 116, 'volts that fill the', { sz: 12.5, b: 1, c: C.analog });
    b.text(470, 133, 'converter’s range', { sz: 12.5, b: 1, c: C.analog });
    b.line(470, y + h / 2 + 6, 470, 102, { c: C.muted, w: 1.2, dash: '3 3' });
    b.text(606, 116, 'numbers', { sz: 12.5, b: 1, c: C.accent });
    b.line(606, y + h / 2 + 8, 606, 102, { c: C.muted, w: 1.2, dash: '3 3' });
    return b.svg();
  }

  /* The thermocouple of the example: oven, two metals, terminal block with its sensor, copper leads and the meter. */
  function tcSvg(solved) {
    const b = F(760, solved ? 318 : 226, solved
      ? 'The thermocouple circuit of the example with its voltages. The hot junction at 300 degrees makes 12.21 millivolts and the cold junction at the 25 degree terminals takes away 1.00 millivolt, so the meter measures 11.21 millivolts. Adding the 1.00 millivolt of the cold junction back gives 12.21 millivolts, which the table reads as 300 degrees. Without that correction 11.21 millivolts reads as about 276 degrees'
      : 'A type K thermocouple circuit. The hot junction of the two thermocouple metals sits in an oven at 300 degrees Celsius. The two wires run to a terminal block at 25 degrees Celsius, where they join copper leads that go to the meter; this is the cold junction. A second sensor on the terminal block measures its temperature for the cold-junction compensation');
    const C = b.C;
    const yA = 76, yB = 124, yM = 100;
    b.rect(20, 36, 150, 128, { c: C.bad, w: 1.6, fill: C.bad, fop: 0.1, r: 10 });
    b.text(95, 58, 'oven: 300 °C', { sz: 13.5, b: 1, c: C.bad });
    b.wire([[120, yM], [200, yA], [470, yA]], { c: C.analog, w: 3 });
    b.wire([[120, yM], [200, yB], [470, yB]], { c: C.field, w: 3 });
    b.dot(120, yM, { r: 6, c: C.bad });
    b.text(96, 148, 'hot junction', { sz: 12.5, c: C.muted });
    b.text(320, yA - 10, 'chromel wire (+)', { sz: 12.5, b: 1, c: C.analog });
    b.text(320, yB + 20, 'alumel wire (' + MINUS + ')', { sz: 12.5, b: 1, c: C.field });
    b.rect(470, 50, 44, 100, { c: C.accent, w: 2, fill: C.accent, fop: 0.12, r: 6 });
    b.text(492, 36, 'terminals: 25 °C', { sz: 13.5, b: 1, c: C.accent });
    b.text(492, 170, 'cold junction', { sz: 12.5, c: C.muted });
    b.text(492, 186, '+ its own sensor', { sz: 12.5, c: C.muted });
    b.dot(492, yA, { r: 4.5, c: C.accent });
    b.dot(492, yB, { r: 4.5, c: C.accent });
    b.wire([[514, yA], [600, yA]], { c: 'var(--c-copper)', w: 3 });
    b.wire([[514, yB], [600, yB]], { c: 'var(--c-copper)', w: 3 });
    b.text(557, yA - 10, 'copper', { sz: 12.5, c: C.muted });
    b.rect(600, 58, 140, 84, { c: C.ink, fill: C.panel, r: 8 });
    b.text(670, 82, 'meter', { sz: 12.5, c: C.muted });
    b.text(670, 110, solved ? '11.21 mV' : '? mV', { sz: 17, b: 1, mono: 1, c: solved ? C.analog : C.ink });
    if (!solved) {
      b.text(670, 132, 'reads ? °C', { sz: 12.5, c: C.muted });
      b.text(320, 208, 'type K tables (reference at 0 °C): 12.21 mV at 300 °C, 1.00 mV at 25 °C', { sz: 12.5, c: C.muted });
      return b.svg();
    }
    b.text(670, 132, 'hot ' + MINUS + ' cold', { sz: 12.5, c: C.muted });
    // the EMFs as bars on one scale
    const x0 = 150, k = 30, y1 = 222, y2 = 256, y3 = 290, bh = 20;
    const bar = (x, yy, mv, col, label, q) => {
      b.rect(x, yy - bh / 2, mv * k, bh, { c: col, w: 1.6, fill: col, fop: (q && q.fop) || 0.3, r: 3 });
      if (label) b.text(x + mv * k + 8, yy + 4.5, label, { a: 'l', sz: 12.5, b: 1, c: col });
    };
    b.text(x0 - 10, y1 + 4.5, 'hot junction', { a: 'r', sz: 12.5, c: C.muted });
    bar(x0, y1, 12.21, C.bad, '12.21 mV: the table says 300 °C');
    b.text(x0 - 10, y2 + 4.5, 'at the meter', { a: 'r', sz: 12.5, c: C.muted });
    bar(x0, y2, 11.21, C.analog, null);
    b.rect(x0 + 11.21 * k, y2 - bh / 2, 1 * k, bh, { c: C.accent, w: 1.6, dash: '4 3', r: 3 });
    b.text(x0 + 12.21 * k + 8, y2 + 4.5, '11.21 mV: alone it reads 276 °C', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(x0 - 10, y3 + 4.5, 'with CJC', { a: 'r', sz: 12.5, c: C.muted });
    bar(x0, y3, 11.21, C.analog, null);
    bar(x0 + 11.21 * k, y3, 1, C.accent, null, { fop: 0.45 });
    b.text(x0 + 12.21 * k + 8, y3 + 4.5, '11.21 + 1.00 = 12.21 mV: 300 °C', { a: 'l', sz: 12.5, b: 1, c: C.accent });
    return b.svg();
  }

  /* An RTD measured with two wires and with four wires. */
  function rtdWiresSvg() {
    const b = F(760, 262, 'A Pt100 resistance thermometer at 0 degrees Celsius, 100 ohms, measured two ways. With two wires, the meter is in series with both lead wires, each 0.5 ohms, so it reads 101 ohms, an error of about 2.6 degrees. With four wires, a 1 milliampere current source feeds the sensor through one pair of leads and a voltmeter senses the voltage across the sensor through the other pair, which carries no current: it reads 100 millivolts, exactly 100 ohms');
    const C = b.C;
    // two wires
    b.panel(8, 8, 330, 246, 'Two wires: the leads are in the reading');
    const yT = 84, yB = 164;
    b.meter(52, 124, 'Ω', {});
    b.wire([[52, 110], [52, yT], [84, yT]]);
    b.res(84, yT, 190, yT, { c: C.muted });
    b.wire([[190, yT], [262, yT], [262, 100]]);
    b.res(262, 100, 262, 148, { c: C.accent });
    b.wire([[262, 148], [262, yB], [190, yB]]);
    b.res(84, yB, 190, yB, { c: C.muted });
    b.wire([[84, yB], [52, yB], [52, 138]]);
    b.text(137, yT - 14, 'lead: 0.5 Ω', { sz: 12.5, c: C.muted });
    b.text(137, yB + 24, 'lead: 0.5 Ω', { sz: 12.5, c: C.muted });
    b.text(276, 120, 'Pt100', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(276, 137, '100 Ω', { a: 'l', sz: 12.5, c: C.accent });
    b.text(173, 214, 'reads 100 + 0.5 + 0.5 = 101 Ω', { sz: 13, b: 1, c: C.bad });
    b.text(173, 232, 'an error of 1 Ω / 0.385 Ω per °C ≈ 2.6 °C', { sz: 12.5, c: C.muted });
    // four wires
    b.panel(346, 8, 406, 246, 'Four wires: current in one pair, voltage on the other');
    const x0 = 346;
    b.isrc(x0 + 40, 148, x0 + 40, 100, {});
    b.text(x0 + 60, 120, '1 mA', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.wire([[x0 + 40, 100], [x0 + 40, 60], [x0 + 130, 60]]);
    b.res(x0 + 130, 60, x0 + 230, 60, { c: C.muted });
    b.wire([[x0 + 230, 60], [x0 + 300, 60], [x0 + 300, 100]]);
    b.res(x0 + 300, 100, x0 + 300, 148, { c: C.accent });
    b.wire([[x0 + 300, 148], [x0 + 300, 188], [x0 + 230, 188]]);
    b.res(x0 + 130, 188, x0 + 230, 188, { c: C.muted });
    b.wire([[x0 + 130, 188], [x0 + 40, 188], [x0 + 40, 148]]);
    b.flow(x0 + 96, 60, 1, 0, C.analog);
    b.text(x0 + 314, 120, 'Pt100', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(x0 + 314, 137, '100 Ω', { a: 'l', sz: 12.5, c: C.accent });
    // sense pair
    b.dot(x0 + 300, 88);
    b.dot(x0 + 300, 160);
    b.wire([[x0 + 300, 88], [x0 + 250, 88]]);
    b.res(x0 + 170, 88, x0 + 250, 88, { c: C.muted, len: 40 });
    b.wire([[x0 + 170, 88], [x0 + 150, 88], [x0 + 150, 110]]);
    b.wire([[x0 + 300, 160], [x0 + 250, 160]]);
    b.res(x0 + 170, 160, x0 + 250, 160, { c: C.muted, len: 40 });
    b.wire([[x0 + 170, 160], [x0 + 150, 160], [x0 + 150, 138]]);
    b.meter(x0 + 150, 124, 'V', {});
    b.text(x0 + 172, 128.5, 'no current here', { a: 'l', sz: 12.5, c: C.muted });
    b.text(x0 + 203, 232, 'reads 1 mA × 100 Ω = 100 mV: no lead error', { sz: 13, b: 1, c: C.good });
    return b.svg();
  }

  /* NTC thermistor in a divider, and the divider output against temperature (β model of the kit). */
  function ntcSvg() {
    const b = F(760, 300, 'An NTC thermistor of 10 kilohms at 25 degrees Celsius forms the lower half of a voltage divider with a fixed 10 kilohm resistor from 3.3 volts; the middle point goes to the ADC. The plot of the divider output against temperature is an S-shaped curve that falls from about 3.0 volts at minus 20 degrees to about 0.2 volts at 100 degrees, passes through 1.65 volts at 25 degrees, where it is steepest, and flattens at both ends');
    const C = b.C;
    b.panel(8, 8, 250, 284, 'Thermistor in a divider');
    const x = 110;
    b.term(x, 56);
    b.text(x + 12, 60.5, '3.3 V', { a: 'l', sz: 13, b: 1 });
    b.line(x, 60.5, x, 72);
    b.res(x, 72, x, 142);
    b.text(x - 14, 104, 'R', { a: 'r', sz: 13.5, b: 1 });
    b.text(x - 14, 121, '10 kΩ', { a: 'r', sz: 12.5, c: C.muted });
    b.line(x, 142, x, 164);
    b.dot(x, 153);
    b.line(x, 153, 186, 153);
    b.term(190.5, 153);
    b.text(190, 139, 'to ADC', { sz: 12.5, b: 1, c: C.accent });
    b.res(x, 164, x, 234, { c: C.analog });
    b.line(x - 17, 222, x + 17, 180, { c: C.analog, w: 1.8 });
    b.line(x + 17, 180, x + 27, 180, { c: C.analog, w: 1.8 });
    b.text(x + 36, 198, 'NTC', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.text(x + 36, 215, '10 kΩ at 25 °C', { a: 'l', sz: 12.5, c: C.muted });
    b.line(x, 234, x, 244);
    b.gnd(x, 244);
    b.panel(266, 8, 486, 284, 'Divider output against temperature');
    const P = b.plot({ x: 322, y: 50, w: 404, h: 190, x0: -20, x1: 100, y0: 0, y1: 3.3 });
    P.yticks([0, 1, 2, 3], (v) => v + ' V');
    P.xticks([-20, 0, 20, 40, 60, 80, 100], (v) => String(v).replace('-', MINUS));
    P.axes();
    const vo = (T) => (3.3 * K.ntc(T)) / (K.ntc(T) + 10000);
    P.curve(vo, -20, 100, { c: C.analog, w: 2.6 });
    b.wire([[P.X(25), P.Y(0)], [P.X(25), P.Y(1.65)], [P.X(-20), P.Y(1.65)]], { c: C.muted, w: 1.3, dash: '4 3' });
    b.circle(P.X(25), P.Y(1.65), 5, { c: C.analog, w: 2, fill: C.bg });
    b.text(P.X(25) + 12, P.Y(1.65) - 28, '25 °C: both are 10 kΩ, 1.65 V', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(P.X(25) + 12, P.Y(1.65) - 11, 'steepest near here: most volts per degree', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(100), P.Y(1.22), 'flat at the ends:', { a: 'r', sz: 12.5, c: C.muted });
    b.text(P.X(100), P.Y(1.22) + 16, 'few counts per degree', { a: 'r', sz: 12.5, c: C.muted });
    b.text(P.X(100), P.Y(0) + 40, 'temperature, °C', { a: 'r', sz: 12, c: C.muted });
    return b.svg();
  }

  /* Fitting a 20–40 °C span of a 10 mV/°C sensor to an 8-bit converter with a 2.56 V range. */
  function spanSvg() {
    const b = F(760, 250, 'Two bars that stand for the 0 to 2.56 volt input range of an 8-bit converter, 256 counts. Top: a 10 millivolt per degree sensor connected directly; the range of interest, 20 to 40 degrees, is 0.20 to 0.40 volts and covers only 20 counts, 1 degree per count. Bottom: after subtracting 0.20 volts and amplifying 12.8 times, the same 20 to 40 degrees fills the whole range: 256 counts, 0.08 degrees per count');
    const C = b.C;
    const x0 = 150, w = 512, y1 = 56, y2 = 164, bh = 30;
    const X = (v) => x0 + (v / 2.56) * w;
    b.text(x0 - 12, y1 + 12, 'straight from', { a: 'r', sz: 12.5, c: C.muted });
    b.text(x0 - 12, y1 + 28, 'the sensor', { a: 'r', sz: 12.5, c: C.muted });
    b.text(x0 - 12, y2 + 12, 'minus 0.20 V,', { a: 'r', sz: 12.5, c: C.muted });
    b.text(x0 - 12, y2 + 28, 'then × 12.8', { a: 'r', sz: 12.5, c: C.muted });
    b.poly([[X(0.2), y1 + bh], [X(0.4), y1 + bh], [X(2.56), y2], [X(0), y2]], { c: 'none', fill: C.analog, fop: 0.1 });
    b.line(X(0.2), y1 + bh, X(0), y2, { c: C.analog, w: 1.3, dash: '4 3' });
    b.line(X(0.4), y1 + bh, X(2.56), y2, { c: C.analog, w: 1.3, dash: '4 3' });
    b.rect(x0, y1, w, bh, { c: C.muted, w: 1.5, fill: C.panel, r: 4 });
    b.rect(X(0.2), y1, X(0.4) - X(0.2), bh, { c: C.analog, w: 2, fill: C.analog, fop: 0.45 });
    b.rect(x0, y2, w, bh, { c: C.analog, w: 2, fill: C.analog, fop: 0.45, r: 4 });
    [0, 0.64, 1.28, 1.92, 2.56].forEach((v) => {
      [y1, y2].forEach((yy) => {
        b.line(X(v), yy + bh, X(v), yy + bh + 5, { c: C.muted, w: 1.3 });
      });
      b.text(X(v), y2 + bh + 20, v ? v.toFixed(2) + ' V' : '0', { sz: 12, c: C.muted });
    });
    b.text(X(2.56), y2 + bh + 38, 'converter input: 256 counts, 10 mV each', { a: 'r', sz: 12, c: C.muted });
    b.text(X(0.3), y1 - 9, '20 to 40 °C', { sz: 13, b: 1, c: C.analog });
    b.text(X(0.4) + 12, y1 + 20, '0.20 to 0.40 V: only 20 counts, 1 °C per count', { a: 'l', sz: 13, b: 1 });
    b.text(X(1.28), y2 + 20, '20 to 40 °C fills all 256 counts: 0.08 °C per count', { sz: 13, b: 1 });
    return b.svg();
  }

  /* A foil strain gauge, a bending beam with a gauge on each face, and the half bridge they form. */
  function strainSvg() {
    const b = F(760, 300, 'Three drawings. A foil strain gauge: a zig-zag of thin metal lines on a carrier with two solder tabs; stretching it along the lines makes them longer and thinner, so the resistance rises. A beam clamped at one end and pushed down at the other: the gauge on top is stretched and rises to R plus delta R, the gauge underneath is squeezed and falls to R minus delta R. A half bridge: the two gauges form one side of a Wheatstone bridge, two fixed resistors the other; the output is taken between the two middle points');
    const C = b.C;
    // the gauge
    b.panel(8, 8, 220, 284, 'A foil gauge');
    b.rect(40, 66, 156, 104, { c: C.muted, w: 1.4, fill: C.panel, r: 8 });
    const grid = [];
    for (let k = 0; k < 7; k++) grid.push(62 + k * 16);
    let gd = 'M' + grid[0] + ',152 L' + grid[0] + ',82';
    for (let k = 1; k < 7; k++) gd += (k % 2 ? ' L' + grid[k] + ',82 L' + grid[k] + ',138' : ' L' + grid[k] + ',138 L' + grid[k] + ',82');
    gd += ' L' + grid[6] + ',152';
    b.path(gd, { c: 'var(--c-copper)', w: 3 });
    b.rect(54, 150, 18, 14, { c: 'var(--c-copper)', w: 1.5, fill: 'var(--c-copper)', fop: 0.5, r: 2 });
    b.rect(150, 150, 18, 14, { c: 'var(--c-copper)', w: 1.5, fill: 'var(--c-copper)', fop: 0.5, r: 2 });
    b.dim(26, 84, 26, 138, null, { c: C.analog });
    b.text(118, 196, 'stretched along its lines:', { sz: 12.5, c: C.muted });
    b.text(118, 213, 'longer and thinner foil,', { sz: 12.5, c: C.muted });
    b.text(118, 232, 'R rises by GF × ε × R', { sz: 13, b: 1, c: C.analog });
    b.text(118, 262, 'solder tabs below', { sz: 12, c: C.muted });
    // the beam
    b.panel(236, 8, 258, 284, 'On a bending beam');
    b.rect(252, 70, 16, 110, { c: C.muted, w: 1.4, fill: C.muted, fop: 0.25 });
    const beam = (dy) => {
      const p = [];
      for (let k = 0; k <= 30; k++) {
        const u = k / 30;
        p.push([268 + u * 190, 118 + dy + 26 * u * u * (1.5 - 0.5 * u)]);
      }
      return p;
    };
    const top = beam(0), bot = beam(14);
    b.poly(top.concat(bot.slice().reverse()), { c: C.ink, w: 1.8, fill: C.panel });
    b.trace(top.slice(3, 11), { c: C.analog, w: 6 });
    b.trace(bot.slice(3, 11), { c: C.accent, w: 6 });
    b.arrow(448, 96, 448, 132, { c: C.ink, w: 2.2, head: 9 });
    b.text(448, 88, 'force', { sz: 12.5, c: C.muted });
    b.text(318, 98, 'top: stretched', { sz: 12.5, b: 1, c: C.analog });
    b.text(318, 82, 'R + ΔR', { sz: 13.5, b: 1, c: C.analog });
    b.text(350, 184, 'underneath: squeezed', { sz: 12.5, b: 1, c: C.accent });
    b.text(350, 201, 'R ' + MINUS + ' ΔR', { sz: 13.5, b: 1, c: C.accent });
    b.text(365, 232, 'warming changes both', { sz: 12.5, c: C.muted });
    b.text(365, 249, 'gauges the same way', { sz: 12.5, c: C.muted });
    // the half bridge
    b.panel(502, 8, 250, 284, 'In adjacent arms: a half bridge');
    const xl = 560, xr = 680, yT = 66, yM = 142, yB = 218;
    b.wire([[xl, yT], [xr, yT]]);
    b.wire([[xl, yB], [xr, yB]]);
    b.term(620, 50);
    b.line(620, 54.5, 620, yT);
    b.dot(620, yT);
    b.text(632, 54, 'V_{ex}', { a: 'l', sz: 13, b: 1 });
    b.dot(620, yB);
    b.gnd(620, yB);
    b.res(xl, yT, xl, yM);
    b.res(xl, yM, xl, yB);
    b.res(xr, yT, xr, yM, { c: C.analog });
    b.res(xr, yM, xr, yB, { c: C.accent });
    b.text(xl - 13, 108, 'R', { a: 'r', sz: 13.5, b: 1 });
    b.text(xl - 13, 184, 'R', { a: 'r', sz: 13.5, b: 1 });
    b.text(xr + 13, 100, 'R + ΔR', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(xr + 13, 190, 'R ' + MINUS + ' ΔR', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.dot(xl, yM);
    b.dot(xr, yM);
    b.line(xl, yM, xl + 22, yM);
    b.line(xr, yM, xr - 22, yM);
    b.term(xl + 26.5, yM);
    b.term(xr - 26.5, yM);
    b.text(620, yM - 12, 'V_{out}', { sz: 13, b: 1, c: C.good });
    b.text(620, yM + 22, 'to in-amp', { sz: 12, c: C.muted });
    b.text(627, 262, 'strain: opposite changes add', { sz: 12.5, b: 1, c: C.good });
    b.text(627, 279, 'heat: equal changes cancel', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* The quarter bridge and instrumentation amplifier of the worked example, as given and solved. */
  function bridgeSvg(solved) {
    const b = F(760, 292, solved
      ? 'The quarter bridge of the example with its results. The gauge has risen by 0.441 ohms to 350.441 ohms, the bridge output between its two middle points is 3.15 millivolts, and an instrumentation amplifier with a gain of about 476 turns that into 1.5 volts'
      : 'A quarter bridge: four arms in a diamond between a 10 volt excitation at the top and ground at the bottom. Three arms are fixed 350 ohm resistors and the fourth, lower right, is a 350 ohm strain gauge with a gauge factor of 2.1 under 600 microstrain. The two middle points go to the inputs of an instrumentation amplifier whose gain has to be chosen for an output of 1.5 volts');
    const C = b.C;
    const T = [250, 52], G = [250, 222], A = [160, 137], B = [340, 137];
    b.term(T[0], T[1] - 16);
    b.line(T[0], T[1] - 11.5, T[0], T[1]);
    b.text(T[0] + 12, T[1] - 12, 'V_{ex} = 10 V', { a: 'l', sz: 13.5, b: 1 });
    b.res(T[0], T[1], A[0], A[1]);
    b.res(T[0], T[1], B[0], B[1]);
    b.res(A[0], A[1], G[0], G[1]);
    b.res(B[0], B[1], G[0], G[1], { c: C.analog });
    [T, G, A, B].forEach((p) => b.dot(p[0], p[1]));
    b.gnd(G[0], G[1]);
    b.text(192, 86, '350 Ω', { a: 'r', sz: 13, b: 1 });
    b.text(308, 86, '350 Ω', { a: 'l', sz: 13, b: 1 });
    b.text(192, 196, '350 Ω', { a: 'r', sz: 13, b: 1 });
    b.text(324, 190, 'gauge, GF = 2.1', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(324, 207, solved ? '350 + 0.441 = 350.441 Ω' : '350 Ω, stretched by 600 µε', { a: 'l', sz: 12.5, c: C.analog });
    b.text(A[0] - 10, A[1] - 10, 'A', { a: 'r', sz: 13, b: 1 });
    b.text(B[0] + 10, B[1] - 10, 'B', { a: 'l', sz: 13, b: 1 });
    b.text(250, A[1] + 4.5, solved ? 'V_{BA} = 3.15 mV' : 'V_{BA} = ?', { sz: 13, b: 1, c: C.accent });
    const oa = b.opamp(566, A[1] + 21.6, { h: 80, plusTop: true, label: 'in-amp' });
    b.wire([B, oa.non]);
    b.wire([A, [120, A[1]], [120, 268], [540, 268], [540, oa.inv[1]], oa.inv]);
    b.line(oa.out[0], oa.out[1], 672, oa.out[1]);
    b.term(676.5, oa.out[1]);
    b.text(606, oa.out[1] - 50, solved ? 'gain ≈ 476' : 'gain = ?', { sz: 13.5, b: 1, c: C.accent });
    b.text(688, oa.out[1] + 5, '1.5 V', { a: 'l', sz: 13.5, b: 1, c: solved ? C.accent : C.ink });
    if (!solved) b.text(688, oa.out[1] + 22, 'wanted', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* A Venturi tube with its two pressure taps, and the square law between flow and pressure difference. */
  function venturiSvg() {
    const b = F(760, 282, 'Cross-section of a Venturi tube: a pipe that narrows to a throat and widens again. The fluid moves slowly in the wide part, where the pressure p1 is higher, and fast in the throat, where the pressure p2 is lower. Two small taps lead from the wide part and from the throat to a differential pressure sensor. A plot of the pressure difference against the flow is a parabola: twice the flow gives four times the pressure difference');
    const C = b.C;
    b.panel(8, 8, 480, 266, 'A Venturi tube');
    const xs = [30, 130, 220, 290, 380, 466], hh = [44, 44, 18, 18, 44, 44], yc = 124;
    const topW = xs.map((x, i) => [x, yc - hh[i]]), botW = xs.map((x, i) => [x, yc + hh[i]]);
    b.poly(topW.concat(botW.slice().reverse()), { c: 'none', fill: C.accent, fop: 0.1 });
    b.trace(topW, { c: C.ink, w: 3 });
    b.trace(botW, { c: C.ink, w: 3 });
    [-22, 0, 22].forEach((dy) => b.arrow(44, yc + dy, 84, yc + dy, { c: C.accent, w: 2, head: 8 }));
    b.arrow(216, yc, 300, yc, { c: C.accent, w: 2.6, head: 10 });
    [-22, 0, 22].forEach((dy) => b.arrow(404, yc + dy, 444, yc + dy, { c: C.accent, w: 2, head: 8 }));
    b.text(104, 54, 'wide: slow,', { sz: 12.5, c: C.muted });
    b.text(104, 70, 'higher pressure p_{1}', { sz: 12.5, b: 1 });
    b.text(292, 54, 'throat: fast,', { sz: 12.5, c: C.muted });
    b.text(292, 70, 'lower pressure p_{2}', { sz: 12.5, b: 1 });
    // taps and the sensor
    b.wire([[110, yc + 44], [110, 224], [176, 224]], { c: C.analog, w: 2.4 });
    b.wire([[255, yc + 18], [255, 196], [296, 196], [296, 224], [274, 224]], { c: C.analog, w: 2.4 });
    b.block(176, 204, 98, 40, 'Δp sensor', null, { c: C.analog });
    b.text(225, 263, 'reads p_{1} ' + MINUS + ' p_{2}', { sz: 12.5, b: 1, c: C.analog });
    b.text(404, 228, 'flow ∝ √Δp', { sz: 13.5, b: 1, c: C.accent });
    // the square law
    b.panel(496, 8, 256, 266, 'Δp against flow');
    const P = b.plot({ x: 546, y: 48, w: 184, h: 170, x0: 0, x1: 2.2, y0: 0, y1: 4.6 });
    P.yticks([0, 1, 4], (v) => (v ? v + '×' : '0'));
    P.xticks([0, 1, 2], (v) => (v ? v + '×' : '0'));
    P.axes();
    P.curve((q) => q * q, 0, 2.14, { c: C.analog, w: 2.6 });
    [[1, 1], [2, 4]].forEach(([q, p]) => {
      b.wire([[P.X(q), P.Y(0)], [P.X(q), P.Y(p)], [P.X(0), P.Y(p)]], { c: C.muted, w: 1.3, dash: '4 3' });
      b.circle(P.X(q), P.Y(p), 5, { c: C.analog, w: 2, fill: C.bg });
    });
    b.text(P.X(0.78), P.Y(3.2), 'twice the flow:', { sz: 12.5, c: C.muted });
    b.text(P.X(0.78), P.Y(3.2) + 16, 'four times Δp', { sz: 12.5, b: 1, c: C.analog });
    b.text(P.X(2.2), P.Y(0) + 40, 'flow', { a: 'r', sz: 12, c: C.muted });
    b.vtext(514, P.Y(2.3), 'pressure difference');
    return b.svg();
  }

  /* LVDT: the three coils and the moving core in section, and the output against core position. */
  function lvdtSvg() {
    const b = F(760, 290, 'An LVDT. Left, a section through it: three coils side by side on a tube, secondary 1, the primary driven with AC, and secondary 2; an iron core inside the tube moves with the object on a push rod. The two secondaries are connected in opposition, so the output is the difference of their voltages. Right, the output against the core position: the amplitude is zero with the core centered and grows in a straight line on both sides; the phase is inverted on one side, so a phase-sensitive detector gives a straight line through zero, negative on one side and positive on the other');
    const C = b.C;
    b.panel(8, 8, 400, 274, 'Three coils and a moving core');
    const yc = 122, x1 = 44, cw = 92, gap = 8;
    const coil = (x, col, name, sub) => {
      [yc - 44, yc + 18].forEach((yy) => {
        b.rect(x, yy, cw, 26, { c: col, w: 1.8, fill: col, fop: 0.16, r: 3 });
        for (let k = 1; k < 9; k++) b.line(x + (k * cw) / 9, yy + 3, x + (k * cw) / 9, yy + 23, { c: col, w: 1.2 });
      });
      b.text(x + cw / 2, yc - 54, name, { sz: 12.5, b: 1, c: col });
      if (sub) b.text(x + cw / 2, yc + 62, sub, { sz: 12.5, c: C.muted });
    };
    coil(x1, C.accent, 'secondary 1', 'V_{1}');
    coil(x1 + cw + gap, C.field, 'primary', 'AC drive');
    coil(x1 + 2 * (cw + gap), C.accent, 'secondary 2', 'V_{2}');
    b.line(x1 - 10, yc - 18, x1 + 3 * cw + 2 * gap + 10, yc - 18, { c: C.muted, w: 1.4 });
    b.line(x1 - 10, yc + 18, x1 + 3 * cw + 2 * gap + 10, yc + 18, { c: C.muted, w: 1.4 });
    // the core, pushed a little to the right
    const cx = x1 + 1.5 * cw + gap + 26;
    b.rect(cx - 70, yc - 11, 140, 22, { c: C.ink, w: 1.8, fill: C.muted, fop: 0.45, r: 3 });
    b.text(cx, yc + 4.5, 'iron core', { sz: 12.5, b: 1 });
    b.line(cx + 70, yc, 386, yc, { c: C.ink, w: 3 });
    b.dim(346, yc - 28, 396, yc - 28, null, { c: C.analog });
    b.text(371, yc - 38, 'moves', { sz: 12.5, b: 1, c: C.analog });
    b.text(208, 224, 'V_{out} = V_{1} ' + MINUS + ' V_{2}', { sz: 13.5, b: 1 });
    b.text(208, 244, 'core centered: equal coupling, zero output', { sz: 12.5, c: C.muted });
    b.text(208, 261, 'core off center: one secondary wins', { sz: 12.5, c: C.muted });
    // output against position
    b.panel(416, 8, 336, 274, 'Output against core position');
    const P = b.plot({ x: 446, y: 52, w: 280, h: 170, x0: -1, x1: 1, y0: -1.15, y1: 1.15 });
    b.line(P.X(-1), P.Y(0), P.X(1), P.Y(0), { c: C.ink, w: 1.6 });
    b.line(P.X(0), P.Y(-1.15), P.X(0), P.Y(1.15), { c: C.ink, w: 1.6 });
    P.path([[-1, -1], [1, 1]], { c: C.good, w: 2, dash: '6 4' });
    P.path([[-1, 1], [0, 0], [1, 1]], { c: C.accent, w: 2.6 });
    b.text(P.X(-0.95), P.Y(1) - 8, 'AC amplitude', { a: 'l', sz: 12.5, b: 1, c: C.accent });
    b.text(P.X(-0.58), P.Y(0.08), 'phase inverted', { sz: 12.5, c: C.muted });
    b.text(P.X(0.62), P.Y(0.08), 'in phase', { sz: 12.5, c: C.muted });
    b.text(P.X(0.07), P.Y(-0.78), 'after a phase-sensitive', { a: 'l', sz: 12.5, b: 1, c: C.good });
    b.text(P.X(0.07), P.Y(-0.78) + 16, 'detector: signed DC', { a: 'l', sz: 12.5, b: 1, c: C.good });
    b.text(P.X(0), P.Y(-1.15) + 18, 'center', { sz: 12, c: C.muted });
    b.text(P.X(-1), P.Y(-1.15) + 18, 'core to the left', { a: 'l', sz: 12, c: C.muted });
    b.text(P.X(1), P.Y(-1.15) + 18, 'to the right', { a: 'r', sz: 12, c: C.muted });
    return b.svg();
  }

  /* Hall effect, seen from above: current along the slab, field out of the page, electrons pushed to one edge. */
  function hallSvg() {
    const b = F(680, 290, 'Hall effect in a thin slab of n-type semiconductor seen from above. A current I flows through the slab from left to right, so its electrons drift from right to left. A magnetic field B points out of the page. The field pushes the drifting electrons toward the lower edge, which becomes negative, leaving the upper edge positive. A voltmeter connected across the two edges reads the Hall voltage, which is proportional to the field and to the current');
    const C = b.C;
    const x0 = 150, x1 = 470, yT = 70, yB = 200;
    b.rect(x0, yT, x1 - x0, yB - yT, { c: C.ink, w: 2, fill: 'var(--c-ntype)', r: 4 });
    // field out of the page
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 2; j++) {
        const cx = x0 + 52 + i * 72, cy = yT + 36 + j * 58;
        b.circle(cx, cy, 8, { c: C.field, w: 1.8 });
        b.circle(cx, cy, 2.4, { c: C.field, w: 1, fill: C.field });
      }
    }
    // current in and out
    b.line(60, 135, x0, 135);
    b.line(x1, 135, 560, 135);
    b.flow(104, 135, 1, 0, C.analog);
    b.flow(516, 135, 1, 0, C.analog);
    b.text(104, 122, 'I', { sz: 14, b: 1, c: C.analog });
    b.text(516, 122, 'I', { sz: 14, b: 1, c: C.analog });
    // one electron path, bending toward the lower edge
    const pth = [];
    for (let k = 0; k <= 40; k++) {
      const u = k / 40;
      pth.push([x1 - 26 - u * 250, 118 + 62 * u * u]);
    }
    b.trace(pth, { c: 'var(--c-electron)', w: 2.2, dash: '6 4' });
    const pe = pth[pth.length - 1], pp = pth[pth.length - 3];
    b.arrow(pp[0], pp[1], pe[0] - 5, pe[1] + 2.4, { c: 'var(--c-electron)', w: 2.2, head: 9 });
    b.circle(x1 - 26, 118, 7, { c: 'var(--c-electron)', w: 1.6, fill: 'var(--c-electron)', fop: 0.3 });
    b.text(x1 - 26, 122.5, MINUS, { sz: 13, b: 1, c: 'var(--c-electron)' });
    b.text(x1 - 40, 143, 'electron', { a: 'r', sz: 12.5, b: 1, c: 'var(--c-electron)' });
    // charge on the edges
    for (let i = 0; i < 7; i++) {
      b.text(x0 + 40 + i * 40, yB - 7, MINUS, { sz: 15, b: 1, c: C.neg });
      b.text(x0 + 40 + i * 40, yT + 17, '+', { sz: 14, b: 1, c: C.pos });
    }
    // voltmeter across the width
    b.wire([[310, yT], [310, 40], [600, 40], [600, 121]], { c: C.good });
    b.wire([[310, yB], [310, 232], [600, 232], [600, 149]], { c: C.good });
    b.meter(600, 135, 'V', { c: C.good });
    b.text(622, 131, 'V_{H}', { a: 'l', sz: 14, b: 1, c: C.good });
    b.text(622, 149, 'Hall', { a: 'l', sz: 12.5, c: C.muted });
    b.text(622, 164, 'voltage', { a: 'l', sz: 12.5, c: C.muted });
    b.circle(64, 222, 8, { c: C.field, w: 1.8 });
    b.circle(64, 222, 2.4, { c: C.field, w: 1, fill: C.field });
    b.text(80, 226.5, 'field B, out of the page', { a: 'l', sz: 12.5, b: 1, c: C.field });
    b.text(56, 256, 'The field pushes the moving electrons to the lower edge.', { a: 'l', sz: 12.5, c: C.muted });
    b.text(56, 273, 'V_{H} grows with the field and with the current.', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* Photodiode and transimpedance amplifier with the caption's values. */
  function tiaSvg() {
    const b = F(680, 270, 'A photodiode connected between the inverting input of an op-amp and ground, cathode at the input, with a feedback resistor R-f of 1 megohm from the output back to that input; the non-inverting input is grounded. Light makes a photocurrent of 2 microamps that flows down through the diode; the same current comes from the output through R-f, so the output is plus 2 volts');
    const C = b.C;
    const oa = b.opamp(300, 150, { h: 100 });
    const yN = oa.inv[1], xn = 210;
    b.line(xn, yN, oa.inv[0], yN);
    b.dot(xn, yN);
    // photodiode: cathode up at the − node, anode to ground
    b.wire([[xn, yN], [xn, 168]]);
    b.diode(xn, 210, xn, 168, { photo: true, side: -1 });
    b.line(xn, 210, xn, 226);
    b.gnd(xn, 226);
    b.text(150, 204, 'light', { sz: 12.5, b: 1, c: C.warn });
    b.flow(xn, 148, 0, 1, C.analog);
    b.text(xn - 14, 150, 'I_{p} = 2 µA', { a: 'r', sz: 13, b: 1, c: C.analog });
    b.line(oa.non[0], oa.non[1], 276, oa.non[1]);
    b.gnd(276, oa.non[1]);
    const xo = 440, yo = oa.out[1];
    b.wire([[xn, yN], [xn, 50], [xo, 50], [xo, yo]]);
    b.res(270, 50, 380, 50);
    b.text(325, 32, 'R_{f} = 1 MΩ', { sz: 13.5, b: 1 });
    b.flow(410, 50, -1, 0, C.analog);
    b.line(oa.out[0], yo, 486, yo);
    b.dot(xo, yo);
    b.term(490.5, yo);
    b.text(502, yo - 4, 'V_{out} = I_{p} × R_{f}', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(502, yo + 16, '= 2 µA × 1 MΩ = +2 V', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(232, yN - 10, '0 V', { a: 'l', sz: 12.5, b: 1, c: C.good });
    b.text(330, 240, 'virtual ground: the diode always sees 0 V,', { a: 'l', sz: 12.5, c: C.muted });
    b.text(330, 257, 'so its current depends only on the light', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* A two-wire 4–20 mA loop: transmitter, long cable, 24 V supply, 250 Ω receiver. */
  function loopSvg() {
    const b = F(760, 262, 'A 4 to 20 milliamp current loop. On the left a two-wire transmitter, which holds the sensor and a circuit that sets the loop current. Two long wires, 1000 feet or more, lead to the control room on the right, where a 24 volt supply and a 250 ohm receiver resistor are in series with them. The same current flows through every part of the loop: out of the supply, through the transmitter, and back through the resistor, which turns 4 to 20 milliamps into 1 to 5 volts for the ADC');
    const C = b.C;
    const yT = 70, yB = 180, xc = 610;
    b.rect(20, 40, 150, 170, { c: C.ink, fill: C.panel, r: 10 });
    b.text(95, 62, 'transmitter', { sz: 13.5, b: 1 });
    b.circle(62, 125, 17, { c: C.analog, fill: C.bg });
    b.text(62, 130, 'T', { sz: 14, b: 1, c: C.analog });
    b.text(62, 160, 'sensor', { sz: 12.5, c: C.muted });
    b.isrc(130, yT + 20, 130, yB - 20, {});
    b.wire([[130, yT + 20], [130, yT], [170, yT]]);
    b.wire([[130, yB - 20], [130, yB], [170, yB]]);
    b.line(79, 125, 104, 125, { c: C.muted, w: 1.5, dash: '4 3' });
    b.text(95, 198, 'sets 4 to 20 mA', { sz: 12.5, c: C.muted });
    // cable
    b.line(170, yT, xc, yT);
    b.line(170, yB, 430, yB);
    [yT, yB].forEach((yy) => {
      b.path('M300,' + (yy - 9) + ' q9,9 0,18', { c: C.muted, w: 1.5 });
      b.path('M312,' + (yy - 9) + ' q9,9 0,18', { c: C.muted, w: 1.5 });
    });
    b.text(306, 122, 'two wires,', { sz: 12.5, c: C.muted });
    b.text(306, 138, '1,000 ft or more', { sz: 12.5, c: C.muted });
    b.flow(230, yT, -1, 0, C.analog);
    b.flow(230, yB, 1, 0, C.analog);
    b.flow(400, yT, -1, 0, C.analog);
    b.flow(400, yB, 1, 0, C.analog);
    b.text(230, yT - 12, 'I', { sz: 14, b: 1, c: C.analog });
    b.text(230, yB + 24, 'I', { sz: 14, b: 1, c: C.analog });
    // receiver and supply
    b.res(430, yB, 540, yB, { c: C.accent });
    b.text(485, yB + 26, '250 Ω', { sz: 13.5, b: 1, c: C.accent });
    b.wire([[540, yB], [xc, yB]]);
    b.bat(xc, yT + 30, xc, yB - 30, { plusSide: 1 });
    b.line(xc, yT, xc, yT + 30);
    b.line(xc, yB - 30, xc, yB);
    b.text(xc + 26, 130, '24 V', { a: 'l', sz: 13.5, b: 1 });
    b.dot(440, yB);
    b.dot(530, yB);
    b.wire([[440, yB], [440, 222]], { c: C.accent });
    b.wire([[530, yB], [530, 222]], { c: C.accent });
    b.term(440, 226.5, { c: C.accent });
    b.term(530, 226.5, { c: C.accent });
    b.text(485, 231, '1 to 5 V', { sz: 13, b: 1, c: C.accent });
    b.text(485, 250, 'to the ADC', { sz: 12.5, c: C.muted });
    b.text(428, 222, '+', { a: 'r', sz: 14, b: 1, c: C.pos });
    b.text(543, 222, MINUS, { a: 'l', sz: 15, b: 1, c: C.neg });
    b.text(610, 36, 'control room', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* The loop example solved: current, voltage and pressure on three aligned scales. */
  function loopScaleSvg() {
    const b = F(720, 244, 'Three aligned scales for a pressure transmitter ranged 0 to 100 psi. The loop current runs from 4 to 20 milliamps, the voltage across the 250 ohm resistor from 1 to 5 volts, and the pressure from 0 to 100 psi. A marker at 45 percent of the span crosses all three: 11.2 milliamps, 2.80 volts and 45 psi. Below 4 milliamps, or 1 volt, the scale is marked as a fault such as a broken wire');
    const C = b.C;
    const xa = 240, xb = 660, xz = xa - (4 / 16) * (xb - xa); // 0 mA
    const rows = [
      { y: 64, name: 'loop current', a: '4 mA', z: '20 mA', v: '11.2 mA', zero: '0 mA' },
      { y: 122, name: 'across 250 Ω', a: '1 V', z: '5 V', v: '2.80 V', zero: '0 V' },
      { y: 180, name: 'pressure', a: '0 psi', z: '100 psi', v: '45 psi' },
    ];
    const xm = xa + 0.45 * (xb - xa);
    rows.forEach((r, i) => {
      b.text(xz - 12, r.y + 4.5, r.name, { a: 'r', sz: 12.5, c: C.muted });
      if (r.zero) {
        b.rect(xz, r.y - 11, xa - xz, 22, { c: C.bad, w: 1.4, fill: C.bad, fop: 0.12, r: 3 });
        b.text(xz, r.y + 28, r.zero, { sz: 12, c: C.muted });
      }
      b.rect(xa, r.y - 11, xb - xa, 22, { c: i === 2 ? C.accent : C.analog, w: 1.6, fill: i === 2 ? C.accent : C.analog, fop: 0.14, r: 3 });
      b.rect(xa, r.y - 11, xm - xa, 22, { c: 'none', fill: i === 2 ? C.accent : C.analog, fop: 0.35 });
      b.text(xa, r.y + 28, r.a, { sz: 12, c: C.muted });
      b.text(xb, r.y + 28, r.z, { sz: 12, c: C.muted });
      b.text(xm + 8, r.y + 4.5, r.v, { a: 'l', sz: 13.5, b: 1, c: i === 2 ? C.accent : C.analog });
    });
    b.line(xm, 40, xm, 198, { c: C.ink, w: 2 });
    b.text(xm, 30, '45 % of the span', { sz: 12.5, b: 1 });
    b.text((xz + xa) / 2, 30, 'fault', { sz: 12.5, b: 1, c: C.bad });
    b.text((xz + xa) / 2, 232, 'live zero: a broken wire reads 0 mA', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* Phase control and burst firing at the same heater power: half. */
  function powerSvg() {
    const b = F(760, 282, 'Two plots of the voltage across a heater controlled by a triac, four line cycles each, both at half power. Phase control: the triac is switched on at the peak of every half-cycle, a quarter of a cycle after the zero crossing, so the load sees the second half of every half-cycle and the voltage jumps from zero to the peak at each switch-on. Burst firing with zero-voltage switching: the triac passes two whole cycles and blocks the next two, switching only as the line voltage passes through zero, so there are no jumps');
    const C = b.C;
    const sine = (t) => Math.sin(2 * Math.PI * t);
    [['Phase control: part of every half-cycle', 'jumps at every switch-on: interference', C.bad],
      ['Burst firing: whole cycles, switched at zero', 'no jumps: almost no interference', C.good]].forEach(([title, note, col], i) => {
      const x = 8 + i * 376;
      b.panel(x, 8, 368, 266, title);
      const P = b.plot({ x: x + 22, y: 54, w: 326, h: 150, x0: 0, x1: 4, y0: -1.2, y1: 1.2 });
      b.line(P.X(0), P.Y(0), P.X(4), P.Y(0), { c: C.ink, w: 1.4 });
      P.curve(sine, 0, 4, { c: C.muted, w: 1.4, dash: '4 3', n: 320 });
      // the conducting parts, filled
      const N = 1600;
      let seg = [];
      const flush = () => {
        if (seg.length > 1) {
          const poly = [[seg[0][0], 0]].concat(seg, [[seg[seg.length - 1][0], 0]]);
          b.poly(poly.map((p) => [P.X(p[0]), P.Y(p[1])]), { c: C.analog, w: 2.2, fill: C.analog, fop: 0.25 });
        }
        seg = [];
      };
      for (let k = 0; k <= N; k++) {
        const t = (k / N) * 4, on = i === 0 ? (t * 2) % 1 >= 0.5 - 1e-9 : t % 4 < 2;
        if (on && t < 4) seg.push([t, sine(t)]);
        else flush();
      }
      flush();
      b.text(P.X(0), P.Y(-1.2) + 18, 'four line cycles', { a: 'l', sz: 12, c: C.muted });
      b.text(P.X(4), P.Y(-1.2) + 18, 'half power', { a: 'r', sz: 12.5, b: 1, c: C.analog });
      b.text(x + 184, 256, note, { sz: 13, b: 1, c: col });
    });
    return b.svg();
  }

  EL.lesson({
    id: 'sensors-and-measurement',
    subcategory: 'conversion',
    title: 'Sensors, transducers and measurement',
    summary: 'Turning temperature, strain, position, light and flow into voltages an ADC can read — and getting those voltages safely and accurately to the converter.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Describe the measurement chain from transducer through signal conditioning to the converter',
      'Compare thermocouples, RTDs, thermistors and IC sensors, and apply cold-junction compensation',
      'Calculate the output of a strain-gauge bridge and explain why half and full bridges reject temperature',
      'Explain how potentiometers, LVDTs, optical encoders, Hall sensors and photodiodes measure position, motion and light',
      'Scale a 4–20 mA loop signal and outline how sensors close a power-control loop',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 21, sections 21-1 Temperature Measurement, 21-2 Strain, Pressure, and Flow Rate Measurements, 21-3 Motion Measurement and 21-6 Power-Control Circuits' },
      { book: 'grob', where: 'Chapter 2, section 2-1 (thermistors among resistor types); Chapter 13, section 13-9 The Hall Effect' },
      { book: 'terrell', where: 'Chapter 8 (the converter that ends the chain)' },
      { book: 'scherz', where: 'Chapter 6, Sensors (6.2 Temperature: 6.2.1 thermistors, 6.2.2 thermocouples, 6.2.3 RTDs, 6.2.4 analog output thermometer ICs, 6.2.5 digital thermometer ICs)' },
      { book: 'kleitz', where: 'Chapter 15, Interfacing to the Analog World (15-12 Transducers and Signal Conditioning)' },
    ],
    tags: ['sensor', 'transducer', 'thermocouple', 'RTD', 'thermistor', 'strain gauge', 'bridge', 'LVDT', 'encoder', 'Hall effect', 'photodiode', '4–20 mA'],
    blocks: [
      { type: 'text', md:
        'A [[transducer]] turns one form of energy into another; a **sensor** is a transducer whose job is to report a quantity — temperature, force, position, light. Most sensors give you something awkward: a few microvolts, a resistance that changes by a fraction of a percent, a current of nanoamps. Before an [ADC](#lesson-adc) can read it, it needs [[signal conditioning]]: a bridge to turn resistance into voltage, an amplifier to raise it to volts, a filter to remove noise, and often a correction for the sensor\'s curve.\n\n' +
        '**Sensor → conditioning → converter → display or controller.** This lesson walks through the common sensors and the conditioning each one needs. As you go, notice how often the [Wheatstone bridge](#lesson-wheatstone-bridge) and the op-amp reappear.' },
      { type: 'figure', svg: chainSvg(), caption: 'The measurement chain. Everything between the sensor and the converter exists to turn a small, awkward signal into volts that fill the converter’s input range.' },

      { type: 'text', md:
        '## Temperature: four sensors, four personalities\n\n' +
        '**Thermocouple.** Join two different metals at one end and a small voltage appears between the free ends, growing with temperature: the [[Seebeck effect]]. A [[thermocouple]] is just that junction, welded into a bead. It is cheap, tough, tiny and works from cryogenic temperatures to over 1000 °C (about 1800 °F) — but its output is small (a type K gives about **41 µV/°C**) and, crucially, it measures a **difference**. Where the thermocouple wires meet the copper of your instrument, a second junction forms. The voltage you read is the hot junction\'s EMF **minus** that of this cold junction.\n\n' +
        'So the instrument must know its own terminal temperature and add the missing piece back. That is [[cold-junction compensation]] (CJC): a second sensor — often a thermistor or IC sensor — measures the terminal block, and the electronics add the EMF a thermocouple would make at that temperature.' },
      { type: 'example', title: 'Why the cold junction matters',
        problem: 'A type K thermocouple sits in a 300 °C oven; its terminals are at 25 °C. Type K tables give 12.21 mV at 300 °C and 1.00 mV at 25 °C (both relative to 0 °C). What does the meter measure, and what would it display without compensation?',
        steps: [
          'Measured: $12.21 - 1.00 = 11.21$ mV — the difference between the two junctions.',
          'With CJC: the meter adds the 1.00 mV for its 25 °C terminals: 12.21 mV → **300 °C**.',
          'Without: it looks up 11.21 mV as if the reference were at 0 °C. The table gives about **276 °C** — 24 °C low, roughly the terminal temperature.',
        ],
        answer: '11.21 mV at the terminals; 300 °C with compensation, about 276 °C without.',
        figure: { svg: tcSvg(false), caption: 'The circuit of the example. The thermocouple wires end at the instrument’s terminals, where they meet copper: that second junction is the cold junction.' },
        solved: { svg: tcSvg(true), caption: 'The meter sees the hot junction’s 12.21 mV less the 1.00 mV of the cold junction. Cold-junction compensation adds that 1.00 mV back before the table is read.' } },
      { type: 'text', md:
        '**RTD.** A [[resistance temperature detector]] is a fine platinum wire or film whose resistance rises steadily with temperature. The standard **Pt100** is 100 Ω at 0 °C and rises by about 0.385 Ω per °C. Platinum is stable, repeatable and almost linear, which makes RTDs the choice for accurate work from −200 to about 600 °C. Two details matter: the lead wires add their own resistance, so precise RTDs are measured with **three or four wires**; and the measuring current heats the sensor, so it is kept to about 1 mA.' },
      { type: 'figure', svg: rtdWiresSvg(), caption: 'Why precise RTDs have four wires. With two, the lead resistance is added to the sensor’s; with four, the voltmeter’s own pair of leads carries no current, so it sees only the voltage across the sensor. (Three wires are a compromise: the instrument measures one lead and subtracts it twice.)' },
      { type: 'text', md:
        '**Thermistor.** A [[thermistor]] is a bead of metal-oxide ceramic. The common **NTC** type falls in resistance as it warms — by about 4 % per °C near room temperature, ten times the RTD\'s relative change. Very sensitive and cheap, but strongly non-linear and limited to roughly −40 to 150 °C. It usually sits in a voltage divider, with software turning the voltage into temperature with the β equation or a table.' },
      { type: 'figure', svg: ntcSvg(), caption: 'A thermistor divider and its output, computed with the β equation below for a 10 kΩ, β = 3950 K part. The curve is steep in the middle and flat at the ends, so one divider measures well only over a limited range around the temperature where the thermistor equals the fixed resistor.' },
      { type: 'text', md:
        '**IC sensor.** A [[temperature sensor IC]] uses the fact that the difference between the base-emitter voltages of two transistors run at different current densities is proportional to absolute temperature. The chip amplifies and calibrates it into a tidy output such as 10 mV/°C or 1 µA/K — linear and ready to use, but only from about −55 to 150 °C, and it needs a supply.' },
      { type: 'formula', tex: 'R_T \\approx R_0 (1 + \\alpha T) \\quad R_T = R_{25} \\cdot \\text{exp} \\left( \\frac{\\beta}{T_K} - \\frac{\\beta}{298.15} \\right)', caption: 'Left: RTD (good to a fraction of a degree near 0–100 °C). Right: NTC thermistor β model, with $T_K$ in kelvin.',
        where: [['R_0', 'RTD resistance at 0 °C (100 Ω for a Pt100)'], ['\\alpha', 'temperature coefficient, 0.00385 per °C for standard platinum'], ['T', 'temperature in °C'], ['R_{25}', 'thermistor resistance at 25 °C'], ['\\beta', 'thermistor constant, typically 3000–4500 K'], ['T_K', 'temperature in kelvin (°C + 273.15)']] },
      { type: 'sim', id: 'temp-sensors', caption: 'Pick a sensor and move the temperature. Compare each curve with the straight dashed line; for the thermocouple, move the cold junction and switch compensation off.' },
      { type: 'table', head: ['Sensor', 'Output', 'Range', 'Linearity', 'Best for'],
        rows: [
          ['Thermocouple (type K)', '≈ 41 µV/°C', '−200 to 1250 °C', 'Fair; tables or polynomials', 'High temperatures, rugged and fast'],
          ['RTD (Pt100)', '+0.385 Ω/°C', '−200 to 600 °C', 'Very good', 'Accuracy and stability'],
          ['NTC thermistor', 'About −4 %/°C', '−40 to 150 °C', 'Poor (exponential)', 'Cheap, very sensitive, narrow range'],
          ['IC sensor', '10 mV/°C, 1 µA/K…', '−55 to 150 °C', 'Excellent', 'Board temperature, simple circuits'],
        ], caption: 'Typical figures; individual parts vary.' },
      { type: 'callout', kind: 'safety', title: 'Thermocouples on live equipment', md:
        'A thermocouple bead is bare metal, and its wires lead straight back to your instrument. Taped to a line-powered heater, a power transistor\'s tab or a motor winding, it can bring **line voltage to the meter and to you**. Use insulated or grounded-sheath probes, an instrument with isolated inputs rated for the job, and never attach or move a sensor on a circuit that is powered.' },
      { type: 'check', question: { type: 'numeric', q: 'Using $R_T \\approx R_0(1 + \\alpha T)$ with α = 0.00385 /°C, what is the resistance of a Pt100 at 80 °C?', answer: 130.8, unit: 'Ω', tolerance: 0.01, calc: '100*(1+3.85e-3*80)',
        explain: '$100 \\times (1 + 0.00385 \\times 80) = 100 \\times 1.308 = 130.8$ Ω. (The full platinum equation gives 130.9 Ω.)' } },

      { type: 'text', md:
        '### IC temperature sensors and fitting the signal to the converter\n\n' +
        'IC sensors come in three flavors. **Voltage-output** parts give a fixed number of millivolts per degree — commonly 10 mV/°C, and often with an offset (for example 500 mV at 0 °C) so that a single-supply part can still report temperatures below zero. **Current-output** parts (1 µA/K) suit long wires, because a current is not changed by the cable’s resistance. **Digital** parts contain their own converter and send the temperature over a serial bus (1-Wire, I²C or SPI), typically to ±0.5 °C, and several can share one pair of wires. Whatever the type, the chip measures *its own* temperature: glue or clamp it to what you care about, and keep its supply current low so it does not warm itself.\n\n' +
        'An analog sensor still has to be matched to the [[analog-to-digital converter|ADC]] that reads it. Two choices make life easy. Pick the converter’s reference so that **one step is a round number of degrees**: with a 10 mV/°C sensor and an 8-bit converter, a 2.56 V full scale gives exactly 10 mV, or 1 °C, per count. Or **amplify and shift** the signal so the range you care about fills the converter’s input: an op-amp stage that subtracts the voltage at the bottom of the range and multiplies the rest spreads, say, 20–40 °C across all the counts instead of a small corner of them. That is signal conditioning in its simplest form.' },
      { type: 'figure', svg: spanSvg(), caption: 'Amplify and shift. Connected directly, a 20 °C span of a 10 mV/°C sensor uses 20 of the converter’s 256 counts. Subtracting 0.20 V and multiplying by 12.8 spreads the same span over all of them.' },
      { type: 'formula', tex: 'T = \\frac{V_{out} - V_0}{S} \\qquad \\text{resolution} = \\frac{V_{ref}}{2^n \\, S}', caption: 'Reading a linear voltage-output sensor, and the temperature step that one ADC count represents.',
        where: [['V_{out}', 'sensor output voltage'], ['V_0', 'output at 0 °C (0 V for a plain 10 mV/°C part, 0.5 V for an offset part)'], ['S', 'sensitivity, V/°C (0.01 V/°C for 10 mV/°C)'], ['V_{ref}', 'ADC full-scale (reference) voltage'], ['n', 'number of ADC bits']] },
      { type: 'example', title: 'An offset sensor on a 10-bit converter',
        problem: 'A temperature sensor gives 500 mV at 0 °C and 10 mV/°C. It is read by a 10-bit ADC whose full scale is 3.3 V. The ADC reads 223. What is the temperature, and how big is one count in degrees?',
        steps: [
          'Voltage: $223 \\times 3.3/1024 = 0.719$ V.',
          'Temperature: $(0.719 - 0.500)/0.010 = 21.9$ °C.',
          'One count is $3.3/1024 = 3.22$ mV, which is $0.32$ °C. A 2.048 V reference would make it 0.2 °C, at the cost of a lower top temperature ($(2.048 - 0.5)/0.01 = 155$ °C, still beyond the sensor’s range).',
        ],
        answer: '**About 21.9 °C**, in steps of 0.32 °C.' },

      { type: 'text', md:
        '## Strain, force and pressure\n\n' +
        'A [[strain gauge]] is a zig-zag of thin foil glued to a part. When the part stretches, the foil gets longer and thinner and its resistance rises; when it is squeezed, the resistance falls. The fractional change is the [[gauge factor]] (about 2 for metal foil) times the strain $\\varepsilon$ — the fractional change in length, usually quoted in microstrain (µε, parts per million).\n\n' +
        'The changes are tiny: 500 µε on a 350 Ω gauge is 0.35 Ω. So gauges always sit in a [Wheatstone bridge](#lesson-wheatstone-bridge), which outputs only the **change**, followed by an [instrumentation amplifier](#lesson-instrumentation-amps) that amplifies the small difference and ignores the half-supply common-mode voltage on both bridge outputs.\n\n' +
        'More active gauges give more signal. On a bending beam, a gauge on top is stretched while one underneath is squeezed. Put them in **adjacent arms** of the bridge (a half bridge) and their effects add — while a temperature change, which moves both the same way, **cancels**. Four gauges (a full bridge) double the output again. A [[load cell]] is exactly that: a full bridge on a shaped metal block. Many pressure sensors are the same idea on a thin diaphragm.' },
      { type: 'figure', svg: strainSvg(), caption: 'A foil gauge, where two of them go on a bending beam, and how they are wired. In a half bridge the stretched and the squeezed gauge share one side of the bridge, so bending moves its middle point twice as far as one gauge would, while a temperature change leaves it where it is.' },
      { type: 'formula', tex: '\\frac{\\Delta R}{R} = GF \\cdot \\varepsilon \\quad V_{quarter} \\approx \\frac{V_{ex} \\cdot GF \\cdot \\varepsilon}{4} \\quad V_{half} \\approx \\frac{V_{ex} \\cdot GF \\cdot \\varepsilon}{2} \\quad V_{full} \\approx V_{ex} \\cdot GF \\cdot \\varepsilon', caption: 'Gauge resistance change, and the output of a quarter, half and full bridge (small strains).',
        where: [['GF', 'gauge factor (about 2 for foil gauges)'], ['\\varepsilon', 'strain: ΔL/L, e.g. 500 µε = 0.0005'], ['V_{ex}', 'bridge excitation voltage']] },
      { type: 'example', title: 'A quarter bridge and an in-amp',
        problem: 'A 350 Ω gauge with GF = 2.1 is in a quarter bridge excited at 10 V. The part sees 600 µε. Find ΔR, the bridge output and the in-amp gain needed for 1.5 V.',
        steps: [
          '$\\Delta R = GF \\cdot \\varepsilon \\cdot R = 2.1 \\times 0.0006 \\times 350 = 0.441$ Ω.',
          '$V_{out} \\approx 10 \\times 2.1 \\times 0.0006 / 4 = 3.15$ mV.',
          'Gain: $1.5\\text{ V} / 3.15\\text{ mV} \\approx 476$ — an instrumentation amplifier set to about 500.',
        ],
        answer: 'ΔR = 0.44 Ω, bridge output ≈ **3.15 mV**, gain ≈ 480–500.',
        figure: { svg: bridgeSvg(false), caption: 'The quarter bridge as given: one gauge, three fixed resistors, and an instrumentation amplifier across the two middle points.' },
        solved: { svg: bridgeSvg(true), caption: 'Less than half an ohm of change unbalances the bridge by 3.15 mV; the amplifier has to multiply that by about 476 to give 1.5 V.' } },
      { type: 'sim', id: 'strain-bridge', caption: 'Bend the beam and read the bridge. Switch from quarter to half to full and watch the output double; then raise the temperature change and compare.' },
      { type: 'check', question: { type: 'mcq', q: 'Why does a half bridge with one gauge on top of a beam and one underneath ignore a temperature change?', choices: ['Both gauges change by the same amount, and in adjacent arms equal changes cancel', 'The bridge excitation drops when it gets warm', 'The instrumentation amplifier filters out slow changes', 'Strain gauges do not change with temperature'], answer: 0,
        explain: 'Bending stretches one and squeezes the other, so their changes are opposite and the bridge output adds them. Warming changes both the same way; in adjacent arms the divider ratio stays the same, so the output does not move.' } },
      { type: 'text', md:
        '**Flow.** Squeeze a pipe into a narrow throat and the fluid must speed up there; by conservation of energy its **pressure drops** in the throat. A differential-pressure sensor across a Venturi tube or an orifice plate measures that drop. Since the drop grows with the **square** of the speed, the flow is proportional to the square root of the pressure difference — doubling the flow quadruples $\\Delta p$. Other flowmeters count the turns of a small turbine (a pulse per revolution) or measure how much a heated wire is cooled.' },
      { type: 'figure', svg: venturiSvg(), caption: 'A Venturi tube. The sensor measures the pressure difference between the wide part and the throat; because that difference grows with the square of the flow, the electronics must take a square root.' },

      { type: 'text', md:
        '## Position and motion\n\n' +
        '**Potentiometer.** The simplest position sensor: the moving part drives the wiper of a [potentiometer](#lesson-voltage-dividers), and the wiper voltage is proportional to position. Cheap and direct, but the wiper wears and gets noisy.\n\n' +
        '**LVDT.** A [[linear variable differential transformer]] has an AC-driven primary coil between two secondaries wound in opposition, and an iron core that moves with the object. Centered, the core couples equally into both secondaries and the output is zero. Moved one way, one secondary wins; the other way, the other wins with the opposite phase. A phase-sensitive detector turns that into a signed DC voltage. Nothing touches, so nothing wears — LVDTs measure micrometers for decades.' },
      { type: 'figure', svg: lvdtSvg(), caption: 'LVDT: the output amplitude grows with the core\'s distance from the center, and its phase (in step or inverted with the primary) tells which side. The detector uses the phase to turn the V-shaped amplitude into a straight line through zero.' },
      { type: 'text', md:
        '**Optical encoders.** A disk with slots turns between an LED and light sensors. An [[incremental encoder]] has one track of evenly spaced slots and **two** sensors a quarter of a slot apart, giving two square waves 90° apart — [[quadrature]] signals A and B. Which one leads tells the direction; counting every edge of both gives four counts per slot. Its weakness: after a power failure the count is lost.\n\n' +
        'An [[absolute encoder]] has one track per bit, so the position is read directly at any time. Its tracks use the [Gray code](#lesson-digital-codes): between neighboring positions only **one** bit changes. With ordinary binary, the step from 0111 to 1000 changes all four bits; sensors a hair out of line would switch at slightly different moments and the reading could jump anywhere. With Gray code the worst a misaligned sensor can do is be one step late.' },
      { type: 'sim', id: 'shaft-encoder', caption: 'Incremental mode: watch A and B and reverse the speed. Absolute mode: turn on misaligned sensors, park on the 7 → 8 boundary, and compare binary with Gray.' },
      { type: 'text', md:
        '**Hall sensors.** Pass a current through a thin slab of semiconductor in a magnetic field and the charge carriers are pushed to one side: a small voltage appears across the slab, proportional to the field and the current — the [[Hall effect]]. Hall sensors measure magnetic field directly. With a magnet on a moving part they sense position or speed (a gear tooth passing, a brushless motor\'s rotor angle), and around a conductor they measure current without touching it. Many include a comparator and give a clean on/off output.' },
      { type: 'figure', svg: hallSvg(), caption: 'The Hall effect, seen from above. The field bends the paths of the moving charges toward one edge until the voltage between the edges balances it. Reverse the field or the current and the Hall voltage reverses.' },

      { type: 'text', md:
        '## Light\n\n' +
        'A [[photodiode]] makes a current in proportion to the light falling on it — nanoamps to microamps. The neat way to read it is with a **[[transimpedance amplifier]]**: connect the photodiode to the − input of an op-amp, with a resistor $R_f$ from the output back to that input. It is the [summing amplifier](#lesson-summing-difference) with the input resistor replaced by a current source. The virtual ground holds the diode at 0 V, so its current is linear with light and does not depend on any load, and all of it flows through $R_f$.' },
      { type: 'figure', svg: tiaSvg(), caption: 'Transimpedance amplifier: the photocurrent flows through $R_f$, so the output is $I_p \\times R_f$. With 2 µA of photocurrent and $R_f$ = 1 MΩ you get 2 V.' },
      { type: 'text', md:
        'A **phototransistor** is a photodiode built into a transistor\'s base: the transistor amplifies the photocurrent by its gain, so it is much more sensitive — but slower and less linear. It suits on/off detection (slot sensors, optocouplers) rather than measurement.' },

      { type: 'text', md:
        '## Getting the signal home: the 4–20 mA loop\n\n' +
        'In a factory the sensor may be a thousand feet or more from the control room. A voltage sent that far loses some of itself in the cable and picks up interference. Industry sends a **current** instead: the [[4–20 mA current loop]]. A transmitter at the sensor sets the loop current between 4 mA (0 % of range) and 20 mA (100 %). Because the same current flows everywhere in a series loop, cable resistance does not change it; a 250 Ω resistor at the far end turns it back into 1–5 V for an ADC.\n\n' +
        'Why 4 mA and not 0? The "live zero" lets the receiver spot a fault — a broken wire reads 0 mA, clearly not a valid 0 % — and the transmitter can run its own electronics from the 4 mA that always flows. That is why most transmitters need only two wires.' },
      { type: 'figure', svg: loopSvg(), caption: 'A two-wire 4–20 mA loop. The 24 V supply, the cable and the 250 Ω receiver are all in series, so they all carry the same current.' },
      { type: 'formula', tex: 'I = 4 \\text{ mA} + 16 \\text{ mA} \\times \\frac{x - x_{min}}{x_{max} - x_{min}}', caption: 'Loop current for a measured value x on a transmitter ranged from $x_{min}$ to $x_{max}$.',
        where: [['x', 'measured value (e.g. temperature or pressure)'], ['x_{min}, x_{max}', 'the transmitter\'s range: 4 mA and 20 mA points']] },
      { type: 'example', title: 'Reading a loop',
        problem: 'A pressure transmitter is ranged 0–100 psi. The receiver measures 2.80 V across its 250 Ω resistor. What is the pressure?',
        steps: [
          'Loop current: $I = 2.80\\text{ V} / 250\\text{ Ω} = 11.2$ mA.',
          'Fraction of range: $(11.2 - 4) / 16 = 0.45$.',
          'Pressure: $0.45 \\times 100 = 45$ psi.',
        ],
        answer: '**45 psi**.',
        solved: { svg: loopScaleSvg(), caption: 'Current, voltage and pressure are three scales for the same position in the span. The live zero keeps 0 % (4 mA, 1 V) clear of a dead loop (0 mA, 0 V).' } },

      { type: 'text', md:
        '## Closing the loop: power control\n\n' +
        'Measurement is often the first half of control. A temperature controller reads its sensor, compares it with the set-point and adjusts the heater power — usually through a [thyristor or triac](#lesson-thyristors). **Phase control** switches the triac on part-way through each half-cycle, giving smooth control but chopped waveforms that cause interference. Resistive heaters with slow thermal response are better served by **[[zero-voltage switching]]**: the triac is switched only as the line voltage passes through zero, and power is set by how many whole half-cycles are on out of a group (burst firing). There is no sudden switching of current, so almost no interference.' },
      { type: 'figure', svg: powerSvg(), caption: 'The same half power delivered two ways. Phase control switches on in the middle of every half-cycle, where the voltage is at its peak. Burst firing passes whole cycles and switches only at the zero crossings.' },
      { type: 'callout', kind: 'safety', title: 'Line-voltage power control', md:
        'Triac and SCR circuits run at line voltage (120 V or 240 V), and so may the heat sink, the gate drive and the sensor wiring. Build and test them only with proper isolation (optocouplers between the controller and the power side), enclosures and fuses, and work on them unplugged. A sensor that touches a line-powered load must be insulated for that voltage.' },

      { type: 'text', md:
        '## More sensors\n\n' +
        'Sensors for motion, distance, touch and presence — ultrasonic rangers, capacitive pads, PIR detectors, MEMS accelerometers and gyroscopes — and for pressure, humidity, gas and smoke, together with how to **calibrate** any sensor for offset and gain, are in [Sensors for motion, distance and the environment](#lesson-more-sensors).' },

      { type: 'text', md: '## Build it yourself\n\nA strain-gauge bridge is a [Wheatstone bridge](#lesson-wheatstone-bridge) with four nearly equal arms. The **analog circuit builder** has a bridge ready to turn into one.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'wheatstone', height: 400 }, title: 'From a Wheatstone bridge to a gauge bridge',
        caption: 'As loaded this is an unbalanced 9 V bridge that reads −0.38 V. Turn it into the quarter bridge of the worked example above: select each part and type 10 V for V1 and 350 Ω for all four resistors, and the meter reads 0. Now give R2 the stretched gauge\'s value, 350.441 Ω (the box shows it rounded to 350.4 Ω): the meter reads 3.15 mV, as calculated. Then make R1 349.559 Ω, a second gauge in compression, and the reading doubles to 6.30 mV: a half bridge.' },

      { type: 'keypoints', items: [
        'Sensors give small, awkward signals; signal conditioning (bridge, amplifier, filter, linearization) turns them into volts an ADC can use.',
        'Thermocouples measure a hot-minus-cold junction difference and need cold-junction compensation; RTDs are accurate and near-linear (+0.385 Ω/°C for a Pt100); NTC thermistors are sensitive but non-linear; IC sensors are linear but limited to about 150 °C.',
        'Strain gauges change by $GF \\cdot \\varepsilon$; bridges convert that to millivolts, and half or full bridges both multiply the output and cancel temperature.',
        'LVDTs, incremental (quadrature) and absolute (Gray-code) encoders, Hall sensors and photodiodes with transimpedance amplifiers cover position, motion, field and light.',
        'A 4–20 mA loop carries a measurement over long cables immune to wire resistance, with a live zero that reveals broken wires.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'A thermocouple measures…', choices: ['the difference between the hot junction and the junction at the instrument terminals', 'the absolute temperature of the hot junction', 'the resistance of the junction', 'the temperature of the instrument only'], answer: 0,
        explain: 'The voltage comes from both junctions in opposition, so it depends on the temperature difference. Cold-junction compensation adds back the terminal temperature\'s contribution.' },
      { type: 'gen', exercise: 'thermocouple-cjc' },
      { type: 'gen', exercise: 'rtd-resistance' },
      { type: 'tf', q: 'An NTC thermistor\'s resistance rises as it warms up.', answer: false,
        explain: 'NTC means negative temperature coefficient: its resistance falls, steeply and non-linearly, as temperature rises. Platinum RTDs and PTC thermistors rise.' },
      { type: 'gen', exercise: 'strain-bridge-output' },
      { type: 'mcq', q: 'An incremental encoder\'s A signal rises a quarter-cycle before B. What happens if the shaft reverses?', choices: ['B rises a quarter-cycle before A', 'A and B rise together', 'Both signals stop', 'The frequency doubles'], answer: 0,
        explain: 'The sensors are a quarter of a slot apart. Reversing the motion reverses the order in which each edge reaches them, so B now leads: that is how the decoder detects direction.' },
      { type: 'mcq', q: 'Why are absolute encoder disks coded in Gray code?', choices: ['Only one bit changes between neighboring positions, so misaligned sensors cannot produce a wild reading', 'Gray code needs fewer tracks than binary', 'Gray code gives a higher resolution', 'It makes the disk cheaper to print'], answer: 0,
        explain: 'Same number of tracks, same resolution — but with a single bit changing at each boundary, a sensor that switches a little early or late can only make the reading one step out.' },
      { type: 'gen', exercise: 'current-loop-value' },
      { type: 'numeric', q: 'A photodiode delivers 3 µA into a transimpedance amplifier with $R_f$ = 470 kΩ. What is the size of the output voltage?', answer: 1.41, unit: 'V', tolerance: 0.01, calc: '3e-6*470e3',
        explain: '$V = I_p \\times R_f = 3\\text{ µA} \\times 470\\text{ kΩ} = 1.41$ V. (Its sign depends on which way around the diode is connected.)' },
      { type: 'mcq', q: 'What is the main advantage of zero-voltage switching for a heater controlled by a triac?', choices: ['The triac switches only at zero crossings, so there are no sudden current steps and almost no interference', 'It allows finer control within each half-cycle', 'It removes the need for a sensor', 'It converts AC to DC'], answer: 0,
        explain: 'Burst firing switches whole half-cycles at the zero crossing. A heater\'s slow thermal response averages the bursts, and the interference that phase control creates is avoided.' },
      { type: 'numeric', q: 'A temperature sensor IC gives 500 mV at 0 °C and 10 mV/°C. Its output reads 0.82 V. What is the temperature?', answer: 32, unit: '°C', tolerance: 0.01, calc: '(0.82-0.5)/0.01',
        explain: '$T = (V_{out} - V_0)/S = (0.82 - 0.50)/0.010 = 32$ °C.' },
    ],
  });
})();
