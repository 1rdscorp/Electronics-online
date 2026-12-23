/* Digital → Implementation technology — lesson: Propagation delay, fan-out and noise margins */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.dlogic.svg;
  const F = EL.logic2Kit.fig;
  const C = F.C;
  const HOT = C.bad; // the critical path

  /* Input and output of an inverter: both propagation delays (50 % to 50 %) and the fall and rise time of the output. */
  function delayFig() {
    const W = 720;
    const H = 326;
    const xL = 100;
    const xR = 700;
    const inHi = 44;
    const inLo = 100;
    const oHi = 150;
    const oLo = 250;
    const sw = oLo - oHi;
    const t1 = 150; // the output starts to fall
    const tau1 = 40;
    const t2 = 424; // the output starts to rise
    const tau2 = 60;
    let s = S.open(W, H, 'Input and output voltage of an inverter against time. The input rises, and a little later the output falls: t PHL is the time from the 50 percent point of the input edge to the 50 percent point of the output edge. Later the input falls and the output rises more slowly: t PLH is measured the same way and is longer. The fall time of the output is measured from 90 to 10 percent of its swing, the rise time from 10 to 90 percent.');
    const in50 = (inHi + inLo) / 2;
    const o50 = (oHi + oLo) / 2;
    const y90 = oLo - 0.9 * sw;
    const y10 = oLo - 0.1 * sw;
    const lvl = (y, t) => S.line(xL, y, xR, y, { color: C.muted, width: 1, dash: '3 4' }) + S.text(xL - 8, y + 4.2, t, { size: 12, anchor: 'end', color: C.muted, raw: true });
    s += lvl(in50, '50 %') + lvl(y90, '90 %') + lvl(o50, '50 %') + lvl(y10, '10 %');
    s += S.text(xR, inLo - 10, 'input A', { size: 13.5, weight: 700, anchor: 'end' }) + S.text(xR, oHi - 12, 'output Y', { size: 13.5, weight: 700, anchor: 'end', color: C.dig });
    // input: straight ramps; output: the exponential edges of an RC load
    s += S.wire([[xL, inLo], [130, inLo], [142, inHi], [400, inHi], [412, inLo], [xR, inLo]], { width: 2.4 });
    const pts = [[xL, oHi], [t1, oHi]];
    for (let x = t1; x < t2; x += 3) pts.push([x, oHi + sw * (1 - Math.exp(-(x - t1) / tau1))]);
    for (let x = t2; x <= xR; x += 3) pts.push([x, oLo - sw * (1 - Math.exp(-(x - t2) / tau2))]);
    s += S.wire(pts, { color: C.dig, width: 2.6 });
    // propagation delays, 50 % to 50 %
    const yD = 126;
    [[136, t1 + tau1 * Math.LN2, 't_{PHL}'], [406, t2 + tau2 * Math.LN2, 't_{PLH}']].forEach(([a, b, lab]) => {
      s += S.line(a, in50, a, yD + 6, { color: C.ana, width: 1.4, dash: '3 3' }) + S.line(b, o50, b, yD - 6, { color: C.ana, width: 1.4, dash: '3 3' });
      s += '<circle cx="' + a + '" cy="' + in50 + '" r="3.6" style="fill:' + C.ana + '"/><circle cx="' + b.toFixed(1) + '" cy="' + o50 + '" r="3.6" style="fill:' + C.ana + '"/>';
      s += F.dim(a, b, yD, lab, { color: C.ana, size: 14.5, dx: 2, dy: -1 });
    });
    // fall and rise time of the output
    const yE = 282;
    const edge = (xa, ya, xb, yb, lab) => {
      s += S.line(xa, ya, xa, yE + 6, { color: C.field, width: 1.4, dash: '3 3' }) + S.line(xb, yb, xb, yE + 6, { color: C.field, width: 1.4, dash: '3 3' });
      s += F.dim(xa, xb, yE, lab, { color: C.field, size: 14.5, below: true, dy: 3 });
    };
    edge(t1 + tau1 * Math.log(1 / 0.9), y90, t1 + tau1 * Math.log(10), y10, 'fall time t_f');
    edge(t2 + tau2 * Math.log(1 / 0.9), y10, t2 + tau2 * Math.log(10), y90, 'rise time t_r');
    s += S.arrow(xR - 60, H - 14, xR, H - 14, { color: C.muted, width: 1.4, head: 7 }) + S.text(xR - 66, H - 10, 'time', { size: 12, anchor: 'end', color: C.muted });
    return s + S.close();
  }

  /* The four-gate network of the worked example. solved: arrival times at every node and the critical path in red. */
  function pathFig(solved) {
    const W = 660;
    const H = solved ? 266 : 250;
    const hot = solved ? HOT : null;
    let s = S.open(W, H, solved
      ? 'The circuit of the example with the time at which each signal settles. G1 is ready after 1.2 ns and G2 after 2.1 ns; G3 waits for the later of the two and is ready at 3.7 ns; G4 is ready at 4.7 ns. The critical path, in red, runs from C or D through G2, G3 and G4 to F.'
      : 'A four-gate circuit with the delay of each gate. A and B feed the NAND gate G1 (1.2 ns); C and D feed the XOR gate G2 (2.1 ns); G1 and G2 feed the NOR gate G3 (1.6 ns); G3 and the input E feed the NAND gate G4 (1.0 ns), whose output is F.');
    const st = (h) => (h && hot ? { color: hot, width: 2.6 } : {});
    const g1 = S.gateIO('nand', 110, 62, { h: 40, ins: ['A', 'B'], lead: 26, out: null });
    const g2 = S.gate('xor', 110, 158, { h: 40, color: hot || C.ink });
    const g3 = S.gate('nor', 290, 110, { h: 44, color: hot || C.ink });
    const g4 = S.gate('nand', 462, 132, { h: 44, color: hot || C.ink });
    [['C', 0], ['D', 1]].forEach(([n, k]) => {
      s += S.wire([[84, g2.ins[k][1]], g2.ins[k]], st(true)) + S.fx(78, g2.ins[k][1] + 5, n, { anchor: 'end', color: hot || C.ink });
    });
    s += g1.svg + F.route(g1.out, g3.ins[0], 240) + F.route(g2.out, g3.ins[1], 240, st(true)) + F.route(g3.out, g4.ins[0], 420, st(true));
    s += S.wire([[84, 226], [420, 226], [420, g4.ins[1][1]], g4.ins[1]]) + S.fx(78, 231, 'E', { anchor: 'end' });
    s += g2.svg + g3.svg + g4.svg;
    s += S.wire([g4.out, [g4.out[0] + 34, 132]], st(true)) + S.fx(g4.out[0] + 42, 137, 'F', { color: hot || C.ink });
    const tag = (x, y, n, d, h) => {
      s += S.text(x, y, n, { size: 13, weight: 700, anchor: 'end', color: h && hot ? hot : C.ink, raw: true });
      s += S.text(x + 6, y, d, { size: 13, weight: 600, mono: true, color: h && hot ? hot : C.muted, raw: true });
    };
    tag(126, 104, 'G1', '1.2 ns', false);
    tag(126, 200, 'G2', '2.1 ns', true);
    tag(308, 154, 'G3', '1.6 ns', true);
    tag(480, 178, 'G4', '1.0 ns', true);
    if (solved) {
      const at = (x, y, t, h) => (s += S.text(x, y, t, { size: 12.5, weight: 700, mono: true, anchor: 'middle', color: h ? HOT : C.muted, raw: true }));
      at(206, 53, '1.2 ns', false);
      at(206, 149, '2.1 ns', true);
      at(388, 101, '3.7 ns', true);
      at(g4.out[0] + 20, 121, '4.7 ns', true);
      s += S.text(84, 254, 'G3: the later of 1.2 and 2.1, plus 1.6 = 3.7 ns', { size: 13, weight: 600, color: C.muted, raw: true });
      s += S.text(420, 254, 'G4: 3.7 + 1.0 = 4.7 ns', { size: 13, weight: 600, color: HOT, raw: true });
    }
    return s + S.close();
  }

  /* Static-1 hazard of the multiplexer Y = S'A + SB on the Karnaugh map, with the Y waveform, and the cure. */
  function hazardFig() {
    const W = 720;
    const H = 318;
    const ones = [2, 3, 5, 7];
    let s = S.open(W, H, 'Karnaugh maps of the multiplexer Y, with rows S and columns A B. Left: the two groups, NOT S and A in the top row and S and B in the bottom row, touch in the column A B = 11 but do not overlap. When S falls with A = B = 1 the circuit moves from one group to the other, and because NOT S is late, Y dips to 0 for one inverter delay. Right: the extra group A B covers both cells of that column, and Y stays at 1.');
    const half = (ox, fixed) => {
      const loops = [{ cells: [2, 3], color: C.acc }, { cells: [5, 7], color: C.ana }];
      if (fixed) loops.push({ cells: [3, 7], color: C.good, ins: 2.5 });
      const k = S.kmap(3, (m) => (ones.includes(m) ? '1' : '0'), { x: ox, y: 26, cs: 48, names: ['S', 'A', 'B'], loops });
      s += k.svg;
      s += F.title(k.x0 + k.w / 2, 20, fixed ? 'With the consensus group A·B: no glitch' : 'Two groups that only touch: a hazard', { color: fixed ? C.good : C.ink });
      // the move 111 → 011
      const xa = k.cx(7) + 12;
      s += S.arrow(xa, k.cy(7) - 4, xa, k.cy(3) + 6, { color: HOT, width: 2.2, head: 8 });
      s += S.text(k.x0 + k.w + 12, k.y0 + k.h / 2 - 4, 'S: 1 → 0', { size: 14, weight: 700, color: HOT }) + S.text(k.x0 + k.w + 12, k.y0 + k.h / 2 + 14, 'A = B = 1', { size: 12.5, weight: 600, color: HOT });
      s += S.fx(k.x0 + k.w / 2, 198, fixed ? 'Y = ~S·A + S·B + A·B' : 'Y = ~S·A + S·B', { size: 16, anchor: 'middle' });
      // waveforms: S falls at slot 8, the inverted S follows 3 slots later
      const x0 = k.x0 - 6;
      const swd = 10;
      const n = 22;
      const rows = [
        ['S', Array.from({ length: n }, (_, i) => (i < 8 ? 1 : 0)), C.wire],
        ['~S', Array.from({ length: n }, (_, i) => (i < 11 ? 0 : 1)), C.wire],
        ['Y', Array.from({ length: n }, (_, i) => (!fixed && i >= 8 && i < 11 ? 0 : 1)), fixed ? C.good : HOT],
      ];
      if (!fixed) s += F.area(x0 + 8 * swd, 214, 3 * swd, 92, HOT, 0.12, 2);
      rows.forEach(([name, v, col], r) => {
        const yb = 238 + r * 32;
        s += S.fx(x0 - 10, yb - 4, name, { anchor: 'end', size: 15 }) + S.wave(x0, swd, yb, yb - 18, v, { color: col, width: 2.4 });
      });
      s += S.text(x0 + n * swd + 10, 298, fixed ? 'stays at 1' : 'glitch: one', { size: 12.5, weight: 700, color: fixed ? C.good : HOT });
      if (!fixed) s += S.text(x0 + n * swd + 10, 313, 'inverter delay', { size: 12.5, weight: 700, color: HOT });
    };
    half(18, false);
    s += F.divider(358, 12, 358, H - 10);
    half(378, true);
    return s + S.close();
  }

  /* A gate driving four inputs and the RC circuit its output transistor sees. */
  function loadFig() {
    const W = 720;
    const H = 246;
    let s = S.open(W, H, 'Left: one gate output drives the inputs of four other gates, a fan-out of 4. Right: what the output sees. The on-resistance of the pull-up transistor connects the supply to the output node, and three capacitances hang on that node: the output capacitance of the gate itself, the input capacitance of each driven gate, here four of them, and the capacitance of the wire. Together they are the load capacitance C L.');
    s += F.title(160, 24, 'A gate with a fan-out of 4');
    const d = S.gateIO('nand', 56, 132, { h: 40, ins: ['', ''], lead: 18, out: null });
    s += d.svg + S.wire([d.out, [168, 132]]) + S.wire([[168, 60], [168, 204]]);
    [60, 108, 156, 204].forEach((y) => {
      const g = S.gate('nand', 226, y + 7, { h: 28 });
      s += S.wire([[168, y], [g.ins[0][0], y]]) + S.wire([[g.ins[1][0] - 16, g.ins[1][1]], g.ins[1]]) + g.svg + S.wire([g.out, [g.out[0] + 14, y + 7]]);
      if (y !== 60 && y !== 204) s += S.dot(168, y);
    });
    s += S.dot(168, 132);
    s += F.note(118, 112, 'driver', { weight: 500 }) + F.note(288, 240, 'each input is a small capacitor', { weight: 500, size: 12 });
    s += S.arrow(330, 132, 372, 132, { color: C.acc, width: 2.4, head: 10 });
    // RC model
    const xn = 440;
    const yn = 120;
    s += F.title(560, 24, 'What the pull-up transistor has to charge', { color: C.acc });
    s += S.vdd(xn, 50, { label: false }) + S.text(xn, 43, 'V_{DD}', { size: 14.5, weight: 700, anchor: 'middle', color: C.pos }) + F.res(xn, 50, xn, yn, { len: 42 }) + S.text(xn - 14, 90, 'R_{on}', { size: 14.5, weight: 700, anchor: 'end', color: C.ana });
    s += S.wire([[xn, yn], [680, yn]]) + S.dot(xn, yn);
    const caps = [[500, 'C_{out}', 'its own'], [580, '4 · C_{in}', '4 inputs'], [660, 'C_{wire}', 'wiring']];
    caps.forEach(([x, name, what], i) => {
      s += F.cap(x, yn, 186) + S.gnd(x, 186) + (i < 2 ? S.dot(x, yn) : '');
      s += S.text(x - 16, 158, name, { size: 14.5, weight: 700, anchor: 'end', color: C.dig });
      s += F.note(x - 4, 218, what, { weight: 500, size: 12 });
    });
    s += S.text(xn + 12, yn - 9, 'output node', { size: 12, weight: 600, color: C.muted });
    s += S.text(560, 240, 'C_L = C_{out} + F · C_{in} + C_{wire}', { size: 14.5, weight: 700, anchor: 'middle' });
    return s + S.close();
  }

  /* Rising output edge of the worked example for fan-out 1 and 4: v = V_DD (1 − e^(−t/RC)). */
  function fanoutPlotFig() {
    const W = 660;
    const H = 318;
    const Ron = 2e3;
    const curves = [[1, 0.3 + 1 * 0.5, C.dig], [4, 0.3 + 4 * 0.5, C.ana]]; // fan-out, C_L in pF
    let s = S.open(W, H, 'Output voltage of the gate of the example after its input switches, as a fraction of the supply voltage, for a fan-out of 1 and of 4. Both curves rise exponentially toward the supply; with a load of 0.8 pF the output reaches 50 percent after 1.1 ns, with 2.3 pF only after 3.2 ns.');
    const P = F.plot({ x: 96, y: 26, w: 530, h: 216, x0: 0, x1: 12, y0: 0, y1: 1.05 });
    s += P.xticks([0, 2, 4, 6, 8, 10, 12]) + P.yticks([0, 0.5, 1], (v) => (v === 0 ? '0' : v === 1 ? '100 %' : '50 %')) + P.frame();
    s += P.xlabel('time after the gate starts to switch (ns)') + P.ylabel('output voltage (% of the supply)', 64);
    s += S.line(P.X(0), P.Y(0.5), P.X(12), P.Y(0.5), { color: C.muted, width: 1.2, dash: '4 4' });
    curves.forEach(([fo, cl, col], i) => {
      const tau = Ron * cl * 1e-12 * 1e9; // ns
      const t50 = Math.LN2 * tau;
      s += P.curve((t) => 1 - Math.exp(-t / tau), { color: col, width: 2.6 });
      s += S.line(P.X(t50), P.Y(0.5), P.X(t50), P.Y(0), { color: col, width: 1.4, dash: '3 3' }) + P.point(t50, 0.5, { color: col });
      s += S.text(P.X(t50) + 6, P.Y(0) - 8, t50.toFixed(1) + ' ns', { size: 13, weight: 700, mono: true, color: col, raw: true });
      const tl = i ? 7.2 : 3.4;
      const yl = 1 - Math.exp(-tl / tau);
      s += S.text(P.X(tl) + (i ? 6 : 8), P.Y(yl) + (i ? 24 : 20), 'F = ' + fo + ':  C_L = ' + cl.toFixed(1) + ' pF', { size: 14.5, weight: 700, color: col });
    });
    s += S.text(P.X(12) - 4, P.Y(0.5) - 7, '50 %: where t_{PLH} is read', { size: 14.5, weight: 600, anchor: 'end', color: C.muted });
    return s + S.close();
  }

  /* DC fan-out of standard TTL: the currents in the low and in the high state. */
  function ttlFanoutFig() {
    const W = 720;
    const H = 268;
    let s = S.open(W, H, 'DC loading of a standard TTL output that drives ten inputs. Left, output low: each input sends 1.6 mA out of its pin, and the driver has to sink the sum, 16 mA, to ground. Right, output high: each input takes 40 microamperes, and the driver has to source the sum, 0.4 mA.');
    const half = (ox, low) => {
      const col = C.ana;
      s += F.title(ox + 170, 24, low ? 'Output low: the driver sinks 10 × 1.6 mA' : 'Output high: the driver sources 10 × 40 µA', { color: low ? C.ink : C.ink });
      const d = S.gateIO('nand', ox + 40, 134, { h: 40, ins: ['', ''], lead: 16, out: null });
      const xt = ox + 176;
      s += d.svg + S.wire([d.out, [xt, 134]]) + S.wire([[xt, 70], [xt, 198]]);
      [70, 134, 198].forEach((y, i) => {
        const g = S.gate('nand', ox + 262, y + 7, { h: 28 });
        s += S.wire([[xt, y], [g.ins[0][0], y]]) + S.wire([[g.ins[1][0] - 14, g.ins[1][1]], g.ins[1]]) + g.svg + S.wire([g.out, [g.out[0] + 12, y + 7]]);
        const xa = ox + 218;
        s += S.head(xa + (low ? -7 : 7), y, low ? Math.PI : 0, { color: col, head: 11 });
        s += S.text(xa, y - 9, low ? '1.6 mA' : '40 µA', { size: 12.5, weight: 700, anchor: 'middle', color: col, raw: true });
        if (i === 1) s += S.dot(xt, y);
      });
      const xm = ox + 132;
      s += S.head(xm + (low ? -8 : 8), 134, low ? Math.PI : 0, { color: col, head: 13 });
      s += S.text(xm, 122, low ? '16 mA' : '0.4 mA', { size: 14, weight: 700, anchor: 'middle', color: col, raw: true });
      s += S.text(xm, 160, low ? 'I_{OL}' : 'I_{OH}', { size: 14.5, weight: 700, anchor: 'middle', color: col });
      s += S.text(ox + 208, 244, '… ten inputs in all', { size: 12.5, weight: 600, color: C.muted });
      s += S.text(ox + 24, 244, low ? 'output at 0.4 V or less' : 'output at 2.4 V or more', { size: 12.5, weight: 600, color: C.muted });
    };
    half(14, true);
    s += F.divider(360, 14, 360, H - 14);
    half(376, false);
    return s + S.close();
  }

  /* A 5 V output driving a 3.3 V input: the upper protection diode conducts into the 3.3 V rail. */
  function clampFig() {
    const W = 700;
    const H = 262;
    const y = 150;
    let s = S.open(W, H, 'A 5 V CMOS output wired to the input pin of a 3.3 V chip. Inside the chip a protection diode connects the pin to the 3.3 V supply rail and another connects ground to the pin. When the output is high, near 5 V, the upper diode conducts and current flows from the 5 V output through the pin into the 3.3 V rail.');
    s += F.box(20, 60, 170, 170, { fill: 'none', color: C.line, dash: '5 4', rx: 10 }) + F.note(105, 82, '5 V chip', { color: C.ink });
    const g = S.gate('buf', 96, y, { h: 34 });
    s += S.wire([[60, y], g.ins[0]]) + g.svg;
    s += F.box(330, 26, 350, 216, { fill: 'none', color: C.line, dash: '5 4', rx: 10 }) + F.note(606, 232, '3.3 V chip', { color: C.ink });
    const xp = 330;
    const xd = 410;
    const yr = 64;
    // the pin and the two protection diodes
    s += S.wire([[xd, y], [520, y]]) + F.diode(xd, yr, y) + F.diode(xd, y, 214) + S.gnd(xd, 214);
    const b = S.gate('buf', 520, y, { h: 30 });
    s += b.svg + S.wire([b.out, [b.out[0] + 26, y]]) + F.note(b.out[0] + 64, y + 4.5, 'to the logic', { weight: 500, size: 12 });
    s += S.line(370, yr, 640, yr, { color: C.pos, width: 2.6 }) + S.text(646, yr - 8, '3.3 V supply rail', { size: 13, weight: 700, anchor: 'end', color: C.pos });
    // the current path
    s += S.wire([g.out, [xd, y], [xd, y - 26]], { color: HOT, width: 3 }) + S.wire([[xd, y - 62], [xd, yr], [468, yr]], { color: HOT, width: 3 });
    s += S.head(250, y, 0, { color: HOT, head: 12 }) + S.head(xd, y - 68, -Math.PI / 2, { color: HOT, head: 12 }) + S.head(474, yr, 0, { color: HOT, head: 12 });
    s += '<rect x="' + (xp - 5) + '" y="' + (y - 7) + '" width="10" height="14" rx="2" style="fill:' + C.ink + '"/>' + S.dot(xd, y, { color: HOT });
    s += S.text(232, y - 12, 'high ≈ 5 V', { size: 13.5, weight: 700, anchor: 'middle', color: HOT });
    s += S.text(xp, y + 28, 'input pin', { size: 12, weight: 600, anchor: 'middle', color: C.muted });
    s += S.text(xd + 20, 106, 'protection diode: conducts when the', { size: 12.5, weight: 600, color: HOT }) + S.text(xd + 20, 122, 'pin is about 0.5 V above the rail', { size: 12.5, weight: 600, color: HOT });
    s += S.text(xd + 20, 190, 'second diode: for inputs below ground', { size: 12, weight: 500, color: C.muted });
    return s + S.close();
  }

  /* Dynamic power of the example against the supply voltage: P = α C V² f. */
  function powerFig() {
    const W = 620;
    const H = 312;
    const k = 0.15 * 400e-12 * 100e6 * 1e3; // mW per V²
    const pw = (v) => k * v * v;
    let s = S.open(W, H, 'Dynamic power of the logic block of the example against its supply voltage: a parabola, because the power grows with the square of the voltage. At 3.3 V the block uses 65.3 mW, at 1.2 V only 8.6 mW, about 7.6 times less.');
    const P = F.plot({ x: 78, y: 24, w: 500, h: 220, x0: 0, x1: 3.6, y0: 0, y1: 80 });
    s += P.xticks([0, 0.6, 1.2, 1.8, 2.4, 3, 3.6], (v) => v.toFixed(1)) + P.yticks([0, 20, 40, 60, 80]) + P.frame();
    s += P.xlabel('supply voltage (V)') + P.ylabel('dynamic power (mW)');
    s += P.curve(pw, { color: C.acc, width: 2.8 });
    [[3.3, C.ana], [1.2, C.good]].forEach(([v, col]) => {
      s += S.wire([[P.X(v), P.Y(0)], [P.X(v), P.Y(pw(v))], [P.X(0), P.Y(pw(v))]], { color: col, width: 1.4, dash: '3 3' }) + P.point(v, pw(v), { color: col });
      s += S.text(P.X(v) - 10, P.Y(pw(v)) - 9, v.toFixed(1) + ' V: ' + pw(v).toFixed(1) + ' mW', { size: 13.5, weight: 700, anchor: 'end', color: col, raw: true });
    });
    s += S.text(P.X(0.25), P.Y(50), 'P = α · C · V_{DD}² · f', { size: 15, weight: 700, color: C.acc });
    s += S.text(P.X(0.25), P.Y(42), 'α = 0.15, C = 400 pF, f = 100 MHz', { size: 12.5, weight: 600, color: C.muted, raw: true });
    return s + S.close();
  }

  /* Delay against power per gate on logarithmic axes, with lines of equal speed–power product. */
  function speedPowerFig() {
    const W = 680;
    const H = 372;
    let s = S.open(W, H, 'Power per gate against propagation delay for the families of the table, on logarithmic axes. Diagonal lines join points with the same speed-power product: 1, 10 and 100 pJ. Standard TTL sits on the 100 pJ line, 74S a little below it, 74LS near 20 pJ and 74ALS near 5 pJ. A 74HC gate is at about 8 pJ at 1 MHz and climbs straight up to about 80 pJ at 10 MHz.');
    const o = { x: 84, y: 24, w: 520, h: 280, x0: 1, x1: 30, y0: 0.3, y1: 50, xlog: true, ylog: true };
    const P = F.plot(o);
    s += P.xticks([1, 2, 3, 5, 10, 20, 30]) + P.yticks([0.3, 1, 3, 10, 30]) + P.frame();
    s += P.xlabel('propagation delay (ns)') + P.ylabel('power per gate (mW)');
    [1, 10, 100].forEach((e) => {
      const ta = Math.max(o.x0, e / o.y1);
      const tb = Math.min(o.x1, e / o.y0);
      s += S.line(P.X(ta), P.Y(e / ta), P.X(tb), P.Y(e / tb), { color: C.muted, width: 1.4, dash: '6 4' });
      const tl = e === 1 ? 1.25 : e === 10 ? 1.25 : 26;
      s += S.text(P.X(tl) + 8, P.Y(e / tl) - 4, e + ' pJ', { size: 12.5, weight: 700, color: C.muted, raw: true });
    });
    const pt = (t, p, name, dx, dy, an, col) => {
      s += P.point(t, p, { color: col || C.ana, r: 5.5 });
      s += S.text(P.X(t) + dx, P.Y(p) + dy, name, { size: 13, weight: 700, anchor: an || 'start', color: col || C.ana, raw: true });
    };
    pt(10, 10, '74', 10, -6);
    pt(3, 19, '74S', 10, -6);
    pt(9.5, 2, '74LS', 10, 4);
    pt(4, 1.2, '74ALS', -10, 4, 'end');
    const hc = (f) => 37e-12 * 25 * f * 1e3; // (C_pd + C_L) V² f in mW
    s += S.arrow(P.X(9), P.Y(hc(1e6)) - 8, P.X(9), P.Y(hc(1e7)) + 9, { color: C.dig, width: 2, head: 8 });
    pt(9, hc(1e6), '74HC at 1 MHz', -10, 5, 'end', C.dig);
    pt(9, hc(1e7), '74HC at 10 MHz', -10, 5, 'end', C.dig);
    s += S.arrow(P.X(21), P.Y(27), P.X(15.5), P.Y(16), { color: C.good, width: 2, head: 8 });
    s += S.text(P.X(30) - 6, P.Y(42), 'this way: faster, less power,', { size: 12.5, weight: 700, anchor: 'end', color: C.good }) + S.text(P.X(30) - 6, P.Y(42) + 16, 'less energy per switching event', { size: 12.5, weight: 700, anchor: 'end', color: C.good });
    return s + S.close();
  }

  EL.lesson({
    id: 'gate-timing',
    subcategory: 'logic-families',
    title: 'Propagation delay, fan-out and noise margins',
    summary: 'Real gates are not instant: how propagation delay and rise time are measured, how delays add up along the critical path and cause glitches, why fan-out slows a gate down, how to check that two logic families can talk to each other, and where the power goes.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Read $t_{PHL}$, $t_{PLH}$, rise time and fall time from waveforms and find the critical path delay of a gate network',
      'Explain how unequal path delays produce glitches (hazards) and remove a static hazard with a consensus term',
      'Explain why fan-out and load capacitance increase delay, and work out DC fan-out from datasheet currents',
      'Calculate the noise margins between two logic families and decide whether they can be connected safely',
      'Estimate static and dynamic power and compare logic families with the power–delay product',
    ],
    references: [
      { book: 'brown', where: 'Appendix B, sections B.8.3 Voltage Levels in Logic Gates, B.8.4 Noise Margin, B.8.5 Dynamic Operation of Logic Gates, B.8.6 Power Dissipation in Logic Gates and B.8.9 Fan-in and Fan-out in Logic Gates' },
      { book: 'brown', where: 'Chapter 9, section 9.6 Hazards (static and dynamic hazards)' },
      { book: 'mano', where: 'Chapter 2, section 2-7 Gate Propagation Delay; Chapter 5, section 5-1 The Design Space (technology parameters: fan-in, fan-out, noise margin, propagation delay, power)' },
      { book: 'hwang', where: 'Chapter 3, section 3.5 Timing Hazards and Glitches' },
      { book: 'merrick', where: 'Chapter 11, Getting Data in and Out with I/O and SerDes (electrical characteristics of I/O pins)' },
      { book: 'kleitz', where: 'Chapter 9, section 9-7 Comparing Logic Families' },
      { book: 'sarkar', where: 'Chapter 5, section 5.2 Logic Parameters (5.2.4 Speed Power Product)' },
      { book: 'maini', where: 'Chapter 5, section 5.9 Comparison of Different Logic Families' },
    ],
    tags: ['propagation delay', 'rise time', 'fall time', 'critical path', 'glitch', 'hazard', 'fan-out', 'load capacitance', 'noise margin', 'TTL', 'CMOS levels', 'level shifting', 'dynamic power', 'power-delay product'],
    blocks: [
      {
        type: 'text',
        md:
          'Think of a row of dominoes. Each one falls only after the previous one has hit it, so the last domino falls noticeably later than the first. A logic gate behaves the same way: its transistors have to charge or discharge the capacitance of the wires and inputs connected to its output, and that takes time — typically a fraction of a nanosecond inside a chip and several nanoseconds for a logic IC on a circuit board.\n\n' +
          'One gate delay is tiny, but a signal may pass through ten or twenty gates before it is used, and a 500 MHz clock leaves only 2 ns for the whole trip. In [Transistor switches and CMOS gates](#lesson-cmos-logic) you met the delay of a single gate. Here you will see how delays **add up**, what happens when two paths **race**, why **loading** a gate slows it down, and how to make sure two chips from **different logic families** understand each other.',
      },
      { type: 'text', md: '## Measuring a delay' },
      {
        type: 'text',
        md:
          'Datasheets measure delays between the **50 % points** of the edges: from the moment the input crosses half the supply voltage to the moment the output does. Because rising and falling outputs are produced by different transistors, there are two numbers:\n\n' +
          '* $t_{PHL}$ — the output goes from **H**igh to **L**ow,\n' +
          '* $t_{PLH}$ — the output goes from **L**ow to **H**igh.\n\n' +
          'The steepness of an edge is given separately by the **[[Rise time|rise time]]** $t_r$ (10 % to 90 % of the swing) and the **[[Fall time|fall time]]** $t_f$ (90 % to 10 %). Slow edges matter because a receiving input spends longer in its undefined region, where noise can make it switch more than once.',
      },
      {
        type: 'figure',
        svg: delayFig(),
        caption: 'An inverter. Both delays run from the 50 % point of the input edge to the 50 % point of the output edge; here $t_{PLH}$ is longer than $t_{PHL}$ because the pull-up transistor is weaker. The fall and rise times belong to the output edge alone, between its 10 % and 90 % levels.',
      },
      {
        type: 'formula',
        tex: R`t_{pd} = \frac{t_{PLH} + t_{PHL}}{2}`,
        caption: 'The propagation delay of a gate is often quoted as the average of its two delays',
        where: [
          ['t_{PLH}', 'delay of a rising output edge (50 % → 50 %)'],
          ['t_{PHL}', 'delay of a falling output edge (50 % → 50 %)'],
          ['t_{pd}', 'average [[Propagation delay|propagation delay]]; for worst-case design use the larger of the two'],
        ],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Reading a datasheet',
        md: 'Delay tables list *typical* and *maximum* values for a stated supply voltage, temperature range and load (for example $C_L$ = 50 pF). Design with the **maximum** values: the typical figure is what most chips achieve at room temperature, not what every chip guarantees on a hot day with a low supply.',
      },
      {
        type: 'sim',
        id: 'propagation-delay',
        params: { scene: 'chain', n: 2, fanout: 1 },
        caption: 'A chain of inverters driven by a square wave. The scope triggers on the edge of A and measures the delay to the output Y at the 50 % points. Add gates and watch the delay grow in steps of one gate delay; raise the fan-out and watch every edge slow down.',
      },
      { type: 'text', md: '## Delays add up: the critical path' },
      {
        type: 'text',
        md:
          'A signal traveling through several gates collects all their delays. Through a chain of $n$ identical gates the output follows the input about $n \\cdot t_{pd}$ later (for inverters the rising and falling delays alternate along the chain, so a rising input edge and a falling one take slightly different times).\n\n' +
          'A real network has many paths from its inputs to its outputs. The outputs are only valid after the **slowest** of them has settled. That slowest path is the **[[Critical path|critical path]]**. To find it, add up the gate delays along every input-to-output path and take the largest sum. Making the circuit faster means shortening *that* path — speeding up any other path changes nothing.',
      },
      {
        type: 'figure',
        svg: pathFig(false),
        caption: 'A small network; each gate is labeled with its worst-case delay. There are three kinds of path to F: from A or B, from C or D, and from E. The example finds the slowest.',
      },
      {
        type: 'example',
        title: 'Finding the critical path',
        problem: 'For the circuit in the figure, find the delay from each input to F, the critical path, and the highest rate at which new inputs could be applied if each result must settle before the next input change.',
        steps: [
          'A or B → G1 → G3 → G4: 1.2 + 1.6 + 1.0 = 3.8 ns.',
          'C or D → G2 → G3 → G4: 2.1 + 1.6 + 1.0 = **4.7 ns**.',
          'E → G4: 1.0 ns.',
          'The largest sum, 4.7 ns, belongs to the path through the XOR gate G2: that is the critical path.',
          'New inputs at most every 4.7 ns: $f_{max} = 1 / 4.7\\text{ ns} \\approx 213\\text{ MHz}$. (In a clocked system the flip-flop delays and setup time are added to this — see [Setup, hold and metastability](#lesson-sequential-timing).)',
        ],
        answer: 'Critical path C/D → G2 → G3 → G4 = 4.7 ns; about 213 MHz.',
      },
      {
        type: 'figure',
        svg: pathFig(true),
        caption: 'The same circuit with the time at which every signal has settled. A gate can only be ready one gate delay after its latest input, so G3 waits for G2, not for G1. The red path is the critical path.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Each inverter in a chain has $t_{PHL} = 1.2\\text{ ns}$ and $t_{PLH} = 1.8\\text{ ns}$. Using the average delay, how long does a signal take to pass through **5** inverters?',
          answer: 7.5,
          unit: 'ns',
          tolerance: 0.01,
          calc: '5*(1.8+1.2)/2',
          explain: '$t_{pd} = (1.8 + 1.2) / 2 = 1.5\\text{ ns}$, and five gates take $5 \\times 1.5 = $ **7.5 ns**.',
        },
      },
      { type: 'text', md: '## When paths race: glitches and hazards' },
      {
        type: 'text',
        md:
          'Unequal path delays cause another problem. Take the 2-to-1 [[Multiplexer|multiplexer]] $Y = \\overline{S}A + SB$ with $A = B = 1$. Whatever $S$ is, $Y$ should be 1. But when $S$ falls from 1 to 0, the term $SB$ turns off at once while $\\overline{S}A$ turns on only after the inverter has produced $\\overline{S}$. For one inverter delay **both** AND gates output 0 and $Y$ dips to 0: a **glitch**. A circuit that can produce such a glitch has a **[[Hazard|static hazard]]** (here a static-1 hazard: the output should stay at 1).\n\n' +
          'The cure comes from the [[Karnaugh map]]. The two product terms are adjacent groups that touch without overlapping; the glitch happens exactly when the input moves from one group to the other. Adding the **consensus term** $AB$ — a redundant group that covers the boundary — holds $Y$ at 1 during the change: $Y = \\overline{S}A + SB + AB$.',
      },
      {
        type: 'figure',
        svg: hazardFig(),
        caption: 'The hazard on the Karnaugh map. With A = B = 1, a falling S steps from the bottom group to the top one; while the inverted S is still on its way neither group is active and Y dips. The consensus group A·B spans both cells of the step and holds Y at 1.',
      },
      {
        type: 'sim',
        id: 'propagation-delay',
        params: { scene: 'glitch' },
        caption: 'The multiplexer Y = S̄A + SB with A = B = 1, shown as a logic-analyzer trace. Each time S falls, the late inverted S leaves both AND gates off for a moment and Y glitches. Make the inverter slower to widen the glitch, then switch on the consensus gate A·B.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Do glitches matter?',
        md: 'In a synchronous design, combinational outputs are only sampled by [[Flip-flop|flip-flops]] at the clock edge, after everything has settled, so glitches on data paths are harmless. They are dangerous wherever a signal acts **immediately**: on clock inputs, asynchronous resets, latch enables, or chip-select lines of memories. They also waste power, because every glitch charges and discharges capacitance for nothing.',
      },
      { type: 'text', md: '## Fan-out: every input is a load' },
      {
        type: 'text',
        md:
          'Each input a gate drives is a small capacitor — a few femtofarads inside a chip, a few picofarads for a logic IC including its pin and board trace. The output transistors charge this **load capacitance** through their on-resistance, so the delay grows roughly in proportion to it. Connect a gate to four inputs instead of one, and its edges become several times slower. That is why **[[Fan-out|fan-out]]** — the number of inputs an output drives — appears in every timing calculation.',
      },
      {
        type: 'figure',
        svg: loadFig(),
        caption: 'Every input connected to an output adds its capacitance to the load. When the output goes high, the pull-up transistor charges all of it through its on-resistance: an RC circuit, whose time constant grows with the fan-out.',
      },
      {
        type: 'formula',
        tex: R`t_{p} \approx 0.69\,R_{on}\,C_{L}, \qquad C_{L} = C_{out} + F \cdot C_{in} + C_{wire}`,
        caption: 'Delay of a gate output charging its load (RC model)',
        where: [
          ['R_{on}', 'on-resistance of the conducting output transistor(s)'],
          ['C_{out}', 'capacitance of the gate’s own output'],
          ['F', 'fan-out: number of inputs driven'],
          ['C_{in}', 'capacitance of one input'],
          ['C_{wire}', 'capacitance of the connecting wire'],
        ],
      },
      {
        type: 'example',
        title: 'Fan-out of 1 and of 4',
        problem: 'A gate has $R_{on} = 2\\text{ kΩ}$ for its pull-up, $C_{out} = 0.3\\text{ pF}$, and each driven input adds $C_{in} = 0.5\\text{ pF}$ (ignore the wires). Estimate $t_{PLH}$ for fan-outs of 1 and 4.',
        steps: [
          'F = 1: $C_L = 0.3 + 0.5 = 0.8\\text{ pF}$, $t_{PLH} \\approx 0.69 \\times 2\\text{ kΩ} \\times 0.8\\text{ pF} = 1.1\\text{ ns}$.',
          'F = 4: $C_L = 0.3 + 4 \\times 0.5 = 2.3\\text{ pF}$, $t_{PLH} \\approx 0.69 \\times 2\\text{ kΩ} \\times 2.3\\text{ pF} = 3.2\\text{ ns}$.',
          'Four loads make this gate almost three times slower — and every gate in a path with high fan-out adds its slowdown.',
        ],
        answer: 'About 1.1 ns at fan-out 1 and 3.2 ns at fan-out 4.',
      },
      {
        type: 'figure',
        svg: fanoutPlotFig(),
        caption: 'The rising output of the example, drawn from $v = V_{DD}\\,(1 - e^{-t/R_{on}C_L})$. The curve crosses 50 % after $0.69\\,R_{on}C_L$: almost three times later with four loads than with one, and the whole edge is slower too.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'The same gate ($R_{on} = 2\\text{ kΩ}$, $C_{out} = 0.3\\text{ pF}$, $C_{in} = 0.5\\text{ pF}$ per input) now drives **8** inputs. Estimate $t_{PLH}$.',
          answer: 5.93,
          unit: 'ns',
          tolerance: 0.02,
          calc: [{ expr: '0.3e-12+8*0.5e-12', label: '$C_L = C_{out} + F \\cdot C_{in}$', unit: 'F' }, { expr: '0.69*2e3*Ans', label: '$t_{PLH} \\approx 0.69\\,R_{on}\\,C_L$' }],
          explain: '$C_L = 0.3 + 8 \\times 0.5 = 4.3\\text{ pF}$, so $t_{PLH} \\approx 0.69 \\times 2\\text{ kΩ} \\times 4.3\\text{ pF} = $ **5.9 ns**. Doubling the fan-out from 4 to 8 does not double the delay (3.2 ns → 5.9 ns), because the gate’s own 0.3 pF is there whatever it drives.',
        },
      },
      {
        type: 'text',
        md:
          'For bipolar **[[TTL]]** chips there is also a hard **DC limit**: every TTL input draws a real current — it sources about 1.6 mA (standard TTL) when held low and takes a small current when high. An output can only sink or source so much before its levels leave the guaranteed range, so the DC fan-out is the smaller of two ratios:',
      },
      {
        type: 'formula',
        tex: R`F_{max} = \min(I_{OL} / I_{IL},\; I_{OH} / I_{IH})`,
        caption: 'DC fan-out from datasheet currents (use magnitudes)',
        where: [
          ['I_{OL}, I_{OH}', 'current the output can sink when low / source when high while still meeting $V_{OL}$ / $V_{OH}$'],
          ['I_{IL}, I_{IH}', 'current one input draws when low / high'],
        ],
      },
      {
        type: 'text',
        md: 'With standard TTL figures, $I_{OL} = 16\\text{ mA}$ and $I_{IL} = 1.6\\text{ mA}$ give 10 loads, and $I_{OH} = 0.4\\text{ mA}$ with $I_{IH} = 40\\text{ µA}$ also gives 10: a fan-out of **10**. CMOS inputs draw almost no DC current (well under 1 µA), so their DC fan-out runs into the thousands; for CMOS the real limit is the speed lost to capacitance. Large fan-outs such as clock or reset nets are therefore driven through **buffer trees**: one gate drives a few buffers, each of which drives a few more.',
      },
      {
        type: 'figure',
        svg: ttlFanoutFig(),
        caption: 'Why a standard TTL output drives ten inputs. In the low state the current comes out of the inputs and the driver must sink all of it; in the high state the driver supplies a much smaller current to each input. Both limits happen to give 10.',
      },
      { type: 'text', md: '## Noise margins between logic families' },
      {
        type: 'text',
        md:
          'A **[[Logic family|logic family]]** is a set of chips made with the same technology and the same supply voltage, [[Logic level|logic levels]], speed and drive strength. Within one family the [[Noise margin|noise margins]] are positive by design. Problems start when you connect **different** families — a 5 V sensor board to a 3.3 V microcontroller, an old TTL chip to a modern CMOS one. Then you have to compare the driver’s guaranteed output levels with the receiver’s input thresholds yourself:\n\n' +
          '$$NM_H = V_{OH(driver)} - V_{IH(receiver)}, \\qquad NM_L = V_{IL(receiver)} - V_{OL(driver)}$$\n\n' +
          'Both margins must be positive — and large enough for the noise on your wiring.',
      },
      {
        type: 'table',
        caption: 'Typical worst-case levels of common families (rounded; always check the datasheet of the actual part). The 74HC row holds the datasheet figures for 4.5 V, the low end of its 5 V supply range; its input thresholds are 70 % and 30 % of the supply. The CMOS output levels are for a light load (other CMOS inputs, which draw almost no current); with the full 4 mA rated load a 74HC output only guarantees about 3.84 V and 0.33 V.',
        head: ['Family', 'Supply', '$V_{OH}$ min', '$V_{OL}$ max', '$V_{IH}$ min', '$V_{IL}$ max'],
        rows: [
          ['TTL (74xx)', '5 V', '2.4 V', '0.4 V', '2.0 V', '0.8 V'],
          ['CMOS 74HC', '5 V', '4.4 V', '0.1 V', '3.15 V', '1.35 V'],
          ['CMOS 74HCT (TTL inputs)', '5 V', '4.4 V', '0.1 V', '2.0 V', '0.8 V'],
          ['LVCMOS', '3.3 V', '2.9 V', '0.4 V', '2.0 V', '0.8 V'],
          ['LVCMOS', '1.8 V', '1.35 V', '0.45 V', '1.17 V', '0.63 V'],
        ],
      },
      {
        type: 'example',
        title: 'Can a TTL output drive a 74HC input?',
        problem: 'Use the table to find both noise margins when a TTL output drives a 74HC input, and when it drives a 74HCT input instead.',
        steps: [
          'TTL → 74HC: $NM_H = 2.4 - 3.15 = -0.75\\text{ V}$ — **negative**. A guaranteed TTL high may sit inside the HC input’s undefined region; $NM_L = 1.35 - 0.4 = 0.95\\text{ V}$ is fine, but one bad margin is enough to fail.',
          'TTL → 74HCT: $NM_H = 2.4 - 2.0 = 0.4\\text{ V}$ and $NM_L = 0.8 - 0.4 = 0.4\\text{ V}$ — both positive.',
          'That is exactly what the HCT family is for: CMOS chips with TTL-compatible input thresholds. The same trick lets a 3.3 V output drive a 5 V HCT input ($NM_H = 2.9 - 2.0 = 0.9\\text{ V}$).',
        ],
        answer: 'TTL → HC fails (NM_H = −0.75 V); TTL → HCT works with 0.4 V margins.',
      },
      {
        type: 'sim',
        id: 'noise-margin',
        params: { driver: 'ttl', receiver: 'hc', noise: 0.25 },
        caption: 'Choose a driving and a receiving family. The ladders show the guaranteed output levels next to the input thresholds; the trace on the right is a bit stream at worst-case levels plus noise, read in the middle of each bit. Errors appear when a margin is negative or when the noise exceeds the smaller margin.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Higher voltage into a lower-voltage input',
        md: 'The opposite direction can be destructive. A 5 V CMOS output swings almost to 5 V, but a 3.3 V input is usually rated for at most its supply plus about 0.3–0.5 V. Above that, current flows through the input protection diode into the 3.3 V supply; it can damage the input or even lift the whole 3.3 V rail. Use a **[[Level shifter|level shifter]]**, a resistor divider (for slow signals), or a part whose datasheet explicitly says its inputs are 5 V tolerant.',
      },
      {
        type: 'figure',
        svg: clampFig(),
        caption: 'What happens inside the 3.3 V chip. Its input pin is tied to its own supply rail through a protection diode, so a 5 V high level pushes current through that diode into the 3.3 V rail.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 1.8 V LVCMOS output is wired straight to a 3.3 V LVCMOS input. With the levels in the table, what goes wrong?',
          choices: [
            '$NM_H$ is negative: the guaranteed high of 1.35 V is below the 2.0 V the input needs',
            '$NM_L$ is negative: the guaranteed low of 0.45 V is too high for the input',
            'The 1.8 V output overstresses the 3.3 V input',
            'Nothing: both noise margins are positive',
          ],
          answer: 0,
          explain: '$NM_H = 1.35 - 2.0 = -0.65\\text{ V}$: a high may never be recognized. $NM_L = 0.8 - 0.45 = 0.35\\text{ V}$ is fine, and 1.8 V cannot overstress a 3.3 V input. So a low-voltage output into a higher-voltage input fails on the **high** level, while the opposite direction risks over-voltage; both need a level shifter.',
        },
      },
      { type: 'text', md: '## Where the power goes' },
      {
        type: 'text',
        md:
          'Logic draws power in two ways. **[[Static power]]** flows even when nothing switches: the bias currents of TTL transistors, and in CMOS the small [[Leakage current|leakage]] through transistors that are “off” — tiny per transistor, but significant in chips with billions of them. **[[Dynamic power]]** is spent every time a node switches, charging its capacitance from the supply and then dumping that charge to ground. As you saw in the CMOS lesson it depends on the switched capacitance, the square of the supply voltage and the clock frequency:',
      },
      {
        type: 'formula',
        tex: R`P_{dyn} = \alpha\,C\,V_{DD}^{2}\,f`,
        caption: 'Dynamic power of a CMOS circuit',
        where: [
          ['\\alpha', 'activity factor: fraction of the capacitance that switches per clock cycle'],
          ['C', 'total switched capacitance'],
          ['V_{DD}', 'supply voltage'],
          ['f', 'clock frequency'],
        ],
      },
      {
        type: 'example',
        title: 'Lowering the supply voltage',
        problem: 'A logic block switches $C = 400\\text{ pF}$ in total with activity $\\alpha = 0.15$ at $f = 100\\text{ MHz}$. Find its dynamic power at $V_{DD} = 3.3\\text{ V}$ and at $1.2\\text{ V}$.',
        steps: [
          'At 3.3 V: $P = 0.15 \\times 400\\text{ pF} \\times (3.3\\text{ V})^2 \\times 100\\text{ MHz} = 65.3\\text{ mW}$.',
          'At 1.2 V: $P = 0.15 \\times 400\\text{ pF} \\times (1.2\\text{ V})^2 \\times 100\\text{ MHz} = 8.6\\text{ mW}$.',
          'The ratio is $(3.3 / 1.2)^2 \\approx 7.6$: lowering the supply is the most effective way to save power — which is why chip core voltages have fallen from 5 V to around 1 V.',
        ],
        answer: '65 mW at 3.3 V, 8.6 mW at 1.2 V.',
      },
      {
        type: 'figure',
        svg: powerFig(),
        caption: 'The example as a curve. Capacitance, activity and frequency only scale the parabola; the supply voltage moves you along it, and the lower part of the curve is very flat.',
      },
      {
        type: 'text',
        md: 'Speed and power pull against each other: a gate can switch faster if it uses bigger transistors and more current. To compare logic families fairly, multiply the two. The **[[Power-delay product|power–delay product]]** is roughly the energy used for one switching event — the smaller, the better.',
      },
      {
        type: 'formula',
        tex: R`PDP = P_{avg} \cdot t_{pd}`,
        caption: 'Power–delay product (an energy, in joules)',
        where: [
          ['P_{avg}', 'average power of one gate'],
          ['t_{pd}', 'propagation delay of the gate'],
        ],
      },
      {
        type: 'text',
        md: 'A classic 5 V TTL gate used about 10 mW and switched in about 10 ns: $PDP \\approx 100\\text{ pJ}$. A gate inside a modern low-voltage chip may use around 20 µW while switching in 0.05 ns: about 1 fJ — some hundred thousand times less energy per operation, which is what makes billion-transistor chips possible at all.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A gate has an average power of $2\\text{ mW}$ and a propagation delay of $5\\text{ ns}$. What is its power–delay product in picojoules?',
          answer: 10,
          unit: 'pJ',
          tolerance: 0.01,
          calc: '2e-3*5e-9',
          explain: '$PDP = 2\\text{ mW} \\times 5\\text{ ns} = 10 \\times 10^{-12}\\text{ J} = $ **10 pJ**.',
        },
      },
      { type: 'text', md: '## Speed–power product across the families' },
      {
        type: 'text',
        md:
          'Data books for the bipolar families call the same figure the **[[Speed–power product|speed–power product]]** and quote it for one gate at a 50 % duty cycle. It is the number that told designers in the 1970s and 1980s which TTL subfamily to choose: the Schottky families bought speed by stopping saturation, and the low-power ones cut currents with larger resistors.',
      },
      {
        type: 'table',
        caption: 'Typical figures per gate. For CMOS the power — and so the product — depends on the switching frequency and the load: the 74HC rows use $P = (C_{pd} + C_L)\\,V_{DD}^2\\,f$ with $C_{pd} \\approx 22\\text{ pF}$, a 15 pF load and 5 V.',
        head: ['Family', 'Delay', 'Power per gate', 'Speed–power product'],
        rows: [
          ['74 (standard TTL)', '10 ns', '10 mW', '100 pJ'],
          ['74S (Schottky)', '3 ns', '19 mW', '57 pJ'],
          ['74LS (low-power Schottky)', '9.5 ns', '2 mW', '19 pJ'],
          ['74ALS', '4 ns', '1.2 mW', '4.8 pJ'],
          ['74HC at 1 MHz', '9 ns', 'about 0.9 mW', 'about 8 pJ'],
          ['74HC at 10 MHz', '9 ns', 'about 9 mW', 'about 80 pJ'],
        ],
      },
      {
        type: 'figure',
        svg: speedPowerFig(),
        caption: 'The table as a map. Each dashed line joins gates with the same speed–power product, so progress means moving toward the lower left, across the lines. The TTL families stay where they are; the 74HC point climbs straight up as the switching frequency rises.',
      },
      {
        type: 'text',
        md:
          'For TTL the power is almost independent of frequency, so one number describes the family. For CMOS it is not: at low frequencies a 74HC gate beats every TTL subfamily, but its power — and its speed–power product — rises in proportion to the switching rate, and by a few megahertz it has lost its lead over LS (whose power also rises with frequency, but far more slowly). That is why CMOS datasheets give a power-dissipation capacitance $C_{pd}$ instead, from which you work out the power at your own frequency. The full comparison, including ECL and the newer CMOS series, is in the table at the end of [TTL, ECL and the logic families](#lesson-ttl-logic).',
      },
      {
        type: 'keypoints',
        items: [
          R`Delays are measured between 50 % points: $t_{PHL}$ for a falling output, $t_{PLH}$ for a rising one; $t_{pd}$ is their average. Rise and fall times are measured from 10 % to 90 %.`,
          'Delays add along a path. The path with the largest total delay — the critical path — sets how fast the circuit can work.',
          R`Paths with different delays can race and cause glitches (hazards). A static-1 hazard in a sum of products is removed by adding the consensus term, e.g. $AB$ in $\overline{S}A + SB$.`,
          R`Each driven input adds load capacitance, so delay grows with fan-out: $t_p \approx 0.69\,R_{on}C_L$. TTL also has a DC fan-out limit, $\min(I_{OL}/I_{IL},\, I_{OH}/I_{IH})$.`,
          R`Between families check $NM_H = V_{OH} - V_{IH}$ and $NM_L = V_{IL} - V_{OL}$; both must be positive. TTL or 3.3 V outputs need HCT-type inputs on 5 V CMOS, and 5 V outputs need a level shifter into 3.3 V inputs.`,
          R`Power = static (leakage, bias) + dynamic ($\alpha C V_{DD}^2 f$). The power–delay product $P \cdot t_{pd}$ is the energy per switching event.`,
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Between which points is $t_{PHL}$ of an inverter measured?',
        choices: [
          'From the 50 % point of the rising input to the 50 % point of the falling output',
          'From the 10 % point to the 90 % point of the falling output',
          'From the start of the input edge to the end of the output edge',
          'From the 50 % point of the falling input to the 50 % point of the rising output',
        ],
        answer: 0,
        explain: 'Delays are measured 50 % to 50 %. For an inverter a rising input produces the falling (high-to-low) output, so that pair of edges gives $t_{PHL}$. The last choice describes $t_{PLH}$; 10 % → 90 % is a rise or fall time.',
      },
      {
        type: 'numeric',
        q: 'A gate has $t_{PLH} = 3\\text{ ns}$ and $t_{PHL} = 2\\text{ ns}$. What is its average propagation delay?',
        answer: 2.5,
        unit: 'ns',
        tolerance: 0.01,
        calc: '(3+2)/2',
        explain: '$t_{pd} = (3 + 2) / 2 = $ **2.5 ns**.',
      },
      {
        type: 'match',
        q: 'Match each quantity with its definition.',
        pairs: [
          ['Rise time', 'time from 10 % to 90 % of a rising edge'],
          ['Critical path', 'the input-to-output path with the largest total delay'],
          [R`$NM_L$`, R`$V_{IL} - V_{OL}$`],
          ['Power–delay product', 'average power × propagation delay'],
        ],
        explain: 'Rise time describes edge speed, the critical path sets circuit speed, $NM_L$ is the low-level noise margin and the power–delay product is the energy per switching event.',
      },
      {
        type: 'mcq',
        q: 'A circuit has three input-to-output paths with delays 4.1 ns, 6.3 ns and 5.2 ns. What limits how quickly the inputs may change?',
        choices: ['The 6.3 ns path', 'The 4.1 ns path', 'The average, 5.2 ns', 'The sum, 15.6 ns'],
        answer: 0,
        explain: 'The outputs are valid only after the **slowest** path has settled, so the 6.3 ns critical path sets the limit.',
      },
      {
        type: 'tf',
        q: R`Adding the consensus term $AB$ to $Y = \overline{S}A + SB$ removes the glitch that can occur when $S$ changes while $A = B = 1$.`,
        answer: true,
        explain: 'With A = B = 1 the term AB is 1 regardless of S, so it holds Y high while the other two terms hand over.',
      },
      {
        type: 'multi',
        q: 'Which changes make a CMOS gate output switch more slowly? Select all that apply.',
        choices: ['Driving more inputs (higher fan-out)', 'A longer wire on the output', 'Driving fewer inputs', 'Using a much weaker (higher-resistance) output transistor'],
        answer: [0, 1, 3],
        explain: 'Delay ≈ 0.69 R·C: more inputs and longer wires add capacitance, a weaker transistor adds resistance. Fewer loads make it faster.',
      },
      {
        type: 'numeric',
        q: 'An output can sink 8 mA and source 0.8 mA within spec. Each input draws 0.5 mA when low and 40 µA when high. What is the DC fan-out?',
        answer: 16,
        tolerance: 0,
        calc: [{ expr: '0.8e-3/40e-6', label: 'High: $I_{OH} / I_{IH}$' }, { expr: '8/0.5', label: 'Low: $I_{OL} / I_{IL}$ — the smaller ratio limits', round: 'down' }],
        explain: 'Low: 8 / 0.5 = 16. High: 0.8 mA / 40 µA = 20. The smaller ratio limits: **16** inputs.',
      },
      {
        type: 'mcq',
        q: 'A 3.3 V LVCMOS output ($V_{OH}$ = 2.9 V, $V_{OL}$ = 0.4 V) must drive a 5 V chip. Which receiving family gives positive noise margins?',
        choices: ['74HCT ($V_{IH}$ = 2.0 V, $V_{IL}$ = 0.8 V)', '74HC ($V_{IH}$ = 3.15 V, $V_{IL}$ = 1.35 V)', 'Both', 'Neither'],
        answer: 0,
        explain: 'HCT: $NM_H$ = 2.9 − 2.0 = 0.9 V and $NM_L$ = 0.8 − 0.4 = 0.4 V. HC: $NM_H$ = 2.9 − 3.15 = −0.25 V, so a high may not be recognized.',
      },
      {
        type: 'numeric',
        q: 'A circuit switches 500 pF with activity factor 0.2 at 200 MHz from a 1.0 V supply. What is its dynamic power in milliwatts?',
        answer: 20,
        unit: 'mW',
        tolerance: 0.02,
        calc: '0.2*500e-12*1^2*200e6',
        explain: '$P = 0.2 \\times 500\\text{ pF} \\times (1.0\\text{ V})^2 \\times 200\\text{ MHz} = 0.02\\text{ W} = $ **20 mW**.',
      },
      { type: 'gen', exercise: 'critical-path-delay' },
    ],
  });
})();
