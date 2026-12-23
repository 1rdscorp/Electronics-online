/* Timing circuits — lesson: Counter ICs: presettable, cascaded and decoded */
(function () {
  'use strict';
  const R = String.raw;
  const K = EL.timingKit;
  const S = K.svg;
  const F = K.fig;
  const C = F.c;
  const lab = F.lab;
  const note = F.note;

  /** A clock for the timing diagrams: high for the first half of each period, starting at t = 1. */
  function clockEv(n) {
    const ev = [[0, 0]];
    for (let k = 1; k <= n; k++) ev.push([k, 1], [k + 0.5, 0]);
    return ev;
  }

  /** One way of joining the two sections of a 74LS90, with the waveforms it gives. */
  function panel90(x0, bcd) {
    let b = lab(x0 + 185, 22, bcd ? 'Counting in BCD: ÷2 first, then ÷5' : 'A square wave: ÷5 first, then ÷2', C.ink, 'middle', 14);
    b += S.rect(x0 + 72, 38, 236, 76, { r: 9, color: C.line, w: 1.6, fill: 'none', dash: '6 4' }) + note(x0 + 190, 55, '74LS90');
    const bx = (x, t, sub) => F.box(x, 64, 78, 40, t, sub);
    b += bx(x0 + 88, bcd ? '÷2' : '÷5', bcd ? 'Q_{0}' : 'Q_{3} Q_{2} Q_{1}') + bx(x0 + 214, bcd ? '÷5' : '÷2', bcd ? 'Q_{3} Q_{2} Q_{1}' : 'Q_{0}');
    b += note(x0 + 44, 76, 'clock') + S.arrow(x0 + 26, 84, x0 + 88, 84, { color: C.wire });
    b += S.W([[x0 + 166, 84], [x0 + 181, 84], [x0 + 181, 130], [x0 + 199, 130], [x0 + 199, 84], [x0 + 206, 84]], { color: C.accent }) + S.head(x0 + 214, 84, 0, C.accent);
    b += lab(x0 + 190, 149, bcd ? 'wire from Q_{0} to the ÷5 clock input' : 'wire from Q_{3} to the ÷2 clock input', C.accent, 'middle', 12.5);
    b += S.arrow(x0 + 292, 84, x0 + 328, 84, { color: C.wire }) + lab(x0 + 333, 79, bcd ? 'Q_{3}' : 'Q_{0}', C.digital, 'start') + note(x0 + 333, 96, 'f ÷ 10', 'start');
    const ck = [[0, 0]];
    for (let k = 0; k <= 12; k++) ck.push([k, 1], [k + 0.5, 0]);
    const rows = [{ name: 'clock', kind: 'd', ev: ck, color: C.wire, nameColor: C.ink, h: 20, gap: 12 }];
    if (bcd) {
      const vals = [];
      for (let k = 0; k <= 12; k++) vals.push([k ? k - 0.5 : 0, String(k % 10), k % 10 >= 8 ? C.digital : null]);
      rows.push({ name: 'count', kind: 'bus', vals, h: 22, gap: 14, size: 12 });
      rows.push({ name: 'Q_{3}', kind: 'd', ev: [[0, 0], [7.5, 1], [9.5, 0]], color: C.digital, h: 20, gap: 14 });
    } else {
      rows.push({ name: 'Q_{3}', kind: 'd', ev: [[0, 0], [1.5, 1], [2.5, 0], [6.5, 1], [7.5, 0], [11.5, 1], [12.5, 0]], color: C.wire, nameColor: C.ink, h: 20, gap: 16 });
      rows.push({ name: 'Q_{0}', kind: 'd', ev: [[0, 0], [2.5, 1], [7.5, 0]], color: C.digital, h: 20, gap: 14 });
    }
    const T = F.timing({ x: x0 + 70, y: 160, w: 280, t0: -0.5, t1: 12.5, rows, guides: bcd ? [{ t: 7.5, a: 1, b: 2, down: 12 }, { t: 9.5, a: 1, b: 2, down: 12 }] : [{ t: 2.5, a: 1, b: 2, down: 12 }, { t: 7.5, a: 1, b: 2, down: 12 }] });
    b += T.svg;
    const yd = T.rows[2].bot + 14;
    if (bcd) b += F.dim(T.X(7.5), T.X(9.5), yd, '', { color: C.digital, tick: 0 }) + lab(T.X(7.5) - 8, yd + 4.5, 'high for 2 clocks in 10', C.digital, 'end', 12.5);
    else b += F.dim(T.X(2.5), T.X(7.5), yd, '5 clocks high', { color: C.digital, below: true, tick: 0 }) + F.dim(T.X(7.5), T.X(12.5), yd, '5 clocks low', { color: C.muted, below: true, tick: 0 });
    return b;
  }
  function ls90Svg() {
    const b = panel90(0, true) + S.L(378, 12, 378, 296, { color: C.line, w: 1.2 }) + panel90(380, false);
    return F.svg(760, 306, 'The two ways of joining the divide-by-2 and divide-by-5 sections of a 74LS90, with their waveforms. Left: the clock drives the divide-by-2 section and its output Q0 clocks the divide-by-5 section; the chip counts 0 to 9 in BCD and Q3 is high for 2 clocks in every 10. Right: the clock drives the divide-by-5 section and its output Q3 clocks the divide-by-2 section; Q0 is a square wave, high for 5 clocks and low for 5.', b);
  }

  /** The 74HC163 as a labeled block: what every pin is for. */
  function pinsSvg() {
    const x = 262, y = 30, w = 170, h = 300;
    const chip = F.chip(x, y, w, h, {
      len: 26, pinSize: 13,
      left: [
        { y: 32, label: '~{CLR}', n: 1, bubble: true }, { y: 68, label: '~{LOAD}', n: 9, bubble: true },
        { y: 112, label: 'D_{0}', n: 3 }, { y: 138, label: 'D_{1}', n: 4 }, { y: 164, label: 'D_{2}', n: 5 }, { y: 190, label: 'D_{3}', n: 6 },
        { y: 228, label: 'CEP', n: 7 }, { y: 254, label: 'CET', n: 10 }, { y: 280, label: 'CLK', n: 2, clk: true },
      ],
      right: [{ y: 112, label: 'Q_{0}', n: 14 }, { y: 138, label: 'Q_{1}', n: 13 }, { y: 164, label: 'Q_{2}', n: 12 }, { y: 190, label: 'Q_{3}', n: 11 }, { y: 254, label: 'TC', n: 15 }],
    });
    let b = chip.svg + lab(x + 112, y + 44, '74HC163', C.ink, 'middle', 16) + note(x + 112, y + 62, 'binary counter') + note(x + 112, y + 78, '16 pins');
    const xl = x - 36, xr = x + w + 36;
    b += lab(xl, y + 30, 'clear: low sets the count to 0', C.accent, 'end') + note(xl, y + 46, 'on the ’163, at the next clock edge', 'end');
    b += lab(xl, y + 73, 'load: low copies D into the counter', C.accent, 'end') + note(xl, y + 89, 'at the next clock edge', 'end');
    b += S.path('M' + (xl + 4) + ' ' + (y + 104) + ' h-6 V' + (y + 198) + ' h6', { color: C.muted, w: 1.5 });
    b += lab(xl - 8, y + 149, 'the preset value', C.accent, 'end') + note(xl - 8, y + 165, 'D_{0} is the 1s bit', 'end');
    b += S.path('M' + (xl + 4) + ' ' + (y + 220) + ' h-6 V' + (y + 262) + ' h6', { color: C.muted, w: 1.5 });
    b += lab(xl - 8, y + 238, 'count enables: both high to count', C.accent, 'end') + note(xl - 8, y + 254, 'CET also gates TC', 'end');
    b += lab(xl, y + 284.5, 'clock: acts on the rising edge', C.accent, 'end');
    b += S.path('M' + (xr - 4) + ' ' + (y + 104) + ' h6 V' + (y + 198) + ' h-6', { color: C.muted, w: 1.5 });
    b += lab(xr + 8, y + 149, 'the count', C.accent, 'start') + note(xr + 8, y + 165, 'Q_{0} is the 1s bit, Q_{3} the 8s bit', 'start');
    b += lab(xr, y + 252, 'terminal count: high at 15', C.accent, 'start') + note(xr, y + 268, 'while CET is high', 'start');
    return F.svg(700, 348, 'The 74HC163 drawn as a block with its pin numbers. Inputs on the left: clear (pin 1, active low), load (pin 9, active low), data inputs D0 to D3 (pins 3 to 6), the count enables CEP (pin 7) and CET (pin 10), and the clock (pin 2). Outputs on the right: Q0 to Q3 (pins 14 down to 11) and the terminal count TC (pin 15).', b);
  }

  /** A 74HC163 through clear, count, hold, load and rollover, with the count written in. */
  function sequenceSvg() {
    const acts = ['count', 'clear', 'count', 'count', 'hold', 'hold', 'load', 'count', 'count', 'count', 'count'];
    const col = { count: C.muted, clear: C.warn, hold: C.field, load: C.analog };
    const T = F.timing({
      x: 132, y: 30, w: 560, t0: 0.5, t1: 12,
      rows: [
        { name: 'CLK', kind: 'd', ev: clockEv(11), color: C.wire, nameColor: C.ink, h: 22, gap: 8 },
        { name: '~{CLR}', kind: 'd', ev: [[0, 1], [1.35, 0], [2.35, 1]], color: C.warn, h: 22 },
        { name: 'CEP · CET', kind: 'd', ev: [[0, 1], [4.35, 0], [6.35, 1]], color: C.field, h: 22 },
        { name: '~{LOAD}', kind: 'd', ev: [[0, 1], [6.35, 0], [7.35, 1]], color: C.analog, h: 22 },
        { name: 'D_{3}–D_{0}', kind: 'bus', vals: [[0, '1101  (13)']], color: C.analog, nameColor: C.analog, h: 22 },
        { name: 'count', kind: 'bus', h: 26, gap: 20, vals: [[0, '5'], [1, '6'], [2, '0', C.warn], [3, '1'], [4, '2'], [5, '2', C.field], [7, '13', C.analog], [8, '14'], [9, '15', C.digital], [10, '0'], [11, '1']] },
        { name: 'TC', kind: 'd', ev: [[0, 0], [9, 1], [10, 0]], color: C.digital, h: 22 },
      ],
      guides: acts.map((a, i) => ({ t: i + 1, a: 0, b: 6, color: C.line, dash: false, up: 2, down: 2 })),
    });
    let b = T.svg;
    acts.forEach((a, i) => (b += F.t(T.X(i + 1), 26, a, { size: 12, weight: 700, color: col[a] })));
    b += note(132 - 12, 26, 'this edge will', 'end');
    return F.svg(712, T.rows[6].bot + 14, 'Timing diagram of a 74HC163 over eleven clock edges, with the count written in. It counts from 5 to 6; with clear low the next edge sets it to 0; it counts 1, 2; with the enables low it holds 2 for two edges; with load low the next edge copies 13 from the data inputs; it counts 14, 15, where TC goes high, then rolls over to 0 and counts on.', b);
  }

  /** A 74HC191 counting up, then down: where TC and the ripple clock appear. */
  function upDownSvg() {
    const T = F.timing({
      x: 132, y: 28, w: 500, t0: 0.5, t1: 10,
      rows: [
        { name: 'CLK', kind: 'd', ev: clockEv(9), color: C.wire, nameColor: C.ink, h: 22, gap: 8 },
        { name: '~{U}/D', kind: 'd', ev: [[0, 0], [4.4, 1]], color: C.analog, h: 22 },
        { name: 'count', kind: 'bus', h: 26, gap: 18, vals: [[0, '13'], [1, '14'], [2, '15', C.digital], [3, '0'], [4, '1'], [5, '0', C.digital], [6, '15'], [7, '14'], [8, '13'], [9, '12']] },
        { name: 'TC', kind: 'd', ev: [[0, 0], [2, 1], [3, 0], [5, 1], [6, 0]], color: C.digital, h: 22 },
        { name: '~{RC}', kind: 'd', ev: [[0, 1], [2.5, 0], [3, 1], [5.5, 0], [6, 1]], color: C.digital, h: 22 },
      ],
      guides: [{ t: 4.4, a: 0, b: 4, color: C.analog, up: 22 }],
    });
    let b = T.svg;
    b += lab(T.X(2.45), 20, 'counting up', C.analog) + lab(T.X(7.2), 20, 'counting down', C.analog);
    b += note(T.X(3) + 8, T.rows[3].top + 9, 'at 15', 'start', C.digital) + note(T.X(6) + 8, T.rows[3].top + 9, 'at 0', 'start', C.digital);
    b += note(T.X(6) + 8, T.rows[4].bot - 3, 'low while TC is high and the clock is low', 'start');
    return F.svg(700, T.rows[4].bot + 14, 'Timing diagram of a 74HC191 up/down counter. With the direction input low it counts up 13, 14, 15, 0, 1 and the terminal count TC is high during 15. With the direction input high it counts down 0, 15, 14, 13, 12 and TC is high during 0. The ripple-clock output goes low during the second half of each of those two states.', b);
  }

  /** One of the two ways to cascade decade counters, with the rollover from 39 to 40. */
  function cascadePanel(x0, sync) {
    const col = sync ? C.good : C.warn;
    let b = lab(x0 + 185, 22, sync ? 'Synchronous cascade' : 'Ripple cascade', col, 'middle', 14);
    b += note(x0 + 185, 40, sync ? 'one clock to both chips; the units TC enables the tens' : 'the units Q_{3} is the clock of the tens (falling-edge chips)');
    const cy = 72, xt = x0 + 70, xu = x0 + 232;
    const pins = sync
      ? { left: [{ y: 26, label: 'CET' }, { y: 82, clk: true, label: 'CLK', len: 0 }], right: [{ y: 26, label: 'TC' }] }
      : { left: [{ y: 82, clk: true, bubble: true, label: 'CP', len: 0 }], right: [{ y: 26, label: 'Q_{3}' }] };
    const mk = (x, name, last) => F.chip(x, cy, 100, 100, Object.assign({ name, nameSize: 14, nameY: 48, sub: 'decade', len: 18 }, pins, last ? { right: [{ y: 26, label: sync ? 'TC' : 'Q_{3}', len: 0 }] } : {}));
    const tens = mk(xt, 'tens', true), units = mk(xu, 'units', false);
    b += tens.svg + units.svg;
    const yc = cy + 82, yk = cy + 124;
    if (sync) {
      b += S.W([units.R[0], [xu + 130, cy + 26], [xu + 130, 54], [xt - 34, 54], [xt - 34, cy + 26], [xt - 26, cy + 26]], { color: col }) + S.head(xt - 18, cy + 26, 0, col);
      b += lab(units.L[0][0] - 6, cy + 30.5, '1', C.ink, 'end', 13);
      b += note(x0 + 10, yk - 8, 'clock', 'start') + S.W([[x0 + 10, yk], [xu - 18, yk], [xu - 18, yc], [xu, yc]]) + S.W([[xt - 18, yk], [xt - 18, yc], [xt, yc]]) + S.dot(xt - 18, yk);
    } else {
      b += S.W([units.R[0], [xu + 130, cy + 26], [xu + 130, 54], [xt - 34, 54], [xt - 34, yc], [xt - 17, yc]], { color: col }) + S.head(xt - 9, yc, 0, col);
      b += note(xu - 60, yk - 8, 'clock', 'start') + S.W([[xu - 60, yk], [xu - 26, yk], [xu - 26, yc], [xu - 9, yc]]);
    }
    const d = sync ? 0 : 0.5; // the falling-edge chips change half a period later
    const T = F.timing({
      x: x0 + 96, y: 204, w: 250, t0: 0.5, t1: 5.6,
      rows: [
        { name: 'clock', kind: 'd', ev: clockEv(5), color: C.wire, nameColor: C.ink, h: 20, gap: 12 },
        { name: 'units', kind: 'bus', h: 22, gap: 14, vals: [[0, '7'], [1 + d, '8'], [2 + d, '9', col], [3 + d, '0'], [4 + d, '1'], [5 + d, sync ? '2' : null]] },
        { name: sync ? 'units TC' : 'units Q_{3}', kind: 'd', ev: sync ? [[0, 0], [2, 1], [3, 0]] : [[0, 0], [1.5, 1], [3.5, 0]], color: col, h: 20, gap: 14 },
        { name: 'tens', kind: 'bus', h: 22, gap: 14, vals: [[0, '3'], [sync ? 3 : 3.82, '4', C.digital]] },
      ],
      guides: sync ? [{ t: 3, a: 0, b: 3, color: col, down: 10 }] : [{ t: 3.5, a: 0, b: 3, color: col, down: 10 }, { t: 3.82, a: 2, b: 3, color: C.bad, down: 10 }],
    });
    b += T.svg;
    const yn = T.rows[3].bot + 24;
    if (sync) b += lab(T.X(3), yn, 'both digits change on the same edge', col, 'middle', 12.5);
    else b += lab(T.X(3.66), yn, 'the tens digit follows one delay later', C.bad, 'middle', 12.5);
    return b;
  }
  function cascadeSvg() {
    const b = cascadePanel(0, true) + S.L(378, 12, 378, 372, { color: C.line, w: 1.2 }) + cascadePanel(380, false);
    return F.svg(760, 384, 'Two ways to cascade decade counters, each with the waveforms of the step from 39 to 40. Left, synchronous: one clock goes to both chips and the units chip’s terminal count drives the count enable of the tens chip, so the units go from 9 to 0 and the tens from 3 to 4 on the same clock edge. Right, ripple: the top output Q3 of the units chip is the clock of the tens chip, so the tens digit changes one propagation delay after the units digit.', b);
  }

  /** Loop arrow under a strip of cells: from the last cell back to the first. */
  function loopBack(cells, label, col) {
    const y = cells.y + cells.h, xa = cells.cx[cells.cx.length - 1], xb = cells.cx[0];
    return S.W([[xa, y + 3], [xa, y + 16], [xb, y + 16], [xb, y + 9]], { color: col }) + S.head(xb, y + 2, -Math.PI / 2, col) + lab((xa + xb) / 2, y + 35, label, col, 'middle', 12.5);
  }

  /** The divide-by-12 example: one 74HC163 with a synchronous clear, and with a preset. */
  function divide12Svg() {
    let b = lab(188, 22, 'Synchronous clear: decode 11', C.ink, 'middle', 14) + lab(574, 22, 'Preset: load 4 at the terminal count', C.ink, 'middle', 14) + S.L(378, 12, 378, 306, { color: C.line, w: 1.2 });
    const cy = 60;
    // left: NAND of Q3, Q1, Q0 → CLR
    let x = 78;
    const c1 = F.chip(x, cy, 110, 150, {
      len: 18,
      left: [{ y: 26, label: '~{CLR}', bubble: true }, { y: 124, label: 'CLK', clk: true }],
      right: [{ y: 30, label: 'Q_{0}' }, { y: 60, label: 'Q_{1}' }, { y: 90, label: 'Q_{2}', len: 10 }, { y: 120, label: 'Q_{3}' }],
    });
    const g = F.gate('nand', x + 166, cy + 75, { h: 60, n: 3 });
    b += c1.svg + lab(x + 44, cy + 82, '74HC163', C.ink, 'middle', 13) + note(c1.L[1][0] - 6, cy + 128, 'clock', 'end');
    b += S.W([c1.R[0], [x + 148, cy + 30], [x + 148, g.ins[0][1]], g.ins[0]]) + S.W([c1.R[1], [x + 138, cy + 60], [x + 138, g.ins[1][1]], g.ins[1]]) + S.W([c1.R[3], [x + 148, cy + 120], [x + 148, g.ins[2][1]], g.ins[2]]);
    b += S.W([g.out, [x + 262, cy + 75], [x + 262, 40], [x - 40, 40], [x - 40, cy + 26], c1.L[0]], { color: C.accent }) + g.svg;
    b += lab(x + 262, cy + 98, 'low at 11', C.accent, 'middle', 12.5) + note(x + 262, cy + 114, '(1011)');
    const s1 = F.cells(27, 232, ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'], { hl: (i) => (i === 11 ? C.accent : null) });
    b += s1.svg + loopBack(s1, 'at 11 the next edge clears the counter', C.accent);
    // right: TC → inverter → LOAD, data inputs tied to 0100
    x = 470;
    const c2 = F.chip(x, cy, 110, 150, {
      len: 18,
      left: [{ y: 26, label: '~{LOAD}', bubble: true }, { y: 58, label: 'D_{3}' }, { y: 80, label: 'D_{2}' }, { y: 102, label: 'D_{1}' }, { y: 124, label: 'D_{0}' }],
      right: [{ y: 26, label: 'TC' }],
    });
    b += c2.svg + lab(x + 70, cy + 100, '74HC163', C.ink, 'middle', 13);
    ['0', '1', '0', '0'].forEach((v, i) => (b += F.t(x - 26, cy + 58 + i * 22 + 4.5, v, { size: 13, weight: 700, mono: true, color: v === '1' ? C.analog : C.ink, anchor: 'end' })));
    b += S.path('M' + (x - 40) + ' ' + (cy + 50) + ' h-6 V' + (cy + 132) + ' h6', { color: C.muted, w: 1.5 }) + lab(x - 52, cy + 89, 'preset', C.analog, 'end', 12.5) + lab(x - 52, cy + 105, '4', C.analog, 'end', 12.5);
    const iv = F.inv(x + 150, cy + 26);
    b += S.L(c2.R[0][0], cy + 26, x + 150, cy + 26) + iv.svg + S.W([iv.out, [x + 222, cy + 26], [x + 222, 40], [x - 40, 40], [x - 40, cy + 26], c2.L[0]], { color: C.accent });
    b += lab(x + 222, cy + 50, 'low at 15', C.accent, 'middle', 12.5);
    const s2 = F.cells(413, 232, ['4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15'], { hl: (i) => (i === 11 ? C.accent : i === 0 ? C.analog : null) });
    b += s2.svg + loopBack(s2, 'at 15 the next edge loads 4', C.accent);
    return F.svg(760, 314, 'The two divide-by-12 circuits of the example. Left: a 3-input NAND gate on Q3, Q1 and Q0 of a 74HC163 drives its clear input, so the counter runs 0 to 11 and the edge after 11 clears it. Right: the terminal count goes through an inverter to the load input and the data inputs are tied to 0100, so the counter runs 4 to 15 and the edge after 15 loads 4 again. Both sequences have 12 states.', b);
  }

  /** Divide by 6 with a synchronous clear at 5 and with an asynchronous clear at 6. */
  function clearGlitchSvg() {
    const T = F.timing({
      x: 132, y: 6, w: 540, t0: 0.5, t1: 9.6,
      rows: [
        { name: 'clock', kind: 'd', ev: clockEv(9), color: C.wire, nameColor: C.ink, h: 22, gap: 12 },
        { kind: 'gap', gap: 34, title: 'Synchronous clear (’163): the gate decodes 5', titleColor: C.good },
        { name: 'count', kind: 'bus', h: 26, gap: 4, vals: [[0, '2'], [1, '3'], [2, '4'], [3, '5', C.good], [4, '0'], [5, '1'], [6, '2'], [7, '3'], [8, '4'], [9, '5', C.good]] },
        { name: '~{CLR}', kind: 'd', ev: [[0, 1], [3, 0], [4, 1], [9, 0]], color: C.good, h: 22 },
        { kind: 'gap', gap: 52, title: 'Asynchronous clear (’161): the gate decodes 6', titleColor: C.bad },
        { name: 'count', kind: 'bus', h: 26, gap: 4, vals: [[0, '2'], [1, '3'], [2, '4'], [3, '5'], [4, '6', C.bad], [4.18, '0'], [5, '1'], [6, '2'], [7, '3'], [8, '4'], [9, '5']] },
        { name: '~{CLR}', kind: 'd', ev: [[0, 1], [4.05, 0], [4.2, 1]], color: C.bad, h: 22 },
      ],
      guides: [{ t: 4, a: 0, b: 0, color: C.muted, down: 4 }, { t: 4, a: 2, b: 3, color: C.muted, up: 4, down: 4 }, { t: 4, a: 5, b: 6, color: C.muted, up: 4, down: 4 }],
    });
    let b = T.svg;
    b += note(T.X(4) + 10, T.rows[3].bot + 17, 'state 5 lasts a whole period; the edge after it clears the counter', 'start');
    b += lab(T.X(4.2) + 10, T.rows[6].bot - 3, 'state 6 and the clear pulse last a few nanoseconds', C.bad, 'start', 12.5);
    return F.svg(744, T.rows[6].bot + 16, 'Timing diagrams of two divide-by-6 counters on the same clock. With a synchronous clear the gate decodes 5: clear is low for the whole of state 5 and the next clock edge takes the counter to 0, so every state lasts one full period. With an asynchronous clear the gate decodes 6: the counter enters 6 after state 5, the clear pulse resets it at once, and state 6 and the clear pulse are only a sliver wide.', b);
  }

  /** Three sources of 1 Hz, and the divider chain of a clock. */
  function chainSvg() {
    let b = lab(24, 22, 'Three ways to get 1 Hz', C.ink, 'start', 14);
    const row = (y, src, f, stages) => {
      let s = F.box(24, y, 140, 42, src, f, { color: C.accent });
      let x = 164;
      stages.forEach(([w, t, sub, out]) => {
        s += S.arrow(x, y + 21, x + 44, y + 21, { color: C.wire });
        if (out) s += note(x + 22, y + 13, out);
        s += F.box(x + 44, y, w, 42, t, sub);
        x += 44 + w;
      });
      s += S.arrow(x, y + 21, 640, y + 21, { color: C.wire }) + lab(650, y + 26, '1 Hz', C.good, 'start', 14);
      return s;
    };
    b += row(36, 'watch crystal', '32.768 kHz', [[160, '÷ 16,384', '74HC4060'], [130, '÷ 2', 'one flip-flop', '2 Hz']]);
    b += row(90, 'crystal', '1 MHz', [[334, '÷ 1,000,000', 'six decade counters']]);
    b += row(144, 'power line', '60 Hz', [[160, '÷ 10', 'decade counter'], [130, '÷ 6', 'counts 0 to 5', '6 Hz']]);
    // the clock chain
    const y2 = 240;
    b += S.L(24, 204, 716, 204, { color: C.line, w: 1.2 }) + lab(24, 226, 'From 1 Hz to a clock', C.ink, 'start', 14);
    b += lab(24, y2 + 27, '1 Hz', C.good, 'start', 14) + S.arrow(60, y2 + 22, 82, y2 + 22, { color: C.wire });
    const st = [['÷ 10', 'seconds 0–9', 'every 10 s'], ['÷ 6', 'tens 0–5', 'every minute'], ['÷ 10', 'minutes 0–9', 'every 10 min'], ['÷ 6', 'tens 0–5', 'every hour'], ['÷ 24', 'hours 0–23', null]];
    st.forEach(([t, sub, out], i) => {
      const x = 82 + i * 130;
      b += F.box(x, y2, 96, 44, t, sub, { color: i < 2 ? C.digital : i < 4 ? C.analog : C.field });
      if (out) b += S.arrow(x + 96, y2 + 22, x + 130, y2 + 22, { color: C.wire }) + S.L(x + 113, y2 + 26, x + 113, y2 + 52, { color: C.muted, w: 1.1, dash: '3 3' }) + note(x + 113, y2 + 67, out);
    });
    return F.svg(740, y2 + 78, 'Block diagram in two parts. Top, three ways to get 1 hertz: a 32.768 kilohertz watch crystal divided by 16,384 in a 74HC4060 and then by 2; a 1 megahertz crystal divided by one million in six decade counters; the 60 hertz power line divided by 10 and then by 6. Bottom, the divider chain of a clock: 1 hertz divided by 10 and 6 for the seconds, giving one pulse a minute, by 10 and 6 again for the minutes, giving one pulse an hour, and by 24 for the hours.', b);
  }

  /** Block diagram of a gated frequency counter. */
  function freqCounterSvg() {
    const y1 = 46, h = 48, yc = y1 + h / 2;
    let b = '';
    b += S.term(26, yc) + note(26, yc - 13, 'input') + S.arrow(29, yc, 62, yc, { color: C.wire });
    b += F.box(62, y1, 96, h, 'shaper', 'Schmitt');
    const g = F.gate('and', 196, yc, { h: 44 });
    b += S.L(158, g.ins[0][1], g.ins[0][0], g.ins[0][1]) + g.svg + lab(196 + g.w / 2, yc - 30, 'gate', C.warn);
    b += S.arrow(g.out[0], yc, 276, yc, { color: C.wire });
    b += F.box(276, y1, 150, h, 'decade counters', '6 digits, cascaded', { color: C.digital });
    b += S.arrow(426, yc, 456, yc, { color: C.wire });
    b += F.box(456, y1, 116, h, 'latches', 'hold the result');
    b += S.arrow(572, yc, 602, yc, { color: C.wire });
    b += F.box(602, y1, 122, h, 'display', 'decoders, digits');
    // timebase row
    const y2 = 178, ym = y2 + h / 2;
    b += F.box(26, y2, 132, h, 'crystal oscillator', '10 MHz', { color: C.accent });
    b += S.arrow(158, ym, 190, ym, { color: C.wire });
    b += F.box(190, y2, 124, h, '÷ 10⁷', 'decade dividers', { color: C.accent });
    b += S.arrow(314, ym, 346, ym, { color: C.wire });
    b += F.box(346, y2, 160, h, 'control', 'gate, latch, clear', { color: C.warn });
    // control lines
    b += S.W([[362, y2], [362, 142], [176, 142], [176, g.ins[1][1]], [g.ins[1][0] - 9, g.ins[1][1]]], { color: C.warn }) + S.head(g.ins[1][0], g.ins[1][1], 0, C.warn);
    b += lab(270, 135, 'open for exactly 1 s', C.warn, 'middle', 12.5);
    b += S.arrow(400, y2, 400, y1 + h + 2, { color: C.warn }) + lab(408, 150, 'clear', C.warn, 'start', 12.5);
    b += S.W([[506, ym], [532, ym], [532, y1 + h + 9]], { color: C.warn }) + S.head(532, y1 + h + 2, -Math.PI / 2, C.warn) + lab(540, 150, 'latch', C.warn, 'start', 12.5);
    return F.svg(748, 244, 'Block diagram of a frequency counter. The input passes through a Schmitt shaper and an AND gate into six cascaded decade counters, then latches and the display. A 10 megahertz crystal divided by ten million gives a 1 second timebase; a control block opens the gate for exactly one second, then latches the count and clears the counters.', b);
  }

  EL.lesson({
    id: 'counter-ics',
    subcategory: 'sequential',
    title: 'Counter ICs: presettable, cascaded and decoded',
    summary: 'Real counter chips: ripple and synchronous, binary and decade, with clear, load, count-enable and terminal-count pins; up/down counters; cascading for more digits; dividing by any N by clearing or presetting; decoding a count without spikes; and two complete designs, a seconds counter and a frequency counter.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Read the function table of a ripple or synchronous counter IC: clear, load, the two count enables and terminal count',
      'Cascade counters through their enable and carry pins, and explain why a synchronous cascade adds no delay',
      'Make a counter divide by any N with a synchronous clear, a preset load or an asynchronous clear, and work out the preset value',
      'Explain why decoding a ripple counter gives spikes and remove them with a strobe or a synchronous design',
      'Plan counter chains for a seconds counter and a frequency counter',
    ],
    references: [
      { book: 'kleitz', where: 'Chapter 12, Counter Circuits and VHDL State Machines (12-1 Analysis of Sequential Circuits, 12-3 Design of Divide-by-N Counters, 12-4 Ripple Counter ICs, 12-5 System Design Applications, 12-7 Synchronous Counters, 12-8 Synchronous Up/Down-Counter ICs, 12-9 Applications of Synchronous Counter ICs)' },
      { book: 'maini', where: 'Chapter 11, Counters and Registers (11.1 to 11.6 on ripple, synchronous and up/down counters; 11.7 Decade and BCD Counters, 11.8 Presettable Counters, 11.9 Decoding a Counter, 11.10 Cascading Counters, 11.11 Designing Counters with Arbitrary Sequences)' },
      { book: 'sarkar', where: 'Chapter 2, Sequential Circuit (2.8 Counters, 2.8.3 Decoding Error in Counter); Chapter 6, section 6.11 Applications of Counters' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.7 Counter ICs)' },
    ],
    tags: ['counter', 'counter IC', '74HC163', '74HC160', '74HC193', 'decade counter', 'BCD', 'presettable', 'cascading', 'terminal count', 'ripple carry', 'divide by N', 'decoding spikes', 'strobe', 'frequency counter'],
    blocks: [
      {
        type: 'text',
        md:
          'Watch the odometer in an old car. Each wheel counts 0 to 9, and as it rolls from 9 back to 0 it nudges the wheel to its left on by one. Nobody wires up the wheels individually: you buy the whole unit, and the only connections between wheels are “I am rolling over” signals.\n\n' +
          'Counter ICs work the same way. [Counters](#lesson-counters) showed how flip-flops count; a counter chip packages four of them with everything a real design needs around them: a **clear** to start from zero, a **load** to start from any value, **enables** to start and stop counting, and a [[Terminal count|terminal-count]] output that tells the next chip “I am about to roll over”. With those pins you can chain chips for more digits, make a counter divide by any number, and decode its states — provided you know where the traps are.',
      },
      { type: 'text', md: '## Ripple counter ICs' },
      {
        type: 'text',
        md:
          R`The simplest chips are [[Ripple counter|ripple counters]]: each flip-flop is clocked by the output of the one before it. The classic TTL parts split the four flip-flops into two sections with separate clock inputs, so one chip can divide in several ways:` + '\n\n' +
          R`* **74LS93**: a ÷2 and a ÷8 section. Join $Q_0$ to the second clock input and it is a 4-bit binary counter (÷16).` + '\n' +
          R`* **74LS90**: a ÷2 and a ÷5 section. Join $Q_0$ to the second clock and it counts in [[BCD]] (÷10, a [[Decade counter|decade counter]]); join the ÷5 output to the ÷2 input instead and the ÷10 output becomes a square wave.` + '\n' +
          R`* **74LS92**: a ÷2 and a ÷6 section, giving ÷12.` + '\n\n' +
          'They have gated **asynchronous** reset inputs (both reset pins high clears the counter at once; the ’90 also has a set-to-9 pair), but no parallel load. CMOS families offer dual versions (74HC390 decade, 74HC393 binary) and long single chains such as the 12-stage 74HC4040 and the 14-stage 74HC4060, which also contains an oscillator — a crystal and a 4060 make a complete timebase. Ripple counters are simple and frugal, but their outputs settle one after another, which matters as soon as you decode them. It also limits the speed when the whole count is read: the last of $n$ flip-flops settles $n \\cdot t_{pd}$ after the clock edge, so the count is only valid in time for the next edge if $f_{max} = 1/(n \\cdot t_{pd})$ or less. Four stages of 15 ns each need 60 ns, which allows about 16.7 MHz; twelve stages need 180 ns and allow only about 5.6 MHz.',
      },
      { type: 'figure', svg: ls90Svg(), caption: 'The two ways of wiring a ’90 as a divide-by-10. Both give one output cycle for every ten clocks; only the order of the two sections differs, and with it the shape of the output. (These chips count on the falling edge of the clock.)' },
      { type: 'text', md: '## Synchronous counters: the ’160 to ’163 family' },
      {
        type: 'text',
        md:
          R`In a [[Synchronous counter|synchronous counter]] all four flip-flops share one clock and change together. The 74HC160–163 are four versions of the same 16-pin chip: decade or 4-bit binary, with an asynchronous or a synchronous clear. All four have a **synchronous parallel load**: with $\overline{\text{LOAD}}$ low, the next clock edge copies the data inputs $D_0$–$D_3$ into the counter, which makes them [[Presettable counter|presettable counters]].`,
      },
      { type: 'figure', svg: pinsSvg(), caption: 'The 74HC163 as a block. Every control input except the clock is listed in the function table below; the bars over CLR and LOAD mean that they act when they are low.' },
      {
        type: 'table',
        caption: 'The 74HC160–163 family',
        head: ['Part', 'Counts', 'Clear', 'Load'],
        rows: [
          ['74HC160', 'decade, 0–9', 'asynchronous', 'synchronous'],
          ['74HC161', 'binary, 0–15', 'asynchronous', 'synchronous'],
          ['74HC162', 'decade, 0–9', 'synchronous', 'synchronous'],
          ['74HC163', 'binary, 0–15', 'synchronous', 'synchronous'],
        ],
      },
      {
        type: 'table',
        caption: 'What the control inputs do (↑ = rising clock edge, X = don’t care). Higher rows win.',
        head: ['$\\overline{\\text{CLR}}$', '$\\overline{\\text{LOAD}}$', 'CEP', 'CET', 'Clock', 'Action'],
        rows: [
          ['0', 'X', 'X', 'X', 'X or ↑', 'Clear to 0 (at once on ’160/’161, at the edge on ’162/’163)'],
          ['1', '0', 'X', 'X', '↑', 'Load $D_3$–$D_0$'],
          ['1', '1', '1', '1', '↑', 'Count up by one'],
          ['1', '1', '0', 'X', 'X', 'Hold'],
          ['1', '1', 'X', '0', 'X', 'Hold (and TC forced low)'],
        ],
      },
      {
        type: 'text',
        md:
          R`The terminal count output is $TC = CET \cdot (\text{count} = 9 \text{ or } 15)$: high during the last state, but only if the chip is enabled. Datasheets also call it the [[Ripple-carry output|ripple-carry output]] (RCO), and many of them name the two enables ENP and ENT instead of CEP and CET: same pins, same behavior. Why two enables? **CEP** is a plain enable; **CET** also gates TC, so a chain of chips can pass “everyone below me is at their last state” from one to the next.`,
      },
      { type: 'figure', svg: sequenceSvg(), caption: 'A 74HC163 through every row of the table. Read each clock edge with the control levels just before it: nothing happens between edges, not even the clear, and TC is high for exactly one period, during 15.' },
      { type: 'text', md: '## Counting both ways' },
      {
        type: 'text',
        md:
          R`Up/down counters add a direction. The **74HC190/191** (decade/binary) have one clock, a $\overline{\text{U}}$/D direction input and an active-low count enable; their TC goes high at 9 or 15 when counting up and at 0 when counting down, and a ripple-clock output $\overline{\text{RC}}$ pulses low during that state, while the clock is low, for cascading. Their parallel load $\overline{\text{PL}}$ is **asynchronous**: it loads at once, without a clock. The **74HC192/193** have two clocks instead, one for up and one for down, an asynchronous master reset (active-high) and load (active-low), and separate carry and borrow outputs ($\overline{\text{TC}}_U$, $\overline{\text{TC}}_D$) that plug straight into the next chip’s clocks. Typical jobs: tracking the position of a shaft from an encoder, or counting people in and out of a room.`,
      },
      { type: 'figure', svg: upDownSvg(), caption: 'A 74HC191 turning around. TC marks the last state before a rollover in the direction of travel: 15 on the way up, 0 on the way down. The ripple clock is the same signal cut down to the second half of the period.' },
      { type: 'text', md: '## Cascading for more digits' },
      { type: 'figure', svg: cascadeSvg(), caption: 'The step from 39 to 40 in a synchronous cascade (left) and a ripple cascade (right). On the left the tens chip is enabled while the units show 9 and steps on the same clock edge; on the right it is clocked by the units chip and steps a delay later (drawn much longer than it really is).' },
      {
        type: 'text',
        md:
          R`In a **synchronous cascade** every chip gets the same clock. The first chip’s CEP and CET are the count enable for the whole chain; each chip’s TC drives the next chip’s CET, and the later chips’ CEP pins go to the same enable (or to logic 1). The tens chip is therefore enabled exactly while the units chip shows 9, so it advances on the very edge that takes the units from 9 to 0. All outputs change together, $t_{pd}$ after the edge. The only cost is that TC must ripple through the CET chain within one clock period — a few nanoseconds per chip.` + '\n\n' +
          R`In a **ripple cascade** the next chip is clocked by the previous one. On falling-edge chips such as the ’90 and ’390 the top output $Q_3$ does it directly, because it falls exactly when the count rolls over from 9 to 0; on rising-edge chips the inverted TC does the same job. It needs no enable logic, but the tens digit changes only after the units digit has, so the delays add up just as they do inside a ripple counter.`,
      },
      {
        type: 'sim',
        id: 'bcd-cascade',
        params: { N: 100, method: 'sync', fclk: 5 },
        caption: 'Two decade counters cascaded synchronously. With N = 100 they simply count 00 to 99: watch the units TC go high at every 9, and the tens digit step on the same edge. Then try the modulus buttons, which the next section explains.',
      },
      { type: 'text', md: '## Dividing by any number' },
      {
        type: 'text',
        md:
          R`A counter that runs through N states and starts again divides its clock by N: any output, or the terminal count, repeats once every N clocks. A decade chip gives ÷10 and a binary one ÷16, but any [[Modulus|modulus]] is possible with a little logic. There are three ways:` + '\n\n' +
          R`1. **Synchronous clear** (’162, ’163). A gate decodes the **last** state, N − 1, and drives $\overline{\text{CLR}}$ low. Nothing happens until the next clock edge, which clears the counter — so the sequence is 0 … N − 1, every state lasts one full clock period, and nothing glitches.` + '\n' +
          R`2. **Preset load**. Let the counter run to its terminal count and use TC (inverted) to drive $\overline{\text{LOAD}}$; the next edge loads a preset P instead of rolling over to 0. The counter then runs from P up to its top state; the formula below gives the P that makes this N states. The outputs do not start at 0, which does not matter for a frequency divider.` + '\n' +
          R`3. **Asynchronous clear** (’160, ’161, ripple counters). A gate decodes N **itself** and clears the counter at once. The counter really does enter state N, for the few nanoseconds the gate and the clear take: a spike on the outputs, and a risk that the clear pulse is too short to reset every flip-flop reliably. It works, and the old books use it everywhere, but avoid it in new designs.`,
      },
      { type: 'figure', svg: clearGlitchSvg(), caption: 'Methods 1 and 3 dividing by 6. Both go 0 to 5 and start again, but the asynchronous version has to reach 6 before anything happens, and the sliver of 6 appears on the outputs every cycle.' },
      {
        type: 'formula',
        tex: R`P = M - N`,
        caption: 'Preset value for a divide-by-N counter that loads at its terminal count',
        where: [
          ['P', 'value loaded into the data inputs (in decimal; convert to binary or BCD for the pins)'],
          ['M', 'the natural modulus of the chain: 16 for one binary chip, 256 for two, 10 per decade chip, 100 for two'],
          ['N', 'the division ratio wanted'],
        ],
      },
      {
        type: 'example',
        title: 'Divide by 12 with a 74HC163',
        problem: 'Make a 74HC163 divide its clock by 12, first with its synchronous clear and then by presetting. Which count does each version run through?',
        steps: [
          '**Synchronous clear:** decode N − 1 = 11 = 1011. Only the 1s need decoding, because no smaller count contains all of them: a 3-input NAND of $Q_3$, $Q_1$ and $Q_0$ drives $\\overline{\\text{CLR}}$. The sequence is 0, 1, … 11, 0, …',
          '**Preset:** P = 16 − 12 = **4** = 0100. Tie $D_3D_2D_1D_0$ to 0100 and drive $\\overline{\\text{LOAD}}$ from TC through an inverter. At 15 the next edge loads 4: the sequence is 4, 5, … 15, 4, … — also 12 states.',
          'Either way, TC (or the decoder output) is high for one clock period in every 12, so a 1.2 kHz clock gives a 100 Hz pulse train.',
        ],
        answer: 'Clear version: NAND($Q_3$, $Q_1$, $Q_0$) → $\\overline{\\text{CLR}}$, counting 0–11. Preset version: load 4 at terminal count, counting 4–15.',
        solved: {
          svg: divide12Svg(),
          caption: 'The two circuits and the states each one runs through. The loop under each strip is the one step that is not plain counting.',
        },
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Two 74HC161 binary counters are cascaded into an 8-bit counter that loads a preset at its terminal count. What preset (in decimal) makes the chain divide by 200?',
          answer: 56, tolerance: 0,
          calc: '256-200',
          explain: 'Two 4-bit chips count 0–255, so M = 256 and P = 256 − 200 = **56** (0011 1000: load 3 into the upper chip and 8 into the lower). The chain then runs 56 … 255: 200 states.',
        },
      },
      {
        type: 'text',
        md: 'The simulator below has all three methods. Set N = 60 and compare them: the synchronous clear and the preset both give exactly 60 states per cycle, but only the clear version shows 00 to 59 on the display; the asynchronous clear passes through 60 for an instant every cycle.',
      },
      {
        type: 'sim',
        id: 'bcd-cascade',
        params: { N: 60, method: 'sync', fclk: 5 },
        caption: 'Divide by 60 three ways. In **Async clear**, step with *Clock once* up to 59 and then once more: the display passes through 60 before it clears.',
      },
      { type: 'text', md: '## Decoding the count' },
      {
        type: 'text',
        md:
          R`To act on a particular count — light a lamp at 5, stop at 12 — an AND gate watches the outputs: for 5 = 0101 in a 4-bit counter, $Y_5 = \overline{Q_3}\,Q_2\,\overline{Q_1}\,Q_0$. A 1-of-8 or 1-of-10 decoder chip does this for every state at once (see [Decoders and encoders](#lesson-decoders-encoders)).` + '\n\n' +
          R`On a ripple counter this produces [[Decoding spike|decoding spikes]]. Going from 7 to 0, the outputs do not jump from 111 to 000; $Q_0$ falls first, then $Q_1$, then $Q_2$, so for a moment the counter reads 110 and then 100. The decoder dutifully reports 6 and 4, each for one flip-flop delay. A few nanoseconds is enough to clock a flip-flop or reset a register somewhere else.` + '\n\n' +
          R`The cures: use a **synchronous** counter, whose outputs change together (to within a nanosecond or two); or **[[Strobe|strobe]]** the decoder — give it an enable input that is active only once the count has settled, for example during the second half of each clock period; or use a counter in which only one bit changes per step, such as a [[Johnson counter]] or a Gray-code counter, which cannot pass through a wrong state.`,
      },
      {
        type: 'sim',
        id: 'decoding-spikes',
        params: { mode: 'ripple', tpd: 15, strobe: false },
        caption: 'A 3-bit counter and a 1-of-8 decoder through one full count, 100 ns per clock. Count the red spikes, then switch on the strobe; then raise $t_{pd}$ to 25 ns and see the strobe arrive too early.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 4-bit ripple counter goes from 0111 to 1000. Which states can a decoder see on the way?',
          choices: ['0110, 0100 and 0000', 'Only 0111 and 1000', '1111, 1110 and 1100', '0011, 0001 and 0000'],
          answer: 0,
          explain: '$Q_0$ falls first (0110), which clocks $Q_1$ (0100), which clocks $Q_2$ (0000), which finally clocks $Q_3$ (1000). Each wrong state lasts one flip-flop delay — three potential spikes on one count.',
        },
      },
      { type: 'text', md: '## Sequences that are not just counting' },
      {
        type: 'text',
        md:
          'Clearing and presetting give a run of consecutive states. When the sequence skips about — 0, 2, 3, 5, 7 for a stepper drive, or the phases of a traffic light — design it as a [state machine](#lesson-fsm-design): list the states, choose a code for each, and derive the flip-flop inputs from a state table. Two rules apply to any counter with unused states: check where each unused state leads, and make sure every one of them returns to the main sequence within a few clocks. A counter that powers up in an unused state and stays there is said to **lock out** — the reason a power-on reset (see [One-shots, clock oscillators and power-on reset](#lesson-monostables-clocks)) and a clear input are worth having.',
      },
      { type: 'text', md: '## Two complete designs' },
      {
        type: 'steps',
        title: 'A seconds and minutes counter',
        items: [
          { title: 'A 1 Hz clock', md: 'Divide a 32.768 kHz watch crystal by $2^{15}$: a 74HC4060 holds the oscillator and divides by up to 16,384, and one more flip-flop makes ÷32,768. A faster crystal works too: 1 MHz through six decade counters gives 1 Hz. Plug-in clocks often skip the crystal and count the 60 Hz power line instead: ÷10 followed by ÷6 gives 1 Hz, and the power company keeps the long-term average very close to 60 Hz.' },
          { title: 'Seconds, units', md: 'A 74HC162 decade counter, enabled all the time, counts 0–9. Its TC enables the next stage.' },
          { title: 'Seconds, tens', md: 'A second 74HC162 enabled by the first one’s TC. A gate detects 5 on this chip **and** TC from the units: that is second 59. It drives $\\overline{\\text{CLR}}$ of the tens chip, so the next edge takes 59 to 00 in one step. The same signal is the 1-per-minute enable for the minutes stage.' },
          { title: 'Minutes and hours', md: 'Repeat the ÷10, ÷6 pair for minutes. Hours need ÷24 (decode 23, clear) or a 1–12 sequence (load 01 at the end of 12), and each digit drives a seven-segment display through a decoder — see [Displays](#lesson-displays) for multiplexing them.' },
        ],
      },
      { type: 'figure', svg: chainSvg(), caption: 'The whole clock as a chain of dividers. Whichever source is used, everything after it only ever divides by 10, 6 or 24, and each stage hands the next one pulse per rollover.' },
      {
        type: 'text',
        md:
          R`A **[[Frequency counter|frequency counter]]** turns the same chips into an instrument. Open an AND gate for exactly one second and count the pulses that get through: the count **is** the frequency in hertz. The second comes from a crystal oscillator divided down by decade counters (the [[Counter timebase|timebase]]); at the end of the gate a latch copies the count to the display, so the reading does not flicker, and the counters are cleared ready for the next gate. A shorter gate — 0.1 s or 10 ms — gives faster readings with less resolution: the result is always uncertain by ±1 count. [Bench instruments](#lesson-bench-instruments) shows how real counters get around this.`,
      },
      { type: 'figure', svg: freqCounterSvg(), caption: 'A frequency counter: a crystal timebase opens the gate for exactly 1 s, the decade counters count the input pulses, and the control block latches the result and clears the counters for the next measurement.' },
      {
        type: 'example',
        title: 'Reading a frequency counter',
        problem: 'A frequency counter has six decade counters. With a 0.1 s gate it latches the count 045270. What is the frequency, what is the resolution, and what is the highest frequency this gate time can show?',
        steps: [
          'f = count / gate time = 45,270 / 0.1 s = **452.7 kHz**.',
          'The count is uncertain by ±1, which is ±1/0.1 s = **±10 Hz**.',
          'Six digits overflow above 999,999 counts: 999,999 / 0.1 s ≈ **10 MHz**. A 1 s gate would resolve 1 Hz but overflow at 1 MHz.',
        ],
        answer: '452.7 kHz, ±10 Hz; up to about 10 MHz with a 0.1 s gate.',
      },
      {
        type: 'keys',
        title: 'On the calculator: frequency from the count',
        unit: 'Hz',
        calc: '45270/0.1',
        caption: 'Divide the latched count by the gate time; the ±1-count resolution is simply 1 divided by the gate time.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Tie the unused inputs',
        md: 'Every unused CMOS counter input — CEP, CET, the data inputs, the load and clear — must go to logic 1 or logic 0, never left floating. A floating $\\overline{\\text{LOAD}}$ that drifts low makes the counter load random data on some clock edges and not others, a fault that is miserable to find with an oscilloscope.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the course books',
        md: 'Kleitz Chapter 12 is the fullest guide to counter ICs, with the ripple chips (12-4), divide-by-N design (12-3), the synchronous and up/down families (12-7, 12-8) and system applications (12-5, 12-9). Maini 11.7 to 11.11 treat decade, presettable and cascaded counters, decoding and arbitrary sequences compactly. Sarkar 2.8.3 explains the decoding error, and 6.11 collects counter applications. Scherz 12.7 is a practical overview of the chips you can buy.',
      },
      {
        type: 'keypoints',
        items: [
          'Ripple counter ICs (’90, ’93, ’4040) are simple but settle one bit after another. Synchronous ones (’160–’163, ’190–’193) change all outputs together.',
          'The ’160–’163 have a synchronous load, two count enables (CEP, CET) and $TC = CET\\cdot$(last state). ’160/’161 clear asynchronously, ’162/’163 synchronously.',
          'Cascade synchronously: common clock, TC → CET of the next chip. The next digit advances on the same edge as the rollover.',
          'Divide by N with a synchronous clear at N − 1, or by loading $P = M - N$ at terminal count. An asynchronous clear at N works but leaves a glitch.',
          'Decoding a ripple counter gives spikes as it passes through wrong states; strobe the decoder or use a synchronous counter.',
          'A frequency counter is a timebase, a gate, decade counters and a latch: count for exactly 1 s and the count is the frequency.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which chip is a 4-bit **binary** counter with a **synchronous** clear?',
        choices: ['74HC163', '74HC161', '74HC162', '74HC160'],
        answer: 0,
        explain: '’160 and ’162 are decade counters, ’161 and ’163 binary. The lower-numbered pair (’160, ’161) clear asynchronously, the moment CLR goes low; ’162 and ’163 clear on the next clock edge.',
      },
      {
        type: 'numeric',
        q: 'A 74HC161 (4-bit binary) loads a preset at its terminal count. What preset, in decimal, makes it divide by 11?',
        answer: 5, tolerance: 0,
        calc: '16-11',
        explain: '$P = M - N$ = 16 − 11 = **5** (0101). It counts 5, 6, … 15: eleven states.',
      },
      {
        type: 'tf',
        q: 'In a synchronous cascade of two decade counters, the tens counter is clocked by the units counter’s terminal count.',
        answer: false,
        explain: 'Both chips share the same clock. The units TC goes to the tens chip’s **enable** (CET), so the tens counter advances on the same edge that takes the units from 9 to 0. Clocking the next chip from TC is a ripple cascade.',
      },
      {
        type: 'text',
        q: 'A 74HC162 should divide by 7 using its synchronous clear. Which count (in decimal) must the gate decode?',
        answer: ['6', 'six', '0110', '110'],
        explain: 'With a synchronous clear the gate decodes the last state, N − 1 = **6**; the next clock edge then clears the counter, giving 0 … 6. (An asynchronous clear would decode 7 itself.)',
      },
      {
        type: 'numeric',
        q: 'A frequency counter with a 1 s gate latches 50,012. With the gate changed to 10 ms, what count would you expect for the same input?',
        answer: 500, tolerance: 0.01,
        calc: '50012*10e-3',
        explain: 'The input is 50,012 Hz. In 10 ms it gives 50,012 × 0.01 = 500.12 pulses, so the counter shows **500** (or 501): one hundredth of the time, one hundredth of the count, and a resolution of ±100 Hz instead of ±1 Hz.',
      },
      {
        type: 'order',
        q: 'Put one measurement cycle of a frequency counter in order.',
        items: [
          'Clear the decade counters',
          'Open the gate for exactly the gate time',
          'Count the input pulses that pass through the gate',
          'Close the gate',
          'Copy the count into the display latches',
        ],
        explain: 'Clear, count for a precisely known time, stop, and latch — then start again. The latch lets the display show the last result steadily while the next count is under way.',
      },
      {
        type: 'multi',
        q: 'Which of these prevent decoding spikes? Select all that apply.',
        choices: [
          'Enabling the decoder with a strobe that arrives after the count has settled',
          'Using a synchronous counter instead of a ripple counter',
          'Decoding a Johnson counter, in which one bit changes per step',
          'Raising the clock frequency',
          'Using an asynchronous clear',
        ],
        answer: [0, 1, 2],
        explain: 'Spikes come from wrong states seen while the outputs change one after another. A strobe ignores that interval, a synchronous counter makes it vanishingly short, and a one-bit-per-step code has no wrong intermediate states. A faster clock changes nothing, and an asynchronous clear adds a glitch of its own.',
      },
      {
        type: 'match',
        q: 'Match each counter IC with its description.',
        pairs: [
          ['74LS90', 'ripple counter: a ÷2 and a ÷5 section'],
          ['74LS93', 'ripple counter: a ÷2 and a ÷8 section'],
          ['74HC162', 'synchronous decade counter with synchronous clear'],
          ['74HC161', 'synchronous binary counter with asynchronous clear'],
          ['74HC193', 'binary up/down counter with separate up and down clocks'],
        ],
        explain: 'The ’90 and ’93 are the classic two-section ripple chips; in the ’160–’163 family the even/odd and low/high numbers tell you decade/binary and asynchronous/synchronous clear; the ’192/’193 are the dual-clock up/down pair.',
      },
      {
        type: 'mcq',
        q: 'Why is a divide-by-N counter made with an **asynchronous** clear at N considered poor practice?',
        choices: [
          'The counter briefly enters state N, and the clear pulse may be too short to reset every flip-flop reliably',
          'It divides by N + 1 instead of N',
          'It needs a faster clock than the other methods',
          'Asynchronous clears only work on ripple counters',
        ],
        answer: 0,
        explain: 'The clear acts the moment N appears and removes its own cause, so N exists for only a few nanoseconds — a glitch on the outputs — and the clear pulse is as short as the slowest flip-flop allows. A synchronous clear at N − 1 or a preset avoids both problems.',
      },
      { type: 'gen', exercise: 'counter-divide' },
    ],
  });
})();
