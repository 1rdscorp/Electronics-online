/* Magnetism & Electromagnetism — lesson: Relays, motors and generators */
(function () {
  'use strict';
  const K = EL.magKit;
  const fig = K.fig;

  /** The motor effect: field lines of the uniform field plus the conductor's own circular field, traced from the sum. */
  function forceSvg() {
    const b = fig(700, 290, 'A conductor carrying current out of the page between a north and a south pole: its own field weakens the main field above it and strengthens it below, so the lines crowd underneath and the conductor is pushed upward');
    const C = b.C;
    const cx = 200, cy = 150, k = 24;
    b.pole(30, 46, 46, 196, 'N', { sz: 18 });
    b.pole(324, 46, 46, 196, 'S', { sz: 18 });
    // screen coordinates (y down): main field to the right, the wire's field counterclockwise around it
    const field = (x, y) => {
      const dx = x - cx, dy = y - cy;
      const r2 = dx * dx + dy * dy;
      return [1 + (k * dy) / r2, (-k * dx) / r2];
    };
    for (let i = 0; i < 10; i++) {
      const pts = K.traceLine(field, 78, 59 + i * 19.2, { step: 3, maxSteps: 300, stop: (x) => x >= 322 });
      b.fline(pts, { at: [0.86], w: 1.8, s: 8 });
    }
    b.out(cx, cy, 13);
    b.arrow(cx, cy - 20, cx, cy - 86, { c: C.warn, w: 3.6, head: 13 });
    b.text(cx + 12, cy - 62, 'F', { a: 'l', sz: 17, b: 2, c: C.warn, halo: true });
    b.text(cx, 32, 'weaker field above', { sz: 12.5, c: C.muted });
    b.text(cx, 262, 'stronger field below', { sz: 12.5, c: C.muted });
    b.text(cx, 280, 'current out of the page', { sz: 12.5, c: C.analog, b: 1 });
    const tx = 540;
    b.text(tx, 74, 'Left hand (motors)', { sz: 14, b: 2 });
    b.text(tx, 104, 'first finger: field', { sz: 13.5, b: 1, c: C.field });
    b.text(tx, 128, 'second finger: current', { sz: 13.5, b: 1, c: C.analog });
    b.text(tx, 152, 'thumb: force (motion)', { sz: 13.5, b: 1, c: C.warn });
    b.text(tx, 196, 'F = B · I · l', { sz: 17, b: 2 });
    b.text(tx, 220, '(current at right angles', { sz: 12.5, c: C.muted });
    b.text(tx, 237, 'to the field)', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Transistor relay driver with a flyback diode: coil energized, and the moment after switch-off. */
  function driverSvg() {
    const b = fig(720, 330, 'A 12 volt, 400 ohm relay coil switched by an NPN transistor with a flyback diode across the coil. With the transistor on, 30 milliamperes flow through the coil and transistor and the diode is reverse-biased. Just after the transistor switches off, the coil current circulates through the diode and dies away, holding the collector one diode drop above the supply');
    const C = b.C;
    const draw = (px, title, on, notes) => {
      b.panel(px, 10, 345, 310, title);
      const xc = px + 196, xd = px + 132, yr = 62, yn = 156;
      b.line(px + 96, yr, px + 250, yr);
      b.text(px + 96, yr - 9, '+12 V', { a: 'l', sz: 13, b: 1, c: C.pos });
      b.coil(xc, yr, xc, yn, { n: 4, r: 8 });
      b.wire([[xc, yn], [xd, yn]]);
      b.diode(xd, yn, xd, yr);
      b.dot(xd, yr);
      b.dot(xc, yr);
      b.dot(xc, yn);
      b.text(xd - 16, 104, 'D1', { a: 'r', sz: 13, b: 1 });
      b.text(xc + 18, 88, 'relay coil', { a: 'l', sz: 12.5, b: 1, c: C.copper });
      b.text(xc + 18, 105, '400 Ω', { a: 'l', sz: 12.5, c: C.muted });
      const q = b.npn(xc - 9.9, 206);
      b.line(xc, yn, q.c[0], q.c[1]);
      b.gnd(q.e[0], q.e[1]);
      b.text(xc + 22, 211, 'Q1', { a: 'l', sz: 13, b: 1 });
      b.res(px + 64, 206, q.b[0], 206, { len: 40 });
      b.term(px + 64, 206);
      b.text((px + 64 + q.b[0]) / 2, 191, '1 kΩ', { sz: 12.5, c: C.muted });
      b.text(px + 60, 228, on ? 'logic HIGH' : 'logic LOW', { sz: 12.5, b: 1, c: on ? C.good : C.muted });
      b.text(px + 60, 245, on ? '5 V' : '0 V', { sz: 12.5, b: 1, c: on ? C.good : C.muted });
      // contacts, moved by the coil
      const kx = px + 276, ky = 206;
      b.path('M' + (xc + 12) + ',124 H' + (kx + 22) + ' V' + (ky - (on ? 14 : -3)), { c: C.muted, w: 1.4, dash: '5 4' });
      b.line(kx, ky, kx + 44, ky + (on ? -19 : 19), { c: C.accent, w: 2.6 });
      b.term(kx, ky, { c: C.accent });
      b.term(kx + 46, ky - 20, { c: C.accent });
      b.term(kx + 46, ky + 20, { c: C.accent });
      b.text(kx - 2, ky + 24, 'COM', { sz: 12, b: 1, c: C.accent });
      b.text(kx + 46, ky - 31, 'NO', { sz: 12, b: 1, c: C.accent });
      b.text(kx + 46, ky + 41, 'NC', { sz: 12, b: 1, c: C.accent });
      if (on) {
        b.flow(xc, yr + 9, 0, 1);
        b.flow(xc, yn + 10, 0, 1);
        b.flow(q.e[0], q.e[1] - 6, 0, 1);
        b.text(xc + 14, yn + 14, '30 mA', { a: 'l', sz: 13, b: 1, c: C.analog, halo: true });
        b.text(xd - 16, 121, 'no current', { a: 'r', sz: 12, c: C.muted });
      } else {
        b.loop((xc + xd) / 2, (yr + yn) / 2, 17, { c: C.analog, from: -150, sweep: 290, w: 2.2 });
        b.flow(xc, yn - 9, 0, 1);
        b.flow(xd, yr + 12, 0, -1);
        b.text(xd - 16, 121, 'coil current', { a: 'r', sz: 12, b: 1, c: C.analog });
        b.text(xd - 16, 137, 'dying away', { a: 'r', sz: 12, b: 1, c: C.analog });
        b.text(xc + 14, yn + 14, 'about 12.7 V', { a: 'l', sz: 12.5, b: 1, c: C.good, halo: true });
        b.text(xc + 22, 228, '(off)', { a: 'l', sz: 12.5, c: C.muted });
      }
      b.text(px + 172, 286, notes[0], { sz: 12.5, c: C.muted });
      b.text(px + 172, 304, notes[1], { sz: 12.5, c: C.muted });
    };
    draw(10, 'Transistor on: coil energized', true, ['coil current flows through Q1 to ground;', 'D1 is reverse-biased and does nothing']);
    draw(365, 'Transistor just switched off', false, ['the coil keeps its current going around D1,', 'so the collector rises only one diode drop']);
    return b.svg();
  }

  /** The motor of the back-emf example as a circuit: supply, armature resistance and the back-emf it generates. */
  function motorCircuitSvg() {
    const b = fig(600, 236, 'A DC motor as a circuit: a 12 volt supply drives current through the 1.5 ohm armature resistance against the back-emf generated by the turning rotor, 10.5 volts at full speed and zero at standstill');
    const C = b.C;
    b.box(150, 38, 426, 168, { c: C.muted, dash: '6 5', w: 1.4 });
    b.text(166, 196, 'the motor', { a: 'l', sz: 12.5, c: C.muted, b: 1 });
    b.wire([[76, 100], [76, 78], [200, 78]]);
    b.res(200, 78, 290, 78);
    b.wire([[290, 78], [360, 78], [360, 100]]);
    b.bat(360, 100, 360, 150, { plusSide: -1 });
    b.wire([[360, 150], [360, 176], [76, 176], [76, 150]]);
    b.bat(76, 100, 76, 150, { plusSide: 1 });
    b.text(52, 122, 'V =', { a: 'r', sz: 13, b: 1 });
    b.text(52, 140, '12 V', { a: 'r', sz: 13, b: 1 });
    b.text(245, 60, 'R_a = 1.5 Ω', { sz: 13, b: 1 });
    b.flow(124, 78, 1, 0);
    b.text(124, 100, 'I = ?', { sz: 13, b: 1, c: C.analog });
    b.text(384, 108, 'back-emf E_b', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(384, 130, 'running: 10.5 V', { a: 'l', sz: 12.5 });
    b.text(384, 148, 'at standstill: 0 V', { a: 'l', sz: 12.5 });
    b.text(384, 170, 'it opposes the supply', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Back-emf against armature current for the example's motor: E_b = V − I·R_a. */
  function motorLineSvg() {
    const V = 12, Ra = 1.5;
    const Eb = (I) => V - I * Ra;
    const b = fig(600, 300, 'Back-emf against armature current for the 12 volt motor with 1.5 ohms of armature resistance: a straight line from 12 volts at no current to zero at 8 amperes, the starting current; at full speed, with 10.5 volts of back-emf, the current is 1 ampere');
    const C = b.C;
    const g = { x: 76, y: 38, w: 480, h: 196, x0: 0, x1: 9, y0: 0, y1: 14 };
    const P = b.plot(g);
    P.xticks([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    P.yticks([0, 2, 4, 6, 8, 10, 12, 14]);
    P.axes();
    b.text(g.x, 24, 'back-emf E_b (V): in step with the speed', { a: 'l', b: 1, sz: 13 });
    b.text(g.x + g.w / 2, 280, 'armature current I (A): in step with the torque', { b: 1, sz: 13 });
    P.curve(Eb, 0, V / Ra, { n: 2, w: 2.6 });
    b.wire([[P.X(0), P.Y(10.5)], [P.X(1), P.Y(10.5)], [P.X(1), P.Y(0)]], { c: C.analog, w: 1.6, dash: '5 4' });
    b.circle(P.X(1), P.Y(10.5), 5, { fill: C.analog, c: 'none', w: 0 });
    b.text(P.X(1) + 12, P.Y(10.5) + 1, 'running: E_b = 10.5 V, I = (12 − 10.5) / 1.5 = 1 A', { a: 'l', sz: 12.5, b: 1, c: C.analog, halo: true });
    b.circle(P.X(8), P.Y(0), 5, { fill: C.bad, c: 'none', w: 0 });
    b.text(P.X(8.95), P.Y(5.6), 'starting or stalled:', { a: 'r', sz: 12.5, b: 1, c: C.bad, halo: true });
    b.text(P.X(8.95), P.Y(5.6) + 17, 'E_b = 0, I = 12 / 1.5 = 8 A', { a: 'r', sz: 12.5, b: 1, c: C.bad, halo: true });
    b.leader(P.X(8), P.Y(0) - 7, P.X(8), P.Y(5.6) + 23);
    b.arrow(P.X(5.2), P.Y(Eb(5.2)) - 20, P.X(2.8), P.Y(Eb(2.8)) - 20, { c: C.muted, w: 1.8, head: 8 });
    b.text(P.X(4) + 14, P.Y(Eb(4)) - 34, 'speeding up', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** One loop with slip rings, with a commutator, and several loops with a commutator: the output waveforms. */
  function outputsSvg() {
    const b = fig(700, 226, 'Generator outputs over two revolutions: slip rings give a sine wave that alternates; a commutator with one coil gives pulses that are all one way; a commutator with four coils gives nearly steady DC');
    const C = b.C;
    const draw = (px, title, fn, note, ghost) => {
      b.panel(px, 10, 220, 206, title);
      const g = { x: px + 30, y: 54, w: 170, h: 100, x0: 0, x1: 720, y0: -1.25, y1: 1.25 };
      const P = b.plot(g);
      P.xticks([0, 360, 720], (v) => v + '°', { zero: true });
      b.line(g.x, P.Y(0), g.x + g.w, P.Y(0), { c: C.ink, w: 1.6 });
      b.line(g.x, g.y, g.x, g.y + g.h, { c: C.ink, w: 1.6 });
      if (ghost) for (let k = 0; k < 4; k++) P.curve((x) => Math.abs(Math.sin((x * Math.PI) / 180 + (k * Math.PI) / 4)), 0, 720, { n: 240, w: 1.2, c: C.line });
      P.curve(fn, 0, 720, { n: 360, w: 2.6 });
      b.text(px + 110, 200, note, { sz: 12.5, c: C.muted });
    };
    const rad = (x) => (x * Math.PI) / 180;
    draw(10, 'Slip rings', (x) => Math.sin(rad(x)), 'reverses every half-turn: AC');
    draw(240, 'Commutator, one coil', (x) => Math.abs(Math.sin(rad(x))), 'one way, but pulsating');
    draw(470, 'Commutator, four coils', (x) => Math.max.apply(null, [0, 1, 2, 3].map((k) => Math.abs(Math.sin(rad(x) + (k * Math.PI) / 4)))), 'the peaks overlap: smooth DC', true);
    return b.svg();
  }

  /** A simplified four-coil stepper: one coil after another pulls the rotor a quarter-turn. */
  function stepperSvg() {
    const b = fig(700, 250, 'A simplified stepper motor with four stator coils and a magnet rotor, shown for four pulses in a row: each pulse energizes the next coil and the north end of the rotor swings a quarter turn to face it');
    const C = b.C;
    const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (let i = 0; i < 4; i++) {
      const cx = 96 + i * 169, cy = 112;
      b.circle(cx, cy, 68, { c: C.metal, w: 8, op: 0.55 });
      dirs.forEach(([dx, dy], kk) => {
        const on = kk === i;
        const w = dx ? 22 : 28, h = dx ? 28 : 22;
        b.rect(cx + dx * 50 - w / 2, cy + dy * 50 - h / 2, w, h, { fill: on ? C.accent : C.panel, c: on ? C.accent : C.ink, w: 1.6, r: 3 });
        b.text(cx + dx * 50, cy + dy * 50 + 4.5, String(kk + 1), { sz: 12.5, b: 2, c: on ? C.page : C.muted });
      });
      b.magnet(cx - 27, cy - 9, 54, 18, { rot: [-90, 0, 90, 180][i], sz: 12.5 });
      b.circle(cx, cy, 2.5, { fill: C.page, c: 'none', w: 0 });
      b.text(cx, 204, 'pulse ' + (i + 1) + ': coil ' + (i + 1) + ' on', { sz: 12.5, b: 1, c: C.accent });
      if (i < 3) b.arrow(cx + 76, cy, cx + 93, cy, { c: C.muted, w: 1.8, head: 7 });
    }
    b.text(350, 236, 'the energized coil attracts the rotor’s north end: one pulse, one step (here a quarter-turn)', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Cross-section of a moving-coil loudspeaker. */
  function speakerSvg() {
    const b = fig(660, 320, 'Cross-section of a moving-coil loudspeaker: a ring magnet between an iron back plate and top plate sends flux across a narrow ring-shaped gap around the center pole; the voice coil sits in the gap on a former fixed to the cone, and the force on its current pushes the cone in and out');
    const C = b.C;
    const iron = { fill: C.metal, fop: 0.5, c: C.ink, w: 1.4 };
    const mir = (y) => 320 - y;
    b.rect(70, 66, 22, 188, iron); // back plate
    b.rect(92, 144, 122, 32, iron); // center pole
    [66, 202].forEach((y) => b.magnet(92, y, 68, 52, { sz: 15 }));
    [66, 190].forEach((y) => b.rect(160, y, 54, 64, iron)); // top plate
    // flux: out of the magnet's north face, through the top plate, across the gap, back along the pole
    [1, -1].forEach((sgn) => {
      const Y = (y) => (sgn > 0 ? y : mir(y));
      b.fline([[104, Y(77)], [202, Y(77)], [202, Y(149)], [81, Y(149)], [81, Y(77)], [104, Y(77)]], { w: 1.6, dash: '5 4', at: [0.13, 0.36, 0.6, 0.86], s: 8 });
    });
    // voice coil in the gap, on its former
    [168, 179, 190].forEach((x) => {
      b.out(x, 137, 4.6);
      b.into(x, 183, 4.6);
    });
    b.line(162, 137, 262, 137, { c: C.copper, w: 2 });
    b.line(162, 183, 262, 183, { c: C.copper, w: 2 });
    [168, 179, 190].forEach((x) => {
      b.out(x, 137, 4.6);
      b.into(x, 183, 4.6);
    });
    // cone, dust cap, surround, spider and frame
    b.line(262, 137, 470, 46, { w: 2.6 });
    b.line(262, 183, 470, 274, { w: 2.6 });
    b.path('M262,137 Q292,160 262,183', { w: 2 });
    b.path('M470,46 q11,-13 22,0', { c: C.ink, w: 2.2 });
    b.path('M470,274 q11,13 22,0', { c: C.ink, w: 2.2 });
    [1, -1].forEach((sgn) => {
      const Y = (y) => (sgn > 0 ? y : mir(y));
      b.line(214, Y(70), 492, Y(46), { c: C.muted, w: 2 });
      b.path('M248,' + Y(137) + ' q-7,' + -9 * sgn + ' 0,' + -18 * sgn + ' q7,' + -9 * sgn + ' 0,' + -18 * sgn + ' q-7,' + -9 * sgn + ' 0,' + -18 * sgn + ' q7,' + -8 * sgn + ' 0,' + -15 * sgn, { c: C.muted, w: 1.8 });
    });
    b.arrow(306, 160, 372, 160, { c: C.warn, w: 3.4, head: 12 });
    b.text(382, 157, 'force F = B · I · l', { a: 'l', sz: 13, b: 1, c: C.warn });
    b.text(382, 175, 'moves the cone in and out', { a: 'l', sz: 12.5, c: C.warn });
    // labels
    b.text(126, 36, 'ring magnet', { sz: 12.5, b: 1 });
    b.leader(126, 42, 126, 64);
    b.text(204, 36, 'top plate', { sz: 12.5, b: 1 });
    b.leader(200, 42, 190, 64);
    b.text(81, 284, 'back plate', { sz: 12.5, b: 1 });
    b.leader(81, 272, 81, 256);
    b.text(150, 164.5, 'center pole', { sz: 12, b: 1 });
    b.text(126, 135, 'flux', { sz: 12, b: 1, c: C.field });
    b.text(232, 300, 'voice coil in the gap, on its former', { sz: 12.5, b: 1, c: C.analog });
    b.leader(228, 288, 226, 186);
    b.text(258, 104, 'spider', { a: 'l', sz: 12, c: C.muted });
    b.text(336, 42, 'frame', { sz: 12, c: C.muted });
    b.text(420, 118, 'cone', { sz: 13, b: 1 });
    b.text(500, 34, 'flexible surround', { a: 'l', sz: 12, c: C.muted });
    return b.svg();
  }

  /** An H-bridge driving a motor forward and in reverse. */
  function hbridgeSvg() {
    const b = fig(700, 296, 'An H-bridge: four switches around a motor. With the top-left and bottom-right switches closed the current flows through the motor from left to right; with the top-right and bottom-left switches closed it flows from right to left and the motor runs backward');
    const C = b.C;
    const draw = (px, title, fwd, note) => {
      b.panel(px, 10, 335, 276, title);
      const xl = px + 96, xr = px + 240, yt = 62, yb = 232, ym = 147;
      b.line(xl, yt, xr, yt);
      b.line(xl, yb, xr, yb);
      b.text(xl - 10, yt + 4, '+12 V', { a: 'r', sz: 13, b: 1, c: C.pos });
      b.gnd((xl + xr) / 2, yb);
      const sw = (x, y1, y2, name, closed, left) => {
        b.sw(x, y1, x, y2, { open: !closed, c: closed ? C.accent : C.ink, side: left ? 1 : -1 });
        b.text(x + (left ? -14 : 14), (y1 + y2) / 2 + 2, name, { a: left ? 'r' : 'l', sz: 13, b: 1, c: closed ? C.accent : C.ink });
        b.text(x + (left ? -14 : 14), (y1 + y2) / 2 + 19, closed ? 'closed' : 'open', { a: left ? 'r' : 'l', sz: 12, c: closed ? C.accent : C.muted });
      };
      sw(xl, yt, ym, 'S1', fwd, true);
      sw(xl, ym, yb, 'S3', !fwd, true);
      sw(xr, yt, ym, 'S2', !fwd, false);
      sw(xr, ym, yb, 'S4', fwd, false);
      const mx = (xl + xr) / 2;
      b.line(xl, ym, mx - 20, ym);
      b.line(mx + 20, ym, xr, ym);
      b.dot(xl, ym);
      b.dot(xr, ym);
      b.circle(mx, ym, 20, { fill: C.bg, c: C.ink, w: 2 });
      b.text(mx, ym + 5, 'M', { sz: 15, b: 2 });
      const d = fwd ? 1 : -1;
      b.flow(mx - 44, ym, d, 0);
      b.flow(mx + 44, ym, d, 0);
      b.flow(fwd ? xl : xr, yt + 12, 0, 1);
      b.flow(fwd ? xr : xl, yb - 12, 0, 1);
      b.text(mx - 32, ym + 22, fwd ? '+' : '−', { sz: 15, b: 2, c: fwd ? C.pos : C.neg });
      b.text(mx + 32, ym + 22, fwd ? '−' : '+', { sz: 15, b: 2, c: fwd ? C.neg : C.pos });
      b.loop(mx, ym, 30, { c: C.accent, from: fwd ? -150 : -30, sweep: 120, ccw: !fwd, w: 2.2 });
      b.text(px + 167, 270, note, { sz: 12.5, c: C.muted });
    };
    draw(10, 'Forward: S1 and S4 closed', true, 'current through the motor from left to right');
    draw(355, 'Reverse: S2 and S3 closed', false, 'current from right to left: the motor turns the other way');
    return b.svg();
  }

  EL.lesson({
    id: 'relays-and-motors',
    subcategory: 'magnetism',
    title: 'Relays, motors and generators',
    summary: 'Putting magnetism to work: the force on a current in a field, relays and their ratings, flyback diodes, solenoid actuators, the DC motor with its commutator and back-emf, DC generators and alternators, steppers and loudspeakers.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Calculate the force on a current-carrying conductor in a magnetic field and find its direction',
      'Describe how a relay works and read its coil, pull-in, drop-out and contact ratings',
      'Explain why a relay coil needs a flyback diode, and drive one from a transistor',
      'Explain how a DC motor produces torque, what the commutator does and how back-emf limits the current',
      'Compare DC generators and alternators, and outline how stepper motors and loudspeakers work',
    ],
    references: [
      { book: 'grob', where: 'Chapter 14, Electromagnetism (sections 14-7, Motor Action, and 14-10, Relays); Chapter 15, section 15-15 (Motors and Generators)' },
      { book: 'floyd', where: 'Chapter 7, Magnetism and Electromagnetism (sections 7-3, Electromagnetic Devices; 7-6, DC Generators; 7-7, DC Motors)' },
      { book: 'scherz', where: 'Chapter 3, Basic Electronic Circuit Components (3.4 Relays: 3.4.1 Specific Kinds of Relays, 3.4.2 A Few Notes about Relays, 3.4.3 Some Simple Relay Circuits); Chapter 15, Motors (15.1 DC Continuous Motors, 15.2 Speed Control of DC Motors, 15.3 Directional Control of DC Motors, 15.4 RC Servos, 15.5 Stepper Motors)' },
    ],
    tags: ['relay', 'motor', 'dc motor', 'commutator', 'back emf', 'generator', 'alternator', 'solenoid', 'stepper', 'loudspeaker', 'flyback diode'],
    blocks: [
      {
        type: 'text',
        md:
          'Put a wire carrying a current between the poles of a magnet and it jumps sideways. The wire’s own circular field adds to the magnet’s field on one side and subtracts from it on the other; the field lines, crowded on one side and thinned on the other, behave like stretched rubber bands and push the wire toward the weak side. This **motor effect** is the reverse of the generator effect: there, motion made a current; here, a current makes motion.',
      },
      { type: 'figure', svg: forceSvg(), caption: 'The motor effect. With current out of the page and the field running from N to S, the conductor is pushed upward. Fleming’s left-hand rule gives the same answer: first finger along the field, second finger along the current, and the thumb points the way the conductor moves.' },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Left hand for motors, right hand for generators',
        md: 'Both of Fleming’s rules use the same three fingers for field, current and motion, and both are for conventional current. Use the **left** hand when a current causes the motion (a motor), and the **right** hand when the motion causes the current (a generator, in [Electromagnetic induction](#lesson-electromagnetic-induction)). Mixing them up reverses the answer.',
      },
      {
        type: 'formula',
        tex: 'F = B \\cdot I \\cdot l \\,(\\sin\\theta)',
        caption: 'Force on a straight conductor in a uniform field',
        where: [
          ['F', 'force on the conductor (N)'],
          ['B', 'flux density (T)'],
          ['I', 'current (A)'],
          ['l', 'length of conductor in the field (m)'],
          ['\\theta', 'angle between the conductor and the field: maximum force at 90°, none when the current runs along the field'],
        ],
      },
      {
        type: 'example',
        title: 'Force on a conductor',
        problem: 'A 15 cm length of wire carrying 4 A lies at right angles to a field of 0.5 T. What force acts on it?',
        steps: ['$F = B I l = 0.5 \\times 4 \\times 0.15 = 0.3$ N.', 'Reverse either the current or the field and the force reverses; reverse both and it stays the same.'],
        answer: '0.3 N',
      },
      { type: 'text', md: '## Relays' },
      {
        type: 'text',
        md:
          'A [[relay]] is a switch worked by an electromagnet. A small current in its coil magnetizes an iron core, which pulls a hinged iron [[armature]] toward it against a spring. The armature carries a set of contacts with it, so a few tens of milliamps from a battery or a transistor can switch amps at line voltage — and the two circuits are electrically **isolated** from each other.\n\n' +
          'The contacts are described by what they do when the coil is **not** energized: a **normally open** (NO) contact is open and closes when the relay operates; a **normally closed** (NC) contact opens. A changeover set has a common (COM) contact that moves from NC to NO.',
      },
      {
        type: 'sim',
        id: 'relay-inside',
        caption: 'Raise the coil supply slowly to find the pull-in voltage, then lower it to find the drop-out voltage. Then open S1 with and without the flyback diode and look at the voltage across it.',
      },
      {
        type: 'text',
        md:
          'Notice that the relay pulls in at one voltage but lets go at a much lower one. With the armature away from the core there is a large air gap and a high reluctance, so it takes plenty of ampere-turns to start it moving. Once it has closed, the gap is almost gone and far less current holds it. The [[pull-in voltage]] is therefore always higher than the [[drop-out voltage]] — a useful hysteresis that stops the relay chattering on a slowly changing supply.',
      },
      {
        type: 'table',
        head: ['Datasheet item', 'Example value', 'Meaning'],
        rows: [
          ['Nominal coil voltage', '12 V DC', 'The voltage the coil is designed to run from continuously'],
          ['Coil resistance', '400 Ω', 'Sets the coil current: $I = V/R = 30$ mA'],
          ['Must-operate (pull-in) voltage', '≤ 8.4 V (70 %)', 'Below this the relay may not operate'],
          ['Must-release (drop-out) voltage', '≥ 1.2 V (10 %)', 'The coil voltage must fall below this to be sure it releases'],
          ['Contact rating', '10 A at 250 V AC; 10 A at 30 V DC', 'The most the contacts may switch; DC ratings are much lower in voltage'],
          ['Contact form', 'SPDT (form C)', 'One changeover set: COM, NO and NC'],
          ['Operate / release time', '10 ms / 5 ms', 'How long the contacts take to move'],
        ],
        caption: 'Reading a relay datasheet (typical small power relay)',
      },
      {
        type: 'example',
        title: 'Coil current and power',
        problem: 'A 24 V relay has a coil resistance of 1.44 kΩ. What current does it draw, and how much power does it dissipate while energized?',
        steps: [
          '$I = V/R = 24 / 1440 = 16.7$ mA.',
          '$P = V \\cdot I = 24 \\times 0.0167 = 0.4$ W.',
          'A logic pin cannot supply 16.7 mA at 24 V, so a transistor does the switching.',
        ],
        answer: '16.7 mA, 0.4 W',
      },
      { type: 'figure', svg: driverSvg(), caption: 'A typical relay driver, on and just after switch-off. The transistor switches the 30 mA coil current; the diode gives that current somewhere to go when the transistor turns off, so the collector never sees more than about 12.7 V.' },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Always fit the flyback diode',
        md: 'When the transistor turns off, the coil’s inductance tries to keep its current flowing. Without a path the voltage at the collector leaps to hundreds of volts — the [[inductive kick]] — and destroys the transistor. A [[flyback diode]] across the coil (cathode to the positive supply) is reverse-biased in normal use, but catches the current at switch-off and lets it die away around the coil. The price is a slightly slower release; where speed matters a Zener diode in series with it releases faster.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Diode, Zener, TVS or snubber?',
        md: 'The plain diode is the cheapest clamp but the slowest release. [Protecting circuits from transients and faults](#lesson-protection-transients) compares it with a diode-plus-Zener, a TVS and an RC snubber on the same coil, works out how much energy each has to swallow, and shows which to use when the coil is driven from AC.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Relays switching line voltage',
        md: 'The coil side may be a harmless 5 V, but the contact side can be at line voltage (120 V). Keep a wide gap between the low-voltage and line-voltage wiring, use a relay rated for the job (a DC load is harder to break than an AC one because the arc never meets a current zero), and never work on the contact wiring while it is plugged in or connected to the power line.',
      },
      {
        type: 'text',
        md:
          '**Solenoid actuators** use the same principle to make straight-line motion: a coil pulls an iron plunger into itself. Door locks, water valves, pinball flippers and the starter solenoid on a car engine all work this way. Like a relay, the pull grows sharply as the plunger closes the air gap.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'A relay normally needs less coil voltage to stay operated than it needed to pull in.',
          answer: true,
          explain: 'Once the armature has closed onto the core the magnetic path has hardly any air gap, so its reluctance is low and fewer ampere-turns hold it. That is why the drop-out voltage is well below the pull-in voltage.',
        },
      },
      { type: 'text', md: '## The DC motor' },
      {
        type: 'text',
        md:
          'Put a rectangular loop between two poles and pass a current around it. The two long sides carry current in opposite directions, so the forces on them point in opposite directions — a turning effect, or **torque**. The loop turns until it is upright, where the forces pull straight along it and the torque has fallen to zero. On its own it would stop there, then rock back.\n\n' +
          'A DC motor keeps going because of the [[commutator]]: a split ring on the shaft, touched by two fixed carbon [[brush|brushes]]. Every half-turn, just as the loop passes upright, the commutator swaps the loop’s connections and reverses the current in it, so the torque keeps acting in the same direction.',
      },
      {
        type: 'sim',
        id: 'dc-motor',
        caption: 'Watch the forces, the turning effect and the commutator. Add load and see the speed fall and the current rise; switch to slip rings to see why the commutator is needed.',
      },
      {
        type: 'text',
        md:
          'A spinning motor is also a generator. Its turning coils cut through the field and generate a voltage — the [[back-emf]] — that opposes the supply. At standstill there is no back-emf, so the only thing limiting the current is the small resistance of the windings: the starting (or stall) current is large. As the motor speeds up, the back-emf rises and the current falls, until the motor settles at the speed where the current supplies just enough torque for the load.',
      },
      {
        type: 'formula',
        tex: 'I = \\frac{V - E_b}{R_a} \\qquad E_b = k\\,\\omega \\qquad T = k\\,I',
        caption: 'The DC motor in three equations',
        where: [
          ['I', 'armature current (A)'],
          ['V', 'supply voltage (V)'],
          ['E_b', 'back-emf (V), proportional to speed'],
          ['R_a', 'armature (winding) resistance (Ω)'],
          ['\\omega', 'speed (rad/s)'],
          ['k', 'motor constant: volts per rad/s, which is also newton-meters per ampere'],
          ['T', 'torque (N·m)'],
        ],
      },
      {
        type: 'example',
        title: 'Back-emf limits the current',
        problem: 'A 12 V motor has an armature resistance of 1.5 Ω. Running at full speed it generates a back-emf of 10.5 V. Find the running current and the current at the moment of starting.',
        figure: { svg: motorCircuitSvg(), caption: 'The motor as a circuit: only the difference between the supply and the back-emf is left to drive current through the armature resistance.' },
        solved: { svg: motorLineSvg(), caption: 'The motor’s whole range on one line. It starts at the right with no back-emf and 8 A, and as it speeds up it climbs the line to the left until the current is just enough for the load, here 1 A.' },
        steps: [
          'Running: $I = (V - E_b)/R_a = (12 - 10.5)/1.5 = 1$ A.',
          'Starting: the motor is not yet turning, so $E_b = 0$ and $I = 12/1.5 = 8$ A.',
          'Eight times the running current — why a stalled motor overheats and why big motors need soft starters.',
        ],
        answer: '1 A running, 8 A at start',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A DC motor is loaded more heavily. What happens?',
          choices: [
            'It slows down, its back-emf falls, and the current rises to give more torque',
            'It speeds up and the current falls',
            'The speed stays the same and the back-emf rises',
            'The current falls because the motor is working harder',
          ],
          answer: 0,
          explain: 'Extra load slows the motor. Less speed means less back-emf, which leaves more of the supply voltage across the armature resistance — so the current, and therefore the torque, rises to match the load.',
        },
      },
      { type: 'text', md: '## Generators and alternators' },
      {
        type: 'compare',
        items: [
          {
            title: 'DC generator (dynamo)',
            md: 'Exactly a DC motor driven backward: the coil turns, and the commutator flips the connections every half-turn so the output never reverses — pulsating DC, smoothed by using many coils. Brushes and commutator wear and spark, so dynamos have largely disappeared.',
          },
          {
            title: 'Alternator',
            md: 'Uses [[slip ring|slip rings]] (or no sliding contacts at all) and delivers AC. Large alternators spin the magnet — an electromagnet fed through slip rings — inside stationary windings, so the heavy output current needs no sliding contacts. A car alternator produces three-phase AC and [rectifies](#lesson-rectifiers) it to DC with built-in diodes.',
          },
        ],
      },
      { type: 'figure', svg: outputsSvg(), caption: 'The same turning coil with three ways of collecting its output, over two revolutions. The commutator turns the negative half-cycles over; more coils, each with its own pair of segments, fill in the gaps.' },
      { type: 'text', md: '## Stepper motors and loudspeakers' },
      {
        type: 'text',
        md:
          'A [[stepper motor]] has no commutator. Its rotor is a toothed magnet, and the controller energizes its stator coils one after another; each pulse pulls the rotor around by one step — commonly 1.8°, 200 steps per turn. Counting pulses gives a known position without any sensor, which is why steppers drive 3D printers, plotters and camera lenses. **Brushless DC motors** (computer fans, drones) are similar: electronics switch the coils in turn, often timed by Hall-effect sensors that detect the rotor’s magnets.\n\n' +
          'A **moving-coil loudspeaker** is a linear motor. A light coil sits in the narrow gap of a permanent magnet; the audio current in the coil makes a force $F = B I l$ that pushes the cone in and out in step with the signal. Run backward, the same construction is a dynamic microphone; [Audio electronics](#lesson-audio-electronics) takes both further.',
      },
      { type: 'figure', svg: stepperSvg(), caption: 'The idea of a stepper, with only four coils. Each pulse switches on the next coil and the rotor snaps around to face it; a real stepper’s toothed rotor and stator make each step 1.8° instead of 90°.' },
      { type: 'figure', svg: speakerSvg(), caption: 'A loudspeaker in cross-section. The magnet’s flux crosses the narrow gap around the center pole, the voice coil sits in that gap, and the force on its current drives the cone.' },
      { type: 'text', md: '## From relay to motor driver' },
      {
        type: 'text',
        md:
          'The relay driver above can start and stop a small DC motor, and the same flyback diode protects the transistor, because the motor’s windings are an inductance too. But one transistor or one relay gives only *on* and *off*, in one direction. Real machines need more:\n\n' +
          '* **Speed.** Switch the motor on and off thousands of times a second and vary the fraction of time it is on ([[pulse-width modulation]]). The winding inductance smooths the current, so the motor runs at a speed set by the average voltage, and the transistor stays cool because it is always fully on or fully off.\n' +
          '* **Direction.** Four switches arranged as an [[H-bridge]] can connect the motor either way around, and can also brake it by shorting its terminals. A double-pole changeover relay does the same job slowly.\n' +
          '* **Position.** A hobby [[RC servo]] holds an angle set by the width of a control pulse; a stepper needs a driver that sequences its coils.\n\n' +
          'Each of these is built up, with simulators, in [Driving motors: H-bridges, PWM, servos and steppers](#lesson-motor-drivers).',
      },
      { type: 'figure', svg: hbridgeSvg(), caption: 'An H-bridge. Closing one diagonal pair of switches sends the current through the motor one way; closing the other pair reverses it. The two switches on the same side must never close together: that would short the supply.' },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A single transistor with a flyback diode drives a 12 V DC motor. Which of these can it *not* do on its own?',
          choices: [
            'Switch the motor on and off',
            'Vary the speed by PWM',
            'Reverse the direction of rotation',
            'Survive the switch-off spike from the windings',
          ],
          answer: 2,
          explain: 'Reversing needs the current to flow the other way through the motor, which takes an H-bridge (four switches) or a changeover relay. One transistor can switch it, and with PWM vary its speed, and the diode takes care of the spike.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'A current across a magnetic field feels a force $F = B I l$; Fleming’s left-hand rule gives its direction.',
          'A relay is a switch worked by an electromagnet; contacts are named for their un-energized state (NO, NC, COM). It isolates the control circuit from the load.',
          'Pull-in voltage is higher than drop-out voltage because the closed armature leaves almost no air gap.',
          'Always put a flyback diode across a DC relay or solenoid coil (cathode to +) to absorb the switch-off spike.',
          'In a DC motor the commutator reverses the loop current every half-turn so the torque always acts one way.',
          'A running motor generates a back-emf proportional to speed: $I = (V - E_b)/R_a$. At start or stall the current is $V/R_a$ — large.',
          'Dynamos use a commutator and give DC; alternators use slip rings and give AC. Steppers move in fixed steps; loudspeakers are linear motors.',
          'One transistor switches a motor on and off (and with PWM sets its speed); reversing needs an H-bridge or a changeover relay.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A conductor 0.2 m long carries 5 A at right angles to a field of 0.3 T. What force acts on it?',
        answer: 0.3,
        unit: 'N',
        calc: '0.3*5*0.2',
        explain: '$F = B I l = 0.3 \\times 5 \\times 0.2 = 0.3$ N.',
      },
      {
        type: 'mcq',
        q: 'In a relay, a “normally closed” (NC) contact is…',
        choices: ['closed when the coil is not energized', 'closed when the coil is energized', 'always closed', 'closed only while the armature is moving'],
        answer: 0,
        explain: '“Normal” means the un-energized state. The NC contact opens when the relay operates; the NO contact closes.',
      },
      {
        type: 'numeric',
        q: 'A 5 V relay coil has a resistance of 70 Ω. What current does it draw?',
        answer: 0.0714,
        unit: 'A',
        tolerance: 0.02,
        calc: '5/70',
        explain: '$I = V/R = 5/70 = 71.4$ mA — far more than most logic outputs can supply directly, so a transistor driver is needed.',
      },
      {
        type: 'mcq',
        q: 'What is the purpose of a diode connected across a relay coil?',
        choices: [
          'To give the coil current a path when it is switched off, preventing a high voltage spike',
          'To make the relay pull in faster',
          'To rectify the AC coil supply',
          'To protect the coil against reverse polarity by conducting in normal operation',
        ],
        answer: 0,
        explain: 'The diode is reverse-biased while the coil is on. At switch-off the collapsing field drives the current around through the diode instead of producing a destructive inductive kick.',
      },
      {
        type: 'tf',
        q: 'A relay’s drop-out voltage is higher than its pull-in voltage.',
        answer: false,
        explain: 'It is the other way around. With the armature closed the magnetic path has little air gap, so the relay holds in at a much lower voltage than it needs to pull in.',
      },
      {
        type: 'mcq',
        q: 'What does the commutator in a DC motor do?',
        choices: [
          'Reverses the current in the armature coil every half-turn so the torque keeps the same direction',
          'Converts the DC supply into a sine wave',
          'Keeps the magnetic field constant',
          'Limits the starting current',
        ],
        answer: 0,
        explain: 'Without it the torque would reverse each half-turn and the loop would just rock to a standstill, as the slip-ring setting in the simulation shows.',
      },
      {
        type: 'numeric',
        q: 'A 24 V motor with an armature resistance of 0.8 Ω draws 2.5 A while running. What is its back-emf?',
        answer: 22,
        unit: 'V',
        calc: '24-2.5*0.8',
        explain: '$E_b = V - I R_a = 24 - 2.5 \\times 0.8 = 22$ V.',
      },
      {
        type: 'order',
        q: 'Put these in order as a DC motor is switched on and speeds up.',
        items: [
          'The rotor is still: no back-emf, so the current is large (V/R)',
          'The large torque accelerates the rotor',
          'As the speed rises the back-emf grows and the current falls',
          'The motor settles where the current gives just the torque the load needs',
        ],
        explain: 'Back-emf is proportional to speed, so it starts at zero and rises until it nearly balances the supply.',
      },
      {
        type: 'match',
        q: 'Match each machine with its key feature.',
        pairs: [
          ['Alternator', 'Slip rings, AC output'],
          ['Dynamo', 'Commutator, pulsating DC output'],
          ['Stepper motor', 'Moves a fixed angle per pulse'],
          ['Loudspeaker', 'Voice coil in a magnet’s gap'],
        ],
        explain: 'All four rest on the same two effects: a current in a field feels a force, and a conductor moving in a field has a voltage induced in it.',
      },
      { type: 'gen', exercise: 'relay-coil-current' },
      { type: 'gen', exercise: 'motor-back-emf' },
      { type: 'gen', exercise: 'conductor-force' },
    ],
  });
})();
