/* Lesson: Sensors for motion, distance and the environment (Analog → Conversion, Stage 8). */
(function () {
  'use strict';
  const K = EL.signalsKit;
  const F = K.fig;
  const minus = (v) => String(v).replace('-', '−');

  // Two-point calibration: the sensor's line against the ideal one, and the error (reading − true) magnified.
  function calibrationSvg() {
    const read = (t) => 1.2 + 0.969 * t; // reads 1.2 in ice water and 98.1 in boiling water
    const b = F(760, 318, 'Left: a graph of sensor reading against true temperature. This sensor reads 1.2 in ice water and 98.1 in boiling water, so its line lies very close to the ideal line of slope one. Right: the error, reading minus true value, magnified: plus 1.2 degrees at 0 degrees, the offset, falling steadily to minus 1.9 degrees at 100 degrees because the slope is 0.969 instead of 1. After the correction, true equals reading minus 1.2, divided by 0.969, the error is zero everywhere');
    const C = b.C;
    b.panel(8, 8, 368, 302, 'Reading against true value');
    b.panel(384, 8, 368, 302, 'The error, magnified');
    const P = b.plot({ x: 66, y: 60, w: 286, h: 186, x0: 0, x1: 100, y0: 0, y1: 108 });
    P.xticks([0, 25, 50, 75, 100]);
    P.yticks([0, 25, 50, 75, 100]);
    P.axes();
    P.path([[0, 0], [100, 100]], { c: C.muted, w: 1.8, dash: '6 4' });
    P.path([[0, read(0)], [100, read(100)]], { c: C.analog, w: 2.6 });
    [[0, 'ice water: reads 1.2'], [100, 'boiling water: reads 98.1']].forEach(([t, lab], i) => {
      b.circle(P.X(t), P.Y(read(t)), 5, { c: C.accent, w: 2.2, fill: C.bg });
      b.text(i ? P.X(95) : P.X(15), i ? P.Y(103) : P.Y(5), lab, { a: i ? 'r' : 'l', sz: 12.5, b: 1, c: C.accent });
    });
    b.text(P.X(52), P.Y(70), 'this sensor', { sz: 12.5, a: 'r', b: 1, c: C.analog });
    b.text(P.X(60), P.Y(46), 'ideal (dashed)', { sz: 12.5, a: 'l', c: C.muted });
    b.text(P.X(100), 284, 'true temperature (°C)', { sz: 12.5, a: 'r' });
    b.text(66, 50, 'sensor reading (°C)', { sz: 12.5, a: 'l' });
    const Q = b.plot({ x: 446, y: 60, w: 286, h: 186, x0: 0, x1: 100, y0: -3, y1: 3 });
    Q.xticks([0, 25, 50, 75, 100]);
    Q.yticks([-2, -1, 0, 1, 2], (v) => (v > 0 ? '+' + v : minus(v)));
    Q.axes();
    Q.path([[0, 0], [100, 0]], { c: C.accent, w: 2.6 });
    Q.path([[0, read(0)], [100, read(100) - 100]], { c: C.analog, w: 2.6 });
    b.circle(Q.X(0), Q.Y(read(0)), 5, { c: C.accent, w: 2.2, fill: C.bg });
    b.circle(Q.X(100), Q.Y(read(100) - 100), 5, { c: C.accent, w: 2.2, fill: C.bg });
    b.text(Q.X(4), Q.Y(2.1), 'offset: +1.2 at zero', { sz: 12.5, a: 'l', b: 1, c: C.analog });
    b.text(Q.X(4), Q.Y(-2.3), 'gain error: the slope is 0.969, not 1', { sz: 12.5, a: 'l', b: 1, c: C.analog });
    b.text(Q.X(97), Q.Y(0) - 9, 'after the correction', { sz: 12.5, a: 'r', b: 1, c: C.accent });
    b.text(446, 50, 'reading − true value (°C)', { sz: 12.5, a: 'l' });
    b.text(Q.X(100), 284, 'true = (reading − 1.2) / 0.969', { sz: 13, a: 'r', b: 1, c: C.accent });
    return b.svg();
  }

  // Infrared triangulation: the reflected spot lands on a different part of the detector for a near and a far target.
  function triangulationSvg() {
    const b = F(760, 306, 'An infrared triangulation sensor. An LED sends a beam straight out; a lens beside it, a short distance below, images the bright spot on the target onto a position-sensitive detector. For a near target the image falls far from the center of the detector, for a target twice as far away it falls half as far from the center. Right: the output voltage of a typical sensor falls as one over the distance, from 2.4 volts at 10 centimeters to 0.3 volts at 80 centimeters');
    const C = b.C;
    b.panel(8, 8, 470, 290, 'The spot’s image moves as the target moves');
    b.panel(486, 8, 266, 290, 'Output against distance');
    const xl = 124, xd = 72, yb = 96, yl = 196; // lens plane, detector plane, beam height, lens height
    const f = xl - xd, base = yl - yb;
    b.rect(46, 60, 78, 196, { fill: C.panel, c: C.ink, w: 1.8, r: 6 });
    // emitter and beam
    b.diode(60, yb, 104, yb, { fill: 'var(--c-glow)' });
    b.text(82, 80, 'IR LED', { sz: 12.5, c: C.muted });
    const xn = 274, xf = 424;
    b.line(xl, yb, xn, yb, { c: C.warn, w: 2.4 });
    b.line(xn, yb, xf, yb, { c: C.warn, w: 2, dash: '6 5' });
    // lens and detector
    b.path('M' + xl + ',' + (yl - 22) + ' Q' + (xl + 12) + ',' + yl + ' ' + xl + ',' + (yl + 22) + ' Q' + (xl - 12) + ',' + yl + ' ' + xl + ',' + (yl - 22) + ' Z', { c: C.ink, w: 1.8, fill: C.bg });
    b.line(xd, yl - 14, xd, yl + 56, { c: C.ink, w: 5, cap: 'butt' });
    b.text(138, yl + 30, 'lens', { sz: 12.5, a: 'l', c: C.muted });
    b.text(85, 276, 'detector', { sz: 12.5, c: C.muted });
    b.line(xd - 8, yl, xd + 8, yl, { c: C.muted, w: 1.4 });
    // targets and the rays from their spots through the middle of the lens
    [[xn, C.analog, 'near target'], [xf, C.accent, 'twice as far']].forEach(([xt, col, lab]) => {
      const off = (f * base) / (xt - xl);
      b.rect(xt, yb - 34, 9, 68, { fill: col, c: 'none', w: 0, fop: 0.75, r: 2 });
      b.wire([[xt, yb], [xl, yl], [xd, yl + off]], { c: col, w: 2 });
      b.circle(xd, yl + off, 4.5, { c: col, fill: col, w: 1 });
      b.text(xt + 4, yb - 44, lab, { sz: 12.5, b: 1, c: col });
    });
    b.dim(30, yb, 30, yl, null, { c: C.muted });
    b.text(22, (yb + yl) / 2 + 4.5, 'b', { sz: 13.5, b: 1, it: 1, c: C.muted });
    b.text(300, 250, 'image offset = f × b / d', { sz: 13, b: 1 });
    b.text(300, 268, 'twice the distance d, half the offset', { sz: 12.5, c: C.muted });
    b.text(300, 285, '(f: lens to detector; b: LED to lens)', { sz: 12.5, c: C.muted });
    // output of a typical sensor: about 24 V·cm / d
    const P = b.plot({ x: 540, y: 60, w: 190, h: 176, x0: 0, x1: 90, y0: 0, y1: 2.8 });
    P.xticks([10, 20, 40, 80], (v) => (v === 80 ? '80 cm' : String(v)));
    P.yticks([0, 1, 2], (v) => v + ' V');
    P.axes();
    P.curve((d) => 24 / d, 10, 80, { c: C.analog, w: 2.6 });
    [10, 20, 40, 80].forEach((d) => b.circle(P.X(d), P.Y(24 / d), 4, { c: C.analog, fill: C.bg, w: 2 }));
    b.text(P.X(26), P.Y(2.2), 'falls as', { sz: 12.5, a: 'l', c: C.analog, b: 1 });
    b.text(P.X(26), P.Y(2.2) + 17, '1 / distance', { sz: 12.5, a: 'l', c: C.analog, b: 1 });
    b.text(P.X(90), 276, 'distance to the target', { sz: 12.5, a: 'r' });
    return b.svg();
  }

  // PIR: a Fresnel lens divides the view into zones seen alternately by the two opposed elements.
  function pirSvg() {
    const b = F(760, 306, 'A passive infrared sensor: two opposed pyroelectric elements behind a Fresnel lens, which divides the view into a fan of zones seen alternately by the plus and the minus element. A person walking across the zones heats the elements in turn, giving an alternating output; a person sitting still gives no output at all');
    const C = b.C;
    b.panel(8, 8, 494, 290, 'A lens splits the view into zones');
    b.panel(510, 8, 242, 290, 'The element’s output');
    const sx = 92, sy = 156;
    // fan of zones
    const zones = 7, a0 = -0.33, a1 = 0.33, R = 392;
    for (let k = 0; k < zones; k++) {
      const aa = a0 + ((a1 - a0) * k) / zones + 0.012, ab = a0 + ((a1 - a0) * (k + 1)) / zones - 0.012;
      const col = k % 2 ? C.neg : C.pos;
      b.poly([[sx, sy], [sx + R * Math.cos(aa), sy + R * Math.sin(aa)], [sx + R * Math.cos(ab), sy + R * Math.sin(ab)]], { fill: col, c: col, w: 1, fop: 0.16, op: 0.9 });
      const am = (aa + ab) / 2;
      b.text(sx + (R - 22) * Math.cos(am), sy + (R - 22) * Math.sin(am) + 5, k % 2 ? '−' : '+', { sz: 14, b: 1, c: col });
    }
    // sensor body, its two elements and the dome lens
    b.rect(sx - 62, sy - 28, 48, 56, { r: 5, c: C.ink, fill: C.panel, w: 1.8 });
    b.path('M' + (sx - 14) + ',' + (sy - 24) + ' A26,26 0 0 1 ' + (sx - 14) + ',' + (sy + 24), { c: C.ink, w: 1.8, fill: C.panel });
    b.rect(sx - 46, sy - 14, 10, 12, { fill: C.pos, c: 'none', w: 0 });
    b.rect(sx - 46, sy + 2, 10, 12, { fill: C.neg, c: 'none', w: 0 });
    b.text(22, 222, 'two opposed elements', { a: 'l', sz: 12.5, c: C.muted });
    b.text(22, 239, 'behind a Fresnel lens', { a: 'l', sz: 12.5, c: C.muted });
    // a walking person
    const px = 336, py = 112;
    b.circle(px, py - 24, 8, { c: C.ink, w: 2.2, fill: C.bg });
    b.wire([[px, py - 16], [px, py + 14]], { c: C.ink, w: 2.2 });
    b.wire([[px - 11, py - 2], [px, py - 8], [px + 11, py]], { c: C.ink, w: 2.2 });
    b.wire([[px - 10, py + 34], [px, py + 14], [px + 9, py + 34]], { c: C.ink, w: 2.2 });
    b.arrow(px, py + 44, px, py + 100, { c: C.accent, w: 2.2 });
    b.text(252, 272, 'walking across the zones', { sz: 12.5, b: 1, c: C.accent });
    // output: alternating while the person crosses the zones; nothing while they sit still
    const ox = 530, ow = 204;
    [{ y: 96, t: 'walking: + and − in turn', on: 1 }, { y: 220, t: 'sitting still: nothing', on: 0 }].forEach((r) => {
      b.line(ox, r.y, ox + ow, r.y, { c: C.muted, w: 1.2, dash: '3 4' });
      const pts = [];
      for (let i = 0; i <= 204; i++) {
        const t = i / 204;
        const v = r.on ? Math.sin(t * Math.PI * 5) * Math.exp(-Math.pow((t - 0.5) / 0.3, 2)) : 0;
        pts.push([ox + i, r.y - v * 38]);
      }
      b.trace(pts, { c: C.analog, w: 2.6 });
      b.text(ox, r.y + 60, r.t, { sz: 12.5, a: 'l', b: 1, c: r.on ? C.analog : C.muted });
    });
    return b.svg();
  }

  // Pressure sensors: one silicon diaphragm, three things to compare the pressure with.
  function pressureSvg() {
    const b = F(760, 300, 'Cross-sections of three silicon pressure sensors. In each, the measured pressure presses on a thin diaphragm that carries piezoresistors. Absolute: the space under the diaphragm is a sealed vacuum. Gauge: the space under the diaphragm is open to the surrounding air. Differential: a second pressure is led to the underside through its own port, so the diaphragm bends with the difference');
    const C = b.C;
    [
      { t: 'Absolute', n1: 'against a sealed vacuum', n2: 'barometers, altimeters', under: 'vacuum' },
      { t: 'Gauge', n1: 'against the air outside', n2: 'tire pressure, water depth', under: 'air', port: 'atmosphere' },
      { t: 'Differential', n1: 'one pressure against another', n2: 'air flow through a filter', under: '', port: 'P_2' },
    ].forEach((c, i) => {
      const x0 = 8 + i * 251, xm = x0 + 121;
      b.panel(x0, 8, 242, 284, c.t);
      // silicon frame and base
      b.rect(x0 + 46, 116, 26, 84, { fill: 'var(--c-silicon)', c: C.ink, w: 1.5 });
      b.rect(x0 + 170, 116, 26, 84, { fill: 'var(--c-silicon)', c: C.ink, w: 1.5 });
      if (c.port) {
        b.rect(x0 + 46, 200, 60, 14, { fill: 'var(--c-metal)', c: C.ink, w: 1.5, fop: 0.6 });
        b.rect(x0 + 136, 200, 60, 14, { fill: 'var(--c-metal)', c: C.ink, w: 1.5, fop: 0.6 });
        b.arrow(xm, 244, xm, 206, { c: i === 2 ? C.accent : C.muted, w: 2, head: 8 });
        b.text(xm + 12, 238, c.port, { sz: 13, a: 'l', b: i === 2 ? 1 : 0, c: i === 2 ? C.accent : C.muted });
      } else {
        b.rect(x0 + 46, 200, 150, 14, { fill: 'var(--c-metal)', c: C.ink, w: 1.5, fop: 0.6 });
      }
      if (c.under) b.text(xm, 180, c.under, { sz: 12.5, c: C.muted });
      // the diaphragm, bent by the pressure above it, with its piezoresistors
      b.path('M' + (x0 + 46) + ',116 L' + (x0 + 72) + ',116 Q' + xm + ',142 ' + (x0 + 170) + ',116 L' + (x0 + 196) + ',116', { c: C.ink, w: 3.2 });
      [x0 + 80, xm - 5, x0 + 152].forEach((x, k) => b.rect(x, k === 1 ? 124 : 114.5, 10, 5, { fill: C.bad, c: 'none', w: 0 }));
      [-28, 0, 28].forEach((dx) => b.arrow(xm + dx, 62, xm + dx, 102, { c: C.analog, w: 2, head: 8 }));
      b.text(xm + 50, 82, i === 2 ? 'P_1' : 'P', { sz: 14, a: 'l', b: 1, c: C.analog });
      b.text(xm, 266, c.n1, { sz: 12.5, b: 1 });
      b.text(xm, 283, c.n2, { sz: 12.5, c: C.muted });
    });
    return b.svg();
  }

  // Smoke detectors: ionization chamber and photoelectric (light-scattering) chamber.
  function smokeSvg() {
    const b = F(760, 300, 'Two smoke detectors. (a) An ionization chamber: a tiny radioactive source ionizes the air between two plates so a small current flows; smoke particles attach to the ions and the current falls. (b) A photoelectric chamber: an infrared LED shines across a dark chamber into a light trap, and a photodiode off to the side sees nothing until smoke particles scatter light onto it');
    const C = b.C;
    b.panel(8, 8, 368, 284, '(a) Ionization: smoke lowers the current');
    b.panel(384, 8, 368, 284, '(b) Photoelectric: smoke scatters light');
    // (a) two plates, a source, ions drifting, smoke particles catching them
    const ax = 8;
    b.line(ax + 70, 70, ax + 70, 190, { c: C.ink, w: 5, cap: 'butt' });
    b.line(ax + 298, 70, ax + 298, 190, { c: C.ink, w: 5, cap: 'butt' });
    b.text(ax + 70, 60, '+', { sz: 16, b: 1, c: C.pos });
    b.text(ax + 298, 60, '−', { sz: 16, b: 1, c: C.neg });
    b.rect(ax + 76, 118, 14, 24, { r: 2, c: C.warn, w: 2, fill: C.panel });
    b.text(ax + 98, 108, 'source', { a: 'l', sz: 12.5, c: C.warn, b: 1 });
    [[130, 84, '+'], [170, 126, '−'], [150, 168, '+'], [212, 80, '−'], [250, 160, '+'], [118, 150, '−'], [264, 108, '+']].forEach(([x, y, s]) => {
      const col = s === '+' ? C.pos : C.neg;
      b.circle(ax + x, y, 8, { c: col, w: 1.6, fill: C.bg });
      b.text(ax + x, y + 4.5, s, { sz: 12.5, b: 1, c: col });
    });
    [[196, 140], [228, 178]].forEach(([x, y]) => b.circle(ax + x, y, 10, { c: 'none', w: 0, fill: C.muted }));
    b.text(ax + 214, 208, 'smoke', { sz: 12.5, c: C.muted, b: 1 });
    b.wire([[ax + 70, 190], [ax + 70, 240], [ax + 166, 240]]);
    b.wire([[ax + 202, 240], [ax + 298, 240], [ax + 298, 190]]);
    b.meter(ax + 184, 240, 'A', { r: 17 });
    b.text(ax + 184, 278, 'ions carry a tiny current; smoke soaks them up', { sz: 12.5, c: C.muted });
    // (b) LED beam straight across into a light trap, photodiode off-axis; smoke scatters light onto it
    const bx = 384;
    b.rect(bx + 30, 56, 308, 190, { r: 10, c: C.ink, w: 1.8, fill: C.panel });
    b.diode(bx + 40, 96, bx + 84, 96, { fill: 'var(--c-glow)' });
    b.text(bx + 62, 124, 'IR LED', { sz: 12.5, c: C.muted });
    b.line(bx + 84, 96, bx + 314, 96, { c: C.warn, w: 3 });
    b.rect(bx + 314, 82, 12, 28, { fill: C.ink, c: 'none', w: 0 });
    b.text(bx + 306, 78, 'light trap', { a: 'r', sz: 12.5, c: C.muted });
    b.diode(bx + 206, 232, bx + 206, 190, { fill: C.bg });
    b.text(bx + 224, 222, 'photodiode', { a: 'l', sz: 12.5, c: C.muted });
    [[170, 98], [226, 94]].forEach(([x, y]) => b.circle(bx + x, y, 10, { c: 'none', w: 0, fill: C.muted }));
    b.text(bx + 198, 78, 'smoke', { sz: 12.5, c: C.muted, b: 1 });
    b.arrow(bx + 174, 108, bx + 200, 184, { c: C.warn, w: 2, head: 8 });
    b.arrow(bx + 224, 104, bx + 211, 184, { c: C.warn, w: 2, head: 8 });
    b.text(bx + 184, 278, 'no smoke: dark; smoke: light reaches the photodiode', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  // GPS in two dimensions: ranges from three satellites meet at the receiver only if its clock is right.
  function gpsSvg() {
    const b = F(760, 322, 'Finding a position from satellite ranges, drawn flat and not to scale. Left: each range, the signal’s travel time multiplied by the speed of light, puts the receiver somewhere on an arc around that satellite, and the three arcs cross at one point. Right: if the receiver’s clock is wrong, every range is too long by the same amount and the arcs no longer meet at a point; the receiver shifts its clock until they do, which takes one more satellite');
    const C = b.C;
    [0, 1].forEach((i) => {
      const x0 = 8 + i * 376;
      b.panel(x0, 8, 368, 306, i ? 'Clock wrong: the arcs miss' : 'Clock right: the arcs meet');
      const R = [x0 + 184, 226];
      const sats = [[x0 + 62, 86], [x0 + 184, 58], [x0 + 306, 86]];
      b.line(x0 + 30, 258, x0 + 338, 258, { c: C.muted, w: 1.6 });
      sats.forEach((s) => {
        const d = Math.hypot(R[0] - s[0], R[1] - s[1]) + (i ? 15 : 0);
        const th = Math.atan2(R[1] - s[1], R[0] - s[0]);
        b.line(s[0], s[1], R[0], R[1], { c: C.muted, w: 1.2, dash: '3 5' });
        const pts = [];
        for (let k = -20; k <= 20; k++) {
          const a = th + (k / 20) * 0.34;
          pts.push([s[0] + d * Math.cos(a), s[1] + d * Math.sin(a)]);
        }
        const vis = pts.filter((p) => p[1] < 256 && p[0] > x0 + 14 && p[0] < x0 + 354);
        b.trace(vis, { c: i ? C.bad : C.accent, w: 2.2 });
        // the satellite: a body with two solar panels
        b.rect(s[0] - 7, s[1] - 7, 14, 14, { fill: C.panel, c: C.ink, w: 1.8, r: 2 });
        b.rect(s[0] - 25, s[1] - 4, 15, 8, { fill: C.accent, c: 'none', w: 0, fop: 0.6 });
        b.rect(s[0] + 10, s[1] - 4, 15, 8, { fill: C.accent, c: 'none', w: 0, fop: 0.6 });
      });
      b.circle(R[0], R[1], 5, { c: C.ink, fill: C.ink, w: 1 });
      b.text(x0 + 250, 214, 'receiver', { sz: 12.5, b: 1, a: 'l' });
      b.line(x0 + 246, 212, R[0] + 8, R[1] - 3, { c: C.ink, w: 1.2 });
      if (!i) {
        b.text(x0 + 96, 172, 'range =', { sz: 12.5, a: 'r', c: C.muted });
        b.text(x0 + 96, 189, 'c × travel time', { sz: 12.5, a: 'r', c: C.muted });
      } else {
        b.text(x0 + 100, 172, 'every range', { sz: 12.5, a: 'r', c: C.bad });
        b.text(x0 + 100, 189, 'too long', { sz: 12.5, a: 'r', c: C.bad });
      }
      b.text(x0 + 184, 280, i ? 'a 1 µs clock error moves each arc 300 m;' : 'each arc: all the places at that', { sz: 12.5, c: C.muted });
      b.text(x0 + 184, 297, i ? 'a fourth satellite lets the receiver find it' : 'range from one satellite', { sz: 12.5, c: C.muted });
    });
    return b.svg();
  }

  EL.lesson({
    id: 'more-sensors',
    subcategory: 'conversion',
    title: 'Sensors for motion, distance and the environment',
    summary: 'Calibrating a sensor with two reference points; measuring distance with ultrasound and light; capacitive touch and passive infrared detection; MEMS accelerometers, gyroscopes and magnetometers; force, pressure, humidity, gas and smoke sensors; and GPS.',
    level: 'intermediate',
    minutes: 65,
    objectives: [
      'Calibrate a sensor for offset and gain with a two-point calibration',
      'Measure distance by ultrasonic time of flight, correcting for the speed of sound, and compare optical methods',
      'Explain how capacitive touch sensors and passive infrared motion detectors work and how a microcontroller reads them',
      'Explain how a MEMS accelerometer measures acceleration and tilt, and what gyroscopes and magnetometers add',
      'Choose force, pressure, humidity, gas and smoke sensors, knowing what each actually measures',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 6, Sensors (6.1 general principles including 6.1.3 calibration; 6.3 proximity and touch: 6.3.2 ultrasonic, 6.3.3 optical distance, 6.3.4 capacitive; 6.4 movement, force and pressure: 6.4.1 PIR, 6.4.2 acceleration, 6.4.3 rotation, 6.4.5 force, 6.4.6 tilt, 6.4.8 pressure; 6.5 chemical: smoke, gas, humidity; 6.6 magnetism; 6.7 GPS)' },
      { book: 'kleitz', where: 'Chapter 15, Interfacing to the Analog World (15-12 Transducers and Signal Conditioning)' },
      { book: 'floyd', where: 'Chapter 21, Measurement, Conversion, and Control (21-2 Strain, Pressure, and Flow Rate Measurements: pressure transducers; 21-3 Motion Measurement: displacement, velocity and acceleration transducers)' },
    ],
    tags: ['sensors', 'calibration', 'ultrasonic', 'time of flight', 'capacitive sensing', 'PIR', 'accelerometer', 'MEMS', 'pressure sensor', 'humidity', 'smoke detector', 'GPS'],
    blocks: [
      { type: 'text', md:
        'A phone in your pocket carries a dozen sensors: an accelerometer and a gyroscope that know which way up it is, a magnetometer for the compass, a barometer that can tell which floor you are on, a proximity sensor that turns the screen off at your ear, a touch screen, microphones, light sensors and a GPS receiver. A car, a burglar alarm and a weather station carry more.\n\n' +
        'Behind the variety, nearly all of them turn a physical quantity into one of a few electrical changes — a **resistance**, a **capacitance**, a **charge** or a **time** — which a circuit then turns into a voltage or a count. The temperature, strain, magnetic and position sensors of [sensors and measurement](#lesson-sensors-and-measurement) work the same way; this lesson covers the rest of a designer’s toolbox, starting with how to make any of them read true.' },

      { type: 'text', md:
        '## Calibration\n\n' +
        'No sensor matches its datasheet exactly. Most errors of a *linear* sensor come in two kinds: an **offset** (it reads something when it should read zero) and a **gain error** (its slope is slightly wrong, so the error grows with the reading). [[calibration|Calibration]] measures both against known references and corrects them. It improves **accuracy** — how close the reading is to the truth; it cannot improve **resolution** or **precision** (the smallest step and the scatter between repeated readings), which the [multimeter lesson](#lesson-multimeters) explains.' },
      { type: 'figure', svg: calibrationSvg(), caption: 'Two-point calibration. Readings at two known points fix the sensor’s real line (left). Its error is too small to see there, so the right-hand graph plots the error alone: an offset where it starts and a gain error in its slope. Inverting the line removes both.' },
      { type: 'formula', tex: 'x = x_1 + (x_2 - x_1)\\,\\frac{r - r_1}{r_2 - r_1}', where: [
        ['x', 'corrected (true) value'],
        ['r', 'raw reading from the sensor'],
        ['x_1, x_2', 'true values of the two references'],
        ['r_1, r_2', 'the sensor’s readings at those references'],
      ] },
      { type: 'steps', items: [
        { title: 'Choose two references', md: 'Pick them near the ends of the range you care about, and known more accurately than the sensor needs to be: ice water and boiling water, no weight and a test weight, a reference voltage.' },
        { title: 'Read the sensor at each', md: 'Let it settle and average several readings, so noise does not end up in the calibration.' },
        { title: 'Work out gain and offset', md: 'The gain is $(r_2 - r_1)/(x_2 - x_1)$. Store both, in a microcontroller’s non-volatile memory or as trimmer settings.' },
        { title: 'Check a third point', md: 'Try one in the middle: if it is still out, the sensor is not linear and needs more points or a lookup table.' },
        { title: 'Record and repeat', md: 'Note the date and recalibrate at intervals: sensors drift with age and temperature.' },
      ] },
      { type: 'callout', kind: 'tip', title: 'One point is often enough', md: 'If only the offset matters, one reference will do: the **tare** button on a kitchen scale zeroes the offset with the bowl on, and an accelerometer can be zeroed by laying it flat. Gain needs a second point.' },
      { type: 'check', question: { type: 'numeric', q: 'A pressure sensor reads 0.12 bar when open to a 0 bar (gauge) reference and 2.07 bar on a 2.00 bar reference. Assuming it is linear, what is the true pressure when it reads 1.50 bar?', answer: 1.415, unit: 'bar', tolerance: 0.02, calc: '2*(1.5-0.12)/(2.07-0.12)', hint: 'Use $x = x_1 + (x_2 - x_1)(r - r_1)/(r_2 - r_1)$ with $x_1 = 0$.', explain: '$x = 0 + 2.00 \\times (1.50 - 0.12)/(2.07 - 0.12) = 2.00 \\times 1.38/1.95 = 1.42$ bar. The raw reading was 6 % high.' } },

      { type: 'text', md:
        '## Distance: sound and light\n\n' +
        '### Ultrasonic ranging\n\n' +
        'Bats and parking sensors use the same trick: send a short burst of sound and time its echo. An [[ultrasonic transducer]] — a piezo element tuned to about 40 kHz, far above hearing — sends eight or so cycles; the same or a second transducer listens for the echo. The [[time of flight|time of flight]] covers the distance twice:' },
      { type: 'formula', tex: 'd = \\frac{c\\,t}{2} \\qquad c \\approx 331.3 + 0.606\\,T\\ \\ \\text{m/s}', where: [
        ['d', 'distance to the target, m'],
        ['t', 'time from the burst to the echo, s'],
        ['c', 'speed of sound in air, m/s'],
        ['T', 'air temperature, °C (343 m/s at 20 °C)'],
      ] },
      { type: 'text', md:
        'Common modules take a trigger pulse from a microcontroller and return an **echo pulse** whose width equals the round-trip time, about 5.8 µs per millimeter. The speed of sound changes by about 0.18 % per °C, so a ranger that assumes 343 m/s reads a few percent long on a cold day — a temperature sensor fixes it. Beams are 15–30° wide; very close targets (inside 2–3 cm, while the transducer is still ringing), soft surfaces that absorb sound and surfaces at a steep angle that reflect it away all return no echo.' },
      { type: 'sim', id: 'ultrasonic-ranger', params: { d: 1, T: -10, compensate: false }, caption: 'An ultrasonic ranger at −10 °C that assumes 343 m/s. Ping it: the echo returns later than the microcontroller expects, so it reads about 5 % long. Turn on temperature correction, then move the wall.' },
      { type: 'example', title: 'Reading an echo', problem: 'An ultrasonic module returns an echo pulse 11.66 ms wide. The air is at 25 °C. How far away is the target, and what would a program that assumes 343 m/s report?', steps: [
        '$c = 331.3 + 0.606 \\times 25 = 346.5$ m/s.',
        '$d = c t/2 = 346.5 \\times 0.01166/2 =$ **2.020 m**.',
        'Assuming 343 m/s: $343 \\times 0.01166/2 = 2.000$ m — 2 cm (1 %) short, because the warm air carried the sound faster than assumed.',
      ] },
      { type: 'keys', title: 'Distance from an 11.66 ms echo at 25 °C', calc: '(331.3+0.606*25)*11.66e-3/2', unit: 'm' },
      { type: 'text', md:
        '### Light\n\n' +
        'Light is a million times faster, so timing it needs nanoseconds: it covers 30 cm per nanosecond, or 6.7 ns per meter there and back. **Infrared triangulation** sensors avoid the timing: an IR LED projects a spot, and a lens images the spot onto a position-sensitive detector a short distance away. As the target moves, the angle — and the spot’s position on the detector — changes. Their output voltage falls roughly as 1/distance over perhaps 10–80 cm, so it needs linearizing. **Optical time-of-flight** chips do time the light, with very fast single-photon detectors, and measure to a few meters with millimeter resolution; the same principle, scanned, is lidar.' },
      { type: 'figure', svg: triangulationSvg(), caption: 'Triangulation. The lens sits a little to one side of the LED, so it sees the bright spot at an angle that depends on the distance, and the spot’s image slides along the detector. The output of a typical sensor (right) therefore follows 1/distance, not distance, and must be linearized.' },

      { type: 'text', md:
        '## Touch and presence\n\n' +
        '### Capacitive sensing\n\n' +
        'A metal pad under a plastic cover has a few picofarads of capacitance to its surroundings. A finger is a conductor connected (loosely) to ground, so bringing it near adds a few more. [[capacitive sensing|Capacitive sensing]] measures that change. The simplest way for a microcontroller: charge the pad through a large resistor and count clock cycles until its voltage crosses the input’s threshold. More capacitance, longer count.' },
      { type: 'formula', tex: 't = RC\\,\\ln\\frac{V_{DD}}{V_{DD} - V_{th}} \\quad (= RC\\ln 2 \\text{ for } V_{th} = V_{DD}/2)', where: [
        ['t', 'time for the pad voltage to reach the threshold'],
        ['R', 'charging resistor, typically 1–10 MΩ'],
        ['C', 'pad capacitance plus the finger’s'],
        ['V_{th}', 'the input pin’s switching threshold'],
      ] },
      { type: 'sim', id: 'capacitive-touch', params: { dist: 10, R: 1e6 }, caption: 'A touch pad read by timing. Move the finger toward the pad: its extra capacitance slows the charging, and past the threshold count the microcontroller registers a touch.' },
      { type: 'text', md:
        'With 1 MΩ and 10 pF, $t = 1\\ \\text{M}\\Omega \\times 10\\ \\text{pF} \\times 0.693 = 6.9\\ \\mu\\text{s}$; a finger adding 5 pF stretches it to 10.4 µs, a 50 % change that is easy to detect. Real sensors keep tracking the untouched **baseline**, because it drifts with temperature, humidity and nearby objects. Dedicated controllers measure charge transfer instead and handle dozens of pads, sliders and wheels. A phone’s **projected-capacitance** screen is a grid of transparent row and column electrodes whose mutual capacitance a finger reduces, which is how it finds several fingers at once; older **resistive** screens were two conductive films pressed together.' },
      { type: 'text', md:
        '### Passive infrared motion sensors\n\n' +
        'Everything warm glows in the far infrared, people at a wavelength of about 10 µm. A [[passive infrared sensor]] (PIR) does not send anything out: it watches for changes in that glow. Its element is a **pyroelectric** crystal, which produces a charge when its *temperature changes* — so it responds to change only, never to a steady scene. Two elements are wired in opposition: a change that reaches both (the sun coming out, the furnace turning on) cancels. A **Fresnel lens**, a molded plastic window with many small facets, splits the view into a fan of zones seen alternately by one element and the other. A person walking across the zones heats them in turn, giving an alternating signal, which a built-in JFET buffers and an amplifier and comparator turn into a logic output held high for a set time.' },
      { type: 'figure', svg: pirSvg(), caption: 'A PIR sensor sees movement, not presence. Someone sitting still produces no change and is not detected — which is why motion-sensing lights go off in quiet meetings.' },

      { type: 'text', md:
        '## Motion: accelerometers, gyroscopes and magnetometers\n\n' +
        '[[MEMS]] (micro-electro-mechanical systems) are tiny machines etched in silicon alongside their electronics. In a MEMS [[accelerometer]] a **proof mass**, a few tenths of a millimeter across, hangs on thin silicon springs. Fingers on the mass interleave with fixed fingers, forming two capacitors. When the chip accelerates, the springs must push the mass along with it, so it lags by a few nanometers; one capacitor grows and the other shrinks, and the chip converts the difference into a voltage or a digital reading.\n\n' +
        'Gravity pulls the proof mass just as acceleration does, so an accelerometer at rest reads **1 g** straight up. That makes it a tilt sensor: the share of gravity along each axis gives the angle.' },
      { type: 'formula', tex: 'x = \\frac{m a}{k} \\qquad \\theta = \\arcsin\\frac{a_x}{g} = \\arctan\\frac{a_x}{a_z}', where: [
        ['x', 'displacement of the proof mass'],
        ['m, k', 'proof mass and spring stiffness'],
        ['a', 'acceleration along the sensing axis'],
        ['\\theta', 'tilt from level (at rest)'],
        ['a_x, a_z', 'readings on the x and z axes, in g'],
      ] },
      { type: 'sim', id: 'mems-accelerometer', params: { tilt: 20, accel: 0, vib: false }, caption: 'Inside a MEMS accelerometer. Tilt the chip: gravity’s share along x moves the proof mass and unbalances the two capacitors. Then push it sideways — the reading cannot tell a push from a tilt.' },
      { type: 'example', title: 'Tilt from an analog accelerometer', problem: 'An analog accelerometer on a 3.3 V supply gives 1.650 V at 0 g with a sensitivity of 330 mV/g. At rest, its x output reads 1.815 V and its z output 1.936 V. Find the tilt.', steps: [
        '$a_x = (1.815 - 1.650)/0.330 = 0.500$ g; $a_z = (1.936 - 1.650)/0.330 = 0.867$ g.',
        'From x alone: $\\theta = \\arcsin 0.500 =$ **30.0°**.',
        'Using both: $\\theta = \\arctan(0.500/0.867) = 30.0°$. The two-axis form is better near 90°, where arcsin changes very little per degree, and it does not need the sensitivity to be exactly right.',
      ] },
      { type: 'compare', items: [
        { title: 'Accelerometer', md: '* Measures acceleration, including gravity (g)\n* Gives tilt when still\n* Confused by movement and vibration' },
        { title: '[[gyroscope|Gyroscope]]', md: '* A vibrating MEMS mass feels a Coriolis force when the chip turns\n* Measures rate of rotation (°/s)\n* Angle needs integrating, so it slowly drifts' },
        { title: 'Magnetometer', md: '* Hall or magnetoresistive sensors on three axes\n* Measures the Earth’s field (25–65 µT): a compass\n* Upset by nearby iron, magnets and currents' },
      ] },
      { type: 'text', md:
        'An **inertial measurement unit** puts all three in one package, and software fuses them: the gyroscope follows quick turns, the accelerometer corrects its slow drift in tilt, the magnetometer corrects its drift in heading. That is how drones fly level and phones know which way they face.' },
      { type: 'check', question: { type: 'numeric', q: 'An accelerometer lying still reads $a_x$ = 0.26 g along an axis that is level when the board is level. What angle is the board tilted by?', answer: 15.07, unit: '°', tolerance: 0.02, calc: 'asin(0.26)', hint: 'At rest, $\\sin\\theta = a_x/g$.', explain: '$\\theta = \\arcsin(0.26) = 15.1°$.' } },

      { type: 'text', md:
        '## Force and pressure\n\n' +
        'A [[force-sensitive resistor]] (FSR) is a thin sandwich of polymer films whose resistance falls as it is pressed: from megohms untouched to a few kilohms under a finger and a few hundred ohms under a firm press. Wire it in a divider. It is cheap and flat, but it varies by 10 % or more between parts and creeps under a steady load: good for “is it pressed, and roughly how hard”, not for weighing (use a [[load cell]] for that).\n\n' +
        'Most **pressure sensors** are a thin silicon diaphragm with four piezoresistors diffused into it, connected as a [Wheatstone bridge](#lesson-wheatstone-bridge): pressure bends the diaphragm, two resistors stretch and two compress, and the bridge gives a few tens of millivolts. Amplified and temperature-compensated versions give a ready-made voltage or a digital reading. Three references are used:\n\n' +
        '* **Absolute**: against a vacuum sealed behind the diaphragm — barometers and altimeters. Near sea level the air pressure falls by about 12 Pa per meter of height, so a good barometer chip can tell one stair from the next.\n' +
        '* **Gauge**: against the surrounding atmosphere — tire pressure, water depth.\n' +
        '* **Differential**: between two ports — air flow across a filter or an orifice.' },
      { type: 'figure', svg: pressureSvg(), caption: 'The same diaphragm in all three; what differs is what is on its other side. The pressure bends the diaphragm (the thin top of the chip), and the piezoresistors diffused into it (red) change value with the strain.' },

      { type: 'text', md:
        '## The environment: humidity, gas and smoke\n\n' +
        '**Humidity** sensors are capacitors with a polymer dielectric that absorbs water vapor: as the relative humidity rises, the dielectric constant and the capacitance rise. Digital chips combine one with a temperature sensor and report both, typically to ±2–3 % RH.\n\n' +
        '**Gas** sensors of the common hobby kind are a film of tin dioxide kept at a few hundred degrees by a heater that draws a few hundred milliwatts. Reducing gases — carbon monoxide, methane, alcohol, smoke — react with oxygen on its surface and lower its resistance. They need minutes to warm up, respond to many gases at once and drift with humidity, so they indicate “something is there” rather than measuring a concentration. Carbon monoxide alarms use **electrochemical** cells, which are selective and draw almost no power.\n\n' +
        '**Smoke** detectors come in two kinds. **Ionization** detectors use a tiny sealed radioactive source to make the air in a chamber conduct a minute current; smoke particles attach to the ions and the current drops. They respond fastest to flaming fires with small particles. **Photoelectric** detectors shine an infrared LED across a dark chamber; the photodiode is off to the side and sees nothing until smoke scatters light onto it. They respond best to smoldering fires with large particles, and give fewer false alarms from cooking — one reason they are preferred near kitchens.' },
      { type: 'figure', svg: smokeSvg(), caption: 'The two kinds of smoke detector. Smoke lowers the current in an ionization chamber, and raises the light on the photodiode in a photoelectric one.' },
      { type: 'callout', kind: 'safety', title: 'Life-safety sensors are not projects', md: 'Use certified smoke, heat and carbon monoxide alarms, fitted and tested as their instructions say; a home-made detector built from a hobby gas sensor is no substitute. Do not open the chamber of an ionization smoke detector, which holds a sealed radioactive source; dispose of old ones as local rules require.' },

      { type: 'text', md:
        '## Position: GPS\n\n' +
        'A **GPS** receiver is a time-of-flight sensor on a planetary scale. Each satellite, about 20,000 km up, broadcasts its position and the exact time from its atomic clock. The receiver measures when each signal arrives; multiplied by the speed of light, the delays give distances to the satellites, and four satellites fix the receiver’s three coordinates *and* the error of its own cheap clock. A timing error of 1 µs would be 300 m, so the whole system lives on nanoseconds. A simple module gives a position to within a few meters and talks to a microcontroller over a serial port, sending lines of text (NMEA sentences) once a second. It needs a view of the sky, and from cold may take half a minute or more to get its first fix. Other systems (Galileo, GLONASS, BeiDou) work the same way, and modern receivers use them all.' },
      { type: 'figure', svg: gpsSvg(), caption: 'The idea in two dimensions (not to scale). Each travel time gives a range, and each range an arc of possible positions; the arcs cross at the receiver. A wrong receiver clock stretches every range equally, so the arcs miss; the receiver finds the clock correction that makes them meet, which costs one extra satellite.' },
      { type: 'keypoints', items: [
        'Two-point calibration corrects offset and gain: $x = x_1 + (x_2 - x_1)(r - r_1)/(r_2 - r_1)$. It improves accuracy, not resolution or precision.',
        'Ultrasonic rangers time a 40 kHz echo: $d = ct/2$, with $c \\approx 331.3 + 0.606T$ m/s. Optical sensors use triangulation or nanosecond timing.',
        'Capacitive sensing measures the few picofarads a finger adds, often by timing an RC charge ($t = RC\\ln 2$ to half-supply).',
        'PIR sensors respond to changes in infrared from warm bodies moving across the Fresnel-lens zones; still people are invisible to them.',
        'A MEMS accelerometer’s proof mass shifts between capacitor plates; at rest it measures gravity, so $\\theta = \\arcsin(a_x/g)$. Gyroscopes measure rotation rate; magnetometers the Earth’s field.',
        'FSRs are rough force indicators; pressure sensors are piezoresistive bridges, absolute, gauge or differential. Humidity: capacitive; gas: heated metal oxide; smoke: ionization or light scattering. GPS times signals from four or more satellites.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'A thermometer reads 0.8 °C in melting ice and 99.2 °C in boiling water (taken as 100.0 °C). What is the true temperature when it reads 50.0 °C?', answer: 50, unit: '°C', tolerance: 0.01, calc: '100*(50-0.8)/(99.2-0.8)', explain: '$x = 100 \\times (50.0 - 0.8)/(99.2 - 0.8) = 100 \\times 49.2/98.4 = 50.0$ °C. Offset and gain errors happen to cancel exactly at mid-scale here.' },
      { type: 'mcq', q: 'Which of these can calibration improve?', choices: [
        'Accuracy: how close the readings are to the true value',
        'Resolution: the smallest change the sensor can show',
        'Precision: the scatter between repeated readings of the same thing',
        'All three equally',
      ], answer: 0, explain: 'Calibration removes systematic errors such as offset and gain, so it improves accuracy. Resolution is set by the converter and the display, and scatter by noise; averaging can help the scatter, calibration cannot.' },
      { type: 'numeric', q: 'An ultrasonic module at 20 °C (343 m/s) returns an echo 4.2 ms after the burst. How far away is the target?', answer: 0.7203, unit: 'm', tolerance: 0.01, calc: '343*4.2e-3/2', explain: '$d = ct/2 = 343 \\times 0.0042/2 = 0.720$ m. The sound travels there and back, hence the 2.' },
      { type: 'numeric', q: 'What is the speed of sound in air at 35 °C?', answer: 352.5, unit: 'm/s', tolerance: 0.005, calc: '331.3+0.606*35', explain: '$c = 331.3 + 0.606 \\times 35 = 352.5$ m/s, about 2.6 % faster than at 20 °C.' },
      { type: 'numeric', q: 'A touch pad of 12 pF is charged through 2.2 MΩ to a threshold of half the supply. How long does it take?', answer: 18.3, unit: 'µs', tolerance: 0.02, calc: [{ expr: '2.2e6*12e-12*ln(2)', unit: 's' }], explain: '$t = RC\\ln 2 = 2.2\\ \\text{M}\\Omega \\times 12\\ \\text{pF} \\times 0.693 = 18.3\\ \\mu\\text{s}$. A finger adding a few picofarads lengthens it noticeably.' },
      { type: 'tf', q: 'A PIR sensor will detect a person who walks into a room and then sits completely still.', answer: false, explain: 'A pyroelectric element responds only to *changes* in the infrared it receives. A still person causes no change after the first moment, so the sensor stops responding — motion lights time out on people who sit still.' },
      { type: 'mcq', q: 'Why does a MEMS accelerometer read about 1 g along its vertical axis while it sits still on a desk?', choices: [
        'The desk pushes the chip up against gravity, so the proof mass sags on its springs exactly as if the chip were accelerating upward at 1 g',
        'It is a fault: a still accelerometer should read zero on every axis',
        'It measures the Earth’s magnetic field as well',
        'The proof mass is charged and attracted by the Earth',
      ], answer: 0, explain: 'An accelerometer cannot tell gravity from acceleration. On the desk the chip is held up against gravity, and its proof mass sags just as it would if the chip were accelerating upward at 1 g in free space. That is what makes it a tilt sensor.' },
      { type: 'match', q: 'Match each sensor to what it actually responds to.', pairs: [
        ['Gyroscope', 'Rate of rotation'],
        ['Capacitive humidity sensor', 'Water absorbed into a polymer dielectric'],
        ['Metal-oxide gas sensor', 'Reducing gases lowering a heated film’s resistance'],
        ['Photoelectric smoke detector', 'Light scattered by particles onto a photodiode'],
        ['Absolute pressure sensor', 'Pressure against a sealed vacuum'],
      ], explain: 'Each turns its quantity into a change of capacitance, resistance, light or bridge voltage; knowing which tells you what can fool it.' },
      { type: 'numeric', q: 'An analog accelerometer has 1.65 V at 0 g and 0.33 V/g. At rest its x output reads 1.40 V. What is the tilt about the y axis (its magnitude, in degrees)?', answer: 49.25, unit: '°', tolerance: 0.02, calc: [{ expr: '(1.65-1.40)/0.33', label: '$|a_x|$ in g' }, { expr: 'asin(Ans)', label: 'tilt' }], explain: '$|a_x| = (1.65 - 1.40)/0.33 = 0.758$ g, so $\\theta = \\arcsin 0.758 = 49.3°$ (the sign shows which way it tilts).' },
      { type: 'gen', exercise: 'ultrasonic-distance' },
    ],
  });
})();
