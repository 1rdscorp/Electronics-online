/* Lesson: Resistance and resistors */
(function () {
  'use strict';
  const K = EL.basicsKit;

  const F = EL.basicsFigs;

  /* One wire drawn as a cylinder, lying from x to x + len with its axis at height y. */
  function cyl(b, x, y, len, dia, fill) {
    const C = b.C;
    const rx = Math.max(4, dia * 0.26);
    const edge = { c: C.ink, w: 1.4 };
    b.path('M' + x + ',' + (y - dia / 2) + ' L' + (x + len) + ',' + (y - dia / 2) + ' A' + rx + ',' + dia / 2 + ' 0 0 1 ' + (x + len) + ',' + (y + dia / 2) + ' L' + x + ',' + (y + dia / 2) + ' A' + rx + ',' + dia / 2 + ' 0 0 1 ' + x + ',' + (y - dia / 2) + 'Z', Object.assign({ fill }, edge));
    b.raw('<ellipse cx="' + (x + len) + '" cy="' + y + '" rx="' + rx + '" ry="' + dia / 2 + '" style="fill:' + fill + ';stroke:' + C.ink + ';stroke-width:1.4"/>');
    b.raw('<ellipse cx="' + (x + len) + '" cy="' + y + '" rx="' + rx + '" ry="' + dia / 2 + '" style="fill:' + C.bg + ';opacity:.35"/>');
  }

  /* What sets the resistance of a wire: four wires, with R from ρL/A and the table's resistivities. */
  function wireSvg() {
    const b = F.start(720, 292, 'Four wires and their resistance. One meter of copper wire with a cross-section of 1 square millimeter: 17.2 milliohms. The same wire twice as long: 34.4 milliohms. The same length with twice the cross-section: 8.6 milliohms. The same size in nichrome: 1.1 ohms, 64 times as much');
    const C = b.C;
    const rhoCu = 1.72e-8, rhoNi = 1.1e-6;
    const R = (rho, L, mm2) => (rho * L) / (mm2 * 1e-6);
    const fmt = (r) => (r < 1 ? Number((r * 1000).toPrecision(3)) + ' mΩ' : Number(r.toPrecision(3)) + ' Ω');
    const base = R(rhoCu, 1, 1);
    const rows = [
      ['Reference', 'copper, 1 m long, 1 mm²', 1, 1, rhoCu, C.copper, ''],
      ['Twice as long', 'copper, 2 m, 1 mm²', 2, 1, rhoCu, C.copper, 'twice the resistance'],
      ['Twice the area', 'copper, 1 m, 2 mm²', 1, 2, rhoCu, C.copper, 'half the resistance'],
      ['Another material', 'nichrome, 1 m, 1 mm²', 1, 1, rhoNi, C.metal, Math.round(R(rhoNi, 1, 1) / base) + ' times as much'],
    ];
    const x0 = 196, unit = 170;
    rows.forEach(([name, what, L, A, rho, fill, note], k) => {
      const y = 58 + k * 62;
      b.text(24, y - 3, name, { a: 'l', b: 1, sz: 14 });
      b.text(24, y + 15, what, { a: 'l', sz: 12.5, c: C.muted });
      cyl(b, x0, y, unit * L, 20 * Math.sqrt(A), fill);
      b.text(700, y - 3, fmt(R(rho, L, A)), { a: 'r', b: 1, sz: 15, c: C.accent });
      if (note) b.text(700, y + 15, note, { a: 'r', sz: 12.5, c: C.muted });
    });
    // the two dimensions, marked on the reference wire
    b.arrow(x0, 82, x0 + unit, 82, { c: C.muted, both: true, w: 1.4, head: 6 });
    b.text(x0 + unit / 2, 98, 'length L', { sz: 12.5, c: C.muted });
    b.line(x0 + unit + 6, 52, x0 + unit + 34, 36, { c: C.muted, w: 1.2 });
    b.text(x0 + unit + 38, 36, 'cross-section A', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* The extension-cord example: two conductors, out and back. Solved: each conductor as a resistance. */
  function cordSvg(solved) {
    const b = F.start(680, 236, solved
      ? 'The extension cord solved: each conductor is 0.200 ohms, so the loop out and back is 0.400 ohms; with 10 amperes flowing, 2 volts are lost in each conductor and 116 of the 120 volts reach the load'
      : 'An extension cord between a 120 volt outlet and a load: two copper conductors, each 15.24 meters long with a cross-section of 1.31 square millimeters, one carrying the current out and the other carrying it back');
    const C = b.C;
    const xa = 118, xb = 562, y1 = 92, y2 = 158;
    b.box(26, 66, 92, 118, { c: C.ink, fill: C.panel, r: 8 });
    b.text(72, 121, 'outlet', { b: 1, sz: 13.5 });
    b.text(72, 140, '120 V', { sz: 13, c: C.muted });
    b.box(xb, 66, 92, 118, { c: C.ink, fill: C.panel, r: 8 });
    b.text(xb + 46, solved ? 114 : 130, 'load', { b: 1, sz: 13.5 });
    if (solved) {
      b.text(xb + 46, 134, '116 V', { b: 1, sz: 13.5, c: C.accent });
      b.text(xb + 46, 151, 'arrive', { sz: 12.5, c: C.muted });
      b.res(xa, y1, xb, y1, { len: 60 });
      b.res(xa, y2, xb, y2, { len: 60 });
      b.text(340, y1 - 16, '0.200 Ω', { b: 1, sz: 14, c: C.accent });
      b.text(340, y2 + 28, '0.200 Ω', { b: 1, sz: 14, c: C.accent });
      b.flow(210, y1, 1, 0);
      b.flow(470, y1, 1, 0);
      b.flow(470, y2, -1, 0);
      b.flow(210, y2, -1, 0);
      b.text(210, y1 - 13, '10 A', { b: 1, sz: 13, c: C.analog });
      b.text(210, y2 + 24, '10 A', { b: 1, sz: 13, c: C.analog });
      b.text(450, y1 - 13, '2 V lost', { sz: 12.5, c: C.analog, a: 'l' });
      b.text(450, y2 + 24, '2 V lost', { sz: 12.5, c: C.analog, a: 'l' });
      b.text(340, 130, 'loop: 0.200 Ω + 0.200 Ω = 0.400 Ω', { b: 1, sz: 13.5 });
      b.text(340, 222, 'at 10 A the cord itself takes 10 A × 0.400 Ω = 4 V', { sz: 12.5, c: C.muted });
    } else {
      b.line(xa, y1, xb, y1, { c: C.copper, w: 7 });
      b.line(xa, y2, xb, y2, { c: C.copper, w: 7 });
      b.arrow(xa + 4, y1 - 20, xb - 4, y1 - 20, { c: C.muted, both: true, w: 1.4, head: 6 });
      b.text(340, y1 - 30, '50 ft = 15.24 m of 16 AWG copper (1.31 mm²)', { sz: 13 });
      b.text(250, 130, 'R of one conductor = ?', { b: 1, sz: 13.5, c: C.accent });
      b.text(440, 130, 'R of the loop = ?', { b: 1, sz: 13.5, c: C.accent });
      b.text(340, y2 + 28, 'the second conductor: the same wire, bringing the current back', { sz: 12.5, c: C.muted });
    }
    return b.svg();
  }

  /* Resistance against temperature, relative to 20 °C: copper (+0.393 % per °C) and a typical NTC thermistor
   * (R = R20 · exp(B(1/T − 1/T20)) with B = 3950 K, T in kelvins). */
  function tempSvg() {
    const b = F.start(640, 286, 'Resistance against temperature from 0 to 100 degrees Celsius, compared with the value at 20 degrees. A copper wire rises in a straight line from 0.92 to 1.31 times. A thermistor falls steeply from about 2.7 times at 0 degrees to about 0.06 times at 100 degrees');
    const C = b.C;
    const P = b.plot({ x: 84, y: 40, w: 420, h: 190, x0: 0, x1: 100, y0: 0, y1: 3 });
    P.xticks([0, 20, 40, 60, 80, 100], (v) => v + ' °C');
    P.yticks([0, 1, 2, 3], (v) => (v ? v + ' ×' : '0'));
    P.axes();
    const cu = (t) => 1 + 0.00393 * (t - 20);
    const ntc = (t) => Math.exp(3950 * (1 / (t + 273.15) - 1 / 293.15));
    P.path([[0, 1], [100, 1]], { c: C.muted, w: 1.2, dash: '4 4' });
    P.curve(ntc, 0, 100, { c: C.accent, w: 2.6 });
    P.curve(cu, 0, 100, { c: C.analog, w: 2.6, n: 2 });
    b.dot(P.X(20), P.Y(1), { c: C.ink, r: 4 });
    b.text(P.X(100) + 10, P.Y(cu(100)) + 1, 'copper wire:', { a: 'l', b: 1, sz: 13, c: C.analog });
    b.text(P.X(100) + 10, P.Y(cu(100)) + 18, 'up 0.4 % per °C', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(18), P.Y(2.45), 'thermistor: falls steeply', { a: 'l', b: 1, sz: 13, c: C.accent });
    b.text(P.X(100) + 10, P.Y(ntc(100)) + 2, Number(ntc(100).toPrecision(1)) + ' × at 100 °C', { a: 'l', sz: 12.5, c: C.muted });
    b.text(84, 28, 'resistance, compared with its value at 20 °C', { a: 'l', sz: 12.5, c: C.muted });
    b.text(294, 274, 'temperature', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* Checking a resistor with an ohmmeter: left in the circuit, and with one end lifted. */
  function ohmmeterSvg() {
    const b = F.start(720, 252, 'Left: an ohmmeter across a 10 kilohm resistor R1 that is still in the circuit, with another 10 kilohm part across it; the meter reads 5 kilohms, which is wrong. Right: one end of R1 has been lifted out of the circuit, and the meter reads the true 10 kilohms');
    const C = b.C;
    const draw = (x0, title, lifted) => {
      b.panel(x0, 10, 345, 232, title);
      const x2 = x0 + 74, x1 = x0 + 164, xm = x0 + 256, yT = 76, yB = 182;
      b.res(x2, yT, x2, yB, { len: 48, c: C.muted });
      b.wire([[x2, yB], [x1, yB]]);
      b.text(x2 - 16, 124, 'R_2', { a: 'r', b: 1, sz: 14, c: C.muted });
      b.text(x2 - 16, 142, '10 kΩ', { a: 'r', sz: 12.5, c: C.muted });
      b.text(x1 + 16, 124, 'R_1', { a: 'l', b: 1, sz: 14 });
      b.text(x1 + 16, 142, '10 kΩ', { a: 'l', sz: 12.5, c: C.muted });
      if (lifted) {
        b.wire([[x2, yT], [x1 - 12, yT]]);
        b.term(x1 - 12, yT);
        b.res(x1, yT + 22, x1, yB, { len: 48 });
        b.wire([[x1, yT + 22], [x1 + 14, yT + 6]]);
        b.wire([[x1 + 14, yT + 6], [xm, yT + 6], [xm, 115]], { c: C.accent });
        b.dot(x1 + 14, yT + 6, { c: C.accent });
        b.text(x1 - 12, yT - 13, 'lifted', { b: 1, sz: 12.5, c: C.good });
      } else {
        b.wire([[x2, yT], [x1, yT]]);
        b.res(x1, yT, x1, yB, { len: 48 });
        b.wire([[x1, yT], [xm, yT], [xm, 115]], { c: C.accent });
        b.dot(x1, yT, { c: C.accent });
      }
      b.wire([[x1, yB], [xm, yB], [xm, 143]], { c: C.accent });
      b.dot(x1, yB, { c: C.accent });
      b.meter(xm, 129, 'Ω');
      b.text(xm + 22, 124, 'reads', { a: 'l', sz: 12.5, c: C.muted });
      b.text(xm + 22, 142, lifted ? '10.00 kΩ' : '5.00 kΩ', { a: 'l', b: 1, sz: 13.5, c: lifted ? C.good : C.bad });
      b.text(x0 + 172, 222, lifted ? 'all of the test current goes through R_1' : 'the test current also goes through R_2', { sz: 12.5, c: C.muted });
    };
    draw(10, 'Left in the circuit: a false reading', false);
    draw(365, 'One end lifted: the true value', true);
    return b.svg();
  }

  /* The four common kinds of resistor as they look, and the two schematic symbols. */
  function typesSvg() {
    const b = F.start(720, 232, 'Four resistors as they look: a carbon-film resistor with a tan body and four color bands, a metal-film resistor with a blue body and five bands, a wire-wound power resistor in a white cement block with its value printed on it, and a small surface-mount chip marked 472. Beside them the two schematic symbols of a resistor: a zig-zag line and a plain box');
    const C = b.C;
    b.panel(10, 10, 476, 212, 'How they look');
    const cx = (k) => 70 + k * 118.5;
    const y = 92;
    b.rbody(cx(0), y, 62, 22, ['yellow', 'violet', 'red', 'gold'], { lead: 20 });
    b.rbody(cx(1), y, 62, 22, ['yellow', 'violet', 'green', 'brown', 'brown'], { lead: 20, body: b.PAINT.sky });
    // wire-wound: a cement block with the value printed on it
    b.line(cx(2) - 52, y, cx(2) + 52, y, { c: C.metal, w: 2.6 });
    b.raw('<rect x="' + (cx(2) - 38) + '" y="' + (y - 15) + '" width="76" height="30" rx="2" style="fill:#ecebe4;stroke:' + C.ink + ';stroke-opacity:.6;stroke-width:1.4"/>');
    b.raw('<text x="' + cx(2) + '" y="' + (y + 4.5) + '" text-anchor="middle" style="font:600 12px var(--font-mono);fill:#2a2c33">5W 10ΩJ</text>');
    // chip: dark body, metal end caps, a three-digit code
    b.raw('<rect x="' + (cx(3) - 27) + '" y="' + (y - 14) + '" width="54" height="28" rx="2" style="fill:#2b2d35;stroke:' + C.ink + ';stroke-opacity:.6;stroke-width:1.4"/>');
    [-27, 17].forEach((dx) => b.raw('<rect x="' + (cx(3) + dx) + '" y="' + (y - 14) + '" width="10" height="28" rx="1.5" style="fill:' + b.PAINT.silver + ';stroke:' + C.ink + ';stroke-opacity:.6;stroke-width:1"/>'));
    b.raw('<text x="' + cx(3) + '" y="' + (y + 4.5) + '" text-anchor="middle" style="font:600 12.5px var(--font-mono);fill:#f5f5f2">472</text>');
    [['Carbon film', 'tan, 4 bands,', '±5 %'], ['Metal film', 'blue, 5 bands,', '±1 %'], ['Wire-wound', 'cement block,', 'for 5 W and up'], ['Chip', 'surface-mount,', '472 = 4.7 kΩ']].forEach(([n, l1, l2], k) => {
      b.text(cx(k), 146, n, { b: 1, sz: 13.5 });
      b.text(cx(k), 166, l1, { sz: 12.5, c: C.muted });
      b.text(cx(k), 183, l2, { sz: 12.5, c: C.muted });
    });
    b.panel(496, 10, 214, 212, 'On a schematic');
    b.res(532, 78, 674, 78, { len: 60, w: 2.2 });
    b.text(603, 60, 'R_1', { b: 1, sz: 14 });
    b.text(603, 106, '4.7 kΩ', { sz: 13, c: C.muted });
    b.text(603, 126, 'zig-zag (North America)', { sz: 12.5, c: C.muted });
    b.line(532, 172, 573, 172, { w: 2.2 });
    b.line(633, 172, 674, 172, { w: 2.2 });
    b.box(573, 161, 60, 22, { c: C.ink, w: 2.2, r: 0 });
    b.text(603, 208, 'box (international)', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* A large banded resistor with each band explained. o: {labels: what each band means, notes: which end to
   * start from, result: the value worked out, range: a second line} */
  function codeSvg(bands, o) {
    o = o || {};
    const n = bands.length;
    const H = o.labels ? (o.range ? 268 : 246) : 150;
    const b = F.start(640, H, 'A resistor with ' + n + ' color bands: ' + bands.join(', ') + (o.result ? '. ' + o.result : ''));
    const C = b.C;
    const cy = o.notes ? 86 : 62;
    const g = b.rbody(320, cy, 280, 62, bands, { lead: 70 });
    const lx = (i) => 320 + (i - (n - 1) / 2) * (n === 5 ? 112 : 132);
    const mults = ['× 1', '× 10', '× 100', '× 1 k', '× 10 k', '× 100 k', '× 1 M', '× 10 M', '× 100 M', '× 1 G'];
    bands.forEach((name, i) => {
      const c = K.color(name);
      const yb = cy + (i === 0 || i === n - 1 ? 31 : 24) + 4;
      const yl = cy + 62;
      b.wire([[g.xs[i], yb], [g.xs[i], yb + 8], [lx(i), yl - 4]], { c: C.muted, w: 1.2 });
      b.text(lx(i), yl + 12, name, { sz: 13, c: C.muted });
      if (!o.labels) return;
      const role = i < n - 2 ? ['1st digit', '2nd digit', '3rd digit'][i] : i === n - 2 ? 'multiplier' : 'tolerance';
      const val = i < n - 2 ? String(c.digit) : i === n - 2 ? (c.mult < 0 ? '× ' + Math.pow(10, c.mult) : mults[c.mult]) : '±' + c.tol + ' %';
      b.text(lx(i), yl + 40, val, { b: 1, sz: 20, c: i < n - 2 ? C.ink : i === n - 2 ? C.analog : C.accent });
      b.text(lx(i), yl + 59, role, { sz: 12.5, c: C.muted });
    });
    if (o.notes) {
      b.text(g.xs[0], 26, 'read from this end: the bands are bunched here', { sz: 12.5, c: C.muted });
      b.arrow(g.xs[0], 34, g.xs[0], cy - 35, { c: C.muted, w: 1.4, head: 6 });
      b.text(g.xs[n - 1] + 30, 26, 'tolerance band, set apart', { sz: 12.5, c: C.muted });
      b.arrow(g.xs[n - 1], 34, g.xs[n - 1], cy - 35, { c: C.muted, w: 1.4, head: 6 });
    }
    if (o.result) b.text(320, cy + 62 + 92, o.result, { b: 1, sz: 15.5 });
    if (o.range) b.text(320, cy + 62 + 115, o.range, { sz: 13.5, c: C.accent, b: 1 });
    return b.svg();
  }

  /* Tolerance as a range, and the E12 values with their ±10 % ranges on a logarithmic scale. */
  function tolSvg() {
    const b = F.start(720, 268, 'Top: the range of a 4.7 kilohm resistor with 5 percent tolerance, from 4465 to 4935 ohms around the marked 4700 ohms. Bottom: the twelve values of the E12 series from 10 to 82, and 100, on a logarithmic scale, each with a bar from 10 percent below to 10 percent above; neighboring bars just meet');
    const C = b.C;
    b.text(24, 26, 'One resistor marked 4.7 kΩ ±5 %: the real value is somewhere in this range', { a: 'l', b: 1, sz: 13.5 });
    const X1 = (v) => 60 + ((v - 4400) / 600) * 600;
    b.line(X1(4400), 84, X1(5000), 84, { c: C.ink, w: 1.6 });
    [4400, 4500, 4600, 4700, 4800, 4900, 5000].forEach((v) => {
      b.line(X1(v), 84, X1(v), 89, { c: C.ink, w: 1.4 });
      b.text(X1(v), 105, v + ' Ω', { sz: 12, c: C.muted });
    });
    b.box(X1(4465), 60, X1(4935) - X1(4465), 18, { c: C.accent, fill: C.accent, op: 0.18, r: 3, w: 1.8 });
    b.line(X1(4700), 54, X1(4700), 84, { c: C.accent, w: 2.4 });
    b.text(X1(4700), 49, 'marked: 4700 Ω', { b: 1, sz: 12.5, c: C.accent });
    b.text(X1(4465) - 6, 73, '−5 %: 4465 Ω', { a: 'r', sz: 12.5, c: C.muted });
    b.text(X1(4935) + 6, 73, '+5 %: 4935 Ω', { a: 'l', sz: 12.5, c: C.muted });
    b.line(24, 122, 696, 122, { c: C.line, w: 1 });
    b.text(24, 148, 'The E12 series: each value with its ±10 % range. Neighbors just meet, so no value is left out', { a: 'l', b: 1, sz: 13.5 });
    const lg = (v) => Math.log(v) / Math.LN10;
    const X2 = (v) => 46 + ((lg(v) - lg(8.8)) / (lg(112) - lg(8.8))) * 640;
    const ya = 220;
    b.line(X2(8.8), ya, X2(112), ya, { c: C.ink, w: 1.6 });
    [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82, 100].forEach((v, k) => {
      const y = k % 2 ? 176 : 194;
      b.box(X2(v * 0.9), y, X2(v * 1.1) - X2(v * 0.9), 13, { c: C.accent, fill: C.accent, op: 0.18, r: 3, w: 1.4 });
      b.line(X2(v), y, X2(v), ya + 5, { c: C.accent, w: 1.6 });
      b.text(X2(v), ya + 21, String(v), { b: 1, sz: 13, c: v === 100 ? C.muted : C.ink });
    });
    b.text(X2(100), ya + 38, '(next decade)', { sz: 12, c: C.muted });
    return b.svg();
  }

  /* A variable resistor, and its two ways of use. */
  function potSvg() {
    const b = F.start(720, 262, 'Left: a variable resistor, a resistive track between end terminals 1 and 3 with a sliding wiper, terminal 2, touching it. Middle: used as a potentiometer, the whole track across a 9 volt battery and the output taken between the wiper and the bottom end, anything from 0 to 9 volts. Right: used as a rheostat, only one end and the wiper connected, in series with a lamp, to set the current');
    const C = b.C;
    // the part
    b.panel(10, 10, 224, 242, 'The part');
    b.box(44, 122, 156, 16, { c: C.analog, fill: C.analog, op: 0.3, r: 3, w: 1.8 });
    b.text(122, 160, 'resistive track', { sz: 12.5, c: C.muted });
    [[44, '1'], [200, '3']].forEach(([x, t]) => {
      b.wire([[x, 130], [x, 196]]);
      b.term(x, 200);
      b.text(x, 224, t, { b: 1, sz: 14 });
    });
    b.arrow(142, 78, 142, 121, { c: C.accent, w: 2.6, head: 10 });
    b.term(142, 74, { c: C.accent });
    b.text(142, 60, '2', { b: 1, sz: 14, c: C.accent });
    b.text(160, 96, 'wiper', { a: 'l', b: 1, sz: 13, c: C.accent });
    b.arrow(92, 100, 126, 100, { c: C.muted, both: true, w: 1.4, head: 6 });
    b.text(88, 104, 'slides', { a: 'r', sz: 12.5, c: C.muted });
    // potentiometer
    b.panel(244, 10, 232, 242, 'Potentiometer: 3 terminals');
    let xS = 290, xR = 372, yT = 70, yB = 218, ym = 144;
    b.wire([[xS, ym - 22], [xS, yT], [xR, yT]]);
    b.wire([[xR, yB], [xS, yB], [xS, ym + 22]]);
    b.bat(xS, ym - 22, xS, ym + 22);
    b.text(xS - 22, ym + 5, '9 V', { a: 'r', b: 1, sz: 13.5 });
    b.res(xR, yT, xR, yB, { len: 78, c: C.analog });
    b.text(xR - 14, yT + 16, '3', { a: 'r', b: 1, sz: 13 });
    b.text(xR - 14, yB - 8, '1', { a: 'r', b: 1, sz: 13 });
    b.arrow(424, 124, xR + 10, 124, { c: C.accent, w: 2.2, head: 9 });
    b.term(428, 124, { c: C.accent });
    b.text(428, 108, '2', { b: 1, sz: 13, c: C.accent });
    b.wire([[xR, yB], [428, yB]]);
    b.dot(xR, yB);
    b.term(428, yB);
    b.arrow(428, yB - 12, 428, 138, { c: C.accent, both: true, w: 1.4, head: 6 });
    b.text(438, 168, 'output', { a: 'l', b: 1, sz: 12.5, c: C.accent });
    b.text(438, 185, '0 to', { a: 'l', sz: 12.5, c: C.muted });
    b.text(438, 201, '9 V', { a: 'l', sz: 12.5, c: C.muted });
    b.text(360, 242, 'picks off part of a voltage', { sz: 12.5, c: C.muted });
    // rheostat
    b.panel(486, 10, 224, 242, 'Rheostat: 2 terminals');
    xS = 528;
    const xLamp = 676;
    yT = 106;
    b.wire([[xS, ym - 22], [xS, yT], [552, yT]]);
    b.res(552, yT, 632, yT, { len: 64, c: C.analog });
    b.term(636, yT);
    b.text(556, yT - 12, '1', { b: 1, sz: 13 });
    b.text(636, yT + 22, '3', { b: 1, sz: 13 });
    b.text(636, yT + 38, 'unused', { sz: 12, c: C.muted });
    b.arrow(606, 68, 606, yT - 9, { c: C.accent, w: 2.2, head: 9 });
    b.text(594, 62, '2', { b: 1, sz: 13, c: C.accent });
    b.wire([[606, 68], [606, 58], [xLamp, 58], [xLamp, ym + 22 - 14]]);
    b.wire([[xLamp, ym + 22 + 14], [xLamp, yB], [xS, yB], [xS, ym + 22]]);
    b.bat(xS, ym - 22, xS, ym + 22);
    b.lamp(xLamp, ym + 22, { on: true, r: 13 });
    b.text(xLamp - 30, ym + 27, 'lamp', { a: 'r', sz: 12.5, c: C.muted });
    b.text(598, 242, 'sets the current in a loop', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  EL.lesson({
    id: 'resistance-and-resistors',
    subcategory: 'basics',
    title: 'Resistance and resistors',
    summary: 'Why materials resist current, what sets the resistance of a wire, and how to read, choose and check real resistors.',
    level: 'beginner',
    minutes: 35,
    sims: ['resistor-colour-chart'],
    objectives: [
      'Explain resistance as collisions between drifting electrons and the atoms of a conductor',
      'Use $R = \\rho L / A$ for the resistance of a wire',
      'Recognize the main types of fixed and variable resistor',
      'Read 4- and 5-band color codes and work out the tolerance range',
      'Tell a potentiometer from a rheostat, and know how resistors usually fail',
    ],
    references: [
      { book: 'grob', where: 'Chapter 2, Resistors (2–1 to 2–6); Chapter 11, Conductors and Insulators (11–8 wire resistance, 11–9 temperature coefficient)' },
      { book: 'floyd', where: 'Chapter 2, Voltage, Current, and Resistance (2–5 Resistance, including the color code and wire resistance)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.5 Resistance, Resistivity, Conductivity); Chapter 3, Basic Electronic Circuit Components (3.5 Resistors, 3.5.3 Reading Resistor Labels to 3.5.7 Potentiometer Characteristics)' },
    ],
    tags: ['resistance', 'resistor', 'color code', 'resistivity', 'tolerance', 'potentiometer', 'rheostat'],
    blocks: [
      {
        type: 'text',
        md:
          'Every material opposes current a little — or a lot. Copper wire barely notices a few amperes; the thin coil in a toaster glows red-hot with the same current. ' +
          'That opposition is **[[resistance]]**, and the parts made to provide a known amount of it are **resistors** — the most common component in electronics.',
      },
      {
        type: 'text',
        md:
          '## Where resistance comes from\n\n' +
          'Inside a metal, the free electrons drift through a regular lattice of atoms that are constantly vibrating. ' +
          'Every so often an electron collides with one and loses the energy it picked up from the field. It then accelerates again, collides again, and so on. ' +
          'Each collision turns some electrical energy into **heat** — the lattice vibrates harder. The more collisions a material causes, the higher its resistance.',
      },
      {
        type: 'sim',
        id: 'electron-drift',
        params: { V: 2, hot: true },
        title: 'A hot wire: more vibration, more collisions',
        caption: 'This copy starts with **Hot wire** switched on: the atoms vibrate harder, electrons collide more often, and the drift — the current — drops for the same voltage. Switch it off to compare.',
      },
      {
        type: 'text',
        md:
          'Resistance is measured in **[[ohm|ohms]]** (Ω). A component has a resistance of 1 Ω if a voltage of 1 V across it drives a current of 1 A through it. ' +
          'Sometimes it is handier to talk about how easily current flows: that is [[conductance]], $G = 1/R$, measured in siemens (S).',
      },
      {
        type: 'text',
        md:
          '## The resistance of a wire\n\n' +
          'For a wire or any uniform bar of material, three things decide the resistance: what it is made of, how **long** it is, and how **thick** it is. ' +
          'Twice the length means twice as many collisions on the way through; twice the cross-section is like opening a second lane alongside the first.',
      },
      { type: 'figure', svg: wireSvg(), caption: 'Resistance grows with length and shrinks with cross-sectional area, and the material sets the scale: the same size of wire in nichrome has 64 times the resistance of copper. The values come from the formula and the table below.' },
      {
        type: 'formula',
        tex: 'R = \\frac{\\rho \\, L}{A}',
        caption: 'Resistance of a uniform conductor.',
        where: [
          ['R', 'resistance, in ohms (Ω)'],
          ['\\rho', 'resistivity of the material, in ohm-meters (Ω·m) — a property of the material alone'],
          ['L', 'length, in meters (m)'],
          ['A', 'cross-sectional area, in square meters (m²); 1 mm² = 10⁻⁶ m²'],
        ],
      },
      {
        type: 'table',
        head: ['Material', 'Resistivity ρ at 20 °C (Ω·m)', 'Typical use'],
        rows: [
          ['Silver', '$1.6 \\times 10^{-8}$', 'contacts, high-end connectors'],
          ['Copper', '$1.72 \\times 10^{-8}$', 'almost all wiring and PCB tracks'],
          ['Aluminum', '$2.8 \\times 10^{-8}$', 'overhead power lines'],
          ['Nichrome', '$1.1 \\times 10^{-6}$', 'heating elements, wire-wound resistors'],
          ['Carbon (graphite)', 'about $3.5 \\times 10^{-5}$', 'carbon resistors, brushes'],
          ['Glass, rubber, PVC', '$10^{10}$ to $10^{15}$ and more', 'insulators'],
        ],
        caption: '[[Resistivity]] spans more than twenty powers of ten — from the best conductors to the best insulators.',
      },
      {
        type: 'example',
        title: 'An extension cord',
        problem: 'A 50 ft (15.24 m) extension cord has two 16 AWG copper conductors; a 16 AWG wire has a cross-section of 1.31 mm². What is the resistance of one conductor, and of the whole loop (out and back)?',
        steps: [
          'The formula needs meters and square meters, whatever units the cord is sold in. The length is 15.24 m; the area is 1.31 mm² = $1.31 \\times 10^{-6}$ m².',
          'One conductor: $R = \\rho L / A = (1.72 \\times 10^{-8} \\times 15.24) / (1.31 \\times 10^{-6})$ = **0.200 Ω**.',
          'Current goes out along one conductor and back along the other, so the loop is 100 ft of copper, twice the resistance: 2 × 0.200 = **0.400 Ω**.',
          'Small — but with 10 A flowing, Ohm’s law (next lesson) shows a loss of 4 V along the cord — a noticeable slice of a 120 V outlet.',
        ],
        answer: 'About 0.20 Ω per conductor, 0.40 Ω for the loop.',
        figure: { svg: cordSvg(false), caption: 'The cord has two conductors: the current goes out along one and comes back along the other.' },
        solved: { svg: cordSvg(true), caption: 'Each conductor acts as a small resistor in series with the load, so the two add. At 10 A they take 4 V between them.' },
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Temperature matters',
        md:
          'In metals, resistance **rises** with temperature (the lattice vibrates harder, so collisions are more frequent) — a lamp filament has roughly ten times more resistance when glowing than when cold. ' +
          'Carbon and semiconductors behave the other way: their resistance **falls** as they warm up. Thermistors exploit this to measure temperature.',
      },
      { type: 'figure', svg: tempSvg(), caption: 'Both curves are measured against the resistance at 20 °C (the dot). Copper climbs gently, about 0.4 % for every degree. A thermistor of the common kind (NTC) is made to do the opposite, and strongly: its resistance falls to a fraction between a cold day and boiling water, which makes it a good temperature sensor.' },
      {
        type: 'text',
        md:
          '## Kinds of resistor\n\n' +
          'A resistor is just a controlled piece of resistive material with two leads. How it is made decides its accuracy, noise, size and how much heat it can survive:',
      },
      {
        type: 'table',
        head: ['Type', 'How it is made', 'Where you meet it'],
        rows: [
          ['Carbon composition', 'carbon powder and binder pressed into a rod', 'old equipment; survives short surges'],
          ['Carbon film', 'thin carbon layer on a ceramic rod, spiral-cut to value', 'cheap general-purpose, ±5 %'],
          ['Metal film', 'thin nickel-chromium layer, laser-trimmed', 'precise and low-noise, ±1 % or better'],
          ['Wire-wound', 'resistance wire wound on a ceramic former, often in a cement or metal case', 'high power (several watts and up)'],
          ['Surface-mount chip', 'thick or thin film printed on a tiny ceramic block', 'almost every modern circuit board'],
          ['Thermistor, LDR', 'materials whose resistance changes with temperature or light', 'sensors'],
        ],
      },
      { type: 'figure', svg: typesSvg(), caption: 'The four kinds you will meet most, and the two symbols that stand for any of them on a schematic. The symbol says nothing about how the part is made; the type and rating are given in the parts list.' },
      {
        type: 'text',
        md:
          '## The resistor color code\n\n' +
          'Small leaded resistors are too small to print a value on, so the value is painted on as colored bands. Hold the resistor so the bands bunched near one end are on the **left**; the tolerance band, set slightly apart, is on the right.\n\n' +
          '* **4 bands:** digit, digit, multiplier, tolerance.\n' +
          '* **5 bands:** digit, digit, digit, multiplier, tolerance (used for 1 % and better parts).\n\n' +
          'The value is the digits written side by side, multiplied by the multiplier.',
      },
      {
        type: 'table',
        head: ['Color', 'Digit', 'Multiplier', 'Tolerance'],
        rows: [
          ['black', '0', '× 1', '—'],
          ['brown', '1', '× 10', '±1 %'],
          ['red', '2', '× 100', '±2 %'],
          ['orange', '3', '× 1 k', '—'],
          ['yellow', '4', '× 10 k', '—'],
          ['green', '5', '× 100 k', '±0.5 %'],
          ['blue', '6', '× 1 M', '±0.25 %'],
          ['violet', '7', '× 10 M', '±0.1 %'],
          ['gray', '8', '× 100 M', '±0.05 %'],
          ['white', '9', '× 1 G', '—'],
          ['gold', '—', '× 0.1', '±5 %'],
          ['silver', '—', '× 0.01', '±10 %'],
          ['no band', '—', '—', '±20 %'],
        ],
        caption: 'The digits follow the order of the rainbow, with black and brown in front and gray and white at the end. The multiplier is simply "add that many zeros".',
      },
      { type: 'figure', svg: codeSvg(['yellow', 'violet', 'red', 'gold'], { labels: true, notes: true, result: '47 × 100 = 4700 Ω = 4.7 kΩ ±5 %' }), caption: 'Reading a 4-band resistor: yellow (4) and violet (7) give the digits 47, red multiplies by 100, and gold promises ±5 %.' },
      {
        type: 'sim',
        id: 'resistor-color-code',
        title: 'Resistor color code chart',
        caption: 'Pick one color in each column of the chart, or click a band on the drawing to step its color, and read the value. Or type a value such as `4k7` and press **Set bands**. The buttons at the top switch between 3, 4, 5 and 6 bands.',
      },
      {
        type: 'text',
        md:
          '## Tolerance and preferred values\n\n' +
          'No factory makes resistors of exactly 4700 Ω. The **[[tolerance]]** band promises how far the real value may be from the marked one: a 4.7 kΩ ±5 % resistor may be anything from 4465 Ω to 4935 Ω.\n\n' +
          'Because of this spread there is no point making every possible value. Resistors come in **[[preferred values]]** spaced so that the tolerance ranges just about touch: the E12 series (10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82 and their multiples of ten) for ±10 %, E24 for ±5 %, E96 for ±1 %.',
      },
      { type: 'figure', svg: tolSvg(), caption: 'Top: what a ±5 % band means for a resistor marked 4.7 kΩ. Bottom: why the E12 values look so odd. Each is about 1.2 times the one before, so the ±10 % ranges of neighbors just meet (the scale is logarithmic: equal steps are equal ratios).' },
      {
        type: 'example',
        title: 'A precision resistor',
        problem: 'A 5-band resistor reads brown – black – black – red – brown. Find its value and the range it is guaranteed to be within.',
        steps: [
          'Three digit bands: brown 1, black 0, black 0 → **100**.',
          'Multiplier: red → × 100. Value = 100 × 100 = **10,000 Ω = 10 kΩ**.',
          'Tolerance: brown → ±1 % → ±100 Ω.',
          'Range: 10 kΩ − 100 Ω = **9.9 kΩ** up to 10 kΩ + 100 Ω = **10.1 kΩ**.',
        ],
        answer: '10 kΩ ±1 %, i.e. between 9.9 kΩ and 10.1 kΩ.',
        figure: { svg: codeSvg(['brown', 'black', 'black', 'red', 'brown']), caption: 'The resistor of the example. The four bands on the left are bunched together; the last one stands apart.' },
        solved: { svg: codeSvg(['brown', 'black', 'black', 'red', 'brown'], { labels: true, result: '100 × 100 = 10,000 Ω = 10 kΩ ±1 %', range: '±1 % of 10 kΩ is ±100 Ω: anywhere from 9.9 kΩ to 10.1 kΩ' }), caption: 'Five bands: three digits, then the multiplier, then the tolerance.' },
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A resistor is banded orange – orange – brown – gold. What is it?',
          figure: K.resistorSvg(['orange', 'orange', 'brown', 'gold'], { max: 300 }),
          choices: ['33 Ω ±5 %', '330 Ω ±5 %', '3.3 kΩ ±5 %', '331 Ω ±1 %'],
          answer: 1,
          explain: 'Orange 3, orange 3 → 33; brown multiplier × 10 → **330 Ω**; gold → ±5 %.',
        },
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Codes on chip resistors',
        md:
          'Surface-mount resistors use digits instead of colors: the last digit is the number of zeros. `472` = 47 followed by 2 zeros = 4700 Ω; `1003` = 100 kΩ (four-digit code, 1 %). ' +
          'An **R** marks the decimal point: `4R7` = 4.7 Ω. A part marked `0` or `000` is a zero-ohm link — just a jumper.',
      },
      {
        type: 'text',
        md:
          '## Variable resistors\n\n' +
          'A variable resistor has a resistive **track** and a sliding contact, the **wiper**, that can be moved along it. How it is wired decides its job:',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Potentiometer (3 terminals)',
            md:
              'Both ends of the track are connected across a voltage and the output is taken from the wiper. Turning the knob picks off any fraction of the voltage — a volume control, for example. ' +
              'See the [[potentiometer]] glossary entry and the [voltage-divider lesson](#lesson-voltage-dividers).',
          },
          {
            title: 'Rheostat (2 terminals)',
            md:
              'Only one end and the wiper are used, so the part is simply a resistance you can adjust, put in series to **control the current** — for example to dim a lamp or set a motor speed. ' +
              'Rheostats for large currents are often wire-wound.',
          },
        ],
      },
      { type: 'figure', svg: potSvg(), caption: 'One part, two jobs. As a potentiometer the whole track sits across the voltage and the wiper picks off a share of it. As a rheostat only the piece of track between terminal 1 and the wiper is in the loop, so sliding the wiper changes the resistance and with it the lamp current.' },
      {
        type: 'text',
        md:
          'Small screwdriver-adjusted versions mounted on a board are called **trimmers** or presets: they are set once during calibration and then left alone.\n\n' +
          '## Power rating and failures\n\n' +
          'A resistor turns electrical energy into heat, and it must be able to get rid of that heat. Its **[[power rating]]** — ⅛ W, ¼ W, ½ W, 1 W and up — depends mainly on its physical size. ' +
          'You will learn to calculate the power in the [power lesson](#lesson-power-and-energy); for now, remember that a bigger body survives more heat.\n\n' +
          'When a resistor is overloaded it gets hot, its value drifts, it may discolor or crack — and it usually ends up **[[open circuit|open]]** (infinite resistance) rather than shorted.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Checking a resistor with an ohmmeter',
        md:
          'Measure resistance only with the circuit **switched off** (and any large capacitors discharged): an ohmmeter uses its own small battery, and outside voltage gives false readings or damages the meter. ' +
          'Lift one end of the resistor out of the circuit if you can — otherwise other parts in parallel with it change the reading. And keep your fingers off both probe tips on high values: your body is a resistor too!',
      },
      { type: 'figure', svg: ohmmeterSvg(), caption: 'Why one end is lifted. The ohmmeter sends its own small test current through whatever joins its two probes. With the resistor still in the circuit some of that current takes the other path, and the reading comes out low. With one end free, the resistor is the only path.' },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 2.2 kΩ resistor has a ±10 % tolerance. What is the **highest** resistance it could have and still be within specification?',
          answer: 2420,
          unit: 'Ω',
          tolerance: 0.005,
          calc: [{ expr: '2.2e3*10/100', label: '10 % of 2.2 kΩ', unit: 'Ω' }, { expr: '2.2e3+Ans', label: 'Highest value' }],
          explain: '10 % of 2.2 kΩ is 220 Ω, so the allowed range is 1980 Ω to **2420 Ω** (2.42 kΩ).',
        },
      },
      {
        type: 'keypoints',
        items: [
          'Resistance comes from collisions between drifting electrons and the vibrating atoms of a material; it turns electrical energy into heat.',
          'Unit: the ohm (Ω). Conductance $G = 1/R$ is measured in siemens.',
          'For a wire $R = \\rho L / A$: longer → more resistance, thicker → less, and the material sets ρ.',
          'Metals have more resistance when hot; carbon and semiconductors have less.',
          'Color code: 4-band = 2 digits + multiplier + tolerance; 5-band = 3 digits + multiplier + tolerance. Gold and silver multipliers are × 0.1 and × 0.01.',
          'Tolerance gives the allowed spread; preferred values (E12, E24, E96) are spaced to match it.',
          'Potentiometer: 3 terminals, divides a voltage. Rheostat: 2 terminals, controls a current.',
          'Overloaded resistors usually fail open. Measure resistance only with the power off.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'At the level of atoms, what causes the resistance of a metal?',
        choices: [
          'Free electrons colliding with the vibrating atoms of the lattice',
          'A shortage of free electrons in all metals',
          'Protons flowing against the electrons',
          'Electrons being destroyed as they flow',
        ],
        answer: 0,
        explain: 'Drifting electrons keep colliding with the lattice atoms, handing over energy that becomes heat. Charge is never destroyed, and protons stay in place.',
      },
      {
        type: 'mcq',
        q: 'A copper wire is replaced by one of the same material that is **twice as long** and has **twice the cross-sectional area**. Its resistance is…',
        choices: ['four times as large', 'twice as large', 'the same', 'half as large'],
        answer: 2,
        explain: '$R = \\rho L / A$: doubling L doubles R, doubling A halves it. The two effects cancel, so R is unchanged.',
      },
      {
        type: 'tf',
        q: 'The resistance of a tungsten lamp filament is higher when it is glowing than when it is cold.',
        answer: true,
        explain: 'Metals have a positive temperature coefficient: hotter lattice, more collisions, more resistance. A glowing filament has roughly ten times its cold resistance.',
      },
      {
        type: 'mcq',
        q: 'What is the value of a resistor banded **brown – black – orange – gold**?',
        figure: K.resistorSvg(['brown', 'black', 'orange', 'gold'], { max: 300 }),
        choices: ['10 kΩ ±5 %', '1 kΩ ±5 %', '103 Ω ±5 %', '100 kΩ ±10 %'],
        answer: 0,
        explain: 'Brown 1, black 0 → 10; orange → × 1000; so 10 × 1000 = **10 kΩ**; gold → ±5 %.',
      },
      {
        type: 'match',
        q: 'Match each band color with its meaning **as a multiplier**.',
        pairs: [['black', '× 1'], ['red', '× 100'], ['yellow', '× 10 k'], ['gold', '× 0.1'], ['silver', '× 0.01']],
        explain: 'A multiplier band means "add that many zeros": black 0 zeros, red 2, yellow 4. Gold and silver divide by 10 and by 100, for values under 10 Ω.',
      },
      {
        type: 'numeric',
        q: 'A 470 Ω ±5 % resistor is measured. What is the **lowest** reading that is still within tolerance?',
        answer: 446.5,
        unit: 'Ω',
        tolerance: 0.002,
        calc: [{ expr: '470*5/100', label: '5 % of 470 Ω', unit: 'Ω' }, { expr: '470-Ans', label: 'Lowest value' }],
        explain: '5 % of 470 Ω = 23.5 Ω, so the range is **446.5 Ω** to 493.5 Ω.',
      },
      {
        type: 'multi',
        q: 'Which statements about variable resistors are correct? (choose all that apply)',
        choices: [
          'A potentiometer uses all three terminals to give an adjustable fraction of a voltage',
          'A rheostat uses two terminals and is placed in series to control current',
          'A trimmer is adjusted once to calibrate a circuit',
          'A rheostat must always be wire-wound',
        ],
        answer: [0, 1, 2],
        explain: 'Potentiometers divide a voltage; rheostats (two terminals) set a current; trimmers are set-and-forget. Rheostats for high current are often wire-wound, but they do not have to be.',
      },
      {
        type: 'mcq',
        q: 'A ¼ W resistor in an old amplifier is brown and cracked. What is the most likely reading on an ohmmeter (power off, one end lifted)?',
        choices: ['0 Ω (shorted)', 'Infinite resistance (open)', 'Exactly the marked value', 'A negative value'],
        answer: 1,
        explain: 'Overheated resistors almost always fail open. A discolored part should be replaced — and the reason it overheated should be found.',
      },
      {
        type: 'order',
        q: 'Put these materials in order of resistivity, from **lowest** (best conductor) to **highest**.',
        items: ['Silver', 'Copper', 'Aluminum', 'Nichrome', 'Glass'],
        explain: 'Silver ($1.6 \\times 10^{-8}$) < copper ($1.72 \\times 10^{-8}$) < aluminum ($2.8 \\times 10^{-8}$) < nichrome ($1.1 \\times 10^{-6}$) ≪ glass (above $10^{10}$ Ω·m).',
      },
      { type: 'gen', exercise: 'color-code-decode' },
    ],
  });
})();
