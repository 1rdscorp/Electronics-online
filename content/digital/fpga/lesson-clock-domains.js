/* HDL & FPGA design — lesson: Crossing clock domains */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.fpgaKit.svg;
  const C = S.C;
  const A = C.an, B = C.field;

  /* Two unrelated clocks: the moment the data changes slides past the sampling edges. */
  function slideFig() {
    const W = 750, H = 276;
    const x0 = 118, k = 12.6, t1 = 49, hh = 22;
    const X = (t) => x0 + t * k;
    let s = S.open(W, H, 'Two clocks that are not related, on one time axis: clock A with a period of 10 nanoseconds and clock B with a period of 8 nanoseconds. Data from domain A changes 1 nanosecond after every rising edge of clock A. Clock B samples it at its own rising edges. The time from a data change to the next clock-B edge is 4 nanoseconds, then 2, then 0, then 6, then 4: it is different every time, and at the third change the data changes exactly at a clock-B edge, so what B reads there is uncertain.');
    const rowY = [34, 82, 150, 212];
    s += S.text(14, rowY[0] + 10, 'clock A', { weight: 700, color: A }) + S.note(14, rowY[0] + 26, '10 ns', { size: 12 });
    s += S.text(14, rowY[1] + 15.5, 'data from A', { weight: 700, color: A });
    s += S.text(14, rowY[2] + 10, 'clock B', { weight: 700, color: B }) + S.note(14, rowY[2] + 26, '8 ns', { size: 12 });
    s += S.text(14, rowY[3] + 16, 'B reads', { weight: 700, color: B });
    const edges = [5, 13, 21, 29, 37, 45];
    const reads = ['d0', 'd1', '?', 'd2', 'd3', 'd4'];
    edges.forEach((e, i) => {
      const bad = reads[i] === '?';
      s += S.rect(X(e - 0.55), rowY[1] - 6, 1.1 * k, rowY[2] + hh - rowY[1] + 12, { rx: 3, tint: bad ? C.bad : C.mut, opacity: bad ? 0.22 : 0.12, width: 0.01 });
      s += S.line([[X(e), rowY[2] + hh], [X(e), rowY[3]]], { color: bad ? C.bad : B, width: 1.2, dash: '3 3' });
      s += S.rect(X(e) - 17, rowY[3], 34, 24, { rx: 5, tint: bad ? C.bad : B, opacity: 0.14, width: 1.6 });
      s += S.text(X(e), rowY[3] + 16.5, reads[i], { mono: true, anchor: 'middle', weight: 700, color: bad ? C.bad : C.ink });
    });
    s += S.clock(X, rowY[0], hh, 10, 0, 0, t1, { color: A });
    const ch = [1, 11, 21, 31, 41];
    s += S.span(X(0), X(1), rowY[1], hh, null);
    ch.forEach((c, i) => (s += S.span(X(c), X(i < 4 ? ch[i + 1] : t1), rowY[1], hh, 'd' + i, { color: A, textColor: A })));
    s += S.clock(X, rowY[2], hh, 8, 5, 0, t1, { color: B });
    // from each change to the next clock-B edge
    [[1, 5], [11, 13], [21, 21], [31, 37], [41, 45]].forEach(([a, b]) => {
      const y = rowY[1] + hh + 22;
      if (b > a) s += S.arrow(X(a), y, X(b), y, { color: C.mut, width: 1.4, head: 5, both: true }) + S.text((X(a) + X(b)) / 2, y + 16, b - a + ' ns', { size: 12, anchor: 'middle', color: C.mut, weight: 600 });
      else s += S.text(X(a) + 10, y + 16, '0: on the edge', { size: 12, color: C.bad, weight: 700 });
    });
    s += S.note(X(0), 262, 'gray bands: the short window around each clock-B edge in which the data must not change', { size: 12 });
    return s + S.close();
  }

  /* MTBF against resolution time, from the formula with the numbers of the worked example (logarithmic scale). */
  function mtbfFig() {
    const W = 720, H = 352;
    const px = 170, py = 30, pw = 500, ph = 262;
    const X = (t) => px + (t / 5) * pw, Y = (v) => py + ph - ((v + 7) / 28) * ph;
    const lg = (tr) => Math.log10(EL.fpgaKit.mtbf({ tr: tr * 1e-9, tau: 0.08e-9, tw: 0.05e-9, fclk: 500e6, fdata: 50e6 }));
    let s = S.open(W, H, 'Mean time between failures of the synchronizer of the example against its resolution time, on a logarithmic scale; the curve is a straight, steeply rising line. With two flip-flops, a resolution time of 1.5 nanoseconds, the MTBF is 111 seconds. With three, 3 nanoseconds, it is about 490 years. With four, 4.5 nanoseconds, it is about 70 billion years, more than the age of the universe. Each extra flip-flop multiplies the MTBF by about one hundred million.');
    const yt = [[-6, '1 µs'], [-3, '1 ms'], [0, '1 s'], [Math.log10(3600), '1 hour'], [Math.log10(3.156e7), '1 year'], [Math.log10(3.156e10), '1000 years'], [Math.log10(4.35e17), 'age of the universe']];
    s += S.axes({ x: px, y: py, w: pw, h: ph, X, Y, xt: [0, 1, 2, 3, 4, 5].map((v) => [v, String(v)]), yt, xl: 'resolution time t_{r} (ns)', yl: 'MTBF (logarithmic scale)' });
    const tEnd = (20 - lg(0)) / (lg(1) - lg(0));
    s += S.line([[X(0), Y(lg(0))], [X(tEnd), Y(20)]], { color: C.acc, width: 2.6 });
    [[1.5, '2 flip-flops: 111 s', 1], [3, '3 flip-flops: about 490 years', 1], [4.5, '4 flip-flops: about 7 × 10¹⁰ years', -1]].forEach(([tr, label, side]) => {
      const x = X(tr), y = Y(lg(tr));
      s += S.line([[x, y], [x, py + ph]], { color: C.mut, width: 1.2, dash: '3 3' });
      s += S.circle(x, y, 5, { fill: C.bg, color: C.acc, width: 2.2 });
      s += S.text(x + side * 12, y + (side > 0 ? 9 : -4), label, { weight: 700, anchor: side > 0 ? 'start' : 'end' });
    });
    s += S.note(X(1.5) + 12, Y(lg(1.5)) + 26, 'a failure every two minutes', { size: 12 });
    return s + S.close();
  }

  /* Latency of a two-flip-flop synchronizer: between one and two periods. */
  function latencyFig() {
    const W = 750, H = 262;
    let s = S.open(W, H, 'Latency of a two-flip-flop synchronizer in two cases, with the signals of the listing: clock B, async_in, meta and sync_out. Left: async_in changes just after a clock edge; the first flip-flop, meta, takes it at the next edge almost a period later and sync_out follows one edge after that, 1.9 periods after the change. Right: async_in changes just before a clock edge; meta takes it at once and sync_out follows one edge later, 1.1 periods after the change.');
    const names = ['clk_b', 'async_in', 'meta', 'sync_out'];
    const cols = [B, A, C.mut, C.good];
    const hh = 20;
    const panel = (px, title, tc) => {
      const x0 = px + 92;
      const X = (t) => x0 + t * 6.5;
      let t = S.title(px + 187, 24, title);
      const ry = (i) => 50 + i * 42;
      [5, 15, 25, 35].forEach((e) => (t += S.line([[X(e), 42], [X(e), ry(3) + hh + 6]], { color: C.mut, width: 1, dash: '2 4' })));
      names.forEach((n, i) => (t += S.text(x0 - 10, ry(i) + hh / 2 + 4.5, n, { size: 12.5, weight: 600, mono: true, anchor: 'end', color: i === 2 ? C.ink : cols[i] })));
      t += S.clock(X, ry(0), hh, 10, 5, 0, 41, { color: B });
      t += S.sig(X, ry(1), hh, 0, [tc], 0, 41, { color: A });
      t += S.sig(X, ry(2), hh, 0, [15], 0, 41, { color: C.wire });
      t += S.sig(X, ry(3), hh, 0, [25], 0, 41, { color: C.good });
      t += S.dot(X(15), ry(2) + hh / 2, { color: C.wire, r: 3.2 }) + S.dot(X(25), ry(3) + hh / 2, { color: C.good, r: 3.2 });
      t += S.dim(X(tc), X(25), ry(3) + hh + 20, ((25 - tc) / 10).toFixed(1) + ' clock periods', { below: true, color: C.mut, textColor: C.ink, weight: 700 });
      return t;
    };
    s += panel(0, 'Change just after a clock edge', 6) + S.divider(375, 14, H - 14) + panel(375, 'Change just before a clock edge', 14);
    return s + S.close();
  }

  /* Why a bus must not be synchronized bit by bit: 7 → 8 in binary and in Gray code, sampled during the change. */
  function busFig() {
    const W = 750, H = 286;
    let s = S.open(W, H, 'A 4-bit counter stepping from 7 to 8, sampled by clock B while its bits are changing. Left, binary: 0111 becomes 1000, so all four wires change, each at a slightly different moment; at the clock-B edge bits 3, 2 and 0 have already changed and bit 1 has not, so B reads 1010, which is ten, a value the counter never held. Right, Gray code: 0100 becomes 1100, so only bit 3 changes; whichever way that one bit is read, B gets 0100 or 1100, which is 7 or 8.');
    const hh = 18, te = 5.2;
    const panel = (px, title, from, to, times, read, verdict, good) => {
      const x0 = px + 70;
      const X = (t) => x0 + t * 20;
      let t = S.title(px + 187, 24, title);
      const ry = (i) => 72 + i * 38;
      t += S.line([[X(te), 52], [X(te), ry(3) + hh + 10]], { color: B, width: 2 });
      t += S.text(X(te), 46, 'clock-B edge', { size: 12, anchor: 'middle', weight: 600, color: B });
      for (let i = 0; i < 4; i++) {
        const a = from[i] === '1' ? 1 : 0, b = to[i] === '1' ? 1 : 0;
        t += S.text(x0 - 10, ry(i) + hh / 2 + 4.5, 'bit ' + (3 - i), { size: 12.5, weight: 600, anchor: 'end', color: C.mut });
        t += S.sig(X, ry(i), hh, a, a !== b ? [times[i]] : [], 0, 10, { color: a !== b ? A : C.mut, width: a !== b ? 2.4 : 2 });
        const unsure = a !== b && Math.abs(times[i] - te) < 0.01;
        t += S.text(X(10) + 46, ry(i) + hh / 2 + 5, read[i], { mono: true, size: 14, weight: 700, anchor: 'middle', color: unsure ? C.warn : a !== b && read[i] === from[i] ? C.bad : C.ink });
      }
      t += S.text(X(10) + 46, 46, 'B reads', { size: 12, anchor: 'middle', weight: 600, color: B });
      t += S.note(X(0), ry(3) + hh + 24, from + ' (7)', { size: 12, mono: true }) + S.note(X(10), ry(3) + hh + 24, to + ' (8)', { size: 12, mono: true, anchor: 'end' });
      t += S.text(px + 187, 264, verdict, { anchor: 'middle', weight: 700, size: 12.5, color: good ? C.good : C.bad });
      return t;
    };
    s += panel(0, 'Binary: 0111 → 1000, four bits change', '0111', '1000', [3.0, 4.2, 6.6, 3.8], ['1', '0', '1', '0'], 'B reads 1010 = 10: a value the counter never held', false);
    s += S.divider(375, 14, H - 14);
    s += panel(375, 'Gray code: 0100 → 1100, one bit changes', '0100', '1100', [te, 0, 0, 0], ['0 or 1', '1', '0', '0'], 'B reads 0100 or 1100: 7 or 8, both real', true);
    return s + S.close();
  }

  /* Toggle (pulse) synchronizer: a toggle flip-flop in domain A, three flip-flops and an XOR in domain B. */
  function toggleFig() {
    const W = 750, H = 232;
    let s = S.open(W, H, 'Toggle synchronizer. In domain A, an XOR of the pulse with the output of the toggle flip-flop feeds that flip-flop, so each pulse flips its level. The level crosses into domain B, where two flip-flops synchronize it and a third delays it by one clock; an XOR of the last two flip-flop outputs produces a one-clock pulse for every change of the level.');
    s += S.rect(14, 28, 226, 190, { rx: 10, tint: A, opacity: 0.06, width: 1.4, dash: '6 4' }) + S.text(26, 48, 'domain A', { weight: 700, color: A });
    s += S.rect(258, 28, 478, 190, { rx: 10, tint: B, opacity: 0.06, width: 1.4, dash: '6 4' }) + S.text(270, 48, 'domain B', { weight: 700, color: B });
    const y = 96;
    // domain A
    s += S.text(24, y - 9, 'pulse_a', { mono: true, size: 12, weight: 600, color: A }) + S.wire([[24, y], [86, y]]);
    const t = S.ff(136, y - 18, 60, 64, { label: 'toggle' });
    s += S.wire([[110, y], t.d]) + S.wire([t.q, [300, y]]) + S.dot(222, y);
    s += S.wire([[222, y], [222, 192], [98, 192], [98, y + 12]]);
    s += S.xor(98, y, 12) + t.svg;
    s += S.line([[126, 150], [126, t.clk[1]], t.clk], { color: A, width: 1.8 }) + S.text(128, 166, 'clk_a', { mono: true, size: 12, weight: 600, anchor: 'middle', color: A });
    s += S.note(212, y - 9, 'level', { anchor: 'middle', size: 12 });
    // domain B
    const f = [300, 410, 520].map((x, i) => S.ff(x, y - 18, 60, 64, { label: ['sync 1', 'sync 2', 'delay'][i] }));
    s += S.wire([f[0].q, f[1].d]) + S.wire([f[1].q, f[2].d]);
    s += S.wire([[490, y], [490, 52], [640, 52], [640, 104]]) + S.dot(490, y);
    s += S.wire([f[2].q, [610, y], [610, 116], [628, 116]]);
    f.forEach((p) => (s += p.svg + S.line([[p.x - 16, 176], [p.x - 16, p.clk[1]], p.clk], { color: B, width: 1.8 })));
    s += S.line([[284, 176], [504, 176]], { color: B, width: 1.8 }) + S.text(284, 195, 'clk_b', { mono: true, size: 12, weight: 600, color: B });
    s += S.xor(640, 116, 12) + S.arrow(652, 116, 706, 116, { color: C.wire, width: 2 });
    s += S.text(682, 140, 'pulse_b', { mono: true, size: 12, weight: 600, anchor: 'middle', color: B });
    return s + S.close();
  }

  /* Four-phase req/ack handshake: who drives what, and the waveforms. */
  function handshakeFig() {
    const W = 750, H = 330;
    let s = S.open(W, H, 'Four-phase handshake. Left, the connections: the data lines run straight from the sender in domain A to the receiver in domain B, without a synchronizer; req goes from A to B through a two-flip-flop synchronizer in B; ack goes from B to A through a two-flip-flop synchronizer in A. Right, the waveforms: the sender puts word 1 on the data lines and then raises req. About two receiver clocks later the receiver sees req, captures the data and raises ack. About two sender clocks later the sender sees ack and lowers req; then the receiver sees req low and lowers ack, and when the sender sees ack low it may change the data for the next word.');
    // ---- connections
    s += S.rect(16, 30, 262, 118, { rx: 10, tint: A, opacity: 0.07, width: 1.4, dash: '6 4' }) + S.text(28, 52, 'domain A: sender', { weight: 700, color: A });
    s += S.rect(16, 192, 262, 118, { rx: 10, tint: B, opacity: 0.07, width: 1.4, dash: '6 4' }) + S.text(28, 296, 'domain B: receiver', { weight: 700, color: B });
    s += S.arrow(62, 100, 62, 192, { color: C.acc, width: 4.5, head: 13 });
    s += S.text(62, 92, 'data', { anchor: 'middle', weight: 700, color: C.acc });
    s += S.note(28, 216, 'captured', { size: 12 }) + S.note(28, 232, 'directly, no', { size: 12 }) + S.note(28, 248, 'synchronizer', { size: 12 });
    s += S.arrow(150, 100, 150, 210, { color: A, width: 2.2 });
    s += S.text(150, 92, 'req', { anchor: 'middle', weight: 700, color: A });
    s += S.block(112, 210, 76, 30, '2-FF sync', { size: 12, tint: B, textColor: C.ink });
    s += S.arrow(232, 240, 232, 130, { color: B, width: 2.2 });
    s += S.text(232, 258, 'ack', { anchor: 'middle', weight: 700, color: B });
    s += S.block(194, 100, 76, 30, '2-FF sync', { size: 12, tint: A, textColor: C.ink });
    // ---- waveforms
    const x0 = 434, sw = 25, hh = 20;
    const rows = [
      ['data (A)', null, A],
      ['req (A)', [0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0], A],
      ['req seen in B', [0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0], B],
      ['ack (B)', [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0], B],
      ['ack seen in A', [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0], A],
    ];
    const ry = (i) => 36 + i * 44;
    [1, 4, 7, 10].forEach((k2, n) => {
      s += S.line([[x0 + k2 * sw, ry(0) + hh + 4], [x0 + k2 * sw, ry(4) + hh + 8]], { color: C.mut, width: 1, dash: '2 4' });
      s += S.circle(x0 + k2 * sw, ry(4) + hh + 20, 9, { fill: C.bg, color: C.mut, width: 1.4 }) + S.text(x0 + k2 * sw, ry(4) + hh + 24.5, String(n + 1), { size: 12, anchor: 'middle', weight: 700 });
    });
    rows.forEach(([n, lv, col], i) => {
      s += S.text(x0 - 10, ry(i) + hh / 2 + 4.5, n, { size: 12.5, weight: 600, anchor: 'end', color: col });
      if (lv) s += S.wave(x0, ry(i), hh, sw, lv, { color: col });
      else s += S.span(x0, x0 + 11.5 * sw, ry(i), hh, 'word 1: held steady', { color: C.acc, fill: C.acc, textColor: C.acc, plain: true }) + S.span(x0 + 11.5 * sw, x0 + 12 * sw, ry(i), hh, null);
    });
    s += S.note(x0 + 6 * sw, 300, '1 req rises · 2 ack rises · 3 req falls · 4 ack falls', { anchor: 'middle', size: 12 });
    return s + S.close();
  }

  /* The pointers of a depth-8 FIFO as positions on a ring: empty, partly filled, full. */
  function ringFig() {
    const W = 750, H = 332;
    let s = S.open(W, H, 'A depth-8 asynchronous FIFO drawn as a ring of eight slots, in three states, with the read pointer at 2 in all of them. Empty: the write pointer is also 2; binary 0010 and 0010, Gray 0011 and 0011, equal. Three words inside: the write pointer is 5, slots 2, 3 and 4 are filled; Gray 0111 against 0011. Full: the write pointer is 10, one whole lap ahead, so it points at slot 2 again and all eight slots are filled; binary 1010 against 0010 differ only in the wrap bit, and Gray 1111 against 0011 differ in the top two bits and agree in the rest.');
    const R1 = 62, R0 = 34;
    const pt = (cx, cy, r, deg) => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)];
    const f1 = (v) => v.toFixed(1);
    const bits = (x, y, str, hi) => {
      let t = '';
      for (let i = 0; i < str.length; i++) t += S.text(x + i * 9, y, str[i], { mono: true, size: 13, weight: 700, color: hi && i < 2 ? hi : C.ink, anchor: 'middle' });
      return t;
    };
    const panel = (cx, title, wr, rd, verdict, vcol, hi) => {
      const cy = 126;
      let t = S.title(cx, 24, title);
      const n = wr - rd;
      for (let k = 0; k < 8; k++) {
        const a0 = k * 45 - 22.5, a1 = a0 + 45;
        const p = [pt(cx, cy, R1, a0), pt(cx, cy, R1, a1), pt(cx, cy, R0, a1), pt(cx, cy, R0, a0)];
        const filled = ((k - rd) % 8 + 8) % 8 < n;
        t += '<path d="M' + f1(p[0][0]) + ',' + f1(p[0][1]) + ' A' + R1 + ',' + R1 + ' 0 0 1 ' + f1(p[1][0]) + ',' + f1(p[1][1]) + ' L' + f1(p[2][0]) + ',' + f1(p[2][1]) + ' A' + R0 + ',' + R0 + ' 0 0 0 ' + f1(p[3][0]) + ',' + f1(p[3][1]) + ' Z" style="fill:' + (filled ? C.acc : C.panel) + ';fill-opacity:' + (filled ? 0.3 : 1) + ';stroke:' + C.ink + ';stroke-width:1.6;stroke-linejoin:round"/>';
        const q = pt(cx, cy, (R0 + R1) / 2, k * 45);
        t += S.text(q[0], q[1] + 4.5, String(k), { mono: true, size: 12, anchor: 'middle', weight: 600, color: filled ? C.ink : C.mut });
      }
      // write pointer from outside, read pointer from the center
      const wa = (wr % 8) * 45, ra = (rd % 8) * 45;
      const w0 = pt(cx, cy, R1 + 30, wa), w1 = pt(cx, cy, R1 + 3, wa), wl = pt(cx, cy, R1 + 42, wa);
      t += S.arrow(w0[0], w0[1], w1[0], w1[1], { color: A, width: 2.4, head: 9 }) + S.text(wl[0], wl[1] + 4.5, 'wr', { anchor: 'middle', weight: 700, color: A });
      const r0 = pt(cx, cy, 2, ra), r1 = pt(cx, cy, R0 - 3, ra), rl = pt(cx, cy, -14, ra);
      t += S.arrow(r0[0], r0[1], r1[0], r1[1], { color: B, width: 2.4, head: 9 }) + S.text(rl[0], rl[1] + 4.5, 'rd', { anchor: 'middle', weight: 700, color: B });
      // the pointers in binary and in Gray code
      const F = EL.fpgaKit;
      const row = (y, name, v, col) => S.text(cx - 104, y, name + ' = ' + v, { weight: 700, color: col, size: 12.5 }) + bits(cx - 30, y, F.bin(v, 4)) + bits(cx + 50, y, F.bin(F.gray(v), 4), hi);
      t += S.note(cx - 16.5, 232, 'binary', { anchor: 'middle', size: 12 }) + S.note(cx + 63.5, 232, 'Gray', { anchor: 'middle', size: 12 });
      t += row(252, 'write', wr, A) + row(272, 'read', rd, B);
      verdict.forEach((l, i) => (t += S.text(cx, 298 + i * 17, l, { anchor: 'middle', size: 12.5, weight: 700, color: vcol })));
      return t;
    };
    s += panel(125, 'Empty', 2, 2, ['Gray codes equal: empty'], B);
    s += panel(375, '3 words inside', 5, 2, ['neither flag is set'], C.mut);
    s += panel(625, 'Full: the writer is one lap ahead', 10, 2, ['top two Gray bits differ,', 'the rest equal: full'], A, C.bad);
    s += S.divider(250, 14, H - 14) + S.divider(500, 14, H - 14);
    return s + S.close();
  }

  /* The FIFO-sizing example: words written and words read against time; the gap is what the FIFO must hold. */
  function fillFig() {
    const W = 720, H = 344;
    const px = 78, py = 30, pw = 580, ph = 244;
    const X = (t) => px + (t / 4.6) * pw, Y = (v) => py + ph - (v / 630) * ph;
    const burst = 512, fw = 200, fr = 125; // words, words per microsecond
    const tb = burst / fw, te = burst / fr, peak = burst - tb * fr;
    let s = S.open(W, H, 'Words written into the FIFO and words read from it against time, for the example. The written line rises at 200 words per microsecond and reaches 512 words when the burst ends at 2.56 microseconds. The read line rises more slowly, 125 words per microsecond; it is at 320 words when the burst ends and reaches 512 at about 4.1 microseconds. The gap between the lines is the number of words waiting in the FIFO; it is largest, 192 words, at the end of the burst.');
    s += S.axes({ x: px, y: py, w: pw, h: ph, X, Y, xt: [0, 1, 2, 3, 4].map((v) => [v, String(v)]), yt: [0, 128, 256, 384, 512].map((v) => [v, String(v)]), xl: 'time (µs)', yl: 'words' });
    s += '<polygon points="' + [[X(0), Y(0)], [X(tb), Y(burst)], [X(te), Y(burst)]].map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" style="fill:' + C.acc + ';fill-opacity:0.14"/>';
    s += S.line([[X(0), Y(0)], [X(tb), Y(burst)], [X(4.6), Y(burst)]], { color: A, width: 2.6 });
    s += S.line([[X(0), Y(0)], [X(te), Y(burst)], [X(4.6), Y(burst)]], { color: B, width: 2.6 });
    s += S.line([[X(tb), Y(0)], [X(tb), Y(tb * fr)]], { color: C.mut, width: 1.2, dash: '3 3' });
    s += S.arrow(X(tb), Y(tb * fr) - 2, X(tb), Y(burst) + 2, { color: C.acc, width: 2, both: true, head: 7 });
    s += S.text(X(tb), Y(burst) - 14, 'largest gap: ' + peak + ' words waiting when the burst ends, at ' + tb.toFixed(2) + ' µs', { weight: 700, color: C.acc, anchor: 'middle' });
    s += S.text(px + 12, Y(340), 'written: 200 words per µs', { size: 12.5, weight: 600, color: A });
    s += S.text(X(1.6) + 12, Y(1.6 * fr) + 18, 'read: 125 words per µs', { size: 12.5, weight: 600, color: B });
    s += S.circle(X(tb), Y(tb * fr), 4.5, { fill: C.bg, color: B, width: 2 }) + S.text(X(tb) + 9, Y(tb * fr) + 18, tb * fr + ' words read so far', { size: 12, weight: 600, color: B });
    s += S.note(X(te) + 4, Y(burst) + 18, 'empty again', { size: 12 });
    return s + S.close();
  }

  /* Reset synchronizer: the circuit, and one assertion and release on a time axis. */
  function resetFig() {
    const W = 750, H = 250;
    let s = S.open(W, H, 'Reset synchronizer. Left, the circuit: two flip-flops r1 and r2 in a row; the D input of r1 is tied to 1, and the incoming active-low reset drives the asynchronous clear inputs of both. The output of r2 is the synchronized reset. Right, waveforms: when the incoming reset goes low between clock edges, r1 and the synchronized reset go low at once. When it is released, again between clock edges, r1 goes high at the next rising clock edge and the synchronized reset goes high one edge after that, so the design leaves reset in step with the clock.');
    const y = 96;
    const f1 = S.ff(96, y - 18, 62, 66, { inside: 'r1' }), f2 = S.ff(210, y - 18, 62, 66, { inside: 'r2' });
    // asynchronous clear inputs (active low) from above
    s += S.line([[20, 40], [241, 40], [241, y - 27]], { color: C.bad, width: 1.8 }) + S.line([[127, 40], [127, y - 27]], { color: C.bad, width: 1.8 }) + S.dot(127, 40, { color: C.bad, r: 3 });
    s += S.text(20, 30, 'rst_n_in', { mono: true, size: 12, weight: 600, color: C.bad }) + S.note(84, 30, '(asynchronous)', { size: 12 });
    s += f1.svg + f2.svg;
    s += S.circle(127, y - 22.5, 4.2, { color: C.bad, width: 1.8 }) + S.circle(241, y - 22.5, 4.2, { color: C.bad, width: 1.8 });
    s += S.text(60, y + 4.5, "'1'", { mono: true, weight: 700, anchor: 'end' }) + S.wire([[66, y], f1.d]);
    s += S.wire([f1.q, f2.d]);
    s += S.arrow(f2.q[0], y, 322, y, { color: C.wire, width: 2 }) + S.text(278, y - 9, 'rst_n_sync', { mono: true, size: 12, weight: 600, color: C.good });
    s += S.line([[56, 176], [190, 176], [190, f2.clk[1]], f2.clk], { color: B, width: 1.8 }) + S.line([[76, 176], [76, f1.clk[1]], f1.clk], { color: B, width: 1.8 }) + S.dot(76, 176, { color: B, r: 3 });
    s += S.text(50, 180.5, 'clk', { mono: true, size: 12, weight: 600, anchor: 'end', color: B });
    s += S.note(20, 212, 'the clear inputs act at once,', { size: 12 }) + S.note(20, 228, 'without waiting for the clock', { size: 12 });
    // waveforms
    const x0 = 462, hh = 20;
    const X = (t) => x0 + t * 5.1;
    const ry = (i) => 38 + i * 44;
    [10, 20, 30, 40, 50].forEach((e) => (s += S.line([[X(e), 30], [X(e), ry(3) + hh + 6]], { color: C.mut, width: 1, dash: '2 4' })));
    [['clk', B], ['rst_n_in', C.bad], ['r1', C.ink], ['rst_n_sync', C.good]].forEach(([n, col], i) => (s += S.text(x0 - 10, ry(i) + hh / 2 + 4.5, n, { mono: true, size: 12, weight: 600, anchor: 'end', color: col })));
    s += S.clock(X, ry(0), hh, 10, 10, 0, 55, { color: B });
    s += S.sig(X, ry(1), hh, 1, [7, 23], 0, 55, { color: C.bad });
    s += S.sig(X, ry(2), hh, 1, [7, 30], 0, 55, { color: C.wire });
    s += S.sig(X, ry(3), hh, 1, [7, 40], 0, 55, { color: C.good });
    s += S.dot(X(30), ry(2) + hh / 2, { color: C.wire, r: 3.2 }) + S.dot(X(40), ry(3) + hh / 2, { color: C.good, r: 3.2 });
    s += S.text(X(7), ry(3) + hh + 22, 'asserts at once', { size: 12, weight: 700, color: C.bad, anchor: 'middle' });
    s += S.text(X(40), ry(3) + hh + 22, 'releases on a clock edge', { size: 12, weight: 700, color: C.good, anchor: 'middle' });
    return s + S.close();
  }

  EL.lesson({
    id: 'clock-domains',
    subcategory: 'hdl-fpga',
    title: 'Crossing clock domains',
    summary: 'Why designs have several clocks and how to move signals between them safely: two-flip-flop synchronizers and their MTBF, why buses must not be synchronized bit by bit, Gray code, pulse and handshake synchronizers, asynchronous FIFOs and reset synchronizers.',
    level: 'advanced',
    minutes: 55,
    objectives: [
      'Explain why a signal from another clock domain must be synchronized, and calculate the MTBF of a 2- and 3-stage synchronizer',
      'Explain why a multi-bit value must not be synchronized bit by bit, and how Gray code makes a counter safe to cross',
      'Choose between a level synchronizer, a toggle (pulse) synchronizer, a req/ack handshake and an asynchronous FIFO',
      'Work out the full and empty conditions of an asynchronous FIFO from its Gray-coded pointers, and size its depth for a burst',
      'Build a reset synchronizer that asserts asynchronously and releases synchronously',
    ],
    references: [
      { book: 'merrick', where: 'Chapter 7 (crossing clock domains) and Chapter 6 (FIFOs)' },
      { book: 'brown', where: 'Chapter 7, section 7.8 Clock synchronization and timing issues (7.8.3 asynchronous inputs to flip-flops)' },
    ],
    tags: ['clock domain', 'CDC', 'metastability', 'synchronizer', 'MTBF', 'Gray code', 'toggle synchronizer', 'handshake', 'asynchronous FIFO', 'reset synchronizer'],
    blocks: [
      {
        type: 'text',
        md:
          'Two people on opposite banks of a river pass notes using a rope and a basket. Neither watches the other; each checks the basket when it suits them. A single "yes/no" flag on the basket works well. A note torn into eight strips, each sent separately, does not — the reader may get half of the old note and half of the new one.\n\n' +
          'Every signal that travels from one [[Clock domain|clock domain]] to another has the same problem. A design gets several domains quickly: the system clock, a 125 MHz Ethernet clock, a pixel clock, a clock recovered by a SerDes, the clock of an ADC. Inside one domain [static timing analysis](#lesson-synthesis-timing) guarantees every path. Between two unrelated clocks it cannot — the edges slide past each other, and sooner or later data changes right at a capturing edge. This lesson is the toolbox for [[Clock domain crossing|clock domain crossings]] (CDC).',
      },
      {
        type: 'figure',
        svg: slideFig(),
        caption: 'Two unrelated clocks, here with periods of 10 ns and 8 ns. The time between a change of the data and the next clock-B edge is different at every edge, so sooner or later a change lands right on an edge (the third one here), and what B reads at that moment is anyone’s guess.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Related or unrelated?',
        md: 'Two clocks made by the same PLL from the same input (say 100 MHz and 50 MHz) are **related**: their edges keep a fixed relationship and timing analysis can check paths between them. Clocks from different oscillators, or with no simple ratio, are **asynchronous** to each other. Everything in this lesson is about the asynchronous case — and treating related clocks as asynchronous is always safe, never the other way around.',
      },
      { type: 'text', md: '## One bit: the synchronizer and its MTBF' },
      {
        type: 'text',
        md:
          'You met [[Metastability|metastability]] in [Setup, hold and metastability](#lesson-sequential-timing): if the input of a flip-flop changes inside a tiny window around the clock edge, the flip-flop can hang between 0 and 1 for a while before it falls one way. How long it hangs is random: the closer the change was to the edge, the longer — and the probability of still being undecided after a time $t$ falls off as $e^{-t/\\tau}$.\n\n' +
          'The cure is time. A [[Synchronizer|two-flip-flop synchronizer]] lets the first flip-flop go metastable if it must, and gives it a whole clock period to settle before the second flip-flop looks at it. Only the second flip-flop’s output is used. A third flip-flop adds another period.',
      },
      {
        type: 'formula',
        tex: R`\text{MTBF} = \frac{e^{\,t_r/\tau}}{T_w \cdot f_{clk} \cdot f_{data}} \qquad t_r \approx (n-1)\left(T - t_{cq} - t_{su}\right)`,
        caption: 'Mean time between synchronizer failures, for n flip-flops in series with nothing between them',
        where: [
          ['t_r', 'resolution time: how long the first flip-flop may stay undecided before the next one samples it'],
          ['\\tau', 'resolution time constant of the flip-flop (tens of picoseconds in modern FPGAs)'],
          ['T_w', 'width of the window in which a data change can cause metastability'],
          ['f_{clk}', 'frequency of the receiving clock; $T = 1/f_{clk}$'],
          ['f_{data}', 'how often the incoming signal changes'],
          ['n', 'number of flip-flops in the synchronizer'],
        ],
      },
      {
        type: 'sim',
        id: 'cdc-synchronizer',
        params: { mode: 'bit' },
        caption: 'A synchronizer in slow motion and at full speed. The waveform replays the latest metastable event; the counters run 200,000 clock cycles a second. These flip-flops are deliberately slow so failures are frequent — compare the measured MTBF with the formula, then add a second and third stage.',
      },
      {
        type: 'example',
        title: 'Two stages or three?',
        problem: 'A 500 MHz design receives an asynchronous signal that changes 50 million times a second. The flip-flops have $\\tau$ = 0.08 ns and $T_w$ = 0.05 ns, and $t_{cq} + t_{su}$ = 0.5 ns. Find the MTBF with two and with three flip-flops. (Illustrative numbers — vendors publish theirs, and many tools compute MTBF for you.)',
        steps: [
          '$T = 1/500\\text{ MHz} = 2$ ns. Denominator: $T_w f_{clk} f_{data} = 0.05 \\times 10^{-9} \\times 5 \\times 10^{8} \\times 5 \\times 10^{7} = 1.25 \\times 10^{6}\\ \\text{s}^{-1}$.',
          'Two flip-flops: $t_r = 2 - 0.5 = 1.5$ ns, $t_r/\\tau = 18.75$, $e^{18.75} \\approx 1.39 \\times 10^{8}$. MTBF $\\approx 1.39 \\times 10^{8} / 1.25 \\times 10^{6} \\approx$ **111 s** — a failure every two minutes!',
          'Three flip-flops: $t_r = 2 \\times 1.5 = 3$ ns, $t_r/\\tau = 37.5$, $e^{37.5} \\approx 1.93 \\times 10^{16}$. MTBF $\\approx 1.55 \\times 10^{10}$ s $\\approx$ **490 years**.',
          'But a product ships in thousands: 10,000 boards together see a failure every $490/10,000$ years $\\approx$ 18 days. At this clock rate a fourth stage ($t_r = 4.5$ ns, MTBF $\\approx 7 \\times 10^{10}$ years) or a slower synchronizer clock is the right call.',
        ],
        answer: 'About 111 s with two stages, about 490 years with three',
      },
      {
        type: 'figure',
        svg: mtbfFig(),
        caption: 'The example on a logarithmic scale, drawn from the formula. The MTBF is a straight line here because the resolution time sits in an exponent: each extra flip-flop adds 1.5 ns and multiplies the MTBF by about a hundred million.',
      },
      {
        type: 'text',
        md:
          'Three practical rules follow from the formula:\n\n' +
          '* **Nothing between the synchronizer flip-flops.** Any logic there eats into $t_r$, and $t_r$ sits in an exponent.\n' +
          '* **Keep them close together.** Tools let you mark synchronizer registers so the placer keeps them side by side and does not merge or retime them, and so CDC checking tools recognize them.\n' +
          '* **Each crossing signal gets one synchronizer, in one place.** Synchronize a signal in two places and the two copies may disagree for a cycle.\n\n' +
          'The price is **latency**, and it is not a fixed number of clocks. A change on the input is caught by the first flip-flop at the next clock edge — anything from zero to one period away — and reaches the output one edge after that: **between one and two periods** of the receiving clock (one more for each extra flip-flop). If the change lands inside the metastability window the first flip-flop may settle on the old value, and the change simply arrives one clock later. Logic in domain B must therefore never count on *which* clock a crossing signal arrives in.',
      },
      {
        type: 'figure',
        svg: latencyFig(),
        caption: 'The two extremes of the delay through a two-flip-flop synchronizer (the signal names are those of the listing below). The dots mark the clock edge at which each flip-flop takes the new value.',
      },
      {
        type: 'code',
        caption: 'A two-flip-flop synchronizer. Only `sync_out` may be used in domain B; it follows `async_in` one to two clock-B periods later.',
        variants: [
          { lang: 'vhdl', mark: [18, 19], code: 'library ieee;\nuse ieee.std_logic_1164.all;\n\nentity sync2 is\n  port (\n    clk_b    : in  std_logic;  -- clock of the receiving domain\n    async_in : in  std_logic;  -- level from another clock domain\n    sync_out : out std_logic   -- safe to use in domain B\n  );\nend entity;\n\narchitecture rtl of sync2 is\n  signal meta, stable : std_logic := \'0\';\nbegin\n  process (clk_b)\n  begin\n    if rising_edge(clk_b) then\n      meta   <= async_in;  -- may go metastable: nothing else may read it\n      stable <= meta;      -- has a whole clock period to settle\n    end if;\n  end process;\n  sync_out <= stable;\nend architecture;' },
          { lang: 'verilog', mark: [9, 10], code: 'module sync2 (\n  input  wire clk_b,     // clock of the receiving domain\n  input  wire async_in,  // level from another clock domain\n  output wire sync_out   // safe to use in domain B\n);\n  reg meta = 1\'b0, stable = 1\'b0;\n\n  always @(posedge clk_b) begin\n    meta   <= async_in;  // may go metastable: nothing else may read it\n    stable <= meta;      // has a whole clock period to settle\n  end\n\n  assign sync_out = stable;\nendmodule' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Adding a third flip-flop to a synchronizer adds one clock period to the resolution time. What does that do to the MTBF?',
          choices: ['Multiplies it by $e^{(T - t_{cq} - t_{su})/\\tau}$ — usually an enormous factor', 'Doubles it', 'Adds one clock period to it', 'Nothing: only the first flip-flop can go metastable'],
          answer: 0,
          explain: 'The resolution time sits in the exponent, so every extra period multiplies the MTBF by $e^{(T - t_{cq} - t_{su})/\\tau}$ — in the example $e^{18.75} \\approx 10^{8}$.',
        },
      },
      { type: 'text', md: '## Many bits: never one synchronizer per bit' },
      {
        type: 'text',
        md:
          'Suppose a 4-bit counter in domain A is read in domain B, each bit through its own synchronizer. When the counter goes from 7 to 8 — `0111` to `1000` — all four bits change at once. The four wires have slightly different delays, and each synchronizer independently decides whether its bit was "before" or "after" the change. Domain B can read `1111`, `0000`, `1010`… — values the counter never held. Synchronizers make each bit *clean*; they cannot make the bits *agree*.\n\n' +
          'The fix for counters is [[Gray code]]: consecutive values differ in exactly **one** bit. If only one bit is changing at the moment of sampling, whichever way its synchronizer decides, B reads either the old value or the new one — both of which the counter really held.',
      },
      {
        type: 'figure',
        svg: busFig(),
        caption: 'The step from 7 to 8, stretched out in time. In binary the four wires change at slightly different moments, and an edge of clock B that falls among them catches a mixture of old and new bits. In Gray code only one wire changes, so the worst that can happen is reading the old value once more.',
      },
      {
        type: 'formula',
        tex: R`g = b \oplus (b \gg 1) \qquad b_{n-1} = g_{n-1}, \quad b_i = b_{i+1} \oplus g_i`,
        caption: 'Binary to Gray code (one XOR per bit) and back (a chain of XORs from the top bit down)',
        where: [
          ['b', 'binary value, bits $b_{n-1} \\dots b_0$'],
          ['g', 'Gray-coded value'],
          ['\\gg 1', 'shift right by one place'],
        ],
      },
      {
        type: 'sim',
        id: 'cdc-synchronizer',
        params: { mode: 'bus' },
        caption: 'A 3-bit counter crossing bit by bit. In binary about one sample in eight is a value the counter never held; switch to Gray and press Run 10,000 samples.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Gray code only helps counters',
        md: 'Gray code works because the value changes **by one step at a time**. A general data word — an ADC sample, a register setting — can change in any number of bits at once. For those, use a handshake or a FIFO (below), which keep the data stable while it is captured.',
      },
      { type: 'text', md: '## Pulses: fast to slow and slow to fast' },
      {
        type: 'text',
        md:
          'A synchronizer samples a *level*. A **slow → fast** crossing is easy: a level held for one slow period is seen by several fast edges. Keep any pulse at least about one and a half destination periods wide and it cannot slip between two edges.\n\n' +
          'A **fast → slow** pulse is the danger: a pulse one fast period wide often falls entirely between two slow edges and is simply lost. A [[Pulse synchronizer|pulse (toggle) synchronizer]] fixes it by turning each pulse into a *change of level*: in domain A, every pulse flips a toggle flip-flop; domain B synchronizes that level and detects each change with a third flip-flop and an XOR, producing one destination-clock pulse per source pulse.',
      },
      {
        type: 'figure',
        svg: toggleFig(),
        caption: 'Toggle synchronizer. A pulse in A flips the level; B synchronizes the level with two flip-flops, and the XOR of that level with its copy from one clock earlier is 1 for exactly one clock after every change.',
      },
      {
        type: 'text',
        md:
          'The toggle synchronizer has one condition: two pulses must not arrive closer together than the receiver can see. If the level changes twice between two B edges, the two changes cancel and both pulses vanish. Allowing for a sample that resolves late, keep pulses at least about **two destination periods** apart — or use a handshake, which enforces the spacing.',
      },
      {
        type: 'sim',
        id: 'cdc-synchronizer',
        params: { mode: 'pulse' },
        caption: 'Pulses from a fast clock A into a slow clock B (2.6 times slower). Compare the plain synchronizer with the toggle synchronizer, then reduce the spacing to two A periods.',
      },
      { type: 'text', md: '## Handshakes: a word at a time' },
      {
        type: 'text',
        md:
          'To move a multi-bit word that can change arbitrarily, keep the word **stable** while the other side captures it, and synchronize only a single control bit. A [[Handshake synchronizer|req/ack handshake]]:\n\n' +
          '1. The sender puts the word on the data lines and then raises **req**.\n' +
          '2. The receiver synchronizes req; when it sees it high, the data has long been stable, so it captures the word directly — no synchronizer on the data — and raises **ack**.\n' +
          '3. The sender synchronizes ack, sees it high, and lowers req.\n' +
          '4. The receiver sees req low and lowers ack; when the sender sees ack low, it may present the next word.',
      },
      {
        type: 'figure',
        svg: handshakeFig(),
        caption: 'Four-phase handshake. Only req and ack pass through synchronizers; the data lines are simply held steady from before step 1 until after step 4. Each crossing of req or ack costs about two clocks of the side that receives it, so one word takes several clocks of each domain.',
      },
      {
        type: 'text',
        md:
          'A handshake is robust and works for any clock ratio, but it is slow: each word waits for four synchronizations. It suits configuration values, commands and occasional results. A **two-phase** variant toggles req and ack instead of returning them to zero and halves the wait. For a stream of data you need a FIFO.',
      },
      { type: 'text', md: '## The asynchronous FIFO' },
      {
        type: 'text',
        md:
          'An [[Asynchronous FIFO|asynchronous FIFO]] combines everything above. The storage is a dual-port RAM — exactly what a [block RAM](#lesson-fpga-architecture) offers — written with clock W and read with clock R. Each side keeps its own pointer:\n\n' +
          '* The **write pointer** lives in domain W; it is kept in Gray code and crosses to domain R through a two-flip-flop synchronizer.\n' +
          '* The **read pointer** lives in domain R and crosses to W the same way.\n' +
          '* The pointers have **one more bit** than the address: for a depth of 8, 3 address bits plus a *wrap* bit, which tells "the writer is one whole lap ahead" (full) from "both are at the same place" (empty).\n\n' +
          'Each flag is computed in the domain that needs it, from its own pointer and the synchronized copy of the other:',
      },
      {
        type: 'formula',
        tex: R`\text{empty} = \left( g_{rd} = g_{wr,sync} \right) \qquad \text{full} = \left( g_{wr} = \overline{g_{rd,sync}[n{:}n-1]}\ g_{rd,sync}[n-2{:}0] \right)`,
        caption: 'Flags from Gray-coded pointers of n + 1 bits: empty when equal; full when equal except that the top two bits are inverted',
        where: [
          ['g_{rd},\\ g_{wr}', 'read and write pointers in Gray code, in their own domains'],
          ['g_{wr,sync}', 'the write pointer after two flip-flops in the read domain'],
          ['g_{rd,sync}', 'the read pointer after two flip-flops in the write domain'],
        ],
      },
      {
        type: 'text',
        md:
          'Why invert two bits? In binary, "full" means the pointers differ only in the wrap bit: the writer is exactly one lap (8 words) ahead. Gray code reflects the lower half of its sequence into the upper half, so a value and the value 8 steps later differ in the **top two** Gray bits and agree in the rest.\n\n' +
          'The synchronized pointers are always a couple of cycles old — and that is safe. An old write pointer makes the reader think there is *less* data than there is (empty stays high a little too long); an old read pointer makes the writer think there is *less* room (full stays high a little too long). The flags are **pessimistic**, never optimistic: the FIFO may pause briefly, but it never reads an empty slot or overwrites an unread word.',
      },
      {
        type: 'figure',
        svg: ringFig(),
        caption: 'The eight slots as a ring, with the read pointer at 2. The pointers count on past 7, so a writer that is a whole lap ahead points at the same slot as the reader but has a different wrap bit. In Gray code that shows up as the top two bits inverted.',
      },
      {
        type: 'table',
        caption: 'Pointers of a depth-8 FIFO (4 bits). Values 8 apart differ only in the top two Gray bits.',
        head: ['Pointer', 'Binary', 'Gray', '', 'Pointer', 'Binary', 'Gray'],
        rows: [
          ['0', '`0000`', '`0000`', '', '8', '`1000`', '`1100`'],
          ['1', '`0001`', '`0001`', '', '9', '`1001`', '`1101`'],
          ['2', '`0010`', '`0011`', '', '10', '`1010`', '`1111`'],
          ['3', '`0011`', '`0010`', '', '11', '`1011`', '`1110`'],
          ['4', '`0100`', '`0110`', '', '12', '`1100`', '`1010`'],
          ['5', '`0101`', '`0111`', '', '13', '`1101`', '`1011`'],
          ['6', '`0110`', '`0101`', '', '14', '`1110`', '`1001`'],
          ['7', '`0111`', '`0100`', '', '15', '`1111`', '`1000`'],
        ],
      },
      {
        type: 'sim',
        id: 'async-fifo',
        caption: 'Words flow from clock W to clock R. Watch each pointer cross in Gray code through two flip-flops and the flags form. Then send the pointers in binary and run 10,000 cycles: a bad sample eventually makes the reader trust a word count that is too large.',
      },
      {
        type: 'example',
        title: 'Is the FIFO full?',
        problem: 'In a depth-8 FIFO the write pointer is 12 and the synchronized read pointer (in the write domain) is 4. Show that full is set, using the Gray codes.',
        steps: [
          'Gray code of 12: $1100 \\oplus 0110 = 1010$. Gray code of 4: $0100 \\oplus 0010 = 0110$.',
          'Invert the top two bits of the read pointer’s Gray code: $0110 \\to 1010$.',
          'That equals the write pointer’s Gray code $1010$, so **full = 1**.',
          'Check in binary: $12 - 4 = 8$ words written and not read — exactly the depth.',
        ],
        answer: 'Full: 1010 = 1010',
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'A depth-8 FIFO (4-bit pointers) has written 13 words. What is the write pointer in Gray code? (4 bits)',
          answer: ['1011'],
          explain: '$13 = 1101_2$; $1101 \\oplus 0110 = 1011$.',
        },
      },
      {
        type: 'text',
        md:
          '**How deep?** A FIFO absorbs the difference between how fast data arrives and how fast it leaves. If a burst of $B$ words arrives at $f_{wr}$ while the reader takes one word per cycle at $f_{rd} < f_{wr}$, then by the end of the burst the reader has taken only a fraction $f_{rd}/f_{wr}$ of it:',
      },
      {
        type: 'formula',
        tex: R`D \ge B\left(1 - \frac{f_{rd}}{f_{wr}}\right)`,
        caption: 'Minimum FIFO depth for a burst, when the reader reads one word every clock (add a few words for the synchronizer delay, then round up to a power of two)',
        where: [
          ['D', 'FIFO depth in words'],
          ['B', 'burst length in words'],
          ['f_{wr},\\ f_{rd}', 'write and read word rates'],
        ],
      },
      {
        type: 'example',
        title: 'Sizing a FIFO',
        problem: 'A camera interface writes bursts of 512 words at 200 MHz; the processing side reads one word per clock at 125 MHz. How deep must the FIFO be?',
        steps: [
          'The burst lasts $512 / 200\\text{ MHz} = 2.56\\ \\mu$s. In that time the reader takes $2.56\\ \\mu\\text{s} \\times 125\\text{ MHz} = 320$ words.',
          'Left over: $512 - 320 = 192$ words $= 512 \\times (1 - 125/200)$.',
          'Add a few words for the pointer synchronization delay and round up to a power of two: **256 words**. At 32 bits per word that is 8 Kbit — one 18 Kbit block RAM.',
        ],
        answer: 'At least 192 words; use 256',
      },
      {
        type: 'figure',
        svg: fillFig(),
        caption: 'The example as a plot. The FIFO holds the difference between what has been written and what has been read; that gap grows for as long as the burst lasts and then drains away.',
      },
      { type: 'text', md: '## Resets need synchronizing too' },
      {
        type: 'text',
        md:
          'A reset button or a PLL’s *locked* signal is asynchronous to every clock. **Asserting** reset asynchronously is fine: every flip-flop goes to its reset state, whatever the clock is doing. **Releasing** it asynchronously is not: if the release lands near a clock edge, some flip-flops leave reset on this edge and some on the next — a state machine can start in an impossible state, or one half of a counter starts a cycle before the other.\n\n' +
          'A [[Reset synchronizer|reset synchronizer]] gives you both: it asserts at once and releases on a clock edge. Each clock domain needs its own.',
      },
      {
        type: 'figure',
        svg: resetFig(),
        caption: 'Reset synchronizer. The incoming reset clears both flip-flops at once, whatever the clock is doing; on release, a 1 passes through them on two clock edges, so the design leaves reset in step with its clock.',
      },
      {
        type: 'code',
        caption: 'Reset synchronizer: asynchronous assertion, synchronous de-assertion (active-low).',
        variants: [
          { lang: 'vhdl', mark: [17, 18, 19, 20, 21, 22], code: 'library ieee;\nuse ieee.std_logic_1164.all;\n\nentity rst_sync is\n  port (\n    clk        : in  std_logic;\n    rst_n_in   : in  std_logic;  -- asynchronous, active-low, from a pin or a PLL\n    rst_n_sync : out std_logic   -- asserts at once, releases on a clock edge\n  );\nend entity;\n\narchitecture rtl of rst_sync is\n  signal r1, r2 : std_logic := \'0\';\nbegin\n  process (clk, rst_n_in)\n  begin\n    if rst_n_in = \'0\' then        -- assert: immediately, no clock needed\n      r1 <= \'0\';\n      r2 <= \'0\';\n    elsif rising_edge(clk) then   -- release: a \'1\' marches through two flops\n      r1 <= \'1\';\n      r2 <= r1;\n    end if;\n  end process;\n  rst_n_sync <= r2;\nend architecture;' },
          { lang: 'verilog', mark: [9, 10, 11, 12, 13, 14], code: 'module rst_sync (\n  input  wire clk,\n  input  wire rst_n_in,    // asynchronous, active-low reset from a pin or a PLL\n  output wire rst_n_sync   // asserts at once, releases on a clock edge\n);\n  reg r1 = 1\'b0, r2 = 1\'b0;\n\n  always @(posedge clk or negedge rst_n_in) begin\n    if (!rst_n_in) begin   // assert: immediately, no clock needed\n      r1 <= 1\'b0;\n      r2 <= 1\'b0;\n    end else begin         // release: a 1 marches through two flops\n      r1 <= 1\'b1;\n      r2 <= r1;\n    end\n  end\n\n  assign rst_n_sync = r2;\nendmodule' },
        ],
      },
      { type: 'text', md: '## Choosing a technique' },
      {
        type: 'table',
        caption: 'Which crossing for which signal',
        head: ['What crosses', 'Technique', 'Watch out for'],
        rows: [
          ['A slowly changing single bit (a level)', 'two-flip-flop synchronizer (three at high clock rates)', 'no logic between the flops; one synchronizer per signal'],
          ['A one-clock pulse, fast → slow', 'toggle (pulse) synchronizer', 'pulses at least about two destination periods apart'],
          ['A counter or pointer', 'Gray code, then a synchronizer per bit', 'must change by one step at a time'],
          ['An occasional multi-bit value', 'req/ack handshake, data captured without synchronizers', 'several clocks per word'],
          ['A stream of data', 'asynchronous FIFO with Gray pointers', 'depth for the worst burst'],
          ['A reset', 'reset synchronizer per domain', 'release only on a clock edge'],
        ],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Tell the tools',
        md: 'Timing analysis cannot check a path between asynchronous clocks, so declare the crossing (for example as clock groups that are asynchronous, or with a maximum delay on the data path) — and declare *only* the crossings you designed. Many tools also have a CDC check that lists every unsynchronized crossing; run it before you trust the build.',
      },
      {
        type: 'keypoints',
        items: [
          R`A synchronizer gives a metastable flip-flop time to settle; MTBF $= e^{t_r/\tau}/(T_w f_{clk} f_{data})$ grows exponentially with each extra stage.`,
          'Never synchronize a multi-bit value bit by bit: the bits can resolve differently and give a value that never existed.',
          'Gray code makes counters and pointers safe to cross, because only one bit changes per step.',
          'Fast → slow pulses need a toggle synchronizer (or a handshake); keep them about two destination periods apart.',
          'A req/ack handshake carries any word safely by keeping it stable and synchronizing only req and ack.',
          'An async FIFO compares Gray pointers: empty when equal; full when equal with the top two bits inverted. Its flags are pessimistic, so it is safe.',
          'Reset: assert asynchronously, release synchronously, one reset synchronizer per clock domain.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A synchronizer flip-flop has $\\tau = 0.1$ ns and $T_w = 0.1$ ns. The receiving clock is 250 MHz and the data changes $10^7$ times a second. With two flip-flops, $t_r = 3.5$ ns. What is the MTBF in seconds?',
        answer: Math.exp(35) / (0.1e-9 * 250e6 * 1e7),
        tolerance: 0.03,
        calc: { expr: 'exp(3.5/0.1)/(0.1e-9*250e6*1e7)', label: '$e^{t_r/\\tau} / (T_w \\, f_{clk} \\, f_{data})$' },
        explain: 'Denominator: $0.1\\times10^{-9} \\times 2.5\\times10^{8} \\times 10^{7} = 2.5\\times10^{5}$. $e^{35} \\approx 1.59\\times10^{15}$. MTBF $\\approx 6.4 \\times 10^{9}$ s — about 200 years.',
      },
      {
        type: 'mcq',
        q: 'Why must a binary counter not be passed to another clock domain through one synchronizer per bit?',
        choices: [
          'Several bits change at once, and each synchronizer may resolve differently, giving a value the counter never held',
          'Synchronizers only work on single-bit signals and cannot be placed in parallel',
          'The counter would count at the wrong rate in the new domain',
          'Binary counters are always too fast to synchronize',
        ],
        answer: 0,
        explain: 'Each bit comes out clean, but not necessarily from the same moment. Gray code limits every step to one changing bit, so any sample is the old or the new value.',
      },
      {
        type: 'text',
        q: 'Write the 4-bit Gray code of the binary value 0111 (decimal 7).',
        answer: ['0100'],
        explain: '$g = b \\oplus (b \\gg 1) = 0111 \\oplus 0011 = 0100$.',
      },
      {
        type: 'tf',
        q: 'In an asynchronous FIFO, the empty flag is computed in the read domain using a synchronized copy of the write pointer, which may be a few cycles old. This can make the FIFO read a slot that has not been written.',
        answer: false,
        explain: 'An old write pointer can only be *behind* the real one, so the reader sees less data than there is: empty is pessimistic. It can never make the reader run ahead of the writer.',
      },
      {
        type: 'mcq',
        q: 'A depth-8 FIFO has 4-bit Gray pointers. The write pointer is 1101 (Gray) and the synchronized read pointer is 0001 (Gray). What is the state?',
        choices: ['Full', 'Empty', 'Neither full nor empty', 'Cannot be determined'],
        answer: 0,
        explain: 'Inverting the top two bits of the read pointer gives 0001 → 1101, which equals the write pointer: full. (Gray 1101 is 9 and Gray 0001 is 1: 9 − 1 = 8 words.)',
      },
      {
        type: 'numeric',
        q: 'A source writes bursts of 1000 words at 100 MHz into a FIFO; the reader takes one word per clock at 60 MHz. What is the minimum depth, before rounding up?',
        answer: 400,
        tolerance: 0,
        calc: '1000*(1-60/100)',
        explain: '$D \\ge 1000 \\times (1 - 60/100) = 400$ words — in practice 512 after adding a little margin and rounding up.',
      },
      {
        type: 'mcq',
        q: 'A one-clock pulse from a 200 MHz domain must reach a 50 MHz domain. Pulses come at most once every 100 source clocks. Which circuit is appropriate?',
        choices: ['A toggle (pulse) synchronizer', 'A two-flip-flop synchronizer on the pulse itself', 'Gray code', 'Nothing: the pulse is wide enough'],
        answer: 0,
        explain: 'A 5 ns pulse is shorter than the 20 ns destination period and would usually be missed. A toggle turns it into a level change; with 100 source clocks (500 ns) between pulses there is plenty of spacing.',
      },
      {
        type: 'multi',
        q: 'Which statements about a reset synchronizer are true? Select all that apply.',
        choices: [
          'It asserts reset immediately, without waiting for a clock edge',
          'It releases reset in step with the clock',
          'One reset synchronizer can serve every clock domain',
          'It prevents flip-flops from leaving reset on different clock edges',
        ],
        answer: [0, 1, 3],
        explain: 'Release must be synchronous to the clock of the flip-flops being released, so each clock domain needs its own synchronizer.',
      },
      {
        type: 'match',
        q: 'Match each signal with the safest way to cross into an unrelated clock domain.',
        pairs: [
          ['A slow on/off status bit', 'two-flip-flop synchronizer'],
          ['A FIFO write pointer', 'Gray code and synchronizers'],
          ['A 32-bit configuration word set now and then', 'req/ack handshake'],
          ['A continuous stream of samples', 'asynchronous FIFO'],
        ],
        explain: 'Single levels need a synchronizer; counters need Gray code; occasional words need a handshake; streams need a FIFO.',
      },
      { type: 'gen', exercise: 'cdc-mtbf' },
    ],
  });
})();
