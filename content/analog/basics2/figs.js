/* Conductors, sources and meters — the lesson figures of content/analog/basics2, as theme-aware inline SVG.
 * Exposed as EL.basics2Figs: one function per figure, each returning an <svg> string. They are drawn with the
 * DC-circuits builder (EL.dcFigs, content/analog/dc/figs.js, loaded earlier), so they share its look: ink for the
 * circuit, accent blue for the thing being explained, analog orange for currents and drops, muted gray for
 * secondary text. Every color is a CSS variable. Plots are computed from the formulas in the lessons.
 *
 *   conductors-and-insulators:  sameResistance, awgSizes, cableDrop, cables, switchSymbols, fuseChoice, fuseTest
 *   batteries-and-sources:      cellsSeriesParallel, pack3s2p, dischargeCurves, peukert, sourceModel, loadLine,
 *                               maxPower, idealSources
 *   multimeters:                shunt, multiplier, voltmeterRanges, loadingEquivalent, ohmmeter, dmmBlocks,
 *                               dualSlope, readingBand, connections
 */
(function () {
  'use strict';
  const EL = window.EL;
  const F = EL.dcFigs;
  const K = EL.b2Kit;
  const B = (EL.basics2Figs = {});

  const r1 = (v) => (Math.round(v * 10) / 10).toString();
  const sig = (v, n) => String(Number(v.toPrecision(n)));
  /* a filled or outlined circle */
  const disc = (b, x, y, r, o) => {
    o = o || {};
    b.raw('<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r1(r) + '" style="fill:' + (o.fill || 'none') + ';stroke:' + (o.c || 'none') + ';stroke-width:' + (o.w == null ? 2 : o.w) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + (o.op ? ';fill-opacity:' + o.op : '') + '"/>');
  };
  /* a filled rectangle with no outline (bands and bars) */
  const band = (b, x, y, w, h, c, op, r) => b.raw('<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="' + (r || 0) + '" style="fill:' + c + ';opacity:' + op + '"/>');
  /* a supply or battery terminal: a colored dot */
  const post = (b, x, y, c) => disc(b, x, y, 5.5, { fill: c });
  /* a moving-coil movement: a round meter with its pointer */
  const movement = (b, x, y, o) => {
    const c = (o && o.c) || b.C.accent;
    disc(b, x, y, 18, { fill: b.C.bg, c, w: 2.2 });
    b.arrow(x - 9, y + 9, x + 9, y - 9, { c, head: 7, w: 2 });
  };
  /* a dimension line with a head at both ends */
  const span = (b, x1, y1, x2, y2, c) => b.arrow(x1, y1, x2, y2, { c: c || b.C.accent, both: true, w: 1.6, head: 7 });
  /* a thin leader line from a label to the thing it names */
  const leader = (b, x1, y1, x2, y2) => b.line(x1, y1, x2, y2, { c: b.C.muted, w: 1.1 });

  /* ============================================================ conductors, insulators, switches and fuses */

  /* Silver, copper, gold and aluminum wires of equal resistance per meter: area in proportion to the resistivity,
   * weight in proportion to resistivity × density (the values of the lesson's table). */
  B.sameResistance = function () {
    const b = F.start(680, 262, 'Four wires with the same resistance per meter: silver needs 0.92 times the cross-section of copper, gold 1.42 times and aluminum 1.64 times; the silver wire weighs 1.08 times as much as the copper one, the gold one 3.06 times, the aluminum one 0.49 times');
    const C = b.C;
    const metals = [
      { name: 'Silver', rho: 1.59, dens: 10.5, fill: 'var(--c-metal)' },
      { name: 'Copper', rho: 1.72, dens: 8.96, fill: 'var(--c-copper)' },
      { name: 'Gold', rho: 2.44, dens: 19.3, fill: 'var(--c-glow)' },
      { name: 'Aluminum', rho: 2.82, dens: 2.7, fill: 'var(--c-silicon)' },
    ];
    const cu = metals[1];
    b.text(340, 24, 'Wires with the same resistance per meter', { b: 1, sz: 13.5 });
    metals.forEach((m, i) => {
      const cx = 92 + i * 165;
      const area = m.rho / cu.rho;
      const mass = (m.rho * m.dens) / (cu.rho * cu.dens);
      disc(b, cx, 88, 29 * Math.sqrt(area), { fill: m.fill, c: C.ink, w: 1.8 });
      b.text(cx, 150, m.name, { b: 1, sz: 14 });
      b.text(cx, 170, i === 1 ? 'the reference' : area.toFixed(2) + ' × the area', { sz: 12.5, c: i === 1 ? C.muted : C.accent, b: i !== 1 });
      band(b, cx - 20 * mass, 186, 40 * mass, 12, C.analog, 0.55, 3);
      b.text(cx, 220, i === 1 ? 'weight: 1' : 'weight: × ' + mass.toFixed(2), { sz: 12.5, c: C.analog, b: 1 });
    });
    b.text(340, 250, 'cross-sections drawn to the same scale; the bars compare the weight of a meter of each wire', { sz: 12, c: C.muted });
    return b.svg();
  };

  /* Copper wire cross-sections to scale, every third gauge: each step halves the area and doubles the resistance. */
  B.awgSizes = function () {
    const b = F.start(724, 290, 'Cross-sections of copper wire from 10 AWG to 28 AWG, every third gauge, drawn to scale with their diameter, area and resistance per kilometer: each step of three gauges halves the area and doubles the resistance, and six gauges halve the diameter');
    const C = b.C;
    const gauges = [10, 13, 16, 19, 22, 25, 28];
    const s = 24; // pixels per millimeter
    const cx = (i) => 122 + i * 94;
    const yc = 62;
    ['diameter', 'area', 'copper'].forEach((t, k) => b.text(70, 146 + k * 19, t, { a: 'r', sz: 12.5, c: C.muted }));
    gauges.forEach((n, i) => {
      const w = K.awg(n);
      disc(b, cx(i), yc, (w.d * s) / 2, { fill: 'var(--c-copper)', c: C.ink, w: 1.6 });
      b.text(cx(i), 122, n + ' AWG', { b: 1, sz: 14 });
      b.text(cx(i), 146, sig(w.d, 3) + ' mm', { sz: 12.5 });
      b.text(cx(i), 165, sig(w.A, 3) + ' mm²', { sz: 12.5 });
      b.text(cx(i), 184, sig(w.rpm * 1000, 3) + ' Ω/km', { sz: 12.5, b: 1, c: C.analog });
    });
    // scale bar
    b.line(20, 24, 20 + s, 24, { c: C.muted, w: 2 });
    b.line(20, 19, 20, 29, { c: C.muted, w: 1.6 });
    b.line(20 + s, 19, 20 + s, 29, { c: C.muted, w: 1.6 });
    b.text(20 + s + 8, 28, '1 mm', { a: 'l', sz: 12, c: C.muted });
    // the two rules
    const rule = (i0, i1, y, label) => {
      b.line(cx(i0), y - 6, cx(i0), y + 6, { c: C.accent, w: 1.6 });
      b.arrow(cx(i0), y, cx(i1), y, { c: C.accent, w: 1.6, head: 8 });
      b.text(cx(i1) + 12, y + 4.5, label, { a: 'l', sz: 13, b: 1, c: C.accent });
    };
    rule(0, 1, 218, '3 gauges up: half the area, twice the resistance');
    rule(0, 2, 250, '6 gauges up: half the diameter, four times the resistance');
    b.text(cx(0), 278, 'the bigger the gauge number, the thinner the wire', { a: 'l', sz: 12, c: C.muted });
    return b.svg();
  };

  /* The worked example: a 12 V, 4 A LED strip on 5 m of two-wire cable, with 18 AWG and with 14 AWG. */
  B.cableDrop = function () {
    const b = F.start(724, 262, 'A 12 volt supply feeds a 4 amp LED strip through 5 meters of two-wire cable. With 18 AWG the 10 meter loop has 0.209 ohms and loses 0.84 volts, leaving 11.16 volts; with 14 AWG it has 0.083 ohms and loses 0.33 volts, leaving 11.67 volts');
    const C = b.C;
    const draw = (x0, awg, R, loss, watts, left) => {
      const w = K.awg(awg);
      b.panel(x0, 8, 352, 246, awg + ' AWG copper: ' + sig(w.rpm * 1000, 3) + ' Ω per km');
      const xS = x0 + 56, xL = x0 + 296, yT = 76, yB = 172;
      b.wire([[xS, 104], [xS, yT], [x0 + 100, yT]]);
      b.res(x0 + 100, yT, x0 + 236, yT, { c: C.analog, w: 2.4 });
      b.wire([[x0 + 236, yT], [xL, yT], [xL, 98]]);
      b.wire([[xL, 150], [xL, yB], [x0 + 236, yB]]);
      b.res(x0 + 236, yB, x0 + 100, yB, { c: C.analog, w: 2.4 });
      b.wire([[x0 + 100, yB], [xS, yB], [xS, 148]]);
      b.bat(xS, 104, xS, 148);
      b.text(xS - 20, 131, '12 V', { a: 'r', b: 1, sz: 14 });
      b.box(xL - 30, 98, 60, 52, { r: 6, c: C.ink, w: 2, fill: C.panel });
      b.text(xL, 121, 'LED', { sz: 12.5, b: 1 });
      b.text(xL, 138, 'strip', { sz: 12.5, b: 1 });
      b.flow(x0 + 82, yT, 1, 0);
      b.flow(x0 + 258, yB, -1, 0);
      b.text(x0 + 82, yT - 13, '4 A', { sz: 13, b: 1, c: C.analog });
      b.text(x0 + 168, yT - 14, '5 m out', { sz: 12.5, c: C.muted });
      b.text(x0 + 168, yB + 24, '5 m back', { sz: 12.5, c: C.muted });
      b.text(x0 + 168, 120, 'loop: 10 m, ' + R + ' Ω', { sz: 13, b: 1 });
      b.text(x0 + 168, 139, loss + ' V and ' + watts + ' W lost', { sz: 13, b: 1, c: C.analog });
      b.text(x0 + 176, 232, 'the strip gets 12 − ' + loss + ' = ' + left + ' V', { sz: 13.5, b: 1, c: C.accent });
    };
    draw(4, 18, '0.209', '0.84', '3.3', '11.16');
    draw(368, 14, '0.083', '0.33', '1.3', '11.67');
    return b.svg();
  };

  /* How four common cables are built. */
  B.cables = function () {
    const b = F.start(724, 330, 'Four cable constructions: a twisted pair seen from the side, and end views of a coaxial cable with its center conductor, insulating core, braided shield and jacket, a shielded multiconductor cable, and a flat ribbon cable on a 1.27 millimeter pitch');
    const C = b.C;
    const cu = 'var(--c-copper)';
    const label = (x, y, s, tx, ty) => {
      leader(b, x - 6, y - 4, tx, ty);
      b.text(x, y, s, { a: 'l', sz: 12.5 });
    };
    // twisted pair, side view: two wires wound around each other; neighboring loops pick up opposite voltages
    {
      const x0 = 4, y0 = 8;
      b.panel(x0, y0, 352, 152, 'Twisted pair');
      const xs = x0 + 24, L = 56, n = 6, yc = y0 + 72, A = 14;
      const strand = (ph, c) => {
        const pts = [];
        for (let k = 0; k <= 120; k++) {
          const x = xs + (k / 120) * L * n * 0.5;
          pts.push([x, yc + A * Math.sin((2 * Math.PI * (x - xs)) / L + ph)]);
        }
        b.wire(pts, { c, w: 4 });
      };
      strand(0, C.accent);
      strand(Math.PI, C.analog);
      for (let k = 0; k < n; k++) b.text(xs + (k + 0.5) * (L / 2), yc + 5, k % 2 ? '−' : '+', { sz: 14, b: 1, c: C.muted });
      b.text(x0 + 210, y0 + 68, 'two insulated wires,', { a: 'l', sz: 12.5 });
      b.text(x0 + 210, y0 + 85, 'twisted together', { a: 'l', sz: 12.5 });
      b.text(x0 + 18, y0 + 118, 'Each half-twist flips the loop, so the voltage picked up', { a: 'l', sz: 12, c: C.muted });
      b.text(x0 + 18, y0 + 135, 'in one (+) is canceled by the next (−).', { a: 'l', sz: 12, c: C.muted });
    }
    // coaxial cable, end view
    {
      const x0 = 368, y0 = 8, cx = x0 + 84, cy = y0 + 90;
      b.panel(x0, y0, 352, 152, 'Coaxial cable (end view)');
      disc(b, cx, cy, 50, { fill: C.panel, c: C.ink, w: 2 });
      disc(b, cx, cy, 41, { fill: C.bg, c: cu, w: 6, dash: '5 3' });
      disc(b, cx, cy, 9, { fill: cu, c: C.ink, w: 1.6 });
      const tx = x0 + 176;
      label(tx, y0 + 52, 'jacket', cx + 39, cy - 28);
      label(tx, y0 + 77, 'braided or foil shield', cx + 40, cy - 9);
      label(tx, y0 + 102, 'insulating core', cx + 25, cy + 9);
      label(tx, y0 + 127, 'center conductor', cx + 8, cy + 3);
    }
    // shielded multiconductor cable, end view
    {
      const x0 = 4, y0 = 170, cx = x0 + 84, cy = y0 + 90;
      b.panel(x0, y0, 352, 152, 'Shielded multiconductor (end view)');
      disc(b, cx, cy, 50, { fill: C.panel, c: C.ink, w: 2 });
      disc(b, cx, cy, 42, { fill: C.bg, c: cu, w: 5, dash: '5 3' });
      [-90, 30, 150].forEach((a) => {
        const x = cx + 19 * Math.cos((a * Math.PI) / 180), y = cy + 19 * Math.sin((a * Math.PI) / 180);
        disc(b, x, y, 15, { fill: C.panel, c: C.ink, w: 1.6 });
        disc(b, x, y, 6.5, { fill: cu, c: C.ink, w: 1.2 });
      });
      const tx = x0 + 176;
      label(tx, y0 + 58, 'jacket', cx + 41, cy - 26);
      label(tx, y0 + 88, 'shield around all of them', cx + 41, cy - 4);
      label(tx, y0 + 118, 'insulated conductors', cx + 28, cy + 14);
    }
    // ribbon cable, end view
    {
      const x0 = 368, y0 = 170, yc = y0 + 78, p = 28, xa = x0 + 40;
      b.panel(x0, y0, 352, 152, 'Ribbon cable (end view)');
      b.box(xa - 16, yc - 13, 9 * p + 32, 26, { r: 13, c: C.ink, w: 2, fill: C.panel });
      for (let k = 0; k < 10; k++) disc(b, xa + k * p, yc, 5.5, { fill: cu, c: C.ink, w: 1.2 });
      span(b, xa, yc + 30, xa + p, yc + 30);
      b.line(xa, yc + 16, xa, yc + 36, { c: C.accent, w: 1.2 });
      b.line(xa + p, yc + 16, xa + p, yc + 36, { c: C.accent, w: 1.2 });
      b.text(xa + p + 12, yc + 34.5, '1.27 mm pitch', { a: 'l', sz: 12.5, b: 1, c: C.accent });
      b.text(x0 + 18, y0 + 135, 'many parallel wires in one flat strip of insulation', { a: 'l', sz: 12, c: C.muted });
    }
    return b.svg();
  };

  /* Switch symbols: SPST, SPDT, DPST, DPDT and the two push buttons, drawn in their rest position. */
  B.switchSymbols = function () {
    const b = F.start(724, 216, 'Switch symbols: SPST with two terminals, SPDT with three, DPST with four, DPDT with six, a normally open push button and a normally closed push button');
    const C = b.C;
    const cw = 118, cy = 88;
    const lever = (x1, y1, x2, y2) => b.line(x1, y1, x2, y2, { w: 2.6 });
    const spst = (x, y) => {
      b.line(x + 12, y, x + 30, y);
      b.line(x + 88, y, x + 106, y);
      lever(x + 30, y, x + 82, y - 20);
      b.term(x + 30, y);
      b.term(x + 88, y);
    };
    const spdt = (x, y) => {
      b.line(x + 12, y, x + 30, y);
      b.line(x + 88, y - 15, x + 106, y - 15);
      b.line(x + 88, y + 15, x + 106, y + 15);
      lever(x + 30, y, x + 85, y - 14);
      b.term(x + 30, y);
      b.term(x + 88, y - 15);
      b.term(x + 88, y + 15);
    };
    const link = (x, y1, y2) => b.line(x, y1, x, y2, { c: C.muted, w: 1.6, dash: '4 3' });
    const push = (x, y, closed) => {
      const yb = closed ? y + 7 : y - 14;
      b.line(x + 12, y, x + 36, y);
      b.line(x + 82, y, x + 106, y);
      b.line(x + 30, yb, x + 88, yb, { w: 2.6 });
      b.line(x + 59, yb, x + 59, y - 38, { w: 2.2 });
      b.line(x + 47, y - 38, x + 71, y - 38, { w: 2.6 });
      b.term(x + 36, y);
      b.term(x + 82, y);
    };
    const items = [
      ['SPST', '1 pole, 1 throw', (x) => spst(x, cy)],
      ['SPDT', '1 pole, 2 throws', (x) => spdt(x, cy)],
      ['DPST', '2 poles, 1 throw', (x) => { spst(x, cy - 24); spst(x, cy + 30); link(x + 56, cy - 31, cy + 20); }],
      ['DPDT', '2 poles, 2 throws', (x) => { spdt(x, cy - 30); spdt(x, cy + 34); link(x + 57, cy - 34, cy + 27); }],
      ['Push button, NO', 'push to make', (x) => push(x, cy + 12, false)],
      ['Push button, NC', 'push to break', (x) => push(x, cy + 12, true)],
    ];
    items.forEach((it, i) => {
      const x = 8 + i * cw;
      it[2](x);
      b.text(x + cw / 2, 178, it[0], { b: 1, sz: 13.5 });
      b.text(x + cw / 2, 197, it[1], { sz: 12, c: C.muted });
    });
    b.line(8 + 4 * cw - 2, 30, 8 + 4 * cw - 2, 200, { c: C.line, w: 1.2 });
    return b.svg();
  };

  /* The worked example: which blade fuse for a 4 A fan with a 15 A start-up surge on wire rated 7 A. */
  B.fuseChoice = function () {
    const b = F.start(744, 262, 'A current scale from 0 to 16 amps for the fan example: the fuse rating must lie between 5 amps, 125 percent of the 4 amp running current, and the 7 amp rating of the wire. A 3 amp fuse is below the running current, a fast 5 amp fuse is blown by the 15 amp starting surge, a 5 amp time-delay fuse is right, and a 10 amp fuse is above the wire rating');
    const C = b.C;
    const X = (i) => 40 + i * 27;
    const ya = 116, xt = X(12.6);
    band(b, X(5), 84, X(7) - X(5), 166, C.good, 0.16, 4);
    b.line(X(0), ya, X(16.5), ya, { w: 1.6 });
    for (let i = 0; i <= 16; i += 2) {
      b.line(X(i), ya, X(i), ya + 5, { w: 1.4 });
      b.text(X(i), ya + 19, i + (i === 16 ? ' A' : ''), { sz: 12, c: C.muted });
    }
    b.text(X(6), 30, 'the fuse rating must fall here', { b: 1, sz: 13.5, c: C.good });
    b.text(X(6), 48, 'from 5 A (125 % of the running current) to 7 A', { sz: 12.5, c: C.muted });
    b.arrow(X(6), 56, X(6), 80, { c: C.good, w: 1.6, head: 7 });
    b.arrow(X(4), 88, X(4), ya - 2, { c: C.ink, w: 2, head: 8 });
    b.text(X(4) - 8, 100, 'running: 4 A', { a: 'r', sz: 12.5, b: 1 });
    b.line(X(7), 70, X(7), 250, { c: C.bad, w: 1.8, dash: '5 4' });
    b.text(X(7) + 8, 100, 'wire rated 7 A', { a: 'l', sz: 12.5, b: 1, c: C.bad });
    b.arrow(X(15), 62, X(15), ya - 2, { c: C.analog, w: 2, head: 8 });
    b.text(X(15), 36, 'start-up surge: 15 A', { sz: 12.5, b: 1, c: C.analog });
    b.text(X(15), 53, 'for a fraction of a second', { sz: 12, c: C.muted });
    const rows = [
      [3, '3 A fast: below the running current', false],
      [5, '5 A fast: the surge blows it', false],
      [5, '5 A time-delay: rides through the surge', true],
      [10, '10 A time-delay: too much for the wire', false],
    ];
    rows.forEach((r, k) => {
      const y = 160 + k * 25;
      const c = r[2] ? C.good : C.bad;
      b.line(X(r[0]) + 26, y, xt - 8, y, { c: C.muted, w: 1, dash: '1 4' });
      b.fuse(X(r[0]) - 20, y, X(r[0]) + 20, y, { c, wire: c });
      b.text(xt, y + 4.5, r[2] ? '✓' : '✗', { a: 'l', sz: 14, b: 1, c });
      b.text(xt + 17, y + 4.5, r[1], { a: 'l', sz: 12.5, b: r[2], c: r[2] ? C.good : C.ink });
    });
    return b.svg();
  };

  /* A voltmeter across a good fuse and across a blown one, in a live 12 V circuit. */
  B.fuseTest = function () {
    const b = F.start(724, 262, 'Two live 12 volt circuits with a voltmeter across the fuse. Across a good fuse the meter reads 0 volts and the load has 12 volts; across a blown fuse the meter reads the full 12 volts and the load has 0 volts');
    const C = b.C;
    const draw = (x0, blown) => {
      b.panel(x0, 8, 352, 246, blown ? 'Blown fuse: the meter reads the full supply' : 'Good fuse: the meter reads almost 0 V', { c: blown ? C.bad : C.good });
      const xS = x0 + 62, xR = x0 + 268, yT = 122, yB = 206, xa = x0 + 118, xb = x0 + 196;
      b.wire([[xS, 142], [xS, yT], [xa, yT]]);
      b.fuse(xa, yT, xb, yT, { blown, c: blown ? C.bad : C.ink });
      b.wire([[xb, yT], [xR, yT]]);
      b.res(xR, yT, xR, yB);
      b.wire([[xR, yB], [xS, yB], [xS, 186]]);
      b.bat(xS, 142, xS, 186);
      b.text(xS - 20, 169, '12 V', { a: 'r', b: 1, sz: 14 });
      // the voltmeter across the fuse
      const xm = (xa + xb) / 2, ym = 70;
      b.wire([[xa + 8, yT], [xa + 8, ym], [xm - 14, ym]], { c: C.accent, w: 1.8 });
      b.wire([[xm + 14, ym], [xb - 8, ym], [xb - 8, yT]], { c: C.accent, w: 1.8 });
      b.dot(xa + 8, yT, { c: C.accent, r: 3.5 });
      b.dot(xb - 8, yT, { c: C.accent, r: 3.5 });
      b.meter(xm, ym, 'V');
      b.text(xb + 4, ym + 5, blown ? '12 V' : '0 V', { a: 'l', sz: 15, b: 1, c: C.accent });
      b.text(xm, yT + 24, blown ? 'open' : 'fuse', { sz: 12.5, c: blown ? C.bad : C.muted, b: blown });
      b.text(xR + 18, 160, 'load', { a: 'l', sz: 12.5, c: C.muted });
      b.text(xR + 18, 178, blown ? '0 V' : '12 V', { a: 'l', sz: 14, b: 1 });
      if (blown) {
        b.text(x0 + 168, yB - 12, 'no current', { sz: 12.5, c: C.muted });
      } else {
        b.flow(x0 + 232, yT, 1, 0);
        b.flow(x0 + 168, yB, -1, 0);
      }
      b.text(x0 + 176, 240, blown ? 'no current, so all 12 V appears across the gap' : 'a good fuse is almost a piece of wire: no drop', { sz: 12, c: C.muted });
    };
    draw(4, false);
    draw(368, true);
    return b.svg();
  };

  /* ============================================================ batteries, cells and internal resistance */

  /* Three AA cells in series and two in parallel: voltage, capacity and internal resistance of each pack. */
  B.cellsSeriesParallel = function () {
    const b = F.start(724, 244, 'Three 1.5 volt cells in series give 4.5 volts with the capacity of one cell and three times the internal resistance; two cells in parallel give 1.5 volts with twice the capacity and half the internal resistance');
    const C = b.C;
    const ends = (xa, xb, y) => {
      post(b, xa, y, C.pos);
      post(b, xb, y, C.neg);
      b.text(xa, y - 13, '+', { b: 1, sz: 15, c: C.pos });
      b.text(xb, y - 13, '−', { b: 1, sz: 15, c: C.neg });
    };
    {
      const x0 = 4, y = 104, xa = x0 + 34, xb = x0 + 318;
      b.panel(x0, 8, 352, 228, 'Series: the voltages add');
      b.text(x0 + 14, 50, 'three AA cells, each 1.5 V, 2.5 Ah and 0.15 Ω', { a: 'l', sz: 12.5, c: C.muted });
      b.line(xa, y, x0 + 70, y);
      for (let k = 0; k < 3; k++) {
        const x = x0 + 70 + k * 86;
        b.bat(x, y, x + 40, y);
        b.line(x + 40, y, k < 2 ? x + 86 : xb, y);
        b.text(x + 20, y + 34, '1.5 V', { sz: 12.5, c: C.muted });
      }
      ends(xa, xb, y);
      span(b, xa, 156, xb, 156);
      b.text(x0 + 176, 177, '3 × 1.5 = 4.5 V', { b: 1, sz: 14, c: C.accent });
      b.text(x0 + 176, 201, 'capacity: 2.5 Ah, the same as one cell', { sz: 12.5 });
      b.text(x0 + 176, 220, 'internal resistance: 3 × 0.15 = 0.45 Ω', { sz: 12.5 });
    }
    {
      const x0 = 368, y = 104, xa = x0 + 50, xb = x0 + 302, xl = x0 + 118, xr = x0 + 234;
      b.panel(x0, 8, 352, 228, 'Parallel: the capacities add');
      b.text(x0 + 14, 50, 'two of the same cells', { a: 'l', sz: 12.5, c: C.muted });
      b.line(xa, y, xl, y);
      b.line(xr, y, xb, y);
      b.line(xl, y - 24, xl, y + 24);
      b.line(xr, y - 24, xr, y + 24);
      [y - 24, y + 24].forEach((yy) => {
        b.line(xl, yy, xl + 38, yy);
        b.bat(xl + 38, yy, xl + 78, yy);
        b.line(xl + 78, yy, xr, yy);
      });
      b.dot(xl, y);
      b.dot(xr, y);
      ends(xa, xb, y);
      span(b, xa, 156, xb, 156);
      b.text(x0 + 176, 177, '1.5 V, the same as one cell', { b: 1, sz: 14, c: C.accent });
      b.text(x0 + 176, 201, 'capacity: 2 × 2.5 = 5 Ah', { sz: 12.5 });
      b.text(x0 + 176, 220, 'internal resistance: 0.15 / 2 = 0.075 Ω', { sz: 12.5 });
    }
    return b.svg();
  };

  /* The worked example: six 3.6 V, 3.0 Ah, 0.05 Ω cells as a 3S2P pack. */
  B.pack3s2p = function () {
    const b = F.start(680, 256, 'A 3S2P pack: three groups in series, each group two cells in parallel. Each pair gives 3.6 volts, 6.0 amp-hours and 0.025 ohms; the pack gives 10.8 volts, 6.0 amp-hours, 0.075 ohms and 64.8 watt-hours');
    const C = b.C;
    const y = 104, gx = [200, 340, 480], xa = 80, xb = 600;
    b.text(340, 26, 'six cells, each 3.6 V, 3.0 Ah and 0.05 Ω', { sz: 12.5, c: C.muted });
    gx.forEach((x, k) => {
      b.box(x - 58, 46, 116, 116, { dash: '6 4' });
      b.line(x - 44, y - 30, x - 44, y + 30);
      b.line(x + 44, y - 30, x + 44, y + 30);
      [y - 30, y + 30].forEach((yy) => {
        b.line(x - 44, yy, x - 20, yy);
        b.bat(x - 20, yy, x + 20, yy);
        b.line(x + 20, yy, x + 44, yy);
      });
      b.dot(x - 44, y);
      b.dot(x + 44, y);
      b.line(x + 44, y, k < 2 ? gx[k + 1] - 44 : xb, y);
      b.text(x, 182, 'pair: 3.6 V, 6.0 Ah', { sz: 12.5, b: 1 });
      b.text(x, 199, '0.05 / 2 = 0.025 Ω', { sz: 12.5, c: C.muted });
    });
    b.line(xa, y, gx[0] - 44, y);
    post(b, xa, y, C.pos);
    post(b, xb, y, C.neg);
    b.text(xa, y - 13, '+', { b: 1, sz: 15, c: C.pos });
    b.text(xb, y - 13, '−', { b: 1, sz: 15, c: C.neg });
    span(b, xa, 220, xb, 220);
    b.text(340, 244, 'three pairs in series: 10.8 V, 6.0 Ah, 0.075 Ω, 64.8 Wh', { b: 1, sz: 14, c: C.accent });
    return b.svg();
  };

  /* Discharge curves of a 3.0 Ah lithium-ion cell at 0.2C and 2C, from the Tremblay–Dessaint battery model:
   * V = E0 − R·i − K·Q/(Q − q)·(q + i) + A·exp(−B·q), q = charge delivered (Ah). */
  B.dischargeCurves = function () {
    const b = F.start(680, 336, 'Terminal voltage of a 3.0 amp-hour lithium-ion cell against the charge delivered, at 0.6 amps and at 6 amps. Both curves start near 4.2 volts, fall gently through the nominal 3.6 to 3.7 volts and drop steeply at the end; the 6 amp curve lies about 0.3 volts lower and reaches the 3.0 volt cut-off sooner');
    const C = b.C;
    const Q = 3.0, E0 = 3.7, R = 0.05, Kp = 0.004, A = 0.53, Bx = 1.2, CUT = 3.0;
    const V = (q, i) => E0 - R * i - ((Kp * Q) / (Q - q)) * (q + i) + A * Math.exp(-Bx * q);
    const end = (i) => { // charge delivered when the voltage reaches the cut-off (bisection)
      let lo = 0, hi = Q - 1e-6;
      for (let k = 0; k < 60; k++) {
        const m = (lo + hi) / 2;
        if (V(m, i) > CUT) lo = m; else hi = m;
      }
      return lo;
    };
    const P = b.plot({ x: 74, y: 34, w: 560, h: 236, x0: 0, x1: 3.2, y0: 2.8, y1: 4.4 });
    P.yticks([3.0, 3.4, 3.8, 4.2], (v) => v.toFixed(1) + ' V');
    P.xticks([0, 0.5, 1, 1.5, 2, 2.5, 3], (v) => String(v));
    P.axes();
    b.text(P.X(1.6), 322, 'charge delivered, in Ah (the cell is rated 3.0 Ah)', { sz: 12.5, c: C.muted });
    b.text(74, 22, 'terminal voltage', { a: 'l', sz: 12.5, c: C.muted });
    b.line(P.X(0), P.Y(CUT), P.X(3.2), P.Y(CUT), { c: C.bad, w: 1.6, dash: '6 5' });
    b.text(P.X(0.06), P.Y(CUT) - 7, 'cut-off 3.0 V: stop discharging here', { a: 'l', sz: 12.5, c: C.bad, b: 1 });
    b.line(P.X(0), P.Y(3.6), P.X(3.2), P.Y(3.6), { c: C.muted, w: 1.2, dash: '3 4' });
    b.text(P.X(3.2), P.Y(3.6) - 7, 'nominal 3.6 V', { a: 'r', sz: 12.5, c: C.muted });
    [[0.6, C.accent, '0.2C (0.6 A)'], [6, C.analog, '2C (6 A)']].forEach(([i, c, name]) => {
      const qe = end(i);
      P.curve((q) => V(q, i), 0, qe, { c, w: 2.6, n: 240 });
      b.dot(P.X(qe), P.Y(CUT), { c, r: 4.5 });
      b.text(P.X(1.1), P.Y(V(1.1, i)) + (i > 1 ? 22 : -10), name, { sz: 13, b: 1, c });
    });
    b.dot(P.X(0), P.Y(V(0, 0.6)), { c: C.accent, r: 4.5 });
    b.text(P.X(0.06), P.Y(4.2) - 10, 'full: 4.2 V', { a: 'l', sz: 12.5, b: 1 });
    // the gap between the curves, and where each one ends
    const qg = 2.0;
    span(b, P.X(qg), P.Y(V(qg, 0.6)) + 3, P.X(qg), P.Y(V(qg, 6)) - 3, C.ink);
    b.text(P.X(qg) + 9, (P.Y(V(qg, 0.6)) + P.Y(V(qg, 6))) / 2 + 4, 'extra loss inside at 6 A', { a: 'l', sz: 12.5 });
    const q1 = end(0.6), q2 = end(6);
    b.text(P.X(q2) - 8, P.Y(CUT) + 19, 'at 2C: ' + q2.toFixed(2) + ' Ah', { a: 'r', sz: 12.5, b: 1, c: C.analog });
    b.text(P.X(q1) + 9, P.Y(CUT) - 8, q1.toFixed(2) + ' Ah', { a: 'l', sz: 12.5, b: 1, c: C.accent });
    return b.svg();
  };

  /* The worked example: run time of a 100 Ah, 20-hour-rate lead-acid battery, t = H (C / (I H))^k with k = 1.2,
   * against the simple estimate C / I. Both axes are logarithmic, so both laws are straight lines. */
  B.peukert = function () {
    const b = F.start(640, 340, 'Run time against discharge current for a 100 amp-hour lead-acid battery on logarithmic axes. The simple estimate C over I and Peukert’s law with k equal to 1.2 meet at the rated point, 5 amps for 20 hours. At 25 amps the simple estimate gives 4 hours and Peukert’s law 2.9 hours');
    const C = b.C;
    const Cap = 100, H = 20, k = 1.2;
    const tIdeal = (i) => Cap / i;
    const tPeu = (i) => H * Math.pow(Cap / (i * H), k);
    const lg = (v) => Math.log(v) / Math.LN10;
    const P = b.plot({ x: 74, y: 30, w: 520, h: 250, x0: 2, x1: 100, y0: lg(0.4), y1: lg(100), log: true });
    P.yticks([0.5, 1, 2, 5, 10, 20, 50, 100].map(lg), (v) => sig(Math.pow(10, v), 2) + ' h');
    P.xticks([2, 5, 10, 20, 50, 100], (v) => v + ' A');
    P.axes();
    b.text(P.X(14.1), 326, 'discharge current (logarithmic scale)', { sz: 12.5, c: C.muted });
    b.text(74, 20, 'run time', { a: 'l', sz: 12.5, c: C.muted });
    const pts = (fn) => [2, 100].map((i) => [i, lg(fn(i))]);
    P.path(pts(tIdeal), { c: C.muted, w: 2, dash: '7 5' });
    P.path(pts(tPeu), { c: C.accent, w: 2.6 });
    b.line(P.X(25), P.Y(lg(0.4)), P.X(25), P.Y(lg(tIdeal(25))), { c: C.muted, w: 1.2, dash: '3 4' });
    b.text(P.X(25) + 6, P.Y(lg(0.4)) - 7, '25 A', { sz: 12, c: C.muted, a: 'l' });
    b.dot(P.X(5), P.Y(lg(20)), { r: 5 });
    b.text(P.X(5) + 12, P.Y(lg(20)) - 10, 'rated: 5 A for 20 h (100 Ah)', { a: 'l', sz: 12.5, b: 1 });
    disc(b, P.X(25), P.Y(lg(tIdeal(25))), 5, { fill: C.bg, c: C.muted, w: 2 });
    b.text(P.X(25) + 12, P.Y(lg(tIdeal(25))) - 6, 'C / I says ' + sig(tIdeal(25), 2) + ' h', { a: 'l', sz: 12.5, c: C.muted, b: 1 });
    b.dot(P.X(25), P.Y(lg(tPeu(25))), { c: C.accent, r: 5 });
    b.text(P.X(25) - 12, P.Y(lg(tPeu(25))) + 15, 'Peukert: ' + tPeu(25).toFixed(1) + ' h', { a: 'r', sz: 12.5, c: C.accent, b: 1 });
    b.text(P.X(2.3), P.Y(lg(tPeu(2.3))) - 14, 'below the rated current it lasts a little longer than C / I', { a: 'l', sz: 12, c: C.muted });
    return b.svg();
  };

  /* A real source: an ideal EMF in series with its internal resistance, feeding a load. */
  B.sourceModel = function () {
    const b = F.start(600, 258, 'A battery modeled as an ideal EMF E in series with an internal resistance r, inside a dashed box with only two terminals reachable, connected to a load resistance R L. The current I flows around the loop, I r is lost inside, and the terminal voltage is V equals E minus I r');
    const C = b.C;
    const xB = 132, xT = 276, xL = 486, yT = 60, yB = 206;
    b.box(22, 28, xT - 22, 208, { dash: '6 4' });
    b.text(36, 50, 'inside the battery', { a: 'l', sz: 12.5, c: C.muted });
    b.res(xB, yT, xB, 130, { len: 44, c: C.analog, w: 2.4 });
    b.bat(xB, 130, xB, yB);
    b.wire([[xB, yT], [xL, yT]]);
    b.res(xL, yT, xL, yB);
    b.wire([[xL, yB], [xB, yB]]);
    post(b, xT, yT, C.pos);
    post(b, xT, yB, C.neg);
    b.text(xT + 13, yT - 10, '+', { b: 1, sz: 15, c: C.pos });
    b.text(xT + 13, yB + 20, '−', { b: 1, sz: 15, c: C.neg });
    b.text(xB + 18, 93, 'r', { a: 'l', b: 1, sz: 16, it: 1, c: C.analog });
    b.text(xB + 18, 111, 'internal resistance', { a: 'l', sz: 12.5, c: C.muted });
    b.text(xB - 18, 93, 'I r', { a: 'r', b: 1, sz: 14, it: 1, c: C.analog });
    b.text(xB - 18, 111, 'lost inside', { a: 'r', sz: 12.5, c: C.muted });
    b.text(xB + 26, 165, 'E', { a: 'l', b: 1, sz: 16, it: 1 });
    b.text(xB + 26, 183, 'ideal EMF', { a: 'l', sz: 12.5, c: C.muted });
    b.flow(380, yT, 1, 0);
    b.text(380, yT - 14, 'I', { b: 1, sz: 15, it: 1, c: C.analog });
    b.flow(380, yB, -1, 0);
    b.arrow(336, yB - 10, 336, yT + 10, { c: C.accent, w: 2, head: 9 });
    b.text(348, 130, 'V = E − I r', { a: 'l', b: 1, sz: 15, c: C.accent });
    b.text(348, 149, 'terminal voltage', { a: 'l', sz: 12.5, c: C.muted });
    b.text(xL + 18, 130, 'R_L', { a: 'l', b: 1, sz: 15 });
    b.text(xL + 18, 149, 'load', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* The worked example: the 9 V battery with E = 9.40 V and r = 1.71 Ω. Its terminal voltage against current is the
   * straight line V = E − I r; each load is a line V = I R through the origin, and they meet at the operating point. */
  B.loadLine = function () {
    const b = F.start(680, 346, 'Terminal voltage against current for the battery of the example: a straight line from 9.40 volts at no current down to zero at the short-circuit current of 5.5 amps, falling 1.71 volts for each amp. The 47 ohm load meets it at 0.193 amps and 9.07 volts, the 10 ohm load at 0.803 amps and 8.03 volts');
    const C = b.C;
    const E = 9.4, r = 1.71;
    const V = (i) => E - i * r;
    const P = b.plot({ x: 74, y: 48, w: 560, h: 234, x0: 0, x1: 6, y0: 0, y1: 10 });
    P.yticks([0, 2, 4, 6, 8, 10], (v) => v + ' V');
    P.xticks([0, 1, 2, 3, 4, 5, 6], (v) => v + ' A');
    P.axes();
    b.text(P.X(3), 334, 'current drawn from the battery', { sz: 12.5, c: C.muted });
    b.text(P.X(6), 20, 'terminal voltage against current', { a: 'r', sz: 12.5, c: C.muted });
    b.line(P.X(0), P.Y(E), P.X(6), P.Y(E), { c: C.muted, w: 1.2, dash: '3 4' });
    b.text(P.X(6), P.Y(E) - 7, 'E = 9.40 V', { a: 'r', sz: 12.5, c: C.muted, b: 1 });
    // the loads
    [[47, '47 Ω'], [10, '10 Ω']].forEach(([R, name]) => {
      P.path([[0, 0], [10 / R, 10]], { c: C.analog, w: 1.6, dash: '6 4' });
      b.text(P.X(10 / R) + 2, 40, name + ' load', { sz: 12.5, b: 1, c: C.analog, a: 'l' });
    });
    // the battery
    P.path([[0, E], [E / r, 0]], { c: C.accent, w: 2.8 });
    // what is lost inside, at 4 A
    span(b, P.X(4.5), P.Y(E) + 3, P.X(4.5), P.Y(V(4.5)) - 3, C.analog);
    b.text(P.X(4.5) + 10, P.Y((E + V(4.5)) / 2) + 4, 'I r, lost inside', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    // the slope
    b.wire([[P.X(2), P.Y(V(2))], [P.X(3), P.Y(V(2))], [P.X(3), P.Y(V(3))]], { c: C.muted, w: 1.4, dash: '3 3' });
    b.text(P.X(2.5), P.Y(V(2)) - 7, '1 A more', { sz: 12, c: C.muted });
    b.text(P.X(3) + 8, P.Y(V(2.5)) + 4, '1.71 V less', { a: 'l', sz: 12, c: C.muted });
    b.text(P.X(1.75), P.Y(V(1.75)) + 44, 'V = E − I r', { a: 'r', sz: 14, b: 1, c: C.accent });
    // the points
    const pt = (i, label, lx, ly) => {
      leader(b, P.X(i), P.Y(V(i)), lx - 6, ly - 4);
      b.dot(P.X(i), P.Y(V(i)), { c: C.accent, r: 4.5 });
      b.text(lx, ly, label, { a: 'l', sz: 12.5, b: 1 });
    };
    pt(0, 'no load: 0 A, 9.40 V', P.X(1.3), 78);
    pt(9.07 / 47, '47 Ω: 0.193 A, 9.07 V (measured)', P.X(1.5), 99);
    pt(E / (10 + r), '10 Ω: 0.803 A, 8.03 V (predicted)', P.X(1.7), 120);
    b.dot(P.X(E / r), P.Y(0), { c: C.accent, r: 4.5 });
    b.text(P.X(6), P.Y(0) - 56, 'short circuit:', { a: 'r', sz: 12.5, b: 1 });
    b.text(P.X(6), P.Y(0) - 39, 'E / r = 5.5 A', { a: 'r', sz: 12.5, b: 1 });
    return b.svg();
  };

  /* The worked example: load power from a 2.0 V, 50 Ω source, P = E² R / (R + r)², against the load resistance. */
  B.maxPower = function () {
    const b = F.start(680, 336, 'Load power against load resistance for a 2 volt source with 50 ohms internal resistance, on a logarithmic resistance scale. The curve peaks at 20 milliwatts when the load is 50 ohms; loads of 10 ohms and 250 ohms both receive 11.1 milliwatts');
    const C = b.C;
    const E = 2, r = 50;
    const Pw = (R) => ((E * E * R) / ((R + r) * (R + r))) * 1000; // mW
    const eff = (R) => Math.round((100 * R) / (R + r));
    const P = b.plot({ x: 74, y: 34, w: 560, h: 236, x0: 1, x1: 10000, y0: 0, y1: 24, log: true });
    P.yticks([0, 5, 10, 15, 20], (v) => v + ' mW');
    P.xticks([1, 10, 100, 1000, 10000], (v) => (v >= 1000 ? v / 1000 + ' kΩ' : v + ' Ω'));
    P.axes();
    b.text(P.X(100), 322, 'load resistance R_L (logarithmic scale)', { sz: 12.5, c: C.muted });
    b.text(74, 22, 'power in the load', { a: 'l', sz: 12.5, c: C.muted });
    b.line(P.X(r), P.Y(0), P.X(r), P.Y(Pw(r)), { c: C.muted, w: 1.2, dash: '3 4' });
    b.line(P.X(10), P.Y(Pw(10)), P.X(250), P.Y(Pw(250)), { c: C.muted, w: 1.2, dash: '3 4' });
    P.curve(Pw, 1, 10000, { c: C.accent, w: 2.6, n: 240 });
    [10, 50, 250].forEach((R) => b.dot(P.X(R), P.Y(Pw(R)), { c: R === r ? C.accent : C.analog, r: 5 }));
    b.text(P.X(r), P.Y(Pw(r)) - 26, 'matched, R_L = r = 50 Ω', { sz: 12.5, b: 1, c: C.accent });
    b.text(P.X(r), P.Y(Pw(r)) - 10, '20 mW, ' + eff(50) + ' % efficient', { sz: 12.5, b: 1, c: C.accent });
    b.text(P.X(10) - 12, P.Y(Pw(10)) - 6, '10 Ω: ' + Pw(10).toFixed(1) + ' mW', { a: 'r', sz: 12.5, b: 1, c: C.analog });
    b.text(P.X(10) - 12, P.Y(Pw(10)) + 11, eff(10) + ' % efficient', { a: 'r', sz: 12.5, c: C.muted });
    b.text(P.X(250) + 12, P.Y(Pw(250)) - 6, '250 Ω: ' + Pw(250).toFixed(1) + ' mW', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(P.X(250) + 12, P.Y(Pw(250)) + 11, eff(250) + ' % efficient', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Ideal voltage and current sources: the symbol of each, and its voltage against current beside a real source. */
  B.idealSources = function () {
    const b = F.start(724, 250, 'An ideal voltage source, drawn as a circle with plus and minus, keeps the same voltage at any current: a horizontal line, where a real source droops. An ideal current source, drawn as a circle with an arrow, keeps the same current at any voltage: a vertical line, where a real one leans');
    const C = b.C;
    const draw = (x0, isV) => {
      b.panel(x0, 8, 352, 234, isV ? 'Ideal voltage source: r = 0' : 'Ideal current source: r = ∞');
      const xs = x0 + 62, yc = 134;
      b.line(xs, yc - 56, xs, yc - 20);
      b.line(xs, yc + 20, xs, yc + 56);
      b.term(xs, yc - 56);
      b.term(xs, yc + 56);
      disc(b, xs, yc, 20, { fill: C.bg, c: C.ink, w: 2.2 });
      if (isV) {
        b.text(xs, yc - 3, '+', { b: 1, sz: 15, c: C.pos });
        b.text(xs, yc + 14, '−', { b: 1, sz: 15, c: C.neg });
      } else {
        b.arrow(xs, yc + 12, xs, yc - 13, { head: 8, w: 2.2 });
      }
      b.text(xs, 222, 'its symbol', { sz: 12.5, c: C.muted });
      const P = b.plot({ x: x0 + 150, y: 62, w: 168, h: 130, x0: 0, x1: 1, y0: 0, y1: 1 });
      P.axes();
      b.text(x0 + 142, 70, 'V', { a: 'r', b: 1, sz: 14, it: 1 });
      b.text(x0 + 322, 212, 'I', { a: 'r', b: 1, sz: 14, it: 1 });
      if (isV) {
        P.path([[0, 0.75], [1, 0.75]], { c: C.accent, w: 2.8 });
        P.path([[0, 0.75], [1, 0.42]], { c: C.analog, w: 2, dash: '6 4' });
        b.text(P.X(0.06), P.Y(0.75) - 9, 'ideal: V stays the same', { a: 'l', sz: 12.5, b: 1, c: C.accent });
        b.text(P.X(0.98), P.Y(0.42) + 20, 'real: V = E − I r', { a: 'r', sz: 12.5, b: 1, c: C.analog });
      } else {
        P.path([[0.7, 0], [0.7, 1]], { c: C.accent, w: 2.8 });
        P.path([[0.7, 0], [0.5, 1]], { c: C.analog, w: 2, dash: '6 4' });
        b.text(P.X(0.7) + 8, P.Y(0.52), 'ideal: the', { a: 'l', sz: 12.5, b: 1, c: C.accent });
        b.text(P.X(0.7) + 8, P.Y(0.52) + 16, 'same I at', { a: 'l', sz: 12.5, b: 1, c: C.accent });
        b.text(P.X(0.7) + 8, P.Y(0.52) + 32, 'any voltage', { a: 'l', sz: 12.5, b: 1, c: C.accent });
        b.text(P.X(0.52) - 8, P.Y(0.8), 'real: I falls a', { a: 'r', sz: 12.5, b: 1, c: C.analog });
        b.text(P.X(0.52) - 8, P.Y(0.8) + 16, 'little as V rises', { a: 'r', sz: 12.5, b: 1, c: C.analog });
      }
    };
    draw(4, true);
    draw(368, false);
    return b.svg();
  };
})();
