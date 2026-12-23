/* Timing circuits — lesson: Multivibrators and the 555 timer */
(function () {
  'use strict';
  const R = String.raw;
  const K = EL.timingKit;
  const S = K.svg;
  const F = K.fig;
  const C = F.c;
  const lab = F.lab;
  const note = F.note;
  const LN2 = Math.log(2);
  const LN3 = Math.log(3);

  /** The three multivibrators answering the same trigger pulses. */
  function threeSvg() {
    const trig = [1.5, 5.5, 9];
    const tw = 2.5;
    const pulses = [[0, 0]];
    const mono = [[0, 0]];
    trig.forEach((t) => {
      pulses.push([t, 1], [t + 0.3, 0]);
      mono.push([t, 1], [t + tw, 0]);
    });
    const ast = [[0, 1]];
    for (let t = 1.2, v = 0; t < 12; v = 1 - v) {
      ast.push([t, v]);
      t += v ? 1.2 : 1;
    }
    const T = F.timing({
      x: 128, y: 4, w: 380, t0: 0, t1: 12,
      rows: [
        { name: 'trigger', kind: 'd', ev: pulses, color: C.wire, nameColor: C.ink, h: 26, gap: 18 },
        { name: 'bistable', kind: 'd', ev: [[0, 0], [1.5, 1], [5.5, 0], [9, 1]], color: C.digital, h: 26, gap: 22 },
        { name: 'monostable', kind: 'd', ev: mono, color: C.analog, h: 26, gap: 22 },
        { name: 'astable', kind: 'd', ev: ast, color: C.good, h: 26, gap: 22 },
      ],
      guides: trig.map((t) => ({ t, a: 0, b: 3 })),
    });
    let b = T.svg;
    trig.forEach((t) => (b += F.t(T.X(t + tw / 2), T.rows[2].top + 18, 't_{w}', { size: 12.5, color: C.analog, weight: 700 })));
    const notes = [
      null,
      ['two stable states', 'stays where the trigger put it', C.digital],
      ['one stable state (low)', 'comes back after a fixed time', C.analog],
      ['no stable state', 'switches by itself, triggered or not', C.good],
    ];
    notes.forEach((n, i) => {
      if (!n) return;
      b += lab(526, T.rows[i].top + 9, n[0], n[2], 'start') + note(526, T.rows[i].top + 26, n[1], 'start');
    });
    return F.svg(740, T.y1 + 14, 'Timing diagram: the same three trigger pulses applied to a bistable, a monostable and an astable. The bistable changes state at each trigger and stays there; the monostable gives one pulse of the same fixed length per trigger; the astable keeps switching on its own.', b);
  }

  /** One RC charge and discharge with the 555's two thresholds: the three timing cases. */
  function rcSvg() {
    const tA = Math.log(1.5), tB = LN3, tC = LN3 + LN2;
    const P = F.plot({
      x: 92, y: 36, w: 540, h: 190, x0: 0, x1: 3, y0: 0, y1: 1.06,
      yt: [{ v: 0, label: '0 V' }, { v: 1 / 3, label: '⅓V_{CC}' }, { v: 2 / 3, label: '⅔V_{CC}' }, { v: 1, label: 'V_{CC}' }],
      xt: [{ v: 0, label: '0' }, { v: 1, label: 'RC' }, { v: 2, label: '2RC' }, { v: 3, label: '3RC' }],
      ylabel: 'capacitor voltage', grid: false,
    });
    let b = P.svg;
    b += P.hline(1, { color: C.muted }) + P.hline(2 / 3) + P.hline(1 / 3);
    const up = (t) => 1 - Math.exp(-t);
    const down = (t) => (2 / 3) * Math.exp(-(t - tB));
    b += P.curve(up, { from: tB, to: 3, color: C.analog, w: 1.8, dash: '5 5' }) + P.curve(down, { from: tC, to: 3, color: C.accent, w: 1.8, dash: '5 5' });
    b += P.curve(up, { from: 0, to: tB, color: C.analog, w: 2.8 }) + P.curve(down, { from: tB, to: tC, color: C.accent, w: 2.8 });
    const yb = 36 + 190;
    [[tA, 1 / 3], [tB, 2 / 3], [tC, 1 / 3]].forEach(([t, v]) => {
      b += P.vline(t, { from: 0, to: v }) + S.L(P.X(t), yb + (t === tB ? 26 : 60), P.X(t), yb + 86, { color: C.muted, w: 1.1, dash: '4 4' });
    });
    b += S.L(P.X(0), yb + 26, P.X(0), yb + 56, { color: C.muted, w: 1.1, dash: '4 4' });
    b += P.dot(0, 0, C.analog) + P.dot(tA, 1 / 3, C.analog) + P.dot(tB, 2 / 3, C.analog) + P.dot(tC, 1 / 3, C.accent);
    b += lab(P.X(1.78), P.Y(0.735), 'charging: heading for V_{CC}', C.analog, 'start', 12.5) + lab(P.X(1.9), P.Y(0.035), 'discharging: heading for 0 V', C.accent, 'start', 12.5);
    b += F.dim(P.X(0), P.X(tB), yb + 50, 'from 0 V to ⅔V_{CC}: 1.1RC', { color: C.analog, tick: 0 });
    b += F.dim(P.X(tA), P.X(tB), yb + 80, '⅓ to ⅔: 0.693RC', { color: C.analog, tick: 0 });
    b += F.dim(P.X(tB), P.X(tC), yb + 80, '⅔ to ⅓: 0.693RC', { color: C.accent, tick: 0 });
    return F.svg(680, yb + 96, 'Plot of a capacitor voltage against time in units of RC, with dashed lines at one third and two thirds of the supply. Charging from zero reaches two thirds of the supply after 1.1 RC; the part from one third to two thirds takes 0.693 RC. Discharging from two thirds back to one third also takes 0.693 RC.', b);
  }

  /** 8-pin package with the 555 pin names and what each pin does. */
  function pinoutSvg() {
    const x = 285, y = 26, w = 150, h = 196;
    let b = S.rect(x, y, w, h, { r: 9, color: C.ink, w: 2.4, fill: C.panel });
    b += S.path('M' + (x + w / 2 - 13) + ' ' + y + ' A13 13 0 0 0 ' + (x + w / 2 + 13) + ' ' + y, { color: C.ink, w: 2.2 });
    b += lab(x + w / 2, y + h / 2 + 9, '555', C.ink, 'middle', 26);
    const left = [['1', 'GND', 'ground (0 V)'], ['2', 'TRIG', 'below ⅓V_{CC}: output goes high'], ['3', 'OUT', 'the output, up to about 200 mA'], ['4', 'RESET', 'low: forces the output low']];
    const right = [['8', 'V_{CC}', 'supply'], ['7', 'DISCH', 'to ground while the output is low'], ['6', 'THRES', 'above ⅔V_{CC}: output goes low'], ['5', 'CONT', 'the ⅔V_{CC} point of the divider']];
    left.forEach(([n, nm, what], i) => {
      const yy = y + 32 + i * 44;
      b += S.L(x - 26, yy, x, yy, { w: 3.2, color: C.muted }) + F.t(x + 11, yy + 4.5, n, { anchor: 'start', size: 13, weight: 700 }) + lab(x - 34, yy + 1, nm, C.accent, 'end', 13.5) + note(x - 34, yy + 17, what, 'end');
    });
    right.forEach(([n, nm, what], i) => {
      const yy = y + 32 + i * 44;
      b += S.L(x + w, yy, x + w + 26, yy, { w: 3.2, color: C.muted }) + F.t(x + w - 11, yy + 4.5, n, { anchor: 'end', size: 13, weight: 700 }) + lab(x + w + 34, yy + 1, nm, C.accent, 'start', 13.5) + note(x + w + 34, yy + 17, what, 'start');
    });
    return F.svg(720, 240, 'Pinout of the 555 in an 8-pin package, seen from above with the notch at the top: 1 ground, 2 trigger, 3 output, 4 reset down the left side; 8 supply, 7 discharge, 6 threshold, 5 control voltage down the right side.', b);
  }

  /** One half-cycle of the 555 astable: the circuit with the path of the capacitor current marked. */
  function astablePanel(x0, charging) {
    const rail = 66, xr = x0 + 66, xc = x0 + 150, cw = 116, cy = 104;
    let b = lab(x0 + 172, 22, charging ? 'Output high: C charges' : 'Output low: C discharges', C.ink, 'middle', 14);
    b += note(x0 + 172, 40, charging ? 'through R_{A} and R_{B} in series' : 'through R_{B} alone, into pin 7');
    b += F.band(charging ? [[xr - 16, rail + 6], [xr - 16, 258]] : [[xr - 16, 262], [xr - 16, 136], [xc - 6, 136]]);
    b += S.L(x0 + 28, rail, xc + 94, rail, { w: 2.2 }) + lab(x0 + 28, rail - 8, '+V_{CC}', C.pos, 'start', 12.5);
    b += S.res(xr, rail, xr, 136, { color: C.analog }) + lab(xr + 14, 106, 'R_{A}', C.analog, 'start');
    b += S.res(xr, 136, xr, 208, { color: C.analog }) + lab(xr + 14, 177, 'R_{B}', C.analog, 'start');
    b += S.W([[xr, 136], [xc, 136]]) + S.W([[xr, 208], [xc, 208]]) + S.W([[xr, 208], [xr, 248], [xc, 248]]);
    b += S.cap(xr, 248, xr, 294, { color: C.good }) + S.gnd(xr, 302) + lab(xr + 17, 280, 'C', C.good, 'start');
    const chip = F.chip(xc, cy, cw, 172, {
      name: '555', nameSize: 20, nameY: 78,
      left: [{ y: 32, label: 'DIS', n: 7, len: 0 }, { y: 104, label: 'THR', n: 6, len: 0 }, { y: 144, label: 'TRIG', n: 2, len: 0 }],
      right: [{ y: 124, label: 'OUT', n: 3, len: 30 }],
      top: [{ x: 34, n: 8, len: cy - rail }, { x: 82, n: 4, len: cy - rail }],
      bottom: [{ x: 34, n: 1, len: 20 }, { x: 82, n: 5, len: 20 }],
    });
    b += chip.svg;
    b += F.t(xc + 8, cy + 50, charging ? 'off' : 'on: 0 V', { anchor: 'start', size: 12, weight: 700, color: charging ? C.muted : C.good });
    b += S.dot(xr, rail) + S.dot(xr, 136) + S.dot(xr, 208) + S.dot(xr, 248) + S.dot(xc + 34, rail) + S.dot(xc + 82, rail);
    b += S.gnd(xc + 34, cy + 172 + 27);
    b += S.cap(xc + 82, cy + 192, xc + 82, cy + 210, { color: C.good }) + S.gnd(xc + 82, cy + 218) + note(xc + 98, cy + 205, '10 nF', 'start');
    b += S.term(chip.R[0][0] + 3, chip.R[0][1]) + lab(chip.R[0][0] + 4, chip.R[0][1] - 12, charging ? 'high' : 'low', charging ? C.good : C.muted, 'middle', 12.5);
    b += lab(x0 + 172, 358, charging ? 't_{H} = 0.693 (R_{A} + R_{B}) C' : 't_{L} = 0.693 R_{B} C', C.analog, 'middle', 13.5);
    b += note(x0 + 172, 377, charging ? 'while V_{C} climbs from ⅓V_{CC} to ⅔V_{CC}' : 'while V_{C} falls from ⅔V_{CC} to ⅓V_{CC}');
    return b;
  }
  function astableSvg() {
    const b = astablePanel(0, true) + S.L(350, 14, 350, 380, { color: C.line, w: 1.2 }) + astablePanel(356, false);
    return F.svg(706, 390, 'The 555 astable drawn twice. R_A goes from the supply to pin 7, R_B from pin 7 to pins 6 and 2, and C from there to ground; pins 4 and 8 go to the supply and pin 5 to ground through 10 nanofarads. Left, output high: pin 7 is off and C charges through R_A and R_B in series. Right, output low: pin 7 is at 0 volts and C discharges through R_B alone into pin 7.', b);
  }

  /** Capacitor voltage of a 555 astable (thresholds lo and hi as fractions of the final voltage 1) from v0 at t = 0. */
  function astableWave(tauH, tauL, lo, hi, v0, tEnd) {
    const pts = [];
    const edges = [];
    let t = 0;
    let v = v0;
    let high = true;
    while (t < tEnd) {
      const dur = high ? tauH * Math.log((1 - v) / (1 - hi)) : tauL * Math.log(v / lo);
      const n = 40;
      for (let k = 0; k <= n; k++) {
        const dt = (dur * k) / n;
        if (t + dt > tEnd) break;
        pts.push([t + dt, high ? 1 - (1 - v) * Math.exp(-dt / tauH) : v * Math.exp(-dt / tauL)]);
      }
      t += dur;
      v = high ? hi : lo;
      high = !high;
      if (t < tEnd) edges.push(t);
    }
    return { pts, edges };
  }

  /** The 2 kHz example from switch-on: the long first high time, then t_H and t_L. */
  function exampleWaveSvg() {
    const RA = 2200, RB = 6800, Cx = 47e-9;
    const us = 1e6;
    const W = astableWave((RA + RB) * Cx * us, RB * Cx * us, 1 / 3, 2 / 3, 0, 1800);
    const e = W.edges; // falling, rising, falling …
    const ev = [[0, 1]];
    e.forEach((t, i) => ev.push([t, i % 2 ? 1 : 0]));
    const T = F.timing({
      x: 112, y: 14, w: 540, t0: 0, t1: 1800,
      rows: [
        { kind: 'a', pts: W.pts, color: C.good, h: 100, gap: 26, lo: 0, hi: 1, title: 'capacitor voltage V_{C}',
          levels: [{ v: 1, label: 'V_{CC}', color: C.muted }, { v: 2 / 3, label: '⅔V_{CC}' }, { v: 1 / 3, label: '⅓V_{CC}' }, { v: 0, label: '0 V', color: C.muted }] },
        { kind: 'd', ev, color: C.digital, h: 30, gap: 38, title: 'output (pin 3)' },
      ],
      guides: e.slice(0, 6).map((t, i) => ({ t, a: 0, b: 1, down: i < 2 ? 50 : i === 4 ? 4 : 22 })),
      axis: null,
    });
    let b = T.svg;
    const y1 = T.rows[1].bot + 16, y2 = y1 + 30;
    const f0 = (v) => String(Math.round(v));
    b += F.dim(T.X(0), T.X(e[0]), y1, 'first high time: ' + f0(e[0]) + ' µs', { color: C.analog, below: true, tick: 0 });
    b += F.dim(T.X(e[1]), T.X(e[2]), y1, 't_{H} = ' + f0(e[2] - e[1]) + ' µs', { color: C.digital, below: true, tick: 0 });
    b += F.dim(T.X(e[3]), T.X(e[5]), y1, 'T = ' + f0(e[5] - e[3]) + ' µs', { color: C.ink, below: true, tick: 0 });
    b += F.dim(T.X(e[0]), T.X(e[1]), y2, 't_{L} = ' + f0(e[1] - e[0]) + ' µs', { color: C.digital, below: true, tick: 0 });
    const ya = y2 + 30;
    b += S.L(112, ya, 652, ya, { color: C.muted, w: 1.3 });
    [0, 500, 1000, 1500].forEach((t) => (b += S.L(T.X(t), ya, T.X(t), ya + 5, { color: C.muted, w: 1.3 }) + note(T.X(t), ya + 19, t ? t / 1000 + ' ms' : 'switch-on')));
    return F.svg(690, ya + 30, 'Waveforms of the 2 kilohertz example from switch-on. The capacitor voltage climbs from zero to two thirds of the supply in 465 microseconds, then swings between one third and two thirds: 222 microseconds falling and 293 microseconds rising. The output is high while the capacitor charges and low while it discharges; one period is 515 microseconds.', b);
  }

  /** Duty cycle against R_B / R_A, without and with the diode across R_B. */
  function dutySvg() {
    const P = F.plot({
      x: 86, y: 40, w: 470, h: 230, x0: 0, x1: 10, y0: 0, y1: 100,
      yt: [0, 25, 50, 75, 100].map((v) => ({ v, label: v + ' %' })), xt: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      xlabel: 'R_{B} / R_{A}', ylabel: 'duty cycle (output high)',
    });
    let b = '<rect x="' + P.X(0) + '" y="' + P.Y(50) + '" width="470" height="' + (P.Y(0) - P.Y(50)) + '" style="fill:' + C.warn + ';opacity:0.09"/>';
    b += P.svg + P.hline(50, { color: C.muted });
    const plain = (r) => (100 * (1 + r)) / (1 + 2 * r);
    const diode = (r) => 100 / (1 + r);
    b += P.curve(plain, { color: C.accent, w: 2.8 }) + P.curve(diode, { color: C.warn, w: 2.8 });
    const rEx = 2, rSim = 10 / 3.3;
    b += P.dot(rEx, plain(rEx), C.accent) + lab(P.X(rEx) + 6, P.Y(plain(rEx)) - 12, 'R_{B} = 2R_{A}: 60 %', C.accent, 'start', 12.5);
    b += P.dot(1, 50, C.warn) + lab(P.X(1.45), P.Y(50) + 17, 'equal resistors: 50 %', C.warn, 'start', 12.5);
    b += P.dot(rSim, diode(rSim), C.warn) + lab(P.X(rSim) - 2, P.Y(diode(rSim)) + 23, '3.3 kΩ, 10 kΩ: 25 %', C.warn, 'end', 12.5);
    b += lab(P.X(9.85), P.Y(76), 'no diode: (R_{A} + R_{B}) / (R_{A} + 2R_{B})', C.accent, 'end') + note(P.X(9.85), P.Y(76) + 17, 'always above 50 %', 'end');
    b += lab(P.X(9.85), P.Y(34), 'diode across R_{B}: R_{A} / (R_{A} + R_{B})', C.warn, 'end') + note(P.X(9.85), P.Y(34) + 17, 'ideal diode; a real one adds a little', 'end');
    return F.svg(590, 320, 'Plot of the duty cycle of a 555 astable against the ratio R_B over R_A. Without the diode the curve falls from 100 percent toward 50 percent and never reaches it: 60 percent where R_B is twice R_A. With a diode across R_B the curve passes 50 percent where the resistors are equal and keeps falling: 25 percent for 3.3 and 10 kilohms.', b);
  }

  /** The five-second monostable of the example: circuit and timing. */
  function monoSvg(solved) {
    const rail = 52, xp = 62, xr = 130, xc = 190, cw = 108, cy = 104;
    let b = S.L(xp - 22, rail, xc + 92, rail, { w: 2.2 }) + lab(xp - 22, rail - 8, '+V_{CC}', C.pos, 'start', 12.5);
    // timing resistor and capacitor
    b += S.res(xr, rail, xr, 136, { color: C.analog }) + lab(xr - 13, 92, 'R', C.analog, 'end') + note(xr - 13, 108, solved ? '100 kΩ' : '?', 'end');
    b += S.W([[xr, 136], [xc, 136]]) + S.W([[xr, 136], [xr, 172], [xc, 172]]);
    b += S.cap(xr, 172, xr, 226, { color: C.good }) + S.gnd(xr, 234) + lab(xr - 15, 197, 'C', C.good, 'end') + note(xr - 15, 213, '47 µF', 'end');
    // trigger: pull-up and push button
    b += S.res(xp, rail, xp, 262, { color: C.wire }) + note(xp - 12, 152, '10 kΩ', 'end');
    b += S.W([[xp, 262], [xc, 262]]) + S.push(xp, 262, xp, 306) + S.gnd(xp, 314) + note(xp + 22, 290, 'press', 'start');
    const chip = F.chip(xc, cy, cw, 180, {
      name: '555', nameSize: 20, nameY: 112,
      left: [{ y: 32, label: 'DIS', n: 7, len: 0 }, { y: 68, label: 'THR', n: 6, len: 0 }, { y: 158, label: 'TRIG', n: 2, len: 0 }],
      right: [{ y: 84, label: 'OUT', n: 3, len: 28 }],
      top: [{ x: 32, n: 8, len: cy - rail }, { x: 78, n: 4, len: cy - rail }],
      bottom: [{ x: 32, n: 1, len: 20 }, { x: 78, n: 5, len: 20 }],
    });
    b += chip.svg;
    b += S.dot(xp, rail) + S.dot(xr, rail) + S.dot(xr, 136) + S.dot(xr, 172) + S.dot(xp, 262) + S.dot(xc + 32, rail) + S.dot(xc + 78, rail);
    b += S.gnd(xc + 32, cy + 180 + 27);
    b += S.cap(xc + 78, cy + 200, xc + 78, cy + 218, { color: C.good }) + S.gnd(xc + 78, cy + 226) + note(xc + 94, cy + 213, '10 nF', 'start');
    b += S.term(chip.R[0][0] + 3, chip.R[0][1]) + note(chip.R[0][0] + 4, chip.R[0][1] - 12, 'relay');
    if (!solved) return F.svg(360, 340, 'A 555 monostable to be designed. A timing resistor R of unknown value from the supply and a 47 microfarad capacitor to ground meet at pins 6 and 7; pin 2 has a 10 kilohm pull-up and a push button to ground; pins 4 and 8 go to the supply; pin 3 drives the relay.', b);
    // timing
    const tau = 100e3 * 47e-6, t0 = 1, tw = tau * LN3;
    const pts = [[0, 0], [t0, 0]];
    for (let k = 1; k <= 60; k++) pts.push([t0 + (tw * k) / 60, 1 - Math.exp(-(tw * k) / 60 / tau)]);
    pts.push([t0 + tw, 0], [8, 0]);
    const T = F.timing({
      x: 440, y: 20, w: 240, t0: 0, t1: 8,
      rows: [
        { name: 'TRIG', kind: 'd', ev: [[0, 1], [t0, 0], [t0 + 0.3, 1]], color: C.wire, nameColor: C.ink, h: 26, gap: 26 },
        { name: 'V_{C}', kind: 'a', pts, color: C.good, h: 84, gap: 30, lo: 0, hi: 1, levels: [{ v: 1, label: 'V_{CC}', color: C.muted, right: true }, { v: 2 / 3, label: '⅔V_{CC}', right: true }] },
        { name: 'OUT', kind: 'd', ev: [[0, 0], [t0, 1], [t0 + tw, 0]], color: C.digital, h: 26, gap: 30 },
      ],
      guides: [{ t: t0, a: 0, b: 2, down: 14 }, { t: t0 + tw, a: 1, b: 2, down: 14 }],
    });
    b += T.svg + note(T.X(t0) + 4, T.rows[0].top - 10, 'button pressed');
    const yd = T.rows[2].bot + 16;
    b += F.dim(T.X(t0), T.X(t0 + tw), yd, 't_{w} = 1.1RC = 5.16 s', { color: C.digital, below: true, tick: 0 });
    const ya = yd + 34;
    b += S.L(440, ya, 680, ya, { color: C.muted, w: 1.3 });
    [0, 2, 4, 6, 8].forEach((t) => (b += S.L(T.X(t), ya, T.X(t), ya + 5, { color: C.muted, w: 1.3 }) + note(T.X(t), ya + 19, t + ' s')));
    return F.svg(740, 340, 'The 555 monostable of the example with its waveforms. A 100 kilohm resistor from the supply and a 47 microfarad capacitor to ground meet at pins 6 and 7; pin 2 has a 10 kilohm pull-up and a push button to ground; pins 4 and 8 go to the supply. Pressing the button takes the trigger low for a moment: the output goes high, the capacitor charges from zero to two thirds of the supply in 5.16 seconds, then the output falls and the capacitor is emptied.', b);
  }

  /** The astable with the CONTROL pin left alone and driven to half the supply (9 V supply). */
  function controlSvg() {
    const RA = 10e3, RB = 47e3, Cx = 10e-6;
    const tauH = (RA + RB) * Cx, tauL = RB * Cx;
    const mk = (lo, hi) => {
      const W = astableWave(tauH, tauL, lo, hi, lo, 2);
      const ev = [[0, 1]];
      W.edges.forEach((t, i) => ev.push([t, i % 2 ? 1 : 0]));
      return { pts: W.pts.map((p) => [p[0], p[1] * 9]), ev, e: W.edges };
    };
    const A = mk(1 / 3, 2 / 3), B = mk(0.25, 0.5);
    const lv = (hi, lo) => [{ v: 9, label: '9 V', color: C.muted }, { v: hi, label: hi + ' V' }, { v: lo, label: lo + ' V' }, { v: 0, label: '0 V', color: C.muted }];
    const T = F.timing({
      x: 96, y: 10, w: 500, t0: 0, t1: 2,
      rows: [
        { kind: 'a', pts: A.pts, color: C.good, h: 96, gap: 30, lo: 0, hi: 9, levels: lv(6, 3), title: 'Pin 5 left alone: V_{C} swings between 3 V and 6 V' },
        { name: 'OUT', kind: 'd', ev: A.ev, color: C.digital, h: 24, gap: 20 },
        { kind: 'a', pts: B.pts, color: C.good, h: 96, gap: 64, lo: 0, hi: 9, levels: lv(4.5, 2.25), title: 'Pin 5 driven to 4.5 V: V_{C} swings between 2.25 V and 4.5 V' },
        { name: 'OUT', kind: 'd', ev: B.ev, color: C.digital, h: 24, gap: 20 },
      ],
    });
    let b = T.svg;
    const ms = (v) => Math.round(v * 1000) + ' ms';
    [[A, 1], [B, 3]].forEach(([w, i]) => {
      const y = T.rows[i].bot + 14;
      b += F.dim(T.X(0), T.X(w.e[0]), y, ms(w.e[0]), { color: C.analog, below: true, tick: 4 }) + F.dim(T.X(w.e[0]), T.X(w.e[1]), y, ms(w.e[1] - w.e[0]), { color: C.muted, below: true, tick: 4 });
      b += lab(T.X(2) + 12, T.rows[i].top + 17, (1 / w.e[1]).toFixed(2) + ' Hz', C.digital, 'start', 13.5);
    });
    return F.svg(690, T.rows[3].bot + 44, 'Two sets of waveforms of the same 555 astable on a 9 volt supply. With pin 5 left alone the capacitor swings between 3 and 6 volts: 395 milliseconds up, 326 milliseconds down, 1.39 hertz. With pin 5 driven to 4.5 volts it swings between 2.25 and 4.5 volts: the climb takes only 231 milliseconds, the fall still 326 milliseconds, and the frequency rises to 1.80 hertz.', b);
  }

  EL.lesson({
    id: 'multivibrators-555',
    subcategory: 'sequential',
    title: 'Multivibrators and the 555 timer',
    summary: 'Bistable, monostable and astable multivibrators; timing with a capacitor charging to a threshold; what is inside the 555 and how it makes clocks, flashers and one-shot pulses; the diode trick, the control pin, bipolar and CMOS versions, and classic applications.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Tell bistable, monostable and astable multivibrators apart by how many stable states they have',
      'Work out how long an RC network takes to charge or discharge between two threshold voltages',
      'Explain how the divider, the two comparators, the flip-flop and the discharge transistor inside a 555 work together',
      'Calculate the high time, low time, frequency and duty cycle of a 555 astable and the pulse width of a 555 monostable',
      'Choose parts for a given frequency or pulse width, and know when to use the diode trick, the control pin or a CMOS 555',
    ],
    references: [
      { book: 'kleitz', where: 'Chapter 14, Multivibrators and the 555 Timer (14-1 Multivibrators, 14-2 Capacitor Charge and Discharge Rates, 14-3 Astable Multivibrators, 14-7 Astable Operation of the 555 IC Timer, 14-8 Monostable Operation of the 555 IC Timer)' },
      { book: 'scherz', where: 'Chapter 10, Oscillators and Timers (10.1 RC Relaxation Oscillators; 10.2 The 555 Timer IC, 10.2.1 How a 555 Works (Astable Operation) to 10.2.6 Simple 555 Applications)' },
      { book: 'maini', where: 'Chapter 10, Flip-Flops and Related Devices (10.1 Multivibrator, 10.2 Integrated Circuit (IC) Multivibrators)' },
      { book: 'sarkar', where: 'Chapter 4, Timing Circuit (4.2 Multivibrators, 4.3 555 Timer: 4.3.1 Astable Mode Operation, 4.3.2 Monostable Mode Operation)' },
    ],
    tags: ['555 timer', 'multivibrator', 'astable', 'monostable', 'bistable', 'duty cycle', 'oscillator', 'timer', 'one-shot', 'VCO', 'PWM'],
    blocks: [
      {
        type: 'text',
        md:
          'A light switch has two resting positions: up or down. It stays wherever you put it. The dome light in a car is different: shut the door and the light stays on, but after half a minute it goes out again by itself, because "on" is not a place it can rest. A turn signal rests nowhere at all: it flashes on, off, on, off for as long as it is enabled.\n\n' +
          'Digital electronics has the same three kinds of circuit, called **multivibrators**. A [[Bistable multivibrator|bistable]] has two stable states — it is the flip-flop you already know. A [[Monostable multivibrator|monostable]] (or **one-shot**) has one stable state: a trigger flips it into the other state, and a built-in timer brings it back. An [[Astable multivibrator|astable]] has no stable state at all, so it keeps switching on its own and makes a clock.\n\n' +
          'The timer inside a monostable or an astable is nearly always a capacitor filling or emptying through a resistor until its voltage crosses a threshold. One small chip, the [[555 timer]], packages everything except that resistor and capacitor, and it has been doing this job in clocks, flashers, alarms and toys since 1972.',
      },
      { type: 'figure', svg: threeSvg(), caption: 'The same three trigger pulses applied to the three multivibrators. The bistable changes state and stays there; the monostable answers each trigger with a pulse of the same length $t_w$; the astable ignores the triggers and runs by itself.' },
      {
        type: 'compare',
        items: [
          { title: 'Bistable', md: '* **Two** stable states\n* Changes state only when triggered\n* Remembers: a latch or flip-flop\n* Use: storing a bit, debouncing a switch' },
          { title: 'Monostable (one-shot)', md: '* **One** stable state\n* A trigger starts one pulse of fixed width\n* The RC network sets the width\n* Use: stretching or delaying pulses, timeouts' },
          { title: 'Astable', md: '* **No** stable state\n* Switches back and forth by itself\n* The RC network sets both half-cycles\n* Use: clocks, flashers, tone generators' },
        ],
      },
      { type: 'text', md: '## Timing with a capacitor' },
      {
        type: 'text',
        md:
          R`A capacitor charging through a resistor toward a final voltage $V_F$ follows an exponential curve with [[Time constant|time constant]] $\tau = RC$ (see [The RC time constant](#lesson-rc-time-constant)). A timing circuit does not wait for the curve to finish; it watches the voltage with a [[Comparator|comparator]] and acts the moment it crosses a threshold. The time taken depends only on where the voltage starts, where it is heading and where the threshold is:`,
      },
      {
        type: 'formula',
        tex: R`t = RC\,\ln\frac{V_F - V_{start}}{V_F - V_{end}}`,
        caption: 'Time for an RC network to move from one voltage to another',
        where: [
          ['V_F', 'the voltage the capacitor is heading for (the supply when charging, 0 V when discharging)'],
          ['V_{start}', 'the capacitor voltage when the timing begins'],
          ['V_{end}', 'the threshold voltage that ends it'],
          ['RC', 'the time constant of the charging or discharging path'],
        ],
      },
      {
        type: 'text',
        md:
          R`The 555 uses thresholds at one third and two thirds of its supply $V_{CC}$, which gives three tidy cases:` + '\n\n' +
          R`* Charging from ⅓$V_{CC}$ to ⅔$V_{CC}$: the ratio is (⅔)/(⅓) = 2, so $t = RC\ln 2 \approx 0.693RC$.` + '\n' +
          R`* Discharging from ⅔$V_{CC}$ to ⅓$V_{CC}$ (heading for 0 V): the ratio is again 2, so $t \approx 0.693RC$.` + '\n' +
          R`* Charging from 0 V to ⅔$V_{CC}$: the ratio is 1/(⅓) = 3, so $t = RC\ln 3 \approx 1.1RC$.` + '\n\n' +
          R`Notice that $V_{CC}$ itself has canceled out. If the supply rises, the capacitor charges faster, but the thresholds rise with it by the same factor. That is why a 555 keeps its frequency when its battery runs down.`,
      },
      { type: 'figure', svg: rcSvg(), caption: 'The three cases on one curve. Each stretch is timed by where it starts, where it ends and where the curve is heading (the dashed continuation), so the time axis needs no volts and no seconds: only multiples of RC.' },
      { type: 'text', md: '## Inside the 555' },
      {
        type: 'text',
        md:
          R`The 555 contains five building blocks. Three equal resistors from $V_{CC}$ to ground form a **divider** that sets the two reference voltages, ⅔$V_{CC}$ and ⅓$V_{CC}$ (in the original bipolar chip they are about 5 kΩ each, which is often given as the reason for the name). Two **comparators** watch the outside world: the *threshold* comparator fires when pin 6 rises above ⅔$V_{CC}$, the *trigger* comparator fires when pin 2 falls below ⅓$V_{CC}$. Their outputs drive the reset and set inputs of an **SR flip-flop**, which remembers which of the two happened last.` + '\n\n' +
          R`The flip-flop drives two things. A **discharge transistor** with its collector on pin 7 is switched on whenever the flip-flop is reset, shorting pin 7 to ground so that it can empty the timing capacitor. An inverting **output stage** drives pin 3 high while the flip-flop is set and low while it is reset; it can source or sink around 200 mA, enough for a relay or a small loudspeaker. Two more pins adjust the works: **RESET** (pin 4) forces the flip-flop reset whatever the comparators say when it is taken low, and **CONTROL** (pin 5) is the ⅔$V_{CC}$ node of the divider, brought out so that you can move the thresholds.`,
      },
      { type: 'figure', svg: pinoutSvg(), caption: 'The 555 pinout. In most circuits RESET is tied to $V_{CC}$ and CONTROL goes to ground through a 10 nF capacitor, which keeps supply noise off the threshold.' },
      {
        type: 'table',
        caption: 'What decides the state of the flip-flop',
        head: ['RESET (pin 4)', 'TRIG (pin 2)', 'THRES (pin 6)', 'Flip-flop', 'OUT (pin 3)', 'DISCH (pin 7)'],
        rows: [
          ['low', 'any', 'any', 'reset', 'low', 'on (to 0 V)'],
          ['high', 'below ⅓$V_{CC}$', 'any', 'set', 'high', 'off'],
          ['high', 'above ⅓$V_{CC}$', 'above ⅔$V_{CC}$', 'reset', 'low', 'on (to 0 V)'],
          ['high', 'above ⅓$V_{CC}$', 'below ⅔$V_{CC}$', 'unchanged', 'as before', 'as before'],
        ],
      },
      {
        type: 'text',
        md: 'The second row hides a detail worth remembering: when both comparators fire at once, the **trigger wins** and the output stays high. You will see why that matters in the monostable.',
      },
      {
        type: 'sim',
        id: 'timer555-inside',
        params: { mode: 'astable', vcc: 9 },
        caption: 'A 555 astable with $R_A$ = 10 kΩ, $R_B$ = 47 kΩ and C = 10 µF, slowed to one fifth of real time. Follow one cycle in the status table: C climbs to ⅔$V_{CC}$, the threshold comparator resets the flip-flop, the discharge transistor turns on and empties C through $R_B$ until the trigger comparator sets the flip-flop again. Press Restart to see the long first cycle from switch-on, and hold RESET low to stop the clock.',
      },
      { type: 'text', md: '## The astable' },
      {
        type: 'figure',
        svg: astableSvg(),
        caption: 'The 555 astable in its two half-cycles. TRIG and THRES are joined, so both comparators watch the capacitor. The orange band is the path of the capacitor current: in through both resistors, out through $R_B$ only, which is why the high time is always the longer one.',
      },
      {
        type: 'text',
        md:
          R`Connect the trigger and threshold pins together across the capacitor, put $R_A$ from the supply to the discharge pin and $R_B$ from the discharge pin to the capacitor. While the output is high, the discharge transistor is off and C charges from ⅓$V_{CC}$ to ⅔$V_{CC}$ through **both** resistors in series. Then the flip-flop resets, pin 7 goes to 0 V, and C discharges back to ⅓$V_{CC}$ through $R_B$ **only** (current also flows from $V_{CC}$ through $R_A$ into pin 7, but it never reaches the capacitor). The trigger comparator then sets the flip-flop and the cycle repeats.`,
      },
      {
        type: 'formula',
        tex: R`t_H = 0.693\,(R_A + R_B)\,C \qquad t_L = 0.693\,R_B\,C \qquad f = \frac{1}{t_H + t_L} = \frac{1.44}{(R_A + 2R_B)\,C} \qquad D = \frac{t_H}{t_H + t_L} = \frac{R_A + R_B}{R_A + 2R_B}`,
        caption: '555 astable: high time, low time, frequency and duty cycle',
        where: [
          ['t_H, t_L', 'time the output spends high and low'],
          ['f', 'frequency of the output; 1.44 is 1/0.693'],
          ['D', 'the [[Duty cycle|duty cycle]]: the fraction of each period the output is high'],
        ],
      },
      {
        type: 'example',
        title: 'A 2 kHz clock',
        problem: 'A 555 astable has $R_A$ = 2.2 kΩ, $R_B$ = 6.8 kΩ and C = 47 nF. Find $t_H$, $t_L$, the frequency and the duty cycle.',
        steps: [
          '$t_H$ = 0.693 × (2.2 kΩ + 6.8 kΩ) × 47 nF = 0.693 × 9 kΩ × 47 nF = **293 µs**.',
          '$t_L$ = 0.693 × 6.8 kΩ × 47 nF = **222 µs**.',
          'T = 293 µs + 222 µs = 515 µs, so f = 1/515 µs = **1.94 kHz**. (The shortcut 1.44/(($R_A$ + 2$R_B$)C) = 1.44/(15.8 kΩ × 47 nF) gives the same 1.94 kHz.)',
          'D = 293/515 = **57 %**, or directly (2.2 + 6.8)/(2.2 + 13.6) = 9/15.8 = 0.57.',
        ],
        answer: 'About 293 µs high and 222 µs low: 1.94 kHz at a 57 % duty cycle. Real parts with 5 % tolerance will put the frequency anywhere within roughly ±10 %.',
        solved: {
          svg: exampleWaveSvg(),
          caption: 'The clock from the moment it is switched on. C moves between the two thresholds, slower on the way up (through $R_A + R_B$) than on the way down (through $R_B$). Only the very first high time is longer, because C has to climb all the way from 0 V.',
        },
      },
      {
        type: 'keys',
        title: 'On the calculator: the frequency of the example in one line',
        unit: 'Hz',
        calc: '1/(ln(2)*(2.2e3+2*6.8e3)*47e-9)',
        caption: 'Using $\\ln 2$ instead of 0.693 keeps every digit; $R_A + 2R_B$ in parentheses gives the whole period in one go.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 555 astable has $R_A$ = 1 kΩ, $R_B$ = 10 kΩ and C = 100 nF. What is its frequency?',
          answer: 687, unit: 'Hz', tolerance: 0.02,
          calc: '1/(ln(2)*(1e3+2*10e3)*100e-9)',
          explain: '$T = 0.693 × (R_A + 2R_B) × C$ = 0.693 × 21 kΩ × 100 nF = 1.456 ms, so f = **687 Hz**. With $R_B$ ten times $R_A$ the duty cycle is close to 50 % (11/21 = 52 %).',
        },
      },
      {
        type: 'text',
        md:
          R`Two things follow from the formulas. First, the duty cycle is **always above 50 %**, because the capacitor charges through $R_A + R_B$ but discharges through $R_B$ alone. Making $R_B$ much larger than $R_A$ brings it close to 50 %, but never quite there. ($R_A$ cannot be zero: when the discharge transistor turns on it would short the supply to ground.) Second, the very first high time after switch-on is longer than the rest — about $1.1(R_A + R_B)C$ — because the capacitor starts from 0 V instead of from ⅓$V_{CC}$. The drawing that appears with the answer of the example above shows this long first cycle.`,
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Sensible values for the timing parts',
        md:
          '* Keep $R_A$ at **1 kΩ or more**. Whenever the output is low, the discharge transistor connects the bottom of $R_A$ to ground, so $V_{CC}/R_A$ flows through it and is wasted.\n' +
          '* Keep $R_A + R_B$ below **a few megohms** with a bipolar 555. The threshold input needs a small current, and a very large resistance cannot supply it and still charge the capacitor on time. CMOS versions accept tens of megohms.\n' +
          '* Keep C above about **1 nF**. Smaller values are no longer large compared with the stray capacitance of the pins and the wiring.\n' +
          '* For long times, remember that large electrolytic capacitors leak and have wide tolerances. Their leakage current acts like a resistor across C and stretches the timing, or stops it altogether if the charging current is too small.',
      },
      { type: 'text', md: '## Getting below 50 %' },
      {
        type: 'text',
        md:
          R`Put a diode across $R_B$, pointing toward the capacitor. While C charges, the diode conducts and bypasses $R_B$, so C charges through $R_A$ alone; while C discharges, the diode is reverse-biased and the current takes the $R_B$ path as before. Now $t_H \approx 0.693R_AC$ and $t_L = 0.693R_BC$ are set independently, and $R_A < R_B$ gives a duty cycle below 50 %. Equal resistors give roughly a square wave.` + '\n\n' +
          R`The diode’s forward drop of about 0.65 V spoils the arithmetic a little: the capacitor now heads for $V_{CC} - 0.65$ V instead of $V_{CC}$, so it charges more slowly than the formula says. At 15 V the high time comes out about 10 % longer than $0.693R_AC$; at 5 V it is closer to 40 % longer, and the frequency starts to depend on the supply again. For an exact 50 % square wave a simpler trick is to follow the 555 with a toggle flip-flop: it divides the frequency by two and its output is high for exactly one 555 period and low for the next.`,
      },
      { type: 'figure', svg: dutySvg(), caption: 'Duty cycle against the ratio of the two resistors. Without the diode the curve only creeps toward 50 % from above; with the diode it crosses 50 % where the resistors are equal, and the shaded half of the plot opens up.' },
      {
        type: 'sim',
        id: 'timer555-bench',
        params: { RA: 3300, RB: 10000, C: 22e-9, diode: true, vcc: 9 },
        caption: 'The diode trick: $R_A$ = 3.3 kΩ, $R_B$ = 10 kΩ, C = 22 nF. The formula predicts 25 % duty; the counter measures a little more because of the diode drop. Turn the diode off and the duty cycle jumps above 50 %; lower $V_{CC}$ to 5 V with the diode on and watch the error grow.',
      },
      { type: 'text', md: '## The monostable' },
      {
        type: 'text',
        md:
          R`For a one-shot, the capacitor sits between ground and the joined threshold and discharge pins, a single resistor R feeds it from $V_{CC}$, and the trigger pin is held high (by a pull-up or the circuit driving it). At rest the flip-flop is reset, so the discharge transistor holds the capacitor at 0 V and the output is low. A brief **negative-going** pulse on pin 2 — taking it below ⅓$V_{CC}$ — sets the flip-flop: the output goes high, the discharge transistor lets go, and C charges from 0 V. When it reaches ⅔$V_{CC}$ the threshold comparator resets the flip-flop, the transistor dumps the charge, and the circuit waits for the next trigger.`,
      },
      {
        type: 'formula',
        tex: R`t_w = R\,C\,\ln 3 \approx 1.1\,R\,C`,
        caption: 'Pulse width of a 555 monostable: C charges from 0 V to ⅔$V_{CC}$',
        where: [
          ['t_w', 'width of the output pulse'],
          ['R, C', 'the timing resistor (from $V_{CC}$) and capacitor'],
        ],
      },
      {
        type: 'sim',
        id: 'timer555-inside',
        params: { mode: 'mono', vcc: 9, auto: true },
        caption: 'The 555 as a monostable with R = 47 kΩ and C = 10 µF: $t_w = 1.1RC$ = 0.52 s. Turn auto-trigger off and press Trigger yourself; press it again while the pulse is running and notice that nothing changes.',
      },
      {
        type: 'text',
        md:
          '* **The trigger must be shorter than the pulse.** Because the trigger wins over the threshold, a trigger held low past the end of the timing keeps the output high until it is released. If the input pulses are long, couple them in through a small capacitor (with a pull-up resistor to $V_{CC}$) so that only the falling edge reaches pin 2.\n' +
          '* **The 555 is not retriggerable.** A second trigger during the pulse finds the flip-flop already set and is ignored; the pulse ends on time, measured from the first trigger. [One-shots, clock oscillators and power-on reset](#lesson-monostables-clocks) shows one-shots that do restart their timing.\n' +
          '* **RESET cuts a pulse short.** Taking pin 4 low ends the pulse at once and discharges C, ready for the next trigger.',
      },
      {
        type: 'example',
        title: 'A five-second timeout',
        problem: 'A 555 monostable should hold a relay on for about 5 s after a button press. You have a 47 µF capacitor. Choose R and find the pulse width you get with the nearest standard value.',
        figure: { svg: monoSvg(false), caption: 'The monostable to be designed. Pressing the button takes pin 2 low for a moment; R and C decide how long the output then stays high.' },
        steps: [
          '$R = t_w/(1.1C)$ = 5 s / (1.1 × 47 µF) = 96.7 kΩ (with $\\ln 3$ = 1.0986 instead of 1.1: 96.8 kΩ).',
          'The nearest E12 value is 100 kΩ.',
          '$t_w$ = 1.0986 × 100 kΩ × 47 µF = **5.16 s**.',
          'Large electrolytic capacitors have wide tolerances (often −20 %…+50 %) and some leakage current, which adds to the error. For long, accurate delays, use a smaller film capacitor with a larger resistor, or a counter clocked by a crystal.',
        ],
        answer: 'R = 100 kΩ gives about 5.2 s, give or take the capacitor’s tolerance.',
        solved: {
          svg: monoSvg(true),
          caption: 'The finished timeout. The button only has to start the pulse: C then charges on its own, and the output stays high until $V_C$ reaches ⅔$V_{CC}$, however briefly the button was pressed.',
        },
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 555 monostable produces 0.5 s pulses. A second trigger pulse arrives 0.2 s after the first. What does the output do?',
          choices: [
            'It goes low 0.5 s after the first trigger, as if the second had not happened',
            'It stays high until 0.5 s after the second trigger (0.7 s in all)',
            'It goes low immediately and starts a new pulse',
            'It goes low at 0.2 s',
          ],
          answer: 0,
          explain: 'The second trigger tries to set a flip-flop that is already set, so nothing changes and C keeps charging. The 555 is a non-retriggerable one-shot. (A short trigger is assumed: one still held low at 0.5 s would hold the output high until it is released.)',
        },
      },
      { type: 'text', md: '## The control pin' },
      {
        type: 'text',
        md:
          R`Pin 5 is the top of the divider, normally sitting at ⅔$V_{CC}$. Drive it from a voltage source $V_{CV}$ and the upper threshold becomes $V_{CV}$ and the lower one $V_{CV}/2$ (the bottom two resistors halve it). In the astable, the discharge from $V_{CV}$ to $V_{CV}/2$ still takes $0.693R_BC$, but the charging time changes: a lower control voltage means a shorter climb and a higher frequency. For example, at $V_{CC}$ = 9 V and $V_{CV}$ = 4.5 V the charge runs from 2.25 V to 4.5 V toward 9 V, so $t_H = (R_A + R_B)C\ln\frac{9 - 2.25}{9 - 4.5} = 0.405(R_A + R_B)C$ instead of $0.693(R_A + R_B)C$. The figure below shows what that does to the flasher from the first simulator.`,
      },
      { type: 'figure', svg: controlSvg(), caption: 'The flasher ($R_A$ = 10 kΩ, $R_B$ = 47 kΩ, C = 10 µF, 9 V) with and without a control voltage. Lowering pin 5 moves both thresholds down: the climb gets shorter, the fall takes exactly as long as before, and the frequency goes up.' },
      {
        type: 'text',
        md:
          'A voltage on the [[Control voltage (555)|CONTROL pin]] therefore turns the astable into a simple [[Voltage-controlled oscillator|voltage-controlled oscillator]] (sirens, tone sweeps) and the monostable into a pulse-width modulator: the pulse width follows the control voltage. When you do not use pin 5, decouple it with about 10 nF to ground so that noise on the supply cannot jitter the thresholds.',
      },
      {
        type: 'reveal',
        title: 'Why not just use a fixed resistor divider on pin 5?',
        md: 'You can: a resistor from pin 5 to ground pulls the upper threshold down, one to $V_{CC}$ pulls it up. The internal divider is part of the circuit, though, so the result depends on the chip’s internal resistors, which vary from chip to chip and between bipolar and CMOS versions. A low-impedance source such as an op-amp output sets the threshold exactly, whatever the chip.',
      },
      { type: 'text', md: '## Bipolar or CMOS?' },
      {
        type: 'compare',
        items: [
          { title: 'Bipolar: NE555, LM555', md: '* Supply 4.5 V to 16 V (18 V maximum)\n* Draws a few milliamps doing nothing, and a current spike of 100 mA or more at every output edge\n* Output sources or sinks about 200 mA; high level about 1.7 V below $V_{CC}$\n* Up to a few hundred kilohertz\n* Its threshold input current limits the total timing resistance to a few megohms' },
          { title: 'CMOS: TLC555, ICM7555, LMC555', md: '* Supply from about 2 V\n* Draws well under a milliamp; much smaller switching spikes\n* Output goes almost rail to rail but drives less current, especially when sourcing\n* Up to 1 MHz or more\n* Tiny input currents allow very large timing resistors and small capacitors' },
        ],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Decouple the bipolar 555',
        md: 'The current spike at every output edge of a bipolar 555 can upset logic on the same supply and even retrigger the 555 itself. Put a 100 nF ceramic capacitor right across pins 8 and 1, plus a larger electrolytic nearby if the output drives a heavy load. Dual (556) and quad (558) versions put several timers in one package.',
      },
      { type: 'text', md: '## Classic applications' },
      {
        type: 'steps',
        title: 'Four jobs for one chip',
        items: [
          { title: 'LED flasher', md: 'An astable at about 1 Hz with an LED and series resistor on pin 3. With C = 10 µF, $R_A$ = 10 kΩ and $R_B$ = 47 kΩ it blinks about 1.4 times per second — the circuit in the first simulator above.' },
          { title: 'Tone generator', md: 'An astable in the audio range (say $R_A$ = 1 kΩ, $R_B$ = 10 kΩ, C = 100 nF for about 690 Hz) drives a small loudspeaker through a series capacitor of 10 to 100 µF, which blocks the DC level. A second, slow 555 driving pin 5 of the first makes a warbling siren.' },
          { title: 'Missing-pulse detector', md: 'A monostable whose capacitor is discharged by a transistor on every incoming pulse. As long as pulses keep arriving faster than the timing period, C never reaches ⅔$V_{CC}$ and the output stays high; when one pulse is missing, the timing completes and the output drops — an alarm for a stopped fan or conveyor.' },
          { title: 'Pulse-width modulation', md: 'A fixed-frequency astable triggers a monostable whose pulse width follows the voltage on its CONTROL pin. The result is a [[Pulse-width modulation|PWM]] signal for dimming lamps or setting motor speed (see [Motor drivers](#lesson-motor-drivers)).' },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Relays and motors on pin 3',
        md: 'A relay coil or small motor stores energy in its inductance and kicks back with a high voltage when pin 3 switches it off. Always fit a diode across the coil (cathode to the positive side), and drive anything heavier than about 100 mA through a transistor or MOSFET rather than straight from the 555. [Protection and transients](#lesson-protection-transients) explains why.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the course books',
        md: 'Kleitz (Chapter 14) builds up from capacitor charging rates to the 555 astable and monostable with many worked designs. Scherz (sections 10.1 and 10.2) is the practical companion: the diode trick, CMOS versions, the control pin and a page of ready-made applications. Maini (10.1–10.2) and Sarkar (4.2–4.3) cover the three multivibrators and the 555 in both modes more briefly; Sarkar also shows the toggle flip-flop route to a 50 % duty cycle.',
      },
      {
        type: 'keypoints',
        items: [
          'Bistable: two stable states (a flip-flop). Monostable: one stable state, a trigger gives one timed pulse. Astable: none, it oscillates.',
          'An RC network takes $t = RC\\ln\\frac{V_F - V_{start}}{V_F - V_{end}}$ to move between two voltages; between ⅓ and ⅔ of the supply that is 0.693RC, from 0 to ⅔ it is 1.1RC.',
          'The 555 is a divider, two comparators, an SR flip-flop, a discharge transistor and an output stage. RESET overrides everything; CONTROL moves the thresholds.',
          'Astable: $t_H = 0.693(R_A + R_B)C$, $t_L = 0.693R_BC$, $f = 1.44/((R_A + 2R_B)C)$, duty cycle above 50 % unless a diode bypasses $R_B$.',
          'Monostable: $t_w = 1.1RC$, triggered by a short low-going pulse, not retriggerable.',
          'The frequency hardly depends on $V_{CC}$, because the thresholds scale with it. CMOS 555s run from lower supplies with far less current.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which multivibrator has **no** stable state?',
        choices: ['The astable', 'The monostable', 'The bistable', 'All of them have at least one'],
        answer: 0,
        explain: 'An astable never rests: each state ends by itself after a time set by the RC network, so it oscillates. A monostable has one stable state, a bistable (flip-flop) two.',
      },
      {
        type: 'numeric',
        q: 'A 555 astable has $R_A$ = 4.7 kΩ, $R_B$ = 22 kΩ and C = 1 µF. How long is the output high in each cycle (after the first)?',
        answer: 0.0185, unit: 's', tolerance: 0.02,
        calc: 'ln(2)*(4.7e3+22e3)*1e-6',
        explain: '$t_H = 0.693(R_A + R_B)C$ = 0.693 × 26.7 kΩ × 1 µF = **18.5 ms**. The low time is $0.693 × 22 kΩ × 1 µF$ = 15.2 ms.',
      },
      {
        type: 'numeric',
        q: 'A 555 astable without a diode has $R_A$ = 1 kΩ and $R_B$ = 47 kΩ. What is its duty cycle, in percent?',
        answer: 50.5, unit: '%', tolerance: 0.01,
        calc: '(1e3+47e3)/(1e3+2*47e3)*100',
        explain: '$D = (R_A + R_B)/(R_A + 2R_B)$ = 48/95 = **50.5 %**. A large $R_B$ brings the duty cycle close to 50 %, always from above.',
      },
      {
        type: 'tf',
        q: 'The frequency of a 555 astable (without the diode) changes a lot when its supply voltage drops from 12 V to 9 V.',
        answer: false,
        explain: 'The thresholds are fixed fractions (⅓ and ⅔) of the supply, so a lower supply means a slower charge toward lower thresholds, and the two effects cancel. The frequency stays almost the same.',
      },
      {
        type: 'order',
        q: 'Put one cycle of a running 555 astable in order, starting just after the output has gone high.',
        items: [
          'C charges through $R_A$ and $R_B$ toward $V_{CC}$',
          'The capacitor voltage passes ⅔$V_{CC}$ and the threshold comparator resets the flip-flop',
          'The output goes low and the discharge transistor turns on',
          'C discharges through $R_B$ into pin 7',
          'The capacitor voltage falls below ⅓$V_{CC}$ and the trigger comparator sets the flip-flop',
          'The output goes high and the discharge transistor turns off',
        ],
        explain: 'Charge through both resistors, reset at ⅔$V_{CC}$, discharge through $R_B$, set at ⅓$V_{CC}$, and round again.',
      },
      {
        type: 'match',
        q: 'Match each 555 pin with what it does.',
        pairs: [
          ['TRIG (2)', 'sets the flip-flop when it falls below ⅓$V_{CC}$'],
          ['THRES (6)', 'resets the flip-flop when it rises above ⅔$V_{CC}$'],
          ['DISCH (7)', 'shorts to ground to empty the timing capacitor'],
          ['CONT (5)', 'moves the thresholds when driven'],
          ['RESET (4)', 'forces the output low when taken low'],
        ],
        explain: 'Two comparators (pins 2 and 6) decide when the flip-flop changes, pin 7 is the discharge transistor’s collector, pin 5 is the top of the divider and pin 4 overrides everything.',
      },
      {
        type: 'multi',
        q: 'Which of these give a 555-based clock a duty cycle **below** 50 %? Select all that apply.',
        choices: [
          'A diode across $R_B$, with $R_A$ smaller than $R_B$',
          'An inverter after pin 3',
          'Making $R_B$ much larger than $R_A$',
          'Following the 555 with a toggle flip-flop',
        ],
        answer: [0, 1],
        explain: 'The diode lets C charge through $R_A$ alone, so a small $R_A$ gives a short high time. An inverter swaps high and low, turning 60 % into 40 %. A large $R_B$ only approaches 50 % from above, and a toggle flip-flop gives exactly 50 %.',
      },
      {
        type: 'numeric',
        q: 'A 555 monostable uses a 100 µF capacitor. What timing resistor gives a 10 s pulse?',
        answer: 91000, unit: 'Ω', tolerance: 0.02,
        calc: '10/(ln(3)*100e-6)',
        explain: '$R = t_w/(1.1C)$ = 10 s/(1.1 × 100 µF) = **91 kΩ** (91 kΩ is also an E24 value).',
      },
      {
        type: 'mcq',
        q: 'Why is the first high time of a 555 astable after switch-on longer than the others?',
        choices: [
          'The capacitor starts from 0 V instead of from ⅓$V_{CC}$',
          'The discharge transistor needs time to warm up',
          'The flip-flop starts in the reset state',
          'The control pin capacitor has to charge first',
        ],
        answer: 0,
        explain: 'Every later cycle starts at ⅓$V_{CC}$. The first one has to climb from 0 V to ⅔$V_{CC}$, which takes $1.1(R_A + R_B)C$ instead of $0.693(R_A + R_B)C$.',
      },
      { type: 'gen', exercise: 'timer555-astable' },
    ],
  });
})();
