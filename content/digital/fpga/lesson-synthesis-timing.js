/* HDL & FPGA design — lesson: Synthesis, place & route and timing */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.fpgaKit.svg;

  const C = S.C;

  /* The build as a strip of stages: what goes in, what each stage produces, and the loop back when timing fails. */
  function flowFig() {
    const W = 750, H = 262;
    let s = S.open(W, H, 'The FPGA build as six stages in a row: elaboration, synthesis, placement, routing, timing analysis and bitstream generation. The HDL files go into elaboration. Elaboration finds the registers, memories and operators; synthesis gives a netlist of LUTs, flip-flops, block RAM and DSP; placement gives every part a site on the chip; routing chooses wires and switches for every net; timing analysis gives the slack of every path; the last stage writes the file that configures the chip. The constraints, pins, clock periods and I/O delays, feed placement, routing and timing analysis. A dashed arrow leads from timing analysis back to the start: with negative slack, change the design or the constraints and build again.');
    const bw = 110, gap = 16, x0 = 5, by = 78, bh = 44;
    const st = [
      ['Elaboration', ['finds the registers,', 'memories and', 'operators']],
      ['Synthesis', ['a netlist of LUTs,', 'flip-flops, block', 'RAM and DSP']],
      ['Placement', ['a site on the chip', 'for every part']],
      ['Routing', ['wires and switches', 'for every net']],
      ['Timing analysis', ['the slack of', 'every path']],
      ['Bitstream', ['the file that', 'configures the chip']],
    ];
    const cx = (i) => x0 + i * (bw + gap) + bw / 2;
    // constraints
    s += S.rect(cx(2) - bw / 2, 14, cx(4) - cx(2) + bw, 30, { rx: 6, tint: C.an, opacity: 0.1, width: 1.6 });
    s += S.text(cx(3), 34, 'constraints: pins, clock periods, I/O delays', { anchor: 'middle', size: 12.5, weight: 600, color: C.an });
    [2, 3, 4].forEach((i) => (s += S.arrow(cx(i), 44, cx(i), by, { color: C.an, width: 1.8 })));
    s += S.text(cx(0), 34, 'HDL files', { anchor: 'middle', size: 13, weight: 700 }) + S.arrow(cx(0), 44, cx(0), by, { color: C.wire, width: 2 });
    st.forEach(([name, out], i) => {
      const x = cx(i) - bw / 2;
      s += S.block(x, by, bw, bh, name, { tint: i === 4 ? C.good : C.dig, size: 13 });
      if (i < st.length - 1) s += S.arrow(x + bw, by + bh / 2, x + bw + gap, by + bh / 2, { color: C.wire, width: 2, head: 7 });
      out.forEach((l, k) => (s += S.note(cx(i), by + bh + 20 + k * 16, l, { anchor: 'middle', size: 12 })));
    });
    // loop back
    s += S.line([[cx(4), by + bh + 44], [cx(4), 214], [cx(0), 214]], { color: C.bad, width: 1.8, dash: '5 4' }) + S.arrow(cx(0), 214, cx(0), by + bh + 62, { color: C.bad, width: 1.8 });
    s += S.text((cx(0) + cx(4)) / 2, 236, 'negative slack: change the design or the constraints, and build again', { anchor: 'middle', size: 12.5, weight: 600, color: C.bad });
    return s + S.close();
  }

  /* The parity example: ten inputs covered with 4-input and with 6-input LUTs. */
  function parityFig() {
    const W = 750, H = 300;
    let s = S.open(W, H, 'The 10-bit parity of the example as LUT networks. Left, with 4-input LUTs: LUT 1 takes bits 0 to 3, LUT 2 takes bits 4 to 7, and LUT 3 takes the outputs of LUT 1 and LUT 2 with bits 8 and 9: three LUTs in two levels. Right, with 6-input LUTs: LUT 1 takes bits 0 to 5, and LUT 2 takes its output with bits 6 to 9, five of its six inputs: two LUTs in two levels.');
    const yb = (i) => 64 + i * 23;
    const ins = (x) => {
      let t = '';
      for (let i = 0; i < 10; i++) t += S.text(x, yb(i) + 4.5, 'b' + i, { mono: true, size: 12.5, anchor: 'end', color: C.mut, weight: 600 });
      return t;
    };
    const lut = (x, y0, y1, name, sub) => S.rect(x, y0, 84, y1 - y0, { tint: C.dig }) + S.text(x + 42, (y0 + y1) / 2 - 2, name, { anchor: 'middle', weight: 700, color: C.dig }) + S.note(x + 42, (y0 + y1) / 2 + 15, sub, { anchor: 'middle', size: 12 });
    // k = 4
    s += S.title(190, 24, '4-input LUTs: 3 LUTs, 2 levels');
    s += ins(46);
    for (let i = 0; i < 8; i++) s += S.wire([[52, yb(i)], [96, yb(i)]]);
    s += S.wire([[180, yb(1.5)], [214, yb(1.5)], [214, yb(5)], [244, yb(5)]]);
    s += S.wire([[180, yb(5.5)], [200, yb(5.5)], [200, yb(6)], [244, yb(6)]]);
    s += S.wire([[52, yb(8)], [214, yb(8)], [214, yb(7)], [244, yb(7)]]) + S.wire([[52, yb(9)], [228, yb(9)], [228, yb(8)], [244, yb(8)]]);
    s += lut(96, yb(0) - 9, yb(3) + 9, 'LUT 1', 'XOR of 4') + lut(96, yb(4) - 9, yb(7) + 9, 'LUT 2', 'XOR of 4');
    s += lut(244, yb(5) - 9, yb(8) + 9, 'LUT 3', 'XOR of 4');
    s += S.arrow(328, yb(6.5), 364, yb(6.5), { color: C.wire, width: 2 }) + S.text(347, yb(6.5) - 9, 'parity', { anchor: 'middle', size: 12, weight: 600 });
    s += S.note(138, 46, 'level 1', { anchor: 'middle', size: 12 }) + S.note(286, 46, 'level 2', { anchor: 'middle', size: 12 });
    s += S.divider(375, 14, H - 14);
    // k = 6
    const o = 375;
    s += S.title(o + 190, 24, '6-input LUTs: 2 LUTs, 2 levels');
    s += ins(o + 46);
    for (let i = 0; i < 6; i++) s += S.wire([[o + 52, yb(i)], [o + 96, yb(i)]]);
    for (let i = 6; i < 10; i++) s += S.wire([[o + 52, yb(i)], [o + 244, yb(i)]]);
    s += S.wire([[o + 180, yb(2.5)], [o + 214, yb(2.5)], [o + 214, yb(5)], [o + 244, yb(5)]]);
    s += lut(o + 96, yb(0) - 9, yb(5) + 9, 'LUT 1', 'XOR of 6') + lut(o + 244, yb(5) - 9, yb(9) + 9, 'LUT 2', 'XOR of 5');
    s += S.arrow(o + 328, yb(7), o + 364, yb(7), { color: C.wire, width: 2 }) + S.text(o + 347, yb(7) - 9, 'parity', { anchor: 'middle', size: 12, weight: 600 });
    s += S.note(o + 138, 46, 'level 1', { anchor: 'middle', size: 12 }) + S.note(o + 286, 46, 'level 2', { anchor: 'middle', size: 12 });
    return s + S.close();
  }

  /* What synthesis builds from the two listings: a latch, or plain logic. */
  function latchFig() {
    const W = 750, H = 300;
    let s = S.open(W, H, 'What synthesis builds from the two listings. Left, without the else: a multiplexer picks a or b and feeds the data input of a latch, and the latch is enabled only while sel is 01 or 10; for sel 00 or 11 it is closed and y keeps its old value. Right, with the default assignment: a four-way multiplexer selected by sel gives 0 for sel 00, a for 01, b for 10 and 0 for 11; every value of sel has an answer, so nothing is stored.');
    // ---- left: latch
    s += S.title(187, 24, 'No else: a latch appears', { color: C.bad });
    s += S.text(40, 84.5, 'a', { mono: true, weight: 700, anchor: 'end' }) + S.wire([[46, 80], [104, 80]]);
    s += S.text(40, 124.5, 'b', { mono: true, weight: 700, anchor: 'end' }) + S.wire([[46, 120], [104, 120]]);
    s += S.mux(104, 62, 24, 76);
    s += S.text(110, 84.5, '0', { size: 11.5, color: C.mut, weight: 600 }) + S.text(110, 124.5, '1', { size: 11.5, color: C.mut, weight: 600 });
    s += S.wire([[116, 130], [116, 160]]) + S.text(116, 176, 'sel[1]', { mono: true, size: 12, anchor: 'middle', color: C.mut, weight: 600 });
    s += S.wire([[128, 100], [226, 100]]);
    // latch
    s += S.rect(226, 76, 74, 104, { rx: 5, tint: C.bad, opacity: 0.1 });
    s += S.text(233, 104.5, 'D', { size: 12, weight: 600, color: C.mut }) + S.text(293, 104.5, 'Q', { size: 12, weight: 600, color: C.mut, anchor: 'end' });
    s += S.text(233, 160.5, 'EN', { size: 12, weight: 600, color: C.mut });
    s += S.text(263, 134, 'latch', { anchor: 'middle', weight: 700, color: C.bad });
    s += S.arrow(300, 100, 346, 100, { color: C.wire, width: 2 }) + S.text(354, 104.5, 'y', { mono: true, weight: 700 });
    // enable = sel[1] xor sel[0]
    const g = S.gate('xor', 128, 222, { h: 32 });
    s += S.text(92, g.ins[0][1] + 4.5, 'sel[1]', { mono: true, size: 12, anchor: 'end', color: C.mut, weight: 600 }) + S.wire([[98, g.ins[0][1]], g.ins[0]]);
    s += S.text(92, g.ins[1][1] + 4.5, 'sel[0]', { mono: true, size: 12, anchor: 'end', color: C.mut, weight: 600 }) + S.wire([[98, g.ins[1][1]], g.ins[1]]);
    s += g.svg + S.wire([g.out, [200, 222], [200, 156], [226, 156]]);
    s += S.note(187, 268, 'sel = 01 or 10: the latch is open, y follows a or b', { anchor: 'middle', size: 12 });
    s += S.text(187, 286, 'sel = 00 or 11: closed, y keeps its old value', { anchor: 'middle', size: 12, weight: 600, color: C.bad });
    s += S.divider(375, 14, H - 14);
    // ---- right: plain logic
    const o = 375;
    s += S.title(o + 187, 24, 'Default first: only logic', { color: C.good });
    const yy = [78, 108, 138, 168];
    s += S.mux(o + 172, 58, 40, 130);
    ["'0'", 'a', 'b', "'0'"].forEach((n, i) => {
      s += S.text(o + 118, yy[i] + 4.5, n, { mono: true, weight: 700, anchor: 'end', color: i === 0 || i === 3 ? C.good : C.ink }) + S.wire([[o + 124, yy[i]], [o + 172, yy[i]]]);
      s += S.text(o + 180, yy[i] + 4.5, ['00', '01', '10', '11'][i], { mono: true, size: 11.5, color: C.mut, weight: 600 });
    });
    s += S.wire([[o + 192, 177], [o + 192, 206]]) + S.text(o + 192, 222, 'sel', { mono: true, size: 12, anchor: 'middle', color: C.mut, weight: 600 });
    s += S.arrow(o + 212, 123, o + 262, 123, { color: C.wire, width: 2 }) + S.text(o + 270, 127.5, 'y', { mono: true, weight: 700 });
    s += S.note(o + 187, 268, 'every value of sel gives y a value:', { anchor: 'middle', size: 12 });
    s += S.text(o + 187, 286, 'nothing has to be remembered', { anchor: 'middle', size: 12, weight: 600, color: C.good });
    return s + S.close();
  }

  /* The two I/O constraints of the listing on one 10 ns clock period. */
  function ioFig() {
    const W = 750, H = 250;
    let s = S.open(W, H, 'The input and output delays of the constraint listing on one 10 nanosecond clock period. Input from the ADC: the data becomes valid up to 3 nanoseconds after the clock edge, which leaves 7 nanoseconds for the path from the pin to the first register inside the FPGA. Output to the DAC: the DAC needs the data 2 nanoseconds before the next clock edge, which leaves 8 nanoseconds for the path from the last register to the pin.');
    const x0 = 250, k = 40, hh = 26;
    const X = (t) => x0 + t * k;
    [0, 10].forEach((t) => (s += S.line([[X(t), 24], [X(t), 200]], { color: C.mut, width: 1, dash: '2 4' })));
    s += S.text(x0 - 14, 53, 'sys_clk, 10 ns', { anchor: 'end', size: 12.5, weight: 600, color: C.field });
    s += S.clock(X, 38, 22, 10, 0, -0.9, 11.2);
    const bar = (t1, t2, y, label, col) => S.rect(X(t1), y, X(t2) - X(t1), hh, { rx: 4, tint: col, opacity: 0.2, width: 1.8 }) + S.text((X(t1) + X(t2)) / 2, y + hh / 2 + 4.5, label, { anchor: 'middle', size: 12.5, weight: 600 });
    s += S.text(x0 - 14, 97, 'input adc_data', { anchor: 'end', size: 12.5, weight: 600 }) + S.note(x0 - 14, 113, 'set_input_delay 3.0', { anchor: 'end', size: 12, mono: true });
    s += bar(0, 3, 86, 'ADC: 3 ns', C.an) + bar(3, 10, 86, '7 ns left inside the FPGA', C.good);
    s += S.text(x0 - 14, 157, 'output dac_data', { anchor: 'end', size: 12.5, weight: 600 }) + S.note(x0 - 14, 173, 'set_output_delay 2.0', { anchor: 'end', size: 12, mono: true });
    s += bar(0, 8, 146, '8 ns left inside the FPGA', C.good) + bar(8, 10, 146, 'DAC: 2 ns', C.an);
    s += S.line([[X(0), 206], [X(10), 206]], { width: 1.6 });
    for (let t = 0; t <= 10; t += 2) s += S.line([[X(t), 206], [X(t), 211]], { width: 1.6 }) + S.text(X(t), 226, String(t), { size: 12, anchor: 'middle', color: C.mut });
    s += S.note(X(10) + 16, 226, 'ns', { size: 12 });
    s += S.note(X(0), 244, 'clock edge', { size: 12, anchor: 'middle' }) + S.note(X(10), 244, 'next clock edge', { size: 12, anchor: 'middle' });
    return s + S.close();
  }

  /* The register-to-register path of the worked example, with the delay of every part. */
  function pathFig() {
    const W = 750, H = 268;
    let s = S.open(W, H, 'The register-to-register path of the worked example. The clock source feeds two branches of the clock network: it reaches the launching flip-flop FF1 after 1.20 nanoseconds and the capturing flip-flop FF2 after 1.32 nanoseconds. From FF1, with a clock-to-Q delay of 0.40 nanoseconds, the data travels through a net of 0.55, a LUT of 0.30, a net of 0.70, a second LUT of 0.30 and a net of 0.45 nanoseconds to the D input of FF2, which has a setup time of 0.08 nanoseconds.');
    const y = 74;
    const f1 = S.ff(120, y - 18, 64, 64, { label: 'FF1 (launch)' }), f2 = S.ff(612, y - 18, 64, 64, { label: 'FF2 (capture)' });
    const net = (xa, xb, d) => S.line([[xa, y], [xb, y]], { color: C.acc, width: 2.6 }) + S.text((xa + xb) / 2, y - 9, d, { anchor: 'middle', size: 12.5, weight: 600, color: C.acc });
    const lut = (x) => S.block(x, y - 22, 60, 44, 'LUT', { tint: C.field }) + S.text(x + 30, y + 40, '0.30', { anchor: 'middle', size: 12.5, weight: 600, color: C.field });
    s += net(184, 280, '0.55') + net(340, 446, '0.70') + net(506, 612, '0.45');
    s += lut(280) + lut(446);
    s += f1.svg + f2.svg;
    s += S.text(152, y + 64, 't_{cq} = 0.40', { anchor: 'middle', size: 12.5, weight: 600 });
    s += S.text(644, y + 64, 't_{su} = 0.08', { anchor: 'middle', size: 12.5, weight: 600 });
    s += S.note(396, y - 34, 'nets: routed wires', { anchor: 'middle', size: 12, color: C.acc });
    // clock network
    const yc = 214;
    s += S.circle(46, yc, 6, { fill: C.field, color: C.field }) + S.text(46, yc + 26, 'clock source', { anchor: 'middle', size: 12.5, weight: 600, color: C.field });
    s += S.line([[52, yc], [588, yc], [588, f2.clk[1]], f2.clk], { color: C.field, width: 2 });
    s += S.line([[96, yc], [96, f1.clk[1]], f1.clk], { color: C.field, width: 2 }) + S.dot(96, yc, { color: C.field });
    s += S.text(88, 160, '1.20', { anchor: 'end', size: 12.5, weight: 700, color: C.field });
    s += S.text(580, 160, '1.32', { anchor: 'end', size: 12.5, weight: 700, color: C.field });
    s += S.note(342, yc - 10, 'clock network: the delay from the source to each flip-flop', { anchor: 'middle', size: 12, color: C.field });
    s += S.note(342, yc + 26, 'all delays in ns; the clock uncertainty is 0.10 ns and the period T = 4 ns', { anchor: 'middle', size: 12 });
    return s + S.close();
  }

  /* Launch and capture of the same path on a time axis, with the numbers of the worked example. */
  function staFig() {
    const W = 750, H = 318;
    const x0 = 150, k = 92;
    const X = (t) => x0 + t * k;
    let s = S.open(W, H, 'Static timing of the path of the example on a time axis in nanoseconds. The clock edge at time 0 reaches the launching flip-flop 1.20 later; then clock-to-Q 0.40, net 0.55, LUT 0.30, net 0.70, LUT 0.30 and net 0.45 bring the data to the capturing flip-flop at 3.90. The next edge, at 4, reaches the capturing flip-flop at 5.32; setup 0.08 and uncertainty 0.10 before that give a required time of 5.14. The slack between arrival and required time is 1.24 nanoseconds.');
    const yA = 62, yD = 138, yC = 226, ax = 276;
    [[0, 'edge at the clock source'], [4, 'next edge, T = 4 ns']].forEach(([t, l]) => {
      s += S.line([[X(t), 20], [X(t), ax]], { color: C.mut, width: 1, dash: '4 4' });
      s += S.note(X(t) + 5, 30, l, { size: 12 });
    });
    const rowL = (yy, a, b) => S.text(14, yy - 2, a, { size: 13, weight: 700 }) + S.note(14, yy + 15, b, { size: 12 });
    // launch clock
    s += rowL(yA, 'launch clock', 'at FF1');
    s += S.line([[X(0), yA + 12], [X(1.2), yA + 12], [X(1.2), yA - 12], [X(3.2), yA - 12], [X(3.2), yA + 12], [X(4.4), yA + 12]], { color: C.field, width: 2.2 });
    s += S.dim(X(0), X(1.2), yA + 26, '1.20', { color: C.field, below: true });
    // data path
    s += rowL(yD, 'data path', 'from FF1 to FF2');
    const segs = [[0.4, 't_{cq}', C.mut], [0.55, 'net', C.acc], [0.3, 'LUT', C.field], [0.7, 'net', C.acc], [0.3, 'LUT', C.field], [0.45, 'net', C.acc]];
    let t = 1.2;
    segs.forEach(([d, l, col]) => {
      s += S.rect(X(t), yD - 14, X(t + d) - X(t), 28, { rx: 3, tint: col, opacity: 0.22, width: 1.6 });
      s += S.text((X(t) + X(t + d)) / 2, yD + 4.5, l, { size: 12, anchor: 'middle', weight: 600 });
      s += S.text((X(t) + X(t + d)) / 2, yD + 31, d.toFixed(2), { size: 11.5, anchor: 'middle', color: C.mut });
      t += d;
    });
    s += S.line([[X(3.9), yD - 26], [X(3.9), yD + 20]], { color: C.acc, width: 2.6 });
    s += S.text(X(3.9) - 6, yD - 22, 'arrival 3.90', { anchor: 'end', weight: 700, color: C.acc });
    // capture clock
    s += rowL(yC, 'capture clock', 'at FF2');
    s += S.line([[X(3.3), yC + 12], [X(5.32), yC + 12], [X(5.32), yC - 12], [X(5.9), yC - 12]], { color: C.field, width: 2.2 });
    s += S.dim(X(4), X(5.32), yC + 26, '1.32', { color: C.field, below: true });
    s += S.rect(X(5.14), yC - 16, X(5.32) - X(5.14), 32, { rx: 2, tint: C.warn, opacity: 0.3, width: 1.4 });
    s += S.line([[X(5.14), yC - 30], [X(5.14), yC + 20]], { color: C.warn, width: 2.6 });
    s += S.text(X(5.14) + 6, yC - 32, 'required 5.14', { weight: 700, color: C.warn });
    s += S.note(X(5.32) + 8, yC + 8, 'setup 0.08', { size: 12 }) + S.note(X(5.32) + 8, yC + 24, '+ unc. 0.10', { size: 12 });
    // slack
    const yb = 184;
    s += S.line([[X(3.9), yD + 20], [X(3.9), yb + 6]], { color: C.acc, width: 1.2, dash: '3 3' });
    s += S.dim(X(3.9), X(5.14), yb, 'slack +1.24', { color: C.good, weight: 700, size: 13 });
    // time axis
    s += S.line([[X(0), ax], [X(5.9), ax]], { width: 1.6 });
    for (let v = 0; v <= 5; v++) s += S.line([[X(v), ax], [X(v), ax + 5]], { width: 1.6 }) + S.text(X(v), ax + 20, String(v), { size: 12, anchor: 'middle', color: C.mut });
    s += S.note(X(5.5), ax + 20, 'ns', { size: 12 });
    return s + S.close();
  }

  /* The hold check of the text: the same clock edge at both flip-flops, the fastest delays. */
  function holdFig() {
    const W = 750, H = 326;
    const x0 = 196, k = 220;
    const X = (t) => x0 + t * k;
    let s = S.open(W, H, 'The hold check on a time axis in nanoseconds. The same clock edge, at time 0 at the clock source, reaches the launching flip-flop at 1.15 and the capturing flip-flop at 1.36. The capturing flip-flop needs its input to stay unchanged for a hold time of 0.05 after its edge, until 1.41. With the fastest delays, clock-to-Q 0.35 and a net of 0.25, the new data arrives at 1.75. The hold slack between 1.41 and 1.75 is 0.34 nanoseconds.');
    const yA = 58, yD = 152, yC = 238, ax = 286;
    s += S.line([[X(0), 20], [X(0), ax]], { color: C.mut, width: 1, dash: '4 4' }) + S.note(X(0) + 5, 30, 'the one clock edge, at the source', { size: 12 });
    const rowL = (yy, a, b) => S.text(14, yy - 2, a, { size: 13, weight: 700 }) + S.note(14, yy + 15, b, { size: 12 });
    s += rowL(yA, 'launch clock', 'at FF1');
    s += S.line([[X(0), yA + 12], [X(1.15), yA + 12], [X(1.15), yA - 12], [X(2.45), yA - 12]], { color: C.field, width: 2.2 });
    s += S.dim(X(0), X(1.15), yA + 26, '1.15', { color: C.field, below: true });
    s += rowL(yD, 'D input of FF2', 'fastest path');
    s += S.span(X(0.6), X(1.75), yD - 13, 26, 'old data', { color: C.mut, textColor: C.ink, plain: true }) + S.span(X(1.75), X(2.45), yD - 13, 26, 'new data', { color: C.acc, fill: C.acc, textColor: C.acc, plain: true });
    s += S.rect(X(1.15), yD - 46, X(1.5) - X(1.15), 20, { rx: 3, tint: C.mut, opacity: 0.22, width: 1.4 }) + S.text((X(1.15) + X(1.5)) / 2, yD - 31.5, 't_{cq} 0.35', { size: 11.5, anchor: 'middle', weight: 600 });
    s += S.rect(X(1.5), yD - 46, X(1.75) - X(1.5), 20, { rx: 3, tint: C.acc, opacity: 0.22, width: 1.4 }) + S.text((X(1.5) + X(1.75)) / 2, yD - 31.5, 'net 0.25', { size: 11.5, anchor: 'middle', weight: 600 });
    s += S.line([[X(1.75), yD - 50], [X(1.75), yD + 44]], { color: C.acc, width: 2.6 });
    s += S.text(X(1.75) + 8, yD - 31.5, 'arrival 1.75', { weight: 700, color: C.acc });
    s += rowL(yC, 'capture clock', 'at FF2');
    s += S.line([[X(0), yC + 12], [X(1.36), yC + 12], [X(1.36), yC - 12], [X(2.45), yC - 12]], { color: C.field, width: 2.2 });
    s += S.dim(X(0), X(1.36), yC + 26, '1.36', { color: C.field, below: true });
    s += S.rect(X(1.36), yC - 16, X(1.41) - X(1.36), 32, { rx: 2, tint: C.warn, opacity: 0.3, width: 1.4 });
    s += S.line([[X(1.41), yC - 34], [X(1.41), yC + 18]], { color: C.warn, width: 2.6 });
    s += S.text(X(1.36) - 6, yC - 24, 'hold 0.05: keep until 1.41', { weight: 700, color: C.warn, anchor: 'end' });
    s += S.dim(X(1.41), X(1.75), yD + 36, '', { color: C.good }) + S.text(X(1.75) + 8, yD + 40.5, 'hold slack +0.34', { color: C.good, weight: 700 });
    s += S.line([[X(0), ax], [X(2.45), ax]], { width: 1.6 });
    for (let v = 0; v <= 2.01; v += 0.5) s += S.line([[X(v), ax], [X(v), ax + 5]], { width: 1.6 }) + S.text(X(v), ax + 20, String(v), { size: 12, anchor: 'middle', color: C.mut });
    s += S.note(X(2.3), ax + 20, 'ns', { size: 12 });
    return s + S.close();
  }

  /* Pipelining the path of the worked example: one stage of 4.0 ns becomes two of 2.5 and 2.0 ns. */
  function pipeFig() {
    const W = 750, H = 300;
    const k = 86, x0 = 196, fw = 46;
    let s = S.open(W, H, 'The path of the example before and after pipelining, with the logic drawn to scale. Before: one stage, a flip-flop, 3.5 nanoseconds of logic and routing, and a flip-flop: clock-to-Q 0.4 plus 3.5 plus setup 0.1 gives a minimum period of 4.0 nanoseconds, 250 megahertz. After: a new register splits the logic into 2.0 and 1.5 nanoseconds; the first stage needs 0.4 plus 2.0 plus 0.1, which is 2.5 nanoseconds, the second 0.4 plus 1.5 plus 0.1, which is 2.0 nanoseconds; the slower stage sets the minimum period of 2.5 nanoseconds, 400 megahertz, at the price of one more clock of latency.');
    const ffb = (x, y, o = {}) => S.ff(x, y - 18, fw, 58, o).svg;
    const logic = (x, y, d, more) => S.rect(x, y - 22, d * k, 44, { rx: 14, tint: C.acc, opacity: 0.12, width: 1.8 }) + S.text(x + (d * k) / 2, y + 4.5, d.toFixed(1) + ' ns' + (more || ''), { anchor: 'middle', size: 12.5, weight: 600, color: C.acc });
    const wire = (xa, xb, y) => S.wire([[xa, y], [xb, y]]);
    // before
    let y = 62;
    s += S.text(14, y - 8, 'Before', { weight: 700, size: 13.5 }) + S.note(14, y + 10, 'T_{min} = 4.0 ns', { size: 12.5 }) + S.note(14, y + 28, 'F_{max} = 250 MHz', { size: 12.5 });
    let x = x0;
    s += ffb(x, y) + wire(x + fw, x + fw + 14, y) + logic(x + fw + 14, y, 3.5, ' of logic and routing') + wire(x + fw + 14 + 3.5 * k, x + fw + 28 + 3.5 * k, y) + ffb(x + fw + 28 + 3.5 * k, y);
    s += S.dim(x, x + fw + 28 + 3.5 * k, y + 56, '0.4 + 3.5 + 0.1 = 4.0 ns', { below: true, color: C.mut, textColor: C.ink });
    // after
    y = 196;
    s += S.text(14, y - 8, 'After', { weight: 700, size: 13.5 }) + S.note(14, y + 10, 'T_{min} = 2.5 ns', { size: 12.5 }) + S.note(14, y + 28, 'F_{max} = 400 MHz', { size: 12.5 }) + S.note(14, y + 46, 'one more clock of latency', { size: 12.5 });
    const xa = x + fw + 14, xm = xa + 2.0 * k + 14, xb = xm + fw + 14, xe = xb + 1.5 * k + 14;
    s += ffb(x, y) + wire(x + fw, xa, y) + logic(xa, y, 2.0) + wire(xa + 2.0 * k, xm, y);
    s += S.ff(xm, y - 18, fw, 58, { color: C.good, tint: C.good, label: 'new register', labelColor: C.good }).svg;
    s += wire(xm + fw, xb, y) + logic(xb, y, 1.5) + wire(xb + 1.5 * k, xe, y) + ffb(xe, y);
    s += S.dim(x, xm, y + 56, '0.4 + 2.0 + 0.1 = 2.5 ns', { below: true, color: C.mut, textColor: C.ink, weight: 700 });
    s += S.dim(xm, xe, y + 56, '0.4 + 1.5 + 0.1 = 2.0 ns', { below: true, color: C.mut, textColor: C.ink });
    s += S.note((x + xm) / 2, y + 92, 'the slower stage sets the period', { anchor: 'middle', size: 12 });
    return s + S.close();
  }

  /* Two more ways to shorten a path: a tree instead of a chain, and retiming. */
  function shortenFig() {
    const W = 750, H = 330;
    let s = S.open(W, H, 'Two ways to shorten a path. Left, fewer logic levels: an AND of eight signals built as a chain of two-input gates has seven gates in series on its longest path; rebuilt as a tree it has the same seven gates but only three in series. Right, retiming: two stages between three registers with 3 and 1 nanoseconds of logic are unbalanced, and the 3 nanosecond stage sets the clock; moving the middle register back through 1 nanosecond of logic gives two stages of 2 nanoseconds each, with the same number of registers.');
    s += S.title(187, 24, 'Fewer levels: a tree instead of a chain');
    // chain of seven gates
    const gh = 20;
    let prev = null;
    for (let i = 0; i < 7; i++) {
      const gx = 44 + i * 40, gy = 62 + i * 13;
      const g = S.gate('and', gx, gy, { h: gh, lw: 1.8 });
      if (prev) s += S.wire([prev, [gx - 8, prev[1]], [gx - 8, g.ins[0][1]], g.ins[0]], { width: 1.6 });
      else s += S.wire([[gx - 14, g.ins[0][1]], g.ins[0]], { width: 1.6 });
      s += S.wire([[gx - 14, g.ins[1][1] + 4], [gx - 5, g.ins[1][1] + 4], [gx - 5, g.ins[1][1]], g.ins[1]], { width: 1.6 });
      s += g.svg;
      prev = g.out;
    }
    s += S.arrow(prev[0], prev[1], prev[0] + 26, prev[1], { color: C.wire, width: 1.8, head: 7 });
    s += S.text(196, 68, 'chain: 7 gates in series', { size: 12.5, weight: 600, color: C.bad });
    // tree
    const ty = 216;
    const col = (x, n, pitch, y0) => {
      const out = [];
      for (let i = 0; i < n; i++) {
        const g = S.gate('and', x, y0 + i * pitch, { h: gh, lw: 1.8 });
        s += g.svg;
        out.push(g);
      }
      return out;
    };
    const a = col(60, 4, 28, ty - 42), b = col(150, 2, 56, ty - 28), c = col(240, 1, 0, ty);
    a.forEach((g) => g.ins.forEach((p) => (s += S.wire([[p[0] - 16, p[1]], p], { width: 1.6 }))));
    const link = (from, to, k2) => (s += S.wire([from.out, [to.x - 22, from.out[1]], [to.x - 22, to.ins[k2][1]], to.ins[k2]], { width: 1.6 }));
    link(a[0], b[0], 0); link(a[1], b[0], 1); link(a[2], b[1], 0); link(a[3], b[1], 1); link(b[0], c[0], 0); link(b[1], c[0], 1);
    s += S.arrow(c[0].out[0], ty, c[0].out[0] + 26, ty, { color: C.wire, width: 1.8, head: 7 });
    s += S.text(196, 292, 'tree: the same 7 gates, 3 in series', { size: 12.5, weight: 600, color: C.good, anchor: 'middle' });
    s += S.divider(375, 14, H - 14);
    // retiming
    const o = 375, k = 52, fw = 30;
    s += S.title(o + 187, 24, 'Retiming: move a register through the logic');
    const reg = (x, y, hl) => S.rect(x, y - 24, fw, 48, { rx: 4, tint: hl ? C.good : undefined, color: hl ? C.good : undefined }) + S.line([[x, y + 8], [x + 7, y + 14], [x, y + 20]], { width: 1.6, color: hl ? C.good : C.ink });
    const lg = (x, y, d, hot) => S.rect(x, y - 18, d * k, 36, { rx: 12, tint: hot ? C.bad : C.acc, opacity: 0.12, width: 1.8 }) + S.text(x + (d * k) / 2, y + 4.5, d + ' ns', { anchor: 'middle', size: 12.5, weight: 600, color: hot ? C.bad : C.acc });
    const row = (y, d1, d2, hot, moved) => {
      let x = o + 26;
      let t = reg(x, y);
      x += fw;
      t += S.wire([[x, y], [x + 8, y]]) + lg(x + 8, y, d1, hot) + S.wire([[x + 8 + d1 * k, y], [x + 16 + d1 * k, y]]);
      x += 16 + d1 * k;
      t += reg(x, y, moved);
      x += fw;
      t += S.wire([[x, y], [x + 8, y]]) + lg(x + 8, y, d2, false) + S.wire([[x + 8 + d2 * k, y], [x + 16 + d2 * k, y]]);
      x += 16 + d2 * k;
      return t + reg(x, y);
    };
    s += S.text(o + 26, 64, 'before: the 3 ns stage sets the clock', { size: 12.5, weight: 600, color: C.bad });
    s += row(104, 3, 1, true, false);
    s += S.text(o + 26, 196, 'after: two stages of 2 ns', { size: 12.5, weight: 600, color: C.good });
    s += row(236, 2, 2, false, true);
    s += S.arrow(o + 26 + fw + 16 + 3 * k + fw / 2, 132, o + 26 + fw + 16 + 2 * k + fw / 2, 206, { color: C.good, width: 1.8 });
    s += S.note(o + 187, 292, 'same registers, same behavior at the outputs', { anchor: 'middle', size: 12 });
    return s + S.close();
  }

  EL.lesson({
    id: 'synthesis-timing',
    subcategory: 'hdl-fpga',
    title: 'Synthesis, place & route and timing',
    summary: 'What happens between your HDL and a working bitstream: elaboration, optimization and technology mapping into LUTs, the warnings that matter, placement and routing guided by constraints, and static timing analysis — slack, Fmax and how to fix a failing path.',
    level: 'advanced',
    minutes: 60,
    objectives: [
      'Name the steps from HDL to bitstream and what each one produces',
      R`Estimate how many k-input LUTs and logic levels a wide function needs, and recognize when synthesis does better`,
      'Spot the synthesis warnings that signal real bugs: inferred latches, removed logic and multiple drivers',
      'Write the basic timing constraints and read a static timing report: arrival, required, setup and hold slack, Fmax',
      'Choose a fix for a failing path: pipelining, fewer logic levels, retiming, better placement or a correct timing exception',
    ],
    references: [
      { book: 'merrick', where: 'Chapter 7 (synthesis, place and route, timing errors)' },
      { book: 'brown', where: 'Chapter 10, sections 10.1 Synthesis (netlist generation, gate optimization, technology mapping) and 10.2 Physical design (placement, routing, static timing analysis)' },
    ],
    tags: ['synthesis', 'elaboration', 'technology mapping', 'netlist', 'LUT', 'inferred latch', 'place and route', 'constraints', 'static timing analysis', 'slack', 'Fmax', 'pipelining', 'retiming', 'timing closure'],
    blocks: [
      {
        type: 'text',
        md:
          'When you compile a C program, nobody asks how fast each line will run before the program is accepted. Building hardware is stricter: the tools must turn your description into real LUTs, flip-flops and wires, put each one somewhere on the chip, and then **prove** that every signal arrives before the next clock edge. If the proof fails, the design may work on your desk and fail in a warm room.\n\n' +
          'You already know how to describe hardware ([Hardware description languages](#lesson-hdl-intro)) and how to check its behavior in a simulator ([Simulation and testbenches](#lesson-testbenches)). This lesson follows the design through the tools — and teaches you to read what they tell you.',
      },
      {
        type: 'steps',
        title: 'From HDL to bitstream',
        items: [
          { title: 'Elaboration', md: 'The tool reads the HDL, expands the hierarchy, fixes every generic or parameter, unrolls loops and works out which signals are registers, which are wires and which are memories.' },
          { title: 'Synthesis', md: 'The elaborated design becomes generic logic, is optimized, and is then **mapped** onto the primitives of the target FPGA: LUTs, flip-flops, carry chains, block RAM, DSP blocks. The result is a [[Netlist|netlist]].' },
          { title: 'Placement', md: 'Every primitive in the netlist is given a real site on the chip.' },
          { title: 'Routing', md: 'Wires and switches are chosen to make every connection.' },
          { title: 'Static timing analysis', md: 'Every path is checked against the clock constraints, using the real delays of the placed and routed design.' },
          { title: 'Bitstream generation', md: 'The configuration bits for all of the above are written to a file.' },
        ],
      },
      {
        type: 'figure',
        svg: flowFig(),
        caption: 'The build as a chain: each stage hands its result to the next. The constraints steer the three stages in the middle, and a path with negative slack sends you back to the start.',
      },
      { type: 'text', md: '## Synthesis: from description to netlist' },
      {
        type: 'text',
        md:
          '**[[Elaboration]]** comes first. Here the tool recognizes *patterns*: a process sensitive to a clock edge becomes flip-flops; an array read at a clock edge becomes block RAM; `a * b` becomes a DSP block; a `case` on a state signal becomes a state machine the tool may re-encode. That is why coding style matters — the tool looks for the patterns it knows.\n\n' +
          'Next, the logic is turned into a network of **generic gates** and optimized with the same ideas you used by hand in Boolean algebra and multilevel synthesis: constants are propagated, duplicate logic is shared, unused logic is removed, and expressions are restructured to be shallower.\n\n' +
          'Finally **[[Technology mapping|technology mapping]]** covers the gate network with the FPGA’s building blocks. For LUTs this means cutting the network into pieces of at most $k$ inputs each — every piece, however many gates it contains, costs one LUT and one LUT delay. The tool tries to minimize the number of **logic levels** (LUTs in series on the slowest path) first, and the number of LUTs second.',
      },
      {
        type: 'sim',
        id: 'lut-mapping',
        caption: 'Technology mapping in four steps: the gate network, the cover chosen by the mapper, the LUT netlist with the truth table each LUT stores (as a hex INIT value), and the placement with an estimated delay. Compare 4-input and 6-input LUTs, and look for gates that are copied into two LUTs.',
      },
      {
        type: 'text',
        md:
          'For one wide function of $n$ inputs — an AND, OR or XOR of all of them — the count is easy to reason about. Each LUT takes $k$ signals and produces one, so it reduces the number of signals still to be combined by $k - 1$. To get from $n$ signals down to one you need:',
      },
      {
        type: 'formula',
        tex: R`L \ge \left\lceil \frac{n-1}{k-1} \right\rceil \qquad \text{levels} \ge \left\lceil \log_{k} n \right\rceil`,
        caption: 'LUTs and logic levels for an n-input AND, OR or XOR built from k-input LUTs',
        where: [
          ['n', 'number of inputs of the function'],
          ['k', 'LUT inputs (4 or 6 in most FPGAs)'],
          ['L', 'number of LUTs'],
          ['\\text{levels}', 'LUTs in series on the longest path'],
        ],
      },
      {
        type: 'example',
        title: 'Parity of 10 bits',
        problem: 'A design computes the parity (XOR) of a 10-bit word. How many LUTs and logic levels does it need with 4-input LUTs, and with 6-input LUTs?',
        steps: [
          'With $k = 4$: $L = \\lceil 9/3 \\rceil = 3$ LUTs; levels $= \\lceil \\log_4 10 \\rceil = 2$ (one level of 4-input LUTs covers only 4 inputs, two levels cover 16).',
          'A layout that achieves it: LUT 1 = XOR of bits 0–3, LUT 2 = XOR of bits 4–7, LUT 3 = XOR of LUT 1, LUT 2, bit 8 and bit 9.',
          'With $k = 6$: $L = \\lceil 9/5 \\rceil = 2$ LUTs; levels $= \\lceil \\log_6 10 \\rceil = 2$.',
          'Layout: LUT 1 = XOR of bits 0–5, LUT 2 = XOR of LUT 1 and bits 6–9 (five inputs).',
        ],
        answer: '3 LUTs in 2 levels (k = 4); 2 LUTs in 2 levels (k = 6)',
      },
      {
        type: 'figure',
        svg: parityFig(),
        caption: 'The two layouts of the example. Count the LUTs a signal passes on its way from an input to the output: two at most in both networks. The bigger LUTs save one LUT here, but not a level.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'How many 6-input LUTs does a 20-input AND gate need at least?',
          answer: 4,
          tolerance: 0,
          calc: { expr: '(20-1)/(6-1)', label: '$(n - 1) / (k - 1)$, rounded up', round: 'up' },
          explain: '$\\lceil (20-1)/(6-1) \\rceil = \\lceil 3.8 \\rceil = 4$: three LUTs each combine six inputs (18), and a fourth combines their three outputs with the last two inputs. Two levels, since $6^2 = 36 \\ge 20$.',
        },
      },
      {
        type: 'reveal',
        title: 'When synthesis beats the simple count',
        md:
          'The formula is for one function of $n$ *independent* inputs combined by one associative operator. Real logic is often more compressible. A 4-to-1 multiplexer has six inputs ($d_0 \\dots d_3$, $s_0$, $s_1$), and cutting its gate network into 4-input pieces gives three LUTs. But real tools find a **two**-LUT solution by choosing *what* each LUT computes, not just which gates it covers:\n\n' +
          '* LUT 1 $(s_0, s_1, d_0, d_1)$: if $s_1 = 0$ output $d_0$ or $d_1$ (chosen by $s_0$); if $s_1 = 1$ simply output $s_0$.\n' +
          '* LUT 2 $(\\text{LUT 1}, s_1, d_2, d_3)$: if $s_1 = 0$ pass LUT 1 on; if $s_1 = 1$ output $d_3$ when LUT 1 $= 1$, else $d_2$.\n\n' +
          'The open-source synthesizer Yosys (0.33) finds exactly this in its iCE40 flow (`synth_ice40`: two 4-input LUTs), while its generic `synth -lut 4` on the same source stops at three. Mappers that look at the *function* (Boolean matching) rather than the gate structure regularly save LUTs this way — so treat hand counts as estimates and the tool’s report as the truth.',
      },
      { type: 'text', md: '## Warnings that are really bugs' },
      {
        type: 'text',
        md:
          'Synthesis accepts many descriptions a simulator accepts — and some it builds differently from what you meant. Synthesis logs are long; these are the lines worth searching for:',
      },
      {
        type: 'table',
        caption: 'Synthesis warnings that usually point at a bug',
        head: ['Warning (wording varies)', 'What it means', 'Usual cause'],
        rows: [
          ['**Latch inferred** for signal `y`', 'a combinational process does not assign `y` on every path, so `y` must remember its value', 'missing `else` or `case` default'],
          ['Signal `x` is **unused** / logic removed', 'nothing observable depends on it, so it was optimized away', 'output not connected, typo in a name, a test signal left behind'],
          ['**Multiple drivers** for `z`', 'two processes or assignments drive the same signal', 'the same signal written in two processes'],
          ['**Width mismatch**, value truncated', 'a wider value was assigned to a narrower signal', 'counter or sum one bit too short'],
          ['**Combinational loop**', 'a signal depends on itself without a register', 'feedback written in a combinational process'],
          ['Signal missing from **sensitivity list**', 'simulation and hardware will behave differently', 'old-style VHDL process lists; use `process (all)` or `always @(*)`'],
        ],
      },
      {
        type: 'code',
        caption: 'An accidental latch: for sel = 00 and 11 the process does not assign y, so y must keep its last value — and the tool builds a latch to do that.',
        variants: [
          { lang: 'vhdl', mark: [16, 17, 18, 19, 20], code: 'library ieee;\nuse ieee.std_logic_1164.all;\n\nentity pick is\n  port (\n    sel  : in  std_logic_vector(1 downto 0);\n    a, b : in  std_logic;\n    y    : out std_logic\n  );\nend entity;\n\narchitecture rtl of pick is\nbegin\n  process (sel, a, b)\n  begin\n    if sel = "01" then\n      y <= a;\n    elsif sel = "10" then\n      y <= b;\n    end if;  -- no else: for sel = "00" or "11", y keeps its old value\n  end process;\nend architecture;' },
          { lang: 'verilog', mark: [7, 8, 9, 10, 11], code: 'module pick (\n  input  wire [1:0] sel,\n  input  wire       a, b,\n  output reg        y\n);\n  always @(*) begin\n    if (sel == 2\'b01)\n      y = a;\n    else if (sel == 2\'b10)\n      y = b;\n    // no else: for sel = 00 or 11, y keeps its old value\n  end\nendmodule' },
        ],
      },
      {
        type: 'code',
        caption: 'The fix: give y a default value at the top of the process, so every path assigns it. Now the logic is purely combinational.',
        variants: [
          { lang: 'vhdl', mark: [16], code: 'library ieee;\nuse ieee.std_logic_1164.all;\n\nentity pick is\n  port (\n    sel  : in  std_logic_vector(1 downto 0);\n    a, b : in  std_logic;\n    y    : out std_logic\n  );\nend entity;\n\narchitecture rtl of pick is\nbegin\n  process (sel, a, b)\n  begin\n    y <= \'0\';  -- default first: every path now assigns y\n    if sel = "01" then\n      y <= a;\n    elsif sel = "10" then\n      y <= b;\n    end if;\n  end process;\nend architecture;' },
          { lang: 'verilog', mark: [7], code: 'module pick (\n  input  wire [1:0] sel,\n  input  wire       a, b,\n  output reg        y\n);\n  always @(*) begin\n    y = 1\'b0;  // default first: every path now assigns y\n    if (sel == 2\'b01)\n      y = a;\n    else if (sel == 2\'b10)\n      y = b;\n  end\nendmodule' },
        ],
      },
      {
        type: 'figure',
        svg: latchFig(),
        caption: 'What the tool builds from the two listings. Without the else it needs a storage element to keep y while sel is 00 or 11; with the default, a multiplexer is enough.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'What synthesis cannot build',
        md: 'Anything that only makes sense in a simulator: `wait for 10 ns` / `#10` delays, file reading and writing, `report` and `$display` (ignored), loops whose number of iterations is not fixed at compile time, and `real` arithmetic. Testbenches may use all of these; the design itself may not. Initial values on signals are honored by most FPGA tools (they go into the bitstream) but not by ASIC tools — a reset is the portable way.',
      },
      {
        type: 'text',
        md:
          '### The resource report\n\n' +
          'At the end of synthesis (and again after placement) the tool reports what the design uses. Read it every time: a sudden jump usually means a coding mistake — a memory that failed to infer as block RAM and became thousands of flip-flops, or a multiplier that ended up in LUTs.',
      },
      {
        type: 'table',
        caption: 'A utilization summary (made-up design on an example device with 20,000 LUTs)',
        head: ['Resource', 'Used', 'Available', 'Utilization'],
        rows: [
          ['LUTs', '1842', '20,000', '9.2 %'],
          ['Flip-flops', '2310', '40,000', '5.8 %'],
          ['Block RAM (18 Kbit)', '6', '60', '10 %'],
          ['DSP blocks', '4', '80', '5 %'],
          ['I/O pins', '23', '150', '15.3 %'],
        ],
      },
      { type: 'text', md: '## Place and route, and the constraints that guide them' },
      {
        type: 'text',
        md:
          '**Placement** assigns each LUT, flip-flop, RAM and DSP block to a site. It starts from a rough arrangement and keeps improving it, trying to keep connected blocks close together and the critical paths short. **Routing** then picks wire segments and switches for every net, and when two nets want the same wire it negotiates: the one with more slack is pushed onto a detour. Both steps use heuristics and random starting points, so two runs can give slightly different results.\n\n' +
          'The tools cannot guess what you need, so you tell them with **constraints**:\n\n' +
          '* **Pin constraints** — which package pin each port uses and its [[I/O standard]] (written in the vendor’s own constraint format);\n' +
          '* **[[Timing constraint|Timing constraints]]** — at least the period of every clock coming into the chip, and the delays of the external chips the I/O talks to. Most tools accept the industry-standard SDC commands:',
      },
      {
        type: 'code',
        lang: 'tcl',
        caption: 'Timing constraints in SDC form. Without `create_clock` the tool has nothing to check the design against.',
        code:
          '# A 100 MHz clock arrives on the input pin clk_in\ncreate_clock -name sys_clk -period 10.000 [get_ports clk_in]\n\n# Data from an external ADC is valid at most 3 ns after the clock edge\nset_input_delay  -clock sys_clk -max 3.0 [get_ports {adc_data[*]}]\n\n# The chip that reads our outputs needs them 2 ns before its clock edge\nset_output_delay -clock sys_clk -max 2.0 [get_ports {dac_data[*]}]\n\n# The reset button is asynchronous and is synchronized in the design\nset_false_path -from [get_ports btn_reset]',
      },
      {
        type: 'figure',
        svg: ioFig(),
        caption: 'What the two I/O constraints of the listing say. The external chips use up part of every clock period; the tool must fit the paths between the pins and the registers into what is left.',
      },
      { type: 'text', md: '## Static timing analysis' },
      {
        type: 'text',
        md:
          'A simulator checks the cases your testbench happens to try. **[[Static timing analysis]]** (STA) checks *every* path, without any test vectors, using the delays of the placed and routed design at its worst conditions (slow silicon, low voltage, high temperature for setup; fast silicon for hold).\n\n' +
          'You met the setup and hold checks for one path in [Setup, hold and metastability](#lesson-sequential-timing). STA does the same bookkeeping for millions of paths, with the real clock network. Each path starts at a **launch edge** and ends at the **capture edge** one period later:\n\n' +
          '* the **arrival time** is when the data gets to the capturing flip-flop: the clock’s own delay to the launching flip-flop, plus clock-to-Q, plus every LUT and net on the way;\n' +
          '* the **required time** is when it must be there: one period later, plus the clock’s delay to the capturing flip-flop, minus its setup time and a margin for jitter (the **clock uncertainty**).',
      },
      {
        type: 'formula',
        tex: R`t_{arr} = t_{clk,launch} + t_{cq} + \sum \left( t_{LUT} + t_{net} \right) \qquad t_{req} = T + t_{clk,capture} - t_{su} - t_{unc}`,
        caption: 'Arrival and required times of a register-to-register path (setup check)',
        where: [
          ['t_{clk,launch},\\ t_{clk,capture}', 'clock delay from the clock source to the launching / capturing flip-flop'],
          ['t_{cq}', 'clock-to-Q delay of the launching flip-flop'],
          ['t_{LUT},\\ t_{net}', 'delay of each LUT and each routed connection on the path'],
          ['T', 'clock period'],
          ['t_{su}', 'setup time of the capturing flip-flop'],
          ['t_{unc}', 'clock uncertainty (jitter and margin)'],
        ],
      },
      {
        type: 'formula',
        tex: R`\text{slack} = t_{req} - t_{arr} \qquad T_{min} = T - \text{WNS} \qquad F_{max} = \frac{1}{T - \text{WNS}}`,
        caption: 'Setup slack of a path; the worst negative slack (WNS, the smallest slack of all paths) sets the fastest clock the design can use',
        where: [
          ['\\text{slack}', 'positive: time to spare; negative: the path fails'],
          ['\\text{WNS}', 'worst (smallest) slack of all paths at the constrained period T'],
          ['F_{max}', 'highest clock frequency that meets timing'],
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Clock skew: capture minus launch',
        md: '[[Clock skew]] is the difference between the two clock delays. This course always quotes it as **capture minus launch**: $t_{skew} = t_{clk,capture} - t_{clk,launch}$. Measured from the launch edge, the two formulas shrink to $t_{arr} = t_{cq} + \\sum (t_{LUT} + t_{net})$ and $t_{req} = T + t_{skew} - t_{su} - t_{unc}$. A **positive** skew (the capturing clock arrives later) gives the setup check more time and the hold check less; a **negative** skew does the opposite. The timing bench, the lab and the practice problems all state skew this way.',
      },
      {
        type: 'figure',
        svg: pathFig(),
        caption: 'The path of the worked example below, with the delay of every part. The arrival time adds up the clock branch to FF1 and everything along the data path; the required time uses the clock branch to FF2.',
      },
      {
        type: 'example',
        title: 'Reading one path of a timing report',
        problem: 'The constraint is T = 4 ns (250 MHz). The clock reaches the launching flip-flop after 1.20 ns and the capturing one after 1.32 ns. The path has $t_{cq}$ = 0.40 ns, nets of 0.55, 0.70 and 0.45 ns, and two LUTs of 0.30 ns. The capturing flip-flop has $t_{su}$ = 0.08 ns and the clock uncertainty is 0.10 ns. Find the slack and $F_{max}$.',
        steps: [
          'Arrival: $1.20 + 0.40 + 0.55 + 0.30 + 0.70 + 0.30 + 0.45 = 3.90$ ns.',
          'Required: $4.00 + 1.32 - 0.08 - 0.10 = 5.14$ ns.',
          'Slack $= 5.14 - 3.90 =$ **+1.24 ns** — the path meets timing with time to spare.',
          'If this is the worst path: $T_{min} = 4.00 - 1.24 = 2.76$ ns, so $F_{max} = 1/2.76\\text{ ns} \\approx$ **362 MHz**.',
        ],
        answer: 'Slack +1.24 ns; Fmax ≈ 362 MHz',
      },
      {
        type: 'figure',
        svg: staFig(),
        caption: 'The example as a time line. The difference between the clock delays to the two flip-flops (1.20 and 1.32 ns) is clock skew, $1.32 - 1.20 = +0.12$ ns; being positive, it moves the required time 0.12 ns later and so helps the setup check.',
      },
      {
        type: 'text',
        md:
          'The **hold check** uses the same edge for launch and capture, with the *fastest* delays: the new data must not arrive before the capturing flip-flop has finished holding the old value. If the fastest arrival is $1.15 + 0.35 + 0.25 = 1.75$ ns (clock delay, fast clock-to-Q, one short net) and the capturing clock arrives at 1.36 ns with a hold time of 0.05 ns, the hold slack is $1.75 - (1.36 + 0.05) = +0.34$ ns. Hold problems come from clock skew, not from the clock period — place and route fixes them by adding routing delay.',
      },
      {
        type: 'figure',
        svg: holdFig(),
        caption: 'The hold check of the text as a time line. Only one clock edge is involved: the new data, coming by the fastest route, must not reach FF2 before FF2 has finished holding the old data.',
      },
      {
        type: 'text',
        md:
          'In the bench below a small design has five paths. At 200 MHz one fails; pipeline it and see how $F_{max}$ and the latency change.',
      },
      {
        type: 'sim',
        id: 'static-timing',
        params: { T: 5 },
        caption: 'A timing report for five paths. Change the clock period or pick a target frequency, click a path to see its time line, and pipeline the worst path until the design meets 300 MHz.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A design is constrained to 200 MHz (T = 5 ns) and the report shows a worst negative slack of −0.60 ns. What is its Fmax?',
          answer: 178.6e6,
          unit: 'Hz',
          tolerance: 0.01,
          calc: { expr: '1/((5+0.6)*1e-9)', label: '$F_{max} = 1 / (T - \\text{WNS})$' },
          explain: '$T_{min} = 5 - (-0.60) = 5.60$ ns, so $F_{max} = 1/5.60\\text{ ns} \\approx 178.6$ MHz.',
        },
      },
      { type: 'text', md: '## Closing timing' },
      {
        type: 'text',
        md:
          'Getting every path to positive slack is called **[[Timing closure|timing closure]]**. When a path fails, work through the remedies roughly in this order:\n\n' +
          '1. **Pipeline it.** Put a register in the middle of the long path. Each half now has a whole clock period; the price is one clock of latency, so other signals that must stay aligned with it need an extra register too.\n' +
          '2. **Use fewer logic levels.** Rewrite the logic shallower: a tree instead of a chain, a one-hot state machine instead of a binary one, a pre-computed value registered one cycle earlier. Use the carry chain and the DSP block’s internal registers.\n' +
          '3. **Let the tool retime.** [[Retiming]] moves existing registers backward or forward through the logic to balance the stages, without changing the behavior seen at the outputs. Most tools can do it if you allow them.\n' +
          '4. **Help placement.** Reduce fan-out by duplicating a heavily loaded register, keep related logic together, avoid an almost-full device: above about 80 % utilization routing gets congested and slow.\n' +
          '5. **Only then, correct the constraint.** Some paths really have more time — a value used only every second clock (a *multicycle path*) — or no timing at all, such as a signal that crosses to another clock through a synchronizer (a *false path*). Telling the tool so is right; using it to hide a real failure produces a design that passes analysis and fails in the field.',
      },
      {
        type: 'example',
        title: 'Pipelining a slow path',
        problem: 'A path has $t_{cq}$ = 0.4 ns, 3.5 ns of logic and routing, and $t_{su}$ = 0.1 ns. The logic can be split after 2.0 ns. What are $F_{max}$ before and after inserting a register there?',
        steps: [
          'Before: $T_{min} = 0.4 + 3.5 + 0.1 = 4.0$ ns, $F_{max} = 250$ MHz.',
          'After: first stage $0.4 + 2.0 + 0.1 = 2.5$ ns; second stage $0.4 + 1.5 + 0.1 = 2.0$ ns.',
          'The slower stage sets the period: $T_{min} = 2.5$ ns, $F_{max} =$ **400 MHz**.',
          'The total delay through both stages (4.5 ns) is longer than before — pipelining adds a register’s overhead and **one clock of latency**, but the design can now start a new calculation every 2.5 ns.',
        ],
        answer: '250 MHz before, 400 MHz after, with one more clock of latency',
      },
      {
        type: 'figure',
        svg: pipeFig(),
        caption: 'The example drawn to scale. The new register cuts the long stretch of logic in two, and each piece gets a clock period of its own.',
      },
      {
        type: 'figure',
        svg: shortenFig(),
        caption: 'Remedies 2 and 3 of the list. A tree has the same gates as a chain but far fewer in series. Retiming keeps the registers and moves one of them to where it splits the logic evenly (the delays here are made up for the picture).',
      },
      {
        type: 'keypoints',
        items: [
          'Elaboration recognizes patterns (registers, RAM, multipliers, state machines); synthesis optimizes and maps them onto LUTs, flip-flops, carry chains, block RAM and DSP; the result is a netlist.',
          R`An n-input AND/OR/XOR needs at least $\lceil (n-1)/(k-1) \rceil$ k-input LUTs in $\lceil \log_k n \rceil$ levels; Boolean matching can beat structural counts.`,
          '"Latch inferred", "unused signal removed", "multiple drivers" and "width mismatch" are bugs until proven otherwise.',
          'Place and route need constraints: pins with their I/O standards, and every clock period and I/O delay.',
          'STA checks every path: slack = required − arrival; setup uses the slowest delays, hold the fastest; Fmax = 1/(T − WNS).',
          'Fix timing by pipelining, fewer levels, retiming and better placement; use multicycle and false paths only where they are true.',
        ],
      },
    ],
    quiz: [
      {
        type: 'order',
        q: 'Put the steps of an FPGA build in order.',
        items: ['Elaboration', 'Synthesis and technology mapping', 'Placement', 'Routing', 'Static timing analysis', 'Bitstream generation'],
        explain: 'Timing can only be analyzed with real delays, which exist once the design has been placed and routed.',
      },
      {
        type: 'numeric',
        q: 'How many 4-input LUTs does a 16-input OR need at least?',
        answer: 5,
        tolerance: 0,
        calc: { expr: '(16-1)/(4-1)', label: '$(n - 1) / (k - 1)$, rounded up', round: 'up' },
        explain: '$\\lceil (16-1)/(4-1) \\rceil = 5$: four LUTs each take four inputs, and a fifth combines their four outputs. Two levels, since $4^2 = 16$.',
      },
      {
        type: 'numeric',
        q: 'How many logic levels does a 37-input XOR need with 6-input LUTs?',
        answer: 3,
        tolerance: 0,
        calc: { expr: 'log(37)/log(6)', label: '$\\log_6 37$, rounded up', round: 'up' },
        explain: 'Two levels of 6-input LUTs reach at most $6^2 = 36$ inputs; 37 needs a third level: $\\lceil \\log_6 37 \\rceil = 3$.',
      },
      {
        type: 'mcq',
        q: 'Synthesis reports "latch inferred for signal y" in a combinational process. What is the most likely cause?',
        choices: ['Some path through the process does not assign y', 'y is assigned in a clocked process', 'y is wider than the value assigned to it', 'y is not used anywhere'],
        answer: 0,
        explain: 'If a path leaves y unassigned, y must remember its old value, which needs a storage element. Add an else / default branch or a default assignment at the top.',
      },
      {
        type: 'multi',
        q: 'Which of these can synthesis turn into FPGA hardware? Select all that apply.',
        choices: ['An array read inside a clocked process', 'p <= p + a * b in a clocked process', 'wait for 10 ns', 'Reading test vectors from a file', 'A loop over the 8 bits of a byte'],
        answer: [0, 1, 4],
        explain: 'A clocked array read becomes block RAM, a multiply–accumulate a DSP block, and a fixed loop is unrolled into parallel logic. Delays and file I/O exist only in simulation.',
      },
      {
        type: 'numeric',
        q: 'T = 5 ns. The clock reaches the launching flip-flop at 0.9 ns and the capturing one at 1.0 ns. $t_{cq} = 0.4$ ns, the path has 4.1 ns of LUTs and routing, $t_{su} = 0.1$ ns and the clock uncertainty is 0.1 ns. What is the setup slack?',
        answer: 0.4,
        unit: 'ns',
        tolerance: 0.02,
        calc: { expr: '(5+1.0-0.1-0.1)-(0.9+0.4+4.1)', label: 'Required minus arrival' },
        explain: 'Arrival $= 0.9 + 0.4 + 4.1 = 5.4$ ns. Required $= 5 + 1.0 - 0.1 - 0.1 = 5.8$ ns. Slack $= 5.8 - 5.4 = +0.4$ ns: the path passes.',
      },
      {
        type: 'tf',
        q: 'A path with a hold violation can be fixed by lowering the clock frequency.',
        answer: false,
        explain: 'The hold check compares launch and capture at the same clock edge; the period does not appear in it. Hold is fixed with extra delay on the short path or less clock skew.',
      },
      {
        type: 'mcq',
        q: 'A path fails timing by 0.8 ns at 250 MHz. Which fix keeps the design’s throughput and is usually tried first?',
        choices: ['Insert a pipeline register in the path and align the other signals with it', 'Declare the path a false path', 'Lower the clock to 200 MHz', 'Turn off timing-driven placement'],
        answer: 0,
        explain: 'Pipelining keeps one result per clock at the full rate, at the cost of latency. A false path hides the failure, and a slower clock lowers the throughput.',
      },
      {
        type: 'match',
        q: 'Match each term with its meaning.',
        pairs: [
          ['Netlist', 'the design as connected primitives, output of synthesis'],
          ['Technology mapping', 'covering logic with the target’s LUTs and blocks'],
          ['Retiming', 'moving registers through logic to balance stages'],
          ['False path', 'a path the timing analysis is told to ignore'],
        ],
        explain: 'Each is a step or tool in getting from HDL to a design that meets timing.',
      },
      { type: 'gen', exercise: 'sta-slack-fmax' },
    ],
  });
})();
