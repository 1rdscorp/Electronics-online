/* Lesson: Building circuits: breadboards, soldering and PCBs (analog / practical). */
(function () {
  'use strict';
  const K = EL.practicalKit;
  const S = K.svg;

  /* ------------------------------------------------------------------ figures (EL.practicalKit.fig) */

  /** Schematic conventions: rails, designators, values, net labels and junction dots. */
  function conventionsSvg() {
    const b = K.fig(760, 316, 'Schematic conventions. An LED driver drawn with a plus 5 volt power symbol, reference designators R1, D1, Q1 and R2 with their values, a ground symbol, and two net labels named LED_ON that join the output of U1 to R2 without a wire; beside it, a T-junction with a dot, a crossing without a dot that is not a connection, and a four-way junction to avoid');
    const C = b.C;
    b.panel(10, 10, 480, 296, 'One circuit, drawn the usual way');
    const x = 330;
    // +5V, R1, D1, Q1, ground
    b.line(x - 13, 66, x + 13, 66, { w: 2.4 });
    b.text(x, 58, '+5V', { sz: 13, b: 1 });
    b.res(x, 66, x, 124, { len: 40 });
    b.raw(S.diode(x, 124, x, 164, { kind: 'led', color: C.ink, fill: C.bg, arrowColor: C.analog }));
    const q = S.npn(x - 8.4, 196, 20, { color: C.ink });
    b.raw(q.svg);
    b.line(x, 164, x, q.c[1]);
    b.line(x, q.e[1], x, 244);
    b.gnd(x, 244);
    b.text(x + 20, 91, 'R1', { sz: 13, b: 1, a: 'l' });
    b.text(x + 20, 107, '330 Ω', { sz: 12.5, c: C.muted, a: 'l' });
    b.text(x + 26, 150, 'D1', { sz: 13, b: 1, a: 'l' });
    b.text(x + 22, 201, 'Q1', { sz: 13, b: 1, a: 'l' });
    // R2 and the two net labels
    b.res(238, 196, q.b[0], 196, { len: 34 });
    b.text(266, 180, 'R2', { sz: 13, b: 1 });
    b.text(266, 218, '4.7 kΩ', { sz: 12.5, c: C.muted });
    const flag = (fx) => {
      b.poly([[fx, 186], [fx + 54, 186], [fx + 64, 196], [fx + 54, 206], [fx, 206]], { fill: C.bg, c: C.accent, w: 1.8 });
      b.plain(fx + 29, 200.5, 'LED_ON', { sz: 12, b: 1, c: C.accent });
    };
    b.rect(28, 164, 56, 64, { r: 6, fill: C.panel, c: C.ink, w: 1.8 });
    b.text(56, 200.5, 'U1', { sz: 13, b: 1 });
    b.line(84, 196, 100, 196);
    flag(100);
    flag(174);
    b.text(169, 150, 'net labels: same name, same net', { sz: 12.5, c: C.accent, b: 1 });
    b.leader(134, 156, 134, 182, { c: C.accent });
    b.leader(204, 156, 204, 182, { c: C.accent });
    // what the symbols are
    const call = (y, s1, s2, tx, ty) => {
      b.leader(402, y - 4, tx, ty);
      b.text(408, y, s1, { sz: 12, c: C.muted, a: 'l' });
      if (s2) b.text(408, y + 15, s2, { sz: 12, c: C.muted, a: 'l' });
    };
    call(60, 'power', 'symbol', x + 20, 60);
    call(96, 'designator', 'and value', x + 62, 94);
    call(256, 'ground', 'symbol', x + 16, 258);
    // junctions
    b.panel(500, 10, 250, 296, 'Junction dots');
    const jx = 548;
    b.line(jx - 28, 76, jx + 28, 76);
    b.line(jx, 76, jx, 110);
    b.dot(jx, 76, { r: 4.5 });
    b.text(jx + 44, 88, 'joined: a dot', { sz: 12.5, b: 1, c: C.good, a: 'l' });
    b.line(jx - 28, 166, jx + 28, 166);
    b.line(jx, 136, jx, 196);
    b.text(jx + 44, 162, 'crossing, no dot:', { sz: 12.5, b: 1, a: 'l' });
    b.text(jx + 44, 178, 'not joined', { sz: 12.5, b: 1, a: 'l' });
    b.line(jx - 28, 250, jx + 28, 250);
    b.line(jx, 220, jx, 280);
    b.dot(jx, 250, { r: 4.5 });
    b.text(jx + 44, 238, 'four-way with a dot:', { sz: 12.5, b: 1, c: C.bad, a: 'l' });
    b.text(jx + 44, 254, 'avoid it. If the dot is', { sz: 12, c: C.muted, a: 'l' });
    b.text(jx + 44, 270, 'lost, the meaning changes', { sz: 12, c: C.muted, a: 'l' });
    return b.svg();
  }

  /** The copper side of stripboard and of perfboard. */
  function boardsSvg() {
    const b = K.fig(760, 282, 'The copper side of two prototyping boards. Stripboard has parallel copper strips, each joining a whole row of holes, and one strip has been cut at a hole. Perfboard has a separate copper pad around every hole, and three pads have been joined with a wire and solder');
    const C = b.C;
    const hole = (x, y) => b.circle(x, y, 4, { fill: C.bg, c: C.ink, w: 1 });
    const draw = (x0, strip) => {
      b.panel(x0, 10, 366, 262, strip ? 'Stripboard, copper side' : 'Perfboard, copper side');
      b.rect(x0 + 38, 50, 290, 172, { r: 6, fill: C.good, fop: 0.22, c: C.good, w: 1.4 });
      for (let r = 0; r < 5; r++) {
        const y = 72 + r * 32;
        if (strip) b.rect(x0 + 46, y - 10, 274, 20, { r: 3, fill: C.copper, c: C.ink, w: 1 });
        for (let k = 0; k < 9; k++) {
          const x = x0 + 63 + k * 30;
          if (!strip) b.circle(x, y, 9.5, { fill: C.copper, c: C.ink, w: 1 });
          hole(x, y);
        }
      }
      if (strip) {
        // one strip outlined, and a cut in another
        b.rect(x0 + 43, 59, 280, 26, { r: 5, c: C.accent, w: 2.2 });
        const cx = x0 + 63 + 4 * 30, cy = 72 + 4 * 32;
        b.rect(cx - 9, cy - 11.5, 18, 23, { fill: C.bg, c: 'none', w: 0 });
        b.rect(cx - 9, cy - 11.5, 18, 23, { fill: C.good, fop: 0.22, c: 'none', w: 0 });
        b.circle(cx, cy, 8, { c: C.ink, w: 1, dash: '2 2' });
        hole(cx, cy);
        b.leader(cx, cy + 12, cx, 230);
        b.text(cx, 243, 'a cut: the strip stops here', { sz: 12.5, b: 1 });
        b.text(x0 + 352, 33, 'one strip: one node', { sz: 12.5, b: 1, c: C.accent, a: 'r' });
        b.leader(x0 + 300, 38, x0 + 300, 58, { c: C.accent });
        b.text(x0 + 183, 262, 'Each strip joins a whole row of holes.', { sz: 12.5 });
      } else {
        const y = 72 + 4 * 32;
        const xs = [2, 3, 4].map((k) => x0 + 63 + k * 30);
        b.line(xs[0], y, xs[2], y, { c: C.ink, w: 3 });
        xs.forEach((x) => b.circle(x, y, 8, { fill: C.metal, c: C.ink, w: 1.2 }));
        const x2 = x0 + 63 + 6 * 30;
        b.line(x2, 72 + 32, x2, 72 + 3 * 32, { c: C.ink, w: 3 });
        [1, 3].forEach((r) => b.circle(x2, 72 + r * 32, 8, { fill: C.metal, c: C.ink, w: 1.2 }));
        b.leader(xs[1], y + 10, xs[1], 230);
        b.text(x0 + 183, 243, 'pads joined by a wire or a bent lead, and solder', { sz: 12.5, b: 1 });
        b.text(x0 + 183, 262, 'Every hole has its own pad: you make each connection.', { sz: 12.5 });
      }
    };
    draw(10, true);
    draw(384, false);
    return b.svg();
  }

  /** Through-hole and surface-mount parts in cross-section. */
  function mountSvg() {
    const b = K.fig(760, 236, 'Cross-sections of a board with a through-hole resistor, whose leads pass through holes and are soldered to pads on the far side, and with a much smaller surface-mount chip resistor soldered to pads on the same side it sits on');
    const C = b.C;
    const board = (x0) => b.rect(x0 + 36, 124, 294, 20, { fill: C.good, fop: 0.25, c: C.good, w: 1.4 });
    const solder = { fill: C.metal, c: C.ink, w: 1.2 };
    // ---- through-hole
    let x0 = 10;
    b.panel(x0, 10, 366, 216, 'Through-hole');
    board(x0);
    [x0 + 100, x0 + 266].forEach((x) => {
      b.rect(x - 5, 123, 10, 22, { fill: C.bg });
      b.rect(x - 17, 144, 12, 4, { fill: C.copper });
      b.rect(x + 5, 144, 12, 4, { fill: C.copper });
      b.shape('M' + (x - 16) + ' 148 Q' + (x - 4) + ' 150 ' + (x - 2.5) + ' 166 L' + (x + 2.5) + ' 166 Q' + (x + 4) + ' 150 ' + (x + 16) + ' 148 Z', solder);
    });
    b.wire([[x0 + 140, 86], [x0 + 100, 86], [x0 + 100, 170]], { c: C.wire, w: 3.4 });
    b.wire([[x0 + 226, 86], [x0 + 266, 86], [x0 + 266, 170]], { c: C.wire, w: 3.4 });
    b.rect(x0 + 140, 72, 86, 28, { r: 10, fill: C.panel, c: C.ink, w: 1.8 });
    b.text(x0 + 183, 91, 'resistor', { sz: 12.5 });
    b.leader(x0 + 108, 134, x0 + 150, 190);
    b.text(x0 + 183, 204, 'each lead passes through a hole', { sz: 12.5, b: 1 });
    b.text(x0 + 183, 220, 'and is soldered to a pad on the far side', { sz: 12.5, c: C.muted });
    // ---- surface-mount
    x0 = 384;
    b.panel(x0, 10, 366, 216, 'Surface-mount');
    board(x0);
    const cx = x0 + 183;
    b.rect(cx - 34, 120, 24, 4, { fill: C.copper });
    b.rect(cx + 10, 120, 24, 4, { fill: C.copper });
    b.shape('M' + (cx - 33) + ' 120 Q' + (cx - 23) + ' 119 ' + (cx - 21) + ' 108 L' + (cx - 21) + ' 120 Z', solder);
    b.shape('M' + (cx + 33) + ' 120 Q' + (cx + 23) + ' 119 ' + (cx + 21) + ' 108 L' + (cx + 21) + ' 120 Z', solder);
    b.rect(cx - 21, 104, 42, 16, { r: 2, fill: C.panel, c: C.ink, w: 1.8 });
    b.rect(cx - 21, 104, 8, 16, { r: 2, fill: C.metal, c: C.ink, w: 1.2 });
    b.rect(cx + 13, 104, 8, 16, { r: 2, fill: C.metal, c: C.ink, w: 1.2 });
    b.text(cx, 92, 'chip resistor', { sz: 12.5 });
    b.leader(cx - 24, 126, cx - 40, 190);
    b.text(cx, 204, 'the part sits on pads on the surface', { sz: 12.5, b: 1 });
    b.text(cx, 220, 'no holes, and very short connections', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Common packages drawn to one scale (8 px per millimeter). */
  function packagesSvg() {
    const s = 8; // px per mm
    const b = K.fig(760, 316, 'Common packages drawn to the same scale. Through-hole: a DIP-8 with leads 2.54 millimeters apart, a TO-92 transistor and a TO-220 with its metal tab. Surface-mount: SOIC-8, TSSOP-8, SOT-23, a QFN-16 seen from below, a TQFP-32 and 0805, 0603 and 0402 chip parts, all far smaller');
    const C = b.C;
    const body = { fill: C.panel, c: C.ink, w: 1.8 };
    const lead = { fill: C.metal, c: C.ink, w: 1 };
    const name = (x, n, sub) => {
      b.text(x, 274, n, { sz: 13, b: 1 });
      if (sub) b.text(x, 291, sub, { sz: 12, c: C.muted });
    };
    /* a two-row package seen from above: n leads per side at the given pitch, body L × Wd, lead span, lead width (mm) */
    const dual = (cx, cy, n, pitch, L, Wd, span, lw) => {
      for (let k = 0; k < n; k++) {
        const x = cx + (k - (n - 1) / 2) * pitch * s;
        b.rect(x - (lw * s) / 2, cy - (span * s) / 2, lw * s, span * s, lead);
      }
      b.rect(cx - (L * s) / 2, cy - (Wd * s) / 2, L * s, Wd * s, Object.assign({ r: 2 }, body));
      b.circle(cx - (L * s) / 2 + 5, cy + (Wd * s) / 2 - 5, 1.8, { fill: C.ink, c: 'none', w: 0 });
    };
    const chip = (cx, cy, L, Wd, cap) => {
      b.rect(cx - (L * s) / 2, cy - (Wd * s) / 2, L * s, Wd * s, { fill: C.panel, c: C.ink, w: 1.2 });
      b.rect(cx - (L * s) / 2, cy - (Wd * s) / 2, cap * s, Wd * s, lead);
      b.rect(cx + (L * s) / 2 - cap * s, cy - (Wd * s) / 2, cap * s, Wd * s, lead);
    };
    // ---- through-hole
    b.panel(10, 10, 280, 296, 'Through-hole');
    dual(68, 120, 4, 2.54, 9.27, 6.35, 7.9, 1.3);
    b.shape('M31 114 a6 6 0 0 1 0 12', { c: C.ink, w: 1.4 });
    b.line(57.8, 76, 57.8, 84, { c: C.accent, w: 1.4 });
    b.line(78.2, 76, 78.2, 84, { c: C.accent, w: 1.4 });
    b.line(57.8, 80, 78.2, 80, { c: C.accent, w: 1.4 });
    b.text(68, 70, '2.54 mm', { sz: 12, b: 1, c: C.accent });
    // TO-92, seen from the front (flat face)
    [-1, 0, 1].forEach((k) => b.rect(150 + k * 1.27 * s - 1.8, 150, 3.6, 62, lead));
    b.shape('M131.6 150 L131.6 122 Q131.6 113 140.6 113 L159.4 113 Q168.4 113 168.4 122 L168.4 150 Z', body);
    // TO-220, seen from the front
    [-1, 0, 1].forEach((k) => b.rect(232 + k * 2.54 * s - 3.2, 184, 6.4, 46, lead));
    b.rect(192, 60, 80, 52, { r: 2, fill: C.metal, c: C.ink, w: 1.4 });
    b.circle(232, 84, 15, { fill: C.bg, c: C.ink, w: 1.4 });
    b.rect(192, 110, 80, 74, Object.assign({ r: 2 }, body));
    b.text(184, 78, 'metal tab for', { sz: 12, c: C.muted, a: 'r' });
    b.text(184, 94, 'a heat sink', { sz: 12, c: C.muted, a: 'r' });
    b.leader(186, 82, 192, 82);
    name(68, 'DIP-8');
    name(150, 'TO-92');
    name(232, 'TO-220');
    b.line(28, 196, 68, 196, { c: C.ink, w: 1.6 });
    b.line(28, 191, 28, 201, { c: C.ink, w: 1.6 });
    b.line(68, 191, 68, 201, { c: C.ink, w: 1.6 });
    b.text(48, 216, '5 mm', { sz: 12, b: 1 });
    // ---- surface-mount
    b.panel(300, 10, 450, 296, 'Surface-mount, to the same scale');
    const y1 = 92, y2 = 204;
    const col = [356, 468, 580, 692];
    const lab = (x, y, n, sub) => {
      b.text(x, y, n, { sz: 13, b: 1 });
      b.text(x, y + 16, sub, { sz: 12, c: C.muted });
    };
    dual(col[0], y1, 4, 1.27, 4.9, 3.9, 6.0, 0.41);
    lab(col[0], 136, 'SOIC-8', '1.27 mm pitch');
    dual(col[1], y1, 4, 0.65, 3.0, 4.4, 6.4, 0.26);
    lab(col[1], 136, 'TSSOP-8', '0.65 mm pitch');
    // SOT-23: two leads on one side, one on the other
    [[-0.95, 1], [0.95, 1], [0, -1]].forEach(([dx, side]) => b.rect(col[2] + dx * s - 1.6, side > 0 ? y1 : y1 - 1.2 * s, 3.2, 1.2 * s, lead));
    b.rect(col[2] - 1.45 * s, y1 - 0.65 * s, 2.9 * s, 1.3 * s, Object.assign({ r: 1.5 }, body));
    lab(col[2], 136, 'SOT-23', '0.95 mm pitch');
    // QFN-16, seen from below: pads under the edges and a center pad
    b.rect(col[3] - 12, y1 - 12, 24, 24, Object.assign({ r: 1.5 }, body));
    for (let k = 0; k < 4; k++) {
      const d = (k - 1.5) * 0.5 * s;
      b.rect(col[3] + d - 1, y1 - 12, 2, 3.4, { fill: C.metal });
      b.rect(col[3] + d - 1, y1 + 8.6, 2, 3.4, { fill: C.metal });
      b.rect(col[3] - 12, y1 + d - 1, 3.4, 2, { fill: C.metal });
      b.rect(col[3] + 8.6, y1 + d - 1, 3.4, 2, { fill: C.metal });
    }
    b.rect(col[3] - 6.5, y1 - 6.5, 13, 13, { fill: C.metal, c: C.ink, w: 0.8 });
    lab(col[3], 136, 'QFN-16', 'pads underneath');
    // TQFP-32
    for (let k = 0; k < 8; k++) {
      const d = (k - 3.5) * 0.8 * s;
      b.rect(col[0] + d - 1.5, y2 - 36, 3, 72, lead);
      b.rect(col[0] - 36, y2 + d - 1.5, 72, 3, lead);
    }
    b.rect(col[0] - 28, y2 - 28, 56, 56, Object.assign({ r: 2 }, body));
    b.circle(col[0] - 21, y2 + 21, 2, { fill: C.ink, c: 'none', w: 0 });
    lab(col[0], 262, 'TQFP-32', '0.8 mm pitch');
    chip(col[1], y2, 2.0, 1.25, 0.4);
    lab(col[1], 262, '0805', '2.0 × 1.25 mm');
    chip(col[2], y2, 1.6, 0.8, 0.3);
    lab(col[2], 262, '0603', '1.6 × 0.8 mm');
    chip(col[3], y2, 1.0, 0.5, 0.25);
    lab(col[3], 262, '0402', '1.0 × 0.5 mm');
    return b.svg();
  }

  /** Solder joints in cross-section: good, cold, too much solder, a bridge. */
  function jointsSvg() {
    const b = K.fig(760, 236, 'Cross-sections of four solder joints, solder side up: a good joint with a smooth concave fillet from the pad up the lead; a cold joint, a ball of solder on the lead above a bare pad; a joint with too much solder, a round blob; and a solder bridge, one blob joining two neighboring pads');
    const C = b.C;
    const solder = { fill: C.metal, c: C.ink, w: 1.3 };
    const tile = (k, title, good, lines, kind) => {
      const x0 = 10 + k * 187.5;
      const cx = x0 + 89;
      b.panel(x0, 10, 178, 216, title, { c: good ? C.good : C.bad });
      const top = 146;
      b.rect(cx - 72, top, 144, 18, { fill: C.good, fop: 0.25, c: C.good, w: 1.4 });
      const leads = kind === 'bridge' ? [cx - 30, cx + 30] : [cx];
      leads.forEach((x) => {
        const hw = kind === 'bridge' ? 19 : 34;
        b.rect(x - hw, top - 4, hw * 2, 4, { fill: C.copper });
        b.rect(x - 3.5, top - 62, 7, 92, { fill: C.wire });
      });
      if (kind === 'good') b.shape('M' + (cx - 33) + ' ' + (top - 4) + ' Q' + (cx - 7) + ' ' + (top - 7) + ' ' + (cx - 3.5) + ' ' + (top - 44) + ' L' + (cx + 3.5) + ' ' + (top - 44) + ' Q' + (cx + 7) + ' ' + (top - 7) + ' ' + (cx + 33) + ' ' + (top - 4) + ' Z', solder);
      if (kind === 'cold') b.circle(cx, top - 27, 16, solder);
      if (kind === 'blob') b.shape('M' + (cx - 35) + ' ' + (top - 4) + ' C' + (cx - 50) + ' ' + (top - 58) + ' ' + (cx + 50) + ' ' + (top - 58) + ' ' + (cx + 35) + ' ' + (top - 4) + ' Z', solder);
      if (kind === 'bridge') b.shape('M' + (cx - 49) + ' ' + (top - 4) + ' C' + (cx - 58) + ' ' + (top - 44) + ' ' + (cx + 58) + ' ' + (top - 44) + ' ' + (cx + 49) + ' ' + (top - 4) + ' Z', solder);
      b.lines(cx, 190, lines, { sz: 12, c: C.muted, lh: 16 });
    };
    tile(0, 'Good', true, ['a smooth, concave fillet:', 'pad and lead both wetted'], 'good');
    tile(1, 'Cold joint', false, ['a dull ball on the lead;', 'the pad is still bare'], 'cold');
    tile(2, 'Too much solder', false, ['a round blob instead', 'of a small cone'], 'blob');
    tile(3, 'Solder bridge', false, ['one blob joins two', 'neighboring pads'], 'bridge');
    return b.svg();
  }

  /** From schematic to routed board: one small circuit in three stages. */
  function layoutSvg() {
    const b = K.fig(760, 262, 'One small circuit in three stages. First the schematic: connector J1, resistor R1 and LED D1 joined by three nets. Second, the footprints of the three parts placed on the board outline, with thin straight lines showing which pads each net must join. Third, the same board with copper traces routed between those pads');
    const C = b.C;
    // ---- 1 schematic
    b.panel(10, 10, 240, 242, '1. Schematic and netlist');
    b.rect(30, 84, 34, 74, { r: 5, fill: C.panel, c: C.ink, w: 1.8 });
    b.text(47, 76, 'J1', { sz: 13, b: 1 });
    b.text(47, 106.5, '1', { sz: 12.5 });
    b.text(47, 146.5, '2', { sz: 12.5 });
    b.wire([[64, 102], [92, 102]]);
    b.res(92, 102, 158, 102, { len: 40 });
    b.wire([[158, 102], [206, 102], [206, 110]]);
    b.raw(S.diode(206, 110, 206, 138, { kind: 'led', color: C.ink, fill: C.bg, arrowColor: C.analog }));
    b.wire([[206, 138], [206, 142], [64, 142]]);
    b.text(125, 86, 'R1', { sz: 13, b: 1 });
    b.text(184, 129, 'D1', { sz: 13, b: 1, a: 'r' });
    b.text(78, 96, '+5V', { sz: 12, c: C.accent, b: 1 });
    b.text(182, 96, 'N1', { sz: 12, c: C.accent, b: 1 });
    b.text(120, 158, 'GND', { sz: 12, c: C.accent, b: 1 });
    b.lines(24, 190, ['+5V: J1 pin 1, R1 pin 1', 'N1: R1 pin 2, D1 anode', 'GND: D1 cathode, J1 pin 2'], { sz: 12, a: 'l', lh: 17, mono: 1 });
    // ---- 2 and 3: the board
    const brd = (x0, routed) => {
      b.panel(x0, 10, 240, 242, routed ? '3. Traces routed' : '2. Footprints placed');
      b.rect(x0 + 24, 58, 192, 136, { r: 8, fill: C.good, fop: 0.2, c: C.good, w: 1.6 });
      const pad = (x, y) => {
        b.circle(x, y, 9, { fill: C.copper, c: C.ink, w: 1 });
        b.circle(x, y, 3.6, { fill: C.bg, c: C.ink, w: 1 });
      };
      const J = [[x0 + 54, 100], [x0 + 54, 140]];
      const R = [[x0 + 104, 86], [x0 + 176, 86]];
      const D = [[x0 + 180, 150], [x0 + 150, 150]]; // anode, cathode
      if (routed) {
        const tr = { c: C.copper, w: 6 };
        b.wire([J[0], [x0 + 68, 86], R[0]], tr);
        b.wire([R[1], [x0 + 192, 102], [x0 + 192, 138], D[0]], tr);
        b.wire([D[1], [x0 + 140, 160], [x0 + 74, 160], J[1]], tr);
      } else {
        const rat = { c: C.accent, w: 1.4, dash: '4 3' };
        b.line(J[0][0], J[0][1], R[0][0], R[0][1], rat);
        b.line(R[1][0], R[1][1], D[0][0], D[0][1], rat);
        b.line(D[1][0], D[1][1], J[1][0], J[1][1], rat);
      }
      // outlines of the parts (silkscreen)
      b.rect(x0 + 40, 84, 28, 72, { r: 4, c: C.ink, w: 1.4 });
      b.rect(x0 + 118, 78, 44, 16, { r: 3, c: C.ink, w: 1.4 });
      b.circle(x0 + 165, 150, 26, { c: C.ink, w: 1.4 });
      [J[0], J[1], R[0], R[1], D[0], D[1]].forEach((p) => pad(p[0], p[1]));
      b.text(x0 + 54, 76, 'J1', { sz: 12.5, b: 1 });
      b.text(x0 + 140, 72, 'R1', { sz: 12.5, b: 1 });
      b.text(x0 + 128, 136, 'D1', { sz: 12.5, b: 1 });
      b.lines(x0 + 120, 216, routed ? ['copper traces join the pads', 'of each net'] : ['dashed lines: the connections', 'the netlist still asks for'], { sz: 12.5, lh: 17 });
    };
    brd(260, false);
    brd(510, true);
    return b.svg();
  }

  /** Cross-section of a two-layer printed circuit board. */
  function pcbSvg() {
    const b = K.fig(760, 300, 'Cross-section of a two-layer printed circuit board, not to scale: an insulating board with a copper layer on each side, covered by solder mask except at the pads, with silkscreen printing on top. A through-hole pad with a plated hole holds a soldered lead, a via joins a trace on the top layer to a trace on the bottom layer, and a surface-mount part sits on two bare pads');
    const C = b.C;
    const yT = 132, yB = 204; // top and bottom of the insulating board
    const cu = (x, y, w, h) => b.rect(x, y, w, h, { fill: C.copper });
    const mask = (x, y, w) => b.rect(x, y, w, 6, { fill: C.good, fop: 0.75 });
    b.rect(110, yT, 620, yB - yT, { fill: C.oxide, c: C.muted, w: 1 });
    // through-hole pad with a plated hole and a soldered lead
    const xh = 190;
    b.rect(xh - 8, yT - 1, 16, yB - yT + 2, { fill: C.bg });
    cu(xh - 28, yT - 10, 56, 10); cu(xh - 28, yB, 56, 10);
    cu(xh - 11, yT - 10, 4, yB - yT + 20); cu(xh + 7, yT - 10, 4, yB - yT + 20);
    b.rect(xh - 4, 70, 8, 170, { fill: C.wire });
    b.shape('M' + (xh - 27) + ' ' + (yB + 10) + ' Q' + (xh - 7) + ' ' + (yB + 13) + ' ' + (xh - 4) + ' ' + (yB + 34) + ' L' + (xh + 4) + ' ' + (yB + 34) + ' Q' + (xh + 7) + ' ' + (yB + 13) + ' ' + (xh + 27) + ' ' + (yB + 10) + ' Z', { fill: C.metal, c: C.ink, w: 1.2 });
    b.rect(xh - 7, yT - 10, 3, yB - yT + 20, { fill: C.metal });
    b.rect(xh + 4, yT - 10, 3, yB - yT + 20, { fill: C.metal });
    // top trace, via, bottom trace
    const xv = 420;
    cu(250, yT - 10, xv + 16 - 250, 10);
    cu(xv - 16, yB, 250, 10);
    b.rect(xv - 5, yT - 1, 10, yB - yT + 2, { fill: C.bg });
    cu(xv - 8, yT - 10, 3, yB - yT + 20); cu(xv + 5, yT - 10, 3, yB - yT + 20);
    // surface-mount pads and a chip part
    cu(590, yT - 10, 34, 10); cu(650, yT - 10, 34, 10);
    b.rect(606, yT - 28, 62, 18, { r: 2, fill: C.panel, c: C.ink, w: 1.6 });
    b.rect(606, yT - 28, 10, 18, { r: 2, fill: C.metal, c: C.ink, w: 1.2 });
    b.rect(658, yT - 28, 10, 18, { r: 2, fill: C.metal, c: C.ink, w: 1.2 });
    b.shape('M591 ' + (yT - 10) + ' Q603 ' + (yT - 12) + ' 606 ' + (yT - 24) + ' L606 ' + (yT - 10) + ' Z', { fill: C.metal, c: C.ink, w: 1.2 });
    b.shape('M683 ' + (yT - 10) + ' Q671 ' + (yT - 12) + ' 668 ' + (yT - 24) + ' L668 ' + (yT - 10) + ' Z', { fill: C.metal, c: C.ink, w: 1.2 });
    // solder mask: everywhere except at the pads
    mask(110, yT - 16, 46); mask(224, yT - 16, 356); mask(694, yT - 16, 36);
    mask(110, yB + 10, 46); mask(224, yB + 10, 506);
    // silkscreen
    b.rect(262, yT - 21, 40, 5, { fill: C.bg, c: C.ink, w: 1 });
    // labels
    const lab = (x, y, s1, s2, tx, ty, o) => {
      b.leader(tx, ty, x, y + (s2 ? 22 : 6));
      b.text(x, y, s1, Object.assign({ sz: 12.5, b: 1 }, o || {}));
      if (s2) b.text(x, y + 16, s2, { sz: 12, c: C.muted });
    };
    lab(190, 44, 'through-hole pad', 'a plated hole and a soldered lead', 215, yT - 8);
    b.leader(282, yT - 20, 300, 100);
    b.text(300, 80, 'silkscreen', { sz: 12.5, b: 1 });
    b.text(300, 96, 'printed labels', { sz: 12, c: C.muted });
    lab(420, 44, 'via', 'a plated hole joins the two layers', 420, yT - 12);
    lab(637, 44, 'surface-mount pads', 'openings in the mask', 598, yT - 8);
    b.text(100, yT - 9, 'solder mask', { sz: 12.5, b: 1, c: C.good, a: 'r' });
    b.text(100, yT + 8, 'copper', { sz: 12.5, b: 1, c: C.copper, a: 'r' });
    b.text(100, (yT + yB) / 2 + 4, 'insulating', { sz: 12.5, b: 1, a: 'r' });
    b.text(100, (yT + yB) / 2 + 20, 'board', { sz: 12.5, b: 1, a: 'r' });
    b.text(100, yB + 9, 'copper', { sz: 12.5, b: 1, c: C.copper, a: 'r' });
    b.text(100, yB + 26, 'solder mask', { sz: 12.5, b: 1, c: C.good, a: 'r' });
    b.leader(540, yB + 12, 540, 250);
    b.text(540, 264, 'a trace: 1 oz copper is 35 µm thick', { sz: 12.5, b: 1 });
    b.text(540, 281, 'drawn far thicker than it is', { sz: 12, c: C.muted });
    return b.svg();
  }

  /** The trace of the worked example as a flat resistor: as given, or (solved) with its width, its resistance and the width-against-current curve. */
  function traceSvg(solved) {
    // IPC-2221 fit: I = k dT^0.44 A^0.725, A in mil², width = A / (1.378 mil per oz), 1 mil = 0.0254 mm
    const width = (I, k, dT) => (Math.pow(I / (k * Math.pow(dT, 0.44)), 1 / 0.725) / 1.378) * 0.0254;
    const b = solved
      ? K.fig(760, 300, 'Left: a copper trace drawn as a long flat bar, 100 millimeters long, 0.78 millimeters wide and 35 micrometers thick, with a resistance of 63 milliohms. Right: a plot of the trace width needed against current for 1 ounce copper and a 10 degree rise, for an outer layer and for an inner layer, which needs about 2.6 times the width; the example of 2 amperes on an outer layer needs 0.78 millimeters')
      : K.fig(480, 236, 'A copper trace drawn as a long flat bar, 100 millimeters long and 35 micrometers thick, carrying 2 amperes; its width is to be found');
    const C = b.C;
    const x0 = solved ? 0 : 90;
    b.panel(x0 + 10, 10, 300, solved ? 280 : 216, 'A trace is a flat resistor');
    // the bar: front face, top face, end face
    const x1 = x0 + 46, x2 = x0 + 236, y = 150, t = 12, dx = 40, dy = -30;
    b.poly([[x1, y], [x2, y], [x2 + dx, y + dy], [x1 + dx, y + dy]], { fill: C.copper, c: C.ink, w: 1.4 });
    b.poly([[x1, y], [x2, y], [x2, y + t], [x1, y + t]], { fill: C.copper, fop: 0.7, c: C.ink, w: 1.4 });
    b.poly([[x2, y], [x2 + dx, y + dy], [x2 + dx, y + dy + t], [x2, y + t]], { fill: C.copper, fop: 0.45, c: C.ink, w: 1.4 });
    b.arrow(x0 + 126, 106, x0 + 176, 106, { c: C.analog, w: 2.2 });
    b.text(x0 + 186, 110.5, '2 A', { sz: 12.5, b: 1, c: C.analog, a: 'l' });
    b.arrow(x1, y + 30, x2, y + 30, { c: C.accent, both: 1, w: 1.6 });
    b.text((x1 + x2) / 2, y + 48, 'L = 100 mm', { sz: 12.5, b: 1, c: C.accent });
    b.arrow(x2 + 10, y + t + 12, x2 + dx + 10, y + dy + t + 12, { c: C.accent, both: 1, w: 1.6, head: 6 });
    b.text(x0 + 300, y + 62, solved ? 'w = 0.78 mm' : 'width w = ?', { sz: 12.5, b: 1, c: C.accent, a: 'r' });
    b.leader(x1 - 4, y + 6, x0 + 36, 100);
    b.text(x0 + 26, 78, 't = 35 µm', { sz: 12.5, b: 1, c: C.accent, a: 'l' });
    b.text(x0 + 26, 94, '(1 oz copper)', { sz: 12, c: C.muted, a: 'l' });
    if (!solved) return b.svg();
    b.text(160, 236, 'R = ρL / (wt) = 63 mΩ', { sz: 13.5, b: 1 });
    b.text(160, 256, 'so 2 A drops 0.13 V along it', { sz: 12.5, c: C.muted });
    // the plot
    b.panel(320, 10, 430, 280, 'Width for a 10 °C rise, 1 oz copper');
    const P = b.plot({ x: 378, y: 62, w: 344, h: 172, x0: 0, x1: 5, y0: 0, y1: 8 });
    P.xticks([0, 1, 2, 3, 4, 5]);
    P.yticks([0, 2, 4, 6, 8]);
    P.axes();
    P.curve((I) => width(I, 0.024, 10), 0, 5, { c: C.analog });
    P.curve((I) => width(I, 0.048, 10), 0, 5);
    const we = width(2, 0.048, 10);
    b.line(P.X(2), P.Y(0), P.X(2), P.Y(we), { c: C.muted, w: 1.2, dash: '3 3' });
    b.dot(P.X(2), P.Y(we), { c: C.accent, r: 4.5 });
    b.leader(P.X(2) + 4, P.Y(we) - 5, P.X(1.5), P.Y(3.5));
    b.text(P.X(1.5), P.Y(3.5) - 22, 'the example:', { sz: 12.5, b: 1, c: C.accent });
    b.text(P.X(1.5), P.Y(3.5) - 6, '2 A needs ' + we.toFixed(2) + ' mm', { sz: 12.5, b: 1, c: C.accent });
    b.text(P.X(4.9), P.Y(width(4.9, 0.048, 10)) + 36, 'outer layer', { sz: 12.5, b: 1, c: C.accent, a: 'r' });
    b.text(P.X(4.15), P.Y(width(4.15, 0.024, 10)) - 12, 'inner layer', { sz: 12.5, b: 1, c: C.analog, a: 'r' });
    b.text(P.X(2.5), 274, 'current (A)', { sz: 12.5, c: C.muted });
    b.text(338, 48, 'width (mm)', { sz: 12.5, c: C.muted, a: 'l' });
    return b.svg();
  }

  EL.lesson({
    id: 'building-circuits',
    subcategory: 'practical',
    title: 'Building circuits: breadboards, soldering and PCBs',
    summary: 'From a schematic to a working circuit: drawing and reading schematics, simulating first, the solderless breadboard and its limits, stripboard and perfboard, component packages, soldering and desoldering, printed circuit boards and trace widths, and a method for testing and debugging what you build.',
    level: 'beginner',
    minutes: 55,
    objectives: [
      'Read and draw schematics with junction dots, net labels, reference designators and power symbols',
      'Explain how a solderless breadboard is connected inside, use it well and know its limits',
      'Choose between breadboard, stripboard, perfboard and a printed circuit board, and recognize common through-hole and surface-mount packages',
      'Make and inspect a good solder joint, and desolder a part',
      'Describe the steps from schematic capture to Gerber files, size a PCB trace for its current, and test a new circuit step by step',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 7, Hands-on Electronics (7.2 Constructing Circuits: 7.2.1 Drawing a Circuit Schematic to 7.2.11 Troubleshooting the Circuits You Build; 7.5.16 Soldering Equipment, 7.5.17 Prototyping Boards, 7.5.18 Hand Tools, 7.5.19 Wires, Cables, Hardware, and Chemicals, 7.5.22 Electronic CAD Programs)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.6.1 IC Packages); Chapter 2, Theory (2.37 SPICE: how it works and its limitations)' },
    ],
    tags: ['breadboard', 'protoboard', 'stripboard', 'perfboard', 'soldering', 'solder', 'flux', 'desoldering', 'pcb', 'gerber', 'trace width', 'smd', 'through-hole', 'packages', 'schematic', 'spice', 'debugging'],
    blocks: [
      {
        type: 'text',
        md:
          'A schematic tells you **what connects to what**. It says nothing about where the parts sit, how long the wires are or which way around a chip goes on the board. Turning it into a working circuit is a craft of its own, and most beginners’ circuits fail not because the design is wrong but because a wire is in the wrong hole or a joint never wetted.\n\n' +
          'The usual path is: draw the schematic, try it in a simulator, build it on a breadboard and test it, then make it permanent on stripboard or a printed circuit board. Each step catches a different kind of mistake.',
      },
      { type: 'text', md: '## Reading and drawing schematics' },
      {
        type: 'text',
        md:
          'A few conventions make schematics readable:\n\n' +
          '* **Reference designators** name each part: R for resistors, C capacitors, L inductors, D diodes, Q transistors, U integrated circuits, J connectors, SW switches, F fuses, Y crystals. They are numbered (R1, R2…) and the value goes beside them.\n' +
          '* **Power symbols** replace long supply wires: a bar labeled +5V or VCC for a rail, and a ground symbol for 0 V. Every symbol with the same name is the same node.\n' +
          '* **Net labels** do the same for signals: two wires labeled LED_ON are connected even if no line joins them.\n' +
          '* **Junction dots** mark where wires join. Two lines crossing without a dot are *not* connected. Draw T-junctions rather than four-way crossings, so a missing or smudged dot cannot change the meaning.\n' +
          '* Signals usually flow **left to right**, with higher voltages toward the top.',
      },
      { type: 'figure', svg: conventionsSvg(), caption: 'A small LED driver drawn with a power symbol, designators, values and net labels: the two LED_ON labels are one net, although no line joins them. On the right, what a junction dot does and does not mean.' },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Simulate first, but trust the bench',
        md: 'A circuit simulator such as SPICE turns the schematic into a netlist and solves it: bias points, frequency response, waveforms. It is quick to try ideas and to catch outright design errors. But it only knows what the models and the schematic tell it. Breadboard capacitance, wiring inductance, the resistance of contacts, heat, noise picked up from the room and a part that behaves differently from its model are all missing. A simulation that works is a good start, not a proof.',
      },
      { type: 'text', md: '## The solderless breadboard' },
      {
        type: 'text',
        md:
          'A **[[breadboard]]** (or *protoboard*) is a plastic block full of holes on a 0.1 inch (2.54 mm) grid. Under the holes sit spring-metal clips:\n\n' +
          '* In the main area, each **half-column of five holes** (rows a–e, or f–j) is one strip. Anything pushed into the same five holes is connected.\n' +
          '* A **channel** down the middle separates the two halves. A chip in a DIP package straddles it, so each of its pins gets its own strip with four free holes for connections.\n' +
          '* Long **rails** along the edges carry the supply and ground. On some boards each rail is split in the middle: check with a meter, or bridge the gap with a jumper.\n\n' +
          'Use solid wire of about 22 AWG (0.64 mm in diameter); stranded wire frays and thicker leads spread the clips so they no longer grip thin ones.',
      },
      { type: 'sim', id: 'breadboard-explorer', caption: 'Click a hole to see what it is joined to. Each of circuits 1–4 hides one classic mistake.' },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'You push a resistor into a breadboard with one lead in hole c7 and the other in hole e7. What happens?',
          choices: [
            'Nothing useful: both leads are in the same strip, so the resistor is shorted out',
            'The resistor connects strip c to strip e',
            'It works if the rails are not split',
            'The resistor joins the top half of the board to the bottom half',
          ],
          answer: 0,
          explain: 'Holes a7 to e7 are one strip. A part needs its leads in two different strips, for example c7 and c10.',
        },
      },
      {
        type: 'text',
        md:
          '**What a breadboard is not good at.** Neighboring strips are long parallel metal plates, a few picofarads apart; the jumper wires add inductance and the clips add tens of milliohms each, more when worn. That is fine for audio, logic at a few megahertz and microcontroller projects, but not for radio frequencies, fast edges or anything carrying more than a few hundred milliamps. And **never put line voltage (120 V) on one**: the contacts are exposed and the spacing is tiny.\n\n' +
          'Good habits help: keep wires short and flat, use red for the supply and black or blue for ground, put a 100 nF decoupling capacitor across the supply pins of every chip, and build and test one stage at a time.',
      },
      { type: 'text', md: '## Making it permanent' },
      {
        type: 'compare',
        items: [
          { title: 'Stripboard', md: 'A **[[stripboard]]** (Veroboard) has parallel copper strips on the back running under rows of holes: a soldered breadboard. Cut the strip between holes with a spot-face cutter or a drill bit wherever a connection must stop. Quick and neat for small analog circuits; plan the layout on paper first, and check for whiskers of copper bridging strips.' },
          { title: 'Perfboard and point-to-point', md: 'Perfboard has a separate pad around each hole and no strips. Parts are joined by their own bent leads or by wire on the back. Slower to build but flexible, and good for odd layouts. For radio-frequency work, *dead-bug* building on a plain copper sheet that serves as a ground plane keeps leads short.' },
        ],
      },
      { type: 'figure', svg: boardsSvg(), caption: 'The two boards from the copper side. On stripboard the copper already joins every hole of a row, so you cut a strip wherever a connection must stop; on perfboard nothing is joined until you join it.' },
      {
        type: 'text',
        md:
          'For anything you will build more than once, or that must work at high frequency, a **[[printed circuit board]]** is the answer (below).\n\n' +
          '## Component packages\n\n' +
          '**[[Through-hole]]** parts have leads that pass through holes in the board and are soldered on the far side. They are easy to handle and breadboard. **[[Surface-mount device|Surface-mount]]** parts (SMD) sit on pads on the surface: smaller, cheaper to assemble by machine, and better at high frequency because their leads are short. Most new chips come only in surface-mount packages; small adapter (breakout) boards bring them out to a 0.1 inch header for a breadboard.',
      },
      { type: 'figure', svg: mountSvg(), caption: 'The same job done both ways. The through-hole part reaches through the board to pads on the far side; the surface-mount part is soldered where it sits, which leaves the other side of the board free and keeps the connections short.' },
      {
        type: 'table',
        head: ['Package', 'Mounting', 'Lead pitch', 'Notes'],
        rows: [
          ['DIP (dual in-line)', 'through-hole', '2.54 mm', 'two rows; fits a breadboard across the channel'],
          ['TO-92, TO-220', 'through-hole', '1.27 mm (TO-92, often bent out to 2.54 mm), 2.54 mm (TO-220)', 'small transistors and regulators; TO-220 has a tab for a heat sink'],
          ['SOIC', 'surface', '1.27 mm', 'gull-wing leads on two sides; easy to hand-solder'],
          ['SSOP, TSSOP, MSOP', 'surface', '0.5–0.65 mm', 'shrunk SOIC; needs a fine tip and flux'],
          ['SOT-23', 'surface', '0.95 mm', '3 to 6 leads: small transistors, regulators, logic gates'],
          ['QFP / TQFP', 'surface', '0.4–0.8 mm', 'leads on four sides; microcontrollers'],
          ['QFN, BGA', 'surface', '0.4–1 mm', 'pads or balls *under* the body; hot air or reflow oven'],
          ['0805, 0603, 0402', 'surface', '—', 'resistors and capacitors; the code is the size in hundredths of an inch (0805 = 0.08 × 0.05 in)'],
        ],
        caption: 'Common packages. Hand soldering is comfortable down to SOIC and 0603 parts.',
      },
      { type: 'figure', svg: packagesSvg(), caption: 'The packages of the table drawn to one scale, from above (the TO-92 and TO-220 from the front, the QFN from below). A DIP’s leads are 2.54 mm apart; a TSSOP’s are about four times closer, and an 0402 part is less than half as long as that 2.54 mm spacing.' },
      { type: 'text', md: '## Soldering' },
      {
        type: 'text',
        md:
          '**[[Solder]]** is a low-melting alloy that wets two metals and freezes into a joint that conducts and holds. The classic 63/37 tin–lead alloy melts at a single temperature, 183 °C; lead-free alloys such as SAC305 (tin with a little silver and copper) melt at about 217–220 °C, flow less readily and look duller when set. ' +
          'The wire carries a core of **[[soldering flux|flux]]**, which strips the thin oxide film from the hot metal so that the molten solder can wet it. Without flux solder just balls up.\n\n' +
          'Set the iron to about 320–350 °C for leaded solder and 350–380 °C for lead-free. Hotter is not better: it burns the flux before it can work and lifts pads off the board. A clean, **tinned** tip (coated with a film of fresh solder) passes heat many times better than a dry, oxidized one.',
      },
      {
        type: 'steps',
        title: 'A through-hole joint in four seconds',
        items: [
          { title: 'Heat both', md: 'Touch the tip to the pad *and* the lead together, so both heat up. One or two seconds.' },
          { title: 'Feed solder into the joint', md: 'Touch the solder wire to the pad and lead on the side away from the tip, not to the iron. It melts, the flux cleans, and the solder flows around the lead and down into the hole.' },
          { title: 'Solder off, then iron off', md: 'Take the solder away first, then the iron. Too much solder makes a blob; enough makes a small cone.' },
          { title: 'Keep still', md: 'Do not move the lead for a few seconds while the joint freezes, or it sets grainy and cracked.' },
        ],
      },
      { type: 'sim', id: 'solder-joint', caption: 'Watch the pad and the lead heat up, then compare a good joint with a cold joint and with too much or too little solder.' },
      { type: 'figure', svg: jointsSvg(), caption: 'Joints in cross-section, solder side up. A good joint is a smooth, concave fillet that has wetted the pad and the lead. A cold joint balls up on a pad that never got hot enough, and a bridge joins two pads that should be separate.' },
      {
        type: 'text',
        md:
          'A **[[cold joint]]** forms when the pad or the lead was too cool for the solder to wet it, often because the solder was melted on the iron and carried across, so its flux burned off on the way. It looks dull, grainy or balled, may work for a while, and then fails as it cracks. Re-make it: add a little fresh solder (for the flux), heat properly, and let it flow. ' +
          'Parts that dislike heat, such as some diodes and sensors, can be protected by clipping pliers or an alligator clip on the lead between the joint and the body as a heat sink.',
      },
      {
        type: 'text',
        md:
          '**Desoldering.** **[[Desoldering braid]]** (solder wick) is fine copper braid soaked in flux: lay it on the joint, press the iron on top, and capillary action pulls the molten solder into the braid. A spring-loaded **solder sucker** pulls it into a tube instead. For surface-mount parts, a hot-air tool or two irons at once heat all the pins together. Adding fresh solder to an old joint first often makes it come away more easily.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'At the soldering station',
        md: 'The iron is at 350 °C: keep it in its stand and never catch a falling one. Flux smoke irritates the lungs: use a fume extractor or a fan that draws it away. Wear safety glasses, because clipped leads and spitting flux fly. Wash your hands after handling leaded solder, and do not eat at the bench.',
      },
      { type: 'text', md: '## Printed circuit boards' },
      {
        type: 'steps',
        title: 'From schematic to board',
        items: [
          { title: 'Schematic capture', md: 'Draw the schematic in an electronics CAD program. It keeps the netlist: the list of which pins belong to which net.' },
          { title: 'Footprints', md: 'Give every part a footprint: the pattern of pads and holes it needs on the board, matched to its exact package.' },
          { title: 'Placement and routing', md: 'Place the parts, then route copper traces between the pads the netlist joins, on one or more layers linked by plated holes (vias). Put decoupling capacitors right beside the chip pins and give the board a solid ground plane.' },
          { title: 'Check', md: 'The design-rule check finds traces too close or too thin; the electrical rule check finds pins left unconnected.' },
          { title: 'Gerber files', md: 'Export one **[[Gerber file]]** per layer (each copper layer, solder mask, silkscreen and the board outline) and a drill file, and send them to a board maker.' },
        ],
      },
      { type: 'figure', svg: layoutSvg(), caption: 'The first three steps for a three-part circuit. The netlist says which pins belong together; placing the footprints shows those connections as straight lines; routing turns each one into a copper trace.' },
      { type: 'figure', svg: pcbSvg(), caption: 'A two-layer board in cross-section: these are the layers the Gerber files describe. The solder mask covers the copper everywhere except at the pads, where solder must wet it; a via is a plated hole that carries a trace from one layer to the other.' },
      {
        type: 'text',
        md:
          'Board copper is specified by weight: **1 oz** copper (one ounce spread over a square foot) is 35 µm thick. A trace is a long, flat resistor, so it drops voltage and warms up. How wide it must be depends on the current and on how much temperature rise you accept. The widely used IPC-2221 chart is fitted by:',
      },
      {
        type: 'formula',
        tex: 'I = k\\,\\Delta T^{0.44}A^{0.725} \\qquad A = \\left(\\frac{I}{k\\,\\Delta T^{0.44}}\\right)^{1/0.725} \\qquad w = \\frac{A}{1.378\\,t_{oz}}',
        caption: 'Empirical trace sizing. A is the cross-section in square mils (1 mil = 0.0254 mm); the width comes out in mils.',
        where: [['I', 'current in amperes'], ['k', '0.048 for outer layers, 0.024 for inner layers (less cooling)'], ['\\Delta T', 'accepted temperature rise above ambient, in °C'], ['A', 'cross-section of the trace in mil²'], ['w', 'trace width in mils'], ['t_{oz}', 'copper weight in ounces (1 oz is 1.378 mil thick)']],
      },
      {
        type: 'example',
        title: 'How wide for 2 A?',
        problem: 'An outer-layer trace of 1 oz copper must carry 2 A with no more than a 10 °C rise. How wide should it be, and what is the resistance of 100 mm of it?',
        steps: [
          '$k\\,\\Delta T^{0.44}$ = 0.048 × 10^0.44 = 0.048 × 2.754 = 0.132.',
          'Cross-section: $A$ = (2 / 0.132)^(1/0.725) = 15.1^1.379 = **42.4 mil²**.',
          'Width: $w$ = 42.4 / 1.378 = 30.8 mil = **0.78 mm**. Round up to 0.8 mm or more.',
          'Resistance: $R = \\rho L/(w t)$ = 1.72 × 10⁻⁸ Ω m × 0.1 m / (0.78 mm × 35 µm) = **63 mΩ**, so 2 A drops 0.13 V along it and heats it by 0.25 W.',
        ],
        answer: 'About 0.8 mm wide; 100 mm of it has about 63 mΩ.',
        figure: { svg: traceSvg(false), caption: 'The trace as a bar of copper. Its length and its thickness are fixed; the current decides how wide it must be.' },
        solved: { svg: traceSvg(true), caption: 'The trace with its width and resistance, and the curve the width comes from. The width grows faster than the current, and a trace on an inner layer, which sheds heat less easily, needs about 2.6 times the width of one on the outside.' },
      },
      { type: 'keys', calc: '(2/(0.048*10^0.44))^(1/0.725)/1.378*0.0254', unit: 'mm', title: 'On the calculator: the trace width in millimeters', caption: 'The last two steps divide by 1.378 mil per ounce and convert mils to millimeters (× 0.0254).' },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 0.25 mm wide, 200 mm long trace of 35 µm copper (ρ = 1.72 × 10⁻⁸ Ω m) carries 0.5 A. What voltage does it drop?',
          answer: 0.197,
          unit: 'V',
          tolerance: 0.02,
          calc: [{ expr: '1.72e-8*0.2/(0.25e-3*35e-6)', label: 'R', unit: 'Ω' }, { expr: '0.5*Ans', label: 'V', unit: 'V' }],
          explain: '$R = \\rho L/(wt)$ = 1.72 × 10⁻⁸ × 0.2 / (0.25 × 10⁻³ × 35 × 10⁻⁶) = 0.393 Ω, and $V = IR$ = 0.5 × 0.393 = 0.197 V. On a 3.3 V supply that is 6 %: thin traces are not ideal wires.',
        },
      },
      {
        type: 'text',
        md:
          '**Wires and hardware.** Beyond the board you need hook-up wire (solid for breadboards, stranded for anything that flexes), heat-shrink sleeving, pin headers and connectors, terminal blocks, spacers to stand the board off its case, and an enclosure. [Conductors and insulators](#lesson-conductors-and-insulators) covers wires, cables and connectors in more detail.',
      },
      { type: 'text', md: '## Build, test, debug' },
      {
        type: 'steps',
        title: 'Bringing a new circuit to life',
        items: [
          { title: 'Inspect before power', md: 'Check every part’s value and orientation against the schematic: diodes, electrolytics, chip pin 1. Look for solder bridges and unsoldered joints under a magnifier. Measure the resistance between the supply rails: a few ohms means a short.' },
          { title: 'Power up gently', md: 'Use a bench supply with its current limit set a little above what the circuit should draw. If it goes into current limit at once, something is wrong.' },
          { title: 'Check the rails', md: 'Measure the supply voltage at the pins of every chip, not just at the connector. Feel carefully near (not on) parts for unexpected heat.' },
          { title: 'Follow the signal', md: 'Inject a known signal at the input and follow it stage by stage with a scope or a meter until it stops looking right. The fault lies between the last good point and the first bad one.' },
          { title: 'Divide and conquer', md: 'Split the circuit in half and test each half; repeat. Change one thing at a time and write down what you did.' },
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'The usual suspects',
        md: 'A missing ground wire, a chip in backward or one pin over, a split rail, an electrolytic capacitor reversed, a cold joint, a solder bridge between neighboring pads, a wrong resistor value read from faded bands, and missing decoupling capacitors that make logic misbehave. Most faults are in the building, not the design. Digital circuits have their own tools: see [troubleshooting digital circuits](#lesson-digital-troubleshooting).',
      },
      {
        type: 'keypoints',
        items: [
          'Schematics show connections, not positions: designators, values, rails, net labels, and dots for junctions (no dot, no connection).',
          'Simulation catches design errors early but knows nothing of stray capacitance, contacts, heat or noise.',
          'A breadboard joins each half-column of five holes; the channel separates the halves; rails may be split. Keep it to low currents, low voltages and modest frequencies.',
          'Stripboard and perfboard make prototypes permanent; a PCB is best for repeat builds and high frequencies.',
          'Through-hole parts are easy to handle; surface-mount parts are smaller and faster. Hand soldering is comfortable down to SOIC and 0603.',
          'A good joint: heat pad and lead together, feed solder into the joint, solder off then iron off, keep still. It is a smooth concave fillet; a cold joint is a dull ball.',
          'PCBs go from schematic capture through footprints and layout to Gerber files; trace width depends on current and allowed temperature rise, and every trace has resistance.',
          'Test methodically: inspect, power up with a current limit, check rails at each chip, follow the signal, divide and conquer.',
        ],
      },
    ],
    quiz: [
      {
        type: 'tf',
        q: 'On a schematic, two wires that cross without a dot are connected.',
        answer: false,
        explain: 'A crossing without a dot is not a connection. Junctions are shown with a dot, and are best drawn as T-junctions.',
      },
      {
        type: 'mcq',
        q: 'On a standard breadboard, which holes are connected to hole b14?',
        choices: ['a14, c14, d14 and e14', 'f14 to j14', 'every hole in row b', 'b13 and b15'],
        answer: 0,
        explain: 'Each half-column of five holes (rows a–e or f–j) is one strip. The center channel separates b14 from f14–j14.',
      },
      {
        type: 'mcq',
        q: 'A joint looks dull, grainy and balled up on the lead, and the pad around it is still bare copper. What is it?',
        choices: ['A cold joint: the pad never got hot enough for the solder to wet it', 'A good lead-free joint', 'A joint with too much flux', 'A solder bridge'],
        answer: 0,
        explain: 'Solder only wets metal above its melting point. Re-make the joint with fresh solder, heating the pad and lead together.',
      },
      {
        type: 'order',
        q: 'Put the steps of making a through-hole joint in order.',
        items: ['Touch the tip to the pad and the lead together', 'Feed solder into the joint, away from the tip', 'Take the solder away', 'Take the iron away', 'Keep the joint still while it sets'],
        explain: 'Heat both metals first; feed solder to the work, not the iron; remove solder before the iron; do not disturb it as it freezes.',
      },
      {
        type: 'match',
        q: 'Match each package to its description.',
        pairs: [
          ['DIP', 'Through-hole, two rows of leads 2.54 mm apart'],
          ['SOIC', 'Surface-mount, gull-wing leads 1.27 mm apart on two sides'],
          ['SOT-23', 'Tiny surface-mount package with three to six leads'],
          ['QFN', 'Surface-mount with pads under the edges of the body and no leads'],
        ],
        explain: 'DIP fits a breadboard; SOIC is the easiest surface-mount package to hand-solder; QFN needs hot air or reflow.',
      },
      {
        type: 'multi',
        q: 'Which of these does a board maker need from you to make a bare PCB? (Choose all that apply.)',
        choices: ['A Gerber file for each copper layer', 'Gerber files for the solder mask and silkscreen', 'A drill file', 'The SPICE models of the parts', 'The simulation results'],
        answer: [0, 1, 2],
        explain: 'Gerber files describe each layer and the drill file the holes. Simulation models and results stay with the designer.',
      },
      {
        type: 'numeric',
        q: 'What is the resistance of a 50 mm long, 0.5 mm wide trace of 35 µm copper? Take ρ = 1.72 × 10⁻⁸ Ω m.',
        answer: 0.0491,
        unit: 'Ω',
        tolerance: 0.02,
        calc: '1.72e-8*0.05/(0.5e-3*35e-6)',
        explain: '$R = \\rho L/(wt)$ = 1.72 × 10⁻⁸ × 0.05 / (0.5 × 10⁻³ × 35 × 10⁻⁶) = 0.049 Ω, about 49 mΩ.',
      },
      {
        type: 'mcq',
        q: 'A filter works in the simulator but its response on the breadboard is wrong above a few megahertz. What is the most likely reason?',
        choices: [
          'Stray capacitance between strips and the inductance of the jumper wires, which the simulation did not include',
          'Breadboards only work with DC',
          'The simulator always uses the wrong resistor values',
          'Solder is needed for any frequency above 1 kHz',
        ],
        answer: 0,
        explain: 'A breadboard adds picofarads between strips and nanohenries in each wire. At low frequencies they do not matter; at megahertz they shift the response.',
      },
      { type: 'gen', exercise: 'pcb-trace-width' },
      { type: 'gen', exercise: 'trace-resistance' },
    ],
  });
})();
