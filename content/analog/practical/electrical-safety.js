/* Lesson: Electrical safety, grounding and ESD (analog / practical). */
(function () {
  'use strict';
  const K = EL.practicalKit;

  /* ------------------------------------------------------------------ figures (EL.practicalKit.fig) */

  /** US split-phase service: the transformer's center-tapped secondary, the panel, and a 120 V and a 240 V branch circuit. */
  function serviceSvg() {
    const b = K.fig(760, 362, 'A US split-phase service: a utility transformer whose 240 volt secondary has a grounded center tap, the main service panel with its breakers, neutral bar, ground bar, bond and ground rod, a 120 volt appliance fed from one hot leg and the neutral, and a 240 volt appliance fed from both hot legs; the green ground wire joins both metal cases to the ground bar');
    const C = b.C;
    const yA2 = 58, yA = 98, yN = 180, yG = 220, yB = 264;
    // the utility transformer
    b.rect(14, 44, 132, 264, { r: 10, fill: C.panel, c: C.line, w: 1.6 });
    b.text(80, 34, 'utility transformer', { sz: 13, b: 1 });
    b.coil(40, 124, 236, { n: 4, side: 1 });
    b.line(60, 84, 60, 276, { w: 2.2 });
    b.line(68, 84, 68, 276, { w: 2.2 });
    b.coil(98, yA, yB, { n: 8, side: -1 });
    b.text(80, 298, 'fed from the power line', { sz: 12, c: C.muted });
    // the panel
    b.rect(272, 44, 190, 264, { r: 10, fill: C.panel, c: C.line, w: 1.6 });
    b.text(367, 34, 'main service panel', { sz: 13, b: 1 });
    // ground: the green wire from the ground bar to both cases, the bond and the two earth connections
    b.cable([[440, yG], [650, yG]], 'ground');
    b.cable([[540, yG], [540, 198]], 'ground');
    b.cable([[416, 187], [416, 213]], 'ground');
    b.line(165, yN, 165, yN + 4, { c: C.good });
    b.gnd(165, yN + 2, { c: C.good });
    b.gnd(432, 226, { c: C.good });
    // the three service conductors and the branch circuits
    b.cable([[98, yB], [690, yB], [690, 244]], 'hot2');
    b.cable([[98, yN], [572, yN]], 'neutral');
    b.cable([[98, yA], [572, yA]], 'hot');
    b.cable([[298, yA], [298, yA2], [690, yA2], [690, 124]], 'hot');
    b.dot(298, yA, { r: 4.5 });
    // loads in metal cases
    b.rect(520, 80, 82, 118, { r: 10, c: C.metal, w: 5 });
    b.res(572, yA, 572, yN, { len: 44 });
    b.rect(650, 124, 80, 120, { r: 10, c: C.metal, w: 5 });
    b.res(690, 124, 690, 244, { len: 44 });
    b.text(470, 78, '120 V load', { sz: 12.5, b: 1, a: 'l' });
    b.text(682, 78, '240 V load', { sz: 12.5, b: 1, a: 'r' });
    b.dot(540, 198, { r: 4.5, c: C.good });
    b.dot(650, yG, { r: 4.5, c: C.good });
    // breakers, neutral bar and ground bar
    const brk = (y, s) => {
      b.rect(326, y - 11, 54, 22, { r: 4, fill: C.bg, c: C.ink, w: 1.8 });
      b.text(353, y + 4.5, s, { sz: 12.5, b: 1 });
    };
    brk(yA2, '30 A');
    brk(yA, '15 A');
    brk(yB, '30 A');
    b.text(353, 126, 'breakers', { sz: 12, c: C.muted });
    b.rect(392, yN - 7, 48, 14, { r: 2, fill: C.metal, c: C.ink, w: 1.6 });
    b.rect(392, yG - 7, 48, 14, { r: 2, fill: C.metal, c: C.ink, w: 1.6 });
    b.text(416, yN - 14, 'neutral bar', { sz: 12, c: C.muted });
    b.text(386, yG + 4, 'ground bar', { sz: 12, c: C.muted, a: 'r' });
    b.text(408, 204, 'bond', { sz: 12, c: C.muted, a: 'r' });
    b.text(416, 250, 'ground rod', { sz: 12, c: C.muted, a: 'r' });
    // the voltages between the conductors
    b.arrow(204, yA + 6, 204, yN - 6, { c: C.accent, both: 1, w: 1.8 });
    b.arrow(204, yN + 6, 204, yB - 6, { c: C.accent, both: 1, w: 1.8 });
    b.arrow(226, yA + 6, 226, yB - 6, { c: C.accent, both: 1, w: 1.8 });
    b.text(198, 143, '120 V', { sz: 12.5, b: 1, c: C.accent, a: 'r' });
    b.text(198, 240, '120 V', { sz: 12.5, b: 1, c: C.accent, a: 'r' });
    b.text(233, 143, '240 V', { sz: 12.5, b: 1, c: C.accent, a: 'l' });
    // legend
    const yL = 340;
    b.cable([[24, yL], [52, yL]], 'hot');
    b.cable([[56, yL], [84, yL]], 'hot2');
    b.text(92, yL + 4.5, 'hot: black, second leg red', { sz: 12.5, a: 'l' });
    b.cable([[270, yL], [300, yL]], 'neutral');
    b.text(308, yL + 4.5, 'neutral: white', { sz: 12.5, a: 'l' });
    b.cable([[420, yL], [450, yL]], 'ground');
    b.text(458, yL + 4.5, 'ground: green or bare, to every metal case', { sz: 12.5, a: 'l' });
    return b.svg();
  }

  /** A hot-to-case fault with the ground wire intact and with it missing. */
  function faultSvg() {
    const b = K.fig(760, 346, 'Two drawings of a fault in which the hot wire touches the metal case of an appliance. With the ground wire intact a large fault current returns on the ground wire and the breaker trips. With the ground wire broken the case sits at 120 volts and a person touching it carries the current to ground, far too little to trip the breaker');
    const C = b.C;
    const draw = (x0, intact) => {
      b.panel(x0, 10, 366, 326, intact ? 'Ground wire intact' : 'Ground wire broken or missing', { c: intact ? C.good : C.bad });
      b.text(x0 + 14, 52, 'The hot wire touches the metal case.', { sz: 12.5, c: C.muted, a: 'l' });
      const X = (v) => x0 + v;
      // the ground wire and the bond
      if (intact) b.cable([[X(240), 208], [X(240), 238], [X(46), 238]], 'ground');
      else {
        b.cable([[X(240), 208], [X(240), 238], [X(176), 238]], 'ground');
        b.cable([[X(140), 238], [X(46), 238]], 'ground');
        b.xmark(X(158), 238, 7);
      }
      b.line(X(46), 182, X(46), 238);
      b.dot(X(46), 238, { r: 4.5 });
      b.gnd(X(46), 238);
      // source, breaker, hot and neutral
      b.cable([[X(46), 158], [X(46), 182], [X(262), 182]], 'neutral');
      b.cable([[X(46), 130], [X(46), 106], [X(262), 106]], 'hot');
      b.acsrc(X(46), 144);
      b.text(X(68), 162, '120 V', { sz: 12.5, a: 'l' });
      b.rect(X(84), 95, 50, 22, { r: 4, fill: C.bg, c: C.ink, w: 1.8 });
      b.text(X(109), 110.5, '15 A', { sz: 12.5, b: 1 });
      b.text(X(142), 136, intact ? 'breaker trips' : 'breaker stays closed', { sz: 12.5, b: 1, c: intact ? C.good : C.bad });
      b.text(X(56), 212, 'bond at the panel', { sz: 12, c: C.muted, a: 'l' });
      // the appliance
      b.rect(X(214), 84, 88, 124, { r: 10, c: C.metal, w: 5 });
      b.res(X(262), 106, X(262), 182, { len: 44 });
      b.bolt(X(234), 104, X(234), 86, C.bad);
      b.text(X(206), 97, 'fault', { sz: 12.5, b: 1, c: C.bad, a: 'r' });
      b.text(X(258), 76, 'metal case', { sz: 12, c: C.muted });
      b.text(X(250), 229, intact ? 'near 0 V' : 'at 120 V', { sz: 12.5, b: 1, c: intact ? C.good : C.bad, a: 'l' });
      // the person on a grounded floor
      b.floor(X(306), X(358), 264);
      b.person(X(336), 263, { h: 118, hand: [X(305), 168] });
      if (intact) {
        // fault current: out on the hot wire, back on the ground wire
        b.arrow(X(146), 97, X(176), 97, { c: C.bad, w: 2.2 });
        b.arrow(X(214), 229, X(184), 229, { c: C.bad, w: 2.2 });
        b.arrow(X(36), 228, X(36), 196, { c: C.bad, w: 2.2 });
        b.lines(X(14), 296, ['A large fault current returns on the ground wire and trips', 'the breaker. The case is held near ground potential.'], { sz: 12.5, a: 'l', lh: 17 });
      } else {
        b.wire([[X(336), 268], [X(336), 284], [X(46), 284], [X(46), 266]], { c: C.bad, w: 2, dash: '5 4' });
        b.arrow(X(46), 270, X(46), 260, { c: C.bad, w: 2, head: 7 });
        b.arrow(X(146), 97, X(176), 97, { c: C.bad, w: 2.2 });
        b.text(X(190), 277, 'back through the floor and the earth', { sz: 12, c: C.bad });
        b.lines(X(14), 304, ['The person completes the circuit. The current is far too small', 'to trip a 15 A breaker; only a GFCI would open the circuit.'], { sz: 12.5, a: 'l', lh: 17 });
      }
    };
    draw(10, true);
    draw(384, false);
    return b.svg();
  }

  /** A US 120 V grounded outlet (NEMA 5-15), a three-prong plug and a polarized two-prong plug. */
  function outletSvg() {
    const b = K.fig(760, 262, 'A US 120 volt grounded outlet seen from the front, with its longer neutral slot on the left, its shorter hot slot on the right and the round ground hole below, beside a three-prong grounded plug and a polarized two-prong plug seen from the prong end');
    const C = b.C;
    b.panel(10, 10, 410, 242, 'Grounded outlet, seen from the front');
    b.rect(146, 56, 108, 172, { r: 26, fill: C.panel, c: C.ink, w: 2 });
    b.rect(171, 92, 10, 46, { r: 1.5, fill: C.ink });
    b.rect(219, 99, 10, 32, { r: 1.5, fill: C.ink });
    b.shape('M189 196 L189 182 a11 11 0 0 1 22 0 L211 196 Z', { fill: C.ink, c: C.ink, w: 1 });
    b.leader(171, 115, 134, 115);
    b.text(128, 104, 'neutral', { sz: 13.5, b: 1, a: 'r' });
    b.lines(128, 121, ['the longer slot', 'white wire,', 'silver screw'], { sz: 12, c: C.muted, a: 'r', lh: 16 });
    b.leader(229, 115, 268, 115);
    b.text(274, 104, 'hot', { sz: 13.5, b: 1, c: C.bad, a: 'l' });
    b.lines(274, 121, ['the shorter slot', 'black wire, brass screw'], { sz: 12, c: C.muted, a: 'l', lh: 16 });
    b.leader(211, 186, 268, 186);
    b.text(274, 175, 'ground', { sz: 13.5, b: 1, c: C.good, a: 'l' });
    b.lines(274, 192, ['the round hole', 'green or bare wire,', 'green screw'], { sz: 12, c: C.muted, a: 'l', lh: 16 });
    const plug = (x0, title, polarized) => {
      b.panel(x0, 10, 158, 242, title);
      const cx = x0 + 79;
      b.text(x0 + 14, 50, 'from the prong end', { sz: 12, c: C.muted, a: 'l' });
      b.rect(cx - 46, 92, 92, polarized ? 84 : 100, { r: 24, fill: C.panel, c: C.ink, w: 2 });
      // from the prong end the plug is the mirror image of the outlet: hot on the left, neutral on the right
      b.rect(cx - 27, polarized ? 122 : 112, 9, 26, { r: 1, fill: C.copper, c: C.ink, w: 1.2 });
      b.rect(cx + 18, polarized ? 116 : 112, 9, polarized ? 38 : 26, { r: 1, fill: C.copper, c: C.ink, w: 1.2 });
      b.text(cx - 23, 84, 'hot', { sz: 12.5, b: 1, c: C.bad });
      b.text(cx + 24, 84, 'neutral', { sz: 12.5, b: 1 });
      if (!polarized) {
        b.circle(cx, 166, 8.5, { fill: C.copper, c: C.ink, w: 1.2 });
        b.text(cx, 212, 'round pin: ground,', { sz: 12, c: C.good, b: 1 });
        b.text(cx, 228, 'to the metal case', { sz: 12, c: C.muted });
      } else {
        b.text(cx, 204, 'the wide blade is neutral,', { sz: 12, c: C.muted });
        b.text(cx, 220, 'so it fits only one way', { sz: 12, c: C.muted });
      }
    };
    plug(428, 'Three-prong plug', false);
    plug(594, 'Polarized plug', true);
    return b.svg();
  }

  /** A grounded tool beside a double-insulated one. */
  function doubleInsSvg() {
    const b = K.fig(760, 264, 'Two tools in cross-section. The grounded tool has one layer of insulation around its live parts and a metal case joined to the ground wire of a three-prong plug. The double-insulated tool has two separate layers of insulation, no ground wire and a two-prong plug, and carries the double-insulation mark, a square inside a square');
    const C = b.C;
    const draw = (x0, dbl) => {
      b.panel(x0, 10, 366, 244, dbl ? 'Double-insulated: two-prong plug' : 'Grounded: three-prong plug');
      const X = (v) => x0 + v;
      // cord
      if (!dbl) b.cable([[X(40), 176], [X(160), 176]], 'ground');
      b.cable([[X(40), 138], [X(214), 138]], 'neutral');
      b.cable([[X(40), 112], [X(214), 112]], 'hot');
      b.rect(X(16), 96, 26, dbl ? 58 : 96, { r: 6, fill: C.panel, c: C.ink, w: 1.8 });
      b.text(X(29), 88, 'plug', { sz: 12, c: C.muted });
      // case, insulation and live parts
      b.rect(X(160), 66, 180, 126, { r: 12, c: dbl ? C.accent : C.metal, w: 5, fill: 'none' });
      b.rect(X(198), 88, 104, 78, { r: 8, c: C.accent, w: 4, fill: C.bg });
      b.rect(X(214), 102, 72, 50, { r: 4, fill: C.panel, c: C.ink, w: 1.6 });
      b.text(X(250), 123, 'live', { sz: 12.5, b: 1 });
      b.text(X(250), 139, 'parts', { sz: 12.5, b: 1 });
      if (!dbl) {
        b.dot(X(160), 176, { r: 4.5, c: C.good });
        b.text(X(250), 53, 'metal case, joined to the ground wire', { sz: 12, c: C.muted });
        b.leader(X(120), 76, X(196), 96);
        b.text(X(118), 72, 'insulation', { sz: 12.5, b: 1, c: C.accent, a: 'r' });
        b.lines(X(14), 218, ['If the insulation fails, the grounded case carries the fault', 'current and the breaker trips.'], { sz: 12.5, a: 'l', lh: 17 });
      } else {
        b.text(X(250), 53, 'second layer: an insulating case', { sz: 12.5, b: 1, c: C.accent });
        b.leader(X(120), 76, X(196), 96);
        b.text(X(118), 72, 'first layer', { sz: 12.5, b: 1, c: C.accent, a: 'r' });
        // the double-insulation mark
        b.rect(X(60), 162, 26, 26, { c: C.ink, w: 2 });
        b.rect(X(67), 169, 12, 12, { c: C.ink, w: 2 });
        b.text(X(96), 179.5, 'the mark', { sz: 12, c: C.muted, a: 'l' });
        b.lines(X(14), 218, ['Two separate layers: no single failure can make an exposed', 'part hot, so no ground wire is needed.'], { sz: 12.5, a: 'l', lh: 17 });
      }
    };
    draw(10, false);
    draw(384, true);
    return b.svg();
  }

  /** One touch on a hot wire from a wall outlet, and on one lead of an isolation transformer. */
  function isolationSvg() {
    const b = K.fig(760, 322, 'Two drawings of a person standing on a grounded floor. Touching the hot wire of a wall outlet completes a circuit through the body and the ground back to the grounded neutral. Touching one output lead of an isolation transformer finds no return path, because the secondary is not connected to ground; touching both leads still puts the full 120 volts across the body');
    const C = b.C;
    // ---- from a wall outlet
    b.panel(10, 10, 300, 302, 'From a wall outlet', { c: C.bad });
    b.raw('<g transform="translate(0 -24)">');
    b.wire([[52, 136], [52, 120], [196, 120]]);
    b.wire([[52, 164], [52, 200], [196, 200]]);
    b.acsrc(52, 150);
    b.text(74, 154.5, '120 V', { sz: 12.5, a: 'l' });
    b.text(124, 112, 'hot', { sz: 12.5, b: 1, c: C.bad });
    b.text(124, 192, 'neutral', { sz: 12.5, b: 1 });
    b.term(196, 200);
    b.line(52, 200, 52, 232);
    b.dot(52, 200);
    b.gnd(52, 232);
    b.text(66, 248, 'grounded', { sz: 12, c: C.muted, a: 'l' });
    b.floor(214, 290, 264);
    b.person(252, 263, { h: 124, hand: [201, 122] });
    b.dot(196, 120, { c: C.bad, r: 5 });
    b.wire([[252, 268], [252, 288], [52, 288], [52, 262]], { c: C.bad, w: 2, dash: '5 4' });
    b.arrow(52, 268, 52, 257, { c: C.bad, w: 2, head: 7 });
    b.text(152, 281, 'through the ground', { sz: 12, c: C.bad });
    b.lines(24, 310, ['The body completes a circuit from hot,', 'through the ground, to the grounded neutral.'], { sz: 12.5, a: 'l', lh: 17 });
    b.raw('</g>');
    // ---- from an isolation transformer
    const x0 = 320;
    b.panel(x0, 10, 430, 302, 'From an isolation transformer: one lead touched', { c: C.good });
    b.raw('<g transform="translate(0 -24)">');
    b.wire([[x0 + 40, 136], [x0 + 40, 120], [x0 + 128, 120], [x0 + 128, 125]]);
    b.wire([[x0 + 40, 164], [x0 + 40, 200], [x0 + 128, 200], [x0 + 128, 195]]);
    b.acsrc(x0 + 40, 150);
    b.text(x0 + 62, 154.5, '120 V', { sz: 12.5, a: 'l' });
    b.text(x0 + 86, 112, 'hot', { sz: 12.5, b: 1, c: C.bad });
    b.text(x0 + 86, 192, 'neutral', { sz: 12.5, b: 1 });
    b.line(x0 + 40, 200, x0 + 40, 232);
    b.dot(x0 + 40, 200);
    b.gnd(x0 + 40, 232);
    b.coil(x0 + 128, 125, 195, { n: 4, side: 1 });
    b.line(x0 + 148, 116, x0 + 148, 204, { w: 2.2 });
    b.line(x0 + 156, 116, x0 + 156, 204, { w: 2.2 });
    b.coil(x0 + 176, 125, 195, { n: 4, side: -1 });
    b.text(x0 + 152, 224, '1 : 1', { sz: 12.5, c: C.muted });
    b.wire([[x0 + 176, 125], [x0 + 176, 120], [x0 + 296, 120]]);
    b.wire([[x0 + 176, 195], [x0 + 176, 200], [x0 + 296, 200]]);
    b.term(x0 + 296, 200);
    b.text(x0 + 236, 112, 'not grounded', { sz: 12.5, b: 1, c: C.good });
    b.text(x0 + 236, 164.5, '120 V', { sz: 12.5 });
    b.floor(x0 + 314, x0 + 410, 264);
    b.person(x0 + 352, 263, { h: 124, hand: [x0 + 301, 122] });
    b.dot(x0 + 296, 120, { c: C.good, r: 5 });
    b.line(x0 + 394, 264, x0 + 394, 276);
    b.gnd(x0 + 394, 274);
    b.wire([[x0 + 352, 268], [x0 + 352, 300], [x0 + 236, 300], [x0 + 236, 222]], { c: C.good, w: 2, dash: '5 4' });
    b.xmark(x0 + 236, 214, 6, C.good);
    b.lines(x0 + 224, 254, ['no path from the ground', 'back to the secondary:', 'almost no current'], { sz: 12.5, b: 1, c: C.good, a: 'r', lh: 16 });
    b.text(x0 + 14, 324, 'Touch both leads and the full 120 V is across you, as from an outlet.', { sz: 12.5, b: 1, c: C.bad, a: 'l' });
    b.raw('</g>');
    return b.svg();
  }

  /** The ground symbols. */
  function groundSvg() {
    const b = K.fig(720, 142, 'Symbols for earth ground, safety or equipment ground, chassis ground and signal ground');
    const C = b.C;
    [
      [90, 'earth ground', 'a connection to the soil', b.gnd],
      [270, 'safety (equipment) ground', 'bonds exposed metal parts', b.pe],
      [450, 'chassis ground', 'the metal frame or case', b.chassis],
      [630, 'signal ground', 'the circuit’s 0 V reference', b.sgnd],
    ].forEach(([x, name, sub, fn]) => {
      b.line(x, 14, x, 34);
      fn(x, 34);
      b.text(x, 104, name, { sz: 13.5, b: 1 });
      b.text(x, 123, sub, { sz: 12, c: C.muted });
    });
    return b.svg();
  }

  /** A ground loop: two grounded instruments joined by a shielded cable. */
  function groundLoopSvg() {
    const b = K.fig(720, 312, 'A ground loop: two instruments are joined by the shield of a signal cable, and each is also joined to the building ground wiring through the ground wire of its power cord. The shield, the two cases and the ground wires form a closed loop; a stray 60 hertz magnetic field through the loop drives a current around it, which appears in the signal as hum');
    const C = b.C;
    const yC = 94, yW = 250;
    // the loop area and the field through it
    b.rect(150, yC, 420, yW - yC, { fill: C.field, fop: 0.07 });
    [[250, 146], [360, 200], [470, 146]].forEach(([x, y]) => {
      b.circle(x, y, 9, { c: C.field, w: 1.8 });
      b.line(x - 6, y - 6, x + 6, y + 6, { c: C.field, w: 1.8 });
      b.line(x - 6, y + 6, x + 6, y - 6, { c: C.field, w: 1.8 });
    });
    b.text(360, 150, 'stray 60 Hz magnetic field', { sz: 12.5, b: 1, c: C.field });
    b.text(360, 166, 'through the loop', { sz: 12.5, b: 1, c: C.field });
    // ground wires of the two power cords and the building wiring
    b.cable([[150, 114], [150, yW], [570, yW], [570, 114]], 'ground');
    b.line(360, yW, 360, yW + 6, { c: C.good });
    b.gnd(360, yW + 4, { c: C.good });
    // the shielded signal cable
    b.rect(232, yC - 8, 256, 16, { r: 8, fill: C.bg, c: C.ink, w: 2 });
    b.line(232, yC, 488, yC, { c: C.accent, w: 2.4 });
    b.text(360, 58, 'shielded signal cable:', { sz: 12.5 });
    b.text(360, 74, 'the shield joins the two cases', { sz: 12.5 });
    // instruments
    b.block(68, 42, 164, 72, 'instrument A', 'grounded metal case');
    b.block(488, 42, 164, 72, 'instrument B', 'grounded metal case');
    // the current around the loop
    b.arrow(338, 114, 382, 114, { c: C.analog, w: 2.2 });
    b.arrow(560, 162, 560, 200, { c: C.analog, w: 2.2 });
    b.arrow(382, 240, 338, 240, { c: C.analog, w: 2.2 });
    b.arrow(160, 200, 160, 162, { c: C.analog, w: 2.2 });
    b.text(360, 232, 'loop current', { sz: 12.5, b: 1, c: C.analog });
    b.text(138, 184, 'ground wire of', { sz: 12, c: C.muted, a: 'r' });
    b.text(138, 200, 'the power cord', { sz: 12, c: C.muted, a: 'r' });
    b.text(582, 184, 'ground wire of', { sz: 12, c: C.muted, a: 'l' });
    b.text(582, 200, 'the power cord', { sz: 12, c: C.muted, a: 'l' });
    b.text(376, 278, 'building ground wiring', { sz: 12, c: C.muted, a: 'l' });
    b.text(360, 302, 'The current in the shield adds a few millivolts of 60 Hz to the signal: hum.', { sz: 12.5, b: 1 });
    return b.svg();
  }

  /** The filter capacitor of the worked example with its bleeder: as given, or (solved) with its voltage after switch-off. */
  function bleederSvg(solved) {
    const V0 = 170, RC = 100e3 * 470e-6; // 47 s
    const t50 = RC * Math.log(V0 / 50);
    const b = solved
      ? K.fig(760, 300, 'A 470 microfarad capacitor charged to 170 volts with a 100 kilohm bleeder resistor across it, and a plot of its voltage after switch-off: an exponential fall with a time constant of 47 seconds that reaches 62.5 volts after 47 seconds and 50 volts after 57.5 seconds')
      : K.fig(480, 236, 'A 470 microfarad capacitor charged to 170 volts, with a 100 kilohm bleeder resistor connected across it');
    const C = b.C;
    const x0 = solved ? 0 : 100;
    b.panel(x0 + 10, 10, 280, solved ? 280 : 216, 'After the plug is pulled');
    b.wire([[x0 + 110, 86], [x0 + 210, 86]]);
    b.wire([[x0 + 110, 206], [x0 + 210, 206]]);
    b.line(x0 + 110, 86, x0 + 110, 140);
    b.line(x0 + 110, 152, x0 + 110, 206);
    b.line(x0 + 94, 140, x0 + 126, 140, { w: 2.6 });
    b.line(x0 + 94, 152, x0 + 126, 152, { w: 2.6 });
    b.text(x0 + 136, 136, '+', { sz: 14, b: 1, c: C.pos });
    b.res(x0 + 210, 86, x0 + 210, 206, { c: C.analog });
    b.text(x0 + 84, 142, 'C', { sz: 14, b: 1, a: 'r' });
    b.text(x0 + 84, 159, '470 µF', { sz: 12.5, c: C.muted, a: 'r' });
    b.text(x0 + 224, 142, 'bleeder R', { sz: 13, b: 1, c: C.analog, a: 'l' });
    b.text(x0 + 224, 159, '100 kΩ', { sz: 12.5, c: C.muted, a: 'l' });
    b.text(x0 + 160, 72, '170 V at switch-off', { sz: 12.5 });
    b.arrow(x0 + 196, 104, x0 + 196, 132, { c: C.analog, w: 2 });
    if (!solved) return b.svg();
    b.lines(24, 250, ['The charge drains through the bleeder', 'with the time constant RC = 47 s.'], { sz: 12.5, a: 'l', lh: 17 });
    // the plot
    b.panel(300, 10, 450, 280, 'Voltage across the capacitor');
    const P = b.plot({ x: 358, y: 56, w: 364, h: 176, x0: 0, x1: 200, y0: 0, y1: 180 });
    b.rect(P.X(0), P.Y(180), P.X(t50) - P.X(0), P.Y(50) - P.Y(180), { fill: C.bad, fop: 0.1 });
    P.xticks([0, 50, 100, 150, 200]);
    P.yticks([0, 50, 100, 150]);
    P.axes();
    b.line(P.X(0), P.Y(50), P.X(200), P.Y(50), { c: C.bad, w: 1.4, dash: '5 4' });
    b.text(P.X(200) - 4, P.Y(50) - 6, '50 V', { sz: 12, c: C.bad, a: 'r' });
    P.curve((t) => V0 * Math.exp(-t / RC), 0, 200);
    b.line(P.X(RC), P.Y(0), P.X(RC), P.Y(V0 / Math.E), { c: C.muted, w: 1.2, dash: '3 3' });
    b.dot(P.X(0), P.Y(V0), { c: C.accent, r: 4.5 });
    b.dot(P.X(RC), P.Y(V0 / Math.E), { c: C.accent, r: 4.5 });
    b.dot(P.X(t50), P.Y(50), { c: C.bad, r: 4.5 });
    b.text(P.X(0) + 9, P.Y(V0) + 1, '170 V', { sz: 12.5, b: 1, c: C.accent, a: 'l' });
    b.text(P.X(RC) + 12, P.Y(90), 'after RC = 47 s: 62.5 V', { sz: 12.5, b: 1, c: C.accent, a: 'l' });
    b.text(P.X(t50) + 10, P.Y(50) - 7, 'after 57.5 s: 50 V', { sz: 12.5, b: 1, c: C.bad, a: 'l' });
    b.text(P.X(t50) / 2 + P.X(0) / 2, P.Y(132), 'above', { sz: 12, c: C.bad });
    b.text(P.X(t50) / 2 + P.X(0) / 2, P.Y(132) + 15, '50 V', { sz: 12, c: C.bad });
    b.text(P.X(100), 274, 'time after switch-off (s)', { sz: 12.5, c: C.muted });
    b.text(318, 50, 'v (V)', { sz: 12.5, c: C.muted, a: 'l' });
    return b.svg();
  }

  /** An ESD-safe bench: wrist strap and mat joined to one ground point. */
  function esdSvg() {
    const b = K.fig(720, 258, 'A static-safe bench seen from the side: a wrist strap whose cord contains a resistor of about 1 megohm, and a static-dissipative mat carrying a circuit board and a shielding bag, are both connected to one common ground point, which is joined to the ground of the wall outlet');
    const C = b.C;
    b.raw('<g transform="translate(0 -52)">');
    // bench and mat
    b.rect(246, 170, 450, 14, { r: 3, fill: C.panel, c: C.line, w: 1.6 });
    b.text(690, 202, 'bench', { sz: 12, c: C.muted, a: 'r' });
    b.rect(278, 160, 340, 10, { r: 3, fill: C.accent, fop: 0.3, c: C.accent, w: 1.6 });
    b.text(448, 202, 'static-dissipative mat', { sz: 12.5, b: 1, c: C.accent });
    // board and shielding bag on the mat
    b.rect(336, 150, 132, 10, { r: 2, fill: C.good, fop: 0.4, c: C.good, w: 1.4 });
    b.rect(378, 138, 44, 12, { r: 2, fill: C.ink });
    b.text(402, 128, 'board, held by its edges', { sz: 12.5 });
    b.rect(516, 124, 76, 36, { r: 5, fill: C.metal, fop: 0.45, c: C.muted, w: 1.6 });
    b.rect(538, 140, 32, 10, { r: 2, fill: C.ink, fop: 0.7 });
    b.text(554, 98, 'shielding bag: parts stay', { sz: 12.5 });
    b.text(554, 114, 'inside until needed', { sz: 12.5 });
    // forearm with the wrist strap
    b.line(52, 112, 262, 112, { c: C.metal, w: 26 });
    b.line(262, 108, 300, 118, { c: C.metal, w: 16 });
    b.rect(190, 96, 16, 32, { r: 3, fill: C.accent, c: C.ink, w: 1.4 });
    b.text(198, 84, 'wrist strap', { sz: 12.5, b: 1, c: C.accent });
    // cords to the common ground point
    b.line(198, 128, 198, 140, { c: C.accent });
    b.res(198, 140, 198, 212, { c: C.accent, len: 44 });
    b.line(198, 212, 198, 228, { c: C.accent });
    b.text(182, 172, 'about 1 MΩ', { sz: 12.5, b: 1, a: 'r' });
    b.text(182, 188, 'in the cord', { sz: 12, c: C.muted, a: 'r' });
    b.wire([[278, 165], [228, 165], [228, 228]], { c: C.accent });
    b.text(238, 214, 'mat’s ground cord', { sz: 12, c: C.muted, a: 'l' });
    b.block(140, 228, 150, 30, 'common ground point', null, { c: C.good });
    b.line(215, 258, 215, 262, { c: C.good });
    b.pe(215, 260, { c: C.good });
    b.text(240, 288, 'the ground of the wall outlet', { sz: 12, c: C.muted, a: 'l' });
    b.raw('</g>');
    return b.svg();
  }

  EL.lesson({
    id: 'electrical-safety',
    subcategory: 'practical',
    title: 'Electrical safety, grounding and ESD',
    summary: 'How current harms the body and why voltage, skin and path matter; hot, neutral and ground in a 120 V home; what breakers, GFCIs, double insulation and isolation transformers do; earth, chassis and signal ground; stored charge, battery short circuits and electrostatic discharge; and the rules of a safe bench.',
    level: 'beginner',
    minutes: 55,
    objectives: [
      'Explain how current harms the body and estimate a shock current from the touch voltage and the body’s resistance',
      'Describe hot, neutral and ground in a US 120/240 V home, and what circuit breakers, GFCIs, the ground wire and double insulation each protect against',
      'Explain what an isolation transformer does and does not do, and why a scope’s ground connection must never be defeated',
      'Tell earth, chassis and signal ground apart and recognize a ground loop',
      'Make stored charge and battery short circuits safe, and protect components from electrostatic discharge',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 7, Hands-on Electronics (7.1 Safety: 7.1.1 Lecture on Safety, 7.1.2 Damaging Components with Electrostatic Discharge, 7.1.3 Component Handling Precautions; 7.5.12 Isolation Transformers)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.10 Grounds: 2.10.1 Earth Ground, 2.10.2 Different Types of Ground Symbols, 2.10.3 Loose Ends on Grounding; 2.22 Mains Power)' },
      { book: 'scherz', where: 'Chapter 3, Basic Electronic Circuit Components (3.8.4 Circuit Isolation and the Isolation Transformer); Appendix A, Power Distribution and Home Wiring (A.1–A.4)' },
      { book: 'maini', where: 'Chapter 5, Logic Families (5.11 Guidelines to Handling and Using CMOS Devices)' },
      { book: 'floyd', where: 'Chapter 1, Quantities and Units (1–5 Electrical Safety); Chapter 2, Voltage, Current, and Resistance (2–6 The Electric Circuit: earth ground and reference ground)' },
      { book: 'grob', where: 'Chapter 3, Ohm’s Law (3–11 Electric Shock)' },
    ],
    tags: ['safety', 'electric shock', 'let-go current', 'fibrillation', 'ground', 'grounding', 'hot', 'neutral', 'outlet', 'receptacle', 'split-phase', '120 V', 'gfci', 'afci', 'circuit breaker', 'fuse', 'earth', 'rcd', 'isolation transformer', 'double insulation', 'esd', 'wrist strap', 'bleeder resistor', 'ground loop'],
    blocks: [
      {
        type: 'text',
        md:
          'Electricity does not reach out and grab people. What hurts is **current flowing through the body**, and current only flows when your body completes a circuit: one part of you touches a conductor at one potential and another part touches something at a different potential. ' +
          'Then you are simply a resistor in that circuit, and Ohm’s law decides how much current flows.\n\n' +
          'That single idea explains almost every safety rule on an electronics bench. Keep the voltage low, keep the resistance of any path through you high, make sure faults send their current somewhere other than through you, and switch off before you touch.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'This course never asks you to work on live household wiring',
        md: 'Household wiring is explained here so that you understand the protection around you, not so that you can work on it. An ordinary 120 V outlet can kill. Leave the wiring of a building to a licensed electrician and the inside of line-powered equipment to people trained for it, and build your own circuits from low-voltage supplies and batteries.',
      },
      { type: 'text', md: '## How current harms the body' },
      {
        type: 'text',
        md:
          'Current through the body does three kinds of damage:\n\n' +
          '* **It stimulates nerves and muscles.** Small currents tingle; larger ones make muscles contract hard. The muscles that close your hand are stronger than those that open it, so a person gripping an energized conductor may be unable to let go. The highest current at which a person can still release their grip is the **[[let-go current]]**.\n' +
          '* **It upsets the heart.** A current through the chest can throw the heart into **[[ventricular fibrillation]]**: its muscle twitches out of step and stops pumping blood. Without a defibrillator this is usually fatal within minutes.\n' +
          '* **It heats tissue.** Large currents burn the skin where they enter and leave, and can cook tissue deep inside, often far worse than the marks on the skin suggest.\n\n' +
          'How much harm a current does depends on its **size**, its **path** (across the chest is the worst), how **long** it lasts and its **frequency**. Power-line frequency, 60 Hz in North America, is unfortunately close to the worst case for the heart. Direct current needs roughly two to four times as much current to cause fibrillation, but it still burns and still kills.',
      },
      {
        type: 'table',
        head: ['Current (60 Hz AC, hand to feet, adult)', 'Typical effect'],
        rows: [
          ['below about 0.5 mA', 'not felt'],
          ['0.5–5 mA', 'a tingle, rising to a painful shock; you can still let go'],
          ['about 5–20 mA', 'muscles clamp: the most sensitive adults cannot let go at about 6 mA, the average adult at 10–16 mA; breathing becomes hard'],
          ['about 20–50 mA', 'severe pain and strong contractions; breathing may stop while the current flows'],
          ['about 50 mA and up, for a second or more', 'ventricular fibrillation becomes possible'],
          ['several hundred mA, even briefly', 'fibrillation likely; for a shock of 0.1 s the threshold is roughly 500 mA'],
          ['above about 1 A', 'the heart may stop outright; deep burns'],
        ],
        caption: 'Rough thresholds for adults. They vary from person to person, and textbooks quote different figures for the same effect (50 to 100 mA for fibrillation, for example), so treat them as order-of-magnitude guides, never as a safe limit.',
      },
      { type: 'text', md: '## Your body as a resistor' },
      {
        type: 'text',
        md:
          'To a current, your body is three resistances in series: the **skin** where the current enters, the **inside** of the body, and the skin (or shoes and floor) where it leaves. The inside, full of salty fluid, is a fairly good conductor: a few hundred ohms from hand to hand. The skin is what normally protects you.\n\n' +
          '* **Dry, thick skin** with a light touch can be tens or hundreds of kilohms.\n' +
          '* **Wet or sweaty skin** loses most of that: water fills the pores.\n' +
          '* **A firm grip** on a large conductor gives a big contact area and a low resistance.\n' +
          '* **Higher voltages break the skin down**: at roughly 100 V and above its resistance collapses, so the body as a whole drops to between one and two kilohms.\n\n' +
          'That is why a 9 V battery on dry fingers is harmless, while the same skin offers little protection against the 120 V of a wall outlet.',
      },
      {
        type: 'formula',
        tex: 'I = \\frac{V}{R_{skin,1} + R_{inside} + R_{skin,2}}',
        caption: 'The current through the body is Ohm’s law with the body’s three resistances in series.',
        where: [['I', 'current through the body, in amperes'], ['V', 'the touch voltage: the difference in potential between the two points you touch'], ['R_{skin,1}, R_{skin,2}', 'resistance of the skin (or shoes and floor) at each contact'], ['R_{inside}', 'resistance of the inside of the body along the path, a few hundred ohms']],
      },
      { type: 'sim', id: 'body-current', caption: 'It starts at the 120 V of a wall outlet. Change the voltage, the skin and the path. The numbers come from a rough, cautious model: real people vary by a factor of two or more.' },
      {
        type: 'example',
        title: 'A wet hand on a hot wire',
        problem: 'Someone with wet hands grips a hot conductor at 120 V AC in one hand and a grounded metal pipe in the other. Take each wet hand contact as about 400 Ω and the inside of the body, hand to hand, as 650 Ω. Estimate the current and judge it.',
        steps: [
          'Add the resistances in series: $Z$ = 400 + 650 + 400 = 1450 Ω.',
          'Ohm’s law: $I = V/Z$ = 120 V / 1450 Ω = **0.083 A**, or 83 mA.',
          'That is well above the 50 mA at which fibrillation becomes possible for a shock lasting a second, and far above the level at which the hand can let go. The path runs straight across the chest.',
          'The current returns through ground, not through the neutral, so a GFCI would see it and open the circuit within a few hundredths of a second. Without one, a shock this size can kill.',
        ],
        answer: 'About 83 mA from an ordinary 120 V outlet: a potentially lethal shock. Only a fast GFCI makes survival likely.',
      },
      { type: 'keys', calc: '120/(400+650+400)', unit: 'A', title: 'On the calculator: $I = 120/(400 + 650 + 400)$', caption: 'Key the whole sum in one line; the parentheses add the resistances first.' },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'With sweaty hands, the resistance from one hand to the other is about 2.5 kΩ at 50 V. What current flows if those hands touch the two terminals of a 50 V DC supply?',
          answer: 0.02,
          unit: 'A',
          tolerance: 0.02,
          calc: '50/2500',
          explain: '$I = V/R$ = 50 V / 2500 Ω = 0.02 A = 20 mA. That is well above the let-go level for AC, and enough to hurt with DC. This is why even “low” bench voltages deserve respect when the skin is wet.',
        },
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Low voltage is the first line of defense',
        md: 'Safety rules draw the line for a shock hazard at a few tens of volts. US workplace rules treat anything of 50 V or more as hazardous, and product standards allow touchable circuits only up to about 30 V AC or 60 V DC in dry conditions, and about half of that where it is wet. A bench of circuits running from 5–24 V supplies is safe to touch for that reason. The danger comes back with line-powered equipment, large capacitors and big batteries.',
      },
      { type: 'text', md: '## Household wiring: hot, neutral and ground' },
      {
        type: 'text',
        md:
          'Power reaches a US home from a utility transformer on a pole or a concrete pad. Its secondary winding gives 240 V from end to end and has a **center tap**, which is connected to the earth at the transformer. Three wires come into the house: the center tap is the **[[neutral]]**, and each end of the winding is a **[[hot wire|hot]]** leg. ' +
          'From either hot leg to the neutral there is **120 V** RMS at 60 Hz, a peak of about 170 V; between the two hot legs there is **240 V**. This is the **[[split-phase service]]**. Ordinary outlets and lights use one hot leg and the neutral; large appliances such as ranges, dryers and water heaters use both hot legs for 240 V.\n\n' +
          'At the main service panel the neutral is bonded to a ground rod, so it sits close to the potential of the soil and of everything connected to it. Every hot wire is therefore about 120 V above everything grounded around you: water pipes, faucets, damp concrete floors, the metal cases of grounded appliances. Touch a hot wire and any of those together and you complete a circuit.',
      },
      { type: 'figure', svg: serviceSvg(), caption: 'A US split-phase service. Each hot leg is 120 V from the neutral, and the two legs are 240 V apart. The center tap is grounded at the transformer and the neutral is bonded to the ground bar and a ground rod at the panel; the green ground wire carries no current in normal use.' },
      {
        type: 'text',
        md:
          'A third conductor, the **[[equipment ground]]** (the *ground wire*), connects the exposed metal parts of an appliance back to the panel, where it joins the neutral. In normal use it carries no current at all. Its job is to make a fault harmless: if a hot wire touches the metal case, a large current flows down the ground wire instead of through someone touching the case, and the circuit breaker trips.\n\n' +
          '* **Hot** (black; red for the second leg): 120 V to neutral and to ground. Switches, fuses and breakers go in the hot wire.\n' +
          '* **Neutral** (white): close to ground potential, but it carries the whole load current, and a loose connection can leave it far from 0 V. Never treat it as safe.\n' +
          '* **Ground** (green or bare copper): the safety conductor. Never cut it, never break the round ground pin off a plug, and never use a three-to-two-prong adapter to get around a missing ground.\n\n' +
          'Most other countries supply 230 V at 50 Hz and use other names and colors: the hot conductor is called *live* or *line* (brown), the neutral is blue, and the ground is called *earth* (green and yellow).',
      },
      { type: 'figure', svg: faultSvg(), caption: 'The same fault with and without the ground wire. With it, the fault current has an easy way back to the panel, large enough to trip the breaker, and the case stays near ground potential. Without it nothing trips, the case stays at 120 V, and the next person to touch it becomes the path.' },
      {
        type: 'text',
        md:
          '**Branch circuits, outlets and plugs.** From the panel, each branch circuit has its own [[circuit breaker]]: **15 A** on 14 AWG copper wire, or **20 A** on 12 AWG, for ordinary outlets and lights. The breaker is sized to protect that wire in the wall, not whatever is plugged in. A US plug has no fuse in it, so a thin lamp cord or a light-duty extension cord relies on a 15 A or 20 A breaker that will let it overheat without tripping. ' +
          'A 1500 W space heater draws 1500 W / 120 V = 12.5 A, most of what a 15 A circuit can supply: plug it straight into the wall, never into a thin extension cord or a crowded power strip.\n\n' +
          'A grounded outlet (*receptacle*) has three openings. With the ground hole at the bottom, the **longer slot on the left is neutral**, the **shorter slot on the right is hot**, and the **round hole is ground**. A three-prong plug brings the ground wire to the appliance’s metal case. A **polarized** two-prong plug has one wide blade, so it fits only one way and the appliance’s switch ends up in the hot wire. Polarized plugs are used on lamps and on **[[double insulation|double-insulated]]** tools, which need no ground.',
      },
      { type: 'figure', svg: outletSvg(), caption: 'A US 120 V, 15 A grounded outlet, and the two plugs that fit it. The plugs are drawn from the prong end, so they are mirror images of the outlet: hot on the left, neutral on the right.' },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 1500 W space heater and a 600 W microwave oven are plugged into outlets on the same 120 V, 15 A branch circuit. What total current would they draw together?',
          answer: 17.5,
          unit: 'A',
          tolerance: 0.02,
          calc: '(1500+600)/120',
          explain: '$I = P/V$ = 2100 W / 120 V = 17.5 A. That is more than the 15 A the wire is protected for, so the breaker trips after a short while. It is doing its job: move one of the loads to another circuit instead of resetting it again and again.',
        },
      },
      { type: 'text', md: '## What each protective device does' },
      {
        type: 'table',
        head: ['Protection', 'What it does', 'What it does not do'],
        rows: [
          ['Circuit breaker (or fuse)', 'Opens when the current exceeds its rating for long enough (15 A or 20 A on a household branch circuit): protects the **wiring** from overheating and fire.', 'It needs amperes to act, so it does nothing for a person carrying 100 mA.'],
          ['Equipment ground (the third prong)', 'Holds exposed metal near ground potential; a hot-to-case fault becomes a big current that trips the breaker.', 'It cannot help if the ground wire is broken or missing, or if the fault does not touch grounded metal.'],
          ['[[GFCI]] (ground-fault circuit interrupter)', 'Compares the hot and neutral currents and opens the circuit when they differ by about 5 mA (it must trip at 6 mA and must not trip below 4 mA). It is built into outlets with TEST and RESET buttons, or into a breaker.', 'It cannot see a current that flows from hot to neutral through a person: that current goes out and comes back like any load.'],
          ['[[Double insulation]] (the ▣ mark)', 'Two separate layers of insulation, so no single failure can make an exposed part hot. No ground wire is needed, so the tool has a two-prong plug.', 'It relies on the insulation staying intact: a cracked case or a pinched cord defeats it.'],
        ],
        caption: 'The layers of protection on the power line. Breakers and fuses protect wiring; grounding, GFCIs and double insulation protect people.',
      },
      { type: 'figure', svg: doubleInsSvg(), caption: 'Two ways to keep an exposed part from becoming hot. A grounded tool relies on its ground wire if the insulation fails; a double-insulated tool, marked with a square inside a square, has a second layer of insulation instead and needs no ground.' },
      {
        type: 'formula',
        tex: 'I_{\\Delta} = I_{hot} - I_N',
        caption: 'A GFCI measures the ground-fault (or residual) current: whatever goes out on the hot wire and does not come back on the neutral must be returning another way, perhaps through someone.',
        where: [['I_{\\Delta}', 'the ground-fault current, also called the residual or leakage current'], ['I_{hot}', 'current in the hot conductor'], ['I_N', 'current in the neutral conductor']],
      },
      { type: 'sim', id: 'rcd-trip', caption: 'Inside a GFCI, slowed 25 times. Try the person touching hot and neutral: the GFCI cannot help.' },
      {
        type: 'text',
        md:
          'A GFCI does not make a shock smaller; it makes it **shorter**. Its trip level of about 5 mA sits at the let-go threshold of the most sensitive adults, far below the current that causes fibrillation. The bigger the imbalance, the faster it must open: within about a second at 20 mA and within a few hundredths of a second for a heavy fault, and in practice most open that fast for any fault above their threshold. A current that would cause fibrillation in a second is very unlikely to do so in 25 ms.\n\n' +
          'Building codes call for GFCI protection where people are likely to be wet or well grounded: bathrooms, kitchens, garages, basements and outdoor outlets. Every GFCI has a **TEST** button that makes a small imbalance on purpose; press it once a month, as its maker asks, to check that the mechanism still trips. Outside North America the same device is called a residual-current device (RCD) and is usually set to 30 mA.\n\n' +
          'An **[[AFCI]]** (arc-fault circuit interrupter) is a different device. It watches for the electrical signature of arcing in damaged wiring and trips to prevent a fire; it is not shock protection.',
      },
      { type: 'text', md: '## Isolation transformers' },
      {
        type: 'text',
        md:
          'An **[[isolation transformer]]** has a 1:1 ratio and two separately insulated windings. Its output has the same 120 V as the line, but neither output wire is connected to ground. ' +
          'If you touch **one** output wire while standing on a grounded floor, there is no path back to the other end of the secondary through ground, so almost no current flows. That is a real protection against the most common kind of shock.\n\n' +
          'It is not magic, though:\n\n' +
          '* Touch **both** output wires and you get the full voltage across you, exactly as from a wall outlet.\n' +
          '* A GFCI upstream can no longer see faults on the isolated side, because current there never returns through ground.\n' +
          '* Leakage through the transformer’s own capacitance and through connected equipment slowly erodes the isolation.\n' +
          '* A **variable autotransformer** (variac) is not isolating at all: its output shares a winding with the line.',
      },
      { type: 'figure', svg: isolationSvg(), caption: 'A wall outlet’s neutral is grounded, so one touch on the hot wire completes a circuit through the ground. The secondary of an isolation transformer is not connected to ground, so a single touch on one output lead finds no return path. A touch across both leads is as dangerous as ever.' },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Never “float” an oscilloscope',
        md: 'On an ordinary bench scope the probe ground clips and the BNC shells are joined, through the scope’s power cord, to the safety ground of the wall outlet (earth ground). Clipping a ground lead onto a point that is not at earth-ground potential (almost anything inside line-connected equipment) is a short circuit through the probe lead. The tempting cure, defeating the scope’s ground with a two-prong adapter or by breaking off the ground pin so that it floats, is deadly: the whole metal case and every connector then sit at whatever voltage the ground clip touches. Keep the scope grounded and use a **differential probe**, or two channels subtracted (A − B), or an instrument with isolated inputs; those trained for line-voltage work power the circuit under test from an isolation transformer. See [using the oscilloscope](#lesson-oscilloscope).',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A circuit is powered from an isolation transformer. You touch one of its output wires while standing barefoot on a concrete floor. What happens?',
          choices: [
            'Very little current flows, because there is no return path to the other end of the secondary through ground',
            'The full shock current flows through you to ground, as it would from a wall outlet',
            'The GFCI on the circuit trips at once',
            'The circuit breaker trips',
          ],
          answer: 0,
          explain: 'The secondary is not connected to ground, so the ground is not part of any circuit with it. Touch both output wires, though, and the full voltage is across you, and no GFCI can see it. Isolation is a backup for mistakes, never a reason to touch an energized wire.',
        },
      },
      { type: 'text', md: '## Earth ground, chassis ground and signal ground' },
      {
        type: 'text',
        md:
          'The word *ground* means three different things, and schematics use different symbols for them:\n\n' +
          '* **[[Earth ground]]**: a real connection to the soil, normally reached through the ground wire of the power cord. The safety-ground symbol adds a circle to show the [[equipment ground]] connection.\n' +
          '* **[[Chassis ground]]**: the metal frame or case of the equipment. It is often connected to earth ground, but in battery equipment or a car it is simply the common metal.\n' +
          '* **[[Signal ground]]**: the 0 V reference from which a circuit’s voltages are measured and to which its currents return. In a battery-powered gadget it has nothing to do with the earth at all.\n\n' +
          'Inside one instrument these may all be joined at a single point; drawing them with their own symbols tells you which connection is for safety, which is for shielding and which is the circuit’s reference.',
      },
      { type: 'figure', svg: groundSvg(), caption: 'The four ground symbols. Many schematics use the earth-ground symbol for any 0 V point; careful ones keep them apart.' },
      {
        type: 'text',
        md:
          '**[[Ground loop|Ground loops]].** Connect two grounded instruments with a shielded cable and the shield, the two power-cord ground wires and the building wiring form a closed loop. Stray magnetic fields induce a current in it, and the ground wires carry small leakage currents that leave their ends a few millivolts apart. Both appear in the signal as **hum** at 60 Hz and its harmonics. ' +
          'The cures are to ground the system at one point, use differential inputs, keep cables together so the loop has little area, or break the loop in the *signal* path with a transformer or an optocoupler. Cutting a safety ground to cure hum trades a nuisance for a hazard.',
      },
      { type: 'figure', svg: groundLoopSvg(), caption: 'A ground loop. The cable shield and the two ground wires close a loop through the building wiring; any 60 Hz magnetic field passing through it drives a current around it. The safety grounds stay: the cure is to break the loop in the signal path or to shrink its area.' },
      { type: 'text', md: '## Stored energy: capacitors and batteries' },
      {
        type: 'text',
        md:
          'Switching off does not make a circuit safe at once. The filter capacitors of a line-powered supply charge to the **peak** of the line, about 170 V for 120 V, and can hold that charge for minutes after the plug is pulled. Many supplies hold more: a voltage doubler gives about 340 V, and the power-factor stage of a modern switching supply about 400 V. Photoflash units, microwave ovens and old television sets hold enough charge to kill.\n\n' +
          'Designers fit a **[[bleeder resistor]]** across such capacitors so that the charge drains away after switch-off. With a bleeder $R$ across a capacitor $C$ the voltage falls exponentially with the time constant $RC$:',
      },
      {
        type: 'formula',
        tex: 'E = \\tfrac{1}{2}CV^2 \\qquad v(t) = V_0\\,e^{-t/RC} \\qquad t = RC\\,\\ln\\frac{V_0}{v}',
        caption: 'The energy stored in a capacitor, and how long a bleeder takes to bring it down to a voltage $v$.',
        where: [['E', 'stored energy, in joules'], ['C', 'capacitance, in farads'], ['V_0', 'the voltage at switch-off'], ['R', 'the bleeder resistance'], ['t', 'time after switch-off']],
      },
      {
        type: 'example',
        title: 'How long until it is safe to touch?',
        problem: 'A 470 µF filter capacitor sits at 170 V, the peak of the 120 V line, when the equipment is unplugged. A 100 kΩ bleeder is fitted across it. How much energy is stored, how much power does the bleeder waste in normal use, and how long does the voltage take to fall below 50 V?',
        steps: [
          'Energy: $E = \\tfrac12 CV^2$ = 0.5 × 470 µF × (170 V)² = **6.8 J**. Discharged through a hand, that is more than enough for a dangerous shock and a burn.',
          'Bleeder power while running: $V^2/R$ = 170² / 100 kΩ = **0.29 W**, so it needs at least a 0.5 W resistor that is also rated for the voltage. This is the designer’s trade-off: a smaller bleeder discharges faster but wastes more power.',
          'Time constant: $RC$ = 100 kΩ × 470 µF = **47 s**.',
          'Time to reach 50 V: $t = RC\\ln(V_0/v)$ = 47 s × ln(170/50) = 47 × 1.224 = **57.5 s**.',
        ],
        answer: 'About 6.8 J stored, about 0.3 W in the bleeder, and roughly a minute before the voltage falls below 50 V. Always measure before touching: bleeders fail open.',
        figure: { svg: bleederSvg(false), caption: 'The capacitor and its bleeder at the moment the plug is pulled.' },
        solved: { svg: bleederSvg(true), caption: 'The voltage falls by the same fraction in every interval: to 37 % after one time constant, and it is still above 50 V for almost a minute after the plug is pulled. If the bleeder has failed open, the curve never starts down.' },
      },
      { type: 'keys', calc: '100e3*470e-6*ln(170/50)', unit: 's', title: 'On the calculator: $t = RC\\ln(V_0/v)$', caption: 'Engineering notation keeps the powers of ten out of the way: 100e3 for 100 kΩ, 470e-6 for 470 µF.' },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Discharging a capacitor',
        md: 'Discharge a large capacitor through a resistor of a few kilohms with a power rating of several watts, held on insulated leads, never with a screwdriver: the spark can weld the tip, spray molten metal and destroy the capacitor. Then **measure** across it to prove it is discharged. Big capacitors can recover a few volts by themselves after being discharged, so store them with their terminals shorted by a wire.',
      },
      {
        type: 'text',
        md:
          '**Batteries.** A 12 V car battery cannot drive a dangerous current through dry skin, but it can push several hundred amperes through a short circuit. A ring, a watch strap or a wrench across its terminals turns red hot in seconds and causes deep burns. Lithium-ion cells shorted, crushed or overcharged can vent burning electrolyte. Remove rings and watches, insulate tools, and put a fuse close to the battery in any lead that leaves it. More in [batteries and sources](#lesson-batteries-and-sources).',
      },
      { type: 'text', md: '## Electrostatic discharge: protecting the parts' },
      {
        type: 'text',
        md:
          'Walking across a carpet or sliding off a chair charges you to several kilovolts. You feel the spark only above about 3 kV, so you can carry a charge without knowing it. When you touch a pin, that charge rushes through the part in a few nanoseconds. ' +
          'The insulating gate oxide of a [MOSFET](#lesson-mosfet) is only nanometers thick and can be punctured by a few tens of volts. **[[Electrostatic discharge]]** (ESD) may kill a part outright or, worse, weaken it so that it fails weeks later.',
      },
      {
        type: 'steps',
        title: 'Handling static-sensitive parts',
        items: [
          { title: 'Ground yourself', md: 'Wear a **wrist strap** connected to the bench’s ground point. It has a resistor of about 1 MΩ in its cord, so charge drains away slowly while a fault current from anything you touch stays tiny.' },
          { title: 'Work on a dissipative mat', md: 'A static-dissipative bench mat, connected to the same ground point, drains charge from tools, boards and parts laid on it.' },
          { title: 'Keep parts in their packaging until needed', md: 'Metallized **shielding bags** (silver-gray) keep fields out; pink **antistatic** bags only avoid making charge. Chips ship in conductive foam or tubes that hold all their pins at the same potential.' },
          { title: 'Handle boards by their edges', md: 'Avoid touching pins and traces. Do not slide boards across clothing or plastic.' },
          { title: 'Mind CMOS inputs', md: 'Never leave unused CMOS inputs floating; tie them high or low. Do not insert or remove chips with the power on, or apply signals to a chip whose supply is off.' },
        ],
      },
      { type: 'figure', svg: esdSvg(), caption: 'A static-safe bench. The wrist strap and the mat go to the same ground point, so you, the mat and everything on it stay at one potential; the resistor in the strap’s cord lets charge drain away while keeping any fault current through you tiny.' },
      { type: 'text', md: '## The safe bench' },
      {
        type: 'steps',
        title: 'Habits that keep you safe',
        items: [
          { title: 'Switch off before you change wiring', md: 'Make changes with the power off, then switch on and observe. Set a bench supply’s [current limit](#lesson-bench-instruments) low, so a mistake makes a reading, not a fire.' },
          { title: 'Know where the off switch is', md: 'Have a single switch that kills the whole bench, within reach: a power strip with a switch does it. Plug the bench into a grounded, GFCI-protected outlet.' },
          { title: 'Unplug line-powered equipment before you open it', md: 'Pull the plug: a switch may break only one wire. Then discharge the large capacitors and measure. Probing inside equipment while it is plugged in is work for people trained to do it, with an isolation transformer on the bench.' },
          { title: 'Test before you touch', md: 'Check your meter on a known source, measure the circuit, then check the meter again: a dead meter reads exactly like a dead circuit.' },
          { title: 'Keep one hand away', md: 'When you must probe a circuit that could hold a dangerous voltage, keep the other hand in your pocket, so no path crosses your chest. This is the *one-hand rule*.' },
          { title: 'Dress for it', md: 'No rings, watches or dangling sleeves near circuits; safety glasses when soldering or cutting leads, which fly.' },
          { title: 'Respect the meter’s ratings', md: 'Use leads and a meter rated for the [measurement category](#lesson-multimeters), and never measure voltage with the leads in the current jacks.' },
          { title: 'Know when to call an electrician', md: 'A breaker or GFCI that keeps tripping, a warm or scorched outlet, a tingle from an appliance, or anything inside a wall, an outlet box or the service panel is not a bench project. Unplug what you can and call a licensed electrician.' },
        ],
      },
      {
        type: 'keypoints',
        items: [
          'Current through the body does the harm; your body is a resistor in the circuit, so $I = V/R$.',
          'Roughly: 0.5 mA is felt, 5–20 mA can stop you letting go, and about 50 mA for a second can cause ventricular fibrillation. Path, time and wet skin make it worse. A 120 V outlet can drive far more than that through you.',
          'A US home has a split-phase service: two hot legs, each 120 V from the neutral and 240 V from each other. The neutral is grounded at the transformer and the panel, so a hot wire is at 120 V to everything grounded. The neutral carries load current; the ground wire carries current only in a fault.',
          'Breakers and fuses protect wiring (15 A on 14 AWG, 20 A on 12 AWG); grounding, GFCIs and double insulation protect people. A GFCI trips when $I_{hot}$ and $I_N$ differ by about 5 mA and cannot see a current through a person from hot to neutral.',
          'An isolation transformer removes the path through ground but not the danger across its two output wires. Never float a scope: use a differential probe.',
          'Earth, chassis and signal ground are different things with different symbols. Ground loops cause hum; never cure them by cutting a safety ground.',
          'Capacitors keep their charge after switch-off: $E = \\tfrac12 CV^2$, discharge with a resistor and measure. Batteries can deliver hundreds of amps into a short.',
          'Static charge on you can destroy chips: wrist strap, dissipative mat, shielding bags, and handle boards by the edges.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A person’s hand-to-hand resistance is 1.5 kΩ. What current flows if their hands touch two conductors 120 V AC apart?',
        answer: 0.08,
        unit: 'A',
        tolerance: 0.02,
        calc: '120/1500',
        explain: '$I = V/R$ = 120 V / 1500 Ω = 0.08 A = 80 mA, across the chest: well into the range where fibrillation is possible. Ordinary outlet voltage is enough to kill.',
      },
      {
        type: 'mcq',
        q: 'Which device protects a person who touches a hot conductor while standing on a grounded floor?',
        choices: ['A ground-fault circuit interrupter (GFCI)', 'The 15 A circuit breaker in the panel', 'A fuse inside the appliance', 'The appliance’s on/off switch'],
        answer: 0,
        explain: 'The current through the person returns through ground, not the neutral, so the GFCI sees a difference between hot and neutral and trips within a few hundredths of a second. A breaker or fuse needs amperes to act and protects only the wiring.',
      },
      {
        type: 'tf',
        q: 'A GFCI protects you if you touch the hot and the neutral conductors at the same time.',
        answer: false,
        explain: 'Current that flows from hot to neutral through you goes out and comes back through the GFCI’s core like any load, so there is no difference for it to detect.',
      },
      {
        type: 'numeric',
        q: 'How much energy is stored in a 1000 µF capacitor charged to 400 V?',
        answer: 80,
        unit: 'J',
        tolerance: 0.02,
        calc: '0.5*1000e-6*400^2',
        explain: '$E = \\tfrac12 CV^2$ = 0.5 × 0.001 F × 160,000 V² = 80 J: easily enough to injure.',
      },
      {
        type: 'mcq',
        q: 'Why must you never defeat the ground connection of a line-powered oscilloscope to “float” it?',
        choices: [
          'Its metal case and every BNC shell would then sit at the voltage of whatever the ground clip touches',
          'The scope would lose its calibration',
          'The trigger would no longer work',
          'It would make the probe’s ×10 attenuation wrong',
        ],
        answer: 0,
        explain: 'The ground clips are joined to the case and to the ground pin of the plug. Floated, the case becomes hot whenever the clip is on a point that is not at earth-ground potential. Use a differential probe or an isolated instrument instead.',
      },
      {
        type: 'multi',
        q: 'Which of these reduce the risk of damaging chips by electrostatic discharge? (Choose all that apply.)',
        choices: [
          'A wrist strap connected through about 1 MΩ to the bench ground point',
          'Keeping parts in shielding bags or conductive foam until they are installed',
          'Holding boards by their edges',
          'Wearing a nylon sweater while working',
          'Storing chips loose in a plastic tray',
        ],
        answer: [0, 1, 2],
        explain: 'Grounding yourself, conductive or shielding packaging and not touching pins all help. Nylon and loose plastic generate charge.',
      },
      {
        type: 'match',
        q: 'Match each kind of ground to what it means.',
        pairs: [
          ['Earth ground', 'A connection to the soil, usually reached through the power cord’s ground wire'],
          ['Chassis ground', 'The metal frame or case of the equipment'],
          ['Signal ground', 'The 0 V reference a circuit’s voltages are measured from'],
          ['Equipment ground', 'The safety conductor that bonds exposed metal parts'],
        ],
        explain: 'They may all be joined somewhere, but each has its own job and its own symbol.',
      },
      {
        type: 'order',
        q: 'Put these steps for making a line-powered unit safe to work inside in order.',
        items: ['Switch it off and unplug it', 'Discharge the large capacitors through a suitable resistor', 'Measure across them to prove they are discharged', 'Start work'],
        explain: 'Unplug first so nothing recharges them, discharge, and then prove it with a meter you trust before touching anything.',
      },
      { type: 'gen', exercise: 'shock-current' },
      { type: 'gen', exercise: 'bleeder-discharge' },
      {
        type: 'numeric',
        q: 'A 1500 W space heater is plugged into a 120 V outlet. What current does it draw?',
        answer: 12.5,
        unit: 'A',
        tolerance: 0.02,
        calc: '1500/120',
        explain: '$I = P/V$ = 1500 W / 120 V = 12.5 A. That is most of a 15 A branch circuit, so little else can share it, and it is too much for a thin extension cord.',
      },
      {
        type: 'mcq',
        q: 'On a standard US 120 V grounded outlet with the ground hole at the bottom, which opening is hot?',
        choices: ['The shorter slot, on the right', 'The longer slot, on the left', 'The round hole', 'Both slots: each is 60 V to ground'],
        answer: 0,
        explain: 'The shorter slot is hot (black wire, brass screw), the longer slot is neutral (white wire, silver screw) and the round hole is ground (green or bare wire). The hot slot is at 120 V to ground; the neutral is close to 0 V.',
      },
      {
        type: 'mcq',
        q: 'In a US home with a split-phase service, what is the voltage between the two hot legs?',
        choices: ['240 V', '120 V', '170 V', '0 V'],
        answer: 0,
        explain: 'Each hot leg is 120 V from the center-tapped neutral, and the two are on opposite ends of the transformer winding, so 240 V lies between them. Ranges, dryers and water heaters use it. About 170 V is the peak of the 120 V line.',
      },
      {
        type: 'tf',
        q: 'A shock from a 120 V outlet is painful but cannot kill, because the voltage is too low.',
        answer: false,
        explain: 'At 120 V the skin’s resistance breaks down and the body is only one to two kilohms from hand to hand, so 60–100 mA can flow: enough to cause ventricular fibrillation within a second. 120 V kills people every year.',
      },
    ],
  });
})();
