/* Timing circuits — lesson: One-shots, clock oscillators and power-on reset */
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

  /** NOR + inverter one-shot (R = 47 kΩ, C = 10 nF) with its waveforms. */
  function gateMonoSvg() {
    const yg = 98, rail = 32;
    let b = '';
    const g1 = F.gate('nor', 176, yg, { h: 46 });
    const g2 = F.gate('not', 398, yg, { h: 36 });
    // trigger in
    b += S.L(113, g1.ins[0][1], g1.ins[0][0], g1.ins[0][1]) + S.term(110, g1.ins[0][1]) + note(110, g1.ins[0][1] - 13, 'trigger');
    // gate 1 → C → node X → gate 2 → Q
    const xX = 352;
    b += S.L(g1.out[0], yg, 262, yg) + S.cap(262, yg, 310, yg, { color: C.good }) + S.L(310, yg, 398, yg);
    b += lab(286, yg - 20, 'C', C.good) + note(286, yg + 30, '10 nF');
    b += S.L(xX - 46, rail, xX + 46, rail, { w: 2.2 }) + lab(xX + 54, rail + 4.5, '+V_{DD}', C.pos, 'start', 12.5);
    b += S.res(xX, rail, xX, yg, { color: C.analog }) + lab(xX + 14, 62, 'R', C.analog, 'start') + note(xX + 28, 62, '47 kΩ', 'start');
    b += S.dot(xX, yg) + S.dot(xX, rail) + lab(xX - 9, yg + 21, 'X', C.accent, 'end', 14);
    b += S.L(g2.out[0], yg, 536, yg) + S.term(539, yg) + lab(550, yg + 5, 'Q', C.digital, 'start', 14);
    // feedback
    b += S.dot(492, yg) + S.W([[492, yg], [492, 160], [140, 160], [140, g1.ins[1][1]], g1.ins[1]]);
    b += g1.svg + g2.svg;
    b += note(200, yg + 44, 'gate 1') + note(414, yg + 40, 'gate 2') + note(316, 180, 'Q holds gate 1 low until the timing ends');
    // waveforms
    const tau = 0.47, t0 = 0.1, tw = tau * LN2, te = t0 + tw;
    const pts = [[0, 1], [t0, 1], [t0, 0]];
    for (let k = 1; k <= 40; k++) pts.push([t0 + (tw * k) / 40, 1 - Math.exp(-(tw * k) / 40 / tau)]);
    for (let k = 0; k <= 40; k++) {
      const t = te + ((1.2 - te) * k) / 40;
      pts.push([t, 1 + 0.12 * Math.exp(-(t - te) / tau)]);
    }
    const T = F.timing({
      x: 152, y: 192, w: 420, t0: 0, t1: 1.2,
      rows: [
        { name: 'trigger', kind: 'd', ev: [[0, 0], [t0, 1], [t0 + 0.06, 0]], color: C.wire, nameColor: C.ink },
        { name: 'gate 1 output', kind: 'd', ev: [[0, 1], [t0, 0], [te, 1]], color: C.wire, nameColor: C.ink },
        { name: 'node X', kind: 'a', pts, color: C.accent, h: 80, gap: 20, lo: 0, hi: 1.25, levels: [{ v: 1, label: 'V_{DD}', color: C.muted, right: true }, { v: 0.5, label: 'V_{T} = ½V_{DD}', right: true }] },
        { name: 'Q', kind: 'd', ev: [[0, 0], [t0, 1], [te, 0]], color: C.digital },
      ],
      guides: [{ t: t0, a: 0, b: 3, down: 14 }, { t: te, a: 1, b: 3, down: 14 }],
    });
    b += T.svg;
    b += note(T.X(te) + 8, T.rows[2].Y(1.12) - 5, 'overshoot, caught by the input diodes', 'start');
    const yd = T.rows[3].bot + 16;
    b += F.dim(T.X(t0), T.X(te), yd, 't_{w} = 0.69RC = 0.33 ms', { color: C.digital, below: true, tick: 0 });
    const ya = yd + 34;
    b += S.L(152, ya, 572, ya, { color: C.muted, w: 1.3 });
    [0, 0.5, 1].forEach((t) => (b += S.L(T.X(t), ya, T.X(t), ya + 5, { color: C.muted, w: 1.3 }) + note(T.X(t), ya + 19, t ? t + ' ms' : '0')));
    return F.svg(700, ya + 30, 'A one-shot made from a NOR gate and an inverter, with its waveforms. The trigger drives one NOR input; the NOR output drives a 10 nanofarad capacitor whose other end, node X, has a 47 kilohm resistor to the supply and feeds the inverter; the inverter output Q goes back to the second NOR input. At the trigger the NOR output falls and drags node X to zero; X then charges back up, and when it passes half the supply after 0.33 milliseconds Q falls again. X then overshoots a little above the supply.', b);
  }

  /** How the pulse width of the gate one-shot moves with the gate threshold. */
  function thresholdSvg() {
    const tau = 0.47;
    const P = F.plot({
      x: 100, y: 38, w: 460, h: 210, x0: 0, x1: 1, y0: 0, y1: 1.05,
      yt: [{ v: 0, label: '0 V' }, { v: 0.3, label: '0.3V_{DD}' }, { v: 0.5, label: '0.5V_{DD}' }, { v: 0.7, label: '0.7V_{DD}' }, { v: 1, label: 'V_{DD}' }],
      xt: [0, 0.2, 0.4, 0.6, 0.8, 1], xlabel: 'time after the trigger (ms)', ylabel: 'voltage at node X', grid: false,
    });
    let b = '<rect x="' + P.X(0) + '" y="' + P.Y(0.7) + '" width="460" height="' + (P.Y(0.3) - P.Y(0.7)) + '" style="fill:' + C.warn + ';opacity:0.12"/>';
    b += P.svg + P.hline(1, { color: C.muted }) + P.hline(0.3) + P.hline(0.7) + P.hline(0.5, { color: C.muted });
    b += P.curve((t) => 1 - Math.exp(-t / tau), { color: C.accent, w: 2.8 });
    [[0.3, '0.17 ms'], [0.5, 'typical: 0.33 ms'], [0.7, '0.57 ms']].forEach(([v, txt]) => {
      const t = tau * Math.log(1 / (1 - v));
      b += P.vline(t, { from: 0, to: v }) + P.dot(t, v, v === 0.5 ? C.accent : C.warn) + lab(P.X(t) - 9, P.Y(v) - 8, txt, v === 0.5 ? C.accent : C.warn, 'end', 12.5);
    });
    b += note(P.X(0.985), P.Y(0.25), 'an ordinary CMOS gate', 'end') + note(P.X(0.985), P.Y(0.25) + 16, 'may switch anywhere', 'end') + note(P.X(0.985), P.Y(0.25) + 32, 'in the shaded band', 'end');
    return F.svg(600, 300, 'Plot of the voltage at node X against time for R = 47 kilohms and C = 10 nanofarads, rising toward the supply. It reaches 30 percent of the supply after 0.17 milliseconds, 50 percent after 0.33 milliseconds and 70 percent after 0.57 milliseconds, so the pulse width depends on where in that band the gate switches.', b);
  }

  /** Two one-shots in a row: the first sets the delay, the second the width. */
  function delaySvg() {
    let b = '';
    const yb = 46;
    b += S.term(92, yb) + note(92, yb - 13, 'event') + S.arrow(95, yb, 168, yb, { color: C.wire });
    b += F.box(168, yb - 24, 136, 48, 'one-shot 1', 'width t_{w1}') + S.arrow(304, yb, 388, yb, { color: C.wire }) + lab(346, yb - 9, 'Q_{1}', C.analog) + note(346, yb + 19, 'falling edge');
    b += F.box(388, yb - 24, 136, 48, 'one-shot 2', 'width t_{w2}') + S.L(524, yb, 586, yb) + S.term(589, yb) + lab(589, yb - 12, 'Q_{2}', C.digital);
    const T = F.timing({
      x: 150, y: 86, w: 440, t0: 0, t1: 10,
      rows: [
        { name: 'event', kind: 'd', ev: [[0, 0], [1, 1], [1.4, 0]], color: C.wire, nameColor: C.ink },
        { name: 'Q_{1}', kind: 'd', ev: [[0, 0], [1, 1], [5, 0]], color: C.analog },
        { name: 'Q_{2}', kind: 'd', ev: [[0, 0], [5, 1], [7, 0]], color: C.digital, gap: 40 },
      ],
      guides: [{ t: 1, a: 0, b: 1, down: 26 }, { t: 5, a: 1, b: 2, down: 26 }, { t: 7, a: 2, b: 2, down: 26 }],
    });
    b += T.svg;
    b += F.dim(T.X(1), T.X(5), T.rows[1].bot + 14, 'delay = t_{w1}', { color: C.analog, below: true, tick: 0 });
    b += F.dim(T.X(5), T.X(7), T.rows[2].bot + 14, 'pulse = t_{w2}', { color: C.digital, below: true, tick: 0 });
    return F.svg(680, T.rows[2].bot + 42, 'Two one-shots in a row and their waveforms. The event triggers one-shot 1, whose output Q1 stays high for the time tw1; the falling edge of Q1 triggers one-shot 2, so the output pulse Q2 starts tw1 after the event and lasts tw2.', b);
  }

  /** The stalled-fan alarm of the example: tach pulses every 2 ms, a retriggerable one-shot set to 3 ms. */
  function fanSvg() {
    const pulses = [0, 2, 4, 6, 10, 12, 14];
    const ev = [[0, 0]];
    pulses.forEach((t) => ev.push([t, 1], [t + 0.3, 0]));
    const pts = [[-1, 0]];
    pulses.forEach((t, i) => {
      const next = i < pulses.length - 1 ? pulses[i + 1] : 15;
      pts.push([t, 0]);
      if (next - t > 3) pts.push([t + 3, 3], [t + 3, 0]);
      else pts.push([next, next - t]);
    });
    const T = F.timing({
      x: 150, y: 6, w: 480, t0: -1, t1: 15,
      rows: [
        { name: 'tach pulses', kind: 'd', ev, color: C.wire, nameColor: C.ink, gap: 22 },
        { kind: 'a', pts, color: C.analog, h: 62, gap: 36, lo: 0, hi: 3.3, title: 'time since the last pulse', levels: [{ v: 3, label: 't_{w} = 3 ms', right: true }] },
        { name: 'Q', kind: 'd', ev: [[0, 0], [0, 1], [9, 0], [10, 1]], color: C.digital, gap: 22 },
      ],
      guides: [{ t: 9, a: 1, b: 2, down: 40 }, { t: 8, a: 0, b: 2, down: 40, color: C.bad }, { t: 6, a: 0, b: 2, down: 18 }],
      shade: [{ t0: 9, t1: 10, a: 2, b: 2, color: C.bad, opacity: 0.16 }],
    });
    let b = T.svg;
    // the missing pulse, as a dashed outline
    const r0 = T.rows[0];
    b += S.path('M' + T.X(8) + ' ' + r0.bot + ' V' + r0.top + ' H' + T.X(8.3) + ' V' + r0.bot, { color: C.bad, w: 1.8, dash: '4 3' }) + lab(T.X(8.15), r0.top - 7, 'missing', C.bad, 'middle', 12.5);
    const y1 = T.rows[2].bot + 14;
    b += F.dim(T.X(6), T.X(9), y1, '3 ms', { color: C.analog, below: true, tick: 0, labelDx: -18 });
    b += F.dim(T.X(8), T.X(9), y1 + 24, '', { color: C.bad, tick: 0 }) + lab(T.X(9) + 8, y1 + 28, 'Q falls 1 ms after the pulse was due', C.bad, 'start', 12.5);
    const ya = y1 + 46;
    b += S.L(150, ya, 630, ya, { color: C.muted, w: 1.3 });
    for (let t = 0; t <= 14; t += 2) b += S.L(T.X(t), ya, T.X(t), ya + 5, { color: C.muted, w: 1.3 }) + note(T.X(t), ya + 19, String(t));
    b += note(640, ya + 19, 'ms', 'start');
    return F.svg(730, ya + 30, 'Timing of the stalled-fan alarm. Tach pulses arrive every 2 milliseconds and restart a 3 millisecond timer each time, so the timer never runs out and Q stays high. The pulse due at 8 milliseconds is missing: the timer started at 6 milliseconds runs out at 9 milliseconds and Q falls, 1 millisecond after the missing pulse was due. The next pulse at 10 milliseconds takes Q high again.', b);
  }

  /** Crystal symbol on a horizontal line between x1 and x2. */
  function xtal(x1, x2, y, o = {}) {
    const m = (x1 + x2) / 2;
    return S.L(x1, y, m - 15, y) + S.L(m + 15, y, x2, y) + S.L(m - 15, y - 16, m - 15, y + 16, { w: 2.6, color: C.ink }) + S.L(m + 15, y - 16, m + 15, y + 16, { w: 2.6, color: C.ink }) +
      S.rect(m - 9, y - 19, 18, 38, { color: C.accent, w: 2.2, fill: C.panel }) + (o.label === false ? '' : lab(m, y + 38, 'crystal', C.accent));
  }

  /** Pierce crystal oscillator with an unbuffered inverter and a buffer. */
  function pierceSvg() {
    const y = 112, yx = 204;
    const xa = 150, xo = 340, xb = 452;
    let b = '';
    const u1 = F.inv(244, y, { w: 46, h: 40 });
    b += S.L(xa, y, 244, y) + u1.svg + note(268, y + 38, '74HCU04');
    b += S.L(u1.out[0], y, xo, y);
    // feedback resistor
    b += S.W([[xa, y], [xa, 52], [206, 52]]) + S.res(206, 52, 276, 52, { color: C.analog }) + S.W([[276, 52], [xo, 52], [xo, y]]);
    b += lab(241, 34, 'R_{F} = 1 MΩ', C.analog);
    // series resistor to node B
    b += S.res(xo, y, xb, y, { color: C.analog }) + lab((xo + xb) / 2, y - 16, 'R_{S}', C.analog);
    // crystal between A and B (lower branch)
    b += S.L(xa, y, xa, yx) + S.L(xb, y, xb, yx) + xtal(xa, xb, yx);
    // load capacitors
    b += S.cap(xa, yx, xa, yx + 50, { color: C.good }) + S.gnd(xa, yx + 58) + lab(xa - 16, yx + 30, 'C_{1}', C.good, 'end');
    b += S.cap(xb, yx, xb, yx + 50, { color: C.good }) + S.gnd(xb, yx + 58) + lab(xb + 16, yx + 30, 'C_{2}', C.good, 'start');
    // buffer
    const u2 = F.inv(512, y, { schmitt: true });
    b += S.L(xb, y, 512, y) + u2.svg + note(532, y + 36, 'buffer');
    b += S.L(u2.out[0], y, 614, y) + S.term(617, y) + lab(617, y - 13, 'clock', C.digital);
    b += S.dot(xa, y) + S.dot(xo, y) + S.dot(xb, y) + S.dot(xa, yx) + S.dot(xb, yx);
    b += lab(xa - 10, y - 9, 'A', C.accent, 'end', 14) + lab(xb + 8, y - 9, 'B', C.accent, 'start', 14);
    return F.svg(700, 284, 'Pierce crystal oscillator: an unbuffered inverter with a 1 megohm resistor from its output back to its input; the output feeds a series resistor RS to node B; the crystal connects node A (the inverter input) to node B; capacitors C1 and C2 go from A and B to ground; node B also drives a Schmitt buffer that delivers the clock.', b);
  }

  /** The load the crystal sees: C1 and C2 in series, plus the strays. */
  function loadCapSvg() {
    let b = lab(176, 22, 'On the board', C.ink, 'middle', 14) + lab(524, 22, 'What the crystal sees', C.ink, 'middle', 14) + S.L(350, 12, 350, 244, { color: C.line, w: 1.2 });
    // left: as wired
    const xa = 96, xb = 256, y = 116;
    b += xtal(xa, xb, y, { label: false });
    b += S.W([[xa, y], [xa, 66], [164, 66]], { color: C.muted, dash: '5 4' }) + S.cap(164, 66, 188, 66, { color: C.muted }) + S.W([[188, 66], [xb, 66], [xb, y]], { color: C.muted, dash: '5 4' });
    b += note(176, 47, 'strays ≈ 4 pF');
    b += S.cap(xa, y, xa, y + 56, { color: C.good }) + S.gnd(xa, y + 64) + lab(xa - 16, y + 28, 'C_{1}', C.good, 'end') + note(xa - 16, y + 44, '27 pF', 'end');
    b += S.cap(xb, y, xb, y + 56, { color: C.good }) + S.gnd(xb, y + 64) + lab(xb + 16, y + 28, 'C_{2}', C.good, 'start') + note(xb + 16, y + 44, '27 pF', 'start');
    b += S.dot(xa, y) + S.dot(xb, y);
    b += note(176, 222, 'the two grounds are one node, so C_{1} and C_{2}') + note(176, 238, 'are in series across the crystal');
    // right: the same network redrawn
    const xl = 420, xr = 628;
    b += xtal(xl, xr, 62, { label: false });
    b += S.W([[xl, 62], [xl, 172]]) + S.W([[xr, 62], [xr, 172]]);
    b += S.L(xl, 122, 512, 122, { color: C.muted }) + S.cap(512, 122, 536, 122, { color: C.muted }) + S.L(536, 122, xr, 122, { color: C.muted }) + note(548, 112, 'strays, 4 pF', 'start');
    b += S.L(xl, 172, 462, 172) + S.cap(462, 172, 486, 172, { color: C.good }) + S.L(486, 172, 562, 172) + S.cap(562, 172, 586, 172, { color: C.good }) + S.L(586, 172, xr, 172);
    b += lab(474, 201, '27 pF', C.good, 'middle', 12.5) + lab(574, 201, '27 pF', C.good, 'middle', 12.5) + note(524, 201, 'in series');
    b += S.dot(xl, 122) + S.dot(xr, 122);
    b += lab(524, 226, 'C_{L} = 13.5 pF + 4 pF = 17.5 pF', C.accent, 'middle', 13.5) + note(524, 243, 'close to the 18 pF the crystal was cut for');
    return F.svg(700, 254, 'Two drawings of the load on a crystal. On the board, 27 picofarad capacitors C1 and C2 go from each end of the crystal to ground, and about 4 picofarads of stray capacitance lies across it. Redrawn, the two capacitors are in series across the crystal, 13.5 picofarads, in parallel with the 4 picofarads of strays: 17.5 picofarads in all, close to the 18 picofarads the crystal was cut for.', b);
  }

  /** How far a clock built on each kind of oscillator can be out after one day (logarithmic scale). */
  function accuracySvg() {
    const x0 = 286, x1 = 640, top = 52;
    const day = 86400;
    const X = (s) => x0 + (Math.log10(s) / Math.log10(day)) * (x1 - x0);
    const rows = [
      ['Quartz crystal', '±20 ppm', [20e-6 * day], '1.7 s', C.accent],
      ['Ceramic resonator', '±0.5 %', [0.005 * day], '7 min', C.good],
      ['RC oscillator inside a microcontroller', '±1 to 2 %', [0.01 * day, 0.02 * day], '14 to 29 min', C.analog],
      ['Schmitt-trigger RC oscillator', '±20 %', [0.2 * day], '4.8 h', C.bad],
    ];
    const pitch = 46;
    const yb = top + rows.length * pitch;
    let b = lab(x0, 24, 'possible error of a clock after one day', C.muted, 'start', 12.5);
    [[1, '1 s'], [10, '10 s'], [60, '1 min'], [600, '10 min'], [3600, '1 h'], [36000, '10 h']].forEach(([s, t]) => {
      b += S.L(X(s), top - 8, X(s), yb, { color: C.grid, w: 1.2 }) + S.L(X(s), yb, X(s), yb + 5, { color: C.muted, w: 1.3 }) + note(X(s), yb + 20, t);
    });
    b += S.L(x0, yb, x1, yb, { color: C.ink, w: 1.6 });
    rows.forEach(([name, tol, v, txt, col], i) => {
      const y = top + i * pitch + pitch / 2 - 6;
      b += lab(x0 - 16, y - 2, name, C.ink, 'end') + note(x0 - 16, y + 14, tol, 'end');
      if (v.length > 1) b += S.L(X(v[0]), y, X(v[1]), y, { color: col, w: 5 });
      v.forEach((s) => (b += '<circle cx="' + X(s).toFixed(1) + '" cy="' + y + '" r="6" style="fill:' + col + ';stroke:' + C.bg + ';stroke-width:1.5"/>'));
      b += lab(X(v[v.length - 1]) + 12, y + 4.5, txt, col, 'start');
    });
    return F.svg(700, yb + 34, 'Chart on a logarithmic time scale of how far a clock can drift in one day. A quartz crystal at 20 parts per million: 1.7 seconds. A ceramic resonator at half a percent: 7 minutes. The RC oscillator inside a microcontroller at 1 to 2 percent: 14 to 29 minutes. A Schmitt-trigger RC oscillator at 20 percent: 4.8 hours.', b);
  }

  /** A D flip-flop box. Returns {svg, d, clk, q}. */
  function dff(x, y, name) {
    const w = 84, h = 92;
    const c = F.chip(x, y, w, h, { name, nameSize: 13, nameY: 84, len: 0, left: [{ y: 26, label: 'D' }, { y: 66, clk: true }], right: [{ y: 26, label: 'Q' }] });
    return { svg: c.svg, d: [x, y + 26], clk: [x, y + 66], q: [x + w, y + 26] };
  }

  /** Two flip-flops and a gate: one pulse, one clock period wide, per press. */
  function pulserSvg() {
    let b = '';
    const f1 = dff(170, 44, 'flip-flop 1'), f2 = dff(340, 44, 'flip-flop 2');
    const g = F.gate('and', 508, 70, { h: 46, inBubbles: [1] });
    b += S.term(92, f1.d[1]) + S.L(95, f1.d[1], f1.d[0], f1.d[1]) + lab(92, f1.d[1] - 13, 'button', C.analog) + note(92, f1.d[1] + 22, '(debounced)');
    b += S.L(f1.q[0], f1.q[1], f2.d[0], f2.d[1]) + lab(282, f1.q[1] + 20, 'Q_{1}', C.digital);
    b += S.dot(300, 70) + S.W([[300, 70], [300, 22], [478, 22], [478, g.ins[0][1]], g.ins[0]]);
    b += S.W([f2.q, [456, 70], [456, g.ins[1][1]], g.ins[1]]) + lab(444, 70 + 20, 'Q_{2}', C.digital);
    b += S.L(g.out[0], 70, 616, 70) + S.term(619, 70) + lab(619, 57, 'pulse', C.good) + note(586, 114, 'Q_{1} AND NOT Q_{2}');
    b += S.term(92, 164) + lab(92, 151, 'clock') + S.W([[95, 164], [318, 164], [318, f2.clk[1]], f2.clk]) + S.W([[148, 164], [148, f1.clk[1]], f1.clk]) + S.dot(148, 164);
    b += f1.svg + f2.svg + g.svg;
    const ck = [[0, 0]];
    for (let k = 1; k <= 8; k++) ck.push([k, 1], [k + 0.5, 0]);
    const T = F.timing({
      x: 150, y: 184, w: 470, t0: 0.5, t1: 9,
      rows: [
        { name: 'clock', kind: 'd', ev: ck, color: C.wire, nameColor: C.ink, h: 22, gap: 14 },
        { name: 'button', kind: 'd', ev: [[0, 0], [2.3, 1], [6.4, 0]], color: C.analog, h: 22, gap: 14 },
        { name: 'Q_{1}', kind: 'd', ev: [[0, 0], [3, 1], [7, 0]], color: C.digital, h: 22, gap: 14 },
        { name: 'Q_{2}', kind: 'd', ev: [[0, 0], [4, 1], [8, 0]], color: C.digital, h: 22, gap: 14 },
        { name: 'pulse', kind: 'd', ev: [[0, 0], [3, 1], [4, 0]], color: C.good, h: 22, gap: 14 },
      ],
      guides: [{ t: 3, a: 0, b: 4, down: 12 }, { t: 4, a: 0, b: 4, down: 12 }, { t: 7, a: 0, b: 3 }, { t: 8, a: 0, b: 3 }],
    });
    b += T.svg;
    b += F.dim(T.X(3), T.X(4), T.rows[4].bot + 14, '', { color: C.good, tick: 0 }) + lab(T.X(4) + 10, T.rows[4].bot + 18.5, 'exactly one clock period', C.good, 'start', 12.5);
    return F.svg(700, T.rows[4].bot + 34, 'A single-pulse generator and its waveforms. The debounced button feeds the D input of flip-flop 1, whose output Q1 feeds flip-flop 2; both are clocked by the system clock. An AND gate with its second input inverted combines Q1 and Q2. After the button goes high, Q1 rises on the next clock edge and Q2 one period later; the pulse output is high only in between, for exactly one clock period. Releasing the button gives no pulse.', b);
  }

  /** RC + Schmitt power-on reset with the optional diode. */
  function porSvg() {
    const rail = 36, xr = 116, xd = 178, yn = 146;
    let b = S.L(66, rail, 420, rail, { w: 2.2 }) + lab(66, rail - 9, '+V_{DD}', C.pos, 'start', 12.5);
    b += S.res(xr, rail, xr, 122, { color: C.analog }) + lab(xr - 14, 84, 'R', C.analog, 'end', 14);
    b += S.diode(xd, 122, xd, 56, { color: C.warn }) + S.L(xd, 56, xd, rail, { color: C.warn }) + S.W([[xd, 122], [xd, yn], [xr, yn]], { color: C.warn });
    b += lab(xd + 18, 82, 'optional', C.warn, 'start', 12.5) + lab(xd + 18, 98, 'diode', C.warn, 'start', 12.5);
    b += S.L(xr, 122, xr, yn);
    b += S.cap(xr, yn, xr, yn + 56, { color: C.good }) + S.gnd(xr, yn + 64) + lab(xr - 16, yn + 33, 'C', C.good, 'end', 14);
    const g1 = F.inv(258, yn, { schmitt: true }), g2 = F.inv(346, yn, { schmitt: true });
    b += S.L(xr, yn, 258, yn) + g1.svg + S.L(g1.out[0], yn, 346, yn) + g2.svg + S.L(g2.out[0], yn, 452, yn) + S.term(455, yn);
    b += S.dot(xr, yn) + S.dot(xr, rail) + S.dot(xd, rail) + S.dot(xd, yn);
    b += note(326, yn + 38, '74HC14 × 2') + lab(466, yn + 5, '~{RESET}', C.digital, 'start', 14);
    b += note(466, yn + 24, 'active low; with one inverter', 'start') + note(466, yn + 40, 'it is active high', 'start');
    return F.svg(680, 226, 'Power-on reset: resistor R from the supply charges capacitor C; an optional diode across R, pointing toward the supply, empties C when the supply is switched off; two Schmitt inverters in series square up the capacitor voltage into an active-low RESET signal.', b);
  }

  EL.lesson({
    id: 'monostables-clocks',
    subcategory: 'sequential',
    title: 'One-shots, clock oscillators and power-on reset',
    summary: 'The timing helpers every digital system needs: one-shots built from gates and integrated (74121, 74123), retriggerable and not; Schmitt-trigger RC oscillators and crystal oscillators with their load capacitors and clock buffers; single-pulse generators; and power-on reset with an RC network, a diode or a supervisor IC.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Explain how a gate one-shot and an integrated one-shot set their pulse width, and calculate it from R and C',
      'Tell retriggerable and non-retriggerable one-shots apart and choose the right one for a pulse stretcher, a delay or a missing-pulse detector',
      'Derive the frequency of a Schmitt-trigger RC oscillator from its two thresholds',
      'Describe a Pierce crystal oscillator and choose its load capacitors',
      'Design an RC power-on reset, recognize where it fails, and say when a supervisor IC is needed',
    ],
    references: [
      { book: 'kleitz', where: 'Chapter 11, Practical Considerations for Digital Design (11-2 Automatic Reset, 11-3 Schmitt Trigger ICs); Chapter 14, Multivibrators and the 555 Timer (14-4 Monostable Multivibrators, 14-5 Integrated-Circuit Monostable Multivibrators, 14-6 Retriggerable Monostable Multivibrators, 14-9 Crystal Oscillators)' },
      { book: 'scherz', where: 'Chapter 10, Oscillators and Timers (10.6 Crystal Oscillators, 10.7 Microcontroller Oscillators); Chapter 12, Digital Electronics (12.6.7 Digital Clock Generators and Single-Pulse Generators, 12.6.8 Automatic Power-Up Clear (Reset) Circuits)' },
      { book: 'maini', where: 'Chapter 10, Flip-Flops and Related Devices (10.2 Integrated Circuit (IC) Multivibrators)' },
      { book: 'sarkar', where: 'Chapter 4, Timing Circuit (4.4 Monostable Multivibrator Using Logic Gate)' },
    ],
    tags: ['one-shot', 'monostable', 'retriggerable', '74121', '74123', 'schmitt trigger', 'oscillator', 'crystal', 'pierce', 'clock', 'power-on reset', 'brown-out', 'supervisor'],
    blocks: [
      {
        type: 'text',
        md:
          'Flip-flops and counters do their work on clock edges, but three jobs come before any of that. Something has to **make the clock**. Something has to **hold everything in reset** while the power comes up, because flip-flops wake up in random states. And now and then something has to turn a brief event into a pulse of a **known length**: a button press into a 50 ms beep, a stray glitch into a flash long enough to see.\n\n' +
          'All three are timing circuits of the kind met in [Multivibrators and the 555 timer](#lesson-multivibrators-555): a capacitor fills through a resistor until its voltage crosses a threshold. The difference here is that the threshold is usually a logic gate’s own input — often a [[Schmitt trigger]] — so a few gates, one resistor and one capacitor are enough. When the timing must be precise, a quartz crystal takes over from the RC network; when the reset must be reliable, a small supervisor chip takes over from the capacitor.',
      },
      { type: 'text', md: '## A one-shot from two gates' },
      {
        type: 'text',
        md:
          R`A [[Monostable multivibrator|one-shot]] needs a state it can leave for a while and a timer to bring it back. Two CMOS gates and an RC pair do it. At rest, R holds node X at $V_{DD}$, so gate 2’s output Q is low; with the trigger also low, the NOR’s output is high and the capacitor has $V_{DD}$ on both plates — no voltage across it.` + '\n\n' +
          R`A short high pulse on the trigger drives the NOR output low. A capacitor’s voltage cannot change instantly, so node X is dragged down to 0 V with it, gate 2 sees a low input and Q goes high. Q is fed back to the NOR, so gate 1 now stays low even after the trigger has gone. Meanwhile R charges C and X climbs back toward $V_{DD}$; when it crosses the inverter’s switching threshold $V_T$, Q falls, gate 1 goes high again, and the circuit is back at rest.`,
      },
      { type: 'figure', svg: gateMonoSvg(), caption: 'A one-shot from a NOR gate and an inverter, drawn for R = 47 kΩ and C = 10 nF. The trigger pulls node X to 0 V through C; Q stays high while R charges X back up to the inverter’s threshold.' },
      {
        type: 'formula',
        tex: R`t_w = RC\,\ln\frac{V_{DD}}{V_{DD} - V_T} \;\approx\; 0.69\,RC \quad\text{for } V_T = V_{DD}/2`,
        caption: 'Pulse width of the gate one-shot: X charges from 0 V toward $V_{DD}$ until it reaches $V_T$',
        where: [
          ['t_w', 'width of the output pulse'],
          ['R, C', 'the timing resistor and capacitor'],
          ['V_T', 'the switching threshold of gate 2 (about half the supply for CMOS)'],
        ],
      },
      {
        type: 'text',
        md:
          R`The weak point is $V_T$. An ordinary CMOS gate may switch anywhere from about 30 % to 70 % of the supply, and with R = 47 kΩ and C = 10 nF that moves the width from 0.17 ms to 0.57 ms — the typical 0.33 ms is only a guess for the chip in your hand. The circuit also needs time to **recover**: after the pulse, X overshoots above $V_{DD}$ (the input protection diodes catch it) and C must settle before the next trigger gives a full-length pulse. Gate one-shots are fine for rough delays and for stretching glitches; for anything better, use a chip designed for the job.`,
      },
      { type: 'figure', svg: thresholdSvg(), caption: 'The same charging curve, read at three thresholds. The curve flattens as it climbs, so a gate that switches a little higher gives a pulse that is a lot longer: from 0.17 ms to 0.57 ms with the same R and C.' },
      { type: 'text', md: '## Integrated one-shots: the 74121 and the 74123' },
      {
        type: 'text',
        md:
          R`An IC one-shot keeps its threshold inside the chip, where it is trimmed and compensated, so the width depends almost only on the external R and C. Two classic families show the two kinds:` + '\n\n' +
          R`* The **74121** is **non-retriggerable**. Its width is $t_w = RC\ln 2 \approx 0.7RC$, with R either the internal 2 kΩ resistor or an external one of roughly 1.4 kΩ to 40 kΩ, and C anything from a few picofarads to hundreds of microfarads. It fires on a falling edge at an A input or a rising edge at the B input, which has a Schmitt trigger so slow edges work too. A trigger that arrives while the pulse is running is ignored.` + '\n' +
          R`* The **74123** (two in a package) is [[Retriggerable monostable|retriggerable]] and has a **clear** input that ends the pulse at once. Every new trigger during the pulse restarts the timing, so a train of $n$ triggers spaced $T$ apart (with $T < t_w$) gives one long pulse of $(n - 1)T + t_w$. The datasheet of the standard TTL part gives $t_w \approx 0.28\,R\,C\,(1 + 700/R)$ for C above 1 nF, R in ohms. The LS and HC versions of the same chip use other constants (about 0.45 for a typical 74HC123 at 5 V), and manufacturers differ, so always take the formula from the datasheet of the exact part.`,
      },
      {
        type: 'sim',
        id: 'oneshot-retrigger',
        params: { pattern: 'fast', tw: 1.2 },
        caption: 'The same trigger train drives a non-retriggerable and a retriggerable one-shot, both set to $t_w$ = 1.2 ms. Try **Missing pulse**: the retriggerable one stays high while the pulses keep coming and drops out when one is missing.',
      },
      {
        type: 'table',
        caption: 'What each kind is good for',
        head: ['Job', 'Kind', 'How'],
        rows: [
          ['Pulse stretcher', 'either', 'A 50 ns glitch becomes a 100 ms flash on an LED, long enough to see'],
          ['Delay', 'non-retriggerable', 'The falling edge of a first one-shot triggers a second: the second pulse starts $t_{w1}$ after the event'],
          ['Pulse of fixed width', 'non-retriggerable', 'Every trigger gives exactly one pulse of $t_w$, however long or short the trigger was'],
          ['Missing-pulse detector', 'retriggerable', '$t_w$ a little longer than the expected spacing: Q stays high while pulses keep arriving and falls when one is missing'],
          ['Activity timeout', 'retriggerable', 'A backlight that stays on until nobody has pressed a key for 10 s'],
        ],
      },
      { type: 'figure', svg: delaySvg(), caption: 'A delay from two one-shots. The first only measures out the waiting time; its falling edge fires the second, which makes the pulse that is wanted.' },
      {
        type: 'example',
        title: 'A stalled-fan alarm',
        problem: 'A fan’s tachometer gives one pulse every 2 ms at full speed. A 74123 should hold its Q output high while the fan turns and let it fall if a pulse is missing. With C = 1 µF, choose R for $t_w$ of about 3 ms.',
        steps: [
          'The width must be longer than the normal spacing (2 ms) but shorter than two spacings (4 ms), so 3 ms is a sensible middle.',
          R`From $t_w = 0.28RC(1 + 700/R) = 0.28C(R + 700)$: $R + 700$ = 3 ms / (0.28 × 1 µF) = 10,714 Ω, so R ≈ 10.0 kΩ.`,
          R`Check with R = 10 kΩ: $t_w$ = 0.28 × 10 kΩ × 1 µF × (1 + 0.07) = **3.0 ms**.`,
          'Each tacho pulse retriggers the one-shot 2 ms into its 3 ms timing, so Q never falls while the fan runs. One missing pulse lets the timing finish 3 ms after the last one.',
        ],
        answer: 'R = 10 kΩ with C = 1 µF gives about 3 ms; Q falls about 1 ms after the moment the next pulse should have come.',
      },
      { type: 'figure', svg: fanSvg(), caption: 'The alarm of the example. Every tach pulse restarts the 3 ms timing before it can run out. When the pulse due at 8 ms does not come, the timing started at 6 ms runs to its end and Q falls at 9 ms.' },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 74121 uses an external R = 22 kΩ and C = 47 nF. How wide is its output pulse, in µs?',
          answer: 717, unit: 'µs', tolerance: 0.02,
          calc: 'ln(2)*22e3*47e-9',
          explain: '$t_w = RC\\ln 2$ = 0.693 × 22 kΩ × 47 nF = **717 µs**. The 74121 is non-retriggerable, so a second trigger within those 717 µs is ignored.',
        },
      },
      { type: 'text', md: '## A clock from one Schmitt inverter' },
      {
        type: 'text',
        md:
          R`A Schmitt-trigger inverter such as the 74HC14 has two input thresholds: the output goes low when the input rises past $V_{T+}$ and high again only when it falls below $V_{T-}$. Put a resistor from its output back to its input and a capacitor from the input to ground and it oscillates on its own — a [[Relaxation oscillator|relaxation oscillator]] made from one gate.` + '\n\n' +
          R`While the output is high (at $V_{DD}$), R charges C upward from $V_{T-}$ toward $V_{DD}$; at $V_{T+}$ the output snaps low. Now R discharges C from $V_{T+}$ toward 0 V; at $V_{T-}$ the output snaps high and the cycle repeats. Each half is the RC formula from the 555 lesson with its own start, end and final voltage:`,
      },
      {
        type: 'formula',
        tex: R`t_H = R\,C\,\ln\frac{V_{DD} - V_{T-}}{V_{DD} - V_{T+}}, \qquad t_L = R\,C\,\ln\frac{V_{T+}}{V_{T-}}, \qquad f = \frac{1}{t_H + t_L}`,
        caption: 'Schmitt-trigger RC oscillator (output swinging rail to rail)',
        where: [
          ['V_{T+}, V_{T-}', 'the upper and lower input thresholds of the Schmitt inverter'],
          ['t_H, t_L', 'time with the output high (C charging) and low (C discharging)'],
          ['R, C', 'feedback resistor and timing capacitor'],
        ],
      },
      {
        type: 'example',
        title: 'A 74HC14 clock at 5 V',
        problem: 'A 74HC14 at 5 V has typical thresholds $V_{T+}$ = 2.6 V and $V_{T-}$ = 1.6 V. With R = 10 kΩ and C = 100 nF, find the frequency and duty cycle.',
        steps: [
          'RC = 10 kΩ × 100 nF = 1 ms.',
          R`$t_H$ = 1 ms × ln((5 − 1.6)/(5 − 2.6)) = 1 ms × ln(1.417) = **348 µs**.`,
          R`$t_L$ = 1 ms × ln(2.6/1.6) = 1 ms × ln(1.625) = **486 µs**.`,
          'T = 834 µs, so f = **1.20 kHz** and the duty cycle is 348/834 = **42 %**.',
        ],
        answer: 'About 1.2 kHz at 42 % duty. The thresholds vary from chip to chip and with supply voltage, so expect the frequency to be off by 20 % or more; trim R if it matters.',
      },
      {
        type: 'keys',
        title: 'On the calculator: the frequency in one line',
        unit: 'Hz',
        calc: '1/(10e3*100e-9*(ln((5-1.6)/(5-2.6))+ln(2.6/1.6)))',
        caption: 'Add the two logarithms first, multiply by RC to get the period, then take the reciprocal.',
      },
      {
        type: 'sim',
        id: 'schmitt-clock',
        params: { R: 10000, C: 100e-9, vdd: 5, spread: 'typ' },
        caption: 'The example circuit. Watch $V_C$ bounce between the two thresholds while the dot runs around the hysteresis loop. Switch the thresholds to the low or high end of the datasheet range to see how far the frequency can wander.',
      },
      {
        type: 'text',
        md:
          'Two ordinary inverters with an RC network make the other classic CMOS astable (with a series resistor into the first input, about $f \\approx 1/(2.2RC)$), and the 555 is the tool of choice when the frequency must not depend on the gate. All of them are good to a few percent at best. Anything that keeps time — a serial link, a real-time clock, a frequency counter — needs a crystal.',
      },
      { type: 'text', md: '## Crystal oscillators' },
      {
        type: 'text',
        md:
          R`A thin slice of quartz — the [[Crystal oscillator|crystal]] — vibrates mechanically at a frequency set by its size and cut, and because quartz is piezoelectric the vibration appears as a voltage across its electrodes. Electrically it behaves like a series LC circuit with a quality factor in the tens of thousands, so in an oscillator it pins the frequency to within a few tens of parts per million (ppm). A 20 ppm error is about 1.7 s a day — compared with an RC oscillator that may be several percent out.`,
      },
      { type: 'figure', svg: accuracySvg(), caption: 'What the tolerance of the oscillator means for a clock that runs on it (the time scale is logarithmic). The crystal is about 250 times better than a ceramic resonator and ten thousand times better than the Schmitt-trigger oscillator of the example above.' },
      {
        type: 'text',
        md:
          R`Almost every digital clock uses the [[Pierce oscillator]]. An **unbuffered** inverter (a single stage, like the 74HCU04) is biased into its linear region by a large feedback resistor $R_F$ of about 1 MΩ, so it acts as an inverting amplifier. The crystal and the two capacitors $C_1$ and $C_2$ form a π network that adds the other 180° of phase shift at exactly one frequency, the crystal’s. A small series resistor $R_S$ limits the power driven into the crystal, and a second gate — preferably a Schmitt type — squares up the sine-like wave at node B into a clean logic clock.`,
      },
      { type: 'figure', svg: pierceSvg(), caption: 'Pierce crystal oscillator. $R_F$ biases the unbuffered inverter as an amplifier; the crystal with $C_1$ and $C_2$ sets the frequency; the buffer delivers a square clock and keeps the load off the crystal.' },
      {
        type: 'text',
        md:
          R`A crystal is cut to give its marked frequency when it sees a particular **load capacitance** $C_L$ — typically 8 to 20 pF, printed on its datasheet. The load it sees is $C_1$ and $C_2$ in series plus the stray capacitance of the pins and tracks, usually 3 to 5 pF:`,
      },
      {
        type: 'formula',
        tex: R`C_L = \frac{C_1C_2}{C_1 + C_2} + C_{stray} \quad\Rightarrow\quad C_1 = C_2 = 2\,(C_L - C_{stray})`,
        caption: 'Load capacitance seen by the crystal; with equal capacitors each is twice the part not supplied by strays',
        where: [
          ['C_L', 'load capacitance specified for the crystal'],
          ['C_1, C_2', 'the two capacitors from the crystal’s ends to ground'],
          ['C_{stray}', 'pin, trace and amplifier capacitance, about 3 to 5 pF'],
        ],
      },
      {
        type: 'text',
        md:
          R`For an 18 pF crystal on a board with about 4 pF of strays, $C_1 = C_2 = 2 × (18 - 4)$ = 28 pF, so 27 pF parts are fitted. The wrong values still oscillate but pull the frequency by some tens of ppm. Microcontrollers contain the inverter and $R_F$, so only the crystal and the two capacitors go on the board, as close to the pins as possible. Cheaper options are a ceramic resonator (about ±0.5 %) or the chip’s internal RC oscillator (often ±1 to 2 %); the luxury option is a complete **oscillator module** in a metal can that delivers a ready-made logic clock. A 32.768 kHz watch crystal divides by $2^{15}$ to give exactly 1 Hz, which is why real-time clocks use it.`,
      },
      { type: 'figure', svg: loadCapSvg(), caption: 'Why each capacitor is about twice the load: seen from the crystal, $C_1$ and $C_2$ are in series through ground. With the 27 pF parts fitted the crystal sees 17.5 pF, close enough to its 18 pF.' },
      {
        type: 'text',
        md:
          'One oscillator usually drives many loads. Never hang them on the crystal node itself; feed them from the buffer, and when the fan-out is large or the traces are long use a dedicated **clock buffer**, a chip with one input and several identical, low-skew outputs.',
      },
      { type: 'text', md: '## One pulse per press' },
      {
        type: 'text',
        md:
          'To step a circuit through its states by hand you need a **single-pulse generator**: one clean clock pulse each time a button is pressed. A bare button will not do, because its contacts bounce and deliver a burst of edges (see [Latches](#lesson-latches) for the SR debouncer). Two standard answers:\n\n' +
          '* **Debounce, then one-shot.** An SR latch or an RC filter with a Schmitt gate cleans up the switch; its edge triggers a non-retriggerable one-shot that gives one pulse of fixed width.\n' +
          '* **Synchronize to the system clock.** Two D flip-flops in a row sample the debounced button on the running clock. Their outputs Q1 and Q2 differ for exactly one clock period after the press, so Q1 AND NOT Q2 is a pulse exactly one clock wide, lined up with the clock — the safest way to feed a synchronous circuit (see [Clock domains](#lesson-clock-domains)).',
      },
      { type: 'figure', svg: pulserSvg(), caption: 'The synchronizing version. The button may change at any moment and stay down for any time; the output is still one pulse, exactly one clock period long, and releasing the button gives nothing.' },
      { type: 'text', md: '## Power-on reset' },
      {
        type: 'text',
        md:
          R`When the supply comes up, every flip-flop and every processor register starts in whatever state it happens to fall into. A [[Power-on reset|power-on reset]] holds the reset inputs active until the supply is steady and the clock oscillator has started, then lets go. The simplest one is an RC network: C starts empty, so the reset line starts low, and it rises as C charges through R. A Schmitt buffer turns the slow ramp into one clean edge, so the circuit leaves reset once rather than chattering.`,
      },
      { type: 'figure', svg: porSvg(), caption: 'RC power-on reset. The two Schmitt inverters give an active-low RESET with a sharp edge; the diode empties C quickly when the supply is switched off.' },
      {
        type: 'text',
        md:
          R`With a fast switch-on, RESET is released when $V_C$ reaches the upper threshold: $t = RC\ln\frac{V_{DD}}{V_{DD} - V_{T+}}$, about 0.73RC for a typical 74HC14 ($V_{T+} \approx 0.52V_{DD}$). That is the easy case. Three things go wrong in practice:` + '\n\n' +
          R`1. **A slow supply ramp.** If the supply takes longer to rise than RC, $V_C$ simply follows it and crosses the threshold while $V_{DD}$ is still too low for the processor. RC must be several times longer than the slowest ramp.` + '\n' +
          R`2. **A quick off-on.** When the supply is switched off for a moment, C can only discharge through R, which takes several RC. Switch on again too soon and there is no reset at all. A **diode across R** (cathode to $V_{DD}$) empties C into the dead supply rail almost instantly.` + '\n' +
          R`3. **A [[Brown-out|brown-out]].** The supply sags below the processor’s minimum and recovers without ever reaching zero. C stays charged, RESET stays high, and the processor carries on running out of specification — the classic cause of corrupted memory and hung systems.`,
      },
      {
        type: 'sim',
        id: 'power-on-reset',
        params: { circuit: 'rc', event: 'on', ramp: 2, R: 47000, C: 220e-9 },
        caption: 'R = 47 kΩ and C = 220 nF (RC = 10.3 ms) with a processor that needs at least 4.0 V. Try each supply event with each circuit: the RC version fails the quick off-on, the diode fixes that, and only the supervisor catches the brown-out. A 50 ms ramp defeats both RC versions.',
      },
      {
        type: 'text',
        md:
          R`A **voltage supervisor** (reset IC) solves all three. It compares $V_{DD}$ with an accurate built-in threshold — 4.4 V or so for a 5 V system, 2.9 V for 3.3 V — and holds RESET active whenever the supply is below it, plus a fixed timeout after it comes back (common choices are about 1, 20, 140 or 1100 ms). It costs little more than the resistor and capacitor it replaces. Most modern microcontrollers have both a power-on reset and a **brown-out detector** built in; an external supervisor is still used where the threshold must be exact or several chips must be reset together.`,
      },
      {
        type: 'example',
        title: 'An RC reset for the worst case',
        problem: 'A 5 V logic board needs RESET held low for at least 20 ms after a fast switch-on. The 74HC14’s upper threshold may be as low as 0.42$V_{DD}$. With C = 1 µF, choose R.',
        steps: [
          'The shortest delay comes from the lowest threshold, so design for 0.42$V_{DD}$.',
          R`$t = RC\ln\frac{1}{1 - 0.42}$ = 0.545RC, so RC ≥ 20 ms / 0.545 = 36.7 ms.`,
          'R ≥ 36.7 ms / 1 µF = 36.7 kΩ: choose **39 kΩ**.',
          'With a typical chip (threshold 0.52$V_{DD}$) the delay is then 0.734 × 39 ms ≈ 29 ms — longer, which does no harm.',
          'That leaves a margin of only 6 %, and a real capacitor may be 10 % or 20 % below its marked value. If the 20 ms is a hard limit, go up to 47 kΩ: at least 25.6 ms with a nominal capacitor and still 20.5 ms with one that is 20 % low.',
        ],
        answer: 'R = 39 kΩ with 1 µF gives at least 21 ms, about 29 ms typically. Add the diode across R if the supply may be switched off and on quickly.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A product with an RC power-on reset sometimes hangs when its power switch is flicked off and straight back on. What is the cheapest reliable fix?',
          choices: [
            'A diode across R, cathode to the supply, so C empties when the power goes off',
            'A larger capacitor',
            'A smaller resistor',
            'An extra Schmitt inverter',
          ],
          answer: 0,
          explain: 'C cannot discharge through R quickly enough, so the second switch-on finds it still charged and RESET comes straight back high. The diode empties C into the dead supply rail. A larger C or a smaller R changes the delay but not the problem; a supervisor IC would also fix it, and catch brown-outs too.',
        },
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the course books',
        md: 'Kleitz covers gate-built and integrated one-shots in 14-4 to 14-6 (with the 74121 and 74123 and their datasheet formulas), crystal oscillators in 14-9, and the RC automatic reset and Schmitt ICs in 11-2 and 11-3. Scherz is the practical guide to crystal and microcontroller oscillators (10.6, 10.7), single-pulse generators (12.6.7) and power-up clear circuits (12.6.8). Maini 10.2 surveys IC multivibrators, and Sarkar 4.4 analyzes the gate one-shot.',
      },
      {
        type: 'keypoints',
        items: [
          'A one-shot answers each trigger with one pulse of fixed width. Gate one-shots give $t_w \\approx 0.69RC$ but depend on the gate threshold; IC one-shots are far more predictable.',
          'Non-retriggerable (74121, 555): triggers during the pulse are ignored. Retriggerable (74123): each trigger restarts the timing, so $n$ close triggers give $(n - 1)T + t_w$ — the basis of the missing-pulse detector.',
          'A Schmitt inverter with R and C oscillates: $t_H = RC\\ln\\frac{V_{DD} - V_{T-}}{V_{DD} - V_{T+}}$, $t_L = RC\\ln\\frac{V_{T+}}{V_{T-}}$, good to tens of percent.',
          'A Pierce crystal oscillator — unbuffered inverter, 1 MΩ bias resistor, crystal and two load capacitors — is accurate to tens of ppm. With equal capacitors, $C_1 = C_2 = 2(C_L - C_{stray})$.',
          'Drive clock loads from a buffer, never from the crystal node.',
          'An RC + Schmitt power-on reset handles a clean switch-on; a diode across R adds quick off-on cycles; only a supervisor or brown-out detector catches a sagging supply.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A retriggerable one-shot set to $t_w$ = 1 ms receives five triggers 0.4 ms apart. How long is its output pulse, in ms?',
        answer: 2.6, unit: 'ms', tolerance: 0.01,
        calc: '(5-1)*0.4e-3+1e-3',
        explain: 'Every trigger restarts the timing, so the pulse ends $t_w$ after the **last** trigger: (5 − 1) × 0.4 ms + 1 ms = **2.6 ms**. A non-retriggerable one-shot would give a 1 ms pulse, then a second from the fourth trigger (at 1.2 ms), ending at 2.2 ms.',
      },
      {
        type: 'numeric',
        q: 'A 74121 has an external 33 kΩ resistor and a 10 nF capacitor. What is its pulse width, in µs?',
        answer: 229, unit: 'µs', tolerance: 0.02,
        calc: 'ln(2)*33e3*10e-9',
        explain: '$t_w = RC\\ln 2$ = 0.693 × 33 kΩ × 10 nF = **229 µs**.',
      },
      {
        type: 'numeric',
        q: 'A Schmitt inverter at 5 V with $V_{T+}$ = 3.0 V and $V_{T-}$ = 2.0 V is wired as an RC oscillator with R = 22 kΩ and C = 10 nF. What is its frequency, in kHz?',
        answer: 5.61, unit: 'kHz', tolerance: 0.02,
        calc: '1/(22e3*10e-9*(ln((5-2)/(5-3))+ln(3/2)))',
        explain: '$t_H = RC\\ln\\frac{5 - 2}{5 - 3}$ = 220 µs × 0.405 = 89.2 µs and $t_L = RC\\ln\\frac{3}{2}$ = 89.2 µs, so T = 178 µs and f = **5.61 kHz**. Thresholds placed symmetrically about $V_{DD}/2$ give a 50 % duty cycle.',
      },
      {
        type: 'tf',
        q: 'The 1 MΩ resistor across the inverter in a Pierce oscillator sets the oscillation frequency.',
        answer: false,
        explain: 'The resistor only biases the inverter into its linear region so it acts as an amplifier. The crystal, with its load capacitors, sets the frequency.',
      },
      {
        type: 'multi',
        q: 'Which of these can make a plain RC + Schmitt power-on reset (no diode) fail? Select all that apply.',
        choices: [
          'The supply sags to 3.5 V for a few milliseconds and recovers',
          'The supply is switched off for 10 ms and back on',
          'The supply takes far longer than RC to rise',
          'The supply jumps cleanly from 0 V to 5 V in 1 ms',
        ],
        answer: [0, 1, 2],
        explain: 'A brown-out leaves C charged, a quick off-on leaves C charged, and a slow ramp lets $V_C$ follow the supply past the threshold too early. A fast clean switch-on is the one case the RC circuit was designed for.',
      },
      {
        type: 'order',
        q: 'Put the events of an RC power-on reset in order.',
        items: [
          'The supply is switched on and $V_{DD}$ rises',
          'C is still empty, so the Schmitt buffer holds RESET low',
          'C charges through R and $V_C$ climbs',
          '$V_C$ passes the upper threshold $V_{T+}$',
          'RESET goes high with one clean edge',
          'The processor starts running from its reset address',
        ],
        explain: 'The capacitor starts empty, holds the reset line low while it charges, and the Schmitt buffer turns the threshold crossing into a single clean release.',
      },
      {
        type: 'match',
        q: 'Match each part with its usual job.',
        pairs: [
          ['74121', 'non-retriggerable one-shot with a Schmitt trigger input'],
          ['74LS123', 'dual retriggerable one-shot with clear'],
          ['74HC14', 'Schmitt inverters for RC oscillators and slow edges'],
          ['74HCU04', 'unbuffered inverter for crystal oscillators'],
          ['Voltage supervisor', 'holds reset while the supply is low, plus a timeout'],
        ],
        explain: 'The 74121 ignores retriggers, the 74123 restarts on each one. The 74HC14’s hysteresis makes RC oscillators and cleans slow edges; the single-stage 74HCU04 is the right amplifier for a Pierce oscillator; a supervisor watches the supply.',
      },
      {
        type: 'numeric',
        q: 'A crystal is specified for a 20 pF load. The board adds about 5 pF of stray capacitance. What value should each of two equal load capacitors have, in pF (before rounding to a standard value)?',
        answer: 30, unit: 'pF', tolerance: 0.02,
        calc: '2*(20e-12-5e-12)',
        explain: '$C_1 = C_2 = 2(C_L - C_{stray})$ = 2 × (20 − 5) pF = **30 pF**. Two 30 pF capacitors in series make 15 pF, plus 5 pF stray gives the 20 pF the crystal wants. In practice 27 pF or 33 pF would be fitted.',
      },
      {
        type: 'mcq',
        q: 'A machine must raise an alarm if the once-per-second pulses from a conveyor sensor stop. Which circuit does this most simply?',
        choices: [
          'A retriggerable one-shot with $t_w$ of about 1.5 s',
          'A non-retriggerable one-shot with $t_w$ of about 1.5 s',
          'A Schmitt-trigger oscillator at 1 Hz',
          'A power-on reset with RC = 1.5 s',
        ],
        answer: 0,
        explain: 'Each pulse restarts the retriggerable one-shot before it times out, so its output stays high; when a pulse is missing it completes its 1.5 s and falls. A non-retriggerable one would time out between pulses and fire again on the next one, so its output would keep dropping.',
      },
      { type: 'gen', exercise: 'schmitt-osc' },
    ],
  });
})();
